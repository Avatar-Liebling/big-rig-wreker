import { describe, it, expect } from 'vitest';
import { getDailySeed, generateDailyGoals } from '../../src/utils/dailyGoals.js';

describe('getDailySeed', () => {
  it('encodes the date as YYYYMMDD', () => {
    expect(getDailySeed(new Date(2026, 11, 15))).toBe(20261215);
  });

  it('is the same for any time on the same calendar day', () => {
    const morning = new Date(2026, 0, 1, 0, 0, 0);
    const night = new Date(2026, 0, 1, 23, 59, 59);
    expect(getDailySeed(morning)).toBe(getDailySeed(night));
  });

  it('differs across days', () => {
    expect(getDailySeed(new Date(2026, 0, 1))).not.toBe(getDailySeed(new Date(2026, 0, 2)));
  });
});

describe('generateDailyGoals', () => {
  it('same seed → identical goals (fair play: everyone gets the same day)', () => {
    const seed = getDailySeed(new Date(2026, 11, 15));
    expect(generateDailyGoals(seed)).toEqual(generateDailyGoals(seed));
  });

  it('returns exactly 3 goals with valid types', () => {
    const goals = generateDailyGoals(20261215);
    expect(goals).toHaveLength(3);
    const valid = new Set(['wrecks', 'distance', 'combo', 'coins', 'perfect']);
    for (const g of goals) {
      expect(valid.has(g.type)).toBe(true);
      expect(typeof g.target).toBe('number');
      expect(g.desc).toContain('{target}');
    }
  });

  it('targets stay within the documented ranges', () => {
    for (let seed = 20260101; seed < 20260101 + 40; seed++) {
      for (const g of generateDailyGoals(seed)) {
        if (g.type === 'wrecks') {
          expect(g.target).toBeGreaterThanOrEqual(10);
          expect(g.target).toBeLessThan(30);
        }
        if (g.type === 'distance') {
          expect(g.target).toBeGreaterThanOrEqual(5000);
          expect(g.target).toBeLessThan(15000);
        }
        if (g.type === 'combo') {
          expect(g.target).toBeGreaterThanOrEqual(3);
          expect(g.target).toBeLessThan(6);
        }
        if (g.type === 'coins') {
          expect(g.target).toBeGreaterThanOrEqual(3);
          expect(g.target).toBeLessThan(8);
        }
        if (g.type === 'perfect') {
          expect(g.target).toBe(1);
        }
      }
    }
  });

  it('different seeds produce different goal sets over a batch of days', () => {
    const seen = new Set();
    for (let seed = 20260101; seed < 20260101 + 30; seed++) {
      seen.add(generateDailyGoals(seed).map((g) => g.type).join(','));
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});
