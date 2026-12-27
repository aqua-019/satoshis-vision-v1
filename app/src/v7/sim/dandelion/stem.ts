/**
 * The sums of Botanical bloom: how many hops a payment goes before somebody tells everybody, and how often
 * those who listen guess its sender. Ported from docs/v7-mockups/pages/src/sims/10-dandelion.js. The order
 * in which the random numbers are drawn makes a stem and a network, so it is the mockup's.
 */
import { lcg } from "../random";
import { rule } from "./facts";

type Rnd = () => number;

const TELLS = rule.tells / 100;

/** The sender always passes the payment on. Each computer after that tells everybody, or passes it on, too. */
export function hops(r: Rnd): number {
  let n = 1;
  while (r() >= TELLS) n++;
  return n;
}

/** The payment that the page opens with. It has seven hops by hand, so that there is a stem to see. All others are drawn. */
export const FIRST = 5;

/** One payment: its hops, and how the stem stands in the picture. */
export interface Stem { hops: number; sway: number; top: [number, number, number] }

export function stem(seed: number): Stem {
  const r = lcg(seed * 7919 + 3);
  for (let i = 0; i < 9; i++) r();
  const drawn = hops(r), n = seed === FIRST ? 7 : drawn;
  return { hops: n, sway: (r() - 0.5) * 150, top: [(r() - 0.5) * 90, -70 + Math.min(1, n / 9) * 190, (r() - 0.5) * 60] };
}

/** The made-up network: so many computers, so many of them listen, and each has a line to twelve others. */
export const COMPUTERS = 600, LISTEN = 60, LINES = 12;
/** So many payments each way, and so many stems. The last column has all that are at least so long. */
export const PAYMENTS = 1000, STEMS = 3000, LONGEST = 26;

/** For each payment whether the first guess was the sender: told to everybody at once, and with a stem. And how many stems have 1, 2, 3… hops. */
export interface Guesses { flood: boolean[]; stem: boolean[]; long: number[] }

/**
 * All of it comes out of one row of random numbers. It takes a phone a quarter of a second, so there is a
 * `yield` after each payment, and whoever runs it can stop there and let the page answer.
 */
export function* guesses(): Generator<undefined, Guesses> {
  const r = lcg(4711), to = Array.from({ length: COMPUTERS }, (): number[] => []), listens = new Uint8Array(COMPUTERS), any = () => Math.floor(r() * COMPUTERS);
  for (let i = 0; i < COMPUTERS; i++) for (let k = 0; k < LINES; k++) { const j = any(); if (j !== i) { to[i].push(j); to[j].push(i); } }
  for (let k = 0; k < LISTEN;) { const j = any(); if (!listens[j]) { listens[j] = 1; k++; } }

  /** How late a line is. The average does not matter here: only who is first. */
  const late = () => -Math.log(1 - r());
  /** Everybody tells everybody. From whom does the first listener hear it? */
  const flood = (from: number): number => {
    const seen = new Uint8Array(COMPUTERS), way = to[from].map((j) => [late(), j, from]);
    for (seen[from] = 1;;) {
      let m = 0;
      for (let i = 1; i < way.length; i++) if (way[i][0] < way[m][0]) m = i;
      const [t, j, by] = way[m];
      way[m] = way[way.length - 1]; way.pop();
      if (seen[j]) continue;
      seen[j] = 1;
      if (listens[j]) return by;
      for (const k of to[j]) if (!seen[k]) way.push([t + late(), k, j]);
    }
  };
  /** A stem first. One who listens may stand on it, and hears it from the one before. */
  const stemmed = (from: number): number => {
    for (let at = from;;) {
      const j = to[at][Math.floor(r() * to[at].length)];
      if (listens[j]) return at;
      at = j;
      if (r() < TELLS) return flood(at);
    }
  };
  const honest = (): number => { for (;;) { const s = any(); if (!listens[s]) return s; } };

  const out: Guesses = { flood: [], stem: [], long: new Array<number>(LONGEST).fill(0) };
  for (let i = 0; i < PAYMENTS; i++) {
    let s = honest();
    out.flood.push(flood(s) === s);
    s = honest();
    out.stem.push(stemmed(s) === s);
    yield;
  }
  for (let i = 0; i < STEMS; i++) out.long[Math.min(LONGEST, hops(r)) - 1]++;
  return out;
}
