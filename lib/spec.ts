import type { AiSpec } from './types';

/**
 * Výsledek parsování AI výstupu. Buď platný spec, nebo důvod selhání —
 * NIKDY nevracíme napůl vymyšlený spec (viz produktová zásada: nefabrikovat).
 */
export type ParseResult =
  | { ok: true; spec: AiSpec }
  | { ok: false; reason: 'low_confidence' | 'parse_error' };

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
}

/**
 * Zvaliduje strukturovaný výstup modelu na AiSpec.
 * Explicitní kontrola každého pole — raději odmítnout než ukázat nesmysl.
 */
export function parseAiSpec(raw: unknown): ParseResult {
  if (raw == null || typeof raw !== 'object') {
    return { ok: false, reason: 'parse_error' };
  }
  const obj = raw as Record<string, unknown>;

  // Model explicitně signalizuje nízkou jistotu / ne-stavební fotku.
  if (obj.confidence === 'low') {
    return { ok: false, reason: 'low_confidence' };
  }

  const workType = typeof obj.workType === 'string' ? obj.workType.trim() : '';
  const scope = asStringArray(obj.scope);
  const materials = asStringArray(obj.materials);
  const openQuestions = asStringArray(obj.openQuestions);

  // Bez typu práce a bez rozsahu nemá zadání hodnotu — ber jako low_confidence.
  if (workType.length === 0 || scope.length === 0) {
    return { ok: false, reason: 'low_confidence' };
  }

  return {
    ok: true,
    spec: { workType, scope, materials, openQuestions, confidence: 'ok' },
  };
}

/**
 * Sloučí uživatelovy editace s původním AI zadáním.
 * Vrací NOVÝ objekt — původní `ai` zůstává nedotčen (drží se pro měření kvality).
 */
export function mergeEditedSpec(ai: AiSpec, edits: Partial<AiSpec>): AiSpec {
  return {
    workType: edits.workType ?? ai.workType,
    scope: edits.scope ?? ai.scope,
    materials: edits.materials ?? ai.materials,
    openQuestions: edits.openQuestions ?? ai.openQuestions,
    confidence: 'ok',
  };
}
