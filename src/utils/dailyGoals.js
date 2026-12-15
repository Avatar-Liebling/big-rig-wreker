import { createRng } from './seededRandom.js';

/**
 * Daily challenge system.
 *
 * Everyone gets the same three goals per calendar day, derived
 * deterministically from a date-based seed.
 */

/**
 * Date-based seed: YYYYMMDD as a number.
 */
export function getDailySeed(date = new Date()) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/**
 * Deterministically pick three goals from the goal pool for the given seed.
 * Same seed → same goals.
 */
export function generateDailyGoals(seed) {
  const r = createRng(seed);

  const goalTypes = [
    { type: 'wrecks', target: 10 + Math.floor(r() * 20), desc: 'Wreck {target} vehicles' },
    { type: 'distance', target: 5000 + Math.floor(r() * 10000), desc: 'Drive {target}m' },
    { type: 'combo', target: 3 + Math.floor(r() * 3), desc: 'Reach x{target} combo' },
    { type: 'coins', target: 3 + Math.floor(r() * 5), desc: 'Collect {target} coins' },
    { type: 'perfect', target: 1, desc: 'Complete without damage' },
  ];

  // Pick 3 goals for today
  const shuffled = [...goalTypes].sort(() => r() - 0.5);
  return shuffled.slice(0, 3);
}
