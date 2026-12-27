// verify-tiers-dom.mjs — DOM gate for v6.0.6 "TIERED POLLING".
//
// Drives the BUILT app (vite preview @ :4173) with the network mocked at the
// page level and every /api request counted, proving the five behaviours the
// tiering exists for:
//
//   A. cadence      — the fast endpoints poll ~5× more often than the chain
//      endpoints, and NO endpoint polls faster than its own tier. Pre-v6.0.6 a
//      single 2.5s interval hit all five endpoints at the same rate.
//   B. tip watch    — while the chain tip is STILL, /api/xmr/network and
//      /api/xmr/blocks are not re-fetched on every chain tick; when the tip
//      MOVES they are re-fetched immediately.
//   C. visibility   — hiding the tab stops polling entirely; revealing it
//      resumes with an immediate catch-up tick.
//   D. degrade      — with every route dead, last-good values stay on screen
//      behind a STALE indicator (no blanking, no invented numbers).
//   E. late list    — a block list that is behind the height is asked for again
//      at the next height check, until it holds the new block (S-06 / I-09).
//
// Cadence is asserted as a RATIO, not wall-clock counts, so the gate isn't
// flaky under CI load. Tiers are compressed via the documented
// window.__XMR_TIER_MS__ override so the run takes seconds, not minutes.
//
// Run: npm run build && (node scripts/serve-dist.mjs &) && npm run wait-preview \
//      && node verify-tiers-dom.mjs
//      (serve-dist, NOT `vite preview`: preview falls back to index.html for
//       every path, which would serve the "/" prerender everywhere and let a
//       broken prerender pass unnoticed. Same reason ci.yml uses it.)
import { chromium, webkit } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';
import { oldPage } from './scripts/folders.mjs';

const base = 'http://localhost:4173';
/** The polling belongs to the site, so A to C ask it of a page that no folder will take the place of, and D of another. */
const PAGE = '/future';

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

/* ── fixtures (shapes mirror the real /api responses; see data/map.ts) ── */
const H = 3_700_123;
const nowSec = Math.floor(Date.now() / 1000);
const hex = (c) => c.repeat(64);

let tipHeight = H - 1;            // moved by scenario B
const FIX = {
  network: {
    height: H, difficulty: 7.7e11, hashrate_ghs: 6.42, tx_pool_size: 2,
    tx_count_total: 61_236_904, block_weight_limit: 600000, block_weight_median: 300000,
    target_seconds: 120, top_block_hash: hex('b'), alt_blocks_count: 1,
    version: '0.18.3.4', major_version: 16, fee_tiers: [20000, 80000, 320000, 4000000],
    randomx_seed_hash: hex('c'), database_size: 284_500_000_000, synchronized: true,
    nettype: 'mainnet', adjusted_time: nowSec,
  },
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

/** Classify a request URL into the tier bucket it belongs to. */
function bucket(url) {
  if (url.includes('/api/xmr/tip')) return 'tip';
  /* BEFORE the bare `network` arm, and the order is the whole point.
     `/api/xmr/network/difficulty` CONTAINS `/api/xmr/network`, so a
     substring test classified p3·14b's D0828 seed as a chain-tier
     /network pull. §B then read "2 network vs 2 tip" and reported that
     a still tip was re-pulling /network on every tick — a tip-gating
     regression that does not exist. Measured: the clean tree at 7589c50
     reads "1 network vs 2 tip", the branch reads 2, and the difference is
     one seed request to a DIFFERENT endpoint.
     Third instance of this exact shape in this repo: `verify-failure`'s
     router had `sub.startsWith('network')` for the same reason, and a
     search for `verify-perf` once matched another gate, whose name began so.
     A prefix test over a namespace that grows sub-paths is a trap the
     moment someone adds one. */
  if (url.includes('/api/xmr/network/difficulty')) return 'history';
  if (url.includes('/api/xmr/network/hashrate')) return 'history';
  if (url.includes('/api/xmr/network')) return 'network';
  if (url.includes('/api/xmr/blocks')) return 'blocks';
  if (url.includes('/api/xmr/fees')) return 'fees';
  if (url.includes('/api/xmr/mempool')) return 'mempool';
  if (url.includes('/api/coingecko')) return 'coingecko';
  // v6.1.7: api/monero.js was deleted; this classifier must remain to assert it
  // stays deleted — if this line vanishes, the negative assertion at :144 becomes
  // vacuous and silent.
  if (url.includes('/api/monero')) return 'monero';
  return 'other';
}

/* Real cadence is 3s / 15s / 60s. Compressed 10× here; the RATIOS are what the
   assertions check, so the behaviour under test is unchanged. */
const TEST_TIERS = { fast: 300, chain: 1500, market: 6000 };

async function setup({ count = true, tiers = TEST_TIERS, tip = () => tipHeight, network = () => FIX.network, blocks = () => FIX.blocks } = {}) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addInitScript((t) => { window.__XMR_TIER_MS__ = t; }, tiers);
  const hits = {};
  let dead = false;
  await p.route('**/api/**', (route) => {
    const url = route.request().url();
    const k = bucket(url);
    if (count) hits[k] = (hits[k] || 0) + 1;
    if (dead) return route.abort();
    const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (k === 'network') return json(network());
    if (k === 'tip') return json({ height: tip(), target: 120, difficulty: FIX.network.difficulty });
    if (k === 'fees') return json({ tiers: FIX.network.fee_tiers });
    if (k === 'mempool') return json(FIX.mempool);
    if (k === 'blocks') return json(blocks());
    if (k === 'coingecko') {
      if (url.includes('simple%2Fprice') || url.includes('simple/price')) return json(FIX.price);
      return route.abort();
    }
    return route.abort();
  });
  return { p, hits, kill: () => { dead = true; }, revive: () => { dead = false; } };
}

/* ── Scenario A: tier cadence ─────────────────────────────────────────── */
{
  tipHeight = H - 1;
  const { p, hits } = await setup();
  await p.goto(base + PAGE, { waitUntil: 'load' });
  await p.waitForTimeout(3000); // ~10 fast ticks, ~2 chain ticks at compressed rates

  const fast = (hits.mempool || 0);
  const chain = (hits.tip || 0);
  console.log('  hits:', JSON.stringify(hits));

  ok(fast >= 5, `A: fast tier polled the mempool repeatedly (${fast} hits)`);
  ok(chain >= 1, `A: chain tier polled the tip watch (${chain} hits)`);
  ok(fast > chain, `A: fast tier out-polls the chain tier (${fast} > ${chain})`);
  // The whole point: mempool must NOT be pinned to the chain cadence any more.
  ok(fast >= chain * 2, `A: fast:chain ratio reflects the tier split (${fast}:${chain})`);
  // Market is the slowest tier — at 6s compressed it can only have fired once.
  ok((hits.coingecko || 0) <= 2, `A: market tier is the slowest (${hits.coingecko || 0} hits)`);
  // v6.0.6 dropped the uncacheable POST /api/monero from the client entirely.
  ok(!hits.monero, `A: the client no longer calls POST /api/monero (${hits.monero || 0} hits)`);
  await p.close();
}

/* ── Scenario B: the tip watch gates the expensive chain pull ─────────── */
{
  tipHeight = H - 1;
  const { p, hits } = await setup();
  await p.goto(base + PAGE, { waitUntil: 'load' });
  await p.waitForTimeout(2500);

  const tipsBefore = hits.tip || 0;
  const netBefore = hits.network || 0;
  ok(tipsBefore >= 2, `B: tip was polled ${tipsBefore}× while the chain was still`);
  ok(netBefore < tipsBefore, `B: a STILL tip does not re-pull /network every chain tick (${netBefore} network vs ${tipsBefore} tip)`);

  // Move the tip → the next chain tick must pull network + blocks immediately.
  tipHeight = H;
  await p.waitForTimeout(2000);
  ok((hits.network || 0) > netBefore,
    `B: a MOVED tip triggers an immediate /network re-pull (${netBefore} → ${hits.network || 0})`);
  ok((hits.blocks || 0) > 1,
    `B: a MOVED tip triggers a /blocks re-pull (${hits.blocks || 0} total)`);
  await p.close();
}

/* ── Scenario C: hidden tab stops polling, reveal resumes ─────────────── */
{
  tipHeight = H - 1;
  const { p, hits } = await setup();
  await p.goto(base + PAGE, { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  const beforeHide = hits.mempool || 0;
  ok(beforeHide > 0, `C: polling is running while visible (${beforeHide} mempool hits)`);

  // Emulating "hidden" makes document.visibilityState === 'hidden' and fires
  // visibilitychange, which is exactly what usePolling listens for.
  await p.emulateMedia({ media: 'screen' });
  await p.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForTimeout(1500); // would be ~5 fast ticks if polling continued
  const afterHide = hits.mempool || 0;
  const whileHidden = afterHide - beforeHide;
  ok(whileHidden <= 1, `C: hidden tab stops polling (${whileHidden} extra hits over 1.5s)`);

  await p.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForTimeout(400);
  ok((hits.mempool || 0) > afterHide, `C: revealing the tab fires an immediate catch-up tick`);
  await p.close();
}

/* ── Scenario D: total outage keeps last-good values behind STALE ─────── */
{
  tipHeight = H - 1;
  const { p, kill } = await setup({ count: false });
  // the height is what it follows, and of the pages that stay only the Mempool prints it
  await p.goto(base + '/live/mempool', { waitUntil: 'load' });
  await p.waitForFunction((h) => document.body.innerText.includes(h), H.toLocaleString('en-US'), { timeout: 8000 })
    .catch(() => {});
  let body = await p.evaluate(() => document.body.innerText);
  ok(body.includes(H.toLocaleString('en-US')), 'D: fixture height renders while live');

  kill();
  await p.waitForFunction(() => /STALE/i.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
  body = await p.evaluate(() => document.body.innerText);
  ok(/STALE/i.test(body), 'D: repeated failures raise the STALE indicator');
  ok(body.includes(H.toLocaleString('en-US')), 'D: last-good height is RETAINED (no blanking, no invention)');
  ok(!/\$0\.00/.test(body) && !body.includes('NaN'), 'D: no fabricated zeros or NaN while stale');
  await p.close();
}

/* ── Scenario E: the block list is behind the height ──────────────────────
   /tip and /blocks are cached apart and can come from different nodes, so the
   list pulled on a height change can still lack the new block. Marking the
   height as handled anyway left the block off the page for up to five minutes.
   Every number here is a count of requests, so a slow runner cannot move it. */
{
  const showsBlock = (p, h, timeout) => p.waitForFunction((t) =>
    !!document.querySelector(`[aria-label^="Block ${t},"]`)
      || [...document.querySelectorAll('.table-scroll span.acc')].some((e) => e.textContent === t),
  h.toLocaleString('en-US'), { timeout }).then(() => true, () => false);

  // Wait for a number of height checks, not for a time.
  const untilChecks = async (p, hits, n) => { for (let i = 0; i < 100 && hits.tip < n; i++) await p.waitForTimeout(100); };

  const lateList = async (path, behind) => {
    let moved = false, served = 0, checksAtLast = 0, checksUntilAsked = null;
    const page = await setup({
      tiers: { ...TEST_TIERS, chain: 400 },
      tip: () => (moved ? H + 1 : H),
      network: () => ({ ...FIX.network, height: moved ? H + 2 : H + 1 }),
      blocks: () => {
        if (!moved) return FIX.blocks;
        if (served < behind) { served++; checksAtLast = page.hits.tip; return FIX.blocks; }
        checksUntilAsked ??= page.hits.tip - checksAtLast;
        return [{ ...FIX.blocks[0], height: H + 1 }, ...FIX.blocks];
      },
    });
    const { p, hits } = page;
    await p.goto(base + path, { waitUntil: 'load' });
    const before = await showsBlock(p, H, 15000) && !(await showsBlock(p, H + 1, 1));
    moved = true;
    return { p, hits, before, from: { tip: hits.tip, blocks: hits.blocks }, asked: () => checksUntilAsked };
  };

  const caughtUp = async (path, behind) => {
    const { p, hits, before, from, asked } = await lateList(path, behind);
    const shown = await showsBlock(p, H + 1, 8000);
    const pulls = hits.blocks - from.blocks;
    ok(before && asked() === 1,
      `E: ${path}, list ${behind} request(s) behind — asked for again at the first height check after it holds the block (${asked() ?? 'never'})`);
    ok(before && shown && pulls === behind + 1,
      `E: ${path}, list ${behind} request(s) behind — the new block is on the page after ${pulls} pull(s), one a check`);
    const checks = hits.tip, quiet = hits.blocks;
    await untilChecks(p, hits, checks + 3);
    ok(shown && hits.tip - checks >= 3 && hits.blocks === quiet,
      `E: ${path}, once the list has caught up a still height costs no pull (${hits.blocks - quiet} over ${hits.tip - checks} checks)`);
    await p.close();
  };

  const neverCatchesUp = async (path) => {
    const { p, hits, before, from } = await lateList(path, Infinity);
    await untilChecks(p, hits, from.tip + 6);
    const checks = hits.tip - from.tip, pulls = hits.blocks - from.blocks;
    /* The source tags say "stale" once a feed that had answered is marked as failed.
       Not the footer, which hears /network only, and not the word anywhere on the
       page: this one carries it at all times. */
    const marks = await p.evaluate(() => ({ tags: document.querySelectorAll('.prov-tag').length, failed: document.querySelectorAll('.prov-fresh--stale').length,
      samples: document.body.textContent.match(/Hashrate · session · (\d+) sample/i)?.[1] }));
    ok(before && checks >= 6 && pulls >= 2 && pulls <= checks,
      `E: ${path}, a list that never holds the block costs at most one pull a check (${pulls} pulls, ${checks} checks)`);
    ok(marks.tags > 0 && marks.failed === 0,
      `E: ${path}, and no feed is marked as failed for it (${marks.failed} of ${marks.tags} source tags)`);
    ok(before && pulls >= 2 && marks.samples === '2',
      `E: ${path}, and the hashrate chart gets one sample a height, not one a pull (${marks.samples} for 2 heights and ${pulls + 1} pulls)`);
    await p.close();
  };

  const network = oldPage('/live/network', 'E: this page catches up with a late list too, and one that never does costs one pull a check, marks no feed and gives the hashrate chart no sample');
  await Promise.all([caughtUp('/live/mempool', 1), caughtUp(network ? '/live/network' : '/live/mempool', 4), network && neverCatchesUp('/live/network')]);
}

await b.close();
console.log(fail ? '\n❌ verify-tiers-dom FAILED' : '\n✅ verify-tiers-dom: all assertions passed');
process.exit(fail ? 1 : 0);
