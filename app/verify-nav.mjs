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

import { BASE, launch, launchChromium, makeReporter, ROUTES, goByNav, coldBootOffBrowser, assertColdBootBypassed } from './verify-lib.mjs';
import { R as Routes } from './scripts/routes.mjs';
import { folderAt, oldPage } from './scripts/folders.mjs';
import { HOME, IA, NAV_IA, PAGES, wordOf } from './src/nav/ia.ts';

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
  await soft(goByNav(page, Routes.LIVE_MARKETS));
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
  if (oldPage(Routes.LIVE_MARKETS, '§2: a change of ?range= leaves the focus on the button that made it', R)) {
  await page.click('button[aria-pressed="false"].proto-btn');
  await soft(page.waitForFunction(() => location.search.includes('range='), null, { timeout: 10000 }));
  await page.waitForTimeout(SETTLE);
  const afterRange = await page.evaluate(() => ({
    active: document.activeElement ? document.activeElement.tagName : null,
    id: document.activeElement ? document.activeElement.id : null,
  }));
  R.ok(afterRange.id !== 'main', `a ?range= change leaves focus on the control (got ${afterRange.active})`);
  }

  await page.context().close();
}

// ─────────────────────────────────────────────────────────────────────────────
// §3 · scroll restoration — three scrollers
// ─────────────────────────────────────────────────────────────────────────────
R.group('── §3a · main.main (the desktop scroller) at 1440 ────────────');
if (oldPage('/monero/tech', '§3a: another tab of the page begins at its top, and Back returns to where this one was read', R)) {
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

  await keyActivate(page, '.n-row a', 'legality');
  await soft(page.waitForFunction(() => location.pathname === '/monero/legality', null, { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);
  const afterTab = await scrollTops(page);
  const decTab = await navDebug(page);
  R.ok(afterTab.main === 0, `another page of the row begins at its top (main.main ${afterTab.main})`);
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

  await soft(goByNav(page, Routes.LIVE_MARKETS));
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
if (oldPage('/monero/tech', '§3c: the same at 390 px, where the window scrolls', R)) {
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

  await keyActivate(page, '.n-row a', 'legality');
  await soft(page.waitForFunction(() => location.pathname === '/monero/legality', null, { timeout: 15000 }));
  await page.waitForTimeout(SETTLE);
  const afterTab = await scrollTops(page);
  R.ok(afterTab.doc === 0, `another page of the row begins at its top (the document ${afterTab.doc})`);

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
  if (oldPage(Routes.ABOUT_SOURCES, '§3d: the release in the foot leads to #release-notes, the page scrolls there itself and nothing takes it back', R)) {
  await open(page, '/');
  await page.waitForTimeout(SETTLE);
  await keyActivate(page, `.n-foot a[href="${Routes.ABOUT_SOURCES}#release-notes"]`, '');
  await soft(page.waitForFunction(() => location.pathname === Routes.ABOUT_SOURCES, null, { timeout: 15000 }));
  await page.waitForTimeout(1800); // the anchor scroll is `behavior: "smooth"`
  const hashDec = await navDebug(page);
  const hashPath = await page.evaluate(() => location.pathname);
  const hashPos = await place(page, 'release-notes');
  R.ok(hashPath === Routes.ABOUT_SOURCES, `the foot's link changed pathname to ${Routes.ABOUT_SOURCES} (got ${hashPath})`);
  R.ok(hashDec?.decision === 'hash', `precedence rule 2 fired: decision="${hashDec?.decision}" (expected "hash")`);
  R.ok(hashPos >= -TOL && hashPos < 100, `SourcesPage's own anchor scroll survived (the notes begin ${hashPos} px under the header)`);
  }

  // Rule 4 — a search-only change leaves the reader where they were. Driven
  // through the app's own control (Markets' range buttons write `?range=`),
  // not a synthetic pushState: a hand-rolled popstate carries no router key
  // and is read as a POP into an existing entry, which is rule 1, not rule 4.
  // R.LIVE_MARKETS, not '/markets'. The old path still LOADS via the client
  // mirror, so this block passed — but it tests scroll precedence rule 4, whose
  // logic turns on router-key and history-entry semantics, and a <Navigate
  // replace> redirect inserts exactly the entry type that logic is sensitive to.
  // It was asserting rule 4 against a different navigation than it names.
  if (oldPage(Routes.LIVE_MARKETS, '§3d: a change of ?range= leaves the page where it was scrolled to', R)) {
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
  }

  await page.context().close();
}

/** How far under the header the thing with this id begins. NaN, which is near nothing, where there is none. */
function place(page, id) {
  return page.evaluate((id) => Math.round((document.getElementById(id)?.getBoundingClientRect().top ?? NaN) - document.querySelector('.n-head').getBoundingClientRect().bottom), id);
}

/** Until the page's script runs and nothing on the page has moved for 300 ms: neither its scrollers nor what stands at its end. */
const still = async (page) => {
  await soft(page.waitForFunction(() => window.__XMR_NAV_DEBUG__, null, { timeout: 15000 }));
  const look = () => page.evaluate(() => [scrollY, ...['main.main', '.page-shell > :last-child', '.n-door'].map((s) => { const el = document.querySelector(s); return el && [el.scrollTop, el.getBoundingClientRect().bottom]; })].join());
  for (let was, same = 0, i = 0; same < 6 && i < 160; i++) { const now = await look(); same = now === was ? same + 1 : 0; was = now; await page.waitForTimeout(50); }
};

R.group('── §3e · a link within the page, and Back from it ─────────────');
if (oldPage(Routes.OPERATE_SUPERSTRESS, '§3e: a link to a place on the same page leads there, and Back returns to where it was followed', R)) {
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
      const top = await place(page, 'explorer');
      R.ok(top >= -TOL && top < 100, `${width}, from ${from}: the link leads to its place (${top} px under the header)`);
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
const GROWN = [Routes.FUTURE, Routes.OPERATE_NODE].filter((at) => oldPage(at, '§3h: what is read stays where it is when something above it grows', R));
for (const width of [390, 768, 1440]) for (const route of GROWN) {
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
if (oldPage(Routes.LIVE_MARKETS, '§4b: a range that is picked stands in the address without an entry in the history, and the one it begins with is not written', R)) {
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
    // the protocols share a pathname, so the address can be a moment ahead of the page
    await soft(page.waitForFunction((to) => { const a = document.querySelector('.n-door li a[class]'); return a && a.pathname + a.search === to; }, x.p, { timeout: 15000 }));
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

  /* What it is drawn with is asked for when it comes near. Under a simulator, which is as high as the window, that is from the start. */
  for (const [width, route, scroller, key, far = true] of [
    [1440, Routes.LIVE_MEMPOOL, '[data-mm-root]', 'mempool'], [1440, Routes.FUTURE, 'main.main', 'main'],
    [1440, `${Routes.LEARN_SIM}?p=fcmp`, 'main.main', 'main', false], [390, '/monero/tech', 'doc', 'doc'], [390, Routes.FUTURE_TREE, 'doc', 'doc'], [320, Routes.FUTURE_TREE, 'doc', 'doc'],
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
    // a page in a folder writes its own title in that face
    const own = folderAt(route) ? ['newsreader-italic-500'] : [];
    if (far) R.ok(String(early) === String(own) && String([...new Set(asked)].sort()) === String(['newsreader-italic-500', picture].sort()), `${width}, ${route}: its picture${own.length ? '' : ' and its face'} ${own.length ? 'is' : 'are'} asked for when it comes near, and not before (${early.join() || 'none'}; then ${asked})`);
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

  /* The static page of Protocols is served for each single one too, and those have other doors. So before the script has said which
   * one it is, that page asks for no picture, where any other page asks for its own. */
  const asked = {};
  for (const route of [`${Routes.FUTURE_PROTOCOL}?p=cuprate`, '/monero/tech']) for (const script of [false, true]) {
    const one = await (await browser.newContext({ viewport: { width: 390, height: 900 } })).newPage(), got = [];
    one.on('request', (r) => { const m = /nav\/(nx-\w+)/.exec(r.url()); if (m) got.push(m[1]); });
    if (script) { await open(one, route); await still(one); }
    else { await one.route('**/assets/index-*.js', (r) => r.abort()); await one.goto(BASE + route); }
    // a page that is not much higher than the window is near its door from the start, so with its script only the name counts
    const early = script ? '' : got.length;
    await one.locator('.n-next').scrollIntoViewIfNeeded();
    await one.waitForFunction((n) => [...document.querySelectorAll('.n-next img')].filter((i) => i.complete && i.naturalWidth).length === n, script || route === '/monero/tech' ? 1 : 0, { timeout: 5000 }).catch(() => {});
    await one.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    (asked[route] ??= []).push([early, ...got].join(' ').trim());
    await one.context().close();
  }
  R.ok(String(Object.values(asked)) === '0,nx-node,0 nx-legality,nx-legality', `while its static page stands, a single protocol asks for no door's picture, and then for its own, as any other page does (${JSON.stringify(asked)})`);
}

/* §7 to §10 · RETIRED with the menus they looked at. What they held is held anew:
 * the five words and where they lead, in one line (§13), what a word that is
 * pointed at does and after how long (§14), the word of each address, on the
 * desk and on a phone (§17), and the phone's bar (§18). The pill has no
 * successor: the line under the open word is a part of that word. */

/** The parts below, each in tabs of its own and a few at a time. One that breaks off is a failure, and the others go on. They look at
 *  the header, the row and the door. Nearly every page has a picture that moves, and without a graphics card a few of them at once
 *  keep a machine so busy that a page takes ten seconds to answer. So this browser has no 3D, and the stills stay. */
const { browser: flat } = await launchChromium({ flat: true });
const parts = [];
const part = (title, run) => parts.push(async () => {
  const said = [() => R.group(`── ${title}`)], tabs = [];
  const tab = async (path, on = {}) => {
    const ctx = await flat.newContext({ viewport: { width: 1440, height: 900 }, ...on });
    tabs.push(ctx);
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    if (path) { await page.goto(BASE + path, { waitUntil: 'domcontentloaded' }); if (on.javaScriptEnabled !== false) await alive(page); }
    return page;
  };
  const ok = (...a) => said.push(() => R.ok(...a));
  const same = (a, b, what) => { const [x, y] = [a, b].map((v) => JSON.stringify(v)); let i = 0; while (x !== y && x?.[i] === y?.[i]) i++; i = Math.max(0, i - 200); ok(x === y, what, `got  ${x?.slice(i, i + 700)}\n     want ${y?.slice(i, i + 700)}`); };
  try { await run({ tab, ok, same }); } catch (e) { ok(false, 'could be looked at to its end', String(e).slice(0, 500)); }
  await Promise.all(tabs.map((c) => c.close()));
  return () => said.forEach((say) => say());
});

/** The foot says what time it is once React has taken the page over. */
const alive = (page) => page.waitForFunction(() => /UTC \d\d:\d\d/.test(document.querySelector('.n-foot')?.textContent), null, { timeout: 20000 });
const pagesOf = (s) => s.cols.flatMap((c) => c.items);
const ABOUT = IA.find((s) => s.nav === 'footer');
/** The row as it is shown: the word it belongs to, its links, and which one is marked. */
const row = (page) => page.evaluate(() => {
  const nav = document.querySelector('.n-row');
  return nav && [nav.ariaLabel, [...nav.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')]), nav.querySelector('[aria-current="page"]')?.textContent ?? null];
});
const rowOf = (s, open = null) => [s.label, pagesOf(s).map((x) => [x.l, x.p]), open];
const word = (key) => NAV_IA.find((s) => s.key === key);
/** The middle of what this selector finds. */
const middle = async (page, selector) => { const b = await page.locator(selector).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const wordAt = (page, s) => middle(page, `.n-words a[href="${s.path}"]`);

part('§13 · five words in one line, and under each its pages', async ({ tab, same, ok }) => {
  for (const width of [1440, 1760]) {
    const page = await tab('/about/terms', { viewport: { width, height: 900 } });
    const [words, tops, mark, bar] = await page.evaluate(() => {
      const all = [...document.querySelectorAll('.n-words a')], home = document.querySelector('.n-mark');
      return [all.map((a) => [a.textContent, a.getAttribute('href')]), new Set(all.map((a) => a.getBoundingClientRect().top)).size, [home.getAttribute('href'), home.ariaLabel], document.querySelector('.n-bar').checkVisibility()];
    });
    same([words, tops, mark, bar], [NAV_IA.map((s) => [s.label, s.path]), 1, ['/', 'XMR.IRISH, home'], false], `${width}: the five words of the list in one line, each leads to its first page, the mark leads Home, and there is no bar`);
    const rows = [await row(page)], off = [];
    for (const s of NAV_IA) {
      await page.mouse.move(...await wordAt(page, s));
      await soft(page.waitForSelector(`.n-row[aria-label="${s.label}"]`, { timeout: 3000 }));
      rows.push(await row(page));
      const by = await page.evaluate((path) => {
        const left = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().left; };
        return left(document.querySelector('.n-row a')) - left(document.querySelector(`.n-words a[href="${path}"]`));
      }, s.path);
      if (Math.abs(by) > 5) off.push(`${s.label} by ${by.toFixed(1)}`); // where letters stand on whole pixels the mark is 4 px narrower
    }
    same(rows, [rowOf(ABOUT, 'Terms'), ...NAV_IA.map((s) => rowOf(s))], `${width}: Terms has the row of About, and each word that is pointed at shows its own pages, with the list's names and addresses`);
    ok(off.length === 0, `${width}: each row hangs under its word`, off.join(', '));
    // if only the stylesheet asked for it, they would stand in a face of the system at first, and move when their own comes
    const faces = await page.evaluate(() => [...document.querySelectorAll('.n-words a, .n-row a')].map((a) => {
      const s = getComputedStyle(a), plain = (x) => x.split(',')[0].replaceAll('"', '');
      const face = [...document.styleSheets].flatMap((x) => [...x.cssRules]).find((r) => r instanceof CSSFontFaceRule && plain(r.style.fontFamily) === plain(s.fontFamily) && r.style.fontWeight === s.fontWeight);
      const file = /url\("?([^")]+)/.exec(face.style.src)[1];
      return `${file} by ${performance.getEntriesByName(new URL(file, location.href).href)[0]?.initiatorType}`;
    }));
    same([...new Set(faces)], ['/fonts/geist-500.woff2 by link'], `${width}: the page itself asks for the face of the words and of the names under them`);
  }
  const foot = await (await tab('/')).evaluate(() => [...document.querySelectorAll('.n-foot > a')].map((a) => [a.textContent, a.getAttribute('href')]));
  same([foot[0][1], foot.slice(1)], [`${Routes.ABOUT_SOURCES}#release-notes`, pagesOf(ABOUT).map((x) => [x.l, x.p])], 'the foot leads to the release notes and to the pages about the site');
});

part('§14 · pointing at a word, by a clock that stands still', async ({ tab, same, ok }) => {
  const page = await tab('/live/network');
  const boxes = () => page.evaluate(() => ['.n-head', 'main.main', '#page-title'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round); }));
  /** What the page has at its upper edge, where a menu would open. */
  const seen = () => page.evaluate(() => [0.2, 0.4, 0.6].map((x) => !!document.elementFromPoint(innerWidth * x, document.querySelector('.n-head').getBoundingClientRect().bottom + 6).closest('main')));
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 5000);
  /** The word whose row is there after so many milliseconds. */
  const after = async (ms) => { await page.clock.runFor(ms); await page.waitForTimeout(40); return (await row(page))?.[0]; };
  const [away, learn] = [[720, 600], await wordAt(page, word('learn'))], was = [await boxes(), await seen()];
  await page.mouse.move(...away);
  await page.mouse.move(...learn);
  const shown = [await after(129), await after(1)], then = [await boxes(), await seen()];
  await page.mouse.move(...away);
  const left = [await after(259), await after(1)];
  same([shown, left], [['Live', 'Learn'], ['Learn', 'Live']], 'the row of Learn comes after 130 ms on its word, and the own one 260 ms after the header was left');
  same([then, was[1]], [was, [true, true, true]], 'meanwhile the header and the page stand where they stood, and nothing lies over the page');
  await page.mouse.move(...learn);
  await after(130);
  await page.mouse.move(700, 76, { steps: 4 });
  const inRow = await after(3000);
  await page.mouse.move(...away);
  await after(200);
  await page.mouse.move(700, 76);
  const again = await after(3000);
  await page.mouse.move(...away);
  same([inRow, again, await after(260)], ['Learn', 'Learn', 'Live'], 'it stays while the pointer is in it, and when the pointer comes back in time');
  const crossed = [];
  for (const s of NAV_IA) { await page.mouse.move(...await wordAt(page, s)); crossed.push(await after(100)); }
  await page.mouse.move(...away);
  crossed.push(await after(3000));
  same(crossed, Array(6).fill('Live'), 'a pointer that crosses all five words changes nothing');

  for (const [path, name] of [['/', 'Home'], ['/nowhere', 'the page of an unknown address'], ['/monero/nope', 'that of an unknown chapter']]) {
    const bare = await tab(path);
    /** How many rows, how many words that are marked, how far the page begins below the words, and whether a row lies over it. */
    const state = () => bare.evaluate(() => { const row = document.querySelector('.n-row'), words = document.querySelector('.n-top').getBoundingClientRect(), r = row?.getBoundingClientRect(); return [document.querySelectorAll('.n-row').length, document.querySelectorAll('.n-words [aria-current]').length, document.querySelector('main.main').getBoundingClientRect().top - words.bottom, r && [r.top - words.bottom, r.height, row.contains(document.elementFromPoint(5, r.top + 20))].join()]; });
    const none = await state();
    await bare.mouse.move(...await wordAt(bare, word('updates')));
    await soft(bare.waitForSelector('.n-row'));
    const some = [await state(), await row(bare)];
    await bare.mouse.move(...away);
    await soft(bare.waitForSelector('.n-row', { state: 'detached' }));
    same([none, some, await state()], [[0, 0, 0, null], [[1, 0, 0, '0,44,true'], rowOf(word('updates'))], [0, 0, 0, null]], `on ${name} no word is marked and there is no row, so the page begins right under the words. The row of a word that is pointed at lies over the page, which does not move`);
  }
});

part('§15 · the keys', async ({ tab, same }) => {
  const page = await tab('/monero/attacks');
  await page.focus('.n-mark');
  const got = [];
  for (const key of ['Tab', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'Escape', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowLeft', 'Tab']) {
    await page.keyboard.press(key);
    got.push(await page.evaluate((k) => `${k}: ${document.activeElement.textContent.trim()} · ${document.querySelector('.n-row').ariaLabel}`, key));
  }
  same(got, [
    'Tab: Live · Live', 'ArrowDown: Mempool · Live', 'ArrowRight: Network · Live', 'ArrowLeft: Mempool · Live', 'ArrowLeft: Markets · Live', 'Escape: Live · Live',
    'ArrowRight: Learn · Learn', 'ArrowDown: Attacks · Learn', 'ArrowRight: Demand · Learn', 'ArrowUp: Learn · Learn', 'ArrowLeft: Live · Live', 'ArrowLeft: Take part · Take part', 'Tab: All pages ⌘K · Learn',
  ], 'a word shows its row as soon as it has the focus. Down leads into the row, to the open page or the first one, left and right lead along and around, Escape and up lead back to the word, and "All pages" has the own row again');
  await page.focus('.n-mark');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.mouse.move(...await wordAt(page, word('explore')));
  await page.waitForTimeout(300);
  const kept = await page.evaluate(() => [document.activeElement.textContent, document.querySelector('.n-row').ariaLabel]);
  await page.keyboard.press('Enter');
  await soft(page.waitForFunction((to) => location.pathname === to && document.activeElement.id === 'main', word('live').path));
  same([kept, (await row(page))?.[2], await page.evaluate(() => document.activeElement.id)], [['Mempool', 'Live'], 'Mempool', 'main'], 'a pointer that rests on another word does not take the row away from the keyboard, and Enter opens the page with the focus in it');
  const terms = await tab('/about/terms');
  await terms.focus('.n-row a');
  await terms.keyboard.press('Escape');
  same(await terms.evaluate(() => document.activeElement.getAttribute('aria-label')), 'XMR.IRISH, home', 'the row of About has no word, and Escape leads to the mark');
});

for (const [width, height] of [[1440, 900], [390, 844]]) part(`§16 · the row rolls up where the page has a strip of its own, ${width}`, async ({ tab, same, ok }) => {
  /** How far down the window reaches what stays there while the page moves. */
  const covered = (page) => page.evaluate(() => {
    const stays = (e) => e?.closest('.n-head') ?? (() => { for (; e; e = e.parentElement) if (/sticky|fixed/.test(getComputedStyle(e).position)) return e; })();
    const row = document.querySelector('.n-row'); // at the top of a page it lets a click through, so there no point finds it
    return Math.max(row.checkVisibility({ visibilityProperty: true }) ? Math.round(row.getBoundingClientRect().bottom) : 0, ...[0.03, 0.3, 0.5, 0.7].map((x) => { let low = 0; for (let y = 0; y < 400; y++) if (stays(document.elementFromPoint(innerWidth * x, y))) low = y + 1; return low; }));
  });
  /** Moves the page as a reader does, each step when the browser has told of the one before, and waits until the row and the strip have stopped. */
  const read = async (page, times, by) => {
    await page.evaluate(async ([times, by]) => {
      const box = [document.querySelector('[data-mm-root]'), document.querySelector('main.main'), document.scrollingElement].find((e) => e && e.scrollHeight > e.clientHeight + 5 && (e === document.scrollingElement || getComputedStyle(e).overflowY !== 'visible'));
      const from = box === document.scrollingElement ? document : box;
      for (let i = 0, was; i < times; i++) {
        was = box.scrollTop;
        box.scrollTop += by;
        if (box.scrollTop !== was) await new Promise((go) => document.addEventListener('scroll', (e) => { if (e.target === from) go(); }, { capture: true }));
      }
    }, [times, by]);
    await rested(page);
  };
  const rested = (page) => page.evaluate(async () => { for (let calm = 0; calm < 4; calm = document.getAnimations().some((a) => a instanceof CSSTransition && a.playState === 'running') ? 0 : calm + 1) await new Promise((go) => requestAnimationFrame(go)); });
  const up = (page) => page.evaluate(() => [document.documentElement.hasAttribute('data-up'), document.querySelector('.n-row').checkVisibility({ visibilityProperty: true })]);
  const [UP, DOWN] = [[true, false], [false, true]];
  for (const path of [Routes.FUTURE, Routes.LIVE_MEMPOOL]) {
    const page = await tab(null, { viewport: { width, height } });
    // the site is left waiting for its answers: a bad one brings the notice of a feed that is down, and in the midst of this
    await page.route('**/api/**', () => {});
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    await alive(page);
    const start = await up(page), most = await covered(page);
    await read(page, 10, 90);
    const reading = await up(page), least = await covered(page);
    await read(page, 2, -40);
    const back = [await up(page), await covered(page)];
    same([start, reading, back], [DOWN, UP, [DOWN, most]], `${path}: the row rolls up while the page is read downwards, and comes back on the way up`);
    ok(least >= 54 && least <= 110, `${path}: header and strip together cover ${least} px of the window while one reads, and ${most} before`);
    await read(page, 4, 90);
    const again = await up(page);
    await page.focus('.n-mark');
    await page.keyboard.press(width > 900 ? 'Tab' : 'Shift+Tab');
    await page.keyboard.press(width > 900 ? 'Shift+Tab' : 'Tab');
    await rested(page);
    const keyed = await up(page);
    await page.evaluate(() => document.activeElement.blur());
    await soft(page.waitForSelector(':root[data-up]')); // a word that had the focus keeps its row for a moment
    await rested(page);
    same([again, keyed, await up(page)], [UP, DOWN, UP], `${path}: it is there as long as the keyboard is in the header`);
    let pointed = DOWN;
    if (width > 900) {
      await page.mouse.move(...await wordAt(page, word('explore')));
      await soft(page.waitForSelector('.n-row[aria-label="Explore"]'));
      await rested(page);
      pointed = await up(page);
      await page.evaluate(() => [...document.querySelectorAll('.n-row a')].find((a) => a.textContent === 'Quotes').click());
    } else await page.evaluate(() => document.querySelector('.n-bar a[href="/learn"]').click());
    await page.waitForFunction(() => location.pathname.startsWith('/learn') && document.activeElement.id === 'main');
    const there = await up(page);
    await page.goBack();
    await page.waitForFunction((to) => location.pathname === to && window.__XMR_NAV_DEBUG__?.pathname === to, path);
    await rested(page);
    same([pointed, there, await up(page)], [DOWN, DOWN, DOWN], `${path}: ${width > 900 ? 'a word that is pointed at brings a row back, ' : ''}the page that is opened from there has its row, and so has this one after Back`);
  }
  const other = await tab('/monero/tech', { viewport: { width, height } });
  const before = await covered(other);
  await read(other, 10, 90);
  same([await up(other), await covered(other)], [DOWN, before], 'a page without a strip keeps its row');
});

/** What is marked in the navigation, and whether a reader can see it. */
const marks = (page) => page.evaluate(() => {
  const seen = (e) => { const b = e.getBoundingClientRect(); return e.checkVisibility() && b.left >= -0.5 && b.right <= innerWidth + 0.5 && b.width > 0; };
  const all = (s) => [...document.querySelectorAll(s)].filter(seen).map((a) => a.textContent.trim()).join('+') || '-';
  return [all('.n-words [aria-current="true"], .n-bar [aria-current="true"]'), all('.n-row [aria-current="page"]')].join(' › ');
});
const TX_PATH = `/live/mempool/tx/${'0123456789abcdef'.repeat(4)}`;
/** Every address, and what is marked there. */
const MARKED = [
  ...PAGES.map((x) => [x.p, `${wordOf(x) === ABOUT ? '-' : wordOf(x).label} › ${x.l}`]),
  [Routes.LEARN_SIM, 'Explore › Simulators'], [`${Routes.LEARN_SIM}?p=fcmp`, 'Explore › Simulators'], [TX_PATH, 'Live › Mempool'], ['/', '- › -'], ['/nowhere', '- › -'],
];
/** In every frame from the first on: how high the header is, and where the page begins. */
const watch = () => {
  window.__held = [];
  (function look() {
    const [head, main] = ['.n-head', 'main.main'].map((s) => document.querySelector(s)?.getBoundingClientRect()), is = head && main && [head.height, main.top + scrollY].map(Math.round).join(' / ');
    if (is && is !== window.__held.at(-1)) window.__held.push(is);
    requestAnimationFrame(look);
  })();
};
for (const [width, height, some] of [[1440, 900], [390, 844], [820, 1180, ['/', '/nowhere', '/live/mempool', '/future', '/monero/attacks']]]) for (const script of some ? [true] : [false, true]) part(`§17 · the word and the page are marked, ${width}, ${script ? 'once the script runs' : 'in the static page'}`, async ({ tab, ok }) => {
  // the static page of the protocols does not know which one is asked for
  const all = MARKED.filter(([p]) => (some ? some.includes(p) : script || !p.includes('?'))), bad = [], moved = [], next = all.entries();
  await Promise.all([0, 1].map(async () => {
    const page = await tab(null, { viewport: { width, height }, javaScriptEnabled: script });
    if (script) await page.addInitScript(watch);
    for (const [, [path, want]] of next) {
      await page.goto(BASE + path, { waitUntil: script ? 'domcontentloaded' : 'load' });
      if (script) await soft(alive(page));
      // the row brings the open page into view once the script runs
      let got = await marks(page);
      for (let i = 0; got !== want && i < 40; i++) { await page.waitForTimeout(100); got = await marks(page); }
      if (got !== want) bad.push(`${path}: ${got}, not ${want}`);
      const held = script ? await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(window.__held))))) : ['-'];
      if (held.length !== 1) moved.push(`${path}: ${held.join(', then ')}`);
    }
  }));
  ok(all.length >= (some?.length ?? 26) && bad.length === 0, `at ${all.length} addresses the word is marked and the open page is in view in its row`, bad.join('; '));
  if (!script) return;
  ok(moved.length === 0, 'at each of them the header keeps its height and the page its place, from the first frame until the script runs', moved.join('; '));
  if (some) return;
  const page = await tab('/learn/sim?p=decoy', { viewport: { width, height } });
  const [name, hue, colours] = await page.evaluate(() => {
    const [w, x] = [document.querySelector(innerWidth > 900 ? '.n-words [aria-current]' : '.n-bar [aria-current]'), document.querySelector('.n-row [aria-current]')];
    return [document.querySelector('.n-row > :last-child').textContent, x.style.getPropertyValue('--c'), [innerWidth > 900 ? getComputedStyle(w, '::after').backgroundColor : getComputedStyle(w).color, getComputedStyle(x).color]];
  });
  const rgb = `rgb(${[1, 3, 5].map((i) => parseInt(hue.slice(i, i + 2), 16)).join(', ')})`;
  ok(name === 'Time tide' && hue === PAGES.find((x) => x.id === 'simulators').hue && colours.every((c) => c === rgb), `after Simulators stands the simulator's own name (${name}), and both marks have the page's colour (${hue}; ${colours.join(' ')})`);
});

part('§18 · the bar of the phone', async ({ tab, same, ok }) => {
  const small = (page, selector) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).map((e) => [e.textContent.trim(), e.getBoundingClientRect()])
    .filter(([, b]) => b.height < 44 || b.width < 44).map(([name, b]) => `${name} ${Math.round(b.width)}x${Math.round(b.height)}`), selector);
  const look = (page) => page.evaluate(() => {
    const shown = (e) => e.checkVisibility(), box = (e) => e.getBoundingClientRect(), bar = [...document.querySelectorAll('.n-bar a')].filter(shown);
    return {
      words: bar.map((a) => [a.textContent, a.getAttribute('href')]), top: [...document.querySelectorAll('.n-words a')].filter(shown).length,
      cut: bar.filter((a) => a.scrollWidth > a.clientWidth || parseFloat(getComputedStyle(a).fontSize) < 12).map((a) => a.textContent),
      side: Math.max(...[document.scrollingElement, document.querySelector('main.main')].map((e) => e.scrollWidth - e.clientWidth)),
      row: (() => { const a = document.querySelector('.n-row [aria-current]'); return !!a && box(a).left >= 0 && box(a).right <= innerWidth; })(),
    };
  });
  const got = {}, ends = [];
  await Promise.all([[320, 640], [360, 740], [390, 844], [430, 932]].map(async ([width, height]) => {
    const page = await tab(null, { viewport: { width, height }, hasTouch: true, isMobile: true });
    for (const path of ['/monero/bottomline', Routes.LIVE_MEMPOOL, '/about/terms']) {
      await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
      await alive(page);
      const here = got[`${width} ${path}`] = { ...await look(page), small: await small(page, '.n-head :is(a, button), .n-bar a') };
      const end = await page.evaluate(async () => {
        for (let same = 0, was = -1; same < 8; ) { scrollTo(0, document.documentElement.scrollHeight); await new Promise(requestAnimationFrame); same = scrollY === was ? same + 1 : 0; was = scrollY; }
        const top = (s) => document.querySelector(s).getBoundingClientRect(), door = top('.n-along'), foot = top('.n-foot > :last-child');
        return [Math.round(innerHeight - top('.n-bar').top), Math.round(top('.n-bar').top - foot.bottom), door.bottom < foot.top];
      });
      if (end[0] !== 60 || end[1] < 0 || !end[2]) ends.push(`${width} ${path}: ${end}`);
      here.small.push(...await small(page, '.n-door a:not([tabindex]), .n-foot > a')); // what it is not near to has no size yet
    }
  }));
  const all = Object.entries(got), bad = (key) => all.filter(([, x]) => (Array.isArray(x[key]) ? x[key].length : x[key])).map(([at, x]) => `${at}: ${x[key]}`);
  ok(all.length === 12 && all.every(([, x]) => JSON.stringify(x.words) === JSON.stringify(NAV_IA.map((s) => [s.label, s.path])) && !x.top), 'at 320, 360, 390 and 430 px the five words stand in the bar, and not in the header', JSON.stringify(all[0]));
  same([bad('cut'), bad('small'), bad('side'), all.filter(([, x]) => !x.row).map(([at]) => at)], [[], [], [], []], 'no word of it is cut, every target has 44 px, nothing runs off the side, and the open page is in view in its row');
  ok(ends.length === 0, 'at the end of a page the door and the foot stand above the bar', ends.join('; '));

  const edge = [];
  for (const width of [900, 901]) {
    const page = await tab('/monero/bottomline', { viewport: { width, height: 800 } }), { words, top } = await look(page);
    edge.push([words.length, top]);
  }
  same(edge, [[5, 0], [0, 5]], 'up to 900 px the words are in the bar, and from 901 in the header');

  // the row follows a reader who does not load an address, but goes on by the door, by a word of the bar and with Back
  const goes = await tab(Routes.FUTURE, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), lost = []; // the pictures of the pages stand still, for the row is looked at
  const follows = async (how, { l, p }) => {
    const there = await soft(goes.waitForFunction(([l, p]) => { const a = document.querySelector('.n-row [aria-current="page"]'), b = a?.getBoundingClientRect(); return location.pathname + location.search === p && a?.textContent === l && b.left >= 0 && b.right <= innerWidth; }, [l, p], { timeout: 4000 }));
    if (!there) lost.push(`${how} ${l}: ${await goes.evaluate(() => { const a = document.querySelector('.n-row [aria-current="page"]'), b = a?.getBoundingClientRect(); return `${a?.textContent} at ${Math.round(b?.left)} to ${Math.round(b?.right)}`; })}`);
  };
  // a page can grow while it loads, the tree from 6,500 to 24,800 px, and its door goes down with it, away from the finger. So it is tapped once the page
  // has kept its height for half a second, and again if the page has moved all the same and the finger met something else. A door that is met is not tapped twice
  const door = async () => {
    for (let i = 0; i < 5; i++) {
      await soft(goes.waitForFunction(() => { const high = document.documentElement.scrollHeight, now = performance.now(); if (window.__high !== high) { window.__high = high; window.__since = now; } return now - window.__since > 500; }, null, { timeout: 10_000 }));
      await goes.evaluate(() => { window.__met = null; addEventListener('click', (e) => { window.__met = !!e.target.closest('.n-next'); }, { capture: true, once: true }); });
      await goes.locator('.n-next').tap();
      await soft(goes.waitForFunction(() => window.__met !== null, null, { timeout: 1000 }));
      if (await goes.evaluate(() => window.__met)) return;
    }
  };
  const [updates, learn, [take]] = ['updates', 'learn', NAV_IA.at(-1).key].map((k) => pagesOf(word(k)));
  for (const x of updates.slice(1)) { await door(); await follows('the door to', x); } // the protocols, one address but for what follows the "?"
  await goes.locator(`.n-bar a[href="${learn[0].p}"]`).tap();
  await follows('the bar to', learn[0]);
  for (const x of learn.slice(1)) { await door(); await follows('the door to', x); }
  await goes.locator('.n-bar a').last().tap();
  await follows('the bar to', take);
  await goes.goBack();
  await follows('Back to', learn.at(-1));
  ok(learn.length > 7 && updates.length > 6 && lost.length === 0, `by the door through the ${updates.length} pages of Updates and the ${learn.length} of Learn, by the bar to ${learn[0].l} and ${take.l}, and with Back: the open page is in view in the row each time`, lost.join('; '));

  // the page is held by its place in the window, and what stays there must not push it on
  const page = await tab('/monero/attacks', { viewport: { width: 390, height: 844 } });
  await page.evaluate(async () => { for (let i = 0; i < 10; i++) { scrollBy(0, 90); await new Promise(requestAnimationFrame); } });
  await page.focus('.n-all');
  const from = await page.evaluate(() => scrollY), at = [];
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); at.push(await page.evaluate(() => [document.activeElement.closest('.n-head, .n-bar')?.className ?? 'the page', scrollY])); }
  const held = at.filter(([where]) => where !== 'the page');
  ok(held.length === 14 && held.every(([, y]) => y === from), `the Tab key goes through the row and the bar, and the page stays at ${from}`, JSON.stringify(at));
});

part('§19 · the script of the next page comes before the press', async ({ tab, same }) => {
  /** Every script and picture that a tab has asked for: that of a page in a folder is called after its folder. */
  const watch = (page) => {
    const asked = [];
    page.on('request', (r) => { const m = /\/(?:assets|nav)\/(\w+-page|\w+)-[\w-]+\.(?:js|webp)$/.exec(r.url()); if (m) asked.push(m[1]); });
    return (...names) => names.map((n) => asked.filter((x) => x === n).length);
  };
  const quiet = async (page) => { await page.waitForLoadState('load'); await page.waitForTimeout(400); };
  const near = (page) => page.evaluate(async () => {
    const box = [document.querySelector('main.main'), document.scrollingElement].find((e) => e.scrollHeight > e.clientHeight + 5 && (e === document.scrollingElement || getComputedStyle(e).overflowY !== 'visible'));
    while (document.querySelector('.n-door').getBoundingClientRect().top > innerHeight * 1.8) { box.scrollTop += 200; await new Promise(requestAnimationFrame); }
  });
  for (const [width, height] of [[1440, 900], [390, 844]]) for (const saved of [false, true]) {
    const page = await tab(null, { viewport: { width, height } }), count = watch(page);
    if (saved) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ saveData: true }) }));
    await page.goto(BASE + '/monero/attacks');
    await alive(page);
    await quiet(page);
    const before = count('thesis7-page', 'nx');
    await near(page);
    await quiet(page);
    same([before, count('thesis7-page', 'nx')], [[0, 0], [saved ? 0 : 1, 1]], `${width}: ${saved ? 'where data is saved it does not, not even when the door is near' : 'not with the page, but when the door is less than a window away, and its picture then, too'}`);
  }
  const page = await tab(null), count = watch(page);
  await page.goto(BASE + '/monero/attacks');
  await alive(page);
  await quiet(page);
  const pages = ['mm', 'network-page', 'node-page', 'AllPages', 'th'], before = count(...pages);
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 5000);
  /** The pointer goes there and stays so many milliseconds. */
  const rest = async (at, ms) => { await page.mouse.move(...at); await page.clock.runFor(ms); await page.waitForTimeout(40); };
  const button = await middle(page, 'button.n-all');
  for (const at of [await wordAt(page, word('part')), button]) { await rest(at, 129); await rest([720, 600], 3000); }
  await quiet(page);
  const crossed = count(...pages);
  await rest(await wordAt(page, word('live')), 130);
  await rest(await middle(page, '.n-row a:text-is("Network")'), 130);
  await rest(button, 130);
  for (let i = 0; i < 100 && count('th')[0] < PAGES.length; i++) await page.waitForTimeout(100); // they are asked for as soon as the script of the map is there
  await quiet(page);
  const pointed = count(...pages);
  await page.mouse.click(...button);
  await page.getByRole('dialog', { name: 'All pages' }).waitFor();
  await quiet(page);
  same([before, crossed, pointed, count(...pages)], [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [1, 1, 0, 1, PAGES.length], [1, 1, 0, 1, PAGES.length]], 'that of a page whose name is pointed at comes, and the map with its pictures when its button is. A pointer that only crosses them fetches nothing, and the press that follows nothing more');
  const keys = await tab(null), asked = watch(keys);
  await keys.goto(BASE + '/monero/attacks');
  await alive(keys);
  await quiet(keys);
  await keys.focus('.n-words a[href="/learn"]');
  await keys.keyboard.press('Tab');
  await quiet(keys);
  same(asked('FuturePage', 'node-page'), [1, 0], 'and that of a page whose name the keyboard comes to');
});

part('§20 · the door does not come into the window while a page is on its way', async ({ tab, same }) => {
  /** Where the door was, frame by frame, and what the browser counts as moved. */
  const record = () => {
    window.__door = []; window.__moved = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.sources.some((s) => s.node?.parentElement?.closest('.n-door, .n-foot') || s.node?.closest?.('.n-door, .n-foot'))) window.__moved += e.value; }).observe({ type: 'layout-shift', buffered: true });
    (function look() { const d = document.querySelector('.n-door'); if (d?.checkVisibility()) window.__door.push(Math.round(d.getBoundingClientRect().top - innerHeight)); requestAnimationFrame(look); })();
  };
  const got = [];
  for (const [width, height] of [[1440, 900], [390, 844]]) for (const [from, press, sign] of [['/learn/sim?p=decoy', null, '#page-title'], ['/monero/attacks', '.n-row a[href="/monero/thesis"]', '.th-panel']]) {
    const page = await tab(null, { viewport: { width, height } });
    await page.addInitScript(record);
    /** From now on each script takes its time. */
    const slow = () => page.route('**/assets/*.js', async (r) => { await new Promise((go) => setTimeout(go, 400)); await soft(r.continue()); });
    if (!press) await slow();
    await page.goto(BASE + from, { waitUntil: 'domcontentloaded' });
    if (press) { await alive(page); await page.waitForTimeout(300); await slow(); await page.evaluate(() => { window.__door = []; window.__moved = 0; }); await keyActivate(page, press, ''); }
    await soft(page.waitForSelector(sign, { state: 'attached' }));
    await alive(page);
    await soft(page.waitForFunction(() => window.__door.length > 20));
    const [first, moved] = await page.evaluate(() => [Math.min(...window.__door), window.__moved]);
    got.push([width, from, first >= 0 && first < Infinity ? 'below the window' : `${first} px from its edge`, moved < 0.005 ? 0 : +moved.toFixed(4)]);
  }
  same(got, [1440, 390].flatMap((w) => ['/learn/sim?p=decoy', '/monero/attacks'].map((p) => [w, p, 'below the window', 0])), 'neither under a simulator that is typed, nor under a page whose own part comes late, and neither the door nor the foot is pushed away');
});

/* What the header says when the live numbers have stopped, with a light, before "All pages". Its feeds answer here, so that they can
 * fall silent and come back: the payments that wait and the fees, which are the pair that `feedDegraded` asks for first. Whether the
 * words can be read in each theme is measured by verify-contrast.mjs. */
const SAID = { late: 'The Monero nodes do not answer. Every figure is the last good reading, with its age.', off: 'You are offline. Every figure is the last good reading, with its age.' };
const fed = () => {
  const now = Math.floor(Date.now() / 1000), TIP = 3_800_000, f = { silent: false };
  const good = {
    tip: { height: TIP }, fees: { fee: 20000, fees: [20000, 80000, 320000, 4000000], quantization_mask: 10000 },
    network: { height: TIP + 1, difficulty: 7e11, hashrate: 58e8, target: 120, tx_count: 24e6, nettype: 'mainnet', version: '0.18.5.5', block_weight_limit: 6e5, block_weight_median: 3e5, database_size: 21e10, synchronized: true, top_block_hash: 'c'.repeat(64), adjusted_time: now },
    blocks: { blocks: Array.from({ length: 30 }, (_, i) => ({ height: TIP - i, timestamp: now - 60 - i * 120, size: 9000 + i, block_weight: 9000 + i, num_txes: 5, tx_count: 5, reward: 6e11, difficulty: 7e11, hash: String(1000 + i).repeat(16) })) },
    mempool: { pool_list: 'ok', tx_count: 9, bytes_total: 14580, recent_txs: Array.from({ length: 9 }, (_, i) => ({ txid: String(i).repeat(64), blob_size: 1500 + i, weight: 1500 + i, fee: 3e7, fee_rate: 20000, receive_time: now - i * 8 })) },
  };
  f.answer = (route) => {
    const key = new URL(route.request().url()).pathname.replace('/api/xmr/', ''), json = good[key];
    return json && !(f.silent && /mempool|fees/.test(key)) ? route.fulfill({ json }) : route.fulfill({ status: 503, json: { error: 'upstream' } });
  };
  return f;
};
for (const [width, height, late, off] of [[1440, 900, 'The numbers are late. See what is broken', 'You are offline'], [1280, 800, 'The numbers are late. See what is broken', 'You are offline'], [1000, 700, 'Numbers are late', 'You are offline'], [390, 844, 'Numbers are late', 'You are offline'], [320, 640, 'Late', 'Late']]) for (const path of [Routes.HOME, '/monero/attacks', Routes.LIVE_MEMPOOL]) part(`§21 · the numbers are late, ${width}, ${path}`, async ({ tab, same }) => {
  const f = fed(), page = await tab(null, { viewport: { width, height } }), ctx = page.context();
  await page.addInitScript(() => { window.__XMR_TIER_MS__ = { fast: 300, chain: 400, market: 2000 }; });
  await page.route('**/api/**', f.answer);
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await alive(page);
  await page.evaluate(async () => { await document.fonts.ready; const e = document.querySelector('.n-head [role=status]'); window.__told = []; new MutationObserver(() => { if (e.textContent) window.__told.push(e.textContent); }).observe(e, { childList: true, characterData: true, subtree: true }); });
  const until = (kind) => soft(page.waitForFunction((k) => (document.querySelector('.n-late')?.dataset.kind ?? '') === k, kind));
  /** Where all of the header and the first of the page stand; what the light says, what it lies on, and whether it is whole. */
  const look = () => page.evaluate(() => {
    const at = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width].map((n) => +n.toFixed(1)); }, box = (e) => e.getBoundingClientRect();
    const all = [...document.querySelectorAll('.n-head, .n-top, .n-mark, .n-words a, .n-all, .n-row a, main.main, #page-title')], light = document.querySelector('.n-late'), l = light && box(light), said = light && [...light.children].filter((e) => box(e).width > 0);
    return {
      stands: JSON.stringify([...all.map(at), box(document.querySelector('.n-head')).height]),
      says: light ? said.map((e) => e.textContent).join() : '',
      on: light ? all.slice(2, -2).filter((e) => { const r = box(e); return r.width && r.left < l.right && r.right > l.left && r.top < l.bottom && r.bottom > l.top; }).map((e) => e.textContent) : [],
      whole: !light || said.every((e) => { const r = box(e), t = document.createRange(); t.selectNodeContents(e); return t.getClientRects().length === 1 && r.left >= l.left && r.right <= innerWidth && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }),
    };
  });
  await until('');
  const was = await look(), seen = [];
  const step = async (kind) => { await until(kind); const now = await look(); seen.push([now.says, now.stands === was.stands ? 'nothing moved' : `${was.stands} is now ${now.stands}`, now.on, now.whole]); };
  f.silent = true; await step('degraded');
  f.silent = false; await step('');
  await ctx.setOffline(true); await step('offline');
  await ctx.setOffline(false); await step('');
  same([was.says, ...seen], ['', ...[late, '', off, ''].map((w) => [w, 'nothing moved', [], true])], 'the words stand whole before "All pages" and on nothing else, nothing moves when they come or go, and they go when the numbers are back');
  f.silent = true; await until('degraded');
  await soft(page.click('.n-late'));
  await soft(page.waitForURL(BASE + Routes.ABOUT_SOURCES));
  await alive(page);
  same([new URL(page.url()).pathname, await page.evaluate(() => window.__told)], [Routes.ABOUT_SOURCES, [SAID.late, SAID.off, SAID.late]], 'they lead to the page that shows what is broken, and each time a listener is told once, in a whole sentence');
});

const queue = parts.map((run, i) => ({ run, i })), told = [];
await Promise.all(Array.from({ length: 3 }, async () => { for (let next; (next = queue.shift()); ) told[next.i] = await next.run(); }));
told.forEach((say) => say());

await Promise.all([browser, flat].map((b) => b.close()));
process.exit(R.finish());
