#!/usr/bin/env node
/**
 * verify-cors.mjs — offline gate enforcing same-origin-only /api/* (no CORS *).
 *
 * Picked up automatically by the `for f in ../api/_tests/verify-*.mjs` loop.
 *
 * What it proves:
 *   1. Static scan of vercel.json and every `api/**\/*.js` (comments stripped
 *      first so explanatory comments noting why CORS was removed never
 *      self-trigger) finds ZERO `Access-Control-Allow-*` headers.
 *   2. Calling the real `api/status.js` handler with `GET` and
 *      `Origin: https://evil.example` returns 200, `Cache-Control: no-store`,
 *      and zero `Access-Control-Allow-*` headers (plus `api/releases.js` 400
 *      offline branch and `api/nodes.js` / `api/xmr.js` 405 offline branches).
 *   3. Planted controls: a mock handler that sets `Access-Control-Allow-Origin`
 *      and a mock source file containing a live `Access-Control-Allow-Origin`
 *      call are both caught by the exact same audit helpers, while a comment-
 *      only mention is not flagged.
 *
 * Run: node api/_tests/verify-cors.mjs   (from app/: node ../api/_tests/verify-cors.mjs)
 */

import { createRequire } from 'node:module';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeReporter } from '../../app/verify-reporter.mjs';
import coingeckoHandler from '../coingecko.js';
import marketsHandler from '../markets.js';

const require = createRequire(import.meta.url);
const TESTS_DIR = dirname(fileURLToPath(import.meta.url));
const API_DIR = resolve(TESTS_DIR, '..');
const REPO_ROOT = resolve(API_DIR, '..');
const R = makeReporter('verify-cors');

/** Strip block and line comments without eating `https://` or regex literals
 *  that only precede comments. Mirrors verify-status.mjs §8 and verify-origins. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const CORS_HEADER_RE = /Access-Control-Allow-[A-Za-z-]+/gi;

function scanSourceForCors(src) {
  const stripped = stripComments(src);
  const matches = stripped.match(CORS_HEADER_RE);
  return matches ? [...new Set(matches)] : [];
}

function findCorsResponseHeaders(headersObj) {
  return Object.keys(headersObj || {}).filter((k) => /^access-control-allow-/i.test(k));
}

function walkApiJs(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '_tests' || name === '_fixtures') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkApiJs(p, out);
    else if (name.endsWith('.js') || name.endsWith('.mjs')) out.push(p);
  }
  return out.sort();
}

function makeMockRes() {
  const headers = {};
  const state = { statusCode: 200, body: undefined, ended: false };
  const res = {
    get statusCode() { return state.statusCode; },
    set statusCode(v) { state.statusCode = v; },
    setHeader(k, v) { headers[k] = v; return res; },
    getHeader(k) { return headers[k]; },
    status(code) { state.statusCode = code; return res; },
    json(obj) { state.body = obj; state.ended = true; return res; },
    end(chunk) { if (chunk !== undefined) state.body = chunk; state.ended = true; return res; },
  };
  return { res, headers, state };
}

// ── §1 · static scan of vercel.json and api/**/*.js ──────────────────────
R.group('§1 · zero Access-Control-Allow-* in vercel.json and api/**/*.js (comments stripped)');
{
  const vercelRaw = readFileSync(join(REPO_ROOT, 'vercel.json'), 'utf8');
  const vercel = JSON.parse(vercelRaw);
  const vercelCorsMatches = vercelRaw.match(CORS_HEADER_RE) || [];
  R.ok(vercelCorsMatches.length === 0,
    'vercel.json contains zero Access-Control-Allow-* strings',
    vercelCorsMatches.join(', '));

  const apiHeaderRules = (vercel.headers || []).filter((h) => String(h?.source || '').startsWith('/api'));
  R.ok(apiHeaderRules.length === 0,
    'vercel.json has no /api/* CORS header block',
    apiHeaderRules.map((h) => h.source).join(', '));

  const apiFiles = walkApiJs(API_DIR);
  R.ok(apiFiles.length >= 7,
    `scanned ${apiFiles.length} api/**/*.js files (floor >= 7)`);

  const offenders = [];
  for (const f of apiFiles) {
    const hits = scanSourceForCors(readFileSync(f, 'utf8'));
    if (hits.length) offenders.push(`${relative(REPO_ROOT, f).replace(/\\/g, '/')}: ${hits.join(', ')}`);
  }
  R.ok(offenders.length === 0,
    `zero Access-Control-Allow-* in executable source across all ${apiFiles.length} api/ files`,
    offenders.join(' | '));
}

/* ── §2 · runtime handler checks with cross-origin Origin header ────────── */
R.group('§2 · runtime handler responses omit Access-Control-Allow-* for cross-origin requests');
{
  const statusHandler = require('../status.js');
  const { res, headers, state } = makeMockRes();
  await statusHandler(
    { method: 'GET', url: '/api/status', query: {}, headers: { origin: 'https://evil.example' } },
    res,
  );
  const corsKeys = findCorsResponseHeaders(headers);
  R.ok(state.statusCode === 200, `api/status.js GET with Origin: https://evil.example → 200 (got ${state.statusCode})`);
  R.ok(headers['Cache-Control'] === 'no-store',
    `api/status.js preserves Cache-Control: no-store (got ${headers['Cache-Control']})`);
  R.ok(corsKeys.length === 0,
    'api/status.js emits zero Access-Control-Allow-* response headers',
    corsKeys.join(', '));

  // Verify OPTIONS -> 200 (empty, 0 upstream calls) and POST -> 405 { error: "GET only" }
  // with zero Access-Control-Allow-* headers across ALL seven public handlers (V7-00b §3.2).
  const realFetch = globalThis.fetch;
  let upstreamCalls = 0;
  globalThis.fetch = async () => { upstreamCalls++; throw new Error('unexpected upstream call'); };
  try {
    const handlers = [
      ['api/status.js', require('../status.js')],
      ['api/nodes.js', require('../nodes.js')],
      ['api/xmr.js', require('../xmr.js')],
      ['api/feeds.js', require('../feeds.js')],
      ['api/releases.js', require('../releases.js')],
      ['api/coingecko.js', coingeckoHandler],
      ['api/markets.js', marketsHandler],
    ];
    for (const [label, h] of handlers) {
      const url = `/${label.slice(0, -'.js'.length)}`;
      const before = upstreamCalls;
      const opt = makeMockRes();
      await h({ method: 'OPTIONS', url, query: {}, headers: { origin: 'https://evil.example' } }, opt.res);
      R.ok(opt.state.statusCode === 200 && findCorsResponseHeaders(opt.headers).length === 0 && upstreamCalls === before,
        `${label} OPTIONS → 200 empty with zero CORS headers and 0 upstream calls`);

      const post = makeMockRes();
      await h({ method: 'POST', url, query: {}, headers: { origin: 'https://evil.example' } }, post.res);
      const parsedPost = typeof post.state.body === 'string' ? JSON.parse(post.state.body) : post.state.body;
      R.ok(post.state.statusCode === 405 && parsedPost?.error === 'GET only' &&
           findCorsResponseHeaders(post.headers).length === 0 && upstreamCalls === before,
        `${label} POST → 405 { error: "GET only" } with zero CORS headers and 0 upstream calls`);
    }
  } finally {
    globalThis.fetch = realFetch;
  }

  // Offline 400 path on api/releases.js (touches zero network)
  const releasesHandler = require('../releases.js');
  const rel = makeMockRes();
  await releasesHandler(
    { method: 'GET', url: '/api/releases?src=invalid', query: { src: 'invalid' }, headers: { origin: 'https://evil.example' } },
    rel.res,
  );
  R.ok(rel.state.statusCode === 400 && findCorsResponseHeaders(rel.headers).length === 0,
    'api/releases.js emits zero Access-Control-Allow-* headers');
}

/* ── §3 · planted controls ──────────────────────────────────────────────── */
R.group('§3 · planted controls (mock ACAO handler and source snippet caught; comments ignored)');
{
  const plantedHandler = async (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ ok: true });
  };
  const { res, headers } = makeMockRes();
  await plantedHandler({ method: 'GET', headers: { origin: 'https://evil.example' } }, res);
  const caught = findCorsResponseHeaders(headers);
  R.ok(caught.length === 1 && caught[0] === 'Access-Control-Allow-Origin',
    'CONTROL 1: mock handler setting Access-Control-Allow-Origin IS caught');

  const srcHit = scanSourceForCors("res.setHeader('Access-Control-Allow-Origin', '*');");
  R.ok(srcHit.length === 1,
    'CONTROL 2: executable source setting Access-Control-Allow-Origin IS caught');

  const commentOnly = scanSourceForCors(
    "// No Access-Control-Allow-Origin here\n/* Access-Control-Allow-Methods removed */\nres.setHeader('Cache-Control', 'no-store');",
  );
  R.ok(commentOnly.length === 0,
    'CONTROL 3: comment-only mentions of Access-Control-Allow-* do NOT false-positive');
}

process.exit(R.finish());
