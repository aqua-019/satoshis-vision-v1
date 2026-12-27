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
 * The seconds below are of the gates alone, without the ~60 s of setup. They are
 * those of run 52127765948, the first with all pages of V7 in it, and for verify-nav and
 * verify-allreal-dom, which have waited for less since then, about what they took before.
 * There are five of these shards, and each takes about nine minutes. One of the pages may take 460 s.
 *
 * The gates of the pages in folders (app/src/v7/<id>), and the Tree's, are in no list: any file app/verify-p-<name>.mjs
 * runs in one more shard after these five, and in two or more when it takes longer than a shard may.
 * Such a file says how long it runs in CI, in a line of its own: `// ci-seconds: 40`. With them run the
 * calls of verify-stage.mjs: one for the engine, and one for each folder. And verify-p-sim.mjs is called once
 * for each simulator and once for the frame, because two pictures that move at once are too much for a runner.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FOLDERS, SIMULATORS } from './folders.mjs';

export const STATIC_SHARD = 1;
export const VITALS_SHARD = 5;

export const CI_SHARDS = Object.freeze([
  // Shard 1 · ~495 s, and ~10 s of verify:static · verify-mm 164, verify-mobile 163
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

  // Shard 2 · ~506 s · verify-contrast 147, verify-tor 91, verify-boot-picture 85, verify-mm-insp 84, verify-mm-list 82
  Object.freeze([
    'node verify-tor.mjs',
    'node verify-mm-list.mjs',
    'node verify-mm-insp.mjs',
    'node verify-contrast.mjs',
    'node verify-tiers-dom.mjs',
    'node verify-boot-picture.mjs',
  ]),

  // Shard 3 · ~520 s · verify-cls 154, verify-nav ~150
  Object.freeze([
    'node verify-nav.mjs',
    'node verify-shell.mjs',
    'node verify-markets-dom.mjs',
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

  // Shard 4 · ~533 s · verify-hydrate 171, verify-mm-cells 111
  Object.freeze([
    'node verify-hydrate.mjs',
    'node verify-origins.mjs',
    'node verify-mm-cells.mjs',
    'node verify-mm-pics.mjs',
    'node verify-stream.mjs',
    'node verify-releases-dom.mjs',
    'node verify-resilience-dom.mjs',
    'node verify-protocol.mjs',
    'node verify-future.mjs',
    'node verify-thesis.mjs',
  ]),

  // Shard 5 · ~519 s · verify-vitals 197, verify-legality 107; uploads .perf/
  Object.freeze([
    'node verify-coldboot.mjs',
    'node verify-landing.mjs',
    'node verify-nodes-dom.mjs',
    'node verify-legality.mjs',
    'node verify-discrete.mjs',
    'node verify-failure.mjs',
    'node verify-allreal-dom.mjs',
    'node verify-perf.mjs',
    'node verify-vitals.mjs',
  ]),
]);

export const SHARD_LIMIT_S = 460;
const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** What a gate says it takes, or 90 if it does not say. */
export const secondsOf = (source, none = 90) => Number(/^\/\/ ci-seconds: (\d+)$/m.exec(source)?.[1] ?? none);

/** The gate that is called by more than its name. */
const SIM_GATE = 'verify-p-sim.mjs';

/** The gates of pages in folders, by their names alone. */
export const pageGates = (files, read) => files.filter((f) => /^verify-p-.+\.mjs$/.test(f) && f !== SIM_GATE).sort()
  .map((f) => ({ cmd: `node ${f}`, s: secondsOf(read(f)) }));

/** What verify-stage takes in CI, in seconds: for the engine with the probe, and for one folder. */
const ENGINE_S = 150, FOLDER_S = 52;

/** It looks at the engine and at every folder, each in a call of its own. */
export const stageGates = (ids) => ['engine', ...ids].map((id) => ({ cmd: `node verify-stage.mjs ${id}`, s: id === 'engine' ? ENGINE_S : FOLDER_S }));

/** Every simulator by itself, and what they share. What a call takes stands in the gate, or in the simulator's own check.mjs if it takes much longer. */
export const simGates = (sims, read) => ['frame', ...sims].map((p) => ({ cmd: `node ${SIM_GATE} ${p}`, s: secondsOf(p === 'frame' ? '' : read(p), secondsOf(read())) }));

/** As few shards as hold them, the longest gate first into the shard with the most room. One that is above the limit has a shard to itself. */
export function pack(gates) {
  const limit = Math.max(SHARD_LIMIT_S, ...gates.map((g) => g.s));
  for (let n = 0; ; n++) {
    const shards = Array.from({ length: n }, () => ({ s: 0, cmds: [] }));
    for (const g of [...gates].sort((a, b) => b.s - a.s)) {
      const to = shards.reduce((a, b) => (b.s < a.s ? b : a), { s: Infinity, cmds: [] });
      to.s += g.s;
      to.cmds.push(g.cmd);
    }
    if (shards.flatMap((b) => b.cmds).length === gates.length && shards.every((b) => b.s <= limit)) return shards;
  }
}

const text = (f) => (existsSync(join(APP, f)) ? readFileSync(join(APP, f), 'utf8') : '');
export const PAGE_SHARDS = pack([
  ...pageGates(readdirSync(APP), text),
  ...stageGates(FOLDERS.map((f) => f.id)),
  ...simGates(SIMULATORS.map((s) => s.p), (p) => text(p ? `src/v7/sim/${p}/check.mjs` : SIM_GATE)),
]);

/** All that CI runs, one list for each runner. */
export const SHARDS = [...CI_SHARDS, ...PAGE_SHARDS.map((b) => b.cmds)];

// the job `plan` of ci.yml runs this file for the numbers of the shards
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`shards=${JSON.stringify(SHARDS.map((_, i) => i + 1))}`);
