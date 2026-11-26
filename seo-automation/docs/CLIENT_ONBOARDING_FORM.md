# Client onboarding — SEO tool (Shopify + Google Business)

Send this to the client before connect. **Mandatory** fields must be filled or access granted before we generate or publish.

---

## Mandatory (required to start)

| # | Field | Client answer |
|---|--------|----------------|
| 1 | **Business name** (legal / listing name) | |
| 2 | **Website** (public URL) | |
| 3 | **Shopify store URL** — must be `______.myshopify.com` | |
| 4 | **Shopify collaborator invite sent to ZeOrbit?** (Y/N) | |
| 5 | **Google Business Profile — manager access granted to ZeOrbit?** (Y/N) | |
| 6 | **Primary city** (main market for local SEO) | |
| 7 | **Main product or service category** (one line, e.g. “niche fragrance ecommerce”) | |
| 8 | **At least 5 target keywords** (comma-separated; 10 preferred) | |

**Access rules (mandatory, not optional):**
- Shopify: we need collaborator access **and** a custom app token (`read_content` + `write_content`) *or* the client creates the app and sends `shpat_…`.
- GBP: business **owner or manager** must approve our Google connection (OAuth once) — no password sharing.

---

## Optional (helps quality, not blocking)

| Field | Client answer |
|--------|----------------|
| Notes (legal / brand — claims we must not make) | |
| Competitor websites (2–3) | |
| Tone (professional, friendly, luxury, etc.) | |
| Blog topics to avoid | |
| Preferred Shopify blog name (if multiple blogs) | |

---

## What ZeOrbit fills internally (not asked on this form)

| Item | Where it goes |
|------|----------------|
| Shopify Admin API token (`shpat_…`) | SEO tool → **Shopify blog** |
| GBP Account ID + Location ID + refresh token | SEO tool → **Google Business** |
| Google OAuth client (our Cloud project) | Server `.env` (one-time) |

---

## Client sign-off

```
Business name: ___________________________
Authorized contact: _____________________
Email: __________________________________
Date: ___________________________________
Signature / “Approved”: _________________
```

---

## Quick email to client (copy/paste)

**Subject:** ZeOrbit SEO setup — 8 required items

Hi [Name],

To run blog and Google Business posts from our SEO system (you won’t need to post manually), please reply with:

1. Business name  
2. Website URL  
3. Shopify URL: `yourstore.myshopify.com`  
4. Shopify collaborator invite to [your email] — Yes/No  
5. Google Business Profile manager access for [your email] — Yes/No  
6. Primary city  
7. Main products/services (one line)  
8. At least 5 keywords you want to rank for  

Optional: brand/legal notes, competitors, tone.

Once collaborator/GBP access is in place, we’ll connect the store and confirm with a test post.

Thanks,  
ZeOrbit