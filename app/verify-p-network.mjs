/* verify-p-network.mjs: the Network page says and shows what its feeds say, whatever that is.

   Every answer of /api/* is made here, out of days that nobody had. The server's own functions put the
   records into their envelopes, and `say` works out from the same numbers what has to stand at each
   place of the page. So a figure that was typed, that comes from another feed, or that is old and does
   not say so, is seen, and so is a sentence that fits only some of the values.

     cd app && npm run build && node scripts/serve-dist.mjs 4173 &
     node verify-p-network.mjs                                                                         */
// ci-seconds: 125
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

const require = createRequire(import.meta.url);
const rec = require('../api/_record-core.js'), claims = require('../api/_claims-core.js'), nodes = require('../api/nodes.js');
const { POOL_KEYS, POOL_KEYS_VERSION } = require('../api/_pool-keys.js'), { POOL_LISTS } = require('../api/_pool-lists.js');
const { fork: FORK, checkedAt: CHECKED } = JSON.parse(readFileSync(new URL('./src/updates/snapshot/updates.json', import.meta.url)));
const REGISTRY = rec.attrRegistry(POOL_KEYS, POOL_KEYS_VERSION), R = makeReporter('verify-p-network');
const PAGE = new URL('/live/network', BASE).href;

/* ── days that nobody had ─────────────────────────────────────────────── */

const rnd = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const hex = (seed, n) => { const r = rnd(seed * 7919 + n); return Array.from({ length: 8 }, () => Math.floor(r() * 2 ** 32).toString(16).padStart(8, '0')).join(''); };
const sum = (all, of) => all.reduce((s, x) => s + of(x), 0);

/**
 * `n` blocks up to `top`, the newest at `now`, and then those of `later`: [seconds after, payments].
 * One has no payment and one the most. Before the `gap[0]`th from the end nothing came for `gap[1]` seconds.
 * Now and then a miner's clock is behind. `who`: what is known of the last 240.
 */
function blocks({ seed, top, now, n = 720, tx: [lo, hi], weigh = 1500, reward, work, every = 108, gap = [], who, pay, later = [] }) {
  const r = rnd(seed), all = [];
  const block = (h, t, tx) => {
    const size = 1100 + tx * (weigh + Math.floor(r() * weigh * 2)), cut = pay.map((p) => p * (0.8 + 0.4 * r())), of = sum(cut, (x) => x), n4 = cut.slice(1).map((c) => Math.floor((tx * c) / of)), b4 = n4.map((k) => k * Math.floor((size - 1100) / (tx || 1)));
    n4.unshift(tx - sum(n4, (x) => x)); b4.unshift(size - 1100 - sum(b4, (x) => x));
    return { h, t, tx, size, reward: Math.round(reward * (1 + 0.1 * r())), d: Math.round(work * (0.96 + 0.08 * r())), hash: hex(seed, h), who: who[Math.floor(r() * who.length)], n4, b4 };
  };
  for (let i = 0, t = now; i < n; i++) {
    all.unshift(block(top - i, t, i === 57 ? 0 : i === 301 ? hi * 2 : lo + Math.floor(r() * (hi - lo))));
    t -= i === gap[0] ? gap[1] : i % 41 === 7 ? -23 : 1 + Math.min(1500, Math.floor(-Math.log(1 - r()) * every));
  }
  for (const [after, tx] of later) all.push(block(all.at(-1).h + 1, all.at(-1).t + after, tx));
  return all;
}

/** A pool's name beside the ways in which it can be known. */
const V = 'viewkey', S = 'sidechain', L = 'list', many = (n, x) => Array(n).fill(x);
const WHO = [...many(9, [V, 'supportxmr']), ...many(4, [V, 'hashvault']), [V, 'moneroocean'], ...many(3, [S, 'p2pool']), ...many(6, [L, 'nanopool']), ...many(2, [L, 'kryptex']), ['shape', 'p2pool'], ['disputed', null], ['other', 'kryptex'], ...many(2, [null, null])];

/**
 * `known`: how many of the blocks the list and the recorder have. `seen`: how many there were when the page was opened.
 * `late`: by how many blocks the names, the pools' own lists and the fees are behind the recorder. `old`: when a feed that is silent now last answered.
 */
function world(o) {
  const later = o.later?.length ?? 0, all = blocks(o), n = all.length - later;
  return { lost: [], up: null, late: {}, ...o, all, known: { list: n, record: n }, seen: n, dead: new Set(), old: {}, asked: [], answered: new Set(), errors: [], clock: o.now + 41 };
}
/** A gap of 40 minutes, half a day ago. The list of nodes has no part for I2P, as the public one has none. */
const DAY_A = {
  seed: 11, top: 5_204_719, now: Date.UTC(2031, 2, 5, 14, 7, 41) / 1000, tx: [20, 99], reward: 6.2e11, work: 9.053e11, gap: [370, 2400], who: WHO, pay: [70, 14, 13, 3], later: [[31, 333], [3120, 41], [95, 60]],
  net: { difficulty: 905_300_000_000, target_seconds: 120, tx_count_total: 91_234_567, block_weight_median: 412_300, block_weight_limit: 824_600, database_size: 402_653_184_000, version: '', alt_blocks_count: 0, major_version: 17, nettype: 'mainnet', synchronized: true, randomx_seed_hash: hex(5, 1) },
  tiers: [22_000, 88_000, 352_000, 4_400_000], price: 731.42, pool: { listed: 17, bytes: 2100 }, nodes: { clear: 61, onion: 37, down: 5, at: '2031-03-05T13:52:00Z' }, past: [[Date.UTC(2014, 4, 3) / 1000, 1_234_567], 7.1e11],
};
/** Another in everything: a record with holes, names and fees that come a little later, half the list of what waits, a node that tells more, and nodes in I2P. */
const DAY_B = {
  seed: 23, top: 6_377_902, now: Date.UTC(2033, 10, 19, 3, 52, 8) / 1000, n: 651, tx: [100, 180], weigh: 1700, reward: 6.9e11, work: 1.372e12, every: 121, lost: [402, 403, 404], late: { names: 2, lists: 5, fees: 3 }, who: [...WHO.slice(9), ...many(8, [L, 'c3pool']), ...many(3, [L, 'skypool'])], pay: [31, 40, 20, 9],
  net: { difficulty: 1_372_000_000_000, target_seconds: 120, tx_count_total: 123_456_789, block_weight_median: 512_700, block_weight_limit: 2_900_000, database_size: 512_345_678_901, version: '0.19.2.1-release', alt_blocks_count: 3, major_version: 18, nettype: 'stagenet', synchronized: false, randomx_seed_hash: hex(6, 1) },
  tiers: [7_300, 29_200, 116_800, 1_460_000], price: 1208.9, pool: { listed: 100, bytes: 1800, all: 812, buckets: [1_234_000, 210_000, 90_000, 8_000] }, nodes: { clear: 133, onion: 71, i2p: 9, down: 12, bad: 2, at: '2033-11-19T03:40:00Z' }, past: [[Date.UTC(2015, 6, 20) / 1000, 88_123], 1.1e12],
  up: { label: 'Set for height 6,500,000' },
};
/** One of each. */
const DAY_ONE = { ...DAY_A, seed: 31, top: 7_000_001, now: Date.UTC(2034, 0, 2, 9, 5, 0) / 1000, n: 1, tx: [1, 2], gap: [], who: [[V, 'hashvault']], pay: [1, 0, 0, 0], later: [], price: 91_234.5, pool: { listed: 1, bytes: 1500 }, nodes: { clear: 1, onion: 0, i2p: 0, down: 0, at: '2034-01-02T09:00:00Z' } };
/** All the blocks of a day in much less than one, which is no short record. */
const DAY_FAST = { ...DAY_ONE, seed: 37, n: 720, tx: [2, 9], every: 84 };
/** A slow day of large blocks: more payments than the dial has grains, and more hours than a day has. The recorder has fallen far behind with names and fees, and the list of nodes lacks a part. */
const DAY_FULL = { ...DAY_B, seed: 47, top: 8_123_456, now: Date.UTC(2035, 4, 6, 18, 30, 30) / 1000, n: 720, lost: [], tx: [220, 700], weigh: 700, every: 141, late: { names: 100, lists: 130, fees: 40 }, pay: [1, 1, 1, 9], price: 0.21, nodes: { onion: 44, down: 44, at: '2035-05-06T18:00:00Z' } };

/** What the page can have of the last `n` that the recorder answers with, or of those that are `late`: a few that it has seen stay for as long as the list needs them. */
const rows = (w, n, late = 0) => w.all.slice(Math.max(0, w.seen - late - n, w.known.record - late - n - 3), w.known.record - late).filter((b) => !w.lost.includes(w.seen - 1 - w.all.indexOf(b)));

/* ── the answers of the server ────────────────────────────────────────── */

/** The list of monero.fail with so many nodes in it, through the site's own function. */
async function census(w) {
  const { clear, onion, i2p, down, bad = 0, at } = w.nodes, all = [], has = (n, part) => (n === undefined ? {} : part);
  const part = (n, name) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${name}${i}`, { available: all.push(0) > down, checks: [true], datetime_checked: at, last_height: w.all.at(-1).h }]));
  const list = { monero: { ...has(clear, { clear: { ...part(clear, 'c'), ...Object.fromEntries(many(bad, 0).map((_, i) => [`x${i}`, null])) } }), onion: part(onion, 'o'), ...has(i2p, { i2p: part(i2p, 'i') }) } };
  const real = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => list });
  nodes._resetCache();
  try { return await new Promise((done) => nodes({ method: 'GET', query: {}, url: '/api/nodes' }, { setHeader() {}, getHeader() {}, status() { return this; }, json: done, end() {} })); } finally { globalThis.fetch = real; }
}

const FEED = { '/api/xmr/network': 'network', '/api/xmr/blocks': 'blocks', '/api/xmr/mempool': 'mempool', '/api/xmr/fees': 'fees', '/api/xmr/tip': 'tip', '/api/coingecko': 'coingecko', '/api/nodes': 'nodes' };
const feedOf = (u) => FEED[u.pathname] ?? u.searchParams.get('src') ?? u.pathname;
const OWN = ['blockrecord', 'blockfees', 'blockattr', 'chainrecord', 'nodes', 'upgrade'];
const v1 = (rows) => ({ v: 1, updatedAt: '2031-01-01T00:00:00.000Z', rows });

/** What the server has to say, and what it says when it has nothing (`null`: it does not answer). */
const ANSWERS = {
  blockrecord: (w) => rec.blockEnvelope({ ...v1(rows(w, 720).slice(-720).map((b) => [b.h, b.t, b.t + 3, b.size, b.tx, b.reward, b.d, 1, null, null, null, null, null, null])), day: null }, null),
  blockfees: (w) => rec.feeEnvelope(v1(rows(w, 240, w.late.fees).slice(-240).map((b) => { const k = b.tx ? [1, 2, 3] : [null, null, null]; return [b.h, b.tx, b.tx && 7, sum(b.b4, (x) => x), ...b.n4, ...b.b4, ...k, ...w.tiers.map((t) => t * 3)]; }))),
  blockattr: (w) => {
    const own = rows(w, 240, w.late.names).slice(-240), P = { viewkey: (b) => [b.who[1], 'viewkey', 0], sidechain: () => ['p2pool', 'shape', null], shape: () => ['p2pool', 'shape', null] };
    const env = rec.attrEnvelope(v1(own.map((b) => [b.h, ...(P[b.who[0]]?.(b) ?? [null, null, null]), 3, '1.2.3', 4, 1, 1])), REGISTRY);
    const said = rows(w, 240, w.late.lists).slice(-240).map((b) => [b.h, (b.who[0] === 'other' ? hex(99, b.h) : b.hash).slice(0, 16), ...(b.who[0] === 'disputed' ? [null, 'disputed', 1] : [S, L, 'other'].includes(b.who[0]) ? [b.who[1], b.who[0] === S ? S : L, 1] : [null, null, null])]);
    return { ...env, claims: w.dead.has('lists') ? claims.claimsDegraded() : claims.claimsEnvelope({ ...v1(said), sources: {} }, env.rows) };
  },
  chainrecord: (w) => rec.chainEnvelope({ v: 1, updatedAt: null, target: 120, hourly: [], daily: past(w).slice(-9).map(([t, d], i) => [t, 9e6 + i, d]), seed: { step: rec.SEED_STEP, next: 1, points: past(w).slice(0, -9).map(([t, d], i) => [i * rec.SEED_STEP, t, d]) } }),
  upgrade: (w) => (w.up ? { source: 'upgrade', status: 'live', facts: { schema: 1, checkedAt: new Date(Date.parse(CHECKED) + 1000).toISOString(), fork: { ...FORK, ...w.up } } } : { source: 'upgrade', status: 'unavailable', facts: null }),
  nodes: (w) => w.census,
  tip: (w) => ({ height: w.all[w.known.list - 1].h, hash: w.all[w.known.list - 1].hash }),
  network: (w) => ({ height: w.all[w.known.list - 1].h + 1, hashrate_ghs: 1, tx_pool_size: 5, fee_tiers: w.tiers, top_block_hash: w.all[w.known.list - 1].hash, adjusted_time: w.now + 9, ...w.net }),
  // the list's own word for who found a block is a guess, and the page must not use it
  blocks: (w) => w.all.slice(0, w.known.list).slice(-100).reverse().map((b) => ({ height: b.h, hash: b.hash, tx_count: b.tx, block_weight: b.size, reward: b.reward, difficulty: b.d, timestamp: b.t, pool_name: 'Guess42' })),
  mempool: (w) => ({ tx_count: w.pool.all ?? w.pool.listed, pool_complete: !w.pool.all, bytes_total: 9, fee_histogram: w.pool.buckets?.map((bytes) => ({ tx_count: 1, bytes })), recent_txs: Array.from({ length: w.pool.listed }, (_, i) => ({ txid: hex(7, i), blob_size: w.pool.bytes, fee: 1, fee_rate: 1, receive_time: w.now })) }),
  fees: (w) => ({ tiers: w.tiers, fee: w.tiers[0] }),
  coingecko: (w) => ({ monero: { usd: w.price, usd_24h_change: 1 }, bitcoin: { usd: 200_000, usd_24h_change: 1 } }),
};
const NOTHING = { blockrecord: rec.blockDegraded, blockfees: rec.feeDegraded, chainrecord: rec.chainDegraded, blockattr: () => ({ ...rec.attrDegraded(REGISTRY), claims: claims.claimsDegraded() }) };
/** The difficulty since then: a line that rises, with a bend in it. */
const past = (w) => Array.from({ length: 160 }, (_, i) => { const [[t0, d0], d1] = w.past, f = i / 159; return [Math.round(t0 + (w.now - 90_000 - t0) * f), Math.round(d0 * (d1 / d0) ** (f ** 0.7))]; });

async function serve(w, route) {
  const u = new URL(route.request().url()), feed = feedOf(u);
  w.asked.push(u.pathname + u.search);
  if (w.hold) await w.hold;
  const a = w.dead.has(feed) ? (w.how ?? 'says so') === 'says so' ? NOTHING[feed]?.() ?? null : w.how[feed] ?? null : ANSWERS[feed]?.(w) ?? null;
  await route.fulfill(a === null ? { status: 503, contentType: 'application/json', body: '{"error":"down"}' } : { contentType: 'application/json', body: JSON.stringify(a) }).catch(() => {});
  w.answered.add(feed);
}

/* ── what the page has to say ─────────────────────────────────────────── */

const N = (n) => Math.round(n).toLocaleString('en-US'), D = '—';
const some = (n, one) => `${n === null ? D : N(n)} ${one}${n === 1 ? '' : 's'}`;
const hhmm = (t) => new Date(t * 1000).toISOString().slice(11, 16);
const date = (t, year) => new Date(t * 1000).toUTCString().slice(5, year ? 16 : 11).replace(/^0/, '');
const unit = (n, all) => { const [by, name, places] = all.find(([by]) => n >= by) ?? all.at(-1); return `${(n / by).toFixed(places)} ${name}`; };
const bytes = (n) => unit(n, [[1e9, 'GB', 1], [1e6, 'MB', 1], [1e3, 'kB', 1]]), limit = (n) => bytes(n).replace('.0 ', ' ');
const words = (n) => (n < 1e6 ? N(n) : unit(n, [[1e12, 'trillion', 2], [1e9, 'billion', 0], [1e6, 'million', 0]]));
const dollars = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = (usd) => { const c = Math.round(usd * 1000) / 10; return usd < 0.0005 ? 'Less than 0.1 cents' : usd >= 0.995 ? `About $${dollars(usd)}` : `About ${c} cent${c === 1 ? '' : 's'}`; };

/** The blocks that the page can know, each with the time since the one before it. */
function dayOf(w) {
  const on = (f) => !w.dead.has(f), list = on('blocks') ? w.all.slice(0, w.known.list).slice(-100) : [], own = on('blockrecord') ? rows(w, 720) : [];
  const all = [...new Map([...own, ...list].map((b) => [b.h, b])).values()].filter((b) => !list.length || b.h <= list.at(-1).h).sort((a, b) => a.h - b.h);
  return all.map((b, i) => ({ ...b, hashed: list.includes(b), wait: all[i - 1]?.h === b.h - 1 ? b.t - all[i - 1].t : null })).slice(-720);
}
const feesOf = (w, last) => (w.dead.has('blockfees') ? [] : rows(w, 240, w.late.fees).filter((b) => !last || b.h <= last.h).slice(-240));
/** Who found it, as sure as that is: [mark, pool], and whether nobody has looked yet. A key proves it alone. For the rest the lists have to know this block, and not another one at its height. */
function finder(w, b) {
  const [how, id] = b.who, has = (late) => rows(w, 240, late).some((x) => x.h === b.h), lists = !w.dead.has('lists'), looked = has(w.late.names) && (how === V || !lists || (has(w.late.lists) && !(how === 'other' && b.hashed)));
  const pool = [...REGISTRY, ...POOL_LISTS, { id: 'p2pool', name: 'P2Pool', source: 'https://p2pool.io' }].find((p) => p.id === id);
  return !looked || !(how === V || (lists && [S, L, 'other'].includes(how))) ? ['none', null, !looked] : [how === V || how === S ? 'proven' : 'claimed', { ...pool, page: pool.source ?? `https://${pool.site}` }, false];
}

const PHRASES = {
  most: 'which is what most of them pay', short: 'The rest of the day is not on our record right now.', holes: 'or one that our record has missed', i2p: 'behind Tor or in I2P', part: 'A part of the list was missing', bad: 'of its lines could not be read',
  list: 'from the list of the newest blocks', own: 'from our own record', silent: 'Our own record does not answer right now.', gone: 'The list does not answer right now.', wait: 'Not read yet.', half: 'rounded up', shut: 'this node does not say', ends: 'blocks up to #', lists: 'The pools’ lists do not answer right now',
};
const at = (n, rest) => rest.split(', ').map((r) => `.wrap > section:nth-of-type(${n}) ${r}`).join(', ');
/** Every place with something live. Where `say` gives a list, the words have to be the same; where it gives a sentence, its figures, each with the word after it. */
const PLACES = {
  lede: '.lede', newest: '.core b, .core i', busiest: '[data-pin=busiest] :is(b, p)', around: '[data-pin=nodes] :is(b, p)', longest: '[data-pin=wait] :is(b, p)', now: '.now :is(b, p)',
  waits: at(1, '.figs2 b'), room: at(2, '.sh p, .sh .src'), lines: '.cv-room .on', 'who found': at(3, 'h2, .mk li, .src'), pools: '.pools li', work: '.work', cost: at(5, '.big'), 'what it costs': at(5, '.lead, .src'), levels: '.levels li',
  census: at(6, '.of, .figs2 b'), 'list of nodes': at(6, '.src'), latest: '.tb1 tbody td', node: '.nodecard dd', empty: '.nil',
};
/** What has a figure in it and is no figure of a feed. */
const FIXED = ['6 h ago', '12 h ago', '18 h ago', 'the target, 2 min', 'Since 2014', 'Last 24 hours', 'The site’s own node, with its peers and its own view of the network, comes with V8.'];

function say(w) {
  const on = (f) => !w.dead.has(f), day = dayOf(w), last = day.at(-1) ?? null, tx = sum(day, (b) => b.tx), net = on('network') ? w.net : null, since = (f) => w.old[f] && `${w.old[f]} UTC`, of = (f, words) => (w.old[f] ? `as of ${since(f)}` : words);
  const waits = day.flatMap((b) => (b.wait === null ? [] : [b.wait])).sort((a, b) => a - b), top = (of) => day.reduce((a, b) => ((of(b) ?? 0) > (a ? of(a) : 0) ? b : a), null);
  const busiest = top((b) => b.tx), longest = top((b) => b.wait), hours = last && (last.t - day[0].t) / 3600, holes = last ? last.h - day[0].h + 1 - day.length : 0;
  const grain = [1, 2, 5, 10, 20].find((m) => tx / m <= 150_000), silent = `${D} ${PHRASES.silent}`, empty = [];
  const c = on('nodes') ? w.census : null, sky = c?.split, hidden = sky ? sky.tor + sky.i2p : null;
  const fees = feesOf(w, last), paid = [0, 1, 2, 3].map((i) => sum(fees, (b) => b.n4[i])), ntx = sum(paid, (x) => x), each = ntx ? sum(fees, (b) => sum(b.b4, (x) => x)) / ntx : null, behind = fees.length && last && last.h - fees.at(-1).h > 15;
  const level = on('fees') || on('network') ? w.tiers : fees.length ? w.tiers.map((t) => t * 3) : null, usd = on('coingecko') ? w.price : null, xmr = each && level ? (each * level[0]) / 1e12 : null;
  const named = on('blockattr') ? day.slice(-240).filter((b) => rows(w, 240, w.late.names)[0].h <= b.h).map((b) => finder(w, b)) : [], pools = new Map();
  for (const [mark, pool] of named) { const p = pools.get(pool?.id) ?? { pool, n: 0, proven: 0, claimed: 0, none: 0 }; p.n++; p[mark]++; pools.set(pool?.id, p); }
  const shares = [...pools.values()].sort((a, b) => !a.pool - !b.pool || b.n - a.n || (a.pool.name < b.pool.name ? -1 : 1));
  const years = on('chainrecord') ? past(w) : null, times = [22, 88, 352].length && level?.map((t) => { const n = t / 1000; return n >= 100 ? N(n) : String(Math.round(n * 10) / 10); });
  if (!last) empty.push(silent, silent);
  if (!named.length) empty.push(silent);
  if (!years) empty.push(silent);
  if (!fees.length) empty.push(silent);
  if (!c) empty.push(...many(2, `${D} ${PHRASES.gone}`)); else for (const n of [sky.clear, sky.tor]) if (!n) empty.push('');
  const stands = {
    most: ntx > 0 && paid[0] * 2 > ntx, short: hours !== null && hours < 20 && day.length < 720, holes: holes > 0, i2p: sky?.i2p > 0, part: c && (w.nodes.clear === undefined || w.nodes.onion === undefined), bad: c?.counts.excluded > 0, list: last && !on('blockrecord'), own: !last || on('blockrecord'),
    silent: empty.includes(silent), gone: !c, wait: false, half: net && !net.version && !w.old.network, shut: net && !net.version, ends: behind, lists: named.length > 0 && !on('lists'),
  };
  return {
    lede: `${some(last && day.length, 'block')} and ${some(last && tx, 'payment')}. ${grain > 1 ? some(grain, 'payment') : ''}`,
    newest: last ? [`#${N(last.h)}`, `${some(last.tx, 'payment')}, ${hhmm(last.t)} UTC`] : [D, `${D} payments`],
    busiest: [some(busiest && busiest.tx, 'payment'), busiest ? `Block #${N(busiest.h)}, at ${hhmm(busiest.t)} UTC.` : `Block ${D}`],
    around: [some(c && sky.total, 'public node'), hidden === 0 ? 'One light each.' : `One light each, violet for the ${hidden === null ? D : N(hidden)} behind Tor${sky?.i2p ? ' or in I2P' : ''}.`],
    longest: [longest ? (longest.wait < 60 ? `${longest.wait} s` : `${Math.floor(longest.wait / 60)} min ${longest.wait % 60} s`) : D, `A gap in the ring is time in which nobody found a block${holes ? `, or one that our record has missed: ${N(holes)}` : ''}.`],
    now: [
      net ? unit(net.difficulty / net.target_seconds, [[1e9, 'GH/s', 2]]) : D, of('network', 'worked out, not measured'), net ? unit(net.difficulty, [[1e12, 'T', 2], [1e9, 'G', 1]]) : D, of('network', 'changes with every block'),
      some(on('mempool') ? w.pool.all ?? w.pool.listed : null, 'payment'), of('mempool', on('mempool') ? bytes(w.pool.buckets ? sum(w.pool.buckets, (b) => b) : w.pool.listed * w.pool.bytes) : D),
      net ? N(net.tx_count_total) : D, of('network', ''), net ? bytes(net.database_size) : D, of('network', `as this node keeps it${net && !net.version ? ', rounded up' : ''}`), on('upgrade') && w.up ? w.up.label : FORK.label, 'FCMP++',
    ],
    waits: last && waits.length ? [`${N(sum(waits, (x) => x) / waits.length)} s`, `${N(waits[waits.length >> 1])} s`, N(waits.filter((s) => s < 60).length), N(waits.filter((s) => s >= 600).length)] : [D, D, last ? '0' : D, last ? '0' : D],
    room: `Up to ${net ? limit(net.block_weight_median) : D} a miner ${Math.round(hours) === 1 ? '' : `${last ? Math.round(hours) : D} hours,`} ${since('blockrecord') ?? ''}`,
    lines: [`the most a block could be today, ${net ? limit(net.block_weight_limit) : D}`, `free up to here, ${net ? limit(net.block_weight_median) : D}`],
    'who found': `${named.length > 1 ? named.length : ''} ${!named.length ? D : on('lists') ? named.filter(([, , open]) => open).length : ''}. ${since('blockattr') ?? ''}, ${since('lists') ?? ''}`,
    pools: shares.map((p) => [p.pool?.name ?? 'Not known', p.n, ['proven', 'claimed'].filter((m) => p[m]).map((m) => (p[m] < p.n ? `${p[m]} ${m}` : m)).join(', ')].join(' ').trim()),
    work: `It was ${years ? `${words(years[0][1])} on ${date(years[0][0], true)} and` : `${D} and`} stands at ${last ? words(last.d) : years ? words(years.at(-1)[1]) : D} ${last || years ? '' : 'today'}`,
    cost: [xmr !== null && usd !== null ? cents(xmr * usd) : D],
    'what it costs': `A payment of ${each ? N(each) : D} bytes, ${fees.length ? some(fees.length, 'block') : ''} ${behind ? `up to #${N(fees.at(-1).h)}` : ''}, ${ntx && grainOf(paid) > 10 ? `${grainOf(paid)} payments` : ''}. ${xmr === null ? D : xmr >= 0.001 ? xmr.toFixed(4) : xmr.toFixed(7)} XMR, at ${usd === null ? D : `$${dollars(usd)}`} for one ${usd === null ? '' : since('coingecko') ?? `${hhmm(w.clock)} UTC`} ${since('blockfees') ?? ''}`,
    levels: ['Slow', 'Normal', 'Fast', 'Fastest'].map((l, i) => `${l} ${some(fees.length ? paid[i] : null, 'payment')} ${times ? times[i] : D} nXMR a byte or more`),
    census: [...[['Open internet', sky?.clear], ['Tor', sky?.tor], ...(sky?.i2p ? [['I2P', sky.i2p]] : [])].map(([t, n]) => `${t}, ${n == null ? D : N(n)}`), ...[c?.counts.reachable, c && c.counts.seen - c.counts.reachable, sky?.clear, sky?.tor, ...(sky?.i2p ? [sky.i2p] : [])].map((n) => (n == null ? D : N(n)))],
    'list of nodes': c ? `read ${date(Date.parse(c.sampledAt) / 1000)}, ${c.sampledAt.slice(11, 16)} UTC ${c.counts.excluded ? `${c.counts.excluded} of` : ''}` : `read ${D}`,
    latest: last ? day.slice(-10).reverse().flatMap((b) => { const [mark, pool, open] = finder(w, b); return [N(b.h), b.hashed ? `${b.hash.slice(0, 8)}…${b.hash.slice(-6)}` : D, N(b.tx), bytes(b.size), `${(b.reward / 1e12).toFixed(4)} XMR`, !on('blockattr') ? D : pool ? `${pool.name}, ${mark}` : open ? 'Not looked at yet' : 'Not known', hhmm(b.t)]; }) : many(7, D),
    node: net ? [`${net.nettype}, protocol version ${net.major_version}${net.version ? `, software ${net.version}` : ''}`, net.synchronized ? 'yes' : 'no', `${limit(net.block_weight_median)} and ${limit(net.block_weight_limit)}`, net.version ? N(net.alt_blocks_count) : PHRASES.shut, `${net.randomx_seed_hash.slice(0, 12)}…${net.randomx_seed_hash.slice(-7)}`, `${hhmm(w.now + 9)} UTC`] : many(6, D),
    empty,
    labels: `Free up to ${net ? limit(net.block_weight_median) : D}, and ${net ? limit(net.block_weight_limit) : D} at most. since 2014; ${['Slow', 'Normal', 'Fast', 'Fastest'].map((l, i) => `${l} ${fees.length ? N(paid[i]) : D}`).join(', ')}; ${some(c && c.counts.seen, 'public node')}: Open internet ${c ? N(sky.clear) : D}, Tor ${c ? N(sky.tor) : D}${sky?.i2p ? `, I2P ${N(sky.i2p)}` : ''}`,
    sentences: Object.keys(PHRASES).filter((k) => stands[k]).map((k) => PHRASES[k]),
    rest: sky?.i2p ? FIXED.toSpliced(-1, 0, 'in I2P') : FIXED,
  };
}
/** One grain of the fee levels is so many payments that the highest stack has no more than 560. */
const grainOf = (paid) => [1, 2, 5, 10, 20, 50, 100, 200, 500].find((m) => Math.max(...paid) / m <= 560);

/** The page's own words at all those places, and whatever else on it has a figure. Runs in the page. */
const READ = ([PLACES, PHRASES]) => {
  const root = document.querySelector('.v7'), clean = (s) => s.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim(), out = {}, told = new Set(root.querySelectorAll('[data-fact]'));
  for (const [k, sel] of Object.entries(PLACES)) out[k] = [...root.querySelectorAll(sel)].map((e) => { told.add(e); return clean(e.innerText); });
  out.labels = [...root.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label'));
  out.sentences = PHRASES.filter((p) => clean(root.innerText).includes(p));
  const rest = new Set(), all = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = all.nextNode()); ) { let e = /[\d—]/.test(n.data) && n.parentElement; while (e && e !== root && !told.has(e)) e = e.parentElement; if (e === root) rest.add(clean(n.parentElement.innerText)); }
  out.rest = [...rest];
  return out;
};
const SAID = [PLACES, Object.values(PHRASES)];

const figures = (s) => s.replace(/\s+/g, ' ').replace(/[.,:;]+(?= |$)/g, ' |').match(/\S*[\d—]\S*(?: [^\s\d—|]+)?/g)?.map((f) => f.toLowerCase()) ?? [];
/** The places where the page says something else than its feeds. */
const wrong = (want, got) => Object.entries(want).flatMap(([k, a]) => {
  const [x, y] = Array.isArray(a) ? [a, got[k]] : [figures(a), figures(got[k].join(' ; '))], i = x.findIndex((v, i) => v !== y[i]);
  return i < 0 && y.length <= x.length ? [] : [`${k}: “${y[i < 0 ? x.length : i] ?? 'nothing'}” and not “${i < 0 ? 'nothing' : x[i]}”`];
});
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** These feeds have nothing new to say from now on, and a quarter of an hour goes by. Each timer has asked again before that, so no answer from before is still on its way. */
async function silence(page, w, feeds) {
  const asked = w.asked.length;
  w.old = Object.fromEntries(feeds.map((f) => [f, hhmm(w.clock)])); w.dead = new Set(feeds);
  while (!['blockrecord', 'tip', 'mempool', 'coingecko'].every((f) => w.asked.slice(asked).some((u) => feedOf(new URL(u, BASE)) === f))) await pause(20);
  await page.clock.setFixedTime((w.clock += 900) * 1000);
}
/** Waits until every feed has answered and the page says what it has to, twice in a row, and gives back what is still wrong. Before the last answer a text that fits proves nothing. */
async function settled(page, w, ms = 12_000) {
  for (let end = Date.now() + ms, fits = 0; ; await pause(100)) {
    const bad = [...wrong(say(w), await page.evaluate(READ, SAID)), ...EVERY.filter((f) => !w.answered.has(f)).map((f) => `${f} was not asked`)];
    fits = bad.length ? 0 : fits + 1;
    if (fits > 1 || Date.now() > end) return bad;
  }
}

/* ── opening it ───────────────────────────────────────────────────────── */

/** Runs before the page's own scripts. What is drawn is written down, and with `clock` a picture comes when `__step` says so. */
function watch({ fast, clock }) {
  if (fast) window.__XMR_TIER_MS__ = { fast: 250, chain: 250, record: 250, market: 250 };
  const wrap = (on, name, first) => { const was = on[name]; on[name] = function (...a) { first(this, a); return was.apply(this, a); }; };
  // the flat drawings: what each canvas shows, and how often each of them was drawn
  const C = CanvasRenderingContext2D.prototype, G = WebGL2RenderingContext.prototype, begin = ({ canvas: c }) => { const k = (c.className || c.parentElement?.className || '').split(' ')[0] + (c.parentElement?.className.match(/cv-\w+/)?.[0] ?? ''); c.__ops = []; window.__drawn[k] = (window.__drawn[k] ?? 0) + 1; };
  window.__drawn = {};
  wrap(C, 'clearRect', begin); wrap(C, 'setTransform', begin);
  for (const f of ['fillRect', 'arc']) wrap(C, f, (c, a) => c.canvas.__ops?.push([f, String(c.fillStyle), ...a]));
  for (const f of ['moveTo', 'lineTo']) wrap(C, f, (c, a) => c.canvas.__ops?.push([f, String(c.strokeStyle), ...a]));
  wrap(C, 'fillText', (c, a) => c.canvas.__ops?.push(['text', String(c.fillStyle), ...a, c.textAlign, parseFloat(c.font.match(/[\d.]+px/)), c.measureText(a[0]).width]));
  // the points of the moving picture, how often points were sent, and its camera
  window.__sent = 0; window.__points = [];
  wrap(G, 'bufferData', (g, [to, d]) => { if (to === g.ARRAY_BUFFER) { window.__points = [...window.__points.slice(-3), d]; window.__sent++; } });
  wrap(G, 'uniformMatrix4fv', (g, a) => { window.__cam = [...a[2]]; });
  if (clock) {
    const due = new Map();
    let id = 0, now = 0;
    window.requestAnimationFrame = (f) => { due.set(++id, f); return id; };
    window.cancelAnimationFrame = (i) => due.delete(i);
    window.__step = (ms) => { now += ms; const all = [...due.values()]; due.clear(); for (const f of all) f(now); };
  }
}

const { browser } = await launchChromium({ gl: true });

async function open(w, { width = 1440, height = width < 700 ? 844 : 900, clock = false, touch = false, js = true, fast = false } = {}) {
  w.census ??= await census(w);
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: clock ? 'no-preference' : 'reduce', hasTouch: touch, isMobile: touch, javaScriptEnabled: js });
  await ctx.route('**/api/**', (route) => serve(w, route));
  if (js) await ctx.addInitScript(watch, { fast, clock });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => w.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) w.errors.push(m.text()); });
  page.on('request', (r) => { if (/\/assets\/(engine|network-scene)-/.test(r.url())) w.engine = (w.engine ?? 0) + 1; });
  if (js && !clock) await page.clock.setFixedTime(w.clock * 1000);
  await page.goto(PAGE);
  return page;
}
/** An empty page, which can take a picture of another one apart. */
const table = await browser.newPage();
const until = (page, fn, arg, ms = 15_000) => page.waitForFunction(fn, arg, { timeout: ms, polling: 50 });

/** Goes down the page until each drawing has been seen and made: they are made when they are seen, and made anew for other data. */
const drawAll = (page) => page.evaluate(async () => {
  const main = document.querySelector('main'), top = main.scrollTop;
  for (const e of document.querySelectorAll('.v7 :is(.cv, .sun:not(.nil))')) { e.scrollIntoView({ block: 'center' }); while (!e.querySelector('canvas')?.__ops) await new Promise((r) => setTimeout(r, 25)); }
  main.scrollTop = top;
});

/** The letters over the picture with less than 4.5 to 1: their colour against the mean of what is behind each of them, read from the screen while they are not there. */
async function faint(page) {
  const css = await page.addStyleTag({ content: '[data-stage] * { -webkit-text-fill-color: transparent !important; transition: none !important; }' });
  const lines = await page.evaluate(() => {
    const all = document.createTreeWalker(document.querySelector('[data-stage]'), NodeFilter.SHOW_TEXT), r = document.createRange(), out = [];
    for (let n; (n = all.nextNode()); ) {
      const e = n.parentElement, s = getComputedStyle(e), px = parseFloat(s.fontSize);
      r.selectNodeContents(n);
      if (n.data.trim() && e.checkVisibility() && !e.closest('.sr-only')) for (const b of r.getClientRects()) out.push([n.data.trim(), s.color.match(/[\d.]+/g).map(Number), b.x, b.y + (b.height - px) / 2, b.width, px]);
    }
    return out;
  });
  const png = (await page.screenshot()).toString('base64');
  await css.evaluate((e) => e.remove());
  return table.evaluate(async ([png, lines]) => {
    const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), x = new OffscreenCanvas(i.width, i.height).getContext('2d', { willReadFrequently: true });
    x.drawImage(i, 0, 0);
    const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), sum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    return lines.map(([t, [r, g, b, a = 1], l, top, wide, px]) => [t, Math.min(...Array.from({ length: Math.max(1, Math.round(wide / px)) }, (_, k) => {
      const d = x.getImageData(l + k * px, top, px, px).data, back = [0, 1, 2].map((c) => { let m = 0; for (let j = c; j < d.length; j += 4) m += lin(d[j]); return m / (d.length / 4); });
      const [ink, ground] = [sum([r, g, b].map((v, c) => lin(v) * a + back[c] * (1 - a))), sum(back)];
      return Math.max(ink, ground) / Math.min(ink, ground);
    }))]).filter(([, ratio]) => ratio < 4.5).map(([t, ratio]) => `“${t.slice(0, 30)}” has ${ratio.toFixed(2)}`);
  }, [png, lines]);
}

/* ── the dial, in numbers ─────────────────────────────────────────────── */

const TAU = Math.PI * 2, ring = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];
/** At which angle a moment stands, when a turn is a day, or as long as the blocks took and ten minutes. */
const clockOf = (day) => { const last = day.at(-1).t, turn = Math.max(86_400, last - day[0].t + 600); return { turn, angle: (t) => (-(last - t) / turn) * TAU }; };
/** Where a camera sees a point, from 0 to 1 across and down. */
const seen = (m, [x, y, z]) => { const c = m[3] * x + m[7] * y + m[11] * z + m[15]; return [0.5 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / c / 2, 0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / c / 2]; };
/** How high a point is that stands at this angle and is seen so far down. */
const highAt = (m, a, r, down) => { const [x, , z] = ring(a, r, 0), k = 1 - 2 * down, up = m[1] * x + m[9] * z + m[13], w = m[3] * x + m[11] * z + m[15]; return (k * w - up) / (m[5] - k * m[7]); };
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The three rows in which the blocks stand, and where the pins point to: a little under the last grain. */
const row = (h) => 322 + ((h + 2) % 3) * 15, PIN = 334, UNDER = 2 / 2.05;
/** What a block's height is in each of the three views. Two grains make a row, or they fill the height evenly and the last one stands half a grain below its top. */
const full = (b) => (b.tx + 0.5) / (b.tx + 1), RISE = [(b) => b.tx >> 1, (b) => b.size * full(b), (b) => Math.max(0, b.wait ?? 0) * full(b)], VIEWS = ['Payments', 'Size', 'Waiting time'];
/** Whether so many heights are to each other as those values are. */
const alike = (high, value, off) => { const i = value.indexOf(Math.max(...value)); return high.every((y, j) => Math.abs(y - (value[j] / value[i]) * high[i]) <= off); };
const STILL = JSON.parse(readFileSync(new URL('./src/v7/network/stills/index.ts', import.meta.url), 'utf8').match(/addStills\((.+)\);/)[1].replace(/:s(\d)/g, ':$1')).network;

/* ── the questions, four at a time ────────────────────────────────────── */

const JOBS = [];
const part = (title, run) => JOBS.push({ title, run, said: [] });
const list = (a, n = 6) => a.slice(0, n).join('\n     ') + (a.length > n ? `\n     and ${a.length - n} more` : '');
const EVERY = Object.keys(ANSWERS), silent = (o, dead = EVERY) => Object.assign(world(o), { dead: new Set(dead) });

for (const [name, o] of [['a day with a gap', DAY_A], ['another day', DAY_B], ['one of each', DAY_ONE], ['a fast day', DAY_FAST], ['a full and slow day', DAY_FULL]]) part('What it says', async (ok, open) => {
  const w = world(o), page = await open(w), bad = await settled(page, w);
  ok(!bad.length && !w.errors.length, `${name}: at every place stands what its feed says, and nothing else on the page is a figure`, list([...bad, ...w.errors]));
  if (o !== DAY_A) return;
  const asked = OWN.map((f) => w.asked.filter((u) => feedOf(new URL(u, BASE)) === f).length);
  ok(asked.every((n) => n === 1), 'each of its own feeds is asked once', `${OWN} ${asked}`);
});

part('When feeds are silent', async (ok, open) => {
  const w = silent(DAY_A), page = await open(w, { fast: true }), bad = await settled(page, w);
  ok(!bad.length && !w.errors.length, 'all of them: an em-dash at every place, and the sentences still hold', list([...bad, ...w.errors]));
});
part('When feeds are silent', async (ok, open) => {
  const w = Object.assign(silent(DAY_A), { how: {
    blockrecord: { status: 'live', rows: 7 }, blockfees: { status: 'live', fields: null, rows: [[1, 2]] }, blockattr: [], chainrecord: { status: 'live', daily: 'x' }, nodes: { status: 'live', counts: {}, split: null }, upgrade: { status: 'live', facts: { schema: 1, checkedAt: '2099-01-01T00:00:00Z', fork: 7 } },
    network: {}, blocks: {}, mempool: { pool_list: 'unavailable' }, fees: {}, tip: {}, coingecko: { status: 'unavailable' },
  } });
  const page = await open(w, { fast: true }), bad = await settled(page, w);
  ok(!bad.length && !w.errors.length, 'an answer that makes no sense is no answer', list([...bad, ...w.errors]));
});
for (const f of [...EVERY, 'lists']) part('When feeds are silent', async (ok, open) => {
  const w = silent(DAY_B, [f]), page = await open(w, { fast: true }), bad = await settled(page, w);
  ok(!bad.length && !w.errors.length, `only ${f === 'lists' ? 'the pools’ own lists' : f}: what it feeds is an em-dash or comes from another feed, and the rest stands`, list([...bad, ...w.errors]));
  if (f !== 'blockrecord') return;
  await page.getByRole('button', { name: 'Last 24 hours' }).click();
  const text = await page.locator('.work').innerText();
  ok(text.endsWith(PHRASES.short), 'and “Last 24 hours” says that the rest of them is missing', text);
});
for (const f of ['network', 'mempool', 'coingecko', 'blockrecord', 'blockfees', 'blockattr', 'lists']) part('When feeds are silent', async (ok, open) => {
  const w = world(DAY_A), page = await open(w, { fast: true }), first = await settled(page, w);
  // without the word that the tip is where it was, the network is asked each time
  await silence(page, w, f === 'network' ? [f, 'tip'] : [f]);
  const bad = await settled(page, { ...w, dead: new Set() });
  ok(!first.length && !bad.length, `only ${f === 'lists' ? 'the pools’ own lists' : f}, after a good answer: its last figures stay and say from when they are, and the others go on`, list([...first, ...bad]));
});
part('When feeds are silent', async (ok, open) => {
  const w = world(DAY_A);
  let answer;
  w.hold = new Promise((r) => { answer = r; });
  const page = await open(w, { fast: true });
  await until(page, () => document.querySelectorAll('.v7 .nil').length === 7);
  const text = await page.evaluate(() => [...document.querySelectorAll('.v7 .nil')].map((e) => e.innerText.replace(/\s+/g, ' ')));
  ok(text.every((t) => t === `${D} ${PHRASES.wait}`), 'while nothing has answered yet it says so, and not that something is silent', text.join(' ; '));
  answer(); w.hold = null;
  const first = await settled(page, w);
  w.how = {}; // no answer at all, where the feeds alone say that they have none
  await silence(page, w, EVERY);
  const bad = await settled(page, { ...w, dead: new Set() });
  ok(!first.length && !bad.length, 'once all fall silent the last good figures stay, with the time from which they are', list([...first, ...bad]));
  ok(await page.locator('.degraded-banner[data-kind=degraded]').isVisible(), 'and the site says that they are old');
});

for (const width of [390, 1440]) part('Without a script', async (ok, open) => {
  const w = silent(DAY_A), [bare, full] = await Promise.all([open(w, { width, js: false }), open(w, { width, fast: true })]);
  await settled(full, w);
  const text = (p) => p.evaluate(() => document.querySelector('.v7').innerText.replace(/(Our own record|The list) does not answer right now\./g, 'Not read yet.').split('\n').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean));
  const [a, b] = await Promise.all([text(bare), text(full)]), i = b.findIndex((s, i) => s !== a[i]);
  ok(a.length > 90 && a.length === b.length && i < 0, `${width} px: every line of the page is in the file, ${a.length} of them`, `“${a[i]}” and not “${b[i]}”`);
  const found = await bare.evaluate(() => {
    const root = document.querySelector('.v7'), at = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), unseen = [];
    for (let n; (n = at.nextNode()); ) if (n.data.trim() && !n.parentElement.closest('.tags, .sr-only') && !n.parentElement.checkVisibility({ opacityProperty: true, visibilityProperty: true })) unseen.push(n.data);
    return { unseen, h1: [...document.querySelectorAll('h1')].map((h) => h.id), tables: [...root.querySelectorAll('table')].map((t) => [t.tHead.querySelectorAll('th').length, t.tBodies[0].querySelectorAll('td').length].join()) };
  });
  ok(!found.unseen.length && found.h1.join() === 'page-title' && found.tables.join(' ') === '7,7', `${width} px: nothing of it is hidden, the table has its head and a row, and there is one title`, JSON.stringify(found));
  if (width < 700) return;
  const facts = await bare.evaluate(() => [...document.querySelectorAll('.v7 [data-fact]')].map((e) => [e.dataset.fact, /\b20\d\d\b/.test(e.innerText), [...e.querySelectorAll('a')].map((a) => a.href).join()]));
  ok(facts.map((f) => f[0]).join() === 'target,free,asics,randomx' && facts.every(([, year, to]) => year && /^https:\/\/[^,]+$/.test(to)), `each of the ${facts.length} fixed facts has its year and one link`, JSON.stringify(facts));
  const links = await bare.evaluate(() => [...document.querySelectorAll('.v7 a[href^="http"]')].map((a) => [a.href, a.rel])), G = 'https://github.com/monero-project/monero';
  const need = [`${G}/blob/master/src/cryptonote_config.h`, 'https://www.getmonero.org/resources/moneropedia/scalability.html', `${G}#scheduled-softwarenetwork-upgrades`, 'https://monero.fail/'];
  ok(need.every((n) => links.some(([to]) => to === n)) && links.every(([to, rel]) => to.startsWith('https:') && rel === 'noopener noreferrer'), 'the four sources are there, and no link tells where the reader came from', JSON.stringify(links));
});

/** The moving picture of a page whose clock is the gate's. */
function picture(page) {
  const step = (n, ms) => page.evaluate(([n, ms]) => { for (let i = 0; i < n; i++) window.__step(ms); }, [n, ms]);
  /** The time stands still until the points of so many blocks are on the card. */
  const built = async (n) => { for (const end = Date.now() + 25_000; Date.now() < end; await pause(40)) { await step(1, 0); if ((await marks()).filter((m) => m.state < 2).length === n) return; } throw new Error(`no picture of ${n} blocks`); };
  /** Each block among the points: whether it stands, comes or goes, its angle, how many grains, how far off the farthest is, and its three heights. */
  const marks = () => page.evaluate(() => {
    const [P, Q, , K] = window.__points, by = new Map();
    if (K && document.querySelector('[data-stage] canvas.on')) for (let i = 0; i < K.length / 4; i++) if (K[i * 4] === 0) {
      const state = Math.floor(K[i * 4 + 1]), a = K[i * 4 + 2], m = by.get(state + a) ?? { state, a, n: 0, off: 0, high: [0, 0, 0] };
      by.set(state + a, m); m.n++;
      const e = Math.atan2(P[i * 3], -P[i * 3 + 2]) - a; m.off = Math.max(m.off, Math.abs(Math.atan2(Math.sin(e), Math.cos(e))));
      m.high = m.high.map((y, j) => Math.max(y, Q[i * 3 + j]));
    }
    return [...by.values()].sort((x, y) => x.a - y.a);
  });
  return { step, built, marks };
}

part('The moving picture', async (ok, open) => {
  const w = world(DAY_A), page = await open(w, { width: 1100, height: 760, clock: true, fast: true }), { step, built, marks } = picture(page);
  const look = () => page.evaluate(() => ({ cam: window.__cam, box: ['clientWidth', 'clientHeight'].map((k) => document.querySelector('[data-stage] .live')[k]), pins: Object.fromEntries([...document.querySelectorAll('[data-pin]')].map((p, i) => [p.dataset.pin, ['cx', 'cy'].map((k) => +document.querySelectorAll('.leads circle')[i].getAttribute(k))])), at: Object.fromEntries([...document.querySelectorAll('[data-at]')].map((e) => [e.dataset.at, e.style.transform.match(/-?[\d.]+/g).map(Number)])) }));
  /** The brightest pixel of the picture round some points of it: a grain, where there is one. */
  const light = (at) => page.evaluate((at) => {
    const c = document.querySelector('[data-stage] canvas.on'), k = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }), x = k.getContext('2d', { willReadFrequently: true });
    x.drawImage(c, 0, 0);
    return at.map(([l, t]) => { const d = x.getImageData(Math.round(l * c.width) - 2, Math.round(t * c.height) - 2, 5, 5).data; let most = 0; for (let i = 0; i < d.length; i += 4) most = Math.max(most, (d[i] + d[i + 1] + d[i + 2]) / 3); return most; });
  }, at);

  await built(720); await step(12, 400);
  let day = dayOf(w), { turn, angle } = clockOf(day), all = await marks();
  const sorted = [...day].sort((a, b) => a.t - b.t), minute = TAU / (turn / 60);
  const off = sorted.findIndex((b, i) => all[i].n !== b.tx + 1 || Math.abs(all[i].a - angle(b.t)) > minute / 60 || all[i].off > minute / 2);
  ok(off < 0, 'a block of the record is a column of its own, 720 in all, at its minute, with a grain for each payment', JSON.stringify([sorted[off]?.h, all[off]]));

  // the foot of the ring from 70 minutes before that block to 30 after it: is a minute with a block in it lighter than those of the gap?
  const { cam, box, pins } = await look(), long = day.find((b) => b.wait === 2400), lanes = [322, 337, 352], minutes = Array.from({ length: 101 }, (_, i) => long.t + (i - 70) * 60);
  const around = await light(minutes.flatMap((t) => lanes.map((r) => seen(cam, ring(angle(t), r, 4))))).then((l) => minutes.map((_, i) => Math.max(...l.slice(i * 3, i * 3 + 3))));
  const gap = around.filter((_, i) => minutes[i] > long.t - 2280 && minutes[i] < long.t - 120), filled = around.filter((_, i) => day.some((b) => Math.abs(b.t - minutes[i]) <= 30));
  ok(gap.length > 30 && filled.length > 15 && Math.max(...gap) < Math.min(...filled) * 0.85, 'the 40 minutes without a block are a dark gap in the ring', `minute by minute: ${around.map((l, i) => `${filled.includes(l) ? '*' : ''}${Math.round(l)}`)}`);

  const spot = (p) => p.map((v, i) => v * box[i]), tops = Object.fromEntries(all.map((m, i) => [sorted[i].h, m.high])), bad = [];
  const busy = day.reduce((a, b) => (b.tx > a.tx ? b : a));
  for (const [i, name] of VIEWS.entries()) {
    if (i) { await page.getByRole('button', { name, exact: true }).click(); await step(8, 400); }
    const now = i ? await look() : { cam, pins }, most = day.reduce((a, b) => (RISE[i](b) > RISE[i](a) ? b : a)), y = tops[most.h][i], column = (f) => seen(now.cam, ring(angle(most.t), row(most.h), y * f + 2)), [lit, dark] = await light([column(0.93), column(1.09)]);
    if (!alike(day.map((b) => tops[b.h][i]), day.map(RISE[i]), 2.1)) bad.push(`${name}: the heights are not the feed’s`);
    if (!(lit > dark * 2)) bad.push(`${name}: the highest column does not end there: ${Math.round(lit)} under it and ${Math.round(dark)} over it`);
    if (far(now.pins.busiest, spot(seen(now.cam, ring(angle(busy.t), PIN, tops[busy.h][i] * UNDER)))) > 2) bad.push(`${name}: the mark is not on the busiest block`);
  }
  ok(!bad.length, 'in the three views a column is as high as its payments, its size and its wait, and the mark stays on the busiest one', bad.join('\n     '));

  // the same page goes on, with a block that has more payments than any, and with one after 52 minutes of nothing
  await page.getByRole('button', { name: 'Payments', exact: true }).click(); await step(8, 400);
  await page.evaluate(() => {
    window.__shot = () => { const c = document.querySelector('[data-stage] canvas.on'), k = Object.assign(document.createElement('canvas'), { width: 550, height: 380 }), x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 550, 380); return x.getImageData(0, 0, 550, 380).data; };
    window.__moved = (ms) => { const a = window.__was; window.__step(ms); const b = (window.__was = window.__shot()); let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / (a.length / 4); };
    window.__was = window.__shot();
  });
  const usual = await page.evaluate(() => [16, 16, 16].map(window.__moved)), sent = () => page.evaluate(() => window.__sent / 4), builds = [], asked = () => w.asked.filter((u) => u.includes('src=blockrecord')).length;
  /** The recorder has it first, and the page waits for the list. */
  const comes = async (n) => {
    const had = await sent(), heard = asked();
    w.known.record = n;
    for (let i = 0; i < 100 && asked() < heard + 3; i++) await pause(50);
    w.known.list = n;
    for (let i = 0; i < 200 && (await sent()) === had; i++) await pause(50);
    const more = asked();
    for (let i = 0; i < 100 && asked() < more + 2; i++) await pause(50);
    builds.push((await sent()) - had);
  };
  await comes(721);
  const first = await page.evaluate(() => window.__moved(16));
  day = dayOf(w); ({ turn, angle } = clockOf(day));
  const next = (await marks()).filter((m) => m.state < 2);
  ok(builds[0] === 1 && next.length === 720 && next.at(-1).n === 334 && next.at(-1).a === 0, 'a new block: the points are built once, with it at the top and without the oldest one', `${builds} times, ${next.length} blocks`);
  ok(first < Math.max(...usual) * 1.6, 'and the picture goes on from where it was, though it is the highest now', `${first.toFixed(2)} of change, and ${usual.map((u) => u.toFixed(2))} before it`);
  await step(8, 400);
  const one = await look(), high = (await marks()).at(-1).high[0] * UNDER, misses = (l, name, p) => (far(l.pins[name], seen(l.cam, p).map((v, i) => v * box[i])) > 2 ? [name] : []);
  const lost = [...misses(one, 'busiest', ring(0, PIN, high)), ...misses(one, 'wait', ring(angle(long.t - 1200), PIN, 4))];
  await comes(722); await step(8, 400);
  day = dayOf(w); ({ turn, angle } = clockOf(day));
  const two = await look();
  lost.push(...misses(two, 'busiest', ring(angle(day.at(-2).t), PIN, high)), ...misses(two, 'wait', ring(angle(day.at(-1).t - 1560), PIN, 4)));
  ok(!lost.length, 'the marks of the busiest one and of the longest wait go with their blocks, and to a new one that is more', lost.join());
  ok(w.engine === 2 && !w.errors.length, 'engine and scene were fetched once, and nothing went wrong', JSON.stringify([w.engine, w.errors]));
});

part('The day without motion', async (ok, open) => {
  const w = world({ ...DAY_A, late: { names: 2, lists: 6 } }), page = await open(w), day = dayOf(w), { angle, turn } = clockOf(day), bad = [];
  /** The drawing with all that the feeds have in it, once it is another one than that. Who found a block is thirteen dots round it, and none where nobody has looked yet. */
  const looked = day.slice(-240).filter((b) => !finder(w, b)[2]).length, marks = sum(day, (b) => b.tx + 1) + 2 * (w.nodes.clear + w.nodes.onion) + 13 * looked, look = (was) => until(page, ([marks, was]) => {
    const c = document.querySelector('.flat.up'), dots = c?.__ops?.filter((o) => o[0] === 'fillRect') ?? [], key = dots.slice(0, 999).map((o) => o[3]).join(), b = document.querySelector('[data-stage] .live');
    return dots.length === marks && key !== was && { key, ops: c.__ops, box: [b.clientWidth, b.clientHeight], at: Object.fromEntries([...document.querySelectorAll('[data-at]')].map((e) => [e.dataset.at, e.style.transform.match(/-?[\d.]+/g).map(Number)])) };
  }, [marks, was]).then((got) => got.jsonValue());
  let now = await look('');
  // the still covers its stage, and what is drawn on it goes by its camera
  const size = [STILL.wide.w, STILL.wide.h], zoom = Math.max(...now.box.map((v, i) => v / size[i])), spot = (p) => seen(STILL.wide.M, p).map((v, i) => now.box[i] / 2 + (v - 0.5) * size[i] * zoom), down = (y) => 0.5 + (y - now.box[1] / 2) / size[1] / zoom;
  const stacks = () => { let i = 0; const dots = now.ops.filter(([f]) => f === 'fillRect').map(([, , x, y, a]) => [x + a / 2, y + a / 2]); return day.map((b) => dots.slice(i, (i += b.tx + 1))); };
  const lost = stacks().findIndex((dots, i) => dots.length !== day[i].tx + 1 || dots.slice(0, 2).some((d, j) => far(d, spot(ring(angle(day[i].t), row(day[i].h) + (j - 0.5) * 5.4, 2))) > 0.5));
  ok(lost < 0, 'each of the 720 blocks is drawn on the still at its minute, with a mark for each payment', `block ${day[lost]?.h}`);
  const [o, ...hours] = [ring(0, 0, 0), ...[6, 12, 18].map((h) => ring((-h * 3600 * TAU) / turn, 440, 0))].map(spot);
  const away = hours.map((p, i) => { const l = now.at[`h${(i + 1) * 6}`]; return Math.abs((p[0] - o[0]) * (l[1] - o[1]) - (p[1] - o[1]) * (l[0] - o[0])) / far(p, o); });
  ok(away.every((d) => d < 2), 'and “6 h ago”, “12 h ago” and “18 h ago” stand at their hours', `${away.map((d) => d.toFixed(1))} px beside them`);
  const busy = day.reduce((a, b) => (b.tx > a.tx ? b : a)), long = day.reduce((a, b) => (b.wait > a.wait ? b : a)), five = [busy, long, day[90], day[333], day[640]];
  for (const [i, name] of VIEWS.entries()) {
    if (i) { await page.getByRole('button', { name, exact: true }).click(); now = await look(now.key); }
    const all = stacks(), high = five.map((b) => highAt(STILL.wide.M, angle(b.t), row(b.h) + ((b.tx % 2) - 0.5) * 5.4, down(all[day.indexOf(b)].at(-1)[1])) - 2);
    if (!alike(high, five.map(RISE[i]), i ? 0.3 : 0.1)) bad.push(`${name}: ${high.map((y) => y.toFixed(1))} for ${five.map(RISE[i]).map(Math.round)}`);
    const pins = now.ops.filter((op) => op[0] === 'arc').map((op) => [op[2], op[3]]);
    if (far(pins[0], spot(ring(angle(busy.t), PIN, high[0] * UNDER))) > 1 || far(pins[2], spot(ring(angle(long.t - 1200), PIN, 4))) > 1) bad.push(`${name}: a mark is not at its block`);
  }
  ok(!bad.length, 'the three views can be reached, and five blocks are as high in them as their payments, size and wait', bad.join('\n     '));
  ok(!w.engine, 'and neither engine nor scene is fetched');
});

for (const [who, first, then, inside] of [['the recorder', 'record', 'list', '.tb1'], ['the list', 'list', 'record', '.pools']]) part('A new block', async (ok, open) => {
  const w = world(DAY_A), page = await open(w, { fast: true }), start = await settled(page, w), said = [];
  await drawAll(page);
  await page.evaluate(`window.__read = () => (${READ})(${JSON.stringify(SAID)})`);
  await page.evaluate(() => {
    let was = window.__read();
    window.__log = [];
    new MutationObserver(() => { const now = window.__read(), moved = Object.keys(now).filter((k) => JSON.stringify(now[k]) !== JSON.stringify(was[k])); was = now; if (moved.length) window.__log.push(moved.join()); }).observe(document.querySelector('.v7'), { subtree: true, childList: true, characterData: true, attributes: true });
  });
  const asked = () => w.asked.filter((u) => u.includes('src=blockrecord')).length, ticks = async (n) => { for (const to = asked() + n; asked() < to; ) await pause(40); };
  const drawn = () => page.evaluate(() => ({ ...window.__drawn })), idle = await drawn(); await ticks(3);
  const quiet = JSON.stringify(await drawn()) === JSON.stringify(idle);
  for (const f of [first, then]) {
    const a = say(w), had = await drawn();
    w.known[f] = 721;
    const b = say(w), due = Object.keys(b).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).join(), bad = await settled(page, w);
    await ticks(3); await drawAll(page);
    const log = await page.evaluate(() => window.__log.splice(0)), now = await drawn(), more = Object.keys(now).map((k) => [k, now[k] - had[k]]);
    if (bad.length || log.join(' then ') !== due) said.push(`${f}: ${log.join(' then ') || 'nothing'} changed, and not ${due || 'nothing'} at once`, ...bad);
    if (more.some(([, n]) => n > 1) || (due.includes('waits') && more.some(([k, n]) => /flat|wait|room/.test(k) && n !== 1))) said.push(`${f}: drawn so often: ${more.map((m) => m.join(' ')).join(', ')}`);
    if (f === 'list' && !['lede', 'newest', 'busiest', 'waits', 'pools', 'latest'].every((k) => due.includes(k))) said.push(`the test block changes only ${due}`);
  }
  ok(!start.length && !said.length && quiet, `${who} has it first: marks, list and counts change in one step, each drawing is made once, and none without a block`, list([...start, ...said, ...(quiet ? [] : ['drawn again without a block'])]));

  // the next one comes while somebody reads
  const row1 = () => page.evaluate((s) => document.querySelector(`${s} :is(tbody tr, li)`).innerText + document.querySelector('.pools').innerText.length, inside);
  await page.locator(`${inside} a`).first().focus();
  const place = () => page.evaluate(() => JSON.stringify([document.querySelector('main').scrollTop, ...[...document.querySelectorAll('.wrap > *')].map((e) => { const b = e.getBoundingClientRect(); return [b.top, b.height]; })])), [before, was] = [await row1(), await place()];
  const text = () => page.evaluate((s) => document.querySelector(s).innerText, inside), read = await text();
  w.known.list = w.known.record = 722;
  await until(page, (h) => document.querySelector('.core b').textContent === h, `#${N(w.all[721].h)}`);
  await ticks(2);
  const held = (await text()) === read, still = (await place()) === was;
  await page.evaluate(() => document.activeElement.blur());
  const bad = await settled(page, w);
  ok(before && held && still && !bad.length, `while the keyboard is in ${inside === '.tb1' ? 'the list of blocks' : 'the list of pools'} its rows stay, nothing moves its place, and afterwards they catch up`, list([held ? '' : 'its rows changed', still ? '' : 'something moved', ...bad].filter(Boolean)));

  // a link that was pressed with the mouse has the focus as well, but there nobody is reading
  const link = page.locator(`${inside} a`).first();
  await link.scrollIntoViewIfNeeded(); await link.hover(); await page.mouse.down(); await page.mouse.move(1, 1); await page.mouse.up();
  const on = await link.evaluate((e) => e === document.activeElement);
  w.known.list = w.known.record = 723;
  const late = await settled(page, w);
  ok(on && !late.length, 'and a link that was pressed with the mouse holds nothing back', list([on ? '' : 'the link has no focus', ...late].filter(Boolean)));
});

part('The drawings', async (ok, open) => {
  const w = world(DAY_A), page = await open(w), start = await settled(page, w), day = dayOf(w), last = day.at(-1), five = [3, 180, 350, 530, 719];
  await drawAll(page);
  const ops = (sel, of) => page.evaluate(([sel, of]) => document.querySelector(sel).__ops.filter((o) => o[0] === of), [sel, of]);
  const near = (a, b, off) => Math.abs(a - b) <= off, line = (x0, v0, x1, v1) => (x) => v0 + ((x - x0) / (x1 - x0)) * (v1 - v0);
  /** Reads the hours of the clock under a drawing as moments, from the first block on. */
  const times = (labels) => { let t = day[0].t; const at = labels.map(([, , s, x]) => { while (hhmm(t) !== s) t += 60 - (t % 60); return [x, t]; }); return line(at[0][0], at[0][1], at.at(-1)[0], at.at(-1)[1]); };

  const dots = await ops('.cv-wait canvas', 'arc'), marks = await ops('.cv-wait canvas', 'text'), minutes = line(marks[0][3], 0, marks[1][3], parseInt(marks[1][2])), count = Array(32).fill(0), want = Array(32).fill(0);
  for (const [, , x] of dots) count[Math.floor(minutes(x) * 2)]++;
  const waits = day.flatMap((b) => (b.wait === null ? [] : [b.wait]));
  for (const s of waits) want[Math.min(31, Math.max(0, Math.floor(s / 30)))]++;
  ok(!start.length && count.join() === want.join(), 'how long they took: a grain for each block, over its half minute', `${count}\n     and not ${want}`);
  const curve = await ops('.cv-wait canvas', 'lineTo').then((l) => l.filter((o) => o[1] === '#fff3e2')), floor = dots[0][3], grain = (dots[0][3] - dots[4][3]) / 4;
  const chance = [2, 6, 10, 14, 18].map((i) => { const p = curve[i * 4 - 1]; return [((floor + grain * 2 - p[3]) / grain), waits.length * (1 - Math.exp(-0.25)) * Math.exp(-i / 4)]; });
  ok(chance.every(([a, b]) => near(a, b, 0.5)), 'and the line is what pure chance gives for as many blocks', JSON.stringify(chance.map((c) => c.map((v) => +v.toFixed(1)))));

  const room = await ops('.cv-room canvas', 'arc').then((a) => a.filter((o, i) => !i || o[2] !== a[i - 1][2])), stems = await ops('.cv-room canvas', 'moveTo'), level = (rgb) => stems.find((o) => o[1].startsWith(`rgba(${rgb}`))[3], base = stems.find((o) => o[1] === '#7fc4ff')[3];
  const kb = line(base, 0, level('255, 122, 142'), w.net.block_weight_limit), when = times(await ops('.cv-room canvas', 'text'));
  const bad = five.filter((i) => !near(kb(room[i][3]), day[i].size, 900) || !near(when(room[i][2]), day[i].t, 60)).map((i) => `block ${day[i].h}: ${Math.round(kb(room[i][3]))} bytes and not ${day[i].size}`);
  if (!near(kb(level('255, 210, 94')), w.net.block_weight_median, 900)) bad.push('the line of what is free');
  ok(room.length === 720 && !bad.length, 'room to grow: 720 blocks, and five of them at their size and minute between the two limits', bad.join('\n     '));
  const hides = await page.evaluate(() => [...document.querySelectorAll('.cv .on')].filter((e) => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.tagName !== 'CANVAS'; }).map((e) => e.innerText));
  ok(!hides.length, 'a block lies over the words in a drawing, and no word over a block', hides.join('\n     '));

  /** What the line of the difficulty says at some of its points, read off its two axes. */
  const work = async (at, log) => {
    const text = await ops('.cv-work canvas', 'text'), y = text.filter((o) => o[5] === 'right' && /^[\d.,]+ [MGT]$/.test(o[2])).map((o) => [o[4] - 4, parseFloat(o[2]) * { M: 1e6, G: 1e9, T: 1e12 }[o[2].at(-1)]]), x = text.filter((o) => o[5] === 'center');
    const up = line(y[0][0], log ? Math.log10(y[0][1]) : y[0][1], y.at(-1)[0], log ? Math.log10(y.at(-1)[1]) : y.at(-1)[1]), over = log ? line(x[0][3], Date.UTC(x[0][2]) / 1000, x.at(-1)[3], Date.UTC(x.at(-1)[2]) / 1000) : times(x);
    const l = [...(await ops('.cv-work canvas', 'moveTo')), ...(await ops('.cv-work canvas', 'lineTo'))].filter((o) => o[1] === '#fff3e2');
    return [l.length, at.map(([i, t, d]) => { const v = up(l[i][3]), got = log ? 10 ** v : v; return near(got / d, 1, log ? 0.02 : 0.001) && near(over(l[i][2]), t, log ? 86_400 : 60) ? '' : `${date(t, true)} ${hhmm(t)}: ${got.toExponential(3)} and not ${d.toExponential(3)}`; }).filter(Boolean)];
  };
  const years = past(w), since = await work([0, 40, 80, 120, 159].map((i) => [i, ...years[i]]), true);
  ok(since[0] === 161 && !since[1].length, 'since 2014: the line is at the feed’s difficulty, read off its axes at five points', since.join('\n     '));
  const told = await page.locator('.work').innerText();
  await page.getByRole('button', { name: 'Last 24 hours' }).click(); await drawAll(page);
  const today = await work(five.map((i) => [i, day[i].t, day[i].d]), false);
  const now = await page.locator('.work').innerText();
  ok(today[0] === 720 && !today[1].length && told !== now && !now.includes(PHRASES.short), 'the last 24 hours: the same for each block of the day', [...today, now].join('\n     '));

  const paid = [0, 1, 2, 3].map((i) => sum(feesOf(w, last), (b) => b.n4[i])), grains = await ops('.cv-fees canvas', 'arc'), per = ['#7fc4ff', '#8cffb8', '#ffd25e', '#ff9a4a'].map((c) => grains.filter((o) => o[1] === c).length), g = grainOf(paid);
  const discs = await page.evaluate(() => [...document.querySelectorAll('.sun canvas')].map((c) => c.__ops.filter((o) => o[0] === 'arc').length));
  ok(per.join() === paid.map((p) => p && Math.max(1, Math.round(p / g))).join() && discs.join() === '61,37', 'a grain for so many payments in each fee level, and a light for each public node', `${per} of ${paid}, ${discs}`);
});

part('Who found them', async (ok, open) => {
  const w = world(DAY_B), page = await open(w), start = await settled(page, w), bad = [], day = dayOf(w), found = day.slice(-240).map((b) => finder(w, b));
  const is = await page.evaluate(() => {
    const look = (i) => { const s = getComputedStyle(i), b = i.getBoundingClientRect(); return [s.backgroundImage.startsWith('linear-gradient') ? 'half' : s.backgroundColor === 'rgba(0, 0, 0, 0)' ? 'empty' : 'full', b.width.toFixed(1), b.height.toFixed(1), s.boxShadow.includes('inset') ? 'ring' : ''].join(' '); };
    return {
      list: [...document.querySelectorAll('.pools li')].map((l) => ({ name: l.querySelector('.who').textContent, to: l.querySelector('.who a')?.getAttribute('href') ?? null, marks: [...l.querySelectorAll('.marks i')].map((i) => [i.className, look(i)]) })),
      key: [...document.querySelectorAll('.mk i')].map((i) => [i.className, look(i)]),
      table: [...document.querySelectorAll('.tb1 .pk')].map((p) => [look(p.querySelector('i')), p.querySelector('a')?.getAttribute('href') ?? null]),
      text: document.querySelector('.v7').innerText, heading: document.querySelector('.pools + div h2').innerText,
    };
  });
  const FORM = { proven: 'full', claimed: 'half', none: 'empty' }, all = is.list.flatMap((l) => l.marks), shape = (m) => m[1].split(' ')[0];
  for (const l of is.list) {
    const own = found.filter(([, p]) => (p?.name ?? 'Not known') === l.name), n = (k, of) => of.filter(([m]) => m === k).length;
    if (own.length !== l.marks.length || ['proven', 'claimed', 'none'].some((k) => n(k, own) !== n(k, l.marks))) bad.push(`${l.name}: ${l.marks.length} marks for ${own.length} blocks`);
    if (l.to !== (own[0]?.[1]?.page ?? null)) bad.push(`${l.name} leads to ${l.to}`);
  }
  ok(!start.length && !bad.length && all.length === 240 && /240/.test(is.heading), 'each of the 240 blocks has one mark, with the pool that found it, and a pool leads to its own page', list([...start, ...bad]));
  ok(is.list.at(-1).name === 'Not known' && new Set(all.map((m) => m[1].replace(/^\w+ /, ''))).size === 1, 'the unknown ones come last, and their marks are as large as the others', [...new Set(all.map((m) => m.join(' ')))].join('\n     '));
  ok([...all, ...is.key].every((m) => shape(m) === FORM[m[0]] && m[1].endsWith('ring')) && is.key.length === 3 && is.table.every(([m, to], i) => { const [k, p] = finder(w, day.at(-1 - i)); return m.startsWith(FORM[k]) && to === (p?.page ?? null); }), 'proven is full, claimed is half and not known is empty, in the list, in its key and in the table', JSON.stringify([is.key, is.table]));
  ok(!/\bsolo\b|Guess42/i.test(is.text), 'nobody is called a solo miner, and no guess of the node’s is used');
});

for (const width of [1440, 390]) part('By hand', async (ok, open) => {
  const w = world(DAY_A), touch = width < 700, page = await open(w, { width, touch, fast: !touch }), bad = await settled(page, w);
  const groups = [[VIEWS, '.say'], [['Since 2014', 'Last 24 hours'], '.work + span']];
  for (const [names, says] of groups) for (const name of [...names.slice(1), names[0]]) {
    const b = page.getByRole('button', { name, exact: true }), region = page.locator(says), was = await region.innerText();
    if (touch) { await b.tap(); const box = await b.boundingBox(); if (box.height < 24 || box.width < 24) bad.push(`${name} is ${box.width} by ${box.height} px`); } else { await b.focus(); await page.keyboard.press(name.length % 2 ? 'Enter' : 'Space'); }
    await until(page, ([says, was]) => document.querySelector(says).innerText !== was, [says, was]).catch(() => bad.push(`${name}: nothing is said`));
    const on = await page.evaluate((says) => [...document.querySelector(says).closest('.dock, .sh').querySelectorAll('[aria-pressed=true]')].map((e) => e.textContent).join(), says);
    if (on !== name || (await region.getAttribute('aria-live')) !== 'polite') bad.push(`${name}: ${on} is pressed`);
  }
  ok(!bad.length, touch ? 'by touch: the five buttons do what they say, and it is read out' : 'with the keyboard: the five buttons do what they say, and it is read out', list(bad));
  if (touch) {
    const under = [];
    for (const wide of [390, 768, 1440]) {
      await page.setViewportSize({ width: wide, height: 900 });
      await until(page, (wide) => innerWidth === wide, wide);
      under.push(...(await page.evaluate(() => [...document.querySelectorAll('.v7 :is(a[href], button)')].filter((e) => e.checkVisibility()).flatMap((e) => { e.scrollIntoView({ block: 'center' }); const b = e.getClientRects()[0], at = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return e.contains(at) ? [] : [`${innerWidth} px: “${e.textContent.slice(0, 30)}” is under ${at?.className || at?.tagName}`]; }))));
    }
    ok(!under.length, 'nothing lies over a link or a button, at 390, 768 and 1440 px', list(under));
    return;
  }
  const stops = await page.evaluate(() => { const all = (window.__stops = [...document.querySelectorAll('.v7 :is(a[href], button)')].filter((e) => e.checkVisibility())); all[0].focus(); return all.length; }), missed = [];
  for (let i = 0; i < stops; i++) {
    const at = await page.evaluate((i) => { const e = document.activeElement; return e === window.__stops[i] && e.matches(':focus-visible') && getComputedStyle(e).outlineStyle !== 'none' ? '' : `${window.__stops[i].textContent} (${e.textContent.slice(0, 30)})`; }, i);
    if (at) missed.push(at);
    await page.keyboard.press('Tab');
  }
  ok(stops > 25 && !missed.length, `the Tab key goes through all ${stops} links and buttons in their order, and shows where it is`, list(missed));

  const work = () => page.locator('.work').innerText(), aloud = () => page.evaluate(() => [...document.querySelectorAll('.v7 [aria-live]')].map((e) => e.textContent).join(' | ')), [told, heard] = [await work(), await aloud()];
  w.known.list = w.known.record = 721;
  await until(page, (told) => document.querySelector('.work').innerText !== told, told);
  ok(heard.includes('Difficulty') && heard === (await aloud()), 'a new block, which changes the text beside the buttons, is not read out', `${await aloud()}\n     and not ${heard}`);
});

for (const width of [390, 1440, 1760]) part('Letters and room', async (ok, open) => {
  const w = world(DAY_B), page = await open(w, { width }), bad = await settled(page, w), letters = [];
  const read = () => page.evaluate(() => [...document.querySelectorAll('.cv canvas')].flatMap((c) => {
    const o = c.getBoundingClientRect(), k = o.width / c.clientWidth, own = [...c.parentElement.querySelectorAll('.on')].map((e) => { const b = e.getBoundingClientRect(); return [e.innerText, b.left - o.left, b.right - o.left, b.top - o.top, b.bottom - o.top, parseFloat(getComputedStyle(e).fontSize)]; });
    const drawn = c.__ops.filter((a) => a[0] === 'text').map(([, , s, x, y, al, px, w]) => { const l = al === 'right' ? x - w : al === 'center' ? x - w / 2 : x; return [s, l, l + w, y - px * 0.75, y + px * 0.22, px]; });
    return [...drawn, ...own].map((t) => [c.parentElement.className, c.clientWidth, c.clientHeight, ...t]);
  }));
  await drawAll(page); letters.push(...(await read()));
  await page.getByRole('button', { name: 'Last 24 hours' }).click(); await drawAll(page);
  letters.push(...(await read()).filter((t) => t[0].includes('work')).map((t) => ['24 h', ...t.slice(1)]));
  for (const [i, [box, wide, high, s, l, r, t, b, px]] of letters.entries()) {
    if (px < 12) bad.push(`${box}: “${s}” has ${px} px`);
    if (l < -0.5 || r > wide + 0.5 || t < -0.5 || b > high + 0.5) bad.push(`${box}: “${s}” is not all inside`);
    for (const [box2, , , s2, l2, r2, t2, b2] of letters.slice(i + 1)) if (box2 === box && l < r2 && l2 < r && t < b2 && t2 < b) bad.push(`${box}: “${s}” lies over “${s2}”`);
  }
  bad.push(...(await page.evaluate(() => {
    const out = [], root = document.querySelector('.v7'), main = document.querySelector('main'), all = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), said = new Set();
    for (let n; (n = all.nextNode()); ) { const e = n.parentElement; if (!n.data.trim() || said.has(e) || !e.checkVisibility() || e.closest('.sr-only')) continue; said.add(e); const px = parseFloat(getComputedStyle(e).fontSize), b = e.getBoundingClientRect(); if (px < 12) out.push(`“${n.data.trim().slice(0, 30)}” has ${px} px`); if ((b.right > innerWidth + 0.5 || b.left < -0.5) && !e.closest('.tw, .tags')) out.push(`“${n.data.trim().slice(0, 30)}” goes over the edge`); }
    if (main.scrollWidth > main.clientWidth || document.documentElement.scrollWidth > innerWidth) out.push('the page can be pushed sideways');
    // from 769 px on it is main that scrolls, and nothing round it
    if (innerWidth > 768) for (let e = main.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1) out.push(`${e.className || e.tagName} can be scrolled round the page`);
    return out;
  })));
  ok(new Set(letters.map((t) => t[0])).size === 4 && letters.length > (width < 700 ? 24 : 40) && !bad.length, `${width} px: no letter is under 12 px, over another one or over the edge, in the text and in the drawings`, list([`${letters.length} letters in the drawings`, ...bad]));
});

part('Letters and room', async (ok, open) => {
  const w = world(DAY_FULL), page = await open(w, { clock: true }), { step, built } = picture(page), bad = [];
  await built(720);
  // the light goes round in fifteen seconds. Six after the start it is behind “Now”, and seven later in the blocks in front, which are behind the letters in the middle
  for (const [name, n] of [['Payments', 15], ['Size', 20], ['Waiting time', 20]]) for (const more of [n, 17]) { if (more !== 17) await page.getByRole('button', { name, exact: true }).click(); await step(more, 400); bad.push(...(await faint(page)).map((b) => `${name}: ${b}`)); }
  ok(!bad.length, '1440 px: with a full day behind them the letters over the picture have 4.5 to 1, in each of the three views', list(bad));
});

const ONLY = process.argv[2] && new RegExp(process.argv[2]);
if (ONLY) for (const j of JOBS.splice(0)) if (ONLY.test(j.title)) JOBS.push(j);
const queue = JOBS.values();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const j of queue) {
    const pages = [], t = Date.now();
    await j.run((...s) => j.said.push(s), async (...a) => { const p = await open(...a); pages.push(p); return p; }).catch((e) => j.said.push([false, 'did not finish', String(e?.message ?? e).split('\n')[0]]));
    await Promise.all(pages.map((p) => p.context().close()));
    if (process.env.TIMES) console.log(((Date.now() - t) / 1000).toFixed(1), j.title, j.said[0]?.[1]?.slice(0, 40));
  }
}));
let group = '';
for (const j of JOBS) { if (j.title !== group) R.group((group = j.title)); for (const s of j.said) R.ok(...s); }
await browser.close();
process.exit(R.finish());
