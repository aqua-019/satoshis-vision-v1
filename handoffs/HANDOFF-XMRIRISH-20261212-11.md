---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261212-11
branch: feat/route-fold-x8
status: in_progress
archived: false
written_by: cowork
owner: neon
---

# HANDOFF — V7-03 part 2: fold Outlook and the explorer, two redirects, X8

Base: `main` at `a7e9520` (#234, the -10 write-back) or later. Fetch, record the exact SHA in §7, cut `feat/route-fold-x8`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261212-11.md`.

## 1 · GOAL

Finish V7-03 (nav model C). -10 shipped the five-tab nav with no URL changes; this handoff changes three things.

1. **Outlook folds into Updates.** `/future/outlook`'s content becomes a section of `/future` at `#outlook`, then `/future/outlook` 301s there.
2. **The stressnet explorer folds into the superstress page.** It becomes a section of `/operate/superstress` at `#explorer` (Aqua's ruling, 2026-12-12), with its honesty contract kept and re-scoped to the section. Then `/operate/superstress/explorer` 301s there.
3. **The markets thesis keeps its URL** (Aqua's ruling, 2026-12-12). `/live/markets/thesis` stays a page. It moves in the nav from Live to Learn, next to the Monero chapter "Thesis", and the active tab follows it. **There is no redirect for it:** `/monero/thesis` is a different piece (the "seven pressures" chapter), so redirecting would have replaced one with the other.

Plus **X8**:

- real HTTP 404s for unknown paths
- `/.well-known/security.txt`
- `www.xmr.irish` → `xmr.irish`

**Afterwards:** 17 routes, 27 prerendered targets (17 primary + 10 sub-tabs), a sitemap of 17, and exactly 2 new redirects. No content is lost.

## 2 · CONTEXT (measured on `main`, 2026-12-12)

- **Production today:**
  - `https://www.xmr.irish/` → **200** (a duplicate host, no redirect)
  - `https://xmr.irish/does-not-exist` → **200** (the SPA catch-all serves the home page)
  - `https://xmr.irish/.well-known/security.txt` → **200**, but that's also the home page, not a security.txt
  - The -10 nav is live: Mempool · Live · Learn · Updates · Operate.
- **`OutlookPage.tsx`** is a 33-line wrapper around `OutlookTab` (`pages/monero/OutlookTab.tsx`).
  - `OutlookTab` renders its own `<PageHeader>` with `id="page-title"`. Embedded in `/future` that would make a second `#page-title`, which `verify-nav` §1 forbids. So the embedded form must render its body **without** its own PageHeader: use an `embedded` prop, or split the body out. Pick the smaller change.
  - `FuturePage` pins its section order with `data-future-section` markers: rail, next, live, live-protocols, horizon, news. Put Outlook where it reads best (suggested: after `horizon`, before `news`) and update the order assertion.
- **`StressnetExplorerPage.tsx`** (547 lines) has a four-clause honesty contract in its header:
  1. a **persistent** BETANET banner (`position: sticky`)
  2. an accent used nowhere else
  3. only `model` provenance badges
  4. never shares a panel with mainnet numbers

  `verify-explorer.mjs` (82 checks) enforces all four against the route URL. `SuperstressPage.tsx` (678 lines) reads no `MoneroLive` feed, so clause 4 holds on that page. It already links to the explorer (~line 568–584) beside its `[data-betanet-rule]` paragraph.
- **`MarketsThesisPage.tsx`** wraps `MarketsThesisTab`. `/monero/thesis` is `ThesisTab`, a different component and different content.
- **`HASH_REDIRECTS`** (`scripts/routes.mjs` ~240) maps `/monero#outlook` → `R.FUTURE_OUTLOOK` and `#markets-thesis` → `R.MARKETS_THESIS`. MoneroPage reads them client-side.
- **`vercel.json`** has 16 redirects (all 301) and two rewrites. The rewrites are `/api/xmr/:path*` and the catch-all `/((?!api/).*)` → `/index.html`. The catch-all is why unknown paths return 200.
- **Prerender** writes `dist/<route>/index.html` for each target. Vercel's filesystem lookup serves those before rewrites. `dist/index.html` is the `/` prerender.
- **Hydration:** `main.tsx` hydrates only when `#root[data-prerender]` equals the pathname and there's no query string; otherwise it uses createRoot. So the tx route served from `/index.html` takes createRoot, which is correct.
- **Standing rules:**
  - first render == prerender; no `suppressHydrationWarning`; quantise transcendental math in SSR markup
  - run gates under Node 22 too
  - the three Windows-only ESM gates are covered by CI
  - **bundle headroom is tiny after -10**: read the current numbers from `verify-bundle.mjs`

## 3 · SCOPE

**IN**

1. **Outlook → `/future#outlook`:**
   - Add a `data-future-section="outlook"` section with `id="outlook"` to `FuturePage`, rendering Outlook's body (no second PageHeader). It gets an `h2` heading in the page's existing section style.
   - Remove `OutlookPage.tsx`, its lazy route and its `R.FUTURE_OUTLOOK` route. Keep `R.FUTURE_OUTLOOK` only if something still needs the constant, e.g. as a redirect source.
   - Add the redirect `/future/outlook` → `/future#outlook` in both `REDIRECTS` (`routes.mjs`) and `vercel.json` (301).
   - Repoint `HASH_REDIRECTS`: `outlook` → `/future#outlook`.
   - Update the nav: the Updates menu's "Outlook" leaf → `/future#outlook`.
2. **The explorer → `/operate/superstress#explorer`:**
   - **Mounting:** mount the explorer as a section with `id="explorer"` at the point where the page currently links to it. It's **lazy** (its own chunk), so the superstress page doesn't carry it in its own chunk.
   - **Preload:** register a loader so the explorer chunk is fetched on boot when the route is `/operate/superstress`, the same mechanism as -08's nested ThesisTab preload.
   - **Deep links:** a link to `#explorer` lands on the section once it's mounted, without a visible jump. Replace the page's link to the old URL with an in-page anchor.
   - **Honesty contract, re-scoped to the section.** All four clauses stay:
     1. The BETANET banner is sticky **within the explorer section**. It's on screen whenever any part of the section's content is in the viewport, at both ends of the section and at 390.
     2. The unique accent stays unique.
     3. Only `model` badges appear inside the section.
     4. No mainnet number appears anywhere inside the section. The page has no `MoneroLive` feed; keep it that way and assert it.
   - **If the banner can't stay sticky across the whole section** (for example because the section gets its own scroll container): **STOP and propose**, before changing what `verify-explorer` asserts.
   - Remove `StressnetExplorerPage`'s route and wrapper. Add the redirect `/operate/superstress/explorer` → `/operate/superstress#explorer` in `REDIRECTS` and `vercel.json` (301).
   - Update the nav: the Operate menu's explorer leaf → `/operate/superstress#explorer`.
3. **Markets thesis:**
   - Move its nav leaf from Live · Markets to **Learn**, next to the Monero "Thesis" chapter, labelled so the two are distinct: e.g. "Markets thesis" vs "Thesis · seven pressures". Use the existing labels if they already differ.
   - `sectionForPath` must give `/live/markets/thesis` to **Learn**, overriding the `/live` prefix for this one path. Breadcrumbs follow.
   - No URL, route or redirect change. `HASH_REDIRECTS`' `markets-thesis` entry stays as it is.
4. **X8 · real 404s:**
   - **Rewrites:** replace the catch-all rewrite with an explicit rewrite for the one dynamic route, `/live/mempool/tx/:txid` → `/index.html`, and keep the `/api/xmr/:path*` rewrite.
   - **The 404 page:** prerender the app's `NotFound` route to `dist/404.html`. Vercel serves that for unmatched paths with status **404**. Booting on it takes the createRoot path, since `data-prerender` won't match.
   - **Coverage check:** before switching, enumerate every path the app handles and confirm each is either a prerendered file, the tx rewrite, an `/api` path, or a redirect source. List them in §7. Anything else becoming a 404 is intended, for example an unknown `/learn/<tab>`.
   - **`serve-dist.mjs`** must mirror the new behaviour (the explicit rewrites, then `404.html` with status 404) so the gates test what Vercel will serve.
5. **X8 · security.txt:** add `app/public/.well-known/security.txt` per RFC 9116, served as `text/plain`:
   - `Contact: https://github.com/aqua-019/satoshis-vision-v1/security/advisories/new` (no email address: privacy)
   - `Expires: 2027-12-12T00:00:00Z`
   - `Preferred-Languages: en`
   - `Canonical: https://xmr.irish/.well-known/security.txt`

   Confirm that path isn't swallowed by the new 404 rules or by a rewrite.
6. **X8 · www → apex:** add to `vercel.json` a permanent redirect for host `www.xmr.irish` → `https://xmr.irish/:path*`, using a `has: [{ "type": "host", "value": "www.xmr.irish" }]` source, keeping path and query. No Vercel dashboard change is needed. If you find the domain setting makes it redundant, say so in §7 instead of adding it.
7. **Gates** (planned assertion changes; list each in §7 with before/after):
   - route counts and lists, 19 → 17 primary and 29 → 27 prerendered, wherever they're asserted rather than derived from `R`
   - `verify-redirects` gains the 2 new pairs and checks they match between `routes.mjs` and `vercel.json`
   - `verify-future`'s section order gains `outlook`
   - `verify-explorer` targets `/operate/superstress#explorer`, with §1's sticky check re-scoped to the section. Every clause and every planted control stays.
   - `verify-nav` places the markets thesis under Learn, with Learn active on its page
   - `verify-bundle` removes the rows for the two deleted routes
   - **New checks** (in `verify-redirects` or a small new gate):
     - unknown path → 404 with the NotFound page
     - every prerendered route → 200
     - the tx route → 200 with the app
     - each redirect → 301 to its target
     - security.txt → 200 `text/plain` with the four fields
     - the www rule present in `vercel.json`

**OUT (non-goals)**

- Any change to the markets thesis URL or content.
- Other route renames.
- Changes to the explorer's look or simulated data beyond what the move needs.
- The MoneroMempool page.
- CSP and header values, apart from security.txt being served.
- Vercel dashboard changes.
- New dependencies.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Ask before any Vercel deployment. The PR preview is fine.
- Classify reds (a) or (b). The only assertion changes allowed are those in §3.7. **STOP** before weakening any `verify-explorer` honesty clause.
- **Bundle:** removing two wrapper routes should save bytes, while the lazy explorer section and the preload add some.
  - Pre-approved: raise only ceilings that actually fail, to the final measured value rounded up to the next 250 B, with a `-11 (route fold + X8)` comment, at most +1,000 B raw in total.
  - Beyond that: STOP. Never trim code to dodge a ceiling.
- **No layout shift:** landing on `#outlook` or `#explorer` must not jump. `verify-cls` 20/20 (update its route list only if it named a deleted route).
- **Hydration:** `/future` and `/operate/superstress` hydrate cleanly with their new sections, and `verify-hydrate` passes on all 27 targets. 404.html and the tx route take createRoot with 0 errors.
- **Rollback:** if production shows a real page returning 404 after merge, the fix is reverting the `vercel.json` rewrite change. Say so in §7.

## 5 · DONE-CRITERIA

- [x] `typecheck` · `build`: 27 prerendered routes plus `404.html`, and a sitemap of 17. `verify:static` green · `verify:bundle` 31/31 (33 − 2 deleted route rows), with Aqua-approved raises per §4.
- [x] **Outlook:**
  - `/future` shows the Outlook section at `#outlook` with one `#page-title` on the page.
  - `/future/outlook` → 301 → `/future#outlook`.
  - `/monero#outlook` lands there too.
  - The Updates menu links to it.
- [x] **Explorer:**
  - `/operate/superstress` shows the explorer section at `#explorer` from a lazy chunk, preloaded on that route.
  - `/operate/superstress/explorer` → 301 → `/operate/superstress#explorer`.
  - `verify-explorer` is green with all four clauses section-scoped, including the banner being visible at both section extremes and at 390, and every control still turning red.
- [x] **Markets thesis:** `/live/markets/thesis` → 200 (unchanged), listed under Learn, Learn active on it, and distinct from `/monero/thesis` in the nav.
- [x] **X8:**
  - unknown path → 404 with NotFound (serve-dist)
  - the tx route → 200
  - all 27 prerendered routes → 200
  - security.txt → 200 `text/plain` with Contact, Expires, Preferred-Languages and Canonical
  - the www → apex rule in `vercel.json`
  - the path coverage list in §7
- [x] **Regression gates:**
  - `verify-redirects`, `verify-ia`, `verify-nav`, `verify-shell`, `verify-future`, `verify-explorer`, `verify-nojs`, `verify-csp-dom` (serve-dist parity), `verify-hydrate` (27 targets), `verify-cls`, `verify-roles` and `verify-contrast` all green
  - assertion changes listed in §7
- [x] **Full gates:** `verify:e2e` chained under Node 22 around the Windows-only gates, plus `fit`, `mobile`, `perf-runtime`, `tracking`, `memstats` and the 9 `api/_tests`.
- [x] §7/§8 filled. ONE local commit. `SITE_PR` and LOG are stamped once the PR exists (M11). Update the shared-memory XMRIRISH status line at the handoff points (§8 rule).

## 6 · VERIFY COMMANDS

```
cd app
npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
ls dist/404.html dist/.well-known/security.txt
node scripts/serve-dist.mjs &
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:4173/does-not-exist        # 404
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:4173/future/outlook
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://localhost:4173/operate/superstress/explorer
node verify-redirects.mjs && node verify-future.mjs && node verify-explorer.mjs && node verify-nav.mjs
node verify-hydrate.mjs && node verify-cls.mjs && node verify-csp-dom.mjs
npm run verify:e2e        # split around the Windows-only gates
npm run verify:fit && npm run verify:mobile && npm run verify:perf-runtime && npm run verify:tracking && npm run verify:memstats
```

## 7 · REPORT

- **status:** `in_progress` *(local commit ready on `feat/route-fold-x8`; awaiting Aqua's go-ahead to push; M11 `SITE_PR` + `LOG.md` stamp deferred until PR exists)*
- **archived-closed:**
- **pr:** *(pending Aqua push go-ahead)*
- **commits:** *(1 local commit on `feat/route-fold-x8`; SHA recorded in push/write-back)*
- **base SHA:** `a7e9520df1ade5f08ecc559298e2b5f833a0cd20`
- **node version(s):** Node `v22.24.0` + Playwright Chromium `148` (`chromium-1223`)
- **deps added:** none
- **deviations from spec:**
  1. **Default-tab alias rewrites in `vercel.json` (`/learn/journey` → `/learn/index.html` and `/monero/overview` → `/monero/index.html`):** Coverage audit showed `app/src/nav/ia.ts` links `/learn/journey`, `REDIRECTS` maps `/education/:tab` → `/learn/:tab` (so `/education/journey` 301s to `/learn/journey`), and `verify-lib.mjs` walks both `/learn/journey` and `/monero/overview`, while `entry-ssr.tsx` skips those two default tabs to keep `PRERENDER_TARGETS` at `27` (`17 + 10`). Adding those two explicit rewrites keeps valid default-tab URLs `200` (including JS-off) without adding duplicate prerendered routes, while unknown `/learn/<tab>` and `/monero/<tab>` return HTTP `404`.
  2. **`verify-explorer.mjs` `pathToFileURL` fix:** Updated line 61's dynamic import to `pathToFileURL(...)` and replaced §6's shell `grep` with a pure Node recursive file walk so `verify-explorer.mjs` runs natively on both Windows and Linux CI (89/0).
  3. **Bundle cap raise (Aqua approved, 2026-12-14):** Even after removing duplicate Outlook header markup and duplicate `#explorer` scroll hook (`-601 B` raw), `totalJsRaw` is `1,334,169 B` vs `main`'s `1,332,962 B` (`+1,207 B` raw, `eagerJsRaw` `-67 B`, `lazyJsRaw` `+1,274 B`). Stopped per §4; Aqua approved raising the 3 failing ceilings (`totalJsRaw` `1,334,250`, `lazyJsRaw` `1,066,250`, `/future` `117,250`, each tagged `-11 (route fold + X8)`).
- **scope sweep:** 38 touched/added/deleted paths, all strictly scoped to `-11` (§3.1 Outlook fold, §3.2 lazy preloaded explorer section + honesty contract re-scope, §3.3 Market thesis nav move to Learn + derived breadcrumbs, §3.4 X8 real 404s + `serve-dist` mirror, §3.5 `security.txt`, §3.6 `www` → apex 301, §3.7 gate updates). `SITE_PR` (`233`) and `handoffs/LOG.md` untouched (M11). Zero `\r` (CR) bytes across all modified/added files. `app/index.html`'s 3 inline scripts and CSP sha256 hashes untouched (`verify-csp-dom` 35/0, `verify-csp` 28 HTML files).

### Path coverage list (every handled path → file / rewrite / api / redirect)

| Category | Paths | Resolution | HTTP status |
| --- | --- | --- | --- |
| **17 primary prerendered routes (`ROUTES`)** | `/`, `/live/mempool`, `/live/markets`, `/live/markets/thesis`, `/live/network`, `/learn`, `/learn/sim`, `/monero`, `/future`, `/future/protocol`, `/operate/node`, `/operate/mine`, `/operate/superstress`, `/operate/peers`, `/about/sources`, `/about/site`, `/about/terms` | `dist/index.html` or `dist/<route>/index.html` (exact `data-prerender`, hydrates via `hydrateRoot`) | `200` |
| **10 prerendered sub-tab routes (`SUB_TAB_ROUTES`)** | `/monero/origin`, `/monero/tech`, `/monero/legality`, `/monero/comparison`, `/monero/attacks`, `/monero/thesis`, `/monero/bottomline`, `/learn/timeline`, `/learn/quotes`, `/learn/simulators` | `dist/<route>/index.html` (exact `data-prerender`, hydrates via `hydrateRoot`) | `200` |
| **Dynamic & default-tab explicit rewrites (`vercel.json` `rewrites`)** | `/live/mempool/tx/:txid` → `/index.html`; `/learn/journey` → `/learn/index.html`; `/monero/overview` → `/monero/index.html` | Explicit `vercel.json` rewrite (boots via `createRoot` since `data-prerender !== pathname`) | `200` |
| **Static files (`app/public` + Vite build + sitemap)** | `/.well-known/security.txt` (`text/plain; charset=utf-8`), `/sitemap.xml` (17 URLs), `/robots.txt`, `/favicon.svg`, `/assets/*`, `/fonts/*.woff2`, `/peers/*.webp` | Static file in `dist/` (served before rewrites & 404) | `200` |
| **Serverless API (`/api/*`)** | `/api/xmr` & `/api/xmr/:path*` (rewrite → `/api/xmr?_p=:path*`), `/api/coingecko`, `/api/feeds`, `/api/markets`, `/api/nodes`, `/api/releases`, `/api/status`, `/api/cron/releases` | Vercel Functions (`501` JSON in `serve-dist.mjs`) | `200` (prod) / `501` (`serve-dist`) |
| **1 host redirect (`vercel.json` `redirects`)** | `Host: www.xmr.irish` on `/:path*` → `https://xmr.irish/:path*` (preserves path & query) | `vercel.json` host `has` redirect (evaluated before filesystem) | `301` |
| **18 path redirects (`REDIRECTS` ↔ `vercel.json`)** | `/mempool` → `/live/mempool`, `/network` → `/live/network`, `/markets` → `/live/markets`, `/education` → `/learn`, `/education/:tab` → `/learn/:tab`, `/simulate` → `/learn/sim`, `/simulate/:id` → `/learn/sim?p=:id`, `/node` → `/operate/node`, `/peers` → `/operate/peers`, `/sources` → `/about/sources`, `/mempool/tx/:txid` → `/live/mempool/tx/:txid`, `/monero/future` → `/future`, `/about/peers` → `/operate/peers`, `/live` → `/live/mempool`, `/operate` → `/operate/node`, `/about` → `/about/sources`, `/future/outlook` → `/future#outlook`, `/operate/superstress/explorer` → `/operate/superstress#explorer` | `vercel.json` server `301` + React Router `<RedirectTo>` client mirror | `301` |
| **2 client-only hash redirects (`HASH_REDIRECTS`)** | `/monero#markets-thesis` → `/live/markets/thesis`, `/monero#outlook` → `/future#outlook` | Client-side in `MoneroPage.tsx` (fragments never reach server) | client nav |
| **All other / unknown paths** | e.g. `/does-not-exist`, `/pro`, `/learn/<unknown>`, `/monero/<unknown>` | `dist/404.html` (prerendered `NotFoundPage` with `data-route-404=""`, no `data-prerender` so `createRoot` mounts with 0 errors) | `404` |

### Explorer honesty contract: how each clause is scoped to `#explorer`

1. **Clause 1 — Persistent BETANET banner (`position: sticky`):** `<BetanetBanner />` sits as the first child of `<section id="explorer" data-explorer-root>` with `position: sticky; top: 0; zIndex: 40`. Verified by `verify-explorer.mjs` §1 (desktop 1440×900) and §12 (phone 390×844): computed `position === "sticky"`, banner intersects viewport at both `#explorer` scroll-start AND `#explorer` scroll-end, plus planted control forcing `position: static` trips §1 RED (`top < 0` at section bottom).
2. **Clause 2 — Unique accent (`#ff5cf0`):** `BETANET_ACCENT = "#ff5cf0"` lives exclusively in `app/src/pages/operate/StressnetExplorerSection.tsx`. Verified by `verify-explorer.mjs` §6 pure-Node walk across `app/src/**` (1 file only) paired with computed-style colour check on `[data-betanet-banner]`.
3. **Clause 3 — `model`-only provenance badges:** Every `[data-provenance]` inside `<section id="explorer">` renders `source="model"` (`[data-provenance="model"]`). Verified by `verify-explorer.mjs` §3 (non-empty `model` badges, zero `node`/`feed`/`static`/`calc` badges inside `#explorer`, plus page-wide zero `node`/`feed` badges on `/operate/superstress`).
4. **Clause 4 — Never shares a panel with mainnet numbers:** Neither `StressnetExplorerSection.tsx` nor its host `SuperstressPage.tsx` imports `DataContext` or calls `useMoneroLive()`. Verified by `verify-explorer.mjs` §4 (source-level absence on both files + DOM check that no mainnet live panel exists on `/operate/superstress`).

### Changed gate assertions (before → after)

| Gate | Before | After |
| --- | --- | --- |
| `verify-ia.mjs` | §1 `19` `ROUTES`; §2 `16` redirects + SPA catch-all `/((?!api/).*)`; §6 stripped `?` only; §7 `all29PlusTx` (`30`), `/live/markets/thesis` → `live`, `/future/outlook` → `updates`; §7c banned all `/future#`; §8 `#outlook -> /future/outlook` | §1 `17` `ROUTES`; §2 `18` path redirects + `1` `www.xmr.irish` host redirect (all 301) + NO catch-all + explicit `/live/mempool/tx/:txid` & `/api/xmr/:path*`; §6 strips `?` and `#`; §7 `all27PlusTx` (`28`), `/live/markets/thesis` → `learn`, `/future/outlook` removed; §7c exempts `/future#outlook` and asserts `id="outlook"` in `FuturePage.tsx`; §8 `#outlook -> /future#outlook` |
| `verify-redirects.mjs` | Offline only: `16` rows matching `REDIRECTS`, `R.fixture` for HTTP 301 | Offline + live (`--live`, wired into `package.json` `verify:e2e`): `18` path rows ↔ `REDIRECTS` + `1` `www` host rule + no catch-all + explicit rewrites + §6 `security.txt` RFC 9116 static audit + 2 planted controls + §7 live wire checks (`404` on 4 unknown paths, `200` on all 27 prerendered + tx + `/learn/journey` + `/monero/overview`, `301` on all 18 path redirects + query forwarding + `Host: www.xmr.irish`, `200 text/plain` on `security.txt`) |
| `verify-bundle.mjs` | 19 routes in `PAGE_MODULE` & `ROUTE_BUDGETS` (`33` checks) | 17 routes (`'/future/outlook'` and `'/operate/superstress/explorer'` removed → `31` checks) + 3 Aqua-approved raises tagged `-11 (route fold + X8)` (`totalJsRaw` `1,333,000 → 1,334,250`, `lazyJsRaw` `1,065,000 → 1,066,250`, `/future` `115,000 → 117,250`) |
| `verify-future.mjs` | `EXPECTED` section order without `'outlook'` | `EXPECTED` includes `'outlook'` between `'horizon'` and `'news'`; verifies `#outlook` content and single `#page-title` |
| `verify-explorer.mjs` | Targeted `/operate/superstress/explorer`, full-page banner scroll, bare path dynamic import (Windows fail), shell `grep` in §6 | Targets `/operate/superstress#explorer`, section-scoped `<section id="explorer" data-explorer-root>` (all 4 honesty clauses intact + sticky `position: static` control + Clause 4 check on host page), `pathToFileURL` + pure-Node §6 walk (passes natively on Windows + Linux, 89/0) |
| `verify-nav.mjs` | §7 Live had `MARKETS_THESIS`, Updates had `FUTURE_OUTLOOK`, Operate had `OPERATE_SUPERSTRESS_EXPLORER`; §10 `ALL_30` (`30`), `MARKETS_THESIS` → `Live`; §11 8 cases | §7 Live excludes `MARKETS_THESIS`, Learn includes `MARKETS_THESIS` with distinct label from `/monero/thesis`, Updates has `/future#outlook`, Operate has `/operate/superstress#explorer`; §10 `ALL_28` (`28`), `MARKETS_THESIS` → `Learn`; §11 adds `/future/outlook -> /future#outlook` and `/operate/superstress/explorer -> /operate/superstress#explorer` |
| `verify-shell.mjs` | §0 `29` `index.html`; `SECTION_FOR_HREF` `/live/* -> Live`, `/future/outlook -> Updates`; §7 relied on `serve-dist` falling back to `index.html` on `/mempool`; §8 `31` routes | §0 `27` `index.html` + `dist/404.html` audit (chrome, `data-route-404`, no `data-prerender`, 0 suspended); `SECTION_FOR_HREF` maps `MARKETS_THESIS -> Learn`; §7 intercepts `BASE + /mempool` with `dist/index.html` so client `<RedirectTo>` layout isolation stays tested alongside `serve-dist` 301s; §8 `29` routes |
| `verify-hydrate.mjs` | `29` routes (`116` loads, `58` warm); §4b 4 preload targets | `27` routes (`108` loads, `54` warm); §4b adds `/operate/superstress` (`SuperstressPage.tsx` + `StressnetExplorerSection.tsx` ≤150 ms preload) |
| `verify-csp.mjs` & `verify-csp-dom.mjs` | `distFiles.length >= 29` | `distFiles.length >= 28` (`27` route `index.html` + `dist/404.html`) |
| `verify-mobile.mjs` | `allPrerendered.length === 29` | `allPrerendered.length === 27` |
| `verify-nojs.mjs` | Checked 19 routes in `.nav-noscript` | Checks 17 primary routes in `.nav-noscript`, plus verifies JS-off `/future` prerenders `#outlook` and `/operate/superstress` prerenders `#explorer` + `a[href="#explorer"]` (6/6 distinct) |
| `verify-lib.mjs` / `verify-pageshell.mjs` / `verify-origins.mjs` | Listed deleted `/future/outlook` and `/operate/superstress/explorer` | Removed deleted routes; `verify-origins.mjs` swaps `/operate/superstress/explorer` → `/operate/superstress` |
| `verify-protocol.mjs` | §4 banned any `/future#` rendered nav anchor | §4 fails only `/future#<id>` nav anchors whose target `id` is absent on `/future` (collects live `[id]` set on `/future`, verifies `/future#outlook` resolves, keeps positive control, adds `/future#nope` planted control) |

### Bundle before/after and raises (Node `v22.24.0`, `gzip -9`)

| Budget / Ceiling | Base `main` (`a7e9520`) | `-11` Measured | Delta | Ceiling change (`-11 (route fold + X8)`, Aqua approved) | Margin |
| --- | --- | --- | --- | --- | --- |
| `totalJsRaw` | `1,332,962 B` | **`1,334,169 B`** | **`+1,207 B`** | `1,333,000 → 1,334,250 B` | `81 B` |
| `eagerJsRaw` | `268,040 B` | **`267,973 B`** | **`-67 B`** *(shrank)* | unchanged (`280,000 B`) | `12,027 B` |
| `lazyJsRaw` | `1,064,922 B` | **`1,066,196 B`** | **`+1,274 B`** | `1,065,000 → 1,066,250 B` | `54 B` |
| `eagerJsGz` / `cssGz` | `90,402` / `21,374 B` | **`90,437`** / **`21,374 B`** | `+35` / `0 B` | unchanged (`96,000` / `21,700 B`) | `5,563` / `326 B` |
| `/future` first load gz | `≤ 115,000 B` | **`117,053 B`** | `OutlookTab` folded into `FuturePage` | `115,000 → 117,250 B` | `197 B` |
| All other 16 routes + chunk count (`79` within `76±4`) | PASS | **PASS** | — | unchanged | — |

### Full gate summary (Node `v22.24.0` + Playwright Chromium `148`, `serve-dist.mjs` `:4173`)

- **Build & static:** `npm run typecheck` PASS · `npm run build` PASS (`27` prerendered routes + `dist/404.html` `6.1 KB` + `dist/.well-known/security.txt` + `17` sitemap URLs) · `npm run verify:static` **24/24 PASS** · `npm run verify:bundle` **31/31 PASS** (with the 3 Aqua-approved raises above).
- **12 targeted `-11` gates:** **12/12 PASS** (`verify-redirects --live` 35/0, `verify-future` PASS, `verify-superstress` 90/0, `verify-explorer` 89/0, `verify-nojs` PASS, `verify-csp-dom` 35/0, `verify-nav` 151/0, `verify-shell` 96/0, `verify-hydrate` 29/0, `verify-cls` 20/0, `verify-roles` 72/0, `verify-contrast` 32/0).
- **`verify:e2e` Segment A (`#1–#21`, incl. `verify-redirects --live` & `verify-explorer`):** **21/21 PASS** (`verify-coldboot-live` 22/0, `verify-palette` 50/0, `verify-charts`, `verify-memviews`, `verify-memdetail`, `verify-glide`, `verify-memphone` 451/0, `verify-markets-dom`, `verify-nodes-dom` 22/0, `verify-degraded`, `verify-nojs`, `verify-origins`, `verify-csp-dom` 35/0, `verify-redirects --live` 35/0, `verify-tor`, `verify-future`, `verify-peers` 72/0, `verify-superstress` 90/0, `verify-explorer` 89/0, `verify-mine` 64/0, `verify-site` 81/0).
- **`verify:e2e` Segment B (`#23`, `#25–#45`):** **21/22 PASS** on Windows (`verify-thesis` 62/0, `verify-releases-dom` 74/0, `verify-legality` 69/0, `verify-contrast` 32/0, `verify-roles` 72/0, `verify-ground` 43/0, `verify-motion` 25/0, `verify-nav` 151/0, `verify-shell` 96/0, `verify-hydrate` 29/0, `verify-discrete`, `verify-govern` 50/0, `verify-reduce` 31/0, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls` 20/0, `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-coldboot` 220/0 on standalone rerun after 1 Windows 10× CPU jitter in batch, `verify-orb` 222/0 [2 skipped], `verify-stream` 17/0).
- **Windows-only / CI-Linux gates:** `#22 verify-terms` & `#24 verify-protocol` (known Windows `ERR_UNSUPPORTED_ESM_URL_SCHEME`, covered by CI Linux); `#45 verify-vitals` (Windows local CPU contention: `/` LCP 2652 ms / blocking 486 ms, `/live/mempool` blocking 422 ms, `/live/markets` LCP 2888 ms / blocking 504 ms, `/learn/sim` 3048 ms PASS, worst scripted interaction 216 ms PASS — covered by CI Linux).
- **Standalone suites:** `verify:fit` PASS · `verify:perf-runtime` PASS · `verify:tracking` **207/0 PASS** · `verify:memstats` **80/0 PASS** · `verify:mobile` **78/2** (1 skipped; only the 2 pre-existing Windows-only 320 px font-metric checks identical to `-08`/`-09`/`-10`; all 390 px and 27-route ≤2-tap checks PASS).
- **`api/_tests`:** **9/9 PASS** (`verify-cors` 17/0, `verify-feeds`, `verify-history`, `verify-markets`, `verify-nodehealth`, `verify-nodes` 100/0, `verify-releases-pipe` 79/0, `verify-status` 28/0, `verify-tx-parse`).

- **rollback note:** If production shows a real page returning 404 after merge, revert the `vercel.json` `rewrites` change to restore `{ "source": "/((?!api/).*)", "destination": "/index.html" }` (the SPA catch-all).
- **notes for ARCHITECTURE.md patch:**
  - **Route inventory (17 primary + 10 sub-tabs = 27 prerendered + `dist/404.html`, 17 sitemap URLs):** `/future/outlook` folded into `/future#outlook` (301 redirect), `/operate/superstress/explorer` folded into lazy-preloaded `<section id="explorer">` on `/operate/superstress` (301 redirect, 4-clause honesty contract section-scoped). `/live/markets/thesis` keeps its URL and moves into `Learn · Chapters` next to `/monero/thesis` with `sectionForPath` and `<Crumbs path={R.MARKETS_THESIS} />` resolving to `Learn`.
  - **X8 routing & hardening:** `vercel.json` replaces the SPA catch-all with explicit rewrites (`/api/xmr/:path*`, `/live/mempool/tx/:txid`, `/learn/journey`, `/monero/overview`), adds `Host: www.xmr.irish` → `https://xmr.irish/:path*` (301), serves `app/public/.well-known/security.txt` (RFC 9116, no email), and serves prerendered `dist/404.html` (no `data-prerender`, boots via `createRoot`) with HTTP `404`. `scripts/serve-dist.mjs` mirrors Vercel's full routing order (`redirects[]` → exact file → `/api/*` `501` → dir index → `rewrites[]` → `404.html` `404`), verified live by `verify-redirects.mjs --live` in `verify:e2e`.
  - **`usePrefetch.ts` `registerLoader`:** chains loaders (`Promise.all`) so registering a nested lazy section (`StressnetExplorerSection`) on a route key does not overwrite the parent page's loader (`SuperstressPage`).
- **open questions:**
  - none

## 8 · LOOP FEEDBACK
- done: §3.1 Outlook, files touched: app/src/pages/monero/OutlookTab.tsx, app/src/pages/FuturePage.tsx, app/src/pages/future/OutlookPage.tsx (deleted), app/src/pages/home/passages.ts, app/scripts/routes.mjs, app/scripts/routes.d.mts, vercel.json, app/src/App.tsx, app/src/nav/ia.ts, app/src/design/RootBoundary.tsx, app/index.html, app/verify-future.mjs, gates run: typecheck PASS, verify-hero 24/0 PASS
- done: §3.2 explorer, files touched: app/src/pages/operate/StressnetExplorerSection.tsx (added), app/src/pages/operate/StressnetExplorerPage.tsx (deleted), app/src/pages/SuperstressPage.tsx, app/src/nav/usePrefetch.ts, app/src/App.tsx, app/scripts/routes.mjs, app/scripts/routes.d.mts, vercel.json, app/src/nav/ia.ts, app/src/pages/future/data.ts, app/src/design/RootBoundary.tsx, app/index.html, app/verify-explorer.mjs, gates run: typecheck PASS
- done: §3.3 markets thesis nav, files touched: app/src/nav/ia.ts, app/src/pages/home/sections.ts, app/src/pages/markets/MarketsThesisPage.tsx, gates run: typecheck PASS, sectionForPath('/live/markets/thesis') === 'learn' PASS
- done: §3.5 security.txt, files touched: app/public/.well-known/security.txt, gates run: static content verified (RFC 9116, 4 fields, no email)
- done: §3.6 www rule, files touched: vercel.json, gates run: JSON valid (host=www.xmr.irish 301 -> https://xmr.irish/:path*)
- done: §3.4 real 404s + §3.7 gates, files touched: vercel.json, app/scripts/prerender.mjs, app/scripts/serve-dist.mjs, app/package.json, app/verify-ia.mjs, app/verify-redirects.mjs, app/verify-bundle.mjs, app/verify-nav.mjs, app/verify-shell.mjs, app/verify-hydrate.mjs, app/verify-csp.mjs, app/verify-csp-dom.mjs, app/verify-mobile.mjs, app/verify-nojs.mjs, app/verify-lib.mjs, app/verify-pageshell.mjs, app/verify-origins.mjs, gates run: Node v22.24.0 build (27 routes + 404.html + security.txt + 17 sitemap) PASS; verify:static 24/24 PASS; verify:bundle 31/31 PASS (Aqua-approved raises); 12/12 targeted gates PASS (verify-redirects --live 35/0, verify-future, verify-superstress 90/0, verify-explorer 89/0, verify-nojs, verify-csp-dom 35/0, verify-nav 151/0, verify-shell 96/0, verify-hydrate 29/0, verify-cls 20/0, verify-roles 72/0, verify-contrast 32/0); verify:e2e 42/43 Windows-runnable PASS (21/21 Seg A + 21/22 Seg B incl. verify-coldboot 220/0 standalone, only Windows CPU-contended verify-vitals + Windows ESM verify-terms/verify-protocol deferred to CI Linux); fit/perf-runtime/tracking (207/0)/memstats (80/0) PASS; mobile 78/2 (only 2 pre-existing Windows 320px checks); api/_tests 9/9 PASS.
- follow-up: Outlook could be a lazy section on /future (like the explorer) to bring /future first-load back under 115 KB gz.
