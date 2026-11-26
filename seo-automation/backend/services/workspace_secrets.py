"""Server-side Shopify secrets per workspace slug (never returned to the browser)."""
from __future__ import annotations

import json
from pathlib import Path

_PATH = Path(__file__).resolve().parent.parent / "data" / "workspace_shopify_secrets.json"


def _read() -> dict[str, dict[str, str]]:
    if not _PATH.exists():
        return {}
    try:
        data = json.loads(_PATH.read_text())
    except (OSError, json.JSONDecodeError):
        return {}
    if not isinstance(data, dict):
        return {}
    out: dict[str, dict[str, str]] = {}
    for slug, entry in data.items():
        if isinstance(entry, dict):
            out[str(slug).strip().lower()] = {k: str(v or "").strip() for k, v in entry.items()}
    return out


def merge_shopify_secret(slug: str, patch: dict[str, str]) -> None:
    sl = (slug or "").strip().lower()
    if not sl:
        return
    data = _read()
    current = dict(data.get(sl) or {})
    for key, value in patch.items():
        if value is not None:
            current[key] = str(value).strip()
    data[sl] = current
    _PATH.parent.mkdir(parents=True, exist_ok=True)
    _PATH.write_text(json.dumps(data, indent=2) + "\n")
    try:
        _PATH.chmod(0o600)
    except OSError:
        pass


def shopify_secret_for_slug(slug: str) -> dict[str, str]:
    sl = (slug or "").strip().lower()
    row = _read().get(sl) or {}
    return {
        "shopify_store": (row.get("shopify_store") or "").strip(),
        "shopify_client_id": (row.get("shopify_client_id") or "").strip(),
        "shopify_client_secret": (row.get("shopify_client_secret") or "").strip(),
        "shopify_access_token": (row.get("shopify_access_token") or "").strip(),
    }