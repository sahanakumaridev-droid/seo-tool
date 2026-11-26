# Blog internal linking

Every blog post (markdown **or** HTML) should include:

1. **Website design** → `https://zeorbit.com/website-designing#business`
2. **Mobile app development** → `https://zeorbit.com/mobile-apps`
3. **SEO / PPC** → `https://zeorbit.com/seo-ppc`
4. **Areas we serve** → `https://zeorbit.com/areas/{slug}` when the topic or metadata names a location

## Where it runs

| Path | Module |
|------|--------|
| Campaign / location blog generation (markdown) | `content_service.py` → `insert_internal_links` |
| Keyword HTML blog tool | `routes/blog.py` → `apply_internal_links_to_block` |
| Publish to web | `routes/pages.py` → `publish_to_web` |
| Backfill existing DB rows | `scripts/backfill_internal_links.py` |

Core logic: `services/internal_linking_service.py`

## Backfill on server

```bash
cd /opt/seo-tool/backend
python scripts/backfill_internal_links.py --dry-run
python scripts/backfill_internal_links.py --force
sudo systemctl restart seo-tool
```

Links are placed on natural keyword anchors when possible; otherwise a short trailing link is appended (never stuffed into headings).