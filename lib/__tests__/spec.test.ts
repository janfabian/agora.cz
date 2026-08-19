import { parseAiSpec, mergeEditedSpec } from '../spec';
import type { AiSpec } from '../types';

const validRaw = {
  workType: 'Výměna obkladů koupelny',
  scope: ['demontáž obkladu ~8 m²', 'příprava podkladu', 'položení nového obkladu'],
  materials: ['obklad ~8 m²', 'lepidlo', 'spárovací hmota'],
  openQuestions: ['stav izolace pod obkladem?'],
  confidence: 'ok',
};

describe('parseAiSpec', () => {
  it('přijme validní strukturovaný výstup', () => {
    const r = parseAiSpec(validRaw);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.spec.workType).toBe('Výměna obkladů koupelny');
      expect(r.spec.scope).toHaveLength(3);
      expect(r.spec.confidence).toBe('ok');
    }
  });

  it('odmítne explicitní low confidence', () => {
    const r = parseAiSpec({ ...validRaw, confidence: 'low' });
    expect(r).toEqual({ ok: false, reason: 'low_confidence' });
  });

  it('bez typu práce nebo rozsahu => low_confidence (nefabrikovat)', () => {
    expect(parseAiSpec({ ...validRaw, workType: '' })).toEqual({ ok: false, reason: 'low_confidence' });
    expect(parseAiSpec({ ...validRaw, scope: [] })).toEqual({ ok: false, reason: 'low_confidence' });
  });

  it('nefiltruje prázdné/ne-string položky do rozsahu', () => {
    const r = parseAiSpec({ ...validRaw, scope: ['ok', '', 123, '  ', 'druhý'] });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.spec.scope).toEqual(['ok', 'druhý']);
  });

  it('non-objekt vstup => parse_error', () => {
    expect(parseAiSpec(null)).toEqual({ ok: false, reason: 'parse_error' });
    expect(parseAiSpec('nope')).toEqual({ ok: false, reason: 'parse_error' });
    expect(parseAiSpec(42)).toEqual({ ok: false, reason: 'parse_error' });
  });
});

describe('mergeEditedSpec', () => {
  const ai: AiSpec = {
    workType: 'A',
    scope: ['s1'],
    materials: ['m1'],
    openQuestions: ['q1'],
    confidence: 'ok',
  };

  it('aplikuje editaci a nechá původní ai_spec nedotčený', () => {
    const merged = mergeEditedSpec(ai, { workType: 'B', scope: ['s2'] });
    expect(merged.workType).toBe('B');
    expect(merged.scope).toEqual(['s2']);
    expect(merged.materials).toEqual(['m1']); // neupraveno => z ai
    // původní objekt beze změny
    expect(ai.workType).toBe('A');
    expect(ai.scope).toEqual(['s1']);
  });

  it('prázdná editace = kopie původního', () => {
    const merged = mergeEditedSpec(ai, {});
    expect(merged).toEqual(ai);
    expect(merged).not.toBe(ai);
  });
});
