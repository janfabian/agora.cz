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

**MVP flow:** foto → AI vision vygeneruje zadání → uživatel může upravit → uloží.
Distribuce poptávek zpočátku ručně/e-mailem pár řemeslníkům.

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
- **GDPR:** fotky nemovitostí + geolokace = osobní údaje. EU region, souhlas,
  mazání na vyžádání, geolokace jen v nutné přesnosti.

## Tech stack
- **Client:** React Native + Expo (SDK 57), TypeScript. Před psaním kódu čti
  verzované Expo docs (viz AGENTS.md).
- **Backend / mapa / AI model:** build-blocking rozhodnutí, řeší se v
  `/plan-eng-review`. Návrhy z design docu: Supabase (Postgres+Auth+Storage+
  PostGIS) v EU, MapLibre + OSM tiles (kvůli nákladům), AI vision přes serverless.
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
