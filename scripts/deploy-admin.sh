#!/usr/bin/env bash
# Deploy operátorské web admin mapy na Cloudflare Pages (branch "admin" projektu agora-web).
# Míří na PROD Supabase (operátor pracuje s ostrými daty).
set -euo pipefail
cd "$(dirname "$0")/.."
PRODURL="$(grep -E '^SUPABASE_PROD_URL=' .env | cut -d= -f2-)"
PRODANON="$(grep -E '^SUPABASE_PROD_ANON_KEY=' .env | cut -d= -f2-)"
printf "window.AGORA_CONFIG={url:'%s',anon:'%s'};\n" "$PRODURL" "$PRODANON" > admin/config.js
export CLOUDFLARE_API_TOKEN="$(grep -E '^CLOUDFLARE_TOKEN=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
export CLOUDFLARE_ACCOUNT_ID="$(grep -E '^CLOUDFLARE_ACCOUNT_ID=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
npx --yes wrangler@latest pages deploy admin --project-name=agora-web --branch=admin --commit-dirty=true
