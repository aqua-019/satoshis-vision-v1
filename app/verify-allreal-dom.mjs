// verify-allreal-dom.mjs — DOM gate for v5.0.14 "ALL-REAL DATA".
//
// Drives the BUILT app (vite preview @ :4173) with the network mocked at the
// page level, proving the three honesty states render correctly:
//
//   A. boot/outage  — every /api/* call aborted from the start: first paint
//      shows CONNECTING + "—" placeholders; NO zero-numbers ($0.00) anywhere.
//   B. live → stale — /api/* served from fixtures for ~2 poll rounds, then
//      aborted: the NavTop pill flips to "STALE · reconnecting" while the
//      last-good height stays on screen (degrade keeps data, never invents it).
//   C. markets stale-cache — localStorage pre-seeded with mh:v1:* entries and
//      /api/coingecko aborted: /markets renders the cached series with a
//      "COINGECKO · stale" badge.
//   E. the mempool's figures on Home, /live/network and /learn/sim — they are
//      of the whole pool and not of the rows that were sent, and they are words
//      or dashes when nobody has read it.
//
// Run: npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview \
//      && node verify-allreal-dom.mjs
//      (serve-dist, NOT `vite preview`: preview falls back to index.html for
//       every path, which would serve the "/" prerender everywhere and let a
//       broken prerender pass unnoticed. Same reason ci.yml uses it.)
import { chromium, webkit } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';
import { coldBootOff } from './verify-lib.mjs';
import { oldPage } from './scripts/folders.mjs';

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

let b, engine = 'chromium';
try {
  const executablePath = findChrome();
  b = await chromium.launch(executablePath ? { executablePath } : {});
} catch {
  engine = 'webkit';
  b = await webkit.launch();
}
console.log('engine:', engine);

let fail = false;
const ok = (cond, msg) => { console.log((cond ? '✅ ' : '❌ ') + msg); if (!cond) fail = true; };

/* A fabricated zero price, as a WHOLE token. The negative lookahead matters:
   small-cap privacy coins render at 4dp, so a bare /\$0\.00/ substring test
   also matches the legitimate "$0.0019" and fails on real data. */
const ZERO_PRICE = /\$0\.00(?!\d)/;

/* ── fixtures (shapes mirror the real /api responses; see data/map.ts) ── */
const H = 3_700_123;
const nowSec = Math.floor(Date.now() / 1000);
const hex = (c) => c.repeat(64);
const FIX = {
  network: {
    height: H, difficulty: 7.7e11, hashrate_ghs: 6.42, tx_pool_size: 2,
    tx_count_total: 61_236_904, block_weight_limit: 600000, block_weight_median: 300000,
    target_seconds: 120, top_block_hash: hex('b'), alt_blocks_count: 1,
    version: '0.18.3.4', major_version: 16, fee_tiers: [20000, 80000, 320000, 4000000],
    randomx_seed_hash: hex('c'), database_size: 284_500_000_000, synchronized: true,
    nettype: 'mainnet', adjusted_time: nowSec,
  },
  info: { result: { height: H, difficulty: 7.7e11, target: 120, major_version: 16, top_block_hash: hex('b') } },
  mempool: {
    recent_txs: [
      { txid: hex('a'), blob_size: 1538, fee: 30_720_000, fee_rate: 19_974, receive_time: nowSec - 30, ring_size: 16, input_count: 1, output_count: 2 },
      { txid: hex('d'), blob_size: 2210, fee: 44_200_000, fee_rate: 20_000, receive_time: nowSec - 95, ring_size: 16, input_count: 2, output_count: 2 },
    ],
    fee_histogram: [{ tx_count: 2, bytes: 3748 }],
  },
  blocks: Array.from({ length: 12 }, (_, i) => ({
    height: H - i, hash: hex('e'), tx_count: 3 + i, block_weight: 9000 + i * 800,
    reward: 0.6e12, difficulty: 7.7e11, timestamp: nowSec - 60 - i * 120, pool_name: 'Unknown',
  })),
  price: { monero: { usd: 321.45, usd_24h_change: 1.23 }, bitcoin: { usd: 97_000, usd_24h_change: -0.4 } },
};

function fulfil(route) {
  const url = route.request().url();
  const json = (data) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
  if (url.includes('/api/xmr/network')) return json(FIX.network);
  // v6.0.6 tiering: the chain tier watches /tip, the fast tier polls /fees.
  if (url.includes('/api/xmr/tip')) return json({ height: H - 1, target: 120, difficulty: FIX.network.difficulty });
  if (url.includes('/api/xmr/fees')) return json({ tiers: FIX.network.fee_tiers });
  if (url.includes('/api/xmr/mempool')) return json(FIX.mempool);
  if (url.includes('/api/xmr/blocks')) return json(FIX.blocks);
  if (url.includes('/api/coingecko')) {
    if (url.includes('simple%2Fprice') || url.includes('simple/price')) return json(FIX.price);
    return route.abort(); // history/tickers: not needed for these scenarios
  }
  return route.abort();
}

/* v6.0.6: compress the three polling tiers (real cadence is 3s/15s/60s) so the
   degrade assertions don't have to wait out a 15s chain tick. Uses the documented
   test override in data/usePolling.ts, injected before app boot. */
const TEST_TIERS = { fast: 300, chain: 500, market: 2000 };
async function newPage(opts) {
  const p = await b.newPage(opts);
  await p.addInitScript((t) => { window.__XMR_TIER_MS__ = t; }, TEST_TIERS);
  return p;
}

/* ── Scenario A: total outage from first paint ───────────────────────── */
/*
 * v6.1.4: this scenario is a SETTLED outage, not a boot. With the compressed
 * 500ms chain tier and STALE_AFTER.network = 2, the network key reaches
 * `fails >= 2` at roughly 1000ms — inside the 1500ms wait below — so by assert
 * time the phase is `error`, not `loading`. The old single assertion was
 * `/CONNECTING/i`, unanchored, which could not tell those two apart and would
 * also have passed any rename that merely CONTAINED the substring. Split, and
 * both halves anchored, so a regression in either direction is visible.
 */
{
  const p = await newPage({ viewport: { width: 1440, height: 900 } });
  await p.route('**/api/**', (r) => r.abort());
  await p.goto(base + '/live/network', { waitUntil: 'load' });

  // A1 · the first frames, before any failure has been recorded: still LOADING.
  await p.waitForTimeout(200);
  const early = await p.evaluate(() => document.body.innerText);
  ok(/\bCONNECTING\b/.test(early) && !/NO NODE RESPONSE/.test(early),
     'A1: before any poll has failed the pill says CONNECTING, not a failure');

  await p.waitForTimeout(1500);
  const body = await p.evaluate(() => document.body.innerText);

  // A2 · once the failures have accumulated, it must STOP saying CONNECTING.
  // This is the defect the release exists to fix: a cold load with every node
  // down used to say CONNECTING forever — a spinner that would never resolve.
  ok(/NO NODE RESPONSE/.test(body),
     'A2: a settled total outage says NO NODE RESPONSE, not CONNECTING forever');
  ok(!/\bCONNECTING\b/.test(body),
     'A2: …and the CONNECTING copy is gone once the answer is in');
  // The endpoint is named — in the tooltip, because the pill has to fit a
  // 202px ticker strip at 390px. Same contract verify-protocol §11 asserts for feeds.
  const titles = await p.evaluate(() =>
    [...document.querySelectorAll('[title]')].map((e) => e.getAttribute('title')).join(' | '));
  ok(/\/api\/xmr\/network/.test(titles),
     'A2: the failure names the endpoint that returned nothing');
  ok(!ZERO_PRICE.test(body), 'A: no $0.00 fabricated zero-price anywhere');
  ok(!body.includes('$NaN') && !body.includes('NaN'), 'A: no NaN leaked to the DOM');
  if (oldPage('/live/network', 'A: without an answer the figure of the block height is a dash')) {
  const heightKpi = await p.evaluate(() => {
    const els = [...document.querySelectorAll('*')];
    const k = els.find((e) => e.childElementCount === 0 && /^Block height$/i.test(e.textContent.trim()));
    return k ? k.parentElement.innerText : '';
  });
  ok(heightKpi.includes('—'), `A: Block-height KPI renders "—" (got: ${JSON.stringify(heightKpi.slice(0, 40))})`);
  }
  await p.close();
}

/* ── Scenario B: live, then the feed dies → STALE with last-good data ── */
{
  const p = await newPage({ viewport: { width: 1440, height: 900 } });
  let dead = false;
  await p.route('**/api/**', (r) => (dead ? r.abort() : fulfil(r)));
  await p.goto(base + '/live/network', { waitUntil: 'load' });
  await p.waitForFunction((h) => document.body.innerText.includes(h), H.toLocaleString('en-US'), { timeout: 8000 })
    .catch(() => {});
  let body = await p.evaluate(() => document.body.innerText);
  ok(body.includes(H.toLocaleString('en-US')), 'B: fixture height renders while live');
  ok(/\bLIVE\b/.test(body), 'B: pill shows LIVE while the feed answers');
  dead = true; // every poll from here on fails (>= 2 consecutive → stale)
  await p.waitForFunction(() => /STALE/i.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  body = await p.evaluate(() => document.body.innerText);
  ok(/STALE/i.test(body), 'B: pill flips to STALE · reconnecting after repeated poll failures');
  ok(body.includes(H.toLocaleString('en-US')), 'B: last-good height is RETAINED while stale (no blanking, no invention)');
  await p.close();
}

/* ── Scenario C: markets render the localStorage stale cache ─────────── */
if (oldPage('/live/markets', 'C: with no feed the candles of the last visit are drawn and called stale, a panel without them says so, and no price is $0.00')) {
  const p = await newPage({ viewport: { width: 1440, height: 900 } });
  const candles = Array.from({ length: 40 }, (_, i) => ({
    t: Date.now() - (40 - i) * 4 * 3600_000, o: 320 + i, h: 324 + i, l: 318 + i, c: 322 + i, v: 1e6,
  }));
  await p.addInitScript(([key, payload]) => {
    localStorage.setItem(key, payload);
  }, ['mh:v1:ohlc|monero|usd|30', JSON.stringify({ at: Date.now() - 60_000, data: candles })]);
  await p.route('**/api/**', (r) => r.abort());
  await p.goto(base + '/live/markets', { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  const body = await p.evaluate(() => document.body.innerText);
  ok(/COINGECKO · stale/i.test(body), 'C: cached candle series is labelled "COINGECKO · stale"');
  ok(/40 bars/i.test(body), 'C: the cached candles (40 bars) actually render');
  // v6.0.5: group membership comes from /api/markets, which is aborted here and
  // has no cached manifest — the two group panels must say so rather than
  // drawing an empty frame or inventing a ranking.
  ok(/COINGECKO · unavailable/i.test(body), 'C: un-cached group panels render "COINGECKO · unavailable"');
  // Same honesty bar Scenario A holds /network to. The dynamic membership and
  // the privacy remainder row are the new places a null could surface as 0.
  ok(!ZERO_PRICE.test(body), 'C: no $0.00 anywhere on /markets under total outage');
  ok(!body.includes('NaN'), 'C: no NaN anywhere on /markets under total outage');
  await p.close();
}

/* ── Scenario D: cached membership manifest survives an outage ────────── */
/* Membership is server-ranked now, so a cold offline load would know nothing
   about which coins to draw. The manifest is cached under its own key so the
   last-known ranking still renders — labelled stale, never re-invented. */
if (oldPage('/live/markets', 'D: with no feed the coins of the last visit are listed and called stale, and one without a price has a dash')) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const members = [
    { id: 'monero', symbol: 'XMR', name: 'Monero', rank: 26, price: 321.45, marketCap: 5.9e9, change24h: 1.23, charted: true, pinned: true },
    { id: 'zcash', symbol: 'ZEC', name: 'Zcash', rank: 21, price: 473.05, marketCap: 7.94e9, change24h: 2.1, charted: true },
    { id: 'decred', symbol: 'DCR', name: 'Decred', rank: 180, price: 13.39, marketCap: 2.345e8, change24h: -0.5, charted: true },
    // non-charted remainder — exercises the text row, incl. a null price
    { id: 'verge', symbol: 'XVG', name: 'Verge', rank: 420, price: 0.0019, marketCap: 3.13e7, change24h: 0.2, charted: false },
    { id: 'zcoin', symbol: 'FIRO', name: 'Firo', rank: 610, price: null, marketCap: null, change24h: null, charted: false },
  ];
  const line = (base) => ({
    data: Array.from({ length: 30 }, (_, i) => base + i),
    t: Array.from({ length: 30 }, (_, i) => Date.now() - (30 - i) * 86400_000),
  });
  const stamp = (data) => JSON.stringify({ at: Date.now() - 60_000, data });
  await p.addInitScript((entries) => {
    for (const [k, v] of entries) localStorage.setItem(k, v);
  }, [
    ['mh:v1:members|peers|usd|0', stamp(members)],
    ['mh:v1:chart|monero|usd|30', stamp(line(300))],
    ['mh:v1:chart|zcash|usd|30', stamp(line(450))],
    ['mh:v1:chart|decred|usd|30', stamp(line(12))],
  ]);
  await p.route('**/api/**', (r) => r.abort());
  await p.goto(base + '/live/markets', { waitUntil: 'load' });
  await p.waitForTimeout(1500);
  const body = await p.evaluate(() => document.body.innerText);
  ok(/\bZEC\b/.test(body) && /\bDCR\b/.test(body), 'D: last-known charted membership renders from the manifest');
  ok(/\bXVG\b/.test(body), 'D: non-charted remainder members render as text');
  ok(/COINGECKO · stale/i.test(body), 'D: cached membership is labelled stale, not live');
  ok(!ZERO_PRICE.test(body), 'D: a null price renders "—", never $0.00');
  ok(!body.includes('NaN'), 'D: no NaN from partial/absent member numbers');
  await p.close();
}

/* ── Scenario E: the whole pool, and words when nobody has read it ────── */
/* /api/xmr/mempool sends at most 100 rows and describes the WHOLE pool beside
   them. The site once counted the rows, so 124 waiting read as 100; an answer
   with no list read as a live, empty pool; an emptied pool kept its old rows.
   These checks were the old mempool page's gate's, of the pages beside it, and
   came here when that page went (MM-6b).
   The fixture's figures are deliberately unequal, or a wrong source would pass:
   the listed 100 differ from the pool in weight, and `bytes_total` is not the
   sum of the rows. */
{
  const clock = nowSec * 1000;
  const FLOOR = FIX.network.fee_tiers;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
  const ROWS = Array.from({ length: 412 }, (_, i) => {
    const k = i < 100 ? i % 3 : i % 4;
    return { i, k, size: 1500 + (i * 53) % 900, rate: FLOOR[k] + 1000 + i * 7, age: i < 100 ? 10 + i : 100 + i };
  });
  /** The route's answer for a pool of `n`, with `fit` of them in the next block. */
  const pool = (n, { fit = n } = {}) => {
    const all = ROWS.slice(0, n);
    const dearest = [...all].sort((a, c) => c.rate - a.rate);
    return {
      tx_count: n, pool_list: 'ok', bytes_total: sum(all.map((r) => r.size)) + 19806,
      fee_histogram: FLOOR.map((_, k) => all.filter((r) => r.k === k)).map((t) => ({ tx_count: t.length, bytes: sum(t.map((r) => r.size)) })),
      median_fee_rate: n ? dearest.map((r) => r.rate).reverse()[Math.floor(n / 2)] : 0,
      oldest_tx_age_seconds: n ? Math.max(...all.map((r) => r.age)) : null,
      projected_block: { tx_count: fit, bytes: sum(dearest.slice(0, fit).map((r) => r.size)) },
      recent_txs: all.slice(0, 100).map((r) => ({
        txid: 'feed' + r.i.toString(16).padStart(4, '0') + 'ab'.repeat(28), blob_size: r.size, fee: r.size * r.rate, fee_rate: r.rate,
        receive_time: nowSec - r.age, first_seen_here: null, ring_size: 16, input_count: 1, output_count: 2,
      })),
    };
  };
  const NO_LIST = { tx_count: null, pool_list: 'unavailable', bytes_total: null, fee_histogram: null, median_fee_rate: null, oldest_tx_age_seconds: null, projected_block: null, recent_txs: null };
  let answer = NO_LIST;
  let later = null; // while set, a page that has one answer waits for its next one

  // Pairs, not an object literal: verify-coldboot-live audits which gates open Home
  // and reads '/' out of an array, so `{ home: '/' }` is a visit it cannot see.
  const PATHS = Object.fromEntries([['home', '/'], ['network', '/live/network'], ['auction', '/learn/sim?p=auction']]);
  /** Which of them still prints its own figures. The footer is the site's, on whatever page. */
  const old = { home: true, footer: true,
    network: oldPage('/live/network', 'E: tile, panel, caption, backlog, session chart and the rail beside it say what the route knows of the pool: all of it, a part, nothing, or a number that is in doubt'),
    auction: oldPage('/learn/sim', 'E: the depth in the fee auction is what the route knows of the pool: all of it, a part, nothing, or a number that is in doubt') };
  const NET = (own, any) => (old.network ? own : any);
  /** What each page's own content brings with it. The footer belongs to the shell
   *  and prints its figure while the page is still a lazy chunk on its way, so a
   *  read that waits for the footer alone finds no page on a slow machine. */
  const BODY = { home: '[data-hm="pool"]', network: NET('[data-panel-key="mempool"]', '#page-title'), auction: old.auction ? '.stat' : '#page-title' };
  const tabs = {}, answered = {};
  for (const id of Object.keys(PATHS)) {
    const t = tabs[id] = await newPage({ viewport: { width: 1440, height: 900 } });
    await coldBootOff(t);
    await t.clock.setFixedTime(new Date(clock));
    await t.route('**/api/**', fulfil);
    await t.route('**/api/xmr/mempool', async (r) => {
      if (answered[id]) await later;
      answered[id] = true;
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) }).catch(() => {});
    });
  }

  /** Every place a mempool figure is printed, as the page prints it. */
  const read = (t) => t.evaluate(() => {
    const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '(missing)');
    const q = (s) => [...document.querySelectorAll(s)];
    const kv = (k) => txt(q('.kv').find((e) => txt(e.querySelector('.k')) === k)?.querySelector('.v'));
    const tile = q('.stat').find((e) => /^mempool( depth)?$/i.test(txt(e.querySelector('.lbl'))));
    const main = txt(document.querySelector('main'));
    return {
      tile: txt(document.querySelector('[data-hm="pool"]') ?? tile?.querySelector('.val')), tileSub: txt(tile?.querySelector('.sub')),
      footer: txt(q('.footer-tele > span').find((e) => /^MEMPOOL/.test(e.textContent))), depth: kv('Mempool depth'), txPool: kv('Tx pool'),
      panel: txt(q('.panel-h').find((e) => /^Mempool size/i.test(txt(e)))).match(/(\d+ tx now|—)$/)?.[1] ?? '(missing)', caption: main.match(/Over \d+(?: of \d+)? mempool tx/)?.[0] ?? '(missing)',
      backlog: main.match(/Right now: ([\d.]+ blocks deep \([^)]*\))/)?.[1] ?? '(none)',
      session: txt(q('[data-panel-key="mempool"] text[fill="var(--surface-base)"]')[0]), // the chart's tag on its last point
      all: `${main} ${txt(document.querySelector('.footer-tele'))} ${q('.kv').map(txt).join(' ')}`,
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
        answered[id] = false;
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
  /** Places as they read and as they should, each with the page it stands on. */
  const same = (what, ...places) => {
    const here = places.filter(([on]) => old[on]), [got, want] = [1, 2].map((i) => here.map((place) => place[i]).join(' | '));
    if (here.length) ok(got === want, `E: ${what} reads "${want}"${got === want ? '' : ` — got "${got}"`}`);
  };
  const footer = (n) => new RegExp(`MEMPOOL ${n}(?!\\d)`);
  const everywhere = (n) => ({ home: footer(n), network: footer(n), auction: footer(n) });

  // 412 waiting, 100 sent, 300 fit in the next block.
  const weight = sum(ROWS.map((r) => r.size));
  let v = await show(pool(412, { fit: 300 }), { load: true, until: { ...everywhere(412), network: NET(/412Depth is mempool bytes/, footer(412)) } });
  same('[cut] Home, the pool', ['home', v.home.tile, '412 tx']);
  for (const id of Object.keys(PATHS)) same(`[cut] footer on ${PATHS[id]}`, ['footer', v[id].footer, 'MEMPOOL 412']);
  same('[cut] rail depth on /live/network', ['network', v.network.depth, '412 tx']);
  same('[cut] rail "Tx pool" on /live/network', ['network', v.network.txPool, `412 · ${kb(weight)}`]);
  same('[cut] Network tile', ['network', `${v.network.tile} · ${v.network.tileSub}`, `412 tx · ${kb(weight)}`]);
  same('[cut] Network panel head', ['network', v.network.panel, '412 tx now']);
  same('[cut] Network fee caption', ['network', v.network.caption, 'Over 100 of 412 mempool tx']);
  same('[cut] Network backlog', ['network', v.network.backlog, `${(weight / 600000).toFixed(2)} blocks deep (${kb(weight)})`]);
  same('[cut] Network session chart, last point', ['network', v.network.session, '412']);
  same('[cut] fee auction depth', ['auction', v.auction.tile, '412 tx']);

  // Exactly 100: the rows are the pool again.
  v = await show(pool(100, { fit: 60 }), { until: everywhere(100) });
  same('[100] Network fee caption', ['network', v.network.caption, 'Over 100 mempool tx']);

  // A list of 40, then answers without one: the 40 stay. Three polls, because the
  // first of them may still carry the 40.
  await show(pool(40), { until: everywhere(40) });
  v = await show(NO_LIST, { polls: 3, until: everywhere(40) });
  same('[lost] rail, Network tile and Home keep the 40', ['network', v.network.depth, '40 tx'], ['network', v.network.tile, '40 tx'], ['home', v.home.tile, '40 tx']);

  // A read, empty pool: zeros, and none of the 40 left.
  v = await show(pool(0), { until: everywhere(0) });
  same('[emptied] Home, Network tile, panel, auction', ['home', v.home.tile, '0 tx'], ['network', v.network.tile, '0 tx'], ['network', v.network.panel, '0 tx now'], ['auction', v.auction.tile, '0 tx']);
  same('[emptied] footer and rail', ['footer', v.home.footer, 'MEMPOOL 0'], ['network', v.network.depth, '0 tx'], ['network', v.network.txPool, '0 · 0 B']);

  // No list from the first answer on. Read twice: after one miss the feed is still
  // loading, after two it is down. Neither may print a pool.
  const LIES = [/(?<![\d.,])0 tx/i, /MEMPOOL 0/, /mempool is empty/i, /answered with no fee-paying/, /node unreachable/, /\/api\/xmr\/mempool[^—]*not answering/];
  const lies = (views) => Object.entries(views).flatMap(([id, x]) => LIES.filter((rx) => rx.test(x.all)).map((rx) => `${id}: ${x.all.match(rx)[0]}`));
  let letGo;
  later = new Promise((done) => { letGo = done; });
  const one = await show(NO_LIST, { load: true, until: everywhere('—') });
  ok(lies(one).length === 0 && one.home.footer === 'MEMPOOL —', `E: [no list, first answer] nothing calls the pool empty or its route silent ${lies(one).join(', ')}`.trim());
  letGo(); later = null;
  v = await show(NO_LIST, { polls: 2, until: { ...everywhere('—'), network: NET(/no list from any node/, footer('—')) } });
  ok(lies(v).length === 0, `E: [no list] nothing calls the pool empty or its route silent ${lies(v).join(', ')}`.trim());
  same('[no list] Home, Network tile, panel, auction', ['home', v.home.tile, '— tx'], ['network', v.network.tile, '—'], ['network', v.network.tileSub, '—'], ['network', v.network.panel, '—'], ['auction', v.auction.tile, '— tx']);
  same('[no list] Network prints no backlog', ['network', v.network.backlog, '(none)']);
  same('[no list] footer and rail', ['footer', v.home.footer, 'MEMPOOL —'], ['network', v.network.depth, '—'], ['network', v.network.txPool, '—']);
  const notes = v.network.all.match(/\/api\/xmr\/mempool has no list from any node — /g) ?? [];
  if (old.network) ok(notes.length === 3, `E: [no list] the three mempool notes on the Network page say the route has no list (${notes.length})`);

  // An answer that has nothing of a pool in it is no empty pool either.
  v = await show({}, { load: true, polls: 2, until: { ...everywhere('—'), network: NET(/no list from any node/, footer('—')) } });
  ok(lies(v).length === 0, `E: [an empty answer] nothing calls the pool empty or its route silent ${lies(v).join(', ')}`.trim());
  same('[an empty answer] Home, Network tile, panel, auction', ['home', v.home.tile, '— tx'], ['network', v.network.tile, '—'], ['network', v.network.panel, '—'], ['auction', v.auction.tile, '— tx']);

  // A pool the server could read only in part: the true count and the node's own
  // weight, and a dash for whatever would have to be worked out from the part.
  const part = { ...pool(412), tx_count: 2500, bytes_total: 4_250_000, fee_histogram: null, projected_block: null, median_fee_rate: null, pool_complete: false };
  v = await show(part, { load: true, until: { ...everywhere(2500), network: NET(/2500Depth is mempool bytes/, footer(2500)) } });
  same('[part] Home, Network tile, panel, auction', ['home', v.home.tile, '2,500 tx'], ['network', v.network.tile, '2500 tx'], ['network', v.network.panel, '2500 tx now'], ['auction', v.auction.tile, '2500 tx']);
  for (const id of Object.keys(PATHS)) same(`[part] footer on ${PATHS[id]}`, ['footer', v[id].footer, 'MEMPOOL 2500']);
  same("[part] Network backlog, from the node's own weight", ['network', v.network.backlog, `${(4_250_000 / 600000).toFixed(2)} blocks deep (${kb(4_250_000)})`]);
  v = await show({ ...part, tx_count: 2501, bytes_total: null }, { until: everywhere(2501) });
  same('[part, no weight from any node] Network claims no backlog', ['network', `${v.network.tile} · ${v.network.tileSub} · ${v.network.backlog}`, '2501 tx · — · (none)']);

  // A part whose size nobody knows: another node holds another number and nobody can tell which is
  // right (I-07). Its 100 rows are no figure for the pool, so every page has a dash where that stood.
  // The next whole list reads as it always did.
  const inDoubt = { ...pool(412), tx_count: null, bytes_total: null, fee_histogram: null, projected_block: null, median_fee_rate: null, oldest_tx_age_seconds: null, pool_complete: false };
  await show(inDoubt, { until: everywhere('—') });
  await tabs.network.clock.setFixedTime(new Date(clock + 3000)); // its session chart takes a sample whenever the time of the answer moves
  v = await show(inDoubt, { polls: 2, until: everywhere('—') });
  same('[in doubt] Home, auction, Network tile and backlog', ['home', v.home.tile, '— tx'], ['auction', v.auction.tile, '— tx'], ['network', v.network.tile, '— tx'], ['network', v.network.tileSub, '—'], ['network', v.network.backlog, '(none)']);
  for (const id of Object.keys(PATHS)) same(`[in doubt] footer on ${PATHS[id]}`, ['footer', v[id].footer, 'MEMPOOL —']);
  same('[in doubt] rail', ['network', v.network.depth, '— tx'], ['network', v.network.txPool, '— · —']);
  same('[in doubt] Network panel head and fee caption', ['network', (v.network.all.match(/— tx now|Over \d+ of — mempool tx/g) ?? []).join(' | '), '— tx now | Over 100 of — mempool tx']);
  same('[in doubt] Network session chart takes no sample of it, last point', ['network', v.network.session, '2500']);
  await show(pool(41), { until: everywhere(41) });
  await tabs.network.clock.setFixedTime(new Date(clock + 6000));
  v = await show(pool(41), { until: { ...everywhere(41), network: NET(/(?<!\d)41Depth is mempool bytes/, footer(41)) } });
  same('[whole again] Network session chart, last point', ['network', v.network.session, '41']);

  for (const t of Object.values(tabs)) await t.close();
}

await b.close();
console.log(fail ? '\n❌ verify-allreal-dom FAILED' : '\n✅ verify-allreal-dom: all scenarios passed');
process.exit(fail ? 1 : 0);
