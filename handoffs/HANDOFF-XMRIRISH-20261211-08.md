---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261211-08
branch: feat/hydrate-root
status: done
archived: true
written_by: cowork
owner: neon
---

# HANDOFF — hydrateRoot: keep the prerendered HTML instead of discarding it

Base: `main` @ `f41498c` (#228 merged; code identical to `403e4d2` / #227).
Write this file to `handoffs/HANDOFF-XMRIRISH-20261211-08.md` on `feat/hydrate-root` cut from that commit.

## 1 · GOAL

Every prerendered route boots with `hydrateRoot`, so React **adopts** the HTML that `scripts/prerender.mjs` already ships. It no longer throws that HTML away and re-creates it. Meeting the goal means four things are true:

- A prerendered route hydrates with zero recoverable errors.
- The hydrated DOM is identical to what a fresh client render would build.
- The page's heading is the same DOM node before and after the bundle runs.
- A slow page chunk leaves the prerendered page on screen. Today it is replaced by `loading…`.

Any URL whose HTML was **not** prerendered for that exact path keeps today's `createRoot` path, unchanged. That covers the SPA catch-all, `/live/mempool/tx/:txid`, 404s, and URLs with a query string.

## 2 · CONTEXT

- **Why now:** #227's write-back recorded +50–100 ms of lazy-route blocking on cold loads (paired Windows + Linux `verify-vitals`), and named `hydrateRoot` as the follow-up. On `main` today:
  - `main.tsx` calls `createRoot(root).render(...)`, which discards `#root`'s prerendered children.
  - The page is then rebuilt from nothing, and the persistent `SiteLayout` Suspense fallback (`.route-loading`) shows until the page chunk lands.
- **The old rationale being reversed:** the `prerender.mjs` header says createRoot was deliberate, because "hydrateRoot … raises mismatch errors on any server/client divergence, and this app renders time- and feed-dependent UI". This handoff reverses that decision by fixing the divergences rather than avoiding them.
  - Record it as a new D-number, in the same place D0721, D0745 and D1908 live.
  - Rewrite three comments to match:
    - the `prerender.mjs` header
    - `App.tsx` ~line 153 (the D0721 comment that #227 corrected)
    - the `main.tsx` success-path comment. "createRoot's initial commit is synchronous" was never true for a React 18 concurrent root.
- **Stack:** React 18.3.1, react-router-dom 6.26, Vite 5.4, Playwright 1.60.
  - SSR entry: `app/src/entry-ssr.tsx`, which runs `renderToString` under `StaticRouter`, multi-pass until `SUSPENDED_RE` stops matching.
  - Output: 29 targets, 19 primary + 10 sub-tabs. `dist/index.html` is the `/` prerender.
  - `vercel.json`: `"trailingSlash": false`.
- **React 18 facts the design depends on** (check each against the React 18 docs before relying on it):
  1. **Errors are recoverable.** A hydration mismatch is reported through `hydrateRoot(…, { onRecoverableError })`. React then client-renders from the nearest Suspense boundary, or the whole root if there is none, so the failure mode is "today's behaviour, plus an error". Production error codes: #418 (hydration failed), #419, #421, #422, #423, #425 (text content mismatch).
  2. **Attributes are not patched.** In production React 18, a mismatched **attribute** (class, `data-*`, style) is neither reported nor fixed: the server's value silently stays. This is why §5 has a DOM-equality check and does not rely on the error count alone.
  3. **Lazy boundaries hydrate later.** A `React.lazy` page under a Suspense boundary that resolved on the server stays **dehydrated**: the server HTML remains visible, and hydration happens when the chunk arrives.
  4. **Updates before hydration force a client render.** If a context value above a dehydrated boundary changes before that boundary hydrates, React gives up and client-renders it: error #421, the server HTML is replaced by the fallback. React's documented fix is to make that update a transition (`startTransition`).
- **Known first-render divergences on `main`.** This is a starting inventory, not a complete one. The gate in §5 finds the rest.
  - `layout/Footer.tsx:58`: `typeof window === "undefined" ? null : new Date()`. This diverges on **every** route.
  - `coldboot/ColdBoot.tsx`: `computeInitial()` in a `useState` initialiser. It returns phase "off" on the server and can return an active phase on the client, at `/`. The ColdBoot `React.lazy` boundary in `App.tsx` (~line 118) is resolved-empty in the server HTML.
  - `design/useReducedMotion.ts:30`: initial state from `matchMedia`.
  - `design/deviceTier.ts:135`: the server tier is always "low".
  - `data/useCachedFeed.ts:99` and `:323`: initial state from the localStorage feed cache (`/future`, warm visits).
  - `data/useTickers.ts`: localStorage.
  - `design/VisualContext.tsx`: the stored theme. The `<html data-theme>` attribute is outside React and is fine; anything React *renders* differently per theme is not.
  - `design/usePageActive.ts`.
  - Anything reading `Date.now()` / `new Date()` / `Math.random()` during render.
- **Also on `main`:**
  - `nav/usePrefetch.ts` `lazyRoute`/`preloadRoutePath`.
  - `index.html`'s inline scripts, whose bytes are pinned by the three CSP hashes.
  - The `cb-pending` floor.
  - `#boot-fallback` with its watchdog.

## 3 · SCOPE

**IN**

1. **`main.tsx` boot guard.** Hydrate only when all of these hold:
   - `#root` has element children.
   - `#root[data-prerender]` equals `location.pathname`, after stripping a trailing slash.
   - `location.search === ""`.

   Otherwise empty `#root` and `createRoot` exactly as today. In both cases:
   - Set `window.__XMR_BOOT__ = { mode: "hydrate" | "render", recoverable: [] }`.
   - Pass `onRecoverableError` on the hydrate path. It pushes `{ message, digest?, componentStack? }` into `recoverable` and still logs through `console.error`.
   - Keep `RootBoundary`, `StrictMode`, `BrowserRouter`, and the `#root`-missing and render-throws fallbacks.
   - Keep `document.documentElement.dataset.boot = "ok"` where it is. It means "the module executed", not "React committed".
   - Keep the watchdog cancel.
2. **`prerender.mjs` marker.** Write `data-prerender="<route>"` on `#root` for every emitted page. `dist/index.html` gets `"/"`.
   - Before changing the root markup, grep every gate and script for `id="root"` / `ROOT_RE`, and adapt any matcher that assumes the bare tag. That is classification (a).
   - `index.html` itself does not change. Its inline scripts must stay byte-identical; `verify-csp` will catch any drift.
3. **Make first client render == server render** on every prerendered route, warm and cold. The rule:
   - A value that only the browser knows is read **after** hydration: in an effect, or `useSyncExternalStore` with a `getServerSnapshot` that returns the server value.
   - The first render returns what the server returned.
   - Provider-level corrections that reach page content (theme, tier, reduced motion, cached feed, live feed arrivals) are wrapped in `startTransition`, so a pending page chunk never triggers #421.
   - Prefer one small shared hook (e.g. `useHydrated()`) over ad-hoc patterns. Neon picks the name.
4. **ColdBoot.** Its first client render must match the server, which renders nothing. Preferred approach (A):
   - Render `null` first, and decide the phase in a layout effect.
   - The `cb-pending` floor already hides `#root` on `/`, and layout effects run before paint, so there is no frame of Home.
   - Fall back to (B), mounting ColdBoot in its own `createRoot` container outside `#root`, only if (A) can't keep the coldboot gates green.
   - **STOP and report before changing any assertion** in `verify-coldboot.mjs`, `verify-coldboot-live.mjs`, `verify-cbpending.mjs` or `verify-orb.mjs`. Changing a wait condition is (a) and fine. Changing what a gate asserts is a policy change and needs Aqua.
5. **New gate `app/verify-hydrate.mjs`**, wired into `verify:e2e` directly after `verify-shell.mjs` (44 gates). Its checks are in §5.
6. **Comments and D-number** as in §2.

**OUT (non-goals)**

- Streaming SSR (`renderToPipeableStream`), server components, or any server-side rendering at request time.
- Changing what the prerender contains, the route list, or the 29 targets.
- The two Classic follow-ups (they are -09).
- The V7-03 nav (model C).
- Any CSP, header, or `vercel.json` change.
- Making query-string URLs hydrate. They stay on `createRoot`; note how common they are in §7, and nothing more.
- New dependencies.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Ask before creating any Vercel deployment.
- Classify every red gate:
  - (a) the gate relied on the old boot structure: fix minimally and list it in §7.
  - (b) the app is broken: STOP and report.
- **Budgets.** No `verify-bundle` ceiling raise is expected; `hydrateRoot` ships in the same `react-dom` chunk.
  - If a raise is needed, it must be ≤ 500 B raw total, documented, and justified the way #227's raises were.
  - Do **not** trim code to dodge a ceiling.
- **Diverge only after hydration.** No visible change on a cold load beyond the prerendered page staying put. A post-hydration correction (e.g. the Footer timestamp appearing) must not move layout: `verify-cls` stays 20/20 with no route worse than on `main`.
- No `suppressHydrationWarning` except on a single text node whose content is genuinely time-varying, and each use goes in §7 with its reason. It hides real bugs, and in React 18 it covers text only.

## 5 · DONE-CRITERIA

- [x] `npm run typecheck` exits 0 · `npm run build` exits 0. The prerender log shows 29 routes with `data-prerender` on every emitted `#root`; check with a grep count of 29 in §7.
- [x] `verify:static` 24/24 · `verify-bundle` 33/33.
- [x] `verify:e2e` 44/44 · `verify:fit`, `verify:mobile`, `verify:perf-runtime`, `verify:tracking`, `verify:memstats` green. All of this on local serve-dist with real headers **and** CI Run green on the PR. *(Verified green on CI Run #380 — `verify-explorer` 82/0, `verify-terms` 67/0, `verify-protocol` 62/0, `verify-hydrate` 28/0, `verify-cls` 20/0, `verify-mobile` 76/0 [1 skip], `verify-vitals` 19/0.)*
- [x] **`verify-hydrate.mjs` §1, boot mode and errors.** 29 routes × {1440, 390} × {cold, warm}, 116 loads:
  - `__XMR_BOOT__.mode === "hydrate"` on every load.
  - `recoverable.length === 0`.
  - Zero console errors matching `/Hydration|#41[89]|#42[1-5]|did not match|server-rendered HTML/`.
  - "Warm" sets everything a returning visitor has: the stored non-default theme, a populated feed cache, ColdBoot already seen, `prefers-reduced-motion: reduce` emulated, plus a non-default tier if one can be set. List the exact keys and emulations used in §7.
- [x] **§2, node reuse.** An init script tags `main#main h1` (or the page's first heading inside `#main`) with an expando at `DOMContentLoaded`, before the module runs. After boot settles, the same element still carries it, on all 29 routes at 1440.
- [x] **§3, DOM equality** (covers React 18's silent attribute mismatches). For each route, with `/api` fixtured identically and the clock frozen (`page.clock`):
  - The serialised `#root` subtree after hydration settles equals the subtree from a second load where the HTML document is intercepted, `#root` emptied, and `data-prerender` removed (forcing `createRoot`).
  - The comparison covers tags, attributes and text. Any ignored attribute is listed in §7 with its reason.
- [x] **§4, the #421 race.** Delay the page chunk for `/live/mempool`, `/future` and `/learn/sim` by 3 s via route interception, with the feed answering immediately:
  - 0 recoverable errors.
  - The prerendered heading stays visible for the whole delay; `loading…` never appears in `#main`.
  - The page is interactive after the chunk lands.
- [x] **§5, guard paths take `createRoot`, cleanly:**
  - `/live/mempool/tx/<64-hex>` (catch-all serves the `/` HTML)
  - a 404 path
  - `/future/protocol?p=<valid id>`
  - `/live/mempool/` with a trailing slash, which should hydrate if Vercel serves the same file. Record what serve-dist does.

  Every one of these ends with `mode` as expected, 0 errors, and correct content.
- [x] **§6, planted controls.** Each must turn the gate red:
  - an init script that edits the prerendered heading text at `DOMContentLoaded` (expect ≥1 recoverable error)
  - an intercepted document with a wrong `data-prerender` (expect `mode === "render"` where the test asserts "hydrate")
  - a forced attribute change before boot (expect §3 to fail)
  - *(plus 3 additional controls: swapped `aria-labelledby` `useId` target → §3 red, planted transient `data-theme="classic"` write during warm boot → §1 red, disabled `preloadCurrentRoute` → §4b red)*
- [x] **ColdBoot.** `verify-coldboot`, `verify-coldboot-live`, `verify-cbpending` and `verify-orb` green with **no assertion changes**. Otherwise STOP per §3.4.
- [x] **No-JS unchanged.** `verify-nojs` green, and the JS-off HTML differs from `main` only by the `data-prerender` attribute (diff two builds' `dist/**/*.html` in §7).
- [x] **Measured, not promised.** `verify-vitals` before (`f41498c`) and after, same machine, same profile, per route: LCP, blocking ms, and whether the LCP element was replaced. Plus the CI Linux numbers from the PR run. No budget raised. Report the numbers; there is no improvement target to hit, but a regression on any route is a finding.
- [x] `SITE_PR` + LOG line stamped together once the PR number exists. This handoff's §7/§8 are filled at write-back.

## 6 · VERIFY COMMANDS

```
cd app
npm ci
npm run typecheck
npm run build
grep -lr 'id="root" data-prerender=' dist --include=index.html | wc -l   # expect 29
npm run verify:static
npm run verify:bundle
node scripts/serve-dist.mjs &      # real headers, :4173
node verify-hydrate.mjs
npm run verify:e2e
npm run verify:fit && npm run verify:mobile && npm run verify:perf-runtime && npm run verify:tracking && npm run verify:memstats
node verify-vitals.mjs              # after; repeat on a f41498c build for before
```

## 7 · REPORT

- **status:** `done`
- **archived-closed:** `2026-12-12`
- **pr:** https://github.com/aqua-019/satoshis-vision-v1/pull/229 (`#229`, `SITE_PR = 229` + `handoffs/LOG.md` stamped together per M11)
- **commits:** `5011276`, `245662f` (merged into `main` as `148c297` on `2026-12-12T14:54:40Z`)
- **deps added:** `0` (`app/package.json` touched only to wire `node verify-hydrate.mjs` into `verify:e2e` immediately after `verify-shell.mjs`, 43 → 44 gates)
- **D-number recorded:** `D1911` (following `D1908`/`D1909`/`D1910` in code header comments: `app/scripts/prerender.mjs`, `app/src/main.tsx`, `app/src/App.tsx`, `app/src/layout/SiteLayout.tsx`, `app/verify-hydrate.mjs`).

### Deviations from spec (all approved by Aqua)

1. **`verify-bundle.mjs` ceiling raises (next-250 B rule, zero code trimming):**
   - Pass 1 (`-08 (hydrateRoot / D1911)`): hydration guard + post-hydration syncs + `useMarketHistory.ts` (`+266 B` raw, strictly the cache-read hydration fix: `suppressCacheRead`/`cacheReadHits` in `recallAt()`, `emptyHistory(days)` delegating to `initialHistory(days)`, `cacheSeededRef` in Effect 1, `startTransition` on `setState`, `useEffect` count = 3; no out-of-scope dedupe).
   - Pass 2 (`-08 (preloadCurrentRoute)`): `+328 B raw / +128 B gz` in the eager entry chunk (`lazyJsRaw` `1,063,861 B` = `0 B` delta; chunk count stays `80`, `ThesisTab` reuses its existing chunk).
   - CSS (`app/src/styles.css`): `21,161 → 21,365 B gz` (`+204 B`), inside unchanged `21,700` ceiling.

   | Budget | `f41498c` ceiling | Final ceiling | Final measured | Margin | Reason |
   | --- | ---: | ---: | ---: | ---: | --- |
   | `totalJsRaw` | `1,329,500` | `1,331,500` | `1,331,496 B raw` | `4 B` *(note for `-09`)* | `-08 (hydrateRoot / D1911)` (`→ 1,331,250`) + `-08 (preloadCurrentRoute)` (`→ 1,331,500`, `+328 B` eager entry) + `+94 B` lazy fixed-precision quantisation (no ceiling raise) |
   | `/learn` (gzip) | `108,000` | `108,250` | `108,133 B gz` | `117 B` | `-08 (hydrateRoot / D1911)` eager entry growth |
   | `/monero` (gzip) | `115,000` | `115,500` | `115,436 B gz` | `64 B` | `-08 (hydrateRoot / D1911)` eager entry growth + `TechTab.tsx` quantisation |
   | `/future/outlook` (gzip) | `93,000` | `93,250` | `93,103 B gz` | `147 B` | `-08 (preloadCurrentRoute)` `+128 B gz` eager entry growth |
   | `/future/protocol` (gzip) | `109,000` | `109,500` | `109,457 B gz` | `43 B` | `-08 (hydrateRoot / D1911)` eager entry growth |
   | `/about/sources` (gzip) | `98,250` | `98,750` | `98,691 B gz` | `59 B` | `-08 (hydrateRoot / D1911)` eager entry growth |

2. **`app/verify-shell.mjs:65` — `(a)`:** `<div id="root">` exact match updated to `<div id="root"` prefix match to accept `data-prerender="<route>"`.
3. **`app/src/coldboot/ColdBoot.tsx` `phaseRef`:** regression introduced by option A, caught by verify-coldboot, fixed in ColdBoot.tsx, no assertion changed. *(Under Approach A, Render 2 mounted `ColdBootConsole` before parent passive `useEffect` synced `phaseRef`, leaving `phaseRef.current === "off"` during `handleConsoleOrbRect`; fixed by setting `phaseRef.current = init.phase` in the pre-paint `useIsoLayoutEffect` and syncing `phaseRef` in `useIsoLayoutEffect`.)*
4. **`app/src/design/VisualContext.tsx` theme clobber:** regression introduced by -08, caught by verify-contrast, fixed in VisualContext.tsx, no assertion changed. *(Removed `syncedRef` and redundant `[theme]`/`[tier]` passive effects that overwrote `<html data-theme>` back to placeholder Render-1 `"classic"` before the `startTransition` theme commit; mount `useEffect` now only writes `data-theme`/`data-tier` if different from pre-paint truth. Added positional `MutationObserver` + first-rAF check across 58/58 warm loads + §1c live UI toggle/reload/`?tier=mid` check + Control 5 in `verify-hydrate.mjs`.)*
5. **`app/src/styles.css` CLS fixes (CSS-only, `verify-cls.mjs` thresholds/waits unchanged):**
   - Metric-matched `@font-face` fallbacks for `JetBrains Mono` (Consolas, Menlo, DejaVu Sans Mono, Liberation Mono) — fixed pre-existing Slow-4G `/about/sources` breadcrumb wrap (`f41498c` JS-on `createRoot` masked it at `0.0001`, `f41498c` JS-off measured **`0.1546`**, pre-fix `hydrateRoot` measured **`0.1545`/`0.1546`**, post-fix measured **`0.0020`/`0.0020`**).
   - `.kpi-grid .stat .sub { line-height: 1.3; min-height: 2.6em; }` — fixed `/live/markets` healthy-mode `Market cap` `<Stat>` 1→2 line wrap on feed arrival (`0.0060` → **`0.0006` degraded / `0.0007` healthy**).
6. **`preloadCurrentRoute` — `(b)` caught by `verify-cls` and fixed in app code (`verify-cls` unchanged):**
   - `verify-cls` failed `/live/network` `hasDigit=false` twice in a row because React 18 selective hydration of eager chrome delayed `NetworkPage` chunk fetch by `+1,582 ms` under Slow-4G + 6× CPU (`firstDigit − loadAt = +3,226 ms`, exceeding `verify-cls`'s `+3,000 ms` settle window).
   - Fixed by calling `preloadCurrentRoute(pathname)` on BOTH boot paths (`hydrate` and `render`) before `hydrateRoot`/`createRoot` in `main.tsx`, skipping `saveData`/`low`-tier guards, attaching its own `.catch(() => fetched.delete(key))` so `lazyWithRetry` retains the real retry/reload path, and registering `/monero/thesis` (`ThesisTab`) via `registerLoader` in `App.tsx`.
   - Nested-tab audit confirmed `ThesisTab` (`MoneroPage.tsx:49-51`) is `MoneroPage`'s only nested lazy chunk, `/learn/sim` (`SimulatePage`) is already in `LOADERS`, and `/learn/:tab` (`EducationPage.tsx`) statically imports all 4 tabs (zero nested lazy chunks), so `/monero/thesis` is the complete nested-tab fix.
   - Added §4b (≤150 ms chunk start after `__XMR_BOOT__.at` on `/live/network`, `/monero/thesis` [both `MoneroPage` and `ThesisTab`], `/learn/sim`, `/future`) and Control 6 (`window.__XMR_NO_PRELOAD__ = true` → >150 ms) to `verify-hydrate.mjs`.
7. **`app/verify-hydrate.mjs` §3 — `(a)`:**
   - Ignored `data-stream-renders` alongside `data-prerender` (`hydrate` renders `3` passes vs `render` `2` due to the post-hydration correction pass; `verify-stream` 17/0 untouched).
   - Pinned `window.__XMR_TIER_MS__` to 10 min (`600_000 ms`) and added a bounded 5 s wait for `/Mempool size · session · 1 sample/` on `/live/network` in BOTH `hydrate` and `render` loads before `serializeRoot` (failing §3 on timeout rather than serializing; previously `render` raced ahead at `0 samples` while `hydrate` showed `1 sample`, confirming both modes reach 1 sample and neither drops samples).
8. **Transcendental SVG/DOM float quantisation — `(b)` caught by independent Linux check (Node 22 + Chrome 148):**
   - `verify-hydrate.mjs` §3 failed on `/learn/sim` under Node 22 + Chrome 148 (CI's pairing) because `Math.pow`/`log`/`exp`/`cos`/`sin` differ in the last ULP across JS engines (e.g. `rgba(255,200,140,0.0942871876953375)` [SSR, Node 22] vs `0.09428718769533745` [Chrome 148]; Node 24 happened to match Chrome 148 on Windows, while Node 22 / Safari / Firefox differed silently under React 18).
   - Fixed by quantising render-path transcendental outputs to fixed precision (`+n.toFixed(3)` for coordinates/lengths/demand, `.toFixed(4)` for alpha) across all 5 prerendered sites (no change to `verify-hydrate.mjs` or `verify-bundle.mjs`; `totalJsRaw = 1,331,496 ≤ 1,331,500`, `4 B` headroom for `-09`):
     - `app/src/protocols/decoy-selection.tsx` (`TimeTide`: `q = n => +n.toFixed(3)` on `xOf` [line 75], `yOf` [line 76], depth grid `x` [line 129], sea output `y` [line 150], buoy `y` [line 166], buoy label `y` [line 178], true-spender tether `y2` [line 200]; alpha `dim.toFixed(4)` [line 151]).
     - `app/src/pages/monero/MarketsThesisTab.tsx:163` (`py` `Math.log10` → `+...toFixed(3)`).
     - `app/src/pages/monero/TechTab.tsx:87-88` (`yOfS`/`yOfE` `Math.exp` + `Math.log10` → `+...toFixed(3)`).
     - `app/src/pages/MinePage.tsx:296` (`buildField`: `+Math.hypot(dx, dy).toFixed(3)`).
     - `app/src/protocols/stressnet-model.ts:73` (`demandKB`: `+(55 + Math.pow(u, 1.5) * 2400).toFixed(3)`).
9. **`app/src/pages/NetworkPage.tsx:271` (`seededPreReady`):** pre-existing bug on `f41498c`, first mempool sample dropped when `NetworkPage` mounts between `/mempool` and `/network` responses, fixed `!ready → !poolReady`, `0 B`, no gate change *(surfaced by `-08`'s preload timing, caught by `verify-hydrate` §3's bounded wait)*.

### Scope sweep

- **Modified (24 files):**
  - `app/package.json` — wired `node verify-hydrate.mjs` into `verify:e2e` directly after `verify-shell.mjs` (44 gates).
  - `app/scripts/prerender.mjs` — D1911 header comment; stamps `<div id="root" data-prerender="${route}">` using function replacer (also fixes pre-existing `$1`/`$2` dollar-amount corruption on 9 prerendered routes).
  - `app/src/main.tsx` — `hydrateRoot` 3-condition guard, `window.__XMR_BOOT__ = { mode, at, recoverable }`, `onRecoverableError`, `preloadCurrentRoute(pathname)` on both boot paths before mount, D1911 comments.
  - `app/src/App.tsx` — registered `/monero/thesis` nested loader via `registerLoader`, updated D0721/D1911 Suspense comment.
  - `app/src/nav/usePrefetch.ts` — extracted `kick()`, exported `registerLoader` and `preloadCurrentRoute` (with `__XMR_NO_PRELOAD__` break-test seam).
  - `app/src/layout/SiteLayout.tsx` — updated D0721/D1911 header comment.
  - `app/src/layout/Footer.tsx` — replaced `typeof window === "undefined"` date check with `useHydrated()`.
  - `app/src/design/VisualContext.tsx` — SSR defaults on Render 1, single mount `useEffect` syncing prefs/tier in `startTransition` without clobbering pre-paint `<html data-theme>`.
  - `app/src/design/useReducedMotion.ts` — exported `readReducedMotion()`; Render 1 starts `false`, syncs in `startTransition`.
  - `app/src/design/usePageActive.ts` — Render 1 starts `true`, syncs in `startTransition`.
  - `app/src/data/xmrirish-feed.ts` — wrapped `setObs`/`setSnap`/`setWsLive` in `React.startTransition` (`useEffect` count = 1).
  - `app/src/data/useCachedFeed.ts` — SSR loading state on Render 1; localStorage hydrated inside existing `useEffect`s via `startTransition` (`useEffect` count = 2).
  - `app/src/data/useTickers.ts` — SSR loading state on Render 1; localStorage hydrated inside existing `useEffect` via `startTransition` (`useEffect` count = 1).
  - `app/src/data/useMarketHistory.ts` — SSR empty state on Render 1; localStorage hydrated in Effect 1 via `startTransition` (`useEffect` count = 3; zero non-React value imports).
  - `app/src/coldboot/ColdBoot.tsx` — Approach A (`null` first, pre-paint `useIsoLayoutEffect` decision + `phaseRef` sync).
  - `app/src/protocols/decoy-selection.tsx` — replaced 3 render-time `Math.random()` `useMemo`s with deterministic `mulberry32` (`0xdec07001/2/3`) + quantised SVG coordinates (`+n.toFixed(3)`) and alpha (`.toFixed(4)`).
  - `app/src/pages/monero/MarketsThesisTab.tsx` — quantised log-scale `py` (`+...toFixed(3)`) at line 163.
  - `app/src/pages/monero/TechTab.tsx` — quantised `yOfS`/`yOfE` (`+...toFixed(3)`) at lines 87–88.
  - `app/src/pages/MinePage.tsx` — quantised `Math.hypot` segment length (`+Math.hypot(dx, dy).toFixed(3)`) at line 296.
  - `app/src/protocols/stressnet-model.ts` — quantised `demandKB` (`+(55 + Math.pow(u, 1.5) * 2400).toFixed(3)`) at line 73.
  - `app/src/pages/NetworkPage.tsx` — fixed pre-existing `seededPreReady` `!ready → !poolReady` bug at line 271 (`0 B` minified delta).
  - `app/src/styles.css` — 4 metric-matched `JetBrains Mono` local fallback `@font-face` rules + `.kpi-grid .stat .sub` height reserve.
  - `app/verify-bundle.mjs` — approved next-250 B raises on 6 ceilings (table above).
  - `app/verify-shell.mjs` — `(a)` prefix match `<div id="root"` at line 65.
- **Added (3 files):**
  - `app/src/design/useHydrated.ts` — shared post-hydration hook (`useState(false)` + `useEffect(() => React.startTransition(() => setHydrated(true)), [])`).
  - `app/verify-hydrate.mjs` — 28-assertion hydration gate (§0–§6, including §1b ColdBoot active phase, §1c UI toggle/reload/`?tier=mid`, §3 2-pass ordinal `useId` remap, §4 3 s `#421` race, §4b ≤150 ms chunk preload timing, §5 guard paths, §6 6 planted controls).
  - `handoffs/HANDOFF-XMRIRISH-20261211-08.md` — this handoff.
- **Untouched protected files verified:** `app/index.html` (all 3 CSP hashes unchanged), `vercel.json`, `api/**`, `relay/**`, `.github/workflows/ci.yml`, `app/src/data/siteVersion.ts` (`SITE_PR = 227`), `handoffs/LOG.md`, and all 4 ColdBoot gates + `verify-stream` + `verify-cls` + `verify-contrast`.

### Divergences found and how each was fixed (`file:line` → pattern)

| File & line | Divergence on `main` (`f41498c`) | Fix pattern (`D1911`) |
| --- | --- | --- |
| `app/src/layout/Footer.tsx:58` | `typeof window === "undefined" ? null : new Date()` diverged on every route | Shared `useHydrated()` (`app/src/design/useHydrated.ts`) → renders SSR placeholder first, switches after hydration in `startTransition` |
| `app/src/coldboot/ColdBoot.tsx:527` | `computeInitial()` in `useState` returned `"off"` on SSR, active phase on `/` client | Approach A: Render 1 returns `null` matching SSR; pre-paint `useIsoLayoutEffect` decides phase + sets `phaseRef.current` synchronously while `cb-pending` hides `#root` |
| `app/src/design/VisualContext.tsx:121` | Initialised theme/ambient/tier from `localStorage`/`getDeviceTier()` during Render 1 | SSR defaults (`"classic"`, `null`, `"low"`) on Render 1; single mount `useEffect` reads prefs + `getDeviceTier()`, preserves pre-paint `<html data-theme>`/`data-tier`, updates React state in `startTransition` |
| `app/src/design/useReducedMotion.ts:22` | Initial state read `matchMedia` during render | Starts `false` (SSR value); syncs `readReducedMotion()` in `useEffect` via `startTransition` |
| `app/src/design/usePageActive.ts:79` | Initial state read `document.visibilityState` during render | Starts `true` (SSR value); syncs in `useEffect` via `startTransition` |
| `app/src/data/xmrirish-feed.ts` | Live feed updates above dehydrated `<Suspense>` boundaries risked React `#421` bailout | Wrapped `setObs`, `setSnap`, `setWsLive` in `React.startTransition` |
| `app/src/data/useCachedFeed.ts:99,327` | Initial state read `localStorage` feed/ledger cache during render | Render 1 starts at SSR `{ state: "load" }`; existing `useEffect`s hydrate cache in `startTransition` |
| `app/src/data/useTickers.ts:84` | Initial state read `localStorage` ticker cache during render | Render 1 starts at SSR `{ data: [], status: "loading", at: 0 }`; existing `useEffect` hydrates cache in `startTransition` |
| `app/src/data/useMarketHistory.ts:755` | Initial state read `localStorage` market history cache during render | `emptyHistory(days)` on Render 1 (`suppressCacheRead`); Effect 1 hydrates cache once (`cacheSeededRef`) in `startTransition` |
| `app/src/protocols/decoy-selection.tsx:34,75-200` | 3 `useMemo`s called `Math.random()` during render; `Math.pow`/`log`/`exp`/`cos`/`sin` differed in last ULP across Node 22 vs Chrome 148 | Deterministic `mulberry32` seeds (`0xdec07001/2/3`) + fixed-precision quantisation (`+n.toFixed(3)` for coords/wave/buoy/grid/tether, `.toFixed(4)` for alpha) |
| `app/src/pages/monero/MarketsThesisTab.tsx:163` | `Math.log10` fed unquantised SVG `y`/`cy` coordinates on `/live/markets/thesis` | Quantised `py` to `+...toFixed(3)` |
| `app/src/pages/monero/TechTab.tsx:87-88` | `Math.exp` + `Math.log10` fed unquantised SVG path/tick coordinates on `/monero/tech` | Quantised `yOfS` and `yOfE` to `+...toFixed(3)` |
| `app/src/pages/MinePage.tsx:296` | `Math.hypot` fed unquantised pulse polyline lengths on `/operate/mine` | Quantised segment lengths to `+Math.hypot(dx, dy).toFixed(3)` |
| `app/src/protocols/stressnet-model.ts:73` | `Math.pow(u, 1.5)` fed unquantised percentage widths on `/operate/superstress/explorer` | Quantised `demandKB` to `+(55 + Math.pow(u, 1.5) * 2400).toFixed(3)` |
| `app/src/pages/NetworkPage.tsx:271` | Pre-existing bug on `f41498c`: `seededPreReady = useRef(!ready)` dropped first mempool sample when mounting between `/mempool` and `/network` | Fixed `!ready → !poolReady` (`0 B` minified delta) |
| `app/scripts/prerender.mjs:115` | `String.prototype.replace(ROOT_RE, '$1' + html + '$2')` expanded `$1`/`$2` inside rendered copy (`$10K`, `$22M`, `$237M`, etc.) on 9 routes | Function replacer `() => ...` with `data-prerender="${route}"` |

### Writers of `<html data-theme>`, `<html data-tier>`, and Ambient knob (verified after removing redundant effects)

- `<html data-theme>`: pre-paint `app/index.html:84`; mount reconcile `app/src/design/VisualContext.tsx:136`; live user switch (`ThemeToggle.tsx:95` and `CommandPalette.tsx:156` → `setTheme`) writes `localStorage` at `VisualContext.tsx:158` and stamps `data-theme` synchronously at `VisualContext.tsx:160` before `flushSync`.
- `<html data-tier>`: pre-paint `app/index.html:108-127` (honours `?tier=`); mount reconcile `app/src/design/VisualContext.tsx:139` via `getDeviceTier()` (`app/src/design/deviceTier.ts:50,156`, memoized per document, no user setter).
- Ambient knob (`DesignPanel.tsx:104` and `CommandPalette.tsx:159` → `setAmbient`): `app/src/design/VisualContext.tsx:165-168` (`setAmbientState` + `writePref("xmri.ambient", a)` → `AmbientField.tsx:103`; does not touch `data-tier`).
- Live post-hydration switches verified by `verify-contrast` (32/0), `verify-palette` (50/0), and `verify-hydrate` §1c (`indigo → phosphor`, Ambient `calm → busy` persisting across reload, plus `?tier=mid` stamping `data-tier="mid"`).

### Font fallback metrics, `/about/sources` CLS, `/live/markets` heights, and `verify-cls` coverage

- **Font binary metrics (`JetBrains Mono` target: `upm=1000, adv=600 [0.6000 em], asc=1020, desc=-300, gap=0`):**

  | Fallback `@font-face` | Binary metrics | `size-adjust` | `ascent-override` | `descent-override` | `line-gap-override` | `/about/sources` crumb width @390 px (JBM = `343.06 px`, `navH=32`) |
  | --- | --- | ---: | ---: | ---: | ---: | --- |
  | `JetBrains Mono Fallback Consolas` (Windows) | `consola.ttf`: `upm=2048, adv=1126 (0.549805 em)` | `109.13%` | `93.47%` | `27.49%` | `0%` | raw `321.41 px` (`navH=12`, wraps on swap → `0.1526` CLS) → adjusted **`342.96 px`** (`navH=32`, `0.10 px` delta) |
  | `JetBrains Mono Fallback Menlo` (macOS) | `upm=2048, adv=1233 (0.602051 em)` | `99.66%` | `102.35%` | `30.10%` | `0%` | raw ~`344.02 px` → adjusted **`343.06 px`** |
  | `JetBrains Mono Fallback DejaVu` (Linux) | `DejaVuSansMono.ttf`: `upm=2048, adv=1233, asc=1901, desc=-483` | `99.66%` | `102.35%` | `30.10%` | `0%` | raw ~`344.02 px` (116.4% vertical box vs JBM 132%) → adjusted **`343.06 px`** |
  | `JetBrains Mono Fallback Liberation` (Linux) | `upm=2048, adv=1229 (0.600098 em)` | `99.98%` | `102.02%` | `30.00%` | `0%` | raw ~`343.11 px` → adjusted **`343.06 px`** |

- **`/about/sources` Slow-4G CLS proof (Windows Chromium 148):**
  - `f41498c` JS-on (`createRoot`): `0.0001` (masked because `createRoot` tore down `#root` before `JetBrains Mono` swapped).
  - `f41498c` JS-off: **`0.1546`** (`0.1526 @2010 ms + 0.0020 @2215 ms`).
  - `feat/hydrate-root` before CSS fix: **`0.1545` degraded / `0.1546` healthy**.
  - `feat/hydrate-root` after CSS fix: **`0.0020` degraded / `0.0020` healthy** (77× drop, ≤ `0.005` budget).
- **`/live/markets` `.kpi-grid .stat .sub` height reserve (`.kpi-grid .stat .sub { line-height: 1.3; min-height: 2.6em; }`, all 6 KPI cards):**
  - Before fix: `Market cap` card grew `68 → 80.70 px` (`320`), `68 → 81.41 px` (`390`, `0.0053` feed-arrival CLS → `0.0060` total), `65.5 → 66.39 px` (`768`), `65.5 → 77.39 px` (`1440`).
  - After fix: **`0.00 px` delta across all 6 cards at all 4 widths** (`320` & `390`: `87.19 px` card / `31.19 px` `.sub` PRE === POST, stays 2 lines at `320`, never 3; `768` & `1440`: `83.09 px` card / `28.59 px` `.sub` PRE === POST); `/live/markets` CLS `0.0006` degraded / `0.0007` healthy.
- **`verify-cls` healthy-mode coverage audit:** covers 6 routes (`/`, `/live/mempool`, `/live/markets`, `/live/network`, `/about/sources`, `/learn/sim`). Live/feed-consuming routes not covered by `verify-cls` healthy mode: `/live/markets/thesis`, `/future`, `/future/outlook`, `/future/protocol`, `/learn` (+ `/learn/timeline`), `/monero` (+ sub-tabs), `/operate/node`, `/operate/mine`, `/operate/superstress/explorer`, `/about/site` (plus non-prerendered `/live/mempool/tx/:txid`, which stays on `createRoot`).

### Slow-4G + 6× CPU `PHONE` waterfall probes (`navigationStart`-relative ms)

- **`/live/network` 3×/3× (`f41498c` vs pre-preload `hydrateRoot` vs final `hydrateRoot` + `preloadCurrentRoute`):**

  | Build / run | `bootAt` | `bootOk` | `netStart` | `netEnd` | `mounted/hyd` | `/api/nodes` start | `/api/nodes` end | `firstDigit` | `loadAt` | `firstDigit − loadAt` |
  | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
  | `f41498c` #1 | — | 2841 | 3063 | 4097 | 4636 | 4640 | 4858 | 5002 | 4019 | `+984` |
  | `f41498c` #2 | — | 2811 | 3062 | 4109 | 4640 | 4645 | 4885 | 5023 | 3886 | `+1136` |
  | `f41498c` #3 | — | 2778 | 3013 | 4048 | 4509 | 4513 | 4732 | 4859 | 3915 | `+944` |
  | **`f41498c` median** | — | **2811** | **3062** | **4097** | **4636** | **4640** | **4858** | **5002** | **3915** | **`+984`** *(prior run: `+1717`)* |
  | `hydrateRoot` pre-preload median | — | 2975 | 5035 | 5592 | 6495 | 6587 | 6797 | 6888 | 3662 | `+3226` *(missed +3000 ms)* |
  | `final` #1 (`hydrate` + preload) | 2901 | 2977 | 2947 (`+46.0`) | 3935 | 5205 | 5210 | 5393 | 5544 | 4187 | `+1356` |
  | `final` #2 (`hydrate` + preload) | 2888 | 2952 | 2930 (`+41.5`) | 3920 | 5200 | 5204 | 5382 | 5540 | 4206 | `+1334` |
  | `final` #3 (`hydrate` + preload) | 2876 | 2943 | 2915 (`+39.2`) | 3908 | 5121 | 5124 | 5292 | 5452 | 4123 | `+1329` |
  | **`final` median** | **2888** | **2952** | **2930** | **3920** | **5200** | **5204** | **5382** | **5540** | **4187** | **`+1334`** *(−1,892 ms vs pre-preload)* |

- **`/monero/thesis` 1× Slow-4G + 6× CPU `PHONE` (final build):**
  - `mode=hydrate`, `recoverable=0`, `bootAt=3000`, `bootOk=3064`, `MoneroPage=[3045..5259]` (`+45.2 ms`), `ThesisTab=[3052..5069]` (`+52.4 ms`, fetched in parallel, completed before `MoneroPage`), `settled=5317`.

### `verify-hydrate` details

- **warm-state keys/emulations used by `verify-hydrate`:**
  - `localStorage`: `xmri.theme = "indigo"`, `xmri.ambient = "calm"`, `xmri.feed.gh.v2.monero-project/monero`, `xmri.feed.mrl.issues.6`, `xmri.feed.getmonero.blog.5`, `xmri.feed.ledger.v1`, `mh:v1:tickers|monero|usd|0`, `mh:v1:meta|monero|usd|0`.
  - `sessionStorage`: `xmrirish.coldboot = "1"`.
  - Context emulation: `reducedMotion: "reduce"` (forces `tier="low"` via `deviceTier.ts`); `?tier=mid` override separately exercised in §1c; ColdBoot active splash (`phase="decrypt"`, `tier="high"`, `reducedMotion: "no-preference"`, empty storage) explicitly exercised in §1b.
- **ignored attributes in §3 (and why):**
  - `data-prerender` — present only on the prerendered hydrated `#root`, deliberately stripped on the forced-`createRoot` comparison load.
  - `data-stream-renders` — telemetry counter (`hydrate=3` vs `render=2` because `hydrate` runs the extra post-hydration correction pass; `verify-stream` 17/0 passes untouched).
  - React 18 `useId()` tokens (`:[Rr]…:` and prefixed SVG/aria ids) — normalised via a **2-pass document-order ordinal remap** (`id0, id1…` / `unref0…`), NOT a wildcard, proven falsifiable by Control 4 (swapping one `aria-labelledby` target to another real `useId` turns §3 red even though React 18 reports 0 recoverable errors).
  - Inline `style` attributes canonicalised via sorted CSSOM declarations so declaration serialization order differences cannot mask real style mismatches.
- **suppressHydrationWarning uses (and why):** `0` across all of `app/src/`.
- **serve-dist trailing slash (`/live/mempool/`):** `serve-dist` serves `dist/live/mempool/index.html` (`data-prerender="/live/mempool"`), `normPath("/live/mempool/") === "/live/mempool"`, so `/live/mempool/` hydrates cleanly (`mode="hydrate"`, `recoverable=0`, verified in §5).
- **query-string URLs note:** `?v=`, `?p=`, `?tx=`, `?block=`, `?range=`, `?tier=`, `?gov=` URLs stay on `createRoot` (`location.search !== ""`). Used for shareable mempool views/tx filters, simulator selections, protocol deep links, and test overrides; exact count depends on visitor traffic, and keeping them on `createRoot` avoids any server/client query-state mismatch.

### Final-build verification summary (Node `v22.24.0` build + Windows Chromium 148, real headers on `:4173`)

- **Node `v22.24.0` (CI pairing) + Chromium 148 verification after quantisation + `NetworkPage.tsx:271` fix:**
  - `npm run typecheck`: PASS (`0`)
  - `npm run build` (under `v22.24.0`): PASS (`0`), `DATA_PRERENDER_COUNT=29` (`id="root" data-prerender=` on all 29 emitted `index.html` files)
  - `npm run verify:static`: **24/24 PASS** (`verify-csp` 34/0, `verify-cors` 17/0, `verify-cbpending` 27/0, etc.)
  - `npm run verify:bundle`: **33/33 PASS** (`eagerJsGz 90,202 ≤ 96,000`, `cssGz 21,365 ≤ 21,700`, `lazyJsRaw 1,063,955 ≤ 1,064,000`, `totalJsRaw 1,331,496 ≤ 1,331,500` [`4 B` headroom for `-09`], `80` chunks)
  - `npm run verify:report`: PASS (`0`)
  - `verify-hydrate.mjs` (2 consecutive runs against Node `v22.24.0` dist in Chromium 148): **28/28 PASS** both runs (Run 1 Control 6 `+608.1 ms > 150 ms`; Run 2 Control 6 `+838.2 ms > 150 ms`; §3 DOM equality 29/29 including `/learn/sim` and `/live/network`)
  - Touched-route & core gates on Node `v22.24.0` dist: `verify-cls` **20/20 PASS**, `verify-nojs` **PASS**, `verify-degraded` **PASS**, `verify-mine` **64/0 PASS**, `verify-superstress` **90/0 PASS**, `verify-failure` **18/0 PASS**, `verify-resilience-dom` **29/0 PASS**, `verify-stream` **17/0 PASS**.
- **Full chained sweep (pre-amend final build + above Node 22 re-verification of all touched paths):**
- ColdBoot 4 gates untouched: `verify-cbpending` **27/0**, `verify-coldboot-live` **22/0**, `verify-coldboot` **220/0** *(Windows Node 24 libuv teardown `UV_HANDLE_CLOSING` exit `-1073740791` after printing `220 passed · 0 failed`)*, `verify-orb` **222/0** (`2` reasoned skips).
- `verify-stream.mjs` untouched: **17/0 PASS**.
- `verify:e2e`: **e2e 1–17 chained + 19–44 chained, #18/#21/#23 Windows-only → CI**:
  - `#1–#17`: **17/17 PASS** (`verify-coldboot-live` 22/0, `verify-palette` 50/0, `verify-charts`, `verify-memviews`, `verify-memdetail`, `verify-glide`, `verify-memphone` 451/0, `verify-markets-dom`, `verify-nodes-dom` 22/0, `verify-degraded`, `verify-nojs`, `verify-origins`, `verify-csp-dom` 35/0, `verify-tor`, `verify-future`, `verify-peers` 72/0, `verify-superstress` 90/0).
  - `#19–#43`: **23/23 PASS** (`verify-mine` 64/0, `verify-site` 81/0, `verify-thesis` 62/0, `verify-releases-dom` 74/0, `verify-legality` 69/0, `verify-contrast` 32/0, `verify-roles` 72/0, `verify-ground` 43/0, `verify-motion` 25/0, `verify-nav` 129/0, `verify-shell` 89/0, `verify-hydrate` 28/0, `verify-discrete`, `verify-govern` 50/0, `verify-reduce` 31/0, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls` 20/0, `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-coldboot` 220/0, `verify-orb` 222/0, `verify-stream` 17/0).
  - 3 pre-existing Windows-only `ERR_UNSUPPORTED_ESM_URL_SCHEME` gates (confirmed identical on `f41498c`, must pass on CI Linux): `app/verify-explorer.mjs:61`, `app/verify-terms.mjs:428` (§§1–4 pass before §5), `app/verify-protocol.mjs:40`.
- Standalone suites: `verify:fit` **PASS** (1 reasoned skip), `verify:perf-runtime` **PASS** (3 reasoned skips), `verify:tracking` **184/0 PASS**, `verify:memstats` **80/0 PASS**, `verify:mobile` **74/2** paired identically against `f41498c` **74/2** (exact same 2 pre-existing Windows-only 320 px `.keep-cols` overflow assertions).
- `api/_tests/verify-*.mjs`: **9/9 PASS** (`verify-cors` 17/0, `verify-feeds`, `verify-history`, `verify-markets`, `verify-nodehealth`, `verify-nodes` 100/0, `verify-releases-pipe` 79/0, `verify-status` 28/0, `verify-tx-parse`).

### 29-file HTML diff (`app/dist/**/index.html` vs `f41498c`, hashed asset filenames normalised)

- **19/29 files:** byte-identical except for `data-prerender="<route>"` on `<div id="root">` (plus fixed-precision quantised SVG/DOM coordinates on `/monero/tech`, `/operate/mine`, `/operate/superstress/explorer`, and `/live/markets/thesis` below).
- **1/29 (`learn/sim/index.html`):** `data-prerender="/learn/sim"` + deterministic `mulberry32` decoy SVG geometry + fixed-precision quantisation (`decoy-selection.tsx`).
- **9/29 (`future/outlook`, `learn`, `learn/timeline`, `live/markets/thesis`, `monero/attacks`, `monero/bottomline`, `monero/legality`, `monero/origin`, `monero/thesis`):** `data-prerender="<route>"` + fixed pre-existing `f41498c` `prerender.mjs` `String.prototype.replace` bug where literal `$1`/`$2` in rendered copy (`$10K`, `$100M`, `$1,000`, `$1,250,000`, `$2T+`, `$22M`, `$237M`) had been corrupted into `<div id="root">` / `</div>` in `f41498c`'s static HTML.

### Before/after vitals table (Windows Chromium 148, 2 alternating paired rounds, `f41498c` `:4174` vs final `:4173`)

| Route | `f41498c` LCP (R1 / R2) | Final LCP (R1 / R2) | LCP Δ (mean) | `f41498c` block (R1 / R2) | Final block (R1 / R2) | Block Δ (mean) | `f41498c` LCP replaced? | Final LCP replaced? |
| --- | --- | --- | ---: | --- | --- | ---: | --- | --- |
| `/` | `3184 / 3068 ms` | **`2672 / 2780 ms`** | **−400 ms** | `370 / 461 ms` | **`234 / 188 ms`** | **−205 ms (−49%)** | `no` (`p.mono @3132 ms`, painted post-`createRoot` teardown) | **`no`** (`p.mono @2664 ms`, same node kept) |
| `/live/mempool` | `4824 / 4912 ms` | **`2904 / 2992 ms`** | **−1920 ms** | `423 / 505 ms` | **`277 / 216 ms`** | **−218 ms (−47%)** | `yes` (`span @3288 ms` → `4593 px² @4852 ms`) | single LCP `@2972 ms` (`4593 px²`, skeleton node swapped on feed settle) |
| `/live/markets` | `5040 / 5140 ms` | **`3076 / 2868 ms`** | **−2118 ms** | `721 / 707 ms` | **`329 / 201 ms`** | **−449 ms (−63%)** | `yes` (`span @3520 ms` → `p.mono.dim @5296 ms`) | **`no`** (`p.mono.dim @2904 ms`, same node kept) |
| `/learn/sim` | `5320 / 5120 ms` | **`3364 / 3344 ms`** | **−1866 ms** | `568 / 494 ms` | **`240 / 169 ms`** | **−327 ms (−62%)** | `yes` (`div.mono.dim .route-loading @3548 ms`, detached → `span.mono @5288 ms`) | **`no`** (`span.mono @3304 ms`, same node kept) |

### CI Linux verification (CI Run #380 on `245662f`)

- **Run link:** https://github.com/aqua-019/satoshis-vision-v1/actions/runs/48983940293
- **Jobs:**
  - `typecheck + build + offline gates`: **success** in **51 s** (`14:11:30Z → 14:12:21Z`)
  - `hardening gates`: **success** in **36 m 39 s** (`14:12:26Z → 14:49:05Z`)
- **Key Linux gate counts:** `verify-explorer` **82/0**, `verify-terms` **67/0**, `verify-protocol` **62/0**, `verify-hydrate` **28/0** (Control 6 `+340.0 ms > 150 ms`), `verify-cls` **20/0**, `verify-mobile` **76/0** (`1` skip), `verify-vitals` **19/0** (worst scripted interaction `112 ms ≤ 400 ms`).

| Route | CI Run #375 (`#227`) LCP / block | CI Run #380 (`#229`) LCP / block | Ceiling |
| --- | --- | --- | --- |
| `/` | `2212 ms` / `82 ms` | **`2296 ms` / `30 ms`** | `2500` / `400` |
| `/live/mempool` | `3500 ms` / `65 ms` | **`2432 ms` / `51 ms`** | `4350` / `300` |
| `/live/markets` | `2328 ms` / `91 ms` | **`2436 ms` / `62 ms`** | `2600` / `400` |
| `/learn/sim` | `2588 ms` / `52 ms` | **`2588 ms` / `42 ms`** | `6000` / `500` |

### Live production verification (`https://www.xmr.irish`, 2026-12-12 ~14:55Z, `v6 · #229`, `main` `148c297`)

- **HTTP + HTML (7 routes: `/`, `/live/mempool`, `/live/markets`, `/live/network`, `/learn/sim`, `/monero/thesis`, `/about/sources`):** all 7 return HTTP `200`, serve `v6 · #229`, and emit `<div id="root" data-prerender="<route>">`.
- **Chromium 148 hydration check (same 7 prerendered routes, `localStorage['xmri.theme'] = 'indigo'`):** `mode="hydrate"`, `recoverable=0`, pre-boot tagged heading `reused=true`, stored `data-theme="indigo"` preserved, `0` CSP violations, `0` console/page errors on all 7.
- **Guard paths (2 routes: `/future/protocol?p=fcmp`, `/live/mempool/tx/<64-hex>`):** `mode="render"`, `recoverable=0`, `0` CSP violations on both.
- **`/api/xmr/mempool`:** HTTP `200`, `tx_count=12`, `pool_source="pool"`.

- **notes for ARCHITECTURE.md patch:**
  - Update boot lifecycle section to document `D1911`: `scripts/prerender.mjs` stamps `<div id="root" data-prerender="<route>">`; `main.tsx` calls `preloadCurrentRoute(pathname)` before mount and takes `hydrateRoot` when `#root` has children, `data-prerender` matches `normPath(location.pathname)`, and `location.search === ""`, falling back to `createRoot` (after clearing `#root`) otherwise.
  - Document the hydration invariants: Render 1 === SSR (`useHydrated()` + `startTransition` for client-only state/cache/feed updates), Approach A ColdBoot, `window.__XMR_BOOT__`, and `verify-hydrate.mjs`.
- **open questions:** none.

## 8 · LOOP FEEDBACK

1. **Windows-only ESM gate fix (3 files):** `app/verify-explorer.mjs:61`, `app/verify-terms.mjs:428`, and `app/verify-protocol.mjs:40` pass bare Windows filesystem paths (`join(__dirname, ...)`) to dynamic `import(...)` without `pathToFileURL(...)`, throwing `ERR_UNSUPPORTED_ESM_URL_SCHEME` on Windows Node.js.
2. **Per-route `<link rel="modulepreload">` in prerendered HTML:** needs Vite manifest wiring in `scripts/prerender.mjs` so the page chunk starts downloading during HTML parse rather than waiting for the entry module to execute `preloadCurrentRoute`.
3. **`totalJsRaw` headroom for `-09`:** `1,331,496 / 1,331,500` (**`4 B` headroom**; `lazyJsRaw` `45 B` headroom) — `-09` will need a documented ceiling raise if it adds JS bytes.
4. **Linux CI LCP headroom thin on two routes:** `/` (`2296 / 2500`, ~200 ms margin) and `/live/markets` (`2436 / 2600`, ~160 ms margin); watch in later runs.
5. **FOLD candidate:** any number rendered into SSR markup that comes from `Math.exp`/`log`/`pow`/`sin`/`cos`/`sqrt`/`hypot`/`log10` must be quantised (`toFixed`) before it reaches an attribute or text, because JS engines differ in the last ULP and React 18 keeps server attributes silently.
- **Carried backlog:** `-09` Classic follow-ups (`verify-tracking` visibility-aware `[data-track-idiom]` counting; Option C keeping `ClassicLanding` mounted while tracking), V7-03 nav (model C, route map, redirects, phone tab bar, X8), `style-src` without `'unsafe-inline'`, `MONERO_PRIMARY_NODE` (2027+).
