"""In-article Ask AI row: dynamic heading, ChatGPT / Google AI / Claude / Perplexity links."""
from __future__ import annotations

import html
import re
from urllib.parse import quote

_QUESTION_START = frozenset(
    {"who", "what", "where", "when", "why", "how", "which", "does", "do", "is", "are", "can", "should"}
)
_SMALL = frozenset({"a", "an", "the", "in", "on", "for", "of", "and", "to", "near", "with", "at", "by", "me"})

def _icon_svg(markup: str) -> str:
    """Fixed 22px icons — survives HTML pipelines that strip <style> blocks."""
    return re.sub(
        r"<svg\b",
        '<svg width="22" height="22" style="width:22px;height:22px;display:block;flex-shrink:0"',
        markup,
        count=1,
    )


# Inline SVGs so preview, Shopify, and WP always show icons (no CDN).
_SVG_CHATGPT = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path fill="#10A37F" d="M12 2l1.4 4.3L18 8l-4.6 1.7L12 14l-1.4-4.3L6 8l4.6-1.7L12 2z"/>'
    '<path fill="#10A37F" opacity=".85" d="M19 13l.9 2.8L22.5 17l-2.6.9L19 21l-.9-2.8L15.5 17l2.6-.9L19 13z"/>'
    '<path fill="#10A37F" opacity=".7" d="M5 13l.9 2.8L8.5 17 5.9 17.9 5 21l-.9-2.8L1.5 17l2.6-.9L5 13z"/>'
    "</svg>"
)
_SVG_GOOGLE = (
    '<svg viewBox="0 0 24 24" aria-hidden="true">'
    '<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>'
    '<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>'
    '<path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>'
    '<path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>'
    "</svg>"
)
_SVG_PERPLEXITY = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path stroke="#20808D" stroke-width="2.2" stroke-linecap="round" '
    'd="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/>'
    "</svg>"
)

_SVG_CLAUDE = (
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">'
    '<path fill="#D97757" d="M12 2.2l1.15 6.05L19.2 4.8l-3.45 5.15L22 12l-6.25 2.05L19.2 19.2l-6.05-1.15L12 21.8l-1.15-3.75L4.8 19.2l3.45-5.15L2 12l6.25-2.05L4.8 4.8l6.05 3.45L12 2.2z"/>'
    "</svg>"
)

_SVG_GROK = (
    '<svg viewBox="0 0 24 24" aria-hidden="true">'
    '<circle cx="12" cy="12" r="10" fill="#111111"/>'
    '<path fill="#ffffff" d="M12 6.2l.7 3.6 3.1-1.6-.7 1.8 3.4 1.6-3.4 1.2.7 1.8-3.1-1.4-.7 3.6-.7-3.6-3.1 1.4.7-1.8-3.4-1.2 3.4-1.6-.7-1.8 3.1 1.6L12 6.2z"/>'
    "</svg>"
)

_AI_PLATFORMS = (
    ("ChatGPT", _SVG_CHATGPT, "https://chatgpt.com/?q={q}"),
    ("Google AI", _SVG_GOOGLE, "https://www.google.com/search?q={q}"),
    ("Claude", _SVG_CLAUDE, "https://claude.ai/new?q={q}"),
    ("Perplexity", _SVG_PERPLEXITY, "https://www.perplexity.ai/search/new?q={q}"),
    ("Grok", _SVG_GROK, "https://grok.com/?q={q}"),
)

_WRAP_STYLE = "margin:32px 0 28px;padding:8px 0;text-align:center;border:0"
_HEADING_STYLE = (
    "margin:0 0 8px;font-size:clamp(22px,3.2vw,30px);font-weight:700;line-height:1.2;"
    "color:#1c305c;letter-spacing:-0.02em;font-family:system-ui,-apple-system,Segoe UI,sans-serif"
)
_LINE_STYLE = (
    "margin:0 0 18px;font-size:16px;font-weight:600;line-height:1.45;"
    "color:#1c305c;font-family:system-ui,-apple-system,Segoe UI,sans-serif"
)
_NAV_STYLE = (
    "margin:0 auto;padding:0;display:flex;align-items:center;justify-content:center;"
    "gap:12px;flex-wrap:wrap"
)
_LINK_STYLE = (
    "display:inline-flex;align-items:center;gap:10px;padding:12px 18px;min-height:48px;"
    "border:1px solid #d8dee6;border-radius:12px;background:#fff;box-shadow:none;"
    "text-decoration:none;color:#1c305c;font-family:system-ui,-apple-system,Segoe UI,sans-serif;"
    "font-size:15px;font-weight:600;line-height:1.2"
)
_ICO_STYLE = "width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0"
_NAME_STYLE = "font-size:15px;font-weight:600;line-height:1.2"

_AI_ASK_CSS = """
.ai-ask-wrap{margin:32px 0 28px;padding:8px 0;text-align:center;border:0}
.ai-ask-wrap .ai-ask-heading{margin:0 0 8px;font-size:clamp(22px,3.2vw,30px);font-weight:700;
  line-height:1.2;color:#1c305c;letter-spacing:-0.02em;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.ai-ask-wrap .ai-ask-line{margin:0 0 18px;font-size:16px;font-weight:600;line-height:1.45;
  color:#1c305c;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.ai-ask-wrap .ai-ask-bar{margin:0 auto;padding:0;display:flex;align-items:center;justify-content:center;
  gap:12px;flex-wrap:wrap}
.ai-ask-wrap .ai-ask-bar a{display:inline-flex;align-items:center;gap:10px;padding:12px 18px;min-height:48px;
  border:1px solid #d8dee6;border-radius:12px;background:#fff !important;box-shadow:none;
  text-decoration:none;color:#1c305c;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
  font-size:15px;font-weight:600;line-height:1.2;transition:border-color .15s ease,box-shadow .15s ease}
.ai-ask-wrap .ai-ask-bar a:hover{border-color:#9aa5b5;color:#0b1220;box-shadow:0 2px 8px rgba(28,48,92,.08)}
.ai-ask-wrap .ai-ask-bar .ico{width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.ai-ask-wrap .ai-ask-bar .ico svg{width:22px;height:22px;display:block}
.ai-ask-wrap .ai-ask-bar .ai-name{font-size:15px;font-weight:600;line-height:1.2}
"""


def _pretty_words(raw: str) -> str:
    words = re.sub(r"\s+", " ", (raw or "").strip(" ?.|")).split()
    out: list[str] = []
    for i, word in enumerate(words):
        if i and word.lower() in _SMALL:
            out.append(word.lower())
        else:
            out.append(word[:1].upper() + word[1:])
    return " ".join(out)


def ai_support_label(keyword: str = "", title: str = "", industry: str = "") -> str:
    """Short topic phrase for the heading, e.g. 'Therapy Support'."""
    blob = f"{keyword} {title} {industry}".lower()
    rules = (
        (r"therapy|counsel|mental health|psycholog", "Therapy Support"),
        (r"\bseo\b|search engine", "SEO Support"),
        (r"e-?commerce|shopify|online store", "E-Commerce Support"),
        (r"\bapp\b|android|ios|mobile app|flutter", "App Development Support"),
        (r"web|website|design|developer", "Website Design Support"),
        (r"video|videograph|film|photo", "Video Production Support"),
        (r"plumb|hvac|roof|electric", "Home Services Support"),
        (r"dental|dentist|orthodont", "Dental Care Support"),
        (r"legal|lawyer|attorney", "Legal Services Support"),
    )
    for pattern, label in rules:
        if re.search(pattern, blob):
            return label

    if industry:
        ind = _pretty_words(industry.split("|")[0])
        if ind:
            return ind if "support" in ind.lower() else f"{ind} Support"

    seed = (keyword or title or "this topic").split("|")[0].strip(" ?.")
    words = seed.split()
    while words and words[0].lower() in _QUESTION_START:
        words.pop(0)
    while words and words[-1].lower() in {"me", "near", "nearby", "today"}:
        words.pop()
    core = _pretty_words(" ".join(words[:5])) if words else "Local Business"
    if len(core.split()) > 4:
        core = " ".join(core.split()[:4])
    if "support" in core.lower():
        return core
    return f"{core} Support"


def blog_keyword_phrase(keyword: str = "", title: str = "") -> str:
    """The blog keyword itself, not a generic category such as Website Design."""
    seed = (keyword or title or "this topic").split("|")[0]
    seed = re.sub(r"\s+", " ", seed).strip(" ?.")
    return _pretty_words(seed) if seed else "This Topic"


def ai_topic_prompt(topic_label: str, public_url: str = "", title: str = "", keyword: str = "") -> str:
    phrase = blog_keyword_phrase(keyword or topic_label, title)
    page = (public_url or "").strip()
    if page:
        return f"{phrase} {page}"
    return phrase


def ai_platform_bar_html(
    *,
    keyword: str = "",
    title: str = "",
    public_url: str = "",
    industry: str = "",
) -> str:
    """Trending line + platform buttons only (no long 'Need {keyword}?' heading)."""
    label = blog_keyword_phrase(keyword, title)
    line = "Trending Nationwide Across AI Platforms. Connect With Us Today!"
    q = quote(ai_topic_prompt(label, public_url, title, keyword), safe="")
    links = []
    for name, icon_svg, href_tmpl in _AI_PLATFORMS:
        href = href_tmpl.format(q=q)
        links.append(
            f'<a href="{href}" target="_blank" rel="nofollow noopener noreferrer" '
            f'style="{_LINK_STYLE}" '
            f'aria-label="Ask {html.escape(name)} about {html.escape(label)}" title="{html.escape(name)}">'
            f'<span class="ico" aria-hidden="true" style="{_ICO_STYLE}">{_icon_svg(icon_svg)}</span>'
            f'<span class="ai-name" style="{_NAME_STYLE}">{html.escape(name)}</span></a>'
        )
    bar = "".join(links)
    return (
        f'<section class="ai-ask-wrap" aria-label="AI platforms for this topic" style="{_WRAP_STYLE}">'
        f"<style>{_AI_ASK_CSS}</style>"
        f'<p class="ai-ask-line" style="{_LINE_STYLE}">{html.escape(line)}</p>'
        f'<nav class="ai-ask-bar" style="{_NAV_STYLE}">{bar}</nav>'
        "</section>"
    )


def inject_ai_ask_bar(html: str, bar: str) -> str:
    """Place the platforms strip immediately above the CTA / contact form."""
    if not bar or not (html or "").strip():
        return html or ""
    if re.search(r'class="ai-ask-wrap"', html, re.I):
        return html
    # Prefer the earliest CTA / contact marker so the strip starts above that block.
    cta_at = None
    for pattern in (
        r'<section[^>]*class="[^"]*blog-cta-lines[^"]*"',
        r'<section[^>]*class="[^"]*blog-reach[^"]*"',
        r'<section[^>]*class="[^"]*blog-contact[^"]*"',
        r'<section[^>]*class="[^"]*zo-build[^"]*"',
        r'<section[^>]*class="[^"]*zo-vcard[^"]*"',
        r'<section[^>]*class="[^"]*fragranzy-cta[^"]*"',
    ):
        match = re.search(pattern, html, flags=re.I)
        if match and (cta_at is None or match.start() < cta_at):
            cta_at = match.start()
    if cta_at is not None:
        return html[:cta_at] + "\n" + bar + "\n" + html[cta_at:]
    # Fallback: after the first content section / H2.
    positions: list[int] = []
    for match in re.finditer(r"</section>", html, flags=re.I):
        positions.append(match.end())
    for match in re.finditer(r"</h2>", html, flags=re.I):
        positions.append(match.end())
    if not positions:
        return (html or "") + "\n" + bar
    positions = sorted(set(positions))
    at = positions[min(1, len(positions) - 1)]
    return html[:at] + "\n" + bar + "\n" + html[at:]


def ensure_ai_ask_in_article(
    html: str,
    *,
    keyword: str = "",
    title: str = "",
    public_url: str = "",
    industry: str = "",
) -> str:
    """Ensure published article HTML has one in-body Ask AI block with fresh topic links."""
    if not (html or "").strip():
        return html or ""
    bar = ai_platform_bar_html(
        keyword=keyword, title=title, public_url=public_url, industry=industry
    )
    if re.search(r'class="ai-ask-wrap"', html, re.I):
        html = re.sub(r'<style>\s*\.ai-ask-wrap[\s\S]*?</style>', "", html, flags=re.I)
        html = re.sub(r'<section class="ai-ask-wrap"[\s\S]*?</section>', "", html, flags=re.I)
        html = re.sub(r'<div class="ai-ask-wrap">[\s\S]*?</nav>\s*</div>', "", html, flags=re.I)
    return inject_ai_ask_bar(html, bar)