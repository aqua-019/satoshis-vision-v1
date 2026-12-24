/**
 * moneromempool/pics.ts — the six small pictures of a transaction, and the square on its
 * receipt (MM-5b, XMRIRISH-20261223-40).
 *
 * Pure, like `model.ts`. A picture is a function that lays rectangles: `put` gets each of
 * them with its ink by name. `Pics.tsx` hands it a canvas, `verify-mm-model.mjs` a list, so
 * what is tested is what is drawn. `t` is seconds, or null for a picture that stands. Such a
 * one is complete.
 *
 * NOTHING HERE HINTS AT THE TRUE SPEND. A ring member is the height it was mined at and no
 * more. All are drawn in one size, one ink and one strength, on circles and at one speed, so
 * that the distance from the middle is its age, and nothing else sets one off.
 *
 * THE SAME TRANSACTION GIVES THE SAME PICTURE: what looks like chance is drawn from its id.
 */

import { DASH, fI, type QueueAnswer, type QueueRow } from "./model.ts";
import { fnv } from "./field.ts";
import { rankOf } from "./insp.ts";
import { TWO_MINUTES_FROM } from "./past.ts";
import { RINGS_READ, plural, type Rings } from "./track.ts";

/** Every picture is as high, px. */
export const PIC_H = 84;
const TURN = 2 * Math.PI;

/** What is drawn with: a colour of the page and its strength. */
export const INKS = {
  ember: ["--t3", 0.6],
  orange: ["--t1", 0.7],
  amber: ["--ac", 0.75],
  white: ["--trk", 0.85],
  unlit: ["--ink", 0.38],
  hub: ["--t1", 0.9],
  member: ["--trk", 0.9],
  grain: ["--ac", 0.8],
  line: ["--ink", 0.3],
  fog: ["--ink", 0.2],
  key: ["--trk", 0.95],
  spark: ["--t1", 0.7],
  end: ["--trk", 0.75],
  tier0: ["--t1", 0.62],
  tier1: ["--t2", 0.62],
  tier2: ["--t3", 0.62],
  tier3: ["--t4", 0.7],
  tierx: ["--ink", 0.4],
  bar0: ["--t1", 0.24],
  bar1: ["--t2", 0.24],
  bar2: ["--t3", 0.26],
  bar3: ["--t4", 0.32],
  barx: ["--ink", 0.16],
  barown: ["--trk", 0.5],
  own: ["--trk", 1],
  receipt: ["--t1", 1],
  paper: ["--ink", 0.6],
} as const satisfies Record<string, readonly [string, number]>;
export type Ink = keyof typeof INKS;
/** A rectangle by its upper left corner, px. `fade`: how much of the ink's strength is left, 1 where it is not said. */
export type Put = (x: number, y: number, w: number, h: number, ink: Ink, fade?: number) => void;
export type Paint = (put: Put, t: number | null) => void;
const dot = (put: Put, x: number, y: number, size: number, ink: Ink, fade?: number) => put(x - size / 2, y - size / 2, size, size, ink, fade);

/** The mockup's generator (mulberry32): the same seed, the same numbers from 0 to 1. */
export function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const many = <T,>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
/** What is left of `x` after whole turns of `n`, also below 0. */
const mod = (x: number, n: number): number => ((x % n) + n) % n;

/* ── status ────────────────────────────────────────────────────────────── */

export const PARTS = 10;
/** The lattice that the dust ends in: nodes across and down, px between two. */
const LATTICE = { across: 14, down: 8, gap: 3.2 };
/**
 * Dust in the middle of a ring of ten parts. `parts` of them are lit. `hard`, 0 to 1, is how much of the wait is over:
 * the dust is drawn in and set on a lattice by it. `done`: it can be spent, and all of it is white.
 */
export function statusArt(id: string, { parts, hard, done }: { parts: number; hard: number; done: boolean }, w: number, h: number): Paint {
  const rnd = seeded(fnv(id));
  const size = Math.min(w, h);
  const [cx, cy, wide, rim] = [w / 2, h / 2, size * 0.28, size * 0.4];
  const { across, down, gap } = LATTICE;
  const dust = many(620, (i) => {
    const node = i % (across * down);
    return { a: rnd() * TURN, far: 0.15 + rnd() * 0.85, x: cx + ((node % across) - (across - 1) / 2) * gap, y: cy + (Math.floor(node / across) - (down - 1) / 2) * gap };
  });
  const ring = many(420, () => ({ a: rnd() * TURN, off: (rnd() - 0.5) * 8, pace: 0.12 + rnd() * 0.25 }));
  const set = hard ** 2.2;
  const ink: Ink = done ? "white" : hard < 0.3 ? "ember" : hard < 0.7 ? "orange" : "amber";
  return (put, t) => {
    const at = t ?? 0;
    for (const p of dust) {
      const r = (1 - hard ** 1.4) * wide * p.far + 4;
      const a = p.a + at * (1.7 - 1.2 * hard) * (0.4 + p.far);
      // never as far out as the ring, so that its parts can be counted
      const [x, y] = [cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 0.82];
      dot(put, x + (p.x - x) * set, y + (p.y - y) * set, 1.4, ink);
    }
    for (const p of ring) {
      const a = p.a + at * p.pace;
      // the parts begin at the top and go round with the clock, with a gap between two
      const part = (mod(a + TURN / 4, TURN) * PARTS) / TURN;
      if (Math.abs((part % 1) - 0.5) > 0.39) continue;
      dot(put, cx + Math.cos(a) * (rim + p.off), cy + Math.sin(a) * (rim + p.off) * 0.9, 1.4, part < parts ? (done ? "white" : "amber") : "unlit");
    }
  };
}

/* ── the ring members' ages ────────────────────────────────────────────── */

/** The network aims for a block in two minutes, so an age is counted in blocks of two minutes. */
const [DAY, YEAR] = [720, 262_800];
/** So many of them passed before block `h`: one from the time when a block took one minute is half of one. */
const passed = (h: number): number => h - Math.min(h, TWO_MINUTES_FROM) / 2;
/**
 * How old each member is, counted from the page's newest block, by input. Null where nobody can say, and where these are
 * not the members of its `rings` (how many each input has): one is missing or too many, or not older than the
 * transaction itself (`mined`: its block).
 */
export function agesOf({ heights }: Rings, rings: readonly number[], newest: number | null, mined: number | null): readonly (readonly number[])[] | null {
  if (newest === null || heights.length !== Math.min(RINGS_READ, rings.length)) return null;
  const before = Math.min(newest, mined ?? newest);
  return heights.every((ring, i) => ring.length === rings[i] && ring.every((h) => h < before)) ? heights.map((ring) => ring.map((h) => passed(newest) - passed(h))) : null;
}
/** Half-decades of blocks, from one block to ten million. */
export const AGE_BINS = 14;
const lg = (age: number): number => 2 * Math.log10(Math.max(1, age));
export const binOf = (age: number): number => Math.min(AGE_BINS - 1, Math.floor(lg(age)));
/** Where an age stands on the log scale of both pictures: 0 for one block, 1 for ten million. */
export const onScale = (age: number): number => Math.min(1, lg(age) / AGE_BINS);
export const AGE_MARKS = [
  { name: "1 d", at: onScale(DAY) },
  { name: "1 y", at: onScale(YEAR) },
] as const;

/** `28 min`, `5 h`, `12 d`, `2.8 y` */
export function fBack(blocks: number): string {
  if (blocks < 45) return `${2 * blocks} min`;
  if (blocks < 2 * DAY) return `${fI(blocks / 30)} h`;
  return blocks < YEAR ? `${fI(blocks / DAY)} d` : `${+(blocks / YEAR).toFixed(1)} y`;
}
/** `32 ages, from 28 min to 2.8 y, half of them under 12 d` */
export function agesWords(ages: readonly (readonly number[])[], cut: boolean): string {
  const all = ages.flat().sort((a, b) => a - b);
  const [i, j] = [(all.length - 1) >> 1, all.length >> 1];
  return `${plural(all.length, "age")}${cut ? ` of the first ${fI(ages.length)} inputs` : ""}, from ${fBack(all[0])} to ${fBack(all[all.length - 1])}, half of them under ${fBack((all[i] + all[j]) / 2)}`;
}

/** Inputs that are drawn. */
export const MOST_RINGS = 5;
const [HUB, MEMBER, SPEED] = [5, 2.2, 14];
export interface Orbit {
  /** The middle of its ring, and how far from it. */
  x: number;
  r: number;
  /** Where it begins, and by what angle it goes on in a second: for all of them `SPEED` px along their circle. */
  from: number;
  pace: number;
}
/** Each member's way round its input, in a picture of `w` × `h` px. */
export function orbitsOf(ages: readonly (readonly number[])[], w: number, h: number): Orbit[] {
  const each = w / Math.min(MOST_RINGS, ages.length);
  const room = Math.min(each, h) / 2 - HUB - MEMBER;
  return ages.slice(0, MOST_RINGS).flatMap((ring, i) =>
    ring.map((age, j) => {
      const r = HUB + room * onScale(age);
      return { x: each * (i + 0.5), r, from: j * 2.4 + i * 2.1, pace: SPEED / r };
    }),
  );
}
export function ringsArt(ages: readonly (readonly number[])[], w: number, h: number): Paint {
  const orbits = orbitsOf(ages, w, h);
  const hubs = [...new Set(orbits.map((o) => o.x))];
  return (put, t) => {
    for (const x of hubs) dot(put, x, h / 2, 4, "hub");
    for (const o of orbits) {
      const a = o.from + (t ?? 0) * o.pace;
      dot(put, o.x + Math.cos(a) * o.r, h / 2 + Math.sin(a) * o.r, MEMBER, "member");
    }
  };
}

/** The ground they lie on, and where the first bin begins, px. */
export const PILE = { ground: 18, side: 6 };
/** Grains for each member: six, and more where the highest pile has few of them, so that it reads as a pile. */
export const grainsOf = (most: number): number => Math.max(6, Math.ceil(140 / most));
/** How long a grain falls, s, and how many are on their way at a time. */
const [FALL_S, FALLING] = [1.4, 8];
/** Each member as so many grains in the bin of its age, so a pile is as high as it has members. One after the other a grain falls anew. */
export function agesArt(id: string, ages: readonly (readonly number[])[], w: number, h: number): Paint {
  const rnd = seeded(fnv(id));
  const bins = many(AGE_BINS, () => 0);
  for (const age of ages.flat()) bins[binOf(age)]++;
  const each = grainsOf(Math.max(...bins));
  const most = Math.max(...bins) * each;
  const round = (bins.reduce((a, b) => a + b, 0) * each * FALL_S) / FALLING;
  const wide = (w - 2 * PILE.side) / AGE_BINS;
  const foot = h - PILE.ground;
  const grains = bins.flatMap((n, j) =>
    many(n * each, (q) => ({ x: PILE.side + j * wide + 1.5 + rnd() * (wide - 3), y: foot - 1 - (q / most) * (foot - 12), from: rnd() * round })),
  );
  return (put, t) => {
    // down to the names beside them
    for (const { at } of AGE_MARKS) put(PILE.side + at * (w - 2 * PILE.side), 5, 1, h - 8, "line");
    put(PILE.side, foot, w - 2 * PILE.side, 1, "line");
    for (const g of grains) {
      const u = t === null ? 1 : mod(t + g.from, round) / FALL_S;
      dot(put, g.x, u < 1 ? (g.y + 4) * u * u - 4 : g.y, 1.6, "grain");
    }
  };
}

/* ── what an observer sees ─────────────────────────────────────────────── */

/** The four lines of the picture: how far down the first stands, and from one to the next, px. The first is the fee. */
export const LINES = { first: 13, step: 19, from: 88 };
/** Fog where the amounts, the receivers and the real spend would stand. */
export function fogArt(id: string, w: number): Paint {
  const rnd = seeded(fnv(id));
  const wide = w - LINES.from - 8;
  const puffs = [1, 2, 3].flatMap((line) => many(80, () => ({ x: rnd(), y: LINES.first + line * LINES.step + (rnd() - 0.5) * 11, pace: 0.01 + rnd() * 0.03, sway: rnd() * TURN })));
  return (put, t) => {
    for (const p of puffs) dot(put, LINES.from + mod(p.x + (t ?? 0) * p.pace, 1) * wide, p.y + Math.sin((t ?? 0) * 0.6 + p.sway), 2, "fog");
  };
}

/* ── the outputs ───────────────────────────────────────────────────────── */

export const MOST_OUTS = 4;
/** How far down its keys stand, px. */
export const KEYS_Y = 39;
const [ROUND_S, NEXT_S, SPARK_S] = [5, 0.8, 1.3];
/** Up to four keys side by side. One after the other sends out sparks. */
export function outsArt(id: string, outs: number, w: number): Paint {
  const rnd = seeded(fnv(id));
  const n = Math.min(MOST_OUTS, outs);
  const sparks = many(n, () => many(90, () => ({ a: rnd() * TURN, speed: 20 + rnd() * 50 })));
  return (put, t) => {
    sparks.forEach((all, i) => {
      const x = (w * (i + 0.5)) / n;
      const age = t === null ? SPARK_S : mod(t, ROUND_S) - i * NEXT_S;
      // each one slows down on its way and goes out
      const way = (1 - Math.exp(-2.18 * age)) / 2.18;
      if (age > 0 && age < SPARK_S) for (const s of all) dot(put, x + Math.cos(s.a) * s.speed * way, KEYS_Y + Math.sin(s.a) * s.speed * way, 1.3, "spark", 1 - age / SPARK_S);
      dot(put, x, KEYS_Y, 3.4, "key");
    });
  };
}

/* ── its place by fee ──────────────────────────────────────────────────── */

/** Transactions side by side, each as wide as it weighs. In fractions of the whole. */
export interface Strip {
  bars: readonly { x: number; w: number; rank: number | null; own: boolean; seed: number }[];
  /** Where the next block ends, or null: all of it goes in there, or nobody can say. */
  end: number | null;
}
export function stripOf(rows: readonly QueueRow[], id: string, next = 0): Strip | null {
  const heavy = rows.filter((r) => r.weight);
  const all = heavy.reduce((s, r) => s + (r.weight as number), 0);
  let [at, end] = [0, 0];
  const bars = heavy.map((r, i) => {
    const x = at / all;
    at += r.weight as number;
    if (i < next) end = at / all;
    return { x, w: (r.weight as number) / all, rank: rankOf(r), own: r.txid === id, seed: fnv(r.txid) };
  });
  return bars.some((b) => b.own) ? { bars, end: end > 0 && next < heavy.length ? end : null } : null;
}
/**
 * The pool as the model takes it: block after block, and each by fee. One that was passed over for its weight stands with
 * the block it goes in. Of a cut list that does not hold all of the next block, nobody can say where that ends.
 */
export function poolStrip(a: QueueAnswer, id: string): Strip | null {
  const rows = [...a.rows].sort((x, y) => (x.block ?? Infinity) - (y.block ?? Infinity) || 0);
  const next = rows.filter((r) => r.block === 1 && r.weight).length;
  return stripOf(rows, id, next === a.blocks?.[0]?.txCount ? next : 0);
}
/** Beside the strip, px, and over and under its bars. Where the next block's end is marked, its name stands over them. */
export const STRIP = { side: 6, edge: 8, name: 22 };
/** Each bar with dots that rise in it, the faster the higher its tier. They are each transaction's own, so that a new list moves none of them. */
export function stripArt(s: Strip, w: number, h: number): Paint {
  const { side, edge, name } = STRIP;
  const top = s.end === null ? edge : name;
  const [wide, high] = [w - 2 * side, h - top - edge];
  const bars = s.bars.map((b) => ({ ...b, x: side + b.x * wide, w: b.w * wide }));
  // some 700 in all, by weight, and in each bar one at the least
  const least = bars.length > 350 ? 1 : 2;
  const rising = bars.flatMap((b) => {
    const rnd = seeded(b.seed);
    return many(b.own ? 18 : Math.max(least, Math.round(b.w * 3.4)), () => ({
      x: b.x + rnd() * b.w,
      y: rnd() * high,
      pace: (b.own ? 0.6 : 0.25 + (3 - (b.rank ?? 3)) * 0.35) * (0.2 + rnd() * 0.6) * 60,
      own: b.own,
      ink: (b.own ? "own" : `tier${b.rank ?? "x"}`) as Ink,
    }));
  });
  // its own dots come last, over all others
  rising.sort((a, b) => Number(a.own) - Number(b.own));
  return (put, t) => {
    for (const b of bars) put(b.x, top, b.w, high, (b.own ? "barown" : `bar${b.rank ?? "x"}`) as Ink);
    for (const p of rising) dot(put, p.x, top + mod(p.y - (t ?? 0) * p.pace, high), p.own ? 1.9 : 1.3, p.ink);
    if (s.end !== null) for (let y = 4; y < h - 4; y += 6) put(side + s.end * wide, y, 1, 3, "end");
  };
}

/* ── the receipt ───────────────────────────────────────────────────────── */

/** The square of an unlocked transaction, px: six by six cells, by the first eight characters of its id. */
export const RECEIPT = 48;
export function receiptArt(id: string): Paint {
  const rnd = seeded(parseInt(id.slice(0, 8), 16));
  const cells = many(36, (i) => (rnd() < 0.45 ? { x: 3 + (i % 6) * 7, y: 3 + Math.floor(i / 6) * 7, ink: (rnd() < 0.7 ? "receipt" : "paper") as Ink } : null));
  return (put) => {
    for (const c of cells) if (c) put(c.x, c.y, 6, 6, c.ink);
  };
}

/* ── in words ──────────────────────────────────────────────────────────── */

/** `rings · 2 inputs × 16`. The rings of old transactions can be of several sizes. */
export const ringsName = (rings: readonly number[]): string => (rings.length ? `rings · ${plural(rings.length, "input")} × ${[...new Set(rings)].map(fI).join(", ")}` : "rings");
export const outsName = (outs: number | null): string => (outs === null ? "outputs" : `outputs · ${plural(outs, "one-time key")}`);
/** Whose transactions the strip has. */
export const feeName = (where: "pool" | "block" | null): string => (where ? `fee position · ${where}` : "fee position");
/** `Fee position: 3 of 158 pending`: its place among `rows`, the first of `pool` that are pending, or null for those of its block. */
export function byFeeWords(rows: readonly QueueRow[], id: string, pool: number | null): string {
  const i = rows.findIndex((r) => r.txid === id);
  return `Fee position: ${i < 0 ? DASH : `${fI(i + 1)} of ${fI(pool ?? rows.length)} ${pool === null ? "in its block" : "pending"}`}`;
}
