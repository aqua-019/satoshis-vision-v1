/**
 * How new coins come into the world: two rules, and what follows from them. facts.ts says where they stand.
 *
 * Bitcoin pays 50 for a block at first, half as much after every 210,000 blocks, and makes one every ten
 * minutes. Monero pays 0.3 for a minute, for good. A year has 365 days here, for both.
 */
import type { Block } from "@/data/types";

const DAY = 86_400_000, YEAR = 365, LAST = 2060;
/** 210,000 blocks of ten minutes, in days. */
const ERA = 210_000 / 144;
/** The fourth halving. Until then 210,000 times 50, 25, 12.5 and 6.25 had come, and 450 a day have come since. */
const HALVED = Date.UTC(2024, 3, 20), THERE = 19_687_500, A_DAY = 450;
export const MONERO_A_DAY = 0.3 * 1440;

/** The bitcoins there are on a day, and how many come in a day then. */
export function bitcoins(now: number): { there: number; aDay: number } {
  let there = THERE, aDay = A_DAY, days = Math.max(0, now - HALVED) / DAY;
  for (; days >= ERA; days -= ERA) { there += ERA * aDay; aDay /= 2; }
  return { there: there + days * aDay, aDay };
}

export interface Pay { year: number; btc: number; xmr: number }

/** New coins in a year: in this one, and until 2060 in each in which Bitcoin's are halved. Such a year has what is paid after that. */
export function payouts(now: number): Pay[] {
  const year = new Date(now).getUTCFullYear(), years = [year];
  for (let y = year + 1; y <= LAST; y++) if (y % 4 === 0) years.push(y);
  return years.map((y) => ({ year: y, btc: (A_DAY * YEAR) / 2 ** Math.floor((y - 2024) / 4), xmr: MONERO_A_DAY * YEAR }));
}

/** What each of the last blocks took on average, "1:57", by the clocks of their miners. Null if there are too few of them. */
export function pace(blocks: Block[]): { n: number; each: string } | null {
  const known = blocks.filter((b) => b.timestamp !== null), a = known[0], z = known[known.length - 1];
  if (known.length < 10) return null;
  const n = a.height - z.height, s = Math.round((a.timestamp! - z.timestamp!) / n);
  return s > 0 ? { n, each: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` } : null;
}
