#!/usr/bin/env python3
"""Fix paragraphs that start with a dangling hyphen (e.g. '-designed…')."""
import json
import re
import sqlite3
import sys

sys.path.insert(0, "/opt/seo-tool/backend")
from routes.blog import _body_without_keyword_start, _fix_leading_dash  # noqa: E402

DASH = re.compile(r"^[\-\u2010\u2011\u2012\u2013\u2014\u2212–—]+")


def main() -> None:
    conn = sqlite3.connect("/opt/seo-tool/backend/seo_automation.db")
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()
    cleaned = 0
    samples = []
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
        if not re.search(r"<p[^>]*>\s*(?:<[^>]+>\s*)*[\-\u2010\u2011\u2012\u2013\u2014\u2212–—]", html, flags=re.I):
            # Still run keyword unstart for real keyword only (safe).
            continue
        kw = data.get("focus_keyword") or data.get("title") or ""
        new = _body_without_keyword_start(html, kw)

        def fix_para(match: re.Match) -> str:
            inner = match.group(2)
            plain = re.sub(r"<[^>]+>", "", inner)
            cleaned_plain = re.sub(r"\s+", " ", plain).strip()
            fixed = _fix_leading_dash(cleaned_plain)
            if fixed == cleaned_plain:
                return match.group(0)
            return f"{match.group(1)}{fixed}{match.group(3)}"

        new = re.sub(r"(<p\b[^>]*>)(.*?)(</p>)", fix_para, new, flags=re.I | re.S)
        if new != html:
            data["content_html"] = new
            cur.execute("UPDATE pages SET seo_block=? WHERE id=?", (json.dumps(data), r["id"]))
            cleaned += 1
            if len(samples) < 8:
                p0 = re.sub(r"<[^>]+>", "", re.findall(r"<p[^>]*>(.*?)</p>", new, flags=re.I | re.S)[0]).strip()
                samples.append((r["slug"], p0[:100]))
    conn.commit()
    print(f"cleaned={cleaned}", flush=True)
    for slug, p in samples:
        print(slug, "=>", repr(p), flush=True)
    # verify industrial
    for slug in (
        "how-to-build-an-industrial-equipment-website-that-generates-more-business-inquiries",
        "burbank-how-to-build-an-industrial-equipment-website-that-generates-more-business-inquiries",
    ):
        row = cur.execute("SELECT seo_block FROM pages WHERE slug=?", (slug,)).fetchone()
        if not row:
            continue
        html = json.loads(row["seo_block"]).get("content_html") or ""
        p0 = re.sub(r"<[^>]+>", "", re.findall(r"<p[^>]*>(.*?)</p>", html, flags=re.I | re.S)[0]).strip()
        print("CHECK", slug, repr(p0[:120]), flush=True)
    conn.close()


if __name__ == "__main__":
    main()
