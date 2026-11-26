"""Publish one SEO page as a live Shopify blog article."""
import re

import httpx
from models.schemas import SEOBlock
from services.publish_credentials import PublishCredentials, from_settings
from services.shopify_auth import normalize_store, resolve_shopify_token

_API = "2024-10"


def _html(block: SEOBlock) -> str:
    html = (getattr(block, "content_html", None) or "").strip()
    if html:
        return html
    parts = []
    if (block.intro or "").strip():
        parts.append(f"<p>{block.intro}</p>")
    if (block.content or "").strip():
        parts.append("".join(f"<p>{line}</p>" for line in block.content.split("\n") if line.strip()))
    return "\n".join(parts) or f"<p>{block.title}</p>"


def _article_image(block: SEOBlock) -> dict[str, str] | None:
    url = (getattr(block, "featured_image_url", None) or "").strip()
    if not url:
        html = (getattr(block, "content_html", None) or "")
        match = re.search(r'<img[^>]*class="[^"]*blog-hero[^"]*"[^>]*src="([^"]+)"', html, re.I)
        if not match:
            match = re.search(r'<img[^>]*src="([^"]+)"[^>]*class="[^"]*blog-hero', html, re.I)
        if match:
            url = match.group(1).strip()
    if not url and getattr(block, "in_content_images", None):
        for asset in block.in_content_images:
            src = getattr(asset, "url", None) or (asset.get("url") if isinstance(asset, dict) else "")
            if src:
                url = str(src).strip()
                break
    if not url:
        return None
    alt = (block.title or block.h1 or block.focus_keyword or "Blog").strip()
    return {"src": url, "alt": alt}


def _article_payload(block: SEOBlock) -> dict:
    article = {
        "title": block.title or block.h1 or "Untitled",
        "body_html": _html(block),
        "author": "Fragranzy",
        "tags": (block.focus_keyword or ""),
        "published": True,
    }
    if (block.meta_description or "").strip():
        article["summary_html"] = f"<p>{block.meta_description}</p>"
    body = _html(block)
    image = _article_image(block)
    # Featured image is already in body_html as .blog-hero on Generate Blog posts.
    # Avoid a second Shopify CDN fetch that can 422 when Unsplash blocks their crawler.
    if image and "blog-hero" not in body:
        article["image"] = image
    return article


async def publish_article(block: SEOBlock, creds: PublishCredentials | None = None) -> dict:
    from services.shopify_images import normalize_blog_images

    creds = creds or from_settings()
    store = normalize_store(creds.shopify_store)
    token = await resolve_shopify_token(creds)
    headers = {"X-Shopify-Access-Token": token, "Content-Type": "application/json"}
    base = f"https://{store}/admin/api/{_API}"
    if getattr(block, "content_html", None):
        block = block.model_copy(update={"content_html": await normalize_blog_images(block.content_html)})
    async with httpx.AsyncClient(timeout=30) as client:
        blog_id = (creds.shopify_blog_id or "").strip()
        blog_handle = ""
        if blog_id:
            blog_res = await client.get(f"{base}/blogs/{blog_id}.json", headers=headers)
            if blog_res.status_code < 400:
                blog_handle = ((blog_res.json() or {}).get("blog") or {}).get("handle") or ""
        if not blog_id:
            listed = await client.get(f"{base}/blogs.json", headers=headers)
            if listed.status_code >= 400:
                raise RuntimeError("Shopify refused the blog list. Check the store domain and access token.")
            blogs = (listed.json() or {}).get("blogs") or []
            if not blogs:
                raise RuntimeError("This Shopify store has no blog yet.")
            blog_id = str(blogs[0].get("id") or "")
            blog_handle = blogs[0].get("handle") or ""
        article = _article_payload(block)
        created = await client.post(
            f"{base}/blogs/{blog_id}/articles.json",
            headers=headers,
            json={"article": article},
        )
        if created.status_code >= 400:
            raise RuntimeError("Shopify did not publish the article. Check the blog id and the app permission for content.")
        data = (created.json() or {}).get("article") or {}
        handle = data.get("handle") or ""
        shop_res = await client.get(f"{base}/shop.json", headers=headers)
        domain = store
        if shop_res.status_code < 400:
            domain = ((shop_res.json() or {}).get("shop") or {}).get("domain") or domain
        if handle and blog_handle:
            url = f"https://{domain}/blogs/{blog_handle}/{handle}"
        elif handle:
            url = f"https://{domain}/blogs/{handle}"
        else:
            url = ""
        return {"city": block.city or "", "success": True, "post_id": data.get("id"), "post_url": url, "error": None}


async def update_article(
    article_id: int | str,
    block: SEOBlock,
    creds: PublishCredentials | None = None,
) -> dict:
    from services.shopify_images import normalize_blog_images

    creds = creds or from_settings()
    store = normalize_store(creds.shopify_store)
    token = await resolve_shopify_token(creds)
    headers = {"X-Shopify-Access-Token": token, "Content-Type": "application/json"}
    base = f"https://{store}/admin/api/{_API}"
    if getattr(block, "content_html", None):
        block = block.model_copy(update={"content_html": await normalize_blog_images(block.content_html)})
    blog_id = (creds.shopify_blog_id or "").strip()
    async with httpx.AsyncClient(timeout=45) as client:
        if not blog_id:
            listed = await client.get(f"{base}/blogs.json", headers=headers)
            blogs = ((listed.json() or {}).get("blogs") or []) if listed.status_code < 400 else []
            blog_id = str(blogs[0].get("id") or "") if blogs else ""
        if not blog_id:
            raise RuntimeError("Could not resolve Shopify blog id.")
        article = _article_payload(block)
        updated = await client.put(
            f"{base}/blogs/{blog_id}/articles/{article_id}.json",
            headers=headers,
            json={"article": article},
        )
        if updated.status_code >= 400:
            raise RuntimeError(f"Shopify did not update the article. ({updated.status_code}) {(updated.text or '')[:240]}")
        data = (updated.json() or {}).get("article") or {}
        handle = data.get("handle") or ""
        blog_handle = ""
        blog_res = await client.get(f"{base}/blogs/{blog_id}.json", headers=headers)
        if blog_res.status_code < 400:
            blog_handle = ((blog_res.json() or {}).get("blog") or {}).get("handle") or ""
        shop_res = await client.get(f"{base}/shop.json", headers=headers)
        domain = store
        if shop_res.status_code < 400:
            domain = ((shop_res.json() or {}).get("shop") or {}).get("domain") or domain
        url = f"https://{domain}/blogs/{blog_handle}/{handle}" if handle and blog_handle else ""
        return {"success": True, "post_id": data.get("id"), "post_url": url, "error": None}
