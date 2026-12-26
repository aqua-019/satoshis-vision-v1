#!/usr/bin/env node
/**
 * app/verify-shards.mjs — static gate pinning CI shard coverage (V7-00b §3.8).
 *
 * Ensures that sharding CI's hardening job cannot silently drop a gate, lose
 * a CLI flag (such as `verify-redirects.mjs --live`), duplicate a gate, point
 * to a missing script, separate `verify-vitals` from `verify-perf`, or drift
 * from `.github/workflows/ci.yml`. And that `scripts/verify-all.mjs` names every
 * gate in `api/_tests/` (XMRIRISH-20261224-41).
 *
 * Wired into `npm run verify:static`. Offline, no browser.
 * Run: node verify-shards.mjs
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeReporter } from './verify-reporter.mjs';
import { CI_SHARDS, STATIC_SHARD, VITALS_SHARD } from './scripts/ci-shards.mjs';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(APP_DIR, '..');
const R = makeReporter('verify-shards');

const EXTRA_SCRIPTS = [
  'verify:mobile',
  'verify:perf-runtime',
];

/** One of the longest gates for each shard: two of them together would make it the last to finish. */
const ANCHORS = [
  'node verify-mm.mjs',
  'node verify-mm-insp.mjs',
  'node verify-cls.mjs',
  'node verify-hydrate.mjs',
  'node verify-vitals.mjs',
];

function normalizeCmd(cmd) {
  return String(cmd).trim().replace(/\s+/g, ' ');
}

function expectedInvocationsFromPkg(pkg) {
  const e2e = String(pkg.scripts?.['verify:e2e'] || '')
    .split('&&')
    .map(normalizeCmd)
    .filter(Boolean);
  const extras = EXTRA_SCRIPTS.map((name) => normalizeCmd(pkg.scripts?.[name] || '')).filter(Boolean);
  return [...e2e, ...extras];
}

export function auditShards({ shards, expectedInvocations, appDir, vitalsShard = VITALS_SHARD }) {
  const seen = new Map();
  const duplicates = [];
  const invalidFormat = [];
  const missingFiles = [];
  const emptyShards = [];
  const flat = [];

  shards.forEach((shard, idx) => {
    if (!Array.isArray(shard) || shard.length === 0) {
      emptyShards.push(idx + 1);
      return;
    }
    for (const raw of shard) {
      const cmd = normalizeCmd(raw);
      flat.push(cmd);
      const tokens = cmd.split(' ');
      if (tokens[0] !== 'node' || !tokens[1] || !tokens[1].endsWith('.mjs')) {
        invalidFormat.push(cmd);
      } else if (!existsSync(join(appDir, tokens[1]))) {
        missingFiles.push(tokens[1]);
      }
      if (seen.has(cmd)) {
        duplicates.push(`${cmd} (shards ${seen.get(cmd)} & ${idx + 1})`);
      } else {
        seen.set(cmd, idx + 1);
      }
    }
  });

  const expectedSet = new Set(expectedInvocations.map(normalizeCmd));
  const actualSet = new Set(flat);
  const missing = [...expectedSet].filter((c) => !actualSet.has(c));
  const extra = [...actualSet].filter((c) => !expectedSet.has(c));

  const vitalsList = (shards[vitalsShard - 1] || []).map(normalizeCmd);
  const vitalsPerfPaired =
    vitalsList.includes('node verify-vitals.mjs') &&
    vitalsList.includes('node verify-perf.mjs');
  const vitalsLast = vitalsList[vitalsList.length - 1] === 'node verify-vitals.mjs';

  const anchorShards = ANCHORS.map((g) => seen.get(g)).filter(Boolean);
  const anchorsApart = anchorShards.length === ANCHORS.length && new Set(anchorShards).size === ANCHORS.length;

  const ok =
    emptyShards.length === 0 &&
    invalidFormat.length === 0 &&
    missingFiles.length === 0 &&
    duplicates.length === 0 &&
    missing.length === 0 &&
    extra.length === 0 &&
    vitalsPerfPaired &&
    vitalsLast &&
    anchorsApart;

  return {
    ok,
    totalActual: flat.length,
    totalExpected: expectedInvocations.length,
    emptyShards,
    invalidFormat,
    missingFiles,
    duplicates,
    missing,
    extra,
    vitalsPerfPaired,
    vitalsLast,
    anchorsApart,
  };
}

// ── §1 · shard inventory equals verify:e2e + 2 standalone gates ──────────
R.group('§1 · shard lists cover verify:e2e + 2 standalone gates with exact args');
const pkg = JSON.parse(readFileSync(join(APP_DIR, 'package.json'), 'utf8'));
const expected = expectedInvocationsFromPkg(pkg);
const res = auditShards({ shards: CI_SHARDS, expectedInvocations: expected, appDir: APP_DIR, vitalsShard: VITALS_SHARD });

R.ok(CI_SHARDS.length >= 4 && CI_SHARDS.length <= 5,
  `shard count is 4 or 5 (got ${CI_SHARDS.length})`);
// The floor sits ON the measured inventory, so losing any gate without a recount
// reds. (MM-6b: 54 → 48, the six that went with the old mempool page. The new Home:
// 48 → 49, `verify-boot-picture` and `verify-landing` for `verify-orb`.)
R.ok(expected.length >= 49,
  `expected hardening gate floor >= 49 (got ${expected.length}: ${expected.length - EXTRA_SCRIPTS.length} e2e + ${EXTRA_SCRIPTS.length} standalone)`);
R.ok(res.emptyShards.length === 0,
  'every shard is non-empty',
  res.emptyShards.join(', '));
R.ok(res.invalidFormat.length === 0,
  'every shard invocation is a `node <file>.mjs [args]` command',
  res.invalidFormat.join('; '));
R.ok(res.missingFiles.length === 0,
  `every listed gate file exists on disk in app/ (${res.totalActual} checked)`,
  res.missingFiles.join(', '));
R.ok(res.duplicates.length === 0,
  'no gate appears more than once across shards',
  res.duplicates.join('; '));
R.ok(res.missing.length === 0,
  'zero gates missing from CI_SHARDS relative to package.json',
  res.missing.join('; '));
R.ok(res.extra.length === 0,
  'zero unlisted gates in CI_SHARDS relative to package.json',
  res.extra.join('; '));
R.ok(CI_SHARDS.flat().includes('node verify-redirects.mjs --live'),
  'flag preservation: `node verify-redirects.mjs --live` retains its --live flag');
R.ok(res.vitalsPerfPaired && res.vitalsLast,
  `verify-vitals and verify-perf share shard ${VITALS_SHARD}, with verify-vitals last`);
R.ok(res.anchorsApart,
  'the 5 anchors (mm, mm-insp, cls, hydrate, vitals) sit in distinct shards');

// ── §2 · workflow parity in .github/workflows/ci.yml ─────────────────────
R.group('§2 · .github/workflows/ci.yml matches CI_SHARDS and keeps required check name');
{
  const ciYml = readFileSync(join(REPO_ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const expectedMatrix = `[${CI_SHARDS.map((_, i) => i + 1).join(', ')}]`;
  R.ok(ciYml.includes(`shard: ${expectedMatrix}`),
    `ci.yml matrix declares shard: ${expectedMatrix}`);
  R.ok(/fail-fast:\s*false/.test(ciYml),
    'ci.yml sets fail-fast: false on the shard matrix');
  R.ok(ciYml.includes('name: hardening shard ${{ matrix.shard }}'),
    'ci.yml names the matrix job `hardening shard ${{ matrix.shard }}`');
  R.ok(ciYml.includes(`matrix.shard == ${STATIC_SHARD}`) && ciYml.includes('npm run verify:static'),
    `ci.yml runs verify:static once, in shard ${STATIC_SHARD}`);
  R.ok(ciYml.includes(`matrix.shard == ${VITALS_SHARD}`) && ciYml.includes('name: vitals-measurements'),
    `ci.yml uploads vitals-measurements only from shard ${VITALS_SHARD}`);
  R.ok(/name:\s*hardening gates\b/.test(ciYml),
    'ci.yml preserves the required summary check name `hardening gates`');
  R.ok(/run:\s*node scripts\/run-shard\.mjs \$\{\{\s*matrix\.shard\s*\}\}/.test(ciYml),
    'ci.yml invokes `node scripts/run-shard.mjs ${{ matrix.shard }}`');
  R.ok(existsSync(join(APP_DIR, 'scripts', 'run-shard.mjs')),
    'app/scripts/run-shard.mjs exists on disk');
}

// ── §3 · planted negative controls ───────────────────────────────────────
R.group('§3 · planted controls prove dropped gates, stripped flags, duplicates, and missing files go RED');
{
  // Control 1: drop one gate
  const dropped = CI_SHARDS.map((s) => [...s]);
  dropped[0].pop();
  const rDrop = auditShards({ shards: dropped, expectedInvocations: expected, appDir: APP_DIR });
  R.ok(!rDrop.ok && rDrop.missing.length === 1,
    `CONTROL 1: dropping one gate from shard 1 goes RED (missing=${rDrop.missing.length})`);

  // Control 2: strip --live flag
  const stripped = CI_SHARDS.map((s) => s.map((c) => (c === 'node verify-redirects.mjs --live' ? 'node verify-redirects.mjs' : c)));
  const rStrip = auditShards({ shards: stripped, expectedInvocations: expected, appDir: APP_DIR });
  R.ok(!rStrip.ok && rStrip.missing.length === 1 && rStrip.extra.length === 1,
    'CONTROL 2: stripping --live from verify-redirects.mjs goes RED');

  // Control 3: duplicate a gate across shards
  const duped = CI_SHARDS.map((s) => [...s]);
  duped[1].push(duped[0][0]);
  const rDup = auditShards({ shards: duped, expectedInvocations: expected, appDir: APP_DIR });
  R.ok(!rDup.ok && rDup.duplicates.length === 1,
    'CONTROL 3: duplicating a gate across shards goes RED');

  // Control 4: reference a missing file
  const ghost = CI_SHARDS.map((s) => [...s]);
  ghost[0][0] = 'node verify-does-not-exist-xyz.mjs';
  const rGhost = auditShards({ shards: ghost, expectedInvocations: expected, appDir: APP_DIR });
  R.ok(!rGhost.ok && rGhost.missingFiles.length === 1,
    'CONTROL 4: a non-existent gate filename goes RED');

  // Control 5: split verify-perf away from verify-vitals
  const splitPerf = CI_SHARDS.map((s) => s.filter((c) => c !== 'node verify-perf.mjs'));
  splitPerf[0].push('node verify-perf.mjs');
  const rSplit = auditShards({ shards: splitPerf, expectedInvocations: expected, appDir: APP_DIR });
  R.ok(!rSplit.ok && !rSplit.vitalsPerfPaired,
    'CONTROL 5: moving verify-perf out of the verify-vitals shard goes RED');
}

// ── §4 · verify-all.mjs names every gate in api/_tests/ ──────────────────
R.group('§4 · scripts/verify-all.mjs names every gate in api/_tests/');
{
  const gates = readdirSync(join(REPO_ROOT, 'api', '_tests')).filter((name) => /^verify-.+\.mjs$/.test(name));
  const source = readFileSync(join(APP_DIR, 'scripts', 'verify-all.mjs'), 'utf8');
  /* It runs everything when it is imported, so its text is read: one command a line, not commented out. */
  const missingIn = (text) => {
    const named = new Set([...text.matchAll(/^ *'node \.\.\/api\/_tests\/(\S+)',$/gm)].map(([, name]) => name));
    return gates.filter((name) => !named.has(name));
  };
  R.ok(gates.length >= 18 && missingIn(source).length === 0,
    `each of the ${gates.length} gates in api/_tests/ is named`,
    missingIn(source).join(', '));
  const [one] = gates;
  const without = source.replace(`      'node ../api/_tests/${one}',\n`, '');
  R.ok(missingIn(without).join() === one,
    `CONTROL 6: taking ${one} out of the list goes RED`,
    missingIn(without).join(', '));
}

process.exit(R.finish());
