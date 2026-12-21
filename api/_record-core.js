/* api/_record-core.js — shared constants and pure transforms for the scheduled
   recorder (`api/cron/record.js`) and the two store-backed feeds in
   `api/feeds.js` (`?src=poolrecord`, `?src=chainrecord`).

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
   defaulted anywhere in this file. */

/* ── keys, caps, cadences ─────────────────────────────────────────────── */

const POOL_1M_KEY = 'xmri:record:pool:1m:v1';
const POOL_10M_KEY = 'xmri:record:pool:10m:v1';
const CHAIN_KEY = 'xmri:record:chain:v1';

const POOL_1M_MAX = 360;
const POOL_10M_MAX = 1008;
const CHAIN_HOURLY_MAX = 720;
const CHAIN_DAILY_MAX = 3650;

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

const POOL_RULE =
  "t is this job's clock (unix s); height is get_info.height as /api/xmr/network reports it (the block count; null when the node gave none); b0..b3 pending bytes and n0..n3 transaction counts per node fee tier, slow to fastest, from the node's own pool list; r0..r3 the node's four fee-tier floors (get_fee_estimate); a minute the node could not list is absent, never zero; nothing interpolated or carried forward.";

const CHAIN_RULE =
  "height is get_info.height (the block count; newest block is height-1) and difficulty the node's next-block difficulty, as /api/xmr/network reports them; dt, nb, sd are measured between this job's own hourly runs — dt by this job's clock, nb the blocks from the previous sample's height to this sample's height-1, sd the sum of those block headers' difficulty — and are null when not exactly measurable; daily repeats one hourly sample per day; seed points are one block header every 15000 blocks, with the header's own timestamp and difficulty.";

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
  return { v: 1, updatedAt: null, samples: [], meta: { last10m: null, lastChain: null } };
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

/** The `poolrecord` live envelope, or null when the stored blob is not the right shape. */
function poolEnvelope(blob, res) {
  const r = resOf(res);
  if (!(r === '10m' ? valid10m(blob) : valid1m(blob))) return null;
  return {
    source: 'poolrecord',
    status: 'live',
    res: r,
    updatedAt: typeof blob.updatedAt === 'string' ? blob.updatedAt : null,
    rule: POOL_RULE,
    fields: [...POOL_FIELDS],
    samples: blob.samples.filter(poolRow),
  };
}

function poolDegraded(res) {
  return {
    source: 'poolrecord',
    status: 'unavailable',
    res: resOf(res),
    updatedAt: null,
    rule: POOL_RULE,
    fields: [...POOL_FIELDS],
    samples: [],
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

module.exports = {
  POOL_1M_KEY,
  POOL_10M_KEY,
  CHAIN_KEY,
  POOL_1M_MAX,
  POOL_10M_MAX,
  CHAIN_HOURLY_MAX,
  CHAIN_DAILY_MAX,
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
};
