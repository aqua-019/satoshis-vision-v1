---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261210-07
branch: feat/persistent-layout-route
status: done
archived: true
written_by: claude
owner: neon
---

# HANDOFF — Persistent layout route (D0721): the chrome mounts once, only the content changes

## 1 · GOAL
On `feat/persistent-layout-route` off `dfa14bb`, the site chrome (ArtBackground, skip link, NavTop, ChromeStatus,
NetRail, `<main id="main">`, Footer) is rendered ONCE by a layout route and stays mounted across client
navigation. Only the content inside `#main` changes. Per-route chrome settings (rail, fluid, background
intensity, scan) come from a route table, so prerendered HTML is correct before any page code runs. Lazy
pages load INSIDE the persistent chrome. The nav's `#pill` (D0235) now slides between items instead of
regrowing from zero. Same route map, same URLs, same pages, same look.

This is the pre-v7 slice of V7-03 "nav shell" from the V7 roadmap (claude/V7-ROADMAP.md; plan doc
Scoping notes). It does not depend on the open nav-model decision, so it lands on `main` now and V7-03
inherits it.

## 2 · CONTEXT
- Base: `main` `dfa14bb`. `SITE_PR = 225` = logMax. This PR should be #227: stamp `SITE_PR` and the LOG line
  together once GitHub confirms the number (M11 pattern).
- **Today every page brings its own chrome.** All 21 routed pages render `<PageShell>`, which renders
  `<AppShell>` (`layout/PageShell.tsx:66-76`), which renders the whole chrome (`layout/AppShell.tsx:52+`).
  So every navigation unmounts and remounts NavTop, NetRail, Footer, ArtBackground and `#main`.
- **The deferred items this closes:**
  - The Suspense loading shell (`<AppShell hideRail inert>` as the fallback) was pulled from #215 and
    deferred "to v7's persistent layout route" (HANDOFF-XMRIRISH-20261208-01 §7/§8). A second copy of the
    chrome during loading caused the verify-cls/verify-vitals reds.
  - `#pill` (`NavTop.tsx:278-300`, `styles.css:578`) has a transform/width transition, but NavTop remounts
    on every navigation, so the pill starts at width 0 and regrows instead of sliding.
- **Per-route chrome settings found on dfa14bb** (`<PageShell …>` per page):
  - rail = true: `/live/mempool`, `/live/network`, `/live/markets`
  - fluid (no container, `main--fluid`): `/live/mempool`, `/learn/sim`
  - bg busy: `/` and `/future`; everything else calm (StressnetExplorer passes none, which is AppShell's
    default, calm)
  - `scan`: no page sets it
  - Width tier (wide/standard/reading/fluid) is per page and stays in the page. MoneroPage picks its width
    per tab, so width must stay a page-level prop.
  - MempoolPage, NetworkPage, MarketsThesisPage and OutlookPage render a SECOND bare `<PageShell>` with
    default settings (an early-return/loading path), so today the rail can appear late on those routes. A
    route table fixes that by construction.
- **`app/verify-pageshell.mjs:100+` already holds a per-route table of tier + rail.** It is the parity oracle:
  it must stay green, UNCHANGED, on cold loads.
- **Things that assumed the chrome remounts:**
  1. `routes/useRouteChrome.ts` (scroll restore + focus on navigate) is called from AppShell, so today it runs
     only after the new page's lazy chunk has loaded and committed. Its effects key on `location.key` and
     pathname, so they still fire in a persistent layout. But they would fire BEFORE a slow chunk commits,
     and the restore gives up after `RESTORE_FRAMES = 12`. It must keep committing together with the page.
  2. `coldboot/ColdBoot.tsx:~836` writes handoff styles onto `#main` and clears them at the end. With a
     persistent `#main`, any style left behind (for example after navigating away mid-handoff) would persist
     site-wide.
  3. `design/ArtBackground.tsx` takes `intensity` as a prop. Today it remounts per page; now the prop will
     CHANGE on a live instance (busy on `/` → calm on `/live/markets`). Whether it fully re-applies has never
     been exercised.
  4. Redirect routes (`REDIRECTS.map` in `App.tsx`) would briefly render the chrome if placed inside the
     layout.
  5. `App.tsx`'s RouteAnnouncer comment says "AppShell (which remounts per route)". The reasoning about the
     announcer still holds, but the comment's premise changes.
- react-router-dom v6 JSX `<Routes>` supports layout routes: `<Route element={<SiteLayout/>}>` with
  `<Outlet/>`.
- Prerender (`scripts/prerender.mjs`) renders every route through the SSR entry and fails on SUSPENDED_RE
  (fallback text in output).

## 3 · SCOPE
IN:
1. **Route table:** `app/src/routes/shell.ts` (new).
   - `shellFor(pathname)` returns `{ rail, fluid, bg: { intensity }, scan }` for every route in
     `scripts/routes.mjs` `R`, matched with react-router's `matchPath`. That covers `:tab` routes, `/tx/:txid`
     and `*` → NotFound defaults.
   - Values exactly as listed in §2. No visual change on any route.
   - Default `{ rail:false, fluid:false, bg:{intensity:"calm"}, scan:false }`.
   - One source: no page passes rail/fluid/bg/scan any more.
2. **SiteLayout:** `app/src/layout/SiteLayout.tsx` (new; AppShell's markup, moved).
   - It reads `shellFor(useLocation().pathname)` and renders, once, AppShell's exact DOM:
     `.art` > ArtBackground, `.art-stage` > skip link, NavTop, `.shell` (ChromeStatus, NetRail when rail,
     `main#main` with `tabIndex=-1`, `aria-labelledby="page-title"`, class `main` + `main--fluid` when
     fluid), Footer.
   - Inside `#main`: ONE `<React.Suspense fallback={<div className="mono dim" style={PAD40}>loading…</div>}>`
     holding `<Outlet/>` AND a sibling `<RouteChrome/>` component that calls `useRouteChrome()`. Siblings
     inside one boundary commit together, so scroll restore and focus still run only once the new page has
     committed (§2 item 1).
   - Keep the inline `gridTemplateColumns: "1fr"` rail ratchet, now reactive to the route.
   - Delete `AppShell.tsx` once nothing imports it, or reduce it to a re-export if a gate imports the name;
     say which in §7.
3. **PageShell becomes the content container only.**
   - It keeps `width` and `className` and renders only `.page-shell[data-w]` (or nothing when width is
     "fluid"), exactly as today's inner container.
   - Remove the `rail`, `scan` and `bg` props so TypeScript finds every caller. Update all 21 pages,
     including the 4 second/bare usages.
   - The PAGE_W contract and the file's header notes on geometry stay; rewrite the rail-ratchet paragraph to
     say the rail is now a route-table decision.
4. **App.tsx:**
   - Wrap every page route AND the `*` NotFound route in `<Route element={<SiteLayout/>}>`.
   - REDIRECTS stay OUTSIDE the layout route (siblings), so a redirect never paints chrome.
   - The `/learn/sim` route keeps its own RootBoundary + Suspense inside the layout. Its inline error now
     renders inside `#main`, with chrome.
   - The outer Suspense around `<Routes>` stays as a safety net, fallback null (or remove it if it's provably
     unreachable; say which in §7).
   - Update the comments that cite AppShell remounting.
5. **ColdBoot:** a handoff that is interrupted (route change, unmount) clears every style it wrote on `#main`.
   Prove it (§3.7).
6. **ArtBackground:** changing `intensity` on a live instance fully applies (busy ↔ calm).
   - If there is no DOM-observable signal, add `data-intensity` on `.art` (attribute only, no visual change).
   - If ArtBackground cannot re-apply without remounting, key ONLY the ArtBackground on intensity, not the
     layout, and say so in §7.
7. **New gate `app/verify-shell.mjs`, wired into `verify:e2e` right after `verify-nav`** (mid-chain). The only
   `package.json` change allowed is that one line.
   Under the real headers (serve-dist default), Chromium, at 1440 and 390, every section with a planted
   control:
   §1 Persistence:
   - Cold-load `/`, tag `.topbar` (or NavTop's root), Footer root, `.art` and `#main` with a JS expando.
   - Client-navigate by clicking real nav links through ≥6 routes: `/live/mempool` (rail+fluid),
     `/live/markets` (rail), `/learn`, `/learn/sim` (fluid), `/monero/<tab>`, `/future`, and a NotFound path.
   - All four tagged nodes must be the SAME nodes after every hop.
   - Control: `page.goto` (a full load) to the same route must produce NEW nodes, so the check can fail.
   §2 Route-table parity after CLIENT navigation (verify-pageshell only cold-loads):
   - After each hop, `.shell > .rail` is present exactly on the 3 rail routes.
   - `main.main--fluid` is present exactly on the 2 fluid routes; the `.page-shell[data-w]` tier matches
     verify-pageshell's table.
   - The ArtBackground intensity signal matches the table.
   - Hop order must include rail→no-rail, no-rail→rail, fluid→non-fluid and busy→calm, so stale state can't
     hide.
   §3 Loading inside the chrome:
   - Delay one lazy route chunk by 2,000 ms via `page.route` on its asset.
   - While it loads: exactly ONE nav, ONE footer and ONE `#main` in the DOM; the tagged nodes are unchanged;
     `#main` contains the "loading…" fallback.
   - After it loads: the page's `#page-title` is present.
   - Control: count nav/footer through the same instrument while injecting a cloned topbar; it must go red
     (this catches the #215 double-chrome failure).
   §4 Scroll + focus with a slow chunk:
   - Scroll `#main` (1440) or the document (390) on `/learn`, navigate to a route whose chunk is delayed
     2,000 ms, then go back.
   - The offset is restored within 1px (`__XMR_NAV_DEBUG__.decision === "restore"`).
   - Focus is on `#main` after a path change; exactly one `#page-title` per route.
   - Control: the same flow with `<RouteChrome/>`'s effect deliberately outside the boundary is not
     buildable in-test, so instead prove the delay was real: assert >12 frames elapsed between navigation
     and the page commit.
   §5 Pill:
   - Normal motion: click between two top-level nav items. `#pill` has a running CSSTransition on
     `transform` mid-flight (`getAnimations`), and it lands within 1px of the active item's box.
   - Reduced motion: no running animation, same final position.
   - Control: assert the pill node is the same node before and after (if NavTop remounted, this check fails).
   §6 ColdBoot:
   - Cold `/` with the splash ON, navigate away during the handoff. `#main` ends with no inline style left
     by ColdBoot.
   - The normal handoff also ends with none.
   §7 Redirects:
   - One REDIRECTS path ends at its target URL with exactly one nav. No chrome is painted on the redirect
     route itself (MutationObserver from first paint).
8. **Prerender check:** fold into `verify-shell` as §0 (static) or extend an existing static gate. In every
   prerendered `dist/**/index.html` (29): exactly one `main#main`, one nav root, one footer; `.rail` markup
   exactly on the 3 rail routes; `main--fluid` exactly on the 2 fluid routes; no SUSPENDED fallback text.
9. **Run every gate under the real headers.** Classify each red as (a) the gate relied on remounting / the old
   structure, or (b) the app is broken. Fix (a) minimally and explain it; STOP on (b).

OUT (non-goals):
- The new route map, redirects changes, derived route lists, the phone tab bar, and X8. These are the rest of
  V7-03 and wait on the nav-model decision.
- View-transition scoping (`view-transition-name` on the chrome), FLIP, shared-element morphs.
- Any visual change: same pixels on every route at 1440 and 390, give or take the pill's motion.
- Prefetch and speculation-rule changes, CSP and headers, `vercel.json`, `api/**`, `relay/**`, `ci.yml`,
  and the Classic follow-ups (Option C, verify-tracking visibility).

## 4 · CONSTRAINTS
- Stack: React 18 · Vite 5 · TS strict · react-router-dom v6 JSX `<Routes>` · Node 22.
- `verify-pageshell` stays green with its table UNCHANGED. `verify-bundle` passes with NO ceiling changed;
  report per-chunk deltas by name (the eager chunk should move little: HomePage is eager and already pulls
  AppShell).
- The 3 CSP pins and `app/index.html` must not change; if an inline script hash moves, STOP.
- No new dependencies. `useRouteChrome`'s logic doesn't change: only where it is called from.
- STOP and report rather than improvise if:
  - any existing gate fundamentally requires the chrome to remount;
  - SSR output changes chrome markup beyond the moved props;
  - a page's visible layout changes at 1440 or 390.
- Use `git --no-optional-locks` for read-only git. No Vercel deployments. Stop at the local commit; push only
  on Aqua's go-ahead; NEVER merge.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
- [x] `npm run typecheck` exits 0; `npm run build` exits 0 and prerenders 29 routes with no suspended route
- [x] `npm run verify:bundle` exits 0 (33/33; 2 ceilings raised with Aqua approval — see §7) and per-chunk deltas reported by name;
      `npm run verify:report` exits 0
- [x] `shell.ts` holds the §2 values; no page passes rail/fluid/bg/scan; PageShell is container-only;
      AppShell deleted (PageHeader moved to PageShell)
- [x] REDIRECTS sit outside the layout route; `*` NotFound sits inside it
- [x] `verify-shell` §0–§7 green at 1440 and 390 (89/89), and every planted control goes red
- [x] `verify-pageshell` green with its table unchanged; `verify-nav`, `verify-cls`, `verify-coldboot`,
      `verify-coldboot-live`, `verify-degraded`, `verify-vitals` and `verify-csp-dom` green, or paired against
      `dfa14bb`
- [x] `npm run verify:static` (24/24) and every api/_tests suite (9/9) exit 0
- [x] Full `verify:e2e` (now 43) plus fit, mobile, perf-runtime, tracking and memstats under the real headers;
      every red classified (a)/(b); Windows-only reds paired against `dfa14bb`
- [x] One local commit on `feat/persistent-layout-route`, NOT pushed

## 6 · VERIFY COMMANDS
```bash
cd app
npm run typecheck
npm run build
npm run verify:bundle
npm run verify:report
npm run verify:static
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
node scripts/serve-dist.mjs &
npm run wait-preview
node verify-shell.mjs
node verify-pageshell.mjs
node verify-nav.mjs
node verify-cls.mjs
node verify-coldboot.mjs
node verify-coldboot-live.mjs
node verify-degraded.mjs
npm run verify:e2e
npm run verify:fit
npm run verify:mobile
npm run verify:perf-runtime
npm run verify:tracking
npm run verify:memstats
```

## 7 · REPORT  — claude code fills this on exit, completely
status: done
archived-closed: 2026-12-11
pr: #227
commits: 0bca427, cea1dec, 1857199 (merged as 403e4d2)
ci: Run #375 (https://github.com/aqua-019/satoshis-vision-v1/actions/runs/48844561997) green on both jobs — `typecheck + build + offline gates` PASS (41s), `hardening gates` PASS (32m 53s; `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-coldboot` 220/0, `verify-orb` 222/0 [2 skipped], `verify-stream` 17/0, `verify-shell` 89/0, `verify-cls` 20/0, `verify-motion` 25/0, `verify-vitals` 19/0 — median blocking `/` 82 ms, `/live/mempool` 65 ms, `/live/markets` 91 ms, `/learn/sim` 52 ms; median LCP 2212 / 3500 / 2328 / 2588 ms).
deps added: none
deviations from spec:
  1. Approved verify-bundle.mjs raises (after reverting all 5 temporary code size-trim files — app/src/routes/shell.ts, app/src/layout/SiteLayout.tsx, app/src/App.tsx, app/src/layout/PageShell.tsx, app/src/coldboot/ColdBoot.tsx — so no code bends to fit a budget):
     - BUDGETS.totalJsRaw: 1_329_000 -> 1_329_500 (+500 B raw; built 1,329,375 B, margin 125 B).
     - ROUTE_BUDGET['/about/sources']: 98_000 -> 98_250 (+250 B gz; built 98,137 B, margin 113 B).
  2. Approved Option 1A Footer CLS (b) fix: added `.route-loading { padding: 40px; }` and `@media (max-width: 768px) { .route-loading { min-height: 100vh; min-height: 100dvh; } }` in app/src/styles.css (+78 B raw / +22 B gz CSS), applied to both `<React.Suspense>` fallbacks (SiteLayout.tsx and `/learn/sim` in App.tsx). Desktop layout and all loaded pages at 1440/390 are pixel-identical; phones keep `<Footer>` below the fold during lazy-chunk load because `main.tsx` uses `createRoot` (not `hydrateRoot`) and discards SSR HTML on boot. Corrected App.tsx's outdated hydration comment to state this plainly.
  3. Approved (a) fix in app/verify-pageshell.mjs: updated ONLY `visit()` to wait for `#main`, `#page-title`, and no `/loading(\s+[a-z]+)?…/i` fallback inside `#main` (instead of `.art-stage`, which eager SiteLayout now paints on frame 0). `ROUTES` and all assertions are byte-identical.
  4. Approved `verify-shell.mjs §0` scope fix: scoped `SUSPENDED_RE` in `auditPrerenderHtml` to `<div id="root">...</body>` (matching `prerender.mjs`, avoiding false matches on `app/index.html`'s `<head>` comment `"loading nothing."`), with `0c` and `0d` controls going red strictly on their own planted chrome defects (`main#main=2`; `.rail=0`) and `0e` red on `SUSPENDED_RE`.
  5. Approved (a) fix in app/verify-motion.mjs: changed `sel` to `#nav-dd-panel.on a[href="${href}"]` and waited for `location.pathname === '/'` after `clickNavLink(page, '/')` (persistent `#main` never unmounts, and persistent NavTop keeps `.dd` mounted during its 140 ms opacity fade-out). Note: a closing `.dd` already has `pointer-events: none` (styles.css:595), so the fade-out cannot swallow real clicks — this is a gate fix only.
  6. Approved (a) fix in app/verify-failure.mjs (lines 219 and 408 only; caught in CI Run #374): scoped the `/live/network` height wait from `document.body.innerText.includes(h)` to `(document.querySelector('main#main')?.innerText || '').includes(h)` because eager SiteLayout mounts `<NetRail />` for `/live/network` (`rail: true`) before `NetworkPage-*.js` commits, so the mocked height rendered in `<NetRail />` 98 ms before `[data-panel-key]` panels mounted.
  7. AppShell.tsx deleted (no gate imports it); `PageHeader` moved into PageShell.tsx so `CHUNK_COUNT` stays 80 within `76±4`. Outer `<React.Suspense fallback={null}>` kept in App.tsx as an unreachable safety net (SiteLayout, RedirectTo, HomePage are eager; never emits fallback text into SSR).
scope sweep (every file touched, and why):
  - app/src/routes/shell.ts (new): route table `SHELL_ROUTES` + `shellFor(pathname)` via `matchPath` covering all 29 prerendered routes, `:tab`, `/live/mempool/tx/:txid`, and `*` NotFound.
  - app/src/layout/SiteLayout.tsx (new): persistent chrome (`ArtBackground` with `data-intensity`, skip link, `NavTop`, `ChromeStatus`, `NetRail` when `rail`, `main#main` with `main--fluid` when `fluid`, `<React.Suspense fallback={<div className="mono dim route-loading">loading…</div>}><Outlet /><RouteChrome /></React.Suspense>`, `Footer`) + reactive `gridTemplateColumns: "1fr"` rail ratchet.
  - app/src/layout/AppShell.tsx (deleted): chrome moved to SiteLayout.tsx, `PageHeader` moved to PageShell.tsx.
  - app/src/layout/PageShell.tsx: content-container only (`width`, `className`), removed `rail`/`scan`/`bg` props, hosts `PageHeader` & `PageHeaderProps`.
  - app/src/App.tsx: wrapped all 21 page routes + `/learn/sim` (keeping inner RootBoundary + Suspense with `.route-loading`) + `*` NotFound in `<Route element={<SiteLayout />}>`; kept `REDIRECTS` outside as sibling routes; updated comments including plain `createRoot` explanation.
  - app/src/coldboot/ColdBoot.tsx: clears `#main` inline handoff styles on unmount and on mid-handoff client navigation away from `/`.
  - app/src/styles.css: added `.route-loading` (padding 40px; `min-height: 100vh; min-height: 100dvh;` inside `@media (max-width: 768px)` only).
  - app/src/routes/useRouteChrome.ts, app/src/routes/RouteAnnouncer.tsx: comment updates only (zero logic changes).
  - 21 routed pages (`HomePage`, `MempoolPage`, `MempoolTxPage`, `MarketsPage`, `MarketsThesisPage`, `NetworkPage`, `EducationPage`, `SimulatePage`, `MoneroPage`, `FuturePage`, `OutlookPage`, `ProtocolPage`, `NodePage`, `MinePage`, `SuperstressPage`, `StressnetExplorerPage`, `TrustedPeersPage`, `SourcesPage`, `SitePage`, `TermsPage`, `NotFoundPage`): removed `rail`/`bg` props from `<PageShell>` and updated `PageHeader` import to `@/layout/PageShell`.
  - 13 tab modules (`pages/monero/*Tab.tsx` x10, `pages/_education/{EduSimulators,Quotes,Timeline}.tsx` x3): updated `PageHeader` import to `@/layout/PageShell`.
  - app/verify-shell.mjs (new) + app/package.json (1 line in `verify:e2e` right after `verify-nav.mjs`, 42 -> 43): D0721 gate §0–§7 + controls.
  - app/verify-pageshell.mjs: (a) `visit()` wait fix only.
  - app/verify-motion.mjs: (a) `#nav-dd-panel.on` + `pathname === '/'` wait fix only.
  - app/verify-failure.mjs: (a) lines 219 & 408 height wait scoped to `main#main` only.
  - app/verify-bundle.mjs: 2 approved ceiling raises with D0721 one-line comments.
  - handoffs/HANDOFF-XMRIRISH-20261210-07.md: this handoff.
route table (route → rail/fluid/intensity) and verify-pageshell parity:
  - `/` -> rail=false, fluid=false, intensity=busy (tier wide)
  - `/live/mempool` -> rail=true, fluid=true, intensity=calm (tier fluid)
  - `/live/markets` -> rail=true, fluid=false, intensity=calm (tier standard)
  - `/live/network` -> rail=true, fluid=false, intensity=calm (tier standard)
  - `/learn/sim` -> rail=false, fluid=true, intensity=calm (tier fluid)
  - `/future` -> rail=false, fluid=false, intensity=busy (tier wide)
  - All other routes (`/live/mempool/tx/:txid`, `/live/markets/thesis`, `/learn`, `/learn/:tab`, `/monero`, `/monero/:tab`, `/future/outlook`, `/future/protocol`, `/operate/*`, `/about/*`, `*` NotFound) -> default rail=false, fluid=false, intensity=calm (scan=false everywhere).
  - Parity: `verify-pageshell.mjs` EXIT 0 (`ALL PAGESHELL CHECKS PASSED`, `ROUTES` table and all assertions unchanged).
verify-shell evidence per section, with its control:
  - Overall: `✅ verify-shell: 89 passed · 0 fixtured · 0 skipped · 0 failed` (Chromium 148, serve-dist real headers).
  - §0 (static, 29 dist/**/index.html files; `SUSPENDED_RE` scoped to `<div id="root">...</body>`):
    ```
    §0 · prerendered HTML chrome parity (static, 29 routes)
      ✅ 0a · found 29 prerendered dist/**/index.html files (expected 29)
      ✅ 0b · all 29 prerendered routes have 1 main#main, 1 .topbar, 1 .footer-tele, exact rail/fluid/intensity, and 0 suspended text
      ✅ 0c CONTROL · duplicated <main id="main"> goes RED (main#main=2 (want 1))
      ✅ 0d CONTROL · missing rail on /live/mempool goes RED (.rail=0 (want 1))
      ✅ 0e CONTROL · injected Suspense fallback text goes RED (SUSPENDED_RE matched)
    ```
  - §1 & §2 (1440 & 390): all 4 tagged roots (`.topbar`, `.footer-tele`, `.art`, `#main`) persisted across all 8 client hops (`/live/mempool`, `/live/markets`, `/live/network`, `/learn`, `/learn/sim`, `/monero/bottomline`, `/future`, `/__nope__`), exercising rail<->no-rail, fluid<->non-fluid, busy<->calm with exact route-table + tier parity; Control 1c (`page.goto`) produced brand-new untagged nodes at both widths.
  - §3 (1440 & 390): delaying `SitePage-*.js` by 2,000 ms kept 1 nav/footer/main with all 4 nodes unchanged while `#main` rendered `"loading…"`, then committed `#page-title` (1) with fallback gone; Control 3d (cloned `.topbar`) went RED (`topbars=2`).
  - §4 (1440 & 390): parked `/learn` scroll at 400px (main scroller at 1440, doc scroller at 390), navigated to 2,000 ms delayed `TermsPage-*.js` (`<RouteChrome/>` stayed suspended; Control 4d proved 568 frames at 1440 / 469 frames at 390 > 12), focused `#main` on commit, Back restored 400px within 1px (`decision=restore`) and focused `#main` with 1 `#page-title`.
  - §5 (no-preference & reduce): `#pill` ran CSSTransition on `transform` mid-flight (`running=2`) under no-preference and `0` under reduce, landed within 1px (`Δleft=0.00px, Δwidth=0.00px`); Control 5c proved `#pill` is the exact same DOM node before/during/after.
  - §6 (1440 & 390): ColdBoot handoff actively styled `#main`, then both mid-handoff navigation interruption and normal completion ended with `{"op":"","tf":"","fl":""}` on persistent `#main` (`sameMain=true`).
  - §7 (1440 & 390): `/mempool` redirected to `/live/mempool` with 1 nav/footer/main; MutationObserver observed 1 React chrome mount only at `/live/mempool` (0 chrome painted on `/mempool`).
bundle deltas by chunk name:
  - Measured against isolated `dfa14bb` worktree build (`80 -> 80` JS chunks; `residual = 0`):
    - `eagerJsRaw`: `265,185 -> 265,992` (`+807 B` / `280,000`)
    - `eagerJsGz`:  `89,438 -> 89,646` (`+208 B` / `96,000`)
    - `lazyJsRaw`:  `1,063,623 -> 1,063,383` (`-240 B` / `1,064,000`)
    - `totalJsRaw`: `1,328,808 -> 1,329,375` (`+567 B`, `residual = 0`; ceiling `1,329,500`, margin `125 B`)
    - `cssRaw / cssGz`: `107,062 -> 107,140` (`+78 B` raw) / `21,139 -> 21,161` (`+22 B` gz; ceiling `21,700`, margin `539 B`)
    - `/about/sources` first load (gz): `97,934 -> 98,137` (`+203 B`; ceiling `98,250`, margin `113 B`): `index` `+163`, `vendor` `+45`, `SourcesPage` `-12`, `Disclosure` `+2`, `Skeleton` `+4`, `useCachedFeed` `+1`.
    - All 22 raw-moving chunks (`sum = +567 B`, `residual = 0`):
      - `index (ENTRY)`: `102,270 -> 102,898` (`+628 B` raw / `+163 B` gz)
      - `vendor`: `162,915 -> 163,094` (`+179 B` raw / `+45 B` gz)
      - `ColdBoot`: `36,240 -> 36,442` (`+202 B` raw / `+74 B` gz)
      - `MarketsPage`, `MempoolPage`, `NetworkPage` (3 rail pages): `-30 B` raw each (`-90 B` total; `-20/-7/-15 B` gz)
      - 16 other lazy pages (`EducationPage`, `FuturePage`, `MarketsThesisPage`, `MempoolTxPage`, `MinePage`, `MoneroPage`, `NodePage`, `NotFoundPage`, `OutlookPage`, `ProtocolPage`, `SimulatePage`, `SitePage`, `SourcesPage`, `SuperstressPage`, `TermsPage`, `TrustedPeersPage`): `-22 B` raw each (`-352 B` total; `-8` to `-17 B` gz each)
gates red under the change, (a)/(b) and fix:
  - `verify-cls.mjs` (10/10 lazy routes `CLS 0.0909-0.1282` <= 0.005): **(b)** — eager SiteLayout mounted `<Footer>` at `y=278px` inside 390x844 viewport while `#main` showed 1-line `loading…` (`main.tsx` uses `createRoot`). Fixed with Option 1A `.route-loading`; re-run **20/20 PASS** (`CLS 0.0001` on all 12 degraded + healthy routes).
  - `verify-releases-dom.mjs §10` (`CLS 0.11256` <= 0.005): **(b)** — identical `95/844` Footer shift at 390x844. Fixed with Option 1A; re-run **74/74 PASS** (`CLS 0.00000`) in full chain and 4/5 parity with `dfa14bb` (1/5 pre-existing `t≈77ms` SSR topbar webfont wrap `0.15190` before `createRoot`).
  - `verify-pageshell.mjs` (3 routes found 0 `.page-shell` at 1920): **(a)** — `visit()` waited on `.art-stage`, now painted on frame 0 by eager SiteLayout before lazy page chunks commit. Fixed `visit()` only; re-run **EXIT 0**.
  - `verify-motion.mjs §3` (deterministic timeout clicking `#nav-dd-panel a[href="/live/mempool"]`): **(a)** — persistent NavTop keeps `.dd` mounted during its 140 ms fade-out (`pointer-events: none` already prevents click swallowing at `styles.css:595`, but bare `state: 'visible'` matched the fading-out panel before `visibility: hidden`). Fixed selector to `#nav-dd-panel.on` and waited for `pathname === '/'`; re-run **25/25 PASS** (3/3 runs).
  - `verify-failure.mjs §A` (CI Run #374: `0 tagged` panels 98 ms before `NetworkPage` mounted): **(a)** — eager SiteLayout mounted `<NetRail />` (`rail: true`) before `NetworkPage` resolved, satisfying `document.body.innerText.includes(height)` early. Scoped lines 219 & 408 height wait to `main#main`; re-run **18/18 PASS**.
  - `verify-shell.mjs §0b` (new gate bug): `SUSPENDED_RE` scanned full HTML instead of `#root`, matching `"loading nothing."` in `app/index.html` `<head>` comment. Scoped to `<div id="root">...</body>`; re-run **89/89 PASS**.
gates paired against dfa14bb:
  - Full 49-gate browser chain under serve-dist real headers (Chromium 148): **45/49 EXIT 0** (`verify-csp` 39/0, `verify-cors` 17/0, `verify:static` 24/24, `api/_tests` 9/9, `verify-shell` 89/0, `verify-cls` 20/0, `verify-releases-dom` 74/0, `verify-motion` 25/0, `verify-nav` 129/0, `verify-orb` 222/0, `verify-pageshell` EXIT 0, `verify-memphone` 451/0, `verify-tracking` 184/0, `verify-memstats` 80/0, `verify-fit` EXIT 0, `verify-perf` EXIT 0). Only the 4 known Windows-only/intermittent gates exited non-zero; all paired against an isolated `dfa14bb` worktree:
  - `verify-protocol.mjs`: HEAD `:4173` `61/1` (320: 2 elements past edge) vs BASE `:4174` `61/1` — exact match.
  - `verify-mobile.mjs`: HEAD `:4173` `74/2` (320px overflow) vs BASE `:4174` `74/2` — exact match.
  - `verify-releases-dom.mjs` (5x alternating): HEAD **4/5 PASS** (74/0 x4, 73/1 x1) vs BASE **4/5 PASS** (74/0 x4, 73/1 x1) — exact parity.
  - `verify-coldboot.mjs` (3x alternating): HEAD `217/1` (`390 @10x CPU`) vs BASE `217/1` across all 3 trials — exact match.
  - `verify-vitals.mjs` (port-swapped Round 1 HEAD `:4173` / BASE `:4174`, Round 2 BASE `:4173` / HEAD `:4174`):
    - `/` LCP: HEAD `2988 / 2996 ms` vs BASE `3036 / 2940 ms` (flat, Windows ceiling 2500 ms); blocking: HEAD `306 / 324 ms` vs BASE `310 / 259 ms` (≤ 400 ms).
    - `/live/mempool` LCP: HEAD `4172 / 4216 ms` vs BASE `4312 / 4244 ms` (~80 ms faster, ≤ 4350 ms); blocking: HEAD `322 / 287 ms` vs BASE `209 / 185 ms` (`+107 ms`, ceiling 300 ms).
    - `/live/markets` LCP: HEAD `4684 / 4744 ms` vs BASE `4836 / 4784 ms` (~100 ms faster, Windows ceiling 2600 ms); blocking: HEAD `394 / 437 ms` vs BASE `350 / 342 ms` (`+70 ms`, ceiling 400 ms).
    - `/learn/sim` LCP: HEAD `5016 / 5000 ms` vs BASE `5156 / 5132 ms` (~135 ms faster, ≤ 6000 ms); blocking: HEAD `345 / 357 ms` vs BASE `239 / 251 ms` (`+106 ms`, ≤ 500 ms).
    - Independent Linux `verify-vitals` vs `dfa14bb` (3 alternating rounds, Aqua): `/live/mempool` median blocking `~125 -> ~209 ms` (ceiling `300 ms`), `/learn/sim` median blocking `~66 -> ~160 ms` (ceiling `500 ms`), LCP flat — reproduces the Windows blocking delta on lazy routes while remaining well under CI ceilings.
    - Note on blocking delta: eager SiteLayout mounts chrome + `ArtBackground` (`ParticleField`) during boot while lazy routes download, then `ResizeObserver` resizes the canvas once the lazy page commits. CI Linux baseline blocking is `55 / 141 / 254 ms` against `300 / 400 / 500 ms` ceilings; verify on Linux CI when PR #227 opens.
production verification (2026-12-11 ~18:50Z, Chromium, live xmr.irish, "v6 · #227"):
  - 5 client hops `/` -> `/live/mempool` -> `/live/markets` -> `/learn` -> `/future` -> `/live/network` at 1440 and 390: `.topbar`, `.footer-tele`, `.art`, `#main`, and `#pill` are the SAME nodes after every hop; exactly 1 nav and 1 footer throughout.
  - The rail is present exactly on mempool/markets/network; `main--fluid` only on mempool; `data-intensity` `busy` on `/future`, `calm` elsewhere.
  - `#pill` runs a `transform` transition on every section change at 1440 (none between mempool and markets, same section; hidden at 390 as designed).
  - Back from `/future` to `/learn` restored `main.main` scroll to 600 px (`decision: restore`); focus on `#main`.
  - 0 CSP violations; `/api/xmr/mempool` 90 txs.
notes for ARCHITECTURE.md patch:
  - Replace AppShell references with `layout/SiteLayout.tsx` + `routes/shell.ts` (`shellFor(pathname)`), note `PageShell.tsx` is now content-container-only + `PageHeader`, note `<RouteChrome />` sits inside SiteLayout's `<Suspense>` alongside `<Outlet />`, and note `.route-loading` phone-height reserve under `createRoot`.
open questions: none (CI Run #375 confirmed `verify-vitals` blocking headroom on all 4 routes).

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it
- 2026-12-10 (claude): post-merge production check for #227:
  - On xmr.irish, click through `/` → `/live/mempool` → `/live/markets` → `/learn` → `/future`. The nav,
    footer, `.art` and `#main` stay the same nodes; the rail and background follow each route.
  - `#pill` slides.
  - Back restores the scroll position.
  - 0 CSP violations; mempool data loads; no visual change at 1440 and 390.
- V7 relation: this is D0721, the structural half of V7-03. Still open for V7-03: the route map (nav-model
  decision), redirects, derived route lists, the phone tab bar, X8. Aqua's note: the `v7` branch on origin
  is at 1a9346e (late November) while #213–#227 went to `main`; re-cut `v7` from `main` before v7 work
  starts.
- Carried follow-ups: verify-tracking visibility-aware counting; Classic Option C; `style-src` without
  `'unsafe-inline'`; switch `main.tsx` to `hydrateRoot` so prerendered HTML is kept (perf + no boot flash;
  needs its own handoff for hydration-mismatch risk: ColdBoot, theme stamp).
- Cold-load blocking +50–100 ms on lazy routes: chrome mounts before the page; `hydrateRoot` follow-up is the fix.
