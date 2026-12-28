"""Keep each login's posts separate. Existing rows stay with the admin account."""

from sqlalchemy import or_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from db import PageRecord

# Login names that must never appear as SEO slug suffixes.
_OWNER_SLUG_TOKENS = frozenset({"admin", "srinithi", "user"})


def normalize_owner(email: str | None) -> str:
    value = (email or "").strip().lower()
    if value in ("", "admin", "admin@zeorbit.com"):
        return "admin"
    if value == "srinithi@zeorbit.com":
        return "srinithi"
    return value


def row_owner(row) -> str:
    return normalize_owner(getattr(row, "owner_email", None))


def owner_clause(email: str | None):
    if not (email or "").strip():
        return PageRecord.id == -1
    owner = normalize_owner(email)
    if owner == "admin":
        return or_(
            PageRecord.owner_email.is_(None),
            func.lower(PageRecord.owner_email).in_(["", "admin", "admin@zeorbit.com"]),
        )
    return func.lower(PageRecord.owner_email) == owner


def _owner_token(owner: str) -> str:
    return (owner or "").split("@")[0].strip("-").lower()[:16]


def strip_owner_slug_suffix(slug: str, email: str | None = None) -> str:
    """Remove a trailing login-name suffix from a slug (e.g. ...-srinithi)."""
    value = (slug or "").strip().strip("/").strip("-").lower()
    if not value:
        return "article"
    token = _owner_token(normalize_owner(email))
    banned = set(_OWNER_SLUG_TOKENS)
    if token and len(token) >= 3:
        banned.add(token)
    changed = True
    while changed:
        changed = False
        for name in banned:
            if name and value.endswith(f"-{name}"):
                value = value[: -(len(name) + 1)].rstrip("-")
                changed = True
                break
    return value or "article"


def _published_on_site(row) -> bool:
    """Drafts in the tool are not duplicates. Only a live site URL blocks the slug."""
    block = getattr(row, "seo_block", None) or {}
    if not isinstance(block, dict):
        return False
    status = str(block.get("publish_status") or "").strip().lower()
    if status in ("live", "published"):
        return True
    return bool(str(block.get("public_url") or "").strip())


class SlugAlreadyUsed(Exception):
    """Another account already owns this keyword slug. Do not create a -2 copy."""

    def __init__(self, slug: str):
        self.slug = slug
        super().__init__(
            f"Already used ({slug}). Try a different keyword."
        )


async def claim_slug(session: AsyncSession, slug: str, email: str | None, *, reject_foreign: bool = False, update_existing: bool = False):
    """Return a slug this account may write. Never overwrite another account's post.

    Blog saves pass reject_foreign=True so a taken keyword stops with a message
    instead of a -2 slug. Other callers still append a numeric suffix.
    """
    owner = normalize_owner(email)
    base = strip_owner_slug_suffix(slug, email)
    candidate = base
    n = 2
    while True:
        result = await session.execute(select(PageRecord).where(PageRecord.slug == candidate))
        existing = result.scalar_one_or_none()
        if existing is None or not _published_on_site(existing):
            return candidate, existing, owner
        if update_existing:
            return candidate, existing, existing.owner_email or owner
        if reject_foreign:
            raise SlugAlreadyUsed(base)
        candidate = f"{base[:170].rstrip('-')}-{n}"
        n += 1
        if n > 500:
            # Extremely unlikely; fall back to a short opaque token (not a username).
            import secrets

            candidate = f"{base[:150].rstrip('-')}-{secrets.token_hex(3)}"
            result = await session.execute(select(PageRecord).where(PageRecord.slug == candidate))
            existing = result.scalar_one_or_none()
            return candidate, existing, owner
