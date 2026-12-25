#!/usr/bin/env node
/**
 * verify-weights.mjs — offline gate for what a block's transactions weigh (XMRIRISH-20261223-34, C):
 *   api/_weights.js                        the rule, a transaction's facts, "whole or nothing"
 *   /api/xmr/block/<height or hash>/weights   driven through the handler of api/xmr.js
 *
 * Run (exactly as CI does, from app/):  node ../api/_tests/verify-weights.mjs
 *
 * No node and no store: `fetch` is a stub that plays six nodes with the same chain. Ids and hashes are
 * made up, but for one block of the real chain (2,751,506, from monerod's documentation). What is
 * expected is typed in here or built by this file's own encoder, never by the code under test.
 */

import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const handler = require('../xmr.js');
const { REFERENCE_MAINNET, _resetHealth } = require('../_nodes.js');
const { txWeight, txWeightFacts } = require('../_weights.js');

const R = makeReporter('verify-weights');
const show = (x) => JSON.stringify(x)?.slice(0, 300);
const is = (got, want, label) => R.ok(isDeepStrictEqual(got, want), label, `got ${show(got)}, want ${show(want)}`);

/* ── a chain ───────────────────────────────────────────────────────────── */

const TIP = 3_834_300; // get_info.height: how many blocks there are, so the newest is one below
const OLD = TIP - 100; // a block well inside the window and well confirmed
const TIME = 1_766_000_000;
const ADDED = { 1: 0, 2: 0, 3: 460, 4: 460, 5: 1433, 8: 1433, 9: 3430, 16: 3430 }; // by outputs, typed in
const ZERO = '0'.repeat(64);

const hashOf = (height) => 'b10c' + height.toString(16).padStart(60, '0');
const tx = (height, i, over = {}) => ({
  id: 'ab'.repeat(24) + (height * 1000 + i).toString(16).padStart(16, '0'),
  height, inputs: 1 + (i % 3), outputs: 2, type: 6, size: 1500 + i, fee: 30_000_000 + i, ...over,
});
/* A mined transaction as `/get_transactions` gives it. */
const entry = (t, over = {}, json = {}) => ({
  tx_hash: t.id,
  as_hex: 'ab'.repeat(t.size),
  as_json: JSON.stringify({
    version: 2,
    unlock_time: 0,
    vin: Array.from({ length: t.inputs }, () => ({ key: { amount: 0, key_offsets: [1], k_image: 'cd' } })),
    vout: Array.from({ length: t.outputs }, () => ({ amount: 0, target: {} })),
    rct_signatures: { type: t.type, txnFee: t.fee },
    ...json,
  }),
  in_pool: false,
  block_height: t.height,
  ...over,
});
const varint = (n) => (n < 128 ? n.toString(16).padStart(2, '0') : ((n % 128) + 128).toString(16) + varint(Math.floor(n / 128)));
/* A block as `get_block` gives it. Its weight is the coinbase's size and each transaction's by ADDED. */
const mkBlock = (height, txs, { coinbase = 987, header = {}, ...over } = {}) => ({
  blob: [varint(16), varint(16), varint(TIME), '11'.repeat(32), '22'.repeat(4), '33'.repeat(coinbase), varint(txs.length), ...txs.map((t) => t.id)].join(''),
  block_header: {
    height, hash: hashOf(height), major_version: 16, minor_version: 16, timestamp: TIME, orphan_status: false, num_txes: txs.length,
    block_weight: coinbase + txs.reduce((sum, t) => sum + t.size + ADDED[t.outputs], 0),
    ...header,
  },
  json: JSON.stringify({ miner_tx: { vout: [{ amount: 5 }, { amount: 6 }, { amount: 7 }] } }),
  ...(txs.length > 0 ? { tx_hashes: txs.map((t) => t.id) } : {}), // monerod leaves out an empty list
  status: 'OK',
  ...over,
});

const SILENT = Symbol('no answer');
const HANGS = Symbol('no answer until it is cut off');
const TRICKLES = Symbol('an answer that begins and never ends');
const NO_SUCH = { error: { code: -2, message: 'no such height' } };
const ok = (body) => ({ ok: true, status: 200, json: async () => body });

/** One GET of `/api/xmr/block/<path>`, or of `/api/xmr/tx/<id>`. Six nodes hold `block` and `txs`, unless
 *  `node(i, what, body)` answers for one of them. `asked` is what was asked of whom, `log` the lines of
 *  api/xmr.js itself. The clock moves only while a node hangs, by the time it is given: `given` lists it,
 *  `took` is the whole. */
async function get(path, { block, txs = [], tip = TIP, node = () => undefined, query = {} } = {}) {
  _resetHealth();
  const asked = [];
  const log = [];
  const given = [];
  const byId = new Map(txs.map((t) => [t.id, entry(t)]));
  const saved = { fetch: globalThis.fetch, warn: console.warn, error: console.error, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now };
  const began = Date.now();
  let clock = began;
  /* A question that hangs ends when the timer that was set for it cuts it off. If that timer cuts
     nothing off, or there is none any more, nobody does: an hour. */
  let timer = null; // the last one set, until it is cleared
  const hang = async (signal) => {
    given.push(timer?.ms);
    clock += timer?.ms ?? 0;
    timer?.run();
    signal?.throwIfAborted();
    clock += 3_600_000;
    throw new Error('nobody cut it off');
  };
  Date.now = () => clock;
  globalThis.setTimeout = (run, ms) => { const id = saved.setTimeout(run, ms); timer = { id, run, ms }; return id; };
  globalThis.clearTimeout = (id) => { if (timer?.id === id) timer = null; saved.clearTimeout(id); };
  console.warn = console.error = (...a) => { const line = a.join(' '); if (!line.startsWith('[node]')) log.push(line); };
  globalThis.fetch = async (url, init) => {
    const i = REFERENCE_MAINNET.findIndex((n) => String(url).startsWith(n));
    const body = JSON.parse(init.body);
    const what = body.method ?? String(url).slice(REFERENCE_MAINNET[i].length);
    asked.push({ node: i, what, ids: body.txs_hashes, params: body.params });
    const own = node(i, what, body);
    if (own === SILENT) throw new Error('no answer');
    if (own === HANGS) return hang(init.signal);
    if (own === TRICKLES) return { ok: true, status: 200, json: () => hang(init.signal) };
    if (own !== undefined) return own.http ? { ok: false, status: own.http } : ok(own);
    if (what === 'get_info') return ok({ result: { nettype: 'mainnet', synchronized: true, height: tip } });
    if (what === 'get_block') return ok(block ? { result: block } : NO_SUCH);
    if (what === '/get_transactions') return ok({ status: 'OK', txs: body.txs_hashes.map((id) => (body.decode_as_json === true ? byId.get(id) : { ...byId.get(id), as_json: '' })) });
    throw new Error(`unexpected question ${what}`);
  };
  const out = { status: null, body: null, cache: null, asked, log, given, count: (what) => asked.filter((a) => a.what === what).length };
  const res = {
    setHeader(k, v) { if (k === 'Cache-Control') out.cache = v; return res; },
    status(code) { out.status = code; return res; },
    json(body) { out.body = body; return res; },
  };
  const rest = path.startsWith('tx/') ? path : `block/${path}`;
  const pairs = [...Object.entries(query), ['_p', rest], ['path', rest]]; // the rewrite's two, behind the caller's
  try {
    await handler({ method: 'GET', query: Object.fromEntries(pairs), url: `/api/xmr/${rest}?${new URLSearchParams(pairs)}` }, res);
  } finally {
    globalThis.fetch = saved.fetch;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
    Date.now = saved.now;
    console.warn = saved.warn;
    console.error = saved.error;
  }
  out.took = clock - began;
  return out;
}
const answer = (r) => [r.status, r.body, r.cache];
const NOT_FOUND = [404, { error: 'Block not found' }, 'no-store'];
const TOO_OLD = [404, { error: 'Only the newest 720 blocks' }, 'no-store'];
const NO_NODE = [503, { error: 'Node unavailable' }, 'no-store'];
const NO_WEIGHTS = [503, { error: 'Weights unavailable' }, 'no-store'];
/* A block that failed its check `name`: 503 and one line, that says which. */
const failed = (r, name, height = OLD) => isDeepStrictEqual([...answer(r), r.log], [...NO_WEIGHTS, [`[api/xmr] weights of block ${height}: check failed: ${name}`]]);

/* ── W1 · the rule ─────────────────────────────────────────────────────── */

R.group('W1 · what a transaction weighs');
const added = (type, outputs) => outputs.map((n) => txWeight(2000, n, type) - 2000);
const COUNTS = [1, 2, 3, 4, 5, 8, 9, 16];
is(added(6, COUNTS), [0, 0, 460, 460, 1433, 1433, 3430, 3430], 'Bulletproofs+: nothing up to 2 outputs, then 460 for 3 and 4, 1,433 for 5 to 8, 3,430 for 9 to 16');
for (const type of [3, 4, 5]) is(added(type, COUNTS), [0, 0, 537, 537, 1664, 1664, 3968, 3968], `Bulletproofs (type ${type}): 537, 1,664 and 3,968 at the same steps`);
for (const type of [0, 1, 2]) is(added(type, [2, 3, 16, 740]), [0, 0, 0, 0], `before Bulletproofs (type ${type}) the weight is the size, whatever the outputs`);
is([7, -1, 6.5, '6', null, undefined].map((type) => txWeight(2000, 2, type)), Array(6).fill(null), 'a type this rule does not know has no weight');
is([[2000, 17], [2000, 0], [2000, 1.5], [2000, null], [0, 2], [null, 2], [1.5, 2]].map(([size, outputs]) => txWeight(size, outputs, 6)), Array(7).fill(null), 'neither have numbers that no transaction has');

/* ── W2 · one transaction ──────────────────────────────────────────────── */

R.group('W2 · what a node says of one transaction');
{
  const t = tx(OLD, 7, { inputs: 3, outputs: 4 });
  const facts = { hash: t.id, fee: 30_000_007, size: 1507, inPool: false, blockHeight: OLD, inputs: 3, outputs: 4, weight: 1967, lock: 0 };
  is(txWeightFacts(entry(t)), facts, 'the recorder\'s facts, and inputs, outputs, weight and lock beside them');
  is(txWeightFacts(entry(t, { as_hex: '', pruned_as_hex: 'ab'.repeat(500), prunable_as_hex: 'ab'.repeat(1007) })), facts, 'the bytes may come in two parts');
  is(txWeightFacts(entry(t, { as_hex: '', pruned_as_hex: 'ab'.repeat(500) }))?.weight, null, 'with one part missing there is no size, so no weight');
  const open = { version: 1, vin: [{ key: { amount: 900 } }, { key: { amount: 200 } }], vout: [{ amount: 1000 }, { amount: 30 }, { amount: 5 }], rct_signatures: undefined };
  const old = txWeightFacts(entry(t, {}, open));
  is([old?.fee, old?.weight, old?.inputs, old?.outputs], [65, 1507, 2, 3], 'one from before RingCT: the fee is what the outputs leave of the inputs, the weight its size');
  is(txWeightFacts(entry(t, {}, { ...open, vin: [{ key: { amount: 2 ** 53 } }] }))?.fee, null, 'amounts that cannot be held exactly give no fee');
  is([null, {}, entry(t, { as_json: '{' }), entry(t, {}, { vin: undefined }), entry(t, {}, { vout: 5 })].map(txWeightFacts), Array(5).fill(null), 'what cannot be read is null, and nothing throws');
}

/* ── W3 · the whole block ──────────────────────────────────────────────── */

R.group('W3 · a block, whole');
const txs = [tx(OLD, 0), tx(OLD, 1, { outputs: 3 }), tx(OLD, 2, { outputs: 16 }), tx(OLD, 3, { outputs: 5 }), tx(OLD, 4, { outputs: 1, type: 2 })];
const block = mkBlock(OLD, txs);
const body = {
  height: OLD,
  hash: hashOf(OLD),
  block_weight: 987 + 1500 + 1961 + 4932 + 2936 + 1504,
  fields: ['size', 'weight', 'fee', 'inputs', 'outputs'],
  rows: [[1500, 1500, 30_000_000, 1, 2], [1501, 1961, 30_000_001, 2, 3], [1502, 4932, 30_000_002, 3, 16], [1503, 2936, 30_000_003, 1, 5], [1504, 1504, 30_000_004, 2, 1]],
  locks: [],
  miner: { size: 987, outputs: 3 },
};
const backwards = (i, what, q) => (what === '/get_transactions' ? { status: 'OK', txs: q.txs_hashes.map((id) => entry(txs.find((t) => t.id === id))).reverse() } : undefined);
{
  const r = await get(`${OLD}/weights`, { block, txs, node: backwards });
  is([r.status, r.body], [200, body], 'by height: one row for each transaction, in the order of tx_hashes, though the node sends them backwards');
  is(r.log, [], 'and nothing is logged');
  is(r.asked.map(({ node, what, ids }) => [node, what, ids?.length]), [[0, 'get_info', undefined], [1, 'get_info', undefined], [0, 'get_block', undefined], [0, '/get_transactions', 5]], 'it costs 2 get_info, 1 get_block and 1 get_transactions');
  R.ok(!/"amount"/.test(JSON.stringify(r.body)), 'no key is named amount');
  const byHash = await get(`${hashOf(OLD)}/weights`, { block, txs });
  is([byHash.status, byHash.body, byHash.asked[2].params], [200, body, { hash: hashOf(OLD) }], 'by hash: the same');
}
{
  /* Block 2,751,506 of the main chain, as monerod's documentation shows it. */
  const real = {
    blob: '1010c58bab9b06b27bdecfc6cd0a46172d136c08831cf67660377ba992332363228b1b722781e7807e07f502cef8a70101ff92f8a7010180e0a596bb1103d7cbf826b665d7a532c316982dc8dbc24f285cbc18bbcc27c7164cd9b3277a85d034019f629d8b36bd16a2bfce3ea80c31dc4d8762c67165aec21845494e32b7582fe00211000000297a787a000000000000000000000000',
    block_header: { height: 2751506, hash: '43bd1f2b6556dcafa413d8372974af59e4e8f37dbf74dc6b2a9b7212d0577428', block_weight: 106, major_version: 16, minor_version: 16, timestamp: 1667941829, num_txes: 0, orphan_status: false },
    json: '{"miner_tx":{"vout":[{"amount":600000000000}]}}',
    status: 'OK',
  };
  const r = await get('2751506/weights', { block: real, tip: 2751547 });
  const { hash } = real.block_header;
  is([r.status, r.body], [200, { height: 2751506, hash, block_weight: 106, fields: body.fields, rows: [], locks: [], miner: { size: 106, outputs: 1 } }], 'an empty block, a real one: 200 with no rows, and its coinbase measures what the chain says it weighs');
  is(r.count('/get_transactions'), 0, 'for which no node is asked for transactions');
}
{
  const many = Array.from({ length: 250 }, (_, i) => tx(OLD, i));
  const all = { block: mkBlock(OLD, many), txs: many };
  const r = await get(`${OLD}/weights`, all);
  is([r.status, r.body?.rows?.map((row) => row[0])], [200, many.map((t) => t.size)], '250 transactions: 250 rows in order');
  is(r.asked.slice(3).map((a) => [a.node, a.ids]), [[0, many.slice(0, 100)], [0, many.slice(100, 200)], [0, many.slice(200)]].map(([n, list]) => [n, list.map((t) => t.id)]), 'read in three batches of at most 100, each asked for once');
  const short = await get(`${OLD}/weights`, { ...all, node: (i, what, q) => (i === 0 && what === '/get_transactions' ? { status: 'OK', txs: q.txs_hashes.slice(1).map((id) => entry(many.find((t) => t.id === id))) } : undefined) });
  is([short.status, short.asked.slice(3).map((a) => a.node), short.log], [200, [0, 1, 1, 1], []], 'a node that leaves one out is followed by the next, which then keeps the lead');
  const elsewhere = await get(`${OLD}/weights`, { block, txs, node: (i, what) => (i === 0 && what === 'get_block' ? NO_SUCH : undefined) });
  is([elsewhere.status, elsewhere.asked.slice(2).map((a) => [a.node, a.what])], [200, [[0, 'get_block'], [1, 'get_block'], [1, '/get_transactions']]], 'the node that had the block is the first to be asked for its transactions');
}

{
  /* `unlock_time` by the place of the transaction in the block, as text: one can be past 2^53. Such a one is
     the nearest number that JSON can hold, as /api/xmr/tx/<id> gives it. */
  const locked = (times) => (i, what, q) => (what === '/get_transactions' ? { status: 'OK', txs: q.txs_hashes.map((id) => {
    const k = txs.findIndex((t) => t.id === id);
    const e = entry(txs[k]);
    return k in times ? { ...e, as_json: e.as_json.replace('"unlock_time":0,', times[k]) } : e;
  }) } : undefined);
  const at = (time) => `"unlock_time":${time},`;
  const cases = [
    ['none has a lock', {}, []],
    ['one has', { 3: at(3_900_000) }, [[3, 3_900_000]]],
    ['several have, until a block or a time', { 4: at(1_798_761_600), 0: at(3_834_260), 1: at(1) }, [[0, 3_834_260], [1, 1], [4, 1_798_761_600]]],
    ['one does not say', { 1: at(5), 2: '' }, null],
    ['one says null', { 2: at('null') }, null],
    ['one says it as text', { 2: at('"5"') }, null],
    ['one is below zero', { 2: at(-1) }, null],
    ['one is past 2^53, and two others have one', { 2: at('18446744073709551615'), 0: at(3_834_260), 4: at('9007199254740993') }, [[0, 3_834_260], [2, 18_446_744_073_709_552_000], [4, 9_007_199_254_740_992]]],
    ['one is no whole number, beside one that can be read', { 0: at(7), 2: at('5.5') }, null],
    ['one is past every number', { 2: at('1e400') }, null],
  ];
  const { locks: _, ...before } = body;
  for (const [name, times, want] of cases) {
    const r = await get(`${OLD}/weights`, { block, txs, node: locked(times) });
    is([r.status, r.body?.locks], [200, want], `locks: ${name}`);
    is(JSON.stringify(r.body).replace(`"locks":${JSON.stringify(want)},"miner"`, '"miner"'), JSON.stringify(before), `locks: ${name}: all other bytes are what they were`);
    const each = [];
    for (const { id } of txs) each.push((await get(`tx/${id}`, { node: locked(times) })).body?.unlock_time);
    is([each.length, each.includes(null) ? null : each.flatMap((lock, k) => (lock > 0 ? [[k, lock]] : []))], [5, want], `locks: ${name}: /api/xmr/tx/<id> says the same of each of the five`);
  }
}

/* ── W4 · or nothing ───────────────────────────────────────────────────── */

R.group('W4 · or nothing');
{
  /* What every node says of the second of the five transactions. */
  const second = (change) => (i, what, q) => (what === '/get_transactions' ? { status: 'OK', txs: q.txs_hashes.flatMap((id, k) => (k === 1 ? change(entry(txs[1])) : [entry(txs[k])])) } : undefined);
  const broken = {
    'one is missing': () => [],
    'one is there twice': (e) => [e, e],
    'one is there twice in place of another': () => [entry(txs[0])],
    'one is a stranger': () => [entry(tx(OLD, 99))],
    'one is still in the pool': (e) => [{ ...e, in_pool: true }],
    'one is from the block before': (e) => [{ ...e, block_height: OLD - 1 }],
    'the node does not say which block one is in': (e) => [{ ...e, block_height: undefined }],
    'one came without its bytes': (e) => [{ ...e, as_hex: '' }],
    'one came without its fee': (e) => [{ ...e, as_json: JSON.stringify({ ...JSON.parse(e.as_json), rct_signatures: { type: 6 } }) }],
    'one cannot be read': (e) => [{ ...e, as_json: '{' }],
  };
  for (const [name, change] of Object.entries(broken)) {
    const r = await get(`${OLD}/weights`, { block, txs, node: second(change) });
    R.ok(failed(r, 'transactions') && r.count('/get_transactions') === 6, `${name}, with every node: 503 and one line`, show([...answer(r), r.log, r.count('/get_transactions')]));
  }
  for (const [name, says] of Object.entries({ 'no node answers': SILENT, 'every node fails': { http: 500 } })) {
    const r = await get(`${OLD}/weights`, { block, txs, node: (i, what) => (what === '/get_transactions' ? says : undefined) });
    R.ok(failed(r, 'transactions'), `${name} for the transactions: the same`, show([...answer(r), r.log]));
  }
  const longer = await get(`${OLD}/weights`, { block, txs, node: second((e) => [{ ...e, as_hex: e.as_hex + 'ab' }]) });
  R.ok(failed(longer, 'sum') && longer.count('/get_transactions') === 1, 'one size is off by one byte: 503 and one line, and nobody is asked again', show([...answer(longer), longer.log]));
  const heavier = await get(`${OLD}/weights`, { block: mkBlock(OLD, txs, { header: { block_weight: block.block_header.block_weight + 1 } }), txs });
  R.ok(failed(heavier, 'sum'), 'so it is when the block says one more', show([...answer(heavier), heavier.log]));
  const newer = await get(`${OLD}/weights`, { block, txs, node: second((e) => [{ ...e, as_json: e.as_json.replace('"type":6', '"type":7') }]) });
  R.ok(failed(newer, 'weight'), 'a kind of proof that is newer than the rule: 503 and one line', show([...answer(newer), newer.log]));

  const blocks = {
    'counts one transaction more than it names': ['ids', { header: { num_txes: 6 } }],
    'names one twice': ['ids', { tx_hashes: [...block.tx_hashes.slice(0, 4), txs[0].id] }],
    'comes without its bytes': ['miner', { blob: undefined }],
    'does not say when it was made': ['miner', { header: { timestamp: undefined } }],
    'comes without the miner\'s transaction': ['miner', { json: '{}' }],
    'has not one byte of the miner\'s transaction': ['miner', { coinbase: 0 }],
  };
  for (const [name, [check, over]] of Object.entries(blocks)) {
    const r = await get(`${OLD}/weights`, { block: mkBlock(OLD, txs, over), txs });
    R.ok(failed(r, check) && r.count('/get_transactions') === 0, `a block that ${name}: 503, one line, and no transaction is asked for`, show([...answer(r), r.log]));
  }
}

/* ── W5 · which blocks ─────────────────────────────────────────────────── */

R.group('W5 · the newest 720 blocks');
{
  const at = (height, ref = height, more = {}) => {
    const own = [tx(height, 1)];
    return get(`${ref}/weights`, { block: mkBlock(height, own), txs: own, ...more });
  };
  const oldest = await at(TIP - 720);
  is([oldest.status, oldest.body?.height], [200, TIP - 720], 'the oldest of them is answered');
  const older = await at(TIP - 721);
  is([answer(older), older.count('get_block')], [TOO_OLD, 0], 'the one below it is not, and no node is asked for it');
  const olderByHash = await at(TIP - 721, hashOf(TIP - 721));
  is([answer(olderByHash), olderByHash.count('/get_transactions')], [TOO_OLD, 0], 'asked for by its hash, no node is asked for its transactions');
  const ages = [];
  for (const confirmations of [1, 9, 10, 720]) ages.push((await at(TIP - confirmations)).cache);
  is(ages, ['s-maxage=60', 's-maxage=60', 's-maxage=86400', 's-maxage=86400'], 'kept for a minute, and for a day from the tenth confirmation on');

  const says = (what, result) => (i, asked) => (asked === what ? result : undefined);
  is(answer(await at(OLD, OLD, { node: says('get_info', SILENT) })), NO_NODE, 'without a height that two nodes give: 503');
  is(answer(await at(OLD, OLD, { node: says('get_block', SILENT) })), NO_NODE, 'when no node answers for the block: 503');
  const unfilled = { result: mkBlock(0, [], { header: { hash: '' }, status: 'BUSY' }) };
  is(answer(await at(OLD, OLD, { node: says('get_block', unfilled) })), NO_NODE, 'when they are busy, and send one with nothing filled in: 503 too');
  const next = await at(OLD, OLD, { node: (i, asked) => (asked === 'get_block' && i === 0 ? unfilled : undefined) });
  is([next.status, next.body?.height, next.count('get_block')], [200, OLD, 2], 'when only the first of them is: the next one is asked');
  is(answer(await get(`${TIP + 5}/weights`)), NOT_FOUND, 'a height that is not there yet: 404');
  is(answer(await get(`${ZERO}/weights`, { block: mkBlock(0, []) })), NOT_FOUND, 'the zero hash, for which a node sends block 0: 404');
  is(answer(await at(OLD, OLD + 1)), NOT_FOUND, 'a node that sends another block: 404');
  is(answer(await get(`${OLD}/weights`, { block: mkBlock(OLD, txs, { header: { orphan_status: true } }), txs })), NOT_FOUND, 'a block beside the chain: 404');
  const nonsense = await get('nonsense/weights');
  is([answer(nonsense), nonsense.asked.length], [NOT_FOUND, 0], 'neither a height nor a hash: 404, and no node is asked');
  const rogue = await get(`${OLD}/weights`, { block, txs, query: { limit: '5' } });
  is([rogue.status, rogue.body, rogue.asked.length], [400, { error: 'unknown parameter' }, 0], 'it takes no parameter');
}

/* ── W6 · how long ─────────────────────────────────────────────────────── */

R.group('W6 · within the 30 s that Vercel gives it');
{
  for (const [label, how] of [['every node hangs over the transactions', HANGS], ['their answers never end', TRICKLES]]) {
    const slow = await get(`${OLD}/weights`, { block, txs, node: (i, what) => (what === '/get_transactions' ? how : undefined) });
    R.ok(failed(slow, 'transactions'), `${label}: 503 and one line`, show([...answer(slow), slow.log]));
    is([slow.given, slow.took], [[8000, 8000, 8000, 1000], 25_000], `${label}: each has 8 s for a batch, and after 25 s it is over`);
  }
}

process.exit(R.finish());
