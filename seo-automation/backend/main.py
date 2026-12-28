import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Depends, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, HTMLResponse, PlainTextResponse, Response, RedirectResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from fastapi.staticfiles import StaticFiles
from db import get_session
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from routes import locations, content, pages, keywords, wordpress, workspaces as workspaces_routes
from routes import social, leads, jobs, images, seo_audit, google_ads, gbp
try:
    from routes import google_live
except ImportError:  # older deploys may lack this module
    google_live = None
from db import init_db
import db_marketplace  # registers marketplace ORM models with Base
import db_workspaces  # workspaces + members
from logging_config import setup_logging, logger
from config import settings
import uuid

# Setup logging
setup_logging()

limiter = Limiter(key_func=get_remote_address)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for startup/shutdown."""
    import asyncio
    from db import AsyncSessionLocal
    from services import index_automation

    logger.info("Starting SEO Automation API v2.1")
    from services.publish_config import apply_saved
    from services.gbp_studio_config import apply_saved as apply_gbp_saved
    apply_saved()
    apply_gbp_saved()
    await init_db()
    from services.workspace_migrations import migrate_workspace_shopify_oauth

    await migrate_workspace_shopify_oauth()
    from routes.marketplace_auth import ensure_local_admin
    await ensure_local_admin()
    from routes.workspaces import bootstrap_workspaces
    async with AsyncSessionLocal() as session:
        await bootstrap_workspaces(session)
    logger.info("Database initialized")

    stop = asyncio.Event()

    async def _index_loop():
        await asyncio.sleep(20)
        while not stop.is_set():
            try:
                async with AsyncSessionLocal() as session:
                    await index_automation.run_cycle(session, reason="schedule")
            except Exception:
                logger.exception("Index automation cycle failed")
            try:
                await asyncio.wait_for(stop.wait(), timeout=index_automation.interval_seconds())
            except asyncio.TimeoutError:
                pass

    async def _schedule_loop():
        await asyncio.sleep(25)
        while not stop.is_set():
            try:
                from services.schedule_service import publish_due_pages
                async with AsyncSessionLocal() as session:
                    await publish_due_pages(session)
            except Exception:
                logger.exception("Scheduled publish cycle failed")
            try:
                await asyncio.wait_for(stop.wait(), timeout=60)
            except asyncio.TimeoutError:
                pass

    async def _news_loop():
        await asyncio.sleep(12)
        while not stop.is_set():
            try:
                from services.news_rss import sync_enabled
                async with AsyncSessionLocal() as session:
                    await sync_enabled(session)
            except Exception:
                logger.exception("News RSS sync failed")
            try:
                await asyncio.wait_for(stop.wait(), timeout=30 * 60)
            except asyncio.TimeoutError:
                pass

    task = asyncio.create_task(_index_loop())
    sched_task = asyncio.create_task(_schedule_loop())
    news_task = asyncio.create_task(_news_loop())
    yield
    stop.set()
    task.cancel()
    sched_task.cancel()
    news_task.cancel()
    logger.info("Shutting down SEO Automation API")


app = FastAPI(
    title="SEO Automation API",
    version="2.1.0",
    description="AI-powered SEO automation with streaming, semantic search, and multi-model AI",
    lifespan=lifespan
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ── Middleware ──────────────────────────────────────────────────
class RequestIDMiddleware:
    """Add request ID to all requests for tracing."""
    def __init__(self, app):
        self.app = app
    
    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            request_id = str(uuid.uuid4())
            scope["request_id"] = request_id
            
            async def send_with_id(message):
                if message["type"] == "http.response.start":
                    headers = list(message.get("headers", []))
                    headers.append((b"x-request-id", request_id.encode()))
                    message["headers"] = headers
                await send(message)
            
            await self.app(scope, receive, send_with_id)
        else:
            await self.app(scope, receive, send)


app.add_middleware(RequestIDMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin for origin in [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:5175",
            "http://127.0.0.1:5180",
            "https://zeorbit.com",
            "https://www.zeorbit.com",
            "https://vation-olive.vercel.app",
            "https://vation-seo-tool.vercel.app",
            "https://hg-seo-tool.vercel.app",
            os.getenv("FRONTEND_URL", ""),
        ] if origin
    ],
    allow_origin_regex=r"https://([a-z0-9-]+\.)?(zeorbit\.com|vercel\.app)",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Serves brand assets (e.g. /static/zeorbit-logo.png) used in generated
# location pages, which are rendered server-side and can't reach into the
# frontend's own /public folder.
app.mount("/static", StaticFiles(directory="static"), name="static")


# ── Exception Handlers ──────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Log unexpected errors. Do not swallow HTTP 4xx or validation errors."""
    if isinstance(exc, (HTTPException, StarletteHTTPException, RequestValidationError)):
        raise exc
    request_id = request.scope.get("request_id", "unknown") if isinstance(request.scope, dict) else "unknown"
    logger.exception(
        "Unhandled exception path=%s method=%s request_id=%s",
        request.url.path,
        request.method,
        request_id,
    )
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error",
            "request_id": request_id
        }
    )


# ── Routes ──────────────────────────────────────────────────────
# Core routes
app.include_router(locations.router, prefix="/api/locations", tags=["Locations"])
app.include_router(content.router,   prefix="/api/content",   tags=["Content"])
from routes import blog as blog_routes
app.include_router(blog_routes.router, prefix="/api/blog", tags=["Blog"])
app.include_router(pages.router,     prefix="/api/pages",     tags=["Pages"])
from routes import tracking as tracking_routes
app.include_router(tracking_routes.router, prefix="/api/tracking", tags=["Tracking"])
from routes import news as news_routes
app.include_router(news_routes.router, prefix="/api/news", tags=["News"])
app.include_router(keywords.router,  prefix="/api/keywords",  tags=["Keywords"])
app.include_router(wordpress.router, prefix="/api/wordpress", tags=["WordPress"])
from routes import shopify as shopify_routes
from routes import shopify_oauth as shopify_oauth_routes
app.include_router(shopify_routes.router, prefix="/api/shopify", tags=["Shopify"])
app.include_router(shopify_oauth_routes.router, prefix="/api/shopify", tags=["Shopify"])
app.include_router(workspaces_routes.router, prefix="/api/workspaces", tags=["Workspaces"])
from routes import publish_config as publish_config_routes
app.include_router(publish_config_routes.router, prefix="/api/publish-config", tags=["Publish config"])
app.include_router(social.router,    prefix="/api/social",    tags=["Social Media"])
app.include_router(leads.router,     prefix="/api/leads",     tags=["Leads"])
from routes import prospects as prospect_routes
app.include_router(prospect_routes.router, prefix="/api/prospects", tags=["Prospects"])
app.include_router(jobs.router,      prefix="/api/jobs",      tags=["Jobs"])
app.include_router(images.router,    prefix="/api/images",    tags=["Images"])
app.include_router(seo_audit.router, prefix="/api/seo-audit", tags=["Site Audit"])
app.include_router(google_ads.router, prefix="/api/google-ads", tags=["Google Ads"])
app.include_router(gbp.router,        prefix="/api/gbp",        tags=["Google Business Profile"])
from routes import google_reviews
app.include_router(google_reviews.router, prefix="/api/google-reviews", tags=["Google Reviews"])
if google_live is not None:
    app.include_router(google_live.router, prefix="/api/google",     tags=["Google Live Automation"])

from routes import indexing
app.include_router(indexing.router,  prefix="/api/indexing",  tags=["Google Indexing"])

from routes import seo_indexing
app.include_router(seo_indexing.router, prefix="/api/seo-indexing", tags=["Google Search Automation"])

from routes import rankings
app.include_router(rankings.router, prefix="/api/rankings", tags=["Rankings"])

from routes import top3_engine
app.include_router(top3_engine.router, prefix="/api/top3", tags=["Top 3 Engine"])

# Instagram auto-posting
from routes import instagram
app.include_router(instagram.router, prefix="/api/instagram", tags=["Instagram"])

# 2026 AI-Tech routes
from routes import auth, streaming, semantic
app.include_router(auth.router,      prefix="/api/auth",      tags=["Authentication"])
app.include_router(streaming.router, prefix="/api/stream",    tags=["Streaming"])
app.include_router(semantic.router,  prefix="/api/semantic",  tags=["Semantic Search & AI"])

# ── Marketplace routes ──────────────────────────────────────────
from routes import marketplace_auth, marketplace
app.include_router(marketplace_auth.router, prefix="/api/users",       tags=["Users & Auth"])
app.include_router(marketplace.router,      prefix="/api/marketplace",  tags=["Marketplace"])


# ── Health & Observability ─────────────────────────────────────
@app.api_route("/health", methods=["GET", "HEAD"])
@app.api_route("/api/health", methods=["GET", "HEAD"])
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "version": "2.1.0",
        "environment": settings.ENVIRONMENT
    }


@app.get("/metrics")
async def metrics():
    """Prometheus metrics endpoint."""
    try:
        from prometheus_client import generate_latest
        return generate_latest()
    except Exception as e:
        logger.error(f"Metrics generation failed: {e}")
        return {"error": "Metrics unavailable"}


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "status": "ok",
        "message": "SEO Automation API v2.1 running",
        "docs": "/docs",
        "health": "/health"
    }


@app.api_route("/robots.txt", methods=["GET", "HEAD"], response_class=PlainTextResponse, tags=["Public Pages"])
async def robots_txt(request: Request):
    """Allow search + LLM crawlers; point them at page/post sitemaps and llms.txt."""
    from routes.pages import _public_base
    base = _public_base(request).rstrip("/")
    return (
        "User-agent: *\n"
        "Allow: /\n"
        "Allow: /llms.txt\n"
        "Allow: /.well-known/llms.txt\n"
        "\n"
        "User-agent: Googlebot\nAllow: /\n"
        "User-agent: Google-Extended\nAllow: /\nAllow: /llms.txt\n"
        "User-agent: Google-CloudVertexBot\nAllow: /\nAllow: /llms.txt\n"
        "User-agent: Google-InspectionTool\nAllow: /\n"
        "User-agent: bingbot\nAllow: /\n"
        "User-agent: Applebot\nAllow: /\n"
        "User-agent: Applebot-Extended\nAllow: /\nAllow: /llms.txt\n"
        "User-agent: GPTBot\nAllow: /\nAllow: /llms.txt\n"
        "User-agent: ChatGPT-User\nAllow: /\nAllow: /llms.txt\n"
        "User-agent: OAI-SearchBot\nAllow: /\n"
        "User-agent: ClaudeBot\nAllow: /\nAllow: /llms.txt\n"
        "User-agent: Claude-User\nAllow: /\n"
        "User-agent: Claude-SearchBot\nAllow: /\n"
        "User-agent: PerplexityBot\nAllow: /\nAllow: /llms.txt\n"
        "User-agent: Amazonbot\nAllow: /\n"
        "User-agent: DuckDuckBot\nAllow: /\n"
        "User-agent: Bytespider\nAllow: /\n"
        "User-agent: CCBot\nAllow: /\n"
        "User-agent: meta-externalagent\nAllow: /\n"
        f"\nSitemap: {base}/sitemap.xml\n"
        f"Sitemap: {base}/page-sitemap.xml\n"
        f"Sitemap: {base}/post-sitemap.xml\n"
    )


@app.get("/google{token}.html", response_class=PlainTextResponse, tags=["Public Pages"])
async def google_site_verification_file(token: str):
    """Serve Search Console HTML-file verification when configured."""
    fname = (settings.GSC_VERIFICATION_FILENAME or "").strip()
    body = (settings.GSC_VERIFICATION_FILE_BODY or "").strip()
    expected = f"google{token}.html"
    if not fname or not body or fname != expected:
        return PlainTextResponse("Not found", status_code=404)
    return PlainTextResponse(body, media_type="text/html")


_INDEXNOW_KEY = (getattr(settings, "INDEXNOW_KEY", "") or "").strip()
if _INDEXNOW_KEY:
    @app.api_route(
        f"/{_INDEXNOW_KEY}.txt",
        methods=["GET", "HEAD"],
        response_class=PlainTextResponse,
        tags=["Public Pages"],
    )
    async def indexnow_key_file():
        return _INDEXNOW_KEY


def _content_kind_of(block) -> str:
    if isinstance(block, dict):
        ct = (block.get("content_type") or "service").lower()
    else:
        ct = "service"
    return "post" if ct in ("blog", "post") else "page"


# Real ZeOrbit marketing routes that must always appear in page-sitemap.xml
# (Google must discover these even when no SEO tool pages are published yet).
_SITE_MENU_PATHS = (
    "/",
    "/website-designing",
    "/mobile-apps",
    "/seo-ppc",
    "/custom-software",
    "/portfolio",
    "/contact",
    "/blogs",
    "/news",
    "/areas",
    "/industries",
    "/website-design-san-diego",
    "/wordpress-development-san-diego",
    "/mobile-app-development-san-diego",
    "/shopify-website-development",
    "/custom-software-development",
    "/seo-services-san-diego",
    "/web-designer-near-me",
    "/privacy-policy",
)

# Slugs that must never be treated as SEO articles / sitemap entries.
_RESERVED_ARTICLE_SLUGS = {
    "docs", "redoc", "openapi.json", "health", "metrics", "static",
    "robots.txt", "sitemap.xml", "page-sitemap.xml", "post-sitemap.xml", "favicon.ico", "api",
    "blog", "blogs", "news", "contact", "portfolio", "areas", "industries", "privacy-policy",
    f"{_INDEXNOW_KEY}.txt" if _INDEXNOW_KEY else "indexnow.txt",
    "website-designing", "mobile-apps", "seo-ppc", "custom-software",
    "web-designer-near-me",
    "website-design-san-diego",
    "wordpress-development-san-diego",
    "mobile-app-development-san-diego",
    "shopify-website-development",
    "custom-software-development",
    "seo-services-san-diego",
    "us-only", "revamp-preview",
}


def _slug_from_public_url(url: str) -> str:
    raw = (url or "").strip()
    if not raw:
        return ""
    try:
        from urllib.parse import urlparse
        path = urlparse(raw).path or ""
    except Exception:
        path = raw
    return path.strip("/").split("/")[0].strip().lower()


async def _sitemap_urlset(request, session, kind: str | None):
    """Build page/post sitemaps.

    Page sitemap = marketing menu + location/service pages (never blogs).
    Post sitemap = published blog posts only (never location pages).
    """
    from routes.pages import _public_base, _reader_base
    from services.sitemap_service import editorial_page_urls, editorial_post_urls, urlset_xml

    base = _reader_base(request).rstrip("/")
    if kind == "post":
        entries = await editorial_post_urls(session, site_base=base)
        xml = urlset_xml(entries)
    else:
        entries = await editorial_page_urls(session, site_base=base)
        xml = urlset_xml(entries, priority="1.0")
    return Response(
        content=xml,
        media_type="application/xml",
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "Pragma": "no-cache",
        },
    )


@app.api_route("/sitemap.xml", methods=["GET", "HEAD"], tags=["Public Pages"])
async def sitemap_xml(request: Request, session=Depends(get_session)):
    """Sitemap index pointing at page vs post sitemaps."""
    from routes.pages import _reader_base
    base = _reader_base(request)
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        f"<sitemap><loc>{base}/page-sitemap.xml</loc></sitemap>"
        f"<sitemap><loc>{base}/post-sitemap.xml</loc></sitemap>"
        "</sitemapindex>"
    )
    return Response(
        content=xml,
        media_type="application/xml",
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "Pragma": "no-cache",
        },
    )


@app.api_route("/page-sitemap.xml", methods=["GET", "HEAD"], tags=["Public Pages"])
async def page_sitemap_xml(request: Request, session=Depends(get_session)):
    return await _sitemap_urlset(request, session, "page")


@app.api_route("/post-sitemap.xml", methods=["GET", "HEAD"], tags=["Public Pages"])
async def post_sitemap_xml(request: Request, session=Depends(get_session)):
    return await _sitemap_urlset(request, session, "post")


# ── Public published articles at /{slug} (never /p/ in the address bar) ──

async def _render_public_article(slug: str, request: Request, session):
    from sqlalchemy import select
    from db import PageRecord
    from models.schemas import SEOBlock
    from services.public_page_service import render_public_html
    from routes.pages import _public_base

    result = await session.execute(select(PageRecord).where(PageRecord.slug == slug))
    row = result.scalar_one_or_none()
    if not row:
        from routes.pages import _public_base
        home = f"{_public_base(request).rstrip('/')}/"
        return RedirectResponse(url=home, status_code=302)
    raw = dict(row.seo_block or {})
    if str(raw.get("publish_status") or "").lower() == "draft":
        from routes.pages import _public_base
        home = f"{_public_base(request).rstrip('/')}/"
        return RedirectResponse(url=home, status_code=302)
    title = raw.get("title") or raw.get("h1") or raw.get("keyword") or "Article"
    raw.setdefault("city", "")
    raw.setdefault("state", "")
    raw.setdefault("business_type", raw.get("detected_industry") or "Blog")
    raw.setdefault("title", title)
    raw.setdefault("meta_description", title)
    raw.setdefault("h1", title)
    raw.setdefault("h2s", [])
    raw.setdefault("h3s", [])
    raw.setdefault("content", raw.get("content_html") or "")
    raw.setdefault("faqs", [])
    raw.setdefault("cta", raw.get("button_label") or "Start the brief")
    raw.setdefault("schema_markup", {})
    if not isinstance(raw.get("keywords"), dict):
        raw["keywords"] = {
            "primary": raw.get("primary_keyword") or raw.get("keyword") or title,
            "secondary": raw.get("related_keywords") or [],
            "long_tail": [],
            "near_me": [],
            "user_questions": [],
        }
    if raw.get("content_html"):
        raw["content_type"] = "blog"
    block = SEOBlock(**raw)
    public_url = f"{_public_base(request)}/{slug}"
    return HTMLResponse(render_public_html(block, public_url))


@app.api_route("/p/{slug}", methods=["GET", "HEAD"], tags=["Public Pages"])
async def public_page_legacy(slug: str, request: Request):
    """Old /p/{slug} links 301 to /{slug} so /p/ never stays in the URL."""
    from routes.pages import _public_base
    return RedirectResponse(url=f"{_public_base(request)}/{slug}", status_code=301)


@app.api_route("/{slug}", methods=["GET", "HEAD"], response_class=HTMLResponse, tags=["Public Pages"])
async def public_page(slug: str, request: Request, session=Depends(get_session)):
    """Serve a published page at https://zeorbit.com/{keyword}-{city}."""
    if slug in _RESERVED_ARTICLE_SLUGS or "." in slug:
        return HTMLResponse("Not found", status_code=404)
    return await _render_public_article(slug, request, session)
