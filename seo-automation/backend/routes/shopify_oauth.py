"""One-time OAuth for merchant stores (client credentials do not work off-org)."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_current_active_user
from config import settings
from db import get_session
from db_marketplace import UserRecord
from db_workspaces import WorkspaceRecord
from services.workspace_secrets import merge_shopify_secret, shopify_secret_for_slug
from services.workspace_service import load_workspace, user_can_access_workspace

router = APIRouter()

SCOPES = "read_content,write_content"
_STATE_TTL_SEC = 600


def _public_base() -> str:
    base = (settings.PUBLIC_BASE_URL or settings.FRONTEND_URL or "").strip().rstrip("/")
    if base:
        return base
    return "https://seo.159.198.79.219.nip.io"


def _redirect_uri() -> str:
    return f"{_public_base()}/api/shopify/oauth/callback"


def _sign_state(payload: dict) -> str:
    body = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode()
    sig = hmac.new(settings.SECRET_KEY.encode(), body, hashlib.sha256).hexdigest()
    wrapped = {**payload, "sig": sig}
    return base64.urlsafe_b64encode(json.dumps(wrapped).encode()).decode()


def _verify_state(raw: str) -> dict:
    try:
        wrapped = json.loads(base64.urlsafe_b64decode(raw.encode()).decode())
    except (ValueError, json.JSONDecodeError):
        raise HTTPException(status_code=400, detail="Invalid OAuth state")
    sig = wrapped.pop("sig", "")
    body = json.dumps(wrapped, separators=(",", ":"), sort_keys=True).encode()
    expected = hmac.new(settings.SECRET_KEY.encode(), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise HTTPException(status_code=400, detail="OAuth state signature mismatch")
    if int(wrapped.get("exp", 0)) < int(time.time()):
        raise HTTPException(status_code=400, detail="OAuth state expired — start again.")
    return wrapped


async def _db_user(session: AsyncSession, token_user) -> UserRecord:
    result = await session.execute(select(UserRecord).where(UserRecord.id == int(token_user.user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def _authorize_url(shop: str, client_id: str, state: str) -> str:
    shop = shop.strip().lower()
    if not shop.endswith(".myshopify.com"):
        shop = f"{shop}.myshopify.com"
    q = urlencode(
        {
            "client_id": client_id,
            "scope": SCOPES,
            "redirect_uri": _redirect_uri(),
            "state": state,
        }
    )
    return f"https://{shop}/admin/oauth/authorize?{q}"


@router.post("/oauth/begin")
async def oauth_begin(
    workspace_id: int = Query(..., ge=1),
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    """Admin: returns Shopify authorize URL for a workspace (open in browser while logged into the store)."""
    user = await _db_user(session, token_user)
    if (user.role or "").lower() != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    if not await user_can_access_workspace(session, user, workspace_id):
        raise HTTPException(status_code=403, detail="No access to this workspace")
    row = await load_workspace(session, workspace_id)
    if not row:
        raise HTTPException(status_code=404, detail="Workspace not found")
    secrets = shopify_secret_for_slug(row.slug or "")
    store = secrets["shopify_store"] or (row.shopify_store or "").strip()
    client_id = secrets["shopify_client_id"] or (getattr(row, "shopify_client_id", None) or "").strip()
    client_secret = secrets["shopify_client_secret"]
    if not store or not client_id or not client_secret:
        raise HTTPException(
            status_code=400,
            detail="Server Shopify credentials missing for this workspace. Ask ZeOrbit to configure the Dev app on the VPS.",
        )
    state = _sign_state(
        {
            "slug": row.slug,
            "shop": store,
            "exp": int(time.time()) + _STATE_TTL_SEC,
        }
    )
    return {
        "authorize_url": _authorize_url(store, client_id, state),
        "redirect_uri": _redirect_uri(),
        "scopes": SCOPES,
        "workspace": row.slug,
        "instructions": (
            "Open authorize_url in this browser. Log into Shopify as the Fragranzy store owner if asked, "
            "click Install/Allow. You will land back on the SEO tool with a success message."
        ),
    }


def _callback_help_html(title: str, body: str) -> str:
    return f"""
    <!doctype html><html><head><meta charset="utf-8"><title>{title}</title></head>
    <body style="font-family:system-ui,sans-serif;max-width:560px;margin:48px auto;padding:0 20px;line-height:1.5;">
    <h1 style="font-size:1.25rem;">{title}</h1>
    <p>{body}</p>
    <p><a href="{_public_base()}/workspaces">Open Workspaces</a> and click <strong>Connect Shopify (one-time)</strong> for Fragranzy.</p>
    </body></html>
    """


@router.get("/oauth/callback")
async def oauth_callback(
    code: str | None = Query(None),
    shop: str | None = Query(None),
    state: str | None = Query(None),
):
    """Shopify redirects here after the merchant approves scopes."""
    if not code or not shop or not state:
        return HTMLResponse(
            _callback_help_html(
                "Start from Workspaces",
                "This page only works after Shopify sends you here with <code>?code=…&amp;shop=…&amp;state=…</code>. "
                "Opening the callback URL by itself will not connect the store.",
            ),
            status_code=400,
        )
    meta = _verify_state(state)
    slug = (meta.get("slug") or "").strip().lower()
    secrets = shopify_secret_for_slug(slug)
    client_id = secrets["shopify_client_id"]
    client_secret = secrets["shopify_client_secret"]
    if not client_id or not client_secret:
        raise HTTPException(status_code=500, detail="Missing server credentials for workspace")
    shop_host = shop.strip().lower()
    if not shop_host.endswith(".myshopify.com"):
        shop_host = f"{shop_host}.myshopify.com"
    token_url = f"https://{shop_host}/admin/oauth/access_token"
    async with httpx.AsyncClient(timeout=30) as client:
        res = await client.post(
            token_url,
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "code": code,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
    if res.status_code >= 400:
        detail = (res.text or "")[:300]
        raise HTTPException(status_code=502, detail=f"Shopify token exchange failed: {detail}")
    data = res.json() or {}
    token = str(data.get("access_token") or "").strip()
    if not token:
        raise HTTPException(status_code=502, detail="Shopify returned no access token")
    merge_shopify_secret(
        slug,
        {
            "shopify_store": shop_host,
            "shopify_access_token": token,
        },
    )
    ok_html = f"""
    <!doctype html><html><head><meta charset="utf-8"><title>Shopify connected</title></head>
    <body style="font-family:system-ui,sans-serif;max-width:520px;margin:48px auto;padding:0 20px;">
    <h1 style="color:#1d7a3a;">Shopify connected</h1>
    <p>Workspace <strong>{slug}</strong> now has an Admin API token on the server only (not shown here).</p>
    <p><a href="{_public_base()}/workspaces">Back to Workspaces</a> · try publishing a blog post.</p>
    </body></html>
    """
    return HTMLResponse(ok_html)


@router.get("/oauth/redirect-setup")
async def redirect_setup(token_user=Depends(get_current_active_user)):
    """Reminder of the exact URL to add in Dev Dashboard → App → URLs."""
    if (getattr(token_user, "role", None) or "").lower() != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    uri = _redirect_uri()
    return {
        "allowed_redirect_url": uri,
        "dev_dashboard_path": "ZeOrbit SEO → Settings (or App setup) → Allowed redirection URL(s)",
    }