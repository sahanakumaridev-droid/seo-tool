"""
marketplace_auth.py — Full user registration / login with DB persistence.
Replaces the in-memory _users dict from the original auth.py.
"""
from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_, text
from db import get_session
from db_marketplace import UserRecord
from models.marketplace import UserCreate, UserLogin, UserPublic, UserRole, TokenOut, UserUpdate
from auth import (
    hash_password, verify_password, create_access_token, create_refresh_token,
    remember_login_session, forget_login_session, preserve_previous_login_session,
)
from datetime import datetime, timezone
import secrets
import logging

logger = logging.getLogger(__name__)
router = APIRouter()

LOCAL_ADMIN_USER = "admin"
LOCAL_ADMIN_PASS = "admin"


async def ensure_local_admin() -> None:
    """Guarantee username/password admin / admin exist and work."""
    from db import AsyncSessionLocal

    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(UserRecord).where(
                func.lower(UserRecord.email).in_([LOCAL_ADMIN_USER, "admin@zeorbit.com"])
            )
        )
        users = list(result.scalars().all())
        user = next((u for u in users if (u.email or "").lower() == LOCAL_ADMIN_USER), None)
        if user is None and users:
            user = users[0]
        if user:
            user.email = LOCAL_ADMIN_USER
            user.password_hash = hash_password(LOCAL_ADMIN_PASS)
            user.role = "admin"
            user.is_active = True
            if not user.name:
                user.name = "Admin"
            for extra in users:
                if extra.id != user.id:
                    extra.email = f"admin-legacy-{extra.id}@local"
        else:
            session.add(
                UserRecord(
                    email=LOCAL_ADMIN_USER,
                    password_hash=hash_password(LOCAL_ADMIN_PASS),
                    name="Admin",
                    role="admin",
                    is_verified=True,
                    is_active=True,
                )
            )
        await session.commit()
        logger.info("Local admin login ready: admin / admin")


async def _resolve_login_user(session: AsyncSession, ident: str) -> UserRecord | None:
    """Match full email, short username (no @), or display name when unambiguous."""
    key = (ident or "").strip().lower()
    if not key:
        return None

    result = await session.execute(select(UserRecord).where(func.lower(UserRecord.email) == key))
    user = result.scalar_one_or_none()
    if user:
        return user

    if "@" not in key:
        by_prefix = await session.execute(
            select(UserRecord).where(
                or_(
                    func.lower(UserRecord.email).like(f"{key}@%"),
                    func.lower(UserRecord.name) == key,
                )
            )
        )
        matches = list(by_prefix.scalars().all())
        if len(matches) == 1:
            return matches[0]
    return None


def _user_to_public(u: UserRecord) -> UserPublic:
    role = u.role if u.role in {item.value for item in UserRole} else UserRole.professional.value
    return UserPublic(
        id=u.id,
        email=u.email,
        name=u.name,
        role=role,
        bio=u.bio,
        skills=u.skills or [],
        hourly_rate=u.hourly_rate,
        location=u.location,
        website=u.website,
        avatar_url=u.avatar_url,
        credits=u.credits,
        rating=u.rating,
        review_count=u.review_count,
        is_verified=u.is_verified,
        created_at=u.created_at,
    )


@router.post("/register", response_model=TokenOut, status_code=201)
async def register(req: UserCreate, session: AsyncSession = Depends(get_session)):
    """Register a new user (client or professional)."""
    result = await session.execute(select(UserRecord).where(UserRecord.email == req.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = UserRecord(
        email=req.email,
        password_hash=hash_password(req.password),
        name=req.name,
        role=req.role.value,
        bio=req.bio,
        skills=req.skills or [],
        hourly_rate=req.hourly_rate,
        location=req.location,
        website=req.website,
        credits=10,   # welcome credits
    )
    session.add(user)
    await session.commit()
    await session.refresh(user)

    access_token, refresh_token = await _begin_single_session(session, user)
    logger.info(f"New user registered: {user.email} role={user.role}")
    return TokenOut(access_token=access_token, refresh_token=refresh_token, user=_user_to_public(user))


@router.post("/login", response_model=TokenOut)
async def login(req: UserLogin, session: AsyncSession = Depends(get_session)):
    """Login with username + password. Local default is admin / admin."""
    ident = (req.email or "").strip()
    if ident.lower() == LOCAL_ADMIN_USER:
        ident = LOCAL_ADMIN_USER
        if req.password != LOCAL_ADMIN_PASS:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        result = await session.execute(
            select(UserRecord).where(func.lower(UserRecord.email) == LOCAL_ADMIN_USER)
        )
        user = result.scalar_one_or_none()
        if not user:
            user = UserRecord(
                email=LOCAL_ADMIN_USER,
                password_hash=hash_password(LOCAL_ADMIN_PASS),
                name="Admin",
                role="admin",
                is_verified=True,
                is_active=True,
            )
            session.add(user)
            await session.commit()
            await session.refresh(user)
        elif not verify_password(LOCAL_ADMIN_PASS, user.password_hash):
            user.password_hash = hash_password(LOCAL_ADMIN_PASS)
            user.role = "admin"
            user.is_active = True
            await session.commit()
    else:
        user = await _resolve_login_user(session, ident)
        password = (req.password or "").strip()
        if not user or not verify_password(password, user.password_hash):
            logger.info("login failed for %s (password length %s)", ident, len(password))
            raise HTTPException(
                status_code=401,
                detail="Invalid credentials. A saved browser password will not work. Type the current password.",
            )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is inactive")

    access_token, refresh_token = await _begin_single_session(session, user)
    logger.info(f"User logged in: {user.email}")
    return TokenOut(access_token=access_token, refresh_token=refresh_token, user=_user_to_public(user))


async def _begin_single_session(session: AsyncSession, user: UserRecord) -> tuple[str, str]:
    """Create an independent session and keep existing sessions signed in."""
    previous = (user.active_session_id or "").strip()
    if previous:
        await preserve_previous_login_session(session, user)
    sid = secrets.token_urlsafe(24)
    user.active_session_id = sid
    user.active_session_seen_at = datetime.now(timezone.utc)
    await remember_login_session(session, user.id, sid)
    await session.commit()
    return (
        create_access_token(str(user.id), user.email, session_id=sid),
        create_refresh_token(str(user.id), user.email, session_id=sid),
    )


@router.post("/logout")
async def logout(
    session: AsyncSession = Depends(get_session),
    token_data = Depends(__import__("auth").get_current_active_user),
):
    """End only this screen. Other screens on the same login stay signed in."""
    user = await session.get(UserRecord, int(token_data.user_id))
    if user:
        ended_session = getattr(token_data, "session_id", "") or ""
        still_open = await forget_login_session(session, user.id, ended_session)
        if not still_open:
            user.active_session_id = ""
            user.active_session_seen_at = None
        elif (user.active_session_id or "").strip() == ended_session:
            # Do not leave the pointer on a signed-out session, which validation
            # would otherwise restore as a legacy session.
            remaining = (await session.execute(
                text(
                    "SELECT session_id, seen_at FROM login_sessions "
                    "WHERE user_id = :uid ORDER BY seen_at DESC LIMIT 1"
                ),
                {"uid": user.id},
            )).first()
            user.active_session_id = remaining[0]
            seen = remaining[1]
            if isinstance(seen, str):
                seen = datetime.fromisoformat(seen)
            user.active_session_seen_at = seen
        await session.commit()
    return {"ok": True}


@router.get("/me", response_model=UserPublic)
async def get_me(
    session: AsyncSession = Depends(get_session),
    token_data = Depends(__import__("auth").get_current_active_user),
):
    """Get current user profile."""
    result = await session.execute(
        select(UserRecord).where(UserRecord.id == int(token_data.user_id))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return _user_to_public(user)


@router.patch("/me", response_model=UserPublic)
async def update_me(
    req: UserUpdate,
    session: AsyncSession = Depends(get_session),
    token_data = Depends(__import__("auth").get_current_active_user),
):
    """Update current user profile."""
    result = await session.execute(
        select(UserRecord).where(UserRecord.id == int(token_data.user_id))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    for field, value in req.model_dump(exclude_none=True).items():
        setattr(user, field, value)

    await session.commit()
    await session.refresh(user)
    return _user_to_public(user)


@router.get("/professionals", response_model=list[UserPublic])
async def list_professionals(
    category: str = "",
    location: str = "",
    skip: int = 0,
    limit: int = 20,
    session: AsyncSession = Depends(get_session),
):
    """Browse verified professionals."""
    q = select(UserRecord).where(UserRecord.role == "professional", UserRecord.is_active == True)
    if location:
        q = q.where(UserRecord.location.ilike(f"%{location}%"))
    q = q.offset(skip).limit(limit)
    result = await session.execute(q)
    users = result.scalars().all()
    return [_user_to_public(u) for u in users]
