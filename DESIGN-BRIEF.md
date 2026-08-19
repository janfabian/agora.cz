# Design brief — Agora (pro Claude Design)

## Co stavíme
Mobilní appka (iOS + Android, React Native + Expo) pro stavebnictví. Uživatel
**vyfotí, co potřebuje udělat** (rozbitá koupelna, oprava fasády, výměna zásuvky),
a **AI z fotky vytvoří profesionální poptávku** — typ práce, rozsah, materiál,
otevřené otázky pro řemeslníka. Poptávku si může upravit a uložit.

Jádro hodnoty = **kvalita zadání**. Appka musí působit důvěryhodně a profesionálně,
protože soutěží s vágními inzeráty. Cílovka: majitelé bytů/domů, ne technici.

## Estetický směr (pevné mantinely)
- **Čistý, minimalistický design.** Co nejméně prvků, každý si zaslouží místo.
- **Monochrom:** jeden odstín škály (světlá NEBO tmavá varianta) + **jedna
  akcentní barva**. Žádná další barevnost. Akcent jen pro akce (primární tlačítko,
  aktivní stav, klíčový highlight) — ne pro dekoraci.
- **Content-first:** obsah (fotka, text zadání) vyniká, chrome (rámečky, stíny,
  ikony) ustupuje. Hodně bílého/negativního prostoru. Žádné karty se stíny všude.
- **Typografie nese hierarchii**, ne barvy: velikost, váha, rozestup. Silný
  kontrast nadpis vs. tělo. Bezpatkové, dobře čitelné písmo.
- **Klid, ne hluk.** Žádné gradienty, žádné ilustrace pro efekt, žádný „AI slop".

## Nálada / klíčová slova
profesionální • důvěryhodné • klidné • ostré • řemeslně poctivé • bez zbytečností

## Obrazovky k navržení (MVP)
1. **Capture** — pořízení/výběr fotky. Velké, jasné CTA „Vyfotit". Fotka je hrdina.
   Stavy: prázdný (výzva), náhled fotky, „analyzuji…" (async, může trvat), chyba
   („rozmazané, přifoť znovu").
2. **Zadání (spec)** — výsledek AI: typ práce (nadpis), rozsah (seznam), materiál
   (seznam), otevřené otázky. **Editovatelné** (inline). Prominentní „Uložit".
   Stav nízké jistoty: jasně odlišit „AI si nebyla jistá — uprav ručně" (nikdy
   nepředstírat, že je to hotový fakt).
3. **Moje poptávky** — seznam uložených. Prázdný stav (pobídka vyfotit první).
   Řádek = miniatura fotky + typ práce + stav (koncept / odesláno).
4. **Auth** — registrace/přihlášení e-mailem (OTP). Minimální, jeden vstup, žádné
   rozptýlení. (Registrace je hned na začátku.)

## Interakční detaily
- Async čekání na AI: elegantní progress stav, ne zamrzlá obrazovka (volání může
  trvat 10-30 s).
- Prázdné, chybové a „nízká jistota" stavy navrhnout explicitně — nejsou to
  okrajové případy, uživatel je uvidí často.
- Palce dosáhnou na hlavní akce (spodní část obrazovky na mobilu).

## Co NENÍ v MVP (nenavrhovat)
mapa, profily řemeslníků, chat, cenový odhad, platby, recenze.
