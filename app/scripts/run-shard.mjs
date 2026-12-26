#!/usr/bin/env node
/**
 * app/scripts/run-shard.mjs <n> — execute hardening shard <n> (1-indexed).
 *
 * Runs every gate in SHARDS[n - 1] sequentially, continuing past any red
 * gate so one failure never hides later failures in the same shard. Prints
 * ✅/❌ per gate, emits GitHub Actions `::error::` annotations naming each
 * failed gate and its failing assertion lines, and exits non-zero if any gate
 * in the shard failed.
 *
 * Usage (from app/):
 *   node scripts/run-shard.mjs 1
 */

import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CI_SHARDS, SHARD_LIMIT_S, SHARDS } from './ci-shards.mjs';

const APP_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rawArg = process.argv[2];
const shardNum = Number.parseInt(rawArg ?? '', 10);

if (!Number.isInteger(shardNum) || shardNum < 1 || shardNum > SHARDS.length) {
  console.error(`Usage: node scripts/run-shard.mjs <1..${SHARDS.length}> (got ${JSON.stringify(rawArg)})`);
  process.exit(2);
}

const gates = SHARDS[shardNum - 1];

function sanitizeAnnotation(line) {
  return String(line).replace(/\r/g, '').replace(/\n/g, ' ').slice(0, 400);
}

function runGate(invocation) {
  return new Promise((resolveRun) => {
    const tokens = invocation.trim().split(/\s+/);
    const args = tokens[0] === 'node' ? tokens.slice(1) : tokens;
    const t0 = Date.now();
    const chunks = [];

    const child = spawn(process.execPath, args, {
      cwd: APP_DIR,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: process.env,
    });

    child.stdout.on('data', (buf) => {
      process.stdout.write(buf);
      chunks.push(buf.toString('utf8'));
    });
    child.stderr.on('data', (buf) => {
      process.stderr.write(buf);
      chunks.push(buf.toString('utf8'));
    });
    child.on('error', (err) => {
      const elapsedS = (Date.now() - t0) / 1000;
      resolveRun({ code: 1, elapsedS, output: chunks.join('') + `\n${err.message}` });
    });
    child.on('close', (code) => {
      const elapsedS = (Date.now() - t0) / 1000;
      resolveRun({ code: code ?? 1, elapsedS, output: chunks.join('') });
    });
  });
}

const shardStart = Date.now();
const results = [];
const failedGates = [];

console.log(`══ hardening shard ${shardNum}/${SHARDS.length} (${gates.length} gates) ══`);

for (let i = 0; i < gates.length; i++) {
  const invocation = gates[i];
  const gateName = invocation.replace(/^node\s+/, '');
  console.log(`\n── [shard ${shardNum} · ${i + 1}/${gates.length}] ${invocation} ──`);

  const { code, elapsedS, output } = await runGate(invocation);
  const passed = code === 0;
  results.push({ invocation, gateName, passed, code, elapsedS });

  if (passed) {
    console.log(`✅ [shard ${shardNum}] ${gateName} (${elapsedS.toFixed(1)}s)`);
  } else {
    failedGates.push({ gateName, code, elapsedS });
    console.log(`❌ [shard ${shardNum}] ${gateName} (exit ${code}, ${elapsedS.toFixed(1)}s)`);
    console.log(`::error::shard ${shardNum} · ${gateName} failed (exit ${code}, ${elapsedS.toFixed(1)}s)`);

    const redLines = output
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.includes('❌'));
    const sample = redLines.length <= 12
      ? redLines
      : [...redLines.slice(0, 8), ...redLines.slice(-4)];
    for (const line of sample) {
      console.log(`::error::[${gateName}] ${sanitizeAnnotation(line)}`);
    }
  }
}

const totalS = (Date.now() - shardStart) / 1000;
console.log(`\n══ shard ${shardNum} summary (${totalS.toFixed(1)}s) ══`);
for (const r of results) {
  console.log(`  ${r.passed ? '✅' : '❌'} ${r.gateName} · ${r.elapsedS.toFixed(1)}s${r.passed ? '' : ` (exit ${r.code})`}`);
}
if (shardNum > CI_SHARDS.length && totalS > SHARD_LIMIT_S) {
  console.log(`::warning::shard ${shardNum} took ${totalS.toFixed(0)} s, and ${SHARD_LIMIT_S} is what one may take: put the seconds above into the gates' lines \`// ci-seconds: <n>\``);
}

if (failedGates.length > 0) {
  console.log(
    `\n❌ shard ${shardNum}: ${failedGates.length} of ${gates.length} gate(s) failed: ` +
    failedGates.map((g) => g.gateName).join(', '),
  );
  process.exit(1);
}

console.log(`\n✅ shard ${shardNum}: ${gates.length}/${gates.length} gates passed (${totalS.toFixed(1)}s)`);
process.exit(0);
