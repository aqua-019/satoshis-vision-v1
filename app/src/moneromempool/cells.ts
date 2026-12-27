/**
 * moneromempool/cells.ts — what the next block, the payouts, the cadence, the new
 * coins and the nodes show (MM-5, XMRIRISH-20261223-37).
 *
 * Pure, like `model.ts`: `verify-mm-model.mjs` loads it in bare Node, and the
 * component of each cell draws what it decides. `past.ts` is its like for the two
 * cells that live off the recorder's own series.
 *
 * WHAT NOBODY KNOWS IS AN EM-DASH AND IN NO SUM. A bubble, a bar or a step stands for
 * a figure somebody gave. Where there is none, there is none of them.
 */

import { DASH, fClk, fI, fKB, medianOf, type BlockRecRow, type ChainBlock, type FeeRow, type RecordFeed } from "./model.ts";
import { TAIL, coinsOf, fExact, gq, intervalWords } from "./insp.ts";
import { px, type Frame } from "./past.ts";

const within = (x: number): number => Math.max(0, Math.min(1, x));
const total = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/* ══ the next block ═══════════════════════════════════════════════════════ */

/** The ring is full at six minutes. */
const RING_S = 360;
export interface Wait {
  /** Since the newest block, by its miner's clock: `1:24`. */
  elapsed: string;
  /** How far round the ring that is, 0 to 1. */
  ring: number;
  /** It has taken longer than one does on average. */
  late: boolean;
  /** Where on the ring the first of ten blocks has come, and where nine have. Null with nothing to go by. */
  span: readonly [number, number] | null;
  /** Half of all blocks come within this. */
  half: string;
  /** `0:13–4:43`: eight of ten come between the two. */
  most: string;
}
/** `age`: seconds since the newest block. `ref`: seconds a block, the page's mean or the target. */
export function waitOf(age: number | null, ref: number | null): Wait {
  const ends = ref === null ? null : ([gq(1, -1, ref), gq(1, 1, ref)] as const);
  return {
    elapsed: age === null ? DASH : fClk(age),
    ring: age === null ? 0 : within(age / RING_S),
    late: age !== null && ref !== null && age > ref,
    span: ends && [within(ends[0] / RING_S), within(ends[1] / RING_S)],
    half: ref === null ? DASH : fClk(ref * Math.LN2),
    most: ends ? `${fClk(ends[0])}–${fClk(ends[1])}` : DASH,
  };
}

export interface Dial {
  /** Along the dial, 0 at its left end and 1 at twice the median: what waits, and the last block. Null where that is not known. */
  needle: number | null;
  mark: number | null;
  /** `83%`, and `20.6%` */
  pending: string;
  last: string;
}
export function dialOf(pending: number | null, last: number | null, median: number | null): Dial {
  const at = (w: number | null) => (w === null || median === null ? null : within(w / (2 * median)));
  const share = (w: number | null, digits: number) => (w === null || median === null ? DASH : `${((100 * w) / median).toFixed(digits)}%`);
  return { needle: at(pending), mark: at(last), pending: share(pending, 0), last: share(last, 1) };
}

/** Twenty minutes of blocks. */
const BEAT_S = 1_200;
export interface Beat {
  height: number;
  txs: number;
  /** 0 twenty minutes ago, 1 now. */
  x: number;
  /** As the root of its transactions: 1 for a hundred, or for the most there are if that is more. */
  h: number;
}
/** The blocks of the last twenty minutes by their miners' clocks, oldest first. */
export function beatsOf(blocks: readonly ChainBlock[], now: number): readonly Beat[] {
  const all = blocks.flatMap((b) => (b.timestamp === null || now - b.timestamp > BEAT_S ? [] : [{ height: b.height, txs: b.txs, age: now - b.timestamp }]));
  const most = Math.max(100, ...all.map((b) => b.txs));
  return all.map(({ height, txs, age }) => ({ height, txs, x: within(1 - age / BEAT_S), h: Math.sqrt(txs / most) })).reverse();
}

/* ══ the payouts ══════════════════════════════════════════════════════════ */

/**
 * The newest recorded block that pays more than two outputs: a pool that pays its miners in the block itself.
 *
 * THE RECORD GOES BY HEIGHTS, and its row stays when another block takes that height. So `own` is asked first: how many
 * outputs the block pays that stands there now, as far as somebody has read it.
 */
export function payoutBlock(rec: RecordFeed<BlockRecRow> | null, own: (height: number) => number | null = () => null): { height: number; payouts: number } | null {
  let at: { height: number; payouts: number } | null = null;
  for (const { height, payouts } of rec?.rows.values() ?? []) {
    if (payouts === null || payouts <= 2 || height <= (at?.height ?? 0)) continue;
    const n = own(height) ?? payouts;
    if (n > 2) at = { height, payouts: n };
  }
  return at;
}

/** Five decimals, and more where that would leave fewer than three figures: `0.00951`, `0.000342`. */
export const fPay = (p: number): string => (p ? (p / 1e12).toFixed(Math.min(12, Math.max(5, 15 - String(p).length))) : "0");

export interface Bubble {
  /** Its place among the outputs, from 0. */
  i: number;
  amount: number;
  x: number;
  y: number;
  r: number;
}
export interface Cluster {
  /** The biggest first. */
  bubbles: readonly Bubble[];
  w: number;
  h: number;
}
/** How much of a middling bubble is left free around each. */
const ROOM = 0.09;
const PART = 64;
/** The payouts, the biggest first. */
export const bySize = (amounts: readonly number[]): readonly { i: number; amount: number }[] =>
  amounts.map((amount, i) => ({ i, amount })).sort((a, b) => b.amount - a.amount || a.i - b.i);
/**
 * One bubble per payout, its AREA by its amount, the biggest in the middle. `wider`: how much wider than high it grows.
 *
 * Each one is laid against two that lie at the rim of what is there, where that is nearest
 * to the middle, and the rim is walked for one that is in the way: the front chain of Wang
 * et al., "Visualization of large hierarchical data by circle packing" (2006), which
 * d3-hierarchy's `packSiblings` walks in the same way. So no two overlap, nothing is left to
 * chance, and the same payouts always give the same picture.
 *
 * It pauses after every `PART` bubbles, for whoever lays them to let the page go on, and returns the whole at the end.
 */
export function* packing(amounts: readonly number[], wider: number): Generator<undefined, Cluster> {
  interface Node extends Bubble {
    next: Node;
    prev: Node;
  }
  const room = ROOM * Math.sqrt(total(amounts) / Math.max(1, amounts.length));
  // while they are laid, each has its room around it
  const all = bySize(amounts).map(({ i, amount }) => ({ i, amount, x: 0, y: 0, r: Math.sqrt(amount) + room }) as Node);
  const far = (a: Node) => {
    // between it and the next one at the rim, by the bigger one's share
    const { next: b, r } = a;
    const x = (a.x * b.r + b.x * r) / (r + b.r);
    const y = (a.y * b.r + b.y * r) / (r + b.r);
    return x * x + y * y * wider * wider;
  };
  const clash = (a: Node, b: Node) => a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y) > 1e-6 * (a.r + b.r);
  /** Lays `c` against `a` and `b`, on the outer side. */
  const lay = (c: Node, a: Node, b: Node) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const along = ((a.r + c.r) ** 2 - (b.r + c.r) ** 2 + d * d) / (2 * d);
    const off = Math.sqrt(Math.max(0, (a.r + c.r) ** 2 - along * along));
    c.x = a.x + (dx * along + dy * off) / d;
    c.y = a.y + (dy * along - dx * off) / d;
  };
  const join = (a: Node, b: Node) => {
    a.next = b;
    b.prev = a;
  };
  const [first, second] = all;
  if (second) {
    first.x = -second.r;
    second.x = first.r;
    join(first, second);
    join(second, first);
    let a = first;
    for (let k = 2; k < all.length; ) {
      const b = a.next;
      const c = all[k];
      lay(c, a, b);
      // from both ends of the gap outwards, whichever is less far along the rim
      let fore = b.next;
      let back = a.prev;
      let ahead = b.r;
      let behind = a.r;
      let hit = false;
      do {
        if (ahead <= behind) {
          if ((hit = clash(fore, c))) join(a, fore);
          ahead += fore.r;
          fore = fore.next;
        } else {
          if ((hit = clash(back, c))) join((a = back), b);
          behind += back.r;
          back = back.prev;
        }
      } while (!hit && fore !== back.next);
      if (hit) continue;
      join(a, c);
      join(c, b);
      k++;
      // the next one goes where the rim is nearest to the middle
      for (let n = c.next; n !== c; n = n.next) if (far(n) < far(a)) a = n;
      if (k % PART === 0) yield;
    }
  }
  const left = Math.min(0, ...all.map((c) => c.x - c.r));
  const top = Math.min(0, ...all.map((c) => c.y - c.r));
  return {
    bubbles: all.map(({ i, amount, x, y, r }) => ({ i, amount, x: x - left, y: y - top, r: r - room })),
    w: Math.max(0, ...all.map((c) => c.x + c.r)) - left,
    h: Math.max(0, ...all.map((c) => c.y + c.r)) - top,
  };
}
/** How much wider than high the cluster for a box of `w` × `h` px grows. By steps of a quarter, so that a window that is drawn wider does not have it laid anew at every pixel. */
export const widerOf = (w: number, h: number): number => Math.max(0.5, Math.min(2.5, Math.round((4 * w) / h) / 4));
/** The cluster in a box of `w` × `h` px, `edge` px from its sides: how much bigger it is there, and where it starts. */
export function clusterIn(c: Cluster, w: number, h: number, edge: number): { k: number; x: number; y: number } {
  const k = Math.min((w - 2 * edge) / c.w, (h - 2 * edge) / c.h);
  return { k, x: (w - k * c.w) / 2, y: (h - k * c.h) / 2 };
}
const circle = (x: number, y: number, r: number): string => `M${px(x - r)} ${px(y)}a${px(r)} ${px(r)} 0 1 0 ${px(2 * r)} 0a${px(r)} ${px(r)} 0 1 0 ${px(-2 * r)} 0Z`;
export const bubblePath = (b: Bubble, at: { k: number; x: number; y: number }): string => circle(at.x + at.k * b.x, at.y + at.k * b.y, at.k * b.r);
/** Four shades, by the root of the amount: 0 is for the biggest. */
export const shadeOf = (amount: number, most: number): number => Math.min(3, Math.floor(4 * (1 - Math.sqrt(amount / most))));

/** The bubble at a point, or the nearest one within `near`. */
export function bubbleAt({ bubbles }: Cluster, x: number, y: number, near: number): Bubble | undefined {
  let at: Bubble | undefined;
  let least = near;
  for (const b of bubbles) {
    const d = Math.hypot(b.x - x, b.y - y) - b.r;
    if (d < least) [at, least] = [b, d];
  }
  return at;
}

/* ══ the cadence ══════════════════════════════════════════════════════════ */

export interface Gap {
  height: number;
  /** Seconds since the block before it, by the two miners' clocks: under 0 where its own is the one behind. */
  s: number | null;
}
/** What each block of the list took, oldest first. */
export const gapsOf = (blocks: readonly ChainBlock[]): readonly Gap[] =>
  blocks
    .slice(0, -1)
    .map(({ height, timestamp }, i) => {
      const before = blocks[i + 1];
      return { height, s: timestamp === null || before.timestamp === null || before.height !== height - 1 ? null : timestamp - before.timestamp };
    })
    .reverse();
/** `2:14`, `−0:12` */
export const fGap = (s: number | null): string => intervalWords(s, 0);
/** `block 3,834,278 · 2:14 after the one before` */
export const gapWords = ({ height, s }: Gap): string =>
  `block ${fI(height)} · ${fGap(s)} ${s === null ? "since the one before" : s < 0 ? "· its clock is behind that of the one before" : "after the one before"}`;

/** Past five minutes a wait is a long one. */
export const LONG_S = 300;
/** The band is that of the last thirty. */
const BAND_OF = 30;
export interface Cadence {
  /** How many of them are known. */
  known: number;
  /** The top of the scale, s: six minutes, or the longest. */
  top: number;
  median: number | null;
  mean: number | null;
  longest: number | null;
  over: number | null;
  /** The mean of the last thirty, and twice its standard error. */
  band: { mean: number; within: number } | null;
}
const meanOf = (xs: readonly number[]): number => total(xs) / xs.length;
export function cadenceOf(gaps: readonly Gap[]): Cadence {
  const s = gaps.flatMap((g) => (g.s === null ? [] : [g.s]));
  if (!s.length) return { known: 0, top: RING_S, median: null, mean: null, longest: null, over: null, band: null };
  const longest = Math.max(...s);
  const last = s.slice(-BAND_OF);
  const mean = meanOf(last);
  const sd = Math.sqrt(total(last.map((x) => (x - mean) ** 2)) / (BAND_OF - 1));
  return {
    known: s.length,
    top: Math.max(RING_S, longest),
    median: medianOf(s),
    mean: meanOf(s),
    longest,
    over: s.filter((x) => x > LONG_S).length,
    band: last.length < BAND_OF ? null : { mean, within: (2 * sd) / Math.sqrt(BAND_OF) },
  };
}

export interface BarsArt {
  /** Those of up to five minutes, and the longer ones. */
  short: string;
  long: string;
  /** How wide a block's place is. */
  each: number;
  y(s: number): number;
}
/** A place for each block, the newest on the right. One whose clock is behind has no bar in it, and neither has one that nobody knows. */
export function barsArt(gaps: readonly Gap[], top: number, f: Frame): BarsArt {
  const each = (f.x1 - f.x0) / Math.max(1, gaps.length);
  const wide = Math.max(1, each - 1.5);
  const y = (s: number) => f.y1 - (s / top) * (f.y1 - f.y0);
  const bar = (g: Gap, i: number) => `M${px(f.x0 + (i + 0.5) * each - wide / 2)} ${px(f.y1)}V${px(y(g.s as number))}h${px(wide)}V${px(f.y1)}Z`;
  const of = (long: boolean) => gaps.map((g, i) => (g.s !== null && g.s > 0 && g.s > LONG_S === long ? bar(g, i) : "")).join("");
  return { short: of(false), long: of(true), each, y };
}

/* ══ the new coins ════════════════════════════════════════════════════════ */

const STAIRS = 30;
export interface Step extends Gap {
  /** What the block made anew, and what its miner gave up for its size, piconero. Null where nobody recorded its fees, or they do not fit it. */
  made: { coins: number; lost: number } | null;
}
export interface Stairs {
  /** Oldest first. */
  steps: readonly Step[];
  /** What the counted ones made and gave up together, and how many those are. */
  coins: number;
  lost: number;
  counted: number;
}
/** The last thirty blocks. `median`: the weight past which a block costs its miner. */
export function stairsOf(blocks: readonly (ChainBlock & { reward: number })[], fees: RecordFeed<FeeRow> | null, median: number | null): Stairs {
  const reward = new Map(blocks.map((b) => [b.height, b] as const));
  const steps = gapsOf(blocks)
    .slice(-STAIRS)
    .map((g): Step => {
      const b = reward.get(g.height);
      return { ...g, made: b ? coinsOf(Math.round(b.reward * 1e12) || null, fees?.rows.get(g.height)?.fees ?? null, median !== null && b.sizeKB * 1000 > median) : null };
    });
  const made = steps.flatMap((s) => s.made ?? []);
  return { steps, coins: total(made.map((m) => m.coins)), lost: total(made.map((m) => m.lost)), counted: made.length };
}
export interface StairsArt {
  /** Each tread is as long as the wait, each riser as high as the coins. */
  line: string;
  /** The same, closed along the ground. */
  under: string;
  /** For a block nobody recorded the fees of: its whole step, from the ground up to where a block's coins usually lead. The stairs themselves do not rise there. */
  unknown: readonly { height: number; x: number; y: number; w: number; h: number }[];
  /** Where each block's riser stands, px. */
  at: readonly number[];
  /** Up to where they lead. */
  y: number;
}
/** How wide and high a step without a riser is at least, px: a block can come seconds after the one before it, and the first steps lie close to the ground. */
const LEAST_W = 6;
const LEAST_H = 20;
export function stairsArt({ steps, coins }: Stairs, f: Frame): StairsArt {
  const long = steps.map((s) => Math.max(0, s.s ?? 0));
  const all = Math.max(1, total(long));
  // the scale has room for one step more, so that one without its fees has a place at the top as well
  const up = (f.y1 - f.y0) / (coins + TAIL);
  let x = f.x0;
  let y = f.y1;
  let line = `M${px(x)} ${px(y)}`;
  const at = long.map((s) => (x += (s / all) * (f.x1 - f.x0)));
  const unknown: StairsArt["unknown"][number][] = [];
  steps.forEach(({ height, made }, i) => {
    line += `H${px(at[i])}`;
    if (made) line += `V${px((y -= made.coins * up))}`;
    else {
      const w = Math.max(LEAST_W, at[i] - (at[i - 1] ?? f.x0));
      const top = Math.min(y - TAIL * up, f.y1 - LEAST_H);
      unknown.push({ height, x: Math.max(f.x0, at[i] - w), y: top, w, h: f.y1 - top });
    }
  });
  return { line, under: `${line}V${px(f.y1)}Z`, unknown, at, y };
}

/** `block 3,834,278 · +0.599703407333 XMR · forfeited 0.000296592667 XMR · after 2:03` */
export const stepWords = ({ height, s, made }: Step): string =>
  `block ${fI(height)} · ${made ? `+${fExact(made.coins)} XMR${made.lost ? ` · forfeited ${fExact(made.lost)} XMR` : ""}` : `${DASH} XMR, its fees are not recorded`} · after ${fGap(s)}`;

/* ══ the nodes ════════════════════════════════════════════════════════════ */

export interface NodeFacts {
  /** The site's own read of `/api/xmr/network` has answered at least once. */
  read: boolean;
  synchronized: boolean;
  databaseSize: number;
  altBlocksCount: number;
  /** "" from a node that does not say it. */
  version: string;
  majorVersion: number;
  /** Slow to fastest, piconero a byte of weight. */
  feeTiers: readonly number[];
  blockWeightMedian: number;
  blockWeightLimit: number;
  /** What is pending, its weight, and `read in part` where it is a part. Null without a usable pool list. */
  pool: { txs: number; weight: number | null; part: string } | null;
  /** Why there is none, "" when there is one. */
  unlisted: string;
  mean: { s: number; of: number } | null;
}
export interface NodeRow {
  key: "sync" | "database" | "alternative" | "pool" | "floor" | "median" | "mean" | "protocol" | "software" | "peers";
  label: string;
  value: string;
  note?: string;
}
const HIDDEN = "hidden";
/**
 * WHAT A PUBLIC NODE KEEPS TO ITSELF READS `hidden`, NEVER 0. One that is open to strangers
 * (`--restricted-rpc`) leaves its version empty, answers 0 for its peers and for the other
 * blocks it knows, and rounds its database up. So where there is no version, that 0 counts
 * nothing.
 */
export function nodeRows(n: NodeFacts): readonly NodeRow[] {
  const got = (ok: boolean, words: () => string) => (n.read && ok ? words() : DASH);
  const kb = (w: number) => (w > 0 ? `${fKB(w)} KB` : DASH);
  return [
    { key: "sync", label: "synced", value: got(true, () => (n.synchronized ? "yes" : "no")) },
    { key: "database", label: "database", value: got(n.databaseSize > 0, () => `${(n.databaseSize / 1e9).toFixed(1)} GB`), note: n.read && n.databaseSize > 0 && !n.version ? "rounded up" : undefined },
    { key: "alternative", label: "alternative blocks", value: got(true, () => (n.version ? fI(n.altBlocksCount) : HIDDEN)) },
    { key: "pool", label: "pool", value: n.pool ? `${fI(n.pool.txs)} tx` : DASH, note: n.pool ? `${n.pool.weight === null ? DASH : `${fKB(n.pool.weight)} KB`}${n.pool.part && ` · ${n.pool.part}`}` : n.unlisted },
    { key: "floor", label: "fee floor", value: n.feeTiers.length ? `${fI(n.feeTiers[0])} pcn/wt` : DASH },
    { key: "median", label: "median and limit", value: got(true, () => `${kb(n.blockWeightMedian)}, ${kb(n.blockWeightLimit)}`) },
    { key: "mean", label: "mean interval", value: n.mean ? fClk(n.mean.s) : DASH, note: n.mean ? `over ${fI(n.mean.of)} blocks` : undefined },
    { key: "protocol", label: "protocol version", value: got(n.majorVersion > 0, () => `v${n.majorVersion}`) },
    { key: "software", label: "software", value: got(true, () => n.version || HIDDEN) },
    { key: "peers", label: "peers", value: HIDDEN },
  ];
}
