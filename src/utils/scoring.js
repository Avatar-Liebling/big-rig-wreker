/**
 * Scoring rules for Big Rig Wrecker.
 *
 * Pure constants and functions — no Phaser, no scene state. GameScene
 * imports these so every score number lives in one place.
 */

// Level curve: level = 1 + floor(score / SCORE_PER_LEVEL)
export const SCORE_PER_LEVEL = 2000;

// Combo multiplier cap
export const COMBO_MAX = 5;

// Score needed before police chasers start spawning
export const POLICE_SPAWN_SCORE = 800;

// Base points for wrecking a vehicle (an entity's own `points` overrides this)
export const WRECK_BASE_POINTS = 100;
export const POLICE_WRECK_POINTS = 500;

// Points for low-value obstacles (cars, cones, etc.)
export const SOFT_OBSTACLE_POINTS = 15;

// Points per coin pickup
export const COIN_POINTS = 50;

// Bonus for completing the daily challenge
export const DAILY_CHALLENGE_BONUS = 5000;

// Base bonus for defeating the boss (multiplied by the current combo)
export const BOSS_DEFEAT_BASE = 5000;

// Distance travelled contributes floor(speed * dt * DISTANCE_SCORE_FACTOR)
export const DISTANCE_SCORE_FACTOR = 0.4;

// Score milestones that grant rewards
export const SCORE_MILESTONES = [5000, 15000, 30000, 50000, 75000, 100000, 150000, 200000];

// Distance milestones (m) that grant rewards
export const DISTANCE_MILESTONES = [10000, 25000, 50000, 100000, 200000];

/** Level for a given score. */
export function levelForScore(score) {
  return 1 + Math.floor(score / SCORE_PER_LEVEL);
}

/** Points for wrecking a vehicle: base points (or entity override) × combo. */
export function wreckPoints(entityPoints, kind, combo) {
  const base = entityPoints || (kind === 'police' ? POLICE_WRECK_POINTS : WRECK_BASE_POINTS);
  return base * combo;
}

/** Score gained from distance travelled this frame. */
export function distanceScore(speed, dt) {
  return Math.floor(speed * dt * DISTANCE_SCORE_FACTOR);
}

/** Next combo value after a wreck (capped at COMBO_MAX). */
export function nextCombo(combo) {
  return Math.min(COMBO_MAX, combo + 1);
}
