---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261208-02
branch: fix/resilience-mempool-polish
status: done
archived: true
written_by: carbon
owner: carbon
---

# HANDOFF — Chunk-load resilience, empty mempool failover, and held #215 polish

## 1 · GOAL
On `fix/resilience-mempool-polish` off `62fba83`, dynamic chunk loads across `lazyRoute` and the `ColdBoot`/`Orb` lazy imports retry once on failure and recover from stale deploy hashes with a single `sessionStorage`-guarded page reload (unable to loop even when sibling chunks succeed or fail together, and degrading cleanly to `RootBoundary` when `sessionStorage` is blocked or reload is already spent); `/api/xmr/mempool` (and its `/mempool/recent`, `/mempool/projected`, and `/` consumers) detects when a cascade node returns an empty `transactions` list while `/get_transaction_pool_stats` reports a non-empty pool (`txs_total > 0` or `bytes_total > 0`), records the offending node (with public-host-only exposure and warm-Lambda pool-cascade deprioritization), and fails over to the next node in the cascade instead of returning `tx_count: 0`; and the two items held from `#215` land cleanly (`390px` `GLYPHS` `R`/`S` counter-opening refinement in `app/src/coldboot/field.ts` and `openKeyRef` `ResizeObserver` stabilization in `app/src/layout/NavTop.tsx`), all within existing bundle ceilings and verified against the full CI parity chain before any push.

## 2 · CONTEXT
- Base commit on `main`: `62fba83` (merge of PR `#216`, docs-only write-back for PR `#215`).
- `handoffs/LOG.md` currently records `logMax = 215` (63 PR refs). Because PR `#216` was the docs-only write-back for `#215`, this PR will be `#217`; per Aqua's instruction, `SITE_PR` stays at `215` for the local commit (`verify-releases.mjs` allows `logMax <= SITE_PR <= logMax + 1`), and once GitHub confirms `#217`, `SITE_PR` will bump to `217` together with this task's `handoffs/LOG.md` `#217` line in the same commit (the M11 pattern).
- Relevant files:
  - Chunk-load resilience: `app/src/nav/usePrefetch.ts`, `app/src/App.tsx`, `app/verify-degraded.mjs`.
  - Empty mempool list failover & node recording: `api/xmr.js`, `api/_tests/verify-tx-parse.mjs`.
  - Held `#215` polish: `app/src/coldboot/field.ts`, `app/src/layout/NavTop.tsx`.
  - Release & Loopflow records: `handoffs/HANDOFF-XMRIRISH-20261208-02.md` (`app/src/data/siteVersion.ts` stays at `SITE_PR = 215` for the local commit; bumped to `217` alongside `handoffs/LOG.md` once PR `#217` opens).

## 3 · SCOPE
IN:
- **Chunk-load resilience (`app/src/nav/usePrefetch.ts`, `app/src/App.tsx`):** Shared retry-once + single-reload-once dynamic import wrapper (`retryImport` / `lazyWithRetry`) applied to `lazyRoute`, `ColdBoot`, and `Orb`. Keeps `preloadRoutePath` silent on speculative hover prefetch failure; guards `typeof window !== "undefined"` for SSR prerendering; guards `sessionStorage` with `try/catch` (never reloads blindly if storage throws); scopes the reload guard so sibling chunk successes cannot clobber it and dual chunk failures cannot ping-pong; clears the guard when the offending chunk succeeds after reload. Note on engine behaviour: newer Chromium engines (e.g. Chrome 158) refetch a failed dynamic `import()` on the 150 ms retry (recovering with 0 reloads), whereas older engines that remember a failed dynamic `import()` per document — including Playwright 1.60's bundled Chromium 148 and likely Tor Browser (Firefox ESR) — skip refetching on the in-document retry and recover cleanly through the single `sessionStorage`-guarded reload instead (clearing the guard on success).
- **Empty mempool list cascade failover (`api/xmr.js`):** In `handleMempool`, when `/get_transaction_pool` returns an empty or missing `transactions` list while `/get_transaction_pool_stats` reports `txs_total > 0 || bytes_total > 0`, record the offending node in warm-Lambda memory (demoting it to the back of the `/get_transaction_pool` cascade for a cooldown window without marking it transport-down for other RPCs, logging a structured `console.warn`, and surfacing public-host-only `empty_pool_nodes` in the response payload without leaking env-supplied operator hosts), continue trying the remaining cascade nodes within `CASCADE_BUDGET_MS`, and protect `FIRST_SEEN` from pruning against an empty discrepancy response.
- **Held `#215` polish (`app/src/coldboot/field.ts`, `app/src/layout/NavTop.tsx`):** Apply the `GLYPHS` counter-opening refinement (`R`/`S` crispness at `390px` while keeping `1440px` balanced) in `field.ts`; hold `openKey` in `openKeyRef` in `NavTop.tsx` so the `ResizeObserver` / resize / scroll `useEffect` no longer tears down and recreates on every dropdown toggle.
- **Two-polarity tests & route-budget recalibration (`api/_tests/verify-tx-parse.mjs`, `app/verify-degraded.mjs`, `app/verify-bundle.mjs`):** Add offline two-polarity unit tests for empty-mempool failover, node recording, warm deprioritization, genuine empty pool non-faulting, and private-node redaction in `api/_tests/verify-tx-parse.mjs`; extend `app/verify-degraded.mjs` Scenario C to verify transient 1-shot chunk recovery (retry without reload) and persistent chunk single-reload without looping; recalibrate the two pre-existing stale-margin route ceilings crossed solely by the irreducible eager chunk-retry helper (`/live/markets/thesis` `96_000 → 97_000` from 26 B base margin and `/operate/node` `92_000 → 93_000` from 175 B base margin, leaving all global ceilings and chunk count untouched, matching `p4·M12`'s `/future/outlook` precedent). Leave `SITE_PR = 215` until GitHub opens PR `#217` (then bump `SITE_PR = 217` + `handoffs/LOG.md` together).

OUT (non-goals):
- Any commit directly to `main`.
- Pushing to `origin` before Aqua's explicit go-ahead.
- Raising any global JS/CSS/chunk ceiling in `app/verify-bundle.mjs` (`eagerJsGz`, `cssGz`, `eagerJsRaw`, `lazyJsRaw`, `totalJsRaw`, `CHUNK_COUNT` all stay untouched).
- Compacting, reformatting, or stripping comments in files outside §3 IN.
- Changing `api/_nodes.js` default cascade order or transport-health semantics (`markNodeDown`/`markNodeUp`).

## 4 · CONSTRAINTS
- Stack: React 18 · Vite 5 · TypeScript strict · Node 22 · CommonJS `api/xmr.js`.
- Design system: dark glassmorphism · indigofera structural · Monero orange (`--tk-accent`) for XMR data accents only · JetBrains Mono · SVG icons only · zero emoji in UI.
- New dependencies: none (`app/package.json` and `app/package-lock.json` untouched).
- Do not touch: `main`, global budgets or chunk count in `app/verify-bundle.mjs`, `.github/workflows/ci.yml`, `api/_nodes.js` order, any file outside §3 IN.
- Push policy: stop at the local commit on `fix/resilience-mempool-polish` and report full counts; push only on Aqua's explicit go-ahead.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
- [x] `npm run typecheck` exits 0
- [x] `npm run build` exits 0 and prerenders 29 routes (19 primary + 10 sub-tabs)
- [x] `npm run verify:bundle` exits 0 (`33 passed · 0 failed`, all global ceilings untouched, two crossed route rows recalibrated with exact byte attribution) and `npm run verify:report` exits 0
- [x] Offline gates exit 0: `verify-tiers.mjs`, `verify-cbpending.mjs`, all 8 `../api/_tests/verify-*.mjs` suites, `verify-stale.mjs`, `verify-confirmations.mjs`, `verify-txdetail.mjs`, `verify-feedcache.mjs`
- [x] `npm run verify:static` (all 22 static gates) exits 0
- [x] Two-polarity chunk-load resilience verified in both Playwright 1.60 bundled Chromium 148 (`reload` recovery path) and Chrome 158 (`retry` recovery path) via `verify-degraded.mjs`: persistent failure reloads once via `sessionStorage` guard (`doc loads: 2`, `attempts >= 2`, guard set, no loop) and renders fallback; transient 1-shot `SimulatePage`/`Orb` failure recovers without `RootBoundary` fallback using `<= 1` reload with cleared guard afterwards
- [x] Two-polarity empty mempool failover verified offline (`api/_tests/verify-tx-parse.mjs`: non-empty stats + empty list fails over to next node, records public node, deprioritizes on next call, redacts private env node; genuinely empty pool does not fault node or cascade)
- [x] Held `#215` items verified: `verify-coldboot.mjs` passes all 217 layout/glyph/DPR checks (only `390 @10x CPU` times out identically on untouched `62fba83` Windows baseline `217/1`) and `verify-nav.mjs` passes 4 runs (`3×` standalone + `1×` in-chain, `129/129` each) with `openKeyRef`
- [x] All 41 `verify:e2e` browser gates and all 5 standalone browser hardening gates (`verify:fit`, `verify:mobile`, `verify:perf-runtime`, `verify:tracking`, `verify:memstats`) run against `scripts/serve-dist.mjs`, with all 4 Windows-only/timing variances paired (and port-swapped for `verify-vitals`) against isolated `62fba83`
- [x] Committed locally on `fix/resilience-mempool-polish` (conventional commit naming gate updates), NOT pushed pending Aqua's go-ahead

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
status: done
archived-closed: 2026-12-08
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/217
commits: 41ad63d, 98e1844 (merged into main as dc26797; CI Run #348 on PR #217 and post-merge main Run #349 both green on both jobs)
deps added: none (`app/package.json` and `app/package-lock.json` untouched)
deviations from spec:
- `SITE_PR` stays at `215` in the local commit per Aqua's correction (`#216` was the docs-only write-back for `#215`, so this PR will be `#217`; once GitHub confirms `#217`, `SITE_PR` will bump to `217` together with `handoffs/LOG.md`'s `#217` line in the same commit, the M11 pattern).
- Recalibrated two pre-existing stale-margin route ceilings in `app/verify-bundle.mjs` (`/live/markets/thesis` `96_000 -> 97_000`, `/operate/node` `92_000 -> 93_000`) crossed solely by the irreducible `+186 B` gzip eager chunk-retry helper (`89,254 -> 89,440 B`; `0 B` change in either route's own chunk, `0 B` change in `lazyJsRaw` `1,063,623 B` or `cssGz` `21,112 B`; untouched `62fba83` had only `26 B` and `175 B` headroom on those two rows). All global ceilings (`eagerJsGz`, `cssGz`, `eagerJsRaw`, `lazyJsRaw`, `totalJsRaw`) and `CHUNK_COUNT` (`80` in `76±4`) remain untouched.
scope sweep: 9 files total (8 modified + this handoff), all strictly inside §3 IN — `api/xmr.js`, `api/_tests/verify-tx-parse.mjs`, `app/src/nav/usePrefetch.ts`, `app/src/App.tsx`, `app/src/coldboot/field.ts`, `app/src/layout/NavTop.tsx`, `app/verify-degraded.mjs`, `app/verify-bundle.mjs`, `handoffs/HANDOFF-XMRIRISH-20261208-02.md`. Zero out-of-scope edits (`app/src/data/siteVersion.ts` clean at `215`).
verification log (exact commands and counts on final `SITE_PR=215` tree):
- Offline/static CI parity (19/19 EXIT 0):
  - `npm run typecheck`: EXIT 0
  - `npm run build`: EXIT 0 (29 routes prerendered: 19 primary + 10 sub-tabs; sitemap.xml + robots.txt generated)
  - `npm run verify:bundle`: EXIT 0 (`33 passed · 0 fixtured · 0 skipped · 0 failed`; `eagerJsGz` `89,440 B <= 96,000` [93%], `cssGz` `21,112 B <= 21,700` [97%], `eagerJsRaw` `265,185 B <= 280,000` [95%], `lazyJsRaw` `1,063,623 B <= 1,064,000` [+0 B], `totalJsRaw` `1,328,808 B <= 1,329,000`, `/live/markets/thesis` `96,159 <= 97,000`, `/operate/node` `92,010 <= 93,000`, `/about/sources` `97,934 <= 98,000`, `80` chunks within `76±4`)
  - `npm run verify:report`: EXIT 0 (`eager 87.3 KB gzip · css 20.6 KB gzip · 80 chunks`)
  - `node verify-tiers.mjs`: EXIT 0
  - `node verify-cbpending.mjs`: EXIT 0 (`27 passed · 0 failed`)
  - `node ../api/_tests/verify-feeds.mjs`: EXIT 0
  - `node ../api/_tests/verify-history.mjs`: EXIT 0
  - `node ../api/_tests/verify-markets.mjs`: EXIT 0
  - `node ../api/_tests/verify-nodehealth.mjs`: EXIT 0
  - `node ../api/_tests/verify-nodes.mjs`: EXIT 0 (`101 passed · 12 fixtured · 1 skipped · 0 failed`)
  - `node ../api/_tests/verify-releases-pipe.mjs`: EXIT 0 (`79 passed · 0 failed`)
  - `node ../api/_tests/verify-status.mjs`: EXIT 0 (`28 passed · 6 fixtured · 0 failed`)
  - `node ../api/_tests/verify-tx-parse.mjs`: EXIT 0 (all checks passed, including 12 new two-polarity empty-mempool failover/recording/cooldown/no-leak checks)
  - `node verify-stale.mjs`: EXIT 0
  - `node verify-confirmations.mjs`: EXIT 0
  - `node verify-txdetail.mjs`: EXIT 0
  - `node verify-feedcache.mjs`: EXIT 0
  - `npm run verify:static` (all 22 static gates): EXIT 0
- Targeted browser runs:
  - `node verify-degraded.mjs` (verbatim, Playwright 1.60 bundled Chromium `148.0.7778.96`, matching CI): EXIT 0 (`63/63` — C persistent reload-once `doc loads: 2, attempts: 2, guard: "/learn/sim|/learn/sim"`, C2 transient `SimulatePage` `recovered via reload` `doc loads: 2, attempts: 2, guard: null`, C3 transient `Orb` `recovered via reload` `hasOrb=true, doc loads: 2, attempts: 2, guard: null`).
  - `verify-degraded.mjs` (system Chrome 158): EXIT 0 (`63/63` — C persistent reload-once `doc loads: 2, attempts: 4, guard: "/learn/sim|/learn/sim"`, C2/C3 transient `recovered via retry` `doc loads: 1, attempts: 2, guard: null`).
  - `verify-nav.mjs`: 3 consecutive standalone runs + 1 in-chain run = `4/4` EXIT 0 (`129 passed · 0 failed` each)
- Full 41 `verify:e2e` + 5 standalone browser hardening gates (`46` total, run individually against `scripts/serve-dist.mjs` on `:4173`):
  - `42/46` EXIT 0 (`verify-coldboot-live` 22/0, `verify-palette` 50/0, `verify-charts`, `verify-memviews`, `verify-memdetail`, `verify-glide`, `verify-memphone` 451/0, `verify-markets-dom`, `verify-nodes-dom` 22/0, `verify-degraded`, `verify-nojs`, `verify-origins`, `verify-tor`, `verify-future`, `verify-peers` 72/0, `verify-superstress` 90/0, `verify-explorer` 82/0 under Git Bash `sh.exe`, `verify-mine` 64/0, `verify-site` 81/0, `verify-terms` 67/0, `verify-thesis` 62/0, `verify-releases-dom` 74/0, `verify-legality` 69/0, `verify-contrast` 32/0, `verify-roles` 72/0, `verify-ground` 43/0, `verify-motion` 25/0, `verify-nav` 129/0, `verify-discrete`, `verify-govern` 50/0, `verify-reduce` 31/0, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls` 20/0, `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-orb` 222/0 [2 skipped], `verify-stream` 17/0, `verify-fit`, `verify-perf`, `verify-tracking` 184/0, `verify-memstats` 80/0).
  - `4/46` Windows-only / machine-calibrated failures, EVERY ONE paired against an isolated build of untouched `main` (`62fba83`, distinct entry hashes `HEAD index-DyFfJf_1.js` vs `BASE index-DLbE3kQs.js`):
    - `verify-coldboot.mjs`: HEAD `217 passed · 1 failed` (`390 @10x CPU: precondition`) vs BASE `217 passed · 1 failed` (identical on `62fba83`; all 217 glyph/layout/DPR convergence checks green on HEAD).
    - `verify-protocol.mjs`: HEAD `61 passed · 1 failed` (`320: 1 column, 2 elements past the edge`) vs BASE `61 passed · 1 failed` (identical on `62fba83`, Windows Segoe UI Symbol `⌘` width).
    - `verify-mobile.mjs`: HEAD `74 passed · 1 skipped · 2 failed` (320px) vs BASE `74 passed · 1 skipped · 2 failed` (identical on `62fba83`).
    - `verify-vitals.mjs` (port-swapped `:4173` ↔ `:4174`): Round 1 (`HEAD :4173` 15/4 vs `BASE :4174` 14/5 — `/` LCP 3152 vs 3180, `/live/mempool` 4336/282 GREEN vs 4416/312 RED, `/live/markets` 5328/631 vs 5116/480, `/learn/sim` 5464/385 vs 5188/319); Round 2 swapped (`BASE :4173` 13/4skip/2fail vs `HEAD :4174` 12/2skip/5fail — `/` LCP 3156 vs 3188, `/live/mempool` 4448/300 vs 4520/286, `/live/markets` 5352/575 vs 5124/497, `/learn/sim` 5304/1078 vs 5252/379). Zero regression across ports.
- Explicitly NOT run:
  - `npm ci` (existing clean `node_modules` already installed matching lockfile; `package.json`/`package-lock.json` untouched).
  - Live `ubuntu-24.04` GitHub Actions CI run (branch not pushed yet per go-ahead rule).
  - Live network probe against public Monero RPC nodes (offline test harness exercises `handleMempool` via injected fixtures).
notes for ARCHITECTURE.md patch: none required (empty-pool cascade state is warm-Lambda-only like `_nodes.js` and `FIRST_SEEN`, and `empty_pool_nodes` honors `status.js`'s public-host-only redaction rule).
open questions: none — PR #217 merged as dc26797 (`v6 · #217` live on xmr.irish); live `/api/xmr/mempool` follow-up carried to `XMRIRISH-20261208-03` (see §8 below).

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it
- 2026-12-08 (post-merge live probe on `v6 · #217` / `dc26797`): Production `/api/xmr/mempool` still returned `tx_count: 0`, `bytes_total > 0`, `empty_pool_nodes: []`. Direct probing of `https://xmr.irish/api/status` (`primaryConfigured: false`, 6 default `REFERENCE_MAINNET` hosts) and all 6 default hosts showed that production's actual failure mode is **restricted-RPC `HTTP 404` on `/get_transaction_pool`** (e.g. `https://xmr-node.cakewallet.com:18081` returns `404` on `/get_transaction_pool` while answering `200` on `/get_transaction_pool_stats` and `/get_transaction_pool_hashes.bin`) **plus DNS-dead, timing-out, and self-signed default hosts** (`node.moneroworld.com:18089` / `node.community.rino.io:18081` `ENOTFOUND`, `nodes.hashvault.pro:18081` / `opennode.xmr-tw.org:18089` timeout, `node.sethforprivacy.com:18089` `DEPTH_ZERO_SELF_SIGNED_CERT`), **not empty-200 lists**. Furthermore, `fetchPoolJson` called `markNodeDown()` on `HTTP 404`, benching the only reachable default node across all RPCs. Carried directly to `XMRIRISH-20261208-03` (restricted-RPC `/get_transaction_pool_hashes` → batched `/get_transactions` fallback, per-node/endpoint 404 tracking without `markNodeDown()`, surfacing 404/restricted nodes alongside `empty_pool_nodes`, and Vercel-preview probing + replacement proposal for `REFERENCE_MAINNET`).
