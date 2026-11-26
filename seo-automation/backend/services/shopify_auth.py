"""Shopify Admin API tokens: static shpat_* or Dev Dashboard client credentials."""
from __future__ import annotations

import time

import httpx

from config import settings
from services.publish_credentials import PublishCredentials

_token_cache: dict[str, tuple[str, float]] = {}
_CACHE_TTL_SEC = 23 * 3600


def normalize_store(raw: str) -> str:
    store = (raw or "").strip()
    for prefix in ("https://", "http://"):
        if store.startswith(prefix):
            store = store[len(prefix) :]
    return store.strip("/")


def shopify_configured(creds: PublishCredentials) -> bool:
    store = normalize_store(creds.shopify_store)
    if not store:
        return False
    if (creds.shopify_access_token or "").strip():
        return True
    cid = (creds.shopify_client_id or settings.SHOPIFY_CLIENT_ID or "").strip()
    sec = (creds.shopify_client_secret or settings.SHOPIFY_CLIENT_SECRET or "").strip()
    return bool(cid and sec)


async def resolve_shopify_token(creds: PublishCredentials) -> str:
    static = (creds.shopify_access_token or "").strip()
    if static:
        return static
    store = normalize_store(creds.shopify_store)
    client_id = (creds.shopify_client_id or settings.SHOPIFY_CLIENT_ID or "").strip()
    client_secret = (creds.shopify_client_secret or settings.SHOPIFY_CLIENT_SECRET or "").strip()
    if not store or not client_id or not client_secret:
        raise RuntimeError(
            "Shopify is not connected. Add the store plus Client ID and Client secret "
            "(Dev Dashboard app) or a legacy shpat_ token under Workspaces."
        )
    cache_key = f"{store}|{client_id}"
    now = time.time()
    cached = _token_cache.get(cache_key)
    if cached and cached[1] > now:
        return cached[0]
    url = f"https://{store}/admin/oauth/access_token"
    async with httpx.AsyncClient(timeout=30) as client:
        res = await client.post(
            url,
            data={
                "grant_type": "client_credentials",
                "client_id": client_id,
                "client_secret": client_secret,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
    if res.status_code >= 400:
        body = res.text or ""
        if "shop_not_permitted" in body:
            raise RuntimeError(
                "This store is a live merchant shop (not a Dev Dashboard dev store). "
                "Client ID + secret alone cannot mint tokens here—Shopify returns shop_not_permitted. "
                "Use a one-time OAuth install to save an offline Admin API token on the server, "
                "or switch the app to public distribution and use client-assertion tokens."
            )
        if "app_not_installed" in body:
            raise RuntimeError(
                "ZeOrbit SEO Tool is not installed on this Shopify store yet. "
                "In Partners → Apps → ZeOrbit SEO Tool → Custom distribution, generate an install link "
                "for fragranzy.myshopify.com, open it, and click Install. Then try publishing again."
            )
        if res.status_code == 401 or "invalid_client" in body:
            raise RuntimeError(
                "Shopify rejected the Client ID or Client secret. "
                "Workspaces → Fragranzy → paste the Client secret from Dev Dashboard → Credentials → Save."
            )
        detail = body[:240]
        raise RuntimeError(
            "Shopify refused client credentials. Confirm the app is installed and scopes include "
            f"read_content and write_content. ({res.status_code}) {detail}"
        )
    token = str((res.json() or {}).get("access_token") or "").strip()
    if not token:
        raise RuntimeError("Shopify returned no access token.")
    _token_cache[cache_key] = (token, now + _CACHE_TTL_SEC)
    return token