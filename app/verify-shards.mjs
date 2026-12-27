#!/usr/bin/env node
/**
 * app/verify-shards.mjs — static gate pinning CI shard coverage (V7-00b §3.8).
 *
 * Ensures that sharding CI's hardening job cannot silently drop a gate, lose
 * a CLI flag (such as `verify-redirects.mjs --live`), duplicate a gate, point
 * to a missing script, separate `verify-vitals` from `verify-perf`, or drift
 * from `.github/workflows/ci.yml`. And that `scripts/verify-all.mjs` names every
 * gate in `api/_tests/` (XMRIRISH-20261224-41). And that the gates of the pages in
 * folders run by their names alone (XMRIRISH-20261226-54), and that of the simulators once
 * for each of them, never for two (XMRIRISH-20261227-83).
 *
 * Wired into `npm run verify:static`. Offline, no browser.
 * Run: node verify-shards.mjs
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeReporter } from './verify-reporter.mjs';
import { CI_SHARDS, PAGE_SHARDS, SHARD_LIMIT_S, SHARDS, STATIC_SHARD, VITALS_SHARD, pack, pageGates, simGates } from './scripts/ci-shards.mjs';
import { FOLDERS, SIMULATORS } from './scripts/folders.mjs';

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
  /* The list of shards is made in CI, in a job before them, because no list here names the gates of folders. */
  const plan = /^  plan:\n([\s\S]*?)^  \w+:\n/m.exec(ciYml)?.[1] ?? '';
  R.ok(/shards: \$\{\{ steps\.shards\.outputs\.shards \}\}/.test(plan) && /id: shards\n\s+run: node scripts\/ci-shards\.mjs >> "\$GITHUB_OUTPUT"/.test(plan),
    'ci.yml has a job `plan` that asks scripts/ci-shards.mjs for the shards');
  R.ok(/needs: \[build, plan\]/.test(ciYml) && ciYml.includes('shard: ${{ fromJSON(needs.plan.outputs.shards) }}'),
    'ci.yml runs the shards that `plan` names');
  const said = execFileSync('node', [join(APP_DIR, 'scripts', 'ci-shards.mjs')], { encoding: 'utf8' });
  R.ok(said === `shards=${JSON.stringify(SHARDS.map((_, i) => i + 1))}\n` && CI_SHARDS.every((s, i) => SHARDS[i] === s),
    `scripts/ci-shards.mjs answers with the five and those of the folders' gates (${said.trim()})`);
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

// ── §5 · the gates of the pages in folders, found by name ────────────────
R.group('§5 · app/verify-p-<name>.mjs runs in CI by its name alone');
{
  const files = readdirSync(APP_DIR).filter((f) => /^verify-p-.+\.mjs$/.test(f) && f !== 'verify-p-sim.mjs');
  const runs = (shards, f) => shards.flatMap((b) => b.cmds).filter((c) => c.split(' ')[1] === f).length;
  const notOnce = (shards) => files.filter((f) => runs(shards, f) !== 1);
  R.ok(notOnce(PAGE_SHARDS).length === 0, `each of the ${files.length} gates of that name runs in one shard, once`, notOnce(PAGE_SHARDS).join(', '));
  const looks = PAGE_SHARDS.flatMap((b) => b.cmds).filter((c) => c.startsWith('node verify-stage.mjs')).map((c) => c.split(' ')[2]).sort().join(), due = ['engine', ...FOLDERS.map((f) => f.id)].sort().join();
  R.ok(looks === due, `verify-stage runs once for the engine and once for each folder (${FOLDERS.map((f) => f.id).join(', ')})`, `${looks} | ${due}`);
  /** What is wrong with the calls of verify-p-sim: nothing, if each simulator and the frame has one to itself, and no call has two or none. */
  const sims = ['frame', ...SIMULATORS.map((s) => s.p)], wrongSims = (cmds) => {
    const calls = cmds.map((c) => c.split(' ')).filter((c) => c[1] === 'verify-p-sim.mjs').map((c) => c.slice(2));
    return [...calls.filter((c) => c.length !== 1).map((c) => `a call for ${c.length}: ${c.join(' ')}`), ...sims.filter((p) => calls.filter((c) => c.includes(p)).length !== 1).map((p) => `${p}: ${calls.filter((c) => c.includes(p)).length} calls`), ...calls.flat().filter((p) => !sims.includes(p)).map((p) => `${p} is no simulator`)];
  }, all = PAGE_SHARDS.flatMap((b) => b.cmds);
  R.ok(SIMULATORS.length === 21 && !wrongSims(all).length, `verify-p-sim runs once for each of the ${SIMULATORS.length} simulators and once for their frame, and no call has two of them`, wrongSims(all).join(', '));
  R.ok(PAGE_SHARDS.every((b) => b.cmds.length > 0 && (b.s <= SHARD_LIMIT_S || b.cmds.length === 1)),
    `none of the ${PAGE_SHARDS.length} shards after the five takes more than ${SHARD_LIMIT_S} s, by what its gates say`, PAGE_SHARDS.map((b) => `${b.s} s`).join(', '));

  const made = { 'verify-p-b.mjs': 'x\n// ci-seconds: 40\n', 'verify-p-a.mjs': 'x // ci-seconds: 7\n', 'verify-mm.mjs': '', 'verify-p-.mjs': '', 'verify-lib.mjs': '' };
  const found = pageGates(Object.keys(made), (f) => made[f]);
  R.ok(JSON.stringify(found) === JSON.stringify([{ cmd: 'node verify-p-a.mjs', s: 90 }, { cmd: 'node verify-p-b.mjs', s: 40 }]),
    'CONTROL 7: of five made-up files the two of that name are found, one with the seconds that its own line says', JSON.stringify(found));
  const one = 'node verify-p-sim.mjs decoy', bad = [all.filter((c) => c !== one), [...all, one], all.filter((c) => c !== one).map((c) => (c.endsWith('verify-p-sim.mjs carrot') ? `${c} decoy` : c)), [...all, 'node verify-p-sim.mjs']].map((cmds) => wrongSims(cmds).join());
  R.ok(bad.join(' | ') === 'decoy: 0 calls | decoy: 2 calls | a call for 2: carrot decoy | a call for 0: ',
    'CONTROL 8: a simulator without a call, one with two, two in one call, and a call for all of them go RED', bad.join(' | '));
  const said = simGates(['a', 'b'], (p) => ({ a: '// ci-seconds: 70\n', b: '' })[p] ?? '// ci-seconds: 45\n').map((g) => `${g.cmd} ${g.s}`).join();
  R.ok(said === 'node verify-p-sim.mjs frame 45,node verify-p-sim.mjs a 70,node verify-p-sim.mjs b 45', 'CONTROL 9: a simulator whose check.mjs says how long it takes is counted with that, any other with what the gate says', said);
  const split = (...s) => pack(s.map((n, i) => ({ cmd: `node verify-p-${i}.mjs`, s: n }))).map((b) => b.s).join(' + ');
  R.ok(SHARD_LIMIT_S === 460 && split(230, 230) === '460' && split(230, 231) === '231 + 230' && split() === '' && split(500, 30, 40) === '500 + 70' && split(200, 200, 200, 200, 200) === '400 + 400 + 200',
    'CONTROL 10: 460 s are one shard and 461 are two; one gate that is too long by itself keeps the others whole',
    [split(230, 230), split(230, 231), split(), split(500, 30, 40), split(200, 200, 200, 200, 200)].join(' | '));
}

process.exit(R.finish());
