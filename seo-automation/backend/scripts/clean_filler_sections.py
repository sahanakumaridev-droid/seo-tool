#!/usr/bin/env python3
"""One-shot: strip banned filler H2s + rewrite Why Choose titles in stored pages."""
import json
import re
import sqlite3
import sys

sys.path.insert(0, "/opt/seo-tool/backend")

from services.public_page_service import drop_banned_sections  # noqa: E402

_CATCHY = (
    "Built for Real Results",
    "The ZeOrbit Edge",
    "Proof That Converts",
    "Experience That Shows",
    "What Sets Us Apart",
)


def rewrite_why_choose(html: str, seed: str = "") -> str:
    if not html:
        return html
    title = _CATCHY[sum(ord(c) for c in (seed or "x")) % len(_CATCHY)]

    def _swap(match: re.Match) -> str:
        return f"{match.group(1)}{title}{match.group(2)}"

    return re.sub(
        r"(<h2\b[^>]*>)\s*Why\s+Choose\s+(?:ZeOrbit|us)(?:\s+for\s+[^<]{0,220})?\s*\??\s*(</h2>)",
        _swap,
        html,
        flags=re.I,
    )


def main() -> None:
    db = "/opt/seo-tool/backend/seo_automation.db"
    conn = sqlite3.connect(db)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    markers = (
        "How to Compare Providers",
        "First Conversation",
        "How to judge",
        "What the first call about",
        "This article stays on",
        "The exact phrase is",
        "What a visitor should understand",
        "Why Choose ZeOrbit",
        "High-Converting",
        "High\u2011Converting",
    )
    cleaned = 0
    still = []
    rows = cur.execute("SELECT id, slug, seo_block FROM pages").fetchall()
    print(f"scanning {len(rows)} pages", flush=True)
    for i, r in enumerate(rows, 1):
        if i % 200 == 0:
            print(f"…{i}", flush=True)
        try:
            data = json.loads(r["seo_block"]) if isinstance(r["seo_block"], str) else (r["seo_block"] or {})
        except Exception:
            continue
        if not isinstance(data, dict):
            continue
        html = data.get("content_html") or ""
        if not html:
            continue
        seed = data.get("focus_keyword") or data.get("title") or r["slug"] or ""
        new = rewrite_why_choose(drop_banned_sections(html), seed)
        if new != html:
            data["content_html"] = new
            cur.execute("UPDATE pages SET seo_block=? WHERE id=?", (json.dumps(data), r["id"]))
            cleaned += 1
        check = data.get("content_html") or new
        leftover = [m for m in markers if m.lower() in check.lower()]
        if leftover:
            still.append((r["slug"], leftover))
    conn.commit()
    print(f"cleaned={cleaned} still={len(still)}", flush=True)
    for slug, left in still[:40]:
        print("STILL", slug, left, flush=True)

    slug = "burbank-how-to-build-an-industrial-equipment-website-that-generates-more-business-inquiries"
    row = cur.execute("SELECT seo_block FROM pages WHERE slug=?", (slug,)).fetchone()
    if row:
        data = json.loads(row["seo_block"])
        html = data.get("content_html") or ""
        h2s = [re.sub(r"<[^>]+>", "", h).strip() for h in re.findall(r"<h2[^>]*>(.*?)</h2>", html, flags=re.I | re.S)]
        print("BURBANK H2s:", flush=True)
        for h in h2s:
            print(" -", h[:160], flush=True)
        print("blue call?", bool(re.search(r"Call Now:.*724-9517", html, re.I)), flush=True)
        print("compare?", "Compare Providers" in html, flush=True)
        print("first conv?", "First Conversation" in html, flush=True)
        print("why choose?", "Why Choose ZeOrbit" in html, flush=True)
    conn.close()


if __name__ == "__main__":
    main()
