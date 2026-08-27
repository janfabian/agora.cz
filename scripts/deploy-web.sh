#!/usr/bin/env bash
# Deploy webového exportu na Cloudflare Pages (dogfooding/demo kanál).
# Řeší known issue: Expo dává fonty do assets/node_modules/…, což wrangler
# ignoruje (skip node_modules). Přesuneme je do assets/libs a přepíšeme reference.
#
# Vyžaduje v .env: CLOUDFLARE_TOKEN, CLOUDFLARE_ACCOUNT_ID.
# EXPO_PUBLIC_* v .env určuje, na který Supabase web míří (default: dev).
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== 1/3 export webu =="
rm -rf dist
npx expo export -p web

echo "== 2/3 přesun fontů mimo node_modules (wrangler je jinak ignoruje) =="
if [ -d dist/assets/node_modules ]; then
  mv dist/assets/node_modules dist/assets/libs
  grep -rl 'assets/node_modules' dist --include='*.js' --include='*.html' --include='*.json' 2>/dev/null \
    | xargs -r sed -i 's#assets/node_modules#assets/libs#g'
fi

echo "== 3/3 deploy na Cloudflare Pages =="
export CLOUDFLARE_API_TOKEN="$(grep -E '^CLOUDFLARE_TOKEN=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
export CLOUDFLARE_ACCOUNT_ID="$(grep -E '^CLOUDFLARE_ACCOUNT_ID=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
npx --yes wrangler@latest pages deploy dist --project-name=agora-web --branch=main --commit-dirty=true
