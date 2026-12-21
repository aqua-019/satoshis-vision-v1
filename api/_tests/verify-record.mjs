#!/usr/bin/env node
/**
 * verify-record.mjs — offline verification gate for the pool-and-chain recorder
 * (XMRIRISH-20261221-20):
 *   api/_record-core.js           the pure core (samples, rings, due-rules, seed, envelopes)
 *   api/cron/record.js            `/api/cron/record`, the sole writer
 *   api/feeds.js                  `?src=poolrecord` and `?src=chainrecord`, store-only readers
 *
 * Run (exactly as CI does, from app/):  node ../api/_tests/verify-record.mjs
 *
 * Strictly offline. globalThis.fetch is replaced with a router that serves ONLY
 * the stub Upstash REST host (GET /get/<key>, POST /set/<key>) and THROWS on
 * anything else, recording the attempt so a test can assert there was none.
 * Node calls never happen over fetch: runCronRecord takes its mempool, tip and
 * rpc callers by injection, and the stubs here count their own calls.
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
const cronHandler = require('../cron/record.js');
const feedsHandler = require('../feeds.js');
const xmr = require('../xmr.js');

const R = makeReporter('verify-record');

/* ── constants ─────────────────────────────────────────────────────────── */

const KV_URL = 'https://kv.stub.upstash.local';
const KV_WRITE_TOKEN = 'stub-kv-write-token-w9';
const KV_READ_TOKEN = 'stub-kv-read-token-r4';
const CRON_SECRET_VAL = 'stub-cron-secret-value-c7';

const K1M = 'xmri:record:pool:1m:v1';
const K10M = 'xmri:record:pool:10m:v1';
const KCHAIN = 'xmri:record:chain:v1';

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

const mk1m = (samples, meta = { last10m: NOW_S - 60, lastChain: NOW_S - 60 }) => ({
  v: 1,
  updatedAt: '2026-12-21T12:29:00.000Z',
  samples,
  meta,
});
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

function mkRouter({ seed = {}, getFail = false, setFail = null } = {}) {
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
      const result = data.has(key) ? data.get(key) : null;
      return { ok: true, status: 200, json: async () => ({ result }), text: async () => JSON.stringify({ result }) };
    }
    if (u.startsWith(`${KV_URL}/set/`)) {
      const key = decodeURIComponent(u.slice(`${KV_URL}/set/`.length).split('?', 1)[0]);
      calls.push({ kind: 'set', method, key, auth: hdr.authorization });
      if (method !== 'POST') throw new Error(`UNEXPECTED METHOD ${method} on /set/`);
      const value = JSON.parse(init.body);
      const fail = typeof setFail === 'function' && setFail(key);
      writes.push({ key, value, ok: !fail });
      if (fail) return { ok: false, status: 500, json: async () => ({}), text: async () => 'kv write error' };
      data.set(key, JSON.stringify(value));
      return { ok: true, status: 200, json: async () => ({ result: 'OK' }), text: async () => '{"result":"OK"}' };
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

function mkStubs(o = {}) {
  const s = { mempoolCalls: 0, tipCalls: 0, rpcCalls: [] };
  s.mempool = async () => {
    s.mempoolCalls++;
    if (o.mempoolThrow) throw new Error(o.mempoolThrow);
    return o.mempool === undefined ? fixPool() : clone(o.mempool);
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
    throw new Error(`unexpected rpc ${method} to ${HOST_A}`);
  };
  s.rangeCalls = () => s.rpcCalls.filter((c) => c.method === 'get_block_headers_range');
  s.heightCalls = () => s.rpcCalls.filter((c) => c.method === 'get_block_header_by_height');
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
    const inj = { nowMs, mempool: stubs.mempool, tipInfo: stubs.tipInfo, rpc: stubs.rpc };
    if (clock) inj.clock = clock;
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

async function runFeeds(query, { seed = {}, routerOpts = {}, env = {} } = {}) {
  const router = mkRouter({ seed, ...routerOpts });
  const saved = saveEnv();
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (Array.isArray(v)) v.forEach((x) => usp.append(k, x));
    else usp.append(k, v);
  }
  const req = mkReq({ url: `/api/feeds?${usp.toString()}`, query });
  const res = mkRes();
  applyEnv({
    KV_REST_API_URL: KV_URL,
    KV_REST_API_TOKEN: undefined,
    KV_REST_API_READ_ONLY_TOKEN: KV_READ_TOKEN,
    CRON_SECRET: undefined,
    ...env,
  });
  globalThis.fetch = router.stubFetch;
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
  c.eq(j.json, { ok: true, pool: 'appended', coarse: 'notdue', chain: 'notdue', seed: 0 }, 'response body');
  c.eq(j.router.gets().map((x) => x.key), [K1M], 'exactly ONE store read: the 1m key');
  c.eq(j.router.sets().map((x) => x.key), [K1M], 'exactly ONE store write: the 1m key');
  c.eq(j.stubs.rpcCalls.length, 0, 'no rpc call at all (no header-range, no header-by-height)');
  c.eq([j.stubs.mempoolCalls, j.stubs.tipCalls], [1, 1], 'one mempool call and one tip call');
  c.eq(j.router.offKv.length, 0, 'no non-KV fetch');
  const w = j.router.stored(K1M);
  c.t(w && w.v === 1 && w.samples.length === 6 && eq(w.samples.slice(0, 5), stored) && eq(w.samples[5], EXPECT_ROW()), 'written blob: old 5 samples intact + the new one last');
  c.eq(w?.meta, { last10m: NOW_S - 60, lastChain: NOW_S - 60 }, 'meta carried unchanged');
  c.eq(w?.updatedAt, NOW_ISO, 'updatedAt is the run clock');
  c.t(j.router.gets()[0].auth === `Bearer ${KV_WRITE_TOKEN}` && j.router.sets()[0].auth === `Bearer ${KV_WRITE_TOKEN}`, 'the job authenticates with the write token');
  /* an empty store starts a new blob, still one read and one write */
  const e = await runJob({});
  c.t(e.status === 200 && e.json?.pool === 'appended', `empty store → pool=appended (${show(e.json)})`);
  c.eq(e.router.gets().map((x) => x.key), [K1M, K10M, KCHAIN], 'empty store (no meta hints): reads the 1m key, then the two blobs it is due for, nothing else');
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
  const RX = /^\[record\] pool=(appended|recent|unavailable) coarse=(appended|notdue|failed) chain=(appended|notdue|skipped|failed) seed=\d+ ms=\d+$/;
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
    if (lines[0]) seen.add(lines[0].replace(/ ms=\d+$/, '').replace(/^\[record\] /, ''));
  }
  c.t(seen.size >= 5, `the scenarios produced ${seen.size} distinct status combinations (want >= 5: the regex is exercised, not one lucky shape)`);
  /* the numbers in the line are the run's own */
  const j = await runJob({ seed: { [K1M]: FRESH_1M() } });
  c.t(/seed=8 /.test(recordLines(j.logs)[0] || ''), 'seed=<n> counts the seed points added (8 on a fresh chain)');
  const k = await runJob({ clock: jumpClock(1234), seed: { [K1M]: mk1m(mkRing(5, NOW_S - 60)) } });
  c.t(/ ms=1234$/.test(recordLines(k.logs)[0] || ''), `ms=<n> is clock() - startMs (want ms=1234, got ${show(recordLines(k.logs)[0])})`);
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
  c.eq(sortedKeys(p.json), POOL_ENV_KEYS, 'poolrecord: exact envelope keys');
  c.eq(p.json?.fields, ['t', 'height', 'b0', 'b1', 'b2', 'b3', 'n0', 'n1', 'n2', 'n3', 'r0', 'r1', 'r2', 'r3'], 'poolrecord: fields array');
  c.t(typeof p.json?.rule === 'string' && p.json.rule === core.POOL_RULE && p.json.rule.length > 0, 'poolrecord: rule string present (the core\'s)');
  c.t(p.json?.res === '1m' && p.json?.updatedAt === '2026-12-21T12:29:00.000Z', 'poolrecord: res "1m" (default) and updatedAt from the blob');
  c.t(p.json?.samples?.length === 4 && p.json.samples.every((s) => s.length === 14), `poolrecord: the malformed row is filtered, the null-height row kept (${p.json?.samples?.length} rows)`);
  c.eq(p.json?.samples?.[2]?.[1], null, 'poolrecord: a null height survives as null');
  c.eq(p.headers['cache-control'], 's-maxage=30, stale-while-revalidate=120', 'poolrecord 1m: Cache-Control exact');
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

process.exit(R.finish());
