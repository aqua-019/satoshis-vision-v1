/* api/_record-core.js — shared constants and pure transforms for the scheduled
   recorder (`api/cron/record.js`) and the store-backed feeds in
   `api/feeds.js` (`?src=poolrecord`, `?src=chainrecord`, `?src=blockrecord`,
   `?src=blockfees`, `?src=blockattr`).

   Underscore-prefixed so Vercel excludes it from serverless routing.
   CommonJS with a literal object export so CommonJS handlers and ESM tests load cleanly.

   PURE. No network, no store, no `require` of api/xmr.js. Every function here
   returns NEW arrays/objects and never mutates an input, and none of them throws
   on any input: a value that is the wrong shape is a `null` / `false`, never an
   exception and never a repaired number.

   HEIGHT CONVENTION (load-bearing). `height` in a pool sample and in a chain
   hourly/daily sample is `get_info.height` exactly as `/api/xmr/network` reports
   it: monerod's block COUNT, the height the NEXT block will have. The newest
   existing block is therefore `height - 1`, and the blocks "since the previous
   sample" are the block heights `prev.height … top.height - 1`. `difficulty` in an
   hourly/daily sample is `get_info.difficulty`, the node's difficulty for the next
   block, again exactly as `/api/xmr/network` reports it. Seed points, by contrast,
   are real block headers `[header.height, header.timestamp, header.difficulty]` in
   block-height space, so `seedPlan` takes the NEWEST EXISTING BLOCK height
   (`top.height - 1`).

   A ZERO AND A FAILURE ARE DIFFERENT. `poolSample` returns `null` for a pool the
   node could not list; it returns a sample of real zeros for a pool the node
   listed and found empty. Nothing is interpolated, smoothed, carried forward or
   defaulted anywhere in this file.

   THE BLOCK RECORD (XMRIRISH-20261221-22). One row per mined block, one row per
   UTC day built from them, and the audit that sets each block beside the
   recorder's own projection of it (the queue model, api/_queue.js).
   `snapshot` keeps the 16-hex-character prefix of every pending transaction
   id as the model seated them — block 1 apart from the rest — and `auditBlock`
   compares a mined block's transaction list with it. Block `height` in a block
   row is the block's own height (NOT the count): a projection taken while
   `get_info.height` was H is a projection of the block whose height is H, so
   the audit pairs `snap.height` with the mined block's `height` exactly.
   An audit is only what was measured: no fresh matching projection, no audit
   (six nulls); a partial snapshot says nothing about what lay deeper
   (`pulled` and `unseen` null).

   THE BLOCK FEES (XMRIRISH-20261221-23). One row per height from the recorder's
   fees cursor up to the newest recorded block, in a ring beside the block rows
   and keyed by the same block `height`: what the block's transactions paid in
   total, their bytes, how many transactions and bytes fall in each of the node's
   four fee tiers, and the lowest, median and highest fee rate. A fee row is
   COMPLETE OR ABSENT: `feeRow` is `null` unless every transaction of the block
   was read and every number from it passed a range check, so a row is never
   built from part of a block, never estimated, never carried forward. Sizes are
   blob bytes (a node does not report a mined transaction's weight); the tier
   floors used are carried in the row.
   The checks of what a node sends for a mined block (`askableIds`, `minedBatch`,
   `txFeeFacts`) are used by `/api/xmr/block/<ref>/weights` too (api/_weights.js).

   THE FIRST TIMES (XMRIRISH-20261223-34). `first` in the 1-minute blob keeps, for
   each pending transaction, since when this recorder knows it: `firstAfter` makes
   it from the ids a run has listed, `firstFeed` gives it to `src=poolrecord`. A
   time is the clock of the run that first listed the id. It is never made
   earlier, worked out or repaired. An id that found no room gets no later time
   instead, as long as every run lists it. All this costs a node nothing (the
   pool is the one the run has read anyway) and the store no command. */

/* ── keys, caps, cadences ─────────────────────────────────────────────── */

const POOL_1M_KEY = 'xmri:record:pool:1m:v1';
const POOL_10M_KEY = 'xmri:record:pool:10m:v1';
const CHAIN_KEY = 'xmri:record:chain:v1';
const BLOCKS_KEY = 'xmri:record:blocks:v1';
const BLOCKDAYS_KEY = 'xmri:record:blockdays:v1';
const BLOCKFEES_KEY = 'xmri:record:blockfees:v1';
const BLOCKATTR_KEY = 'xmri:record:blockattr:v1';

const POOL_1M_MAX = 360;
const POOL_10M_MAX = 1008;
const CHAIN_HOURLY_MAX = 720;
const CHAIN_DAILY_MAX = 3650;
const BLOCKS_MAX = 720; // ~1 day of blocks at the 2-minute target
const BLOCKDAYS_MAX = 3650; // ~10 years of UTC days
const FEES_MAX = 240; // ~8 hours of blocks at the 2-minute target
const ATTR_MAX = 240; // ~8 hours of blocks; a named constant so a later handoff can raise it to 720
const ATTR_TAGS_MAX = 8; // the most tags of the extra field's order one attribution row keeps: the FIRST ones (nonce and mm stay whole-field facts)

/* At most this many new blocks are recorded in one run, OLDEST first from the
   record's newest row; the rest of a longer gap waits for the next runs. */
const BLOCKS_PER_RUN = 3;

/* At most this many fee rows are built in one run, OLDEST first, from the heights
   after the fee cursor (never below the block record's oldest row). */
const FEES_PER_RUN = 2;

/* A height the node failed to answer is tried again on the next run, and is passed
   (given up on, no row) once it is more than this many blocks below the block
   record's newest height. */
const FEES_RETRY_BLOCKS = 30;

/* The most transaction ids one block may claim before the fees part refuses it (20 batches while TX_BATCH_SIZE is 100); a block above it gets no row, never part of one. */
const FEES_MAX_TXS = 2000;

/* The audit snapshot: a transaction is kept as the first ID_PREFIX_HEX hex
   characters of its id (64 bits: a chance collision across a pool of a few
   thousand is ~1e-13). SNAP_IDS_MAX bounds the stored list; SNAP_MAX_AGE_S is
   the oldest a snapshot may be, at the time its block is seen, and still be
   compared with that block. */
const SNAP_IDS_MAX = 4000;
const SNAP_MAX_AGE_S = 150;
const ID_PREFIX_HEX = 16;

/* The first times: the most ids kept, the longest waiting ones, and how long an
   id is kept once the pool is without it. Nodes differ: what one has dropped or
   not got yet, the next run's node may list again. */
const FIRST_IDS_MAX = 1500;
const FIRST_GONE_S = 600;

const SEED_STEP = 15000;
const SEED_PER_RUN = 8;

/* Restated literal, deliberately NOT required from api/xmr.js: that module is the
   whole node cascade and this one is pure. api/_tests/verify-record.mjs asserts
   this equals xmr.js's `RESTRICTED_HEADER_SPAN` export, so drift is a gate failure. */
const RESTRICTED_HEADER_SPAN = 1000;

const POOL_RECENT_S = 30;
const COARSE_EVERY_S = 600;
const CHAIN_EVERY_S = 3600;
const DAILY_EVERY_S = 86400;

const POOL_FIELDS = Object.freeze([
  't', 'height', 'b0', 'b1', 'b2', 'b3', 'n0', 'n1', 'n2', 'n3', 'r0', 'r1', 'r2', 'r3',
]);
const HOURLY_FIELDS = Object.freeze(['t', 'height', 'difficulty', 'dt', 'nb', 'sd']);
const DAILY_FIELDS = Object.freeze(['t', 'height', 'difficulty']);
const SEED_FIELDS = Object.freeze(['height', 'timestamp', 'difficulty']);
const FIRST_FIELDS = Object.freeze(['id16', 't']);
const BLOCK_FIELDS = Object.freeze([
  'height', 'timestamp', 'seen', 'weight', 'txs', 'reward', 'difficulty', 'payouts',
  'projected', 'matched', 'left_out', 'pulled', 'unseen', 'age',
]);
const DAY_FIELDS = Object.freeze([
  'date', 'blocks', 'txs', 'weight', 'reward', 'first_timestamp', 'last_timestamp',
  'first_seen', 'last_seen', 'audited', 'projected', 'matched', 'left_out', 'pulled', 'unseen',
]);
const FEE_FIELDS = Object.freeze([
  'height', 'txs', 'fees', 'bytes', 'n0', 'n1', 'n2', 'n3', 'b0', 'b1', 'b2', 'b3',
  'rate_min', 'rate_median', 'rate_max', 'r0', 'r1', 'r2', 'r3',
]);
const ATTR_FIELDS = Object.freeze(['height', 'pool', 'evidence', 'wallet', 'outputs', 'tags', 'nonce', 'mm', 'rv']);

const POOL_RULE =
  "t is this job's clock (unix s); height is get_info.height as /api/xmr/network reports it (the block count; null when the node gave none); b0..b3 pending bytes and n0..n3 transaction counts per node fee tier, slow to fastest, from the node's own pool list; r0..r3 the node's four fee-tier floors (get_fee_estimate); a minute the node could not list is absent, never zero; nothing interpolated or carried forward.";

/* Follows POOL_RULE where an answer has first times. */
const FIRST_RULE =
  "first: t is this job's clock at the run that first listed and stored the transaction whose id begins with id16, so a t equal to since means pending since then or longer, and a transaction without a row has no known first time; a row stays for ten minutes after its transaction has left the pool.";

const CHAIN_RULE =
  "height is get_info.height (the block count; newest block is height-1) and difficulty the node's next-block difficulty, as /api/xmr/network reports them; dt, nb, sd are measured between this job's own hourly runs — dt by this job's clock, nb the blocks from the previous sample's height to this sample's height-1, sd the sum of those block headers' difficulty — and are null when not exactly measurable; daily repeats one hourly sample per day; seed points are one block header every 15000 blocks, with the header's own timestamp and difficulty.";

/* Four one-line statements, in the order a reader needs them. Frozen. */
const BLOCK_RULE = Object.freeze([
  `audit: each mined block is compared with the recorder's own projection of the next block (the queue model), taken up to ${SNAP_MAX_AGE_S} seconds (SNAP_MAX_AGE_S) before the recorder saw the block; projected is the transactions that projection put in block 1, matched those of them the block holds, left_out the rest, pulled the mined ones the recorder had placed deeper in the queue or seated nowhere, unseen the mined ones not in the projection at all; a block with no fresh projection has all six audit fields null; the miner's own transaction is never counted.`,
  'unseen includes transactions that arrived after that projection was taken; pulled and unseen are null when the projection kept only part of the queue.',
  "height is the block's height (not the block count); timestamp is the miner's own header timestamp and seen is this recorder's clock, at one-minute resolution; payouts is the number of outputs in the miner's transaction.",
  'day rows group blocks by the UTC date of seen; sums cover the blocks recorded that day; projected..unseen sum only audited blocks and are null when no block gave a number.',
]);

/* Four one-line statements for the fee rows. Frozen. */
const FEE_RULE = Object.freeze([
  "sizes are each transaction's blob in bytes, because a node does not report a mined transaction's weight; fees are piconero, from each transaction's own decoded JSON; the miner's transaction is not counted.",
  "rates are fee ÷ bytes in piconero per byte, floored to an integer; rate_median is the element at floor(n ÷ 2) of the ascending list of the block's rates; the three rates are null for a block with no transactions.",
  "n0..n3 and b0..b3 are the transactions and bytes in each node fee tier, slow to fastest, classified by the exact fee ÷ bytes with the same comparisons as /api/xmr; r0..r3 are the node's four fee-tier floors at the time the row was made, carried in the row.",
  "height is the block's own height, the key that joins a row to src=blockrecord; a row exists only for a block whose every transaction was read — never part of a block, never an estimate.",
]);

/* Four one-line statements for the attribution rows. Frozen. */
const ATTR_RULE = Object.freeze([
  "A pool is named only when the block itself proves it. viewkey: the coinbase output re-derives from the pool's published address and view key, and the pool took the whole reward or pays its miners inside the coinbase. shape: more than one output with tx_extra tags exactly 1·2·3, the form P2Pool builds; inferred, not proven.",
  'pool: null means nothing on the block proves a pool. It is not a solo block and not one pool. A pool that publishes no view key is never named here.',
  'rv is the registry version that judged the row. Rows are never re-judged. A height with no row was not examined.',
  "tags, nonce and mm describe the miner transaction's extra field: the tag order, the extra-nonce length in bytes, and the number of merge-mining tags; at most the first 8 tags are kept.",
]);

/* ── scalar helpers ───────────────────────────────────────────────────── */

function isFiniteNum(x) {
  return typeof x === 'number' && Number.isFinite(x);
}

function isCount(x) {
  return Number.isSafeInteger(x) && x >= 0;
}

/** The node's tip as `/api/xmr/network` reports it, or null. */
function tipHeight(info) {
  const h = info == null ? undefined : info.height;
  return Number.isSafeInteger(h) && h > 0 ? h : null;
}

/** `t` of the LAST element of a series, or null when there is none / it is not a finite number. */
function newestT(samples) {
  if (!Array.isArray(samples) || samples.length === 0) return null;
  const last = samples[samples.length - 1];
  if (!Array.isArray(last)) return null;
  return isFiniteNum(last[0]) ? last[0] : null;
}

/* ── pool ─────────────────────────────────────────────────────────────── */

/**
 * One pool sample from `handleMempool()`'s result, or null.
 * Reads ONLY `pool_list`, `fee_tiers`, `fee_histogram` — never `recent_txs`,
 * node lists or anything else the object carries.
 * `[t, height, b0,b1,b2,b3, n0,n1,n2,n3, r0,r1,r2,r3]`
 */
function poolSample(mempool, tipH, nowS) {
  if (mempool == null || typeof mempool !== 'object') return null;
  if (mempool.pool_list !== 'ok') return null;
  if (!isFiniteNum(nowS)) return null;

  const tiers = mempool.fee_tiers;
  if (!Array.isArray(tiers) || tiers.length !== 4) return null;
  for (let k = 0; k < 4; k++) {
    if (!isFiniteNum(tiers[k])) return null;
  }

  const hist = mempool.fee_histogram;
  if (!Array.isArray(hist) || hist.length !== 4) return null;
  for (let k = 0; k < 4; k++) {
    const b = hist[k];
    if (b == null || typeof b !== 'object') return null;
    if (!isFiniteNum(b.bytes) || !isFiniteNum(b.tx_count)) return null;
  }

  const height = Number.isSafeInteger(tipH) && tipH > 0 ? tipH : null;
  return [
    Math.floor(nowS),
    height,
    hist[0].bytes, hist[1].bytes, hist[2].bytes, hist[3].bytes,
    hist[0].tx_count, hist[1].tx_count, hist[2].tx_count, hist[3].tx_count,
    tiers[0], tiers[1], tiers[2], tiers[3],
  ];
}

/**
 * Append `sample` to a series, ascending by `t`. Returns a NEW array.
 * A sample whose `t` is not strictly newer than the newest stored `t` is refused
 * (the series is returned unchanged, as a copy): this never reorders and never
 * inserts out of order. Drops from the FRONT only, and only past `cap`.
 */
function appendRing(samples, sample, cap) {
  const base = Array.isArray(samples) ? samples : [];
  if (!Array.isArray(sample)) return base.slice();
  const last = newestT(base);
  if (last !== null && !(sample[0] > last)) return base.slice();
  const out = base.slice();
  out.push(sample);
  if (out.length > cap) return out.slice(out.length - cap);
  return out;
}

/* ── due-ness (all of them pure arithmetic on stored times) ───────────── */

/** True when the newest 1-minute sample is 30 s old or more (or there is none).
 *  A newest `t` in the FUTURE gives `nowS - t < 30`: not due. Intended. */
function poolDue(blob1m, nowS) {
  const t = newestT(blob1m == null ? null : blob1m.samples);
  return t === null || nowS - t >= POOL_RECENT_S;
}

/** Exactly COARSE_EVERY_S is due; one second short is not. */
function coarseDue(lastT, sampleT) {
  return lastT == null || sampleT - lastT >= COARSE_EVERY_S;
}

function chainDue(lastT, nowS) {
  return lastT == null || nowS - lastT >= CHAIN_EVERY_S;
}

function dailyDue(daily, sampleT) {
  const t = newestT(daily);
  return t === null || sampleT - t >= DAILY_EVERY_S;
}

/* ── chain ────────────────────────────────────────────────────────────── */

/** `{ height, difficulty }` of the node's tip, or null when either is not a usable count. */
function chainTop(info) {
  if (info == null || tipHeight(info) === null) return null;
  if (!isCount(info.difficulty)) return null;
  return { height: info.height, difficulty: info.difficulty };
}

/** The node's own block target, or null. NEVER 120 by default. */
function targetOf(info) {
  const t = info == null ? undefined : info.target;
  return isFiniteNum(t) && t > 0 ? t : null;
}

/**
 * The header request for the blocks since the previous sample, or null when no
 * call should be made. Blocks since `prev` are heights `prev[1] … top.height - 1`
 * (the same `end_height: now - 1` idiom as `historyHeaders` in api/xmr.js).
 * Span exactly RESTRICTED_HEADER_SPAN is a call; one more is null; nb 0 is null
 * (no call is needed — the node's height did not move).
 */
function chainSpan(prev, top) {
  if (!Array.isArray(prev) || top == null) return null;
  const nb = top.height - prev[1];
  if (!Number.isSafeInteger(nb) || nb <= 0 || nb > RESTRICTED_HEADER_SPAN) return null;
  return { start_height: prev[1], end_height: top.height - 1, count: nb };
}

/** Sum of difficulties when `headers` cover heights `start … start+n-1` EXACTLY, else null. */
function exactHeaderSum(headers, start, n) {
  if (!Array.isArray(headers) || headers.length !== n) return null;
  for (let i = 0; i < n; i++) {
    const h = headers[i];
    if (h == null || typeof h !== 'object' || !Number.isSafeInteger(h.height)) return null;
  }
  const sorted = headers.slice().sort((a, b) => a.height - b.height);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const h = sorted[i];
    if (h.height !== start + i) return null;
    if (!isCount(h.difficulty)) return null;
    sum += h.difficulty;
  }
  return Number.isSafeInteger(sum) ? sum : null;
}

/**
 * One hourly sample `[t, height, difficulty, dt, nb, sd]`, or null.
 * `dt`, `nb`, `sd` are null TOGETHER whenever they are not exactly measurable:
 * the first sample, a span past RESTRICTED_HEADER_SPAN (or a height that went
 * backwards), or headers that do not cover the span exactly.
 */
function chainSample(prev, top, headersSincePrev, nowS) {
  if (top == null || !isFiniteNum(nowS)) return null;
  const t = Math.floor(nowS);
  const height = top.height;
  const difficulty = top.difficulty;

  if (!Array.isArray(prev) || !isFiniteNum(prev[0]) || !isFiniteNum(prev[1])) {
    return [t, height, difficulty, null, null, null];
  }

  const dt = t - prev[0];
  const n = top.height - prev[1];
  if (n === 0) return [t, height, difficulty, dt, 0, 0];
  if (!Number.isSafeInteger(n) || n < 0 || n > RESTRICTED_HEADER_SPAN) {
    return [t, height, difficulty, null, null, null];
  }
  const sd = exactHeaderSum(headersSincePrev, prev[1], n);
  if (sd === null) return [t, height, difficulty, null, null, null];
  return [t, height, difficulty, dt, n, sd];
}

/* ── seed: one real block header every SEED_STEP blocks ───────────────── */

function seedInit() {
  return { step: SEED_STEP, next: 0, points: [] };
}

/** The next heights to fetch: multiples of SEED_STEP from `seed.next`, at most
 *  SEED_PER_RUN, never above `topHeight` (the newest EXISTING block height). */
function seedPlan(seed, topHeight) {
  if (!Number.isSafeInteger(topHeight) || topHeight < 0) return [];
  const rawNext = seed == null ? undefined : seed.next;
  const next = Number.isSafeInteger(rawNext) && rawNext >= 0 ? rawNext : 0;
  const out = [];
  for (let h = Math.ceil(next / SEED_STEP) * SEED_STEP; h <= topHeight && out.length < SEED_PER_RUN; h += SEED_STEP) {
    out.push(h);
  }
  return out;
}

/** `[height, timestamp, difficulty]` from a `get_block_header_by_height` result, or null.
 *  Timestamp 0 at height 0 is the node's own value and is valid — not "fixed". */
function seedPoint(result, height) {
  const bh = result == null ? undefined : result.block_header;
  if (bh == null || typeof bh !== 'object') return null;
  if (bh.height !== height) return null;
  if (!isCount(bh.timestamp) || !isCount(bh.difficulty)) return null;
  return [height, bh.timestamp, bh.difficulty];
}

/** True when nothing is left to fetch up to `topHeight`. False when `topHeight` is not usable. */
function seedComplete(seed, topHeight) {
  if (!Number.isSafeInteger(topHeight) || topHeight < 0) return false;
  return seedPlan(seed, topHeight).length === 0;
}

/* ── stored blobs: shape validators and fresh blobs ───────────────────── */

function isObj(v) {
  return v != null && typeof v === 'object';
}

/** `meta` is a hint, not a shape requirement: a missing or malformed one is not an error. */
function valid1m(v) {
  return isObj(v) && v.v === 1 && Array.isArray(v.samples);
}

function valid10m(v) {
  return isObj(v) && v.v === 1 && Array.isArray(v.samples);
}

function validChain(v) {
  if (!isObj(v) || v.v !== 1) return false;
  if (!Array.isArray(v.hourly) || !Array.isArray(v.daily)) return false;
  const s = v.seed;
  if (!isObj(s)) return false;
  if (s.step !== SEED_STEP) return false;
  if (!(Number.isSafeInteger(s.next) && s.next >= 0)) return false;
  return Array.isArray(s.points);
}

function new1m() {
  return {
    v: 1,
    updatedAt: null,
    samples: [],
    meta: { last10m: null, lastChain: null, lastBlock: null, lastFees: null, lastAttr: null, firstBlock: null },
    snap: null,
    first: null,
  };
}

function new10m() {
  return { v: 1, updatedAt: null, samples: [] };
}

function newChain() {
  return { v: 1, updatedAt: null, target: null, hourly: [], daily: [], seed: seedInit() };
}

/* ── row validators (rows are FILTERED for shape on the way out, never repaired) ── */

function poolRow(x) {
  if (!Array.isArray(x) || x.length !== 14) return false;
  if (!isFiniteNum(x[0])) return false;
  if (!(x[1] === null || (Number.isSafeInteger(x[1]) && x[1] > 0))) return false;
  for (let i = 2; i < 14; i++) {
    if (!isFiniteNum(x[i])) return false;
  }
  return true;
}

function hourlyRow(x) {
  if (!Array.isArray(x) || x.length !== 6) return false;
  for (let i = 0; i < 3; i++) {
    if (!isFiniteNum(x[i])) return false;
  }
  let nulls = 0;
  for (let i = 3; i < 6; i++) {
    if (x[i] === null) nulls++;
    else if (!isFiniteNum(x[i])) return false;
  }
  return nulls === 0 || nulls === 3;
}

function dailyRow(x) {
  return Array.isArray(x) && x.length === 3 && isFiniteNum(x[0]) && isFiniteNum(x[1]) && isFiniteNum(x[2]);
}

function seedRow(x) {
  return Array.isArray(x) && x.length === 3 && isFiniteNum(x[0]) && isFiniteNum(x[1]) && isFiniteNum(x[2]);
}

/* ── envelope builders (used by api/feeds.js) ─────────────────────────── */

function resOf(res) {
  return res === '10m' ? '10m' : '1m';
}

/** The `poolrecord` live envelope, or null when the stored blob is not the right shape.
 *  `first` is in the 1-minute answer only, null where the store has none, and the rule says
 *  what its `t` is only where it is there. */
function poolEnvelope(blob, res) {
  const r = resOf(res);
  if (!(r === '10m' ? valid10m(blob) : valid1m(blob))) return null;
  const first = r === '1m' ? firstFeed(blob.first) : null;
  return {
    source: 'poolrecord',
    status: 'live',
    res: r,
    updatedAt: typeof blob.updatedAt === 'string' ? blob.updatedAt : null,
    rule: first === null ? POOL_RULE : `${POOL_RULE} ${FIRST_RULE}`,
    fields: [...POOL_FIELDS],
    samples: blob.samples.filter(poolRow),
    ...(r === '1m' ? { first } : {}),
  };
}

function poolDegraded(res) {
  const r = resOf(res);
  return {
    source: 'poolrecord',
    status: 'unavailable',
    res: r,
    updatedAt: null,
    rule: POOL_RULE,
    fields: [...POOL_FIELDS],
    samples: [],
    ...(r === '1m' ? { first: null } : {}),
  };
}

/** The `chainrecord` live envelope, or null when the stored blob is not the right shape. */
function chainEnvelope(blob) {
  if (!validChain(blob)) return null;
  const hourly = blob.hourly.filter(hourlyRow);
  const newestHourly = hourly.length > 0 ? hourly[hourly.length - 1] : null;
  const complete = newestHourly !== null && seedComplete(blob.seed, newestHourly[1] - 1);
  return {
    source: 'chainrecord',
    status: 'live',
    updatedAt: typeof blob.updatedAt === 'string' ? blob.updatedAt : null,
    target: isFiniteNum(blob.target) && blob.target > 0 ? blob.target : null,
    rule: CHAIN_RULE,
    hourly: { fields: [...HOURLY_FIELDS], samples: hourly },
    daily: { fields: [...DAILY_FIELDS], samples: blob.daily.filter(dailyRow) },
    seed: {
      step: SEED_STEP,
      complete,
      fields: [...SEED_FIELDS],
      points: blob.seed.points.filter(seedRow),
    },
  };
}

function chainDegraded() {
  return {
    source: 'chainrecord',
    status: 'unavailable',
    updatedAt: null,
    target: null,
    rule: CHAIN_RULE,
    hourly: { fields: [...HOURLY_FIELDS], samples: [] },
    daily: { fields: [...DAILY_FIELDS], samples: [] },
    seed: { step: SEED_STEP, complete: false, fields: [...SEED_FIELDS], points: [] },
  };
}

/* ── the block record: the audit snapshot ─────────────────────────────── */

const PREFIX_RX = new RegExp(`^[0-9a-f]{${ID_PREFIX_HEX}}$`);
const DAY_RX = /^\d{4}-\d{2}-\d{2}$/;

/** The first ID_PREFIX_HEX hex characters of a transaction id, lower-cased, or null. */
function idPrefix(id) {
  if (typeof id !== 'string') return null;
  const p = id.toLowerCase().slice(0, ID_PREFIX_HEX);
  return PREFIX_RX.test(p) ? p : null;
}

/**
 * The audit snapshot `{ t, height, b1, rest, partial }`, or null.
 * `projection` is `projectQueue(...)`'s return (api/_queue.js); `rows` (optional)
 * are the pool rows it was built from. `b1` is the prefix of every entry the
 * model seats in block 1, in queue order; `rest` is the prefix of every OTHER
 * pending transaction: the other seated entries in queue order, then the rows
 * the model seats nowhere (double_spend_seen, no usable weight or fee) in row
 * order — a transaction the recorder saw is never "unseen". Null prefixes are
 * skipped and no prefix appears twice. When `b1` alone exceeds SNAP_IDS_MAX the
 * snapshot is null; when both together do, the deepest end of `rest` is cut
 * (order kept) and `partial` is true.
 */
function snapshot(projection, height, nowS, rows) {
  if (!isObj(projection) || !Array.isArray(projection.ordered)) return null;
  if (projection.blocks === null) return null;
  if (!Number.isSafeInteger(height) || height <= 0) return null;
  if (!isFiniteNum(nowS)) return null;

  const b1 = [];
  const b1Set = new Set();
  for (const e of projection.ordered) {
    if (!isObj(e) || e.block !== 1) continue;
    const p = idPrefix(e.key);
    if (p === null || b1Set.has(p)) continue;
    b1Set.add(p);
    b1.push(p);
  }
  if (b1.length > SNAP_IDS_MAX) return null;

  let rest = [];
  const restSet = new Set();
  for (const e of projection.ordered) {
    if (!isObj(e) || e.block === 1) continue;
    const p = idPrefix(e.key);
    if (p === null || b1Set.has(p) || restSet.has(p)) continue;
    restSet.add(p);
    rest.push(p);
  }
  if (Array.isArray(rows)) {
    for (const r of rows) {
      const p = isObj(r) ? idPrefix(r.txid) : null;
      if (p === null || b1Set.has(p) || restSet.has(p)) continue;
      restSet.add(p);
      rest.push(p);
    }
  }

  let partial = false;
  if (b1.length + rest.length > SNAP_IDS_MAX) {
    rest = rest.slice(0, SNAP_IDS_MAX - b1.length);
    partial = true;
  }
  return { t: Math.floor(nowS), height, b1, rest, partial };
}

function isPrefixList(a) {
  if (!Array.isArray(a)) return false;
  for (const x of a) {
    if (typeof x !== 'string' || !PREFIX_RX.test(x)) return false;
  }
  return true;
}

/** A stored snapshot is used only if it is exactly the shape `snapshot` writes. */
function validSnap(s) {
  if (!isObj(s)) return false;
  if (!isFiniteNum(s.t)) return false;
  if (!Number.isSafeInteger(s.height) || s.height <= 0) return false;
  if (!isPrefixList(s.b1) || !isPrefixList(s.rest)) return false;
  if (s.b1.length + s.rest.length > SNAP_IDS_MAX) return false;
  return typeof s.partial === 'boolean';
}

/**
 * `{ projected, matched, left_out, pulled, unseen, age }`, or null.
 * Null unless the snapshot is valid, is the projection OF THIS BLOCK
 * (`blockHeight === snap.height`), is no older than SNAP_MAX_AGE_S at `nowS`
 * (and not from the future), and every mined id can be measured (one id that
 * cannot be read makes the whole list unmeasurable). `minedIds` is a block's
 * `tx_hashes`, which excludes the miner's own transaction. A partial snapshot
 * leaves `pulled` and `unseen` null: it cannot say what lay deeper.
 */
function auditBlock(snap, blockHeight, minedIds, nowS) {
  if (!validSnap(snap)) return null;
  if (blockHeight !== snap.height) return null;
  if (!isFiniteNum(nowS)) return null;
  const age = Math.floor(nowS) - snap.t;
  if (!(age >= 0 && age <= SNAP_MAX_AGE_S)) return null;
  if (!Array.isArray(minedIds)) return null;

  const mined = new Set();
  for (const id of minedIds) {
    const p = idPrefix(id);
    if (p === null) return null;
    mined.add(p);
  }
  const b1Set = new Set(snap.b1);
  const restSet = new Set(snap.rest);
  let matched = 0;
  let pulled = 0;
  let unseen = 0;
  for (const p of mined) {
    if (b1Set.has(p)) matched++;
    else if (restSet.has(p)) pulled++;
    else unseen++;
  }
  const projected = b1Set.size;
  return {
    projected,
    matched,
    left_out: projected - matched,
    pulled: snap.partial ? null : pulled,
    unseen: snap.partial ? null : unseen,
    age,
  };
}

/* ── the first times ──────────────────────────────────────────────────── */

/* `first` as stored: `{ since, ids, gone }`. `ids` holds the ids of one time as one string, 16
   characters each, under the seconds from `since` to that time; `gone` holds the same for the ids the
   pool is without, under the seconds from `since` to the run that first missed them. That is 16 bytes
   an id and at most 14 for each time, of which there are far fewer. `"id":time` would be 30 for each
   id, and the store moves this blob twice a minute. `cut: true` is there while a pending transaction is
   without a time for want of room. */
const FIRST_IDS_RX = new RegExp(`^(?:[0-9a-f]{${ID_PREFIX_HEX}})+$`);

function packIds(rows, since) {
  const out = {};
  for (const [id, t] of rows) out[t - since] = (out[t - since] ?? '') + id;
  return out;
}

/* The entries of one stored map as `[time, value]`, or null when it is no map or a key is no time. */
function timesOf(map, since) {
  if (!isObj(map) || Array.isArray(map)) return null;
  const out = Object.entries(map).map(([after, value]) => [String(Number(after)) === after ? since + Number(after) : NaN, value]);
  return out.every(([t]) => Number.isSafeInteger(t)) ? out : null;
}

/* A stored `first` as rows `[id16, t, goneS]`, `goneS` null for one the pool held when it was last
   listed. Null when it is not exactly what `firstAfter` writes. */
function firstRows(first) {
  if (!isObj(first) || !isCount(first.since) || !(first.cut === undefined || first.cut === true)) return null;
  const gone = timesOf(first.gone, first.since);
  if (gone === null) return null;
  const rows = [];
  for (const [goneS, map] of [[null, first.ids], ...gone]) {
    const times = timesOf(map, first.since);
    if (times === null) return null;
    for (const [t, ids] of times) {
      if (typeof ids !== 'string' || !FIRST_IDS_RX.test(ids)) return null;
      for (let i = 0; i < ids.length; i += ID_PREFIX_HEX) rows.push([ids.slice(i, i + ID_PREFIX_HEX), t, goneS]);
    }
  }
  return new Set(rows.map(([id]) => id)).size === rows.length ? rows : null; // none twice
}

/**
 * `first` after a run at `nowS` whose node listed the transactions `ids`; `whole` says that these are
 * all of the pool. `ids` that are no list (the pool could not be listed) change nothing. A `first` that
 * is broken is none.
 *   • An id that is known keeps its time. A new one gets `nowS`.
 *   • Only a whole list says that an id is not in the pool, and only a whole list drops it, FIRST_GONE_S
 *     after the first that was without it. One that comes back later than that is new.
 *   • It is begun by a whole list only: whatever is not at `since` came later.
 *   • Above FIRST_IDS_MAX the ones that came last go. They are not in the record any more, so the next
 *     run would take them for new. While `cut` says that there are such, an id gets a time only if
 *     `snap`, the audit snapshot of the last listed run, shows that it was not pending then.
 */
function firstAfter(first, ids, whole, nowS, snap) {
  const known = firstRows(first);
  if (known === null && whole !== true) return null;
  if (!Array.isArray(ids) || !isCount(nowS)) return known === null ? null : first;

  const listed = new Set(ids.map(idPrefix));
  listed.delete(null);
  const rows = [];
  for (const [id, t, goneS] of known ?? []) {
    if (whole === true && goneS !== null && nowS - goneS >= FIRST_GONE_S) continue;
    if (listed.delete(id)) rows.push([id, t, null]);
    else rows.push([id, t, whole === true ? goneS ?? nowS : goneS]);
  }
  /* What is left of `listed` has no time yet. */
  const cutBefore = known !== null && first.cut === true;
  const before = cutBefore && validSnap(snap) && !snap.partial ? new Set([...snap.b1, ...snap.rest]) : null;
  let cut = cutBefore && whole !== true;
  for (const id of listed) {
    if (cutBefore && (before === null || before.has(id))) cut = true;
    else rows.push([id, nowS, null]);
  }
  rows.sort((a, b) => a[1] - b[1]);
  if (rows.length > FIRST_IDS_MAX) cut = true;
  const kept = rows.slice(0, FIRST_IDS_MAX);

  const since = known === null ? nowS : first.since;
  const gone = {};
  for (const goneS of new Set(kept.map((r) => r[2]))) {
    if (goneS !== null) gone[goneS - since] = packIds(kept.filter((r) => r[2] === goneS), since);
  }
  return {
    since,
    ids: packIds(kept.filter((r) => r[2] === null), since),
    gone,
    ...(cut ? { cut } : {}),
  };
}

/** `first` as `src=poolrecord` gives it: `{ since, fields, rows: [[id16, t], …] }`, the longest waiting
 *  one first, or null where the store has none that is usable. */
function firstFeed(first) {
  const rows = firstRows(first);
  if (rows === null) return null;
  return {
    since: first.since,
    fields: [...FIRST_FIELDS],
    rows: rows.map(([id, t]) => [id, t]).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)),
  };
}

/* ── the block record: one block ──────────────────────────────────────── */

/**
 * What one `get_block` result gives, or null: `{ header, minedIds, payouts }`.
 * The header must be the block asked for. `minedIds` is `tx_hashes` when the
 * node sent a list whose length is the header's own `num_txes`, `[]` for a
 * header that says it holds none, else null (no audit: the list cannot be
 * trusted to be the block's whole list). `payouts` is the number of outputs of
 * the miner's transaction, from the block's own JSON, or null.
 */
function blockFacts(result, height) {
  if (!isObj(result) || !Number.isSafeInteger(height)) return null;
  const header = result.block_header;
  if (!isObj(header) || header.height !== height) return null;

  let minedIds = null;
  if (Array.isArray(result.tx_hashes)) minedIds = result.tx_hashes.slice();
  else if (header.num_txes === 0) minedIds = [];
  if (minedIds !== null && minedIds.length !== header.num_txes) minedIds = null;

  let payouts = null;
  if (typeof result.json === 'string') {
    try {
      const j = JSON.parse(result.json);
      const vout = isObj(j) && isObj(j.miner_tx) ? j.miner_tx.vout : undefined;
      if (Array.isArray(vout)) payouts = vout.length;
    } catch (_) {
      payouts = null;
    }
  }
  return { header, minedIds, payouts };
}

/** The six audit columns of a row (`row.slice(8)`): all null, or a consistent audit. */
function auditTailValid(t) {
  if (!Array.isArray(t) || t.length !== 6) return false;
  if (t.every((v) => v === null)) return true;
  const [projected, matched, leftOut, pulled, unseen, age] = t;
  if (!isCount(projected) || !isCount(matched) || !isCount(leftOut) || !isCount(age)) return false;
  if (matched + leftOut !== projected) return false;
  if (pulled === null && unseen === null) return true;
  return isCount(pulled) && isCount(unseen);
}

/**
 * One stored block row, BLOCK_FIELDS order, or null:
 * `[height, timestamp, seen, weight, txs, reward, difficulty, payouts,
 *   projected, matched, left_out, pulled, unseen, age]`.
 * Every header field must be a non-negative integer — `block_weight`, never a
 * `block_size` stand-in. `seen` is the recorder's clock, floored. An audit that
 * is missing or inconsistent leaves the last six null.
 */
function blockRow(header, payouts, audit, nowS) {
  if (!isObj(header) || !isFiniteNum(nowS)) return null;
  const h = header;
  for (const v of [h.height, h.timestamp, h.block_weight, h.num_txes, h.reward, h.difficulty]) {
    if (!isCount(v)) return null;
  }
  let tail = [null, null, null, null, null, null];
  if (isObj(audit)) {
    const t = [audit.projected, audit.matched, audit.left_out, audit.pulled, audit.unseen, audit.age];
    if (auditTailValid(t)) tail = t;
  }
  return [
    h.height, h.timestamp, Math.floor(nowS), h.block_weight, h.num_txes, h.reward, h.difficulty,
    isCount(payouts) ? payouts : null,
    ...tail,
  ];
}

function blockRowValid(x) {
  if (!Array.isArray(x) || x.length !== 14) return false;
  for (let i = 0; i < 7; i++) {
    if (!isCount(x[i])) return false;
  }
  if (!(x[7] === null || isCount(x[7]))) return false;
  return auditTailValid(x.slice(8));
}

/* ── the block record: UTC days ───────────────────────────────────────── */

/** `'YYYY-MM-DD'`, the UTC date of `seenS` (unix seconds), or null. */
function dayKey(seenS) {
  if (!isFiniteNum(seenS)) return null;
  const d = new Date(Math.floor(seenS) * 1000);
  if (Number.isNaN(d.getTime())) return null;
  const s = d.toISOString().slice(0, 10);
  return DAY_RX.test(s) ? s : null;
}

function dayRowValid(x) {
  if (!Array.isArray(x) || x.length !== 15) return false;
  if (typeof x[0] !== 'string' || !DAY_RX.test(x[0])) return false;
  for (let i = 1; i <= 9; i++) {
    if (!isCount(x[i])) return false;
  }
  for (let i = 10; i < 15; i++) {
    if (!(x[i] === null || isCount(x[i]))) return false;
  }
  return true;
}

/* A running sum that skips what is not a number: a null stays a null until a
   number arrives, and a number is never turned back into a null. */
function addNum(sum, v) {
  if (!isFiniteNum(v)) return sum;
  return isFiniteNum(sum) ? sum + v : v;
}

/**
 * Fold one block row into a day. Returns a NEW 15-array, never mutates.
 * `day` null starts a day from `row` alone; otherwise the caller guarantees
 * `row` has the same UTC date as `day` (`dayFold` does). A row that is not a
 * valid block row changes nothing (the day comes back as a copy, or null); a
 * row whose sums would leave a day that is not a valid day (an unsafe sum) is
 * passed over the same way, so a stored day is always valid.
 * `projected … unseen` sum only the rows that give a number: a zero and an
 * absence are different.
 */
function dayAdd(day, row) {
  const base = dayRowValid(day) ? day : null;
  if (!blockRowValid(row)) return base === null ? null : base.slice();
  let candidate;
  if (base === null) {
    const date = dayKey(row[2]);
    if (date === null) return null;
    candidate = [
      date, 1, row[4], row[3], row[5], row[1], row[1], row[2], row[2],
      row[8] !== null ? 1 : 0,
      addNum(null, row[8]), addNum(null, row[9]), addNum(null, row[10]),
      addNum(null, row[11]), addNum(null, row[12]),
    ];
  } else {
    candidate = [
      base[0],
      base[1] + 1,
      base[2] + row[4],
      base[3] + row[3],
      base[4] + row[5],
      base[5],
      row[1],
      base[7],
      row[2],
      base[9] + (row[8] !== null ? 1 : 0),
      addNum(base[10], row[8]),
      addNum(base[11], row[9]),
      addNum(base[12], row[10]),
      addNum(base[13], row[11]),
      addNum(base[14], row[12]),
    ];
  }
  if (!dayRowValid(candidate)) return base === null ? null : base.slice();
  return candidate;
}

/**
 * Fold `rows` (in order) into `day`: `{ current, finished }`. Whenever a row's
 * UTC date differs from the current day's, the current day is finished and a
 * fresh day starts from that row. A row that is not valid is passed over.
 */
function dayFold(day, rows) {
  let current = dayRowValid(day) ? day.slice() : null;
  const finished = [];
  if (!Array.isArray(rows)) return { current, finished };
  for (const row of rows) {
    if (!blockRowValid(row)) continue;
    const k = dayKey(row[2]);
    if (k === null) continue;
    if (current !== null && current[0] !== k) {
      finished.push(current);
      current = null;
    }
    current = dayAdd(current, row);
  }
  return { current, finished };
}

/* ── the block record: blobs, rings, envelope ─────────────────────────── */

function validBlocks(v) {
  if (!isObj(v) || v.v !== 1 || !Array.isArray(v.rows)) return false;
  return v.day === undefined || v.day === null || dayRowValid(v.day);
}

function validDays(v) {
  return isObj(v) && v.v === 1 && Array.isArray(v.rows);
}

function newBlocks() {
  return { v: 1, updatedAt: null, rows: [], day: null };
}

function newDays() {
  return { v: 1, updatedAt: null, rows: [] };
}

/* Append `add` to `rows` where `keyOf` is strictly newer than the newest stored
   key (and than every row appended before it); a NEW array; drops from the
   FRONT only, and only past `cap`. Never reorders, never inserts. */
function appendKeyed(rows, add, cap, keyOf, floor) {
  const out = Array.isArray(rows) ? rows.slice() : [];
  const newestRow = out.length > 0 ? out[out.length - 1] : null;
  let newest = newestRow === null ? floor : keyOf(newestRow);
  if (newest === null) newest = floor;
  if (Array.isArray(add)) {
    for (const r of add) {
      const k = keyOf(r);
      if (k === null || !(k > newest)) continue;
      out.push(r);
      newest = k;
    }
  }
  return out.length > cap ? out.slice(out.length - cap) : out;
}

function rowHeight(r) {
  return Array.isArray(r) && Number.isSafeInteger(r[0]) ? r[0] : null;
}

function rowDate(r) {
  return Array.isArray(r) && typeof r[0] === 'string' ? r[0] : null;
}

/** NEW array: each row of `newRows` whose height is strictly above the newest stored height is appended. */
function appendRows(rows, newRows, cap) {
  return appendKeyed(rows, newRows, cap, rowHeight, -1);
}

/** NEW array: each day of `addDays` whose date is strictly after the newest stored date is appended. */
function appendDays(rows, addDays, cap) {
  return appendKeyed(rows, addDays, cap, rowDate, '');
}

/** The `blockrecord` live envelope, or null when the stored blocks blob is not the right shape. */
function blockEnvelope(blocksBlob, daysBlob) {
  if (!validBlocks(blocksBlob)) return null;
  return {
    source: 'blockrecord',
    status: 'live',
    updatedAt: typeof blocksBlob.updatedAt === 'string' ? blocksBlob.updatedAt : null,
    rule: [...BLOCK_RULE],
    fields: [...BLOCK_FIELDS],
    rows: blocksBlob.rows.filter(blockRowValid),
    day: { fields: [...DAY_FIELDS], current: dayRowValid(blocksBlob.day) ? blocksBlob.day : null },
    days: {
      fields: [...DAY_FIELDS],
      rows: validDays(daysBlob) ? daysBlob.rows.filter(dayRowValid) : [],
    },
  };
}

function blockDegraded() {
  return {
    source: 'blockrecord',
    status: 'unavailable',
    updatedAt: null,
    rule: [...BLOCK_RULE],
    fields: [...BLOCK_FIELDS],
    rows: [],
    day: { fields: [...DAY_FIELDS], current: null },
    days: { fields: [...DAY_FIELDS], rows: [] },
  };
}

/* ── the block fees: one block's transactions, summed ─────────────────── */

const TXID_RX = /^[0-9a-f]{64}$/;
const HEX_RX = /^[0-9a-fA-F]+$/;

/**
 * The node's four-floor classification, the same four `<` comparisons as
 * `feeTierIndex` in api/xmr.js: `-1` unless `tiers` is four entries and `rate`
 * is finite; then 0 below `tiers[1]`, 1 below `tiers[2]`, 2 below `tiers[3]`, else 3.
 * A LOCAL COPY, because this file is pure and may not `require` api/xmr.js
 * (the whole node cascade); `verify-record` pins parity with the exported one
 * at every boundary, so drift is a gate failure.
 */
function tierIndex(rate, tiers) {
  if (!Array.isArray(tiers) || tiers.length !== 4 || !Number.isFinite(rate)) return -1;
  if (rate < tiers[1]) return 0;
  if (rate < tiers[2]) return 1;
  if (rate < tiers[3]) return 2;
  return 3;
}

/** A transaction id as monerod writes it: 64 lower-case hex characters. */
function isTxid(x) {
  return typeof x === 'string' && TXID_RX.test(x);
}

/* The byte length of one hex string, or null when it is not a non-empty, even-length hex string. */
function hexBytes(x) {
  if (typeof x !== 'string' || x.length === 0 || x.length % 2 !== 0 || !HEX_RX.test(x)) return null;
  return x.length / 2;
}

/** The decoded JSON of a `/get_transactions` entry, sent as text or as an object, or null. */
function decodedTx(raw) {
  try {
    const json = typeof raw.as_json === 'string' ? JSON.parse(raw.as_json) : raw.as_json;
    return isObj(json) ? json : null;
  } catch (_) {
    return null;
  }
}

/**
 * What one `/get_transactions` entry gives the fee row, or null when it is not
 * an object: `{ hash, fee, size, inPool, blockHeight }`. Reads ONLY `tx_hash`,
 * `as_json`, `as_hex` (or `pruned_as_hex` + `prunable_as_hex`), `in_pool` and
 * `block_height`.
 *   • `fee` is `rct_signatures.txnFee` of the decoded JSON EXACTLY as found
 *     (any type; undefined when a link is missing) — no default, no 0, never
 *     `parseTransaction`'s `?? 0`. `feeRow` is the validator.
 *   • `size` is the blob in bytes, or null. NOT `txSizeFromEntry`: that counts
 *     a pruned blob whose prunable half is missing as if it were the whole
 *     blob, which undercounts; here both halves must be present.
 */
function txFeeFacts(raw) {
  try {
    if (!isObj(raw)) return null;
    const hash = isTxid(raw.tx_hash) ? raw.tx_hash : null;

    const json = decodedTx(raw);
    const fee = json !== null && isObj(json.rct_signatures) ? json.rct_signatures.txnFee : undefined;

    let size = hexBytes(raw.as_hex);
    if (size === null) {
      const a = hexBytes(raw.pruned_as_hex);
      const b = hexBytes(raw.prunable_as_hex);
      size = a !== null && b !== null ? a + b : null;
    }

    return {
      hash,
      fee,
      size,
      inPool: raw.in_pool === true,
      blockHeight: Number.isSafeInteger(raw.block_height) ? raw.block_height : null,
    };
  } catch (_) {
    return null;
  }
}

/** A block's own list of transaction ids, if all of them can be asked for, else null: at most
 *  FEES_MAX_TXS, each one an id and none twice. */
function askableIds(ids) {
  if (!Array.isArray(ids) || ids.length > FEES_MAX_TXS) return null;
  return ids.every(isTxid) && new Set(ids).size === ids.length ? ids : null;
}

/**
 * What one `/get_transactions` answer holds of the mined transactions `ids`: a Map from each id to
 * `read(entry)`, or null unless it has every one of them exactly once and nothing else, none still in
 * the pool, none from another block than `height` (a node may leave that out: `blockHeight` is null),
 * and each with a fee that is a non-negative integer and a size that is a positive one.
 */
function minedBatch(answer, ids, height, read = txFeeFacts) {
  if (!isObj(answer) || !Array.isArray(answer.txs) || !Array.isArray(ids) || answer.txs.length !== ids.length) return null;
  const asked = new Set(ids);
  const got = new Map();
  for (const entry of answer.txs) {
    const t = read(entry);
    if (
      t === null ||
      t.hash === null ||
      !asked.has(t.hash) ||
      got.has(t.hash) ||
      t.inPool !== false ||
      !(t.blockHeight === null || t.blockHeight === height) ||
      !isCount(t.fee) ||
      !(Number.isSafeInteger(t.size) && t.size > 0)
    ) {
      return null;
    }
    got.set(t.hash, t);
  }
  return got;
}

/**
 * One fee row, FEE_FIELDS order, or null:
 * `[height, txs, fees, bytes, n0..n3, b0..b3, rate_min, rate_median, rate_max, r0..r3]`.
 * `txs` is `[{ fee, size }]`, EVERY transaction of the block. Null unless
 * `height` is a count, `tiers` is four finite numbers, and every transaction
 * has a fee that is a non-negative safe integer and a size that is a positive
 * safe integer; every sum is checked as it grows and one that leaves the safe
 * integers is null. Tier `k` is `tierIndex(fee / size, tiers)` on the EXACT
 * rate; the three rates are `floor(fee / size)`, the median being the element
 * at `floor(n / 2)` of the ascending list. A block with no transactions is a
 * row of zeros with the three rates null.
 */
function feeRow(height, txs, tiers) {
  try {
    if (!isCount(height)) return null;
    if (!Array.isArray(tiers) || tiers.length !== 4) return null;
    for (let k = 0; k < 4; k++) {
      if (!isFiniteNum(tiers[k])) return null;
    }
    if (!Array.isArray(txs)) return null;

    let fees = 0;
    let bytes = 0;
    const n = [0, 0, 0, 0];
    const b = [0, 0, 0, 0];
    const rates = [];
    for (const t of txs) {
      if (!isObj(t) || !isCount(t.fee) || !Number.isSafeInteger(t.size) || t.size <= 0) return null;
      const k = tierIndex(t.fee / t.size, tiers);
      if (k < 0) return null;
      fees += t.fee;
      if (!Number.isSafeInteger(fees)) return null;
      bytes += t.size;
      if (!Number.isSafeInteger(bytes)) return null;
      n[k] += 1;
      b[k] += t.size;
      if (!Number.isSafeInteger(b[k])) return null;
      rates.push(Math.floor(t.fee / t.size));
    }

    let rmin = null;
    let rmed = null;
    let rmax = null;
    if (rates.length > 0) {
      rates.sort((x, y) => x - y);
      rmin = rates[0];
      rmed = rates[Math.floor(rates.length / 2)];
      rmax = rates[rates.length - 1];
    }
    return [
      height, txs.length, fees, bytes,
      n[0], n[1], n[2], n[3],
      b[0], b[1], b[2], b[3],
      rmin, rmed, rmax,
      tiers[0], tiers[1], tiers[2], tiers[3],
    ];
  } catch (_) {
    return null;
  }
}

/** A stored fee row is used only if it is exactly the shape `feeRow` writes. */
function feeRowValid(x) {
  if (!Array.isArray(x) || x.length !== 19) return false;
  for (let i = 0; i < 12; i++) {
    if (!isCount(x[i])) return false;
  }
  if (x[4] + x[5] + x[6] + x[7] !== x[1]) return false;
  if (x[8] + x[9] + x[10] + x[11] !== x[3]) return false;
  if (x[1] === 0) {
    if (x[2] !== 0 || x[3] !== 0) return false;
    if (x[12] !== null || x[13] !== null || x[14] !== null) return false;
  } else {
    if (!isCount(x[12]) || !isCount(x[13]) || !isCount(x[14])) return false;
    if (!(x[12] <= x[13] && x[13] <= x[14])) return false;
  }
  for (let i = 15; i < 19; i++) {
    if (!isFiniteNum(x[i])) return false;
  }
  return true;
}

function validFees(v) {
  return isObj(v) && v.v === 1 && Array.isArray(v.rows);
}

function newFees() {
  return { v: 1, updatedAt: null, rows: [] };
}

/** NEW array: each fee row whose height is strictly above the newest stored height is appended; front-drop past `cap`. */
function appendFeeRows(rows, newRows, cap) {
  return appendKeyed(rows, newRows, cap, rowHeight, -1);
}

/** The `blockfees` live envelope, or null when the stored blob is not the right shape. */
function feeEnvelope(blob) {
  if (!validFees(blob)) return null;
  return {
    source: 'blockfees',
    status: 'live',
    updatedAt: typeof blob.updatedAt === 'string' ? blob.updatedAt : null,
    rule: [...FEE_RULE],
    fields: [...FEE_FIELDS],
    rows: blob.rows.filter(feeRowValid),
  };
}

function feeDegraded() {
  return {
    source: 'blockfees',
    status: 'unavailable',
    updatedAt: null,
    rule: [...FEE_RULE],
    fields: [...FEE_FIELDS],
    rows: [],
  };
}

/* ── the block attribution: which pool a block was proven to be paid to ── */

const ATTR_POOL_RX = /^[a-z][A-Za-z0-9]{0,31}$/;
const ATTR_TAGS_RX = /^(?:[0-4](?:\.[0-4]){0,7})?$/; // 0 to ATTR_TAGS_MAX (8) tags, each 0..4, dot-joined: a stored row never holds a 9th

/**
 * One attribution row, ATTR_FIELDS order, or null:
 * `[height, pool, evidence, wallet, outputs, tags, nonce, mm, rv]`.
 * `proof` is `proveCoinbase(...)`'s result (api/_viewkey.js); `rv` the registry
 * version that judged it. Nothing else is repaired or defaulted: the row is built
 * from the proof's own columns and is null unless `attrRowValid` accepts it, so an
 * unreadable miner transaction (a null proof) gives no row, and a readable
 * coinbase gets one, except a coinbase of more than MAX_PAYOUT_OUTPUTS (256)
 * outputs that is not P2Pool-shaped, which `proveCoinbase` does not examine (a
 * null proof). The one transformation: a tag order longer than
 * ATTR_TAGS_MAX is CUT to its first ATTR_TAGS_MAX tags (`split('.', ATTR_TAGS_MAX)`,
 * so the work is bounded however long the proof's string is); `nonce` and `mm`
 * stay the facts of the WHOLE extra field, exactly as the proof gives them.
 */
function attrRow(height, proof, rv) {
  try {
    if (!isObj(proof)) return null;
    const tags = typeof proof.tags === 'string' ? proof.tags.split('.', ATTR_TAGS_MAX).join('.') : proof.tags;
    const row = [height, proof.pool, proof.evidence, proof.wallet, proof.outputs, tags, proof.nonce, proof.mm, rv];
    return attrRowValid(row) ? row : null;
  } catch (_) {
    return null;
  }
}

/**
 * A stored attribution row is used only if it is exactly the shape `attrRow`
 * writes. All of: 9 columns; `height` a count; `evidence` null, 'viewkey' or
 * 'shape'; evidence null → pool and wallet null; 'shape' → pool 'p2pool', wallet
 * null, more than one output, tags exactly '1.2.3'; 'viewkey' → pool a registry-id
 * shaped string other than 'p2pool', wallet a count, a '1' (public key) tag among
 * the tags; `outputs` a safe integer of 1 or more; `tags` 0 to 8 tags each 0..4
 * (a 9th tag in a stored row is invalid); `nonce` null exactly when there is no
 * '2' tag, else an integer 0..127; `mm` a count equal to the number of '3' tags;
 * `rv` a safe integer of 1 or more.
 * WHEN THE ORDER MAY HAVE BEEN CUT (`full`: exactly ATTR_TAGS_MAX tags listed),
 * `tags` is only the first tags of a longer order, so three facts may sit beyond
 * it: a numeric `nonce` is valid without a '2' in the list, `mm` may EXCEED the
 * '3' tags listed (never fall short of them), and a 'viewkey' row is valid
 * without a '1' in the list. `nonce` null still means no '2' in the list. With
 * fewer than ATTR_TAGS_MAX tags the list is the whole order and every check is
 * exact.
 */
function attrRowValid(x) {
  try {
    if (!Array.isArray(x) || x.length !== 9) return false;
    const [height, pool, evidence, wallet, outputs, tags, nonce, mm, rv] = x;
    if (!isCount(height)) return false;
    if (!(evidence === null || evidence === 'viewkey' || evidence === 'shape')) return false;
    if (!Number.isSafeInteger(outputs) || outputs < 1) return false;
    if (typeof tags !== 'string' || !ATTR_TAGS_RX.test(tags)) return false;
    const list = tags === '' ? [] : tags.split('.');
    if (list.length > ATTR_TAGS_MAX) return false;
    const full = list.length === ATTR_TAGS_MAX; // the order may have been cut: a '1', '2' or '3' may lie beyond it
    if (nonce === null) {
      if (list.includes('2')) return false;
    } else {
      if (!Number.isSafeInteger(nonce) || nonce < 0 || nonce > 127) return false;
      if (!list.includes('2') && !full) return false;
    }
    if (!isCount(mm)) return false;
    const listed3 = list.filter((t) => t === '3').length;
    if (!(mm === listed3 || (full && mm > listed3))) return false;
    if (!Number.isSafeInteger(rv) || rv < 1) return false;

    if (evidence === null) return pool === null && wallet === null;
    if (evidence === 'shape') return pool === 'p2pool' && wallet === null && outputs > 1 && tags === '1.2.3';
    return (
      typeof pool === 'string' &&
      ATTR_POOL_RX.test(pool) &&
      pool !== 'p2pool' &&
      isCount(wallet) &&
      (list.includes('1') || full)
    );
  } catch (_) {
    return false;
  }
}

function validAttr(v) {
  return isObj(v) && v.v === 1 && Array.isArray(v.rows);
}

function newAttr() {
  return { v: 1, updatedAt: null, rows: [] };
}

/** NEW array: each attribution row whose height is strictly above the newest stored height is appended; front-drop past `cap`. */
function appendAttrRows(rows, newRows, cap) {
  return appendKeyed(rows, newRows, cap, rowHeight, -1);
}

/**
 * `{ from, to, blocks, byPool, unattributed, mergeMined }` over the rows that pass
 * `attrRowValid`. `from`/`to` are the lowest and highest height (null when there
 * is none); `byPool` is a NULL-PROTOTYPE object with a key only for a pool id that
 * occurs, each `{ viewkey, shape }` counts, so `constructor` and `__proto__` can
 * never collide with an inherited name; `unattributed` counts rows with `pool: null`
 * and `mergeMined` rows with `mm > 0`. A non-array is the empty summary.
 */
function attrSummary(rows) {
  const out = { from: null, to: null, blocks: 0, byPool: Object.create(null), unattributed: 0, mergeMined: 0 };
  try {
    if (!Array.isArray(rows)) return out;
    for (const r of rows) {
      if (!attrRowValid(r)) continue;
      const h = r[0];
      if (out.from === null || h < out.from) out.from = h;
      if (out.to === null || h > out.to) out.to = h;
      out.blocks += 1;
      if (r[1] === null) {
        out.unattributed += 1;
      } else {
        if (out.byPool[r[1]] === undefined) out.byPool[r[1]] = { viewkey: 0, shape: 0 };
        out.byPool[r[1]][r[2]] += 1;
      }
      if (r[7] > 0) out.mergeMined += 1;
    }
    return out;
  } catch (_) {
    return { from: null, to: null, blocks: 0, byPool: Object.create(null), unattributed: 0, mergeMined: 0 };
  }
}

const strOrNull = (x) => (typeof x === 'string' ? x : null);

/**
 * The PUBLIC registry: `[{ id, name, site, address, coinbasePayouts, enabled,
 * source, checked, version }]`, one per object entry, `address` the FIRST wallet's
 * address (null when there is none). Built field by field — it never copies
 * `viewKey` and never copies `wallets`. A non-array is `[]`.
 */
function attrRegistry(entries, version) {
  try {
    if (!Array.isArray(entries)) return [];
    const out = [];
    for (const e of entries) {
      if (!isObj(e)) continue;
      const w0 = Array.isArray(e.wallets) && isObj(e.wallets[0]) ? e.wallets[0] : null;
      out.push({
        id: strOrNull(e.id),
        name: strOrNull(e.name),
        site: strOrNull(e.site),
        address: w0 === null ? null : strOrNull(w0.address),
        coinbasePayouts: e.coinbasePayouts === true,
        enabled: e.enabled === true,
        source: strOrNull(e.source),
        checked: strOrNull(e.checked),
        version: Number.isSafeInteger(version) ? version : null,
      });
    }
    return out;
  } catch (_) {
    return [];
  }
}

/* The envelope projects a registry again, keeping only the nine public keys of
   an object entry: handed raw pool entries it would still carry no view key. */
const ATTR_REGISTRY_KEYS = Object.freeze(['id', 'name', 'site', 'address', 'coinbasePayouts', 'enabled', 'source', 'checked', 'version']);
function publicRegistry(registry) {
  if (!Array.isArray(registry)) return [];
  const out = [];
  for (const e of registry) {
    if (!isObj(e)) continue;
    const o = {};
    for (const k of ATTR_REGISTRY_KEYS) if (Object.hasOwn(e, k)) o[k] = e[k];
    out.push(o);
  }
  return out;
}

/** The `blockattr` live envelope, or null when the stored blob is not the right shape. */
function attrEnvelope(blob, registry) {
  if (!validAttr(blob)) return null;
  const rows = blob.rows.filter(attrRowValid);
  return {
    source: 'blockattr',
    status: 'live',
    updatedAt: typeof blob.updatedAt === 'string' ? blob.updatedAt : null,
    rule: [...ATTR_RULE],
    fields: [...ATTR_FIELDS],
    rows,
    registry: publicRegistry(registry),
    summary: attrSummary(rows),
  };
}

function attrDegraded(registry) {
  return {
    source: 'blockattr',
    status: 'unavailable',
    updatedAt: null,
    rule: [...ATTR_RULE],
    fields: [...ATTR_FIELDS],
    rows: [],
    registry: publicRegistry(registry),
    summary: attrSummary([]),
  };
}

module.exports = {
  POOL_1M_KEY,
  POOL_10M_KEY,
  CHAIN_KEY,
  BLOCKS_KEY,
  BLOCKDAYS_KEY,
  BLOCKFEES_KEY,
  BLOCKATTR_KEY,
  POOL_1M_MAX,
  POOL_10M_MAX,
  CHAIN_HOURLY_MAX,
  CHAIN_DAILY_MAX,
  BLOCKS_MAX,
  BLOCKDAYS_MAX,
  FEES_MAX,
  ATTR_MAX,
  ATTR_TAGS_MAX,
  FEES_RETRY_BLOCKS,
  BLOCKS_PER_RUN,
  FEES_PER_RUN,
  FEES_MAX_TXS,
  SNAP_IDS_MAX,
  SNAP_MAX_AGE_S,
  ID_PREFIX_HEX,
  FIRST_IDS_MAX,
  FIRST_GONE_S,
  FIRST_FIELDS,
  FIRST_RULE,
  BLOCK_FIELDS,
  DAY_FIELDS,
  FEE_FIELDS,
  ATTR_FIELDS,
  BLOCK_RULE,
  FEE_RULE,
  ATTR_RULE,
  SEED_STEP,
  SEED_PER_RUN,
  RESTRICTED_HEADER_SPAN,
  POOL_RECENT_S,
  COARSE_EVERY_S,
  CHAIN_EVERY_S,
  DAILY_EVERY_S,
  POOL_FIELDS,
  HOURLY_FIELDS,
  DAILY_FIELDS,
  SEED_FIELDS,
  POOL_RULE,
  CHAIN_RULE,
  isFiniteNum,
  isCount,
  tipHeight,
  newestT,
  poolSample,
  appendRing,
  poolDue,
  coarseDue,
  chainDue,
  dailyDue,
  chainTop,
  targetOf,
  chainSpan,
  chainSample,
  seedInit,
  seedPlan,
  seedPoint,
  seedComplete,
  valid1m,
  valid10m,
  validChain,
  new1m,
  new10m,
  newChain,
  poolRow,
  hourlyRow,
  dailyRow,
  seedRow,
  poolEnvelope,
  poolDegraded,
  chainEnvelope,
  chainDegraded,
  idPrefix,
  snapshot,
  validSnap,
  firstAfter,
  firstFeed,
  auditBlock,
  blockFacts,
  blockRow,
  blockRowValid,
  dayKey,
  dayAdd,
  dayFold,
  dayRowValid,
  validBlocks,
  validDays,
  newBlocks,
  newDays,
  appendRows,
  rowHeight,
  appendDays,
  blockEnvelope,
  blockDegraded,
  tierIndex,
  isTxid,
  hexBytes,
  decodedTx,
  txFeeFacts,
  askableIds,
  minedBatch,
  feeRow,
  feeRowValid,
  validFees,
  newFees,
  appendFeeRows,
  feeEnvelope,
  feeDegraded,
  attrRow,
  attrRowValid,
  validAttr,
  newAttr,
  appendAttrRows,
  attrSummary,
  attrRegistry,
  attrEnvelope,
  attrDegraded,
};
