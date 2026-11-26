#!/usr/bin/env python3
"""
backfill_internal_links.py

Adds / fixes internal links in ALL existing blog posts in the DB:
  - Website Design → /website-designing#business
  - Mobile App Development → /mobile-apps
  - SEO Services → /seo-ppc
  - Location page → /areas/{slug}  (from row city/state or body text)

Usage:
    python scripts/backfill_internal_links.py [--dry-run] [--limit N] [--force]

Options:
    --dry-run   Show counts without writing to DB
    --limit N   Only process first N rows (for testing)
    --force     Re-run link injection even when some links already exist
"""

import sys
import json
import sqlite3
import argparse
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.internal_linking_service import apply_internal_links_to_block

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "seo_automation.db")

MISSING_LINKS_SQL = """
    (
        COALESCE(json_extract(seo_block, '$.content'), '') NOT LIKE '%/website-designing%'
        OR COALESCE(json_extract(seo_block, '$.content'), '') NOT LIKE '%/mobile-apps%'
        OR COALESCE(json_extract(seo_block, '$.content'), '') NOT LIKE '%/seo-ppc%'
        OR COALESCE(json_extract(seo_block, '$.content'), '') NOT LIKE '%/areas/%'
    )
"""


def run(dry_run: bool = False, limit: int = 0, force: bool = False):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    query = """
        SELECT id, city, state, seo_block FROM pages
        WHERE seo_block IS NOT NULL AND seo_block != ''
        AND (
            LOWER(COALESCE(json_extract(seo_block, '$.content_type'), '')) IN ('blog', 'post')
            OR COALESCE(json_extract(seo_block, '$.content_html'), '') != ''
        )
        AND (
            COALESCE(json_extract(seo_block, '$.content'), '') != ''
            OR COALESCE(json_extract(seo_block, '$.content_html'), '') != ''
        )
    """
    if not force:
        query += f" AND {MISSING_LINKS_SQL}"
    query += " ORDER BY id"
    if limit:
        query += f" LIMIT {limit}"

    rows = cur.execute(query).fetchall()
    total = len(rows)
    updated = 0
    skipped = 0
    errors = 0

    print(f"Processing {total} blog rows {'(DRY RUN)' if dry_run else ''}{' [force]' if force else ''}...")

    for i, row in enumerate(rows):
        try:
            block = json.loads(row["seo_block"])
        except (json.JSONDecodeError, TypeError):
            errors += 1
            continue

        if not isinstance(block, dict):
            errors += 1
            continue

        before_content = block.get("content") or ""
        before_html = block.get("content_html") or ""
        city = (row["city"] or block.get("city") or "").strip()
        state = (row["state"] or block.get("state") or "").strip()

        block = apply_internal_links_to_block(block, city=city, state=state)
        after_content = block.get("content") or ""
        after_html = block.get("content_html") or ""

        if after_content == before_content and after_html == before_html:
            skipped += 1
            continue

        if not dry_run:
            cur.execute(
                "UPDATE pages SET seo_block = ?, updated_at = datetime('now') WHERE id = ?",
                (json.dumps(block), row["id"]),
            )

        updated += 1

        if (i + 1) % 500 == 0:
            if not dry_run:
                conn.commit()
            print(f"  [{i+1}/{total}] updated={updated} skipped={skipped} errors={errors}")

    if not dry_run:
        conn.commit()

    conn.close()

    print(f"\n{'DRY RUN — ' if dry_run else ''}Done.")
    print(f"  Total rows : {total}")
    print(f"  Updated    : {updated}")
    print(f"  Skipped    : {skipped}")
    print(f"  Errors     : {errors}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Backfill internal links in all blog posts")
    parser.add_argument("--dry-run", action="store_true", help="Preview without writing")
    parser.add_argument("--limit", type=int, default=0, help="Limit rows (0 = all)")
    parser.add_argument("--force", action="store_true", help="Re-apply links even when partial links exist")
    args = parser.parse_args()
    run(dry_run=args.dry_run, limit=args.limit, force=args.force)