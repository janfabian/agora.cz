import type { AiSpec } from './types';

// Meze uživatelského textu — musí sedět s Edge (functions/analyze-photo/spec.ts).
export const USER_TEXT_MIN = 3;
export const USER_TEXT_MAX = 500;

/** true, když popis po ořezu splňuje min/max délku. */
export function isValidUserText(text: string): boolean {
  const t = text.trim();
  return t.length >= USER_TEXT_MIN && t.length <= USER_TEXT_MAX;
}

/** Editovatelné seznamové sekce zadání (workType je skalár, řeší se zvlášť). */
export type ListField = 'scope' | 'materials' | 'openQuestions';

/** Nastaví typ práce. Ořez až při ukládání — během psaní necháme volně. */
export function setWorkType(spec: AiSpec, value: string): AiSpec {
  return { ...spec, workType: value };
}

/** Přepíše řádek v dané sekci. */
export function editLine(spec: AiSpec, field: ListField, index: number, value: string): AiSpec {
  const next = spec[field].slice();
  if (index < 0 || index >= next.length) return spec;
  next[index] = value;
  return { ...spec, [field]: next };
}

/** Přidá prázdný řádek na konec sekce (uživatel ho vyplní). */
export function addLine(spec: AiSpec, field: ListField): AiSpec {
  return { ...spec, [field]: [...spec[field], ''] };
}

/**
 * Smaže řádek. GUARD: nikdy nesmaže POSLEDNÍ řádek rozsahu — bez rozsahu
 * nemá zadání hodnotu (validateSpecInput by to bralo jako low_confidence).
 */
export function removeLine(spec: AiSpec, field: ListField, index: number): AiSpec {
  if (field === 'scope' && spec.scope.length <= 1) return spec;
  const next = spec[field].slice();
  if (index < 0 || index >= next.length) return spec;
  next.splice(index, 1);
  return { ...spec, [field]: next };
}

export type SaveCheck = { ok: true } | { ok: false; reason: string };

/** Lze uložit? Typ práce a aspoň jeden neprázdný řádek rozsahu jsou povinné. */
export function canSave(spec: AiSpec): SaveCheck {
  if (spec.workType.trim().length === 0) {
    return { ok: false, reason: 'Doplňte typ práce.' };
  }
  if (spec.scope.filter((s) => s.trim().length > 0).length === 0) {
    return { ok: false, reason: 'Rozsah nesmí být prázdný — přidejte aspoň jednu položku.' };
  }
  return { ok: true };
}

/** Připraví spec k uložení: ořeže, zahodí prázdné řádky, confidence='ok'. */
export function cleanForSave(spec: AiSpec): AiSpec {
  const clean = (arr: string[]) => arr.map((s) => s.trim()).filter((s) => s.length > 0);
  return {
    workType: spec.workType.trim(),
    scope: clean(spec.scope),
    materials: clean(spec.materials),
    openQuestions: clean(spec.openQuestions),
    confidence: 'ok',
  };
}
