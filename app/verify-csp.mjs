#!/usr/bin/env node
/**
 * verify-csp.mjs — static Content-Security-Policy & security-headers gate.
 *
 * Enforces the production CSP and security-header contract in vercel.json
 * without launching a browser:
 *   1. Parses `Content-Security-Policy` and sibling headers from vercel.json's
 *      `/(.*)` header rule.
 *      - `script-src` must contain `'self'` and sha256 hashes only — never
 *        `'unsafe-inline'`, `'unsafe-eval'`, `'strict-dynamic'`, or a nonce.
 *      - Every other directive must match `PINNED_OTHER_DIRECTIVES` exactly
 *        (including `frame-ancestors 'none'` and `form-action 'self'`).
 *      - `X-XSS-Protection` must be absent across all vercel.json header rules.
 *      - `X-Frame-Options` must be `'DENY'` and agree with `frame-ancestors 'none'`.
 *   2. Audits `README.md` "## Security headers" code block against vercel.json's
 *      catch-all headers: every header key/value in both directions, CSP compared
 *      directive-by-directive after whitespace normalisation, and every sha256
 *      pin quoted verbatim.
 *   3. Audits `app/index.html` AND — whenever `dist/` exists — every built
 *      `dist/**\/*.html` file (index, all 29 prerendered routes, any other
 *      emitted HTML). Extracts every `<script>` without `src` (of any type),
 *      hashes its exact UTF-8 bytes, and asserts BIDIRECTIONAL set equality
 *      against the pinned sha256 values (no unpinned script, no unused pin).
 *   4. Asserts zero inline event-handler attributes (`\son\w+=`), zero
 *      `javascript:` URLs in HTML outside script/style/comments, and zero `\r`
 *      bytes inside any inline script body (prevents Windows CRLF hash drift).
 *   5. Verifies `scripts/serve-dist.mjs`'s vercel.json header-source compiler
 *      accepts current rules and throws on unsupported path-to-regexp syntax.
 *   6. On hash mismatch, prints the exact replacement `script-src` value.
 *   7. Runs in-process planted-failure controls over copies of the real strings
 *      through the exact same audit instruments (1-byte script mutation, extra
 *      unpinned script, extra unused pin, unsafe HTML/CR, missing frame-ancestors,
 *      re-added X-XSS-Protection, README CSP drift).
 *
 * NOTE on CI execution order (ci.yml:265-272): in the `hardening gates` job,
 * `npm run verify:static` runs BEFORE `npm run build`, so `dist/` does not
 * exist yet during that step. In that pre-build pass this gate audits
 * `app/index.html` + `vercel.json` + `README.md` + all planted controls and
 * records the `dist/` walk as fixtured; post-build (`node verify-csp.mjs` after
 * build, and `verify-csp-dom.mjs` inside `verify:e2e`) walks every
 * `dist/**\/*.html` with `requireDist: true` so CI always enforces built HTML.
 *
 * Run: node verify-csp.mjs [--require-dist]
 */

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeReporter } from './verify-reporter.mjs';
import { compileVercelHeaderSource } from './scripts/serve-dist.mjs';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(APP_DIR, '..');
const VERCEL_PATH = join(REPO_ROOT, 'vercel.json');
const README_PATH = join(REPO_ROOT, 'README.md');
const SOURCE_INDEX_PATH = join(APP_DIR, 'index.html');
const DIST_DIR = join(APP_DIR, 'dist');

/** Every CSP directive other than `script-src`, pinned against a8bd1a6 + -05. */
export const PINNED_OTHER_DIRECTIVES = {
  'default-src': "'self'",
  'style-src': "'self' 'unsafe-inline'",
  'img-src': "'self' data:",
  'connect-src': "'self'",
  'font-src': "'self'",
  'object-src': "'none'",
  'base-uri': "'self'",
  'frame-ancestors': "'none'",
  'form-action': "'self'",
};

/** Parse a CSP header string into `{ directives: Map<name, val>, duplicates }`. */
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

/** Read parsed `headers[]` configuration from `vercel.json`. */
export function readVercelHeadersConfig(vercelPath = VERCEL_PATH) {
  const cfg = JSON.parse(readFileSync(vercelPath, 'utf8'));
  const rules = Array.isArray(cfg.headers) ? cfg.headers : [];
  const rootRule = rules.find((h) => h && h.source === '/(.*)') || null;
  const rootHeaders = Array.isArray(rootRule?.headers)
    ? rootRule.headers.map((h) => ({ key: String(h.key), value: String(h.value) }))
    : [];
  const assetRule = rules.find((h) => h && h.source !== '/(.*)' &&
    Array.isArray(h.headers) &&
    h.headers.some((x) => String(x.key || '').toLowerCase() === 'cache-control')) || null;
  const cspHeader = rootHeaders.find((h) => h.key.toLowerCase() === 'content-security-policy');
  return {
    rules,
    rootRule,
    rootHeaders,
    assetRule,
    cspRaw: cspHeader ? cspHeader.value : null,
  };
}

/** Read the raw `Content-Security-Policy` value from `vercel.json`'s `/(.*)` rule. */
export function readVercelCsp(vercelPath = VERCEL_PATH) {
  return readVercelHeadersConfig(vercelPath).cspRaw;
}

/**
 * Audit vercel.json security-header invariants beyond the inline-script hash check:
 *   - No `X-XSS-Protection` header anywhere in `headers[]`.
 *   - No `Report-To` or `Reporting-Endpoints` header anywhere in `headers[]` (no CSP reporting).
 *   - `X-Frame-Options` in `/(.*)` is `'DENY'`.
 *   - `frame-ancestors` in `/(.*)` CSP is `"'none'"` (agrees with `DENY`).
 *   - `form-action` in `/(.*)` CSP is `"'self'"`.
 *   - No `report-uri` or `report-to` directive in `/(.*)` CSP.
 */
export function auditVercelSecurityHeaders(rules) {
  const errors = [];
  const xssHits = [];
  const reportHeaderHits = [];
  for (const rule of Array.isArray(rules) ? rules : []) {
    for (const h of Array.isArray(rule?.headers) ? rule.headers : []) {
      const k = String(h?.key || '').toLowerCase();
      if (k === 'x-xss-protection') {
        xssHits.push(`${rule.source}: ${h.key}=${h.value}`);
      }
      if (k === 'report-to' || k === 'reporting-endpoints') {
        reportHeaderHits.push(`${rule.source}: ${h.key}=${h.value}`);
      }
    }
  }
  if (xssHits.length) {
    errors.push(`deprecated X-XSS-Protection header present: ${xssHits.join('; ')}`);
  }
  if (reportHeaderHits.length) {
    errors.push(`CSP reporting header present (forbidden by privacy decision): ${reportHeaderHits.join('; ')}`);
  }

  const rootRule = (Array.isArray(rules) ? rules : []).find((r) => r && r.source === '/(.*)');
  const rootHeaders = Array.isArray(rootRule?.headers) ? rootRule.headers : [];
  const xfo = rootHeaders.find((h) => String(h?.key || '').toLowerCase() === 'x-frame-options');
  const xfoVal = xfo ? String(xfo.value) : null;
  if (xfoVal !== 'DENY') {
    errors.push(`X-Frame-Options must be "DENY", got ${xfoVal === null ? '(missing)' : `"${xfoVal}"`}`);
  }

  const csp = rootHeaders.find((h) => String(h?.key || '').toLowerCase() === 'content-security-policy');
  const { directives } = parseCsp(csp?.value || '');
  const frameAncestors = directives.get('frame-ancestors') ?? null;
  const formAction = directives.get('form-action') ?? null;
  const reportDirectiveHits = [];
  if (directives.has('report-uri')) reportDirectiveHits.push(`report-uri ${directives.get('report-uri')}`);
  if (directives.has('report-to')) reportDirectiveHits.push(`report-to ${directives.get('report-to')}`);

  if (frameAncestors !== "'none'") {
    errors.push(`CSP frame-ancestors must be "'none'" (agreeing with X-Frame-Options: DENY), got ${frameAncestors === null ? '(missing)' : `"${frameAncestors}"`}`);
  }
  if (formAction !== "'self'") {
    errors.push(`CSP form-action must be "'self'", got ${formAction === null ? '(missing)' : `"${formAction}"`}`);
  }
  if (reportDirectiveHits.length) {
    errors.push(`CSP reporting directive present (forbidden by privacy decision): ${reportDirectiveHits.join('; ')}`);
  }

  return {
    ok: errors.length === 0,
    errors,
    xssHits,
    reportHeaderHits,
    reportDirectiveHits,
    xFrameOptions: xfoVal,
    frameAncestors,
    formAction,
    frameAgreement: xfoVal === 'DENY' && frameAncestors === "'none'",
  };
}

/**
 * Extract and parse the fenced HTTP-header block inside README.md's
 * `## Security headers` section (supporting RFC 7230 indented continuations).
 */
export function parseReadmeSecurityHeaders(readmeText) {
  const errors = [];
  const headers = new Map();
  const sectionMatch = /(?:^|\r?\n)## Security headers\b\r?\n([\s\S]*?)(?=\r?\n## |\r?\n---\s*(?:\r?\n|$)|$)/.exec(readmeText);
  if (!sectionMatch) {
    return { ok: false, block: null, headers, errors: ['README.md missing "## Security headers" section'] };
  }
  const blockMatch = /```[^\r\n]*\r?\n([\s\S]*?)\r?\n```/.exec(sectionMatch[1]);
  if (!blockMatch) {
    return { ok: false, block: null, headers, errors: ['README.md "## Security headers" missing fenced code block'] };
  }
  const block = blockMatch[1];
  let currentKeyLower = null;
  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine.trim()) {
      currentKeyLower = null;
      continue;
    }
    if (/^\s+/.test(rawLine)) {
      if (!currentKeyLower) {
        errors.push(`unexpected indented continuation line: "${rawLine}"`);
        continue;
      }
      const entry = headers.get(currentKeyLower);
      entry.value = `${entry.value} ${rawLine.trim()}`;
      continue;
    }
    const colon = rawLine.indexOf(':');
    if (colon <= 0) {
      errors.push(`malformed header line in README Security headers block: "${rawLine}"`);
      currentKeyLower = null;
      continue;
    }
    const key = rawLine.slice(0, colon).trim();
    const value = rawLine.slice(colon + 1).trim();
    const lower = key.toLowerCase();
    if (headers.has(lower)) {
      errors.push(`duplicate header "${key}" in README Security headers block`);
    }
    headers.set(lower, { key, value });
    currentKeyLower = lower;
  }
  return { ok: errors.length === 0, block, headers, errors };
}

/**
 * Compare README.md's `## Security headers` fenced block against vercel.json's
 * `/(.*)` catch-all headers in BOTH directions:
 *   - Exact same header key set.
 *   - Every non-CSP header value matches vercel.json verbatim.
 *   - `Content-Security-Policy` matches directive-by-directive after whitespace
 *     normalisation, and every sha256 pin from vercel.json appears quoted verbatim.
 */
export function auditReadmeSecurityHeaders(readmeText, rootHeaders) {
  const parsed = parseReadmeSecurityHeaders(readmeText);
  const errors = [...parsed.errors];
  if (!parsed.block) {
    return { ok: false, errors, headerCount: 0, expectedCount: Array.isArray(rootHeaders) ? rootHeaders.length : 0, matchedHeaders: 0 };
  }

  const vercelMap = new Map();
  for (const h of Array.isArray(rootHeaders) ? rootHeaders : []) {
    vercelMap.set(String(h.key).toLowerCase(), { key: String(h.key), value: String(h.value) });
  }

  for (const [lower, vh] of vercelMap.entries()) {
    if (!parsed.headers.has(lower)) {
      errors.push(`README missing vercel.json header "${vh.key}"`);
    }
  }
  for (const [lower, rh] of parsed.headers.entries()) {
    if (!vercelMap.has(lower)) {
      errors.push(`README lists extra header "${rh.key}" absent from vercel.json`);
    }
  }

  let matchedHeaders = 0;
  for (const [lower, vh] of vercelMap.entries()) {
    const rh = parsed.headers.get(lower);
    if (!rh) continue;
    if (lower !== 'content-security-policy') {
      const rVal = rh.value.replace(/\s+/g, ' ').trim();
      const vVal = vh.value.replace(/\s+/g, ' ').trim();
      if (rVal !== vVal) {
        errors.push(`README header "${vh.key}" mismatch: expected "${vVal}", got "${rVal}"`);
      } else {
        matchedHeaders++;
      }
      continue;
    }

    // CSP: compare directive-by-directive after whitespace normalisation
    const vCsp = parseCsp(vh.value);
    const rCsp = parseCsp(rh.value);
    const cspErrs = [];
    if (rCsp.duplicates.length) {
      cspErrs.push(`README CSP duplicate directive(s): ${rCsp.duplicates.join(', ')}`);
    }
    for (const [dir, vVal] of vCsp.directives.entries()) {
      const rVal = rCsp.directives.get(dir);
      if (rVal === undefined) {
        cspErrs.push(`README CSP missing directive "${dir}"`);
      } else if (rVal !== vVal) {
        cspErrs.push(`README CSP "${dir}" mismatch: expected "${vVal}", got "${rVal}"`);
      }
    }
    for (const dir of rCsp.directives.keys()) {
      if (!vCsp.directives.has(dir)) {
        cspErrs.push(`README CSP has unexpected extra directive "${dir}"`);
      }
    }
    // Every sha256 pin from vercel.json must be quoted verbatim in README CSP
    const vPins = (vCsp.directives.get('script-src') || '').match(/'sha256-[A-Za-z0-9+/]+=*'/g) || [];
    for (const pin of vPins) {
      if (!rh.value.includes(pin)) {
        cspErrs.push(`README CSP missing verbatim quoted pin ${pin}`);
      }
    }
    if (cspErrs.length) errors.push(...cspErrs);
    else matchedHeaders++;
  }

  return {
    ok: errors.length === 0,
    errors,
    headerCount: parsed.headers.size,
    expectedCount: vercelMap.size,
    matchedHeaders,
  };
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

/** Run the full static CSP + security-headers audit and report via `verify-reporter.mjs`. */
export function runStaticCspGate({ requireDist = false } = {}) {
  const R = makeReporter('verify-csp');

  const vercelCfg = readVercelHeadersConfig();
  const { rules, rootHeaders, cspRaw } = vercelCfg;
  R.ok(typeof cspRaw === 'string' && cspRaw.length > 0,
    'vercel.json /(.*) declares Content-Security-Policy');
  if (!cspRaw) return R.finish();

  const srcHtml = readFileSync(SOURCE_INDEX_PATH, 'utf8');
  const srcAudit = auditCspDocuments(cspRaw, [{ name: 'app/index.html', html: srcHtml }]);
  const hdrAudit = auditVercelSecurityHeaders(rules);

  // ── §1 · vercel.json CSP & security-header policy ──────────────────────
  R.group('§1 · vercel.json CSP & security headers (pinned a8bd1a6 + -05)');
  R.ok(srcAudit.hasSelf, "script-src includes 'self'");
  R.ok(srcAudit.forbidden.length === 0,
    "script-src contains no 'unsafe-inline', 'unsafe-eval', 'strict-dynamic', or nonce",
    srcAudit.forbidden.join(', '));
  R.ok(srcAudit.unknownTokens.length === 0,
    "script-src contains only 'self' and sha256 pins",
    srcAudit.unknownTokens.join(', '));
  R.ok(srcAudit.pinnedHashes.length === 3,
    `script-src pins exactly 3 sha256 hashes (got ${srcAudit.pinnedHashes.length})`);
  R.ok(srcAudit.duplicatePins.length === 0, 'no duplicate sha256 pins in script-src');
  R.ok(srcAudit.directiveMismatches.length === 0,
    'all other CSP directives equal pinned a8bd1a6 + -05 copy (incl. frame-ancestors & form-action)',
    srcAudit.directiveMismatches.join('; '));
  R.ok(hdrAudit.xssHits.length === 0,
    'vercel.json declares zero X-XSS-Protection headers (deprecated header dropped)',
    hdrAudit.xssHits.join('; '));
  R.ok(hdrAudit.xFrameOptions === 'DENY',
    `X-Frame-Options is exactly "DENY" (got ${JSON.stringify(hdrAudit.xFrameOptions)})`);
  R.ok(hdrAudit.frameAgreement,
    "frame-ancestors is 'none' and agrees with X-Frame-Options: DENY",
    hdrAudit.errors.join('; '));
  R.ok(hdrAudit.reportDirectiveHits.length === 0,
    'vercel.json CSP declares no report-uri or report-to directive (Aqua decision: no CSP reporting)',
    hdrAudit.reportDirectiveHits.join('; '));
  R.ok(hdrAudit.reportHeaderHits.length === 0,
    'vercel.json declares no Report-To or Reporting-Endpoints header',
    hdrAudit.reportHeaderHits.join('; '));

  // ── §1b · README.md Security headers parity with vercel.json ───────────
  R.group('§1b · README.md "Security headers" block matches vercel.json');
  const readmeText = readFileSync(README_PATH, 'utf8');
  const readmeAudit = auditReadmeSecurityHeaders(readmeText, rootHeaders);
  R.ok(readmeAudit.ok,
    `README.md Security headers block matches all ${readmeAudit.expectedCount} vercel.json catch-all headers and CSP directives verbatim`,
    readmeAudit.errors.join(' | '));

  // ── §1c · serve-dist vercel.json header-source matcher validation ──────
  R.group('§1c · serve-dist.mjs vercel.json header-source matcher');
  let allSourcesCompile = true;
  let compileErr = '';
  for (const rule of rules) {
    try { compileVercelHeaderSource(rule.source); }
    catch (e) { allSourcesCompile = false; compileErr = String(e.message || e); break; }
  }
  R.ok(allSourcesCompile && rules.length >= 2,
    `serve-dist compileVercelHeaderSource accepts all ${rules.length} current vercel.json header rules`,
    compileErr);
  const badSources = ['/api/:path', '/api/*', '/foo{/:bar}'];
  const badRejected = badSources.every((src) => {
    try { compileVercelHeaderSource(src); return false; }
    catch { return true; }
  });
  R.ok(badRejected,
    'serve-dist compileVercelHeaderSource throws on unsupported path-to-regexp syntax (:param, bare *, {})');

  // ── §2 · app/index.html source audit ───────────────────────────────────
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
    R.ok(distFiles.length >= 28,
      `dist/**/*.html floor: found ${distFiles.length} built HTML files (>= 28 expected: 27 routes + 404.html)`);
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
      'every vercel.json pin matches at least one inline script in dist/**/*.html (bidirectional equality)',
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

  // ── §4 · planted-failure controls (in-process over copies of real data) ──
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

    // Control 5: CSP without frame-ancestors -> RED
    const noFrameAncCsp = cspRaw.replace(/\s*frame-ancestors\s+'none';?/, '');
    R.ok(noFrameAncCsp !== cspRaw, 'CONTROL 5 precondition: stripped frame-ancestors from real CSP copy');
    const c5Doc = auditCspDocuments(noFrameAncCsp, [{ name: baseName, html: baseHtml }]);
    const c5Rules = rules.map((r) =>
      r.source !== '/(.*)' ? r : {
        ...r,
        headers: r.headers.map((h) =>
          String(h.key).toLowerCase() === 'content-security-policy' ? { ...h, value: noFrameAncCsp } : h),
      });
    const c5Hdr = auditVercelSecurityHeaders(c5Rules);
    R.ok(!c5Doc.ok && !c5Hdr.ok && c5Hdr.frameAncestors === null,
      'CONTROL 5: CSP without frame-ancestors goes RED in both directive and header audits');

    // Control 6: X-XSS-Protection re-added -> RED
    const xssRules = rules.map((r) =>
      r.source !== '/(.*)' ? r : {
        ...r,
        headers: [...r.headers, { key: 'X-XSS-Protection', value: '1; mode=block' }],
      });
    const c6 = auditVercelSecurityHeaders(xssRules);
    R.ok(!c6.ok && c6.xssHits.length === 1,
      'CONTROL 6: re-adding deprecated X-XSS-Protection goes RED');

    // Control 7: README CSP differing by one directive -> RED
    const driftedReadme = readmeText.replace("form-action 'self';", "form-action https://evil.example;");
    R.ok(driftedReadme !== readmeText, 'CONTROL 7 precondition: mutated one CSP directive in README copy');
    const c7 = auditReadmeSecurityHeaders(driftedReadme, rootHeaders);
    R.ok(!c7.ok && c7.errors.some((e) => e.includes('form-action')),
      'CONTROL 7: README CSP differing by one directive goes RED',
      c7.errors.join(' | '));

    // Control 8: adding report-uri or report-to directive to CSP -> RED
    const withReportUriCsp = `${cspRaw} report-uri /api/csp-report;`;
    const withReportToCsp = `${cspRaw} report-to csp-endpoint;`;
    const c8UriDoc = auditCspDocuments(withReportUriCsp, [{ name: baseName, html: baseHtml }]);
    const c8ToDoc = auditCspDocuments(withReportToCsp, [{ name: baseName, html: baseHtml }]);
    const c8UriHdr = auditVercelSecurityHeaders(rules.map((r) =>
      r.source !== '/(.*)' ? r : {
        ...r,
        headers: r.headers.map((h) =>
          String(h.key).toLowerCase() === 'content-security-policy' ? { ...h, value: withReportUriCsp } : h),
      }));
    const c8ToHdr = auditVercelSecurityHeaders(rules.map((r) =>
      r.source !== '/(.*)' ? r : {
        ...r,
        headers: r.headers.map((h) =>
          String(h.key).toLowerCase() === 'content-security-policy' ? { ...h, value: withReportToCsp } : h),
      }));
    R.ok(!c8UriDoc.ok && !c8ToDoc.ok && !c8UriHdr.ok && c8UriHdr.reportDirectiveHits.length === 1 && !c8ToHdr.ok && c8ToHdr.reportDirectiveHits.length === 1,
      'CONTROL 8: adding report-uri or report-to to CSP goes RED in both directive and header audits');

    // Control 9: adding Report-To or Reporting-Endpoints header to vercel.json -> RED
    const c9ReportTo = auditVercelSecurityHeaders(rules.map((r) =>
      r.source !== '/(.*)' ? r : {
        ...r,
        headers: [...r.headers, { key: 'Report-To', value: '{"group":"csp","max_age":10886400,"endpoints":[{"url":"https://xmr.irish/api/csp"}]}' }],
      }));
    const c9Endpoints = auditVercelSecurityHeaders(rules.map((r) =>
      r.source !== '/(.*)' ? r : {
        ...r,
        headers: [...r.headers, { key: 'Reporting-Endpoints', value: 'csp="https://xmr.irish/api/csp"' }],
      }));
    R.ok(!c9ReportTo.ok && c9ReportTo.reportHeaderHits.length === 1 && !c9Endpoints.ok && c9Endpoints.reportHeaderHits.length === 1,
      'CONTROL 9: adding Report-To or Reporting-Endpoints header to vercel.json goes RED');
  }

  return R.finish();
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const requireDist = process.argv.includes('--require-dist');
  const code = runStaticCspGate({ requireDist });
  process.exit(code);
}
