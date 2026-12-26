#!/usr/bin/env node
/**
 * verify-record.mjs — offline verification gate for the pool-and-chain recorder
 * (XMRIRISH-20261221-20) and the block record built on it (XMRIRISH-20261221-22):
 *   api/_record-core.js           the pure core (samples, rings, due-rules, seed, envelopes,
 *                                 and the block record: snapshot, audit, rows, days)
 *   api/cron/record.js            `/api/cron/record`, the sole writer
 *   api/feeds.js                  `?src=poolrecord`, `?src=chainrecord` and `?src=blockrecord`,
 *                                 store-only readers
 *
 * Run (exactly as CI does, from app/):  node ../api/_tests/verify-record.mjs
 *
 * Strictly offline. globalThis.fetch is replaced with a router that serves ONLY
 * the stub Upstash REST host (GET /get/<key>, POST /set/<key>) and THROWS on
 * anything else, recording the attempt so a test can assert there was none.
 * Node calls never happen over fetch: runCronRecord takes its pool read, pool
 * shaper, tip and rpc callers by injection, and the stubs here count their own
 * calls. (K9 alone injects the REAL readPool/shapeMempool over offline deps.)
 * L1 and L2 (XMRIRISH-20261221-26) are the exception: they inject no node caller
 * at all, because the job's own default callers are what they test, and serve the
 * node side through the same stubbed fetch (`routerOpts.node`).
 *
 * Every named case of the handoff (§3.5) is ONE assertion whose label starts
 * with the case ID and name, so the lead can map them 1:1. A case's assertion
 * aggregates its sub-checks and prints every failing sub-check in the detail,
 * and a thrown error inside a case is a failure of that case, never a skip.
 *
 * A check that cannot tell "passing" from "not measured" is not a check, so the
 * cases that assert an ABSENCE (no write, no header call, no leak) are paired
 * with a positive control in the same case: the same harness is shown observing
 * the thing the absence denies (J5 observes exactly one read and one write;
 * the J9 detector is shown flagging a planted needle; N0 shows the router
 * recording a throw).
 */

import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const core = require('../_record-core.js');
const Q = require('../_queue.js');
const cronHandler = require('../cron/record.js');
const feedsHandler = require('../feeds.js');
const xmr = require('../xmr.js');
const { MAX_TX_LIST_BYTES } = require('../_bounded.js');
const { nodesFor, isNodeCold, _resetHealth } = require('../_nodes.js');

const R = makeReporter('verify-record');

/* ── constants ─────────────────────────────────────────────────────────── */

const KV_URL = 'https://kv.stub.upstash.local';
const KV_WRITE_TOKEN = 'stub-kv-write-token-w9';
const KV_READ_TOKEN = 'stub-kv-read-token-r4';
const CRON_SECRET_VAL = 'stub-cron-secret-value-c7';

const K1M = 'xmri:record:pool:1m:v1';
const K10M = 'xmri:record:pool:10m:v1';
const KCHAIN = 'xmri:record:chain:v1';
const KBLOCKS = 'xmri:record:blocks:v1';
const KDAYS = 'xmri:record:blockdays:v1';
const KFEES = 'xmri:record:blockfees:v1';
const KATTR = 'xmri:record:blockattr:v1';

/* A fractional clock on purpose: t must be Math.floor(nowS). */
const NOW_MS = Date.UTC(2026, 11, 21, 12, 30, 0) + 500;
const NOW_S = Math.floor(NOW_MS / 1000);
const NOW_ISO = new Date(NOW_MS).toISOString();

const TIP_HEIGHT = 3_300_000;
const TIP_DIFF = 500_000_000_000;

const HEX_A = 'a'.repeat(63) + '1';
const HEX_B = 'b'.repeat(63) + '2';
const HEX_C = 'c0ffee'.repeat(10) + 'd00d';
const HOST_A = 'node.example.org';
const HOST_B = 'empty.example.net';

const realFetch = globalThis.fetch;
const realConsole = { log: console.log, warn: console.warn, error: console.error };

/* ── tiny helpers ──────────────────────────────────────────────────────── */

const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const eq = (a, b) => isDeepStrictEqual(a, b);
const show = (x) => {
  try {
    const s = JSON.stringify(x);
    return s === undefined ? String(x) : s.length > 220 ? s.slice(0, 220) + '…' : s;
  } catch (_) {
    return String(x);
  }
};

/** One R.ok per named case; sub-checks collect into the detail. */
async function runCase(label, fn) {
  const fails = [];
  const c = {
    t(cond, msg) {
      if (!cond) fails.push(msg);
      return Boolean(cond);
    },
    eq(a, b, msg) {
      const good = eq(a, b);
      if (!good) fails.push(`${msg} — got ${show(a)}, want ${show(b)}`);
      return good;
    },
  };
  try {
    await fn(c);
  } catch (e) {
    fails.push(`threw: ${String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)}`);
  }
  R.ok(fails.length === 0, label, fails.join('\n     '));
}

/* ── fixtures ──────────────────────────────────────────────────────────── */

const FIX_BYTES = [34567, 12345, 6789, 1011];
const FIX_COUNTS = [12, 7, 3, 1];
const FIX_TIERS = [20000, 40000, 80000, 320000];

function fixPool() {
  return {
    pool_list: 'ok',
    fee_tiers: [...FIX_TIERS],
    fee_histogram: FIX_TIERS.map((floor, k) => ({
      fee_rate_min: floor,
      fee_rate_max: k < 3 ? FIX_TIERS[k + 1] : null,
      tx_count: FIX_COUNTS[k],
      bytes: FIX_BYTES[k],
      label: ['slow', 'normal', 'fast', 'fastest'][k],
      color: '#888888',
    })),
    recent_txs: [
      { id_hash: HEX_A, fee: 123, size: 1500 },
      { id_hash: HEX_B, fee: 456, size: 2500 },
      { id_hash: HEX_C, fee: 789, size: 3500 },
    ],
    restricted_pool_nodes: [`${HOST_A}:18089`],
    empty_pool_nodes: [`${HOST_B}:18081`],
    pool_stats: { txs_total: 23, bytes_total: 54712 },
  };
}

const EXPECT_ROW = (t = NOW_S, h = TIP_HEIGHT) => [
  t, h,
  ...FIX_BYTES,
  ...FIX_COUNTS,
  ...FIX_TIERS,
];

function fixTip(over = {}) {
  return {
    height: TIP_HEIGHT,
    difficulty: TIP_DIFF,
    target: 120,
    status: 'OK',
    synchronized: true,
    top_block_hash: HEX_C,
    ...over,
  };
}

/** A pool row that satisfies poolRow(): 14 finite numbers, height an int. */
const poolRowAt = (t, i = 0) => [
  t, 3_299_900 + (i % 50),
  1000 + i, 2000 + i, 3000 + i, 4000 + i,
  1, 2, 3, 4,
  20000, 40000, 80000, 320000,
];
const mkRing = (n, newestT, step = 60) =>
  Array.from({ length: n }, (_, i) => poolRowAt(newestT - (n - 1 - i) * step, i));

const diffFor = (h) => 1_000_000 + h;
const sumDiff = (from, toInclusive) => {
  let s = 0;
  for (let h = from; h <= toInclusive; h++) s += diffFor(h);
  return s;
};
const hdrs = (from, toInclusive) =>
  Array.from({ length: toInclusive - from + 1 }, (_, i) => ({
    height: from + i,
    difficulty: diffFor(from + i),
    timestamp: 1_700_000_000 + (from + i) * 120,
  }));

const hourlyRowAt = (t, height, difficulty = TIP_DIFF) => [t, height, difficulty, null, null, null];

/* A normal minute has no new block: `lastBlock` defaults to the newest block
   the default tip reports (TIP_HEIGHT - 1). A test that wants the block part to
   run passes `lastBlock` (a lower height, or null) in `meta`. */
/* `lastFees` (XMRIRISH-20261221-23) defaults to `lastBlock`: the steady state in
   which the fees part has caught up and has nothing to do, so a case aimed at
   another part keeps its old read and write lists. A caller sets `lastFees` in
   `meta` to move it, and `lastFees: null` leaves the key ABSENT (a blob written
   before the fees part). */
const mk1m = (samples, meta = { last10m: NOW_S - 60, lastChain: NOW_S - 60 }, extra = {}) => {
  const m = { lastBlock: TIP_HEIGHT - 1, ...meta };
  if (!('lastFees' in m)) m.lastFees = m.lastBlock;
  if (m.lastFees === null) delete m.lastFees;
  return {
    v: 1,
    updatedAt: '2026-12-21T12:29:00.000Z',
    samples,
    meta: m,
    ...extra,
  };
};
const mk10m = (samples) => ({ v: 1, updatedAt: '2026-12-21T12:20:00.000Z', samples });
const mkChain = ({ hourly = [], daily = [], seedNext = TIP_HEIGHT, points = [], target = null } = {}) => ({
  v: 1,
  updatedAt: '2026-12-21T11:30:00.000Z',
  target,
  hourly,
  daily,
  seed: { step: core.SEED_STEP, next: seedNext, points },
});

/* ── mock req / res ────────────────────────────────────────────────────── */

function mkReq({ method = 'GET', url = '/', query = {}, headers = {} } = {}) {
  return { method, url, query, headers };
}

function mkRes() {
  const rec = { statusCode: 200, headers: {}, body: '' };
  return {
    rec,
    setHeader(k, v) {
      rec.headers[String(k).toLowerCase()] = v;
    },
    get statusCode() {
      return rec.statusCode;
    },
    set statusCode(v) {
      rec.statusCode = v;
    },
    end(chunk) {
      rec.body = chunk == null ? '' : Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
      return rec;
    },
  };
}

/* ── the KV router: serves the stub store, throws on everything else ──── */

/* `node(url, init)`, off by default, answers what is not the store; without it such a fetch throws.
   `odd(verb, key)`, off by default, is what that command is answered with, by a 200, in place of being done. */
function mkRouter({ seed = {}, getFail = false, setFail = null, odd = () => undefined, node = null } = {}) {
  const data = new Map();
  for (const [k, v] of Object.entries(seed)) data.set(k, JSON.stringify(v));
  const calls = [];
  const offKv = [];
  const writes = [];

  async function stubFetch(url, init = {}) {
    const u = String(url);
    const hdr = {};
    if (init && init.headers) {
      if (typeof init.headers.forEach === 'function') init.headers.forEach((v, k) => (hdr[String(k).toLowerCase()] = String(v)));
      else for (const [k, v] of Object.entries(init.headers)) hdr[String(k).toLowerCase()] = String(v);
    }
    const method = String(init?.method || 'GET').toUpperCase();
    if (u.startsWith(`${KV_URL}/get/`)) {
      const key = decodeURIComponent(u.slice(`${KV_URL}/get/`.length).split('?', 1)[0]);
      calls.push({ kind: 'get', method, key, auth: hdr.authorization });
      if (method !== 'GET') throw new Error(`UNEXPECTED METHOD ${method} on /get/`);
      if (getFail === true || (typeof getFail === 'function' && getFail(key))) {
        return { ok: false, status: 500, json: async () => ({}), text: async () => 'kv read error' };
      }
      const said = odd('get', key) ?? { result: data.has(key) ? data.get(key) : null };
      return { ok: true, status: 200, json: async () => said, text: async () => JSON.stringify(said) };
    }
    if (u.startsWith(`${KV_URL}/set/`)) {
      const key = decodeURIComponent(u.slice(`${KV_URL}/set/`.length).split('?', 1)[0]);
      calls.push({ kind: 'set', method, key, auth: hdr.authorization });
      if (method !== 'POST') throw new Error(`UNEXPECTED METHOD ${method} on /set/`);
      const value = JSON.parse(init.body);
      const fail = typeof setFail === 'function' && setFail(key);
      const said = odd('set', key);
      writes.push({ key, value, ok: !fail && !said });
      if (fail) return { ok: false, status: 500, json: async () => ({}), text: async () => 'kv write error' };
      if (said) return { ok: true, status: 200, json: async () => said, text: async () => JSON.stringify(said) };
      data.set(key, JSON.stringify(value));
      return { ok: true, status: 200, json: async () => ({ result: 'OK' }), text: async () => '{"result":"OK"}' };
    }
    if (node) {
      const answer = await node(u, init);
      if (answer !== undefined) return answer;
    }
    calls.push({ kind: 'other', method, key: null, auth: hdr.authorization, url: u });
    offKv.push(u);
    throw new Error(`UNSTUBBED FETCH: ${u}`);
  }

  return {
    data,
    calls,
    offKv,
    writes,
    stubFetch,
    gets: (key) => calls.filter((c) => c.kind === 'get' && (key === undefined || c.key === key)),
    sets: (key) => calls.filter((c) => c.kind === 'set' && (key === undefined || c.key === key)),
    attempts: (key) => writes.filter((w) => key === undefined || w.key === key),
    stored: (key) => (data.has(key) ? JSON.parse(data.get(key)) : null),
    snapshot: () => JSON.stringify([...data.entries()]),
  };
}

/* ── env save / restore ────────────────────────────────────────────────── */

const ENV_KEYS = ['CRON_SECRET', 'KV_REST_API_URL', 'KV_REST_API_TOKEN', 'KV_REST_API_READ_ONLY_TOKEN'];
const saveEnv = () => Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
function applyEnv(o) {
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || v === null) delete process.env[k];
    else process.env[k] = String(v);
  }
}
function restoreEnv(saved) {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
}

/* ── injected node stubs: they count their own calls ──────────────────── */

/* A get_block result in monerod's shape (a block with no transactions omits
   `tx_hashes`, exactly as the node does). Everything a row is built from is a
   pure function of the height, so a test states the expected row by hand. */
const BLK_REWARD = 600_000_000_000;
const gbTime = (h) => NOW_S - (TIP_HEIGHT - 1 - h) * 120 - 17; // the miner's own timestamp
const gbWeight = (h) => 30_000 + (h % 1000);
const gbReward = (h) => BLK_REWARD + (h % 97);
function gbResult(h, { hashes = [], numTxes, timestamp, weight, reward, difficulty, vout = 2, json } = {}) {
  return {
    block_header: {
      height: h,
      timestamp: timestamp ?? gbTime(h),
      block_weight: weight ?? gbWeight(h),
      num_txes: numTxes ?? hashes.length,
      reward: reward ?? gbReward(h),
      difficulty: difficulty ?? diffFor(h),
      major_version: 16,
    },
    json: json ?? JSON.stringify({
      miner_tx: { vout: Array.from({ length: vout }, () => ({ amount: 0, target: { tagged_key: { key: 'k', view_tag: '00' } } })) },
      tx_hashes: hashes,
    }),
    miner_tx_hash: 'f'.repeat(64),
    ...(hashes.length > 0 ? { tx_hashes: hashes } : {}),
    status: 'OK',
  };
}

/* A /get_transactions entry in monerod's shape (decode_as_json: true), derived from
   the transaction id alone so a test states the expected row by hand. `FTX(h, i)` is
   the id of the i-th transaction of block h: its number is h * 1000 + i, so the
   entry reads its own block height back out of the id. Size (bytes) is
   1500 + 100 * (i % 7); the fee rate (piconero per byte) cycles through
   TX_RATES by i % 5, and the fee is exactly size × rate, so the floored rate is
   TX_RATES[i % 5] and its tier against FIX_TIERS is TX_TIER[i % 5]. */
const FTX = (h, i) => TXID(h * 1000 + i);
const ftxs = (h, n) => Array.from({ length: n }, (_, i) => FTX(h, i));
const TX_RATES = [15_000, 45_000, 90_000, 400_000, 20_000];
const TX_TIER = [0, 1, 2, 3, 0]; // against FIX_TIERS [20000, 40000, 80000, 320000]
const txNum = (hash) => parseInt(String(hash).slice(0, 16), 16);
const txIdx = (hash) => txNum(hash) % 1000;
const txSize = (hash) => 1500 + 100 * (txIdx(hash) % 7);
const txRate = (hash) => TX_RATES[txIdx(hash) % 5];
const txFee = (hash) => txSize(hash) * txRate(hash);
function txEntry(hash, over = {}) {
  const size = txSize(hash);
  return {
    tx_hash: hash,
    as_hex: 'ab'.repeat(size),
    as_json: JSON.stringify({ version: 2, rct_signatures: { type: 6, txnFee: txFee(hash) } }),
    in_pool: false,
    block_height: Math.floor(txNum(hash) / 1000),
    ...over,
  };
}
/* The rpc override that gives the listed heights their transactions: `{ [height]: count }`. */
const blockTxs = (counts, more) => (m, p, n) => {
  if (m === 'get_block' && counts[p.height] !== undefined) return gbResult(p.height, { hashes: ftxs(p.height, counts[p.height]) });
  return more ? more(m, p, n) : undefined;
};

function mkStubs(o = {}) {
  const s = { mempoolCalls: 0, tipCalls: 0, rpcCalls: [] };
  /* `mempool` is the pool READ (the job's `readPool` injection); the harness
     pairs it with an identity `shapeMempool`, so a stub returns the
     already-shaped object a test wants sampled. `readExtra` adds the fields of
     a real read (`info`, `txs`, `listAvailable`) the snapshot is built from. */
  s.mempool = async () => {
    s.mempoolCalls++;
    if (o.mempoolThrow) throw new Error(o.mempoolThrow);
    if (o.mempool === null) return null;
    const base = o.mempool === undefined ? fixPool() : clone(o.mempool);
    return o.readExtra ? { ...base, ...clone(o.readExtra) } : base;
  };
  s.tipInfo = async () => {
    s.tipCalls++;
    if (o.tipThrow) throw new Error(o.tipThrow);
    if (o.tip === undefined) return fixTip();
    return o.tip === null ? null : clone(o.tip);
  };
  s.rpc = async (method, params) => {
    s.rpcCalls.push({ method, params: clone(params) });
    if (o.rpc) {
      const r = await o.rpc(method, params, s.rpcCalls.filter((c) => c.method === method).length);
      if (r !== undefined) return r;
    }
    if (method === 'get_block_headers_range') {
      return { headers: hdrs(params.start_height, params.end_height), status: 'OK' };
    }
    if (method === 'get_block_header_by_height') {
      const h = params.height;
      return {
        block_header: { height: h, timestamp: h === 0 ? 0 : 1_400_000_000 + h * 10, difficulty: diffFor(h) },
        status: 'OK',
      };
    }
    if (method === 'get_block') return gbResult(params.height);
    throw new Error(`unexpected rpc ${method} to ${HOST_A}`);
  };
  /* rpcHttp: the node's raw HTTP endpoints (`/get_transactions`). An `o.rpcHttp(path, params, nth)`
     override answers first (an `undefined` return falls through); by default every
     transaction asked for is answered by `txEntry`, and any other path throws like `rpc` does. */
  s.httpCalls = [];
  s.rpcHttp = async (path, params) => {
    s.httpCalls.push({ path, params: clone(params) });
    if (o.rpcHttp) {
      const r = await o.rpcHttp(path, params, s.httpCalls.filter((x) => x.path === path).length);
      if (r !== undefined) return r;
    }
    if (path === '/get_transactions') return { txs: params.txs_hashes.map((h) => txEntry(h)), status: 'OK' };
    throw new Error(`unexpected rpcHttp ${path} to ${HOST_A}`);
  };
  s.txCalls = () => s.httpCalls.filter((x) => x.path === '/get_transactions');
  s.rangeCalls = () => s.rpcCalls.filter((c) => c.method === 'get_block_headers_range');
  s.heightCalls = () => s.rpcCalls.filter((c) => c.method === 'get_block_header_by_height');
  s.blockCalls = () => s.rpcCalls.filter((c) => c.method === 'get_block');
  return s;
}

/* ── run the cron job under the harness ───────────────────────────────── */

const AUTH = { authorization: `Bearer ${CRON_SECRET_VAL}` };

async function runJob({
  headers = AUTH,
  env = {},
  seed = {},
  routerOpts = {},
  nowMs = NOW_MS,
  stubs = mkStubs(),
  clock,
  inject = {},
} = {}) {
  const router = mkRouter({ seed, ...routerOpts });
  const saved = saveEnv();
  const logs = [];
  const warns = [];
  const errors = [];
  const fmt = (args) => args.map((a) => (typeof a === 'string' ? a : (() => { try { return JSON.stringify(a); } catch (_) { return String(a); } })())).join(' ');
  applyEnv({
    CRON_SECRET: CRON_SECRET_VAL,
    KV_REST_API_URL: KV_URL,
    KV_REST_API_TOKEN: KV_WRITE_TOKEN,
    KV_REST_API_READ_ONLY_TOKEN: undefined,
    ...env,
  });
  globalThis.fetch = router.stubFetch;
  console.log = (...a) => logs.push(fmt(a));
  console.warn = (...a) => warns.push(fmt(a));
  console.error = (...a) => errors.push(fmt(a));
  const req = mkReq({ url: '/api/cron/record', headers });
  const res = mkRes();
  let thrown = null;
  try {
    const inj = { nowMs, readPool: stubs.mempool, shapeMempool: (x) => x, tipInfo: stubs.tipInfo, rpc: stubs.rpc, rpcHttp: stubs.rpcHttp };
    if (clock) inj.clock = clock;
    Object.assign(inj, inject); // `shapeMempool: undefined` falls back to the real shaper
    await cronHandler.runCronRecord(req, res, inj);
  } catch (e) {
    thrown = e;
  } finally {
    console.log = realConsole.log;
    console.warn = realConsole.warn;
    console.error = realConsole.error;
    globalThis.fetch = realFetch;
    restoreEnv(saved);
  }
  let json = null;
  try {
    json = JSON.parse(res.rec.body);
  } catch (_) {
    json = null;
  }
  return { status: res.rec.statusCode, headers: res.rec.headers, body: res.rec.body, json, logs, warns, errors, router, stubs, thrown };
}

/* ── run the feeds handler under the harness ──────────────────────────── */

async function runFeeds(query, { seed = {}, routerOpts = {}, env = {}, throwFirstSetHeader = false } = {}) {
  const router = mkRouter({ seed, ...routerOpts });
  const saved = saveEnv();
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (Array.isArray(v)) v.forEach((x) => usp.append(k, x));
    else usp.append(k, v);
  }
  const req = mkReq({ url: `/api/feeds?${usp.toString()}`, query });
  const res = mkRes();
  if (throwFirstSetHeader) {
    /* the first Cache-Control setHeader call throws (after the key check, inside the handler's try), so the handler's own catch answers */
    const real = res.setHeader.bind(res);
    let armed = true;
    res.setHeader = (k, v) => {
      if (armed && String(k).toLowerCase() === 'cache-control') {
        armed = false;
        throw new Error('setHeader boom');
      }
      return real(k, v);
    };
  }
  applyEnv({
    KV_REST_API_URL: KV_URL,
    KV_REST_API_TOKEN: undefined,
    KV_REST_API_READ_ONLY_TOKEN: KV_READ_TOKEN,
    CRON_SECRET: undefined,
    ...env,
  });
  globalThis.fetch = router.stubFetch;
  feedsHandler._resetHeld(); // each call asks for itself
  let thrown = null;
  try {
    await feedsHandler(req, res);
  } catch (e) {
    thrown = e;
  } finally {
    globalThis.fetch = realFetch;
    restoreEnv(saved);
  }
  let json = null;
  try {
    json = JSON.parse(res.rec.body);
  } catch (_) {
    json = null;
  }
  return { status: res.rec.statusCode, headers: res.rec.headers, body: res.rec.body, json, router, thrown };
}

const recordLines = (logs) => logs.filter((l) => l.startsWith('[record] '));

/* A clock that reports `jump` ms elapsed from its 2nd call on. */
const jumpClock = (jump) => {
  let n = 0;
  return () => (n++ === 0 ? 1_000_000 : 1_000_000 + jump);
};

/* ═════════════════════════════════════════════════════════════════════════
   N0 · harness controls (what makes every absence assertion below meaningful)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('N0 · harness controls');

await runCase('N0 harness · router serves KV get/set and THROWS (and records) on any other URL', async (c) => {
  const r = mkRouter({ seed: { k: { a: 1 } } });
  const g = await r.stubFetch(`${KV_URL}/get/k`, { headers: { Authorization: 'Bearer x' } });
  c.eq(JSON.parse((await g.json()).result), { a: 1 }, 'GET returns the stored JSON string');
  await r.stubFetch(`${KV_URL}/set/k2`, { method: 'POST', body: JSON.stringify({ b: 2 }), headers: { Authorization: 'Bearer y' } });
  c.eq(r.stored('k2'), { b: 2 }, 'SET stores the body');
  let threw = false;
  try {
    await r.stubFetch('https://api.github.com/x');
  } catch (_) {
    threw = true;
  }
  c.t(threw && r.offKv.length === 1, 'an unstubbed URL throws and is recorded in offKv');
  c.t(r.gets().length === 1 && r.sets().length === 1, 'gets/sets counters observe the KV traffic');
  c.t(typeof cronHandler.runCronRecord === 'function', 'handler.runCronRecord is exported');
});

/* ═════════════════════════════════════════════════════════════════════════
   X · core constants and cross-module equality
   ═════════════════════════════════════════════════════════════════════════ */
R.group('X · core constants');

await runCase("X1 core · RESTRICTED_HEADER_SPAN equals xmr.js's export", async (c) => {
  /* xmr.js exports it (module.exports.RESTRICTED_HEADER_SPAN at 6a0d53a).
     No source-text fallback: if the export disappears this case goes red. */
  const theirs = xmr.RESTRICTED_HEADER_SPAN;
  const via = 'xmr.js export';
  c.t(Number.isSafeInteger(theirs), `xmr.js value is readable (${via}) — got ${show(theirs)}`);
  c.eq(core.RESTRICTED_HEADER_SPAN, theirs, `core.RESTRICTED_HEADER_SPAN === xmr.js's (${via})`);
  c.eq(core.RESTRICTED_HEADER_SPAN, 1000, 'and it is the literal 1000');
});

await runCase("X2 core · keys and caps are the handoff's literals", async (c) => {
  c.eq(core.POOL_1M_KEY, K1M, 'POOL_1M_KEY');
  c.eq(core.POOL_10M_KEY, K10M, 'POOL_10M_KEY');
  c.eq(core.CHAIN_KEY, KCHAIN, 'CHAIN_KEY');
  c.eq(core.POOL_1M_MAX, 360, 'POOL_1M_MAX');
  c.eq(core.POOL_10M_MAX, 1008, 'POOL_10M_MAX');
  c.eq(core.CHAIN_HOURLY_MAX, 720, 'CHAIN_HOURLY_MAX');
  c.eq(core.CHAIN_DAILY_MAX, 3650, 'CHAIN_DAILY_MAX');
  c.eq(core.SEED_STEP, 15000, 'SEED_STEP');
  c.eq(core.SEED_PER_RUN, 8, 'SEED_PER_RUN');
  c.eq(core.POOL_RECENT_S, 30, 'POOL_RECENT_S');
  c.eq(core.COARSE_EVERY_S, 600, 'COARSE_EVERY_S');
  c.eq(core.CHAIN_EVERY_S, 3600, 'CHAIN_EVERY_S');
  c.eq(core.DAILY_EVERY_S, 86400, 'DAILY_EVERY_S');
  c.eq([...core.POOL_FIELDS], ['t', 'height', 'b0', 'b1', 'b2', 'b3', 'n0', 'n1', 'n2', 'n3', 'r0', 'r1', 'r2', 'r3'], 'POOL_FIELDS');
  c.eq([...core.HOURLY_FIELDS], ['t', 'height', 'difficulty', 'dt', 'nb', 'sd'], 'HOURLY_FIELDS');
  c.eq([...core.DAILY_FIELDS], ['t', 'height', 'difficulty'], 'DAILY_FIELDS');
  c.eq([...core.SEED_FIELDS], ['height', 'timestamp', 'difficulty'], 'SEED_FIELDS');
  for (const n of ['POOL_FIELDS', 'HOURLY_FIELDS', 'DAILY_FIELDS', 'SEED_FIELDS']) {
    c.t(Array.isArray(core[n]) && Object.isFrozen(core[n]), `${n} is a frozen array`);
  }
  for (const n of ['POOL_RULE', 'CHAIN_RULE']) {
    c.t(typeof core[n] === 'string' && core[n].length > 60 && !/\n/.test(core[n]), `${n} is a one-line string`);
  }
  c.t(/b0\.\.b3/.test(core.POOL_RULE) && /n0\.\.n3/.test(core.POOL_RULE) && /r0\.\.r3/.test(core.POOL_RULE), 'POOL_RULE names b0..b3, n0..n3, r0..r3');
  c.t(/\bdt\b/.test(core.CHAIN_RULE) && /\bnb\b/.test(core.CHAIN_RULE) && /\bsd\b/.test(core.CHAIN_RULE) && /15000/.test(core.CHAIN_RULE), 'CHAIN_RULE names dt, nb, sd and the 15000 seed step');
  const empty = core.seedInit();
  c.eq(empty, { step: 15000, next: 0, points: [] }, 'seedInit()');
});

/* ═════════════════════════════════════════════════════════════════════════
   P · poolSample
   ═════════════════════════════════════════════════════════════════════════ */
R.group('P · poolSample');

await runCase('P1 poolSample · normal pool → 14 numbers in order', async (c) => {
  const m = fixPool();
  const snap = JSON.stringify(m);
  const s = core.poolSample(m, TIP_HEIGHT, NOW_MS / 1000);
  c.eq(s, EXPECT_ROW(), 'exact [t,height,b0..b3,n0..n3,r0..r3] (t = floor of a fractional nowS)');
  c.t(Array.isArray(s) && s.length === 14 && s.every((x) => typeof x === 'number' || x === null), '14 numbers');
  c.t(s && s[0] === NOW_S && s[1] === TIP_HEIGHT, 't = floor(nowS), height from the tip argument');
  c.eq(JSON.stringify(m), snap, 'input not mutated');
  /* only pool_list, fee_tiers, fee_histogram are read: strip everything else */
  const bare = { pool_list: 'ok', fee_tiers: m.fee_tiers, fee_histogram: m.fee_histogram };
  c.eq(core.poolSample(bare, TIP_HEIGHT, NOW_S), EXPECT_ROW(), 'identical with recent_txs / node lists / stats removed');
});

await runCase('P2 poolSample · pool_list unavailable → null', async (c) => {
  const m = fixPool();
  m.pool_list = 'unavailable';
  c.eq(core.poolSample(m, TIP_HEIGHT, NOW_S), null, "pool_list 'unavailable'");
  const m2 = fixPool();
  delete m2.pool_list;
  c.eq(core.poolSample(m2, TIP_HEIGHT, NOW_S), null, 'pool_list absent');
  for (const bad of [null, undefined, 'ok', 5, []]) c.eq(core.poolSample(bad, TIP_HEIGHT, NOW_S), null, `mempool ${show(bad)}`);
  c.t(core.poolSample(fixPool(), TIP_HEIGHT, NOW_S) !== null, 'control: the same fixture with pool_list ok is a sample');
});

await runCase('P3 poolSample · fee_tiers null → null', async (c) => {
  for (const bad of [null, undefined, [], 'x', {}]) {
    const m = fixPool();
    m.fee_tiers = bad;
    c.eq(core.poolSample(m, TIP_HEIGHT, NOW_S), null, `fee_tiers ${show(bad)}`);
  }
  const m = fixPool();
  m.fee_histogram = null;
  c.eq(core.poolSample(m, TIP_HEIGHT, NOW_S), null, 'fee_histogram null');
});

await runCase('P4 poolSample · non-finite anywhere → null', async (c) => {
  const bads = [NaN, Infinity, -Infinity, '5', null, undefined];
  let n = 0;
  for (const bad of bads) {
    for (let k = 0; k < 4; k++) {
      let m = fixPool();
      m.fee_tiers[k] = bad;
      n++;
      c.eq(core.poolSample(m, TIP_HEIGHT, NOW_S), null, `fee_tiers[${k}] = ${show(bad)}`);
      m = fixPool();
      m.fee_histogram[k].bytes = bad;
      n++;
      c.eq(core.poolSample(m, TIP_HEIGHT, NOW_S), null, `fee_histogram[${k}].bytes = ${show(bad)}`);
      m = fixPool();
      m.fee_histogram[k].tx_count = bad;
      n++;
      c.eq(core.poolSample(m, TIP_HEIGHT, NOW_S), null, `fee_histogram[${k}].tx_count = ${show(bad)}`);
    }
  }
  for (const len of [0, 3, 5]) {
    const m = fixPool();
    m.fee_histogram = len <= 4 ? m.fee_histogram.slice(0, len) : [...m.fee_histogram, { bytes: 1, tx_count: 1 }];
    c.eq(core.poolSample(m, TIP_HEIGHT, NOW_S), null, `fee_histogram length ${len}`);
    const m2 = fixPool();
    m2.fee_tiers = len <= 4 ? m2.fee_tiers.slice(0, len) : [...m2.fee_tiers, 1];
    c.eq(core.poolSample(m2, TIP_HEIGHT, NOW_S), null, `fee_tiers length ${len}`);
  }
  for (const bad of [NaN, Infinity, undefined, null, '1']) c.eq(core.poolSample(fixPool(), TIP_HEIGHT, bad), null, `nowS ${show(bad)}`);
  c.t(n === 72, `the loop really ran ${n} probes (want 72: 6 values x 4 slots x 3 fields)`);
  c.t(core.poolSample(fixPool(), TIP_HEIGHT, NOW_S) !== null, 'control: the unbroken fixture is a sample');
});

await runCase('P5 poolSample · empty pool with pool_list ok → zeros', async (c) => {
  const m = fixPool();
  m.fee_histogram = m.fee_histogram.map((b) => ({ ...b, tx_count: 0, bytes: 0 }));
  m.recent_txs = [];
  const s = core.poolSample(m, TIP_HEIGHT, NOW_S);
  c.eq(s, [NOW_S, TIP_HEIGHT, 0, 0, 0, 0, 0, 0, 0, 0, ...FIX_TIERS], 'real zeros, tiers kept — not null');
  const h0 = core.poolSample(m, null, NOW_S);
  c.t(h0 && h0[1] === null, 'tipHeight null → height null, NOT 0');
  for (const bad of [0, -5, NaN, undefined, 1.5, '3300000']) {
    const s2 = core.poolSample(m, bad, NOW_S);
    c.t(s2 && s2[1] === null, `tipHeight ${show(bad)} → height null`);
  }
});

/* ═════════════════════════════════════════════════════════════════════════
   R · rings
   ═════════════════════════════════════════════════════════════════════════ */
R.group('R · rings and due-rules');

await runCase('R1 ring · 361st sample drops the oldest', async (c) => {
  /* pure */
  const full = mkRing(core.POOL_1M_MAX, NOW_S - 60);
  const snap = JSON.stringify(full);
  const next = poolRowAt(NOW_S, 999);
  const out = core.appendRing(full, next, core.POOL_1M_MAX);
  c.t(out.length === 360 && eq(out[0], full[1]) && eq(out[359], next), 'appendRing: 360 in, 361st appended → still 360, oldest gone, new last');
  c.eq(JSON.stringify(full), snap, 'input not mutated');
  const under = core.appendRing(full.slice(1), next, core.POOL_1M_MAX);
  c.t(under.length === 360 && eq(under[0], full[1]), 'at 359 the append drops nothing');
  /* job */
  const stored = mkRing(360, NOW_S - 60);
  const j = await runJob({ seed: { [K1M]: mk1m(stored) } });
  const w = j.router.stored(K1M);
  c.t(j.status === 200 && j.json?.pool === 'appended', `job: pool appended (status ${j.status}, ${show(j.json)})`);
  c.t(w && w.samples.length === 360, `job: wrote exactly 360 (never fewer) — got ${w?.samples?.length}`);
  c.t(w && eq(w.samples[0], stored[1]) && !eq(w.samples[0], stored[0]), 'job: the oldest dropped');
  c.t(w && eq(w.samples[359], EXPECT_ROW()), 'job: the new sample is last');
  c.t(w && w.samples.every((s, i, a) => i === 0 || a[i - 1][0] < s[0]), 'job: still strictly ascending');
});

await runCase('R2 ring · order stays ascending', async (c) => {
  const base = [poolRowAt(1000, 0), poolRowAt(1060, 1), poolRowAt(1120, 2)];
  const snap = JSON.stringify(base);
  for (const t of [1120, 1119, 1000, 5]) {
    const out = core.appendRing(base, poolRowAt(t, 9), 360);
    c.t(eq(out, base) && out !== base, `sample t=${t} <= newest 1120 → unchanged COPY (new array)`);
  }
  const ok = core.appendRing(base, poolRowAt(1121, 9), 360);
  c.t(ok.length === 4 && ok[3][0] === 1121, 't = newest + 1 → appended');
  c.eq(JSON.stringify(base), snap, 'input never mutated');
  c.eq(core.appendRing(undefined, poolRowAt(5, 0), 360).length, 1, 'non-array samples treated as []');
  c.eq(core.appendRing('x', poolRowAt(5, 0), 360).length, 1, 'string samples treated as []');
  /* job: a stored newest in the FUTURE is not due, and nothing reorders */
  const future = mkRing(3, NOW_S + 3600);
  const j = await runJob({ seed: { [K1M]: mk1m(future, { last10m: NOW_S + 3600, lastChain: NOW_S + 3600 }) } });
  c.t(j.status === 200 && j.json?.pool === 'recent' && j.stubs.mempoolCalls === 0, 'job: newest in the future → pool=recent, node not called');
  c.eq(j.router.sets().length, 0, 'job: nothing written');
});

await runCase('R3 ring · under-30-s guard skips', async (c) => {
  const ring = (age) => mkRing(5, NOW_S - age);
  const a = await runJob({ seed: { [K1M]: mk1m(ring(29)) } });
  c.t(a.status === 200 && a.json?.pool === 'recent', `29 s old → pool=recent (${show(a.json)})`);
  c.eq(a.stubs.mempoolCalls, 0, '29 s: mempool stub NOT called');
  c.eq(a.router.sets().length, 0, '29 s: no write');
  c.eq(a.router.gets().length, 1, '29 s: exactly the one 1-minute read');
  const b = await runJob({ seed: { [K1M]: mk1m(ring(30)) } });
  c.t(b.status === 200 && b.json?.pool === 'appended', `30 s old → pool=appended (${show(b.json)})`);
  c.eq(b.stubs.mempoolCalls, 1, '30 s: mempool stub called once');
  c.eq(b.router.stored(K1M)?.samples?.length, 6, '30 s: sample appended');
  c.t(eq(core.poolDue({ samples: ring(29) }, NOW_S), false) && eq(core.poolDue({ samples: ring(30) }, NOW_S), true), 'pure poolDue 29 false / 30 true');
  c.t(core.poolDue({ samples: [] }, NOW_S) === true && core.poolDue({}, NOW_S) === true, 'pure poolDue: no samples → due');
});

await runCase('R4 ring · coarse lands exactly at 600 s', async (c) => {
  /* pure */
  c.t(core.coarseDue(NOW_S - 599, NOW_S) === false && core.coarseDue(NOW_S - 600, NOW_S) === true && core.coarseDue(null, NOW_S) === true, 'pure coarseDue 599 false / 600 true / null true');
  /* job: 599 behind */
  const ring = mkRing(5, NOW_S - 60);
  const a = await runJob({ seed: { [K1M]: mk1m(ring, { last10m: NOW_S - 599, lastChain: NOW_S - 60 }) } });
  c.t(a.json?.coarse === 'notdue', `599 s → coarse=notdue (${show(a.json)})`);
  c.eq(a.router.gets(K10M).length, 0, '599 s: the 10m key is not read');
  c.eq(a.router.sets(K10M).length, 0, '599 s: the 10m key is not written');
  /* job: 600 behind, an existing 10m ring */
  const old10 = [poolRowAt(NOW_S - 1200, 0), poolRowAt(NOW_S - 600, 1)];
  const b = await runJob({ seed: { [K1M]: mk1m(ring, { last10m: NOW_S - 600, lastChain: NOW_S - 60 }), [K10M]: mk10m(old10) } });
  c.t(b.status === 200 && b.json?.coarse === 'appended', `600 s → coarse=appended (${show(b.json)})`);
  const w10 = b.router.stored(K10M);
  const w1 = b.router.stored(K1M);
  c.t(w10 && w10.samples.length === 3 && eq(w10.samples[0], old10[0]) && eq(w10.samples[1], old10[1]), '600 s: the 10m ring kept its two old samples');
  c.t(w10 && eq(w10.samples[2], EXPECT_ROW()) && w1 && eq(w10.samples[2], w1.samples[w1.samples.length - 1]), '600 s: the 10m key got the SAME sample as the 1m ring');
  c.t(w1 && w1.meta && w1.meta.last10m === NOW_S, '600 s: 1m blob meta.last10m advanced to the sample t');
  const order = b.router.calls.filter((x) => x.kind === 'set').map((x) => x.key);
  c.eq(order, [K10M, K1M], '600 s: the 10m blob is written BEFORE the 1m blob');
  /* job: 600 behind, no 10m blob yet */
  const d = await runJob({ seed: { [K1M]: mk1m(ring, { last10m: null, lastChain: NOW_S - 60 }) } });
  c.t(d.json?.coarse === 'appended' && eq(d.router.stored(K10M)?.samples, [EXPECT_ROW()]), 'no 10m blob → a fresh one holding the sample');
});

/* ── the other due-rules (pure) ── */
await runCase('R5 due-rules · chainDue 3599/3600 and dailyDue 86399/86400 boundaries', async (c) => {
  c.t(core.chainDue(NOW_S - 3599, NOW_S) === false && core.chainDue(NOW_S - 3600, NOW_S) === true && core.chainDue(null, NOW_S) === true, 'chainDue');
  c.t(core.dailyDue([[NOW_S - 86399, 1, 2]], NOW_S) === false && core.dailyDue([[NOW_S - 86400, 1, 2]], NOW_S) === true && core.dailyDue([], NOW_S) === true, 'dailyDue');
});

/* ═════════════════════════════════════════════════════════════════════════
   C · chainSample
   ═════════════════════════════════════════════════════════════════════════ */
R.group('C · chainSample');

const TOP = { height: TIP_HEIGHT, difficulty: TIP_DIFF };
const prevRow = (n = 30, tAgo = 3600) => [NOW_S - tAgo, TIP_HEIGHT - n, 480_000_000_000, null, null, null];

await runCase('C1 chainSample · first sample has null dt nb sd', async (c) => {
  const want = [NOW_S, TIP_HEIGHT, TIP_DIFF, null, null, null];
  c.eq(core.chainSample(null, TOP, null, NOW_MS / 1000), want, 'prev null');
  c.eq(core.chainSample(undefined, TOP, [], NOW_S), want, 'prev undefined');
  c.eq(core.chainSample([], TOP, [], NOW_S), want, 'prev []');
  c.eq(core.chainSample([NaN, 5, 1], TOP, [], NOW_S), want, 'prev with non-finite t');
  c.eq(core.chainSample(null, null, null, NOW_S), null, 'top null → null');
  c.eq(core.chainSample(null, TOP, null, NaN), null, 'nowS non-finite → null');
  /* job: an empty store makes a first sample */
  const j = await runJob({ seed: { [K1M]: mk1m(mkRing(3, NOW_S - 60), { last10m: NOW_S - 60, lastChain: null }) } });
  const w = j.router.stored(KCHAIN);
  c.t(w && w.hourly.length === 1 && eq(w.hourly[0], want), `job: first hourly row is ${show(want)} — got ${show(w?.hourly)}`);
  c.eq(j.router.attempts(KCHAIN).length, 1, 'job: chain blob written once');
  /* job: a malformed stored newest hourly row is no previous sample — and is never dropped or repaired */
  for (const [name, row] of [
    ['string height', [NOW_S - 3600, String(TIP_HEIGHT - 30), TIP_DIFF, null, null, null]],
    ['partial nulls', [NOW_S - 3600, TIP_HEIGHT - 30, TIP_DIFF, 3600, null, 5]],
  ]) {
    const jm = await runJob({
      seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600 }), [KCHAIN]: mkChain({ hourly: [row] }) },
    });
    const wm = jm.router.stored(KCHAIN);
    c.eq(jm.stubs.rangeCalls().length, 0, `job: malformed stored row (${name}) → zero get_block_headers_range calls`);
    c.eq(jm.json?.chain, 'appended', `job: malformed stored row (${name}) → chain=appended (${show(jm.json)})`);
    c.eq(wm?.hourly?.length, 2, `job: malformed stored row (${name}) → stored hourly length 2`);
    c.eq(wm?.hourly?.[0], row, `job: malformed stored row (${name}) → hourly[0] is the row exactly as seeded (not dropped or repaired)`);
    c.eq(wm?.hourly?.[1], want, `job: malformed stored row (${name}) → hourly[1] is a first-sample row`);
  }
});

await runCase('C2 chainSample · second: nb = height difference, sd = sum over exactly those headers', async (c) => {
  /* pure */
  const prev = prevRow(30, 3600);
  const shuffled = hdrs(TIP_HEIGHT - 30, TIP_HEIGHT - 1).reverse();
  const s = core.chainSample(prev, TOP, shuffled, NOW_S);
  const sd = sumDiff(TIP_HEIGHT - 30, TIP_HEIGHT - 1);
  c.eq(s, [NOW_S, TIP_HEIGHT, TIP_DIFF, 3600, 30, sd], 'pure: dt = t - prev.t, nb = 30, sd = sum of the 30 headers (any order in)');
  c.eq(core.chainSample(prev, { height: TIP_HEIGHT - 30, difficulty: TIP_DIFF }, null, NOW_S), [NOW_S, TIP_HEIGHT - 30, TIP_DIFF, 3600, 0, 0], 'pure: no height movement → nb 0, sd 0 (a real zero), headers not needed');
  c.eq(core.chainSample(prev, { height: TIP_HEIGHT - 31, difficulty: TIP_DIFF }, hdrs(1, 3), NOW_S).slice(3), [null, null, null], 'pure: height went BACKWARDS → nulls');
  c.eq(core.chainSpan(prev, TOP), { start_height: TIP_HEIGHT - 30, end_height: TIP_HEIGHT - 1, count: 30 }, 'chainSpan params');
  /* job */
  const stored = mkChain({ hourly: [prev], seedNext: TIP_HEIGHT, target: 120 });
  const j = await runJob({
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600 }), [KCHAIN]: stored },
  });
  c.t(j.status === 200 && j.json?.chain === 'appended', `job: chain=appended (${show(j.json)})`);
  c.eq(j.stubs.rangeCalls().map((x) => x.params), [{ start_height: TIP_HEIGHT - 30, end_height: TIP_HEIGHT - 1 }], 'job: exactly one get_block_headers_range with { start_height: prev.height, end_height: top.height - 1 }');
  c.eq(j.stubs.heightCalls().length, 0, 'job: seed complete → no header-by-height calls');
  const w = j.router.stored(KCHAIN);
  c.t(w && w.hourly.length === 2 && eq(w.hourly[0], prev) && eq(w.hourly[1], [NOW_S, TIP_HEIGHT, TIP_DIFF, 3600, 30, sd]), `job: hourly gains [t,h,d,3600,30,sd] — got ${show(w?.hourly?.[1])}`);
  c.eq(j.stubs.tipCalls, 1, 'job: tipInfo called ONCE (the pool part\'s tip is reused by the chain part)');
  c.eq(j.router.calls.filter((x) => x.kind === 'set').map((x) => x.key), [KCHAIN, K1M], 'job: chain blob written before the 1m blob');
  c.eq(j.router.stored(K1M)?.meta?.lastChain, NOW_S, 'job: meta.lastChain advanced only after the chain write');
  c.eq(w?.target, 120, 'job: target is the node-reported target, not a literal default');
  /* target absent from the node → the stored value is kept, never a defaulted 120 */
  const j2 = await runJob({
    stubs: mkStubs({ tip: fixTip({ target: undefined }) }),
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600 }), [KCHAIN]: mkChain({ hourly: [prev], target: 99 }) },
  });
  c.eq(j2.router.stored(KCHAIN)?.target, 99, 'job: tip without target keeps the stored target (no invented 120)');
  const j3 = await runJob({
    stubs: mkStubs({ tip: fixTip({ target: undefined }) }),
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: null }) },
  });
  c.eq(j3.router.stored(KCHAIN)?.target, null, 'job: fresh chain blob and no node target → target null, not 120');
  /* a stored target that is not a usable number is not carried forward */
  for (const badTarget of ['120', -1]) {
    const jt = await runJob({
      stubs: mkStubs({ tip: fixTip({ target: undefined }) }),
      seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600 }), [KCHAIN]: mkChain({ hourly: [prev], target: badTarget }) },
    });
    c.t(jt.json?.chain === 'appended', `job: stored target ${show(badTarget)} → chain=appended (${show(jt.json)}) (positive control: the chain write happened)`);
    c.eq(jt.router.stored(KCHAIN)?.target, null, `job: stored target ${show(badTarget)} and no node target → stored target null (not carried forward)`);
  }
});

await runCase('C3 chainSample · span past 1000 → nulls', async (c) => {
  const p1000 = [NOW_S - 3600, TIP_HEIGHT - 1000, 1, null, null, null];
  const p1001 = [NOW_S - 3600, TIP_HEIGHT - 1001, 1, null, null, null];
  const h1000 = hdrs(TIP_HEIGHT - 1000, TIP_HEIGHT - 1);
  const s1000 = core.chainSample(p1000, TOP, h1000, NOW_S);
  c.eq(s1000, [NOW_S, TIP_HEIGHT, TIP_DIFF, 3600, 1000, sumDiff(TIP_HEIGHT - 1000, TIP_HEIGHT - 1)], 'pure: span 1000 → computed');
  c.t(core.chainSpan(p1000, TOP)?.count === 1000, 'pure: chainSpan at 1000 is a call');
  const s1001 = core.chainSample(p1001, TOP, hdrs(TIP_HEIGHT - 1001, TIP_HEIGHT - 1), NOW_S);
  c.eq(s1001, [NOW_S, TIP_HEIGHT, TIP_DIFF, null, null, null], 'pure: span 1001 → dt, nb, sd all null (even with 1001 headers supplied)');
  c.eq(core.chainSpan(p1001, TOP), null, 'pure: chainSpan at 1001 is null');
  c.eq(core.chainSpan(prevRow(0), TOP), null, 'pure: chainSpan at nb 0 is null (no call needed)');
  c.eq(core.chainSpan(null, TOP), null, 'pure: chainSpan with no prev is null');
  c.eq(core.chainSpan(p1000, null), null, 'pure: chainSpan with no top is null');
  /* job */
  const due = { last10m: NOW_S - 60, lastChain: NOW_S - 3600 };
  const j1000 = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), due), [KCHAIN]: mkChain({ hourly: [p1000] }) } });
  c.eq(j1000.stubs.rangeCalls().map((x) => x.params), [{ start_height: TIP_HEIGHT - 1000, end_height: TIP_HEIGHT - 1 }], 'job: 1000 → one header call over exactly the span');
  c.eq(j1000.router.stored(KCHAIN)?.hourly?.[1]?.slice(3), [3600, 1000, sumDiff(TIP_HEIGHT - 1000, TIP_HEIGHT - 1)], 'job: 1000 → dt/nb/sd stored');
  const j1001 = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), due), [KCHAIN]: mkChain({ hourly: [p1001] }) } });
  c.eq(j1001.stubs.rangeCalls().length, 0, 'job: 1001 → NO header call');
  c.t(j1001.json?.chain === 'appended', `job: 1001 → the hourly point is still appended (${show(j1001.json)})`);
  c.eq(j1001.router.stored(KCHAIN)?.hourly?.[1], [NOW_S, TIP_HEIGHT, TIP_DIFF, null, null, null], 'job: 1001 → row has null dt, nb, sd');
});

await runCase('C4 chainSample · headers not covering the span → nulls', async (c) => {
  const prev = prevRow(30);
  const lo = TIP_HEIGHT - 30;
  const hi = TIP_HEIGHT - 1;
  const all = hdrs(lo, hi);
  const NULLS = [null, null, null];
  const probe = (name, headers) => c.eq(core.chainSample(prev, TOP, headers, NOW_S).slice(3), NULLS, name);
  c.eq(core.chainSample(prev, TOP, all, NOW_S).slice(3), [3600, 30, sumDiff(lo, hi)], 'control: the complete set is measured');
  probe('one header missing (29 of 30)', all.slice(1));
  probe('one header missing from the middle', all.filter((h) => h.height !== lo + 10));
  probe('one extra header (31)', [...all, { height: hi + 1, difficulty: 5 }]);
  probe('one extra header below the span', [{ height: lo - 1, difficulty: 5 }, ...all]);
  const gap = all.map((h) => (h.height === lo + 10 ? { ...h, height: hi + 5 } : h));
  probe('a gap (right length, a height skipped)', gap);
  const dup = all.map((h) => (h.height === lo + 10 ? { ...h, height: lo + 9 } : h));
  probe('a duplicate (right length, a height twice)', dup);
  probe('a non-integer difficulty', all.map((h, i) => (i === 3 ? { ...h, difficulty: 1.5 } : h)));
  probe('a null difficulty', all.map((h, i) => (i === 3 ? { ...h, difficulty: null } : h)));
  probe('a string difficulty', all.map((h, i) => (i === 3 ? { ...h, difficulty: '5' } : h)));
  probe('a negative difficulty', all.map((h, i) => (i === 3 ? { ...h, difficulty: -1 } : h)));
  probe('headers null', null);
  probe('headers not an array', { headers: all });
  probe('headers empty', []);
  const t = core.chainSample(prev, TOP, all.slice(1), NOW_S);
  c.t(t[0] === NOW_S && t[1] === TIP_HEIGHT && t[2] === TIP_DIFF, 'the row still carries t, height, difficulty (only the derived three are null)');
  /* job: the node returns a short header list */
  const due = { last10m: NOW_S - 60, lastChain: NOW_S - 3600 };
  const j = await runJob({
    stubs: mkStubs({ rpc: (m, p) => (m === 'get_block_headers_range' ? { headers: hdrs(p.start_height, p.end_height).slice(2), status: 'OK' } : undefined) }),
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), due), [KCHAIN]: mkChain({ hourly: [prev] }) },
  });
  c.eq(j.router.stored(KCHAIN)?.hourly?.[1]?.slice(3), NULLS, 'job: a short header list → null dt, nb, sd (never a partial sum)');
});

await runCase('C5 chainSample · daily point lands at 86400 s', async (c) => {
  c.t(core.dailyDue([[NOW_S - 86399, 1, 1]], NOW_S) === false && core.dailyDue([[NOW_S - 86400, 1, 1]], NOW_S) === true, 'pure: dailyDue 86399 false / 86400 true');
  const due = { last10m: NOW_S - 60, lastChain: NOW_S - 3600 };
  const prev = prevRow(30);
  const run = (dailyAge) => runJob({
    seed: {
      [K1M]: mk1m(mkRing(5, NOW_S - 60), due),
      [KCHAIN]: mkChain({ hourly: [prev], daily: [[NOW_S - dailyAge, TIP_HEIGHT - 5000, 111]] }),
    },
  });
  const a = await run(86399);
  c.eq(a.router.stored(KCHAIN)?.daily?.length, 1, 'job: newest daily 86399 s old → no daily point');
  c.eq(a.router.stored(KCHAIN)?.hourly?.length, 2, 'job: (the hourly point is appended regardless)');
  const b = await run(86400);
  const wd = b.router.stored(KCHAIN)?.daily;
  c.t(wd && wd.length === 2 && eq(wd[1], [NOW_S, TIP_HEIGHT, TIP_DIFF]), `job: 86400 s → daily gains exactly [t,height,difficulty] — got ${show(wd?.[1])}`);
});

/* ═════════════════════════════════════════════════════════════════════════
   S · seed
   ═════════════════════════════════════════════════════════════════════════ */
R.group('S · seed');

const FRESH_1M = () => mk1m(mkRing(3, NOW_S - 60), { last10m: NOW_S - 60, lastChain: null });

await runCase('S1 seed · at most 8 heights per run', async (c) => {
  c.eq(core.seedPlan({ next: 0 }, 10_000_000), [0, 15000, 30000, 45000, 60000, 75000, 90000, 105000], 'pure: 8 heights from 0');
  c.eq(core.seedPlan(core.seedInit(), 10_000_000).length, 8, 'pure: seedInit → 8');
  c.eq(core.seedPlan({ next: 120000 }, 10_000_000)[0], 120000, 'pure: continues from next');
  const j = await runJob({ seed: { [K1M]: FRESH_1M() } });
  const hc = j.stubs.heightCalls();
  c.eq(hc.length, 8, `job: exactly 8 get_block_header_by_height calls (got ${hc.length})`);
  c.eq(hc.map((x) => x.params), [0, 15000, 30000, 45000, 60000, 75000, 90000, 105000].map((height) => ({ height })), 'job: heights and params');
  const w = j.router.stored(KCHAIN);
  c.t(w && w.seed.points.length === 8 && w.seed.next === 120000, `job: 8 points stored, next = 120000 (got ${w?.seed?.points?.length}, ${w?.seed?.next})`);
  c.eq(w?.seed?.points?.[1], [15000, 1_400_000_000 + 15000 * 10, diffFor(15000)], 'job: a point is [height, header timestamp, header difficulty]');
  c.eq(w?.seed?.points?.[0], [0, 0, diffFor(0)], "job: height 0 keeps the node's own timestamp 0");
  c.t(j.json?.seed === 8 && j.json?.chain === 'appended', `job: response seed=8 chain=appended (${show(j.json)})`);
  c.eq(j.stubs.rangeCalls().length, 0, 'job: a first chain sample needs no header-range call');
  /* the next run continues, it does not restart */
  const j2 = await runJob({
    nowMs: NOW_MS + 3_600_000,
    seed: { [K1M]: j.router.stored(K1M), [KCHAIN]: w },
  });
  c.eq(j2.stubs.heightCalls().map((x) => x.params.height), [120000, 135000, 150000, 165000, 180000, 195000, 210000, 225000], 'job: the next hour continues at 120000');
});

await runCase('S2 seed · failed height stops the run, next unchanged', async (c) => {
  const j = await runJob({
    stubs: mkStubs({ rpc: (m, p, n) => (m === 'get_block_header_by_height' && n === 3 ? null : undefined) }),
    seed: { [K1M]: FRESH_1M() },
  });
  const w = j.router.stored(KCHAIN);
  c.eq(j.stubs.heightCalls().length, 3, `job: the 3rd call fails and there is NO 4th (calls: ${j.stubs.heightCalls().length})`);
  c.t(w && w.seed.points.length === 2, `job: 2 points kept (got ${w?.seed?.points?.length})`);
  c.eq(w?.seed?.next, 2 * core.SEED_STEP, 'job: next = 2 * SEED_STEP (the failed height is retried)');
  c.t(j.status === 200 && j.json?.seed === 2 && j.json?.chain === 'appended', `job: still 200, seed=2 (${show(j.json)})`);
  c.t(w && w.hourly.length === 1, 'job: the hourly point is kept despite the seed failure');
  /* a thrown rpc and a malformed result also stop the run */
  const jt = await runJob({
    stubs: mkStubs({ rpc: (m, p, n) => { if (m === 'get_block_header_by_height' && n === 2) throw new Error(`boom ${HOST_A}`); } }),
    seed: { [K1M]: FRESH_1M() },
  });
  c.t(jt.stubs.heightCalls().length === 2 && jt.router.stored(KCHAIN)?.seed?.points?.length === 1 && jt.router.stored(KCHAIN)?.seed?.next === 15000, 'job: a thrown rpc stops the run at the same place');
  const jm = await runJob({
    stubs: mkStubs({ rpc: (m, p, n) => (m === 'get_block_header_by_height' && n === 2 ? { block_header: { height: 999, timestamp: 1, difficulty: 1 } } : undefined) }),
    seed: { [K1M]: FRESH_1M() },
  });
  c.t(jm.stubs.heightCalls().length === 2 && jm.router.stored(KCHAIN)?.seed?.points?.length === 1, 'job: a header whose height is not the one asked for is a failure');
  c.t(core.seedPoint(null, 15000) === null && core.seedPoint({}, 15000) === null && core.seedPoint({ block_header: { height: 1, timestamp: 1, difficulty: 1 } }, 15000) === null, 'pure: seedPoint(null / {} / wrong height) → null');
  c.eq(core.seedPoint({ block_header: { height: 0, timestamp: 0, difficulty: 1 } }, 0), [0, 0, 1], 'pure: height 0 timestamp 0 is valid');
  c.eq(core.seedPoint({ block_header: { height: 15000, timestamp: 12.5, difficulty: 1 } }, 15000), null, 'pure: a fractional timestamp is not valid');
});

await runCase('S3 seed · never above the tip', async (c) => {
  c.eq(core.seedPlan({ next: 0 }, 29_999), [0, 15000], 'pure: topHeight 29_999 → [0, 15000]');
  c.eq(core.seedPlan({ next: 0 }, 30_000), [0, 15000, 30000], 'pure: topHeight 30_000 includes 30000');
  c.eq(core.seedPlan({ next: 15001 }, 10_000_000).slice(0, 2), [30000, 45000], 'pure: next off-grid rounds UP to the next multiple');
  c.eq(core.seedPlan({ next: 15000 }, 10_000_000)[0], 15000, 'pure: next on-grid starts there');
  for (const bad of [null, undefined, -1, NaN, 1.5, '30000']) c.eq(core.seedPlan({ next: 0 }, bad), [], `pure: topHeight ${show(bad)} → []`);
  c.eq(core.seedPlan({ next: -5 }, 20_000), [0, 15000], 'pure: invalid next treated as 0');
  c.eq(core.seedPlan(null, 20_000), [0, 15000], 'pure: no seed object treated as next 0');
  /* job: the tip as reported is the block COUNT, so the newest block is height - 1 */
  const j = await runJob({ stubs: mkStubs({ tip: fixTip({ height: 30_000 }) }), seed: { [K1M]: FRESH_1M() } });
  c.eq(j.stubs.heightCalls().map((x) => x.params.height), [0, 15000], 'job: tip height 30_000 → plan uses top.height - 1 = 29_999 → [0, 15000]');
  const j2 = await runJob({ stubs: mkStubs({ tip: fixTip({ height: 30_001 }) }), seed: { [K1M]: FRESH_1M() } });
  c.eq(j2.stubs.heightCalls().map((x) => x.params.height), [0, 15000, 30000], 'job: tip height 30_001 → newest block 30_000 → includes 30000');
  c.t(j.stubs.heightCalls().every((x) => x.params.height <= 29_999), 'job: no call above the newest block');
});

await runCase('S4 seed · complete turns true', async (c) => {
  const seedAt = (next) => ({ step: 15000, next, points: [] });
  c.t(core.seedComplete(seedAt(0), 29_999) === false, 'pure: next 0, tip 29_999 → incomplete');
  c.t(core.seedComplete(seedAt(30000), 29_999) === true, 'pure: next 30000, tip 29_999 → complete');
  c.t(core.seedComplete(seedAt(30000), 30_000) === false, 'pure: next 30000, newest block 30000 → incomplete');
  c.t(core.seedComplete(seedAt(30000), null) === false && core.seedComplete(seedAt(30000), -1) === false, 'pure: invalid topHeight → false');
  const mkBlob = (next) => mkChain({ hourly: [[NOW_S, 30_000, 5, null, null, null]], seedNext: next });
  const before = core.chainEnvelope(mkBlob(15000));
  const after = core.chainEnvelope(mkBlob(30000));
  c.t(before && before.seed.complete === false, `envelope: next 15000 at tip 30_000 → complete false (got ${before?.seed?.complete})`);
  c.t(after && after.seed.complete === true, `envelope: next 30000 at tip 30_000 → newest block 29_999 → complete true (got ${after?.seed?.complete})`);
  c.t(core.chainEnvelope(mkChain({ hourly: [], seedNext: 99_999_999 })).seed.complete === false, 'envelope: no hourly row → complete false, however large next is');
  /* job → serve: seed completes through real runs */
  const tip = fixTip({ height: 30_000 });
  const j1 = await runJob({ stubs: mkStubs({ tip }), seed: { [K1M]: FRESH_1M() } });
  const blob1 = j1.router.stored(KCHAIN);
  c.t(blob1 && blob1.seed.next === 30000 && core.chainEnvelope(blob1).seed.complete === true, `job: tip 30_000 → seed.next 30000, served complete=true (next ${blob1?.seed?.next})`);
  const j0 = await runJob({
    stubs: mkStubs({ tip, rpc: (m, p, n) => (m === 'get_block_header_by_height' && n === 2 ? null : undefined) }),
    seed: { [K1M]: FRESH_1M() },
  });
  const blob0 = j0.router.stored(KCHAIN);
  c.t(blob0 && core.chainEnvelope(blob0).seed.complete === false, 'job: a failed height leaves the served seed incomplete');
});

/* ═════════════════════════════════════════════════════════════════════════
   BX · the block record, pure core (XMRIRISH-20261221-22)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('X · block-record core constants and parsers');

/* ids: the first 16 hex characters are what a snapshot keeps, so a fixture's
   distinguishing digits live THERE (PFX(n) is prefix #n; TXID(n) a full id). */
const PFX = (n) => n.toString(16).padStart(16, '0');
const TXID = (n, tail = 'ab') => PFX(n) + tail.repeat(24);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const jsonB = (x) => JSON.stringify(x, (_, v) => (typeof v === 'bigint' ? `${v}n` : v));
const HEAVY = 100_000;
const LIMIT = 600_000; // block_weight_limit; the model's median is half of it
const MEDIAN = 300_000;

/* A pool row in api/xmr.js poolTxRow's shape (what the queue model reads). */
function prow(n, { weight = 2000, rate = 20000, ds = false, id = null } = {}) {
  return {
    txid: id ?? TXID(n),
    blob_size: weight ?? 0,
    weight,
    fee: rate * (weight ?? 2000),
    fee_rate: 0,
    receive_time: 0,
    first_seen_here: null,
    double_spend_seen: ds,
  };
}

const mkSnap = ({ t = NOW_S - 60, height = TIP_HEIGHT - 1, b1 = [], rest = [], partial = false } = {}) => ({ t, height, b1, rest, partial });

await runCase("X3 core · block-record keys, caps, fields and rule are the handoff's literals", async (c) => {
  c.eq(core.BLOCKS_KEY, 'xmri:record:blocks:v1', 'BLOCKS_KEY');
  c.eq(core.BLOCKDAYS_KEY, 'xmri:record:blockdays:v1', 'BLOCKDAYS_KEY');
  c.eq(core.BLOCKS_MAX, 720, 'BLOCKS_MAX');
  c.eq(core.BLOCKDAYS_MAX, 3650, 'BLOCKDAYS_MAX');
  c.eq(core.BLOCKS_PER_RUN, 3, 'BLOCKS_PER_RUN');
  c.eq(core.SNAP_IDS_MAX, 4000, 'SNAP_IDS_MAX');
  c.eq(core.SNAP_MAX_AGE_S, 150, 'SNAP_MAX_AGE_S');
  c.eq(core.ID_PREFIX_HEX, 16, 'ID_PREFIX_HEX');
  c.eq([...core.BLOCK_FIELDS], ['height', 'timestamp', 'seen', 'weight', 'txs', 'reward', 'difficulty', 'payouts', 'projected', 'matched', 'left_out', 'pulled', 'unseen', 'age'], 'BLOCK_FIELDS (14, in order)');
  c.eq([...core.DAY_FIELDS], ['date', 'blocks', 'txs', 'weight', 'reward', 'first_timestamp', 'last_timestamp', 'first_seen', 'last_seen', 'audited', 'projected', 'matched', 'left_out', 'pulled', 'unseen'], 'DAY_FIELDS (15, in order)');
  for (const n of ['BLOCK_FIELDS', 'DAY_FIELDS', 'BLOCK_RULE']) c.t(Array.isArray(core[n]) && Object.isFrozen(core[n]), `${n} is a frozen array`);
  const rule = core.BLOCK_RULE;
  c.t(Array.isArray(rule) && rule.length === 4 && rule.every((x) => typeof x === 'string' && x.length > 40 && !/\n/.test(x)), 'BLOCK_RULE is FOUR one-line strings');
  c.t(/\b150\b/.test(rule[0]) && /SNAP_MAX_AGE_S/.test(rule[0]), 'BLOCK_RULE[0] states the 150 s snapshot age and names SNAP_MAX_AGE_S');
  c.t(['projected', 'matched', 'left_out', 'pulled', 'unseen'].every((w) => rule[0].includes(w)) && /miner's own transaction is never counted/.test(rule[0]), 'BLOCK_RULE[0] defines the five audit counts and the miner transaction');
  c.t(/pulled and unseen are null/.test(rule[1]) && /arrived after/.test(rule[1]), 'BLOCK_RULE[1]: unseen includes late arrivals; pulled and unseen are null on a partial snapshot');
  c.t(/not the block count/.test(rule[2]) && /miner's own header timestamp/.test(rule[2]) && /payouts/.test(rule[2]), 'BLOCK_RULE[2]: height is not the count; timestamp is the miner\'s; payouts');
  c.t(/UTC date of seen/.test(rule[3]) && /null when no block gave a number/.test(rule[3]), 'BLOCK_RULE[3]: UTC day of seen; null when no block gave a number');
  /* the 1-minute blob grows two optional fields and is NOT version-bumped */
  const n1 = core.new1m();
  c.eq(n1.snap, null, 'new1m().snap is null');
  c.eq(n1.meta, { last10m: null, lastChain: null, lastBlock: null, lastFees: null, lastAttr: null, firstBlock: null }, 'new1m().meta carries lastBlock, lastFees, lastAttr and firstBlock, all null');
  c.t(core.valid1m(n1) && n1.v === 1, 'new1m() is still v1 and valid');
  c.t(core.valid1m({ v: 1, updatedAt: null, samples: [], meta: { last10m: 1, lastChain: 2 } }), 'valid1m accepts a production-shaped blob with no snap and no lastBlock');
  c.t(!core.valid1m({ v: 2, samples: [] }), 'valid1m still refuses v: 2 (no bump)');
  c.eq(core.newBlocks(), { v: 1, updatedAt: null, rows: [], day: null }, 'newBlocks()');
  c.eq(core.newDays(), { v: 1, updatedAt: null, rows: [] }, 'newDays()');
  const d = core.dayAdd(null, core.blockRow(gbResult(TIP_HEIGHT - 1).block_header, 2, null, NOW_S));
  c.t(core.validBlocks({ v: 1, rows: [] }) && core.validBlocks({ v: 1, rows: [], day: null }) && core.validBlocks({ v: 1, rows: [], day: d }), 'validBlocks: day may be absent, null or a valid day row');
  c.t(!core.validBlocks({ v: 1, rows: [], day: [1, 2] }) && !core.validBlocks({ v: 2, rows: [] }) && !core.validBlocks({ v: 1, rows: {} }) && !core.validBlocks(null) && !core.validBlocks([]), 'validBlocks refuses a malformed day, v: 2, non-array rows, null, an array');
  c.t(core.validDays({ v: 1, rows: [] }) && !core.validDays({ v: 2, rows: [] }) && !core.validDays({ v: 1, rows: 'x' }) && !core.validDays(null), 'validDays: v 1 with an array of rows only');
  /* idPrefix */
  c.eq(core.idPrefix(TXID(0xabc)), PFX(0xabc), 'idPrefix: the first 16 hex characters');
  c.eq(core.idPrefix(TXID(0xabc).toUpperCase()), PFX(0xabc), 'idPrefix: lower-cased');
  for (const bad of [null, undefined, 5, {}, '', 'abc', PFX(1).slice(0, 15), 'g'.repeat(64), `${PFX(1).slice(0, 15)}z${'ab'.repeat(24)}`]) c.eq(core.idPrefix(bad), null, `idPrefix(${show(bad)}) → null`);
  c.eq(core.idPrefix(PFX(7)), PFX(7), 'idPrefix: a bare 16-hex string is its own prefix (exactly 16 characters needed)');
});

await runCase('X4 core · appendRows and appendDays append only newer keys and drop from the front at the cap', async (c) => {
  const row = (h) => [h, 1, 2, 3, 4, 5, 6, null, null, null, null, null, null, null];
  const base = [row(10), row(11), row(12)];
  const snap = JSON.stringify(base);
  const eqH = (rows) => rows.map((r) => r[0]);
  c.eq(eqH(core.appendRows(base, [row(13)], 720)), [10, 11, 12, 13], 'a newer height is appended');
  for (const h of [12, 11, 1]) c.eq(eqH(core.appendRows(base, [row(h)], 720)), [10, 11, 12], `height ${h} (<= newest 12) is not appended`);
  c.eq(eqH(core.appendRows(base, [row(14), row(13)], 720)), [10, 11, 12, 14], 'within a batch an older height after a newer one is dropped');
  c.eq(eqH(core.appendRows(base, [row(13), row(13)], 720)), [10, 11, 12, 13], 'the same height twice is appended once');
  const out = core.appendRows(base, [], 720);
  c.t(out !== base && eq(out, base), 'nothing to add → a COPY (new array), unchanged');
  c.eq(JSON.stringify(base), snap, 'input never mutated');
  const full = Array.from({ length: 719 }, (_, i) => row(1000 + i));
  const capped = core.appendRows(full, [row(2000), row(2001), row(2002)], core.BLOCKS_MAX);
  c.t(capped.length === 720 && capped[0][0] === 1002 && capped[719][0] === 2002, `719 + 3 at cap 720 → 720 rows, the oldest two dropped from the FRONT (got ${capped.length}, first ${capped[0]?.[0]})`);
  c.eq(eqH(core.appendRows(undefined, [row(5)], 720)), [5], 'non-array rows treated as []');
  c.eq(core.appendRows([], [row(0)], 720).length, 1, 'height 0 is appended to an empty ring');
  for (const bad of [1.5, '5', NaN, null]) c.eq(core.appendRows([], [row(bad)], 720).length, 0, `a row whose height is ${show(bad)} (not a safe integer) is never appended`);
  /* days: by date string, strictly after */
  const day = (d) => [d, 1, 1, 1, 1, 1, 1, 1, 1, 0, null, null, null, null, null];
  const days = [day('2026-12-19'), day('2026-12-20')];
  const dsnap = JSON.stringify(days);
  const dates = (rows) => rows.map((r) => r[0]);
  c.eq(dates(core.appendDays(days, [day('2026-12-21')], 3650)), ['2026-12-19', '2026-12-20', '2026-12-21'], 'a later date is appended');
  for (const d of ['2026-12-20', '2026-12-19', '2025-01-01']) c.eq(dates(core.appendDays(days, [day(d)], 3650)), ['2026-12-19', '2026-12-20'], `date ${d} (<= newest) is not appended`);
  c.eq(dates(core.appendDays(days, [day('2027-01-02'), day('2027-01-01')], 3650)), ['2026-12-19', '2026-12-20', '2027-01-02'], 'within a batch an older date after a newer one is dropped');
  c.eq(dates(core.appendDays(days, [day('2026-12-21'), day('2026-12-22')], 2)), ['2026-12-21', '2026-12-22'], 'cap 2 drops from the FRONT');
  c.eq(JSON.stringify(days), dsnap, 'days input never mutated');
  c.eq(core.appendDays([], [day('2026-01-01')], 3650).length, 1, 'an empty days ring takes the first day');
});

await runCase('X5 core · blockFacts reads one get_block result', async (c) => {
  const H = TIP_HEIGHT - 1;
  const hashes = [TXID(1), TXID(2)];
  const f = core.blockFacts(gbResult(H, { hashes, vout: 3 }), H);
  c.t(f !== null && f.header.height === H && f.header.num_txes === 2, 'a normal result gives its header');
  c.eq(f?.minedIds, hashes, 'minedIds are tx_hashes (the miner transaction is not among them)');
  const given = gbResult(H, { hashes });
  const copy = core.blockFacts(given, H);
  c.t(copy?.minedIds !== given.tx_hashes, 'minedIds is a COPY of the node\'s list, not the node\'s own array');
  c.eq(f?.payouts, 3, 'payouts = the length of the miner transaction\'s vout, from the block\'s own json');
  /* absent tx_hashes is a block with no transactions only when the header says so */
  const none = core.blockFacts(gbResult(H), H);
  c.eq(none?.minedIds, [], 'no tx_hashes and num_txes 0 → [] (a real empty block)');
  const lie = gbResult(H, { numTxes: 4 });
  c.eq(core.blockFacts(lie, H)?.minedIds, null, 'no tx_hashes but num_txes 4 → minedIds null (cannot be measured)');
  c.eq(core.blockFacts(gbResult(H, { hashes, numTxes: 3 }), H)?.minedIds, null, 'tx_hashes length 2 against num_txes 3 → minedIds null');
  c.eq(core.blockFacts(gbResult(H, { hashes, numTxes: 1 }), H)?.minedIds, null, 'tx_hashes length 2 against num_txes 1 → minedIds null');
  c.eq(core.blockFacts({ ...gbResult(H, { hashes }), tx_hashes: 'nope' }, H)?.minedIds, null, 'tx_hashes not an array and num_txes 2 → null');
  /* payouts */
  for (const [name, json] of [['bad JSON', '{not json'], ['not a string', { miner_tx: { vout: [1] } }], ['no miner_tx', '{"a":1}'], ['vout not an array', '{"miner_tx":{"vout":5}}'], ['json null', 'null']]) {
    const g = core.blockFacts({ ...gbResult(H, { hashes }), json }, H);
    c.t(g !== null && g.payouts === null && eq(g.minedIds, hashes), `payouts null for ${name}, the rest of the facts survive`);
  }
  c.eq(core.blockFacts({ ...gbResult(H, { hashes }), json: undefined }, H)?.payouts, null, 'json absent → payouts null');
  c.eq(core.blockFacts(gbResult(H, { hashes, vout: 0 }), H)?.payouts, 0, 'a miner transaction with zero outputs → payouts 0, not null');
  /* the header must be the block asked for */
  for (const [name, r, h] of [
    ['wrong height', gbResult(H + 1), H],
    ['height as a string', { ...gbResult(H), block_header: { ...gbResult(H).block_header, height: String(H) } }, H],
    ['no header', { json: '{}', status: 'OK' }, H],
    ['null result', null, H],
    ['array result', [], H],
    ['height asked not an integer', gbResult(H), 1.5],
  ]) c.eq(core.blockFacts(r, h), null, `${name} → null`);
  /* never mutates the result */
  const g = gbResult(H, { hashes });
  const gs = JSON.stringify(g);
  core.blockFacts(g, H);
  c.eq(JSON.stringify(g), gs, 'the result is never mutated');
});

/* ═════════════════════════════════════════════════════════════════════════
   E · block fees, the pure core (XMRIRISH-20261221-23)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('E · block fees core');

/* One transaction for feeRow: { fee, size }. */
const T = (fee, size) => ({ fee, size });
const FH = TIP_HEIGHT - 1; // a block height for the fee rows

await runCase('E1 feeRow · field order', async (c) => {
  c.eq([...core.FEE_FIELDS], ['height', 'txs', 'fees', 'bytes', 'n0', 'n1', 'n2', 'n3', 'b0', 'b1', 'b2', 'b3', 'rate_min', 'rate_median', 'rate_max', 'r0', 'r1', 'r2', 'r3'], 'FEE_FIELDS: the 19 names, in order');
  c.t(Array.isArray(core.FEE_FIELDS) && Object.isFrozen(core.FEE_FIELDS) && core.FEE_FIELDS.length === 19, 'FEE_FIELDS is a frozen array of 19');
  /* three transactions, given out of order; every column worked out by hand against [20000, 40000, 80000, 320000]:
       B  2000 B at 100,000,000 = 50,000/B   → tier 1 (>= 40000, < 80000)
       C  1500 B at 600,000,000 = 400,000/B  → tier 3 (>= 320000)
       A  1000 B at  25,000,000 = 25,000/B   → tier 0 (< 40000)
     fees 725,000,000 · bytes 4,500 · n [1,1,0,1] · b [1000,2000,0,1500] · rates 25000 / 50000 / 400000 (median = element floor(3/2) = 1) */
  const three = [T(100_000_000, 2000), T(600_000_000, 1500), T(25_000_000, 1000)];
  c.eq(core.feeRow(FH, three, FIX_TIERS), [FH, 3, 725_000_000, 4500, 1, 1, 0, 1, 1000, 2000, 0, 1500, 25_000, 50_000, 400_000, 20_000, 40_000, 80_000, 320_000], 'the 3-transaction row is exactly the hand-computed 19-array');
  /* six transactions with every per-tier column distinct, so no two columns can swap unseen:
       tier 1: 1000 B @ 50,000                       tier 2: 2000 B @ 100,000 and 3000 B @ 90,000
       tier 3: 4000 B @ 400,000, 5000 B @ 1,000,000, 6000 B @ 400,000
     fees 50e6 + 200e6 + 270e6 + 1,600e6 + 5,000e6 + 2,400e6 = 9,520,000,000 · bytes 21,000 · n [0,1,2,3] · b [0,1000,5000,15000]
     rates sorted 50000, 90000, 100000, 400000, 400000, 1000000 → min 50000, median element 3 = 400000, max 1000000 */
  const six = [T(1_600_000_000, 4000), T(50_000_000, 1000), T(270_000_000, 3000), T(5_000_000_000, 5000), T(200_000_000, 2000), T(2_400_000_000, 6000)];
  c.eq(core.feeRow(FH, six, FIX_TIERS), [FH, 6, 9_520_000_000, 21_000, 0, 1, 2, 3, 0, 1000, 5000, 15_000, 50_000, 400_000, 1_000_000, 20_000, 40_000, 80_000, 320_000], 'the 6-transaction row has all four tiers distinct and is exactly the hand-computed 19-array');
  const inSnap = JSON.stringify(six);
  core.feeRow(FH, six, FIX_TIERS);
  c.eq(JSON.stringify(six), inSnap, 'the input list is not mutated (not even re-ordered)');
  const row = core.feeRow(FH, three, FIX_TIERS);
  c.t(row !== null && row.length === core.FEE_FIELDS.length && core.feeRowValid(row), 'a row is as long as FEE_FIELDS and is valid');
  /* the row carries the tiers it was classified against, not a constant */
  c.eq(core.feeRow(FH, three, [1, 2, 3, 4])?.slice(15), [1, 2, 3, 4], 'r0..r3 are the tiers passed');
});

await runCase('E2 feeRow · the tier counts add to txs and the tier bytes to bytes', async (c) => {
  const rnd = prng(20261221);
  const classify = (fee, size, t) => (fee < t[1] * size ? 0 : fee < t[2] * size ? 1 : fee < t[3] * size ? 2 : 3); // exact integer comparison, no division
  let blocks = 0;
  const seen = [0, 0, 0, 0];
  for (const tiers of [FIX_TIERS, [20000, 80000, 320000, 4000000], [1, 2, 3, 4]]) {
    for (let b = 0; b < 40; b++) {
      const txs = [];
      const n = 1 + Math.floor(rnd() * 30);
      for (let i = 0; i < n; i++) {
        const size = 1 + Math.floor(rnd() * 9000);
        const rate = Math.floor(rnd() * (tiers[3] * 2));
        txs.push(T(rate * size + Math.floor(rnd() * size), size));
      }
      const row = core.feeRow(FH, txs, tiers);
      blocks++;
      if (row === null) { c.t(false, `block ${b} of ${show(tiers)}: a row, got null`); continue; }
      const n4 = row.slice(4, 8);
      const b4 = row.slice(8, 12);
      const wantN = [0, 0, 0, 0];
      const wantB = [0, 0, 0, 0];
      for (const t of txs) { const k = classify(t.fee, t.size, tiers); wantN[k]++; wantB[k] += t.size; seen[k]++; }
      if (!eq(n4, wantN) || !eq(b4, wantB)) c.t(false, `block ${b} of ${show(tiers)}: tier columns ${show([n4, b4])}, want ${show([wantN, wantB])}`);
      if (n4[0] + n4[1] + n4[2] + n4[3] !== row[1] || row[1] !== txs.length) c.t(false, `block ${b}: n0..n3 do not add to txs`);
      if (b4[0] + b4[1] + b4[2] + b4[3] !== row[3] || row[3] !== txs.reduce((a, t) => a + t.size, 0)) c.t(false, `block ${b}: b0..b3 do not add to bytes`);
      if (row[2] !== txs.reduce((a, t) => a + t.fee, 0)) c.t(false, `block ${b}: fees is not the sum`);
    }
  }
  c.t(blocks === 120 && seen.every((x) => x > 100), `120 blocks drawn and every tier saw >100 transactions (so no tier is untested): ${show(seen)}`);
  /* exact floors, one on each and one just under (size 2 makes a half-piconero rate) */
  const edge = (fee, size) => core.feeRow(FH, [T(fee, size)], FIX_TIERS);
  c.eq(edge(40_000, 1)?.slice(4, 8), [0, 1, 0, 0], 'rate exactly 40000 → tier 1');
  c.eq(edge(79_999, 2)?.slice(4, 8), [1, 0, 0, 0], 'rate 39999.5 → tier 0 (just under the floor)');
  c.eq(edge(80_000, 1)?.slice(4, 8), [0, 0, 1, 0], 'rate exactly 80000 → tier 2');
  c.eq(edge(159_999, 2)?.slice(4, 8), [0, 1, 0, 0], 'rate 79999.5 → tier 1');
  c.eq(edge(320_000, 1)?.slice(4, 8), [0, 0, 0, 1], 'rate exactly 320000 → tier 3');
  c.eq(edge(639_999, 2)?.slice(4, 8), [0, 0, 1, 0], 'rate 319999.5 → tier 2');
  c.eq(edge(20_000, 1)?.slice(4, 8), [1, 0, 0, 0], 'rate exactly on the FIRST floor (20000) is still tier 0: tier 0 has no lower bound');
  c.eq(edge(0, 1)?.slice(4, 8), [1, 0, 0, 0], 'a zero fee is tier 0');
  c.eq(edge(79_999, 2)?.slice(12, 15), [39_999, 39_999, 39_999], 'and its rate is floored: 39999.5 → 39999');
  c.eq(edge(11, 3)?.slice(12, 15), [3, 3, 3], 'rate 11/3 = 3.67 is FLOORED to 3, not rounded');
  /* the tier is judged on the EXACT rate: with a fractional floor the floored rate lands in another tier */
  const frac = core.feeRow(FH, [T(27, 10)], [1.5, 2.5, 3.5, 4.5]);
  c.eq(frac?.slice(1, 15), [1, 27, 10, 0, 1, 0, 0, 0, 10, 0, 0, 2, 2, 2], 'floors 1.5/2.5/3.5/4.5: rate 2.7 is tier 1 (>= 2.5), though its floored rate 2 is below 2.5; the reported rates are floored (2)');
});

await runCase('E3 feeRow · the median picks element floor(n ÷ 2)', async (c) => {
  /* sizes of 1 make a transaction's rate its fee */
  const rates = (...r) => r.map((x) => T(x, 1));
  const stats = (txs) => core.feeRow(FH, txs, FIX_TIERS)?.slice(12, 15);
  c.eq(stats(rates(9, 10, 100)), [9, 10, 100], 'odd n=3: the median is element 1, sorted NUMERICALLY (9, 10, 100 — a text sort gives 10, 100, 9)');
  c.eq(stats(rates(100, 10, 9)), [9, 10, 100], 'the same three, descending');
  c.eq(stats(rates(10, 100, 9)), [9, 10, 100], 'the same three, shuffled');
  c.eq(stats(rates(5, 1, 4, 2, 3)), [1, 3, 5], 'odd n=5: element 2');
  c.eq(stats(rates(4, 1, 3, 2)), [1, 3, 4], 'even n=4: element floor(4/2) = 2, the UPPER middle (3), not the lower (2)');
  c.eq(stats(rates(2, 1)), [1, 2, 2], 'even n=2: element 1');
  c.eq(stats(rates(7)), [7, 7, 7], 'n=1: all three are that rate');
  c.eq(stats(rates(100, 9, 10, 1000, 99, 8)), [8, 99, 1000], 'even n=6 mixing 1-, 2-, 3- and 4-digit rates: element 3 of 8, 9, 10, 99, 100, 1000 is 99');
  c.eq(stats(rates(9, 9, 9, 10)), [9, 9, 10], 'ties: element 2 of 9, 9, 9, 10 is 9');
  /* the median is of the RATES, not of the fees or the sizes */
  c.eq(stats([T(900, 1), T(1000, 10), T(30, 3)]), [10, 100, 900], 'rates 900, 100, 10 → min 10, median 100, max 900 (fee ÷ bytes floored; not fee order, not size order)');
  /* the input is not re-ordered */
  const inp = rates(3, 1, 2);
  core.feeRow(FH, inp, FIX_TIERS);
  c.eq(inp, rates(3, 1, 2), 'the caller\'s list keeps its order');
  /* a long, seeded block: the median is element floor(n/2) of an independently sorted list */
  const rnd = prng(7);
  for (const n of [11, 12, 99, 100, 101]) {
    const xs = Array.from({ length: n }, () => T(1 + Math.floor(rnd() * 100000), 1));
    const sorted = xs.map((t) => t.fee).sort((a, b) => a - b);
    c.eq(stats(xs), [sorted[0], sorted[Math.floor(n / 2)], sorted[n - 1]], `n=${n}: min, element ${Math.floor(n / 2)}, max`);
  }
});

await runCase('E4 feeRow · an empty block → zeros and null rates', async (c) => {
  const row = core.feeRow(FH, [], FIX_TIERS);
  c.eq(row, [FH, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, null, null, null, 20_000, 40_000, 80_000, 320_000], 'zeros for the sums and the tier columns, null for the three rates, the four floors carried');
  c.t(row !== null && core.feeRowValid(row), 'and the empty row is a valid stored row');
  c.eq(core.feeRow(0, [], FIX_TIERS)?.[0], 0, 'height 0 is a block height');
  c.eq(core.feeRow(FH, [T(1, 1)], FIX_TIERS)?.slice(1, 4), [1, 1, 1], 'control: one transaction is not an empty block (the null rates are for no transactions only)');
  c.eq(core.feeRow(FH, [T(0, 5)], FIX_TIERS)?.slice(12, 15), [0, 0, 0], 'control: one transaction of fee 0 has rates 0, not null');
});

await runCase('E5 feeRow · a missing fee, a zero size, a non-integer fee, or an unsafe sum → null', async (c) => {
  const GOOD = [T(100_000_000, 2000), T(25_000_000, 1000)];
  c.t(core.feeRow(FH, GOOD, FIX_TIERS) !== null, 'control: the same shape with valid numbers is a row');
  const alone = (name, bad) => {
    for (const where of [0, 1]) {
      const txs = GOOD.map((t) => ({ ...t }));
      txs[where] = bad;
      c.eq(core.feeRow(FH, txs, FIX_TIERS), null, `${name} (as transaction ${where + 1} of 2) → null`);
    }
  };
  alone('a missing fee', { size: 1000 });
  alone('fee undefined', T(undefined, 1000));
  alone('fee null', T(null, 1000));
  alone('a string fee', T('25000000', 1000));
  alone('a non-integer fee (1.5)', T(1.5, 1000));
  alone('a negative fee', T(-1, 1000));
  alone('a NaN fee', T(NaN, 1000));
  alone('an Infinity fee', T(Infinity, 1000));
  alone('an unsafe fee (2^53)', T(2 ** 53, 1000));
  alone('a missing size', { fee: 25_000_000 });
  alone('a zero size', T(25_000_000, 0));
  alone('a negative size', T(25_000_000, -1000));
  alone('a fractional size (1.5)', T(25_000_000, 1.5));
  alone('a NaN size', T(25_000_000, NaN));
  alone('an Infinity size', T(25_000_000, Infinity));
  alone('a string size', T(25_000_000, '1000'));
  alone('an unsafe size (2^53)', T(25_000_000, 2 ** 53));
  alone('a null entry', null);
  alone('a number entry', 5);
  /* zero is a fee, not a missing one */
  c.eq(core.feeRow(FH, [T(0, 1000)], FIX_TIERS)?.[2], 0, 'control: a fee of 0 is a real, valid fee');
  /* sums */
  const MAXS = Number.MAX_SAFE_INTEGER;
  c.eq(core.feeRow(FH, [T(MAXS, 1), T(1, 1)], FIX_TIERS), null, 'two fees whose sum is 2^53 → null');
  c.eq(core.feeRow(FH, [T(MAXS - 1, 1), T(1, 1)], FIX_TIERS)?.[2], MAXS, 'control: two fees summing to exactly 2^53-1 are a row');
  c.eq(core.feeRow(FH, [T(0, MAXS), T(1_000_000, 2)], FIX_TIERS), null, 'two sizes in DIFFERENT tiers whose sum is past 2^53-1 → null');
  c.eq(core.feeRow(FH, [T(0, MAXS - 2), T(1_000_000, 2)], FIX_TIERS)?.[3], MAXS, 'control: sizes summing to exactly 2^53-1 are a row');
  c.eq(core.feeRow(FH, [T(0, MAXS), T(0, 2)], FIX_TIERS), null, 'two sizes in the SAME tier whose sum is past 2^53-1 → null');
  /* the block as a whole */
  for (const bad of [-1, 1.5, '3299999', null, undefined, NaN, 2 ** 53]) c.eq(core.feeRow(bad, GOOD, FIX_TIERS), null, `height ${show(bad)} → null`);
  for (const bad of [null, undefined, {}, 'abc', 5, '', new Set([T(100_000_000, 2000)]), new Map(), { length: 0 }]) c.eq(core.feeRow(FH, bad, FIX_TIERS), null, `transactions ${show(bad)} (not an array) → null`);
});

await runCase('E6 feeRow · three finite tiers → null', async (c) => {
  const GOOD = [T(100_000_000, 2000)];
  c.t(core.feeRow(FH, GOOD, FIX_TIERS) !== null, 'control: four finite tiers are a row');
  c.eq(core.feeRow(FH, GOOD, [20000, 40000, 80000]), null, 'three tiers → null');
  c.eq(core.feeRow(FH, GOOD, [20000, 40000, 80000, 320000, 640000]), null, 'five tiers → null');
  c.eq(core.feeRow(FH, GOOD, []), null, 'no tiers → null');
  for (const bad of [NaN, Infinity, -Infinity, '40000', null, undefined]) {
    for (let k = 0; k < 4; k++) {
      const t = [...FIX_TIERS];
      t[k] = bad;
      c.eq(core.feeRow(FH, GOOD, t), null, `tiers[${k}] = ${show(bad)} → null`);
    }
  }
  for (const bad of [null, undefined, 'abcd', 5, { length: 4, 0: 1, 1: 2, 2: 3, 3: 4 }]) c.eq(core.feeRow(FH, GOOD, bad), null, `tiers ${show(bad)} (not an array) → null`);
  c.eq(core.feeRow(FH, [], [20000, 40000, 80000]), null, 'an EMPTY block with three tiers is also null (the tiers are checked before the transactions)');
  c.eq(core.feeRow(FH, [], [20000, 40000, 80000, 320000, 640000]), null, 'an EMPTY block with five tiers is also null (a row carries exactly four floors)');
  c.eq(core.feeRow(FH, [], { length: 4, 0: 1, 1: 2, 2: 3, 3: 4 }), null, 'an EMPTY block with an array-like object for tiers is also null');
  c.eq(core.feeRow(FH, [], 'abcd'), null, 'an EMPTY block with a string for tiers is also null');
  c.eq(core.feeRow(FH, GOOD, [1, 2, 3, 4])?.slice(15), [1, 2, 3, 4], 'control: any four finite numbers are accepted (they are carried, not judged)');
});

await runCase("E7 core · the fee record's key, caps, fields and rule are the handoff's literals", async (c) => {
  c.eq(core.BLOCKFEES_KEY, 'xmri:record:blockfees:v1', 'BLOCKFEES_KEY');
  c.eq(core.FEES_MAX, 240, 'FEES_MAX');
  c.eq(core.FEES_PER_RUN, 2, 'FEES_PER_RUN');
  c.eq(core.FEE_FIELDS.length, 19, 'FEE_FIELDS has 19 names');
  const rule = core.FEE_RULE;
  c.t(Array.isArray(rule) && Object.isFrozen(rule) && rule.length === 4 && rule.every((x) => typeof x === 'string' && x.length > 40 && !/\n/.test(x)), 'FEE_RULE is a frozen array of FOUR one-line strings');
  c.t(/the miner's transaction is not counted/.test(rule[0]) && /own height/.test(rule[3]), 'FEE_RULE[0] says the miner\'s transaction is not counted; FEE_RULE[3] says height is the block\'s own height');
  c.t(/blob in bytes/.test(rule[0]) && /does not report a mined transaction's weight/.test(rule[0]) && /piconero/.test(rule[0]), 'FEE_RULE[0]: sizes are blob bytes because a node does not report a mined transaction\'s weight; fees are piconero');
  c.t(/fee ÷ bytes/.test(rule[1]) && /floor\(n ÷ 2\)/.test(rule[1]) && /null/.test(rule[1]), 'FEE_RULE[1]: rates are fee ÷ bytes; the median is element floor(n ÷ 2); null for an empty block');
  c.t(/n0\.\.n3/.test(rule[2]) && /b0\.\.b3/.test(rule[2]) && /r0\.\.r3/.test(rule[2]) && /carried in the row/.test(rule[2]), 'FEE_RULE[2]: n0..n3 and b0..b3 per tier; r0..r3 the floors, carried in the row');
  c.t(/src=blockrecord/.test(rule[3]) && /every transaction/.test(rule[3]) && /never part of a block/.test(rule[3]), 'FEE_RULE[3]: height joins src=blockrecord; a row only for a block whose every transaction was read');
  /* the 1-minute blob grows an optional hint and is not version-bumped */
  c.eq(core.new1m().meta.lastFees, null, 'new1m().meta.lastFees is null');
  c.t(core.valid1m({ v: 1, updatedAt: null, samples: [], meta: { last10m: 1, lastChain: 2, lastBlock: 3 } }), 'valid1m accepts a blob written before the fees part (no lastFees)');
  c.eq(core.newFees(), { v: 1, updatedAt: null, rows: [] }, 'newFees()');
  c.t(core.validFees({ v: 1, rows: [] }) && !core.validFees({ v: 2, rows: [] }) && !core.validFees({ v: 1, rows: {} }) && !core.validFees(null) && !core.validFees([]) && !core.validFees('x'), 'validFees: v 1 with an array of rows only');
});

await runCase('E8 core · tierIndex agrees with xmr.js feeTierIndex at every boundary', async (c) => {
  c.t(typeof xmr.feeTierIndex === 'function' && typeof core.tierIndex === 'function', 'both functions are exported');
  const shapes = [FIX_TIERS, [20000, 80000, 320000, 4000000], [0, 1, 2, 3], [5, 5, 5, 5], [1.5, 2.5, 3.5, 4.5]];
  let compared = 0;
  for (const tiers of shapes) {
    const probes = [0, 1, 1e30, NaN, Infinity, -Infinity, -1, 0.5, '5', null, undefined, {}];
    for (const f of [tiers[0], tiers[1], tiers[2], tiers[3]]) probes.push(f - 1, f - 0.5, f - 0.001, f, f + 0.001, f + 0.5, f + 1);
    for (const rate of probes) {
      const mine = core.tierIndex(rate, tiers);
      const theirs = xmr.feeTierIndex(rate, tiers);
      compared++;
      if (!Object.is(mine, theirs)) c.t(false, `tierIndex(${show(rate)}, ${show(tiers)}) = ${mine}, but feeTierIndex says ${theirs}`);
    }
  }
  for (const badTiers of [null, undefined, [], [1, 2, 3], [1, 2, 3, 4, 5], 'abcd', 5, {}, [NaN, NaN, NaN, NaN], ['1', '2', '3', '4']]) {
    for (const rate of [0, 50000, 1e9, NaN]) {
      compared++;
      const mine = core.tierIndex(rate, badTiers);
      const theirs = xmr.feeTierIndex(rate, badTiers);
      if (!Object.is(mine, theirs)) c.t(false, `tierIndex(${show(rate)}, ${show(badTiers)}) = ${mine}, but feeTierIndex says ${theirs}`);
    }
  }
  c.eq(compared, 240, "comparisons made (so the loop ran): 5 tier shapes x 40 probes + 10 bad shapes x 4 rates");
  /* pin the semantics themselves, so two copies that drift together are still caught */
  const T4 = FIX_TIERS;
  c.eq([0, 39_999, 40_000, 79_999, 80_000, 319_999, 320_000, 1e30].map((r) => core.tierIndex(r, T4)), [0, 0, 1, 1, 2, 2, 3, 3], 'the floors are 40000 / 80000 / 320000: below is the lower tier, ON the floor is the higher');
  c.eq([core.tierIndex(NaN, T4), core.tierIndex(Infinity, T4), core.tierIndex(-Infinity, T4), core.tierIndex(40_000, [1, 2, 3]), core.tierIndex(40_000, null)], [-1, -1, -1, -1, -1], 'a non-finite rate or a wrong tier shape → -1');
});

await runCase('E9 core · txFeeFacts reads one /get_transactions entry', async (c) => {
  const HX = (n) => 'ab'.repeat(n);
  const js = (fee) => JSON.stringify({ version: 2, rct_signatures: { type: 6, txnFee: fee } });
  const id = FTX(FH, 1);
  const f = core.txFeeFacts({ tx_hash: id, as_hex: HX(1600), as_json: js(72_000_000), in_pool: false, block_height: FH });
  c.eq(f, { hash: id, fee: 72_000_000, size: 1600, inPool: false, blockHeight: FH }, 'a normal entry: hash, fee, size (as_hex is 3200 characters = 1600 bytes), in_pool, block_height');
  const one = (over) => core.txFeeFacts({ tx_hash: id, as_hex: HX(10), as_json: js(5), in_pool: false, block_height: FH, ...over });
  /* the fee is read EXACTLY as found */
  c.eq(one({ as_json: js(0) })?.fee, 0, 'a fee of 0 is read as 0 (no default, no "missing")');
  c.eq(one({ as_json: JSON.stringify({ version: 2 }) })?.fee, undefined, 'no rct_signatures → fee undefined (never 0)');
  c.eq(one({ as_json: JSON.stringify({ rct_signatures: {} }) })?.fee, undefined, 'rct_signatures with no txnFee → fee undefined');
  c.eq(one({ as_json: JSON.stringify({ rct_signatures: null }) })?.fee, undefined, 'rct_signatures null → fee undefined');
  c.eq(one({ as_json: JSON.stringify({ rct_signatures: { txnFee: '5' } }) })?.fee, '5', 'a string fee is returned as a string (the validator is feeRow, not this)');
  c.eq(one({ as_json: JSON.stringify({ rct_signatures: { txnFee: 1.5 } }) })?.fee, 1.5, 'a fractional fee is returned as found');
  c.eq(one({ as_json: JSON.stringify({ rct_signatures: { txnFee: -3 } }) })?.fee, -3, 'a negative fee is returned as found');
  c.eq(one({ as_json: { rct_signatures: { txnFee: 9 } } })?.fee, 9, 'as_json already an object is read too');
  for (const bad of ['{not json', '', 'null', '5', '[1]', null, undefined, 5]) c.eq(one({ as_json: bad })?.fee, undefined, `as_json ${show(bad)} → fee undefined`);
  /* the size is the blob's bytes */
  c.eq(one({ as_hex: HX(1) })?.size, 1, 'a one-byte blob is size 1');
  c.eq(one({ as_hex: 'ABCDEF' })?.size, 3, 'upper-case hex is hex');
  c.eq(one({ as_hex: undefined, pruned_as_hex: HX(100), prunable_as_hex: HX(1400) })?.size, 1500, 'no as_hex: pruned_as_hex + prunable_as_hex (100 + 1400 bytes)');
  c.eq(one({ as_hex: HX(7), pruned_as_hex: HX(100), prunable_as_hex: HX(1400) })?.size, 7, 'as_hex wins when present');
  c.eq(one({ as_hex: undefined, pruned_as_hex: HX(100) })?.size, null, 'a pruned half ALONE → size null (the whole blob is not known)');
  c.eq(one({ as_hex: undefined, prunable_as_hex: HX(100) })?.size, null, 'a prunable half alone → size null');
  c.eq(one({ as_hex: undefined, pruned_as_hex: HX(100), prunable_as_hex: '' })?.size, null, 'an empty second half → size null');
  c.eq(one({ as_hex: undefined })?.size, null, 'no blob at all → size null');
  for (const bad of ['abc', 'a', 'zz', 'abcdefg1', 'ab cd', '0x00', '', 5, null, {}]) c.eq(one({ as_hex: bad })?.size, null, `as_hex ${show(bad)} (odd length, not hex, or not a string) → size null`);
  c.eq(one({ as_hex: undefined, pruned_as_hex: 'abc', prunable_as_hex: HX(10) })?.size, null, 'an odd-length half → size null');
  /* in_pool, block_height and the hash are read through */
  c.eq([one({ in_pool: true })?.inPool, one({ in_pool: false })?.inPool, one({ in_pool: undefined })?.inPool, one({ in_pool: 'true' })?.inPool, one({ in_pool: 1 })?.inPool], [true, false, false, false, false], 'inPool is true only for the boolean true');
  c.eq([one({ block_height: 5 })?.blockHeight, one({ block_height: 0 })?.blockHeight, one({ block_height: undefined })?.blockHeight, one({ block_height: null })?.blockHeight, one({ block_height: 1.5 })?.blockHeight, one({ block_height: '5' })?.blockHeight], [5, 0, null, null, null, null], 'blockHeight is a safe integer or null');
  c.eq(one({ tx_hash: id })?.hash, id, 'hash: a 64-character lower-case id is read');
  for (const bad of [id.toUpperCase(), id.slice(1), `${id}0`, 'g'.repeat(64), '', null, undefined, 5]) c.eq(one({ tx_hash: bad })?.hash, null, `hash ${show(bad)} → null`);
  /* an entry that is not an object */
  for (const bad of [null, undefined, 5, 'x', true]) c.eq(core.txFeeFacts(bad), null, `${show(bad)} → null`);
  /* it never throws on hostile input, and never mutates it */
  const hostile = { tx_hash: id, as_hex: HX(3), get as_json() { throw new Error('boom'); } };
  let escaped = false;
  try { core.txFeeFacts(hostile); } catch (_) { escaped = true; }
  c.t(!escaped, 'a getter that throws does not escape (no exception reaches the job)');
  const entry = { tx_hash: id, as_hex: HX(3), as_json: js(5), in_pool: false, block_height: 1 };
  const es = JSON.stringify(entry);
  core.txFeeFacts(entry);
  c.eq(JSON.stringify(entry), es, 'the entry is not mutated');
  c.t(core.isTxid(id) && !core.isTxid(id.toUpperCase()) && !core.isTxid(null) && !core.isTxid(id.slice(1)), 'isTxid: exactly 64 lower-case hex characters');
});

await runCase('E10 core · feeRowValid and appendFeeRows', async (c) => {
  const six = [T(1_600_000_000, 4000), T(50_000_000, 1000), T(270_000_000, 3000), T(5_000_000_000, 5000), T(200_000_000, 2000), T(2_400_000_000, 6000)];
  const good = core.feeRow(FH, six, FIX_TIERS);
  c.t(core.feeRowValid(good), 'a row feeRow built is valid');
  c.t(core.feeRowValid(core.feeRow(FH, [], FIX_TIERS)), 'an empty block\'s row is valid');
  c.t(core.feeRowValid(core.feeRow(FH, [T(7, 1)], FIX_TIERS)) && core.feeRowValid(core.feeRow(FH, [T(7, 1), T(7, 1)], FIX_TIERS)), 'min = median = max is valid');
  c.t(core.feeRowValid(core.feeRow(FH, [T(0, 5)], FIX_TIERS)), 'a transaction of fee 0 (rate 0) is valid');
  const bad = (name, mutate) => {
    const r = good.slice();
    mutate(r);
    c.eq(core.feeRowValid(r), false, `${name} → invalid`);
  };
  for (const v of [null, undefined, 5, 'x', {}, good.slice(0, 18), [...good, 1], []]) c.eq(core.feeRowValid(v), false, `${show(v)?.slice(0, 40)} → invalid`);
  for (let i = 0; i < 12; i++) {
    for (const v of [-1, 1.5, '3', null, NaN, 2 ** 53]) {
      bad(`column ${core.FEE_FIELDS[i]} = ${show(v)}`, (r) => { r[i] = v; });
    }
  }
  bad('n3 = -1 with n2 raised to keep the sum (the LAST count column is checked too)', (r) => { r[6] += r[7] + 1; r[7] = -1; });
  bad('b3 = -1 with b2 raised to keep the sum (the LAST byte column is checked too)', (r) => { r[10] += r[11] + 1; r[11] = -1; });
  bad('n0 + n1 + n2 + n3 ≠ txs (txs 7)', (r) => { r[1] = 7; });
  bad('n0 + n1 + n2 + n3 ≠ txs (n3 4)', (r) => { r[7] = 4; });
  bad('b0 + b1 + b2 + b3 ≠ bytes (bytes +1)', (r) => { r[3] += 1; });
  bad('b0 + b1 + b2 + b3 ≠ bytes (b2 -1)', (r) => { r[10] -= 1; });
  const zero = core.feeRow(FH, [], FIX_TIERS);
  const badZ = (name, mutate) => { const r = zero.slice(); mutate(r); c.eq(core.feeRowValid(r), false, `an empty block with ${name} → invalid`); };
  badZ('fees 5', (r) => { r[2] = 5; });
  badZ('a rate_min', (r) => { r[12] = 0; });
  badZ('a rate_median', (r) => { r[13] = 0; });
  badZ('a rate_max', (r) => { r[14] = 0; });
  bad('a null rate_min on a non-empty block', (r) => { r[12] = null; });
  bad('a null rate_median on a non-empty block', (r) => { r[13] = null; });
  bad('a null rate_max on a non-empty block', (r) => { r[14] = null; });
  bad('a fractional rate (rate_median 1.5)', (r) => { r[13] = 1.5; });
  bad('a negative rate_min', (r) => { r[12] = -1; });
  bad('a fractional rate_max (above the median)', (r) => { r[14] = r[14] + 0.5; });
  bad('an unsafe rate_max', (r) => { r[14] = 2 ** 60; });
  bad('an Infinity rate_max', (r) => { r[14] = Infinity; });
  bad('rate_min above rate_median', (r) => { r[12] = r[13] + 1; });
  bad('rate_median above rate_max', (r) => { r[13] = r[14] + 1; });
  for (let i = 15; i < 19; i++) for (const v of [NaN, Infinity, null, '1', undefined]) bad(`tier floor r${i - 15} = ${show(v)}`, (r) => { r[i] = v; });

  /* appendFeeRows */
  const row = (h) => core.feeRow(h, [T(1_000_000, 100)], FIX_TIERS);
  const base = [row(10), row(11), row(12)];
  const snap = JSON.stringify(base);
  const hs = (rows) => rows.map((r) => r[0]);
  c.eq(hs(core.appendFeeRows(base, [row(13)], 240)), [10, 11, 12, 13], 'a higher height is appended');
  for (const h of [12, 11, 1, 0]) c.eq(hs(core.appendFeeRows(base, [row(h)], 240)), [10, 11, 12], `height ${h} (<= the newest, 12) is never appended: no duplicate, no going back`);
  c.eq(hs(core.appendFeeRows(base, [row(14), row(13)], 240)), [10, 11, 12, 14], 'within a batch a lower height after a higher one is dropped');
  c.eq(hs(core.appendFeeRows(base, [row(13), row(13)], 240)), [10, 11, 12, 13], 'the same height twice is appended once');
  c.eq(hs(core.appendFeeRows(base, [row(13), row(14), row(15)], 240)), [10, 11, 12, 13, 14, 15], 'several ascending heights are all appended');
  const out = core.appendFeeRows(base, [], 240);
  c.t(out !== base && eq(out, base), 'nothing to add → a COPY (a new array), unchanged');
  const out2 = core.appendFeeRows(base, [row(13)], 240);
  c.t(out2 !== base && base.length === 3, 'the result is a new array and the input keeps its length');
  c.eq(JSON.stringify(base), snap, 'the input is never mutated');
  c.eq(hs(core.appendFeeRows(base, [row(20), row(21)], 3)), [12, 20, 21], 'cap 3 drops from the FRONT');
  const full = Array.from({ length: core.FEES_MAX - 1 }, (_, i) => row(1000 + i));
  const capped = core.appendFeeRows(full, [row(5000), row(5001), row(5002)], core.FEES_MAX);
  c.t(capped.length === 240 && capped[0][0] === 1002 && capped[239][0] === 5002, `239 + 3 at FEES_MAX 240 → 240 rows, the oldest two dropped from the front (got ${capped.length}, first ${capped[0]?.[0]})`);
  c.eq(hs(core.appendFeeRows(undefined, [row(5)], 240)), [5], 'non-array rows are treated as []');
  c.eq(core.appendFeeRows([], [row(0)], 240).length, 1, 'height 0 goes onto an empty ring');
  for (const v of [1.5, '5', NaN, null]) c.eq(core.appendFeeRows([], [[v, ...row(3).slice(1)]], 240).length, 0, `a row whose height is ${show(v)} is never appended`);
});

await runCase('E11 core · FEES_MAX_TXS is 2000 and is exactly 20 batches of TX_BATCH_SIZE', async (c) => {
  c.eq(core.FEES_MAX_TXS, 2000, 'FEES_MAX_TXS is the handoff\'s literal');
  c.t(Number.isInteger(xmr.TX_BATCH_SIZE) && xmr.TX_BATCH_SIZE > 0, `precondition: xmr.TX_BATCH_SIZE is a positive integer (got ${show(xmr.TX_BATCH_SIZE)})`);
  c.eq(core.FEES_MAX_TXS, 20 * xmr.TX_BATCH_SIZE, 'FEES_MAX_TXS is exactly 20 batches of TX_BATCH_SIZE (the coupling the cap\'s comment names)');
});

/* ═════════════════════════════════════════════════════════════════════════
   B · snapshot
   ═════════════════════════════════════════════════════════════════════════ */
R.group('B · snapshot');

await runCase('B1 snapshot · b1 and rest are 16-hex prefixes in queue order', async (c) => {
  /* 30 heavy rows (3 to a block at median 300000), listed in REVERSE queue
     order, plus a row with no usable weight and a double-spend row, which the
     model seats nowhere. */
  const heavy = range(1, 30).map((n) => prow(n, { weight: HEAVY, rate: 200_000 - n * 1000 }));
  const incomplete = { ...prow(101), weight: null, blob_size: 0 };
  const ds = prow(100, { ds: true });
  const rows = [...heavy].reverse();
  rows.splice(5, 0, incomplete);
  rows.splice(12, 0, ds);
  const rowsBefore = JSON.stringify(rows);
  const proj = Q.projectQueue(rows, { median: MEDIAN });
  const projBefore = jsonB(proj);
  /* preconditions: the fixture really has every kind of row the rule names */
  c.eq(proj.blocks.map((b) => b.tx_count), [3, 3, 3, 3, 3, 3, 3, 3], 'precondition: eight blocks of three');
  c.eq(proj.ordered.filter((e) => e.block === null).length, 6, 'precondition: six seated rows beyond block 8 (block null)');
  c.eq([proj.excluded_double_spend, proj.excluded_incomplete], [1, 1], 'precondition: one double-spend row and one incomplete row are unseated');
  const snap = core.snapshot(proj, TIP_HEIGHT - 1, NOW_MS / 1000, rows);
  c.eq(snap?.b1, [1, 2, 3].map(PFX), 'b1: the three block-1 transactions, highest fee rate first (NOT the order the rows were listed in)');
  c.eq(snap?.rest, [...range(4, 30).map(PFX), PFX(101), PFX(100)], 'rest: every other seated row in queue order (blocks 2..8, then block null), THEN the unseated rows in row order');
  c.eq([snap?.t, snap?.height, snap?.partial], [NOW_S, TIP_HEIGHT - 1, false], 't = floor(nowS) of a fractional clock, height as given, partial false');
  c.t(snap && [...snap.b1, ...snap.rest].every((p) => /^[0-9a-f]{16}$/.test(p)), 'every entry is exactly 16 lower-case hex characters');
  c.eq(new Set([...snap.b1, ...snap.rest]).size, snap.b1.length + snap.rest.length, 'no prefix appears twice');
  c.eq(Object.keys(snap || {}), ['t', 'height', 'b1', 'rest', 'partial'], 'exact keys, in order');
  c.t(core.validSnap(snap), 'validSnap accepts what snapshot writes');
  c.eq(JSON.stringify(rows), rowsBefore, 'rows never mutated');
  c.eq(jsonB(proj), projBefore, 'projection never mutated');
  /* `rows` is optional: without it the unseated rows are simply not in rest */
  c.eq(core.snapshot(proj, TIP_HEIGHT - 1, NOW_S)?.rest, range(4, 30).map(PFX), 'without the rows argument rest is the seated rows only');
  /* a block-2 row is rest, not b1; a null-block row is rest */
  c.t(!snap.b1.includes(PFX(4)) && snap.rest.includes(PFX(4)) && snap.rest.includes(PFX(30)), 'block 2 and block-null transactions are in rest, not b1');
  /* upper-case ids, a non-hex id, a short id, a duplicate prefix, a non-string key */
  const up = Q.projectQueue([prow(0xabc, { id: TXID(0xabc).toUpperCase(), rate: 50000 }), prow(0xdef, { rate: 40000 })], { median: MEDIAN });
  c.eq(core.snapshot(up, 9, NOW_S)?.b1, [PFX(0xabc), PFX(0xdef)], 'an upper-case id is lower-cased in the prefix');
  const synth = {
    blocks: [],
    ordered: [
      { key: TXID(1), block: 1 },
      { key: TXID(1, 'cd'), block: 1 }, // same 16-char prefix as the first: one entry
      { key: `zz${'0'.repeat(62)}`, block: 1 }, // not hex: skipped
      { key: 'abc', block: 1 }, // too short: skipped
      { key: 12345, block: 2 }, // not a string: skipped
      { key: TXID(2), block: 2 },
      { key: TXID(2, 'cd'), block: null }, // same prefix as the one above
      { key: TXID(1, 'ff'), block: 3 }, // same prefix as a b1 entry: stays in b1 only
    ],
  };
  const sy = core.snapshot(synth, 7, NOW_S, [{ txid: TXID(1, 'ef') }, { txid: TXID(3) }, { txid: 'nope' }, null, { txid: TXID(3, 'cd') }]);
  c.eq(sy?.b1, [PFX(1)], 'b1: a duplicate prefix and unreadable ids are skipped');
  c.eq(sy?.rest, [PFX(2), PFX(3)], 'rest: no duplicate, nothing already in b1, unreadable rows skipped, a row seated nowhere appended');
});

await runCase('B2 snapshot · over the cap rest is cut and partial set', async (c) => {
  /* light rows: every row's rate is distinct and falls with n, so the queue order IS n ascending */
  const lightRows = (n, from = 1) => Array.from({ length: n }, (_, i) => prow(from + i, { rate: 20000 + (n - i) }));
  const rows = lightRows(4500);
  const proj = Q.projectQueue(rows, { median: MEDIAN });
  const k = proj.blocks[0].tx_count;
  c.t(k >= 100 && k < 1000, `precondition: block 1 holds ${k} rows (a realistic share of the pool)`);
  const snap = core.snapshot(proj, TIP_HEIGHT - 1, NOW_S, rows);
  c.eq(snap?.partial, true, '4500 prefixes in all → partial true');
  c.eq((snap?.b1.length ?? 0) + (snap?.rest.length ?? 0), core.SNAP_IDS_MAX, 'b1 + rest is exactly SNAP_IDS_MAX (4000)');
  c.eq(snap?.b1.length, k, 'b1 is kept whole');
  c.eq([...(snap?.b1 ?? []), ...(snap?.rest ?? [])], range(1, 4000).map(PFX), 'the DEEPEST end is cut: what is kept is queue positions 1..4000, in order');
  c.t(core.validSnap(snap), 'a cut snapshot is still a valid snapshot');
  /* the boundary: exactly 4000 → whole, 4001 → cut by one */
  const at = core.snapshot(Q.projectQueue(lightRows(4000), { median: MEDIAN }), 9, NOW_S, lightRows(4000));
  c.t(at && at.partial === false && at.b1.length + at.rest.length === 4000, `exactly 4000 prefixes → partial false, nothing cut (got ${at?.partial}, ${at && at.b1.length + at.rest.length})`);
  const over = core.snapshot(Q.projectQueue(lightRows(4001), { median: MEDIAN }), 9, NOW_S, lightRows(4001));
  c.t(over && over.partial === true && over.b1.length + over.rest.length === 4000 && !over.rest.includes(PFX(4001)) && over.rest.includes(PFX(4000)), '4001 prefixes → partial true, only the last is cut');
  /* rows the model seats nowhere count towards the cap and are cut FIRST */
  const seated = lightRows(3990);
  const dsRows = range(9000, 9019).map((n) => prow(n, { ds: true }));
  const mix = [...seated, ...dsRows];
  const mp = core.snapshot(Q.projectQueue(mix, { median: MEDIAN }), 9, NOW_S, mix);
  c.eq(mp?.partial, true, '3990 seated + 20 unseated = 4010 → partial');
  c.eq(mp?.rest.slice(-10), range(9000, 9009).map(PFX), 'the unseated rows are the deepest end: the first ten survive, in row order');
  c.t(mp && !mp.rest.includes(PFX(9010)) && mp.rest.includes(PFX(3990)), 'the last ten unseated rows are cut and every seated row survives');
  c.eq(mp?.b1.length + mp?.rest.length, 4000, 'still 4000 in all');
  /* control: the same rows with room are not cut */
  const small = core.snapshot(Q.projectQueue(seated.slice(0, 500), { median: MEDIAN }), 9, NOW_S, seated.slice(0, 500));
  c.t(small && small.partial === false && small.b1.length + small.rest.length === 500, 'control: 500 rows → partial false, all 500 kept');
});

await runCase('B3 snapshot · b1 alone over the cap → null', async (c) => {
  const ent = (n, block, from = 1) => Array.from({ length: n }, (_, i) => ({ key: TXID(from + i), block }));
  const mk = (ordered) => ({ ordered, blocks: [] });
  c.eq(core.snapshot(mk(ent(4001, 1)), 9, NOW_S), null, 'block 1 alone holding 4001 → null (the audit would be unmeasurable)');
  c.eq(core.snapshot(mk(ent(4001, 1)), 9, NOW_S, [{ txid: TXID(9000) }]), null, 'rows do not rescue it');
  const at = core.snapshot(mk(ent(4000, 1)), 9, NOW_S);
  c.t(at && at.b1.length === 4000 && eq(at.rest, []) && at.partial === false, 'control: block 1 holding exactly 4000 → a snapshot, rest empty, not partial');
  const cut = core.snapshot(mk([...ent(4000, 1), ...ent(5, 2, 9000)]), 9, NOW_S);
  c.t(cut && cut.b1.length === 4000 && eq(cut.rest, []) && cut.partial === true, 'control: 4000 in b1 plus any rest → rest cut to nothing, partial true');
  /* the other null conditions */
  const ok = mk(ent(3, 1));
  c.t(core.snapshot(ok, 9, NOW_S) !== null, 'control: a valid projection gives a snapshot');
  for (const bad of [null, undefined, 'x', 5]) c.eq(core.snapshot(bad, 9, NOW_S), null, `projection ${show(bad)} → null`);
  c.eq(core.snapshot({ blocks: [] }, 9, NOW_S), null, 'no ordered → null');
  c.eq(core.snapshot({ ordered: 'x', blocks: [] }, 9, NOW_S), null, 'ordered not an array → null');
  c.eq(core.snapshot({ ordered: ent(3, 1), blocks: null }, 9, NOW_S), null, 'blocks null (the node gave no median) → null');
  for (const h of [0, -1, 1.5, '9', NaN, null, undefined, 2 ** 53]) c.eq(core.snapshot(ok, h, NOW_S), null, `height ${show(h)} → null`);
  for (const t of [NaN, Infinity, -Infinity, '1', null, undefined]) c.eq(core.snapshot(ok, 9, t), null, `nowS ${show(t)} → null`);
});

/* ═════════════════════════════════════════════════════════════════════════
   A · audit
   ═════════════════════════════════════════════════════════════════════════ */
R.group('A · audit');

const AH = TIP_HEIGHT - 1; // the height a fresh snapshot is of
const ids = (...ns) => ns.map((n) => TXID(n));

await runCase('A1 audit · wrong height → null', async (c) => {
  const snap = mkSnap({ height: AH, b1: [1, 2, 3].map(PFX), rest: [4].map(PFX) });
  const want = { projected: 3, matched: 2, left_out: 1, pulled: 0, unseen: 0, age: 60 };
  c.eq(core.auditBlock(snap, AH, ids(1, 2), NOW_S), want, 'control: the block whose height IS the snapshot\'s is audited');
  for (const h of [AH - 1, AH + 1, 0, AH + 2, String(AH), null, undefined, AH + 0.5]) c.eq(core.auditBlock(snap, h, ids(1, 2), NOW_S), null, `block height ${show(h)} against a snapshot of ${AH} → null`);
  /* the snapshot's height is block-height space: a snapshot of H audits block H, never H-1 */
  c.eq(core.auditBlock(mkSnap({ height: AH + 1, b1: [PFX(1)] }), AH, [], NOW_S), null, 'a snapshot of the NEXT block is not this block\'s');
});

await runCase('A2 audit · age 150 passes and 151 is null', async (c) => {
  const snap = mkSnap({ t: NOW_S - 150, height: AH, b1: [PFX(1)] });
  c.eq(core.auditBlock(snap, AH, ids(1), NOW_S)?.age, 150, 'age 150 → audited, age 150');
  c.eq(core.auditBlock(mkSnap({ t: NOW_S - 151, height: AH, b1: [PFX(1)] }), AH, ids(1), NOW_S), null, 'age 151 → null');
  c.eq(core.auditBlock(mkSnap({ t: NOW_S, height: AH, b1: [PFX(1)] }), AH, ids(1), NOW_S)?.age, 0, 'age 0 → audited');
  c.eq(core.auditBlock(mkSnap({ t: NOW_S + 1, height: AH, b1: [PFX(1)] }), AH, ids(1), NOW_S), null, 'a snapshot from the future (age -1) → null');
  c.eq(core.auditBlock(snap, AH, ids(1), NOW_S + 0.9)?.age, 150, 'a fractional clock is floored first: 150.9 s → age 150');
  c.eq(core.auditBlock(snap, AH, ids(1), NOW_S + 1), null, 'one second later → 151 → null');
  for (const t of [NaN, Infinity, '1', null, undefined]) c.eq(core.auditBlock(snap, AH, ids(1), t), null, `nowS ${show(t)} → null`);
  c.eq(core.SNAP_MAX_AGE_S, 150, 'the limit under test is the exported 150');
});

/* A seeded generator (mulberry32), so the property cases are reproducible. */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A random scenario with its answer worked out by brute force, apart from auditBlock. */
function randomAudit(rnd, { partial = false } = {}) {
  const nb = Math.floor(rnd() * 25);
  const nr = Math.floor(rnd() * 25);
  const b1 = range(1, nb).map(PFX);
  const rest = range(1000, 999 + nr).map(PFX);
  const pick = (arr) => arr.filter(() => rnd() < 0.5);
  const unseenIds = range(5000, 5000 + Math.floor(rnd() * 12)).map(PFX).filter(() => rnd() < 0.7);
  let mined = [...pick(b1), ...pick(rest), ...unseenIds];
  const dupes = mined.filter(() => rnd() < 0.2);
  mined = [...mined, ...dupes].sort(() => rnd() - 0.5).map((p) => p + 'cd'.repeat(24));
  const set = [...new Set(mined.map((m) => m.slice(0, 16)))];
  const matched = set.filter((p) => b1.includes(p)).length;
  const pulled = set.filter((p) => !b1.includes(p) && rest.includes(p)).length;
  const unseen = set.filter((p) => !b1.includes(p) && !rest.includes(p)).length;
  return { snap: mkSnap({ height: AH, b1, rest, partial }), mined, set, want: { projected: nb, matched, left_out: nb - matched, pulled: partial ? null : pulled, unseen: partial ? null : unseen, age: 60 } };
}

await runCase('A3 audit · matched + left_out = projected', async (c) => {
  /* worked by hand: b1 [1 2 3], rest [4 5], mined [2, 4, 9, 9 again] */
  const snap = mkSnap({ height: AH, b1: [1, 2, 3].map(PFX), rest: [4, 5].map(PFX) });
  c.eq(core.auditBlock(snap, AH, ids(2, 4, 9, 9), NOW_S), { projected: 3, matched: 1, left_out: 2, pulled: 1, unseen: 1, age: 60 }, 'hand-worked example');
  c.eq(core.auditBlock(snap, AH, ids(1, 2, 3), NOW_S), { projected: 3, matched: 3, left_out: 0, pulled: 0, unseen: 0, age: 60 }, 'every projected transaction mined → left_out 0');
  c.eq(core.auditBlock(snap, AH, ids(7, 8), NOW_S), { projected: 3, matched: 0, left_out: 3, pulled: 0, unseen: 2, age: 60 }, 'none of them mined → left_out = projected');
  /* the property, over seeded random scenarios, against a brute-force answer */
  const rnd = prng(0x22a3);
  let bad = 0;
  let ran = 0;
  for (let i = 0; i < 400; i++) {
    const sc = randomAudit(rnd);
    const a = core.auditBlock(sc.snap, AH, sc.mined, NOW_S);
    ran++;
    if (a === null || a.matched + a.left_out !== a.projected || a.projected !== sc.snap.b1.length || !eq(a, sc.want)) bad++;
  }
  c.eq([ran, bad], [400, 0], '400 seeded scenarios: matched + left_out === projected === |b1|, and every field equals the brute-force answer');
  /* an empty block is a real audit, not a missing one */
  c.eq(core.auditBlock(snap, AH, [], NOW_S), { projected: 3, matched: 0, left_out: 3, pulled: 0, unseen: 0, age: 60 }, 'a block with no transactions: left_out = projected, zeros not nulls');
  c.eq(core.auditBlock(mkSnap({ height: AH }), AH, ids(1), NOW_S), { projected: 0, matched: 0, left_out: 0, pulled: 0, unseen: 1, age: 60 }, 'an empty block-1 projection: projected 0, the mined one is unseen');
});

await runCase('A4 audit · matched + pulled + unseen equals the mined count', async (c) => {
  const snap = mkSnap({ height: AH, b1: [1, 2, 3].map(PFX), rest: [4, 5].map(PFX) });
  const a = core.auditBlock(snap, AH, ids(2, 4, 9, 9), NOW_S);
  c.eq(a && a.matched + a.pulled + a.unseen, 3, 'hand example: three DISTINCT mined ids (the repeat counts once)');
  const rnd = prng(0x22b4);
  let bad = 0;
  for (let i = 0; i < 400; i++) {
    const sc = randomAudit(rnd);
    const r = core.auditBlock(sc.snap, AH, sc.mined, NOW_S);
    if (r === null || r.matched + r.pulled + r.unseen !== sc.set.length) bad++;
  }
  c.eq(bad, 0, '400 seeded scenarios, duplicates included: matched + pulled + unseen === the distinct mined count');
  /* a mined id matches by prefix, case-insensitively; the tail does not matter */
  c.eq(core.auditBlock(mkSnap({ height: AH, b1: [PFX(0xabc)] }), AH, [TXID(0xabc, 'cd').toUpperCase()], NOW_S)?.matched, 1, 'an upper-case mined id with a different tail still matches its 16-char prefix');
  /* a mined id in BOTH b1 and rest cannot happen from `snapshot`, but b1 wins if it does */
  c.eq(core.auditBlock(mkSnap({ height: AH, b1: [PFX(1)], rest: [PFX(1)] }), AH, ids(1), NOW_S), { projected: 1, matched: 1, left_out: 0, pulled: 0, unseen: 0, age: 60 }, 'b1 takes precedence over rest');
  /* one unreadable id makes the whole list unmeasurable */
  for (const bad1 of [null, 5, 'abc', 'g'.repeat(64), '', undefined]) c.eq(core.auditBlock(snap, AH, [TXID(1), bad1], NOW_S), null, `one mined id ${show(bad1)} → null, not a count that leaves it out`);
  c.eq(core.auditBlock(snap, AH, 'nope', NOW_S), null, 'minedIds not an array → null');
  c.eq(core.auditBlock(snap, AH, null, NOW_S), null, 'minedIds null → null');
  const minedBefore = JSON.stringify(ids(2, 4, 9));
  const m = ids(2, 4, 9);
  core.auditBlock(snap, AH, m, NOW_S);
  c.eq(JSON.stringify(m), minedBefore, 'minedIds never mutated');
});

await runCase('A5 audit · partial → pulled and unseen null, matched still counted', async (c) => {
  const part = mkSnap({ height: AH, b1: [1, 2, 3].map(PFX), rest: [4, 5].map(PFX), partial: true });
  c.eq(core.auditBlock(part, AH, ids(2, 4, 9), NOW_S), { projected: 3, matched: 1, left_out: 2, pulled: null, unseen: null, age: 60 }, 'partial: projected, matched, left_out and age counted; pulled and unseen null (never 0)');
  const whole = { ...part, partial: false };
  c.eq(core.auditBlock(whole, AH, ids(2, 4, 9), NOW_S), { projected: 3, matched: 1, left_out: 2, pulled: 1, unseen: 1, age: 60 }, 'control: the same snapshot, not partial → pulled 1, unseen 1');
  const rnd = prng(0x22c5);
  let bad = 0;
  for (let i = 0; i < 200; i++) {
    const sc = randomAudit(rnd, { partial: true });
    const r = core.auditBlock(sc.snap, AH, sc.mined, NOW_S);
    if (r === null || r.pulled !== null || r.unseen !== null || r.matched + r.left_out !== r.projected || !eq(r, sc.want)) bad++;
  }
  c.eq(bad, 0, '200 seeded partial scenarios: pulled and unseen null, the rest equal the brute-force answer');
});

await runCase('A6 audit · no snapshot → null', async (c) => {
  const good = mkSnap({ height: AH, b1: [PFX(1)], rest: [PFX(2)] });
  c.t(core.auditBlock(good, AH, ids(1), NOW_S) !== null && core.validSnap(good), 'control: the well-formed snapshot is audited and valid');
  for (const [name, s] of [
    ['null', null], ['undefined', undefined], ['a string', 'x'], ['a number', 5], ['an empty object', {}], ['an array', []],
    ['t NaN', { ...good, t: NaN }], ['t a string', { ...good, t: String(NOW_S - 60) }], ['t missing', { height: AH, b1: good.b1, rest: good.rest, partial: false }],
    ['height 0', { ...good, height: 0 }], ['height fractional', { ...good, height: 1.5 }], ['height a string', { ...good, height: String(AH) }],
    ['b1 not an array', { ...good, b1: 'x' }], ['rest not an array', { ...good, rest: null }], ['rest missing', { t: good.t, height: AH, b1: good.b1, partial: false }],
    ['b1 entry upper-case', { ...good, b1: [PFX(0xabc).toUpperCase()] }], ['b1 entry 15 characters', { ...good, b1: [PFX(1).slice(1)] }],
    ['b1 entry 17 characters', { ...good, b1: [`${PFX(1)}0`] }], ['rest entry not hex', { ...good, rest: ['g'.repeat(16)] }], ['rest entry a number', { ...good, rest: [5] }],
    ['partial a string', { ...good, partial: 'false' }], ['partial missing', { t: good.t, height: AH, b1: good.b1, rest: good.rest }],
    ['more than 4000 in all', { ...good, b1: range(1, 2001).map(PFX), rest: range(3000, 5000).map(PFX) }],
  ]) {
    c.eq(core.auditBlock(s, AH, ids(1), NOW_S), null, `${name} → null`);
    if (name !== 'null' && name !== 'undefined') c.eq(core.validSnap(s), false, `validSnap(${name}) is false`);
  }
  c.t(core.validSnap({ ...good, b1: range(1, 2000).map(PFX), rest: range(3000, 4999).map(PFX) }), 'control: exactly 4000 in all is still valid');
  c.t(!core.validSnap(null) && !core.validSnap(undefined), 'validSnap(null/undefined) is false');
});

/* ═════════════════════════════════════════════════════════════════════════
   D · rows and days
   ═════════════════════════════════════════════════════════════════════════ */
R.group('D · rows and days');

await runCase('D1 rows · field order', async (c) => {
  const header = { height: 3_299_999, timestamp: 1_797_855_000, block_weight: 31_234, num_txes: 7, reward: 600_000_000_042, difficulty: 500_000_000_123, block_size: 99_999, major_version: 16, hash: 'x' };
  const audit = { projected: 5, matched: 3, left_out: 2, pulled: 1, unseen: 3, age: 61 };
  const hb = JSON.stringify(header);
  const row = core.blockRow(header, 2, audit, 1_797_856_200.7);
  c.eq(row?.length, 14, 'a row has 14 entries');
  c.eq(core.BLOCK_FIELDS.length, 14, 'BLOCK_FIELDS has 14 names');
  c.eq(Object.fromEntries(core.BLOCK_FIELDS.map((f, i) => [f, row?.[i]])), {
    height: 3_299_999, timestamp: 1_797_855_000, seen: 1_797_856_200, weight: 31_234, txs: 7, reward: 600_000_000_042, difficulty: 500_000_000_123,
    payouts: 2, projected: 5, matched: 3, left_out: 2, pulled: 1, unseen: 3, age: 61,
  }, 'every field sits at the position BLOCK_FIELDS names (seen = the floored recorder clock, weight = block_weight not block_size)');
  c.t(core.blockRowValid(row), 'the row it makes is valid');
  c.eq(JSON.stringify(header), hb, 'header never mutated');
  /* audit absent or unusable → the last six null */
  const NULL6 = [null, null, null, null, null, null];
  for (const [name, a] of [['null', null], ['undefined', undefined], ['not an object', 5],
    ['matched + left_out != projected', { ...audit, left_out: 3 }], ['a non-count age', { ...audit, age: -1 }], ['a missing field', { projected: 5, matched: 3, left_out: 2, pulled: 1, unseen: 3 }],
    ['pulled a number with unseen null', { ...audit, unseen: null }]]) {
    const r = core.blockRow(header, 2, a, NOW_S);
    c.eq(r?.slice(8), NULL6, `audit ${name} → the six audit fields are null`);
    c.eq(r?.slice(0, 8), [3_299_999, 1_797_855_000, NOW_S, 31_234, 7, 600_000_000_042, 500_000_000_123, 2], `audit ${name} → the first eight are unaffected`);
  }
  c.eq(core.blockRow(header, 2, { ...audit, pulled: null, unseen: null }, NOW_S)?.slice(8), [5, 3, 2, null, null, 61], 'a partial audit (pulled and unseen null) is kept as it is');
  c.eq(core.blockRow(header, 2, { projected: 0, matched: 0, left_out: 0, pulled: 0, unseen: 0, age: 0 }, NOW_S)?.slice(8), [0, 0, 0, 0, 0, 0], 'an audit of zeros is kept as zeros, never nulls');
  /* payouts */
  for (const [name, p] of [['null', null], ['undefined', undefined], ['-1', -1], ['1.5', 1.5], ['a string', '2']]) c.eq(core.blockRow(header, p, null, NOW_S)?.[7], null, `payouts ${name} → null (the row is still made)`);
  c.eq(core.blockRow(header, 0, null, NOW_S)?.[7], 0, 'payouts 0 stays 0');
});

await runCase('D2 rows · a missing header field → null', async (c) => {
  const header = { height: 3_299_999, timestamp: 1_797_855_000, block_weight: 31_234, num_txes: 7, reward: 600_000_000_042, difficulty: 500_000_000_123 };
  c.t(core.blockRow(header, 2, null, NOW_S) !== null, 'control: the complete header makes a row');
  for (const f of ['height', 'timestamp', 'block_weight', 'num_txes', 'reward', 'difficulty']) {
    const without = { ...header };
    delete without[f];
    c.eq(core.blockRow(without, 2, null, NOW_S), null, `${f} missing → null`);
    for (const bad of [null, -1, 1.5, '5', NaN, Infinity, 2 ** 53]) c.eq(core.blockRow({ ...header, [f]: bad }, 2, null, NOW_S), null, `${f} = ${show(bad)} → null`);
    c.t(core.blockRow({ ...header, [f]: 0 }, 2, null, NOW_S) !== null, `${f} = 0 is a valid count`);
  }
  const noWeight = { ...header, block_size: 31_234 };
  delete noWeight.block_weight;
  c.eq(core.blockRow(noWeight, 2, null, NOW_S), null, 'no block_weight but a block_size → still null (no fallback)');
  for (const h of [null, undefined, 5, 'x']) c.eq(core.blockRow(h, 2, null, NOW_S), null, `header ${show(h)} → null`);
  for (const t of [NaN, Infinity, '1', null, undefined]) c.eq(core.blockRow(header, 2, null, t), null, `nowS ${show(t)} → null`);
  /* the validator on the stored shape */
  const good = core.blockRow(header, 2, { projected: 5, matched: 3, left_out: 2, pulled: 1, unseen: 3, age: 61 }, NOW_S);
  c.t(core.blockRowValid(good), 'control: a made row is valid');
  c.t(core.blockRowValid(good.slice(0, 8).concat([null, null, null, null, null, null])), 'control: an unaudited row is valid');
  for (const [name, r] of [
    ['13 entries', good.slice(0, 13)], ['15 entries', [...good, 1]], ['not an array', 'x'], ['null', null],
    ['height a string', ['1', ...good.slice(1)]], ['difficulty negative', [...good.slice(0, 6), -1, ...good.slice(7)]],
    ['payouts undefined', [...good.slice(0, 7), undefined, ...good.slice(8)]], ['payouts fractional', [...good.slice(0, 7), 1.5, ...good.slice(8)]],
    ['audit half null', [...good.slice(0, 8), 5, null, 2, 1, 3, 61]], ['matched + left_out != projected', [...good.slice(0, 8), 5, 3, 3, 1, 3, 61]],
    ['pulled a number, unseen null', [...good.slice(0, 11), 1, null, 61]], ['age null among numbers', [...good.slice(0, 13), null]],
    ['audit element undefined', [...good.slice(0, 8), undefined, null, null, null, null, null]],
  ]) c.eq(core.blockRowValid(r), false, `blockRowValid: ${name} → false`);
  /* dayRowValid */
  const day = core.dayAdd(null, good);
  c.t(core.dayRowValid(day), 'control: a day built from a row is valid');
  for (const [name, d] of [
    ['14 entries', day.slice(0, 14)], ['16 entries', [...day, null]], ['a bad date', ['2026-1-1', ...day.slice(1)]], ['date not a string', [20261221, ...day.slice(1)]],
    ['blocks null', [day[0], null, ...day.slice(2)]], ['audited negative', [...day.slice(0, 9), -1, ...day.slice(10)]], ['pulled a string', [...day.slice(0, 13), '1', day[14]]], ['null', null],
  ]) c.eq(core.dayRowValid(d), false, `dayRowValid: ${name} → false`);
  c.t(core.dayRowValid([...day.slice(0, 10), null, null, null, null, null]), 'dayRowValid: the five sums may all be null');
});

/* A valid block row seen at `seenS`, from the real blockRow. */
const brow = (h, seenS, { timestamp, weight = 30_000, txs = 5, reward = 600_000_000_000, audit = null } = {}) =>
  core.blockRow({ height: h, timestamp: timestamp ?? seenS - 20, block_weight: weight, num_txes: txs, reward, difficulty: 1000 + h }, 2, audit, seenS);
const utcS = (y, mo, d, h = 0, mi = 0, s = 0) => Date.UTC(y, mo - 1, d, h, mi, s) / 1000;

await runCase('D3 days · a day rolls exactly at the UTC date change', async (c) => {
  /* (D2's sibling check, kept here to share the helpers) a row whose payouts are null is a VALID row; a non-count is not */
  const pr = (p) => [1, 2, 3, 4, 5, 6, 7, p, null, null, null, null, null, null];
  c.t(core.blockRowValid(pr(null)) && core.blockRowValid(pr(2)) && core.blockRowValid(pr(0)), 'payouts null, 2 and 0 are all valid');
  for (const bad of ['2', -1, 1.5, undefined]) c.t(!core.blockRowValid(pr(bad)), `payouts ${show(bad)} is not a valid row`);
  c.t(!core.blockRowValid([...pr(2), null]) && !core.blockRowValid(pr(2).slice(0, 13)), 'a row of 15 or of 13 columns is not a block row (exactly 14)');
  const a = utcS(2026, 12, 21, 23, 59, 59);
  c.eq(core.dayKey(a), '2026-12-21', '23:59:59 UTC is still the 21st');
  c.eq(core.dayKey(a + 1), '2026-12-22', '00:00:00 UTC is the 22nd');
  c.eq(core.dayKey(utcS(2026, 12, 21, 0, 0, 0)), '2026-12-21', '00:00:00 UTC is the day it starts');
  c.eq(core.dayKey(utcS(2026, 12, 21, 0, 0, 0) - 1), '2026-12-20', 'one second earlier is the previous day');
  c.eq(core.dayKey(a + 0.9), '2026-12-21', 'a fractional second is floored (23:59:59.9 is still the 21st)');
  c.eq(core.dayKey(utcS(2026, 12, 31, 23, 59, 59) + 1), '2027-01-01', 'the year rolls');
  c.eq(core.dayKey(utcS(2028, 2, 28, 23, 59, 59) + 1), '2028-02-29', 'a leap day exists');
  for (const bad of [NaN, Infinity, null, undefined, '1700000000', 8.64e15]) c.eq(core.dayKey(bad), null, `dayKey(${show(bad)}) → null`);
  /* the fold */
  const rows = [brow(100, a - 1), brow(101, a), brow(102, a + 1), brow(103, a + 2)];
  const snapRows = JSON.stringify(rows);
  const { current, finished } = core.dayFold(null, rows);
  c.eq(finished.length, 1, 'exactly one day finishes');
  c.eq([finished[0]?.[0], finished[0]?.[1], finished[0]?.[8]], ['2026-12-21', 2, a], 'the finished day is the 21st: two blocks, last_seen = 23:59:59');
  c.eq([current?.[0], current?.[1], current?.[7]], ['2026-12-22', 2, a + 1], 'the current day is the 22nd: two blocks, first_seen = 00:00:00');
  c.eq(JSON.stringify(rows), snapRows, 'rows never mutated');
  /* it is the UTC date of `seen` (row[2]), not of the miner's timestamp (row[1]) */
  const cross = brow(200, utcS(2026, 12, 22, 0, 0, 30), { timestamp: utcS(2026, 12, 21, 23, 59, 0) });
  c.eq(core.dayFold(null, [cross]).current?.[0], '2026-12-22', 'the day follows seen, not the header timestamp');
  /* starting from a stored current day */
  const day21 = core.dayFold(null, [brow(100, a - 5)]).current;
  const d21 = JSON.stringify(day21);
  const same = core.dayFold(day21, [brow(101, a)]);
  c.eq([same.finished.length, same.current?.[0], same.current?.[1]], [0, '2026-12-21', 2], 'a row on the same date joins the stored day, nothing finishes');
  const next = core.dayFold(day21, [brow(101, a + 1)]);
  c.eq([next.finished.length, next.finished[0]?.[0], next.finished[0]?.[1], next.current?.[0], next.current?.[1]], [1, '2026-12-21', 1, '2026-12-22', 1], 'the first row after midnight finishes the stored day unchanged and starts the 22nd');
  c.eq(JSON.stringify(day21), d21, 'the stored day is never mutated');
  /* a gap of several days finishes ONE day; no empty day is invented */
  const gap = core.dayFold(day21, [brow(101, utcS(2026, 12, 25, 3, 0, 0))]);
  c.eq([gap.finished.map((d) => d[0]), gap.current?.[0]], [['2026-12-21'], '2026-12-25'], 'a three-day gap finishes one day and invents none');
  const four = core.dayFold(null, [0, 1, 2, 3].map((i) => brow(300 + i, utcS(2026, 12, 21 + i, 12, 0, 0))));
  c.eq([four.finished.map((d) => d[0]), four.current?.[0]], [['2026-12-21', '2026-12-22', '2026-12-23'], '2026-12-24'], 'several finished days come out OLDEST first, the newest is current');
  c.eq(core.dayFold(null, []).current, null, 'no rows, no day');
  c.eq(core.dayFold(null, []).finished, [], 'no rows, nothing finished');
  /* a row that is not valid is passed over */
  c.eq(core.dayFold(day21, [[1, 2, 3]]).current, day21, 'an invalid row changes nothing');
});

await runCase('D4 days · pulled and unseen skip nulls', async (c) => {
  const T = utcS(2026, 12, 21, 10, 0, 0);
  const full = { projected: 5, matched: 3, left_out: 2, pulled: 1, unseen: 4, age: 60 };
  const partial = { projected: 4, matched: 4, left_out: 0, pulled: null, unseen: null, age: 30 };
  const zero = { projected: 2, matched: 2, left_out: 0, pulled: 0, unseen: 0, age: 10 };
  const A = brow(1, T, { weight: 100, txs: 3, reward: 10, timestamp: T - 50, audit: full });
  const B = brow(2, T + 60, { weight: 200, txs: 4, reward: 20, timestamp: T + 10, audit: partial });
  const C = brow(3, T + 120, { weight: 400, txs: 5, reward: 40, timestamp: T + 70, audit: null });
  const Z = brow(4, T + 180, { weight: 800, txs: 6, reward: 80, timestamp: T + 130, audit: zero });
  const fold = (rows) => core.dayFold(null, rows).current;
  const asObj = (d) => Object.fromEntries(core.DAY_FIELDS.map((f, i) => [f, d?.[i]]));
  /* A, B, C: A and B give projected/matched/left_out; only A gives pulled/unseen; C gives nothing */
  c.eq(asObj(fold([A, B, C])), {
    date: '2026-12-21', blocks: 3, txs: 12, weight: 700, reward: 70, first_timestamp: T - 50, last_timestamp: T + 70, first_seen: T, last_seen: T + 120,
    audited: 2, projected: 9, matched: 7, left_out: 2, pulled: 1, unseen: 4,
  }, 'A, B, C: sums over the rows that gave a number; audited counts blocks with an audit (B is partial but audited)');
  c.eq(asObj(fold([B])), { ...asObj(fold([B])), audited: 1, projected: 4, matched: 4, left_out: 0, pulled: null, unseen: null }, 'a day of one partial audit: pulled and unseen stay NULL, not 0');
  c.eq(asObj(fold([C])), { ...asObj(fold([C])), blocks: 1, audited: 0, projected: null, matched: null, left_out: null, pulled: null, unseen: null }, 'a day with no audited block: every audit sum is null, audited 0, blocks 1');
  c.eq(asObj(fold([C, A])).pulled, 1, 'a null row first, a number after → the number (order does not matter)');
  c.eq(asObj(fold([A, C])).pulled, 1, 'a number first, a null row after → still the number');
  c.eq(asObj(fold([C, B, C])).unseen, null, 'only nulls ever offered → null');
  c.eq([asObj(fold([Z])).pulled, asObj(fold([Z])).unseen, asObj(fold([Z])).left_out], [0, 0, 0], 'an audit of ZEROS is a zero, not an absence');
  c.eq([asObj(fold([C, Z])).pulled, asObj(fold([C, Z])).projected], [0, 2], 'a null row then a zero row → 0 (never null)');
  c.eq(asObj(fold([A, B, C, Z])).pulled, 1, 'a zero adds nothing to a sum');
  /* first_* are the FIRST row's and never move; last_* follow the latest row */
  const d = asObj(fold([A, B, C, Z]));
  c.eq([d.first_timestamp, d.first_seen, d.last_timestamp, d.last_seen], [T - 50, T, T + 130, T + 180], 'first_timestamp/first_seen from the first row, last_timestamp/last_seen from the last');
  c.eq(d.blocks, 4, 'blocks 4');
  /* dayAdd builds a NEW array and never mutates its day */
  const day = fold([A]);
  const ds = JSON.stringify(day);
  const more = core.dayAdd(day, B);
  c.t(more !== day && JSON.stringify(day) === ds, 'dayAdd returns a new array and leaves the day alone');
  c.t(core.dayRowValid(more) && core.dayRowValid(fold([A, B, C, Z])), 'the days it builds are valid day rows');
  /* an invalid row hands back a COPY of the day (or null), never the day itself */
  const unchanged = core.dayAdd(day, [1, 2, 3]);
  c.t(unchanged !== day && eq(unchanged, day), 'dayAdd with an invalid row: an equal COPY of the day, not the same array');
  c.eq(core.dayAdd(null, [1, 2, 3]), null, 'dayAdd(null, invalid row) → null');
  /* two rows that both lack an audit: every audit sum stays null (a null is never turned into 0) */
  const C2 = brow(5, T + 240, { weight: 100, txs: 1, reward: 5, timestamp: T + 190, audit: null });
  const twoNull = asObj(fold([C, C2]));
  c.eq([twoNull.audited, twoNull.projected, twoNull.matched, twoNull.left_out, twoNull.pulled, twoNull.unseen], [0, null, null, null, null, null], 'two unaudited rows in a row: audited 0 and every audit sum still null');
  /* the shape of a valid day row: every column is checked */
  const good = fold([A, B, C, Z]);
  c.t(core.dayRowValid(good), 'control: the folded day is valid');
  for (let i = 0; i < 15; i++) {
    for (const bad of ['x', -1, 1.5, NaN]) {
      const m = good.slice();
      m[i] = bad;
      c.t(!core.dayRowValid(m), `column ${core.DAY_FIELDS[i]} = ${show(bad)} makes the day invalid`);
    }
  }
  for (let i = 1; i <= 9; i++) {
    const m = good.slice();
    m[i] = null;
    c.t(!core.dayRowValid(m), `column ${core.DAY_FIELDS[i]} = null is invalid (only the five audit sums may be null)`);
  }
  for (let i = 10; i < 15; i++) {
    const m = good.slice();
    m[i] = null;
    c.t(core.dayRowValid(m), `column ${core.DAY_FIELDS[i]} = null is valid`);
  }
});

await runCase('D5 core · a day never holds an unsafe sum', async (c) => {
  const T = utcS(2026, 12, 21, 10, 0, 0);
  const BIG = 2 ** 53 - 100;
  c.t(Number.isSafeInteger(BIG) && !Number.isSafeInteger(BIG + 1000), 'precondition: BIG is safe, BIG + 1000 is not');
  const colOf = { reward: 4, weight: 3, txs: 2 };
  for (const [col, idx] of Object.entries(colOf)) {
    const big = brow(1, T, { [col]: BIG });
    const small = brow(2, T + 60, { [col]: 1000 });
    c.t(core.blockRowValid(big) && core.blockRowValid(small), `${col}: both rows are valid block rows (precondition)`);
    const day = core.dayAdd(null, big);
    c.t(core.dayRowValid(day) && day[idx] === BIG, `${col}: a day can start from the big row (control: day[${idx}] = ${day?.[idx]})`);
    const snapDay = JSON.stringify(day);
    const out = core.dayAdd(day, small);
    c.t(out !== day && JSON.stringify(out) === snapDay, `${col}: the overflowing row leaves the day unchanged, as a NEW array`);
    c.t(core.dayRowValid(out), `${col}: the day it comes back with is valid`);
    c.eq(JSON.stringify(day), snapDay, `${col}: the input day is never mutated`);
  }
  /* control: a sum that still fits IS added (the guard is not a blanket refusal) */
  const fit = core.dayAdd(core.dayAdd(null, brow(1, T, { reward: BIG - 2000 })), brow(2, T + 60, { reward: 1000 }));
  c.t(core.dayRowValid(fit) && fit[1] === 2 && fit[4] === BIG - 1000, `control: BIG-2000 + 1000 fits and is summed (blocks ${fit?.[1]}, reward ${fit?.[4]})`);
  /* dayAdd(null, valid row) still starts a day */
  c.t(core.dayRowValid(core.dayAdd(null, brow(3, T, {}))), 'dayAdd(null, a valid row) still starts a day');
  /* the fold passes the overflowing row over and keeps going */
  const rows = [brow(1, T, { reward: 100 }), brow(2, T + 60, { reward: BIG }), brow(3, T + 120, { reward: 100 })];
  const { current, finished } = core.dayFold(null, rows);
  c.t(core.dayRowValid(current) && finished.length === 0, 'dayFold [ok, overflowing, ok]: the current day is valid, nothing finished');
  c.eq([current?.[1], current?.[4], current?.[8]], [2, 200, T + 120], 'blocks counts only the rows that fit (2), reward 200, last_seen follows the last row that fit');
  /* a day that opens with the big row and then overflows stays valid through the fold too */
  const f2 = core.dayFold(null, [brow(1, T, { reward: BIG }), brow(2, T + 60, { reward: 1000 }), brow(3, T + 120, { reward: 1 })]);
  c.t(core.dayRowValid(f2.current) && f2.current?.[1] === 2 && f2.current?.[4] === BIG + 1, `dayFold [big, overflowing, small]: the overflowing row is skipped, the small one still fits (blocks ${f2.current?.[1]}, reward ${f2.current?.[4]})`);
});

/* ═════════════════════════════════════════════════════════════════════════
   J · the job
   ═════════════════════════════════════════════════════════════════════════ */
R.group('J · the job');

const NORMAL_SEED = (extra = {}) => ({ [K1M]: mk1m(mkRing(5, NOW_S - 60)), ...extra });

await runCase('J1 job · no secret → 401, zero fetches', async (c) => {
  const a = await runJob({ headers: {}, seed: NORMAL_SEED() });
  c.t(a.status === 401 && a.json?.ok === false && a.json?.error === 'unauthorized', `no Authorization header → 401 unauthorized (${a.status} ${show(a.json)})`);
  c.t(a.router.calls.length === 0 && a.stubs.mempoolCalls + a.stubs.tipCalls + a.stubs.rpcCalls.length === 0, 'zero fetches and zero node calls');
  const b = await runJob({ headers: AUTH, env: { CRON_SECRET: undefined }, seed: NORMAL_SEED() });
  c.t(b.status === 401 && b.json?.ok === false && b.json?.error === 'CRON_SECRET is not set on this deployment', `CRON_SECRET unset → 401 with the fixed message (${b.status} ${show(b.json)})`);
  c.t(b.router.calls.length === 0 && b.stubs.mempoolCalls === 0, 'unset: zero fetches and zero node calls');
  const e = await runJob({ headers: { authorization: 'Bearer ' }, env: { CRON_SECRET: '' }, seed: NORMAL_SEED() });
  c.t(e.status === 401 && e.router.calls.length === 0, 'empty CRON_SECRET + "Bearer " header → still 401 (an empty secret never matches)');
  c.t(/application\/json/.test(String(a.headers['content-type'] || '')), 'content-type is JSON');
  /* control: the same harness with the secret runs the job */
  const ok = await runJob({ seed: NORMAL_SEED() });
  c.t(ok.status === 200 && ok.router.calls.length > 0, 'control: with the secret the same setup fetches');
});

await runCase('J2 job · wrong secret → 401, zero fetches', async (c) => {
  for (const [name, h] of [
    ['wrong bearer', { authorization: 'Bearer not-the-secret' }],
    ['no Bearer prefix', { authorization: CRON_SECRET_VAL }],
    ['lowercase scheme', { authorization: `bearer ${CRON_SECRET_VAL}` }],
    ['secret plus suffix', { authorization: `Bearer ${CRON_SECRET_VAL}x` }],
    ['x-cron-secret header only', { 'x-cron-secret': CRON_SECRET_VAL }],
  ]) {
    const r = await runJob({ headers: h, seed: NORMAL_SEED() });
    c.t(r.status === 401 && r.json?.error === 'unauthorized', `${name} → 401 unauthorized (${r.status} ${show(r.json)})`);
    c.t(r.router.calls.length === 0 && r.stubs.mempoolCalls + r.stubs.tipCalls + r.stubs.rpcCalls.length === 0, `${name}: zero fetches, zero node calls`);
    c.t(!r.body.includes(CRON_SECRET_VAL), `${name}: body does not echo the secret`);
  }
});

await runCase('J3 job · store read error → 500, zero writes', async (c) => {
  const a = await runJob({ routerOpts: { getFail: true }, seed: NORMAL_SEED() });
  c.t(a.status === 500 && a.json?.ok === false && a.json?.error === 'store read failed', `KV GET 500 → 500 'store read failed' (${a.status} ${show(a.json)})`);
  c.eq(a.router.sets().length, 0, 'KV read error: zero writes');
  c.t(a.stubs.mempoolCalls + a.stubs.tipCalls + a.stubs.rpcCalls.length === 0, 'KV read error: zero node calls');
  c.t(a.router.gets().length === 1, 'KV read error: one read attempted (positive control: the harness saw the GET)');
  c.eq(recordLines(a.logs).length, 0, 'KV read error: no [record] line');
  const b = await runJob({ env: { KV_REST_API_URL: undefined, KV_REST_API_TOKEN: undefined, KV_REST_API_READ_ONLY_TOKEN: undefined }, seed: NORMAL_SEED() });
  c.t(b.status === 500 && b.json?.error === 'store read failed', `unconfigured store → 500 'store read failed' (${b.status} ${show(b.json)})`);
  c.t(b.router.calls.length === 0 && b.stubs.mempoolCalls + b.stubs.tipCalls + b.stubs.rpcCalls.length === 0, 'unconfigured: no fetch, no node call');
  /* a 10m read error must not stop the 1m record from being kept */
  const cc = await runJob({
    routerOpts: { getFail: (k) => k === K10M },
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 600, lastChain: NOW_S - 60 }) },
  });
  c.t(cc.json?.coarse === 'failed' && cc.status === 500 && cc.router.sets(K10M).length === 0, `10m read error → coarse=failed, 500, 10m key not written (${show(cc.json)})`);
  c.t(cc.router.stored(K1M)?.samples?.length === 6, '10m read error: the 1m sample is still kept');
});

await runCase('J4 job · wrong-shape blob → 500, zero writes', async (c) => {
  const cases = [
    ['v: 2', { v: 2, updatedAt: null, samples: mkRing(3, NOW_S - 60), meta: {} }],
    ['samples not an array', { v: 1, updatedAt: null, samples: { 0: 'x' }, meta: {} }],
    ['samples missing', { v: 1, updatedAt: null, meta: {} }],
    ['not an object', [1, 2, 3]],
  ];
  for (const [name, blob] of cases) {
    const j = await runJob({ seed: { [K1M]: blob } });
    c.t(j.status === 500 && j.json?.ok === false && j.json?.error === 'store shape invalid', `1m ${name} → 500 'store shape invalid' (${j.status} ${show(j.json)})`);
    c.t(j.router.sets().length === 0, `1m ${name}: zero writes`);
    c.t(j.stubs.mempoolCalls + j.stubs.tipCalls + j.stubs.rpcCalls.length === 0, `1m ${name}: zero node calls`);
    c.eq(j.router.stored(K1M), blob, `1m ${name}: the stored blob is untouched`);
  }
  /* wrong-shape 10m blob */
  const bad10 = { v: 2, updatedAt: null, samples: [] };
  const k = await runJob({
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 600, lastChain: NOW_S - 60 }), [K10M]: bad10 },
  });
  c.t(k.json?.coarse === 'failed' && k.status === 500 && k.json?.error === 'store read failed', `10m wrong shape → coarse=failed, 500 (${show(k.json)})`);
  c.eq(k.router.sets(K10M).length, 0, '10m wrong shape: the 10m key is NOT written');
  c.eq(k.router.stored(K10M), bad10, '10m wrong shape: stored blob untouched');
  c.t(k.router.gets(K10M).length === 1, '10m wrong shape: the 10m key WAS read (so this is the shape check, not a skipped branch)');
  c.t(k.router.stored(K1M)?.samples?.length === 6 && k.router.stored(K1M)?.meta?.last10m === NOW_S - 600, '10m wrong shape: the 1m sample is kept and meta.last10m does not advance');
  /* wrong-shape chain blob */
  const badChain = { v: 1, hourly: 'nope', daily: [], seed: {} };
  const ch = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600 }), [KCHAIN]: badChain } });
  c.t(ch.json?.chain === 'failed' && ch.status === 500, `chain wrong shape → chain=failed, 500 (${show(ch.json)})`);
  c.eq(ch.router.sets(KCHAIN).length, 0, 'chain wrong shape: the chain key is NOT written');
  c.eq(ch.router.stored(KCHAIN), badChain, 'chain wrong shape: stored blob untouched');
  c.eq(ch.router.stored(K1M)?.meta?.lastChain, NOW_S - 3600, 'chain wrong shape: meta.lastChain does not advance');
  /* a missing meta is only a hint, not a shape error */
  const nometa = await runJob({ seed: { [K1M]: { v: 1, updatedAt: null, samples: mkRing(3, NOW_S - 60) } } });
  c.t(nometa.status === 200 && nometa.json?.pool === 'appended', `a blob without meta is accepted (${nometa.status} ${show(nometa.json)})`);
});

await runCase('J5 job · normal minute → 1 read, 1 write, no header call', async (c) => {
  const stored = mkRing(5, NOW_S - 60);
  const j = await runJob({ seed: { [K1M]: mk1m(stored) } });
  c.t(j.status === 200, `status 200 (got ${j.status})`);
  c.eq(j.json, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0, blocks: 'notdue', audit: 0, fees: 'notdue', attr: 'notdue' }, 'response body');
  c.eq(j.router.gets().map((x) => x.key), [K1M], 'exactly ONE store read: the 1m key');
  c.eq(j.router.sets().map((x) => x.key), [K1M], 'exactly ONE store write: the 1m key');
  c.eq(j.stubs.rpcCalls.length, 0, 'no rpc call at all (no header-range, no header-by-height)');
  c.eq([j.stubs.mempoolCalls, j.stubs.tipCalls], [1, 1], 'one mempool call and one tip call');
  c.eq(j.router.offKv.length, 0, 'no non-KV fetch');
  const w = j.router.stored(K1M);
  c.t(w && w.v === 1 && w.samples.length === 6 && eq(w.samples.slice(0, 5), stored) && eq(w.samples[5], EXPECT_ROW()), 'written blob: old 5 samples intact + the new one last');
  c.eq(w?.meta, { last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock: TIP_HEIGHT - 1, lastFees: TIP_HEIGHT - 1, lastAttr: null, firstBlock: null }, 'meta carried unchanged (lastBlock and lastFees included; lastAttr and firstBlock normalised to null, nothing learned on a minute that read no blocks blob)');
  c.eq(w?.snap, null, 'the written blob carries snap: null (this pool read has no block weight limit)');
  c.eq(w?.updatedAt, NOW_ISO, 'updatedAt is the run clock');
  c.t(j.router.gets()[0].auth === `Bearer ${KV_WRITE_TOKEN}` && j.router.sets()[0].auth === `Bearer ${KV_WRITE_TOKEN}`, 'the job authenticates with the write token');
  /* an empty store starts a new blob, still one read and one write */
  const e = await runJob({});
  c.t(e.status === 200 && e.json?.pool === 'appended', `empty store → pool=appended (${show(e.json)})`);
  c.eq(e.router.gets().map((x) => x.key), [K1M, KBLOCKS, KATTR, KFEES, K10M, KCHAIN], 'empty store (no meta hints): reads the 1m key, the blocks blob (no lastBlock hint: the first block is recorded), the attr blob (that block is judged once), the fees blob (that block is its first fee row), then the two blobs it is due for, nothing else');
  c.eq(e.router.stored(K1M)?.samples, [EXPECT_ROW()], 'empty store → a new blob holding exactly the one sample');
  c.eq(e.router.stored(K1M)?.v, 1, 'empty store → v: 1');
});

await runCase('J6 job · unavailable pool → no sample appended', async (c) => {
  const stored = mkRing(5, NOW_S - 60);
  const blob = mk1m(stored);
  const snapBefore = JSON.stringify(blob);
  const mk = (over) => ({ ...fixPool(), ...over });
  const variants = [
    ['pool_list unavailable', { mempool: mk({ pool_list: 'unavailable' }) }],
    ['fee_tiers null', { mempool: mk({ fee_tiers: null }) }],
    ['fee_histogram null', { mempool: mk({ fee_histogram: null }) }],
    ['a NaN in the histogram', { mempool: (() => { const m = fixPool(); m.fee_histogram[2].bytes = NaN; return m; })() }],
    ['mempool stub throws', { mempoolThrow: `connect ECONNREFUSED ${HOST_A}:18089` }],
    ['mempool stub returns null', { mempool: null }],
  ];
  for (const [name, o] of variants) {
    const j = await runJob({ stubs: mkStubs(o), seed: { [K1M]: clone(blob) } });
    c.t(j.status === 200 && j.json?.pool === 'unavailable', `${name} → pool=unavailable, still 200 (${j.status} ${show(j.json)})`);
    c.eq(JSON.stringify(j.router.stored(K1M)), JSON.stringify(JSON.parse(snapBefore)), `${name}: stored samples unchanged`);
    c.eq(j.router.sets().length, 0, `${name}: nothing written (no zero sample either)`);
    c.eq(j.stubs.mempoolCalls, 1, `${name}: the node WAS asked once (positive control)`);
  }
  /* the tip failing is not a pool failure: the sample is real, its height is null */
  const jt = await runJob({ stubs: mkStubs({ tipThrow: `refused ${HOST_B}` }), seed: { [K1M]: clone(blob) } });
  c.t(jt.json?.pool === 'appended', `tip throws, pool fine → still appended (${show(jt.json)})`);
  c.eq(jt.router.stored(K1M)?.samples?.[5], EXPECT_ROW(NOW_S, null), 'tip throws → the sample is recorded with height null (never 0, never carried forward)');
  const jn = await runJob({ stubs: mkStubs({ tip: null }), seed: { [K1M]: clone(blob) } });
  c.eq(jn.router.stored(K1M)?.samples?.[5]?.[1], null, 'tip null → height null');
  /* an empty pool the node listed is a real zero and IS recorded */
  const empty = fixPool();
  empty.fee_histogram = empty.fee_histogram.map((b) => ({ ...b, tx_count: 0, bytes: 0 }));
  const jz = await runJob({ stubs: mkStubs({ mempool: empty }), seed: { [K1M]: clone(blob) } });
  c.eq(jz.router.stored(K1M)?.samples?.[5], [NOW_S, TIP_HEIGHT, 0, 0, 0, 0, 0, 0, 0, 0, ...FIX_TIERS], 'an empty pool with pool_list ok → a real zero sample is recorded');
});

await runCase('J7 job · failed write → 500', async (c) => {
  /* 1m write fails */
  const a = await runJob({ routerOpts: { setFail: (k) => k === K1M }, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) } });
  c.t(a.status === 500 && a.json?.ok === false && a.json?.error === 'store write failed', `1m SET fails → 500 'store write failed' (${a.status} ${show(a.json)})`);
  c.eq(a.router.attempts(K1M).length, 1, '1m SET failure: the write WAS attempted (positive control)');
  c.eq(a.router.stored(K1M)?.samples?.length, 5, '1m SET failure: the stored ring is untouched');
  /* chain write fails */
  const prev = prevRow(30, 4000);
  const seedChain = {
    [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 4000 }),
    [KCHAIN]: mkChain({ hourly: [prev] }),
  };
  const snapChain = JSON.stringify(seedChain[KCHAIN]);
  const b = await runJob({ routerOpts: { setFail: (k) => k === KCHAIN }, seed: seedChain });
  c.t(b.status === 500 && b.json?.error === 'store write failed' && b.json?.chain === 'failed', `chain SET fails → 500, chain=failed (${b.status} ${show(b.json)})`);
  c.eq(b.json?.seed, 0, 'chain SET failure: seed reported 0 (nothing was kept)');
  c.eq(b.router.attempts(KCHAIN).length, 1, 'chain SET failure: the chain write WAS attempted');
  c.eq(JSON.stringify(b.router.stored(KCHAIN)), snapChain, 'chain SET failure: the stored chain blob is untouched');
  c.eq(b.router.stored(K1M)?.meta?.lastChain, NOW_S - 4000, 'chain SET failure: meta.lastChain did NOT advance');
  c.t(b.router.stored(K1M)?.samples?.length === 6, 'chain SET failure: the pool sample is still recorded');
  c.eq(b.router.attempts().map((w) => w.key), [KCHAIN, K1M], 'chain write attempted before the 1m write');
  /* 10m write fails */
  const d = await runJob({
    routerOpts: { setFail: (k) => k === K10M },
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 600, lastChain: NOW_S - 60 }) },
  });
  c.t(d.status === 500 && d.json?.error === 'store write failed' && d.json?.coarse === 'failed', `10m SET fails → 500, coarse=failed (${show(d.json)})`);
  c.eq(d.router.stored(K1M)?.meta?.last10m, NOW_S - 600, '10m SET failure: meta.last10m did NOT advance');
});

await runCase('J8 job · log line shape', async (c) => {
  const RX = /^\[record\] pool=(appended|recent|unavailable) coarse=(appended|notdue|failed) chain=(appended|notdue|skipped|failed) seed=\d+ ms=\d+ blocks=(\d+|notdue|skipped|failed) audit=\d+ fees=(\d+|notdue|skipped|failed) attr=(\d+|notdue|skipped|failed)$/;
  const scenarios = [
    ['normal minute', {}],
    ['pool recent', { seed: { [K1M]: mk1m(mkRing(5, NOW_S - 10)) } }],
    ['pool unavailable', { stubs: mkStubs({ mempool: { ...fixPool(), pool_list: 'unavailable' } }) }],
    ['coarse appended', { seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 600, lastChain: NOW_S - 60 }) } }],
    ['chain appended with seed', { seed: { [K1M]: FRESH_1M() } }],
    ['coarse failed', { routerOpts: { getFail: (k) => k === K10M }, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 600, lastChain: NOW_S - 60 }) } }],
    ['chain skipped (budget)', { clock: jumpClock(41_000), seed: { [K1M]: FRESH_1M() } }],
  ];
  const seen = new Set();
  for (const [name, o] of scenarios) {
    const j = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) }, ...o });
    const lines = recordLines(j.logs);
    c.eq(lines.length, 1, `${name}: exactly one [record] line (got ${lines.length})`);
    c.t(lines.length === 1 && RX.test(lines[0]), `${name}: matches the shape — ${show(lines[0])}`);
    c.eq(j.logs.length + j.warns.length + j.errors.length, 1, `${name}: the run printed nothing else (log ${j.logs.length}, warn ${j.warns.length}, error ${j.errors.length})`);
    if (lines[0]) seen.add(lines[0].replace(/ ms=\d+/, '').replace(/^\[record\] /, ''));
  }
  c.t(seen.size >= 5, `the scenarios produced ${seen.size} distinct status combinations (want >= 5: the regex is exercised, not one lucky shape)`);
  /* the numbers in the line are the run's own */
  const j = await runJob({ seed: { [K1M]: FRESH_1M() } });
  c.t(/seed=8 /.test(recordLines(j.logs)[0] || ''), 'seed=<n> counts the seed points added (8 on a fresh chain)');
  const k = await runJob({ clock: jumpClock(1234), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) } });
  c.t(/ ms=1234 blocks=/.test(recordLines(k.logs)[0] || ''), `ms=<n> is clock() - startMs (want ms=1234, got ${show(recordLines(k.logs)[0])})`);
});

await runCase('J9 job · no hostname or txid in log or response', async (c) => {
  const needles = [HEX_A, HEX_B, HEX_C, HOST_A, HOST_B, 'kv.stub.upstash.local', KV_URL, KV_WRITE_TOKEN, KV_READ_TOKEN, CRON_SECRET_VAL, 'ECONNREFUSED'];
  const leaks = (j) => {
    const hay = [j.body, ...j.logs, ...j.warns, ...j.errors].join('\n');
    return needles.filter((n) => hay.includes(n));
  };
  /* detector control: it must flag a planted needle */
  c.eq(leaks({ body: `x ${HEX_A} y`, logs: [], warns: [], errors: [] }), [HEX_A], 'detector control: a planted txid IS flagged');
  c.eq(leaks({ body: '', logs: [`see ${HOST_B}:18081`], warns: [], errors: [] }), [HOST_B], 'detector control: a planted hostname in a log IS flagged');
  const throwingClock = () => { let n = 0; return () => { if (n++ >= 1) throw new Error(`clock exploded at ${HOST_A} ${HEX_B}`); return 1_000_000; }; };
  const scenarios = [
    ['normal minute (fixture carries txids and hostnames)', {}],
    ['chain + seed run', { seed: { [K1M]: FRESH_1M() } }],
    ['mempool throws with a hostname in its message', { stubs: mkStubs({ mempoolThrow: `connect ECONNREFUSED ${HOST_A}:18089 ${HEX_A}` }) }],
    ['rpc throws with a hostname in its message', { stubs: mkStubs({ rpc: () => { throw new Error(`ECONNREFUSED ${HOST_B}`); } }), seed: { [K1M]: FRESH_1M() } }],
    ['store read error', { routerOpts: { getFail: true } }],
    ['store write error', { routerOpts: { setFail: () => true } }],
    ['401 wrong secret', { headers: { authorization: `Bearer ${CRON_SECRET_VAL}-nope` } }],
    ['unexpected throw inside the job', { clock: throwingClock() }],
  ];
  for (const [name, o] of scenarios) {
    const j = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) }, ...o });
    const l = leaks(j);
    c.t(l.length === 0, `${name}: leaks ${show(l)} (status ${j.status}, body ${show(j.body)})`);
    c.t(j.body.length > 0 && j.json !== null, `${name}: a JSON body was actually produced (the check saw something)`);
  }
  /* the fixture really does contain what the check looks for */
  const fx = JSON.stringify(fixPool());
  c.t(fx.includes(HEX_A) && fx.includes(HOST_A) && fx.includes(HOST_B), 'precondition: the mempool fixture contains the txids and hostnames');
});

await runCase('J10 job · chain start budget (40 s) → chain=skipped, nothing read for it', async (c) => {
  const due = { last10m: NOW_S - 60, lastChain: NOW_S - 3600 };
  const j = await runJob({ clock: jumpClock(40_000), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), due), [KCHAIN]: mkChain({ hourly: [prevRow(30)] }) } });
  c.t(j.status === 200 && j.json?.chain === 'skipped', `elapsed 40_000 ms → chain=skipped, still 200 (${j.status} ${show(j.json)})`);
  c.eq(j.router.gets(KCHAIN).length + j.router.sets(KCHAIN).length + j.stubs.rpcCalls.length, 0, 'skipped: the chain key is not touched, no rpc call');
  c.eq(j.router.stored(K1M)?.meta?.lastChain, NOW_S - 3600, 'skipped: meta.lastChain unchanged (due again next minute)');
  const k = await runJob({ clock: jumpClock(39_999), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), due), [KCHAIN]: mkChain({ hourly: [prevRow(30)] }) } });
  c.t(k.json?.chain === 'appended', `elapsed 39_999 ms → the chain part runs (${show(k.json)})`);
});

await runCase('J11 job · tip unavailable at chain time → chain=skipped, nothing read or written for it', async (c) => {
  const due = { last10m: NOW_S - 60, lastChain: NOW_S - 3600 };
  for (const [name, o] of [['tip null', { tip: null }], ['tip throws', { tipThrow: `down ${HOST_A}` }], ['tip without difficulty', { tip: fixTip({ difficulty: undefined }) }], ['tip height 0', { tip: fixTip({ height: 0 }) }]]) {
    /* pool 'recent' so the chain part fetches the tip itself */
    const j = await runJob({ stubs: mkStubs(o), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 10), due), [KCHAIN]: mkChain({ hourly: [prevRow(30)] }) } });
    c.t(j.status === 200 && j.json?.pool === 'recent' && j.json?.chain === 'skipped', `${name} → chain=skipped (${show(j.json)})`);
    c.t(j.router.gets(KCHAIN).length === 0 && j.router.sets().length === 0 && j.stubs.rpcCalls.length === 0, `${name}: chain key not read, nothing written, no rpc`);
    c.eq(j.stubs.tipCalls, 1, `${name}: the tip was asked for once (positive control)`);
  }
});

await runCase('J12 job · unexpected throw → 500 { ok:false, error:"record failed" } and nothing else', async (c) => {
  let n = 0;
  const clock = () => {
    if (n++ >= 1) throw new Error(`kaboom at ${HOST_A} ${HEX_A}`);
    return 1_000_000;
  };
  const j = await runJob({ clock, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) } });
  c.t(j.thrown === null, `the handler does not reject (${j.thrown && String(j.thrown)})`);
  c.t(j.status === 500 && eq(j.json, { ok: false, error: 'record failed' }), `500 { ok:false, error:'record failed' } exactly (${j.status} ${show(j.json)})`);
  c.t(!j.body.includes('kaboom') && !j.body.includes(HOST_A) && !/stack|at /.test(j.body), 'no message or stack in the body');
  c.t(![...j.logs, ...j.warns, ...j.errors].join('\n').includes(HEX_A), 'no txid in any console line');
});


/* ═════════════════════════════════════════════════════════════════════════
   K · the job's block part (XMRIRISH-20261221-22)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('K · the block record, through the job');

const NEWEST = TIP_HEIGHT - 1; // the newest existing block while the default tip reports TIP_HEIGHT
const TODAY = '2026-12-21'; // the UTC date of NOW_S
const tail6 = (a = null) => (a === null ? [null, null, null, null, null, null] : a);

/* The row the job must write for `get_block(h)` as the stub answers it by default. */
const expRow = (h, { txs = 0, payouts = 2, tail = null, seen = NOW_S } = {}) =>
  [h, gbTime(h), seen, gbWeight(h), txs, gbReward(h), diffFor(h), payouts, ...tail6(tail)];
/* A row already in the store from an earlier run (an unaudited one by default). */
const storedRow = (h, seen = NOW_S - 120 * (NEWEST - h + 1)) => expRow(h, { seen });
const mkBlocks = (rows, day = null) => ({ v: 1, updatedAt: '2026-12-21T12:29:00.000Z', rows, day });
const mkDays = (rows) => ({ v: 1, updatedAt: '2026-12-21T00:05:00.000Z', rows });
const dueMeta = (lastBlock) => ({ last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock });
/* The first-row-only day a lone block makes (from the facts, written out by hand). */
const dayOfOne = (h, { date = TODAY, seen = NOW_S, txs = 0, tail = null } = {}) =>
  [date, 1, txs, gbWeight(h), gbReward(h), gbTime(h), gbTime(h), seen, seen, tail === null ? 0 : 1,
    tail === null ? null : tail[0], tail === null ? null : tail[1], tail === null ? null : tail[2], tail === null ? null : tail[3], tail === null ? null : tail[4]];

/* A stored state in which the newest recorded block is `last`: the blocks blob
   (one row per height in `rows`), its day, the 1-minute blob and its hint. */
function blockSeed({ last = NEWEST - 1, rows = null, day = null, hint = undefined, snap = null, ring = mkRing(5, NOW_S - 60), extra = {}, fees = undefined, first = undefined, attr = undefined } = {}) {
  const r = rows ?? (last === null ? [] : [storedRow(last)]);
  /* `fees` moves meta.lastFees off its default (the block hint): a case about the block
     part passes the tip's height so the fees part has nothing to ask the node for. */
  const meta = dueMeta(hint === undefined ? last : hint);
  if (fees !== undefined) meta.lastFees = fees;
  /* `first` (XMRIRISH-20261221-25) is meta.firstBlock: the block record's oldest row, the floor of the fees part's
     catch-up. A run whose block part reads the blocks blob learns it itself; a run whose block part is `notdue`
     (no blocks read) can only use this hint, so a case about the fees part on such a minute passes it. `attr` is meta.lastAttr. */
  if (first !== undefined) meta.firstBlock = first;
  if (attr !== undefined) meta.lastAttr = attr;
  return {
    [K1M]: mk1m(ring, meta, { snap }),
    ...(last === null && rows === null ? {} : { [KBLOCKS]: mkBlocks(r, day) }),
    ...extra,
  };
}
const keysOf = (calls) => calls.map((x) => x.key);

await runCase('K1 job · the first run records only the newest block', async (c) => {
  const j = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(null)) } });
  c.t(j.status === 200 && j.json?.ok === true, `200 ok (${j.status} ${show(j.json)})`);
  c.eq(j.json, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0, blocks: 1, audit: 0, fees: 1, attr: 'skipped' }, 'response: one block recorded, none audited, one fee row, attr=skipped (the default fixture\'s miner transaction carries no extra field: unreadable, no row)');
  c.eq(j.stubs.blockCalls().map((x) => x.params), [{ height: NEWEST }], `exactly ONE get_block, for the newest existing block (get_info.height - 1 = ${NEWEST}, not ${TIP_HEIGHT})`);
  c.eq(j.stubs.rpcCalls.length, 1, 'and no other node call');
  const b = j.router.stored(KBLOCKS);
  c.eq(b?.rows, [expRow(NEWEST)], 'the blocks blob holds exactly that block\'s row (every field from the header, seen = the run clock)');
  c.eq(b?.day, dayOfOne(NEWEST), 'its day is a day of one block, dated by the UTC date of seen');
  c.eq([b?.v, b?.updatedAt], [1, NOW_ISO], 'v 1, updatedAt the run clock');
  c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST, 'the 1-minute blob\'s meta.lastBlock is that height');
  c.eq(keysOf(j.router.gets()), [K1M, KBLOCKS, KATTR, KFEES], 'reads: the 1-minute blob, then the blocks blob, then the attr blob, then the fees blob (nothing else)');
  c.eq(keysOf(j.router.sets()), [KBLOCKS, KFEES, K1M], 'writes: the blocks blob, then the fees blob, BEFORE the 1-minute blob (the attr blob is read and, with no readable miner transaction, not written)');
  c.eq(j.router.attempts(KDAYS).length + j.router.gets(KDAYS).length, 0, 'the days blob is neither read nor written (no day finished)');
  /* the very next minute records nothing */
  const j2 = await runJob({ nowMs: NOW_MS + 60_000, seed: Object.fromEntries([K1M, KBLOCKS].map((k) => [k, j.router.stored(k)])) });
  c.t(j2.json?.blocks === 'notdue' && j2.stubs.blockCalls().length === 0, `control: the next minute, same tip → blocks=notdue, no get_block (${show(j2.json)})`);
  /* a different tip moves the height recorded */
  const j3 = await runJob({ stubs: mkStubs({ tip: fixTip({ height: TIP_HEIGHT + 40 }), readExtra: undefined }), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(null)) } });
  c.eq(j3.stubs.blockCalls().map((x) => x.params.height), [TIP_HEIGHT + 39], 'a tip of 3,300,040 records block 3,300,039');
});

await runCase('K2 job · four new blocks → the oldest three, and the fourth on the next run', async (c) => {
  const j = await runJob({ seed: blockSeed({ last: NEWEST - 4 }) });
  c.eq(j.stubs.blockCalls().map((x) => x.params.height), [NEWEST - 3, NEWEST - 2, NEWEST - 1], 'four are new: the block part fetches the OLDEST three; the fees part (OLDEST first from its cursor NEWEST-4) reuses two of those answers and asks for nothing');
  const b = j.router.stored(KBLOCKS);
  c.eq(b?.rows.map((r) => r[0]), [NEWEST - 4, NEWEST - 3, NEWEST - 2, NEWEST - 1], 'stored: the old row, then the three, ascending, with no height left out');
  c.eq(b?.rows.slice(1), [NEWEST - 3, NEWEST - 2, NEWEST - 1].map((h) => expRow(h)), 'the three rows are exactly what get_block gave');
  c.eq(j.json?.blocks, 3, 'blocks=3');
  c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST - 1, 'meta.lastBlock is the newest recorded height, not the tip');
  c.eq(b?.day?.[1], 3, 'the day counts three blocks');
  const j2 = await runJob({ nowMs: NOW_MS + 60_000, seed: Object.fromEntries([K1M, KBLOCKS, KFEES].map((k) => [k, j.router.stored(k)])) });
  c.eq([j2.json?.blocks, j2.router.stored(KBLOCKS)?.rows.map((r) => r[0]), j2.router.stored(K1M)?.meta?.lastBlock], [1, range(NEWEST - 4, NEWEST), NEWEST], 'the next minute, same tip: the fourth gets its row, and the record has no hole');
  /* BLOCKS_PER_RUN is a ceiling, not a target */
  for (const [gap, want] of [[3, [NEWEST - 2, NEWEST - 1, NEWEST]], [2, [NEWEST - 1, NEWEST]], [1, [NEWEST]], [9, [NEWEST - 8, NEWEST - 7, NEWEST - 6]]]) {
    const g = await runJob({ seed: blockSeed({ last: NEWEST - gap }) });
    c.eq(g.stubs.blockCalls().map((x) => x.params.height), want, `${gap} new block(s) → fetch ${show(want)} (of a gap of 9 the oldest three; the fees part's two are among them)`);
  }
  /* the blob is authoritative, meta only a hint */
  const stale = await runJob({ seed: blockSeed({ last: NEWEST - 1, hint: NEWEST - 9, fees: NEWEST }) });
  c.eq(stale.stubs.blockCalls().map((x) => x.params.height), [NEWEST], 'meta.lastBlock behind the blob\'s newest row: the blob wins, only the one new block is fetched');
  const ahead = await runJob({ seed: blockSeed({ last: NEWEST - 3, hint: NEWEST }) });
  c.t(ahead.json?.blocks === 'notdue' && ahead.stubs.blockCalls().length === 0, 'meta.lastBlock AT the tip: nothing is read at all, even though the blob is behind (the hint decides "not due")');
  /* a stored newest row that is not a usable row: meta is the fallback */
  const junk = [storedRow(NEWEST - 5), [NEWEST - 3, 'x']];
  const fb = await runJob({ seed: blockSeed({ rows: junk, hint: NEWEST - 3 }) });
  c.eq(fb.stubs.blockCalls().map((x) => x.params.height), [NEWEST - 2, NEWEST - 1, NEWEST], 'an unusable newest stored row: meta.lastBlock is the fallback');
  c.eq(fb.router.stored(KBLOCKS)?.rows.slice(0, 2), junk, 'and the stored rows, the unusable one included, are never dropped or repaired');
  /* an unusable newest row AHEAD of the hint: the rows at or below its height are not appended and are not counted */
  const junk2 = [storedRow(NEWEST - 5), [NEWEST - 1, 'x']];
  const ahead2 = await runJob({ seed: blockSeed({ rows: junk2, hint: NEWEST - 4 }) });
  c.eq(ahead2.stubs.blockCalls().map((x) => x.params.height), [NEWEST, NEWEST - 3, NEWEST - 2], 'only the one height that can still be appended is fetched (nothing goes in at or below the stored newest, so asking for it would hold the record there for good), then the fees part\'s two oldest after its cursor NEWEST-4');
  c.eq(ahead2.router.stored(KBLOCKS)?.rows.map((r) => r[0]), [NEWEST - 5, NEWEST - 1, NEWEST], 'only the height above the stored newest is appended');
  c.eq([ahead2.json?.blocks, ahead2.router.stored(KBLOCKS)?.day?.[1], ahead2.router.stored(K1M)?.meta?.lastBlock], [1, 1, NEWEST], 'blocks=1, the day counts one block, lastBlock is the newest height written');
  /* the ring is capped at 720 rows and drops from the FRONT */
  const full = Array.from({ length: core.BLOCKS_MAX }, (_, i) => storedRow(NEWEST - 3 - (core.BLOCKS_MAX - 1) + i));
  const cap = await runJob({ seed: blockSeed({ last: NEWEST - 3, rows: full }) });
  const capRows = cap.router.stored(KBLOCKS)?.rows ?? [];
  c.eq([capRows.length, capRows[0]?.[0], capRows[capRows.length - 1]?.[0]], [720, NEWEST - 719, NEWEST], '720 stored + 3 new → 720 rows, the three oldest dropped from the front');
});

await runCase('K3 job · only the block whose height equals the snapshot\'s gets an audit', async (c) => {
  const OLD_T = NOW_S - 60;
  const snap = mkSnap({ t: OLD_T, height: NEWEST - 1, b1: [1, 2, 3].map(PFX), rest: [4].map(PFX) });
  const hook = (m, p) => (m === 'get_block' && p.height === NEWEST - 1 ? gbResult(p.height, { hashes: ids(1, 4, 9) }) : undefined);
  const j = await runJob({ stubs: mkStubs({ rpc: hook }), seed: blockSeed({ last: NEWEST - 3, snap }) });
  const rows = j.router.stored(KBLOCKS)?.rows ?? [];
  c.eq(rows.map((r) => r[0]), [NEWEST - 3, NEWEST - 2, NEWEST - 1, NEWEST], 'three new blocks recorded');
  c.eq(rows[1], expRow(NEWEST - 2), `height ${NEWEST - 2}: before the snapshot's block → six nulls`);
  c.eq(rows[2], expRow(NEWEST - 1, { txs: 3, tail: [3, 1, 2, 1, 1, 60] }), `height ${NEWEST - 1} (= snapshot height): audited — projected 3, matched 1 (tx 1), left_out 2, pulled 1 (tx 4), unseen 1 (tx 9), age 60`);
  c.eq(rows[3], expRow(NEWEST), `height ${NEWEST}: after the snapshot's block → six nulls`);
  c.eq(j.json?.blocks, 3, 'blocks=3');
  c.eq(j.json?.audit, 1, 'audit=1 (the rows written with an audit)');
  const day = j.router.stored(KBLOCKS)?.day;
  c.eq([day?.[1], day?.[9], day?.[10], day?.[11], day?.[12], day?.[13], day?.[14]], [3, 1, 3, 1, 2, 1, 1], 'the day sums only the audited block: audited 1, projected 3, matched 1, left_out 2, pulled 1, unseen 1');
  /* a snapshot older than 150 s audits nothing; at exactly 150 it does */
  const one = (t, over = {}) => runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: ids(1, 2) }) : undefined) }), seed: blockSeed({ last: NEWEST - 1, snap: mkSnap({ t, height: NEWEST, b1: [1, 2, 3].map(PFX), ...over }) }) });
  const fresh = await one(NOW_S - 150);
  c.eq([fresh.json?.blocks, fresh.json?.audit], [1, 1], 'control: a snapshot exactly 150 s old IS audited against (audit=1)');
  c.eq(fresh.router.stored(KBLOCKS)?.rows[1].slice(8), [3, 2, 1, 0, 0, 150], 'control: the audit is projected 3, matched 2, left_out 1, age 150');
  const stale = await one(NOW_S - 151);
  c.eq([stale.json?.blocks, stale.json?.audit, stale.router.stored(KBLOCKS)?.rows[1].slice(8)], [1, 0, tail6()], 'a snapshot 151 s old → the row is written, audit=0, six nulls');
  /* the snapshot of the NEXT block audits no block yet */
  const next = await one(OLD_T, { height: TIP_HEIGHT });
  c.eq([next.json?.audit, next.router.stored(KBLOCKS)?.rows[1].slice(8)], [0, tail6()], `a snapshot of height ${TIP_HEIGHT} (the NEXT block) audits none of what was recorded: six nulls, audit=0`);
  /* a tx list that is not the block's whole list cannot be audited */
  const lying = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: ids(1, 2), numTxes: 5 }) : undefined) }), seed: blockSeed({ last: NEWEST - 1, snap: mkSnap({ t: OLD_T, height: NEWEST, b1: [1, 2, 3].map(PFX) }) }) });
  c.eq([lying.json?.blocks, lying.json?.audit, lying.router.stored(KBLOCKS)?.rows[1].slice(7)], [1, 0, [2, null, null, null, null, null, null]], 'tx_hashes length != num_txes → the row is written (payouts kept), audit null');
  const noList = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { numTxes: 4 }) : undefined) }), seed: blockSeed({ last: NEWEST - 1, snap: mkSnap({ t: OLD_T, height: NEWEST, b1: [1] .map(PFX) }) }) });
  c.eq([noList.json?.blocks, noList.json?.audit], [1, 0], 'num_txes 4 and no tx_hashes → no audit');
  const badId = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: [TXID(1), 'not-a-txid'] }) : undefined) }), seed: blockSeed({ last: NEWEST - 1, snap: mkSnap({ t: OLD_T, height: NEWEST, b1: [PFX(1)] }) }) });
  c.eq([badId.json?.blocks, badId.json?.audit], [1, 0], 'one unreadable mined id → no audit');
  /* an EMPTY block against a fresh snapshot is audited, with zeros */
  const empty = await runJob({ seed: blockSeed({ last: NEWEST - 1, snap: mkSnap({ t: OLD_T, height: NEWEST, b1: [1, 2].map(PFX) }) }) });
  c.eq([empty.json?.audit, empty.router.stored(KBLOCKS)?.rows[1].slice(8)], [1, [2, 0, 2, 0, 0, 60]], 'a block with no transactions: audit=1, matched 0, left_out = projected');
});

await runCase('K4 job · a failed get_block stops the part with lastBlock at the last written height', async (c) => {
  const seed = () => blockSeed({ last: NEWEST - 4, fees: NEWEST });
  const ctl = await runJob({ seed: seed() });
  c.eq(ctl.stubs.blockCalls().length, 3, 'control: with no failure all three heights are fetched');
  const fails = [
    ['null answer', () => null],
    ['a thrown error (with a hostname in it)', () => { throw new Error(`ECONNREFUSED ${HOST_A}`); }],
    ['a header for another height', (p) => gbResult(p.height + 1)],
    ['no header at all', () => ({ status: 'OK', json: '{}' })],
    ['a header with no block_weight but a block_size', (p) => {
      const g = gbResult(p.height);
      delete g.block_header.block_weight;
      g.block_header.block_size = 31_000;
      return g;
    }],
    ['a fractional reward', (p) => gbResult(p.height, { reward: 1.5 })],
  ];
  for (const [name, bad] of fails) {
    const j = await runJob({ stubs: mkStubs({ rpc: (m, p, n) => (m === 'get_block' && n === 2 ? bad(p) : undefined) }), seed: seed() });
    c.eq(j.stubs.blockCalls().map((x) => x.params.height), [NEWEST - 3, NEWEST - 2], `${name} on the 2nd: the 3rd height is NEVER asked for`);
    const b = j.router.stored(KBLOCKS);
    c.eq(b?.rows.map((r) => r[0]), [NEWEST - 4, NEWEST - 3], `${name}: only the first new block is written`);
    c.eq([j.status, j.json?.blocks], [200, 1], `${name}: still 200, blocks=1`);
    c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST - 3, `${name}: meta.lastBlock is the last WRITTEN height, not the tip`);
    c.t(!j.body.includes(HOST_A) && !recordLines(j.logs).join('\n').includes(HOST_A), `${name}: no hostname in body or log`);
  }
  /* the first height failing: nothing is written for the part, and the run is not a failure */
  const first = await runJob({ stubs: mkStubs({ rpc: (m, p, n) => (m === 'get_block' && n === 1 ? null : undefined) }), seed: seed() });
  c.eq(first.stubs.blockCalls().length, 1, 'the 1st height failing: no second call');
  c.eq([first.status, first.json?.blocks, first.json?.audit], [200, 'skipped', 0], 'blocks=skipped, audit=0, still 200');
  c.eq(first.router.attempts(KBLOCKS).length, 0, 'nothing is written to the blocks blob');
  c.eq(first.router.stored(K1M)?.meta?.lastBlock, NEWEST - 4, 'meta.lastBlock is unchanged (due again next minute)');
  c.eq(first.router.stored(K1M)?.samples?.length, 6, 'the pool minute is still written');
  /* a block whose json cannot be read is NOT a failure: payouts is null and the row stands */
  const nojson = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { json: '{broken' }) : undefined) }), seed: seed() });
  c.t(nojson.json?.blocks === 3 && nojson.router.stored(KBLOCKS)?.rows.slice(1).every((r) => r[7] === null), 'unparseable json → payouts null on all three rows, all three written');
  /* the run's deadline is checked between get_block calls: once it has passed, no further height is asked for */
  let fetched = 0;
  const dl = await runJob({
    clock: () => 1_000_000 + (fetched > 0 ? 44_000 : 0),
    stubs: mkStubs({ rpc: (m) => { if (m === 'get_block') fetched++; return undefined; } }),
    seed: seed(),
  });
  c.eq(dl.stubs.blockCalls().map((x) => x.params.height), [NEWEST - 3], 'deadline passed after the 1st call: the 2nd and 3rd heights are never asked for');
  c.eq([dl.status, dl.json?.blocks, dl.router.stored(KBLOCKS)?.rows.map((r) => r[0])], [200, 1, [NEWEST - 4, NEWEST - 3]], 'the block fetched is written, still 200');
  /* the failed run is retried and catches up from the last written row */
  const again = await runJob({ nowMs: NOW_MS + 60_000, seed: Object.fromEntries([K1M, KBLOCKS].map((k) => [k, first.router.stored(k)]).filter(([, v]) => v)) });
  c.eq(again.stubs.blockCalls().map((x) => x.params.height), [NEWEST - 3, NEWEST - 2, NEWEST - 1], 'control: the retry asks for the same three again');
});

await runCase('K5 job · a production-shaped 1-minute blob with no snap and no lastBlock runs cleanly', async (c) => {
  /* exactly what the recorder wrote before this change: no `snap`, no `meta.lastBlock` */
  const prod = () => ({ v: 1, updatedAt: '2026-12-21T12:29:00.000Z', samples: mkRing(5, NOW_S - 60), meta: { last10m: NOW_S - 60, lastChain: NOW_S - 60 } });
  c.t(!('snap' in prod()) && !('lastBlock' in prod().meta), 'precondition: the fixture has neither field');
  const j = await runJob({ seed: { [K1M]: prod() } });
  c.t(j.status === 200 && j.json?.ok === true && j.thrown === null, `200 ok, nothing thrown (${j.status} ${show(j.json)})`);
  c.eq([j.json?.pool, j.json?.blocks, j.json?.audit], ['appended', 1, 0], 'the pool minute is appended and the newest block recorded unaudited (no snapshot yet)');
  const w = j.router.stored(K1M);
  c.eq(w?.samples?.length, 6, 'the 5 stored samples plus the new one');
  c.eq(w?.meta, { last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock: NEWEST, lastFees: NEWEST, lastAttr: null, firstBlock: NEWEST }, 'meta gains lastBlock and lastFees and firstBlock (the oldest row the block part just wrote), lastAttr stays null (no row was judged), the rest carried');
  c.t('snap' in (w || {}) && w.snap === null, 'the written blob carries snap: null (this pool read has no queue)');
  c.eq(j.router.stored(KBLOCKS)?.rows, [expRow(NEWEST)], 'the first block row has no audit');
  /* no meta at all, and meta null */
  for (const [name, mutate] of [['no meta key', (b) => { delete b.meta; }], ['meta null', (b) => { b.meta = null; }], ['meta an array', (b) => { b.meta = [1, 2]; }]]) {
    const b = prod();
    mutate(b);
    const m = await runJob({ seed: { [K1M]: b } });
    c.t(m.status === 200 && m.json?.pool === 'appended' && m.json?.blocks === 1, `${name}: runs cleanly (${show(m.json)})`);
  }
  /* a malformed stored snap is treated as none, never an error */
  for (const [name, snap] of [
    ['a string', 'garbage'], ['an empty object', {}], ['height 0', { t: NOW_S - 60, height: 0, b1: [], rest: [], partial: false }],
    ['a b1 entry that is not a prefix', { t: NOW_S - 60, height: NEWEST, b1: ['xyz'], rest: [], partial: false }], ['partial missing', { t: NOW_S - 60, height: NEWEST, b1: [], rest: [] }],
  ]) {
    const b = prod();
    b.snap = snap;
    const m = await runJob({ seed: { [K1M]: b, [KBLOCKS]: mkBlocks([storedRow(NEWEST - 1)]) } });
    c.t(m.status === 200 && m.json?.blocks === 1 && m.json?.audit === 0, `snap ${name}: no error, the block is written unaudited (${show(m.json)})`);
    c.eq(m.router.stored(KBLOCKS)?.rows[1]?.slice(8), tail6(), `snap ${name}: six nulls`);
  }
  /* a snap that is null is the same */
  const n = prod();
  n.snap = null;
  const nn = await runJob({ seed: { [K1M]: n } });
  c.t(nn.status === 200 && nn.json?.blocks === 1, 'snap: null is accepted');
  /* control: a VALID stored snap of this block IS used */
  const v = prod();
  v.snap = mkSnap({ t: NOW_S - 60, height: NEWEST, b1: [PFX(1)] });
  const vv = await runJob({ seed: { [K1M]: v, [KBLOCKS]: mkBlocks([storedRow(NEWEST - 1)]) } });
  c.eq(vv.json?.audit, 1, 'control: the same blob with a valid snapshot of the block → audit=1');
  /* a recent pool minute with the chain part due rewrites the 1-minute blob: a valid snapshot is CARRIED, a malformed one is dropped */
  const dueChain = { last10m: NOW_S - 10, lastChain: NOW_S - 3600 };
  const carry = async (snap) => runJob({
    stubs: mkStubs({}),
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 10), dueChain, { snap }), [KCHAIN]: mkChain({ hourly: [prevRow(30)] }) },
  });
  const goodSnap = mkSnap({ t: NOW_S - 10, height: TIP_HEIGHT, b1: [PFX(1)], rest: [PFX(2)] });
  const kept = await carry(goodSnap);
  c.t(kept.json?.pool === 'recent' && kept.json?.chain === 'appended', `control: the minute is a recent pool minute with the chain written (${show(kept.json)})`);
  c.eq(kept.router.stored(K1M)?.snap, goodSnap, 'a valid stored snapshot is carried unchanged into the rewritten blob');
  const dropped = await carry({ t: NOW_S - 10, height: TIP_HEIGHT, b1: ['xyz'], rest: [], partial: false });
  c.eq([dropped.json?.chain, dropped.router.stored(K1M)?.snap], ['appended', null], 'a malformed stored snapshot is not carried: the rewritten blob has snap null');
  /* a stored meta.lastBlock that is not a non-negative integer is no hint at all */
  for (const bad of ['x', -1, 1.5, NEWEST + 0.5]) {
    const b = prod();
    b.meta = { last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock: bad };
    const m = await runJob({ seed: { [K1M]: b } });
    c.eq([m.json?.blocks, m.stubs.blockCalls().map((x) => x.params.height)], [1, [NEWEST]], `meta.lastBlock ${show(bad)} is ignored: only the newest block is recorded`);
  }
});

await runCase('K6 job · a wrong-shape blocks blob → failed, 500, never overwritten, pool minute written', async (c) => {
  const bads = [
    ['v: 2', { v: 2, updatedAt: null, rows: [], day: null }],
    ['rows not an array', { v: 1, updatedAt: null, rows: {}, day: null }],
    ['rows missing', { v: 1, updatedAt: null, day: null }],
    ['a malformed day', { v: 1, updatedAt: null, rows: [], day: [1, 2, 3] }],
    ['an array', [1, 2, 3]],
    ['a string', 'x'],
  ];
  for (const [name, blob] of bads) {
    const j = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(NEWEST - 3)), [KBLOCKS]: blob } });
    c.eq([j.status, j.json?.ok, j.json?.error, j.json?.blocks], [500, false, 'store read failed', 'failed'], `${name}: 500, error "store read failed", blocks=failed`);
    c.eq(j.router.attempts(KBLOCKS).length, 0, `${name}: the blocks key is never written`);
    c.eq(j.router.stored(KBLOCKS), blob, `${name}: the stored blob is untouched`);
    c.eq(j.router.gets(KBLOCKS).length, 1, `${name}: the key WAS read (positive control: this is the shape check, not a skipped branch)`);
    c.eq(j.stubs.blockCalls().length, 0, `${name}: no get_block (nothing to attach a row to)`);
    c.eq(j.router.stored(K1M)?.samples?.length, 6, `${name}: the pool minute is still written`);
    c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST - 3, `${name}: meta.lastBlock does not advance`);
    c.eq(j.json?.audit, 0, `${name}: audit=0`);
  }
  /* an unreadable key is the same */
  const e = await runJob({ routerOpts: { getFail: (k) => k === KBLOCKS }, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(NEWEST - 3)) } });
  c.eq([e.status, e.json?.error, e.json?.blocks], [500, 'store read failed', 'failed'], 'a KV read error on the blocks key → failed, 500');
  c.eq([e.router.attempts(KBLOCKS).length, e.router.stored(K1M)?.samples?.length], [0, 6], 'and nothing is written to it, while the pool minute is');
  /* control: the same seed with a good blob is recorded */
  const ok = await runJob({ seed: blockSeed({ last: NEWEST - 3 }) });
  c.eq([ok.status, ok.json?.blocks], [200, 3], 'control: a well-formed blob at the same position records its three blocks');
});

await runCase('K7 job · no new block → one read, one write, no get_block', async (c) => {
  const j = await runJob({ seed: blockSeed({ last: NEWEST }) });
  c.eq(j.json, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0, blocks: 'notdue', audit: 0, fees: 'notdue', attr: 'notdue' }, 'response: blocks=notdue, audit=0, fees=notdue, attr=notdue');
  c.eq(keysOf(j.router.gets()), [K1M], 'exactly ONE store read: the 1-minute blob (the blocks blob is not read)');
  c.eq(keysOf(j.router.sets()), [K1M], 'exactly ONE store write: the 1-minute blob');
  c.eq(j.stubs.rpcCalls.length, 0, 'no get_block, no node call of any kind');
  c.eq(j.router.attempts(KBLOCKS).length, 0, 'the blocks key is not written');
  /* meta at, and above, the tip */
  const above = await runJob({ seed: blockSeed({ last: NEWEST, hint: NEWEST + 5 }) });
  c.t(above.json?.blocks === 'notdue' && keysOf(above.router.gets()).join() === K1M && above.stubs.blockCalls().length === 0, 'meta.lastBlock above the tip: not due, nothing read');
  /* the blob says it is already recorded though the hint is stale: one read, no get_block, hint corrected */
  const stale = await runJob({ seed: blockSeed({ last: NEWEST, hint: NEWEST - 5, fees: NEWEST }) });
  c.eq(keysOf(stale.router.gets()), [K1M, KBLOCKS], 'stale hint: the blocks blob is read once to settle it');
  c.eq(stale.stubs.rpcCalls.length, 0, 'stale hint: still no get_block');
  c.eq(stale.json?.blocks, 'notdue', 'stale hint: blocks=notdue');
  c.eq(keysOf(stale.router.sets()), [K1M], 'stale hint: nothing written to the blocks blob');
  c.eq(stale.router.stored(K1M)?.meta?.lastBlock, NEWEST, 'stale hint: meta.lastBlock is corrected from the blob');
  /* the block part belongs to a run whose pool part ran */
  const recent = await runJob({ seed: blockSeed({ last: NEWEST - 3, ring: mkRing(5, NOW_S - 10) }) });
  c.eq(recent.json?.pool, 'recent', 'precondition: the pool part did not run (newest sample 10 s old)');
  c.eq([recent.json?.blocks, recent.stubs.rpcCalls.length, recent.router.gets(KBLOCKS).length, recent.router.sets().length], ['notdue', 0, 0, 0], 'pool recent: three blocks are due yet nothing is read, fetched or written');
  const due = await runJob({ seed: blockSeed({ last: NEWEST - 3, ring: mkRing(5, NOW_S - 60) }) });
  c.eq([due.json?.blocks, due.stubs.blockCalls().length], [3, 3], 'positive control: the same stored state with the pool part due records its three blocks');
  /* no verified tip, no block part */
  for (const [name, o] of [['tip null', { tip: null }], ['tip throws', { tipThrow: `down ${HOST_A}` }], ['tip without a height', { tip: fixTip({ height: undefined }) }]]) {
    const t = await runJob({ stubs: mkStubs(o), seed: blockSeed({ last: NEWEST - 3 }) });
    c.eq([t.status, t.json?.blocks, t.json?.pool], [200, 'skipped', 'appended'], `${name}: blocks=skipped, the pool sample still recorded`);
    c.eq([t.stubs.blockCalls().length, t.router.gets(KBLOCKS).length, t.router.attempts(KBLOCKS).length], [0, 0, 0], `${name}: nothing read, fetched or written for it`);
  }
  /* past the 40 s start budget */
  const late = await runJob({ clock: jumpClock(40_000), seed: blockSeed({ last: NEWEST - 3 }) });
  c.eq([late.json?.blocks, late.router.gets(KBLOCKS).length, late.stubs.blockCalls().length], ['skipped', 0, 0], 'elapsed 40 s at the start of the part: blocks=skipped, nothing read');
  const early = await runJob({ clock: jumpClock(39_999), seed: blockSeed({ last: NEWEST - 3 }) });
  c.eq([early.json?.blocks, early.stubs.blockCalls().length], [3, 3], 'positive control: at 39.999 s the part runs');
});

await runCase('K8 job · a new block → exactly one get_block, one more read and one more write', async (c) => {
  const j = await runJob({ seed: blockSeed({ last: NEWEST - 1 }) });
  c.eq(j.json, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0, blocks: 1, audit: 0, fees: 1, attr: 'skipped' }, 'response: blocks=1, audit=0, fees=1, attr=skipped (no readable miner transaction in the default fixture)');
  c.eq(j.stubs.blockCalls().map((x) => x.params), [{ height: NEWEST }], 'exactly one get_block, for the one new height');
  c.eq(j.stubs.rpcCalls.length, 1, 'and no other node call');
  c.eq(keysOf(j.router.gets()), [K1M, KBLOCKS, KATTR, KFEES], 'reads: the normal minute\'s one, plus the blocks blob, the attr blob and the fees blob');
  c.eq(keysOf(j.router.sets()), [KBLOCKS, KFEES, K1M], 'writes: the normal minute\'s one, plus the blocks blob and the fees blob, before it');
  c.eq(j.router.offKv.length, 0, 'no non-KV fetch');
  const b = j.router.stored(KBLOCKS);
  c.eq(b?.rows, [storedRow(NEWEST - 1), expRow(NEWEST)], 'the stored row is intact and the new one is appended after it');
  c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST, 'meta.lastBlock advanced');
  c.t(j.router.gets()[1].auth === `Bearer ${KV_WRITE_TOKEN}`, 'the blocks read uses the write token');
  /* a pool the node could not list does not stop the block record */
  const un = await runJob({ stubs: mkStubs({ mempool: null }), seed: blockSeed({ last: NEWEST - 1 }) });
  c.eq([un.json?.pool, un.json?.blocks], ['unavailable', 1], 'pool=unavailable still records the block');
  c.eq(un.router.stored(K1M)?.samples?.length, 5, 'and the pool series gains no sample');
  c.eq(un.router.stored(K1M)?.meta?.lastBlock, NEWEST, 'but the 1-minute blob is written, carrying the advanced lastBlock');
  /* the blocks write fails */
  const bw = await runJob({ routerOpts: { setFail: (k) => k === KBLOCKS }, seed: blockSeed({ last: NEWEST - 1 }) });
  c.eq([bw.status, bw.json?.error, bw.json?.blocks], [500, 'store write failed', 'failed'], 'a blocks SET failure → 500 "store write failed", blocks=failed');
  c.eq(bw.router.attempts(KBLOCKS).length, 1, 'the write WAS attempted (positive control)');
  c.eq(bw.router.stored(KBLOCKS)?.rows, [storedRow(NEWEST - 1)], 'the stored blob is untouched');
  c.eq([bw.router.stored(K1M)?.meta?.lastBlock, bw.router.stored(K1M)?.samples?.length], [NEWEST - 1, 6], 'meta.lastBlock does not advance; the pool minute is still written');
  c.eq(bw.json?.audit, 0, 'audit=0 when the write failed');
});

/* ── the pool, read for real (offline) — handleMempool's own deps ── */
const NODE_TIERS = [20000, 80000, 320000, 4000000];
function pentry(n, { weight = 2000, rate = 20000, ds = false } = {}) {
  return { id_hash: TXID(n), blob_size: weight, weight, fee: rate * weight, receive_time: 0, relayed: true, double_spend_seen: ds, do_not_relay: false, kept_by_block: false };
}
/* Fresh state objects every call: readPool/handleMempool keep first-seen and empty-pool state in them. */
function poolDeps({ txs, info = { height: TIP_HEIGHT, block_weight_limit: LIMIT }, calls = null } = {}) {
  const note = (k) => { if (calls) calls.push(k); };
  return {
    now: NOW_MS,
    emptyPoolState: xmr.newEmptyPoolState(),
    unsupportedState: xmr.newUnsupportedEndpointsState(),
    firstSeenState: xmr.newFirstSeenState(),
    nodes: () => ['https://node-a.invalid'],
    rpc: async (m) => {
      note(`rpc:${m}`);
      if (m === 'get_info') return info;
      if (m === 'get_fee_estimate') return { fees: NODE_TIERS };
      return null;
    },
    rpcHttp: async (p) => {
      note(`http:${p}`);
      return { pool_stats: { txs_total: txs.length, bytes_total: 1, fee_total: 1 } };
    },
    fetch: async (url) => {
      note(`fetch:${url.replace(/^https?:\/\/[^/]+/, '')}`);
      return { ok: true, status: 200, json: async () => ({ status: 'OK', transactions: txs }) };
    },
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: () => {},
  };
}

await runCase('K9 job · the pool sample equals what handleMempool would have given', async (c) => {
  const txs = [
    ...range(1, 5).map((n) => pentry(n, { rate: 25_000 })), // slow
    ...range(6, 8).map((n) => pentry(n, { rate: 90_000, weight: 3000 })), // normal
    ...range(9, 10).map((n) => pentry(n, { rate: 400_000 })), // fast
    pentry(11, { rate: 5_000_000 }), // fastest
    pentry(12, { rate: 10_000 }), // under the first floor (the slow bucket starts at 0)
    pentry(99, { rate: 900_000, ds: true }), // flagged: in no block
  ];
  const want = core.poolSample(await xmr.handleMempool(poolDeps({ txs })), TIP_HEIGHT, NOW_S);
  c.t(want !== null && want[6] + want[7] + want[8] + want[9] > 0, 'precondition: the reference sample is a real, non-empty one');
  c.eq(want?.slice(6, 10), [6, 3, 3, 1], 'precondition: hand-counted tiers — 6 slow (five at 25000 and the 10000-rate row: the slow bucket starts at 0), 3 normal, 3 fast (the flagged row IS a pool transaction and a fast one), 1 fastest');
  const calls = [];
  let reads = 0;
  const j = await runJob({
    inject: { readPool: () => { reads++; return xmr.readPool(poolDeps({ txs, calls })); }, shapeMempool: undefined },
    seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) },
  });
  c.eq(j.status, 200, `job 200 (${show(j.json)})`);
  c.eq(j.json?.pool, 'appended', 'pool=appended');
  const w = j.router.stored(K1M);
  c.eq(w?.samples?.[5], want, 'the stored sample is exactly poolSample(handleMempool(...))');
  c.eq(reads, 1, 'readPool is called exactly ONCE per run');
  c.eq(calls.filter((x) => x === 'fetch:/get_transaction_pool').length, 1, 'the node\'s pool list is fetched exactly once (one read, two shapes)');
  /* the snapshot comes from that same read */
  const read = await xmr.readPool(poolDeps({ txs }));
  const expSnap = core.snapshot(Q.projectQueue(read.txs, { median: LIMIT / 2 }), TIP_HEIGHT, NOW_S, read.txs);
  c.eq(w?.snap, expSnap, 'the stored snap is the projection of that read (median = block_weight_limit / 2, height = get_info.height)');
  c.eq(w?.snap?.b1, [11, 9, 10, 6, 7, 8, 1, 2, 3, 4, 5, 12].map(PFX), 'hand check: all twelve seated rows are in block 1, highest fee rate first (ties by id)');
  c.eq(w?.snap?.rest, [PFX(99)], 'hand check: the double-spend row is not seated and is in rest');
  /* a read that throws and one that returns something the shaper cannot shape are a minute the node could not list */
  const th = await runJob({ inject: { readPool: async () => { throw new Error(`down ${HOST_A}`); }, shapeMempool: undefined }, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) } });
  c.eq([th.json?.pool, th.router.stored(K1M)?.samples?.length], ['unavailable', 5], 'readPool throws → pool=unavailable, no sample');
  const sh = await runJob({ inject: { shapeMempool: () => { throw new Error('shape'); } }, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) } });
  c.eq([sh.json?.pool, sh.router.stored(K1M)?.samples?.length, sh.status], ['unavailable', 5, 200], 'shapeMempool throws → pool=unavailable, still 200, no sample');
  const sh2 = await runJob({ inject: { readPool: async () => ({ not: 'a read' }), shapeMempool: undefined }, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) } });
  c.eq([sh2.json?.pool, sh2.status], ['unavailable', 200], 'a read the real shaper cannot shape → pool=unavailable, still 200');
});

/* A pool of `n` that the node cannot give whole (404 on the list), so readPool takes ids and batches and stops at 1,000. */
function partDeps(n) {
  const id = (i) => (i * 2654435761 >>> 0).toString(16).padStart(8, '0') + i.toString(16).padStart(8, '0') + 'cd'.repeat(24); // different first 16 characters: all the snapshot keeps
  const as_json = JSON.stringify({ version: 2, vin: [], vout: [], rct_signatures: { type: 6, txnFee: 40_000_000 } });
  const answers = {
    '/get_transaction_pool_hashes': () => ({ status: 'OK', tx_hashes: range(1, n).map(id) }),
    '/get_transactions': (ids) => ({ status: 'OK', txs: ids.map((h) => ({ tx_hash: h, as_hex: '00'.repeat(1500), as_json, in_pool: true })) }),
  };
  return {
    ...poolDeps({ txs: [] }),
    rpcHttp: async () => ({ pool_stats: { txs_total: n, bytes_total: n * 1500 } }),
    fetch: async (url, o) => {
      const answer = answers[url.replace(/^https?:\/\/[^/]+/, '')];
      return answer ? { ok: true, status: 200, json: async () => answer(JSON.parse(o.body).txs_hashes) } : { ok: false, status: 404 };
    },
  };
}

await runCase('K9b job · a pool read only in part stores no sample and no snapshot (I-05)', async (c) => {
  const seed = () => ({ [K1M]: mk1m(mkRing(5, NOW_S - 60), { snap: mkSnap() }) });
  const run = (n) => runJob({ inject: { readPool: () => xmr.readPool(partDeps(n)), shapeMempool: undefined }, seed: seed() });
  for (const n of [1001, 1040, 2500]) {
    const j = await run(n);
    const w = j.router.stored(K1M);
    c.eq([j.status, j.json?.pool, w?.samples?.length], [200, 'unavailable', 5], `${n} pending: 200, pool=unavailable, the series gains nothing`);
    c.eq(w?.snap, null, `${n} pending: no snapshot is kept, the one before it neither: the next block is not audited against a part`);
  }
  const whole = await run(1000);
  const w = whole.router.stored(K1M);
  c.eq([whole.json?.pool, w?.samples?.length, w?.samples?.[5]?.slice(6, 10).reduce((a, b) => a + b, 0)], ['appended', 6, 1000], 'positive control: 1000 pending is the whole pool, and its sample counts 1000');
  c.eq([w?.snap?.b1.length + w?.snap?.rest.length, w?.snap?.partial], [1000, false], 'and its snapshot holds all 1000');
});

await runCase('K10 job · the log line\'s new shape', async (c) => {
  const RX_END = /^\[record\] pool=\S+ coarse=\S+ chain=\S+ seed=\d+ ms=\d+ blocks=(\d+|notdue|skipped|failed) audit=\d+ fees=(\d+|notdue|skipped|failed) attr=(\d+|notdue|skipped|failed)$/;
  const tokens = new Map();
  const probe = async (name, o, want) => {
    const j = await runJob(o);
    const lines = recordLines(j.logs);
    c.eq(lines.length, 1, `${name}: exactly one [record] line`);
    c.t(lines.length === 1 && RX_END.test(lines[0]), `${name}: ends with ms=<n> blocks=<token> audit=<n> fees=<token> attr=<token> — ${show(lines[0])}`);
    c.eq(j.logs.length + j.warns.length + j.errors.length, 1, `${name}: nothing else printed`);
    const m = /blocks=(\S+) audit=(\d+) fees=\S+ attr=(\S+)$/.exec(lines[0] || '');
    c.eq(m && [m[1], Number(m[2]), m[3]], want, `${name}: blocks, audit and attr tokens`);
    c.eq(j.json?.blocks, m && (/^\d+$/.test(m[1]) ? Number(m[1]) : m[1]), `${name}: the response carries the same blocks`);
    c.eq(j.json?.audit, m && Number(m[2]), `${name}: the response carries the same audit`);
    if (m) tokens.set(/^\d+$/.test(m[1]) ? 'number' : m[1], true);
    return j;
  };
  const auditSnap = mkSnap({ t: NOW_S - 60, height: NEWEST, b1: [PFX(1)] });
  await probe('a normal minute', { seed: blockSeed({ last: NEWEST }) }, ['notdue', 0, 'notdue']);
  await probe('one unaudited block', { seed: blockSeed({ last: NEWEST - 1 }) }, ['1', 0, 'skipped']);
  await probe('three blocks, one audited', { seed: blockSeed({ last: NEWEST - 3, snap: mkSnap({ t: NOW_S - 60, height: NEWEST - 1, b1: [PFX(1)] }) }) }, ['3', 1, 'skipped']);
  await probe('one audited block', { seed: blockSeed({ last: NEWEST - 1, snap: auditSnap }) }, ['1', 1, 'skipped']);
  await probe('the first block fails', { stubs: mkStubs({ rpc: (m) => (m === 'get_block' ? null : undefined) }), seed: blockSeed({ last: NEWEST - 1 }) }, ['skipped', 0, 'notdue']);
  await probe('past the start budget', { clock: jumpClock(41_000), seed: blockSeed({ last: NEWEST - 1 }) }, ['skipped', 0, 'skipped']);
  await probe('an unreadable blocks blob', { routerOpts: { getFail: (k) => k === KBLOCKS }, seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(NEWEST - 1)) } }, ['failed', 0, 'notdue']);
  await probe('pool recent', { seed: blockSeed({ last: NEWEST - 1, ring: mkRing(5, NOW_S - 10) }) }, ['notdue', 0, 'skipped']);
  c.eq([...tokens.keys()].sort(), ['failed', 'notdue', 'number', 'skipped'], 'every blocks token (a number, notdue, skipped, failed) was produced and matched');
  /* the line carries no id, host or count of anything but its own tokens */
  const j = await runJob({ seed: blockSeed({ last: NEWEST - 1, snap: auditSnap }), stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: [TXID(1)] }) : undefined) }) });
  const hay = [j.body, ...j.logs].join('\n');
  c.t(!hay.includes(TXID(1)) && !hay.includes(PFX(1)) && !hay.includes(HOST_A), 'no transaction id or prefix in the response or the line');
});

await runCase('K11 job · a rolled day moves to the days blob, written before the blocks blob and the 1m blob', async (c) => {
  const Y = utcS(2026, 12, 20, 23, 58, 0);
  /* yesterday's day, as the previous runs built it (a day of two blocks) */
  const day20 = ['2026-12-20', 2, 5, 61_000, 1_200_000_000_000, 111, 222, Y - 120, Y, 1, 3, 2, 1, 0, 0];
  const day19 = ['2026-12-19', 700, 1, 2, 3, 4, 5, 6, 7, 0, null, null, null, null, null];
  const seedRolled = (extra = {}) => blockSeed({ last: NEWEST - 1, rows: [storedRow(NEWEST - 1, Y)], day: day20, extra });
  const j = await runJob({ seed: seedRolled({ [KDAYS]: mkDays([day19]) }) });
  c.eq(j.json, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0, blocks: 1, audit: 0, fees: 1, attr: 'skipped' }, 'response: one block, one fee row, attr=skipped, 200');
  c.eq(keysOf(j.router.gets()), [K1M, KBLOCKS, KDAYS, KATTR, KFEES], 'reads: 1m, blocks, the days blob, the attr blob, then the fees blob');
  c.eq(keysOf(j.router.sets()), [KDAYS, KBLOCKS, KFEES, K1M], 'writes: the DAYS blob, then the blocks blob, then the fees blob, then the 1-minute blob');
  const d = j.router.stored(KDAYS);
  c.eq(d?.rows, [day19, day20], 'the finished day is appended to the days blob exactly as it was (older days untouched)');
  c.eq([d?.v, d?.updatedAt], [1, NOW_ISO], 'days blob: v 1, updatedAt the run clock');
  const b = j.router.stored(KBLOCKS);
  c.eq(b?.day, dayOfOne(NEWEST), 'the blocks blob\'s day is now a fresh 21st holding only the new block');
  c.eq(b?.rows.map((r) => r[0]), [NEWEST - 1, NEWEST], 'the block rows keep both rows');
  /* no days blob yet: a new one holds the finished day */
  const e = await runJob({ seed: seedRolled() });
  c.eq(e.router.stored(KDAYS)?.rows, [day20], 'no days blob yet → a fresh blob holding the one finished day');
  c.eq(e.router.gets(KDAYS).length, 1, 'the (empty) days key was read');
  /* the same date: the days blob is neither read nor written */
  const same = await runJob({ seed: blockSeed({ last: NEWEST - 1, rows: [storedRow(NEWEST - 1)], day: dayOfOne(NEWEST - 1, { seen: NOW_S - 120 }) }) });
  c.eq([same.router.gets(KDAYS).length, same.router.attempts(KDAYS).length], [0, 0], 'same UTC date: the days blob is not touched');
  c.eq(same.router.stored(KBLOCKS)?.day?.[1], 2, 'the day just grows (two blocks)');
  /* the days write fails: nothing else is written for the part */
  const wf = await runJob({ routerOpts: { setFail: (k) => k === KDAYS }, seed: seedRolled({ [KDAYS]: mkDays([day19]) }) });
  c.eq([wf.status, wf.json?.error, wf.json?.blocks], [500, 'store write failed', 'failed'], 'a days SET failure → 500 "store write failed", blocks=failed');
  c.eq(wf.router.attempts(KDAYS).length, 1, 'the days write WAS attempted (positive control)');
  c.eq(wf.router.attempts(KBLOCKS).length, 0, 'the blocks blob is NOT written after a failed days write');
  c.eq(wf.router.stored(KBLOCKS)?.day, day20, 'so the finished day still lives in the blocks blob');
  c.eq([wf.router.stored(K1M)?.meta?.lastBlock, wf.router.stored(K1M)?.samples?.length], [NEWEST - 1, 6], 'meta.lastBlock unchanged; the pool minute still written');
  /* days written, blocks write fails: the retry does not double the day */
  const half = await runJob({ routerOpts: { setFail: (k) => k === KBLOCKS }, seed: seedRolled({ [KDAYS]: mkDays([day19]) }) });
  c.eq([half.json?.blocks, half.router.stored(KDAYS)?.rows?.length], ['failed', 2], 'days SET ok then blocks SET fails → blocks=failed, the days blob already holds the day');
  const retry = await runJob({ nowMs: NOW_MS + 60_000, seed: Object.fromEntries([K1M, KBLOCKS, KDAYS].map((k) => [k, half.router.stored(k)])) });
  c.eq(retry.json?.blocks, 1, 'the retry records the block');
  c.eq(retry.router.stored(KDAYS)?.rows, [day19, day20], 'and the finished day is in the days blob ONCE (a date is only ever appended when newer)');
  /* the days ring is capped at 3650 and drops from the FRONT */
  const dayN = (i) => [new Date(Date.UTC(2016, 0, 1) + i * 86_400_000).toISOString().slice(0, 10), 1, 1, 1, 1, 1, 1, 1, 1, 0, null, null, null, null, null];
  const ring = Array.from({ length: core.BLOCKDAYS_MAX }, (_, i) => dayN(i));
  const capped = await runJob({ seed: seedRolled({ [KDAYS]: mkDays(ring) }) });
  const cd = capped.router.stored(KDAYS)?.rows ?? [];
  c.eq([cd.length, cd[0]?.[0], cd[cd.length - 1]?.[0]], [3650, dayN(1)[0], '2026-12-20'], '3650 stored days + the finished one → 3650, the oldest day dropped from the front, the new one last');
});

await runCase('K12 job · an unreadable days blob → failed, nothing written to blocks or days, lastBlock unchanged', async (c) => {
  const Y = utcS(2026, 12, 20, 23, 58, 0);
  const day20 = ['2026-12-20', 2, 5, 61_000, 1_200_000_000_000, 111, 222, Y - 120, Y, 0, null, null, null, null, null];
  const seed = (extra) => blockSeed({ last: NEWEST - 1, rows: [storedRow(NEWEST - 1, Y)], day: day20, extra });
  const variants = [
    ['a KV read error', { routerOpts: { getFail: (k) => k === KDAYS }, seed: seed() }],
    ['v: 2', { seed: seed({ [KDAYS]: { v: 2, rows: [] } }) }],
    ['rows not an array', { seed: seed({ [KDAYS]: { v: 1, rows: {} } }) }],
    ['an array', { seed: seed({ [KDAYS]: [1, 2] }) }],
  ];
  for (const [name, o] of variants) {
    const j = await runJob(o);
    c.eq([j.status, j.json?.error, j.json?.blocks], [500, 'store read failed', 'failed'], `${name}: 500 "store read failed", blocks=failed`);
    c.eq(j.router.gets(KDAYS).length, 1, `${name}: the days key WAS read (positive control)`);
    c.eq(j.stubs.blockCalls().length, 1, `${name}: the block was fetched (the failure is after it)`);
    c.eq([j.router.attempts(KBLOCKS).length, j.router.attempts(KDAYS).length], [0, 0], `${name}: neither the blocks blob nor the days blob is written`);
    c.eq(j.router.stored(KBLOCKS)?.day, day20, `${name}: the blocks blob still holds the unfinished-looking day`);
    c.eq(j.router.stored(KBLOCKS)?.rows.length, 1, `${name}: and no new row`);
    c.eq([j.router.stored(K1M)?.meta?.lastBlock, j.router.stored(K1M)?.samples?.length], [NEWEST - 1, 6], `${name}: meta.lastBlock unchanged; the pool minute is written`);
    c.eq(j.json?.audit, 0, `${name}: audit=0`);
  }
  /* control: the days blob matters only when a day finishes */
  const ok = await runJob({ routerOpts: { getFail: (k) => k === KDAYS }, seed: blockSeed({ last: NEWEST - 1, rows: [storedRow(NEWEST - 1)], day: dayOfOne(NEWEST - 1, { seen: NOW_S - 120 }) }) });
  c.eq([ok.status, ok.json?.blocks, ok.router.gets(KDAYS).length], [200, 1, 0], 'control: with no day finishing, an unreadable days blob is never read and the block is recorded');
});

/* A pool read (what the job's readPool gives) whose queue is heavy: 12 rows of 100000, three to a block at the model's median. */
const heavyRows = () => range(1, 12).map((n) => prow(n, { weight: HEAVY, rate: 200_000 - n * 1000 }));
const readOf = (rows, { info = {}, rest = {} } = {}) => ({ info: { height: TIP_HEIGHT, block_weight_limit: LIMIT, ...info }, txs: rows, listAvailable: true, ...rest });
const heavySnap = () => ({ t: NOW_S, height: TIP_HEIGHT, b1: [1, 2, 3].map(PFX), rest: range(4, 12).map(PFX), partial: false });

await runCase('B4 snapshot · no limit or no list → snap: null', async (c) => {
  const run = (readExtra, extra = {}) => runJob({ stubs: mkStubs({ readExtra }), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) }, ...extra });
  const ok = await run(readOf(heavyRows()));
  c.eq(ok.router.stored(K1M)?.snap, heavySnap(), 'positive control: with a limit and a list the 1-minute blob stores the snapshot (b1 = the 3 that fit at median 300000)');
  c.eq(ok.router.sets().length, 1, 'positive control: and the run wrote the 1-minute blob');
  const noSnap = async (name, readExtra) => {
    const j = await run(readExtra);
    c.eq([j.status, j.json?.pool], [200, 'appended'], `${name}: the run is unaffected (pool appended)`);
    c.t(j.router.stored(K1M)?.snap === null, `${name}: snap is null (got ${show(j.router.stored(K1M)?.snap)})`);
    c.eq(j.router.stored(K1M)?.samples?.length, 6, `${name}: the pool sample is still written`);
  };
  /* no block weight limit */
  await noSnap('no block_weight_limit', readOf(heavyRows(), { info: { block_weight_limit: undefined } }));
  await noSnap('block_weight_limit null', readOf(heavyRows(), { info: { block_weight_limit: null } }));
  await noSnap('block_weight_limit 0', readOf(heavyRows(), { info: { block_weight_limit: 0 } }));
  await noSnap('block_weight_limit negative', readOf(heavyRows(), { info: { block_weight_limit: -600000 } }));
  await noSnap('block_weight_limit a string', readOf(heavyRows(), { info: { block_weight_limit: '600000' } }));
  await noSnap('block_weight_limit fractional', readOf(heavyRows(), { info: { block_weight_limit: 600000.5 } }));
  await noSnap('no info at all', { info: undefined, txs: heavyRows(), listAvailable: true });
  /* no list */
  await noSnap('listAvailable false (txs present)', readOf(heavyRows(), { rest: { listAvailable: false } }));
  await noSnap('listAvailable absent', readOf(heavyRows(), { rest: { listAvailable: undefined } }));
  await noSnap('txs null', readOf(null));
  await noSnap('txs not an array', readOf({ a: 1 }));
  /* no block count to pair the projection with */
  await noSnap('info.height missing', readOf(heavyRows(), { info: { height: undefined } }));
  /* a listed EMPTY pool is a real projection of nothing, not an absence */
  const empty = await run(readOf([]));
  c.eq(empty.router.stored(K1M)?.snap, { t: NOW_S, height: TIP_HEIGHT, b1: [], rest: [], partial: false }, 'a listed empty pool → a snapshot with empty b1 and rest (not null)');
  /* the stored snapshot is never carried over from a pool that has none: stored non-null, this read has none → null */
  const old = mkSnap({ t: NOW_S - 600, height: TIP_HEIGHT - 3, b1: [PFX(7)] });
  const cleared = await runJob({ stubs: mkStubs({ readExtra: readOf(heavyRows(), { info: { block_weight_limit: undefined } }) }), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), undefined, { snap: old }) } });
  c.t(cleared.router.stored(K1M)?.snap === null, 'a stored snapshot is cleared (null) when this read has no limit');
});

await runCase('K13 job · the snapshot is replaced every pool minute: a failed block fetch never keeps an old one, a mid-run block makes it null', async (c) => {
  const OLD = mkSnap({ t: NOW_S - 120, height: NEWEST, b1: [PFX(1), PFX(2)], rest: [PFX(3)] });
  const withOld = (o = {}) => blockSeed({ last: NEWEST - 1, snap: OLD, ...o });
  const rd = (extra) => mkStubs({ readExtra: readOf(heavyRows(), extra) });
  /* (a) the block fetch fails — the run must STILL replace the snapshot */
  const a = await runJob({ stubs: mkStubs({ readExtra: readOf(heavyRows()), rpc: (m) => (m === 'get_block' ? null : undefined) }), seed: withOld() });
  c.eq(a.json?.blocks, 'skipped', 'precondition: the get_block failed (blocks=skipped)');
  c.eq(a.router.stored(K1M)?.snap, heavySnap(), 'after a failed block fetch the stored snapshot is the NEW one (this run\'s pool), not the old');
  c.t(!eq(a.router.stored(K1M)?.snap, OLD), 'and the old snapshot is gone');
  /* (b) a block lands between the pool read and the verified tip */
  for (const [name, readH, tipH] of [['the tip is a block ahead of the read', TIP_HEIGHT, TIP_HEIGHT + 1], ['the read is a block ahead of the tip', TIP_HEIGHT + 1, TIP_HEIGHT]]) {
    const m = await runJob({ stubs: mkStubs({ readExtra: readOf(heavyRows(), { info: { height: readH } }), tip: fixTip({ height: tipH }) }), seed: withOld() });
    c.t(m.router.stored(K1M)?.snap === null, `${name}: snap is null, the old one is not kept (got ${show(m.router.stored(K1M)?.snap)})`);
    c.eq(m.json?.pool, 'appended', `${name}: the run itself is unaffected`);
  }
  const same = await runJob({ stubs: mkStubs({ readExtra: readOf(heavyRows(), { info: { height: TIP_HEIGHT + 1 } }), tip: fixTip({ height: TIP_HEIGHT + 1 }) }), seed: withOld() });
  c.eq(same.router.stored(K1M)?.snap, { ...heavySnap(), height: TIP_HEIGHT + 1 }, 'control: read and tip on the same height → a snapshot of that height');
  /* (c) the pool part ran but the node gave nothing: the old snapshot is cleared, which needs a write on its own */
  const none = await runJob({ stubs: mkStubs({ mempool: null }), seed: withOld() });
  c.eq([none.json?.pool, none.router.attempts(K1M).length, none.router.stored(K1M)?.samples?.length], ['unavailable', 1, 5], 'pool=unavailable: the 1-minute blob IS written, with no new sample');
  c.t(none.router.stored(K1M)?.snap === null, 'and its snapshot is null');
  const noneNoSnap = await runJob({ stubs: mkStubs({ mempool: null }), seed: blockSeed({ last: NEWEST, snap: null }) });
  c.eq(noneNoSnap.router.sets().length, 0, 'control: with no stored snapshot and nothing to record, an unavailable pool writes nothing');
  /* (d) pool recent: the stored snapshot is carried, byte for byte */
  const rec = await runJob({ seed: blockSeed({ last: NEWEST, snap: OLD, ring: mkRing(5, NOW_S - 10) }) });
  c.eq(rec.router.sets().length, 0, 'pool recent, nothing due: nothing is written (the snapshot is not touched)');
  const recChain = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 10), { last10m: NOW_S - 60, lastChain: NOW_S - 3600 }, { snap: OLD }) } });
  c.eq(recChain.json?.pool, 'recent', 'precondition: pool recent');
  c.eq(recChain.json?.chain, 'appended', 'precondition: the chain part ran and so the 1-minute blob was written');
  c.eq(recChain.router.stored(K1M)?.snap, OLD, 'pool recent: the stored snapshot is carried forward unchanged');
  /* (e) a block recorded in this run is audited against the snapshot the run STARTED with */
  const start = mkSnap({ t: NOW_S - 60, height: NEWEST, b1: [1, 2, 3].map(PFX), rest: [4].map(PFX) });
  const e = await runJob({
    stubs: mkStubs({ readExtra: readOf(heavyRows()), rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: ids(1, 4, 77) }) : undefined) }),
    seed: blockSeed({ last: NEWEST - 1, snap: start }),
  });
  c.eq(e.router.stored(KBLOCKS)?.rows[1]?.slice(8), [3, 1, 2, 1, 1, 60], 'the block is audited against the OLD snapshot (projected 3 from [1 2 3], matched 1, pulled 1, unseen 1)');
  c.eq(e.router.stored(K1M)?.snap, heavySnap(), 'while the snapshot stored afterwards is the NEW one, of this run\'s pool');
  /* (f) the snapshot is not what is audited when the run found no new block */
  const nb = await runJob({ stubs: rd(), seed: blockSeed({ last: NEWEST, snap: start }) });
  c.eq([nb.json?.blocks, nb.router.stored(K1M)?.snap], ['notdue', heavySnap()], 'a normal minute still replaces the snapshot');
  /* a stored snapshot is cleared even when nothing else about the minute needs a write */
  const cleared = await runJob({ stubs: mkStubs({ mempool: null }), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), undefined, { snap: heavySnap() }) } });
  c.eq(cleared.json?.pool, 'unavailable', 'control: the pool read gave nothing (pool=unavailable)');
  c.eq([cleared.router.attempts(K1M).length, cleared.router.stored(K1M)?.snap], [1, null], 'the 1-minute blob IS rewritten and its stale snapshot is now null');
});

await runCase('K14 job · a hostile reward cannot wedge the block record', async (c) => {
  const BIG = 2 ** 53 - 100;
  const day0 = [TODAY, 1, 0, 30_000, BIG, NOW_S - 140, NOW_S - 140, NOW_S - 120, NOW_S - 120, 0, null, null, null, null, null];
  c.t(core.dayRowValid(day0) && !Number.isSafeInteger(BIG + 1000), 'precondition: the stored day is valid and one more block would overflow its reward');
  const hostile = (m, p) => (m === 'get_block' ? gbResult(p.height, { reward: 1000 }) : undefined);
  const j = await runJob({ stubs: mkStubs({ rpc: hostile }), seed: blockSeed({ last: NEWEST - 1, rows: [storedRow(NEWEST - 1)], day: day0 }) });
  c.eq([j.status, j.json?.blocks], [200, 1], 'run 1: 200, blocks=1');
  const b = j.router.stored(KBLOCKS);
  c.t(core.validBlocks(b), 'the written blocks blob passes validBlocks (what the next run reads)');
  c.eq(b?.rows.map((r) => r[0]), [NEWEST - 1, NEWEST], 'the new row IS in rows');
  c.eq(b?.rows[1]?.[5], 1000, 'and it carries the node\'s reward');
  c.eq(b?.day, day0, 'the day is unchanged (the overflowing row was passed over)');
  /* run 2 reads what run 1 stored */
  const j2 = await runJob({
    nowMs: NOW_MS + 120_000,
    stubs: mkStubs({ rpc: hostile, tip: fixTip({ height: TIP_HEIGHT + 1 }) }),
    seed: { [K1M]: j.router.stored(K1M), [KBLOCKS]: b },
  });
  c.eq([j2.status, j2.json?.blocks, j2.json?.error], [200, 1, undefined], 'run 2 over run 1\'s stored state: 200, not failed, the next block written');
  c.eq(j2.router.stored(KBLOCKS)?.rows.map((r) => r[0]), [NEWEST - 1, NEWEST, NEWEST + 1], 'run 2: three rows now');
});

await runCase('K15 job · a stored record above the verified tip → failed, loudly', async (c) => {
  const seedAt = (h) => blockSeed({ last: h, rows: [storedRow(h, NOW_S - 60)] });
  const j = await runJob({ seed: seedAt(NEWEST + 31) });
  c.eq([j.status, j.json?.error, j.json?.blocks], [500, 'block tip refused', 'failed'], 'top+31: 500 "block tip refused", blocks=failed');
  c.eq(j.stubs.blockCalls().length, 0, 'no get_block');
  c.eq(j.router.gets(KBLOCKS).length, 1, 'the blocks key WAS read (positive control: the guard is inside the part)');
  c.eq([j.router.attempts(KBLOCKS).length, j.router.attempts(KDAYS).length], [0, 0], 'neither the blocks nor the days key is written');
  c.eq([j.router.attempts(K1M).length, j.router.stored(K1M)?.samples?.length, j.json?.pool], [1, 6, 'appended'], 'the 1-minute key is written with the pool minute');
  c.eq(j.json?.audit, 0, 'audit=0');
  c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST + 31, 'a refused record is not "healed": meta.lastBlock is left as it was');
  /* the same, with the ahead record reached through the blob alone (no hint to speak of) */
  const noHint = await runJob({ seed: blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], hint: null }) });
  c.eq([noHint.status, noHint.json?.error, noHint.stubs.blockCalls().length], [500, 'block tip refused', 0], 'no hint, blob newest row at top+31: still refused');
  /* the in-blob boundary, reached with no hint: top+30 is accepted (nothing new to record), top+31 is not */
  /* the fees record is seeded as it would stand: the fees hint AND the matching newest fee row (and nothing else), so the fees part has nothing to ask for either */
  const blobEdge = await runJob({ seed: blockSeed({ last: NEWEST + 30, rows: [storedRow(NEWEST + 30, NOW_S - 60)], hint: null, fees: NEWEST + 30, extra: { [KFEES]: { v: 1, updatedAt: '2026-12-21T12:29:00.000Z', rows: [refRow(NEWEST + 30, 0)] } } }) });
  c.eq([blobEdge.status, blobEdge.json?.blocks, blobEdge.stubs.blockCalls().length], [200, 'notdue', 0], 'no hint, blob newest row at top+30: accepted, notdue, no get_block');
  /* the boundary: top+30 is a lagging node or a reorg, and the hint says not due */
  const edge = await runJob({ seed: seedAt(NEWEST + 30) });
  c.eq([edge.status, edge.json?.blocks, edge.stubs.blockCalls().length], [200, 'notdue', 0], 'top+30: notdue, no get_block');
  c.eq(edge.router.gets(KBLOCKS).length, 0, 'top+30: the blocks key is not even read');
  /* the hint far ahead is not what trips it: a blob whose newest row is fine is healed (K18), not refused */
  const hintOnly = await runJob({ seed: blockSeed({ last: NEWEST, rows: [storedRow(NEWEST)], hint: NEWEST + 31 }) });
  c.eq([hintOnly.status, hintOnly.json?.blocks], [200, 'notdue'], 'a hint at top+31 over a blob whose newest row is at top is NOT a failure');
});

await runCase('K16 job · the operator reset: an ahead hint with an empty blob is a first run', async (c) => {
  const seed = blockSeed({ last: null, hint: NEWEST + 1000 });
  c.t(!(KBLOCKS in seed) && seed[K1M].meta.lastBlock === NEWEST + 1000, 'precondition: no blocks key is seeded, the hint is 1000 above the tip');
  const j = await runJob({ seed });
  c.eq([j.status, j.json?.blocks], [200, 1], '200, blocks=1');
  c.eq(j.router.stored(KBLOCKS)?.rows.map((r) => r[0]), [NEWEST], 'the one row is the tip block');
  c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST, 'meta.lastBlock is now the tip block (the ahead hint is gone)');
  c.eq(j.stubs.blockCalls().map((x) => x.params.height), [NEWEST], 'exactly one get_block, for the tip block');
  c.eq(j.router.gets(KBLOCKS).length, 1, 'the (empty) blocks key was read (positive control: not skipped as "not due")');
});

await runCase('K17 job · an implausible jump since the newest stored row → failed', async (c) => {
  /* recorded on time: mined 20 s before it was seen */
  const onTime = (h, seen) => storedRow(h, seen).with(1, seen - 20);
  const seedAt = (gap, ageS) => blockSeed({ last: NEWEST - gap, rows: [onTime(NEWEST - gap, NOW_S - ageS)] });
  const j = await runJob({ seed: seedAt(33, 60) });
  c.eq([j.status, j.json?.error, j.json?.blocks], [500, 'block tip refused', 'failed'], 'top-33, seen 60 s ago: 500 "block tip refused", blocks=failed');
  c.eq(j.stubs.blockCalls().length, 0, 'no get_block');
  c.eq([j.router.attempts(KBLOCKS).length, j.router.attempts(KDAYS).length], [0, 0], 'nothing written for blocks or days');
  c.eq([j.router.attempts(K1M).length, j.router.stored(K1M)?.samples?.length], [1, 6], 'the 1-minute key is written with the pool minute');
  const ok = await runJob({ seed: seedAt(32, 60) });
  c.eq([ok.status, ok.json?.blocks], [200, 3], 'top-32, seen 60 s ago: 200, blocks=3');
  c.eq(ok.stubs.blockCalls().map((x) => x.params.height), [NEWEST - 31, NEWEST - 30, NEWEST - 29], 'get_block for the three heights right after the newest row, oldest first; the fees part\'s two are among them');
  /* the allowance grows with the time since the newest row was seen: one block per 30 s, rounded UP */
  const j61 = await runJob({ seed: seedAt(34, 61) });
  c.eq([j61.status, j61.json?.error], [500, 'block tip refused'], 'top-34, seen 61 s ago: refused');
  const ok61 = await runJob({ seed: seedAt(33, 61) });
  c.eq([ok61.status, ok61.json?.blocks], [200, 3], 'top-33, seen 61 s ago (allowance 30 + ceil(61/30) = 33): accepted');
  const now0 = await runJob({ seed: seedAt(31, 0) });
  c.eq([now0.status, now0.json?.error], [500, 'block tip refused'], 'top-31, seen this very second: refused (allowance 30)');
  const ok0 = await runJob({ seed: seedAt(30, 0) });
  c.eq([ok0.status, ok0.json?.blocks], [200, 3], 'top-30, seen this very second: accepted');
  /* a long outage is not a jump: an hour of 120 s blocks is 30 blocks, and the allowance for 3600 s is 30 + 120 */
  const slow = await runJob({ seed: seedAt(150, 3600) });
  c.eq([slow.status, slow.json?.blocks], [200, 3], 'top-150 after an hour away: accepted (the oldest three are recorded)');
});

await runCase('K17b job · a row recorded in a catch-up is counted from its header time, and that never buys a leap (I-06)', async (c) => {
  const row = (h, seenAgo, minedAgo) => storedRow(h, NOW_S - seenAgo).with(1, NOW_S - minedAgo);
  const at = async (gap, seenAgo, minedAgo) => {
    const j = await runJob({ seed: blockSeed({ last: NEWEST - gap, rows: [row(NEWEST - gap, seenAgo, minedAgo)] }) });
    return [j.status, j.json?.blocks, j.stubs.blockCalls().slice(0, 3).map((x) => x.params.height - (NEWEST - gap))];
  };
  const REFUSED = [500, 'failed', []], NEXT3 = [200, 3, [1, 2, 3]];
  c.eq(await at(87, 60, 10_800), NEXT3, 'a row seen a minute ago and mined three hours ago, 87 blocks behind: the next three heights');
  c.eq(await at(390, 60, 10_800), NEXT3, 'three hours allow 30 + 360 blocks: 390 behind is accepted');
  c.eq(await at(391, 60, 10_800), REFUSED, 'and 391 is refused');
  c.eq(await at(40, 60, 1261), NEXT3, 'recorded 1,201 s after it was mined: a catch-up row');
  c.eq(await at(40, 60, 1260), REFUSED, 'recorded 1,200 s after: an ordinary row, counted from `seen`');
  /* the newest row of a run dated two hours ahead: the run's earliest header time counts, and only that run's */
  const batch = async (seenOfOthers) => {
    const j = await runJob({ seed: blockSeed({ last: NEWEST - 87, rows: [row(NEWEST - 89, seenOfOthers, 7440), row(NEWEST - 88, seenOfOthers, 7320), row(NEWEST - 87, 60, 0)] }) });
    return [j.status, j.json?.blocks, j.stubs.blockCalls().slice(0, 3).map((x) => x.params.height - (NEWEST - 87))];
  };
  c.eq(await batch(60), NEXT3, 'one header two hours ahead at the end of a run of three does not stop the catch-up');
  c.eq(await batch(659), NEXT3, 'nor does a whole run dated so: the runs of the last ten minutes count too (599 s earlier)');
  c.eq(await batch(660), REFUSED, 'the header times of a run ten minutes earlier do not');
  const broken = row(NEWEST - 88, 60, 7320).with(3, -1);
  const j = await runJob({ seed: blockSeed({ last: NEWEST - 87, rows: [broken, row(NEWEST - 87, 60, 80)] }) });
  c.eq([j.status, j.json?.blocks], [500, 'failed'], 'the header time of an unusable row does not count');
  c.eq(await at(5000, 60, NOW_S), NEXT3, 'a forged header time of 0 and a tip 5,000 ahead: the next three heights, no leap to the newest 720');
  c.eq(await at(800, 96_000, 96_020), [200, 3, [81, 82, 83]], 'a day and more with no run, 800 behind: the 80 heights that no longer fit are passed over');
  c.eq(await at(720, 96_000, 96_020), NEXT3, '720 behind all fit: none is passed over');
});

await runCase('K17c job · after an outage every block gets its row, a few runs later (I-06)', async (c) => {
  /* Block h is mined at gbTime(h), one every two minutes. The record stops n blocks behind, then the job runs every minute. */
  const outage = async (n, runs, { growing = true, trouble = null } = {}) => {
    const last = NEWEST - n;
    const have = range(last - 4, last).map((h) => storedRow(h, gbTime(h) + 20));
    let seed = blockSeed({ last, rows: have, fees: last, ring: mkRing(5, NOW_S - 60) });
    let top = NEWEST;
    let done = null;
    const bad = [];
    let most = 0;
    for (let r = 1; r <= runs; r++) {
      const nowS = NOW_S + (r - 1) * 60;
      if (growing) top = NEWEST + Math.floor((nowS - NOW_S + 17) / 120);
      const rpc = trouble === null ? undefined : (m, p) => (m === 'get_block' ? trouble(r, p.height) : undefined);
      const j = await runJob({ nowMs: nowS * 1000, stubs: mkStubs({ tip: fixTip({ height: top + 1 }), ...(rpc ? { rpc } : {}) }), seed });
      seed = Object.fromEntries([K1M, KBLOCKS, KDAYS, KFEES, KATTR].map((k) => [k, j.router.stored(k)]).filter(([, v]) => v));
      if (j.status !== 200) bad.push(`run ${r}: ${j.json?.error}`);
      const own = j.stubs.blockCalls().map((x) => x.params.height);
      most = Math.max(most, own.length);
      const hs = new Set(seed[KBLOCKS].rows.map((x) => x[0]));
      if (done === null && range(Math.max(last + 1, top - 719), top).every((h) => hs.has(h))) done = r;
    }
    const rows = seed[KBLOCKS].rows.map((x) => x[0]);
    return { done, bad, most, top, rows, holes: rows.filter((h, i) => i > 0 && h !== rows[i - 1] + 1).length };
  };
  for (const [n, want] of [[3, 1], [4, 2], [8, 3]]) {
    const o = await outage(n, 4, { growing: false });
    c.eq([o.done, o.holes, o.bad], [want, 0, []], `${n} blocks missed: complete after run ${want}, no hole, no 500`);
  }
  for (const [n, runs] of [[90, 45], [200, 100]]) {
    const o = await outage(n, runs);
    c.t(o.done !== null && o.holes === 0 && o.bad.length === 0, `${n} missed and a new block every second run: nothing missing within ${runs} runs, no hole, no 500 (${show([o.done, o.holes, o.bad.slice(0, 2)])})`);
    c.t(o.most <= 5, `${n} missed: at most five get_block a run, three of the block part and two of the fees part (${o.most})`);
  }
  const day = await outage(800, 330);
  c.eq([day.rows.length, day.rows.at(-1), day.holes, day.bad], [720, day.top, 0, []], '800 missed: the record ends with its newest 720 rows, no hole, no 500');
  /* a block no node serves for a while delays the record, and leaves no hole */
  const held = await outage(8, 9, { growing: false, trouble: (r, h) => (h === NEWEST - 5 && r <= 5 ? null : undefined) });
  c.eq([held.done, held.holes, held.bad], [7, 0, []], 'a height no node serves until the sixth run: the record waits for it, then goes on');
});

await runCase('K18 job · an ahead hint heals from the blob', async (c) => {
  /* `fees: NEWEST` keeps the FEES hint honest: this case's subject is the BLOCK part (both hints ahead is N3c) */
  /* the fees record is seeded as it would stand: the fees hint AND the matching newest fee row (and nothing else) */
  const feesAtNewest = { [KFEES]: { v: 1, updatedAt: '2026-12-21T12:29:00.000Z', rows: [refRow(NEWEST, 0)] } };
  const j = await runJob({ seed: blockSeed({ last: NEWEST, rows: [storedRow(NEWEST)], hint: NEWEST + 1000, fees: NEWEST, extra: feesAtNewest }) });
  c.eq([j.status, j.json?.blocks, j.stubs.blockCalls().length], [200, 'notdue', 0], 'notdue, no get_block');
  c.eq(j.router.gets(KBLOCKS).length, 1, 'the blocks key WAS read (the hint did not decide "not due")');
  c.eq(j.router.stored(K1M)?.meta?.lastBlock, NEWEST, 'meta.lastBlock in the written 1-minute blob is the blob\'s newest height');
  c.eq(j.router.attempts(KBLOCKS).length, 0, 'the blocks blob is not rewritten');
  /* the heal must be WRITTEN even when nothing else about the minute is: the pool read gives nothing, so the 1-minute blob would otherwise stay clean */
  const quiet = await runJob({ stubs: mkStubs({ mempool: null }), seed: blockSeed({ last: NEWEST, rows: [storedRow(NEWEST)], hint: NEWEST + 1000, fees: NEWEST, extra: feesAtNewest }) });
  c.eq([quiet.json?.pool, quiet.json?.blocks], ['unavailable', 'notdue'], 'control: no pool sample this minute, blocks notdue');
  c.eq([quiet.router.attempts(K1M).length, quiet.router.stored(K1M)?.meta?.lastBlock], [1, NEWEST], 'the 1-minute blob IS rewritten, with the healed lastBlock');
});

await runCase('K19 job · the 500\'s error text names the cause', async (c) => {
  const guard = await runJob({ seed: blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)] }) });
  c.eq([guard.status, guard.json?.error, guard.json?.blocks, guard.json?.coarse, guard.json?.chain], [500, 'block tip refused', 'failed', 'notdue', 'notdue'], 'a guard trip alone: "block tip refused"');
  const rd = await runJob({ routerOpts: { getFail: (k) => k === KBLOCKS }, seed: blockSeed({ last: NEWEST - 1 }) });
  c.eq([rd.status, rd.json?.error, rd.json?.blocks], [500, 'store read failed', 'failed'], 'a KV read error on the blocks key: still "store read failed"');
  const shape = await runJob({ seed: blockSeed({ last: NEWEST - 1, rows: null, extra: { [KBLOCKS]: { v: 2, rows: [] } } }) });
  c.eq([shape.json?.error, shape.json?.blocks], ['store read failed', 'failed'], 'a wrong-shape blocks blob: "store read failed"');
  /* a guard trip in the same run as a failed coarse part keeps the old text; the per-part fields say which */
  const bothSeed = blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], extra: { [K10M]: { v: 9 } } });
  bothSeed[K1M] = mk1m(mkRing(5, NOW_S - 60), { last10m: null, lastChain: NOW_S - 60, lastBlock: NEWEST + 31 });
  const both = await runJob({ seed: bothSeed });
  c.eq([both.status, both.json?.error, both.json?.blocks, both.json?.coarse], [500, 'store read failed', 'failed', 'failed'], 'guard trip + failed coarse part: "store read failed", blocks=failed, coarse=failed');
  /* a failed chain part is a store failure too: the old text */
  const chainSeed = blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], extra: { [KCHAIN]: { v: 9 } } });
  chainSeed[K1M] = mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600, lastBlock: NEWEST + 31 });
  const withChain = await runJob({ seed: chainSeed });
  c.eq([withChain.status, withChain.json?.error, withChain.json?.blocks, withChain.json?.chain], [500, 'store read failed', 'failed', 'failed'], 'guard trip + failed chain part: "store read failed", blocks=failed, chain=failed');
  /* and a write failure outranks it */
  const wf = await runJob({ routerOpts: { setFail: (k) => k === K1M }, seed: blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)] }) });
  c.eq([wf.status, wf.json?.error, wf.json?.blocks], [500, 'store write failed', 'failed'], 'guard trip + a failed 1-minute write: "store write failed"');
  /* control: a normal run has no error field */
  const ok = await runJob({ seed: blockSeed({ last: NEWEST - 1 }) });
  c.t(ok.status === 200 && ok.json?.ok === true && !('error' in (ok.json || {})), 'control: a normal run answers 200 with no error field');
});

/* ═════════════════════════════════════════════════════════════════════════
   M · block fees, through the job (XMRIRISH-20261221-23)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('M · block fees, through the job');

const mkFees = (rows, updatedAt = '2026-12-21T12:29:00.000Z') => ({ v: 1, updatedAt, rows });

/* The row the job must write for block h whose n transactions are ftxs(h, n),
   worked out from the fixture tables (sizes, rates, tiers) and NOT from core.feeRow. */
function refRow(h, n) {
  const cnt = [0, 0, 0, 0];
  const byt = [0, 0, 0, 0];
  const rates = [];
  let fees = 0;
  let bytes = 0;
  for (let i = 0; i < n; i++) {
    const size = 1500 + 100 * (i % 7);
    const rate = TX_RATES[i % 5];
    cnt[TX_TIER[i % 5]] += 1;
    byt[TX_TIER[i % 5]] += size;
    fees += size * rate;
    bytes += size;
    rates.push(rate);
  }
  rates.sort((a, b) => a - b);
  return [h, n, fees, bytes, ...cnt, ...byt, n === 0 ? null : rates[0], n === 0 ? null : rates[Math.floor(n / 2)], n === 0 ? null : rates[n - 1], ...FIX_TIERS];
}

/* A stored state: the newest recorded block is `last`, and the fee record has caught up to `fees`
   (null = no hint). `rows` seeds the fees blob (null = no fees blob at all). */
const feeSeed = ({ last = NEWEST - 1, fees = NEWEST - 1, rows = null, extra = {}, ...rest } = {}) =>
  blockSeed({ last, fees, extra: { ...(rows === null ? {} : { [KFEES]: mkFees(rows) }), ...extra }, ...rest });
const heightsOf = (calls) => calls.map((x) => x.params.height);
const stubsFor = (counts, o = {}) => mkStubs({ ...o, rpc: blockTxs(counts, o.rpc) });
const asked = (j) => j.stubs.txCalls().map((x) => x.params.txs_hashes);

await runCase('M1 job · the first run does only the newest recorded block', async (c) => {
  const counts = { [NEWEST - 2]: 2, [NEWEST - 1]: 3, [NEWEST]: 4 };
  /* three blocks are recorded this run and there is no fee row and no hint */
  const j = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST - 3, fees: null }) });
  c.eq([j.status, j.json?.blocks, j.json?.fees], [200, 3, 1], '200, blocks=3, fees=1: one fee row');
  c.eq(heightsOf(j.stubs.blockCalls()), [NEWEST - 2, NEWEST - 1, NEWEST], 'only the block part asked for blocks (the fees part reused its answers)');
  c.eq(asked(j), [ftxs(NEWEST, 4)], 'exactly one /get_transactions, for the NEWEST block\'s transactions');
  const f = j.router.stored(KFEES);
  c.eq(f?.rows, [refRow(NEWEST, 4)], 'the fees blob holds exactly that block\'s row (the two older blocks have none, and are never back-filled)');
  c.eq([f?.v, f?.updatedAt], [1, NOW_ISO], 'v 1, updatedAt the run clock');
  c.eq(j.router.stored(K1M)?.meta?.lastFees, NEWEST, 'meta.lastFees is that height');
  c.eq(keysOf(j.router.gets()), [K1M, KBLOCKS, KATTR, KFEES], 'reads: 1m, blocks, attr, fees');
  c.eq(keysOf(j.router.sets()), [KBLOCKS, KFEES, K1M], 'writes: the blocks blob, then the fees blob, then the 1-minute blob last');
  /* an empty fees blob with no hint is the same */
  const e = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST - 3, fees: null, rows: [] }) });
  c.eq(e.router.stored(KFEES)?.rows, [refRow(NEWEST, 4)], 'an existing but empty fees blob: the same one row');
  /* one block recorded: the same row */
  const one = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST - 1, fees: null }) });
  c.eq([one.json?.fees, one.router.stored(KFEES)?.rows], [1, [refRow(NEWEST, 4)]], 'one new block, no fee row yet → that block\'s row');
  /* the very next minute does nothing */
  const j2 = await runJob({ nowMs: NOW_MS + 60_000, stubs: stubsFor(counts), seed: Object.fromEntries([K1M, KBLOCKS, KFEES].map((k) => [k, j.router.stored(k)])) });
  c.eq([j2.json?.fees, keysOf(j2.router.gets()), keysOf(j2.router.sets()), j2.stubs.rpcCalls.length + j2.stubs.httpCalls.length], ['notdue', [K1M], [K1M], 0], 'control: the next minute, same tip → fees=notdue, one read, one write, no node call');
});

await runCase('M2 job · three recorded blocks behind → the OLDEST two, oldest first', async (c) => {
  const counts = { [NEWEST - 2]: 2, [NEWEST - 1]: 3, [NEWEST]: 1 };
  const base = [refRow(NEWEST - 3, 0)];
  /* the block part records three blocks this run; the fee record is three behind */
  const j = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST - 3, fees: NEWEST - 3, rows: base }) });
  c.eq([j.json?.blocks, j.json?.fees], [3, 2], 'blocks=3, fees=2');
  c.eq(asked(j), [ftxs(NEWEST - 2, 2), ftxs(NEWEST - 1, 3)], 'the OLDEST two heights above the cursor, oldest first: block N-2 then block N-1 (block N waits for the next run)');
  c.eq(j.router.stored(KFEES)?.rows, [...base, refRow(NEWEST - 2, 2), refRow(NEWEST - 1, 3)], 'stored: the old row, then the two oldest new heights, ascending; the newest height is not yet written, never invented');
  c.eq(j.router.stored(K1M)?.meta?.lastFees, NEWEST - 1, 'meta.lastFees is the newest height written (N-1)');
  c.eq(heightsOf(j.stubs.blockCalls()), [NEWEST - 2, NEWEST - 1, NEWEST], 'no get_block beyond the block part\'s three');
  /* the next minute catches up: it writes the height that waited, and nothing else */
  const nx = await runJob({ nowMs: NOW_MS + 60_000, stubs: stubsFor(counts), seed: Object.fromEntries([K1M, KBLOCKS, KFEES].map((k) => [k, j.router.stored(k)])) });
  c.eq([nx.json?.blocks, nx.json?.fees, heightsOf(nx.stubs.blockCalls()), nx.router.stored(KFEES)?.rows.map((r) => r[0]), nx.router.stored(K1M)?.meta?.lastFees], ['notdue', 1, [NEWEST], [NEWEST - 3, NEWEST - 2, NEWEST - 1, NEWEST], NEWEST], 'the next minute: no new block, the fees cursor still lags (a pending fee height reads the fees blob), the one waiting height N is asked for and written');
  /* the blocks are already recorded (blocks=notdue) and the fee record is three behind: the fees part asks for the blocks itself, the OLDEST two */
  const k = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST, fees: NEWEST - 3, rows: base, first: NEWEST - 3 }) });
  c.eq([k.json?.blocks, k.json?.fees], ['notdue', 2], 'blocks=notdue, fees=2');
  c.eq(heightsOf(k.stubs.blockCalls()), [NEWEST - 2, NEWEST - 1], 'one get_block each for the two OLDEST heights above the cursor, oldest first');
  c.eq(asked(k), [ftxs(NEWEST - 2, 2), ftxs(NEWEST - 1, 3)], 'and their transactions in the same order');
  c.eq(k.router.stored(KFEES)?.rows.map((r) => r[0]), [NEWEST - 3, NEWEST - 2, NEWEST - 1], 'rows ascending');
  /* FEES_PER_RUN is a ceiling, not a target */
  const allOne = Object.fromEntries(range(NEWEST - 160, NEWEST).map((h) => [h, 1]));
  for (const [gap, want] of [[1, [NEWEST]], [2, [NEWEST - 1, NEWEST]], [3, [NEWEST - 2, NEWEST - 1]], [9, [NEWEST - 8, NEWEST - 7]], [150, [NEWEST - 149, NEWEST - 148]]]) {
    const g = await runJob({ stubs: stubsFor(allOne), seed: feeSeed({ last: NEWEST, fees: NEWEST - gap, rows: [refRow(NEWEST - gap, 0)], first: NEWEST - gap }) });
    c.eq(heightsOf(g.stubs.blockCalls()), want, `${gap} height(s) behind → fetch ${show(want)} (the oldest two above the cursor)`);
    c.eq(g.router.stored(KFEES)?.rows.slice(1).map((r) => r[0]), want, `${gap} behind: the rows written are those heights`);
  }
  /* the blob is authoritative, meta only a hint */
  const stale = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST, fees: NEWEST - 9, rows: [refRow(NEWEST - 1, 0)], first: NEWEST - 9 }) });
  c.eq(heightsOf(stale.stubs.blockCalls()), [NEWEST], 'meta.lastFees behind the fees blob\'s newest row: the blob wins, only the one new height is read');
  /* a stored newest row that is not a usable row: meta is the fallback, and the unusable row is never dropped */
  const junk = [refRow(NEWEST - 5, 0), [NEWEST - 3, 'x']];
  const fb = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST, fees: NEWEST - 1, rows: junk, first: NEWEST - 5 }) });
  c.eq(heightsOf(fb.stubs.blockCalls()), [NEWEST], 'an unusable newest fee row: meta.lastFees is the fallback');
  c.eq(fb.router.stored(KFEES)?.rows.slice(0, 2), junk, 'and the stored rows, the unusable one included, are never dropped or repaired');
  c.eq(fb.router.stored(KFEES)?.rows[2], refRow(NEWEST, 1), 'the new row follows them');
  /* a stored newest fee row ABOVE the block record (a corrupt or foreign row, 7 above): the cursor is that row's height whether or not the row is
     valid (the key `appendFeeRows` compares with), so there is nothing pending: the part answers notdue, asks the node for nothing, writes nothing,
     leaves the row alone, and the cursor goes to the row's height (a pending height below it would be a row the append refuses, read again every minute) */
  const ahead = [refRow(NEWEST - 5, 0), [NEWEST + 7, 'x']];
  const ah = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST, fees: NEWEST - 1, rows: ahead, first: NEWEST - 5 }) });
  c.eq([ah.status, ah.json?.blocks, ah.json?.fees], [200, 'notdue', 'notdue'], 'a damaged newest fee row 7 above the newest block: 200, blocks=notdue, fees=notdue (nothing is pending above it)');
  c.eq([ah.router.attempts(KFEES).length, ah.stubs.blockCalls().length, ah.stubs.txCalls().length], [0, 0, 0], 'a damaged newest fee row above the block record: no fees write, no get_block, no /get_transactions');
  c.eq(JSON.stringify(ah.router.stored(KFEES)?.rows), JSON.stringify(ahead), 'a damaged newest fee row above the block record: the stored rows are untouched, the damaged one included');
  c.eq(ah.router.stored(K1M)?.meta?.lastFees, NEWEST + 7, 'a damaged newest fee row above the block record: meta.lastFees is that row\'s height (the append rule itself is pinned by E10 core, appendFeeRows: a height at or below the newest stored one is never appended)');
  /* a partial run: the older height is built, the newer one's answer is short → one row, the hint is the height WRITTEN, the newer height is retried */
  const partSeed = feeSeed({ last: NEWEST, fees: NEWEST - 3, rows: base, first: NEWEST - 3 });
  const part = await runJob({ stubs: stubsFor(counts, { rpcHttp: (_p, _params, nth) => (nth === 2 ? { txs: [], status: 'OK' } : undefined) }), seed: partSeed });
  c.eq([part.json?.fees, part.router.stored(KFEES)?.rows, part.router.stored(K1M)?.meta?.lastFees], [1, [...base, refRow(NEWEST - 2, 2)], NEWEST - 2], 'partial: fees=1, only the older new row is stored, meta.lastFees is that WRITTEN height (not the newest block)');
  const next = await runJob({ nowMs: NOW_MS + 60_000, stubs: stubsFor(counts), seed: Object.fromEntries([K1M, KBLOCKS, KFEES].map((k) => [k, part.router.stored(k)])) });
  c.eq([next.json?.fees, heightsOf(next.stubs.blockCalls()), next.router.stored(KFEES)?.rows.map((r) => r[0])], [2, [NEWEST - 1, NEWEST], [NEWEST - 3, NEWEST - 2, NEWEST - 1, NEWEST]], 'the next minute retries exactly the missing heights (the one whose answer was short, and the newest) and completes the record');
  /* the ring is capped at FEES_MAX and drops from the FRONT */
  const full = Array.from({ length: core.FEES_MAX }, (_, i) => refRow(NEWEST - 1 - (core.FEES_MAX - 1) + i, 0));
  const cap = await runJob({ stubs: stubsFor(counts), seed: feeSeed({ last: NEWEST, fees: NEWEST - 1, rows: full, first: NEWEST - core.FEES_MAX }) });
  const capRows = cap.router.stored(KFEES)?.rows ?? [];
  c.eq([capRows.length, capRows[0]?.[0], capRows[capRows.length - 1]?.[0]], [240, NEWEST - 239, NEWEST], '240 stored + 1 new → 240 rows, the oldest dropped from the front');
});

await runCase('M3 job · a block of 150 transactions makes exactly two /get_transactions calls', async (c) => {
  const run = (n) => runJob({ stubs: stubsFor({ [NEWEST]: n }), seed: feeSeed() });
  const j = await run(150);
  c.eq(j.json?.fees, 1, 'fees=1');
  c.eq(j.stubs.txCalls().length, 2, 'exactly two /get_transactions calls');
  c.eq(asked(j).map((a) => a.length), [100, 50], 'batch sizes [100, 50]');
  c.eq(asked(j).flat(), ftxs(NEWEST, 150), 'the asked hashes are the block\'s, in order, each once');
  c.t(j.stubs.txCalls().every((x) => x.params.decode_as_json === true && eq(Object.keys(x.params).sort(), ['decode_as_json', 'txs_hashes'])), 'each call is { txs_hashes, decode_as_json: true } and nothing else');
  c.t(j.stubs.httpCalls.every((x) => x.path === '/get_transactions'), 'and every HTTP call is /get_transactions');
  c.eq(j.router.stored(KFEES)?.rows, [refRow(NEWEST, 150)], 'the row\'s txs is 150 and every column is the hand-built one');
  c.eq(j.router.stored(KFEES)?.rows?.[0]?.[1], 150, 'row.txs = 150');
  c.eq(j.stubs.blockCalls().length, 1, 'one get_block (the block part\'s)');
  /* the batch boundaries */
  for (const [n, want] of [[0, []], [1, [1]], [99, [99]], [100, [100]], [101, [100, 1]], [200, [100, 100]], [201, [100, 100, 1]]]) {
    const r = await run(n);
    c.eq(asked(r).map((a) => a.length), want, `${n} transaction(s) → batches ${show(want)}`);
    c.eq(r.router.stored(KFEES)?.rows?.[0]?.[1], n, `${n} transaction(s): the row says ${n}`);
  }
});

await runCase('M4 job · a block already fetched by the block part makes no second get_block', async (c) => {
  const N = NEWEST;
  /* the block part fetches N; the fees part is due for N and reuses that answer */
  const a = await runJob({ stubs: stubsFor({ [N]: 3 }), seed: feeSeed({ last: N - 1, fees: N - 1 }) });
  c.eq(heightsOf(a.stubs.blockCalls()), [N], 'exactly ONE get_block for height N across both parts');
  c.eq([a.json?.blocks, a.json?.fees, a.router.stored(KFEES)?.rows], [1, 1, [refRow(N, 3)]], 'and the fee row is built from it');
  /* the row is built from the block part's answer, not from a later one */
  let asks = 0;
  const twice = (m, p) => {
    if (m !== 'get_block' || p.height !== N) return undefined;
    asks++;
    return gbResult(N, { hashes: ftxs(N, asks === 1 ? 3 : 5) });
  };
  const b = await runJob({ stubs: mkStubs({ rpc: twice }), seed: feeSeed({ last: N - 1, fees: N - 1 }) });
  c.eq([asks, b.router.stored(KFEES)?.rows?.[0]?.[1], asked(b).flat().length], [1, 3, 3], 'the node was asked once and the row is built from that one answer (3 transactions, not 5)');
  /* positive control: a height the block part did NOT fetch costs exactly one get_block */
  const pc = await runJob({ stubs: stubsFor({ [N - 1]: 2, [N]: 3 }), seed: feeSeed({ last: N - 1, fees: N - 2 }) });
  c.eq(heightsOf(pc.stubs.blockCalls()), [N, N - 1], 'block part: N. fees part: N-1 asked once (not fetched by the block part) and N reused → each height exactly once');
  c.eq(pc.router.stored(KFEES)?.rows, [refRow(N - 1, 2), refRow(N, 3)], 'and both rows are written, oldest first');
  const pc2 = await runJob({ stubs: stubsFor({ [N]: 3 }), seed: feeSeed({ last: N, fees: N - 1, first: N - 1 }) });
  c.eq([pc2.json?.blocks, heightsOf(pc2.stubs.blockCalls())], ['notdue', [N]], 'positive control: no block part this run → the fees part asks for N itself, exactly once');
});

await runCase('M5 job · a short answer (149 of 150) → no row, lastFees unchanged', async (c) => {
  const run = (rpcHttp, n = 150) => runJob({ stubs: stubsFor({ [NEWEST]: n }, { rpcHttp }), seed: feeSeed() });
  const short2 = (_p, params, nth) => (nth === 2 ? { txs: params.txs_hashes.slice(1).map((h) => txEntry(h)), status: 'OK' } : undefined);
  const j = await run(short2);
  c.eq(j.stubs.txCalls().length, 2, 'precondition: both batches were asked (the harness saw the short answer given)');
  c.eq([j.status, j.json?.ok, j.json?.fees], [200, true, 'skipped'], '200, ok, fees=skipped');
  c.eq(j.router.attempts(KFEES).length, 0, 'the fees blob is NOT written');
  c.eq(j.router.gets(KFEES).length, 1, 'the fees blob WAS read (positive control: this is the completeness check, not a skipped branch)');
  c.eq(j.router.stored(K1M)?.meta?.lastFees, NEWEST - 1, 'meta.lastFees is unchanged (due again next minute)');
  c.eq([j.router.stored(K1M)?.samples?.length, j.router.stored(KBLOCKS)?.rows?.map((r) => r[0])], [6, [NEWEST - 1, NEWEST]], 'the pool minute and the block row are still written');
  /* the first batch short: the part stops, no second batch is asked */
  const short1 = await run((_p, params, nth) => (nth === 1 ? { txs: params.txs_hashes.slice(1).map((h) => txEntry(h)), status: 'OK' } : undefined));
  c.eq([short1.stubs.txCalls().length, short1.json?.fees, short1.router.attempts(KFEES).length], [1, 'skipped', 0], '99 of 100 in the first batch: no second call, no row');
  /* an answer that is not a list of entries at all */
  for (const [name, answer] of [['null', null], ['an empty list', { txs: [], status: 'OK' }], ['no txs key', { status: 'OK' }], ['txs not an array', { txs: 'x' }], ['txs an object', { txs: { 0: 1 } }], ['a string', 'x']]) {
    const r = await run(() => answer, 3);
    c.eq([r.json?.fees, r.router.attempts(KFEES).length, r.stubs.txCalls().length], ['skipped', 0, 1], `${name} → no row, one call`);
  }
  const thrown = await run(() => { throw new Error(`ECONNREFUSED ${HOST_B}`); }, 3);
  c.eq([thrown.status, thrown.json?.fees, thrown.router.attempts(KFEES).length], [200, 'skipped', 0], 'a thrown error → no row, still 200');
  /* more entries than were asked is not "the block's transactions" either */
  const longer = await run((_p, params) => ({ txs: [...params.txs_hashes, FTX(NEWEST, 99)].map((h) => txEntry(h)), status: 'OK' }), 3);
  c.eq([longer.json?.fees, longer.router.attempts(KFEES).length], ['skipped', 0], 'an answer with one entry too MANY → no row');
  /* the block's own count must agree: tx_hashes of 3 against num_txes 4 */
  const lie = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: ftxs(p.height, 3), numTxes: 4 }) : undefined) }), seed: feeSeed() });
  c.eq([lie.json?.fees, lie.stubs.txCalls().length, lie.router.attempts(KFEES).length], ['skipped', 0, 0], 'tx_hashes of 3 against num_txes 4 → no row and nothing asked');
  const noList = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { numTxes: 4 }) : undefined) }), seed: feeSeed() });
  c.eq([noList.json?.fees, noList.stubs.txCalls().length], ['skipped', 0], 'num_txes 4 and no tx_hashes → no row and nothing asked');
  const dup = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: [FTX(p.height, 0), FTX(p.height, 1), FTX(p.height, 0)] }) : undefined) }), seed: feeSeed() });
  c.eq([dup.json?.fees, dup.stubs.txCalls().length], ['skipped', 0], 'the block lists a transaction id twice → no row and nothing asked');
  const badId = await runJob({ stubs: mkStubs({ rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: [FTX(p.height, 0), 'not-a-txid'] }) : undefined) }), seed: feeSeed() });
  c.eq([badId.json?.fees, badId.stubs.txCalls().length], ['skipped', 0], 'a mined id that is not 64 lower-case hex characters → no row and nothing asked');
  /* the next minute, with the node answering completely, builds the row: the height was tried again */
  const retry = await runJob({ nowMs: NOW_MS + 60_000, stubs: stubsFor({ [NEWEST]: 150 }), seed: Object.fromEntries([K1M, KBLOCKS].map((k) => [k, j.router.stored(k)])) });
  c.eq([retry.json?.fees, retry.router.stored(KFEES)?.rows], [1, [refRow(NEWEST, 150)]], 'control: the retry (a full answer) builds the row, as the height was still due');
  /* positive control: the unmodified answer */
  const ok = await run(undefined);
  c.eq([ok.json?.fees, ok.router.attempts(KFEES).length, ok.stubs.txCalls().length], [1, 1, 2], 'positive control: a complete answer → fees=1, one fees write, two calls');
});

await runCase('M6 job · an answer holding a hash that was not asked for → no row', async (c) => {
  const STRANGER = TXID(999_999_999_999);
  const run = (mut, n = 5) => runJob({ stubs: stubsFor({ [NEWEST]: n }, { rpcHttp: (_p, params, nth) => { const txs = params.txs_hashes.map((h) => txEntry(h)); mut(txs, nth); return { txs, status: 'OK' }; } }), seed: feeSeed() });
  const none = async (name, mut, n) => {
    const r = await run(mut, n);
    c.eq([r.json?.fees, r.router.attempts(KFEES).length, r.router.stored(K1M)?.meta?.lastFees], ['skipped', 0, NEWEST - 1], `${name}: no row, nothing written, lastFees unchanged`);
    c.t(r.stubs.txCalls().length >= 1, `${name}: the answer WAS requested (the harness saw the call)`);
  };
  await none('one entry a stranger (same count, in this block)', (txs) => { txs[2] = txEntry(STRANGER, { block_height: NEWEST }); });
  await none('the stranger replaces the LAST entry', (txs) => { txs[4] = txEntry(STRANGER, { block_height: NEWEST }); });
  await none('the stranger replaces the FIRST entry', (txs) => { txs[0] = txEntry(STRANGER, { block_height: NEWEST }); });
  await none('an entry with no tx_hash', (txs) => { delete txs[1].tx_hash; });
  await none('an entry whose tx_hash is upper-case', (txs) => { txs[1].tx_hash = txs[1].tx_hash.toUpperCase(); });
  await none('an entry whose tx_hash is another block\'s transaction', (txs) => { txs[3] = txEntry(FTX(NEWEST - 1, 3), { block_height: NEWEST }); });
  await none('a stranger in the SECOND batch of a 150-transaction block', (txs, nth) => { if (nth === 2) txs[10] = txEntry(STRANGER, { block_height: NEWEST }); }, 150);
  await none('an asked hash of the OTHER batch delivered in the first', (txs, nth) => { if (nth === 1) txs[5] = txEntry(FTX(NEWEST, 120), { block_height: NEWEST }); }, 150);
  const ok = await run(() => {});
  c.eq([ok.json?.fees, ok.router.stored(KFEES)?.rows], [1, [refRow(NEWEST, 5)]], 'positive control: the same answer with no stranger is a row');
});

await runCase('M7 job · no tier floors this run → skipped, nothing read', async (c) => {
  const seed = () => feeSeed({ last: NEWEST - 1, fees: NEWEST - 1 });
  const ctl = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: seed() });
  c.eq([ctl.json?.fees, ctl.router.gets(KFEES).length, ctl.stubs.txCalls().length], [1, 1, 1], 'positive control: with the floors the fees part reads its key and asks for the transactions');
  const GONE = Symbol('absent');
  const noTiers = [
    ['fee_tiers null', null],
    ['fee_tiers absent', GONE],
    ['fee_tiers empty', []],
    ['fee_tiers of three', [20000, 40000, 80000]],
    ['fee_tiers of five', [20000, 40000, 80000, 320000, 1]],
    ['a NaN floor', [20000, NaN, 80000, 320000]],
    ['an Infinity floor', [20000, 40000, Infinity, 320000]],
    ['a string floor', [20000, '40000', 80000, 320000]],
    ['a null floor', [20000, 40000, 80000, null]],
    ['fee_tiers not an array', 'abcd'],
  ];
  for (const [name, tiers] of noTiers) {
    /* injected after the read, so a NaN or an Infinity reaches the job as itself (the stub's clone would turn it into null) */
    const shape = (x) => { const m = { ...x }; if (tiers === GONE) delete m.fee_tiers; else m.fee_tiers = tiers; return m; };
    const j = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), inject: { shapeMempool: shape }, seed: seed() });
    c.eq([j.status, j.json?.fees], [200, 'skipped'], `${name}: 200, fees=skipped`);
    c.eq([j.router.gets(KFEES).length, j.router.attempts(KFEES).length, j.stubs.txCalls().length], [0, 0, 0], `${name}: the fees key is not read or written, no /get_transactions`);
    c.eq(heightsOf(j.stubs.blockCalls()), [NEWEST], `${name}: no get_block beyond the block part's`);
    c.eq(j.router.stored(K1M)?.meta?.lastFees, NEWEST - 1, `${name}: meta.lastFees unchanged (due again next minute)`);
    c.t(j.json?.blocks === 1 && j.router.stored(KBLOCKS)?.rows?.length === 2, `${name}: the block part is unaffected`);
  }
  /* a pool the run could not read at all */
  for (const [name, o] of [['the pool read gives nothing', { mempool: null }], ['the pool read throws', { mempoolThrow: `down ${HOST_A}` }]]) {
    const j = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }, o), seed: seed() });
    c.eq([j.json?.pool, j.json?.fees, j.router.gets(KFEES).length, j.stubs.txCalls().length], ['unavailable', 'skipped', 0, 0], `${name}: fees=skipped, nothing read`);
  }
  /* the pool part did not run (newest sample 10 s old) */
  const recent = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST, fees: NEWEST - 1, ring: mkRing(5, NOW_S - 10) }) });
  c.eq([recent.json?.pool, recent.json?.fees, recent.router.gets(KFEES).length, recent.stubs.rpcCalls.length, recent.stubs.txCalls().length], ['recent', 'skipped', 0, 0, 0], 'the pool part did not run (fees due): fees=skipped, nothing read, no node call');
  /* with a pool that could not be LISTED but whose floors are known the part still runs: the floors are the pool sample's own r0..r3 */
  const unlisted = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }, { mempool: { ...fixPool(), pool_list: 'unavailable' } }), seed: seed() });
  c.eq([unlisted.json?.pool, unlisted.json?.fees], ['unavailable', 1], 'pool_list unavailable but four floors known: the floors are read regardless, the row is built');
});

await runCase('M8 job · a production-shaped 1-minute blob with no lastFees runs cleanly', async (c) => {
  /* exactly what the recorder writes after -22: meta { last10m, lastChain, lastBlock }, NO lastFees (and, before -25, no lastAttr and no firstBlock), and a snap */
  const prod = (lastBlock) => ({
    v: 1,
    updatedAt: '2026-12-21T12:29:00.000Z',
    samples: mkRing(5, NOW_S - 60),
    meta: { last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock },
    snap: mkSnap({ t: NOW_S - 60, height: TIP_HEIGHT, b1: [PFX(1)], rest: [] }),
  });
  c.t(!('lastFees' in prod(NEWEST).meta) && !('firstBlock' in prod(NEWEST).meta) && 'snap' in prod(NEWEST), 'precondition: the fixture has no meta.lastFees, no meta.firstBlock and has a snap');
  /* a normal minute with NO new block: the fees part has no floor yet (it is learned from the blocks blob, which this minute does not read) → skipped, nothing read, nothing asked */
  const a = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: { [K1M]: prod(NEWEST), [KBLOCKS]: mkBlocks([storedRow(NEWEST)]) } });
  c.t(a.status === 200 && a.json?.ok === true && a.thrown === null, `200 ok, nothing thrown (${a.status} ${show(a.json)})`);
  c.eq([a.json?.pool, a.json?.blocks, a.json?.fees], ['appended', 'notdue', 'skipped'], 'pool appended, blocks notdue, fees=skipped (no floor known on a minute with no new block)');
  c.eq(a.stubs.rpcCalls.length + a.stubs.httpCalls.length, 0, 'no get_block, no /get_transactions');
  c.eq(a.router.stored(KFEES), null, 'no fees blob is created');
  c.eq(a.router.stored(K1M)?.meta, { last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock: NEWEST, lastFees: null, lastAttr: null, firstBlock: null }, 'meta: nothing learned on this minute; lastFees, lastAttr and firstBlock normalised to null, the rest carried');
  c.eq(keysOf(a.router.gets()), [K1M], 'reads: the 1-minute blob only (the fees key is NOT read with no floor)');
  c.eq(keysOf(a.router.sets()), [K1M], 'writes: the 1-minute blob only');
  c.eq(a.router.stored(K1M)?.samples?.length, 6, 'and the pool minute is recorded');
  /* a run that also records three blocks learns the floor and still gives only the newest one a row (no cursor yet) */
  const b = await runJob({ stubs: stubsFor({ [NEWEST - 2]: 2, [NEWEST - 1]: 2, [NEWEST]: 3 }), seed: { [K1M]: prod(NEWEST - 3), [KBLOCKS]: mkBlocks([storedRow(NEWEST - 3)]) } });
  c.eq([b.json?.blocks, b.json?.fees, b.router.stored(KFEES)?.rows?.map((r) => r[0])], [3, 1, [NEWEST]], 'blocks=3 and fees=1: the newest recorded block only');
  c.eq(heightsOf(b.stubs.blockCalls()), [NEWEST - 2, NEWEST - 1, NEWEST], 'no get_block beyond the block part\'s');
  c.eq(b.router.stored(K1M)?.meta, { last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock: NEWEST, lastFees: NEWEST, lastAttr: null, firstBlock: NEWEST - 3 }, 'meta gains lastFees and firstBlock (the block record\'s oldest row, learned from the blob this run read), lastAttr stays null');
  /* and the next minute reads what that one wrote */
  const n = await runJob({ nowMs: NOW_MS + 60_000, stubs: stubsFor({ [NEWEST]: 3 }), seed: Object.fromEntries([K1M, KBLOCKS, KFEES].map((k) => [k, b.router.stored(k)])) });
  c.eq([n.json?.fees, keysOf(n.router.gets()), keysOf(n.router.sets()), n.stubs.rpcCalls.length + n.stubs.httpCalls.length], ['notdue', [K1M], [K1M], 0], 'the next minute: fees=notdue, one read, one write, no node call');
  /* a malformed lastFees is no hint at all: with the floor known (firstBlock) the newest recorded block alone is done */
  for (const bad of ['x', -1, 1.5, NEWEST + 0.5, null]) {
    const blob = prod(NEWEST);
    blob.meta.lastFees = bad;
    blob.meta.firstBlock = NEWEST;
    const m = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: { [K1M]: blob, [KBLOCKS]: mkBlocks([storedRow(NEWEST)]) } });
    c.eq([m.json?.fees, heightsOf(m.stubs.blockCalls())], [1, [NEWEST]], `meta.lastFees ${show(bad)} is ignored: the newest recorded block only`);
  }
  /* a malformed firstBlock is no floor at all */
  for (const bad of ['x', -1, 1.5, null]) {
    const blob = prod(NEWEST);
    blob.meta.lastFees = NEWEST - 1;
    blob.meta.firstBlock = bad;
    const m = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: { [K1M]: blob, [KBLOCKS]: mkBlocks([storedRow(NEWEST)]) } });
    c.eq([m.json?.fees, m.router.gets(KFEES).length, m.stubs.rpcCalls.length], ['skipped', 0, 0], `meta.firstBlock ${show(bad)} is ignored: no floor, fees=skipped, the fees key is not read, no node call`);
  }
});

await runCase('M9 job · a wrong-shape fees blob → failed, 500, never overwritten, pool minute and block rows written', async (c) => {
  const bads = [
    ['v: 2', { v: 2, updatedAt: null, rows: [] }],
    ['rows not an array', { v: 1, updatedAt: null, rows: {} }],
    ['rows missing', { v: 1, updatedAt: null }],
    ['an array', [1, 2, 3]],
    ['a string', 'x'],
    ['a number', 5],
  ];
  const seed = (blob) => feeSeed({ last: NEWEST - 1, fees: NEWEST - 1, extra: { [KFEES]: blob } });
  for (const [name, blob] of bads) {
    const j = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: seed(blob) });
    c.eq([j.status, j.json?.ok, j.json?.error, j.json?.fees], [500, false, 'store read failed', 'failed'], `${name}: 500, error "store read failed", fees=failed`);
    c.eq(j.router.attempts(KFEES).length, 0, `${name}: the fees key is never written`);
    c.eq(j.router.stored(KFEES), blob, `${name}: the stored blob is untouched`);
    c.eq(j.router.gets(KFEES).length, 1, `${name}: the key WAS read (positive control: this is the shape check, not a skipped branch)`);
    c.eq(j.stubs.txCalls().length, 0, `${name}: no /get_transactions`);
    c.eq(heightsOf(j.stubs.blockCalls()), [NEWEST], `${name}: no get_block beyond the block part's`);
    c.eq(j.router.stored(K1M)?.samples?.length, 6, `${name}: the pool minute is still written`);
    c.eq(j.router.stored(KBLOCKS)?.rows?.map((r) => r[0]), [NEWEST - 1, NEWEST], `${name}: the block row is still written`);
    c.eq([j.json?.blocks, j.router.stored(K1M)?.meta?.lastBlock, j.router.stored(K1M)?.meta?.lastFees], [1, NEWEST, NEWEST - 1], `${name}: meta.lastBlock advanced, meta.lastFees did not`);
  }
  /* an unreadable key is the same */
  const e = await runJob({ routerOpts: { getFail: (k) => k === KFEES }, stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST - 1, fees: NEWEST - 1 }) });
  c.eq([e.status, e.json?.error, e.json?.fees], [500, 'store read failed', 'failed'], 'a KV read error on the fees key → failed, 500 "store read failed"');
  c.eq([e.router.gets(KFEES).length, e.router.attempts(KFEES).length, e.router.stored(K1M)?.samples?.length, e.stubs.txCalls().length], [1, 0, 6, 0], 'it was read, nothing is written to it, the pool minute is, and no transaction was asked for');
  /* the error text names the failed read even when a block-tip guard tripped in the same run */
  const both = await runJob({ stubs: stubsFor({}), seed: blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], fees: NEWEST, extra: { [KFEES]: { v: 2, rows: [] } } }) });
  c.eq([both.status, both.json?.blocks, both.json?.fees, both.json?.error], [500, 'failed', 'skipped', 'block tip refused'], 'a refused block tip holds the fees part: no fees read, \'block tip refused\'');
  c.eq([both.router.gets(KFEES).length, both.router.attempts(KFEES).length], [0, 0], 'a refused block tip holds the fees part: the fees key is neither read nor written');
  const guardOnly = await runJob({ stubs: stubsFor({}), seed: blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], fees: NEWEST + 31 }) });
  c.eq([guardOnly.status, guardOnly.json?.blocks, guardOnly.json?.fees, guardOnly.json?.error], [500, 'failed', 'skipped', 'block tip refused'], 'control: the same refusal alone still says "block tip refused"');
  /* a failed fees WRITE */
  const w = await runJob({ routerOpts: { setFail: (k) => k === KFEES }, stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST - 1, fees: NEWEST - 1 }) });
  c.eq([w.status, w.json?.error, w.json?.fees], [500, 'store write failed', 'failed'], 'a fees SET failure → 500 "store write failed", fees=failed');
  c.eq([w.router.attempts(KFEES).length, w.router.stored(KFEES), w.router.stored(K1M)?.meta?.lastFees, w.router.stored(K1M)?.samples?.length], [1, null, NEWEST - 1, 6], 'the write WAS attempted, nothing is stored, meta.lastFees did not advance, the pool minute is written');
  c.eq(w.router.stored(KBLOCKS)?.rows?.map((r) => r[0]), [NEWEST - 1, NEWEST], 'and the block row (written before the fees blob) stands');
  /* control: a good blob in the same place is a row */
  const ok = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: seed(mkFees([]) ) });
  c.eq([ok.status, ok.json?.fees, ok.json?.error], [200, 1, undefined], 'control: a well-formed blob at the same position records its row');
});

await runCase('M10 job · no new block → one read, one write, no node call beyond the pool read', async (c) => {
  const j = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST, fees: NEWEST }) });
  c.eq(j.json, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0, blocks: 'notdue', audit: 0, fees: 'notdue', attr: 'notdue' }, 'response: blocks=notdue, fees=notdue, attr=notdue');
  c.eq([j.stubs.rpcCalls.length, j.stubs.httpCalls.length], [0, 0], 'no get_block, no /get_transactions, no node call of any kind');
  c.eq([j.stubs.mempoolCalls, j.stubs.tipCalls], [1, 1], 'the pool read and the tip: one each');
  c.eq(keysOf(j.router.gets()), [K1M], 'exactly ONE store read: the 1-minute blob');
  c.eq(keysOf(j.router.sets()), [K1M], 'exactly ONE store write: the 1-minute blob');
  c.eq(j.router.calls.length, 2, 'two store commands in all');
  c.eq(j.router.offKv.length, 0, 'no non-KV fetch');
  c.eq(j.router.stored(K1M)?.meta?.lastFees, NEWEST, 'meta.lastFees is carried');
  /* the hint at and above the newest block */
  /* the bound: a hint up to BLOCK_AHEAD_MAX (30) above the block record is still waited for; one further is NOT trusted for a skip (N3) */
  for (const above of [NEWEST, NEWEST + 1, NEWEST + 30]) {
    const a = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST, fees: above }) });
    c.eq([a.json?.fees, keysOf(a.router.gets()), keysOf(a.router.sets()), a.stubs.rpcCalls.length + a.stubs.httpCalls.length], ['notdue', [K1M], [K1M], 0], `meta.lastFees ${above - NEWEST === 0 ? 'at' : `${above - NEWEST} above`} the newest block: one read, one write, no node call`);
  }
  /* positive control: the same state one block behind reads the fees key and asks the node */
  const pc = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST, fees: NEWEST - 1, first: NEWEST - 1 }) });
  c.eq([pc.json?.fees, keysOf(pc.router.gets()), pc.stubs.blockCalls().length, pc.stubs.txCalls().length], [1, [K1M, KFEES], 1, 1], 'positive control: one height behind → the fees key is read, one get_block, one /get_transactions');
  /* a stale hint over a fee blob that is current: settled with ONE read, no node call, no fees write, hint corrected */
  const stale = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST, fees: NEWEST - 5, rows: [refRow(NEWEST, 3)], first: NEWEST - 5 }) });
  c.eq([stale.json?.fees, keysOf(stale.router.gets()), keysOf(stale.router.sets())], ['notdue', [K1M, KFEES], [K1M]], 'stale hint over a current blob: the fees blob is read once to settle it, only the 1-minute blob is written');
  c.eq(stale.stubs.rpcCalls.length + stale.stubs.httpCalls.length, 0, 'stale hint: no node call');
  c.eq(stale.router.stored(K1M)?.meta?.lastFees, NEWEST, 'stale hint: meta.lastFees is corrected from the blob');
  /* the same settle on a minute whose pool gave no sample (floors still known): the corrected hint is the ONLY reason to write the 1-minute blob */
  const healU = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }, { mempool: { ...fixPool(), pool_list: 'unavailable' } }), seed: feeSeed({ last: NEWEST, fees: NEWEST - 5, rows: [refRow(NEWEST, 3)], first: NEWEST - 5 }) });
  c.eq([healU.json?.pool, healU.json?.fees, keysOf(healU.router.sets()), healU.router.stored(K1M)?.meta?.lastFees], ['unavailable', 'notdue', [K1M], NEWEST], 'pool unavailable: the corrected hint is written to the 1-minute blob (and nothing else)');
  /* the fees part belongs to a run whose pool part ran */
  const recent = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST, fees: NEWEST - 3, ring: mkRing(5, NOW_S - 10) }) });
  c.eq([recent.json?.pool, recent.json?.fees, keysOf(recent.router.gets()), keysOf(recent.router.sets()), recent.stubs.rpcCalls.length + recent.stubs.httpCalls.length], ['recent', 'skipped', [K1M], [], 0], 'pool recent with fees due: the 1-minute blob is read, nothing is written, the fees key is not read, no node call');
});

await runCase('M11 job · the log line\'s new shape', async (c) => {
  const RX = /^\[record\] pool=\S+ coarse=\S+ chain=\S+ seed=\d+ ms=\d+ blocks=(\d+|notdue|skipped|failed) audit=\d+ fees=(\d+|notdue|skipped|failed) attr=(\d+|notdue|skipped|failed)$/;
  const kinds = new Map();
  const probe = async (name, o, want) => {
    const j = await runJob(o);
    const lines = recordLines(j.logs);
    c.eq(lines.length, 1, `${name}: exactly one [record] line`);
    c.t(lines.length === 1 && RX.test(lines[0]), `${name}: the line ends ...audit=<n> fees=<token> attr=<token> — ${show(lines[0])}`);
    c.eq(j.logs.length + j.warns.length + j.errors.length, 1, `${name}: nothing else printed`);
    const m = /audit=\d+ fees=(\S+) attr=\S+$/.exec(lines[0] || '');
    c.eq(m && m[1], want, `${name}: the token is ${want}`);
    c.eq(j.json?.fees, m && (/^\d+$/.test(m[1]) ? Number(m[1]) : m[1]), `${name}: the response carries the same fees`);
    if (m) kinds.set(/^\d+$/.test(m[1]) ? 'number' : m[1], true);
    const hay = [j.body, ...j.logs].join('\n');
    c.t(!hay.includes(FTX(NEWEST, 0)) && !hay.includes(HOST_A) && !hay.includes(HOST_B), `${name}: no transaction id or host in the response or the line`);
    return j;
  };
  await probe('one fee row', { stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed() }, '1');
  await probe('two fee rows', { stubs: stubsFor({ [NEWEST - 1]: 1, [NEWEST]: 3 }), seed: feeSeed({ last: NEWEST - 2, fees: NEWEST - 2 }) }, '2');
  await probe('a normal minute', { seed: feeSeed({ last: NEWEST, fees: NEWEST }) }, 'notdue');
  await probe('pool recent', { stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ ring: mkRing(5, NOW_S - 10) }) }, 'skipped');
  await probe('a short answer', { stubs: stubsFor({ [NEWEST]: 3 }, { rpcHttp: (_p, params) => ({ txs: params.txs_hashes.slice(1).map((h) => txEntry(h)) }) }), seed: feeSeed() }, 'skipped');
  await probe('an unreadable fees blob', { stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ extra: { [KFEES]: { v: 2 } } }) }, 'failed');
  await probe('a failed fees write', { routerOpts: { setFail: (k) => k === KFEES }, stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed() }, 'failed');
  c.eq([...kinds.keys()].sort(), ['failed', 'notdue', 'number', 'skipped'], 'every fees token (a number, notdue, skipped, failed) was produced and matched');
  /* the token is the LAST one on the line and the earlier tokens are untouched */
  const j = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed() });
  c.t(/ ms=\d+ blocks=1 audit=0 fees=1 attr=skipped$/.test(recordLines(j.logs)[0] || ''), `the line reads ... blocks=1 audit=0 fees=1 attr=skipped (${show(recordLines(j.logs)[0])})`);
});

await runCase('M12 job · a duplicate, an in-pool, an other-block or a fee-less entry, or a pruned half only → no row', async (c) => {
  const N = NEWEST;
  const PRUNED = 'ab'.repeat(100);
  const feeJson = (fee, extra = {}) => JSON.stringify({ version: 2, rct_signatures: { type: 6, ...(fee === undefined ? {} : { txnFee: fee }), ...extra } });
  const run = (mut) => runJob({ stubs: stubsFor({ [N]: 5 }, { rpcHttp: (_p, params) => { const txs = params.txs_hashes.map((h) => txEntry(h)); mut(txs); return { txs, status: 'OK' }; } }), seed: feeSeed() });
  const none = async (name, mut) => {
    const r = await run(mut);
    c.eq([r.status, r.json?.fees, r.router.attempts(KFEES).length, r.router.stored(K1M)?.meta?.lastFees], [200, 'skipped', 0, N - 1], `${name}: 200, no row, nothing written, lastFees unchanged`);
    c.eq(r.stubs.txCalls().length, 1, `${name}: the answer WAS requested`);
  };
  await none('a duplicate entry (entry 2 is entry 1 again)', (t) => { t[2] = { ...t[1] }; });
  await none('a duplicate of the first, placed last', (t) => { t[4] = { ...t[0] }; });
  await none('an entry still in the pool (in_pool true)', (t) => { t[2].in_pool = true; });
  await none('an entry from another block (below)', (t) => { t[2].block_height = N - 1; });
  await none('an entry from another block (above)', (t) => { t[2].block_height = N + 1; });
  await none('a missing fee (no txnFee)', (t) => { t[2].as_json = feeJson(undefined); });
  await none('a missing rct_signatures', (t) => { t[2].as_json = JSON.stringify({ version: 2 }); });
  await none('an unreadable as_json', (t) => { t[2].as_json = '{broken'; });
  await none('no as_json at all', (t) => { delete t[2].as_json; });
  await none('a negative fee', (t) => { t[2].as_json = feeJson(-5); });
  await none('a fractional fee', (t) => { t[2].as_json = feeJson(1.5); });
  await none('a string fee', (t) => { t[2].as_json = feeJson('123'); });
  await none('an unsafe fee (2^53)', (t) => { t[2].as_json = feeJson(2 ** 53); });
  await none('a null fee', (t) => { t[2].as_json = feeJson(null); });
  await none('a pruned half only (no as_hex, pruned_as_hex alone)', (t) => { delete t[2].as_hex; t[2].pruned_as_hex = PRUNED; });
  await none('a prunable half only', (t) => { delete t[2].as_hex; t[2].prunable_as_hex = PRUNED; });
  await none('an odd-length blob', (t) => { t[2].as_hex = 'abc'; });
  await none('an empty blob (size 0)', (t) => { t[2].as_hex = ''; });
  await none('a non-hex blob', (t) => { t[2].as_hex = 'zz'.repeat(100); });
  await none('an entry that is null', (t) => { t[2] = null; });
  await none('an entry that is a string', (t) => { t[2] = 'x'; });
  await none('an entry with no tx_hash', (t) => { delete t[2].tx_hash; });
  /* controls: the same answer, and a pruned entry whose two halves are both present, are rows */
  const ok = await run(() => {});
  c.eq([ok.json?.fees, ok.router.stored(KFEES)?.rows], [1, [refRow(N, 5)]], 'positive control: the unmodified answer is the hand-built row');
  const both = await run((t) => { t[2].pruned_as_hex = 'ab'.repeat(1000); t[2].prunable_as_hex = 'ab'.repeat(500); delete t[2].as_hex; });
  const want = refRow(N, 5);
  c.eq([both.json?.fees, both.router.stored(KFEES)?.rows?.[0]?.[3]], [1, want[3] - txSize(FTX(N, 2)) + 1500], 'positive control: both pruned halves present (1000 + 500 bytes) → a row whose bytes use the sum');
  const unsaid = await run((t) => { delete t[2].block_height; });
  c.eq([unsaid.json?.fees, unsaid.router.stored(KFEES)?.rows], [1, [want]], 'positive control: a node may leave out which block a transaction is in (/api/xmr/block/<ref>/weights does not take that)');
  const zero = await run((t) => { t[1].as_json = feeJson(0); });
  c.eq([zero.json?.fees, zero.router.stored(KFEES)?.rows?.[0]?.[12], zero.router.stored(KFEES)?.rows?.[0]?.[2]], [1, 0, want[2] - txFee(FTX(N, 1))], 'positive control: a fee of 0 is a real fee → a row with rate_min 0');
});

await runCase('M13 job · no hash, host or upstream text from the fees part reaches the log or the response', async (c) => {
  const NEEDLE = 'upstream-body-needle-7f3a91';
  const FIRST = FTX(NEWEST, 0);
  const needles = [FIRST, FTX(NEWEST, 1), FTX(NEWEST, 2), TXID(999_999_999_999), HOST_A, HOST_B, 'kv.stub.upstash.local', KV_URL, KV_WRITE_TOKEN, CRON_SECRET_VAL, 'ECONNREFUSED', NEEDLE];
  const leaks = (j) => {
    const hay = [j.body, ...j.logs, ...j.warns, ...j.errors].join('\n');
    return needles.filter((n) => hay.includes(n));
  };
  /* detector control: it must flag a planted needle */
  c.eq(leaks({ body: `x ${FIRST} y`, logs: [], warns: [], errors: [] }), [FIRST], 'detector control: a planted transaction id IS flagged');
  c.eq(leaks({ body: '', logs: [`see ${NEEDLE}`], warns: [], errors: [] }), [NEEDLE], 'detector control: planted upstream text in a log IS flagged');
  c.eq(leaks({ body: '', logs: [], warns: [`${HOST_B}:18081`], errors: [] }), [HOST_B], 'detector control: a planted hostname in a warning IS flagged');
  const seed = () => feeSeed();
  const scenarios = [
    ['a complete answer (the ids are in play)', { stubs: stubsFor({ [NEWEST]: 3 }) }],
    ['rpcHttp throws an error naming a host and a transaction id', { stubs: stubsFor({ [NEWEST]: 3 }, { rpcHttp: () => { throw new Error(`ECONNREFUSED ${HOST_B} ${FIRST}`); } }) }],
    ['an answer carrying upstream text in its status and an error field', { stubs: stubsFor({ [NEWEST]: 3 }, { rpcHttp: () => ({ txs: 'nope', status: NEEDLE, error: `${NEEDLE} ${HOST_B}` }) }) }],
    ['an entry carrying upstream text in as_json and extra keys', { stubs: stubsFor({ [NEWEST]: 3 }, { rpcHttp: (_p, params) => ({ txs: params.txs_hashes.map((h, i) => (i === 1 ? { ...txEntry(h), as_json: `{"error":"${NEEDLE}"`, note: NEEDLE } : txEntry(h))) }) }) }],
    ['get_block throws in the fees part', { stubs: stubsFor({}, { rpc: (m, p, n) => { if (m === 'get_block' && n >= 2) throw new Error(`ECONNREFUSED ${HOST_A} ${FIRST}`); return m === 'get_block' ? gbResult(p.height, { hashes: ftxs(p.height, 3) }) : undefined; } }), seed: feeSeed({ last: NEWEST, fees: NEWEST - 2, first: NEWEST - 2 }) }],
    ['a fees blob that is wrong-shaped and carries upstream text', { stubs: stubsFor({ [NEWEST]: 3 }), seed: feeSeed({ extra: { [KFEES]: { v: 2, rows: [], note: `${NEEDLE} ${HOST_B}` } } }) }],
    ['a fees write error', { routerOpts: { setFail: (k) => k === KFEES }, stubs: stubsFor({ [NEWEST]: 3 }) }],
  ];
  for (const [name, o] of scenarios) {
    const j = await runJob({ seed: seed(), ...o });
    const l = leaks(j);
    c.t(l.length === 0, `${name}: leaks ${show(l)} (status ${j.status}, body ${show(j.body)})`);
    c.t(j.body.length > 0 && j.json !== null, `${name}: a JSON body was actually produced (the check saw something)`);
    c.t(recordLines(j.logs).length === 1, `${name}: the [record] line is there (the check saw something)`);
  }
  /* the planted needle really was in the node's answer: the detector had something to find */
  const ctl = await runJob({ seed: seed(), stubs: stubsFor({ [NEWEST]: 3 }, { rpcHttp: () => ({ txs: 'nope', status: NEEDLE }) }) });
  c.eq(ctl.stubs.txCalls().length, 1, 'control: the planted answer WAS requested, and the fees part produced no row');
  c.eq(asked(await runJob({ seed: seed(), stubs: stubsFor({ [NEWEST]: 3 }) }))[0]?.includes(FIRST), true, 'control: the transaction id being kept out is one the part really asked for');
});

await runCase('M14 job · the 25 s start budget → skipped, nothing read', async (c) => {
  const seed = () => feeSeed({ last: NEWEST - 1, fees: NEWEST - 1 });
  const late = await runJob({ clock: jumpClock(25_000), stubs: stubsFor({ [NEWEST]: 3 }), seed: seed() });
  c.eq([late.status, late.json?.blocks, late.json?.fees], [200, 1, 'skipped'], 'elapsed 25,000 ms at the start of the part: still 200, the block part ran, fees=skipped');
  c.eq([late.router.gets(KFEES).length, late.router.attempts(KFEES).length, late.stubs.txCalls().length], [0, 0, 0], 'nothing read, nothing written, no /get_transactions');
  c.eq(heightsOf(late.stubs.blockCalls()), [NEWEST], 'no get_block beyond the block part\'s');
  c.eq(late.router.stored(K1M)?.meta?.lastFees, NEWEST - 1, 'meta.lastFees unchanged (due again next minute)');
  const edge = await runJob({ clock: jumpClock(24_999), stubs: stubsFor({ [NEWEST]: 3 }), seed: seed() });
  c.eq([edge.json?.fees, edge.router.gets(KFEES).length, edge.stubs.txCalls().length], [1, 1, 1], 'positive control: at 24,999 ms the part runs');
  /* the run's 44 s deadline is checked between batches: once it has passed, no further batch is asked */
  let late44 = false;
  const dl = await runJob({
    clock: () => 1_000_000 + (late44 ? 44_000 : 0),
    stubs: stubsFor({ [NEWEST]: 150 }, { rpcHttp: () => { late44 = true; return undefined; } }),
    seed: seed(),
  });
  c.eq([dl.stubs.txCalls().length, dl.json?.fees, dl.router.attempts(KFEES).length], [1, 'skipped', 0], 'deadline passed after the 1st batch of a 150-transaction block: the 2nd batch is never asked for, no row');
  const ctl = await runJob({ stubs: stubsFor({ [NEWEST]: 150 }), seed: seed() });
  c.eq([ctl.stubs.txCalls().length, ctl.json?.fees], [2, 1], 'control: with no deadline both batches are asked and the row is written');
  /* the same between two heights: the first row is built, the deadline passes, the second height is never asked for */
  let afterFirst = false;
  const dl3 = await runJob({
    clock: () => 1_000_000 + (afterFirst ? 44_000 : 0),
    stubs: stubsFor({ [NEWEST - 2]: 3, [NEWEST - 1]: 3 }, { rpcHttp: () => { afterFirst = true; return undefined; } }),
    seed: feeSeed({ last: NEWEST, fees: NEWEST - 3, rows: [refRow(NEWEST - 3, 0)], first: NEWEST - 3 }),
  });
  c.eq([heightsOf(dl3.stubs.blockCalls()), dl3.stubs.txCalls().length, dl3.json?.fees, dl3.router.stored(KFEES)?.rows.map((r) => r[0]), dl3.router.stored(K1M)?.meta?.lastFees], [[NEWEST - 2], 1, 1, [NEWEST - 3, NEWEST - 2], NEWEST - 2], 'deadline passed after the first height: no get_block for the second, one row written, meta.lastFees the written height');
  /* and before the first height of the part */
  let gone = false;
  const dl2 = await runJob({
    clock: () => 1_000_000 + (gone ? 44_000 : 0),
    stubs: stubsFor({}, { rpc: (m, p) => { if (m === 'get_block') { gone = p.height === NEWEST; return gbResult(p.height, { hashes: ftxs(p.height, 3) }); } return undefined; } }),
    seed: feeSeed({ last: NEWEST, fees: NEWEST - 1, first: NEWEST - 1 }),
  });
  c.eq([dl2.stubs.txCalls().length, dl2.json?.fees, dl2.router.attempts(KFEES).length], [0, 'skipped', 0], 'deadline passed once the height was fetched: no /get_transactions, no row');
});

await runCase('M15 job · a written row\'s columns are the hand-computed sums end to end', async (c) => {
  /* block N has five transactions, indices 0..4:
       size  1500 1600 1700 1800 1900     rate/B  15000 45000 90000 400000 20000     fee = size × rate
       fee   22,500,000 · 72,000,000 · 153,000,000 · 720,000,000 · 38,000,000   → 1,005,500,000 · bytes 8,500
       tier  0 (15000 < 40000) · 1 (45000) · 2 (90000) · 3 (400000) · 0 (20000)   → n [2,1,1,1] · b [3400,1600,1700,1800]
       rates ascending 15000, 20000, 45000, 90000, 400000 → min 15000 · median element 2 = 45000 · max 400000 */
  const WANT = (h) => [h, 5, 1_005_500_000, 8500, 2, 1, 1, 1, 3400, 1600, 1700, 1800, 15_000, 45_000, 400_000, 20_000, 40_000, 80_000, 320_000];
  const j = await runJob({ stubs: stubsFor({ [NEWEST]: 5 }), seed: feeSeed() });
  c.eq(j.router.stored(KFEES)?.rows, [WANT(NEWEST)], 'the stored row is the hand-computed 19-array');
  c.eq(refRow(NEWEST, 5), WANT(NEWEST), 'and the fixture\'s own reference agrees with the hand sums');
  c.t(j.router.stored(KFEES)?.rows?.every((r) => core.feeRowValid(r)), 'the stored row passes feeRowValid');
  /* the same row, served */
  const served = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: j.router.stored(KFEES) } });
  c.eq([served.status, served.json?.status, served.json?.rows], [200, 'live', [WANT(NEWEST)]], 'served by src=blockfees, unchanged');
  const keyed = Object.fromEntries(served.json.fields.map((f, i) => [f, served.json.rows[0][i]]));
  c.eq(keyed, { height: NEWEST, txs: 5, fees: 1_005_500_000, bytes: 8500, n0: 2, n1: 1, n2: 1, n3: 1, b0: 3400, b1: 1600, b2: 1700, b3: 1800, rate_min: 15_000, rate_median: 45_000, rate_max: 400_000, r0: 20_000, r1: 40_000, r2: 80_000, r3: 320_000 }, 'read by field name, every column is the hand-computed number');
  /* the tiers in the row are the ones the run's own pool read gave */
  const tiers = [10_000, 50_000, 100_000, 500_000];
  const t = await runJob({ stubs: stubsFor({ [NEWEST]: 5 }, { mempool: { ...fixPool(), fee_tiers: tiers } }), seed: feeSeed() });
  const tr = t.router.stored(KFEES)?.rows?.[0];
  /* against [10000, 50000, 100000, 500000]: 15000 → tier 0; 45000 → 0; 90000 → 1; 400000 → 2; 20000 → 0 */
  c.eq(tr, [NEWEST, 5, 1_005_500_000, 8500, 3, 1, 1, 0, 1500 + 1600 + 1900, 1700, 1800, 0, 15_000, 45_000, 400_000, ...tiers], 'with the node\'s floors [10000, 50000, 100000, 500000] the tier columns re-classify and r0..r3 carry those floors');
  /* a block with no transactions: the zero row */
  const z = await runJob({ seed: feeSeed() });
  c.eq(z.router.stored(KFEES)?.rows, [[NEWEST, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, null, null, null, 20_000, 40_000, 80_000, 320_000]], 'a block with no transactions → a row of zeros with null rates, and no /get_transactions');
  c.eq(z.stubs.httpCalls.length, 0, 'no /get_transactions was made for it');
});

/* ── fix-round-1 guards: FEES_MAX_TXS, FEES_END_MS, the ahead-hint rule, the refusal ──
   A block of n identical transactions: every one is U_SIZE bytes with fee U_FEE, so its rate
   is floor(U_FEE / U_SIZE) = 25,000 (tier 0 of FIX_TIERS) and the whole 19-array is plain
   arithmetic: fees = n × U_FEE, bytes = n × U_SIZE, one tier, min = median = max = 25,000. */
const NID = (i) => 'd'.repeat(48) + i.toString(16).padStart(16, '0'); // 64 lower-case hex, distinct per i
const nids = (n) => Array.from({ length: n }, (_, i) => NID(i));
const U_SIZE = 1500;
const U_FEE = 37_500_000;
const uEntry = (hash, h) => txEntry(hash, { as_hex: 'ab'.repeat(U_SIZE), as_json: JSON.stringify({ version: 2, rct_signatures: { type: 6, txnFee: U_FEE } }), block_height: h });
const uniformRow = (h, n) => [h, n, n * U_FEE, n * U_SIZE, n, 0, 0, 0, n * U_SIZE, 0, 0, 0, 25_000, 25_000, 25_000, ...FIX_TIERS];
/* the stubs for a chain whose every block claims n ids, answered with uniform entries of the block they were asked under */
const bigBlocks = (n) => mkStubs({
  rpc: (m, p) => (m === 'get_block' ? gbResult(p.height, { hashes: nids(n) }) : undefined),
  rpcHttp: (path, params) => (path === '/get_transactions' ? { txs: params.txs_hashes.map((h) => uEntry(h, NEWEST)), status: 'OK' } : undefined),
});

/* Virtual time: setTimeout is replaced for the duration of `fn`, and ONLY by a wrapper that arms the REAL
   timer at 1 ms (so a cleared one is genuinely cleared and never fires). When a timer does fire it moves
   `vt.elapsed` to (elapsed when armed) + its delay, and the injected clock reads `vt.elapsed`. `vt.limits`
   is each race's limit (delay + elapsed when armed); `vt.advances` counts the timers that actually fired.
   The patch is restored in a `finally`. */
async function withVirtualTime(fn) {
  const vt = { elapsed: 0, limits: [], advances: 0, clock: () => 1_000_000 + vt.elapsed };
  const realSet = globalThis.setTimeout;
  globalThis.setTimeout = (f, ms, ...a) => {
    const at = vt.elapsed;
    vt.limits.push(ms + at);
    return realSet(() => {
      vt.elapsed = Math.max(vt.elapsed, at + ms);
      vt.advances++;
      f(...a);
    }, 1);
  };
  try {
    return await fn(vt);
  } finally {
    globalThis.setTimeout = realSet;
  }
}

await runCase('N1 job · a block claiming more than FEES_MAX_TXS ids gets no row and no /get_transactions', async (c) => {
  const seed = () => feeSeed({ last: NEWEST - 1, fees: NEWEST - 1 });
  const over = await runJob({ stubs: bigBlocks(2001), seed: seed() });
  c.eq([over.status, over.json?.blocks, over.json?.fees], [200, 1, 'skipped'], '2001 ids: 200, the block part ran, fees=skipped');
  c.eq(over.stubs.txCalls().length, 0, '2001 ids: ZERO /get_transactions');
  c.eq(over.router.gets(KFEES).length, 1, '2001 ids: the fees key WAS read (positive control: the part ran and the cap stopped it)');
  c.eq(over.router.attempts(KFEES).length, 0, '2001 ids: the fees key is not written');
  c.eq(over.router.stored(K1M)?.meta?.lastFees, NEWEST, '2001 ids: the block itself cannot give a row, so it is PASSED at once: meta.lastFees moves to it (the cursor), with no row and no fees write');
  c.eq(heightsOf(over.stubs.blockCalls()), [NEWEST], '2001 ids: the only get_block is the block part\'s (the fees part reused it)');
  c.eq(over.router.stored(KBLOCKS)?.rows?.map((r) => r[0]), [NEWEST - 1, NEWEST], '2001 ids: the block row is still written');
  const ctl = await runJob({ stubs: bigBlocks(2000), seed: seed() });
  c.eq([ctl.status, ctl.json?.fees, ctl.stubs.txCalls().length], [200, 1, 20], 'control, 2000 ids: fees=1 after exactly 20 /get_transactions');
  c.eq(ctl.stubs.txCalls().every((x) => x.params.txs_hashes.length === xmr.TX_BATCH_SIZE), true, 'control: every batch asked for TX_BATCH_SIZE ids');
  c.eq(new Set(ctl.stubs.txCalls().flatMap((x) => x.params.txs_hashes)).size, 2000, 'control: all 2000 distinct ids were asked for');
  c.eq(ctl.router.stored(KFEES)?.rows, [uniformRow(NEWEST, 2000)], 'control: the stored row is the whole hand-built 19-array (2000 × 37,500,000 fees, 2000 × 1500 bytes, tier 0, rates 25,000)');
  c.eq(ctl.router.stored(K1M)?.meta?.lastFees, NEWEST, 'control: meta.lastFees advanced to the written height');
});

await runCase('N2 job · the fees part stops at FEES_END_MS, not the 44 s deadline', async (c) => {
  /* (a) the loop boundary: the clock jumps once the first of two batches has been asked for */
  const seed = () => feeSeed({ last: NEWEST - 1, fees: NEWEST - 1 });
  const at = async (elapsed) => {
    let after = false;
    return runJob({
      clock: () => 1_000_000 + (after ? elapsed : 0),
      stubs: stubsFor({ [NEWEST]: 150 }, { rpcHttp: () => { after = true; return undefined; } }),
      seed: seed(),
    });
  };
  const edge = await at(29_999);
  c.eq([edge.stubs.txCalls().length, edge.json?.fees, edge.router.stored(KFEES)?.rows], [2, 1, [refRow(NEWEST, 150)]], '29,999 ms before batch 2: both batches run and the row is written');
  const gone = await at(30_000);
  c.eq([gone.stubs.txCalls().length, gone.json?.fees, gone.router.attempts(KFEES).length], [1, 'skipped', 0], '30,000 ms before batch 2: batch 2 is never asked for, no row, fees=skipped');
  c.eq(gone.router.stored(K1M)?.meta?.lastFees, NEWEST - 1, '30,000 ms: meta.lastFees did not advance');
  /* the same boundary between two heights */
  let afterFirst = false;
  const h2 = await runJob({
    clock: () => 1_000_000 + (afterFirst ? 30_000 : 0),
    stubs: stubsFor({ [NEWEST - 2]: 3, [NEWEST - 1]: 3 }, { rpcHttp: () => { afterFirst = true; return undefined; } }),
    seed: feeSeed({ last: NEWEST, fees: NEWEST - 3, rows: [refRow(NEWEST - 3, 0)], first: NEWEST - 3 }),
  });
  c.eq([heightsOf(h2.stubs.blockCalls()), h2.json?.fees, h2.router.stored(KFEES)?.rows.map((r) => r[0])], [[NEWEST - 2], 1, [NEWEST - 3, NEWEST - 2]], '30,000 ms after the first height: no get_block for the second, one row written');

  /* (b) the race limit: a /get_transactions that never answers is cut at FEES_END_MS (virtual time, no sleeping),
     and the chain part, due in the same run, still starts (its gate is 40,000 ms) */
  const hang = () => new Promise(() => {});
  const mkSeed = () => {
    const s = blockSeed({ last: NEWEST - 1, fees: NEWEST - 1, extra: { [KCHAIN]: mkChain({ hourly: [prevRow(30)] }) } });
    s[K1M] = mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600, lastBlock: NEWEST - 1, lastFees: NEWEST - 1 });
    return s;
  };
  const patched = globalThis.setTimeout;
  const vtRun = await withVirtualTime(async (vt) => {
    const j = await runJob({ clock: vt.clock, stubs: stubsFor({ [NEWEST]: 3 }, { rpcHttp: hang }), seed: mkSeed() });
    return { j, vt };
  });
  c.t(globalThis.setTimeout === patched, 'setTimeout is restored after the virtual-time run');
  const { j, vt } = vtRun;
  c.eq([j.status, j.json?.fees, j.json?.chain], [200, 'skipped', 'appended'], 'a hung /get_transactions: fees=skipped, and the due chain part STILL ran (appended, not skipped for budget)');
  c.eq([j.stubs.txCalls().length, j.router.attempts(KFEES).length, j.router.stored(K1M)?.meta?.lastFees], [1, 0, NEWEST - 1], 'one /get_transactions asked, no fees write, meta.lastFees unchanged');
  c.eq(vt.limits.filter((l) => l === 30_000).length, 1, 'exactly ONE race was armed against FEES_END_MS (30,000 ms): the hung /get_transactions');
  c.t(vt.limits.length >= 3 && vt.limits.every((l) => l === 30_000 || l === 44_000), `every other race (the block part\'s get_block and the chain part\'s calls) is still armed against 44,000 ms (limits ${show(vt.limits)})`);
  c.eq(vt.limits.filter((l) => l === 44_000).length >= 2, true, 'at least two 44,000 ms races were armed (a block race and a chain race: the default argument holds)');
  c.eq(vt.advances, 1, 'ONE timer fired in the whole run (the hung call\'s); every race that was won had its timer cleared and never advanced virtual time');
  c.eq(vt.elapsed, 30_000, 'virtual time stopped at exactly 30,000 ms');

  /* (c) the same for a get_block the fees part must ask for itself (the block record is already current, so the block part fetched nothing) */
  const seedC = () => {
    const s = blockSeed({ last: NEWEST, fees: NEWEST - 1, extra: { [KCHAIN]: mkChain({ hourly: [prevRow(30)] }) } });
    s[K1M] = mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 60, lastChain: NOW_S - 3600, lastBlock: NEWEST, lastFees: NEWEST - 1, firstBlock: NEWEST - 1 });
    return s;
  };
  const cRun = await withVirtualTime(async (vt2) => {
    const jc = await runJob({ clock: vt2.clock, stubs: mkStubs({ rpc: (m) => (m === 'get_block' ? hang() : undefined) }), seed: seedC() });
    return { jc, vt2 };
  });
  c.eq([cRun.jc.status, cRun.jc.json?.blocks, cRun.jc.json?.fees, cRun.jc.json?.chain], [200, 'notdue', 'skipped', 'appended'], '(c) a hung get_block in the fees part: fees=skipped and the due chain part still ran');
  c.eq([cRun.jc.stubs.blockCalls().length, cRun.jc.router.attempts(KFEES).length], [1, 0], '(c) the fees part asked for its own get_block once and wrote nothing');
  c.eq([cRun.vt2.limits.filter((l) => l === 30_000).length, cRun.vt2.advances, cRun.vt2.elapsed], [1, 1, 30_000], '(c) that one race was armed against 30,000 ms, it alone fired, and virtual time stopped at 30,000');
  c.t(cRun.vt2.limits.length >= 2 && cRun.vt2.limits.every((l) => l === 30_000 || l === 44_000), `(c) every other race is 44,000-based (limits ${show(cRun.vt2.limits)})`);
});

await runCase('N3 job · a meta.lastFees far above the block record is not trusted for a skip', async (c) => {
  const stubs = () => stubsFor({ [NEWEST]: 3 });
  /* (a) hint 31 above, no fees blob: the key is read and the record restarts at the newest block */
  const a = await runJob({ stubs: stubs(), seed: feeSeed({ last: NEWEST, fees: NEWEST + 31, first: NEWEST }) });
  c.eq([a.status, a.json?.blocks, a.json?.fees], [200, 'notdue', 1], '(a) hint NEWEST+31, no fees key: blocks=notdue, fees=1');
  c.eq(a.router.gets(KFEES).length, 1, '(a) the fees key WAS read');
  c.eq(a.router.stored(KFEES)?.rows, [refRow(NEWEST, 3)], '(a) the row for NEWEST is written');
  c.eq(a.router.stored(K1M)?.meta?.lastFees, NEWEST, '(a) meta.lastFees is NEWEST (the operator reset works)');
  c.eq(a.stubs.txCalls().length, 1, '(a) one /get_transactions');
  /* (b) hint 31 above, a valid fees blob whose newest row is one block behind: NEWEST is appended */
  const b = await runJob({ stubs: stubs(), seed: feeSeed({ last: NEWEST, fees: NEWEST + 31, rows: [refRow(NEWEST - 1, 2)], first: NEWEST - 1 }) });
  c.eq([b.json?.fees, b.router.stored(KFEES)?.rows, b.router.stored(K1M)?.meta?.lastFees], [1, [refRow(NEWEST - 1, 2), refRow(NEWEST, 3)], NEWEST], '(b) hint NEWEST+31 over a blob at NEWEST-1: NEWEST is appended, fees=1, meta.lastFees NEWEST');
  /* (c) both hints ahead, an honest blocks blob, no fees blob */
  const c3 = await runJob({ stubs: stubs(), seed: blockSeed({ last: NEWEST, rows: [storedRow(NEWEST)], hint: NEWEST + 1000, fees: NEWEST + 1000 }) });
  c.eq([c3.status, c3.json?.blocks, c3.json?.fees], [200, 'notdue', 1], '(c) both hints at NEWEST+1000: blocks=notdue, fees=1');
  c.eq([c3.router.stored(K1M)?.meta?.lastBlock, c3.router.stored(K1M)?.meta?.lastFees], [NEWEST, NEWEST], '(c) meta.lastBlock and meta.lastFees are both NEWEST');
  c.eq(c3.router.stored(KFEES)?.rows, [refRow(NEWEST, 3)], '(c) the fees row for NEWEST is written');
  /* the bound itself is M10's: 30 above is still waited for (one read, no fees read) */
  const edge = await runJob({ stubs: stubs(), seed: feeSeed({ last: NEWEST, fees: NEWEST + 30 }) });
  c.eq([edge.json?.fees, edge.router.gets(KFEES).length], ['notdue', 0], 'control: 30 above is still waited for (notdue, the fees key not read)');
});

await runCase('N4 job · a fees record far above the block record is refused, loudly', async (c) => {
  /* the ahead record is reached through the BLOB on a new-block run: the hint is honest (NEWEST-1), the blob's newest row is not */
  const seedWith = (newestRow) => feeSeed({ last: NEWEST - 1, fees: NEWEST - 1, rows: [refRow(newestRow, 3)] });
  const blobBefore = (s) => JSON.stringify(s[KFEES]);
  const s31 = seedWith(NEWEST + 31);
  const a = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: s31 });
  c.eq([a.status, a.json?.error, a.json?.blocks, a.json?.fees], [500, 'block tip refused', 1, 'failed'], '(a) newest fees row at NEWEST+31: 500 "block tip refused", blocks=1, fees=failed');
  c.eq(a.router.gets(KFEES).length, 1, '(a) the fees key WAS read (positive control: the guard is inside the part)');
  c.eq([a.stubs.txCalls().length, heightsOf(a.stubs.blockCalls())], [0, [NEWEST]], '(a) no /get_transactions and no get_block beyond the block part\'s');
  c.eq([a.router.attempts(KFEES).length, JSON.stringify(a.router.stored(KFEES)) === blobBefore(s31)], [0, true], '(a) the fees key is not written and the blob is byte-identical');
  c.eq(a.router.stored(K1M)?.meta?.lastFees, NEWEST - 1, '(a) meta.lastFees is unchanged');
  c.eq([a.router.stored(K1M)?.samples?.length, a.router.stored(KBLOCKS)?.rows?.map((r) => r[0])], [6, [NEWEST - 1, NEWEST]], '(a) the pool minute and the block row are still written');
  const b = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: seedWith(NEWEST + 30) });
  c.eq([b.status, b.json?.blocks, b.json?.fees, b.json?.error], [200, 1, 'notdue', undefined], '(b) newest fees row at NEWEST+30: 200, fees=notdue');
  c.eq([b.router.stored(K1M)?.meta?.lastFees, b.router.attempts(KFEES).length, b.stubs.txCalls().length], [NEWEST + 30, 0, 0], '(b) meta.lastFees healed to NEWEST+30, nothing written to the fees key, no /get_transactions');
  c.eq(b.router.gets(KFEES).length, 1, '(b) the fees key WAS read');
  const ctl = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: seedWith(NEWEST - 1) });
  c.eq([ctl.status, ctl.json?.fees, ctl.json?.error], [200, 1, undefined], 'control: a fees blob at NEWEST-1 in the same place records its row');
});

await runCase('N5 job · the 500 text names a refusal only when every failure is a refusal', async (c) => {
  const feesAhead = (h) => ({ [KFEES]: mkFees([refRow(h, 3)]) });
  const K1MWith = (meta) => mk1m(mkRing(5, NOW_S - 60), meta);
  /* (a) fees refused + a failed coarse part: the failure a write cannot fix wins */
  const sa = blockSeed({ last: NEWEST - 1, fees: NEWEST - 1, extra: { [K10M]: { v: 9 }, ...feesAhead(NEWEST + 31) } });
  sa[K1M] = K1MWith({ last10m: null, lastChain: NOW_S - 60, lastBlock: NEWEST - 1, lastFees: NEWEST - 1 });
  const a = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: sa });
  c.eq([a.status, a.json?.error, a.json?.coarse, a.json?.fees], [500, 'store read failed', 'failed', 'failed'], '(a) fees refused + coarse failed: "store read failed"');
  c.eq(a.stubs.txCalls().length, 0, '(a) the fees part made no node call (it was the refusal, not a read error, that failed it)');
  /* (b) fees refused + a wrong-shape blocks blob: the block part's failure is a read failure */
  const sb = blockSeed({ last: NEWEST - 1, rows: null, fees: NEWEST - 5, first: NEWEST - 1, extra: { [KBLOCKS]: { v: 2, rows: [] }, ...feesAhead(NEWEST + 30) } });
  const b = await runJob({ stubs: stubsFor({ [NEWEST]: 3 }), seed: sb });
  c.eq([b.status, b.json?.blocks, b.json?.fees, b.json?.error], [500, 'failed', 'failed', 'store read failed'], '(b) fees refused + blocks failed by a wrong-shape blob: "store read failed"');
  c.eq([b.router.gets(KFEES).length, b.stubs.txCalls().length, b.router.attempts(KFEES).length], [1, 0, 0], '(b) the fees key WAS read (the refusal is what failed fees), no node call, nothing written');
  /* (c) a refused block tip skips the fees part even with a fees record far above (the part never reaches its own guard) */
  const c3 = await runJob({ stubs: stubsFor({}), seed: blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], fees: NEWEST + 10, extra: feesAhead(NEWEST + 62) }) });
  c.eq([c3.status, c3.json?.blocks, c3.json?.fees, c3.json?.error], [500, 'failed', 'skipped', 'block tip refused'], '(c) a refused block tip skips the fees part even with a fees record far above: 500 "block tip refused", fees=skipped');
  c.eq([c3.router.gets(KFEES).length, c3.stubs.rpcCalls.length + c3.stubs.httpCalls.length], [0, 0], '(c) the fees key was not read and there was no node call');
  /* (d) a fees READ failure alone is M9's ("a KV read error on the fees key": 500, 'store read failed', fees=failed).
     A fees failure beside a refused block tip can no longer happen: the refusal holds the fees part at skipped (c, N6). */
});

await runCase('N6 job · a run whose block part refused the tip does not run the fees part', async (c) => {
  /* a LYING node: get_block and /get_transactions answer for every height the test names, so a fees part that ran WOULD build rows */
  const lying = (hs) => stubsFor(Object.fromEntries(hs.map((h) => [h, 3])));
  const route = async (name, seedR, heights) => {
    const before = JSON.stringify(seedR[KFEES]);
    const r = await runJob({ stubs: lying(heights), seed: seedR });
    const hintBefore = seedR[K1M].meta.lastFees;
    c.eq([r.status, r.json?.error, r.json?.blocks, r.json?.fees], [500, 'block tip refused', 'failed', 'skipped'], `${name}: 500 "block tip refused", blocks=failed (the refusal was observed), fees=skipped`);
    c.eq([r.router.gets(KFEES).length, r.router.attempts(KFEES).length], [0, 0], `${name}: the fees key is neither read nor written`);
    c.eq([r.stubs.txCalls().length, r.stubs.rpcCalls.length, r.stubs.httpCalls.length], [0, 0, 0], `${name}: no /get_transactions, no get_block for any height, no node call at all`);
    c.eq([JSON.stringify(r.router.stored(KFEES)) === before, r.router.stored(K1M)?.meta?.lastFees], [true, hintBefore], `${name}: the fees blob is byte-identical and meta.lastFees is untouched`);
    c.eq([r.router.attempts(K1M).length, r.router.stored(K1M)?.samples?.length], [1, 6], `${name}: the pool minute is still written`);
  };
  /* (a) the stored block record more than 30 above the tip; the fees hint and row are two behind that record, so a fees part that ran would ask for two heights */
  await route('(a) stored record above the tip', blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], fees: NEWEST + 29, first: NEWEST + 29, extra: { [KFEES]: mkFees([refRow(NEWEST + 29, 3)]) } }), [NEWEST + 30, NEWEST + 31]);
  /* (b) the jump guard: the tip is far above the newest stored row; fees is TWO behind it (not level with it, which would be notdue with no read) */
  await route('(b) jump guard', blockSeed({ last: NEWEST - 200, rows: [storedRow(NEWEST - 200, NOW_S - 60).with(1, NOW_S - 80)], fees: NEWEST - 202, first: NEWEST - 202, extra: { [KFEES]: mkFees([refRow(NEWEST - 202, 3)]) } }), [NEWEST - 201, NEWEST - 200]);
  /* control: the same fees setup (a blob two behind the block record) with no refusal: the part reads its key and writes the rows */
  const ctl = await runJob({ stubs: lying([NEWEST - 1, NEWEST]), seed: feeSeed({ last: NEWEST, fees: NEWEST - 2, rows: [refRow(NEWEST - 2, 3)], first: NEWEST - 2 }) });
  c.eq([ctl.status, ctl.json?.fees, ctl.router.gets(KFEES).length, ctl.router.attempts(KFEES).length], [200, 2, 1, 1], 'control: no refusal, the fees part reads its key and writes (2 rows)');
  c.eq(ctl.router.stored(KFEES)?.rows?.map((r) => r[0]), [NEWEST - 2, NEWEST - 1, NEWEST], 'control: the rows are the old one plus the two new heights');
});

/* ═════════════════════════════════════════════════════════════════════════
   V · serving (api/feeds.js)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('V · serving');

const POOL_ENV_KEYS = ['source', 'status', 'res', 'updatedAt', 'rule', 'fields', 'samples'].sort();
const CHAIN_ENV_KEYS = ['source', 'status', 'updatedAt', 'target', 'rule', 'hourly', 'daily', 'seed'].sort();
const sortedKeys = (o) => Object.keys(o || {}).sort();

const poolBlob = () =>
  mk1m(
    [poolRowAt(NOW_S - 120, 0), poolRowAt(NOW_S - 60, 1), [NOW_S - 30, null, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], poolRowAt(NOW_S, 3), poolRowAt(NOW_S + 60, 4).slice(0, 13)],
    { last10m: NOW_S, lastChain: NOW_S },
  );
const chainBlob = (seedNext = TIP_HEIGHT) =>
  mkChain({
    hourly: [
      [NOW_S - 7200, TIP_HEIGHT - 60, 4.9e11, null, null, null],
      [NOW_S - 3600, TIP_HEIGHT - 30, 4.95e11, 3600, 30, 1.5e13],
      [NOW_S - 1800, TIP_HEIGHT - 15, 4.97e11, 1800, 15, null], // partial nulls: filtered
      [NOW_S, TIP_HEIGHT, TIP_DIFF, 3600, 30, 1.51e13],
    ],
    daily: [[NOW_S - 86400, TIP_HEIGHT - 720, 4.8e11], [NOW_S, TIP_HEIGHT, TIP_DIFF], [NOW_S, 'x', 1]],
    seedNext,
    points: [[0, 0, 1], [15000, 1_400_000_150, 2], [30000, 'bad', 3]],
    target: 120,
  });

await runCase('V1 serve · live store → envelope, store calls only', async (c) => {
  /* poolrecord 1m — with BOTH tokens set, the serving path must use the read-only one */
  const p = await runFeeds({ src: 'poolrecord' }, { seed: { [K1M]: poolBlob() }, env: { KV_REST_API_TOKEN: KV_WRITE_TOKEN } });
  c.t(p.status === 200 && p.json?.status === 'live' && p.json?.source === 'poolrecord', `poolrecord → 200 live (${p.status} ${show(p.json)?.slice(0, 80)})`);
  c.eq(sortedKeys(p.json), [...POOL_ENV_KEYS, 'first'].sort(), 'poolrecord: exact envelope keys');
  c.eq(p.json?.fields, ['t', 'height', 'b0', 'b1', 'b2', 'b3', 'n0', 'n1', 'n2', 'n3', 'r0', 'r1', 'r2', 'r3'], 'poolrecord: fields array');
  c.t(typeof p.json?.rule === 'string' && p.json.rule === core.POOL_RULE && p.json.rule.length > 0, 'poolrecord: rule string present (the core\'s)');
  c.t(p.json?.res === '1m' && p.json?.updatedAt === '2026-12-21T12:29:00.000Z', 'poolrecord: res "1m" (default) and updatedAt from the blob');
  c.t(p.json?.samples?.length === 4 && p.json.samples.every((s) => s.length === 14), `poolrecord: the malformed row is filtered, the null-height row kept (${p.json?.samples?.length} rows)`);
  c.eq(p.json?.samples?.[2]?.[1], null, 'poolrecord: a null height survives as null');
  c.eq(p.headers['cache-control'], 's-maxage=60, stale-while-revalidate=120', 'poolrecord 1m: Cache-Control exact');
  c.eq(p.router.calls.map((x) => `${x.kind}:${x.key}`), [`get:${K1M}`], 'poolrecord: exactly one KV GET of the 1m key');
  c.t(p.router.calls.every((x) => x.kind === 'get' && x.auth === `Bearer ${KV_READ_TOKEN}`), 'poolrecord: every call is a GET with the READ-ONLY token');
  c.eq([p.router.sets().length, p.router.offKv.length], [0, 0], 'poolrecord: zero SETs, zero non-KV fetches (no node, no GitHub)');
  /* chainrecord */
  const h = await runFeeds({ src: 'chainrecord' }, { seed: { [KCHAIN]: chainBlob() }, env: { KV_REST_API_TOKEN: KV_WRITE_TOKEN } });
  c.t(h.status === 200 && h.json?.status === 'live' && h.json?.source === 'chainrecord', `chainrecord → 200 live (${h.status})`);
  c.eq(sortedKeys(h.json), CHAIN_ENV_KEYS, 'chainrecord: exact envelope keys');
  c.eq(sortedKeys(h.json?.hourly), ['fields', 'samples'], 'chainrecord: hourly keys');
  c.eq(sortedKeys(h.json?.daily), ['fields', 'samples'], 'chainrecord: daily keys');
  c.eq(sortedKeys(h.json?.seed), ['complete', 'fields', 'points', 'step'], 'chainrecord: seed keys');
  c.eq(h.json?.hourly?.fields, ['t', 'height', 'difficulty', 'dt', 'nb', 'sd'], 'chainrecord: hourly fields');
  c.eq(h.json?.daily?.fields, ['t', 'height', 'difficulty'], 'chainrecord: daily fields');
  c.eq(h.json?.seed?.fields, ['height', 'timestamp', 'difficulty'], 'chainrecord: seed fields');
  c.eq(h.json?.seed?.step, 15000, 'chainrecord: seed.step');
  c.t(typeof h.json?.rule === 'string' && h.json.rule === core.CHAIN_RULE, 'chainrecord: rule string present (the core\'s)');
  c.eq(h.json?.target, 120, 'chainrecord: target from the blob');
  c.t(h.json?.hourly?.samples?.length === 3 && h.json.hourly.samples.every((r) => r.length === 6), `chainrecord: the partial-null hourly row is filtered (${h.json?.hourly?.samples?.length} rows)`);
  c.t(h.json?.daily?.samples?.length === 2, `chainrecord: the malformed daily row is filtered (${h.json?.daily?.samples?.length} rows)`);
  c.t(h.json?.seed?.points?.length === 2, `chainrecord: the malformed seed point is filtered (${h.json?.seed?.points?.length} points)`);
  c.eq(h.json?.seed?.complete, true, 'chainrecord: seed.complete true when next is past the newest block');
  c.eq(h.headers['cache-control'], 's-maxage=600, stale-while-revalidate=3600', 'chainrecord: Cache-Control exact');
  c.eq(h.router.calls.map((x) => `${x.kind}:${x.key}`), [`get:${KCHAIN}`], 'chainrecord: exactly one KV GET of the chain key');
  c.t(h.router.calls.every((x) => x.kind === 'get' && x.auth === `Bearer ${KV_READ_TOKEN}`), 'chainrecord: every call is a GET with the READ-ONLY token');
  c.eq([h.router.sets().length, h.router.offKv.length], [0, 0], 'chainrecord: zero SETs, zero non-KV fetches');
  const inc = await runFeeds({ src: 'chainrecord' }, { seed: { [KCHAIN]: chainBlob(15000) } });
  c.eq(inc.json?.seed?.complete, false, 'chainrecord: seed.complete false while heights remain');
  /* a live blob whose stored target is not a usable number is served as null, never 120 */
  for (const badTarget of [null, '120', -5, 0]) {
    const t = await runFeeds({ src: 'chainrecord' }, { seed: { [KCHAIN]: { ...chainBlob(), target: badTarget } } });
    c.t(t.status === 200 && t.json?.status === 'live', `chainrecord: stored target ${show(badTarget)} → 200 live (${t.status} ${show(t.json?.status)})`);
    c.eq(t.json?.target, null, `chainrecord: stored target ${show(badTarget)} → served target null (never 120)`);
  }
});

await runCase('V2 serve · empty store → degraded 200, s-maxage=30', async (c) => {
  const checkPool = (r, res, name) => {
    c.t(r.status === 200 && r.json?.status === 'unavailable' && r.json?.source === 'poolrecord', `${name}: 200 unavailable (${r.status} ${show(r.json)?.slice(0, 90)})`);
    c.t(r.json?.updatedAt === null && eq(r.json?.samples, []) && r.json?.res === res, `${name}: updatedAt null, samples [], res ${res}`);
    c.eq(r.json?.fields, [...core.POOL_FIELDS], `${name}: fields still stated`);
    c.eq(r.headers['cache-control'], 's-maxage=30', `${name}: Cache-Control s-maxage=30`);
    c.eq(r.router.offKv.length + r.router.sets().length, 0, `${name}: no node call, no write`);
  };
  const checkChain = (r, name) => {
    c.t(r.status === 200 && r.json?.status === 'unavailable' && r.json?.source === 'chainrecord', `${name}: 200 unavailable (${r.status} ${show(r.json)?.slice(0, 90)})`);
    c.t(r.json?.updatedAt === null && r.json?.target === null && eq(r.json?.hourly?.samples, []) && eq(r.json?.daily?.samples, []) && eq(r.json?.seed?.points, []) && r.json?.seed?.complete === false, `${name}: empty series, target null, complete false`);
    c.eq(r.json?.seed?.step, 15000, `${name}: seed.step stated`);
    c.eq(r.headers['cache-control'], 's-maxage=30', `${name}: Cache-Control s-maxage=30`);
    c.eq(r.router.offKv.length + r.router.sets().length, 0, `${name}: no node call, no write`);
  };
  const p = await runFeeds({ src: 'poolrecord' });
  c.t(p.router.gets(K1M).length === 1, 'poolrecord empty: the store WAS read (positive control)');
  checkPool(p, '1m', 'poolrecord empty');
  checkPool(await runFeeds({ src: 'poolrecord', res: '10m' }), '10m', 'poolrecord 10m empty');
  const ch = await runFeeds({ src: 'chainrecord' });
  c.t(ch.router.gets(KCHAIN).length === 1, 'chainrecord empty: the store WAS read (positive control)');
  checkChain(ch, 'chainrecord empty');
  /* a KV error is the same answer */
  checkPool(await runFeeds({ src: 'poolrecord' }, { routerOpts: { getFail: true } }), '1m', 'poolrecord KV error');
  checkChain(await runFeeds({ src: 'chainrecord' }, { routerOpts: { getFail: true } }), 'chainrecord KV error');
  /* unconfigured and wrong-shape too */
  const noenv = { KV_REST_API_URL: undefined, KV_REST_API_READ_ONLY_TOKEN: undefined };
  checkPool(await runFeeds({ src: 'poolrecord' }, { env: noenv }), '1m', 'poolrecord unconfigured');
  checkChain(await runFeeds({ src: 'chainrecord' }, { env: noenv }), 'chainrecord unconfigured');
  checkPool(await runFeeds({ src: 'poolrecord' }, { seed: { [K1M]: { v: 2, samples: [] } } }), '1m', 'poolrecord wrong shape');
  checkChain(await runFeeds({ src: 'chainrecord' }, { seed: { [KCHAIN]: { v: 1, hourly: {}, daily: [], seed: {} } } }), 'chainrecord wrong shape');
});

await runCase('V3 serve · unknown query key → 400', async (c) => {
  for (const q of [
    { src: 'poolrecord', foo: '1' },
    { src: 'chainrecord', foo: '1' },
    { src: 'chainrecord', res: '1m' },
    { src: 'poolrecord', n: '5' },
    { src: 'chainrecord', n: '5' },
  ]) {
    const r = await runFeeds(q, { seed: { [K1M]: poolBlob(), [KCHAIN]: chainBlob() } });
    c.t(r.status === 400 && r.json?.error === 'unknown parameter', `${show(q)} → 400 unknown parameter (${r.status} ${show(r.json)})`);
    c.eq(r.router.calls.length, 0, `${show(q)}: zero fetches`);
  }
  const ok = await runFeeds({ src: 'poolrecord', res: '1m' }, { seed: { [K1M]: poolBlob() } });
  c.t(ok.status === 200 && ok.router.calls.length === 1, 'control: src=poolrecord&res=1m is accepted and reads the store');
});

await runCase('V4 serve · unknown res → 400', async (c) => {
  for (const res of ['2m', '1M', '', '10M', '1m ', 'ECHOME-xyz', ['1m', '10m']]) {
    const r = await runFeeds({ src: 'poolrecord', res }, { seed: { [K1M]: poolBlob(), [K10M]: mk10m([poolRowAt(NOW_S, 0)]) } });
    c.t(r.status === 400 && eq(r.json, { error: 'unknown res' }), `res=${show(res)} → 400 { error: "unknown res" } (${r.status} ${show(r.json)})`);
    c.eq(r.router.calls.length, 0, `res=${show(res)}: zero fetches`);
    const needle = Array.isArray(res) ? '10m' : res;
    c.t(!r.body.includes('ECHOME') && (needle === '' || needle === '1m ' || !r.body.includes(needle)), `res=${show(res)}: the body echoes no input`);
  }
});

await runCase('V5 serve · res=10m reads the 10-minute key', async (c) => {
  const blob10 = mk10m([poolRowAt(NOW_S - 600, 0), poolRowAt(NOW_S, 1)]);
  const r = await runFeeds({ src: 'poolrecord', res: '10m' }, { seed: { [K1M]: poolBlob(), [K10M]: blob10 } });
  c.t(r.status === 200 && r.json?.status === 'live' && r.json?.res === '10m', `res=10m → 200 live res 10m (${r.status} ${show(r.json)?.slice(0, 90)})`);
  c.eq(r.router.calls.map((x) => `${x.kind}:${x.key}`), [`get:${K10M}`], 'exactly one KV GET, of xmri:record:pool:10m:v1');
  c.eq(r.json?.samples, blob10.samples, 'the served samples are the 10m blob\'s');
  c.eq(r.headers['cache-control'], 's-maxage=300, stale-while-revalidate=1200', 'Cache-Control for 10m exact');
  c.eq(sortedKeys(r.json), POOL_ENV_KEYS, '10m envelope keys');
  c.t(r.router.sets().length === 0 && r.router.offKv.length === 0, '10m: no SET, no non-KV fetch');
  const d = await runFeeds({ src: 'poolrecord' }, { seed: { [K1M]: poolBlob(), [K10M]: blob10 } });
  c.eq(d.router.calls.map((x) => x.key), [K1M], 'default (no res) reads the 1m key');
  const e = await runFeeds({ src: 'poolrecord', res: '1m' }, { seed: { [K1M]: poolBlob(), [K10M]: blob10 } });
  c.eq(e.router.calls.map((x) => x.key), [K1M], 'res=1m reads the 1m key');
});

await runCase('V6 serve · the existing sources still answer (src list intact)', async (c) => {
  c.t(Array.isArray(feedsHandler.VALID_SRCS) && feedsHandler.VALID_SRCS.includes('poolrecord') && feedsHandler.VALID_SRCS.includes('chainrecord') && feedsHandler.VALID_SRCS.includes('codebase'), `VALID_SRCS lists the two new sources beside codebase — ${show(feedsHandler.VALID_SRCS)}`);
  const r = await runFeeds({ src: 'nope' });
  c.t(r.status === 400 && r.json?.error === 'unknown src' && r.router.calls.length === 0, 'an unknown src is still 400 with zero fetches');
});


/* ═════════════════════════════════════════════════════════════════════════
   W · serving the block record (api/feeds.js ?src=blockrecord)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('W · serving the block record');

const BLOCK_ENV_KEYS = ['source', 'status', 'updatedAt', 'rule', 'fields', 'rows', 'day', 'days'].sort();
const dayRow = (date, blocks = 3) => [date, blocks, 12, 90_000, 1_800_000_000_000, 100, 200, 300, 400, 2, 6, 4, 2, 1, 1];
const wRows = () => [
  expRow(NEWEST - 2),
  expRow(NEWEST - 1, { txs: 3, tail: [3, 1, 2, 1, 1, 60] }),
  expRow(NEWEST, { tail: [2, 2, 0, null, null, 30] }),
];
const blocksBlobW = () => ({
  v: 1,
  updatedAt: '2026-12-21T12:29:00.000Z',
  rows: [
    ...wRows(),
    expRow(NEWEST).slice(0, 13), // 13 entries: filtered
    ['x', ...expRow(NEWEST).slice(1)], // a string height: filtered
    [...expRow(NEWEST).slice(0, 8), 5, 3, 3, 1, 1, 60], // matched + left_out != projected: filtered
  ],
  day: dayRow('2026-12-21', 3),
});
const daysBlobW = () => ({ v: 1, updatedAt: '2026-12-21T00:05:00.000Z', rows: [dayRow('2026-12-19', 700), dayRow('2026-12-20', 720), ['2026-12-18', 'x'], dayRow('bad-date')] });

await runCase('W1 serve · blockrecord live envelope with store calls only', async (c) => {
  const r = await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocksBlobW(), [KDAYS]: daysBlobW() }, env: { KV_REST_API_TOKEN: KV_WRITE_TOKEN } });
  c.t(r.status === 200 && r.json?.status === 'live' && r.json?.source === 'blockrecord', `blockrecord → 200 live (${r.status} ${show(r.json)?.slice(0, 90)})`);
  c.eq(sortedKeys(r.json), BLOCK_ENV_KEYS, 'exact envelope keys');
  c.eq(r.json?.updatedAt, '2026-12-21T12:29:00.000Z', 'updatedAt from the blocks blob');
  c.eq(r.json?.fields, ['height', 'timestamp', 'seen', 'weight', 'txs', 'reward', 'difficulty', 'payouts', 'projected', 'matched', 'left_out', 'pulled', 'unseen', 'age'], 'fields: the 14 names');
  c.eq(r.json?.rule, [...core.BLOCK_RULE], 'rule: the core\'s four strings');
  c.t(Array.isArray(r.json?.rule) && r.json.rule.length === 4, 'rule is an array of four');
  c.eq(r.json?.rows, wRows(), 'rows: the three valid rows, the three malformed ones filtered, order kept');
  c.eq(sortedKeys(r.json?.day), ['current', 'fields'], 'day keys');
  c.eq(r.json?.day?.fields, [...core.DAY_FIELDS], 'day.fields: the 15 names');
  c.eq(r.json?.day?.current, dayRow('2026-12-21', 3), 'day.current: the unfinished day');
  c.eq(sortedKeys(r.json?.days), ['fields', 'rows'], 'days keys');
  c.eq(r.json?.days?.fields, [...core.DAY_FIELDS], 'days.fields: the 15 names');
  c.eq(r.json?.days?.rows, [dayRow('2026-12-19', 700), dayRow('2026-12-20', 720)], 'days.rows: the two valid days, the malformed two filtered');
  c.eq(r.headers['cache-control'], 's-maxage=60, stale-while-revalidate=300', 'Cache-Control exact');
  c.eq(r.router.calls.map((x) => `${x.kind}:${x.key}`), [`get:${KBLOCKS}`, `get:${KDAYS}`], 'exactly two KV GETs: the blocks key then the days key');
  c.t(r.router.calls.every((x) => x.kind === 'get' && x.auth === `Bearer ${KV_READ_TOKEN}`), 'every call is a GET with the READ-ONLY token (the write token is also set)');
  c.eq([r.router.sets().length, r.router.offKv.length], [0, 0], 'zero SETs, zero non-KV fetches (no node, no GitHub)');
  /* a malformed current day is served as null, the rest live */
  const bad = blocksBlobW();
  bad.day = ['2026-12-21'];
  const t = await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: { ...bad, day: undefined }, [KDAYS]: daysBlobW() } });
  c.eq([t.json?.status, t.json?.day?.current, t.json?.rows?.length], ['live', null, 3], 'no current day → day.current null, rows live');
  /* an empty rows array is live and empty, not degraded */
  const e = await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: { v: 1, updatedAt: null, rows: [], day: null }, [KDAYS]: { v: 1, updatedAt: null, rows: [] } } });
  c.eq([e.json?.status, e.json?.rows, e.json?.updatedAt, e.json?.days?.rows], ['live', [], null, []], 'a stored empty blob is live with no rows and updatedAt null');
  c.eq(e.headers['cache-control'], 's-maxage=60, stale-while-revalidate=300', 'and carries the live Cache-Control');
});

await runCase('W2 serve · blockrecord empty → degraded 200', async (c) => {
  const check = (r, name) => {
    c.t(r.status === 200 && r.json?.status === 'unavailable' && r.json?.source === 'blockrecord', `${name}: 200 unavailable (${r.status} ${show(r.json)?.slice(0, 90)})`);
    c.eq(sortedKeys(r.json), BLOCK_ENV_KEYS, `${name}: the same envelope keys`);
    c.t(r.json?.updatedAt === null && eq(r.json?.rows, []) && r.json?.day?.current === null && eq(r.json?.days?.rows, []), `${name}: updatedAt null, rows [], day.current null, days.rows []`);
    c.eq([r.json?.fields, r.json?.day?.fields, r.json?.days?.fields], [[...core.BLOCK_FIELDS], [...core.DAY_FIELDS], [...core.DAY_FIELDS]], `${name}: field names still stated`);
    c.eq(r.json?.rule, [...core.BLOCK_RULE], `${name}: rule still stated`);
    c.eq(r.headers['cache-control'], 's-maxage=30', `${name}: Cache-Control s-maxage=30`);
    c.eq(r.router.offKv.length + r.router.sets().length, 0, `${name}: no node call, no write`);
    c.eq(r.router.gets(KDAYS).length, 0, `${name}: the days key is NOT read`);
  };
  const daysAround = { [KDAYS]: daysBlobW() }; // a readable days blob that must stay unread
  const empty = await runFeeds({ src: 'blockrecord' }, { seed: daysAround });
  c.eq(empty.router.gets(KBLOCKS).length, 1, 'empty: the blocks key WAS read (positive control)');
  check(empty, 'empty store');
  const kv = await runFeeds({ src: 'blockrecord' }, { seed: { ...daysAround, [KBLOCKS]: blocksBlobW() }, routerOpts: { getFail: (k) => k === KBLOCKS } });
  c.eq(kv.router.gets(KBLOCKS).length, 1, 'KV error: the blocks key was read (and failed)');
  check(kv, 'KV error');
  const noenv = await runFeeds({ src: 'blockrecord' }, { seed: daysAround, env: { KV_REST_API_URL: undefined, KV_REST_API_READ_ONLY_TOKEN: undefined } });
  check(noenv, 'unconfigured');
  for (const [name, blob] of [
    ['v: 2', { v: 2, rows: [] }], ['rows not an array', { v: 1, rows: {} }], ['a malformed day', { v: 1, rows: [], day: [1, 2] }],
    ['an array', [1, 2, 3]], ['a string', 'x'],
  ]) {
    const w = await runFeeds({ src: 'blockrecord' }, { seed: { ...daysAround, [KBLOCKS]: blob } });
    c.eq(w.router.gets(KBLOCKS).length, 1, `${name}: the blocks key was read`);
    check(w, `wrong shape (${name})`);
  }
  /* control: the same readable days blob is read once the blocks blob is good */
  const good = await runFeeds({ src: 'blockrecord' }, { seed: { ...daysAround, [KBLOCKS]: blocksBlobW() } });
  c.eq([good.json?.status, good.router.gets(KDAYS).length], ['live', 1], 'control: with a good blocks blob the days key is read and the envelope is live');
});

await runCase('W3 serve · blockrecord unknown key → 400', async (c) => {
  for (const q of [
    { src: 'blockrecord', foo: '1' },
    { src: 'blockrecord', res: '1m' },
    { src: 'blockrecord', n: '5' },
    { src: 'blockrecord', handle: 'x' },
    { src: 'blockrecord', day: '2026-12-21' },
  ]) {
    const r = await runFeeds(q, { seed: { [KBLOCKS]: blocksBlobW(), [KDAYS]: daysBlobW() } });
    c.t(r.status === 400 && r.json?.error === 'unknown parameter', `${show(q)} → 400 unknown parameter (${r.status} ${show(r.json)})`);
    c.eq(r.router.calls.length, 0, `${show(q)}: zero fetches`);
    c.t(!r.body.includes('foo') || !/foo/.test(String(r.json?.error)), `${show(q)}: nothing echoed`);
  }
  const ok = await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocksBlobW(), [KDAYS]: daysBlobW() } });
  c.t(ok.status === 200 && ok.router.calls.length === 2, 'control: src=blockrecord alone is accepted and reads the store');
  c.t(feedsHandler.VALID_SRCS.includes('blockrecord'), `blockrecord is in VALID_SRCS (${show(feedsHandler.VALID_SRCS)})`);
});

await runCase('W4 serve · days unreadable → rows still live', async (c) => {
  const check = (r, name, cc = 's-maxage=30') => {
    c.t(r.status === 200 && r.json?.status === 'live', `${name}: 200 live (${r.status} ${show(r.json?.status)})`);
    c.eq(r.json?.rows, wRows(), `${name}: the block rows are served`);
    c.eq(r.json?.day?.current, dayRow('2026-12-21', 3), `${name}: day.current is served`);
    c.eq(r.json?.days?.rows, [], `${name}: days.rows is []`);
    c.eq(r.json?.days?.fields, [...core.DAY_FIELDS], `${name}: days.fields still stated`);
    c.eq(r.headers['cache-control'], cc, `${name}: the live Cache-Control`);
    c.eq(r.router.gets(KDAYS).length, 1, `${name}: the days key WAS read (positive control)`);
    c.eq(r.router.sets().length + r.router.offKv.length, 0, `${name}: no write, no non-KV fetch`);
  };
  const blocks = { v: 1, updatedAt: '2026-12-21T12:29:00.000Z', rows: wRows(), day: dayRow('2026-12-21', 3) };
  check(await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks }, routerOpts: { getFail: (k) => k === KDAYS } }), 'days KV error');
  check(await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks } }), 'days absent', 's-maxage=60, stale-while-revalidate=300');
  check(await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks, [KDAYS]: { v: 2, rows: [dayRow('2026-12-19')] } } }), 'days wrong shape (v: 2)');
  check(await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks, [KDAYS]: { v: 1, rows: 'x' } } }), 'days wrong shape (rows a string)');
  check(await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks, [KDAYS]: [dayRow('2026-12-19')] } }), 'days an array');
  const ok = await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks, [KDAYS]: { v: 1, rows: [dayRow('2026-12-19')] } } });
  c.eq(ok.json?.days?.rows, [dayRow('2026-12-19')], 'control: a readable days blob is served');
  c.eq(ok.headers['cache-control'], 's-maxage=60, stale-while-revalidate=300', 'control: a readable days blob gets the full live Cache-Control');
});

await runCase('W5 serve · an EMPTY days key is not degraded', async (c) => {
  const blocks = { v: 1, updatedAt: '2026-12-21T12:29:00.000Z', rows: wRows(), day: dayRow('2026-12-21', 3) };
  const r = await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks } });
  c.t(r.status === 200 && r.json?.status === 'live', `200 live (${r.status} ${show(r.json?.status)})`);
  c.eq(r.json?.days?.rows, [], 'days.rows is []');
  c.eq(r.json?.rows, wRows(), 'the block rows are served');
  c.eq(r.headers['cache-control'], 's-maxage=60, stale-while-revalidate=300', 'Cache-Control is exactly the full live value (a clean "no day has finished yet")');
  c.eq([r.router.gets(KBLOCKS).length, r.router.gets(KDAYS).length, r.router.sets().length], [1, 1, 0], 'one GET per key, no write');
  /* control: the same blocks with an unreadable days key IS cached short (W4) */
  const bad = await runFeeds({ src: 'blockrecord' }, { seed: { [KBLOCKS]: blocks }, routerOpts: { getFail: (k) => k === KDAYS } });
  c.eq(bad.headers['cache-control'], 's-maxage=30', 'control: an unreadable days key is cached at s-maxage=30');
});

/* ═════════════════════════════════════════════════════════════════════════
   Z · serving the block fees (api/feeds.js ?src=blockfees)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('Z · serving block fees');

const FEE_ENV_KEYS = ['source', 'status', 'updatedAt', 'rule', 'fields', 'rows'].sort();
const FEE_FIELD_NAMES = ['height', 'txs', 'fees', 'bytes', 'n0', 'n1', 'n2', 'n3', 'b0', 'b1', 'b2', 'b3', 'rate_min', 'rate_median', 'rate_max', 'r0', 'r1', 'r2', 'r3'];
const zRows = () => [refRow(NEWEST - 2, 0), refRow(NEWEST - 1, 5), refRow(NEWEST, 150)];
const zBad = () => [
  refRow(NEWEST, 5).slice(0, 18), // 18 entries: filtered
  ['x', ...refRow(NEWEST, 5).slice(1)], // a string height: filtered
  [NEWEST, 5, 1_005_500_000, 8500, 2, 1, 1, 2, 3400, 1600, 1700, 1800, 15_000, 45_000, 400_000, 20_000, 40_000, 80_000, 320_000], // n0..n3 add to 6, not 5: filtered
  [NEWEST, 5, 1_005_500_000, 8500, 2, 1, 1, 1, 3400, 1600, 1700, 1800, 500_000, 45_000, 400_000, 20_000, 40_000, 80_000, 320_000], // rate_min above rate_median: filtered
];
const feesBlobZ = () => ({ v: 1, updatedAt: '2026-12-21T12:29:00.000Z', rows: [...zRows(), ...zBad()] });
const FEE_DEGRADED = () => ({ source: 'blockfees', status: 'unavailable', updatedAt: null, rule: [...core.FEE_RULE], fields: [...FEE_FIELD_NAMES], rows: [] });

await runCase('Z1 serve · blockfees live envelope with store calls only', async (c) => {
  const r = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: feesBlobZ(), [KBLOCKS]: mkBlocks([storedRow(NEWEST)]) }, env: { KV_REST_API_TOKEN: KV_WRITE_TOKEN } });
  c.t(r.status === 200 && r.json?.status === 'live' && r.json?.source === 'blockfees', `blockfees → 200 live (${r.status} ${show(r.json)?.slice(0, 90)})`);
  c.eq(sortedKeys(r.json), FEE_ENV_KEYS, 'exact envelope keys');
  c.eq(r.json?.updatedAt, '2026-12-21T12:29:00.000Z', 'updatedAt from the blob');
  c.eq(r.json?.fields, FEE_FIELD_NAMES, 'fields: the 19 names');
  c.eq(r.json?.rule, [...core.FEE_RULE], 'rule: the core\'s four strings');
  c.t(Array.isArray(r.json?.rule) && r.json.rule.length === 4 && r.json.rule.every((x) => typeof x === 'string'), 'rule is an array of four strings');
  c.eq(r.json?.rows, zRows(), 'rows: the three valid rows, the four malformed ones filtered, order kept');
  c.eq(r.headers['cache-control'], 's-maxage=60, stale-while-revalidate=300', 'Cache-Control exact');
  c.eq(r.router.calls.map((x) => `${x.kind}:${x.key}`), [`get:${KFEES}`], 'exactly one KV GET, of the fees key (and of no other key)');
  c.t(r.router.calls.every((x) => x.kind === 'get' && x.auth === `Bearer ${KV_READ_TOKEN}`), 'every call is a GET with the READ-ONLY token (the write token is also set)');
  c.eq([r.router.sets().length, r.router.offKv.length], [0, 0], 'zero SETs, zero non-KV fetches (no node, no GitHub)');
  c.eq(r.body.includes(KV_WRITE_TOKEN) || r.body.includes(KV_READ_TOKEN), false, 'no token in the body');
  /* an empty rows array is live and empty, not degraded; a non-string updatedAt is null */
  const e = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: { v: 1, updatedAt: 5, rows: [] } } });
  c.eq([e.json?.status, e.json?.rows, e.json?.updatedAt, e.headers['cache-control']], ['live', [], null, 's-maxage=60, stale-while-revalidate=300'], 'a stored empty blob is live with no rows, a non-string updatedAt is null, and it carries the live Cache-Control');
  /* every row filtered is still a live envelope, not degraded */
  const allBad = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: { v: 1, updatedAt: null, rows: zBad() } } });
  c.eq([allBad.json?.status, allBad.json?.rows], ['live', []], 'a blob of only malformed rows is live and empty (the shape is right; the rows are filtered)');
  /* the feed never reads the other keys */
  c.eq(r.router.gets(KBLOCKS).length + r.router.gets(K1M).length + r.router.gets(KDAYS).length, 0, 'the block record, the days and the 1-minute blob are not read');
});

await runCase('Z2 serve · blockfees empty → degraded 200, s-maxage=30', async (c) => {
  const check = (r, name) => {
    c.t(r.status === 200 && r.json?.status === 'unavailable' && r.json?.source === 'blockfees', `${name}: 200 unavailable (${r.status} ${show(r.json)?.slice(0, 90)})`);
    c.eq(r.json, FEE_DEGRADED(), `${name}: exactly the degraded shape — source, status unavailable, updatedAt null, rule, the 19 fields, rows []`);
    c.eq(sortedKeys(r.json), FEE_ENV_KEYS, `${name}: the same envelope keys`);
    c.eq(r.headers['cache-control'], 's-maxage=30', `${name}: Cache-Control s-maxage=30`);
    c.eq(r.router.offKv.length + r.router.sets().length, 0, `${name}: no node call, no write`);
  };
  const empty = await runFeeds({ src: 'blockfees' });
  c.eq(empty.router.gets(KFEES).length, 1, 'empty: the fees key WAS read (positive control)');
  check(empty, 'empty store');
  const noenv = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: feesBlobZ() }, env: { KV_REST_API_URL: undefined, KV_REST_API_READ_ONLY_TOKEN: undefined } });
  check(noenv, 'unconfigured');
  c.eq(noenv.router.calls.length, 0, 'unconfigured: no fetch at all');
  /* control: the same store with the blob in it is live */
  const good = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: feesBlobZ() } });
  c.eq([good.json?.status, good.headers['cache-control']], ['live', 's-maxage=60, stale-while-revalidate=300'], 'control: with a good blob the same call is live at the full TTL');
});

await runCase('Z3 serve · blockfees unknown key → 400', async (c) => {
  for (const q of [
    { src: 'blockfees', foo: '1' },
    { src: 'blockfees', n: '5' },
    { src: 'blockfees', res: '1m' },
    { src: 'blockfees', handle: 'x' },
    { src: 'blockfees', repo: 'a/b' },
    { src: 'blockfees', height: '3299999' },
  ]) {
    const r = await runFeeds(q, { seed: { [KFEES]: feesBlobZ() } });
    c.t(r.status === 400 && r.json?.error === 'unknown parameter', `${show(q)} → 400 unknown parameter (${r.status} ${show(r.json)})`);
    c.eq(r.router.calls.length, 0, `${show(q)}: zero fetches`);
    c.t(!r.body.includes('foo') && !r.body.includes('3299999'), `${show(q)}: nothing echoed`);
  }
  const ok = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: feesBlobZ() } });
  c.t(ok.status === 200 && ok.router.calls.length === 1, 'control: src=blockfees alone is accepted and reads the store once');
  c.t(feedsHandler.VALID_SRCS.includes('blockfees'), `blockfees is in VALID_SRCS (${show(feedsHandler.VALID_SRCS)})`);
  c.t(['poolrecord', 'chainrecord', 'blockrecord', 'codebase'].every((s) => feedsHandler.VALID_SRCS.includes(s)), 'and the existing sources are still listed');
});

await runCase('Z4 serve · blockfees wrong-shape or unreadable → degraded 200, s-maxage=30', async (c) => {
  for (const [name, blob] of [
    ['v: 2', { v: 2, updatedAt: null, rows: [] }],
    ['v missing', { updatedAt: null, rows: [] }],
    ['rows not an array', { v: 1, updatedAt: null, rows: {} }],
    ['rows missing', { v: 1, updatedAt: null }],
    ['an array', [1, 2, 3]],
    ['a string', 'x'],
    ['a number', 5],
  ]) {
    const r = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: blob } });
    c.eq(r.router.gets(KFEES).length, 1, `${name}: the fees key was read`);
    c.eq([r.status, r.json, r.headers['cache-control']], [200, FEE_DEGRADED(), 's-maxage=30'], `${name}: 200, exactly the degraded body, s-maxage=30`);
    c.eq(r.router.sets().length + r.router.offKv.length, 0, `${name}: no write, no non-KV fetch`);
  }
  const kv = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: feesBlobZ() }, routerOpts: { getFail: (k) => k === KFEES } });
  c.eq(kv.router.gets(KFEES).length, 1, 'KV error: the fees key was read (and failed)');
  c.eq([kv.status, kv.json, kv.headers['cache-control']], [200, FEE_DEGRADED(), 's-maxage=30'], 'KV error: 200, the degraded body, s-maxage=30');
  const all = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: feesBlobZ() }, routerOpts: { getFail: true } });
  c.eq([all.status, all.json?.status, all.headers['cache-control']], [200, 'unavailable', 's-maxage=30'], 'every read failing: the same');
  /* the handler's own catch (an exception after src is known): the same degraded payload, never a 5xx and never the live TTL */
  const boom = await runFeeds({ src: 'blockfees' }, { seed: { [KFEES]: feesBlobZ() }, throwFirstSetHeader: true });
  c.eq([boom.status, boom.json, boom.headers['cache-control']], [200, FEE_DEGRADED(), 's-maxage=30'], 'an exception inside the handler: 200, exactly the degraded blockfees body, s-maxage=30');
  c.eq(boom.thrown, null, 'and nothing escapes the handler');
});


/* ═════════════════════════════════════════════════════════════════════════
   AT · block attribution (XMRIRISH-20261221-25): the recorder's attr part, the core's
   attribution rows and the src=blockattr feed (cases AT1..AT18; the letter P belongs to
   the older "P · poolSample" cases).
   ═════════════════════════════════════════════════════════════════════════ */
R.group('AT · block attribution (attr part, attribution core, src=blockattr)');

const viewkeyLib = require('../_viewkey.js');
const poolKeysLib = require('../_pool-keys.js');
const REG = poolKeysLib.POOL_KEYS;
const RV = poolKeysLib.POOL_KEYS_VERSION;

/* The view keys of the registry, for the leak detector ONLY. A detector returns pool ids (never a key),
   and nothing below prints a registry entry. */
const VIEW_KEYS = REG.flatMap((e) => e.wallets.map((w) => ({ id: e.id, key: String(w.viewKey).toLowerCase() })));
const keyLeaks = (hay) => {
  const h = String(hay).toLowerCase();
  return VIEW_KEYS.filter((k) => k.key.length === 64 && h.includes(k.key)).map((k) => k.id);
};

/* Six real coinbases from the handoff (§2 vector blocks): the miner transaction's extra field, the one output key
   and its view tag. They are replayed at the harness's own heights; the proof does not depend on the height. */
const VEC = {
  support: { height: 3832930, extra: '032100d4c00c3b9dd9f17507618420517777b980cd257a2420a06709e826b76d081e31012e64024d3246663dc7476728d2c2d7c16e6e0bbfb3bc57a962bfe670e46527e2023c00000ea71ab723bb00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000', key: '2bcd3e5a1b1ba4d04c73c906842bc3f0606761e9d2c39f086f481c9ad6f74a8a', tag: '7c' },
  neg: { height: 3832929, extra: '01bdc812bb579dbb191bae3de08d18241212d0f17cdbe0ddf559357f1eb626aee2020832820d6663020000', key: '0f39f73a2e38b552114aaa37e5fb670aed4345f479e0b4d5d0f5e115a2d5a710', tag: '0a' },
  hashvault: { height: 3832932, extra: '032100dd6c96f61a20c2c688a248794c7ab02d7788775338336ae876d41cc8445d7f6f01aac605bca0bfa0d70f0ca76772dcff5a493105a896899dc2a8d1a0e65060fe3202110000008a27e84100000000000000000000', key: '2b71bf4f812b569c17f55780a7f7720a52cbb567f0282d5d9d3b027b962e18e4', tag: 'a6' },
  ocean: { height: 3832907, extra: '03210077a62e4843715b22e32cba1e5af9751ba4b805fa5885cfae8f4c1223287ed2c0011afe310de0db0c5ed3e1d2d42f211bc09760c366f9b7b01fe4f953450668e3ce02110000091bbdfacd00000000000000000000', key: '37fe50c1c0a8bf5e633a0c65168669454be56080f81afe77bff827319b542a06', tag: '1d' },
  xmrpool: { height: 3832971, extra: '01c5e4174bfc2900ad00adda40164b57091c7b594dcd225c6891bc0778a40f71a80212b32384914f52545435700000000000000000', key: '4faf09ddc09774f6565ce581061dd9f3179040c2ba345b627d89cbd97095c51d', tag: 'd6' },
  p2pool: { height: 3832926, extra: '0177e706df4be42245d47601186a972c632e2d93b694aa0f7aa0497b8b782089250204e39c733c0321084245161fa2751a7477abdad38ec029b1fb155d482cbcbf2bb5f349c6e61b6227', key: 'f2a61482de027614cc0fc1fa069e0f5d371d740dab9a536afe749b6d02fe5afb', tag: '2b' },
};
const hexBytes = (h) => Array.from(Buffer.from(h, 'hex'));
const outOf = (key, tag) => ({ amount: 0, target: { tagged_key: { key, view_tag: tag } } });
const FILL_KEY = (i) => i.toString(16).padStart(64, '0');
/* the P2Pool vector has 39 outputs: its own first one and 38 distinct fillers */
const minerOf = (v, { filler = v === VEC.p2pool ? 38 : 0 } = {}) => ({
  vout: [outOf(v.key, v.tag), ...Array.from({ length: filler }, (_, i) => outOf(FILL_KEY(i + 1), '00'))],
  extra: hexBytes(v.extra),
});
const minerJson = (v, hashes = []) => JSON.stringify({ miner_tx: minerOf(v), tx_hashes: hashes });
/* what the proof must say, written out by hand from the vector (executed against the real registry when written) */
const WANT = {
  support: { pool: 'supportxmr', evidence: 'viewkey', wallet: 0, outputs: 1, tags: '3.1.2', nonce: 60, mm: 1 },
  neg: { pool: null, evidence: null, wallet: null, outputs: 1, tags: '1.2', nonce: 8, mm: 0 },
  hashvault: { pool: 'hashvault', evidence: 'viewkey', wallet: 0, outputs: 1, tags: '3.1.2', nonce: 17, mm: 1 },
  ocean: { pool: 'moneroocean', evidence: 'viewkey', wallet: 0, outputs: 1, tags: '3.1.2', nonce: 17, mm: 1 },
  xmrpool: { pool: 'xmrpoolEu', evidence: 'viewkey', wallet: 0, outputs: 1, tags: '1.2', nonce: 18, mm: 0 },
  p2pool: { pool: 'p2pool', evidence: 'shape', wallet: null, outputs: 39, tags: '1.2.3', nonce: 4, mm: 1 },
};
const attrRowOf = (name, h) => {
  const w = WANT[name];
  return [h, w.pool, w.evidence, w.wallet, w.outputs, w.tags, w.nonce, w.mm, RV];
};
/* stubs whose get_block answers carry the named vector's coinbase at the named heights */
const attrStubs = (byHeight, o = {}) =>
  mkStubs({
    ...o,
    rpc: (m, p, n) => {
      if (m === 'get_block' && byHeight[p.height] !== undefined) {
        const v = byHeight[p.height];
        return gbResult(p.height, v.raw !== undefined ? { json: v.raw } : { json: minerJson(VEC[v]) });
      }
      return o.rpc ? o.rpc(m, p, n) : undefined;
    },
  });
const mkAttr = (rows, updatedAt = '2026-12-21T12:29:00.000Z') => ({ v: 1, updatedAt, rows });
/* a stored state for the attr part: the block record at `last`, the fees record at the tip (so fees is notdue) */
const attrSeed = ({ last = NEWEST - 1, fees = NEWEST, attrRows = null, ...rest } = {}) =>
  blockSeed({ last, fees, extra: { ...(attrRows === null ? {} : { [KATTR]: mkAttr(attrRows) }) }, ...rest });
/* the next minute's seed: every blob the previous run left in the store */
const carry = (j, extra = {}) => ({ ...Object.fromEntries([...j.router.data.keys()].map((k) => [k, j.router.stored(k)])), ...extra });

await runCase('AT1 attr core · attrRow builds ATTR_FIELDS order from the six real proofs', async (c) => {
  c.eq(core.ATTR_FIELDS, ['height', 'pool', 'evidence', 'wallet', 'outputs', 'tags', 'nonce', 'mm', 'rv'], 'ATTR_FIELDS is exactly the nine columns, in order');
  c.t(Object.isFrozen(core.ATTR_FIELDS), 'ATTR_FIELDS is frozen');
  c.eq([core.ATTR_TAGS_MAX, core.ATTR_MAX], [8, 240], 'ATTR_TAGS_MAX is 8 and ATTR_MAX is 240');
  const H = 3_299_000;
  for (const name of Object.keys(VEC)) {
    const proof = viewkeyLib.proveCoinbase(minerOf(VEC[name]), 1_700_000_000, REG);
    const row = core.attrRow(H, proof, RV);
    c.eq(row, attrRowOf(name, H), `${name}: attrRow(proveCoinbase(real coinbase)) is the hand-written row`);
    c.t(core.attrRowValid(row), `${name}: and attrRowValid accepts it`);
  }
  c.eq(core.attrRow(H, viewkeyLib.proveCoinbase(minerOf(VEC.support), 1_700_000_000, REG), RV), [H, 'supportxmr', 'viewkey', 0, 1, '3.1.2', 60, 1, RV], 'the supportxmr row is exactly [height, "supportxmr", "viewkey", 0, 1, "3.1.2", 60, 1, rv]');
  c.eq(core.attrRow(H, null, RV), null, 'an unreadable coinbase (a null proof) gives no row');
  c.eq(core.attrRow(H, 'x', RV), null, 'a proof that is not an object gives no row');
  const nine = { pool: null, evidence: null, wallet: null, outputs: 1, tags: '1.1.1.1.1.1.1.1.1', nonce: null, mm: 0 };
  c.eq(core.attrRow(H, nine, RV), [H, null, null, null, 1, '1.1.1.1.1.1.1.1', null, 0, RV], 'a proof with NINE tags keeps its row with the FIRST EIGHT tags (ATTR_TAGS_MAX = 8)');
  c.eq(core.attrRow(H, { ...nine, tags: '3.1.2.0.0.0.0.0.4.4', nonce: 60, mm: 1, pool: 'supportxmr', evidence: 'viewkey', wallet: 0 }, RV), [H, 'supportxmr', 'viewkey', 0, 1, '3.1.2.0.0.0.0.0', 60, 1, RV], 'ten tags: the first eight, and nonce and mm stay the facts of the WHOLE extra field');
  c.eq(core.attrRow(H, { ...nine, tags: '1.2.3.3.3.3.3.3.3', nonce: 9, mm: 7 }, RV), [H, null, null, null, 1, '1.2.3.3.3.3.3.3', 9, 7, RV], 'nine tags whose ninth is a 3: mm 7 counts the cut tag too (mm greater than the kept 3s)');
  c.eq(core.attrRow(H, { ...nine, tags: '1.1.1.1.1.1.1.1.2', nonce: 9, mm: 0 }, RV), [H, null, null, null, 1, '1.1.1.1.1.1.1.1', 9, 0, RV], 'nine tags whose ninth is the 2 (extra-nonce): the nonce 9 is kept though its tag was cut');
  c.eq(core.attrRow(H, { pool: 'supportxmr', evidence: 'viewkey', wallet: 0, outputs: 1, tags: '0.0.0.0.0.0.0.0.1', nonce: null, mm: 0 }, RV), [H, 'supportxmr', 'viewkey', 0, 1, '0.0.0.0.0.0.0.0', null, 0, RV], 'a viewkey proof whose 1 tag is the ninth: the row is kept, with no 1 in its eight tags');
  c.eq(core.attrRow(H, { ...nine, tags: '1.1.1.1.1.1.1.1' }, RV), [H, null, null, null, 1, '1.1.1.1.1.1.1.1', null, 0, RV], 'control: EIGHT tags make a row');
  c.eq(core.attrRow(H, viewkeyLib.proveCoinbase(minerOf(VEC.support), 1_700_000_000, REG), 0), null, 'rv 0 gives no row (a row names the registry version that judged it)');
});

await runCase('AT2 attr core · attrRowValid refuses each broken column and accepts the controls', async (c) => {
  const H = 3_299_000;
  const base = [H, 'supportxmr', 'viewkey', 0, 1, '3.1.2', 60, 1, 1];
  const mut = (i, v) => base.map((x, k) => (k === i ? v : x));
  const set = (...pairs) => base.map((x, k) => (pairs.some(([i]) => i === k) ? pairs.find(([i]) => i === k)[1] : x));
  c.t(core.attrRowValid(base), 'control: the supportxmr row is valid');
  const valid = {
    'a pool:null row': [H, null, null, null, 1, '1.2', 8, 0, 1],
    'a p2pool shape row': [H, 'p2pool', 'shape', null, 39, '1.2.3', 4, 1, 1],
    'eight tags': [H, null, null, null, 1, '1.1.1.1.1.1.1.1', null, 0, 1],
    'nonce 127': [H, null, null, null, 1, '1.2', 127, 0, 1],
    'nonce 0': [H, null, null, null, 1, '1.2', 0, 0, 1],
    'no tags at all': [H, null, null, null, 1, '', null, 0, 1],
    'height 0': set([0, 0]),
    /* with EXACTLY eight tags the order may have been cut, so three facts of the whole extra field may exceed what the kept tags show */
    'eight tags, a nonce with no 2 tag (cut)': [H, null, null, null, 1, '1.1.1.1.1.1.1.1', 5, 0, 1],
    'eight tags, mm greater than the number of 3 tags (cut)': [H, null, null, null, 1, '1.1.1.1.1.1.1.1', null, 2, 1],
    'eight tags, a viewkey row with no 1 tag (cut)': [H, 'supportxmr', 'viewkey', 0, 1, '3.2.0.0.0.0.0.0', 60, 1, 1],
  };
  for (const [name, row] of Object.entries(valid)) c.t(core.attrRowValid(row) === true, `control: ${name} is valid`);
  const bad = {
    'eight columns': base.slice(0, 8),
    'ten columns': [...base, 1],
    'not an array': { 0: 1 },
    'negative height': mut(0, -1),
    'fractional height': mut(0, 1.5),
    'string height': mut(0, '3299000'),
    'unknown evidence': mut(2, 'guess'),
    'evidence null with a pool': [H, 'supportxmr', null, null, 1, '1.2', 8, 0, 1],
    'evidence null with a wallet': [H, null, null, 0, 1, '1.2', 8, 0, 1],
    'viewkey with pool p2pool': mut(1, 'p2pool'),
    'viewkey with a null pool': mut(1, null),
    'viewkey with a null wallet': mut(3, null),
    'viewkey with an upper-case-first pool id': mut(1, 'Support'),
    'viewkey with a 33-character pool id': mut(1, 'a'.repeat(33)),
    'viewkey without the 1 tag': set([5, '3.2']),
    'shape with ONE output': [H, 'p2pool', 'shape', null, 1, '1.2.3', 4, 1, 1],
    'shape with tags 1.2': [H, 'p2pool', 'shape', null, 39, '1.2', 4, 0, 1],
    'shape with tags 3.1.2': [H, 'p2pool', 'shape', null, 39, '3.1.2', 4, 1, 1],
    'shape naming another pool': [H, 'supportxmr', 'shape', null, 39, '1.2.3', 4, 1, 1],
    'shape with a wallet': [H, 'p2pool', 'shape', 0, 39, '1.2.3', 4, 1, 1],
    'NINE tags': [H, null, null, null, 1, '1.1.1.1.1.1.1.1.1', null, 0, 1],
    'seven tags, a nonce with no 2 tag (strict below eight)': [H, null, null, null, 1, '1.1.1.1.1.1.1', 5, 0, 1],
    'seven tags, mm greater than the number of 3 tags (strict below eight)': [H, null, null, null, 1, '1.1.1.1.1.1.1', null, 2, 1],
    'seven tags, a viewkey row with no 1 tag (strict below eight)': [H, 'supportxmr', 'viewkey', 0, 1, '3.2.0.0.0.0.0', 60, 1, 1],
    'eight tags, mm LESS than the number of 3 tags': [H, null, null, null, 1, '3.3.1.1.1.1.1.1', null, 1, 1],
    'eight tags, nonce 128': [H, null, null, null, 1, '1.1.1.1.1.1.1.1', 128, 0, 1],
    'a tag of 5': [H, null, null, null, 1, '1.5', null, 0, 1],
    'nonce 128': [H, null, null, null, 1, '1.2', 128, 0, 1],
    'nonce -1': [H, null, null, null, 1, '1.2', -1, 0, 1],
    'nonce null with a 2 tag': [H, null, null, null, 1, '1.2', null, 0, 1],
    'a nonce with no 2 tag': [H, null, null, null, 1, '1', 5, 0, 1],
    'mm 0 with a 3 tag': [H, null, null, null, 1, '1.3.2', 5, 0, 1],
    'mm 1 with no 3 tag': [H, null, null, null, 1, '1.2', 5, 1, 1],
    'mm 2 with one 3 tag': [H, null, null, null, 1, '3.1.2', 5, 2, 1],
    'rv 0': mut(8, 0),
    'rv fractional': mut(8, 1.5),
    'outputs 0': [H, null, null, null, 0, '1.2', 8, 0, 1],
    'outputs fractional': [H, null, null, null, 1.5, '1.2', 8, 0, 1],
  };
  for (const [name, row] of Object.entries(bad)) c.t(core.attrRowValid(row) === false, `refused: ${name}`);
});

await runCase('AT3 attr core · appendAttrRows is ascending, never changes a stored row, caps at the FRONT', async (c) => {
  const r = (h, nonce = 8) => [h, null, null, null, 1, '1.2', nonce, 0, 1];
  c.eq(core.ATTR_MAX, 240, 'ATTR_MAX is 240');
  const stored = [r(10), r(11), r(12)];
  const before = JSON.stringify(stored);
  const addIn = [r(12, 99), r(11, 99), r(13), r(14)];
  const addBefore = JSON.stringify(addIn);
  const out = core.appendAttrRows(stored, addIn, 240);
  c.eq(out.map((x) => x[0]), [10, 11, 12, 13, 14], 'only heights strictly above the newest stored are appended, ascending, none twice');
  c.eq(out[2], r(12), 'the stored row at height 12 is untouched (the re-offered 12 with nonce 99 is not taken)');
  c.t(out !== stored && JSON.stringify(stored) === before, 'a NEW array; the stored input is not mutated');
  c.t(JSON.stringify(addIn) === addBefore, 'the offered rows are not mutated');
  c.eq(core.appendAttrRows(stored, [r(20), r(19), r(20, 7)], 240).map((x) => x[0]), [10, 11, 12, 20], 'within one batch a lower or equal height after a higher one is dropped');
  c.eq(core.appendAttrRows(stored, [], 240), stored, 'nothing offered: an equal copy');
  c.t(core.appendAttrRows(stored, [], 240) !== stored, 'and still a new array');
  c.eq(core.appendAttrRows([], [r(5), r(6)], 240).map((x) => x[0]), [5, 6], 'an empty store takes the rows');
  c.eq(core.appendAttrRows(null, [r(5)], 240).map((x) => x[0]), [5], 'a non-array store is the empty one');
  c.eq(core.appendAttrRows(stored, 'x', 240), stored, 'non-array rows offered: nothing appended');
  /* the cap drops from the FRONT only */
  c.eq(core.appendAttrRows(stored, [r(13), r(14)], 3).map((x) => x[0]), [12, 13, 14], 'cap 3: the two oldest are dropped, the newest three stay');
  const full = Array.from({ length: core.ATTR_MAX }, (_, i) => r(1000 + i));
  const capped = core.appendAttrRows(full, [r(1000 + core.ATTR_MAX)], core.ATTR_MAX);
  c.eq([capped.length, capped[0][0], capped[capped.length - 1][0]], [240, 1001, 1240], '240 stored + 1 new at ATTR_MAX: 240 rows, the oldest (1000) dropped from the front');
  c.eq(core.appendAttrRows(full, [], core.ATTR_MAX).length, 240, 'control: nothing offered, nothing dropped');
});

await runCase('AT4 attr core · attrSummary counts only valid rows and is safe against inherited names', async (c) => {
  const vk = (h, pool, tags, nonce, mm) => [h, pool, 'viewkey', 0, 1, tags, nonce, mm, 1];
  const rows = [
    [50, 'supportxmr', 'viewkey', null, 1, '3.1.2', 60, 1, 1], // INVALID (wallet null) and the lowest height
    vk(100, 'supportxmr', '3.1.2', 60, 1),
    vk(101, 'supportxmr', '1.2', 8, 0),
    vk(102, 'hashvault', '3.1.2', 17, 1),
    [103, 'p2pool', 'shape', null, 39, '1.2.3', 4, 1, 1],
    [104, null, null, null, 1, '1.2', 8, 0, 1],
    [105, null, null, null, 1, '1.2.3', 4, 1, 1],
    vk(106, 'constructor', '1.2', 8, 0),
    [999, 'supportxmr', 'guess', 0, 1, '1', null, 0, 1], // INVALID (evidence) and the highest height
  ];
  const s = core.attrSummary(rows);
  c.eq([s.from, s.to, s.blocks, s.unattributed, s.mergeMined], [100, 106, 7, 2, 4], 'from/to/blocks/unattributed/mergeMined: invalid rows (heights 50 and 999) move nothing');
  c.eq({ ...s.byPool }, { supportxmr: { viewkey: 2, shape: 0 }, hashvault: { viewkey: 1, shape: 0 }, p2pool: { viewkey: 0, shape: 1 }, constructor: { viewkey: 1, shape: 0 } }, 'byPool: one entry per pool id that occurs, with its viewkey and shape counts (constructor counted as a pool)');
  c.eq(Object.getPrototypeOf(s.byPool), null, 'byPool has a NULL prototype');
  c.eq(Object.keys(s).sort(), ['blocks', 'byPool', 'from', 'mergeMined', 'to', 'unattributed'], 'the summary has exactly those six keys');
  for (const [name, input] of [['an empty array', []], ['a non-array', 'x'], ['null', null], ['only invalid rows', [rows[0], rows[8]]]]) {
    const e = core.attrSummary(input);
    c.eq([e.from, e.to, e.blocks, e.unattributed, e.mergeMined, { ...e.byPool }], [null, null, 0, 0, 0, {}], `${name}: the empty summary`);
  }
});


const logTail = (j) => {
  const ls = recordLines(j.logs);
  return ls.length === 0 ? null : ls[ls.length - 1];
};
const attrWord = (j) => (logTail(j) || '').match(/ attr=(\S+)$/)?.[1] ?? null;
const nextTip = (n = 1) => fixTip({ height: TIP_HEIGHT + n });

await runCase('AT5 attr job · one new block proven to supportxmr → exactly that row, attr=1, written after the blocks blob and before the 1-minute blob', async (c) => {
  const j = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([j.status, j.json], [200, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0, blocks: 1, audit: 0, fees: 'notdue', attr: 1 }], 'response: 200, blocks=1, attr=1 (after fees in the body)');
  c.eq(Object.keys(j.json || {}), ['ok', 'pool', 'coarse', 'chain', 'seed', 'blocks', 'audit', 'fees', 'attr'], 'attr comes after fees in the response body');
  const a = j.router.stored(KATTR);
  c.eq(a?.rows, [[NEWEST, 'supportxmr', 'viewkey', 0, 1, '3.1.2', 60, 1, RV]], 'the attr blob holds exactly that row (height, pool, evidence, wallet, outputs, tags, nonce, mm, rv)');
  c.eq([a?.v, a?.updatedAt], [1, NOW_ISO], 'v 1, updatedAt the run clock');
  c.eq(j.router.stored(K1M)?.meta?.lastAttr, NEWEST, 'meta.lastAttr is that height');
  c.eq(keysOf(j.router.gets()), [K1M, KBLOCKS, KATTR], 'reads: 1m, blocks, attr (fees is notdue: no read)');
  c.eq(keysOf(j.router.sets()), [KBLOCKS, KATTR, K1M], 'writes: the blocks blob, then the attr blob, then the 1-minute blob LAST');
  c.eq([heightsOf(j.stubs.blockCalls()), j.stubs.rpcCalls.length, j.stubs.httpCalls.length], [[NEWEST], 1, 0], 'zero node calls of its own: the one get_block is the block part\'s');
  c.t(/ attr=1$/.test(logTail(j) || ''), `the log line ends " attr=1" (${logTail(j)})`);
  /* three blocks at once: three rows, ascending, one write */
  const three = await runJob({ stubs: attrStubs({ [NEWEST - 2]: 'support', [NEWEST - 1]: 'hashvault', [NEWEST]: 'ocean' }), seed: attrSeed({ last: NEWEST - 3 }) });
  c.eq([three.json?.blocks, three.json?.attr], [3, 3], 'three new blocks: blocks=3, attr=3');
  c.eq(three.router.stored(KATTR)?.rows, [attrRowOf('support', NEWEST - 2), attrRowOf('hashvault', NEWEST - 1), attrRowOf('ocean', NEWEST)], 'three rows, oldest first, each the hand-written row of its vector');
  c.eq(three.router.attempts(KATTR).length, 1, 'ONE write of the attr blob for the three rows');
  c.eq(three.router.stored(K1M)?.meta?.lastAttr, NEWEST, 'meta.lastAttr is the newest height written');
  /* the next minute: no new block → notdue, and the next block adds exactly its own row to the stored ones */
  const idle = await runJob({ nowMs: NOW_MS + 60_000, stubs: attrStubs({}), seed: carry(three) });
  c.eq([idle.json?.blocks, idle.json?.attr, keysOf(idle.router.gets()), idle.stubs.rpcCalls.length], ['notdue', 'notdue', [K1M], 0], 'the next minute, same tip: attr=notdue, one read (the 1-minute blob), no node call');
  const nx = await runJob({ nowMs: NOW_MS + 120_000, stubs: attrStubs({ [NEWEST + 1]: 'xmrpool' }, { tip: nextTip(1) }), seed: carry(three) });
  c.eq([nx.json?.blocks, nx.json?.attr], [1, 1], 'a block later: attr=1');
  c.eq(nx.router.stored(KATTR)?.rows.map((r) => r[0]), [NEWEST - 2, NEWEST - 1, NEWEST, NEWEST + 1], 'the stored rows are kept and the new one follows them');
  c.eq(nx.router.stored(KATTR)?.rows[3], attrRowOf('xmrpool', NEWEST + 1), 'the new row is xmrpoolEu\'s, as proven');
  c.eq(nx.router.stored(KATTR)?.rows.slice(0, 3), three.router.stored(KATTR)?.rows, 'and the three stored rows are byte-identical');
  /* a wallet with a validity window is judged against the BLOCK's own header timestamp: never the run's clock, never nothing.
     The fixture's header timestamp is gbTime(NEWEST) = NOW_S - 17, which differs from the run's clock (NOW_S). */
  const ts = gbTime(NEWEST);
  c.eq([ts, NOW_S - ts], [NOW_S - 17, 17], 'the block\'s header timestamp differs from the run clock (nowS) by 17 s');
  const windowed = (from, until) => REG.map((e) => (e.id === 'supportxmr' ? { ...e, wallets: e.wallets.map((w) => ({ ...w, ...(from === undefined ? {} : { from }), ...(until === undefined ? {} : { until }) })) } : e));
  const named = [NEWEST, 'supportxmr', 'viewkey', 0, 1, '3.1.2', 60, 1, RV];
  const unnamed = [NEWEST, null, null, null, 1, '3.1.2', 60, 1, RV];
  const winRun = async (from, until) => (await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }), inject: { registry: windowed(from, until) } })).router.stored(KATTR)?.rows;
  c.eq(await winRun(ts - 100, ts + 10), [named], 'window [ts-100, ts+10): the header timestamp is inside, so the row names supportxmr (nowS = ts+17 would be OUTSIDE it)');
  c.eq(await winRun(ts, ts + 1), [named], 'window [ts, ts+1): "from" is inclusive, the row names supportxmr');
  c.eq(await winRun(ts - 100, ts), [unnamed], 'window [ts-100, ts): "until" equal to the header timestamp is exclusive, the row is pool:null');
  c.eq(await winRun(ts + 1, ts + 1000), [unnamed], 'window [ts+1, ts+1000): "from" one second after the header timestamp, the row is pool:null (nowS = ts+17 would be INSIDE it)');
  c.eq(await winRun(undefined, undefined), [named], 'control: the same registry with no window names supportxmr');
});

await runCase('AT6 attr job · a block proving nothing is a pool:null row; a P2Pool-shaped one is a shape row', async (c) => {
  const neg = await runJob({ stubs: attrStubs({ [NEWEST]: 'neg' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([neg.status, neg.json?.attr], [200, 1], 'a readable coinbase no registry pool paid: attr=1');
  c.eq(neg.router.stored(KATTR)?.rows, [[NEWEST, null, null, null, 1, '1.2', 8, 0, RV]], 'the row is [height, null, null, null, 1, "1.2", 8, 0, rv]: "nothing proves a pool", never a guessed pool');
  const p2 = await runJob({ stubs: attrStubs({ [NEWEST]: 'p2pool' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([p2.status, p2.json?.attr], [200, 1], 'a P2Pool-shaped coinbase (39 outputs, tags 1.2.3): attr=1');
  c.eq(p2.router.stored(KATTR)?.rows, [[NEWEST, 'p2pool', 'shape', null, 39, '1.2.3', 4, 1, RV]], 'the row is the shape row: pool p2pool, evidence shape, no wallet, 39 outputs, tags 1.2.3, nonce 4, mm 1');
  /* a coinbase with MORE than eight tags keeps its row: the first eight tags, nonce and mm of the whole extra field */
  const longExtra = [...hexBytes(VEC.support.extra), 0, 0, 0, 0, 0, 0];
  const longRaw = JSON.stringify({ miner_tx: { vout: [outOf(VEC.support.key, VEC.support.tag)], extra: longExtra }, tx_hashes: [] });
  const proofLong = viewkeyLib.proveCoinbase(JSON.parse(longRaw).miner_tx, 1_700_000_000, REG);
  c.eq([proofLong?.pool, proofLong?.tags], ['supportxmr', '3.1.2.0.0.0.0.0.0'], 'the long coinbase proves supportxmr and has NINE tags');
  const lg = await runJob({ stubs: attrStubs({ [NEWEST]: { raw: longRaw } }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([lg.status, lg.json?.attr], [200, 1], 'a coinbase with more than eight tags: attr=1 (it is not dropped)');
  c.eq(lg.router.stored(KATTR)?.rows, [[NEWEST, 'supportxmr', 'viewkey', 0, 1, '3.1.2.0.0.0.0.0', 60, 1, RV]], 'the row names supportxmr, keeps the first eight tags 3.1.2.0.0.0.0.0, nonce 60 and mm 1');
  /* the block row records 39 payouts for it: the two records agree on what the block was */
  c.eq(p2.router.stored(KBLOCKS)?.rows.slice(-1)[0]?.[7], 39, 'and the block record says 39 payouts for the same height');
  /* all five registry pools are named, each by its own vector */
  for (const name of ['support', 'hashvault', 'ocean', 'xmrpool']) {
    const j = await runJob({ stubs: attrStubs({ [NEWEST]: name }), seed: attrSeed({ last: NEWEST - 1 }) });
    c.eq(j.router.stored(KATTR)?.rows, [attrRowOf(name, NEWEST)], `${name}: ${WANT[name].pool}`);
  }
});

await runCase('AT7 attr job · an unreadable miner transaction is no row: attr=skipped, nothing written, the block row still is', async (c) => {
  const sup = VEC.support;
  const cut = JSON.stringify({ miner_tx: { vout: [outOf(sup.key, sup.tag)], extra: hexBytes(sup.extra.slice(0, 60)) }, tx_hashes: [] });
  const variants = {
    'a get_block json that is not JSON': '{not json',
    'a json with no miner_tx': JSON.stringify({ tx_hashes: [] }),
    'an extra field cut mid-field': cut,
    'an output whose key is not hex': JSON.stringify({ miner_tx: { vout: [outOf('zz', '7c')], extra: hexBytes(sup.extra) }, tx_hashes: [] }),
    'no extra field at all (the harness default)': null,
  };
  for (const [name, raw] of Object.entries(variants)) {
    const stubs = raw === null ? mkStubs() : attrStubs({ [NEWEST]: { raw } });
    const j = await runJob({ stubs, seed: attrSeed({ last: NEWEST - 1 }) });
    c.eq([j.status, j.json?.attr], [200, 'skipped'], `${name}: 200 and attr=skipped`);
    c.eq([j.router.gets(KATTR).length, j.router.attempts(KATTR).length], [1, 0], `${name}: the attr key was read (the part ran) and not written`);
    c.eq(j.router.stored(K1M)?.meta?.lastAttr ?? null, null, `${name}: meta.lastAttr did not move`);
    c.eq(j.router.stored(KBLOCKS)?.rows?.map((r) => r[0]), [NEWEST - 1, NEWEST], `${name}: the block row is still written`);
    c.t(/ attr=skipped$/.test(logTail(j) || ''), `${name}: the log line ends " attr=skipped"`);
  }
  /* control: the same run with a readable coinbase writes the row */
  const ok = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([ok.json?.attr, ok.router.attempts(KATTR).length], [1, 1], 'control: a readable coinbase → attr=1 and one write');
  /* a mixed run: the readable block gets its row, the unreadable one none (never a guessed row) */
  const mixed = await runJob({ stubs: attrStubs({ [NEWEST - 1]: { raw: '{not json' }, [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 2 }) });
  c.eq([mixed.json?.attr, mixed.router.stored(KATTR)?.rows?.map((r) => r[0])], [1, [NEWEST]], 'two new blocks, one unreadable: one row, for the readable one only');
});

await runCase('AT8 attr job · the attr part makes ZERO node calls and judges only the heights the block part fetched', async (c) => {
  const all = Object.fromEntries(range(NEWEST - 9, NEWEST).map((h) => [h, 'support']));
  /* (a) the full call lists of a run where attr works and a run where attr cannot run are the same */
  const works = await runJob({ stubs: attrStubs({ [NEWEST - 1]: 'support', [NEWEST]: 'hashvault' }), seed: attrSeed({ last: NEWEST - 2 }) });
  const cannot = await runJob({ stubs: attrStubs({ [NEWEST - 1]: 'support', [NEWEST]: 'hashvault' }), seed: attrSeed({ last: NEWEST - 2 }), routerOpts: { getFail: (k) => k === KATTR } });
  c.eq([works.json?.attr, cannot.json?.attr], [2, 'failed'], 'control: attr works in one run (attr=2) and cannot in the other (attr=failed)');
  const calls = (j) => [j.stubs.mempoolCalls, j.stubs.tipCalls, j.stubs.rpcCalls, j.stubs.httpCalls];
  c.eq(calls(works), calls(cannot), 'the mempool, tip, rpc and rpcHttp call lists are identical with and without the attr part working');
  c.eq(heightsOf(works.stubs.blockCalls()), [NEWEST - 1, NEWEST], 'and they are the block part\'s two get_block calls and nothing else');
  /* (b) a gap wider than one run's three blocks: rows for exactly what it fetched, now and on the next run */
  const gap = await runJob({ stubs: attrStubs(all), seed: attrSeed({ last: NEWEST - 9 }) });
  c.eq(heightsOf(gap.stubs.blockCalls()), [NEWEST - 8, NEWEST - 7, NEWEST - 6], 'a gap of 9: the block part fetches the oldest three');
  c.eq(gap.router.stored(KATTR)?.rows.map((r) => r[0]), [NEWEST - 8, NEWEST - 7, NEWEST - 6], 'rows exist for those three only (no row yet for N-5..N though every one of them has a readable coinbase)');
  c.eq(gap.stubs.rpcCalls.length, 3, 'and not one get_block more than the block part\'s three');
  const next = await runJob({ nowMs: NOW_MS + 60_000, stubs: attrStubs({ ...all, [NEWEST + 1]: 'xmrpool' }, { tip: nextTip(1) }), seed: carry(gap) });
  c.eq(next.router.stored(KATTR)?.rows.map((r) => r[0]), range(NEWEST - 8, NEWEST - 3), 'the next run adds the next three, and no height twice');
  c.eq(next.json?.attr, 3, 'attr=3 on that run');
});

await runCase('AT9 attr job · a stored row is never re-judged or changed, by the blob or by the hint', async (c) => {
  /* run 1 under an EMPTY registry v1: the support coinbase proves nothing, so its row is pool:null, rv 1 */
  const r1 = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }), inject: { registry: [], registryVersion: 1 } });
  const old = [NEWEST, null, null, null, 1, '3.1.2', 60, 1, 1];
  c.eq([r1.json?.attr, r1.router.stored(KATTR)?.rows], [1, [old]], 'run 1 (empty registry, version 1): the support block is pool:null, rv 1');
  /* run 2: the block part re-fetches height N (its record was lost) under the REAL registry, version 2: the stored row stands */
  const stored = { [K1M]: r1.router.stored(K1M), [KATTR]: r1.router.stored(KATTR) };
  const blobPath = await runJob({
    nowMs: NOW_MS + 60_000,
    stubs: attrStubs({ [NEWEST]: 'support' }),
    seed: { [K1M]: { ...stored[K1M], meta: { ...stored[K1M].meta, lastBlock: NEWEST - 1, lastAttr: null } }, [KBLOCKS]: mkBlocks([storedRow(NEWEST - 1)]), [KATTR]: stored[KATTR] },
    inject: { registry: REG, registryVersion: 2 },
  });
  c.eq(heightsOf(blobPath.stubs.blockCalls()), [NEWEST], 'run 2 (no usable hint): the block part fetched height N again');
  c.eq(blobPath.router.stored(KATTR)?.rows, [old], 'the stored row is unchanged: still pool:null, rv 1 (not re-judged as supportxmr, rv 2)');
  c.eq([blobPath.json?.attr, blobPath.router.attempts(KATTR).length], ['notdue', 0], 'attr=notdue and the attr blob is not written');
  c.eq(blobPath.router.stored(K1M)?.meta?.lastAttr, NEWEST, 'the stale hint is healed from the blob');
  /* the same through the hint alone: no attr read at all */
  const hintPath = await runJob({
    nowMs: NOW_MS + 60_000,
    stubs: attrStubs({ [NEWEST]: 'support' }),
    seed: { [K1M]: { ...stored[K1M], meta: { ...stored[K1M].meta, lastBlock: NEWEST - 1, lastAttr: NEWEST } }, [KBLOCKS]: mkBlocks([storedRow(NEWEST - 1)]), [KATTR]: stored[KATTR] },
    inject: { registry: REG, registryVersion: 2 },
  });
  c.eq([hintPath.json?.attr, hintPath.router.gets(KATTR).length, hintPath.router.attempts(KATTR).length], ['notdue', 0, 0], 'with the hint at N: attr=notdue, the attr key is not even read');
  /* a hint BEHIND the blob: the blob decides — nothing new to judge (notdue), nothing written, the hint is healed */
  const staleHint = await runJob({
    nowMs: NOW_MS + 60_000,
    stubs: attrStubs({ [NEWEST]: 'support' }),
    seed: { [K1M]: { ...stored[K1M], meta: { ...stored[K1M].meta, lastBlock: NEWEST - 1, lastAttr: NEWEST - 3 } }, [KBLOCKS]: mkBlocks([storedRow(NEWEST - 1)]), [KATTR]: stored[KATTR] },
    inject: { registry: REG, registryVersion: 2 },
  });
  c.eq([staleHint.json?.attr, staleHint.router.gets(KATTR).length, staleHint.router.attempts(KATTR).length, staleHint.router.stored(KATTR)?.rows], ['notdue', 1, 0, [old]], 'a meta.lastAttr three BELOW the blob\'s newest row: the blob decides — attr=notdue, the key read, nothing written, the row unchanged');
  c.eq(staleHint.router.stored(K1M)?.meta?.lastAttr, NEWEST, 'and the stale hint is healed to the blob\'s newest height');
  /* the next block IS judged under the new registry and carries its version */
  const fresh = await runJob({ nowMs: NOW_MS + 120_000, stubs: attrStubs({ [NEWEST + 1]: 'xmrpool' }, { tip: nextTip(1) }), seed: carry(blobPath), inject: { registry: REG, registryVersion: 2 } });
  c.eq(fresh.router.stored(KATTR)?.rows, [old, [NEWEST + 1, 'xmrpoolEu', 'viewkey', 0, 1, '1.2', 18, 0, 2]], 'the next block gets xmrpoolEu with rv 2; the old row is still pool:null rv 1');
});

await runCase('AT10 attr job · a wrong-shape or unreadable attr blob is never overwritten: attr=failed, 500, the rest still written', async (c) => {
  for (const [name, blob] of [['v: 2', { v: 2, updatedAt: null, rows: [] }], ['rows missing', { v: 1, updatedAt: null }], ['rows not an array', { v: 1, rows: {} }], ['an array', [1, 2]], ['a string', 'x']]) {
    const j = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1, extra: { [KATTR]: blob } }) });
    c.eq([j.status, j.json?.error, j.json?.attr], [500, 'store read failed', 'failed'], `${name}: 500 "store read failed", attr=failed`);
    c.eq([j.router.gets(KATTR).length, j.router.attempts(KATTR).length], [1, 0], `${name}: the attr key was read and is not written`);
    c.eq(j.router.stored(KATTR), blob, `${name}: the stored blob is byte-identical`);
    c.eq([j.json?.pool, j.router.stored(K1M)?.samples?.length, j.router.stored(KBLOCKS)?.rows?.map((r) => r[0])], ['appended', 6, [NEWEST - 1, NEWEST]], `${name}: the pool minute and the block row are still written`);
    c.eq(j.router.stored(K1M)?.meta?.lastAttr ?? null, null, `${name}: meta.lastAttr did not move`);
    c.t(/ attr=failed$/.test(logTail(j) || ''), `${name}: the log line ends " attr=failed"`);
  }
  const kv = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }), routerOpts: { getFail: (k) => k === KATTR } });
  c.eq([kv.status, kv.json?.error, kv.json?.attr, kv.router.gets(KATTR).length, kv.router.attempts(KATTR).length], [500, 'store read failed', 'failed', 1, 0], 'a KV read error on the attr key: the same, read once, never written');
  c.eq([kv.json?.pool, kv.router.stored(KBLOCKS)?.rows?.map((r) => r[0])], ['appended', [NEWEST - 1, NEWEST]], 'and the pool minute and block row are still written');
  const ok = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1, attrRows: [] }) });
  c.eq([ok.status, ok.json?.attr], [200, 1], 'control: a valid (empty) attr blob → 200, attr=1');
});

await runCase('AT11 attr job · a failed attr write is 500 "store write failed" and does not advance meta.lastAttr', async (c) => {
  const j = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }), routerOpts: { setFail: (k) => k === KATTR } });
  c.eq([j.status, j.json?.error, j.json?.attr], [500, 'store write failed', 'failed'], '500 "store write failed", attr=failed');
  c.eq([j.router.attempts(KATTR).length, j.router.attempts(KATTR)[0]?.ok, j.router.stored(KATTR)], [1, false, null], 'the write was attempted once, failed, and nothing is stored');
  c.eq(j.router.stored(K1M)?.meta?.lastAttr ?? null, null, 'meta.lastAttr is NOT advanced (the 1-minute blob never records a write that did not happen)');
  c.eq([j.router.stored(KBLOCKS)?.rows?.map((r) => r[0]), j.json?.blocks, j.json?.pool], [[NEWEST - 1, NEWEST], 1, 'appended'], 'the block row and the pool minute are written');
  /* the next minute retries the same block: the hint did not move, so the attr part is not "notdue"... but the block part has it recorded, so nothing is fetched */
  const ok = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([ok.status, ok.json?.attr, ok.router.stored(K1M)?.meta?.lastAttr], [200, 1, NEWEST], 'control: without the failure the same run is 200 and meta.lastAttr is the height');
});

await runCase('AT12 attr job · a minute with no new block is attr=notdue: one read and one write, both of the 1-minute blob', async (c) => {
  const j = await runJob({ stubs: attrStubs({}), seed: attrSeed({ last: NEWEST, attrRows: [attrRowOf('support', NEWEST)], attr: NEWEST }) });
  c.eq([j.status, j.json?.blocks, j.json?.attr], [200, 'notdue', 'notdue'], '200, blocks=notdue, attr=notdue');
  c.eq(j.router.calls.map((x) => [x.kind, x.key]), [['get', K1M], ['set', K1M]], 'the store commands are exactly [get 1m, set 1m]');
  c.eq(j.stubs.rpcCalls.length + j.stubs.httpCalls.length, 0, 'no node call');
  c.t(/ attr=notdue$/.test(logTail(j) || ''), 'the log line ends " attr=notdue"');
  /* control: the same harness DOES see the attr key read and written when a block arrives */
  const arrives = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.t(arrives.router.gets(KATTR).length === 1 && arrives.router.sets(KATTR).length === 1, 'control: with a new block the attr key is read once and written once');
});

await runCase('AT13 attr job · a refused tip holds the attr part; an attribution record far above the block record is refused', async (c) => {
  const att = (h) => [attrRowOf('neg', h)];
  /* the block part refuses the tip: attr=skipped, the attr key neither read nor written */
  const held = await runJob({ stubs: attrStubs({}), seed: blockSeed({ last: NEWEST + 31, rows: [storedRow(NEWEST + 31, NOW_S - 60)], fees: NEWEST + 31, extra: { [KATTR]: mkAttr(att(NEWEST + 31)) } }) });
  c.eq([held.status, held.json?.error, held.json?.blocks, held.json?.attr], [500, 'block tip refused', 'failed', 'skipped'], 'a refused block tip: 500 "block tip refused", blocks=failed, attr=skipped');
  c.eq([held.router.gets(KATTR).length, held.router.attempts(KATTR).length], [0, 0], 'the attr key is neither read nor written');
  /* the attr record itself far above the block record: failed, refused, nothing written */
  const far = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1, attrRows: att(NEWEST + 31) }) });
  c.eq([far.status, far.json?.error, far.json?.blocks, far.json?.attr], [500, 'block tip refused', 1, 'failed'], 'attr row at N+31: 500 "block tip refused", blocks=1, attr=failed');
  c.eq([far.router.gets(KATTR).length, far.router.attempts(KATTR).length], [1, 0], 'the attr key WAS read (positive control: the guard is inside the part) and is not written');
  c.eq(far.router.stored(KATTR)?.rows, att(NEWEST + 31), 'the stored attr blob is unchanged');
  c.eq([far.router.stored(K1M)?.samples?.length, far.router.stored(KBLOCKS)?.rows?.map((r) => r[0])], [6, [NEWEST - 1, NEWEST]], 'the pool minute and the block row are still written');
  /* the run's 40 s budget: a run already 40,000 ms old does not start the attr part (39,999 does) */
  const late = await runJob({ clock: jumpClock(40_000), stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([late.json?.attr, late.router.gets(KATTR).length, late.router.attempts(KATTR).length], ['skipped', 0, 0], 'a run 40,000 ms old: attr=skipped, the attr key neither read nor written');
  const early = await runJob({ clock: jumpClock(39_999), stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }) });
  c.eq([early.json?.attr, early.router.attempts(KATTR).length], [1, 1], 'control: a run 39,999 ms old still writes its row');
  /* the boundary: N+30 is accepted (nothing new to judge), N+31 is not */
  const edge = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1, attrRows: att(NEWEST + 30) }) });
  c.eq([edge.status, edge.json?.attr, edge.router.attempts(KATTR).length], [200, 'notdue', 0], 'control: attr row at N+30 → 200, attr=notdue, no write');
  /* a hint far above the block record is not trusted: the blob decides */
  const hintAhead = await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1, attr: NEWEST + 31, attrRows: [] }) });
  c.eq([hintAhead.status, hintAhead.json?.attr, hintAhead.router.stored(KATTR)?.rows?.map((r) => r[0])], [200, 1, [NEWEST]], 'a meta.lastAttr 31 above the block record is ignored: the (empty) blob decides and the row is written');
});

await runCase('AT14 attr job · the log line, and no view key in any log, response or stored blob', async (c) => {
  const RX = /^\[record\] pool=\S+ coarse=\S+ chain=\S+ seed=\d+ ms=\d+ blocks=\S+ audit=\d+ fees=\S+ attr=(\d+|notdue|skipped|failed)$/;
  const runs = {
    number: await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1 }) }),
    notdue: await runJob({ stubs: attrStubs({}), seed: attrSeed({ last: NEWEST }) }),
    skipped: await runJob({ stubs: mkStubs(), seed: attrSeed({ last: NEWEST - 1 }) }),
    failed: await runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: attrSeed({ last: NEWEST - 1, extra: { [KATTR]: { v: 2 } } }) }),
  };
  const want = { number: '1', notdue: 'notdue', skipped: 'skipped', failed: 'failed' };
  for (const [name, j] of Object.entries(runs)) {
    const ls = recordLines(j.logs);
    c.eq(ls.length, 1, `${name}: exactly one [record] line`);
    c.t(RX.test(ls[0] || ''), `${name}: the line has the exact shape (${ls[0]})`);
    c.eq(attrWord(j), want[name], `${name}: the line says attr=${want[name]}`);
    c.eq(String(j.json?.attr), want[name], `${name}: and the response body says the same word`);
  }
  /* no view key anywhere a run can put bytes: logs, warns, errors, the response, every stored blob */
  const everything = (j) => [j.logs.join('\n'), j.warns.join('\n'), j.errors.join('\n'), j.body, JSON.stringify([...j.router.data.entries()])].join('\n');
  for (const [name, j] of Object.entries(runs)) c.eq(keyLeaks(everything(j)), [], `${name}: no registry view key in any log line, warning, error, response or stored blob`);
  /* the detector can see: positive controls (it reports ids, never the key) */
  c.eq(keyLeaks(`x ${VIEW_KEYS[0].key} y`), [VIEW_KEYS[0].id], 'control: a planted view key is found, and only its pool id is reported');
  c.eq([...new Set(keyLeaks(JSON.stringify(REG)))].sort(), REG.map((e) => e.id).sort(), 'control: scanning the registry itself finds all five pools');
  c.eq(keyLeaks(everything(runs.number).replace(/a/g, 'b')), [], 'control: the scan of the same text with one letter swapped finds nothing (it is not matching everything)');
});

await runCase('AT15 attr job · a production-shaped store from before this change runs cleanly: nothing lost', async (c) => {
  /* the stored 1-minute meta has only the four old keys, there is no attr blob, and the fees blob holds rows */
  const feesRows = [refRow(NEWEST - 3, 0), refRow(NEWEST - 2, 2)];
  const blockRows = [storedRow(NEWEST - 3), storedRow(NEWEST - 2)];
  const seed = feeSeed({ last: NEWEST - 2, fees: NEWEST - 2, rows: feesRows });
  seed[KBLOCKS] = mkBlocks(blockRows);
  const before = clone(seed);
  c.eq(Object.keys(before[K1M].meta).sort(), ['last10m', 'lastBlock', 'lastChain', 'lastFees'], 'the fixture really is the old shape: four meta keys, no lastAttr, no firstBlock');
  c.t(!(KATTR in seed), 'and has no attr blob');
  const j = await runJob({ stubs: attrStubs({ [NEWEST - 1]: 'hashvault', [NEWEST]: 'support' }), seed });
  c.eq([j.status, j.json?.blocks, j.json?.fees, j.json?.attr], [200, 2, 2, 2], '200: blocks=2, fees=2, attr=2');
  c.eq(j.router.stored(KATTR)?.rows, [attrRowOf('hashvault', NEWEST - 1), attrRowOf('support', NEWEST)], 'two attribution rows');
  c.eq(j.router.stored(KBLOCKS)?.rows.slice(0, 2), blockRows, 'the stored block rows are untouched');
  c.eq(j.router.stored(KBLOCKS)?.rows.map((r) => r[0]), [NEWEST - 3, NEWEST - 2, NEWEST - 1, NEWEST], 'and the two new ones follow');
  c.eq(j.router.stored(KFEES)?.rows.slice(0, 2), feesRows, 'the stored fee rows are untouched');
  c.eq(j.router.stored(KFEES)?.rows.map((r) => r[0]), [NEWEST - 3, NEWEST - 2, NEWEST - 1, NEWEST], 'and the two new ones follow');
  c.eq(j.router.stored(K1M)?.samples.slice(0, 5), before[K1M].samples, 'the 1-minute samples are untouched (and one is appended)');
  c.eq(j.router.stored(K1M)?.meta, { last10m: NOW_S - 60, lastChain: NOW_S - 60, lastBlock: NEWEST, lastFees: NEWEST, lastAttr: NEWEST, firstBlock: NEWEST - 3 }, 'the meta gains lastAttr and firstBlock and keeps its four keys');
});


/* ── the feed ─────────────────────────────────────────────────────────── */
const pubRegistry = () =>
  REG.map((e) => ({ id: e.id, name: e.name, site: e.site, address: e.wallets[0].address, coinbasePayouts: e.coinbasePayouts === true, enabled: e.enabled === true, source: e.source ?? null, checked: e.checked ?? null, version: RV }));
const REG_KEYS9 = ['address', 'checked', 'coinbasePayouts', 'enabled', 'id', 'name', 'site', 'source', 'version'];
const attrBlobZ = () =>
  mkAttr([
    [3_299_000, 'supportxmr', 'viewkey', 0, 1, '3.1.2', 60, 1, 1],
    [3_299_001, null, null, null, 1, '1.2', 8, 0, 1],
    [3_299_002, 'p2pool', 'shape', null, 39, '1.2.3', 4, 1, 1],
    [3_299_003, 'supportxmr', 'guess', 0, 1, '1', null, 0, 1], // invalid: filtered out
    [3_299_004, 'hashvault', 'viewkey', 0, 1, '3.1.2', 17, 1, 1],
  ], '2026-12-21T12:29:00.000Z');
/* The four rule lines and the nine field names, typed out. A silent edit of any of them must fail this gate. The words are the
   handoff's (§3 item 5, backticks dropped); line 4 ends with the 8-tag cut the lead added. */
const ATTR_RULE_LITERAL = [
  "A pool is named only when the block itself proves it. viewkey: the coinbase output re-derives from the pool's published address and view key, and the pool took the whole reward or pays its miners inside the coinbase. shape: more than one output with tx_extra tags exactly 1·2·3, the form P2Pool builds; inferred, not proven.",
  'pool: null means nothing on the block proves a pool. It is not a solo block and not one pool. A pool that publishes no view key is never named here.',
  'rv is the registry version that judged the row. Rows are never re-judged. A height with no row was not examined.',
  "tags, nonce and mm describe the miner transaction's extra field: the tag order, the extra-nonce length in bytes, and the number of merge-mining tags; at most the first 8 tags are kept.",
];
const ATTR_FIELDS_LITERAL = ['height', 'pool', 'evidence', 'wallet', 'outputs', 'tags', 'nonce', 'mm', 'rv'];
const ATTR_EMPTY_SUMMARY = { from: null, to: null, blocks: 0, byPool: {}, unattributed: 0, mergeMined: 0 };
const flatSummary = (s) => (s ? { ...s, byPool: { ...s.byPool } } : s);

await runCase('AT16 attr feed · src=blockattr live envelope: exact keys, rows, rule, registry, summary, TTL, read-only token, one read of each of the two store keys', async (c) => {
  const r = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() } });
  c.eq([r.status, r.headers['cache-control']], [200, 's-maxage=60, stale-while-revalidate=300'], '200 with Cache-Control "s-maxage=60, stale-while-revalidate=300"');
  /* XMRIRISH-20261222-33: `claims` and its one read; verify-poolclaims.mjs types it out */
  c.eq(sortedKeys(r.json), ['claims', 'fields', 'registry', 'rows', 'rule', 'source', 'status', 'summary', 'updatedAt'], 'exactly the nine envelope keys');
  c.eq([r.json?.source, r.json?.status, r.json?.updatedAt], ['blockattr', 'live', '2026-12-21T12:29:00.000Z'], 'source blockattr, status live, updatedAt the blob\'s');
  c.eq(r.json?.fields, ATTR_FIELDS_LITERAL, 'fields: the nine columns, in this order');
  c.t(Array.isArray(r.json?.rule) && r.json.rule.length === 4 && ATTR_RULE_LITERAL.every((line, i) => r.json.rule[i] === line), 'rule: the four lines are, one by one and character for character, the literals typed in this gate');
  c.t(Array.isArray(r.json?.rule) && r.json.rule.length === 4 && r.json.rule.every((s) => typeof s === 'string' && s.length > 0 && !s.includes('\n')), 'rule: four non-empty one-line strings');
  c.eq(r.json?.rule, ATTR_RULE_LITERAL, 'and the whole rule array equals the typed literals (and the core\'s ATTR_RULE says the same)');
  c.eq([...core.ATTR_RULE], ATTR_RULE_LITERAL, 'core.ATTR_RULE is the typed literals');
  c.eq(r.json?.rows, attrBlobZ().rows.filter((_, i) => i !== 3), 'rows: the stored rows in order, the invalid one filtered out');
  c.eq(r.json?.registry, pubRegistry(), 'registry: the five pools, each projected to the nine public keys with its address (never the wallet list or key)');
  c.t(Array.isArray(r.json?.registry) && r.json.registry.length === 5 && r.json.registry.every((e) => eq(Object.keys(e).sort(), REG_KEYS9)), 'every registry entry has exactly the nine public keys');
  c.eq(r.json?.registry?.map((e) => e.id), REG.map((e) => e.id), 'in the registry\'s own order');
  c.eq(r.json?.summary, { from: 3_299_000, to: 3_299_004, blocks: 4, byPool: { supportxmr: { viewkey: 1, shape: 0 }, p2pool: { viewkey: 0, shape: 1 }, hashvault: { viewkey: 1, shape: 0 } }, unattributed: 1, mergeMined: 3 }, 'summary: counts over the four valid rows only');
  c.eq(r.router.calls.length, 2, 'exactly two store calls');
  c.eq([r.router.gets(KATTR).length, r.router.sets().length, r.router.offKv.length], [1, 0, 0], 'one GET of the attr key, no write, no non-store fetch');
  c.t(r.router.calls.every((x) => x.auth === `Bearer ${KV_READ_TOKEN}`), 'every store call carries the READ-ONLY token');
  c.t(r.router.calls.every((x) => x.auth !== `Bearer ${KV_WRITE_TOKEN}`), 'and none carries the write token');
  /* both tokens configured: the feed still uses the read-only one */
  const both = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() }, env: { KV_REST_API_TOKEN: KV_WRITE_TOKEN } });
  c.t(both.router.calls.length === 2 && both.router.calls.every((x) => x.auth === `Bearer ${KV_READ_TOKEN}`), 'with BOTH tokens configured the feed still sends the read-only one');
  c.eq(both.status, 200, 'control: and answers 200');
  c.eq(flatSummary(r.json?.summary), flatSummary(core.attrSummary(attrBlobZ().rows)), 'and the summary is the core\'s attrSummary of the stored rows');
});

await runCase('AT17 attr feed · degraded: empty, unconfigured, unreachable or wrong-shape store → 200 unavailable, s-maxage=30; unknown keys → 400', async (c) => {
  const live = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() } });
  const want = { source: 'blockattr', status: 'unavailable', updatedAt: null, rule: ATTR_RULE_LITERAL, fields: ATTR_FIELDS_LITERAL, rows: [], registry: live.json?.registry, summary: ATTR_EMPTY_SUMMARY, claims: require('../_claims-core.js').claimsDegraded() };
  c.eq(want.registry, pubRegistry(), 'control: the registry used in the expectation is the live one, and the five public projections');
  const check = (name, r) => {
    c.eq([r.status, r.headers['cache-control']], [200, 's-maxage=30'], `${name}: 200 and Cache-Control "s-maxage=30" (a degraded body is never cached at the live TTL)`);
    c.eq(r.json, want, `${name}: exactly the degraded envelope (status unavailable, rows [], the registry present, the empty summary)`);
    c.eq(r.router.sets().length + r.router.offKv.length, 0, `${name}: no write, no non-store fetch`);
  };
  const empty = await runFeeds({ src: 'blockattr' }, {});
  c.eq(empty.router.gets(KATTR).length, 1, 'empty store: the key was read');
  check('empty store', empty);
  const noenv = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() }, env: { KV_REST_API_URL: undefined, KV_REST_API_READ_ONLY_TOKEN: undefined } });
  c.eq(noenv.router.calls.length, 0, 'unconfigured: no fetch at all');
  check('unconfigured', noenv);
  const down = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() }, routerOpts: { getFail: true } });
  c.eq(down.router.gets(KATTR).length, 1, 'unreachable: the key was read (and failed)');
  check('unreachable store', down);
  for (const [name, blob] of [['v: 2', { v: 2, rows: [] }], ['rows missing', { v: 1 }], ['rows not an array', { v: 1, rows: {} }], ['an array', [1, 2]], ['a string', 'x'], ['a number', 5]]) {
    check(`wrong shape (${name})`, await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: blob } }));
  }
  const boom = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() }, throwFirstSetHeader: true });
  check('an exception inside the handler', boom);
  c.eq(boom.thrown, null, 'and nothing escapes the handler');
  /* a blob whose rows are all invalid is still LIVE (rows [] and the empty summary), not degraded */
  const allBad = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: mkAttr([[1, 2, 3]]) } });
  c.eq([allBad.status, allBad.json?.status, allBad.json?.rows, allBad.headers['cache-control']], [200, 'live', [], 's-maxage=60, stale-while-revalidate=300'], 'control: a well-formed blob with only invalid rows is live with rows [] (not degraded)');
  /* only `src` is accepted */
  for (const q of [{ src: 'blockattr', foo: '1' }, { src: 'blockattr', height: '3299999' }, { src: 'blockattr', pool: 'p2pool' }, { src: 'blockattr', limit: '5' }, { src: 'blockattr', n: '5' }, { src: 'blockattr', repo: 'a/b' }, { src: 'blockattr', handle: 'x' }, { src: 'blockattr', res: '10m' }]) {
    const r = await runFeeds(q, { seed: { [KATTR]: attrBlobZ() } });
    c.t(r.status === 400 && eq(r.json, { error: 'unknown parameter' }), `${show(q)} → 400 {error:"unknown parameter"} (${r.status} ${show(r.json)})`);
    c.eq(r.router.calls.length, 0, `${show(q)}: zero fetches`);
    c.t(!r.body.includes('foo') && !r.body.includes('3299999') && !r.body.includes('p2pool'), `${show(q)}: nothing echoed`);
  }
  c.t(feedsHandler.VALID_SRCS.includes('blockattr'), 'blockattr is in VALID_SRCS');
  c.t(['poolrecord', 'chainrecord', 'blockrecord', 'blockfees', 'codebase'].every((s) => feedsHandler.VALID_SRCS.includes(s)), 'and the existing sources are still listed');
});

await runCase('AT18 attr feed · no view key and no wallet list in the feed bytes, live or degraded', async (c) => {
  const live = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() } });
  const down = await runFeeds({ src: 'blockattr' }, { seed: { [KATTR]: attrBlobZ() }, routerOpts: { getFail: true } });
  const empty = await runFeeds({ src: 'blockattr' }, {});
  for (const [name, r] of [['live', live], ['unreachable', down], ['empty', empty]]) {
    c.eq(keyLeaks(r.body), [], `${name}: no registry view key in the response bytes`);
    c.eq(keyLeaks(JSON.stringify(r.headers)), [], `${name}: nor in the headers`);
    c.t((r.json?.registry ?? []).every((e) => !('viewKey' in e) && !('wallets' in e) && eq(Object.keys(e).sort(), REG_KEYS9)), `${name}: no registry entry carries viewKey or wallets, each has exactly the nine public keys`);
    c.t(r.json?.registry?.length === 5, `${name}: and the registry is present (5 entries)`);
  }
  /* controls: the detector sees a key when there is one */
  c.eq(keyLeaks(live.body.replace('"hashvault"', `"${VIEW_KEYS[1].key}"`)), [VIEW_KEYS[1].id], 'control: a view key planted in the live body is found (and only its pool id is reported)');
  c.eq(keyLeaks(JSON.stringify(REG.map((e) => ({ id: e.id, wallets: e.wallets })))).length, VIEW_KEYS.length, 'control: the raw registry (id and wallets) leaks every key and the detector counts them all');
  /* the feed is built from the registry itself: a registry entry carrying a key still never reaches the bytes */
  const env = core.attrEnvelope(attrBlobZ(), REG);
  c.eq(keyLeaks(JSON.stringify(env)), [], 'core.attrEnvelope given the RAW registry entries still leaks no key');
  c.t(env.registry.every((e) => eq(Object.keys(e).sort(), REG_KEYS9.filter((k) => k in e).sort()) && !('viewKey' in e) && !('wallets' in e)), 'and keeps none of viewKey or wallets');
  c.eq(keyLeaks(JSON.stringify(core.attrDegraded(REG))), [], 'core.attrDegraded given the raw registry leaks no key either');
  /* attrRegistry on its own (the envelope and the degraded body project AGAIN, so only a direct look sees a leak here) */
  const direct = core.attrRegistry(REG, RV);
  c.eq(direct.length, REG.length, 'core.attrRegistry(POOL_KEYS, version): one entry per pool');
  c.t(direct.every((e) => eq(Object.keys(e), ['id', 'name', 'site', 'address', 'coinbasePayouts', 'enabled', 'source', 'checked', 'version'])), 'core.attrRegistry: every entry has exactly the nine public keys, in this order');
  c.eq(keyLeaks(JSON.stringify(direct)), [], 'core.attrRegistry: its JSON holds no registry view key');
  /* the envelope and the degraded body handed the RAW entries (viewKey and wallets present) give out neither key name */
  for (const [name, body] of [['attrEnvelope', core.attrEnvelope(attrBlobZ(), REG)], ['attrDegraded', core.attrDegraded(REG)]]) {
    const regJson = JSON.stringify(body.registry);
    c.t(!regJson.includes('"viewKey"') && !regJson.includes('"wallets"'), `core.${name} given the RAW registry: no "viewKey" and no "wallets" in its registry`);
    c.eq(keyLeaks(JSON.stringify(body)), [], `core.${name} given the RAW registry: no view key in the whole body`);
    c.eq(body.registry.length, REG.length, `core.${name} given the RAW registry: one entry per pool`);
    c.t(body.registry.every((e) => Object.keys(e).every((k) => REG_KEYS9.includes(k))), `core.${name} given the RAW registry: every key of every entry is one of the nine public names`);
  }
});


/* ═════════════════════════════════════════════════════════════════════════
   Q · fees catch-up (XMRIRISH-20261221-25): the fees part walks the OLDEST pending
   heights from a cursor, never below the block record's oldest row, and a height
   the NODE failed on is retried for 30 blocks and then passed, while a height the
   BLOCK itself cannot give a row for is passed at once.
   ═════════════════════════════════════════════════════════════════════════ */
R.group('Q · fees catch-up (oldest first, floor, retry, pass)');

const heightOfTx = (hash) => Math.floor(txNum(hash) / 1000);
/* A node whose get_block / /get_transactions can be made to fail for chosen heights. \`counts\` is { height: nTxs }. */
function feeNode(counts, { nullBlock = [], nullTx = [], txOver = null, blockOver = {} } = {}, o = {}) {
  return mkStubs({
    ...o,
    rpc: (m, p, n) => {
      if (m === 'get_block') {
        if (nullBlock.includes(p.height)) return null;
        if (blockOver[p.height]) return blockOver[p.height];
        if (counts[p.height] !== undefined) return gbResult(p.height, { hashes: ftxs(p.height, counts[p.height]) });
      }
      return o.rpc ? o.rpc(m, p, n) : undefined;
    },
    rpcHttp: (path, params, n) => {
      if (path === '/get_transactions') {
        const h = heightOfTx(params.txs_hashes[0]);
        if (nullTx.includes(h)) return null;
        if (txOver && txOver[h]) return txOver[h](params);
      }
      return o.rpcHttp ? o.rpcHttp(path, params, n) : undefined;
    },
  });
}
const feeRowsOf = (j) => j.router.stored(KFEES)?.rows ?? [];

await runCase('Q1 fees catch-up · a node that answers nothing for three runs while blocks keep coming: the record catches up OLDEST first, two a run, with no gap and nothing invented', async (c) => {
  const B0 = NEWEST;
  const counts = { [B0 + 1]: 2, [B0 + 2]: 3, [B0 + 3]: 1, [B0 + 4]: 2, [B0 + 5]: 4 };
  let seed = feeSeed({ last: B0, fees: B0, rows: [refRow(B0, 0)] });
  let now = NOW_MS;
  const step = async (off, down) => {
    now += 60_000;
    const j = await runJob({ nowMs: now, stubs: feeNode(counts, { nullTx: down ? [B0 + 1, B0 + 2, B0 + 3, B0 + 4, B0 + 5] : [] }, { tip: nextTip(off) }), seed });
    seed = carry(j);
    return j;
  };
  const words = [];
  const runs = [];
  for (const [off, down] of [[2, true], [4, true], [5, true], [5, false], [5, false], [5, false], [5, false]]) {
    const j = await step(off, down);
    runs.push(j);
    words.push(j.json?.fees);
  }
  c.eq(runs.map((j) => j.status), [200, 200, 200, 200, 200, 200, 200], 'every run is 200 (a node that does not answer is "skipped", never a failure)');
  c.eq(words, ['skipped', 'skipped', 'skipped', 2, 2, 1, 'notdue'], 'fees per run: skipped x3 while the node is down, then 2, 2, 1 as it catches up, then notdue');
  c.eq(runs.slice(0, 3).map((j) => j.router.attempts(KFEES).length), [0, 0, 0], 'nothing is written to the fees blob while the node is down');
  c.eq(runs.slice(0, 3).map((j) => j.router.stored(K1M)?.meta?.lastFees), [B0, B0, B0], 'and the cursor stays at the last row (age <= 30: nothing is passed)');
  c.eq(runs.slice(0, 3).map((j) => j.json?.blocks), [2, 2, 1], 'meanwhile the block record kept up: blocks 2, 2, 1');
  c.eq(runs.slice(3, 6).map((j) => feeRowsOf(j).map((r) => r[0])), [[B0, B0 + 1, B0 + 2], [B0, B0 + 1, B0 + 2, B0 + 3, B0 + 4], [B0, B0 + 1, B0 + 2, B0 + 3, B0 + 4, B0 + 5]], 'the healthy runs append heights in order: B0+1,B0+2, then B0+3,B0+4, then B0+5 — oldest first, no gap');
  c.eq(feeRowsOf(runs[5]), [refRow(B0, 0), ...range(1, 5).map((i) => refRow(B0 + i, counts[B0 + i]))], 'every row is the hand-built row of its block');
  c.eq(runs.slice(3, 6).map((j) => j.router.stored(K1M)?.meta?.lastFees), [B0 + 2, B0 + 4, B0 + 5], 'meta.lastFees follows the newest height written');
  c.eq(runs.slice(3, 6).map((j) => asked(j).map((a) => a.length)), [[2, 3], [1, 2], [4]], 'each healthy run asked the node only for the transactions of the heights it wrote');
  c.eq([keysOf(runs[6].router.gets()), keysOf(runs[6].router.sets()), runs[6].stubs.rpcCalls.length + runs[6].stubs.httpCalls.length], [[K1M], [K1M], 0], 'the final run reads and writes only the 1-minute blob and calls no node');
});

await runCase('Q2 fees catch-up · a node failure on the OLDEST height stops the part there: asked again next run, written when the node answers, later heights never first', async (c) => {
  const N = NEWEST;
  const counts = { [N - 1]: 3, [N]: 2 };
  const seed = () => feeSeed({ last: N, fees: N - 2, rows: [refRow(N - 2, 0)], first: N - 2 });
  for (const [name, node] of [
    ['get_block returns nothing', () => feeNode(counts, { nullBlock: [N - 1] })],
    ['/get_transactions returns nothing', () => feeNode(counts, { nullTx: [N - 1] })],
    ['a short /get_transactions batch', () => feeNode(counts, { txOver: { [N - 1]: () => ({ txs: [], status: 'OK' }) } })],
  ]) {
    const bad = await runJob({ stubs: node(), seed: seed() });
    c.eq([bad.status, bad.json?.fees, bad.router.attempts(KFEES).length], [200, 'skipped', 0], `${name}: 200, fees=skipped, no fees write`);
    c.eq(heightsOf(bad.stubs.blockCalls()), [N - 1], `${name}: only the oldest height was asked for; the newer one was not even tried`);
    c.eq(bad.router.stored(K1M)?.meta?.lastFees, N - 2, `${name}: the cursor did not move`);
    const good = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts), seed: carry(bad) });
    c.eq(heightsOf(good.stubs.blockCalls()), [N - 1, N], `${name}: the next run asks for the same oldest height again, then the next`);
    c.eq([good.json?.fees, feeRowsOf(good).map((r) => r[0])], [2, [N - 2, N - 1, N]], `${name}: and writes both, oldest first`);
    c.eq(feeRowsOf(good).slice(1), [refRow(N - 1, 3), refRow(N, 2)], `${name}: the rows are the hand-built ones`);
  }
  /* the newer height failing instead: the older row is written, the newer waits */
  const newer = await runJob({ stubs: feeNode(counts, { nullTx: [N] }), seed: seed() });
  c.eq([newer.json?.fees, feeRowsOf(newer).map((r) => r[0]), newer.router.stored(K1M)?.meta?.lastFees], [1, [N - 2, N - 1], N - 1], 'control: only the newer height fails → the older row is written, the cursor is the older height');
});

await runCase('Q3 fees catch-up · a height the node keeps failing on is retried while it is 30 blocks or fewer below the newest, and passed at 31', async (c) => {
  const L = NEWEST;
  c.eq(core.FEES_RETRY_BLOCKS, 30, 'FEES_RETRY_BLOCKS is 30');
  const counts = Object.fromEntries(range(L - 40, L).map((h) => [h, 2]));
  const run = (age, extra = {}) => {
    const h = L - age;
    return runJob({ stubs: feeNode(counts, extra), seed: feeSeed({ last: L, fees: h - 1, rows: [refRow(h - 1, 0)], first: h - 1 }) });
  };
  for (const [kind, opt] of [['get_block', (h) => ({ nullBlock: [h] })], ['/get_transactions', (h) => ({ nullTx: [h] })]]) {
    const a30 = await run(30, opt(L - 30));
    c.eq([a30.json?.fees, a30.router.attempts(KFEES).length, a30.router.stored(K1M)?.meta?.lastFees], ['skipped', 0, L - 31], `${kind}: age 30 → retried: fees=skipped, no row, the cursor stays at L-31`);
    c.eq(heightsOf(a30.stubs.blockCalls()), [L - 30], `${kind}: age 30: only that height was asked (the part stops at it)`);
    const a31 = await run(31, opt(L - 31));
    c.eq([a31.json?.fees, a31.router.attempts(KFEES).length, a31.router.stored(K1M)?.meta?.lastFees], ['skipped', 0, L - 31], `${kind}: age 31 → passed: fees=skipped, no row, the cursor MOVES to L-31`);
    c.eq(heightsOf(a31.stubs.blockCalls()), [L - 31], `${kind}: age 31: the part stops at the passed height (L-30 waits for the next run)`);
    const after = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts), seed: carry(a31) });
    c.eq(heightsOf(after.stubs.blockCalls()), [L - 30, L - 29], `${kind}: the next run goes on from L-30 and never asks for the passed L-31`);
    c.eq(feeRowsOf(after).map((r) => r[0]), [L - 32, L - 30, L - 29], `${kind}: the record has no row for the passed height`);
    const keep = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts, opt(L - 30)), seed: carry(a30) });
    c.eq([keep.json?.fees, heightsOf(keep.stubs.blockCalls())], ['skipped', [L - 30]], `${kind}: a height at age 30 is asked again, run after run`);
  }
  /* the window's 2nd height ages differently from the first: the age is measured per height */
  const second = await runJob({ stubs: feeNode(counts, { nullBlock: [L - 30] }), seed: feeSeed({ last: L, fees: L - 32, rows: [refRow(L - 32, 0)], first: L - 32 }) });
  c.eq([heightsOf(second.stubs.blockCalls()), second.router.stored(K1M)?.meta?.lastFees, second.json?.fees], [[L - 31, L - 30], L - 31, 1], 'a window [L-31, L-30]: L-31 is written, L-30 (age 30, failing) is retried and the cursor is L-31');
});

await runCase('Q4 fees catch-up · a block that cannot give a row is passed AT ONCE: the next height is written in the same run and the passed one is never asked again', async (c) => {
  const [h1, h2, h3] = [NEWEST - 2, NEWEST - 1, NEWEST];
  const dup = ftxs(h1, 1)[0];
  const cases = {
    'more than 2000 ids': { counts: { [h1]: 2001, [h2]: 3, [h3]: 1 }, http: false },
    'fewer ids than num_txes': { blockOver: { [h1]: gbResult(h1, { hashes: ftxs(h1, 2), numTxes: 3 }) } },
    'a duplicate id': { blockOver: { [h1]: gbResult(h1, { hashes: [dup, dup] }) } },
    'a malformed id': { blockOver: { [h1]: gbResult(h1, { hashes: [ftxs(h1, 1)[0], 'not-a-txid'] }) } },
  };
  for (const [name, spec] of Object.entries(cases)) {
    const counts = { [h1]: 2, [h2]: 3, [h3]: 1, ...(spec.counts || {}) };
    const seed = () => feeSeed({ last: h3, fees: h1 - 1, rows: [refRow(h1 - 1, 0)], first: h1 - 1 });
    const j = await runJob({ stubs: feeNode(counts, { blockOver: spec.blockOver || {} }), seed: seed() });
    c.eq([j.status, j.json?.fees], [200, 1], `${name}: 200, fees=1 (the next height\'s row, in the SAME run)`);
    c.eq(heightsOf(j.stubs.blockCalls()), [h1, h2], `${name}: both window heights were fetched`);
    c.eq(asked(j), [ftxs(h2, 3)], `${name}: /get_transactions was asked only for the good block (none for the passed one)`);
    c.eq(feeRowsOf(j), [refRow(h1 - 1, 0), refRow(h2, 3)], `${name}: no row for the passed height, the next height's row follows`);
    c.eq(j.router.stored(K1M)?.meta?.lastFees, h2, `${name}: the cursor is the height WRITTEN (past the passed one)`);
    const next = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts, { blockOver: spec.blockOver || {} }), seed: carry(j) });
    c.eq([heightsOf(next.stubs.blockCalls()), next.json?.fees], [[h3], 1], `${name}: the next run asks only for the height after (the passed one is never asked again)`);
    c.eq(feeRowsOf(next).map((r) => r[0]), [h1 - 1, h2, h3], `${name}: the record has a hole at the passed height and nothing invented`);
  }
  /* the window [a height that gives a ROW, then a block-caused miss]: one row, and the cursor is the PASSED height */
  const missAfter = {
    'more than 2000 ids': { counts: { [h2]: 2001 } },
    'fewer ids than num_txes': { blockOver: { [h2]: gbResult(h2, { hashes: ftxs(h2, 2), numTxes: 3 }) } },
  };
  for (const [name, spec] of Object.entries(missAfter)) {
    const counts = { [h1]: 2, [h2]: 3, [h3]: 1, ...(spec.counts || {}) };
    const node = () => feeNode(counts, { blockOver: spec.blockOver || {} });
    const j = await runJob({ stubs: node(), seed: feeSeed({ last: h3, fees: h1 - 1, rows: [refRow(h1 - 1, 0)], first: h1 - 1 }) });
    c.eq([j.status, j.json?.fees], [200, 1], `[row, miss] ${name}: 200, fees=1 (the first height's row)`);
    c.eq(feeRowsOf(j), [refRow(h1 - 1, 0), refRow(h1, 2)], `[row, miss] ${name}: one new row, for the first height only`);
    c.eq(j.router.stored(K1M)?.meta?.lastFees, h2, `[row, miss] ${name}: meta.lastFees is the PASSED height, not the newest row written`);
    const next = await runJob({ nowMs: NOW_MS + 60_000, stubs: node(), seed: carry(j) });
    c.eq([heightsOf(next.stubs.blockCalls()), next.json?.fees], [[h3], 1], `[row, miss] ${name}: the next run does not ask for the passed height again`);
  }
});

await runCase('Q5 fees catch-up · a pruned, partial or in-pool answer is the NODE\'s: retried, never passed within 30 blocks, never half a row', async (c) => {
  const [h1, h2, h3] = [NEWEST - 2, NEWEST - 1, NEWEST];
  const counts = { [h1]: 3, [h2]: 2, [h3]: 1 };
  const seed = () => feeSeed({ last: h3, fees: h1 - 1, rows: [refRow(h1 - 1, 0)], first: h1 - 1 });
  const PRUNED = 'ab'.repeat(100);
  const mutate = (fn) => ({ [h1]: (params) => { const txs = params.txs_hashes.map((h) => txEntry(h)); fn(txs); return { txs, status: 'OK' }; } });
  const bads = {
    'an entry without a fee': mutate((t) => { t[1].as_json = JSON.stringify({ version: 2, rct_signatures: { type: 6 } }); }),
    'an entry still in the pool': mutate((t) => { t[1].in_pool = true; }),
    'an entry with only its pruned half': mutate((t) => { delete t[1].as_hex; t[1].pruned_as_hex = PRUNED; }),
    'an entry from another block': mutate((t) => { t[1].block_height = h1 - 1; }),
    'a short batch (one transaction missing)': { [h1]: (params) => ({ txs: params.txs_hashes.slice(1).map((h) => txEntry(h)), status: 'OK' }) },
    'a long batch (one transaction too many)': { [h1]: (params) => ({ txs: [...params.txs_hashes, params.txs_hashes[0]].map((h) => txEntry(h)), status: 'OK' }) },
    'a stranger (an id that was not asked)': { [h1]: (params) => ({ txs: [txEntry(params.txs_hashes[0]), txEntry(params.txs_hashes[1]), txEntry(ftxs(h2, 1)[0])], status: 'OK' }) },
  };
  for (const [name, txOver] of Object.entries(bads)) {
    const j = await runJob({ stubs: feeNode(counts, { txOver }), seed: seed() });
    c.eq([j.status, j.json?.fees, j.router.attempts(KFEES).length], [200, 'skipped', 0], `${name}: 200, fees=skipped, nothing written`);
    c.eq(j.router.stored(K1M)?.meta?.lastFees, h1 - 1, `${name}: the cursor did NOT move (the oldest height is retried, not passed)`);
    c.eq(heightsOf(j.stubs.blockCalls()), [h1], `${name}: the later height was not tried`);
    const good = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts), seed: carry(j) });
    c.eq([good.json?.fees, feeRowsOf(good).map((r) => r[0])], [2, [h1 - 1, h1, h2]], `${name}: a healthy next run writes the retried height and the one after it`);
    c.eq(feeRowsOf(good).slice(1), [refRow(h1, 3), refRow(h2, 2)], `${name}: both are the complete hand-built rows`);
  }
  /* control: the same harness with a healthy node writes the row */
  const ok = await runJob({ stubs: feeNode(counts), seed: seed() });
  c.eq([ok.json?.fees, feeRowsOf(ok).map((r) => r[0])], [2, [h1 - 1, h1, h2]], 'control: with no mutation the same window writes two rows');
});

await runCase('Q6 fees catch-up · nothing below the block record\'s oldest row is ever read', async (c) => {
  const L = NEWEST;
  const counts = Object.fromEntries(range(L - 400, L).map((h) => [h, 1]));
  /* the cursor is far below the oldest recorded block: the first height asked is that oldest row */
  const oldest = L - 5;
  const rows = [storedRow(oldest), storedRow(oldest + 1), storedRow(L)];
  const far = await runJob({ stubs: feeNode(counts), seed: feeSeed({ last: L, fees: L - 300, rows: [refRow(L - 300, 0)], first: oldest }) });
  c.eq(heightsOf(far.stubs.blockCalls()), [oldest, oldest + 1], 'the first height asked is the oldest block row (firstBlock hint), not cursor+1');
  c.eq(feeRowsOf(far).map((r) => r[0]), [L - 300, oldest, oldest + 1], 'and the rows written are exactly those two heights');
  /* the blocks blob read THIS run beats a stale meta.firstBlock */
  const seed = feeSeed({ last: L, fees: L - 300, rows: [refRow(L - 300, 0)], first: L - 400 });
  seed[KBLOCKS] = mkBlocks(rows);
  const blobWins = await runJob({ stubs: feeNode(counts, {}, { tip: nextTip(1) }), seed });
  const floorFromBlob = oldest;
  c.eq(heightsOf(blobWins.stubs.blockCalls()).filter((h) => h < floorFromBlob), [], 'a stale meta.firstBlock far below the blob\'s oldest row: no height below the blob\'s oldest row is asked for');
  c.eq(heightsOf(blobWins.stubs.blockCalls()).slice(0, 1), [L + 1], 'control: the block part\'s own new block is fetched (the block blob was read this run)');
  c.eq(blobWins.router.stored(K1M)?.meta?.firstBlock, oldest, 'and meta.firstBlock is healed to the blob\'s oldest row');
  c.eq(feeRowsOf(blobWins).map((r) => r[0]).filter((h) => h > L - 300), [oldest, oldest + 1], 'the rows written start at the blob\'s oldest row');
  /* no floor known at all: skipped before any store read of the fees key and before any node call */
  const noFloor = await runJob({ stubs: feeNode(counts), seed: feeSeed({ last: L, fees: L - 300, rows: [refRow(L - 300, 0)] }) });
  c.eq([noFloor.json?.fees, noFloor.router.gets(KFEES).length, noFloor.stubs.rpcCalls.length + noFloor.stubs.httpCalls.length], ['skipped', 0, 0], 'no floor: fees=skipped, the fees key is not read, no node call');
  c.eq(noFloor.router.attempts(KFEES).length, 0, 'and nothing is written');
  /* control: the same seed with a floor does the work */
  const withFloor = await runJob({ stubs: feeNode(counts), seed: feeSeed({ last: L, fees: L - 300, rows: [refRow(L - 300, 0)], first: oldest }) });
  c.eq(withFloor.json?.fees, 2, 'control: the same state with meta.firstBlock set writes two rows');
});

await runCase('Q7 fees catch-up · at most FEES_PER_RUN rows a run; a passed-only run writes no fees blob; no call after FEES_END_MS', async (c) => {
  const L = NEWEST;
  c.eq(core.FEES_PER_RUN, 2, 'FEES_PER_RUN is 2');
  const counts = Object.fromEntries(range(L - 20, L).map((h) => [h, 1]));
  const many = await runJob({ stubs: feeNode(counts), seed: feeSeed({ last: L, fees: L - 10, rows: [refRow(L - 10, 0)], first: L - 10 }) });
  c.eq([many.json?.fees, feeRowsOf(many).length, heightsOf(many.stubs.blockCalls())], [2, 3, [L - 9, L - 8]], 'ten behind: exactly two rows are written, for the two oldest heights');
  /* a run that only PASSES: no fees-blob write, meta.lastFees = the cursor, the passed height is not asked again */
  const h1 = L - 1;
  const only = await runJob({ stubs: feeNode({ ...counts, [h1]: 2 }, { blockOver: { [h1]: gbResult(h1, { hashes: ftxs(h1, 2), numTxes: 3 }), [L]: gbResult(L, { hashes: ftxs(L, 1), numTxes: 2 }) } }), seed: feeSeed({ last: L, fees: h1 - 1, rows: [refRow(h1 - 1, 0)], first: h1 - 1 }) });
  c.eq([only.json?.fees, only.router.attempts(KFEES).length, only.router.gets(KFEES).length], ['skipped', 0, 1], 'two passed heights, no row: fees=skipped, the fees key read once and NOT written');
  c.eq(only.router.stored(K1M)?.meta?.lastFees, L, 'meta.lastFees is the newest passed height');
  c.eq(JSON.stringify(only.router.stored(KFEES)), JSON.stringify(mkFees([refRow(h1 - 1, 0)])), 'the stored fees blob is byte-identical');
  c.eq(only.stubs.txCalls().length, 0, 'and no /get_transactions was asked');
  const again = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts), seed: carry(only) });
  c.eq([again.json?.fees, again.stubs.rpcCalls.length + again.stubs.httpCalls.length], ['notdue', 0], 'the next run: nothing pending, no node call');
  /* FEES_END_MS: no height is tried once the run is 30,000 ms old, 29,999 ms is still fine */
  for (const [elapsed, want] of [[29_999, [L - 9, L - 8]], [30_000, [L - 9]]]) {
    let after = false;
    const j = await runJob({
      clock: () => 1_000_000 + (after ? elapsed : 0),
      stubs: feeNode(counts, {}, { rpcHttp: () => { after = true; return undefined; } }),
      seed: feeSeed({ last: L, fees: L - 10, rows: [refRow(L - 10, 0)], first: L - 10 }),
    });
    c.eq(heightsOf(j.stubs.blockCalls()), want, `${elapsed} ms after the first height: get_block calls ${show(want)}`);
    c.eq(feeRowsOf(j).map((r) => r[0]).slice(1), want, `${elapsed} ms: the rows written are those heights`);
  }
  /* a run that starts the fees part after FEES_START_BUDGET_MS (25 s) does not start it */
  const late = await runJob({ clock: jumpClock(25_000), stubs: feeNode(counts), seed: feeSeed({ last: L, fees: L - 10, rows: [refRow(L - 10, 0)], first: L - 10 }) });
  c.eq([late.json?.fees, late.stubs.rpcCalls.length + late.stubs.httpCalls.length, late.router.gets(KFEES).length], ['skipped', 0, 0], 'a run already 25,000 ms old: fees=skipped, no store read of the fees key, no node call');
});


/* ── Q8-Q10: the operator's reset, the first attempt, and the run's own time limit ── */
/* one node for the three cases: every block in `byH` ({ height: [nTxs, vectorName] }) carries n real-shaped transactions
   (for the fee row) AND the named vector's coinbase (for the attr row). */
const fullNode = (byH, o = {}, fo = {}) => {
  const counts = {};
  const blockOver = {};
  for (const [h, [n, name]] of Object.entries(byH)) {
    counts[h] = n;
    blockOver[h] = gbResult(Number(h), { hashes: ftxs(Number(h), n), json: minerJson(VEC[name], ftxs(Number(h), n)) });
  }
  return feeNode(counts, { blockOver, ...fo }, o);
};
/* the state after the operator's reset: a 1-minute blob from a record that was led AHEAD, and none of the three record blobs */
const resetSeed = (first = NEWEST - 500) => ({
  [K1M]: mk1m(mkRing(5, NOW_S - 60), { ...dueMeta(NEWEST + 60), lastFees: NEWEST + 20, lastAttr: NEWEST + 20, firstBlock: first }),
});
const blobHeights = (j, key) => (j.router.stored(key)?.rows ?? []).map((r) => r[0]);

await runCase('Q8 fees catch-up · after the operator\'s reset the old cursor is not trusted: no height is lost', async (c) => {
  const N = NEWEST;
  const names = ['support', 'hashvault', 'ocean', 'xmrpool'];
  const byH = Object.fromEntries(names.map((nm, i) => [N + i, [i + 1, nm]]));
  /* (a) the record was led ahead; the blobs are gone */
  const a = await runJob({ stubs: fullNode(byH), seed: resetSeed() });
  c.eq([a.status, a.json?.blocks, a.json?.fees, a.json?.attr], [200, 1, 1, 1], 'Q8(a) the run re-anchors: 200, blocks=1, fees=1, attr=1');
  c.eq(blobHeights(a, KBLOCKS), [N], 'Q8(a) one block row, for NEWEST (not for the old record\'s height)');
  c.eq(feeRowsOf(a), [refRow(N, 1)], 'Q8(a) one fee row, the hand-built row of NEWEST');
  c.eq(a.router.stored(KATTR)?.rows, [attrRowOf('support', N)], 'Q8(a) one attr row, the hand-written row of the real supportxmr coinbase');
  const m = a.router.stored(K1M)?.meta;
  c.eq([m?.lastBlock, m?.lastFees, m?.lastAttr, m?.firstBlock], [N, N, N, N], 'Q8(a) meta.lastBlock, lastFees, lastAttr and firstBlock are all NEWEST (the old record\'s +60, +20, +20 and firstBlock are gone)');
  c.eq(heightsOf(a.stubs.blockCalls()), [N], 'Q8(a) the only get_block is the block part\'s one for NEWEST (fees and attr reuse that answer)');
  /* (b) three more runs, one new block each: nothing is missing at any height */
  let prev = a;
  for (let k = 1; k <= 3; k++) {
    prev = await runJob({ nowMs: NOW_MS + 60_000 * k, stubs: fullNode(byH, { tip: nextTip(k) }), seed: carry(prev) });
    c.eq([prev.json?.blocks, prev.json?.fees, prev.json?.attr], [1, 1, 1], `Q8(b) run ${k}: blocks=1, fees=1, attr=1`);
  }
  const all = [N, N + 1, N + 2, N + 3];
  c.eq(blobHeights(prev, KBLOCKS), all, 'Q8(b) every height has a block row');
  c.eq(blobHeights(prev, KFEES), all, 'Q8(b) every height has a fee row');
  c.eq(blobHeights(prev, KATTR), all, 'Q8(b) every height has an attr row');
  c.eq(feeRowsOf(prev), all.map((h, i) => refRow(h, i + 1)), 'Q8(b) the fee rows are the hand-built rows');
  c.eq(prev.router.stored(KATTR)?.rows, all.map((h, i) => attrRowOf(names[i], h)), 'Q8(b) the attr rows are the hand-written rows of their vectors');
  const pm = prev.router.stored(K1M)?.meta;
  c.eq([pm?.lastBlock, pm?.lastFees, pm?.lastAttr, pm?.firstBlock], [N + 3, N + 3, N + 3, N], 'Q8(b) at the end every hint is the newest height and firstBlock is still NEWEST');
  /* (c) the very first run ever: no blobs at all gives the same three rows */
  const first = await runJob({ stubs: fullNode(byH), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(null)) } });
  c.eq([first.json?.blocks, first.json?.fees, first.json?.attr], [1, 1, 1], 'Q8(c) the very first run: blocks=1, fees=1, attr=1');
  c.eq([blobHeights(first, KBLOCKS), feeRowsOf(first), first.router.stored(KATTR)?.rows], [[N], [refRow(N, 1)], [attrRowOf('support', N)]], 'Q8(c) the same three rows as after the reset');
  const fm = first.router.stored(K1M)?.meta;
  c.eq([fm?.lastBlock, fm?.lastFees, fm?.lastAttr, fm?.firstBlock], [N, N, N, N], 'Q8(c) and the same four hints');
  /* (d) only the blocks blob is gone, and the fees blob is 20 above the new record: waited out, untouched */
  const seedD = {
    [K1M]: mk1m(mkRing(5, NOW_S - 60), { ...dueMeta(N + 60), lastFees: N + 20, lastAttr: N + 20, firstBlock: N - 500 }),
    [KFEES]: mkFees([refRow(N + 19, 0), refRow(N + 20, 2)]),
  };
  const d = await runJob({ stubs: fullNode(byH), seed: seedD });
  c.eq([d.json?.blocks, d.json?.fees], [1, 'notdue'], 'Q8(d) the blocks blob is rebuilt (blocks=1) and fees is notdue');
  c.eq(d.router.attempts(KFEES).length, 0, 'Q8(d) no write of the fees blob');
  c.eq(JSON.stringify(d.router.stored(KFEES)), JSON.stringify(seedD[KFEES]), 'Q8(d) the fees blob is byte-identical');
  c.eq(d.stubs.txCalls().length, 0, 'Q8(d) no /get_transactions was asked');
  /* a NORMAL run keeps its hints: the resets are only for a run that re-anchored (no extra store read, no hint lost) */
  const norm = await runJob({ stubs: fullNode({ [N]: [2, 'support'] }), seed: feeSeed({ last: N - 1, fees: N - 1, rows: [refRow(N - 1, 0)], first: N - 1, attr: N - 1, extra: { [KATTR]: mkAttr([attrRowOf('hashvault', N - 1)]) } }) });
  c.eq([norm.json?.blocks, norm.json?.fees, norm.json?.attr], [1, 1, 1], 'Q8 control: a normal run (the record has its blocks) writes one row of each');
  c.eq(blobHeights(norm, KFEES), [N - 1, N], 'Q8 control: the fees blob keeps its older row and gains NEWEST');
  c.eq(blobHeights(norm, KATTR), [N - 1, N], 'Q8 control: the attr blob keeps its older row and gains NEWEST');
  c.eq(keysOf(norm.router.gets()), [K1M, KBLOCKS, KATTR, KFEES], 'Q8 control: a normal run reads the 1m, blocks, attr and fees blobs once each (the resets add no read)');
  const idle = await runJob({ nowMs: NOW_MS + 60_000, stubs: fullNode({}), seed: carry(norm) });
  c.eq([idle.json?.blocks, idle.json?.fees, idle.json?.attr, keysOf(idle.router.gets())], ['notdue', 'notdue', 'notdue', [K1M]], 'Q8 control: the next idle minute is notdue everywhere and reads only the 1-minute blob');
  const im = idle.router.stored(K1M)?.meta;
  c.eq([im?.lastBlock, im?.lastFees, im?.lastAttr], [N, N, N], 'Q8 control: its hints are still NEWEST');
  /* a normal run keeps a PASSED-ONLY cursor (above the newest fee row) and an attr hint that says "judged": the resets are for a re-anchored record only */
  const seedK = feeSeed({ last: N - 1, fees: N - 3, rows: [refRow(N - 5, 0)], first: N - 5, attr: N });
  seedK[KBLOCKS] = mkBlocks(range(N - 5, N - 1).map((h) => storedRow(h)));
  const keep = await runJob({ stubs: feeNode(Object.fromEntries(range(N - 6, N).map((h) => [h, 1]))), seed: seedK });
  c.eq([keep.json?.blocks, keep.json?.fees, keep.json?.attr], [1, 2, 'notdue'], 'Q8 control: a normal run with a cursor ahead of the newest fee row and an attr hint at NEWEST: blocks=1, fees=2, attr=notdue');
  c.eq(heightsOf(keep.stubs.blockCalls()), [N, N - 2, N - 1], 'Q8 control: fees goes on from the HINT (N-2, N-1), not from the newest row (N-4, N-3): the passed heights are not asked again');
  c.eq(feeRowsOf(keep).map((r) => r[0]), [N - 5, N - 2, N - 1], 'Q8 control: the fee rows written are N-2 and N-1');
  c.eq(keep.router.gets(KATTR).length, 0, 'Q8 control: the attr blob is NOT read (the hint kept: no extra store read)');
  const km = keep.router.stored(K1M)?.meta;
  c.eq([km?.lastBlock, km?.lastFees, km?.lastAttr], [N, N - 1, N], 'Q8 control: lastFees follows the rows written and lastAttr is still NEWEST');
});


await runCase('Q9 fees catch-up · an old height cut by the run\'s own time limit is not given up; only a height that was the FIRST tried of its run is passed', async (c) => {
  const L = NEWEST;
  const counts = Object.fromEntries(range(L - 80, L).map((h) => [h, 1]));
  const seed = () => feeSeed({ last: L, fees: L - 60, rows: [refRow(L - 60, 0)], first: L - 60 });
  const [h1, h2] = [L - 59, L - 58];
  /* the first height answers, then the run's 30,000 ms are used up while the SECOND height's get_block is in flight; the node answers every call */
  const st = feeNode(counts);
  const cut = await runJob({ clock: () => 1_000_000 + (st.blockCalls().length >= 2 ? 30_000 : 0), stubs: st, seed: seed() });
  c.eq([cut.status, cut.json?.fees], [200, 1], 'a 60-block backlog, the second height cut by FEES_END_MS: 200, fees=1');
  c.eq(heightsOf(cut.stubs.blockCalls()), [h1, h2], 'both window heights were fetched (the cut came after the second get_block)');
  c.eq(asked(cut), [ftxs(h1, 1)], 'but /get_transactions was asked only for the first height');
  c.eq(feeRowsOf(cut), [refRow(L - 60, 0), refRow(h1, 1)], 'the first height\'s row is written and nothing for the second');
  c.eq(cut.router.stored(K1M)?.meta?.lastFees, h1, 'meta.lastFees is the FIRST height (the second, 59 blocks old, is NOT passed)');
  const next = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts), seed: carry(cut) });
  c.eq(heightsOf(next.stubs.blockCalls()), [h2, h2 + 1], 'the next run starts with the second height');
  c.eq([next.json?.fees, feeRowsOf(next).map((r) => r[0])], [2, [L - 60, h1, h2, h2 + 1]], 'and writes it, with the one after it: no hole at the second height');
  c.eq(feeRowsOf(next).slice(2), [refRow(h2, 1), refRow(h2 + 1, 1)], 'both rows are the hand-built ones');
  /* the same for a SECOND height the node fails on (not the clock): an old height that is not the first of its run is retried, not passed */
  for (const [name, opt] of [['/get_transactions returns nothing', { nullTx: [h2] }], ['get_block returns nothing', { nullBlock: [h2] }]]) {
    const j = await runJob({ stubs: feeNode(counts, opt), seed: seed() });
    c.eq([j.json?.fees, feeRowsOf(j).map((r) => r[0]), j.router.stored(K1M)?.meta?.lastFees], [1, [L - 60, h1], h1], `${name} on the second height (59 blocks old): its sibling's row is written and the cursor is the FIRST height`);
    const after = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts), seed: carry(j) });
    c.eq([heightsOf(after.stubs.blockCalls()), feeRowsOf(after).map((r) => r[0])], [[h2, h2 + 1], [L - 60, h1, h2, h2 + 1]], `${name}: the next run asks for the second height again and writes it`);
  }
  /* an old height that is the FIRST one tried in its run and fails is passed (31 below the newest or more), as in Q3 */
  for (const [name, opt] of [['/get_transactions returns nothing', { nullTx: [h1] }], ['get_block returns nothing', { nullBlock: [h1] }]]) {
    const j = await runJob({ stubs: feeNode(counts, opt), seed: seed() });
    c.eq([j.json?.fees, j.router.attempts(KFEES).length, j.router.stored(K1M)?.meta?.lastFees], ['skipped', 0, h1], `${name} on the FIRST height (59 blocks old): passed: fees=skipped, no fees write, the cursor moves to it`);
    c.eq(heightsOf(j.stubs.blockCalls()), [h1], `${name}: the part stops at the passed height`);
    const after = await runJob({ nowMs: NOW_MS + 60_000, stubs: feeNode(counts), seed: carry(j) });
    c.eq([heightsOf(after.stubs.blockCalls()), feeRowsOf(after).map((r) => r[0])], [[h2, h2 + 1], [L - 60, h2, h2 + 1]], `${name}: the next run goes on from the height after and never asks for the passed one`);
  }
  /* the boundary on a first height: 30 below is retried, 31 below is passed (the same rule, now keyed to the first height of the run) */
  for (const [age, want] of [[30, L - 31], [31, L - 31]]) {
    const h = L - age;
    const j = await runJob({ stubs: feeNode(counts, { nullTx: [h] }), seed: feeSeed({ last: L, fees: h - 1, rows: [refRow(h - 1, 0)], first: h - 1 }) });
    c.eq(j.router.stored(K1M)?.meta?.lastFees, want, `age ${age}: the first height failing leaves the cursor at ${want === h ? 'it (passed)' : 'the height below it (retried)'}`);
  }
});

await runCase('Q10 fees catch-up · a failed first attempt with no cursor is retried, not lost', async (c) => {
  const N = NEWEST;
  const byH = { [N]: [2, 'support'], [N + 1]: [3, 'hashvault'] };
  const fresh = () => ({ [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(null)) });
  for (const [name, seed] of [['an empty store', fresh], ['the state after the operator\'s reset (Q8a)', resetSeed]]) {
    const bad = await runJob({ stubs: fullNode(byH, {}, { nullTx: [N] }), seed: seed() });
    c.eq([bad.status, bad.json?.blocks, bad.json?.fees, bad.json?.attr], [200, 1, 'skipped', 1], `${name}: /get_transactions fails: 200, the block and attr rows are written, fees=skipped`);
    c.eq([bad.router.attempts(KFEES).length, bad.router.stored(KFEES)], [0, null], `${name}: no fees blob is written`);
    c.eq(bad.router.stored(K1M)?.meta?.lastFees, N - 1, `${name}: meta.lastFees is lastBlock - 1`);
    c.eq(bad.router.stored(K1M)?.meta?.lastBlock, N, `${name}: (meta.lastBlock is NEWEST)`);
    const good = await runJob({ nowMs: NOW_MS + 60_000, stubs: fullNode(byH, { tip: nextTip(1) }), seed: carry(bad) });
    c.eq([good.json?.blocks, good.json?.fees], [1, 2], `${name}: the next run, one new block and a healthy node: blocks=1, fees=2`);
    c.eq(feeRowsOf(good), [refRow(N, 2), refRow(N + 1, 3)], `${name}: BOTH heights are written, the failed one first`);
    c.eq(good.router.stored(K1M)?.meta?.lastFees, N + 1, `${name}: and meta.lastFees is the newest height`);
    const healthy = await runJob({ stubs: fullNode(byH), seed: seed() });
    c.eq([healthy.json?.fees, feeRowsOf(healthy), healthy.router.stored(K1M)?.meta?.lastFees], [1, [refRow(N, 2)], N], `${name}: control: with a healthy node the same first run writes its one row and the cursor is NEWEST`);
  }
  /* a fees-blob WRITE failure on a first run: nothing was stored, and the re-anchor rule has already put the fees cursor just below the first recorded
     block (NEWEST - 1), so the next run asks for NEWEST again */
  const wf = await runJob({ stubs: fullNode(byH), seed: fresh(), routerOpts: { setFail: (k) => k === KFEES } });
  c.eq([wf.status, wf.json?.error, wf.json?.fees], [500, 'store write failed', 'failed'], 'a fees-blob write failure on a first run: 500 "store write failed", fees=failed');
  c.eq([wf.router.attempts(KFEES).length, wf.router.stored(KFEES), wf.router.stored(K1M)?.meta?.lastFees], [1, null, N - 1], 'the write was attempted, nothing is stored, and meta.lastFees is NEWEST - 1 (the re-anchor cursor, just below the first recorded block), not null and not NEWEST');
  const again = await runJob({ nowMs: NOW_MS + 60_000, stubs: fullNode(byH), seed: carry(wf) });
  c.eq([again.json?.fees, feeRowsOf(again)], [1, [refRow(N, 2)]], 'the next run (store healthy) writes the first-run row');
  /* a failure that is not the node's but the store's READ of the fees blob leaves the cursor where the re-anchor rule put it as well: NEWEST - 1 */
  const rf = await runJob({ stubs: fullNode(byH), seed: fresh(), routerOpts: { getFail: (k) => k === KFEES } });
  c.eq([rf.json?.fees, rf.router.attempts(KFEES).length, rf.router.stored(K1M)?.meta?.lastFees], ['failed', 0, N - 1], 'an unreadable fees blob on a first run: fees=failed, nothing written, meta.lastFees is NEWEST - 1 (the re-anchor cursor), not null');
  const rfNext = await runJob({ nowMs: NOW_MS + 60_000, stubs: fullNode(byH, { tip: nextTip(1) }), seed: carry(rf) });
  c.eq([rfNext.json?.blocks, rfNext.json?.fees, feeRowsOf(rfNext)], [1, 2, [refRow(N, 2), refRow(N + 1, 3)]], 'the next run (store healthy, one new block): the first-run height is written first, then the new one');
  /* a store the re-anchor rule does not touch: block rows and a block hint that agree (not started over), but neither a fees hint nor a fees row (the state a
     record written before the fees part existed is in): the first-run rule asks for the newest block only, and a RETRY there leaves the cursor just below it */
  const noFees = () => blockSeed({ last: N, rows: [storedRow(N)], fees: null, first: N - 4 });
  const nf = await runJob({ stubs: fullNode(byH, {}, { nullTx: [N] }), seed: noFees() });
  c.eq([nf.json?.blocks, nf.json?.fees, nf.router.attempts(KFEES).length, nf.router.stored(K1M)?.meta?.lastFees], ['notdue', 'skipped', 0, N - 1], 'block rows and no fees hint or row: /get_transactions fails on the first-run height: fees=skipped, nothing written, meta.lastFees is NEWEST - 1 (the first-run cursor)');
  const nfNext = await runJob({ nowMs: NOW_MS + 60_000, stubs: fullNode(byH, { tip: nextTip(1) }), seed: carry(nf) });
  c.eq([nfNext.json?.blocks, nfNext.json?.fees, feeRowsOf(nfNext)], [1, 2, [refRow(N, 2), refRow(N + 1, 3)]], 'the next run, one new block: the failed first-run height is written first, then the new one (the cursor held it)');
});

/* ═════════════════════════════════════════════════════════════════════════
   Q11-Q12 · the re-anchor rule (XMRIRISH-20261221-25, Part C): a record found started over (no usable newest row and no trusted
   hint, a 1-minute blob with no hint at all, or a blocks blob whose newest row is BELOW meta.lastBlock) puts the fees cursor just
   below the oldest recorded block and clears the attr hint, whichever run finds it; a fees part that is skipped, fails or cannot
   read its blob loses nothing. Every fee row and attr row is the HAND-BUILT row of its height (refRow / attrRowOf).
   ═════════════════════════════════════════════════════════════════════════ */
const CAT_NAMES = ['support', 'hashvault', 'ocean', 'xmrpool'];
const catTxs = (h) => 1 + (h % 3); // 1..3 transactions in block h
const catName = (h) => CAT_NAMES[h % 4]; // which real coinbase block h carries
/* a node for heights a..b (each with catTxs(h) real-shaped transactions and its named coinbase); `fo` = { nullBlock, nullTx }, `o` = mkStubs options (the tip) */
const catNode = (a, b, fo = {}, o = {}) => fullNode(Object.fromEntries(range(a, b).map((h) => [h, [catTxs(h), catName(h)]])), o, fo);
const catFees = (hs) => hs.map((h) => refRow(h, catTxs(h)));
const catAttr = (hs) => hs.map((h) => attrRowOf(catName(h), h));
const metaOf = (j) => j.router.stored(K1M)?.meta;
const hintsOf = (j) => [metaOf(j)?.lastBlock, metaOf(j)?.lastFees, metaOf(j)?.lastAttr, metaOf(j)?.firstBlock];
const ringsOf = (j) => [blobHeights(j, KBLOCKS), blobHeights(j, KFEES), blobHeights(j, KATTR)];
const wordsOf = (j) => [j.status, j.json?.blocks, j.json?.fees, j.json?.attr];
const lostK1M = { setFail: (k) => k === K1M }; // the 1-minute write (the LAST write of a run) fails: 500 "store write failed"
const freshStore = () => ({ [K1M]: mk1m(mkRing(5, NOW_S - 60), dueMeta(null)) });

await runCase('Q11 fees catch-up · a record found started over is re-anchored by whichever run finds it: after a lost 1-minute write, a skipped fees part, or three slow runs, every recorded height has its fee row and its attr row', async (c) => {
  const N = NEWEST;
  const node = (k = 0, fo = {}) => catNode(N, N + 8, fo, k === 0 ? {} : { tip: nextTip(k) });
  const step = (prev, k, o = {}) => runJob({ nowMs: NOW_MS + 60_000 * k, stubs: node(k), seed: carry(prev), ...o });
  const oldMeta = resetSeed()[K1M].meta;
  /* (a) the operator's reset: the three record blobs are gone, the 1-minute blob still holds the OLD record's hints (60 ahead), and the resetting
     run's OWN 1-minute write fails */
  const a0 = await runJob({ stubs: node(0), seed: resetSeed(), routerOpts: lostK1M });
  c.eq([a0.status, a0.json?.error, a0.json?.blocks, a0.json?.fees, a0.json?.attr], [500, 'store write failed', 1, 1, 1], 'Q11(a) the resetting run: 500 "store write failed", and blocks=1, fees=1, attr=1');
  c.eq(ringsOf(a0), [[N], [N], [N]], 'Q11(a) the blocks, fees and attr blobs hold NEWEST, written before the 1-minute blob');
  c.eq([a0.router.attempts(K1M).length, a0.router.stored(K1M)?.meta], [1, oldMeta], 'Q11(a) precondition: the 1-minute write was attempted and the store still holds the OLD hints (lastBlock +60, lastFees +20, lastAttr +20)');
  const a1 = await step(a0, 1);
  c.eq(wordsOf(a1), [200, 1, 1, 1], 'Q11(a) run 1 (the next healthy run, over the store as it really is): 200, blocks=1, fees=1, attr=1');
  c.eq(heightsOf(a1.stubs.blockCalls()), [N + 1], 'Q11(a) run 1: the only get_block is the block part\'s one for NEWEST + 1 (fees and attr reuse that answer)');
  c.eq(ringsOf(a1), [[N, N + 1], [N, N + 1], [N, N + 1]], 'Q11(a) run 1 found the record started over (the blob\'s newest row is BELOW the old hint) and the new height has a block row, a fee row and an attr row');
  c.eq(hintsOf(a1), [N + 1, N + 1, N + 1, N], 'Q11(a) run 1: meta.lastBlock, lastFees, lastAttr are NEWEST + 1 (the old +60 and +20 hints are gone), firstBlock is NEWEST');
  let a = a1;
  for (let k = 2; k <= 3; k++) {
    a = await step(a, k);
    c.eq(wordsOf(a), [200, 1, 1, 1], `Q11(a) run ${k}: 200, blocks=1, fees=1, attr=1`);
  }
  const allA = [N, N + 1, N + 2, N + 3];
  c.eq(ringsOf(a), [allA, allA, allA], 'Q11(a) at the end every height from the re-anchored one has a block row, a fee row and an attr row');
  c.eq(feeRowsOf(a), catFees(allA), 'Q11(a) the fee rows are the hand-built rows');
  c.eq(a.router.stored(KATTR)?.rows, catAttr(allA), 'Q11(a) the attr rows are the hand-written rows of their coinbases');
  c.eq(hintsOf(a), [N + 3, N + 3, N + 3, N], 'Q11(a) at the end every hint is the newest height and firstBlock is still NEWEST');
  /* (b) the same reset and lost write, with the fees part SKIPPED on the resetting run (it begins past 25 s) */
  const b0 = await runJob({ clock: jumpClock(25_000), stubs: node(0), seed: resetSeed(), routerOpts: lostK1M });
  c.eq([b0.status, b0.json?.error, b0.json?.blocks, b0.json?.fees, b0.json?.attr], [500, 'store write failed', 1, 'skipped', 1], 'Q11(b) the resetting run: its fees part is skipped (past 25 s) and its 1-minute write fails');
  c.eq([b0.router.stored(KFEES), b0.router.attempts(KFEES).length, blobHeights(b0, KBLOCKS), blobHeights(b0, KATTR)], [null, 0, [N], [N]], 'Q11(b) there is no fees blob; the blocks and attr blobs hold NEWEST');
  c.eq(b0.router.stored(K1M)?.meta, oldMeta, 'Q11(b) precondition: the store still holds the OLD hints');
  const b1 = await step(b0, 1);
  c.eq(wordsOf(b1), [200, 1, 2, 1], 'Q11(b) run 1: fees=2 (the first recorded height AND the new one)');
  c.eq(feeRowsOf(b1), catFees([N, N + 1]), 'Q11(b) run 1: the first recorded block has its fee row, then the new height, in height order');
  c.eq(heightsOf(b1.stubs.blockCalls()), [N + 1, N], 'Q11(b) run 1: the block part asks for NEWEST + 1, the fees part asks again only for NEWEST (no answer of this run holds it)');
  const b2 = await step(b1, 2);
  c.eq([wordsOf(b2), feeRowsOf(b2), b2.router.stored(KATTR)?.rows, hintsOf(b2)], [[200, 1, 1, 1], catFees([N, N + 1, N + 2]), catAttr([N, N + 1, N + 2]), [N + 2, N + 2, N + 2, N]], 'Q11(b) run 2: every height N .. N + 2 has a fee row and an attr row, and every hint is NEWEST + 2');
  /* (c) a first start on an empty store: the first three runs reach the fees part past 25 s while a block arrives each run */
  let slow = null;
  const slowRuns = [];
  for (let k = 0; k < 3; k++) {
    slow = await runJob({ nowMs: NOW_MS + 60_000 * k, clock: jumpClock(25_000), stubs: node(k), seed: k === 0 ? freshStore() : carry(slow) });
    slowRuns.push(slow);
  }
  c.eq(slowRuns.map(wordsOf), [[200, 1, 'skipped', 1], [200, 1, 'skipped', 1], [200, 1, 'skipped', 1]], 'Q11(c) the three slow runs: 200, blocks=1, fees=skipped, attr=1 each');
  c.eq(slowRuns.map((j) => j.router.attempts(KFEES).length), [0, 0, 0], 'Q11(c) nothing is written to the fees blob while the part is skipped');
  c.eq(slowRuns.map((j) => metaOf(j)?.lastFees), [N - 1, N - 1, N - 1], 'Q11(c) meta.lastFees stays just below the first recorded block (NEWEST - 1) through all three');
  c.eq(blobHeights(slow, KBLOCKS), [N, N + 1, N + 2], 'Q11(c) the block record holds the three heights');
  const healthy = [];
  let cp = slow;
  for (let k = 3; k <= 5; k++) {
    cp = await step(cp, k);
    healthy.push(cp);
  }
  c.eq(healthy.map(wordsOf), [[200, 1, 2, 1], [200, 1, 2, 1], [200, 1, 2, 1]], 'Q11(c) the three healthy runs: fees=2 each (two a run)');
  c.eq(healthy.map((j) => feeRowsOf(j).map((r) => r[0])), [[N, N + 1], [N, N + 1, N + 2, N + 3], range(N, N + 5)], 'Q11(c) the fee rows come OLDEST first, two a run, from the first recorded block');
  c.eq(feeRowsOf(cp), catFees(range(N, N + 5)), 'Q11(c) every recorded height has its hand-built fee row');
  c.eq(healthy.map((j) => metaOf(j)?.lastFees), [N + 1, N + 3, N + 5], 'Q11(c) meta.lastFees follows the rows written');
  c.eq(heightsOf(healthy[0].stubs.blockCalls()), [N + 3, N, N + 1], 'Q11(c) the first healthy run: its block part asks for NEWEST + 3, its fees part for the two oldest heights');
  const idle = await runJob({ nowMs: NOW_MS + 60_000 * 6, stubs: node(5), seed: carry(cp) });
  c.eq([idle.json?.blocks, idle.json?.fees, keysOf(idle.router.gets()), idle.stubs.blockCalls().length], ['notdue', 'notdue', [K1M], 0], 'Q11(c) the minute after: nothing pending, one read, no get_block');
  /* (d) a first start whose first run skips the fees part AND loses its 1-minute write: the store keeps NO hint at all */
  const d0 = await runJob({ clock: jumpClock(25_000), stubs: node(0), seed: freshStore(), routerOpts: lostK1M });
  c.eq([d0.status, d0.json?.error, d0.json?.blocks, d0.json?.fees, d0.json?.attr], [500, 'store write failed', 1, 'skipped', 1], 'Q11(d) the first run: fees=skipped and the 1-minute write fails');
  c.eq([d0.router.stored(K1M)?.meta?.lastBlock, d0.router.stored(K1M)?.meta?.lastFees, blobHeights(d0, KBLOCKS), d0.router.stored(KFEES)], [null, undefined, [N], null], 'Q11(d) precondition: the 1-minute blob still holds no hint, the blocks blob holds NEWEST, there is no fees blob');
  const d1 = await step(d0, 1);
  c.eq(wordsOf(d1), [200, 1, 2, 1], 'Q11(d) run 1: fees=2');
  c.eq(feeRowsOf(d1), catFees([N, N + 1]), 'Q11(d) run 1: the first recorded block still gets its fee row, and the new height follows it');
  const d2 = await step(d1, 2);
  c.eq([feeRowsOf(d2), d2.router.stored(KATTR)?.rows, hintsOf(d2)], [catFees([N, N + 1, N + 2]), catAttr([N, N + 1, N + 2]), [N + 2, N + 2, N + 2, N]], 'Q11(d) run 2: every height has its fee row and its attr row, and every hint is NEWEST + 2');
});

await runCase('Q12 fees catch-up · a damaged newest fee row is the cursor and the refusal key; a failed block fetch after a reset passes no height; a refused tip, a deleted 1-minute blob and a quiet minute change nothing they should not', async (c) => {
  const N = NEWEST;
  const node = (k = 0, fo = {}, a = N, b = N + 8) => catNode(a, b, fo, k === 0 ? {} : { tip: nextTip(k) });
  const step = (prev, k, fo = {}) => runJob({ nowMs: NOW_MS + 60_000 * k, stubs: node(k, fo), seed: carry(prev) });
  /* (e) a damaged newest fee row 5 above the newest block: nothing below it is pending, so the fees part makes no node call until the record passes it */
  const dmg = [N + 5, 'x'];
  const dmgRows = [refRow(N - 5, 0), dmg];
  let e = await runJob({ stubs: node(0), seed: feeSeed({ last: N, fees: N - 1, rows: dmgRows, first: N - 5 }) });
  c.eq([e.status, e.json?.fees, e.router.attempts(KFEES).length, e.stubs.blockCalls().length, e.stubs.txCalls().length], [200, 'notdue', 0, 0, 0], 'Q12(e) a damaged newest fee row 5 above the newest block: fees=notdue, no fees write, no get_block, no /get_transactions');
  c.eq(metaOf(e)?.lastFees, N + 5, 'Q12(e) the cursor is the damaged row\'s height');
  for (let k = 1; k <= 5; k++) {
    e = await step(e, k);
    c.eq([e.json?.blocks, e.json?.fees, heightsOf(e.stubs.blockCalls()), e.stubs.txCalls().length, e.router.attempts(KFEES).length], [1, 'notdue', [N + k], 0, 0], `Q12(e) run ${k} (block ${N + k}, not past the damaged row): fees=notdue, the only get_block is the block part's, no /get_transactions, no fees write`);
  }
  c.eq([JSON.stringify(e.router.stored(KFEES)?.rows), metaOf(e)?.lastFees], [JSON.stringify(dmgRows), N + 5], 'Q12(e) after five runs the stored fee rows are untouched and the cursor is still the damaged row\'s height');
  e = await step(e, 6);
  c.eq([e.json?.fees, heightsOf(e.stubs.blockCalls()), feeRowsOf(e)], [1, [N + 6], [...dmgRows, refRow(N + 6, catTxs(N + 6))]], 'Q12(e) once the record passes it (block N + 6) the rows resume above it: the hand-built row follows the damaged one, which is never dropped or repaired');
  e = await step(e, 7);
  c.eq([e.json?.fees, feeRowsOf(e), metaOf(e)?.lastFees], [1, [...dmgRows, ...catFees([N + 6, N + 7])], N + 7], 'Q12(e) and the next height after that, in order');
  /* one 30 above is waited for; one 31 above is refused: nothing written */
  const far = (h) => feeSeed({ last: N, fees: N - 1, rows: [refRow(N - 5, 0), [h, 'x']], first: N - 5 });
  const e30 = await runJob({ stubs: node(0), seed: far(N + 30) });
  c.eq([e30.status, e30.json?.fees, e30.router.attempts(KFEES).length, e30.stubs.blockCalls().length], [200, 'notdue', 0, 0], 'Q12(e) a damaged newest fee row 30 above the newest block: 200, fees=notdue, nothing written, no get_block');
  const e31 = await runJob({ stubs: node(0), seed: far(N + 31) });
  c.eq([e31.status, e31.json?.error, e31.json?.fees, e31.router.attempts(KFEES).length, e31.stubs.blockCalls().length, e31.stubs.txCalls().length], [500, 'block tip refused', 'failed', 0, 0, 0], 'Q12(e) a damaged newest fee row 31 above: fees=failed, 500 "block tip refused", nothing written to the fees blob, no node call');
  c.eq(JSON.stringify(e31.router.stored(KFEES)), JSON.stringify(far(N + 31)[KFEES]), 'Q12(e) the refused fees blob is byte-identical (rows and updatedAt)');
  /* (f) after a reset with the lost 1-minute write, runs whose get_block fails in the block part */
  const f0 = await runJob({ stubs: node(0), seed: resetSeed(), routerOpts: lostK1M });
  c.eq([f0.status, ringsOf(f0), metaOf(f0)?.lastBlock], [500, [[N], [N], [N]], N + 60], 'Q12(f) the resetting run: 500, the three blobs hold NEWEST, the store still holds the old +60 hint');
  let f = f0;
  for (let k = 1; k <= 2; k++) {
    f = await step(f, k, { nullBlock: [N + 1] });
    c.eq([f.status, f.json?.blocks, f.json?.fees, heightsOf(f.stubs.blockCalls())], [200, 'skipped', 'notdue', [N + 1]], `Q12(f) run ${k}, get_block(N + 1) fails: blocks=skipped, fees=notdue, the only get_block is the block part's, no height is asked of the node by the fees part`);
    c.eq([metaOf(f)?.lastBlock, metaOf(f)?.lastFees, blobHeights(f, KFEES)], [N, N, [N]], `Q12(f) run ${k}: meta.lastBlock is the blob's newest height (NEWEST, not the old +60 hint) and meta.lastFees is NEWEST: no height is passed for age`);
  }
  f = await step(f, 3);
  c.eq([f.json?.blocks, f.json?.fees, f.json?.attr], [3, 2, 3], 'Q12(f) run 3 (healthy): three blocks, two fee rows (the oldest two), three attr rows');
  f = await step(f, 4);
  c.eq([f.json?.blocks, f.json?.fees], [1, 2], 'Q12(f) run 4: one block, the two fee rows that waited');
  c.eq(ringsOf(f), [range(N, N + 4), range(N, N + 4), range(N, N + 4)], 'Q12(f) at the end no height is missing from the block, fee or attr record');
  c.eq([feeRowsOf(f), f.router.stored(KATTR)?.rows], [catFees(range(N, N + 4)), catAttr(range(N, N + 4))], 'Q12(f) the rows are the hand-built ones');
  /* (g1) a node whose tip is far too low, then too high, over an honest store, and over the store a lost write leaves */
  const honest = () => {
    const sd = feeSeed({ last: N, fees: N, rows: catFees([N - 1, N]), first: N - 1, attr: N, extra: { [KATTR]: mkAttr(catAttr([N - 1, N])) } });
    sd[KBLOCKS] = mkBlocks([storedRow(N - 1), storedRow(N)]);
    return sd;
  };
  const lost = () => ({ ...honest(), [K1M]: resetSeed(N - 1)[K1M] });
  for (const [store, seed, want] of [['an honest store', honest, [N, N, N, N - 1]], ['the store a lost write leaves (old +60 / +20 hints)', lost, [N + 60, N + 20, N + 20, N - 1]]]) {
    const before = seed();
    for (const [name, height] of [['far too low', N - 100], ['far too high', N + 1000]]) {
      const j = await runJob({ stubs: catNode(N - 1, N + 8, {}, { tip: fixTip({ height }) }), seed: seed() });
      c.eq([j.status, j.json?.error, j.json?.blocks, j.json?.fees, j.json?.attr], [500, 'block tip refused', 'failed', 'skipped', 'skipped'], `Q12(g) ${name} tip over ${store}: 500 "block tip refused", blocks=failed, fees and attr skipped`);
      c.eq([j.router.attempts(KBLOCKS).length, j.router.attempts(KFEES).length, j.router.attempts(KATTR).length, j.stubs.blockCalls().length], [0, 0, 0, 0], `Q12(g) ${name} tip over ${store}: no record blob is written, no get_block`);
      c.eq(hintsOf(j), want, `Q12(g) ${name} tip over ${store}: no hint is cleared or moved (lastBlock, lastFees, lastAttr, firstBlock as seeded)`);
      c.eq([KBLOCKS, KFEES, KATTR].map((k) => JSON.stringify(j.router.stored(k))), [KBLOCKS, KFEES, KATTR].map((k) => JSON.stringify(before[k])), `Q12(g) ${name} tip over ${store}: the three record blobs are byte-identical`);
    }
  }
  /* (g2) the 1-minute blob deleted over a healthy store: no stored row changes, no height is asked twice, the node is asked what the control asks */
  const healthyStore = () => {
    const sd = feeSeed({ last: N, fees: N, rows: catFees([N - 2, N - 1, N]), first: N - 2, attr: N, extra: { [KATTR]: mkAttr(catAttr([N - 2, N - 1, N])) } });
    sd[KBLOCKS] = mkBlocks([N - 2, N - 1, N].map((h) => storedRow(h)));
    return sd;
  };
  const gone = (() => { const sd = healthyStore(); delete sd[K1M]; return sd; })();
  c.t(!(K1M in gone) && KBLOCKS in gone && KFEES in gone && KATTR in gone, 'Q12(g) precondition: the deleted-blob store has no 1-minute blob and all three record blobs');
  let del = null;
  let ctl = null;
  const asks = [];
  for (let k = 0; k <= 2; k++) {
    del = await runJob({ nowMs: NOW_MS + 60_000 * k, stubs: node(k, {}, N - 2), seed: k === 0 ? gone : carry(del) });
    ctl = await runJob({ nowMs: NOW_MS + 60_000 * k, stubs: node(k, {}, N - 2), seed: k === 0 ? healthyStore() : carry(ctl) });
    asks.push(...heightsOf(del.stubs.blockCalls()));
    c.eq([heightsOf(del.stubs.blockCalls()), asked(del)], [heightsOf(ctl.stubs.blockCalls()), asked(ctl)], `Q12(g) run ${k}: with the 1-minute blob deleted the node is asked for exactly the blocks and transactions the control (blob kept) asks for`);
    c.eq(wordsOf(del), wordsOf(ctl), `Q12(g) run ${k}: the same words as the control`);
  }
  c.eq(asks, [N + 1, N + 2], 'Q12(g) over three runs the heights asked of get_block are NEWEST + 1 and NEWEST + 2, once each, none already stored');
  const prefix = (j, key) => JSON.stringify(j.router.stored(key)?.rows.slice(0, 3));
  c.eq([KBLOCKS, KFEES, KATTR].map((k) => prefix(del, k)), [KBLOCKS, KFEES, KATTR].map((k) => JSON.stringify(healthyStore()[k].rows)), 'Q12(g) the three stored rows of each record that were there before are unchanged');
  c.eq([ringsOf(del), feeRowsOf(del).slice(3), del.router.stored(KATTR)?.rows.slice(3)], [[range(N - 2, N + 2), range(N - 2, N + 2), range(N - 2, N + 2)], catFees([N + 1, N + 2]), catAttr([N + 1, N + 2])], 'Q12(g) the two new heights have their block, fee and attr rows, hand-built');
  c.eq(hintsOf(del), [N + 2, N + 2, N + 2, N - 2], 'Q12(g) the hints are NEWEST + 2 (firstBlock the oldest stored block)');
  /* (g3) a quiet minute still makes one store read and one store write, also right after a run that re-anchored */
  const ra = await step(await runJob({ stubs: node(0), seed: resetSeed(), routerOpts: lostK1M }), 1);
  const quiet = await runJob({ nowMs: NOW_MS + 60_000 * 2, stubs: node(1), seed: carry(ra) });
  c.eq([wordsOf(quiet), keysOf(quiet.router.gets()), keysOf(quiet.router.sets()), quiet.stubs.rpcCalls.length + quiet.stubs.httpCalls.length], [[200, 'notdue', 'notdue', 'notdue'], [K1M], [K1M], 0], 'Q12(g) a quiet minute (no new block): blocks, fees and attr notdue, ONE store read and ONE store write (the 1-minute blob), no node call');
  c.eq(JSON.stringify(ringsOf(quiet)), JSON.stringify(ringsOf(ra)), 'Q12(g) a quiet minute changes no record');
});


/* ═════════════════════════════════════════════════════════════════════════
   L · large batches and a cursor left far behind (XMRIRISH-20261221-26): a batch over
   the 2 MB of every other read is read whole through the job's OWN callers, one over
   8 MB is refused, and the catch-up starts no lower than a full ring can hold.
   ═════════════════════════════════════════════════════════════════════════ */
R.group('L · large batches, and the oldest row the ring can hold');

/* An answer served as a real stream, 64 KB at a time. `st`: how much of it the reader took, and whether it cancelled. */
const PIECE = 64 * 1024;
function streamed(bytes) {
  const st = { size: bytes.length, sent: 0, cancelled: false };
  const body = new ReadableStream({
    pull(ctl) {
      if (st.sent >= bytes.length) { ctl.close(); return; }
      const next = Math.min(bytes.length, st.sent + PIECE);
      ctl.enqueue(bytes.subarray(st.sent, next));
      st.sent = next;
    },
    cancel() { st.cancelled = true; },
  });
  return { st, res: { ok: true, status: 200, body } };
}
/* A /get_transactions answer in monerod's shape, where every transaction is sent twice (`txs[]`, and again in
   the older `txs_as_hex` / `txs_as_json`), the last copy padded until the body is exactly `size` bytes. */
function batchBytes(ids, size) {
  const txs = ids.map((h) => txEntry(h));
  const o = { status: 'OK', txs, txs_as_hex: txs.map((t) => t.as_hex), txs_as_json: [''] };
  const bare = JSON.stringify(o).length;
  if (size < bare) throw new Error(`the batch alone weighs ${bare} bytes, ${size} asked`);
  o.txs_as_json = ['0'.repeat(size - bare)];
  return Buffer.from(JSON.stringify(o));
}
/* Every node, over `fetch`: `stubs` says what the node knows, `txBytes(ids)` is its /get_transactions answer. */
function overFetch(stubs, txBytes) {
  const tx = [];
  const json = (o) => streamed(Buffer.from(JSON.stringify(o))).res;
  const node = async (url, init) => {
    const { host, pathname } = new URL(url);
    const p = init?.body ? JSON.parse(init.body) : {};
    if (pathname === '/json_rpc') {
      if (p.method === 'get_info') return json({ result: { ...(await stubs.tipInfo()), nettype: 'mainnet', block_weight_limit: LIMIT } });
      if (p.method === 'get_fee_estimate') return json({ result: { fees: FIX_TIERS, status: 'OK' } });
      return json({ result: await stubs.rpc(p.method, p.params) });
    }
    if (pathname === '/get_transaction_pool_stats') return json({ pool_stats: { txs_total: 1, bytes_total: 2000 }, status: 'OK' });
    if (pathname === '/get_transaction_pool') return json({ transactions: [pentry(1)], status: 'OK' });
    if (pathname === '/get_transactions') {
      const s = streamed(txBytes(p.txs_hashes));
      tx.push({ host, ids: p.txs_hashes, st: s.st });
      return s.res;
    }
    return undefined;
  };
  return { tx, node };
}
/* One run of the job with NO node caller injected: `readPool`, the shaper, the tip, `rpc` and `rpcHttp` are its defaults. */
const OWN_CALLERS = { readPool: undefined, shapeMempool: undefined, tipInfo: undefined, rpc: undefined, rpcHttp: undefined };
async function runOwn(stubs, txBytes, seed, nowMs = NOW_MS) {
  const net = overFetch(stubs, txBytes);
  _resetHealth();
  try {
    const j = await runJob({ stubs, seed, nowMs, inject: OWN_CALLERS, routerOpts: { node: net.node } });
    return { ...j, tx: net.tx, cold: nodesFor('mainnet').filter((n) => isNodeCold(n)).length };
  } finally {
    _resetHealth(); // the health map is the module's own: leave it as it was found
  }
}
const oneBehind = () => feeSeed({ last: NEWEST, fees: NEWEST - 1, rows: [refRow(NEWEST - 1, 0)], first: NEWEST - 1 });

await runCase('L1 job · a batch over 2 MB gives its fee row through the job\'s own rpcHttp, with only fetch stubbed', async (c) => {
  const N = NEWEST;
  /* the first batch of block 3,833,079, which production refused all evening on 2026-12-21, and the heaviest one measured */
  for (const size of [2_111_633, 2_966_301]) {
    const j = await runOwn(stubsFor({ [N]: 100 }), (ids) => batchBytes(ids, size), oneBehind());
    c.eq([j.thrown, j.status, j.json?.pool, j.json?.fees], [null, 200, 'appended', 1], `${size} bytes: 200, pool=appended, fees=1`);
    c.eq(feeRowsOf(j), [refRow(N - 1, 0), refRow(N, 100)], `${size} bytes: the row is the hand-built one, from all 100 transactions`);
    c.eq(j.router.stored(K1M)?.meta?.lastFees, N, `${size} bytes: the cursor moves to the block`);
    c.eq(j.tx.map((x) => [x.ids, x.st]), [[ftxs(N, 100), { size, sent: size, cancelled: false }]], `${size} bytes: one node is asked once and its answer is read to the last byte`);
    c.eq([j.cold, j.warns], [0, []], `${size} bytes: no node is marked cold, nothing is warned about`);
    c.t(logTail(j)?.includes(' fees=1 '), `${size} bytes: the log line says fees=1 (${logTail(j)})`);
    c.eq([j.router.offKv, j.stubs.httpCalls, j.stubs.mempoolCalls], [[], [], 0], `${size} bytes: control: every node call went over fetch, none through an injected stub`);
  }
});

await runCase('L2 job · a batch over 8 MB is refused by the same path and its stream cancelled; the height waits and the next run writes it', async (c) => {
  const N = NEWEST;
  const all = nodesFor('mainnet').length;
  const big = batchBytes(ftxs(N, 100), MAX_TX_LIST_BYTES + 8 * PIECE);
  const j = await runOwn(stubsFor({ [N]: 100 }), () => big, oneBehind());
  c.eq([j.thrown, j.status, j.json?.pool, j.json?.fees], [null, 200, 'appended', 'skipped'], '200, pool=appended, fees=skipped');
  c.eq([j.router.attempts(KFEES).length, j.router.stored(K1M)?.meta?.lastFees], [0, N - 1], 'no fees write, and the cursor stays below the block');
  c.eq([new Set(j.tx.map((x) => x.host)).size, j.tx.length, j.cold], [all, all, all], `each of the ${all} nodes is asked once and marked cold`);
  c.t(j.tx.every((x) => x.st.cancelled && x.st.sent >= MAX_TX_LIST_BYTES && x.st.sent <= MAX_TX_LIST_BYTES + 3 * PIECE && x.st.sent < x.st.size),
    `every stream is cancelled at the 8 MB cap, not before it and not at its end (${show(j.tx.map((x) => x.st))})`);
  c.eq(j.warns.filter((w) => w.endsWith(' /get_transactions body-too-large')).length, all, 'and the log names the reason once for each node');
  const next = await runOwn(stubsFor({ [N]: 100 }), (ids) => batchBytes(ids, 2_111_633), carry(j), NOW_MS + 60_000);
  c.eq([next.json?.fees, feeRowsOf(next)], [1, [refRow(N - 1, 0), refRow(N, 100)]], 'the next run asks for the same block again and writes its row');
});

await runCase('L3 fees catch-up · it starts no lower than lastBlock - 239, the oldest row the ring can hold, and the block record\'s oldest row still wins when higher', async (c) => {
  const L = NEWEST;
  c.eq([core.FEES_MAX, core.BLOCKS_MAX], [240, 720], 'the fee ring holds 240 rows, the block record 720');
  const first = async (cursor, floor) => {
    const j = await runJob({ stubs: feeNode({}), seed: feeSeed({ last: L, fees: cursor, rows: [refRow(cursor, 0)], first: floor }) });
    return [L - heightsOf(j.stubs.blockCalls())[0], j.json?.fees];
  };
  /* [how far the cursor is behind, how far back the block record goes, the age of the first height asked] */
  for (const [behind, back, want, why] of [
    [800, 719, 239, 'a cursor 800 behind over a full block record starts at lastBlock - 239'],
    [800, 240, 239, 'a block record one row deeper than the ring does not lower it'],
    [800, 239, 239, 'the two bounds meet at 239'],
    [800, 238, 238, 'the block record\'s oldest row wins as soon as it is higher'],
    [800, 100, 100, 'and when it is much higher'],
    [241, 719, 239, 'a cursor 241 behind skips one height'],
    [240, 719, 239, 'a cursor 240 behind skips none'],
    [239, 719, 238, 'a cursor inside the ring goes on from where it was'],
    [10, 719, 9, 'and so does a near one'],
  ]) {
    c.eq(await first(L - behind, L - back), [want, 2], `${behind} behind, a block record ${back} deep: ${why}`);
  }
  /* the bound is counted from the newest height AFTER this run's block part */
  const seed = feeSeed({ last: L, fees: L - 800, rows: [refRow(L - 800, 0)] });
  seed[KBLOCKS] = mkBlocks([storedRow(L - 719), storedRow(L)]);
  const j = await runJob({ stubs: feeNode({}, {}, { tip: nextTip(1) }), seed });
  c.eq([j.json?.blocks, heightsOf(j.stubs.blockCalls())], [1, [L + 1, L - 238, L - 237]], 'with one new block recorded this run the first height is (lastBlock + 1) - 239');
  /* and from that height, not from the chain's tip: three new blocks, the first of them unreadable, so the record stays where it was */
  const stuck = feeSeed({ last: L, fees: L - 800, rows: [refRow(L - 800, 0)] });
  stuck[KBLOCKS] = mkBlocks([storedRow(L - 719), storedRow(L)]);
  const k = await runJob({ stubs: feeNode({}, { nullBlock: [L + 1] }, { tip: nextTip(3) }), seed: stuck });
  c.eq([heightsOf(k.stubs.blockCalls()), k.router.stored(K1M)?.meta?.lastBlock], [[L + 1, L - 239, L - 238], L], 'with the tip three blocks ahead of the record the first height is still lastBlock - 239');
});

await runCase('L4 fees catch-up · from 800 behind the record is current after 120 runs: every height asked once, no row built and then dropped', async (c) => {
  const L = NEWEST;
  const asks = [];
  let j = null;
  for (let k = 0; k < 120; k++) {
    j = await runJob({ nowMs: NOW_MS + 60_000 * k, stubs: feeNode({}), seed: j === null ? feeSeed({ last: L, fees: L - 800, rows: [refRow(L - 800, 0)], first: L - 719 }) : carry(j) });
    asks.push(...heightsOf(j.stubs.blockCalls()));
  }
  c.eq(asks, range(L - 239, L), 'the heights asked over the 120 runs are the newest 240, once each, oldest first');
  c.eq(feeRowsOf(j), range(L - 239, L).map((h) => refRow(h, 0)), 'the ring ends as exactly those 240 rows: only the stale row from before the gap was dropped');
  c.eq(j.router.stored(K1M)?.meta?.lastFees, L, 'the cursor is the newest block');
  const quiet = await runJob({ nowMs: NOW_MS + 60_000 * 120, stubs: feeNode({}), seed: carry(j) });
  c.eq([quiet.json?.fees, quiet.stubs.blockCalls().length], ['notdue', 0], 'and the run after that has nothing to do');
});

/* ═════════════════════════════════════════════════════════════════════════
   F · the first times (XMRIRISH-20261223-34): `first` in the 1-minute blob
   ═════════════════════════════════════════════════════════════════════════ */
R.group('F · the first times');

const T0 = NOW_S;
const idsOf = (ns) => ns.map((n) => TXID(n));
const run16 = (ns) => ns.map(PFX).join('');
/* `first` after a row of runs from minute 0 on. A run is the numbers of the transactions its node listed,
   or null when it could not list the pool; `part(...)` is a list that is not the whole pool. `snap` is
   what the job hands over: the audit snapshot of the run before, all of its list. */
const part = (...ns) => Object.assign(ns, { part: true });
const snapOf = (ns, t) => mkSnap({ t, b1: ns.slice(0, 40).map(PFX), rest: ns.slice(40).map(PFX) });
const firstOver = (runs, first = null, from = 0) =>
  runs.reduce((f, ns, i) => {
    const prev = runs[i - 1];
    const snap = prev && !prev.part ? snapOf(prev, T0 + 60 * (from + i - 1)) : null;
    return core.firstAfter(clone(f), ns && idsOf(ns), ns !== null && ns.part !== true, T0 + 60 * (from + i), snap);
  }, first);
/* The answer's rows as `[number, minute]`. */
const minutes = (first) => core.firstFeed(first)?.rows.map(([id, t]) => [parseInt(id, 16), (t - T0) / 60]) ?? null;
const times = (n, x) => Array.from({ length: n }, () => x);

await runCase('F1 core · a pending id keeps the time of the run that first listed it', async (c) => {
  c.eq([core.FIRST_IDS_MAX, core.FIRST_GONE_S, [...core.FIRST_FIELDS]], [1500, 600, ['id16', 't']], '1,500 ids, ten minutes, two fields');
  const three = firstOver([[1, 2], [1, 2, 3], [3, 1, 2, 4]]);
  c.eq(three, { since: T0, ids: { 0: run16([1, 2]), 60: run16([3]), 120: run16([4]) }, gone: {} }, 'stored: the ids of one run as one string, under its seconds from since');
  c.eq(core.firstFeed(three), { since: T0, fields: ['id16', 't'], rows: [[PFX(1), T0], [PFX(2), T0], [PFX(3), T0 + 60], [PFX(4), T0 + 120]] }, 'answered: one row an id, the longest waiting first');
  c.eq(minutes(firstOver([[1], ...times(200, [1])])), [[1, 0]], 'over two hundred later runs it keeps its time');
  c.eq(firstOver([[1], null, null, [1, 2]]), { since: T0, ids: { 0: PFX(1), 180: PFX(2) }, gone: {} }, 'over runs that could not list the pool too');
  c.eq(firstOver([[1, 2], null]), firstOver([[1, 2]]), 'such a run changes nothing at all');
  c.eq(minutes(firstOver([[1, 2], ...times(30, null), [1]])), [[1, 0], [2, 0]], 'and half an hour of them takes nothing away');
  c.eq(firstOver([[]]), { since: T0, ids: {}, gone: {} }, 'an empty pool, listed whole, begins the record');
  c.eq([firstOver([null]), firstOver([part(1, 2)])], [null, null], 'a run without a list does not, nor does a part of one');
  c.eq(minutes(firstOver([part(1, 2), [1, 2]])), [[1, 1], [2, 1]], 'no time is made earlier: since is the first run that kept them');
  const two = firstOver([[1, 2]]);
  c.eq(core.firstAfter(two, [...idsOf([1, 2]), 'no id', null, undefined], true, T0 + 60, null), two, 'a listed entry without a usable id is passed over, and spoils nothing');
});

await runCase('F2 core · an id that left the pool stays for ten minutes, and only a whole list says that it left', async (c) => {
  const away = (n) => [[1, 2], ...times(n, [2])]; // 1 is missed by n runs from minute 1 on
  c.eq(firstOver(away(3)), { since: T0, ids: { 0: PFX(2) }, gone: { 60: { 0: PFX(1) } } }, 'stored apart, under the first run that missed it');
  c.eq(minutes(firstOver(away(10))), [[1, 0], [2, 0]], 'nine minutes after that run it is still there, with its time');
  c.eq(minutes(firstOver(away(11))), [[2, 0]], 'ten minutes after it is not');
  c.eq(minutes(firstOver([...away(9), [1, 2]])), [[1, 0], [2, 0]], 'back after nine minutes: its first time, not a later one');
  c.eq(minutes(firstOver([...away(10), [1, 2]])), [[2, 0], [1, 11]], 'back after ten: new');
  c.eq(minutes(firstOver([...away(9), [1, 2], ...times(10, [2])])), [[1, 0], [2, 0]], 'the ten minutes begin again when it has been back');
  c.eq(minutes(firstOver([...away(9), [1, 2], ...times(11, [2])])), [[2, 0]], 'and end again');
  c.eq(minutes(firstOver([...away(10), null, null, part(2), part(2)])), [[1, 0], [2, 0]], 'past the ten minutes a run without a list removes nothing, nor does a part');
  c.eq(minutes(firstOver([...away(10), null, part(2), [2]])), [[2, 0]], 'the next whole list does');
  c.eq(minutes(firstOver([[1, 2], ...times(30, part(2))])), [[1, 0], [2, 0]], 'half an hour of parts without it: still there');
  c.eq(firstOver([[1, 2], part(2, 3)]), { since: T0, ids: { 0: run16([1, 2]), 60: PFX(3) }, gone: {} }, 'a part adds what is new and calls nothing gone');
  const back = firstOver([[1, 2], [2], part(1)]);
  c.eq([minutes(back), back.gone], [[[1, 0], [2, 0]], {}], 'a part that has it brings it back');
});

await runCase('F3 core · 1,500 ids at most, the longest waiting kept, and none is given a later time', async (c) => {
  const old = range(1, 1490);
  const late = range(2001, 2020);
  const full = firstOver([old, [...old, ...late]]);
  c.eq([minutes(full).length, minutes(full).filter(([n]) => n > 2000).map(([n]) => n), full.cut], [1500, range(2001, 2010), true], '1,490 are waiting and 20 come: the 1,490 stay, ten of the new ones find room');
  const reversed = firstOver([old, [...late, ...old]]);
  c.eq(minutes(reversed).filter(([n]) => n <= 2000).length, 1490, 'whatever the order of the list');
  /* 200 of the old ones leave; ten minutes later there is room, and the ten without a time are pending still */
  const left = [...old.slice(200), ...late];
  const later = firstOver([old, [...old, ...late], ...times(12, left)]);
  c.eq([minutes(later).length, minutes(later).filter(([n]) => n > 2000)], [1300, range(2001, 2010).map((n) => [n, 1])], 'when there is room again, the ones that had none have no time: a later one would be wrong');
  const more = firstOver([old, [...old, ...late], ...times(12, left), [...left, 3001]]);
  c.eq([minutes(more).filter(([n]) => n > 2010), more.cut], [[[3001, 14]], true], 'one that was not pending a minute before gets its time');
  const unsure = firstOver([old, [...old, ...late], ...times(12, left), null, [...left, 3001]]);
  c.eq(minutes(unsure).filter(([n]) => n > 2010), [], 'without the list of the run before nobody can tell: no time');
  const half = (partial) => core.firstAfter(clone(later), idsOf([...left, 3001]), true, T0 + 60 * 14, { ...snapOf(left.filter((n) => n < 2011), T0 + 60 * 13), partial });
  c.eq([minutes(half(true)).filter(([n]) => n > 2010), minutes(half(false)).filter(([n]) => n > 2010).length], [[], 11], 'nor when it was only a part: the ones it is without may have waited all along');
  const gone = firstOver([old, [...old, ...late], ...times(12, left), left.filter((n) => n < 2011), [...left.filter((n) => n < 2011), 3001]]);
  c.eq([minutes(gone).filter(([n]) => n > 2010), gone.cut], [[[3001, 15]], undefined], 'once they have left, the record has everybody\'s time again');
});

await runCase('F4 core · at most 30 bytes an id', async (c) => {
  /* the dearest while they wait: 1,500 ids, each with a time of its own, more than three years after since */
  const since = T0 - 99_990_000;
  const ids = range(1, 1500);
  const own = { since, ids: Object.fromEntries(ids.map((n) => [99_900_000 + n, PFX(n)])), gone: {} };
  const kept = core.firstAfter(own, idsOf(ids), true, T0, null);
  c.eq(kept, own, 'precondition: all 1,500 are kept as they are');
  const frame = JSON.stringify({ since, ids: {}, gone: {} }).length;
  const bytes = JSON.stringify(kept).length - frame;
  c.t(bytes <= 30 * 1500, `every id with a time of its own: ${bytes} bytes for 1,500 ids`);
  /* and when they have left: the last ten runs, a minute apart, each of which missed one */
  const gone = { since, ids: Object.fromEntries(ids.slice(10).map((n) => [99_900_000 + n, PFX(n)])), gone: Object.fromEntries(range(1, 10).map((n) => [99_990_000 - 60 * (n - 1), { [99_900_000 + n]: PFX(n) }])) };
  const left = core.firstAfter(gone, idsOf(ids.slice(10)), true, T0, null);
  c.eq(minutes(left).length, 1500, 'precondition: all 1,500 are kept');
  c.t(JSON.stringify(left).length - frame <= 30 * 1500 + 14 * 10, `ten of them missed since, by a run each: ${JSON.stringify(left).length - frame} bytes, at most 14 more for each of those runs`);
  /* and as it is: a run a minute, 17 new ones each */
  const usual = firstOver(range(1, 60).map((m) => range(17 * Math.max(0, m - 6) + 1, 17 * m)));
  const n = minutes(usual).length;
  const each = (JSON.stringify(usual).length - frame) / n;
  c.t(n > 200 && each < 20, `an hour of 17 new ones a minute: ${each.toFixed(1)} bytes an id, ${n} ids`);
});

await runCase('F5 core · a first that is broken is none, and is begun again', async (c) => {
  const good = { since: T0, ids: { 0: run16([1, 2]) }, gone: { 60: { 0: PFX(3) } } };
  c.eq(minutes(good), [[1, 0], [2, 0], [3, 0]], 'positive control: the good one is read');
  const fresh = { since: T0 + 60, ids: { 0: run16([1, 2]) }, gone: {} };
  const broken = {
    'a text': 'x', 'a number': 5, 'a list': [], 'an empty object': {}, 'no since': { ...good, since: undefined }, 'a since that is a text': { ...good, since: String(T0) }, 'no since and nothing else': { since: null, ids: {}, gone: {} },
    'no ids': { ...good, ids: undefined }, 'ids that are a list': { ...good, ids: [PFX(1)] }, 'ids that are no text': { ...good, ids: { 0: 5 } }, 'a list of ids': { ...good, ids: { 0: [PFX(1)] } }, 'no gone': { ...good, gone: undefined }, 'gone with a text': { ...good, gone: { 60: 'x' } },
    'a time that is none': { ...good, ids: { x: PFX(1) } }, 'a time with a part': { ...good, ids: { 1.5: PFX(1) } }, 'a time with a zero before it': { ...good, ids: { '060': PFX(1) } }, 'half an id': { ...good, ids: { 0: PFX(1).slice(1) } }, 'an id in capitals': { ...good, ids: { 0: 'ABCDEF0123456789' } },
    'an empty text': { ...good, ids: { 0: '' } }, 'an id twice': { ...good, ids: { 0: run16([1, 1]) } }, 'an id here and gone': { ...good, ids: { 0: PFX(3) } }, 'a cut that is none': { ...good, cut: 'yes' },
  };
  for (const [name, first] of Object.entries(broken)) {
    c.eq(core.firstFeed(first), null, `${name}: the feed has none`);
    c.eq(core.firstAfter(first, idsOf([1, 2]), true, T0 + 60, null), fresh, `${name}: a whole list begins it again`);
    c.eq([core.firstAfter(first, idsOf([1, 2]), false, T0 + 60, null), core.firstAfter(first, null, false, T0 + 60, null)], [null, null], `${name}: a part or no list leaves none`);
  }
  const seen = clone(good);
  core.firstAfter(seen, idsOf([4]), true, T0 + 120, null);
  c.eq(seen, good, 'and what is handed in is not changed');
});

/* The job over the real pool read: `pool` is the numbers of the transactions the node holds. */
const poolRun = (ns, seed, o = {}) => runJob({ seed, ...o, inject: { readPool: () => xmr.readPool(poolDeps({ txs: ns.map((n) => pentry(n)) })), shapeMempool: undefined } });
const commands = (j) => j.router.calls.map((x) => `${x.kind}:${x.key}`);
const withoutFirst = (blob) => { const { first, ...rest } = blob ?? {}; return rest; };

await runCase('F6 job · a blob from before this change runs cleanly, minute after minute, with the same store commands', async (c) => {
  const old = { v: 1, updatedAt: '2026-12-21T12:29:00.000Z', samples: mkRing(5, NOW_S - 60), meta: mk1m([]).meta, snap: null };
  c.t(!('first' in old), 'precondition: the fixture has no such key');
  const lists = [[1, 2], [1, 2, 3], [2, 3], [2, 3], [1, 2, 3]];
  let seed = { [K1M]: old };
  let j = null;
  for (const [i, ns] of lists.entries()) {
    j = await poolRun(ns, seed, { nowMs: NOW_MS + 60_000 * i });
    c.eq([j.status, j.json?.pool, commands(j)], [200, 'appended', [`get:${K1M}`, `set:${K1M}`]], `minute ${i}: 200, a sample, one read and one write as ever`);
    c.eq([j.warns, j.errors, j.logs.length], [[], [], 1], `minute ${i}: nothing but its one line is logged`);
    seed = carry(j);
  }
  const w = j.router.stored(K1M);
  c.eq(minutes(w.first), [[1, 0], [2, 0], [3, 1]], 'after five of them each id has the time of the run that first listed it');
  c.eq([w.first.since, w.samples.length, w.snap?.b1.length], [NOW_S, 10, 3], 'since is the first of them; five more samples, and the snapshot of the last list');
  c.eq(minutes((await runJob({})).router.stored(K1M).first), null, 'a read that hands out no list begins none');
  /* 2 had no room when it came: it is in the snapshot of the run before, and 3 is not */
  const before = { first: { since: NOW_S - 3600, ids: { 0: PFX(1) }, gone: {}, cut: true }, snap: mkSnap({ b1: [1, 2].map(PFX) }) };
  const late = await poolRun([1, 2, 3], { [K1M]: mk1m(mkRing(5, NOW_S - 60), undefined, before) });
  c.eq(late.router.stored(K1M).first, { since: NOW_S - 3600, ids: { 0: PFX(1), 3600: PFX(3) }, gone: {}, cut: true }, 'while one is without a time, the snapshot of the run before tells who is new');
});

await runCase('F7 job · a broken first costs no sample, no snapshot and no audit', async (c) => {
  /* a new block to audit against the stored snapshot, and a pool to list */
  const mined = { [NEWEST]: 2 };
  const pool = ftxs(NEWEST, 2).map(txNum);
  const seedOf = (more) => {
    const seed = blockSeed({ last: NEWEST - 1, snap: mkSnap({ t: NOW_S - 60, height: NEWEST, b1: pool.map(PFX) }) });
    Object.assign(seed[K1M], more);
    return seed;
  };
  const run = (more) => poolRun([1, 2, 3], seedOf(more), { stubs: mkStubs({ rpc: blockTxs(mined) }) });
  const good = await run({ first: { since: NOW_S - 60, ids: { 0: PFX(1) }, gone: {} } });
  const w = good.router.stored(K1M);
  c.eq([good.json?.pool, good.json?.blocks, good.json?.audit, w.samples.length, w.snap?.b1.length], ['appended', 1, 1, 6, 3], 'a run with a good one: a sample, a block with its audit, and the next snapshot');
  c.eq(w.first, { since: NOW_S - 60, ids: { 0: PFX(1), 60: run16([2, 3]) }, gone: {} }, 'which goes on with it');
  for (const [name, first] of Object.entries({ 'none, as before this change': undefined, null: null, 'a text': 'broken', 'a list': [1], 'half a record': { since: NOW_S - 60 }, 'ids that are none': { since: NOW_S - 60, ids: { 0: 'zz' }, gone: {} } })) {
    const j = await run({ first });
    c.eq([j.status, j.body, commands(j)], [200, good.body, commands(good)], `${name}: the same answer and the same store commands`);
    c.eq(withoutFirst(j.router.stored(K1M)), withoutFirst(w), `${name}: the same samples, snapshot and meta`);
    c.eq(j.router.stored(KBLOCKS), good.router.stored(KBLOCKS), `${name}: the same audited row`);
    c.eq(j.router.stored(K1M).first, { since: NOW_S, ids: { 0: run16([1, 2, 3]) }, gone: {} }, `${name}: and the first times begin with this run`);
  }
});

await runCase('F8 job · a run that cannot list the pool, or only a part, removes nothing, and first alone is never a reason to write', async (c) => {
  const first = { since: NOW_S - 3600, ids: { 0: run16([1, 2]) }, gone: { 600: { 0: PFX(3) } } }; // 3 is long due to go
  const seed = (more = {}) => ({ [K1M]: mk1m(mkRing(5, NOW_S - 60), undefined, { first, ...more }) });
  const down = await runJob({ stubs: mkStubs({ mempool: null }), seed: seed({ snap: mkSnap() }) });
  c.eq([down.json?.pool, down.router.stored(K1M)?.first, down.router.stored(K1M)?.snap], ['unavailable', first, null], 'no list: the blob is written for its snapshot, the first times are as they were');
  const idle = await runJob({ stubs: mkStubs({ mempool: null }), seed: seed() });
  c.eq([idle.json?.pool, commands(idle)], ['unavailable', [`get:${K1M}`]], 'no list and nothing to store: no write');
  /* 1,040 ids are listed and 1,000 of them read */
  const deps = partDeps(1040);
  const read = await xmr.readPool(deps);
  c.eq([read.poolComplete, read.txs.length, new Set(read.listed).size], [false, 1000, 1040], 'precondition: a pool read in part, of which every id is known');
  const inPart = (more) => runJob({ inject: { readPool: () => xmr.readPool(partDeps(1040)), shapeMempool: undefined }, seed: seed(more) });
  const some = await inPart({ snap: mkSnap() });
  const w = core.firstFeed(some.router.stored(K1M)?.first);
  c.eq([some.json?.pool, w?.rows.length, w?.rows.slice(0, 3)], ['unavailable', 1043, [[PFX(1), NOW_S - 3600], [PFX(2), NOW_S - 3600], [PFX(3), NOW_S - 3600]]], 'a part: what is stored stays, and every id that was listed is added, read or not');
  c.eq(new Set(w?.rows.slice(3).map(([id]) => id)), new Set(read.listed.map((id) => id.slice(0, 16))), 'those and no others');
  c.eq(commands(await inPart({})), [`get:${K1M}`], 'a part and nothing else to store: no write, its ids wait for the next run');
  /* a whole list, but no node gives fee tiers or a tip: no sample, no snapshot */
  const bare = { ...poolDeps({ txs: [1, 2].map((n) => pentry(n)), info: null }), rpc: async () => null };
  const listed = await xmr.readPool(bare);
  c.eq([listed.listAvailable, listed.poolComplete, listed.listed.length], [true, true, 2], 'precondition: a pool read whole');
  const alone = await runJob({ inject: { readPool: () => xmr.readPool(bare), shapeMempool: undefined }, stubs: mkStubs({ tip: null }), seed: seed() });
  c.eq([alone.json?.pool, commands(alone)], ['unavailable', [`get:${K1M}`]], 'a whole list and nothing else to store: no write either');
  /* a run whose pool minute is not due writes the blob for another part: the first times ride along */
  const other = await runJob({ seed: { [K1M]: mk1m(mkRing(5, NOW_S - 10), { last10m: NOW_S - 10, lastChain: NOW_S - 3600 }, { first }), [KCHAIN]: mkChain({ hourly: [prevRow(30)] }) } });
  c.eq([other.json?.pool, other.json?.chain, other.router.stored(K1M)?.first], ['recent', 'appended', first], 'a run that does not read the pool carries them on');
});

await runCase('F9 serve · poolrecord gives them in its 1-minute answer, and nothing else in it changes', async (c) => {
  const samples = mkRing(3, NOW_S);
  const blob = (more) => mk1m(samples, undefined, more);
  const today = { source: 'poolrecord', status: 'live', res: '1m', updatedAt: '2026-12-21T12:29:00.000Z', rule: core.POOL_RULE, fields: [...core.POOL_FIELDS], samples };
  const feed = (stored, query = {}) => runFeeds({ src: 'poolrecord', ...query }, { seed: stored });
  for (const [name, more] of Object.entries({ 'no such key': {}, null: { first: null }, 'a broken one': { first: { since: 'x' } } })) {
    const r = await feed({ [K1M]: blob(more) });
    c.eq(r.body, JSON.stringify({ ...today, first: null }), `${name} in the store: today's answer to the byte, and first: null`);
  }
  const first = { since: NOW_S - 600, ids: { 0: run16([2, 1]), 300: PFX(4) }, gone: { 540: { 60: PFX(3) } } };
  const r = await feed({ [K1M]: blob({ first }) });
  c.eq(r.json?.first, { since: NOW_S - 600, fields: ['id16', 't'], rows: [[PFX(1), NOW_S - 600], [PFX(2), NOW_S - 600], [PFX(3), NOW_S - 540], [PFX(4), NOW_S - 300]] }, 'one row an id, those that left less than ten minutes ago too');
  c.eq(r.body, JSON.stringify({ ...today, rule: `${core.POOL_RULE} ${core.FIRST_RULE}`, first: r.json?.first }), 'the rule gets a sentence, everything else is as today to the byte');
  c.t(/^first: t is [^.]+\.$/.test(core.FIRST_RULE), 'one sentence, that says what t is');
  c.eq([r.headers['cache-control'], commands(r)], ['s-maxage=60, stale-while-revalidate=120', [`get:${K1M}`]], 'the same caching, and one read of the store');
  const ten = await feed({ [K1M]: blob({ first }), [K10M]: { ...mk10m(samples), first } }, { res: '10m' });
  c.eq(ten.body, JSON.stringify({ ...today, res: '10m', updatedAt: '2026-12-21T12:20:00.000Z' }), 'the 10-minute answer is today\'s, whatever the store holds');
  const none = { source: 'poolrecord', status: 'unavailable', res: '1m', updatedAt: null, rule: core.POOL_RULE, fields: [...core.POOL_FIELDS], samples: [] };
  c.eq((await feed({})).body, JSON.stringify({ ...none, first: null }), 'an empty store: today\'s answer and first: null');
  c.eq((await feed({}, { res: '10m' })).body, JSON.stringify({ ...none, res: '10m' }), 'and for 10 minutes today\'s');
});

/* ═════════════════════════════════════════════════════════════════════════
   O · a store that answers and says nothing (XMRIRISH-20261225-49)
   ═════════════════════════════════════════════════════════════════════════ */
R.group('O · a 200 of the store without a result');

/* A minute at which every part has something to do: ten minutes and an hour are over, and the first block
   of a new day is in. So all seven keys are read, and written. */
const DAY_20 = ['2026-12-20', 2, 5, 61_000, 1_200_000_000_000, 111, 222, NOW_S - 45_300, NOW_S - 45_180, 1, 3, 2, 1, 0, 0];
const DAY_19 = ['2026-12-19', 700, 1, 2, 3, 4, 5, 6, 7, 0, null, null, null, null, null];
const OLD = {
  [K1M]: mk1m(mkRing(5, NOW_S - 60), { last10m: NOW_S - 600, lastChain: NOW_S - 3600, lastBlock: NEWEST - 1 }),
  [K10M]: mk10m(mkRing(5, NOW_S - 600, 600)),
  [KCHAIN]: mkChain({ hourly: [hourlyRowAt(NOW_S - 7200, TIP_HEIGHT - 60), hourlyRowAt(NOW_S - 3600, TIP_HEIGHT - 30)] }),
  [KBLOCKS]: mkBlocks([storedRow(NEWEST - 1, NOW_S - 45_180)], DAY_20),
  [KDAYS]: mkDays([DAY_19]),
  [KATTR]: mkAttr([attrRowOf('ocean', NEWEST - 1)]),
  [KFEES]: mkFees([refRow(NEWEST - 1, 0)]),
};
const PART_OF = { [K10M]: 'coarse', [KCHAIN]: 'chain', [KBLOCKS]: 'blocks', [KDAYS]: 'blocks', [KATTR]: 'attr', [KFEES]: 'fees' };
const everyPart = (o = {}) => runJob({ stubs: attrStubs({ [NEWEST]: 'support' }), seed: OLD, ...o });
/** The same minute, with a store that answers `verb` at `key` with nothing but an error. */
const oddAt = (verb, key) => everyPart({ routerOpts: { odd: (v, k) => (v === verb && k === key ? { error: 'ERR' } : undefined) } });
const rowsIn = (blob) => (blob?.samples ?? blob?.hourly ?? blob?.rows)?.length;

await runCase('O1 job · a store that answers {"error":"…"} with a 200: 500, and no record is begun over the old one', async (c) => {
  const first = await oddAt('get', K1M);
  c.eq([first.status, first.json], [500, { ok: false, error: 'store read failed' }], 'the 1-minute key: 500 "store read failed"');
  c.eq([first.router.calls.length, first.router.attempts().length, first.stubs.rpcCalls.length + first.stubs.mempoolCalls + first.stubs.tipCalls], [1, 0, 0], 'the 1-minute key: that one read, no write and no node call');
  for (const [key, part] of Object.entries(PART_OF)) {
    const j = await oddAt('get', key);
    c.eq([j.status, j.json?.error, j.json?.[part]], [500, 'store read failed', 'failed'], `${key}: 500 "store read failed", ${part}=failed`);
    c.eq([j.router.gets(key).length, j.router.attempts(key).length, j.router.stored(key)], [1, 0, OLD[key]], `${key}: read once, not written, and left as it was`);
    c.eq(rowsIn(j.router.stored(K1M)), 6, `${key}: the pool minute is still kept`);
  }
});

await runCase('O2 job · {"result":null} is a key that does not exist: its record begins', async (c) => {
  const all = await everyPart();
  c.eq([all.status, keysOf(all.router.sets()).sort()], [200, Object.keys(OLD).sort()], 'the same minute with every record there writes all seven');
  c.eq(Object.keys(OLD).map((key) => rowsIn(all.router.stored(key)) - rowsIn(OLD[key])), Array(7).fill(1), 'one row more in each');
  for (const key of Object.keys(OLD)) {
    const { [key]: _, ...others } = OLD;
    const j = await everyPart({ seed: others });
    c.eq([j.status, j.router.gets(key).length, rowsIn(j.router.stored(key))], [200, 1, 1], `${key}: 200, and a record of one row`);
  }
});

await runCase('O3 job · a write that is answered {"error":"…"} with a 200 did not happen: 500, and the next run makes up for it', async (c) => {
  for (const key of Object.keys(OLD)) {
    const j = await oddAt('set', key);
    c.eq([j.status, j.json?.error, j.router.attempts(key).length, j.router.stored(key)], [500, 'store write failed', 1, OLD[key]], `${key}: 500 "store write failed" after one attempt`);
    const next = await everyPart({ nowMs: NOW_MS + 60_000, seed: carry(j) });
    c.eq(next.router.stored(KDAYS)?.rows, [DAY_19, DAY_20], `${key}: after the next run the finished day is in its record`);
    /* the attribution of a block is never made up for, whatever it failed on: the recorder's header says so */
    const short = Object.keys(OLD).filter((k) => !(rowsIn(next.router.stored(k)) > rowsIn(OLD[k])));
    c.eq([next.status, short], [200, key === KATTR ? [KATTR] : []], `${key}: and the other records have grown too`);
  }
});

process.exit(R.finish());
