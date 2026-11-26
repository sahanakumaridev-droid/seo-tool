"""Ensure blog images resolve before Shopify publish (some Unsplash IDs 404)."""
from __future__ import annotations

import re

import httpx

_FALLBACK_HERO = "https://images.unsplash.com/photo-1541643600914-78b084683601?w=1200&h=675&fit=crop&auto=format&q=80"

# Broken IDs we replace everywhere in Shopify body HTML.
_BAD_UNSPLASH_IDS = frozenset(
    {
        "1588405883393-7b4234de71f7",
        "1595426115790-8e4869e7e2f3",
    }
)


def _decode_src(src: str) -> str:
    return (src or "").replace("&amp;", "&").strip()


def _safe_attr(url: str) -> str:
    return url.replace("&", "&amp;")


async def _url_ok(url: str, client: httpx.AsyncClient) -> bool:
    try:
        res = await client.head(url, follow_redirects=True)
        if res.status_code == 405:
            res = await client.get(url, follow_redirects=True)
        return res.status_code < 400
    except httpx.HTTPError:
        return False


async def normalize_blog_images(html: str) -> str:
    if not (html or "").strip():
        return html or ""
    async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
        fallback_ok = await _url_ok(_FALLBACK_HERO, client)
        parts: list[str] = []
        last = 0
        for match in re.finditer(r'(<img\b[^>]*\bsrc=")([^"]+)(")', html, re.I):
            parts.append(html[last : match.start(1)])
            prefix, raw, suffix = match.group(1), match.group(2), match.group(3)
            url = _decode_src(raw)
            if any(bad in url for bad in _BAD_UNSPLASH_IDS):
                url = _FALLBACK_HERO
            elif not await _url_ok(url, client) and fallback_ok:
                url = _FALLBACK_HERO
            parts.append(f"{prefix}{_safe_attr(url)}{suffix}")
            last = match.end()
        out = "".join(parts) + html[last:]
        if "blog-hero" not in out and fallback_ok:
            insert = f'<img class="blog-hero" src="{_safe_attr(_FALLBACK_HERO)}" alt="Fragrance guide">'
            out = re.sub(r"(</h1>)", r"\1\n" + insert, out, count=1, flags=re.I)
        return out