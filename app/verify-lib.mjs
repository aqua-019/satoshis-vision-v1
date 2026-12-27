// verify-lib.mjs — shared launcher + route inventory for the v6.0.10 gates.
//
// Every Playwright gate in this repo re-implemented the same WebKit→Chromium
// fallback preamble (verify-mobile.mjs:1-25 is the original). v6.0.10 adds four
// more gates, so it moves here once. Nothing else is shared: each gate still
// owns its own assertions and its own exit code.

import { webkit, chromium } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';
// The canonical route constants. Imported rather than retyped so a rename
// cannot leave a filter here pointing at a path that no longer exists — which
// is exactly how SIM_ROUTES silently became [] (see its comment below).
import { R } from './scripts/routes.mjs';
import { PAGES, wordOf } from './src/nav/ia.ts';
// The switch by which every gate but those of the boot opens Home without it.
import { COLDBOOT_FLAG, COLDBOOT_OFF } from './src/landing/boot/gate.ts';
// The /api/status fixture, re-exported so all 25+ e2e gates that import it
// keep working, but imported from verify-fixtures.mjs so that api/verify-status.mjs
// can load it without pulling in playwright (which would break the build job's
// offline-only contract).
import { STATUS_FIXTURE } from './verify-fixtures.mjs';

export const BASE = process.env.VERIFY_BASE || 'http://localhost:4173';

function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  if (existsSync(root)) {
    for (const d of readdirSync(root).filter((n) => n.startsWith('chromium-')).sort().reverse()) {
      const p = root + '/' + d + '/chrome-linux/chrome';
      if (existsSync(p)) return p;
    }
  }
  for (const winPath of [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ]) {
    if (existsSync(winPath)) return winPath;
  }
  return undefined;
}

/** Prefer WebKit — it is the mobile-Safari engine, and §7 asks for a real
 *  device rather than DevTools emulation; WebKit is the closest this sandbox
 *  can get. Some sandboxes cannot fetch the WebKit build (CDN not in the
 *  network allowlist), so fall back to Chromium: every property these gates
 *  measure (layout width, computed font-size, CTM scale) is engine-agnostic. */
export async function launch() {
  try {
    const b = await webkit.launch();
    return { browser: b, engine: 'webkit' };
  } catch {
    const executablePath = findChrome();
    const b = await chromium.launch(executablePath ? { executablePath } : {});
    return { browser: b, engine: 'chromium' };
  }
}

/**
 * Chromium, explicitly — for gates that measure something WebKit cannot report.
 *
 * `launch()` above prefers WebKit, which is right for layout and typography
 * (it is the mobile-Safari engine). It is WRONG for anything reading a
 * Chromium-only API: `PerformanceObserver` has no `layout-shift` entry type in
 * WebKit, so an observer registered there simply never fires and a CLS gate
 * built on `launch()` reads 0.0 and reports green. That is a gate passing
 * something it did not measure — the exact failure this repo keeps re-learning.
 *
 * CI installs chromium only (ci.yml's "Install Chromium" step), and this
 * sandbox has no WebKit build either, so in both places `launch()` happens to
 * fall through to Chromium today. "Happens to" is the problem: the moment a
 * developer with a full Playwright install runs the gate, it goes vacuous
 * silently. Pin the engine rather than relying on which browsers are present.
 *
 * `gl` gives it WebGL, drawn by the processor, for a machine that has no graphics card.
 */
/** `flat`: without 3D, so every page keeps the still of its picture. For what is asked of the page round it. */
export async function launchChromium({ gl = false, flat = false } = {}) {
  const executablePath = findChrome();
  const browser = await chromium.launch({ ...(executablePath ? { executablePath } : {}), ...(gl ? { args: GL_ARGS } : flat ? { args: ['--disable-3d-apis'] } : {}) });
  return { browser, engine: 'chromium' };
}
const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/* ── The documented measurement profile — declared ONCE ───────────────────
 * PERF-BASELINE.md's Method section defines the conditions every perf number
 * in this repo is measured under. verify-cls.mjs owned the only copy until
 * v6.1.5 added verify-vitals.mjs; two gates each holding their own copy of
 * "the documented profile" is the second-home-for-an-invariant failure that
 * verify-reporter.mjs:16-29 was split out to prevent, and the two would drift
 * apart with nothing failing. verify-resilience.mjs asserts neither gate
 * re-declares these locally.
 *
 * KNOWN ASYMMETRIES, because a profile that hides them overclaims:
 *  1. scripts/serve-dist.mjs serves assets UNCOMPRESSED — no gzip, no brotli,
 *     no content-encoding (it sets a raw content-length at :44). Vercel
 *     compresses. So CSS/JS here arrive at ~5x their production transfer size:
 *     the one stylesheet is 73,031 B raw against 14,863 B gzip.
 *  2. Playwright's route.fulfill() short-circuits BEFORE the network stack, so
 *     these conditions throttle the document, bundle and fonts but NOT any
 *     mocked /api/* response. Use MOCK_LATENCY_MS to give the feed a stated
 *     latency rather than an unrealistic instant one.
 * Neither is chased: serve-dist has already changed once (v6.1.4's 501) and
 * changing it again would invalidate every number recorded against it. */
export const SLOW_4G = {
  offline: false,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
  latency: 150,
};
export const CPU_THROTTLE = 6;
/** The CPU reference: a busy-loop of fixed work under that throttle, in ms.
 *  Measured 241-262 ms across 24 sandbox runs. verify-vitals.mjs judges by it
 *  whether a runner is contended, and verify-p-tree.mjs sets the throttle by
 *  it, so that its slow phone is the same one on every machine. */
export const CPU_REF_MS = 260;
/** That work, consumed so it cannot be optimised away. */
export const CPU_PROBE = () => {
  const t0 = performance.now();
  let x = 0;
  for (let i = 0; i < 3_000_000; i++) x = (x + i * 2166136261) % 4294967296;
  window.__CPU_SINK__ = x;
  return performance.now() - t0;
};
export const PHONE = { width: 390, height: 844, deviceScaleFactor: 3 };
/** Deterministic stand-in for real feed latency. See asymmetry 2 above. */
export const MOCK_LATENCY_MS = 120;

/** Apply SLOW_4G + CPU_THROTTLE to one page via CDP. Chromium only. */
export async function throttle(ctx, page) {
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', SLOW_4G);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_THROTTLE });
  return cdp;
}

/** Every addressable surface in the app. Tabs and simulator query params are
 *  separate entries because they are separate LAYOUTS — walking only the
 *  top-level routes is how the legality tab shipped broken twice.
 *
 *  v6.1.3 — the simulator list below carries all 21 `?p=` ids registered in
 *  src/views/protocols.tsx's COMPONENTS map (verified against that file and
 *  its metadata twin, src/views/protocol-meta.ts, not just trusted from a
 *  prior copy of this comment). It previously listed 15 and silently skipped
 *  the six-member "Future protocol" group (seraphis, jamtis, carrot, cuprate,
 *  stressnet, ospead) in every browser gate that iterates ROUTES — those six
 *  routes existed in the app and were never walked here.
 *
 *  Nav restructure (13-route IA, scripts/routes.mjs's `R`) — the 8 old
 *  top-level routes are renamed in place (`/mempool` → `/live/mempool`, etc.)
 *  and two more top-level entries are ADDED: `/live/markets/thesis` and
 *  `/future/outlook`, both of which used to be `/monero/:tab` members
 *  (`markets`, `outlook`) and are gone from that tab set as a result — it
 *  drops from 9 to 7. The 21 simulators move from `/simulate?p=<id>` to
 *  `/learn/sim?p=<id>`. Total route count was 43 at that restructure: 10
 *  top-level (8 renamed + 2 new) + 4 education tabs (renamed to
 *  /learn/<tab>) + 7 monero tabs (markets/outlook removed) + 21 simulators
 *  + 1 404.
 *
 *  IT IS 53 NOW, and this paragraph said "stays 43" for four releases while
 *  the per-entry comments below correctly counted 43 → 44 → 45 → 46 → 47.
 *  Two figures in one file disagreeing, which is the defect CLAUDE.md
 *  records against ITSELF twice — each `?v=` PR updated its own comment and
 *  not the summary. p3·16 adds `/operate/superstress` (47 → 48), p4·04
 *  adds `/operate/mine` (48 → 49) and p4·05 adds `/about/site` (49 → 50).
 *
 *  AND IT RECURRED IMMEDIATELY: p4·06 added TWO entries (`/future/protocol`
 *  bare and `?p=fcmp`), taking the list to 52, and updated its own session
 *  note to "50 → 52" without touching this sentence — so this paragraph read
 *  50 against a measured 52 for a whole release. p4·07 adds
 *  `/operate/superstress/explorer` (52 → 53) and RECOUNTS rather than
 *  increments, which is the only reason the figure above is trustworthy.
 *  V7-02 removes the four `?v=` view permutations with their views (53 →
 *  49 — see the note where they stood).
 *  Run the line below; do not add one to whatever it currently says:
 *    node -e "import('./verify-lib.mjs').then(m=>console.log(m.ROUTES.length))"
 *  MEASURE it; do not read it off this sentence. */
export const ROUTES = [
  '/',
  '/live/mempool',
  /* V7-02 — the four `?v=` permutations that stood here (orbital p2·7,
     abyss p2·8, pulse p2·9, circuit p2·10, each added by the PR that
     introduced its view) were REMOVED with their views. The page does not
     read `?v=`, so each rendered exactly what '/live/mempool' renders.
     Total 53 -> 49 — MEASURED with the line in the header. The standing
     "shot matrix cannot see six of the mempool views" item is closed by the
     same cut: there is one page, and '/live/mempool' walks it. */
  '/live/markets',
  '/live/markets/thesis',
  '/live/network',
  '/operate/node',
  /* p3·16 — the first TOP-LEVEL route added to this list since the
     restructure; every entry above it since #174 has been a `?v=` view
     permutation. Total 47 -> 48.
     A net-new ROUTE has a stronger claim on this list than a net-new view
     did: a view permutation shares its page's layout, whereas this is a
     layout no ROUTES-consuming gate (verify-ground, verify-cls,
     verify-mobile, verify-pageshell, verify-vitals, verify-shots …) has ever
     rendered. Leaving it out would mean the site's newest page were the one
     page none of them walked. */
  '/operate/superstress',
  // -11: /operate/superstress/explorer folded into /operate/superstress#explorer (removed).
  /* p4·04 — the SECOND top-level route added since the restructure, on the
     same argument p3·16 makes directly above: this page's layout (a
     four-row disclosure accordion over a seeded SVG field) is rendered by no
     other route, so leaving it out would make the site's newest page the one
     page the ROUTES-consuming gates never walk. Total 48 -> 49 — MEASURED,
     see the header: do not read that figure off this comment. */
  '/operate/mine',
  '/about/sources',
  '/operate/peers',
  /* p4·06 — the FOURTH top-level route added since the restructure, and the
     first whose CONTENT is keyed by a query. TWO entries, not five: the bare
     path is the INDEX state (its own layout — five linked cards, no protocol
     body) and `?p=fcmp` is the DETAIL state (PageHeader + the shared
     ProtocolDetail). Those are the two distinct renderings; the other four ids
     differ only in their strings, and five entries would multiply the shot
     matrix by five to screenshot the same layout again.

     LEAVING IT OUT WAS THE ALTERNATIVE AND IT HAD A MEASURED COST: verify-nav
     walks THIS list asserting exactly one `#page-title` per route, so an
     unlisted /future/protocol would have been the one route in the site whose
     single-h1 invariant nothing checks. Total 50 -> 52 — MEASURED, see the
     header: do not read that figure off this comment. */
  '/future/protocol',
  '/future/protocol?p=fcmp',
  /* p4·05 — the THIRD top-level route added since the restructure, on the same
     argument p3·16 and p4·04 make above: this page's layout (a full-bleed
     foreground glyph overlay over an IA-derived overview) is rendered by no
     other route, so leaving it out would make the site's newest page the one
     page the ROUTES-consuming gates never walk. Total 49 -> 50 — MEASURED,
     see the header: do not read that figure off this comment. */
  '/about/site',
  /* p4·M12 — /about/terms, the NINETEENTH route, on the same argument p3·16,
     p4·04 and p4·05 make above. It earns its entry for a reason those three
     did not have: verify-nav walks THIS list asserting exactly one
     `#page-title` per route, and a terms document that silently grew a second
     <h1> would be a structural defect on the one page written to be parsed by
     a machine. Total MEASURED 54 -> 55 — do not read that figure off this
     comment, count it, per this file's own header. */
  '/about/terms',
  '/future',
  /* The Tree has a layout no other page has: a stage as high as the page box, and the record as tables under it. */
  '/future/tree',
  // -11: /future/outlook folded into /future#outlook (removed).
  ...['journey', 'timeline', 'quotes', 'simulators'].map((t) => `/learn/${t}`),
  /* p4·M11 adds 'thesis'. This list is HAND-COPIED from pages/monero/tabs.ts
     and nothing derives it — the convention here is total (all seven tabs were
     present), so a new tab that is left out is simply never walked by the three
     gates that read this array: verify-nav, verify-responsive and verify-shots.
     verify-mobile does NOT read it — it imports the 18-entry build ROUTES from
     scripts/routes.mjs, so no /monero tab has ever been in its type-floor
     sweep. verify-thesis.mjs §4 covers that gap for this one. */
  ...['overview', 'origin', 'tech', 'legality', 'comparison', 'attacks', 'thesis', 'bottomline']
    .map((t) => `/monero/${t}`),
  ...['decoy', 'dandelion', 'viewtags', 'ringct', 'stealth', 'fcmp',
      'seraphis', 'jamtis', 'carrot', 'cuprate', 'stressnet', 'ospead',
      'hearth', 'metronome', 'silo', 'thermostat', 'lighthouse', 'auction',
      'skyline', 'bloodhound', 'balance'].map((p) => `/learn/sim?p=${p}`),
  '/no-such-route',           // 404
];

/** Routes that render a ProtoArtboard (.proto-stage) — the §1 occlusion set.
 *
 *  v6.1.6: the prefix moved with the routes. ROUTES above was migrated to
 *  `/learn/sim?p=<id>` and this filter was not, so SIM_ROUTES silently became
 *  []. Nothing threw, because an empty array is a perfectly good array.
 *
 *  What it broke is worth recording, because it is not the failure you would
 *  guess. verify-shots.mjs:141 builds SIM_SET from this to EXEMPT the 21
 *  simulator routes from its pixel-diff assertion — they are inherently
 *  nondeterministic (17 of 63 classic sim shots differ between two sweeps of
 *  one unchanged tree). With the set empty the exemption stopped applying, so
 *  the gate would fail on jitter its own header calls expected and unfixable,
 *  AND its `if (simShots.length)` guard went false, so the NOISE FLOOR caveat
 *  stopped printing. A false failure and a silenced honesty line at once —
 *  the caveat being exactly what stops "pixel-identical across N shots" from
 *  being read as coverage it never had.
 *
 *  Derived from R so a future rename cannot desynchronise them again.
 *
 *  The boundary check is not decoration. A bare `startsWith(R.LEARN_SIM)`
 *  also matches `/learn/simulators` — the Learn TAB, which renders a grid of
 *  cards and no ProtoArtboard at all — silently widening the occlusion set to
 *  22 and exempting a deterministic page from verify-shots' pixel diff. Same
 *  missing-boundary bug as `/futures-x` matching `/future`, and it was
 *  introduced in the very commit that fixed the empty-array one. */
export const SIM_ROUTES = ROUTES.filter(
  (r) => r === R.LEARN_SIM || r.startsWith(R.LEARN_SIM + '?') || r.startsWith(R.LEARN_SIM + '/'),
);

// v6.1.2 — classic is the DEFAULT and is listed first; phosphor is new.
// Note for anyone adding a fourth: gates that diff against a baseline tree built
// from an older commit will have no baseline for a new theme. verify-shots.mjs
// handles that explicitly (it reports unmatched shots separately rather than
// counting them as compared) — a gate that skips a missing baseline silently
// will overstate what it verified.
export const THEMES = ['classic', 'indigo', 'phosphor'];

/** Stamp the theme before any app script runs, exactly as index.html's
 *  pre-paint script does, so a gate never measures a mid-flip frame. */
export async function newThemedPage(browser, { width, height }, theme) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  await ctx.addInitScript((t) => {
    try { localStorage.setItem('xmri.theme', t); } catch { /* storage disabled */ }
    document.documentElement.setAttribute('data-theme', t);
  }, theme);
  return ctx.newPage();
}

/** Freeze the ambient field. Every L3 layer animates, so two screenshots of the
 *  same element taken milliseconds apart differ even when nothing is wrong. */
export async function freezeAmbient(page) {
  await page.addStyleTag({
    content: `*, *::before, *::after { animation: none !important; transition: none !important; }`,
  });
}

/* ── THE BOOT OF HOME ─────────────────────────────────────────────────────
 *
 * On the first visit of `/` in a session a boot covers the page for 7.5 seconds,
 * or until the reader does something (src/landing/boot/). Every Playwright gate
 * opens a FRESH CONTEXT, so every gate would get it. Left alone they would
 * measure the boot and report about the wrong page state — which is exactly the
 * v6.1.5 defect where verify-cls measured `/live/network` fully degraded and
 * reported a number for a page nobody sees.
 *
 * ── WHY THE CONSTANTS BELOW ARE EXPORTED, AND WHY THAT IS THE WHOLE POINT ──
 *
 * The bypass and the proof-that-the-bypass-is-real MUST reference the same
 * literals. If one gate proved that `[data-coldboot]` appears using its
 * own local string while the sweep asserted absence using a different one, the
 * liveness proof would prove nothing about the sweep, and a rename would make
 * every precondition assertion in the other gates vacuously true at once — all
 * green, all measuring nothing. One declaration, imported by both; the switch
 * itself is the one that the page reads.
 *
 * ── THE VACUITY HAZARD, STATED PLAINLY ────────────────────────────────────
 *
 * `assertColdBootBypassed()` asserts an ABSENCE. An absence assertion passes
 * for two completely different reasons: the bypass worked, or the selector is
 * dead. Those are indistinguishable from inside this helper. The ONLY thing
 * that separates them is verify-coldboot-live.mjs §1, which navigates WITHOUT
 * the flag and asserts that the boot IS present. That assertion is load-bearing
 * for every caller of this helper. If it is ever deleted, weakened, or allowed
 * to skip, the preconditions in the other gates silently become decoration.
 */
export { COLDBOOT_FLAG, COLDBOOT_OFF };
export const COLDBOOT_ATTR = 'data-coldboot';
export const COLDBOOT_SEL = `[${COLDBOOT_ATTR}]`;

/** Stamped on the boot's strip by landing/boot/Stage.tsx as soon as it is
 *  decided whether Home opens with the boot, whichever way it went: "boot" or
 *  "rest".
 *
 *  ── WHY THIS EXISTS: A NEGATIVE ASSERTION CANNOT AUTO-WAIT ───────────────
 *  `count() === 0` and `toHaveCount(0)` are both satisfied INSTANTLY by a page
 *  whose script has not run yet, so neither can distinguish "absent because
 *  correct" from "absent because early". Waiting on COLDBOOT_SEL itself cannot
 *  fix that: in the case that matters, the boot is legitimately absent, so the
 *  thing to wait for is the DECISION, not the boot. Every negative assertion
 *  needs a positive precondition to wait on first. */
export const COLDBOOT_DECIDED_SEL = '[data-coldboot-decided]';

/**
 * Skip the boot of Home for everything this target later loads.
 *
 * Accepts a BrowserContext OR a Page — both expose `addInitScript`, and this
 * repo's gates are split roughly evenly between `browser.newContext()` and a
 * bare `browser.newPage()`. Passing either works; passing a context covers
 * pages created from it afterwards.
 *
 * MUST be awaited BEFORE `goto()`. An init script registered after navigation
 * applies to the NEXT navigation, so a late call leaves the very first page
 * load — the one that has the boot — unprotected, and does it silently.
 */
export async function coldBootOff(target) {
  await target.addInitScript(
    ([flag, off]) => {
      try { window[flag] = off; } catch { /* sealed global — nothing to do */ }
    },
    [COLDBOOT_FLAG, COLDBOOT_OFF],
  );
}

/**
 * Apply `coldBootOff` to EVERY context and page this browser creates from now
 * on. Call once, immediately after `launch()` / `launchChromium()`.
 *
 * ── WHY A WRAPPER AND NOT 40 INDIVIDUAL EDITS ─────────────────────────────
 *
 * This is a deliberate trade and it is the less clever of the two options
 * despite looking like the more clever one. The twelve `/`-reaching gates
 * create pages at FORTY-PLUS distinct sites — verify-palette at 11,
 * verify-nav at 11, verify-discrete at 7, several of them inline
 * `(await browser.newContext(…)).newPage()` expressions inside loops.
 *
 * Patching each site by hand is a diff where MISSING ONE IS SILENT: the
 * missed page loads the boot, measures it, and reports a confident number.
 * That is precisely the class of defect this sweep exists to prevent, so
 * choosing a mechanism that can reintroduce it forty times over would be
 * self-defeating. A wrapper cannot miss a site, because it does not enumerate
 * sites.
 *
 * The cost is real and worth naming: this monkey-patches two Playwright
 * methods, so a gate that constructs pages by some other route (a raw CDP
 * target, a popup opened by the page itself) is NOT covered. That is exactly
 * why `assertColdBootBypassed()` exists and is applied at the measurement
 * points rather than being assumed from this call.
 */
export async function coldBootOffBrowser(browser) {
  if (browser.__coldBootWrapped) return browser;
  const origContext = browser.newContext.bind(browser);
  const origPage = browser.newPage.bind(browser);
  browser.newContext = async (...args) => {
    const ctx = await origContext(...args);
    await coldBootOff(ctx);
    return ctx;
  };
  browser.newPage = async (...args) => {
    const page = await origPage(...args);
    // Re-applying on a page whose context was already wrapped is harmless —
    // it assigns the same global twice — and covers browser.newPage(), which
    // does NOT route through the public newContext() above.
    await coldBootOff(page);
    return page;
  };
  browser.__coldBootWrapped = true;
  return browser;
}

/** Pages whose wait for the decision has already been paid. */
const _coldBootSettled = new WeakSet();

/** Wait until it is decided whether Home opens with the boot, then sample. At
 *  `load` the page's script may not have run, and `locator().count()` does not
 *  auto-wait: with the bypass deliberately OFF a count taken at `load` returned
 *  0 and the assertion passed. A page without the marker costs 3 s, once. */
async function settleColdBoot(page) {
  if (_coldBootSettled.has(page)) return;
  await page.waitForSelector(COLDBOOT_DECIDED_SEL, { state: 'attached', timeout: 3000 }).catch(() => {});
  _coldBootSettled.add(page);
}

/**
 * Assert the skip actually TOOK, on a page that has already navigated.
 *
 * An assertion cannot see its own precondition: a gate that measures Home
 * while the boot covers it does not fail, it reports a confident number
 * about the wrong pixels. So every gate that bypasses boot also proves the
 * bypass landed, and a helper that silently stops working reddens a counter
 * instead of quietly measuring an overlay.
 *
 * Read the DOM, never the flag we ourselves set — asserting `window.__XMR_
 * COLDBOOT__ === 'off'` would only prove this helper can write a global,
 * which is never in doubt. The boot's strip carrying `data-coldboot` is the
 * app's own statement about what it shows.
 */
export async function assertColdBootBypassed(page, R, label = '/') {
  await settleColdBoot(page);
  const n = await page.locator(COLDBOOT_SEL).count();
  return R.ok(
    n === 0,
    `${label}: the boot is switched off — no ${COLDBOOT_SEL} in the DOM`,
    n > 0
      ? `${n} ${COLDBOOT_SEL} element(s) present: the boot is covering this page and every ` +
        `measurement below describes the boot, not the route. Was coldBootOff() awaited BEFORE goto()?`
      : '',
  );
}

// Re-export STATUS_FIXTURE so all existing importers are unaffected.
// The fixture itself now lives in verify-fixtures.mjs (see the import above).
export { STATUS_FIXTURE };

/** Route `/api/status` to the fixture. Pass `{ fail: true }` to drive the
 *  endpoint-down branch, or an object to merge over the payload. */
export async function mockStatus(ctx, { fail = false, ...overrides } = {}) {
  await ctx.route('**/api/status*', (route) => {
    if (fail) {
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"upstream"}' });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...STATUS_FIXTURE, ...overrides }),
    });
  });
}

/**
 * The shared reporter — MOVED to ./verify-reporter.mjs, re-exported here.
 *
 * Re-exported rather than relocated-with-edits so all 16 gates that already do
 * `import { makeReporter } from './verify-lib.mjs'` keep working byte-for-byte.
 *
 * It lives in its own module because api/verify-status.mjs needs `fixture()`
 * and this file's first import is `playwright`. That import resolves fine in
 * CI's offline `build` job — playwright is a devDependency and `npm ci` runs
 * there — so the split is not about a missing package. It is about the `build`
 * job's stated contract ("Offline gates only — no browser, no network") and,
 * decisively, about not giving the four-counter invariant a second home: a
 * copied reporter is a second place where "12 passed · 3 fixtured · 1 skipped"
 * could drift into reading as "16 passed". See verify-reporter.mjs's header.
 */
/** Opens the map behind "All pages" (src/nav/AllPages.tsx) with a press on its button, which the page has once React has taken it over. */
export async function openMap(page) {
  await page.getByRole('button', { name: /^All pages/ }).click();
  const map = page.getByRole('dialog', { name: 'All pages' });
  await map.waitFor();
  return map;
}

/** Goes to a page as a reader does: its word is pointed at, or pressed in the phone's bar, and then its name in the row. The mark leads Home. */
export async function goByNav(page, path) {
  if (path === R.HOME) return page.click('.n-mark');
  const word = wordOf(PAGES.find((x) => x.p === path)), row = page.locator(`.n-row[aria-label="${word.label}"]`);
  const wide = page.viewportSize().width > 900, name = `a[href="${word.path}"]`;
  for (let left = 4; ; left--) {
    if (!(await row.count())) {
      await (wide ? page.hover(`.n-words ${name}`) : page.click(`.n-bar ${name}`));
      if (!wide && word.path === path) return;
    }
    // a page that has only just come has its own row, whatever was pointed at before: then once more
    try { return await row.locator(`a[href="${path}"]`).click({ timeout: left ? 3000 : 30_000 }); } catch (e) { if (!left) throw e; }
    if (wide) await page.mouse.move(700, 600);
  }
}

export { makeReporter } from './verify-reporter.mjs';

/* ── The site's notice that its feeds are silent, on the pages in folders ─────────────────────────────
 * It hangs under the header's row, over the top of the picture. So the picture goes down by as much. */

/** In the page, at its top: the words of the stage that lie under the row's words or under the notice, by more than the air of their line, and on a desk the buttons that end below the window. */
export const covered = () => {
  const s = document.querySelector('.v7 .run') ?? document.querySelector('[data-stage]'), row = [...document.querySelectorAll('.n-row > *')].map((e) => e.getBoundingClientRect()), notice = document.querySelector('.degraded-banner')?.getBoundingClientRect(), out = [], walk = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
  for (let t; (t = walk.nextNode());) {
    const e = t.parentElement, line = document.createRange();
    if (!t.data.trim() || e.closest('.sr-only, [aria-hidden="true"]') || !e.checkVisibility({ visibilityProperty: true })) continue;
    line.selectNodeContents(t);
    if ([...line.getClientRects()].some((q) => q.width > 1 && [...row, ...(notice ? [notice] : [])].some((r) => q.top + 3 < r.bottom && q.bottom - 3 > r.top && q.right > r.left && q.left < r.right))) out.push(t.data.trim().slice(0, 30));
  }
  return [...out, ...[...s.querySelectorAll('.dock > *')].filter((e) => innerWidth > 900 && e.getBoundingClientRect().bottom > innerHeight && innerHeight >= 822).map((e) => `${e.textContent.slice(0, 30)} ends at ${Math.round(e.getBoundingClientRect().bottom)}`)];
};

/** In the page: the buttons under the picture that have words of a card over or under them. */
const onButtons = () => {
  const dock = [...document.querySelectorAll('[data-stage] .dock > *')].filter((e) => e.checkVisibility() && getComputedStyle(e).pointerEvents !== 'none').map((e) => e.getBoundingClientRect());
  return [...document.querySelectorAll('[data-stage] .over *')].filter((e) => !e.closest('.dock') && e.checkVisibility() && [...e.childNodes].some((c) => c.nodeType === 3 && c.data.trim())).filter((e) => {
    const a = e.getBoundingClientRect();
    return dock.some((d) => Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top) > 2 && Math.min(a.right, d.right) - Math.max(a.left, d.left) > 2);
  }).map((e) => e.textContent.trim().slice(0, 30));
};
/** A tablet held upright, one held across, a small laptop, the desk of the other steps, and a large screen. */
const WINDOWS = [[820, 1180], [1024, 768], [1366, 768], [1440, 900], [1920, 1080]];
/**
 * What is wrong while the notice is up, on a page that stands still and that no feed answers. The notice names every address that it can.
 * It has to be one line, no word of the picture may lie under it or under the row, and no button under a card that it does not lie under without it.
 */
export async function noticeWrongs(page) {
  if (!await page.waitForSelector('.degraded-banner', { timeout: 20_000 }).then(() => true, () => false)) return ['the notice did not come'];
  const wrong = [];
  for (const [width, height] of WINDOWS) {
    await page.setViewportSize({ width, height });
    // what hangs in the picture finds its place again
    await page.evaluate(() => new Promise((r) => { setTimeout(r, 200); }));
    wrong.push(...(await page.evaluate(([covered, onButtons]) => {
      const run = (src) => new Function(`return (${src})()`)(), e = document.querySelector('.degraded-banner'), paths = e.querySelector('.degraded-banner__paths');
      if (!paths) return ['it says something else'];
      paths.textContent = '/api/xmr/mempool · /api/xmr/fees · /api/xmr/network · /api/xmr/blocks';
      const high = e.getBoundingClientRect().height, due = parseFloat(getComputedStyle(e).getPropertyValue('--degraded-h')), under = run(covered), on = run(onButtons), was = e.className;
      Object.assign(e, { className: '' }).style.display = 'none';
      const off = run(onButtons);
      Object.assign(e, { className: was }).style.display = '';
      return [...(Math.abs(high - due) <= 1 ? [] : [`the notice is ${Math.round(high)} px high and not ${due}`]), ...under.map((t) => `under it: ${t}`), ...on.filter((t) => !off.includes(t)).map((t) => `on a button: ${t}`)];
    }, [String(covered), String(onButtons)])).map((t) => `${width} by ${height}: ${t}`));
  }
  return wrong;
}
