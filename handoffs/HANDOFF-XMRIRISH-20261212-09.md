---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261212-09
branch: fix/classic-tracking
status: done
archived: true
archived-closed: 2026-12-12
written_by: cowork
owner: neon
---

# HANDOFF — Classic tracking: count only what visitors can see, then keep the feed mounted

Base: `main` including #229 (`148c297`) and #230 (the -08 write-back). Fetch, record the exact SHA in §7, cut `fix/classic-tracking` from it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261212-09.md`.

## 1 · GOAL

Two follow-ups from -06, done in this order.

1. **Fix the gate first.** `verify-tracking.mjs` counts tracked-transaction markers that are hidden. It must count only markers a visitor can actually see.
2. **Then fix the app.** With the gate honest, Classic's missing marker shows up as a red check, and Option C turns it green. Option C keeps `ClassicLanding` (which holds `ClassicTxFeed`) mounted while a transaction is tracked, and has the feed mark that transaction visibly.

When this is done:

- `verify-tracking` fails on `main` for Classic with a pending transaction tracked, and passes on this branch.
- Every other view's result is unchanged, or any view that changes is reported before it is touched.

## 2 · CONTEXT

- **From -06's STOP finding** (`handoffs/HANDOFF-XMRIRISH-20261210-06.md`, the table at ~lines 54–60). Measured at 1440×900, on `ec15e5e`:
  - `ClassicView` (`app/src/mempool/classic.tsx` ~297) unmounts `<ClassicLanding>` whenever `tracking` is set: `{!tracking ? <ClassicLanding … trackedTxId={null} /> : null}`. It also hardcodes `trackedTxId={null}`.
  - `ClassicRibbon` marks only **confirmed** transactions (`blockHeight != null`).
  - For a **pending** tracked transaction (conf 0), the only `[data-track-idiom="classic"]` marker is `.mem-tbl__r.is-tracked` inside the fallback `.mem-table` (`mempool-shared.tsx` ~666–672). That table is **hidden** under `prefers-reduced-motion: no-preference`.
  - Result: a Classic visitor who tracks a pending transaction sees **no** marker in the view at all, only the search-bar chip. Under `reduce` at desktop width, the fallback table shows it.
- **Why `verify-tracking` misses this.** It counts with `document.querySelectorAll(...).length`:
  - `[data-track-idiom]`, `[data-tracked-tx]` and `[data-mem-track-phase]`, around lines 248, 294–296, 326–327, 395–401 and 458–459.
  - It runs at 1440×900 with no motion emulation, which means `no-preference`.
  - So a marker inside the hidden `.mem-table` counts as "the view marks it". -06 fixed the same blind spot in `verify-memviews` §3 and left `verify-tracking` alone on purpose. This handoff is where it gets fixed.
- **-06's CSS rule stays.**
  - At `min-width: 769px` under `reduce`, `[data-mem-view="classic"]:has(.classic-txfeed) .mem-table` is hidden. That removes the duplicate table.
  - With Option C the feed stays mounted while tracking, so at that width and preference the fallback table is now hidden **during tracking too**. The feed therefore becomes the only place the pending marker can appear, which is why §3.4 is required.
  - At ≤768 the contract is the reverse: the feed is hidden and `.mem-table` shows. The table already marks the transaction there.
- **`ClassicTxFeed` today** (`classic.tsx` ~623–720):
  - It shows at most `DEFAULT_CAP = 14` rows after the tier filter and sort, unless "show all" is on.
  - Rows carry `data-tracked-tx` when they match `trackedTxId`, but no `data-track-idiom` and no visual highlight.
  - A tracked transaction outside the first 14 rows, or excluded by the active tier filter, would not appear at all.
- **Standing rules from -08** (all on `main`; see the bootstrap message):
  - hydrateRoot is live: first render == prerender, no `suppressHydrationWarning`, `verify-hydrate` 28/28.
  - Quantise any transcendental math that reaches SSR markup.
  - Run gates under Node 22 as well as your local Node.
  - `verify-explorer`, `verify-terms` and `verify-protocol` are Windows-only reds; CI Linux is their check.
  - Tracking comes from `?tx=` in the URL, and query-string URLs boot with `createRoot`. So tracking state never meets hydration, but `/live/mempool` itself does hydrate: don't change what it prerenders.

## 3 · SCOPE

**IN**

1. **`verify-tracking.mjs`: count only visible elements.** Add one helper, e.g. `visibleCount(selector)`. An element counts only if all of these hold:
   - `getComputedStyle(el).display !== "none"` for the element and every ancestor (or use `el.checkVisibility()` if Chromium 148 supports the options you need)
   - `visibility !== "hidden"`
   - a non-zero `getBoundingClientRect()` width and height

   Use it everywhere the gate counts markers or chips. **Tighten only:** every existing assertion keeps its meaning, applied to visible elements, and no threshold or route changes.

   Add one planted control: on one view, force the marker's container to `display: none` after the search, and show the visibility-aware check goes red where the raw count would have stayed green.
2. **Run the tightened gate on `main` before touching app code** (classification step, no app edits):
   - Report per view: visible-idiom, visible-tracked and visible-chip counts for untracked, pending tracked, and confirmed tracked.
   - **Expected:** Classic, pending tracked, `no-preference` goes red.
   - **If any view other than Classic goes red: STOP and report.** Don't fix other views in this branch without Aqua's ruling.
3. **Add a Classic `reduce` pass to `verify-tracking`.** At 1440×900 with `prefers-reduced-motion: reduce` emulated, Classic must show exactly one visible table and a visible pending marker. Also add a 390 pass, where the feed is hidden, `.mem-table` shows, and the marker is in the table.
4. **Option C in `classic.tsx`:**
   - **Mounting:** keep `<ClassicLanding>` mounted while tracking. Pass `trackedTxId = tracking?.kind === "tx" ? tracking.id : null`. Compare txids case-insensitively, the same way `MemTxTable` does (`t.id.toLowerCase() === trackedId`).
   - **The tracked row in `ClassicTxFeed`:**
     - it carries `data-track-idiom="classic"` alongside its existing `data-tracked-tx`
     - it gets a visible highlight, reusing the existing tracked-row look (`.is-tracked` or Classic's own equivalent) rather than a new design
     - it's announced to assistive tech: e.g. `aria-current="true"`, plus "tracked" in its `aria-label`
   - **Pinning:** if the tracked transaction is in the mempool but outside the 14-row cap or the active tier filter, pin it as the first row, visibly marked, and keep the other rows as they are. If it isn't in the mempool (confirmed, or dropped), the feed shows no tracked row; `ClassicRibbon` handles confirmed transactions.
   - **Exactly one visible pending marker** for Classic at every width and preference:
     - desktop `no-preference`: in the feed
     - desktop `reduce`: in the feed, since -06's rule hides the table
     - ≤768: in `.mem-table`, since the feed is hidden
   - The `[data-track-idiom="classic"]` marker that `.mem-table` still holds while hidden doesn't count; that's what the tightened gate is for.
5. **`verify-memviews` §3.2** asserted that during pending tracking at 1440 under `reduce` the Classic feed is **absent** and the fallback is visible. Option C reverses that by design, so this is a **planned assertion change** (approved here, and only this one):
   - The feed is visible and holds the visible `[data-track-idiom="classic"]` row.
   - `.mem-table` is hidden.
   - Still exactly one visible tx table.

   Keep its non-`:has` planted control, adapted to the new state.

6. **`verify-stream` counts renders, not commits** (found on #230's CI run #382):
   - `StreamPanel.tsx` does `renders.current += 1` during render.
   - -08 moved feed updates into `startTransition`, and React 18 can interrupt a transition render and run it again before committing. So one commit can count as two renders. Phase B saw 4 renders for 3 full pulls on a busy runner.
   - The panel isn't doing extra work on screen; the counter is measuring the wrong thing. That makes it (a): the gate relied on the old synchronous rendering.
   - **Fix:** count **commits**, by incrementing in a `useLayoutEffect` with no dependency array and writing `data-stream-renders` from that count. Then confirm Phase A (0 per fast tick) and Phase B (exactly one per full pull) still hold.
   - `verify-stream`'s assertions stay as they are. What changes is what the attribute measures, so record the semantic change in §7.
   - Run `verify-stream` 5 times in a row under Node 22 with CPU throttled (or alongside another heavy gate) and report all 5.

7. **Reactor pending marker (added by ruling, §3.7):**
   - Keep Row 2 / Row 3 hidden while tracking (no layout change).
   - In the always-mounted Block stream, when a pending tx is tracked (in the mempool, no `blockHeight`), mark the placeholder card it is actually waiting in: `NEXT` if inside `nextBlockCut`'s next-block set, otherwise `QUEUED` (using `nextBlockCut`'s existing logic, not a new heuristic).
   - That card gets `data-track-idiom="reactor"`, `data-tracked-tx=<id>`, the same tracked styling as confirmed block cards (`boxShadow` + `outline` + `outlineOffset: -1`), plus `role="group"`, `aria-current="true"`, and `"tracked"` in its accessible name. No new text line inside the card, so no height change or layout shift.
   - If the tx leaves the mempool without a known `blockHeight`, neither placeholder is marked. Confirmed tracking stays unchanged.
   - Gates: `verify-tracking` reactor §3 and §7 green at 1440 `no-preference`; add an outside-cut `QUEUED` case and a reactor `390` pass (recording where its visible marker is); `verify-fit`, `verify-cls`, and `verify-memviews` stay green for reactor with no assertion changes.

**OUT (non-goals)**

- Any other view's tracking behaviour, unless Aqua rules after a §3.2 STOP.
- The V7-03 nav (model C).
- The three Windows ESM gate fixes.
- The modulepreload follow-up.
- CSP, headers, `vercel.json`, `api/**`.
- Any new design for the tracked row beyond reusing the existing tracked style.
- New dependencies.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Ask before any Vercel deployment.
- Classify every red gate (a) or (b). The only assertion changes allowed are the `verify-tracking` tightening (§3.1, §3.3, §3.7) and the `verify-memviews` §3.2 reversal (§3.5). §3.6 changes what `data-stream-renders` counts, not what `verify-stream` asserts. Any other assertion change means STOP.
- **Bundle:** `totalJsRaw` has 4 B headroom (1,331,496 / 1,331,500), and this change will cross it.
  - Pre-approved: raise only the ceilings that actually fail, to the final measured value rounded up to the next 250 B, each with a one-line `-09 (Classic + Reactor tracking, §3.7)` comment, at most **+750 B raw** in total (raised from +500 B by §3.7 ruling).
  - Beyond that: STOP. No code trimming.
  - Approved ruling (2026-12-12): Aqua approved raising `lazyJsRaw` and `totalJsRaw` beyond `+750 B` raw after slimming the `-09` implementation (no feature/assertion cuts, no unrelated code trimming), rounded up to the next `250 B` (final delta `+985 B` raw -> `+1,000 B` ceiling raise on `lazyJsRaw` and `totalJsRaw`).
- **No layout shift:**
  - Pinning a row must not move other rows when tracking starts or ends. Tracking starts on a user action, so CLS within 500 ms of input is excluded anyway, but don't animate a jump.
  - `verify-cls` stays 20/20.
- **-08 invariants hold:** `verify-hydrate` 28/28, the four ColdBoot gates untouched, `verify-contrast` and `verify-palette` green.

## 5 · DONE-CRITERIA

- [x] `typecheck` · `build` (29 prerendered routes) · `verify:static` 24/24 · `verify:bundle` 33/33 (raises only as §4 allows, listed in §7 with before/after).
- [x] **Gate tightening proven on `main`:**
  - The visibility-aware `verify-tracking`, run against a `main` build, is red for Classic pending tracked at 1440 `no-preference`.
  - No other view is red; otherwise the §3.2 STOP applies *(STOP fired on `reactor`, reported to Aqua, resolved by `§3.7` ruling)*.
  - The planted control turns red.
  - Record the per-view table in §7.
- [x] **Fixed on the branch:** `verify-tracking` is green for all views, including:
  - Classic pending at 1440 `no-preference` and at 1440 `reduce` (exactly one visible tx table and one visible pending marker, in the feed)
  - Classic at 390 (the marker in `.mem-table`)
  - Classic confirmed (the ribbon marker), unchanged
- [x] **Pin case:** a tracked pending transaction ranked beyond row 14, and one excluded by the active tier filter, each appears as the pinned first feed row, visibly marked. Add both as cases in `verify-tracking` (fixtured mempool).
- [x] **Reactor pending marker (added by ruling, §3.7):** `verify-tracking` reactor §3 and §7 green at 1440 `no-preference`, outside-cut `QUEUED` case green, dropped-tx unmarked, `390` pass recorded, and `verify-fit` / `verify-cls` / `verify-memviews` green for reactor with no assertion changes.
- [x] **Accessibility:** the tracked feed row has `aria-current` and "tracked" in its accessible name. `verify-roles` and `verify-contrast` stay green.
- [x] `verify-memviews` green with only the §3.5 change. `verify-memphone`, `verify-reduce`, `verify-fit`, `verify-mobile` *(74/2 Windows-only 320 px `.keep-cols` font-metric checks identical to `-08`; CI Linux is authoritative)* and `verify-cls` 20/20 green.
- [x] **Full gates:**
  - `verify:e2e` on the final build: 1–17 chained (`17/17`), then 19–20, 22, 24–43 (`23/23`). `#18` (`verify-explorer`), `#21` (`verify-terms`), `#23` (`verify-protocol`, Windows-only ESM) and `#44` (`verify-vitals`, CI-Linux-calibrated runner ceilings; Windows `/live/mempool` `2904.0 ≤ 4350 ms` matches `-08` baseline) are covered by CI Linux.
  - Plus `fit`, `mobile`, `perf-runtime`, `tracking`, `memstats`, and the 9 `api/_tests`.
  - Run under Node 22 (`v22.24.0`) and record the Node version in §7.
- [x] `verify-hydrate` 28/28 and the four ColdBoot gates green, untouched.
- [x] **`verify-stream`** counts commits (§3.6): green 5/5 consecutive runs under Node 22 with load, assertions unchanged, and the semantic change recorded in §7.
- [x] §7/§8 filled. ONE local commit. `SITE_PR` and the LOG line are stamped later, once the PR exists (M11).

## 6 · VERIFY COMMANDS

```
cd app
npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
node scripts/serve-dist.mjs &
# §3.2 classification: build main into a separate worktree, serve it on :4174, run the
# tightened verify-tracking against it
node verify-tracking.mjs
node verify-memviews.mjs && node verify-memphone.mjs && node verify-reduce.mjs && node verify-cls.mjs
node verify-hydrate.mjs && node verify-roles.mjs && node verify-contrast.mjs
npm run verify:e2e        # split around the Windows-only gates
npm run verify:fit && npm run verify:mobile && npm run verify:perf-runtime && npm run verify:tracking && npm run verify:memstats
```

## 7 · REPORT

- **status:** `done`
- **archived-closed:** `2026-12-12`
- **pr:** https://github.com/aqua-019/satoshis-vision-v1/pull/231 (`#231`, `SITE_PR = 231` + `handoffs/LOG.md` stamped together per M11)
- **commits:** `16fc39e`, `9c1f939` (merged into `main` as `d8d4db9` / `d8d4db95fd4eb7aacccbb7adfbfb1636126cc702` on `2026-12-12T20:42:05Z`)
- **base SHA:** `c48981930da8f21c090ac5e37dde31a38ef578b3` (`origin/main`, includes `#229` `148c297` and `#230` `c489819`)
- **node version(s):** `v22.24.0` (CI parity) + Playwright Chromium `148.0.7778.96`
- **deps added:** `0`

### Deviations from spec (all approved by Aqua)

1. **`§3.7` Reactor pending marker (approved by Aqua ruling after `§3.2` STOP):** running tightened `verify-tracking.mjs` on untouched `main` (`c489819`) flagged `reactor` (`0/0/1` visible vs `1/0/1` raw) alongside `classic`. Per Aqua's ruling, folded Reactor's pending marker into `-09` without un-hiding Row 2 / Row 3: marks `NEXT` when a pending tracked tx is inside `nextBlockCut`'s next-block set (`cutIndex != null && pendingIdx < cutIndex`), otherwise `QUEUED`, sharing confirmed cards' `TRACKED_CARD` highlight (`boxShadow`, `outline`, `outlineOffset: -1`), plus `role="group"`, `aria-current="true"`, `"tracked"` in `aria-label`, `data-track-idiom="reactor"`, `data-tracked-tx`; leaves both placeholders unmarked when absent from mempool without `blockHeight`.
2. **`verify-bundle.mjs` ceiling raises (approved by Aqua ruling after slimming):** slimmed the `-09` implementation across `reactor.tsx` (shared `TRACKED_CARD` + `pendingCard`), `classic.tsx` (single `TRACKED_ROW` + concise pinning/hover), and `StreamPanel.tsx` (inline SSR-safe `useLayoutEffect`), cutting total raw JS growth from `+1,634 B` down to **`+985 B`** (`classic +412 B`, `reactor +434 B`, `NetworkPage +139 B`; `77/80` chunks byte-identical), and raised ONLY `lazyJsRaw` (`1_064_000 -> 1_065_000`) and `totalJsRaw` (`1_331_500 -> 1_332_500`) per the next-250 B rounding rule.
3. **`§3.6` `data-stream-renders` semantic change:** `app/src/pages/network/StreamPanel.tsx` now increments `commits` inside an SSR-safe `useLayoutEffect` (no dependency array) and writes `data-stream-renders` via `hostRef.current?.setAttribute` after commit instead of incrementing during render. Under React 18 `startTransition` (`-08`), interrupted/replayed renders no longer double-count; `data-stream-renders` now measures **committed DOM updates** (SSR `"0"` === hydrate Render 1 `"0"`, post-hydration commit `"1"`). `app/verify-stream.mjs` assertions are untouched (`17/0` across 5/5 consecutive under-load runs).

### Scope sweep

- **Touched files (7):**
  - `app/src/mempool/classic.tsx` (§3.4 Option C)
  - `app/src/mempool/reactor.tsx` (§3.7 Reactor pending marker)
  - `app/src/pages/network/StreamPanel.tsx` (§3.6 commit-count `useLayoutEffect`)
  - `app/verify-tracking.mjs` (§3.1 visibility helper + §9 planted control + §10a–d Classic + §11a–d Reactor)
  - `app/verify-memviews.mjs` (§3.5 planned Scenario 3.2 Option C assertion update + adapted non-`:has` control)
  - `app/verify-bundle.mjs` (approved `lazyJsRaw` and `totalJsRaw` next-250 B ceiling raises)
  - `handoffs/HANDOFF-XMRIRISH-20261212-09.md`
- **M11 release stamp (`9c1f939`):** `app/src/data/siteVersion.ts` (`SITE_PR = 231`) and `handoffs/LOG.md` (`#231` entry) stamped together after GitHub assigned `#231` (held at `229` on `16fc39e` per M11).
- **Confirmed untouched:** `app/index.html` (3 sha256 CSP pins), `vercel.json`, `api/**`, `app/verify-stream.mjs`, and all 4 ColdBoot gates (`verify-cbpending.mjs`, `verify-coldboot-live.mjs`, `verify-coldboot.mjs`, `verify-orb.mjs`).
- **Prerender parity:** `app/dist/live/mempool/index.html` is byte-identical (`75,344 B`) to `c489819` modulo 8-char hashed asset filenames; `0` `suppressHydrationWarning` occurrences across `app/src/`.

### Per-view visibility table on `main` (`c489819`, `1440×900`, `no-preference`, `vis i/t/c (raw i/t/c)`)

| View | Untracked `vis (raw)` | Pending `vis (raw)` | Confirmed `vis (raw)` | Status on `main` |
| --- | --- | --- | --- | --- |
| `reactor` *(added by ruling, §3.7)* | `0/0/0 (0/0/0)` | **`0/0/1 (1/0/1)`** | `0/0/1 (0/0/1)` | **RED (§3, §7)** |
| `bridge` | `0/0/0 (0/0/0)` | `0/3/2 (1/3/2)` | `0/1/1 (0/1/1)` | green |
| `sediment` | `0/0/0 (0/0/0)` | `0/1/1 (1/1/1)` | `0/0/1 (0/0/1)` | green |
| `constellation` | `0/0/0 (0/0/0)` | `1/3/1 (2/3/1)` | `0/2/2 (0/2/2)` | green |
| `orbital` | `0/0/0 (0/0/0)` | `0/1/2 (1/1/2)` | `0/0/1 (0/0/1)` | green |
| `abyss` | `0/0/0 (0/0/0)` | `1/2/2 (2/2/2)` | `0/0/1 (0/0/1)` | green |
| `pulse` | `0/0/0 (0/0/0)` | `1/2/2 (2/2/2)` | `0/0/1 (0/0/1)` | green |
| `circuit` | `0/0/0 (0/0/0)` | `1/2/2 (2/2/2)` | `1/1/1 (1/1/1)` | green |
| `terminal` | `0/0/0 (0/0/0)` | `0/2/1 (1/2/1)` | `0/2/1 (0/2/1)` | green |
| `classic` | `0/0/0 (0/0/0)` | **`0/0/1 (1/0/1)`** | `0/1/2 (0/1/2)` | **RED (§3, §7)** |

- **Fail-side polarity on untouched `main` (`c489819`):**
  - Tightened `verify-tracking` (§3.1 + §9 control): **`183 passed · 4 failed`** (`reactor` §3/§7, `classic` §3/§7; §9 `abyss` planted `display:none` container control turned RED `vis 0/0` where raw stayed `2/2`).
  - Full `-09` `verify-tracking` (with `§10` & `§11` added) against `main`: **`185 passed · 18 failed`** (`reactor` §3/§7, `classic` §3/§7, `§10a`, `§10b`, `§10d`, `§11a`, `§11b`).
  - Updated `verify-memviews` Scenario 3.2 against `main`: **RED** waiting for `.classic-txfeed [data-track-idiom="classic"]` during Classic `1440` `reduce` pending-track while all 9 other views and boundary widths passed.

### Per-view visibility table on branch (`fix/classic-tracking`, `1440×900`, `no-preference`, `vis i/t/c (raw i/t/c)`)

| View | Untracked `vis (raw)` | Pending `vis (raw)` | Confirmed `vis (raw)` | Status on branch |
| --- | --- | --- | --- | --- |
| `reactor` *(added by ruling, §3.7)* | `0/0/0 (0/0/0)` | **`1/1/1 (2/1/1)`** | `0/0/1 (0/0/1)` | **GREEN** |
| `bridge` | `0/0/0 (0/0/0)` | `0/3/2 (1/3/2)` | `0/1/1 (0/1/1)` | green |
| `sediment` | `0/0/0 (0/0/0)` | `0/1/1 (1/1/1)` | `0/0/1 (0/0/1)` | green |
| `constellation` | `0/0/0 (0/0/0)` | `1/3/1 (2/3/1)` | `0/1/2 (0/1/2)` | green |
| `orbital` | `0/0/0 (0/0/0)` | `0/1/2 (1/1/2)` | `0/0/1 (0/0/1)` | green |
| `abyss` | `0/0/0 (0/0/0)` | `1/2/2 (2/2/2)` | `0/0/1 (0/0/1)` | green |
| `pulse` | `0/0/0 (0/0/0)` | `1/2/2 (2/2/2)` | `0/0/1 (0/0/1)` | green |
| `circuit` | `0/0/0 (0/0/0)` | `1/2/2 (2/2/2)` | `1/1/1 (1/1/1)` | green |
| `terminal` | `0/0/0 (0/0/0)` | `0/2/1 (1/2/1)` | `0/2/1 (0/2/1)` | green |
| `classic` | `0/0/0 (0/0/0)` | **`1/1/1 (2/1/1)`** | `0/1/2 (0/1/2)` | **GREEN** |

- **Additional `verify-tracking` branch coverage (`207 passed · 0 failed`):**
  - `§9` planted control (`abyss`): baseline `vis 1/2 (raw 2/2)` -> container `display:none` `vis 0/0` RED (`raw 2/2` stayed GREEN) -> restored `vis 1/2`.
  - `§10a` Classic `1440` `no-preference`: `1` visible table, `1` visible pending marker in `.classic-txfeed` (`feed 1, tbl 0`), `aria-current="true"`, `aria-label="Inspect tracked transaction aaaaaaaa…aaaaaa, 480000 piconero per byte"`.
  - `§10b` Classic `1440` `reduce`: `.classic-txfeed` visible, `.mem-table` hidden via `:has(.classic-txfeed)`, `1` visible table, `1` visible pending marker in `.classic-txfeed` (`feed 1, tbl 0`), a11y attributes intact.
  - `§10c` Classic `390`: `.classic-txfeed` hidden, `.mem-table` visible, `1` visible table, `1` visible pending marker in `.mem-table` (`tbl 1, feed 0`) + hiding `.mem-table` drops count to `0`.
  - `§10d` Classic pinning: oldest slow tx (`55555555`, age rank > 14) pinned as row 0 (`rows=15, visIdiom=1, aria-current="true"`), and stays pinned as row 0 under active `"fastest"` tier filter (`rows=1, visIdiom=1`).
  - `§11a–c` Reactor (`§3.7`): `TRACKED_TX` inside `nextBlockCut` marks `NEXT` only (`visIdiom=1, visTracked=1`, `role="group"`, `aria-current="true"`, `aria-label="Next block ~#3,700,125, tracked transaction aaaaaaaa…aaaaaa"`); `LATE_SLOW_TX` outside `nextBlockCut` marks `QUEUED` only (`visIdiom=1, visTracked=1`, `aria-label="Queued block ~#3,700,126, tracked transaction 55555555…555555"`); dropped/unknown tx marks neither placeholder (`visIdiom=0, visTracked=0`, falsifiable control trips to `1`).
  - `§11d` Reactor `390`: visible pending markers appear on the always-mounted Block stream `NEXT` card (`bodyIdiom=1, visTracked=1`) **and** the mobile `.mem-table` row (`tableIdiom=1`, total `visIdiom=2`).

### Bundle before/after and raises (Node `v22.24.0`, zero residual vs `c489819`)

| Chunk / Budget | `c489819` (`main`) | Pre-slim branch | Final slimmed branch | Delta vs `main` | Ceiling (`main` → branch) |
| --- | ---: | ---: | ---: | ---: | --- |
| `classic[lazy]` | `21,876 B` | `22,399 B` | **`22,288 B`** | `+412 B` | — |
| `reactor[lazy]` | `19,185 B` | `20,142 B` | **`19,619 B`** | `+434 B` | — |
| `NetworkPage[lazy]` | `43,967 B` | `44,121 B` | **`44,106 B`** | `+139 B` | — |
| Other `77/80` JS chunks | identical | identical | **identical** | `0 B` | — |
| `eagerJsRaw` | `267,541 B` | `267,541 B` | **`267,541 B`** | `0 B` | `280,000` (unchanged) |
| `eagerJsGz` | `90,202 B` | `90,198 B` | **`90,207 B`** | `+5 B` (hash) | `96,000` (unchanged) |
| `cssRaw` / `cssGz` | `108,083` / `21,365 B` | `108,083` / `21,365 B` | **`108,083` / `21,365 B`** | `0 B` | `21,700` gz (unchanged) |
| `lazyJsRaw` | `1,063,955 B` | `1,065,589 B` | **`1,064,940 B`** | **`+985 B`** | `1,064,000 → 1,065,000` (`60 B` margin) |
| `totalJsRaw` | `1,331,496 B` | `1,333,130 B` | **`1,332,481 B`** | **`+985 B`** | `1,331,500 → 1,332,500` (`19 B` margin) |
| 19 per-route gzip ceilings | `19/19` green | `19/19` green | **`19/19` green** | — | unchanged (`/live/mempool` `102,807 ≤ 107,000`, `/live/network` `116,443 ≤ 117,000`) |

### Gate verification summary (Node `v22.24.0` + Playwright Chromium `148`, `serve-dist.mjs` `:4173`)

- **Build & static:** `npm run typecheck` PASS (`0`) · `npm run build` PASS (`29` prerendered routes) · `npm run verify:static` **24/24 PASS** · `npm run verify:bundle` **33/33 PASS** · `npm run verify:report` PASS (`0`).
- **Tracking & Memviews:** `verify-tracking.mjs` **207/0 PASS** · `verify-memviews.mjs` **PASS** (Scenario 3.2 Option C + graceful/non-`:has` planted controls green; all 9 other views & Reactor untouched and green).
- **`verify-stream.mjs` (§3.6, untouched, 5 consecutive runs under 2-worker CPU load):** **5/5 PASS (`17/0` every run)** — Run 1 `19.1s`, Run 2 `18.8s`, Run 3 `19.1s`, Run 4 `18.9s`, Run 5 `19.0s` (Phase A `0` commits across 46 fast ticks + 9 market ticks; Phase B `3` commits for `3` full pulls).
- **`verify:e2e`:**
  - `#1–#17`: **17/17 PASS** (`verify-coldboot-live` 22/0, `verify-palette`, `verify-charts`, `verify-memviews`, `verify-memdetail`, `verify-glide`, `verify-memphone`, `verify-markets-dom`, `verify-nodes-dom`, `verify-degraded`, `verify-nojs`, `verify-origins`, `verify-csp-dom`, `verify-tor`, `verify-future`, `verify-peers`, `verify-superstress` 90/0).
  - `#19–#20, #22, #24–#43`: **23/23 PASS** (`verify-mine` 64/0, `verify-site` 81/0, `verify-thesis` 62/0, `verify-releases-dom` 74/0, `verify-legality` 69/0, `verify-contrast` 32/0, `verify-roles` 72/0, `verify-ground` 43/0, `verify-motion` 25/0, `verify-nav` 129/0, `verify-shell` 89/0, `verify-hydrate` 28/28, `verify-discrete`, `verify-govern` 50/0, `verify-reduce` 31/0, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls` 20/20, `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-coldboot`, `verify-orb`, `verify-stream` 17/0).
  - Pre-existing Windows-only / CI-Linux gates: `#18 verify-explorer`, `#21 verify-terms`, `#23 verify-protocol` (`ERR_UNSUPPORTED_ESM_URL_SCHEME`, covered by CI Linux); `#44 verify-vitals` (Windows local runner contention: `/live/mempool` median LCP **`2904.0 ms ≤ 4350 ms`** matching `-08`'s exact Windows baseline `2904/2992 ms`, worst scripted interaction `176 ms ≤ 400 ms`; `/` and `/learn/sim` declined at `16.8%`/`12.1%` run spread, `/live/markets` untouched at `2784 ms` vs `-08` Windows `3076/2868 ms` — covered by CI Linux).
- **Standalone suites:** `verify:fit` **PASS** (Reactor & all views green) · `verify:perf-runtime` **PASS** · `verify:memstats` **80/0 PASS** · `verify:mobile` **74/2** (only the exact 2 pre-existing Windows-only `320 px` `.keep-cols` font-metric checks `div right=326 > 320` on 18 routes + `/live/network` `2 ≤ 0`, identical to `-08`; `76/0` on CI Linux).
- **`api/_tests`:** **9/9 PASS** (`verify-cors` 17/0, `verify-feeds`, `verify-history`, `verify-markets`, `verify-nodehealth`, `verify-nodes`, `verify-releases-pipe`, `verify-status`, `verify-tx-parse`).

### CI Linux verification (CI Run #385 / `49017026841` on `9c1f939`)

- **Run link:** https://github.com/aqua-019/satoshis-vision-v1/actions/runs/49017026841
- **Jobs:**
  - `typecheck + build + offline gates`: **success** in **56 s** (`19:35:23Z → 19:36:19Z`)
  - `hardening gates`: **success** in **36 m 17 s** (`19:36:21Z → 20:12:38Z`)
- **Key Linux gate counts:** `verify-tracking` **207/0**, `verify-explorer` **82/0**, `verify-terms` **67/0**, `verify-protocol` **62/0**, `verify-hydrate` **28/0**, `verify-cls` **20/0**, `verify-stream` **17/0**, `verify-mobile` **76/0** (`1` skip), `verify-memstats` **80/0**, `verify-vitals` **19/0** (worst scripted interaction `112 ms ≤ 400 ms`).

| Route | CI Run #385 (`#231`) LCP / blocking | Ceiling |
| --- | --- | --- |
| `/` | **`2280 ms` / `20 ms`** | `2500` / `400` |
| `/live/mempool` | **`2436 ms` / `36 ms`** | `4350` / `300` |
| `/live/markets` | **`2428 ms` / `46 ms`** | `2600` / `400` |
| `/learn/sim` | **`2568 ms` / `30 ms`** | `6000` / `500` |

### Live production verification (`https://www.xmr.irish`, 2026-12-12, `v6 · #231`, `main` `d8d4db9`)

- Verified in production: Classic pending tracked transaction pinned and visibly marked (`1` visible marker), Reactor `NEXT` placeholder card visibly marked (`1` visible marker), `0` errors.

### Notes for `ARCHITECTURE.md` patch

- **Classic mempool view (`app/src/mempool/classic.tsx`):** `<ClassicLanding>` / `<ClassicTxFeed>` stays mounted during tracking (Option C); pending tracked transactions carry `data-track-idiom="classic"`, `data-tracked-tx`, `.is-tracked` token highlight, `aria-current="true"`, and `"tracked"` in `aria-label`, pinning as row 0 when outside `DEFAULT_CAP = 14` or excluded by the active tier filter (`≤768 px` continues to hide the feed and mark inside `.mem-table`).
- **Reactor mempool view (`app/src/mempool/reactor.tsx`):** pending tracked transactions mark their `nextBlockCut` placeholder card (`NEXT` or `QUEUED`) in the always-mounted Block stream using confirmed cards' `TRACKED_CARD` highlight (`role="group"`, `aria-current="true"`, `"tracked"` in `aria-label`) without restoring Row 2 / Row 3 while tracking.
- **Network `StreamPanel` (`app/src/pages/network/StreamPanel.tsx`):** `data-stream-renders` counts committed DOM updates via an SSR-safe `useLayoutEffect` rather than render-function invocations under React 18 `startTransition`.
- **Tracking gate (`app/verify-tracking.mjs`):** marker/chip counts use `__xmrVisibleCount` (checking ancestor `display`/`visibility` and non-zero bounding rects, resolving `display: contents` rows through visible descendant boxes).

### Open questions

- none

## 8 · LOOP FEEDBACK

1. **Reactor pre-weights window (`cutIndex == null`):** before the node reports block weights (`cutIndex` is `null`), a pending tracked transaction falls into the `QUEUED` branch and is labelled `"Queued block"`, which asserts a block-placement projection that cannot be made yet. Consider marking the pending transaction without the `NEXT`/`QUEUED` projection claim during that window.
2. **Bundle headroom:** `totalJsRaw` sits at `1,332,481 / 1,332,500` (**`19 B` headroom**) and `lazyJsRaw` at `1,064,940 / 1,065,000` (**`60 B` headroom**). The next code change will need a planned ceiling raise.
3. **Carried from `-08`:**
   - Windows-only ESM gate fix (3 files: `app/verify-explorer.mjs:61`, `app/verify-terms.mjs:428`, and `app/verify-protocol.mjs:40` missing `pathToFileURL(...)` on dynamic `import()`).
   - Per-route `<link rel="modulepreload">` in prerendered HTML (`scripts/prerender.mjs` + Vite manifest).
   - Thin Linux CI LCP headroom on `/` (`2280 / 2500 ms`, `220 ms` margin) and `/live/markets` (`2428 / 2600 ms`, `172 ms` margin).
4. **Tooling:** shared memory setup (the Antigravity side and seed) pending Aqua after `-09`; duplicate memory-server entry in `~/.claude.json` (cosmetic).
- **Execution notes from `-09`:** `§3.2` visibility tightening on `main` (`c489819`) surfaced `reactor` alongside `classic` (folded as `§3.7`); gate visibility helpers must resolve `.mem-tbl__r` (`display: contents`, `styles.css:1814`) via descendant boxes and wait on `[data-mem-detail="tx"]` below `720 px` where `.mempool-search-bar .pill` hides (`styles.css:3862`).
