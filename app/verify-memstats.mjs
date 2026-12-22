// verify-memstats.mjs — the same feed yields the same numbers on every view.
//
// Required by docs/v6-mempool-views-spec.md:150:
//   "assert its MemStatStrip numbers match every other view for the same feed."
//
// And `mem-stats.tsx:184-186` has cited this file BY NAME since v6.0.3 —
//   "data-memstat names the figure; data-memstat-value carries the RAW number.
//    verify-memstats.mjs compares the raw values, not the rendered text,
//    because each view is free to format in its own idiom"
// — while the file did not exist. verify-memviews' own comment records the same
// thing ("that file does not exist in this repo"). This makes the citation true.
//
// RAW values, never rendered text, exactly as that comment says: Terminal
// zero-pads its count to "038" where the strip renders "38", and those are the
// same reading. `data-memstat-value` is the number; the glyphs are the idiom.
//
// ── WHAT MAKES THIS MORE THAN A TAUTOLOGY ─────────────────────────────────
//
// "Every view agrees" is trivially satisfiable in two ways that are not the
// property anyone wants, and each has its own guard here:
//
//   1. EVERY VIEW RENDERS NOTHING. `"" === ""` is agreement. §3 requires the
//      shared values to be real and positive before parity is credited, so an
//      un-hydrated sweep reds instead of passing.
//   2. EVERY VIEW IS IDENTICALLY WRONG. Seven consumers of one buggy
//      `useMemStats` agree perfectly. §4 therefore RECOMPUTES the expected
//      values from the fixture INDEPENDENTLY — the gate does its own median and
//      its own byte sum — so the assertion is anchored to arithmetic rather
//      than to consensus.
//
// And §5 changes the feed and re-reads: the numbers must MOVE and still agree.
// A parity check on one static render cannot distinguish "these views share a
// derivation" from "these views share a constant".
//
// ── THE KEY UNIVERSE IS PARSED, NOT RESTATED ──────────────────────────────
//
// `verify-memviews` already owns EXPECT_MEMSTAT — which view claims which keys.
// Copying that map here would give it two homes and one of them would go stale,
// which is the drift this suite keeps cataloguing. So this gate derives the key
// UNIVERSE from the emitters in `src/` instead, and asserts both directions
// against what actually renders: no view may emit a key that exists nowhere in
// source, and no key in source may be emitted by no view at all.
import { chromium, webkit } from 'playwright';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { makeReporter } from './verify-reporter.mjs';

const R = makeReporter('verify-memstats');
const base = 'http://localhost:4173';

function findChrome() {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  if (!existsSync(root)) return undefined;
  for (const d of readdirSync(root).filter((n) => n.startsWith('chromium-')).sort().reverse()) {
    const p = root + '/' + d + '/chrome-linux/chrome';
    if (existsSync(p)) return p;
  }
  return undefined;
}

const src = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

// p2·7b: the id literals moved from views/index.tsx to views/mempool-meta.ts
// (index.tsx now binds components and derives MEMPOOL_VIEWS from that list).
// Same instrument, new subject — see mempool-meta.ts's header.
const REG = src('./src/views/mempool-meta.ts');
const VIEWS = [...REG.matchAll(/\{\s*id:\s*"([a-z]+)"/g)].map((m) => m[1]);

/* The declared key universe, parsed out of every emitter in src/mempool/.
   `data-memstat="x"` in TSX compiles to the attribute verbatim, so the literal
   IS the contract. Parsed rather than restated — the same reason verify-orb
   parses ORB_RADIUS_FRAC instead of copying it. */
const EMITTERS = ['./src/mempool/mem-stats.tsx', './src/mempool/terminal.tsx'];
const DECLARED = new Set();
for (const f of EMITTERS) {
  for (const m of src(f).matchAll(/data-memstat=["{]?"?([a-z]+)"/g)) DECLARED.add(m[1]);
}

/* ── fixture ──────────────────────────────────────────────────────────────
   DETERMINISTIC BY CONSTRUCTION. Sizes and fee rates are pure functions of the
   index, so the gate can recompute the expected byte sum and median in §4
   without knowing anything about useMemStats' implementation.

   Timestamps are relative to the FROZEN clock below, not to request time, so
   every figure — including the two time-derived ones — is a constant of the
   fixture rather than of when the request happened. */
const H = 3_700_123;
const hex = (c) => c.repeat(64);

/* THE CLOCK IS FROZEN, AND THE FIRST DRAFT OF THIS GATE PROVED WHY.
 *
 * `oldest` is `max(nowSec() - receive_time)` (map.ts:220). With a live clock the
 * fixture stamps `receive_time` at REQUEST time while the page reads it some
 * hundreds of ms later, so a view whose load straddles a second boundary reports
 * an age one higher than its neighbours. The views are read sequentially, so
 * that is not hypothetical: a second run of this gate on an unchanged tree read
 * `orbital=1748` against `1747` everywhere else and reddened the parity line —
 * a gate going red on its author, on correct code, for a defect in the harness.
 *
 * The tempting fix is a 1-2s tolerance on the two time-derived keys. That is
 * rejected on §9's own rule: a tolerance is an upper bound on the error the test
 * can detect, so it would have bought exactly the blind spot it papered over.
 * Freezing the clock removes the wall-clock TERM instead, which makes every key
 * — including `oldest` and `eta` — exactly comparable and exactly anchorable.
 *
 * `page.clock.setFixedTime` is the repo's existing instrument for this
 * (verify-shots.mjs:279, added when a live seconds-resolution footer clock made
 * two sweeps of one tree differ by 84 pixels). It fixes `Date.now()` WITHOUT
 * faking timers, so the 3s/15s polling tiers still run normally. */
const FIXED_CLOCK = new Date('2026-08-12T12:00:00Z');
const FIXED_S = Math.floor(FIXED_CLOCK.getTime() / 1000);
const now = () => FIXED_S;

/** Flipped by §5 to prove the numbers track the feed rather than a constant. */
let POOL_N = 240;

/** p4·M9a — which clock the fixture reports arrivals on.
 *    'node' : receive_time = now - age            (every gate in the suite until p4·M9a)
 *    'zero' : receive_time = 0                    (what production answered on 2026-09-01)
 *    'site' : receive_time = 0, first_seen_here = now - age on EVEN indices, null on odd
 *  Switched by §6 and restored after it; §1-§5 run on 'node'. */
let AGE_MODE = 'node';

const txSize = (i) => 1200 + (i * 37) % 2400;
const txRate = (i) => 15_000 + (i * 8117) % 900_000;
const txAge = (i) => 5 + (i * 13) % 1750;

const mkMempool = () => ({
  recent_txs: Array.from({ length: POOL_N }, (_, i) => ({
    txid: (i.toString(16).padStart(4, '0') + 'c3f9a1e7b5d2').repeat(6).slice(0, 64),
    blob_size: txSize(i), fee: 30_720_000 + i * 1000, fee_rate: txRate(i),
    receive_time: AGE_MODE === 'node' ? now() - txAge(i) : 0,
    first_seen_here: AGE_MODE === 'site' && i % 2 === 0 ? now() - txAge(i) : null,
    ring_size: 16, input_count: 1 + (i % 3), output_count: 2,
  })),
  fee_histogram: [{ tx_count: POOL_N, bytes: 400000 }],
});
const mkNetwork = () => ({
  height: H, difficulty: 7.7e11, hashrate_ghs: 6.42, tx_pool_size: POOL_N,
  tx_count_total: 61_236_904, block_weight_limit: 600000, block_weight_median: 300000,
  target_seconds: 120, top_block_hash: hex('b'), alt_blocks_count: 1,
  version: '0.18.3.4', major_version: 16, fee_tiers: [20000, 80000, 320000, 4000000],
  randomx_seed_hash: hex('c'), database_size: 284_500_000_000, synchronized: true,
  nettype: 'mainnet', adjusted_time: now(),
});
const mkBlocks = () => Array.from({ length: 14 }, (_, i) => ({
  height: H - i, hash: hex('e'), tx_count: 3 + i, block_weight: 9000 + i * 800,
  reward: 0.6e12, difficulty: 7.7e11, timestamp: now() - 41 - i * 120, pool_name: 'P2Pool',
}));
const PRICE = { monero: { usd: 168.4, usd_24h_change: 1.2, btc: 0.0026 }, bitcoin: { usd: 64800, usd_24h_change: 0.4 } };

function fulfil(route) {
  const url = route.request().url();
  const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
  if (url.includes('/api/xmr/network')) return json(mkNetwork());
  if (url.includes('/api/xmr/mempool')) return json(mkMempool());
  if (url.includes('/api/xmr/blocks')) return json(mkBlocks());
  if (url.includes('/api/xmr/tip')) return json({ height: H });
  if (url.includes('/api/xmr/tx/')) return route.abort();
  if (url.includes('/api/xmr/block/')) return route.abort();
  if (url.includes('/api/coingecko')) {
    if (url.includes('simple%2Fprice') || url.includes('simple/price')) return json(PRICE);
    return route.abort();
  }
  if (url.includes('/api/')) return json({});
  return route.continue();
}

/** The gate's OWN derivation — deliberately not importing useMemStats. */
function expected() {
  const sizes = Array.from({ length: POOL_N }, (_, i) => txSize(i));
  const rates = Array.from({ length: POOL_N }, (_, i) => txRate(i)).sort((a, b) => a - b);
  const mid = Math.floor(rates.length / 2);
  const median = rates.length % 2 ? rates[mid] : (rates[mid - 1] + rates[mid]) / 2;
  return {
    mempool: POOL_N,
    bytes: sizes.reduce((a, s) => a + s, 0),
    median: Math.round(median),
    oldestAtLeast: Math.max(...Array.from({ length: POOL_N }, (_, i) => txAge(i))),
  };
}

let engine = 'chromium';
let b;
try {
  const executablePath = findChrome();
  b = await chromium.launch(executablePath ? { executablePath } : {});
} catch {
  engine = 'webkit';
  b = await webkit.launch();
}

console.log('verify-memstats — one feed, one set of numbers, every view');
console.log(`engine: ${engine}`);
console.log(`views under test (${VIEWS.length}): ${VIEWS.join(', ')}`);
console.log(`declared data-memstat keys, parsed from ${EMITTERS.length} emitters: ${[...DECLARED].sort().join(', ')}\n`);

/* NON-VACUITY FLOOR — and this gate is the one that least needs it, which is
   worth saying rather than implying. On the measured counterfactual (registry
   emptied, floor removed) verify-memstats exits 1 ANYWAY, because §2 already
   asserts both directions of the declared-key universe: with no view swept,
   every declared key is "rendered by NOBODY" and reds. That is a real
   independent guard, unlike verify-tracking's and verify-memperf's, which both
   exit 0.

   The floor still earns its line: §2's reds describe the WRONG CAUSE. They say
   "a dead key is a rename nobody noticed" when the actual fault is that the
   gate never opened a page. One assertion naming the real reason is worth more
   than three that misdescribe it — the same subject-vs-claim problem this
   suite keeps cataloguing, in the failure text rather than the assertion. */
R.group('0 · the registry parse is non-vacuous');
R.ok(VIEWS.length > 0, `${VIEWS.length} views parsed from src/views/mempool-meta.ts`);

/** Read every data-memstat key/raw-value pair a view renders. */
async function readView(p, id) {
  await p.goto(`${base}/live/mempool?v=${id}`, { waitUntil: 'load' });
  await p.waitForSelector(`.mem-view[data-mem-view="${id}"]`, { timeout: 15000 });
  await p.waitForFunction(() => {
    const v = document.querySelector('[data-memstat][data-memstat-value]');
    return v && Number(v.getAttribute('data-memstat-value')) > 0;
  }, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(400);
  return p.evaluate(() => {
    const out = {};
    for (const el of document.querySelectorAll('[data-memstat]')) {
      out[el.getAttribute('data-memstat')] = el.getAttribute('data-memstat-value');
    }
    return out;
  });
}

/** p4·M9a — the age-bearing surfaces of a view: the OLDEST emitter's basis
 *  attribute and its rendered text, every visible text node in the view (for
 *  the chain-age sweep), and the shared table's age cells. */
async function readAges(p) {
  return p.evaluate(() => {
    const view = document.querySelector('.mem-view');
    const oldest = document.querySelector('[data-memstat="oldest"]');
    // innerText, not textContent: hidden nodes (display:none) carry no rendered
    // duration a reader can meet, and the desktop `.mem-table` is one of them.
    const text = view ? view.innerText : '';
    const ageCells = [...document.querySelectorAll('.mem-tbl [data-col="age"][role="cell"]')].map((c) => c.textContent.trim());
    // Leaf text nodes joined by ONE space. `textContent` concatenates block
    // children with no separator ("OLDEST1747sage"), which is how the first
    // run of this gate could not find the word "age" in a label that reads
    // "age" — p4·M5's recorded trap, walked into again. And `innerText` on a
    // `display: contents` wrapper (which the strip's emitters are) falls back
    // to descendant text content, so it is the same string. Walk the leaves.
    const leaves = (el) => {
      const out = [];
      const walk = (n) => { if (n.nodeType === 3) { const t = n.textContent.trim(); if (t) out.push(t); } else for (const c of n.childNodes) walk(c); };
      walk(el);
      return out.join(' ');
    };
    return {
      basis: oldest ? oldest.getAttribute('data-memstat-basis') : null,
      oldestText: oldest ? leaves(oldest) : '',
      text,
      ageCells,
    };
  });
}

/* ── the duration parser, shared by the offline control and the page sweep ─
   Lower-case units only ("M" is millions on this site; "s", "m", "h" are the
   duration idiom of every mempool surface), a digit run that may carry
   thousands separators, and the two-part "Nh MMm" form fmtAgeShort emits.
   Hex hashes cannot match (no s/m/h in [0-9a-f]); "txs", "min", "members" fail
   the word boundary. Stated so a false positive is checkable, not hoped away. */
const DURATION_RX = /(?<![\w.])(\d[\d,]*)\s?(h|m|s)\b(?:\s?(\d{1,2})m\b)?/g;
function durationsIn(text) {
  const out = [];
  for (const m of text.matchAll(DURATION_RX)) {
    const n = Number(m[1].replace(/,/g, ''));
    if (!Number.isFinite(n)) continue;
    let sec = m[2] === 'h' ? n * 3600 : m[2] === 'm' ? n * 60 : n;
    if (m[2] === 'h' && m[3]) sec += Number(m[3]) * 60;
    out.push({ raw: m[0].trim(), sec });
  }
  return out;
}
/** Block 0 is 2014-04-18T10:49:53Z. Nothing honest on this page is older than
 *  the chain; a rendered duration past this is a timestamp wearing a unit. */
const MONERO_GENESIS_S = 1_397_818_193;
const CHAIN_AGE_S = FIXED_S - MONERO_GENESIS_S;

const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.clock.setFixedTime(FIXED_CLOCK);
await p.route('**/api/**', fulfil);

const readings = {};
R.group('1 · every view, one feed');
for (const id of VIEWS) {
  try {
    readings[id] = await readView(p, id);
    const keys = Object.keys(readings[id]).sort();
    R.ok(keys.length > 0, `[${id}] emits data-memstat at all (${keys.join(', ') || 'NOTHING'})`);
    R.info(`${id.padEnd(14)} ${keys.map((k) => `${k}=${readings[id][k]}`).join('  ')}`);
  } catch (e) {
    readings[id] = {};
    R.ok(false, `[${id}] could not be read`, String(e).split('\n')[0]);
  }
}

R.group('2 · the key universe, both directions');
const rendered = new Set();
for (const id of VIEWS) for (const k of Object.keys(readings[id])) rendered.add(k);
for (const k of rendered) {
  R.ok(DECLARED.has(k), `rendered key "${k}" exists in source — no view invents a figure name`);
}
for (const k of DECLARED) {
  const who = VIEWS.filter((id) => k in readings[id]);
  R.ok(who.length > 0, `declared key "${k}" is rendered by at least one view (${who.join(', ') || 'NOBODY'}) — a dead key is a rename nobody noticed`);
}

R.group('3 · parity — the same key reads the same on every view that shows it');
const exp = expected();
for (const k of [...DECLARED].sort()) {
  const vals = VIEWS.filter((id) => k in readings[id]).map((id) => [id, readings[id][k]]);
  if (!vals.length) continue;
  const distinct = [...new Set(vals.map(([, v]) => v))];
  // VACUITY GUARD, and it is the load-bearing half of this section: `"" === ""`
  // is perfect agreement and means the sweep measured an un-hydrated page.
  const real = vals.every(([, v]) => v !== null && v !== '' && Number.isFinite(Number(v)));
  R.ok(real, `[${k}] every view reports a real number, not an empty attribute (${vals.map(([i, v]) => `${i}=${v === '' ? '<empty>' : v}`).join(' ')})`);
  R.ok(distinct.length === 1,
    `[${k}] identical across ${vals.length} view(s): ${distinct.length === 1 ? distinct[0] : vals.map(([i, v]) => `${i}=${v}`).join(' ≠ ')}`);
}

R.group('4 · anchored to arithmetic, not to consensus');
const anyView = VIEWS.find((id) => 'mempool' in readings[id]);
if (!anyView) {
  R.ok(false, 'no view rendered the mempool figure — nothing to anchor');
} else {
  const got = readings[anyView];
  R.ok(Number(got.mempool) === exp.mempool,
    `mempool count matches the gate's OWN count of the fixture (${got.mempool} vs ${exp.mempool})`);
  R.ok(Number(got.bytes) === exp.bytes,
    `pool bytes match the gate's OWN sum of blob_size (${got.bytes} vs ${exp.bytes})`);
  R.ok(Number(got.median) === exp.median,
    `median fee/B matches the gate's OWN median of fee_rate (${got.median} vs ${exp.median})`);
  /* NO TOLERANCE, and that is the point (§9). This line carried `<= 3` in the
     first draft, to absorb the wall-clock term in `oldest`. Freezing the clock
     removed the term, so the tolerance could be removed with it rather than
     kept as a margin — which is the difference between verifying a class by
     construction and hiding it behind a threshold. If this ever needs a
     tolerance again, the clock has come unfrozen; fix that instead. */
  const oldest = Number(got.oldest);
  R.ok(oldest === exp.oldestAtLeast,
    `oldest age is EXACTLY the max age in the fixture (${oldest} vs ${exp.oldestAtLeast}) — no tolerance, the clock is frozen`);
}

R.group('5 · the numbers track the feed, they are not constants');
const beforeChange = { ...readings[VIEWS[0]] };
POOL_N = 97;                       // a different pool: count, bytes and median all move
const exp2 = expected();
const after = {};
for (const id of VIEWS) {
  try {
    after[id] = await readView(p, id);
  } catch { after[id] = {}; }
}
R.ok(Number(after[VIEWS[0]].mempool) === exp2.mempool && exp2.mempool !== exp.mempool,
  `the count followed the feed (${beforeChange.mempool} -> ${after[VIEWS[0]].mempool}, expected ${exp2.mempool})`);
R.ok(Number(after[VIEWS[0]].bytes) === exp2.bytes,
  `the byte sum followed the feed (${beforeChange.bytes} -> ${after[VIEWS[0]].bytes}, expected ${exp2.bytes})`);
for (const k of ['mempool', 'bytes', 'median']) {
  const vals = VIEWS.filter((id) => k in after[id]).map((id) => after[id][k]);
  const distinct = [...new Set(vals)];
  R.ok(distinct.length === 1, `[${k}] still identical across ${vals.length} view(s) after the feed changed (${distinct.join(' ≠ ')})`);
}

/* ══ §6 · a clock nobody reported is an absence, never an epoch (p4·M9a) ═══
   Production answered `receive_time: 0` on every pool tx on 2026-09-01, and
   map.ts:220 read the zero as an epoch: `now - 0` rendered the current Unix
   time as a duration — "1788295405s" under OLDEST, "496748h 43m" in every
   table row. NO GATE COULD SEE IT: every fixture in the suite stamps a real
   receive_time (17 files, grep'd), and no assertion reads a rendered duration.
   Three instruments, each with its own control so a pass cannot be vacuous:
     6a  the whole pool zeroed → OLDEST is EMPTY (an em-dash) on every view, and
         every age cell in the shared table is the dash.
     6b  a chain-age ceiling on every rendered duration in the view: nothing on
         this page is older than block 0, so a duration past CHAIN_AGE_S is a
         timestamp wearing a unit. It cannot false-positive. The parser is proven
         on a synthetic string carrying both production renderings, and on the
         real strip, where it must find the frozen fixture's oldest (1747s).
     6c  the site's own sighting: `first_seen_here` supplied with a zeroed
         receive_time → OLDEST is the site figure, the basis attribute reads
         "site", and the label reads "seen" — never "age", because the site's
         first sighting is a lower bound on the network age, not the age. */
R.group('6 · a clock nobody reported is an absence, never an epoch');
POOL_N = 240;

// 6b's parser, offline, on the two renderings production produced plus the
// honest neighbours that must NOT match.
{
  const synthetic = '1788295405s oldest · 496748h 43m · 12m · 1,747s · #3,700,123 · 61,236,904 txs · 0000c3f9…b5d2 · 5 min · 6.42 GH/s · 3.7M';
  const found = durationsIn(synthetic);
  R.ok(found.length === 4 && found.map((f) => f.sec).join(',') === '1788295405,1788295380,720,1747',
    `6b-control · the parser reads exactly the four durations in the synthetic line (${found.map((f) => `${f.raw}=${f.sec}`).join(' ')})`);
  R.ok(found.filter((f) => f.sec > CHAIN_AGE_S).length === 2,
    `6b-control · two of them exceed the chain's age of ${CHAIN_AGE_S}s (the epoch-as-age renderings), two do not`);
}

// 6b's positive control on the REAL page: on the node-clock fixture the sweep
// must see the strip's oldest, or a green sweep on a zeroed feed proves only
// that the parser reads nothing.
AGE_MODE = 'node';
{
  await readView(p, 'classic');
  const a = await readAges(p);
  const seen = durationsIn(a.text).map((f) => f.sec);
  R.ok(seen.includes(exp.oldestAtLeast),
    `6b-control · on the node-clock fixture the sweep sees the strip's oldest, ${exp.oldestAtLeast}s, among ${seen.length} durations`);
  R.ok(a.ageCells.length > 0 && a.ageCells.every((c) => c !== '—'),
    `6a-control · on the node-clock fixture the table's ${a.ageCells.length} age cells are all numbers, none a dash`);
  R.ok(a.basis === 'node' && /\bage\b/i.test(a.oldestText) && !/seen/i.test(a.oldestText),
    `6c-control · on the node-clock fixture OLDEST is labelled "age", basis "node" (${a.basis}: "${a.oldestText}")`);
}

// 6a + 6b · the zeroed feed, every view.
AGE_MODE = 'zero';
for (const id of VIEWS) {
  let r, a;
  try { r = await readView(p, id); a = await readAges(p); }
  catch (e) { R.ok(false, `6 [${id}] could not be read`, String(e).split('\n')[0]); continue; }
  R.ok(Number(r.mempool) === POOL_N,
    `6a [${id}] · the pool still counts ${POOL_N} (got ${r.mempool}) — the zero is an absence, not a dropped tx`);
  // Terminal never emits `oldest` as a data-memstat (its oldest is a row in
  // the percentiles panel, "—" when unknown) — §2 requires each key to be
  // rendered by SOME view, not every view. A non-emitter is covered by 6b's
  // sweep of its rendered text; asserting an attribute it never had would be
  // a red about the gate.
  if ('oldest' in r) {
    R.ok(r.oldest === '', `6a [${id}] · OLDEST is EMPTY when no tx carries an age (got "${r.oldest}")`);
  } else {
    R.info(`6a [${id}] · does not emit data-memstat="oldest" — its rendered text is swept by 6b`);
  }
  const over = durationsIn(a.text).filter((f) => f.sec > CHAIN_AGE_S);
  R.ok(over.length === 0,
    `6b [${id}] · no rendered duration exceeds the chain's age (${over.length} do${over.length ? ': ' + over.slice(0, 3).map((f) => f.raw).join(', ') : ''})`);
  if (id === 'classic') {
    R.ok(a.ageCells.length > 0 && a.ageCells.every((c) => c === '—'),
      `6a [classic] · all ${a.ageCells.length} table age cells read "—" (${[...new Set(a.ageCells)].join(' ')})`);
  }
}

// 6c · the site's own sighting.
AGE_MODE = 'site';
{
  const siteOldest = Math.max(...Array.from({ length: POOL_N }, (_, i) => i).filter((i) => i % 2 === 0).map(txAge));
  const r = await readView(p, 'classic');
  const a = await readAges(p);
  R.ok(Number(r.oldest) === siteOldest,
    `6c [classic] · OLDEST is the max of the SITE sightings, ${siteOldest}s (got ${r.oldest}) — the unsighted half is not scored as 0`);
  R.ok(a.basis === 'site', `6c [classic] · the basis attribute reads "site" (got "${a.basis}")`);
  R.ok(/seen/i.test(a.oldestText) && !/\bage\b/i.test(a.oldestText),
    `6c [classic] · the label reads "seen", not "age" ("${a.oldestText}")`);
  const over = durationsIn(a.text).filter((f) => f.sec > CHAIN_AGE_S);
  R.ok(over.length === 0, `6c [classic] · still no rendered duration past the chain's age (${over.length})`);
  // A second witness, from the other branch of the strip where there is one:
  // the first view in registry order (other than classic) that emits `oldest`.
  const second = VIEWS.find((id) => id !== 'classic' && 'oldest' in readings[id]);
  if (!second) {
    R.ok(false, '6c · no second view emits data-memstat="oldest" — the parity claim has one witness');
  } else {
    const rc = await readView(p, second);
    const ac = await readAges(p);
    R.ok(Number(rc.oldest) === siteOldest && ac.basis === 'site' && /seen/i.test(ac.oldestText),
      `6c [${second}] · a second view agrees: ${rc.oldest}s, basis "${ac.basis}", "${ac.oldestText}"`);
  }
}
AGE_MODE = 'node';

/* ══ §7 · the whole pool, and words when nobody has read it (-27) ══════════
   /api/xmr/mempool sends at most 100 rows and describes the WHOLE pool beside
   them. The page counted the rows, so 124 waiting read as 100 in six places; an
   answer with no list read as a live, empty pool; an emptied pool kept its old
   rows. No fixture above sends the pool's own figures, so nothing could see it.
   SELF-CONTAINED: its own rows, its own answers, its own sums, its own tabs.
   Three things in the fixture are deliberately unequal, or a wrong source would
   pass: the listed 100 differ from the pool in weight, median and oldest;
   `bytes_total` is not the sum of the rows; and the dearest tier is waiting but
   not listed. */
R.group('7 · the whole pool, and words when nobody has read it');
{
  const { coldBootOff } = await import('./verify-lib.mjs');
  const clock = await p.evaluate(() => Date.now());
  const FLOOR = [20000, 80000, 320000, 4000000];
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
  const ROWS = Array.from({ length: 412 }, (_, i) => {
    const k = i < 100 ? i % 3 : i % 4;
    return { i, k, size: 1500 + (i * 53) % 900, rate: FLOOR[k] + 1000 + i * 7, age: i < 100 ? 10 + i : 100 + i };
  });
  /** The route's answer for a pool of `n`, with `fit` of them in the next block. */
  const pool = (n, { fit = n, tiers = true } = {}) => {
    const all = ROWS.slice(0, n);
    const dearest = [...all].sort((a, c) => c.rate - a.rate);
    return {
      tx_count: n, pool_list: 'ok', bytes_total: sum(all.map((r) => r.size)) + 19806,
      fee_histogram: tiers ? FLOOR.map((_, k) => all.filter((r) => r.k === k)).map((t) => ({ tx_count: t.length, bytes: sum(t.map((r) => r.size)) })) : null,
      median_fee_rate: n ? dearest.map((r) => r.rate).reverse()[Math.floor(n / 2)] : 0,
      oldest_tx_age_seconds: n ? Math.max(...all.map((r) => r.age)) : null,
      projected_block: { tx_count: fit, bytes: sum(dearest.slice(0, fit).map((r) => r.size)) },
      recent_txs: all.slice(0, 100).map((r) => ({
        txid: 'feed' + r.i.toString(16).padStart(4, '0') + 'ab'.repeat(28), blob_size: r.size, fee: r.size * r.rate, fee_rate: r.rate,
        receive_time: Math.floor(clock / 1000) - r.age, first_seen_here: null, ring_size: 16, input_count: 1, output_count: 2,
      })),
    };
  };
  const NO_LIST = { tx_count: null, pool_list: 'unavailable', bytes_total: null, fee_histogram: null, median_fee_rate: null, oldest_tx_age_seconds: null, projected_block: null, recent_txs: null };
  let answer = NO_LIST;

  // Pairs, not an object literal: verify-coldboot-live audits which gates open Home
  // and reads '/' out of an array, so `{ home: '/' }` is a visit it cannot see.
  const PATHS = Object.fromEntries([['home', '/'], ['network', '/live/network'], ['classic', '/live/mempool?v=classic'], ['auction', '/learn/sim?p=auction']]);
  /** What each page's own content brings with it. The footer belongs to the shell
   *  and prints its figure while the page is still a lazy chunk on its way, so a
   *  read that waits for the footer alone finds no page on a slow machine. */
  const BODY = { home: '.stat', network: '[data-panel-key="mempool"]', classic: '.classic-txfeed', auction: '.stat' };
  const tabs = {};
  for (const id of Object.keys(PATHS)) {
    const t = tabs[id] = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await coldBootOff(t);
    await t.clock.setFixedTime(new Date(clock));
    await t.route('**/api/**', fulfil);
    await t.route('**/api/xmr/mempool', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) }));
  }

  /** Every place a mempool figure is printed, as the page prints it. */
  const read = (t) => t.evaluate(() => {
    const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '(missing)');
    const q = (s) => [...document.querySelectorAll(s)];
    const find = (s, rx) => txt(q(s).find((e) => rx.test(e.textContent)));
    const kv = (k) => txt(q('.kv').find((e) => txt(e.querySelector('.k')) === k)?.querySelector('.v'));
    const tile = q('.stat').find((e) => /^mempool( depth)?$/i.test(txt(e.querySelector('.lbl'))));
    const next = q('.mem-view div').find((e) => !e.children.length && /^NEXT · /.test(txt(e)));
    const head = q('.classic-hd span').find((e) => /tx in mempool$/.test(txt(e)));
    const main = txt(document.querySelector('main'));
    return {
      tile: txt(tile?.querySelector('.val')), tileSub: txt(tile?.querySelector('.sub')),
      footer: find('.footer-tele > span', /^MEMPOOL/), depth: kv('Mempool depth'), txPool: kv('Tx pool'),
      panel: txt(q('.panel-h').find((e) => /^Mempool size/i.test(txt(e)))).match(/(\d+ tx now|—)$/)?.[1] ?? '(missing)', caption: main.match(/Over \d+(?: of \d+)? mempool tx/)?.[0] ?? '(missing)',
      backlog: main.match(/Right now: ([\d.]+ blocks deep \([^)]*\))/)?.[1] ?? '(none)',
      session: txt(q('[data-panel-key="mempool"] text[fill="var(--surface-base)"]')[0]), // the chart's tag on its last point
      strip: Object.fromEntries(q('[data-memstat]').map((e) => [e.dataset.memstat, e.dataset.memstatValue])),
      stripText: q('[data-memstat]').filter((e) => e.dataset.memstat !== 'eta').map((e) => txt(e.querySelector('.val') ?? e)).join(' '),
      pill: txt(document.querySelector('main .pill')),
      basis: q('[data-memstat="oldest"]')[0]?.dataset.memstatBasis,
      next: `${txt(next?.previousElementSibling)} | ${txt(next)}`,
      strips: q('.classic-hd').map(txt).find((s) => /% of block capacity|— capacity/.test(s)) ?? '(missing)',
      legend: q('.classic-panel').map(txt).find((s) => /^Projected next block/i.test(s))?.match(/FASTEST (\S+?) ?FAST (\S+?) ?NORMAL (\S+?) ?SLOW (\S+)$/)?.slice(1).join('/') ?? '(missing)',
      bars: q('.classic-panel [title$=" tx"]').map((e) => Number(e.style.transform.match(/scaleX\(([\d.]+)\)/)?.[1])),
      cards: q('.classic-tier-foot').map((e) => `${txt(e)} | ${txt(e.previousElementSibling)}`),
      depthRows: q('.classic-depth-row').map(txt),
      head: txt(head).match(/(showing .*|— tx in mempool)$/)?.[1] ?? txt(head), state: txt(head?.nextElementSibling),
      button: q('.classic-landing button').map(txt).find((s) => /^Show /.test(s)) ?? '(none)',
      listed: new Set((document.querySelector('.classic-landing')?.textContent ?? '').match(/feed[0-9a-f]{4}…/g)).size,
      table: txt(document.querySelector('.mem-tbl [data-col="empty"]')),
      all: `${txt(document.querySelector('main'))} ${txt(document.querySelector('.footer-tele'))} ${q('.kv').map(txt).join(' ')}`,
    };
  });
  /** Load every tab on `next`, or let the open ones poll it, then read them. A
   *  place that never settles is read as it stands, so it reds by its text.
   *  `polls` more answers are let in first: a text that already stands after one
   *  answer ("MEMPOOL —") cannot tell the second one has come. */
  const show = async (next, { load = false, polls = 0, until }) => {
    answer = next;
    const out = {};
    await Promise.all(Object.entries(tabs).map(async ([id, t]) => {
      if (load) {
        const first = t.waitForResponse('**/api/xmr/mempool', { timeout: 15000 }).catch(() => {});
        await t.goto(base + PATHS[id], { waitUntil: 'load' });
        await first;
        await t.waitForSelector(BODY[id], { state: 'attached', timeout: 30000 }).catch(() => {});
      }
      for (let k = 0; k < polls; k++) await t.waitForResponse('**/api/xmr/mempool', { timeout: 15000 }).catch(() => {});
      await t.waitForFunction(([rx]) => new RegExp(rx).test(document.querySelector('#root').textContent), [until[id].source], { timeout: 15000 }).catch(() => {});
      await t.waitForTimeout(300);
      out[id] = await read(t);
    }));
    return out;
  };
  const same = (what, got, want) => R.ok(got === want, `${what} reads "${want}"`, got === want ? '' : `got "${got}"`);
  const footer = (n) => new RegExp(`MEMPOOL ${n}(?!\\d)`);
  const everywhere = (n) => ({ home: footer(n), network: footer(n), classic: footer(n), auction: footer(n) });

  // 7a · 412 waiting, 100 sent, 300 fit in the next block.
  const cut = pool(412, { fit: 300 });
  const weight = sum(ROWS.map((r) => r.size));
  // Network: the chart's tag, then the band note. Classic: the capacity needs the network feed too.
  let v = await show(cut, { load: true, until: { ...everywhere(412), network: /412Depth is mempool bytes/, classic: /% of block capacity.*MEMPOOL 412(?!\d)/ } });
  same('7a [cut] Home tile', v.home.tile, '412 tx');
  for (const id of Object.keys(PATHS)) same(`7a [cut] footer on ${PATHS[id]}`, v[id].footer, 'MEMPOOL 412');
  for (const id of ['network', 'classic']) {
    same(`7a [cut] rail depth on ${PATHS[id]}`, v[id].depth, '412 tx');
    same(`7a [cut] rail "Tx pool" on ${PATHS[id]}`, v[id].txPool, `412 · ${kb(weight)}`);
  }
  same('7a [cut] Network tile', `${v.network.tile} · ${v.network.tileSub}`, `412 tx · ${kb(weight)}`);
  same('7a [cut] Network panel head', v.network.panel, '412 tx now');
  same('7a [cut] Network fee caption', v.network.caption, 'Over 100 of 412 mempool tx');
  same('7a [cut] Network backlog', v.network.backlog, `${(weight / 600000).toFixed(2)} blocks deep (${kb(weight)})`);
  same('7a [cut] Network session chart, last point', v.network.session, '412');
  same('7a [cut] fee auction depth', v.auction.tile, '412 tx');
  same('7a [cut] strip count', v.classic.strip.mempool, '412');
  same('7a [cut] strip weight, this gate\'s sum over all 412', v.classic.strip.bytes, String(weight));
  same('7a [cut] strip median, this gate\'s own over all 412', v.classic.strip.median, String([...ROWS].sort((a, c) => a.rate - c.rate)[206].rate));
  same('7a [cut] strip oldest, on the node\'s clock', `${v.classic.strip.oldest} ${v.classic.basis}`, '511 node');
  same('7a [cut] list head', v.classic.head, 'showing 14 of 100 listed · 412 tx in mempool');
  same('7a [cut] list button', v.classic.button, 'Show all 100 listed transactions');

  // 7b · the next block is the projected 300: not the 100 sent, not the 412.
  same('7b [cut] NEXT card', v.classic.next, '300 | NEXT · 300 TXS');
  const fits = cut.projected_block.bytes;
  same('7b [cut] projected strip', v.classic.strips, `${Math.round(Math.min(1, fits / 600000) * 100)}% of block capacity300 tx · ${kb(fits)} · 412 waiting`);
  const tierRows = [3, 2, 1, 0].map((k) => ROWS.filter((r) => r.k === k));
  R.ok(v.classic.cards.length === 4 && v.classic.cards.every((c, j) => c.startsWith(`${tierRows[j].length} tx | `)),
    `7b [cut] the four tier cards count the whole pool, ${tierRows.map((t) => t.length).join('/')}, and claim no "next block" figure`, v.classic.cards.join(' // '));
  same('7b [cut] projected strip\'s legend counts the whole pool', v.classic.legend, tierRows.map((t) => t.length).join('/'));
  same('7b [cut] projected strip\'s four bars share the whole pool', v.classic.bars.map((x) => Math.round(x * 412)).join('/'), tierRows.map((t) => t.length).join('/'));
  R.ok(/\| —$/.test(v.classic.cards[0]), '7b [cut] a tier that waits but is not listed shows a dash, not "no tx at this tier"', v.classic.cards[0]);
  const tierBytes = tierRows.map((t) => sum(t.map((r) => r.size)));
  R.ok(v.classic.depthRows.length === 4 && v.classic.depthRows.every((d, j) => d.endsWith(`${kb(tierBytes[j])}${(tierBytes[j] / weight * 100).toFixed(1)}%`)),
    '7b [cut] fee depth weighs the whole pool, tier by tier, and its shares are of the whole pool', v.classic.depthRows.join(' // '));

  // 7c · still cut, but the node gave no tiers, and everything fits.
  const bare = pool(411, { tiers: false });
  v = await show(bare, { until: everywhere(411) });
  same('7c [cut, no tiers] strip weight falls back to bytes_total', v.classic.strip.bytes, String(bare.bytes_total));
  R.ok(v.classic.strips.endsWith(`411 tx · ${kb(bare.projected_block.bytes)}`), '7c [cut, no tiers] nobody is left waiting when all 411 fit', v.classic.strips);
  R.ok(v.classic.cards.length === 4 && v.classic.cards.every((c) => c.startsWith('— tx | ')) && v.classic.depthRows.every((d) => d.endsWith('——')),
    '7c [cut, no tiers] tier counts and fee depth are dashes', [...v.classic.cards, ...v.classic.depthRows].join(' // '));

  // 7d · exactly 100: the rows are the pool again, and it reads as it always did,
  // the projection (60 of them) included: that one serves a cut list only.
  v = await show(pool(100, { fit: 60 }), { until: everywhere(100) });
  const listed = ROWS.slice(0, 100), byRate = listed.map((r) => r.rate).sort((a, c) => a - c);
  same('7d [100] list head', v.classic.head, 'showing 14 of 100 tx in mempool');
  same('7d [100] list button', v.classic.button, 'Show all 100 transactions');
  same('7d [100] strip: count, rows\' weight, rows\' median, rows\' oldest', ['mempool', 'bytes', 'median', 'oldest'].map((k) => v.classic.strip[k]).join(' '),
    `100 ${sum(listed.map((r) => r.size))} ${Math.round((byRate[49] + byRate[50]) / 2)} 109`);
  same('7d [100] NEXT card', v.classic.next, '100 | NEXT · 100 TXS');
  R.ok(v.classic.strips.endsWith(`100 tx · ${kb(sum(listed.map((r) => r.size)))}`), '7d [100] projected strip ends at the rows\' weight', v.classic.strips);
  R.ok(v.classic.cards.length === 4 && v.classic.cards.every((c) => / next block \| /.test(c)), '7d [100] every tier card has its "next block" figure', v.classic.cards.join(' // '));
  same('7d [100] Network fee caption', v.network.caption, 'Over 100 mempool tx');

  // 7e · a list of 40, then answers without one: the 40 stay, and say stale.
  v = await show(pool(40), { until: everywhere(40) });
  R.ok(/^LIVE · updated \d+s ago$/.test(v.classic.pill), '7e [before] the Mempool page\'s own pill says LIVE', v.classic.pill);
  same('7e [before] list head and state', `${v.classic.head} | ${v.classic.state}`, 'showing 14 of 40 tx in mempool | polling · 3s');
  // Three polls, because the first of them may still carry the 40.
  v = await show(NO_LIST, { polls: 3, until: { ...everywhere(40), classic: /stale · last good/ } });
  same('7e [lost] list head and state', `${v.classic.head} | ${v.classic.state}`, 'showing 14 of 40 tx in mempool | stale · last good');
  same('7e [lost] strip, rail, Network tile and Home keep the 40', [v.classic.strip.mempool, v.classic.depth, v.network.tile, v.home.tile].join(' | '), '40 | 40 tx | 40 tx | 40 tx');

  // 7f · a read, empty pool: zeros, and none of the 40 left.
  v = await show(pool(0), { until: everywhere(0) });
  same('7f [emptied] Home, Network tile, panel, auction', [v.home.tile, v.network.tile, v.network.panel, v.auction.tile].join(' | '), '0 tx | 0 tx | 0 tx now | 0 tx');
  same('7f [emptied] footer and rail', [v.home.footer, v.classic.depth, v.classic.txPool].join(' | '), 'MEMPOOL 0 | 0 tx | 0 · 0 B');
  same('7f [emptied] strip: 0, 0, no median, no oldest', ['mempool', 'bytes', 'median', 'oldest'].map((k) => v.classic.strip[k] || '-').join(' '), '0 0 - -');
  same('7f [emptied] NEXT card', v.classic.next, '0 | NEXT · 0 TXS');
  same('7f [emptied] projected strip', v.classic.strips, '0% of block capacity0 tx · 0 B');
  R.ok(v.classic.cards.length === 4 && v.classic.cards.every((c) => c === '0 tx | no tx at this tier'), '7f [emptied] every tier card reads 0', v.classic.cards.join(' // '));
  R.ok(v.classic.listed === 0 && /currently clear/.test(v.classic.all), '7f [emptied] none of the 40 rows is left, and the list says it is clear', `${v.classic.listed} rows`);

  // 7g · no list from the first answer on. Read twice: after one miss the feed
  // is still loading, after two it is down. Neither may print a pool.
  const LIES = [/(?<![\d.,])0 tx/i, /MEMPOOL 0/, /0% of block capacity/, /currently clear/, /mempool is empty/i, /no tx at this tier/, /answered with no fee-paying/,
    /node unreachable/, /\/api\/xmr\/mempool[^—]*not answering/];
  const lies = (views) => Object.entries(views).flatMap(([id, x]) => LIES.filter((rx) => rx.test(x.all)).map((rx) => `${id}: ${x.all.match(rx)[0]}`));
  const one = await show(NO_LIST, { load: true, until: everywhere('—') });
  R.ok(lies(one).length === 0 && one.classic.head === '— tx in mempool', '7g [no list, first answer] nothing calls the pool empty or its route silent', `${one.classic.head} ${lies(one).join(', ')}`);
  const words = /no list from any node/;
  v = await show(NO_LIST, { polls: 2, until: { ...everywhere('—'), network: words, classic: words } });
  R.ok(lies(v).length === 0, '7g [no list] nothing calls the pool empty or its route silent', lies(v).join(', '));
  same('7g [no list] Home, Network tile, panel, auction', [v.home.tile, v.network.tile, v.network.tileSub, v.network.panel, v.auction.tile].join(' | '), '— | — | — | — | — tx');
  same('7g [no list] Network prints no backlog', v.network.backlog, '(none)');
  same('7g [no list] projected strip\'s legend', v.classic.legend, '—/—/—/—');
  same('7g [no list] footer and rail', [v.home.footer, v.classic.depth, v.classic.txPool].join(' | '), 'MEMPOOL — | — | —');
  same('7g [no list] strip', v.classic.stripText, '— — — —');
  same('7g [no list] NEXT card', v.classic.next, '— | NEXT · — TXS');
  same('7g [no list] projected strip', v.classic.strips, '— capacity— tx · —');
  R.ok(v.classic.cards.length === 4 && v.classic.cards.every((c) => c === '— tx | —') && v.classic.depthRows.every((d) => d.endsWith('——')),
    '7g [no list] tier cards and fee depth are dashes', [...v.classic.cards, ...v.classic.depthRows].join(' // '));
  same('7g [no list] list head, state and button', `${v.classic.head} | ${v.classic.state} | ${v.classic.button}`, '— tx in mempool | no list from any node | (none)');
  same('7g [no list] the Mempool page\'s own pill', v.classic.pill, 'no list from any node');
  const sentence = 'No node has given its list of waiting transactions.';
  R.ok(v.classic.all.includes(sentence) && v.classic.table === sentence, `7g [no list] the list and the shared table both say "${sentence}"`, v.classic.table);
  R.ok((v.network.all.match(/\/api\/xmr\/mempool has no list from any node — /g) ?? []).length === 3,
    '7g [no list] the three mempool notes on the Network page say the route has no list', (v.network.all.match(/\/api\/xmr\/mempool[^.]{0,60}/g) ?? []).join(' // '));

  // 7h · a pool the server could read only in part: the true count and the node's own
  // weight, and a dash for whatever would have to be worked out from the part. "0 pcn/B"
  // is what the strip printed for a median nobody has.
  const part = { ...pool(412), tx_count: 2500, bytes_total: 4_250_000, fee_histogram: null, projected_block: null, median_fee_rate: null, pool_complete: false };
  v = await show(part, { load: true, until: { ...everywhere(2500), network: /2500Depth is mempool bytes/ } });
  same('7h [part] Home, Network tile, panel, auction', [v.home.tile, v.network.tile, v.network.panel, v.auction.tile].join(' | '), '2500 tx | 2500 tx | 2500 tx now | 2500 tx');
  for (const id of Object.keys(PATHS)) same(`7h [part] footer on ${PATHS[id]}`, v[id].footer, 'MEMPOOL 2500');
  same('7h [part] strip: count, the node\'s weight, its oldest, and a dash for the median', `${v.classic.stripText} (${v.classic.strip.median || 'no value'})`, `2.50K ${kb(4_250_000)} 511s — (no value)`);
  same('7h [part] Network backlog, from the node\'s own weight', v.network.backlog, `${(4_250_000 / 600000).toFixed(2)} blocks deep (${kb(4_250_000)})`);
  R.ok(v.classic.cards.length === 4 && v.classic.cards.every((c) => c.startsWith('— tx | ')) && v.classic.depthRows.every((d) => d.endsWith('——')) && v.classic.strips === '— capacity— tx · —',
    '7h [part] tiers, fee depth and the next block are dashes', [...v.classic.cards, ...v.classic.depthRows, v.classic.strips].join(' // '));
  await tabs.classic.setViewportSize({ width: 390, height: 844 });
  v = await show({ ...part, tx_count: 2501, bytes_total: null }, { until: everywhere(2501) });
  same('7h [part, no weight from any node] strip at 390 px', `${v.classic.stripText} (${v.classic.strip.bytes || 'no value'})`, '2.50K — 511s — (no value)');
  same('7h [part, no weight from any node] Network claims no backlog', `${v.network.tile} · ${v.network.tileSub} · ${v.network.backlog}`, '2501 tx · — · (none)');

  // 7i · a part whose size nobody knows: another node holds another number and nobody can tell which is
  // right (I-07). Its 100 rows are no figure for the pool, so every page has a dash where that stood, or
  // says "a part", at 390 and at 1440 px. The next whole list reads as it always did.
  const inDoubt = { ...pool(412), tx_count: null, bytes_total: null, fee_histogram: null, projected_block: null, median_fee_rate: null, oldest_tx_age_seconds: null, pool_complete: false };
  const says = (x) => [`${x.tile} ${x.tileSub}`, x.stripText, x.next, x.head].join(' | ');
  await tabs.network.clock.setFixedTime(new Date(clock + 3000)); // its session chart takes a sample whenever the time of the answer moves
  v = await show(inDoubt, { until: everywhere('—') });
  const inDoubtSays = '100 a part | 100 — — — | — | NEXT · — TXS | showing 14 of 100 listed · a part of the tx in mempool';
  same('7i [in doubt] strip, NEXT card and list head at 390 px', says(v.classic), inDoubtSays);
  same('7i [in doubt] Home, auction, Network tile and backlog', [v.home.tile, v.auction.tile, v.network.tile, v.network.tileSub, v.network.backlog].join(' | '), '— tx | — tx | — tx | — | (none)');
  for (const id of Object.keys(PATHS)) same(`7i [in doubt] footer on ${PATHS[id]}`, v[id].footer, 'MEMPOOL —');
  same('7i [in doubt] rail', `${v.network.depth} | ${v.network.txPool}`, '— tx | — · —');
  same('7i [in doubt] Network panel head and fee caption', (v.network.all.match(/— tx now|Over \d+ of — mempool tx/g) ?? []).join(' | '), '— tx now | Over 100 of — mempool tx');
  same('7i [in doubt] Network session chart takes no sample of it, last point', v.network.session, '2500');
  await tabs.classic.setViewportSize({ width: 1440, height: 900 });
  await tabs.classic.waitForTimeout(300);
  same('7i [in doubt] the same at 1440 px', says(await read(tabs.classic)), inDoubtSays);
  await tabs.auction.goto(`${base}/live/mempool?v=reactor`, { waitUntil: 'load' }); // one of the two with the strip in one line
  const line = await tabs.auction.waitForFunction(() => document.querySelector('span[data-memstat="mempool"]')?.parentElement.textContent.match(/^\d+ .*/)?.[0], null, { timeout: 15000 }).then((h) => h.jsonValue(), () => '(missing)');
  same('7i [in doubt] the one-line strip', line, '100 of the mempool');
  await tabs.network.clock.setFixedTime(new Date(clock + 6000));
  v = await show(pool(41), { until: { ...everywhere(41), network: /(?<!\d)41Depth is mempool bytes/ } });
  same('7i [whole again] Network session chart, last point', v.network.session, '41');
  same('7i [whole again] strip, NEXT card and list head', says(v.classic).replace(/\| 41 [\d.]+ KB \d+s [\d,]+ \|/, '| 41 and its figures |'),
    '41 txs | 41 and its figures | 41 | NEXT · 41 TXS | showing 14 of 41 tx in mempool');

  for (const t of Object.values(tabs)) await t.close();
}

await p.close();
await b.close();

// COMPLETION MARKER, emitted by the thing that completed — never by a caller.
console.log('\nVERIFY_MEMSTATS_COMPLETE');
process.exit(R.finish());
