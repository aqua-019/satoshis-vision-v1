/* verify-mm.mjs — browser gate for the MoneroMempool page behind `?mm=1`
   (MM-1, XMRIRISH-20261221-24, item 16).
   Run against a served build:  node scripts/serve-dist.mjs & npm run wait-preview && node verify-mm.mjs

   Sections:
     §1  the door — no key is Classic and never fetches the new chunk; only `?mm=1`
         opens the page; nothing links to the key
     §2  the eight strip figures equal the fixture
     §3  the thirteen slabs equal the fixture; slabs are not controls
     §4  the eight forecast cells equal the fixture
     §5  the MEAN|MEDIAN switch changes the rate the slabs print, and nothing else
     §6  an arrival runs ONE stroke, transforms only, and ends in the right order;
         the session audit is read once and wins over the recorded one
     §7  reduced motion: nothing is ever transformed, and the ribbon still moves
     §8  item 6 — unlisted, failed, stale with its age, expired
     §9  cost per tab — what the page adds to Classic's requests, its cadence,
         and nothing at all while the tab is hidden
     §10 no text under 12 px and no sideways overflow, at 390 and 1440
     §11 hygiene — no other host, no console error, no hydration warning (runs last)
   and, for the projected block (MM-2, XMRIRISH-20261221-31):
     §12 no left rail in anything React renders for `?mm=1`; one row or two
     §13 the cell at rest equals this gate's arithmetic, on the canvas as well
     §14 a pool past the limit, and a block 1 past the median
     §15 an arrival: exactly the mined ids the field knew fly
     §16 every state, in its own words
     §17 animation frames: none once settled, hidden, off screen or reduced
     §18 labels: 12 px, 4.5:1, in the vessel, off one another — 3 widths × 3 faces

   Every /api/* answer is a fixture: serve-dist answers 501, and the figures
   this gate asserts are the fixture's, derived below from the same numbers it
   serves. `Date.now` is pinned with Playwright's clock so every age the page
   prints is a known number; timers keep running.

   WHAT THIS GATE CANNOT SEE: the first paint of the STATIC document. The server
   sends Classic's prerendered page for this address too, rail and all, and the
   bundle clears it before React renders; §12 starts at that moment. Also whether the composition looks right (that was done
   by rendering and looking); the live node's answers (the model gate,
   verify-mm-model, walks the wire shapes); and the one-second page clock
   while the tab is hidden — §9 proves no READ runs then, and the clock's own
   stop-on-hide is the same `onPageActiveChange` call the readers use. */

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BASE, PHONE, launchChromium, makeReporter } from './verify-lib.mjs';

const R = makeReporter('verify-mm');
const ORIGIN = new URL(BASE).origin;

/* ── the fixture world ─────────────────────────────────────────────────── */

const H = 3_700_123;          // the newest height at load
const SP = 123;               // block spacing in the fixture: the mean is 2:03, not the 2:00 target
const T0 = 1_800_000_000;     // the pinned clock at load, unix s
const id = (n) => n.toString(16).padStart(8, '0').repeat(8);
const hex = (c) => c.repeat(64);
const tsOf = (h) => T0 - 41 - (H - h) * SP;                     // the tip is 41 s old at T0
const txsOf = (h) => (h > H ? 5 : 3 + (H - h));
const wOf = (h) => (h > H ? 30_000 : 9_000 + (H - h) * 800);
const MISSING = H - 2;                                           // no fee row, no record row
const MINED_IDS = [id(1), id(2), id(3), id(101), 'ab'.repeat(32)]; // what block H+1 mines: 3 projected, 1 pulled, 1 unseen

const QROWS = [
  ...Array.from({ length: 6 }, (_, i) => ({ n: i + 1, block: 1, w: 40_000 + i * 1000, rate: 900_000 - i * 50_000, tier: i < 2 ? 'fastest' : 'fast', seen: -300 + i })),
  ...Array.from({ length: 4 }, (_, i) => ({ n: 101 + i, block: 2, w: 30_000, rate: 200_000 - i * 10_000, tier: 'normal', seen: -200 })),
  ...Array.from({ length: 2 }, (_, i) => ({ n: 201 + i, block: null, w: 20_000, rate: 30_000, tier: 'slow', seen: -100 })),
];
const TIERS = [20_000, 80_000, 320_000, 4_000_000];

function mkQueue(w) {
  if (w.queue === 'unlisted') return { pool_list: 'unavailable', pool_complete: null, model: null, txs_total: null, txs_listed: 0, truncated: false, excluded_double_spend: 0, excluded_incomplete: 0, txs: [], blocks: null, beyond: null, tiers: TIERS };
  if (w.queue === 'malformed') return { pool_list: 'ok' };
  const txs = (w.rows ?? QROWS).map((t) => ({ txid: id(t.n), weight: t.w, fee: t.rate * t.w, fee_rate: t.rate, fee_tier: t.tier, inputs: 2, outputs: 2, seen: t.seen === null ? null : T0 + t.seen, block: t.block }));
  const at = (k) => txs.filter((t) => t.block === k);
  const sum = (a, f) => a.reduce((s, t) => s + t[f], 0);
  const blocks = Array.from({ length: 8 }, (_, i) => {
    const b = at(i + 1);
    const r = b.map((t) => t.fee_rate).sort((x, y) => x - y);
    return { index: i + 1, tx_count: b.length, weight: sum(b, 'weight'), fees: sum(b, 'fee'), fee_rate_floor: r.length ? r[0] : null, fee_rate_median: r.length ? r[Math.floor(r.length / 2)] : null, fill_pct: Math.round(sum(b, 'weight') / 3000), over_median: false, penalty: 0 };
  });
  return {
    pool_list: 'ok', receive_time_source: 'node', pool_complete: w.complete ?? true,
    model: w.queue === 'nomodel' ? null : { rule: 'fee-rate order, each block filled to the median weight', source_ref: 'tx_pool.cpp', median_weight: 300_000, max_weight: 600_000, base_reward: 600_000_000_000, ref_weight: 3_000, weight_source: 'get_info', tiebreak: 'receive_time', assumptions: ['every listed transaction is relayed to the miner', 'no miner pays the penalty to exceed the median'] },
    txs_total: txs.length + (w.unlisted ?? 0), txs_listed: txs.length, truncated: Boolean(w.unlisted), excluded_double_spend: 0, excluded_incomplete: 0,
    txs, ...(w.queue === 'nomodel' ? { blocks: null, beyond: null } : { blocks }), ...(w.queue === 'nomodel' ? {} : { beyond: { tx_count: at(null).length + (w.unlisted ?? 0), weight: sum(at(null), 'weight') } }), tiers: TIERS,
  };
}
const mkBlocks = (w) => Array.from({ length: 12 }, (_, i) => {
  const h = w.head - i;
  return { height: h, hash: hex('e'), tx_count: txsOf(h), block_weight: wOf(h), reward: 0.6e12, difficulty: 7.7e11, timestamp: tsOf(h), pool_name: 'P2Pool' };
});
const mkNetwork = (w) => ({
  height: w.head + 1, difficulty: 7.7e11, hashrate_ghs: 6.42, tx_pool_size: 12, tx_count_total: 61_236_904,
  block_weight_limit: 600_000, block_weight_median: 300_000, target_seconds: 120, top_block_hash: hex('b'),
  alt_blocks_count: 0, version: '0.18.3.4', major_version: 16, fee_tiers: TIERS, randomx_seed_hash: hex('c'),
  database_size: 284_500_000_000, synchronized: true, nettype: 'mainnet', adjusted_time: T0,
});
const mkMempool = () => ({
  recent_txs: QROWS.map((t) => ({ txid: id(t.n), blob_size: 1500, fee: t.rate * t.w, fee_rate: t.rate, receive_time: T0 - 60, ring_size: 16, input_count: 2, output_count: 2 })),
  fee_histogram: [{ tx_count: QROWS.length, bytes: 18_000 }],
});
const BLOCK_FIELDS = ['height', 'timestamp', 'seen', 'weight', 'txs', 'reward', 'difficulty', 'payouts', 'projected', 'matched', 'left_out', 'pulled', 'unseen', 'age'];
const FEE_FIELDS = ['height', 'txs', 'fees', 'bytes', 'n0', 'n1', 'n2', 'n3', 'b0', 'b1', 'b2', 'b3', 'rate_min', 'rate_median', 'rate_max', 'r0', 'r1', 'r2', 'r3'];
const heights = (w, n) => Array.from({ length: n }, (_, i) => w.head - i).filter((h) => h !== MISSING);
const NULL6 = [null, null, null, null, null, null];
const mkRecord = (w) => ({
  source: 'blockrecord', status: 'live', updatedAt: w.t, rule: 'r', fields: BLOCK_FIELDS, day: null, days: null,
  rows: heights(w, 45).map((h) => [h, tsOf(h), tsOf(h) + 5, wOf(h), txsOf(h), 6e11, 7.7e11, h === H - 1 ? 717 : 1,
    ...(h === H - 1 ? [12, 10, 2, 1, 3, 40] : h === H + 1 ? [6, 1, 5, 0, 0, 30] : NULL6)]),
});
const feeRowOf = (h) => {
  const t = txsOf(h);
  return [h, t, t * 300_000_000, t * 1500, t - 3, 1, 1, 1, 0, 0, 0, 0, 1, 20_000 + (H - h) * 1000, 9e9, 0, 0, 0, 0];
};
const mkFees = (w) => ({ source: 'blockfees', status: 'live', updatedAt: w.t, rule: 'r', fields: FEE_FIELDS, rows: heights(w, 40).map(feeRowOf) });
const PRICE = { monero: { usd: 321.45, usd_24h_change: 1.23 }, bitcoin: { usd: 97_000, usd_24h_change: -0.4 } };

const world = (over = {}) => ({ head: H, t: T0, queue: 'ok', chain: 'ok', blockDelay: 0, blockReads: [], api: [], ...over });

function handler(w) {
  return (route) => {
    const u = new URL(route.request().url());
    const p = u.pathname;
    w.api.push(p === '/api/feeds' ? `${p}?src=${u.searchParams.get('src')}` : p.replace(/\/\d+$/, '/<h>'));
    const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (p === '/api/xmr/mempool/queue') return w.queue === 'silent' ? undefined : json(mkQueue(w));
    if (p === '/api/xmr/mempool') return json(mkMempool());
    if (p === '/api/xmr/fees') return json({ tiers: TIERS });
    // a failing chain read: `null` is what the feed sees, without the console noise of a 5xx
    if (w.chain === 'down' && ['/api/xmr/tip', '/api/xmr/network', '/api/xmr/blocks'].includes(p)) return json(null);
    if (p === '/api/xmr/tip') return json({ height: w.head });
    if (p === '/api/xmr/network') return json(mkNetwork(w));
    if (p === '/api/xmr/blocks') return json(mkBlocks(w));
    const bm = /^\/api\/xmr\/block\/(\d+)$/.exec(p);
    if (bm) {
      const h = Number(bm[1]);
      w.blockReads.push(h);
      if (w.noList) return json({ height: h, hash: hex('d'), tx_count: MINED_IDS.length, timestamp: tsOf(h) });
      if (w.blockDelay) return void setTimeout(() => json({ height: h, hash: hex('d'), tx_count: MINED_IDS.length, tx_hashes: MINED_IDS, timestamp: tsOf(h) }).catch(() => {}), w.blockDelay);
      return json({ height: h, hash: hex('d'), tx_count: MINED_IDS.length, tx_hashes: MINED_IDS, timestamp: tsOf(h) });
    }
    if (p === '/api/feeds' && u.searchParams.get('src') === 'blockrecord') return json(mkRecord(w));
    if (p === '/api/feeds' && u.searchParams.get('src') === 'blockfees') return json(mkFees(w));
    if (p === '/api/coingecko') return json(PRICE);
    return json({});
  };
}

/* ── the arithmetic the page is expected to print, from the same numbers ── */

const fI = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const fKB = (b) => (b / 1000).toFixed(1);
const fAge = (s) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} m` : `${Math.floor(s / 3600)} h`);
const fClk = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const B1 = QROWS.filter((t) => t.block === 1);
const B1W = B1.reduce((s, t) => s + t.w, 0);
const B1F = B1.reduce((s, t) => s + t.rate * t.w, 0);
const PENDING_W = QROWS.reduce((s, t) => s + t.w, 0);
const RATES = QROWS.map((t) => t.rate).sort((x, y) => x - y);
const MED = RATES[Math.floor(RATES.length / 2)];

const EXPECT_STRIP = [
  ['height', 'node', fI(H), 'tip · 41 s ago'],
  ['mempool', 'node', String(QROWS.length), `${fKB(PENDING_W)} KB · old 5 m`],
  ['fee', 'node', fI(MED), `${(MED * 3000 / 1e12).toFixed(6)} XMR / 3,000 wt`],
  ['next', 'model', '0:41', `of a ${fClk(SP)} mean`],
  ['hashrate', 'derived', (7.7e11 / 120 / 1e9).toFixed(2), '= difficulty ÷ 120 s'],
  ['weight', 'network', '300.0', 'median · max 600.0 KB'],
  ['fill', 'model', String(Math.round(PENDING_W / 300_000 * 100)), 'of the 300.0 KB median'],
  ['peers', 'network', '—', 'restricted RPC'],
];
const expectMined = (i, agg = 'median') => {
  const h = H - i;
  const f = h === MISSING ? null : feeRowOf(h);
  return {
    key: String(h), height: fI(h), size: `${fKB(wOf(h))}KB`, txs: `${txsOf(h)} tx`,
    fees: f ? `${(f[2] / 1e12).toFixed(4)} XMR` : '—',
    rate: !f ? '—' : agg === 'median' ? `${fI(f[13])} med` : `${fI(Math.floor(f[2] / f[3]))} mean`,
    age: `${fAge(41 + i * SP)} ago`, conf: `${i + 1} conf${i + 1 >= 10 ? ' · unlocked' : ''}`, delta: fClk(SP),
    payouts: h === MISSING ? undefined : h === H - 1 ? '717 payouts' : '1 payout',
    audit: h === H - 1 ? 'recorded' : null, up: h === H - 1 ? '4' : undefined, down: h === H - 1 ? '2' : undefined,
    band: h === MISSING ? 'none' : `${1},${1},${1},${txsOf(h) - 3}/${txsOf(h)}`,
  };
};

/* ── the page ──────────────────────────────────────────────────────────── */

const { browser, engine } = await launchChromium();
R.info(`engine: ${engine} · base ${BASE}`);
const LOGS = [];   // every ?mm=1 load, for §11

async function open(w, { qs = '?mm=1', width = 1440, height = 900, reduce = false, dpr = 1, mm = true, init = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const log = { qs, reqs: [], console: [], errors: [] };
  page.on('request', (r) => log.reqs.push(r.url()));
  page.on('console', (m) => log.console.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => log.errors.push(String(e.message).split('\n')[0]));
  await page.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 500, chain: 500, record: 1000 }; });
  if (init) await page.addInitScript(init);
  await page.clock.setFixedTime(w.t * 1000);
  await page.route('**/api/**', handler(w));
  await page.goto(`${BASE}/live/mempool${qs}`, { waitUntil: 'load' });
  if (mm) {
    LOGS.push(log);
    const close = ctx.close.bind(ctx);
    ctx.close = async () => { log.boot = await page.evaluate(() => window.__XMR_BOOT__).catch(() => null); await close(); };
  }
  return { ctx, page, log };
}
const ready = (page) => page.waitForFunction((H) => {
  const v = document.querySelector('[data-mm-fig="mempool"] [data-mm-value]');
  const f = document.querySelector(`.mm-rib [data-key="${H}"] [data-mm-k="fees"]`);
  const e = document.querySelector('[data-kind="projected"] [data-mm-k="eta"]');
  return v && v.textContent !== '—' && f && f.textContent !== '—' && e && /mean/.test(e.textContent);
}, H, { timeout: 15_000 });
const readStrip = (page) => page.$$eval('[data-mm-fig]', (els) => els.map((e) => ({
  key: e.dataset.mmFig, src: e.dataset.src,
  value: e.querySelector('[data-mm-value]')?.textContent, sub: e.querySelector('[data-mm-sub]')?.textContent,
  note: e.querySelector('[data-mm-note]')?.textContent ?? null, chip: e.querySelector('.mm-pv')?.textContent,
})));
const readRibbon = (page) => page.$$eval('.mm-rib > .mm-it', (els) => els.map((e) => {
  const o = { key: e.dataset.key, kind: e.dataset.kind, label: e.getAttribute('aria-label'), title: e.getAttribute('title'),
    describedby: e.getAttribute('aria-describedby'), state: e.querySelector('.mm-slab')?.dataset.state ?? null,
    band: e.querySelector('[data-band]')?.dataset.band ?? null, dots: e.querySelector('canvas')?.dataset.dots ?? null,
    audit: e.querySelector('[data-mm-audit]')?.dataset.mmAudit ?? null, caption: e.querySelector('.mm-cap')?.textContent ?? null };
  for (const k of e.querySelectorAll('[data-mm-k]')) o[k.dataset.mmK] = k.textContent.trim();
  return o;
}));
const readForecast = (page) => page.$$eval('[data-mm-fc]', (els) => els.map((e) => ({
  n: e.dataset.mmFc, floor: e.querySelector('[data-mm-k="floor"]')?.textContent, weight: e.querySelector('[data-mm-k="weight"]')?.textContent,
})));
const chunkReqs = (log) => log.reqs.filter((u) => /\/assets\/mm-[A-Za-z0-9_-]+\.(js|css)(\?|$)/.test(u));
const MM_TEXT = (page) => page.evaluate(() => document.querySelector('[data-mm-root]')?.innerText ?? '');

/** A section that throws (a wait that timed out) is one named red, not a crash that hides the rest. */
async function sect(fn) {
  try { await fn(); } catch (e) { R.ok(false, 'section did not finish', String(e?.message ?? e).split('\n')[0]); }
}

/* ══ §1 · the door ════════════════════════════════════════════════════════ */
R.group('§1 · the door — `?mm=1` and only that value');
await sect(async () => {
  const { ctx, page, log } = await open(world(), { qs: '', mm: false });
  await page.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
  await page.waitForTimeout(800);
  const boot = await page.evaluate(() => window.__XMR_BOOT__);
  R.ok(await page.$('[data-mm-root]') === null && chunkReqs(log).length === 0,
    'no key: Classic renders and the new chunk is never requested', chunkReqs(log).join(' '));
  R.ok(boot?.mode === 'hydrate' && boot.recoverable.length === 0, `no key: Classic still hydrates its prerendered markup (mode ${boot?.mode}, ${boot?.recoverable?.length} recoverable)`);
  await ctx.close();
});
for (const qs of ['?mm=0', '?mm=true', '?mm=', '?mm=1x', '?MM=1']) await sect(async () => {
  const { ctx, page, log } = await open(world(), { qs, mm: false });
  await page.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
  await page.waitForTimeout(500);
  R.ok(await page.$('[data-mm-root]') === null && chunkReqs(log).length === 0, `${qs}: Classic, and no request for the new chunk`);
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page, log } = await open(w);
  await ready(page);
  const boot = await page.evaluate(() => window.__XMR_BOOT__);
  const ch = chunkReqs(log);
  R.ok(ch.filter((u) => /\.js/.test(u)).length === 1 && ch.filter((u) => /\.css/.test(u)).length === 1,
    `?mm=1: the page comes from its own chunk and stylesheet (${ch.map((u) => u.split('/').pop()).join(', ')})`);
  R.ok(boot?.mode === 'render' && boot.recoverable.length === 0, `?mm=1: booted with createRoot, nothing to mismatch (mode ${boot?.mode}, ${boot?.recoverable?.length} recoverable)`);
  R.ok(await page.$('.mem-view') === null && await page.$('.mp-shell') === null, '?mm=1: no Classic markup is left on the page');
  const h1 = await page.$$eval('h1', (els) => els.map((e) => ({ t: e.textContent.trim(), sr: e.classList.contains('sr-only') })));
  R.ok(h1.length === 1 && h1[0].t === 'MoneroMempool' && h1[0].sr, `the one <h1> is sr-only and reads "MoneroMempool" (${JSON.stringify(h1)})`);
  const palette = await page.evaluate(() => getComputedStyle(document.querySelector('.mm')).getPropertyValue('--t1').trim());
  R.ok(palette !== '', `the palette is variables on the root (--t1 ${palette})`);
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const tx = hex('a');
  const { ctx, page } = await open(w, { qs: `?mm=1&block=${H - 3}&tx=${tx}` });
  await ready(page);
  await page.waitForTimeout(600);
  const url = new URL(page.url());
  R.ok(await page.$('.mem-view') === null && !w.api.some((p) => p.startsWith('/api/xmr/tx/')) && url.searchParams.get('block') === String(H - 3) && url.searchParams.get('tx') === tx,
    'with the key, `?block=` and `?tx=` are not read: no transaction read, no Classic panel, the URL is left alone');
  await ctx.close();
});
await sect(async () => {
  // Nothing links to the key: the source outside the door and the page, and every built document.
  const SRC = new URL('./src/', import.meta.url).pathname;
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const KEY_RX = /[?&]mm=|get\(\s*["']mm["']\s*\)|["']mm["']\s*[,:]/;
  const hits = walk(SRC).filter((p) => /\.(ts|tsx|mjs|js|json|html|css)$/.test(p))
    .filter((p) => !p.includes('/moneromempool/'))
    .filter((p) => KEY_RX.test(readFileSync(p, 'utf8')));
  const LAYOUT = readFileSync(join(SRC, 'layout/SiteLayout.tsx'), 'utf8');
  const DOOR = readFileSync(join(SRC, 'pages/MempoolPage.tsx'), 'utf8');
  R.ok(hits.map((p) => p.slice(SRC.length)).sort().join() === 'layout/SiteLayout.tsx,pages/MempoolPage.tsx' && /params\.get\("mm"\) === "1"/.test(DOOR) && /\.get\("mm"\) !== "1"/.test(LAYOUT),
    'exactly two files name the key in src/, the door and the layout that drops the rail (no nav, no ⌘K entry, no route)', hits.join(' '));
  const DIST = new URL('./dist/', import.meta.url).pathname;
  const docs = existsSync(DIST) ? walk(DIST).filter((p) => /\.(html|xml|txt)$/.test(p)) : [];
  const linked = docs.filter((p) => /mm=1|[?&]mm=/.test(readFileSync(p, 'utf8')));
  const routes = readFileSync(new URL('./scripts/routes.mjs', import.meta.url), 'utf8');
  R.ok(docs.length > 20 && linked.length === 0 && !/mm=/.test(routes),
    `no prerendered page, no-JS list, sitemap or route table names the key (${docs.length} documents read)`, linked.join(' '));
});

/* ══ §2-§5 · the page at rest ═════════════════════════════════════════════ */
const w0 = world();
const S = await open(w0);
await ready(S.page);
await S.page.waitForTimeout(1200);

R.group('§2 · the strip — eight figures, mockup order, each with its source');
await sect(async () => {
  const st = await readStrip(S.page);
  R.ok(st.length === 8 && st.map((c) => c.key).join() === EXPECT_STRIP.map((e) => e[0]).join(), `eight figures in order: ${st.map((c) => c.key).join(' ')}`);
  for (const [key, src, value, sub] of EXPECT_STRIP) {
    const c = st.find((x) => x.key === key);
    R.ok(c && c.src === src && c.chip === src && c.value === value && c.sub === sub && c.note === null,
      `${key} · ${src}: "${c?.value}" / "${c?.sub}"`, `want "${value}" / "${sub}" · ${src}; got ${JSON.stringify(c)}`);
  }
});

R.group('§3 · the ribbon — 13 slabs equal the fixture');
await sect(async () => {
  const rb = await readRibbon(S.page);
  const keys = rb.map((x) => x.key);
  const wantKeys = [String(H + 2), String(H + 1), 'now', ...Array.from({ length: 9 }, (_, i) => String(H - i)), 'unlock', String(H - 9), String(H - 10)];
  R.ok(keys.join() === wantKeys.join(), `order: queued, projected, now, 11 mined, the unlock line before conf 10 (${keys.length} items)`, keys.join(','));
  R.ok(rb.filter((x) => x.kind !== 'divider').length === 13, `13 slabs (${rb.filter((x) => x.kind !== 'divider').length})`);
  const q = rb.find((x) => x.kind === 'queued');
  R.ok(q.height === fI(H + 2) && q.size === '160.0KB' && q.txs === '6 tx waiting' && q.words === 'past the lip' && q.sub === 'overflow' && q.dots === '6',
    `queued: ${q.height} · ${q.size} · ${q.txs} · ${q.words} · ${q.sub} · ${q.dots} dots`);
  const p = rb.find((x) => x.kind === 'projected');
  R.ok(p.height === fI(H + 1) && p.size === `${fKB(B1W)}KB` && p.fees === `${(B1F / 1e12).toFixed(4)} XMR` && p.rate === `${fI(800_000)} med`
    && p.txs === '6 tx' && p.eta === `~${fClk(SP)} mean` && p.dots === '6',
    `projected: ${p.height} · ${p.size} · ${p.fees} · ${p.rate} · ${p.txs} · ${p.eta}`);
  const asm = p.describedby ? await S.page.evaluate((i) => document.getElementById(i)?.textContent ?? '', p.describedby) : '';
  R.ok(/projected · model/.test(p.label + (await S.page.$eval('[data-kind="projected"] .mm-h', (e) => e.textContent))) && /every listed transaction is relayed/.test(p.title ?? '')
    && /no miner pays the penalty/.test(asm),
    'the projected slab says it is a model, and its assumptions are in its title and its described-by disclosure');
  for (let i = 0; i < 11; i++) {
    const want = expectMined(i);
    const got = rb.find((x) => x.key === want.key);
    const bad = Object.entries(want).filter(([k, v]) => (got?.[k] ?? undefined) !== v && !(v === null && got?.[k] == null));
    R.ok(got && bad.length === 0, `mined ${want.height}: ${got?.size} · ${got?.fees} · ${got?.rate} · ${got?.txs} · ${got?.age} · ${got?.conf} · Δ ${got?.delta}${got?.payouts ? ' · ' + got.payouts : ''}${got?.audit ? ` · ▲${got.up} ▼${got.down} (${got.audit})` : ''}`,
      bad.map(([k, v]) => `${k}: want ${JSON.stringify(v)} got ${JSON.stringify(got?.[k])}`).join('; '));
  }
  const un = rb.find((x) => x.key === 'unlock');
  R.ok(un.caption === 'unlock · 10 conf' && rb.find((x) => x.key === 'now').caption === 'now', 'dividers: "now" and "unlock · 10 conf"');
  const ctl = await S.page.$$eval('.mm-rib .mm-it', (els) => els.map((e) => ({
    tag: e.tagName, tab: e.getAttribute('tabindex'), role: e.getAttribute('role'), cur: getComputedStyle(e).cursor,
    label: e.dataset.kind === 'divider' ? 'divider' : e.getAttribute('aria-label'), inner: e.querySelectorAll('a,button,[tabindex]').length,
  })));
  R.ok(ctl.every((c) => c.tag === 'DIV' && c.tab === null && c.role === 'listitem' && c.cur !== 'pointer' && c.inner === 0 && c.label && c.label.length > 6),
    'slabs are not controls: no button, no tab stop, no pointer, and each has an accessible label', JSON.stringify(ctl.filter((c) => !(c.tag === 'DIV' && c.tab === null && c.cur !== 'pointer')).slice(0, 2)));
  const rib = await S.page.evaluate(() => { const e = document.querySelector('.mm-rib'); e.focus(); return { tab: e.tabIndex, on: document.activeElement === e, scrolls: e.scrollWidth > e.clientWidth, name: e.getAttribute('aria-label') }; });
  const x0 = await S.page.$eval('.mm-rib', (e) => e.scrollLeft);
  await S.page.keyboard.press('ArrowRight');
  await S.page.waitForTimeout(400);
  R.ok(rib.tab === 0 && rib.on && rib.scrolls && !!rib.name && await S.page.$eval('.mm-rib', (e) => e.scrollLeft) > x0, 'the ribbon scrolls from the keyboard, so the oldest blocks are reachable without a pointer');
  await S.page.$eval('.mm-rib', (e) => { e.scrollLeft = 0; e.blur(); });
  R.ok(rb.find((x) => x.key === String(H)).label.includes('by fee tier 1 fastest') && await S.page.$eval(`[data-key="${MISSING}"] .mm-slab`, (e) => e.dataset.heat) === 'none' && await S.page.$eval(`[data-key="${H}"] .mm-slab`, (e) => e.dataset.heat) === 'ok',
    'the band is in the label in words, and a slab with no fee row carries no heat');
  const chips = await S.page.$$eval('.mm-srcs .mm-pv', (els) => els.map((e) => e.textContent.trim()));
  R.ok(chips.join() === 'node,network,model,recorded,session', `the cell header names every source as a chip (${chips.join(' ')})`);
  const bases = await S.page.$eval('[data-mm-bases]', (e) => e.textContent);
  R.ok(/fee ÷ weight \(pcn\/wt\)/.test(bases) && /fee ÷ blob bytes \(pcn\/B\)/.test(bases), 'the cell says once, in words, which rate base each side uses');
  const text = await MM_TEXT(S.page);
  R.ok(!/P2Pool/i.test(text) && !/P2Pool/.test(JSON.stringify(rb)), 'no pool name from /api/xmr/blocks reaches the page');
});

R.group('§4 · the forecast — eight cells equal the fixture');
await sect(async () => {
  const fc = await readForecast(S.page);
  const want = [['650,000', '255 KB'], ['170,000', '120 KB'], ...Array.from({ length: 6 }, () => ['—', 'empty'])];
  R.ok(fc.length === 8 && fc.map((c) => c.n).join() === '1,2,3,4,5,6,7,8', `eight cells +1..+8 (${fc.length})`);
  R.ok(fc.every((c, i) => c.floor === want[i][0] && c.weight === want[i][1]), `cells: ${fc.map((c) => `+${c.n} ${c.floor}/${c.weight}`).join(' · ')}`);
});

R.group('§5 · MEAN | MEDIAN — session state that changes the rate the slabs print');
await sect(async () => {
  const reqBefore = S.log.reqs.length;
  await S.page.click('[data-mm-agg="mean"]');
  await S.page.waitForTimeout(150);
  const rb = await readRibbon(S.page);
  const pressed = await S.page.$$eval('[data-mm-agg]', (els) => els.map((e) => `${e.dataset.mmAgg}:${e.getAttribute('aria-pressed')}`).join());
  const p = rb.find((x) => x.kind === 'projected');
  const m0 = rb.find((x) => x.key === String(H));
  R.ok(pressed === 'mean:true,median:false' && p.rate === `${fI(Math.floor(B1F / B1W))} mean` && m0.rate === expectMined(0, 'mean').rate && rb.find((x) => x.key === String(MISSING)).rate === '—',
    `MEAN: projected ${p.rate} (fees ÷ weight), mined ${m0.rate} (fees ÷ bytes), a missing row stays "—"`);
  const st = await readStrip(S.page);
  R.ok(st.every((c, i) => c.value === EXPECT_STRIP[i][2]), 'the switch leaves the strip alone');
  await S.page.click('[data-mm-agg="median"]');
  await S.page.waitForTimeout(150);
  R.ok((await readRibbon(S.page)).find((x) => x.kind === 'projected').rate === `${fI(800_000)} med`, 'MEDIAN restores the median rates');
  R.ok(new URL(S.page.url()).search === '?mm=1' && S.log.reqs.slice(reqBefore).every((u) => u.includes('/api/')), 'the switch is session state: no URL change, no extra request kind');
});
await S.ctx.close();

/* ══ §6 · arrival ═════════════════════════════════════════════════════════ */
R.group('§6 · an arrival — one stroke, transforms only, the right order; the session audit');
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  await page.waitForTimeout(1500);   // several queue answers taken while H is newest: projections for H+1
  await page.evaluate(() => {
    window.__mmSeen = { sh: 0, anim: [] };
    const rb = document.querySelector('.mm-rib');
    new MutationObserver(() => {
      const on = rb.querySelectorAll('.mm-sh');
      if (on.length) {
        window.__mmSeen.sh = Math.max(window.__mmSeen.sh, on.length);
        for (const a of document.getAnimations()) {
          if (!a.effect?.target?.closest?.('.mm')) continue;   // the site shell animates; the claim is about this page
          const k = a.effect?.getKeyframes?.() ?? [];
          window.__mmSeen.anim.push({ name: a.animationName, dur: a.effect.getTiming().duration,
            props: [...new Set(k.flatMap((f) => Object.keys(f)))].filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p)).join('|') });
        }
      }
    }).observe(rb, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.clock.setFixedTime((T0 + SP) * 1000);
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
  const t1 = Date.now();
  const mid = await page.evaluate(() => [...document.querySelectorAll('.mm-rib .mm-sh')].map((e) => new DOMMatrixReadOnly(getComputedStyle(e).transform === 'none' ? undefined : getComputedStyle(e).transform).m41));
  const seen = await page.evaluate(() => window.__mmSeen);
  const anims = [...new Map(seen.anim.map((a) => [JSON.stringify(a), a])).values()];
  R.ok(seen.sh > 10 && mid.some((x) => Math.abs(x) > 1), `the stroke moves every slab (${seen.sh} items) by a translation`);
  R.ok(anims.length > 0 && anims.every((a) => a.name === 'mm-settle' && a.dur === 1950 && a.props === 'transform'), `the only animation is mm-settle, 1,950 ms, transform only (${JSON.stringify(anims)})`);
  await page.waitForFunction(() => !document.querySelector('.mm-rib .mm-sh'), null, { timeout: 4000 });
  const took = Date.now() - t1;
  const after = await page.$$eval('.mm-rib > .mm-it', (els) => els.map((e) => ({ k: e.dataset.key, x: e.offsetLeft, tf: getComputedStyle(e).transform, dx: e.style.getPropertyValue('--dx') })));
  const wantKeys = [String(H + 3), String(H + 2), 'now', ...Array.from({ length: 9 }, (_, i) => String(H + 1 - i)), 'unlock', String(H - 8), String(H - 9)];
  R.ok(after.map((a) => a.k).join() === wantKeys.join() && after.every((a, i) => a.tf === 'none' && a.dx === '' && (i === 0 || a.x > after[i - 1].x)),
    `it ends in order with nothing left transformed (${took} ms after it was seen)`, after.map((a) => a.k).join(','));
  await page.waitForFunction((h) => document.querySelector(`.mm-rib [data-key="${h}"] [data-mm-audit="session"]`), H + 1, { timeout: 8000 });
  const s = (await readRibbon(page)).find((x) => x.key === String(H + 1));
  R.ok(s.audit === 'session' && s.up === '2' && s.down === '3' && /this session/.test(s.title) && /projected 6 · matched 3 · left out 3 · pulled 1 · unseen 1 · projection \d+ (s|m) old/.test(s.title),
    `the session audit wins over the recorded one for block ${fI(H + 1)}: ▲${s.up} ▼${s.down}`, s.title);
  const r1 = (await readRibbon(page)).find((x) => x.key === String(H - 1));
  R.ok(r1.audit === 'recorded' && r1.up === '4' && r1.down === '2' && /recorded/.test(r1.title) && /projected 12 · matched 10 · left out 2 · pulled 1 · unseen 3 · projection 40 s old/.test(r1.title),
    `a recorded audit shows where the session has none: ▲${r1.up} ▼${r1.down}`, r1.title);
  R.ok(w.blockReads.length === 1 && w.blockReads[0] === H + 1, `one block read for the arrival (${w.blockReads.join(',')})`);
  // two blocks at once: one stroke, and no read — no answer was taken while H+2 was newest
  await page.clock.setFixedTime((T0 + 3 * SP) * 1000);
  w.head = H + 3;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '2', null, { timeout: 8000 });
  await page.waitForTimeout(2400);
  const k2 = await page.$$eval('.mm-rib > .mm-it', (els) => els.map((e) => e.dataset.key));
  R.ok(k2[0] === String(H + 5) && k2[3] === String(H + 3) && k2[4] === String(H + 2) && await page.$eval('.mm-rib', (e) => e.dataset.strokes) === '2' && w.blockReads.length === 1,
    `two blocks at once: one stroke, and no block read (the block before it was never newest here)`, `${k2.slice(0, 5)} · reads ${w.blockReads}`);
  await ctx.close();
});

await sect(async () => {
  // the next block lands while this one's transaction list is still being read
  const w = world({ blockDelay: 2500 });
  const { ctx, page } = await open(w);
  await ready(page);
  await page.waitForTimeout(1200);
  await page.clock.setFixedTime((T0 + SP) * 1000);
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
  await page.waitForTimeout(900);
  w.head = H + 2;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '2', null, { timeout: 8000 });
  await page.waitForTimeout(3500);
  const rb = await readRibbon(page);
  R.ok(w.blockReads.join() === `${H + 1},${H + 2}` && [H + 1, H + 2].every((h) => rb.find((x) => x.key === String(h))?.audit === 'session'),
    `two blocks in quick succession each keep their session audit (reads ${w.blockReads.join(', ')})`, rb.slice(3, 6).map((x) => `${x.key}:${x.audit}`).join(' '));
  await ctx.close();
});

/* ══ §7 · reduced motion ══════════════════════════════════════════════════ */
R.group('§7 · reduced motion — nothing is ever transformed');
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w, { reduce: true });
  await ready(page);
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    window.__mmT = [];
    window.__mmRun = true;
    const tick = () => {
      for (const e of document.querySelectorAll('.mm, .mm *')) {
        const t = getComputedStyle(e).transform;
        if (t && t !== 'none') window.__mmT.push(`${e.className}:${t}`);
        if (e.classList.contains('mm-sh') || e.style?.getPropertyValue('--dx')) window.__mmT.push(`stroke:${e.dataset.key}`);
      }
      if (window.__mmRun) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.clock.setFixedTime((T0 + SP) * 1000);
  w.head = H + 1;
  await page.waitForFunction((h) => document.querySelector(`.mm-rib > .mm-it[data-key="${h}"][data-kind="mined"]`), H + 1, { timeout: 8000 });
  await page.waitForTimeout(2500);
  const out = await page.evaluate(() => { window.__mmRun = false; return { t: [...new Set(window.__mmT)], strokes: document.querySelector('.mm-rib').dataset.strokes, anims: document.getAnimations().filter((a) => a.effect?.target?.closest?.('.mm')).length }; });
  R.ok(out.t.length === 0 && out.strokes === '0' && out.anims === 0, `no transform, no stroke class, no animation over an arrival (${out.t.length} samples)`, out.t.slice(0, 3).join(' | '));
  R.ok((await readRibbon(page))[3].key === String(H + 1), 'and the ribbon still shows the new block: motion is removed, not content');
  await ctx.close();
});

/* ══ §8 · item 6 ══════════════════════════════════════════════════════════ */
R.group('§8 · item 6 — the queue unlisted, failed, stale, expired');
const unavailable = async (page, words, label) => {
  const st = await readStrip(page);
  const rb = await readRibbon(page);
  const by = (k) => st.find((c) => c.key === k);
  const q = rb.find((x) => x.kind === 'queued');
  const p = rb.find((x) => x.kind === 'projected');
  const fw = await page.$eval('[data-mm-fc-words]', (e) => e.textContent).catch(() => null);
  const mined = rb.filter((x) => x.kind === 'mined');
  R.ok(by('mempool').value === '—' && by('fee').value === '—' && by('fill').value === '—', `${label}: MEMPOOL, FEE and BLOCK FILL read "—"`);
  R.ok(q.words === words && p.words === words && q.state === 'unavailable' && p.state === 'unavailable' && !q.size && !p.size, `${label}: the queued and projected slabs say "${words}"`);
  R.ok(fw !== null && fw.includes(words) && (await page.$('[data-mm-fc]')) === null, `${label}: the forecast is words ("${fw}")`);
  R.ok(mined.length === 11 && mined[0].fees === expectMined(0).fees, `${label}: the 11 mined slabs continue`);
};
await sect(async () => {
  const w = world({ queue: 'unlisted' });
  const { ctx, page } = await open(w);
  await page.waitForFunction(() => document.querySelector('[data-mm-root]')?.dataset.queue === 'unavailable' && document.querySelector('[data-kind="queued"] [data-mm-k="words"]')?.textContent.includes('pool list'), null, { timeout: 15_000 });
  await page.waitForFunction((H) => document.querySelector(`.mm-rib [data-key="${H}"] [data-mm-k="fees"]`)?.textContent !== '—', H, { timeout: 10_000 });
  await unavailable(page, 'the node gave no pool list', 'unlisted');
  await ctx.close();
});
await sect(async () => {
  const w = world({ queue: 'malformed' });
  const { ctx, page } = await open(w);
  await page.waitForFunction(() => document.querySelector('[data-kind="queued"] [data-mm-k="words"]')?.textContent === 'the pool read failed', null, { timeout: 15_000 });
  await page.waitForFunction((H) => document.querySelector(`.mm-rib [data-key="${H}"] [data-mm-k="fees"]`)?.textContent !== '—', H, { timeout: 10_000 });
  await unavailable(page, 'the pool read failed', 'failed');
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  w.queue = 'malformed';
  await page.waitForFunction(() => document.querySelector('.mm-hd [data-mm-note]')?.textContent === 'the pool read failed · pool list 0 s old', null, { timeout: 6000 }).catch(() => {});
  R.ok(await page.$eval('.mm-hd [data-mm-note]', (e) => e.textContent).catch(() => '') === 'the pool read failed · pool list 0 s old' && (await readStrip(page)).find((c) => c.key === 'mempool').value === '12' && (await readRibbon(page)).find((x) => x.kind === 'projected').state === 'ok',
    'one failed read keeps the last good answer, and says at once that the read failed and how old the list is');
  await page.clock.setFixedTime((T0 + 45) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-root]')?.dataset.queue === 'stale' && /45 s/.test(document.querySelector('[data-mm-fig="fill"] [data-mm-note]')?.textContent ?? ''), null, { timeout: 8000 });
  const st = await readStrip(page);
  const notes = Object.fromEntries(st.map((c) => [c.key, c.note]));
  const chain = await page.$eval('[data-mm-note]:not([data-mm-fig] *)', (e) => e.textContent).catch(() => '');
  R.ok(notes.mempool === ' · 45 s old' && notes.fee === ' · 45 s old' && notes.fill === ' · 45 s old' && notes.height === null && st.find((c) => c.key === 'mempool').value === '12',
    `stale: the last good answer stays, marked "45 s old" on the three figures it feeds (${JSON.stringify(notes)})`);
  R.ok(chain === 'the pool read failed · pool list 45 s old' && (await readRibbon(page)).find((x) => x.kind === 'projected').state === 'ok', `stale: the chain cell says so ("${chain}") and the projection still shows`);
  await page.clock.setFixedTime((T0 + 160) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-root]')?.dataset.queue === 'unavailable', null, { timeout: 8000 });
  await page.waitForTimeout(300);
  await unavailable(page, 'no pool list for over 150 s', 'expired');
  await ctx.close();
});

await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  w.chain = 'down';
  await page.clock.setFixedTime((T0 + 70) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-fig="weight"] [data-mm-note]') && document.querySelector('[data-mm-fig="height"] [data-mm-note]'), null, { timeout: 8000 }).catch(() => {});
  const n = Object.fromEntries((await readStrip(page)).map((c) => [c.key, c.note]));
  R.ok(['height', 'next', 'hashrate', 'weight'].every((k) => n[k] === ' · 1 m old') && n.mempool === null && /block list 1 m old/.test(await page.$eval('.mm-hd [data-mm-note]', (e) => e.textContent).catch(() => '')),
    `a failing chain feed marks HEIGHT, NEXT BLOCK, HASHRATE and WEIGHT with their age (${JSON.stringify(n)})`);
  await ctx.close();
});

/* ══ §9 · cost per tab ════════════════════════════════════════════════════ */
R.group('§9 · cost per tab — the reads the page adds, their cadence, and none while hidden');
await sect(async () => {
  const wc = world();
  const C = await open(wc, { qs: '', mm: false });
  await C.page.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
  await C.page.waitForTimeout(3000);
  const classic = new Set(wc.api);
  await C.ctx.close();
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page);
  await page.waitForTimeout(3000);
  const added = [...new Set(w.api)].filter((p) => !classic.has(p)).sort();
  R.ok(added.join() === ['/api/feeds?src=blockfees', '/api/feeds?src=blockrecord', '/api/xmr/mempool/queue'].join(),
    `against Classic the page adds exactly the queue and the two feeds (${added.join(', ')})`);
  const n0 = w.api.length;
  await page.waitForTimeout(4000);
  const win = w.api.slice(n0);
  const count = (p) => win.filter((x) => x === p).length;
  R.ok(count('/api/xmr/mempool/queue') <= count('/api/xmr/mempool') + 1 && count('/api/xmr/mempool/queue') >= 4,
    `the queue is read at the pool's own cadence, never faster (${count('/api/xmr/mempool/queue')} queue reads to ${count('/api/xmr/mempool')} pool reads in 4 s)`);
  R.ok(count('/api/feeds?src=blockrecord') === count('/api/feeds?src=blockfees') && count('/api/feeds?src=blockrecord') <= 5 && count('/api/feeds?src=blockrecord') >= 2,
    `the two feeds are read together at the record tier (${count('/api/feeds?src=blockrecord')} each in 4 s at a 1 s test tier)`);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(600);
  const n1 = w.api.length;
  await page.waitForTimeout(3000);
  const hiddenMM = w.api.slice(n1).filter((p) => p === '/api/xmr/mempool/queue' || p.startsWith('/api/feeds') || p.startsWith('/api/xmr/block/'));
  R.ok(hiddenMM.length === 0, `hidden: no queue, feed or block read in 3 s (${hiddenMM.length})`, hiddenMM.join(' '));
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const n2 = w.api.length;
  await page.waitForTimeout(1500);
  R.ok(w.api.slice(n2).includes('/api/xmr/mempool/queue'), 'visible again: the reads resume');
  await ctx.close();
});

/* ══ §10 · type floor and overflow ════════════════════════════════════════ */
R.group('§10 · no text under 12 px, no sideways overflow — 390 and 1440');
for (const vp of [{ width: 1440, height: 900, dpr: 1 }, { width: PHONE.width, height: PHONE.height, dpr: PHONE.deviceScaleFactor }]) await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w, vp);
  await ready(page);
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => {
    const root = document.querySelector('[data-mm-root]');
    const small = [];
    let texts = 0;
    for (const e of [root, ...root.querySelectorAll('*')]) {
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own || e.closest('.sr-only')) continue;
      const r = e.getBoundingClientRect();
      if (r.width === 0 && r.height === 0 && !e.closest('details:not([open])')) continue;
      texts++;
      const fs = parseFloat(getComputedStyle(e).fontSize);
      if (fs < 12) small.push(`${e.className || e.tagName}:${fs}`);
    }
    const W = innerWidth;
    const scrollers = [...root.querySelectorAll('.mm-rib, .mm-vit')].filter((s) => /auto|scroll/.test(getComputedStyle(s).overflowX));
    const over = [];
    for (const e of [root, ...root.querySelectorAll('*')]) {
      if (scrollers.some((s) => s !== e && s.contains(e))) continue;
      const r = e.getBoundingClientRect();
      if (r.width && (r.right > W + 0.5 || r.left < -0.5)) over.push(`${e.className || e.tagName}:${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    return { texts, small, over, page: document.documentElement.scrollWidth - W, scrollers: scrollers.map((s) => s.className) };
  });
  R.ok(m.texts > 80 && m.small.length === 0, `${vp.width}px: every one of ${m.texts} text boxes is ≥ 12 px`, m.small.slice(0, 5).join(' '));
  R.ok(m.over.length === 0 && m.page <= 0, `${vp.width}px: nothing past the edge (scrollers: ${m.scrollers.join(', ')})`, m.over.slice(0, 5).join(' '));
  // Legibility the font size cannot see: a label cut short, a line through a
  // figure, or one slab's caption printed over the next one's.
  const lg = await page.evaluate(() => {
    const root = document.querySelector('[data-mm-root]');
    const boxOf = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    const cut = [];
    for (const [cell, inner] of [['.mm-vt', '.mm-l > *, .mm-v > *, .mm-s > *'], ['.mm-fc > div', 'b, :scope > span'], ['.mm-face', '.mm-txt > *']]) {
      for (const c of root.querySelectorAll(cell)) {
        const C = c.getBoundingClientRect();
        for (const e of c.querySelectorAll(inner)) {
          const r = boxOf(e);
          if (r.width && (r.right > C.right + 0.5 || r.bottom > C.bottom + 0.5 || r.left < C.left - 0.5 || r.top < C.top - 0.5)) cut.push(`${e.className || e.tagName}"${e.textContent}"`);
        }
      }
    }
    // a range's height is the font's whole ascent + descent; 3px of that is empty, so stacked lines may share it
    const hits = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 3 && b.top < a.bottom - 3;
    const rows = [...root.querySelectorAll('.mm-l > *, .mm-v > *, .mm-s > *, .mm-h > *, .mm-txt > *')].filter((e) => e.textContent.trim()).map((e) => ({ t: e.textContent.trim(), r: boxOf(e) }));
    const clash = [];
    for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) if (hits(rows[i].r, rows[j].r)) clash.push(`"${rows[i].t}" × "${rows[j].t}"`);
    const med = parseFloat(root.querySelector('.mm-rib').style.getPropertyValue('--med'));
    const struck = [];
    let lines = 0;
    for (const t of root.querySelectorAll('.mm-it:not([data-kind="queued"]) .mm-txt')) {
      const T = t.getBoundingClientRect();
      const y = T.top + (1 - med) * T.height;
      lines += /repeating-linear-gradient/.test(getComputedStyle(t).backgroundImage) ? 1 : 0;
      for (const e of t.children) { const r = boxOf(e); if (y > r.top + 2 && y < r.bottom - 2) struck.push(e.textContent); }
    }
    return { cut, clash, struck, med, lines, n: rows.length };
  });
  R.ok(lg.n > 80 && lg.cut.length === 0, `${vp.width}px: no figure is cut off by its cell`, lg.cut.slice(0, 5).join(' '));
  R.ok(lg.clash.length === 0, `${vp.width}px: no two of ${lg.n} text rows overlap`, lg.clash.slice(0, 5).join(' '));
  R.ok(lg.med === 0.5 && lg.lines === 12 && lg.struck.length === 0, `${vp.width}px: the dashed median line is at median ÷ limit (${lg.med}) on ${lg.lines} slabs and runs through no figure`, lg.struck.slice(0, 5).join(' '));
  if (process.env.MM_SHOT_DIR) await page.screenshot({ path: join(process.env.MM_SHOT_DIR, `mm-${vp.width}.png`), fullPage: true });
  // Contrast at the encodings' worst case: every slab full and at heat 1, every forecast cell at the median.
  const ct = await page.evaluate(() => {
    const root = document.querySelector('[data-mm-root]');
    for (const s of root.querySelectorAll('.mm-slab')) { s.style.setProperty('--fill', '1'); s.style.setProperty('--heat', '1'); }
    for (const c of root.querySelectorAll('.mm-fc > div')) c.style.setProperty('--w', '1');
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const paint = (layers) => { cv.clearRect(0, 0, 1, 1); for (const l of layers) { cv.fillStyle = l; cv.fillRect(0, 0, 1, 1); } return [...cv.getImageData(0, 0, 1, 1).data]; };
    const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bg = getComputedStyle(root).backgroundColor;
    const low = [];
    let n = 0, min = 99;
    const test = (e, ground) => {
      const a = lum(paint([...ground, getComputedStyle(e).color])), b = lum(paint(ground));
      const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      n++; min = Math.min(min, c);
      if (c < 4.5) low.push(`${e.className || e.tagName}"${e.textContent.trim().slice(0, 16)}" ${c.toFixed(2)}`);
    };
    const texts = (r) => [...r.querySelectorAll('*')].filter((e) => [...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim()));
    for (const f of root.querySelectorAll('.mm-face')) {
      const s = f.closest('.mm-slab');
      const tint = getComputedStyle(f, s.classList.contains('mm-slab--proj') ? '::after' : '::before');
      const g = [bg, getComputedStyle(f).backgroundColor, ...(tint.display === 'none' || tint.content === 'none' ? [] : [tint.backgroundColor])];
      for (const e of texts(f)) test(e, g);
    }
    for (const c of root.querySelectorAll('.mm-fc > div')) for (const e of texts(c)) test(e, [bg, getComputedStyle(c).backgroundColor]);
    for (const e of [...root.querySelectorAll('.mm-vt, .mm-chr, .mm-hd, .mm-gl, .mm-h, .mm-asm')].flatMap((r) => [r, ...texts(r)]).filter((e) => [...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim()) && e.tagName !== 'S')) test(e, [bg, e.closest('.mm-vt') ? getComputedStyle(root.querySelector('.mm-vit')).backgroundColor : 'transparent']);
    return { n, min: min.toFixed(2), low };
  });
  R.ok(ct.n > 100 && ct.low.length === 0, `${vp.width}px: ${ct.n} texts are at least 4.5:1 with every slab full and at its hottest (lowest ${ct.min})`, ct.low.slice(0, 6).join(' · '));
  await ctx.close();
});

/* ══ §12-§18 · the projected block (MM-2) ═════════════════════════════════ */
const FACES = ['block', 'storm', 'tiles'];
const rowsOf = (n, block, from, w, rate, tier) => Array.from({ length: n }, (_, i) => ({ n: from + i, block, w, rate: rate - i * 100, tier: typeof tier === 'function' ? tier(i) : tier, seen: -60 }));
/** Everything the cell says and where, in vessel coordinates. */
const readField = (page) => page.evaluate(() => {
  const c = document.querySelector('.mm-proj');
  const v = c.querySelector('.mm-ves');
  const V = v.getBoundingClientRect();
  const cv = v.querySelector('canvas');
  const o = { face: c.dataset.mmField, held: c.dataset.held ?? null, label: cv.getAttribute('aria-label'), role: cv.getAttribute('role'), ds: { ...cv.dataset }, w: v.clientWidth, h: v.clientHeight, t: {}, y: {} };
  for (const e of c.querySelectorAll('[data-mm-f]')) { o.t[e.dataset.mmF] = e.textContent.trim(); const r = e.getBoundingClientRect(); o.y[e.dataset.mmF] = [r.top - V.top, r.bottom - V.top]; }
  o.endY = c.querySelector('[data-mm-f="end"]')?.dataset.y ?? null;
  o.bar = [...c.querySelectorAll('.mm-bar i')].map((i) => [Number(i.dataset.tier), Math.round(i.getBoundingClientRect().width / i.parentElement.getBoundingClientRect().width * 1000) / 1000]);
  o.tick = c.querySelector('.mm-bar span') ? (c.querySelector('.mm-bar span').getBoundingClientRect().left - c.querySelector('.mm-bar').getBoundingClientRect().left) / c.querySelector('.mm-bar').getBoundingClientRect().width : null;
  return o;
});
const pickFace = async (page, f) => { await page.click(`[data-mm-face="${f}"]`); await page.waitForFunction((f) => document.querySelector('.mm-ves canvas').dataset.face === f, f, { timeout: 3000 }); };
const cellReady = (page) => page.waitForFunction(() => document.querySelector('.mm-ves canvas')?.dataset.hash, null, { timeout: 15_000 });
/** Until nothing moves. A field that never settles is for the assertion after it to say. */
const settled = (page) => page.waitForFunction(() => document.querySelector('.mm-ves canvas').dataset.moving === 'false', null, { timeout: 6000 }).catch(() => {});
/** This gate's own drawn set, grid and hash, from the fixture rows and the vessel's size. */
const RANK = { fastest: 0, fast: 1, normal: 2, slow: 3 };
function expectField(rows, w, h, limit = 600_000) {
  const order = [1, 2, 3, 4, 5, 6, 7, 8, null].flatMap((b) => rows.filter((r) => r.block === b));
  const txs = [];
  let at = 0, weight = 0;
  for (const r of order) { if (weight + r.w > limit) break; const n = Math.max(1, Math.round(r.w / 100)); txs.push({ id: id(r.n), rank: r.tier === null ? '-' : RANK[r.tier], start: at, n, block: r.block, r }); at += n; weight += r.w; }
  const fw = w - 22, fh = h - 34, cells = limit / 100;
  let pitch = Math.min(9, Math.max(4, Math.floor(Math.sqrt(fw * 0.86 * fh / cells))));
  while (Math.ceil(cells / Math.floor(fw / pitch)) * pitch > fh - 20) pitch -= 0.5;
  const cols = Math.floor(fw / pitch);
  let x = 0x811c9dc5;
  for (const c of `${pitch}/${cols}|` + txs.map((t) => `${t.id}:${t.rank}:${t.start}:${t.n}`).join('|')) x = Math.imul(x ^ c.charCodeAt(0), 0x01000193) >>> 0;
  const seat = (i) => { const r = Math.floor(i / cols), k = i % cols; return [8 + ((r % 2 ? cols - 1 - k : k) + 0.5) * pitch, h - 8 - (r + 0.5) * pitch]; };
  return { txs, weight, grains: at, pitch, cols, seat, hash: x.toString(16).padStart(8, '0'), lipY: h - 8 - Math.ceil(3000 / cols) * pitch, rowY: (n) => h - 8 - Math.ceil(n / cols) * pitch };
}
/** The canvas's pixel at each point (css px, dpr 1), its alpha counted in: [r, g, b]. */
const pixels = (page, pts) => page.evaluate((pts) => { const c = document.querySelector('.mm-ves canvas').getContext('2d'); return pts.map(([x, y]) => { const [r, g, b, a] = c.getImageData(Math.round(x - 0.5), Math.round(y - 0.5), 1, 1).data; return [r, g, b].map((v) => Math.round(v * a / 255)); }); }, pts);
const lit = ([r, g, b]) => Math.max(r, g, b) > 60;
const warm = ([r, , b]) => r > b + 30;

R.group('§12 · no rail and one row — `?mm=1` at 1440, 1000 and 390');
const RAIL_LOG = () => {
  // from the moment the bundle clears the static document: every state React commits
  window.__rail = { cleared: false, commits: 0, with: 0 };
  new MutationObserver(() => {
    const root = document.getElementById('root');
    if (!root) return;
    if (window.__XMR_BOOT__ && !window.__rail.cleared) window.__rail.cleared = true;
    if (!window.__rail.cleared || !root.childElementCount) return;
    window.__rail.commits++;
    if (document.querySelector('.rail')) window.__rail.with++;
  }).observe(document, { childList: true, subtree: true });
};
const shellOf = (page) => page.evaluate(() => {
  const s = document.querySelector('.shell');
  return { rail: document.querySelectorAll('.rail').length, w: Math.round(document.querySelector('.rail')?.getBoundingClientRect().width ?? 0), cols: getComputedStyle(s).gridTemplateColumns, log: window.__rail };
});
await sect(async () => {
  const got = {};
  for (const qs of ['', '?mm=2', '?mm=1']) {
    const { ctx, page } = await open(world(), { qs, mm: qs === '?mm=1', init: RAIL_LOG });
    await page.waitForSelector(qs === '?mm=1' ? '[data-mm-root]' : '.mem-view[data-mem-view="classic"]', { timeout: 15_000 });
    await page.waitForTimeout(400);
    got[qs] = await shellOf(page);
    if (qs === '?mm=1') got.x = await page.$eval('[data-mm-root]', (e) => [e.getBoundingClientRect().left, e.getBoundingClientRect().width]);
    await ctx.close();
  }
  const m = got['?mm=1'];
  R.ok(m.log.commits > 0 && m.log.with === 0 && m.rail === 0, `\`?mm=1\`: no rail in any of ${m.log.commits} states from React's first commit on (the static document before it is Classic's)`, JSON.stringify(m));
  R.ok(got.x[0] === 0 && got.x[1] === 1440, `1440px: the page starts at the window's left edge and fills it (${got.x.join(' + ')})`);
  R.ok(got[''].rail === 1 && got[''].w > 200 && got['?mm=2'].rail === 1 && got['?mm=2'].w === got[''].w && got['?mm=2'].cols === got[''].cols && got['?mm=2'].log.with > 0,
    `with no key, and with \`mm=2\`, the rail stands as before (${got[''].w}px, columns ${got[''].cols})`, JSON.stringify(got['?mm=2']));
});
for (const [width, vessel] of [[1440, 520], [1000, 400], [390, 300]]) await sect(async () => {
  const { ctx, page } = await open(world(), { width, height: 900 });
  await cellReady(page);
  await page.waitForTimeout(300);
  const g = await page.evaluate(() => {
    const [a, b] = [...document.querySelectorAll('.mm-row > .mm-cell')].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, cut: e.scrollWidth - e.clientWidth }; });
    return { a, b, n: document.querySelectorAll('.mm-row > .mm-cell').length, v: document.querySelector('.mm-ves').getBoundingClientRect().height, page: document.documentElement.scrollWidth - innerWidth };
  });
  const side = Math.abs(g.a.t - g.b.t) < 1 && Math.abs(g.a.r - g.b.l) < 1;
  const under = g.b.t >= g.a.b - 1 && g.a.l === g.b.l && Math.abs(g.a.w - g.b.w) < 1;
  R.ok(g.n === 2 && (width >= 1100 ? side && Math.abs(g.a.w / g.b.w - 1.96) < 0.01 : under), `${width}px: ${width >= 1100 ? `side by side, ${(g.a.w / g.b.w).toFixed(2)} to 1` : 'the projected block under the chain, at its width'}`, JSON.stringify(g));
  R.ok(g.v === vessel && g.a.cut <= 0 && g.b.cut <= 0 && g.page <= 0 && g.b.r <= width, `${width}px: the vessel is ${vessel}px high, neither cell is cut, no sideways scroll`, JSON.stringify(g));
  await ctx.close();
});

R.group('§13 · the projected block at rest — the drawn set, on the canvas and in words');
await sect(async () => {
  // a richer row of block 2 stands before the last of block 1 in the answer, and one row has no tier
  const rows = [...QROWS.slice(0, 5), QROWS[6], { ...QROWS[5], tier: null }, ...QROWS.slice(7)];
  const w = world({ rows });
  const { ctx, page, log } = await open(w);
  await ready(page);
  await cellReady(page);
  await page.waitForTimeout(500);
  const f = await readField(page);
  const x = expectField(rows, f.w, f.h);
  R.ok(f.t.height === fI(H + 1) && f.t.grains === fI(x.grains) && f.t.state === 'still · settled' && f.face === 'block', `header: ${f.t.height}, ${f.t.grains} grains, "${f.t.state}"; block is the default face`, JSON.stringify(f.t));
  R.ok(f.ds.hash === x.hash && f.t.hash === `draw ${x.hash}` && f.ds.seated === String(x.grains), `the layout's hash is this gate's own (${x.hash}: pitch ${x.pitch}, ${x.cols} columns, ${x.txs.length} tx)`, `${f.ds.hash} ${f.ds.seated}`);
  const ends = await pixels(page, x.txs.flatMap((t) => [x.seat(t.start), x.seat(t.start + t.n - 1)]));
  const above = await pixels(page, [x.seat(x.grains + 2 * x.cols), x.seat(x.grains + 3 * x.cols + 7)]);
  R.ok(ends.every(lit) && !above.some(lit), 'on the canvas: a grain at the first and last seat of every transaction, none above the last', JSON.stringify({ dark: ends.filter((p) => !lit(p)).length, above }));
  const none = x.txs.findIndex((t) => t.rank === '-');
  R.ok(!warm(ends[none * 2]) && !warm(ends[none * 2 + 1]) && ends.filter((p, i) => i >> 1 !== none).every(warm), 'the transaction with no tier is neutral ink, every other a warm tier colour', JSON.stringify(ends));
  R.ok(f.t.lip === 'lip · the median · 300.0 KB' && f.t.collar === 'collar · the limit · 600.0 KB' && f.t.end === 'next block ends here' && !('rest' in f.t) && !('mark' in f.t), 'the lip, the collar and the end of block 1 are labelled; nothing past the collar', JSON.stringify(f.t));
  R.ok(Math.abs(Number(f.endY) - x.rowY(2550)) < 0.06 && Number(f.endY) > x.lipY, `block 1's line is at its last row, below the lip (${f.endY} against ${x.lipY})`);
  R.ok(f.t.foot === '415.0 KB of 300.0 KB median · 138% full · 12 pending · 6 in the next block' && f.t.queue === 'live', `the foot: "${f.t.foot}", ${f.t.queue}`);
  const want = [[0, 81 / 600], [1, 129 / 600], [2, 120 / 600], [3, 40 / 600], [4, 45 / 600]];
  R.ok(f.bar.length === 5 && f.bar.every(([k, v], i) => k === want[i][0] && Math.abs(v - want[i][1]) < 0.003) && Math.abs(f.tick - 0.5) < 0.005, 'the capacity bar: weight by tier over twice the median, the tick at the median', JSON.stringify([f.bar, f.tick]));
  R.ok(f.role === 'img' && f.label === `Projected block as grains, height ${fI(H + 1)}: 415.0 KB of the 300.0 KB median, 138% full, 12 pending, 6 in the next block. By fee tier: 2 fastest, 81.0 KB; 3 fast, 129.0 KB; 4 normal, 120.0 KB; 2 slow, 40.0 KB; 1 no tier, 45.0 KB.`,
    'the canvas is an image whose label says the figures by tier', f.label);

  // the pointer: one line, no control
  const tipAt = async (px, py) => { const b = await page.locator('.mm-ves').boundingBox(); await page.mouse.move(b.x + px, b.y + py); await page.waitForTimeout(60); return page.$eval('.mm-tip', (e) => (e.hidden ? null : e.textContent)); };
  const t2 = x.txs.find((t) => t.id === id(2));
  const line = (t) => `${t.id.slice(0, 10)}… · ${fI(t.r.rate)} pcn/wt · ${fKB(t.r.w)} KB · ${t.r.tier ?? 'no tier'} · ${t.r.block === 1 ? 'next block' : t.r.block === null ? 'past block +8' : `block +${t.r.block}`}`;
  R.ok(await tipAt(...x.seat(t2.start + 9)) === line(t2) && await tipAt(...x.seat(x.txs[none].start + 9)) === line(x.txs[none]) && await tipAt(f.w / 2, 60) === null, `pointing at a grain shows "${line(t2)}"`);
  const cur = await page.evaluate(() => { const e = document.querySelector('.mm-ves canvas'); return [getComputedStyle(e).cursor, e.tabIndex, Boolean(e.onclick), document.querySelectorAll('.mm-ves button, .mm-ves a, .mm-ves [tabindex]').length]; });
  R.ok(cur[0] !== 'pointer' && cur[1] === -1 && !cur[2] && cur[3] === 0, 'and it is not a control: no pointer cursor, nothing to focus');

  // the switch, from the keyboard
  const n0 = log.reqs.length;
  const radios = () => page.$$eval('[data-mm-face]', (els) => els.map((e) => `${e.dataset.mmFace}:${e.getAttribute('role')}:${e.getAttribute('aria-checked')}:${e.tabIndex}:${e === document.activeElement}`).join(' '));
  await page.focus('[data-mm-face="block"]');
  const seq = [];
  for (const k of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp']) { await page.keyboard.press(k); await page.waitForTimeout(80); seq.push(await page.$eval('.mm-ves canvas', (e) => e.dataset.face)); }
  const state = await radios();
  R.ok(seq.join() === 'storm,tiles,block,tiles,storm' && state === 'block:radio:false:-1:false storm:radio:true:0:true tiles:radio:false:-1:false' && await page.$eval('.mm-proj [role="radiogroup"]', (e) => Boolean(e.getAttribute('aria-label'))),
    `the switch is a radio group: the arrow keys walk it round, focus goes with the choice (${seq.join(' → ')})`, state);
  R.ok(new URL(page.url()).search === '?mm=1' && log.reqs.slice(n0).every((u) => u.includes('/api/')), 'the face is session state: no URL change, no extra request kind');

  const s = await readField(page);
  R.ok(s.t.state === 'pouring' && s.t.bar === '255/300 KB' && s.ds.hash === x.hash && /^Projected block as a fee storm/.test(s.label) && (await tipAt(f.w - 40, f.h / 2)) === null, `storm: "${s.t.state}", the bar says ${s.t.bar}, the same drawn set`, JSON.stringify(s.t));
  await pickFace(page, 'tiles');
  await settled(page);
  const t = await readField(page);
  const cw = f.w / 40, tile = (tx) => { const cum = x.txs.slice(0, tx).reduce((a, q) => a + q.r.w, 0); const col = Math.floor(cum / 15_000); return [(col + 0.5) * cw, 46 + ((cum % 15_000) + 400) / 15_000 * (f.h - 46 - 4)]; };
  const tips = [];
  for (const tx of [0, 3, none, x.txs.length - 1]) tips.push([await tipAt(...tile(tx)), line(x.txs[tx])]);
  R.ok(t.t.state === 'tiles · fee order' && t.ds.hash === x.hash && /^Projected block as tiles, area by weight/.test(t.label) && tips.every(([a, b]) => a === b), 'tiles: columns of 1/20 median, each transaction where this gate puts it', JSON.stringify(tips.filter(([a, b]) => a !== b)));
  await ctx.close();
  // a second load of the same answer
  const B = await open(world({ rows }));
  await cellReady(B.page);
  const again = await readField(B.page);
  R.ok(again.ds.hash === x.hash && again.ds.seated === String(x.grains), `a second load draws the same picture (${again.ds.hash})`);
  await B.ctx.close();
});

R.group('§14 · past the limit, and past the median');
/** Block 1 at 330 KB, 280 KB more behind it, then what no vessel holds. */
const HEAVY = [...rowsOf(110, 1, 1, 3000, 900_000, (i) => ['fastest', 'fast', 'normal'][i % 3]), ...rowsOf(90, 2, 1001, 3000, 400_000, 'normal'), ...rowsOf(10, 3, 2001, 9000, 100_000, 'slow')];
await sect(async () => {
  const w = world({ rows: HEAVY });
  const { ctx, page } = await open(w);
  await cellReady(page);
  await page.waitForTimeout(400);
  const f = await readField(page);
  const x = expectField(HEAVY, f.w, f.h);
  R.ok(f.t.rest === '+90.0 KB past the collar · 10 tx' && f.t.grains === fI(6000) && f.ds.hash === x.hash && f.ds.seated === '6000', `690 KB pending: 6,000 grains are drawn and the rest is said ("${f.t.rest}")`, JSON.stringify(f.t));
  const [top, over] = [await pixels(page, [x.seat(5999), x.seat(5999 - (5999 % x.cols))]), await pixels(page, Array.from({ length: 40 }, (_, i) => [8 + (i + 0.5) * (f.w - 22) / 40, x.rowY(6000) - x.pitch / 2]))];
  R.ok(top.every(lit) && !over.some(warm), 'the last grain is under the collar and none is over it', JSON.stringify(over.filter(warm)));
  R.ok(f.t.end === 'next block ends here' && Math.abs(Number(f.endY) - x.rowY(3300)) < 0.06 && Number(f.endY) < x.lipY && f.y.end[1] <= Number(f.endY) + 1 && f.y.lip[0] >= x.lipY, `block 1 at 330 KB: its line is above the lip (${f.endY} against ${x.lipY}), its label over it, the lip's under the lip`, JSON.stringify(f.y));
  R.ok(!/clears next block/i.test(await MM_TEXT(page)), 'nothing calls the lip the cut');
  for (const face of ['storm', 'tiles']) { await pickFace(page, face); R.ok((await readField(page)).t.rest === '+90.0 KB past the collar · 10 tx', `${face} says it too`); }
  await ctx.close();
});

R.group('§15 · an arrival — exactly the mined ids that the field knew');
/** Which seats of the resting block face are painted, by transaction number. */
const painted = async (page, x) => { const px = await pixels(page, x.txs.map((t) => x.seat(t.start + (t.n >> 1)))); return x.txs.filter((t, i) => lit(px[i])).map((t) => t.r.n).join(); };
const land = async (page, w) => {
  await page.clock.setFixedTime((T0 + SP) * 1000);
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
};
/** Until something flies; the assertion after it says what, or that nothing did. */
const flown = (page) => page.waitForFunction(() => document.querySelector('.mm-ves canvas').dataset.flown, null, { timeout: 4000 }).catch(() => {});
const KNOWN = [1, 2, 3, 101].map(id).join();   // MINED_IDS less the one the pool never had
for (const face of ['block', 'storm']) await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await pickFace(page, face);
  await page.waitForTimeout(900);
  const f = await readField(page);
  await land(page, w);
  await flown(page);
  const fl = (await readField(page)).ds;
  R.ok(fl.flown === KNOWN && fl.flights === '1', `${face}: the 4 mined transactions the field held fly, the fifth is not invented, no other goes`, fl.flown?.split(',').map((q) => q.slice(0, 8)).join());
  await page.waitForFunction(() => !document.querySelector('.mm-rib .mm-sh'), null, { timeout: 4000 });
  if (face === 'block') {
    const late = Date.now();
    await settled(page);
    R.ok(Date.now() - late < 600, `the flight ends with the ribbon's stroke (${Date.now() - late} ms after it)`);
    // two more answers still list all twelve: what the block took is not put back
    await page.waitForTimeout(1300);
    await settled(page);
    const x = expectField(QROWS, f.w, f.h);
    R.ok(await painted(page, x) === '4,5,6,102,103,104,201,202', 'a late answer that still lists them does not put them back: their seats are bare, every other is filled', await painted(page, x));
    w.rows = QROWS.filter((r) => ![1, 2, 3, 101].includes(r.n)).map((r) => ({ ...r, block: r.block === 2 ? 1 : r.block }));
    const y = expectField(w.rows, f.w, f.h);
    await page.waitForFunction((h) => document.querySelector('.mm-ves canvas').dataset.hash === h && document.querySelector('.mm-ves canvas').dataset.moving === 'false', y.hash, { timeout: 6000 }).catch(() => {});
    R.ok(await painted(page, y) === '4,5,6,102,103,104,201,202' && (await readField(page)).ds.flights === '1', 'the next answer closes the gaps, with no second flight', await painted(page, y));
  }
  R.ok(w.blockReads.join() === String(H + 1), `one block read, the audit's own (${w.blockReads.join()})`);
  await ctx.close();
});
await sect(async () => {
  // the queue answer loses them before the feed knows of the block; one more leaves without being mined
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await page.waitForTimeout(900);
  w.rows = QROWS.filter((r) => ![1, 2, 3, 4, 101].includes(r.n));
  await page.waitForFunction(() => document.querySelector('[data-mm-f="foot"]').textContent.includes('7 pending'), null, { timeout: 4000 });
  await settled(page);
  const before = (await readField(page)).ds;
  await land(page, w);
  await flown(page);
  const fl = (await readField(page)).ds;
  R.ok(before.flown === undefined && before.moving === 'false', 'transactions that leave the pool fade; nothing flies before a block says so');
  R.ok(fl.flown === KNOWN && !fl.flown.includes(id(4)), 'remembered: the mined ones fly from the seats they had, the one that merely left does not', fl.flown?.split(',').map((q) => q.slice(0, 8)).join());
  await ctx.close();
});
await sect(async () => {
  const w = world({ noList: true });
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await page.waitForTimeout(900);
  await land(page, w);
  await page.waitForTimeout(2600);
  const f = await readField(page);
  R.ok(w.blockReads.length === 1 && f.ds.flown === undefined && f.ds.flights === undefined && await painted(page, expectField(QROWS, f.w, f.h)) === QROWS.map((r) => r.n).join(), 'a block whose list does not come: nothing flies and nothing is taken');
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await pickFace(page, 'tiles');
  await page.waitForTimeout(900);
  await page.evaluate(() => { window.__mv = 0; new MutationObserver(() => { if (document.querySelector('.mm-ves canvas').dataset.moving === 'true') window.__mv++; }).observe(document.querySelector('.mm-ves canvas'), { attributes: true }); });
  const tileOf = (f) => pixels(page, [[f.w / 80, 46 + 30], [f.w * 14.5 / 40, 46 + 30]]);
  const f = await readField(page);
  const a = await tileOf(f);
  await land(page, w);
  await page.waitForTimeout(2300);
  const b = await tileOf(f);
  const d = (await readField(page)).ds;
  R.ok(await page.evaluate(() => window.__mv) >= 1 && d.moving === 'false' && d.flown === undefined && a.every(lit) && !lit(b[0]) && lit(b[1]), 'tiles: the mined ones cross-fade away and nothing flies', JSON.stringify({ a, b, d }));
  await ctx.close();
});

R.group('§16 · every state of the pool, in the vessel');
const cellSays = async (page) => { const f = await readField(page); return { face: f.face, words: f.t.words ?? null, foot: f.t.foot, queue: f.t.queue, grains: f.t.grains, state: f.t.state ?? null, hash: f.t.hash, lines: ['lip', 'collar', 'end', 'rest', 'mark'].filter((k) => k in f.t).join(), bar: f.bar.length, tick: f.tick !== null, hatch: f.label.split(': ').slice(1).join(': ').slice(0, 60) }; };
const NO_POOL = '— of — median · — full · — pending';
for (const [name, over, words] of [['loading', { queue: 'silent' }, 'reading the pool'], ['unlisted', { queue: 'unlisted' }, 'the node gave no pool list'], ['failed', { queue: 'malformed' }, 'the pool read failed']]) await sect(async () => {
  const { ctx, page } = await open(world(over));
  await page.waitForFunction((w) => document.querySelector('[data-mm-f="words"]')?.textContent === w, words, { timeout: 8000 }).catch(() => {});
  const s = await cellSays(page);
  R.ok(s.face === 'none' && s.words === words && s.queue === words && s.foot === NO_POOL && s.grains === '—' && s.hash === 'draw —' && s.lines === '' && s.state === null && s.bar === 0 && !s.tick && s.hatch === words, `${name}: an empty vessel says "${words}", the foot is em-dashes, no bar`, JSON.stringify(s));
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await page.waitForTimeout(600);
  const hash = (await readField(page)).ds.hash;
  w.queue = 'malformed';
  await page.clock.setFixedTime((T0 + 45) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-f="queue"]')?.textContent === 'the pool read failed · pool list 45 s old', null, { timeout: 8000 });
  const f = await readField(page);
  R.ok(f.held === '1' && f.t.mark === 'pool list 45 s old' && f.t.queue === 'the pool read failed · pool list 45 s old' && f.ds.hash === hash && f.ds.seated === '4150' && f.t.foot.startsWith('415.0 KB of 300.0 KB'), `held: the last good answer stays, marked "${f.t.mark}"`, JSON.stringify(f.t));
  await pickFace(page, 'storm');
  await page.waitForTimeout(300);
  R.ok((await readField(page)).ds.moving === 'false' && (await readField(page)).t.state === 'still · settled', 'held: the storm stands still');
  await page.clock.setFixedTime((T0 + 160) * 1000);
  await page.waitForFunction(() => document.querySelector('[data-mm-f="words"]')?.textContent === 'no pool list for over 150 s', null, { timeout: 8000 }).catch(() => {});
  const s = await cellSays(page);
  R.ok(s.face === 'none' && s.foot === NO_POOL && s.lines === '' && s.bar === 0 && !s.tick, 'expired: an empty vessel says so, and no figure is left behind', JSON.stringify(s));
  await ctx.close();
});
await sect(async () => {
  const w = world({ queue: 'nomodel' });
  const { ctx, page } = await open(w);
  await page.waitForFunction(() => /no model/.test(document.querySelector('[data-mm-f="words"]')?.textContent ?? ''), null, { timeout: 15_000 });
  const s = await cellSays(page);
  R.ok(s.face === 'none' && s.words === 'no model · the node reported no block weight limit' && s.lines === '' && s.grains === '—' && s.foot === '415.0 KB of — median · — full · 12 pending' && s.bar === 0 && !s.tick, 'no model: the words, no lip, no collar, no grains; what is pending is still counted', JSON.stringify(s));
  w.queue = 'ok';
  w.rows = [];
  await page.waitForFunction(() => document.querySelector('[data-mm-f="words"]')?.textContent === 'nothing pending' && document.querySelector('[data-mm-f="state"]'), null, { timeout: 6000 }).catch(() => {});
  const e = await cellSays(page);
  R.ok(e.face === 'block' && e.words === 'nothing pending' && e.foot === '0.0 KB of 300.0 KB median · 0% full · 0 pending' && e.queue === 'live' && e.grains === '0' && e.lines === 'lip,collar' && e.bar === 0 && e.tick && e.state === 'still · settled', 'empty pool: "nothing pending", a measured 0 KB and 0 %, not a missing one', JSON.stringify(e));
  w.rows = QROWS;
  w.unlisted = 30;
  w.complete = false;
  await page.waitForFunction(() => /42 pending/.test(document.querySelector('[data-mm-f="foot"]')?.textContent ?? ''), null, { timeout: 6000 });
  await settled(page);
  const c = await cellSays(page);
  R.ok(c.face === 'block' && c.words === null && c.grains === '4,150' && c.queue === 'first 12 of 42 listed · pool list: read in part' && c.lines.includes('rest'), `cut and partial: the listed part is drawn, with the page's own note ("${c.queue}")`, JSON.stringify(c));
  await ctx.close();
});

R.group('§17 · animation frames — none once settled, hidden, off screen or reduced');
/** Counts from here on. Installed after the load: Playwright's pinned clock puts its own requestAnimationFrame in at boot. */
const count = (page) => page.evaluate(() => {
  window.__fr = { raf: 0, draw: 0 };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => { if (/\/assets\/mm-/.test(new Error().stack)) window.__fr.raf++; return raf(cb); };
  const st = CanvasRenderingContext2D.prototype.setTransform;
  CanvasRenderingContext2D.prototype.setTransform = function (...a) { if (this.canvas.closest?.('.mm-ves')) window.__fr.draw++; return st.apply(this, a); };
});
// a settled face still draws once for each answer (one every 500 ms here), outside any animation frame
const frames = async (page, ms) => { const a = await page.evaluate(() => ({ ...window.__fr })); await page.waitForTimeout(ms); const b = await page.evaluate(() => ({ ...window.__fr })); return { raf: b.raf - a.raf, draw: b.draw - a.draw }; };
const setHidden = (page, on) => page.evaluate((on) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => on });
  document.dispatchEvent(new Event('visibilitychange'));
}, on);
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w);
  await ready(page); await cellReady(page);
  await count(page);
  await page.waitForTimeout(900);
  const block = await frames(page, 1500);
  // something to pour: the counter must be able to count
  w.rows = [...QROWS, ...rowsOf(3, null, 301, 20_000, 20_000, 'slow')];
  await page.waitForFunction(() => document.querySelector('.mm-ves canvas').dataset.moving === 'true', null, { timeout: 4000 }).catch(() => {});
  const word = await page.$eval('[data-mm-f="state"]', (e) => e.textContent);
  const pour = await frames(page, 700);
  await settled(page);
  const after = await frames(page, 1200);
  R.ok(block.raf === 0 && block.draw <= 4 && pour.raf > 5 && word === 'pouring' && after.raf === 0 && after.draw <= 4, `block: no frame once settled (${block.raf}), frames while grains pour (${pour.raf} in 0.7 s), none again after (${after.raf})`, JSON.stringify({ block, pour, word, after }));
  await pickFace(page, 'tiles');
  await settled(page);
  const tiles = await frames(page, 1200);
  R.ok(tiles.raf === 0 && tiles.draw <= 4, `tiles: no frame once settled (${tiles.raf})`, JSON.stringify(tiles));
  await pickFace(page, 'storm');
  const storm = await frames(page, 2000);
  R.ok(storm.raf > 10 && storm.draw > 10 && storm.draw <= 62, `storm: it runs, at no more than 30 drawn frames a second (${storm.draw} in 2 s)`, JSON.stringify(storm));
  await setHidden(page, true);
  await page.waitForTimeout(200);
  const hid = await frames(page, 1500);
  R.ok(hid.raf === 0 && hid.draw <= 1, `hidden tab: the storm stops (${hid.raf})`, JSON.stringify(hid));
  await setHidden(page, false);
  await page.waitForTimeout(200);
  const back = await frames(page, 800);
  R.ok(back.draw > 4, `visible again: it goes on (${back.draw} in 0.8 s)`);
  await ctx.close();
});
await sect(async () => {
  // a phone, where the cell starts below the fold
  const { ctx, page } = await open(world(), { width: 390, height: 420 });
  await ready(page); await cellReady(page);
  await count(page);
  await page.evaluate(() => document.querySelector('[data-mm-face="storm"]').click());
  await page.waitForTimeout(500);
  const off = await frames(page, 1500);
  const word = await page.$eval('[data-mm-f="state"]', (e) => e.textContent);
  const top = await page.$eval('.mm-ves', (e) => e.getBoundingClientRect().top);
  R.ok(top > 420 && off.raf === 0 && off.draw <= 4 && word === 'paused · off-screen', `off screen: no frame (${off.raf}), and it says "${word}"`, JSON.stringify({ top, off }));
  await page.$eval('.mm-ves', (e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(400);
  const on = await frames(page, 800);
  R.ok(on.draw > 4, `scrolled into view: it runs (${on.draw} in 0.8 s)`);
  await ctx.close();
});
await sect(async () => {
  const w = world();
  const { ctx, page } = await open(w, { reduce: true });
  await ready(page); await cellReady(page);
  await count(page);
  const hash = (await readField(page)).ds.hash;
  for (const f of FACES) {
    await pickFace(page, f);
    await page.waitForTimeout(200);
    const n = await frames(page, 700);
    const s = await readField(page);
    R.ok(n.raf === 0 && n.draw <= 3 && s.ds.moving === 'false' && s.t.state === (f === 'tiles' ? 'tiles · fee order' : 'still · reduced motion'), `reduced motion, ${f}: one still drawing ("${s.t.state}", ${n.raf} frames)`, JSON.stringify(n));
  }
  await pickFace(page, 'block');
  const f = await readField(page);
  const x = expectField(QROWS, f.w, f.h);
  const a = await page.evaluate(() => window.__fr.raf);
  await land(page, w).catch(() => {});   // no stroke under reduced motion: the wait below is the one that counts
  await page.waitForFunction((h) => document.querySelector(`.mm-rib > .mm-it[data-key="${h}"][data-kind="mined"]`), H + 1, { timeout: 8000 });
  await page.waitForTimeout(900);
  const seats = await painted(page, x);
  const b = await page.evaluate(() => window.__fr.raf);
  const d = (await readField(page)).ds;
  R.ok(seats === '4,5,6,102,103,104,201,202' && d.flown === undefined && b - a === 0 && d.hash === hash, `reduced motion: an arrival replaces the drawing, and nothing flies (${b - a} frames)`, `${seats} ${JSON.stringify(d)}`);
  await ctx.close();
});

R.group('§18 · the labels — 12 px, 4.5:1, in the vessel, off one another');
const labelCheck = (page) => page.evaluate(() => {
  const cell = document.querySelector('.mm-proj');
  const root = document.querySelector('[data-mm-root]');
  const V = cell.querySelector('.mm-ves').getBoundingClientRect();
  const own = (e) => [...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim());
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = (layers) => { cv.clearRect(0, 0, 1, 1); for (const l of layers) { cv.fillStyle = l; cv.fillRect(0, 0, 1, 1); } return [...cv.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const small = [], low = [], out = [], clash = [];
  let n = 0, min = 99;
  for (const e of cell.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (!own(e) || !r.width) continue;
    n++;
    const cs = getComputedStyle(e);
    if (parseFloat(cs.fontSize) < 12) small.push(`${e.textContent.trim()}:${cs.fontSize}`);
    const ground = [];
    for (let p = e; p; p = p === root ? null : p.parentElement) ground.unshift(getComputedStyle(p).backgroundColor);
    const a = lum(paint([...ground, cs.color])), b = lum(paint(ground));
    const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    min = Math.min(min, c);
    if (c < 4.5) low.push(`${e.textContent.trim()} ${c.toFixed(2)}`);
  }
  const labels = [...cell.querySelectorAll('.mm-vl, .mm-vw')].map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect(), cut: e.scrollWidth > e.clientWidth + 1 }));
  for (const { t, r, cut } of labels) if (cut || r.left < V.left || r.right > V.right || r.top < V.top || r.bottom > V.bottom) out.push(t);
  labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom - 0.5 && b.r.top < a.r.bottom - 0.5) clash.push(`"${a.t}" × "${b.t}"`); }));
  const heads = [...cell.querySelectorAll('.mm-hd > *, .mm-foot > *')].map((e) => e.getBoundingClientRect()).filter((r) => r.right > innerWidth || r.left < 0).length;
  return { n, min, small, low, out, clash, labels: labels.map((l) => l.t), heads, page: document.documentElement.scrollWidth - innerWidth };
});
for (const [width, height, dpr] of [[1440, 900, 1], [1000, 900, 1], [390, 844, 2]]) await sect(async () => {
  const w = world({ rows: HEAVY });
  const { ctx, page } = await open(w, { width, height, dpr });
  await cellReady(page);
  const bad = [];
  let n = 0, min = 99, seen = 0;
  const walk = async (name) => {
    for (const f of FACES) {
      await pickFace(page, f);
      await page.waitForTimeout(120);
      const c = await labelCheck(page);
      n += c.n; min = Math.min(min, c.min); seen += c.labels.length;
      for (const k of ['small', 'low', 'out', 'clash']) if (c[k].length) bad.push(`${name}/${f} ${k}: ${c[k].slice(0, 2).join(' | ')}`);
      if (c.heads || c.page > 0) bad.push(`${name}/${f} past the edge`);
      if (process.env.MM_SHOT_DIR) await page.locator('.mm-proj').screenshot({ path: join(process.env.MM_SHOT_DIR, `field-${width}-${name}-${f}.png`) });
    }
  };
  await walk('over');
  const till = (t) => page.waitForFunction((t) => document.querySelector('[data-mm-f="foot"]').textContent.includes(t), t, { timeout: 6000 });
  w.rows = QROWS; await till(' 12 pending'); await walk('plain');
  w.rows = []; await till(' 0 pending'); await walk('empty');
  w.rows = HEAVY; w.unlisted = 40; w.complete = null; await till(' 250 pending'); await walk('cut');
  w.queue = 'malformed';
  await page.clock.setFixedTime((T0 + 149) * 1000);
  await page.waitForSelector('[data-mm-f="mark"]', { timeout: 8000 });
  await walk('held');
  R.ok(seen > 40 && bad.length === 0, `${width}px: over five states and three faces, ${n} texts are ≥ 12 px and ≥ 4.5:1 (lowest ${min.toFixed(2)}), and ${seen} vessel labels are whole, inside and apart`, bad.slice(0, 6).join(' · '));
  await ctx.close();
});

/* ══ §11 · hygiene ════════════════════════════════════════════════════════ */
R.group('§11 · hygiene over every `?mm=1` load');
await sect(async () => {
  const foreign = LOGS.flatMap((l) => l.reqs).filter((u) => !u.startsWith('data:') && !u.startsWith('blob:') && new URL(u).origin !== ORIGIN);
  R.ok(LOGS.length >= 9 && foreign.length === 0, `no request to another host across ${LOGS.length} loads`, [...new Set(foreign)].slice(0, 3).join(' '));
  const errs = LOGS.flatMap((l) => [...l.errors.map((e) => `pageerror ${l.qs}: ${e}`), ...l.console.filter((c) => c.type === 'error').map((c) => `${l.qs}: ${c.text}`)]);
  R.ok(errs.length === 0, `no console error and no page error (${errs.length})`, errs.slice(0, 3).join(' | '));
  // Production React words a mismatch as "Minified React error #418" (and its neighbours), so the text test
  // covers both forms, and the boot record each load kept is read as well.
  const hyd = LOGS.flatMap((l) => l.console).filter((c) => /hydrat|did not match|server rendered|Minified React error #4(18|19|2[0-5])/i.test(c.text)).map((c) => c.text);
  const boots = LOGS.filter((l) => !(l.boot?.mode === 'render' && l.boot.recoverable.length === 0)).map((l) => `${l.qs}: ${JSON.stringify(l.boot).slice(0, 160)}`);
  R.ok(hyd.length === 0 && boots.length === 0, `no hydration warning and nothing recovered on any of ${LOGS.length} loads`, [...hyd, ...boots].slice(0, 2).join(' | '));
});

await browser.close();
process.exit(R.finish());
