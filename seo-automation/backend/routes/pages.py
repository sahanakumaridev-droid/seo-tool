from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.responses import PlainTextResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import String, cast, delete, func, or_, select
from auth import get_current_active_user, get_optional_user
from db import get_session, PageRecord, PublishedUrlRecord
from services.post_owner import claim_slug, normalize_owner, owner_clause
from services.write_stats_dates import (
    build_timing_window,
    count_published_on_day,
    local_bounds,
    on_local_day,
    slug_from_url,
    stamped_generated_at,
    stamped_publish_at,
    when_local,
)
from services.content_service import generate_seo_block
from services.slug_utils import article_slug
from models.schemas import SEOBlock
from config import settings
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from typing import List, Optional
from pydantic import BaseModel
from urllib.parse import urlparse
import re

router = APIRouter()

LIVE_SITE = "https://zeorbit.com"


def slugify(text: str) -> str:
    return re.sub(r'[^a-z0-9-]+', '-', text.lower()).strip('-')


def _block_slug(block: SEOBlock) -> str:
    if (block.slug or "").strip():
        return block.slug.strip()
    kws = []
    if getattr(block, "focus_keyword", None):
        kws.append(block.focus_keyword)
    if block.keywords:
        if block.keywords.primary:
            kws.append(block.keywords.primary)
        kws.extend(block.keywords.secondary or [])
    return article_slug(kws, block.city or "", block.business_type or "") or slugify(
        f"{block.business_type}-{block.city}-{block.state}"
    )


def _is_tool_host(url_or_host: str) -> bool:
    h = (url_or_host or "").lower()
    return "nip.io" in h or "://seo." in h


def _reader_base(request: Optional[Request] = None) -> str:
    """Live ZeOrbit site — published blogs must open here, not on the SEO host."""
    marketing = (getattr(settings, "MARKETING_SITE_URL", None) or "").strip().rstrip("/")
    if marketing:
        return marketing
    if settings.PUBLIC_BASE_URL:
        base = settings.PUBLIC_BASE_URL.rstrip("/")
        if not _is_tool_host(base):
            return base
    if request is not None:
        origin = str(request.base_url).rstrip("/")
        if origin and not _is_tool_host(origin) and "127.0.0.1" not in origin and "localhost" not in origin:
            return origin
    return LIVE_SITE


def _public_base(request: Request) -> str:
    """Reader-facing base for /p/{slug} links (always the live website)."""
    return _reader_base(request)


def _plain_excerpt(block: dict, title: str = "") -> str:
    dummy = {"published live seo article.", "published live seo article"}
    for key in ("meta_description", "intro", "content"):
        raw = (block.get(key) or "").strip()
        if not raw:
            continue
        raw = re.sub(r"^#+\s*", "", raw)
        raw = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", raw)
        raw = re.sub(r"<[^>]+>", " ", raw)
        raw = re.sub(r"\s+", " ", raw).strip()
        if raw.lower() in dummy:
            continue
        if len(raw) > 180:
            raw = raw[:177].rstrip() + "…"
        if raw:
            return raw
    t = (title or "").strip()
    if t and t.lower() not in dummy:
        return t if t.endswith(".") else f"{t}."
    return ""


def _is_blog_block(block: dict) -> bool:
    return (block.get("content_type") or "service").lower() in ("blog", "post")


_HIDDEN_BLOG_SLUGS = {
    "restaurants-website-redesign-downtown",
    "restaurants-custom-website-design-san-diego",
    # Service landing mistaken for a blog (redirects to /mobile-apps).
    "app-development",
    "mobile-app-development",
}

_MARKETING_SLUGS = {
    "blog",
    "blogs",
    "contact",
    "portfolio",
    "mobile-apps",
    "app-development",
    "mobile-app-development",
    "custom-software",
    "seo-ppc",
    "website-designing",
    "web-designer-near-me",
    "privacy-policy",
    "privacy",
    "areas",
    "revamp-preview",
    "us-only",
    "business-directories",
    "llms.txt",
}


def _is_site_chrome_listing(slug: str = "", path: str = "", title: str = "") -> bool:
    """Hide marketing/area pages from the public blog feed."""
    s = (slug or "").strip("/").lower()
    p = (path or "").strip().lower()
    if p.startswith("http"):
        try:
            p = (urlparse(p).path or "").lower()
        except Exception:
            p = ""
    p = p.strip("/")
    key = s or p
    if not key:
        t = (title or "").strip().lower()
        return t in _MARKETING_SLUGS or t.startswith("areas/")
    if key in _MARKETING_SLUGS or key in _HIDDEN_BLOG_SLUGS:
        return True
    if key == "areas" or key.startswith("areas/"):
        return True
    t = (title or "").strip().lower()
    if t in _MARKETING_SLUGS or t.startswith("areas/"):
        return True
    return False


def _rewrite_reader_url(url: str, slug: str = "") -> str:
    """Map SEO-tool / nip.io URLs onto the live website."""
    base = _reader_base()
    if slug:
        return f"{base}/{slug.lstrip('/')}"
    raw = (url or "").strip()
    if not raw:
        return f"{base}/blog"
    if raw.startswith("/p/"):
        return f"{base}/{raw[3:].split('?')[0]}"
    try:
        parsed = urlparse(raw if "://" in raw else f"https://{raw}")
    except Exception:
        return f"{base}/blog"
    path = parsed.path or "/"
    host = (parsed.hostname or "").lower()
    if path.startswith("/p/"):
        return f"{base}/{path[3:].rstrip('/')}"
    if "nip.io" in host or host.startswith("seo."):
        return f"{base}/blog"
    return raw


def _ads_ready_url(url: str) -> bool:
    """Google Ads requires a public domain with a real TLD (not localhost/IP)."""
    try:
        from urllib.parse import urlparse
        import re
        host = (urlparse(url if "://" in url else f"https://{url}").hostname or "").strip()
        if not host or host in {"localhost"} or host.replace(".", "").isdigit():
            return False
        if re.match(r"^(127\.|10\.|192\.168\.|0\.)", host):
            return False
        return bool(re.match(r"^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$", host, re.I))
    except Exception:
        return False


@router.get("/landing-pages", response_model=dict)
async def list_landing_pages_for_ads(
    request: Request,
    skip: int = 0,
    limit: int = 50,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_optional_user),
):
    """
    Published SEO landing pages ready to use as Google Ads final URLs.
    Prefer WordPress live URLs and /p/{slug} pages with a public PUBLIC_BASE_URL.
    """
    base = _public_base(request)
    limit = max(1, min(limit, 100))
    skip = max(0, skip)

    pages = []
    page_result = await session.execute(
        select(PageRecord).where(owner_clause(getattr(user, "email", None))).order_by(PageRecord.created_at.desc()).limit(200)
    )
    for r in page_result.scalars().all():
        block = r.seo_block if isinstance(r.seo_block, dict) else {}
        title = (block.get("title") or block.get("h1") or r.business_type or "Untitled").strip()
        public_url = f"{base}/{r.slug}"
        keywords = []
        kw = block.get("keywords") or {}
        if isinstance(kw, dict):
            if kw.get("primary"):
                keywords.append(kw["primary"])
            keywords.extend([x for x in (kw.get("secondary") or []) if x][:6])
        pages.append({
            "id": f"page-{r.id}",
            "source": "seo",
            "title": title,
            "slug": r.slug,
            "public_url": public_url,
            "business_type": r.business_type or block.get("business_type") or "",
            "city": r.city or "",
            "state": r.state or "",
            "keywords": keywords,
            "ads_ready": _ads_ready_url(public_url),
            "published_at": (r.updated_at or r.created_at).isoformat() if (r.updated_at or r.created_at) else None,
        })

    try:
        wp_result = await session.execute(
            select(PublishedUrlRecord)
            .where(PublishedUrlRecord.status != "error")
            .order_by(PublishedUrlRecord.created_at.desc())
            .limit(100)
        )
        for u in wp_result.scalars().all():
            if not u.url:
                continue
            pages.append({
                "id": f"wp-{u.id}",
                "source": "wordpress",
                "title": (u.title or u.url).strip(),
                "slug": "",
                "public_url": u.url,
                "business_type": "",
                "city": "",
                "state": "",
                "keywords": [],
                "ads_ready": _ads_ready_url(u.url),
                "published_at": u.created_at.isoformat() if u.created_at else None,
            })
    except Exception:
        pass

    ready = [p for p in pages if p.get("ads_ready")]
    not_ready = [p for p in pages if not p.get("ads_ready")]
    ready.sort(key=lambda p: p.get("published_at") or "", reverse=True)
    not_ready.sort(key=lambda p: p.get("published_at") or "", reverse=True)
    ordered = ready + not_ready
    total = len(ordered)
    return {
        "pages": ordered[skip: skip + limit],
        "total": total,
        "public_base_url": base,
        "ads_ready_count": len(ready),
    }


async def _remember_published_url(session: AsyncSession, url: str, title: str) -> None:
    """Record a live URL without the slow crawl check used for a single publish."""
    if not url:
        return
    existing = (
        await session.execute(select(PublishedUrlRecord).where(PublishedUrlRecord.url == url))
    ).scalar_one_or_none()
    record = existing or PublishedUrlRecord(url=url, source="public_web")
    record.title = title or record.title or ""
    record.status = "published"
    record.error_message = ""
    if not existing:
        session.add(record)
    await session.commit()


@router.post("/publish-web", response_model=dict)
async def publish_to_web(
    block: SEOBlock,
    request: Request,
    user=Depends(get_optional_user),
    session: AsyncSession = Depends(get_session),
    force: bool = False,
    bulk: bool = False,
    approve: bool = False,
):
    """Save an already-generated page and expose it at a public /{slug} URL.

    Refuses publish when master quality gates fail unless force=true.
    Live publishing happens only when the Publish button sends approve=1.
    """
    import os
    if os.environ.get("SEO_BLOCK_BLOGS") == "1":
        raise HTTPException(status_code=404, detail="404")
    if not approve:
        raise HTTPException(status_code=403, detail="This post stays a draft until you click Publish to ZeOrbit.")

    requested_slug = (getattr(block, "slug", None) or "").strip().strip("/")
    if bulk and requested_slug:
        prior_row = (
            await session.execute(select(PageRecord).where(PageRecord.slug == requested_slug))
        ).scalar_one_or_none()
        prior = prior_row.seo_block if prior_row and isinstance(prior_row.seo_block, dict) else {}
        prior_status = str(prior.get("publish_status") or "").strip().lower()
        url_row = (
            await session.execute(
                select(PublishedUrlRecord).where(
                    or_(
                        PublishedUrlRecord.url == f"{LIVE_SITE}/{requested_slug}",
                        PublishedUrlRecord.url == f"{LIVE_SITE}/{requested_slug}/",
                    )
                )
            )
        ).scalars().first()
        already_live = prior_status in ("live", "published") or bool(prior.get("_published_at")) or (
            url_row is not None and (url_row.status or "").lower() != "error"
        )
        if already_live:
            # Publish all must not push an older live URL out again or move its publish day.
            return {
                "slug": requested_slug,
                "public_url": f"{LIVE_SITE}/{requested_slug}",
                "published": True,
                "already_live": True,
            }
    from services.publish_pipeline import track_public_publish, maybe_auto_create_ads
    from services.zeorbit_local_seo import MIN_PUBLISH_SCORE, MIN_KEYWORD_USE_SCORE, scores_meet_floor

    from services.zeorbit_local_seo import apply_zip_faq_only
    apply_zip_faq_only(block, getattr(block, "city", "") or "", getattr(block, "state", "") or "", getattr(block, "zip", "") or "")

    if (getattr(block, "content_type", "") or "").lower() in ("blog", "post"):
        from services.internal_linking_service import apply_internal_links_to_block
        patched = apply_internal_links_to_block(
            block.model_dump(),
            city=getattr(block, "city", "") or "",
            state=getattr(block, "state", "") or "",
        )
        if patched.get("content"):
            block.content = patched["content"]
        if patched.get("content_html"):
            block.content_html = patched["content_html"]

    q = float(getattr(block, "quality_score", None) or getattr(block, "readability_score", None) or 0)
    kw = float(getattr(block, "keyword_density", None) or 0)
    if not force and getattr(block, "content_type", "service") == "service":
        from services.zeorbit_local_seo import copy_has_zip, digits_zip
        faq_blob = ""
        if block.faqs:
            for faq in block.faqs:
                faq_blob += f" {getattr(faq, 'question', '') or ''} {getattr(faq, 'answer', '') or ''}"
        if not digits_zip(getattr(block, "zip", "") or "") or not copy_has_zip(faq_blob, getattr(block, "zip", "") or ""):
            raise HTTPException(
                status_code=400,
                detail="ZIP is mandatory in FAQ answers (as a hyperlink). Do not put the ZIP in the body. Generate again or add it to an FAQ before publish.",
            )
        if block.publishable is False or not scores_meet_floor(q, kw):
            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        f"Scores must both be {int(MIN_PUBLISH_SCORE)}%+ before publish "
                        f"(Quality {round(q)}%, Keyword use {round(kw)}%). "
                        "Correct the copy or use AI fix on the preview."
                    ),
                    "quality_score": q,
                    "keyword_density": kw,
                    "min_score": MIN_PUBLISH_SCORE,
                    "min_keyword_use": MIN_KEYWORD_USE_SCORE,
                    "quality_breakdown": block.quality_breakdown,
                },
            )

    # Canonical image sync: featured/footer from the same in_content set.
    imgs = block.in_content_images or []
    if imgs:
        from services.image_service import assign_canonical_images
        feat, foot, cleaned = assign_canonical_images(list(imgs))
        block.in_content_images = cleaned
        if feat:
            block.featured_image_url = feat
        if foot:
            block.footer_image_url = foot

    requested = (getattr(block, "slug", None) or "").strip().strip("/")
    if not requested:
        raise HTTPException(status_code=400, detail="This post has no URL, so it was not published.")
    slug = requested
    block.slug = slug

    scheduled_raw = (getattr(block, "scheduled_at", None) or "").strip()
    scheduled_dt = None
    if scheduled_raw:
        from services.schedule_service import _parse_when
        scheduled_dt = _parse_when(scheduled_raw)
        if scheduled_raw and not scheduled_dt:
            raise HTTPException(status_code=400, detail="scheduled_at must be a valid datetime.")
    hold_for_schedule = bool(scheduled_dt and scheduled_dt > datetime.now(timezone.utc))
    if hold_for_schedule:
        block.publish_status = "scheduled"
        block.scheduled_at = scheduled_dt.isoformat()
    else:
        block.publish_status = "live"
        block.scheduled_at = None
    try:
        from services.content_service import sanitize_schema_markup
        block.schema_markup = sanitize_schema_markup(
            block.schema_markup or {},
            page_url=f"{LIVE_SITE}/{slug}",
            site_url=LIVE_SITE,
        )
    except Exception:
        pass

    slug, existing, owner = await claim_slug(
        session, slug, getattr(user, "email", None), update_existing=True,
    )
    block.slug = slug
    saved_block = block.model_dump()
    if existing and isinstance(existing.seo_block, dict) and existing.seo_block.get("_generated_at"):
        saved_block["_generated_at"] = existing.seo_block["_generated_at"]
    if not hold_for_schedule:
        prior_stamp = ""
        if existing and isinstance(existing.seo_block, dict):
            prior_status = str(existing.seo_block.get("publish_status") or "").strip().lower()
            if prior_status in ("live", "published") or existing.seo_block.get("_published_at"):
                prior_stamp = str(existing.seo_block.get("_published_at") or "")
        saved_block["_published_at"] = prior_stamp or datetime.now(timezone.utc).isoformat()
        saved_block["publish_status"] = "live"
    if existing:
        existing.seo_block = saved_block
        existing.updated_at = datetime.now(timezone.utc)
        existing.owner_email = owner
    else:
        session.add(PageRecord(
            business_type=block.business_type,
            base_location=f"{block.city}, {block.state}",
            city=block.city,
            state=block.state or "",
            slug=slug,
            owner_email=owner,
            seo_block=saved_block,
        ))
    import asyncio
    from sqlalchemy.exc import OperationalError

    for attempt in range(6):
        try:
            await session.commit()
            break
        except OperationalError as exc:
            if "locked" not in str(exc).lower() or attempt >= 5:
                raise
            await asyncio.sleep(0.35 * (attempt + 1))

    public_url = f"{_public_base(request)}/{slug}"
    if hold_for_schedule:
        return {
            "slug": slug,
            "public_url": public_url,
            "published": False,
            "scheduled": True,
            "scheduled_at": block.scheduled_at,
            "quality_score": block.quality_score,
            "publishable": block.publishable,
        }

    await _remember_published_url(session, public_url, block.title or "")
    indexing = {"indexing": "queued", "detail": "The page is live. Indexing continues in the background."}
    ads = None
    if not bulk:
        snapshot = block.model_dump()
        site_base = _public_base(request)

        def _index_after_publish() -> None:
            import asyncio
            from db import AsyncSessionLocal
            from models.schemas import SEOBlock

            async def _run() -> None:
                from services.publish_pipeline import maybe_auto_create_ads as _ads
                from services.publish_pipeline import track_public_publish as _track
                fresh = SEOBlock(**snapshot)
                async with AsyncSessionLocal() as bg:
                    await _track(url=public_url, block=fresh, session=bg)
                    try:
                        from services.sitemap_service import persist_live_sitemaps
                        await persist_live_sitemaps(bg, site_base=site_base)
                    except Exception:
                        pass
                try:
                    await _ads(public_url=public_url, block=fresh)
                except Exception:
                    pass

            try:
                asyncio.run(_run())
            except Exception:
                pass

        import threading
        threading.Thread(target=_index_after_publish, daemon=True).start()
    if not hold_for_schedule:
        from sqlalchemy.orm.attributes import flag_modified

        saved = (await session.execute(select(PageRecord).where(PageRecord.slug == slug))).scalar_one_or_none()
        if saved:
            data = dict(saved.seo_block) if isinstance(saved.seo_block, dict) else {}
            if not data.get("_published_at"):
                data["_published_at"] = datetime.now(timezone.utc).isoformat()
            data["publish_status"] = "live"
            saved.seo_block = data
            flag_modified(saved, "seo_block")
            saved.updated_at = datetime.now(timezone.utc)
            await session.commit()

    return {
        "slug": slug,
        "public_url": public_url,
        "published": True,
        "indexing": indexing,
        "ads": ads,
        "quality_score": block.quality_score,
        "publishable": block.publishable,
        "automation": {
            "ads_auto_create": bool(settings.GOOGLE_ADS_AUTO_CREATE_ON_PUBLISH),
            "ads_auto_enable": bool(settings.GOOGLE_ADS_AUTO_ENABLE),
            "social_auto_post": bool(getattr(settings, "SOCIAL_AUTO_POST_ON_PUBLISH", True)),
        },
    }


@router.post("/publish-web/bulk", response_model=dict)
async def publish_to_web_bulk(
    blocks: List[SEOBlock],
    request: Request,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_optional_user),
    approve: bool = False,
):
    """Publish many generated pages to public /p/{slug} URLs in one call."""
    if not approve:
        raise HTTPException(status_code=403, detail="These posts stay drafts until you click Publish to ZeOrbit.")
    from services.publish_pipeline import track_public_publish, maybe_auto_create_ads

    base = _public_base(request)
    published = []
    failed = []
    from services.schedule_service import _parse_when
    now = datetime.now(timezone.utc)
    for block in blocks:
        requested = (getattr(block, "slug", None) or "").strip().strip("/")
        city_name = block.city or ""
        if not requested:
            failed.append({"city": city_name, "slug": "", "error": "This post has no URL, so it was not published."})
            continue
        slug = requested
        block.slug = slug
        scheduled_dt = _parse_when(getattr(block, "scheduled_at", None) or "")
        hold = bool(scheduled_dt and scheduled_dt > now)
        if hold:
            block.publish_status = "scheduled"
            block.scheduled_at = scheduled_dt.isoformat()
        else:
            block.publish_status = "live"
            block.scheduled_at = None
        slug, existing, owner = await claim_slug(
            session, slug, getattr(user, "email", None), update_existing=True,
        )
        block.slug = slug
        saved_block = block.model_dump()
        if existing and isinstance(existing.seo_block, dict) and existing.seo_block.get("_generated_at"):
            saved_block["_generated_at"] = existing.seo_block["_generated_at"]
        if not hold:
            saved_block["_published_at"] = datetime.now(timezone.utc).isoformat()
            saved_block["publish_status"] = "live"
        if existing:
            existing.seo_block = saved_block
            existing.updated_at = datetime.now(timezone.utc)
            existing.owner_email = owner
        else:
            session.add(PageRecord(
                business_type=block.business_type,
                base_location=f"{block.city}, {block.state}",
                city=block.city, state=block.state or "", slug=slug,
                owner_email=owner,
                seo_block=saved_block,
            ))
        public_url = f"{base}/{slug}"
        if hold:
            published.append({
                "slug": slug, "city": block.city, "state": block.state,
                "title": block.title, "public_url": public_url,
                "scheduled": True, "scheduled_at": block.scheduled_at,
            })
            continue
        await _remember_published_url(session, public_url, block.title or "")
        indexing = await track_public_publish(url=public_url, block=block, session=session)
        ads = await maybe_auto_create_ads(public_url=public_url, block=block)
        published.append({
            "slug": slug, "city": block.city, "state": block.state,
            "title": block.title, "public_url": public_url,
            "indexing": indexing, "ads": ads,
        })
    await session.commit()
    try:
        from services.sitemap_service import persist_live_sitemaps
        await persist_live_sitemaps(session, site_base=base)
    except Exception:
        pass
    return {
        "published": published,
        "failed": failed,
        "count": len(published),
        "automation": {
            "ads_auto_create": bool(settings.GOOGLE_ADS_AUTO_CREATE_ON_PUBLISH),
            "ads_auto_enable": bool(settings.GOOGLE_ADS_AUTO_ENABLE),
            "social_auto_post": bool(getattr(settings, "SOCIAL_AUTO_POST_ON_PUBLISH", True)),
        },
    }

@router.post("/save", response_model=dict)
async def save_page(
    business_type: str,
    city: str,
    state: str = "CA",
    session: AsyncSession = Depends(get_session),
):
    block = await generate_seo_block(business_type, city, state)
    return await _upsert_block(session, business_type, city, state, block)


class SaveBlockRequest(BaseModel):
    block: SEOBlock
    apply_globally: bool = True
    business_type: str = ""
    sibling_slugs: List[str] = []
    sibling_blocks: List[SEOBlock] = []


class BulkContentUpdate(BaseModel):
    slugs: List[str]
    find: str = ""
    replace: str = ""
    republish: bool = False


def _relocalize_text(text: str, src: SEOBlock, dest_city: str, dest_state: str, dest_zip: str, keep_zip: bool = False) -> str:
    if not text:
        return text
    out = text
    src_zip = (src.zip or "").strip()
    # ZIP must never be copied into title/body — only FAQ answers keep it.
    if src_zip and dest_zip and src_zip != dest_zip and keep_zip:
        out = out.replace(src_zip, dest_zip)
    src_city = (src.city or "").strip()
    if src_city and dest_city and src_city.lower() != dest_city.lower():
        out = re.sub(re.escape(src_city), dest_city, out, flags=re.I)
    src_state = (src.state or "").strip()
    if src_state and dest_state and src_state.upper() != dest_state.upper():
        out = re.sub(rf"\b{re.escape(src_state)}\b", dest_state, out)
    return out


def _relocalize_block(src: SEOBlock, dest: dict, dest_city: str, dest_state: str, dest_zip: str) -> dict:
    """Copy edited global copy onto a sibling location page, swapping place names."""
    out = dict(dest or {})
    text_fields = ("title", "h1", "intro", "content", "meta_description", "cta")
    for field in text_fields:
        src_val = getattr(src, field, None)
        if src_val:
            out[field] = _relocalize_text(src_val, src, dest_city, dest_state, dest_zip, keep_zip=False)
    if src.h2s:
        out["h2s"] = [_relocalize_text(h, src, dest_city, dest_state, dest_zip, keep_zip=False) for h in src.h2s]
    if src.h3s:
        out["h3s"] = [_relocalize_text(h, src, dest_city, dest_state, dest_zip, keep_zip=False) for h in src.h3s]
    if src.faqs:
        faqs = []
        for faq in src.faqs:
            q = faq.question if hasattr(faq, "question") else (faq or {}).get("question", "")
            a = faq.answer if hasattr(faq, "answer") else (faq or {}).get("answer", "")
            faqs.append({
                "question": _relocalize_text(q, src, dest_city, dest_state, dest_zip, keep_zip=False),
                "answer": _relocalize_text(a, src, dest_city, dest_state, dest_zip, keep_zip=True),
            })
        out["faqs"] = faqs
    out["city"] = dest_city
    out["state"] = dest_state
    if dest_zip:
        out["zip"] = dest_zip
    from services.zeorbit_local_seo import strip_zip_from_copy, ensure_zip_in_last_faq
    for field in text_fields:
        if out.get(field):
            out[field] = strip_zip_from_copy(out[field], dest_zip)
    if out.get("h2s"):
        out["h2s"] = [strip_zip_from_copy(h, dest_zip) for h in out["h2s"]]
    if out.get("h3s"):
        out["h3s"] = [strip_zip_from_copy(h, dest_zip) for h in out["h3s"]]
    out["faqs"] = ensure_zip_in_last_faq(out.get("faqs") or [], dest_city, dest_state, dest_zip)
    return out


async def _upsert_block(session, business_type: str, city: str, state: str, block: SEOBlock):
    slug = (block.slug or "").strip() or slugify(f"{business_type}-{city}")
    block.slug = slug
    result = await session.execute(select(PageRecord).where(PageRecord.slug == slug))
    existing = result.scalar_one_or_none()
    payload = block.model_dump()
    if existing:
        existing.seo_block = payload
        try:
            from sqlalchemy.orm.attributes import flag_modified
            flag_modified(existing, "seo_block")
        except Exception:
            pass
        existing.updated_at = datetime.now(timezone.utc)
        existing.business_type = business_type or existing.business_type
        existing.city = city
        existing.state = state
    else:
        session.add(PageRecord(
            business_type=business_type,
            base_location=f"{city}, {state}".strip(", "),
            city=city,
            state=state,
            slug=slug,
            seo_block=payload,
        ))
    await session.commit()
    return {"slug": slug, "saved": True}


@router.post("/save-block", response_model=dict)
async def save_block(req: SaveBlockRequest, session: AsyncSession = Depends(get_session)):
    """Persist the edited SEO block. Optionally apply the same copy to sibling location pages."""
    block = req.block
    bt = (req.business_type or block.business_type or "").strip()
    saved = await _upsert_block(session, bt, block.city, block.state or "CA", block)
    updated = 1
    if req.sibling_blocks:
        for sib in req.sibling_blocks:
            if not (sib.city or "").strip():
                continue
            if (sib.slug or "").strip() == saved["slug"]:
                continue
            await _upsert_block(session, bt or (sib.business_type or ""), sib.city, sib.state or "CA", sib)
            updated += 1
    elif req.apply_globally:
        kind = (block.content_type or "service").lower()
        slug_set = {s.strip() for s in (req.sibling_slugs or []) if (s or "").strip()}
        if slug_set:
            rows = (await session.execute(select(PageRecord).where(PageRecord.slug.in_(slug_set)))).scalars().all()
        elif bt:
            rows = (await session.execute(select(PageRecord).where(PageRecord.business_type == bt))).scalars().all()
        else:
            rows = []
        from sqlalchemy.orm.attributes import flag_modified
        for row in rows:
            if (row.slug or "") == saved["slug"]:
                continue
            dest = row.seo_block if isinstance(row.seo_block, dict) else {}
            dest_kind = (dest.get("content_type") or "service").lower()
            if dest_kind != kind:
                continue
            dest_city = row.city or dest.get("city") or ""
            dest_state = row.state or dest.get("state") or ""
            dest_zip = dest.get("zip") or ""
            if not dest_city:
                continue
            row.seo_block = _relocalize_block(block, dest, dest_city, dest_state, dest_zip)
            try:
                flag_modified(row, "seo_block")
            except Exception:
                pass
            row.updated_at = datetime.now(timezone.utc)
            updated += 1
        await session.commit()
    saved["updated_count"] = updated
    saved["applied_globally"] = bool(req.apply_globally)
    return saved

@router.get("/export-urls")
async def export_urls(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_active_user),
):
    """One URL per line for this login only."""
    rows = (await session.execute(
        select(PageRecord).where(owner_clause(getattr(user, "email", None))).order_by(PageRecord.updated_at.desc())
    )).scalars().all()
    lines = ["url\tstatus\tkeyword"]
    for page in rows:
        block = page.seo_block if isinstance(page.seo_block, dict) else {}
        status = str(block.get("publish_status") or "draft").strip().lower() or "draft"
        keyword = str(block.get("keyword") or block.get("focus_keyword") or page.city or "").replace("\t", " ")
        url = f"{LIVE_SITE}/{page.slug}/" if page.slug else ""
        if not url:
            continue
        lines.append(f"{url}\t{status}\t{keyword}")
    name = re.sub(r"[^a-z0-9]+", "-", (getattr(user, "email", None) or "user").split("@")[0].lower()).strip("-") or "user"
    return PlainTextResponse(
        "\n".join(lines) + "\n",
        headers={"Content-Disposition": f'attachment; filename="{name}-urls.txt"'},
    )


@router.get("/write-stats")
async def write_stats(
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_active_user),
):
    """Counts for the Generate blog screen (requires sign-in — member totals, not public zeros)."""
    local, _now, start_day, start_yesterday, start_month, labels = local_bounds()
    end_today = start_day + timedelta(days=1)

    def _on_day(value, start, end):
        return on_local_day(value, start, end, local)

    owned_pages = (await session.execute(
        select(PageRecord).where(owner_clause(getattr(user, "email", None)))
    )).scalars().all()
    owned_slugs = {page.slug for page in owned_pages if page.slug}
    rows = (await session.execute(select(PublishedUrlRecord))).scalars().all()

    def _owned_url(row) -> bool:
        path = urlparse(row.url or "").path.strip("/")
        slug = path.split("/")[-1] if path else ""
        return bool(slug) and slug in owned_slugs

    live = [r for r in rows if (r.status or "").lower() != "error" and _owned_url(r)]

    def _crawled(row) -> bool:
        coverage = (row.coverage_state or "").lower()
        status = (row.status or "").lower()
        if status in ("crawled", "indexed"):
            return True
        return "crawl" in coverage or coverage == "indexed" or "submitted and indexed" in coverage

    pages = owned_pages
    blogs = []
    for page in pages:
        block = page.seo_block if isinstance(page.seo_block, dict) else {}
        if block.get("content_html") or (block.get("content_type") or "").lower() in ("blog", "post"):
            blogs.append(page)

    url_by_slug: dict[str, PublishedUrlRecord] = {}
    for row in live:
        slug = slug_from_url(row.url or "")
        if slug and slug in owned_slugs:
            prev = url_by_slug.get(slug)
            if prev is None or when_local(row.updated_at or row.created_at, local) > when_local(
                prev.updated_at or prev.created_at, local
            ):
                url_by_slug[slug] = row

    today_count = sum(1 for page in blogs if _on_day(stamped_generated_at(page, local), start_day, end_today))
    yesterday_count = sum(1 for page in blogs if _on_day(stamped_generated_at(page, local), start_yesterday, start_day))

    def _still_draft(page) -> bool:
        block = page.seo_block if isinstance(page.seo_block, dict) else {}
        status = str(block.get("publish_status") or "draft").strip().lower()
        if status in ("live", "published"):
            return False
        return stamped_publish_at(page, local) is None

    drafts_today = sum(
        1 for page in blogs
        if _on_day(stamped_generated_at(page, local), start_day, end_today) and _still_draft(page)
    )
    drafts_yesterday = sum(
        1 for page in blogs
        if _on_day(stamped_generated_at(page, local), start_yesterday, start_day) and _still_draft(page)
    )
    month_count = sum(1 for page in blogs if (stamp := stamped_generated_at(page, local)) and stamp >= start_month)

    extra: dict = {}
    owner = normalize_owner(getattr(user, "email", None))
    if owner == "srinithi" and user and getattr(user, "email", None):
        from db_marketplace import UserRecord

        ident = (user.email or "").strip().lower()
        q = select(UserRecord).where(
            (func.lower(UserRecord.email) == ident) | (func.lower(UserRecord.email) == "srinithi@zeorbit.com")
        )
        account = (await session.execute(q)).scalar_one_or_none()
        if account and account.created_at:
            extra["member_since"] = account.created_at.astimezone(timezone.utc).isoformat()
        extra["stats_scope"] = "srinithi"
        extra["timing"] = {
            "today": build_timing_window(blogs, url_by_slug, start_day, end_today, local, sample_limit=30),
            "yesterday": build_timing_window(blogs, url_by_slug, start_yesterday, start_day, local, sample_limit=30),
        }

    payload = {
        "authenticated": True,
        "published": len(live) if live else len(blogs),
        "today": today_count,
        "yesterday": yesterday_count,
        "published_today": count_published_on_day(blogs, url_by_slug, start_day, end_today, local),
        "published_yesterday": count_published_on_day(blogs, url_by_slug, start_yesterday, start_day, local),
        "drafts_today": drafts_today,
        "drafts_yesterday": drafts_yesterday,
        "month": month_count,
        "today_label": labels["today_label"],
        "yesterday_label": labels["yesterday_label"],
        "month_label": labels["month_label"],
        "timezone": labels["timezone"],
        "crawled": sum(1 for row in live if _crawled(row)),
        "indexed": sum(1 for row in live if (row.status or "").lower() == "indexed" or "submitted and indexed" in (row.coverage_state or "").lower() or (row.coverage_state or "").lower() == "indexed"),
        "successful": sum(1 for row in live if (row.status or "").lower() in ("published", "success", "live", "indexed", "crawled")) if live else len(blogs),
        **extra,
    }
    return payload


@router.get("/write-calendar")
async def write_calendar(month: str = "", session: AsyncSession = Depends(get_session)):
    """One month of clicks, impressions, and pages confirmed indexed."""
    import asyncio
    from calendar import monthrange
    from datetime import date, timedelta

    local = ZoneInfo("America/Los_Angeles")
    now = datetime.now(local)
    try:
        year, mon = [int(part) for part in (month or now.strftime("%Y-%m")).split("-")[:2]]
        start = date(year, mon, 1)
    except ValueError:
        start = now.date().replace(day=1)
        year, mon = start.year, start.month
    last_day = monthrange(year, mon)[1]
    end = date(year, mon, last_day)
    latest = date.today() - timedelta(days=2)
    by_date = {}
    gsc_ok = False
    if start <= latest:
        from services.search_console_service import fetch_performance
        perf = await asyncio.to_thread(
            fetch_performance,
            31,
            start.isoformat(),
            min(end, latest).isoformat(),
        )
        gsc_ok = bool(perf.get("ok"))
        by_date = {}
        for row in perf.get("by_date") or []:
            raw = str(row.get("date") or "")
            if len(raw) == 8 and raw.isdigit():
                raw = f"{raw[:4]}-{raw[4:6]}-{raw[6:]}"
            by_date[raw[:10]] = row

    rows = (await session.execute(select(PublishedUrlRecord))).scalars().all()
    indexed = {}
    for row in rows:
        status = (row.status or "").lower()
        coverage = (row.coverage_state or "").lower()
        if status != "indexed" and "submitted and indexed" not in coverage and coverage != "indexed":
            continue
        stamp = row.last_inspected_at or row.updated_at or row.created_at
        if stamp is None:
            continue
        if stamp.tzinfo is None:
            stamp = stamp.replace(tzinfo=timezone.utc)
        day = stamp.astimezone(local).date()
        if start <= day <= end:
            key = day.isoformat()
            indexed[key] = indexed.get(key, 0) + 1

    days = []
    for number in range(1, last_day + 1):
        key = date(year, mon, number).isoformat()
        stat = by_date.get(key) or {}
        days.append({
            "date": key,
            "clicks": int(stat.get("clicks") or 0),
            "impressions": int(stat.get("impressions") or 0),
            "indexed": indexed.get(key, 0),
        })
    return {"month": f"{year:04d}-{mon:02d}", "days": days, "gsc_ok": gsc_ok}


@router.get("/blog", response_model=dict)
async def list_blog_posts(
    request: Request,
    skip: int = 0,
    limit: int = 24,
    q: str = "",
    session: AsyncSession = Depends(get_session),
):
    """
    Public blog feed for the marketing site.
    Lists SEO content published to this app (/p/{slug}) plus tracked live WordPress URLs.
    """
    base = _public_base(request)
    limit = max(1, min(limit, 200))
    skip = max(0, skip)

    term = (q or "").strip()
    if term:
        folded = term.lower()
        patterns = {folded, folded.replace(" ", "-"), folded.replace("-", " ")}
        clauses = []
        for pattern in patterns:
            like = f"%{pattern}%"
            clauses.append(PageRecord.slug.ilike(like))
            clauses.append(PageRecord.city.ilike(like))
        page_result = await session.execute(
            select(PageRecord)
            .where(or_(*clauses))
            .order_by(PageRecord.updated_at.desc())
            .limit(200)
        )
    else:
        page_result = await session.execute(
            select(PageRecord).order_by(PageRecord.created_at.desc()).limit(3000)
        )
    page_rows = page_result.scalars().all()
    by_slug = {r.slug: r for r in page_rows if r.slug}

    posts = []
    seen_paths = set()

    def _add_post(item: dict):
        path = (item.get("url") or "").rstrip("/") or item.get("slug") or ""
        key = path.lower()
        if not key or key in seen_paths:
            return
        if _is_site_chrome_listing(item.get("slug") or "", path, item.get("title") or ""):
            return
        seen_paths.add(key)
        posts.append(item)

    for r in page_rows:
        block = r.seo_block if isinstance(r.seo_block, dict) else {}
        if str(block.get("publish_status") or "").lower() == "draft":
            continue
        if not _is_blog_block(block):
            continue
        title = (block.get("title") or block.get("h1") or r.business_type or "Untitled").strip()
        excerpt = _plain_excerpt(block, title)
        raw_ind = (block.get("industry") or "").strip()
        if raw_ind.lower() in {
            "", "professional services", "other", "services", "local services", "digital services",
        }:
            category = (r.business_type or block.get("business_type") or "SEO").strip()
        else:
            category = raw_ind
        _add_post({
            "id": f"page-{r.id}",
            "source": "web",
            "title": title,
            "excerpt": excerpt,
            "category": category,
            "slug": r.slug,
            "url": f"/{r.slug}",
            "public_url": f"{base}/{r.slug}",
            "city": r.city,
            "state": r.state,
            "featured_image_url": block.get("featured_image_url") or None,
            "published_at": (r.updated_at or r.created_at).isoformat() if (r.updated_at or r.created_at) else None,
        })

    try:
        if term:
            raise LookupError("search reads matching pages only")
        wp_result = await session.execute(
            select(PublishedUrlRecord)
            .where(PublishedUrlRecord.status != "error")
            .order_by(PublishedUrlRecord.created_at.desc())
            .limit(400)
        )
        _test_landing = re.compile(
            r"^/(contractors|healthcare|web-design|plumbing|software-engineer|"
            r"local-service|website-redesign|education)[-/]",
            re.I,
        )
        for u in wp_result.scalars().all():
            if not u.url:
                continue
            parsed = urlparse(u.url if "://" in u.url else f"https://{u.url}")
            host = (parsed.hostname or "").lower()
            if "nip.io" in host or host.startswith("seo.") or host.endswith(".nip.io"):
                continue
            path = (parsed.path or "").rstrip("/") or "/"
            if _test_landing.search(path):
                continue
            slug = ""
            if path.startswith("/p/"):
                slug = path.rsplit("/", 1)[-1]
                if _test_landing.search(f"/{slug}"):
                    continue
                if _is_site_chrome_listing(slug, path, u.title or ""):
                    continue
                live = _rewrite_reader_url(u.url, slug)
                rel = f"/{slug}"
            else:
                if host and "zeorbit.com" not in host:
                    continue
                if path in ("", "/", "/blog", "/website-designing", "/mobile-apps", "/seo-ppc",
                            "/custom-software", "/portfolio", "/contact", "/areas",
                            "/web-designer-near-me", "/privacy-policy", "/privacy"):
                    continue
                if path.startswith("/areas/") or path.startswith("areas/"):
                    continue
                slug = path.strip("/")
                if _is_site_chrome_listing(slug, path, u.title or ""):
                    continue
                live = _rewrite_reader_url(u.url, slug)
                rel = f"/{slug}" if slug else live
            row = by_slug.get(slug) if slug else None
            block = row.seo_block if row and isinstance(row.seo_block, dict) else {}
            title = (u.title or (block.get("title") if block else "") or slug or u.url).strip()
            excerpt = _plain_excerpt(block, title)
            feat = (block.get("featured_image_url") if block else None) or None
            category = "Published"
            if block:
                raw_ind = (block.get("industry") or "").strip()
                category = raw_ind or (row.business_type if row else "Published") or "Published"
            _add_post({
                "id": f"wp-{u.id}",
                "source": u.source or "wordpress",
                "title": title,
                "excerpt": excerpt,
                "category": category,
                "slug": slug,
                "url": rel,
                "public_url": live,
                "city": (row.city if row else "") or "",
                "state": (row.state if row else "") or "",
                "featured_image_url": feat,
                "published_at": u.created_at.isoformat() if u.created_at else None,
            })
    except Exception:
        pass

    if term:
        tokens = [part for part in term.lower().replace("-", " ").split() if part]
        def _search_rank(item: dict):
            slug = (item.get("slug") or "").lower().replace("-", " ")
            title = (item.get("title") or "").lower()
            hay = f"{slug} {title}"
            missing = sum(1 for token in tokens if token not in hay)
            return (missing, len(slug), slug)
        posts.sort(key=_search_rank)
    else:
        posts.sort(key=lambda p: p.get("published_at") or "", reverse=True)
    total = len(posts)
    slice_posts = posts[skip: skip + limit]

    return {
        "posts": slice_posts,
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.get("/posted-blogs", response_model=dict)
@router.get("/live-blogs", response_model=dict)
async def list_posted_blogs(
    request: Request,
    skip: int = 0,
    limit: int = 100,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_optional_user),
):
    """Admin list: published URLs on zeorbit.com."""
    limit = max(1, min(limit, 500))
    skip = max(0, skip)
    base = (_reader_base(request) or LIVE_SITE).rstrip("/")
    tracked = (await session.execute(select(PublishedUrlRecord))).scalars().all()
    status_by_slug: dict[str, str] = {}
    for rec in tracked:
        path = urlparse(rec.url or "").path or ""
        slug = path.strip("/").split("/")[-1] if path.strip("/") else ""
        if slug:
            status_by_slug[slug] = rec.status or "published"

    rows = (await session.execute(
        select(PageRecord).where(owner_clause(getattr(user, "email", None))).order_by(PageRecord.updated_at.desc().nullslast(), PageRecord.created_at.desc())
    )).scalars().all()
    posts = []
    for r in rows:
        block = r.seo_block if isinstance(r.seo_block, dict) else {}
        kind = "blog" if _is_blog_block(block) else "page"
        title = (block.get("title") or block.get("h1") or r.business_type or r.slug or "Untitled").strip()
        live_url = f"{base}/{r.slug}"
        st = status_by_slug.get(r.slug) or "live"
        posts.append({
            "id": r.id,
            "slug": r.slug,
            "title": title,
            "excerpt": _plain_excerpt(block, title)[:220],
            "city": r.city,
            "state": r.state,
            "industry": (block.get("industry") or r.business_type or "").strip(),
            "focus_keyword": (block.get("focus_keyword") or "").strip(),
            "kind": kind,
            "public_url": live_url,
            "featured_image_url": block.get("featured_image_url") or None,
            "status": st,
            "live": True,
            "updated_at": (r.updated_at or r.created_at).isoformat() if (r.updated_at or r.created_at) else None,
        })
    total = len(posts)
    return {"posts": posts[skip: skip + limit], "total": total, "skip": skip, "limit": limit}


@router.post("/bulk-content", response_model=dict)
async def bulk_update_content(
    req: BulkContentUpdate,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """Find/replace (or republish) selected published URLs."""
    from sqlalchemy.orm.attributes import flag_modified
    from services.zeorbit_local_seo import apply_zip_faq_only
    from services.publish_pipeline import track_public_publish

    slugs = [s.strip() for s in (req.slugs or []) if (s or "").strip()]
    if not slugs:
        raise HTTPException(status_code=400, detail="Select at least one URL.")
    find = req.find or ""
    repl = req.replace or ""
    if not find and not req.republish:
        raise HTTPException(status_code=400, detail="Enter text to find, or turn on re-publish.")

    rows = (await session.execute(select(PageRecord).where(PageRecord.slug.in_(slugs)))).scalars().all()
    updated = []
    base = _public_base(request)
    for row in rows:
        block = dict(row.seo_block) if isinstance(row.seo_block, dict) else {}
        if find:
            for key in ("title", "h1", "intro", "content", "meta_description", "cta"):
                val = block.get(key)
                if isinstance(val, str) and find in val:
                    block[key] = val.replace(find, repl)
            faqs = block.get("faqs") or []
            next_faqs = []
            for faq in faqs:
                item = dict(faq) if isinstance(faq, dict) else {
                    "question": getattr(faq, "question", ""),
                    "answer": getattr(faq, "answer", ""),
                }
                for fk in ("question", "answer"):
                    if find in str(item.get(fk) or ""):
                        item[fk] = str(item.get(fk) or "").replace(find, repl)
                next_faqs.append(item)
            block["faqs"] = next_faqs
        try:
            parsed = SEOBlock.model_validate(block)
            apply_zip_faq_only(parsed, parsed.city or row.city or "", parsed.state or row.state or "", parsed.zip or "")
            block = parsed.model_dump()
        except Exception:
            pass
        row.seo_block = block
        flag_modified(row, "seo_block")
        row.updated_at = datetime.now(timezone.utc)
        public_url = f"{base}/{row.slug}"
        if req.republish:
            try:
                parsed = SEOBlock.model_validate(block)
                await track_public_publish(url=public_url, block=parsed, session=session)
            except Exception:
                pass
        updated.append({"slug": row.slug, "public_url": public_url})
    await session.commit()
    return {"updated": len(updated), "urls": updated}


@router.post("/admin/dedupe-images", response_model=dict)
async def dedupe_page_images(
    session: AsyncSession = Depends(get_session),
):
    """One-shot: reassign featured images so pages/blogs don't share the same Unsplash photo."""
    from services.image_service import reassign_unique_featured_images
    result = await session.execute(select(PageRecord).order_by(PageRecord.created_at.asc()))
    rows = result.scalars().all()
    updated = await reassign_unique_featured_images(rows)
    await session.commit()
    return {"updated": updated, "total": len(rows)}


@router.get("/", response_model=List[dict])
async def list_pages(
    request: Request,
    skip: int = 0,
    limit: int = 20,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_optional_user),
):
    limit = max(1, min(int(limit or 20), 250))
    skip = max(0, int(skip or 0))
    result = await session.execute(
        select(PageRecord).where(owner_clause(getattr(user, "email", None))).offset(skip).limit(limit).order_by(PageRecord.created_at.desc())
    )
    rows = result.scalars().all()
    base = _public_base(request)
    return [
        {
            "id": r.id,
            "business_type": r.business_type,
            "base_location": r.base_location,
            "city": r.city,
            "state": r.state,
            "slug": r.slug,
            "seo_block": r.seo_block,
            "public_url": f"{base}/{r.slug}",
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]

@router.get("/{slug}", response_model=dict)
async def get_page(slug: str, session: AsyncSession = Depends(get_session)):
    result = await session.execute(select(PageRecord).where(PageRecord.slug == slug))
    row = result.scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Page not found")
    block = row.seo_block if isinstance(row.seo_block, dict) else {}
    try:
        meta = (block.get("meta_description") or "").strip()
        from services.zeorbit_local_seo import polish_quick_answer, meta_needs_rewrite
        kw = block.get("focus_keyword") or block.get("title") or ""
        if meta_needs_rewrite(meta, kw):
            from sqlalchemy.orm.attributes import flag_modified
            fixed = polish_quick_answer(
                meta,
                block.get("intro") or "",
                row.city or "",
                kw,
                row.business_type or "",
                block.get("content_type") or "",
            )
            if fixed and fixed != meta:
                block = {**block, "meta_description": fixed}
                row.seo_block = block
                try:
                    flag_modified(row, "seo_block")
                except Exception:
                    pass
                await session.commit()
    except Exception:
        block = row.seo_block if isinstance(row.seo_block, dict) else {}
    if isinstance(block, dict) and block.get("content_html"):
        from routes.blog import _body_without_keyword_start, _only_opening_image, _rewrite_why_choose_title
        from services.public_page_service import collapse_article_ctas, drop_banned_sections
        from routes.blog import _balance_keyword as _keyword_in_body
        keyword = str(block.get("primary_keyword") or block.get("keyword") or block.get("focus_keyword") or block.get("title") or "").split("|")[0]
        from routes.blog import _strip_long_keyword_sections
        raw_html = block.get("content_html") or ""
        html = collapse_article_ctas(
            _body_without_keyword_start(
                _strip_long_keyword_sections(
                    drop_banned_sections(_only_opening_image(raw_html)),
                    keyword or row.slug or "",
                ),
                keyword or "",
            )
        )
        html = _rewrite_why_choose_title(html, keyword or row.slug or "")
        from routes.blog import _is_length_template, _pack, _repair_topic, _safe_keyword_draft, _split_html_paragraphs
        if _is_length_template(html):
            topic = _repair_topic(keyword, row.city or "", row.state or "")
            fresh = _pack(_safe_keyword_draft(topic), topic)
            html = fresh.get("content_html") or html
            from sqlalchemy.orm.attributes import flag_modified
            block = {
                **block,
                "content_html": html,
                "title": fresh.get("title") or block.get("title"),
                "seo_title": fresh.get("seo_title") or block.get("seo_title"),
                "meta_description": fresh.get("meta_description") or block.get("meta_description"),
                "keyword": topic,
            }
            row.seo_block = block
            try:
                flag_modified(row, "seo_block")
                await session.commit()
            except Exception:
                pass
        split = _split_html_paragraphs(html)
        if split != html:
            html = split
        from services.ai_ask_bar import ensure_ai_ask_in_article

        html = ensure_ai_ask_in_article(
            html,
            keyword=keyword,
            title=str(block.get("title") or ""),
            public_url=f"{_reader_base()}/{row.slug}",
            industry=str(block.get("detected_industry") or ""),
        )
        # Keep platforms row; drop legacy long "Need …?" heading only.
        html = re.sub(
            r'<p class="ai-ask-heading"[^>]*>\s*Need\s+[^<]*\?\s*</p>',
            "",
            html or "",
            flags=re.I,
        )
        html = _keyword_in_body(html, keyword)
        # Persist cleaned HTML so filler sections do not keep coming back.
        if html != raw_html:
            from sqlalchemy.orm.attributes import flag_modified
            block = {**block, "content_html": html}
            row.seo_block = block
            try:
                flag_modified(row, "seo_block")
                await session.commit()
            except Exception:
                pass
        else:
            block = {**block, "content_html": html}
    return {
        "id": row.id,
        "business_type": row.business_type,
        "city": row.city,
        "state": row.state,
        "slug": row.slug,
        "seo_block": block or row.seo_block,
        "public_url": f"{_reader_base()}/{row.slug}",
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }

@router.post("/refresh-sitemaps", response_model=dict)
async def refresh_sitemaps(session: AsyncSession = Depends(get_session)):
    """Rebuild sitemap files after a long bulk publish (skips per-item GSC during bulk=1)."""
    try:
        from services.sitemap_service import persist_live_sitemaps
        await persist_live_sitemaps(session, site_base=LIVE_SITE)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return {"ok": True}


@router.delete("/{slug}")
async def delete_page(slug: str, session: AsyncSession = Depends(get_session)):
    result = await session.execute(delete(PageRecord).where(PageRecord.slug == slug))
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Page not found")
    like = f"%/{slug}"
    await session.execute(
        delete(PublishedUrlRecord).where(
            (PublishedUrlRecord.url.endswith("/" + slug))
            | (PublishedUrlRecord.url.endswith("/" + slug + "/"))
        )
    )
    await session.commit()
    try:
        from services.sitemap_service import persist_live_sitemaps
        await persist_live_sitemaps(session, site_base=LIVE_SITE)
    except Exception:
        pass
    return {"deleted": True, "slug": slug}
