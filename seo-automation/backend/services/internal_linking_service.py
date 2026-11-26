"""
internal_linking_service.py

Guarantees every ZeOrbit article has:
  1. A link to the relevant service page (website-designing, mobile-apps, or seo-ppc)
  2. A link to the other two service pages
  3. A location link to /areas/{slug} when the article has a city/state
  4. Optional extra links from the site page inventory

Links are injected as markdown so they work in both the markdown renderer
(SeoArticlePage.jsx) and the InternalLinkBar component.
"""

import re
from typing import List, Optional, Set
from models.schemas import SitePage

# ── ZeOrbit canonical service URLs ───────────────────────────────────────────

SERVICE_PAGES = [
    {
        "url": "https://zeorbit.com/website-designing#business",
        "label": "Website Design",
        "keywords": [
            "website design", "web design", "website development", "web development",
            "wordpress", "shopify", "ecommerce website", "landing page", "web designer",
            "website redesign", "custom website", "site design",
        ],
        "topic": "web",
    },
    {
        "url": "https://zeorbit.com/mobile-apps",
        "label": "Mobile App Development",
        "keywords": [
            "mobile app", "ios app", "android app", "flutter", "react native",
            "app development", "smartphone app", "cross-platform app", "app developer",
            "mobile application",
        ],
        "topic": "mobile",
    },
    {
        "url": "https://zeorbit.com/seo-ppc",
        "label": "SEO Services",
        "keywords": [
            "seo", "search engine optimization", "google ads", "ppc", "paid search",
            "digital marketing", "local seo", "search marketing", "online marketing",
            "search ranking", "google ranking",
        ],
        "topic": "seo",
    },
]

# ── City → /areas/ slug map ───────────────────────────────────────────────────

CITY_AREA_MAP = {
    # ── San Diego city + all neighborhoods ──────────────────────────────────
    "san diego": "san-diego",
    "carlsbad": "carlsbad",
    "chula vista": "chula-vista",
    "oceanside": "oceanside",
    "escondido": "escondido",
    "la jolla": "la-jolla",
    "el cajon": "el-cajon",
    "santee": "san-diego",
    "la mesa": "san-diego",
    "poway": "san-diego",
    "encinitas": "encinitas",
    "vista": "san-diego",
    "san marcos": "san-diego",
    "national city": "san-diego",
    "spring valley": "san-diego",
    "lakeside": "san-diego",
    "lemon grove": "san-diego",
    "coronado": "san-diego",
    "imperial beach": "san-diego",
    "solana beach": "san-diego",
    "del mar": "san-diego",
    "rancho santa fe": "san-diego",
    "bonita": "san-diego",
    "bonsall": "san-diego",
    "san ysidro": "san-diego",
    "otay": "san-diego",
    "linda vista": "san-diego",
    # SD neighbourhoods
    "hillcrest": "san-diego",
    "north park": "san-diego",
    "downtown": "san-diego",
    "core": "san-diego",
    "cortez hill": "san-diego",
    "east village": "san-diego",
    "gaslamp quarter": "san-diego",
    "little italy": "san-diego",
    "mission hills": "san-diego",
    "normal heights": "san-diego",
    "south park": "san-diego",
    "university heights": "san-diego",
    "uptown": "san-diego",
    "park west": "san-diego",
    "middletown": "san-diego",
    "marina": "san-diego",
    "barrio logan": "san-diego",
    "bay ho": "san-diego",
    "bay park": "san-diego",
    "bay terraces": "san-diego",
    "balboa park": "san-diego",
    "allied gardens": "san-diego",
    "alpine": "san-diego",
    "aviara": "san-diego",
    "banker's hill": "san-diego",
    "bankers hill": "san-diego",
    "4s ranch": "san-diego",
    "palomar mountain": "san-diego",
    "lincoln acres": "san-diego",
    "columbia": "san-diego",
    # ── El Cajon ─────────────────────────────────────────────────────────────
    "el cajon": "el-cajon",
    # ── Los Angeles city + neighbourhoods ────────────────────────────────────
    "los angeles": "los-angeles",
    "la": "los-angeles",
    "long beach": "long-beach",
    "pasadena": "pasadena",
    "burbank": "los-angeles",
    "glendale": "los-angeles",
    "santa monica": "santa-monica",
    "torrance": "los-angeles",
    "compton": "los-angeles",
    "pomona": "los-angeles",
    "inglewood": "los-angeles",
    "maywood": "los-angeles",
    "bell": "los-angeles",
    "downey": "los-angeles",
    "lynwood": "los-angeles",
    "montebello": "los-angeles",
    "north hollywood": "los-angeles",
    "alhambra": "los-angeles",
    "bell gardens": "los-angeles",
    "bell gardens heights": "los-angeles",
    "south gate": "los-angeles",
    "studio city": "los-angeles",
    "rosemead": "los-angeles",
    "san gabriel": "los-angeles",
    "huntington park": "los-angeles",
    "verdugo city heights": "los-angeles",
    # ── Orange County ────────────────────────────────────────────────────────
    "orange county": "orange-county",
    "anaheim": "anaheim",
    "irvine": "irvine",
    "santa ana": "orange-county",
    "huntington beach": "orange-county",
    "garden grove": "orange-county",
    "fullerton": "orange-county",
    "costa mesa": "orange-county",
    "mission viejo": "orange-county",
    "newport beach": "orange-county",
    # ── Bay Area / California catch-all ──────────────────────────────────────
    "san francisco": "san-francisco",
    "sf": "san-francisco",
    "oakland": "oakland",
    "san jose": "san-jose",
    "berkeley": "berkeley",
    "palo alto": "palo-alto",
    "downtown san francisco": "san-francisco",
    "south san francisco": "san-francisco",
    "daly city": "san-francisco",
    "brisbane": "san-francisco",
    "el cerrito": "berkeley",
    "emeryville": "oakland",
    "belvedere tiburon": "san-francisco",
    "albany": "berkeley",
    "alameda": "oakland",
    "fremont": "san-jose",
    "sunnyvale": "san-jose",
    "mountain view": "palo-alto",
    "menlo park": "palo-alto",
    "redwood city": "palo-alto",
    "cupertino": "san-jose",
    "santa clara": "san-jose",
    # ── State-level ──────────────────────────────────────────────────────────
    "california": "california",
    "texas": "texas",
    "austin": "texas",
    "florida": "florida",
    "new york": "new-york",
    "arizona": "arizona",
}

AREA_LABELS = {
    "san-diego": "San Diego",
    "el-cajon": "El Cajon",
    "carlsbad": "Carlsbad",
    "chula-vista": "Chula Vista",
    "oceanside": "Oceanside",
    "la-jolla": "La Jolla",
    "encinitas": "Encinitas",
    "escondido": "Escondido",
    "los-angeles": "Los Angeles",
    "orange-county": "Orange County",
    "santa-monica": "Santa Monica",
    "long-beach": "Long Beach",
    "pasadena": "Pasadena",
    "anaheim": "Anaheim",
    "irvine": "Irvine",
    "san-francisco": "San Francisco",
    "oakland": "Oakland",
    "san-jose": "San Jose",
    "berkeley": "Berkeley",
    "palo-alto": "Palo Alto",
    "california": "California",
    "texas": "Texas",
    "florida": "Florida",
    "new-york": "New York",
    "arizona": "Arizona",
    "nationwide": "Nationwide",
}

# ── Helpers ───────────────────────────────────────────────────────────────────

def _detect_topic(text: str) -> str:
    """Detect which service an article is about from its text."""
    t = text.lower()
    if re.search(r"mobile app|ios app|android app|flutter|react native|smartphone app", t):
        return "mobile"
    if re.search(r"\bseo\b|search engine optim|google ads|\bppc\b|paid search|digital marketing|local seo", t):
        return "seo"
    return "web"


def _detect_area_slug(city: str, state: str, text: str = "") -> Optional[str]:
    """Return /areas/ slug from city/state fields or article text scan."""
    city_l = (city or "").lower().strip()
    if city_l and city_l in CITY_AREA_MAP:
        return CITY_AREA_MAP[city_l]
    state_l = (state or "").lower().strip()
    state_map = {"ca": "california", "tx": "texas", "fl": "florida", "ny": "new-york", "az": "arizona"}
    if state_l in state_map:
        slug = state_map[state_l]
        # Only use state slug when no city — city is more specific
        if not city_l:
            return slug
    # Longest names first so "san diego" wins over "san"
    t = (text or "").lower()
    for name in sorted(CITY_AREA_MAP.keys(), key=len, reverse=True):
        if len(name) < 3:
            continue
        slug = CITY_AREA_MAP[name]
        if re.search(rf"(?<![a-z]){re.escape(name)}(?![a-z])", t):
            return slug
    return None


def _already_has_link(text: str, url_fragment: str) -> bool:
    """Check whether the text already contains a link to this URL."""
    return url_fragment.lower() in text.lower()


def _find_best_anchor(text: str, keywords: List[str], used_spans: Set) -> Optional[re.Match]:
    """Find the first occurrence of any keyword not already linked or in a used span."""
    for kw in keywords:
        if len(kw) < 3:
            continue
        pattern = re.compile(
            r"(?<![a-zA-Z\[`])(" + re.escape(kw) + r")(?![a-zA-Z\]`])",
            re.IGNORECASE,
        )
        for m in pattern.finditer(text):
            start, end = m.start(), m.end()
            # Skip if already inside a markdown link [text](url)
            before = text[:start]
            after = text[end:]
            open_bracket = before.rfind("[")
            close_bracket = before.rfind("]")
            if open_bracket > close_bracket:
                continue
            # Skip if inside a code span
            backtick_count = before.count("`") - before.count("``") * 2
            if backtick_count % 2 != 0:
                continue
            # Skip if span overlaps already used spans
            overlap = any(s < end and e > start for s, e in used_spans)
            if overlap:
                continue
            return m
    return None


def _inject_md_link(text: str, m: re.Match, url: str, used_spans: Set) -> str:
    """Replace matched text with a markdown link, adjust used_spans."""
    anchor = m.group(1)
    replacement = f"[{anchor}]({url})"
    before = text[:m.start()]
    after = text[m.end():]
    new_text = before + replacement + after
    # Adjust spans: shift everything after insertion point
    shift = len(replacement) - len(anchor)
    new_used = set()
    for s, e in used_spans:
        if s >= m.end():
            new_used.add((s + shift, e + shift))
        elif e <= m.start():
            new_used.add((s, e))
        # overlapping spans stay as-is (shouldn't happen)
    new_used.add((m.start(), m.start() + len(replacement)))
    return new_text, new_used


def _append_link_block(text: str, url: str, label: str) -> str:
    """Append a link at the end of the content when no anchor phrase was found."""
    link_md = f"[{label}]({url})"
    # Don't duplicate
    if url in text:
        return text
    return text.rstrip() + f"\n\n{link_md}"


def _append_html_link_block(html: str, url: str, label: str) -> str:
    if url in (html or ""):
        return html or ""
    para = f'<p><a href="{url}">{label}</a></p>'
    return (html or "").rstrip() + para


def _strip_orphan_service_link_paragraphs(html: str) -> str:
    """Remove footer-only service links (legacy forced cross-sell paragraphs)."""
    if not (html or "").strip():
        return html or ""
    for label, path in (
        ("Mobile App Development", "/mobile-apps"),
        ("SEO Services", "/seo-ppc"),
        ("Website Design", "/website-designing"),
    ):
        html = re.sub(
            rf'<p>\s*<a\s+href="https://zeorbit\.com{re.escape(path)}[^"]*"[^>]*>\s*{re.escape(label)}\s*</a>\s*</p>',
            "",
            html,
            flags=re.I,
        )
    return html


def _inject_html_link(text: str, m: re.Match, url: str, used_spans: Set) -> tuple[str, Set]:
    anchor = m.group(1)
    replacement = f'<a href="{url}">{anchor}</a>'
    before = text[:m.start()]
    after = text[m.end():]
    new_text = before + replacement + after
    shift = len(replacement) - len(anchor)
    new_used: Set = set()
    for s, e in used_spans:
        if s >= m.end():
            new_used.add((s + shift, e + shift))
        elif e <= m.start():
            new_used.add((s, e))
    new_used.add((m.start(), m.start() + len(replacement)))
    return new_text, new_used


def _html_plain_text(html: str) -> str:
    return re.sub(r"<[^>]+>", " ", html or "")


def _iter_html_text_indices(parts: list) -> list:
    """Indices of text nodes that are not inside an existing anchor."""
    indices: list = []
    in_anchor = False
    for index, part in enumerate(parts):
        if not part or part.startswith("<"):
            low = (part or "").lower()
            if low.startswith("<a") and not low.startswith("</a"):
                in_anchor = True
            elif low.startswith("</a"):
                in_anchor = False
            continue
        if not in_anchor and part.strip():
            indices.append(index)
    return indices


def _html_try_link(parts: list, keywords: list, url: str) -> bool:
    for index in _iter_html_text_indices(parts):
        segment = parts[index]
        m = _find_best_anchor(segment, keywords, set())
        if m:
            parts[index], _ = _inject_html_link(segment, m, url, set())
            return True
    return False


# ── Main public function ──────────────────────────────────────────────────────

def insert_internal_links(
    body: str,
    page_inventory: Optional[List[SitePage]] = None,
    max_links: int = 6,
    preferred_urls: Optional[List[str]] = None,
    city: str = "",
    state: str = "",
) -> str:
    """
    Inject internal links into article body content.

    Guarantees:
    - 1 link to the primary service page (detected from topic; appended only if no anchor)
    - Inline links to other ZeOrbit services only when matching phrases appear (no footer dump)
    - 1 location link to /areas/{slug} when city/state is known (append only if no anchor)
    """
    if not body:
        return body

    text = body
    used_spans: Set = set()
    links_added = 0

    # ── 1. Detect topic + location ────────────────────────────────────────────
    sample = text[:8000]
    topic = _detect_topic(sample)
    area_slug = _detect_area_slug(city, state, text[:8000])

    # Sort service pages: primary first, then others
    primary = next(p for p in SERVICE_PAGES if p["topic"] == topic)
    others = [p for p in SERVICE_PAGES if p["topic"] != topic]

    # ── 2. Inject primary service link ───────────────────────────────────────
    if not _already_has_link(text, primary["url"].split("#")[0].replace("https://zeorbit.com", "")):
        m = _find_best_anchor(text, primary["keywords"], used_spans)
        if m:
            text, used_spans = _inject_md_link(text, m, primary["url"], used_spans)
            links_added += 1
        else:
            text = _append_link_block(text, primary["url"], primary["label"])
            links_added += 1

    # ── 3. Other service pages: inline only when the copy already mentions them ─
    for svc in others:
        if links_added >= max_links:
            break
        url_frag = svc["url"].split("#")[0].replace("https://zeorbit.com", "")
        if _already_has_link(text, url_frag):
            continue
        m = _find_best_anchor(text, svc["keywords"], used_spans)
        if m:
            text, used_spans = _inject_md_link(text, m, svc["url"], used_spans)
            links_added += 1

    # ── 4. Inject location link ───────────────────────────────────────────────
    if area_slug and links_added < max_links:
        area_url = f"https://zeorbit.com/areas/{area_slug}"
        area_label = AREA_LABELS.get(area_slug, area_slug.replace("-", " ").title())
        if not _already_has_link(text, f"/areas/{area_slug}"):
            # Look for city name mentions as anchor
            city_name = (city or area_label).strip()
            city_keywords = [city_name, area_label, f"{city_name} businesses", f"{city_name} services"]
            m = _find_best_anchor(text, city_keywords, used_spans)
            if m:
                text, used_spans = _inject_md_link(text, m, area_url, used_spans)
                links_added += 1
            else:
                text = _append_link_block(text, area_url, f"{area_label} Web Services")
                links_added += 1

    # ── 5. Fill remaining slots from page_inventory (existing behaviour) ──────
    if page_inventory and links_added < max_links:
        used_urls = {svc["url"] for svc in SERVICE_PAGES}
        if area_slug:
            used_urls.add(f"https://zeorbit.com/areas/{area_slug}")

        def anchor_for(page: SitePage) -> str:
            if page.title and 2 <= len(page.title) <= 60:
                return page.title.strip()
            slug = re.sub(r"[-_/]+", " ", page.url.rstrip("/").split("/")[-1]).strip()
            return slug.title() if slug else "learn more"

        for page in page_inventory:
            if links_added >= max_links:
                break
            if page.url in used_urls or _already_has_link(text, page.url):
                continue
            kw = anchor_for(page)
            m = _find_best_anchor(text, [kw], used_spans)
            if m:
                text, used_spans = _inject_md_link(text, m, page.url, used_spans)
                used_urls.add(page.url)
                links_added += 1

    return text


def insert_internal_links_html(
    html: str,
    max_links: int = 6,
    city: str = "",
    state: str = "",
) -> str:
    """Inject service + area links into HTML blog bodies (content_html pipeline)."""
    if not (html or "").strip():
        return html or ""

    plain = _html_plain_text(html)
    topic = _detect_topic(plain[:8000])
    area_slug = _detect_area_slug(city, state, plain[:8000])
    parts = re.split(r"(<[^>]+>)", html)
    text = "".join(parts)
    links_added = 0

    primary = next(p for p in SERVICE_PAGES if p["topic"] == topic)
    others = [p for p in SERVICE_PAGES if p["topic"] != topic]

    url_frag = primary["url"].split("#")[0].replace("https://zeorbit.com", "")
    if not _already_has_link(text, url_frag):
        if _html_try_link(parts, primary["keywords"], primary["url"]):
            links_added += 1
        else:
            text = _append_html_link_block("".join(parts), primary["url"], primary["label"])
            parts = re.split(r"(<[^>]+>)", text)
            links_added += 1

    for svc in others:
        if links_added >= max_links:
            break
        url_frag = svc["url"].split("#")[0].replace("https://zeorbit.com", "")
        blob = "".join(parts)
        if _already_has_link(blob, url_frag):
            continue
        if _html_try_link(parts, svc["keywords"], svc["url"]):
            links_added += 1

    if area_slug and links_added < max_links:
        area_url = f"https://zeorbit.com/areas/{area_slug}"
        area_label = AREA_LABELS.get(area_slug, area_slug.replace("-", " ").title())
        blob = "".join(parts)
        if not _already_has_link(blob, f"/areas/{area_slug}"):
            city_name = (city or area_label).strip()
            city_keywords = [city_name, area_label, f"{city_name} businesses", f"{city_name} services"]
            if _html_try_link(parts, city_keywords, area_url):
                links_added += 1
            else:
                blob = _append_html_link_block("".join(parts), area_url, f"{area_label} Web Services")
                parts = re.split(r"(<[^>]+>)", blob)
                links_added += 1

    return "".join(parts)


def apply_internal_links_to_block(block: dict, city: str = "", state: str = "") -> dict:
    """Ensure guaranteed links on a blog seo_block dict (markdown and/or HTML)."""
    if not isinstance(block, dict):
        return block
    brand = str(block.get("_brand") or block.get("brand") or "").strip().lower()
    publish_dest = str(block.get("_publish_dest") or block.get("publish_dest") or "").strip().lower()
    if brand == "fragranzy" or publish_dest == "shopify":
        return block
    kind = (block.get("content_type") or "service").lower()
    if kind not in ("blog", "post"):
        return block
    city = (city or block.get("city") or "").strip()
    state = (state or block.get("state") or "").strip()
    content = block.get("content") or ""
    content_html = block.get("content_html") or ""
    uses_html = bool(content_html) or ("<p" in content.lower() and "[" not in content[:500])

    if uses_html:
        src = content_html or content
        updated = insert_internal_links_html(src, city=city, state=state)
        updated = _strip_orphan_service_link_paragraphs(updated)
        block["content_html"] = updated
        block["content"] = updated
    elif content.strip():
        block["content"] = insert_internal_links(content, [], max_links=6, city=city, state=state)
    return block
