import {
  isValidUserText,
  setWorkType,
  editLine,
  addLine,
  removeLine,
  canSave,
  cleanForSave,
  USER_TEXT_MIN,
  USER_TEXT_MAX,
} from '../specEdit';
import type { AiSpec } from '../types';

const base: AiSpec = {
  workType: 'Rekonstrukce koupelny',
  scope: ['demontáž', 'obklad'],
  materials: ['lepidlo'],
  openQuestions: ['plocha?'],
  confidence: 'ok',
};

describe('isValidUserText', () => {
  it('přijme rozumný text', () => {
    expect(isValidUserText('teče odpad pod umyvadlem')).toBe(true);
  });
  it('odmítne prázdné / příliš krátké', () => {
    expect(isValidUserText('')).toBe(false);
    expect(isValidUserText('  ')).toBe(false);
    expect(isValidUserText('ab')).toBe(false);
    expect(isValidUserText('a'.repeat(USER_TEXT_MIN - 1))).toBe(false);
  });
  it('odmítne příliš dlouhé', () => {
    expect(isValidUserText('a'.repeat(USER_TEXT_MAX + 1))).toBe(false);
    expect(isValidUserText('a'.repeat(USER_TEXT_MAX))).toBe(true);
  });
});

describe('setWorkType / editLine / addLine', () => {
  it('setWorkType nemění původní objekt', () => {
    const next = setWorkType(base, 'Nový typ');
    expect(next.workType).toBe('Nový typ');
    expect(base.workType).toBe('Rekonstrukce koupelny');
  });
  it('editLine přepíše konkrétní řádek', () => {
    const next = editLine(base, 'scope', 1, 'nová dlažba');
    expect(next.scope).toEqual(['demontáž', 'nová dlažba']);
    expect(base.scope[1]).toBe('obklad');
  });
  it('editLine mimo rozsah vrátí beze změny', () => {
    expect(editLine(base, 'scope', 9, 'x')).toBe(base);
  });
  it('addLine přidá prázdný řádek', () => {
    expect(addLine(base, 'materials').materials).toEqual(['lepidlo', '']);
  });
});

describe('removeLine — guard na poslední scope', () => {
  it('smaže běžný řádek', () => {
    expect(removeLine(base, 'materials', 0).materials).toEqual([]);
  });
  it('smaže scope řádek, dokud zbyde aspoň jeden', () => {
    expect(removeLine(base, 'scope', 0).scope).toEqual(['obklad']);
  });
  it('NIKDY nesmaže poslední scope řádek', () => {
    const one: AiSpec = { ...base, scope: ['jediný'] };
    expect(removeLine(one, 'scope', 0)).toBe(one);
    expect(removeLine(one, 'scope', 0).scope).toEqual(['jediný']);
  });
});

describe('canSave', () => {
  it('projde s typem práce a rozsahem', () => {
    expect(canSave(base)).toEqual({ ok: true });
  });
  it('selže bez typu práce', () => {
    const r = canSave({ ...base, workType: '   ' });
    expect(r.ok).toBe(false);
  });
  it('selže bez neprázdného rozsahu', () => {
    const r = canSave({ ...base, scope: ['', '  '] });
    expect(r.ok).toBe(false);
  });
});

describe('cleanForSave', () => {
  it('ořeže, zahodí prázdné řádky a nastaví confidence=ok', () => {
    const dirty: AiSpec = {
      workType: '  Typ  ',
      scope: [' a ', '', '  ', 'b'],
      materials: [],
      openQuestions: ['  q '],
      confidence: 'low',
    };
    expect(cleanForSave(dirty)).toEqual({
      workType: 'Typ',
      scope: ['a', 'b'],
      materials: [],
      openQuestions: ['q'],
      confidence: 'ok',
    });
  });
});
