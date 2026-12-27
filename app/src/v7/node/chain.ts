/**
 * The chain in numbers: the years it is made of, the tower that the scene winds out of them, a first
 * sync as a model, and how much of a drive it takes. Takes nothing in, so that verify-p-node reads it.
 */

export const n = (x: number): string => Math.round(x).toLocaleString("en-US");

/** The first block of each year since 2014, UTC. Each was read from the chain on 26 Dec 2026, with the one before it. */
export const STARTS = [0, 372369, 892866, 1213861, 1477201, 1738923, 2001315, 2264584, 2527316, 2789763, 3051991, 3315383, 3577876];

/** What happened in a year, beside its floor. lists/facts.ts has the day and the source of each. */
export const NOTES: Readonly<Record<number, string>> = { 2016: "a block every 2 minutes from March", 2019: "RandomX in November", 2022: "ring size 16 in August" };

/** The chain that the still shows, and the tower until the feed has answered: that of 26 Dec 2026. No figure in words comes from it. */
export const DRAWN = 3836430;

export interface Year {
  year: number;
  from: number;
  /** Worked out at a block every two minutes, because STARTS has no line for it yet. */
  guess?: boolean;
}

/** The years in a chain of so many blocks. The last one is still running. */
export function years(blocks: number): Year[] {
  const all = STARTS.map((from, k): Year => ({ year: 2014 + k, from })).filter((y) => y.from < blocks);
  if (all.length === STARTS.length) {
    for (;;) {
      const { year, from } = all[all.length - 1], next = from + 720 * (year % 4 ? 365 : 366);
      if (next >= blocks) break;
      all.push({ year: year + 1, from: next, guess: true });
    }
  }
  return all;
}

/** The tower. One dot is a hundred blocks, so many dots are a turn, and a turn climbs so far. */
export const TURN = 209, CLIMB = 3.62, FLOOR = 8.5;
export const dotsOf = (blocks: number): number => Math.floor(blocks / 100);

/** Which year a block is in, and how high its dot hangs. */
export const yearOf = (block: number, ys: Year[]): number => { let k = 0; for (let i = 0; i < ys.length; i++) if (block >= ys[i].from) k = i; return k; };
export const heightOf = (dot: number, ys: Year[]): number => (dot / TURN) * CLIMB + yearOf(dot * 100, ys) * FLOOR + 14;

/** `Play the first sync`, a model: the whole chain in ten and a half seconds, a rest, and again. 0 to 1. */
export const synced = (seconds: number): number => Math.min(1, (seconds % 13) / 10.5);

/** The drives, in GB: how many grains stand in a row, and how large one is. */
export const DRIVES = { 256: [32, 27.5], 512: [40, 22], 1000: [50, 17.6], 2000: [80, 11] } as const;

/** What is on a drive, in whole GB. Under one per cent and over 99 it does not say none or full. */
export function fit(chain: number, drive: number): { fits: boolean; percent: number; left: number } {
  const used = Math.round(chain);
  return { fits: used < drive, percent: Math.min(99, Math.max(1, Math.round((used / drive) * 100))), left: drive - used };
}
