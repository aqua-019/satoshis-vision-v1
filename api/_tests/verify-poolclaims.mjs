#!/usr/bin/env node
/**
 * verify-poolclaims.mjs — offline verification gate for the block claims
 * (XMRIRISH-20261222-33): which pool SAYS it mined a block, and which P2Pool block is PROVEN.
 *   api/_pool-lists.js        the frozen list of block lists and of P2Pool's observers
 *   api/_claims-core.js       the rules: list formats, rows, order of evidence, envelope
 *   api/cron/poolclaims.js    `/api/cron/poolclaims`, the only reader of those lists and the
 *                             only writer of `xmri:record:blockclaims:v1`
 *   api/feeds.js              the key `claims` of `?src=blockattr`
 *
 * Run (exactly as CI does, from app/):  node ../api/_tests/verify-poolclaims.mjs
 *
 * Strictly offline. globalThis.fetch is a stub that serves the stub store, the five lists and
 * the three observers at the addresses typed below, and THROWS on anything else. The node is
 * injected (C13 and C14 alone use the job's own caller, over the same stub).
 *
 * A `world` is a made-up chain, what the pools and observers say about it, and a store that
 * outlives a run, so most cases are two or three runs of the job, five minutes apart.
 *
 * NO REAL KEY, HASH OR BLOCK. Hashes are SHA-256 of a label. The coinbase keys are made while
 * the gate runs, and the public half comes from Node's own Ed25519, not from the prover under
 * test. C20 looks for every one of them in everything the job put out in all the cases before
 * it: what it stored, answered and printed.
 *
 * Every named case is ONE assertion whose label starts with its id; its failing sub-checks are
 * printed under it, and an error inside a case fails that case. A failing source always carries
 * an answer that WOULD name a block if it were read, so "no name" cannot pass by accident.
 */

import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import crypto from 'node:crypto';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const job = require('../cron/poolclaims.js');
const feedsHandler = require('../feeds.js');
const { POOL_LISTS, P2POOL, P2POOL_OBSERVERS } = require('../_pool-lists.js');
const { attrEnvelope, attrDegraded, attrRegistry } = require('../_record-core.js');
const { POOL_KEYS, POOL_KEYS_VERSION } = require('../_pool-keys.js');

const R = makeReporter('verify-poolclaims');

async function runCase(label, fn) {
  const fails = [];
  const show = (x) => String(JSON.stringify(x)).slice(0, 300);
  const c = {
    t: (cond, msg) => cond || fails.push(msg),
    eq: (a, b, msg) => isDeepStrictEqual(a, b) || fails.push(`${msg} — got ${show(a)}, want ${show(b)}`),
  };
  try {
    await fn(c);
  } catch (e) {
    fails.push(`threw: ${String(e?.stack).split('\n').slice(0, 3).join(' | ')}`);
  }
  R.ok(fails.length === 0, label, fails.join('\n     '));
}

/* ── what the handoff says, typed here a second time ───────────────────── */

const LISTS = {
  kryptex: { name: 'Kryptex', site: 'pool.kryptex.com', address: 'https://pool.kryptex.com/xmr/api/v1/pool/stats' },
  nanopool: { name: 'Nanopool', site: 'xmr.nanopool.org', address: 'https://api.nanopool.org/v1/xmr/pool/blocks/0/50' },
  c3pool: { name: 'C3Pool', site: 'c3pool.com', address: 'https://api.c3pool.org/pool/blocks?limit=30' },
  skypool: { name: 'SkyPool', site: 'skypool.xyz', address: 'https://api.skypool.xyz/pool/blocks?limit=30&page=0' },
  herominers: { name: 'HeroMiners', site: 'monero.herominers.com', address: 'https://monero.herominers.com/api/get_blocks?height=99999999' },
};
const OBSERVERS = {
  p2poolMain: { name: 'P2Pool observer, main', address: 'https://p2pool.observer/api/found_blocks?limit=20' },
  p2poolMini: { name: 'P2Pool observer, mini', address: 'https://mini.p2pool.observer/api/found_blocks?limit=20' },
  p2poolNano: { name: 'P2Pool observer, nano', address: 'https://nano.p2pool.observer/api/found_blocks?limit=20' },
};
const LIST_IDS = Object.keys(LISTS);
const OBSERVER_IDS = Object.keys(OBSERVERS);
const ID_AT = new Map(Object.entries({ ...LISTS, ...OBSERVERS }).map(([id, s]) => [s.address, id]));

/* One answer in each pool's own format, from `[height, hash]` pairs. HeroMiners sends its heights as text. */
const FORMAT = {
  kryptex: (bs) => ({ hashrate: 1, last_blocks_found: bs.map(([height, hash]) => ({ height, hash, mode: 'PPS+' })) }),
  nanopool: (bs) => ({ status: true, data: bs.map(([block_number, hash]) => ({ block_number, hash, value: 0.6 })) }),
  c3pool: (bs) => bs.map(([height, hash]) => ({ ts: 1, hash, height, valid: true })),
  skypool: (bs) => bs.map(([height, hash]) => ({ height, hash, unlocked: false })),
  herominers: (bs) => bs.flatMap(([height, hash]) => [`${hash}:1766400000:5000:6000:0:600`, typeof height === 'number' ? String(height) : height]),
};
const observed = (bs) => bs.map((b) => ({ side_height: 1, main_block: { id: b.id, height: b.height, coinbase_private_key: b.key, root_hash: b.root } }));

/* ── made-up blocks and keys ───────────────────────────────────────────── */

const sha = (text) => crypto.createHash('sha256').update(text).digest();
const hashOf = (height, chain = 'main') => sha(`block ${chain} ${height}`).toString('hex');
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

const ORDER = 2n ** 252n + 27742317777372353535851937790883648493n;
const fromLE = (bytes) => BigInt(`0x${Buffer.from(bytes).reverse().toString('hex')}`);
const toLE = (n) => Buffer.from(n.toString(16).padStart(64, '0'), 'hex').reverse().toString('hex');
const KEYS = new Set();

/** A block's coinbase as its builder knows it: Ed25519 by Node, the private key being the seed's clamped hash. */
function coinbase(label) {
  const seed = sha(`coinbase ${label}`);
  const pkcs8 = Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), seed]);
  const pair = crypto.createPrivateKey({ key: pkcs8, format: 'der', type: 'pkcs8' });
  const pub = crypto.createPublicKey(pair).export({ format: 'der', type: 'spki' }).subarray(-32);
  const h = crypto.createHash('sha512').update(seed).digest().subarray(0, 32);
  h[0] &= 248;
  h[31] = (h[31] & 63) | 64;
  const key = toLE(fromLE(h) % ORDER);
  KEYS.add(key);
  return { key, pub, root: sha(`root ${label}`).toString('hex') };
}
const OUTPUT = { amount: 0, target: { tagged_key: { key: sha('output').toString('hex'), view_tag: '00' } } };
const hexBytes = (hex) => [...Buffer.from(hex, 'hex')];
const extraOf = ({ pub, root }) => [1, ...pub, 2, 4, 9, 9, 9, 9, 3, 33, 8, ...hexBytes(root)];

const ATTR = {
  none: (h) => [h, null, null, null, 1, '1.2', 8, 0, 1],
  viewkey: (h) => [h, 'hashvault', 'viewkey', 0, 1, '3.1.2', 17, 1, 1],
  shape: (h) => [h, 'p2pool', 'shape', null, 2, '1.2.3', 4, 1, 1],
};

/* ── the world ─────────────────────────────────────────────────────────── */

const KATTR = 'xmri:record:blockattr:v1';
const KCLAIMS = 'xmri:record:blockclaims:v1';
const KV = 'https://kv.stub.upstash.local';
const SECRET = 'stub-cron-secret';
const JOB_ENV = { CRON_SECRET: SECRET, KV_REST_API_URL: KV, KV_REST_API_TOKEN: 'stub-write', KV_REST_API_READ_ONLY_TOKEN: undefined };
const FEED_ENV = { CRON_SECRET: undefined, KV_REST_API_URL: KV, KV_REST_API_TOKEN: undefined, KV_REST_API_READ_ONLY_TOKEN: 'stub-read' };
const T0 = Date.UTC(2026, 11, 22, 12, 3, 0) + 500;
const at = (minute) => Math.floor(T0 / 1000) + 60 * minute;
const iso = (minute) => new Date(T0 + 60_000 * minute).toISOString();

/* what all the runs put out and whom they asked, for C20 */
const BLOBS = []; // store bodies
const LOGS = []; // lines printed, whatever they were printed with
const ANSWERS = []; // the job's answers
const FEEDS = []; // the feed's answers
const ASKED = []; // calls to a list or an observer
const STRANGERS = []; // calls to anything else
const TOP = 3_900_000;

/** `kinds[i]` is the attribution of block TOP+i. Everything else can be changed between two runs. */
function world(kinds, over = {}) {
  const store = new Map();
  const w = {
    lists: {}, // id → [[height, hash]], or a function that gives a Response
    observers: {}, // id → [{ id, height, key, root }], or such a function
    coinbases: {}, // height → { pub, root } and, to spoil a block, { extra, vout, json }
    hash: hashOf,
    broken: [], // store calls that fail, as 'get <key>'
    odd: [], // store calls whose 200 says nothing about the key
    put: (key, value) => store.set(key, JSON.stringify(value)),
    get: (key) => (store.has(key) ? JSON.parse(store.get(key)) : null),
    raw: (key) => store.get(key) ?? null,
    node(method, p) {
      if (method === 'get_block_headers_range') {
        return { headers: range(p.start_height, p.end_height).map((height) => ({ height, hash: w.hash(height) })) };
      }
      const { extra, vout, json, ...known } = w.coinbases[p.height] ?? coinbase(`unlisted ${p.height}`);
      const miner_tx = { vout: vout ?? [OUTPUT, OUTPUT], extra: extra ?? extraOf(known) };
      return { block_header: { height: p.height, hash: w.hash(p.height) }, json: json ?? JSON.stringify({ miner_tx }) };
    },
    ...over,
  };
  w.put(KATTR, { v: 1, updatedAt: '2026-12-22T12:00:00.000Z', rows: kinds.map((k, i) => ATTR[k](TOP + i)) });
  return w;
}
const rowsOf = (w) => w.get(KCLAIMS)?.rows ?? null;
const sourceOf = (w, id) => w.get(KCLAIMS)?.sources[id] ?? null;
const row = (height, pool, how, minute) => [height, hashOf(height).slice(0, 16), pool, how, how === null ? null : at(minute)];

/** Runs `fn(res, r)` with the world behind fetch, and gives back what was asked, written and said. */
async function under(w, env, fn, answers = ANSWERS) {
  const r = { gets: [], sets: [], asked: [], node: [], status: 200, headers: {}, body: '' };
  const res = {
    setHeader: (k, v) => (r.headers[k.toLowerCase()] = v),
    set statusCode(v) { r.status = v; },
    end: (b) => (r.body = String(b)),
  };
  const real = { fetch: globalThis.fetch, out: process.stdout.write, err: process.stderr.write };
  const saved = Object.fromEntries(Object.keys(JOB_ENV).map((k) => [k, process.env[k]]));
  const setEnv = (o) => Object.entries(o).forEach(([k, v]) => (v === undefined ? delete process.env[k] : (process.env[k] = v)));
  const print = (text) => LOGS.push(String(text).trimEnd()) > 0; // every method of console ends in one of the two

  globalThis.fetch = async (url, init = {}) => {
    const [, verb, name = ''] = /^https:\/\/kv\.stub\.upstash\.local\/(get|set)\/(.+)$/.exec(url) ?? [];
    const key = decodeURIComponent(name);
    if (key === KATTR || key === KCLAIMS) {
      r[`${verb}s`].push(key);
      if (verb === 'set') BLOBS.push(init.body);
      if (w.broken.includes(`${verb} ${key}`)) return new Response('no', { status: 500 });
      if (w.odd.includes(`${verb} ${key}`)) return Response.json({ error: 'ERR' });
      if (verb === 'get') return Response.json({ result: w.raw(key) });
      w.put(key, JSON.parse(init.body));
      return Response.json({ result: 'OK' });
    }
    const id = ID_AT.get(url);
    if (id) {
      r.asked.push(id);
      ASKED.push({ id, method: init.method, headers: init.headers, redirect: init.redirect, signal: init.signal instanceof AbortSignal });
      /* a source that says nothing about this window still lists a block of its own */
      const said = (id in LISTS ? w.lists : w.observers)[id];
      if (typeof said === 'function') return said(init);
      if (id in LISTS) return Response.json(FORMAT[id](said ?? [[1, hashOf(1)]]));
      return Response.json(observed(said ?? [{ id: hashOf(1), height: 1, ...coinbase('elsewhere') }]));
    }
    if (init.method === 'POST' && url.endsWith('/json_rpc')) {
      const { method, params } = JSON.parse(init.body);
      r.node.push([method, params]);
      return Response.json({ jsonrpc: '2.0', id: '0', result: w.node(method, params) });
    }
    STRANGERS.push(url);
    throw new Error(`UNSTUBBED FETCH: ${url}`);
  };
  process.stdout.write = print;
  process.stderr.write = print;
  setEnv(env);
  try {
    await fn(res, r);
  } finally {
    globalThis.fetch = real.fetch;
    process.stdout.write = real.out;
    process.stderr.write = real.err;
    setEnv(saved);
  }
  answers.push(r);
  return { ...r, json: JSON.parse(r.body) };
}

/** One run of the job, `minute` minutes after the first. */
const run = (w, minute = 0, { headers = { authorization: `Bearer ${SECRET}` }, env = {}, ...inject } = {}) =>
  under(w, { ...JOB_ENV, ...env }, (res, r) =>
    job.runCronPoolClaims({ headers }, res, {
      nowMs: T0 + 60_000 * minute,
      clock: () => 0,
      rpc: async (method, params, deps) => {
        r.node.push([method, params]);
        return w.node(method, params, deps);
      },
      ...inject,
    }));

const feed = (w, { env = {}, spoil = (res) => res } = {}) => {
  feedsHandler._resetHeld(); // each call asks for itself
  return under(w, { ...FEED_ENV, ...env }, (res) =>
    feedsHandler({ method: 'GET', url: '/api/feeds?src=blockattr', query: { src: 'blockattr' }, headers: {} }, spoil(res)), FEEDS);
};

/** `fn` with every timer 200 times faster, and the delays that were asked for. */
async function hurried(fn) {
  const real = globalThis.setTimeout;
  const delays = [];
  globalThis.setTimeout = (f, ms, ...a) => {
    delays.push(ms);
    return real(f, ms / 200, ...a);
  };
  try {
    return { ...(await fn((ms) => new Promise((done) => real(done, ms / 200)))), delays };
  } finally {
    globalThis.setTimeout = real;
  }
}

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · the lists');

await runCase('C1 the five lists and the three observers are the ones ruled on, frozen, and no pool with a view key is among them', async (c) => {
  const formats = { kryptex: 'kryptex', nanopool: 'nanopool', c3pool: 'blocks', skypool: 'blocks', herominers: 'pairs' };
  c.eq(POOL_LISTS, LIST_IDS.map((id) => ({ id, ...LISTS[id], format: formats[id] })), 'the lists: id, name, site, address and format');
  c.eq(P2POOL_OBSERVERS, OBSERVER_IDS.map((id) => ({ id, ...OBSERVERS[id] })), 'the observers: id, name and address');
  c.eq(P2POOL, { id: 'p2pool', name: 'P2Pool', site: 'p2pool.io' }, 'P2Pool itself');
  c.t([POOL_LISTS, ...POOL_LISTS, P2POOL, P2POOL_OBSERVERS, ...P2POOL_OBSERVERS].every(Object.isFrozen), 'every level of the data is frozen');
  c.eq(POOL_LISTS.filter((l) => l.id === P2POOL.id || POOL_KEYS.some((p) => p.id === l.id)), [], 'a pool that can be proven is in no list');
});

await runCase('C2 each of the five formats names its blocks, by hash, and the store holds exactly that', async (c) => {
  const w = world(['none', 'none', 'none', 'none', 'none', 'none']);
  LIST_IDS.forEach((id, i) => (w.lists[id] = [[TOP + i, hashOf(TOP + i)], [7, hashOf(7)]]));
  const r = await run(w);
  c.eq(w.get(KCLAIMS), {
    v: 1,
    updatedAt: iso(0),
    rows: [...LIST_IDS.map((id, i) => row(TOP + i, id, 'list', 0)), row(TOP + 5, null, null)],
    sources: {
      ...Object.fromEntries(LIST_IDS.map((id) => [id, { lastOk: at(0), listed: 2, ok: true }])),
      ...Object.fromEntries(OBSERVER_IDS.map((id) => [id, { lastOk: null, listed: null, ok: null }])),
    },
  }, 'the whole blob');
  c.eq([r.status, r.json], [200, { ok: true, blocks: 6, named: 5, hashes: 6, asked: 5, failed: [], written: true }], 'the answer');
});

await runCase('C3 an entry counts only with a whole-number height and 64 hex characters, and only its hash decides', async (c) => {
  const good = hashOf(TOP);
  for (const id of LIST_IDS) {
    const says = async (...entry) => {
      const w = world(['none'], { lists: { [id]: [entry, [7, hashOf(7)]] } });
      await run(w);
      return [rowsOf(w)[0][2], sourceOf(w, id).listed];
    };
    c.eq(await says(TOP, hashOf(TOP, 'another')), [null, 2], `${id}: the right height with another block's hash names nothing`);
    c.eq(await says(TOP + 5, good), [id, 2], `${id}: the right hash names the block whatever the height beside it`);
    c.eq(await says(TOP, good.toUpperCase()), [id, 2], `${id}: a hash in capitals is the same hash`);
    for (const bad of ['', null, 5, good.slice(1), `${good}0`, `g${good.slice(1)}`]) {
      c.eq(await says(TOP, bad), [null, 1], `${id}: no entry with the hash ${JSON.stringify(bad)}`);
    }
    for (const bad of [null, '', 1.5, -1, 'soon', '1e6', {}]) {
      c.eq(await says(bad, good), [null, 1], `${id}: no entry with the height ${JSON.stringify(bad)}`);
    }
  }
  const twice = world(['none'], { lists: { kryptex: [[TOP, good], [TOP, good]] } });
  await run(twice);
  c.eq(sourceOf(twice, 'kryptex').listed, 1, 'a block listed twice is one block');
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · proof and order of evidence');

await runCase('C4 a block of P2Pool\'s form is proven only when the key, the root and the hash all fit', async (c) => {
  const mine = coinbase('mine');
  const other = coinbase('other');
  const entry = { id: hashOf(TOP), height: TOP, key: mine.key, root: mine.root };
  const proven = async (says, block = {}, via = 'p2poolMain') => {
    const w = world(['shape'], { observers: { [via]: [says] }, coinbases: { [TOP]: { ...mine, ...block } } });
    await run(w);
    return rowsOf(w)[0].slice(2);
  };
  const yes = ['p2pool', 'sidechain', at(0)];
  const no = [null, null, null];
  for (const id of OBSERVER_IDS) c.eq(await proven(entry, {}, id), yes, `${id}: all three fit`);
  c.eq(await proven({ ...entry, key: entry.key.toUpperCase(), root: entry.root.toUpperCase(), id: entry.id.toUpperCase() }), yes, 'capitals are the same values');

  c.eq(await proven({ ...entry, key: other.key }), no, 'another key');
  c.eq(await proven({ ...entry, root: other.root }), no, 'another root');
  const off = (hex, i) => `${hex.slice(0, i)}${hex[i] === '0' ? '1' : '0'}${hex.slice(i + 1)}`;
  const near = [];
  for (const i of range(0, 63)) {
    near.push(await proven({ ...entry, id: off(entry.id, i) }), await proven({ ...entry, root: off(entry.root, i) }));
    near.push(await proven(entry, { pub: Buffer.from(off(mine.pub.toString('hex'), i), 'hex') }));
  }
  c.eq([near.length, near.filter(([pool]) => pool !== null)], [192, []], 'one character off in the hash, in the root or in the block\'s public key, wherever it is');
  c.eq(await proven({ ...entry, id: hashOf(TOP, 'another') }), no, 'the key and the root of this block under another hash');
  c.eq(await proven({ ...entry, id: hashOf(7) }), no, 'the form alone, when no observer lists the block');

  c.eq(await proven({ ...entry, key: toLE(fromLE(Buffer.from(mine.key, 'hex')) + ORDER) }), no, 'the same key written past the order of the group');
  const zero = { ...mine, pub: Buffer.concat([Buffer.from([1]), Buffer.alloc(31)]) };
  c.eq(await proven({ ...entry, key: '00'.repeat(32) }, zero), no, 'the key zero, which everybody knows, even in a block built with it');

  c.eq(await proven(entry, { vout: [OUTPUT] }), no, 'a coinbase with one output');
  c.eq(await proven(entry, { extra: [2, 4, 9, 9, 9, 9, 1, ...mine.pub, 3, 33, 8, ...hexBytes(mine.root)] }), no, 'another order of tags, everything else in its place');
  c.eq(await proven(entry, { extra: [1, ...mine.pub, 2, 4, 9, 9, 9, 9, 3, 34, 8, ...hexBytes(mine.root), 7] }), no, 'the root in the merge-mining tag, but not at its end');
  const short = [1, ...mine.pub, 2, 0, 3, 31, ...hexBytes(mine.root).slice(1)];
  c.eq(await proven({ ...entry, root: `1f${mine.root.slice(2)}` }, { extra: short }), no, 'a merge-mining tag too short to hold the root');
  c.eq(await proven(entry, { json: '{"miner_tx":' }), no, 'a block that cannot be read');

  const down = world(['shape'], { observers: { p2poolMain: [entry] } });
  const node = down.node;
  down.node = (method, p) => (method === 'get_block' ? null : node(method, p));
  c.eq([(await run(down)).status, rowsOf(down)[0].slice(2)], [200, no], 'a node that does not have the block');
  for (const bad of [{ key: '' }, { root: null }, { id: 5 }, { height: 'x' }]) {
    const w = world(['shape'], { observers: { p2poolMain: [{ ...entry, ...bad }] }, coinbases: { [TOP]: mine } });
    await run(w);
    c.eq([rowsOf(w)[0].slice(2), sourceOf(w, 'p2poolMain')], [no, { lastOk: null, listed: null, ok: false }], `an observer's entry with ${JSON.stringify(bad)} is none`);
  }
  const two = world(['shape'], { observers: { p2poolMain: [{ ...entry, key: other.key }], p2poolNano: [entry] }, coinbases: { [TOP]: mine } });
  const r = await run(two);
  c.eq([rowsOf(two)[0].slice(2), r.node.filter(([m]) => m === 'get_block').length], [yes, 1], 'a wrong entry of one observer does not spoil another\'s, and the block is asked for once');
});

/* What must be known of one block once the lists A and B and an observer have, or have not, named it. */
function verdict(kind, a, b, proof) {
  if (kind === 'shape' && proof) return ['p2pool', 'sidechain'];
  if (!a && !b) return [null, null];
  if (kind !== 'none' || (a && b)) return [null, 'disputed'];
  return [a ? 'kryptex' : 'herominers', 'list'];
}

await runCase('C5 the order of evidence holds in every order of arrival, and a claim is kept once made', async (c) => {
  const mine = coinbase('mine');
  const hit = [[TOP, hashOf(TOP)]];
  const seen = new Set();
  let worlds = 0;
  for (const kind of ['none', 'viewkey', 'shape']) {
    /* the run in which each of the three names the block, and only then; 0 is never */
    for (const [a, b, o] of range(0, 63).map((n) => [n >> 4, (n >> 2) & 3, n & 3])) {
      const w = world([kind], { coinbases: { [TOP]: mine } });
      let was = [null, null];
      let since = null;
      for (const n of [1, 2, 3]) {
        w.lists = { ...(a === n && { kryptex: hit }), ...(b === n && { herominers: hit }) };
        w.observers = o === n ? { p2poolMini: [{ id: hashOf(TOP), height: TOP, ...mine }] } : {};
        await run(w, 5 * n);
        const want = verdict(kind, a > 0 && a <= n, b > 0 && b <= n, o > 0 && o <= n);
        if (!isDeepStrictEqual(want, was)) since = at(5 * n);
        was = want;
        c.eq(rowsOf(w)[0], [TOP, hashOf(TOP).slice(0, 16), ...want, since], `${kind}: list A in run ${a}, list B in run ${b}, proof in run ${o}: after run ${n}`);
      }
      const { claims } = (await feed(w)).json;
      const counted = kind === 'viewkey' ? 'viewkey' : was[1] ?? (kind === 'shape' ? 'shape' : 'unnamed');
      const { blocks, ...counts } = claims.summary;
      c.eq([blocks, Object.entries(counts).filter(([, n]) => n > 0)], [1, [[counted, 1]]], `${kind}, A ${a}, B ${b}, proof ${o}: counted once, as ${counted}`);
      seen.add(counted);
      worlds += 1;
    }
  }
  c.eq([worlds, [...seen].sort()], [192, ['disputed', 'list', 'shape', 'sidechain', 'unnamed', 'viewkey']], 'control: all 192 orders ran, and every kind of evidence came up');
});

await runCase('C6 a height whose hash changes starts over, and a claim outlives its place on the list', async (c) => {
  const mine = coinbase('mine');
  const proof = { id: hashOf(TOP + 2), height: TOP + 2, ...mine };
  const w = world(['none', 'none', 'shape', 'none', ...Array(9).fill('none')], { coinbases: { [TOP + 2]: mine } });
  w.lists = { kryptex: [[TOP, hashOf(TOP)], [TOP + 1, hashOf(TOP + 1)], [TOP + 3, hashOf(TOP + 3)]], nanopool: [[TOP + 1, hashOf(TOP + 1)]] };
  w.observers = { p2poolMain: [proof] };
  await run(w);
  const first = [row(TOP, 'kryptex', 'list', 0), row(TOP + 1, null, 'disputed', 0), row(TOP + 2, 'p2pool', 'sidechain', 0), row(TOP + 3, 'kryptex', 'list', 0)];
  c.eq(rowsOf(w).slice(0, 4), first, 'four blocks named in the first run');

  w.lists = {};
  w.observers = {};
  await run(w, 5);
  c.eq(rowsOf(w).slice(0, 4), first, 'nothing lists them any more: every row stays as it was');

  /* The chain drops blocks TOP..TOP+3. The newest ten heights are TOP+3 and up, so only that one is asked again. */
  w.hash = (h) => hashOf(h, h <= TOP + 3 ? 'reorg' : 'main');
  w.lists = { kryptex: [[TOP + 3, hashOf(TOP + 3)]] };
  await run(w, 10);
  c.eq(rowsOf(w)[3], [TOP + 3, hashOf(TOP + 3, 'reorg').slice(0, 16), null, null, null], 'another hash: the claim is gone, although the pool still lists the block that lost');
  c.eq(rowsOf(w).slice(0, 3), first.slice(0, 3), 'the rows below the newest ten are not asked again');

  /* The same for a dispute and a proof, in a window where all four are among the newest ten. */
  const short = world(['none', 'none', 'shape', 'none'], { coinbases: { [TOP + 2]: mine } });
  short.put(KCLAIMS, { ...w.get(KCLAIMS), rows: first });
  short.hash = (h) => hashOf(h, 'reorg');
  short.lists = { skypool: [[TOP + 3, hashOf(TOP + 3, 'reorg')]] };
  await run(short, 10);
  c.eq(rowsOf(short).map((x) => x.slice(1)), [
    ...[0, 1, 2].map((i) => [hashOf(TOP + i, 'reorg').slice(0, 16), null, null, null]),
    [hashOf(TOP + 3, 'reorg').slice(0, 16), 'skypool', 'list', at(10)],
  ], 'a list, a dispute and a proof all go with the old hash, and the new block can be claimed at once');

  /* No node answers while the chain drops the newest block and seventeen more arrive. */
  const dark = world(Array(12).fill('none'), { lists: { kryptex: [[TOP + 11, hashOf(TOP + 11)]] } });
  await run(dark);
  dark.put(KATTR, { v: 1, rows: range(TOP, TOP + 28).map(ATTR.none) });
  dark.hash = (h) => hashOf(h, h >= TOP + 11 ? 'reorg' : 'main');
  const { node } = dark;
  dark.node = () => null;
  await run(dark, 5);
  c.eq(rowsOf(dark), [...range(TOP, TOP + 10).map((h) => row(h, null, null)), row(TOP + 11, 'kryptex', 'list', 0)], 'no node: nothing is known to have changed');
  dark.node = node;
  await run(dark, 10);
  c.eq(rowsOf(dark)[11], [TOP + 11, hashOf(TOP + 11, 'reorg').slice(0, 16), null, null, null], 'the first answer after that still finds the change');
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · when something fails');

/* Every way a source can fail. `good` is an answer that names a block; `late(ms)` waits without the hurry's help. */
const OVER = 300 * 1024;
const inPieces = (text, pause) => new Response(new ReadableStream({
  async start(s) {
    const half = text.length >> 1;
    s.enqueue(Buffer.from(text.slice(0, half)));
    await pause;
    s.enqueue(Buffer.from(text.slice(half)));
    s.close();
  },
}));
const FAILURES = {
  'answers too late': (good, late) => late(16_000).then(() => Response.json(good)),
  /* not 16 s as well: Node serves timers of one length together, so the one left over from the case above
     could bring this half in ahead of its limit when the process stands still for a moment */
  'stops in the middle': (good, late) => inPieces(JSON.stringify(good), late(17_000)),
  'answers 500': (good) => Response.json(good, { status: 500 }),
  'says it sends 300 KB': (good) => {
    const text = JSON.stringify({ ...good, more: 'x'.repeat(OVER) });
    return new Response(text, { headers: { 'content-length': String(text.length) } });
  },
  'sends 300 KB without a word': (good) => inPieces(JSON.stringify({ ...good, more: 'x'.repeat(OVER) })),
  'sends a page': () => new Response('<!doctype html><title>Maintenance</title>', { headers: { 'content-type': 'text/html' } }),
  /* what fetch does: an error if told so, and otherwise the answer from the other address */
  'redirects': (good, late, init) => (init.redirect === 'error' ? Promise.reject(new TypeError('fetch failed')) : Response.json(good)),
  'changed its format': (good) => Response.json({ blocks: good.last_blocks_found }),
  'sends null': () => new Response('null'),
  'lists nothing': () => Response.json({ last_blocks_found: [] }),
  'refuses': () => Promise.reject(new TypeError('fetch failed')),
};

await runCase('C7 a list that fails costs its own new blocks and nothing else, and the feed says so', async (c) => {
  for (const [how, fail] of Object.entries(FAILURES)) {
    const w = world(['none', 'none', 'none'], { lists: { kryptex: [[TOP, hashOf(TOP)]] } });
    await run(w);
    const good = FORMAT.kryptex([[TOP + 1, hashOf(TOP + 1)]]);
    const r = await hurried((late) => {
      w.lists = { kryptex: (init) => fail(good, late, init), nanopool: [[TOP + 2, hashOf(TOP + 2)]] };
      return run(w, 5);
    });
    c.eq(rowsOf(w), [row(TOP, 'kryptex', 'list', 0), row(TOP + 1, null, null), row(TOP + 2, 'nanopool', 'list', 5)], `a list that ${how}: the old claim stays, its new block has no name, the other list's has`);
    c.eq(sourceOf(w, 'kryptex'), { lastOk: at(0), listed: 1, ok: false }, `a list that ${how}: failing, with the time and count of its last good answer`);
    c.eq([r.status, r.json.ok, r.json.failed], [200, true, ['kryptex']], `a list that ${how}: the run succeeds and names it`);
    c.eq(r.delays, [19_000, 8000, 8000, 8000, 8000, 8000], `a list that ${how}: 8 s for each list, 19 s for the node`);
    const { claims } = (await feed(w)).json;
    c.eq(claims.sources.filter((s) => s.ok === false).map((s) => s.id), ['kryptex'], `a list that ${how}: the feed shows that one as failing`);

    w.lists = { kryptex: [[TOP + 1, hashOf(TOP + 1)]] };
    await run(w, 10);
    c.eq([rowsOf(w)[1], sourceOf(w, 'kryptex')], [row(TOP + 1, 'kryptex', 'list', 10), { lastOk: at(10), listed: 1, ok: true }], `a list that ${how}: back, it names its block`);
  }
  const long = world(['none'], { lists: { kryptex: () => Response.json({ ...FORMAT.kryptex([[TOP, hashOf(TOP)]]), more: 'x'.repeat(250 * 1024) }) } });
  await run(long);
  c.eq(rowsOf(long)[0][2], 'kryptex', 'control: an answer of 250 KB is read');
});

await runCase('C8 every source can fail alone, and the job fails only when all of them do', async (c) => {
  const mine = coinbase('mine');
  const down = () => new Response('no', { status: 500 });
  const names = { ...Object.fromEntries(LIST_IDS.map((id, i) => [id, [[TOP + i, hashOf(TOP + i)]]])) };
  for (const id of LIST_IDS) {
    const w = world(Array(5).fill('none'), { lists: { ...names, [id]: down } });
    const r = await run(w);
    c.eq([r.status, r.json.failed, rowsOf(w).map((x) => x[2])], [200, [id], LIST_IDS.map((x) => (x === id ? null : x))], `${id} down: the other four name their blocks`);
  }
  for (const id of OBSERVER_IDS) {
    const other = OBSERVER_IDS.find((x) => x !== id);
    const w = world(['shape'], { observers: { [id]: down, [other]: [{ id: hashOf(TOP), height: TOP, ...mine }] }, coinbases: { [TOP]: mine } });
    const r = await run(w);
    c.eq([r.status, r.json.failed, rowsOf(w)[0][3]], [200, [id], 'sidechain'], `${id} down: another one still proves the block`);
    c.eq([sourceOf(w, id).ok, sourceOf(w, other).ok], [false, true], `${id} down: and only that one is failing`);
  }
  const w = world(['none', 'none'], { lists: { kryptex: [[TOP, hashOf(TOP)]] } });
  await run(w);
  w.lists = Object.fromEntries(LIST_IDS.map((id) => [id, down]));
  const r = await run(w, 5);
  c.eq([r.status, r.json.ok, r.json.error, r.json.failed], [500, false, 'no source answered', LIST_IDS], 'no list answers: 500, and every one is named');
  c.eq([rowsOf(w)[0], LIST_IDS.map((id) => sourceOf(w, id).ok)], [row(TOP, 'kryptex', 'list', 0), Array(5).fill(false)], 'no list answers: the claims stay and the store says that all five fail');
  const alone = world(['shape'], { lists: w.lists });
  c.eq([(await run(alone)).status, sourceOf(alone, 'p2poolMain').ok], [200, true], 'no list answers but an observer does: 200');
});

await runCase('C9 a store that cannot be read, or holds something else, ends the run before anything is asked or overwritten', async (c) => {
  const quiet = (r) => [r.asked, r.node, r.sets];
  for (const key of [KATTR, KCLAIMS]) {
    for (const how of ['broken', 'odd']) {
      const r = await run(world(['none'], { [how]: [`get ${key}`] }));
      c.eq([r.status, r.json, ...quiet(r)], [500, { ok: false, error: 'store read failed' }, [], [], []], `${key} unreadable: ${how}`);
    }
    for (const junk of [{ v: 2, rows: [], sources: {} }, { v: 1, sources: {} }, { v: 1, rows: {}, sources: {} }, [], 'x', 5]) {
      const j = world(['none']);
      j.put(key, junk);
      const s = await run(j);
      c.eq([s.status, s.json, ...quiet(s), j.get(key)], [500, { ok: false, error: 'store shape invalid' }, [], [], [], junk], `${key} holds ${JSON.stringify(junk)}`);
    }
  }
  const noSources = world(['none']);
  noSources.put(KCLAIMS, { v: 1, rows: [] });
  c.eq((await run(noSources)).json.error, 'store shape invalid', 'a claims blob without its sources');
  const unset = await run(world(['none']), 0, { env: { KV_REST_API_URL: undefined } });
  c.eq([unset.status, unset.json.error, unset.gets, ...quiet(unset)], [500, 'store read failed', [], [], [], []], 'no store configured');

  for (const kinds of [[], null]) {
    const w = world([]);
    if (kinds === null) w.put(KATTR, { v: 1, rows: [[1, 2, 3]] });
    const r = await run(w);
    c.eq([r.status, r.json, ...quiet(r)], [200, { ok: true, skipped: 'no attribution rows' }, [], [], []], `no attribution row (${kinds === null ? 'none valid' : 'none at all'}): nothing to do`);
  }
  const full = world(['none'], { broken: [`set ${KCLAIMS}`], lists: { kryptex: [[TOP, hashOf(TOP)]] } });
  const f = await run(full);
  c.eq([f.status, f.json.ok, f.json.error, f.json.written, full.get(KCLAIMS)], [500, false, 'store write failed', false, null], 'a write that fails is a failed run');

  /* rows and sources that are not what this job writes: dropped, and asked again */
  const ok = [TOP + 3, hashOf(TOP + 3).slice(0, 16), 'kryptex', 'list', 5];
  const bad = [
    [TOP, hashOf(TOP).slice(0, 16), 'evil', 'list', 5], [TOP, hashOf(TOP).slice(0, 16), 'p2pool', 'list', 5],
    [TOP + 1, hashOf(TOP + 1).slice(0, 16), 'kryptex', 'sidechain', 5], [TOP + 1, hashOf(TOP + 1).slice(0, 16), 'kryptex', 'viewkey', 5],
    [TOP + 2, hashOf(TOP + 2).slice(0, 16), 'kryptex', 'disputed', 5], [TOP + 2, hashOf(TOP + 2).slice(0, 16), 'kryptex', null, null],
    [TOP + 2, hashOf(TOP + 2).slice(0, 16), 'kryptex', 'list', 'now'], [TOP + 2, 'nothex0123456789', 'kryptex', 'list', 5],
    [TOP + 2, hashOf(TOP + 2).slice(0, 16), 'kryptex', 'list'], [TOP + 2, hashOf(TOP + 2).slice(0, 16), null, null, 5], 'x', null,
  ];
  for (const junk of bad) {
    const w = world(Array(4).fill('none'));
    w.put(KCLAIMS, { v: 1, updatedAt: 5, rows: [ok, junk], sources: { kryptex: { lastOk: '<b>', listed: -1, ok: 'yes' }, nanopool: 'x', ['__proto__']: { ok: true }, evil: { ok: true } } });
    const shown = (await feed(w)).json.claims;
    c.eq([shown.rows, shown.updatedAt, shown.sources[0].lastOk, shown.sources[0].listed, shown.sources[0].ok, shown.sources.length], [[ok], null, null, null, null, 8], `the feed does not show the stored row ${JSON.stringify(junk)}`);
    const r = await run(w);
    c.eq(rowsOf(w), [0, 1, 2].map((i) => row(TOP + i, null, null)).concat([ok]), `the job drops the stored row ${JSON.stringify(junk)}`);
    c.eq([Object.keys(w.get(KCLAIMS).sources), r.json.written], [[...LIST_IDS, ...OBSERVER_IDS], true], 'and writes only the eight sources it knows');
  }
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · what a run asks and writes');

await runCase('C10 a run with nothing new writes nothing, and the observers are read only while a block of P2Pool\'s form is unproven', async (c) => {
  const mine = coinbase('mine');
  const w = world(['none', 'shape', 'viewkey'], { lists: { kryptex: [[TOP, hashOf(TOP)]] }, coinbases: { [TOP + 1]: mine } });
  const first = await run(w);
  c.eq([first.asked, first.sets, first.node], [[...LIST_IDS, ...OBSERVER_IDS], [KCLAIMS], [['get_block_headers_range', { start_height: TOP, end_height: TOP + 2 }]]], 'an unproven block: the observers are asked, and the node for no block that none of them lists');
  const again = await run(w, 5);
  c.eq([again.asked, again.sets, again.json.written], [[...LIST_IDS, ...OBSERVER_IDS], [], false], 'still unproven: asked again, and nothing written');

  w.observers = { p2poolMini: [{ id: hashOf(TOP + 1), height: TOP + 1, ...mine }] };
  const proof = await run(w, 10);
  c.eq([proof.sets, proof.node[1], rowsOf(w)[1]], [[KCLAIMS], ['get_block', { height: TOP + 1 }], row(TOP + 1, 'p2pool', 'sidechain', 10)], 'an observer lists it: proven and written');

  const before = w.raw(KCLAIMS);
  const quiet = await run(w, 15);
  c.eq([quiet.gets, quiet.sets, quiet.asked, quiet.node.length, quiet.status, w.raw(KCLAIMS) === before], [[KATTR, KCLAIMS], [], LIST_IDS, 1, 200, true], 'nothing to prove and nothing new: two reads, five lists, one node call, no write');

  w.lists = { kryptex: [[TOP, hashOf(TOP)], [7, hashOf(7)]] };
  c.eq([(await run(w, 20)).sets, sourceOf(w, 'kryptex')], [[KCLAIMS], { lastOk: at(20), listed: 2, ok: true }], 'a list that holds one block more is a change');
  w.lists.c3pool = () => new Response('no', { status: 500 });
  c.eq([(await run(w, 25)).sets, (await run(w, 30)).sets], [[KCLAIMS], []], 'a list that starts to fail is a change, and one that goes on failing is none');
  c.eq(sourceOf(w, 'p2poolMini'), { lastOk: at(10), listed: 1, ok: true }, 'an observer that is not asked keeps what was last known of it');

  w.put(KATTR, { v: 1, rows: ['shape', 'viewkey', 'none'].map((k, i) => ATTR[k](TOP + 1 + i)) });
  await run(w, 35);
  c.eq(rowsOf(w).map((x) => [x[0], x[3]]), [[TOP + 1, 'sidechain'], [TOP + 2, null], [TOP + 3, null]], 'the window moves with the attribution rows');
});

await runCase('C11 the node is asked once for the missing hashes and the ten before them, for ten blocks to prove at most, and changes nothing it was not asked about', async (c) => {
  const w = world(Array(30).fill('none'), { lists: { kryptex: [[TOP + 3, hashOf(TOP + 3)]] } });
  const asked = async (minute) => (await run(w, minute)).node.map(([, p]) => [p.start_height - TOP, p.end_height - TOP]);
  c.eq(await asked(0), [[0, 29]], 'the first run: the whole window, in one call');
  c.eq(await asked(5), [[20, 29]], 'after that: the newest ten');
  const blob = w.get(KCLAIMS);
  w.put(KCLAIMS, { ...blob, rows: blob.rows.filter((r) => r[0] !== TOP + 12) });
  c.eq(await asked(10), [[2, 29]], 'a hash is missing further back: from ten blocks before it');
  c.eq(rowsOf(w)[12], row(TOP + 12, null, null), 'and the row is back');

  w.node = (method, p) => ({ headers: [...range(TOP, TOP + 29).map((height) => ({ height, hash: hashOf(height, 'a lie') })), null, { height: TOP + 20 }, { hash: 'x', height: 1 }], ...p });
  await run(w, 15);
  c.eq(rowsOf(w).map((r) => r[1] === hashOf(r[0]).slice(0, 16)), range(0, 29).map((i) => i < 20), 'a node that sends other hashes for all of them reaches the newest ten only');
  c.eq(rowsOf(w)[3], row(TOP + 3, 'kryptex', 'list', 0), 'so an older claim is safe from it');

  const holes = world([]);
  holes.put(KATTR, { v: 1, rows: [...range(0, 5), ...range(40, 45)].map((i) => ATTR.none(TOP + i)) });
  await run(holes);
  c.eq((await run(holes, 5)).node[0][1], { start_height: TOP + 2, end_height: TOP + 45 }, 'ten rows are checked again, also when the recorder has left blocks out');

  const wide = world(['none', 'none']);
  wide.put(KATTR, { v: 1, rows: [ATTR.none(TOP), ATTR.none(TOP + 5000)] });
  const r = await run(wide);
  c.eq([r.node[0][1], rowsOf(wide)], [{ start_height: TOP + 4001, end_height: TOP + 5000 }, [row(TOP + 5000, null, null)]], 'never more than the 1,000 headers a public node gives, and no row without a hash');

  const keys = range(0, 14).map((i) => coinbase(`many ${i}`));
  const many = world(Array(15).fill('shape'), { coinbases: Object.fromEntries(keys.map((k, i) => [TOP + i, k])) });
  many.observers = { p2poolMain: keys.map((k, i) => ({ id: hashOf(TOP + i), height: TOP + i, ...k })).filter((_, i) => i !== 2) };
  const blocks = (x) => x.node.filter(([m]) => m === 'get_block').map(([, p]) => p.height - TOP);
  const [one, two] = [blocks(await run(many)), blocks(await run(many, 5))];
  c.eq([one.length, two.length, [...one, ...two].sort((a, b) => a - b)], [10, 4, range(0, 14).filter((i) => i !== 2)], 'fourteen to prove: ten in one run, four in the next, each once, and never the one that no observer lists');
  c.eq(rowsOf(many).filter((x) => x[3] === 'sidechain').length, 14, 'all fourteen proven');
});

await runCase('C12 no question is started after 19 s, all sources are asked at once, and a silent node costs only the new hashes', async (c) => {
  const keys = range(0, 7).map((i) => coinbase(`slow ${i}`));
  const w = world(Array(8).fill('shape'), { coinbases: Object.fromEntries(keys.map((k, i) => [TOP + i, k])) });
  w.observers = { p2poolMain: keys.map((k, i) => ({ id: hashOf(TOP + i), height: TOP + i, ...k })) };
  let now = 0;
  const node = w.node;
  w.node = (...a) => {
    now += 4000;
    return node(...a);
  };
  const r = await run(w, 0, { clock: () => now });
  c.eq([r.node.length, now, rowsOf(w).filter((x) => x[3] === 'sidechain').length, r.status], [5, 20_000, 4, 200], 'a node that takes 4 s an answer: four of eight blocks, then the write');
  const late = await run(w, 5, { clock: () => (now += 1) });
  c.eq(late.json.named, 8, 'the other four on the next run');

  /* the node, the lists and the observers all wait until the ninth of them has been asked */
  const mine = coinbase('mine');
  let count = 0;
  let go;
  const ninth = new Promise((done) => (go = done));
  const waits = (answer) => async (...a) => {
    if (++count === 9) go();
    await ninth;
    return answer(...a);
  };
  const nine = world([...LIST_IDS.map(() => 'none'), 'shape'], { coinbases: { [TOP + 5]: mine } });
  nine.lists = Object.fromEntries(LIST_IDS.map((id, i) => [id, waits(() => Response.json(FORMAT[id]([[TOP + i, hashOf(TOP + i)]])))]));
  nine.observers = Object.fromEntries(OBSERVER_IDS.map((id) => [id, waits(() => Response.json(observed([{ id: hashOf(TOP + 5), height: TOP + 5, ...mine }])))]));
  nine.node = waits(nine.node);
  const all = await hurried(() => run(nine));
  c.eq([all.json.named, all.json.failed], [6, []], 'one node, five lists and three observers side by side: none waits for another');

  const silent = world(['none', 'none']);
  await run(silent);
  silent.put(KATTR, { v: 1, rows: [ATTR.none(TOP), ATTR.none(TOP + 1), ATTR.none(TOP + 2)] });
  silent.lists = { skypool: [[TOP + 1, hashOf(TOP + 1)], [TOP + 2, hashOf(TOP + 2)]] };
  let cut = null;
  silent.node = (m, p, { signal }) => new Promise(() => (cut = signal));
  const s = await hurried(() => run(silent, 5));
  c.eq([s.status, s.json.hashes, rowsOf(silent)], [200, 0, [row(TOP, null, null), row(TOP + 1, 'skypool', 'list', 5)]], 'no node: blocks with a known hash are still named, the new one waits');
  c.t(cut?.aborted, 'and the question to the node is cancelled');
});

await runCase('C13 without the cron\'s secret a request is refused before any read', async (c) => {
  const cases = {
    'no header': { headers: {} },
    'no headers at all': { headers: undefined },
    'another secret': { headers: { authorization: 'Bearer nope' } },
    'the secret without its scheme': { headers: { authorization: SECRET } },
    'no secret set': { env: { CRON_SECRET: undefined }, headers: { authorization: 'Bearer undefined' } },
    'an empty secret set': { env: { CRON_SECRET: '' }, headers: { authorization: 'Bearer ' } },
  };
  for (const [name, opts] of Object.entries(cases)) {
    const r = await under(world(['none']), { ...JOB_ENV, ...opts.env }, (res) => job({ headers: opts.headers }, res));
    c.eq([r.status, r.json.ok, r.gets, r.sets, r.asked], [401, false, [], [], []], `${name}: 401, and not one call`);
  }
  const r = await under(world([]), JOB_ENV, (res) => job({ headers: { authorization: `Bearer ${SECRET}` } }, res));
  c.eq([r.status, r.gets], [200, [KATTR, KCLAIMS]], 'control: with it the store is read');
});

await runCase('C14 the job\'s own node caller and clock do the same work', async (c) => {
  const mine = coinbase('mine');
  const w = world(['shape', 'none'], { coinbases: { [TOP]: mine }, observers: { p2poolNano: [{ id: hashOf(TOP), height: TOP, ...mine }] }, lists: { c3pool: [[TOP + 1, hashOf(TOP + 1)]] } });
  const r = await under(w, JOB_ENV, (res) => job({ headers: { authorization: `Bearer ${SECRET}` } }, res));
  c.eq([r.status, r.json.named, rowsOf(w).map((x) => x.slice(2, 4))], [200, 2, [['p2pool', 'sidechain'], ['c3pool', 'list']]], 'both blocks named');
  c.eq(r.node, [['get_block_headers_range', { start_height: TOP, end_height: TOP + 1 }], ['get_block', { height: TOP }]], 'with two questions to a node');
  c.t(Math.abs(rowsOf(w)[0][4] - Date.now() / 1000) < 60, 'and `at` is the time of day');
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · the feed');

const RULE = [
  "list: the block is on the block list that the pool itself publishes. That is the pool's own word, not a proof.",
  "sidechain: proven. P2Pool's observers publish the private key of the block's coinbase transaction and the root of the side chain, and both fit this block. That key cannot be worked out from the block: it comes from whoever built it.",
  "disputed: two lists claim the block, or a list claims one that a view key proves for another pool or that has P2Pool's form and no proof. No pool is named.",
  'null: no list holds the block. A name can come minutes or hours after the block, and some miners publish nothing.',
  'The order of evidence is view key, side chain, list, shape. A weaker one never replaces a stronger one, so a block proven by view key stays proven, in the attribution rows and in this summary, when its row here says disputed.',
  'Blocks are matched by hash. hash16 is the first 16 characters of the block hash, and at is when this site first knew, in unix seconds. A claim stays when the block drops off the list. When the chain puts another block in its place, the row starts over, unless more than ten blocks are replaced at once.',
  "sources shows each list and observer as of updatedAt: the last good answer that was written down, how many blocks were in it, and whether it answered when it was last asked. Lists are asked every five minutes, observers only while a block of P2Pool's form is not proven. A run that finds nothing new writes nothing. With a new block every two minutes or so, an updatedAt older than half an hour almost always means that something has stopped.",
];
const claimsOf = (status, updatedAt, rows, states, summary) => ({
  status,
  updatedAt,
  rule: RULE,
  fields: ['height', 'hash16', 'pool', 'how', 'at'],
  rows,
  pools: [...LIST_IDS.map((id) => ({ id, name: LISTS[id].name, site: LISTS[id].site })), { id: 'p2pool', name: 'P2Pool', site: 'p2pool.io' }],
  sources: [...LIST_IDS, ...OBSERVER_IDS].map((id) => {
    const { name, address } = LISTS[id] ?? OBSERVERS[id];
    const [lastOk = null, listed = null, ok = null] = states[id] ?? [];
    return { id, kind: id in LISTS ? 'list' : 'observer', name, address, lastOk, listed, ok };
  }),
  summary: { blocks: 0, viewkey: 0, sidechain: 0, list: 0, shape: 0, disputed: 0, unnamed: 0, ...summary },
});
const NO_CLAIMS = claimsOf('unavailable', null, [], {}, {});
const REGISTRY = attrRegistry(POOL_KEYS, POOL_KEYS_VERSION);

await runCase('C15 what the feed answers today stays byte for byte, and `claims` comes after it', async (c) => {
  const LIVE = 's-maxage=60, stale-while-revalidate=300';
  const w = world(['none', 'viewkey', 'shape'], { lists: { kryptex: [[TOP, hashOf(TOP)]] } });
  const today = JSON.stringify(attrEnvelope(w.get(KATTR), REGISTRY)).slice(0, -1);
  const degraded = JSON.stringify(attrDegraded(REGISTRY)).slice(0, -1);
  const check = (name, r, old, claims, cache) => {
    c.t(r.body.startsWith(`${old},"claims":{`), `${name}: today's bytes first, then the new key`);
    c.eq(r.json.claims, claims, `${name}: claims`);
    c.eq([r.status, r.headers['cache-control']], [200, cache], `${name}: 200, cached as "${cache}"`);
  };
  const bare = await feed(w);
  check('no claims yet', bare, today, NO_CLAIMS, LIVE);
  c.eq([bare.gets, bare.sets, bare.asked, bare.node], [[KATTR, KCLAIMS], [], [], []], 'two store reads and nothing else');

  await run(w);
  const claims = claimsOf('live', iso(0), rowsOf(w), Object.fromEntries([...LIST_IDS, ...OBSERVER_IDS].map((id) => [id, [at(0), 1, true]])), { blocks: 3, viewkey: 1, list: 1, shape: 1 });
  check('with claims', await feed(w), today, claims, LIVE);

  for (const junk of [{ v: 2, rows: [], sources: {} }, { v: 1, rows: [] }, 'x']) {
    const j = world(['none', 'viewkey', 'shape']);
    j.put(KCLAIMS, junk);
    check(`claims hold ${JSON.stringify(junk)}`, await feed(j), today, NO_CLAIMS, 's-maxage=30');
  }
  w.broken = [`get ${KCLAIMS}`];
  check('claims unreadable', await feed(w), today, NO_CLAIMS, 's-maxage=30');
  w.broken = [`get ${KATTR}`];
  check('attribution unreadable', await feed(w), degraded, NO_CLAIMS, 's-maxage=30');
  w.broken = [];
  check('no store', await feed(w, { env: { KV_REST_API_URL: undefined } }), degraded, NO_CLAIMS, 's-maxage=30');
  let armed = true;
  const spoil = (res) => ({
    ...res,
    set statusCode(v) { res.statusCode = v; },
    setHeader(k, v) {
      if (armed && k === 'Cache-Control') {
        armed = false;
        throw new Error('boom');
      }
      return res.setHeader(k, v);
    },
  });
  check('an error inside the handler', await feed(w, { spoil }), degraded, NO_CLAIMS, 's-maxage=30');
});

await runCase('C16 the feed shows the claims of its own blocks, and its six numbers add up to them', async (c) => {
  const mine = coinbase('mine');
  const kinds = ['none', 'none', 'none', 'viewkey', 'viewkey', 'shape', 'shape', 'shape', 'none'];
  const w = world(kinds, { coinbases: { [TOP + 5]: mine } });
  const hold = (...is) => is.map((i) => [TOP + i, hashOf(TOP + i)]);
  w.lists = { kryptex: hold(0, 1, 3, 6), nanopool: hold(1), herominers: hold(2) };
  w.observers = { p2poolMain: [{ id: hashOf(TOP + 5), height: TOP + 5, ...mine }] };
  await run(w);
  const { claims, rows, summary } = (await feed(w)).json;
  c.eq(claims.rows, [
    row(TOP, 'kryptex', 'list', 0), row(TOP + 1, null, 'disputed', 0), row(TOP + 2, 'herominers', 'list', 0),
    row(TOP + 3, null, 'disputed', 0), row(TOP + 4, null, null), row(TOP + 5, 'p2pool', 'sidechain', 0),
    row(TOP + 6, null, 'disputed', 0), row(TOP + 7, null, null), row(TOP + 8, null, null),
  ], 'one row for each block');
  c.eq(claims.summary, { blocks: 9, viewkey: 2, sidechain: 1, list: 2, shape: 1, disputed: 2, unnamed: 1 }, 'each block once, under its strongest evidence');
  const { blocks, ...counts } = claims.summary;
  c.eq([Object.values(counts).reduce((a, b) => a + b), blocks], [rows.length, rows.length], 'the six add up to the blocks');
  c.eq([rows[3].slice(1, 3), summary.byPool.hashvault], [['hashvault', 'viewkey'], { viewkey: 2, shape: 0 }], 'the block a list claims stays proven for its pool, there and in that count');

  /* the recorder has moved on: a claim whose block is gone is not shown, and a block without one is counted */
  w.put(KATTR, { v: 1, rows: [ATTR.none(TOP + 2), ATTR.shape(TOP + 5), ATTR.none(TOP + 50), [1, 2, 3]] });
  const moved = (await feed(w)).json.claims;
  c.eq([moved.rows.map((r) => r[0] - TOP), moved.summary], [[2, 5], { blocks: 3, viewkey: 0, sidechain: 1, list: 1, shape: 0, disputed: 0, unnamed: 1 }], 'only the blocks of this answer');
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · what a hostile source can do');

await runCase('C17 a list that claims every block takes no proof away, and no text of a source is kept', async (c) => {
  const mine = coinbase('mine');
  const next = coinbase('next');
  const MARK = 'PWNED-9f3a';
  const kinds = ['viewkey', 'shape', 'shape', 'none', 'none'];
  const w = world(kinds, { coinbases: { [TOP + 1]: mine, [TOP + 2]: next } });
  const says = (i, k) => ({ id: hashOf(TOP + i), height: TOP + i, ...k });
  w.observers = { p2poolMain: [says(1, mine)] };
  w.lists = { nanopool: [[TOP + 3, hashOf(TOP + 3)]] };
  await run(w);

  const entry = (i) => ({ height: TOP + i, hash: hashOf(TOP + i), pool: MARK, [MARK]: MARK });
  w.lists.kryptex = () => Response.json({
    last_blocks_found: [...range(0, 4).map(entry), { height: MARK, hash: hashOf(TOP) }, { height: TOP, hash: MARK }, MARK, [MARK], null],
    error: MARK,
    ['__proto__']: { evil: MARK },
  });
  w.observers = { p2poolMain: () => Response.json([{ main_block: { ...says(1, mine), id: MARK } }, { main_block: null }, null, MARK]) };
  const r = await run(w, 5);
  c.eq(rowsOf(w), [row(TOP, null, 'disputed', 5), row(TOP + 1, 'p2pool', 'sidechain', 0), row(TOP + 2, null, 'disputed', 5), row(TOP + 3, null, 'disputed', 5), row(TOP + 4, 'kryptex', 'list', 5)],
    'a proof in the store stays; blocks that somebody else has a claim to are disputed; only the unclaimed one gets the name, as a claim');
  const f = await feed(w);
  c.eq(f.json.claims.summary, { blocks: 5, viewkey: 1, sidechain: 1, list: 1, shape: 0, disputed: 2, unnamed: 0 }, 'both proofs still count');
  c.eq([w.raw(KCLAIMS), r.body, f.body].filter((s) => s.includes(MARK)), [], 'nothing it wrote beside heights and hashes is stored, answered or shown');

  w.observers = { p2poolMain: [says(2, next)] };
  await run(w, 10);
  c.eq(rowsOf(w)[2], row(TOP + 2, 'p2pool', 'sidechain', 10), 'a proof that comes later ends a dispute');
});

await runCase('C18 an observer that lies proves nothing, costs ten questions a run at most, and keeps nobody else\'s proof out', async (c) => {
  const w = world(Array(25).fill('shape'), { coinbases: Object.fromEntries(range(0, 24).map((i) => [TOP + i, coinbase(`hidden ${i}`)])) });
  const lie = coinbase('lie');
  w.observers = { p2poolMain: range(0, 24).map((i) => ({ id: hashOf(TOP + i), height: TOP + i, key: lie.key, root: coinbase(`hidden ${i}`).root })) };
  for (const minute of [0, 5]) {
    const r = await run(w, minute);
    c.eq([r.node.filter(([m]) => m === 'get_block').length, rowsOf(w).filter((x) => x[3] !== null).length], [10, 0], `run at minute ${minute}: ten questions, no proof`);
  }

  /* Two that would hold back the newest of 25 blocks, which another observer lists rightly. One lists every
     older block. The other knows the code and the clock, and lists just as many as would keep the newest
     from its turn, if turns were counted among the blocks that are listed. */
  const mine = coinbase('mine');
  const older = {
    'every older block': () => 24,
    'as many as suit the clock': (second) => {
      const turn = 10 * Math.floor(second / 300);
      return range(10, 24).find((k) => (k * (turn + 1)) % (k + 1) >= 10);
    },
  };
  for (const [what, count] of Object.entries(older)) {
    for (const start of range(0, 24)) {
      const held = world(Array(25).fill('shape'), { coinbases: { [TOP + 24]: mine } });
      for (const n of range(start, start + 2)) {
        held.observers = {
          p2poolMain: range(0, count(at(5 * n)) - 1).map((i) => ({ id: hashOf(TOP + i), height: TOP + i, ...lie })),
          p2poolMini: [{ id: hashOf(TOP + 24), height: TOP + 24, ...mine }],
        };
        await run(held, 5 * n);
      }
      c.eq(rowsOf(held)[24].slice(2, 4), ['p2pool', 'sidechain'], `one lists ${what}, from minute ${5 * start}: the other's block is proven within three runs`);
    }
  }
});

/* ═════════════════════════════════════════════════════════════════════════ */
R.group('C · cost, schedule and secrets');

await runCase('C19 every five minutes, beside no other job but the recorder, 30 s at most, inside 30,000 commands and 0.5 GB a month', async (c) => {
  const { crons, functions } = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
  const minutes = (schedule) => {
    const [m, ...rest] = schedule.split(' ');
    if (rest.join(' ') !== '* * * *') return null;
    const step = /^\*(?:\/(\d+))?$/.exec(m);
    return step ? range(0, 59).filter((x) => x % Number(step[1] ?? 1) === 0) : m.split(',').map(Number);
  };
  const jobs = Object.fromEntries(crons.map((x) => [x.path.replace('/api/cron/', ''), minutes(x.schedule)]));
  c.eq(jobs.poolclaims, range(0, 11).map((i) => 3 + 5 * i), 'at 3, 8, 13 and so on, every hour');
  c.eq(['releases', 'x', 'codebase'].flatMap((j) => jobs[j].filter((m) => jobs.poolclaims.includes(m))), [], 'on no minute of another job');
  c.eq([jobs.record.length, Object.keys(jobs).length], [60, 6], 'control: the recorder takes every minute, and there is no seventh job');
  c.eq(functions['api/cron/poolclaims.js'], { maxDuration: 30 }, '30 s at most');

  /* the largest state there can be: 240 blocks, each with the longest row */
  const keys = coinbase('mine');
  const w = world(Array(240).fill('shape'), { coinbases: Object.fromEntries(range(0, 239).map((i) => [TOP + i, keys])) });
  w.put(KCLAIMS, { v: 1, updatedAt: iso(0), rows: range(0, 239).map((i) => row(TOP + i, 'p2pool', 'sidechain', 0)), sources: {} });
  w.lists = Object.fromEntries(LIST_IDS.map((id) => [id, range(0, 99).map((i) => [i, hashOf(i)])]));
  const r = await run(w, 5);
  const [attr, claims] = [KATTR, KCLAIMS].map((k) => w.raw(k).length);
  const runs = jobs.poolclaims.length * 24 * 31;
  const commands = runs * (r.gets.length + r.sets.length);
  const bytes = runs * (attr + 2 * claims);
  c.eq([r.gets.length, r.sets.length], [2, 1], 'two reads and one write');
  c.t(commands < 30_000, `${commands} commands a month`);
  c.t(claims > 14_000 && bytes < 0.5e9, `${bytes} bytes a month (attribution ${attr}, claims ${claims})`);
  R.info(`at most ${commands} store commands and ${(bytes / 1e9).toFixed(3)} GB in 31 days; the blob is ${claims} bytes at its longest`);
});

await runCase('C20 no private key is in anything the job or the feed wrote, and each source is asked as ruled', async (c) => {
  /* answers that break off beside a key: the text of the parser's error quotes ten characters of it */
  const mine = range(0, 99).map((i) => coinbase(`quoted ${i}`)).find((k) => /^[a-e]/.test(k.key));
  const text = JSON.stringify(observed([{ id: hashOf(TOP), height: TOP, ...mine }]));
  const w = world(['shape'], { coinbases: { [TOP]: mine } });
  w.observers = { p2poolMain: () => new Response(text.replace(`"${mine.key}"`, mine.key)), p2poolMini: () => new Response(text.slice(0, text.indexOf(mine.key) + 40)) };
  c.eq((await run(w)).json.failed, ['p2poolMain', 'p2poolMini'], 'two observers send a broken answer with a key in it');
  w.observers = { p2poolMain: () => new Response(text) };
  const lost = await run(w, NaN); // no such time: an error nobody foresaw, with the key in hand
  c.eq([lost.status, lost.json, lost.sets], [500, { ok: false, error: 'poolclaims failed' }, []], 'an error nobody foresaw is a fixed sentence');

  const said = (r) => r.body + JSON.stringify(r.headers);
  const wrote = [...BLOBS, ...LOGS, ...ANSWERS.map(said), ...FEEDS.map(said)];
  const forms = (key) => [key, Buffer.from(key, 'hex').reverse().toString('hex')];
  const pieces = new Set([...KEYS].flatMap(forms).flatMap((k) => range(0, 64 - 10).map((i) => k.slice(i, i + 10))));
  const found = (hay) => {
    const s = hay.toLowerCase();
    for (let i = 0; i + 10 <= s.length; i++) if (pieces.has(s.slice(i, i + 10))) return true;
    return false;
  };
  c.eq(wrote.filter(found).length, 0, `not one of ${KEYS.size} keys, in hex, turned round or in part, in ${wrote.length} store bodies, printed lines and answers`);
  c.eq([found(`[poolclaims] key=${mine.key.slice(20, 30).toUpperCase()}`), found(JSON.stringify({ rows: [forms(mine.key)[1]] }))], [true, true], 'control: ten characters of one, or one turned round, would be found');
  c.t([BLOBS, LOGS, ANSWERS, FEEDS].every((x) => x.length > 100), 'control: store bodies, printed lines, answers and feeds, of more than a hundred runs each');

  /* Whatever else a key could be turned into: what the job stores, answers and prints has a form with no room for it. */
  const N = '\\d{1,10}';
  const ID = `(${[...LIST_IDS, ...OBSERVER_IDS].join('|')})`;
  const ERROR = '(unauthorized|CRON_SECRET is not set on this deployment|store read failed|store shape invalid|store write failed|no source answered|poolclaims failed)';
  const ROW = `\\[${N},"[0-9a-f]{16}",(null|"(p2pool|${ID})"),(null|"(list|sidechain|disputed)"),(null|${N})\\]`;
  const SOURCE = `"${ID}":{"lastOk":(null|${N}),"listed":(null|${N}),"ok":(null|true|false)}`;
  const only = (form, texts, what) => c.eq(texts.filter((t) => !new RegExp(`^${form}$`).test(t)), [], what);
  only(`{"v":1,"updatedAt":"\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d\\.\\d{3}Z","rows":\\[(${ROW},?)*\\],"sources":{(${SOURCE},?)*}}`, BLOBS, 'a store body has heights, hash16s, times, counts and our own words, nothing else');
  only(`{"ok":(true|false)(,"skipped":"no attribution rows")?(,"error":"${ERROR}")?(,"blocks":${N},"named":${N},"hashes":${N},"asked":${N},"failed":\\[("${ID}",?)*\\],"written":(true|false))?}`, ANSWERS.map((r) => r.body), 'an answer has counts, ids of sources and fixed sentences, nothing else');
  c.eq([...new Set(ANSWERS.map((r) => JSON.stringify(r.headers)))], ['{"content-type":"application/json; charset=utf-8"}'], 'and one header');
  only(`\\[poolclaims\\] blocks=${N} named=${N} hashes=${N} asked=${N} failed=(none|(${ID},?)+) written=(true|false) ms=${N}`, LOGS, 'a printed line has numbers and ids of sources, nothing else');

  c.eq([...new Set(ASKED.map((a) => JSON.stringify({ ...a, id: undefined })))], [JSON.stringify({ headers: { 'User-Agent': 'xmr.irish' }, redirect: 'error', signal: true })], 'every call to a source: a plain GET, our name, no redirect, a time limit');
  c.eq([...new Set(ASKED.map((a) => a.id))].sort(), [...LIST_IDS, ...OBSERVER_IDS].sort(), 'control: all eight were asked');
  c.eq(STRANGERS, [], 'and nobody else');
});

process.exit(R.finish());
