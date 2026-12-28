"""Keyword-only HTML blog generation. No images."""

from __future__ import annotations

import asyncio
import html
import json
import random
import re
from html.parser import HTMLParser
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from auth import get_optional_user
from db import PageRecord, get_session
from services.post_owner import SlugAlreadyUsed, claim_slug

router = APIRouter()

# Two paid writes at a time. Admin and Srinithi share this limit so a second
# login does not stack a long queue, and one login can finish a city batch sooner.
_WRITE_GATE = asyncio.Semaphore(2)
# SQLite allows one writer. Two city saves at once were failing with database locked,
# and the retry then stored the post under a -2 slug.
_SAVE_GATE = asyncio.Lock()

_PLACEHOLDER = re.compile(
    r"belongs with the section above|teams evaluating|businesses comparing|"
    r"this section is about|keep the writing on|this is a structural example",
    re.I,
)
_CITY = re.compile(
    r"\b(san diego|los angeles|new york|chicago|houston|phoenix|dallas|austin|county)\b",
    re.I,
)

class BlogGenerateRequest(BaseModel):
    keyword: str = Field(..., min_length=2, max_length=180)
    button_label: str = Field(default="", max_length=80)
    button_url: str = Field(default="", max_length=300)
    word_count: int = Field(default=800, ge=500, le=1000)
    keyword_length: str = Field(default="short", max_length=8)
    brand: str = Field(default="zeorbit", max_length=40)

class CountyPick(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    state: str = Field(..., min_length=2, max_length=40)

class CityPick(BaseModel):
    city: str = Field(..., min_length=2, max_length=80)
    state: str = Field(default="", max_length=40)
    state_name: str = Field(default="", max_length=40)
    county: str = Field(default="", max_length=80)
    slug: str = Field(default="", max_length=180)

class BlogBatchRequest(BaseModel):
    keyword: str = Field(..., min_length=2, max_length=180)
    state: str = Field(default="", max_length=40)
    county: str = Field(default="", max_length=80)
    counties: list[CountyPick] = Field(default_factory=list, max_length=40)
    cities: list[CityPick] = Field(default_factory=list, max_length=5000)
    count: int = Field(default=1, ge=1, le=5000)
    word_count: int = Field(default=800, ge=500, le=1000)
    brand: str = Field(default="zeorbit", max_length=40)
    button_label: str = Field(default="", max_length=80)
    button_url: str = Field(default="", max_length=300)

_FRAGRANZY_ANGLES = (
    "Fragrance notes and scent character",
    "Longevity, projection, and wear",
    "Best seasons and occasions",
    "Who this perfume suits",
    "Value and how it compares",
)


def _brand_key(brand: str) -> str:
    return (brand or "zeorbit").strip().lower()


async def _resolve_batch_brand(request: Request, session: AsyncSession, user, brand: str) -> str:
    """Respect explicit brand from the client. ZeOrbit routes must not inherit Fragranzy from workspace id."""
    raw = (brand or "").strip()
    if raw:
        return _brand_key(raw)
    try:
        from services.workspace_service import load_workspace, resolve_workspace_id

        wid = await resolve_workspace_id(request, session, user)
        if wid is None:
            return "zeorbit"
        row = await load_workspace(session, wid)
        if row and (row.slug or "").strip().lower() == "fragranzy":
            return "fragranzy"
    except Exception:
        pass
    return "zeorbit"


def _is_fragranzy(brand: str) -> bool:
    return _brand_key(brand) == "fragranzy"


def _strip_location_from_keyword(keyword: str) -> str:
    text = re.sub(r"\s+", " ", (keyword or "").strip())
    return re.sub(
        r"\s+in\s+[A-Za-z][A-Za-z .'-]{1,72}(?:,\s*[A-Za-z][A-Za-z .' -]{1,40})?\s*$",
        "",
        text,
        flags=re.I,
    ).strip(" ,.-") or text


_CATCHY_PROOF_TITLES = (
    "Built for Real Results",
    "Proof That Converts",
    "Experience That Shows",
    "What Sets Us Apart",
    "Trusted to Deliver",
    "The Difference Is Clear",
    "Built Around Your Growth",
    "Decades of Sharp Delivery",
    "Work That Wins Trust",
    "Results Over Promises",
    "A Partner That Ships",
    "Clarity Before the Build",
    "Crafted for Serious Buyers",
    "Delivery You Can Measure",
    "Scope That Stays Honest",
    "Momentum From Day One",
    "Practical Wins First",
    "Sharp Hands On Deck",
    "A Build Path That Holds",
    "Outcomes Over Outlines",
    "Steady Hands Great Sites",
    "Focus That Converts Fast",
    "The Quiet Advantage",
    "Ready When You Are",
)


def _catchy_proof_title(seed: str = "", salt: str = "") -> str:
    """Pick a stable but well-spread trust heading from the seed (keyword/slug).

    Optional salt (city index, slug) keeps multi-post batches from colliding on the same title.
    """
    import hashlib

    key = re.sub(r"\s+", " ", (seed or "").strip().lower()) or "zeorbit"
    extra = re.sub(r"\s+", " ", (salt or "").strip().lower())
    if extra:
        key = f"{key}::{extra}"
    digest = hashlib.md5(key.encode("utf-8")).hexdigest()
    return _CATCHY_PROOF_TITLES[int(digest[:8], 16) % len(_CATCHY_PROOF_TITLES)]


def _is_proof_heading(text: str) -> bool:
    """True for Why Choose… or any known/rotated trust headline (with optional 'for …')."""
    plain = re.sub(r"\s+", " ", (text or "").strip())
    if not plain:
        return False
    if re.match(r"why\s+choose\s+(zeorbit|us)\b", plain, flags=re.I):
        return True
    if re.match(r"the\s+zeorbit\s+edge\b", plain, flags=re.I):
        return True
    low = plain.lower()
    for known in _CATCHY_PROOF_TITLES:
        base = known.lower()
        if low == base or low.startswith(base + " for "):
            return True
    return False


def _rewrite_why_choose_title(html: str, seed: str = "") -> str:
    """Force the trust H2 onto a rotated catchy title — never a repeated Edge dump."""
    if not html:
        return html
    title = _catchy_proof_title(seed)

    def _swap_h2(match: re.Match) -> str:
        inner = re.sub(r"<[^>]+>", "", match.group(2))
        if not _is_proof_heading(inner):
            return match.group(0)
        return f"{match.group(1)}{title}{match.group(3)}"

    return re.sub(r"(<h2\b[^>]*>)(.*?)(</h2>)", _swap_h2, html, flags=re.I | re.S)


def _fragranzy_shop_url(keyword: str, fallback: str = "") -> str:
    from urllib.parse import quote

    product = _strip_location_from_keyword(keyword)
    base = (fallback or "https://www.fragranzy.com").strip().rstrip("/")
    return f"{base}/search?q={quote(product)}"


def _sanitize_fragranzy_html(html: str) -> str:
    if not html:
        return html
    html = re.sub(r'<section class="ai-ask-wrap"[\s\S]*?</section>', "", html, flags=re.I)
    html = re.sub(
        r"<section[^>]*class=\"[^\"]*zo-vcard[^\"]*\"[^>]*>[\s\S]*?</section>",
        "",
        html,
        flags=re.I,
    )
    html = re.sub(
        r"<section[^>]*class=\"[^\"]*vcard[^\"]*\"[^>]*>[\s\S]*?</section>",
        "",
        html,
        flags=re.I,
    )
    html = re.sub(
        r"<section(?![^>]*fragranzy-cta)[^>]*class=\"[^\"]*blog-reach[^\"]*\"[^>]*>[\s\S]*?</section>",
        "",
        html,
        flags=re.I,
    )
    html = re.sub(r"tel:\+16197249517|\(619\)\s*724-9517", "", html, flags=re.I)
    html = re.sub(r"https?://(?:www\.)?zeorbit\.com[^\s\"'<]*", "https://www.fragranzy.com", html, flags=re.I)
    html = re.sub(r"info@zeorbit\.com", "hello@fragranzy.com", html, flags=re.I)
    for bad in (
        r"The Work in ",
        r"What a Client Can Check",
        r"How an Inquiry Starts",
        r"How a Booking Starts",
    ):
        html = re.sub(
            rf"<section[^>]*>\s*<h2[^>]*>{bad}[\s\S]*?</section>",
            "",
            html,
            flags=re.I,
        )
    return html.strip()


def _swap_hero(html: str, image_url: str, image_alt: str) -> str:
    if not html or not image_url:
        return html
    safe_src = image_url.replace("&", "&amp;").replace('"', "%22")
    alt = _esc(image_alt or "Fragrance")
    if re.search(r'<img[^>]*class="blog-hero"', html, flags=re.I):
        return re.sub(
            r'(<img[^>]*class="blog-hero"[^>]*src=")[^"]+(")',
            rf"\g<1>{safe_src}\g<2>",
            html,
            count=1,
            flags=re.I,
        )
    h1 = re.search(r"</h1>", html, flags=re.I)
    tag = f'<img class="blog-hero" src="{safe_src}" alt="{alt}">'
    if h1:
        pos = h1.end()
        return html[:pos] + tag + html[pos:]
    return tag + html


def _esc(text: str) -> str:
    return html.escape(re.sub(r"\s+", " ", (text or "").strip()))

def _short_lines(text: str) -> list[str]:
    """Keep each paragraph to 3 or 4 lines, then start the next one."""
    clean = re.sub(r"\s+", " ", text or "").strip()
    if not clean:
        return []
    sentences = [part.strip() for part in re.split(r"(?<=[.!?])\s+", clean) if part.strip()]
    if not sentences:
        return [clean]

    def lines(value: str) -> int:
        return max(1, (len(value) + 84) // 85)

    chunks: list[str] = []
    current: list[str] = []
    for sentence in sentences:
        trial = " ".join(current + [sentence])
        if current and lines(trial) > 4:
            chunks.append(" ".join(current))
            current = [sentence]
        else:
            current.append(sentence)
    if current:
        chunks.append(" ".join(current))
    return chunks


def _paras(text: str) -> str:
    raw_chunks = [c.strip() for c in re.split(r"\n{2,}", text or "") if c.strip()]
    if not raw_chunks and (text or "").strip():
        raw_chunks = [(text or "").strip()]
    chunks = []
    for chunk in raw_chunks:
        chunks.extend(_short_lines(chunk))
    return "\n".join(f"<p>{_esc(c)}</p>" for c in chunks)


def _paras_brand(text: str, brand: str) -> str:
    raw_chunks = [c.strip() for c in re.split(r"\n{2,}", text or "") if c.strip()]
    if not raw_chunks and (text or "").strip():
        raw_chunks = [(text or "").strip()]
    chunks = []
    for chunk in raw_chunks:
        chunks.extend(_short_lines(chunk))
    if _is_fragranzy(brand):
        return "\n".join(f"<p>{_esc(c)}</p>" for c in chunks)
    return "\n".join(f"<p>{_link_contacts(_esc(c))}</p>" for c in chunks)


def _split_html_paragraphs(source: str) -> str:
    """Break a saved article the same way: 3 or 4 lines, then a new paragraph."""
    def repl(match: re.Match) -> str:
        open_tag, inner, close = match.group(1), match.group(2), match.group(3)
        if re.search(r"<(?!/?a\b)", inner, re.I):
            return match.group(0)
        plain = html.unescape(re.sub(r"<[^>]+>", " ", inner))
        parts = _short_lines(plain)
        if len(parts) <= 1:
            return match.group(0)
        return "\n".join(f"{open_tag}{_link_contacts(_esc(part))}{close}" for part in parts)

    return re.sub(r"(<p\b[^>]*>)(.*?)(</p>)", repl, source or "", flags=re.I | re.S)

def _link_contacts(text: str) -> str:
    text = text.replace("619-724-9517", '<a href="tel:+16197249517">(619) 724-9517</a>')
    text = text.replace("(619) 724-9517", '<a href="tel:+16197249517">(619) 724-9517</a>')
    text = re.sub(
        r"https?://(?:www\.)?zeorbit\.com/?",
        '<a href="https://www.zeorbit.com/">https://www.zeorbit.com/</a>',
        text,
        flags=re.I,
    )
    text = re.sub(
        r'(?<![\w./@-])zeorbit\.com',
        '<a href="https://www.zeorbit.com/">zeorbit.com</a>',
        text,
        flags=re.I,
    )
    return text

def _title_case(text: str) -> str:
    small = {"a", "an", "the", "and", "or", "of", "to", "for", "in", "on", "at", "by", "with", "from"}
    words = re.sub(r"\s+", " ", text or "").strip().split(" ")
    out = []
    for index, word in enumerate(words):
        core = word.strip("?:.,")
        if index and core.lower() in small:
            out.append(word.lower())
        elif core:
            out.append(word[:1].upper() + word[1:])
        else:
            out.append(word)
    return " ".join(out)

def _is_query(keyword: str) -> bool:
    return bool(
        re.match(r"^(who|what|which|how|where|why)\b", (keyword or "").strip(), flags=re.I)
        or re.search(r"\bnear me\b", keyword or "", flags=re.I)
    )

def _split_plus_keyword(keyword: str) -> tuple[str, str, list[str]]:
    """A + B stays two phrases. Focus uses A. The headline uses B. The slug uses both."""
    parts = [re.sub(r"\s+", " ", part).strip(" .") for part in re.split(r"\s*\+\s*", keyword or "") if part.strip(" .")]
    if len(parts) < 2:
        return (keyword or "").strip(), "", []
    focus, headline = parts[0], parts[1]
    secondary: list[str] = []
    for part in parts[1:]:
        candidates = [part]
        candidates.extend(
            bit.strip(" .")
            for bit in re.split(r"\s+and\s+|,\s*", part, flags=re.I)
            if len(bit.split()) >= 2
        )
        for item in candidates:
            if item.lower() in {focus.lower(), *(s.lower() for s in secondary)}:
                continue
            secondary.append(item)
    return focus, headline, secondary[:5]


def _meta_lead(headline: str) -> str:
    """Keep a leading place name, then use sentence case for the rest."""
    words = (headline or "").split()
    if not words:
        return ""
    keep = 1
    if len(words) > 1 and words[1].lower() in {
        "diego", "angeles", "york", "francisco", "jose", "beach", "mesa", "vista", "antonio",
    }:
        keep = 2
    return " ".join(word if index < keep else word.lower() for index, word in enumerate(words))


def _slug(text: str) -> str:
    raw = re.sub(r"^https?://[^/]+", "", (text or "").strip(), flags=re.I)
    raw = raw.strip("/")
    raw = re.sub(r"^blog/", "", raw, flags=re.I)
    slug = re.sub(r"[^a-z0-9]+", "-", raw.lower()).strip("-")
    if slug == "blog":
        slug = ""
    elif slug.startswith("blog-"):
        slug = slug[5:]
    if len(slug) > 160:
        slug = slug[:160].rsplit("-", 1)[0]
    return slug or "article"


_SLUG_FILLER = {
    "a", "an", "the", "and", "or", "for", "in", "on", "at", "to", "of", "with",
    "near", "me", "by", "from", "your", "our",
}


def _compact_slug_words(text: str) -> list[str]:
    """Drop filler words. Only a trailing 'in City, State' is a place, not the service phrase."""
    cleaned = re.sub(r"\s+", " ", (text or "").strip())
    cleaned = re.sub(
        r"\s+in\s+[A-Za-z][A-Za-z .'-]{1,40},\s*[A-Za-z][A-Za-z .' -]{1,40}\s*$",
        "",
        cleaned,
        flags=re.I,
    )
    return [
        word
        for word in re.findall(r"[A-Za-z0-9]+", cleaned)
        if word.lower() not in _SLUG_FILLER
    ]


def _combined_slug(focus: str, headline: str = "", limit: int = 72) -> str:
    """Both phrases, without filler or repeated words, kept short."""
    left = _compact_slug_words(focus)
    seen = {word.lower() for word in left}
    right = [word for word in _compact_slug_words(headline) if word.lower() not in seen]
    while right and len(_slug(" ".join(left + right))) > limit:
        right.pop()
    if headline and len(right) < 2:
        extras = [word for word in _compact_slug_words(headline) if word.lower() not in seen]
        right = extras[:2]
    return _slug(" ".join(left + right))

def _as_prose(value) -> str:
    """Turn a model intro into paragraphs. A JSON list must not print as [text]."""
    if isinstance(value, list):
        parts = [_as_prose(item) for item in value]
        return "\n\n".join(part for part in parts if part)
    text = str(value or "").strip()
    if len(text) >= 2 and text[0] == "[" and text[-1] == "]":
        try:
            import ast
            parsed = ast.literal_eval(text)
        except (SyntaxError, ValueError):
            parsed = None
        if isinstance(parsed, list):
            return _as_prose(parsed)
        text = text[1:-1].strip().strip("'\"")
    chunks = []
    for para in re.split(r"\n\s*\n", text):
        para = para.strip()
        if len(para) >= 2 and para[0] == "[" and para[-1] == "]":
            para = para[1:-1].strip()
        if para:
            chunks.append(para)
    return "\n\n".join(chunks)


def _items(value) -> list[str]:
    if isinstance(value, str):
        return [line.strip(" -•\t") for line in value.splitlines() if line.strip()]
    if isinstance(value, list):
        return [str(item).strip() for item in value if str(item).strip()]
    return []

_PHONE = "(619) 724-9517"
_EMAIL = "info@zeorbit.com"
_ADDRESS = "4231 Balboa Avenue, Suite 1340, San Diego, CA 92117"
_CONTACT_PAGE = "https://zeorbit.com/contact"
_ICON_PHONE = '<svg class="reach-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:currentColor;"><path d="M6.5 3.5h3l1.5 4-2 1.2a12 12 0 0 0 5.3 5.3l1.2-2 4 1.5v3A2 2 0 0 1 17.5 18 14.5 14.5 0 0 1 6 6.5 2 2 0 0 1 6.5 3.5z"/></svg>'
_ICON_MAIL = '<svg class="reach-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.6;"><path d="M3 6h18v12H3z"/><path d="m3 7 9 7 9-7"/></svg>'
_ICON_PIN = '<svg class="reach-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.2"/></svg>'

def _build_html(data: dict) -> str:
    image = str(data.get("image_url") or "").strip()
    image_alt = _esc(data.get("image_alt") or data.get("title") or "")
    parts = [f'<h1 style="font-weight:700;">{_esc(data.get("title") or "")}</h1>']
    if image:
        safe_src = image.replace("&", "&amp;").replace('"', "%22")
        parts.append(f'<img class="blog-hero" src="{safe_src}" alt="{_esc(image_alt)}">')
    brand = str(data.get("_brand") or "zeorbit").strip().lower()
    parts.append(_paras_brand(data.get("introduction") or "", brand))
    process = str(data.get("process_heading") or data.get("keyword") or "The practical steps").strip()
    process = re.sub(r"\[[^\]]*\]", "", process).strip()
    if re.search(r"follow this process|^scene\b|^what changes$", process, re.I) or not process:
        process = ""
    seed_now = str(data.get("keyword") or "")
    if _is_query(seed_now) and process.lower().rstrip("?.") == seed_now.lower().rstrip("?."):
        labels = (
            "How To Read This Answer",
            "What To Check First",
            "Signs The Studio Fits",
            "What The Page Should Prove",
            "Before You Call",
        )
        process = labels[sum(ord(char) for char in seed_now.lower()) % len(labels)]
    process = "" if data.get("_outline") else _title_case(process)
    title_now = str(data.get("title") or "")
    folded = process.lower().rstrip("?.")
    title_folded = title_now.lower()
    keyword_folded = seed_now.lower().strip()
    repeats_title = (
        not folded
        or folded == keyword_folded
        or folded == title_folded.rstrip("?.")
        or (folded and folded in title_folded)
        or (keyword_folded and keyword_folded in folded and len(folded) <= len(keyword_folded) + 4)
    )
    steps = [s for s in (data.get("steps") or []) if isinstance(s, dict)]
    layout = str(data.get("layout") or "1")
    avoid = data.get("_avoid_images") or set()
    if not isinstance(avoid, set):
        avoid = set(avoid)
    seed = str(data.get("keyword") or data.get("title") or "website")
    parts.extend(_layout_html(layout, "" if repeats_title else process, steps, seed, avoid, data, skip_first_image=bool(image)))
    body_joined = "\n".join(parts)
    parts = [body_joined]
    reach = str(data.get("reach_heading") or "Talk with the team").strip()
    if re.search(r"contact us", reach, re.I):
        reach = "Talk with the team"
    lines = _items(data.get("reach_lines"))[:2]
    label = str(data.get("button_label") or data.get("cta") or "Start the brief").strip()
    catchy = ("Start the brief", "Get the plan", "Map the build", "Share the idea", "See the next step")
    if re.search(r"fill(\s+the)?\s+form|contact us|get in touch|send message|submit", label, re.I) or not label:
        label = catchy[sum(ord(c) for c in (layout + label)) % len(catchy)]
    button_url = str(data.get("button_url") or "").strip()
    if brand == "fragranzy":
        if not re.match(r"^https://[^\s]+$", button_url):
            button_url = "https://www.fragranzy.com"
        parts.append(_fragranzy_cta_html(label, button_url))
    else:
        if not re.match(r"^https://[^\s]+$", button_url):
            button_url = "https://www.zeorbit.com/"
        parts.append(_post_contact_form())
        # Contact form only — no blue Call Now / Website lines in the article body.
    html = _dedupe_repeated_opening("\n".join(p for p in parts if p))
    if brand != "fragranzy":
        from services.ai_ask_bar import ai_platform_bar_html, inject_ai_ask_bar

        slug_piece = _slug(seed_now) or _slug(str(data.get("title") or ""))
        article_url = f"https://zeorbit.com/{slug_piece}" if slug_piece else ""
        ai_bar = ai_platform_bar_html(
            keyword=seed_now,
            title=str(data.get("title") or ""),
            public_url=article_url,
            industry=str(data.get("detected_industry") or ""),
        )
        # Sit directly above the CTA / contact card.
        html = inject_ai_ask_bar(html, ai_bar)
    html = _only_opening_image(html)
    if brand == "fragranzy":
        html = _sanitize_fragranzy_html(html)
    return html


def _dedupe_repeated_opening(html: str) -> str:
    """Remove a second copy of the title/hero/intro block left by an old Ask-AI inject bug."""
    if not html:
        return html
    h1s = list(re.finditer(r"<h1\b[^>]*>.*?</h1>", html, flags=re.I | re.S))
    if len(h1s) < 2:
        return html
    plain = lambda m: re.sub(r"<[^>]+>", "", m.group(0)).strip().lower()
    if plain(h1s[0]) != plain(h1s[1]):
        return html
    bar = re.search(r'<section class="ai-ask-wrap"', html, flags=re.I)
    if not bar or bar.start() <= h1s[1].start():
        heroes = [m.start() for m in re.finditer(r'<img[^>]*class="blog-hero"', html, flags=re.I)]
        if len(heroes) >= 2:
            return html[: h1s[1].start()] + html[heroes[1] :]
        return html
    return html[: h1s[1].start()] + html[bar.start() :]


def _only_opening_image(html: str) -> str:
    """Keep the title photo. Drop later photos, stylesheet dumps, and the generic closer."""

    def _keep_ai_or_form_styles(match: re.Match) -> str:
        block = match.group(0)
        if re.search(r"\.ai-ask-(wrap|bar|heading|line)|\.zo-build|blog-contact", block, flags=re.I):
            return block
        return ""

    html = re.sub(r"<style[\s\S]*?</style>", _keep_ai_or_form_styles, html or "", flags=re.I)
    # Drop legacy long "Need …?" heading; keep the trending platforms row.
    html = re.sub(
        r'<p class="ai-ask-heading"[^>]*>\s*Need\s+[^<]*\?\s*</p>',
        "",
        html,
        flags=re.I,
    )
    html = re.sub(
        r"<section[^>]*>\s*<h2[^>]*>\s*(How To Use This Page|What A Visitor Should Understand|What This Answer Should Include|What To Compare)\s*</h2>[\s\S]*?</section>",
        "",
        html,
        flags=re.I,
    )

    def _keep_image(match: re.Match) -> str:
        tag = match.group(0)
        if "blog-hero" in tag or "zeorbit-logo" in tag:
            return tag
        return ""

    return re.sub(r"<img\b[^>]*>", _keep_image, html, flags=re.I)

_VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
_CARD_CLASS = ("blog-reach", "zo-vcard", "zo-build", "blog-contact")
_SKIP_CLASS = _CARD_CLASS + ("zo-site-footer", "zo-host-header")

def _norm_heading(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "").strip().lower()
    return text.strip(" .:?")

class _Markup(HTMLParser):
    """One parser for headings, visible words, images, links, and skipped regions."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.h1_texts: list[str] = []
        self.h2_texts: list[str] = []
        self.h3_texts: list[str] = []
        self.paragraphs = 0
        self.images: list[str] = []
        self.bad_alt = False
        self.bad_link = False
        self.malformed = False
        self.cards = 0
        self.visible: list[str] = []
        self._stack: list[tuple[str, bool, bool]] = []
        self._heading: tuple[str, list[str]] | None = None
        self._para: list[str] | None = None

    def _skipped(self) -> bool:
        return bool(self._stack and self._stack[-1][1])

    def handle_starttag(self, tag, attrs):
        self._open(tag.lower(), attrs, void=False)

    def handle_startendtag(self, tag, attrs):
        self._open(tag.lower(), attrs, void=True)

    def _open(self, tag, attrs, void=False):
        attrs = dict(attrs or [])
        cls = f"{attrs.get('class') or ''} {attrs.get('id') or ''}"
        style = (attrs.get("style") or "").replace(" ", "").lower()
        hidden = "hidden" in attrs or "display:none" in style
        is_card = any(name in cls for name in _CARD_CLASS)
        skip = self._skipped() or hidden or tag in {"script", "style", "nav"} or any(name in cls for name in _SKIP_CLASS)
        if is_card:
            self.cards += 1
        if tag not in _VOID and not void:
            self._stack.append((tag, skip, is_card))
        if skip:
            return
        if tag in {"h1", "h2", "h3"}:
            self._heading = (tag, [])
            return
        if tag == "p":
            self._para = []
            return
        if tag == "img":
            alt = (attrs.get("alt") or "").strip()
            self.images.append(alt)
            if not alt and "zeorbit-logo" not in (attrs.get("class") or ""):
                self.bad_alt = True
            return
        if tag == "a":
            href = (attrs.get("href") or "").strip()
            if href and not re.match(r"^(https?:|mailto:|tel:|#|/)", href, re.I):
                self.bad_link = True

    def handle_endtag(self, tag):
        tag = tag.lower()
        skipped = self._skipped()
        if self._heading and tag == self._heading[0] and not skipped:
            text = re.sub(r"\s+", " ", "".join(self._heading[1])).strip()
            {"h1": self.h1_texts, "h2": self.h2_texts, "h3": self.h3_texts}[tag].append(text)
            self._heading = None
        if self._para is not None and tag == "p" and not skipped:
            if re.search(r"[A-Za-z0-9]", "".join(self._para)):
                self.paragraphs += 1
            self._para = None
        if not self._stack:
            self.malformed = True
            return
        if self._stack[-1][0] == tag:
            self._stack.pop()
            return
        for index in range(len(self._stack) - 1, -1, -1):
            if self._stack[index][0] == tag:
                self.malformed = True
                del self._stack[index:]
                return
        self.malformed = True

    def handle_data(self, data):
        if self._skipped() or not data:
            return
        if self._heading is not None:
            self._heading[1].append(data)
        if self._para is not None:
            self._para.append(data)
        self.visible.append(data)

    def close(self):
        super().close()
        if self._heading is not None or self._stack:
            self.malformed = True

def _article_words(content_html: str) -> int:
    """Visible article words only. Cards, navigation, scripts, styles, alt text, and URLs are excluded."""
    parser = _Markup()
    try:
        parser.feed(content_html or "")
        parser.close()
    except Exception:
        return 0
    text = re.sub(r"https?://\S+", " ", " ".join(parser.visible))
    return len(re.findall(r"[A-Za-z0-9]+(?:'[A-Za-z]+)?", text))

_UNFINISHED = {"and", "or", "with", "into", "for", "to", "of", "your", "the", "a", "an", "in", "on", "by", "from", "that", "this"}


def _seo_browser_title(keyword: str) -> str:
    """Keep the typed title. Cut only at a full phrase, never mid-word like 'Looking for a Web'."""
    text = re.sub(r"\s+", " ", (keyword or "").strip())
    text = re.sub(
        r"\s+in\s+[A-Za-z][^,]{0,40},\s*[A-Za-z][A-Za-z .'-]{1,40}\s*$",
        "",
        text,
        flags=re.I,
    ).strip(" ,.")
    brand = " - ZeOrbit"
    limit = 70 - len(brand)
    if "?" in text:
        question = text.split("?", 1)[0].strip() + "?"
        if 12 <= len(question) <= limit:
            text = question
    while len(text) > limit and text.count(" ") >= 4:
        text = text.rsplit(" ", 1)[0].rstrip(" ,;:-")
    text = text.strip(" ,;:-") or "ZeOrbit"
    if len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0].strip(" ,;:-")
    return f"{text}{brand}"


def _finished_phrase(text: str) -> str:
    words = re.sub(r"\s+", " ", text or "").strip(" .|:-").split()
    while words and words[-1].lower().strip(".,") in _UNFINISHED:
        words.pop()
    return " ".join(words)


def _fit_title(keyword: str, tagline: str = "") -> str:
    """A title stays under 60 characters and never stops in the middle of a phrase."""
    shown = _finished_phrase(_pretty_keyword(re.sub(r"\s+", " ", keyword or "").strip(" ?. ") or "Article")) or "Article"
    tagline = _finished_phrase(tagline)
    if tagline and shown.lower() in tagline.lower():
        tagline = _finished_phrase(" ".join(word for word in tagline.split() if word.lower() not in {part.lower() for part in shown.split()}))
    full = f"{shown} | {tagline}" if tagline else shown
    title = full if len(full) <= 60 else shown
    while len(title) > 60 and " " in title:
        title = _finished_phrase(title.rsplit(" ", 1)[0])
    title = _finished_phrase(title)
    if len(title) > 60:
        title = _finished_phrase(title[:60].rsplit(" ", 1)[0])
    return title or "Article"

def _fit_meta(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    if not text:
        return ""
    if len(text) <= 160:
        return text
    window = text[:160]
    sentence = max(window.rfind("."), window.rfind("!"), window.rfind("?"))
    if sentence >= 80:
        cut = window[: sentence + 1]
    else:
        cut = window.rsplit(" ", 1)[0] if " " in window else window[:160]
    cut = cut.rstrip(" ,;:-|").strip()
    if not cut:
        cut = text[:160].rsplit(" ", 1)[0].strip() or text[:160]
    return cut[:160]


def _core_keyword_phrase(keyword: str) -> str:
    """Keyword without trailing location, capped so it can sit in body/meta."""
    core = _strip_location_from_keyword(keyword) or keyword
    core = re.sub(r"\s+", " ", (core or "").strip(" ?."))
    words = core.split()
    if len(words) > 12:
        core = " ".join(words[:12])
    return core


def _ensure_local_keyword_body(html: str, keyword: str) -> str:
    """Guarantee the focus phrase and city appear in the article body (local SEO)."""
    if not html:
        return html or ""
    city = _place_name(keyword)
    core = _core_keyword_phrase(keyword)
    plain = re.sub(r"<[^>]+>", " ", html or "")
    plain_l = plain.lower()
    inserts: list[str] = []
    if city and city.lower() not in plain_l:
        inserts.append(
            f"<p>Businesses and buyers in {city} need pages that name the local offer clearly, "
            f"show relevant work, and make it easy to request help without guessing the next step.</p>"
        )
    if core and core.lower() not in plain_l:
        inserts.append(
            f"<p>This article stays on {core} so the advice matches what people type when they search for that work.</p>"
        )
    if not inserts:
        return html
    # Place after the first body paragraph so the H1/hero stay intact.
    if re.search(r"</p>", html, flags=re.I):
        chunk = "".join(inserts)
        return re.sub(r"</p>", "</p>" + chunk, html, count=1, flags=re.I)
    return html + "".join(inserts)


def _ensure_seo_keyword_fields(seo_title: str, meta: str, keyword: str) -> tuple[str, str]:
    """Keep the target keyword and city in the SEO title and meta description."""
    city = _place_name(keyword)
    core = _core_keyword_phrase(keyword)
    title = re.sub(r"\s+", " ", seo_title or "").strip()
    md = re.sub(r"\s+", " ", meta or "").strip()
    brand = " – ZeOrbit"
    fitted = _seo_browser_title(keyword or title)
    if fitted:
        title = fitted
    elif core and core.lower() not in title.lower():
        city_bit = f" in {city}" if city and city.lower() not in core.lower() else ""
        budget = max(18, 70 - len(city_bit) - len(brand))
        core_fit = core
        while len(core_fit) > budget and " " in core_fit:
            core_fit = core_fit.rsplit(" ", 1)[0]
        title = f"{core_fit}{city_bit}{brand}"
        if len(title) > 70:
            title = f"{core_fit}{brand}"
            if len(title) > 70:
                title = _finished_phrase(title[:70].rsplit(" ", 1)[0])
    elif city and city.lower() not in title.lower():
        if "zeorbit" in title.lower():
            title = re.sub(r"\s*[–-]\s*ZeOrbit\s*$", "", title, flags=re.I).strip()
            mixed = f"{title} in {city}{brand}"
        else:
            mixed = f"{title} in {city}"
        if len(mixed) <= 70:
            title = mixed
        elif len(f"{city}{brand}") <= 70:
            title = f"{city}{brand}"
    if "zeorbit" not in title.lower() and len(title) <= 58:
        title = f"{title}{brand}"
    title = re.sub(r"[\s,;:\-–—]+$", "", title).strip()
    if "zeorbit" not in title.lower():
        title = f"{title}{brand}" if len(title) + len(brand) <= 70 else title
    if core and core.lower() not in md.lower():
        lead = f"{core} in {city}." if city and city.lower() not in core.lower() else f"{core}."
        md = f"{lead} {md}".strip()
    elif city and city.lower() not in md.lower():
        add = f" Serving {city}."
        md = (md.rstrip(". ") + "." + add) if md else f"Local help in {city}."
    if "zeorbit" not in md.lower() and len(md) < 145:
        md = (md.rstrip(". ") + ". ZeOrbit builds the pages and apps that support that search.").strip()
    return title, _fit_meta(md)

def _problems(content_html: str, keyword: str, word_target: int = 800) -> list[str]:
    problems = []
    parser = _Markup()
    try:
        parser.feed(content_html or "")
        parser.close()
    except Exception:
        return ["malformed HTML"]
    if any(item[2] for item in parser._stack):
        problems.append("the contact card is not closed")
    if parser.malformed and "the contact card is not closed" not in problems:
        problems.append("malformed HTML")
    valid_h1 = [text for text in parser.h1_texts if _norm_heading(text)]
    if len(valid_h1) != 1:
        problems.append("the article needs exactly one H1")
    section_heads = [_norm_heading(text) for text in parser.h2_texts + parser.h3_texts]
    filled = [text for text in section_heads if text]
    if len(filled) < 2:
        problems.append("not enough sections")
    if any(not _norm_heading(text) for text in parser.h1_texts + parser.h2_texts + parser.h3_texts):
        problems.append("empty section")
    if len(filled) != len(set(filled)):
        problems.append("duplicate headings")
    if parser.paragraphs < 3:
        problems.append("the body paragraphs are missing")
    if parser.cards < 1:
        problems.append("the closing note is missing")
    if "##" in (content_html or "") or "```" in (content_html or ""):
        problems.append("markdown leaked into the HTML")
    visible = " ".join(parser.visible)
    if _PLACEHOLDER.search(visible):
        problems.append("placeholder text")
    if " in " not in (keyword or "").lower() and _CITY.search(visible) and not _CITY.search(keyword):
        problems.append("unsupported location")
    if len(parser.images) < 1:
        problems.append("the article needs one image")
    if parser.bad_alt:
        problems.append("an image is missing alt text")
    if parser.bad_link:
        problems.append("a link is malformed")
    if re.search(r"\$\s?\d|\b\d+\s+(hours|days|weeks|months)\b", visible, re.I) and not re.search(r"\$\s?\d|cost|price", keyword or "", re.I):
        problems.append("the article invented a number")
    floor = int(int(word_target or 800) * 0.9) if int(word_target or 800) >= 500 else 40
    if _article_words(content_html or "") < floor:
        problems.append("article is too short")
    return problems

_USED_PATH = Path(__file__).with_name("used_layouts.json")
_USED_IMAGES_PATH = Path(__file__).with_name("used_blog_images.json")

def _read_used() -> list[str]:
    try:
        saved = json.loads(_USED_PATH.read_text())
        if isinstance(saved, list):
            return [str(name) for name in saved if str(name).strip()]
    except (OSError, json.JSONDecodeError):
        return []
    return []

def _reserve_layout() -> str:
    """Take the next layout number and store it so it cannot be selected again."""
    used = _read_used()
    numbers = [int(name) for name in used if str(name).isdigit()]
    layout_id = str(max(numbers, default=0) + 1)
    used.append(layout_id)
    _USED_PATH.write_text(json.dumps(used))
    return layout_id

def _without_unknown_cities(text: str, keyword: str) -> str:
    if _CITY.search(keyword or ""):
        return text
    lines = []
    for line in (text or "").splitlines() or [text or ""]:
        stripped = line.strip()
        if stripped.startswith("- ") or stripped.startswith("• "):
            if not _CITY.search(stripped):
                lines.append(stripped)
            continue
        sentences = re.split(r"(?<=[.!?])\s+", line)
        kept = [sentence for sentence in sentences if sentence and not _CITY.search(sentence)]
        joined = " ".join(kept).strip()
        if joined:
            lines.append(joined)
    return "\n".join(lines).strip() or text

def _plain_field(value) -> str:
    if isinstance(value, dict):
        return str(value.get("body") or value.get("text") or value.get("title") or "").strip()
    text = str(value or "").strip()
    if text.startswith("{") or text.startswith("["):
        return ""
    return text

def _clean_steps(steps: list) -> list[tuple[str, str]]:
    cleaned = []
    for step in steps:
        if not isinstance(step, dict):
            continue
        title = _plain_field(
            step.get("title") or step.get("heading") or step.get("phase")
            or step.get("action") or step.get("name") or step.get("label")
        )
        body = _plain_field(step.get("body") or step.get("text") or step.get("description") or step.get("content"))
        title = re.sub(r"^scene\s*\d+\s*:\s*", "", title, flags=re.I).strip()
        title = re.sub(r"^\[|\]$", "", title).strip()
        if re.fullmatch(r"\[?\s*\]?", title):
            continue
        if title and body.lower().startswith(title.lower()):
            body = body[len(title):].lstrip(" .:-—")
        if title and not body:
            body = f"{title} is a concrete part of the work, written so a reader knows what to do next."
        if title and body:
            cleaned.append((title if re.search(r"[a-z]", title) and re.search(r"[A-Z]", title) else _title_case(title), body))
    return cleaned

_PATTERNS = ("cards", "timeline", "split", "faq", "table", "poster", "checklist", "magazine")

def _pattern_name(layout: str) -> str:
    number = max(int(layout) if str(layout).isdigit() else 1, 1) - 1
    return _PATTERNS[number % len(_PATTERNS)]

def _layout_html(layout: str, process: str, steps: list, seed: str, avoid: set[str] | None = None, data: dict | None = None, skip_first_image: bool = False) -> list[str]:
    """One article shape for every template id. Dark text, stacked sections, no repeated steps."""
    rows = _clean_steps(steps)
    pattern = "article"
    items = []
    for index, (title, body) in enumerate(rows):
        img = ""
        prose, bullets = [], []
        for line in str(body).split("\n"):
            line = line.strip()
            if line.startswith("- ") or line.startswith("• "):
                bullets.append(line[2:].strip())
            elif line:
                prose.append(line)
        def _bullet_html(item: str) -> str:
            label, sep, rest = item.partition(":")
            if sep and rest.strip() and 1 <= len(label.split()) <= 6:
                return f"<li><strong>{_esc(label)}:</strong> {_link_contacts(_esc(rest.strip()))}</li>"
            return f"<li>{_link_contacts(_esc(item))}</li>"
        list_html = "<ul style=\"margin:10px 0 0;padding-left:18px;color:#3c4650;line-height:1.6;\">" + "".join(_bullet_html(item) for item in bullets) + "</ul>" if bullets else ""
        prose_html = "".join(f'<p style="margin:0 0 8px;color:#3c4650;line-height:1.6;font-weight:400;">{_link_contacts(_esc(part))}</p>' for part in prose)
        items.append(
            '<section style="margin:0 0 18px;padding:0 0 18px;border-bottom:1px solid #eceff2;">'
            f'{img}<h2 style="margin:0 0 8px;color:#14181d;font-size:22px;font-weight:700;">{_esc(title)}</h2>'
            f"{prose_html}{list_html}</section>"
        )
    heading = f'<h2 style="margin:8px 0 16px;color:#14181d;">{_esc(process)}</h2>' if process else ""
    html = (
        f'<div class="blog-layout" data-layout="{_esc(layout)}" data-pattern="{pattern}" style="color:#14181d;">'
        f"{heading}{''.join(items)}"
        f"</div>"
    )
    return [html]

def _image_pool(seed: str) -> list[str]:
    from services.image_service import _WEB_DESIGN_IMAGES, _curated_pool_for_topic, _with_unsplash_params

    pool = _curated_pool_for_topic(seed) or list(_WEB_DESIGN_IMAGES)
    return [_with_unsplash_params(url) for url in pool]

def _read_used_images() -> list[str]:
    try:
        saved = json.loads(_USED_IMAGES_PATH.read_text())
        if isinstance(saved, list):
            return [str(url) for url in saved if str(url).strip()]
    except (OSError, json.JSONDecodeError):
        return []
    return []

def _pick_images(seed: str, count: int, avoid: set[str] | None = None) -> list[str]:
    from services.image_service import _WEB_DESIGN_IMAGES, _with_unsplash_params, normalize_image_key

    topic_pool = _image_pool(seed)
    web_pool = [_with_unsplash_params(url) for url in _WEB_DESIGN_IMAGES]
    # Topic photos first, then the web library. Food and other niches stay out.
    raw = list(dict.fromkeys([*topic_pool, *web_pool]))
    pool = []
    seen = set()
    for url in raw:
        key = normalize_image_key(url)
        if not key or key in seen:
            continue
        seen.add(key)
        pool.append(url)
    if not pool or count < 1:
        return []
    history = _read_used_images()
    recent_keys = set()
    for url in history[-len(pool):]:
        key = normalize_image_key(url)
        if key:
            recent_keys.add(key)
    avoid_keys = {normalize_image_key(url) for url in (avoid or ()) if normalize_image_key(url)}
    start = 0
    if history:
        last = normalize_image_key(history[-1])
        for index, url in enumerate(pool):
            if normalize_image_key(url) == last:
                start = (index + 1) % len(pool)
                break
    picked = []
    picked_keys = set()

    def consider(url: str, skip_recent: bool) -> None:
        key = normalize_image_key(url)
        if not key or key in picked_keys or key in avoid_keys:
            return
        if skip_recent and key in recent_keys:
            return
        picked.append(url)
        picked_keys.add(key)

    for offset in range(len(pool)):
        if len(picked) >= count:
            break
        consider(pool[(start + offset) % len(pool)], True)
    if len(picked) < count:
        for offset in range(len(pool)):
            if len(picked) >= count:
                break
            consider(pool[(start + offset) % len(pool)], False)
    if picked:
        history.extend(picked)
        _USED_IMAGES_PATH.write_text(json.dumps(history[-4000:]))
    return picked

def _featured_image(keyword: str, title: str, brand: str = "zeorbit") -> tuple[str, str]:
    text = f"{keyword} {title}".lower()
    if (brand or "").strip().lower() == "fragranzy" or re.search(
        r"fragrance|perfume|cologne|scent|eau de|niche|aroma|oud",
        text,
    ):
        from services.image_service import fragrance_hero_for
        return fragrance_hero_for(keyword, title), title or keyword
    if "microsoft" in text or "365" in text or "outlook" in text:
        return "https://zeorbit.com/banners/microsoft-365-card.png", title or keyword
    shots = _pick_images(keyword or title, 1)
    return (shots[0] if shots else ""), title or keyword


def _fragranzy_cta_html(button_label: str, button_url: str) -> str:
    label = _esc(button_label or "Shop at Fragranzy")
    url = _esc(button_url or "https://www.fragranzy.com")
    return (
        '<section class="blog-reach fragranzy-cta" style="margin:28px 0;padding:24px;border-radius:16px;background:#f8fafc;border:1px solid #e5e7eb;">'
        f'<p style="margin:0 0 12px;font-size:15px;color:#374151;">Explore designer and niche fragrances at Fragranzy.</p>'
        f'<a href="{url}" style="display:inline-flex;align-items:center;padding:12px 20px;border-radius:999px;background:#111827;color:#fff;font-weight:600;text-decoration:none;">{label} →</a>'
        "</section>"
    )

def _post_contact_form() -> str:
    """Contact card for blogs. Matches the Let’s Build reference layout."""
    return """
<section class="blog-contact zo-touch zo-build" aria-label="Contact ZeOrbit">
  <style>
    .zo-build { margin: 28px 0 8px; }
    .zo-build-card {
      position: relative; overflow: hidden;
      background: #050b18; color: #f4f7fb;
      border-radius: 20px; padding: 28px 26px 22px;
      border: 1px solid rgba(80,160,255,.14);
      box-shadow: 0 18px 48px rgba(0,0,0,.28);
    }
    .zo-build-grid {
      position: relative; z-index: 1;
      display: grid; grid-template-columns: minmax(0,1.25fr) minmax(210px,.78fr);
      gap: 0; align-items: start;
    }
    .zo-build-main { padding-right: 26px; }
    .zo-build h2 {
      margin: 0; color: #fff; font-size: 30px; line-height: 1.12;
      letter-spacing: -0.035em; font-weight: 750; background: transparent;
    }
    .zo-build h2 span { display: block; color: #2ec8ff; }
    .zo-build-note { margin: 10px 0 0; color: #ffffff; font-size: 17px; line-height: 1.45; }
    .zo-build-rule {
      display: block; width: 44px; height: 3px; margin: 12px 0 16px;
      border-radius: 99px; background: linear-gradient(90deg,#2ec8ff,#1677ff);
    }
    .zo-build-fields { display: grid; gap: 10px; }
    .zo-build-field { position: relative; display: block; margin: 0; }
    .zo-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
    .zo-build-ico {
      position: absolute !important; left: 12px; top: 13px;
      width: 16px !important; height: 16px !important;
      max-width: 16px !important; max-height: 16px !important;
      color: #9aa8b8; pointer-events: none; display: block; z-index: 2;
    }
    .zo-build-field.is-area .zo-build-ico { top: 14px; }
    .zo-build-field.is-select .zo-build-chev {
      position: absolute; right: 12px; top: 50%; width: 16px; height: 16px;
      margin-top: -8px; color: #9aa8b8; pointer-events: none; z-index: 2;
    }
    .zo-build input, .zo-build select, .zo-build textarea {
      width: 100%; box-sizing: border-box; border: 1px solid #2a3a52; border-radius: 10px;
      background: #10192b !important; color: #ffffff !important; -webkit-text-fill-color: #ffffff;
      padding: 14px 14px 14px 40px;
      font-size: 18px !important; font-weight: 600; outline: none;
      transition: border-color 160ms ease, box-shadow 160ms ease;
    }
    .zo-build select { appearance: none; -webkit-appearance: none; padding-right: 38px; cursor: pointer; color: #ffffff !important; }
    .zo-build select option { color: #ffffff; background: #10192b; }
    .zo-build textarea { min-height: 88px; resize: vertical; }
    .zo-build input::placeholder, .zo-build textarea::placeholder,
    .zo-build input::-webkit-input-placeholder, .zo-build textarea::-webkit-input-placeholder {
      color: #ffffff !important; opacity: 1 !important; -webkit-text-fill-color: #ffffff; font-size: 18px !important;
    }
    .zo-build input:focus, .zo-build select:focus, .zo-build textarea:focus {
      border-color: #2ec8ff; box-shadow: 0 0 0 3px rgba(46,200,255,.16);
    }
    .zo-build-captcha { display: flex; align-items: center; gap: 8px; }
    .zo-build-code {
      display: flex; align-items: center; gap: 8px; min-width: 168px; height: 52px;
      padding: 0 10px; border-radius: 10px; background: #10192b; border: 1px solid #2a3a52;
    }
    .zo-build-code img {
      display: block !important; width: 148px; height: 44px;
      max-width: 148px; max-height: 44px; object-fit: contain;
    }
    .zo-build #zoCaptchaRefresh {
      width: 24px; height: 24px; border: 0; border-radius: 99px; background: transparent;
      color: #d5deea; cursor: pointer; display: grid; place-items: center; padding: 0; flex: none;
    }
    .zo-build-captcha .zo-build-field { flex: 1; min-width: 0; }
    .zo-build-captcha input { padding-left: 38px; }
    .zo-build #zoLeadSubmit {
      margin-top: 2px; width: 100%; border: 0; border-radius: 10px;
      background: #f5c518; color: #161616; padding: 14px 16px; font-size: 18px; font-weight: 750;
      cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      transition: transform 120ms ease, filter 160ms ease;
    }
    .zo-build #zoLeadSubmit:hover { filter: brightness(1.04); }
    .zo-build #zoLeadSubmit:active { transform: scale(0.985); }
    .zo-build-aside {
      display: grid; justify-items: start; align-content: start; gap: 12px;
      padding: 8px 0 0 26px; border-left: 1px solid rgba(120,170,255,.16);
      min-height: 100%;
    }
    .zo-build-mark { width: 124px; height: 98px; max-width: 124px; filter: drop-shadow(0 0 18px rgba(46,200,255,.35)); }
    .zo-build-aside h3 {
      margin: 2px 0 2px; color: #fff; font-size: 26px; letter-spacing: -0.03em; font-weight: 750;
    }
    .zo-build-row {
      display: flex; gap: 10px; align-items: center; color: #ffffff;
      text-decoration: none; font-size: 17px; line-height: 1.35;
    }
    .zo-build-row i {
      width: 28px; height: 28px; border-radius: 99px; display: grid; place-items: center;
      border: 1px solid rgba(46,200,255,.55); background: rgba(46,200,255,.08);
      color: #2ec8ff; flex: none;
    }
    .zo-build-row svg { width: 13px; height: 13px; max-width: 13px; max-height: 13px; }
    .zo-build-wave { position: absolute; right: 0; bottom: 0; width: 55%; height: 90px; pointer-events: none; opacity: .9; }
    .zo-build .rv-status { margin: 0; font-size: 13px; }
    @media (max-width: 800px) {
      .zo-build-card { padding: 22px 16px 18px; }
      .zo-build-grid { grid-template-columns: 1fr; }
      .zo-build-main { padding-right: 0; }
      .zo-build-aside {
        order: 2; padding: 18px 0 0; border-left: 0;
        border-top: 1px solid rgba(120,170,255,.16); width: 100%;
      }
      .zo-build-captcha { display: grid; grid-template-columns: 1fr; }
      .zo-build h2 { font-size: 26px; }
    }
  </style>
  <div class="zo-build-card">
    <div class="zo-build-grid">
      <div class="zo-build-main">
        <h2>Let's Build<span>Your Next Big Idea</span></h2>
        <p class="zo-build-note">Custom websites, mobile apps, and SEO for your business.</p>
        <span class="zo-build-rule"></span>
        <form class="rv-contact-form" id="zoArticleLeadForm">
          <div class="zo-build-fields">
            <label class="zo-build-field"><span class="zo-sr">Full Name</span>
              <svg class="zo-build-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.2"/><path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19"/></svg>
              <input class="rv-input" name="name" autocomplete="name" placeholder="Full Name *" required>
            </label>
            <label class="zo-build-field"><span class="zo-sr">Phone Number</span>
              <svg class="zo-build-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 4h3l1 4-2 1a12 12 0 0 0 5 5l1-2 4 1v3a2 2 0 0 1-2 2A16 16 0 0 1 6 6a2 2 0 0 1 2-2z"/></svg>
              <input class="rv-input" name="phone" autocomplete="tel" inputmode="tel" placeholder="Phone Number *" required>
            </label>
            <label class="zo-build-field"><span class="zo-sr">Company Name</span>
              <svg class="zo-build-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2"/></svg>
              <input class="rv-input" name="company" autocomplete="organization" placeholder="Company Name">
            </label>
            <label class="zo-build-field is-select"><span class="zo-sr">Service</span>
              <svg class="zo-build-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 4 7l8 4 8-4-8-4zM4 12l8 4 8-4M4 17l8 4 8-4"/></svg>
              <select class="rv-input rv-select" name="service" required>
                <option value="">Service You're Interested In *</option>
                <option>Web Designing</option>
                <option>Mobile App Development</option>
                <option>Digital Advertising</option>
                <option>Custom Software Development</option>
              </select>
              <svg class="zo-build-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
            </label>
            <label class="zo-build-field is-area"><span class="zo-sr">Project Details</span>
              <svg class="zo-build-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6h12v9H8l-2 2V6z"/></svg>
              <textarea class="rv-textarea" name="message" rows="3" placeholder="Project Details / Message *" required></textarea>
            </label>
            <div class="rv-hp" aria-hidden="true" style="position:absolute;left:-9999px;"><label>Website <input tabindex="-1" autocomplete="off" name="website_url"></label></div>
            <div class="rv-captcha zo-build-captcha">
              <div class="zo-build-code">
                <img id="zoCaptchaImg" alt="Security code" width="148" height="44">
                <button type="button" id="zoCaptchaRefresh" aria-label="New code"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v6h-6"/></svg></button>
              </div>
              <label class="zo-build-field" style="flex:1"><span class="zo-sr">Type the code</span>
                <svg class="zo-build-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
                <input class="rv-input" name="captcha_answer" autocomplete="off" maxlength="8" placeholder="Type the code *" required>
              </label>
            </div>
            <p class="rv-status" id="zoLeadStatus" hidden></p>
            <button type="submit" class="rv-submit-btn" id="zoLeadSubmit"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M3 11.5 21 3l-7.5 18-2.2-7.3L3 11.5z"/></svg> Send Message</button>
          </div>
        </form>
      </div>
      <aside class="zo-build-aside">
        <svg class="zo-build-mark" width="124" height="98" viewBox="0 0 168 130" aria-hidden="true">
          <defs>
            <radialGradient id="zoGlow" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="#7ad4ff" stop-opacity=".55"/><stop offset="100%" stop-color="#7ad4ff" stop-opacity="0"/></radialGradient>
            <linearGradient id="zoEnv" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4db8ff"/><stop offset="100%" stop-color="#1677ff"/></linearGradient>
          </defs>
          <circle cx="92" cy="58" r="52" fill="url(#zoGlow)"/>
          <path d="M118 24l5-9M130 34l11-3M126 48l9 6" stroke="#9ae6ff" stroke-width="2" stroke-linecap="round"/>
          <path d="M34 50h86l14 18v42a9 9 0 0 1-9 9H29a9 9 0 0 1-9-9V68l14-18z" fill="url(#zoEnv)"/>
          <path d="M34 50l39 34 47-34" fill="#7ad4ff" opacity=".95"/>
          <path d="M25 68l48 28 56-40" fill="none" stroke="#b9e7ff" stroke-width="1.4" opacity=".45"/>
          <rect x="62" y="28" width="52" height="40" rx="5" fill="#f7fbff"/>
          <path d="M72 40h32M72 49h24M72 58h18" stroke="#90b4d4" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
        <h3>Get in Touch</h3>
        <a class="zo-build-row" href="tel:+16197249517"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 4h3l1 4-2 1a12 12 0 0 0 5 5l1-2 4 1v3a2 2 0 0 1-2 2A16 16 0 0 1 6 6a2 2 0 0 1 2-2z"/></svg></i><span>(619) 724-9517</span></a>
        <div class="zo-build-row"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg></i><span>Serving Nationwide across U.S.</span></div>
        <a class="zo-build-row" href="https://www.zeorbit.com/"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.4 3.4 5 3.4 8s-1.2 5.6-3.4 8c-2.2-2.4-3.4-5-3.4-8s1.2-5.6 3.4-8z"/></svg></i><span>www.zeorbit.com</span></a>
      </aside>
    </div>
    <svg class="zo-build-wave" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 80 C 80 40, 140 110, 220 70 S 340 20, 400 60 V120 H0 Z" fill="none" stroke="#1d6dff" stroke-width="1.4" opacity=".55"/>
      <path d="M20 96 C 110 50, 180 120, 260 84 S 360 40, 400 78" fill="none" stroke="#49b4ff" stroke-width="1.2" opacity=".7"/>
    </svg>
  </div>
</section>
"""

def _unwrap_bracket_paragraphs(html: str) -> str:
    def repl(match: re.Match) -> str:
        inner = match.group(2)
        plain = re.sub(r"<[^>]+>", "", inner).strip()
        if len(plain) >= 2 and plain.startswith("[") and plain.endswith("]"):
            cut = inner.find("[")
            end = inner.rfind("]")
            if cut >= 0 and end > cut:
                inner = inner[:cut] + inner[cut + 1:end] + inner[end + 1:]
        return match.group(1) + inner + match.group(3)

    return re.sub(r"(<p\b[^>]*>)(.*?)(</p>)", repl, html or "", flags=re.I | re.S)


def _faq_html(keyword: str, faqs=None, brand: str = "zeorbit") -> str:
    """Three questions. Use the ones written for this keyword when they exist."""
    pick = []
    for item in faqs or []:
        if not isinstance(item, dict):
            continue
        question = str(item.get("question") or item.get("title") or "").strip()
        answer = str(item.get("answer") or item.get("body") or "").strip()
        if question and answer:
            pick.append((question, answer))
        if len(pick) == 3:
            break
    if len(pick) < 3:
        product = _pretty_keyword(_strip_location_from_keyword(keyword))
        if _is_fragranzy(brand):
            pick = [
                (
                    f"What are the main notes in {product}?",
                    f"{product} is built around a clear top, heart, and base structure. The opening is usually the first thing you notice on skin; the heart defines the character; the dry-down is what lingers for hours.",
                ),
                (
                    f"How long does {product} last on skin?",
                    "Longevity depends on concentration, skin chemistry, and how much you apply. Most eau de parfum editions last several hours on pulse points; layering on moisturized skin can extend wear.",
                ),
                (
                    f"When is {product} best to wear?",
                    f"{product} works for everyday wear or special occasions depending on how bold the composition is. Spray on wrists and neck, let it develop five to ten minutes, then decide if it fits your plan for the day or evening.",
                ),
            ]
        else:
            shown = _as_noun(keyword)
            pick = [
                (f"What does {shown} include?", "The work includes the main deliverable and the parts required to use the finished work. The list is agreed before the work starts."),
                ("Who is this for?", "It is for a client who wants the scope named before the work starts."),
                ("What should you compare before hiring?", "Compare finished examples, what the plan includes, and who supports the work after delivery."),
            ]
    blocks = []
    for index, (question, answer) in enumerate(pick, start=1):
        blocks.append(
            f'<h3 style="margin:14px 0 6px;color:#14181d;font-size:17px;font-weight:700;">{index}. {_esc(question)}</h3>'
            f'<p style="margin:0 0 8px;color:#3c4650;line-height:1.6;font-weight:400;">{_esc(answer)}</p>'
        )
    return (
        '<section class="blog-faq" style="margin:8px 0 22px;">'
        '<h2 style="margin:0 0 8px;color:#14181d;font-size:22px;font-weight:700;">Frequently Asked Questions</h2>'
        + "".join(blocks)
        + "</section>"
    )

def _work_kind(blob: str) -> str:
    if re.search(r"video|film|videograph|photo", blob):
        return "video"
    if re.search(r"\bseo\b|search engine", blob):
        return "seo"
    if re.search(r"e-?commerce|shopify|online store", blob):
        return "store"
    if re.search(r"flutter|react native|\bapp\b|android|\bios\b|mobile app", blob):
        return "app"
    if re.search(r"web|website|design|developer", blob):
        return "web"
    return "general"

def _pretty_keyword(raw: str) -> str:
    small = {"a", "an", "the", "in", "on", "for", "of", "and", "to", "near", "with", "at", "by"}
    words = raw.split()
    shown = []
    for index, word in enumerate(words):
        if index and word.lower() in small:
            shown.append(word.lower())
        else:
            shown.append(word[:1].upper() + word[1:])
    return " ".join(shown)

def _article_a(shown: str) -> str:
    if re.match(r"^(a|an|the)\b", shown, flags=re.I):
        return shown
    return ("an " if shown[:1].lower() in "aeiou" else "a ") + shown

def _topic_lines(blob: str) -> tuple[tuple[str, ...], str, str]:
    """Taglines, opening scene, and the sentence that names the keyword."""
    if re.search(r"video|film|videograph|photo", blob):
        return (
            ("Capture Every Moment That Matters", "Keep the Sessions on Record", "Save the Day in Clear Footage", "Turn the Event into Footage"),
            "A successful gathering brings people together to share ideas and decisions. Recording those moments keeps the talks, announcements, and room available after everyone leaves.",
            "helps the important sessions, speakers, and activities get documented with clear picture and sound.",
        )
    if re.search(r"\bseo\b|search engine", blob):
        return (
            ("Pages People Can Actually Find", "Search That Matches the Offer", "Get the Right Pages Found", "Be Clear Before You Rank"),
            "People search with a job in mind, then open the page that explains it plainly. The wording, the title, and the page they land on have to match that search.",
            "helps the right pages get written, titled, and checked so the offer is what shows up.",
        )
    if re.search(r"e-?commerce|shopify|online store", blob):
        return (
            ("A Store People Can Finish", "Products, Prices, and Checkout", "Sell Without the Extra Steps", "From Catalog to Checkout"),
            "A store has to show the product, the price, and a way to pay. If any of those is hard to find, the visit ends before the order.",
            "covers the catalog, the checkout, and a layout that still works on a phone.",
        )
    if re.search(r"\bapp\b|android|ios|mobile app", blob):
        return (
            ("One Job, Done on a Phone", "The First Version That Works", "From Idea to a Working App", "Build the Path People Finish"),
            "An app is useful when someone can finish one job without hunting through screens. The first version should prove that path before extra features are added.",
            "covers the first screen a person must finish, the accounts that screen needs, and a build for iPhone and Android.",
        )
    if re.search(r"web|website|design|developer", blob):
        return (
            ("A Site That Explains the Offer", "Clear Pages, Clear Next Step", "Built for the First Visit", "Design People Can Finish"),
            "A website has one job on the first visit: say what you do, who it is for, and what to do next. Extra pages only help after that is obvious.",
            "covers the structure, the design, and a mobile layout that still leads to contact.",
        )
    return (
        ("What to Know Before You Start", "A Clear Plan for the Work", "Done With the Details in Place", "Make the Scope Obvious"),
        "The useful version of this work names the result, who it is for, and what finished looks like. Vague scope is what makes the page hard to trust.",
        "covers that result, the pieces around it, and a plan you can review before the work starts.",
    )

def _keyword_title(keyword: str) -> str:
    """Keyword first, then a line that fits the topic. Same shape as a published post title."""
    raw = re.sub(r"\s+", " ", keyword or "").strip(" ?.") or "website design"
    shown = _pretty_keyword(raw)
    lines, _scene, _tail = _topic_lines(raw.lower())
    return f"{shown} | {random.choice(lines)}"

def _lead_copy(keyword: str) -> tuple[str, str]:
    """Two opening paragraphs plus a short description, both about this keyword."""
    raw = re.sub(r"\s+", " ", keyword or "").strip(" ?.") or "website design"
    shown = _pretty_keyword(raw)
    _lines, scene, tail = _topic_lines(raw.lower())
    # Keep the opening on a benefit/problem line. Do not start the body with the keyword.
    if re.search(r"videograph|photographer|designer|developer|consultant", raw, flags=re.I) and not re.search(r"development|design\b|company|service", raw, flags=re.I):
        named = _article_a(shown)
        second = f"When you are ready to hire, {named} {tail}"
    else:
        second = f"For teams that need this work done well, {shown} {tail}"
    intro = f"{scene}\n\n{second}"
    if intro.lower().startswith(shown.lower()):
        intro = f"A clear next step matters.\n\n{intro}"
    meta = f"{shown} {tail}"
    if len(meta) > 160:
        meta = meta[:157].rsplit(" ", 1)[0]
    return intro, meta


def _keyword_start_forms(keyword: str) -> list[str]:
    raw = re.sub(r"\s+", " ", keyword or "").strip(" ?.")
    forms = [
        raw,
        _pretty_keyword(raw),
        _as_noun(raw),
        _strip_location_from_keyword(raw),
        _pretty_keyword(_strip_location_from_keyword(raw)),
    ]
    seen = set()
    ordered = []
    for form in forms:
        text = re.sub(r"\s+", " ", str(form or "")).strip()
        key = text.lower()
        if len(text) < 3 or key in seen:
            continue
        seen.add(key)
        ordered.append(text)
    ordered.sort(key=len, reverse=True)
    return ordered


_DASH_CHARS = "\\-\u2010\u2011\u2012\u2013\u2014\u2212–—"


def _fix_leading_dash(text: str) -> str:
    """Never leave a paragraph starting with '-' (e.g. '-crafted website…')."""
    plain = re.sub(r"\s+", " ", text or "").strip()
    if not plain:
        return text or ""
    # Drop orphan leading dashes left after keyword stripping / bad cuts (ASCII + unicode).
    plain = re.sub(rf"^[{_DASH_CHARS}]+\s*", "", plain)
    plain = re.sub(rf"^[{_DASH_CHARS}]+(?=[A-Za-z])", "", plain)
    plain = plain.strip()
    if plain and plain[0].islower():
        plain = plain[0].upper() + plain[1:]
    return plain


def _unstart_keyword_text(text: str, keyword: str) -> str:
    """If a paragraph begins with the keyword, move the keyword out of the opening words."""
    plain = re.sub(r"\s+", " ", text or "").strip()
    if not plain:
        return text or ""
    for form in _keyword_start_forms(keyword):
        if not plain.lower().startswith(form.lower()):
            continue
        rest = plain[len(form):]
        # Prefer cutting on a word boundary so "well-crafted" is not left as "-crafted".
        if form.lower() and re.match(rf"^{re.escape(form)}[{_DASH_CHARS}]", plain, flags=re.I):
            # Keep the compound word intact by not stripping mid-hyphen compounds.
            return plain
        rest = re.sub(rf"^[\s\t:{_DASH_CHARS},.]+", "", rest)
        rest = re.sub(r"^(is|are|helps|help|means|mean|provides|provide|offers|offer|lets|let|allows|allow)\b[\s,:\-–—]*", "", rest, flags=re.I)
        rest = _fix_leading_dash(rest)
        if not rest:
            return f"Businesses that need this work done well can use a clear plan for {form}."
        return rest
    return _fix_leading_dash(plain)


def _body_without_keyword_start(html: str, keyword: str) -> str:
    """Body copy must not open with the keyword or a dangling hyphen."""
    if not html:
        return html or ""

    def fix_para(match: re.Match) -> str:
        inner = match.group(2)
        plain = re.sub(r"<[^>]+>", "", inner)
        cleaned = re.sub(r"\s+", " ", plain).strip()
        fixed = _unstart_keyword_text(cleaned, keyword) if keyword else _fix_leading_dash(cleaned)
        fixed = _fix_leading_dash(fixed)
        if fixed == cleaned:
            return match.group(0)
        return f"{match.group(1)}{fixed}{match.group(3)}"

    # Fix every body paragraph that starts with a dash; also unstart keyword on first para.
    out = re.sub(r"(<p\b[^>]*>)(.*?)(</p>)", fix_para, html, flags=re.I | re.S)
    return out

def _strip_invented_claims(html: str, keyword: str) -> str:
    """Remove sentences that invent a duration, unless the keyword is about time or price."""
    if re.search(r"\b(cost|price|how long|timeline|duration)\b", keyword or "", re.I):
        return html or ""
    invented = re.compile(
        r"\b(?:a few|several|a couple of|\d+)\s+(?:hours|days|weeks|months|years)\b",
        re.I,
    )

    def _paragraph(match: re.Match) -> str:
        sentences = re.split(r"(?<=[.!?])\s+", match.group(2))
        kept = [sentence.strip() for sentence in sentences if sentence.strip() and not invented.search(sentence)]
        text = " ".join(kept).strip()
        if not text:
            return ""
        return match.group(1) + text + match.group(3)

    def _place(match: re.Match) -> str:
        sentences = re.split(r"(?<=[.!?])\s+", match.group(2))
        kept = []
        for sentence in sentences:
            named = _CITY.findall(sentence)
            if any(city.lower() not in (keyword or "").lower() for city in named):
                continue
            kept.append(sentence.strip())
        text = " ".join(part for part in kept if part).strip()
        if not text:
            return ""
        return match.group(1) + text + match.group(3)

    html = re.sub(r"(<p\b[^>]*>)(.*?)(</p>)", _paragraph, html or "", flags=re.I | re.S)
    html = re.sub(r"(<p\b[^>]*>)(.*?)(</p>)", _place, html, flags=re.I | re.S)
    html = re.sub(
        r"<h3\b[^>]*>[^<]*\bhow long\b[^<]*</h3>\s*(?:<p\b[^>]*>[\s\S]*?</p>)?",
        "",
        html,
        flags=re.I,
    )
    html = re.sub(r'<section class="blog-faq"[^>]*>[\s\S]*?</section>', "", html or "", flags=re.I)
    if re.search(r"fragranzy-cta|class=\"blog-reach fragranzy", html or "", flags=re.I):
        return html or ""
    return html


def _keyword_forms(keyword: str) -> list[str]:
    forms = []
    for raw in (keyword, _pretty_keyword(keyword), _as_noun(keyword), _sentence_noun(keyword)):
        cleaned = re.sub(r"\s+", " ", raw or "").strip(" ?.")
        cleaned = re.sub(r"^(a|an)\s+", "", cleaned, flags=re.I)
        if not cleaned:
            continue
        if cleaned.lower() not in {item.lower() for item in forms}:
            forms.append(cleaned)
    forms.sort(key=len, reverse=True)
    return forms


def _limit_keyword_text(text: str, forms: list[str], budget: list[int], limit: int = 6) -> str:
    """Keep the full keyword in a few sentences. Later copies become ordinary wording."""
    if not text or not forms:
        return text
    pattern = re.compile("|".join(re.escape(form) for form in forms), flags=re.I)

    def replace(match: re.Match) -> str:
        if budget[0] < limit:
            budget[0] += 1
            return match.group(0)
        return "this work" if match.group(0)[:1].islower() else "This work"

    return pattern.sub(replace, text)


def _limit_keyword_draft(data: dict, keyword: str) -> dict:
    forms = _keyword_forms(keyword)
    budget = [0]
    data = {**data}
    data["introduction"] = _limit_keyword_text(str(data.get("introduction") or ""), forms, budget)
    steps = []
    for step in data.get("steps") or []:
        if not isinstance(step, dict):
            steps.append(step)
            continue
        steps.append({
            **step,
            "title": _limit_keyword_text(str(step.get("title") or ""), forms, budget),
            "body": _limit_keyword_text(str(step.get("body") or ""), forms, budget),
        })
    data["steps"] = steps
    faqs = []
    for item in data.get("faqs") or []:
        if not isinstance(item, dict):
            faqs.append(item)
            continue
        faqs.append({
            **item,
            "question": _limit_keyword_text(str(item.get("question") or ""), forms, budget),
            "answer": _limit_keyword_text(str(item.get("answer") or ""), forms, budget),
        })
    data["faqs"] = faqs
    return data


def _cap_keyword_html(html: str, keyword: str, limit: int = 6) -> str:
    """The full keyword may appear at most six times in the finished article."""
    forms = _keyword_forms(keyword)
    if not html or not forms:
        return html or ""
    pattern = re.compile(
        "|".join(rf"\b{re.escape(form)}\b" for form in forms),
        flags=re.I,
    )
    budget = [0]

    def replace(match: re.Match) -> str:
        if budget[0] < limit:
            budget[0] += 1
            return match.group(0)
        return "this work" if match.group(0)[:1].islower() else "This work"

    parts = re.split(r"(<[^>]+>)", html)
    capped = []
    for part in parts:
        capped.append(part if part.startswith("<") else pattern.sub(replace, part))
    return "".join(capped)


def _balance_keyword(html: str, keyword: str) -> str:
    """Drop the repeated filler lines, then keep the keyword to six uses."""
    html = re.sub(
        r"<p>[^<]*is part of the work described on this page\.</p>",
        "",
        html or "",
        flags=re.I,
    )
    return _cap_keyword_html(html, keyword, 6)

def _pack(data: dict, keyword: str, button_label: str = "", button_url: str = "", layout: str = "", brand: str = "zeorbit") -> dict:
    brand = _brand_key(brand)
    product = _strip_location_from_keyword(keyword)
    tagline = re.sub(r"\s+", " ", str(data.get("tagline") or "")).strip(" .")
    model_title = re.sub(r"\s+", " ", str(data.get("title") or "")).strip()
    if _is_fragranzy(brand):
        if model_title and not re.search(r"\bin\s+[A-Za-z]", model_title, flags=re.I):
            title = _fit_title(product, model_title)
        else:
            title = _pretty_keyword(product)
            if tagline and len(f"{title} | {tagline}") <= 60:
                title = _fit_title(product, tagline)
            title = _fit_title(product, title)
    elif data.get("focus_keyword") or data.get("meta_title"):
        title = _finished_phrase(model_title) or _fit_title(keyword, tagline)
        if len(title) > 90 and " " in title:
            title = _finished_phrase(title[:90].rsplit(" ", 1)[0])
    elif data.get("_from_model") and model_title and keyword.lower().split()[0] in model_title.lower() and "|" in model_title:
        title = _fit_title(keyword, model_title.split("|", 1)[-1])
    else:
        title = _fit_title(keyword, tagline if data.get("_from_model") else "")
        if not tagline or not data.get("_from_model"):
            title = _fit_title(keyword, tagline or _keyword_title(keyword).split("|", 1)[-1])
    if _is_fragranzy(brand):
        _lead, meta = "", f"{_pretty_keyword(product)} — fragrance notes, wear, and how to shop at Fragranzy."
    else:
        _lead, meta = _lead_copy(keyword)
    if data.get("_from_model"):
        model_intro = str(data.get("introduction") or "").strip()
        if len(model_intro.split()) >= 8:
            parts = [part.strip() for part in re.split(r"\n\s*\n", model_intro) if part.strip()]
            if parts:
                parts[0] = _unstart_keyword_text(parts[0], keyword)
            _lead = "\n\n".join(parts) if parts else model_intro
        supplied = re.sub(r"\s+", " ", str(data.get("meta_description") or "")).strip()
        source = supplied if len(supplied) >= 80 else re.sub(r"\s+", " ", model_intro.replace("\n", " "))
        meta = _fit_meta(source or meta)
    else:
        meta = _fit_meta(meta)
    if not _is_fragranzy(brand) and _lead:
        lead_parts = [part.strip() for part in re.split(r"\n\s*\n", _lead) if part.strip()]
        if lead_parts:
            lead_parts[0] = _unstart_keyword_text(lead_parts[0], keyword)
            _lead = "\n\n".join(lead_parts)
    focus = re.sub(r"\s+", " ", str(data.get("focus_keyword") or "")).strip()
    seo_shape = bool(focus or data.get("meta_title")) and not _is_fragranzy(brand)
    slug = (
        _slug(product)
        if _is_fragranzy(brand)
        else (
            _slug(keyword)
            if seo_shape
            else (_slug(keyword) or _slug(str(data.get("slug") or "")) or _slug(title))
        )
    )
    image_url, image_alt = _featured_image(product or keyword, title, brand)
    data = {**data, "_avoid_images": {image_url} if image_url else set()}
    steps = [
        {**step, "body": _without_unknown_cities(str(step.get("body") or ""), keyword)}
        if isinstance(step, dict) else step
        for step in (data.get("steps") or [])
    ]
    proof_salt = str(data.get("_proof_salt") or data.get("slug") or "")
    proof_title = _catchy_proof_title(keyword, salt=proof_salt)
    for index, step in enumerate(steps):
        if not isinstance(step, dict):
            continue
        heading = re.sub(r"\s+", " ", str(step.get("title") or "")).strip()
        # Section 3 is the trust block on 4-section SEO drafts — always rotate it.
        if _is_proof_heading(heading) or (seo_shape and index == 2):
            step["title"] = proof_title
    ready = [step for step in steps if isinstance(step, dict) and str(step.get("title") or "").strip() and str(step.get("body") or "").strip()]
    generic = {"what the work covers", "how the work is checked", "how to compare options"}
    service_titles = {"the work in", "what a client can check", "how an inquiry starts", "how a booking starts"}
    current = [str(step.get("title") or "").strip().lower() for step in ready]
    if _is_fragranzy(brand):
        ready = [
            step for step in ready
            if not any(bad in str(step.get("title") or "").lower() for bad in service_titles)
        ]
    if not data.get("_from_model") or len(ready) < 3 or set(current) == generic:
        if _is_fragranzy(brand):
            data = _fragranzy_safe_draft(keyword)
            ready = data.get("steps") or []
            _lead = str(data.get("introduction") or _lead)
            meta = _fit_meta(str(data.get("meta_description") or meta))
        else:
            raise RuntimeError("The writer is busy. Generate this post again.")
    steps = ready[:4] if seo_shape else ready[:3]
    data["_outline"] = True
    if _is_query(keyword) and not seo_shape:
        asked = _pretty_keyword(keyword).rstrip(".")
        title = asked if asked.endswith("?") else asked + "?"
        if len(title) > 60:
            title = title[:59].rstrip(" |:-") + "?"
    meta_title = _finished_phrase(str(data.get("meta_title") or ""))
    if seo_shape and meta_title:
        if len(meta_title) > 70 and " " in meta_title:
            meta_title = _finished_phrase(meta_title[:70].rsplit(" ", 1)[0])
        if "zeorbit" not in meta_title.lower():
            meta_title = _finished_phrase(f"{meta_title} – ZeOrbit")
            if len(meta_title) > 70 and " " in meta_title:
                meta_title = _finished_phrase(meta_title[:70].rsplit(" ", 1)[0])
        seo_title = meta_title
    else:
        seo_title = title
    introduction = _lead
    data = _limit_keyword_draft({
        **data,
        "introduction": introduction,
        "steps": steps,
    }, keyword)
    content_html = _balance_keyword(_build_html({
        **data,
        "keyword": keyword,
        "layout": layout,
        "title": title,
        "image_url": image_url,
        "image_alt": image_alt,
        "button_label": button_label,
        "button_url": button_url,
        "_brand": brand,
    }), keyword)
    if not _is_fragranzy(brand):
        content_html = _ensure_local_keyword_body(content_html, keyword)
        seo_title, meta = _ensure_seo_keyword_fields(seo_title, meta, keyword)
    related = [str(k).strip() for k in (data.get("secondary_keywords") or data.get("related_keywords") or []) if str(k).strip()][:8]
    out_keyword = product if _is_fragranzy(brand) else keyword
    return {
        "keyword": out_keyword,
        "detected_industry": str(data.get("detected_industry") or "").strip() or ("Fragrance" if _is_fragranzy(brand) else "Blog"),
        "detected_audience": str(data.get("detected_audience") or "").strip(),
        "search_intent": str(data.get("search_intent") or "informational").strip().lower(),
        "title": title,
        "seo_title": seo_title,
        "meta_description": meta,
        "slug": slug,
        "focus_keyword": focus or keyword,
        "primary_keyword": focus or keyword,
        "_seo_shape": seo_shape,
        "related_keywords": related,
        "content_html": content_html,
        "word_count": _article_words(content_html),
        "layout": layout,
        "pattern": _pattern_name(layout) if layout else "",
        "image_url": image_url,
        "image_alt": image_alt,
        "button_label": button_label or str(data.get("cta") or "Get in touch").strip(),
        "button_url": button_url,
    }

# Groq free OTPM is ~1000. Requesting 2200+ is rejected and forces the canned template.
_GROQ_MAX_OUT = 900
_DEEPSEEK_MAX_OUT = 1800
_GROQ_LOCK = asyncio.Lock()


def _deepseek_ready() -> bool:
    try:
        from config import settings

        return bool((getattr(settings, "DEEPSEEK_API_KEY", "") or "").strip())
    except Exception:
        return False


async def _groq_json(prompt: str, max_tokens: int = 900, model: str = "", timeout: float = 12) -> dict | None:
    """Use a small non-reasoning Groq model. Cap output tokens and honor 429 waits."""
    import httpx
    from config import settings
    from services.llm_service import _extract_json

    if not (settings.GROQ_API_KEY or "").strip():
        return None
    if not model:
        model = settings.GROQ_MODEL or "openai/gpt-oss-20b"
    # Keep every request inside the free OTPM budget so bulk runs do not fall to templates.
    max_tokens = max(120, min(int(max_tokens or _GROQ_MAX_OUT), _GROQ_MAX_OUT))
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": prompt + "\nReturn JSON only. No markdown fences."}],
        "temperature": 0.4,
        "max_tokens": max_tokens,
        "include_reasoning": False,
        "reasoning_effort": "low",
    }
    try:
        async with _GROQ_LOCK:
            last_wait = 0.0
            for attempt in range(3):
                if last_wait:
                    print(f"[blog] groq retry after {last_wait:.1f}s (attempt {attempt + 1})")
                    await asyncio.sleep(last_wait)
                async with httpx.AsyncClient(timeout=timeout) as client:
                    resp = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={"Authorization": f"Bearer {settings.GROQ_API_KEY}"},
                        json=payload,
                    )
                if resp.status_code == 429:
                    wait = 18.0
                    match = re.search(r"try again in ([0-9.]+)s", resp.text or "", flags=re.I)
                    if match:
                        wait = min(45.0, float(match.group(1)) + 1.0)
                    # "Requested 2200" style hard rejects are not fixed by waiting.
                    text_l = (resp.text or "").lower()
                    if "request too large" in text_l or ("requested" in text_l and "limit" in text_l):
                        if max_tokens > 600:
                            max_tokens = 600
                            payload["max_tokens"] = max_tokens
                            last_wait = 1.0
                            continue
                    print(f"[blog] groq rate limited, wait {wait}s")
                    last_wait = wait
                    continue
                if resp.status_code != 200:
                    print(f"[blog] groq {resp.status_code}: {resp.text[:160]}")
                    return None
                message = resp.json()["choices"][0]["message"]
                text = message.get("content") or message.get("reasoning") or ""
                return _extract_json(text)
            return {"__rate_limited": True, "__wait": last_wait or 20}
    except Exception as e:
        print(f"[blog] groq llama error: {e}")
        return None

_KEYWORD_SPAM_PARA = re.compile(
    r"(?is)<p>\s*(?:When you search for|Choosing the best|Start your search for|"
    r"Looking for the best|Hire the best|Find the best|"
    r"A local developer can meet with you|"
    r"This helps you avoid miscommunication|"
    r"Meet candidates,\s*share your requirements|"
    r"ask(?:ing)? for referrals|check(?:ing)? local listings)"
    r".{40,900}?</p>"
)


def _strip_keyword_spam_paras(html: str) -> str:
    """Remove thin SEO filler paragraphs that pad with keyword spam after the real article."""
    if not html:
        return html or ""
    cleaned = _KEYWORD_SPAM_PARA.sub("", html)
    # Drop leftover empty gaps from removed blocks.
    return re.sub(r"(?:\n\s*){3,}", "\n\n", cleaned)


def _insert_before_article_chrome(html: str, chunk: str) -> str:
    """Keep expand copy in the article body — never after the contact form / AI bar."""
    if not chunk:
        return html
    markers = (
        r'(?is)(<section[^>]*class="[^"]*blog-contact)',
        r'(?is)(<section[^>]*class="[^"]*zo-touch)',
        r'(?is)(<section[^>]*class="[^"]*ai-ask)',
        r'(?is)(<div[^>]*class="[^"]*ai-ask)',
        r'(?is)(<section[^>]*class="[^"]*blog-faq)',
    )
    for marker in markers:
        if re.search(marker, html or ""):
            return re.sub(marker, chunk + r"\1", html, count=1)
    return (html or "") + "\n" + chunk


async def _expand_to_length(data: dict, keyword: str, word_count: int) -> dict:
    """Add a short useful passage only when the article is clearly under target.

    SEO-shape drafts (4 short sections) are complete by design — do not pad them
    with keyword-stuffed filler after the contact form.
    """
    html = str(data.get("content_html") or "")
    html = _strip_keyword_spam_paras(html)
    # Compact SEO articles are meant to stay ~450–650 words. Only expand thin stubs.
    if data.get("_seo_shape"):
        low, high, target = 380, 700, 560
    else:
        target = min(900, max(800, int(word_count or 850)))
        low, high = 800, 900
    added: list[str] = []
    for _ in range(1):
        current = _article_words(html)
        if current >= low:
            break
        ask = min(100, max(45, target - current))
        expand_prompt = (
            f"The keyword is {keyword}. Write about {ask} words that help a buyer decide next steps for THIS exact offer. "
            "Be concrete: name a practical check, a common mistake, or what good delivery looks like. "
            "Do not start any sentence with When you search for, Choosing the best, Start your search, Looking for the best, or Find the best. "
            "Do not tell readers to ask for referrals, check local listings, or compare portfolios. "
            "Do not repeat the full keyword more than once. Do not invent prices, rankings, statistics, or cities not in the keyword. "
            "Do not add a heading. Separate paragraphs with a blank line. "
            'Return JSON {"body":"the paragraphs"}'
        )
        body = ""
        if _deepseek_ready():
            try:
                from services.llm_service import chat_json

                extra = await chat_json(
                    expand_prompt,
                    temperature=0.45,
                    max_tokens=700,
                    provider="deepseek",
                    timeout=45,
                )
                body = str((extra or {}).get("body") or "") if isinstance(extra, dict) else ""
            except Exception as exc:
                print(f"[blog] deepseek expand failed for {keyword}: {exc}")
        if len(body.split()) < 40 and not _deepseek_ready():
            extra = await _groq_json(expand_prompt, max_tokens=900, timeout=18)
            body = str((extra or {}).get("body") or "") if isinstance(extra, dict) and not extra.get("__rate_limited") else ""
        if len(body.split()) < 40 and not _deepseek_ready():
            try:
                from services.llm_service import chat_json
                backup = await chat_json(
                    expand_prompt,
                    temperature=0.4,
                    max_tokens=900,
                    provider="gemini",
                )
                body = str((backup or {}).get("body") or "")
            except Exception as exc:
                print(f"[blog] expand backup failed for {keyword}: {exc}")
        if len(body.split()) < 40:
            print(f"[blog] expand skipped for {keyword}: short model reply")
            break
        # Reject expand replies that are just keyword spam.
        if re.search(
            r"(?i)^(when you search for|choosing the best|start your search for|looking for the best)",
            body.strip(),
        ) or body.lower().count(keyword.lower()) >= 3:
            print(f"[blog] expand rejected spam for {keyword}")
            break
        chunk = _paras(body)
        if not chunk or chunk in html:
            break
        chunk = _strip_keyword_spam_paras(chunk)
        if _article_words(chunk) < 30:
            break
        added.append(chunk)
        html = _insert_before_article_chrome(html, chunk)
    while added and _article_words(html) > high:
        html = html.replace(added.pop(), "", 1)
    data["content_html"] = _strip_keyword_spam_paras(html)
    data["word_count"] = _article_words(data["content_html"])
    print(f"[blog] words {data['word_count']} target {target} keyword {keyword}")
    return data

def _as_noun(keyword: str) -> str:
    """Turn whatever was typed into a phrase that can sit inside a sentence."""
    text = re.sub(r"\s+", " ", keyword or "this service").strip(" ?.")
    text = re.sub(r"^(who|what|which|how|where|why)\s+(is|are|does|do|should|can|will)\s+", "", text, flags=re.I)
    text = re.sub(r"^(the\s+)?best\s+", "", text, flags=re.I)
    text = re.sub(r"\bnear me\b", "near you", text, flags=re.I)
    acronyms = {"seo", "ai", "ios", "api", "faq", "html", "usa", "uk"}
    small = {"a", "an", "the", "in", "of", "for", "and", "or", "to", "on", "with", "near", "by", "at"}
    words = []
    for word in text.split():
        low = word.lower()
        words.append(low.upper() if low in acronyms else low)
    if " in " in " ".join(words):
        head, place = " ".join(words).rsplit(" in ", 1)
        place = " ".join(part[:1].upper() + part[1:] for part in place.split())
        phrase = f"{head} in {place}"
    else:
        phrase = " ".join(words)
    for word in small:
        phrase = re.sub(rf"\b{word}\b", word, phrase)
    if re.match(r"^(a|an|the)\b", phrase, flags=re.I):
        return phrase[:1].lower() + phrase[1:]
    countable = re.search(
        r"\b(company|companies|agency|agencies|firm|firms|designer|designers|developer|developers|videographer|videographers|photographer|photographers|consultant|consultants|studio|studios|service|services|provider|providers|expert|experts|specialist|specialists)\b",
        phrase,
        flags=re.I,
    )
    if not countable:
        return phrase
    article = "an" if re.match(r"^(seo|faq|html|api|[aeiou])", phrase, flags=re.I) else "a"
    return f"{article} {phrase}"


def _sentence_noun(keyword: str) -> str:
    phrase = _as_noun(keyword)
    return phrase[:1].upper() + phrase[1:]


def _place_name(keyword: str) -> str:
    match = re.search(r"\bin\s+([^,]+)", keyword or "", flags=re.I)
    if not match:
        return ""
    city = match.group(1).strip(" .")
    if not city or city.lower() in {"the", "a", "an"}:
        return ""
    return " ".join(part[:1].upper() + part[1:] for part in city.split())


_LENGTH_TEMPLATE = (
    "the first decision",
    "what must work in",
    "what a later edit looks like",
    "the useful page names the job",
    "people looking for",
    "what should the brief include",
    "home page has to say",
    "separate page for each",
    "asks for the work",
)


def _is_length_template(html: str) -> bool:
    text = re.sub(r"<[^>]+>", " ", html or "").lower()
    return sum(mark in text for mark in _LENGTH_TEMPLATE) >= 2


def _work_label(kind: str) -> str:
    return {
        "video": "recording",
        "app": "app",
        "web": "site",
        "seo": "search plan",
        "store": "store",
        "wordpress": "site",
        "cost": "quote",
    }.get(kind, "project")


def _service_name(keyword: str) -> str:
    topic = re.sub(r"\s+", " ", keyword or "this service").strip(" ?.")
    city = _place_name(topic)
    shown = _as_noun(topic)
    if city:
        shown = re.sub(rf"\s+in\s+{re.escape(city)}\b.*$", "", shown, flags=re.I).strip(" ,.")
    return shown or topic


def _body(*paragraphs: str) -> str:
    return "\n\n".join(part.strip() for part in paragraphs if part and part.strip())


def _an(word: str) -> str:
    return "an" if (word or "a")[:1].lower() in "aeiou" else "a"


def _eight(*sentences: str) -> str:
    clean = [part.strip().rstrip(".") + "." for part in sentences if part and part.strip()]
    return _body(*_short_lines(" ".join(clean)))


def _safe_sections(keyword: str) -> list[dict]:
    """Same shape as a finished local article: three specific sections, 8 or 9 sentences each."""
    topic = re.sub(r"\s+", " ", keyword or "this service").strip(" ?.")
    kind = _work_kind(topic.lower())
    if re.search(r"wordpress", topic, flags=re.I):
        kind = "wordpress"
    city = _place_name(topic) or "your area"
    shown = _service_name(topic)
    if kind in {"web", "wordpress"}:
        built = "WordPress" if kind == "wordpress" else "a custom site"
        return [
            {
                "title": "Local Design Strategy",
                "body": _eight(
                    f"A {shown} page for {city} should open with the services, the service area, and a way to get in touch",
                    f"Local businesses need the work named in plain language, with photos of finished jobs from the same kind of project",
                    f"The layout should stay clear on a phone, because many people in {city} will look at it away from a desk",
                    f"Navigation should lead to the services, the project examples, and the contact details without a long hunt",
                    f"Building on {built} is a practical choice when the owner needs to update service text and photos later",
                    f"The design should still look like the business, not like a template with the city name swapped in",
                    f"A short line under the headline can name the neighborhoods around {city} that the business actually covers",
                    f"The page is doing its job when a resident can tell what is offered and whether the company works nearby",
                    "A design that fits the city is one a customer can explain back in a single sentence",
                ),
            },
            {
                "title": "SEO and Visibility",
                "body": _eight(
                    f"The title and the first paragraph should both say the service and {city}, because that is the search the page is for",
                    "One page should answer one search, with the service page and the city page linked to each other",
                    "On-page details that help are the business name, the address, the service area, and a phone number people can tap",
                    f"Project pages and short answers about common jobs give {city} readers a reason to stay and a crawler more relevant text",
                    "A mobile layout matters here, because a page that is hard to read on a phone is easy to leave",
                    "Use the same service name in the menu, the heading, and the opening so the offer does not change from one line to the next",
                    "Skip extra city names the business does not serve, since those pages create calls you cannot take",
                    f"The useful result is a {city} page that matches the search and still gives the reader a way to ask for the work",
                    "Keep the same facts in the title, the heading, and the contact block",
                ),
            },
            {
                "title": "Conversion Optimization",
                "body": _eight(
                    f"A {shown} visit in {city} should end in a call, a form, or a request for a quote",
                    "Put that action on the home page and again after the services, with the phone number written out so it can be tapped",
                    "The form only needs a name, a number, the service, and a short note about the job",
                    "Trust details belong beside it: a few real project photos, the service area, and a sentence about how a reply is made",
                    "A live chat or a second form is optional, and only if someone will actually answer it",
                    "The confirmation should say the message arrived and repeat the phone number",
                    f"Do not send the reader to an unrelated page after they ask for work in {city}",
                    "Clear contact, visible proof, and one next step are what turn the visit into an inquiry",
                    "That is enough for a contractor site to be useful without extra sections",
                ),
            },
        ]
    if kind == "app":
        return [
            {
                "title": "Local Product Fit",
                "body": _eight(
                    f"An app for {city} is useful when a person can finish one job on it, such as booking, ordering, or checking a request",
                    "Name that job on the first screen, and name who it is for",
                    f"A customer in {city} does not need the same buttons as a manager, so the first version should serve the person who starts the job",
                    "Ask for an address, an account, or a payment only when that step needs it",
                    "Keep the labels in ordinary language, the same words a person would use for the task",
                    "Show the confirmation before they leave, with the request repeated back to them",
                    "If something is missing, keep what they already entered and say what to fix",
                    f"The first release is ready when someone in {city} can finish that job without help",
                ),
            },
            {
                "title": "Performance on a Phone",
                "body": _eight(
                    "Build the path on a phone before a large screen, with type that can be read and buttons that can be tapped",
                    f"People in {city} will use it on ordinary connections, so the main job should still finish when the network is slow",
                    "A screen that only works on a fast office connection is not ready",
                    "Errors should be specific, and the app should let the person try again",
                    "Do not add reports, extra accounts, or settings until the main job is reliable",
                    "Test the path once as a new user and note every place they hesitate",
                    "Those notes are the revision list",
                    "A comment that only says to make it better does not tell anyone what to change",
                ),
            },
            {
                "title": "From a Visit to a Start",
                "body": _eight(
                    f"The page or store listing for the app should say the job, the {city} area, and how to begin",
                    "Screenshots should show that job, not a generic phone frame",
                    "The first step after install should be the task itself, not a long tour",
                    "If an account is required, explain why in one sentence",
                    "A support path, such as a phone number or a short form, belongs where the person gets stuck",
                    "Measure success by completed jobs, not by how many screens were built",
                    f"Add another feature only after people in {city} can finish the first one",
                    "That keeps the app understandable for the person who downloaded it",
                ),
            },
        ]
    if kind == "seo":
        return [
            {
                "title": "Pages That Match the Search",
                "body": _eight(
                    f"A search for this service in {city} should open a page that names the service and the city in the title and the first paragraph",
                    "One page should own one search",
                    "The service page explains the offer, and a city page is worth publishing only when the business actually works there",
                    "The opening should say what the customer gets and how to ask for it",
                    "Use the same service name in the title, the heading, and the menu",
                    "Photos need captions that say what the work was",
                    "Do not publish a list of cities you cannot support",
                    f"A reader in {city} should recognize the offer before they reach the end of the first screen",
                ),
            },
            {
                "title": "Local Visibility",
                "body": _eight(
                    f"Link the {city} page and the main service page to each other",
                    "Include the business name, the area served, and a phone number on the page",
                    "Answer the questions a buyer asks before calling, such as what is included and how a project starts",
                    "Keep those answers on the service page instead of scattering them across unrelated posts",
                    "A page that is hard to read on a phone will not hold the visit",
                    "After publishing, read the title and the first paragraph again to be sure they still agree",
                    "If a new service is added, give it a page of its own",
                    "Copying one city page and swapping the name is not a local page",
                ),
            },
            {
                "title": "Visits That Become Calls",
                "body": _eight(
                    "The page should end with a phone number and a short form",
                    "Ask for a name, a number, and the service",
                    f"Say that the work is available in {city} next to that form",
                    "The confirmation should repeat the number for someone who would rather call",
                    "Proof, such as a project photo and the area served, belongs near the contact details",
                    "Do not hide the next step in the footer only",
                    "A page that is found and then offers no way to start has not finished",
                    "The useful set is the service page, an honest city page, and a clear way to get in touch",
                ),
            },
        ]
    if kind == "store":
        return [
            {
                "title": "What the Shopper Sees",
                "body": _eight(
                    f"A store serving {city} has to show the product, the price, and a way to pay on the same visit",
                    "The first screen should open the catalog, not a long brand story",
                    "Each product page needs the name, the photo, what is included, and the price",
                    "Size or color choices belong on that page",
                    f"Say whether you ship to {city}, deliver there, or offer pickup before the buyer pays",
                    "Returns and a way to reach the shop should be easy to find",
                    "A buyer who learns a limit only after payment has a reason to cancel",
                    "The product page is doing its job when the item and the cost are obvious",
                ),
            },
            {
                "title": "Catalog and Checkout",
                "body": _eight(
                    "Group products by the type of item a buyer would search for",
                    "The category page should show the item, the price, and a photo",
                    "The cart should show the quantity and the total, and let the buyer change the quantity there",
                    "Checkout then asks for the address, the delivery choice, and the payment",
                    "Show which step they are on",
                    "Do not require an account unless the order cannot be completed without one",
                    f"If you do not deliver to an address near {city}, say so before payment",
                    "A test order on a phone should match the receipt",
                ),
            },
            {
                "title": "After the Order",
                "body": _eight(
                    "The confirmation should repeat the item, the total, and where it is going",
                    "The receipt should say the same thing",
                    f"Explain how a {city} delivery, shipment, or pickup works in one short paragraph",
                    "If pickup is offered, give the address and how the buyer knows the order is ready",
                    "Say what can be returned and how to start",
                    "A hidden return policy costs the next order from the same person",
                    "Banners can wait until a shopper can find an item and finish paying",
                    "The catalog, the product page, and the checkout are the store",
                ),
            },
        ]
    if kind == "video":
        return [
            {
                "title": "The Event Being Recorded",
                "body": _eight(
                    f"A {shown} page for {city} should say which events you record and which you do not",
                    "A wedding, a talk, and a property tour need different shot lists",
                    f"Name {city} as the place you work, and mention travel only if you really offer it",
                    "Show finished examples of the same kind of event, labeled with the job",
                    "Say what the client receives, such as the edited film, the speeches, or a short cut",
                    "That deliverable belongs near the top, because it is what people compare",
                    "A camera list is less useful than a clear description of the film",
                    "The reader should know the event, the city, and the film before they reach the form",
                ),
            },
            {
                "title": "What to Agree Beforehand",
                "body": _eight(
                    f"Write down the place in {city}, the parts of the event you will cover, and who approves the edit",
                    "Ask for the schedule and the moments that must be captured",
                    "The page can say that this list is needed before the date",
                    "One review against that list is easier to understand than an open request to change anything",
                    "A missing moment counts only when it was on the list and it is not in the film",
                    "Put a phone number next to the booking form for the day of the event",
                    "The examples on the page should be the same kind of event you are offering",
                    "If they are not, replace them before the page is public",
                ),
            },
            {
                "title": "How a Booking Starts",
                "body": _eight(
                    "The form should ask for the date, the place, the type of event, and a phone number",
                    "That is enough for a reply",
                    f"The reply should confirm that you work in {city} and restate the film they asked about",
                    "If the date is not open, say so",
                    "After the event, deliver the film you named on the page",
                    "A link with no note about what it contains creates another round of questions",
                    "The page, the examples, and the form should describe the same service",
                    "A visitor should be able to tell what you record, what they receive, and how to reserve the date",
                ),
            },
        ]
    return [
        {
            "title": f"The Work in {city}",
            "body": _eight(
                f"{shown[:1].upper() + shown[1:]} in {city} should say what is offered and who it is for in the opening",
                "List the parts of the work you actually do, and say if one part is the main job",
                "A reader can then tell whether their request fits",
                f"Name {city} as the area you cover, and add other places only when you serve them",
                "An example should be the same kind of job, with what the client received",
                "A logo is not an example",
                "If the example is from somewhere else, say so",
                "The opening, the list, and the example should agree",
            ),
        },
        {
            "title": "What a Client Can Check",
            "body": _eight(
                "Say what you need before the work starts, such as access, documents, or a decision from the client",
                "Naming those items on the page saves a call that only collects the same facts",
                "A second example helps only when it is a different job of the same service",
                "Say who replies after an inquiry",
                "One path is easier to trust than a promise that someone will be in touch",
                "Do not invent a price or a timeline on the page",
                f"Ask for the address in {city} only when the job needs a visit",
                "The reader should finish this section knowing what the work includes and what they must provide",
            ),
        },
        {
            "title": "How an Inquiry Starts",
            "body": _eight(
                "Offer one phone number and a short form",
                "The form needs a name, a number, the service, and a sentence about the job",
                "The confirmation should say the message arrived and repeat the number",
                f"In the reply, restate the service and {city}",
                "If you cannot take the request, say so",
                "If several people handle inquiries, still publish the number that is actually answered",
                "A second number that nobody checks creates a missed job",
                "The page is complete when the service, the area, one example, and the next step are all visible",
            ),
        },
    ]


_SHORT_BACKUP = (
    "scope is visible on the first read",
    "before extra ideas are added",
    "still needs a fix",
    "a plan that only lists hopes",
    "the review is a list, not a feeling",
)


def _is_short_backup(html: str) -> bool:
    text = re.sub(r"<[^>]+>", " ", html or "").lower()
    return sum(mark in text for mark in _SHORT_BACKUP) >= 2


def _is_thin_article(html: str) -> bool:
    """Two short paragraphs with no sections is not a publishable article."""
    body = re.split(r'(?i)<section[^>]*class="[^"]*blog-contact', html or "", maxsplit=1)[0]
    h2 = len(re.findall(r"<h2\b", body, flags=re.I))
    return h2 < 3 or _article_words(body) < 280


def _fragranzy_safe_draft(keyword: str, angle: str = "") -> dict:
    product = _pretty_keyword(_strip_location_from_keyword(keyword) or keyword)
    angle_line = f" Focus this draft on: {angle}." if (angle or "").strip() else ""
    meta = (
        f"{product}: fragrance notes, wear, and what makes it worth a closer look at Fragranzy."
    )[:160]
    sections = [
        {
            "title": "Fragrance profile and notes",
            "body": (
                f"{product} opens with a defined top accord that settles into heart notes you can still read an hour later. "
                f"The base anchors the scent so it does not disappear after the first spray.{angle_line} "
                "Think about whether you prefer fresh, woody, oriental, or gourmand families when you compare it to similar bottles."
            ),
        },
        {
            "title": "Longevity and how it wears",
            "body": (
                "Concentration matters: eau de toilette reads lighter; eau de parfum usually carries further on skin and clothes. "
                "Apply to pulse points and let the fragrance develop before you judge it. "
                "Heat, skin chemistry, and layering with an unscented moisturizer all change how long the scent stays noticeable."
            ),
        },
        {
            "title": "Shopping at Fragranzy",
            "body": (
                f"When you are ready to try {product}, compare the listed size and concentration on the product page. "
                "Authentic niche and designer bottles ship from Fragranzy with the details you need to choose confidently. "
                "Read the official note list, check reviews for your climate, and pick the bottle size that matches how often you will wear it."
            ),
        },
    ]
    return {
        "_from_model": True,
        "_canned": True,
        "tagline": "Scent notes and wear",
        "meta_description": meta,
        "detected_industry": "Fragrance",
        "introduction": (
            f"{product} is a fragrance worth understanding before you add it to a collection. "
            f"This guide covers how it smells on skin, how long it lasts, and who it suits best.{angle_line}\n\n"
            f"If you are comparing bottles online, start with the note pyramid and concentration, then decide whether {product} fits your wardrobe."
        ),
        "steps": sections,
        "faqs": [
            {
                "question": f"What type of fragrance is {product}?",
                "answer": f"{product} sits in a clearly named family on the product page—follow the listed top, heart, and base notes to see if it leans fresh, floral, woody, or spicy.",
            },
            {
                "question": f"Is {product} suitable for daily wear?",
                "answer": "Daily wear depends on projection: softer scents work in offices; richer orientals often shine in the evening. Test one spray on your wrist before committing to a full wear day.",
            },
            {
                "question": "Where can I buy this fragrance?",
                "answer": "Fragranzy stocks authentic designer and niche perfumes online with the size and concentration listed on each product page.",
            },
        ],
    }


def _safe_keyword_draft(keyword: str) -> dict:
    topic = re.sub(r"\s+", " ", keyword or "this service").strip(" ?.")
    shown = _service_name(topic)
    city = _place_name(topic) or "your area"
    lines, _scene, _tail = _topic_lines(topic.lower())
    offer = re.sub(r"^(a|an)\s+", "", shown, flags=re.I)
    meta = (
        f"Discover expert {offer} in {city}, tailored to local businesses seeking a professional online presence."
    )
    return {
        # Must stay False so callers know this is the emergency template, not LLM copy.
        "_from_model": False,
        "_canned": True,
        "tagline": lines[0],
        "meta_description": meta,
        "introduction": (
            f"A clear {shown} presence in {city} helps local customers see the services, the area covered, and an easy way to make contact. "
            f"The page should reflect the business and stay easy to use on a phone.\n\n"
            f"The work that follows is specific to {city}: how the offer is presented, how the page can be found, and how a visit becomes an inquiry."
        ),
        "steps": _safe_sections(keyword),
        "faqs": [
            {"question": f"What makes {shown} in {city} useful to a local customer?", "answer": f"It names the services, shows relevant work, states the {city} area, and gives a phone number or form that is easy to find."},
            {"question": f"How can this page be found by people in {city}?", "answer": f"Use the service and {city} in the title and the opening, keep the page readable on a phone, and link it from the main service page."},
            {"question": "What turns a visit into an inquiry?", "answer": "A visible phone number, a short form, proof of the work, and a confirmation that the message was received."},
        ],
    }

def _parse_accurate(data: dict | None, keyword: str) -> dict | None:
    if not isinstance(data, dict) or data.get("__rate_limited"):
        return None
    steps = []
    for step in (data.get("sections") or data.get("steps") or []):
        if not isinstance(step, dict):
            continue
        title = str(step.get("title") or "").strip()
        raw_body = step.get("body")
        if isinstance(raw_body, list):
            lines = []
            for item in raw_body:
                line = str(item).strip()
                if line and not line.startswith(("-", "•")):
                    line = f"- {line}"
                if line:
                    lines.append(line)
            body = "\n".join(lines)
        else:
            body = str(raw_body or "").strip()
        if title and body and not re.search(r"^(what to prepare|how the page is structured|what the visitor should see|after the first version)\b", title, flags=re.I):
            shown = _pretty_keyword(keyword)
            title = re.sub(rf"^{re.escape(shown)}\s*[:|\-–]\s*", "", title, flags=re.I).strip()
            title = re.sub(rf"^{re.escape(keyword)}\s*[:|\-–]\s*", "", title, flags=re.I).strip()
            if title:
                steps.append({"title": title, "body": body})
        if len(steps) == 4:
            break
    faqs = [item for item in (data.get("faqs") or []) if isinstance(item, dict)][:3]
    if len(steps) < 3:
        return None
    foreign = ("swift", "swiftui", "kotlin", "react native", "videography", "keynote")
    blob = keyword.lower()

    def _off_topic(text: str) -> bool:
        return any(name not in blob and re.search(rf"\b{re.escape(name)}\b", text or "", flags=re.I) for name in foreign)

    tagline = str(data.get("tagline") or "").strip()
    if _off_topic(tagline):
        tagline = ""
    steps = [step for step in steps if not _off_topic(step["title"] + " " + step["body"])]
    faqs = [item for item in faqs if not _off_topic(json.dumps(item))]
    if len(steps) < 3:
        return None
    canned = [str(step.get("title") or "").strip().lower() for step in steps]
    if canned == ["architecture", "build process", "platforms"]:
        return None
    secondary = data.get("secondary_keywords") or data.get("related_keywords") or []
    if isinstance(secondary, str):
        secondary = [part.strip() for part in re.split(r"[,|]", secondary) if part.strip()]
    focus = re.sub(r"\s+", " ", str(data.get("focus_keyword") or "")).strip()
    return {
        "_from_model": True,
        "title": str(data.get("title") or "").strip(),
        "meta_title": str(data.get("meta_title") or "").strip(),
        "focus_keyword": focus,
        "secondary_keywords": [str(item).strip() for item in secondary if str(item).strip()][:6],
        "slug": str(data.get("slug") or "").strip().strip("/"),
        "tagline": tagline,
        "introduction": _as_prose(data.get("introduction")),
        "steps": steps,
        "faqs": faqs,
        "meta_description": str(data.get("meta_description") or "").strip(),
        "search_intent": str(data.get("search_intent") or "").strip().lower(),
        "detected_industry": str(data.get("detected_industry") or "").strip(),
        "detected_audience": str(data.get("detected_audience") or "").strip(),
    }

async def _accurate_draft(
    keyword: str,
    keyword_length: str = "short",
    word_count: int = 800,
    repair: str = "",
    brand: str = "zeorbit",
    variation_hint: str = "",
    proof_salt: str = "",
) -> dict:
    """Write this keyword. A second writer is the backup. Neither path uses another service's copy."""
    brand = _brand_key(brand)
    product = _strip_location_from_keyword(keyword)
    length = "Use a short keyword phrase, about 2 to 4 words." if keyword_length != "long" else "Use a longer keyword phrase, about 6 to 10 words, still about this service."
    each = "3 or 4 lines, then a new paragraph. Never one long block"
    fix = f" The last draft failed: {repair}. Correct only that problem." if repair else ""
    angle = f" Unique angle for this version: {variation_hint}." if variation_hint else ""
    trust_headline = _catchy_proof_title(keyword, salt=proof_salt)
    if brand == "fragranzy":
        prompt = (
            f"The product or fragrance is: {product}. {length}{fix}{angle} "
            "Write a perfume and cologne blog article for Fragranzy (online fragrance store). "
            "The reader is shopping for this exact product or fragrance line. "
            "Do not write about web design, local services, cities, counties, hiring, phone calls, or contact forms. "
            "Do not mention ZeOrbit, AI tools, ChatGPT, or agencies. "
            "Do not use headings like The Work in, What a Client Can Check, or How an Inquiry Starts. "
            "Section titles must be about scent: notes, longevity, occasions, who it suits, value, layering. "
            "Title and meta_description must name the perfume product—not a city or service area. "
            "Return JSON with: search_intent, detected_industry (Fragrance), "
            "title (product-focused H1 under 60 chars, no city names), "
            "tagline (4 to 7 words about the scent), meta_description (140 to 160 chars, product-only), "
            f"introduction (two paragraphs about this fragrance, {each}), "
            "sections (exactly 3 objects with title and body), "
            "faqs (exactly 3 objects about notes, longevity, concentration, occasions, or sizing). "
            "Mention Fragranzy once as where to buy. FAQs must not mention local SEO or phone numbers."
        )
        data = await _groq_json(prompt, max_tokens=1500, timeout=28)
        parsed = _parse_accurate(data, keyword)
        if parsed:
            parsed["_from_model"] = True
            return parsed
        try:
            from services.llm_service import chat_json
            data = await chat_json(prompt, temperature=0.35, max_tokens=1500, provider="gemini")
            parsed = _parse_accurate(data if isinstance(data, dict) else None, keyword)
            if parsed:
                parsed["_from_model"] = True
                return parsed
        except Exception as exc:
            print(f"[blog] fragranzy backup writer error: {exc}")
        return _fragranzy_safe_draft(keyword, variation_hint)

    focus_phrase, headline_phrase, _extra_terms = _split_plus_keyword(keyword)
    combined_note = ""
    if headline_phrase:
        combined_note = (
            f"Two phrases were supplied. Treat them separately. "
            f"focus_keyword and slug use only: {focus_phrase}. "
            f"title (the H1) is exactly: {headline_phrase}. Do not put the focus keyword in the H1. "
            f"meta_title is exactly: {focus_phrase} - ZeOrbit. "
            f"meta_description is one sentence that starts with 'ZeOrbit provides' and includes this wording in lowercase: {headline_phrase}. "
            "secondary_keywords is exactly 5 short search phrases a person would type. "
            "Base them on the H1 idea. Do not copy the focus keyword. Do not copy the full H1. Do not use a plus sign. "
            "In the body, mention the focus keyword once and the H1 idea once, in normal sentences. "
            "Do not repeat either phrase, do not glue them together, and do not leave either one out. "
        )
    prompt = (
        f"The keyword is: {focus_phrase}. {combined_note}{length}{fix} "
        "Write a full ZeOrbit article about this exact keyword. Keep it specific — not generic SEO filler, and not a one-line paragraph. "
        "If the keyword is about apps, write about apps. If it is about SEO, write about SEO. If it is about selling / ecommerce / stores, write about sites that sell (product clarity, trust, checkout path). If it is about a trade or industry, write about that trade. "
        "Make this draft feel unique to THIS keyword: use a concrete buyer problem, a concrete outcome, and at least one practical detail a real client would recognize. Do not reuse bland lines like 'understands your goals' or 'ask for referrals'. "
        "title is the H1: a short benefit headline that can include the keyword once. "
        "meta_title is 50 to 70 characters, names the keyword once, then – ZeOrbit. "
        "meta_description is two short sentences, 140 to 160 characters, about this keyword, and it names ZeOrbit. "
        "focus_keyword is the typed keyword. "
        "secondary_keywords is exactly 4 related phrases. "
        "slug is the full keyword as lowercase words. If the keyword names one city, that city stays in the slug, the H1, and the opening. Do not add any other city. "
        "Use the exact keyword once in the H1, once later in the introduction (not as the first words), once in the meta title, and once in the meta description. Do not paste the full keyword into section titles. "
        "introduction is two short paragraphs, about 40 to 55 words each, separated by a blank line. Do not start the introduction or the body with the keyword. Open with a benefit or problem sentence first, then bring in the keyword naturally. "
        "If the keyword names a city, say that city in the introduction and again in at least one later section so local search intent is clear. "
        "Use the focus keyword phrase once in the introduction (not as the opening words) and once later in a section body. The second paragraph names ZeOrbit. "
        "sections is exactly 4 objects. "
        "Section 1 title is a benefit heading of 4 to 8 words. Body is two or three full sentences with a concrete conversion or delivery detail. "
        "Section 2 title is a short question of 4 to 8 words. Body is exactly 5 lines, each starting with '- ', a short label, a colon, then one short benefit that is specific to this keyword (not generic agency fluff). No paragraph after the list. "
        f"Section 3 title must be exactly this trust headline and nothing else: {trust_headline}. "
        "Do not rewrite it, do not append for Industry, and never use Why Choose ZeOrbit?, Why Choose us?, or The ZeOrbit Edge. "
        "Body is two or three full sentences. You may say ZeOrbit has more than two decades of experience and 1,000+ client reviews. Do not invent prices, rankings, or customer quotes. "
        "Section 4 title is a ready-to-start question of 4 to 8 words. Body is two or three full sentences — no phone number, no website URL, no Call Now line. "
        "Do not write sections titled How to Compare Providers, First Conversation, How to judge, What the first call about, or What a visitor should understand. "
        "Do not add trailing paragraphs after section 4 that repeat the keyword or tell readers to search listings. "
        "Do not use hyphens in titles (write High Converting, not High-Converting). "
        "Do not write a FAQ section. Stay on this keyword. Mention WordPress, Shopify, or mobile apps only when the keyword is about them. "
        "Return JSON with: search_intent, detected_industry, detected_audience, title, meta_title, meta_description, focus_keyword, secondary_keywords, slug, introduction, sections. "
        "Each paragraph is 2 or 3 sentences. The whole article should be about 450 to 650 words. "
    )
    # Paid DeepSeek only when configured — never fall back to canned templates.
    if _deepseek_ready():
        last_err = ""
        for _round in range(3):
            try:
                from services.llm_service import chat_json

                data = await chat_json(
                    prompt,
                    temperature=0.5,
                    max_tokens=_DEEPSEEK_MAX_OUT,
                    provider="deepseek",
                    timeout=75,
                )
                parsed = _parse_accurate(data if isinstance(data, dict) else None, keyword)
                if parsed and not parsed.get("_canned"):
                    return parsed
                last_err = "DeepSeek returned incomplete JSON"
            except Exception as exc:
                last_err = str(exc)
                print(f"[blog] deepseek writer error: {exc}")
            await asyncio.sleep(1.5 * (_round + 1))
        raise RuntimeError(
            f"DeepSeek could not write a publishable draft for this keyword. {last_err or 'Try again.'}"
        )

    for _round in range(2):
        writer_models = (
            "",  # settings.GROQ_MODEL
            "openai/gpt-oss-20b",
            "openai/gpt-oss-120b",
        )
        for model in writer_models:
            data = await _groq_json(prompt, max_tokens=_GROQ_MAX_OUT, model=model, timeout=35)
            if isinstance(data, dict) and data.get("__rate_limited"):
                wait = float(data.get("__wait") or 18)
                print(f"[blog] writer cooldown {wait:.1f}s for {keyword}")
                await asyncio.sleep(wait)
                data = await _groq_json(prompt, max_tokens=_GROQ_MAX_OUT, model=model, timeout=35)
            parsed = _parse_accurate(data, keyword)
            if parsed:
                return parsed
        try:
            from services.llm_service import chat_json

            data = await chat_json(prompt, temperature=0.3, max_tokens=_GROQ_MAX_OUT, provider=None, timeout=45)
        except Exception as exc:
            print(f"[blog] backup writer error: {exc}")
            data = None
        parsed = _parse_accurate(data if isinstance(data, dict) else None, keyword)
        if parsed:
            return parsed
    print(f"[blog] using service template for {keyword}")
    return _safe_keyword_draft(keyword)


def _strip_long_keyword_sections(html: str, seed: str = "") -> str:
    """Drop the long filler blocks that repeat the keyword in headings."""
    if not html:
        return html
    from services.public_page_service import drop_banned_sections

    return _rewrite_why_choose_title(drop_banned_sections(html), seed)


async def _generate(
    keyword: str,
    button_label: str = "",
    button_url: str = "",
    word_count: int = 800,
    strict: bool = True,
    keyword_length: str = "short",
    brand: str = "zeorbit",
    variation_hint: str = "",
    proof_salt: str = "",
) -> dict:
    brand = _brand_key(brand)
    source_keyword = keyword
    focus_only, headline_only, _ignored = _split_plus_keyword(keyword)
    if headline_only:
        keyword = focus_only
    product = _strip_location_from_keyword(keyword)
    if brand == "fragranzy":
        button_url = (_fragranzy_shop_url(product, button_url) if not re.match(r"^https://[^\s]+$", (button_url or "").strip()) else button_url.strip())
        button_label = (button_label or "Shop at Fragranzy").strip()
    layout = _reserve_layout()
    target = min(900, max(800, int(word_count or 850)))
    draft = await _accurate_draft(
        source_keyword, keyword_length, target, brand=brand, variation_hint=variation_hint, proof_salt=proof_salt,
    )
    if proof_salt:
        draft = {**draft, "_proof_salt": proof_salt}
    packed = _pack(draft, keyword, button_label, button_url, layout, brand=brand)
    structural = [
        item for item in _problems(packed.get("content_html") or "", keyword, target)
        if item != "article is too short"
    ]
    fast_fragranzy = brand == "fragranzy"
    if (
        structural
        and draft.get("_from_model")
        and "Scoped to This Service" not in str(draft.get("tagline") or "")
        and not fast_fragranzy
    ):
        draft = await _accurate_draft(
            source_keyword,
            keyword_length,
            target,
            repair="; ".join(structural[:3]),
            brand=brand,
            variation_hint=variation_hint,
            proof_salt=proof_salt,
        )
        if draft:
            if proof_salt:
                draft = {**draft, "_proof_salt": proof_salt}
            packed = _pack(draft, keyword, button_label, button_url, layout, brand=brand)
    words_now = _article_words(packed.get("content_html") or "")
    # SEO-shape drafts are complete at ~450–650 words. Only expand thin stubs —
    # never pad finished posts with keyword-spam paragraphs after the contact form.
    needs_expand = (not draft.get("_canned")) and (
        (not packed.get("_seo_shape") and words_now < 780)
        or (packed.get("_seo_shape") and words_now < 360)
    )
    if needs_expand and not (fast_fragranzy and words_now >= 620):
        packed = await _expand_to_length(packed, keyword, target)
    packed["content_html"] = _strip_keyword_spam_paras(
        _body_without_keyword_start(_strip_long_keyword_sections(_unwrap_bracket_paragraphs(_dedupe_repeated_opening(_split_html_paragraphs(_cap_keyword_html(
            _strip_invented_claims(packed.get("content_html") or "", keyword),
            keyword,
            6,
        )))), keyword or proof_salt), keyword)
    )
    # Lock trust H2 to the rotated title (critical for multi-city batches).
    packed["content_html"] = _rewrite_why_choose_title(
        packed.get("content_html") or "",
        f"{keyword}|{proof_salt}" if proof_salt else keyword,
    )
    if brand != "fragranzy":
        packed["content_html"] = _ensure_local_keyword_body(packed.get("content_html") or "", keyword)
        seo_fix, meta_fix = _ensure_seo_keyword_fields(
            str(packed.get("seo_title") or packed.get("title") or ""),
            str(packed.get("meta_description") or ""),
            keyword,
        )
        packed["seo_title"] = seo_fix
        packed["meta_description"] = meta_fix
    if brand == "fragranzy":
        packed["content_html"] = _sanitize_fragranzy_html(packed.get("content_html") or "")
    # CEO preference: minimize em/en dashes in published copy.
    try:
        from services.zeorbit_local_seo import scrub_ceo_dashes

        packed["content_html"] = scrub_ceo_dashes(packed.get("content_html") or "")
        packed["seo_title"] = scrub_ceo_dashes(str(packed.get("seo_title") or ""))
        packed["meta_description"] = scrub_ceo_dashes(str(packed.get("meta_description") or ""))
        packed["title"] = scrub_ceo_dashes(str(packed.get("title") or ""))
    except Exception as exc:
        print(f"[blog] dash scrub skipped: {exc}")
    packed["word_count"] = _article_words(packed.get("content_html") or "")
    # Never replace a paid DeepSeek draft with the emergency canned template.
    if _is_length_template(packed.get("content_html") or "") and not _deepseek_ready():
        fallback = _fragranzy_safe_draft(keyword, variation_hint) if brand == "fragranzy" else _safe_keyword_draft(keyword)
        packed = _pack(fallback, keyword, button_label, button_url, layout, brand=brand)
        packed["word_count"] = _article_words(packed.get("content_html") or "")
    if (
        draft.get("_canned")
        or _is_thin_article(packed.get("content_html") or "")
        or _is_short_backup(packed.get("content_html") or "")
        or _is_length_template(packed.get("content_html") or "")
    ):
        # Paid DeepSeek path: never soft-pass canned/template copy.
        if _deepseek_ready() or strict or draft.get("_canned"):
            raise RuntimeError("The writer is busy. Generate this post again.")
        print(f"[blog] soft-pass weak draft for {keyword} (strict=False)")
    # SEO-shape posts target ~400–650 words; do not judge them against the 800+ long-form floor.
    check_target = 400 if packed.get("_seo_shape") else target
    left = _problems(packed.get("content_html") or "", keyword, check_target)
    if left:
        print(f"[blog] remaining checks for {keyword}: {left}")
    city = _place_name(keyword) or (packed.get("city") or "")
    if brand != "fragranzy":
        from services.internal_linking_service import apply_internal_links_to_block
        packed = apply_internal_links_to_block(
            {**packed, "content_type": "blog"},
            city=city,
            state=str(packed.get("state") or ""),
        )
    if city and brand != "fragranzy":
        packed["city"] = city
    if brand == "fragranzy":
        try:
            from services.shopify_product_images import fragrance_shopify_hero

            hero = await fragrance_shopify_hero(product or keyword)
            if hero:
                packed["image_url"] = hero[0]
                packed["image_alt"] = hero[1]
                packed["content_html"] = _sanitize_fragranzy_html(
                    _swap_hero(packed.get("content_html") or "", hero[0], hero[1])
                )
        except Exception as exc:
            print(f"[blog] fragranzy product hero: {exc}")
        packed["content_html"] = _sanitize_fragranzy_html(packed.get("content_html") or "")
        packed["button_url"] = button_url
        packed["_brand"] = "fragranzy"
    focus_phrase, headline_phrase, extra_terms = _split_plus_keyword(source_keyword)
    if headline_phrase and brand != "fragranzy":
        packed["focus_keyword"] = focus_phrase
        packed["primary_keyword"] = focus_phrase
        packed["keyword"] = focus_phrase
        packed["title"] = headline_phrase
        packed["slug"] = _slug(headline_phrase)
        packed["seo_title"] = _seo_browser_title(focus_phrase)
        lead = _meta_lead(headline_phrase)
        meta = (
            f"ZeOrbit provides {lead}, creating patient-focused websites that build trust and generate appointment inquiries."
        )
        packed["meta_description"] = meta
        packed["content_html"] = re.sub(
            r"<p>[^<]*\+[^<]*</p>",
            "",
            packed.get("content_html") or "",
            flags=re.I,
        )
        model_terms = packed.get("related_keywords") or []
        cleaned_terms = []
        banned = {focus_phrase.lower(), headline_phrase.lower()}
        for item in list(model_terms) + extra_terms:
            text = re.sub(r"\s+", " ", str(item)).strip(" .-")
            if not text or "+" in text or text.lower() in banned:
                continue
            if text.lower() in {kept.lower() for kept in cleaned_terms}:
                continue
            cleaned_terms.append(text)
            if len(cleaned_terms) == 5:
                break
        if cleaned_terms:
            packed["related_keywords"] = cleaned_terms
        packed["content_html"] = re.sub(
            r"<p[^>]*>\s*The same work covers\b.*?</p>",
            "",
            packed.get("content_html") or "",
            flags=re.I | re.S,
        )
        safe_h1 = html.escape(headline_phrase)
        packed["content_html"] = re.sub(
            r"(<h1\b[^>]*>).*?(</h1>)",
            rf"\1{safe_h1}\2",
            packed.get("content_html") or "",
            count=1,
            flags=re.I | re.S,
        )
    packed["content_html"] = re.sub(
        r"<p[^>]*>\s*The same work covers\b.*?</p>",
        "",
        packed.get("content_html") or "",
        flags=re.I | re.S,
    )
    return packed

async def _save_draft(session: AsyncSession, packed: dict, owner_email: str = "") -> str:
    if (
        _is_thin_article(packed.get("content_html") or "")
        or _is_short_backup(packed.get("content_html") or "")
        or _is_length_template(packed.get("content_html") or "")
    ):
        raise RuntimeError("The writer returned a short draft. Generate this post again.")
    slug, existing, owner = await claim_slug(
        session, _slug(packed.get("slug") or ""), owner_email, reject_foreign=True,
    )
    payload = dict(packed)
    payload["slug"] = slug
    payload["content_type"] = "blog"
    payload["publish_status"] = "draft"
    payload["saved_at"] = datetime.now(timezone.utc).isoformat()
    payload["_generated_at"] = payload["saved_at"]
    brand = str(packed.get("_brand") or packed.get("brand") or "").strip().lower()
    if brand == "fragranzy":
        payload["_brand"] = "fragranzy"
        payload["content_html"] = _sanitize_fragranzy_html(payload.get("content_html") or "")
        payload["content"] = payload["content_html"]
    else:
        from services.internal_linking_service import apply_internal_links_to_block
        payload = apply_internal_links_to_block(
            payload,
            city=str(packed.get("city") or ""),
            state=str(packed.get("state") or ""),
        )
    industry = str(packed.get("detected_industry") or "Blog")
    if existing:
        existing.seo_block = payload
        existing.updated_at = datetime.now(timezone.utc)
        existing.business_type = industry or existing.business_type
        existing.owner_email = owner
    else:
        session.add(PageRecord(
            business_type=industry,
            base_location="",
            city=str(packed.get("city") or ""),
            state=str(packed.get("state") or ""),
            slug=slug,
            owner_email=owner,
            seo_block=payload,
        ))
    return slug

class BlogRepairRequest(BaseModel):
    slug: str = ""
    keyword: str = ""
    city: str = ""
    state: str = ""


def _repair_topic(keyword: str, city: str, state: str) -> str:
    topic = re.sub(r"\s+", " ", keyword or "").strip()
    city = re.sub(r"\s+", " ", city or "").strip()
    state = re.sub(r"\s+", " ", state or "").strip()
    if city and city.lower() not in topic.lower():
        topic = f"{topic} in {city}" + (f", {state}" if state else "")
    return topic


@router.post("/repair")
async def repair_nonsense(req: BlogRepairRequest, session: AsyncSession = Depends(get_session)):
    """Replace the old brief/phone/later-edit article with the service article."""
    topic = _repair_topic(req.keyword, req.city, req.state)
    if len(topic) < 2:
        raise HTTPException(status_code=422, detail="Enter a keyword.")
    packed = _pack(_safe_keyword_draft(topic), topic)
    packed["keyword"] = topic
    packed["city"] = req.city
    packed["state"] = req.state
    if req.slug:
        packed["slug"] = req.slug
        result = await session.execute(select(PageRecord).where(PageRecord.slug == req.slug))
        row = result.scalar_one_or_none()
        block = row.seo_block if row and isinstance(row.seo_block, dict) else None
        if block is not None and _is_length_template(block.get("content_html") or ""):
            from sqlalchemy.orm.attributes import flag_modified
            block = dict(block)
            block.update({
                "content_html": packed["content_html"],
                "title": packed.get("title") or block.get("title"),
                "seo_title": packed.get("seo_title") or block.get("seo_title"),
                "meta_description": packed.get("meta_description") or block.get("meta_description"),
                "keyword": topic,
            })
            row.seo_block = block
            flag_modified(row, "seo_block")
            await session.commit()
    return packed


@router.post("/generate")
async def generate_blog(
    req: BlogGenerateRequest,
    request: Request,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_optional_user),
):
    keyword = re.sub(r"\s+", " ", req.keyword).strip()
    if len(keyword) < 2:
        raise HTTPException(status_code=422, detail="Enter a keyword.")
    focus_phrase, headline_phrase, _extra = _split_plus_keyword(keyword)
    guess = _slug(headline_phrase) if headline_phrase else _slug(keyword)
    existing_row = (
        await session.execute(select(PageRecord).where(PageRecord.slug == guess))
    ).scalar_one_or_none()
    if existing_row is not None and isinstance(existing_row.seo_block, dict) and existing_row.seo_block.get("content_html"):
        saved = dict(existing_row.seo_block)
        saved["slug"] = existing_row.slug
        saved["city"] = existing_row.city or saved.get("city") or ""
        saved["state"] = existing_row.state or saved.get("state") or ""
        saved["existing"] = True
        return saved
    length = "long" if req.keyword_length.strip().lower() == "long" else "short"
    brand = await _resolve_batch_brand(request, session, user, req.brand.strip())
    brand = _brand_key(brand)
    btn_url = req.button_url.strip() or ("https://www.fragranzy.com" if brand == "fragranzy" else "")
    btn_label = req.button_label.strip() or ("Explore at Fragranzy" if brand == "fragranzy" else "")
    try:
        async with _WRITE_GATE:
            return await _generate(
                keyword,
                btn_label,
                btn_url,
                req.word_count,
                keyword_length=length,
                brand=brand,
            )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

@router.post("/generate-batch")
async def generate_blog_batch(
    req: BlogBatchRequest,
    request: Request,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_optional_user),
):
    from services.location_service import cities_in_county

    keyword = re.sub(r"\s+", " ", req.keyword).strip()
    picks = list(req.counties)
    if not picks and req.county and req.state:
        picks = [CountyPick(name=req.county, state=req.state)]
    if req.cities:
        from services.location_service import _STATE_CODE_TO_NAME
        places = []
        for item in req.cities:
            code = (item.state or "").strip().upper()
            state_name = item.state_name or ""
            if len(state_name) <= 2:
                state_name = _STATE_CODE_TO_NAME.get(code, state_name or code)
            places.append({
                "city": item.city,
                "state": code or state_name,
                "state_name": state_name,
                "county": item.county,
                "slug": (item.slug or "").strip().strip("/"),
            })
        picks = picks or [CountyPick(name=places[0]["county"] or "County", state=places[0]["state_name"] or places[0]["state"] or "US")]
    elif not picks:
        raise HTTPException(status_code=422, detail="Select at least one US county.")
    else:
        places = []
    if not places:
        seen = set()
        per_county = max(1, req.count // len(picks))
        for pick in picks:
            for place in cities_in_county(pick.state, pick.name, per_county):
                key = (place["city"].lower(), place["state"])
                if key in seen:
                    continue
                seen.add(key)
                places.append(place)
                if len(places) >= req.count:
                    break
            if len(places) >= req.count:
                break
    if not places:
        raise HTTPException(status_code=422, detail="No cities were found for those counties.")
    # The shared write gate allows two cities at a time across both logins.
    sem = asyncio.Semaphore(2)
    created = []
    failed = []
    used_slugs: set[str] = set()

    batch_brand = await _resolve_batch_brand(request, session, user, req.brand)
    btn_label = req.button_label.strip() or ("Explore at Fragranzy" if batch_brand == "fragranzy" else "")
    btn_url = req.button_url.strip() or ("https://www.fragranzy.com" if batch_brand == "fragranzy" else "")

    def _topic_for(place: dict, index: int = 0) -> str:
        base = re.sub(r"\s+", " ", keyword or "").strip().strip("?. ")
        base = re.sub(
            r"\b(?:in|near|around|across)\s+[A-Za-z][A-Za-z .'-]{1,60}$",
            "",
            base,
            flags=re.I,
        ).strip(" ,.-")
        if _is_fragranzy(batch_brand):
            return _strip_location_from_keyword(base) or base
        return f"{base} in {place['city']}, {place['state_name']}"

    def _city_slug(city: str, index: int = 0, angle: str = "", state_name: str = "") -> str:
        focus, headline, _extra = _split_plus_keyword(keyword)
        if headline and not _is_fragranzy(batch_brand):
            titled = re.sub(r"\s+", " ", headline).strip(" ,.")
            if city and city.lower() not in titled.lower():
                titled = f"{titled} in {city}" + (f", {state_name}" if state_name else "")
            slug = _slug(titled)
            if slug not in used_slugs:
                return slug
            extra = 2
            while f"{slug}-{extra}" in used_slugs:
                extra += 1
            return f"{slug}-{extra}"
        stem = _slug(_strip_location_from_keyword(focus or keyword)) or "post"
        if _is_fragranzy(batch_brand):
            slug = stem if index == 0 and not angle else f"{stem}-{_slug(angle)}".rstrip("-")
        else:
            city_part = _slug(city) or "city"
            slug = f"{city_part}-{stem}".strip("-")
        if slug not in used_slugs:
            return slug
        extra = 2
        while f"{slug}-{extra}" in used_slugs:
            extra += 1
        return f"{slug}-{extra}"

    async def write_place(place: dict, index: int, slug_hint: str = "") -> dict:
        topic = _topic_for(place, index)
        angle = ""
        if _is_fragranzy(batch_brand) and len(places) > 1:
            angle = _FRAGRANZY_ANGLES[index % len(_FRAGRANZY_ANGLES)]
        # Unique salt so each city in a multi-post batch gets a different trust H2.
        proof_salt = f"{slug_hint or place.get('city') or 'city'}-{index}"
        last_error = None
        for _attempt in range(2):
            try:
                async with sem:
                    async with _WRITE_GATE:
                        return await _generate(
                            topic,
                            button_label=btn_label,
                            button_url=btn_url,
                            word_count=req.word_count,
                            # DeepSeek paid path must stay strict so canned drafts never ship.
                            strict=_deepseek_ready(),
                            brand=batch_brand,
                            variation_hint=angle,
                            proof_salt=proof_salt,
                        )
            except Exception as exc:
                last_error = exc
                print(f"[blog] batch writer failed for {place.get('city')}: {exc}")
        raise last_error

    for index, place in enumerate(places):
        city = place["city"]
        angle = _FRAGRANZY_ANGLES[index % len(_FRAGRANZY_ANGLES)] if _is_fragranzy(batch_brand) and len(places) > 1 else ""
        slug = (place.get("slug") or "").strip() or _city_slug(city, index, angle, place.get("state_name") or "")
        existing_row = (
            await session.execute(select(PageRecord).where(PageRecord.slug == slug))
        ).scalar_one_or_none()
        if existing_row is not None:
            block = existing_row.seo_block if isinstance(existing_row.seo_block, dict) else {}
            created.append({
                "city": city,
                "state": place.get("state_name") or place.get("state") or existing_row.state or "",
                "county": place.get("county") or "",
                "slug": existing_row.slug,
                "title": block.get("title") or city,
                "seo_title": block.get("seo_title") or "",
                "meta_description": block.get("meta_description") or "",
                "content_html": block.get("content_html") or "",
                "word_count": block.get("word_count") or 0,
                "keyword": block.get("keyword") or keyword,
                "primary_keyword": block.get("primary_keyword") or "",
                "detected_industry": block.get("detected_industry") or "",
                "detected_audience": block.get("detected_audience") or "",
                "search_intent": block.get("search_intent") or "",
                "related_keywords": block.get("related_keywords") or block.get("secondary_keywords") or [],
                "focus_keyword": block.get("focus_keyword") or block.get("primary_keyword") or "",
                "image_url": block.get("image_url") or "",
                "image_alt": block.get("image_alt") or "",
                "public_url": block.get("public_url") or "",
                "publish_status": block.get("publish_status") or "",
                "_published_at": block.get("_published_at") or "",
                "existing": True,
            })
            used_slugs.add(existing_row.slug)
            continue
        try:
            packed = await write_place(place, index, slug_hint=slug)
        except Exception as exc:
            failed.append({"city": city, "error": "The writer is busy. Generate this city again."})
            print(f"[blog] skipped short draft for {city}: {exc}")
            continue
        used_slugs.add(slug)
        product = _strip_location_from_keyword(keyword)
        if _is_fragranzy(batch_brand):
            packed.update({
                "slug": slug,
                "keyword": product,
                "primary_keyword": product,
                "publish_status": "draft",
                "city": "",
                "state": "",
                "county": "",
                "state_name": "",
                "_brand": "fragranzy",
                "_publish_dest": "shopify",
            })
            packed["content_html"] = _sanitize_fragranzy_html(packed.get("content_html") or "")
        else:
            city_keyword = f"{keyword} in {city}, {place.get('state_name') or ''}".strip()
            packed.update({
                "city": city,
                "state": place["state"],
                "county": place.get("county") or "",
                "state_name": place.get("state_name") or "",
                "slug": slug,
                "keyword": city_keyword,
                "primary_keyword": f"{keyword} in {city}",
                "focus_keyword": city_keyword,
                "publish_status": "draft",
            })
            # Final pass: rotate trust heading with city-specific seed.
            packed["content_html"] = _rewrite_why_choose_title(
                packed.get("content_html") or "",
                f"{city_keyword}|{slug}|{index}",
            )
        saved = ""
        listed = False
        for attempt in range(6):
            try:
                async with _SAVE_GATE:
                    async with session.begin_nested():
                        saved = await _save_draft(session, packed, getattr(user, "email", "") or "")
                    await session.commit()
                break
            except SlugAlreadyUsed as exc:
                await session.rollback()
                existing_row = (
                    await session.execute(select(PageRecord).where(PageRecord.slug == exc.slug))
                ).scalar_one_or_none()
                existing_block = existing_row.seo_block if existing_row and isinstance(existing_row.seo_block, dict) else {}
                print(f"[blog] slug already used for {city}: {exc}")
                created.append({
                    "city": city,
                    "state": place.get("state_name") or place.get("state") or "",
                    "county": place.get("county") or "",
                    "slug": exc.slug,
                    "title": existing_block.get("title") or packed.get("title") or city,
                    "seo_title": existing_block.get("seo_title") or packed.get("seo_title") or "",
                    "meta_description": existing_block.get("meta_description") or packed.get("meta_description") or "",
                    "content_html": existing_block.get("content_html") or "",
                    "word_count": existing_block.get("word_count") or 0,
                    "keyword": existing_block.get("keyword") or packed.get("keyword") or keyword,
                    "primary_keyword": existing_block.get("primary_keyword") or packed.get("primary_keyword") or "",
                    "detected_industry": existing_block.get("detected_industry") or "",
                    "detected_audience": existing_block.get("detected_audience") or "",
                    "search_intent": existing_block.get("search_intent") or "",
                    "related_keywords": existing_block.get("related_keywords") or existing_block.get("secondary_keywords") or [],
                    "focus_keyword": existing_block.get("focus_keyword") or existing_block.get("primary_keyword") or "",
                    "image_url": existing_block.get("image_url") or "",
                    "image_alt": existing_block.get("image_alt") or "",
                    "public_url": existing_block.get("public_url") or "",
                    "publish_status": existing_block.get("publish_status") or "",
                    "_published_at": existing_block.get("_published_at") or "",
                    "existing": True,
                })
                saved = exc.slug
                listed = True
                break
            except Exception as exc:
                print(f"[blog] batch save failed for {city}: {exc}")
                await session.rollback()
                saved = ""
                if "locked" in str(exc).lower() and attempt < 5:
                    await asyncio.sleep(0.4 * (attempt + 1))
                    continue
                slug = _city_slug(f"{city}-{attempt + 2}")
                used_slugs.add(slug)
                packed["slug"] = slug
        if not saved:
            failed.append({"city": city, "error": "This city could not be saved."})
            continue
        if listed:
            continue
        created.append({
            "city": city,
            "state": place.get("state_name") or place.get("state") or "",
            "county": place.get("county") or "",
            "slug": saved,
            "title": packed["title"],
            "seo_title": packed["seo_title"],
            "meta_description": packed["meta_description"],
            "content_html": packed.get("content_html") or "",
            "word_count": packed.get("word_count") or 0,
            "keyword": packed["keyword"],
            "primary_keyword": packed["primary_keyword"],
            "detected_industry": packed.get("detected_industry") or "",
            "detected_audience": packed.get("detected_audience") or "",
            "search_intent": packed.get("search_intent") or "",
            "related_keywords": packed.get("related_keywords") or packed.get("secondary_keywords") or [],
            "focus_keyword": packed.get("focus_keyword") or packed.get("primary_keyword") or "",
            "image_url": packed.get("image_url") or "",
            "image_alt": packed.get("image_alt") or "",
            "_brand": packed.get("_brand") or "",
            "_publish_dest": packed.get("_publish_dest") or "",
        })
    await session.commit()
    return {
        "keyword": keyword,
        "state": places[0]["state_name"],
        "county": places[0]["county"],
        "requested": len(places),
        "created": created,
        "failed": failed,
    }

class BlogDraftRequest(BaseModel):
    keyword: str = ""
    slug: str
    title: str = ""
    seo_title: str = ""
    meta_description: str = ""
    content_html: str
    detected_industry: str = ""
    city: str = ""
    state: str = ""
    brand: str = ""
    publish_dest: str = ""

@router.post("/draft")
async def save_blog_draft(
    req: BlogDraftRequest,
    session: AsyncSession = Depends(get_session),
    user=Depends(get_optional_user),
):
    if (
        _is_thin_article(req.content_html or "")
        or _is_short_backup(req.content_html or "")
        or _is_length_template(req.content_html or "")
    ):
        raise HTTPException(status_code=422, detail="This draft is too short. Generate it again.")
    try:
        slug, existing, owner = await claim_slug(
            session, _slug(req.slug), getattr(user, "email", "") or "", reject_foreign=True, update_existing=True,
        )
    except SlugAlreadyUsed as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    block = dict(existing.seo_block or {}) if existing and isinstance(existing.seo_block, dict) else {}
    cleaned_html = _dedupe_repeated_opening(req.content_html or "")
    draft_brand = (req.brand or block.get("_brand") or "").strip().lower()
    publish_dest = (req.publish_dest or block.get("_publish_dest") or "").strip().lower()
    if draft_brand == "fragranzy" or publish_dest == "shopify":
        cleaned_html = _sanitize_fragranzy_html(cleaned_html)
    block.update({
        "keyword": req.keyword or block.get("keyword") or req.title,
        "slug": slug,
        "title": req.title or block.get("title") or req.seo_title,
        "seo_title": req.seo_title or block.get("seo_title") or "",
        "meta_description": req.meta_description or block.get("meta_description") or "",
        "content_html": cleaned_html,
        "content": cleaned_html,
        "detected_industry": req.detected_industry or block.get("detected_industry") or "",
        "city": req.city or block.get("city") or "",
        "state": req.state or block.get("state") or "",
        "content_type": "blog",
        "publish_status": block.get("publish_status") or "draft",
        "saved_at": datetime.now(timezone.utc).isoformat(),
        "_generated_at": datetime.now(timezone.utc).isoformat(),
    })
    if (req.brand or "").strip():
        block["_brand"] = req.brand.strip().lower()
    if (req.publish_dest or "").strip():
        block["_publish_dest"] = req.publish_dest.strip().lower()
    if draft_brand != "fragranzy" and publish_dest != "shopify":
        from services.internal_linking_service import apply_internal_links_to_block
        block = apply_internal_links_to_block(
            block,
            city=req.city or block.get("city") or "",
            state=req.state or block.get("state") or "",
        )
    elif draft_brand == "fragranzy" or publish_dest == "shopify":
        block["content_html"] = _sanitize_fragranzy_html(block.get("content_html") or "")
        block["content"] = block["content_html"]
    industry = req.detected_industry or block.get("detected_industry") or "Blog"
    if existing:
        existing.seo_block = block
        existing.updated_at = datetime.now(timezone.utc)
        existing.business_type = industry or existing.business_type
        existing.owner_email = owner
        if req.city:
            existing.city = req.city
        if req.state:
            existing.state = req.state
    else:
        session.add(PageRecord(
            business_type=industry,
            base_location="",
            city=req.city,
            state=req.state,
            slug=slug,
            owner_email=owner,
            seo_block=block,
        ))
    await session.commit()
    return {"slug": slug, "saved": True}
