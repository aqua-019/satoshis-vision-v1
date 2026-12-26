#!/usr/bin/env node
/**
 * verify-addresses.mjs — offline gate for the addresses of the public API (XMRIRISH-20261223-38):
 *   api/_query.js   one answer has one address: driven through all seven public functions
 *   api/_held.js    an answer that is still good is given again, by api/coingecko.js and api/xmr.js as well
 *   app/src         every address that a page asks is a plain one
 *   api/xmr.js      one reading of the pool for all who ask (XMRIRISH-20261224-41)
 *
 * Run (exactly as CI does, from app/):  node ../api/_tests/verify-addresses.mjs
 *
 * No network: `fetch` is a stub that plays the nodes, the store, CoinGecko, GitHub and the others on a
 * clock of its own, and writes down who was asked. The addresses, the answers and the times are typed
 * in here, never taken from the code under test.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
import { makeReporter } from '../../app/verify-reporter.mjs';

const require = createRequire(import.meta.url);
const R = makeReporter('verify-addresses');
const show = (x) => JSON.stringify(x)?.slice(0, 400);
/** `got` is `want`. When both are lists of the same length, a failure names the entries that differ. */
const is = (got, want, label) => {
  const differ = Array.isArray(got) && Array.isArray(want) && got.length === want.length ? got.flatMap((one, i) => (isDeepStrictEqual(one, want[i]) ? [] : [[one, want[i]]])) : [[got, want]];
  return R.ok(isDeepStrictEqual(got, want), label, differ.slice(0, 5).map(([one, other]) => `got ${show(one)}, want ${show(other)}`).join('\n     '));
};

/* ── one clock ─────────────────────────────────────────────────────────── */

const SECOND = 1000;
const RealDate = Date;
let clock = RealDate.UTC(2026, 11, 23, 12);
globalThis.Date = class extends RealDate {
  constructor(...args) { super(...(args.length ? args : [clock])); }
  static now() { return clock; }
};

const { REFERENCE_MAINNET } = require('../_nodes.js');
const { HELD_MAX, heldAnswers } = require('../_held.js');
const record = require('../_record-core.js');
const { STORE_KEY: LEDGER_KEY } = require('../_releases-core.js');
const { CODEBASE_KEY } = require('../_codebase-core.js');
const { X_FEED_KEY, avatarStoreKey } = require('../_x-core.js');
const { BLOCKCLAIMS_KEY } = require('../_claims-core.js');
const { UPGRADE_KEY } = require('../_updates-core.js');
const recorder = require('../cron/record.js');
const FUNCTIONS = {
  xmr: require('../xmr.js'),
  feeds: require('../feeds.js'),
  releases: require('../releases.js'),
  coingecko: (await import('../coingecko.js')).default,
  markets: (await import('../markets.js')).default,
  nodes: require('../nodes.js'),
  status: require('../status.js'),
};
const NAMES = Object.keys(FUNCTIONS);

/* ── everybody that is asked ───────────────────────────────────────────── */

const TIP = 3_834_300; // get_info.height: how many blocks there are, so the newest is one below
const H = TIP - 100; // a block well inside the window and well confirmed
const hashOf = (height) => 'b10c' + height.toString(16).padStart(60, '0');
const idOf = (height) => 'ab'.repeat(28) + height.toString(16).padStart(8, '0'); // the one transaction of a block
const PENDING = '7e'.repeat(32);
const inPool = [PENDING];
const SIZE = 1500; // of a transaction, and of a coinbase
const now = () => Math.floor(clock / SECOND);
const varint = (n) => (n < 128 ? n.toString(16).padStart(2, '0') : ((n % 128) + 128).toString(16) + varint(Math.floor(n / 128)));
const txJson = JSON.stringify({
  version: 2,
  vin: [{ key: { amount: 0, key_offsets: [100, 1, 1], k_image: 'cd' } }],
  vout: [{ amount: 0, target: {} }, { amount: 0, target: {} }],
  rct_signatures: { type: 6, txnFee: 30_000_000 },
});
const block = (height) => ({
  blob: [varint(16), varint(16), varint(now()), '11'.repeat(32), '22'.repeat(4), '33'.repeat(SIZE), varint(1), idOf(height)].join(''),
  block_header: {
    height, hash: hashOf(height), prev_hash: hashOf(height - 1), major_version: 16, minor_version: 16, timestamp: now() - (TIP - height) * 120,
    orphan_status: false, num_txes: 1, reward: 600_000_000_000, difficulty: 500_000_000_000, block_weight: 2 * SIZE,
  },
  json: JSON.stringify({ miner_tx: { extra: [1, 2, 3], vout: [{ amount: 5 }] } }),
  tx_hashes: [idOf(height)],
  status: 'OK',
});
const pending = (id) => ({ id_hash: id, blob_size: SIZE, weight: SIZE, fee: 30_000_000, receive_time: now() - 60, relayed: true, double_spend_seen: false, tx_json: txJson });
const NODE = {
  get_info: () => ({ nettype: 'mainnet', synchronized: true, height: TIP, target: 120, difficulty: 500_000_000_000, top_block_hash: hashOf(TIP - 1), tx_pool_size: inPool.length, block_weight_limit: 600_000, block_weight_median: 300_000 }),
  get_fee_estimate: () => ({ fee: 20_000, fees: [20_000, 80_000, 320_000, 4_000_000] }),
  get_miner_data: () => ({ seed_hash: '5e'.repeat(32) }),
  hard_fork_info: () => ({ version: 16 }),
  get_block: ({ height, hash }) => block(hash ? parseInt(hash.slice(4), 16) : height),
  get_block_headers_range: ({ start_height: from, end_height: to }) => ({ headers: Array.from({ length: to - from + 1 }, (_, i) => block(from + i).block_header) }),
  get_alternate_chains: () => ({ chains: [] }),
  '/get_transaction_pool': () => ({ status: 'OK', transactions: inPool.map(pending) }),
  '/get_transaction_pool_stats': () => ({ status: 'OK', pool_stats: { txs_total: inPool.length, bytes_total: SIZE } }),
  '/get_transaction_pool_hashes': () => ({ status: 'OK', tx_hashes: inPool }),
  '/get_transactions': ({ txs_hashes: ids }) => ({
    status: 'OK',
    txs: ids.map((id) => ({ tx_hash: id.toLowerCase(), as_hex: 'ab'.repeat(SIZE), as_json: txJson, in_pool: false, block_height: parseInt(id.slice(56), 16), block_timestamp: now(), double_spend_seen: false })),
  }),
  '/get_outs': ({ outputs }) => ({ status: 'OK', outs: outputs.map(() => ({ height: H - 100, unlocked: true })) }),
};

const updatedAt = new RealDate(clock).toISOString();
const minute = (t) => [t, TIP - 1, 1000, 0, 0, 0, 1, 0, 0, 0, 20_000, 80_000, 320_000, 4_000_000];
const AVATAR = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0x00]);
const fixture = (name) => readFileSync(new URL(`../_fixtures/${name}`, import.meta.url), 'utf8');
/* a real file of facts, with `versions` and `sizes` that are made up */
const FACTS = { ...JSON.parse(fixture('irishupdates-ec2f698.json')), ...JSON.parse(fixture('irishupdates-versions-sizes.json')) };
/* the address of all of them, and of each part that can be asked for alone */
const PARTS = ['', 'fork', 'protocols', 'versions', 'sizes'].map((part) => [`/api/feeds?src=upgrade${part && `&part=${part}`}`, part]);
const STORE = {
  [LEDGER_KEY]: { polledAt: updatedAt, pulls: [], commits: Array.from({ length: 25 }, (_, i) => ({ sha: `${10 + i}`.repeat(20), short: `${10 + i}`.repeat(4), note: `commit ${i}`, date: '2026-12-23', url: `https://github.com/aqua-019/satoshis-vision-v1/commit/${i}` })) },
  [CODEBASE_KEY]: { polledAt: updatedAt, releases: { mainnet: [], stressnet: [] }, milestone: null, merged: [] },
  [X_FEED_KEY]: {
    v: 1, polledAt: updatedAt, accounts: { monero: { name: 'Monero' }, MoneroResearchL: { name: 'MRL' } },
    posts: Array.from({ length: 40 }, (_, i) => ({ id: String(2000 - i), username: i % 2 ? 'monero' : 'MoneroResearchL', created_at: updatedAt, text: `post ${i}`, entities: null, url: `https://x.com/monero/status/${2000 - i}` })),
  },
  [avatarStoreKey('monero')]: { mime: 'image/png', b64: AVATAR.toString('base64') },
  [avatarStoreKey('moneroresearchl')]: { mime: 'image/webp', b64: AVATAR.toString('base64') },
  [record.POOL_1M_KEY]: { v: 1, updatedAt, samples: [minute(now() - 120), minute(now() - 60)], meta: { last10m: now(), lastChain: now(), lastBlock: TIP - 1, lastFees: TIP - 1 } },
  [record.POOL_10M_KEY]: { v: 1, updatedAt, samples: [minute(now() - 600)] },
  [record.CHAIN_KEY]: { v: 1, updatedAt, target: 120, hourly: [], daily: [], seed: { step: 15_000, next: TIP, points: [] } },
  [record.BLOCKS_KEY]: { v: 1, updatedAt, rows: [[TIP - 1, now(), now(), 30_000, 12, 6e11, 5e11, null, null, null, null, null, null, null]], day: null },
  [record.BLOCKDAYS_KEY]: { v: 1, updatedAt, rows: [] },
  [record.BLOCKFEES_KEY]: { v: 1, updatedAt, rows: [] },
  [record.BLOCKATTR_KEY]: { v: 1, updatedAt, rows: [[TIP - 1, null, null, null, 1, '1.2', 8, 0, 1]] },
  [BLOCKCLAIMS_KEY]: { v: 1, updatedAt, rows: [], sources: {} },
  [UPGRADE_KEY]: { v: 1, file: { facts: FACTS, readAt: updatedAt, refusedSince: null, problems: 0 } },
};

const REPO = 'https://github.com/aqua-019/satoshis-vision-v1';
const prices = () => Array.from({ length: 90 }, (_, i) => [clock - (90 - i) * 86_400 * SECOND, 300 + i]);
const KV = 'https://kv.example';
const OTHERS = {
  'https://api.github.com/': (path) => {
    if (path.includes('/pulls?')) return Array.from({ length: 25 }, (_, i) => ({ number: 267 - i, title: `pull ${i}`, merged_at: updatedAt, html_url: `${REPO}/pull/${267 - i}` }));
    if (path.includes('/commits?')) return [{ sha: 'd'.repeat(40), html_url: `${REPO}/commit/d`, parents: [{}], commit: { message: 'a commit', author: { date: updatedAt } } }];
    if (path.includes('/issues?')) return Array.from({ length: Number(/per_page=(\d+)/.exec(path)[1]) }, (_, i) => ({ number: 200 - i, title: `issue ${i}`, updated_at: updatedAt, html_url: 'https://github.com/monero-project/research-lab/issues/200', comments: 0 }));
    return { stargazers_count: 1, pushed_at: updatedAt, open_issues_count: 1 };
  },
  'https://api.coingecko.com/api/v3/': (path) => {
    if (path.startsWith('simple/price')) return { monero: { usd: 412.5, usd_24h_change: 1 }, bitcoin: { usd: 98_000, usd_24h_change: 1 } };
    if (path.includes('/ohlc')) return prices().map(([t, p]) => [t, p, p, p, p]);
    if (path.includes('/market_chart')) return { prices: prices(), market_caps: prices(), total_volumes: prices() };
    if (path.includes('/tickers')) return { name: 'Monero', tickers: [] };
    if (path.startsWith('coins/markets')) return fixture(path.includes('privacy-coins') ? 'cg-markets-privacy.json' : 'cg-markets-majors.json');
    return { market_data: { ath: { usd: 1 }, ath_date: { usd: updatedAt }, atl: { usd: 1 }, atl_date: { usd: updatedAt } } };
  },
  'https://www.getmonero.org/': () => `<feed>${Array.from({ length: 25 }, (_, i) => `<entry><title>post ${i}</title><link href="https://www.getmonero.org/${i}.html"/><updated>${updatedAt}</updated></entry>`).join('')}</feed>`,
  'https://monero.fail/': () => fixture('monerofail-health.json'),
};
const NICK = { 'api.github.com': 'github', 'api.coingecko.com': 'coingecko', 'www.getmonero.org': 'getmonero', 'monero.fail': 'census', 'kv.example': 'store' };

const calls = []; // [who, the verb, what], in the order they were asked
const failing = new Set(); // who answers HTTP 500
Object.assign(process.env, { KV_REST_API_URL: KV, KV_REST_API_TOKEN: 'made-up', KV_REST_API_READ_ONLY_TOKEN: 'made-up', CRON_SECRET: 'made-up' });
globalThis.fetch = async (input, { method = 'GET', body } = {}) => {
  const url = String(input);
  const { host, pathname } = new URL(url);
  const who = NICK[host] ?? 'node';
  const answer = (data) => new Response(typeof data === 'string' ? data : JSON.stringify(data));
  if (who === 'store') {
    const [, verb, key] = pathname.split('/').map(decodeURIComponent);
    calls.push([who, verb, key]);
    if (failing.has(who)) return new Response('', { status: 500 });
    if (verb === 'set') STORE[key] = JSON.parse(body);
    return answer({ result: verb === 'set' ? 'OK' : STORE[key] ? JSON.stringify(STORE[key]) : null });
  }
  calls.push([who, method, url]);
  if (failing.has(who)) return new Response('', { status: 500 });
  if (who !== 'node') { const at = Object.keys(OTHERS).find((base) => url.startsWith(base)); return answer(OTHERS[at](url.slice(at.length))); }
  if (!REFERENCE_MAINNET.some((node) => url.startsWith(node))) throw new Error(`${url} is not stubbed`);
  const asked = JSON.parse(body);
  return answer(pathname === '/json_rpc' ? { jsonrpc: '2.0', id: '0', result: { status: 'OK', ...NODE[asked.method](asked.params) } } : NODE[pathname](asked));
};
for (const say of ['warn', 'error']) console[say] = () => {};

/* ── a request, and its answer ─────────────────────────────────────────── */

/** `address` as the platform hands it to a function, read on a preview on 23 Dec 2026: the path stays as
 *  it was typed; the rewrite puts what stands behind /api/xmr/ into `_p`, over a `_p` of the caller's, and
 *  the platform adds it once more as `path`, over the caller's and in that one's place. */
function urlOf(address) {
  const [path, ...search] = address.split('?');
  const pairs = [...new URLSearchParams(search.join('?'))];
  if (!path.startsWith('/api/xmr/')) return address;
  const rest = decodeURIComponent(path.slice('/api/xmr/'.length));
  const all = pairs.filter(([name]) => name !== '_p').map(([name, text]) => [name, name === 'path' ? rest : text]);
  all.push(['_p', rest], ...(all.some(([name]) => name === 'path') ? [] : [['path', rest]]));
  return `${path}?${all.map((pair) => pair.map(encodeURIComponent).join('=')).join('&')}`;
}

const nameOf = (address) => /^\/api\/([a-z]+)/.exec(decodeURIComponent(address).toLowerCase())?.[1];

/** Asks for `address`: the answer, and who was asked for it. `how` can change the request: its `url`, the
 *  function that gets it (`of`), its method and its headers. */
async function ask(address, how = {}) {
  const { of = nameOf(address), url, method = 'GET', headers = {} } = { url: urlOf(address), ...how };
  const query = {};
  for (const [name, text] of new URLSearchParams(url?.split('?').slice(1).join('?'))) query[name] = name in query ? [query[name], text].flat() : text;
  const got = { status: 200, headers: {}, body: null };
  const res = {
    get statusCode() { return got.status; },
    set statusCode(status) { got.status = status; },
    setHeader(name, value) { got.headers[name.toLowerCase()] = value; },
    status(status) { got.status = status; return res; },
    json(data) { got.body = Buffer.from(JSON.stringify(data)); },
    end(data) { got.body = Buffer.from(data ?? ''); },
  };
  const before = calls.length;
  if (FUNCTIONS[of]) await FUNCTIONS[of]({ method, url, query, headers: { host: 'xmr.irish', ...headers } }, res);
  else res.status(404).end('no such function');
  return { ...got, cache: got.headers['cache-control'], asked: calls.slice(before).map(([who]) => who) };
}
const later = (seconds) => { clock += seconds * SECOND; };
const muchLater = () => later(2 * 86_400); // no answer that anybody still has is good any more
const oneByOne = async (requests) => { const answers = []; for (const request of requests) answers.push(await ask(...[request].flat())); return answers; };

/* ── A: one answer has one address ─────────────────────────────────────── */

const DAILY = 's-maxage=86400, stale-while-revalidate=86400';
const POOL = 's-maxage=3, stale-while-revalidate=10';
const HISTORY = 's-maxage=300, stale-while-revalidate=600';
const LOOKUP = 'no-store';
const SPOT = '/api/coingecko?path=simple/price&ids=monero,bitcoin&vs_currencies=usd&include_24hr_change=true';
const CHART = '/api/coingecko?path=coins/monero/market_chart&vs_currency=usd&days=90';
const CG_HISTORY = 'public, s-maxage=3600, stale-while-revalidate=86400, max-age=120';

/* The plain addresses: the Cache-Control of the first answer, and how often who is asked for it, as they
   were before one answer had one address. */
const PLAIN = {
  feeds: [
    ['/api/feeds', DAILY, '1 getmonero'],
    ['/api/feeds?n=1', DAILY, '1 getmonero'],
    ['/api/feeds?src=getmonero&n=20', DAILY, '1 getmonero'],
    ['/api/feeds?src=mrl', DAILY, '1 github'],
    ['/api/feeds?src=mrl&n=6', DAILY, '1 github'],
    ['/api/feeds?src=mrl&n=20', DAILY, '1 github'],
    ['/api/feeds?src=commits', 's-maxage=300', '1 store'],
    ['/api/feeds?src=commits&n=20', 's-maxage=300', '1 store'],
    ['/api/feeds?src=pulls&n=12', DAILY, '1 github'],
    ['/api/feeds?src=pulls&n=20', DAILY, '1 github'],
    ['/api/feeds?src=ghrepo&repo=monero-project/monero', DAILY, '2 github'],
    ['/api/feeds?src=ghrepo&repo=UkoeHB%2FSeraphis', DAILY, '2 github'],
    ['/api/feeds?src=x', 's-maxage=60, stale-while-revalidate=600', '1 store'],
    ['/api/feeds?src=x&n=30', 's-maxage=60, stale-while-revalidate=600', '1 store'],
    ['/api/feeds?src=x&handle=moneroresearchl&n=1', 's-maxage=60, stale-while-revalidate=600', '1 store'],
    ['/api/feeds?src=xavatar&handle=monero', 's-maxage=86400, stale-while-revalidate=604800', '1 store'],
    ['/api/feeds?src=codebase', 's-maxage=300, stale-while-revalidate=3600', '1 store'],
    ...PARTS.map(([address]) => [address, 's-maxage=900, stale-while-revalidate=3600', '1 store']),
    ['/api/feeds?src=poolrecord', 's-maxage=60, stale-while-revalidate=120', '1 store'],
    ['/api/feeds?src=poolrecord&res=1m', 's-maxage=60, stale-while-revalidate=120', '1 store'],
    ['/api/feeds?src=poolrecord&res=10m', 's-maxage=300, stale-while-revalidate=1200', '1 store'],
    ['/api/feeds?src=chainrecord', 's-maxage=600, stale-while-revalidate=3600', '1 store'],
    ['/api/feeds?src=blockrecord', 's-maxage=60, stale-while-revalidate=300', '2 store'],
    ['/api/feeds?src=blockfees', 's-maxage=60, stale-while-revalidate=300', '1 store'],
    ['/api/feeds?src=blockattr', 's-maxage=60, stale-while-revalidate=300', '2 store'],
  ],
  releases: [
    ['/api/releases', 's-maxage=300', '1 store'],
    ['/api/releases?src=ledger', 's-maxage=300', '1 store'],
  ],
  coingecko: [
    [SPOT, 'public, s-maxage=300, stale-while-revalidate=600, max-age=60', '1 coingecko'],
    ['/api/coingecko?path=coins%2Fmonero%2Fohlc&vs_currency=usd&days=30', CG_HISTORY, '1 coingecko'],
    [CHART, CG_HISTORY, '1 coingecko'],
    ['/api/coingecko?path=coins/monero/market_chart&vs_currency=btc&days=365', CG_HISTORY, '1 coingecko'],
    ['/api/coingecko?path=coins/monero/tickers', 'public, s-maxage=900, stale-while-revalidate=1800, max-age=120', '1 coingecko'],
  ],
  markets: [
    ['/api/markets', 'public, s-maxage=1800, stale-while-revalidate=86400', '4 coingecko'],
    ['/api/markets?days=7', 'public, s-maxage=900, stale-while-revalidate=86400', '4 coingecko'],
    ['/api/markets?days=30', 'public, s-maxage=1800, stale-while-revalidate=86400', '4 coingecko'],
    ['/api/markets?days=365', 'public, s-maxage=3600, stale-while-revalidate=86400', '4 coingecko'],
  ],
  nodes: [['/api/nodes', 'public, s-maxage=300, stale-while-revalidate=900', '1 census']],
  status: [['/api/status', 'no-store', '']],
  xmr: [
    ['/api/xmr', POOL, '4 node'],
    ['/api/xmr/mempool', POOL, '4 node'],
    ['/api/xmr/mempool/recent', POOL, '4 node'],
    ['/api/xmr/mempool/projected', POOL, '4 node'],
    ['/api/xmr/mempool/fees', POOL, '1 node'],
    ['/api/xmr/mempool/queue', POOL, '4 node'],
    [`/api/xmr/mempool/seat/${PENDING}`, POOL, '4 node'],
    ['/api/xmr/fees', POOL, '1 node'],
    ['/api/xmr/tip', 's-maxage=10, stale-while-revalidate=30', '2 node'],
    ['/api/xmr/blocks/tip', 's-maxage=10, stale-while-revalidate=30', '2 node'],
    ['/api/xmr/network', 's-maxage=15, stale-while-revalidate=30', '5 node'],
    ['/api/xmr/blocks', 's-maxage=15, stale-while-revalidate=30', '3 node'],
    ['/api/xmr/blocks?limit=1', 's-maxage=15, stale-while-revalidate=30', '3 node'],
    ['/api/xmr/blocks?limit=100', 's-maxage=15, stale-while-revalidate=30', '3 node'],
    ['/api/xmr/block_intervals', 's-maxage=60, stale-while-revalidate=120', '3 node'],
    ['/api/xmr/emission', HISTORY, '2 node'],
    ['/api/xmr/stale', LOOKUP, '1 node'],
    ['/api/xmr/health', LOOKUP, '2 node'],
    ...['hashrate', 'difficulty'].flatMap((what) => ['', '?range=1h', '?range=6h', '?range=12h', '?range=1d'].map((range) => [`/api/xmr/network/${what}${range}`, HISTORY, '3 node'])),
    [`/api/xmr/block/${H}`, LOOKUP, '1 node'],
    [`/api/xmr/block/${hashOf(H)}`, LOOKUP, '1 node'],
    [`/api/xmr/block/${hashOf(H).toUpperCase()}`, LOOKUP, '1 node'],
    [`/api/xmr/block/${H}/txs`, LOOKUP, '1 node'],
    [`/api/xmr/block/${H}/txs?page=0&limit=25`, LOOKUP, '1 node'],
    [`/api/xmr/block/${hashOf(H).toUpperCase()}/txs?limit=100`, LOOKUP, '1 node'],
    [`/api/xmr/block/${H}/weights`, 's-maxage=86400', '4 node'],
    [`/api/xmr/block/${hashOf(H)}/weights`, 's-maxage=86400', '4 node'],
    [`/api/xmr/tx/${idOf(H)}`, 's-maxage=5, stale-while-revalidate=15', '1 node'],
    [`/api/xmr/tx/${idOf(H).toUpperCase()}`, 's-maxage=5, stale-while-revalidate=15', '1 node'],
    [`/api/xmr/decoys/${idOf(H).toUpperCase()}`, 's-maxage=60, stale-while-revalidate=300', '4 node'],
  ],
};

R.group('A · one answer has one address');
for (const [name, plain] of Object.entries(PLAIN)) {
  const got = [];
  for (const [address] of plain) {
    muchLater();
    const { status, cache, asked } = await ask(address);
    got.push([address, status, cache, [...new Set(asked)].sort().map((who) => `${asked.filter((one) => one === who).length} ${who}`).join(' + ')]);
  }
  is(got, plain.map(([address, cache, who]) => [address, 200, cache, who]), `${name}: each plain address answers, with its Cache-Control, and asks whom it should, as often as it should`);
}

/* What stands for a parameter that is left out: the first text, and not the second. */
const LEFT_OUT = [
  ['/api/feeds', '?src=getmonero&n=5', '?src=getmonero&n=6'], ['/api/feeds?src=mrl', '&n=5', '&n=6'], ['/api/feeds?src=commits', '&n=12', '&n=13'], ['/api/feeds?src=pulls', '&n=12', '&n=13'],
  ['/api/feeds?src=x', '&n=10', '&n=11'], ['/api/feeds?src=x&handle=monero', '&n=10', '&n=11'], ['/api/feeds?src=poolrecord', '&res=1m', '&res=10m'], ['/api/markets', '?days=30', '?days=90'],
  ['/api/xmr/blocks', '?limit=22', '?limit=23'], [`/api/xmr/block/${H}/txs`, '?page=0&limit=25', '?page=1&limit=25'], [`/api/xmr/block/${H}/txs?page=0`, '&limit=25', '&limit=26'],
  ...['hashrate', 'difficulty'].map((what) => [`/api/xmr/network/${what}`, '?range=1d', '?range=12h']),
];
/** What `address` is answered with, but for `requested`, which says whether the address had a range. */
const told = async (address) => { const { requested, ...rest } = JSON.parse((await ask(address)).body); return JSON.stringify(rest); };
muchLater();
const meant = [];
for (const [address, one, another] of LEFT_OUT) { const answer = await told(address); meant.push([address, answer === await told(address + one), answer === await told(address + another)]); }
is(meant, LEFT_OUT.map(([address]) => [address, true, false]), 'a parameter that is left out has the value that it always had');

/* The functions' own words, and the one that all of them have. */
const WORDS = ['unknown address', 'unknown parameter', 'unknown src', 'invalid repo', 'unknown handle', 'unknown res', 'unsupported query'];
const refusal = ({ status, body, cache, asked }) => (status === 400 && cache === 'no-store' && asked.length === 0 && WORDS.includes(JSON.parse(body).error) ? null : [status, String(body).slice(0, 60), cache, asked.length]);

/** Each of `requests`, an address or `[address, how]`, is refused, and nobody is asked. */
async function refused(label, requests) {
  const wrong = (await oneByOne(requests)).map(refusal);
  is([requests.length > 0, ...requests.flatMap((request, i) => (wrong[i] ? [[[request].flat()[0], ...wrong[i]]] : []))], [true], label);
}

const PLAINEST = Object.fromEntries(NAMES.map((name) => [name, name === 'coingecko' ? SPOT : `/api/${name}`]));
const other = (change) => NAMES.map((name) => change(PLAINEST[name], name));
await refused('a percent-encoded letter in the path', [
  ...other((address, name) => address.replace(name, `%${name.charCodeAt(0).toString(16)}${name.slice(1)}`)), ...other((address) => address.replace('/api', '/%61pi')), '/api/xmr/%74ip', `/api/xmr/block/${H}%2Fweights`,
]);
await refused("the name of the function's file", other((address, name) => address.replace(name, `${name}.js`)));
await refused('a capital letter in the path', [
  ...other((address, name) => address.replace(name, name[0].toUpperCase() + name.slice(1))), ...other((address) => address.replace('/api', '/API')), '/api/xmr/Tip', '/api/xmr/mempool/Queue', '/api/xmr/BLOCKS?limit=100',
]);
await refused('a slash too many', [...other((address, name) => address.replace(name, `${name}/`)), ...other((address) => address.replace('/api', '/api/')).map((address, i) => [address, { of: NAMES[i] }])]);
await refused('an Authorization header, whatever its case and even an empty one', ['authorization', 'Authorization', 'AUTHORIZATION'].flatMap((name) => other((address) => [address, { headers: { [name]: name === 'Authorization' ? '' : 'Bearer x' } }])));
await refused('a request that does not say where it went', other((address, of) => [address, { of, url: undefined }]));

const headers = { cookie: 'a=b', range: 'bytes=0-1', accept: '*/*', 'accept-language': 'ga', origin: 'https://example.org', 'cache-control': 'no-cache', pragma: 'no-cache', 'if-none-match': 'x', 'user-agent': 'x', 'x-authorization': 'x' };
is((await oneByOne(NAMES.map((name) => [PLAINEST[name], { headers }]))).map(({ status }) => status), NAMES.map(() => 200), 'any other header changes nothing');

/* What the caller says of `_p` and `path`. `/api/xmr/tip?_p=x` is not here: the rewrite puts its own `_p`
   in the place of the caller's, so the function is asked for the plain address and gives its answer. */
await refused('a `_p` or `path` of the caller, or an echo of the rewrite that is not there, or not the path', [
  '/api/xmr?_p=tip', '/api/xmr?_p=tip&path=tip', '/api/xmr?path=tip', '/api/xmr/tip?path=x', '/api/xmr/tip?path=tip', '/api/feeds?path=x', '/api/markets?_p=x',
  ...['/api/xmr/tip', '/api/xmr/tip?path=tip', '/api/xmr/tip?path=tip&_p=tip', '/api/xmr/tip?_p=x&_p=tip&path=tip', '/api/xmr/tip?_p=blocks', '/api/xmr/tip?_p=blocks&path=blocks', '/api/xmr/tip?_p=tip&path=blocks', '/api/xmr/tip?_p=tip&path=tip&path=tip'].map((url) => ['/api/xmr/tip', { url }]),
]);
is((await oneByOne([['/api/xmr/tip', { url: '/api/xmr/tip?_p=tip' }], ['/api/xmr/blocks?limit=6', { url: '/api/xmr/blocks?limit=6&_p=blocks' }]])).map(({ status }) => status), [200, 200], 'the plain address is the same when the platform does not add its `path`');

/* Each parameter in an address that is plain, and values that are not in its range or list. */
const TXS = `/api/xmr/block/${H}/txs?page=0&limit=25`;
const PARAMETERS = [
  ['/api/feeds?src=mrl&n=6', 'src', ['nope', 'mrl2']],
  ...['getmonero', 'mrl', 'commits', 'pulls'].map((src) => [`/api/feeds?src=${src}&n=6`, 'n', ['0', '21', '1000']]),
  ['/api/feeds?src=x&handle=monero&n=6', 'n', ['0', '31', '1000']],
  ['/api/feeds?src=x&handle=monero&n=6', 'handle', ['nope']],
  ['/api/feeds?src=xavatar&handle=monero', 'handle', ['nope']],
  ['/api/feeds?src=ghrepo&repo=monero-project/monero', 'repo', ['monero-project/nope']],
  ['/api/feeds?src=poolrecord&res=1m', 'res', ['5m', '1']],
  ['/api/feeds?src=upgrade&part=fork', 'part', ['news', 'facts', 'toString']],
  ['/api/releases?src=ledger', 'src', ['nope']],
  ...['path', 'ids', 'vs_currencies', 'include_24hr_change'].map((name) => [SPOT, name, ['nope']]),
  [CHART, 'vs_currency', ['eur']],
  [CHART, 'days', ['7', '91', '1000']],
  ['/api/markets?days=30', 'days', ['0', '1', '8', '31', '366', '1000']],
  ['/api/xmr/blocks?limit=6', 'limit', ['0', '101', '1000']],
  [TXS, 'page', ['9007199254740992', '1e21']],
  [TXS, 'limit', ['0', '101', '1000']],
  ['/api/xmr/network/hashrate?range=1d', 'range', ['7d', 'toString']],
  ['/api/xmr/network/difficulty?range=1d', 'range', ['7d', 'toString']],
];
/** `address` with its pairs changed by `how`. */
const change = (address, how) => `${address.split('?')[0]}?${how([...new URLSearchParams(address.split('?')[1])]).map((pair) => pair.map(encodeURIComponent).join('=')).join('&')}`;
const put = (address, name, text) => change(address, (pairs) => pairs.map((pair) => (pair[0] === name ? [name, text] : pair)));
const WAYS = {
  'in capitals, or its name': (address, name, text) => [put(address, name, text.toUpperCase()), change(address, (pairs) => pairs.map((pair) => (pair[0] === name ? [name.toUpperCase(), text] : pair)))],
  'with a sign': (address, name, text) => [`+${text}`, `-${text}`].map((one) => put(address, name, one)),
  'with a leading zero': (address, name, text) => [`0${text}`, `00${text}`].map((one) => put(address, name, one)),
  'with a space': (address, name, text) => [` ${text}`, `${text} `, `${text}\n`].map((one) => put(address, name, one)),
  'without a text': (address, name) => [put(address, name, '')],
  'as a number that is not printed like that': (address, name, text) => (/^\d+$/.test(text) ? [`${text}.0`, `${text}.`, `${text}e0`, `0x${Number(text).toString(16)}`, `${text}x`, '1.5', 'NaN'] : []).map((one) => put(address, name, one)),
  'there twice': (address, name, text) => [text, 'x'].flatMap((again) => [change(address, (pairs) => pairs.flatMap((pair) => (pair[0] === name ? [pair, [name, again]] : [pair]))), change(address, (pairs) => [...pairs, [name, again]])]),
  'in another order': (address, name, text) => [(rest) => [[name, text], ...rest], (rest) => [...rest, [name, text]]].map((order) => change(address, (pairs) => order(pairs.filter((pair) => pair[0] !== name)))),
};
for (const [way, changed] of Object.entries(WAYS)) {
  await refused(`a parameter ${way}`, PARAMETERS.flatMap(([address, name]) => {
    const text = new URLSearchParams(address.split('?')[1]).get(name);
    return changed(address, name, text).filter((one) => one !== put(address, name, text));
  }));
}
await refused('a parameter out of its range or list', PARAMETERS.flatMap(([address, name, texts]) => texts.map((text) => put(address, name, text))));
await refused('a parameter that this address does not have', [
  '/api/feeds?src=mrl&handle=monero', '/api/feeds?src=chainrecord&n=5', '/api/feeds?src=poolrecord&res=1m&n=5', '/api/feeds?src=upgrade&part=fork&n=5', '/api/feeds?src=mrl&part=fork', '/api/feeds?part=fork', '/api/releases?src=ledger&n=5', `${SPOT}&days=30`, '/api/markets?days=30&n=5', '/api/nodes?n=5', '/api/status?n=5', '/api/xmr/tip?limit=5',
  '/api/xmr/blocks?limit=5&page=0', `/api/xmr/block/${H}?limit=5`, `/api/xmr/block/${H}/weights?page=0`, '/api/xmr/network/difficulty?range=1d&limit=5', `/api/xmr/tx/${idOf(H)}?n=5`,
]);
await refused('a parameter that has to be there', ['/api/coingecko', '/api/coingecko?path=simple/price', '/api/coingecko?path=coins/monero/market_chart&vs_currency=usd', '/api/feeds?src=ghrepo', '/api/feeds?src=xavatar']);

const oneCapital = hashOf(H).replace(/b/, 'B');
await refused("a block's height with a leading zero or a sign, and before /weights a hash with a capital letter", [
  ...['', '/txs', '/weights'].flatMap((part) => [`/api/xmr/block/0${H}${part}`, `/api/xmr/block/00${part}`]), `/api/xmr/block/${oneCapital}/weights`, `/api/xmr/block/${hashOf(H).toUpperCase()}/weights`,
]);

/* Where a function has said more until now, it still does, and no answer names what was typed. */
const MORE = [
  ['/api/feeds?src=zz9', 400, 'unknown src'], ['/api/feeds?src=x&handle=zz9', 400, 'unknown handle'], ['/api/feeds?src=ghrepo&repo=zz9/zz9', 400, 'invalid repo'], ['/api/feeds?src=poolrecord&res=zz9', 400, 'unknown res'], ['/api/feeds?zz9=1', 400, 'unknown parameter'],
  ['/api/releases?src=zz9', 400, 'unknown src'], ['/api/releases?zz9=1', 400, 'unknown parameter'], ['/api/coingecko?path=zz9', 400, 'unsupported query'], ['/api/coingecko?zz9=1', 400, 'unknown parameter'], ['/api/markets?zz9=1', 400, 'unknown parameter'],
  ['/api/nodes?zz9=1', 400, 'unknown parameter'], ['/api/status?zz9=1', 400, 'unknown parameter'], ['/api/xmr/tip?zz9=1', 400, 'unknown parameter'], ['/api/xmr/tx/zz9', 400, 'Invalid txid'], ['/api/xmr/decoys/zz9', 400, 'invalid txid'],
  ['/api/xmr/block/zz9', 404, 'Block not found'], ['/api/xmr/block/zz9/txs', 404, 'Block not found'], ['/api/xmr/block/zz9/weights', 404, 'Block not found'], ['/api/xmr/zz9', 404, 'Unknown endpoint'], ['/api/markets?days=zz9', 400, 'unknown address'],
];
is((await oneByOne(MORE.map(([address]) => address))).map(({ status, body, cache, asked }, i) => [MORE[i][0], status, JSON.parse(body).error, cache, asked.length, String(body).includes('zz9')]),
  MORE.map((row) => [...row, 'no-store', 0, false]), 'what says more stays: its text, never kept, nobody asked, and nothing of what was typed is in it');

/* ── B: an answer that is still good is given again ────────────────────── */

/* For how many seconds the first answer is good, and how often it asks. */
const HELD = [
  ['/api/feeds?src=mrl&n=6', 86_400, 1], ['/api/feeds?src=ghrepo&repo=monero-project/monero', 86_400, 2], ['/api/feeds?src=poolrecord', 60, 1], ['/api/feeds?src=blockrecord', 60, 2],
  ...PARTS.map(([address]) => [address, 900, 1]),
  ['/api/feeds?src=xavatar&handle=monero', 86_400, 1], ['/api/releases', 300, 1], [SPOT, 300, 1], [CHART, 3600, 1], ['/api/coingecko?path=coins/monero/tickers', 900, 1],
  ['/api/xmr/tip', 10, 2], ['/api/xmr/blocks/tip', 10, 2], ['/api/xmr/network', 15, 5], ['/api/xmr/blocks', 15, 3], ['/api/xmr/block_intervals', 60, 3], ['/api/xmr/network/hashrate', 300, 3],
  ['/api/xmr/network/difficulty?range=1h', 300, 3], ['/api/xmr/emission', 300, 2],
];
const tenAtOnce = (address) => Promise.all(Array.from({ length: 10 }, () => ask(address)));
const counted = async (run) => { const before = calls.length; const answers = await run(); return [calls.length - before, answers]; };
const left = (cache) => Number(/\bs-maxage=(-?\d+)/.exec(cache)?.[1]);
/* All that is said beside the body, but for the time that is left. */
const said = ({ status, headers: { 'cache-control': cache, ...rest } }) => [status, rest, cache.replace(/\b(s-maxage|max-age)=\d+/g, '$1')];

R.group('B · an answer that is still good is given again');
const table = { asks: [], same: [], time: [], after: [] };
for (const [address, life] of HELD) {
  muchLater();
  const began = clock;
  const ages = [0.5, 1, life / 10, life / 4, life / 3, life / 2, life * 0.75, life - 2.5, life - 2, life - 1];
  const at = (age) => { clock = began + age * SECOND; return ask(address); };
  const [atOnce, ten] = await counted(() => tenAtOnce(address));
  const [inTime, given] = await counted(async () => { const answers = []; for (const age of ages) answers.push(await at(age)); return answers; });
  const [after, next] = await counted(() => at(life - 0.5)); // less than a second is left of it
  table.asks.push([address, atOnce, inTime]);
  table.same.push([address, [...ten, ...given].every((one) => one.body.equals(ten[0].body) && isDeepStrictEqual(said(one), said(ten[0])))]);
  table.time.push([address, ...ten.map(({ cache }) => left(cache)), ...given.map(({ cache }) => left(cache))]);
  table.after.push([address, after, left(next.cache)]);
}
is(table.asks, HELD.map(([address, , times]) => [address, times, 0]), 'ten at once ask as often as one does, and ten in a row inside its time ask nobody');
is(table.same, HELD.map(([address]) => [address, true]), 'the same bytes, and the same headers but for the time that is left');
is(table.time, HELD.map(([address, life]) => [address, ...Array(10).fill(life), ...[0.5, 1, life / 10, life / 4, life / 3, life / 2, life * 0.75, life - 2.5, life - 2, life - 1].map((age) => Math.floor(life - age))]), "its s-maxage is what is left: with its age never more than the first one's, and never under 1");
is(table.after, HELD.map(([address, life, times]) => [address, times, life]), 'after its time it is asked for once more, and that one has its whole time again');

muchLater();
const [spot] = await tenAtOnce(SPOT);
later(70.5);
is([spot.cache, (await ask(SPOT)).cache], ['public, s-maxage=300, stale-while-revalidate=600, max-age=60', 'public, s-maxage=229, stale-while-revalidate=600, max-age=0'], "a browser's own time runs down with it, and not below 0");

/* What tells the answers to these questions apart. */
const QUESTIONS = [
  ['/api/feeds?src=mrl&n=1', ['mrl', [200]]], ['/api/feeds?src=mrl&n=2', ['mrl', [200, 199]]],
  ['/api/feeds?src=x&n=2', ['x', ['MoneroResearchL', 'monero']]], ['/api/feeds?src=x&handle=monero&n=2', ['x', ['monero', 'monero']]],
  ['/api/feeds?src=poolrecord', ['poolrecord', '1m']], ['/api/feeds?src=poolrecord&res=10m', ['poolrecord', '10m']], [SPOT, ['monero', null]], [CHART, ['prices', null]],
  ...PARTS.map(([address, part]) => [address, ['upgrade', part ? ['schema', 'checkedAt', part] : Object.keys(FACTS)]]),
];
const whatItIs = ({ body }) => { const data = JSON.parse(body); return [data.source ?? Object.keys(data)[0], data.res ?? data.items?.map((item) => item.username ?? item.n) ?? (data.facts ? Object.keys(data.facts) : null)]; };
muchLater();
const together = await Promise.all(QUESTIONS.map(([address]) => ask(address)));
is([...together, ...await oneByOne(QUESTIONS.map(([address]) => address))].map(whatItIs), [...QUESTIONS, ...QUESTIONS].map(([, what]) => what), 'each question gets its own answer, also when others are asked at the same time');

const DEGRADED = ['/api/releases', '/api/feeds?src=blockfees', '/api/feeds?src=xavatar&handle=monero'];
const brief = ({ status, cache, asked }) => [status, cache, asked.length];
muchLater();
failing.add('store');
const bad = (await oneByOne(DEGRADED)).map(brief);
failing.clear();
later(29);
const still = (await oneByOne(DEGRADED)).map(brief);
later(1);
is([...bad, ...still, ...(await oneByOne(DEGRADED)).map(brief)], [
  [200, 's-maxage=30', 1], [200, 's-maxage=30', 1], [404, 's-maxage=60', 1],
  [200, 's-maxage=1', 0], [200, 's-maxage=1', 0], [404, 's-maxage=31', 0],
  [200, 's-maxage=300', 1], [200, 's-maxage=60, stale-while-revalidate=300', 1], [404, 's-maxage=30', 0],
], 'a degraded answer is held for its own short time, with its status, and asked for again after it');

muchLater();
failing.add('coingecko');
const [asksWhenDown, down] = await counted(() => tenAtOnce(SPOT));
const downAgain = await ask(SPOT);
failing.clear();
is([asksWhenDown, down.map(({ cache }) => cache), brief(downAgain), brief(await ask(SPOT))], [1, Array(10).fill('s-maxage=30'), [200, 's-maxage=30', 1], [200, 'public, s-maxage=300, stale-while-revalidate=600, max-age=60', 1]],
  'when CoinGecko fails ten at once ask once, nothing is held, and the next one asks again');
later(299.5);
failing.add('coingecko');
const lastGood = await ask(SPOT);
later(0.5);
is([lastGood, await ask(SPOT)].map(({ status, cache, headers, body, asked }) => [status, cache, headers['x-cache'], JSON.parse(body).monero?.usd, asked.length]), [[200, 'public, max-age=15', 'stale', 412.5, 1], [200, 's-maxage=30', undefined, undefined, 1]],
  'when CoinGecko fails and the last good answer has just run out, it is given as before, marked as stale, until it is five minutes old');
failing.clear();

/* What /api/xmr says of the chain. */
const chain = (list) => list.map((rest) => `/api/xmr/${rest}`);
const CHAIN = chain(['tip', 'blocks/tip', 'network', 'blocks', 'blocks?limit=1', 'blocks?limit=2', 'block_intervals', 'network/hashrate', 'network/hashrate?range=1h', 'network/difficulty', 'network/difficulty?range=1h', 'emission']);
muchLater();
const own = [];
for (const address of CHAIN) { FUNCTIONS.xmr._resetHeld(); own.push(await ask(address)); }
FUNCTIONS.xmr._resetHeld();
const amongOthers = [...await Promise.all(CHAIN.map((address) => ask(address))), ...await oneByOne(CHAIN)];
is(amongOthers.map(({ body }) => String(body)), [...own, ...own].map(({ body }) => String(body)), 'each address of the chain gets the answer that it has by itself, also when others are asked at the same time');

const SHORT = chain(['network/hashrate', 'network/difficulty?range=1h']);
const NOBODYS = chain(['tip', 'blocks/tip', 'network', 'blocks', 'block_intervals', 'emission']);
const askedAt = async (list) => (await oneByOne(list)).map(({ status, cache, asked }) => [status, cache, asked.length > 0]);
muchLater();
failing.add('node');
const shortOnes = await askedAt(SHORT);
const nobodys = await askedAt(NOBODYS);
failing.clear();
const again = await oneByOne(NOBODYS);
later(29);
shortOnes.push(...await askedAt(SHORT));
later(1);
shortOnes.push(...await askedAt(SHORT));
is(shortOnes, [
  ...Array(2).fill([200, 's-maxage=30, stale-while-revalidate=30', true]),
  ...Array(2).fill([200, 's-maxage=1, stale-while-revalidate=30', false]),
  ...Array(2).fill([200, HISTORY, true]),
], 'without a node the history has its own short time, and is asked for again after it');
is([nobodys.map(([, , asks]) => asks), again.map(({ status, cache, asked }) => [status, cache, asked.length > 0])], [Array(6).fill(true), [
  [200, 's-maxage=10, stale-while-revalidate=30', true], [200, 's-maxage=10, stale-while-revalidate=30', true], [200, 's-maxage=15, stale-while-revalidate=30', true],
  [200, 's-maxage=15, stale-while-revalidate=30', true], [200, 's-maxage=60, stale-while-revalidate=120', true], [200, HISTORY, true],
]], 'what no node stands behind is not held: the next one asks at once');

const EACH_TIME = chain([`block/${H}`, `block/${hashOf(H)}`, `block/${H}/txs`, `block/${H}/weights`, `tx/${idOf(H)}`, `decoys/${idOf(H)}`]);
muchLater();
is((await oneByOne([...EACH_TIME, ...EACH_TIME])).map(({ asked }) => asked.length), [1, 1, 1, 4, 1, 4, 1, 1, 1, 4, 1, 4], 'a block, a transaction and a ring are asked for each time');

/* The shared module by itself, for what no function does while its sources are only slow or down. */
const page = () => ({ headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } });
{
  const { answer } = heldAnswers();
  let made = 0;
  const make = async (res) => { made++; await null; if (made === 1) throw new Error('its own'); res.setHeader('Cache-Control', 's-maxage=60'); res.end('good'); };
  const next = page();
  const both = await Promise.allSettled([answer('a', page(), make), answer('a', page(), make)]);
  const [again] = await Promise.allSettled([answer('a', next, make)]);
  is([...both, again].map((one) => one.reason?.message ?? 'answered').concat(made, next.body), ['its own', 'its own', 'answered', 2, 'good'], 'an error of the function itself is not held: the next one asks again at once');
}
{
  const { answer } = heldAnswers();
  const made = [];
  for (const cache of ['no-store', 's-maxage=0', 'private, max-age=60', 'no-store', 's-maxage=0', 'private, max-age=60']) await answer(cache, page(), async (res) => { made.push(cache); res.setHeader('Cache-Control', cache); res.end('x'); });
  is(made.length, 6, 'an answer without an `s-maxage`, or with 0, is not held');
}

muchLater();
const many = ['', '&handle=monero', '&handle=moneroresearchl'].flatMap((handle) => Array.from({ length: 30 }, (_, i) => `/api/feeds?src=x${handle}&n=${i + 1}`)).slice(0, 65);
await oneByOne(many);
is((await oneByOne([...many].reverse())).map(({ asked }) => asked.length), [...Array(64).fill(0), 1], 'of 65 answers the last 64 are held, and the oldest is gone');

muchLater();
await ask('/api/releases');
later(-60);
is(brief(await ask('/api/releases')), [200, 's-maxage=300', 1], 'when the clock was put back nobody can say how old it is, and it is asked for again');

muchLater();
await oneByOne(['/api/releases', SPOT]);
is((await oneByOne(['/api/releases', SPOT].flatMap((address) => [{ method: 'POST' }, { method: 'HEAD' }, { headers: { authorization: 'x' } }].map((how) => [address, how])))).map(({ status }) => status), [405, 405, 400, 405, 405, 400], 'a held answer is for a GET of its plain address only');

/* The recorder of api/cron/ in the same process, on the same store. */
muchLater();
const KEY = record.POOL_1M_KEY;
const start = now();
const minutes = ({ samples }) => samples.map(([t]) => t - start);
STORE[KEY] = { ...STORE[KEY], samples: [minute(start - 60)], meta: { last10m: start, lastChain: start, lastBlock: TIP - 1, lastFees: TIP - 1 } };
const heldRecord = JSON.parse((await ask('/api/feeds?src=poolrecord')).body);
STORE[KEY] = { ...STORE[KEY], samples: [minute(start - 60), minute(start)] }; // a minute that another copy of the server wrote
later(60);
const [log, ran, from] = [console.log, page(), calls.length];
console.log = () => {};
await recorder({ method: 'GET', url: '/api/cron/record', headers: { authorization: 'Bearer made-up' } }, ran);
console.log = log;
is([minutes(heldRecord), JSON.parse(ran.body).pool, minutes(STORE[KEY]), calls.slice(from).filter(([who]) => who === 'store')], [[-60], 'appended', [-60, 0, 60], [['store', 'get', KEY], ['store', 'set', KEY]]],
  'with an answer held in the same process the recorder reads the store itself, once, and writes every minute back');

/* ── C: every address that a page asks is plain ────────────────────────── */

/* What the MoneroMempool page of `v7` asks for, and a block's weights by its hash. Typed in, so that a
   branch without that page checks them too. */
const V7 = [
  ...['blockrecord', 'blockfees', 'blockattr', 'chainrecord', 'poolrecord&res=1m'].map((src) => `/api/feeds?src=${src}`), '/api/xmr/mempool/queue', `/api/xmr/block/${H}`, `/api/xmr/block/${hashOf(H)}`,
  `/api/xmr/tx/${idOf(H)}`, `/api/xmr/decoys/${idOf(H)}`, `/api/xmr/block/${H}/weights`, `/api/xmr/block/${hashOf(H)}/weights`,
];
/* What only a running page knows, by the name it has in app/src. A page sends a hash in the letters that it was given. */
const RUNTIME = { key: [idOf(H)], txid: [idOf(H), idOf(H).toUpperCase()], id: [idOf(H)], 'txid.toLowerCase()': [hashOf(H)], height: [String(H)], ref: [String(H), hashOf(H)] };
/* Texts that tell the reader where a number comes from, with the file that has them. No page asks for them. */
const SHOWN = [['data/feed-status.ts', '/api/coingecko'], ['pages/future/data.ts', '/api/coingecko?path=simple/price'], ['pages/future/data.ts', '/api/xmr/{tip,mempool,fees,network,blocks}']];

const ts = createRequire(new URL('../../app/package.json', import.meta.url))('typescript');
const SRC = new URL('../../app/src/', import.meta.url);
const nodes = readdirSync(SRC, { recursive: true }).filter((name) => /\.tsx?$/.test(name)).map((name) => ts.createSourceFile(name, readFileSync(new URL(name, SRC), 'utf8'), ts.ScriptTarget.Latest, true));
for (let i = 0; i < nodes.length; i++) ts.forEachChild(nodes[i], (child) => { nodes.push(child); }); // it grows while it is walked
const called = Map.groupBy(nodes.filter(ts.isCallExpression), (call) => call.expression.getText());
const variables = Map.groupBy(nodes.filter((node) => ts.isVariableDeclaration(node) && node.initializer), (variable) => variable.name.getText());
const repos = nodes.filter((node) => ts.isPropertyAssignment(node) && node.name.getText() === 'repo' && ts.isStringLiteral(node.initializer)).map((node) => node.initializer.text);
const unknown = new Set();

/** The value of the variable `name` as it is seen from `node`: the one of that file, or the only one there is. */
function valueOf(name, node) {
  const list = variables.get(name) ?? [];
  const own = list.filter((variable) => variable.getSourceFile() === node.getSourceFile());
  const [only, ...more] = own.length > 0 ? own : list;
  return more.length === 0 ? only?.initializer : undefined;
}

/** Every text that `node` can be: a literal, a template, a variable, an entry of a table, or a parameter, which
 *  is its default and what its function is called with. What cannot be read is put into `unknown`. */
function textsOf(node) {
  if (ts.isStringLiteralLike(node) || ts.isNumericLiteral(node)) return [node.text];
  if (ts.isTemplateExpression(node)) return node.templateSpans.reduce((heads, span) => { const texts = textsOf(span.expression); return heads.flatMap((head) => texts.map((text) => head + text + span.literal.text)); }, [node.head.text]);
  if (ts.isCallExpression(node) && node.expression.getText() === 'encodeURIComponent') return textsOf(node.arguments[0]).map(encodeURIComponent);
  if (ts.isAsExpression(node)) return textsOf(node.expression);
  if (ts.isObjectLiteralExpression(node)) return node.properties.flatMap((property) => textsOf(property.initializer));
  if (ts.isElementAccessExpression(node)) return textsOf(node.expression);

  const name = node.getText();
  if (Object.hasOwn(RUNTIME, name)) return RUNTIME[name];
  if (/^(\w+\.)?repo$/.test(name)) return repos;
  for (let at = node.parent; at; at = at.parent) {
    const place = at.parameters?.findIndex((parameter) => parameter.name.getText() === name) ?? -1;
    if (place === -1) continue;
    const given = (called.get((at.name ?? at.parent.name)?.getText()) ?? []).map((call) => call.arguments[place]);
    const texts = [at.parameters[place].initializer, ...given].filter(Boolean).flatMap(textsOf);
    if (texts.length > 0) return [...new Set(texts)];
  }
  const value = ts.isIdentifier(node) ? valueOf(name, node) : undefined;
  if (value) return textsOf(value);
  unknown.add(`${node.getSourceFile().fileName}: ${name}`);
  return [];
}

/** Whether an address is written at `node`: a text that has `/api/` in it, or begins with a variable that has.
 *  One that is joined with `+` counts as well. `textsOf` cannot read that, so it has to become a template. */
function namesApi(node) {
  const joined = ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken;
  if (!joined && !ts.isStringLiteralLike(node) && !ts.isTemplateExpression(node)) return false;
  if (!joined && node.getText().includes('/api/')) return true;
  const first = joined ? node.left : node.head?.text === '' ? node.templateSpans[0].expression : undefined;
  const text = first && ts.isIdentifier(first) ? valueOf(first.text, node) : joined ? first : undefined;
  return text !== undefined && ts.isStringLiteralLike(text) && text.text.startsWith('/api/');
}

/** The text that is written at `node`, with an x for each thing that is put into it. */
const written = (node) => {
  if (ts.isBinaryExpression(node)) return written(node.left) + written(node.right);
  if (ts.isTemplateExpression(node)) return [node.head, ...node.templateSpans.map((span) => span.literal)].map(({ text }) => text).join('x');
  return ts.isStringLiteralLike(node) ? node.text : 'x';
};
/** An address, and no sentence that names one. What begins with an address and has a query is one, whatever
 *  else is in it. Without a query it is a sentence when there is a space between two words. */
const isAddress = (node) => namesApi(node) && (/^(x|\/api\/)\S*\?\w+=/.test(written(node)) || !/[^\s/=&?]\s+(?![\s&?=]|$|\/\w+$|\w+=)/.test(written(node)));
const holdsAddress = (node) => isAddress(node) || (ts.isIdentifier(node) && isAddress(valueOf(node.text, node) ?? node));
const word = (node) => (ts.isIdentifier(node) || ts.isStringLiteralLike(node) ? node.text.toLowerCase() : '');
const where = (node) => `${node.getSourceFile().fileName}: ${node.getText().slice(0, 80)}`;

R.group('C · every address that a page asks is plain');
const isShown = (file, text) => SHOWN.some(([place, shown]) => file === place && text === shown);
const found = new Map(nodes.filter(isAddress).flatMap((node) => { const { fileName: file } = node.getSourceFile(); return textsOf(node).filter((text) => !isShown(file, text)).map((text) => [text, file]); }));
const addresses = [...found.keys()];
is([...unknown], [], 'app/src: all that stands in an address can be read, or is named in RUNTIME');
is(nodes.filter((node) => (ts.isPropertyAccessExpression(node) && holdsAddress(node.expression)) || (ts.isNewExpression(node) && node.expression.getText() === 'URL' && node.arguments?.some(holdsAddress))).map(where), [], 'app/src: an address is asked for as it is written, and nothing is done to it before');
is(nodes.filter((node) => word(node) === 'authorization' || (ts.isPropertyAssignment(node) && word(node.name) === 'method' && /^(post|put|patch|delete|head|options)$/.test(word(node.initializer)))).map(where), [], 'app/src: no request has an `Authorization` header, or another method than GET');
is([...new Set(addresses.map((text) => (text.startsWith('/api/') ? nameOf(text) : text)))].sort(), [...NAMES].sort(), 'app/src: its addresses begin with /api/, and all seven functions are among them');
muchLater();
const plainOnes = async (list) => (await oneByOne(list)).flatMap(({ status, body }, i) => (status === 200 ? [] : [[found.get(list[i]), list[i], status, String(body).slice(0, 60)]]));
is(await plainOnes(addresses), [], `app/src: each of its ${addresses.length} addresses is answered`);
is(await plainOnes(V7), [], `v7: each of the ${V7.length} addresses of its pages is answered`);
is(await plainOnes(JSON.parse((await ask('/api/feeds?src=x')).body).accounts.map(({ avatar }) => avatar)), [], 'the addresses that /api/feeds?src=x gives out are answered');

/* ── D: one reading of the pool for all who ask ────────────────────────── */

R.group('D · one reading of the pool for all who ask');
const [LIST, SEATS] = ['/api/xmr/mempool', '/api/xmr/mempool/queue'];
const SHOW_THE_POOL = ['/api/xmr', LIST, `${LIST}/recent`, `${LIST}/projected`, SEATS, `${LIST}/seat/${PENDING}`];
const FIVE_EACH = Array.from({ length: 10 }, (_, i) => [LIST, SEATS][i % 2]);
const allAtOnce = (list) => counted(() => Promise.all(list.map((address) => ask(address))));
{
  muchLater();
  const [atOnce, ten] = await allAtOnce(FIVE_EACH);
  const [inARow] = await counted(async () => { for (const address of FIVE_EACH) { later(0.2); await ask(address); } });
  later(1);
  const [after] = await counted(() => oneByOne(FIVE_EACH));
  is([atOnce, inARow, after], [4, 0, 4], 'ten at once for the list and the queue ask for one reading, ten in a row inside its time for none, and ten after it for one more');
  is(ten.map(({ cache }) => cache), Array(10).fill(POOL), 'who waited for it gets its whole time, as long as none has passed');
  /* On a clock that goes on by a millisecond each time that somebody looks. */
  muchLater();
  const stands = Date.now;
  Date.now = () => (clock += 1);
  const [asked, two] = await allAtOnce([LIST, SEATS]);
  Date.now = stands;
  is([asked, two.map(({ cache }) => cache)], [4, [POOL, 's-maxage=2, stale-while-revalidate=10']], 'when a little has passed, the one who had it read gets its whole time, and who waited gets what is left');
}
{
  const costs = [];
  for (const first of SHOW_THE_POOL) {
    muchLater();
    costs.push([first, (await ask(first)).asked.length, (await allAtOnce(SHOW_THE_POOL))[0]]);
  }
  is(costs, SHOW_THE_POOL.map((address) => [address, 4, 0]), 'whichever of the six addresses is asked first, all six are answered from its reading');
}
{
  /* What stands in front when a reading ended so many seconds ago, and how often that one asks. */
  const LEFT = [[0, 3, 0], [0.5, 2, 0], [1, 2, 0], [1.5, 1, 0], [2, 1, 0], [2.1, 3, 4], [2.9, 3, 4], [3, 3, 4], [60, 3, 4]];
  const rows = [];
  for (const address of SHOW_THE_POOL) {
    for (const [age] of LEFT) {
      muchLater();
      await ask(LIST);
      later(age);
      const { cache, asked } = await ask(address);
      rows.push([address, age, cache, asked.length]);
    }
  }
  is(rows, SHOW_THE_POOL.flatMap((address) => LEFT.map(([age, left, asks]) => [address, age, `s-maxage=${left}, stale-while-revalidate=10`, asks])), 'its s-maxage is what is left of the 3 s: with the age of the reading never more, and never under 1. With less than one left it is read anew');
}
{
  const list = NODE['/get_transaction_pool'];
  NODE['/get_transaction_pool'] = () => { later(2); return list(); };
  muchLater();
  const slow = await ask(LIST);
  NODE['/get_transaction_pool'] = list;
  later(1.5);
  const second = await ask(SEATS);
  later(1.5);
  is([slow, second, await ask(SEATS)].map(brief), [[200, POOL, 4], [200, 's-maxage=1, stale-while-revalidate=10', 0], [200, POOL, 4]], 'the time counts from the end of a reading, however long it took');
}
{
  muchLater();
  failing.add('node');
  const [alone] = await counted(() => ask(SEATS));
  muchLater();
  const [atOnce, down] = await allAtOnce([...SHOW_THE_POOL, ...SHOW_THE_POOL.slice(1, 5)]);
  failing.clear();
  later(0.001);
  const next = await ask(SEATS);
  is([atOnce === alone, down.map(({ cache }) => cache), next.cache, JSON.parse(next.body).pool_list], [true, Array(10).fill('s-maxage=1'), POOL, 'ok'], 'one without a list is shared by ten at once too, each with one second. As soon as a millisecond has passed the pool is read anew');
}
{
  FUNCTIONS.xmr._resetHeld();
  const tells = Date.now;
  Date.now = () => { throw new Error('its own'); }; // the first thing that a reading does is to look at the clock
  const [, thrown] = await allAtOnce(FIVE_EACH);
  Date.now = tells;
  is([thrown.map(brief), brief(await ask(SEATS))], [Array(10).fill([500, 'no-store', 0]), [200, POOL, 4]], 'one that throws is not held: the next one reads the pool at once');
}
{
  /* The recorder in the same process, a second after a reading that is still good, and while another is
     under way. A second transaction has come into the pool in between. */
  const runs = async () => {
    const [log, ran] = [console.log, page()];
    console.log = () => {};
    await recorder({ method: 'GET', url: '/api/cron/record', headers: { authorization: 'Bearer made-up' } }, ran);
    console.log = log;
    return [JSON.parse(ran.body).pool, STORE[KEY].samples.at(-1).slice(6, 10)];
  };
  const readings = async (run) => { const from = calls.length; return [await run(), calls.slice(from).filter(([, , what]) => what.endsWith('/get_transaction_pool')).length]; };
  muchLater();
  STORE[KEY] = { ...STORE[KEY], samples: [minute(now() - 60)], meta: { last10m: now(), lastChain: now(), lastBlock: TIP - 1, lastFees: TIP - 1 } };
  const count = async () => JSON.parse((await ask(LIST)).body).tx_count;
  const held = await count();
  inPool.push('8f'.repeat(32));
  later(1);
  const [recorded, still] = [await readings(runs), await count()];
  later(60);
  const meanwhile = await readings(async () => (await Promise.all([ask(LIST), runs()]))[1]);
  inPool.pop();
  is([held, recorded, still, meanwhile], [1, [['appended', [2, 0, 0, 0]], 1], 1, [['appended', [2, 0, 0, 0]], 2]], 'the recorder reads the pool for itself, with a reading held in the same process and with one under way');

  /* Between two whole readings that one keeps its rows and asks only for what is new (XMRIRISH-20261224-45), where
     no node says when a transaction came. `dear`: the list has since given the first one another fee, as no real
     node does, so that a row which was held can be told from one that was read. */
  const asIs = { ...NODE };
  let fee = 30_000_000;
  NODE['/get_transaction_pool'] = () => ({ status: 'OK', transactions: inPool.map((id) => ({ ...pending(id), receive_time: 0, fee: id === PENDING ? fee : 30_000_000 })) });
  NODE['/get_transactions'] = (question) => ({ ...asIs['/get_transactions'](question), txs: asIs['/get_transactions'](question).txs.map((t) => ({ ...t, in_pool: inPool.includes(t.tx_hash) })) });
  const asks = (from) => calls.slice(from).map(([, , what]) => /get_transaction\w*$/.exec(what)?.[0]).filter((what) => what && !what.endsWith('_stats'));
  const [WHOLE, IDS, BATCH] = ['get_transaction_pool', 'get_transaction_pool_hashes', 'get_transactions'];
  const seen = async (run) => { const from = calls.length; const got = await run(); return [got, asks(from), calls.slice(from).filter(([who]) => who === 'store').length]; };
  const shown = async () => { const { tx_count: n, pool_source: by, fees_total: fees } = JSON.parse((await ask(LIST)).body); return [n, by, fees]; };
  muchLater();
  STORE[KEY] = { ...STORE[KEY], samples: [minute(now() - 60)], meta: { last10m: now(), lastChain: now(), lastBlock: TIP - 1, lastFees: TIP - 1 } };
  const rows = [await seen(shown)];
  later(4);
  inPool.push('8f'.repeat(32));
  fee = 9_000_000_000;
  rows.push(await seen(shown));
  later(1);
  rows.push(await seen(runs));
  later(3);
  rows.push(await seen(shown));
  later(56);
  const both = await seen(async () => (await Promise.all([shown(), runs()]))[1]);
  inPool.pop();
  Object.assign(NODE, asIs);
  is([...rows, [both[0], both[1].sort(), both[2]]], [
    [[1, 'pool', 30_000_000], [WHOLE], 0], [[2, 'hashes+new', 60_000_000], [IDS, BATCH], 0], [['appended', [1, 0, 0, 1]], [WHOLE], 2], [[2, 'hashes+new', 60_000_000], [IDS], 0],
    [['appended', [1, 0, 0, 1]], [WHOLE, IDS], 2],
  ], 'nor does it get a row that is held there, or leave one: it asks for the whole list, and the next one who shares a reading goes on from the rows that were held before. Of those nothing is in the store');
}

/* ── E: what is gone ───────────────────────────────────────────────────── */

R.group('E · the two addresses about mining pools are gone');
{
  const GONE = ['/api/xmr/mining/pools', '/api/xmr/mining/pools/live'];
  muchLater();
  const [none, ...gone] = (await oneByOne(['/api/xmr/zz9', ...GONE, ...GONE])).map(({ status, headers, body, asked }) => ({ status, headers, body: String(body), asked }));
  is([none.status, none.body, none.headers['cache-control'], none.asked, gone], [404, '{"error":"Unknown endpoint"}', 'no-store', [], Array(4).fill(none)], 'both answer as an address that never was, each time, and ask nobody');

  const filesIn = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((one) => (['node_modules', 'dist'].includes(one.name) ? [] : one.isDirectory() ? filesIn(new URL(`${one.name}/`, dir)) : [new URL(one.name, dir)]));
  const root = new URL('../../', import.meta.url);
  const files = ['api/', 'app/'].flatMap((dir) => filesIn(new URL(dir, root)));
  const naming = (words) => files.filter((file) => words.test(readFileSync(file, 'latin1'))).map((file) => file.href.slice(root.href.length)).sort();
  is([files.length > 200, naming(/mining\/pools/), naming(/handle[P]ools|POOLS_[C]ACHE/)], [true, ['api/_tests/verify-addresses.mjs', 'app/verify-tiers.mjs'], []], 'nothing in api/ or app/ names them but the two checks that they are gone, and nothing is left of what answered them');

  const names = [];
  for (const [extra, name] of [['', 'Solo/Unknown'], ['a block of p2pool', 'P2Pool'], ['xmr.nanopool.org', 'Nanopool']]) {
    const { get_block: asIs } = NODE;
    NODE.get_block = (what) => ({ ...asIs(what), json: JSON.stringify({ miner_tx: { extra: [1, ...Buffer.from(extra)], vout: [{ amount: 5 }] } }) });
    const { pool_name: got, pool_type: type } = JSON.parse((await ask(`/api/xmr/block/${H}`)).body);
    NODE.get_block = asIs;
    names.push([got, type, name]);
  }
  is(names, [['Solo/Unknown', 'solo', 'Solo/Unknown'], ['P2Pool', 'decentralized', 'P2Pool'], ['Nanopool', 'centralized', 'Nanopool']], "a block still has the name of its pool, by what the miner's transaction says");
}

process.exit(R.finish());
