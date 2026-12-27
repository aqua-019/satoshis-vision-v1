/**
 * The sums of the Metronome: when the blocks come, what a day of them looks like, how long ten of them
 * take, and what the page says of it.
 * Ported from docs/v7-mockups/pages/src/sims/70-metronome.js. The random numbers are drawn with its seeds
 * and in its order, so its numbers come out.
 */
import { lcg } from "../random";
import { beat } from "./facts";

export const BEAT = beat.seconds, REST = beat.rest;
/** Blocks in a day, on average. */
export const DAY = 86400 / BEAT;
/** Payments in the second histogram. */
const PAID = 3000;

type Rnd = () => number;
const from = (seed: number, skip = 0): Rnd => { const r = lcg(seed); for (let i = 0; i < 9 + skip; i++) r(); return r; };

/** Seconds until the next block. Each guess of a miner is as likely as the one before, so it does not matter how long ago the last block came. */
export const gap = (r: Rnd): number => -Math.log(1 - r()) * BEAT;

/** How many blocks have come, how long the last one took, and all of them together, in seconds. */
export interface Heard { n: number; last: number; sum: number }

/** The blocks as they come. Time is counted in beats, from the moment at which one begins to listen. Nine have come by then. */
export function listen() {
  const r = from(23), at: number[] = [];
  let back = 0, sum = 0;
  for (let i = 0; i < 9; i++) { const g = gap(r); at.unshift(-(back += g / BEAT)); sum += g; }
  const b = {
    n: 9, last: (at[8] - at[7]) * BEAT, sum,
    /** When the last twenty came. */
    at,
    /** When the next one comes. This first one is let in a few seconds early, so that one is soon seen to come. */
    next: (gap(r) / BEAT) * 0.5 + 0.9,
    /** It is found. */
    found(): void {
      const g = gap(r);
      b.last = (b.next - at[at.length - 1]) * BEAT;
      at.push(b.next);
      if (at.length > 20) at.shift();
      b.n++; b.sum += b.last; b.next += g / BEAT;
    },
  };
  return b;
}

/** What has been heard once so many blocks have come. */
export function heard(n: number): Heard {
  const b = listen();
  while (b.n < n) b.found();
  return { n: b.n, last: b.last, sum: b.sum };
}

/** The gaps of one day. Day 0 stands on the page at first, and each press draws the next one. */
export function day(k: number): number[] {
  // the mockup draws the waits of tens() after its first day
  const r = from(77, k && k * DAY + PAID * REST);
  return Array.from({ length: DAY }, () => gap(r));
}

/** How long ten blocks take, for each payment. */
export function tens(): number[] {
  const r = from(77, DAY);
  return Array.from({ length: PAID }, () => { let s = 0; for (let i = 0; i < REST; i++) s += gap(r); return s; });
}

/** How many of the waits fall into each of `n` columns of so many seconds. The last one takes in all that are longer. */
export function columns(waits: readonly number[], wide: number, n: number): number[] {
  const c = new Array<number>(n).fill(0);
  for (const w of waits) c[Math.min(n - 1, Math.floor(w / wide))]++;
  return c;
}

/* ── in words ── */

/** 252 → 4:12 */
export const ms = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const less = (waits: readonly number[], s: number) => waits.filter((w) => w < s).length;
const more = (waits: readonly number[], s: number) => waits.filter((w) => w > s).length;

/** What the card says of a block that took so long. */
export const ofBlock = (last: number): [string, string] => [
  last < 1 ? "That was quick: under a second." : last < 20 ? `That was quick: ${ms(last)}.` : `That one took ${ms(last)}.`,
  last > 2 * BEAT ? "More than twice as long as the beat. Nobody did anything wrong: a block is found by luck."
    : last < 60 ? "Sometimes two are found almost at once. A block is found by luck, and luck keeps no time."
      : "The beat is two minutes on average. When the next block comes, nobody can say.",
];

/** What the card says of a day. */
export const ofDay = (gaps: readonly number[]): [string, string] => {
  const n = less(gaps, 60);
  return ["A day has gone by.", `${gaps.length} blocks, and the longest wait was ${ms(gaps.reduce((a, b) => Math.max(a, b)))}. ${n === 0 ? "None" : n === 1 ? "One" : n === gaps.length ? "All" : n} of them came within a minute.`];
};

/** The three figures of a day, each with what it says. */
export const figures = (gaps: readonly number[]): [string, string][] => {
  const part = (n: number) => `${Math.round((100 * n) / gaps.length)}%`;
  return [
    [part(less(gaps, 60)), "come within a minute. On average it is 39."],
    [part(more(gaps, 240)), "take longer than four minutes. On average it is 14, one in seven."],
    [String(more(gaps, 600)), "took longer than ten minutes on this day. On average it is five."],
  ];
};
