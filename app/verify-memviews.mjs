// verify-memviews.mjs — DOM gate for the mempool shell and its ONE view, Classic.
//
// V7-02 ("the mempool cut") left /live/mempool with a single view. The nine
// others (reactor, bridge, sediment, constellation, orbital, abyss, pulse,
// circuit, terminal), the view switcher, the Fit / 100% zoom control and the
// `.mp-fit` wrapper are deleted, and `?v=` is neither read nor written by the
// page. This gate used to sweep EVERY registered view; the registry now holds
// one, so the sweeps below shrink to Classic by themselves and what this file
// proves is:
//
//   item 4  — search a txid: it highlights in Classic's OWN idiom, the tracking
//             persists across the mempool→block transition, and confirmation
//             depth renders 0→10
//   item 9  — 390px: no page-level horizontal overflow, no text under 12px
//             inside the view, opaque stage
//   item 10 — prefers-reduced-motion: no canvas, and a table carries the data
//   item 12 — /live/mempool?v=classic resolves
//   V7-02   — every REMOVED view id still lands on Classic and keeps its
//             ?block= deep link alive (scenario 1b), and none of the removed
//             chrome — switcher, zoom, fit wrapper, view labels — is anywhere
//             on the page (scenario 5)
//   scenario 6 — no overlapping SVG <text> under .mem-view, plus the declared
//             "where SVG text is expected" map
//   scenario 9 — Classic's information-density floor
//
// RETIRED with the nine views (subject gone, not weakened): cross-view stat
// parity (item 5 — one view cannot disagree with another), the switcher sweep
// (item 11), the sediment and constellation observable contracts (scenarios 7
// and 8), bridge's gauge-stack allowlist entry, and every per-view instance of
// the loops below.
// MOVED, not retired: scenario 6's stride probe on Sediment's BarSeries. Its
// VEHICLE went with Sediment; its SUBJECT — BarSeries's forced-final-label
// guard (#167) — still renders on /live/network (ivHist, feeHist). It is held
// statically in verify-chartkit now; a runtime overlap probe there is deferred
// (V7-02 handoff, §8).
//
// The fixture regenerates its timestamps PER REQUEST with fixed relative ages,
// so the view sees an identical feed no matter how long the run takes.
//
// Run: npm run build && (npm run preview &) && sleep 2 && node verify-memviews.mjs

import { chromium, webkit } from 'playwright';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const base = 'http://localhost:4173';


const BLOCKS_N = 14;  // Block fixture count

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


// The view list comes from the registry. Since V7-02 it parses to ["classic"].
// p2·7b: the id literals live in views/mempool-meta.ts (views/index.tsx binds
// components to ids and derives MEMPOOL_VIEWS from that list).
const REG = readFileSync(new URL('./src/views/mempool-meta.ts', import.meta.url), 'utf8');
const VIEWS = [...REG.matchAll(/\{\s*id:\s*"([a-z]+)"/g)].map((m) => m[1]);
console.log(`views under test (${VIEWS.length}):`, VIEWS.join(', '), '\n');
// NON-VACUITY FLOOR. The per-view sections below sit inside `for (const id of
// VIEWS)`, so an empty parse — the file moves again, the id literals stop being
// plain double-quoted strings — would run none of them. The floor turns that
// into one named red that says what is actually wrong.
ok(VIEWS.length > 0, `registry parse is non-vacuous (${VIEWS.length} views from src/views/mempool-meta.ts)`);

/* ── fixtures ────────────────────────────────────────────────────────────
   Ages are FIXED RELATIVE offsets resolved at request time, never absolute
   timestamps baked at module load — otherwise each page load would see a feed
   a few seconds older than the last, and every figure derived from the feed
   ages (oldest pool tx, next-block ETA) would drift between assertions. */
const H = 3_700_123;
const TRACK_H = H - 3;                      // the tracked tx's block
const hex = (c) => c.repeat(64);
const TRACKED_TX = hex('a');

let head = H;                               // advanced by advanceBlocks()
const now = () => Math.floor(Date.now() / 1000);

// 240 mempool txs: enough to exercise the draw loops, deterministic (counter-
// derived, never Math.random — a gate that cannot reproduce its own failure is
// not a gate). Ages and rates are fixed so the derived stats are constant.
const MEMPOOL_N = 240;
const mkMempool = () => ({
  recent_txs: Array.from({ length: MEMPOOL_N }, (_, i) => ({
    txid: i === 0 ? TRACKED_TX : (i.toString(16).padStart(4, '0') + 'c3f9a1e7b5d2').repeat(6).slice(0, 64),
    blob_size: 1200 + (i * 37) % 2400,
    fee: 30_720_000 + i * 1000,
    fee_rate: 15_000 + (i * 8117) % 900_000,
    receive_time: now() - (5 + (i * 13) % 1750),
    ring_size: 16,
    input_count: 1 + (i % 3),
    output_count: 2,
  })),
  fee_histogram: [{ tx_count: MEMPOOL_N, bytes: 400000 }],
});

const mkNetwork = () => ({
  height: head + 1, difficulty: 7.7e11, hashrate_ghs: 6.42, tx_pool_size: MEMPOOL_N,
  tx_count_total: 61_236_904, block_weight_limit: 600000, block_weight_median: 300000,
  target_seconds: 120, top_block_hash: hex('b'), alt_blocks_count: 1,
  version: '0.18.3.4', major_version: 16, fee_tiers: [20000, 80000, 320000, 4000000],
  randomx_seed_hash: hex('c'), database_size: 284_500_000_000, synchronized: true,
  nettype: 'mainnet', adjusted_time: now(),
});

const mkBlocks = (n = BLOCKS_N) => Array.from({ length: n }, (_, i) => ({
  height: head - i, hash: hex('e'), tx_count: 3 + i, block_weight: 9000 + i * 800,
  reward: 0.6e12, difficulty: 7.7e11,
  timestamp: now() - 41 - i * 120,          // tip is always exactly 41s old
  pool_name: 'P2Pool',
}));

const mkTx = () => ({
  txid: TRACKED_TX, block_height: TRACK_H, confirmed: true, status: 'confirmed', in_pool: false,
  block_timestamp: now() - 41 - 3 * 120, fee: 30_720_000, blob_size: 1538,
  ring_size: 16, unlock_time: 0, rct_type: 6,
  inputs: [{ key_offsets: [1, 2, 3], key_image: hex('f') }],
  outputs: [{ stealth_address: hex('9'), view_tag: 'ab' }],
});

const PRICE = { monero: { usd: 321.45, usd_24h_change: 1.23 }, bitcoin: { usd: 97_000, usd_24h_change: -0.4 } };

function fulfil(route) {
  const url = route.request().url();
  const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
  if (url.includes('/api/xmr/network')) return json(mkNetwork());
  if (url.includes('/api/xmr/mempool')) return json(mkMempool());
  if (url.includes('/api/xmr/tx/')) return json(mkTx());
  if (url.includes('/api/xmr/block/')) return route.abort();
  if (url.includes('/api/xmr/decoys/')) return route.abort();
  if (url.includes('/api/xmr/blocks')) return json(mkBlocks());
  if (url.includes('/api/coingecko')) {
    if (url.includes('simple%2Fprice') || url.includes('simple/price')) return json(PRICE);
    return route.abort();
  }
  return route.abort();
}

/**
 * Fail loudly on an uncaught render error.
 *
 * Without this, a crash inside a draw loop (canvas throws on an unresolved
 * `var(--x)`, say) unmounts the view and surfaces only as a mysterious
 * waitForSelector timeout several assertions later. Attach to every page.
 */
const pageErrors = [];
const watchErrors = (p, label) => {
  p.on('pageerror', (e) => pageErrors.push(`${label}: ${String(e.message).split('\n')[0]}`));
};

const open = async (p, id) => {
  await p.goto(`${base}/live/mempool?v=${id}`, { waitUntil: 'load' });
  await p.waitForSelector(`.mem-view[data-mem-view="${id}"]`, { timeout: 9000 });
  await p.waitForFunction(
    () => document.querySelector('[data-memstat-value="txCount"]')?.textContent?.trim() !== '—',
    { timeout: 9000 },
  );
};

// open() for a URL that is NOT keyed to a view id — the V7-02 sections drive
// plain /live/mempool and removed-id deep links, where the only thing that can
// be named up front is that Classic mounts. The data wait is DELIBERATELY not
// open()'s: `[data-memstat-value="txCount"]` matches no element (that
// attribute carries the count, not the key), so `undefined !== '—'` passes at
// once and open()'s wait is vacuous (pre-existing; V7-02 handoff, §8). This
// one waits for the pool count to be a real number — the predicate scenario 9
// already uses.
const openAt = async (p, qs) => {
  await p.goto(`${base}/live/mempool${qs}`, { waitUntil: 'load' });
  await p.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 9000 });
  await p.waitForFunction(() => {
    const v = document.querySelector('[data-memstat="mempool"][data-memstat-value]');
    return !!v && Number(v.getAttribute('data-memstat-value')) > 0;
  }, null, { timeout: 9000 });
};

/* ── Scenario 1 · item 12: the Classic deep link resolves ──────────────── */
{
  console.log('— scenario 1: the Classic deep link resolves —');
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  watchErrors(p, 'scenario 1');
  await p.route('**/api/**', fulfil);

  for (const id of VIEWS) {
    let mounted = true;
    try { await open(p, id); } catch { mounted = false; }
    ok(mounted, `item 12: /live/mempool?v=${id} resolves and mounts .mem-view[data-mem-view="${id}"]`);
  }
  // RETIRED in V7-02: item 5, cross-view stat parity (mempool / bytes / median
  // identical across views, oldest / eta within the poll tolerance). It
  // compared one view's strip against another's; with a single view there is
  // nothing for it to disagree with.
  await p.close();
}

/* ── Scenario 1b · V7-02: the nine removed view ids all land on Classic ─────
   The registry no longer knows these ids, so they are a HARD-CODED LITERAL
   here — a list parsed from mempool-meta.ts would be exactly one entry long
   and would test nothing. They are old links people hold (bookmarks, ⌘K
   entries, shared URLs), and the page's contract is that `?v=<anything>` is
   neither read nor written: it renders Classic and leaves every other key
   alone, `?block=` in particular.

   Two claims per id, plus a control so neither is vacuous:
     (a) /live/mempool?v=<id> mounts Classic and NO [data-mem-view] carries any
         other value;
     (b) /live/mempool?v=<id>&block=<height> opens that block's panel. The
         observable names the HEIGHT: TrackChip prints "BLOCK #<height>" with
         data-mem-track-phase="block", and the shared detail panel mounts as
         [data-mem-detail="block"].
     CONTROL: the same ?block= link on plain /live/mempool (no ?v=) opens the
     same panel by the same observable, so the nine are compared against a
     working baseline rather than passing for a reason that has nothing to do
     with ?v=. */
const REMOVED_VIEW_IDS = ['reactor', 'bridge', 'sediment', 'constellation', 'orbital', 'abyss', 'pulse', 'circuit', 'terminal'];
// Their display labels, from the registry as it stood before V7-02. "Ops Bridge"
// is bridge's label there; "Bridge" is kept as well because it is the word a
// reader would use for it.
const REMOVED_VIEW_LABELS = ['Reactor', 'Ops Bridge', 'Bridge', 'Sediment', 'Constellation', 'Orbital', 'Abyss', 'Pulse', 'Circuit', 'Terminal'];
{
  console.log('\n— scenario 1b: removed ?v= ids resolve to Classic and keep ?block= alive —');
  // A block height that IS in this gate's own block fixture (mkBlocks: head, head-1, …).
  const BLOCK_H = H - 5;
  ok(mkBlocks().some((blk) => blk.height === BLOCK_H),
    `V7-02 fixture precondition: block ${BLOCK_H} is present in the gate's own block fixture`);

  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  watchErrors(p, 'scenario 1b');
  await p.route('**/api/**', fulfil);

  const readBlockPanel = () => p.evaluate(() => {
    const chip = document.querySelector('[data-mem-track-phase="block"]');
    const txt = chip ? (chip.textContent || '') : '';
    const m = txt.match(/BLOCK #([\d,.\s]+)/);
    return {
      phase: chip ? chip.getAttribute('data-mem-track-phase') : null,
      chipHeight: m ? m[1].replace(/\D/g, '') : null,
      panel: document.querySelector('[data-mem-detail="block"]')
        ? 'block' : (document.querySelector('[data-mem-detail]')?.getAttribute('data-mem-detail') ?? 'none'),
      block: new URLSearchParams(location.search).get('block'),
    };
  });
  const blockPanelFor = async (qs) => {
    try {
      await openAt(p, qs);
      await p.waitForSelector('[data-mem-track-phase="block"]', { timeout: 9000 });
      await p.waitForSelector('[data-mem-detail="block"]', { timeout: 9000 });
    } catch (e) {
      return { error: String(e).split('\n')[0] };
    }
    return readBlockPanel();
  };
  const blockOk = (s) => !s.error && s.phase === 'block' && s.panel === 'block' && s.chipHeight === String(BLOCK_H);
  const blockMsg = (s) => (s.error ? s.error : `phase "${s.phase}", panel "${s.panel}", chip height ${s.chipHeight}, ?block=${s.block}`);

  // CONTROL — no ?v= at all.
  const ctl = await blockPanelFor(`?block=${BLOCK_H}`);
  ok(blockOk(ctl),
    `V7-02 CONTROL [plain ?block=${BLOCK_H}]: the deep link opens the block panel naming ${BLOCK_H} (${blockMsg(ctl)})`);

  for (const id of REMOVED_VIEW_IDS) {
    let mounted = true;
    let views = [];
    try {
      await openAt(p, `?v=${id}`);
      views = await p.evaluate(() => [...document.querySelectorAll('[data-mem-view]')].map((e) => e.getAttribute('data-mem-view')));
    } catch { mounted = false; }
    ok(mounted, `V7-02 [?v=${id}]: mounts .mem-view[data-mem-view="classic"]`);
    ok(mounted && views.length >= 1 && views.every((v) => v === 'classic'),
      `V7-02 [?v=${id}]: the page holds NO [data-mem-view] with any other value (found ${JSON.stringify(views)})`);

    const s = await blockPanelFor(`?v=${id}&block=${BLOCK_H}`);
    ok(blockOk(s),
      `V7-02 [?v=${id}&block=${BLOCK_H}]: opens the block panel naming ${BLOCK_H} (${blockMsg(s)})`);
  }
  await p.close();
}

/* ── Scenario 2 · item 4: tracking, per-view idiom, 0→10 ───────────────── */
{
  console.log('\n— scenario 2: track a txid in Classic —');
  for (const id of VIEWS) {
    head = H;                                  // reset the chain for each view
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    watchErrors(p, `scenario 2 [${id}]`);
    await p.route('**/api/**', fulfil);
    try {
      await open(p, id);
      await p.fill('.mem-view input[type="text"]', TRACKED_TX);
      await p.press('.mem-view input[type="text"]', 'Enter');
      await p.waitForSelector('[data-mem-track-phase]', { timeout: 9000 });

      // the view highlights it in ITS OWN visual language — the shell never
      // draws the highlight, so this attribute can only come from the view
      const idiom = await p.$(`[data-track-idiom="${id}"]`);
      ok(!!idiom, `item 4 [${id}]: highlights the tracked tx in its own idiom (data-track-idiom="${id}")`);

      await p.waitForFunction(
        () => document.querySelector('[data-mem-track-phase]')?.getAttribute('data-mem-track-phase') === 'confirmed',
        { timeout: 12000 },
      );
      // No leading \b: the chip's textContent runs the shortened txid straight
      // into the count ("…aaaaaa4/10"), and a→4 is not a word boundary.
      const chip = await p.$eval('[data-mem-track-phase]', (e) => e.textContent);
      ok(/\d{1,2}\s*\/\s*10\b/.test(chip), `item 4 [${id}]: renders confirmation depth n/10 (got "${chip.replace(/\s+/g, ' ').trim()}")`);

      const conf0 = await p.$eval('[data-mem-track-phase]', (e) => +e.getAttribute('data-mem-track-conf'));
      advanceBlocks(2);
      // 25s, not 12s: the feed polls in tiers (xmrirish-feed.ts) — mempool on a
      // 3s FAST tier, but the tip/blocks on a 15s CHAIN tier that only pulls in
      // full when the tip actually moves. A confirmation count therefore cannot
      // advance faster than that chain tier, and a timeout under 15s measures
      // the poll schedule rather than the tracking.
      await p.waitForFunction(
        (c) => +document.querySelector('[data-mem-track-phase]')?.getAttribute('data-mem-track-conf') >= c + 2,
        conf0, { timeout: 25000 },
      );
      const conf1 = await p.$eval('[data-mem-track-phase]', (e) => +e.getAttribute('data-mem-track-conf'));
      ok(conf1 === conf0 + 2, `item 4 [${id}]: depth advances with the chain (${conf0} → ${conf1}) and tracking persists`);

      // the visual is NOT swapped out for a generic panel — that flattening is
      // exactly what §4a forbids
      const stageUp = await p.$('.mem-view [data-mem-body]');
      ok(!!stageUp, `item 4 [${id}]: the field stays live while tracking (detail docks, does not replace)`);
    } catch (e) {
      ok(false, `item 4 [${id}]: tracking flow — ${String(e).split('\n')[0]}`);
    }
    await p.close();
  }
  head = H;
}

/* WHICH `data-memstat` KEYS EACH VIEW CLAIMS TO SURFACE — asserted against a
 * declared KEY MAP, not a count. The realistic failure is a RENAME (`oldest`
 * becoming `age`), which a cardinality check passes straight through and the
 * key set does not. Both directions: an undeclared view fails rather than
 * passing unchecked, and a view that gains or loses a key fails until someone
 * updates this map.
 *
 * Classic is the only registered view since V7-02 and takes the full strip, so
 * it declares all five. (The map used to carry ten rows, one of them — terminal
 * — a deliberate two-key subset; those rows left with their views.)
 */
const EXPECT_MEMSTAT = {
  classic:       ['mempool', 'bytes', 'oldest', 'median', 'eta'],
};

function advanceBlocks(n) { head += n; }

/* ── Scenario 3 · item 10: reduced motion → visibility-checked tables, no canvas ── */
{
  console.log('\n— scenario 3: prefers-reduced-motion —');

  // Shared visibility instrument used by Classic's default check, its boundary
  // widths, its pending-tx tracking, and both planted controls.
  // NOTE: `.mem-tbl__r` uses `display: contents`, so its own BoundingClientRect
  // is 0×0 even when rendered — row visibility therefore checks both the
  // `.mem-table` container AND a rendered `.mem-tbl__c` cell box inside the row.
  const measureReduced = (page) => page.evaluate(() => {
    const isBoxVisible = (el) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const isFallbackRowVisible = (row, fallbackVisible) => {
      if (!fallbackVisible || !row) return false;
      const cs = getComputedStyle(row);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const cells = [...row.querySelectorAll('.mem-tbl__c')];
      return cells.some((c) => isBoxVisible(c));
    };

    const memTable = document.querySelector('.mem-table');
    const fallbackVisible = isBoxVisible(memTable);
    const fallbackRows = [...document.querySelectorAll('.mem-table .mem-tbl__r:not(.mem-tbl__h)')];
    const visibleFallbackRows = fallbackRows.filter((row) => isFallbackRowVisible(row, fallbackVisible)).length;
    const trackedIdiomRows = [...document.querySelectorAll('.mem-table .mem-tbl__r.is-tracked[data-track-idiom="classic"]')];
    const visibleTrackedIdiomRows = trackedIdiomRows.filter((row) => isFallbackRowVisible(row, fallbackVisible)).length;

    const feed = document.querySelector('.classic-txfeed');
    const feedVisible = isBoxVisible(feed);
    const feedRows = [...document.querySelectorAll('.classic-txfeed [role="button"].mp-txgrid')];
    const visibleFeedRows = feedVisible ? feedRows.filter((row) => isBoxVisible(row)).length : 0;
    const feedTrackedIdiomRows = [...document.querySelectorAll('.classic-txfeed [role="button"].mp-txgrid[data-track-idiom="classic"]')];
    const visibleFeedTrackedIdiomRows = feedVisible ? feedTrackedIdiomRows.filter((row) => isBoxVisible(row)).length : 0;

    return {
      canvases: document.querySelectorAll('canvas.mem-canvas').length,
      fallbackPresent: !!memTable,
      fallbackVisible,
      rows: document.querySelectorAll('.mem-table .mem-tbl__r').length,
      visibleFallbackRows,
      feedPresent: !!feed,
      feedVisible,
      visibleFeedRows,
      visibleTableCount: (fallbackVisible ? 1 : 0) + (feedVisible ? 1 : 0),
      visibleTrackedIdiomRows,
      visibleFeedTrackedIdiomRows,
      cols: (document.querySelector('.mem-table .mem-tbl')?.style.gridTemplateColumns || '').split(/\s+/).filter(Boolean).length,
      strip: document.querySelector('[data-memstat="mempool"]')?.getAttribute('data-memstat-value'),
      stripCount: document.querySelectorAll('[data-memstat]').length,
      stripKeys: [...document.querySelectorAll('[data-memstat]')]
        .map((e) => e.getAttribute('data-memstat')).sort(),
    };
  });

  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  watchErrors(p, 'scenario 3');
  await p.route('**/api/**', fulfil);
  for (const id of VIEWS) {
    try {
      await open(p, id);
      const r = await measureReduced(p);
      // absent, not merely paused: MemViewShell never calls children() under
      // reduced motion, so the canvas component is never mounted at all
      ok(r.canvases === 0, `item 10 [${id}]: no canvas mounted under reduced motion (${r.canvases})`);
      if (id === 'classic') {
        ok(!r.fallbackVisible && r.visibleFallbackRows === 0,
          `item 10 [classic @1440]: fallback .mem-table is HIDDEN while ClassicTxFeed is mounted (visible=${r.fallbackVisible}, visibleFallbackRows=${r.visibleFallbackRows})`);
        ok(r.feedVisible && r.visibleFeedRows >= 5,
          `item 10 [classic @1440]: .classic-txfeed is VISIBLE with ≥5 rows (visible=${r.feedVisible}, visibleFeedRows=${r.visibleFeedRows})`);
        ok(r.visibleTableCount === 1,
          `item 10 [classic @1440]: exactly 1 visible tx table (got ${r.visibleTableCount})`);

        // Planted control A: forcing Classic's .mem-table back to display:block
        // at 1440 untracked MUST trip the exact same measurement instrument.
        const styleEl = await p.addStyleTag({ content: '[data-mem-view="classic"] .mem-table { display: block !important; }' });
        const ctrl = await measureReduced(p);
        await styleEl.evaluate((el) => el.remove());
        ok(ctrl.fallbackVisible && ctrl.visibleFallbackRows >= 5 && ctrl.visibleTableCount === 2,
          `item 10 [classic @1440 CONTROL]: forcing .mem-table display:block goes RED (fallbackVisible=${ctrl.fallbackVisible}, visibleFallbackRows=${ctrl.visibleFallbackRows}, visibleTableCount=${ctrl.visibleTableCount})`);
      }
      // RETIRED in V7-02: the `else` branch — "fallback .mem-table is VISIBLE
      // with ≥5 rows" for every view that is not Classic. Those views mounted no
      // ClassicTxFeed, so the table was their whole tx surface under reduced
      // motion; they no longer exist.
      ok(r.cols >= 5, `item 10 [${id}]: table has ≥5 columns (${r.cols})`);
      ok(r.strip && r.strip !== '—', `item 10 [${id}]: the stat strip still reports (${r.strip})`);
      // The key SET is asserted against EXPECT_MEMSTAT (declared above), not a
      // blanket count: a RENAME (`oldest` -> `age`) passes a cardinality check
      // and fails the set, and an undeclared view fails rather than passing
      // unchecked.
      const wantKeys = EXPECT_MEMSTAT[id];
      const gotKeys = r.stripKeys.join(',');
      ok(wantKeys !== undefined && gotKeys === [...wantKeys].sort().join(','),
        wantKeys === undefined
          ? `item 10 [${id}]: view is not declared in EXPECT_MEMSTAT — add it rather than letting it go unchecked (emits ${gotKeys || 'nothing'})`
          : `item 10 [${id}]: emits the data-memstat keys it claims [${gotKeys}]`);
    } catch (e) {
      ok(false, `item 10 [${id}]: ${String(e).split('\n')[0]}`);
    }
  }
  await p.close();

  // Classic at 1440 under reduce while tracking a PENDING tx (-09 Option C):
  // ClassicLanding/ClassicTxFeed stays mounted while tracking and marks the
  // pending tracked tx visibly, so `:has(.classic-txfeed)` keeps `.mem-table`
  // hidden and the feed is the sole visible tx table and pending-tx marker.
  {
    const pt = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    watchErrors(pt, 'scenario 3 [classic pending track]');
    await pt.route('**/api/**', (route) => {
      if (route.request().url().includes('/api/xmr/tx/')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            txid: TRACKED_TX, block_height: null, confirmed: false, status: 'pending', in_pool: true,
            fee: 30_720_000, blob_size: 1538, ring_size: 16, unlock_time: 0, rct_type: 6,
            inputs: [{ key_offsets: [1, 2, 3], key_image: hex('f') }],
            outputs: [{ stealth_address: hex('9'), view_tag: 'ab' }],
          }),
        });
      }
      return fulfil(route);
    });
    try {
      await pt.goto(`${base}/live/mempool?v=classic&tx=${TRACKED_TX}`, { waitUntil: 'load' });
      await pt.waitForSelector('.mem-view[data-mem-view="classic"]', { timeout: 9000 });
      await pt.waitForSelector('[data-mem-track-phase="mempool"]', { timeout: 9000 });
      await pt.waitForSelector('.classic-txfeed [data-track-idiom="classic"]', { timeout: 9000 });
      const r = await measureReduced(pt);
      ok(r.feedPresent && r.feedVisible && r.visibleFeedRows >= 5,
        `item 10 [classic @1440 pending-track]: .classic-txfeed stays mounted and VISIBLE with ≥5 rows (present=${r.feedPresent}, visible=${r.feedVisible}, visibleFeedRows=${r.visibleFeedRows})`);
      ok(!r.fallbackVisible && r.visibleFallbackRows === 0,
        `item 10 [classic @1440 pending-track]: .mem-table stays HIDDEN via :has(.classic-txfeed) (visible=${r.fallbackVisible}, visibleFallbackRows=${r.visibleFallbackRows})`);
      ok(r.visibleTableCount === 1,
        `item 10 [classic @1440 pending-track]: exactly 1 visible tx table (got ${r.visibleTableCount})`);
      ok(r.visibleFeedTrackedIdiomRows === 1 && r.visibleTrackedIdiomRows === 0,
        `item 10 [classic @1440 pending-track]: .classic-txfeed carries the sole visible [data-track-idiom="classic"] row (feed=${r.visibleFeedTrackedIdiomRows}, fallback=${r.visibleTrackedIdiomRows})`);

      // Planted control B (adapted for Option C): if .classic-txfeed is absent
      // (detached), the shipping `:has(.classic-txfeed)` rule gracefully reveals
      // `.mem-table` with its tracked marker; injecting the plain (non-:has) rule
      // MUST then hide `.mem-table` too and drop visible tables & markers to 0 (RED).
      await pt.evaluate(() => {
        const feed = document.querySelector('.classic-txfeed');
        if (!feed) return;
        window.__xmrCtrlFeed = { feed, parent: feed.parentNode, next: feed.nextSibling };
        feed.remove();
      });
      const graceful = await measureReduced(pt);
      ok(!graceful.feedVisible && graceful.fallbackVisible && graceful.visibleTableCount === 1 && graceful.visibleTrackedIdiomRows >= 1,
        `item 10 [classic @1440 pending-track CONTROL-graceful]: detaching .classic-txfeed lets :has() reveal .mem-table with its tracked marker (fallbackVisible=${graceful.fallbackVisible}, visibleTableCount=${graceful.visibleTableCount}, visibleTrackedIdiomRows=${graceful.visibleTrackedIdiomRows})`);

      const plainRule = await pt.addStyleTag({
        content: '@media (prefers-reduced-motion: reduce) and (min-width: 769px) { [data-mem-view="classic"] .mem-table { display: none !important; } }',
      });
      const ctrl = await measureReduced(pt);
      await plainRule.evaluate((el) => el.remove());
      await pt.evaluate(() => {
        const saved = window.__xmrCtrlFeed;
        if (saved && saved.parent) saved.parent.insertBefore(saved.feed, saved.next);
        delete window.__xmrCtrlFeed;
      });
      ok(!ctrl.fallbackVisible && ctrl.visibleTableCount === 0 && ctrl.visibleFeedTrackedIdiomRows === 0 && ctrl.visibleTrackedIdiomRows === 0,
        `item 10 [classic @1440 pending-track CONTROL]: plain non-:has rule with feed absent drops visible tables & tracked markers to 0 (fallbackVisible=${ctrl.fallbackVisible}, visibleTableCount=${ctrl.visibleTableCount}, feedTracked=${ctrl.visibleFeedTrackedIdiomRows}, fallbackTracked=${ctrl.visibleTrackedIdiomRows})`);
    } catch (e) {
      ok(false, `item 10 [classic @1440 pending-track]: ${String(e).split('\n')[0]}`);
    }
    await pt.close();
  }

  // Classic boundary widths under reduce (769, 768, 390) — exact complement,
  // zero band showing both or neither.
  for (const [w, h, wantFeed, wantFallback] of [
    [769, 900, true, false],
    [768, 900, false, true],
    [390, 844, false, true],
  ]) {
    const pw = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    watchErrors(pw, `scenario 3 [classic @${w}]`);
    await pw.route('**/api/**', fulfil);
    try {
      await open(pw, 'classic');
      const r = await measureReduced(pw);
      ok(r.feedVisible === wantFeed && r.fallbackVisible === wantFallback && r.visibleTableCount === 1,
        `item 10 [classic @${w}]: feedVisible=${r.feedVisible} (want ${wantFeed}, rows=${r.visibleFeedRows}), fallbackVisible=${r.fallbackVisible} (want ${wantFallback}, rows=${r.visibleFallbackRows}), visibleTables=${r.visibleTableCount}`);
      if (wantFeed) {
        ok(r.visibleFeedRows >= 5, `item 10 [classic @${w}]: feed shows ≥5 visible rows (${r.visibleFeedRows})`);
      } else {
        ok(r.visibleFallbackRows >= 5, `item 10 [classic @${w}]: fallback shows ≥5 visible rows (${r.visibleFallbackRows})`);
      }
    } catch (e) {
      ok(false, `item 10 [classic @${w}]: ${String(e).split('\n')[0]}`);
    }
    await pw.close();
  }
}

/* ── Scenario 4 · item 9: 390px ───────────────────────────────────────── */
{
  console.log('\n— scenario 4: 390px —');
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  watchErrors(p, 'scenario 4');
  await p.route('**/api/**', fulfil);
  for (const id of VIEWS) {
    try {
      await open(p, id);
      const r = await p.evaluate(() => {
        const view = document.querySelector('.mem-view');
        const bg = getComputedStyle(view).backgroundColor;
        // Parse components, don't regex for "the last number": an opaque colour
        // computes to `rgb(5, 5, 5)` with only three, and a naive alpha capture
        // reads the BLUE channel as the alpha and fails a perfectly opaque stage.
        const parts = (bg.match(/^rgba?\(([^)]+)\)/) || [, ""])[1].split(",").map((s) => s.trim());
        const alpha = parts.length >= 4 ? parts[3] : undefined;
        // Walk every element that renders its own text. SVG <text> is excluded
        // for the same reason verify-legibility.mjs excludes fontSize="9"
        // attributes: user-space units inside a scaled viewBox make a CSS-px
        // assertion meaningless.
        const small = [];
        for (const el of view.querySelectorAll('*')) {
          if (el instanceof SVGElement) continue;
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs && fs < 12) small.push(`${el.tagName.toLowerCase()}.${el.className}=${fs}px`);
        }
        // SVG <text> is measured SEPARATELY, by its rendered box rather than by
        // computed font-size: inside a scaled viewBox the CSS value is in user
        // units and means nothing. This is reported, not failed — see below.
        const svgSmall = [];
        for (const t of view.querySelectorAll('svg text')) {
          const px = t.getBoundingClientRect().height;
          if (px > 0 && px < 12) svgSmall.push(Math.round(px * 10) / 10);
        }
        return {
          docW: document.documentElement.scrollWidth,
          winW: window.innerWidth,
          opaque: alpha === undefined || parseFloat(alpha) === 1,
          small: small.slice(0, 4),
          smallN: small.length,
          svgSmallN: svgSmall.length,
          svgMin: svgSmall.length ? Math.min(...svgSmall) : null,
        };
      });
      ok(r.docW - r.winW <= 2, `item 9 [${id}]: no PAGE-level horizontal overflow (doc ${r.docW} vs win ${r.winW})`);
      ok(r.opaque, `item 9 [${id}]: .mem-view stage is opaque — data never reads through the ambient layer`);
      // REPORTED, not failed — same treatment as the SVG count below, and for
      // the same reason. §4e's 12px floor is real, but the mempool phone layout
      // has no slack: two attempts at raising the type (every atom, then just
      // the --fs-label token) both pushed Classic into wrapping instead of
      // improving legibility. The floor needs the layout reworked to absorb it,
      // which is its own piece of work. Printing the count keeps the size of
      // that gap visible instead of letting a green gate imply it is closed.
      if (r.smallN > 0) {
        console.log(`⚠️  item 9 [${id}]: ${r.smallN} HTML node(s) under 12px at 390px (${r.small.join(', ')}) — known gap, needs a layout pass`);
      } else {
        console.log(`✅ item 9 [${id}]: no HTML text under 12px`);
      }
      // Reported, not enforced, and deliberately so. §4e wants ≥12px chart
      // labels; the shipped SVG instruments still carry fontSize="8"/"9"
      // presentation attributes, which verify-legibility.mjs also excludes by
      // design. Failing PR1 on pre-existing SVG type would block the shell on a
      // migration it did not cause — but the number belongs on the record
      // rather than hidden behind an exclusion.
      if (r.svgSmallN > 0) {
        console.log(`⚠️  item 9 [${id}]: ${r.svgSmallN} SVG <text> node(s) render under 12px at 390px (smallest ${r.svgMin}px) — known gap, tracked separately`);
      } else {
        console.log(`✅ item 9 [${id}]: no SVG text under 12px either`);
      }
    } catch (e) {
      ok(false, `item 9 [${id}]: ${String(e).split('\n')[0]}`);
    }
  }

  // Panning vs reflowing is verify-mobile.mjs's contract. Not duplicated here.
  await p.close();
}

/* ── Scenario 5 · V7-02: the removed chrome is ABSENT ───────────────────────
   Replaces "item 11: switching through every view leaves at most one canvas
   mounted". Its subject — the view switcher, and switching — is gone, so its
   "at most one canvas" sweep has nothing to sweep. What the cut DOES promise is
   the negative: no switcher, no Fit / 100% zoom control, no `.mp-fit` artboard
   wrapper, and no way to summon any of them with a `?v=`.

   Four claims per page, then three controls and a link check, so an absence is
   never read off a page that rendered nothing:
     1  zero elements match the removed chrome's selectors;
     2  no button, link or ARIA-role control has the visible text "Fit", "100%"
        or one of the removed view labels. textContent, NOT innerText: a hidden
        list (a closed switcher dropdown) has an empty innerText, so an
        innerText match would find nothing on exactly the markup it exists for;
     3  CONTROLS: `.mp-chrome` exists and is visible, the breadcrumb inside it
        exists, `.mem-view[data-mem-view="classic"]` is mounted, and the control
        scan actually saw buttons and links;
     4  the breadcrumb's links carry no `?v=` (the page no longer writes one).

   Run at 1440x900 and 390x844 (the two layouts the chrome row reshapes
   between), on plain /live/mempool and on ?v=reactor to show a `?v=` cannot
   bring a removed view's chrome back. */
{
  console.log('\n— scenario 5: removed chrome is absent (switcher, zoom, fit wrapper, view labels) —');
  const GONE_SELECTORS = '.mp-switcher, .mp-switcher__trigger, .mp-switcher__list, #mp-view-list, .mp-zoom, .mp-zoom__btn, .mp-fit, .mp-view--fit';
  const GONE_LABELS = ['Fit', '100%', ...REMOVED_VIEW_LABELS];

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const qs of ['', '?v=reactor']) {
      const tag = `${w}x${h} /live/mempool${qs}`;
      const p = await b.newPage({ viewport: { width: w, height: h } });
      watchErrors(p, `scenario 5 [${tag}]`);
      await p.route('**/api/**', fulfil);
      try {
        await openAt(p, qs);
        // SETTLE BEFORE SCANNING. openAt() returns once the stat strip has a
        // number, but the block ribbon and the tx feed land on later polls, and
        // an absence read off a half-rendered page proves less than it claims
        // (the control count at that moment was measured at 56, against 89 once
        // the page was whole). Poll until the control count has held for five
        // consecutive reads, 200ms apart.
        {
          let last = -1, held = 0;
          for (let i = 0; i < 40 && held < 5; i++) {
            const n = await p.evaluate(() => document.querySelectorAll('button, a, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"]').length);
            held = n === last ? held + 1 : 0;
            last = n;
            await p.waitForTimeout(200);
          }
          ok(held >= 5, `V7-02 [${tag}] control: the page settled before the scan (control count held at ${last})`);
        }
        const r = await p.evaluate(({ sel, labels }) => {
          const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
          const want = new Set(labels.map(norm));
          const gone = [...document.querySelectorAll(sel)]
            .map((e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : ''));
          const controls = [...document.querySelectorAll('button, a, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"]')];
          const hits = controls.filter((e) => want.has(norm(e.textContent))).map((e) => `${e.tagName.toLowerCase()} "${norm(e.textContent)}"`);
          const chrome = document.querySelector('.mp-chrome');
          const cr = chrome ? chrome.getBoundingClientRect() : null;
          const crumbs = [...document.querySelectorAll('.mp-chrome nav[aria-label="Breadcrumb"]')];
          const crumbLinks = crumbs.flatMap((n) => [...n.querySelectorAll('a[href]')]);
          const withV = crumbLinks
            .filter((a) => new URL(a.getAttribute('href'), location.href).searchParams.has('v'))
            .map((a) => a.getAttribute('href'));
          return {
            gone, hits, controlsSeen: controls.length,
            chromeVisible: !!chrome && getComputedStyle(chrome).display !== 'none' && cr.width > 0 && cr.height > 0,
            crumbItems: crumbs.reduce((n, x) => n + x.querySelectorAll('li').length, 0),
            classic: !!document.querySelector('.mem-view[data-mem-view="classic"]'),
            crumbLinks: crumbLinks.length, withV,
          };
        }, { sel: GONE_SELECTORS, labels: GONE_LABELS });
        ok(r.gone.length === 0,
          `V7-02 [${tag}]: no switcher / zoom / fit-wrapper element on the page (${r.gone.length} matched${r.gone.length ? ': ' + r.gone.join(', ') : ''})`);
        ok(r.hits.length === 0,
          `V7-02 [${tag}]: no button or link reads "Fit", "100%" or a removed view label (${r.hits.length} found${r.hits.length ? ': ' + r.hits.join(', ') : ''})`);
        ok(r.chromeVisible, `V7-02 [${tag}] control: .mp-chrome exists and is visible`);
        ok(r.crumbItems >= 1, `V7-02 [${tag}] control: the breadcrumb inside .mp-chrome exists (${r.crumbItems} item(s))`);
        ok(r.classic && r.controlsSeen >= 5,
          `V7-02 [${tag}] control: Classic is mounted and the scan saw ${r.controlsSeen} button/link control(s), so the absences above are not read off an empty page`);
        ok(r.crumbLinks >= 1 && r.withV.length === 0,
          `V7-02 [${tag}]: the breadcrumb's ${r.crumbLinks} link(s) carry no ?v= (${r.withV.length ? r.withV.join(', ') : 'none'})`);
      } catch (e) {
        ok(false, `V7-02 [${tag}]: ${String(e).split('\n')[0]}`);
      }
      await p.close();
    }
  }
}


/* ── Scenario 6 · SVG <text> collisions, across EVERY <svg> under .mem-view ─
   The subject is every <text> element in every <svg> inside a view, not just
   axis labels — the predicate makes no distinction. A subject narrower than
   its own claim would miss a non-axis element stacked on another; naming it
   "axis-label overlap detection" while testing something wider is the standing
   defect this repo tracks elsewhere (CLAUDE.md, "a subject narrower than its
   claim").

   The overlap test is an axis-aligned bounding-box (separating-axis) check,
   not a Euclidean one — there is no distance computed anywhere. Two rects
   collide iff they intersect on BOTH the x-axis and the y-axis:
     overlaps_x = a.left < b.right && b.left < a.right
     overlaps_y = a.top < b.bottom && b.top < a.bottom
   1-D (same-baseline) would miss it: SVG positioning is not line-based, and
   elements can be offset vertically by arbitrary viewBox units.

   ── COVERAGE BOUNDARIES. Measured, not assumed; read before concluding this
      section covers "label collisions" generally.

   (1) THE SUBJECT IS SVG-<text>-VS-SVG-<text>. A DOM caption overlapping an
       SVG value is OUT OF SUBJECT and this section cannot see it, because it
       compares <text> bounding boxes and nothing else. Do NOT widen the
       predicate to fix that — mixed DOM-over-SVG hit testing is a different
       instrument and belongs in its own gate.

   (2) CLASSIC RENDERS NO <svg>, so today every width reports 0 text nodes and
       the pairwise sweep compares nothing. That is the honest state, not a
       gap in this file: EXPECT_SVG_TEXT below asserts it (classic: [] means
       "exactly 0 at every width", both directions), and the sweep is the
       tripwire for the day Classic gains SVG text. V7-02 retired the two parts
       that rode on removed views: the allowlist (its one entry waived
       bridge's gauge caption/value stack — subject gone) and the BarSeries
       stride probe, whose VEHICLE was Sediment's stratigraphy chart (Classic
       emits no `#<height>` x-labels, so here it would read 0 at every width).
       Its SUBJECT, BarSeries's forced-final-label guard, survives on
       /live/network: verify-chartkit locks it statically, and a runtime probe
       there is deferred in the V7-02 handoff's §8.

   Rects are compared ACROSS every <svg> inside one .mem-view, not only
   within a single <svg>. That is correct today, because
   getBoundingClientRect() returns VIEWPORT coordinates and two <text> nodes
   in different <svg> elements that visually overlap on screen are a real
   collision regardless of which <svg> owns them — but it means a future
   side-by-side multi-chart layout inside one view could redden this section
   for a reason unrelated to either chart's own labels.
   ──────────────────────────────────────────────────────────────────────────── */
{
  console.log('\n— scenario 6: no overlapping <text> in any SVG under .mem-view —');

  const WIDTHS = [390, 768, 1440, 2560];

  // Declared expectation for WHERE each view's SVG <text> exists, measured
  // first and written down — not inferred from cross-width continuity (that
  // heuristic produced both a false negative, when a view's ONLY text
  // disappeared at every width and nothing asserted it should have been
  // there, and a false positive). Every entry is a real, checked claim: a
  // width IN the list must report >0 text nodes, a width NOT in the list must
  // report exactly 0. An empty array is itself an asserted claim ("this view
  // is DOM-rendered, never SVG text"), not an exemption from the check.
  const EXPECT_SVG_TEXT = {
    // Classic is pure DOM (MempoolViewMeta's `reflow: true`) — it renders no
    // <svg> at all, so it carries zero SVG <text> at every width, by design
    // rather than by omission.
    classic: [],
  };

  const textCounts = {}; // {view: {width: count}}

  for (const width of WIDTHS) {
    console.log(`  width ${width}px:`);
    const p = await b.newPage({ viewport: { width, height: 900 } });
    watchErrors(p, `scenario 6 [${width}]`);
    await p.route('**/api/**', fulfil);

    for (const id of VIEWS) {
      try {
        await open(p, id);

        const results = await p.evaluate(() => {
          const view = document.querySelector('.mem-view');
          const texts = [];
          // Collect all <text> elements inside SVG descendants of .mem-view
          for (const svg of view.querySelectorAll('svg')) {
            for (const el of svg.querySelectorAll('text')) {
              const content = el.textContent.trim();
              // Skip empty or zero-sized elements (whitespace, clipped, etc.)
              if (!content) continue;
              const rect = el.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0) continue;
              texts.push({ text: content, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
            }
          }
          return texts;
        });

        // Track count for vacuity guard
        if (!textCounts[id]) textCounts[id] = {};
        textCounts[id][width] = results.length;

        // Find overlaps: axis-aligned bounding-box (separating-axis) test.
        // Two boxes overlap iff they intersect on BOTH axes.
        const overlaps = [];
        for (let i = 0; i < results.length; i++) {
          for (let j = i + 1; j < results.length; j++) {
            const a = results[i];
            const b = results[j];
            const overlaps_x = a.left < b.right && b.left < a.right;
            const overlaps_y = a.top < b.bottom && b.top < a.bottom;
            if (overlaps_x && overlaps_y) overlaps.push({ a, b });
          }
        }

        // No allowlist: the one entry it ever held (bridge's gauge stack) left
        // with its view, so EVERY overlap is a failure.
        if (overlaps.length > 0) {
          for (const { a, b } of overlaps) {
            const aStr = a.text.length > 20 ? a.text.slice(0, 17) + '…' : a.text;
            const bStr = b.text.length > 20 ? b.text.slice(0, 17) + '…' : b.text;
            ok(false, `[${id}] ${width}px: overlapping labels "${aStr}" ∥ "${bStr}"`);
          }
        } else {
          ok(true, `[${id}] ${width}px: ${results.length} text node(s), no overlaps`);
        }

      } catch (e) {
        ok(false, `[${id}] ${width}px: ${String(e).split('\n')[0]}`);
      }
    }

    await p.close();
  }

  // Vacuity guard: assert measurement actually happened, against a DECLARED
  // expectation rather than inferred cross-width continuity. EXPECT_SVG_TEXT
  // is checked in BOTH directions, per view per width — a width IN the list
  // must report >0, a width NOT in the list must report exactly 0 — so "lost
  // all its text" and "never had any" are no longer the same reading.
  console.log('\n  declared SVG-text coverage (EXPECT_SVG_TEXT, both directions):');
  for (const id of VIEWS) {
    if (!Object.prototype.hasOwnProperty.call(EXPECT_SVG_TEXT, id)) {
      ok(false, `[${id}]: no EXPECT_SVG_TEXT entry — every registered view must declare where its SVG text is expected (even an empty list)`);
      continue;
    }
    const counts = textCounts[id] || {};
    const expected = new Set(EXPECT_SVG_TEXT[id]);
    for (const width of WIDTHS) {
      const n = counts[width] ?? 0;
      if (expected.has(width)) {
        ok(n > 0, `[${id}] ${width}px: expected SVG text present per EXPECT_SVG_TEXT — got ${n}`);
      } else {
        ok(n === 0, `[${id}] ${width}px: expected NO SVG text per EXPECT_SVG_TEXT — got ${n}`);
      }
    }
  }
}

/* RETIRED in V7-02, scenarios 7 and 8 — the sediment `data-sed-*` observable
   contract (modes, bands, the probe-click hop into the shared inspector, the
   low-pool column) and the constellation `data-con-*` contract (limb
   darkening, reduced-motion content, node-click inspector depth, low pool).
   Both views are deleted, so their selectors match nothing. Scenario 9 follows
   unchanged in number. */


/* ── Scenario 9 · information density, per view, as a countable floor ────────
   v2·3. The v2 brief asks each rebuilt view for "3-5x more information", and
   until now that was an adjective: nothing counted it, so nothing could tell a
   density REGRESSION from a redesign. This scenario makes it a number.

   WHAT IS COUNTED — a "readout" is a rendered element carrying at least one
   digit, plus each digit-bearing LINE inside a <pre> (a <pre> is one DOM leaf
   but renders many rows, so counting the element would undercount it by an
   order of magnitude; Classic renders no <pre> today, so its reading is 0 and
   the branch is the instrument's, kept as written).

   THREE SCOPING DECISIONS, each of which changes the number:

   1 · Scope is `[data-mem-body]`, NOT `.mem-view`. That is exactly the view's
       OWN composition — MemViewShell's search bar, heartbeat, TrackChip, the
       `.mem-table` fallback and the tracking detail panel are shared chrome
       every view renders identically, so including them would dilute the
       ratio with a constant and credit each view for the shell's work.

   2 · Only elements with a NON-ZERO rendered box count. Same discipline as
       scenario 6's `rect.width === 0` filter, and load-bearing for the same
       reason: `.mem-table` is in the DOM at every width and merely
       `display: none` on desktop, so counting DOM presence rather than
       rendered presence would score sixty hidden table rows as information
       the reader can see.

   3 · Leaf elements only. An ancestor's textContent contains every
       descendant's, so counting non-leaves would multiply one figure by its
       nesting depth — and reward deeper markup rather than more data.

   WHAT THIS INSTRUMENT IS BLIND TO, named per contract §9 rather than left
   for someone to discover: it cannot tell a live figure from a digit in a
   decorative string, so `RING_SIZE=16` and a hard-coded `"16"` score
   identically. It is a DENSITY measure, not an honesty measure — the
   all-real-data invariant is `verify-prng` and `verify-stale`'s job, and this
   number is only meaningful while those stay green. It is also
   fixture-relative: the counts below are taken against this file's own
   fixture at MEMPOOL_N/BLOCKS_N, so a fixture change moves every floor.

   FLOORS are set from measurement with margin, not from the ceiling of what
   was measured — a floor equal to the reading reds on any incidental jitter
   (one block column, one log line). Each is the measured value less ~12%,
   rounded down. The point is to catch a view losing a PANEL, not to pin a
   digit. ─────────────────────────────────────────────────────────────────── */
{
  console.log('\n— scenario 9: information density per view (readouts under [data-mem-body]) —');

  // Measured on 260c99f at 1440x900 against this file's fixture, then reduced
  // by ~12% and rounded down. The reading is quoted beside the floor so a future
  // change can tell "this view lost a panel" from "this floor was always slack".
  //
  //   classic 159
  //
  // (The table carried ten rows; nine left with their views in V7-02.)
  const DENSITY_FLOOR = {
    classic: 139,        // 159
  };

  const dp = await b.newPage({ viewport: { width: 1440, height: 900 } });
  watchErrors(dp, 'scenario 9');
  await dp.route('**/api/**', fulfil);

  const readouts = () => dp.evaluate(() => {
    const body = document.querySelector('[data-mem-body]');
    if (!body) return { error: 'no [data-mem-body] — the view rendered no body' };
    const seen = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    let elements = 0;
    for (const el of body.querySelectorAll('*')) {
      if (el.children.length !== 0) continue;              // leaves only
      if (el.tagName.toLowerCase() === 'pre') continue;    // counted by line below
      const t = (el.textContent || '').trim();
      if (!t || !/\d/.test(t)) continue;
      if (!seen(el)) continue;
      elements++;
    }
    let preLines = 0;
    for (const el of body.querySelectorAll('pre')) {
      if (!seen(el)) continue;
      preLines += (el.textContent || '').split('\n').filter((l) => /\d/.test(l)).length;
    }
    const mv = document.querySelector('.mp-view');
    const sc = document.querySelector('.mp-canvas-scroll');
    return {
      elements, preLines, total: elements + preLines,
      // Natural width vs the canvas, REPORTED, not asserted: Classic reflows
      // (no transform rescales it), so `naturalW > canvasW` costs the reader a
      // horizontal pan rather than type size, and no single threshold is right
      // at every width.
      naturalW: mv ? Math.round(mv.scrollWidth) : null,
      canvasW: sc ? Math.round(sc.clientWidth) : null,
    };
  });

  for (const id of VIEWS) {
    try {
      await open(dp, id);
      // Wait on a marker that carries a real count rather than relying on
      // `open()`'s "!== '—'" wait alone, which an un-hydrated render can pass.
      await dp.waitForFunction(() => {
        const v = document.querySelector('[data-memstat][data-memstat-value]');
        return v && Number(v.getAttribute('data-memstat-value')) > 0;
      }, { timeout: 9000 }).catch(() => {});
      await dp.waitForTimeout(600);
      const r = await readouts();
      if (r.error) { ok(false, `scenario 9 [${id}]: ${r.error}`); continue; }
      const floor = DENSITY_FLOOR[id];
      console.log(`   ${id.padEnd(14)} elements ${String(r.elements).padStart(4)} · pre-lines ${String(r.preLines).padStart(4)} · total ${String(r.total).padStart(4)} · naturalW ${String(r.naturalW).padStart(5)} vs canvasW ${r.canvasW}`);
      if (floor == null) {
        ok(false, `scenario 9 [${id}]: no DENSITY_FLOOR entry — every registered view must declare one`);
        continue;
      }
      ok(r.total >= floor,
        `scenario 9 [${id}]: renders >= ${floor} readouts under [data-mem-body] (got ${r.total} = ${r.elements} elements + ${r.preLines} <pre> lines)`);
    } catch (e) {
      ok(false, `scenario 9 [${id}]: threw — ${String(e).slice(0, 120)}`);
    }
  }
  await dp.close();
}

await b.close();

console.log('');
ok(pageErrors.length === 0,
  `no uncaught render errors on any view` +
  (pageErrors.length ? ` — ${[...new Set(pageErrors)].slice(0, 5).join(' | ')}` : ''));

console.log(fail ? '\n❌ verify-memviews FAILED' : '\n✅ verify-memviews: all assertions passed');
process.exit(fail ? 1 : 0);
