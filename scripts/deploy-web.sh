#!/usr/bin/env bash
# Deploy webového exportu na Cloudflare Pages (dogfooding/demo kanál).
# Použití:  scripts/deploy-web.sh [dev|prod]   (default: dev)
#
#   prod → build s PROD Supabase creds → production URL (agora-web-7ue.pages.dev)
#   dev  → build s DEV creds (.env)     → preview branch URL (dev.agora-web-7ue…)
#
# Řeší known issue: Expo dává fonty do assets/node_modules/…, což wrangler
# ignoruje (skip node_modules) → přesuneme je do assets/libs a přepíšeme reference.
#
# Vyžaduje v .env: CLOUDFLARE_TOKEN, CLOUDFLARE_ACCOUNT_ID (+ SUPABASE_PROD_* pro prod).
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET="${1:-dev}"
[ "$TARGET" = "prod" ] || [ "$TARGET" = "dev" ] || { echo "cíl musí být dev|prod"; exit 1; }
# Dedikovaný projekt na prostředí (kvůli custom doméně = production branch).
PROJECT="agora-web-dev"; [ "$TARGET" = "prod" ] && PROJECT="agora-web-prod"

echo "== 1/3 export webu ($TARGET) =="
rm -rf dist .expo
if [ "$TARGET" = "prod" ]; then
  # Dočasně přepni EXPO_PUBLIC na PROD (Expo čte .env; process-env override nebere).
  cp .env .env.bak
  node -e '
    const fs=require("fs");const L=fs.readFileSync(".env","utf8").split("\n");
    const get=k=>{const l=L.find(x=>x.startsWith(k+"="));return l?l.slice(k.length+1):null};
    const url=get("SUPABASE_PROD_URL"),anon=get("SUPABASE_PROD_ANON_KEY");
    if(!url||!anon){console.error("chybí SUPABASE_PROD_*");process.exit(1)}
    fs.writeFileSync(".env",L.map(l=>l.startsWith("EXPO_PUBLIC_SUPABASE_URL=")?"EXPO_PUBLIC_SUPABASE_URL="+url:l.startsWith("EXPO_PUBLIC_SUPABASE_ANON_KEY=")?"EXPO_PUBLIC_SUPABASE_ANON_KEY="+anon:l).join("\n"));
  '
  trap 'mv -f .env.bak .env 2>/dev/null || true' EXIT
fi
npx expo export -p web --clear
[ "$TARGET" = "prod" ] && { mv -f .env.bak .env; trap - EXIT; }

echo "== 2/3 přesun fontů mimo node_modules (wrangler je jinak ignoruje) =="
if [ -d dist/assets/node_modules ]; then
  mv dist/assets/node_modules dist/assets/libs
  grep -rl 'assets/node_modules' dist --include='*.js' --include='*.html' --include='*.json' 2>/dev/null \
    | xargs -r sed -i 's#assets/node_modules#assets/libs#g'
fi

echo "== 3/3 deploy na Cloudflare Pages ($PROJECT) =="
export CLOUDFLARE_API_TOKEN="$(grep -E '^CLOUDFLARE_TOKEN=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
export CLOUDFLARE_ACCOUNT_ID="$(grep -E '^CLOUDFLARE_ACCOUNT_ID=' .env | cut -d= -f2- | tr -d '"'"'"' ')"
npx --yes wrangler@latest pages deploy dist --project-name="$PROJECT" --branch=main --commit-dirty=true
