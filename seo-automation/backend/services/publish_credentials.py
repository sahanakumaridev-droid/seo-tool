"""Resolve publish targets from active workspace or global saved config."""
from dataclasses import dataclass

from config import settings


@dataclass
class PublishCredentials:
    zeorbit_url: str = ""
    wp_url: str = ""
    wp_username: str = ""
    wp_app_password: str = ""
    wp_seo_plugin: str = "rankmath"
    shopify_store: str = ""
    shopify_access_token: str = ""
    shopify_client_id: str = ""
    shopify_client_secret: str = ""
    shopify_blog_id: str = ""


def from_settings() -> PublishCredentials:
    return PublishCredentials(
        zeorbit_url=settings.MARKETING_SITE_URL or "https://zeorbit.com",
        wp_url=settings.WP_URL or "",
        wp_username=settings.WP_USERNAME or "",
        wp_app_password=settings.WP_APP_PASSWORD or "",
        wp_seo_plugin=settings.WP_SEO_PLUGIN or "rankmath",
        shopify_store=settings.SHOPIFY_STORE or "",
        shopify_access_token=settings.SHOPIFY_ACCESS_TOKEN or "",
        shopify_client_id=getattr(settings, "SHOPIFY_CLIENT_ID", "") or "",
        shopify_client_secret=getattr(settings, "SHOPIFY_CLIENT_SECRET", "") or "",
        shopify_blog_id=settings.SHOPIFY_BLOG_ID or "",
    )


def from_workspace(row) -> PublishCredentials:
    return PublishCredentials(
        zeorbit_url=(row.zeorbit_url or "").strip() or "https://zeorbit.com",
        wp_url=(row.wp_url or "").strip(),
        wp_username=(row.wp_username or "").strip(),
        wp_app_password=(row.wp_app_password or "").strip(),
        wp_seo_plugin=(row.wp_seo_plugin or "").strip() or "rankmath",
        shopify_store=(row.shopify_store or "").strip(),
        shopify_access_token=(row.shopify_access_token or "").strip(),
        shopify_client_id=(getattr(row, "shopify_client_id", None) or "").strip(),
        shopify_client_secret=(getattr(row, "shopify_client_secret", None) or "").strip(),
        shopify_blog_id=(row.shopify_blog_id or "").strip(),
    )