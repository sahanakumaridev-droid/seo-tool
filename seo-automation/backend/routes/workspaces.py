"""Multi-client workspaces: list, update integrations, members."""
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

import httpx
from auth import get_current_active_user
from db import get_session
from db_marketplace import UserRecord
from db_workspaces import WorkspaceRecord, WorkspaceMemberRecord
from services.shopify_auth import resolve_shopify_token
from services.workspace_secrets import shopify_secret_for_slug
from services.workspace_service import (
    ensure_default_workspaces,
    from_workspace_creds,
    list_workspaces_for_user,
    load_workspace,
    user_can_access_workspace,
    workspace_project_view,
    workspace_publish_view,
)


def _workspace_view(row: WorkspaceRecord, user: UserRecord | None = None) -> dict:
    view = workspace_publish_view(row, public=True)
    if user and (user.role or "").lower() != "admin":
        view.pop("shopify_connected", None)
        view.pop("shopify_publish_ready", None)
    return view

router = APIRouter()


class WorkspaceUpdateIn(BaseModel):
    name: str | None = None
    website: str | None = None
    business_type: str | None = None
    base_location: str | None = None
    content_owner: str | None = None
    zeorbit_url: str | None = None
    wp_url: str | None = None
    wp_username: str | None = None
    wp_app_password: str | None = None
    wp_seo_plugin: str | None = None
    shopify_store: str | None = None
    shopify_access_token: str | None = None
    shopify_client_id: str | None = None
    shopify_client_secret: str | None = None
    shopify_blog_id: str | None = None


class WorkspaceCreateIn(BaseModel):
    name: str = Field(..., min_length=2)
    slug: str = Field(..., min_length=2, max_length=80)
    website: str = ""


class MemberIn(BaseModel):
    email: str
    role: str = "editor"


async def _db_user(session: AsyncSession, token_user) -> UserRecord:
    result = await session.execute(select(UserRecord).where(UserRecord.id == int(token_user.user_id)))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("")
async def list_workspaces(
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    user = await _db_user(session, token_user)
    rows = await list_workspaces_for_user(session, user)
    return {
        "workspaces": [
            {**_workspace_view(row, user), "project": workspace_project_view(row)}
            for row in rows
        ]
    }


@router.post("", status_code=201)
async def create_workspace(
    body: WorkspaceCreateIn,
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    user = await _db_user(session, token_user)
    if (user.role or "").lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create workspaces")
    slug = body.slug.strip().lower().replace(" ", "-")
    exists = await session.execute(select(WorkspaceRecord).where(WorkspaceRecord.slug == slug))
    if exists.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Slug already in use")
    row = WorkspaceRecord(
        slug=slug,
        name=body.name.strip(),
        website=body.website.strip(),
        content_owner="admin",
    )
    session.add(row)
    await session.flush()
    session.add(WorkspaceMemberRecord(workspace_id=row.id, user_id=user.id, role="owner"))
    await session.commit()
    await session.refresh(row)
    return _workspace_view(row)


@router.get("/{workspace_id}")
async def get_workspace(
    workspace_id: int,
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    user = await _db_user(session, token_user)
    if not await user_can_access_workspace(session, user, workspace_id):
        raise HTTPException(status_code=403, detail="No access to this workspace")
    row = await load_workspace(session, workspace_id)
    if not row:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return {**_workspace_view(row, user), "project": workspace_project_view(row)}


@router.patch("/{workspace_id}")
async def update_workspace(
    workspace_id: int,
    body: WorkspaceUpdateIn,
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    user = await _db_user(session, token_user)
    if not await user_can_access_workspace(session, user, workspace_id):
        raise HTTPException(status_code=403, detail="No access to this workspace")
    row = await load_workspace(session, workspace_id)
    if not row:
        raise HTTPException(status_code=404, detail="Workspace not found")

    managed = bool(shopify_secret_for_slug(row.slug or "").get("shopify_client_secret"))
    simple_fields = (
        "name", "website", "business_type", "base_location", "content_owner",
        "zeorbit_url", "wp_url", "wp_username", "wp_seo_plugin", "shopify_blog_id",
    )
    data = body.model_dump(exclude_none=True)
    for key in simple_fields:
        if key in data:
            setattr(row, key, str(data[key]).strip())
    if not managed:
        for key in ("shopify_store",):
            if key in data:
                setattr(row, key, str(data[key]).strip())
        if body.shopify_client_id is not None and (user.role or "").lower() == "admin":
            row.shopify_client_id = body.shopify_client_id.strip()
        if body.shopify_access_token:
            row.shopify_access_token = body.shopify_access_token.strip()
        if body.shopify_client_secret:
            row.shopify_client_secret = body.shopify_client_secret.strip()
    elif body.shopify_store or body.shopify_client_id or body.shopify_client_secret or body.shopify_access_token:
        pass
    store = (row.shopify_store or "").strip()
    for prefix in ("https://", "http://"):
        if store.startswith(prefix):
            store = store[len(prefix) :]
    row.shopify_store = store.strip("/")

    await session.commit()
    await session.refresh(row)
    checks = await _integration_checks(row)
    if (user.role or "").lower() != "admin":
        checks.pop("shopify", None)
    return {**_workspace_view(row, user), "project": workspace_project_view(row), "checks": checks}


@router.post("/{workspace_id}/members")
async def add_member(
    workspace_id: int,
    body: MemberIn,
    session: AsyncSession = Depends(get_session),
    token_user=Depends(get_current_active_user),
):
    user = await _db_user(session, token_user)
    if (user.role or "").lower() != "admin":
        raise HTTPException(status_code=403, detail="Only admins can add members")
    row = await load_workspace(session, workspace_id)
    if not row:
        raise HTTPException(status_code=404, detail="Workspace not found")
    ident = body.email.strip().lower()
    result = await session.execute(select(UserRecord).where(func.lower(UserRecord.email) == ident))
    target = result.scalar_one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    existing = await session.execute(
        select(WorkspaceMemberRecord).where(
            WorkspaceMemberRecord.workspace_id == workspace_id,
            WorkspaceMemberRecord.user_id == target.id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="User is already a member")
    role = body.role if body.role in ("owner", "editor", "viewer") else "editor"
    session.add(WorkspaceMemberRecord(workspace_id=workspace_id, user_id=target.id, role=role))
    await session.commit()
    return {"ok": True, "user_id": target.id, "email": target.email, "role": role}


async def _integration_checks(row: WorkspaceRecord) -> dict:
    view = workspace_publish_view(row, public=False)
    shopify = {"ok": False, "detail": "Add Shopify store and access token."}
    wordpress = {"ok": False, "detail": "Add WordPress URL, username, and application password."}
    async with httpx.AsyncClient(timeout=12, follow_redirects=True) as client:
        if view["wordpress_ready"]:
            try:
                res = await client.get(
                    f"{row.wp_url.rstrip('/')}/wp-json/wp/v2/users/me",
                    auth=(row.wp_username, row.wp_app_password),
                )
                wordpress = {
                    "ok": res.status_code < 400,
                    "detail": "WordPress accepted the login." if res.status_code < 400 else "WordPress refused credentials.",
                }
            except httpx.HTTPError:
                wordpress = {"ok": False, "detail": "WordPress did not respond."}
        if view.get("shopify_ready"):
            creds = from_workspace_creds(row)
            store = creds.shopify_store.strip()
            try:
                token = await resolve_shopify_token(from_workspace_creds(row))
                res = await client.get(
                    f"https://{store}/admin/api/2024-10/shop.json",
                    headers={"X-Shopify-Access-Token": token},
                )
                shopify = {
                    "ok": res.status_code < 400,
                    "detail": "Shopify accepted the token." if res.status_code < 400 else "Shopify refused the store or token.",
                }
            except httpx.HTTPError:
                shopify = {"ok": False, "detail": "Shopify did not respond."}
    return {"zeorbit": {"ok": view["zeorbit_ready"], "detail": view["zeorbit_url"]}, "wordpress": wordpress, "shopify": shopify}


async def bootstrap_workspaces(session: AsyncSession) -> None:
    await ensure_default_workspaces(session)