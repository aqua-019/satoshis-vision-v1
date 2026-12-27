/**
 * app/scripts/ci-shards.mjs — single source of truth for CI hardening shards (V7-00b).
 *
 * Balances all 49 browser hardening gates (47 from `verify:e2e` plus the 2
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
 * those of run 51951201229, and shard 2's those of run 51985121665. What has a ~
 * was not measured there. A shard may take 460 s. With the Tree's gate and its row
 * in verify-vitals (XMRIRISH-20261226-58), 2 and 5 take a little more.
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

  // Shard 2 · ~470 s · verify-contrast ~130, verify-tor 90, verify-p-tree ~85, verify-mm-insp 83, verify-mm-list 82
  Object.freeze([
    'node verify-p-tree.mjs',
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

  // Shard 5 · ~480 s · verify-vitals ~153, verify-coldboot 107, verify-orb 64, verify-future 62; uploads .perf/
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
