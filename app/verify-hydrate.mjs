#!/usr/bin/env node
/**
 * verify-hydrate.mjs — D1911 hydrateRoot contract across all 28 prerendered routes, and the 26 addresses with a `?p=`.
 *
 * Run against serve-dist (default real headers on :4173):
 *   node verify-hydrate.mjs
 *
 * Sections:
 *   §1 · Boot mode & zero recoverable errors — 28 routes × {1440, 390} × {cold, warm} = 112 loads
 *   §2 · Node reuse — pre-boot tagged main#main heading survives hydration on all 28 routes
 *   §3 · DOM equality — hydrated #root subtree equals forced createRoot #root subtree on all 28 routes
 *   §3b · The addresses with a ?p= of their own: no other page before it, no error, the same nodes, the same DOM
 *   §4 · #421 race — 3s lazy chunk delay + immediate feed on /live/mempool, /future, /learn/sim
 *   §4a · Reading on in the static page, and following its links, before the page's script is there
 *   §4b · Chunk preload timing — current route (+ nested tab) chunk starts ≤80 ms after __XMR_BOOT__.at
 *   §5 · Guard paths — 404 and any other query take createRoot; trailing-slash /live/mempool/ hydrates
 *   §5b · The mempool page hydrates at every address that it has, at four widths and on two hosts
 *   §6 · Planted controls — text mutation, wrong data-prerender, attribute tamper, useId swap, theme clobber, preload disabled
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeReporter, launchChromium, BASE, coldBootOff, openMap, throttle, PHONE } from './verify-lib.mjs';
import { STATUS_FIXTURE } from './verify-fixtures.mjs';
import { R as RT } from './scripts/routes.mjs';
import { ASKED, folderAt, oldPage, staticPages } from './scripts/folders.mjs';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = join(APP_DIR, 'dist');
const GRAPH_PATH = join(APP_DIR, '.perf', 'bundle-graph.json');
const R = makeReporter('verify-hydrate');

const HYDRATION_ERR_RE = /Hydration|#41[89]|#42[1-5]|did not match|server-rendered HTML/i;
/** So many ms after the start of the script the page's own is asked for. On CI it takes 16 to 36, and without the preload 149 to 250. */
const SOON = 80;
const FIXED_TIME_ISO = '2026-12-11T12:00:00.000Z';
const FIXED_TIME_MS = Date.parse(FIXED_TIME_ISO);

const PAGES = existsSync(DIST_DIR) ? staticPages(DIST_DIR).map(({ at }) => at).sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b))) : [];
const PRERENDER_ROUTES = PAGES.filter((at) => !at.includes('?'));

R.group('── 0 · preconditions ──');
R.ok(
  PRERENDER_ROUTES.length === 28 && PRERENDER_ROUTES.includes(RT.HOME),
  `found ${PRERENDER_ROUTES.length} prerendered routes including ${RT.HOME} (expected 28)`,
);

const bundleGraph = existsSync(GRAPH_PATH) ? JSON.parse(readFileSync(GRAPH_PATH, 'utf8')) : null;
R.ok(bundleGraph !== null, 'bundle-graph.json present for chunk resolution');

/** The file that a module of the site came into. */
const chunkFileFor = (moduleId) => bundleGraph?.chunks.find((c) => !c.isEntry && c.modules.includes(moduleId))?.fileName ?? null;

/* ── deterministic /api/** fixtures (zero wall-clock dependence) ─────────── */
const HEX = (c) => c.repeat(64);
const API_FIXTURES = {
  tip: { height: 3_700_123 },
  network: {
    height: 3_700_124,
    difficulty: 412_000_000_000,
    hashrate: 3_433_333_333,
    nettype: 'mainnet',
    version: '0.18.4.1',
    synchronized: true,
    tx_count: 42_000_000,
    top_block_hash: HEX('b'),
    alt_blocks_count: 0,
    database_size: 95_000_000_000,
    adjusted_time: 1_796_990_400,
    block_weight_limit: 600_000,
    block_weight_median: 300_000,
  },
  blocks: {
    blocks: Array.from({ length: 10 }, (_, i) => ({
      height: 3_700_123 - i,
      timestamp: 1_796_990_400 - i * 120,
      size: 22_000,
      txs: 12,
      hash: HEX(String(i)),
      reward: 600_000_000_000,
      difficulty: 412_000_000_000,
    })),
  },
  mempool: {
    txs: Array.from({ length: 12 }, (_, i) => ({
      id: HEX((i % 10).toString(16)),
      fee: 3_400 + i * 100,
      size: 1_500 + i * 50,
      receive_time: 1_796_990_300 - i * 10,
    })),
    count: 12,
    bytes: 21_300,
    // The same twelve as the site's own server sends them. Without its list an answer counts as a miss.
    pool_list: 'ok',
    tx_count: 12,
    bytes_total: 21_300,
    recent_txs: Array.from({ length: 12 }, (_, i) => ({
      txid: HEX((i % 10).toString(16)),
      blob_size: 1_500 + i * 50,
      fee: 30_000_000 + i,
      fee_rate: 20_000 + i * 100,
      receive_time: 1_796_990_300 - i * 10,
      ring_size: 16,
      input_count: 2,
      output_count: 2,
    })),
  },
  fees: { fees: [20_000, 80_000, 320_000, 4_000_000] },
  nodes: {
    v: 1,
    at: FIXED_TIME_ISO,
    source: 'monero.fail',
    sampledAt: FIXED_TIME_ISO,
    status: 'live',
    quality: 'full',
    reason: null,
    partial: false,
    counts: { seen: 420, reachable: 380, excluded: 40, unknownHeight: 2 },
    split: { clear: 280, tor: 80, i2p: 20, total: 380 },
    availability: [
      { from: 0.8, to: 0.9, count: 40 },
      { from: 0.9, to: 1.0, count: 340 },
    ],
    height: {
      mode: 3_700_124,
      clusters: [{ height: 3_700_124, count: 378, lag: 0 }],
      lagging: { count: 0, clusters: [] },
    },
  },
  ledger: {
    rev: 1,
    source: 'ledger',
    repo: 'aqua-019/satoshis-vision-v1',
    fetchedAt: FIXED_TIME_ISO,
    polledAt: FIXED_TIME_ISO,
    store: 'live',
    bodyCap: 2000,
    pulls: [],
    commits: [],
  },
  markets: {
    v: 1,
    days: 30,
    fetchedAt: FIXED_TIME_ISO,
    partial: false,
    meta: { status: 'live', ath: 542.33, athDate: '2018-01-09T00:00:00Z', atl: 0.216, atlDate: '2015-01-14T00:00:00Z' },
    rankings: {
      peers: { status: 'live', at: FIXED_TIME_MS, source: 'coingecko', members: [] },
      majors: { status: 'live', at: FIXED_TIME_MS, source: 'coingecko', members: [] },
    },
    series: { peers: [], majors: [] },
  },
  status: { ...STATUS_FIXTURE, at: FIXED_TIME_ISO },
};

async function installApiMocks(target) {
  await target.route('**/api/**', (route) => {
    const u = new URL(route.request().url());
    const p = u.pathname;
    const json = (obj) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(obj) });
    if (p.startsWith('/api/status')) return json(API_FIXTURES.status);
    if (p.startsWith('/api/nodes')) return json(API_FIXTURES.nodes);
    if (p.startsWith('/api/releases')) return json(API_FIXTURES.ledger);
    if (p.startsWith('/api/markets')) return json(API_FIXTURES.markets);
    if (p.startsWith('/api/feeds')) {
      const src = u.searchParams.get('src');
      if (src === 'ghrepo') {
        return json({ stars: 9500, pushed: '2026-12-01T00:00:00Z', issues: 400, issueAt: '2026-12-05T00:00:00Z' });
      }
      return json({ items: [] });
    }
    if (p.startsWith('/api/coingecko')) {
      const cgPath = u.searchParams.get('path') || '';
      if (cgPath.includes('simple/price')) {
        return json({ monero: { usd: 164.2, usd_24h_change: 1.4 }, bitcoin: { usd: 61000, usd_24h_change: -0.3 } });
      }
      if (cgPath.includes('tickers')) return json({ tickers: [] });
      if (cgPath.includes('ohlc')) return json([]);
      return json({ prices: [], total_volumes: [] });
    }
    if (p.startsWith('/api/xmr/')) {
      const seg = u.searchParams.get('_p') || p.replace(/^\/api\/xmr\//, '');
      if (seg.includes('tip')) return json(API_FIXTURES.tip);
      if (seg.includes('network')) return json(API_FIXTURES.network);
      if (seg.includes('blocks')) return json(API_FIXTURES.blocks);
      if (seg.includes('mempool')) return json(API_FIXTURES.mempool);
      if (seg.includes('fees')) return json(API_FIXTURES.fees);
      if (seg.includes('tx')) return json({ tx: { tx_hash: HEX('a'), in_pool: true, fee: 3400, size: 1500, first_seen: 1_796_990_300 } });
      return json({});
    }
    return json({});
  });
}

function attachErrorCollector(page) {
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (HYDRATION_ERR_RE.test(txt)) consoleErrors.push(txt);
    }
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  return { consoleErrors, pageErrors };
}

async function waitBootSettled(page, route) {
  await page.waitForFunction(
    () => Boolean(window.__XMR_BOOT__) && document.documentElement.dataset.boot === 'ok',
    { timeout: 15_000 },
  );
  await page.waitForFunction(
    () => !document.querySelector('main#main .route-loading') && Boolean(document.querySelector('#page-title')),
    { timeout: 15_000 },
  );
  if (route === RT.HOME) {
    await page.waitForSelector('[data-coldboot-decided]', { state: 'attached', timeout: 15_000 });
  }
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.waitForTimeout(80);
}

/* ── #root DOM serializer for §3 (tags, sorted attributes, text; skips comments).
 *    React 18 useId() tokens structurally differ between hydrateRoot (:R…:)
 *    and createRoot (:r…:). We apply a 2-pass document-order ORDINAL REMAP
 *    (not a wildcard):
 *      Pass 1: walk every `id` attribute in document order; assign each distinct
 *              useId token → id0, id1, id2… in definition order.
 *      Pass 2: rewrite every attribute (id, for, name, aria-*, href, url(#…),
 *              etc.) via that map; any referenced useId not defined on any `id`
 *              maps to unref0, unref1… so dangling or cross-wired references
 *              still fail §3. ────────────────────────────────────────────── */
async function serializeRoot(page) {
  return page.evaluate(() => {
    const root = document.getElementById('root');
    if (!root) return null;

    const USE_ID_RE =
      /:[Rr][0-9a-zA-Z]+:|\b(?:spark|bar|brg-scope|term-fee|term-hash|ml|area-grad|th-ah)-[Rr][0-9a-zA-Z]+\b/g;

    // Pass 1: assign ordinal ids (id0, id1, …) in document definition order
    const defMap = new Map();
    const unrefMap = new Map();
    const collectIds = (node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const idAttr = node.getAttribute('id');
      if (idAttr) {
        const matches = idAttr.match(USE_ID_RE);
        if (matches) {
          for (const tok of matches) {
            if (!defMap.has(tok)) defMap.set(tok, `id${defMap.size}`);
          }
        }
      }
      for (const ch of node.childNodes) collectIds(ch);
    };
    collectIds(root);

    const remapUseId = (val) =>
      val.replace(USE_ID_RE, (tok) => {
        if (defMap.has(tok)) return defMap.get(tok);
        if (!unrefMap.has(tok)) unrefMap.set(tok, `unref${unrefMap.size}`);
        return unrefMap.get(tok);
      });

    // Canonicalize an inline `style` via CSSOM (`el.style.cssText`) with
    // top-level `;`-separated declarations sorted:
    //  - renderToString emits unspaced CSS ("position:relative") that hydrateRoot
    //    preserves verbatim, while createRoot writes via CSSOM ("position: relative;").
    //  - Mixing shorthand + longhand (e.g. `border: 0` + `borderBottom: ...`) puts
    //    the longhand at the end of cssText when parsed from HTML vs in-place when
    //    set via CSSOM. Sorting declarations makes semantically identical inline
    //    styles compare equal while any property/value difference still fails.
    const canonStyle = (el, fallback) => {
      const css = el.style && typeof el.style.cssText === 'string' ? el.style.cssText : fallback;
      const decls = [];
      let cur = '';
      let depth = 0;
      let quote = '';
      for (let i = 0; i < css.length; i++) {
        const ch = css[i];
        if (quote) {
          cur += ch;
          if (ch === quote && css[i - 1] !== '\\') quote = '';
        } else if (ch === '"' || ch === "'") {
          quote = ch;
          cur += ch;
        } else if (ch === '(') {
          depth++;
          cur += ch;
        } else if (ch === ')') {
          if (depth > 0) depth--;
          cur += ch;
        } else if (ch === ';' && depth === 0) {
          const t = cur.trim();
          if (t) decls.push(t);
          cur = '';
        } else {
          cur += ch;
        }
      }
      const tail = cur.trim();
      if (tail) decls.push(tail);
      return decls.sort().join('; ');
    };

    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.nodeValue ?? '';
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return null;
      const el = node;
      const tag = el.tagName.toLowerCase();
      const attrs = Array.from(el.attributes)
        // Ignored attributes (documented in handoff §7):
        //  - data-prerender: SSR hydration marker on #root (absent on forced createRoot).
        //  - data-stream-renders: useRef render-count diagnostic on StreamPanel (for
        //    verify-stream.mjs); naturally differs by 1 render pass between hydrate + mount.
        .filter((a) => a.name !== 'data-prerender' && a.name !== 'data-stream-renders')
        .map((a) => {
          const val = a.name === 'style' ? canonStyle(el, a.value) : a.value;
          return [a.name, remapUseId(val)];
        })
        .sort((a, b) => a[0].localeCompare(b[0]));
      const children = [];
      // What stands in a <noscript> is text to a parser that runs scripts, and React's client makes none of it.
      for (const ch of tag === 'noscript' ? [] : el.childNodes) {
        const s = walk(ch);
        if (s === null || s === '') continue;
        if (typeof s === 'string' && typeof children[children.length - 1] === 'string') {
          children[children.length - 1] += s;
        } else {
          children.push(s);
        }
      }
      return { t: tag, a: attrs, c: children };
    };

    return JSON.stringify(walk(root));
  });
}

function firstDiff(aStr, bStr) {
  if (aStr === bStr) return '';
  let i = 0;
  const n = Math.min(aStr.length, bStr.length);
  while (i < n && aStr[i] === bStr[i]) i++;
  const lo = Math.max(0, i - 60);
  return `diff at char ${i}:\n  hydrate: ${aStr.slice(lo, i + 120)}\n  render : ${bStr.slice(lo, i + 120)}`;
}

/* Warm-state init script — exact keys/values documented in handoff §7 */
function warmInitScript(nowMs) {
  try {
    localStorage.setItem('xmri.theme', 'indigo');
    localStorage.setItem('xmri.ambient', 'calm');
    localStorage.setItem(
      'xmri.feed.gh.v2.monero-project/monero',
      JSON.stringify({ at: nowMs, data: { stars: 9500, pushed: '2026-12-01T00:00:00Z', issues: 400, issueAt: '2026-12-05T00:00:00Z' } }),
    );
    localStorage.setItem(
      'xmri.feed.mrl.issues.6',
      JSON.stringify({ at: nowMs, data: [{ n: 101, t: 'FCMP++ review', u: 'mrl', url: 'https://github.com/monero-project/research-lab/issues/101', c: 5 }] }),
    );
    localStorage.setItem(
      'xmri.feed.getmonero.blog.5',
      JSON.stringify({ at: nowMs, data: [{ title: 'Release', url: 'https://www.getmonero.org/', date: '2026-12-01' }] }),
    );
    localStorage.setItem(
      'xmri.feed.ledger.v1',
      JSON.stringify({
        at: nowMs,
        data: {
          rev: 1,
          source: 'ledger',
          repo: 'aqua-019/satoshis-vision-v1',
          fetchedAt: '2026-12-10T00:00:00Z',
          polledAt: '2026-12-10T00:00:00Z',
          store: 'live',
          bodyCap: 2000,
          pulls: [],
          commits: [],
        },
      }),
    );
    localStorage.setItem(
      'mh:v1:tickers|monero|usd|0',
      JSON.stringify({ at: nowMs, data: [{ venue: 'Kraken', id: 'kraken', pair: 'XMR/USD', volUsd: 5000000, spreadPct: 0.05, trust: 'green', anomalous: false }] }),
    );
    localStorage.setItem(
      'mh:v1:meta|monero|usd|0',
      JSON.stringify({ at: nowMs, data: { ath: 542.33, athDate: '2018-01-09T00:00:00Z', atl: 0.216, atlDate: '2015-01-14T00:00:00Z' } }),
    );
    sessionStorage.setItem('xmrirish.coldboot', '1');
  } catch {
    /* ignore */
  }
  const log = [];
  window.__XMR_THEME_LOG__ = log;
  window.__XMR_THEME_RAF__ = null;
  const record = (v) => {
    if (v !== null && v !== undefined) log.push(v);
  };
  let attached = false;
  const attach = () => {
    if (attached || !document.documentElement) return;
    attached = true;
    const html = document.documentElement;
    new MutationObserver((recs) => {
      // Positional exclusion only (never by value): scripts/prerender.mjs emits
      // `<html lang="en" data-theme="classic">` in static HTML before <head>'s
      // pre-paint script stamps "indigo". Skipping recs[0].oldValue ignores only
      // that pre-script static attribute; for i >= 1, recs[i].oldValue is the
      // value written by recs[i - 1], and html.getAttribute('data-theme') is
      // the value written by recs[recs.length - 1] — capturing every JS write
      // (including any later "classic" or same-tick transient flicker).
      for (let i = 1; i < recs.length; i++) record(recs[i].oldValue);
      record(html.getAttribute('data-theme'));
    }).observe(html, { attributes: true, attributeFilter: ['data-theme'], attributeOldValue: true });
  };
  attach();
  if (!attached) {
    new MutationObserver(() => attach()).observe(document, { childList: true });
  }
  requestAnimationFrame(() => {
    window.__XMR_THEME_RAF__ = document.documentElement?.getAttribute('data-theme') ?? null;
  });
}

const { browser } = await launchChromium();

try {
  /* ═══════════════════════════════════════════════════════════════════════
   * §1 · Boot mode & zero recoverable errors — 28 × {1440, 390} × {cold, warm} = 112 loads
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group('── 1 · boot mode & zero recoverable errors (28 × 2 widths × cold/warm = 112 loads) ──');
  {
    const widths = [
      { label: '1440', viewport: { width: 1440, height: 900 } },
      { label: '390', viewport: { width: 390, height: 844 } },
    ];
    const modes = ['cold', 'warm'];
    let totalLoads = 0;
    let warmThemeChecked = 0;
    const failures = [];
    const themeFailures = [];

    for (const w of widths) {
      for (const m of modes) {
        const ctx = await browser.newContext({
          viewport: w.viewport,
          reducedMotion: m === 'warm' ? 'reduce' : 'no-preference',
        });
        await installApiMocks(ctx);
        if (m === 'warm') {
          await ctx.addInitScript(warmInitScript, Date.now());
        } else {
          await ctx.addInitScript(() => {
            try { localStorage.clear(); sessionStorage.clear(); } catch { /* ignore */ }
          });
        }
        const page = await ctx.newPage();
        const errs = attachErrorCollector(page);

        for (const route of PRERENDER_ROUTES) {
          errs.consoleErrors.length = 0;
          errs.pageErrors.length = 0;
          await page.goto(BASE + route, { waitUntil: 'load' });
          await waitBootSettled(page, route);
          const snap = await page.evaluate(() => ({
            boot: window.__XMR_BOOT__,
            themeLog: Array.isArray(window.__XMR_THEME_LOG__) ? [...window.__XMR_THEME_LOG__] : [],
            firstRafTheme: window.__XMR_THEME_RAF__,
            currentTheme: document.documentElement.getAttribute('data-theme'),
          }));
          const boot = snap.boot;
          totalLoads++;
          const bad = [];
          if (!boot || boot.mode !== 'hydrate') bad.push(`mode=${boot?.mode}`);
          if (!boot || boot.recoverable.length !== 0) bad.push(`recoverable=${boot?.recoverable?.length}: ${JSON.stringify(boot?.recoverable?.slice(0, 2))}`);
          if (errs.consoleErrors.length) bad.push(`console=${errs.consoleErrors[0].slice(0, 140)}`);
          if (errs.pageErrors.length) bad.push(`pageerror=${errs.pageErrors[0].slice(0, 140)}`);
          if (bad.length) failures.push(`${route} [${w.label}/${m}]: ${bad.join('; ')}`);
          if (m === 'warm') {
            warmThemeChecked++;
            const seen = snap.themeLog;
            const okTheme =
              seen.length >= 1 &&
              seen.every((v) => v === 'indigo') &&
              snap.firstRafTheme === 'indigo' &&
              snap.currentTheme === 'indigo';
            if (!okTheme) {
              themeFailures.push(
                `${route} [${w.label}/warm]: current=${snap.currentTheme} raf=${snap.firstRafTheme} log=${JSON.stringify(seen)}`,
              );
            }
          }
        }
        await ctx.close();
      }
    }

    R.ok(
      totalLoads === 112 && failures.length === 0,
      `all ${totalLoads} loads (28 × 2 widths × cold/warm) booted mode="hydrate" with 0 recoverable/console/page errors`,
      failures.length ? failures.slice(0, 10).join('\n  ') : '',
    );

    R.ok(
      warmThemeChecked === 56 && themeFailures.length === 0,
      `warm-pass <html data-theme> MutationObserver + first-rAF recorded only stored "indigo" (never "classic") across all ${warmThemeChecked}/56 warm loads`,
      themeFailures.length ? themeFailures.slice(0, 10).join('\n  ') : '',
    );

    // §1b · A first visit of `/`, motion allowed: the boot runs on a page that was hydrated, and does
    //       not break that. (In §1 its cold loads open `/` too, and do not look whether it ran.)
    {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'no-preference',
      });
      await installApiMocks(ctx);
      const page = await ctx.newPage();
      const errs = attachErrorCollector(page);
      await page.goto(BASE + RT.HOME, { waitUntil: 'load' });
      const ran = await page
        .waitForFunction(() => window.__XMR_STAGE__?.phase === 'boot' && window.__XMR_STAGE__.frames > 2, null, { timeout: 20_000 })
        .then(() => true, () => false);
      const snap = await page.evaluate(() => ({
        strips: document.querySelectorAll('[data-coldboot]').length,
        boot: window.__XMR_BOOT__,
      }));
      await ctx.close();
      const ok =
        ran &&
        snap.strips === 1 &&
        snap.boot?.mode === 'hydrate' &&
        snap.boot?.recoverable?.length === 0 &&
        errs.consoleErrors.length === 0 &&
        errs.pageErrors.length === 0;
      R.ok(
        ok,
        `cold / at 1440, motion allowed: its boot runs under mode="${snap.boot?.mode}" with 0 recoverable errors`,
        ok ? '' : JSON.stringify({ ran, snap, consoleErrors: errs.consoleErrors, pageErrors: errs.pageErrors }),
      );
    }

    // §1c · A colour chosen in the map after hydration, and again after a reload,
    //       + `?tier=mid` override check (proves VisualContext's mount effect +
    //       setTheme work cleanly with the redundant [theme]/[tier] effects removed).
    {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'no-preference',
      });
      await installApiMocks(ctx);
      const page = await ctx.newPage();
      const errs = attachErrorCollector(page);
      await page.goto(BASE + RT.ABOUT_TERMS, { waitUntil: 'load' });
      await waitBootSettled(page, RT.ABOUT_TERMS);
      await page.evaluate(() => {
        localStorage.setItem('xmri.theme', 'indigo');
      });
      await page.reload({ waitUntil: 'load' });
      await waitBootSettled(page, RT.ABOUT_TERMS);
      const before = await page.evaluate(() => ({
        mode: window.__XMR_BOOT__?.mode,
        rec: window.__XMR_BOOT__?.recoverable?.length ?? -1,
        theme: document.documentElement.getAttribute('data-theme'),
      }));
      await (await openMap(page)).getByText('Phosphor', { exact: true }).click();
      // the site crossfades to it, so the root names it a frame later
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'phosphor', null, { timeout: 5000 }).catch(() => {});
      const afterToggle = await page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        lsTheme: localStorage.getItem('xmri.theme'),
      }));
      await page.reload({ waitUntil: 'load' });
      await waitBootSettled(page, RT.ABOUT_TERMS);
      const checked = await (await openMap(page)).getByRole('radio', { name: 'Phosphor' }).isChecked();
      const afterReload = await page.evaluate(() => ({
        mode: window.__XMR_BOOT__?.mode,
        rec: window.__XMR_BOOT__?.recoverable?.length ?? -1,
        theme: document.documentElement.getAttribute('data-theme'),
      }));
      await ctx.close();

      // Also verify ?tier=mid override stamps <html data-tier="mid"> cleanly
      const ctxTier = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await installApiMocks(ctxTier);
      const pageTier = await ctxTier.newPage();
      await pageTier.goto(`${BASE}${RT.ABOUT_TERMS}?tier=mid`, { waitUntil: 'load' });
      await waitBootSettled(pageTier, RT.ABOUT_TERMS);
      const tierRes = await pageTier.evaluate(() => ({
        mode: window.__XMR_BOOT__?.mode,
        tier: document.documentElement.getAttribute('data-tier'),
      }));
      await ctxTier.close();

      const okUi =
        before.mode === 'hydrate' &&
        before.rec === 0 &&
        before.theme === 'indigo' &&
        afterToggle.theme === 'phosphor' &&
        afterToggle.lsTheme === 'phosphor' &&
        afterReload.mode === 'hydrate' &&
        afterReload.rec === 0 &&
        afterReload.theme === 'phosphor' &&
        checked &&
        tierRes.mode === 'render' &&
        tierRes.tier === 'mid' &&
        errs.consoleErrors.length === 0 &&
        errs.pageErrors.length === 0;
      R.ok(
        okUi,
        `a colour chosen in the map after hydration (indigo→phosphor) stands after a reload, there too, and ?tier=mid stamps data-tier="mid"`,
        okUi ? '' : JSON.stringify({ before, afterToggle, checked, afterReload, tierRes, errs }),
      );
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §2 · Node reuse — pre-boot tagged heading stays the exact same DOM node
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group('── 2 · node reuse (all 28 routes at 1440) ──');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await installApiMocks(ctx);
    await ctx.addInitScript(() => {
      window.__XMR_H1_TAGGED__ = false;
      window.__XMR_H1_BEFORE_BOOT__ = false;
      const tag = () => {
        if (window.__XMR_H1_TAGGED__) return;
        const h = document.querySelector('main#main h1, main#main h2');
        if (h) {
          h.__xmrHydrateTag = 'prerendered';
          window.__XMR_H1_TAGGED__ = true;
          window.__XMR_H1_BEFORE_BOOT__ = !window.__XMR_BOOT__;
        }
      };
      const mo = new MutationObserver(tag);
      mo.observe(document, { childList: true, subtree: true });
      document.addEventListener('readystatechange', tag);
      document.addEventListener('DOMContentLoaded', tag);
    });
    const page = await ctx.newPage();
    const failures = [];
    for (const route of PRERENDER_ROUTES) {
      await page.goto(BASE + route, { waitUntil: 'load' });
      await waitBootSettled(page, route);
      const res = await page.evaluate(() => {
        const h = document.querySelector('main#main h1, main#main h2');
        return {
          mode: window.__XMR_BOOT__?.mode,
          tagged: window.__XMR_H1_TAGGED__,
          beforeBoot: window.__XMR_H1_BEFORE_BOOT__,
          survived: h?.__xmrHydrateTag === 'prerendered',
        };
      });
      if (res.mode !== 'hydrate' || !res.tagged || !res.beforeBoot || !res.survived) {
        failures.push(`${route}: ${JSON.stringify(res)}`);
      }
    }
    await ctx.close();
    R.ok(
      failures.length === 0,
      `heading DOM node tagged before module boot survived hydration on all ${PRERENDER_ROUTES.length}/28 routes`,
      failures.length ? failures.slice(0, 10).join('\n  ') : '',
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §3 · DOM equality — hydrated #root === forced createRoot #root (all 28 routes)
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group('── 3 · DOM equality: hydrateRoot vs forced createRoot (28 routes at 1440) ──');

  async function measureDomPair(route, { tamperAttr = false, swapAriaRef = false } = {}) {
    const loadOne = async (forceRender) => {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
      });
      await coldBootOff(ctx);
      await installApiMocks(ctx);
      // Pin polling intervals to 10 min so both hydrate and render complete
      // exactly ONE initial tick (never 0 vs 1 or 1 vs 2 on /live/network).
      await ctx.addInitScript(() => {
        window.__XMR_TIER_MS__ = { fast: 600_000, chain: 600_000, market: 600_000 };
      });
      if (tamperAttr && !forceRender) {
        await ctx.addInitScript(() => {
          const tamper = () => {
            const h = document.querySelector('#page-title');
            if (h && !h.hasAttribute('data-tampered')) h.setAttribute('data-tampered', '1');
          };
          new MutationObserver(tamper).observe(document, { childList: true, subtree: true });
          document.addEventListener('readystatechange', tamper);
        });
      }
      if (swapAriaRef && !forceRender) {
        await ctx.addInitScript(() => {
          window.__XMR_SWAPPED_REF__ = false;
          const swap = () => {
            if (window.__XMR_SWAPPED_REF__) return;
            const els = Array.from(document.querySelectorAll('[aria-labelledby]')).filter((el) =>
              /^:[Rr][0-9a-zA-Z]+:$/.test(el.getAttribute('aria-labelledby') || ''),
            );
            if (els.length >= 2) {
              const a = els[0].getAttribute('aria-labelledby');
              const b = els[1].getAttribute('aria-labelledby');
              if (a && b && a !== b) {
                els[0].setAttribute('aria-labelledby', b);
                window.__XMR_SWAPPED_REF__ = true;
              }
            }
          };
          new MutationObserver(swap).observe(document, { childList: true, subtree: true });
          document.addEventListener('readystatechange', swap);
        });
      }
      const page = await ctx.newPage();
      await page.clock.setFixedTime(new Date(FIXED_TIME_ISO));
      if (forceRender) {
        await page.route((u) => u.origin === BASE && u.pathname + u.search === route, async (r) => {
          const resp = await r.fetch();
          let body = await resp.text();
          body = body.replace(
            /<div id="root" data-prerender="[^"]*">[\s\S]*?<\/div>(\s*<!-- D0723)/,
            '<div id="root"></div>$1',
          );
          await r.fulfill({ response: resp, body });
        });
      }
      const gotMempool = page.waitForResponse((r) => r.url().includes('/api/xmr/mempool'), { timeout: 5_000 }).catch(() => null);
      const gotNetwork = page.waitForResponse((r) => r.url().includes('/api/xmr/network'), { timeout: 5_000 }).catch(() => null);
      await page.goto(BASE + route, { waitUntil: 'load' });
      await Promise.all([gotMempool, gotNetwork]);
      await waitBootSettled(page, route);
      // A page that brings no words has them from the Tree's record. They are whole once its stage says how it stands.
      if (route === RT.FUTURE_TREE) await page.waitForSelector('.t-stage[data-app]', { timeout: 10_000 }).catch(() => {});
      await page.waitForLoadState('networkidle', { timeout: 2_500 }).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('.sk-veil'), { timeout: 3_000 }).catch(() => {});
      // Until the reader is near, React leaves the river's names on Home as the file has them. So the page is compared once they are React's.
      if (route === RT.HOME) {
        await page.locator('.h-river').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => Object.keys(document.querySelector('.h-river li') ?? {}).some((k) => k.startsWith('__reactFiber')), null, { timeout: 10_000 }).catch(() => {});
      }
      if (route === RT.LIVE_NETWORK && !folderAt(route)) {
        try {
          await page.waitForFunction(
            () => /Mempool size · session · 1 sample/.test(document.getElementById('root')?.textContent || ''),
            { timeout: 5_000 },
          );
        } catch (err) {
          const msg = `timeout waiting for /Mempool size · session · 1 sample/ (${forceRender ? 'render' : 'hydrate'}): ${err.message}`;
          await ctx.close();
          return { mode: null, recoverable: -1, swappedRef: false, error: msg, tree: null };
        }
      }
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const meta = await page.evaluate(() => ({
        mode: window.__XMR_BOOT__?.mode,
        recoverable: window.__XMR_BOOT__?.recoverable?.length ?? -1,
        swappedRef: Boolean(window.__XMR_SWAPPED_REF__),
      }));
      const tree = await serializeRoot(page);
      await ctx.close();
      return { ...meta, error: null, tree };
    };

    const hydrated = await loadOne(false);
    const rendered = await loadOne(true);
    return {
      hydrated,
      rendered,
      equal: !hydrated.error && !rendered.error && hydrated.tree !== null && hydrated.tree === rendered.tree,
    };
  }

  {
    const mismatches = [];
    for (const route of PRERENDER_ROUTES) {
      const pair = await measureDomPair(route);
      if (pair.hydrated.mode !== 'hydrate' || pair.rendered.mode !== 'render' || !pair.equal) {
        const errNote = pair.hydrated.error || pair.rendered.error;
        mismatches.push(
          `${route} (hyd=${pair.hydrated.mode}, ren=${pair.rendered.mode}): ${errNote || firstDiff(pair.hydrated.tree || '', pair.rendered.tree || '')}`,
        );
      }
    }
    R.ok(
      mismatches.length === 0,
      `serialized #root subtree after hydration equals forced createRoot on all ${PRERENDER_ROUTES.length}/28 routes`,
      mismatches.length ? mismatches.slice(0, 5).join('\n') : '',
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §4 · #421 race — 3s lazy chunk delay + immediate feed on 3 lazy routes
   * ═══════════════════════════════════════════════════════════════════════ */
  /* ═══════════════════════════════════════════════════════════════════════════
   * §3b · Each address with a ?p= of its own, on a direct visit. The heading is that of the page from the first
   * paint on. The browser takes the file over: the heading stays the same node, nothing is reported, and what stands
   * then is what React draws from nothing. The five protocols are drawn, over their own file.
   * ═══════════════════════════════════════════════════════════════════════════ */
  R.group(`── 3b · the ${ASKED.length} addresses with a ?p= (1440 and 390) ──`);
  {
    const drawn = (at) => at.startsWith(`${RT.FUTURE_PROTOCOL}?`), failures = [], unequal = [], unstyled = [];
    for (const width of [1440, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await installApiMocks(ctx);
      await ctx.addInitScript(() => {
        const seen = (window.__SEEN__ = []);
        new MutationObserver(() => {
          const h = document.getElementById('page-title');
          if (h && h !== seen.at(-1)?.h) seen.push({ h, words: h.textContent });
        }).observe(document, { childList: true, subtree: true });
      });
      await Promise.all([0, 1, 2].map(async (n) => {
        const page = await ctx.newPage(), errs = attachErrorCollector(page);
        for (const at of ASKED.filter((_, i) => i % 3 === n)) {
          errs.consoleErrors.length = errs.pageErrors.length = 0;
          await page.goto(BASE + at, { waitUntil: 'load' });
          await waitBootSettled(page, at);
          await page.waitForFunction(() => !document.querySelector('main .coming'), null, { timeout: 10_000 }).catch(() => {});
          const late = await page.evaluate(async () => {
            const file = await (await fetch(location.href)).text(), sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href'));
            return sheets.length > 2 ? sheets.filter((href) => !file.includes(`"${href}"`)) : ['none of its own'];
          });
          if (late.length) unstyled.push(`${at} [${width}]: ${late.join(' ')}`);
          const got = await page.evaluate(() => ({ mode: window.__XMR_BOOT__.mode, recoverable: window.__XMR_BOOT__.recoverable.length, nodes: window.__SEEN__.length, words: [...new Set(window.__SEEN__.map((s) => s.words))] }));
          const errors = [...errs.consoleErrors, ...errs.pageErrors];
          if (got.mode !== (drawn(at) ? 'render' : 'hydrate') || got.recoverable || errors.length || got.words.length !== 1 || got.nodes !== (drawn(at) ? 2 : 1)) failures.push(`${at} [${width}]: ${JSON.stringify(got)} ${errors[0]?.slice(0, 140) ?? ''}`);
        }
      }));
      await ctx.close();
    }
    const five = ASKED.filter(drawn).length;
    R.ok(ASKED.length === 26 && PAGES.length === PRERENDER_ROUTES.length + ASKED.length && !failures.length,
      `each has one heading from the first paint on and reports nothing: ${ASKED.length - five} are taken over with the node of their file, and the ${five} protocols are drawn over theirs`, failures.slice(0, 6).join('\n  '));
    R.ok(unstyled.length === 0, 'and every stylesheet that it has once it is alive is linked in its file', unstyled.slice(0, 6).join('\n  '));
    const rest = ASKED.filter((at) => !drawn(at));
    await Promise.all([0, 1, 2, 3].map(async (n) => {
      for (const at of rest.filter((_, i) => i % 4 === n)) {
        const pair = await measureDomPair(at);
        if (pair.hydrated.mode !== 'hydrate' || pair.rendered.mode !== 'render' || !pair.equal) unequal.push(`${at} (${pair.hydrated.mode}, ${pair.rendered.mode}): ${pair.hydrated.error || pair.rendered.error || firstDiff(pair.hydrated.tree || '', pair.rendered.tree || '')}`);
      }
    }));
    R.ok(rest.length > 20 && !unequal.length, `and each of the ${rest.length} is then what React draws from nothing, to the attribute`, unequal.slice(0, 4).join('\n'));
  }

  R.group('── 4 · #421 race: 3s lazy chunk delay + immediate feed ──');
  {
    const targets = [
      {
        route: RT.LIVE_MEMPOOL,
        moduleId: 'src/moneromempool/mm.tsx',
        // After the late chunk lands, input reaches React, changes state and writes
        // the address: a height typed into the find box is asked for, `open` stands
        // beside what was found, and that writes `?block=`. NOT a slab of the ribbon:
        // this harness answers with blocks that the page cannot read, so there is
        // none to press. Before hydration a native submit of the unnamed input would
        // navigate to a bare `?`, never to `?block=`, and `open` is in no static
        // page, so the wait below cannot pass on a page React has not taken over.
        checkInteractive: async (page) => {
          await page.route('**/api/xmr/block/3000000', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ height: 3_000_000, hash: HEX('3'), tx_count: 1, block_weight: 9_000, timestamp: 1_796_000_000, reward: 600_000_000_000, difficulty: 412_000_000_000, miner_tx_hash: HEX('4'), tx_hashes: [HEX('5')] }) }));
          await page.locator('main form.mm-find input').fill('3000000');
          await page.locator('main form.mm-find button[type="submit"]').click();
          await page.locator('main [data-mm-find-open]').click({ timeout: 5_000 });
          // `null` is the page-function argument; without it the options object
          // is taken AS the argument and the 5s bound is silently the default.
          await page.waitForFunction(() => new URLSearchParams(location.search).get('block') === '3000000', null, { timeout: 5_000 });
          return true;
        },
      },
      {
        route: RT.FUTURE,
        moduleId: 'src/pages/FuturePage.tsx',
        checkVisibleHeading: true,
        checkInteractive: async (page) => {
          // The model's button says `Pause` in the static page. `Play` stands there
          // only once React has taken the click.
          await page.locator('.u-ctl > button').click();
          await page.waitForFunction(() => document.querySelector('.u-ctl > button')?.textContent === 'Play', null, { timeout: 5_000 });
          return true;
        },
      },
      {
        route: RT.LEARN_SIM,
        moduleId: 'src/pages/SimulatePage.tsx',
        checkInteractive: async (page) => {
          const btn = page.locator('button').filter({ hasText: /Dandelion\+\+/i }).first();
          await btn.click();
          await page.waitForFunction(
            () => (document.querySelector('#page-title')?.textContent || '').includes('Dandelion'),
            { timeout: 5_000 },
          );
          return true;
        },
      },
    ].filter((t) => t.route !== RT.LEARN_SIM || oldPage(t.route, 'with its script three seconds late the static page stays, and then a chapter can be picked', R));

    for (const t of targets) {
      const chunkFile = chunkFileFor(t.moduleId);
      R.ok(Boolean(chunkFile), `${t.route}: resolved lazy chunk (${chunkFile})`);
      if (!chunkFile) continue;

      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      let apiHitsDuringDelay = 0;
      let chunkReleased = false;
      await ctx.route('**/api/**', (route) => {
        if (!chunkReleased) apiHitsDuringDelay++;
        const u = new URL(route.request().url());
        const p = u.pathname;
        const json = (obj) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(obj) });
        if (p.startsWith('/api/status')) return json(API_FIXTURES.status);
        if (p.startsWith('/api/nodes')) return json(API_FIXTURES.nodes);
        if (p.startsWith('/api/releases')) return json(API_FIXTURES.ledger);
        if (p.startsWith('/api/markets')) return json(API_FIXTURES.markets);
        if (p.startsWith('/api/feeds')) return json({ stars: 9500, pushed: '2026-12-01T00:00:00Z', issues: 400, issueAt: '2026-12-05T00:00:00Z', items: [] });
        if (p.startsWith('/api/coingecko')) return json({ monero: { usd: 164.2, usd_24h_change: 1.4 }, bitcoin: { usd: 61000, usd_24h_change: -0.3 } });
        if (p.startsWith('/api/xmr/')) {
          const seg = u.searchParams.get('_p') || p.replace(/^\/api\/xmr\//, '');
          if (seg.includes('tip')) return json(API_FIXTURES.tip);
          if (seg.includes('network')) return json(API_FIXTURES.network);
          if (seg.includes('blocks')) return json(API_FIXTURES.blocks);
          if (seg.includes('mempool')) return json(API_FIXTURES.mempool);
          if (seg.includes('fees')) return json(API_FIXTURES.fees);
        }
        return json({});
      });

      const delayMs = 3_000;
      let chunkIntercepted = false;
      await ctx.route(`**/${chunkFile}`, async (route) => {
        chunkIntercepted = true;
        await new Promise((r) => setTimeout(r, delayMs));
        chunkReleased = true;
        await route.continue();
      });

      const page = await ctx.newPage();
      const errs = attachErrorCollector(page);
      await page.goto(BASE + t.route, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => Boolean(window.__XMR_BOOT__), { timeout: 10_000 });

      let sawLoading = false;
      let headingLost = false;
      let headingHidden = false;
      let recoverableDuring = 0;

      // Sample across the 3s delay while the feed answers immediately
      for (const wait of [500, 900, 900]) {
        await page.waitForTimeout(wait);
        const snap = await page.evaluate((wantVis) => {
          const main = document.getElementById('main');
          const h = document.getElementById('page-title');
          const box = h ? h.getBoundingClientRect() : null;
          return {
            hasLoading: Boolean(main?.querySelector('.route-loading')) || (main?.textContent || '').includes('loading…'),
            hasHeading: Boolean(h && (h.textContent || '').trim().length > 0),
            headingVisible: !wantVis || Boolean(box && box.width > 0 && box.height > 0),
            recCount: window.__XMR_BOOT__?.recoverable?.length ?? -1,
          };
        }, Boolean(t.checkVisibleHeading));
        if (snap.hasLoading) sawLoading = true;
        if (!snap.hasHeading) headingLost = true;
        if (!snap.headingVisible) headingHidden = true;
        if (snap.recCount > recoverableDuring) recoverableDuring = snap.recCount;
      }

      // Wait for delayed chunk to land and settle
      await page.waitForFunction(() => true);
      await page.waitForTimeout(1500);
      await waitBootSettled(page, t.route);

      const interactive = await t.checkInteractive(page).catch((e) => `err: ${e.message}`);
      const boot = await page.evaluate(() => window.__XMR_BOOT__);
      await ctx.close();

      const ok =
        chunkIntercepted &&
        apiHitsDuringDelay > 0 &&
        boot?.mode === 'hydrate' &&
        boot?.recoverable?.length === 0 &&
        recoverableDuring === 0 &&
        !sawLoading &&
        !headingLost &&
        !headingHidden &&
        errs.consoleErrors.length === 0 &&
        interactive === true;

      R.ok(
        ok,
        `${t.route}: 3s delay (intercepted=${chunkIntercepted}, apiDuring=${apiHitsDuringDelay}) — 0 recoverable, no loading…, heading kept, interactive=${interactive}`,
        ok ? '' : JSON.stringify({ chunkIntercepted, apiHitsDuringDelay, boot, sawLoading, headingLost, headingHidden, consoleErrors: errs.consoleErrors, interactive }),
      );
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §4a · What the reader does in the static page before its script is there: they read on,
   * and they follow links within the page, which the browser does by itself. If the router
   * hears of such a link then, React takes the static page away and shows "loading…" until
   * the script comes. And when it comes, nothing may move.
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group("── 4a · reading on, and links within the page, before the page's script is there ──");
  {
    const early = async (width, route, modules, use, from) => {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await coldBootOff(ctx);
      await installApiMocks(ctx);
      await ctx.addInitScript(() => {
        window.__XMR_LOADING__ = 0;
        new MutationObserver(() => { if (document.querySelector('.route-loading')) window.__XMR_LOADING__++; }).observe(document, { childList: true, subtree: true });
      });
      const page = await ctx.newPage();
      const errs = attachErrorCollector(page);
      const arrived = (at) => page.waitForFunction((to) => window.__XMR_NAV_DEBUG__?.pathname === to, at, { polling: 50 });
      if (from) {
        await page.goto(BASE + from);
        await arrived(from);
        await page.evaluate((to) => document.querySelector(`a[href="${to}"]`).click(), route);
        await arrived(route);
      }
      const release = [];
      for (const id of modules) {
        const come = new Promise((r) => release.push(r));
        await ctx.route(`**/${chunkFileFor(id)}`, (r) => come.then(() => r.continue()));
      }
      await (from ? page.reload({ waitUntil: 'commit' }) : page.goto(BASE + route, { waitUntil: 'commit' }));
      // the frame around the page is React's, and nothing is left to do for it
      await page.waitForFunction(() => Object.keys(document.getElementById('main') ?? {}).some((k) => k.startsWith('__reactFiber$')), null, { polling: 50 });
      await page.evaluate(() => new Promise((r) => requestIdleCallback(r)));
      const at = () => page.evaluate(() => Math.round(Math.max(...[document.scrollingElement, document.querySelector('main.main'), document.querySelector('[data-mm-root]')].map((el) => el?.scrollTop ?? 0))));
      const rest = async () => { let was, same = 0; for (let i = 0; i < 80 && same < 5; i++) { const now = await at(); same = now === was ? same + 1 : 0; was = now; await page.waitForTimeout(40); } return was; };
      const scroll = async (y) => { await page.evaluate((to) => { const m = document.querySelector('main.main'); (getComputedStyle(m).overflowY === 'visible' ? document.scrollingElement : m).scrollTop = to; }, y); return rest(); };
      /** Where the reader was when they followed the link, and where it led. To focus a link that is out of view scrolls to it. */
      const follow = async (href) => { await page.locator(`main a[href="${href}"], .skip-link[href="${href}"]`).first().focus({ timeout: 5_000 }); const from = await rest(); await page.keyboard.press('Enter'); await page.waitForFunction((h) => location.hash === h, href); return { from, to: await rest() }; };
      const back = async () => { const from = page.url(); await page.evaluate(() => history.back()); await page.waitForFunction((u) => location.href !== u, from, { timeout: 5_000 }); return rest(); };
      /** The page stands, and the router has the address that the browser is at. */
      const told = () => page.waitForFunction(() => window.__XMR_NAV_DEBUG__?.pathname === location.pathname && window.__XMR_NAV_DEBUG__.key === (history.state?.key ?? 'default'), null, { polling: 50, timeout: 10_000 }).then(() => true, () => false);
      /** `hydrate,0,0` as long as the static page was never taken away. */
      const kept = async () => [await page.evaluate(() => [window.__XMR_BOOT__.mode, window.__XMR_BOOT__.recoverable.length, window.__XMR_LOADING__].join()), ...errs.consoleErrors, ...errs.pageErrors].join(' ').slice(0, 160);
      const got = await use({ page, release, rest, scroll, follow, back, told, kept }).catch((e) => ({ error: e.message.split('\n')[0] }));
      got.kept ??= await kept();
      await ctx.close();
      return got;
    };
    const near = (a, b) => Math.abs(a - b) <= 1;
    const UPDATES = 'src/pages/FuturePage.tsx';

    for (const width of [390, 1440]) {
      const got = await early(width, RT.FUTURE, [UPDATES], async ({ page, release, rest, scroll, back, told, kept }) => {
        const read = await scroll(700);
        release[0]();
        const got = { knows: await told(), read, stands: await rest(), kept: await kept() };
        await page.evaluate((to) => document.querySelector(`a[href="${to}"]`).click(), RT.FUTURE_PROTOCOL);
        await page.waitForFunction((to) => window.__XMR_NAV_DEBUG__.pathname === to, RT.FUTURE_PROTOCOL);
        return { ...got, other: await rest(), back: await back() };
      });
      R.ok(got.kept === 'hydrate,0,0' && got.knows && got.read === 700 && near(got.read, got.stands) && got.other === 0 && near(got.read, got.back),
        `${RT.FUTURE} at ${width} px: who has read on is left where they are when the script comes (${got.stands} of ${got.read}), and Back from another page leads there (${got.back})`,
        JSON.stringify(got));
    }

    const explorer = oldPage(RT.OPERATE_SUPERSTRESS, '#explorer is reached before the script is there and stays in its place when it comes, and Back leads to where the link was followed', R);
    for (const [route, module, href] of [[RT.FUTURE, UPDATES, '#changes'], ...(explorer ? [[RT.OPERATE_SUPERSTRESS, 'src/pages/SuperstressPage.tsx', '#explorer']] : []), [RT.LIVE_MEMPOOL, 'src/moneromempool/mm.tsx', '#main']])
      for (const width of [390, 1440]) {
        const got = await early(width, route, [module], async ({ page, release, rest, scroll, follow, back, told }) => {
          const top = () => page.evaluate((h) => Math.round(document.querySelector(h)?.getBoundingClientRect().top ?? NaN), href);
          if (href !== '#main') await scroll(300);
          const { from } = await follow(href), was = await top();
          release[0]();
          const knows = await told();
          await rest();
          return { knows, from, was, stands: await top(), back: await back() };
        });
        R.ok(got.kept === 'hydrate,0,0' && got.knows && got.was >= 0 && got.was < 200 && near(got.was, got.stands) && near(got.from, got.back),
          `${route} at ${width} px: ${href} is reached and stays in its place when the script comes (${got.was} and ${got.stands} px from the top), and Back leads to where the link was followed (${got.back} of ${got.from})`,
          JSON.stringify(got));
      }

    {
      const got = await early(1440, RT.FUTURE, [UPDATES], async ({ release, rest, scroll, follow, back, told }) => {
        await scroll(200);
        const { from: first } = await follow('#story'), returned = await back(), read = await scroll(returned + 300);
        release[0]();
        const knows = await told(), stands = await rest();
        await follow('#sources');
        return { first, returned, read, stands, knows: knows && (await told()), back: await back() };
      });
      R.ok(got.kept === 'hydrate,0,0' && got.knows && near(got.first, got.returned) && near(got.read, got.stands) && near(got.read, got.back),
        `a link and Back, and reading on from there, all before the script: Back returns at once (${got.returned} of ${got.first}), nothing moves when the script comes (${got.stands} of ${got.read}), and the router hears of the next link (Back ${got.back})`,
        JSON.stringify(got));
    }
    {
      const got = await early(1440, RT.FUTURE, [UPDATES], async ({ release, rest, scroll, follow, back, told }) => {
        await scroll(200);
        const { from: first, to: story } = await follow('#story');
        await scroll(story + 90);
        const { from: second } = await follow('#sources');
        await back();
        release[0]();
        return { knows: await told(), second, stands: await rest(), first, back: await back() };
      });
      R.ok(got.kept === 'hydrate,0,0' && got.knows && near(got.second, got.stands) && near(got.first, got.back),
        `two links and Back before the script: it stands where the second was followed (${got.stands} of ${got.second}), and Back leads to where the first was (${got.back} of ${got.first})`,
        JSON.stringify(got));
    }
    {
      // The page is loaded again, and the entry before is another page: that one is the router's to show, and it does so at once.
      const got = await early(1440, RT.FUTURE, [UPDATES], async ({ page, back }) => {
        const title = () => page.evaluate(() => document.getElementById('page-title')?.textContent);
        const was = await title(), due = await page.evaluate(async (at) => new DOMParser().parseFromString(await (await fetch(at)).text(), 'text/html').getElementById('page-title')?.textContent, RT.ABOUT_SOURCES);
        await back();
        const shows = await page.waitForFunction((old) => { const now = document.getElementById('page-title')?.textContent; return now && now !== old && now; }, was, { polling: 50, timeout: 5_000 }).then((h) => h.jsonValue(), () => 'still the page that was left');
        return { was, due, shows, at: await page.evaluate(() => location.pathname), kept: 'the other page' };
      }, RT.ABOUT_SOURCES);
      R.ok(got.was && got.due && got.was !== got.due && got.shows === got.due && got.at === RT.ABOUT_SOURCES,
        `${RT.FUTURE} loaded again, and Back to ${RT.ABOUT_SOURCES} before its script: that page stands ("${got.shows}")`,
        JSON.stringify(got));
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §4b · Preload timing on hydrate path (≤80 ms of __XMR_BOOT__.at)
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group(`── 4b · chunk preload timing on hydrate path (≤${SOON} ms of __XMR_BOOT__.at) ──`);

  async function measureChunkPreload(route, moduleIds, { disablePreload = false } = {}) {
    const chunkFiles = moduleIds.map((m) => ({ moduleId: m, file: chunkFileFor(m) }));
    const missing = chunkFiles.filter((c) => !c.file);
    if (missing.length) {
      return { route, error: `unresolved chunk(s): ${missing.map((m) => m.moduleId).join(', ')}`, entries: [] };
    }
    const ctx = await browser.newContext({ viewport: PHONE, reducedMotion: 'reduce' });
    await coldBootOff(ctx);
    await installApiMocks(ctx);
    if (disablePreload) {
      await ctx.addInitScript(() => {
        window.__XMR_NO_PRELOAD__ = true;
      });
    }
    const page = await ctx.newPage();
    await throttle(ctx, page);
    const errs = attachErrorCollector(page);
    await page.goto(BASE + route, { waitUntil: 'load', timeout: 60_000 });
    await waitBootSettled(page, route);
    const files = chunkFiles.map((c) => c.file);
    await page.waitForFunction(
      (expected) => {
        const res = performance.getEntriesByType('resource');
        return expected.every((f) => res.some((e) => e.name.endsWith('/' + f) || e.name.endsWith(f)));
      },
      files,
      { timeout: 25_000 },
    );
    const snap = await page.evaluate((expected) => {
      const boot = window.__XMR_BOOT__;
      const res = performance.getEntriesByType('resource');
      const entries = expected.map((f) => {
        const hit = res.find((e) => e.name.endsWith('/' + f) || e.name.endsWith(f));
        const startTime = hit ? hit.startTime : null;
        const delta = hit && boot && typeof boot.at === 'number' ? startTime - boot.at : null;
        return { file: f, startTime, delta };
      });
      return {
        mode: boot?.mode ?? null,
        at: boot?.at ?? null,
        recoverable: boot?.recoverable?.length ?? -1,
        entries,
      };
    }, files);
    await ctx.close();
    return {
      route,
      ...snap,
      consoleErrors: errs.consoleErrors,
      pageErrors: errs.pageErrors,
    };
  }

  {
    const preloadTargets = [
      { route: RT.LIVE_NETWORK, modules: ['src/pages/NetworkPage.tsx'] },
      { route: RT.LIVE_MEMPOOL, modules: ['src/moneromempool/mm.tsx'] },
      { route: `${RT.LIVE_MEMPOOL}/tx/${HEX('a')}`, modules: ['src/moneromempool/mm.tsx'] },
      { route: `${RT.MONERO}/thesis`, modules: ['src/pages/MoneroPage.tsx', 'src/pages/monero/ThesisTab.tsx'] },
      { route: RT.OPERATE_SUPERSTRESS, modules: ['src/pages/SuperstressPage.tsx', 'src/pages/operate/StressnetExplorerSection.tsx'] },
      { route: RT.LEARN_SIM, modules: ['src/pages/SimulatePage.tsx'] },
      { route: RT.FUTURE, modules: ['src/pages/FuturePage.tsx'] },
    ].map((t) => (folderAt(t.route) ? { ...t, modules: [`src/v7/${folderAt(t.route).id}/page.tsx`] } : t));
    for (const t of preloadTargets) {
      const res = await measureChunkPreload(t.route, t.modules);
      const allFast =
        !res.error &&
        res.mode === 'hydrate' &&
        res.recoverable === 0 &&
        typeof res.at === 'number' &&
        res.at > 0 &&
        res.consoleErrors.length === 0 &&
        res.pageErrors.length === 0 &&
        res.entries.length === t.modules.length &&
        res.entries.every((e) => e.startTime !== null && e.delta !== null && e.delta <= SOON);
      const summary = res.entries
        .map((e) => `${e.file.replace(/^assets\//, '')} ${e.delta === null ? 'null' : `${e.delta >= 0 ? '+' : ''}${e.delta.toFixed(1)}ms`}`)
        .join(', ');
      R.ok(
        allFast,
        `${t.route}: chunk fetch started ≤${SOON} ms of __XMR_BOOT__.at (${summary})`,
        allFast ? '' : JSON.stringify(res),
      );
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §5 · Guard paths — createRoot vs trailing-slash hydrateRoot
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group('── 5 · guard paths (404, ?p=, trailing slash) ──');
  {
    const cases = [
      {
        label: '404 path takes createRoot',
        url: '/this-route-does-not-exist-hydrate-guard',
        expectMode: 'render',
        checkContent: async (page) =>
          page.evaluate(() => /404|not found/i.test(document.querySelector('main#main')?.textContent || '')),
      },
      ...[`${RT.MONERO}/nope`, `${RT.LEARN}/nope`].map((url) => ({
        label: `${url}, a chapter that does not exist, shows the page for a missing address, as any other`,
        url,
        expectMode: 'render',
        checkContent: async (page) =>
          page.evaluate((url) => document.querySelector('main#main > [data-v7-page="gap"] [data-route-404]')?.textContent.includes(url) === true && document.title.startsWith('No page here') && !document.querySelector('.n-head [aria-current], .n-row'), url),
      })),
      {
        label: '/future/protocol?p=fcmp takes createRoot',
        url: `${RT.FUTURE_PROTOCOL}?p=fcmp`,
        expectMode: 'render',
        checkContent: async (page) =>
          page.evaluate(() => Boolean(document.querySelector('main#main .p-fcmp h1#page-title'))),
      },
      // The server hands out the file of a known `p` whatever else is asked, and whether it has capitals or not.
      ...[
        [`${RT.LEARN_SIM}?p=fcmp&a=1`, 'more behind a known p: drawn anew, the same simulator', 'Murmuration'],
        [`${RT.LEARN_SIM}?p=FCMP`, 'a known p in capitals: it is unknown, and opens no simulator', 'There is no machine'],
        [`${RT.LEARN_SIM}?p=nonsense`, 'an unknown p: no simulator', 'There is no machine'],
        [`${RT.LEARN_SIM}?p=decoy&p=fcmp`, 'two of them: the first is drawn, though the server takes the last', 'Time tide'],
      ].map(([url, label, words]) => ({
        label: `${url}, ${label}`, url, expectMode: 'render',
        checkContent: (page) => page.waitForFunction((words) => document.getElementById('page-title')?.textContent.startsWith(words), words, { timeout: 5_000 }).then(() => true, () => false),
      })),
      {
        label: '/live/mempool/ (trailing slash) hydrates when serve-dist serves dist/live/mempool/index.html',
        url: `${RT.LIVE_MEMPOOL}/`,
        expectMode: 'hydrate',
        checkContent: async (page) =>
          page.evaluate(() => /mempool/i.test(document.querySelector('#page-title')?.textContent || '')),
      },
    ];

    for (const c of cases) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await installApiMocks(ctx);
      const page = await ctx.newPage();
      const errs = attachErrorCollector(page);
      await page.goto(BASE + c.url, { waitUntil: 'load' });
      await waitBootSettled(page, c.url);
      const boot = await page.evaluate(() => window.__XMR_BOOT__);
      const contentOk = await c.checkContent(page);
      await ctx.close();
      const pass =
        boot?.mode === c.expectMode &&
        boot?.recoverable?.length === 0 &&
        errs.consoleErrors.length === 0 &&
        errs.pageErrors.length === 0 &&
        contentOk;
      R.ok(
        pass,
        `${c.label} (mode=${boot?.mode}, recoverable=${boot?.recoverable?.length}, contentOk=${contentOk})`,
        pass ? '' : JSON.stringify({ boot, contentOk, consoleErrors: errs.consoleErrors, pageErrors: errs.pageErrors }),
      );
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §5b · The mempool page: one static file for each of its addresses. What an address
   * names is opened after the take-over, and what depends on the host or on the width
   * must not be in the first render
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group('── 5b · the mempool page at each of its addresses (4 widths × 2 hosts × 6 addresses = 48 loads) ──');
  {
    const OTHER = BASE.includes('//localhost') ? BASE.replace('//localhost', '//127.0.0.1') : BASE.replace(/\/\/[^:/]+/, '//localhost');
    const HASH = 'a'.repeat(64);
    const addresses = [
      ['', null],
      ['?block=3700122', 'block'],
      [`?tx=${HASH}`, 'tx'],
      [`/tx/${HASH}`, 'tx'],
      ['?mm=1', null],
      ['?v=orbital', null],
    ];
    const jobs = [];
    for (const host of [BASE, OTHER])
      for (const [width, height] of [[390, 844], [768, 1024], [1440, 900], [1760, 990]])
        for (const [address, opened] of addresses) jobs.push({ host, width, height, address, opened });
    const total = jobs.length;
    const bad = [];
    const visit = async ({ host, width, height, address, opened }) => {
      const ctx = await browser.newContext({ viewport: { width, height } });
      await installApiMocks(ctx);
      await ctx.addInitScript(() => {
        window.__XMR_LOADING__ = 0;
        new MutationObserver(() => {
          const strip = document.querySelector('.mm-vit');
          if (strip && !window.__XMR_BOOT__) strip.__xmrHydrateTag = 'prerendered';
          if (document.querySelector('.route-loading')) window.__XMR_LOADING__++;
        }).observe(document, { childList: true, subtree: true });
      });
      const page = await ctx.newPage();
      const errs = attachErrorCollector(page);
      await page.goto(host + RT.LIVE_MEMPOOL + address, { waitUntil: 'load' });
      // a figure of the site's feed is in the strip only once the page is taken over; the hashrate is one that these answers hold
      const taken = await page.waitForFunction(() => /\d/.test(document.querySelector('[data-mm-fig="hashrate"] [data-mm-value]')?.textContent), null, { timeout: 15_000 }).then(() => true, () => false);
      const got = await page.evaluate(() => ({
        mode: window.__XMR_BOOT__?.mode,
        recoverable: window.__XMR_BOOT__?.recoverable,
        kept: document.querySelector('.mm-vit')?.__xmrHydrateTag === 'prerendered',
        loading: window.__XMR_LOADING__,
        opened: document.querySelector('[data-mm-insp]:not([data-mm-insp="rest"])')?.dataset.mmInsp ?? null,
        at: location.origin + location.pathname + location.search,
        host: [...document.querySelectorAll('[data-mm-repro] pre')].map((e) => e.textContent.includes(`curl -s ${location.origin}/`)),
      }));
      await ctx.close();
      const right = taken && got.mode === 'hydrate' && got.recoverable?.length === 0 && got.kept && got.loading === 0 && got.opened === opened
        && got.at === host + RT.LIVE_MEMPOOL + address && got.host.length >= (opened ? 2 : 1) && got.host.every(Boolean) && errs.consoleErrors.length === 0 && errs.pageErrors.length === 0;
      if (!right) bad.push(`${host}${RT.LIVE_MEMPOOL}${address} at ${width}: ${JSON.stringify({ ...got, ...errs })}`);
    };
    await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift()); ) await visit(j); }));
    R.ok(
      OTHER !== BASE && total === 48 && bad.length === 0,
      `all ${total} loads on ${new URL(BASE).host} and ${new URL(OTHER).host} took the one static page over: 0 recoverable errors, its strip kept, no loading… between, what the address names open, the host in what it says to run, and the address as it came`,
      bad.slice(0, 5).join('\n  '),
    );

    // the find box is there before the script is
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await installApiMocks(ctx);
    const page = await ctx.newPage();
    const errs = attachErrorCollector(page);
    let come;
    const script = new Promise((r) => { come = r; });
    await page.route('**/assets/*.js', (r) => script.then(() => r.continue()));
    await page.goto(`${BASE}${RT.LIVE_MEMPOOL}?k=v`, { waitUntil: 'commit' });
    const find = page.locator('.mm-find input');
    await find.pressSequentially('3700122');
    await find.press('Enter');
    come();
    await page.waitForFunction(() => /\d/.test(document.querySelector('[data-mm-fig="hashrate"] [data-mm-value]')?.textContent), null, { timeout: 15_000 });
    const asked = page.waitForRequest((r) => new URL(r.url()).pathname === '/api/xmr/block/3700122', { timeout: 5_000 }).then(() => true, () => false);
    await find.press('Enter');
    const typed = [new URL(page.url()).search, await find.inputValue(), await asked, await page.evaluate(() => window.__XMR_BOOT__?.recoverable?.length), errs.consoleErrors.length + errs.pageErrors.length];
    await ctx.close();
    R.ok(JSON.stringify(typed) === '["?k=v","3700122",true,0,0]',
      'a height typed into the find box and entered before the script came is still there after it, the address too, and then the Enter key looks it up',
      JSON.stringify(typed));
  }

  /* ═══════════════════════════════════════════════════════════════════════
   * §6 · Planted controls — all 6 must fail red through the same instruments
   * ═══════════════════════════════════════════════════════════════════════ */
  R.group('── 6 · planted controls (each must be caught) ──');
  {
    // Control 1: pre-boot heading text mutation → recoverable.length >= 1
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await installApiMocks(ctx);
      await ctx.addInitScript(() => {
        const mutate = () => {
          const h = document.getElementById('page-title');
          if (h && !h.dataset.mutated) {
            h.dataset.mutated = '1';
            h.textContent = 'PLANTED MISMATCH TEXT';
          }
        };
        new MutationObserver(mutate).observe(document, { childList: true, subtree: true });
        document.addEventListener('readystatechange', mutate);
      });
      const page = await ctx.newPage();
      await page.goto(BASE + RT.ABOUT_TERMS, { waitUntil: 'load' });
      await waitBootSettled(page, RT.ABOUT_TERMS);
      // on a busy machine the page is taken over later than that
      await page.waitForFunction(() => window.__XMR_BOOT__.recoverable.length > 0, null, { timeout: 5_000 }).catch(() => {});
      const boot = await page.evaluate(() => window.__XMR_BOOT__);
      await ctx.close();
      R.ok(
        boot?.mode === 'hydrate' && (boot?.recoverable?.length ?? 0) >= 1,
        `CONTROL 1: pre-boot heading text mutation triggers recoverable hydration error (count=${boot?.recoverable?.length})`,
        `got ${JSON.stringify(boot)}`,
      );
    }

    // Control 2: wrong data-prerender attribute → mode === "render" (caught where "hydrate" expected)
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await installApiMocks(ctx);
      const page = await ctx.newPage();
      await page.route((u) => u.origin === BASE && u.pathname === RT.ABOUT_TERMS, async (r) => {
        const resp = await r.fetch();
        const body = (await resp.text()).replace('data-prerender="/about/terms"', 'data-prerender="/wrong-route"');
        await r.fulfill({ response: resp, body });
      });
      await page.goto(BASE + RT.ABOUT_TERMS, { waitUntil: 'load' });
      await waitBootSettled(page, RT.ABOUT_TERMS);
      const boot = await page.evaluate(() => window.__XMR_BOOT__);
      await ctx.close();
      R.ok(
        boot?.mode === 'render',
        `CONTROL 2: wrong data-prerender forces mode="render" (caught by hydrate assertion, got mode=${boot?.mode})`,
        `got ${JSON.stringify(boot)}`,
      );
    }

    // Control 3: forced pre-boot attribute change → §3 DOM equality catches it (even if React 18 doesn't report)
    {
      const pair = await measureDomPair(RT.ABOUT_TERMS, { tamperAttr: true });
      R.ok(
        pair.hydrated.mode === 'hydrate' && pair.rendered.mode === 'render' && !pair.equal,
        `CONTROL 3: pre-boot attribute tamper caught by §3 DOM equality (equal=${pair.equal})`,
        `hydrated=${pair.hydrated.mode} rendered=${pair.rendered.mode} equal=${pair.equal}`,
      );
    }

    // Control 4: swap one aria-labelledby target to another REAL useId() in the same doc
    //            before boot → React 18 ignores it (recoverable=0), wildcard would miss it,
    //            but ordinal remap catches the mis-pointed reference (§3 goes RED).
    {
      const pair = await measureDomPair(RT.LIVE_MEMPOOL, { swapAriaRef: true });
      R.ok(
        pair.hydrated.swappedRef &&
          pair.hydrated.mode === 'hydrate' &&
          pair.hydrated.recoverable === 0 &&
          pair.rendered.mode === 'render' &&
          !pair.equal,
        `CONTROL 4: pre-boot swapped aria-labelledby useId target caught by §3 ordinal remap (swapped=${pair.hydrated.swappedRef}, recoverable=${pair.hydrated.recoverable}, equal=${pair.equal})`,
        `hydrated=${JSON.stringify({ mode: pair.hydrated.mode, rec: pair.hydrated.recoverable, swapped: pair.hydrated.swappedRef })} rendered=${pair.rendered.mode} equal=${pair.equal}`,
      );
    }

    // Control 5: force a write of data-theme="classic" during a warm ("indigo") boot →
    //            the warm-pass MutationObserver catches the transient clobber (goes RED).
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
      await installApiMocks(ctx);
      await ctx.addInitScript(warmInitScript, Date.now());
      await ctx.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          document.documentElement.setAttribute('data-theme', 'classic');
          document.documentElement.setAttribute('data-theme', 'indigo');
        });
      });
      const page = await ctx.newPage();
      await page.goto(BASE + RT.ABOUT_TERMS, { waitUntil: 'load' });
      await waitBootSettled(page, RT.ABOUT_TERMS);
      const snap = await page.evaluate(() => ({
        themeLog: Array.isArray(window.__XMR_THEME_LOG__) ? [...window.__XMR_THEME_LOG__] : [],
        currentTheme: document.documentElement.getAttribute('data-theme'),
      }));
      await ctx.close();
      const caught = snap.themeLog.includes('classic') && !snap.themeLog.every((v) => v === 'indigo');
      R.ok(
        caught,
        `CONTROL 5: planted transient data-theme="classic" write during warm boot caught by MutationObserver (log=${JSON.stringify(snap.themeLog)})`,
        `got ${JSON.stringify(snap)}`,
      );
    }

    // Control 6: disable preloadCurrentRoute (__XMR_NO_PRELOAD__ = true) on /future
    //            under Slow-4G + 6× CPU → FuturePage chunk start exceeds SOON (§4b goes RED).
    {
      const res = await measureChunkPreload(RT.FUTURE, ['src/pages/FuturePage.tsx'], { disablePreload: true });
      const delta = res.entries?.[0]?.delta ?? null;
      const caught =
        !res.error &&
        res.mode === 'hydrate' &&
        delta !== null &&
        delta > SOON;
      R.ok(
        caught,
        `CONTROL 6: disabling preloadCurrentRoute delays FuturePage chunk past ${SOON} ms (delta=${delta === null ? 'null' : `+${delta.toFixed(1)}ms`} > ${SOON}ms)`,
        `got ${JSON.stringify(res)}`,
      );
    }
  }
} finally {
  await browser.close();
}

process.exit(R.finish());
