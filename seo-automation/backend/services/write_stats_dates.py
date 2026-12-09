"""Pacific-day stats for generated vs published blog activity."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse
from zoneinfo import ZoneInfo


def local_bounds() -> tuple[ZoneInfo, datetime, datetime, datetime, datetime, dict[str, str]]:
    local = ZoneInfo("America/Los_Angeles")
    now = datetime.now(local)
    start_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    start_yesterday = start_day - timedelta(days=1)
    start_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    labels = {
        "today_label": now.strftime("%b %d").replace(" 0", " "),
        "yesterday_label": start_yesterday.strftime("%b %d").replace(" 0", " "),
        "month_label": now.strftime("%B"),
        "timezone": "US Pacific",
    }
    return local, now, start_day, start_yesterday, start_month, labels


def when_local(value, local: ZoneInfo):
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(local)


def on_local_day(value, start, end, local: ZoneInfo) -> bool:
    stamp = when_local(value, local)
    return bool(stamp and start <= stamp < end)


def slug_from_url(url: str) -> str:
    path = urlparse(url or "").path.strip("/")
    return path.split("/")[-1] if path else ""


def effective_publish_at(page, row, local: ZoneInfo):
    """
    Day bucketing for published counts.
    Backfilled URL rows (created long after the draft) use the draft/generation date.
    On real publishes, URL row created_at matches the publish moment.
    """
    page_created = when_local(getattr(page, "created_at", None), local)
    row_created = when_local(getattr(row, "created_at", None), local) if row else None

    if row is None:
        return page_created

    block = page.seo_block if isinstance(getattr(page, "seo_block", None), dict) else {}
    raw = block.get("_published_at") or block.get("published_at")
    if raw:
        try:
            parsed = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
            return when_local(parsed, local)
        except (TypeError, ValueError):
            pass

    if row_created and page_created:
        if row_created.date() == page_created.date():
            return row_created
        if row_created > page_created + timedelta(days=1):
            return page_created
    return row_created or page_created


def stamped_generated_at(page, local: ZoneInfo):
    """The day she generated this draft. A new draft of an older post counts on that day."""
    block = page.seo_block if isinstance(getattr(page, "seo_block", None), dict) else {}
    raw = block.get("_generated_at")
    if raw:
        try:
            parsed = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
            return when_local(parsed, local)
        except (TypeError, ValueError):
            pass
    return when_local(getattr(page, "created_at", None), local)


def stamped_publish_at(page, local: ZoneInfo):
    """The moment Publish succeeded. This wins over URL rows and crawl status."""
    block = page.seo_block if isinstance(getattr(page, "seo_block", None), dict) else {}
    raw = block.get("_published_at")
    if not raw:
        return None
    try:
        parsed = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return None
    return when_local(parsed, local)


def count_published_on_day(pages, url_by_slug: dict, start, end, local: ZoneInfo) -> int:
    total = 0
    for page in pages:
        stamp = stamped_publish_at(page, local)
        if stamp is None:
            slug = getattr(page, "slug", "") or ""
            row = url_by_slug.get(slug)
            if row is None:
                continue
            stamp = effective_publish_at(page, row, local)
        if stamp and start <= stamp < end:
            total += 1
    return total


def _title_from_page(page) -> str:
    block = page.seo_block if isinstance(getattr(page, "seo_block", None), dict) else {}
    return (str(block.get("title") or block.get("business_type") or page.slug or "")[:120]).strip()


def _wait_minutes(generated, published) -> int | None:
    if not generated or not published:
        return None
    seconds = (published - generated).total_seconds()
    if seconds < 0:
        return None
    return int(round(seconds / 60))


def build_timing_window(
    pages,
    url_by_slug: dict,
    start,
    end,
    local: ZoneInfo,
    *,
    sample_limit: int = 12,
) -> dict:
    """Per-day generate vs publish timing for member dashboards (US Pacific)."""
    generated_count = 0
    published_count = 0
    pending_count = 0
    wait_minutes: list[int] = []
    samples: list[dict] = []

    for page in pages:
        gen = stamped_generated_at(page, local)
        if not gen or not (start <= gen < end):
            continue
        generated_count += 1
        slug = getattr(page, "slug", "") or ""
        row = url_by_slug.get(slug)
        pub = stamped_publish_at(page, local) or (effective_publish_at(page, row, local) if row else None)
        wait = _wait_minutes(gen, pub)
        if pub and start <= pub < end:
            published_count += 1
            if wait is not None:
                wait_minutes.append(wait)
        elif not pub:
            pending_count += 1

        samples.append({
            "slug": slug,
            "title": _title_from_page(page),
            "generated_at": gen.isoformat(),
            "published_at": pub.isoformat() if pub else None,
            "wait_minutes": wait,
            "wait_label": format_wait_label(wait),
            "status": "live" if pub else "draft",
        })

    samples.sort(key=lambda item: item["generated_at"], reverse=True)
    avg = int(round(sum(wait_minutes) / len(wait_minutes))) if wait_minutes else None
    return {
        "generated": generated_count,
        "published": published_count,
        "pending": pending_count,
        "avg_wait_minutes": avg,
        "avg_wait_label": format_wait_label(avg),
        "recent": samples[:sample_limit],
    }


def format_wait_label(minutes: int | None) -> str:
    if minutes is None:
        return ""
    if minutes < 1:
        return "under 1 min"
    if minutes < 60:
        return f"{minutes} min"
    hours, rem = divmod(minutes, 60)
    if hours < 24:
        return f"{hours}h {rem}m" if rem else f"{hours}h"
    days, rem_h = divmod(hours, 24)
    return f"{days}d {rem_h}h" if rem_h else f"{days}d"