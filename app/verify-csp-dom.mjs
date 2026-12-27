#!/usr/bin/env node
/**
 * verify-csp-dom.mjs — live browser Content-Security-Policy & headers gate.
 *
 * Wired into `verify:e2e` directly after `verify-origins.mjs` (mid-chain, NOT
 * at the tail). Exercises `dist/` served by `scripts/serve-dist.mjs` under the
 * real production headers read from `vercel.json`.
 *
 * What it proves:
 *   0a. Post-build `dist/**\/*.html` parity (`auditCspDocuments` with
 *       `>= 29` HTML floor — guarantees CI audits all built HTML after Build).
 *   0b. `serve-dist.mjs` HTTP header parity against `vercel.json` on `/`,
 *       `/live/mempool`, one hashed `.js` asset (incl. immutable Cache-Control),
 *       and `/api/status` (501). Fails if headers are missing (prevents CI
 *       from running with `SERVE_DIST_NO_HEADERS=1`) or `X-XSS-Protection` is
 *       present.
 *   1.  Every route in `scripts/routes.mjs` (`ROUTES`, 19 routes) × 2 widths
 *       (`1440x900` and `390x844`) loads under `serve-dist`'s real CSP with
 *       ZERO `securitypolicyviolation` events and ZERO console CSP errors.
 *   2.  Pre-paint theme script (`data-theme="indigo"`) and `cb-pending` script
 *       both run under their pinned hashes (both polarities verified).
 *   3.  Positive control: mutating one character of the theme script's sha256
 *       pin via `ctx.route` fires >= 1 `securitypolicyviolation`, logs a
 *       console CSP error, blocks pre-paint theme stamping, and leaves the
 *       second valid pin working.
 *   4.  `frame-ancestors 'none'` / `X-Frame-Options: DENY`: cross-origin
 *       framing of `/` from `about:blank` is refused by Chromium; control
 *       stripping both headers from that one response allows the iframe to load.
 *   5.  `form-action 'self'`: submitting a form on `/live/mempool` to
 *       `https://evil.example/x` triggers a `form-action` CSP violation and
 *       leaves the URL unchanged; same-origin control `/live/mempool?q=1`
 *       causes zero violations and navigates.
 *
 * Run: (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-csp-dom.mjs
 */

import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, coldBootOff, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { ROUTES } from './scripts/routes.mjs';
import { bootWillRun, COLDBOOT_OFF } from './src/landing/boot/gate.ts';
import {
  auditCspDocuments,
  readVercelHeadersConfig,
  walkDistHtml,
} from './verify-csp.mjs';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
/** Whether index.html has to announce a boot at an address, to a reader who is new here, on a machine that can draw it. */
const boots = (flag, address) => bootWillRun(flag, address, false, false, false, () => true);
const R = makeReporter('verify-csp-dom');

const NON_DEFAULT_THEME = 'indigo';
const WIDTHS = [
  { label: '1440', viewport: { width: 1440, height: 900 } },
  { label: '390', viewport: { width: 390, height: 844 } },
];

const { rootHeaders, assetRule, cspRaw: cspHeader } = readVercelHeadersConfig();
R.ok(typeof cspHeader === 'string' && cspHeader.length > 0,
  'read Content-Security-Policy from vercel.json at runtime');
if (!cspHeader) process.exit(R.finish());

// ── §0a · post-build dist/**/*.html hash parity (always runs after Build) ──
R.group('§0a · post-build dist/**/*.html hash parity');
{
  const distFiles = walkDistHtml();
  R.ok(distFiles.length >= 29,
    `post-build dist/**/*.html floor: ${distFiles.length} HTML files (>= 29: 28 routes + 404.html)`);
  const docs = distFiles.map((f) => ({
    name: relative(APP_DIR, f).replace(/\\/g, '/'),
    html: readFileSync(f, 'utf8'),
  }));
  const audit = auditCspDocuments(cspHeader, docs);
  R.ok(audit.ok,
    `all ${docs.length} built dist/**/*.html files match vercel.json CSP pins with zero CR/unsafe patterns`,
    audit.errors.join(' | '));
}

// ── §0b · serve-dist HTTP header parity with vercel.json ───────────────────
R.group('§0b · serve-dist HTTP header parity against vercel.json (fails if SERVE_DIST_NO_HEADERS=1)');
{
  const distIndex = readFileSync(join(APP_DIR, 'dist', 'index.html'), 'utf8');
  const assetMatch = /<script\b[^>]*\bsrc="(\/assets\/[^"]+\.js)"/i.exec(distIndex);
  R.ok(assetMatch !== null,
    `discovered hashed entry .js asset from dist/index.html (${assetMatch ? assetMatch[1] : 'missing'})`);
  const assetPath = assetMatch ? assetMatch[1] : null;
  const expectedAssetCacheControl = assetRule?.headers?.find(
    (h) => String(h.key).toLowerCase() === 'cache-control',
  )?.value ?? null;

  const targets = [
    { path: '/', expectedStatus: 200, isAsset: false },
    { path: '/live/mempool', expectedStatus: 200, isAsset: false },
    ...(assetPath ? [{ path: assetPath, expectedStatus: 200, isAsset: true }] : []),
    { path: '/api/status', expectedStatus: 501, isAsset: false },
  ];

  for (const t of targets) {
    const res = await fetch(`${BASE}${t.path}`);
    await res.arrayBuffer();
    R.ok(res.status === t.expectedStatus,
      `serve-dist ${t.path} returns HTTP ${t.expectedStatus} (got ${res.status})`);

    const mismatches = [];
    for (const h of rootHeaders) {
      const got = res.headers.get(h.key);
      if (got !== h.value) {
        mismatches.push(`${h.key}: expected ${JSON.stringify(h.value)}, got ${JSON.stringify(got)}`);
      }
    }
    const gotXss = res.headers.get('x-xss-protection');
    if (gotXss !== null) {
      mismatches.push(`unexpected X-XSS-Protection: ${JSON.stringify(gotXss)}`);
    }
    R.ok(mismatches.length === 0,
      `serve-dist ${t.path} matches all ${rootHeaders.length} vercel.json catch-all headers and omits X-XSS-Protection`,
      mismatches.join(' | '));

    if (t.isAsset) {
      const gotCc = res.headers.get('cache-control');
      R.ok(gotCc === expectedAssetCacheControl && typeof expectedAssetCacheControl === 'string',
        `serve-dist ${t.path} carries immutable Cache-Control (${gotCc})`,
        `expected ${JSON.stringify(expectedAssetCacheControl)}, got ${JSON.stringify(gotCc)}`);
    }
  }
}

/** Override `content-security-policy` on document responses (used by §3 control). */
async function attachCspRoute(ctx, csp) {
  await ctx.route('**/api/**', (route) => route.abort());
  await ctx.route('**/*', async (route) => {
    const req = route.request();
    if (req.resourceType() !== 'document') return route.continue();
    const res = await route.fetch();
    const headers = { ...res.headers(), 'content-security-policy': csp };
    await route.fulfill({ response: res, headers });
  });
}

/** Capture pre-paint `data-theme`, `cb-pending`, `__xmriCbT0`, and
 *  `securitypolicyviolation` events before any page script executes. */
async function installPrePaintObserver(ctx, themeToStore) {
  await ctx.addInitScript((theme) => {
    try { localStorage.setItem('xmri.theme', theme); } catch { /* ignore */ }
    window.__cspViolations = [];
    window.__prePaint = {
      interactiveCaptured: false,
      themeAtInteractive: null,
      cbPendingAtInteractive: null,
      cbT0TypeAtInteractive: null,
      willRenderAtInteractive: false,
      dclCaptured: false,
      themeAtDCL: null,
    };
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspViolations.push({
        violatedDirective: e.violatedDirective,
        effectiveDirective: e.effectiveDirective,
        blockedURI: e.blockedURI,
      });
    });
    const captureInteractive = () => {
      if (window.__prePaint.interactiveCaptured) return;
      window.__prePaint.interactiveCaptured = true;
      window.__prePaint.themeAtInteractive = document.documentElement.getAttribute('data-theme');
      window.__prePaint.cbPendingAtInteractive = document.documentElement.classList.contains('cb-pending');
      window.__prePaint.cbT0TypeAtInteractive = typeof window.__xmriCbT0;
      window.__prePaint.willRenderAtInteractive = typeof window.__xmriBootWillRun === 'function';
    };
    document.addEventListener('readystatechange', () => {
      if (document.readyState === 'interactive') captureInteractive();
    });
    document.addEventListener('DOMContentLoaded', () => {
      captureInteractive();
      window.__prePaint.dclCaptured = true;
      window.__prePaint.themeAtDCL = document.documentElement.getAttribute('data-theme');
    });
  }, themeToStore);
}

const { browser, engine } = await launchChromium();
R.info(`engine: ${engine}`);

try {
  // ── §1 · full route sweep (19 routes × 2 widths) under serve-dist real CSP ──
  R.group(`§1 · all ${ROUTES.length} routes × 2 widths (1440, 390) under serve-dist real CSP`);

  let totalViolations = 0;
  let totalConsoleCsp = 0;
  let themeFailures = [];
  let cbFailures = [];

  for (const { label, viewport } of WIDTHS) {
    const ctx = await browser.newContext({ viewport });
    await coldBootOff(ctx);
    await installPrePaintObserver(ctx, NON_DEFAULT_THEME);
    await ctx.route('**/api/**', (route) => route.abort());

    const page = await ctx.newPage();
    const consoleCsp = [];
    page.on('console', (msg) => {
      const txt = msg.text();
      if (/Content Security Policy/i.test(txt)) consoleCsp.push(txt);
    });

    for (const route of ROUTES) {
      const beforeConsole = consoleCsp.length;
      await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
      // Allow deferred module + speculationrules parsing to surface any violation
      await page.waitForTimeout(150);

      const snap = await page.evaluate(() => ({
        violations: window.__cspViolations || [],
        prePaint: window.__prePaint || {},
      }));
      const newConsoleCsp = consoleCsp.slice(beforeConsole);
      totalViolations += snap.violations.length;
      totalConsoleCsp += newConsoleCsp.length;

      if (snap.prePaint.themeAtInteractive !== NON_DEFAULT_THEME || snap.prePaint.themeAtDCL !== NON_DEFAULT_THEME) {
        themeFailures.push(`${label} ${route}: interactive=${snap.prePaint.themeAtInteractive}, dcl=${snap.prePaint.themeAtDCL}`);
      }
      const expectedCb = boots(COLDBOOT_OFF, route);
      if (!snap.prePaint.willRenderAtInteractive || snap.prePaint.cbPendingAtInteractive !== expectedCb) {
        cbFailures.push(`${label} ${route}: willRender=${snap.prePaint.willRenderAtInteractive}, cbPending=${snap.prePaint.cbPendingAtInteractive}, expected=${expectedCb}`);
      }
    }

    await ctx.close();
  }

  R.ok(totalViolations === 0,
    `zero securitypolicyviolation events across ${ROUTES.length * WIDTHS.length} route×width loads (got ${totalViolations})`);
  R.ok(totalConsoleCsp === 0,
    `zero console "Content Security Policy" messages across ${ROUTES.length * WIDTHS.length} loads (got ${totalConsoleCsp})`);
  R.ok(themeFailures.length === 0,
    `pre-paint theme script stamped data-theme="${NON_DEFAULT_THEME}" at interactive & DOMContentLoaded on all ${ROUTES.length * WIDTHS.length} loads`,
    themeFailures.slice(0, 5).join('; '));
  R.ok(cbFailures.length === 0,
    `pre-paint cb-pending script executed and matched bootWillRun("${COLDBOOT_OFF}", route) on all ${ROUTES.length * WIDTHS.length} loads`,
    cbFailures.slice(0, 5).join('; '));

  // ── §2 · cb-pending positive polarity (fresh context without coldBootOff) ──
  R.group('§2 · cb-pending positive polarity without coldBootOff (/ stamps cb-pending; /live/mempool does not)');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await installPrePaintObserver(ctx, NON_DEFAULT_THEME);
    await ctx.route('**/api/**', (route) => route.abort());
    const page = await ctx.newPage();
    const consoleCsp = [];
    page.on('console', (msg) => {
      if (/Content Security Policy/i.test(msg.text())) consoleCsp.push(msg.text());
    });

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    // until the storm is drawn: its script comes after the page, and compiles shaders
    await page.waitForFunction(() => window.__XMR_STAGE__?.phase === 'boot' && window.__XMR_STAGE__.frames > 3, null, { timeout: 20000 }).catch(() => {});
    const homeSnap = await page.evaluate(() => ({
      violations: window.__cspViolations || [],
      prePaint: window.__prePaint || {},
      drawn: window.__XMR_STAGE__?.phase === 'boot' ? window.__XMR_STAGE__.frames : 0,
    }));

    R.ok(homeSnap.violations.length === 0 && consoleCsp.length === 0 && homeSnap.drawn > 3,
      `the boot of / runs (${homeSnap.drawn} frames) and produces zero CSP violations`);
    R.ok(homeSnap.prePaint.cbPendingAtInteractive === boots(undefined, '/') &&
         homeSnap.prePaint.cbPendingAtInteractive === true &&
         homeSnap.prePaint.cbT0TypeAtInteractive === 'number',
      `on / without bypass, cb-pending is stamped pre-paint (cbPending=${homeSnap.prePaint.cbPendingAtInteractive}, __xmriCbT0=${homeSnap.prePaint.cbT0TypeAtInteractive})`);
    R.ok(homeSnap.prePaint.themeAtInteractive === NON_DEFAULT_THEME,
      `on / without bypass, pre-paint theme is "${homeSnap.prePaint.themeAtInteractive}"`);

    await page.goto(`${BASE}/live/mempool`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(150);
    const memSnap = await page.evaluate(() => ({
      violations: window.__cspViolations || [],
      prePaint: window.__prePaint || {},
    }));
    R.ok(memSnap.violations.length === 0 && consoleCsp.length === 0,
      'non-home /live/mempool without bypass produces zero CSP violations');
    R.ok(memSnap.prePaint.cbPendingAtInteractive === boots(undefined, '/live/mempool') &&
         memSnap.prePaint.cbPendingAtInteractive === false &&
         memSnap.prePaint.cbT0TypeAtInteractive === 'undefined',
      `on /live/mempool without bypass, cb-pending is NOT stamped (cbPending=${memSnap.prePaint.cbPendingAtInteractive}, __xmriCbT0=${memSnap.prePaint.cbT0TypeAtInteractive})`);

    await ctx.close();
  }

  // ── §3 · positive control: alter theme script's pin -> violation + no stamp ──
  R.group('§3 · positive control (altered sha256 pin triggers violation and blocks theme pre-paint)');
  {
    const firstPinMatch = /'sha256-([A-Za-z0-9+/]+=*)'/.exec(cspHeader);
    R.ok(firstPinMatch !== null, 'CONTROL precondition: extracted first sha256 pin from vercel.json CSP');
    if (firstPinMatch) {
      const origDigest = firstPinMatch[1];
      const flippedChar = origDigest[0] === 'A' ? 'B' : 'A';
      const badPin = `'sha256-${flippedChar}${origDigest.slice(1)}'`;
      const badCsp = cspHeader.replace(firstPinMatch[0], badPin);

      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await coldBootOff(ctx);
      await installPrePaintObserver(ctx, NON_DEFAULT_THEME);
      await attachCspRoute(ctx, badCsp);
      const page = await ctx.newPage();
      const consoleCsp = [];
      page.on('console', (msg) => {
        if (/Content Security Policy/i.test(msg.text())) consoleCsp.push(msg.text());
      });

      await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 25000 });
      await page.waitForTimeout(200);
      const ctrlSnap = await page.evaluate(() => ({
        violations: window.__cspViolations || [],
        prePaint: window.__prePaint || {},
      }));

      R.ok(ctrlSnap.violations.length >= 1,
        `CONTROL: altered pin fires >= 1 securitypolicyviolation event (got ${ctrlSnap.violations.length})`);
      R.ok(consoleCsp.length >= 1,
        `CONTROL: altered pin logs >= 1 console CSP error (got ${consoleCsp.length})`);
      R.ok(ctrlSnap.prePaint.themeAtInteractive !== NON_DEFAULT_THEME,
        `CONTROL: blocked theme script did NOT stamp data-theme="${NON_DEFAULT_THEME}" pre-paint (interactive="${ctrlSnap.prePaint.themeAtInteractive}")`);
      R.ok(ctrlSnap.prePaint.willRenderAtInteractive === true,
        'CONTROL: second valid pin still allowed cb-pending inline script to execute (proves surgical pin enforcement)');

      await ctx.close();
    }
  }

  // ── §4 · frame-ancestors 'none' (cross-origin iframe refusal + control) ──
  R.group("§4 · frame-ancestors 'none' (cross-origin framing refused; control stripping both headers loads)");
  {
    // Use an ephemeral loopback host (different host+port -> cross-origin to BASE,
    // same Loopback IP address space so Chromium 148 does not pre-block with
    // ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS before evaluating frame-ancestors).
    const outerSrv = createServer((_req, res) => {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><body>cross-origin framer host</body></html>');
    });
    await new Promise((r) => outerSrv.listen(0, '127.0.0.1', r));
    const outerUrl = `http://127.0.0.1:${outerSrv.address().port}/`;
    const baseOrigin = new URL(BASE).origin;
    const outerOrigin = new URL(outerUrl).origin;
    R.ok(outerOrigin !== baseOrigin,
      `§4 precondition: outer host (${outerOrigin}) is cross-origin to serve-dist (${baseOrigin})`);

    try {
      // Blocked path under real serve-dist headers (zero Playwright route rewriting)
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await coldBootOff(ctx);
      await ctx.route('**/api/**', (route) => route.abort());
      const page = await ctx.newPage();
      const frameRefusals = [];
      const reqErrors = [];
      page.on('console', (msg) => {
        const txt = msg.text();
        if (/frame-ancestors|X-Frame-Options|Refused to frame|Refused to display/i.test(txt)) {
          frameRefusals.push(txt);
        }
      });
      page.on('requestfailed', (req) => {
        if (req.url().startsWith(BASE)) reqErrors.push(req.failure()?.errorText || '');
      });

      await page.goto(outerUrl, { waitUntil: 'domcontentloaded' });
      await page.evaluate((src) => {
        const f = document.createElement('iframe');
        f.id = 'frame-probe';
        f.src = src;
        document.body.appendChild(f);
      }, `${BASE}/`);
      await page.waitForTimeout(600);

      const frameHandle = await page.$('#frame-probe');
      const childFrame = frameHandle ? await frameHandle.contentFrame() : null;
      let framedAppLoaded = false;
      let childUrl = childFrame ? childFrame.url() : '(no frame)';
      if (childFrame) {
        try {
          const info = await childFrame.evaluate(() => ({
            title: document.title || '',
            hasRoot: Boolean(document.getElementById('root')),
          }));
          framedAppLoaded = info.hasRoot && /xmr\.irish/i.test(info.title);
        } catch {
          framedAppLoaded = false;
        }
      }

      const lnaHit = reqErrors.some((e) => /LOCAL_NETWORK_ACCESS/i.test(e));
      R.ok(!framedAppLoaded && !lnaHit,
        `cross-origin iframe of ${BASE}/ did NOT load xmr.irish (frameUrl=${childUrl || '(blocked)'}, reqErrors=${reqErrors.join(',') || 'none'})`);
      R.ok(frameRefusals.length >= 1,
        `Chromium logged frame-ancestors / X-Frame-Options refusal (${frameRefusals.length} message(s))`,
        frameRefusals[0] || 'no console refusal logged');
      await ctx.close();

      // Control: strip both Content-Security-Policy and X-Frame-Options from that one response
      const ctrlCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await coldBootOff(ctrlCtx);
      await ctrlCtx.route('**/api/**', (route) => route.abort());
      await ctrlCtx.route(`${BASE}/`, async (route) => {
        const res = await route.fetch();
        const headers = { ...res.headers() };
        delete headers['content-security-policy'];
        delete headers['x-frame-options'];
        await route.fulfill({ response: res, headers });
      });
      const ctrlPage = await ctrlCtx.newPage();
      const ctrlRefusals = [];
      ctrlPage.on('console', (msg) => {
        const txt = msg.text();
        if (/frame-ancestors|X-Frame-Options|Refused to frame|Refused to display/i.test(txt)) {
          ctrlRefusals.push(txt);
        }
      });

      await ctrlPage.goto(outerUrl, { waitUntil: 'domcontentloaded' });
      await ctrlPage.evaluate((src) => {
        const f = document.createElement('iframe');
        f.id = 'frame-control';
        f.src = src;
        document.body.appendChild(f);
      }, `${BASE}/`);
      await ctrlPage.waitForTimeout(800);

      const ctrlHandle = await ctrlPage.$('#frame-control');
      const ctrlFrame = ctrlHandle ? await ctrlHandle.contentFrame() : null;
      let ctrlLoaded = false;
      let ctrlInfo = { url: ctrlFrame ? ctrlFrame.url() : '(no frame)', title: '', hasRoot: false };
      if (ctrlFrame) {
        try {
          const evaluated = await ctrlFrame.evaluate(() => ({
            title: document.title || '',
            hasRoot: Boolean(document.getElementById('root')),
          }));
          ctrlInfo = { url: ctrlFrame.url(), ...evaluated };
          ctrlLoaded = evaluated.hasRoot && /xmr\.irish/i.test(evaluated.title);
        } catch {
          ctrlLoaded = false;
        }
      }

      R.ok(ctrlLoaded && ctrlRefusals.length === 0,
        `CONTROL: stripping CSP + X-Frame-Options allows iframe to load (url=${ctrlInfo.url}, title="${ctrlInfo.title}", hasRoot=${ctrlInfo.hasRoot}, refusals=${ctrlRefusals.length})`);
      await ctrlCtx.close();
    } finally {
      outerSrv.close();
    }
  }

  // ── §5 · form-action 'self' (off-site submit blocked; same-origin allowed) ──
  R.group("§5 · form-action 'self' (off-site submit blocked; same-origin /live/mempool?q=1 navigates)");
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await coldBootOff(ctx);
    await installPrePaintObserver(ctx, NON_DEFAULT_THEME);
    await ctx.route('**/api/**', (route) => route.abort());
    let evilRequests = 0;
    await ctx.route('https://evil.example/**', (route) => {
      evilRequests++;
      return route.abort();
    });

    const page = await ctx.newPage();
    const consoleCsp = [];
    page.on('console', (msg) => {
      if (/Content Security Policy/i.test(msg.text())) consoleCsp.push(msg.text());
    });

    await page.goto(`${BASE}/live/mempool`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(150);

    // Off-site form submit -> must fire form-action violation and keep URL unchanged
    await page.evaluate(() => {
      window.__cspViolations = [];
      const form = document.createElement('form');
      form.method = 'GET';
      form.action = 'https://evil.example/x';
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'q';
      input.value = '1';
      form.appendChild(input);
      document.body.appendChild(form);
      form.submit();
    });
    await page.waitForTimeout(300);

    const evilSnap = await page.evaluate(() => ({
      url: location.href,
      violations: window.__cspViolations || [],
    }));
    const formActionViols = evilSnap.violations.filter(
      (v) => v.violatedDirective === 'form-action' || v.effectiveDirective === 'form-action',
    );
    R.ok(formActionViols.length >= 1,
      `off-site form submit to https://evil.example/x triggers >= 1 form-action violation (got ${formActionViols.length})`,
      JSON.stringify(evilSnap.violations));
    R.ok(evilSnap.url === `${BASE}/live/mempool` && evilRequests === 0,
      `off-site form submit did not navigate or reach evil.example (url=${evilSnap.url}, evilRequests=${evilRequests})`);

    // Control: same-origin form submit -> /live/mempool?q=1 causes zero violations and navigates
    const beforeCtrlConsole = consoleCsp.length;
    await Promise.all([
      page.waitForURL((u) => u.pathname === '/live/mempool' && u.search === '?q=1', { timeout: 10000 }),
      page.evaluate(() => {
        window.__cspViolations = [];
        const form = document.createElement('form');
        form.method = 'GET';
        form.action = '/live/mempool';
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'q';
        input.value = '1';
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
      }),
    ]);
    await page.waitForTimeout(150);

    const sameOriginSnap = await page.evaluate(() => ({
      url: location.href,
      violations: window.__cspViolations || [],
    }));
    const ctrlConsoleViols = consoleCsp.slice(beforeCtrlConsole);
    R.ok(sameOriginSnap.url === `${BASE}/live/mempool?q=1`,
      `CONTROL: same-origin form submit navigated to ${sameOriginSnap.url}`);
    R.ok(sameOriginSnap.violations.length === 0 && ctrlConsoleViols.length === 0,
      `CONTROL: same-origin form submit produced zero CSP violations (events=${sameOriginSnap.violations.length}, console=${ctrlConsoleViols.length})`,
      JSON.stringify({ events: sameOriginSnap.violations, console: ctrlConsoleViols }));

    await ctx.close();
  }
} finally {
  await browser.close();
}

process.exit(R.finish());
