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


SESSION_LOCK = timedelta(hours=12)
ALREADY_IN_USE = "This login is already in use on another screen. Log out there before signing in here."


def _as_utc(value):
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def single_session_account(account) -> bool:
    """Members keep one live login. The admin account can stay signed in where it already is."""
    if account is None:
        return False
    email = (getattr(account, "email", None) or "").strip().lower()
    role = (getattr(account, "role", None) or "").strip().lower()
    if email in ("admin", "admin@zeorbit.com") or role == "admin":
        return False
    return True


def session_is_live(account) -> bool:
    if not (getattr(account, "active_session_id", None) or "").strip():
        return False
    seen = _as_utc(getattr(account, "active_session_seen_at", None))
    if seen is None:
        return False
    return datetime.now(timezone.utc) - seen < SESSION_LOCK


async def _reject_if_session_ended(user_id: str, issued_at, session_id: str = "") -> None:
    """A password change or a newer login ends every other token."""
    ended = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Session ended. Sign in again.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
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
            if single_session_account(account):
                current = (account.active_session_id or "").strip()
                if not session_id or session_id != current or not session_is_live(account):
                    raise ended
                seen = _as_utc(account.active_session_seen_at)
                if seen is None or datetime.now(timezone.utc) - seen > timedelta(seconds=60):
                    account.active_session_seen_at = datetime.now(timezone.utc)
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
        return User(user_id=user_id, email=email, name=email.split("@")[0])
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
