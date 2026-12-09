#!/usr/bin/env node
/**
 * verify-csp-dom.mjs — live browser Content-Security-Policy verification.
 *
 * Wired into `verify:e2e` directly after `verify-origins.mjs` (mid-chain, NOT
 * at the tail). Serves `dist/` through `scripts/serve-dist.mjs`, reads the
 * exact `Content-Security-Policy` header from `vercel.json` at runtime, and
 * injects it onto every `document` response via Playwright `ctx.route`.
 *
 * What it proves:
 *   0. Post-build `dist/**\/*.html` parity (`auditCspDocuments` with
 *      `requireDist: true` — guarantees CI audits all built HTML after Build).
 *   1. Every route in `scripts/routes.mjs` (`ROUTES`, 19 routes) × 2 widths
 *      (`1440x900` and `390x844`) loads with ZERO `securitypolicyviolation`
 *      events and ZERO console `"Content Security Policy"` errors under the
 *      exact `vercel.json` CSP.
 *   2. The pre-paint theme script ran under the pinned hash: localStorage is
 *      set to a non-default theme (`indigo`), and `<html data-theme>` equals
 *      `indigo` at BOTH `readyState === 'interactive'` (before deferred module
 *      JS executes) AND `DOMContentLoaded`.
 *   3. The pre-paint `cb-pending` script ran under the pinned hash and matches
 *      `gate.ts#coldBootWillRender` on both polarities:
 *        • with `coldBootOff(ctx)` (`__XMR_COLDBOOT__ = "off"`): `cb-pending`
 *          is absent on all 19 routes × 2 widths while `__xmriColdBootWillRender`
 *          is defined on every route.
 *        • without `coldBootOff` (fresh context): `/` stamps `cb-pending` and
 *          `__xmriCbT0` pre-paint; `/live/mempool` does not.
 *   4. Positive control: mutating one character of the theme script's sha256
 *      pin in the injected CSP header fires >= 1 `securitypolicyviolation`,
 *      prevents the pre-paint theme stamp at `readyState === 'interactive'`
 *      (remains `'classic'`), and leaves the other valid pins working.
 *
 * Run: (node scripts/serve-dist.mjs &) && npm run wait-preview && node verify-csp-dom.mjs
 */

import { readFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, coldBootOff, launchChromium } from './verify-lib.mjs';
import { makeReporter } from './verify-reporter.mjs';
import { ROUTES } from './scripts/routes.mjs';
import { coldBootWillRender, COLDBOOT_OFF } from './src/coldboot/gate.ts';
import { auditCspDocuments, readVercelCsp, walkDistHtml } from './verify-csp.mjs';

const APP_DIR = dirname(fileURLToPath(import.meta.url));
const R = makeReporter('verify-csp-dom');

const NON_DEFAULT_THEME = 'indigo';
const WIDTHS = [
  { label: '1440', viewport: { width: 1440, height: 900 } },
  { label: '390', viewport: { width: 390, height: 844 } },
];

const cspHeader = readVercelCsp();
R.ok(typeof cspHeader === 'string' && cspHeader.length > 0,
  'read Content-Security-Policy from vercel.json at runtime');
if (!cspHeader) process.exit(R.finish());

// ── §0 · post-build dist/**/*.html hash parity (always runs after Build) ──
R.group('§0 · post-build dist/**/*.html hash parity');
{
  const distFiles = walkDistHtml();
  R.ok(distFiles.length >= 29,
    `post-build dist/**/*.html floor: ${distFiles.length} HTML files (>= 29)`);
  const docs = distFiles.map((f) => ({
    name: relative(APP_DIR, f).replace(/\\/g, '/'),
    html: readFileSync(f, 'utf8'),
  }));
  const audit = auditCspDocuments(cspHeader, docs);
  R.ok(audit.ok,
    `all ${docs.length} built dist/**/*.html files match vercel.json CSP pins with zero CR/unsafe patterns`,
    audit.errors.join(' | '));
}

/** Attach `csp` to every document response and abort `/api/*` noise. */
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
      window.__prePaint.willRenderAtInteractive = typeof window.__xmriColdBootWillRender === 'function';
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
  /* ── §1 · full route sweep (19 routes × 2 widths) under real vercel.json CSP ── */
  R.group(`§1 · all ${ROUTES.length} routes × 2 widths (1440, 390) under vercel.json CSP`);

  let totalViolations = 0;
  let totalConsoleCsp = 0;
  let themeFailures = [];
  let cbFailures = [];

  for (const { label, viewport } of WIDTHS) {
    const ctx = await browser.newContext({ viewport });
    await coldBootOff(ctx);
    await installPrePaintObserver(ctx, NON_DEFAULT_THEME);
    await attachCspRoute(ctx, cspHeader);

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
      const expectedCb = coldBootWillRender(COLDBOOT_OFF, route);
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
    `pre-paint cb-pending script executed and matched coldBootWillRender("${COLDBOOT_OFF}", route) on all ${ROUTES.length * WIDTHS.length} loads`,
    cbFailures.slice(0, 5).join('; '));

  /* ── §2 · cb-pending positive polarity (fresh context without coldBootOff) ── */
  R.group('§2 · cb-pending positive polarity without coldBootOff (/ stamps cb-pending; /live/mempool does not)');
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await installPrePaintObserver(ctx, NON_DEFAULT_THEME);
    await attachCspRoute(ctx, cspHeader);
    const page = await ctx.newPage();
    const consoleCsp = [];
    page.on('console', (msg) => {
      if (/Content Security Policy/i.test(msg.text())) consoleCsp.push(msg.text());
    });

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForTimeout(200);
    const homeSnap = await page.evaluate(() => ({
      violations: window.__cspViolations || [],
      prePaint: window.__prePaint || {},
    }));

    R.ok(homeSnap.violations.length === 0 && consoleCsp.length === 0,
      'ColdBoot path on / produces zero CSP violations');
    R.ok(homeSnap.prePaint.cbPendingAtInteractive === coldBootWillRender(undefined, '/') &&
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
    R.ok(memSnap.prePaint.cbPendingAtInteractive === coldBootWillRender(undefined, '/live/mempool') &&
         memSnap.prePaint.cbPendingAtInteractive === false &&
         memSnap.prePaint.cbT0TypeAtInteractive === 'undefined',
      `on /live/mempool without bypass, cb-pending is NOT stamped (cbPending=${memSnap.prePaint.cbPendingAtInteractive}, __xmriCbT0=${memSnap.prePaint.cbT0TypeAtInteractive})`);

    await ctx.close();
  }

  /* ── §3 · positive control: alter theme script's pin -> violation + no stamp ── */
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
} finally {
  await browser.close();
}

process.exit(R.finish());
