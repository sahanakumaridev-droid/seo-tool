#!/usr/bin/env bash
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${HG_DEMO_DEST:-$HOME/Desktop/HG SEO Tool}"
PATCH="$SRC/scripts/hg-demo-patches"
echo "Copying seo-automation → $DEST"
mkdir -p "$DEST/seo-automation"
rsync -a --delete \
  --exclude 'node_modules' --exclude 'venv' --exclude '.venv' \
  --exclude '__pycache__' --exclude '*.pyc' --exclude '.env' \
  --exclude 'dist' --exclude 'seo_automation.db' --exclude '*.db' \
  --exclude 'workspace_shopify_secrets.json' --exclude '.git' \
  "$SRC/seo-automation/" "$DEST/seo-automation/"
cp -R "$PATCH/"* "$DEST/" 2>/dev/null || true
cp "$PATCH/vercel.json" "$DEST/"
rsync -a "$PATCH/frontend-overlay/" "$DEST/seo-automation/frontend/"
mkdir -p "$DEST/scripts"
cp "$PATCH/start-demo.sh" "$DEST/scripts/"
chmod +x "$DEST/scripts/start-demo.sh" "$SRC/scripts/create-hg-demo-copy.sh"
cp "$PATCH/seo-automation-backend.env.demo.example" "$DEST/seo-automation/backend/.env.demo.example"
cp "$SRC/README-HG-DEMO.md" "$DEST/README.md"
[[ -f "$PATCH/render.yaml" ]] && cp "$PATCH/render.yaml" "$DEST/render.yaml"
MAIN="${HG_DEMO_MAIN:-$HOME/Desktop/SEO_Tool}"
if [[ -d "$MAIN/seo-automation/frontend/node_modules" ]]; then
  ln -sf "$MAIN/seo-automation/frontend/node_modules" "$DEST/seo-automation/frontend/node_modules"
fi
if [[ -d "$MAIN/seo-automation/backend/venv" ]]; then
  ln -sf "$MAIN/seo-automation/backend/venv" "$DEST/seo-automation/backend/venv"
fi
cp "$DEST/seo-automation/frontend/.env.demo" "$DEST/seo-automation/frontend/.env.local" 2>/dev/null || true
echo "Done. cd \"$DEST\" && ./scripts/start-demo.sh"