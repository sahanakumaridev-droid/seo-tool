"""Publish SEO pages to a connected Shopify blog (per active workspace)."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_current_active_user
from db import get_session
from db_marketplace import UserRecord
from models.schemas import SEOBlock
from dataclasses import replace

from services.publish_credentials import from_settings
from services.shopify_auth import shopify_configured
from services.shopify_service import publish_article
from services.shopify_stats import shopify_write_calendar, shopify_write_stats, track_shopify_publish
from services.workspace_service import from_workspace_creds, load_workspace, resolve_workspace_id
from sqlalchemy import select

router = APIRouter()


def _merge_shopify(admin_global, workspace_creds):
    """Admin keeps global Custom Plugin Shopify unless the active workspace has its own credentials."""
    if shopify_configured(workspace_creds):
        return workspace_creds
    if shopify_configured(admin_global):
        return replace(
            workspace_creds,
            shopify_store=admin_global.shopify_store,
            shopify_access_token=admin_global.shopify_access_token,
            shopify_client_id=admin_global.shopify_client_id,
            shopify_client_secret=admin_global.shopify_client_secret,
            shopify_blog_id=workspace_creds.shopify_blog_id or admin_global.shopify_blog_id,
        )
    return workspace_creds


async def _credentials(request: Request, session: AsyncSession, user: UserRecord):
    global_creds = from_settings()
    is_admin = (user.role or "").lower() == "admin" or (user.email or "").lower() == "admin"
    try:
        wid = await resolve_workspace_id(request, session, user)
    except HTTPException:
        wid = None
    if wid is None:
        return global_creds
    row = await load_workspace(session, wid)
    if not row:
        raise HTTPException(status_code=404, detail="Workspace not found")
    workspace_creds = from_workspace_creds(row)
    if is_admin:
        return _merge_shopify(global_creds, workspace_creds)
    return workspace_creds


async def _db_user(session: AsyncSession, token_user) -> UserRecord:
    result = await session.execute(select(UserRecord).where(UserRecord.id == int(token_user.user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def _require_shopify_admin(user: UserRecord) -> None:
    role = (user.role or "").lower()
    email = (user.email or "").lower()
    if role != "admin" and email not in ("admin", "admin@zeorbit.com"):
        raise HTTPException(status_code=403, detail="Fragranzy (Shopify) is available to admins only.")


@router.post("/publish")
async def publish_single(
    block: SEOBlock,
    request: Request,
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    user = await _db_user(session, token_user)
    _require_shopify_admin(user)
    creds = await _credentials(request, session, user)
    if not shopify_configured(creds):
        raise HTTPException(
            status_code=400,
            detail=(
                "Shopify is not set up for this workspace. Open Workspaces → Fragranzy, "
                "confirm fragranzy.myshopify.com, Client ID, and Client secret (or shpat_ token), then Save."
            ),
        )
    try:
        result = await publish_article(block, creds)
        if result.get("success") and result.get("post_url"):
            await track_shopify_publish(
                url=result["post_url"],
                block=block,
                session=session,
                post_id=str(result.get("post_id") or ""),
            )
        return result
    except RuntimeError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/publish/bulk")
async def publish_bulk(
    pages: List[SEOBlock],
    request: Request,
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    user = await _db_user(session, token_user)
    _require_shopify_admin(user)
    creds = await _credentials(request, session, user)
    if not shopify_configured(creds):
        raise HTTPException(
            status_code=400,
            detail=(
                "Shopify is not set up for this workspace. Open Workspaces → Fragranzy, "
                "confirm store, Client ID, and Client secret, then Save."
            ),
        )
    results = []
    for block in pages:
        try:
            item = await publish_article(block, creds)
            if item.get("success") and item.get("post_url"):
                await track_shopify_publish(
                    url=item["post_url"],
                    block=block,
                    session=session,
                    post_id=str(item.get("post_id") or ""),
                )
            results.append(item)
        except RuntimeError as exc:
            results.append({"city": block.city or "", "success": False, "post_url": None, "error": str(exc)})
    if results and not any(item.get("success") for item in results):
        raise HTTPException(status_code=400, detail=results[0].get("error") or "Shopify publish failed.")
    return {"published": results, "count": sum(1 for item in results if item.get("success"))}


@router.get("/write-stats")
async def shopify_write_stats_route(
    request: Request,
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    """Counts for Generate Blog in Shopify mode (store blog, not ZeOrbit indexing)."""
    user = await _db_user(session, token_user)
    _require_shopify_admin(user)
    creds = await _credentials(request, session, user)
    if not shopify_configured(creds):
        from services.shopify_stats import shopify_write_stats_empty
        return shopify_write_stats_empty()
    return await shopify_write_stats(session, user, creds)


@router.get("/write-calendar")
async def shopify_write_calendar_route(
    request: Request,
    month: str = "",
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    """Shopify activity calendar — generated drafts and publishes per day."""
    user = await _db_user(session, token_user)
    _require_shopify_admin(user)
    creds = await _credentials(request, session, user)
    if not shopify_configured(creds):
        from services.shopify_stats import shopify_write_calendar_empty
        return shopify_write_calendar_empty(month=month)
    return await shopify_write_calendar(session, user, creds, month=month)