import { describe, it, expect } from 'vitest';
import {
  SCORE_PER_LEVEL,
  COMBO_MAX,
  POLICE_SPAWN_SCORE,
  WRECK_BASE_POINTS,
  POLICE_WRECK_POINTS,
  SOFT_OBSTACLE_POINTS,
  COIN_POINTS,
  DAILY_CHALLENGE_BONUS,
  BOSS_DEFEAT_BASE,
  DISTANCE_SCORE_FACTOR,
  SCORE_MILESTONES,
  DISTANCE_MILESTONES,
  levelForScore,
  wreckPoints,
  distanceScore,
  nextCombo,
} from '../../src/utils/scoring.js';

describe('scoring constants', () => {
  it('exposes the documented values', () => {
    expect(SCORE_PER_LEVEL).toBe(2000);
    expect(COMBO_MAX).toBe(5);
    expect(POLICE_SPAWN_SCORE).toBe(800);
    expect(WRECK_BASE_POINTS).toBe(100);
    expect(POLICE_WRECK_POINTS).toBe(500);
    expect(SOFT_OBSTACLE_POINTS).toBe(15);
    expect(COIN_POINTS).toBe(50);
    expect(DAILY_CHALLENGE_BONUS).toBe(5000);
    expect(BOSS_DEFEAT_BASE).toBe(5000);
    expect(DISTANCE_SCORE_FACTOR).toBe(0.4);
  });

  it('milestone lists are strictly increasing', () => {
    for (const list of [SCORE_MILESTONES, DISTANCE_MILESTONES]) {
      for (let i = 1; i < list.length; i++) {
        expect(list[i]).toBeGreaterThan(list[i - 1]);
      }
    }
  });
});

describe('levelForScore', () => {
  it('starts at level 1', () => {
    expect(levelForScore(0)).toBe(1);
    expect(levelForScore(1999)).toBe(1);
  });

  it('levels up every SCORE_PER_LEVEL points', () => {
    expect(levelForScore(2000)).toBe(2);
    expect(levelForScore(3999)).toBe(2);
    expect(levelForScore(4000)).toBe(3);
  });
});

describe('wreckPoints', () => {
  it('uses the entity override when present', () => {
    expect(wreckPoints(300, 'car', 1)).toBe(300);
    expect(wreckPoints(300, 'car', 2)).toBe(600);
  });

  it('falls back to kind-based base points when no override', () => {
    expect(wreckPoints(0, 'police', 1)).toBe(POLICE_WRECK_POINTS);
    expect(wreckPoints(null, 'car', 1)).toBe(WRECK_BASE_POINTS);
  });

  it('multiplies the base by the current combo', () => {
    expect(wreckPoints(100, 'car', 3)).toBe(300);
  });
});

describe('distanceScore', () => {
  it('is floor(speed * dt * DISTANCE_SCORE_FACTOR)', () => {
    expect(distanceScore(100, 1 / 60)).toBe(Math.floor(100 * (1 / 60) * DISTANCE_SCORE_FACTOR));
    expect(distanceScore(0, 1)).toBe(0);
  });
});

describe('nextCombo', () => {
  it('increments and caps at COMBO_MAX', () => {
    expect(nextCombo(0)).toBe(1);
    expect(nextCombo(1)).toBe(2);
    expect(nextCombo(4)).toBe(5);
    expect(nextCombo(5)).toBe(5);
  });
});
