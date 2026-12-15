/**
 * Deterministic pseudo-random generator (Park–Miller LCG).
 *
 * The same seed always produces the same sequence, which is what makes
 * the daily challenge fair: every player on the same calendar day gets
 * the same goals.
 */
export function createRng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
