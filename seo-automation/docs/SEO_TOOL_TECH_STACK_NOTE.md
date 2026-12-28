# ZeOrbit SEO Tool — Tech Stack Note

**Product:** ZeOrbit SEO Tool (local SEO page & blog generator)  
**Repo:** https://github.com/sahanakumaridev-droid/seo-tool  

---

## Stack at a glance

| Layer | Technology |
| --- | --- |
| Frontend | **React 19**, **Vite**, **React Router**, **Tailwind CSS**, **TanStack Query**, **Zustand**, **Axios**, **Recharts**, **Zod** |
| Backend | **Python**, **FastAPI**, **Uvicorn**, **Pydantic**, **SQLAlchemy (async)** |
| Database | **SQLite** (async via aiosqlite); Postgres-ready via **asyncpg** |
| Auth | **JWT** (python-jose), **bcrypt** (passlib) |
| AI writing | Multi-provider LLM layer — **Groq**, **Google Gemini**, **OpenAI** (`gpt-4o-mini`) |
| Images | Stock / image APIs (e.g. **Pexels**) + generation hooks |
| Publish | **WordPress** REST, **Shopify** blog, ZeOrbit public pages |
| Hosting | **Linux VPS**, **Nginx**, systemd (`uvicorn`) |
| Tooling | **ESLint**, **TypeScript**, **Pytest**, **Ruff** / **Black** |

---

## Short note (for ads / handoff)

ZeOrbit SEO Tool is a full-stack web app: **React + Vite** on the front, **FastAPI (Python)** on the back, with **SQLite** storage and **Nginx** on a VPS. Content is generated through a multi-provider AI layer (**Groq / Gemini / OpenAI**), then published to **WordPress**, **Shopify**, or ZeOrbit pages. The UI uses **Tailwind**, **TanStack Query**, and **Zustand** for fast, filterable local-SEO workflows (single + bulk city posts, preview, regenerate, stats).

---

## One-liner

**React + Vite · FastAPI · SQLite · multi-LLM (Groq / Gemini / OpenAI) · WordPress & Shopify publish · Nginx VPS**
