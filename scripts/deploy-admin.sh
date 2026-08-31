#!/usr/bin/env bash
# Deploy operátorské web admin mapy na Cloudflare Pages (projekt agora-web).
# Použití:  scripts/deploy-admin.sh [dev|prod]   (default: prod)
#   prod → PROD Supabase, branch "admin"     → admin.agora-web-7ue.pages.dev
#   dev  → DEV Supabase,  branch "admin-dev" → admin-dev.agora-web-7ue.pages.dev
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="${1:-prod}"
[ "$TARGET" = "prod" ] || [ "$TARGET" = "dev" ] || { echo "cíl musí být dev|prod"; exit 1; }
if [ "$TARGET" = "prod" ]; then
  URL="$(grep -E '^SUPABASE_PROD_URL=' .env | cut -d= -f2-)"
  ANON="$(grep -E '^SUPABASE_PROD_ANON_KEY=' .env | cut -d= -f2-)"
  PROJECT="agora-admin-prod"
else
  URL="$(grep -E '^SUPABASE_DEV_URL=' .env | cut -d= -f2-)"
  ANON="$(grep -E '^SUPABASE_DEV_ANON_KEY=' .env | cut -d= -f2-)"
  PROJECT="agora-admin-dev"
fi
printf "window.AGORA_CONFIG={url:'%s',anon:'%s'};\n" "$URL" "$ANON" > admin/config.js
export CLOUDFLARE_API_TOKEN="$(grep -E '^CLOUDFLARE_TOKEN=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
export CLOUDFLARE_ACCOUNT_ID="$(grep -E '^CLOUDFLARE_ACCOUNT_ID=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
npx --yes wrangler@latest pages deploy admin --project-name="$PROJECT" --branch=main --commit-dirty=true
