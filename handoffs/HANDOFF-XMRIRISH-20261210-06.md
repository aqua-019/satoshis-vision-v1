---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261210-06
branch: fix/reduced-classic-table
status: done
archived: true
written_by: claude
owner: neon
---

# HANDOFF — Classic's desktop reduced-motion double table, probe-preview cleanup, and two closed decisions

## 1 · GOAL
On `fix/reduced-classic-table` off `ec15e5e`:
1. At desktop width (>768px) under `prefers-reduced-motion: reduce`, the Classic mempool view stops
   rendering the same transactions twice: its own `ClassicTxFeed` stays and the fallback `.mem-table`
   is hidden while the feed is mounted (Option A, `:has(.classic-txfeed)`). Every other view, and
   every ≤768px state, is unchanged. This is CSS only, with a 0 B JS delta.
2. Neon's leftover probe preview `dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6` is deleted, after it's proven to
   be a preview that isn't serving any production alias. Aqua approved this.
3. Aqua's decision "no CSP violation reporting" is recorded in the README and locked by a gate.
4. Aqua's decision to defer `MONERO_PRIMARY_NODE` to 2027+ is recorded in §8.

## 2 · CONTEXT
- Base: `main` `ec15e5e`. `SITE_PR = 223` = logMax. This PR should be #225: stamp `SITE_PR` and the LOG line
  together once GitHub confirms the number (M11 pattern).
- **The defect.** In `app/src/styles.css`, `.mem-table` is `display:none` (~1759) and `display:block`
  under `@media (prefers-reduced-motion: reduce)` at ANY width (~1760). Classic's body contains
  `ClassicTxFeed`, a real tx table. The mobile fix (~3590–3620) already retired the feed at ≤768px
  ("Two tables of one truth … 100% overlap, five of six columns the same quantity under a different
  label"). Its comment deliberately left desktop reduce "untouched … the state verify-memviews
  scenario 3 measures". That desktop state is the backlog item.
- **Claude's production measurement** (2026-12-10, Chromium, 1440×900, all 10 views, reduce vs
  no-preference):
  - Under no-preference, `.mem-table` is hidden on all 10. Under reduce it shows on all 10, 212–941px tall.
  - Classic: the body holds a visible tx table (1) whose txids overlap the fallback's; the body is the
    same under both motion settings (no canvas).
  - orbital / abyss / pulse / circuit: the body mounts a `<canvas>` under motion and NONE under reduce,
    so the fallback table carries their data. KEEP.
  - reactor / bridge / sediment / constellation / terminal: no canvas; they show txs as diagrams or
    log lines, not as a second table. KEEP. The fallback is their only tabular reading.
  So Classic is the only literal double table.
- **STOP finding (amended 2026-12-10, Option A approved):** `MemViewShell` keeps `.mem-body`
  (`ClassicRibbon`) mounted (`keepBodyWhileTracking = true`, `mempool-shared.tsx:503,:516`), **but
  `ClassicView` (`app/src/mempool/classic.tsx:297`) unmounts `<ClassicLanding>` (which owns
  `<ClassicTxFeed>`) whenever `tracking` is set** (`{!tracking ? <ClassicLanding ... trackedTxId={null} /> : null}`),
  and hardcodes `trackedTxId={null}` (`:301`). Meanwhile `ClassicRibbon` (`:180,:255`) marks only
  confirmed txs (`blockHeight != null`). For a **pending** tracked tx (`conf 0`, `blockHeight == null`),
  the **only** visible `[data-track-idiom="classic"]` / `[data-tracked-tx]` marker is
  `.mem-tbl__r.is-tracked` inside `.mem-table` (`mempool-shared.tsx:666–672`). Measured in Chromium
  148 on `ec15e5e` (`1440×900`):

  | State (`?v=classic`) | Motion pref | `.classic-txfeed` | `.mem-table` | Visible `[data-track-idiom="classic"]` | Visible `[data-tracked-tx]` | Visible `[data-mem-track-phase]` |
  |---|---|---|---|---|---|---|
  | Untracked | `no-preference` | visible | hidden | 0 | 0 | 0 |
  | Untracked | `reduce` | visible | visible (double table) | 0 | 0 | 0 |
  | Tracking pending tx (`conf 0`) | `no-preference` | unmounted | hidden | 0 (1 hidden in `.mem-table`) | 0 | 1 (search bar chip) |
  | Tracking pending tx (`conf 0`) | `reduce` | unmounted | visible (only table) | 1 (`.mem-tbl__r.is-tracked` in `.mem-table`) | 0 | 1 (search bar chip) |
  | Tracking confirmed tx (`conf ≥ 1`) | `reduce` / `no-preference` | unmounted | visible / hidden | 0 | 1 (`ClassicBlock` in ribbon) | 2 (search bar + ribbon) |

- **The gate trap.** `verify-memviews.mjs` scenario 3 (~357–400) counts
  `.mem-table .mem-tbl__r` with `querySelectorAll`, which counts HIDDEN rows too. It would stay green
  whether or not the table is visible, so it has to start asserting visibility.
- **Probe preview.** Neon created `dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6` (the g8pqfeqha preview) on
  2026-12-08 for the iad1 node probes without asking first. Aqua has now approved deleting exactly
  this deployment and nothing else.
- **CSP reporting.** Aqua decided: none. Reports would send visitors' page URLs to a collector, which
  doesn't fit a Monero privacy site. vercel.json has no `report-uri` / `report-to` and no
  `Report-To` / `Reporting-Endpoints` header today.

## 3 · SCOPE
IN:
1. **styles.css.** Add one rule, placed AFTER the existing ≤768 Classic block (~3620) so source order
   holds:
   ```css
   @media (prefers-reduced-motion: reduce) and (min-width: 769px) {
     [data-mem-view="classic"]:has(.classic-txfeed) .mem-table { display: none; }
   }
   ```
   769 is the exact complement of the existing `max-width: 768px` rules; no band may render both or
   neither. Rewrite the comment that says desktop reduce is "untouched" to explain why
   `:has(.classic-txfeed)`: hide the fallback only while the feed duplicates it; while tracking, the
   feed is unmounted and the fallback is the only tabular reading AND the only visible pending-tx
   marker; engines without `:has()` drop the rule and show both (today's state: a duplicate, never a
   loss). Change nothing else.
2. **verify-memviews.mjs scenario 3:** assert VISIBILITY (computed display ≠ none and a non-zero box),
   not just element counts.
   - Classic at 1440 under reduce (untracked): `.mem-table` is NOT visible, and `.classic-txfeed` IS
     visible with ≥5 rows.
   - Classic at 1440 under reduce while tracking a PENDING tx: `.classic-txfeed` absent; `.mem-table`
     VISIBLE; exactly one visible tx table; a VISIBLE `.mem-tbl__r.is-tracked[data-track-idiom="classic"]`.
     Plus a planted control: the same state with the plain (non-`:has`) rule injected via `addStyleTag`
     must go red on that marker.
   - The other 9 views at 1440 under reduce: `.mem-table` IS visible with ≥5 visible rows, plus the
     existing column and strip checks.
   - Classic at 390 under reduce: `.mem-table` visible and `.classic-txfeed` hidden (the ≤768 contract,
     both directions).
   - Classic at 769 and 768 under reduce: exactly one of the two is visible at each width (no band shows
     both or neither).
   - Planted control: in-test, `page.addStyleTag` forcing Classic's `.mem-table` back to `display:block`
     at 1440 (untracked) must make the Classic assertion go red, through the same instrument.
3. **Tracking under reduce.** Covered on Classic at 1440 under reduce by the §3.2 pending-tx tracking
   assertion and non-`:has` planted control above. Do NOT change `verify-tracking.mjs` in `-06`.
4. **app/verify-csp.mjs:** new assertions and planted controls, decision locked.
   - The CSP has no `report-uri` or `report-to` directive, and vercel.json has no `Report-To` or
     `Reporting-Endpoints` header.
   - Planted controls in-process: adding either goes red.
5. **README.md, "Security headers" prose** (outside the gated code block): one sentence saying there is
   deliberately no CSP violation reporting, because reports would send visitors' page URLs to a collector.
6. **Delete the probe preview** (an external action, approved by Aqua for this one deployment):
   - Read-only `vercel inspect dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112` already proved
     `target: preview` and zero aliases (no production domain).
   - Proceed: `vercel rm dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112 --yes`, then
     `vercel inspect` again (not found). Put all three outputs in §7.
   - Delete nothing else. Create no deployment.

OUT (non-goals):
- Changing the fallback table on any other view, or the ≤768 behaviour.
- `style-src` without `'unsafe-inline'`.
- The v7 persistent layout route (that is -07).
- `MONERO_PRIMARY_NODE` (deferred, §8 only).
- `app/src/**/*.tsx`, `app/verify-tracking.mjs`, `relay/**`, `ci.yml`, budgets, `vercel.json`.

## 4 · CONSTRAINTS
- Stack: React 18 · Vite 5 · TS strict · Node 22.
- CSS-only fix: no change to any `.tsx`. A 0 B JS delta, and only Classic's `.mem-table` rule touched.
- The 3 CSP pins, `app/index.html` and `vercel.json` must not change. If verify-csp's README parity
  check trips, you edited the gated block; put the sentence in the prose instead.
- Use `git --no-optional-locks` for read-only git. The only Vercel command allowed is the inspect and
  rm of that ONE deployment in §3.6; nothing else.
- Stop at the local commit and report. Push only on Aqua's go-ahead. NEVER merge.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
- [x] `npm run typecheck` exits 0; `npm run build` exits 0 and prerenders 29 routes
- [x] `npm run verify:bundle` exits 0 with 0 B JS delta (CSS delta reported); `npm run verify:report` exits 0
- [x] styles.css: exactly one new rule (reduce AND min-width 769, Classic `:has(.classic-txfeed) .mem-table` hidden) plus the
      rewritten comment; no other CSS change
- [x] `verify-memviews` scenario 3 asserts visibility: Classic 1440 untracked fallback hidden and feed visible ≥5 + `display:block` control;
      Classic 1440 pending-tx tracking feed absent, fallback visible, visible `.mem-tbl__r.is-tracked[data-track-idiom="classic"]` + non-`:has` control;
      the other 9 views' fallback visible ≥5; Classic 390 inverse; 768/769 each show exactly one
- [x] Classic tracking under reduce at 1440 covered in `verify-memviews` §3.2 (`verify-tracking.mjs` untouched)
- [x] `verify-csp` exits 0 with the no-reporting assertions, and both planted controls go red
- [x] The README prose sentence is added and the gated block is unchanged
- [x] Probe preview: inspect proved it was a non-production preview with no production aliases;
      `vercel rm` succeeded; a re-inspect shows not found; all outputs in §7
- [x] `npm run verify:static` (24/24) and every api/_tests suite exit 0
- [x] Full `verify:e2e` (42) plus fit, mobile, perf-runtime, tracking and memstats under the real headers;
      `verify-reduce`, `verify-memviews`, `verify-tracking`, `verify-fit` and `verify-mobile` green or
      paired against `ec15e5e`
- [x] One local commit on `fix/reduced-classic-table`, NOT pushed

## 6 · VERIFY COMMANDS
```bash
cd app
npm run typecheck
npm run build
npm run verify:bundle
npm run verify:report
node verify-csp.mjs
npm run verify:static
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
node scripts/serve-dist.mjs &
npm run wait-preview
node verify-memviews.mjs
node verify-reduce.mjs
node verify-tracking.mjs
node verify-fit.mjs
npm run verify:e2e
npm run verify:fit
npm run verify:mobile
npm run verify:perf-runtime
npm run verify:tracking
npm run verify:memstats
vercel inspect dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112
# only if the inspect proves preview + no production alias:
vercel rm dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112 --yes
vercel inspect dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112
```

## 7 · REPORT  — claude code fills this on exit, completely
status: done
archived-closed: 2026-12-10
pr: #225 (https://github.com/aqua-019/satoshis-vision-v1/pull/225)
commits: 7da3765, 3758f04 (merged as 6d80f5d); CI Run #369 (https://github.com/aqua-019/satoshis-vision-v1/actions/runs/48647391902) green on both jobs (typecheck + build + offline gates, hardening gates)
deps added: none
deviations from spec:
- Option A amendment (approved by Aqua after STOP finding): hiding `.mem-table` unconditionally on Classic desktop reduce would hide the ONLY visible pending-tx track marker (`.mem-tbl__r.is-tracked[data-track-idiom="classic"]`) because `ClassicView` unmounts `ClassicLanding`/`ClassicTxFeed` while tracking (`classic.tsx:297`). Scoped the CSS rule to `[data-mem-view="classic"]:has(.classic-txfeed) .mem-table { display: none; }` and added the pending-tx tracking + non-`:has` planted control to `verify-memviews.mjs` Scenario 3 (`verify-tracking.mjs` untouched).
- `app/verify-memphone.mjs` (`1h`/`1i`, lines 383–399 & 475–488): updated to measure `.mem-tbl`'s desktop reduced-motion row layout and full column set on `?v=orbital` instead of untracked Classic, because `-06` intentionally hides `.mem-table` on untracked Classic at `>=769px` under `reduce` (with `headerVisible >= 5` added to `1h` so it cannot pass vacuously). Re-verified `verify-memphone` `451 passed · 0 failed` (`1h`/`1i` on `orbital`: `7 x on 1 y, 7 visible headers`, `7 columns`) and `verify-coldboot-live` `22 passed · 0 failed` (`0` `REACHES_HOME` regressions).
- Non-interactive Vercel CLI deletion: `vercel rm ... --yes` returned JSON `confirmation_required` (exit 2); used the CLI's sanctioned `--confirm-name dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6` flag with `--scope aquatic-17b9f112` (after Aqua's explicit approval).
scope sweep:
- Touched files (6 total, all LF-only, 0 CR bytes): `app/src/styles.css`, `app/verify-memviews.mjs`, `app/verify-memphone.mjs`, `app/verify-csp.mjs`, `README.md`, `handoffs/HANDOFF-XMRIRISH-20261210-06.md`.
- Untouched (verified): `main`, `app/src/**/*.tsx`, `vercel.json`, `app/index.html`, `app/package*.json`, `app/verify-tracking.mjs`, `app/verify-bundle.mjs`, `.github/workflows/ci.yml`, `relay/**`, `handoffs/LOG.md`, `app/src/data/siteVersion.ts` (`SITE_PR` remains `223`).
- Build & bundle: `npm run typecheck` EXIT 0; `npm run build` EXIT 0 (29 routes prerendered, exact same 3 CSP sha256 pins `oTrM…` / `U3O2…` / `YjFj…`); `npm run verify:bundle` EXIT 0 (`33/0`, `jsRaw: 1,328,808 B` = `0 B` JS delta across 80 chunks; `cssRaw: 107,062 B` [`+142 B` vs `106,920 B`], `cssGz: 21,139 B` [`+27 B` vs `21,112 B`, `561 B` under `21,700 B` ceiling]); `npm run verify:report` EXIT 0.
- Static & API suites: `node verify-csp.mjs` EXIT 0 (`39 passed · 0 failed`; Controls 1–9 all red, README parity green); `npm run verify:static` EXIT 0 (`24/24`); all 9 `api/_tests/verify-*.mjs` suites EXIT 0 (including `verify-cors` `17/0`); all offline gates EXIT 0.
classic measurements (1440/769/768/390 under reduce; visible fallback rows, visible feed rows):
- Other 9 views at `1440×900` reduce (`reactor`, `bridge`, `sediment`, `constellation`, `orbital`, `abyss`, `pulse`, `circuit`, `terminal`): `fallbackVisible=true`, `visibleFallbackRows=60`, `canvases=0`, `cols>=5` on all 9.
- Classic at `1440×900` reduce (untracked): `fallbackVisible=false` (`visibleFallbackRows=0`), `feedVisible=true` (`visibleFeedRows=14`), `visibleTableCount=1`.
  - Planted Control A (`addStyleTag`: `[data-mem-view="classic"] .mem-table { display: block !important; }`): `fallbackVisible=true`, `visibleFallbackRows=60`, `visibleTableCount=2` (caught RED).
- Classic at `1440×900` reduce (tracking pending tx `aaaa…aaaa`, `conf 0`): `feedPresent=false` (`feedVisible=false`, `visibleFeedRows=0`), `fallbackVisible=true` (`visibleFallbackRows=60`), `visibleTableCount=1`, `visibleTrackedIdiomRows=1` (`.mem-tbl__r.is-tracked[data-track-idiom="classic"]`).
  - Planted Control B (`addStyleTag`: plain non-`:has` `[data-mem-view="classic"] .mem-table { display: none !important; }`): `fallbackVisible=false`, `visibleFallbackRows=0`, `visibleTrackedIdiomRows=0` (caught RED).
- Classic at `769×900` reduce: `feedVisible=true` (`visibleFeedRows=14`), `fallbackVisible=false` (`visibleFallbackRows=0`), `visibleTableCount=1`.
- Classic at `768×900` reduce: `feedVisible=false` (`visibleFeedRows=0`), `fallbackVisible=true` (`visibleFallbackRows=60`), `visibleTableCount=1`.
- Classic at `390×844` reduce: `feedVisible=false` (`visibleFeedRows=0`), `fallbackVisible=true` (`visibleFallbackRows=60`), `visibleTableCount=1`.
tracking under reduce (where the tracked tx is marked):
- Under Option A (`[data-mem-view="classic"]:has(.classic-txfeed) .mem-table { display: none; }`), while tracking a pending tx on Classic at `1440` under `reduce`, `ClassicView` unmounts `ClassicLanding`/`.classic-txfeed`, `:has(.classic-txfeed)` stops matching, `.mem-table` reveals automatically as the sole visible tx table (`visibleTableCount=1`, `visibleFallbackRows=60`), and the pending tracked tx is visibly marked on `.mem-tbl__r.is-tracked[data-track-idiom="classic"]` (`visibleTrackedIdiomRows=1`). Confirmed by `verify-memviews.mjs` Scenario 3 + planted Control B; `verify-tracking.mjs` untouched (`184/0`).
probe preview (inspect before, rm output, inspect after):
```
=== 1. VERCEL INSPECT (BEFORE) ===
$ vercel inspect dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112
> Fetched deployment "satoshis-vision-v1-g8pqfeqha-aquatic-17b9f112.vercel.app" in aquatic-17b9f112 [477ms]

  General

    id		dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6
    name	satoshis-vision-v1
    target	preview
    status	● Ready
    url		https://satoshis-vision-v1-g8pqfeqha-aquatic-17b9f112.vercel.app
    created	Tue Dec 08 2026 14:59:52 GMT-0500 (Eastern Standard Time) [2d ago]

  Build Machine
    requested build machine turbo
    actual assigned cores   30 vCPU (actual assignment)
    memory                  61440 MiB
    selection type          fixed
    selection source        project-setting

  Build Cache
    not saved (nothing to cache)

  Duration
    build duration	3s
    post-build duration	5s
    billable duration	1m
    CPU Minutes Usage	30 minutes (1m x 30vCPU)

  Builds
    ┌ .        [0ms]
    └── λ api/probe (2.97KB) [iad1]
(zero aliases; target=preview; not serving any production domain)

=== 2. VERCEL RM ===
$ vercel rm dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112 --confirm-name dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6
> Found 1 deployment for removal in aquatic-17b9f112 [689ms]
> Success! Removed 1 deployment [522ms]
- satoshis-vision-v1-g8pqfeqha-aquatic-17b9f112.vercel.app

=== 3. VERCEL INSPECT (AFTER) ===
$ vercel inspect dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6 --scope aquatic-17b9f112
Error: Can't find the deployment "dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6" under the context "aquatic-17b9f112"
(exit 1)
```
gates paired against ec15e5e:
- Browser hardening chain under `serve-dist.mjs` real production headers (Chromium `148.0.7778.96`, `42` `verify:e2e` + `5` standalone hardening = `47` total): **42/47 EXIT 0** (including `verify-coldboot-live` `22/0`, `verify-memviews` EXIT 0, `verify-memphone` `451/0`, `verify-csp-dom` `35/0`, `verify-reduce` `31/0`, `verify-tracking` `184/0`, `verify-fit` EXIT 0, `verify-perf` EXIT 0, `verify-memstats` `80/0`, `verify-discrete` EXIT 0, `verify-cls` `20/0`, `verify-orb` `222/0`).
- All 5 remaining Windows-only / intermittent reds paired against an isolated worktree build of `ec15e5e` (same real headers, Chromium 148; worktree removed afterward):
  1. `verify-protocol.mjs`: HEAD `61 passed · 1 failed` (`320: 1 column, 2 elements past the edge`) === `ec15e5e` `61 passed · 1 failed` (identical).
  2. `verify-mobile.mjs`: HEAD `74 passed · 1 skipped · 2 failed` (`320px` `.keep-cols` overflow `2 ≤ 0`) === `ec15e5e` `74 passed · 1 skipped · 2 failed` (identical).
  3. `verify-releases-dom.mjs` (5× alternating): HEAD **4/5 PASS** (`74/0` ×4, `73/1` ×1) vs `ec15e5e` **3/5 PASS** (`74/0` ×3, `73/1` ×2) — pre-existing Windows §10 CLS flake.
  4. `verify-coldboot.mjs` (3× alternating): HEAD `217 passed · 1 failed` (`390 @10x CPU: precondition`) ×3 === `ec15e5e` `217 passed · 1 failed` ×3 (identical).
  5. `verify-vitals.mjs` (port-swapped `:4173` ↔ `:4174`):
     - Round 1: HEAD `:4173` `16 passed · 3 failed` (`/live/mempool` LCP `4340ms` ✅, blocking `241ms` ✅; `/` LCP `3048ms`, `/live/markets` LCP `4976ms`, blocking `410ms`) vs `ec15e5e` `:4174` `15 passed · 4 failed` (`/` LCP `3160ms`, blocking `424ms`, `/live/markets` LCP `4936ms`, blocking `421ms`).
     - Round 2 (swapped): `ec15e5e` `:4173` `14 passed · 5 failed` (`/live/mempool` LCP `4408ms` ❌, blocking `308ms` ❌) vs HEAD `:4174` `17 passed · 2 failed` (`/live/mempool` LCP `4216ms` ✅, blocking `179ms` ✅; `/` LCP `3004ms`, `/live/markets` LCP `4868ms`).
production verification (2026-12-10 ~21:45Z, Chromium, live xmr.irish, "v6 · #225"):
- Classic under reduce: `1440` untracked → fallback hidden, feed visible (`1` table); `769` → feed only; `768` and `390` → fallback only; `1440` no-preference → feed only.
- `1440` under reduce, tracking a real pending tx (`1790b334…`): feed unmounted, fallback visible, the tracked row `.mem-tbl__r.is-tracked[data-track-idiom="classic"]` visibly marked (`6` visible cells); `1` visible table.
- `0` CSP violations; CSP unchanged with no `report-uri`/`report-to`; mempool API healthy.
open questions: none

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it
- 2026-12-10 (claude): post-merge production check for #225:
  - /live/mempool?v=classic at 1440 under reduce: one visible tx table (the feed).
  - The same at 390: one visible table (the fallback).
  - At 1440 under reduce: orbital, abyss, pulse and circuit still show the fallback.
  - The CSP is unchanged and there is no reporting directive.
- Decisions recorded (Aqua, 2026-12-10):
  - CSP violation reporting: NO. Closed; locked by verify-csp.
  - `MONERO_PRIMARY_NODE`: deferred to 2027+. Until then the 6-node REFERENCE_MAINNET volunteer cascade
    with per-endpoint 404 cooldown (#219) is the accepted setup, and slot 1 stays plain HTTP.
  - Probe preview `dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6`: deleted in this handoff (see §7).
- Follow-ups added from -06 STOP finding (later handoff):
  (1) `verify-tracking.mjs` §3 counts HIDDEN `[data-track-idiom]` elements, so Classic desktop-motion
      passes on the hidden `.mem-table` row. Make it visibility-aware.
  (2) Option C: keep `ClassicLanding` mounted while tracking and pass `trackedTxId`, so the feed itself
      marks the tracked tx.
- Next: -07 v7 persistent layout route (loading shell, `#pill`). Later: `style-src` without
  `'unsafe-inline'`.
