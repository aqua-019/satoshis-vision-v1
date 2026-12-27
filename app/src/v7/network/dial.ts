/**
 * What the picture shows, and where on the dial it stands. The scene and the flat drawing (flat.ts),
 * which is there when nothing may move, both go by this.
 *
 * A turn is a day. The newest block stands at the top, and the older ones to the left of it, each at
 * its own minute.
 */
import { rng } from "@/stage/geo";
import type { V3 } from "@/stage";

/** Height, unix seconds, bytes, payments, and the seconds that it took when they are known. */
export type Cell = readonly [h: number, t: number, size: number, tx: number, wait: number | null];

export interface Picture {
  /** Oldest first. */
  day: readonly Cell[];
  /** The colour of each one's finder, and "" where nobody has looked yet. */
  who: readonly string[];
  /** The heights of the one with the most payments and of the one that took longest. */
  busiest: number | null;
  longest: number | null;
  /** How many public nodes there are: on the open internet, and behind Tor or in I2P. */
  nodes: readonly [open: number, hidden: number];
}

export const TAU = Math.PI * 2;
/** The radius of the blocks. They stand in three rows, so that two of the same minute can be told apart. */
export const RD = 322;
export const lane = (h: number): number => RD + ((h + 2) % 3) * 15;
/** A point on the dial: 0 is at the top, and below 0 is to the left of it. */
export const ringP = (a: number, R: number, y = 0): V3 => [Math.sin(a) * R, y, -Math.cos(a) * R];

/** The highest that a block stands, so that its top is still in the picture when it is at the back, and how many grains there are at most. */
const HIGH = 320, GRAINS = 150_000;
/** What one payment, one kilobyte and one second stand for in height. Two grains make a row. */
const ROW = 4.1, KB = 0.62, SECOND = 0.3;

export function dialOf({ day }: Pick<Picture, "day">) {
  const last = day.length ? day[day.length - 1][1] : 0, tx = day.reduce((s, b) => s + b[3], 0);
  // a day, or a little more when its blocks were slow: the oldest one never stands on the newest
  const turn = Math.max(86400, last - Math.min(last, ...day.map((b) => b[1])) + 600);
  /** How many payments one grain stands for. */
  const per = perGrain(tx), most = (i: 2 | 3 | 4, k: number) => Math.min(1, HIGH / Math.max(1, k * Math.max(0, ...day.map((b) => b[i] ?? 0))));
  const k = [ROW * most(3, ROW / 2 / per), (KB / 1000) * most(2, KB / 1000), SECOND * most(4, SECOND)] as const;
  const grains = (b: Cell) => Math.round(b[3] / per) + 1;
  /** How high the grain `j` of `n` stands when the height is the payments, the size and the wait. */
  const rise = (b: Cell, j: number, n: number): V3 => { const f = (j + 0.5) / n; return [(j >> 1) * k[0], f * b[2] * k[1], f * Math.max(0, b[4] ?? 0) * k[2]]; };
  return {
    last, turn, per, k, grains, rise,
    angle: (t: number) => (-(last - t) / turn) * TAU,
    /** Where the mark of a block stands. The mockup has it at 2 a payment, a little under the last grain. */
    mark: (b: Cell) => rise(b, grains(b) - 1, grains(b)).map((y) => (y * 2) / (ROW / 2)) as V3,
  };
}
/** 1, and on a day with very many payments 2, 5, 10 … The text beside the picture says it. */
export function perGrain(tx: number): number {
  for (let p = 1; ; p *= 10) for (const m of [1, 2, 5]) if (tx / (m * p) <= GRAINS) return m * p;
}

/**
 * Every public node is one light, and those that are not on the open internet come first. Each has 40
 * numbers of the mockup's one stream of random numbers for itself, so that a light stays where it is
 * when there is one more. `r` goes on with the rest of them.
 */
export function light(i: number): { p: V3; r: () => number } {
  const r = rng((1485037726 + Math.imul(i * 40, 0x6d2b79f5)) | 0), a = r() * 6.283, R = 600 + Math.pow(r(), 0.8) * 760, y = -70 + Math.pow(r(), 1.5) * 330;
  return { p: [Math.sin(a) * R, y, -Math.cos(a) * R], r };
}
export const lights = ([open, hidden]: Picture["nodes"]): V3[] => Array.from({ length: Math.min(4000, open + hidden) }, (_, i) => light(i).p);
/** The light that the card about the nodes points at: the one nearest to where the mockup has it. */
export function nearest(all: readonly V3[], w: number, h: number, project: (p: V3) => readonly number[] | null): V3 | null {
  let best: V3 | null = null, d = 1e9;
  for (const p of all) { const s = project(p), e = s ? Math.hypot(s[0] - w * 0.865, s[1] - h * 0.6) : 1e9; if (e < d) { d = e; best = p; } }
  return best;
}

/** Where the labels stand, for a turn of so many seconds. `R`: how far out. */
export const LABELS = { now: [-0.02, 214, 0], h6: [0, 440, 6], h12: [0, 440, 12], h18: [0, 486, 18], who: [-0.8, 214, 0] } as const;
export const labelAt = (name: keyof typeof LABELS, turn: number): number => LABELS[name][0] - (LABELS[name][2] * 3600 * TAU) / turn;
/** The middle of the dial, where the newest block is told. */
export const CORE: V3 = [0, 18, 10];
