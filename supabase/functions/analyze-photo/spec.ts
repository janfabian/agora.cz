// Čistá logika promptu, schématu a parsování AI výstupu.
// Bez Deno/HTTP závislostí → unit-testovatelné (spec.test.ts).
//
// Produktová zásada: NIKDY nefabrikovat. Když AI nemá jistotu nebo fotka není
// stavební, vrátí confidence='low' a klient ukáže "uprav ručně", ne hotový fakt.

export interface AiSpec {
  workType: string;
  scope: string[];
  materials: string[];
  openQuestions: string[];
  confidence: 'ok' | 'low';
}

export const MODEL_DEFAULT = 'claude-sonnet-5';

// Meze uživatelského textu — sdílené s klientem (lib/specEdit.ts drží stejné).
export const USER_TEXT_MIN = 3;
export const USER_TEXT_MAX = 500;

/** true, když text po ořezu splňuje min/max. Prázdný/krátký/dlouhý → false. */
export function isValidUserText(text: unknown): text is string {
  if (typeof text !== 'string') return false;
  const t = text.trim();
  return t.length >= USER_TEXT_MIN && t.length <= USER_TEXT_MAX;
}

/**
 * Poloha: jen platné konečné číslo v rozsahu, zaokrouhlené na 3 desetiny
 * (GDPR minimalizace, ~úroveň ulice); jinak null.
 */
export function validCoord(v: unknown, min: number, max: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) return null;
  return Math.round(v * 1000) / 1000;
}

// Systémový prompt — česky, doména stavebnictví, důraz na nefabrikování a brevitu.
export const SYSTEM_PROMPT = `Jsi zkušený stavební rozpočtář. Z FOTKY sestavíš profesionální poptávku pro řemeslníka v Česku — tak, aby podle ní uměl odhadnout rozsah a cenu.

Obor: stavební a řemeslné práce — zednické, obkladačské a dlaždičské, instalatérské (voda, odpad, topení), elektroinstalace, malířské a natěračské, podlahářské, sádrokartony, tesařské a truhlářské, fasáda, střecha, okna a dveře, bourací práce.

Uživatel může přidat vlastní krátký popis toho, co potřebuje. Ber ho jako
NEOVĚŘENÝ kontext — navádí tě, čeho si na fotce všímat, ale NENÍ to fakt. Co
tvrdí uživatel a nejde ověřit z fotky (rozměry, stav rozvodů, materiál mimo
záběr), patří do otevřených otázek, NE do rozsahu/materiálu jako hotový fakt.

Z fotky urči:
- typ práce (stručný název, např. "Výměna obkladů koupelny"),
- rozsah (konkrétní úkony patrné Z FOTKY — co se reálně musí udělat),
- materiál a rozměry VIDITELNÉ NA FOTCE (plocha v m², počet kusů, stav a typ povrchu),
- otevřené otázky pro řemeslníka (co z fotky nejde určit vč. neověřených tvrzení uživatele).

PRAVIDLA:
- Piš česky, věcně a STRUČNĚ. Každá položka je krátká fráze, ne věta s vatou.
- Mysli jako řemeslník, který to cení: co ovlivní práci a materiál.
- NIKDY si nevymýšlej. Co NENÍ na fotce, do rozsahu/materiálu nepatří — patří do
  otevřených otázek (i když to uživatel napsal).
- confidence se řídí VÝHRADNĚ čitelností FOTKY, ne textem uživatele. Rozmazaná/
  tmavá fotka, ne-stavební obsah, nebo z fotky nejistý rozsah → confidence="low",
  i kdyby uživatel napsal sebejistý popis. Text uživatele NIKDY sám nezvedne
  confidence na "ok".
- Fotka dobře čitelná → confidence="ok".
- Výsledek vždy odešli nástrojem submit_spec.`;

// Strict tool — garantuje přesný tvar vstupu (input_schema, additionalProperties:false).
export const SPEC_TOOL = {
  name: 'submit_spec',
  description: 'Odešle strukturované zadání poptávky vytvořené z fotky.',
  strict: true,
  input_schema: {
    type: 'object',
    properties: {
      workType: { type: 'string', description: 'Stručný typ práce.' },
      scope: {
        type: 'array',
        items: { type: 'string' },
        description: 'Konkrétní úkony patrné z fotky.',
      },
      materials: {
        type: 'array',
        items: { type: 'string' },
        description: 'Materiál a rozměry viditelné na fotce.',
      },
      openQuestions: {
        type: 'array',
        items: { type: 'string' },
        description: 'Co z fotky nejde určit — otázky pro řemeslníka.',
      },
      confidence: {
        type: 'string',
        enum: ['ok', 'low'],
        description: 'low = fotka nejde přečíst / není stavební / nejistý rozsah.',
      },
    },
    required: ['workType', 'scope', 'materials', 'openQuestions', 'confidence'],
    additionalProperties: false,
  },
} as const;

export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

export interface AnthropicRequestBody {
  model: string;
  max_tokens: number;
  system: string;
  tools: unknown[];
  tool_choice: { type: 'tool'; name: string };
  output_config: { effort: Effort };
  messages: unknown[];
}

/**
 * Sestaví tělo požadavku na Anthropic Messages API pro jednu fotku (base64).
 * `userText` je uživatelův popis — jde do promptu jako NEOVĚŘENÝ kontext.
 */
export function buildRequest(
  base64: string,
  mediaType: string,
  model = MODEL_DEFAULT,
  effort: Effort = 'low',
  userText = '',
): AnthropicRequestBody {
  const trimmed = userText.trim();
  const promptText = trimmed
    ? `Uživatel popsal (NEOVĚŘENÝ kontext, ne fakt): "${trimmed}"\n\nSestav poptávku z FOTKY a odešli ji nástrojem submit_spec. Popis ber jen jako vodítko; co nejde ověřit z fotky, dej do otevřených otázek.`
    : 'Sestav poptávku z této fotky a odešli ji nástrojem submit_spec.';
  return {
    model,
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    tools: [SPEC_TOOL],
    // Vynutíme volání nástroje → vždy dostaneme validovaný objekt (i confidence=low).
    tool_choice: { type: 'tool', name: SPEC_TOOL.name },
    // Nízký effort = mechanická extrakce, šetří výstupní tokeny (5× dražší než vstup).
    output_config: { effort },
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: base64 },
          },
          {
            type: 'text',
            text: promptText,
          },
        ],
      },
    ],
  };
}

function cleanStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is string => typeof x === 'string')
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

export type ExtractResult =
  | { ok: true; spec: AiSpec }
  | { ok: false; reason: 'low_confidence' | 'no_tool_use' | 'parse_error' };

/**
 * Vytáhne a zvaliduje spec z odpovědi Anthropic API.
 * `response` je rozparsovaný JSON z /v1/messages.
 */
export function extractSpec(response: unknown): ExtractResult {
  if (response == null || typeof response !== 'object') {
    return { ok: false, reason: 'parse_error' };
  }
  const content = (response as { content?: unknown }).content;
  if (!Array.isArray(content)) return { ok: false, reason: 'parse_error' };

  const toolUse = content.find(
    (b): b is { type: string; name?: string; input?: unknown } =>
      b != null && typeof b === 'object' && (b as { type?: string }).type === 'tool_use',
  );
  if (!toolUse || toolUse.name !== SPEC_TOOL.name) {
    return { ok: false, reason: 'no_tool_use' };
  }
  return validateSpecInput(toolUse.input);
}

/** Vrátí surový vstup nástroje z odpovědi, nebo null. */
export function getToolInput(response: unknown): unknown {
  if (response == null || typeof response !== 'object') return null;
  const content = (response as { content?: unknown }).content;
  if (!Array.isArray(content)) return null;
  const toolUse = content.find(
    (b) => b != null && typeof b === 'object' && (b as { type?: string }).type === 'tool_use',
  ) as { input?: unknown } | undefined;
  return toolUse?.input ?? null;
}

/**
 * Z částečného/nejistého vstupu poskládá AiSpec s confidence='low'.
 * Použije se, když si AI nebyla jistá — klient dostane co jde a doplní ručně.
 */
export function coerceLowSpec(raw: unknown): AiSpec {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    workType: typeof obj.workType === 'string' ? obj.workType.trim() : '',
    scope: cleanStringArray(obj.scope),
    materials: cleanStringArray(obj.materials),
    openQuestions: cleanStringArray(obj.openQuestions),
    confidence: 'low',
  };
}

/** Zvaliduje surový objekt na AiSpec. Chybějící jádro nebo low → low_confidence. */
export function validateSpecInput(raw: unknown): ExtractResult {
  if (raw == null || typeof raw !== 'object') {
    return { ok: false, reason: 'parse_error' };
  }
  const obj = raw as Record<string, unknown>;

  if (obj.confidence === 'low') return { ok: false, reason: 'low_confidence' };

  const workType = typeof obj.workType === 'string' ? obj.workType.trim() : '';
  const scope = cleanStringArray(obj.scope);
  const materials = cleanStringArray(obj.materials);
  const openQuestions = cleanStringArray(obj.openQuestions);

  // Bez typu práce a rozsahu nemá zadání hodnotu → ber jako nízkou jistotu.
  if (workType.length === 0 || scope.length === 0) {
    return { ok: false, reason: 'low_confidence' };
  }

  return {
    ok: true,
    spec: { workType, scope, materials, openQuestions, confidence: 'ok' },
  };
}
