/**
 * moneromempool/track.ts — one transaction at a time: what an entry in the find
 * box is, what its answer says, and what the lane knows about the up to five it
 * follows (MM-3, XMRIRISH-20261222-32).
 *
 * Pure, like `model.ts`. `reads.ts` makes the requests this file allows.
 *
 * WHAT MAY LEAVE THE BROWSER: a whole id of 64 characters, or a height, and only
 * once find is pressed. The start of an id, an address and a list of words are
 * answered here and sent nowhere. A private key is 64 hexadecimal characters as
 * well and nothing tells it from an id, so the box warns while it has the focus.
 */

import { DASH, blockName, fAge, fI, fKB, type QueueAnswer, type QueueRow, type TierLabel } from "./model.ts";
import { inMinutes, seenBy } from "./list.ts";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const count = (v: unknown): number | null => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : null);
const plural = (n: number, word: string): string => `${fI(n)} ${word}${n === 1 ? "" : "s"}`;
/** An age that can be years: whole days from two days up. */
const fSpan = (s: number): string => (s < 172_800 ? fAge(s) : `${fI(s / 86_400)} d`);

export const confirmationsOf = (height: number, newest: number): number => Math.max(1, newest - height + 1);

/* ── the entry ─────────────────────────────────────────────────────────── */

export type Entry =
  | { kind: "empty" | "address" | "seed" | "other" }
  | { kind: "height"; height: number }
  /** `id`: all 64 characters. `prefix`: 4 to 63 of them. Lower case. */
  | { kind: "id" | "prefix"; hex: string };

/** The shortest seed phrases have twelve words. */
const SEED_WORDS = 12;
/** 95 characters, or 106 with a payment id inside. */
const ADDRESS_RX = /^[1-9A-HJ-NP-Za-km-z]{95}(?:[1-9A-HJ-NP-Za-km-z]{11})?$/;
/** How many words are in it, whatever stands between them: a dash, a dot, or a space nobody sees. */
const wordsIn = (s: string): number => s.split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => /^\p{N}*[\p{L}\p{M}]{2,}\p{N}*$/u.test(w)).length;
/** Plain, or grouped by commas or spaces, with or without a #. */
const HEIGHT_RX = /^#?(\d+|\d{1,3}(?:[,\s]\d{3})+)$/;

export function readEntry(raw: string): Entry {
  const s = raw.trim();
  if (!s) return { kind: "empty" };
  // first of all, so that a phrase with a number or an id among its words is still a phrase
  if (s.split(/[\s,;]+/).length >= SEED_WORDS) return { kind: "seed" };
  const digits = HEIGHT_RX.exec(s)?.[1].replace(/\D/g, "") ?? "";
  // nine digits are thousands of years of blocks; a longer run is the start of an id
  if (/^(0|[1-9]\d{0,8})$/.test(digits)) return { kind: "height", height: Number(digits) };
  const hex = s.toLowerCase();
  if (/^[0-9a-f]{4,64}$/.test(hex)) return { kind: hex.length === 64 ? "id" : "prefix", hex };
  if (ADDRESS_RX.test(s.replace(/^monero:/i, "").split("?")[0])) return { kind: "address" };
  return { kind: wordsIn(s) >= SEED_WORDS ? "seed" : "other" };
}

/** `41 / 64` for an entry that is hexadecimal and not a height. */
export function gaugeOf(raw: string): { words: string; full: boolean } | null {
  const s = raw.trim();
  return /^[0-9a-f]{4,}$/i.test(s) && readEntry(s).kind !== "height" ? { words: `${s.length} / 64`, full: s.length === 64 } : null;
}

export const FIND_WARNING = "Ids and heights only. Never paste a key or a seed.";
export const FIND_WORDS = {
  address: "addresses never appear on the chain, so there is nothing to look up",
  seed: "this looks like a seed phrase. it was not sent. do not paste it anywhere",
  other: "a height, a block hash or a transaction id",
  none: "no transaction or block with this id at the node",
  noBlock: "the node gave no block for this height",
  asking: "asking the node",
};
/** A read that failed. `wait`: seconds until the same thing may be asked for again. */
export const failedWords = (wait: number): string => `the read failed, so this says nothing about whether it exists. try again${wait > 0 ? ` in ${Math.ceil(wait)} s` : ""}`;

/** What the page can say about an id, or the start of one, without asking anybody. */
export function findHere(hex: string, rows: readonly QueueRow[], blocks: readonly { height: number; hash: string }[]): { ids: string[]; heights: number[] } {
  return {
    ids: rows.filter((r) => r.txid.startsWith(hex)).map((r) => r.txid),
    heights: blocks.filter((b) => b.hash.toLowerCase().startsWith(hex)).map((b) => b.height),
  };
}
const startOf = (hex: string): string => (hex.length > 12 ? `${hex.slice(0, 12)}…` : hex);
export const manyWords = (n: number, hex: string): string => `${fI(n)} start with ${startOf(hex)}`;
export const noneHereWords = (hex: string): string => `nothing listed here starts with ${startOf(hex)}`;

/** A height above the tip. `old`: the tip's age in seconds when it is an old one, which cannot say what is mined now. */
export function aheadWords(height: number, tip: number, old: number | null = null): string {
  if (old !== null) return `not mined ${fAge(old)} ago, when the tip was ${fI(tip)}`;
  const n = height - tip;
  return `not mined yet · the tip is ${fI(tip)}${n <= 8 ? ` · ${blockName(n)}` : ""}`;
}

/* ── what the two lookups answer ───────────────────────────────────────── */

export interface FoundBlock {
  height: number;
  txs: number | null;
  weight: number | null;
  timestamp: number | null;
}

/** `/api/xmr/block/<height or hash>`, or null when it is not the block that was asked for. */
export function parseFoundBlock(raw: unknown, want: number | string): FoundBlock | null {
  if (!isObj(raw)) return null;
  const height = count(raw.height);
  if (height === null || (typeof want === "number" ? height !== want : String(raw.hash).toLowerCase() !== want)) return null;
  return { height, txs: count(raw.tx_count), weight: count(raw.block_weight), timestamp: count(raw.timestamp) };
}

/** A transaction as the chain knows it: its bytes, and no weight. */
export interface ChainTx {
  /** The block it is in, or null while it is in the node's pool. */
  height: number | null;
  bytes: number | null;
  fee: number | null;
  inputs: number | null;
  outputs: number | null;
  /** When the node received it, unix s. */
  received: number | null;
  coinbase: boolean;
  /** Until when it is locked, where the chain says so: a height, or a time from `LOCK_IS_TIME` on. */
  lock: number | null;
}

/** `/api/xmr/tx/<id>`, or null when it is not about this id or says neither pool nor block. */
export function parseChainTx(raw: unknown, id: string): ChainTx | null {
  if (!isObj(raw) || String(raw.txid).toLowerCase() !== id) return null;
  const height = raw.confirmed === true ? count(raw.block_height) : null;
  if (height === null && raw.in_pool !== true) return null;
  return {
    height,
    bytes: count(raw.blob_size) || null,
    fee: count(raw.fee),
    inputs: count(raw.input_count),
    outputs: count(raw.output_count),
    received: count(raw.receive_time) || null,
    coinbase: raw.is_coinbase === true,
    // of any size: one for good is far past the safe integers
    lock: typeof raw.unlock_time === "number" && raw.unlock_time > 0 ? raw.unlock_time : null,
  };
}
/** `20,039 pcn/B`: fee ÷ bytes, never mixed with the pool's fee ÷ weight. */
export const chainRate = (t: ChainTx): string =>
  t.coinbase ? "coinbase" : `${t.fee === null || t.bytes === null ? DASH : fI(t.fee / t.bytes)} pcn/B`;
export const bytesWords = (t: ChainTx): string => `${t.bytes === null ? DASH : fI(t.bytes)} B`;

/* ── the answer line ───────────────────────────────────────────────────── */

/** `block 3,833,609 · 3 confirmations · 99 tx · 214.5 KB · 6 m ago` */
export function blockWords(b: FoundBlock, newest: number | null, now: number): string {
  return [
    `block ${fI(b.height)}`,
    newest === null ? `${DASH} confirmations` : plural(confirmationsOf(b.height, newest), "confirmation"),
    `${b.txs === null ? DASH : fI(b.txs)} tx`,
    `${b.weight ? fKB(b.weight) : DASH} KB`,
    `${b.timestamp === null ? DASH : fSpan(now - b.timestamp)} ago`,
  ].join(" · ");
}

/** The place of row `i` of an answer: `seat 12 · block +1`. */
export const placeOf = (a: QueueAnswer, i: number): string => `seat ${fI(i + 1)} · ${a.model ? blockName(a.rows[i].block) : "no model"}`;

const rateOf = (r: QueueRow): string => `${r.rate === null ? DASH : fI(r.rate)} pcn/wt`;
const sizeOf = (r: QueueRow): string => `${r.weight === null ? DASH : fI(r.weight)} wt`;

/** A pending transaction in one line, or null when the answer does not list it. */
export function pendingWords(id: string, a: QueueAnswer | null): string | null {
  const i = a ? a.rows.findIndex((r) => r.txid === id) : -1;
  if (!a || i < 0) return null;
  const r = a.rows[i];
  return `pending · ${placeOf(a, i)} · ${rateOf(r)} · ${sizeOf(r)}`;
}

/** A transaction the node was asked about, in one line. */
export function chainWords(t: ChainTx, newest: number | null): string {
  const io = `${t.inputs ?? DASH} in · ${t.outputs ?? DASH} out`;
  const where =
    t.height === null
      ? "in the node's pool, but not in the list here"
      : `mined in ${fI(t.height)} · ${newest === null ? `${DASH} confirmations` : plural(confirmationsOf(t.height, newest), "confirmation")}`;
  return [where, io, bytesWords(t), chainRate(t)].join(" · ");
}

/* ── the lane ──────────────────────────────────────────────────────────── */

export const LANE_MAX = 5;
export const LANE_FULL_WORDS = "five tracked already · stop one first";
export const NONE_TO_TRY_WORDS = "nothing untracked in the next block";
/** The same id is never asked for twice within this, by find and the lane together. */
export const ASK_GAP_S = 15;
/** How long one that left is waited for: as long as the field keeps its grains. */
export const LEFT_WAIT_S = 60;

export interface Tracked {
  /** Its number, 1 to 5, kept for as long as it is tracked. */
  n: number;
  id: string;
  /** The last row an answer listed it in, where that row stood, whose clock its `seen` is, and the newest
   *  block that answer knew of: the ones since may hold it. */
  last: { row: QueueRow; place: string; source: QueueAnswer["seenSource"]; newest: number | null } | null;
  /** The newest answer lists it. */
  here: boolean;
  /** When an answer first came without it, unix s. */
  left: number | null;
  /** The block it is in. Kept once known: the page does not follow a reorganisation. */
  height: number | null;
  /** `ChainTx`'s own. The page's lists do not name one. */
  lock: number | null;
}

/** What was last heard about an id from `/api/xmr/tx/`. */
export interface Asked {
  /** When it was last asked for (unix s), and the newest height at that time. */
  at: number;
  newest: number | null;
  /** The last word on it; null before the first answer. */
  got: ChainTx | "none" | "failed" | null;
  /** An answer is on its way. */
  busy: boolean;
}

/** Row `i` of an answer, as the lane keeps it. */
export const lastOf = (answer: QueueAnswer, i: number, newest: number | null): NonNullable<Tracked["last"]> => ({
  row: answer.rows[i],
  place: placeOf(answer, i),
  source: answer.seenSource,
  newest,
});

/** The lane with `id` in it under the lowest free number, or null when all five are taken. */
export function laneAdd(lane: readonly Tracked[], id: string, last: Tracked["last"] = null): readonly Tracked[] | null {
  if (lane.some((t) => t.id === id)) return lane;
  if (lane.length >= LANE_MAX) return null;
  let n = 1;
  while (lane.some((t) => t.n === n)) n++;
  // picked from a row, it was there, although the newest answer may have come without it since
  return [...lane, { n, id, last, here: last !== null, left: null, height: null, lock: null }].sort((a, b) => a.n - b.n);
}

/** Everything the page reads that can say something about a tracked transaction. */
export interface LaneSees {
  /** The newest answer whose list could be read, when it came (unix s), and the newest block it knew of. */
  answer: QueueAnswer | null;
  at: number;
  newest: number | null;
  /** The lists of the blocks that arrived, by height. */
  mined: ReadonlyMap<number, readonly string[]>;
  asked: ReadonlyMap<string, Asked>;
}

/** The lane brought up to date. A block's own list comes before the pool's: the pool can list a mined one for a while. */
export function laneSee(lane: readonly Tracked[], s: LaneSees): readonly Tracked[] {
  let moved = false;
  const next = lane.map((t): Tracked => {
    if (t.height !== null) return t;
    let height: number | null = null;
    for (const [h, ids] of s.mined) if (ids.some((x) => x.toLowerCase() === t.id)) height = h;
    const got = s.asked.get(t.id)?.got;
    const told = got && typeof got === "object" ? got : null;
    height ??= told?.height ?? null;
    if (height !== null) {
      moved = true;
      return { ...t, height, lock: told?.lock ?? null, here: false, left: null };
    }
    const i = s.answer ? s.answer.rows.findIndex((r) => r.txid === t.id) : -1;
    if (s.answer && i >= 0) {
      const last = lastOf(s.answer, i, s.newest);
      if (t.here && t.last?.row === last.row && t.last.place === last.place) return t;
      moved = true;
      return { ...t, last, here: true, left: null };
    }
    if (!t.here || !s.answer) return t;
    moved = true;
    return { ...t, here: false, left: s.at };
  });
  return moved ? next : lane;
}

/**
 * Whether the node is to be asked about `t` now. Never while the last pool list had
 * it, however old that is: the next one will tell. Otherwise once when nobody here
 * has seen it, then once for each block since, and after that block's own list,
 * which may already explain it.
 *
 * `settled`: the newest height whose list has come, failed, or is not going to be read.
 */
export function askDue(t: Tracked, asked: Asked | undefined, s: { newest: number | null; settled: number | null; now: number }): boolean {
  if (t.height !== null || t.here) return false;
  if (asked && (asked.busy || s.now - asked.at < ASK_GAP_S)) return false;
  if (!asked && !t.last) return true;
  const since = Math.max(asked?.newest ?? 0, t.last?.newest ?? 0);
  return s.newest !== null && s.newest > since && s.settled !== null && s.settled >= s.newest;
}

export type LaneKind = "pending" | "pool" | "left" | "lost" | "mined" | "unlocked" | "absent" | "failed" | "asking";
export interface LaneState {
  kind: LaneKind;
  words: string;
  /** 0 before it is mined. */
  conf: number;
  /** How many of them unlock it. */
  need: number;
  /** It is there now, and not only last known there. */
  now: boolean;
}

/** Monero's own border: a lock below it is a height. */
const LOCK_IS_TIME = 500_000_000;
const CENTURY_S = 36_525 * 86_400;
/** What is left of a long lock. `about`: `~` before an estimate. */
const longWait = (s: number, about = ""): string => (s > CENTURY_S ? "over 100 years" : about + fSpan(s));
/** Confirmations until it can be spent: ten, or more under a lock of its own. A miner's reward has one of sixty. */
function needOf(t: Tracked, now: number, unlock: number): number {
  if (t.lock === null || t.height === null) return unlock;
  if (t.lock < LOCK_IS_TIME) return Math.max(unlock, t.lock - t.height);
  return t.lock > now ? Infinity : unlock;
}

/**
 * Where a tracked transaction is, in the lane's words. `unlisted` says why there
 * is no usable pool list and is "" when there is one; `listAt` is when the last
 * one came. The newer word wins: what a lookup said before the transaction left,
 * or before that list, is out of date.
 */
export function laneState(
  t: Tracked,
  asked: Asked | undefined,
  s: { newest: number | null; now: number; unlock: number; ref: number | null; unlisted: string; listAt: number },
): LaneState {
  if (t.height !== null) {
    const conf = s.newest === null ? 1 : confirmationsOf(t.height, s.newest);
    const need = needOf(t, s.now, s.unlock);
    const mined = { conf, need, now: true };
    if (conf >= need) return { kind: "unlocked", words: `unlocked · in ${fI(t.height)}`, ...mined };
    if (need === Infinity) return { kind: "mined", words: `in ${fI(t.height)} · ${plural(conf, "confirmation")} · locked for ${longWait((t.lock as number) - s.now)}`, ...mined };
    const blocks = need - conf;
    const wait = blocks > 120 && s.ref !== null ? longWait(blocks * s.ref, "~") : inMinutes(blocks, s.ref);
    return { kind: "mined", words: `in ${fI(t.height)} · ${fI(conf)} of ${fI(need)}${wait && ` · ${wait} to go`}`, ...mined };
  }
  const say = (kind: LaneKind, words: string, now = false): LaneState => ({ kind, words, conf: 0, need: s.unlock, now });
  if (t.here && t.last && !s.unlisted) return say("pending", `pending · ${t.last.place}`, true);
  const got = asked && asked.at >= (t.left ?? (t.here ? s.listAt : 0)) ? asked.got : null;
  if (got === "none") return say("absent", "not in this node's pool");
  if (got && got !== "failed") return say("pool", "pending · not in the list here", true);
  if (t.here) return say("pending", `last seen pending · ${s.unlisted}`);
  // a block that came since may hold it, so this comes before any word on the blocks
  if (got) return say("failed", "the read failed · asked again at the next block");
  if (t.left !== null) return s.now - t.left <= LEFT_WAIT_S ? say("left", "left the pool · waiting for the block") : say("lost", "left the pool · in no block seen here");
  return say("asking", "asking the node");
}

/** Its rate, size and tier: the pool's when it was pending here, else what the chain says, which is in bytes. */
export function measuresOf(t: Tracked, asked: Asked | undefined): { rate: string; size: string; tier: TierLabel | null } {
  const r = t.last?.row;
  if (r) return { rate: rateOf(r), size: sizeOf(r), tier: r.tier };
  const got = asked?.got;
  return got && typeof got === "object" ? { rate: chainRate(got), size: bytesWords(got), tier: null } : { rate: DASH, size: DASH, tier: null };
}

/** `seen here 2 m ago`, or `received` when the time is the node's. */
export function sightedWords(t: Tracked, asked: Asked | undefined, now: number): string {
  const got = asked?.got;
  const theirs = !t.last && got && typeof got === "object" ? got.received : null;
  const at = t.last ? t.last.row.seen : theirs;
  return `${theirs ? "received" : seenBy(t.last?.source ?? null)} ${at === null ? DASH : `${fSpan(now - at)} ago`}`;
}

/** The stage rail: `seen`, `+2`, `+1`, `mined`, then ten ticks: one per confirmation, or per tenth of a longer lock. */
export interface Rail {
  /** The box before `+1`: its own place when that is further back than 2. */
  mid: string;
  /** 0 to 3, the stage it reached; null when nobody here has seen it. */
  stage: number | null;
  ticks: number;
  /** `3/10`, or `unlocked`. */
  count: string;
}
export function railOf(t: Tracked, st: LaneState, modelled: boolean, unlock: number): Rail {
  const block = t.last && modelled ? t.last.row.block : undefined;
  const mid = block === null ? ">8" : block && block > 2 ? `+${block}` : "+2";
  const stage = st.conf ? 3 : t.last ? (block === undefined ? 0 : block === 1 ? 2 : 1) : st.kind === "pool" ? 0 : null;
  if (st.kind === "unlocked") return { mid, stage, ticks: unlock, count: "unlocked" };
  return { mid, stage, ticks: Math.floor((unlock * st.conf) / st.need), count: fI(st.conf) + (st.need === Infinity ? "" : `/${fI(st.need)}`) };
}

/** What to announce: every tracked transaction whose kind of state is a new one. "" when there is none. */
export const laneNews = (was: ReadonlyMap<string, LaneKind>, now: readonly { n: number; id: string; state: LaneState }[]): string =>
  now
    .filter((r) => r.state.kind !== "asking" && r.state.kind !== was.get(r.id))
    .map((r) => `tracked ${r.n}: ${r.state.words}`)
    .join(". ");
