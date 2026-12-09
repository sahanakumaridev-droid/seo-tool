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


async def claim_slug(session: AsyncSession, slug: str, email: str | None):
    """Return a slug this account may write. Never overwrite another account's post.

    On collision, append a numeric suffix (-2, -3, …). Never append the login name.
    """
    owner = normalize_owner(email)
    base = strip_owner_slug_suffix(slug, email)
    candidate = base
    n = 2
    while True:
        result = await session.execute(select(PageRecord).where(PageRecord.slug == candidate))
        existing = result.scalar_one_or_none()
        if existing is None or row_owner(existing) == owner:
            return candidate, existing, owner
        candidate = f"{base[:170].rstrip('-')}-{n}"
        n += 1
        if n > 500:
            # Extremely unlikely; fall back to a short opaque token (not a username).
            import secrets

            candidate = f"{base[:150].rstrip('-')}-{secrets.token_hex(3)}"
            result = await session.execute(select(PageRecord).where(PageRecord.slug == candidate))
            existing = result.scalar_one_or_none()
            return candidate, existing, owner
