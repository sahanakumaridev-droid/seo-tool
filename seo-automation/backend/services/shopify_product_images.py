"""Resolve Fragranzy product hero images from the connected Shopify catalog."""
from __future__ import annotations

import re

import httpx

from services.shopify_auth import normalize_store, resolve_shopify_token
from services.workspace_secrets import shopify_secret_for_slug

_API = "2024-10"


def _product_query(keyword: str) -> str:
    text = re.sub(r"\s+", " ", (keyword or "").strip())
    text = re.sub(
        r"\s+in\s+[A-Za-z][A-Za-z .'-]{1,72}(?:,\s*[A-Za-z][A-Za-z .' -]{1,40})?\s*$",
        "",
        text,
        flags=re.I,
    ).strip(" ,.-")
    return text or keyword or ""


def _score_title(query: str, title: str) -> int:
    q_tokens = {t for t in re.split(r"[^a-z0-9]+", query.lower()) if len(t) > 2}
    t_tokens = {t for t in re.split(r"[^a-z0-9]+", (title or "").lower()) if len(t) > 2}
    if not q_tokens or not t_tokens:
        return 0
    return len(q_tokens & t_tokens)


async def fragrance_shopify_hero(keyword: str) -> tuple[str, str] | None:
    """Return (image_url, alt_text) for the best-matching catalog product, if OAuth is configured."""
    query = _product_query(keyword)
    if len(query) < 3:
        return None
    sec = shopify_secret_for_slug("fragranzy")
    store = normalize_store(sec.get("shopify_store") or "")
    token = (sec.get("shopify_access_token") or "").strip()
    if not store or not token:
        try:
            from services.publish_credentials import from_settings

            creds = from_settings()
            store = normalize_store(creds.shopify_store) or store
            token = (await resolve_shopify_token(creds)) or token
        except Exception:
            pass
    if not store or not token:
        return None
    headers = {"X-Shopify-Access-Token": token}
    base = f"https://{store}/admin/api/{_API}"
    q_short = " ".join(query.split()[:6])
    async with httpx.AsyncClient(timeout=20) as client:
        best = None
        best_score = 0
        for search in (q_short, query[:48], " ".join(query.split()[:3])):
            if not search:
                continue
            res = await client.get(
                f"{base}/products.json",
                headers=headers,
                params={"limit": 25, "title": search, "fields": "id,title,image,images,handle"},
            )
            if res.status_code >= 400:
                continue
            for product in (res.json() or {}).get("products") or []:
                title = str(product.get("title") or "")
                score = _score_title(query, title)
                if score > best_score:
                    best_score = score
                    best = product
        if not best or best_score < 2:
            return None
        image = (best.get("image") or {}).get("src") or ""
        if not image:
            imgs = best.get("images") or []
            if imgs:
                image = str(imgs[0].get("src") or "")
        if not image:
            return None
        alt = str(best.get("title") or query).strip()
        return image, alt