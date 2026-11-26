"""Workspaces (multi-client businesses) and membership."""
from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func
from db import Base


class WorkspaceRecord(Base):
    __tablename__ = "workspaces"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slug = Column(String(80), nullable=False, unique=True, index=True)
    name = Column(String(160), nullable=False)
    website = Column(String(300), default="")
    business_type = Column(String(120), default="")
    base_location = Column(String(120), default="")
    content_owner = Column(String(200), default="", index=True)

    zeorbit_url = Column(String(300), default="")
    wp_url = Column(String(300), default="")
    wp_username = Column(String(120), default="")
    wp_app_password = Column(String(300), default="")
    wp_seo_plugin = Column(String(40), default="rankmath")
    shopify_store = Column(String(200), default="")
    shopify_access_token = Column(String(300), default="")
    shopify_client_id = Column(String(120), default="")
    shopify_client_secret = Column(String(300), default="")
    shopify_blog_id = Column(String(40), default="")

    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())


class WorkspaceMemberRecord(Base):
    __tablename__ = "workspace_members"
    __table_args__ = (UniqueConstraint("workspace_id", "user_id", name="uq_workspace_member"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False, default="editor")  # owner | editor | viewer
    created_at = Column(DateTime(timezone=True), server_default=func.now())