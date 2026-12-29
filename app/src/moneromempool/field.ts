/**
 * moneromempool/field.ts — the arithmetic of the projected-block cell (MM-2,
 * XMRIRISH-20261221-31): what is drawn, where each piece sits, which
 * transactions fly when a block arrives, and every word the cell prints.
 *
 * Pure: no DOM, no clock, no network, so `verify-mm-model.mjs` loads it in bare
 * Node and checks it against its own arithmetic. `Field.tsx` paints what this
 * file decides and decides nothing itself.
 *
 * ONE DRAWN SET FOR ALL THREE FACES. Rows are ordered by projected block, then
 * by the order they came in, and taken from the front while they fit under the
 * model's own limit. That order is not the fee order: the queue model skips a
 * transaction that does not fit block 1, so a row of block 2 can pay more than
 * the last rows of block 1, and drawing by fee would seat it inside the block
 * it is not in.
 *
 * The median and the limit are always the MODEL's (`medianWeight`,
 * `maxWeight`), never constants; the mockup's were its replay's.
 *
 * WHAT LEFT WAITS (MM-3, XMRIRISH-20261222-32). A block takes its transactions out
 * of the queue answer seconds before the page hears of the block. Until a block's
 * own list says which ones it mined, they keep their seats: `waitingSet`. How long,
 * when two blocks come together, is `waitOver` (MM-4, XMRIRISH-20261222-36).
 */

import { DASH, TIER_LABELS, blockName, fI, fKB, pendingWeight, tierRank, type QueueAnswer } from "./model.ts";

/** Weight units one grain stands for. */
export const GRAIN_WEIGHT = 100;
/** Columns in the tiles face; the first half is the median, so a column is 1/20 of it. */
export const TILE_COLS = 40;
/** How long a transaction that left waits at its seat, and how long a block can still claim it. */
export const REMEMBER_MS = 60_000;
/** Inside the vessel: room for the mouth above, a hair on the other sides. */
export const PAD = { l: 8, r: 14, t: 26, b: 8 } as const;
/** A label's box in the vessel, px. */
export const LABEL_H = 18;
/** Below this width the tiles' labels do not fit side by side. */
export const NARROW_W = 440;

export const grainsOf = (weight: number): number => Math.max(1, Math.round(weight / GRAIN_WEIGHT));

/** FNV-1a over the string's char codes: every seeded position and the layout's hash. */
export function fnv(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* ── the drawn set ─────────────────────────────────────────────────────── */

export interface DrawnTx {
  id: string;
  weight: number;
  rate: number | null;
  /** 0 is the highest fee tier, 3 the lowest; null when the answer names none. */
  rank: number | null;
  block: number | null;
  /** The first seat, counted from the bottom of the vessel, and how many. */
  start: number;
  n: number;
  /** The weight below it: where its tile begins. */
  off: number;
  /** It is no longer in the newest answer, and no block's list has explained that yet. */
  waits?: true;
}

export interface Drawn {
  txs: DrawnTx[];
  weight: number;
  /** Seats up to the last grain. */
  grains: number;
  /** Grains of block 1, or null when the list was cut before block 1 ended, or while anything waits. */
  nextGrains: number | null;
  median: number;
  limit: number;
  /** What the model holds and the vessel does not. `unlisted`: the API's list
   *  ended before the collar was reached, so it is the list that ran out. */
  rest: { txs: number; weight: number; unlisted: boolean };
}

/** Null when the answer has no model: with no limit there is no vessel to fill. */
export function drawnSet(a: QueueAnswer): Drawn | null {
  if (!a.model || !a.blocks || !a.beyond) return null;
  const { medianWeight: median, maxWeight: limit } = a.model;
  const order = a.rows
    .filter((r) => r.weight !== null && r.weight > 0)
    .sort((x, y) => (x.block ?? Infinity) - (y.block ?? Infinity) || 0);
  const txs: DrawnTx[] = [];
  let weight = 0;
  let grains = 0;
  let next = 0;
  let nextGrains = 0;
  for (const r of order) {
    const w = r.weight as number;
    if (weight + w > limit) break;
    const n = grainsOf(w);
    txs.push({ id: r.txid, weight: w, rate: r.rate, rank: r.tier === null ? null : tierRank(r.tier), block: r.block, start: grains, n, off: weight });
    weight += w;
    grains += n;
    if (r.block === 1) {
      next++;
      nextGrains = grains;
    }
  }
  const all = a.blocks.reduce((s, b) => ({ txs: s.txs + b.txCount, weight: s.weight + b.weight }), {
    txs: a.beyond.txCount,
    weight: a.beyond.weight,
  });
  return {
    txs,
    weight,
    grains,
    nextGrains: next >= a.blocks[0].txCount ? nextGrains : null,
    median,
    limit,
    rest: {
      txs: Math.max(0, all.txs - txs.length),
      weight: Math.max(0, all.weight - weight),
      unlisted: a.truncated && txs.length === order.length,
    },
  };
}

/**
 * `d` with the transactions that left it still where they stood.
 *
 * Each of `left` keeps its seats and its weight. The answer's rows are seated
 * around them in their own order, and one that does not fit below the next of
 * `left` goes above it. So a row that nothing displaced stays where it was, and
 * nothing is lifted over a transaction it would not touch.
 *
 * Nothing stands past the collar, so the vessel keeps its grid. When two of
 * `left` claim the same seats, which takes two layouts that were never on show
 * together, only the lower one waits.
 */
export function waitingSet(d: Drawn, left: readonly DrawnTx[]): Drawn {
  const top = Math.max(Math.ceil(d.limit / GRAIN_WEIGHT), d.grains);
  const fits = (t: DrawnTx, seat: number, off: number) => seat + t.n <= top && off + t.weight <= d.limit;
  let seat = 0;
  let off = 0;
  const over = (t: DrawnTx) => {
    seat = t.start + t.n;
    off = t.off + t.weight;
  };
  const stay: DrawnTx[] = [];
  for (const t of [...left].sort((a, b) => a.start - b.start)) {
    if (t.start < seat || t.off < off || !fits(t, t.start, t.off)) continue;
    stay.push({ ...t, waits: true });
    over(t);
  }
  if (!stay.length) return d;

  const txs: DrawnTx[] = [];
  let weight = 0;
  let rows = 0;
  let k = 0;
  seat = 0;
  off = 0;
  const pass = () => {
    txs.push(stay[k]);
    over(stay[k++]);
  };
  for (const t of d.txs) {
    while (k < stay.length && (seat + t.n > stay[k].start || off + t.weight > stay[k].off)) pass();
    if (!fits(t, seat, off)) break;
    const at = { ...t, start: seat, off };
    txs.push(at);
    over(at);
    weight += t.weight;
    rows++;
  }
  while (k < stay.length) pass();
  return {
    ...d,
    txs,
    weight,
    grains: seat,
    nextGrains: null,
    rest: { txs: d.rest.txs + d.txs.length - rows, weight: d.rest.weight + d.weight - weight, unlisted: d.rest.unlisted && rows === d.txs.length },
  };
}

/** What the page knows about the blocks that may hold what has left. */
export interface Blocks {
  /** The newest answer's `tip`: there may be a block the page has not heard of yet. */
  tip: number | null;
  newest: number | null;
  /** Up to this height every block's list has come, has failed, or is not going to be read. */
  settled: number | null;
}
/** Whether a list is still to come that could name what left. Null when no answer says how far the chain is. */
const listToCome = (b: Blocks): boolean | null => (b.tip === null ? null : (b.settled ?? 0) < Math.max(b.tip, b.newest ?? 0));

/** One that left the pool. */
export interface Left {
  /** When, ms. */
  at: number;
  /** The newest block the page knew of then. */
  known: number | null;
  /** Another answer has come since the first one without it. */
  later: boolean;
}
/**
 * Whether nothing can explain any more why `x` left. A list ends the wait of its
 * own transactions only (`flightList`); the others wait for the lists of all blocks
 * the newest answer knows of. The pool and the tip can come from two nodes, and the
 * second may be behind, so the first answer without `x` does not decide.
 *
 * Where no answer names a tip, the lists of all blocks since it left decide, and
 * only the minute where the page did not know the newest block then.
 */
export function waitOver(x: Left, b: Blocks, now: number): boolean {
  if (now - x.at > REMEMBER_MS) return true;
  if (b.tip === null) return x.known !== null && b.settled !== null && b.settled > x.known && b.settled >= (b.newest ?? 0);
  return x.later && !listToCome(b);
}

/**
 * The seat at which a transaction of a tier would join: before the first row that
 * comes after it, by block and then by rate. Null when the drawn set ends before
 * that place, so there is no level to show.
 */
export function joinSeat(d: Drawn, tier: { rate: number; block: number | null }): number | null {
  const b = tier.block ?? Infinity;
  const next = d.txs.find((t) => !t.waits && ((t.block ?? Infinity) > b || (t.block === tier.block && (t.rate ?? 0) < tier.rate)));
  return next ? next.start : d.rest.txs ? null : d.grains;
}

/* ── the block face: seats ─────────────────────────────────────────────── */

export interface Geometry {
  w: number;
  h: number;
  /** The grain field inside the padding. */
  fw: number;
  fh: number;
  pitch: number;
  /** The drawn square. */
  g: number;
  cols: number;
  /** Rows up to the lip (the median) and the collar (the limit). */
  lipRows: number;
  colRows: number;
  lipY: number;
  colY: number;
}

/** A seated grain's strength: faint at the floor, full under the collar, in five
 *  steps, and every other transaction a step fainter, so neighbours read apart. */
export function strengthOf(geo: Geometry, start: number, seat: number): number {
  const up = Math.min(1, (Math.floor(seat / geo.cols) + 0.5) / (geo.colRows || 1));
  return 0.96 - 0.11 * Math.min(4, Math.min(4, Math.floor((1 - up) * 5)) + (start & 1));
}

/**
 * The mockup's sizing, then narrowed until everything fits. Its smallest pitch,
 * 4, puts a full vessel's top rows outside a phone-sized one, so below that the
 * pitch falls by halves. `grains` is asked for because a grain is a rounding:
 * many light transactions can need a few more seats than the limit's own.
 */
export function geometryOf(w: number, h: number, median: number, limit: number, grains = 0): Geometry {
  const fw = Math.max(20, w - PAD.l - PAD.r);
  const fh = Math.max(20, h - PAD.t - PAD.b);
  const full = Math.ceil(limit / GRAIN_WEIGHT);
  let pitch = Math.max(4, Math.min(9, Math.floor(Math.sqrt((fw * 0.86 * fh) / full))));
  const colsAt = (p: number) => Math.max(8, Math.floor(fw / p));
  // a label's height is kept clear above the collar
  while (pitch > 1 && (Math.ceil(full / colsAt(pitch)) * pitch > fh - LABEL_H - 2 || Math.ceil(grains / colsAt(pitch)) * pitch > fh)) pitch -= 0.5;
  const cols = colsAt(pitch);
  const lipRows = Math.ceil(median / GRAIN_WEIGHT / cols);
  const colRows = Math.ceil(full / cols);
  const base = PAD.t + fh;
  return { w, h, fw, fh, pitch, g: Math.max(pitch > 2 ? 2 : 1, pitch - 2), cols, lipRows, colRows, lipY: base - lipRows * pitch, colY: base - colRows * pitch };
}

/** Seat `i`: rows from the bottom, alternating direction, so neighbours in the queue stay neighbours. */
export function seatOf(geo: Geometry, i: number): { row: number; col: number; x: number; y: number } {
  const row = Math.floor(i / geo.cols);
  const c = i - row * geo.cols;
  const col = row % 2 === 0 ? c : geo.cols - 1 - c;
  return { row, col, x: PAD.l + col * geo.pitch + geo.pitch / 2, y: PAD.t + geo.fh - (row + 1) * geo.pitch + geo.pitch / 2 };
}

/** The drawn transaction under a point of the block face, or null. */
export function txAtSeat(geo: Geometry, d: Drawn, x: number, y: number): DrawnTx | null {
  const col = Math.floor((x - PAD.l) / geo.pitch);
  const row = Math.floor((PAD.t + geo.fh - y) / geo.pitch);
  if (col < 0 || col >= geo.cols || row < 0) return null;
  const s = row * geo.cols + (row % 2 === 0 ? col : geo.cols - 1 - col);
  return d.txs.find((t) => s >= t.start && s < t.start + t.n) ?? null;
}

/**
 * Rows that block 1 fills, when they end more than one row away from the lip;
 * null when the lip already says it, when block 1 is empty, or when the list
 * was cut before block 1 ended. The lip is the median, not the cut: a block may
 * be heavier when its fees pay for it.
 */
export function nextEndRows(geo: Geometry, d: Drawn): number | null {
  if (!d.nextGrains) return null;
  const rows = Math.ceil(d.nextGrains / geo.cols);
  return Math.abs(rows - geo.lipRows) > 1 ? rows : null;
}

/** Where the vessel's labels stand (top edge, px), so that no two share a line. */
export function labelTops(geo: Geometry, endRows: number | null): { lip: number; collar: number; rest: number; end: number | null; endY: number | null } {
  const above = (y: number) => y - LABEL_H - 2;
  const below = (y: number) => y + 3;
  const collar = below(geo.colY);
  const rest = above(geo.colY);
  if (endRows === null) return { lip: above(geo.lipY), collar, rest, end: null, endY: null };
  const endY = PAD.t + geo.fh - endRows * geo.pitch;
  if (endY < geo.lipY) {
    // block 1 is heavier than the median: its label above, the lip's below
    const clear = above(endY) >= collar + LABEL_H;
    return { lip: below(geo.lipY), collar, rest, end: clear ? above(endY) : Math.max(below(endY), collar + LABEL_H), endY };
  }
  return { lip: above(geo.lipY), collar, rest, end: endY - geo.lipY >= LABEL_H + 4 ? above(endY) : below(endY), endY };
}

/* ── the tiles face: columns ───────────────────────────────────────────── */

/** One rectangle of a tile: `y` and `h` in weight units down column `col`. */
export interface TilePart {
  tx: number;
  col: number;
  y: number;
  h: number;
}

/** The drawn set poured down columns of 1/20 median, highest fee first. */
export function tileParts(d: Drawn): TilePart[] {
  const deep = d.median / (TILE_COLS / 2);
  const out: TilePart[] = [];
  d.txs.forEach((t, tx) => {
    const end = t.off + t.weight;
    for (let at = t.off, col = Math.floor((at + 1e-6) / deep); end - at > 1e-6 && col < TILE_COLS; col++) {
      const h = Math.min(end, (col + 1) * deep) - at;
      out.push({ tx, col, y: at - col * deep, h });
      at += h;
    }
  });
  return out;
}

/* ── what flies ────────────────────────────────────────────────────────── */

/**
 * The transactions that fly to the new slab: ids the block really mined
 * (`mined`, its own list) that the field shows or still remembers. An id the
 * field never had is not invented, and one that merely left the pool is not in
 * the list.
 */
export function flightList(
  mined: readonly string[],
  shown: { has(id: string): boolean },
  left: ReadonlyMap<string, { at: number }>,
  now: number,
): string[] {
  const out = new Set<string>();
  for (const raw of mined) {
    const id = raw.toLowerCase();
    const was = left.get(id);
    if (shown.has(id) || (was && now - was.at <= REMEMBER_MS)) out.add(id);
  }
  return [...out];
}

/* ── the hash ──────────────────────────────────────────────────────────── */

/** Names one layout: the grid, then every transaction's id, tier, first seat and grains. */
export function layoutHash(geo: Geometry, d: Drawn): string {
  return fnv(`${geo.pitch}/${geo.cols}|` + d.txs.map((t) => `${t.id}:${t.rank ?? "-"}:${t.start}:${t.n}`).join("|"))
    .toString(16)
    .padStart(8, "0");
}

/* ── the marks of the tracked transactions ─────────────────────────────── */

/** A mark's line in the block face, px: what keeps two numbers apart. */
export const MARK_H = 14;

/** Tops for numbers that want to stand level with `ys`: moved no further than keeps them apart, between `lo` and `hi`. */
export function markTops(ys: readonly number[], lo: number, hi: number): number[] {
  const out = ys.map(() => 0);
  const by = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b]);
  let at = lo;
  for (const i of by) {
    out[i] = Math.max(at, ys[i] - MARK_H / 2);
    at = out[i] + MARK_H;
  }
  let end = hi;
  for (const i of by.reverse()) {
    out[i] = Math.min(out[i], end - MARK_H);
    end = out[i];
  }
  return out;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const apart = (a: Box, b: Box, gap: number): boolean => a.x + a.w + gap <= b.x || b.x + b.w + gap <= a.x || a.y + a.h + gap <= b.y || b.y + b.h + gap <= a.y;

/**
 * A free place for a label of `w` × `h` beside a point: clear of the point's ring
 * and of every box in `taken`, inside `area`. Right of it, left of it, then
 * further up and down on both sides, `most` places at the most. Null when nothing
 * is free.
 *
 * `last` is where the label stood before. It goes nearer only when there is plenty
 * of room, so a label does not flutter while its point drifts.
 */
export function placeBeside(at: { x: number; y: number }, w: number, h: number, taken: readonly Box[], area: Box, last = 0, most = Infinity): { box: Box; k: number } | null {
  const boxAt = (k: number): Box => {
    const i = k >> 1;
    return { x: k % 2 ? at.x - 21 - w : at.x + 21, y: at.y - h / 2 + Math.ceil(i / 2) * (i % 2 ? -10 : 10), w, h };
  };
  const free = (k: number, gap: number): boolean => {
    const b = boxAt(k);
    return b.x >= area.x && b.y >= area.y && b.x + w <= area.x + area.w && b.y + h <= area.y + area.h && taken.every((t) => apart(t, b, gap));
  };
  const all = Math.min(most, 2 * (2 * Math.ceil(area.h / 10) + 1));
  for (let k = 0; k < Math.min(last, all); k++) if (free(k, 12)) return { box: boxAt(k), k };
  if (last < all && free(last, 2)) return { box: boxAt(last), k: last };
  for (let k = 0; k < all; k++) if (free(k, 2)) return { box: boxAt(k), k };
  return null;
}

/** What the grains of a transaction cover: the part of a row, the ends of two that meet at an edge, or whole rows. */
export function runBox(geo: Geometry, t: { start: number; n: number }): Box {
  const a = seatOf(geo, t.start), b = seatOf(geo, t.start + t.n - 1);
  const wide = geo.cols * geo.pitch, half = geo.pitch / 2;
  // the rows run to and fro, so two of them meet at the right edge or at the left one
  const rows = b.row - a.row, atRight = a.row % 2 === 0;
  const from = rows > 1 || (rows === 1 && !atRight) ? PAD.l : Math.min(a.x, b.x) - half;
  const to = rows > 1 || (rows === 1 && atRight) ? PAD.l + wide : Math.max(a.x, b.x) + half;
  return { x: from, y: b.y - half, w: to - from, h: a.y - b.y + geo.pitch };
}

/**
 * A free place for a word of `w` × `h` at what it names, `own`: right of it, left
 * of it, over it, under it, then up to two lines further off. Inside `area` and
 * clear of every box in `taken`. Null when nothing is free that close.
 */
export function placeAt(own: Box, w: number, h: number, taken: readonly Box[], area: Box): Box | null {
  const x = Math.max(area.x, Math.min(area.x + area.w - w, own.x + (own.w - w) / 2)), mid = own.y + (own.h - h) / 2;
  const spots = [[own.x + own.w + 4, mid], [own.x - 4 - w, mid]];
  for (let k = 0; k < 3; k++) spots.push([x, own.y - 4 - h - k * (h + 2)], [x, own.y + own.h + 4 + k * (h + 2)]);
  for (const [left, top] of spots) {
    const b = { x: left, y: top, w, h };
    if (left >= area.x && top >= area.y && left + w <= area.x + area.w && top + h <= area.y + area.h && taken.every((t) => apart(t, b, 2))) return b;
  }
  return null;
}

/* ── the words ─────────────────────────────────────────────────────────── */

export type Face = "block" | "storm" | "tiles";
export const FACES: readonly Face[] = ["block", "storm", "tiles"];

export function restWords(d: Drawn): string {
  if (!d.rest.txs) return "";
  return `+${fKB(d.rest.weight)} KB ${d.rest.unlisted ? "not listed" : "past the collar"} · ${fI(d.rest.txs)} tx`;
}

/** The word beside the switch. `null` while there is nothing to draw. */
export function stateWord(s: { drawn: boolean; face: Face; reduced: boolean; drawable: boolean; moving: boolean }): string | null {
  if (!s.drawn) return null;
  if (s.face === "tiles") return "tiles · fee order";
  if (s.reduced) return "still · reduced motion";
  if (!s.drawable) return "paused · off-screen";
  return s.moving ? "pouring" : "still · settled";
}

/** The same word while `n` transactions wait: `took` when the node already has a block that the page has not. */
export const waitWords = (n: number, took: boolean): string => (took ? `a block took ${fI(n)} · waiting for it` : `${fI(n)} left · waiting for the block`);
/** …and "" when every list that could name them is in. */
export const waitWord = (n: number, b: Blocks): string => (n && listToCome(b) !== false ? waitWords(n, b.tip !== null && b.newest !== null && b.tip > b.newest) : "");

export interface Tally {
  txs: number;
  weight: number;
}

export interface Figures {
  kb: string;
  median: string;
  full: string;
  pending: string;
  /** `N in the next block`, or "" when that is everything pending. */
  next: string;
  /** Pending ÷ median, 0 when unknown. */
  fullness: number;
  /** `of the N listed`, or "" when the list is whole. */
  listed: string;
  /** Listed transactions by fee tier, highest first, then those with none. */
  tiers: Tally[];
  /** Block 1's weight by the same five. */
  nextTiers: number[];
  nextWeight: number;
  /** Bar widths in % of 2 × the median: the five tiers, then weight the list does not show. */
  bar: number[] | null;
}

const NO_FIGURES: Figures = {
  kb: DASH, median: DASH, full: DASH, pending: DASH, next: "", fullness: 0, listed: "",
  tiers: [], nextTiers: [], nextWeight: 0, bar: null,
};

/** The foot, the capacity bar and the label's numbers. No answer gives em-dashes, never a 0. */
export function figuresOf(a: QueueAnswer | null): Figures {
  if (!a) return NO_FIGURES;
  const w = pendingWeight(a);
  const med = a.model ? a.model.medianWeight : null;
  const tiers: Tally[] = Array.from({ length: 5 }, () => ({ txs: 0, weight: 0 }));
  const nextTiers = [0, 0, 0, 0, 0];
  for (const r of a.rows) {
    const k = r.tier === null ? 4 : tierRank(r.tier);
    tiers[k].txs++;
    tiers[k].weight += r.weight ?? 0;
    if (r.block === 1) nextTiers[k] += r.weight ?? 0;
  }
  const listed = tiers.reduce((s, t) => s + t.weight, 0);
  const next = a.blocks ? a.blocks[0].txCount : a.total;
  return {
    kb: w === null ? DASH : `${fKB(w)} KB`,
    median: med === null ? DASH : `${fKB(med)} KB`,
    full: w === null || med === null ? DASH : `${Math.round((w / med) * 100)}%`,
    pending: fI(a.total),
    next: next < a.total ? `${fI(next)} in the next block` : "",
    fullness: w === null || med === null ? 0 : w / med,
    listed: a.rows.length < a.total ? `, of the ${fI(a.rows.length)} listed` : "",
    tiers,
    nextTiers,
    nextWeight: a.blocks ? a.blocks[0].weight : 0,
    bar: w === null || med === null ? null : [...tiers.map((t) => t.weight), Math.max(0, w - listed)].map((x) => (x / (2 * med)) * 100),
  };
}

const FACE_NAME: Record<Face, string> = {
  block: "Projected block as grains",
  storm: "Projected block as a fee storm, one cluster per transaction",
  tiles: "Projected block as tiles, area by weight",
};
export const tierName = (rank: number | null): string => (rank === null || rank > 3 ? "no tier" : TIER_LABELS[3 - rank]);

/** The canvas's label: the figures in words, by tier; `words` when there is no picture. */
export function faceLabel(face: Face, height: string, f: Figures, words: string): string {
  const head = `${FACE_NAME[face]}, height ${height}`;
  if (words) return `${head}: ${words}`;
  const by = f.tiers.map((t, k) => (t.txs ? `${fI(t.txs)} ${tierName(k)}, ${fKB(t.weight)} KB` : "")).filter(Boolean);
  return `${head}: ${f.kb} of the ${f.median} median, ${f.full} full, ${f.pending} pending${f.next ? `, ${f.next}` : ""}. By fee tier${f.listed}: ${by.join("; ")}.`;
}

/** The one line shown for the transaction under the pointer. */
export function pointWords(t: DrawnTx): string {
  return `${t.id.slice(0, 10)}… · ${t.rate === null ? DASH : fI(t.rate)} pcn/wt · ${fI(t.weight)} wt · ${tierName(t.rank)} · ${t.waits ? "left the pool" : t.block === 1 ? "next block" : blockName(t.block)}`;
}
