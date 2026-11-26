#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_PORT="${HG_BACKEND_PORT:-8010}"
FRONTEND_PORT="${HG_FRONTEND_PORT:-5174}"
API_BASE="http://127.0.0.1:${BACKEND_PORT}/api"
cd "$ROOT/seo-automation/backend"
if [[ ! -d venv ]]; then python3 -m venv venv; fi
# shellcheck disable=SC1091
source venv/bin/activate
pip install -q -r requirements.txt
[[ -f .env ]] || cp .env.demo.example .env 2>/dev/null || true
export DATABASE_URL="${DATABASE_URL:-sqlite+aiosqlite:///./hg_demo.db}"
export FRONTEND_URL="http://127.0.0.1:${FRONTEND_PORT}"
uvicorn main:app --host 127.0.0.1 --port "$BACKEND_PORT" &
trap 'kill $! 2>/dev/null || true' EXIT
cd "$ROOT/seo-automation/frontend"
[[ -d node_modules ]] || npm ci
export VITE_APP_BRAND=hg
export VITE_API_URL="$API_BASE"
echo "HG demo → http://127.0.0.1:${FRONTEND_PORT} (API :${BACKEND_PORT})"
npm run dev -- --host 127.0.0.1 --port "$FRONTEND_PORT"