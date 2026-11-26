"""Lightweight SQLite/Postgres column adds for workspaces."""
from sqlalchemy import text

from db import engine


async def migrate_workspace_shopify_oauth() -> None:
    for col in ("shopify_client_id", "shopify_client_secret"):
        try:
            async with engine.begin() as conn:
                await conn.execute(text(f"ALTER TABLE workspaces ADD COLUMN {col} VARCHAR(300) DEFAULT ''"))
        except Exception:
            pass