@AGENTS.md

# Agora — AI poptávkové tržiště pro stavebnictví

Mobilní appka (React Native + Expo, Android + iOS), kde zákazník **vyfotí, co
potřebuje**, AI z fotky vytvoří **profesionální poptávku** (zadání: typ práce,
rozsah, materiál/rozměry, otevřené otázky), a ta se později zobrazí druhé straně —
řemeslníkům a lidem, co si chtějí přivydělat.

Strategický základ (schválený design doc /office-hours):
`~/.gstack/projects/agora.cz/root-main-design-20260818-181148.md`

## Kde teď jsme — vybraná cesta (wedge-first)

Stavíme **Approach A**: AI zadání z fotky jako **sólo nástroj s hodnotou i s nulou
řemeslníků**. Tržiště (mapa, matching, druhá strana) se dostavuje AŽ po ověření,
že samotné zadání má hodnotu.

**MVP flow:** foto **+ povinný krátký popis vlastními slovy** (3–500 znaků) → AI
vision (foto + text jako NEOVĚŘENÝ kontext) vygeneruje zadání → uživatel **plně
edituje** (typ práce + řádky rozsahu/materiálu/otázek: upravit/přidat/smazat) →
uloží. Distribuce poptávek zpočátku ručně/e-mailem pár řemeslníkům.
User text = kontext, ne fakt: `confidence` se řídí VÝHRADNĚ fotkou; neověřená
tvrzení jdou do otevřených otázek (nefabrikace). Editace přes `lib/specEdit.ts`
(guardy: neprázdný typ práce, nesmazat poslední řádek rozsahu).

### MVP hranice
- **Uvnitř:** foto → AI zadání → editace → uložení; ruční distribuce.
- **Vně (odloženo):** mapa, profily řemeslníků, in-app matching, chat, **cenový
  odhad**, platby, recenze.
- Náčrt entit: `User`, `JobRequest { photos[], aiSpec, editedSpec, location,
  status }`, `InvitedTradesperson`. Detailní schéma → /plan-eng-review.

## Produktové zásady (nepřekročitelné)
- **Native od začátku** (RN + Expo). PWA je zamítnuto.
- **Nikdy neukazuj vymyšlené AI zadání jako fakt.** Rozmazaná/ne-stavební fotka
  nebo nízká jistota → stav „nepodařilo se přečíst, uprav ručně nebo přifoť".
- **AI vision je placené od 1. volání.** Free tier platí jen pro backend a mapy,
  ne pro vision. Drž jednotkový náklad nízko: komprese fotky client-side, levnější
  model, cache, denní limity. Cíl < ~3 Kč / poptávka (potvrdit v eng-review).
- **Registrace hned** (e-mail/OTP) před prvním použitím — anonymní auth zamítnut
  (kvůli rate-limitu a orphan datům). Limit na `user_id` + globální serverový
  cost ceiling (kill switch) v Edge Function.
- **Auth e-mail:** Supabase custom SMTP přes **Brevo** (EU, free 300/den).
  OTP šablona nese 6-místný kód (`{{ .Token }}`), `otp_length=6`. Odesílatel
  `mail@janfabian.cz` / „Agora". Klíče v `.env` (gitignored): `BREVO_TOKEN`
  (v3 API), `BREVO_SMTP_TOKEN` (SMTP key = heslo), login `b60ace001@smtp-brevo.com`.
  Supabase projekt ref `wzkjejkfayqedaxczekg` (EU/Frankfurt).
- **GDPR:** fotky nemovitostí = osobní údaje. Supabase EU. **Anthropic = US
  subprocesor** → DPA + záruky přenosu + právní základ souhlasu, invalidace
  cache při mazání. **In-app self-serve mazání účtu** (Apple 5.1.1v) povinné.
  Žádná geolokace v MVP.

## KDE CO BĚŽÍ (deployment map — 2026-08-31)

Custom domény (DNS na **AWS Route 53**, zóna `janfabian.cz` = `Z1LT7BXKQABDN3`;
CNAME → Cloudflare Pages; SSL cert Cloudflare/Google). Klíče v `.env`:
`AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` (Route 53), `CLOUDFLARE_TOKEN`
(Pages:Edit) + `CLOUDFLARE_ACCOUNT_ID`.

| Co | Custom doména (kanonická) | CF Pages projekt | Backend |
|---|---|---|---|
| Web DEV | https://agora.dev.janfabian.cz | `agora-web-dev` | dev Supabase |
| Web PROD | https://agora.prod.janfabian.cz | `agora-web-prod` | prod Supabase |
| Admin DEV | https://agora.admin.dev.janfabian.cz | `agora-admin-dev` | dev Supabase |
| Admin PROD | https://agora.admin.prod.janfabian.cz | `agora-admin-prod` | prod Supabase |

- **Deploy:** `npm run deploy:web:dev|prod`, `npm run deploy:admin:dev|prod`
  (skripty `scripts/deploy-web.sh` / `deploy-admin.sh`, každý na svůj projekt/main).
- Legacy `agora-web` projekt (branch main/dev/admin/admin-dev) je nahrazen 4
  dedikovanými projekty — `*.pages.dev` URL fungují jako fallback.

**Supabase projekty (EU/Frankfurt):**
- **dev** ref `nzhnpzpjwtjimpirfmud` — https://nzhnpzpjwtjimpirfmud.supabase.co (ACTIVE)
- **prod** ref `wzkjejkfayqedaxczekg` — https://wzkjejkfayqedaxczekg.supabase.co
  (free tier → **uspí po ~týdnu nečinnosti**; restore přes Management API / dashboard)

**Mobilní appka (EAS):** backend URL je build-time env `EXPO_PUBLIC_SUPABASE_URL`
per profil (EAS env: **preview=dev, production=prod**; lokálně `.env`). Změna URL =
jedno místo (EAS env / `.env`), appka se nemění (`lib/supabase.ts` čte z env).
- **preview** profil → dev backend (APK k testování), **production** → prod (AAB).
- On-demand build: GitHub Actions „EAS Build (on-demand)".

**Backend custom doména (agora.api.*.janfabian.cz):** NEnastaveno — Supabase custom
doména je **placený add-on** (~$10/měs/projekt). Zatím appka míří na `*.supabase.co`
přes env proměnnou (viz výše). Alternativa zdarma = Cloudflare Worker proxy (složité,
websockets pro Realtime). Rozhodnout, až bude potřeba abstrahovat od project ref.

## Architektura MVP (zamčeno v /plan-eng-review 2026-08-19)

Datový tok (async):
```
klient: foto → komprese (~1024px, q0.7) → upload do Storage
      → Edge Function založí job (status=pending), vrátí id
      → background zpracování volá claude-sonnet-5 (strukturovaný výstup)
      → zápis ai_spec, status=done → klient dostane přes Supabase Realtime
      → uživatel edituje (edited_spec) → uloží
```
Schéma `job_requests` (RLS: uživatel vidí jen svoje):
```
id uuid pk | user_id uuid → auth.users | photos text[] (storage cesty)
ai_spec jsonb (typ, rozsah[], materiál[], otázky[]) | edited_spec jsonb
status text (pending|processing|done|error|draft|submitted) | created_at timestamptz
```
`ai_spec` se NIKDY nepřepisuje editací (drží se pro měření kvality DOKUD job
existuje); editace jde do `edited_spec`. **Mazání účtu = tvrdý delete celého
řádku** (vč. ai_spec + polohy) + fotek ze Storage — GDPR právo na výmaz má
přednost před retencí (rozhodnuto 2026-08-30).

## Geodata + operátorská mapa (2026-08-30)
Odložená druhá strana tržiště se NEotevírá. Místo toho **operátorský pohled**:
- `job_requests.lat/lng` (nullable, zaokrouhlené ~3 desetiny = úroveň ulice, GDPR
  minimalizace). Poloha **best-effort** přes `expo-location` při vytvoření (souhlas,
  non-blocking, tvrdý timeout) — odmítnutí/timeout → null, poptávka projde.
- `profiles(user_id, is_operator)` — is_operator NELZE nastavit z klienta (RLS jen
  SELECT-own, žádný insert/update), jen přes service-role SQL. `is_operator()`
  SECURITY DEFINER. RLS policy „operator reads all job_requests" je **FOR SELECT**
  (operátor NEmutuje cizí řádky) + „operator reads job photos".
- **Web admin** (`admin/`, Leaflet+OSM): operátor (OTP login) vidí všechny poptávky
  na mapě + v seznamu (vč. bucketu „bez polohy"). Veškerý user/AI text jde do DOM
  přes `textContent` (ne innerHTML) → žádný stored XSS. Přísné CSP, `persistSession:false`.
  Deploy: `npm run deploy:admin` → https://admin.agora-web-7ue.pages.dev (prod).
- **Bezpečnost ověřena:** `scripts/security-test.mjs` (8/8 — izolace, self-promote
  zamítnut, operátor SELECT-only). Store disclosures: `expo-location` purpose string
  v app.json; App Store Privacy label + Play Data Safety doplnit před submitem.

Chybové stavy: rozmazaná/tmavá fotka → klient vyzve k novému snímku; AI nízká
jistota / ne-stavební → `low_confidence` stav („uprav ručně nebo přifoť", nikdy
nefabrikovat); timeout/chyba → retry + ruční fallback.

## Prostředí (dev / prod)
Git flow: **`dev`** = default branch (vývoj), **`main`** = produkce.
- **CI (testy):** GitHub Actions `ci.yml` — typecheck + jest na push do `dev` i
  `main` a na PR. Zdarma (veřejné repo).
- **Buildy:** `build.yml` — **on-demand** (Actions → Run workflow, vybereš profil).
  Ne auto na každý push (šetří free EAS kvótu). `preview`=APK/dev, `production`=AAB/prod.
- **Supabase:** dva projekty (EU/Frankfurt).
  - **prod** ref `wzkjejkfayqedaxczekg` — EAS env `production`
  - **dev**  ref `nzhnpzpjwtjimpirfmud` — EAS env `preview` + lokální `.env`
  - Schéma se pouští nejdřív na dev (`supabase link` na dev ref → `db push`), pak prod.
- **SMTP:** oba projekty sdílí **jeden Brevo relay**; odesílatel prod „Agora", dev
  „Agora DEV". OTP 6-místný kód na obou.
- **EAS env proměnné:** `preview`→dev creds, `production`→prod creds (client-public
  anon key, chráněný RLS). `EXPO_TOKEN` je GH secret pro build workflow.
- `.env` (gitignored) drží oboje: `SUPABASE_DEV_*` / `SUPABASE_PROD_*`; `EXPO_PUBLIC_*`
  míří na **dev** (lokální vývoj běží proti dev).

## Edge Function `analyze-photo` (T2)
Async job pattern: klient nahraje fotku do Storage (`job-photos/{user_id}/…`) →
zavolá funkci → auth + rate-limit + kill switch → založí job (`processing`),
vrátí `{ id }` (202) → `EdgeRuntime.waitUntil` stáhne fotku, zavolá
`claude-sonnet-5` (**strict tool** `submit_spec`, garantovaný tvar) → zapíše
`ai_spec` + `status=done` (low → confidence='low', chyba → `status=error`) →
klient dostane přes **Realtime** (`job_requests` v publikaci + `replica identity full`).
- Čistá logika (schéma, prompt, parsování) v `spec.ts`, testy `spec.test.ts`
  (`deno test supabase/functions/`, běží i v CI).
- **Secrety funkce** (per-projekt, `supabase secrets set`): `ANTHROPIC_API_KEY`
  (JEN zde, nikdy v klientu — **zatím nenastaveno, nutno doplnit**),
  `DAILY_CAP_PER_USER=10`, `DAILY_CAP_GLOBAL=500`, `KILL_SWITCH=off`.
  `SUPABASE_URL/SERVICE_ROLE_KEY/ANON_KEY` injektuje Supabase.
- Nefabrikace: `low_confidence` (nejistota/ne-stavební/prázdné jádro) → uložit co
  jde s `confidence='low'`, klient nabídne ruční doplnění.

### Náklad / prompt (změřeno naostro 2026-08-20)
- `effort='low'` (env `ANTHROPIC_EFFORT`) → **0 thinking tokenů**, mechanická
  extrakce. Změřeno: vstup ~2800 + výstup ~350 tok → **~0,2–0,3 Kč/poptávku**
  (10× pod cílem 3 Kč). Ověřeno, že forced tool + `output_config.effort` +
  sonnet-5 + obrázek API akceptuje (stop_reason=tool_use).
- Doménový prompt v `spec.ts` (stavební slovník, brevita) — kvalita zadání.
- **Caching odloženo:** prefix (system+tools) ~1200 tok by šlo cachovat, ale
  provoz je sporadický → cache TTL (5 min/1 h) překročen mezi voláními, nízký
  hit rate. Má smysl až při objemu.
- **Další ladění až s eval sadou (T10), měřit ne hádat:** velikost fotky
  (768 vs 1024px, ~40 % vstupu), Haiku 4.5 vs Sonnet 5 (3× levnější, env
  `ANTHROPIC_MODEL`). Batch API nevhodné (async 24 h vs UX 10–30 s).

## Web kanál (dogfooding/demo + sdílení — native zůstává produkt)
Stejná codebase (react-native-web) na **Cloudflare Pages** (projekt `agora-web`).
Řeší zdarma iOS testování/sdílení (Safari, foťák přes `<input capture>`).
„PWA zamítnuto" drží — tohle je sdílecí/testovací kanál, ne pivot na web.
- **PROD (sdílený link):** https://agora-web-7ue.pages.dev → míří na **prod** Supabase.
  Deploy: `npm run deploy:web:prod`.
- **DEV (moje testování):** preview branch URL, míří na **dev**. Deploy: `npm run deploy:web:dev`.
- **Secrety v `.env`:** `CLOUDFLARE_TOKEN` (Pages:Edit), `CLOUDFLARE_ACCOUNT_ID`.
- **Known issues (řeší `scripts/deploy-web.sh`):**
  - Expo dává fonty do `assets/node_modules/…`, wrangler ignoruje node_modules →
    skript je přesune do `assets/libs` a přepíše reference.
  - Expo bere EXPO_PUBLIC z `.env` (ne process-env ani `.env.production`) → pro prod
    build skript dočasně přepne `.env` na `SUPABASE_PROD_*` a zase obnoví.
  - `expo export --clear` nutný (jinak cachuje starý bundle).
- `public/_headers` = immutable cache; **žádný `_redirects`** (app nemá URL routing,
  greedy `/*` by rozbil servírování assetů).
- ⚠️ Veřejná URL na prod = abuse plocha; hlídají denní limity + kill switch. Sdílet
  cíleně, ne veřejně indexovat. Free Supabase prod **uspí po ~týdnu nečinnosti**
  (restore přes Management API / dashboard; na trvalý provoz → Supabase Pro).

## Testing
- **Framework:** Jest + React Native Testing Library (komponenty/logika),
  `Deno.test` na Supabase Edge Functions.
- **Příkaz:** `npm test` (Node) + `deno test supabase/functions/` (Edge).
- **Eval sada:** 10-15 reálných stavebních fotek + rubrika „použitelný spec";
  spouštět při každé změně promptu/modelu. Záchranná síť kvality (build NEMÁ
  quality-spike gate — vědomě přijaté riziko).

## Tech stack
- **Client:** React Native + Expo (SDK 57), TypeScript. Před psaním kódu čti
  verzované Expo docs (viz AGENTS.md).
- **Backend:** Supabase (EU/Frankfurt) — Postgres + Auth + Storage + Edge
  Functions. **Bez PostGIS/mapy v MVP.**
- **AI vision:** `claude-sonnet-5`, volaný z Edge Function (klíč JEN v secretu
  funkce), strukturovaný výstup přes `output_config.format`, **async job pattern**
  (upload → enqueue → Supabase Realtime), ne synchronní volání.
- **Push:** Expo push notifications.
- **Distribuce:** App Store + Google Play. Pozor na review risk — MVP musí
  fungovat jako soběstačný single-user nástroj, ne jako prázdné tržiště.

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool.
When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
