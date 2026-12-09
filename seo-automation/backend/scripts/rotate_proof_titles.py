#!/usr/bin/env python3
"""Rotate repeated trust H2s (The ZeOrbit Edge, Why Choose…) to seed-based titles."""
import json
import re
import sqlite3
import sys
from collections import Counter

sys.path.insert(0, "/opt/seo-tool/backend")
from routes.blog import _rewrite_why_choose_title, _catchy_proof_title  # noqa: E402


def main() -> None:
    conn = sqlite3.connect("/opt/seo-tool/backend/seo_automation.db")
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cleaned = 0
    counts = Counter()
    for r in cur.execute("SELECT id, slug, seo_block FROM pages").fetchall():
        try:
            data = json.loads(r["seo_block"]) if isinstance(r["seo_block"], str) else (r["seo_block"] or {})
        except Exception:
            continue
        if not isinstance(data, dict):
            continue
        html = data.get("content_html") or ""
        if not html:
            continue
        if not re.search(
            r"Why\s+Choose\s+(?:ZeOrbit|us)|ZeOrbit\s+Edge|Built for Real Results|Proof That Converts|Experience That Shows|What Sets Us Apart|Work That Wins Trust",
            html,
            flags=re.I,
        ):
            continue
        seed = data.get("focus_keyword") or data.get("title") or r["slug"] or ""
        new = _rewrite_why_choose_title(html, seed)
        if new != html:
            data["content_html"] = new
            cur.execute("UPDATE pages SET seo_block=? WHERE id=?", (json.dumps(data), r["id"]))
            cleaned += 1
            for h in re.findall(r"<h2[^>]*>(.*?)</h2>", new, flags=re.I | re.S):
                t = re.sub(r"<[^>]+>", "", h).strip()
                if t == _catchy_proof_title(seed):
                    counts[t] += 1
    conn.commit()
    print(f"cleaned={cleaned}", flush=True)
    print("rotated titles:", counts.most_common(20), flush=True)
    conn.close()


if __name__ == "__main__":
    main()
