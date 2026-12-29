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

import { DASH, blockName, fAge, fI, fKB, isCount, isPos, sameFields, type QueueAnswer, type QueueRow, type TierLabel } from "./model.ts";
import { inMinutes, seenBy } from "./list.ts";
import { REMEMBER_MS, waitOver, type Blocks } from "./field.ts";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const count = (v: unknown): number | null => (Number.isSafeInteger(v) && (v as number) >= 0 ? (v as number) : null);
const hexOf = (v: unknown, chars: number): string | null => (typeof v === "string" && v.length === chars && /^[0-9a-f]+$/i.test(v) ? v.toLowerCase() : null);
export const plural = (n: number, word: string): string => `${fI(n)} ${word}${n === 1 ? "" : "s"}`;
/** `2026-12-22 14:03:22 UTC` */
export const fUTC = (s: number): string => `${new Date(s * 1000).toISOString().slice(0, 19).replace("T", " ")} UTC`;
/** An age that can be years: whole days from two days up. */
export const fSpan = (s: number): string => (s < 172_800 ? fAge(s) : `${fI(s / 86_400)} d`);

/**
 * How many blocks have confirmed `height`. `newest` is the newest one of the page's own
 * block list, which two nodes agree on, and never the `tip` of a queue answer, which is
 * one node's word (I-08). Null when that list has not reached the height.
 */
export const confirmationsOf = (height: number, newest: number | null): number | null => (newest === null || height > newest ? null : newest - height + 1);
export function confWords(height: number, newest: number | null): string {
  const n = confirmationsOf(height, newest);
  return n === null ? `${DASH} confirmations` : plural(n, "confirmation");
}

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
/** Beside `none`: what becomes of it without another press. */
export const AWAITED_WORDS = "just sent? leave it here: it opens and is tracked as soon as it reaches the pool";
/** Where a button beside it asks again. */
export const READ_FAILED = "the read failed";
/** A read that failed. `wait`: seconds until the same thing may be asked for again. */
export const failedWords = (wait: number): string => `${READ_FAILED}, so this says nothing about whether it exists. try again${wait > 0 ? ` in ${Math.ceil(wait)} s` : ""}`;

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

/** What the live feed's block list holds of a block. */
export interface FeedBlock {
  height: number;
  hash: string;
  txs: number;
  sizeKB: number;
  /** XMR. */
  reward: number;
  difficulty: number;
  timestamp: number | null;
}
export interface FoundBlock {
  height: number;
  hash: string | null;
  txs: number | null;
  weight: number | null;
  timestamp: number | null;
  /** Piconero. */
  reward: number | null;
  difficulty: number | null;
  /** The miner's own transaction, which `ids` leaves out. */
  coinbase: string | null;
  /** The block's transactions in its own order, or null when the list is not the whole one. */
  ids: readonly string[] | null;
  /** The chain has another block at that height, by the node's own word or by the block list. A node gives such a one by its hash, and by its height when it is not where the others are. */
  dropped: boolean;
}

/** `/api/xmr/block/<height or hash>`, or null when it is not the block that was asked for. */
export function parseFoundBlock(raw: unknown, want: number | string): FoundBlock | null {
  if (!isObj(raw)) return null;
  const height = count(raw.height);
  if (height === null || (typeof want === "number" ? height !== want : String(raw.hash).toLowerCase() !== want)) return null;
  const txs = count(raw.tx_count);
  // a list that is missing reads as [] on the wire, so its length is held against the header's count
  const ids = Array.isArray(raw.tx_hashes) && raw.tx_hashes.length === txs ? raw.tx_hashes.map((x) => hexOf(x, 64)) : [null];
  return {
    height,
    hash: hexOf(raw.hash, 64),
    txs,
    weight: count(raw.block_weight) || null,
    timestamp: count(raw.timestamp) || null,
    reward: count(raw.reward) || null,
    difficulty: typeof raw.difficulty === "number" && raw.difficulty > 0 ? raw.difficulty : null,
    coinbase: hexOf(raw.miner_tx_hash, 64),
    ids: ids.every((x): x is string => x !== null) ? ids : null,
    dropped: raw.orphan === true,
  };
}

/** The chain has another block at the height of `r`, by the node's word or by the block list: what was read says nothing about that one. */
export const replaced = (r: FoundBlock, b: { hash: string } | undefined): boolean => r.dropped || (!!b && r.hash !== null && b.hash.toLowerCase() !== r.hash);
export const droppedWords = (height: number): string => `the node knows this block, but the chain has another one at ${fI(height)}`;

/** Blocks whose own answer is kept. */
export const READS_KEPT = 24;
/** `m` with `b` as the last one read. Past 24, the one that was read longest ago goes, unless it is `kept`: open, or in what find says. */
export function keepRead(m: ReadonlyMap<number, FoundBlock>, b: FoundBlock, kept: (height: number) => boolean): ReadonlyMap<number, FoundBlock> {
  if (m.get(b.height) === b) return m;
  const next = new Map(m);
  next.delete(b.height);
  next.set(b.height, b);
  const first = next.size > READS_KEPT ? [...next.keys()].find((h) => !kept(h)) : undefined;
  if (first !== undefined) next.delete(first);
  return next;
}

/** What the page knows about a block, from the block list and from what was read about it. Null when neither has it. */
export function blockFacts(height: number, list: readonly FeedBlock[], read: FoundBlock | undefined): FoundBlock | null {
  const b = list.find((x) => x.height === height);
  const r = read && !replaced(read, b) ? read : null;
  if (!b) return r;
  return {
    height,
    hash: r?.hash ?? hexOf(b.hash, 64),
    txs: r?.txs ?? b.txs,
    weight: r?.weight ?? (Math.round(b.sizeKB * 1000) || null),
    timestamp: r?.timestamp ?? b.timestamp,
    reward: r?.reward ?? (Math.round(b.reward * 1e12) || null),
    difficulty: r?.difficulty ?? (b.difficulty || null),
    coinbase: r?.coinbase ?? null,
    ids: r?.ids ?? null,
    dropped: false,
  };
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
  /** Until when it is locked: a height, or a time from `LOCK_IS_TIME` on. 0: it has no lock of its own. Null: the record does not say. */
  lock: number | null;
  /** Each input: how many outputs its ring has, and its key image. None in a miner's own transaction. */
  spends: readonly { ring: number | null; image: string | null }[];
  /** Each output: its one-time key and its view tag. */
  outs: readonly { key: string | null; tag: string | null }[];
  /** `rct_type`: how its amounts are hidden and its rings signed. */
  rct: number | null;
  /** The transaction's public key, out of its `extra`. */
  pub: string | null;
  /** What each output of a miner's own transaction pays, piconero: the only amounts the chain shows. Null for any other, and from a server that does not say. */
  pays: readonly number[] | null;
  /** The answer that all of this is from, as it came. `reads.ts` keeps it for the fold-out that shows everything. */
  raw?: unknown;
}

/** The public key in a transaction's `extra`: field 1, wherever it stands. Null when what comes before it cannot be read. */
function pubOf(extra: unknown): string | null {
  const b = typeof extra === "string" && /^(?:[0-9a-f]{2})+$/i.test(extra) ? (extra.toLowerCase().match(/../g) as string[]) : [];
  let i = 0;
  const varint = (): number => {
    let n = 0;
    for (let k = 1; i < b.length; k *= 128) {
      const x = parseInt(b[i++], 16);
      n += (x & 127) * k;
      if (x < 128) break;
    }
    return n;
  };
  while (i < b.length) {
    const tag = b[i++];
    if (tag === "01") return hexOf(b.slice(i, i + 32).join(""), 64);
    // a nonce, the merge mining tag, and more public keys: a length, or a number of keys
    if (tag !== "02" && tag !== "03" && tag !== "04") return null;
    const n = varint();
    i += tag === "04" ? 32 * n : n;
  }
  return null;
}

/** One amount for each output, or null: a list that is short, or with anything else in it, is not this transaction's. One may be 0, but not all. */
const paysOf = (v: unknown, outputs: number | null): readonly number[] | null =>
  Array.isArray(v) && v.length === outputs && v.every((x) => Number.isSafeInteger(x) && x >= 0) && v.some((x) => x > 0) ? v : null;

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
    lock: typeof raw.unlock_time === "number" && raw.unlock_time >= 0 ? raw.unlock_time : null,
    spends: listOf(raw.inputs, (x) => ({ ring: count(x.ring_member_count), image: hexOf(x.key_image, 64) })),
    outs: listOf(raw.outputs, (x) => ({ key: hexOf(x.stealth_key, 64), tag: hexOf(x.view_tag, 2) })),
    rct: count(raw.rct_type),
    pub: pubOf(raw.extra_hex),
    pays: raw.is_coinbase === true ? paysOf(raw.coinbase_outputs, count(raw.output_count)) : null,
  };
}
const listOf = <T,>(v: unknown, read: (x: Record<string, unknown>) => T): T[] => (Array.isArray(v) ? v.filter(isObj).map(read) : []);

/* ── what the two deeper reads answer ──────────────────────────────────── */

/** The server reads the rings of so many inputs, the first ones. */
export const RINGS_READ = 32;
/** Where the members of a transaction's rings come from. */
export interface Rings {
  /** For each input, in its order: the height at which each member of its ring was mined. */
  heights: readonly (readonly number[])[];
  /** The transaction has more inputs than these. */
  cut: boolean;
}
/** `/api/xmr/decoys/<id>`, or null when it is not about this id, or a ring or a height in it is missing. */
export function parseRings(raw: unknown, id: string): Rings | null {
  if (!isObj(raw) || String(raw.txid).toLowerCase() !== id || !Array.isArray(raw.inputs)) return null;
  const heights = raw.inputs.map((x) => (isObj(x) && Array.isArray(x.ring) ? x.ring.map((m) => (isObj(m) ? count(m.block_height) : null)) : []));
  const whole = heights.length > 0 && heights.every((ring): ring is number[] => ring.length > 0 && ring.every((h) => h !== null));
  return whole ? { heights: heights as number[][], cut: raw.truncated_inputs === true } : null;
}

/** So many blocks, the newest of them included, for which the server says what their transactions weigh. */
export const WEIGHTS_BACK = 720;
const WEIGHT_FIELDS: readonly string[] = Object.freeze(["size", "weight", "fee", "inputs", "outputs"]);
export interface Weights {
  /** One for each id of the block's list, in its order. */
  rows: readonly { weight: number; fee: number | null; inputs: number; outputs: number }[];
  /** Until when each of them is locked that has a lock of its own, by its place in `rows`. Null where the server could not read one, or does not say. */
  locks: ReadonlyMap<number, number> | null;
  /** The miner's own transaction, which weighs its bytes. */
  miner: { size: number; outputs: number };
}
/** `[place in the rows, unlock_time]` for each one that has a lock: any whole number above 0, also past 2^53. With anything else among them nobody can say which have none. */
function locksOf(v: unknown, rows: number): Weights["locks"] {
  const pairs: unknown[] = Array.isArray(v) ? v : [null];
  if (!pairs.every((x): x is [number, number] => Array.isArray(x) && x.length === 2 && isCount(x[0]) && x[0] < rows && Number.isInteger(x[1]) && x[1] > 0)) return null;
  const locks = new Map(pairs);
  return locks.size === pairs.length ? locks : null;
}
/** Whether the server says what the transactions of the block at `height` weigh. */
export const inReach = (height: number, newest: number | null): boolean => newest !== null && newest - height < WEIGHTS_BACK;
/**
 * `/api/xmr/block/<height>/weights` for the block `b`, or null. Its rows come without ids. So they count only where they
 * can be nobody else's and nothing is missing: the hash is the same, there is one for each id, and with the miner's own
 * transaction they add up to what the block weighs.
 */
export function parseWeights(raw: unknown, b: FoundBlock): Weights | null {
  if (!isObj(raw) || !b.hash || !b.ids || hexOf(raw.hash, 64) !== b.hash || !sameFields(raw.fields, WEIGHT_FIELDS)) return null;
  if (!Array.isArray(raw.rows) || raw.rows.length !== b.ids.length || !isObj(raw.miner)) return null;
  const { size, outputs } = raw.miner;
  if (!isPos(size) || !isPos(outputs)) return null;
  let sum = size;
  const rows: { weight: number; fee: number | null; inputs: number; outputs: number }[] = [];
  for (const r of raw.rows as unknown[]) {
    if (!Array.isArray(r) || r.length !== WEIGHT_FIELDS.length) return null;
    const [, weight, fee, ins, outs] = r as unknown[];
    if (!isPos(weight) || !(fee === null || isCount(fee)) || !isPos(ins) || !isPos(outs)) return null;
    sum += weight;
    rows.push({ weight, fee, inputs: ins, outputs: outs });
  }
  return sum === b.weight ? { rows, locks: locksOf(raw.locks, rows.length), miner: { size, outputs } } : null;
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
    confWords(b.height, newest),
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
      : `mined in ${fI(t.height)} · ${confWords(t.height, newest)}`;
  return [where, io, bytesWords(t), chainRate(t)].join(" · ");
}

/* ── the lane ──────────────────────────────────────────────────────────── */

export const LANE_MAX = 5;
export const LANE_FULL_WORDS = "five tracked already · stop one first";
export const NONE_TO_TRY_WORDS = "nothing untracked in the next block";
/** The same id is never asked for twice within this, by find and the lane together. */
export const ASK_GAP_S = 15;
/** How long one that left is waited for at most: as long as the field keeps its grains. */
export const LEFT_WAIT_S = REMEMBER_MS / 1000;

export interface Tracked {
  /** Its number, 1 to 5, kept for as long as it is tracked. */
  n: number;
  id: string;
  /** The last row an answer listed it in, where that row stood, whose clock its `seen` is, and the newest
   *  block of the block list then: the ones since may hold it. */
  last: { row: QueueRow; place: string; source: QueueAnswer["seenSource"]; newest: number | null } | null;
  /** The newest answer lists it. */
  here: boolean;
  /** When an answer first came without it, unix s. */
  left: number | null;
  /** The block it is in. Kept once known: the page does not follow a reorganisation. */
  height: number | null;
  /** Until when it is locked, as in `ChainTx`. 0: it has no lock of its own. Null: nobody has read whether it has one. */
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

/** The lane with `id` in it under the lowest free number, or null when all five are taken. `known`: what the inspector has on it, if it is open there. */
export function laneAdd(lane: readonly Tracked[], id: string, last: Tracked["last"] = null, known: Tracked | null = null): readonly Tracked[] | null {
  if (lane.some((t) => t.id === id)) return lane;
  if (lane.length >= LANE_MAX) return null;
  let n = 1;
  while (lane.some((t) => t.n === n)) n++;
  // picked from a row, it was there, although the newest answer may have come without it since
  return [...lane, { ...(known ?? { last, here: last !== null, left: null, height: null, lock: null }), n, id }].sort((a, b) => a.n - b.n);
}

/** Everything the page reads that can say something about a tracked transaction. */
export interface LaneSees {
  /** The newest answer whose list could be read, when it came (unix s), and the newest block of the block list then. */
  answer: QueueAnswer | null;
  at: number;
  newest: number | null;
  /** The lists of the blocks that arrived, by height. */
  mined: ReadonlyMap<number, readonly string[]>;
  asked: ReadonlyMap<string, Asked>;
  read: ReadBlocks;
}

/** What the page has read of mined blocks: each of them by its height, and what its transactions weigh by its hash. */
export interface ReadBlocks {
  blocks: ReadonlyMap<number, FoundBlock>;
  /** `got`: null while the answer is on its way, and a word where there is none. */
  weights: ReadonlyMap<string, { got: Weights | string | null }>;
}
/** The block that `t` is in and whose list names it, once that was read; what its transactions weigh, once that was asked for; and which of them `t` is. */
function placedIn({ id, height }: Tracked, { blocks, weights }: ReadBlocks) {
  const b = height === null ? undefined : blocks.get(height);
  const i = b?.ids?.indexOf(id) ?? -1;
  return b?.hash && i >= 0 ? { b, i, told: weights.get(b.hash) } : null;
}
/** What `t` weighs, by its block. Null while nobody has read that. */
export function weighedIn(t: Tracked, read: ReadBlocks): Weights["rows"][number] | null {
  const at = placedIn(t, read);
  const w = at?.told?.got;
  return w && typeof w === "object" ? w.rows[at.i] : null;
}
/** Until when `t` is locked, by its block: 0 for one without a lock of its own. Null while nobody has read that. */
function lockIn(t: Tracked, read: ReadBlocks): number | null {
  const at = placedIn(t, read);
  const w = at?.told?.got;
  return w && typeof w === "object" && w.locks ? (w.locks.get(at.i) ?? 0) : null;
}
/**
 * The block whose weights are to be read because of `t`: it is in that one, and nobody has read whether it has a lock of
 * its own. That names the block and not the transaction. It is asked for once, whatever comes back.
 */
export function lockDue(t: Tracked, asked: Asked | undefined, read: ReadBlocks, newest: number | null): FoundBlock | null {
  const at = t.lock === null && !asked?.busy ? placedIn(t, read) : null;
  return at && !at.told && inReach(at.b.height, newest) ? at.b : null;
}

/** The lane brought up to date. A block's own list comes before the pool's: the pool can list a mined one for a while. */
export function laneSee(lane: readonly Tracked[], s: LaneSees): readonly Tracked[] {
  let moved = false;
  const next = lane.map((was): Tracked => {
    const got = s.asked.get(was.id)?.got;
    const told = got && typeof got === "object" ? got : null;
    const i = s.answer ? s.answer.rows.findIndex((r) => r.txid === was.id) : -1;
    let height = was.height;
    if (height === null) for (const [h, ids] of s.mined) if (ids.some((x) => x.toLowerCase() === was.id)) height = h;
    // a block that was read for another reason names it too, as when the reader has opened it. Not where a newer list of the pool still has it: the chain may have dropped that block since
    if (height === null) for (const b of s.read.blocks.values()) if (b.ids?.includes(was.id) && (i < 0 || (s.newest !== null && b.height > s.newest))) height = b.height;
    height ??= told?.height ?? null;
    let t = height === was.height ? was : { ...was, height, here: false, left: null };
    // its lock is its own, whatever block it is in: its own record says it, or the block's weights do
    const lock = t.lock ?? told?.lock ?? lockIn(t, s.read);
    if (lock !== t.lock) t = { ...t, lock };
    if (t !== was) moved = true;
    if (height !== null) return t;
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
 * which may already explain it. Once it is in a block nobody is asked: what the block's
 * transactions weigh says whether it has a lock of its own (`lockDue`). Only of an old block
 * nobody can ask that. So one that nobody here saw pending is asked for by its id there, for
 * its own record, and again at the next block after a read that failed.
 *
 * `settled`: the newest height whose list has come, failed, or is not going to be read.
 */
export function askDue(t: Tracked, asked: Asked | undefined, s: { newest: number | null; settled: number | null; now: number }): boolean {
  if (t.here) return false;
  if (asked && (asked.busy || s.now - asked.at < ASK_GAP_S)) return false;
  if (t.height !== null && (t.last || t.lock !== null || s.newest === null || inReach(t.height, s.newest) || (asked && asked.got !== "failed"))) return false;
  if (!asked && !t.last) return true;
  const since = Math.max(asked?.newest ?? 0, t.last?.newest ?? 0);
  return s.newest !== null && s.newest > since && s.settled !== null && s.settled >= s.newest;
}

export type LaneKind = "pending" | "pool" | "left" | "lost" | "mined" | "unlocked" | "absent" | "failed" | "asking";
export interface LaneState {
  kind: LaneKind;
  words: string;
  /**
   * 0 before it is mined. Null where nobody knows: before the first answer, after a read that failed, where the list that
   * had it is too old to go by, once it has left the pool and nobody has found its block, and while the block list has not
   * reached that. No more than `need` while its lock is `unread`.
   */
  conf: number | null;
  /** How many of them unlock it. While its lock is `unread` they are the least it needs. */
  need: number;
  /** It is there now, and not only last known there. */
  now: boolean;
  /** Why nobody can say whether it has a lock of its own, once it is in a block. "" when somebody can. */
  unread: string;
}
/**
 * Each of the three is as long as `spendable since #3,700,122`, which takes its place in the inspector, and the type there
 * has one width: so no line comes or goes with the answer. All three begin with `LOCK`.
 */
export const LOCK = "its lock ";
const LOCK_ASKED = `${LOCK}is being read now`;
function unreadWords(t: Tracked, asked: Asked | undefined, read: ReadBlocks, newest: number | null): string {
  const told = placedIn(t, read)?.told;
  if (asked?.busy || told?.got === null || lockDue(t, asked, read, newest)) return LOCK_ASKED;
  return LOCK + (told || asked ? "could not be read" : "was not read here");
}
/** Nothing is announced of one while it is asked about. */
export const inQuestion = (st: LaneState): boolean => st.kind === "asking" || st.unread === LOCK_ASKED;

/** Monero's own border: a lock below it is a height. */
const LOCK_IS_TIME = 500_000_000;
/** Until when an output is locked, from what the chain says: a height or a time. */
export function lockWords(lock: number | null): string {
  if (!lock) return "none";
  if (lock < LOCK_IS_TIME) return `until block ${fI(lock)}`;
  // past the last year of four digits it is one for good
  return lock < 253_402_300_800 ? `until ${fUTC(lock)}` : "for good";
}
const CENTURY_S = 36_525 * 86_400;
/** What is left of a long lock. `about`: `~` before an estimate. */
const longWait = (s: number, about = ""): string => (s > CENTURY_S ? "over 100 years" : about + fSpan(s));
/** Confirmations until it can be spent: ten, or more under a lock of its own. A miner's reward has one of sixty. `height`: its block, or the one it is on its way into. */
function needOf({ lock }: { lock: number | null }, height: number | null, now: number, unlock: number): number {
  if (!lock || height === null) return unlock;
  if (lock < LOCK_IS_TIME) return Math.max(unlock, lock - height);
  return lock > now ? Infinity : unlock;
}

/** It has as many confirmations as unlock it: whoever looks it up wants to see it, and no longer waits for anything. */
export function isUnlocked(tx: ChainTx, s: { newest: number | null; now: number; unlock: number }): boolean {
  const conf = tx.height === null ? null : confirmationsOf(tx.height, s.newest);
  return conf !== null && conf >= needOf(tx, tx.height, s.now, s.unlock);
}

/**
 * Where a tracked transaction is, in the lane's words. `unlisted` says why there
 * is no usable pool list and is "" when there is one; `listAt` is when the last
 * one came. The newer word wins: what a lookup said before the transaction left,
 * or before that list, is out of date. One that left is waited for until no block's
 * list is left that could name it, by the field's own rule. It is `unlocked` only where
 * somebody has read that no lock of its own holds it longer.
 */
export function laneState(
  t: Tracked,
  asked: Asked | undefined,
  s: Blocks & { read: ReadBlocks; now: number; unlock: number; ref: number | null; unlisted: string; listAt: number },
): LaneState {
  if (t.height !== null) {
    const unread = t.lock === null ? unreadWords(t, asked, s.read, s.newest) : "";
    const need = needOf(t, t.height, s.now, s.unlock);
    const all = confirmationsOf(t.height, s.newest);
    const conf = all !== null && unread ? Math.min(all, need) : all;
    const mined = { conf, need, now: true, unread };
    if (unread) return { kind: "mined", words: `in ${fI(t.height)} · ${conf === null ? DASH : fI(conf)} of ${fI(need)} · ${unread}`, ...mined };
    if (conf !== null && conf >= need) return { kind: "unlocked", words: `unlocked · in ${fI(t.height)}`, ...mined };
    if (need === Infinity) return { kind: "mined", words: `in ${fI(t.height)} · ${confWords(t.height, s.newest)} · locked for ${longWait((t.lock as number) - s.now)}`, ...mined };
    if (conf === null) return { kind: "mined", words: `in ${fI(t.height)} · ${DASH} of ${fI(need)}`, ...mined };
    const blocks = need - conf;
    const wait = blocks > 120 && s.ref !== null ? longWait(blocks * s.ref, "~") : inMinutes(blocks, s.ref);
    return { kind: "mined", words: `in ${fI(t.height)} · ${fI(conf)} of ${fI(need)}${wait && ` · ${wait} to go`}`, ...mined };
  }
  const need = needOf(t, s.newest === null ? null : s.newest + (t.last?.row.block ?? 1), s.now, s.unlock);
  const say = (kind: LaneKind, words: string, now = false, conf: number | null = 0): LaneState => ({ kind, words, conf, need, now, unread: "" });
  if (t.here && t.last && !s.unlisted) return say("pending", `pending · ${t.last.place}`, true);
  const got = asked && asked.at >= (t.left ?? (t.here ? s.listAt : 0)) ? asked.got : null;
  if (got === "none") return say("absent", "not in this node's pool");
  if (got && got !== "failed") return say("pool", "pending · not in the list here", true);
  // by now a block may hold it that nobody here has read
  if (t.here) return say("pending", `last seen pending · ${s.unlisted}`, false, null);
  // a block that came since may hold it, so this comes before any word on the blocks
  if (got) return say("failed", "the read failed · asked again at the next block", false, null);
  if (t.left !== null) {
    const over = waitOver({ at: t.left * 1000, known: t.last?.newest ?? null, later: s.listAt > t.left }, s, s.now * 1000);
    return over ? say("lost", "left the pool · in no block seen here", false, null) : say("left", "left the pool · waiting for the block", false, null);
  }
  return say("asking", "asking the node", false, null);
}

/** Its rate, size and tier: its block's when what that holds is known (`mined`), the pool's when it was pending here, else what the chain says, which is in bytes. */
export function measuresOf(t: Tracked, asked: Asked | undefined, mined: QueueRow | null = null): { rate: string; size: string; tier: TierLabel | null } {
  const r = mined ?? t.last?.row;
  if (r) return { rate: rateOf(r), size: sizeOf(r), tier: r.tier };
  const got = asked?.got;
  return got && typeof got === "object" ? { rate: chainRate(got), size: bytesWords(got), tier: null } : { rate: DASH, size: DASH, tier: null };
}

/** What this site's recorder knows: when it first listed each transaction that was pending lately, by the first 16 characters of the id. */
export interface First {
  /** When it began to keep these. A time equal to it means: since then, or longer. */
  since: number;
  times: ReadonlyMap<string, number>;
}
export const firstAt = (first: First | null, id: string): number | null => first?.times.get(id.slice(0, 16)) ?? null;
/** The earlier of two times, of which either may not be known. */
export const earlier = (a: number | null, b: number | null): number | null => (a === null ? b : b === null ? a : Math.min(a, b));

export interface FirstSeen {
  at: number | null;
  /** Whose clock that is. */
  by: QueueAnswer["seenSource"];
  /** It was there when the recorder began, so it may be longer. */
  longer: boolean;
}
/**
 * When a single transaction was first seen. `received`: the node's own time for one that no list here had. Where the
 * node's clock says nothing the recorder's word counts, also for one that has left the pool since.
 */
export function seenAt(t: Tracked, received: number | null, first: First | null): FirstSeen {
  const theirs = t.last ? (t.last.source === "node" ? t.last.row.seen : null) : received;
  if (theirs !== null) return { at: theirs, by: "node", longer: false };
  const own = firstAt(first, t.id);
  const here = t.last?.row.seen ?? null;
  const at = earlier(here, own);
  return { at, by: at === null ? (t.last?.source ?? null) : "first_seen", longer: at !== null && ((at === own && at === first?.since) || (at === here && t.last?.row.longer === true)) };
}
/** `2 m ago`, or `2 m ago or longer` */
export const agoWords = (s: FirstSeen, now: number): string => (s.at === null ? DASH : `${fSpan(now - s.at)} ago${s.longer ? " or longer" : ""}`);
/** `seen here 2 m ago`, or `received` when the time is the node's. */
export function sightedWords(t: Tracked, asked: Asked | undefined, now: number, first: First | null = null): string {
  const got = asked?.got;
  const s = seenAt(t, got && typeof got === "object" ? got.received : null, first);
  return `${seenBy(s.by)} ${agoWords(s, now)}`;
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
  const stage = t.height !== null ? 3 : t.last ? (block === undefined ? 0 : block === 1 ? 2 : 1) : st.kind === "pool" ? 0 : null;
  if (st.kind === "unlocked") return { mid, stage, ticks: unlock, count: "unlocked" };
  const conf = st.conf === null ? DASH : fI(st.conf);
  return { mid, stage, ticks: Math.floor((unlock * (st.conf ?? 0)) / st.need), count: conf + (st.need === Infinity ? "" : `/${fI(st.need)}`) };
}

/** What to announce: every tracked transaction whose kind of state is a new one. "" when there is none. */
export const laneNews = (was: ReadonlyMap<string, LaneKind>, now: readonly { n: number; id: string; state: LaneState }[]): string =>
  now
    .filter((r) => !inQuestion(r.state) && r.state.kind !== was.get(r.id))
    .map((r) => `tracked ${r.n}: ${r.state.words}`)
    .join(". ");
