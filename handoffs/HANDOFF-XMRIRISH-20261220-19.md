---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261220-19
branch: claude/brave-rubin-d2v1p1
target: v7
status: done
archived: true
archived-closed: 2026-12-21
written_by: cowork
owner: claude-code
---

# HANDOFF — V7-02 · the mempool cut: one view (Classic), nine removed, the ⌘K view list gone

Base: `origin/v7` at `99702ce` (`99702ce75b4f263839dcd97f87a30ba2f44edc78`, the #246 merge). `git fetch origin`; if `origin/v7` is anything else, STOP and report. Put the session's assigned `claude/…` branch at `origin/v7` and write this file to `handoffs/HANDOFF-XMRIRISH-20261220-19.md`. **The pull request targets `v7`, never `main`.**

**Visible change, on `v7` previews only:** `/live/mempool` shows the Classic view and nothing else. The view switcher and the Fit / 100% control are gone. ⌘K lists Mempool once, with no per-view entries. An old link such as `/live/mempool?v=reactor` shows Classic. Production is untouched.

**For Aqua, at merge time:** a merge commit, as with #246.

## L2 RESOLUTION (answers to -18's ledger)

- **VERIFY.** #246 merged into `v7` as `99702ce`, a merge commit, on 21 Dec 04:44 UTC. Aqua reports every CI check on #246 green. L2 checked the branch before the merge: files from `main` identical to `main`; `ci.yml` differing only by `v7` in the two branch lists; `SITE_PR` 245, `SITE_REL` 0; `CLAUDE.md`, `.claude/settings.json` and the template unchanged; all five mockup hashes matching the README; no `LINEAGE_RX` match. The preview answered 200 on `/api/xmr/tip` and `/api/xmr/mempool` and served the same app bundle as the earlier `v7` preview. Production is unchanged at `6a0d53a`.
- **ANSWERS.**
  1. *(-18 §8 item 1, README facts for one mockup only)* Accepted. The other four stay uncharacterised until a later docs handoff supplies their facts.
  2. *(item 2, `verify-future`)* Accepted; the error was L2's. `verify-future` runs in `verify:e2e`. From now on the lineage proof is `node verify-future.mjs` against `serve-dist`. No static lineage check is added here.
  3. *(item 3, three gates with their own browser lookup)* Accepted as a later gate-tooling handoff. Do not fix it here. Use the same environment setting as in -18 and note it in §7.
  4. *(item 4, three commits against a final §7)* Ruling: there is no commit count. The handoff's last commit sets `status: done` once every local gate is green, before the push. The real pull request number and the CI result go in your final message, and L2 records them in the next brief.
  5. *(item 5, branch name)* Accepted. In a cloud session the assigned `claude/…` branch stands in for `branch:`, and §7 records it.
- **FINDINGS.** None new.
- **FOLDS.** None. These rulings travel in each brief until the stack's own session lands them in `CLAUDE.md` or the template. Neither file is edited on `v7`.

**Push rule, from this handoff on (Aqua, 20 Dec).** When every local gate is green and you have no open `QUESTION:`, push the branch and open a draft pull request into `v7` without waiting. Then watch its CI. If a gate is red, or anything below says STOP, do not push: report. Never merge. Never push to `main` or `v7`.

## 1 · GOAL

- The mempool page has one view. The registry holds exactly one entry, `classic`. The nine other view modules are deleted, with the code only they used.
- Nothing in the interface offers a choice of view: no switcher, no Fit / 100% control, no per-view entries in ⌘K, in the menus or in the no-JS list.
- Old links keep working: any `?v=` value shows Classic, and `?block=<height>` still opens its block.
- Every gate that remains still proves what it proved about Classic and the shared mempool shell. Gates and checks whose whole subject was a removed view are retired and counted.

This clears the ground for the V7 MoneroMempool, which is built on top of Classic's place in later handoffs. It builds none of it.

## 2 · CONTEXT

Measured by L2 on `v7` at `99702ce` from raw files. Line numbers are from that commit; re-measure before relying on one.

- **The registry:** `app/src/views/mempool-meta.ts` (`MEMPOOL_VIEW_META`, ten entries at lines 97 to 146) and `app/src/views/index.tsx` (ten lazy loaders, lines 86 to 95). The ten ids: `reactor`, `bridge`, `sediment`, `constellation`, `orbital`, `abyss`, `pulse`, `circuit`, `terminal`, `classic`. Only `classic` stays.
- **The page:** `app/src/pages/MempoolPage.tsx`. `useUrlState` for `v` with fallback `classic` (about line 43); the zoom control (lines 139 to 150); the switcher (lines 171 to 200); `FitView` around the wide views (lines 262 to 265); `useDragPan` (line 84).
- **⌘K and the menus:** `app/src/nav/ia.ts` builds `MEMPOOL_VIEW_COL` from the registry (lines 148 to 153, headed "Mempool · N views"). `verify-palette.mjs` reads it (line 83).
- **Gates that mention the views.** Counts are lines matching a removed view's id; some are other uses of words like "terminal" or "bridge", so judge each hit.
  - Wholly about removed views: `verify-fit.mjs` (the four wide views' fit-to-width) and `verify-sediment.mjs` (the Sediment view; it runs in `verify:static`).
  - Heavy: `verify-memviews.mjs` (2,255 lines), `verify-bundle.mjs` (a ceiling per chunk), `verify-tracking.mjs`, `verify-memshell.mjs`, `verify-pageshell.mjs`, `verify-nav.mjs`.
  - Light: `verify-perf`, `verify-memphone`, `verify-redirects`, `verify-reduce`, `verify-glide`, `verify-memstats`, `verify-ia`, `verify-palette`, `verify-discrete`, `verify-hydrate`, `verify-vitals`, `verify-mobile`, `verify-memdetail`, `verify-legibility`, `verify-memperf`, `verify-perf-classic`, `verify-shots`, `verify-gpu`.
- **Where gates are listed:** `app/scripts/ci-shards.mjs` (five shards), the `verify:static` and `verify:e2e` scripts and the named scripts in `app/package.json`, and `app/scripts/verify-all.mjs`. `verify-shards` fails if a gate file is in no shard or in two.
- **`verify-redirects.mjs` line 302:** `/mempool?v=reactor` must still answer 301 to `/live/mempool?v=reactor`. That is the server's redirect and it does not change.
- **Design of record for what comes later, not for this handoff:** `docs/v7-mockups/moneromempool.html`.
- **Rulings:** the plan's M7, "remove the other nine views; old `?v=` links go to classic". Aqua, 16 Dec: the ten-view list in ⌘K goes with the cut.

## 3 · SCOPE

**IN**

1. **Close -18.** In `handoffs/HANDOFF-XMRIRISH-20261220-18.md` set `status: done`, `archived: true`, `archived-closed: 2026-12-20`, and in its §7 the pull request (#246), the merge commit (`99702ce`), the branch it ran on, and "CI green, per Aqua". Nothing else in that file.
2. **The registry:** `MEMPOOL_VIEW_META` and the loader table hold `classic` only. Keep both files and their types; do not redesign the registry.
3. **The page:** remove the switcher, the zoom control and the `FitView` branch. `?v=` is no longer read or written; the page always renders Classic. `?block=` behaves as before. The breadcrumb path drops `?v=`.
4. **Delete** the nine view modules under `app/src/mempool/`, then every file that nothing imports any more. Prove each deletion: `typecheck` and `build` pass, and a grep for its import path finds nothing. `useDragPan` stays unless you can show Classic never needs it.
5. **`ia.ts`:** remove `MEMPOOL_VIEW_COL` and every per-view leaf. Mempool stays one direct entry everywhere.
6. **CSS:** remove `.mp-switcher*`, `.mp-zoom*`, the fit rules, and each removed view's own rule block where its class prefix is used by no remaining file. Leave anything you cannot prove dead, and list it in §7 `NOTES:`.
7. **Copy:** any on-site text or README line that counts mempool views is corrected to describe one explorer. List each in §7.
8. **Gates:** retire `verify-fit.mjs` and `verify-sediment.mjs` if, after reading them, no check in them concerns Classic or shared code. In every other gate, remove only the checks whose subject is a removed view, the switcher or the zoom control. Update the shard table, `package.json` and `verify-all.mjs` to match.
9. **New checks,** in the gates that own each subject:
   - the registry has exactly one entry and its id is `classic`;
   - for each of the nine old ids, `/live/mempool?v=<id>` renders `data-mem-view="classic"`, and with `&block=<height>` the block panel opens;
   - the page has no switcher and no zoom control;
   - ⌘K, the menus and the no-JS list have no per-view entry;
   - the build output has no chunk for a removed view.

**OUT (non-goals)**

- Building any part of the V7 MoneroMempool, its data layer or its text mode.
- Any change to Classic's markup, behaviour or styling. `git diff origin/v7 -- app/src/mempool/classic.tsx` must print nothing. If Classic imports something you need to delete, STOP and return `QUESTION:`.
- `api/`, `vercel.json`, the server redirects, the routes table and the sitemap.
- `handoffs/LOG.md`, `SITE_PR`, `SITE_REL`, `SITE_ERA`, `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, `docs/v7-mockups/`.
- The browser-lookup fix from -18 item 3. The X account list.

## 4 · CONSTRAINTS

- **Gate changes are the risk here.** Every removed or changed assertion is re-judged by `director-quality` before the push. A check may go only because its subject no longer exists. No check about Classic, the shared shell, tracking, honesty, performance or phones is weakened to make a run pass. If one fails, classify it: (a) your change caused it, so fix the code; (b) it cannot hold any more for a reason this brief did not foresee, so STOP and return `QUESTION:`.
- **Count identity, per touched gate, in §7:** checks before − retired + added = after, with the live run's totals. Take "before" from a run on the untouched base.
- **Probe the new checks:** for each new check, show once that it fails when its subject is broken (for example, a second registry entry, or the switcher restored), then restore.
- **Honesty and phones stay green:** `verify-allreal-dom`, `verify-degraded`, `verify-feedstatus`, `verify-memphone`, `verify-mobile`.
- **Bundle:** it must shrink. Delete the ceilings for removed chunks. A remaining ceiling may be lowered, never raised. Report total and lazy JS before and after.
- **Git:** no amend, no rebase, no force-push. Group commits by part (close -18; app code; gates; this handoff). Ask before any Vercel deployment; the branch preview builds by itself on push.
- **Fix rounds:** if CI is red after the push, each fix is one new commit with a "fix round n" note in §8, pushed under the same rule. After two rounds still red, STOP and report.
- **Mockup files:** not needed here. Do not read them.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths. Never read, print or ask for a token or an environment value.
- **Pull request number:** predict it at write-back for §7's `pr:` line; state the real one in your final message. On a miss, say `PREDICTED N, GOT M`.

## 5 · DONE-CRITERIA

- [x] `MEMPOOL_VIEW_META` has one entry, `classic`. `git ls-files app/src/mempool` lists none of the nine removed modules. (section 7; merged as #247, a91ab1e)
- [x] `git grep -nE "mempool/(reactor|bridge|sediment|constellation|orbital|abyss|pulse|circuit|terminal)\b" -- app/src` prints nothing. (section 7; merged as #247, a91ab1e)
- [x] `git grep -n "mp-switcher\|mp-zoom\|MEMPOOL_VIEW_COL" -- app/src` prints nothing. (section 7; merged as #247, a91ab1e)
- [x] `git diff origin/v7 -- app/src/mempool/classic.tsx` prints nothing. (section 7; merged as #247, a91ab1e)
- [x] The five new checks in §3.9 exist, pass, and each was shown to fail on a broken subject. (section 7; merged as #247, a91ab1e)
- [x] `typecheck`, `build`, `verify:static`, `verify:bundle` (0 raises, totals lower than base), every `api/_tests/verify-*.mjs`, and the six offline app gates: green. (section 7; merged as #247, a91ab1e)
- [x] Locally against `serve-dist`: every browser gate you changed, plus `verify-allreal-dom`, `verify-degraded`, `verify-memphone`, `verify-mobile` and `verify-future`: green. `verify-shards` green. (section 7; merged as #247, a91ab1e)
- [x] `git diff --name-only origin/v7 HEAD` shows no path under `api/`, no `vercel.json`, no `CLAUDE.md`, nothing under `.claude/` or `docs/v7-mockups/`, and not `handoffs/LOG.md`, `handoffs/_TEMPLATE.md` or `siteVersion.ts`. (section 7; merged as #247, a91ab1e)
- [x] -18's handoff file is closed as in §3.1. (section 7; merged as #247, a91ab1e)
- [x] §7 is complete: files deleted, checks retired (gate · check · why), count identities, bundle before and after, copy corrected, CSS left in place, `LOG-LINE:`, `NOTES:`. This file's `status:` is `done`. (section 7; merged as #247, a91ab1e)
- [ ] Pushed, the draft pull request into `v7` open, and its own CI green on the latest commit (all 5 shards and `hardening gates`).

## 6 · VERIFY COMMANDS

```
git fetch origin && git rev-parse origin/v7
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
node scripts/serve-dist.mjs &
npm run wait-preview
node verify-shards.mjs
for f in verify-memviews verify-memshell verify-tracking verify-nav verify-palette verify-memphone verify-mobile verify-allreal-dom verify-degraded verify-future; do node "$f.mjs" || exit 1; done
cd .. && git diff --name-only origin/v7 HEAD && git diff --stat origin/v7
```

Add to the browser loop every other gate you changed. The full suite runs in the pull request's CI.

**Before merge** (L2 checks the preview): `/live/mempool` and `/live/mempool?v=reactor` both show Classic with no switcher; `/live/mempool?block=<a recent height>` opens the block; ⌘K lists Mempool once; the label reads `v6 · r0`; `/api/xmr/tip` and `/api/xmr/mempool` answer 200.

## 7 · REPORT

status: done
archived-closed: 2026-12-21
pr (into v7): #247 (https://github.com/aqua-019/satoshis-vision-v1/pull/247), merged into `v7` as merge commit `a91ab1e` (`a91ab1e7f31f7d4f804bff916bc659d7a6226d98`); ran on the branch `claude/brave-rubin-d2v1p1`; CI green on `b53a245`, per the session. (Predicted #247 at write-back; got #247.)
branch (the session's): `claude/brave-rubin-d2v1p1`, cut from `origin/v7` `99702ce`; it stands in for `branch:` (L2 answer 5). Pushed only there; never `main`, never `v7`.
commits: 1 · `9323ae3` close -18 (§3.1, that file only) · 2 · `3404605` app cut: registry, loader, page, ia, palette, home copy, CSS, 17 deleted files · 3 · `5e10a08` comments that described the switcher — AND, undisclosed in its own message, the deletion of `app/verify-fit.mjs` and `app/verify-sediment.mjs` (see deviation 1) · 4 · `bfbedc5` `fix(mempool)`: the phone heartbeat keeps its own row (`styles.css`, one rule; see deviation 2) · 5 · `09f87a1` gates, lists, CI comment; its body carries the correction of commit 3's record · 6 · this handoff (status done). No amend, no rebase, no force-push.
base SHA (v7): `99702ce75b4f263839dcd97f87a30ba2f44edc78`, as briefed; re-fetched before the push and unchanged.
node version(s): Node `v22.23.5`; browser gates on Chrome for Testing `158.0.8127.88`. The three gates with their own browser lookup (`verify-future`, `verify-allreal-dom`, `verify-degraded`) ran under the same `PLAYWRIGHT_BROWSERS_PATH` shim as -18 (L2 answer 3), set for every browser run alike. All browser runs used the ordinary network: inside a private network namespace Chromium reports itself offline and `verify-memphone` §8 reds on base and head alike, so no result from that environment is used here.
files deleted (path · proof nothing imports it): 19. For each, a grep of its import path (`/<name>` with or without extension, in `from` or `import(`) over `app/src`, `app/*.mjs` and `app/scripts` finds 0 hits, and `typecheck` and `build` pass without it.
  - views (9): `app/src/mempool/{reactor,bridge,sediment,constellation,orbital,abyss,pulse,circuit,terminal}.tsx` · 0 importers each (the loader table was their only one).
  - their own parts (5): `app/src/mempool/{abyss,bridge,circuit,orbital,pulse}-instruments.tsx` · 0 importers each (only their views imported them).
  - shared by those views only (3): `FitView.tsx`, `useFitToView.ts`, `useMemCanvas.ts` · 0 importers each. Classic imports none of them, so §4's STOP never applied. `useMemCanvas` re-exported `canvasColor` for the five canvas views, all deleted; nothing else imported it from there. `useRibbonGlide` and `useLadderAnchor` stay: Classic imports them. `useDragPan` stays: `MempoolPage` still pans Classic, which is wider than its canvas at 1440.
  - gates (2): `app/verify-fit.mjs`, `app/verify-sediment.mjs` · no `import` anywhere, and no name left in `package.json`, `ci-shards.mjs`, `ci.yml` or `verify-all.mjs`.
checks retired (gate · check · why its subject is gone). Counts come from the diff of each gate's assertion lines, base run against head run, with numbers normalised. A line present on both sides with different wording is listed as re-pointed or reworded, not retired.
  - `verify-fit` · whole gate, 44 · the fit-to-width of the four wide views through `FitView` / `useFitToView`, all deleted; Classic was never fit-enabled (`FitView` excluded it), so no check concerned Classic or code that remains.
  - `verify-sediment` · whole gate, 5 · 4 on `sediment.tsx` (imports, strata slicing, aspect ratio) are gone with the file; the fifth, `data/map.ts` keeps `BLOCKS_CAP = 100`, is shared code and moved to `verify-confirmations`.
  - `verify-memviews` · 261 · the nine views' deep links, cross-view stat parity, tracked-tx idiom, 0→10 depth, 390px, reduced motion, canvas count and per-view overlap sweeps, plus switcher-driven navigation. The Sediment-vehicled stride probe is RELOCATED, not dropped: its subject, `BarSeries`'s final-label guard (`charts.tsx`, #167), still renders on `/live/network`, so `verify-chartkit` now locks it statically (2 checks, below), and a runtime overlap probe there is deferred to §8.
  - `verify-tracking` · 153 · the nine views' tracking idiom across scenarios. 3 more RE-POINTED: the planted visibility control (`display:none` must turn the visibility check red while raw `querySelectorAll` stays green) now runs on Classic.
  - `verify-memstats` · 44 · per-view parity lines for the nine. 10 REWORDED: the same checks, whose view list now reads `(classic)`.
  - `verify-memdetail` · 29 · the removed views' tracking inspectors (highlight, panel kept mounted, depth read-out, count-up), and the cross-view stat agreement, which one view cannot fail.
  - `verify-glide` · 9 · Reactor's tile glide. Classic's glide checks, including scenario 4 under reduced motion, remain.
  - `verify-memshell` · 58 · per-file canvas, glow-sprite and `useTick` checks on deleted files; the `.mem-canvas` declares-both-axes check (the rule went with `useMemCanvas`); "MempoolPage derives the view count" (the string it guarded is gone). 1 REWORDED: the registry parse now lists one id.
  - `verify-ia` · 5 · the `MEMPOOL_VIEW_COL` column checks (exported, header count, each view once, links name a view). 1 REWORDED: the registry parse.
  - `verify-chartkit` · 15 · `MemViewShell`, tracked-tx and shared-stats checks on five deleted views.
  - `verify-nav` · 17 · the view-change history checks (§4a: `?v=` pushes one entry, `?block=` survives a view change, Back returns to the previous view) and the switcher list's stagger cascade, with its reduced-motion half (§6). 1 RE-POINTED: §3b, `.mp-canvas-scroll` scrolls and Back restores it, now on Classic.
  - `verify-discrete` · 21 · §0, §1 and §2, the switcher list's discrete `display` transition (the `allow-discrete` declaration, instant open, delayed exit, instant open and close under reduce). 1 RE-POINTED: §6 now checks the palette veil's `@starting-style` block, where it checked both surfaces.
  - `verify-reduce` · 5 · the removed views under reduced motion. 2 RE-POINTED: Classic still under reduce, and its live-page control is now `/live/mempool?tier=high`.
  - `verify-memphone` · 0 · 2 RE-POINTED: 1h and 1i (the reduced-motion table lays out as rows and keeps its full column set) ran on the 1440 reduced-motion table, a state that only removed views produced; they now measure the 721–768 band, at 760×1024 under reduce, where Classic's shared table renders.
  - `verify-mobile` · 1 · "Terminal pans", the one phone pan check; Classic reflows on a phone.
  - `verify-palette` · 0 · 6 RE-POINTED: the ranking fixture typed "sim" (Sediment vs Simulators) and now types "sur" (Attacks survived vs Superstress hub), and the two-ArrowDown target moved from `/live/mempool?v=reactor` to `/operate/superstress`.
  - `verify-pageshell` · 3 · Terminal's nested `.rail` stays visible, Terminal did not opt into reflow, Terminal still pans: Terminal is gone. 1 RE-POINTED: the shell-level NetRail is still collapsed, now on `/live/mempool@1024`.
  - `verify-perf` · 0 · §7 RE-POINTED: the live-interval census ran on `?v=constellation` and now runs on Classic, behind a guard that reds if Classic never mounted; the ≤4 ceiling is unchanged.
  - `verify-hydrate` · 0 · 1 RE-POINTED with the same line text: the late-chunk interaction moved from the switcher and Orbital to Classic's search form. Its other 7 differing lines differ only by chunk hash.
  - `verify-vitals` · 0 · 1 RE-POINTED with the same line text: the `/live/mempool` interaction moved from the switcher to Classic's search form.
checks added (gate · check · the probe that failed it). Every probe was restored by `git checkout -- <file>`, `git status --short`, an empty `MUTATION|BREAK TEST` grep, and a rebuild before any re-measure.
  1. registry has one entry, `classic` · `verify-memshell` (2: `MEMPOOL_VIEW_META` ids are exactly `[classic]`; `VIEW_COMPONENTS` keys are exactly `[classic]`) · P1 added a `reactor` entry → red "ids: [classic, reactor]"; P2 added a second component key → red "keys: [classic, reactor]"; P3 made the list unparseable → red "ids: []".
  2. each old `?v=<id>` renders Classic, and `&block=` opens the panel · `verify-memviews` (29: a fixture precondition, a plain `?block=` control, then per id: mounts `data-mem-view="classic"`, holds no other `data-mem-view`, and `?v=<id>&block=<h>` opens the block panel naming `<h>`) · b3 (the page mounting nothing for an unknown `?v=`) → 30 red; b4b (the block panel not opening under `?v=`) → 10 red; probe8 (`pulse` mounted beside Classic) → red "found [classic, pulse]"; probe7, a gate-side probe of the controls → the fixture precondition, the plain `?block=` control and five scan controls red, so the absences cannot pass on an empty or unsettled page.
  3. no switcher and no zoom · `verify-memviews` (28: 1440×900 and 390×844, on `/live/mempool` and `?v=reactor`: no switcher/zoom/fit-wrapper element, no button or link reading "Fit", "100%" or a removed view label, no `?v=` in the breadcrumb, plus four controls that the page settled and was scanned) and `verify-nojs` (the prerendered page holds no switcher, zoom or fit wrapper) · b1 (switcher restored) → red "1 matched: button.mp-switcher__trigger" and "button \"reactor\""; b2 (a Fit button and a `?v=classic` crumb) → red on both; the no-JS check run against the base build → red "13: div.mp-switcher, button.mp-switcher__trigger, …".
  4. no per-view entry in ⌘K, menus or the no-JS list · `verify-ia` (2: no IA leaf links `?v=` or carries a removed view's label; `ia.ts` exports no `MEMPOOL_VIEW_COL`), `verify-palette` §5b (2: a control that typing filters, then none of the 10 removed labels surfaces a per-view row; "Ops Bridge" is the shipped label of `bridge`), `verify-nojs` (no link, button or list item names a removed view) · ia-P1 (an `Orbital` `?v=` leaf) → 2 red; ia-P2 (the export restored) → red; ia-P3 (a `Terminal` leaf with no `?v=`) → red, so the label clause is live; ia-OB and palette OB (an "Ops Bridge" leaf at `/live/mempool#ops`) → exactly one red in each, naming it; no-JS on the base build → red listing the nine labels.
  5. no chunk for a removed view · `verify-bundle` (2: a control that Classic ships as exactly one lazy view chunk; no chunk for any of the nine, checked by facade module and by name) · run against the base build → red "no chunk for a removed mempool view (9 ids checked by facade module and by name)". The control's first version matched nothing on the head and read "(none)"; it was corrected before use, so a control that finds nothing reds rather than passes.
  Also added: `verify-chartkit` (2, the static lock of the stride guard: the forced final label is `(i === n - 1 && !finalLabelCollides)` and no unguarded `|| i === n - 1` exists; `finalLabelCollides` is computed from the two labels' gap) · P1 (the guard reverted) → (i) red; P2 (`finalLabelCollides` made constant) → (ii) red; director-quality's own M3 (an unguarded clause added beside the guarded one) → (i) red. `verify-confirmations` (1, relocated from `verify-sediment`) · conf-P1 (`BLOCKS_CAP = 99`) → red "found 99". `verify-nojs` (4 total, counted under 3 and 4 above).
count identities (gate · before − retired + added = after · live totals). "Before" is the untouched base built and run on this machine. Retired and added are base-only and head-only assertion lines, so a re-pointed or reworded check counts on both sides.
  - static: `verify-memshell` 79 − 59 + 3 = 23 · 23/0 · `verify-ia` 53 − 6 + 3 = 50 · 49 passed, 1 fixtured, 0 failed · `verify-chartkit` 50 − 15 + 2 = 37 · 37/0 · `verify-confirmations` 6777 − 0 + 1 = 6778 · 6778/0 · `verify-shards` 24 − 0 + 0 = 24 · 24/0 · `verify-bundle` 31 − 0 + 2 = 33 · 33/0 · `verify-fit` 44 − 44 = 0 (file deleted) · `verify-sediment` 5 − 5 + 0 = 0 (4 retired, 1 moved to confirmations).
  - browser: `verify-memviews` 301 − 265 + 61 = 97 · 97/0 · `verify-tracking` 207 − 156 + 3 = 54 · 54/0 · `verify-memstats` 80 − 54 + 10 = 36 · 36/0 · `verify-memdetail` 39 − 29 + 0 = 10 · 10/0 · `verify-glide` 21 − 9 + 0 = 12 · 12/0 · `verify-palette` 50 − 6 + 9 = 53 · 53/0 (the ninth line is the cold-boot precondition for the page §5b opens) · `verify-nav` 151 − 18 + 1 = 134 · 134/0 · `verify-nojs` 38 − 0 + 4 = 42 · 42/0 · `verify-discrete` 51 − 22 + 1 = 30 · 30/0 · `verify-reduce` 31 − 7 + 2 = 26 · 26/0 · `verify-memphone` 451 − 2 + 2 = 451 · 451/0 · `verify-mobile` 80 − 1 + 0 = 79 · 79 passed, 1 skipped (the same skip as base) · `verify-hydrate` 29 − 8 + 8 = 29 · 29/0 · `verify-perf` 23 − 1 + 1 = 23 · 23/0 (the line-counting instrument reads 24 on both sides because it counts the `All perf assertions passed.` line) · `verify-pageshell` 484 − 4 + 2 = 482 · 482/0 (the second added line is a floor: the NetRail is in the DOM, so the collapse check is not asserting over an empty set) · `verify-vitals` 19 − 0 + 0 = 19 · 19/0 · `verify-cls` (untouched) 20 − 0 + 0 = 20 · 20/0, healthy `/live/mempool` CLS 0.0001 (0.2002 before deviation 2's fix)
  - untouched, and green on both sides with identical assertion sets: `verify-allreal-dom` 21 · `verify-degraded` 61 · `verify-future` 158, including no MoneroSpace lineage claim in the tree.
  - census, by the controlled instrument (CLAUDE.md's six figures plus two): files 101 → 99 · gates 97 → 95 · `verify:static` 26 → 25 · `verify:e2e` 45 → 45 · shard gates 50 → 49 · CI invocations 95 → 93 · CI distinct 87 → 85 · npm-only 4 → 4 · orphans 6 → 6. Its first run mis-parsed the shard table's command strings; its "gates in CI not found on disk" control caught it before any figure was used.
director-quality verdict: PASS, round 3, zero open findings. It re-judged every removed or changed assertion over three rounds. Round 1: FAIL, 6 findings (1 MEDIUM, the stride probe retired while its subject survives; 1 LOW-MEDIUM, the `5e10a08` record; 4 LOW: a vacuous `openAt` wait, a false `verify-mobile` comment, "Ops Bridge" missing from the removed-label lists, a `verify-bundle` comment). Round 2: every code finding CLOSED with two-polarity transcripts, including its own M1 and M3 mutations of the `verify-chartkit` lock; the CLS fix accepted as class (a) with `verify-cls` unchanged (0.2002 → 0.0001). Round 3: the record finding CLOSED on reading the gates commit body and deviation 1. Findings went 6 → 1 → 0, and no fingerprint recurred.
bundle (total JS, lazy JS: before → after; ceilings removed or lowered): total JS 1,335,494 → 1,089,237 B raw (−246,257) · lazy JS 1,067,051 → 822,071 B raw (−244,980) · eager JS 268,443 → 267,166 B raw · eager gzip 90,551 → 90,071 B · CSS gzip 21,374 → 20,087 B · chunks 80 → 66 · `/live/mempool` first load 103,143 → 100,453 B gzip; every route's first load is lower. No per-chunk ceiling existed for any removed view, so none was deleted. Lowered: `cssGz` 21,700 → 20,500 · `lazyJsRaw` 1,067,250 → 822,500 · `totalJsRaw` 1,335,750 → 1,091,000 · `/live/mempool` 107,000 → 104,500 · `CHUNK_COUNT` 76 → 66 (width ±4 unchanged). Unchanged: `eagerJsRaw` 280,000 and `eagerJsGz` 96,000. Raised: none. The base build red-checks against the new ceilings (CSS, lazy, total, chunk count and the removed-chunk check all red), and an inflate-by-5 KB probe on the head reds lazy, total and the route.
copy corrected (path · before → after):
  - `app/src/pages/home/sections.ts` meta · `${N} mempool views · network · markets` → `mempool explorer · network · markets`
  - `app/src/pages/home/sections.ts` body · `The chain as it happens. ${N} ways of seeing one pool of unconfirmed transactions.` → `The chain as it happens. One explorer for the pool of unconfirmed transactions and the blocks that clear it.`
  - `app/src/nav/CommandPalette.tsx` placeholder · `Jump to anything — page, tab, simulator, mempool view…` → `Jump to anything — page, tab, simulator, block or tx…`
  - `app/src/nav/CommandPalette.tsx` empty state · `Try a mempool view, a simulator, or a chapter.` → `Try a block height, a simulator, or a chapter.`
  - README: no line counts views (`app/README.md:29` says "registry of mempool views" with no count). The design notes under `claude/` and `docs/` that count views are historical records, not on-site copy or a README, and are left.
CSS left in place (selector · why not provably dead):
  - `.mp-canvas-scroll > *:not(.mp-view--fit)` (two rules, `styles.css`) · no element carries `.mp-view--fit` any more, but the `:not()` adds specificity the rules may depend on against other `.mp-canvas-scroll` rules; removing the clause changes the cascade, which is not provably neutral.
  - `.spin-slow`, `.spin-med` · not proven unused outside the deleted views by a full class-usage sweep.
  - keyframes · not audited one by one; a keyframe used only by a deleted view is dead weight, not a defect.
  - stale comments that name removed views or the switcher: `styles.css:228` and about `:3115–3121`, `styles-theme.css:11` and `:349`, `chart-kit.tsx:87` and `:103`, `mempool-meta.ts:81–82`. Comments, so neutral; listed for a docs pass.
  Removed and proven dead: `.mp-switcher*`, `.mp-zoom*`, the fit rules, `.mem-canvas`, and `.mblock` with its indigo and phosphor overrides (at `99702ce` only `constellation.tsx` and `reactor.tsx` used `.mblock`; at head only comments name it).
gates (name · result), on the final tree (entry chunk `index-x2ry0ey-.js`, served identity checked):
  - `typecheck` exit 0 · `build` exit 0 · `verify:static` exit 0, all 25 members · `verify:bundle` 33 passed, 0 failed, 0 raises, totals lower.
  - `api/_tests/verify-*.mjs`, all 12 exit 0 on base and on head, with identical output.
  - the six offline app gates: `verify-tiers`, `verify-cbpending`, `verify-stale`, `verify-confirmations`, `verify-txdetail`, `verify-feedcache` · all exit 0 · `verify-shards` 24/0.
  - against `serve-dist`, all 52 browser gates in one run (the 45 `verify:e2e` members, the four standalone shard gates, and the npm-only `verify-pageshell`, `verify-memperf`, `verify-perf-classic`): 52 of 52 exit 0, against the final build (`index-x2ry0ey-.js`, served identity checked). `verify-hydrate` was then re-run alone after its `waitForFunction` fix: 29 passed, 0 failed. `verify-perf-classic` reports INCONCLUSIVE on this machine's renderer and exits 0, as it did on base. `verify-memperf` passes vacuously (no canvas view is left to sample; §8).
  - `verify-bands` prints 52 passed, 0 failed, but exits 0 even when red (§8).
deps added: none (no `package.json` dependency or lockfile change).
deviations from spec:
  1. COMMIT RECORD. Commit `5e10a08` is titled and described as comments only. It also deleted `app/verify-fit.mjs` (516 lines) and `app/verify-sediment.mjs` (128 lines), while at that commit `verify-sediment.mjs` is still a member of `verify:static`, and `verify-fit.mjs` is still the `verify:fit` script and an entry of shard 1 in `app/scripts/ci-shards.mjs`. So `5e10a08` alone does not run: the `verify:static` chain and shard 1 stop on a missing file. Nor does `bfbedc5`, which sits on it; a bisect landing on either hits this. The gates commit `09f87a1` removes the references and says so in its body. The brief forbids amending, so the record is corrected there and here. Never cherry-pick or revert `5e10a08` without `09f87a1`.
  2. A UI change on top of the cut, found by a gate rather than planned. On phones the switcher had `flex: 1 1 100%` inside `.mp-chrome__right`, which held the heartbeat group on its own row. With the switcher gone, the group sat beside the breadcrumb while the pill read "loading", then wrapped below once it read live: a layout shift of 0.2002 at 390×844 in `verify-cls` (base 0.0001). Classified (a), my change, and fixed in the app with the gate untouched: `.mp-chrome__right { flex: 1 1 100%; }` inside the existing `max-width: 768px` block. `verify-cls` then read 0.0001. `classic.tsx` is untouched.
  3. Six commits, not four. App code spans three (`3404605`, `5e10a08`, `bfbedc5`), because a defect found after a commit gets a new one when amending is not allowed. They are still grouped by part.
  4. RE-POINTING. Where a check's subject was Classic, the shared shell, tracking, phones or performance but its vehicle was a removed view, it was moved onto Classic rather than retired (listed above). The brief's rule is that a check goes only when its subject is gone; for these the subject was still there.
  5. `verify-hydrate` and `verify-vitals` now interact with Classic's search form, not its block tiles. Neither harness serves feed data, so every tile is a placeholder with no handler; a tile click timed out (hydrate red) or skipped (vitals) on the clean head. Shown both ways: green on the clean head, and red on both when the submit stalls 600 ms and never writes `?block=` (MB2: hydrate red, vitals worst interaction 656 ms > 400).
  6. Two waits fixed on lines this change touches. `verify-memviews` `openAt`, added in this change, first copied `open()`'s pre-existing wait on a selector that matches nothing; it now waits for a non-zero `data-memstat-value`. Fail side: on a page with no data the old wait resolved in 15 ms and the new one timed out at 4,006 ms. `open()` itself is unchanged and deferred to §8. `verify-hydrate`'s `waitForFunction` passed its options object as the page-function argument, so its 5 s bound was never applied and Playwright's default timeout governed; it now passes `null` first, and the re-run is green under the real 5 s bound.
  7. Delegation. The lead wrote the app cut and the gate edits outside the two workers' files; two `test-engineer` workers trimmed `verify-memviews` (worker 1) and `verify-tracking`, `verify-memstats`, `verify-memdetail` and `verify-glide` (worker 2). No `director-build` was spawned: two concurrent workers is under the threshold of three. `director-quality` was spawned for the mandatory re-judgment of gate changes and proved its spawn mode by attempting its delegation tool in round 1. A `design-reviewer`, a different agent from the builder, reviewed screenshots of head against base on fixture data: 390, 760 and 1440, the `?v=reactor` link, `?block=` and ⌘K. Round 1: REQUEST-CHANGES, 2 findings. Both were withdrawn in round 2. On the 760 order, measured element boxes put the pill BELOW the breadcrumb on head (breadcrumb y 112, pill y 136), where base had it above; the reviewer had read the base shot as head. On the block panel at 1440, it is open, but it lives in `.mp-canvas-scroll`, beyond a full-page capture's reach; a capture scrolled inside that container shows it. Final verdict: APPROVE.
scope sweep: `git diff --name-only origin/v7 HEAD` plus this file = 68 paths: 38 under `app/src` (17 deleted, 21 changed), 25 `app/verify-*.mjs` (2 deleted, 23 changed), `app/package.json`, `app/scripts/ci-shards.mjs`, `.github/workflows/ci.yml` (one comment), and the -18 and -19 handoffs. Nothing under `api/`, no `vercel.json`, no `CLAUDE.md`, nothing under `.claude/` or `docs/v7-mockups/`, and not `handoffs/LOG.md`, `handoffs/_TEMPLATE.md`, `siteVersion.ts`, `routes.mjs` or the sitemap. `git diff origin/v7 -- app/src/mempool/classic.tsx` prints nothing. The two §5 greps print nothing. No local machine path appears in the diff; the only `/home/` hits are the repo path `app/src/pages/home/`.
LOG-LINE:
  - XMRIRISH-20261220-19 · done · v7 — V7-02 the mempool cut: one view (Classic). Nine views, the switcher, the Fit/100% control, `FitView` and the per-view ⌘K and menu entries removed (19 files deleted); any `?v=` shows Classic and `?block=` still opens its block; five new checks, each probed; `verify-fit` and `verify-sediment` retired; total JS −246 KB, lazy JS −245 KB, five ceilings lowered, none raised · PR PREDICTED #247
NOTES:
  - `v7` track handoff: `handoffs/LOG.md` is not edited here. The `LOG-LINE:` is staged for the future fold into `main` and carries `· v7 —` and no `· r<k> —` token.
  - The server redirect `/mempool?v=reactor` → `/live/mempool?v=reactor` (`verify-redirects`) is unchanged and still passes; the page now ignores the `v`.
  - `verify-all.mjs` derives its lists from `package.json`'s chains and never named `verify-fit` or `verify-sediment`, so it needed no edit.
  - `verify-lib.mjs`'s `ROUTES` test surface drops the four `?v=` entries (53 → 49), so a shot sweep of `/live/mempool` now means the only view there is.
  - `verify-memperf` (npm-only, untouched) now measures no canvas view and reports one line; it is inert until a canvas view exists (§8).
  - No human has seen the rendered result. The only looks are screenshots on fixture data: the design-reviewer reviewed them, and the lead viewed two.
open questions: none blocking. For L2 in §8: QUESTIONS 1–4.

## 8 · LOOP FEEDBACK

- **2026-12-21 · gate convergence (director-quality).** Round 1: 6 findings · round 2: 1 · round 3: 0. No fingerprint recurred, and the count fell every round.
  - R1 fingerprints:
    1. `app/verify-memviews.mjs` · retired the stride probe while its subject (`BarSeries` #167, `/live/network`) survives · MEDIUM
    2. commit `5e10a08` · false commit record (said comments only, deleted two gates) · LOW-MEDIUM
    3. `app/verify-memviews.mjs` · `openAt` copied a vacuous wait · LOW
    4. `app/verify-mobile.mjs:451` · comment claimed no view pans at all · LOW
    5. `app/verify-ia.mjs`, `app/verify-palette.mjs` · removed-label lists missed "Ops Bridge" · LOW
    6. `app/verify-bundle.mjs` · `CHUNK_COUNT` note said deleted stems were the views' alone · LOW
  - R2: 1–6 closed except 2, which closed in R3 on reading the gates commit body and §7 deviation 1. Director-quality also accepted, as class (a), the one defect the FULL RUN found rather than review: `verify-cls` read 0.2002 on phones once the switcher was gone, and the fix was made in the app (§7 deviation 2).
  - Extrapolation for a round 4: no code finding expected. The remaining risk is CI's environment, not the diff.
- **Workers.** Two `test-engineer` seats returned DONE. Their assumptions were triaged in session. The written record is director-quality's: 19 items ACCEPTED in round 1, plus the six findings above. Every DEFERRED item follows.
- **DEFERRED — each with its reason:**
  1. **`verify-bands` is a CI gate that cannot fail.** It prints its failures but exits 0 whatever it found. Fix: `process.exit(r.finish())`. Not this change's subject, and a change to gate tooling; escalated for L2 to place.
  2. **`BarSeries`' final-label guard is locked statically only** (`verify-chartkit`, 2 checks, probed both ways). Its runtime proof rode on Sediment. A runtime overlap probe on `/live/network` belongs with that page's gates.
  3. **`verify-vitals`' fixture is stale and pre-existing.** It returns `txs` / `id` where `data/map.ts` reads `recent_txs` / `txid`, and its blocks carry no `hash`, so `/live/mempool` renders no data there. Its interaction is therefore the search form, a lighter one than the tile click it can no longer make. A fixture refresh would let it measure a heavier one.
  4. **`verify-hydrate`'s harness serves no feed data** (the API is held, then answers 501), so it also cannot click a tile. It is the same kind of limit as 3, but by design.
  5. **Classic's desktop pan is unasserted.** At 1440 Classic's natural width is about 1,608 px in a canvas of about 1,180 px, about 428 px of pan. `verify-memviews` scenario 9 reports it; nothing asserts it. Before V7-02 the pan was asserted only through the views that are gone.
  6. **`verify-memviews` `open()` waits vacuously (pre-existing).** It waits on `[data-memstat-value="txCount"]`, which matches nothing, so the wait resolves at once. `openAt` (new) does not copy this; `open()` is untouched.
  7. **Fourteen `waitForFunction(fn, { timeout })` calls pass their options as the page argument, so their bound is never applied** (pre-existing; counted by top-level arguments over all 122 calls in `app/verify-*.mjs`). `verify-coldboot-live` ×3, `verify-future` ×3, `verify-hydrate` ×2 (`:764`, `:913`), `verify-memstats` ×1, `verify-memviews` ×1 (`:1011`), `verify-releases-dom` ×4. The one on a line this change wrote (`verify-hydrate`'s mempool interaction) is fixed.
  8. **`verify-memperf` is inert.** No canvas view is left, so it passes vacuously, and its header still names `useMemCanvas`. On base it was red twice (Sediment and Pulse p5 fps at 6× throttle); npm-only, never in CI. Retire it or point it at the V7 MoneroMempool when that exists.
  9. **Stale comments that name removed views or the switcher:** the CSS and source comments listed in §7, `app/scripts/routes.mjs:138` "(6 views)" (the routes table is out of scope here), and the docblocks of `mempool-shared.tsx` that name six views. Also `verify-shards.mjs:10` "(25 → 26 gates)", a stale historical note.
  10. **Three orphan gates still name removed views:** `verify-desktop`, `verify-v508`, `verify-responsive`. They are wired to neither npm nor CI, so a fix could not be proven; same reasoning as CLAUDE.md's stale-literals entry.
  11. **CSS this change could not prove dead:** see §7 "CSS left in place".
- **Design review (design-reviewer):** round 1 REQUEST-CHANGES with 2 findings, round 2 APPROVE with 0. Both findings were withdrawn against measurements (§7 deviation 7). PRE-EXISTING, identical on base and head, and none caused by this change:
  - a `?block=` deep link at 1440 opens the panel about 1,700 px down inside `.mp-canvas-scroll` (head y 1709, base y 1762), so the reader lands on the ladder, not the panel; at 390 the page scrolls to it;
  - the block panel renders "Long-term wt NaN KB" when the block has no `long_term_weight`. The lead measured the same `NaN` in the base panel's text. Live data cannot reach it, because `api/xmr.js:1238` sends `long_term_weight || 0`, but that fallback shows a confident "0.0 KB" for a missing field, which is the zero-fabricated-values question in another form;
  - at 1440 the fee-tier cards, the confirmations strip, the projected-block bar and the block panel's right-hand cells run past the viewport (Classic's desktop pan, DEFERRED 5);
  - the search placeholder truncates to "…tx / bl" at 390.
- **Environment note for the next session.** In this cloud container, a private network namespace makes Chromium report itself offline, so `verify-memphone` §8 reds on base and head alike. Run browser gates on the ordinary network. The three gates with their own browser lookup need the `PLAYWRIGHT_BROWSERS_PATH` shim (L2 answer 3, unchanged).
- **INFERRED (where the brief was silent).** The brief says a check may go only when its subject is gone. It did not say what to do with a check whose SUBJECT survives but whose VEHICLE was a removed view. Inferred: re-point it onto Classic (§7 deviation 4). Director-quality accepted each one.
- **QUESTIONS for L2** (none blocking):
  1. Which handoff fixes `verify-bands`' exit code (DEFERRED 1)? It is wired into `verify:static` and reports green whatever it finds.
  2. Refresh `verify-vitals`' mempool fixture so the interaction can be a tile click again (DEFERRED 3), or accept the search form as the measured interaction?
  3. Classic's desktop pan (DEFERRED 5): assert the pan as it is, or treat it as a layout to fix when the V7 MoneroMempool replaces Classic's place?
  4. The block panel's missing-field handling (design review, above): `NaN` on a missing `long_term_weight`, and the API's `|| 0` turning a missing field into a confident 0. Which handoff owns it?
- **CI fix rounds:** none yet.
