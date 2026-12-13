---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261212-10
branch: feat/nav-shell-c
status: done
archived: true
archived-closed: 2026-12-12
written_by: cowork
owner: neon
---

# HANDOFF — V7-03 part 1: the five-tab nav shell (model C), no URL changes

Base: `main` after #232 (the -09 write-back). Fetch, record the exact SHA in §7, cut `feat/nav-shell-c`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261212-10.md`.

This is the first half of V7-03. **No route is added, removed or redirected here:** the 29 prerendered targets and every URL stay exactly as they are. The second half (-11) handles three things:

- folding `/future/outlook` into `/future` and the stressnet explorer into `/operate/superstress`
- the three redirects, including `/live/markets/thesis` → `/monero/thesis`
- X8: real 404s, `security.txt`, and www→apex

## 1 · GOAL

The site's navigation moves from today's six sections to the five tabs Aqua decided on 2026-12-11 (model C):

| Tab | Behaviour | Destinations (all existing URLs) |
|---|---|---|
| **Mempool** | direct link, no menu | `/live/mempool` |
| **Live** | menu | `/live/network`, `/live/markets` |
| **Learn** | menu | the Monero chapters (`/monero`, `/monero/:tab` incl. `/monero/thesis`), `/learn` and its tabs, `/learn/sim` (the 21 simulators), `/future/protocol` |
| **Updates** | menu | `/future` (labelled **Updates**; the URL stays), plus `/future/outlook` until -11 folds it |
| **Operate** | menu | `/operate/node`, `/operate/mine`, `/operate/superstress`, its explorer (until -11), `/operate/peers` |

- **About** (`/about/sources`, `/about/site`, `/about/terms`) leaves the top nav and the phone bar. It's reachable from the persistent footer and ⌘K.
- **Home** stays at `/` and stays on the brand mark.
- **The phone bottom bar** shows the same five tabs, so every page is within two taps.

## 2 · CONTEXT

- **The IA source** is `app/src/nav/ia.ts`. It holds six sections (Live · Monero · Learn · Future · Operate · About), built from `R` and the imported registries (`MONERO_TABS`, `EDU_TABS`, the protocol metas, `MEMPOOL_VIEW_META`). Every consumer reads it:
  - NavTop's dropdowns
  - `BottomTabBar` and `SectionSheet` (phone)
  - the ⌘K palette
  - breadcrumbs
  - prefetch
  - the `.nav-noscript` list
- **`verify-ia.mjs`** pins this file's shape. Keep its rules:
  - no `@/` aliases, and paths come from `R`
  - "real inventory only"
  - the both-directions registry agreement (§7b)
  - longest-prefix section matching
- **Live section, mempool views:** it currently lists v6's mempool views as leaves (`?v=<id>`). Under model C, Mempool is a direct link: the views stay reachable through the on-page switcher, and ⌘K keeps them as entries. Don't remove the views themselves; V7's MoneroMempool replaces them later, in its own handoff.
- **The persistent layout** (#227, D0721) mounts the chrome once, and `routes/shell.ts` is the per-route chrome table (rail / fluid / intensity).
- **Phone bottom-bar decision** (Aqua, 2026-12-12): on a page that has its own bottom bar, the site bar hides and the page's bar takes its place, and that page bar must include an easy, always-visible way back to the home page. The only page that will need this is V7's MoneroMempool on phones, with its Now · Block · Fees · Pool · Network bar. It isn't built yet, so in -10 every route keeps the site bar. -10 only adds the switch and its contract (§3.4).
- **-08/-09 invariants:** hydrateRoot is live, so the first render must equal the prerender (`verify-hydrate` 28/28). Quantise transcendental math in SSR markup. Run gates under Node 22 too. The three Windows-only ESM gates are covered by CI.
- **Bundle headroom is tiny:** `totalJsRaw` 1,332,481 / 1,332,500 (19 B), `lazyJsRaw` 1,064,940 / 1,065,000 (60 B).

## 3 · SCOPE

**IN**

1. **`ia.ts`:** restructure to the five sections in §1, in that order, with the labels exactly **Mempool · Live · Learn · Updates · Operate**.
   - Mempool is a section with a direct path and no columns, or the nearest shape `verify-ia` can express. Choose the smallest honest representation and explain it in §7.
   - About stays declared, so the footer and ⌘K can read it, but is marked as not a top-level tab (e.g. `nav: "footer"`). Don't delete its data.
   - `sectionForPath` must map every one of the 29 prerendered routes, plus `/live/mempool/tx/:txid`, to the right tab. About pages map to no tab, so no tab is highlighted.
2. **Consumers:**
   - **NavTop** renders five items. Mempool is a plain link.
   - **`BottomTabBar`** renders five tabs. Mempool navigates directly; the others open `SectionSheet` as today.
   - **Footer** gets an About group (Sources · Site · Terms) if it doesn't already link all three.
   - **⌘K** keeps every destination, About and the mempool views included.
   - **`.nav-noscript`**, the JS-off fallback list, must still give an anchor to every prerendered route.
3. **Active state:** the current tab is highlighted from `sectionForPath` on desktop and phone, with `aria-current="page"` on the active item.
4. **Phone-bar switch:** add `phoneBar: "site" | "page"` to `RouteShell` in `routes/shell.ts`, defaulting to `"site"`. `SiteLayout` hides the site bottom bar only for `"page"` routes.
   - **No route uses `"page"` in -10.**
   - Add the contract as a comment on the field: a `"page"` route must render its own bottom bar with a visible Home control.
   - `verify-shell` asserts every current route is `"site"`. That way the first route switched to `"page"` (MoneroMempool) must update the gate on purpose.
5. **Gates:**
   - **Allowed:** assertions that encode the six-section IA change to the five-tab model. That covers section count, names and order, About's place in the top nav or phone bar, and the Live mempool leaves. This is likely in `verify-ia`, `verify-nav`, `verify-mobile`, `verify-memphone`, `verify-shell` and `verify-nojs`.
   - **List every changed assertion in §7** with before/after.
   - Every other assertion stays. If a gate fails for any reason other than the IA shape, classify it (a) or (b) as usual.

**OUT (non-goals)**

- Any URL, route, redirect, `vercel.json` or prerender change. Those are -11.
- Folding `/future/outlook` or the explorer. Those are -11.
- X8. That's -11.
- The MoneroMempool page and its phone bar.
- New visual design for the nav beyond relabelling and reducing items. It should look like today's nav with five items.
- CSP and headers.
- New dependencies.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Ask before any Vercel deployment.
- **Bundle:** pre-approved raises, only for ceilings that actually fail: the final measured value rounded up to the next 250 B, each with a one-line `-10 (nav shell C)` comment, at most +1,000 B raw in total. Beyond that, STOP. Never trim code to dodge a ceiling.
- **No layout shift:** five items fit where six did, and the phone bar height stays the same. `verify-cls` 20/20 and `verify-fit` green.
- **Hydration:** the nav renders the same on the server and on the first client render. `verify-hydrate` 28/28, and the four ColdBoot gates are untouched.
- **Accessibility:** one `nav` landmark per bar with an accessible name, `aria-current` on the active item, and the sheet's focus handling as today. `verify-roles` and `verify-contrast` green.

## 5 · DONE-CRITERIA

- [x] `typecheck` · `build`: still 29 prerendered routes and a sitemap of 19, both unchanged. `verify:static` 24/24 · `verify:bundle` 33/33, with raises only per §4.
- [x] **Desktop at 1440:** NavTop shows exactly Mempool · Live · Learn · Updates · Operate, in order. Mempool goes straight to `/live/mempool`. Each other menu lists exactly the §1 destinations. About isn't in the top nav, and the footer links all three About pages.
- [x] **Phone at 390:** the bottom bar shows the same five tabs and every prerendered route is within two taps.
- [x] **Active state:** the active tab is correct for all 29 routes plus the tx route, on desktop and phone, with `aria-current`. About pages highlight no tab.
- [x] **Coverage:** ⌘K still finds every route, About pages and mempool views included. The `.nav-noscript` list anchors every prerendered route.
- [x] **Phone-bar switch:** `phoneBar` exists, defaults to `"site"`, and every route is `"site"`, asserted in `verify-shell`. The contract comment is present.
- [x] **Regression gates:** `verify-ia`, `verify-nav`, `verify-mobile`, `verify-memphone`, `verify-shell` and `verify-nojs` are green, with the IA-shape assertion changes listed in §7. `verify-hydrate` 28/28, `verify-cls` 20/20, `verify-fit`, `verify-roles` and `verify-contrast` green.
- [x] **Full gates:** `verify:e2e` 1–17 and 19–44 chained under Node 22, plus `fit`, `mobile`, `perf-runtime`, `tracking`, `memstats` and the 9 `api/_tests`.
- [x] §7/§8 filled and ONE local commit. `SITE_PR` and LOG are stamped once the PR exists (M11).

## 6 · VERIFY COMMANDS

```
cd app
npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
node scripts/serve-dist.mjs &
node verify-ia.mjs && node verify-nav.mjs && node verify-shell.mjs && node verify-nojs.mjs
node verify-mobile.mjs && node verify-memphone.mjs && node verify-fit.mjs && node verify-cls.mjs
node verify-hydrate.mjs && node verify-roles.mjs && node verify-contrast.mjs
npm run verify:e2e        # split around the Windows-only gates
npm run verify:fit && npm run verify:mobile && npm run verify:perf-runtime && npm run verify:tracking && npm run verify:memstats
```

## 7 · REPORT

- **status:** `done`
- **archived-closed:** `2026-12-12`
- **pr:** https://github.com/aqua-019/satoshis-vision-v1/pull/233 (`#233`, `SITE_PR = 233` + `handoffs/LOG.md` stamped together per M11)
- **commits:** `d8a3de3`, `340cc24` (merged into `main` as `47376ac` / `47376ace91f2092644eb3f2d490a0a848ae72f00` on `2026-12-13T00:06:53Z`)
- **base SHA:** `e7fa7701489a7edbbfb3b67c14789203236b470d` (`main`, after `#232` `-09` write-back merge)
- **node version(s):** Node `v22.24.0` (CI-matching build + full gate sweep) + Playwright Chromium `148` (`chromium-1223`); host default Node `v24.13.0`
- **deps added:** none
- **deviations from spec:** none (all 29 prerendered routes, 19 sitemap URLs, `vercel.json`, `scripts/routes.mjs`, `scripts/prerender.mjs`, `app/index.html`, and the 4 ColdBoot gates are untouched).
- **scope sweep:**
  - `app/src/nav/ia.ts`: restructured `IA` to 5 top-level Model C tabs (`NAV_IA`: `Mempool · Live · Learn · Updates · Operate`) + `about` kept in `IA` with `nav: "footer"` (4 items unchanged for `verify-terms` §5); exported `MEMPOOL_VIEW_COL`, `sectionLandingPath`, and longest segment-boundary prefix `sectionForPath(pathname, includeFooter = false)` (maps all 29 prerendered routes + `/live/mempool/tx/:txid`, returning `undefined` for `/` and `/about/*` by default).
  - `app/src/routes/shell.ts` + `app/src/layout/SiteLayout.tsx`: added `PhoneBarKind = "site" | "page"` and `phoneBar` (default `"site"`, with contract comment that `"page"` routes must render their own bottom bar with a visible Home control); moved `<BottomTabBar />` into `SiteLayout.tsx` gated on `phoneBar !== "page"` (zero routes use `"page"` in `-10`).
  - `app/src/layout/NavTop.tsx` + `app/src/styles.css`: renders 5 `NAV_IA` items (`Mempool` as direct `<Link className="navitem">`, `Live · Learn · Updates · Operate` as menu `<button className="navitem">`, `Learn` 6 columns laid out in a 3×2 `.dd-grid`, `ArrowLeft`/`ArrowRight` + morphing `#pill` across all 5 `.navitem` refs, `noscriptLabel` supporting direct sections); added `text-decoration: none; line-height: normal;` to `.navitem`.
  - `app/src/layout/BottomTabBar.tsx`: renders 5 `NAV_IA` tabs with stroke-only SVG icons (`mempool`, `live`, `learn`, `updates`, `operate`); `Mempool` navigates directly (1 tap, no sheet), other 4 open `SectionSheet`.
  - `app/src/layout/Footer.tsx`: verified already links all three About pages (`ABOUT` `/about/site`, `SOURCES` `/about/sources`, `TERMS` `/about/terms`); untouched.
  - `app/src/nav/CommandPalette.tsx`: uses `sectionLandingPath(section)` and emits `MEMPOOL_VIEW_COL.items` under `Mempool` so ⌘K retains all 79 destinations (all routes, About, and all 10 mempool views).
  - `app/src/pages/SitePage.tsx`: renders direct-link `Mempool` entry in `[data-ia-overview]` when `section.cols.length === 0`.
  - `app/src/design/primitives.tsx`: `Crumbs` passes `includeFooter = true` to `sectionForPath(pathOnly, true)` so `/about/*` pages preserve `xmr.irish / About / <page>` breadcrumbs while top nav / phone bar highlight no tab.
  - `app/src/pages/home/sections.ts`: updated the 3 derived count expressions (`MEMPOOL_VIEWS` from `MEMPOOL_VIEW_COL`, `MONERO_CHAPTERS` from `Chapters` col, `FUTURE_PROTOCOLS_N` from `/future/protocol?p=`) so Main Home cards stay `10 mempool views`, `8 chapters`, `21 simulators`, `5 protocols`.
  - Gates updated (IA-shape + §3.4 `phoneBar` + wait-condition fix only): `verify-ia.mjs`, `verify-nav.mjs`, `verify-mobile.mjs`, `verify-shell.mjs`, `verify-palette.mjs`, `verify-motion.mjs`, `verify-protocol.mjs`, `verify-bundle.mjs`.

### IA shape chosen for the Mempool direct link (and why)
- `mempool` sits first in `IA` with `nav: "direct"`, `path: R.LIVE_MEMPOOL`, and `cols: []` (zero menu columns).
- **Why:** `cols.length === 0` is the smallest honest structural signal of a direct-link tab — `NavTop` renders a plain `<Link className="navitem">` (no count badge, no `aria-haspopup`, no dropdown panel) and `BottomTabBar` sees `itemCount(section) === 0` (direct 1-tap `<Link>`, no `SectionSheet`, no `data-no-vt`) without inventing a dummy single-item column.
- `MEMPOOL_VIEW_COL` (derived from `MEMPOOL_VIEW_META`) is exported alongside `IA` so `CommandPalette` (⌘K) keeps all 10 `?v=<id>` views, Main Home keeps its derived view count, and `verify-ia.mjs` §7b verifies `MEMPOOL_VIEW_COL` ↔ `views/mempool-meta.ts` bidirectionally while asserting zero `?v=` columns remain in top-nav/sheet dropdowns.
- `about` stays in `IA` tagged `nav: "footer"` (`NAV_IA = IA.filter(s => s.nav !== "footer")`), keeping its 4 items intact for ⌘K, `SitePage`, `.nav-noscript`, breadcrumbs, and `verify-terms.mjs` §5.

### Changed gate assertions (before → after) & two-polarity verification

| Gate | Before | After | Polarity evidence |
| --- | --- | --- | --- |
| `verify-ia.mjs` §7 | Walked `section.cols` leaves only; no Model C tab-order or 30-route `sectionForPath` checks | Includes `section.path` for direct (`cols: []`) sections; asserts 5-tab `NAV_IA` order (`Mempool · Live · Learn · Updates · Operate`), `mempool` direct shape, `about` `nav="footer"`, and exact `sectionForPath` mapping across all 29 prerendered routes + tx route (`/` & `/about/*` → `null`) | Fail-side Probe A (`includeFooter = true` default): **47/1 FAIL** (`/about/*: got=about want=null`). Clean: **48/0 PASS**. |
| `verify-ia.mjs` §7b | Expected `1` IA dropdown column carrying `?v=` links | Asserts `0` IA dropdown columns carry `?v=` links AND `MEMPOOL_VIEW_COL` ↔ `views/mempool-meta.ts` bidirectional + count + binding checks | Fail-side Probe B (re-attaching `MEMPOOL_VIEW_COL` to `live.cols`): **47/1 FAIL** (`expected 0 dropdown columns with ?v= links, found 1`). Clean: **48/0 PASS**. |
| `verify-nav.mjs` §7, §8, §9, §10 | Expected `6` `button.navitem` triggers, `6` `a.tabbar-item` tabs, `#pill` tested on `button.navitem[aria-current="page"]` across 4 routes incl. `/about/sources` | Asserts `5` `.navitem` in exact order (`1` direct `a.navitem` Mempool + `4` menu `button.navitem`), About absent from top nav + all 3 About links in `.footer-tele`, Mempool hover opens `0` panels and click lands on `/live/mempool`, `5` phone tabs in order, `#pill` ±2px across all 5 active tabs, and 30-route active-tab sweep (all 29 prerendered + tx) at 1440 & 390 (About/Home highlight none) | Clean: **147/0 PASS** (initial run with unstripped query URLs in test array fired RED on mismatch before fixing `ALL_30` to `PRIMARY_ROUTES`). |
| `verify-mobile.mjs` §3, §8, §10 | Expected `6` `.tabbar` targets at 390/320, `IA.length === 6` all opening sheets (`nth(0)` = Live) | Expected `5` `.tabbar` targets at 390/320; `10a/10c` `NAV_IA` = `5` tabs; `10d` tests direct 1-tap `Mempool` (`0` dialogs), 2-tap sheets for 4 menu tabs, 1-tap `.footer-tele` anchors for all 3 About routes + `.brand` `/` covering all 29 prerendered routes; `10f–10i` open `Learn` (`nth(2)`, 41 rows) | Built-in `10e` ghost-route control PASS at 390 & 320; **82/2** on Windows (only the exact 2 pre-existing Windows-only 320 px `⌘ DESIGN` / `29ch` pill `right=326 > 320` checks identical to `-08`/`-09`; 0 overflow at 390 px). |
| `verify-shell.mjs` helper, §5, §8 | `SECTION_FOR_HREF` mapped 6 sections; `#nav-dd-panel a[href=...]` (no `.on`); `5a` Live, `5d` `button.navitem[aria-current]`; no `phoneBar` check | Updated `SECTION_FOR_HREF` / `clickNavLink` for Model C (`Mempool` direct click, `/about/*` via `.footer-tele` `focus({ preventScroll: true }) + Enter`, `#nav-dd-panel.on` wait-condition fix preventing 140 ms fade-out race between consecutive `Learn` hops); `5a` Mempool, `5d` `.navitem[aria-current]`; added `§8` asserting `DEFAULT_SHELL.phoneBar === "site"`, all 29 prerendered + tx + NotFound routes `"site"`, contract comment in `shell.ts`, and `SiteLayout` gating | Built-in `8c CONTROL` (`/live/mempool=page` into `auditPhoneBars`): trips RED as required. Clean: **94/0 PASS**. |
| `verify-palette.mjs` §0 | Local `sectionRootPath` + `IA` walk only | Mirrors `CommandPalette.tsx` (`sectionLandingPath` + `MEMPOOL_VIEW_COL` under `Mempool`) so §0 offline count matches §12 shipped `data-cmdk-*` (`6` sections, `65` leaves, `1` home, `7` actions = `79`) | Clean: **50/0 PASS** (all 67 distinct navigable paths resolve with 404 detector live). |
| `verify-motion.mjs` helper | `clickNavLink` only scanned `button.navitem` dropdowns | Added direct `nav.nav-main a.navitem[href=...]` click path for `/live/mempool` (assertions unchanged) | Clean: **25/0 PASS**. |
| `verify-protocol.mjs` §4 *(CI Linux)* | Asserted `button.navitem` length `>= 5` | Asserts `1` direct `a.navitem` + `4` dropdown `button.navitem` (`5` top-level items total), then opens all 4 dropdowns | Verified syntactically; full runtime covered by CI Linux (Windows ESM `ERR_UNSUPPORTED_ESM_URL_SCHEME`). |

### Bundle before/after and raises (`verify-bundle.mjs`, Node `v22.24.0`, 80 chunks unchanged)

| Budget / Ceiling | Base (`e7fa770`) | `-10` Final | Delta | Ceiling change (`-10 (nav shell C)`) | Margin |
| --- | --- | --- | --- | --- | --- |
| `totalJsRaw` | `1,332,481 B` | **`1,332,962 B`** | **`+481 B`** *(≤ `+1,000 B` cap)* | `1,332,500 → 1,333,000` | `38 B` |
| `eagerJsRaw` | `267,541 B` | **`268,040 B`** | `+499 B` *(entry `index-C499CdFW.js` `104,946 B` + `vendor` `163,094 B`)* | unchanged (`280,000`) | `11,960 B` |
| `lazyJsRaw` | `1,064,940 B` | **`1,064,922 B`** | **`-18 B`** *(`CommandPalette` `5,864 B`, `SitePage` `17,861 B`)* | unchanged (`1,065,000`) | `78 B` |
| `eagerJsGz` / `cssGz` | `90,152` / `21,365 B` | **`90,402`** / **`21,374 B`** | `+250` / `+9 B` | unchanged (`96,000` / `21,700`) | `5,598` / `326 B` |
| `/live/markets/thesis` gz | ≤ `97,000 B` | **`97,119 B`** | via eager entry | `97,000 → 97,250` | `131 B` |
| `/learn` gz | ≤ `108,250 B` | **`108,337 B`** | via eager entry | `108,250 → 108,500` | `163 B` |
| `/learn/sim` gz | ≤ `94,000 B` | **`94,129 B`** | via eager entry | `94,000 → 94,250` | `121 B` |
| `/monero` gz | ≤ `115,500 B` | **`115,641 B`** | via eager entry | `115,500 → 115,750` | `109 B` |
| `/future/outlook` gz | ≤ `93,250 B` | **`93,307 B`** | via eager entry | `93,250 → 93,500` | `193 B` |
| `/future/protocol` gz | ≤ `109,500 B` | **`109,666 B`** | via eager entry | `109,500 → 109,750` | `84 B` |
| `/about/sources` gz | ≤ `98,750 B` | **`98,898 B`** | via eager entry | `98,750 → 99,000` | `102 B` |

### Full gate summary (Node `v22.24.0` + Playwright Chromium `148`, `serve-dist.mjs` `:4173`)
- **Build & static:** `npm run typecheck` PASS · `npm run build` PASS (`29` prerendered routes, `19` sitemap URLs) · `npm run verify:static` **24/24 PASS** (`verify-ia` 48/0) · `npm run verify:bundle` **33/33 PASS**.
- **`verify:e2e` `#1–#17`:** **17/17 PASS** (`verify-coldboot-live` 22/0 on clean rebuild, `verify-palette` 50/0, `verify-charts`, `verify-memviews`, `verify-memdetail`, `verify-glide`, `verify-memphone`, `verify-markets-dom`, `verify-nodes-dom`, `verify-degraded`, `verify-nojs`, `verify-origins`, `verify-csp-dom`, `verify-tor`, `verify-future`, `verify-peers`, `verify-superstress` 90/0).
- **`verify:e2e` `#19–#20, #22, #24–#43`:** **23/23 PASS** (`verify-mine`, `verify-site`, `verify-thesis`, `verify-releases-dom`, `verify-legality`, `verify-contrast` 32/0, `verify-roles` 72/0, `verify-ground`, `verify-motion` 25/0, `verify-nav` 147/0, `verify-shell` 94/0, `verify-hydrate` 28/28, `verify-discrete`, `verify-govern`, `verify-reduce` 31/0, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls` 20/20, `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-coldboot` 220/0, `verify-orb` 222/0 [2 skips], `verify-stream` 17/0).
- **Pre-existing Windows-only / CI-Linux gates:** `#18 verify-explorer`, `#21 verify-terms`, `#23 verify-protocol` (`ERR_UNSUPPORTED_ESM_URL_SCHEME`, covered by CI Linux); `#44 verify-vitals` (Windows local runner CPU contention, probe `198 ms`, `/live/markets` `34.7%` spread declined; `/live/mempool` `3160 ms ≤ 4350 ms`, `/learn/sim` `3244 ms ≤ 6000 ms`, worst scripted interaction `160 ms ≤ 400 ms` — covered by CI Linux).
- **Standalone suites:** `verify:fit` PASS · `verify:perf-runtime` PASS · `verify:tracking` **207/0 PASS** · `verify:memstats` **80/0 PASS** · `verify:mobile` **82/2** (only the 2 pre-existing Windows-only 320 px `⌘ DESIGN` `right=326 > 320` checks identical to `-08`/`-09`; 0 overflow at 390 px, all 5-tab and 29-route ≤2-tap checks PASS).
- **`api/_tests`:** **9/9 PASS**.
- **CI (`v5 CI` run `49040362935` on `340cc24`):** https://github.com/aqua-019/satoshis-vision-v1/actions/runs/49040362935 — **PASS** on both jobs (`typecheck + build + offline gates` 55s; `hardening gates` 35m21s, including Linux `verify-explorer`, `verify-terms`, `verify-protocol`, `verify-mobile` 84/0, `verify-vitals`, and `verify-stream`).

### Notes for `ARCHITECTURE.md` patch
- **Five-tab Model C navigation (`app/src/nav/ia.ts`):** `NAV_IA` exposes `Mempool · Live · Learn · Updates · Operate` (with `Mempool` as `nav: "direct"`, `cols: []` and `About` as `nav: "footer"`). `MEMPOOL_VIEW_COL` keeps the 10 `?v=` mempool views derived for ⌘K and `verify-ia` §7b. `sectionForPath(pathname, includeFooter = false)` performs longest segment-boundary prefix matching across section paths and leaf paths (`/` and `/about/*` highlight no tab; `Crumbs` passes `includeFooter = true`).
- **Phone-bar switch (`app/src/routes/shell.ts` + `app/src/layout/SiteLayout.tsx`):** `RouteShell.phoneBar` (`"site" | "page"`, default `"site"`) controls `<BottomTabBar />` mounting in `SiteLayout`; any future `"page"` route (V7 MoneroMempool) must render its own bottom bar with an always-visible Home control and intentionally update `verify-shell.mjs` §8.

### Open questions
- none

## 8 · LOOP FEEDBACK

1. **Bundle headroom after -10:** `totalJsRaw` sits at `1,332,962 / 1,333,000` (`38 B` headroom; `lazyJsRaw` `78 B`, `/operate/node` `43 B` gz after `#233` stamp) — the next code change needs a planned raise.
2. **Windows-only `verify-mobile` 320 px checks:** 2 local Windows font-metric checks (`⌘ DESIGN` / `29ch` pill `right=326 > 320`) fail on Windows and pass `84/0` on Linux CI (alongside the 3 Windows-only ESM `pathToFileURL` gates).
3. **Next (-11, V7-03 part 2):** fold `/future/outlook` into `/future` and `/operate/superstress/explorer` into `/operate/superstress`, add the 3 redirects (incl. `/live/markets/thesis` → `/monero/thesis`), and ship X8 (real 404s, `security.txt`, `www→apex`).
