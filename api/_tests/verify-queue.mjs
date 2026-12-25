#!/usr/bin/env node
/**
 * verify-queue.mjs — offline gate for the mempool queue model
 * (XMRIRISH-20261221-21, D5):
 *   api/_queue.js     the pure model (reward, order, fill, eight blocks, tiers)
 *   api/xmr.js        GET /api/xmr/mempool/queue and /api/xmr/mempool/seat/<txid>,
 *                     and the split of handleMempool into readPool + shapeMempool
 *
 * Run (exactly as CI does, from app/):  node ../api/_tests/verify-queue.mjs
 *
 * Strictly offline. The model is pure; the routes are driven through
 * injected `deps` (the existing pool tests' pattern) or, for the router
 * itself, through a globalThis.fetch replaced by a fake monerod that THROWS
 * on any URL it does not serve.
 *
 * Every named case of the handoff (§3 item 7) is ONE assertion whose label
 * starts with its case ID (Q1…Q23), so the record can map them 1:1; X1…X8
 * are this gate's own additions, named the same way. Q24 and Q25 belong to
 * XMRIRISH-20261224-41: one reading for all who ask. A case's sub-checks are
 * aggregated and every failing one is printed, and a throw inside a case is
 * that case's failure, never a skip.
 *
 * The oracle for the arithmetic is the handoff's six checked reward values
 * (from monerod, computed at M = 300000). The oracle for the fill is X1: a
 * second, separately written implementation of fill_block_template in THIS
 * file, run against api/_queue.js on 300 seeded random pools.
 */

import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const Q = require('../_queue.js');
const xmr = require('../xmr.js');
const {
  handleMempool, readPool, shapeQueue, shapeSeat, handleMempoolQueue, handleMempoolSeat,
  cacheControlFor, newEmptyPoolState, newUnsupportedEndpointsState, newFirstSeenState,
  QUEUE_LIST_MAX, QUEUE_ASSUMPTIONS,
} = xmr;

const R = makeReporter('verify-queue');

/* ── harness ───────────────────────────────────────────────────────────── */

const show = (v) => {
  try { return JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? `${x}n` : x)); } catch { return String(v); }
};

async function runCase(label, fn) {
  const fails = [];
  const c = {
    t(cond, msg) { if (!cond) fails.push(msg); return Boolean(cond); },
    eq(a, b, msg) {
      const good = isDeepStrictEqual(a, b);
      if (!good) fails.push(`${msg} — got ${show(a)}, want ${show(b)}`);
      return good;
    },
  };
  try { await fn(c); } catch (e) {
    fails.push(`threw: ${String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)}`);
  }
  R.ok(fails.length === 0, label, fails.join('\n     '));
}

/* Seeded PRNG (mulberry32): a gate must be reproducible run to run. */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hex64 = (n) => n.toString(16).padStart(64, '0');
const MEDIAN = 300000;              // block_weight_limit 600000 ÷ 2
const LIMIT = 600000;
const B = 600000000000n;
const NODE_TIERS = [20000, 80000, 320000, 4000000];
const T0_MS = 1_750_000_000_000;
const T0_S = Math.floor(T0_MS / 1000);

/* A queue row in poolTxRow's shape (what the model reads). */
function qrow(i, { weight = 2000, blob = null, rate = 20000, fee = null, rt = 0, fs = null, ds = false, id = null } = {}) {
  return {
    txid: id ?? hex64(i),
    blob_size: blob ?? weight ?? 0,
    weight,
    fee: fee ?? rate * (weight ?? blob),
    fee_rate: 0,
    receive_time: rt,
    first_seen_here: fs,
    double_spend_seen: ds,
  };
}

/* A monerod /get_transaction_pool entry. */
function poolEntry(i, { weight = 2000, blob = null, rate = 20000, fee = null, rt = 0, ds = false, vin = 2, vout = 2, json = true } = {}) {
  const f = fee ?? rate * (weight ?? blob);
  return {
    id_hash: hex64(i),
    blob_size: blob ?? (weight ?? 0),
    ...(weight === null ? {} : { weight }),
    fee: f,
    receive_time: rt,
    relayed: true,
    double_spend_seen: ds,
    do_not_relay: false,
    kept_by_block: false,
    ...(json ? {
      tx_json: JSON.stringify({
        version: 2,
        vin: Array.from({ length: vin }, () => ({ key: { key_offsets: new Array(16).fill(1) } })),
        vout: Array.from({ length: vout }, () => ({ target: { tagged_key: { key: 'k', view_tag: '00' } } })),
        rct_signatures: { type: 6, txnFee: f },
      }),
    } : {}),
  };
}

/* handleMempool-style deps for a direct /get_transaction_pool node. */
function directDeps({ txs, info = { block_weight_limit: LIMIT }, fees = NODE_TIERS, stats = null, now = T0_MS, seen = newFirstSeenState(), calls = null, fail = false } = {}) {
  const note = (k) => { if (calls) calls.push(k); };
  return {
    now,
    emptyPoolState: newEmptyPoolState(),
    unsupportedState: newUnsupportedEndpointsState(),
    firstSeenState: seen,
    nodes: () => ['https://node-a.invalid'],
    rpc: async (m) => {
      note(`rpc:${m}`);
      if (m === 'get_info') return info;
      if (m === 'get_fee_estimate') return fees === null ? null : { fees };
      return null;
    },
    rpcHttp: async (p) => {
      note(`http:${p}`);
      return stats ?? { pool_stats: { txs_total: (txs || []).length, bytes_total: 1, fee_total: 1 } };
    },
    fetch: async (url) => {
      note(`fetch:${url.replace(/^https?:\/\/[^/]+/, '')}`);
      if (fail) return { ok: false, status: 503 };
      return { ok: true, status: 200, json: async () => ({ status: 'OK', transactions: txs }) };
    },
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: () => {},
  };
}

/* Restricted-RPC node: 404 on /get_transaction_pool, hashes + batched
   /get_transactions. `serve` limits how many hashes /get_transactions answers
   (beyond it the chunk 500s), to model a partial read. */
function restrictedDeps({ entries, info = { block_weight_limit: LIMIT }, fees = NODE_TIERS, now = T0_MS, seen = newFirstSeenState(), withWeight = () => false } = {}) {
  const byHash = new Map(entries.map((e) => [e.id_hash, e]));
  return {
    now,
    emptyPoolState: newEmptyPoolState(),
    unsupportedState: newUnsupportedEndpointsState(),
    firstSeenState: seen,
    nodes: () => ['https://node-r.invalid'],
    rpc: async (m) => (m === 'get_info' ? info : (fees === null ? null : { fees })),
    rpcHttp: async () => ({ pool_stats: { txs_total: entries.length, bytes_total: 1 } }),
    fetch: async (url, opts) => {
      if (url.endsWith('/get_transaction_pool')) return { ok: false, status: 404 };
      if (url.endsWith('/get_transaction_pool_hashes')) {
        return { ok: true, status: 200, json: async () => ({ status: 'OK', tx_hashes: entries.map((e) => e.id_hash) }) };
      }
      if (url.endsWith('/get_transactions')) {
        const body = JSON.parse(opts.body);
        return {
          ok: true, status: 200,
          json: async () => ({
            status: 'OK',
            txs: body.txs_hashes.map((h, k) => {
              const e = byHash.get(h);
              return {
                tx_hash: h,
                as_hex: '00'.repeat(e.blob_size),
                as_json: e.tx_json,
                in_pool: true, relayed: true, double_spend_seen: e.double_spend_seen, received_timestamp: 0,
                ...(withWeight(k, e) ? { weight: e.weight } : {}),
              };
            }),
          }),
        };
      }
      throw new Error(`unstubbed ${url}`);
    },
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: () => {},
  };
}

/* ── the reference fill (X1's oracle), written apart from api/_queue.js ──

   Deliberately a different shape: a precomputed sort key, an index loop,
   and the block built by repeatedly filtering a working list. It shares the
   reward FORMULA with the model (there is one formula, and the six checked
   values are its oracle), not its code. */
function refReward(w, m, base) {
  const M = BigInt(m < 300000 ? 300000 : m);
  const Wb = BigInt(w);
  if (Wb <= M) return base;
  if (Wb > M * 2n) return null;
  const num = base * (M * 2n - Wb) * Wb;
  return (num / M) / M;
}
function refProject(rows, median, base = B, nBlocks = 8) {
  const items = [];
  for (const r of rows) {
    if (r.double_spend_seen === true) continue;
    const w = Number.isSafeInteger(r.weight) && r.weight > 0 ? r.weight : (Number.isSafeInteger(r.blob_size) && r.blob_size > 0 ? r.blob_size : 0);
    if (!w || !Number.isSafeInteger(r.fee) || r.fee < 0) continue;
    let t = Infinity;
    if (r.receive_time >= 1397818193) t = r.receive_time;
    else if (typeof r.first_seen_here === 'number') t = r.first_seen_here;
    items.push({ id: r.txid.toLowerCase(), w, fee: BigInt(r.fee), rate: r.fee / w, t });
  }
  items.sort((a, b) => (b.rate - a.rate) || (a.t === b.t ? 0 : (a.t < b.t ? -1 : 1)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const blockOf = new Map();
  const blocks = [];
  let pending = items;
  const cap = 2 * median - 600;
  for (let k = 1; k <= nBlocks; k++) {
    let W = 0;
    let F = 0n;
    let best = refReward(0, median, base);
    const take = new Set();
    for (let i = 0; i < pending.length; i++) {
      const it = pending[i];
      if (W + it.w > cap) continue;
      const r = refReward(W + it.w, median, base);
      if (r === null) continue;
      if (r + F + it.fee < best) continue;
      best = r + F + it.fee; W += it.w; F += it.fee; take.add(i); blockOf.set(it.id, k);
    }
    blocks.push({ tx_count: take.size, weight: W, fees: F, coinbase: best });
    pending = pending.filter((_, i) => !take.has(i));
  }
  return { order: items.map((x) => x.id), blocks, blockOf, beyond: pending.length };
}

/* ── Q1 · reward ───────────────────────────────────────────────────────── */

await runCase('Q1 reward · the six checked values exact; W > 2M refused', async (c) => {
  const want = [
    [300000, 600000000000n], [300001, 599999999993n], [306700, 599700733333n],
    [330000, 594000000000n], [450000, 450000000000n], [599400, 2397600000n],
  ];
  for (const [w, v] of want) c.t(Q.reward(w, MEDIAN, B) === v, `reward(${w}) = ${Q.reward(w, MEDIAN, B)}, want ${v}`);
  c.t(Q.reward(600000, MEDIAN, B) === 0n, `reward(2M) = 0 (the edge, still answered): ${Q.reward(600000, MEDIAN, B)}`);
  c.t(Q.reward(600001, MEDIAN, B) === null, `reward(2M + 1) refused (null): ${Q.reward(600001, MEDIAN, B)}`);
  c.t(Q.reward(0, MEDIAN, B) === B && Q.reward(123456, MEDIAN, B) === B, 'reward at or under the median is the base');
  /* the median is softened to 300000: a smaller node median still pays in full to 300000 */
  c.t(Q.reward(300000, 200000, B) === B && Q.reward(600001, 200000, B) === null, 'median below 300000 is softened to 300000');
  c.t(typeof Q.reward(450000, MEDIAN, B) === 'bigint', 'the reward is a BigInt');
});

/* ── Q2–Q5 · order ─────────────────────────────────────────────────────── */

const ids = (entries) => entries.map((e) => e.txid);

await runCase('Q2 order · rate first: a higher fee ÷ weight leads whatever its time or id', async (c) => {
  const late = qrow(0, { id: 'f'.repeat(64), weight: 2000, rate: 30000, rt: 1800000000 });
  const early = qrow(0, { id: 'a'.repeat(64), weight: 2000, rate: 20000, rt: 1700000000 });
  c.eq(ids(Q.orderPool([early, late])), [late.txid, early.txid], 'rate 30000 before rate 20000');
  /* rate is fee ÷ WEIGHT, not fee ÷ blob_size: a row whose blob is small but whose weight is large ranks by weight */
  const heavy = { ...qrow(0, { id: 'b'.repeat(64), weight: 4000, fee: 100000000 }), blob_size: 1000 };  // 25000 / weight
  const light = qrow(0, { id: 'c'.repeat(64), weight: 2000, fee: 54000000 });                          // 27000 / weight
  c.eq(ids(Q.orderPool([heavy, light])), [light.txid, heavy.txid], 'ranked by fee ÷ weight (27000 over 25000), not fee ÷ blob_size');
});

await runCase('Q3 order · equal rates by earlier receive time', async (c) => {
  /* equal rates by two different fee/weight pairs: 40000000/2000 and 44000000/2200 are both exactly 20000 */
  const a = qrow(0, { id: 'a'.repeat(64), weight: 2000, fee: 40000000, rt: 1700000100 });
  const b = qrow(0, { id: 'f'.repeat(64), weight: 2200, fee: 44000000, rt: 1700000000 });
  c.t(a.fee / a.weight === b.fee / b.weight, 'fixture: the two rates are equal doubles');
  c.eq(ids(Q.orderPool([a, b])), [b.txid, a.txid], 'the earlier receive time leads, even against a lower txid');
  /* the site's first sighting stands in when the node's clock is absent */
  const fa = qrow(0, { id: 'a'.repeat(64), rt: 0, fs: T0_S + 9 });
  const fb = qrow(0, { id: 'f'.repeat(64), rt: 0, fs: T0_S + 1 });
  c.eq(ids(Q.orderPool([fa, fb])), [fb.txid, fa.txid], 'first_seen_here orders when the node gave no receive time');
});

await runCase('Q4 order · equal rate and time again → by txid bytes', async (c) => {
  const x = qrow(0, { id: 'bb' + '0'.repeat(62), rt: 1700000000 });
  const y = qrow(0, { id: 'ab' + 'f'.repeat(62), rt: 1700000000 });
  const z = qrow(0, { id: 'B0' + '0'.repeat(62), rt: 1700000000 });   // upper case compares as its bytes' lower-case hex
  /* the hex of a hash compares as its bytes once case-folded: ab < b0 < bb. Compared raw, "B0"
     (0x42) would sort before "ab" (0x61) — the defect this case exists to catch. */
  c.eq(ids(Q.orderPool([x, z, y])), [y.txid, z.txid, x.txid], 'ab… < B0… < bb… (case-folded, i.e. by bytes)');
});

await runCase('Q5 order · an unknown receive time sorts after every known one', async (c) => {
  const known = qrow(0, { id: 'f'.repeat(64), rt: 1800000000 });
  const firstSeen = qrow(0, { id: 'e'.repeat(64), rt: 0, fs: T0_S });
  const unknown = qrow(0, { id: '0'.repeat(64), rt: 0, fs: null });
  const preGenesis = qrow(0, { id: '1'.repeat(64), rt: 1000, fs: null });   // a time before genesis is an absence
  /* a known time is a known time whichever clock gave it (the node's, or this site's first sighting,
     which is earlier here): those two ascend, then the unknowns, by txid */
  c.eq(ids(Q.orderPool([unknown, preGenesis, firstSeen, known])), [firstSeen.txid, known.txid, unknown.txid, preGenesis.txid],
    'known times ascending (first-seen 1.75e9 before node 1.8e9), then unknown, unknowns by txid');
  /* §3 item 3's precedence: "the node's when present, else the site's first sighting". A row
     carrying BOTH clocks is placed by the node's (1.8e9 + 500), not by its earlier first sighting
     (1.75e9), so it follows a node-only row at 1.8e9; its smaller id cannot rescue it. */
  const both = qrow(0, { id: '2'.repeat(64), rt: 1800000500, fs: T0_S });
  const nodeOnly = qrow(0, { id: '3'.repeat(64), rt: 1800000000 });
  c.eq(ids(Q.orderPool([both, nodeOnly])), [nodeOnly.txid, both.txid],
    "a row with both clocks is placed by the node's, not by its first sighting");
});

/* ── Q6–Q10 · the fill ─────────────────────────────────────────────────── */

/* 100 rows of 3000 at a high rate: exactly the median, no penalty paid. */
const baseFill = () => Array.from({ length: 100 }, (_, i) => qrow(1000 + i, { weight: 3000, rate: 1000000, rt: 1700000000 }));

await runCase('Q6 under the median · every row in block 1, no penalty, over_median false', async (c) => {
  const rows = Array.from({ length: 40 }, (_, i) => qrow(i, { weight: 2000 + i * 10, rate: 20000 + i }));
  const p = Q.projectQueue(rows, { median: MEDIAN });
  c.t(p.ordered.every((e) => e.block === 1), `every row in block 1 (blocks: ${show(p.ordered.map((e) => e.block))})`);
  c.t(p.blocks[0].tx_count === 40 && p.blocks[0].penalty === 0n && p.blocks[0].over_median === false,
    `block 1: 40 txs, penalty 0, not over the median — ${show({ n: p.blocks[0].tx_count, pen: p.blocks[0].penalty, over: p.blocks[0].over_median })}`);
  c.t(p.blocks.slice(1).every((b) => b.tx_count === 0 && b.weight === 0 && b.penalty === 0n), 'blocks 2..8 empty');
  /* the boundary: a block of exactly the median pays no penalty and is not over it */
  const at = Q.projectQueue(baseFill(), { median: MEDIAN });
  c.t(at.blocks[0].weight === MEDIAN && at.blocks[0].penalty === 0n && at.blocks[0].over_median === false,
    `exactly at the median: weight ${at.blocks[0].weight}, penalty ${at.blocks[0].penalty}`);
  /* …and as the route serves them. Block 1 holds all 40 rows: weight 40×2000 + 10×(0+…+39) = 87,800,
     so fill_pct = round(87800 ÷ 300000 × 1000) ÷ 10 = 29.3; each row pays exactly 20000+i per byte of
     weight, so the floor is 20000 and the median (element floor(40 ÷ 2) = 20 of the ascending list) is
     20020. */
  const r1 = shapeQueue(fakeRead(rows)).blocks[0];
  c.eq({ tx_count: r1.tx_count, weight: r1.weight, fill_pct: r1.fill_pct, fee_rate_floor: r1.fee_rate_floor,
    fee_rate_median: r1.fee_rate_median, over_median: r1.over_median, penalty: r1.penalty },
  { tx_count: 40, weight: 87800, fill_pct: 29.3, fee_rate_floor: 20000, fee_rate_median: 20020, over_median: false, penalty: 0 },
  'route block 1: fill_pct, fee_rate_floor, fee_rate_median, over_median and penalty');
  const r2 = shapeQueue(fakeRead(baseFill())).blocks[0];
  c.t(r2.fill_pct === 100 && r2.over_median === false && r2.penalty === 0,
    `route, exactly at the median: fill_pct ${r2.fill_pct}, over_median ${r2.over_median}, penalty ${r2.penalty}`);
});

/* Past the median, after the base fill (W − M = 0):
     A  w 6700,   rate 200000 → fee 1,340,000,000; penalty it causes 299,266,667 → ACCEPTED
     Bx w 100000, rate 100000 → fee 10,000,000,000; penalty 75,600,000,000 more → SKIPPED (fits the hard limit)
     C  w 500,    rate 99000  → fee 49,500,000; penalty 46,333,333 more → ACCEPTED after the skip */
const pastMedian = () => [
  ...baseFill(),
  qrow(1, { id: 'a1'.repeat(32), weight: 6700, rate: 200000, rt: 1700000000 }),
  qrow(2, { id: 'b2'.repeat(32), weight: 100000, rate: 100000, rt: 1700000000 }),
  qrow(3, { id: 'c3'.repeat(32), weight: 500, rate: 99000, rt: 1700000000 }),
];
const entryOf = (p, id) => p.ordered.find((e) => e.txid === id);

await runCase('Q7 past the median · a row whose fee exceeds the penalty it causes is accepted', async (c) => {
  const p = Q.projectQueue(pastMedian(), { median: MEDIAN });
  const A = entryOf(p, 'a1'.repeat(32));
  const pen = B - Q.reward(306700, MEDIAN, B);
  c.t(BigInt(A.fee) > pen, `fixture: A's fee ${A.fee} exceeds the penalty it causes ${pen}`);
  c.t(A.block === 1, `A lands in block 1 (got ${A.block})`);
  c.t(p.blocks[0].over_median === true && p.blocks[0].penalty > 0n, `block 1 is over the median and pays a penalty (${p.blocks[0].penalty})`);
  /* …and as the route serves it. Block 1 = the base fill + A + C = 307,200 (Bx is skipped), so
     fill_pct 102.4 and the penalty is B − reward(307200), a JSON number, not rounded. */
  const r1 = shapeQueue(fakeRead(pastMedian())).blocks[0];
  const pen307 = B - Q.reward(307200, MEDIAN, B);
  c.eq({ weight: r1.weight, fill_pct: r1.fill_pct, over_median: r1.over_median, penalty: r1.penalty },
    { weight: 307200, fill_pct: 102.4, over_median: true, penalty: Number(pen307) },
    'route block 1: weight, fill_pct, over_median and penalty past the median');
});

await runCase('Q8 past the median · a row whose fee does not exceed the penalty it causes is skipped', async (c) => {
  const p = Q.projectQueue(pastMedian(), { median: MEDIAN });
  const Bx = entryOf(p, 'b2'.repeat(32));
  const extra = Q.reward(306700, MEDIAN, B) - Q.reward(406700, MEDIAN, B);
  c.t(BigInt(Bx.fee) < extra, `fixture: Bx's fee ${Bx.fee} is below the extra penalty ${extra}`);
  c.t(306700 + 100000 <= 2 * MEDIAN - 600, 'fixture: Bx fits under the hard limit, so only the coinbase rule can skip it');
  c.t(Bx.block === 2, `Bx is skipped from block 1 and lands in block 2 (got ${Bx.block})`);
});

await runCase('Q9 past the median · a later, smaller row that pays is still accepted after a skip', async (c) => {
  const p = Q.projectQueue(pastMedian(), { median: MEDIAN });
  const Bx = entryOf(p, 'b2'.repeat(32));
  const C = entryOf(p, 'c3'.repeat(32));
  c.t(C.seat > Bx.seat, `C is later in the order than the skipped Bx (seats ${C.seat} > ${Bx.seat})`);
  const extra = Q.reward(306700, MEDIAN, B) - Q.reward(307200, MEDIAN, B);
  c.t(BigInt(C.fee) > extra, `fixture: C's fee ${C.fee} exceeds the extra penalty ${extra}`);
  c.t(C.block === 1, `C is accepted into block 1 after the skip (got ${C.block})`);
  c.t(p.blocks[0].weight === 307200 && p.blocks[0].tx_count === 102, `block 1 = base + A + C: weight ${p.blocks[0].weight}, ${p.blocks[0].tx_count} txs`);
});

await runCase('Q10 the hard limit · a row that would pass 2M − 600 is skipped; one that meets it exactly is accepted', async (c) => {
  /* 59 rows of 10000 at a rate that pays any penalty: block 1 reaches 590000 */
  const rows = Array.from({ length: 59 }, (_, i) => qrow(2000 + i, { weight: 10000, rate: 100000000, rt: 1700000000 }));
  const X = qrow(1, { id: 'd4'.repeat(32), weight: 10000, rate: 99000000, rt: 1700000000 });   // 600000 > 599400
  const Y = qrow(2, { id: 'e5'.repeat(32), weight: 9400, rate: 98000000, rt: 1700000000 });    // 599400 exactly
  const p = Q.projectQueue([...rows, X, Y], { median: MEDIAN });
  c.t(Q.reward(600000, MEDIAN, B) !== null, 'fixture: X is NOT refused by the reward (W = 2M is answered), so only the hard limit can skip it');
  c.t(entryOf(p, X.txid).block === 2, `X skipped from block 1 (got block ${entryOf(p, X.txid).block})`);
  c.t(entryOf(p, Y.txid).block === 1, `Y fills block 1 to exactly 2M − 600 (got block ${entryOf(p, Y.txid).block})`);
  c.t(p.blocks[0].weight === 2 * MEDIAN - 600, `block 1 weight ${p.blocks[0].weight} = 599400`);
});

/* ── Q11 · eight blocks and beyond ─────────────────────────────────────── */

function randomRows(seed, n, opts = {}) {
  const rnd = prng(seed);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const big = rnd() < (opts.bigShare ?? 0.02);
    const weight = big ? 50000 + Math.floor(rnd() * 250000) : 1400 + Math.floor(rnd() * 6000);
    const rate = opts.tieRates ? 20000 * (1 + Math.floor(rnd() * 4)) : 20000 + Math.floor(rnd() * (opts.maxRate ?? 400000));
    const timeKind = rnd();
    rows.push({
      txid: hex64(Math.floor(rnd() * 2 ** 48) * 4096 + i),
      blob_size: weight - Math.floor(rnd() * 40),
      weight: opts.noWeight ? null : weight,
      fee: rate * weight + Math.floor(rnd() * 3),
      fee_rate: 0,
      receive_time: timeKind < 0.3 ? 1700000000 + Math.floor(rnd() * 50) : 0,
      first_seen_here: timeKind >= 0.3 && timeKind < 0.6 ? T0_S + Math.floor(rnd() * 50) : null,
      double_spend_seen: rnd() < (opts.dsShare ?? 0.01),
    });
  }
  return rows;
}

await runCase('Q11 eight blocks and beyond · counts add to txs_total; each row\'s block holds it; seats 1..n', async (c) => {
  const rows = randomRows(11, 1400);
  const read = fakeRead(rows);
  const out = shapeQueue(read);
  const sum = out.blocks.reduce((s, b) => s + b.tx_count, 0);
  c.t(out.blocks.length === 8, `eight blocks (got ${out.blocks.length})`);
  c.t(out.beyond.tx_count > 0, `the fixture overflows eight blocks (beyond ${out.beyond.tx_count})`);
  c.t(sum + out.beyond.tx_count + out.excluded_double_spend + out.excluded_incomplete === out.txs_total,
    `${sum} + ${out.beyond.tx_count} + ${out.excluded_double_spend} + ${out.excluded_incomplete} = ${out.txs_total}`);
  const per = new Map();
  for (const t of out.txs) per.set(t.block, (per.get(t.block) || 0) + 1);
  const listedAll = out.txs_listed === out.txs_total - out.excluded_double_spend - out.excluded_incomplete;
  c.t(listedAll, 'fixture: every seated row is listed, so per-block row counts must match');
  for (const b of out.blocks) c.t((per.get(b.index) || 0) === b.tx_count, `block ${b.index}: ${per.get(b.index) || 0} rows say so, the block counts ${b.tx_count}`);
  c.t((per.get(null) || 0) === out.beyond.tx_count, `rows with block null ${per.get(null) || 0} = beyond ${out.beyond.tx_count}`);
  const wSum = new Map();
  for (const t of out.txs) wSum.set(t.block, (wSum.get(t.block) || 0) + t.weight);
  for (const b of out.blocks) c.t((wSum.get(b.index) || 0) === b.weight, `block ${b.index} weight ${b.weight} = its rows' ${wSum.get(b.index) || 0}`);
  const seats = Q.projectQueue(rows, { median: MEDIAN }).ordered.map((e) => e.seat);
  c.eq(seats, Array.from({ length: seats.length }, (_, i) => i + 1), 'seats run 1..n with no gap');
});

/* A read in readPool's shape, from rows, for the shapers. */
function fakeRead(rows, { limit = LIMIT, tiers = NODE_TIERS, complete = true, source = 'pool' } = {}) {
  return {
    info: limit === null ? {} : { block_weight_limit: limit },
    tiers,
    txs: rows,
    parts: rows.map((r) => ({ row: r, inputs: 2, outputs: 2 })),
    listAvailable: true,
    poolSource: source,
    receiveTimeSource: 'first_seen',
    poolComplete: complete,
  };
}

/* ── Q12 · double_spend_seen ───────────────────────────────────────────── */

await runCase('Q12 double_spend_seen · in no block, no seat, counted', async (c) => {
  const rows = [
    qrow(1, { rate: 900000 }),                       // would lead the order
    qrow(2, { rate: 800000, ds: true }),             // flagged: must never be placed
    qrow(3, { rate: 20000 }),
  ];
  const p = Q.projectQueue(rows, { median: MEDIAN });
  c.t(!p.ordered.some((e) => e.txid === rows[1].txid), 'the flagged row holds no seat');
  c.t(p.blocks.every((b) => !b.accepted.some((e) => e.txid === rows[1].txid)), 'the flagged row is in no block');
  c.t(p.excluded_double_spend === 1, `counted: excluded_double_spend ${p.excluded_double_spend}`);
  const out = shapeQueue(fakeRead(rows));
  c.t(out.excluded_double_spend === 1 && !out.txs.some((t) => t.txid === rows[1].txid), 'the route lists it nowhere and counts it');
  const seat = shapeSeat(fakeRead(rows), rows[1].txid);
  c.t(seat.in_pool === true && seat.seat === null && seat.block === null && seat.excluded === 'double_spend_seen',
    `seat route: in the pool, no seat, says why — ${show(seat)}`);
  c.t(Q.tierPositions(rows, [20000], { median: MEDIAN })[0].weight_ahead === 4000, 'tiers leave it out of the weight ahead too');
});

/* ── Q13 · weight fallback ─────────────────────────────────────────────── */

await runCase('Q13 weight fallback · weight_source reads "node", "blob_size" and "mixed" on the matching fixtures', async (c) => {
  const node = shapeQueue(await readPool(directDeps({ txs: [poolEntry(1), poolEntry(2)] })));
  c.t(node.model.weight_source === 'node', `direct pool with weights → "node" (got ${node.model.weight_source})`);
  const blobEntries = [poolEntry(1, { weight: 1800 }), poolEntry(2, { weight: 2100 })];
  const blob = shapeQueue(await readPool(restrictedDeps({ entries: blobEntries })));
  c.t(blob.pool_source === 'hashes+txs' && blob.model.weight_source === 'blob_size',
    `restricted, no weights → "blob_size" (got ${blob.pool_source} / ${blob.model.weight_source})`);
  c.t(blob.txs.every((t) => t.weight === 1800 || t.weight === 2100), 'and the blob size is the weight used');
  const mixed = shapeQueue(await readPool(restrictedDeps({ entries: blobEntries, withWeight: (k) => k === 0 })));
  c.t(mixed.model.weight_source === 'mixed', `restricted, one weight given → "mixed" (got ${mixed.model.weight_source})`);
  const one = shapeQueue(fakeRead([{ ...qrow(1, { weight: 3000 }), blob_size: 2500 }]));
  c.t(one.txs[0].weight === 3000 && one.txs[0].fee_rate === 20000, 'the node\'s weight wins over blob_size when given');
});

/* ── Q14–Q16 · tiers ───────────────────────────────────────────────────── */

await runCase('Q14 tiers · an empty pool puts all four in block 1', async (c) => {
  const t = Q.tierPositions([], NODE_TIERS, { median: MEDIAN });
  c.eq(t.map((x) => x.block), [1, 1, 1, 1], 'blocks');
  c.eq(t.map((x) => x.weight_ahead), [0, 0, 0, 0], 'weight ahead');
  const out = shapeQueue(fakeRead([]));
  c.eq(out.tiers.map((x) => [x.tier, x.rate, x.block]), [['slow', 20000, 1], ['normal', 80000, 1], ['fast', 320000, 1], ['fastest', 4000000, 1]], 'through the route');
});

await runCase('Q15 tiers · one full block of high-fee weight puts the lowest tier in block 2', async (c) => {
  /* 60 × 10000 at 5,000,000 — above every floor: block 1 fills to 590000 */
  const rows = Array.from({ length: 60 }, (_, i) => qrow(i, { weight: 10000, rate: 5000000, rt: 1700000000 }));
  const p = Q.projectQueue(rows, { median: MEDIAN });
  c.t(p.blocks[0].weight === 590000, `fixture: block 1 is full of high-fee weight (${p.blocks[0].weight})`);
  const t = Q.tierPositions(rows, NODE_TIERS, { median: MEDIAN });
  c.t(t[0].block === 2, `the slow tier lands in block 2 (got ${t[0].block})`);
  c.t(t[0].weight_ahead === 600000, `the whole pool pays more than slow: weight ahead 600000 (got ${t[0].weight_ahead})`);
  /* the phantom fits block 1 by size (592200 ≤ 599400) — it is the coinbase rule that pushes it out */
  c.t(590000 + Q.REF_WEIGHT <= 2 * MEDIAN - 600, 'fixture: the phantom fits block 1 by size, so the penalty is what moves it');
});

await runCase('Q16 tiers · no fee estimate → tiers: null; the rest still answers', async (c) => {
  const out = shapeQueue(await readPool(directDeps({ txs: [poolEntry(1), poolEntry(2)], fees: null })));
  c.t(out.tiers === null, `tiers null (got ${show(out.tiers)})`);
  c.t(out.model !== null && Array.isArray(out.blocks) && out.blocks[0].tx_count === 2 && out.txs.length === 2,
    'model, blocks and txs still answer');
  c.t(out.txs.every((t) => t.fee_tier === null), 'and no row claims a tier');
  const bad = shapeQueue(fakeRead([qrow(1)], { tiers: [20000, 80000, 320000] }));
  c.t(bad.tiers === null, 'a malformed estimate (three floors) is no estimate');
});

/* ── Q17–Q22 · routes ──────────────────────────────────────────────────── */

/* The router itself, with globalThis.fetch as a fake monerod. */
const FAKE = { pool: [], limit: LIMIT, fees: NODE_TIERS, poolStatus: 200, oldest: undefined, calls: [] };
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  FAKE.calls.push(url);
  const body = init && typeof init.body === 'string' ? JSON.parse(init.body) : {};
  const json = (o) => ({ ok: true, status: 200, json: async () => o });
  if (url.endsWith('/json_rpc')) {
    if (body.method === 'get_info') {
      return json({ result: { nettype: 'mainnet', synchronized: true, height: 3600000, top_block_hash: 'ab'.repeat(32), ...(FAKE.limit === null ? {} : { block_weight_limit: FAKE.limit }) } });
    }
    if (body.method === 'get_fee_estimate') return json({ result: { status: 'OK', ...(FAKE.fees ? { fees: FAKE.fees } : {}) } });
  }
  if (url.endsWith('/get_transaction_pool')) {
    return FAKE.poolStatus === 200 ? json({ status: 'OK', transactions: FAKE.pool }) : { ok: false, status: FAKE.poolStatus };
  }
  if (url.endsWith('/get_transaction_pool_stats')) return json({ status: 'OK', pool_stats: { txs_total: FAKE.pool.length, bytes_total: Math.min(1, FAKE.pool.length), oldest: FAKE.oldest } });
  if (url.endsWith('/get_transaction_pool_hashes')) return json({ status: 'OK', tx_hashes: FAKE.pool.map((t) => t.id_hash) });
  if (url.endsWith('/get_transactions')) {
    return json({ status: 'OK', txs: FAKE.pool.filter((t) => body.txs_hashes.includes(t.id_hash)).map((t) => ({ tx_hash: t.id_hash, as_hex: '00'.repeat(t.blob_size), as_json: t.tx_json, in_pool: true, relayed: true, double_spend_seen: t.double_spend_seen, received_timestamp: 0 })) });
  }
  throw new Error(`verify-queue: unstubbed fetch ${url}`);
};
/* One GET of an address as it is typed. The function gets the rest of its path twice more, behind
   what the caller wrote: the rewrite of vercel.json adds it as `_p`, the platform as `path`. Unless it
   is `held`, no earlier reading of the pool is given again. */
async function route(address, { held = false } = {}) {
  if (!held) xmr._resetHeld();
  const [path, typed] = address.split('?');
  const rest = path.slice('/api/xmr/'.length);
  const pairs = [...new URLSearchParams(typed), ...(path === '/api/xmr' ? [] : [['_p', rest], ['path', rest]])];
  const res = {
    headers: {}, code: null, body: undefined,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; return this; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; },
    end() { return this; },
  };
  FAKE.calls = [];
  await xmr({ method: 'GET', url: `${path}?${new URLSearchParams(pairs)}`, query: Object.fromEntries(pairs) }, res);
  return { code: res.code, body: res.body, cc: res.headers['cache-control'], calls: FAKE.calls.slice() };
}

await runCase('Q17 routes · an unavailable pool → nulls and the degraded cache header', async (c) => {
  FAKE.pool = [poolEntry(1)]; FAKE.poolStatus = 503;
  const r = await route('/api/xmr/mempool/queue');
  const b = r.body || {};
  c.t(r.code === 200 && b.pool_list === 'unavailable', `200 with pool_list "unavailable" (${r.code} ${b.pool_list})`);
  for (const k of ['model', 'txs', 'blocks', 'beyond', 'tiers', 'txs_total']) c.t(b[k] === null, `${k} is null, never empty (got ${show(b[k])})`);
  c.t(r.cc === 's-maxage=1', `queue Cache-Control s-maxage=1 (got ${r.cc})`);
  const s = await route(`/api/xmr/mempool/seat/${hex64(1)}`);
  c.t(s.code === 200 && s.body.pool_list === 'unavailable' && s.body.in_pool === null && s.body.seat === null, `seat: unavailable, in_pool null — ${show(s.body)}`);
  c.t(s.cc === 's-maxage=1', `seat Cache-Control s-maxage=1 (got ${s.cc})`);
  /* positive control: the same harness answering serves the fast tier */
  FAKE.poolStatus = 200;
  const ok = await route('/api/xmr/mempool/queue');
  c.t(ok.body.pool_list === 'ok' && ok.cc === 's-maxage=3, stale-while-revalidate=10', `control: an answered read caches on the fast tier (${ok.cc})`);
  const okSeat = await route(`/api/xmr/mempool/seat/${hex64(1)}`);
  c.t(okSeat.cc === 's-maxage=3, stale-while-revalidate=10', `control: an answered seat caches on the fast tier (${okSeat.cc})`);
});

await runCase('Q18 routes · no reported limit → model: null (never a 300 kB stand-in)', async (c) => {
  FAKE.pool = [poolEntry(1, { rate: 30000 }), poolEntry(2, { rate: 20000 })]; FAKE.poolStatus = 200; FAKE.limit = null;
  try {   // a throw here must not leave the fake node without a limit for the cases after it
    const r = await route('/api/xmr/mempool/queue');
    const b = r.body;
    c.t(b.pool_list === 'ok' && b.model === null, `model null (got ${show(b.model)})`);
    c.t(b.blocks === null && b.beyond === null && b.tiers === null, 'blocks, beyond and tiers null');
    c.t(b.txs.length === 2 && b.txs.every((t) => t.block === null), 'rows still listed in seat order, each block null');
    c.eq(b.txs.map((t) => t.txid), [hex64(1), hex64(2)], 'seat order does not need a median');
    const s = await route(`/api/xmr/mempool/seat/${hex64(2)}`);
    c.t(s.body.seat === 2 && s.body.block === null && s.body.median_weight === null, `seat 2, block null, median_weight null — ${show(s.body)}`);
  } finally {
    FAKE.limit = LIMIT;
  }
});

await runCase('Q19 routes · truncated at 1,501 rows, with blocks exact over all of them', async (c) => {
  /* 1501 × 150 = 225150: every row fits block 1, so a model run over only the
     1500 listed rows would say 1500, and one over all of them says 1501. */
  const rows = Array.from({ length: 1501 }, (_, i) => qrow(i + 1, { weight: 150, rate: 30000 - i }));
  const out = shapeQueue(fakeRead(rows));
  c.t(QUEUE_LIST_MAX === 1500, `QUEUE_LIST_MAX is 1500 (got ${QUEUE_LIST_MAX})`);
  c.t(out.truncated === true && out.txs_listed === 1500 && out.txs.length === 1500 && out.txs_total === 1501,
    `truncated, 1500 of 1501 listed — ${show({ t: out.truncated, l: out.txs_listed, n: out.txs_total })}`);
  c.t(out.blocks[0].tx_count === 1501 && out.blocks[0].weight === 225150, `block 1 holds all 1501 (${out.blocks[0].tx_count}, ${out.blocks[0].weight})`);
  const last = shapeSeat(fakeRead(rows), hex64(1501));
  c.t(last.seat === 1501 && last.block === 1, `the unlisted 1501st row still has its seat and block — ${show(last)}`);
  /* the boundary: 1500 seated rows is not truncated */
  const exact = shapeQueue(fakeRead(rows.slice(0, 1500)));
  c.t(exact.truncated === false && exact.txs_listed === 1500, 'exactly 1500 rows: not truncated');
});

await runCase('Q20 routes · an unknown query key → 400, before any upstream call', async (c) => {
  for (const q of ['foo=1', 'limit=3', 'page=0', 'range=1d']) {
    const r = await route(`/api/xmr/mempool/queue?${q}`);
    c.t(r.code === 400 && r.body?.error === 'unknown parameter' && r.calls.length === 0, `queue ?${q} → ${r.code} ${show(r.body)}, ${r.calls.length} fetches`);
    const s = await route(`/api/xmr/mempool/seat/${hex64(1)}?${q}`);
    c.t(s.code === 400 && s.body?.error === 'unknown parameter' && s.calls.length === 0, `seat ?${q} → ${s.code}, ${s.calls.length} fetches`);
  }
  const ok = await route('/api/xmr/mempool/queue');
  c.t(ok.code === 200 && ok.calls.length > 0, 'control: with no extra key the route answers and reads upstream');
});

await runCase('Q21 routes · a bad txid on seat → 400 with a fixed string, before any upstream call', async (c) => {
  for (const bad of ['xyz', 'a'.repeat(63), 'a'.repeat(65), 'g'.repeat(64), '', `${'a'.repeat(64)}/x`]) {
    const r = await route(`/api/xmr/mempool/seat/${bad}`);
    c.t(r.code === 400 && isDeepStrictEqual(r.body, { error: 'invalid txid' }) && r.calls.length === 0,
      `seat/${bad.slice(0, 12)}…(${bad.length}) → ${r.code} ${show(r.body)}, ${r.calls.length} fetches`);
  }
  const bare = await route('/api/xmr/mempool/seat');
  c.t(bare.code === 400 && bare.body?.error === 'invalid txid', `seat with no txid → ${bare.code}`);
  const upper = await route(`/api/xmr/mempool/seat/${hex64(0xabcdef).toUpperCase()}`);
  c.t(upper.code === 200, `control: a valid txid in upper case answers (${upper.code})`);
});

await runCase('Q22 routes · a txid not in the pool → in_pool: false', async (c) => {
  FAKE.pool = [poolEntry(1), poolEntry(2)]; FAKE.poolStatus = 200;
  const r = await route(`/api/xmr/mempool/seat/${'9'.repeat(64)}`);
  c.t(r.code === 200 && r.body.in_pool === false && r.body.seat === null && r.body.block === null && r.body.txs_total === 2,
    `in_pool false, seat and block null — ${show(r.body)}`);
  const present = await route(`/api/xmr/mempool/seat/${hex64(2)}`);
  c.t(present.body.in_pool === true && Number.isInteger(present.body.seat) && present.body.block === 1,
    `control: a pending txid is found (${show(present.body)})`);
});

/* ── Q23 · handleMempool unchanged ─────────────────────────────────────── */

/* Canonical JSON (keys sorted, recursively) → short sha-256 per top-level
   field. GOLDEN was captured by running these exact fixtures through the
   pre-split handleMempool of `a91ab1e` (api/xmr.js before D5) — so a field
   that differs names itself. JSON is the form the route serves.
   The fixtures say no `unlock_time`. That was a 0 until XMRIRISH-20261224-45
   and is null since, so a null counts here as the 0 that GOLDEN has. */
function canon(v) {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}
const h16 = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
function digest(result) {
  const j = JSON.parse(JSON.stringify(result), (k, v) => (k === 'unlock_time' ? v ?? 0 : v));
  const out = { '*': h16(canon(j)) };
  for (const k of Object.keys(j).sort()) out[k] = h16(canon(j[k]));
  return out;
}

const MEMPOOL_FIXTURES = [
  ['direct', () => directDeps({ txs: [
    poolEntry(1, { weight: 2000, rate: 30000 }), poolEntry(2, { weight: 2600, blob: 2500, rate: 90000 }),
    poolEntry(3, { weight: 1500, rate: 400000, rt: 1765000000 }), poolEntry(4, { weight: 5000, rate: 20000, ds: true }),
    poolEntry(5, { weight: 2200, rate: 5000000, vin: 1, vout: 16 }), poolEntry(6, { weight: 3000, rate: 80000, json: false }),
  ], stats: { pool_stats: { txs_total: 6, bytes_total: 16300, fee_total: 123456789, oldest: T0_S - 600 } } })],
  ['failed', () => directDeps({ txs: [poolEntry(1)], fail: true })],
  ['restricted', () => restrictedDeps({ entries: [poolEntry(1, { weight: 1800 }), poolEntry(2, { weight: 2100, rate: 50000 }), poolEntry(3, { weight: 1600, rate: 90000 })], withWeight: (k) => k === 1 })],
  ['no-tiers', () => directDeps({ txs: [poolEntry(1), poolEntry(2, { rate: 70000 })], fees: null })],
  ['no-limit', () => directDeps({ txs: [poolEntry(1), poolEntry(2, { rate: 70000 })], info: { height: 3600000 } })],
  ['empty', () => directDeps({ txs: [], stats: { pool_stats: { txs_total: 0, bytes_total: 0 } } })],
  ['over-limit', () => directDeps({ txs: Array.from({ length: 160 }, (_, i) => poolEntry(i + 1, { weight: 4000 + (i % 7) * 100, rate: 20000 + i * 1000 })) })],
];
/* the warm fixture: two polls on one memory, the second stamps a first sighting */
async function warmFixture() {
  const seen = newFirstSeenState();
  await handleMempool(directDeps({ txs: [poolEntry(1)], seen, now: T0_MS }));
  return handleMempool(directDeps({ txs: [poolEntry(1), poolEntry(2, { rate: 60000 })], seen, now: T0_MS + 3000 }));
}

const GOLDEN = {
  /* captured from a91ab1e's handleMempool, before readPool/shapeMempool existed: api/xmr.js at
     that commit swapped in, these fixtures run, the GOLDEN-ACTUAL lines pasted here unedited */
  'direct': {"*": "6c07adbf6a003241", "bytes_total": "aa174c2dab4234b1", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "dab6bbf01ba6e3f5", "fee_tiers": "e1608ec14d583efd", "fees_total": "15e2b0d3c33891eb", "first_seen_since": "e8fb3a3e4071381f", "median_fee_rate": "4fbf00240d50dad1", "oldest_tx_age_seconds": "284b7e6d788f363f", "p98_fee_rate": "26186289e131960d", "pool_list": "c48b5b1a9776c846", "pool_source": "3db423566d658b31", "projected_block": "2e5dcaa66d7b01de", "receive_time_source": "0f61677887e8c665", "recent_txs": "aa523cc75b4167c3", "restricted_pool_nodes": "4f53cda18c2baa0c", "tx_count": "e7f6c011776e8db7", "tx_count_reported": "e7f6c011776e8db7", "untiered_tx_count": "5feceb66ffc86f38"},
  'failed': {"*": "5068e3342c99228b", "bytes_total": "6b86b273ff34fce1", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "74234e98afe7498f", "fee_tiers": "e1608ec14d583efd", "fees_total": "6b86b273ff34fce1", "first_seen_since": "74234e98afe7498f", "median_fee_rate": "74234e98afe7498f", "oldest_tx_age_seconds": "74234e98afe7498f", "p98_fee_rate": "74234e98afe7498f", "pool_list": "ec833b19d159ba68", "pool_source": "74234e98afe7498f", "projected_block": "74234e98afe7498f", "receive_time_source": "74234e98afe7498f", "recent_txs": "74234e98afe7498f", "restricted_pool_nodes": "4f53cda18c2baa0c", "tx_count": "74234e98afe7498f", "tx_count_reported": "6b86b273ff34fce1", "untiered_tx_count": "74234e98afe7498f"},
  'restricted': {"*": "be0b2141b6b759bc", "bytes_total": "6b86b273ff34fce1", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "98cffb1244181680", "fee_tiers": "e1608ec14d583efd", "fees_total": "3cc58f34a23e5f2f", "first_seen_since": "e8fb3a3e4071381f", "median_fee_rate": "60734f174b2035e5", "oldest_tx_age_seconds": "74234e98afe7498f", "p98_fee_rate": "ac911e4a8f2b48c0", "pool_list": "c48b5b1a9776c846", "pool_source": "b718a559e460b748", "projected_block": "59cea6db7f1c06ae", "receive_time_source": "c06c3efd45073e2d", "recent_txs": "f5e4229dfe4d0e47", "restricted_pool_nodes": "e73a5b9e78c6a5b6", "tx_count": "4e07408562bedb8b", "tx_count_reported": "4e07408562bedb8b", "untiered_tx_count": "5feceb66ffc86f38"},
  'no-tiers': {"*": "adb71172277ce62b", "bytes_total": "6b86b273ff34fce1", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "74234e98afe7498f", "fee_tiers": "74234e98afe7498f", "fees_total": "6b86b273ff34fce1", "first_seen_since": "e8fb3a3e4071381f", "median_fee_rate": "265f10e1bf87701b", "oldest_tx_age_seconds": "74234e98afe7498f", "p98_fee_rate": "265f10e1bf87701b", "pool_list": "c48b5b1a9776c846", "pool_source": "3db423566d658b31", "projected_block": "5ea43508494e670e", "receive_time_source": "c06c3efd45073e2d", "recent_txs": "4fda23e4118d0859", "restricted_pool_nodes": "4f53cda18c2baa0c", "tx_count": "d4735e3a265e16ee", "tx_count_reported": "d4735e3a265e16ee", "untiered_tx_count": "d4735e3a265e16ee"},
  'no-limit': {"*": "6fa0e4ddf7054856", "bytes_total": "6b86b273ff34fce1", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "35cd85153138ad5a", "fee_tiers": "e1608ec14d583efd", "fees_total": "6b86b273ff34fce1", "first_seen_since": "e8fb3a3e4071381f", "median_fee_rate": "265f10e1bf87701b", "oldest_tx_age_seconds": "74234e98afe7498f", "p98_fee_rate": "265f10e1bf87701b", "pool_list": "c48b5b1a9776c846", "pool_source": "3db423566d658b31", "projected_block": "2f5792a05c2f0540", "receive_time_source": "c06c3efd45073e2d", "recent_txs": "1419b8a700a12a77", "restricted_pool_nodes": "4f53cda18c2baa0c", "tx_count": "d4735e3a265e16ee", "tx_count_reported": "d4735e3a265e16ee", "untiered_tx_count": "5feceb66ffc86f38"},
  'empty': {"*": "db09533d21eedffb", "bytes_total": "5feceb66ffc86f38", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "a8c506c922906ded", "fee_tiers": "e1608ec14d583efd", "fees_total": "5feceb66ffc86f38", "first_seen_since": "e8fb3a3e4071381f", "median_fee_rate": "5feceb66ffc86f38", "oldest_tx_age_seconds": "74234e98afe7498f", "p98_fee_rate": "5feceb66ffc86f38", "pool_list": "c48b5b1a9776c846", "pool_source": "3db423566d658b31", "projected_block": "d5ab2c716d370dd7", "receive_time_source": "74234e98afe7498f", "recent_txs": "4f53cda18c2baa0c", "restricted_pool_nodes": "4f53cda18c2baa0c", "tx_count": "5feceb66ffc86f38", "tx_count_reported": "5feceb66ffc86f38", "untiered_tx_count": "5feceb66ffc86f38"},
  'over-limit': {"*": "c92fd91145844604", "bytes_total": "6b86b273ff34fce1", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "a013e86c99e7266e", "fee_tiers": "e1608ec14d583efd", "fees_total": "6b86b273ff34fce1", "first_seen_since": "e8fb3a3e4071381f", "median_fee_rate": "3bb78535cc9555ff", "oldest_tx_age_seconds": "74234e98afe7498f", "p98_fee_rate": "d7a37dc926ceb060", "pool_list": "c48b5b1a9776c846", "pool_source": "3db423566d658b31", "projected_block": "135afb2ee0365a26", "receive_time_source": "c06c3efd45073e2d", "recent_txs": "79b33525ae0ac092", "restricted_pool_nodes": "4f53cda18c2baa0c", "tx_count": "a512db2741cd2069", "tx_count_reported": "a512db2741cd2069", "untiered_tx_count": "5feceb66ffc86f38"},
  'warm': {"*": "f85542e8b6ba2a8e", "bytes_total": "6b86b273ff34fce1", "empty_pool_nodes": "4f53cda18c2baa0c", "fee_histogram": "35cd85153138ad5a", "fee_tiers": "e1608ec14d583efd", "fees_total": "6b86b273ff34fce1", "first_seen_since": "e8fb3a3e4071381f", "median_fee_rate": "d55d01d0341ed0ba", "oldest_tx_age_seconds": "74234e98afe7498f", "p98_fee_rate": "d55d01d0341ed0ba", "pool_list": "c48b5b1a9776c846", "pool_source": "3db423566d658b31", "projected_block": "357819a824322a8c", "receive_time_source": "c06c3efd45073e2d", "recent_txs": "e66eb66d79b12a2d", "restricted_pool_nodes": "4f53cda18c2baa0c", "tx_count": "d4735e3a265e16ee", "tx_count_reported": "d4735e3a265e16ee", "untiered_tx_count": "5feceb66ffc86f38"},
};

await runCase('Q23 unchanged · handleMempool deep-equal to its pre-split result on every fixture', async (c) => {
  const results = [];
  for (const [name, deps] of MEMPOOL_FIXTURES) results.push([name, await handleMempool(deps())]);
  results.push(['warm', await warmFixture()]);
  c.t(results.length === 8 && Object.keys(GOLDEN).length === 8, `eight fixtures, eight goldens (${results.length}, ${Object.keys(GOLDEN).length})`);
  for (const [name, r] of results) {
    const d = digest(r);
    const g = GOLDEN[name];
    if (!g) { c.t(false, `no golden for ${name}: GOLDEN-ACTUAL ${name} ${JSON.stringify(d)}`); continue; }
    const diff = Object.keys({ ...g, ...d }).filter((k) => g[k] !== d[k]);
    c.t(diff.length === 0, `${name}: fields differ from the pre-split result: ${diff.join(', ')}`);
    c.t((r.recent_txs ?? []).every((row) => row.unlock_time === null), `${name}: no row says a lock that its transaction does not have`);
  }
  /* the split is also checked against itself: one read, two shapes, same mempool answer */
  const deps = MEMPOOL_FIXTURES[0][1];
  c.t(isDeepStrictEqual(xmr.shapeMempool(await readPool(deps())), await handleMempool(deps())), 'shapeMempool(readPool) = handleMempool');
});

/* ── Q24–Q25 · one reading for all who ask (XMRIRISH-20261224-41) ──────── */

const SHOW_THE_POOL = ['', '/mempool', '/mempool/recent', '/mempool/projected', '/mempool/queue', `/mempool/seat/${hex64(2)}`].map((rest) => `/api/xmr${rest}`);
const tx = (i, over) => poolEntry(i, { rt: T0_S - 100 * i, rate: 20000 + 15000 * i, ...over });

/* Runs `fn` on a clock of its own. `later()` puts it a day on: by then no node is known any more for
   what it did not have. Afterwards the fake monerod is as it was. */
async function onAClock(fn) {
  const [realNow, realWarn] = [Date.now, console.warn];
  let at = realNow();
  Date.now = () => at;
  console.warn = () => {};
  try { await fn((ms = 86_400_000) => { at += ms; }); } finally {
    [Date.now, console.warn] = [realNow, realWarn];
    Object.assign(FAKE, { limit: LIMIT, fees: NODE_TIERS, poolStatus: 200, oldest: undefined });
  }
}

await runCase('Q24 routes · one reading makes the answers of all six addresses, each what it would be alone, but that rows out of a batch have a weight there', (c) => onAClock(async (later) => {
  const pool = [tx(1), tx(2, { weight: 2600, blob: 2500 }), tx(3, { rt: 0 }), tx(4, { ds: true }), tx(5, { rate: 5000000, vin: 1, vout: 16 }), tx(6)];
  const states = {
    'a pool': { oldest: T0_S - 600 }, 'a pool without a limit': { limit: null }, 'without a fee estimate': { fees: null },
    'read by ids and batches': { poolStatus: 404 }, 'an empty pool': { pool: [] }, 'no list': { poolStatus: 503 },
  };
  for (const [name, state] of Object.entries(states)) {
    later();
    Object.assign(FAKE, { pool, limit: LIMIT, fees: NODE_TIERS, poolStatus: 200, oldest: undefined }, state);
    xmr._resetHeld();
    const shared = [];
    for (const address of SHOW_THE_POOL) shared.push(await route(address, { held: true }));
    /* Rows out of a batch have no weight in what readPool gives. Who shares a reading gets the one by the network's
       rule (XMRIRISH-20261224-45): 16 outputs add 3430 to the size, and 2 add nothing. */
    const read = await readPool();
    for (const part of read.poolSource === 'hashes+txs' ? read.parts : []) {
      part.row.weight = part.row.blob_size + (part.outputs === 16 ? 3430 : 0);
      part.byRule = true;
    }
    const m = xmr.shapeMempool(read);
    const alone = [m, m, m.recent_txs, m.projected_block, shapeQueue(read), shapeSeat(read, hex64(2))];
    c.t(m.pool_list === (name === 'no list' ? 'unavailable' : 'ok'), `fixture: ${name} (${m.pool_list}, ${m.pool_source})`);
    c.t(shared[0].calls.length >= 4 && shared.slice(1).every((r) => r.calls.length === 0), `${name}: only the first one asks (${shared.map((r) => r.calls.length)})`);
    SHOW_THE_POOL.forEach((address, i) => c.t(JSON.stringify(shared[i].body) === JSON.stringify(alone[i]), `${name}: ${address} — got ${show(shared[i].body)}, want ${show(alone[i])}`));
  }
}));

await runCase('Q25 routes · the answers of one reading fit together, whatever has happened since', (c) => onAClock(async (later) => {
  later();
  Object.assign(FAKE, { pool: [tx(1), tx(2), tx(3)], oldest: T0_S - 600 });
  xmr._resetHeld();
  const first = await route('/api/xmr/mempool', { held: true });
  /* A second later the pool is another one, the nodes no longer give it in one piece, and the recorder
     has read it for itself in the same process. */
  later(1000);
  Object.assign(FAKE, { pool: [tx(2), tx(7)], poolStatus: 404, oldest: T0_S - 200 });
  const own = await readPool();
  c.eq([own.poolSource, own.txs.map((t) => t.txid)], ['hashes+txs', [hex64(2), hex64(7)]], 'fixture: another pool, read another way');
  const again = await route('/api/xmr/mempool', { held: true });
  const queue = await route('/api/xmr/mempool/queue', { held: true });
  const seat = await route(`/api/xmr/mempool/seat/${hex64(1)}`, { held: true });
  c.eq([first, again, queue, seat].map((r) => r.calls.length), [4, 0, 0, 0], 'who asks');
  c.eq(again.body, first.body, 'the same address again');
  const facts = (rows, seen) => rows.map((t) => [t.txid, t.weight, t.fee, t[seen]]).sort();
  c.eq(facts(queue.body.txs, 'seen'), facts(first.body.recent_txs, 'receive_time'), 'the same transactions at the same times');
  c.eq([seat.body.in_pool, seat.body.seat, seat.body.txs_total], [true, queue.body.txs.findIndex((t) => t.txid === hex64(1)) + 1, first.body.tx_count], 'and a seat among them');
  later(2000);
  const next = await route('/api/xmr/mempool/queue', { held: true });
  c.eq([next.calls.length > 0, next.body.txs.map((t) => t.txid).sort()], [true, [hex64(2), hex64(7)]], 'control: three seconds after it the other pool is read');

  /* A reading without a list, made before this instance has seen any. Then the recorder reads one, and
     from there on the pool is watched. */
  later();
  FAKE.poolStatus = 200;
  Object.assign((await readPool()).firstSeenState, newFirstSeenState());
  FAKE.poolStatus = 503;
  xmr._resetHeld();
  const before = await route('/api/xmr/mempool', { held: true });
  FAKE.poolStatus = 200;
  const watched = (await readPool()).firstSeenState.since;
  c.eq([before.body.pool_list, before.body.first_seen_since, watched === null], ['unavailable', null, false], 'fixture: the pool is watched since after that reading');
  const after = await route('/api/xmr/mempool', { held: true });
  c.eq([after.calls.length, after.body], [0, before.body], 'and that reading says what it said');
}));

/* ── X1–X8 · this gate's own ───────────────────────────────────────────── */

await runCase('X1 differential · api/_queue.js agrees with the reference fill on 300 seeded random pools', async (c) => {
  let pools = 0;
  let rowsSeen = 0;
  let overMedian = 0;
  let nearCap = 0;
  let pastCap = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const rnd = prng(seed * 7919);
    const n = Math.floor(rnd() * (seed % 10 === 0 ? 3000 : 600));
    const rows = randomRows(seed, n, { bigShare: rnd() * 0.08, tieRates: seed % 3 === 0, maxRate: seed % 4 === 0 ? 40000000 : 400000, noWeight: seed % 11 === 0 });
    const median = [300000, 300000, 312345, 450000][seed % 4];
    const want = refProject(rows, median);
    const got = Q.projectQueue(rows, { median });
    pools++; rowsSeen += rows.length;
    if (got.blocks.some((b) => b.over_median)) overMedian++;
    if (!c.eq(got.ordered.map((e) => e.key), want.order, `seed ${seed}: order`)) break;
    const gb = got.blocks.map((b) => ({ tx_count: b.tx_count, weight: b.weight, fees: b.fees, coinbase: b.coinbase }));
    if (!c.eq(gb, want.blocks, `seed ${seed}: blocks`)) break;
    const mism = got.ordered.filter((e) => (want.blockOf.get(e.key) ?? null) !== e.block);
    if (!c.t(mism.length === 0, `seed ${seed}: ${mism.length} rows in a different block`)) break;
    c.t(got.beyond.tx_count === want.beyond, `seed ${seed}: beyond ${got.beyond.tx_count} vs ${want.beyond}`);
    if (got.blocks.some((b) => b.weight > 2 * median - 600)) pastCap++;
    if (got.blocks.some((b) => b.weight > 2 * median - 1200)) nearCap++;
  }
  c.t(pools === 300 && rowsSeen > 50000, `coverage: ${pools} pools, ${rowsSeen} rows`);
  c.t(overMedian >= 20, `coverage: ${overMedian} pools put a block past the median`);
  c.t(nearCap >= 5, `coverage: ${nearCap} pools filled a block to within 600 of the hard limit`);
  c.t(pastCap === 0, `no block ever passes 2 × median − 600 (${pastCap} pools did)`);
});

await runCase('X2 seat agrees with the queue · for every listed row, seat/<txid> gives the same seat, block and weight ahead', async (c) => {
  const rows = randomRows(77, 900, { bigShare: 0.05 });
  const read = fakeRead(rows);
  const out = shapeQueue(read);
  let ahead = 0;
  let checked = 0;
  for (let i = 0; i < out.txs.length; i++) {
    const t = out.txs[i];
    const s = shapeSeat(read, t.txid);
    if (!c.t(s.in_pool === true && s.seat === i + 1 && s.block === t.block && s.weight_ahead === ahead,
      `row ${i + 1}: seat ${show(s)} vs queue block ${t.block}, ahead ${ahead}`)) break;
    ahead += t.weight;
    checked++;
  }
  c.t(checked === out.txs.length && checked > 800, `checked ${checked} rows`);
  const s0 = shapeSeat(read, out.txs[0].txid);
  c.t(s0.weight_ahead === 0 && s0.seat === 1, 'seat 1 has nothing ahead');
});

await runCase('X3 one pool read · /queue and /seat make exactly the upstream calls /mempool makes', async (c) => {
  const txs = [poolEntry(1), poolEntry(2, { rate: 50000 })];
  const a = []; const b = []; const d = [];
  await handleMempool(directDeps({ txs, calls: a }));
  await handleMempoolQueue(directDeps({ txs, calls: b }));
  await handleMempoolSeat(hex64(1), directDeps({ txs, calls: d }));
  c.eq(b.slice().sort(), a.slice().sort(), 'queue calls');
  c.eq(d.slice().sort(), a.slice().sort(), 'seat calls');
  c.t(a.length === 4, `control: /mempool's read is get_info, the pool, the stats and the fee estimate (${show(a)})`);
});

await runCase('X4 it says it is a model · rule, source, constants and assumptions; node fields untouched', async (c) => {
  const out = shapeQueue(await readPool(directDeps({ txs: [poolEntry(1, { rt: 1765000000 }), poolEntry(2)], info: { block_weight_limit: 624690 } })));
  const m = out.model;
  c.t(/fill_block_template/.test(m.rule) && /tx_pool\.cpp/.test(m.source_ref) && /get_block_reward/.test(m.source_ref) && /release-v0\.18/.test(m.source_ref),
    'rule and source_ref name monerod\'s functions and branch');
  c.t(/tail emission/.test(m.source_ref), 'the one constant states its source');
  c.t(m.median_weight === 312345 && m.max_weight === 2 * 312345 - 600, `median = the node's limit ÷ 2 (${m.median_weight}, max ${m.max_weight})`);
  c.t(m.base_reward === 600000000000 && m.ref_weight === 2200, 'base_reward 600000000000, ref_weight 2200');
  c.eq(m.assumptions, [...QUEUE_ASSUMPTIONS], 'assumptions are the fixed strings');
  c.t(m.assumptions.length === 3 && /median/.test(m.assumptions[0]) && /arrives/.test(m.assumptions[1]) && /double_spend_seen/.test(m.assumptions[2]),
    'the three assumptions: a fixed median, no arrivals, readiness unknown beyond double_spend_seen');
  c.t(out.pool_source === 'pool' && out.receive_time_source === 'node' && out.pool_complete === true, 'node-reported provenance passed through');
  c.t(m.tiebreak === 'txid', `one row has no time at all, so ties may fall to txid (got ${m.tiebreak})`);
  const nodeTimes = shapeQueue(fakeRead([qrow(1, { rt: 1765000000 }), qrow(2, { rt: 1765000001 })]));
  const fsTimes = shapeQueue(fakeRead([qrow(1, { rt: 1765000000 }), qrow(2, { fs: T0_S })]));
  c.t(nodeTimes.model.tiebreak === 'node' && fsTimes.model.tiebreak === 'first_seen', `tiebreak node / first_seen (${nodeTimes.model.tiebreak}, ${fsTimes.model.tiebreak})`);
  c.t(out.txs.every((t) => t.inputs === 2 && t.outputs === 2), 'inputs and outputs as parsed');
  const noJson = shapeQueue(await readPool(directDeps({ txs: [poolEntry(1, { json: false })] })));
  c.t(noJson.txs[0].inputs === null && noJson.txs[0].outputs === null, 'no tx_json → inputs and outputs null (never the 1 and 2 /mempool fills in)');
});

await runCase('X5 cost · the model over 5,000 rows, all eight blocks and four tiers, under 150 ms', async (c) => {
  const rows = randomRows(5000, 5000, { bigShare: 0.01 });
  const read = fakeRead(rows);
  shapeQueue(read);   // warm
  const runs = [];
  for (let i = 0; i < 5; i++) {
    const t0 = process.hrtime.bigint();
    shapeQueue(read);
    runs.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  runs.sort((a, b) => a - b);
  R.info(`5,000 rows: median ${runs[2].toFixed(1)} ms, worst ${runs[4].toFixed(1)} ms (5 runs)`);
  c.t(runs[2] < 150, `median ${runs[2].toFixed(1)} ms < 150`);
});

await runCase('X6 a partial read says so · pool_complete false, and an unread txid is unknown, not absent', async (c) => {
  /* 1100 hashes against a hydration cap of 1000 */
  const entries = Array.from({ length: 1100 }, (_, i) => poolEntry(i + 1, { weight: 1500 }));
  const deps = restrictedDeps({ entries });
  const out = shapeQueue(await readPool(deps));
  c.t(out.pool_source === 'hashes+txs' && out.pool_complete === false && out.txs_total === 1000,
    `partial: ${show({ src: out.pool_source, complete: out.pool_complete, total: out.txs_total })}`);
  const s = shapeSeat(await readPool(restrictedDeps({ entries })), hex64(1100));
  c.t(s.in_pool === null, `an unread hash is in_pool null (got ${s.in_pool})`);
  const full = shapeQueue(await readPool(restrictedDeps({ entries: entries.slice(0, 900) })));
  c.t(full.pool_complete === true, 'control: 900 hashes, all read → pool_complete true');
});

await runCase('X7 a row with no usable weight or fee · in no block, counted, identity holds', async (c) => {
  const rows = [qrow(1), { ...qrow(2), weight: null, blob_size: 0 }, { ...qrow(3), fee: undefined }, qrow(4, { ds: true })];
  const out = shapeQueue(fakeRead(rows));
  c.t(out.excluded_incomplete === 2 && out.excluded_double_spend === 1 && out.txs.length === 1, `counted: ${show({ inc: out.excluded_incomplete, ds: out.excluded_double_spend, n: out.txs.length })}`);
  const sum = out.blocks.reduce((s, b) => s + b.tx_count, 0) + out.beyond.tx_count + out.excluded_double_spend + out.excluded_incomplete;
  c.t(sum === out.txs_total, `identity ${sum} = ${out.txs_total}`);
  c.t(shapeSeat(fakeRead(rows), hex64(2)).excluded === 'incomplete', 'seat says why');
});

await runCase('X8 tip_height · the newest block as the read found it, or null, and no call of its own', async (c) => {
  const info = { block_weight_limit: LIMIT, height: 3833200 };
  const txs = [poolEntry(1)];
  const calls = []; const plain = [];
  const out = await handleMempoolQueue(directDeps({ txs, info, calls }));
  const pool = await handleMempool(directDeps({ txs, info, calls: plain }));
  c.t(out.pool_list === 'ok' && out.tip_height === 3833199, `one below get_info's height (got ${out.tip_height})`);
  c.eq(calls.slice().sort(), plain.slice().sort(), 'the calls are those of /mempool');
  c.t(!('tip_height' in pool), '/mempool has no such field');
  const failed = await handleMempoolQueue(directDeps({ txs, info, fail: true }));
  c.t(failed.pool_list === 'unavailable' && failed.tip_height === 3833199, `a failed list does not take it away (${failed.pool_list}, ${failed.tip_height})`);
  for (const [what, i] of [['no get_info', null], ['no height', { block_weight_limit: LIMIT }], ['a height of 0', { height: 0 }], ['text', { height: '3833200' }], ['a fraction', { height: 3833200.5 }]]) {
    const o = await handleMempoolQueue(directDeps({ txs, info: i }));
    c.t(o.tip_height === null, `${what}: null (got ${o.tip_height})`);
  }
});

globalThis.fetch = realFetch;
process.exit(R.finish());
