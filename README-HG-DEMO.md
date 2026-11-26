# HG SEO Tool demo fork

Separate **HG-branded** copy for demos. Does **not** change production VPS or the main tool when you use isolated ports / env.

## 1. Create the Desktop copy

```bash
chmod +x scripts/create-hg-demo-copy.sh
./scripts/create-hg-demo-copy.sh
```

Output: `~/Desktop/HG SEO Tool/`

## 2. Local demo (ports 5174 + 8010 — not 5173/8001)

```bash
cd ~/Desktop/HG\ SEO\ Tool
chmod +x scripts/start-demo.sh
./scripts/start-demo.sh
```

Optional: copy API keys into `seo-automation/backend/.env` (use **hg_demo.db**, not production DB).

## 3. Vercel (frontend)

- New Vercel project from `HG SEO Tool` folder (contains `vercel.json`).
- Set `VITE_API_URL` to a **new** Render/Railway backend URL (never the live VPS).
- `VITE_APP_BRAND=hg` is set in `vercel.json`.

## 4. Render (backend)

- Root: `seo-automation/backend`
- Start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- `FRONTEND_URL` = your Vercel URL
- Fresh `DATABASE_URL`

## Branding

Patches live in `scripts/hg-demo-patches/frontend-overlay/` (HG logo, `brand.js`, UI labels).