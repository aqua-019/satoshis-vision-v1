/**
 * moneromempool/insp.ts — what the inspector says about a block, a projected block
 * and a transaction (MM-4, XMRIRISH-20261222-36).
 *
 * Pure, like `model.ts`: `verify-mm-model.mjs` loads it in bare Node. The
 * `Insp*.tsx` files lay out what it decides.
 *
 * WHAT NOBODY RECORDED IS AN EM-DASH, and a zero is a zero. Nothing here guesses a
 * weight: a node does not say what a mined transaction weighs, so the page knows it
 * for those it saw pending, and for all of a block where this site's server has worked
 * them out (`Weights`). A projected block's figures are the model's own.
 */

import { DASH, FORECAST_BLOCKS, fClk, fI, fKB, tierRank, type FeeRow, type QueueAnswer, type QueueBlock, type QueueRow, type QueueTier, type RecordFeed, type TierLabel } from "./model.ts";
import { fSpan, plural, type LaneState, type Tracked, type Weights } from "./track.ts";

/* ── formats ───────────────────────────────────────────────────────────── */

/** Every decimal there is, and no zero after the last one: `0.6000123`. */
export function fExact(p: number): string {
  const s = String(Math.round(p)).padStart(13, "0");
  return `${s.slice(0, -12)}.${s.slice(-12)}`.replace(/\.?0+$/, "");
}
/** `45 s`, `4 m 05 s`, `3 h 07 m`, then whole days. */
export function fDur(s: number): string {
  const v = Math.round(s);
  const two = (n: number) => String(n).padStart(2, "0");
  if (v < 60) return `${v} s`;
  if (v < 3600) return `${Math.floor(v / 60)} m ${two(v % 60)} s`;
  const m = Math.round(v / 60);
  return v < 172_800 ? `${Math.floor(m / 60)} h ${two(m % 60)} m` : fSpan(v);
}
/** `40–80 s`, `40 s–5 min`, `12–28 min`, `3–5 h`, `3–4 d` */
export function fBand(lo: number, hi: number): string {
  const [size, unit] = hi < 90 ? [1, "s"] : hi < 10_800 ? [60, "min"] : hi < 172_800 ? [3600, "h"] : [86_400, "d"];
  const at = (s: number) => fI(s / size);
  return size === 60 && lo < 90 ? `${fI(lo)} s–${at(hi)} min` : `${at(lo)}–${at(hi)} ${unit}`;
}

/* ── how long until it can be spent ────────────────────────────────────── */

/**
 * The time by which `k` more blocks have come, at `mean` seconds each: the point
 * that one try in ten stays under (`z` = −1.2816), or that nine in ten do (1.2816).
 * The mockup's `gq`: exact for one block, Wilson and Hilferty's approximation above.
 */
export function gq(k: number, z: number, mean: number): number {
  if (k <= 0) return 0;
  if (k === 1) return mean * -Math.log(z < 0 ? 0.9 : 0.1);
  const v = 2 * k;
  const c = 2 / (9 * v);
  return (mean / 2) * v * (1 - c + z * Math.sqrt(c)) ** 3;
}
const Z = 1.2816;

/** The projected block it is seated in now: 1 to 8, null past them, undefined where nobody can say. */
const seatedIn = (t: Tracked, st: LaneState, modelled: boolean): number | null | undefined => (st.kind === "pending" && st.now && modelled ? t.last?.row.block : undefined);

export interface Unlock {
  needs: string;
  at: string;
  when: string;
  span: string;
}
/**
 * What is still needed, for a transaction in state `st`. `ref`: seconds a block, the page's mean or the target. A mined
 * one of which nobody can say whether it has a lock of its own needs so many or more, and once these are there nobody knows.
 */
export function unlockOf(t: Tracked, st: LaneState, s: { newest: number | null; now: number; ref: number | null; modelled: boolean }): Unlock {
  const none: Unlock = { needs: DASH, at: DASH, when: DASH, span: DASH };
  const { conf, need } = st;
  const more = st.unread !== "";
  const later = more ? " or later" : "";
  const over = more ? " or more" : "";
  if (more && conf !== null && conf >= need) return none;
  if (st.kind === "unlocked") return { ...none, needs: "done", at: need === Infinity ? DASH : `#${fI((t.height as number) + need - 1)}`, when: "now" };
  if (need === Infinity) return { ...none, needs: "its date", when: `in ${fSpan((t.lock as number) - s.now)}` };
  let blocks: number;
  let at: number;
  if (t.height !== null) {
    at = t.height + need - 1;
    if (conf === null) return { ...none, at: `#${fI(at)}${later}` };
    blocks = need - conf;
  } else {
    const b = seatedIn(t, st, s.modelled);
    if (b === undefined || s.newest === null) return none;
    if (b === null) return { ...none, needs: `${FORECAST_BLOCKS + need} or more` };
    blocks = b + need - 1;
    at = s.newest + blocks;
  }
  return {
    needs: more ? `${fI(blocks)} or more` : plural(blocks, "block"),
    at: `#${fI(at)}${later}`,
    when: s.ref === null ? DASH : `~${fDur(blocks * s.ref)}${over}`,
    span: s.ref === null ? DASH : `${fBand(gq(blocks, -Z, s.ref), gq(blocks, Z, s.ref))}${over}`,
  };
}

export interface Slot {
  /** `done`: unlocked. `on`: that confirmation is there. `cur`: the next one to come. */
  state: "done" | "on" | "cur" | "";
  /** The last three digits of the block that fills it, where that is one block; `+2` while it is projected into one; or "". */
  label: string;
}
/** How many of `unlock` parts are filled: one per confirmation, or per tenth of a longer lock. None without a known number. */
export const filledOf = ({ conf, need, kind }: LaneState, unlock: number): number => (kind === "unlocked" ? unlock : Math.floor((unlock * (conf ?? 0)) / need));
/** `unlock` slots: one per confirmation, or per tenth of a longer lock. */
export function slotsOf(t: Tracked, st: LaneState, unlock: number, modelled: boolean): Slot[] {
  const { conf, need, kind } = st;
  const filled = filledOf(st, unlock);
  const b = seatedIn(t, st, modelled);
  return Array.from({ length: unlock }, (_, i) => {
    const state = kind === "unlocked" ? "done" : i < filled ? "on" : i === filled && conf !== null ? "cur" : "";
    if (t.height !== null) return { state, label: need === unlock ? `·${String(t.height + i).slice(-3)}` : "" };
    return { state, label: i ? "" : b === undefined ? DASH : b === null ? `>${FORECAST_BLOCKS}` : `+${b}` };
  });
}

/* ── a transaction ─────────────────────────────────────────────────────── */

/** `seat 12 of 137` */
export const seatWords = (a: QueueAnswer, id: string): string => {
  const i = a.rows.findIndex((r) => r.txid === id);
  return i < 0 ? "" : `seat ${fI(i + 1)} of ${fI(a.total)}`;
};

/** How its amounts are hidden and its rings signed, by `rct_type`. */
const RCT: Record<number, string> = { 1: "MLSAG", 2: "MLSAG", 3: "MLSAG · Bulletproofs", 4: "MLSAG · Bulletproofs", 5: "CLSAG · Bulletproofs", 6: "CLSAG · Bulletproofs+" };
export const rctWords = (rct: number | null): string => (rct === null ? "" : (RCT[rct] ?? ""));
/** Every pending transaction's rings have as many members: the network takes no other size. */
export const RING_SIZE = 16;

/* ── the ring funnel ───────────────────────────────────────────────────── */

/** The funnel's own space: the canvas is stretched to its width and not to its height. */
export const FUNNEL = { w: 303, h: 180, most: 4 } as const;
/** `member`: one output of a ring. `image`: an input's key image. `out`: an output. `fee`: the one public amount. */
export type StrandKind = "member" | "image" | "out" | "fee";
export interface Strand {
  kind: StrandKind;
  /** A cubic curve: its start, its two handles, its end. */
  p: readonly [number, number, number, number, number, number, number, number];
}
export interface FunnelArt {
  strands: Strand[];
  /** Where each ring closes, and where each output ends. */
  rings: number[];
  outs: number[];
}
/**
 * The mockup's curves for the inputs and outputs that are given: `rings` holds each
 * input's ring size. Up to four of each are drawn. A strand carries its kind and its
 * path and nothing else, so there is nothing by which one member could be told from
 * another.
 */
export function funnelOf(rings: readonly number[], outs: number): FunnelArt {
  const ins = rings.slice(0, FUNNEL.most);
  const nOut = Math.min(FUNNEL.most, outs);
  const [top, bot] = [36, 144];
  const ring = (i: number) => (ins.length === 1 ? 90 : top + (i * (bot - top)) / (ins.length - 1));
  const mid = (i: number, n: number) => 88 + (i - (n - 1) / 2) * 8;
  const end = (j: number) => (nOut === 1 ? 78 : 48 + (j * 60) / (nOut - 1));
  const strands: Strand[] = [];
  ins.forEach((size, i) => {
    const y = ring(i);
    const gap = Math.min(2.6, (ins.length > 1 ? (bot - top) / (ins.length - 1) : 45) / (size + 1));
    for (let j = 0; j < size; j++) {
      const from = y + (j - (size - 1) / 2) * gap;
      strands.push({ kind: "member", p: [6, from, 62, from, 84, y, 118, y] });
    }
    strands.push({ kind: "image", p: [118, y, 150, y, 146, mid(i, ins.length), 176, mid(i, ins.length)] });
  });
  for (let j = 0; j < nOut; j++) strands.push({ kind: "out", p: [206, mid(j, nOut), 244, mid(j, nOut), 246, end(j), 286, end(j)] });
  strands.push({ kind: "fee", p: [191, 108, 191, 146, 236, 152, 286, 152] });
  return { strands, rings: ins.map((_, i) => ring(i)), outs: Array.from({ length: nOut }, (_, j) => end(j)) };
}
/** The point at `u`, 0 to 1, of a strand. */
function along({ p }: Strand, u: number): [number, number] {
  const v = 1 - u;
  const [a, b, c, d] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
}

/**
 * The dots of a funnel's strand number `i`, `t` seconds on: one for each member of a ring
 * and three for the rest. All of a kind go at one pace, and only their number in the
 * drawing says where they begin. Null: they stand halfway.
 */
export function dotsOf(s: Strand, i: number, t: number | null): [number, number][] {
  if (t === null) return [along(s, 0.5)];
  const [n, pace] = s.kind === "member" ? [1, 0.22] : [3, 0.3];
  return Array.from({ length: n }, (_, q) => along(s, (t * pace + i * 0.137 + q / n) % 1));
}

/* ── a mined block ─────────────────────────────────────────────────────── */

/** The block reward without fees, for good since 2022: 0.6 XMR, in piconero. */
export const TAIL = 6e11;

/**
 * The new coins in a block, and what its miner gave up of them, piconero. `over`: the block weighs more than the median,
 * which costs its miner. Null without the fees, and where the figures do not add up: then they are not of the same block,
 * or not whole.
 */
export function coinsOf(reward: number | null, fees: number | null, over: boolean): { coins: number; lost: number } | null {
  const lost = reward === null || fees === null ? -1 : TAIL + fees - reward;
  return lost < 0 || (lost > 0 && !over) ? null : { coins: TAIL - lost, lost };
}
/** What the miner took, and what it is made of where the fees are recorded. */
export function rewardOf(reward: number | null, fees: number | null, over: boolean): { total: string; tail?: string; fees?: string; penalty?: string } {
  if (reward === null) return { total: DASH };
  const total = fExact(reward);
  const made = coinsOf(reward, fees, over);
  return made ? { total, tail: fExact(TAIL), fees: fExact(fees as number), ...(made.lost ? { penalty: fExact(made.lost) } : null) } : { total };
}

/** `2:14`, by the two miners' own clocks. One can be behind the other. */
export function intervalWords(at: number | null, before: number | null): string {
  if (at === null || before === null) return DASH;
  return at >= before ? fClk(at - before) : `−${fClk(before - at)}`;
}

/** The tier of a rate, by the node's own four in the pool's answer: from the second on, each begins at its rate. */
export const tierAt = (rate: number | null, tiers: readonly QueueTier[] | null): TierLabel | null =>
  rate === null || !tiers ? null : (tiers.at(tiers.slice(1).findIndex((t) => rate < t.rate))?.tier ?? null);
/** A transaction whose block says what it weighs, as a row of the pool's answer. */
export function weighedRow(txid: string, { weight, fee, inputs, outputs }: Weights["rows"][number], tiers: readonly QueueTier[] | null): QueueRow {
  const rate = fee === null ? null : fee / weight;
  return { txid, weight, fee, rate, tier: tierAt(rate, tiers), seen: null, block: null, inputs, outputs };
}
/** Every transaction of such a block, highest fee first. */
export const weighedRows = (ids: readonly string[], w: Weights, tiers: readonly QueueTier[] | null): QueueRow[] =>
  w.rows.map((r, i) => weighedRow(ids[i], r, tiers)).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0));

/** What a block holds of what the page saw pending. */
export interface Mosaic {
  /** Highest fee first. */
  rows: QueueRow[];
  /** The block's weight that they do not explain: the miner's own transaction, and what was not seen. */
  rest: number;
  /** They are at least half of it. */
  enough: boolean;
}
export function mosaicOf(ids: readonly string[], saw: { get(id: string): QueueRow | undefined }, weight: number | null): Mosaic | null {
  if (!weight) return null;
  const rows = ids.map((id) => saw.get(id)).filter((r): r is QueueRow => !!r && r.weight !== null && r.weight > 0);
  const known = rows.reduce((s, r) => s + (r.weight as number), 0);
  // a part cannot weigh more than the whole: one of the figures is wrong, and nothing is drawn from them
  if (known > weight) return null;
  rows.sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0));
  return { rows, rest: weight - known, enough: known * 2 >= weight };
}
/**
 * Why there is none although the block's list and weight are known: `seen` of its `all` transactions were seen pending,
 * and that is less than half of its weight. `lost`: what they weigh could be known, but the read of it failed.
 */
export function fewWords(seen: number, all: number, lost = false): string {
  if (seen === all) return "This page saw all of its transactions pending, but they are less than half of its weight: the rest is the miner's own. So there is no mosaic.";
  const saw = seen ? `saw ${fI(seen)} of its ${fI(all)} transactions pending, less than half of its weight` : all === 1 ? "did not see its transaction pending" : `saw none of its ${fI(all)} transactions pending`;
  if (lost) return `This page ${saw}. Without ${all === 1 ? "its weight" : "their weights"} there is no mosaic.`;
  return `This page ${saw}. A node does not say what a mined one weighs, so there is no mosaic.`;
}

/** What the fee bar stands on, or why there is none. Before the first answer, or while the rows are out, nobody can say that a block has none. */
export function feeRowWords(feed: RecordFeed<FeeRow> | null, height: number): string {
  if (!feed) return "There are no recorded fee rows to go by.";
  const row = feed.rows.get(height);
  if (row) return row.txs > 0 ? "The bar is from the recorded fee row." : "Its recorded fee row has no transaction in it.";
  return feed.count > 0 && height < Math.min(...feed.rows.keys()) ? "The recorded fee rows do not go back that far." : "No fee row is recorded for it.";
}

/** A box of a picture, in fractions of it. */
export interface Tile {
  id: string;
  /** Its fee tier: 0 the highest, null for none. */
  rank: number | null;
  x: number;
  y: number;
  w: number;
  h: number;
  /** What stands on it, where there is room. */
  name?: string;
}
export const rankOf = (r: QueueRow): number | null => (r.tier === null ? null : tierRank(r.tier));

/** Columns of the mosaic. Each is 1 wide and 1 high. */
export const MOSAIC_COLS = 40;
/** One transaction in the mosaic, as the corners of its shape: one after the other, down one column and on at the top of the next. */
export interface Shape {
  id: string;
  rank: number | null;
  at: readonly (readonly [number, number])[];
}
/** `rows` poured down columns that hold `weight` together, from the left. What stays free is the rest. */
export function mosaicShapes(rows: readonly QueueRow[], weight: number): Shape[] {
  const deep = weight / MOSAIC_COLS;
  let sum = 0;
  return rows.map((r) => {
    const from = sum / deep;
    sum += r.weight as number;
    const to = Math.min(MOSAIC_COLS, sum / deep);
    // it begins in column `a` and ends in `b`; one that ends at the foot of a column is not in the next
    const a = Math.min(MOSAIC_COLS - 1, Math.floor(from + 1e-9));
    const b = Math.max(a, Math.ceil(to - 1e-9) - 1);
    const [y, z] = [Math.max(0, from - a), to - b];
    return {
      id: r.txid,
      rank: rankOf(r),
      at: a === b ? [[a, y], [a + 1, y], [a + 1, z], [a, z]] : [[a, y], [a + 1, y], [a + 1, 0], [b + 1, 0], [b + 1, z], [b, z], [b, 1], [a, 1]],
    };
  });
}

/* ── a projected block ─────────────────────────────────────────────────── */

export interface NextFacts {
  block: QueueBlock;
  /** Its listed transactions, in seat order. A cut list can hold fewer than the model counts. */
  rows: QueueRow[];
  /** `12,000–80,000`, or an em-dash where the list does not hold its first row. */
  span: string;
  /** What waits deeper. */
  behind: { txs: number; weight: number };
  /** How many of the eight are not empty. */
  queued: number;
}
/** Projected block `n` of an answer, or null without a model. The figures are the model's, for a cut list too. */
export function nextFacts(a: QueueAnswer, n: number): NextFacts | null {
  if (!a.blocks || !a.beyond) return null;
  const block = a.blocks[n - 1];
  const rows = a.rows.filter((r) => r.block === n);
  // seat order is by fee, so the first row of a block pays the most in it
  const top = rows[0]?.rate ?? null;
  return {
    block,
    rows,
    span: block.floor === null || top === null ? DASH : top === block.floor ? fI(top) : `${fI(block.floor)}–${fI(top)}`,
    behind: a.blocks.slice(n).reduce((s, b) => ({ txs: s.txs + b.txCount, weight: s.weight + b.weight }), { txs: a.beyond.txCount, weight: a.beyond.weight }),
    queued: a.blocks.filter((b) => b.txCount > 0).length,
  };
}

/** Cells along each side of the tile field, and how much more than the block they hold: squares leave gaps. */
const FIELD = 48;
const SLACK = 1.175;
/** Cells a side from which a tile has room for its own name. */
const NAMED = 11;
/** The mockup's `packT`: one square per transaction, in order from the right, `unit` weight a cell. Null when one of them finds no place. */
function pack(rows: readonly QueueRow[], unit: number): Tile[] | null {
  const taken = new Uint8Array(FIELD * FIELD);
  const out: Tile[] = [];
  const free = (cx: number, cy: number, s: number): boolean => {
    for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) if (taken[(cx + a) * FIELD + cy + b]) return false;
    return true;
  };
  /** The first column that is not full. */
  let first = 0;
  const place = (s: number): [number, number] | null => {
    for (let cx = first; cx <= FIELD - s; cx++) for (let cy = 0; cy <= FIELD - s; cy++) if (free(cx, cy, s)) return [cx, cy];
    return null;
  };
  for (const r of rows) {
    if (!r.weight) continue;
    const s = Math.max(1, Math.round(Math.sqrt(r.weight / unit)));
    const at = place(s);
    if (!at) return null;
    const [cx, cy] = at;
    for (let a = 0; a < s; a++) taken.fill(1, (cx + a) * FIELD + cy, (cx + a) * FIELD + cy + s);
    out.push({ id: r.txid, rank: rankOf(r), x: (FIELD - cx - s) / FIELD, y: cy / FIELD, w: s / FIELD, h: s / FIELD, ...(s >= NAMED ? { name: `${fKB(r.weight)} KB` } : null) });
    while (first < FIELD && taken.subarray(first * FIELD, (first + 1) * FIELD).every(Boolean)) first++;
  }
  return out;
}
/**
 * One square per transaction, its area by weight, packed in seat order from the
 * right, where a block is mined first. `full`: the weight that fills the field.
 * A few heavy ones leave more gaps than many light ones. Where they do not fit, all
 * are drawn smaller alike: the last ones alone would look lighter than they are.
 */
export function fieldTiles(rows: readonly QueueRow[], full: number): Tile[] {
  for (let slack = SLACK; slack < 99; slack *= 1.04) {
    const tiles = pack(rows, (slack * full) / (FIELD * FIELD));
    if (tiles) return tiles;
  }
  return [];
}

/** The curve's log scale: from below the lowest rate in it to above the highest, the node's four among them. */
export interface Scale {
  lo: number;
  hi: number;
}
export function curveScale(rows: readonly QueueRow[], tiers: readonly QueueTier[] | null): Scale | null {
  const rates = [...rows.map((r) => r.rate), ...(tiers ?? []).map((t) => t.rate)].filter((x): x is number => x !== null && x > 0);
  return rates.length ? { lo: Math.min(...rates) / 1.6, hi: Math.max(...rates) * 1.4 } : null;
}
/** A rate's height in the curve, 0 to 1. */
export const curveY = (rate: number, s: Scale): number => Math.max(0, Math.min(1, Math.log(Math.max(1, rate) / s.lo) / Math.log(s.hi / s.lo)));
/** `80k`, `4M` */
const fRate = (r: number): string => (r >= 999_500 ? `${+(r / 1e6).toFixed(1)}M` : r >= 1e3 ? `${Math.round(r / 1e3)}k` : fI(r));
/** The node's four rates as the curve's lines, less those whose words would touch the line below. */
export function curveMarks(tiers: readonly QueueTier[] | null, s: Scale): { words: string; y: number }[] {
  let last = -1;
  return (tiers ?? []).flatMap(({ rate }) => {
    const y = curveY(rate, s);
    if (y - last < 0.15) return [];
    last = y;
    return [{ words: fRate(rate), y }];
  });
}
/** The rows as steps, `wide` weight across: `x` counts from the right, where a block is mined first. */
export function curveSteps(rows: readonly QueueRow[], wide: number, s: Scale): Tile[] {
  let at = 0;
  return rows.flatMap((r) => {
    if (!r.weight || r.rate === null) return [];
    const w = r.weight / wide;
    const h = curveY(r.rate, s);
    at += w;
    return [{ id: r.txid, rank: rankOf(r), x: 1 - at, y: 1 - h, w, h }];
  });
}

/** `seat 5 of 130`, in its block. "" when the list does not hold it. */
export function blockSeat(f: NextFacts, id: string): string {
  const i = f.rows.findIndex((r) => r.txid === id);
  return i < 0 ? "" : `seat ${fI(i + 1)} of ${fI(f.block.txCount)}`;
}
/** A tile in words. */
export const tileWords = (r: QueueRow, place = ""): string =>
  [
    place,
    r.tier ?? "no tier",
    `${r.weight === null ? DASH : fI(r.weight)} wt`,
    `${r.rate === null ? DASH : fI(r.rate)} pcn/wt`,
    r.inputs === null || r.outputs === null ? "" : `${fI(r.inputs)} in → ${fI(r.outputs)} out`,
  ]
    .filter(Boolean)
    .join(" · ");
