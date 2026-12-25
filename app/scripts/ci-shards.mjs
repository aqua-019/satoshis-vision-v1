/**
 * app/scripts/ci-shards.mjs — single source of truth for CI hardening shards (V7-00b).
 *
 * Balances all 54 browser hardening gates (50 from `verify:e2e` plus the 4
 * standalone gates `verify-mobile`, `verify-perf`, `verify-tracking`,
 * `verify-memstats`) across 5 parallel shards so each
 * shard finishes in ~7m50s–8m20s on ubuntu-24.04 (including ~73s setup),
 * cutting the hardening wall clock from ~35m2s (run 49558857800) to ~9–11m.
 *
 * Placement invariants (asserted by app/verify-shards.mjs):
 *   - Every gate in `verify:e2e` + the 4 standalone gates appears exactly once,
 *     with arguments intact (`node verify-redirects.mjs --live`).
 *   - `verify:static` runs once, in STATIC_SHARD (shard 1).
 *   - `verify-vitals.mjs` and `verify-perf.mjs` run together in VITALS_SHARD
 *     (shard 5), with `verify-vitals.mjs` last; only shard 5 uploads
 *     `vitals-measurements` from `app/.perf/`.
 *   - The heaviest gates (`memviews` 206s, `tracking` 186s, `memphone` 170s,
 *     `hydrate` 169s, `coldboot` 105s, `vitals` 101s, `mobile` 95s, `nav` 87s
 *     in run 49558857800) are spread across distinct shards.
 */

export const STATIC_SHARD = 1;
export const VITALS_SHARD = 5;

export const CI_SHARDS = Object.freeze([
  // Shard 1 (~393s gates + ~4s verify:static = ~397s in run 49558857800, before
  // V7-02 retired verify-fit (~19s) and MM-1 added verify-mm here; ~352s in run
  // 51082485809, where verify-mm, with MM-2's checks in it, took 170s; ~457s and the
  // longest in run 51246140916, where it took 190s, before MM-4 moved verify-peers
  // (~29s) to shard 3 and brought verify-protocol (~13s) here; ~416s in run
  // 51338806500, before MM-5 brought verify-reduce (~40s) here and moved verify-site
  // (~12s) to shard 3; ~442s in run 51492613271, before MM-5b moved verify-memdetail
  // (~10s) here; ~462s and the longest in run 51581736996, before MM-5c moved
  // verify-memdetail (~9s) on to shard 2; ~439s in run 51631013222, before MM-6a moved
  // verify-protocol (~13s) on to shard 2; anchor now: verify-mm 176s)
  Object.freeze([
    'node verify-coldboot-live.mjs',
    'node verify-palette.mjs',
    'node verify-charts.mjs',
    'node verify-memviews.mjs',
    'node verify-mm.mjs',
    'node verify-glide.mjs',
    'node verify-memstats.mjs',
    'node verify-superstress.mjs',
    'node verify-explorer.mjs',
    'node verify-mine.mjs',
    'node verify-reduce.mjs',
    'node verify-terms.mjs',
    'node verify-thesis.mjs',
  ]),

  // Shard 2 (~401s gates in run 49558857800, anchor: verify-tracking 186s; ~187s in
  // run 51082485809, before MM-3 added verify-mm-list (~125s) here, the shard with
  // the most room: the longest of that run was shard 4 at ~416s; ~321s in run
  // 51246140916 and again the most room, before MM-4 added verify-mm-insp (~155s) and
  // moved verify-future and verify-protocol (~13s each) to shards 5 and 1; ~435s in run
  // 51338806500, and ~8s more with MM-5, whose cells its two mm gates load as well;
  // ~434s in run 51492613271 and the most room, before MM-5b added verify-mm-pics
  // (~35s) here and moved verify-memdetail (~10s) and verify-legality (~6s) to shards
  // 1 and 5; ~408s in run 51581736996 and the most room, before MM-5c moved
  // verify-degraded (~27s) and verify-memdetail (~9s) here; ~465s in run 51631013222,
  // before MM-6a let the parts of verify-mm-list and verify-mm-insp run side by side,
  // which took ~45s out of the three mm gates with its own checks in them, and moved
  // verify-resilience-dom (~24s), verify-protocol (~13s) and verify-govern (~8s) here)
  Object.freeze([
    'node verify-memdetail.mjs',
    'node verify-degraded.mjs',
    'node verify-tor.mjs',
    'node verify-releases-dom.mjs',
    'node verify-tracking.mjs',
    'node verify-mm-list.mjs',
    'node verify-mm-insp.mjs',
    'node verify-mm-pics.mjs',
    'node verify-contrast.mjs',
    'node verify-roles.mjs',
    'node verify-nojs.mjs',
    'node verify-redirects.mjs --live',
    'node verify-allreal-dom.mjs',
    'node verify-protocol.mjs',
    'node verify-govern.mjs',
    'node verify-resilience-dom.mjs',
  ]),

  // Shard 3 (~401s gates, and ~401s in run 51246140916, before MM-4 moved verify-peers
  // (~29s) here; ~435s in run 51338806500, before MM-5 moved verify-site (~12s) here;
  // ~461s and the longest in run 51492613271, before MM-5b moved verify-failure (~10s)
  // to shard 4; ~459s in run 51581736996 and ~455s in run 51631013222; anchors:
  // verify-memphone 182s, verify-nav 92s)
  Object.freeze([
    'node verify-memphone.mjs',
    'node verify-nav.mjs',
    'node verify-shell.mjs',
    'node verify-markets-dom.mjs',
    'node verify-nodes-dom.mjs',
    'node verify-peers.mjs',
    'node verify-site.mjs',
    'node verify-ground.mjs',
    'node verify-motion.mjs',
  ]),

  // Shard 4 (~416s gates; ~407s in run 51338806500 and the most room, before MM-5 added
  // verify-mm-cells (~80s) here and moved verify-reduce (~40s) and verify-csp-dom (~10s)
  // to shards 1 and 5; ~445s in run 51492613271, before MM-5b moved verify-failure
  // (~10s) here; ~429s in run 51581736996, where verify-mm-cells took 61s, before the fee
  // weather's checks of MM-5c came into it (~+44s) and verify-degraded (~27s) went to
  // shard 2; ~484s and the longest in run 51631013222, where verify-mm-cells took 126s,
  // before MM-6a's checks of the streaks on a phone came into it (~+40s) and moved
  // verify-resilience-dom (~24s) and verify-govern (~8s) to shard 2, and verify-failure
  // (~10s) and verify-discrete (~5s) to shard 5; anchors: verify-hydrate 172s, verify-mm-cells,
  // verify-mobile 95s)
  Object.freeze([
    'node verify-hydrate.mjs',
    'node verify-mobile.mjs',
    'node verify-origins.mjs',
    'node verify-mm-cells.mjs',
    'node verify-stream.mjs',
  ]),

  // Shard 5 (~409s gates, and ~425s in run 51246140916, before MM-4 moved verify-future
  // (~13s) here; ~429s in run 51338806500, before MM-5 moved verify-csp-dom (~10s) here;
  // ~447s in run 51492613271, before MM-5b moved verify-legality (~6s) here; ~441s in run
  // 51581736996 and ~438s in run 51631013222, before MM-6a moved verify-failure (~10s) and
  // verify-discrete (~5s) here;
  // anchors: verify-coldboot 105s, verify-vitals 101s + verify-perf 44s; uploads .perf/)
  Object.freeze([
    'node verify-coldboot.mjs',
    'node verify-orb.mjs',
    'node verify-tiers-dom.mjs',
    'node verify-future.mjs',
    'node verify-csp-dom.mjs',
    'node verify-legality.mjs',
    'node verify-discrete.mjs',
    'node verify-failure.mjs',
    'node verify-cls.mjs',
    'node verify-perf.mjs',
    'node verify-vitals.mjs',
  ]),
]);
