/**
 * Deterministic pseudo random number generator.
 *
 * mulberry32 is small, fast and seedable. A fixed seed gives identical output on
 * every run, which is what makes the demo reproducible. Helpers add gaussian
 * noise and bounded jitter so the synthetic series varies like real data instead
 * of looking flat or uniformly random.
 */

export type Rng = () => number;

export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function uniform(rng: Rng, min: number, max: number): number {
  return min + (max - min) * rng();
}

/** Standard normal via Box-Muller, scaled to mean and standard deviation. */
export function gauss(rng: Rng, mean = 0, sd = 1): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Multiplicative noise centered on 1. Use to perturb a base value without
 * letting it go negative. sd around 0.05 to 0.1 reads as natural day to day
 * variation.
 */
export function noise(rng: Rng, sd = 0.06): number {
  return Math.max(0.35, 1 + gauss(rng, 0, sd));
}
