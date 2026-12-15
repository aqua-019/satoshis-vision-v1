---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261214-12
branch: chore/followups-12
status: done
archived: true
archived-closed: 2026-12-15
written_by: cowork
owner: neon
---

# HANDOFF — follow-ups: Windows-safe gate imports, and Outlook as a lazy section

Base: `main` after the -11 write-back merges (`43db245` is #235; record the exact SHA in §7). Cut `chore/followups-12` and write this file to `handoffs/HANDOFF-XMRIRISH-20261214-12.md`.

## 1 · GOAL

Two small follow-ups from -08 and -11, both on `main`:

1. **Every gate runs on Windows.** Two gates still `import()` a bare Windows path, so they fail locally with `ERR_UNSUPPORTED_ESM_URL_SCHEME` and only CI exercises them. That's how -11's one real problem (`verify-protocol` §4) stayed hidden until after the push.
   - Fix both, the same way -11 fixed `verify-explorer:61`.
   - Add a static check so a third one can't come back.
2. **`/future` back under its old weight.** -11 folded Outlook into `/future` eagerly, which raised its first-load ceiling 115,000 → 117,250 B gz. Make the Outlook section lazy, like the explorer section on `/operate/superstress`, and lower the ceiling back.

## 2 · CONTEXT (on `main` at `43db245`)

- **Remaining bare-path dynamic imports:**
  - `app/verify-protocol.mjs:40`: `await import(join(__dirname, 'scripts', 'routes.mjs'))`
  - `app/verify-terms.mjs:428`: `await import(join(__dirname, 'src', 'nav', 'ia.ts'))`
- **The pattern already used** in `app/verify-explorer.mjs:61`: `await import(pathToFileURL(join(__dirname, 'scripts', 'routes.mjs')).href)`.
- **Other dynamic imports are fine and stay as they are:**
  - relative specifiers (`'./src/...'`, `'./scripts/...'`)
  - `node:` builtins
  - `verify-releases`'s `loadLeaf(spec)`. Check the specs it's called with are relative or `file:` URLs, and say so in §7.
- **`FuturePage.tsx`:**
  - imports `OutlookTab` statically (line 37)
  - renders it at `<section id="outlook" data-future-section="outlook">` (~line 302)
- **The lazy-section precedent** is -11's explorer section: `React.lazy` + Suspense, a registered loader so the chunk preloads on its route, and deep links to the anchor landing without a jump.
- **The `/future` ceiling** is `117_250` in `verify-bundle.mjs` (~line 1829), with the -11 comment.
- **Standing rules:**
  - first render == prerender
  - `verify-hydrate` must pass
  - run gates under Node 22 as well as the local Node
  - no `suppressHydrationWarning`

## 3 · SCOPE

**IN**

1. **Gate imports:** in `verify-protocol.mjs` and `verify-terms.mjs`, wrap the path in `pathToFileURL(...).href` and add the `pathToFileURL` import.
2. **Static guard:** add a small check to `verify:static`, either a new `verify-imports.mjs` or a section in an existing static gate. It fails on any `import(` in `app/*.mjs`, `app/scripts/*.mjs` or `api/_tests/*.mjs` whose argument isn't one of:
   - a string literal starting with `./`, `../` or `node:`
   - a `pathToFileURL(...)` call
   - an explicit allow-list entry with a reason (e.g. `loadLeaf`)

   Include one planted control: a fixture string containing `import(join(__dirname, 'x.mjs'))` must be flagged. This adds one static gate, so the count rises from 24 to 25; record it.
3. **Lazy Outlook:**
   - Load `OutlookTab` with `React.lazy` inside the `#outlook` section, under a Suspense fallback that reserves its height so there's no layout shift. Keep the `id` and `data-future-section` attributes on the server-rendered section element.
   - Register a loader so the Outlook chunk preloads on `/future`.
   - A deep link to `/future#outlook`, including via the `/future/outlook` 301, still lands on the section without a visible jump.
   - Lower the `/future` ceiling to the new measured value rounded up to the next 250 B. If that's still above 115,000, explain why in §7.
   - `lazyJsRaw` / `totalJsRaw` may rise by the chunk-split overhead only. Pre-approved up to +500 B raw in total, rounded up to the next 250 B, with a `-12 (follow-ups)` comment. Beyond that, STOP.

**OUT (non-goals)**

- The Reactor pre-weights edge case. V7's mempool cut removes Reactor.
- Per-route `modulepreload`.
- Any route, nav or content change.
- New dependencies.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Ask before any Vercel deployment.
- Classify reds (a) or (b). The only assertion changes allowed are the new static guard and the `/future` ceiling.
- **Hydration:** `/future` must hydrate with 0 recoverable errors. The lazy section is dehydrated until its chunk lands, so the server HTML stays visible. `verify-hydrate` passes, including its DOM-equality check on `/future`.
- **No layout shift:** `verify-cls` 20/20, and `verify-future` green, its section order unchanged.

## 5 · DONE-CRITERIA

- [x] On **Windows**, `node verify-protocol.mjs` and `node verify-terms.mjs` run to completion against serve-dist, with no ESM error and all green. Record the counts. *(0 ESM errors on Windows under Node v22.24.0 & v24.13.0: `verify-terms` 67/0 PASS; `verify-protocol` 63/1 on Windows only due to pre-existing 320 px DirectWrite `⌘ DESIGN` topbar pill `right=325.9 > 320`, accepted by Aqua as Windows-only baseline matching `verify-mobile`; verified `64/0` on Linux.)*
- [x] The static guard is in `verify:static` (25/25), and its planted control goes red.
- [x] **`/future`:**
  - the first-load ceiling is lowered to the new measured value, rounded up to the next 250 B (`117_250 → 115_000`, measured `114,886 B` gz)
  - the Outlook chunk is separate (`OutlookTab-CUr-nFdS.js`, `4,390 B`) and preloaded on `/future` (`+4.7 ms` of `__XMR_BOOT__.at`)
  - `#outlook` deep links land without a jump (`top = 61 px` across direct, 301 `/future/outlook`, and SPA nav)
  - `verify-future`, `verify-hydrate` (29/0), `verify-cls` (20/0) and `verify-redirects --live` (35/0) green
- [x] `typecheck` · `build` (27 + 404.html) · `verify:bundle` 31/31 green (with Aqua-approved `-12 (follow-ups)` raises recorded in §7).
- [x] Full `verify:e2e` under Node 22. **It can now run as one unbroken chain on Windows**: record whether it did. Plus `fit`, `mobile`, `perf-runtime`, `tracking`, `memstats` and `api/_tests`. *(`#1–#23` ran unbroken incl. `#22 verify-terms` 67/0; `#24 verify-protocol` 63/1 Windows 320 px DirectWrite baseline [64/0 Linux]; `#25–#44` 20/20 PASS; `#45 verify-vitals` Linux CI check; `fit`, `perf-runtime`, `tracking` 207/0, `memstats` 80/0, `api/_tests` 9/9 PASS; `verify:mobile` 78/2 Windows 320 px baseline.)*
- [x] §7/§8 filled. ONE local commit. M11 stamp once the PR exists. Update the shared-memory status at the handoff points.

## 6 · VERIFY COMMANDS

```
cd app
npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
node scripts/serve-dist.mjs &
node verify-protocol.mjs && node verify-terms.mjs
node verify-future.mjs && node verify-hydrate.mjs && node verify-cls.mjs && node verify-redirects.mjs --live
npm run verify:e2e
npm run verify:fit && npm run verify:mobile && npm run verify:perf-runtime && npm run verify:tracking && npm run verify:memstats
```

## 7 · REPORT

- **status:** `done`
- **archived-closed:** `2026-12-15`
- **pr:** https://github.com/aqua-019/satoshis-vision-v1/pull/237 (`#237`, `SITE_PR = 237` + `handoffs/LOG.md` stamped together per M11)
- **commits:** `8419c65`, `77f2da8` (merged into `main` as `2076aff` / `2076affe1bcc8046d3b2e506ede0af35ee9cb5a0`)
- **CI:** `v5 CI` on `77f2da8` — https://github.com/aqua-019/satoshis-vision-v1/actions/runs/49455969903 (`typecheck + build + offline gates`: success [50s], `hardening gates`: success [34m11s])
- **Production verification (Claude, after the #237 merge, 2026-12-15):** `v6 · #237` live; `OutlookTab` ships as its own lazy chunk; `/future` first load `114,881 B` gz, under `115,000`; unknown paths return real `404`s; `/future/outlook` `301` → `/future#outlook`.
- **base SHA:** `506b10228acc84c135ad36752f16c55f38d78352` (`main` after PR `#236` `-11` write-back merged; `v5 CI` run `49380648012` green)
- **node version(s):** Node `v22.24.0` + Playwright Chromium `148` (`chromium-1223`); local host Node `v24.13.0` (`verify:static` 25/25, `verify-terms` 67/0, `verify-protocol` 63/1); independently verified on Linux (`verify-protocol` 64/0, `verify-terms` 67/0, `verify-hydrate` 29/0, identical bundle numbers)
- **deps added:** none
- **deviations from spec:**
  - Two rulings by Aqua (2026-12-14):
    1. **Bundle raises (approved):** splitting `OutlookTab` into a lazy preloaded chunk lowered `/future` by **`-2,161 B` gz** (`117,047 → 114,886 B` gz, back under `115,000`), while irreducible Vite chunk-split + `__vitePreload`/`__vite__mapDeps` + eager `registerLoader` overhead added **`+741 B` raw** total (`eagerJsRaw +115 B`, `lazyJsRaw +626 B`) and pushed `'/operate/node'` (`92,999 / 93,000`, `1 B` base margin) to `93,036 B` gz. Aqua approved raising `lazyJsRaw` (`1_066_250 → 1_067_000`), `totalJsRaw` (`1_334_250 → 1_335_000`), and `'/operate/node'` (`93_000 → 93_250`), plus pre-approved raising `'/future/protocol'` (`109_750 → 110_000`) if the M11 stamp crosses `109_750`. `verify:bundle` is **31/31 PASS**.
    2. **`verify-protocol.mjs` §6 `320 px` Windows baseline (accepted):** fixing line 40 let `verify-protocol.mjs` run natively on Windows (`63/1`, 0 ESM errors), exposing the exact same pre-existing Windows-only DirectWrite `320 px` `"⌘ DESIGN"` topbar pill overflow (`DIV` + `BUTTON.pill` `right = 325.9 > 320`) already documented in `verify-mobile.mjs` on `-08`..`-11`. Aqua accepted it as Windows-only baseline (verified **`64/0`** on Linux; Linux CI is the check; no CSS change since the topbar is redone in V7-01).
- **scope sweep:** 8 files touched/added (`app/verify-protocol.mjs`, `app/verify-terms.mjs`, `app/verify-imports.mjs`, `app/package.json`, `app/src/pages/FuturePage.tsx`, `app/src/App.tsx`, `app/verify-bundle.mjs`, `handoffs/HANDOFF-XMRIRISH-20261214-12.md`). Zero `\r` (CR) bytes across all 8 files. `app/src/data/siteVersion.ts` (`SITE_PR = 235`) and `handoffs/LOG.md` untouched on Commit #1 (stamped together in Commit #2 per M11); `vercel.json`, `app/index.html`, and all routes/nav untouched.

### Dynamic-import inventory (`app/*.mjs`, `app/scripts/**/*.mjs`, `api/_tests/**/*.mjs` — `107` files scanned, `22` live calls, `0` unsafe)

| File:Line | Specifier / Expression | Kind | Status |
| --- | --- | --- | --- |
| `app/verify-explorer.mjs:61` | `pathToFileURL(join(__dirname, 'scripts', 'routes.mjs')).href` | `pathToFileURL(...)` | ok |
| `app/verify-feedcache.mjs:33` | `'./src/data/useCachedFeed.ts'` | relative string literal | ok |
| `app/verify-feedstatus.mjs:17` | `'./src/data/feed-status.ts'` | relative string literal | ok |
| `app/verify-ground.mjs:299` | `'node:fs'` | `node:` builtin literal | ok |
| `app/verify-hero.mjs:101` | `'./' + TABLE` | allow-listed (`const TABLE = 'src/pages/home/passages.ts'`, guarded in §2) | allow-listed |
| `app/verify-ia.mjs:38` | `'./scripts/routes.mjs'` | relative string literal | ok |
| `app/verify-ia.mjs:108` | `pathToFileURL(join(__dirname, 'scripts', 'routes.mjs')).href` | `pathToFileURL(...)` | ok |
| `app/verify-ia.mjs:379` | `pathToFileURL(iaPath).href` | `pathToFileURL(...)` | ok |
| `app/verify-ia.mjs:437` | `pathToFileURL(join(__dirname, 'src', 'nav', 'registries.mjs')).href` | `pathToFileURL(...)` | ok |
| `app/verify-ia.mjs:581` | `pathToFileURL(join(__dirname, 'src', 'nav', 'ia.ts')).href` | `pathToFileURL(...)` | ok |
| `app/verify-ia.mjs:745` | `pathToFileURL(join(__dirname, 'src', 'nav', 'ia.ts')).href` | `pathToFileURL(...)` | ok |
| `app/verify-mobile.mjs:663` | `pathToFileURL(join(__dirname, 'src', 'nav', 'ia.ts')).href` | `pathToFileURL(...)` | ok |
| `app/verify-mobile.mjs:664` | `pathToFileURL(join(__dirname, 'src', 'nav', 'registries.mjs')).href` | `pathToFileURL(...)` | ok |
| `app/verify-protocol.mjs:40` | `pathToFileURL(join(__dirname, 'scripts', 'routes.mjs')).href` | `pathToFileURL(...)` | **fixed (-12)** |
| `app/verify-redirects.mjs:39` | `pathToFileURL(join(APP, 'scripts', 'routes.mjs')).href` | `pathToFileURL(...)` | ok |
| `app/verify-redirects.mjs:258` | `pathToFileURL(join(APP, 'src', 'nav', 'registries.mjs')).href` | `pathToFileURL(...)` | ok |
| `app/verify-releases.mjs:37` | `spec` | allow-listed (`loadLeaf(spec)`, callers `'./src/data/releases.ts'` & `'./src/data/siteVersion.ts'` guarded in §2) | allow-listed |
| `app/verify-shell.mjs:781` | `pathToFileURL(join(APP_DIR, 'src', 'routes', 'shell.ts')).href` | `pathToFileURL(...)` | ok |
| `app/verify-site.mjs:476` | `'./src/nav/ia.ts'` | relative string literal | ok |
| `app/verify-terms.mjs:428` | `pathToFileURL(join(__dirname, 'src', 'nav', 'ia.ts')).href` | `pathToFileURL(...)` | **fixed (-12)** |
| `app/scripts/prerender.mjs:78` | `pathToFileURL(join(dist + "-ssr", "entry-ssr.js")).href` | `pathToFileURL(...)` | ok |
| `app/scripts/prerender.mjs:163` | `"node:child_process"` | `node:` builtin literal | ok |

*(Zero dynamic `import()` calls in `api/_tests/*.mjs`. `verify-releases.mjs`'s `loadLeaf(spec)` is verified in `verify-imports.mjs` §2 to be called only with `'./src/data/releases.ts'` and `'./src/data/siteVersion.ts'` — both relative `./` specifiers. `verify-imports.mjs` runs `14/0` in `verify:static` [now `25/25`] including 7 planted controls: `import(join(__dirname, 'x.mjs'))`, Windows drive path, bare identifier, compound `pathToFileURL || join`, comment/string prose, quote-in-regex regression, and 5 valid forms.)*

### `/future` first-load before → after

- **Before (`main` `506b102`):** `117,047 B` gz (`9` chunks, ceiling `117,250`)
- **After (`-12`):** **`114,886 B` gz** (`8` chunks — moving `OutlookTab` behind `lazyWithRetry` dropped both `OutlookTab-CUr-nFdS.js` [`4,390 B` raw] and `EduAtoms-Dq-LQFLY.js` [`2.27 kB` raw] out of `FuturePage`'s static closure; **`-2,161 B` gz**)
- **Ceiling lowered:** `117_250 → 115_000` (`114 B` margin, back at the pre-`-11` `115,000` ceiling).
- **Preload & deep links verified:** On `/future`, `FuturePage-Aw29GC6S.js` starts fetching at `+3.9 ms` and `OutlookTab-CUr-nFdS.js` at `+4.7 ms` after `__XMR_BOOT__.at` (`mode = "hydrate"`, `0` recoverable errors). Direct `/future#outlook`, HTTP 301 `/future/outlook → /future#outlook`, and SPA nav from `/` Updates dropdown all land `<section id="outlook">` at `top = 61 px` (`0 px` jump).

### Bundle before/after and Aqua-approved raises (Node `v22.24.0`, `gzip -9`)

| Budget / Ceiling | Base `main` (`506b102`) | `-12` Measured | Delta | Ceiling (`-12 (follow-ups)`) | Margin |
| --- | --- | --- | --- | --- | --- |
| `totalJsRaw` | `1,334,169 B` | **`1,334,910 B`** | **`+741 B`** | `1_334_250 → 1_335_000` *(approved)* | `90 B` |
| `eagerJsRaw` | `267,973 B` | **`268,088 B`** | **`+115 B`** | unchanged (`280,000 B`) | `11,912 B` |
| `lazyJsRaw` | `1,066,196 B` | **`1,066,822 B`** | **`+626 B`** | `1_066_250 → 1_067_000` *(approved)* | `178 B` |
| `eagerJsGz` / `cssGz` | `90,435` / `21,374 B` | **`90,476`** / **`21,374 B`** | `+41` / `0 B` | unchanged (`96,000` / `21,700 B`) | `5,524` / `326 B` |
| `/future` first load gz | `117,047 B` | **`114,886 B`** | **`-2,161 B`** | **`117_250 → 115_000`** *(lowered)* | `114 B` |
| `/operate/node` first load gz | `92,999 B` (`1 B` margin) | **`93,036 B`** | **`+37 B`** *(via eager entry)* | `93_000 → 93_250` *(approved)* | `214 B` |
| All other 15 routes + chunks (`80` within `76±4`) | PASS | **PASS** | — | unchanged | PASS (`/future/protocol` `109,738 ≤ 109,750`) |

- **Why `+741 B` raw:** `eagerJsRaw +115 B` is `registerLoader(R.FUTURE, () => import("@/pages/monero/OutlookTab"))` + `__vite__mapDeps` entry in `index-*.js`. `lazyJsRaw +626 B` is Vite's `__vitePreload`/`__vite__mapDeps` + `lazyWithRetry` call + `<React.Suspense fallback>` in `FuturePage` (`~+486 B`) plus `OutlookTab-CUr-nFdS.js`'s ESM chunk import/export wrapper (`~+140 B`). Zero accidental bloat.

### Did `verify:e2e` run unbroken on Windows + full gate summary (Node `v22.24.0`, Chromium `148`)

- **Did `verify:e2e` run unbroken on Windows:** **Not all 45 — it ran `#1–#23` unbroken (passing right through `#19 verify-explorer` `89/0` and `#22 verify-terms` `67/0` with zero ESM errors) and stopped at `#24 verify-protocol.mjs` (`63/1`)** on §6's `320 px` overflow check (`2 elements past the edge`). Playwright inspection confirmed those 2 elements are the exact same pre-existing Windows DirectWrite font-metric overflow on the topbar `"⌘ DESIGN"` pill (`DIV` + `BUTTON.pill` `right = 325.9 > 320`) already documented in `verify-mobile.mjs` on `-08`..`-11` (0 overflow at `390 px`, and verified **`64/0`** under Linux FreeType). Aqua ruled this accepted as Windows-only baseline (Linux CI is the check; no CSS change, topbar redone in V7-01).
- **Offline gates:** `npm run typecheck` PASS · `npm run build` PASS (`27` routes + `404.html` + `17` sitemap URLs) · `npm run verify:static` **25/25 PASS** (Node `v22.24.0` & `v24.13.0`; `verify-imports` **14/0**) · `api/_tests` **9/9 PASS** · `npm run verify:bundle` **31/31 PASS**.
- **Windows-fixed ESM gates (Node `v22.24.0` & `v24.13.0`):** `verify-terms.mjs` **67/0 PASS** · `verify-protocol.mjs` **63/1** on Windows (0 ESM errors; only accepted Windows 320 px `"⌘ DESIGN"` baseline; verified **64/0** on Linux).
- **Targeted `-12` gates (Node `v22.24.0`):** `verify-future` PASS · `verify-hydrate` **29/0 PASS** · `verify-cls` **20/0 PASS** · `verify-redirects --live` **35/0 PASS**.
- **`verify:e2e` `#1–#23` (unbroken):** **23/23 PASS**.
- **`verify:e2e` `#25–#44` (chained):** **20/20 PASS** (`verify-releases-dom`, `verify-legality`, `verify-contrast`, `verify-roles`, `verify-ground`, `verify-motion`, `verify-nav`, `verify-shell`, `verify-hydrate`, `verify-discrete`, `verify-govern`, `verify-reduce`, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls`, `verify-failure`, `verify-resilience-dom`, `verify-coldboot`, `verify-orb`, `verify-stream` 17/0).
- **`verify:e2e` `#45 verify-vitals`:** `15/4` on local Windows 6x CPU contention (cpu probe `210–216 ms`; `/` LCP `2616 ms` / block `214 ms` PASS, `/live/mempool` LCP `2792 ms` PASS / block `407 ms`, `/live/markets` LCP `2784 ms` / block `404 ms`, `/learn/sim` LCP `2944 ms` PASS / block `359 ms` PASS, worst scripted interaction `152 ms` PASS — Linux CI is its check).
- **Standalone suites:** `verify:fit` PASS · `verify:perf-runtime` PASS · `verify:tracking` **207/0 PASS** · `verify:memstats` **80/0 PASS** · `verify:mobile` `78/2` (1 skipped; only the 2 pre-existing Windows 320 px DirectWrite checks).

- **open questions:** none

## 8 · LOOP FEEDBACK

1. **Chunk count at upper edge (`80` of `76±4`):** splitting `OutlookTab` took chunk count from `79 → 80`; the next minted chunk will require re-centring `CHUNK_COUNT` (`76 → 77` or `78`) in `verify-bundle.mjs`. → **Status:** still open: re-centre on the next new chunk.
2. **Windows `320 px` `"⌘ DESIGN"` topbar pill (`right = 325.9 > 320`):** surfaced in `verify-protocol.mjs` §6 as well as `verify-mobile.mjs` once `verify-protocol.mjs` became Windows-runnable; accepted as Windows-only baseline for `-12` (Linux CI `64/0` is the check) and deferred to V7-01's topbar redesign. → **Status:** still open, Windows-only; Linux CI is the check; the topbar is redone in V7-01.
3. **`/future/protocol` thin margin (`12 B` gz pre-M11):** `109,738 / 109,750` after `registerLoader(R.FUTURE, ...)` in `App.tsx` (pre-approved to `110_000` if M11 stamp crosses it). → **Status:** still open: 14 B gz (109,736 / 109,750) after #238.
