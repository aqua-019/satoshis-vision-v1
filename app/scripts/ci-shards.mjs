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
 *     `mm-insp`, `cls`, `hydrate`, `vitals`.
 *
 * The seconds below are of the gates alone, without the ~75 s of setup. They are
 * those of run 51985121665, and for the gates that XMRIRISH-20261226-57 made new or
 * longer with the new Home, what they take in a container, scaled to that: vitals
 * ~195, cls ~149, boot-picture ~55, coldboot ~45, landing ~10. A shard may take 460 s.
 */

export const STATIC_SHARD = 1;
export const VITALS_SHARD = 5;

export const CI_SHARDS = Object.freeze([
  // Shard 1 · ~436 s, and ~10 s of verify:static · verify-mm 166, verify-mobile 99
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
    'node verify-degraded.mjs',
    'node verify-mobile.mjs',
  ]),

  // Shard 2 · ~453 s · verify-contrast 126, verify-tor 90, verify-mm-insp 83, verify-mm-list 82
  Object.freeze([
    'node verify-tor.mjs',
    'node verify-mm-list.mjs',
    'node verify-mm-insp.mjs',
    'node verify-contrast.mjs',
    'node verify-tiers-dom.mjs',
    'node verify-boot-picture.mjs',
  ]),

  // Shard 3 · ~457 s · verify-cls ~149, verify-nav 101
  Object.freeze([
    'node verify-nav.mjs',
    'node verify-shell.mjs',
    'node verify-markets-dom.mjs',
    'node verify-peers.mjs',
    'node verify-site.mjs',
    'node verify-thesis.mjs',
    'node verify-ground.mjs',
    'node verify-motion.mjs',
    'node verify-roles.mjs',
    'node verify-nojs.mjs',
    'node verify-redirects.mjs --live',
    'node verify-govern.mjs',
    'node verify-csp-dom.mjs',
    'node verify-cls.mjs',
  ]),

  // Shard 4 · ~456 s · verify-hydrate ~220, verify-mm-cells 126
  Object.freeze([
    'node verify-hydrate.mjs',
    'node verify-origins.mjs',
    'node verify-mm-cells.mjs',
    'node verify-mm-pics.mjs',
    'node verify-stream.mjs',
    'node verify-releases-dom.mjs',
    'node verify-resilience-dom.mjs',
    'node verify-protocol.mjs',
  ]),

  // Shard 5 · ~454 s · verify-vitals ~195, verify-future 95; uploads .perf/
  Object.freeze([
    'node verify-coldboot.mjs',
    'node verify-landing.mjs',
    'node verify-future.mjs',
    'node verify-nodes-dom.mjs',
    'node verify-legality.mjs',
    'node verify-discrete.mjs',
    'node verify-failure.mjs',
    'node verify-allreal-dom.mjs',
    'node verify-perf.mjs',
    'node verify-vitals.mjs',
  ]),
]);
