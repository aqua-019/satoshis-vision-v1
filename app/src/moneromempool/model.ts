/**
 * moneromempool/model.ts — the MoneroMempool page's pure model (MM-1,
 * XMRIRISH-20261221-24).
 *
 * No network, no clock, no React: `now` (unix seconds) is an argument, and
 * every input is a value the readers in `reads.ts` already hold. That is what
 * lets `verify-mm-model.mjs` load this file in bare Node (type stripping) and
 * walk every state item 6 of the handoff names without a browser.
 *
 * ── WHAT IT TURNS INTO WHAT ──────────────────────────────────────────────
 *   live feed (`useMoneroLive`)       → HEIGHT, NEXT BLOCK, HASHRATE, WEIGHT,
 *                                       the mined slabs' weight/count/age/Δ
 *   /api/xmr/mempool/queue            → MEMPOOL, FEE, BLOCK FILL, the queued
 *                                       and projected slabs, the forecast
 *   /api/feeds?src=blockrecord        → the recorded audit, the mean block interval
 *   /api/feeds?src=blockfees          → a mined slab's fees, rate and band
 *   /api/xmr/block/<h> (one a block)  → the session audit (`auditSession`)
 * Who mined a block is `who.ts`'s, from /api/feeds?src=blockattr.
 *
 * ── REAL OR AN EM-DASH ───────────────────────────────────────────────────
 * Every figure below is a value some source reported, or arithmetic on such
 * values, or `DASH`. Nothing defaults: a missing fee row is no fees, never 0
 * and never the neighbouring block's. No number from the mockup's replay data
 * is in this file (its `TI` floors, its 300 KB median and its 2:02 mean are
 * all read from the wire here).
 *
 * ── TWO RATE BASES, NEVER MIXED ──────────────────────────────────────────
 * A pending rate is the queue's `fee_rate`, fee ÷ WEIGHT (`pcn/wt`). A mined
 * rate is a fee row's, fee ÷ BLOB BYTES (`pcn/B`), because a node does not
 * report a mined transaction's weight. No function here takes a mean, a median
 * or a comparison across the two; each slab carries its own unit.
 */

export const DASH = "—";

/** A queue answer older than this is shown with its age (item 6). */
export const QUEUE_STALE_S = 30;
/** …and older than this is replaced by the unavailable state. Also the
 *  session audit's projection age limit — the recorder's SNAP_MAX_AGE_S. */
export const QUEUE_MAX_AGE_S = 150;
/** The mean interval is printed only from this many block-record rows up. */
export const MEAN_MIN_ROWS = 30;
/** A record feed whose last successful read is older than this is treated as
 *  unavailable: three missed 60 s reads, so one dropped request does not blank
 *  every mined slab's fees, and a feed that has gone away does not linger. */
export const RECORD_MAX_AGE_S = 180;
/** The ribbon's mined slabs. */
export const RIBBON_MINED = 11;
/** The forecast's cells, and the queue model's projected blocks. */
export const FORECAST_BLOCKS = 8;

export type Agg = "mean" | "median";

/* ══ the wire: field lists exactly as §2 of the handoff states them ═══════ */

export const BLOCK_FIELDS: readonly string[] = Object.freeze([
  "height", "timestamp", "seen", "weight", "txs", "reward", "difficulty", "payouts",
  "projected", "matched", "left_out", "pulled", "unseen", "age",
]);
export const FEE_FIELDS: readonly string[] = Object.freeze([
  "height", "txs", "fees", "bytes", "n0", "n1", "n2", "n3", "b0", "b1", "b2", "b3",
  "rate_min", "rate_median", "rate_max", "r0", "r1", "r2", "r3",
]);

/** The node's four fee tiers, slow to fastest, as the queue route labels them. */
export const TIER_LABELS = ["slow", "normal", "fast", "fastest"] as const;
export type TierLabel = (typeof TIER_LABELS)[number];
/** Display rank, 0 = the HIGHEST tier: the mockup's `TI` order and colour. */
export const tierRank = (t: TierLabel): number => 3 - TIER_LABELS.indexOf(t);

export const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
export const isPos = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const TXID_RX = /^[0-9a-f]{64}$/;
const normId = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const s = v.toLowerCase();
  return TXID_RX.test(s) ? s : null;
};
/** Piconero as the queue route sends it: a JSON number, or a digit string past 2^53. */
const pcn = (v: unknown): number | null => {
  if (isNum(v) && v >= 0) return v;
  if (typeof v === "string" && /^\d+$/.test(v)) return Number(v);
  return null;
};
const numOrNull = (v: unknown): number | null | undefined => (v === null ? null : isNum(v) && v >= 0 ? v : undefined);

/* ══ /api/xmr/mempool/queue ═══════════════════════════════════════════════ */

export interface QueueRow {
  txid: string;
  weight: number | null;
  fee: number | null;
  /** fee ÷ weight, piconero per weight unit. */
  rate: number | null;
  tier: TierLabel | null;
  /** unix s the route used for the tie-break: the node's own receive time or this
   *  site's first sighting (`QueueAnswer.seenSource`), or null when it has neither. */
  seen: number | null;
  /** It was pending when the time in `seen` was noted first, so it may be longer (`seen.ts`). */
  longer?: true;
  /** 1..8, or null past the eighth / when the model is null. */
  block: number | null;
  /** As the node parsed them; null when it gave none. */
  inputs: number | null;
  outputs: number | null;
}
/** One of the node's four rates, and where a transaction of `refWeight` paying it would land. */
export interface QueueTier {
  tier: TierLabel;
  /** Piconero per weight unit. */
  rate: number;
  /** 1..8, or null past the eighth. */
  block: number | null;
}
export interface QueueBlock {
  index: number;
  txCount: number;
  weight: number;
  fees: number;
  floor: number | null;
  median: number | null;
}
export interface QueueModel {
  medianWeight: number;
  maxWeight: number;
  refWeight: number;
  /** The block reward without fees, piconero, or null when the answer does not say. */
  baseReward: number | null;
  rule: string;
  assumptions: string[];
}
export interface QueueAnswer {
  complete: boolean | null;
  /** `receive_time_source`: whose clock the `seen` times are, or null when not said. */
  seenSource: "node" | "first_seen" | null;
  /** The recorder's first times are in the `seen` times too (`seen.ts`). */
  recorded?: true;
  model: QueueModel | null;
  total: number;
  truncated: boolean;
  rows: QueueRow[];
  /** Eight, or null when the model is null. */
  blocks: QueueBlock[] | null;
  beyond: { txCount: number; weight: number } | null;
  /** Four, slow to fastest; null when the node gave no estimate (or there is no model to place them in). */
  tiers: QueueTier[] | null;
  /** The newest block when the route read the pool, as ONE node gave it, or null when none did. It says that a
   *  block took what has just left. It is never shown, and no confirmation is counted from it (I-08). */
  tip: number | null;
}
export type QueueParse =
  | { ok: true; answer: QueueAnswer }
  /** `unlisted`: the node gave no pool list. `failed`: no usable answer. */
  | { ok: false; why: "unlisted" | "failed" };

/** 1..8, null for past the eighth, undefined for anything else. */
const blockNo = (v: unknown): number | null | undefined => (v === null ? null : isPos(v) && v <= FORECAST_BLOCKS ? v : undefined);
/** A count, null when it is absent, undefined for anything else. */
const countOrNone = (v: unknown): number | null | undefined => (v === null || v === undefined ? null : isCount(v) ? v : undefined);

/** The four tiers, or null. Nothing else on the page rests on them, so tiers that
 *  cannot be read cost the page its tiers and not its pool. */
function parseTiers(v: unknown): QueueTier[] | null {
  if (!Array.isArray(v) || v.length !== TIER_LABELS.length) return null;
  const out: QueueTier[] = [];
  for (const [i, tier] of TIER_LABELS.entries()) {
    const t: unknown = v[i];
    const block = isObj(t) ? blockNo(t.block) : undefined;
    if (!isObj(t) || t.tier !== tier || !isCount(t.rate) || block === undefined) return null;
    out.push({ tier, rate: t.rate, block });
  }
  return out;
}

/**
 * One queue answer, validated whole. A malformed row, block or model makes the
 * ANSWER unusable (`failed`) rather than being skipped: a projection with a
 * hole in it is not the projection the route made.
 */
export function parseQueue(raw: unknown): QueueParse {
  const failed = { ok: false as const, why: "failed" as const };
  if (!isObj(raw)) return failed;
  if (raw.pool_list === "unavailable") return { ok: false, why: "unlisted" };
  if (raw.pool_list !== "ok") return failed;
  if (!Array.isArray(raw.txs) || !isCount(raw.txs_total) || typeof raw.truncated !== "boolean") return failed;
  if (raw.txs.length > raw.txs_total) return failed;
  const complete = raw.pool_complete === true ? true : raw.pool_complete === false ? false : null;

  let model: QueueModel | null = null;
  if (raw.model !== null) {
    const m = raw.model;
    if (!isObj(m) || !isPos(m.median_weight) || !isPos(m.max_weight) || !isPos(m.ref_weight)) return failed;
    if (!Array.isArray(m.assumptions) || !m.assumptions.every((a) => typeof a === "string")) return failed;
    model = {
      medianWeight: m.median_weight,
      maxWeight: m.max_weight,
      refWeight: m.ref_weight,
      baseReward: pcn(m.base_reward),
      rule: typeof m.rule === "string" ? m.rule : "",
      assumptions: [...(m.assumptions as string[])],
    };
  }

  const rows: QueueRow[] = [];
  for (const r of raw.txs) {
    if (!isObj(r)) return failed;
    const txid = normId(r.txid);
    const weight = numOrNull(r.weight);
    const fee = numOrNull(r.fee);
    const rate = numOrNull(r.fee_rate);
    const seen = numOrNull(r.seen);
    if (txid === null || weight === undefined || fee === undefined || rate === undefined || seen === undefined) return failed;
    const tier = r.fee_tier === null ? null : (TIER_LABELS as readonly unknown[]).includes(r.fee_tier) ? (r.fee_tier as TierLabel) : undefined;
    if (tier === undefined) return failed;
    const block = blockNo(r.block);
    const inputs = countOrNone(r.inputs);
    const outputs = countOrNone(r.outputs);
    if (block === undefined || inputs === undefined || outputs === undefined) return failed;
    rows.push({ txid, weight, fee, rate, tier, seen, block, inputs, outputs });
  }

  let blocks: QueueBlock[] | null = null;
  let beyond: QueueAnswer["beyond"] = null;
  if (model !== null) {
    if (!Array.isArray(raw.blocks) || raw.blocks.length !== FORECAST_BLOCKS) return failed;
    blocks = [];
    for (let i = 0; i < raw.blocks.length; i++) {
      const b = raw.blocks[i];
      if (!isObj(b) || b.index !== i + 1 || !isCount(b.tx_count) || !isCount(b.weight)) return failed;
      const fees = pcn(b.fees);
      const floor = numOrNull(b.fee_rate_floor);
      const median = numOrNull(b.fee_rate_median);
      if (fees === null || floor === undefined || median === undefined) return failed;
      blocks.push({ index: b.index as number, txCount: b.tx_count, weight: b.weight, fees, floor, median });
    }
    const bz = raw.beyond;
    if (!isObj(bz) || !isCount(bz.tx_count) || !isCount(bz.weight)) return failed;
    beyond = { txCount: bz.tx_count, weight: bz.weight };
  }
  const seenSource = raw.receive_time_source === "node" || raw.receive_time_source === "first_seen" ? raw.receive_time_source : null;
  const tiers = parseTiers(raw.tiers);
  const tip = isPos(raw.tip_height) ? raw.tip_height : null;
  return { ok: true, answer: { complete, seenSource, model, total: raw.txs_total, truncated: raw.truncated, rows, blocks, beyond, tiers, tip } };
}

/* ══ the two record feeds ═════════════════════════════════════════════════ */

export interface Audit {
  projected: number;
  matched: number;
  leftOut: number;
  /** null with `unseen` when the projection was partial. */
  pulled: number | null;
  unseen: number | null;
  /** seconds between the projection and the audit. */
  age: number;
}
export interface BlockRecRow {
  height: number;
  timestamp: number | null;
  payouts: number | null;
  /** null when the six audit columns are null (the recorder held no projection). */
  audit: Audit | null;
}
export interface FeeRow {
  height: number;
  txs: number;
  fees: number;
  bytes: number;
  /** n0..n3: transactions per node fee tier, slow to fastest. */
  n: [number, number, number, number];
  rateMedian: number | null;
}
export interface RecordFeed<T> {
  rows: Map<number, T>;
  count: number;
}

export const sameFields = (f: unknown, want: readonly string[]): boolean =>
  Array.isArray(f) && f.length === want.length && f.every((x, i) => x === want[i]);

/** The six audit columns, as the recorder validates them; anything else is "no audit". */
function auditTail(t: unknown[]): Audit | null {
  if (t.every((v) => v === null)) return null;
  const [projected, matched, leftOut, pulled, unseen, age] = t;
  if (!isCount(projected) || !isCount(matched) || !isCount(leftOut) || !isCount(age)) return null;
  if (matched + leftOut !== projected) return null;
  if (pulled === null && unseen === null) return { projected, matched, leftOut, pulled: null, unseen: null, age };
  if (!isCount(pulled) || !isCount(unseen)) return null;
  return { projected, matched, leftOut, pulled, unseen, age };
}

/**
 * `src=blockrecord`, or null when the feed is not `live` or its `fields` is not
 * the list above (item 6: "treated as unavailable"). A malformed ROW is
 * dropped alone — that height then has no row, which is an em-dash, not a zero.
 */
export function parseBlockRecord(raw: unknown): RecordFeed<BlockRecRow> | null {
  if (!isObj(raw) || raw.status !== "live" || !sameFields(raw.fields, BLOCK_FIELDS) || !Array.isArray(raw.rows)) return null;
  const rows = new Map<number, BlockRecRow>();
  for (const r of raw.rows) {
    if (!Array.isArray(r) || r.length !== BLOCK_FIELDS.length || !isPos(r[0])) continue;
    rows.set(r[0], {
      height: r[0],
      timestamp: isPos(r[1]) ? r[1] : null,
      payouts: isCount(r[7]) ? r[7] : null,
      audit: auditTail(r.slice(8)),
    });
  }
  return { rows, count: rows.size };
}

/** `src=blockfees`, under the same rule. A row whose sums do not hold is dropped. */
export function parseBlockFees(raw: unknown): RecordFeed<FeeRow> | null {
  if (!isObj(raw) || raw.status !== "live" || !sameFields(raw.fields, FEE_FIELDS) || !Array.isArray(raw.rows)) return null;
  const rows = new Map<number, FeeRow>();
  for (const r of raw.rows) {
    if (!Array.isArray(r) || r.length !== FEE_FIELDS.length || !isPos(r[0])) continue;
    const [height, txs, fees, bytes, n0, n1, n2, n3] = r;
    if (!isCount(txs) || !isCount(fees) || !isCount(bytes)) continue;
    if (![n0, n1, n2, n3].every(isCount) || n0 + n1 + n2 + n3 !== txs) continue;
    const rm = r[13];
    const rateMedian = rm === null ? null : isCount(rm) ? rm : undefined;
    if (rateMedian === undefined) continue;
    rows.set(height, { height, txs, fees, bytes, n: [n0, n1, n2, n3], rateMedian });
  }
  return { rows, count: rows.size };
}

/** A held record feed, or null once its last read is past RECORD_MAX_AGE_S. */
export function freshFeed<T>(held: { feed: RecordFeed<T> | null; at: number } | null, now: number): RecordFeed<T> | null {
  if (!held || held.feed === null) return null;
  return now - held.at <= RECORD_MAX_AGE_S ? held.feed : null;
}

/**
 * The mean interval between header timestamps over the block record's rows,
 * in seconds (`s`), and how many blocks came in that time (`of`); null below
 * MEAN_MIN_ROWS. Rows the recorder missed leave a gap in height, so the mean is
 * taken per BLOCK — the time across the rows ÷ the blocks across them — not per
 * pair of adjacent rows.
 */
export function meanOver(rec: RecordFeed<BlockRecRow> | null): { s: number; of: number } | null {
  if (!rec) return null;
  const pts = [...rec.rows.values()]
    .filter((r) => r.timestamp !== null)
    .sort((a, b) => a.height - b.height);
  if (pts.length < MEAN_MIN_ROWS) return null;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const of = last.height - first.height;
  const dt = (last.timestamp as number) - (first.timestamp as number);
  return of > 0 && dt > 0 ? { s: dt / of, of } : null;
}
export const meanInterval = (rec: RecordFeed<BlockRecRow> | null): number | null => meanOver(rec)?.s ?? null;

/* ══ the audit: the recorder's rule on whole transaction ids ═════════════ */

/**
 * What a queue answer projected for one block: the session's equivalent of the
 * recorder's snapshot (`api/_record-core.js` `snapshot`). `height` is the
 * block the projection is FOR — the newest height when the answer was taken,
 * plus one. `b1` is every listed row the model seats in block 1, `rest` every
 * other listed row; ids are whole and lower-cased, never prefixes.
 */
export interface Projection {
  t: number;
  height: number;
  b1: string[];
  rest: string[];
  partial: boolean;
}

/** null when the answer has no model (the recorder's `snapshot` takes none either). */
export function projectionOf(answer: QueueAnswer, height: number, t: number): Projection | null {
  if (answer.model === null || !isPos(height) || !isNum(t)) return null;
  const b1: string[] = [];
  const rest: string[] = [];
  const seen = new Set<string>();
  for (const r of answer.rows) {
    if (r.block !== 1 || seen.has(r.txid)) continue;
    seen.add(r.txid);
    b1.push(r.txid);
  }
  for (const r of answer.rows) {
    if (seen.has(r.txid)) continue;
    seen.add(r.txid);
    rest.push(r.txid);
  }
  return { t: Math.floor(t), height, b1, rest, partial: answer.truncated || answer.complete !== true };
}

/**
 * `auditBlock`'s rule (api/_record-core.js), applied to whole ids:
 * null unless the projection is FOR this block, is 0..QUEUE_MAX_AGE_S old at
 * `nowS`, and every mined id can be read (one that cannot makes the list
 * unmeasurable). `minedIds` is the block's `tx_hashes`, which leaves out the
 * miner's own transaction. A partial projection leaves `pulled` and `unseen`
 * null: it cannot say what lay deeper. `verify-mm-model` proves this equal to
 * `auditBlock` on shared fixtures.
 */
export function auditSession(p: Projection, blockHeight: number, minedIds: unknown, nowS: number): Audit | null {
  if (!isPos(p.height) || blockHeight !== p.height || !isNum(nowS) || !isNum(p.t)) return null;
  const age = Math.floor(nowS) - p.t;
  if (!(age >= 0 && age <= QUEUE_MAX_AGE_S)) return null;
  if (!Array.isArray(minedIds)) return null;
  const mined = new Set<string>();
  for (const id of minedIds) {
    const n = normId(id);
    if (n === null) return null;
    mined.add(n);
  }
  const b1 = new Set(p.b1.map(normId).filter((x): x is string => x !== null));
  const rest = new Set(p.rest.map(normId).filter((x): x is string => x !== null && !b1.has(x)));
  let matched = 0;
  let pulled = 0;
  let unseen = 0;
  for (const id of mined) {
    if (b1.has(id)) matched++;
    else if (rest.has(id)) pulled++;
    else unseen++;
  }
  return {
    projected: b1.size,
    matched,
    leftOut: b1.size - matched,
    pulled: p.partial ? null : pulled,
    unseen: p.partial ? null : unseen,
    age,
  };
}

/**
 * Which held projection audits block `blockHeight`. Only projections FOR that
 * block (taken while the block before it was newest) and within the age limit
 * are candidates. The live feed learns of a new block up to a chain-tier poll
 * late, so the LATEST such answer can already be the pool AFTER the block —
 * it no longer lists what the block mined. So: the latest candidate that still
 * lists at least one mined id; for an empty block, the latest candidate; and
 * when none lists any mined id, nothing — the session cannot tell a pool that
 * never saw the block's transactions from one that has already lost them, and
 * the recorded audit stands.
 */
export function pickProjection(cands: readonly Projection[], blockHeight: number, minedIds: readonly string[], nowS: number): Projection | null {
  const ok = cands
    .filter((p) => p.height === blockHeight && Math.floor(nowS) - p.t >= 0 && Math.floor(nowS) - p.t <= QUEUE_MAX_AGE_S)
    .sort((a, b) => b.t - a.t);
  if (!ok.length) return null;
  const mined = minedIds.map(normId).filter((x): x is string => x !== null);
  if (!mined.length) return ok[0];
  for (const p of ok) {
    const listed = new Set([...p.b1, ...p.rest]);
    if (mined.some((id) => listed.has(id))) return p;
  }
  return null;
}

/* ══ formatting (the mockup's arithmetic, ported) ═════════════════════════ */

/** Integer with comma grouping, locale-free so a gate can reproduce it. */
export const fI = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** Kilobytes of 1,000 bytes, one decimal (the mockup's `fKB`). */
export const fKB = (b: number): string => (b / 1000).toFixed(1);
/** XMR to four decimals; a fee too small for them reads "<0.0001", never "0.0000". */
export const fXMR = (p: number): string => (p > 0 && p < 5e7 ? "<0.0001" : (p / 1e12).toFixed(4));
/** "12 s", "4 m", "2 h" — the mockup's `fAgeS`. */
export const fAge = (s: number): string => {
  const v = Math.max(0, Math.round(s));
  return v < 60 ? `${v} s` : v < 3600 ? `${Math.floor(v / 60)} m` : `${Math.floor(v / 3600)} h`;
};
/** "m:ss" — the mockup's `fClk`. */
export const fClk = (s: number): string => {
  const v = Math.max(0, Math.round(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
};
/** A row's or a tier's place in the projection. Only for an answer with a model: without one every `block` is null. */
export const blockName = (block: number | null): string => (block === null ? `past block +${FORECAST_BLOCKS}` : `block +${block}`);
/** The mockup's `heatOf`: 0..1 on a log scale from 20,000 to 4,000,000 per byte. */
export const heatOf = (rate: number): number =>
  Math.max(0, Math.min(1, Math.log10(Math.max(1, rate) / 20000) / Math.log10(200)));

/* ══ the page ═════════════════════════════════════════════════════════════ */

/** The slice of the live feed this page reads (`MoneroLive`, narrowed). */
export interface ChainBlock {
  height: number;
  timestamp: number | null;
  txs: number;
  /** `block_weight` ÷ 1000, as `map.ts` maps it; 0 when the wire had none. */
  sizeKB: number;
}
export interface QueueHeld {
  /** The last answer whose pool list was read, when (unix s) it arrived, and the newest block it knew of. */
  last: { answer: QueueAnswer; at: number; newest: number | null } | null;
  /** How the newest read ended; null before the first. */
  outcome: "ok" | "unlisted" | "failed" | null;
}
export interface PageInput {
  now: number;
  /** newest first */
  blocks: readonly ChainBlock[];
  difficulty: number;
  target: number;
  weightLimit: number;
  weightMedian: number;
  queue: QueueHeld;
  record: RecordFeed<BlockRecRow> | null;
  fees: RecordFeed<FeeRow> | null;
  sessionAudits: ReadonlyMap<number, Audit>;
  agg: Agg;
  /** Unix s of the last good block list / network read when that endpoint is failing now, else null. */
  blocksStaleAt: number | null;
  networkStaleAt: number | null;
  /** The confirmations at which an output unlocks: `CONF_UNLOCK` from
   *  mempool/conf.ts, handed in by the door (pages/MempoolPage.tsx) so this
   *  chunk does not depend on the chunk that module lands in. */
  unlock: number;
}

export type Src = "node" | "network" | "model" | "derived" | "recorded" | "session";

export interface StripCell {
  key: "height" | "mempool" | "fee" | "next" | "hashrate" | "weight" | "fill" | "peers";
  label: string;
  src: Src;
  value: string;
  unit: string;
  sub: string;
  /** What `sub` says shortly, in full after it: for a title and to be read out. */
  rest?: string;
  /** The value reads as missing (dimmed). */
  na: boolean;
  /** "45 s old" when the read the figure comes from is failing or past its stale limit. */
  note?: string;
}

export type QueueStatus =
  | { kind: "live"; age: number; answer: QueueAnswer }
  /** Past QUEUE_STALE_S, or held over a newer read that gave no list (`cause` says which). */
  | { kind: "stale"; age: number; answer: QueueAnswer; cause: "unlisted" | "failed" | null }
  | { kind: "unavailable"; reason: "loading" | "unlisted" | "failed" | "expired" };

/**
 * Item 6. The last answer whose pool list was read is used while it is no older
 * than QUEUE_MAX_AGE_S, and is marked with its age past QUEUE_STALE_S; a read
 * that failed or an answer with no pool list never replaces it, so one dropped
 * poll does not blank the page — but the answer it leaves standing is no longer
 * the newest word, so it is marked with its age AT ONCE and the cause is named.
 * With no such answer, or one past the limit, the page is in the unavailable
 * state and says why.
 */
export function queueStatus(q: QueueHeld, now: number): QueueStatus {
  if (q.last) {
    const age = Math.max(0, now - q.last.at);
    const cause = q.outcome === "failed" || q.outcome === "unlisted" ? q.outcome : null;
    if (age <= QUEUE_MAX_AGE_S) {
      return age > QUEUE_STALE_S || cause ? { kind: "stale", age, answer: q.last.answer, cause } : { kind: "live", age, answer: q.last.answer };
    }
    return { kind: "unavailable", reason: "expired" };
  }
  if (q.outcome === "unlisted") return { kind: "unavailable", reason: "unlisted" };
  if (q.outcome === "failed") return { kind: "unavailable", reason: "failed" };
  return { kind: "unavailable", reason: "loading" };
}

export const NO_MODEL_WORDS = "no model · the node reported no block weight limit";

export const UNAVAILABLE_WORDS: Record<"loading" | "unlisted" | "failed" | "expired", string> = {
  loading: "reading the pool",
  unlisted: "the node gave no pool list",
  failed: "the pool read failed",
  expired: "no pool list for over 150 s",
};

/** `pool_complete` in words: false, the read missed part of the pool; null, nobody can say. */
const PARTIAL_WORDS: Record<string, string> = { true: "", false: "read in part", null: "may be in part" };

/** Rows the read returned that the model seats nowhere (a double-spend flag, no usable weight or fee). */
export function leftOutOfModel(a: QueueAnswer): number {
  return a.blocks && a.beyond ? a.total - a.blocks.reduce((s, b) => s + b.txCount, a.beyond.txCount) : 0;
}

/** Pending weight: the model's own sums (its eight blocks and what lies beyond them), which cover a cut
 *  list too; with no model, every listed row's weight, or null when the list is cut or a weight is missing. */
export function pendingWeight(a: QueueAnswer): number | null {
  if (a.blocks && a.beyond) return a.blocks.reduce((s, b) => s + b.weight, a.beyond.weight);
  if (a.truncated) return null;
  let w = 0;
  for (const r of a.rows) {
    if (r.weight === null) return null;
    w += r.weight;
  }
  return w;
}

/** What the model puts past the next block: its other seven and what lies beyond them. Null without a model. */
export function pastNext(a: QueueAnswer): { txs: number; weight: number } | null {
  if (!a.blocks || !a.beyond) return null;
  return a.blocks.slice(1).reduce((s, b) => ({ txs: s.txs + b.txCount, weight: s.weight + b.weight }), { txs: a.beyond.txCount, weight: a.beyond.weight });
}

/** Element floor(n/2) of the ascending rates — the convention the queue route and the fee rows publish. */
export function medianOf(xs: readonly number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** The pending rows' median fee ÷ weight, or null when the list is cut or no row has a rate. */
export function pendingMedianRate(a: QueueAnswer): number | null {
  if (a.truncated) return null;
  return medianOf(a.rows.map((r) => r.rate).filter((x): x is number => x !== null));
}

/** The oldest `seen`. With some rows missing, the oldest of the rest is not the pool's oldest (on live data 4 of 26
 *  had a time, all from this site's own first sighting), so there is none. With the recorder's times only those are
 *  missing that came since its last minute, and the oldest of the rest is said as what it is: so long, or longer. */
export function oldestSeen(a: QueueAnswer): { at: number; longer: boolean } | null {
  if (a.truncated) return null;
  let o: QueueRow | null = null, every = true;
  for (const r of a.rows) {
    if (r.seen === null) every = false;
    else if (o === null || r.seen < (o.seen as number) || (r.seen === o.seen && r.longer)) o = r;
  }
  return o === null || (!every && !a.recorded) ? null : { at: o.seen as number, longer: !every || o.longer === true };
}

/** The pool's age in words. A `first_seen` time is when THIS SITE first listed the transaction, not when the
 *  node received it, so it never reads as the transaction's own age. */
function ageWords(a: QueueAnswer, now: number): string {
  const old = oldestSeen(a);
  const age = old === null ? DASH : fAge(now - old.at);
  return a.seenSource === "first_seen" ? `first seen here ${old === null ? DASH : `${age}${old.longer ? "+" : ""} ago`}` : `old ${age}`;
}

export function buildStrip(i: PageInput, qs: QueueStatus, mean: number | null): StripCell[] {
  const tip = i.blocks[0];
  const a = qs.kind === "unavailable" ? null : qs.answer;
  const m = a?.model ?? null;

  const height: StripCell = tip
    ? { key: "height", label: "height", src: "node", value: fI(tip.height), unit: "", na: false,
        sub: tip.timestamp !== null ? `tip · ${fAge(i.now - tip.timestamp)} ago` : `tip · ${DASH}` }
    : { key: "height", label: "height", src: "node", value: DASH, unit: "", na: true, sub: `tip · ${DASH}` };

  let mempool: StripCell = { key: "mempool", label: "mempool", src: "node", value: DASH, unit: "tx", na: true, sub: DASH };
  let fee: StripCell = { key: "fee", label: "fee · median", src: "node", value: DASH, unit: "pcn/wt", na: true, sub: `${DASH} XMR / tx` };
  let fill: StripCell = { key: "fill", label: "block fill", src: "model", value: DASH, unit: "% full", na: true, sub: `of the ${DASH} KB median` };
  if (a) {
    const pw = pendingWeight(a);
    mempool = {
      ...mempool, value: fI(a.total), na: false,
      sub: a.truncated
        ? `first ${fI(a.rows.length)} of ${fI(a.total)}`
        : `${pw === null ? DASH : `${fKB(pw)} KB`} · ${ageWords(a, i.now)}`,
      ...(oldestSeen(a)?.longer ? { rest: " or longer" } : null),
    };
    const med = pendingMedianRate(a);
    if (med !== null) {
      fee = {
        ...fee, value: fI(med), na: false,
        sub: m ? `${(med * m.refWeight / 1e12).toFixed(6)} XMR / ${fI(m.refWeight)} wt` : `${DASH} XMR / tx`,
      };
    }
    if (m) {
      fill = {
        ...fill,
        value: pw === null ? DASH : String(Math.round((pw / m.medianWeight) * 100)),
        na: pw === null,
        sub: `of the ${fKB(m.medianWeight)} KB median`,
      };
    }
  }

  const ref = mean ?? (i.target > 0 ? i.target : null);
  const refWord = mean !== null ? "mean" : "target";
  let next: StripCell = { key: "next", label: "next block", src: "model", value: DASH, unit: "elapsed", na: true, sub: DASH };
  if (tip && tip.timestamp !== null) {
    const el = Math.max(0, i.now - tip.timestamp);
    next = {
      ...next, value: fClk(el), na: false,
      sub: ref === null ? DASH : el > ref ? `past the ${fClk(ref)} ${refWord}` : `of a ${fClk(ref)} ${refWord}`,
    };
  }

  const hashrate: StripCell = i.difficulty > 0 && i.target > 0
    ? { key: "hashrate", label: "hashrate", src: "derived", value: (i.difficulty / i.target / 1e9).toFixed(2), unit: "GH/s", na: false, sub: `= difficulty ÷ ${fI(i.target)} s` }
    : { key: "hashrate", label: "hashrate", src: "derived", value: DASH, unit: "GH/s", na: true, sub: `= difficulty ÷ ${i.target > 0 ? fI(i.target) : DASH} s` };

  const weight: StripCell = i.weightMedian > 0
    ? { key: "weight", label: "weight", src: "network", value: fKB(i.weightMedian), unit: "KB", na: false, sub: `median · max ${i.weightLimit > 0 ? fKB(i.weightLimit) : DASH} KB` }
    : { key: "weight", label: "weight", src: "network", value: DASH, unit: "KB", na: true, sub: `median · max ${DASH} KB` };

  const peers: StripCell = { key: "peers", label: "peers", src: "network", value: DASH, unit: "", na: true, sub: "restricted RPC" };

  // A partial read makes every figure taken from it partial, the count included:
  // `txs_total` is the rows the read RETURNED.
  const note = a ? [qs.kind === "stale" ? `${fAge(qs.age)} old` : "", partOf(a)].filter(Boolean).join(" · ") : "";
  if (note) {
    mempool.note = note;
    fee.note = note;
    fill.note = note;
  }
  const mark = (at: number | null, ...cells: StripCell[]) => {
    if (at !== null) for (const c of cells) if (!c.na) c.note = `${fAge(i.now - at)} old`;
  };
  mark(i.blocksStaleAt, height, next);
  mark(i.networkStaleAt, hashrate, weight);
  return [height, mempool, fee, next, hashrate, weight, fill, peers];
}

/** The age of a held list, "" for any other state. */
export const ageNote = (qs: QueueStatus): string => (qs.kind === "stale" ? `pool list ${fAge(qs.age)} old` : "");

/** The chain cell's one line about the queue answer the slabs and forecast show. */
export function queueNote(qs: QueueStatus): string {
  if (qs.kind === "unavailable") return UNAVAILABLE_WORDS[qs.reason];
  const parts: string[] = [];
  if (qs.kind === "stale") {
    if (qs.cause) parts.push(UNAVAILABLE_WORDS[qs.cause]);
    parts.push(ageNote(qs));
  }
  if (qs.answer.truncated) parts.push(`first ${fI(qs.answer.rows.length)} of ${fI(qs.answer.total)} listed`);
  if (qs.answer.complete !== true) parts.push(`pool list: ${partOf(qs.answer)}`);
  const out = leftOutOfModel(qs.answer);
  if (out > 0) parts.push(`${fI(out)} of ${fI(qs.answer.total)} tx not in the model`);
  return parts.join(" · ");
}

/** `read in part`, `may be in part`, "" for a whole one. */
export const partOf = (a: QueueAnswer): string => PARTIAL_WORDS[String(a.complete)];

/** What is to be said beside a sum over the whole pool: why there is none, how old it is, that it is of a
 *  part. A cut list has the sum all the same, so that is said where its rows stand (`queueNote`). */
export function poolNote(qs: QueueStatus): string {
  if (qs.kind === "unavailable") return UNAVAILABLE_WORDS[qs.reason];
  const age = ageNote(qs);
  const part = partOf(qs.answer);
  return age && part ? `${age}, ${part}` : part ? `pool list: ${part}` : age;
}

/* ── the ribbon ─────────────────────────────────────────────────────────── */

/** A band: one dot per transaction by rank (0 = highest tier), highest first,
 *  and how many transactions the slab holds in all (`total` ≥ `ranks.length`;
 *  the difference is drawn as `+n`). null: no band at all. */
export interface Band {
  ranks: number[];
  total: number;
}

export interface MinedSlab {
  kind: "mined";
  key: string;
  height: number;
  conf: number;
  /** conf ≥ the unlock depth */
  unlocked: boolean;
  /** 0..1, weight ÷ the limit; null when either is unknown. */
  fill: number | null;
  /** 0..1 from the fee row's median rate; null (no tint) with no fee row. */
  heat: number | null;
  size: string;
  fees: string;
  rate: string;
  txs: string;
  age: string;
  delta: string;
  audit: { src: "session" | "recorded"; up: string; down: string; facts: string; title: string } | null;
  band: Band | null;
  label: string;
}
export interface ProjectedSlab {
  kind: "projected";
  key: string;
  height: number | null;
  state: "ok" | "unavailable" | "nomodel";
  words: string;
  fill: number | null;
  /** Cumulative block-1 weight share by rank, for the tier stripe: four stops in %. */
  stops: [number, number, number, number] | null;
  size: string;
  fees: string;
  rate: string;
  txs: string;
  eta: string;
  band: Band | null;
  label: string;
  title: string;
}
export interface QueuedSlab {
  kind: "queued";
  key: string;
  height: number | null;
  state: "ok" | "empty" | "unavailable" | "nomodel";
  words: string;
  size: string;
  txs: string;
  sub: string;
  band: Band | null;
  label: string;
}
export interface Divider {
  kind: "divider";
  key: string;
  caption: string;
  unlock: boolean;
}
export type RibbonItem = QueuedSlab | ProjectedSlab | MinedSlab | Divider;

export interface ForecastCell {
  n: number;
  floor: string;
  weight: string;
  /** 0..1, weight ÷ the median, for the cell's heat. */
  w: number;
  title: string;
}
export type Forecast =
  | { kind: "cells"; cells: ForecastCell[] }
  | { kind: "words"; words: string };

export interface Page {
  newest: number | null;
  queue: QueueStatus;
  strip: StripCell[];
  ribbon: RibbonItem[];
  forecast: Forecast;
  mean: number | null;
  /** How many blocks the mean is over. */
  meanOf: number | null;
  /** Where the dashed median line sits on a slab, 0..1 of its height: the median ÷ the limit; null (no line) when either is unknown. */
  medianAt: number | null;
  assumptions: string[] | null;
  rule: string | null;
  note: string;
}

/** Rows of a queue answer as a band: by rank, highest first. Unknown tiers are not dots but are counted. */
function rowsBand(rows: readonly QueueRow[], total: number): Band {
  const ranks = rows.filter((r) => r.tier !== null).map((r) => tierRank(r.tier as TierLabel)).sort((x, y) => x - y);
  return { ranks, total: Math.max(total, ranks.length) };
}

function feeBand(f: FeeRow): Band {
  const ranks: number[] = [];
  for (let k = 3; k >= 0; k--) for (let j = 0; j < f.n[k]; j++) ranks.push(3 - k);
  return { ranks, total: f.txs };
}

/** The band as words, for the slab's label: the canvas itself is hidden from assistive technology. */
function bandWords(b: Band | null): string {
  if (!b || !b.total) return "";
  const n = [0, 0, 0, 0];
  for (const r of b.ranks) n[r]++;
  return `; by fee tier ${n.map((x, r) => `${fI(x)} ${TIER_LABELS[3 - r]}`).join(", ")}`;
}

export function auditFacts(a: Audit): string {
  const v = (x: number | null) => (x === null ? DASH : fI(x));
  return `projected ${v(a.projected)} · matched ${v(a.matched)} · left out ${v(a.leftOut)} · pulled ${v(a.pulled)} · unseen ${v(a.unseen)} · projection ${fAge(a.age)} old`;
}

/** The block's audit: this session's own before the recorded one. */
export function auditMark(height: number, session: Audit | undefined, rec: BlockRecRow | undefined): MinedSlab["audit"] {
  const pick: ["session" | "recorded", Audit] | null = session ? ["session", session] : rec?.audit ? ["recorded", rec.audit] : null;
  if (!pick) return null;
  const [src, a] = pick;
  const up = a.pulled === null || a.unseen === null ? DASH : fI(a.pulled + a.unseen);
  const facts = auditFacts(a);
  return { src, up, down: fI(a.leftOut), facts, title: `Block ${fI(height)} audit (${src === "session" ? "this session" : "recorded"}): ${facts}` };
}

export function buildRibbon(i: PageInput, qs: QueueStatus, mean: number | null): RibbonItem[] {
  const tip = i.blocks[0] ?? null;
  const newest = tip ? tip.height : null;
  const a = qs.kind === "unavailable" ? null : qs.answer;
  const m = a?.model ?? null;
  const qKey = newest === null ? "q" : String(newest + 2);
  const pKey = newest === null ? "p" : String(newest + 1);
  const limit = i.weightLimit > 0 ? i.weightLimit : null;
  const unavailableWords = qs.kind === "unavailable" ? UNAVAILABLE_WORDS[qs.reason] : "";
  const past = a && pastNext(a);

  /* queued: everything the model does not place in block 1 */
  let queued: QueuedSlab;
  const qBase = { kind: "queued" as const, key: qKey, height: newest === null ? null : newest + 2 };
  if (!a) {
    queued = { ...qBase, state: "unavailable", words: unavailableWords, size: DASH, txs: DASH, sub: unavailableWords, band: null,
      label: `Queued blocks: ${unavailableWords}` };
  } else if (!m || !past) {
    queued = { ...qBase, state: "nomodel", words: "no model", size: DASH, txs: DASH, sub: "no model", band: null,
      label: "Queued blocks: no model, the node reported no block weight limit" };
  } else {
    const { txs: n, weight: ov } = past;
    queued = n > 0
      ? { ...qBase, state: "ok", words: "past the lip", size: fKB(ov), txs: `${fI(n)} tx waiting`, sub: "overflow",
          band: rowsBand(a.rows.filter((r) => r.block !== 1), n),
          label: `Queued past the next block: ${fKB(ov)} KB, ${fI(n)} transactions waiting (model)` }
      : { ...qBase, state: "empty", words: DASH, size: "+2", txs: DASH, sub: "nothing pending", band: null,
          label: "Queued past the next block: nothing pending (model)" };
  }

  /* projected: blocks[0] */
  const eta = mean !== null ? `~${fClk(mean)} mean` : i.target > 0 ? `~${fClk(i.target)} target` : DASH;
  let projected: ProjectedSlab;
  const pBase = { kind: "projected" as const, key: pKey, height: newest === null ? null : newest + 1 };
  if (!a) {
    projected = { ...pBase, state: "unavailable", words: unavailableWords, fill: null, stops: null, size: DASH, fees: DASH, rate: DASH, txs: DASH, eta, band: null,
      label: `Projected next block: ${unavailableWords}`, title: "" };
  } else if (!m || !a.blocks) {
    projected = { ...pBase, state: "nomodel", words: "no model", fill: null, stops: null, size: DASH, fees: DASH, rate: DASH, txs: DASH, eta, band: null,
      label: "Projected next block: no model, the node reported no block weight limit", title: "" };
  } else {
    const b = a.blocks[0];
    const rows1 = a.rows.filter((r) => r.block === 1);
    const byRank = [0, 0, 0, 0];
    for (const r of rows1) if (r.tier !== null && r.weight !== null) byRank[tierRank(r.tier)] += r.weight;
    const tot = byRank.reduce((s, x) => s + x, 0);
    let acc = 0;
    const stops = tot > 0 ? (byRank.map((x) => { acc += x; return Math.round((acc / tot) * 1000) / 10; }) as [number, number, number, number]) : null;
    const rate = b.txCount === 0 ? "empty" : i.agg === "mean" ? fI(Math.floor(b.fees / b.weight)) : b.median === null ? DASH : fI(b.median);
    const band = rowsBand(rows1, b.txCount);
    projected = {
      ...pBase, state: "ok", words: "projected · model",
      fill: limit === null ? null : Math.min(1, b.weight / limit),
      stops,
      size: fKB(b.weight), fees: fXMR(b.fees), rate, txs: `${fI(b.txCount)} tx`, eta,
      band,
      label: `Projected next block${pBase.height === null ? "" : ` ${fI(pBase.height)}`}: ${fKB(b.weight)} KB, ${fI(b.txCount)} transactions (model)${bandWords(band)}`,
      title: [`Projected by the queue model${qs.kind === "stale" ? ` · answer ${fAge(qs.age)} old` : ""}.`, m.rule, "Assumptions:", ...m.assumptions.map((x) => `· ${x}`)].filter(Boolean).join("\n"),
    };
  }

  const items: RibbonItem[] = [queued, projected, { kind: "divider", key: "now", caption: "now", unlock: false }];

  /* mined: the newest eleven */
  for (let k = 0; k < Math.min(RIBBON_MINED, i.blocks.length); k++) {
    const blk = i.blocks[k];
    const conf = newest === null ? 1 : newest - blk.height + 1;
    if (conf === i.unlock) items.push({ kind: "divider", key: "unlock", caption: `unlock · ${i.unlock} conf`, unlock: true });
    const prev = i.blocks.find((x) => x.height === blk.height - 1);
    const dt = prev && prev.timestamp !== null && blk.timestamp !== null ? blk.timestamp - prev.timestamp : null;
    const weight = blk.sizeKB > 0 ? Math.round(blk.sizeKB * 1000) : null;
    const f = i.fees?.rows.get(blk.height);
    const rec = i.record?.rows.get(blk.height);
    const rate = !f ? DASH : f.txs === 0 ? "empty" : i.agg === "mean" ? (f.bytes > 0 ? fI(Math.floor(f.fees / f.bytes)) : DASH) : f.rateMedian === null ? DASH : fI(f.rateMedian);
    const band = f ? feeBand(f) : null;
    items.push({
      kind: "mined",
      key: String(blk.height),
      height: blk.height,
      conf,
      unlocked: conf >= i.unlock,
      fill: weight === null || limit === null ? null : Math.min(1, weight / limit),
      heat: f ? (f.rateMedian === null ? 0 : heatOf(f.rateMedian)) : null,
      size: weight === null ? DASH : fKB(weight),
      fees: f ? fXMR(f.fees) : DASH,
      rate,
      txs: `${fI(blk.txs)} tx`,
      age: blk.timestamp === null ? DASH : `${fAge(i.now - blk.timestamp)} ago`,
      delta: dt !== null && dt > 0 ? fClk(dt) : DASH,
      audit: auditMark(blk.height, i.sessionAudits.get(blk.height), rec),
      band,
      label: `Block ${fI(blk.height)}, ${conf} confirmation${conf === 1 ? "" : "s"}, ${weight === null ? DASH : fKB(weight)} KB, ${fI(blk.txs)} transactions${bandWords(band)}`,
    });
  }
  return items;
}

export function buildForecast(qs: QueueStatus): Forecast {
  if (qs.kind === "unavailable") return { kind: "words", words: `No forecast: ${UNAVAILABLE_WORDS[qs.reason]}.` };
  const a = qs.answer;
  if (!a.model || !a.blocks) return { kind: "words", words: "No forecast: the node reported no block weight limit, so there is no model." };
  const med = a.model.medianWeight;
  return {
    kind: "cells",
    cells: a.blocks.map((b) => ({
      n: b.index,
      floor: b.floor === null ? DASH : fI(b.floor),
      weight: b.txCount > 0 ? `${(b.weight / 1000).toFixed(0)} KB` : "empty",
      w: Math.min(1, b.weight / med),
      title: `block +${b.index}: ${fI(b.txCount)} tx · ${fKB(b.weight)} KB · floor ${b.floor === null ? DASH : fI(b.floor)} pcn/wt`,
    })),
  };
}

export function buildPage(i: PageInput): Page {
  const qs = queueStatus(i.queue, i.now);
  const over = meanOver(i.record);
  const mean = over?.s ?? null;
  const m = qs.kind === "unavailable" ? null : qs.answer.model;
  return {
    newest: i.blocks[0]?.height ?? null,
    queue: qs,
    strip: buildStrip(i, qs, mean),
    ribbon: buildRibbon(i, qs, mean),
    forecast: buildForecast(qs),
    mean,
    meanOf: over?.of ?? null,
    medianAt: i.weightMedian > 0 && i.weightLimit > 0 ? Math.min(1, i.weightMedian / i.weightLimit) : null,
    assumptions: m ? m.assumptions : null,
    rule: m ? m.rule : null,
    note: [queueNote(qs), i.blocksStaleAt === null ? "" : `block list ${fAge(i.now - i.blocksStaleAt)} old`].filter(Boolean).join(" · "),
  };
}
