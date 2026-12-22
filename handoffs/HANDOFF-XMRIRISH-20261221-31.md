---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261221-31
branch: claude/serene-wozniak-01kay4
base: v7
status: done
archived: false
mode: normal
outcome: "The V7 mempool page shows the projected block as a field of grains, a fee storm or fee tiles, all from live data, at full width."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-2 · the projected block in three faces, and the page at full width

Base: `origin/v7` at `5912994` (`5912994bdca48e9bd99ecacec638ac61dd511b5c`, the #257 merge). `git fetch origin`; if `origin/v7` is anything else, STOP and report. Put the session's assigned branch there and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-31.md`. **The pull request goes into `v7`, never `main`.**

Visible on `v7` previews only, at `/live/mempool?mm=1`. Nothing links to it. Classic and production are untouched.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- The V7 page has no left stats rail and uses the full width, as in the mockup.
- Beside the chain sits the cell **projected block**, with a switch between three faces: **block** (one grain for about 100 bytes, sorted by fee), **storm** (one cluster per transaction) and **tiles** (one tile per transaction, area by weight).
- All three draw the queue answer the page already reads. Nothing new is requested.
- When a block arrives, exactly the transactions it mined fly from the field to the new slab.
- The field moves only while something changes. It is still under reduced motion, in a hidden tab and off screen.

The series: MM-1 is done. **MM-2 is this one.** MM-3: fee tiers, the pending table, the tracked lane, find. MM-4: the inspector.

## 2 · CONTEXT

Measured by L2 on 21 Dec, on `v7` at `5912994`, on production, and on a trial of Part A. Re-measure a line number before relying on it.

**The design of record:** `docs/v7-mockups/moneromempool.html`. Do not edit it. The cell is `data-k="7"`:

| What | Line |
|---|---|
| The cell's markup: header, switch, vessel, labels, foot, capacity bar | 335 to 337 |
| Its styles | 110 to 113, 204, 218 to 221, 256 to 259 |
| Block face: geometry, layout, flight, drawing, picking | 495 to 545 |
| Storm face | 373 to 394 |
| Tiles face | 698 to 719 |
| What happens when a block lands | 643 to 645 |

**The data.** `reads.queue` holds the last `/api/xmr/mempool/queue` answer, and `queueStatus` its state.
- `txs` is ordered by fee ÷ weight over the whole pool. Each row's `block` is its projected block, 1 to 8, or `null` beyond that. Rows of block 1 are not always a prefix, because the model skips a transaction that does not fit.
- `model.median_weight` and `model.max_weight` come from the node. `tier` can be `null`.

**Real sizes.** Over the last six hours the pool's median was 94 KB, its 95th percentile 295 KB and its peak 388 KB, with at most 179 transactions. It never passed 2 × the median, which is what the vessel holds.

**The lip is not a hard cut.** Of the last 332 blocks, 37 were heavier than the median, the heaviest 316,863. The queue model does the same when fees pay for it. The mockup's label "clears next block" would then be false, so section 3 changes it.

**Cost.** In L2's test, on two CPU cores without a GPU, one frame of a full vessel (6,000 grains) took 3.3 ms, and 7.5 ms with 2,000 more in flight.

**The rail.** `layout/SiteLayout.tsx` shows it from the route table, and the route is Classic's too. L2's trial read `?mm=1` there: 31 more bytes gzip on each page, no ceiling crossed, `verify-shell` 96 of 96. One check in `verify-mm` goes red, by design (section 3, F).

**The live feed learns of a block up to 15 s after the queue answer has already lost its transactions.** The two are matched by transaction id, never by time (section 3, D).

## 3 · SCOPE

**IN**

**A. No rail.** With `mm=1` the site's left rail is not rendered at all, from the first paint, so nothing jumps. Without the key, and with any other value, every route is as before. A comment says that this goes at the swap (MM-6), when the route table takes over.

**B. The layout.**
1. From 1,100 px of page width: two columns, chain and projected block, 1.96 to 1, as in the mockup. Below that the projected block sits under the chain. The page keeps measuring its own width, not the window's.
2. The vessel is 520 px high in two columns, 400 px stacked, 300 px under 700 px.
3. The space under the chain stays empty until MM-3 puts the tracked lane there.

**C. The cell.**
1. Header: `projected block`, the MODEL chip, the projected height as on the slab, `1 grain ≈ 100 B`, the grain count, the switch, and a state word: `pouring`, `still · settled`, `still · reduced motion`, `paused · off-screen`, or `tiles · fee order`.
2. The switch is a radio group that works with the arrow keys. `block` is the default. The choice is session state, like MEAN and MEDIAN.
3. Foot: `97.6 KB of 300.0 KB median · 33% full · 38 pending`, and `· 112 in the next block` when that is fewer. Then the queue's own state in the page's existing words, and `draw` with the layout's hash. No "replay".
4. The capacity bar: pending weight by tier over 2 × the median, with a tick at the median.
5. **Every label is DOM text of 12 px or more.** The mockup writes the storm's and the tiles' labels on canvas; the page does not.
6. Two labels change, for truth: `lip · the median · 300.0 KB` and `collar · the limit · 599.4 KB`, both from the model's figures. When block 1 ends more than one grain row away from the lip, a thin line marks its end, labelled `next block ends here`.
7. Pointing at a grain, cluster or tile shows one line: the id's first ten characters, the rate in pcn/wt, the weight, the tier, and `next block` or `block +n`. It is not a control yet: no pointer cursor, no click. MM-4 does that.
8. Each canvas has `role="img"` and a label that says the figures in words, by tier.

**D. The three faces.**
1. **One drawn set for all three.** Rows are sorted by projected block, then by the order they came in. They are drawn up to `max_weight`. What does not fit is said in words: `+214.0 KB past the collar · 96 tx`.
2. **Block:** 100 weight units a grain, at least one grain per transaction, laid from the bottom in alternating rows, highest fee first. New transactions pour in from the mouth. Others glide to their new seats. The first answer after a load is laid out at once, without a pour.
3. **Storm:** one cluster per drawn transaction, blown toward the next-block bar by how full the block is.
4. **Tiles:** 40 columns of 1/20 median each. The half past the lip is hatched and dimmed. A change cross-fades: 240 ms, or 700 ms when more than three left.
5. **Leaving.** A transaction that is gone from the newest answer fades in 330 ms, and its last seat is remembered for 30 s.
6. **A block arrives.** The session audit already reads the block's transaction ids, once per arrival. `reads.ts` hands that list on, with no new request. Every listed id that is in the field, or remembered, flies from its last seat to the new slab, within the ribbon's settle stroke. In the storm, those clusters fly into the bar. In the tiles they cross-fade. With no list, nothing flies. Never guess which ones were mined.
7. A `null` tier is drawn in neutral ink, never as `slow`.
8. The same answer always gives the same picture: positions come from the transaction id, and nothing uses `Math.random()`.

**E. States.** The page's existing queue states, with their existing words, inside the vessel:

| State | Field |
|---|---|
| Loading, unlisted, failed, expired | empty vessel with the words; foot figures are em-dashes; no capacity bar |
| Held (stale) | the last good answer, marked with its age, and still |
| No model | the words; no lip, no collar, no grains |
| Truncated or partial | the drawn part, with the page's existing note |
| Empty pool | empty vessel, `nothing pending`, 0 KB, 0% |

**F. Gates.** Extend `app/verify-mm-model.mjs` and `app/verify-mm.mjs`. No new gate file.
- The geometry, the drawn set, the seats, the tile columns, the flight list and the hash are pure functions, tested offline.
- `verify-mm`'s check that only the door names the key becomes: exactly two files name it, the door and `SiteLayout.tsx`. No other existing assertion changes.
- `verify-bundle`: the page's three own ceilings are set again at the measured size plus 15%, with the measured comment. No other ceiling moves.

**OUT:** the tracked lane and anything tracked, so no tracked grains, rings or carets · the inspector and clicks · the weather behind the strip · a phone layout · the settle stroke itself · everything under `api/` · Classic and its gates · `docs/v7-mockups/`.

**CITES:** R-01, R-03, R-04, R-07, R-08, R-11.

**PINS:** the 1,950 ms settle stroke is still the only CSS animation (`verify-mm` §6) · nothing transforms under reduced motion (§7) · the page's reads and their pace (§9) · one block read per arrival · `/live/mempool` without the key stays Classic, its prerendered HTML unchanged but for chunk hashes.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**For this change.**

- **The page stays one script and one stylesheet.** `verify-bundle` leaves it out of `lazyJsRaw` only while that is true, and `lazyJsRaw` has 17 bytes left. So no dynamic import for a face, and no new shared module that other pages would load.
- **One loop at a time.** Only the face on show draws, at 30 frames a second at most. Block and tiles stop their loop as soon as nothing moves. The storm runs only while it is on show, in view and in a visible tab. Use `observeDrawable` from `design/usePageActive.ts`; `verify-govern` fails a loop that runs in a hidden tab.
- **Reduced motion:** every face is one still drawing per answer, and a block's arrival replaces it.
- No figure comes from the mockup's replay. The median and the limit are the model's, not constants. `verify-mm-model` §13 already fails on them.
- Every CSS rule stays under `.mm`. Fonts are the site's own. No new dependency.
- The mockup is a picture: port its look and arithmetic, not its page, its globals or its replay.
- No clovers on blocks.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] With `mm=1` there is no rail in the DOM from the first paint, and at 1,440 px the page starts at the window's left edge. Without it, and with `mm=2`, the rail is there as before. Fails when: the rail shows and then goes, or any other route changes.
- [x] At 1,440 px the two cells sit side by side at 1.96 to 1; at 1,000 and 390 px they are stacked, with no sideways scroll. Fails when: either cell is cut.
- [x] For a fixed queue answer, the grain count, the drawn set, the seats, the tile columns and the hash equal the gate's own arithmetic, and are the same on two loads. Fails when: a row of block 2 is seated below one of block 1, or the hash differs between loads.
- [x] A pool heavier than the limit draws up to the limit and says the rest in words, with the right weight and count. Fails when: grains leave the vessel, or the words are missing.
- [x] When block 1 is heavier than the median, the line `next block ends here` sits above the lip. Fails when: the page claims that the lip is the cut.
- [x] On an arrival, exactly the mined ids that the field held or remembered fly, and no others. With no id list, none fly. Fails when: a transaction that merely left the pool flies, or one more request is made.
- [x] Every state in section 3, E shows as its row says. Fails when: a missing pool reads 0, or an empty pool reads as missing.
- [x] Block and tiles run no animation frame once settled. All three run none in a hidden tab, off screen, or under reduced motion. Fails when: a frame is counted in any of those.
- [x] No text is drawn on a canvas, every label is 12 px or larger and at least 4.5:1, and the switch works from the keyboard. Fails when: `fillText` appears in `src/moneromempool/`.
- [x] A drawn frame of a full vessel, 6,000 grains, was measured at under 12 ms at the 95th percentile, with the figure in section 7. It is a measurement, not a CI assertion, because runners differ.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The only existing assertion that changed is the one in section 3, F.
- [x] The section 6 commands exit 0, and only the page's own three ceilings moved.
- [x] The `verify` skill was run on `/live/mempool?mm=1` at 1,440, 1,000 and 390 px in all three faces, and on `/live/mempool`, with the steps in section 7.
- [x] `design-reviewer` compared the three faces with the mockup, and `director-quality` re-judged the gate changes, both in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-3, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-mm-model.mjs
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-mm.mjs
node verify-shell.mjs
node verify-memviews.mjs
node verify-motion.mjs
node verify-govern.mjs
node verify-csp-dom.mjs
node verify-hydrate.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE
MODEL: the lead on the session's configured model, `design-reviewer` and `director-quality` on the models pinned for their seats. Both reviewers' own MODEL lines agreed with their pins. No fallback, no other seat; the lead wrote the code and the gates.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. `printenv CLAUDE_EFFORT` printed `xhigh` for the lead, not the `max` that the lineup names.
GATE-TALLY: evaluated 16 boxes, 1 open. The open one asks for a green CI on the commit that holds this report, so it cannot be ticked here; the pull request carries the result. No try of 3 was used.
REVIEW: both in a fresh context, neither wrote any of it.
- `design-reviewer`: REQUEST CHANGES (High 1, Medium 2, Low 7, Nit 5), then APPROVE (Low 1, Nit 3), then a check of those fixes at 320 to 390 px: APPROVE, Nit 1, since fixed.
- `director-quality` on the gates: FAIL, FAIL, PASS. At Medium or higher: 8, 3, 0. Three Lows were left at the PASS, all since fixed. Not reproduced: 0. This was the run's one re-judgment home for gate tooling.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Gate round 1 of 3 · FAIL · High 3, Medium 5 · `verify-mm.mjs`: flight-self-report, end-line-unmeasured, land-clock-race (High); idle-only-frame-count, painted-picture-unmeasured, rail-other-routes, imported-constant, arrival-request-count (Medium). The common cause: the gate asked the page what it had done. It now reads the canvas's own drawing calls and pixels.
- Gate round 2 of 3 · FAIL · Medium 3: painted-picture-unmeasured and arrival-request-count, both narrower than before, and word-before-commit, new. The other six closed.
- Gate round 3 of 3 · PASS · Medium or higher 0. No fingerprint came back.
DECISIONS:
1. **The rail before React starts.** Aqua, 22 Dec: accepted until MM-6. The server sends Classic's prerendered HTML for this address, because the address differs from Classic's only by its query. On a slow connection that whole page, rail included, is painted first: with a slow 4G profile it stood for 195 ms (first paint at 2,332 ms, cleared at 2,527 ms). React's first commit has no rail, and `verify-mm` §12 holds that. Taking the rail out of the static document would change Classic's HTML, which section 3 pins, and the rest of Classic would still flash. At the swap the address gets its own HTML.
2. **Drawing stops at the first transaction that does not fit under the limit.** A later, lighter one is not moved forward to fill the gap, so the drawn set is always a prefix of the order in section 3, D.1. Undo: `break` to `continue` in `drawnSet`, and the words then have to say "some of" what is left.
3. **Mined ids stay hidden for 30 s if a late answer still lists them.** The queue answer and the block come from two reads, up to 15 s apart in either order. Without this the mined transactions would fly out and pour in again.
4. **Under 4 px the grain pitch goes in half steps** (3.5 px on a 390 px phone), so that 6,000 grains fit a 300 px vessel. A grain there is still at least 2 CSS px wide.
LOG-LINE:
- XMRIRISH-20261221-31 · done · v7 — MM-2: the V7 mempool page at `/live/mempool?mm=1` has no left rail and shows the projected block beside the chain as a field of grains, a fee storm or fee tiles, all from the queue answer it already read; mined transactions fly to the new slab by id; still under reduced motion, hidden, off screen and on a held answer; no new request, no new dependency · PR #259
LEDGER-LINE: none proposed
INFERRED: 0 of 4 corrected.
- "Rows in the order they came in" is the order of `txs` in the answer, which is fee order over the whole pool.
- "Within the ribbon's settle stroke" is measured from the moment the slab starts to settle. If the block's list comes late, the flight takes what is left of 1,950 ms, and at least 600 ms.
- Held means still for all three faces, the storm included, as the state table says.
- `status: done` with `archived: false`, because `_TEMPLATE.md` sets `archived` once L2 confirms.
SCOPE SWEEP: `app/src/moneromempool/` (`Field.tsx` and `field.ts` new; `mm.tsx`, `reads.ts`, `model.ts`, `moneromempool.css`), `app/src/layout/SiteLayout.tsx`, `app/verify-mm.mjs`, `app/verify-mm-model.mjs`, `app/verify-bundle.mjs` and this file. No dependency, route, request, environment value or `api/` change. Nothing listed under OUT was touched. The prerendered HTML, `sitemap.xml` and `robots.txt` (31 files) are the base build's byte for byte once chunk hashes are taken out.
DISCLOSED:
- **Two small commits came after the reviews**, and no reviewer has read them. They take up what the last reports left: a tap that found nothing no longer leaves its point behind (two lines in `Field.tsx`); two of `verify-mm`'s time limits are wider, as the reviewer proposed, because they could go red on correct code when the machine is four to six times slower (short cross-fade 400 to 550 ms, a flight's early end 300 to 400 ms); two new assertions. Each has its fault, and the whole of section 6 was run after them.
- Attributes that the first version put on the canvas so that the gate could read what had flown are gone. They were the page grading itself.
- Two of the lead's own faults turned out to do nothing and were replaced, and one new check missed its fault once (a tapped line that is picked again). It was rewritten and then went red.
- The frame times were taken before the last label and pointer fixes. The drawing code has not changed since.
- Left as they are, all below Medium: in narrow tiles the foot labels lie across the dashed median line on their own dark ground; with a median of 1.2 MB, four times the usual 300 KB, two tile labels touch by 2 px at 320 px; the storm says `pouring` for as long as it runs; flights are cut at the vessel's edge; rows without a tier and weight that the list does not name share one grey.
PR: #259, a draft into `v7`: https://github.com/aqua-019/satoshis-vision-v1/pull/259
NOTES: for MM-3
1. **The space under the chain** is the first column's, below the ribbon. It is empty from 1,100 px of page width and absent when stacked.
2. **Tracked grains:** `Painter.point(id)` already picks one transaction out in all three faces, and `Painter.pick(x, y)` gives the transaction at a point. `drawnSet` gives each one's block, tier and first grain. A tracked transaction past the collar is not drawn, so the lane has to say where it is.
3. **Room:** the page's JS has 8,401 bytes raw and 2,949 gzip left under the new ceilings, its CSS 568 gzip. The site's own `lazyJsRaw` and `totalJsRaw` are full, so MM-3 has to stay inside the page's chunk.
4. **`verify-mm` takes about three minutes.** MM-3's checks will add to it; `ci-shards.mjs` may want it in another shard.
5. **The pinned clock** in `verify-mm` needs `tick()` before `land()`, or the arrival is measured against the wrong time. `rec` and `tape` record what the canvas draws.
6. **At the swap (MM-6)** the `mm=1` condition in `SiteLayout.tsx` goes, and the address gets its own prerendered HTML, which ends Classic's flash.

KNOWN LIMITS (also in the pull request):
- **Classic flashes first.** The server sends Classic's prerendered page for this address, so on a slow connection it shows, rail included, until the app has started (about 0.2 s on slow 4G). Accepted by Aqua until MM-6.
- **The height can lag.** The queue answer has no tip height, so the projected height can run one block behind the field for up to 15 s. Flights are matched by transaction id, so they are not affected.
- **No flight without a projection.** The block's id list is read for the session audit, and that only for a block this session holds a projection for. A block that lands in the first seconds after loading, or without a model, clears the field without flights.
- **Only tested on mocked answers.** The gates and the looks used made-up pools. The live feed was not opened in a browser.
- **Frame times are one machine's.** No phone was measured.
- **No phone layout.** At 390 px the cell is stacked and legible, nothing more. That is a later handoff.
- **`verify-mm` takes about three minutes** on four cores. The note in `app/scripts/ci-shards.mjs` still says about 60 s for it, so shard 1 is longer than it plans for. The file is outside this handoff.

THE PAGE'S SIZES (bytes, Node 22, zlib level 9):

| | before (MM-1) | now | new ceiling |
|---|---|---|---|
| JS raw | 29,064 | 56,003 | 64,404 |
| JS gzip | 9,794 | 19,659 | 22,608 |
| CSS gzip | 3,204 | 3,782 | 4,350 |

FRAME TIMES, 6,000 grains, four CPU cores, no GPU. Each is a drawn frame from the start of its callback until the canvas is rasterised (forced with a one-pixel read), in ms:

| Face and movement | 95th percentile at 1× | highest at 1× | 95th percentile at 2× | highest at 2× |
|---|---|---|---|---|
| block, the gaps close | 4 | 5 | 7 | 7 |
| block, the mined ones fly | 6 | 9 | 8 | 11 |
| storm, running | 6 | 9 | 9 | 10 |
| tiles, cross-fade | 2 | 3 | 8 | 8 |

EVERY DIFFERENCE FROM THE MOCKUP:

| In the mockup | On the page | Why |
|---|---|---|
| storm and tile labels written on the canvas | DOM text, 12 px or more | section 3, C.5 |
| `lip · clears next block`, `collar · 2× median` | `lip · the median · 300.0 KB`, `collar · the limit · 599.4 KB` | C.6 |
| nothing marks the end of block 1 | a thin line, `next block ends here` | C.6 |
| "replay" in the foot | the queue's own state | C.3 |
| tracked grains, rings and carets; a click opens the inspector | none | OUT |
| the storm's bar holds the whole pool | it holds block 1 by tier, against the median | it is labelled `next block` |
| a scan wave rises through the grains, and a new slab lights them up | neither | the wave moves while nothing changes, and block has to stop |
| the median and the limit are constants of the replay | the model's figures; no model, no lip and no collar | section 4 |
| one row of header, one row of labels over the tiles | in a narrow cell the switch and the state word take a second row, and so do the tiles' labels; the tiles start 46 px down | 12 px labels do not fit side by side |
| the `mouth` label is always there | on a held answer its place holds `pool list 45 s old` | the age has to be on the picture itself |
| flights cross the page to the slab | they are cut at the vessel's edge | each face draws on its own canvas, and a second one over the page would be a second loop |
| the capacity bar's tick is orange | it is white | orange would vanish on the orange tiers |
| the storm's `past the collar` line is one row at the foot | it wraps clear of the bar where the vessel is narrow | it would cover the bar |
| the pointer's line is one row | it wraps onto two where the vessel is narrower than its text | cutting it would drop the fee tier or the block |
| a `null` tier is not in the replay | neutral ink, the same as the bar's unlisted share | D.7 |

EACH NEW ASSERTION AND THE FAULT THAT TURNED IT RED. Every fault was put into a copy, never into the tree. Offline, `verify-mm-model`, 63 assertions, none that stayed green:

| Assertions | Fault planted in the copy |
|---|---|
| order by block; a grain is 100 units and starts where the last ended; block 2 never below block 1 | fee order in place of block order; a grain of 120 units |
| under the limit nothing is past the collar; past it the set stops; the rest in words; exactly the limit is drawn whole | `skip` in place of `stop`; no limit; the rest counts nothing; the limit exclusive |
| at least one grain each; more grains than seats | no least grain; the limit exclusive |
| a cut list says "not listed", or "past the collar" once it reached it; a list cut inside block 1 gives no end | called past the collar; never reaching it; the cut ignored |
| no model; an empty pool; a `null` tier | still draws; reads as missing; becomes slow |
| three vessels, six each: seats, none outside, alternating rows, lip and collar, strength, the pointer's transaction | a grain of 120 units; pitch 1 px more; pitch never narrows; rows do not alternate; strong at the floor |
| the end of block 1 above and below the lip, in three vessels; from two rows away; none for an empty block 1 | fee order; a grain of 120 units; the line at the lip; from one row; for an empty block |
| 178 label positions without a clash | labels ignore each other; a label of 4 px |
| the tile rectangles; the last column; a tile runs on | columns of 1/18; a tile does not run on |
| flights: held and remembered for 30 s, not one that only left, none without a list | every shown one flies; never forgets; 8 s; upper case ids not matched |
| the hash: own FNV-1a, and what changes it | hash of ids only; hash without the grid |
| the state words, the foot, both bars, the wind, the unlisted share, no answer, empty, no model, the canvas label, the pointer line | each word or figure changed by itself |
| no text on a canvas | a `fillText` |

In the browser, `verify-mm`, 96 new assertions and the one that section 3, F changes, none that stayed green. From section 13 on they read the canvas's own drawing calls and pixels:

| Assertions | Fault planted in the copy |
|---|---|
| exactly two files name the key (the one that changed) | a third file names it |
| §12 no rail from the first commit; starts at the left edge; `mm=2` keeps the rail; so do the other routes | the rail for one commit; its column stays; any value of the key drops it; every route drops it |
| §12 side by side 1.96 to 1 from 1,100 px of page; stacked below; the vessel's three heights | 1.5 to 1; two columns at every width, from 1,000 and from 1,400; 10 px more, one width at a time |
| §13 header, hash, every seat with its colour and strength, neutral ink, level line, labels, end line and lip, foot, bar, canvas label | transactions counted for grains; a hash that changes per load; seats one off; tier colours reversed; strong at the floor; no tier painted slow; no level line; the lip called the cut; the end line or the lip never drawn; the foot without block 1; the tick at 40 %; the role dropped |
| §13 pointer line, a tap, not a control, arrow keys, session state, storm's dots and bar, the tiles' places and colours, second load, two device pixels to one | eight characters; a lifted finger clears it; a pointer cursor; ArrowDown dead; the face in the address; the storm draws one cluster; the bar counts everything; tiles past the lip not dimmed; the hash per load; device pixels ignored |
| §13 the storm's bar by tier and its hatch; the clusters drift; the collar line and the hatch under it | the bar never filled; its hatch gone; the clusters stand; the collar never painted; the block's hatch gone |
| §13 the tiles along the whole weight; their hatch and median line | every tile at half height; only the first tile of each transaction; the hatch gone; the median line gone |
| §13 a tapped line stays with its transaction in the storm; it changes with the face; a tap that found nothing shows nothing later | the point is picked again with every answer; the id outlives the face; the empty tap leaves its point |
| §14 past the limit; under the collar; the end line; "the lip is not the cut"; the rest in storm and in tiles | no limit; the line never drawn; the lip called the cut; the words left out, in each face |
| §15 the mined ones fly from their seats to the slab, in time, in block, storm and from memory; one block read, and no other request by path, query and pace | one more flies; every other one moves; they vanish at once; they land elsewhere; 0.2 s; 1.5 s too long; they start at the floor; memory of 0.2 s; the dots go to the left edge; a second read of the block; one more read of the queue, of the fees, of the block record, of a transaction; flights 0.5 s late |
| §15 not put back; gaps close by a glide; new ones pour from the mouth; what merely left; no list; tiles gone, and by a cross-fade | the taken list dropped; seats 3,000 on; a leaver flies; a jump in place of the glide; new ones rise from the floor; a fade of 1.0 s; the projection guessed; no cross-fade; cross-fades of 0.6 and 1.3 s |
| §16 loading, unlisted, failed; held twice; expired; no model; empty; cut | one word for all; the age dropped; the storm runs on; the last answer kept; "no model" only; nothing said; the note without the cut |
| §17 at rest, storm's rate, hidden, hidden while pouring, visible again, off screen, off screen with new transactions, into view | never stops; 60 a second; draws when unseen; asleep for good; never learns it is in view |
| §17 reduced motion in each face, two loads alike, an arrival, new transactions | the word missing; the preference not read; tiles loop; random positions; the arrival not shown; not laid out at once |
| §18 labels and the pointer's line at six widths | 11 px; the pointer's line at 8 px; narrow labels only below 350 px; the median line from the top; the storm's rest line over the bar; tracked labels at 320 px |

- `verify-bundle`: with MM-1's three ceilings this tree is red on exactly those three, 38 passed and 3 failed.

THE `verify` SKILL, on the final build, before the commit. Mocked answers unless said otherwise:
- `/live/mempool?mm=1` at 1,440, 1,000, 768 and 390 px, each in block, storm and tiles: `still · settled`, `pouring`, `tiles · fee order`; no rail, no sideways scroll, nothing in the console.
- Themes indigo and phosphor at 1,440 and 390 px: the field keeps its own colours, nothing in the console.
- `/live/mempool` (Classic) at 1,440 and 390 px against the base build: 0 pixels different, same rail, same text, same markup.
- Through the nav to Classic: rail. `?mm=1` typed: no rail. Back: rail.
- The API answering 501: `the pool read failed`, em-dashes in the foot, no capacity bar.
- Resized while loading, then to 500 px: laid out again. Feed cut: the last answer stays, still, with its age.
- Reduced motion, by keyboard: each face stands still, two pictures 700 ms apart are equal.
- UNVERIFIED: the live feed, a real phone, a screen reader, Firefox and Safari.

SECTION 6, on the final tree, one after the other: typecheck, build, `verify:static`, `verify:bundle` 41, `verify-mm-model` 195, `verify-mm` 195, then `verify-shell` 96, `verify-memviews` 98, `verify-motion` 25, `verify-govern` 50, `verify-csp-dom` 35, `verify-hydrate` 29. Every one exited 0, `verify-memviews` on its second start: it looks for Chromium in a folder layout this machine does not have, fell back to WebKit, which is not installed, and stopped before its first check. With `PLAYWRIGHT_BROWSERS_PATH` pointed at the installed Chromium it ran whole. The gate itself was not touched.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · to -28 (#257), and to -24's notes

- **VERIFY: MATCHES section 7.** #257 is merged into `v7` as `5912994`, a merge commit. L2 compared 449 files: exactly the 40 named ones changed.
- **ANSWERS** to -24's notes.
  1. *The queue answer has no tip height.* It gets one in the tip-verification handoff on `main`, which reaches `v7` by sync. Until then, flights are matched by transaction id (section 3, D), and the projected height can run one block behind the field for up to 15 s. Put that in Known limits.
  2. *`receive_time_source` says `node` when only one row has the node's time.* Same handoff.
  3. *A missing `tx_count` on `/api/xmr/blocks` becomes 0 in the shared feed.* Deferred to the swap, when Classic no longer reads that mapper.
- **RULING since -24** (Aqua, 21 Dec): the left rail is hidden on this page.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-3, then a second sync of `main` before MM-4.
