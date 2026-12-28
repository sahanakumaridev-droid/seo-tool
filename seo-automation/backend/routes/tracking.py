"""Admin calendar of generated and published posts for admin or Srinithi."""
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from zoneinfo import ZoneInfo

from auth import get_current_active_user
from db import PageRecord, PublishedUrlRecord, get_session
from db_marketplace import UserRecord
from services.post_owner import owner_clause
from services.write_stats_dates import (
    count_published_on_day,
    effective_publish_at,
    on_local_day,
    slug_from_url,
    stamped_generated_at,
    stamped_publish_at,
    when_local,
)

router = APIRouter()
LIVE_SITE = "https://zeorbit.com"
LOCAL = ZoneInfo("America/Los_Angeles")


def _require_admin(account: UserRecord | None, token_user) -> None:
    role = (getattr(account, "role", None) or "").strip().lower()
    email = (getattr(token_user, "email", None) or "").strip().lower()
    if role == "admin" or email in ("admin", "admin@zeorbit.com"):
        return
    raise HTTPException(status_code=403, detail="Tracking is available to the admin login only.")


def _member_key(value: str) -> str:
    key = (value or "srinithi").strip().lower()
    if key in ("admin", "srinithi"):
        return key
    raise HTTPException(status_code=400, detail="Choose admin or srinithi.")


def _is_blog(page) -> bool:
    block = page.seo_block if isinstance(page.seo_block, dict) else {}
    kind = str(block.get("content_type") or "").lower()
    return bool(block.get("content_html")) or kind in ("blog", "post")


def _title(page) -> str:
    block = page.seo_block if isinstance(page.seo_block, dict) else {}
    return str(block.get("title") or block.get("h1") or page.slug or "").strip()


def _keyword(page) -> str:
    block = page.seo_block if isinstance(page.seo_block, dict) else {}
    return str(block.get("keyword") or block.get("focus_keyword") or "").strip()


def _status(page) -> str:
    block = page.seo_block if isinstance(page.seo_block, dict) else {}
    return str(block.get("publish_status") or "draft").strip().lower() or "draft"


def _publish_stamp(page, url_by_slug):
    """Same publish day rule as the Generate Blog counts."""
    stamp = stamped_publish_at(page, LOCAL)
    if stamp is not None:
        return stamp
    row = url_by_slug.get(page.slug or "")
    if row is None:
        return None
    return effective_publish_at(page, row, LOCAL)


@router.get("/srinithi")
async def srinithi_tracking(
    date_value: str = "",
    month: str = "",
    member: str = "srinithi",
    session: AsyncSession = Depends(get_session),
    user=Depends(get_current_active_user),
):
    account = await session.get(UserRecord, int(user.user_id))
    _require_admin(account, user)
    who = _member_key(member)

    now = datetime.now(LOCAL)
    try:
        year, mon = [int(part) for part in (month or now.strftime("%Y-%m")).split("-")[:2]]
        month_start = date(year, mon, 1)
    except ValueError:
        month_start = now.date().replace(day=1)
        year, mon = month_start.year, month_start.month
    if mon == 12:
        month_end = date(year + 1, 1, 1)
    else:
        month_end = date(year, mon + 1, 1)

    try:
        selected = date.fromisoformat(date_value) if date_value else now.date()
    except ValueError:
        selected = now.date()

    owner_email = "admin" if who == "admin" else "srinithi"
    pages = (await session.execute(
        select(PageRecord).where(owner_clause(owner_email))
    )).scalars().all()
    blogs = [page for page in pages if _is_blog(page)]
    owned_slugs = {page.slug for page in pages if page.slug}

    url_rows = (await session.execute(select(PublishedUrlRecord))).scalars().all()
    live = [
        row for row in url_rows
        if (row.status or "").lower() != "error" and slug_from_url(row.url or "") in owned_slugs
    ]
    url_by_slug = {}
    for row in live:
        slug = slug_from_url(row.url or "")
        prev = url_by_slug.get(slug)
        if prev is None or when_local(row.updated_at or row.created_at, LOCAL) > when_local(
            prev.updated_at or prev.created_at, LOCAL
        ):
            url_by_slug[slug] = row

    day_start = datetime(selected.year, selected.month, selected.day, tzinfo=LOCAL)
    day_end = day_start + timedelta(days=1)
    generated = sum(
        1 for page in blogs
        if on_local_day(stamped_generated_at(page, LOCAL), day_start, day_end, LOCAL)
    )
    published = count_published_on_day(blogs, url_by_slug, day_start, day_end, LOCAL)
    drafts = 0
    for page in blogs:
        if not on_local_day(stamped_generated_at(page, LOCAL), day_start, day_end, LOCAL):
            continue
        block = page.seo_block if isinstance(page.seo_block, dict) else {}
        status = str(block.get("publish_status") or "draft").strip().lower()
        if status in ("live", "published") or stamped_publish_at(page, LOCAL) is not None:
            continue
        drafts += 1

    day_counts: dict[str, dict] = {}

    def bucket(key: str, field: str):
        slot = day_counts.setdefault(key, {"date": key, "generated": 0, "published": 0})
        slot[field] += 1

    selected_posts = []
    month_generated = 0
    for page in blogs:
        gen = stamped_generated_at(page, LOCAL)
        pub = _publish_stamp(page, url_by_slug)
        if gen and month_start <= gen.date() < month_end:
            bucket(gen.date().isoformat(), "generated")
            month_generated += 1
        if pub and month_start <= pub.date() < month_end:
            bucket(pub.date().isoformat(), "published")
        on_generated = bool(gen and gen.date() == selected)
        on_published = bool(pub and pub.date() == selected)
        if not on_generated and not on_published:
            continue
        slug = page.slug or ""
        status = _status(page)
        live_post = status in ("live", "published") or bool(pub)
        selected_posts.append({
            "title": _title(page),
            "keyword": _keyword(page),
            "city": page.city or "",
            "state": page.state or "",
            "slug": slug,
            "url": f"{LIVE_SITE}/{slug}/" if slug else "",
            "status": "live" if live_post else status,
            "generated_on_day": on_generated,
            "published_on_day": on_published,
            "generated_at": gen.isoformat() if gen else None,
            "published_at": pub.isoformat() if pub else None,
        })

    selected_posts.sort(key=lambda item: item.get("generated_at") or item.get("published_at") or "", reverse=True)
    daily = []
    cursor_day = month_start
    month_published = 0
    while cursor_day < month_end:
        key = cursor_day.isoformat()
        slot = day_counts.get(key) or {"date": key, "generated": 0, "published": 0}
        daily.append(slot)
        month_published += slot["published"]
        cursor_day = date.fromordinal(cursor_day.toordinal() + 1)

    member_row = (await session.execute(
        select(UserRecord).where(
            or_(
                func.lower(UserRecord.email) == who,
                func.lower(UserRecord.email) == f"{who}@zeorbit.com",
            )
        )
    )).scalar_one_or_none()
    seen = when_local(getattr(member_row, "active_session_seen_at", None), LOCAL) if member_row else None
    joined = when_local(getattr(member_row, "created_at", None), LOCAL) if member_row else None
    display = "Admin" if who == "admin" else "Srinithi"

    return {
        "member": who,
        "profile": {
            "name": (getattr(member_row, "name", None) or display) if member_row else display,
            "login": (getattr(member_row, "email", None) or who) if member_row else who,
            "role": (getattr(member_row, "role", None) or ("admin" if who == "admin" else "member")) if member_row else who,
            "active": bool(getattr(member_row, "is_active", False)) if member_row else False,
            "member_since": joined.date().isoformat() if joined else None,
        },
        "timezone": "US Pacific",
        "month": f"{year:04d}-{mon:02d}",
        "selected": selected.isoformat(),
        "last_seen": seen.isoformat() if seen else None,
        "signed_in": bool((getattr(member_row, "active_session_id", None) or "").strip()) if member_row else False,
        "generated": generated,
        "published": published,
        "drafts": drafts,
        "month_generated": month_generated,
        "month_published": month_published,
        "days": daily,
        "posts": selected_posts,
    }
