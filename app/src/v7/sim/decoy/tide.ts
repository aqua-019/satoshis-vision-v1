/**
 * The sums of Time tide: which 16 coins a payment shows, how old they are, and where their buoys lie.
 * Ported from docs/v7-mockups/pages/src/learn/50-tide.js and 51-tide-page.js. An age is the logarithm of
 * its seconds, as in the wallet. The order in which the random numbers are drawn makes a cast, so it is
 * the mockup's.
 */
import { lcg } from "../random";
import { curve } from "./facts";

/** Ten blocks have to pass before a coin can be spent, which is 20 minutes, and the chain was 12.69 years old when this was drawn. */
export const YOUNGEST = Math.log(1200), OLDEST = Math.log(12.69 * 365.25 * 86400);
export const HOUR = Math.log(3600), DAY = Math.log(86400), WEEK = Math.log(604800), MONTH = Math.log(2629800), YEAR = Math.log(31557600);

type Rnd = () => number;

/** One draw from the wallet's curve, after Marsaglia and Tsang. */
function gamma(r: Rnd): number {
  const d = curve.shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number, v: number;
    do {
      const u = Math.max(1e-9, r());
      x = Math.sqrt(-2 * Math.log(u)) * Math.cos(6.28318 * r());
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = r();
    if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return (d * v) / curve.rate;
  }
}

/** The age of a coin that a wallet picks, or of one picked evenly from all years. */
export function pick(r: Rnd, even = false): number {
  for (;;) {
    const L = even ? Math.log(Math.max(1200, r() * Math.exp(OLDEST))) : gamma(r);
    if (L > YOUNGEST && L < OLDEST) return L;
  }
}

/** How far out an age lies. */
export const far = (L: number): number => -30 - ((L - YOUNGEST) / (OLDEST - YOUNGEST)) * 1980;

const swell = (() => {
  const { shape, rate } = curve, lg = (L: number) => (shape - 1) * Math.log(L) - rate * L, top = lg((shape - 1) / rate);
  return (L: number) => Math.exp(lg(Math.max(0.1, L)) - top);
})();
/** How high the sea is there, 0 to 1: as many coins are picked at that age. `even` goes from the one way (0) to the other (1). */
export const sea = (L: number, even: number): number => swell(L) * (1 - even) + Math.min(1, Math.exp(L - 19.8)) * even;

export function age(L: number): string {
  const s = Math.exp(L);
  return s < 5400 ? `${Math.round(s / 60)} minutes` : s < 129600 ? `${Math.round(s / 3600)} hours` : s < 5184000 ? `${Math.round(s / 86400)} days`
    : s < 63072000 ? `${Math.round(s / 2629800)} months` : `${(s / 31557600).toFixed(1)} years`;
}

/** 16 coins, and the buoy of each: how old it is, where it lies (x and z), and which is the real one. They lie about in this order from the left, but the camera stands to the right of the middle, so neighbours may have changed places in the picture. */
export interface Cast { ages: number[]; at: [number, number][]; real: number }

/** The real one always comes from the wallet's curve, because that is how people spend. */
export function cast(seed: number, even = false): Cast {
  const r = lcg(seed * 7919 + 13);
  for (let i = 0; i < 9; i++) r();
  const drawn = Array.from({ length: 16 }, (_, i) => pick(r, even && i > 0)), slot = [...drawn.keys()];
  for (let i = 15; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [slot[i], slot[j]] = [slot[j], slot[i]]; }
  const ages: number[] = [], at: [number, number][] = [];
  drawn.forEach((L, i) => {
    const k = slot[i], z = far(L);
    ages[k] = L;
    at[k] = [((k + 0.5) / 16 - 0.44) * (470 - z) * 0.86 + (r() - 0.5) * 14, z];
  });
  return { ages, at, real: slot[0] };
}

/** Where buoy k can be pointed at. */
export const buoy = ({ ages, at }: Cast, k: number, even: number): [number, number, number] => [at[k][0], sea(ages[k], even) * 78 + 34 * (1.05 - at[k][1] * 0.00072) - 12, at[k][1]];

/** A thousand payments: was the newest of the 16 the real one? */
export function newest(seed: number, even = false): boolean[] {
  const r = lcg(seed);
  return Array.from({ length: 1000 }, () => {
    const real = pick(r);
    let yes = true;
    for (let j = 0; j < 15; j++) if (pick(r, even) < real) yes = false;
    return yes;
  });
}
