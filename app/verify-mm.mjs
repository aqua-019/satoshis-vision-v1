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
     §11 hygiene — no other host, no console error, no hydration warning

   Every /api/* answer is a fixture: serve-dist answers 501, and the figures
   this gate asserts are the fixture's, derived below from the same numbers it
   serves. `Date.now` is pinned with Playwright's clock so every age the page
   prints is a known number; timers keep running.

   WHAT THIS GATE CANNOT SEE: whether the composition looks right (that was done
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
  const txs = QROWS.map((t) => ({ txid: id(t.n), weight: t.w, fee: t.rate * t.w, fee_rate: t.rate, fee_tier: t.tier, inputs: 2, outputs: 2, seen: t.seen === null ? null : T0 + t.seen, block: t.block }));
  const at = (k) => txs.filter((t) => t.block === k);
  const sum = (a, f) => a.reduce((s, t) => s + t[f], 0);
  const blocks = Array.from({ length: 8 }, (_, i) => {
    const b = at(i + 1);
    const r = b.map((t) => t.fee_rate).sort((x, y) => x - y);
    return { index: i + 1, tx_count: b.length, weight: sum(b, 'weight'), fees: sum(b, 'fee'), fee_rate_floor: r.length ? r[0] : null, fee_rate_median: r.length ? r[Math.floor(r.length / 2)] : null, fill_pct: Math.round(sum(b, 'weight') / 3000), over_median: false, penalty: 0 };
  });
  return {
    pool_list: 'ok', receive_time_source: 'node', pool_complete: true,
    model: { rule: 'fee-rate order, each block filled to the median weight', source_ref: 'tx_pool.cpp', median_weight: 300_000, max_weight: 600_000, base_reward: 600_000_000_000, ref_weight: 3_000, weight_source: 'get_info', tiebreak: 'receive_time', assumptions: ['every listed transaction is relayed to the miner', 'no miner pays the penalty to exceed the median'] },
    txs_total: txs.length, txs_listed: txs.length, truncated: false, excluded_double_spend: 0, excluded_incomplete: 0,
    txs, blocks, beyond: { tx_count: at(null).length, weight: sum(at(null), 'weight') }, tiers: TIERS,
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
    if (p === '/api/xmr/mempool/queue') return json(mkQueue(w));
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

async function open(w, { qs = '?mm=1', width = 1440, height = 900, reduce = false, dpr = 1, mm = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const log = { qs, reqs: [], console: [], errors: [] };
  page.on('request', (r) => log.reqs.push(r.url()));
  page.on('console', (m) => log.console.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => log.errors.push(String(e.message).split('\n')[0]));
  await page.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 500, chain: 500, record: 1000 }; });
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
    .filter((p) => !p.includes('/moneromempool/') && !p.endsWith('/pages/MempoolPage.tsx'))
    .filter((p) => KEY_RX.test(readFileSync(p, 'utf8')));
  const DOOR = readFileSync(join(SRC, 'pages/MempoolPage.tsx'), 'utf8');
  R.ok(hits.length === 0 && /params\.get\("mm"\) === "1"/.test(DOOR), 'only the door names the key in src/ (no nav, no ⌘K entry, no route)', hits.join(' '));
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
