/**
 * The sums of Murmuration: which of the 16 birds is the real one, and how many coins the whole flock is.
 * Ported from docs/v7-mockups/pages/src/sims/30-fcmp.js.
 */
import { lcg, rng } from "../random";

/** So many coins a payment names today: the one that is spent and fifteen others. */
export const RING = 16;
/** The grains in the drawing of the whole flock. */
export const GRAINS = 40_000;

/** Which bird is the real one, from 0. */
export function cast(seed: number): number {
  const r = lcg(seed * 991 + 7);
  for (let i = 0; i < 9; i++) r();
  return Math.floor(r() * RING);
}

/**
 * The real bird of payment n. The first one is the mockup's. It then counts the seed on by one, and with
 * that the real bird is each time the neighbour of the last one: who sees it, knows the next. So the seeds
 * come in no order here.
 */
export const real = (n: number): number => (n ? cast(Math.floor(rng(n)() * 1e6)) : 4);

export interface Count {
  n: number;
  /** As the note writes it: "150 million". */
  says: string;
  /** What stands before it and belongs to it: "more than", or nothing. */
  how: string;
}

/** How many coins a note such as "more than 150 million" speaks of. Null when it names no number, or a range, or two that could be meant. */
export function count(note: string): Count | null {
  const all = [...note.matchAll(/(?:\b(more than|over|at least|about|around|roughly|nearly|almost|less than|under|up to) )?((\d(?:[\d,.]*\d)?)(?: (m|b)illion\b)?)/gi)]
    .map((m) => ({ n: +m[3].replace(/,(?=\d{3}(?!\d))/g, "") * ({ m: 1e6, b: 1e9 }[m[4]?.toLowerCase()] ?? 1), says: m[2], how: (m[1] ?? "").toLowerCase(), at: m.index }))
    // the chain has had more than a million for years, so a smaller number is a day, a year or a version
    .filter((c) => c.n >= 1e6);
  return all.length === 1 && !/\d *(?:to|and|or|-|–) *$/.test(note.slice(0, all[0].at)) ? all[0] : null;
}
