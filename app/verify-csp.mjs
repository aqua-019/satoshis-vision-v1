#!/usr/bin/env node
/**
 * verify-csp.mjs — static Content-Security-Policy hash-pinning gate.
 *
 * Enforces the production CSP contract in vercel.json without launching a
 * browser:
 *   1. Parses `Content-Security-Policy` from vercel.json's `/(.*)` header rule.
 *      `script-src` must contain `'self'` and sha256 hashes only — never
 *      `'unsafe-inline'`, `'unsafe-eval'`, `'strict-dynamic'`, or a nonce.
 *      Every other directive must match the pinned copy held here byte-for-byte.
 *   2. Audits `app/index.html` AND — whenever `dist/` exists — every built
 *      `dist/**\/*.html` file (index, all 29 prerendered routes, any other
 *      emitted HTML). Extracts every `<script>` without `src` (of any type),
 *      hashes its exact UTF-8 bytes, and asserts BIDIRECTIONAL set equality
 *      against the pinned sha256 values (no unpinned script, no unused pin).
 *   3. Asserts zero inline event-handler attributes (`\son\w+=`), zero
 *      `javascript:` URLs in HTML outside script/style/comments, and zero `\r`
 *      bytes inside any inline script body (prevents Windows CRLF hash drift).
 *   4. On hash mismatch, prints the exact replacement `script-src` value.
 *   5. Runs three in-process planted-failure controls over copies of the real
 *      strings through the exact same audit instrument (one byte mutated in a
 *      script body, an extra unpinned inline script, and an extra unused pin).
 *
 * NOTE on CI execution order (ci.yml:265-272): in the `hardening gates` job,
 * `npm run verify:static` runs BEFORE `npm run build`, so `dist/` does not
 * exist yet during that step. In that pre-build pass this gate audits
 * `app/index.html` + `vercel.json` + all planted controls and records the
 * `dist/` walk as fixtured; post-build (`node verify-csp.mjs` after build, and
 * `verify-csp-dom.mjs` inside `verify:e2e`) walks every `dist/**\/*.html` with
 * `requireDist: true` so CI always enforces the built artifacts too.
 *
 * Run: node verify-csp.mjs [--require-dist]
 */

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeReporter } from './verify-reporter.mjs';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(APP_DIR, '..');
const VERCEL_PATH = join(REPO_ROOT, 'vercel.json');
const SOURCE_INDEX_PATH = join(APP_DIR, 'index.html');
const DIST_DIR = join(APP_DIR, 'dist');

/** Every CSP directive other than `script-src`, pinned verbatim against 0fb4704. */
export const PINNED_OTHER_DIRECTIVES = {
  'default-src': "'self'",
  'style-src': "'self' 'unsafe-inline'",
  'img-src': "'self' data:",
  'connect-src': "'self'",
  'font-src': "'self'",
  'object-src': "'none'",
  'base-uri': "'self'",
};

/** Parse a CSP header string into `{ name -> rawValue }` (lowercased names). */
export function parseCsp(cspString) {
  const directives = new Map();
  const duplicates = [];
  for (const part of String(cspString || '').split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const m = /^([a-z0-9-]+)(?:\s+([\s\S]*))?$/i.exec(trimmed);
    if (!m) continue;
    const name = m[1].toLowerCase();
    const val = (m[2] || '').trim().replace(/\s+/g, ' ');
    if (directives.has(name)) duplicates.push(name);
    directives.set(name, val);
  }
  return { directives, duplicates };
}

/** Read the raw `Content-Security-Policy` value from `vercel.json`'s `/(.*)` rule. */
export function readVercelCsp(vercelPath = VERCEL_PATH) {
  const cfg = JSON.parse(readFileSync(vercelPath, 'utf8'));
  const headers = Array.isArray(cfg.headers) ? cfg.headers : [];
  const rootRule = headers.find((h) => h && h.source === '/(.*)');
  const cspHeader = rootRule?.headers?.find(
    (h) => h && String(h.key || '').toLowerCase() === 'content-security-policy',
  );
  return cspHeader ? String(cspHeader.value) : null;
}

/** Extract every inline `<script>` (no `src` attribute, any `type`) from HTML. */
export function extractInlineScripts(html) {
  const scripts = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  let idx = 0;
  while ((m = re.exec(html))) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const body = m[2] ?? '';
    const hash = `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;
    scripts.push({
      index: idx++,
      attrs: attrs.trim(),
      bytes: Buffer.byteLength(body, 'utf8'),
      hasCR: body.includes('\r'),
      hash,
      body,
    });
  }
  return scripts;
}

/** Strip `<script>`, `<style>`, and HTML comments before scanning markup for
 *  inline event-handler attributes (`on*=`) or `javascript:` URLs. */
function stripEmbeddedBlocks(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

/** Scan HTML markup (outside script/style/comments) for inline event handlers
 *  and `javascript:` URLs that CSP hashes cannot cover. */
export function findUnsafeHtmlPatterns(html) {
  const markup = stripEmbeddedBlocks(html);
  const inlineHandlers = [];
  const jsUrls = [];

  const tagRe = /<[a-z][^>]*>/gi;
  let m;
  while ((m = tagRe.exec(markup))) {
    const tag = m[0];
    const onMatch = tag.match(/\son[a-z]+\s*=/gi);
    if (onMatch) inlineHandlers.push(...onMatch.map((s) => s.trim()));
    if (/\bjavascript\s*:/i.test(tag)) jsUrls.push(tag.slice(0, 120));
  }
  return { inlineHandlers, jsUrls };
}

/** Format an exact replacement `script-src` directive from an ordered list of
 *  quoted sha256 tokens (`'sha256-...'`). */
export function formatReplacementScriptSrc(hashes) {
  return `script-src 'self' ${[...hashes].join(' ')}`.trim();
}

/** Recursively collect every `.html` file under `dir`, sorted deterministically. */
export function walkDistHtml(dir = DIST_DIR, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkDistHtml(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out.sort();
}

/**
 * Pure CSP + HTML document auditor. Shared between the live gate, the browser
 * gate's post-build dist audit, and the in-process planted-failure controls.
 *
 * @param {string} cspRaw — raw `Content-Security-Policy` header string
 * @param {Array<{ name: string, html: string }>} docs — HTML files to audit
 */
export function auditCspDocuments(cspRaw, docs) {
  const errors = [];
  const { directives, duplicates } = parseCsp(cspRaw);

  if (duplicates.length) {
    errors.push(`duplicate CSP directive(s): ${duplicates.join(', ')}`);
  }

  const scriptSrcRaw = directives.get('script-src') ?? null;
  if (!scriptSrcRaw) {
    errors.push('missing script-src directive');
  }

  const tokens = scriptSrcRaw ? scriptSrcRaw.split(/\s+/).filter(Boolean) : [];
  const forbidden = tokens.filter(
    (t) =>
      /^'(?:unsafe-inline|unsafe-eval|strict-dynamic)'$/i.test(t) ||
      /^'nonce-/i.test(t),
  );
  if (forbidden.length) {
    errors.push(`forbidden script-src token(s): ${forbidden.join(', ')}`);
  }

  const hasSelf = tokens.includes("'self'");
  if (!hasSelf) errors.push("script-src is missing 'self'");

  const hashTokens = tokens.filter((t) => /^'sha256-[A-Za-z0-9+/]+=*'$/.test(t));
  const unknownTokens = tokens.filter(
    (t) => t !== "'self'" && !/^'sha256-[A-Za-z0-9+/]+=*'$/.test(t) && !forbidden.includes(t),
  );
  if (unknownTokens.length) {
    errors.push(`unexpected script-src token(s): ${unknownTokens.join(', ')}`);
  }

  const duplicatePins = hashTokens.filter((t, i) => hashTokens.indexOf(t) !== i);
  if (duplicatePins.length) {
    errors.push(`duplicate sha256 pin(s): ${duplicatePins.join(', ')}`);
  }

  // Exact parity on every directive other than script-src (both directions)
  const directiveMismatches = [];
  for (const [name, expected] of Object.entries(PINNED_OTHER_DIRECTIVES)) {
    const actual = directives.get(name);
    if (actual !== expected) {
      directiveMismatches.push(`${name}: expected "${expected}", got ${actual === undefined ? '(missing)' : `"${actual}"`}`);
    }
  }
  for (const name of directives.keys()) {
    if (name !== 'script-src' && !Object.prototype.hasOwnProperty.call(PINNED_OTHER_DIRECTIVES, name)) {
      directiveMismatches.push(`unexpected extra directive "${name}"`);
    }
  }
  if (directiveMismatches.length) {
    errors.push(`directive mismatch: ${directiveMismatches.join('; ')}`);
  }

  // Walk supplied HTML docs
  const pinnedSet = new Set(hashTokens);
  const foundOrder = [];
  const foundByHash = new Map();
  const crHits = [];
  const handlerHits = [];
  const jsUrlHits = [];

  for (const doc of docs) {
    const scripts = extractInlineScripts(doc.html);
    for (const sc of scripts) {
      if (sc.hasCR) crHits.push(`${doc.name}#script[${sc.index}]`);
      if (!foundByHash.has(sc.hash)) {
        foundOrder.push(sc.hash);
        foundByHash.set(sc.hash, { bytes: sc.bytes, attrs: sc.attrs, files: [] });
      }
      foundByHash.get(sc.hash).files.push(doc.name);
    }
    const unsafe = findUnsafeHtmlPatterns(doc.html);
    if (unsafe.inlineHandlers.length) {
      handlerHits.push(`${doc.name}: ${unsafe.inlineHandlers.join(', ')}`);
    }
    if (unsafe.jsUrls.length) {
      jsUrlHits.push(`${doc.name}: ${unsafe.jsUrls.join(', ')}`);
    }
  }

  const foundSet = new Set(foundOrder);
  const unpinned = [...foundSet].filter((h) => !pinnedSet.has(h));
  const unused = [...pinnedSet].filter((h) => !foundSet.has(h));

  if (crHits.length) errors.push(`CR (\\r) found in inline script body: ${crHits.join(', ')}`);
  if (handlerHits.length) errors.push(`inline event handler(s) found: ${handlerHits.join('; ')}`);
  if (jsUrlHits.length) errors.push(`javascript: URL(s) found: ${jsUrlHits.join('; ')}`);
  if (unpinned.length) errors.push(`unpinned inline script hash(es): ${unpinned.join(', ')}`);
  if (unused.length) errors.push(`unused sha256 pin(s) matching no script: ${unused.join(', ')}`);

  return {
    ok: errors.length === 0,
    errors,
    forbidden,
    hasSelf,
    unknownTokens,
    duplicatePins,
    directiveMismatches,
    pinnedHashes: hashTokens,
    foundHashes: foundOrder,
    foundByHash,
    unpinned,
    unused,
    crHits,
    handlerHits,
    jsUrlHits,
    replacementScriptSrc: formatReplacementScriptSrc(foundOrder),
  };
}

/** Run the full static CSP audit and report through `verify-reporter.mjs`. */
export function runStaticCspGate({ requireDist = false } = {}) {
  const R = makeReporter('verify-csp');

  const cspRaw = readVercelCsp();
  R.ok(typeof cspRaw === 'string' && cspRaw.length > 0,
    'vercel.json /(.*) declares Content-Security-Policy');
  if (!cspRaw) return R.finish();

  const srcHtml = readFileSync(SOURCE_INDEX_PATH, 'utf8');
  const srcAudit = auditCspDocuments(cspRaw, [{ name: 'app/index.html', html: srcHtml }]);

  /* ── §1 · vercel.json CSP directive policy ────────────────────────────── */
  R.group('§1 · vercel.json CSP policy (hash-pinned script-src, all other directives exact)');
  R.ok(srcAudit.hasSelf, "script-src includes 'self'");
  R.ok(srcAudit.forbidden.length === 0,
    "script-src contains no 'unsafe-inline', 'unsafe-eval', 'strict-dynamic', or nonce",
    srcAudit.forbidden.join(', '));
  R.ok(srcAudit.unknownTokens.length === 0,
    'script-src contains only \'self\' and sha256 pins',
    srcAudit.unknownTokens.join(', '));
  R.ok(srcAudit.pinnedHashes.length === 3,
    `script-src pins exactly 3 sha256 hashes (got ${srcAudit.pinnedHashes.length})`);
  R.ok(srcAudit.duplicatePins.length === 0, 'no duplicate sha256 pins in script-src');
  R.ok(srcAudit.directiveMismatches.length === 0,
    'all other CSP directives equal pinned 0fb4704 copy (style-src unchanged)',
    srcAudit.directiveMismatches.join('; '));

  /* ── §2 · app/index.html source audit ─────────────────────────────────── */
  R.group('§2 · app/index.html inline scripts, CR hygiene, and markup scan');
  R.ok(srcAudit.foundHashes.length === 3,
    `app/index.html has 3 inline scripts (got ${srcAudit.foundHashes.length})`);
  R.ok(srcAudit.crHits.length === 0,
    'app/index.html inline scripts contain zero \\r bytes',
    srcAudit.crHits.join(', '));
  R.ok(srcAudit.unpinned.length === 0,
    'every inline script in app/index.html is covered by a vercel.json pin',
    srcAudit.unpinned.length ? `${srcAudit.unpinned.join(', ')}\n     replacement: ${srcAudit.replacementScriptSrc}` : '');
  R.ok(srcAudit.unused.length === 0,
    'every vercel.json pin covers a real inline script in app/index.html',
    srcAudit.unused.length ? `${srcAudit.unused.join(', ')}\n     replacement: ${srcAudit.replacementScriptSrc}` : '');
  R.ok(srcAudit.handlerHits.length === 0,
    'zero inline event-handler attributes (on*=) in app/index.html',
    srcAudit.handlerHits.join('; '));
  R.ok(srcAudit.jsUrlHits.length === 0,
    'zero javascript: URLs in app/index.html',
    srcAudit.jsUrlHits.join('; '));

  // ── §3 · dist/**/*.html walk (all built & prerendered HTML) ────────────
  R.group('§3 · dist/**/*.html walk (index + all prerendered routes)');
  const distFiles = walkDistHtml(DIST_DIR);
  if (distFiles.length === 0 && !requireDist) {
    R.fixture('dist/**/*.html walk',
      'pre-build static pass — dist/ absent before `npm run build` (enforced post-build in verify-csp-dom.mjs and post-build `node verify-csp.mjs`)');
  } else {
    R.ok(distFiles.length >= 29,
      `dist/**/*.html floor: found ${distFiles.length} built HTML files (>= 29 expected)`);
    const distDocs = distFiles.map((f) => ({
      name: relative(APP_DIR, f).replace(/\\/g, '/'),
      html: readFileSync(f, 'utf8'),
    }));
    const distAudit = auditCspDocuments(cspRaw, distDocs);
    R.ok(distAudit.crHits.length === 0,
      'zero \\r bytes in any inline script across all dist/**/*.html',
      distAudit.crHits.join(', '));
    R.ok(distAudit.unpinned.length === 0,
      `every inline script across all ${distDocs.length} dist/**/*.html files is pinned in vercel.json`,
      distAudit.unpinned.length ? `${distAudit.unpinned.join(', ')}\n     replacement: ${distAudit.replacementScriptSrc}` : '');
    R.ok(distAudit.unused.length === 0,
      `every vercel.json pin matches at least one inline script in dist/**/*.html (bidirectional equality)`,
      distAudit.unused.length ? `${distAudit.unused.join(', ')}\n     replacement: ${distAudit.replacementScriptSrc}` : '');
    R.ok(distAudit.handlerHits.length === 0,
      `zero inline event-handler attributes (on*=) across all ${distDocs.length} dist/**/*.html files`,
      distAudit.handlerHits.join('; '));
    R.ok(distAudit.jsUrlHits.length === 0,
      `zero javascript: URLs across all ${distDocs.length} dist/**/*.html files`,
      distAudit.jsUrlHits.join('; '));
    for (const [hash, info] of distAudit.foundByHash.entries()) {
      R.info(`pin ${hash} · ${info.bytes} B · attrs=${info.attrs || '(classic)'} · ${info.files.length}/${distDocs.length} files`);
    }
    if (!distAudit.ok) {
      R.info(`exact replacement script-src: ${distAudit.replacementScriptSrc}`);
    }
  }

  /* ── §4 · planted-failure controls (in-process over copies of real data) ── */
  R.group('§4 · planted-failure controls (same instrument over mutated copies of real strings)');
  {
    const baseHtml = distFiles.length ? readFileSync(distFiles[0], 'utf8') : srcHtml;
    const baseName = distFiles.length ? relative(APP_DIR, distFiles[0]).replace(/\\/g, '/') : 'app/index.html';

    // Control 1: one byte changed in an inline script body
    const mutatedBody = baseHtml.replace('xmri.theme', 'xmri.themX');
    R.ok(mutatedBody !== baseHtml, 'CONTROL 1 precondition: 1-byte mutation applied to real script body');
    const c1 = auditCspDocuments(cspRaw, [{ name: baseName, html: mutatedBody }]);
    R.ok(!c1.ok && c1.unpinned.length === 1 && c1.unused.length === 1,
      'CONTROL 1: 1-byte change in inline script body goes RED (1 unpinned + 1 unused) and computes replacement script-src',
      c1.errors.join(' | '));

    // Control 2: extra unpinned inline script added
    const extraScriptHtml = baseHtml.replace('</body>', '<script>/* planted-unpinned */</script></body>');
    const c2 = auditCspDocuments(cspRaw, [{ name: baseName, html: extraScriptHtml }]);
    R.ok(!c2.ok && c2.unpinned.length === 1 && c2.unused.length === 0,
      'CONTROL 2: extra unpinned inline script goes RED (caught by forward direction)',
      c2.errors.join(' | '));

    // Control 3: extra unused pin added to vercel.json script-src
    const extraPin = "'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='";
    const extraPinCsp = cspRaw.replace("script-src 'self'", `script-src 'self' ${extraPin}`);
    const c3 = auditCspDocuments(extraPinCsp, [{ name: baseName, html: baseHtml }]);
    R.ok(!c3.ok && c3.unused.length === 1 && c3.unused[0] === extraPin,
      'CONTROL 3: extra unused pin in script-src goes RED (caught by reverse direction)',
      c3.errors.join(' | '));

    // Control 4: inline handler + javascript: URL + CR byte all caught
    const unsafeHtml = baseHtml
      .replace('</body>', '<button onclick="x()">x</button><a href="javascript:void(0)">y</a></body>')
      .replace('xmri.theme', 'xmri.theme\r');
    const c4 = auditCspDocuments(cspRaw, [{ name: baseName, html: unsafeHtml }]);
    R.ok(!c4.ok && c4.handlerHits.length > 0 && c4.jsUrlHits.length > 0 && c4.crHits.length > 0,
      'CONTROL 4: planted onclick=, javascript: URL, and \\r in script body all go RED');
  }

  return R.finish();
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const requireDist = process.argv.includes('--require-dist');
  const code = runStaticCspGate({ requireDist });
  process.exit(code);
}
