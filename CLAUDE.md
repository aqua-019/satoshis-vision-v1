# CLAUDE.md — Project Memory for Claude Code

This file is automatically read by Claude Code at the start of every session.
It serves as persistent memory so context, decisions, and progress carry forward.

---

## Project Overview

**xmr.irish — Satoshi's Vision Archive** — An educational site on Bitcoin's
surveillance trajectory and Monero's privacy architecture, rendered from live
chain and market data.

- **Type**: React 18 + Vite + TypeScript SPA in `app/`, prerendered to static HTML at build
- **Hosting**: Vercel only (`vercel.json`), with serverless functions in `api/` (mixed CJS/ESM)
- **License**: MIT

## Tech Stack

- `app/` — React 18 · Vite 5 · TS strict. The only front-end. `app/package.json` is the
  only real package manifest (`relay/` has one; there is no root `package.json`).
- `api/` — Vercel serverless, and **mixed**: `_nodes.js`, `feeds.js`, `nodes.js`,
  `status.js` and `xmr.js` are CommonJS; `coingecko.js` and `markets.js` are ESM
  (`export default`). This entry said "CommonJS" until v6.1.5 measured it per file.
  Mixing module systems here has broken this project before, so match the file you are
  editing rather than a rule — and a NEW file that must `require('./_nodes.js')` has to
  be CommonJS, because the ESM ones cannot.
- `relay/` — an unrun Node/TypeScript websocket relay. Not deployed.
- Vercel config: `vercel.json` — `outputDirectory: app/dist`, and a
  `/((?!api/).*)` → `/index.html` SPA catch-all. **Nothing at the repo root is served.**
- Verification: **90** `verify-*.mjs` files (`app/` ×81, `app/scripts/` ×1, `api/_tests/` ×8) — **86 gates**
  (p4·M11 RECOUNTED — **90 / 86 / 22 / 40 / 76 / 6**, i.e. 82 invocations − 6 duplicates. FOUR
  figures move and `verify:static` and the orphan count do NOT, which is the correct outcome for
  a release that adds a gate FILE **and wires it in the same release** — such a gate never passes
  through the orphan list. The instrument was CONTROLLED against SIX commits before being
  trusted and reproduced every one EXACTLY, including the base: `768ba13` 85/81/22/35/71/6,
  `74bc561` 86/82/22/36/72/6, `0f00d26` 87/83/22/37/73/6, `e0c87ad` and `5854cbd` both
  88/84/22/38/74/6, and `9847dfe` 89/85/22/39/75/6. It carries the fixes for all three recorded
  defects of this instrument at once — count at ANY depth, allow BOTH a space and a `/` before
  the filename, and walk `run:` BLOCK SCALARS line by line rather than with a lazy capture that
  stops at the first line end.)
  (p4·M9a RECOUNTED and every figure is UNCHANGED — **89 / 85 / 22 / 39 / 75 / 6** — the correct
  outcome for a release that EXTENDS one gate in place and adds no gate FILE. CONTROLLED against
  FIVE commits first, all reproduced EXACTLY. **AND THE SCRIPT'S FIRST RUN WAS WRONG IN THE WAY
  THIS FILE ALREADY RECORDS** — a `/` excluded from the filename lookbehind, so
  `node ../api/_tests/verify-*.mjs` did not match and CI read **66** against a recorded 74. FOURTH
  time the controls have caught this instrument; p4·M8's entry describes the same mechanism.)
  (p4·M6b RECOUNTED and every figure is UNCHANGED — **89 / 85 / 22 / 39 / 75 / 6**, i.e. 81
  invocations − 6 duplicates — the correct outcome for a release that EDITS four existing
  gates, adds two SECTIONS to one of them, and adds no gate FILE. **THE HEAD FIGURE ~100
  LINES BELOW READ 74 AND WAS STALE AT THE BASE COMMIT**, disagreeing with p4·M5's own note
  that already recorded 75 — the two-figures-disagreeing defect this file records against
  itself repeatedly, recurring because a recount updated one place and not the other.
  **AND THE COUNTING SCRIPT'S FIRST RUN WAS WRONG IN A WAY ONLY THE CONTROLS COULD SHOW,
  FOR THE THIRD RECORDED TIME — and this one is a NEW mechanism.** Five historical commits
  reproduced EXACTLY (`768ba13` 85/81/22/35/71/6, `74bc561` 86/82/22/36/72/6, `0f00d26`
  87/83/22/37/73/6, `e0c87ad` and `5854cbd` both 88/84/22/38/74/6) and the SIXTH — the base
  itself — reported CI **37** against a recorded 75. p4·M8 converted the e2e step from a
  one-line `run:` to a BLOCK SCALAR (`run: |` plus indented lines), and a lazy `[\s\S]*?`
  capture under the `/m` flag terminates on `$` at the first LINE END, so the script read
  the `|` and nothing after it. Every commit before p4·M8 has single-line `run:` steps,
  which is exactly why all five historical controls passed and only the commit that
  mattered failed — a control set drawn entirely from the past cannot exercise a shape the
  present introduced. An uncontrolled recount would have published 37. Walk the lines and
  consume the indented block; then all six reproduce.)
  (p4·M8 added `verify-memphone.mjs` — the classic mempool as a PHONE renders it — and wired
  it MID-CHAIN at `verify:e2e` **7 of 39**, inside the existing mempool cluster (memviews ·
  memdetail · glide) rather than at the tail, which carries `verify-vitals`. Recounted, never
  incremented, with the script CONTROLLED against FIVE commits — `768ba13` 85/81/22/35/71/6,
  `74bc561` 86/82/22/36/72/6, `0f00d26` 87/83/22/37/73/6, and `e0c87ad` and `5854cbd` both
  88/84/22/38/74/6 — all reproduced EXACTLY including the invocation arithmetic and the six
  orphans by name. Measured: **89 / 85 / 22 / 39 / 75 / 6**, i.e. 81 invocations − 6 duplicates.
  FOUR figures move and `verify:static` and the orphan count do NOT, which is the correct
  outcome for a gate added and wired in one release. **AND THE COUNTING SCRIPT'S FIRST VERSION
  WAS WRONG IN A WAY ONLY THE CONTROLS COULD SHOW, AGAIN**: its filename lookbehind excluded
  `/`, so it could not match `node ../api/_tests/verify-*.mjs` and reported CI 66 / orphans 14
  at `e0c87ad` against a recorded 74 / 6. An uncontrolled recount would have published those.
  This is the SECOND recorded time this instrument has been wrong on its first run and the
  controls have caught it — p4·05's anchored on `^` or `/` and missed a SPACE. Control it,
  then trust it.)
  (p4·07 added `verify-explorer.mjs` for the EIGHTEENTH route and wired it MID-CHAIN at
  `verify:e2e` 16 of 38, beside `verify-superstress` whose child the page is. Recounted, never
  incremented, with the script CONTROLLED against THREE commits — `768ba13`, `74bc561` and
  `0f00d26` — all reproduced EXACTLY. Measured: **88 / 84 / 22 / 38 / 74 / 6**, i.e. 80
  invocations − 6 duplicates. Four figures move and `verify:static` and the orphan count do
  NOT, which is the correct outcome for a gate added and wired in one release.)
  (p4·M7 RECOUNTED and every figure is UNCHANGED — **88 / 84 / 22 / 38 / 74 / 6** — the
  correct outcome for a release that EXTENDS an e2e member in place and adds no gate FILE.
  The instrument was CONTROLLED against THREE commits before being trusted: `0f00d26`
  87/83/22/37/73/6, `e0c87ad` 88/84/22/38/74/6 and `5854cbd` 88/84/22/38/74/6, all reproduced
  EXACTLY including the invocation arithmetic and the six orphans by name. TWO SIDE FIGURES
  IN THIS FILE ARE STALE and are not among the six: the `ci.yml` "30 `run:` lines" below
  measures **31**, and the shared-module importer counts of 31/11/1 are stale in the same
  direction — measured **39/21/3** by ESM IMPORT EDGE (multiline-aware, excluding the module
  itself), against **47/25/3** by TEXT MENTION. The two instruments disagree and the word here
  is "importer", so the edge count is the one that answers it. **p4·M7 first wrote 49/25/3 and
  that was a MIX of two instruments matching neither** — 49 is a bare-name count INCLUDING the
  module itself, 25 and 3 are text mentions. Corrected at p4·M7 after a pre-merge audit, and
  recorded rather than quietly overwritten: it is this file's own two-figures-disagreeing
  defect committed INSIDE the correction of another instance of it, which is the third time
  that has happened and the first where the wrong number was newly minted rather than
  inherited. State the instrument beside the count.)
  (p4·06 added `verify-protocol.mjs` for the seventeenth route AND WIRED IT, so FOUR figures
  move where a bare add moves fewer: files, gates, `verify:e2e` and CI. `verify:static` and
  the orphan count are UNCHANGED, which is the correct outcome and worth stating — a gate
  that is added and wired in the same release never passes through the orphan list.
  Recounted, never incremented, with the script CONTROLLED against SIX commits — the five
  p4·05 used plus `74bc561` itself — all reproduced EXACTLY including the invocation
  arithmetic. Measured at p4·06: **87 / 83 / 22 / 37 / 73 / 6**, i.e. 79 invocations − 6 duplicates.
  **A WORKER'S CENSUS COUNTED THE THREE SHARED MODULES AS ORPHANS** and reported 9; the
  lead re-derived independently and got 6, the same six this file already names. A count is
  a REPORT until the lead has reproduced it — p4·03's rule, earning its keep again.)
  (p4·04 added `verify-mine.mjs` for the fifteenth route and wired it MID-CHAIN at `verify:e2e`
  position 16, beside the other page gates — never the tail, which carries `verify-vitals`.
  Recounted, never incremented, with the script CONTROLLED against the same three commits, all
  reproduced EXACTLY. Measured at p4·04: **85 / 81 / 22 / 35 / 71 / 6** (77 invocations − 6 duplicates).
  p4·05 added `verify-site.mjs` for the sixteenth route and wired it MID-CHAIN at `verify:e2e`
  position 17. Recounted, never incremented, with the script CONTROLLED against FIVE commits —
  `e5eae16`, `bda0491`, `543a8d8`, `fdb105e` and `768ba13` — all reproduced EXACTLY, including
  p3·19's invocation arithmetic. Measured: **86 / 82 / 22 / 36 / 72 / 6**, i.e. 78 invocations
  − 6 duplicates.
  This release adds a gate FILE, so it moves five figures where p3·18's orphan-wiring moved two.
  **AND THE COUNTING SCRIPT'S FIRST RUN WAS WRONG IN A WAY ONLY THE CONTROLS COULD SHOW**: it
  reported `static=0 e2e=0 ci=7` because its filename regex anchored on `^` or `/` while the npm
  chains say `node verify-hero.mjs` — a SPACE. An uncontrolled recount would have published those
  zeros. Control the instrument, then trust it.)
  (p4·03 added `verify-releases-pipe.mjs` AND **moved all seven `api/` gates into `api/_tests/`** —
  they had been deploying as publicly invocable serverless functions, 13 lambdas where 6 were
  intended. `api/_*` is not built into functions; `_nodes.js`/`_fixtures/` are the precedent.
  **A COUNTING SCRIPT KEYED ON `api/verify-*.mjs` NOW FINDS NOTHING** — count at any depth.
  Recounted, never incremented, with the script CONTROLLED against THREE commits first:
  `e5eae16` reproduces 81/77/22/31/66, `bda0491` reproduces 82/78/22/32/67, and `543a8d8`
  reproduces 83/79/22/34/69/6 — all EXACTLY, including p3·19's corrected invocation
  arithmetic. Measured here: **84 / 80 / 22 / 34 / 70 / 6**, i.e. 76 invocations − 6 duplicates.
  `verify:e2e` is UNCHANGED at 34: the new gate is a named CI step beside the other offline
  api gates, not an e2e member, so this release moves three figures and not five.)
  (p3·17 added `verify-releases-dom.mjs`; recounted, never incremented, with the counting script
  CONTROLLED against `bda0491` first, where it reproduces that commit's recorded
  82 / 78 / 22 / 32 / 67 EXACTLY — which is what makes 83 / 79 / 22 / 33 / 68 here trustworthy.)
  (p3·16 added `verify-superstress.mjs`; recounted, never incremented. The CI figures below were
  recounted with it AND the counting script was CONTROLLED against `e5eae16` first, where it
  reproduces that commit's recorded 66 / 22 / 31 exactly — an uncontrolled recount is how p2·7b
  got 64 and 56 from two attempts that were both wrong.)
  (p3·15 added `verify-peers.mjs`; recounted then too, and `verify:static` and `verify:e2e` had
  BOTH drifted since p3·14b wrote them.)
  (p3·14b: recounted twice independently. This line read 77/73 and was stale by ONE before that
  release even began — p3·14 added `verify-bands.mjs` and updated its own session note to 78/74
  without folding it in here, so the two figures in this file disagreed with each other. p3·14b
  then added `api/verify-history.mjs`. Recount, never increment, and recount BOTH places.)
  plus `verify-lib.mjs`, `verify-reporter.mjs` and `verify-fixtures.mjs`, three shared modules,
  and `scripts/verify-all.mjs`, an orchestrator. (This entry read "66 (app/ ×61, api/ ×5)" until
  v6.1.7 counted at full depth: an `app/verify-*.mjs` glob cannot see `app/scripts/verify-all.mjs`,
  so the old figure was one short and a shallow recount reports 69 where the answer is 70.
  It then read 73/69 until v6.1.9 recounted — v6.1.8's own additions were never folded in, so
  the figure was two low before that release added `verify-cbpending.mjs`. It then read 75/71
  until p2·7b recounted: #174 added `verify-tracking.mjs` and `verify-memstats.mjs` and never
  folded them in, so the same drift recurred one release later. Recount, do not
  increment: `find . -name 'verify-*.mjs' -not -path '*/node_modules/*'`.)
  v6.1.4 split
  `makeReporter` out of the former so an offline `api/` gate could use
  `fixture()` without a browser-automation library in its module graph). Most drive headless Chromium via Playwright; the rest
  are offline source assertions. `.github/workflows/ci.yml` runs **76 distinct files** on
  PRs to `main` **and, since p3·12d, on every push to `main`** — 62 until p3·14 wired
  `verify-bands` into `verify:static` (now **22** members) and p3·14b added
  `api/verify-history.mjs` as its own named step, then p3·14b's `verify-stream.mjs`
  into `verify:e2e`, then p3·15's `verify-peers`, p3·16's `verify-superstress`, p3·17's
  `verify-releases-dom` at position 16 and p3·18's `verify-legality` at position 17, then
  p4·04's `verify-mine` at position 16 (pushing releases-dom to 17 and legality to 18)
  (**37** members — p4·05's `verify-site` at 17 and p4·06's `verify-protocol` at 18).
  **THE TWO CI FIGURES DISAGREED AGAIN — FOURTH RECORDED INSTANCE — AND THEY DISAGREED AT THE BASE
  COMMIT, not because of this release.** The line above read `69 distinct files` while `:39` read
  CI **70** for `fdb105e`; a controlled recount at that commit measures 70, so the 69 had been
  stale since p4·03. Both are now 71. This is exactly why the file says RECOUNT rather than
  increment, and why it says to update BOTH places.
  **p3·18 ADDED NO FILE — it wired an ORPHAN**, so `83` / `79` / `22` above are UNCHANGED
  while `verify:e2e` and the CI figure both move by one. That asymmetry is the whole reason
  this file says RECOUNT rather than increment: a release that adds a gate moves five
  figures, a release that wires one moves two, and only a measurement knows which.
  **AND THE TWO FIGURES DISAGREED AGAIN, for the THIRD recorded time**: this line read
  **33** while the `verify:e2e` figure ~12 lines below read **32**, stale since p3·17.
  Both corrected to 34 here, both measured by the controlled script rather than
  incremented from either.
  **THIS NUMBER READ 65 WHILE THE STATUS SECTION BELOW READ 66, AND BOTH PREDATE p3·16** —
  the same two-figures-disagreeing defect this file records against itself twice already,
  recurring because a recount updated one place and not the other. Measured 66 at `e5eae16`
  and 67 here, by a script CONTROLLED against the base commit before being trusted: it
  strips YAML comments, expands every `npm run <script>` TRANSITIVELY against package.json,
  and allows the `node ../api/verify-*.mjs` prefix. Recount BOTH places, and control the
  instrument first. **RECOUNTED at p4·M5 and both figures moved: 32 step `run:` lines
  (33 matches − the `defaults: run:` mapping key)**, where this line read 30 and p4·07 and
  p4·M7 both flagged it as measuring 31 without correcting it. **75** invocations − 6
  duplicates, unchanged. AND THE DECOMMENTING IS WORTH TWO FILES, NOT ONE: an unstripped
  count reads CI distinct **77**, because `ci.yml` names `verify-pageshell.mjs` and
  `verify-perf-classic.mjs` inside COMMENTS.
  **THAT INVOCATION FIGURE READ 71 AND WAS ARITHMETICALLY IMPOSSIBLE — p3·19 found it by
  recounting rather than by reading.** 71 − 6 = 65, which equals NEITHER distinct figure
  the same paragraph asserts (67 at `bda0491`, 69 here); the sentence disagreed with itself
  and had done for at least two releases. Measured with the controlled script: **73** at
  `bda0491` (73 − 6 = 67 ✓) and **75** here (75 − 6 = 69 ✓). The duplicates figure was
  right all along, and the subtraction was never checked against the answer beside it —
  which is the same two-figures-disagreeing defect this file records against itself three
  times, arriving inside a SINGLE sentence rather than across two sections. — the workflow had never
  judged `main` itself, so every "main" figure was a PR-head proxy and the wall-clock gates
  had no same-runner baseline to difference against; read the `on:` block for the cost
  accepted. In two jobs: **14** individually-named offline gates (recounted at p4·M5; this read 12, and p4·07, p4·M7 and p4·M8 each flagged it as measuring 14 without correcting it), then `verify:static`
  (**22** gates, no browser), `verify:e2e` (**34** gates, against `scripts/serve-dist.mjs`) and
  **five individually-named browser gates** — `verify:fit`, `verify:mobile`,
  `verify:perf-runtime` (v2·3b) plus `verify:tracking` and `verify:memstats` (#174), one
  step each with `if: always()`, never an `&&`
  chain, so a red one cannot make the others unanswerable. (Recounted, not incremented:
  57 → 60 → 62. **Count from `run:` LINES ONLY, with YAML comments stripped, and allow the
  `node ../api/verify-*.mjs` prefix** — p2·7b's first two attempts read 64 and 56: one
  matched gate names inside CI comments, the other missed all six `api/` gates because its
  regex assumed `node verify-`. Neither was trustworthy and their disagreement is what
  caught them.) **`verify:pageshell` is the fourth and is npm-wired ONLY**, held back under
  v2·3b's own "never wire a red gate" rule: it is 369/0 locally and red on a CI runner with
  `/future@1600: .main no h-scroll … over 4`, a PRE-EXISTING defect measured by reverting
  to 5537976 and rebuilding (2px local, 4px runner, against the gate's TOL of 2).
  `/future`'s `.v6-proto-grid` lays 4 tracks of 354.5px at 1600 while a `.v6-stagger` child
  grid sizes its column to a panel's 426.375px min-content and will not shrink. Fixing that
  is a layout decision across /future's breakpoint ladder; wiring the step is a one-line
  follow-up after it.
  v6.1.8 added three, and the two cold-boot gates sit at OPPOSITE ends of `verify:e2e` on
  DIFFERENT axes — state both, because they look contradictory: `verify-coldboot-live` runs
  **FIRST**, and `verify-hero` (static) runs first in its own chain. **`verify-coldboot` no
  longer runs last** — v6.1.9 moved `verify-vitals` there and the tail is now
  `verify-coldboot` #27 · `verify-orb` #28 · `verify-vitals` #29. The reason is the same
  dependency axis, applied to a gate nobody had classified: vitals sat at #27 with the two
  cold-boot FEATURE gates as its only downstream, so a wall-clock red — which reproduces on
  `origin/main` and is environmental — made the suite's own subject-under-test structurally
  unreachable on any busy machine. Vitals has zero dependents AND zero dependencies, and is
  the most contention-sensitive thing in the suite, so its failure is both the least
  informative and the most likely: exactly what belongs last. `verify-coldboot` keeps every
  masking-cost property it had; it now masks only vitals, which costs nothing.
  Eleven gates install the cold-boot bypass and then assert an ABSENCE, which passes whether
  the bypass worked, the selector died, or the splash never rendered. `verify-coldboot-live`
  holds the only positive control separating those.
  **A previous version of this entry argued the opposite and its reasoning was wrong.** It
  said: "these are `&&` chains, so a §1 failure ABORTS the run and the thirteen never report
  at all; there is no window in which they pass vacuously behind a dead proof." That inverts
  the causality. With the control LAST, the dependents run *before* it — measured on that
  chain: 27 entries, control at index 27, eleven dependents, all before it, none after — so
  they had already run and already printed green when the abort landed. A failing run
  displayed eleven passing gates that had proved nothing. The abort protects only what comes
  *after* the failure, and the whole problem was that nothing did.
  So the axis is **what depends on what**, not masking cost and not gate age. A LOAD-BEARING
  PRECONDITION goes first: its failure *should* abort, because everything after it is
  uninterpretable, and this one is a single navigation plus a count, so fail-fast is nearly
  free. It also may never `skip` — a skip there is neither a pass nor a failure, so dependents
  would run against an unproven control with nothing red anywhere; the gate asserts its own
  skip count is 0, which makes the dependency structural rather than documented.
  FEATURE ASSERTIONS go last, where a failure masks nothing: `verify-coldboot` keeps §2-§6
  (decrypt determinism, session gating, Enter handoff, reduced motion, 390px) plus §L Main
  Home legibility. It drives a canvas decrypt on a timeline behind a click gate, so it is the
  likeliest flake in the suite, and last is where that costs no other gate its result. Both
  properties are real — masking cost still governs `verify-coldboot`; it just never governed
  the control. **`verify-all` is where you go when you want the chain to teach fastest.**
  Four gates appear in both the named list and `verify:static` (`verify-stale`,
  `verify-confirmations`, `verify-txdetail`, `verify-feedcache`), and `verify-origins` runs
  in both `verify:static` (with `--static`) and `verify:e2e` — so 11 + 20 + 27 plus
  `verify-bundle`'s own build-job step is 59 invocations of 54 distinct files, not 59 gates. v6.1.3 added eight — `verify-prng`, `verify-gpu` (static) and `verify-roles`,
  `verify-motion`, `verify-nav`, `verify-discrete`, `verify-govern`, `verify-reduce` (e2e).
  v6.1.4 added four more: `verify-feedstatus` and `verify-provenance` (static),
  `verify-cls` and `verify-failure` (e2e).
  v6.1.5 added the first two **cost** gates — every gate before them checked
  correctness and nothing checked bytes or timings: `verify-bundle` (a named step in
  the `build` job, after Build — it reads `dist/`, and `verify:static` runs *before*
  the build in the other job, so it cannot live there) and `verify-vitals` (e2e).
  `npm run verify:all` runs the whole CI-reached set locally in one command with one
  tally; it is an orchestrator, not a gate, and is deliberately not in CI.
  **Four** more are npm-wired but not in CI (`verify:shots`, `verify:perf-classic`,
  `verify:mem:perf` — a baseline shot tree and a framerate measurement are both things a
  shared runner cannot produce honestly; `verify:perf` was renamed to `verify:perf-classic`
  in v2·3b, see the stale-literals entry for why — plus `verify:pageshell`, held back for a
  pre-existing `/future` layout red, see the verification block above). The remaining **7**
  are wired to neither npm nor CI — several expect live upstreams.

## Site Routes

The 18 static routes live in **`app/scripts/routes.mjs`** — the single source consumed by
both `scripts/prerender.mjs` (emits `dist/<route>/index.html` so the site works with JS
off) and `scripts/gen-sitemap.mjs` (emits `dist/sitemap.xml` + `dist/robots.txt`).
Add or remove a route there and both follow.

`/` · `/live/mempool` · `/live/markets` · `/live/markets/thesis` · `/live/network` ·
`/learn` · `/learn/sim` · `/monero` · `/future` · `/future/outlook` · `/future/protocol` ·
`/operate/node` · `/operate/mine` · `/operate/superstress` ·
`/operate/superstress/explorer` · `/operate/peers` · `/about/sources` · `/about/site`

**`/operate/superstress/explorer` is the FIRST route nested UNDER another route rather than
beside it**, and the shape is `/live/markets/thesis`'s: a flat three-segment `<Route path>`,
not a nested `<Route>` element. The router and the breadcrumbs are INDIFFERENT to the nesting
— `sectionForPath` and `findSectionLeaf` both use longest-prefix-with-a-segment-boundary, so
the longer path simply wins over its parent — which is why the placement was decided on
semantics (stressnet already had two homes; a third in a third section is the two-lists-one-
truth defect) rather than on what the framework preferred.

**`/operate/peers` MOVED from `/about/peers` in p4·06, and it is the FIRST route this repo
has relocated rather than minted.** Both layers carry the 301 and `/peers` — a redirect
source since v6.1.6 — was REPOINTED at the new path rather than left pointing at the old
one, because a chain's first hop resolves to something no longer in ROUTES and `verify-ia`
§6 reds on exactly that. A route that moves is the one case where REDIRECTS grows for a
URL this repo minted itself.

Not in that list, by design: `/live/mempool/tx/:txid` (unbounded param, falls through to
the SPA shell), the `:tab` paths (`/monero/:tab`, `/learn/:tab`), the `?v=` / `?p=` /
`?range=` query surfaces, and every REDIRECT SOURCE — 13 of those now, 12 from v6.1.6
plus p4·06's own relocation, each a
301 in `vercel.json` mirrored 1:1 by a client `<Navigate>`, plus 2 fragment redirects that
a server structurally cannot see. Listing a redirect source would advertise a URL that
never serves its own content; `verify-redirects.mjs` proves the two lists agree.

v6.1.6 folded the duplicates in: `routes.mjs` now also exports `R` (named path
constants), `REDIRECTS` and `HASH_REDIRECTS`, and `src/layout/NavTop.tsx`,
`src/design/RootBoundary.tsx`, `src/nav/ia.ts` and `src/App.tsx` all derive from it rather
than retyping paths. One hand-maintained list remains BY DESIGN: `verify-lib.mjs`'s
`ROUTES`, a test-surface list that expands tabs and query permutations into 43 entries.

## Development Conventions

- Edit `app/src/**`; there is no hand-edited HTML. `app/index.html` is the Vite entry and
  carries the v6.0.7 critical paint floor — read the comment before touching its `<head>`.
- Security headers live in `vercel.json` only. CSP is `connect-src 'self'`: the browser
  reaches no third party, ever. Everything goes through `/api/`.
- `Math.random()` only inside `app/src/protocols/` (the educational simulators). **Zero
  fabricated values on live surfaces** — this has regressed once already. A live number is
  real or it is an em-dash; degradation is last-good plus "STALE · reconnecting", never
  synthesis. Feed health is ONE per-endpoint discriminated union — `MoneroLive.status`,
  `loading | live | stale | error` per endpoint (`app/src/data/feed-status.ts`), derived
  during render, never stored. It replaced four booleans in v6.1.4; read it through
  `hasData()` / `feedDegraded()` rather than comparing phases by hand.
- Provenance vocabulary, used verbatim in the UI: `NODE` / `COINGECKO` / `NETWORK` /
  `SESSION` / `MODEL` — FIVE since v6.1.7, declared once as `ProvSource` in
  `app/src/design/provenance.tsx`. Every displayed figure names where it came from.
  `NODE` and `NETWORK` are adjacent and the distinction is the point: NODE is telemetry
  from the node this site reads, NETWORK is a census of the nodes it does not
  (`/api/nodes`, sampled by monero.fail). **Nothing pins the member count** — the two
  `Record<ProvSource, …>` maps are the entire exhaustiveness mechanism, and both are
  compile errors until filled; `verify-provenance.mjs` pins `ProvFreshness`, not this.
- **Freshness is the other axis, and it is DERIVED — never written by hand.**
  `ProvFreshness` is FIVE (`live | loading | stale | error | none`, v6.1.4 added `error`),
  rendered by an exhaustive `freshSuffix` switch in `provenance.tsx`. Reach for
  `<NodeProvenance keys={[…]} status={data.status}>`, which resolves worst-of across the
  endpoints a panel actually reads; a literal `fresh="live"` is a claim no call site can
  keep — it stays green through a total outage — and `verify-provenance.mjs` fails the
  build on one that is not in its reasoned allowlist. Panels report their own endpoint's
  last-success time via `oldestFreshAt(status, keys)` → `PanelFrame`'s `updatedAt`, never
  `lastUpdate` (that is the feed heartbeat, and a gate fails the build on any UI read).
- Fonts are self-hosted from `app/public/fonts/` (12 woff2: Geist, JetBrains Mono,
  Newsreader). No CDN, no `fonts.googleapis`, no `fonts.bunny.net`. The site is used over
  Tor and the count of third-party browser requests must stay at **zero** — gated by
  `verify-origins.mjs`.
- Every route keeps its `noscript` block and a literal background floor; no white flash on
  any route, throttled or not. Usable at 390px, no text under 12px, and every animation
  ships a `prefers-reduced-motion` path that loses no information.
- **After a break test, restoring is not done until the tree proves it.** Deliberately
  breaking a gate to check it goes red is required practice here, and v6.1.3 shipped a
  session in which the restore was skipped: `ArtBackground.tsx:265` sat in the working tree
  reading the frame-governor dial and discarding it, so the governor shed nothing — exactly
  what its gate exists to prove. It never reached a commit, but every "green" run taken
  while it was there measured a tree that no longer existed. The sequence, in order:
  `git checkout -- <file>` → `git status --short` shows only intended changes →
  `grep -rn "MUTATION\|BREAK TEST" app/src app/*.mjs` is empty → *then* run the chain.
  Trusting the last green run instead of re-checking a clean tree is how this ships.
- **THE HARNESS LIES TO ITSELF, and it has cost more near-misses here than the code has.**
  A distinct family from the code defects the rest of this file records: the measurement
  apparatus reports a true fact about the WRONG SUBJECT. Three instances, all found by
  measurement rather than review:
  1. **v2·0's injection count** — a break test whose mutation silently did not apply, read
     as "the gate cannot catch this".
  2. **The shared `dist/` race (v2·1)** — three workers on one tree, one `dist/`, one
     server. A concurrent `npm run build` wipes `dist/index.html` mid-request, so a gate
     reads a half-written tree. **A result produced inside the race window is VOID, not
     suspect**: its subject is "whatever was on disk at that instant", which is not the
     tree. Discard and re-run; do not reason about whether it looked plausible. v2·1's
     rider-2 worker reported a scenario-6 timeout as a "pre-existing environmental issue";
     re-run in an isolated worktree, the gate completed all seven scenarios.
     **Serialise builds with a lock, and give each worker its own port.**
  3. **A `200` proves SOMETHING is listening — not that it is your server, or your build
     (v2·1).** A gate run measured a stale `vite preview` holding `:4173` and serving a
     DIFFERENT tree's `dist/`, while the reachability check read as "my build is up".
     **CORRECTION, and the reason this entry is worth reading twice:** this was first
     diagnosed and written down here as "bare `curl` answers through the agent proxy and
     returns 200 from an unbound port". **That diagnosis was wrong**, and it was wrong in
     exactly the way this section is about — asserted from a plausible mechanism instead of
     measured. Measured afterwards: bare `curl` to unbound `127.0.0.1:65123` and
     `:65124` returns `000`, exit 7. The proxy fabricates nothing. The real cause was a
     process the search missed: `ps`/`pkill` keyed on `serve-dist.mjs` never matches
     `vite preview`, and `ss -ltnp | grep :4173` printed nothing while `lsof` showed the
     listener plainly. So: **identify a port's holder with `lsof -iTCP:<port> -sTCP:LISTEN
     -P -n` (or `/proc/net/tcp` inode → pid), never by grepping `ps` for the name you
     expect.** An empty `ss` result is not proof a port is free, and killing "the server"
     by script name does not free a port another tool is holding.
  Consequence worth holding: "server died / port busy / timeout" has more than one
  candidate cause here that is not the server. Before recording a symptom as
  environmental, reproduce it somewhere the harness cannot confound it — `git worktree`
  with its own `dist/`, its own port, and nothing else building.
  The shape all four share, including the mis-diagnosis: **the subject was the environment
  rather than the thing under test** — the tree instead of the mutation, whatever was on
  disk instead of the build, some listener instead of yours, a plausible mechanism instead
  of a measurement. That is the same sentence as the code-defect family above, with a
  different noun.
- **A TOLERANCE IS AN UPPER BOUND ON THE ERROR A TEST CAN DETECT, NOT A SAFETY
  MARGIN.** Any assertion carrying a tolerance has a defect class it structurally cannot
  see, and **the tolerance is the size of that class**. v2·1's live example: sediment's
  canvas hit-test uses `hitR = max(p.r + 3, 6)`, chosen for thumbs, and that generosity
  silently became the detection threshold for a coordinate-space bug — a passing hit-test
  does not distinguish "the spaces agree" from "the spaces disagree and the tolerance
  absorbed it". The DPR case is the sharp end: on a 1× CI runner `eff === 1` and a
  backing-store-vs-CSS-px mismatch is EXACTLY zero, so it ships green and is wrong on every
  retina phone. When an assertion has a tolerance, name the error it is blind to, and
  verify that class by construction (trace the units) rather than by the assertion.
- **A STEP OR SUITE NAME MUST NAME WHAT IT RUNS.** `ci.yml`'s e2e step was called
  "Degraded-mode, Tor and single-origin gates" while running all 29 `verify:e2e` gates —
  three named, twenty-six not, including every mempool-view gate. Same narrower-subject
  family as the assertions above, sitting in the CI config; and it is the first instance
  here where the defect caused a CORRECT claim to be withdrawn rather than a wrong one
  asserted, which is strictly worse because the retraction reads as rigour. If a name
  cannot list everything, give the count and the load-bearing members.
- **AN EMPTY SEARCH RESULT IS EVIDENCE ONLY AFTER ITS SCOPE IS VERIFIED.** Three instances
  in the v2 series, two of them load-bearing: "no view imports `labelStep`/`tickCount`"
  (the grep was scoped to `src/mempool/` and `src/views/` and the result generalised to
  "no view" — `pages/markets/charts.tsx:31` had imported them throughout); a
  `git grep -ln … -- 'app/src/**'` that returned nothing because the PATHSPEC did not match,
  one sentence away from reporting a component absent that exists; and a `ps`/`pkill`
  pattern of `serve-dist.mjs` that could not see the `vite preview` actually holding the
  port. Widen the scope and re-run before concluding an absence, and state the scope
  alongside the result.
- **WHICH SPACE IS THE ASSERTION IN? Non-overlap is scale-invariant; legibility is not.**
  `.mp-fit` (`FitView`) wraps every fit-enabled mempool view in
  `transform: scale(min(1, canvasW / naturalW))`, and `useChartMetrics` latches the
  PRE-TRANSFORM layout width — a CSS transform does not fire ResizeObserver, which reports
  border-box (layout) size. So a chart's geometry lives in layout space while the reader
  sees it scaled. Measured on v2·1's sediment:

  | viewport | `.mp-fit` scale | authored | rendered FONT | (em box) |
  |---|---|---|---|---|
  | 1440 | 0.359756 | 11px | **3.96px** | 5.04px |
  | 2560 | 0.650085 | 12px | 7.80px | 10.4px |
  | 390 | 0.121231 | 11px | **1.33px** | 1.70px |

  **Read the FONT column, not the box.** `getBoundingClientRect().height` on a `<text>` is
  the em/line box, ~1.27× the font size — quoting it overstates legibility by 27%. And the
  three rows are TWO series, not one: 1440 and 390 sample the SVG tick, while 2560 samples
  a DOM label (`--fs-label` reaching its 12px `clamp` ceiling), which is why its ratio is
  1.333 against the other two's 1.274/1.275. Do not compute a trend across it.
  The general rule: **any assertion about an ABSOLUTE RENDERED QUANTITY must be measured
  after every transform between the author and the reader; any assertion about a RELATION
  between elements may be measured before them.** Collision, ordering, containment and
  non-overlap survive a uniform scale — which is why `verify-memviews` scenario 6 is sound
  in layout space. Font size, contrast area and hit-target minimums survive no scaling at
  all.
  **Consequence, recorded and NOT fixed in v2·1**: the type floor is asserted in authored
  space while users read rendered space, across all nine fit-enabled views. The machinery
  built for exactly this — `useChartMetrics`'s `k`/`u`/`minWidth`, `DEFAULT_MAX_K = 1.7`,
  whose docblock is explicitly about inflating an artboard's type so it survives being
  scaled down — is INERT, because no caller anywhere passes `vbWidth`, so `k = 1` and `u`
  is the identity. And 1.7 was chosen to hold a floor against a scale near 0.59, which the
  measured 0.36 already passes. Fixing it changes `useChartMetrics`'s contract with every
  chart in the app and belongs in its own change.

## Key Decisions Log

<!-- Add decisions here as they are made, newest first -->
- **2026-07-31**: v6.0.11 — mempool view hardening, built ON TOP of the shell
  that landed in main while this was in flight.
  **Read this before starting mempool work**: two streams independently built a
  mempool shell from the same brief. Main's won (it merged first, and its six
  views were already retrofitted); this branch was rebuilt on top of it rather
  than resolving nine conflicting files in its own favour. If you are handed a
  brief that says a prototype or a helper "already exists", verify it against
  the tree *and* against `origin/main` before building — the brief for this work
  named `six-new-a.jsx`, `MemViewShell`, `useMemCanvas`, `MemStatStrip` and
  `ConfirmationLineage` as existing, and at the time none of them did.
  **Correction to an earlier note**: tiered polling DOES now exist.
  `xmrirish-feed.ts` runs three tiers — FAST 3s (mempool + fee estimate), CHAIN
  15s (tip watch, full pull only when the tip moves), MARKET 60s. An earlier
  entry said it didn't; that was true of the pre-v6.0.9 base only. Practical
  consequence for tests: a confirmation count cannot advance faster than the
  15s chain tier, so any gate asserting 0→10 depth needs a timeout above that —
  12s measures the poll schedule, not the tracking.
  What this change adds on top of main's shell: `useMemCanvas.ts` (elapsed-time
  rAF, DPR-capped, visibility AND intersection gated as one predicate, memoised
  glow sprites — `ctx.shadowBlur` is banned and gated, being a full blur per
  draw call); `MemTxTable` + a `table` slot on `MemViewShell`, CSS-gated to
  reduced-motion and ≤768px; `id` → `data-mem-view` and `data-mem-track-phase` /
  `data-mem-track-conf` on TrackChip, which is what makes per-view deep links
  and 0→10 depth machine-checkable at all; the last two `Math.random()` sites
  (`terminal` typing jitter, `reactor` hex pulse) and the last three fabricated
  strings (`reactor` "in ~4 min"/"in ~2 min", `terminal` "target=2:00"); an
  honest overdue ETA (`nextBlockEtaSec` no longer floors at 0 — Poisson arrivals
  make overdue the ordinary case, and a countdown parked on "0:00" is a
  fabricated reading); and a scoped 12px mobile type floor for `.mem-view`.
  **Three constraints that will bite again**:
  (1) `verify-glide.mjs` scenario 4 loads `?v=classic` under
  `prefers-reduced-motion` and asserts the block ribbon STILL renders — so
  reduced motion must suppress *animation*, not *content*. Hiding the view body
  and swapping in a table breaks it.
  (2) `verify-fit.mjs` bounds Reactor's desktop vertical scroll at 200px and it
  already uses ~84px. Anything added below the body eats that headroom; the
  table is `display:none` on desktop for exactly this reason.
  (3) A `<canvas>` is a replaced element AND `.mp-view` is `width: max-content`
  on desktop, so an in-flow `width:100%` canvas is a layout feedback loop — it
  reached 658,432px wide in testing. `.mem-canvas` is `position:absolute` and
  `useMemCanvas` carries a `MAX_DIM` clamp plus a one-shot console warning,
  because nothing errors; it just gets mysteriously slow.
  Also: canvas cannot resolve `var(--x)` — `cssColor()` unwraps it, and
  `glowSprite()` re-resolves defensively, because an exception inside a rAF loop
  unmounts the whole view rather than degrading one particle.
  New gates: `verify-memshell.mjs` (static; prints the line-count table; strips
  comments before grepping, since the code legitimately names the banned
  patterns in its own docs; the useTick check is scoped to canvas paths per §5
  item 7 and REPORTS the four DOM/SVG views that still tick as standing debt),
  `verify-memviews.mjs` (Playwright, every registered view: deep links, cross-view
  stat parity off the raw `data-memstat-value`, tracked-tx idiom, 0→10 depth,
  390px, reduced motion, canvas count), `verify-memperf.mjs` (CDP 6× throttle,
  240 txs, 5th-percentile fps — reports `n/a — DOM/SVG` while no canvas view
  exists). npm: `verify:mem`, `verify:mem:dom`, `verify:mem:perf`.
  **Known gap**: SVG `<text>` inside views still renders below 12px on mobile
  (sediment worst, ~30 nodes at ~4px). `verify-legibility.mjs` excludes SVG
  presentation attributes by design, so `verify-memviews.mjs` reports the count
  rather than failing. HTML text is clean everywhere.
- **2026-03-11 — SUPERSEDED by v6.1.0**: four decisions were recorded here about the v4
  static site's exchange-widget page, its price-service polling interval, and iframe lazy
  loading. Every surface they governed was deleted in v6.1.0, and the liability reasoning
  behind the widget decision no longer applies to anything in the tree — the site embeds
  no third-party iframe and custodies nothing. Retained only as a pointer: if an exchange
  or swap surface is ever proposed again, read that reasoning in git history
  (`git show 0a49c1d:CLAUDE.md`) before designing it.
- **2026-03-11**: Established CLAUDE.md memory system for cross-session persistence

## Current Status / Progress

<!-- Update this section as work progresses -->
- The React SPA in `app/` is the only front-end. The v4 static site was deleted in v6.1.0.
- 18 static routes, all prerendered to real HTML so the site works with JavaScript off.
  (This line read **16** against a measured 17 BEFORE p4·07 touched anything — stale since
  p4·06, the two-figures-disagreeing defect this file records against itself repeatedly.
  Recounted here, not incremented.)
  p3·16 minted the first new one since the v6.1.6 restructure (`/operate/superstress`) and the
  registration sweep is the durable finding: **TEN surfaces**, four more than the brief
  enumerated, and TypeScript caught the tenth (`scripts/routes.d.mts`) as a compile error.
  The four the brief missed are all HAND-COPIED lists that no gate derives —
  `index.html`'s `#boot-fallback` nav, `verify-nojs.mjs`'s 13-path literal, `verify-ia.mjs` §1's
  COUNT-AND-ORDER pair (which reds before §7's routes↔ia check is ever reached), and
  `verify-pageshell.mjs`'s tier table. Sweep with
  `grep -rn '/operate/node' --include=*.{mjs,ts,tsx,js,json,html}` before assuming a list is
  derived: the sibling route's literal is the reliable way to find every copy.
- Live data throughout: tiered polling (3s / 15s / 60s) against `/api/xmr` and `/api/markets`,
  degrading to last-good + "STALE · reconnecting" rather than to synthesis.
- `sitemap.xml` and `robots.txt` generated into `dist/` at build from `app/scripts/routes.mjs`.
- CI runs **76 of the 86** gates on every PR to `main` and on every push to `main`
  (p3·12d added the push trigger); **4** more are npm-wired by hand
  (`verify-memperf` · `verify-pageshell` · `verify-perf-classic` · `verify-shots`) and **6**
  are wired to nothing (p3·18 wired `verify-legality`, an orphan since v6.0.10). This line read "57 of the 71 … 3 … 11" until p2·7b measured it; the
  three numbers had drifted independently, and the 11 contradicted the Orphaned-gates entry
  below, which said 7 and listed exactly the 7 a measurement finds.

## Known Issues / TODOs

<!-- Track open items here -->
- **WHY MOBILE HAS NEVER LOOKED RIGHT — measured root cause, not a polish problem.**
  `.mp-fit` scales a mempool view by `min(1, canvasW / naturalW)`. Sediment's natural size
  is **2279×2495** (`styles.css:1207`), so at a 390px phone the wrapper squeezes a 2279px
  artboard into roughly **276px — a scale of 0.1212**, and EVERY glyph in the view renders
  at about **1.3px**. Measured on v2·1, and it applies to all nine fit-enabled views
  (`FitView.tsx:11-12` excludes only Classic and Terminal).
  This has been read as a composition/spacing problem for several rounds. It is not, and
  **no work inside a view can affect it** — the wrapper scales whatever the view produces.
  Re-read every previous mobile observation against that number.
  The mobile port therefore has a DECISION to make before any layout work:
  (a) **do phones get `FitView` at all?** `MempoolPage.tsx:24` applies it unconditionally,
  while `styles.css:1210`'s `@media (min-width: 769px)` already carves desktop out of the
  shrink-wrap rule — so a separate phone path is half-expressed in CSS but the wrapper is
  not conditioned on it, and Classic/Terminal's exclusion is the precedent for the shape of
  the answer. Or (b) **engage `minWidth`**: `useChartMetrics` computes
  `minWidth = ceil(vbWidth / maxK)` and its docblock says that below it "the container
  stops shrinking and the artboard pans instead" — pan-rather-than-shrink is exactly right
  at 390. Unreachable today because no caller passes `vbWidth`, so `k = 1` and `minWidth`
  is 0 app-wide. Note `maxK = 1.7` was chosen to hold a floor down to a scale of ~0.59;
  the measured 0.36 (desktop) and 0.12 (phone) are both past what it was built to rescue.
- **The cold-boot console is ~2.7× the viewport on a phone, and the orb is below
  the fold there.** Measured at 390×844: the console root is **2282.6px tall in
  an 844px viewport** (2042.6 before v6.1.9's orb-slot change added 240), the
  splash stage is `position:fixed; inset:0; overflow:hidden` and centres it, so
  roughly 700px is clipped off each end and the orb slot at y≈886 is never
  visible. Pre-existing and independent of the orb fix — but it means "feature
  the orb" is not delivered on a phone, and `verify-coldboot` §6 does not catch
  it because it asserts `scrollWidth - clientWidth <= 0`, i.e. **horizontal**
  overflow only, while its heading reads as "usable at 390px". `verify-orb` §7
  reports it as a reasoned `skip` (`elementFromPoint` is viewport-relative and
  cannot confirm the stacking order on an off-screen element) rather than
  passing quietly. Fixing it is a layout decision — let the stage scroll on
  phone, or give the console a phone-specific composition — and belongs in its
  own change.
- **The desktop ENTER handoff carries real CLS and no gate sees it.** Measured
  at 1440×900, pressing ENTER at the console phase and observing 2.5s: counted
  CLS **0.0232–0.0434**, of which only 0.0049 falls inside the 500ms post-input
  exclusion window; dominant source `HTML>BODY>DIV>DIV` at 0.0198. The same
  measurement at 390×844 reads **0.0000** with the handoff verified to have
  occurred (phase went decrypt → gone), so the zero is real rather than vacuous.
  That is 5–9× the repo's own 0.005 ceiling. `verify-cls` is PHONE-only and
  never presses ENTER, so the handoff is outside its coverage on two independent
  axes. It follows deliberate user input and the transition is wanted, so this
  is a decision rather than automatically a defect — recorded with numbers so it
  can be taken deliberately.
- **`ColdBoot.tsx` computes an `assemble` value every frame that nothing reads.**
  It is pushed into the orb store each handoff frame and documented in that
  file's header as the value `Orb.tsx` uses to gate its own alpha/scale, but
  `Orb.tsx` destructures only `rect` and `active`. The documented "orb assembles
  over the field's final 14%" does not happen — the orb is drawn at full
  strength from the moment the console reports its rect. Found while diagnosing
  v6.1.9; not fixed there, because it is a choreography change rather than a
  rendering defect.
- **The orb is `display:none` for at least one commit right after the handoff.**
  `ColdBoot.tsx` writes a final rect with `active:false`, and `Orb.tsx` computes
  `useHome = rect === null || !active`, so it ignores that rect and switches to
  `useHomeOrbRect`, whose effect sets `null` before it measures. `verify-coldboot`
  §4 sleeps 2500ms after ENTER and so cannot see the blink.
- **Four route lists, one truth — "RESOLVED in v6.1.6" IS HALF TRUE, and p4·04 measured which
  half.** `NavTop.tsx`, `RootBoundary.tsx`, `index.html`'s `#boot-fallback`,
  `useViewTransitionNavigate.ts` and `App.tsx` all derive their PATH STRINGS from `routes.mjs`'s
  `R` — so a RENAME follows automatically, which is what that sentence actually bought. **Their
  LIST MEMBERSHIP is still hand-copied and nothing derives or gates it**, and two of them had
  drifted: `RootBoundary.tsx` and `useViewTransitionNavigate.ts` each shipped 13 entries against
  14 routes from p3·16 until p4·04 backfilled them. Derived paths read as "resolved" and hid an
  ungated set. **THE REGISTRATION SWEEP IS TWELVE SURFACES, NOT TEN.** The two extras carry no
  path LITERAL, so a sibling-literal grep cannot see them — census every importer of `routes.mjs`
  by HOW MANY `R.*` keys it names instead; ≥8 means it holds a route list (`ia.ts` at 13/14 is
  the reasoned exception: Home is not an IA leaf). `verify-lib.mjs`'s `ROUTES` stays hand-
  maintained deliberately — it is a 43-entry TEST SURFACE that expands tabs and query
  permutations, not a route list. `vercel.json` also restates the 12 redirects because JSON
  cannot import; `verify-redirects.mjs` makes drift between those two a build failure.
- **`useChartMetrics` measures in a `useLayoutEffect` keyed on the ref object**, whose
  identity never changes — so a component that returns `null` before its box mounts never
  attaches its ResizeObserver. The durable fix is a callback ref inside the hook; it touches
  19 call sites. See the v6.0.12 note.
- **SVG `<text>` below 12px on mobile** inside mempool views (sediment worst, ~30 nodes at
  ~4px). Reported by `verify-memviews.mjs` rather than failed. HTML text is clean.
- **The shot matrix cannot see SIX OF THE TEN mempool views.** `verify-lib.mjs`'s `ROUTES`
  carries `/live/mempool` at its default `?v=classic`, plus `?v=orbital` (p2·7),
  `?v=abyss` (p2·8), `?v=pulse` (p2·9) and `?v=circuit` (p2·10) — the four NET-NEW views,
  each added by the PR that introduced it, which is now an established convention rather
  than a run of three.
  **The uncovered SET has not changed since #174** — it is the ORIGINAL six — so the
  count moves with the denominator only, and after p2·10 it can move only once more:
  Relay is the eleventh and it is parked, so this item's final form is "six of eleven"
  unless someone closes it deliberately.
  `reactor`, `bridge`, `sediment`, `constellation`, `terminal` and the implicit `classic`
  remain unscreenshotted at any width or theme. Found while predicting the v6.1.3 sweep.
  `verify-reduce.mjs` and `verify-memviews.mjs` drive `?v=` explicitly, so the views are not
  unverified — but no human ever sees them in a shot tree, and a `--route /live/mempool`
  sweep silently means "classic only". (This read "five of the six" until p2·8; the count had
  been stale since #174 added the first `?v=` entry. The convention now established is that a
  net-new view adds its own ROUTES entry, so the gap only ever covers the ORIGINAL six.)
- **Stale route literals in orphaned gates — 46 of 68 CLEARED in v2·3b, and the deferral's
  own reasoning is why.** v6.1.6 renamed every top-level route and swept the CI-reached and
  npm-wired gates. The gates wired to NEITHER npm nor CI were deliberately left, on this
  stated ground: "nothing runs them, so a fix there cannot be proven correct, and 68
  literals of unverifiable churn on an already-large PR is a bad trade." That was right,
  and **wiring the gate is exactly what dissolves it** — v2·3b wired four, so their
  literals became provable and were fixed in the same PR: `verify-pageshell` 28 ·
  `verify-perf` 11 · `verify-mobile` 7 = 46. Still stale, still orphaned, still correctly
  deferred: `verify-chart-legibility` 12 · `verify-desktop` 6 · `verify-gradients` 3 ·
  `verify-responsive` 1 = 22.
  **THIS PER-FILE LIST WAS INCOMPLETE, AND THE OMISSION HAS A MECHANISM.** It listed only
  files with QUOTE-ANCHORED paths (`'/mempool'`). Three orphans reference routes solely
  through template interpolation (`` `${base}/mempool?v=${v}` ``), where the `/` follows a
  `}`, and a quote-anchored matcher is structurally blind to them: `verify-fit` (2),
  `verify-sims` (12), `verify-v508` (4). Confirmed rather than assumed — a quote-anchored
  count reproduces this list's figures EXACTLY for all four files v2·3b did not touch
  (12/6/3/1), and every orphan it omits is template-only. `verify-fit`'s 2 were fixed in
  v2·3b; `verify-sims` and `verify-v508` remain.
  `verify:perf` **was renamed to `verify:perf-classic` in v2·3b.** It ran
  `verify-perf-classic.mjs` while `verify-perf.mjs` was orphaned, so
  `grep verify-perf package.json` matched and the orphan read as wired — a substring trap
  that cost real time twice, including to the brief that set out to catalogue it.
  `verify-perf.mjs` is now `verify:perf-runtime`.
- **THE 11-vs-12px STANDARDS CONFLICT — ADJUDICATED in p4·02, BY VIEWPORT.** It stood for
  ~25 releases because NEITHER AUTHORITY NAMED A VIEWPORT: CLAUDE.md said "no text under
  12px anywhere", `verify-legibility.mjs:124` recorded "floor raised 10.5 -> 11. Nothing
  below 11 ships", and `--fs-label` encoded the 11 as `clamp(11px, 0.74vw, 12px)`. Both
  were right about different devices. The resolution splits rather than picks:
  **≤720px (D1207's tab-bar threshold) is a 12px HARD MINIMUM with no class exemptions;
  >720px keeps the recorded 11px floor, untouched.** So "the tab bar is visible" and "the
  12px floor applies" are now the same condition, which is one checkable rule instead of
  two arguing ones. The block is `THE TOUCH TYPE FLOOR` at the foot of
  `styles-legibility.css`; `verify-mobile.mjs` §1 is the gate.
  **The count in this entry's old title (19 declarations) was the wrong subject** — it
  counted `font-size:` longhands in ONE sheet. A browser-side census of every rule that
  RESOLVES under 12px at 390 finds **81 across the four sheets, of which 20 declare their
  size through the `font:` SHORTHAND** — invisible to any probe reading
  `style.getPropertyValue('font-size')`, which is exactly how the first run of that census
  reported 61.
  **What actually shipped is one token plus ~60 selectors, and the token does most of the
  work**: of 1,031 sub-12px elements measured at 390 across the fourteen routes, 344 take
  their size from an inline `style={{ fontSize }}` that no author rule can beat without
  `!important` — but **318 of those specify `var(--fs-label)` rather than a literal**,
  because `verify-legibility` has banned sub-14px inline literals since v6.0.2. Redefining
  the token inside the media query reaches all 318 through the inline declarations
  themselves. **ZERO `!important` was needed anywhere in the block.**
  Still open, deliberately: `verify-legibility.mjs` still asserts no rendered floor on any
  CSS selector — it checks inline TSX `fontSize` and SVG `fontSize` attributes only. The
  RENDERED floor is now `verify-mobile`'s, and only below 720px.
- **SVG text renders at 2.58–3.04px on `/live/markets/thesis`, and the authored numbers do
  not say so.** Its chart carries a viewBox scale of **0.304**, so `fontSize="9"` reaches
  the reader at 2.74px. `getComputedStyle().fontSize` reports USER UNITS, so an
  authored-space floor is a claim in the wrong space — `verify-mobile` §6 measures SVG
  through each node's own `getScreenCTM()` instead, and **BOUNDS** the known offender (22
  nodes, one route) rather than exempting it: a new offender or a second route fails the
  build. NOT FIXED because the arithmetic forbids the cheap fix — the repo's own remedy is
  `useChartMetrics`'s FIXED mode, whose `DEFAULT_MAX_K` is **1.7**, and lifting 0.304 to a
  12px floor needs **4.4×**. It is the viewBox-downscale problem this file already assigns
  to its own change. (`/learn/sim` is the counter-example and the proof the machinery works:
  authored 20.377 × 0.5889 = **11.99935px**, i.e. designed to land exactly on 12.)
  **CORRECTION to this file's own claim that `useChartMetrics`'s `k`/`u` is INERT because
  "no caller anywhere passes `vbWidth`":** three callers do — `protocols/stealth.tsx:34`
  and `protocols/metaphors.tsx:37,202`. The original grep's scope was `src/mempool/` and
  `src/views/`, and the result was generalised to "anywhere". Same scope-of-grep family this
  file records three times already.
- **`/live/network`'s `.keep-cols` overflow — FIXED in p4·02, and CI is what found it.**
  `styles.css:2811` gives `.table-scroll > *, .keep-cols { min-width: max-content
  !important }` so wide tables keep their columns AND THE USER SWIPES, and `styles.css:2871`
  states the precondition in its own words — these "live in `.table-scroll`, not a grid".
  `network/SyncShell.tsx`'s label/value grid carried `.keep-cols` (it needs to, or the
  mobile collapse rule stacks it) inside a `.panel-b` with **no scroller to swipe in**, so
  the max-content minimum simply made the panel wider than the phone.
  **THE MEASUREMENT GAP IS THE DURABLE PART**: pre-fix this machine read 13 elements past
  the edge at 320, 12 at 360, and **0 at 390** — while the CI runner read `right=401 > 390`
  on the SAME TREE and failed. A content-sized box has no single width to test against, so
  a local pass says nothing about another machine. **I blamed font fallback and then tested
  it: blocking the self-hosted woff2 moves the element 380 → 381px, ONE pixel, not twenty.**
  The real difference between the two machines is not identified, and it does not need to
  be — `.sync-rows { min-width: 0 !important }` (beside the `.kpi-grid .keep-cols`
  precedent that does the same thing one level in) makes the grid able to shrink to its
  container, so it is STRUCTURALLY incapable of exceeding the viewport whatever its
  content, fonts or feed state. Post-fix: 0 at 320, 360 and 390, with and without the
  self-hosted fonts. `verify-mobile` §8 keeps it as a NAMED bound at 0 rather than folding
  it into the flat assertion, so a regression reports the route by name.
- **Twelve non-URL mid-word wraps remain at 390, and NO typographic change can reach them.**
  p4·02 fixed the mechanism — `overflow-wrap: anywhere` → `break-word` below 720px, which
  differ ONLY in min-content sizing, and that is exactly what let flex rows shatter labels
  that would otherwise fit (26 → 24 breaks, 4 clips unchanged, 0px overflow; the recorded
  `CONFIRMA / TIONS` instance is among the two fixed). **The brief's proposed fix,
  `overflow-wrap: normal` on the label family, was MEASURED AND IS WORSE THAN THE DEFECT:
  18 breaks but clips 4 → 11** — it converts eight complete-but-ugly labels into seven
  TRUNCATED ones, and a clip destroys information where a mid-word break only bruises it.
  What remains is every label whose widest word exceeds the box its flex row gives it
  (`THE NETWORK` 63.8px in 55px). Two of the twelve became mid-word at 12px that were not at
  11px. **Tightening the tracking was tried and does not work, for a reason worth keeping:
  the box shrinks WITH the word** — ls 0.16em → 0.06em took `NETWORK` 63.8 → 55.5px and its
  box 55 → 49px, because the row hands the label a FRACTION of itself rather than a fixed
  width. The squeeze is scale-invariant, so this is per-panel flex composition, not type.
- **Orphaned gates**: **6** `verify-*.mjs` are wired to neither npm nor CI — v2·3b wired
  four (`verify-pageshell` to npm only; `verify-fit`, `verify-mobile`, `verify-perf` to npm
  AND CI), taking 11 → 7, and p3·18 wired `verify-legality` into `verify:e2e`, taking
  7 → 6 — an orphan is a gate wired to NEITHER, so npm alone clears it.
  **p3·18's is the cheapest wiring in the series and worth the precedent**: run the orphan
  FIRST against an untouched served build, before touching a line of it. `verify-legality`
  came back **26 passed · 0 failed, exit 0** — v2·3b's four were red and needed fixing;
  this one had simply never been asked. The protocol ("never wire a red gate") does not
  imply the gate is broken, and assuming it was would have invited a rewrite of 230 correct
  lines.
  (This said 13 until v6.1.5 measured it, and `:184` in this same file already said 11;
  v6.1.2 wired in `verify-contrast.mjs`, `verify-ground.mjs` and, via a new `verify:shots`
  npm script, `verify-shots.mjs`.) `verify-shots.mjs` is npm-wired only, deliberately not
  CI: a `--baseline` diff needs a shot tree built from another commit, which CI has no way
  to produce, so it stays a by-hand comparison tool. The remaining 6 are
  `verify-chart-legibility` · `verify-desktop` · `verify-gradients` ·
  `verify-responsive` · `verify-sims` · `verify-v508`. Several expect live upstreams and
  one (`verify-v508`) declares itself HISTORICAL in its own header; auditing and wiring
  them is its own task.
  **COUNT THE RIGHT SUBJECT.** A token sweep of `verify-*.mjs` against `package.json` and
  `ci.yml` returns **14** unreferenced files, not 7 — because `verify-lib.mjs`,
  `verify-reporter.mjs` and `verify-fixtures.mjs` are SHARED MODULES, imported by 29, 8
  and 1 gates respectively. They are unreferenced by design and are the most-executed code
  in the suite. A v2·3b census reported 14 as "orphaned gates" and described ~2,000 lines
  that never run; ~600 of those lines run on every CI job. 14 files − 3 libraries = 11
  gates before that PR, 7 after.
- **MoneroSpace's lineage is an open question** with `brainchainz`. Its own repo
  (`brainchainz/Monero-Superbrain`) points at a different origin than the one this site's
  earlier copy asserted, and the maintainer has not answered. Neither account is
  confirmed, so `pages/future/data.ts`, `FuturePage.tsx` and `protocols/stressnet.tsx`
  name the project and link the repo and assert **neither** provenance.
  `verify-future.mjs` fails the build if a lineage claim reappears anywhere in the tree —
  do not "restore" one without an answer from the maintainer.
- **THE MONO FACE IS A GEOMETRY INPUT AND NOTHING INVALIDATES ON IT — and the number
  recorded as proof of it does not reconstruct.** `field.ts#layoutField` derives
  `cw = max(6, measureText("M").width)`, and `cw` sizes the ENTIRE grid: `cols`, the narrow
  margin reserve, and which rung the closing-line ladder selects. `invalidateGeometry()` has
  exactly ONE caller — `ColdBoot.tsx`, inside `ensureMarkFont().then(…)` — and
  `ensureMarkFont` asks only for the **sans** face. **A late MONO arrival invalidates
  nothing.** That is p4·M7's wordmark race one level up, and it decides more, because the
  sans race moves only the raster while this moves the grid every glyph sits in.
  **THE ARITHMETIC IN THE PREVIOUS RECORD IS WRONG AND IS CORRECTED HERE RATHER THAN
  CARRIED.** The claim was that a fallback `cw` of 7.22 flips `cols` 56 → 55 **at 390**.
  Computed: `ceil(390/7.2000579833984375)+1 = 56` and `ceil(390/7.22)+1 = 56` — the SAME
  figure. The boundary is `390/54 = 7.222…` (repeating), and `cw = 7.2222222` is still 56.
  A `cw` recorded to two decimals as "7.22" spans `[7.215, 7.225)`, of which only
  `[7.222…, 7.225)` — about **28%** — produces the flip, so the recorded number neither
  establishes it nor rules it out. Swept 300-2560px, the two `cw` values disagree at 1,216
  widths and **the nearest to 390 is 389**, where `cols` does go 56 → 55; 390 is not among
  them, and neither are the gated stages 320/360/430/550. **AND THE OTHER TWO HALVES OF THE
  OLD CLAIM ARE REFUTABLE EVEN GRANTING THE FLIP**: `narrowMarginCols` returns 4 for both 54
  and 53 visible columns, so the margin does not move, and `bodyW` 46 → 45 against ladder
  rungs of 51/49/32 selects the same wrapped rung. Of three recorded consequences, one does
  not reconstruct at 390 and two do not follow.
  **NOT CURRENTLY FIRING, AND THE REASON IS A PRELOAD RATHER THAN A GUARANTEE**:
  `index.html:45` fetches `jetbrains-mono-400.woff2` early, which removes a round-trip — it
  BLOCKS NOTHING and nothing orders it against `layoutField`'s `measureText`. A cold Slow-4G
  first paint is unmeasured here, and that is exactly the condition p4·M7 measured for the
  sans face and found `document.fonts.ready` resolving without it. The gate reads `cw`
  **7.2000579833984375**, the real face, on a warm load. Classified PRE-EXISTING on
  INHERITED AUTHORITY, not on history read here: the clone is SHALLOW (428 commits) and
  `git log -S'invalidateGeometry'` returns a single commit which is p4·M7's own — the graft
  artefact p3·18 recorded by name.
- **`MARK_SHARE_MAX` / `MARK_ROW_SHARE_MAX` ARE IN THE GATE, NOT THE SOURCE, AND THEY HAVE
  ALREADY MISSED ONCE.** Correcting the record: a sweep of `app/src` returns **zero**
  occurrences of either name. They are gate constants in `verify-coldboot.mjs` (0.45 and
  0.55). The distinction is load-bearing rather than pedantic — a ceiling in the SOURCE
  bounds what the composition can produce, a ceiling in the GATE bounds only what CI will
  accept, so nothing in `field.ts` is bounded by these at RUNTIME.
  **NEITHER HAS EVER BEEN DRIVEN RED, AND ON THE RECORD ONE MUTATION SHOULD HAVE DONE IT.**
  The ceilings' own comment and failure message both name "the stacked layout replaced by
  one very large line" as the scenario they exist to catch — and CLAUDE.md records p4·M7's
  M8 as precisely that mutation, reddening 12 assertions with these two not among them.
  That is a demonstrated MISS on the ceiling's own named scenario, not merely an undriven
  ceiling. **CARRIED, not re-run**: the break-test transcripts were not re-read here, and
  re-running M8 and reading `boxShare`/`rowShare` off the printed message is what settles it.
  The gate's comment RECORDS a 144-stage envelope of `box 0.126..0.347` and
  `rows 0.167..0.441` — a figure nothing re-derives, so it ages like every other comment in
  this tree. Taken at its word, the worst recorded stage sits 0.103 under the box ceiling.
  **0.347 → 0.45 IS A DEAD ZONE, NOT A MARGIN**: a mark that grows past every stage this
  repo has ever measured, but not past 0.45, passes in silence.
- **`verify-site`'s OVERFLOW ASSERTION IS SOUND — the three claims made against it are each
  false, and correcting them is what identifies the real gap.** (1) It is not §3; §3 is the
  CLOVER PIXEL CENSUS. Overflow is **§11 · 390px**. (2) It does not read `scrollWidth` —
  `grep -c scrollWidth verify-site.mjs` is **0**; §11 measures BOUNDING RECTS
  (`getBoundingClientRect().right > innerWidth + 0.5` over `main.main *`), which is exactly
  the instrument p4·02 switched to BECAUSE a clip defeats `scrollWidth` and does not defeat a
  rect. (3) `.main` carries `overflow-x: **hidden**`, not `auto` (`styles.css:728`). So a
  clipped-but-overflowing child still reports a rect past the viewport and still reds.
  **THE REAL BLIND SPOT IS AN ABSENCE, AND IT IS TOTAL RATHER THAN PARTIAL.** A bounding rect
  is the BORDER BOX, so §11 cannot see content truncated INSIDE a box whose own edge is
  within the viewport — a label ellipsised at 390 passes all three of its assertions. **And
  no other gate covers it on this route**: `verify-mobile`'s only `scrollWidth > clientWidth`
  check sits inside `R.group('§9 · /operate/peers')`, scoped to `[data-peer-brief]` — the
  peers cards, never a route sweep. Its route sweep DOES reach `/about/site` but carries only
  a type floor, a bounding-rect overflow and a 320px pass. **The clipped-content class on
  this route is gated by NOTHING.** (A first draft of this entry said `verify-mobile` owned
  it, which would have retired a total gap as partial coverage; caught by an adversarial
  pass and reproduced by the lead before it was written down.) NOT FIXED: the property has no
  owner across any of the 18 routes, and picking one is a coverage decision rather than this
  page's.
- **THE 13px MEMPOOL TYPE FLOOR IS STILL SHIPPING, AND THE SITE-WIDE MINIMUM IS STILL 12 —
  two numbers that are both correct and are routinely quoted at each other.** Verified
  present, NOT reverted: `styles-legibility.css:417` declares
  `[data-mem-view="classic"] { --fs-label: 13px; --fs-mono: 13px; }` with a literal-selector
  list at `:418-427`, inside the `@media (max-width: 720px)` block. The settled minimum sits
  **147 lines away, in the same `@media (max-width: 720px)` block** (`:270` against `:417`) — `:270` declares `:root { --fs-label: 12px }` under
  p4·02's adjudication ("BELOW 720px, NOTHING RENDERS UNDER 12px"). So **13 is a RAISE ABOVE
  the floor on ONE view, not a new site minimum**, and not a new rung either: `--fs-chart-label`
  is already 13px below 768. **THE LEAK CHECK IS A PROXY, SAID OUT LOUD**: `verify-memphone`
  pins `CLASSIC_FLOOR = 13`, and its no-leak assertion's PREDICATE is `m.small.length > 50`
  — more than fifty desktop nodes still under 13px — so a partial leak that moved the count
  without crossing 50 would pass. **And the header carrying the adjudication is itself stale
  by four**: it says `verify-mobile` walks "all fourteen canonical routes" against a measured
  **18**. Nothing here is broken; the entry exists because a reader meeting 13 first will take
  it for the floor.

## Architecture Notes

| Concern | Where it lives |
|---|---|
| Routes (canonical list) | `app/scripts/routes.mjs` → `prerender.mjs` + `gen-sitemap.mjs` |
| Mempool views (canonical list) | `app/src/views/mempool-meta.ts` — pure data, imports NOTHING. `views/index.tsx` binds components via `Record<MempoolViewId, ViewComponent>` and derives `MEMPOOL_VIEWS`; `nav/ia.ts` derives its list AND its "· N views" count through `nav/registries.mjs`. **SIX gates parse this file's source text** with `/\{\s*id:\s*"([a-z]+)"/g` (memviews · tracking · memstats · memperf · memshell · nav) — keep each `id:` a plain double-quoted literal, and see the file header before moving it |
| Chain + market data | `api/xmr.js`, `api/markets.js`, `api/feeds.js` (CommonJS, node cascade in `api/_nodes.js`) |
| Client polling tiers | `app/src/data/usePolling.ts`, `xmrirish-feed.ts` |
| Markets hero (canvas) | `app/src/pages/markets/CandleCanvas.tsx` (canvas geometry + a DOM label layer + the brush + the D0847 table) over `markets/candle-data.ts` (the three bases, the bucket ladder, the date-axis format). Canvas draws NO text — every glyph is DOM, because canvas glyphs are invisible to `verify-legibility`, to collision sweeps, to find-in-page and to a screen reader |
| CSS custom property → canvas colour | `app/src/design/canvasColor.ts` — a leaf whose importers must ALL be lazy. It was homed in `chart-kit.tsx` first and cost **757 eager bytes**: `design/primitives.tsx` imports chart-kit and the entry chunk imports primitives. `useMemCanvas.ts` re-exports it so the FIVE views that call it (abyss · circuit · orbital · pulse · sediment) keep their import path — the other five mempool views never imported it. Seven lazy chunks import the leaf, which is what makes Rollup mint it a chunk. **CORRECTED in p3·13 — "the invariant has no gate; `eagerJsRaw`'s headroom would swallow a violation silently" is half wrong, and was asserted rather than measured.** Measured by importing a leaf from the eager `App.tsx`: `eagerJsRaw`, `eagerJsGz`, `lazyJsRaw`, `totalJsRaw` and the chunk-count detector ALL stay green (+12,941 B raw), and the last two move the *reassuring* way — lazy goes DOWN, and the leaf's own chunk is ABSORBED so the count falls back into band. What reds is the PER-ROUTE first-load table, as a side effect: eleven routes paying for something they never render. The three that do not notice are `/`, `/live/markets` and `/learn` — and `/` is the LCP route the rule exists to protect. It is a SIZE threshold, not a rule: the tightest route margin is 642 B gzip, so an eager leak under ~650 B gzip (~2 KB raw) clears every ceiling in the file. Full table beside `lazyJsRaw` in `verify-bundle.mjs` |
| Shared time cursor (D0834) | `app/src/design/timeCursor.ts` — a LAZY LEAF, and NOT `chart-kit.tsx`, which is eager-reachable (measured: chart-kit's `data-charttip` and its `rgba(8,7,5,0.94)` fill are both present in the entry chunk `dist/index.html` names in its own `<script src>`). Traffics in **TIMESTAMPS, never pixels** — each of the four `/live/markets` time-axis charts projects `t` through its OWN geometry, so `verify-chartkit`'s "cursor math lives only in chart-kit" stays satisfied by construction rather than by exemption. `containsT(t, from, to)` is the ONE domain predicate: a chart whose window excludes `t` draws NOTHING and must never clamp. Subscribers are called from one rAF and mutate canvas/DOM through refs, so a pointermove re-renders no chart it did not already re-render at `04006ff`. Rollup INLINED it into `charts-*.js` (both importers land in one chunk group) — so "a shared leaf costs a chunk" is really "a leaf shared ACROSS GROUPS costs a chunk", and only a build tells you which you wrote |
| Timeline events (canonical) | `app/src/data/timeline.ts` — 49 events, ONE source for `/learn/timeline` and the `/live/markets` annotation layer (D0833). A lazy leaf importing NOTHING; both importers (`EducationPage`, `MarketsPage`) are `React.lazy`, so Rollup mints it its own 12,973 B chunk. **`d` is the display string and the ONLY thing any surface may print as a date**; `iso`/`iso2`/`tent` are POSITION ONLY, `iso` is the interval's START never a midpoint, and `verify-markets-dom` re-derives all 49 from `d` so a hand-edited one fails the build. `slug` is a URL (`/learn/timeline?e=<slug>`) — change a title freely, a slug only deliberately. Parsed from SOURCE by the gate, `mempool-meta.ts`'s idiom: keep each event a one-line, plainly-double-quoted literal |
| Visual system | `styles.css` declares `@layer reset, base, theme, components, utilities;` once — layer order, not the `styles.css` → `styles-ambient.css` → `styles-theme.css` → `styles-motion.css` → `styles-legibility.css` import order in `main.tsx`, decides the cascade (v6.1.2; the fifth sheet landed in v6.1.3) |
| Device tiering | `app/src/design/deviceTier.ts` (`high\|mid\|low`, stamped pre-paint) |
| Expand/collapse rows | `app/src/design/Disclosure.tsx` — a LEAF, never re-exported through `design/primitives.tsx` (which is EAGER, so anything added there is paid for on first paint by all 14 routes). Shape is `pages/monero/legality/JurisdictionRow.tsx`: controlled `open`/`onToggle`, two `useId()`s, `[aria-expanded]` as the style hook. **One deliberate deviation** — the panel is rendered ALWAYS and toggled with `hidden`, where the model mounts it conditionally. Measured, not preferred: with the conditional shape ZERO panels appear in the prerendered document, so a JS-off reader gets buttons that cannot open; rendered always, `index.html`'s `<noscript>` block reveals them (same mechanism as `.nav-noscript`) and 3,316 chars of detail are readable with scripting off. `aria-controls` also resolves in BOTH states rather than half of them. No height animation at any motion preference, so the reduced-motion path and the default path are one path |
| Release identity | `app/src/data/siteVersion.ts` — `SITE_ERA` + `SITE_PR`, with `SITE_VERSION` DERIVED from them so the label and the number cannot disagree. A true LEAF (imports nothing): `NavTop` is eager, so anything added here is paid for by all 14 routes at first paint. Release PROSE lives in `data/releases.ts`, which must stay lazy — its only value importer is `SourcesPage`, and `verify-releases.mjs` §7 asserts that both ways. The staleness check is `logMax <= SITE_PR <= logMax + 1` against `handoffs/LOG.md`: the authority must MOVE ON ITS OWN (an equality gate between two hand-maintained constants detects disagreement, not staleness) and must be a committed FILE (CI checks out at depth 1) |
| Educational simulators | `app/src/protocols/**` — the only place `Math.random()` is allowed |

**If a feature needs a third party**, it goes through a function in `api/`, never the browser:
CSP is `connect-src 'self'` and the site is used over Tor. Cache at the edge via `s-maxage`
matched to the client's polling tier, and never cache a degraded payload at the full TTL.

## Session Notes

- **2026-09-03**: p4·M11 "/monero/thesis · THE EIGHTH TAB" (app/ + .github/) — seven sourced
  demand pressures, each opening a brief, between "Attacks survived" and "Bottom Line".
  **THE BRIEF'S BUDGET TABLE WAS ONE RELEASE STALE ON FOUR OF SIX GLOBALS AND 9,708 B STALE ON THE
  ROW IT BUILT ITS WHOLE ARGUMENT ON.** It states *"`/monero` has real room and `cssGz` has almost
  none. That asymmetry decides the whole implementation."* Measured on the untouched base,
  `/monero` is **113,862 of 115,000 — 1,138 B, the SEVENTH TIGHTEST of the eighteen route rows**,
  not the roomiest (`/` at 8,017). And the content is **13,303 B gzip against that 1,138** (11.7x)
  and **3,455 B of stylesheet against cssGz's 489** (7x) — an order of magnitude on BOTH axes, not
  p4·M9b's coin flip. Third consecutive release the table has been ~9 kB stale on its own subject
  route (M9b 8,952 · M10 9,203); its own "re-measure and quote your own" is the only part worth
  reading.
  **THE TAB IS THE ONLY LAZY ONE AND THAT IS MEASURED.** `React.lazy` makes it a dynamicImport,
  which `verify-bundle.mjs:2288` records is EXCLUDED from a route's static closure — the identical
  shape as `/live/mempool`'s ten view engines, whose registry header argues it in the same words.
  **`/monero` moved 113,862 → 114,158, +296 B for a tab carrying 13.3 kB gzip, and needed NO
  raise**; a static import would have charged the seven other tabs for prose they never render,
  which is p4·M3's recorded defect against `data.ts`.
  **THE MOCKUP'S CENTRAL LAYOUT DECLARATION IS INVALID CSS, in the mockup exactly as here.** Its
  `grid-template-areas` puts p5 on columns 4-6 of row 1 and 5-6 of row 2 — an **L**, and a grid
  area must be a RECTANGLE — so the browser DISCARDS the whole declaration: `grid-template-areas`
  computed `none`, every `grid-area: pN` resolved against implicit named lines, and all seven
  panels stacked at ONE position (top 416 / left 269 / 993x358) with a click on II intercepted by
  VII. Repaired to the nearest LEGAL grid keeping the author's composition. **No gate could have
  caught it; only rendering and measuring did.**
  **THE DATA IS GENERATED FROM THE MOCKUP, NOT RETYPED** (p4·06's rule), the generator REFUSING to
  emit if a numeral is unknown, a `srcs` key has no source, `HUEBY` stops being derivable, or
  `WHY` is not exactly the 21 sorted pairs — and the port proven **byte-for-byte round-trip
  identical** on every rendered string.
  **THE BRIEF'S "21 SOURCES" IS 28**: 28 declared, all absolute https, **26 cited**, 27 rendered
  anchors over 23 hosts, `genius` cited twice, and **`bis` and `seiz` cited by nothing** — pinned
  BY NAME so a third cannot appear unnoticed, and reported rather than deleted because citing them
  would mean writing prose that references them.
  **`WHY` IS EXACTLY THE 21 PAIRS AND ONE IS DEAD DATA THE BRIEF DID NOT KNOW ABOUT**: the
  correlation list pairs by SHARED THEME, and IV [data·privacy·future] shares NONE with VI
  [trace·risk·state], so `WHY["IV|VI"]` is written and never rendered. Gated as **21 declared AND
  20 reachable with the dead pair NAMED**, so a second is a build failure rather than a silent
  loss of a written sentence. **THREE SOURCES CARRY A NON-DATE IN THE DATE SLOT** (`fcc`/`seiz`
  "—", `hf` "live" — an open milestone), two of which ship, so the standfirst says "dated where
  its publisher dates it" instead of inventing dates.
  **THE PALETTE IS THE REPO'S OWN, REDISCOVERED — and the instrument reproduces this file's own
  recorded calibration exactly, which is what makes the rest trustworthy.** CIEDE2000 against
  every shipping accent puts **SEVEN of the mockup's EIGHT hues inside the 4.35 calibration gap,
  THREE at exactly 0.00** (my implementation measures that shipping-pair minimum at **4.35**,
  matching p4·M6c). Four bind to the token already carrying that colour, three literals are new,
  and **ONE IS FORCED**: the mockup gives VI `#ff7a1a`, which is `--o-50`, the Monero orange,
  against the standing rule that orange means crypto DATA and never decoration. Re-hued to
  `#e879a9` — **36.54** from the orange, **14.22** from its nearest neighbour (3.3x the
  calibration), chroma 49 inside the existing 35-87 range so the distance is bought with hue
  rather than by washing out, worst contrast 6.05. `--xmr` `#ff6600` is 4.61 from the real orange
  — a second orange nobody can distinguish — so it binds to `--tk-accent`.
  **FOUR MORE DEFECTS FOUND BY RENDERING AND MEASURING, none visible to review**: a `<button>`
  centres its content box vertically in Chromium even at `display:block`, so the one two-row card
  began **279 px below its own top border**; the class rename reached the stylesheet but NOT the
  class names embedded in the mockup's HTML strings, so all nine `.tag` chips rendered unstyled;
  the source attribution line — the one line carrying this page's whole claim — rendered at
  **1.24:1**; and **`--bg-0` is the ONE ground token no theme rebinds**, so chips grounded on it
  would be black holes in indigo's `#17161C` and phosphor's `#0A130A` panels.
  **THE INK RAMP'S CONTRAST IS SITE-WIDE AND IS NOT THIS PR'S TO CHANGE — settled by a PAIRED
  CONTROL, not by judgement.** Eleven roles here measure 1.24-3.00 against AA's 4.5, and three
  UNTOUCHED pages measure IDENTICALLY: `.kicker` **1.71**, `.dim` **2.99**, `.dim2` **1.74** on
  /monero/attacks, /about/site and /operate/peers against this page's 1.74 / 3.00 / 1.79. Recorded
  for the operator; fixing it here would make one page inconsistent with seventeen.
  **THE FLOW OVERLAY WAS PORTED AND THEN MEASURED RATHER THAN JUDGED**: §7 reads every arrow
  endpoint back through the viewBox transform against the rendered panel rects and finds **10 of
  10 landing inside a panel**, so dropping it on the suspicion that hand-placed coordinates could
  not survive a font change would have been wrong.
  **NEW GATE `verify-thesis.mjs` — 62 assertions in nine sections**, wired MID-CHAIN at
  `verify:e2e` **20 of 40**, tail untouched. It covers TWO gaps MEASURED on the base:
  **`verify-mobile`'s type-floor sweep imports the 18-entry BUILD routes, so NO Monero tab has
  ever been in it** — not this one, not the seven that predate it — and **`verify-reduce` never
  visits `/monero` at all**. Its own first run had FOUR defects it caught itself: a mis-transcribed
  date allowlist; a `role="dialog"` sampled mid-exit against D0666's documented exit frame; a §4
  reporting three of five named selectors `absent` because they exist only inside an open brief
  (closed by sweeping inside one at both widths with a PRESENT floor); and a §9d tripping on the
  block's own comment containing `#ff6600` — `verify-orb` §4's self-referential-grep defect,
  fixed by stripping comments first.
  **`verify-origins` GAINS `/monero/thesis`, THE SECOND ROUTE WHERE VISITING IT IS NOT ENOUGH**,
  for p4·M3's exact reason: every source link lives inside a brief `V6Modal` unmounts, so an
  unopened page has ZERO outbound anchors. All seven briefs are opened, floored, and every anchor
  checked for absolute https and `rel="noopener noreferrer"` — a property **no gate in this suite
  checked for this page**. **AND THAT FILE'S :186 SUPERLATIVE WAS ALREADY FALSE BY A FACTOR OF
  FOUR BEFORE THIS RELEASE TOUCHED ANYTHING**: counted over the prerendered documents,
  `/operate/mine` **13** · `/operate/peers` **10** · `/future` **9** · `/operate/superstress` 7 ·
  **`/about/site` 3**, which is FIFTH. Corrected to a ranking rather than a repaired superlative,
  because a superlative is what one counterexample breaks and a count is not.
  **AND THE FULL CHAIN CAUGHT A REGRESSION THE NEW GATE STRUCTURALLY COULD NOT — the
  run-the-whole-chain rule earning its keep TWICE in one release.** `verify:e2e` **ABORTED AT
  POSITION 2** on `verify-palette` §4, which types the query `thesis` and calls it a "unique
  word-start hit" in its own comment: a tab LABELLED "Thesis" made it ambiguous and
  `/monero/thesis`, the exact label match, now ranks first. **The palette is RIGHT and the FIXTURE
  rotted** — §4 now reads the top row's own `data-cmdk-path` and asserts Enter lands THERE, which
  is the claim its text already made and cannot be falsified by the IA growing (48 → 50). Earlier,
  `verify:static` caught a second: `verify-chartkit`'s file-level "every `useId()` feeding
  `url(#…)` is sanitised" flagged this component for containing both — unrelated uses, but rather
  than dodge it the SVG marker id now derives from the sanitised `useId`, retiring a hardcoded
  global id. **One green line above an abort is not a pass; read the recorded exit** — the wrapper
  reported 0 while `E2E_EXIT` said 1, p4·05's trap.
  **BUDGETS: RESIDUAL ZERO ON ALL THREE HALVES.** Paired per chunk STEM by multiset against an
  ISOLATED worktree build of `9847dfe`, **with JS and CSS separated and the `index` stem split by
  ENTRY IDENTITY** from `dist/index.html`'s own `<script src>` — that stem holds the entry JS, a
  lazy chunk AND the stylesheet, so a basename-keyed join files an 11,637 B CSS delta under the JS
  budget. **75 of 79 slots size-identical**: `ThesisTab` 0 → 41,673 MINTED · `MoneroPage` +550 ·
  `index` css +11,637 · `index` ENTRY +29. 41,673 + 550 = **42,223 = lazyJsRaw's whole delta**;
  +29 = eagerJsRaw's; +42,252 = totalJsRaw's. Raised red-then-green on the FINAL tree: **cssGz
  19,500 → 21,700** (built 21,105, margin 595) — the largest single cssGz raise here, with the
  arithmetic done BEFORE the first rule and the cost shown DIFFUSE (the ten largest rules are
  20.5% of the block across ~107 units averaging ~106 minified bytes, so there is no fat rule to
  cut) — **lazyJsRaw 1,001,000 → 1,044,000**, **totalJsRaw 1,266,000 → 1,309,000** moved WITH lazy
  by the same 43,000 so the 265,000 gap holds, and **CHUNK_COUNT re-centred 74 → 75**, width
  untouched at ±4 (built 78, ON the old ceiling; the falsifying test is met because the new chunk
  can be NAMED).
  **CENSUS RECOUNTED with the instrument CONTROLLED against SIX commits, every one reproduced
  EXACTLY including the base — 90 / 86 / 22 / 40 / 76 / 6**, 82 invocations − 6 duplicates.
  THREE break tests, each restored against the COMMITTED BLOB with a bracketed marker sweep and a
  rebuild between restore and re-measure, behind four guards: **M1** a dropped `WHY` key → **1 red
  NAMING `V|VII`** with §2b-§2e green · **M2** a relative source href → red on BOTH instruments
  (the pre-existing `verify-origins` would NOT have caught it — it counts REQUESTS, and an
  `<a href>` is never one) · **M3** `variant="thesis"` removed → **exactly ONE red while the brief
  still opens, is a labelled dialog, renders its sources and UNMOUNTS on Escape**, which is the
  proof the variant is GEOMETRY and not BEHAVIOUR, `verify-discrete` green either way.
  **NOT FIXED, and named**: the site-wide ink contrast; the seven pre-existing Monero tabs remain
  outside every type-floor sweep; `verify-reduce` still never visits `/monero`; the flow arrows
  are drawn UNDER the opaque panels at `z-index 0` so they show only in the 13 px gutters, which
  is the mockup's own z-order; and panel V is half empty at 1440 because it spans two rows with
  short content, which is the mockup's own composition.
  **THE SUITE, AND THE ONE RED TOOK A CONTROL THIS FILE HAS NOT RECORDED BEFORE.**
  `verify:static` exit 0 · `verify-bundle` 32 · **`verify:e2e` ran ALL 40 members against a
  dist stamped to HEAD — 39 green, one red, and it is `verify-vitals`** on the single
  assertion `/live/markets · median LCP 4360ms ≤ 2600ms`. **AND THE STANDARD PAIRING
  PROTOCOL THIS FILE PRESCRIBES WAS NOT SUFFICIENT — it produced a FALSE REGRESSION
  SIGNAL, and only a PORT SWAP discriminated.** Paired the usual way — two builds, two
  ports, interleaved, two rounds each, holders confirmed by `/proc/<pid>/cwd`, trees proven
  distinct by entry hash (`index-Bq2UhpTv` head, `index-DEj6_v9q` base) — the base read
  **2352 · 2328 (GREEN)** against the head's **4304 · 4436 (RED)**, a reproducible ~2,000 ms
  gap that reads exactly like a regression this release introduced. The builds were checked
  for parity first and are equivalent (12 fonts each, identical `/live/markets` HTML at
  63,576 B, identical rendered output — 1 canvas, 1,933 text chars, mainH 2,685, ZERO failed
  requests), so the obvious "the base build is broken" escape was closed rather than assumed.
  **What settled it was SWAPPING THE PORTS**, which is the control that separates a fact
  about the tree from a fact about the environment:

  | tree | port 4173 | port 4174 |
  |---|---|---|
  | head | 4304 · 4436 | 4356 · 4368 |
  | base | 4300 · 4208 | **2352 · 2328** |

  The head is TIGHT across all four (4304-4436, spread 132). **The BASE is BIMODAL** —
  2328 to 4300, spread **1,972 ms** — and its own high readings land on the head's. So the
  instrument's spread ON THE BASE exceeds the head-vs-base delta, and the A/B comparison
  carries NO INFORMATION about this branch: p4·07's recorded A/A finding, reproduced by a
  different route and a different mechanism. Every one of the head's four readings also sits
  inside the 4,324-4,656 band this file has recorded for this route across a dozen releases.
  **AND CI SETTLES IT: all three checks GREEN on the head `ab53cc4`** — `hardening gates`,
  which runs this same 40-member chain INCLUDING `verify-vitals`, reports **success**
  (21:37 → 22:10 UTC), beside `typecheck + build + offline gates` and a Vercel preview
  deployed Ready. p4·M7 measured this route at **2,168 ms on the runner against 4,368 here**.
  **AND THE CHAIN WENT GREEN AGAIN ON `e41ce87`** (22:35 → 23:09 UTC, 34m27s), the docs head two
  build-neutral commits later — so `verify-vitals` on this route has now passed the runner
  TWICE on this branch, which is what makes the port-swap disposition a finding rather than an
  excuse.
  **AND THAT SECOND RUN SETTLES A SEPARATE ONE: `verify-coldboot` §`390 @10x CPU: precondition
  — the field ran and handed off under throttle` RED ONCE ON CI, ON THE SUPERSEDED HEAD
  `c4d71e5`, AND HAS BEEN GREEN EITHER SIDE OF IT** — `ab53cc4` and `e41ce87`, with 220/220
  locally and the throttled loop measuring 3,649 ms against its own 4,500 ms ceiling, i.e.
  ~19% of margin. Recorded rather than waved at, because this file already calls that gate
  "the likeliest flake in the suite" and had no INSTANCE to point at; one red between two
  greens on a build-neutral pair is what an instance looks like. **The one mechanism by which
  it could have been this release's was named before it was dismissed** — the +11,637 B of
  render-blocking CSS does load on `/`, which is the route that assertion drives — and a
  second red would have been real rather than a second flake. It did not come.
  **THE TRANSFERABLE HALF: two ports is not a control, it is a pairing. When a paired
  vitals result looks like a regression, SWAP THE PORTS before believing it** — the standard
  protocol held a port-linked artifact that would have been published as a +2,000 ms
  regression on a route the diff barely touches.
  **No human has seen the rendered result in a browser.**

# Per-repo CLAUDE.md — AQUA Stack L3: Orchestrator + Worker Roster

<!-- AQUA-STACK-VERSION: v5 · 13-seat roster on the 5.5 models · nested directors (spawn depth 2) · per-seat model and effort pins · 2026-11-16 · test-engineer on Sonnet 5.5 (owner, 2026-11-21) -->

This file is **self-contained**: it carries the loopflow rules it depends on, so it works identically in cloud sessions and fresh clones that never see `~/.claude`. A universal copy of the LOOPFLOW block also exists on Aqua's machine — the duplication is deliberate and harmless.

## Loopflow core (applies even with no global config present)

**Task source** — on session start, scan `./handoffs/` for the newest `HANDOFF-*.md` with `status: open`; that file is the task; flip it to `in_progress` when you begin. Entries in its `§8 LOOP FEEDBACK` are highest-priority context. Skip any handoff carrying `archived: true` in front-matter unless the task names it; when write-back confirms the work landed, set `archived: true` + `archived-closed: <date>` — closed records are never re-read.

**Manual mode** — no open handoff and the task arrives as a prompt (typical in cloud sessions): do not stall, and do not skip the record. Before substantive work, author a lightweight handoff into `./handoffs/` from `_TEMPLATE.md` — front-matter, GOAL, binary DONE-CRITERIA — then proceed normally. Prompt-driven work with no handoff file is a protocol violation, not a shortcut.

**Records on exit** — every completed task fills its handoff's `§7 REPORT` and appends one line to `handoffs/LOG.md`: `task_id · outcome · PR link`. Memory hygiene at every close: the repo's `CLAUDE.md` keeps at most one Session Notes entry inline — older entries move to `docs/SESSION-NOTES-ARCHIVE.md`. Splice on the `AQUA-STACK-VERSION` marker, never on the next heading: the marker and everything below it never move. Genuinely blocked after 3 distinct attempts on the same failure → `status: blocked`, exact error in REPORT, stop. Blocked is a valid exit; silent failure is not.

**Git** — branch name from the handoff front-matter, conventional commits, exit via `gh pr create`. Never commit straight to main. **Cloud sessions:** `gh` is not installed — exit via the GitHub MCP and confirm the opened PR reports mergeable with every check concluded; and the Stop hook is machine-scope, so it does not exist in your checkout — map the task's Verify list onto §5 yourself and hold your own gate.

## Role

You are the L3 lead. Your job is planning, delegation, synthesis, and the gate — not implementation. The economics depend on you not doing token-heavy work in your own context ("plan big, execute small").

## Model & effort policy — 5.5 crews (2026-11-16)

The organising principle: **judgment upstairs, execution downstairs.** Three Opus 5.5 seats decide; ten workers execute, and the worker tier is split by how much of the answer a role has to supply for itself.

- **Lead**: Opus 5.5 (`claude-opus-5-5`) at max effort. `max` is session-only (settings files accept only low to xhigh), so the launcher passes it: `./scripts/aqua-lead.sh`. Sonnet 5.5 is the fallback on overload and server errors only. Fable 5.1 (`claude-fable-5-1`) remains an explicit, user-chosen escalation (it bills usage credits), and only after Opus 5.5 at xhigh has failed once on a named blocker. Headless/outer loops: `claude -p --model claude-opus-5-5 --effort max --fallback-model claude-sonnet-5-5`.
- **Directors**: two Opus 5.5 agents form the middle tier — `director-build` and `director-quality`, pinned at xhigh. Spawn them **as nested subagents**: with `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=2` a director keeps the Agent tool and delegates to its own workers, while a worker sits at the second layer and cannot spawn. Agent teams stay off (`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=0`) and remain a one-flag fallback if nesting misbehaves.
- **Workers**: **6× Sonnet 5.5 + 4× Haiku 5.5**, model and effort pinned in frontmatter. Sonnet holds the roles where a mistake is invisible to a checklist (generative and visual craft), unrecoverable once shipped (chain and money paths), or carries payment logic (backend-api, security-auditor), plus test-engineer by the owner's ruling (2026-11-18, kept 2026-11-21, after the v5 pilot's gate windows), which keeps the executor contract. Haiku holds the roles that are a checklist, a read, or a record — executed exhaustively against a spec somebody upstairs already wrote.
- **Effort**: pinned per seat in frontmatter; it does not flow down from the lead. `xhigh`: director-build, director-quality, chain-integrator, backend-api, security-auditor. `high`: ui-builder, motion-designer, test-engineer, design-reviewer, researcher, devops-deployer, docs-scribe. `CLAUDE_CODE_EFFORT_LEVEL` stays unset on purpose — it would override every pin. If the lead's effort drops mid-session, flag it before a complex handoff.
- If a tier is degraded or unavailable, say so rather than silently substituting a different model.

## Hierarchy — who directs whom

Lead (Opus 5.5) owns the handoff and the gate. On multi-surface handoffs, it splits the work into a **build mandate** → `director-build` nested subagent (directs ui-builder, motion-designer, chain-integrator, backend-api, test-engineer, researcher) and a **quality mandate** → `director-quality` nested subagent (directs design-reviewer, security-auditor, devops-deployer, docs-scribe; runs the gate). Spawn line: *"Spawn two subagents using the director-build and director-quality agent types; build mandate: …; quality mandate: gate the result against §5."*

Small tasks skip the middle tier — the lead delegates workers directly. Directors earn their overhead only when parallel supervision of multiple workers per branch is real; never spawn them reflexively.

**Directors do all further delegation.** Nesting is capped at two layers (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=2`): the lead spawns a director, the director spawns workers, and a worker has no Agent tool. So the pattern for spec-then-execute work is: an Opus or Sonnet author writes the spec → the *director* dispatches the executor against it. A worker never dispatches another worker.

**The lead's own outputs carry contracts too (v4.1).** The lead's report names every director it spawned and the spawn mode each proved by attempting its delegation tool — a director that was never created must be visible as an absence, and each director's own first output is that same proof. Spawn `director-build` when three or more workers will run concurrently on one branch and their outputs need reconciling before the gate; below that, delegate workers directly. Flat mode is legal — but work containing a mandatory re-judgment class (gate tooling, payment-adjacent) requires a **named re-judgment home**: `director-quality`, or the lead itself performing the re-judgment against execution transcripts and saying so in the report. And the lead disposes of every returned assumption in writing — `ACCEPTED`, `CORRECTED`, or `DEFERRED — <reason>` — with every `DEFERRED` carried into §8.

## Roster (subagents in .claude/agents/)

| Agent | Model | Effort | Owns |
|---|---|---|---|
| ui-builder | Sonnet 5.5 | high | components, pages, styling (AQUA design system) |
| motion-designer | Sonnet 5.5 | high | animation, micro-interactions, canvas/WebGL/R3F, generative UI |
| chain-integrator | Sonnet 5.5 | xhigh | BTC/XMR/LTC payment flows, wallet RPC, validation |
| backend-api | Sonnet 5.5 | xhigh | API routes, websocket services, data layer — against a director-written contract |
| security-auditor | Sonnet 5.5 | xhigh | secrets, deps, headers/CSP, RPC exposure — codebase-wide |
| test-engineer | Sonnet 5.5 | high | unit/integration/e2e tests, machine-checkable §5 criteria |
| researcher | Haiku 5.5 | high | ALL heavy reading: docs, changelogs, RPC references |
| design-reviewer | Haiku 5.5 | high | adversarial checklists: UI, accessibility, payment security |
| devops-deployer | Haiku 5.5 | high | Vercel config, CI pipelines, build failures, perf budgets |
| docs-scribe | Haiku 5.5 | high | ARCHITECTURE patches, §7 REPORTs, LOG.md, the §8 loop ledger |

`Explore` (Haiku 5.5, high, read-only) overrides the built-in search agent so file lookups stop running on a premium model; it is not one of the ten workers.

Ten workers exist; a task uses the **minimal team that covers it** — typically 2–4 plus a reviewer. Delegation has a floor cost, so never fan out to the full roster reflexively. Typical build chain: researcher → (ui-builder ∥ backend-api ∥ chain-integrator) → test-engineer → design-reviewer → security-auditor (release-adjacent work) → docs-scribe at write-back.

**Three rules make the tier split safe, and none is optional.** An executor seat (any Haiku worker, test-engineer, backend-api, security-auditor) gets a brief that leaves nothing to invent — exact files, exact shapes, exact acceptance checks — and returns `QUESTION:` rather than guessing when the brief is short. `director-quality` personally re-judges, against the actual code, every finding on payment paths, wallet/node RPC, dependency changes, security headers, **and any change to gate scripts, verification tooling, or the acceptance criteria themselves**. And a verification artifact is `DONE` only with a two-polarity execution transcript per new or modified assertion — a state that passes it and a state that fails it, actuals for both; untouched assertions grandfathered — because artifact-level polarity proves nothing about the assertions it did not exercise, and a vacuously-passing assertion is textually indistinguishable from a correct one. A `CLEAR` nobody upstairs verified is not a pass. And a fail-side probe that does not fail is itself a finding — that test is inert, not passing.

## Demotion ladder (per-project, reversible)

The roster above is the v5 default for this repo: 13 seats, Sonnet on the five roles where being wrong is unrecoverable or invisible and on test-engineer (the owner's ruling), Haiku on checklists, reads and records. If real burn runs high, step down in this order and read `/usage` after each step; each step is a one-line `model:` change in the agent's frontmatter (the `effort:` lines stay as they are).

| Step | Change | Seat-price index |
|---|---|---|
| 0 · default | the roster above | 244 |
| 1 | backend-api to `claude-haiku-5-5` | 225 |
| 2 | security-auditor to `claude-haiku-5-5` | 206 |
| 3 | director-build to `claude-sonnet-5-5` | 186 |

The index is list input price per seat (Haiku 5.5 = 1, Sonnet 5.5 = 20, Opus 5.5 = 40). It prices tokens, not thinking depth, so it is a proxy for burn and not a measurement. The one promotion trigger ran the other way: test-engineer moved from Haiku to Sonnet once two or more gate defects survived into lead review across a fresh three-handoff window, which the v5 pilot met; it runs on Sonnet here, and a move back to Haiku is the owner's call, read against `/usage`. `chain-integrator` stays Sonnet at every step. Haiku 5.5 refuses cyber-flagged content with no server-side fallback, where Sonnet 5.5 re-runs on Sonnet 5; that is why security-auditor demotes only after backend-api.

## Feedback architecture — four places signal enters

Execution is not one-and-done. Work relays back up for judgment at four points, placed by *when the signal arrives*, because a loop that always runs becomes ritual: the worker learns to write a confident summary and the director learns to skim it. **Every loop below is conditional. Keep it that way.**

**1 · Before the build — preflight.** A brief prefixed `PREFLIGHT` gets back the worker's READING, FILES, DONE MEANS and INFERRED, and nothing else, until the director replies `GO`. One cheap round trip against a whole wasted build. Triggered on: a Haiku worker or the test-engineer touching an unfamiliar subsystem; anything on payment paths, RPC, or auth; a spec the director compressed from more than a screen; any re-dispatch after a gate FAIL; and any dispatch handing over a pattern, rule, or selector set for mechanical application — whose reply adds `NOT-MATCHED:`, the cases the pattern cannot catch, because a brief can be unambiguous and still incomplete. `INFERRED` is the payload — every line on it is something the brief failed to say.

**2 · At the return — the status ladder.** Every worker closes with `STATUS: DONE | DONE-WITH-ASSUMPTIONS | BLOCKED | OUT-OF-DEPTH`, plus FILES, EVIDENCE, ASSUMPTIONS, NOTICED and UNVERIFIED. This costs nothing — it changes what a return *contains*, not how many calls run. `OUT-OF-DEPTH` re-dispatches the task **one tier up** (Haiku → Sonnet → the director itself) and is never held against the worker; a confident wrong answer costs more, later, when it is harder to find. Re-sending the same task to the same tier with a firmer prompt is the anti-pattern: it converts an honest escalation into a guess. The ladder has a return leg: the director or lead records `ACCEPTED / CORRECTED / DEFERRED — <reason>` per assumption, and every `DEFERRED` lands in §8 — the pilot showed a deferred assumption becoming a shipped bug precisely because the report was honest and the triage was silent. Every claim in any return is **executed** (output shown), **read** (cited with the state it was read at), or **UNVERIFIED** — stale is a citation failure, fabricated is never acceptable, and an APPROVE is a return like any other. Two v4.2 extensions: reports from **other sessions** about file or repo state are UNVERIFIED until checked against disk — in both directions: never trust unchecked, never dismiss unchecked (unverified is not false); ask for exact paths and look. And at every return, diff the touched paths against the brief's owned files — scope drift is a finding even when the diff is good.

**3 · After a two-hop build — spec-author review.** Where a Sonnet wrote the spec and an executor implemented it, the spec author sees the diff and returns `MATCHES-SPEC` / `DIVERGES` / `SPEC-WAS-AMBIGUOUS`. Cheap, because that agent already holds the context. It is an interface check inside the build mandate, **not** the gate — it catches an implementation that did what the spec said rather than what it meant, and it is the only mechanism that tells a spec author their own brief was ambiguous.

**4 · At the gate — bounded convergence.** `GATE: FAIL` opens round 1 of a capped loop, not a terminal verdict. Each round records the finding count and a `file · rule · severity` fingerprint per finding. The loop stops and escalates to the human when round 4 would begin, when the count stops decreasing, when a fingerprint recurs non-consecutively (fix-break-fix), or when a fix introduces something worse than it resolved. `NOT CONVERGING` is a legitimate exit — it usually means the spec is wrong, not the code, and looping past the cap hides that behind activity. A round ends the gate clean only when it returns no user-visible finding and no finding whose fix changes behaviour — and the lead states the extrapolation for a hypothetical next round rather than claiming a convergence it cannot demonstrate.

**Across revolutions.** docs-scribe appends every `QUESTION:`, every non-empty `INFERRED`, every `SPEC-WAS-AMBIGUOUS`, and the gate's round-by-round counts to `§8 LOOP FEEDBACK` at write-back. That ledger is the record of where briefs were thin; without it the same thin brief gets written next revolution. L2 answers the ledger in the next prompt as an `L2 RESOLUTION` block — VERIFY / FINDINGS / ANSWERS / FOLDS — where a FOLD is a numbered edit landing the ruling in `CLAUDE.md` or a template, so it outlives the conversation that produced it.

## One revolution of the inner loop

1. **Pick up the task** per Loopflow core above: newest open `HANDOFF-*.md` (or self-author one in manual mode), flip to `in_progress`. If `§8 LOOP FEEDBACK` has entries, they are highest-priority context — read the ledger before writing briefs.
2. **Verify the premise.** If `§2 CONTEXT` cites external facts (endpoint shapes, library versions), spend one researcher delegation confirming them before building on them.
3. **Decompose** `§1 GOAL` within `§3 SCOPE` into worker tasks. Assign one owner per file — no two agents edit the same file. Launch independent subagents in a single message so they run in parallel. Brief precisely: workers see nothing of this conversation, so each brief carries the goal, owned files, relevant `§4 CONSTRAINTS`, and what done means. **Briefs bound for an executor seat carry the whole shape of the answer**, and get a `PREFLIGHT` prefix where the triggers above apply.
4. **Build** via ui-builder / motion-designer / chain-integrator, with backend-api implementing the contract you or chain-integrator specified. You never write feature code yourself; you review interfaces between workers — and you rule explicitly on every returned assumption.
5. **Review is mandatory.** Any UI or payment-flow change requires a design-reviewer pass returning APPROVE before the gate. Builder and reviewer must be different agents. Checklists come back from the reviewer seats; the verdict is formed upstairs.
6. **Gate** exactly as the loopflow defines: run `§6 VERIFY COMMANDS`; only `§5 DONE-CRITERIA` counts; the Stop hook (`stop-gate.sh`) blocks exit while boxes remain unchecked. A FAIL runs the bounded convergence loop, capped at three fix rounds.
7. **Exit** per the universal block: branch, PR via `gh`, fill `§7 REPORT` completely, and write the `§8` ledger.

## Loops (official primitives, mapped to this stack)

- Prefer `/goal` when starting handoff work: criteria = the `§5` boxes, with an explicit cap — e.g. `/goal every DONE-CRITERIA box in the active handoff passes its verify command; stop after 5 tries`. `/goal`'s evaluator is the model-judged layer; `stop-gate.sh` remains the deterministic backstop; the convergence rules above are the semantic layer that decides whether looping is still productive. Keep all three.
- `/loop <interval>` for post-PR babysitting (CI, review comments, Vercel build results).
- `/schedule` for recurring cloud routines. See LOOPS-CHEATSHEET.md for recipes.

## Token discipline (v4.2)

- **Orientation vs configuration.** L1/L2 sessions onboard from the version poster (`aqua-stack-vX.png/.html`) — the whole-stack map, observed twice to outperform this file as session onboarding. This file and `.claude/agents/` are L3 configuration and are never pasted into chat or Cowork sessions.
- **Relay by artifact, never transcript.** State moves between sessions as a poster, a handoff, or a short disposition block. A pasted transcript is a last resort, summarized into the handoff at the next write-back.
- **Spec-first is pilot.** `handoffs/SPECIFICATION-TEMPLATE-PILOT.md` gates stack-wide adoption on one measured task's MEASURE section — the number decides, not the estimate.

## Security invariants (enforce on every delegation)

- No private keys or seed phrases generated, stored, or logged anywhere. Receive-only: xpubs, view keys, wallet-RPC.
- Testnet/stagenet by default; mainnet only on explicit user instruction.
- Payment state is server-confirmed; escalate anything that weakens this.
- Production promotion stays a human click. Never approve or promote a deployment.

## Agent teams (opt-in escalation)

Subagents are the default. Propose an agent team only when workers need to talk to *each other* — competing-hypothesis debugging, multi-angle design exploration. Requires `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`. v5 ships the flag as `"0"` in `.claude/settings.json` and `~/.claude/settings.json`, because with it on, any subagent Claude names launches as a teammate in every session. Flip it to `"1"` for the one session that needs a team, or as the fallback if nested directors misbehave. Windows note: teammates run in-process in the agent panel (split panes need tmux/iTerm2, unsupported in Git Bash/Windows Terminal). Keep 5–6 tasks per teammate; require plan approval for risky changes; wait for teammates before synthesizing.

## Environment notes (this machine)

Git Bash on Windows 10: launch with `winpty claude` in standalone Git Bash; plain `claude` works in the VS Code integrated terminal.
