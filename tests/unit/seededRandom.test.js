import { describe, it, expect } from 'vitest';
import { createRng } from '../../src/utils/seededRandom.js';

describe('createRng (Park–Miller LCG)', () => {
  it('produces the same sequence for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = [a(), a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });

  it('produces different sequences for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    const seqA = [a(), a(), a()];
    const seqB = [b(), b(), b()];
    expect(seqA).not.toEqual(seqB);
  });

  it('returns values in [0, 1)', () => {
    const r = createRng(12345);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('streams are independent — advancing one does not affect the other', () => {
    const a = createRng(7);
    const b = createRng(7);
    const first = a();
    a();
    a();
    const later = a();
    expect(b()).toBe(first);
    expect(b()).not.toBe(later);
  });
});
