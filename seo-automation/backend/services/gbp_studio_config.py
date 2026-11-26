"""Saved Google Business Profile credentials (admin studio UI)."""
import json
from pathlib import Path

from config import settings

_PATH = Path(__file__).resolve().parent.parent / "data" / "gbp_studio.json"
_FIELDS = ("gbp_refresh_token", "gbp_account_id", "gbp_location_id")


def _clean(value) -> str:
    return str(value or "").strip()


def _read() -> dict:
    if not _PATH.exists():
        return {}
    try:
        data = json.loads(_PATH.read_text())
    except (OSError, json.JSONDecodeError):
        return {}
    return {key: _clean(data.get(key)) for key in _FIELDS}


def apply_saved() -> None:
    saved = _read()
    if not saved:
        return
    if saved.get("gbp_refresh_token"):
        settings.GBP_REFRESH_TOKEN = saved["gbp_refresh_token"]
    if saved.get("gbp_account_id"):
        settings.GBP_ACCOUNT_ID = saved["gbp_account_id"]
    if saved.get("gbp_location_id"):
        settings.GBP_LOCATION_ID = saved["gbp_location_id"]


def public_view() -> dict:
    saved = _read()
    merged = {
        "gbp_account_id": saved.get("gbp_account_id") or _clean(settings.GBP_ACCOUNT_ID),
        "gbp_location_id": saved.get("gbp_location_id") or _clean(settings.GBP_LOCATION_ID),
        "gbp_refresh_set": bool(saved.get("gbp_refresh_token") or settings.GBP_REFRESH_TOKEN),
    }
    merged["gbp_ready"] = bool(
        merged["gbp_refresh_set"] and merged["gbp_account_id"] and merged["gbp_location_id"]
    )
    return merged


def save(incoming: dict) -> dict:
    current = _read()
    for key in ("gbp_account_id", "gbp_location_id"):
        if key in incoming and incoming[key] is not None:
            current[key] = _clean(incoming[key])
    token = _clean(incoming.get("gbp_refresh_token"))
    if token:
        current["gbp_refresh_token"] = token
    _PATH.parent.mkdir(parents=True, exist_ok=True)
    _PATH.write_text(json.dumps({k: current.get(k, "") for k in _FIELDS}, indent=2) + "\n")
    if current.get("gbp_refresh_token"):
        settings.GBP_REFRESH_TOKEN = current["gbp_refresh_token"]
    settings.GBP_ACCOUNT_ID = current.get("gbp_account_id", "")
    settings.GBP_LOCATION_ID = current.get("gbp_location_id", "")
    _sync_env(current)
    return public_view()


def _sync_env(data: dict) -> None:
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.exists():
        return
    mapping = {
        "GBP_REFRESH_TOKEN": data.get("gbp_refresh_token", ""),
        "GBP_ACCOUNT_ID": data.get("gbp_account_id", ""),
        "GBP_LOCATION_ID": data.get("gbp_location_id", ""),
    }
    lines = env_path.read_text().splitlines()
    seen = set()
    out = []
    for line in lines:
        if "=" not in line or line.strip().startswith("#"):
            out.append(line)
            continue
        key = line.split("=", 1)[0].strip()
        if key in mapping:
            out.append(f"{key}={mapping[key]}")
            seen.add(key)
        else:
            out.append(line)
    for key, value in mapping.items():
        if key not in seen and value:
            out.append(f"{key}={value}")
    env_path.write_text("\n".join(out).rstrip() + "\n")