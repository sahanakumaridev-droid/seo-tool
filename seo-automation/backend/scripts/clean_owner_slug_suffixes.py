#!/usr/bin/env python3
"""Strip login-name suffixes from page slugs (e.g. ...-srinithi -> clean SEO slug)."""

from __future__ import annotations

import json
import re
import sqlite3
import sys

DB = "/opt/seo-tool/backend/seo_automation.db"
OWNER_TOKENS = {"admin", "srinithi", "user"}


def normalize_owner(email: str | None) -> str:
    value = (email or "").strip().lower()
    if value in ("", "admin", "admin@zeorbit.com"):
        return "admin"
    if value == "srinithi@zeorbit.com":
        return "srinithi"
    return value


def strip_owner_suffix(slug: str, owner: str) -> str:
    value = (slug or "").strip().strip("/").strip("-").lower()
    if not value:
        return "article"
    banned = set(OWNER_TOKENS)
    token = owner.split("@")[0].strip("-").lower()[:16]
    if token and len(token) >= 3:
        banned.add(token)
    changed = True
    while changed:
        changed = False
        for name in banned:
            if name and value.endswith(f"-{name}"):
                value = value[: -(len(name) + 1)].rstrip("-")
                changed = True
                break
    return value or "article"


def free_slug(cur, row_id: int, desired: str, reserved: set[str]) -> str:
    base = desired or "article"
    candidate = base
    n = 2
    while True:
        conflict = candidate in reserved
        if not conflict:
            hit = cur.execute("SELECT id FROM pages WHERE slug=? LIMIT 1", (candidate,)).fetchone()
            if hit is None or hit["id"] == row_id:
                return candidate
        candidate = f"{base[:170].rstrip('-')}-{n}"
        n += 1
        if n > 500:
            return f"{base[:150].rstrip('-')}-{row_id}"


def main() -> None:
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    rows = cur.execute("SELECT id, slug, owner_email, seo_block FROM pages").fetchall()
    reserved = {(r["slug"] or "").strip() for r in rows if (r["slug"] or "").strip()}
    changed = []
    for r in rows:
        owner = normalize_owner(r["owner_email"])
        old = (r["slug"] or "").strip()
        cleaned = strip_owner_suffix(old, owner)
        try:
            block = json.loads(r["seo_block"]) if isinstance(r["seo_block"], str) else (r["seo_block"] or {})
        except Exception:
            block = {}
        if not isinstance(block, dict):
            block = {}
        block_slug = str(block.get("slug") or "").strip()
        block_clean = strip_owner_suffix(block_slug, owner) if block_slug else cleaned
        needs_row = cleaned != old
        needs_block = bool(block_slug) and block_clean != block_slug
        if not needs_row and not needs_block:
            continue
        if needs_row:
            reserved.discard(old)
        new_slug = free_slug(cur, r["id"], cleaned if needs_row else old, reserved)
        reserved.add(new_slug)
        if block or needs_block:
            block = dict(block)
            block["slug"] = new_slug if needs_row else block_clean
        payload = json.dumps(block) if block else r["seo_block"]
        if needs_row:
            cur.execute(
                "UPDATE pages SET slug=?, seo_block=? WHERE id=?",
                (new_slug, payload, r["id"]),
            )
        else:
            cur.execute("UPDATE pages SET seo_block=? WHERE id=?", (payload, r["id"]))
        changed.append((old, new_slug if needs_row else old, owner))
    conn.commit()
    conn.close()
    print(f"updated {len(changed)} rows")
    for a, b, owner in changed[:50]:
        print(f"  {a} -> {b} ({owner})")
    leftover = [b for _, b, _ in changed if re.search(r"-(srinithi|admin)$", b)]
    if leftover:
        print("WARN still have owner suffix:", leftover[:10])
        sys.exit(1)


if __name__ == "__main__":
    main()
