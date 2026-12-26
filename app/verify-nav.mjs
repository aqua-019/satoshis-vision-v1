// verify-nav.mjs — D0726 / D0744 / D0745 / D0746. Navigation semantics.
// Run from app/, against a served dist:
//   node scripts/serve-dist.mjs 4173 &   →   node verify-nav.mjs
//
// Five things this gate holds, none of which any existing gate covered:
//
//   §1 ONE <h1> PER ROUTE. `document.querySelectorAll("#page-title").length`
//      must be exactly 1 on every route in verify-lib's ROUTES. Both failure
//      directions matter: 0 means a page that renders no heading (four of them
//      did — /mempool, /mempool/tx/:txid, the 404 and /simulate) has left
//      AppShell's `<main aria-labelledby="page-title">` pointing at nothing,
//      which is a WORSE accessible name than none at all; 2 means something
//      rendered two PageHeaders, or an .sr-only heading was added to a page
//      that already had a visible one.
//
//   §2 FOCUS AND THE LIVE REGION. After a client-side navigation, focus is on
//      <main id="main"> and the live region names the route. On FIRST load the
//      region is EMPTY — a first page load is announced by the browser, and
//      the prerendered HTML must not carry a stale sentence.
//
//   §3 SCROLL, ON ALL THREE SCROLLERS. This is the substance of D0726 and the
//      reason it needed a hook rather than a one-liner: `.art` is
//      `height:100vh; overflow:hidden`, so above 768px the DOCUMENT never
//      scrolls — `main.main` does, and the mempool page (`[data-mm-root]`) is a
//      third, independent scroller. The two `window.scrollTo(0, 0)` calls this
//      work deleted were no-ops on every desktop for exactly that reason. Each
//      of the three is exercised where it is the real scroller.
//
//   §4 QUERY-STRING IDIOMS. The push/replace policy must be observable in
//      history.length. (§4a — `?v=` pushes and must not clobber `?block=` —
//      was retired in V7-02 with the view switcher that wrote `?v=`.)
//
//   §5 SKIP LINK. Tab once from a fresh load, activate, land on #main.
//
// NO `waitUntil: 'networkidle'` ANYWHERE. The app's FAST polling tier fires
// every 3s, so the network is never idle: idle either races or waits out the
// full timeout. Every navigation below is `domcontentloaded` plus an explicit
// selector — the same correction verify-contrast.mjs carries.
//
// SCROLL EXTENTS ARE MEASURED, NOT ASSUMED. This sandbox reaches no live data,
// so pages boot to their skeletons and several are SHORTER than they are in
// production: at 1440, `/monero` (the overview tab) has zero scrollable
// overflow — less than the 400px this gate wants to park at. The scenarios
// below therefore start on surfaces that are genuinely scrollable in THIS
// environment (`/monero/tech`, 931px; `/live/mempool` at 1440x800, whose static
// page is as high as the live one) and each one asserts up front that its
// target really did reach 400. A restore test that silently ran against an
// unscrollable element would pass forever and prove nothing.

import { BASE, launch, makeReporter, ROUTES, coldBootOffBrowser, assertColdBootBypassed } from './verify-lib.mjs';
import { R as Routes, ROUTES as PRIMARY_ROUTES } from './scripts/routes.mjs';
import { MONERO_TABS } from './src/pages/monero/tabs.ts';
import { EDU_TABS } from './src/pages/_education/tabs.ts';
import { HOME, PAGES, wordOf } from './src/nav/ia.ts';

const R = makeReporter('verify-nav');
const SETTLE = 500;
const TOL = 2;

const { browser, engine } = await launch();
// v6.1.8: ROUTES[0] is '/', so the route walk reaches Home, as do the
// explicit open(page, Routes.HOME) calls and the back-navigation check.
// See verify-lib.mjs's COLD BOOT block.
await coldBootOffBrowser(browser);
R.info(`engine: ${engine}`);
R.info(`base:   ${BASE}`);

/**
 * Every wait below is SOFT: a timeout resolves instead of throwing.
 *
 * This is not laziness about error handling, it is what makes the gate useful
 * when it fails. The first run against a deliberately broken build died at
 * §2's `waitForSelector('#page-title')` and never reported §3, §4 or §5 at all
 * — so a single regression hid four unrelated sections. Timeouts here degrade
 * into the assertion that follows them reading a wrong value and printing ❌,
 * which is the whole point: a gate should say everything that is broken, not
 * the first thing.
 */
const soft = (p) => p.catch(() => null);

/** domcontentloaded + the shell selector. Never networkidle — see the header. */
async function open(page, route) {
  await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
  await soft(page.waitForSelector('.art-stage', { timeout: 20000 }));
  // v6.1.8 PRECONDITION, centralised here because every navigation in
  // this file goes through open(). Home only — the splash exists on no
  // other route, and asserting its absence elsewhere would manufacture
  // passes that mean nothing.
  if (route === '/' || route === Routes.HOME) await assertColdBootBypassed(page, R, route);
}

/** Wait for at least one #page-title to be in the DOM. `waitForSelector`
 *  cannot be used for this: four pages render theirs as `.sr-only`, and a
 *  visibility-gated wait on a 1×1 clipped box is engine-dependent. */
const waitForHeading = (page, timeout = 12000) =>
  soft(page.waitForFunction(() => document.querySelectorAll('#page-title').length > 0, null, { timeout }));

const navDebug = (page) => page.evaluate(() => window.__XMR_NAV_DEBUG__ || null);

const scrollTops = (page) =>
  page.evaluate(() => {
    const de = document.scrollingElement;
    const m = document.querySelector('main.main');
    const p = document.querySelector('[data-mm-root]');
    return {
      doc: de ? de.scrollTop : null,
      main: m ? m.scrollTop : null,
      mempool: p ? p.scrollTop : null,
      docMax: de ? de.scrollHeight - de.clientHeight : null,
      mainMax: m ? m.scrollHeight - m.clientHeight : null,
      mempoolMax: p ? p.scrollHeight - p.clientHeight : null,
    };
  });

/** Park one scroller at `to` and give the rAF-coalesced save one frame to land. */
async function parkScroll(page, selector, to) {
  await page.evaluate(
    ([sel, y]) => {
      const el = sel === 'doc' ? document.scrollingElement : document.querySelector(sel);
      if (el) el.scrollTop = y;
    },
    [selector, to],
  );
  await page.waitForTimeout(150);
}

/**
 * Activate a control from the KEYBOARD, without letting the harness move the
 * page first.
 *
 * `page.click()` runs Playwright's actionability checks, and the first of them
 * is scrollIntoViewIfNeeded — which scrolls the control's nearest scrollable
 * ancestor. Every scroll scenario below parks a scroller at 400 and then
 * activates a control that is ABOVE that point (the /monero tab strip sits at
 * the top of `main.main`), so a plain click silently rewinds the exact scroll
 * position under test before the navigation it is supposed to trigger. The
 * gate then measures the harness, not the app — and it does so
 * NON-DETERMINISTICALLY, since whether a scroll is "needed" depends on where
 * the control landed.
 *
 * `focus({ preventScroll: true })` + Enter is a real activation path (it is
 * what a keyboard user does) and touches no scroller. The click event
 * dispatched by Enter on a <button> is indistinguishable from a pointer one as
 * far as the app is concerned.
 */
async function keyActivate(page, selector, text) {
  const found = await page.evaluate(
    ([sel, label]) => {
      const el = [...document.querySelectorAll(sel)]
        .find((n) => (n.textContent || '').trim().toUpperCase().includes(label.toUpperCase()));
      if (!el) return false;
      el.focus({ preventScroll: true });
      return document.activeElement === el;
    },
    [selector, text],
  );
  if (!found) {
    // A reported failure, not a throw — see `soft` above. A missing control is
    // exactly as interesting as a wrong measurement, and killing the process
    // here would hide every section that follows.
    R.ok(false, `keyActivate: no focusable ${selector} containing ${JSON.stringify(text)}`);
    return;
  }
  await page.keyboard.press('Enter');
}

// ─────────────────────────────────────────────────────────────────────────────
// §1 · exactly one #page-title per route
// ─────────────────────────────────────────────────────────────────────────────
R.group(`── §1 · one <h1 id="page-title"> per route · ${ROUTES.length} routes ──`);
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const counts = new Map();
  let bad = 0;

  for (const route of ROUTES) {
    await open(page, route);
    // The heading may arrive a frame after the shell on a lazy route; wait for
    // it, but do not let the wait DECIDE the assertion — the count is read
    // afterwards either way, so 0 and 2 both still fail.
    await waitForHeading(page);
    const n = await page.evaluate(() => document.querySelectorAll('#page-title').length);
    counts.set(n, (counts.get(n) || 0) + 1);
    if (n !== 1) {
      bad++;
      R.ok(false, `${route} → ${n} #page-title`);
    }
  }
  R.ok(bad === 0, `every route has exactly one #page-title (${ROUTES.length} routes)`);
  R.info(`counts: ${[...counts.entries()].map(([n, c]) => `${c}×${n}`).join(' · ')}`);

  // The landmark itself, and the fact that it points at a real element.
  await open(page, Routes.LIVE_MEMPOOL);
  const landmark = await page.evaluate(() => {
    const m = document.getElementById('main');
    if (!m) return null;
    const labelled = m.getAttribute('aria-labelledby');
    return {
      tag: m.tagName,
      tabindex: m.getAttribute('tabindex'),
      labelledby: labelled,
      resolves: !!(labelled && document.getElementById(labelled)),
      skipHref: document.querySelector('a.skip-link')?.getAttribute('href') ?? null,
      skipIsFirstInStage: document.querySelector('.art-stage')?.firstElementChild?.classList.contains('skip-link') ?? false,
    };
  });
  R.ok(landmark?.tag === 'MAIN', `#main is a <main> element (got ${landmark?.tag})`);
  R.ok(landmark?.tabindex === '-1', `#main carries tabindex="-1" (got ${landmark?.tabindex})`);
  R.ok(landmark?.labelledby === 'page-title', `#main is aria-labelledby="page-title"`);
  R.ok(landmark?.resolves === true, 'aria-labelledby resolves to a real element (no dangling reference)');
  R.ok(landmark?.skipHref === '#main', `skip link points at #main (got ${landmark?.skipHref})`);
  R.ok(landmark?.skipIsFirstInStage === true, 'skip link is the first child of .art-stage');

  await page.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §2 · route announcer + focus management
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §2 · live region + post-navigation focus ──────────────────');
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  await open(page, '/');
  await page.waitForTimeout(SETTLE);

  const region = await page.evaluate(() => {
    const el = document.querySelector('div.sr-only[role="status"]');
    if (!el) return null;
    return {
      live: el.getAttribute('aria-live'),
      atomic: el.getAttribute('aria-atomic'),
      text: el.textContent || '',
      // Persistence: the region must NOT be inside the routed page subtree,
      // or it is recreated on the very event it exists to report.
      insideArt: !!el.closest('.art'),
    };
  });
  R.ok(region !== null, 'a role="status" live region exists');
  R.ok(region?.live === 'polite', `aria-live="polite" (got ${region?.live})`);
  R.ok(region?.atomic === 'true', `aria-atomic="true" (got ${region?.atomic})`);
  R.ok(region?.insideArt === false, 'live region is OUTSIDE the routed page subtree (persistent across navigations)');
  R.ok(region?.text === '', `live region is EMPTY on first load (got ${JSON.stringify(region?.text)})`);

  const before = await page.evaluate(() => history.length);
  // Navigate to Markets using the dropdown nav. Open with arrow key and click the link.
  const firstNavItem = page.locator('button.navitem').first();
  await firstNavItem.focus();
  await page.keyboard.press('ArrowDown'); // Open dropdown
  await page.waitForTimeout(100);
  // Click the Markets link in the dropdown panel
  const marketsLink = page.locator(`#nav-dd-panel a[href="${Routes.LIVE_MARKETS}"]`);
  await soft(marketsLink.click());
  await soft(page.waitForFunction(() => location.pathname === Routes.LIVE_MARKETS, null, { timeout: 15000 }));
  await soft(page.waitForSelector('#page-title', { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);

  const after = await page.evaluate(() => ({
    pathname: location.pathname,
    active: document.activeElement ? document.activeElement.id : null,
    activeTag: document.activeElement ? document.activeElement.tagName : null,
    text: document.querySelector('div.sr-only[role="status"]')?.textContent ?? '',
    len: history.length,
  }));
  R.ok(after.pathname === Routes.LIVE_MARKETS, `nav link changed pathname to ${Routes.LIVE_MARKETS} (got ${after.pathname})`);
  R.ok(after.active === 'main', `focus moved to #main after a client-side nav (got ${after.activeTag}#${after.active})`);
  R.ok(after.text.length > 0, 'live region is non-empty after the nav');
  R.ok(/markets/i.test(after.text), `live region names the route: ${JSON.stringify(after.text)}`);
  R.ok(after.len === before + 1, `a nav link PUSHES one history entry (${before} → ${after.len})`);

  // A search-only change must NOT steal focus from the control that caused it.
  await page.click('button[aria-pressed="false"].proto-btn');
  await soft(page.waitForFunction(() => location.search.includes('range='), null, { timeout: 10000 }));
  await page.waitForTimeout(SETTLE);
  const afterRange = await page.evaluate(() => ({
    active: document.activeElement ? document.activeElement.tagName : null,
    id: document.activeElement ? document.activeElement.id : null,
  }));
  R.ok(afterRange.id !== 'main', `a ?range= change leaves focus on the control (got ${afterRange.active})`);

  await page.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §3 · scroll restoration — three scrollers
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §3a · main.main (the desktop scroller) at 1440 ────────────');
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  // /monero's OVERVIEW tab has zero overflow in this data-less sandbox, so the
  // scenario starts on /monero/tech, which has ~931px of it. Same surface,
  // same tab mechanism, an element that can actually hold a scroll position.
  await open(page, '/monero/tech');
  await page.waitForTimeout(SETTLE);
  const extent = await scrollTops(page);
  R.ok((extent.mainMax ?? 0) >= 400, `main.main is scrollable past 400 on /monero/tech (max ${extent.mainMax})`);

  await parkScroll(page, 'main.main', 400);
  const parked = await scrollTops(page);
  R.ok(Math.abs((parked.main ?? -1) - 400) <= TOL, `parked main.main at 400 (got ${parked.main})`);

  await keyActivate(page, '.tabstrip a, .tabstrip button', 'legality');
  await soft(page.waitForFunction(() => location.pathname === '/monero/legality', null, { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);
  const afterTab = await scrollTops(page);
  const decTab = await navDebug(page);
  R.ok(afterTab.main === 0, `tab switch resets main.main to 0 (got ${afterTab.main})`);
  R.ok(decTab?.decision === 'top', `precedence rule 3 fired: decision="${decTab?.decision}" (expected "top")`);

  await page.goBack();
  await soft(page.waitForFunction(() => location.pathname === '/monero/tech', null, { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);
  const back = await scrollTops(page);
  const decBack = await navDebug(page);
  R.ok(Math.abs((back.main ?? -1) - 400) <= TOL, `Back restores main.main to 400 ±${TOL} (got ${back.main})`);
  R.ok(decBack?.decision === 'restore', `precedence rule 1 fired: decision="${decBack?.decision}" (expected "restore")`);

  await page.context().close();
}

R.group('── §3b · the mempool page (its own scroller) at 1440 ─────────');
{
  /* The page is a scroller of its own inside `.main--fluid`, which does not
   * scroll, and Back has to restore that one. */
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 800 } })).newPage();

  await open(page, Routes.LIVE_MEMPOOL);
  await page.waitForTimeout(SETTLE * 2);
  const extent = await scrollTops(page);
  R.ok((extent.mempoolMax ?? 0) >= 400, `the mempool page is scrollable past 400 at 1440x800 (max ${extent.mempoolMax})`);

  await parkScroll(page, '[data-mm-root]', 400);
  const parked = await scrollTops(page);
  R.ok(Math.abs((parked.mempool ?? -1) - 400) <= TOL, `parked the mempool page at 400 (got ${parked.mempool})`);

  // Navigate to Markets using keyboard navigation through dropdown
  const navItem = page.locator('button.navitem').first();
  await navItem.focus();
  await page.keyboard.press('ArrowDown'); // Open dropdown
  await page.waitForTimeout(100);
  const link = page.locator(`#nav-dd-panel a[href="${Routes.LIVE_MARKETS}"]`);
  await soft(link.click());
  await soft(page.waitForFunction(() => location.pathname === Routes.LIVE_MARKETS, null, { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);
  const away = await scrollTops(page);
  const awayPath = await page.evaluate(() => location.pathname);
  R.ok(awayPath === Routes.LIVE_MARKETS, `nav link changed pathname to ${Routes.LIVE_MARKETS} (got ${awayPath})`);
  R.ok(away.mempool === null, 'the mempool page is gone on /markets (nothing to compare against)');
  R.ok(away.main === 0, `/markets opens at the top (main.main ${away.main})`);

  await page.goBack();
  await soft(page.waitForFunction(() => location.pathname === Routes.LIVE_MEMPOOL, null, { timeout: 15000 }));
  await soft(page.waitForSelector('[data-mm-root]', { timeout: 15000 }));
  await page.waitForTimeout(SETTLE * 2);
  const back = await scrollTops(page);
  const backPath = await page.evaluate(() => location.pathname);
  const dec = await navDebug(page);
  R.ok(backPath === Routes.LIVE_MEMPOOL, `Back restored pathname to ${Routes.LIVE_MEMPOOL} (got ${backPath})`);
  R.ok(Math.abs((back.mempool ?? -1) - 400) <= TOL, `Back restores the mempool page to 400 ±${TOL} (got ${back.mempool})`);
  R.ok(dec?.decision === 'restore', `decision="${dec?.decision}" (expected "restore")`);

  await page.context().close();
}

R.group('── §3c · document.scrollingElement at 390 (dual-target) ──────');
{
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();

  // Below 768px styles.css flips .main to overflow:visible and the DOCUMENT
  // becomes the scroller — the same route, a different target. Handling both
  // is the whole point of the three-target list in useRouteChrome.ts.
  await open(page, '/monero/tech');
  await page.waitForTimeout(SETTLE);
  const extent = await scrollTops(page);
  R.ok((extent.docMax ?? 0) >= 400, `the document is the scroller at 390 (max ${extent.docMax}, main.main max ${extent.mainMax})`);
  R.ok(extent.mainMax === 0, 'main.main has no overflow at 390 — proving the target really did change');

  await parkScroll(page, 'doc', 400);
  const parked = await scrollTops(page);
  R.ok(Math.abs((parked.doc ?? -1) - 400) <= TOL, `parked document at 400 (got ${parked.doc})`);

  await keyActivate(page, '.tabstrip a, .tabstrip button', 'legality');
  await soft(page.waitForFunction(() => location.pathname === '/monero/legality', null, { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);
  const afterTab = await scrollTops(page);
  R.ok(afterTab.doc === 0, `tab switch resets the document to 0 (got ${afterTab.doc})`);

  await page.goBack();
  await soft(page.waitForFunction(() => location.pathname === '/monero/tech', null, { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);
  const back = await scrollTops(page);
  R.ok(Math.abs((back.doc ?? -1) - 400) <= TOL, `Back restores the document to 400 ±${TOL} (got ${back.doc})`);

  await page.context().close();
}

R.group('── §3d · precedence rules 2 and 4 ────────────────────────────');
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  // Rule 2 — a hash target belongs to SourcesPage.tsx's own scrollIntoView.
  // This hook must decide "hash" and touch nothing, or the two fight visibly.
  await open(page, '/');
  await page.waitForTimeout(SETTLE);
  await page.click(`.brand-col a[href="${Routes.ABOUT_SOURCES}#release-notes"]`);
  await soft(page.waitForFunction(() => location.pathname === Routes.ABOUT_SOURCES, null, { timeout: 15000 }));
  await page.waitForTimeout(1800); // the anchor scroll is `behavior: "smooth"`
  const hashDec = await navDebug(page);
  const hashPath = await page.evaluate(() => location.pathname);
  const hashPos = await scrollTops(page);
  R.ok(hashPath === Routes.ABOUT_SOURCES, `nav link changed pathname to ${Routes.ABOUT_SOURCES} (got ${hashPath})`);
  R.ok(hashDec?.decision === 'hash', `precedence rule 2 fired: decision="${hashDec?.decision}" (expected "hash")`);
  R.ok((hashPos.main ?? 0) > 0, `SourcesPage's own anchor scroll survived (main.main at ${hashPos.main})`);

  // Rule 4 — a search-only change leaves the reader where they were. Driven
  // through the app's own control (Markets' range buttons write `?range=`),
  // not a synthetic pushState: a hand-rolled popstate carries no router key
  // and is read as a POP into an existing entry, which is rule 1, not rule 4.
  // R.LIVE_MARKETS, not '/markets'. The old path still LOADS via the client
  // mirror, so this block passed — but it tests scroll precedence rule 4, whose
  // logic turns on router-key and history-entry semantics, and a <Navigate
  // replace> redirect inserts exactly the entry type that logic is sensitive to.
  // It was asserting rule 4 against a different navigation than it names.
  await open(page, Routes.LIVE_MARKETS);
  await soft(page.waitForSelector('#page-title', { timeout: 15000 }));
  await page.waitForTimeout(SETTLE * 2);
  const marketsExtent = await scrollTops(page);
  R.ok((marketsExtent.mainMax ?? 0) >= 400, `/markets main.main is scrollable past 400 (max ${marketsExtent.mainMax})`);
  await parkScroll(page, 'main.main', 400);
  await keyActivate(page, 'button.proto-btn', '90D');
  await soft(page.waitForFunction(() => location.search.includes('range=90D'), null, { timeout: 10000 }));
  await page.waitForTimeout(SETTLE);
  const keep = await scrollTops(page);
  const keepDec = await navDebug(page);
  R.ok(keepDec?.decision === 'keep', `precedence rule 4 fired: decision="${keepDec?.decision}" (expected "keep")`);
  R.ok(Math.abs((keep.main ?? -1) - 400) <= TOL, `a search-only change leaves the scroll alone (got ${keep.main})`);

  await page.context().close();
}

/** Until the page's script runs and nothing on the page has moved for 300 ms: neither its scrollers nor what stands at its end. */
const still = async (page) => {
  await soft(page.waitForFunction(() => window.__XMR_NAV_DEBUG__, null, { timeout: 15000 }));
  const look = () => page.evaluate(() => [scrollY, ...['main.main', '.page-shell > :last-child'].map((s) => { const el = document.querySelector(s); return el && [el.scrollTop, el.getBoundingClientRect().bottom]; })].join());
  for (let was, same = 0, i = 0; same < 6 && i < 160; i++) { const now = await look(); same = now === was ? same + 1 : 0; was = now; await page.waitForTimeout(50); }
};

R.group('── §3e · a link within the page, and Back from it ─────────────');
{
  /* Such a link is the browser's own, and the entry it makes has no key. All of
   * them used to count as the first entry of the visit: once the reader had
   * scrolled, the link led nowhere, and Back stayed where it was. The page is
   * loaded and scrolled, or the reader has come from another page and has not
   * scrolled yet. */
  const HUB_LINK = 'a[href="#explorer"]';
  for (const [width, scroller, key] of [[1440, 'main.main', 'main'], [390, 'doc', 'doc']]) {
    for (const from of [0, 300]) {
      const page = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
      await open(page, from ? Routes.OPERATE_SUPERSTRESS : Routes.FUTURE);
      await still(page);
      if (from) await parkScroll(page, scroller, from);
      else {
        await keyActivate(page, `main a[href="${Routes.OPERATE_SUPERSTRESS}"]`, '');
        await soft(page.waitForFunction((to) => window.__XMR_NAV_DEBUG__?.pathname === to, Routes.OPERATE_SUPERSTRESS, { timeout: 15000 }));
        await still(page);
      }
      await keyActivate(page, HUB_LINK, '');
      await soft(page.waitForFunction(() => location.hash === '#explorer', null, { timeout: 5000 }));
      await still(page);
      const top = await page.evaluate(() => Math.round(document.getElementById('explorer').getBoundingClientRect().top));
      R.ok(top >= -TOL && top < 200, `${width}, from ${from}: the link leads to its place (its top at ${top})`);
      await page.goBack();
      await soft(page.waitForFunction(() => location.hash === '', null, { timeout: 5000 }));
      await still(page);
      const back = await scrollTops(page);
      R.ok(Math.abs((back[key] ?? -1) - from) <= TOL, `${width}, from ${from}: Back returns to where it was followed (${back[key]})`);
      await page.context().close();
    }
  }
}

R.group('── §3f · Back to a page that was left while the next one loaded ─');
{
  /* Until the script of the next page is there, the one that was left stands hidden, and its scroller falls to 0. On a slow
   * processor that was saved as the reader's place. Here the processor is busy for 100 ms at that very moment. */
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => new MutationObserver((all) => {
    if (!all.some((m) => m.target.parentElement?.matches('main.main') && m.target.style.display === 'none')) return;
    window.__putAway = (window.__putAway ?? 0) + 1;
    for (const t = performance.now(); performance.now() - t < 100;);
  }).observe(document.body, { attributes: true, attributeFilter: ['style'], subtree: true })));
  await open(page, Routes.FUTURE);
  await still(page);
  await parkScroll(page, 'main.main', 5000);
  await keyActivate(page, 'main a[href^="/future/protocol"]', 'Carrot');
  await soft(page.waitForFunction((to) => location.pathname === to && window.__XMR_NAV_DEBUG__?.pathname === to, Routes.FUTURE_PROTOCOL, { timeout: 15000 }));
  const [put, there] = [await page.evaluate(() => window.__putAway ?? 0), await scrollTops(page)];
  R.ok(put > 0 && there.main === 0, `control: the page was put away while the next one loaded, and that one begins at its top (${put}, ${there.main})`);
  await page.goBack();
  await soft(page.waitForFunction((to) => location.pathname === to && window.__XMR_NAV_DEBUG__?.pathname === to, Routes.FUTURE, { timeout: 15000 }));
  await still(page);
  const back = await scrollTops(page);
  R.ok(Math.abs((back.main ?? -1) - 5000) <= TOL, `Back returns to where the page was left (${back.main})`);
  await page.context().close();
}

R.group('── §3g · Back to a page that was read in part and jumped over in part ─');
/* A part of the Updates page that is not near the screen has no layout (`.u-later`) and stands about as high as it will need. On
 * the way back that is so for what was read as for what was jumped over, and both have to stand as high as they did. */
for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const page = await (await browser.newContext({ viewport })).newPage();
  await open(page, Routes.FUTURE);
  await still(page);
  const read = () => page.evaluate(() => document.querySelector('#story').getBoundingClientRect().top < 200);
  for (let i = 0; i < 40 && !(await read()); i++) {
    await page.evaluate(() => { for (const el of [document.scrollingElement, document.querySelector('main.main')]) el.scrollTop += 300; });
    await page.evaluate(() => new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go))));
  }
  await page.evaluate(() => document.querySelector('.u-pages').scrollIntoView({ block: 'center' }));
  await still(page);
  const look = () => page.evaluate(() => ({
    link: [...document.querySelectorAll('.u-pages a')].find((a) => a.textContent === 'Carrot').getBoundingClientRect().top,
    high: [...document.querySelectorAll('.u-page section')].map((s) => Math.round(s.getBoundingClientRect().height)),
    bare: [...document.querySelectorAll('.u-page section')].filter((s) => !s.firstElementChild.checkVisibility({ contentVisibilityAuto: true })).map((s) => s.id),
  }));
  const left = await look();
  await keyActivate(page, '.u-pages a', 'Carrot');
  await soft(page.waitForFunction((to) => location.pathname === to && window.__XMR_NAV_DEBUG__?.pathname === to, Routes.FUTURE_PROTOCOL, { timeout: 15000 }));
  await page.goBack();
  await soft(page.waitForFunction((to) => location.pathname === to && window.__XMR_NAV_DEBUG__?.pathname === to, Routes.FUTURE, { timeout: 15000 }));
  await still(page);
  const back = await look();
  R.ok(['stands', 'story'].every((id) => back.bare.includes(id)), `${viewport.width}: control: on the way back what was read has no layout yet (${back.bare}; ${left.bare} when the page was left)`);
  R.ok(Math.abs(back.link - left.link) <= TOL && left.link > 0 && left.link < viewport.height, `${viewport.width}: Back finds the link where it was (${Math.round(left.link)} and ${Math.round(back.link)} px down the window; the sections ${left.high} and ${back.high} high)`);
  await page.context().close();
}

R.group('── §3h · what is read stays where it is when something above it grows ─');
/* The browser sees to that, by the first thing in the window that moves with the page. Up to 768px the window scrolls, and there
 * it took a background layer for it, which is as tall as the page and never moves: on no page did it do anything. */
for (const width of [390, 768, 1440]) for (const route of [Routes.FUTURE, Routes.OPERATE_NODE]) {
  const page = await (await browser.newContext({ viewport: { width, height: 844 } })).newPage();
  await open(page, route);
  await still(page);
  const [by, grown] = await page.evaluate(async () => {
    const main = document.querySelector('main.main'), box = innerWidth > 768 ? main : document.scrollingElement;
    const frames = async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); };
    box.scrollTop = 700;
    await frames();
    const read = document.elementFromPoint(innerWidth / 2, innerHeight / 2), was = read.getBoundingClientRect().top, high = box.scrollHeight;
    const more = document.createElement('div');
    more.style.cssText = 'flex: none; height: 120px';
    main.prepend(more);
    await frames();
    return [Math.round(read.getBoundingClientRect().top - was), box.scrollHeight - high];
  });
  R.ok(Math.abs(by) <= TOL && grown >= 120, `${width}: ${route}: it moved by ${by} px when the page above it grew by ${grown}`);
  await page.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §4 · query-string idioms (D0746)
// ─────────────────────────────────────────────────────────────────────────────
/* §4a · RETIRED IN V7-02. It clicked the view switcher to Terminal on a
 * `?v=classic&block=…` URL and asserted six things about that switch: ?block=
 * present first, ?v changed, ?block= survived the change, exactly one history
 * entry pushed, Back returned to the route, Back restored the previous view.
 * The switcher and `?v=` writes are gone, so every one of them lost its
 * subject. What an address with `?block=` opens is held by verify-mm-insp, and
 * that `?v=` of a removed view opens the page, with the block that stands beside
 * it, by verify-mm. */

R.group('── §4b · ?range= replaces, and 30D writes no param ───────────');
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  await open(page, Routes.LIVE_MARKETS);
  await soft(page.waitForSelector('#page-title', { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);

  const initial = await page.evaluate(() => ({
    search: location.search,
    pressed: [...document.querySelectorAll('button[aria-pressed]')]
      .filter((b) => b.getAttribute('aria-pressed') === 'true')
      .map((b) => b.textContent.trim()),
    len: history.length,
  }));
  R.ok(!/range=/.test(initial.search), `no ?range= written on load (search=${JSON.stringify(initial.search)})`);
  R.ok(initial.pressed.includes('30D'), `30D is the rendered default (pressed: ${initial.pressed.join(',')})`);

  await page.click('button.proto-btn:has-text("90D")');
  await soft(page.waitForFunction(() => location.search.includes('range=90D'), null, { timeout: 10000 }));
  await page.click('button.proto-btn:has-text("1Y")');
  await soft(page.waitForFunction(() => location.search.includes('range=1Y'), null, { timeout: 10000 }));
  await page.waitForTimeout(SETTLE);

  const twoClicks = await page.evaluate(() => ({ search: location.search, len: history.length }));
  R.ok(twoClicks.len === initial.len, `two range clicks add NO history entries (${initial.len} → ${twoClicks.len})`);
  R.ok(/range=1Y/.test(twoClicks.search), `?range reflects the last click (${twoClicks.search})`);

  await page.click('button.proto-btn:has-text("30D")');
  await soft(page.waitForFunction(() => !location.search.includes('range='), null, { timeout: 10000 }));
  const backToDefault = await page.evaluate(() => ({ search: location.search, len: history.length }));
  R.ok(!/range=/.test(backToDefault.search), `selecting the default DELETES the param (search=${JSON.stringify(backToDefault.search)})`);
  R.ok(backToDefault.len === initial.len, `still no history growth (${backToDefault.len})`);

  await page.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §5 · skip link
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §5 · skip link ────────────────────────────────────────────');
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  await open(page, '/');
  await page.waitForTimeout(SETTLE);
  await page.evaluate(() => document.body.focus());
  await page.keyboard.press('Tab');

  const focused = await page.evaluate(() => {
    const a = document.activeElement;
    if (!a) return null;
    const r = a.getBoundingClientRect();
    return { cls: a.className, tag: a.tagName, w: Math.round(r.width), h: Math.round(r.height) };
  });
  R.ok(focused?.cls === 'skip-link', `the first Tab lands on the skip link (got ${focused?.tag}.${focused?.cls})`);
  R.ok((focused?.w ?? 0) > 1 && (focused?.h ?? 0) > 1,
    `the skip link is VISIBLE once focused (${focused?.w}×${focused?.h}px — a 1×1 clipped box would be useless)`);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(SETTLE);
  const landed = await page.evaluate(() => ({
    id: document.activeElement ? document.activeElement.id : null,
    tag: document.activeElement ? document.activeElement.tagName : null,
  }));
  R.ok(landed.id === 'main', `activating the skip link moves focus to #main (got ${landed.tag}#${landed.id})`);

  await page.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §6 · RETIRED IN V7-02 — the mempool switcher's open cascade (D0661)
// ─────────────────────────────────────────────────────────────────────────────
// Eleven assertions — a registry-parse floor, the list opening, one tile per
// view, `--stagger-i` 0..N-1, the stagger-rise keyframe, the 30ms cascade,
// distinct delays, and the four reduced-motion content checks — all about the
// view switcher's tiles. The switcher is gone with the nine views it chose
// between. The same `--stagger-i` contract on the /future and /peers card
// grids is still gated, by verify-discrete §5.

// ─────────────────────────────────────────────────────────────────────────────
// §7 · navigation layout: 5 top-level Model C items, no wrap, exact destinations
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §7 · 5 top-level items (Model C), no wrap at widths ≥360px ──');
{
  const EXPECTED_TABS = ['Mempool', 'Live', 'Learn', 'Updates', 'Operate'];
  const widths = [360, 390, 480, 720, 725, 900, 1200, 1440];
  for (const w of widths) {
    const page = await (await browser.newContext({ viewport: { width: w, height: 900 } })).newPage();
    await open(page, Routes.HOME);
    await page.waitForTimeout(SETTLE);

    const items = await page.evaluate(() => {
      const els = document.querySelectorAll('nav.nav-main .navitem');
      return {
        count: els.length,
        items: Array.from(els).map((el) => {
          const r = el.getBoundingClientRect();
          const label = Array.from(el.childNodes)
            .filter((n) => n.nodeType === Node.TEXT_NODE)
            .map((n) => n.textContent || '')
            .join('')
            .trim();
          return {
            tag: el.tagName,
            label,
            href: el.getAttribute('href'),
            haspopup: el.getAttribute('aria-haspopup'),
            top: r.top,
            display: getComputedStyle(el).display,
          };
        }),
      };
    });

    R.ok(items.count === 5, `${w}px: exactly 5 navitems (got ${items.count})`);
    if (w === 1440) {
      const labels = items.items.map((it) => it.label);
      R.ok(
        labels.join(',') === EXPECTED_TABS.join(','),
        `1440px: exact tab order Mempool · Live · Learn · Updates · Operate (got ${labels.join(' · ')})`,
      );
      R.ok(
        items.items[0]?.tag === 'A' && items.items[0]?.href === Routes.LIVE_MEMPOOL && !items.items[0]?.haspopup,
        `1440px: Mempool is a direct <a href="/live/mempool"> with no menu`,
      );
      R.ok(
        items.items.slice(1).every((it) => it.tag === 'BUTTON' && it.haspopup === 'true'),
        '1440px: Live · Learn · Updates · Operate are menu <button> triggers',
      );
      R.ok(!labels.includes('About'), '1440px: About is absent from top nav');

      const footerHrefs = await page.evaluate(() =>
        [...document.querySelectorAll('.footer-tele a[href]')].map((a) => a.getAttribute('href')));
      for (const aboutPath of [Routes.ABOUT_SOURCES, Routes.ABOUT_SITE, Routes.ABOUT_TERMS]) {
        R.ok(footerHrefs.includes(aboutPath), `1440px: persistent footer links ${aboutPath}`);
      }

      // Check every menu dropdown's destinations against Model C §1 (-11: Market thesis in Learn,
      // Outlook folded to /future#outlook, Explorer folded to /operate/superstress#explorer)
      const menuExpected = [
        ['Live', [Routes.LIVE_NETWORK, Routes.LIVE_MARKETS]],
        ['Learn', [Routes.MONERO, '/monero/thesis', Routes.MARKETS_THESIS, Routes.LEARN, Routes.LEARN_SIM]],
        ['Updates', [Routes.FUTURE, `${Routes.FUTURE}#outlook`, Routes.FUTURE_PROTOCOL]],
        ['Operate', [Routes.OPERATE_NODE, Routes.OPERATE_MINE, Routes.OPERATE_SUPERSTRESS, `${Routes.OPERATE_SUPERSTRESS}#explorer`, Routes.OPERATE_PEERS]],
      ];
      for (let mi = 0; mi < menuExpected.length; mi++) {
        const [secLabel, required] = menuExpected[mi];
        const btn = page.locator('nav.nav-main button.navitem').nth(mi);
        await btn.focus();
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(100);
        const linkMeta = await page.evaluate(() =>
          [...document.querySelectorAll('#nav-dd-panel.on a[href]')].map((a) => ({
            href: a.getAttribute('href'),
            label: (a.querySelector('.dd-l')?.textContent || a.textContent || '').trim(),
          })));
        const hrefs = linkMeta.map((l) => l.href);
        const missing = required.filter((p) => !hrefs.includes(p));
        R.ok(missing.length === 0,
          `1440px: ${secLabel} menu lists required destinations (${hrefs.length} links; missing: ${missing.join(', ') || 'none'})`);
        if (secLabel === 'Live') {
          R.ok(!hrefs.includes(Routes.MARKETS_THESIS),
            '1440px: Live menu no longer lists /live/markets/thesis (moved to Learn)');
        }
        if (secLabel === 'Learn') {
          const moneroThesis = linkMeta.find((l) => l.href === '/monero/thesis');
          const marketThesis = linkMeta.find((l) => l.href === Routes.MARKETS_THESIS);
          R.ok(Boolean(moneroThesis && marketThesis && moneroThesis.label !== marketThesis.label),
            `1440px: Learn menu distinguishes /monero/thesis ("${moneroThesis?.label}") from /live/markets/thesis ("${marketThesis?.label}")`);
          R.ok(!hrefs.some((h) => h.startsWith(Routes.FUTURE)), '1440px: Learn menu no longer lists the protocols (moved to Updates)');
        }
        await page.keyboard.press('Escape');
      }

      // Clicking Mempool goes straight to /live/mempool with no dropdown
      await page.locator('nav.nav-main a.navitem').first().click();
      await soft(page.waitForFunction(() => location.pathname === Routes.LIVE_MEMPOOL, null, { timeout: 10000 }));
      const directLand = await page.evaluate(() => ({
        path: location.pathname,
        panelOpen: document.querySelectorAll('#nav-dd-panel.on').length,
      }));
      R.ok(directLand.path === Routes.LIVE_MEMPOOL && directLand.panelOpen === 0,
        `1440px: clicking Mempool goes straight to /live/mempool with no menu (path=${directLand.path}, open=${directLand.panelOpen})`);
    }

    // At ≤720px, navitems should be hidden (display:none due to container query)
    if (w <= 720) {
      const allHidden = items.items.every((it) => it.display === 'none');
      R.ok(allHidden, `${w}px (mobile): all navitems are display:none`);
    } else {
      // Above 720px, all 5 should be visible and on the same row (same top coordinate)
      const visible = items.items.filter((it) => it.display !== 'none');
      const allVisible = visible.length === 5;
      R.ok(allVisible, `${w}px (desktop): all 5 navitems are visible`);

      if (visible.length === 5) {
        const tops = visible.map((it) => it.top);
        const sameRow = tops.every((t) => Math.abs(t - tops[0]) <= 1);
        R.ok(sameRow, `${w}px: all 5 navitems on same row (tops: ${tops.join(', ')})`);
      }
    }

    await page.context().close();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// §8 · hover intent: 150ms to open, 220ms to close (+ Mempool opens no panel)
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §8 · hover-intent timing (150ms open / 220ms close) ────────');
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await open(page, Routes.HOME);
  await page.waitForTimeout(SETTLE);

  // Direct link (Mempool) must never open the dropdown panel on hover
  const directBox = await page.locator('nav.nav-main a.navitem').first().boundingBox();
  if (directBox) {
    await page.mouse.move(directBox.x + directBox.width / 2, directBox.y + directBox.height / 2);
    await page.waitForTimeout(220);
    const directPanel = await page.locator('#nav-dd-panel.on').count();
    R.ok(directPanel === 0, 'hovering direct Mempool link (220ms) opens no dropdown panel');
    await page.mouse.move(0, 0);
  }

  const navitem = page.locator('button.navitem').first();
  const navitemBox = await navitem.boundingBox();
  if (!navitemBox) {
    R.ok(false, 'could not find navitem element');
  } else {
    const centerX = navitemBox.x + navitemBox.width / 2;
    const centerY = navitemBox.y + navitemBox.height / 2;

    // Test 1: Quick hover (enter and leave at 80ms) should NOT open
    {
      await page.mouse.move(centerX, centerY);
      await page.waitForTimeout(80);
      await page.mouse.move(0, 0); // Move mouse away
      await page.waitForTimeout(250);
      const panelOpen = await page.locator('#nav-dd-panel.on').count();
      R.ok(panelOpen === 0, 'quick hover (80ms) does not open panel (below 150ms)');
    }

    // Test 2: Hover for 200ms should open (above 150ms)
    {
      await page.mouse.move(centerX, centerY);
      await page.waitForTimeout(200);
      const panelOpen = await page.locator('#nav-dd-panel.on').count();
      R.ok(panelOpen === 1, 'hover 200ms opens panel (above 150ms threshold)');
    }

    // Test 3: Panel stays open while hovering
    {
      await page.waitForTimeout(140); // Total ~340ms
      const panelStillOpen = await page.locator('#nav-dd-panel.on').count();
      R.ok(panelStillOpen === 1, 'panel still open at 340ms');
    }

    // Test 4: Move mouse away, panel closes after ~220ms
    {
      /* 120ms, not 200ms. HOVER_CLOSE_MS is 220 (NavTop.tsx:90), and a 200ms
       * wait leaves a 20ms DESIGN margin that measured 6.8ms in practice:
       * elapsed from pointerleave to the DOM read ran 204.2-213.2ms over 8
       * runs on an IDLE machine, while CDP round-trip jitter alone measured
       * 7.3-59.2ms. This gate is in verify:e2e, so it runs on every PR on a
       * shared runner — a correct tree would have started failing here as
       * soon as the runner was loaded, and a gate that goes red for reasons
       * unrelated to the tree is how people learn to ignore red
       * (verify-reporter.mjs:38 cites verify-v510 for exactly this).
       *
       * 120ms keeps the assertion's meaning — the panel must still be open
       * PART WAY through the close delay, which is what distinguishes a
       * deliberate close timer from an instant one — with ~100ms of margin.
       * The second read only benefits from jitter: it needs elapsed > 220ms,
       * and every source of delay pushes it further past, not nearer. */
      await page.mouse.move(0, 0); // Move mouse away
      await page.waitForTimeout(120);
      let panelOpen = await page.locator('#nav-dd-panel.on').count();
      R.ok(panelOpen === 1, 'panel open 120ms after mouseaway (below the 220ms close delay)');

      // Take the total past 220ms. Overshoot is safe here; undershoot is not.
      await page.waitForTimeout(180);
      panelOpen = await page.locator('#nav-dd-panel.on').count();
      R.ok(panelOpen === 0, 'panel closed 300ms after mouseaway (above 220ms threshold)');
    }
  }

  await page.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §9 · mobile bottom tab bar: visible ≤720px, 6 tabs, aria-current, ≥12px labels
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §9 · mobile bottom tab bar (≤720px) ──────────────────────');
{
  // Test at 720px (should be visible)
  const page = await (await browser.newContext({ viewport: { width: 720, height: 844 } })).newPage();
  await open(page, Routes.LIVE_MEMPOOL); // Use a route with an active section
  await page.waitForTimeout(SETTLE);

  const tabbarAnchor = await page.locator('.tabbar-anchor').count();
  R.ok(tabbarAnchor === 1, 'tabbar-anchor element exists at 720px');

  const tabs = await page.evaluate(() => {
    const items = document.querySelectorAll('a.tabbar-item');
    return {
      count: items.length,
      items: Array.from(items).map((el) => {
        const span = el.querySelector('span');
        const cs = getComputedStyle(span || el);
        return {
          current: el.getAttribute('aria-current'),
          fontSize: cs.fontSize,
          text: (el.textContent || '').trim(),
        };
      }),
    };
  });

  R.ok(tabs.count === 5, `exactly 5 tabbar-items (got ${tabs.count})`);
  R.ok(
    tabs.items.map((t) => t.text).join(',') === 'Mempool,Live,Learn,Updates,Operate',
    `phone bar tabs in exact order Mempool · Live · Learn · Updates · Operate (got ${tabs.items.map((t) => t.text).join(' · ')})`,
  );

  const hasActive = tabs.items.filter((t) => t.current === 'page').length;
  R.ok(hasActive === 1, `exactly 1 item has aria-current="page" (got ${hasActive})`);

  const fontSizes = tabs.items.map((t) => {
    const match = t.fontSize.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  });
  const allValid = fontSizes.every((fs) => fs >= 12);
  R.ok(allValid, `all tab labels ≥12px (got ${fontSizes.join(', ')}px)`);

  await page.context().close();

  // Test at 721px (should be hidden)
  const widePage = await (await browser.newContext({ viewport: { width: 721, height: 844 } })).newPage();
  await open(widePage, Routes.LIVE_MEMPOOL);
  await widePage.waitForTimeout(SETTLE);

  const tabbarVisibility = await widePage.evaluate(() => {
    const anchor = document.querySelector('.tabbar-anchor');
    const nav = document.querySelector('.tabbar');
    return {
      anchorDisplay: anchor ? getComputedStyle(anchor).display : 'N/A',
      navDisplay: nav ? getComputedStyle(nav).display : 'N/A',
    };
  });
  R.ok(
    tabbarVisibility.anchorDisplay === 'none' || tabbarVisibility.navDisplay === 'none',
    `tabbar-anchor or nav hidden at 721px (anchor: ${tabbarVisibility.anchorDisplay}, nav: ${tabbarVisibility.navDisplay})`
  );

  await widePage.context().close();

  // The menus of the phone say what those of the desk do: the protocols stand under Updates and not under Learn.
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage();
  await open(phone, Routes.OPERATE_NODE);
  const lists = {};
  for (const tab of ['Learn', 'Updates']) {
    await phone.locator('a.tabbar-item', { hasText: tab }).tap();
    await soft(phone.waitForFunction((name) => document.querySelector('[role="dialog"]')?.textContent.startsWith(name), tab, { timeout: 8000 }));
    lists[tab] = await phone.evaluate(() => [...document.querySelectorAll('[role="dialog"] a[href]')].map((a) => a.getAttribute('href')));
    await phone.keyboard.press('Escape');
    await soft(phone.waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 8000 }));
  }
  const inLearn = lists.Learn.filter((h) => h.startsWith(Routes.FUTURE));
  R.ok(lists.Updates[0] === Routes.FUTURE && lists.Updates.includes(Routes.FUTURE_PROTOCOL) && lists.Updates.filter((h) => h.startsWith(`${Routes.FUTURE_PROTOCOL}?p=`)).length === 5,
    `390px: Updates lists the page, the Outlook and the protocols (${lists.Updates.join(', ')})`);
  R.ok(lists.Learn.includes(Routes.LEARN) && lists.Learn.length > 5 && !inLearn.length, `390px: Learn lists its own ${lists.Learn.length} and none of those (${inLearn.join(', ') || 'none'})`);
  await phone.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §10 · morphing pill (±2px) + active-state sweep across all 27 routes + tx
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §10 · morphing pill tracking ±2px & full 28-route active state ──');
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  // One representative route per active tab
  const testRoutes = [
    { route: Routes.LIVE_MEMPOOL, label: 'Mempool' },
    { route: Routes.LIVE_NETWORK, label: 'Live' },
    { route: Routes.MONERO, label: 'Learn' },
    { route: Routes.FUTURE, label: 'Updates' },
    { route: Routes.OPERATE_NODE, label: 'Operate' },
  ];

  for (const { route, label } of testRoutes) {
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
    await soft(page.waitForSelector('.art-stage', { timeout: 20000 }));
    await page.waitForTimeout(SETTLE);

    const pillAlignment = await page.evaluate(() => {
      const pill = document.querySelector('#pill');
      const activeItem = document.querySelector('nav.nav-main .navitem[aria-current="page"]');

      if (!pill || !activeItem) {
        return { error: 'missing pill or active item' };
      }

      const nav = activeItem.closest('nav.nav-main');
      if (!nav) return { error: 'no nav ancestor' };

      const pillStyle = pill.style;
      const pillW = parseFloat(pillStyle.width) || 0;
      const pillTransform = pillStyle.transform;
      const pillX = pillTransform ? parseFloat(pillTransform.match(/translateX\(([^)]+)px/)?.[1] || '0') : 0;

      const navRect = nav.getBoundingClientRect();
      const itemRect = activeItem.getBoundingClientRect();
      const itemW = itemRect.width;
      const itemX = itemRect.left - navRect.left;

      return { pillW, pillX, itemW, itemX };
    });

    if (pillAlignment.error) {
      R.ok(false, `${label}: ${pillAlignment.error}`);
      continue;
    }

    const wDiff = Math.abs(pillAlignment.pillW - pillAlignment.itemW);
    const xDiff = Math.abs(pillAlignment.pillX - pillAlignment.itemX);

    R.ok(wDiff <= TOL, `${label}: pill width ±${TOL}px (pill ${pillAlignment.pillW}, item ${pillAlignment.itemW}, diff ${wDiff})`);
    R.ok(xDiff <= TOL, `${label}: pill x-offset ±${TOL}px (pill ${pillAlignment.pillX}, item ${pillAlignment.itemX}, diff ${xDiff})`);
  }

  // Sweep all 27 prerendered routes + /live/mempool/tx/<64-hex> on desktop (1440) and phone (390)
  const ALL_28 = [
    ...PRIMARY_ROUTES,
    ...MONERO_TABS.filter((t) => t.id !== 'overview').map((t) => `/monero/${t.id}`),
    ...EDU_TABS.filter((t) => t.id !== 'journey').map((t) => `/learn/${t.id}`),
    '/live/mempool/tx/0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ];
  const wantLabel = (p) => {
    if (p === '/' || p.startsWith('/about/')) return null;
    if (p === '/live/mempool' || p.startsWith('/live/mempool/')) return 'Mempool';
    if (p === Routes.MARKETS_THESIS) return 'Learn';
    if (p.startsWith('/live/')) return 'Live';
    if (p === '/monero' || p.startsWith('/monero/') || p === '/learn' || p.startsWith('/learn/')) return 'Learn';
    if (p === '/future' || p === '/future/protocol') return 'Updates';
    if (p.startsWith('/operate/')) return 'Operate';
    return '__unknown__';
  };

  const deskBad = [];
  for (const route of ALL_28) {
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded' });
    await soft(page.waitForSelector('.art-stage', { timeout: 15000 }));
    await page.waitForTimeout(120);
    const res = await page.evaluate(() => {
      const actives = [...document.querySelectorAll('nav.nav-main .navitem[aria-current="page"]')].map((el) =>
        Array.from(el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent || '').join('').trim());
      const pill = document.querySelector('#pill');
      const pillW = pill ? parseFloat(pill.style.width) || 0 : -1;
      return { actives, pillW };
    });
    const want = wantLabel(route);
    const got = res.actives.length === 1 ? res.actives[0] : (res.actives.length === 0 ? null : res.actives.join('+'));
    if (got !== want || (want === null && res.pillW !== 0)) {
      deskBad.push(`${route}: got=${got} want=${want} pillW=${res.pillW}`);
    }
  }
  R.ok(deskBad.length === 0 && ALL_28.length === 28,
    `1440px: active tab (aria-current="page") exact on all 27 prerendered routes + tx route (Market thesis -> Learn, About/Home -> none)`,
    deskBad.join('; '));

  await page.context().close();

  const phoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const phonePage = await phoneCtx.newPage();
  const phoneBad = [];
  for (const route of ALL_28) {
    await phonePage.goto(BASE + route, { waitUntil: 'domcontentloaded' });
    await soft(phonePage.waitForSelector('.art-stage', { timeout: 15000 }));
    await phonePage.waitForTimeout(120);
    const actives = await phonePage.evaluate(() =>
      [...document.querySelectorAll('a.tabbar-item[aria-current="page"]')].map((el) => (el.textContent || '').trim()));
    const want = wantLabel(route);
    const got = actives.length === 1 ? actives[0] : (actives.length === 0 ? null : actives.join('+'));
    if (got !== want) phoneBad.push(`${route}: got=${got} want=${want}`);
  }
  R.ok(phoneBad.length === 0 && ALL_28.length === 28,
    `390px: phone bar active tab (aria-current="page") exact on all 27 prerendered routes + tx route (Market thesis -> Learn, About/Home -> none)`,
    phoneBad.join('; '));
  await phoneCtx.close();
}

R.group('── §11 · RedirectTo: the client mirror, at runtime ───────────');
/* WHY THIS SECTION EXISTS, AND WHAT IT IS NOT
 *
 * `src/routes/RedirectTo.tsx` is new in v6.1.6 and had ZERO runtime coverage:
 * verify-ia greps that the identifier appears in App.tsx, and
 * verify-redirects fixtures the SERVER 301 as unobservable. That fixture is
 * honest about the server — serve-dist emits no 3xx at all — but it was
 * functioning as cover for the client half, which is fully observable here
 * and is the only redirect path exercised by local dev and by every preview a
 * human actually looks at.
 *
 * NOT a test of Vercel's 301. In production the server redirect fires first
 * and this component never runs for these URLs. What is asserted is that the
 * component preserves what a bare `<Navigate to="literal">` would drop:
 * the query string, the fragment, and `:param` substitution. That dropped
 * query is the defect verify-ia §3's old enumeration would have MANDATED, so
 * leaving the replacement itself untested closes one hole by opening another.
 *
 * Under serve-dist an old path 200s to the HOME prerender and the bundle then
 * redirects — so this measures the client mirror in isolation, which is
 * exactly the half under test. */
{
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

  const CASES = [
    ['/mempool?v=reactor', '/live/mempool?v=reactor', 'query survives'],
    ['/markets?range=90D', '/live/markets?range=90D', 'query survives'],
    ['/simulate/decoy', '/learn/sim?p=decoy', ':param becomes a query param'],
    ['/simulate?p=fcmp', '/learn/sim?p=fcmp', 'existing query merges, not clobbered'],
    ['/education/timeline', '/learn/timeline', ':tab substitutes into the path'],
    ['/mempool/tx/abc123', '/live/mempool/tx/abc123', ':txid substitutes into the path'],
    ['/monero/future', '/future', 'plain redirect, nothing to carry'],
    ['/sources#release-notes', '/about/sources#release-notes', 'fragment survives'],
    ['/future/outlook', '/future#outlook', 'folded Outlook 301s to #outlook'],
    ['/operate/superstress/explorer', '/operate/superstress#explorer', 'folded explorer 301s to #explorer'],
  ];

  for (const [from, want, why] of CASES) {
    await page.goto(BASE + from, { waitUntil: 'domcontentloaded' });
    await soft(page.waitForFunction(
      (expected) => location.pathname + location.search + location.hash === expected,
      want, { timeout: 8000 }));
    const got = await page.evaluate(() => location.pathname + location.search + location.hash);
    R.ok(got === want, `${from} → ${want} (${why})`, got === want ? '' : `landed on ${got}`);
  }

  /* The redirect must REPLACE, not push: a redirected entry left in history
   * makes Back bounce off it forever. Checked once rather than per case —
   * they all go through the same <Navigate replace> in RedirectTo. */
  await page.goto(BASE + Routes.HOME, { waitUntil: 'domcontentloaded' });
  await waitForHeading(page);
  await page.goto(BASE + '/markets?range=90D', { waitUntil: 'domcontentloaded' });
  await soft(page.waitForFunction(() => location.pathname === '/live/markets', null, { timeout: 8000 }));
  await soft(page.goBack({ waitUntil: 'domcontentloaded' }));
  await soft(page.waitForFunction(() => location.pathname === '/', null, { timeout: 8000 }));
  const backTo = await page.evaluate(() => location.pathname);
  R.ok(backTo === Routes.HOME,
    'Back from a redirected URL reaches the previous page, not the redirect source',
    `landed on ${backTo} — a redirect that pushes instead of replacing traps Back`);

  await page.context().close();
}

R.group('── §12 · the door at the end of a page ───────────────────────');
{
  /** What stands at the end of the page that is open, and where that page is in the list. */
  const door = (page) => page.evaluate(() => {
    const nav = document.querySelector('.n-door');
    if (!nav) return null;
    const [next, back] = [nav.querySelector('.n-next'), nav.querySelector('.n-btn')];
    const to = (a) => a.pathname + a.search;
    return JSON.stringify([
      location.pathname + location.search, to(next), [...next.children].filter((e) => e.tagName !== 'IMG').map((e) => e.textContent), to(back), back.textContent,
      nav.querySelector('.n-along').lastElementChild.textContent, [...nav.querySelectorAll('li a')].map((a) => (a.className ? '*' : '') + to(a)).join(' '),
    ]);
  });
  const at = (page, p) => soft(page.waitForFunction((to) => location.pathname + location.search === to && window.__XMR_NAV_DEBUG__?.pathname === location.pathname, p, { timeout: 15000 }));

  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await open(page, PAGES[0].p);
  const wrong = [];
  for (const [i, x] of PAGES.entries()) {
    await at(page, x.p);
    await soft(page.waitForSelector('.n-door', { state: 'attached', timeout: 15000 }));
    const [next, back] = [PAGES[i + 1] ?? HOME, PAGES[i - 1] ?? HOME], word = wordOf(PAGES[i + 1]);
    const want = JSON.stringify([
      x.p, next.p, [word && word !== wordOf(x) ? `Next · ${word.label}` : 'Next', next.l, next.line], back.p, `← ${back.l}`,
      `Page ${i + 1} of ${PAGES.length}`, PAGES.map((y) => (y === x ? '*' : '') + y.p).join(' '),
    ]);
    const got = await door(page);
    if (got !== want) { wrong.push(`${x.p}: got ${got}, want ${want}`); break; }
    await soft(page.click('.n-next', { timeout: 5000 }));
  }
  await at(page, HOME.p);
  const end = await page.evaluate(() => [location.pathname, document.querySelectorAll('.n-door').length]);
  R.ok(!wrong.length && String(end) === `${HOME.p},0`, `from the Mempool the doors lead through all ${PAGES.length} pages in the list's order and then Home, which has none (${end})`, wrong.join('; '));

  await open(page, '/nowhere');
  await waitForHeading(page);
  const lost = await door(page);
  await open(page, `${Routes.LEARN_SIM}?p=fcmp`);
  await still(page);
  const sim = await door(page);
  R.ok(lost === null && sim?.includes(`"Page ${PAGES.findIndex((x) => x.id === 'simulators') + 1} of`), `an address that nobody serves has no door, and a simulator has the one of Simulators (${lost}; ${sim})`);
  await page.context().close();

  /* What it is drawn with is asked for when it comes near, and on the way back it stands as high as before it was drawn. Under a
   * simulator, which is as high as the window, it is near from the start. */
  for (const [width, route, scroller, key, far = true] of [
    [1440, Routes.LIVE_MEMPOOL, '[data-mm-root]', 'mempool'], [1440, Routes.FUTURE, 'main.main', 'main'],
    [1440, `${Routes.LEARN_SIM}?p=fcmp`, 'main.main', 'main', false], [390, '/monero/tech', 'doc', 'doc'],
  ]) {
    const one = await (await browser.newContext({ viewport: { width, height: 900 } })).newPage();
    const asked = [];
    one.on('request', (r) => { const m = /nav\/(nx-\w+)|fonts\/(newsreader-italic-500)/.exec(r.url()); if (m) asked.push(m[1] ?? m[2]); });
    await open(one, route);
    await still(one);
    const early = [...asked];
    const [to, picture] = await one.evaluate(() => { const a = document.querySelector('.n-next'); return [a.pathname + a.search, a.querySelector('img').getAttribute('src').slice(5, -5)]; });
    await one.evaluate(async (sel) => {
      const el = sel === 'doc' ? document.scrollingElement : document.querySelector(sel);
      for (let same = 0; same < 10; ) { const was = el.scrollTop; el.scrollTop = el.scrollHeight; await new Promise(requestAnimationFrame); same = el.scrollTop === was ? same + 1 : 0; }
    }, scroller);
    await still(one);
    const left = (await scrollTops(one))[key];
    if (far) R.ok(!early.length && String(asked.sort()) === String(['newsreader-italic-500', picture].sort()), `${width}, ${route}: its picture and its face are asked for when it comes near, and not before (${early.join() || 'none'}; then ${asked})`);
    await keyActivate(one, '.n-next', '');
    await at(one, to);
    await still(one);
    const there = await one.evaluate(() => [document.activeElement.id, scrollY, ...['main.main', '[data-mm-root]'].map((s) => document.querySelector(s)?.scrollTop ?? 0)].join());
    await one.goBack();
    await at(one, route);
    await still(one);
    const back = (await scrollTops(one))[key];
    R.ok(there === 'main,0,0,0' && left > 0 && Math.abs(back - left) <= TOL, `${width}, ${route}: it opens the next page at its top with the focus in it (${there}), and Back returns to where the page was left (${left} and ${back})`);
    await one.context().close();
  }
}

await browser.close();
process.exit(R.finish());
