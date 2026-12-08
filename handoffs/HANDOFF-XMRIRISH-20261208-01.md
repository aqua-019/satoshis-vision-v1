---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261208-01
branch: fix/audit-high-impact
status: in_progress
archived: false
written_by: carbon
owner: carbon
---

# HANDOFF — High-impact audit fixes: Tor canvas hardening, nav/dropdown overhaul, and Classic mainnet explorer

## 1 · GOAL
On `fix/audit-high-impact` (PR `#215`), xmr.irish renders both generative ASCII fields (`ColdBoot` wordmark and `/about/site` clover) from deterministic vector/analytical geometry with zero `getImageData()` canvas readbacks under Tor Browser letterboxed/RFP protection; parses coinbase and pre-2017 `version === 1` non-RingCT transactions without emitting any `"amount"` keys while serving real historical block rewards and consensus pre-tail + tail emission figures under bounded API concurrency and cache caps; prerenders all 29 primary and `/monero/:tab` + `/learn/:tab` sub-routes for JS-off visitors without Node-version-dependent `.ts` imports in `prerender.mjs`; upgrades global navigation with 16 canonical 301 redirects (adding `/live`, `/operate`, `/about`), Vite lazy-chunk prefetching, touch/keyboard/active-leaf dropdowns, and `⌘K` row-typing plus 64-hex/height direct lookup; and hardens the Classic mainnet explorer with deduplicated `txStore` polling, block-hash search pivoting, `?block=` URL sync, overdue countdown formatting, and lazy transaction/block inspectors — all within existing bundle budgets and with zero out-of-scope file compaction.

## 2 · CONTEXT
- Base commit on `main`: `1a9346e` (merge of PR `#214`).
- Audit & review lineage: three-track high-impact codebase audit (`Track 1` Tor & data integrity, `Track 2` navigation & dropdown overhaul, `Track 3` Classic mainnet explorer), reviewed by Aqua/Claude Opus prior to PR `#215`, plus GitHub Actions Run `#342` (`2ec4839`) diagnosis:
  - `verify-tiers.mjs`: failed because `app/src/data/xmrirish-feed.ts` had been compacted outside scope, removing `{ pushHash: true }` and the `CHAIN tier` anchor comment; restored verbatim to `1a9346e`.
  - `verify-govern.mjs`: failed 1 of 50 source assertions because `DetailShell` in `app/src/mempool/tx-detail.tsx` wrote `{waiting ? (showPending ? (` instead of `{showPending ? (`; fixed via `{waiting ? <>{showPending ? (`.
  - `verify-mobile.mjs`: failed `§10i` (`14 rows` vs hardcoded `18`) after removing 4 duplicate `?range=7D/30D/90D/1Y` rows from `Live -> Markets` in `app/src/nav/ia.ts`; updated `§10i` to derive `liveRows` from `IA[0].cols`.
  - Eleven files (`xmrirish-feed.ts`, `ArtBackground.tsx`, `DesignPanel.tsx`, `ThemeToggle.tsx`, `primitives.tsx`, `HomePage.tsx`, `BottomTabBar.tsx`, `NetRail.tsx`, `RootBoundary.tsx`, `AppShell.tsx`, `useRouteChrome.ts`) are restored verbatim to `1a9346e` per AQUA STACK v5 §5, and the Suspense loading shell is deferred to v7's persistent layout route (accepted by Aqua).
- Relevant files:
  - Track 1: `api/xmr.js`, `api/coingecko.js`, `api/_tests/verify-tx-parse.mjs`, `app/src/coldboot/ColdBoot.tsx`, `app/src/coldboot/field.ts`, `app/src/pages/about/cloverField.ts`, `app/src/pages/monero/MoneroTabs.tsx`, `app/src/pages/_education/EduTabs.tsx`, `app/src/entry-ssr.tsx`, `app/scripts/prerender.mjs`.
  - Track 2: `vercel.json`, `app/scripts/routes.mjs`, `app/src/App.tsx`, `app/src/layout/NavTop.tsx`, `app/src/layout/Footer.tsx`, `app/src/nav/ia.ts`, `app/src/nav/usePrefetch.ts`, `app/src/nav/CommandPalette.tsx`, `app/src/design/useViewTransitionNavigate.ts`, `app/src/styles.css`.
  - Track 3: `app/src/mempool/classic.tsx`, `app/src/mempool/detail-map.ts`, `app/src/mempool/live-detail.ts`, `app/src/mempool/mem-stats.tsx`, `app/src/mempool/mempool-shared.tsx`, `app/src/mempool/tx-detail.tsx`, `app/verify-txdetail.mjs`.
  - Gates & config: `app/verify-ia.mjs`, `app/verify-redirects.mjs`, `app/verify-nav.mjs`, `app/verify-mobile.mjs`, `app/verify-lib.mjs`, `app/verify-prng.mjs`, `app/verify-resilience.mjs`, `app/scripts/serve-dist.mjs`, `app/tsconfig.json`, `app/src/data/siteVersion.ts`.

## 3 · SCOPE
IN:
- Track 1 Tor & data integrity fixes (`getImageData` elimination in `field.ts`, `ColdBoot.tsx`, `cloverField.ts`; coinbase + pre-2017 `version === 1` tx parsing, historical block rewards, consensus emission schedule, and request/cache caps in `api/xmr.js` and `api/coingecko.js`; `<Link>` sub-tabs in `MoneroTabs.tsx` and `EduTabs.tsx`; 29-route Node-agnostic prerendering in `entry-ssr.tsx` and `prerender.mjs`).
- Track 2 navigation, dropdown, prefetch, redirect, command palette, and footer fixes (`routes.mjs`, `vercel.json`, `App.tsx`, `NavTop.tsx`, `Footer.tsx`, `ia.ts`, `usePrefetch.ts`, `CommandPalette.tsx`, `useViewTransitionNavigate.ts`, `styles.css`).
- Track 3 Classic mainnet explorer fixes (`classic.tsx`, `detail-map.ts`, `live-detail.ts`, `mem-stats.tsx`, `mempool-shared.tsx`, `tx-detail.tsx`).
- Deliberate gate updates matching behavioural changes (`api/_tests/verify-tx-parse.mjs`, `app/verify-txdetail.mjs`, `app/verify-ia.mjs`, `app/verify-redirects.mjs`, `app/verify-nav.mjs`, `app/verify-mobile.mjs`) plus cross-platform Windows path/URL compatibility (`app/verify-lib.mjs`, `app/verify-prng.mjs`, `app/verify-resilience.mjs`, `app/scripts/serve-dist.mjs`, `app/tsconfig.json`).
- Release & Loopflow records: `app/src/data/siteVersion.ts` (`SITE_PR = 215`), this retroactive handoff file, and `handoffs/LOG.md` on exit.

OUT (non-goals):
- Any commit directly to `main`.
- Loosening any byte or chunk ceiling in `app/verify-bundle.mjs`.
- Compacting, reformatting, or stripping comments in files outside §3 IN (`app/src/data/xmrirish-feed.ts`, `ArtBackground.tsx`, `DesignPanel.tsx`, `ThemeToggle.tsx`, `primitives.tsx`, `HomePage.tsx`, `BottomTabBar.tsx`, `NetRail.tsx`, `RootBoundary.tsx`, `AppShell.tsx`, `useRouteChrome.ts` remain byte-identical to `1a9346e`).
- Persistent Suspense loading shell (`<AppShell hideRail inert>`): removed and deferred to v7's persistent layout route (accepted by Aqua; Vite lazy-chunk prefetching already warms target route chunks ahead of click, while removing the duplicate `<AppShell>` Suspense fallback avoids cold-load CLS/blocking overhead and leaves `AppShell.tsx` and `useRouteChrome.ts` untouched).
- Two optional follow-ups explicitly held for PR `#216`: the 390px `GLYPHS` `R`/`S` counter-opening refinement in `app/src/coldboot/field.ts` and the `openKeyRef` `ResizeObserver` stabilization in `app/src/layout/NavTop.tsx`.

## 4 · CONSTRAINTS
- Stack: React 18 · Vite 5 · TypeScript strict · Node 22 · mixed CJS/ESM serverless handlers in `api/`.
- Design system: dark glassmorphism · indigofera structural · Monero orange (`--tk-accent`) for XMR data accents only · JetBrains Mono · SVG icons only · zero emoji in UI.
- New dependencies: none (`app/package.json` and `app/package-lock.json` untouched).
- Do not touch: `main`, `app/verify-bundle.mjs` ceilings, `.github/workflows/ci.yml`, `CLAUDE.md` AQUA stack block.
- Push policy: commit locally on `fix/audit-high-impact`; push to `origin` **only** after Aqua's explicit go-ahead.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
- [x] `npm run typecheck` exits 0
- [x] `npm run build` exits 0 and prerenders 29 routes (19 primary + 10 sub-tabs)
- [x] `npm run verify:bundle` exits 0 (`33 passed · 0 failed`, zero ceilings raised) and `npm run verify:report` exits 0
- [x] Offline gates exit 0: `verify-tiers.mjs`, `verify-cbpending.mjs`, all 8 `../api/_tests/verify-*.mjs` suites, `verify-stale.mjs`, `verify-confirmations.mjs`, `verify-txdetail.mjs`, `verify-feedcache.mjs`
- [x] `npm run verify:static` (all 22 static gates) exits 0
- [x] Zero `getImageData(` calls in `app/src/coldboot/` and `app/src/pages/about/cloverField.ts`
- [x] Out-of-scope files (`xmrirish-feed.ts`, `ArtBackground.tsx`, `DesignPanel.tsx`, `ThemeToggle.tsx`, `primitives.tsx`, `HomePage.tsx`, `BottomTabBar.tsx`, `NetRail.tsx`, `RootBoundary.tsx`, `AppShell.tsx`, `useRouteChrome.ts`) have zero diff against `1a9346e`
- [x] All 41 `verify:e2e` browser gates run against `scripts/serve-dist.mjs`, with any local Windows/timing variance paired and port-swapped against an isolated build of `1a9346e`
- [x] All 5 standalone browser hardening gates run (`verify:fit`, `verify:mobile`, `verify:perf-runtime`, `verify:tracking`, `verify:memstats`)
- [ ] PR `#215` updated on `origin/fix/audit-high-impact` (after Aqua go-ahead) and all GitHub Actions + Vercel preview checks conclude green; `handoffs/LOG.md` exit line appended at write-back

## 6 · VERIFY COMMANDS

```bash
cd app
npm run typecheck
npm run build
npm run verify:bundle
npm run verify:report
node verify-tiers.mjs
node verify-cbpending.mjs
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
node verify-stale.mjs && node verify-confirmations.mjs && node verify-txdetail.mjs && node verify-feedcache.mjs
npm run verify:static
node scripts/serve-dist.mjs &
npm run wait-preview
npm run verify:e2e
npm run verify:fit
npm run verify:mobile
npm run verify:perf-runtime
npm run verify:tracking
npm run verify:memstats
```

## 7 · REPORT  — claude code fills this on exit, completely
status: in_progress (all local gates verified and committed on `fix/audit-high-impact`; awaiting Aqua go-ahead to push and CI green on PR `#215`)
archived-closed:
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/215
commits: `2ec4839` v6 · #215 — Tor canvas hardening, nav/dropdown overhaul, Classic explorer upgrade · follow-up fix commit carrying CI fixes, 11 out-of-scope restorations to `1a9346e`, and this handoff
deps added: none (`app/package.json` and `app/package-lock.json` byte-identical to `1a9346e`)
deviations from spec: Suspense loading shell (`<AppShell hideRail inert>`) removed from `App.tsx` and deferred to v7's persistent layout route (accepted by Aqua).
scope sweep: 38 paths diffed against `1a9346e` (37 code/gate/config paths + this handoff), all inside `§3 IN`; 11 files touched in `2ec4839` outside `§3 IN` (`xmrirish-feed.ts`, `ArtBackground.tsx`, `DesignPanel.tsx`, `ThemeToggle.tsx`, `primitives.tsx`, `HomePage.tsx`, `BottomTabBar.tsx`, `NetRail.tsx`, `RootBoundary.tsx`, `AppShell.tsx`, `useRouteChrome.ts`) restored verbatim (`0` diff against `1a9346e`).
notes for ARCHITECTURE.md patch: none (no `ARCHITECTURE.md` in repo).
open questions: two optional items held for PR `#216` per operator instruction (`field.ts` 390px `GLYPHS` `R`/`S` counter-opening tweak; `NavTop.tsx` `openKeyRef` `ResizeObserver` stabilization).

**Bundle budgets (`verify-bundle.mjs` — 33 passed · 0 failed, zero ceilings moved):**
- `eagerJsGz`: `87.16 KB` (`89,254 B <= 96,000 B`, `93%`) · `eagerJsRaw`: `258.43 KB` (`264,635 B <= 280,000 B`, `95%`)
- `cssGz`: `20.62 KB` (`21,112 B <= 21,700 B`, `97%`)
- `lazyJsRaw`: `1038.69 KB` (`1,063,623 B <= 1,064,000 B`, `100%`) · `totalJsRaw`: `1297.13 KB` (`1,328,258 B <= 1,329,000 B`, `100%`)
- Tightest routes: `/live/markets/thesis` `95,974 B <= 96,000 B`, `/operate/node` `91,825 B <= 92,000 B`, `/about/sources` `97,752 B <= 98,000 B`, `/monero` `114,485 B <= 115,000 B`, chunks `80` within `76±4`.

**Offline + static gates executed (all 19 CI commands, all exit 0):**
1. `npm run typecheck` — exit 0
2. `npm run build` — exit 0 (`prerendered 29 routes: 19 primary + 10 sub-tabs`, `generated sitemap.xml + robots.txt for 19 routes`)
3. `npm run verify:bundle` — exit 0 (`33 passed · 0 fixtured · 0 skipped · 0 failed`)
4. `npm run verify:report` — exit 0 (`wrote .perf/bundle-report.{html,md,json}`)
5. `node verify-tiers.mjs` — exit 0 (`all assertions passed`)
6. `node verify-cbpending.mjs` — exit 0 (`27 passed · 0 fixtured · 0 skipped · 0 failed`)
7. `node ../api/_tests/verify-nodehealth.mjs` — exit 0 (`all assertions passed`)
8. `node ../api/_tests/verify-tx-parse.mjs` — exit 0 (`All checks passed`)
9. `node ../api/_tests/verify-feeds.mjs` — exit 0 (`All checks passed`)
10. `node ../api/_tests/verify-releases-pipe.mjs` — exit 0 (`79 passed · 0 fixtured · 0 skipped · 0 failed`)
11. `node ../api/_tests/verify-markets.mjs` — exit 0 (`All checks passed`)
12. `node ../api/_tests/verify-status.mjs` — exit 0 (`28 passed · 6 fixtured · 0 skipped · 0 failed`)
13. `node ../api/_tests/verify-nodes.mjs` — exit 0 (`101 passed · 12 fixtured · 1 skipped · 0 failed`)
14. `node ../api/_tests/verify-history.mjs` — exit 0 (`all assertions passed`)
15. `node verify-stale.mjs` — exit 0 (`all assertions passed`)
16. `node verify-confirmations.mjs` — exit 0 (`ALL CONFIRMATION ASSERTIONS PASSED`)
17. `node verify-txdetail.mjs` — exit 0 (`ALL TX-DETAIL MAPPER ASSERTIONS PASSED`)
18. `node verify-feedcache.mjs` — exit 0 (`all assertions passed`)
19. `npm run verify:static` (22 static gates) — exit 0 (`verify-hero` 24/5/0/0 · `verify-ia` 43/1/0/0 · `verify-redirects` 10/2/0/0 · `verify-chartkit` pass · `verify-bands` 52/0/0/0 · `verify-memshell` pass · `verify-legibility` pass · `verify-sediment` pass · `verify-confirmations` pass · `verify-feedcache` pass · `verify-stale` pass · `verify-txdetail` pass · `verify-multiline` pass · `verify-releases` pass · `verify-origins --static` pass · `verify-prng` 22/0/0/0 · `verify-gpu` 1/0/0/0 · `verify-feedstatus` pass · `verify-provenance` pass · `verify-effects` pass · `verify-resilience` 52/0/0/0 · `verify-cbpending` 27/0/0/0).

**Browser `verify:e2e` (all 41 members executed individually against `scripts/serve-dist.mjs`) + 5 standalone hardening gates:**
- 38 of 41 `verify:e2e` members + 4 of 5 standalone hardening gates exited `0` directly on Windows Chrome (`verify-coldboot-live` 22 · `verify-palette` 50 · `verify-charts` pass · `verify-memviews` pass · `verify-memdetail` pass · `verify-glide` pass · `verify-memphone` 451 · `verify-markets-dom` pass · `verify-nodes-dom` 22 · `verify-degraded` pass · `verify-nojs` pass · `verify-origins` pass · `verify-tor` pass · `verify-future` pass · `verify-peers` 72 · `verify-superstress` 90 · `verify-explorer` 82 under Git Bash `sh.exe` (`cmd.exe` lacked `grep`/`/dev/null`) · `verify-mine` 64 · `verify-site` 81 · `verify-terms` 67 · `verify-thesis` 62 · `verify-legality` 69 · `verify-contrast` 32 · `verify-roles` 72 · `verify-ground` 43 · `verify-motion` 25 · `verify-nav` 129 · `verify-discrete` pass · `verify-govern` 50 · `verify-reduce` 31 · `verify-allreal-dom` pass · `verify-tiers-dom` pass · `verify-cls` 20 · `verify-failure` 18 · `verify-resilience-dom` 29 · `verify-coldboot` 220 standalone (`217/1` mid-chain on documented `390 @10x CPU` throttle flake) · `verify-orb` 222 + 2 skip · `verify-stream` 17 · `verify-fit` pass · `verify-perf` pass · `verify-tracking` 184 · `verify-memstats` 80).
- Remaining 4 Windows-environment differences were each paired against an isolated `git archive` build of `1a9346e` (`main`) served on its own port (and port-swapped for `verify-vitals` across `:4173` / `:4174`):
  - `verify-vitals`: `HEAD` (`:4173` `/` `3032/321`, `/live/mempool` `4220/187`, `/live/markets` `4852/385`, `/learn/sim` `5184/304`; `:4174` `3084/334`, `4444/319`, `4912/405`, `5132/259`; in-chain `15 passed · 2 skipped · 2 failed`) vs `BASE 1a9346e` (`:4174` `/` `4176/365`, `/live/mempool` `4372/207`, `/live/markets` `4968/374`, `/learn/sim` `5224/295`; `:4173` `4144/403`, `4408/237`, `4836/365`, `5208/286`) — `HEAD` equal or faster on shared metrics.
  - `verify-protocol` (`61 passed · 1 failed` at `320px`) & `verify-mobile` (`74 passed · 1 skipped · 2 failed` at `320px`, with `§10h` and `§10i` `14 === 14` green): `BASE 1a9346e` on `:4173` reproduces the identical `61 passed · 1 failed` and `div right=326 > 320` on all 17 routes (Windows Segoe UI Symbol `⌘` glyph width in untouched `DesignPanel.tsx`; green on `ubuntu-24.04` in Run `#342`).
  - `verify-releases-dom` (`73 passed · 1 failed` on `§10` `CLS 0.15129`): `BASE 1a9346e` on `:4173` (confirmed serving `"v6 · #214"`) reproduces the identical `73 passed · 1 failed` (`CLS 0.15190`); green on `ubuntu-24.04` in Run `#342`.

**Commands not run on this turn:**
- `npm ci` (ran at branch setup; `app/package.json` and `app/package-lock.json` have zero diff against `1a9346e`).
- Non-CI / orphaned scripts (`verify:pageshell`, `verify:shots`, `verify:mem:perf`, `verify:perf-classic`, and the 6 historical unwired orphan `verify-*.mjs` files).

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it
- 2026-12-08 · RETROACTIVE RECORD: PR `#215` initially opened (`2ec4839`) without authoring `handoffs/HANDOFF-XMRIRISH-20261208-01.md` first and without running the standalone `verify-tiers.mjs`, `verify-govern.mjs`, and `verify-mobile.mjs` steps locally. Authored retroactively in the fix commit per AQUA STACK v5 §1, with eleven files restored verbatim to `1a9346e` per §5.
- 2026-12-08 · DEFERRED (accepted by Aqua): Suspense loading shell (`<AppShell hideRail inert>`) removed from `App.tsx` and deferred to v7's persistent layout route. Mounting a second `<AppShell>` inside `<React.Suspense>` introduced on-screen footer layout shift (`0.0126 > 0.005` in `verify-cls`) and post-FCP blocking overhead on cold Slow-4G loads, whereas v7's persistent outer layout route keeps chrome mounted once across route swaps without remounting.
