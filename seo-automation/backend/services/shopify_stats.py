"""Write-screen stats for Shopify blog publishing (independent of ZeOrbit GSC counts)."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from db import PageRecord, PublishedUrlRecord
from models.schemas import SEOBlock
from services.post_owner import owner_clause
from services.write_stats_dates import (
    count_published_on_day,
    local_bounds,
    on_local_day,
    slug_from_url,
    when_local,
)
from services.publish_credentials import PublishCredentials
from services.shopify_auth import normalize_store, resolve_shopify_token

_API = "2024-10"


def shopify_write_stats_empty() -> dict:
    local, _, _, _, _, labels = _local_bounds()
    return {
        "channel": "shopify",
        "store": "",
        "published": 0,
        "today": 0,
        "yesterday": 0,
        "published_today": 0,
        "published_yesterday": 0,
        "month": 0,
        "today_label": labels["today_label"],
        "yesterday_label": labels["yesterday_label"],
        "month_label": labels["month_label"],
        "timezone": labels["timezone"],
        "crawled": 0,
        "indexed": 0,
        "successful": 0,
        "tool_published": 0,
        "setup_required": True,
    }


def shopify_write_calendar_empty(month: str = "") -> dict:
    from calendar import monthrange
    from datetime import date

    local = ZoneInfo("America/Los_Angeles")
    now = datetime.now(local)
    try:
        year, mon = [int(part) for part in (month or now.strftime("%Y-%m")).split("-")[:2]]
    except ValueError:
        year, mon = now.year, now.month
    last_day = monthrange(year, mon)[1]
    days = [
        {
            "date": date(year, mon, d).isoformat(),
            "generated": 0,
            "published": 0,
            "clicks": 0,
            "impressions": 0,
            "indexed": 0,
        }
        for d in range(1, last_day + 1)
    ]
    return {"channel": "shopify", "month": f"{year:04d}-{mon:02d}", "days": days, "gsc_ok": False}


def _local_bounds():
    return local_bounds()


def _store_host(creds: PublishCredentials) -> str:
    raw = (creds.shopify_store or "").strip().lower()
    if not raw:
        return ""
    if "://" in raw:
        raw = urlparse(raw).netloc or raw
    return raw.split("/")[0].replace(".myshopify.com", "")


def _url_matches_store(url: str, creds: PublishCredentials) -> bool:
    u = (url or "").lower()
    if not u:
        return False
    host = _store_host(creds)
    if not host:
        return "fragranzy.com/blogs" in u
    if host in u:
        return True
    if host == "fragranzy" or "fragranzy" in host:
        return "fragranzy.com/blogs" in u
    return False


def _is_shopify_draft(block: dict) -> bool:
    if not isinstance(block, dict):
        return False
    if (block.get("_brand") or "").lower() == "fragranzy":
        return True
    if (block.get("_publish_dest") or "").lower() == "shopify":
        return True
    html = (block.get("content_html") or "") + (block.get("content") or "")
    return "fragranzy-cta" in html or "class=\"blog-reach fragranzy-cta\"" in html


async def track_shopify_publish(
    *,
    url: str,
    block: SEOBlock,
    session: AsyncSession,
    post_id: str = "",
) -> None:
    if not url:
        return
    existing = (
        await session.execute(select(PublishedUrlRecord).where(PublishedUrlRecord.url == url))
    ).scalar_one_or_none()
    record = existing or PublishedUrlRecord(url=url, source="shopify")
    record.title = block.title or ""
    record.post_id = str(post_id or "")
    record.status = "published"
    record.error_message = ""
    record.coverage_state = "shopify"
    if not existing:
        session.add(record)
    await session.commit()


async def _shopify_live_total(creds: PublishCredentials) -> int | None:
    store = normalize_store(creds.shopify_store)
    if not store:
        return None
    try:
        token = await resolve_shopify_token(creds)
    except Exception:
        return None
    headers = {"X-Shopify-Access-Token": token, "Content-Type": "application/json"}
    base = f"https://{store}/admin/api/{_API}"
    blog_id = (creds.shopify_blog_id or "").strip()
    async with httpx.AsyncClient(timeout=25) as client:
        if not blog_id:
            listed = await client.get(f"{base}/blogs.json", headers=headers)
            if listed.status_code >= 400:
                return None
            blogs = (listed.json() or {}).get("blogs") or []
            if not blogs:
                return 0
            blog_id = str(blogs[0].get("id") or "")
        if not blog_id:
            return None
        res = await client.get(f"{base}/blogs/{blog_id}/articles/count.json", headers=headers)
        if res.status_code >= 400:
            return None
        return int((res.json() or {}).get("count") or 0)


async def shopify_write_stats(
    session: AsyncSession,
    user,
    creds: PublishCredentials,
) -> dict:
    local, _now, start_day, start_yesterday, start_month, labels = _local_bounds()
    end_today = start_day + timedelta(days=1)

    owned = (
        await session.execute(select(PageRecord).where(owner_clause(getattr(user, "email", None))))
    ).scalars().all()
    drafts = []
    for page in owned:
        block = page.seo_block if isinstance(page.seo_block, dict) else {}
        if not _is_shopify_draft(block):
            continue
        if block.get("content_html") or (block.get("content_type") or "").lower() in ("blog", "post"):
            drafts.append(page)

    rows = (await session.execute(select(PublishedUrlRecord))).scalars().all()
    live = [
        r for r in rows
        if (r.status or "").lower() != "error"
        and (
            (r.source or "").lower() == "shopify"
            or _url_matches_store(r.url or "", creds)
        )
    ]

    published_total = await _shopify_live_total(creds)
    if published_total is None:
        published_total = len(live)

    def gen_on(start, end):
        return sum(1 for page in drafts if on_local_day(page.created_at, start, end, local))

    url_by_slug: dict[str, PublishedUrlRecord] = {}
    for row in live:
        slug = slug_from_url(row.url or "")
        if not slug:
            continue
        prev = url_by_slug.get(slug)
        if prev is None or when_local(row.updated_at or row.created_at, local) > when_local(
            prev.updated_at or prev.created_at, local
        ):
            url_by_slug[slug] = row

    return {
        "channel": "shopify",
        "store": creds.shopify_store or "",
        "published": published_total,
        "today": gen_on(start_day, end_today),
        "yesterday": gen_on(start_yesterday, start_day),
        "published_today": count_published_on_day(drafts, url_by_slug, start_day, end_today, local),
        "published_yesterday": count_published_on_day(drafts, url_by_slug, start_yesterday, start_day, local),
        "month": sum(1 for page in drafts if when_local(page.created_at, local) and when_local(page.created_at, local) >= start_month),
        "today_label": labels["today_label"],
        "yesterday_label": labels["yesterday_label"],
        "month_label": labels["month_label"],
        "timezone": labels["timezone"],
        "crawled": 0,
        "indexed": 0,
        "successful": len(live),
        "tool_published": len(live),
    }


async def shopify_write_calendar(
    session: AsyncSession,
    user,
    creds: PublishCredentials,
    month: str = "",
) -> dict:
    """Per-day generated drafts and Shopify publishes (no Search Console)."""
    from calendar import monthrange
    from datetime import date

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

    owned = (
        await session.execute(select(PageRecord).where(owner_clause(getattr(user, "email", None))))
    ).scalars().all()
    drafts = []
    for page in owned:
        block = page.seo_block if isinstance(page.seo_block, dict) else {}
        if not _is_shopify_draft(block):
            continue
        if block.get("content_html") or (block.get("content_type") or "").lower() in ("blog", "post"):
            drafts.append(page)

    rows = (await session.execute(select(PublishedUrlRecord))).scalars().all()
    live = [
        r for r in rows
        if (r.status or "").lower() != "error"
        and (
            (r.source or "").lower() == "shopify"
            or _url_matches_store(r.url or "", creds)
        )
    ]

    url_by_slug: dict[str, PublishedUrlRecord] = {}
    for row in live:
        slug = slug_from_url(row.url or "")
        if not slug:
            continue
        prev = url_by_slug.get(slug)
        if prev is None or when_local(row.updated_at or row.created_at, local) > when_local(
            prev.updated_at or prev.created_at, local
        ):
            url_by_slug[slug] = row

    gen_by_day: dict[str, int] = {}
    for page in drafts:
        stamp = when_local(page.created_at, local)
        if not stamp:
            continue
        day = stamp.date()
        if start <= day <= end:
            key = day.isoformat()
            gen_by_day[key] = gen_by_day.get(key, 0) + 1

    pub_by_day: dict[str, int] = {}
    for page in drafts:
        slug = page.slug or ""
        row = url_by_slug.get(slug)
        if row is None:
            continue
        from services.write_stats_dates import effective_publish_at

        stamp = effective_publish_at(page, row, local)
        if not stamp:
            continue
        day = stamp.date()
        if start <= day <= end:
            key = day.isoformat()
            pub_by_day[key] = pub_by_day.get(key, 0) + 1

    days = []
    for number in range(1, last_day + 1):
        key = date(year, mon, number).isoformat()
        generated = gen_by_day.get(key, 0)
        published = pub_by_day.get(key, 0)
        days.append({
            "date": key,
            "generated": generated,
            "published": published,
            "clicks": generated,
            "impressions": published,
            "indexed": 0,
        })

    return {
        "channel": "shopify",
        "month": f"{year:04d}-{mon:02d}",
        "days": days,
        "gsc_ok": False,
    }