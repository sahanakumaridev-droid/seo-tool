"""Workspace access, defaults, and publish credentials."""
from __future__ import annotations

from typing import Any

from fastapi import HTTPException, Request
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from db_marketplace import UserRecord
from db_workspaces import WorkspaceRecord, WorkspaceMemberRecord
from services.post_owner import normalize_owner
from services.shopify_auth import shopify_configured


def workspace_publish_view(row: WorkspaceRecord, *, public: bool = False) -> dict[str, Any]:
    creds = from_workspace_creds(row)
    connected = bool(creds.shopify_access_token)
    publish_ready = connected and shopify_configured(creds)
    view: dict[str, Any] = {
        "id": row.id,
        "slug": row.slug,
        "name": row.name,
        "website": row.website or "",
        "business_type": row.business_type or "",
        "base_location": row.base_location or "",
        "content_owner": row.content_owner or "",
        "zeorbit_url": row.zeorbit_url or "",
        "wp_url": row.wp_url or "",
        "wp_username": row.wp_username or "",
        "wp_password_set": bool(row.wp_app_password),
        "wp_seo_plugin": row.wp_seo_plugin or "rankmath",
        "zeorbit_ready": bool(row.zeorbit_url),
        "wordpress_ready": bool(row.wp_url and row.wp_username and row.wp_app_password),
        "shopify_connected": connected,
        "shopify_publish_ready": publish_ready,
    }
    if public:
        return view
    view.update(
        {
            "shopify_store": creds.shopify_store or "",
            "shopify_token_set": connected,
            "shopify_client_id": getattr(row, "shopify_client_id", "") or "",
            "shopify_client_secret_set": bool(creds.shopify_client_secret),
            "shopify_blog_id": row.shopify_blog_id or "",
            "shopify_ready": shopify_configured(creds),
            "shopify_managed_on_server": bool(creds.shopify_client_secret or creds.shopify_access_token),
        }
    )
    return view


def from_workspace_creds(row: WorkspaceRecord):
    from services.publish_credentials import PublishCredentials
    from services.workspace_secrets import shopify_secret_for_slug

    file_secrets = shopify_secret_for_slug(row.slug or "")
    store = (row.shopify_store or "").strip() or file_secrets["shopify_store"]
    client_id = (getattr(row, "shopify_client_id", None) or "").strip() or file_secrets["shopify_client_id"]
    client_secret = (getattr(row, "shopify_client_secret", None) or "").strip() or file_secrets["shopify_client_secret"]
    token = (row.shopify_access_token or "").strip() or file_secrets["shopify_access_token"]
    return PublishCredentials(
        shopify_store=store,
        shopify_access_token=token,
        shopify_client_id=client_id,
        shopify_client_secret=client_secret,
        shopify_blog_id=(row.shopify_blog_id or "").strip(),
    )


def workspace_project_view(row: WorkspaceRecord) -> dict[str, str]:
    return {
        "business_name": row.name,
        "website": row.website or "",
        "business_type": row.business_type or "",
        "base_location": row.base_location or "",
        "workspace_id": row.id,
        "workspace_slug": row.slug,
    }


async def user_can_access_workspace(session: AsyncSession, user: UserRecord, workspace_id: int) -> bool:
    if (user.role or "").lower() == "admin":
        return True
    result = await session.execute(
        select(WorkspaceMemberRecord).where(
            WorkspaceMemberRecord.workspace_id == workspace_id,
            WorkspaceMemberRecord.user_id == user.id,
        )
    )
    return result.scalar_one_or_none() is not None


async def load_workspace(session: AsyncSession, workspace_id: int) -> WorkspaceRecord | None:
    result = await session.execute(
        select(WorkspaceRecord).where(WorkspaceRecord.id == workspace_id, WorkspaceRecord.is_active.is_(True))
    )
    return result.scalar_one_or_none()


async def resolve_workspace_id(request: Request | None, session: AsyncSession, user: UserRecord) -> int | None:
    if not request:
        return None
    raw = (request.headers.get("X-Workspace-Id") or "").strip()
    if not raw.isdigit():
        return None
    wid = int(raw)
    if not await user_can_access_workspace(session, user, wid):
        raise HTTPException(status_code=403, detail="No access to this workspace")
    return wid


async def list_workspaces_for_user(session: AsyncSession, user: UserRecord) -> list[WorkspaceRecord]:
    if (user.role or "").lower() == "admin":
        result = await session.execute(
            select(WorkspaceRecord).where(WorkspaceRecord.is_active.is_(True)).order_by(WorkspaceRecord.name)
        )
        return list(result.scalars().all())
    result = await session.execute(
        select(WorkspaceRecord)
        .join(WorkspaceMemberRecord, WorkspaceMemberRecord.workspace_id == WorkspaceRecord.id)
        .where(WorkspaceMemberRecord.user_id == user.id, WorkspaceRecord.is_active.is_(True))
        .order_by(WorkspaceRecord.name)
    )
    return list(result.scalars().all())


def content_owner_for_workspace(row: WorkspaceRecord, user_email: str) -> str:
    if (row.content_owner or "").strip():
        return normalize_owner(row.content_owner)
    return normalize_owner(user_email)


async def ensure_default_workspaces(session: AsyncSession) -> None:
    """Seed ZeOrbit + Fragranzy shells; attach all users as needed."""
    result = await session.execute(select(func.count()).select_from(WorkspaceRecord))
    if (result.scalar() or 0) > 0:
        return

    zeorbit = WorkspaceRecord(
        slug="zeorbit",
        name="ZeOrbit",
        website="https://zeorbit.com",
        business_type="Web design & SEO",
        base_location="San Diego, CA",
        content_owner="admin",
        zeorbit_url="https://zeorbit.com",
    )
    fragranzy = WorkspaceRecord(
        slug="fragranzy",
        name="Fragranzy",
        website="https://www.fragranzy.com",
        business_type="Ecommerce / fragrance",
        base_location="United States",
        content_owner="admin",
        shopify_store="",
        shopify_access_token="",
    )
    session.add(zeorbit)
    session.add(fragranzy)
    await session.flush()

    users = (await session.execute(select(UserRecord).where(UserRecord.is_active.is_(True)))).scalars().all()
    for user in users:
        email = (user.email or "").lower()
        is_admin = (user.role or "").lower() == "admin" or email == "admin"
        if is_admin:
            for ws in (zeorbit, fragranzy):
                session.add(WorkspaceMemberRecord(workspace_id=ws.id, user_id=user.id, role="owner"))
    await session.commit()