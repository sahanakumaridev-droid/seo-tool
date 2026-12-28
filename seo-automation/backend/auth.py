"""
auth.py — JWT-based authentication with OAuth2 support
Implements secure token generation, validation, and user context
"""
from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
from pydantic import BaseModel
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from config import settings
import bcrypt

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="token", auto_error=False)

# Token settings
SECRET_KEY = settings.SECRET_KEY or "your-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7
REFRESH_TOKEN_EXPIRE_DAYS = 7


class TokenData(BaseModel):
    user_id: str
    email: str
    exp: datetime


class User(BaseModel):
    user_id: str
    email: str
    name: str
    is_active: bool = True
    session_id: str = ""


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


def _password_bytes(password: str) -> bytes:
    # bcrypt hard-limit is 72 bytes
    return password.encode("utf-8")[:72]


def hash_password(password: str) -> str:
    """Hash a password using bcrypt (direct; avoids passlib/py3.14 bugs)."""
    return bcrypt.hashpw(_password_bytes(password), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    try:
        return bcrypt.checkpw(_password_bytes(plain_password), hashed_password.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, expires_delta: Optional[timedelta] = None, session_id: str = "") -> str:
    """Create a JWT access token."""
    if expires_delta is None:
        expires_delta = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    expire = datetime.now(timezone.utc) + expires_delta
    issued = datetime.now(timezone.utc)
    to_encode = {
        "user_id": user_id,
        "email": email,
        "exp": expire,
        "iat": int(issued.timestamp()),
        "type": "access"
    }
    if session_id:
        to_encode["sid"] = session_id
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def create_refresh_token(user_id: str, email: str, session_id: str = "") -> str:
    """Create a JWT refresh token."""
    expire = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    issued = datetime.now(timezone.utc)
    to_encode = {
        "user_id": user_id,
        "email": email,
        "exp": expire,
        "iat": int(issued.timestamp()),
        "type": "refresh"
    }
    if session_id:
        to_encode["sid"] = session_id
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def _as_utc(value):
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def single_session_account(account) -> bool:
    """Kept for callers. A new login no longer ends the other open screens."""
    return account is not None


SESSION_IDLE = timedelta(hours=24)


async def _ensure_login_sessions(session) -> None:
    from sqlalchemy import text
    await session.execute(text(
        "CREATE TABLE IF NOT EXISTS login_sessions ("
        "session_id VARCHAR(80) PRIMARY KEY, "
        "user_id INTEGER NOT NULL, "
        "seen_at TIMESTAMP)"
    ))


async def remember_login_session(session, user_id: int, session_id: str) -> None:
    """Add this screen. Other screens for the same login stay signed in."""
    from sqlalchemy import text
    if not session_id:
        return
    await _ensure_login_sessions(session)
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    await session.execute(
        text(
            "INSERT OR REPLACE INTO login_sessions (session_id, user_id, seen_at) "
            "VALUES (:sid, :uid, :seen)"
        ),
        {"sid": session_id, "uid": int(user_id), "seen": now},
    )


async def preserve_previous_login_session(session, account) -> None:
    """Keep an existing session, including legacy sessions, without extending it."""
    from sqlalchemy import text
    previous = (account.active_session_id or "").strip()
    if not previous:
        return
    await _ensure_login_sessions(session)
    seen = _as_utc(account.active_session_seen_at) or datetime.now(timezone.utc)
    await session.execute(
        text(
            "INSERT INTO login_sessions (session_id, user_id, seen_at) "
            "VALUES (:sid, :uid, :seen) ON CONFLICT (session_id) DO NOTHING"
        ),
        {"sid": previous, "uid": int(account.id), "seen": seen.replace(tzinfo=None)},
    )


async def forget_login_session(session, user_id: int, session_id: str) -> None:
    """Sign out only this screen."""
    from sqlalchemy import text
    await _ensure_login_sessions(session)
    if session_id:
        await session.execute(
            text("DELETE FROM login_sessions WHERE session_id = :sid AND user_id = :uid"),
            {"sid": session_id, "uid": int(user_id)},
        )
    left = (await session.execute(
        text("SELECT session_id FROM login_sessions WHERE user_id = :uid LIMIT 1"),
        {"uid": int(user_id)},
    )).first()
    return left is not None


async def _reject_if_session_ended(user_id: str, issued_at, session_id: str = "") -> None:
    """A password change ends older tokens. Each open screen keeps its own login."""
    ended = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Session ended. Sign in again.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        from sqlalchemy import text
        from db import AsyncSessionLocal
        from db_marketplace import UserRecord
        async with AsyncSessionLocal() as session:
            account = await session.get(UserRecord, int(user_id))
            if account is None:
                return
            changed = _as_utc(getattr(account, "password_changed_at", None))
            if changed:
                if issued_at is None:
                    raise ended
                issued = datetime.fromtimestamp(int(issued_at), timezone.utc)
                if issued + timedelta(seconds=5) < changed:
                    raise ended
            if not session_id:
                raise ended
            await _ensure_login_sessions(session)
            current = (account.active_session_id or "").strip()
            if current:
                await session.execute(
                    text(
                        "INSERT OR IGNORE INTO login_sessions (session_id, user_id, seen_at) "
                        "VALUES (:sid, :uid, :seen)"
                    ),
                    {
                        "sid": current,
                        "uid": int(user_id),
                        "seen": (_as_utc(account.active_session_seen_at) or datetime.now(timezone.utc)).replace(tzinfo=None),
                    },
                )
            row = (await session.execute(
                text("SELECT seen_at FROM login_sessions WHERE session_id = :sid AND user_id = :uid"),
                {"sid": session_id, "uid": int(user_id)},
            )).first()
            if row is None:
                await session.commit()
                raise ended
            seen = _as_utc(row[0]) if not isinstance(row[0], str) else _as_utc(datetime.fromisoformat(row[0]))
            if seen is None or datetime.now(timezone.utc) - seen > SESSION_IDLE:
                await session.execute(
                    text("DELETE FROM login_sessions WHERE session_id = :sid"),
                    {"sid": session_id},
                )
                await session.commit()
                raise ended
            if datetime.now(timezone.utc) - seen > timedelta(seconds=20):
                now = datetime.now(timezone.utc)
                await session.execute(
                    text("UPDATE login_sessions SET seen_at = :seen WHERE session_id = :sid"),
                    {"seen": now.replace(tzinfo=None), "sid": session_id},
                )
                account.active_session_seen_at = now
                await session.commit()
            else:
                await session.commit()
    except HTTPException:
        raise
    except Exception:
        return


async def get_current_user(token: str = Depends(oauth2_scheme)) -> User:
    """Validate JWT token and return current user."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("user_id")
        email: str = payload.get("email")
        token_type: str = payload.get("type")
        
        if user_id is None or email is None:
            raise credentials_exception
        if token_type != "access":
            raise credentials_exception
        await _reject_if_session_ended(user_id, payload.get("iat"), payload.get("sid") or "")
        return User(user_id=user_id, email=email, name=email.split("@")[0], session_id=payload.get("sid") or "")
    except JWTError:
        raise credentials_exception


async def get_optional_user(token: Optional[str] = Depends(oauth2_scheme_optional)) -> Optional[User]:
    """Signed-in account when a token is present. A dead token is not treated as a guest."""
    if not token:
        return None
    return await get_current_user(token)


async def get_current_active_user(current_user: User = Depends(get_current_user)) -> User:
    """Ensure current user is active."""
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user
