# TODOS

## P2 — Response loop (retence + měření klínu)
**What:** Minimální stav odezvy na poptávce (i ručně nastavitelný adminem):
„odesláno řemeslníkům" / „profík reaguje" / „domluveno". Zobrazit uživateli.

**Why:** Bez odezvy uživatel vyfotí, dostane spec, uloží — a nic nepřijde zpět.
To je ChatGPT-parita s horším pohodlím: žádný důvod se vrátit a žádný signál,
jestli spec vedl k reálné zakázce. Loop dá retenci i měření, jestli klín funguje.

**Pros:** Retence; první měřitelný outcome; levné (ruční status stačí na start).
**Cons:** Přidává stav navíc; ruční údržba, dokud není matching automatický.
**Context:** Vzešlo z cross-model recenze (outside voice bod 3) v /plan-eng-review
2026-08-19. MVP záměrně distribuuje ručně; tohle je minimální in-app signal
odezvy, ne plný matching. Sedí na `job_requests.status` (přidat hodnoty).
**Depends on / blocked by:** Základní MVP flow (foto → spec → uložení) musí být.

**Zvážit na /plan-ceo-review:** jestli je „dokument" správný klín, nebo ho
přerámovat na outcome (reálná zakázka). Strategická otázka, ne architektura.
