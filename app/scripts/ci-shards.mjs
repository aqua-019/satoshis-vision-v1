/**
 * app/scripts/ci-shards.mjs — single source of truth for CI hardening shards (V7-00b).
 *
 * Balances all 48 browser hardening gates (46 from `verify:e2e` plus the 2
 * standalone gates `verify-mobile` and `verify-perf`) across 5 parallel shards,
 * so that each one takes about the same time.
 *
 * Placement invariants (asserted by app/verify-shards.mjs):
 *   - Every gate in `verify:e2e` + the 2 standalone gates appears exactly once,
 *     with arguments intact (`node verify-redirects.mjs --live`).
 *   - `verify:static` runs once, in STATIC_SHARD (shard 1).
 *   - `verify-vitals.mjs` and `verify-perf.mjs` run together in VITALS_SHARD
 *     (shard 5), with `verify-vitals.mjs` last; only shard 5 uploads
 *     `vitals-measurements` from `app/.perf/`.
 *   - Five of the longest gates, one for each shard, are never together: `mm`,
 *     `mm-insp`, `cls`, `hydrate`, `coldboot`.
 *
 * The seconds below are of the gates alone, without the ~75 s of setup. They are
 * those of run 51951201229, and ~175 for verify-contrast, which measures every
 * page since XMRIRISH-20261225-51. A shard may take 460 s.
 */

export const STATIC_SHARD = 1;
export const VITALS_SHARD = 5;

export const CI_SHARDS = Object.freeze([
  // Shard 1 · ~444 s, and ~10 s of verify:static · verify-mm 166, verify-mobile 99
  Object.freeze([
    'node verify-coldboot-live.mjs',
    'node verify-palette.mjs',
    'node verify-charts.mjs',
    'node verify-mm.mjs',
    'node verify-superstress.mjs',
    'node verify-explorer.mjs',
    'node verify-mine.mjs',
    'node verify-reduce.mjs',
    'node verify-terms.mjs',
    'node verify-thesis.mjs',
    'node verify-degraded.mjs',
    'node verify-mobile.mjs',
  ]),

  // Shard 2 · ~451 s · verify-contrast ~175, verify-mm-insp 96, verify-mm-list 91, verify-tor 89
  Object.freeze([
    'node verify-tor.mjs',
    'node verify-mm-list.mjs',
    'node verify-mm-insp.mjs',
    'node verify-contrast.mjs',
  ]),

  // Shard 3 · ~451 s · verify-cls 134, verify-nav 101
  Object.freeze([
    'node verify-nav.mjs',
    'node verify-shell.mjs',
    'node verify-markets-dom.mjs',
    'node verify-nodes-dom.mjs',
    'node verify-peers.mjs',
    'node verify-site.mjs',
    'node verify-ground.mjs',
    'node verify-motion.mjs',
    'node verify-roles.mjs',
    'node verify-nojs.mjs',
    'node verify-redirects.mjs --live',
    'node verify-govern.mjs',
    'node verify-csp-dom.mjs',
    'node verify-cls.mjs',
  ]),

  // Shard 4 · ~451 s · verify-hydrate 208, verify-mm-cells 113
  Object.freeze([
    'node verify-hydrate.mjs',
    'node verify-origins.mjs',
    'node verify-mm-cells.mjs',
    'node verify-mm-pics.mjs',
    'node verify-stream.mjs',
    'node verify-releases-dom.mjs',
    'node verify-resilience-dom.mjs',
    'node verify-tiers-dom.mjs',
    'node verify-protocol.mjs',
  ]),

  // Shard 5 · ~454 s · verify-vitals 127, verify-coldboot 107, verify-orb 64, verify-future 62; uploads .perf/
  Object.freeze([
    'node verify-coldboot.mjs',
    'node verify-orb.mjs',
    'node verify-future.mjs',
    'node verify-legality.mjs',
    'node verify-discrete.mjs',
    'node verify-failure.mjs',
    'node verify-allreal-dom.mjs',
    'node verify-perf.mjs',
    'node verify-vitals.mjs',
  ]),
]);
