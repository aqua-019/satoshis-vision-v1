---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261221-31
branch: claude/serene-wozniak-01kay4
base: v7
status: in_progress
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

- [ ] With `mm=1` there is no rail in the DOM from the first paint, and at 1,440 px the page starts at the window's left edge. Without it, and with `mm=2`, the rail is there as before. Fails when: the rail shows and then goes, or any other route changes.
- [ ] At 1,440 px the two cells sit side by side at 1.96 to 1; at 1,000 and 390 px they are stacked, with no sideways scroll. Fails when: either cell is cut.
- [ ] For a fixed queue answer, the grain count, the drawn set, the seats, the tile columns and the hash equal the gate's own arithmetic, and are the same on two loads. Fails when: a row of block 2 is seated below one of block 1, or the hash differs between loads.
- [ ] A pool heavier than the limit draws up to the limit and says the rest in words, with the right weight and count. Fails when: grains leave the vessel, or the words are missing.
- [ ] When block 1 is heavier than the median, the line `next block ends here` sits above the lip. Fails when: the page claims that the lip is the cut.
- [ ] On an arrival, exactly the mined ids that the field held or remembered fly, and no others. With no id list, none fly. Fails when: a transaction that merely left the pool flies, or one more request is made.
- [ ] Every state in section 3, E shows as its row says. Fails when: a missing pool reads 0, or an empty pool reads as missing.
- [ ] Block and tiles run no animation frame once settled. All three run none in a hidden tab, off screen, or under reduced motion. Fails when: a frame is counted in any of those.
- [ ] No text is drawn on a canvas, every label is 12 px or larger and at least 4.5:1, and the switch works from the keyboard. Fails when: `fillText` appears in `src/moneromempool/`.
- [ ] A drawn frame of a full vessel, 6,000 grains, was measured at under 12 ms at the 95th percentile, with the figure in section 7. It is a measurement, not a CI assertion, because runners differ.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The only existing assertion that changed is the one in section 3, F.
- [ ] The section 6 commands exit 0, and only the page's own three ceilings moved.
- [ ] The `verify` skill was run on `/live/mempool?mm=1` at 1,440, 1,000 and 390 px in all three faces, and on `/live/mempool`, with the steps in section 7.
- [ ] `design-reviewer` compared the three faces with the mockup, and `director-quality` re-judged the gate changes, both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-3, and `status:` is `done`.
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

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LOG-LINE:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
NOTES:

Also give: each new assertion with the probe that failed it · the frame times · the page's three sizes before and after · every difference from the mockup, with the reason · screenshots are not needed.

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
