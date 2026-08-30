import { roundCoord } from '../location';

describe('roundCoord', () => {
  it('zaokrouhlí na 3 desetiny (~úroveň ulice)', () => {
    expect(roundCoord(50.0874766)).toBe(50.087);
    expect(roundCoord(14.4212355)).toBe(14.421);
  });
  it('zvládne záporné a celé', () => {
    expect(roundCoord(-33.86882)).toBe(-33.869);
    expect(roundCoord(10)).toBe(10);
  });
  it('nezvyšuje přesnost nad 3 desetiny', () => {
    const r = roundCoord(1.23456789);
    expect(r).toBe(1.235);
    expect(String(r).split('.')[1].length).toBeLessThanOrEqual(3);
  });
});
