---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-40
branch: claude/wizardly-mayer-ng94bk
base: v7
status: done
archived: false
mode: normal
outcome: "Opening a transaction shows six small live pictures of what the chain says about it, and opening a block shows every transaction by weight and every payout it made."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-5b · the pictures in the inspector

Base: `origin/v7` with handoff -39 merged. Check it first: `git fetch origin`, then `handoffs/HANDOFF-XMRIRISH-20261223-39.md` must be on `origin/v7` with its section 7 filled, and `api/_weights.js` must be there. If not, STOP and tell Aqua. Put the session's assigned branch on that commit, name the commit in section 7, and write this file to `handoffs/HANDOFF-XMRIRISH-20261223-40.md`. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, at `/live/mempool?mm=1`. Nothing links to it. Classic and production are untouched.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **A transaction** has the mockup's six pictures: how far it is confirmed, its rings, the ages in them, what an observer cannot see, its outputs, and its place by fee.
- **A block** shows all of its transactions by weight, also when it was mined before the page was opened, and its payouts where it has them.
- **A visitor who has just come** sees since when each pending transaction waits.

The series: MM-1 to MM-5 are done. MM-5b is this one. The fee weather gets a handoff of its own, and MM-6 is the swap with Classic.

## 2 · CONTEXT

Measured by L2 on 23 Dec on production and on the merged tree of -39. Re-measure a line number before relying on it.

**The design of record:** `docs/v7-mockups/moneromempool.html`. Do not edit it.

| Part | Mockup |
|---|---|
| The six pictures | `panels` 404 to 415, one entry a line from 407; grid and box 208; markup 611 |
| Receipt art | `art` 627; box 178; markup 614 |
| Full mosaic, payouts in a block | `mosaic` 700; `blockExtra` 814 |
| The tracked transaction in the strata | 731 |

**The data.** All of it is on `v7` since -39, and the page uses none of it yet.

| Address | What it holds | Measured |
|---|---|---|
| `/api/xmr/decoys/<id>` | `tip_height`, `truncated_inputs`, `inputs[].ring[]` with `block_height`. At most the first 32 inputs. 503 when a node gave no whole answer | 0.3 to 0.9 s; 1.3 KB for one input, 37 KB for 32 |
| `/api/xmr/block/<height>/weights` | `hash`, `block_weight`, `fields` `size, weight, fee, inputs, outputs`, `rows` in the order of the block's own list, without ids, and `miner: { size, outputs }`. The newest 720 blocks only, older ones 404 | 0.3 to 0.7 s; 4 KB for 158 transactions |
| `/api/feeds?src=poolrecord&res=1m` | beside the samples `first: { since, fields: ["id16","t"], rows }`: when the recorder first listed each pending transaction, by the first 16 characters of its id. A row stays ten minutes after its transaction has left. `t` equal to `since` means then or earlier | 10 KB on the wire |
| `/api/xmr/tx/<coinbase>` | `coinbase_outputs`, which `parseChainTx` reads as `pays` | |

- **They fit together.** For four blocks between 3 and 700 back, L2 found as many rows as ids, the same hash, and weights that add up with `miner.size` to `block_weight` exactly. The four fee floors of the pool's answer sort every row by `fee ÷ weight`.
- **Ring ages.** Of 1,536 members of 12 pending transactions the youngest had 9 blocks, the oldest 2,190,221. In half-decades of blocks they fill all but the first and the last of the mockup's 14 bins. One transaction in that pool had 146 inputs.
- **First seen.** The recorder's time was up to 185 s earlier than the server's own, and up to 55 s later.
- **Frames.** At rest the page asks for no animation frame, and `verify-mm` §17, `verify-mm-list` §11 and `verify-mm-cells` §14 hold it to that. The funnel runs on the site's shared clock (`useAnimationSeconds`), at most 30 a second and only in view.

**Room.** The page's script is 194,903 bytes raw, 68,842 gzip, its sheet 9,706 gzip. The site's own sum `lazyJsRaw` has about 440 bytes left. All shards of the last CI run ended within ten minutes.

**To build on:** `Plot.tsx`, `Payouts.tsx` with `packing` and `clusterIn` in `cells.ts`, `Picture` and `mosaicShapes`, `Funnel.tsx`, `Lookups` in `reads.ts`, `sighted` in `seen.ts`.

## 3 · SCOPE

**IN**

**A. Six pictures in the transaction's sheet,** two across, after the confirmations as in the mockup. Then `read it from the node`, then the rest in today's order. Each has a line under it that names it, as DOM text.

1. **`status`.** Dust that gathers into a lattice as confirmations come, inside a ring of ten parts that fill, by `confirmations ÷ needed`. Unlocked is white and complete. Without a known number no part is filled.
2. **`rings · 2 inputs × 16`.** Each input a centre with its ring members in orbit, further out the older they are, on a log scale. Up to five inputs, then `+4 more`.
3. **`ring ages · log scale`.** The members in 14 half-decades of blocks, with marks at one day and one year, `new` and `old`. All of one colour: the mockup tints the young ones, and that reads as a hint.
4. **`observer view`.** The fee is a figure. Amounts, receivers and the real spend are fog.
5. **`outputs · 2 one-time keys`.** Up to four, each with its view tag, then how many more.
6. **`fee position`.** The pool by fee as a barcode, the end of block +1 as a dashed line, this one lit. Once mined: the same of its block when the page holds that block's weights (D), else `mined in 3,834,609`.

For all six:
- **Every ring member is drawn alike,** in 2 and in 3. No word names a single one: `32 ages, from 28 min to 2.8 y, half of them under 12 d`. Under the pictures stands the mockup's sentence that distance is age only and nothing marks the true spend.
- What is not read says `not read`, and what could not be read says so. No picture stands for a figure that is not there.
- One subscription to the shared clock for all six, at most 30 frames a second, only for those in view, and only while a transaction is open. Under reduced motion each stands complete and asks for no frame.
- The same transaction gives the same pictures. No `Math.random`.
- A miner's own transaction has `status` and `outputs` only.

**B. Ring ages,** through `Lookups`.
1. They are asked for when the inspector shows a transaction whose own record the page has read, and not before. So the id was named to this site's server already. Opening one that is on the page still sends nothing, and `read it from the node` brings both.
2. Once for each transaction. A member's age is counted from the page's newest block, so it goes on by itself. After a failed read `read it again` asks for what is missing.
3. With more than 32 inputs the words say `of the first 32 inputs`.

**C. Since when it waits.** The recorder's `first`, joined in `seen.ts` to what the page knows, as the site's kind of clock.
1. Read once when the page opens, and again when two pool lists came more than 90 s apart, as after sleep. While the strata read the same address each minute, that read serves for both. Never two within a minute.
2. The earliest time counts, for the strip, the table, the lane and the inspector alike. A `t` equal to `since` says `or longer`.
3. The inspector uses it also for a transaction that has just left the pool.
4. `first: null`, or a form that is not known: everything as today, and the strata go on.

**D. The block's sheet.**
1. **Weights,** read once for each block, right after the block itself, if it is less than 720 back. They count only if the hash is the same, there are as many rows as ids, and they add up with the miner's own to the block's weight.
2. **The mosaic** then shows every transaction, highest fee first, by the pool's four fee floors, and the hatched rest is `the miner's own transaction`. Without the weights it stays as in MM-4.
3. Each transaction in the list has its rate, and one that is opened from there has its weight, rate, tier, fee, inputs and outputs from its row.
4. **Payouts.** When the block's own transaction has more than two outputs, the bubbles and their sum, as in the payouts cell and from the same code. The `payouts` row counts them from the block itself, chip `node`, so that the cell and the sheet agree. Its transaction is read once, whoever asked: cell, sheet or proof.
5. A miner's own transaction, opened by itself, says in `amount` what it paid in all, and to how many outputs.

**E. Receipt art.** An unlocked transaction gets the mockup's 48 px square, drawn from its id, with its line.

**F. The strata** show the transaction that was tracked last, as in the mockup: a thin line on the ground of the picture, from first seen to mined or to now. The picture keeps its height.

**G. Gates.** What a picture shows is a pure function, tested in `verify-mm-model.mjs`. The browser checks go into one new file, `app/verify-mm-pics.mjs`, with the shared page module, in `verify:e2e` and in a shard. The page's own three ceilings are set again at the measured size plus 15 %. No other ceiling moves.

**OUT:** the fee weather behind the strip, the tiers and the next block (it would run all the time, and the page is still at rest) · a lighter colour for `fast` (Aqua decides it from a picture) · `try with a test tx` · the wider way to hold the page (NOTES 10 of -37), a phone layout, deep links and the swap (MM-6) · everything under `api/` · Classic and its gates · `docs/v7-mockups/`.

**CITES:** I-01, I-05, I-08, I-10, R-01, R-03, R-04, R-07, R-08, R-11.

**PINS:** the settle stroke is still the only CSS animation · no animation frame at rest, off the screen, in a hidden tab or under reduced motion · opening a transaction that is on the page and was not read sends nothing · the reads and their pace, plus B, C and D, and no other · nothing is sent twice within 15 s · every height and confirmation from the block list · what is read stays where it is (`useSteady`) · `/live/mempool` without the key stays Classic.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** -37 spent over two hours on two small fixes, most of it on proving their checks.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.
- CI has Chromium 148. Run the five `mm` browser gates in that version before the first push, from Chrome for Testing `148.0.7778.96` with `CHROME_PATH`. Another version need not be run.
- A gate waits for a state of the page and not for a time. If it needs a clock, use the pinned one.

**For this change.**

- The page stays one script and one stylesheet. No dynamic import, no new module that other pages would load, no import from `src/mempool/`.
- No text on a canvas. Labels and axes are DOM text, 12 px or larger and at least 4.5:1. A picture that opens nothing is no Tab stop, and its label says its main figures.
- No task over 50 ms from opening a block with 740 payouts or a transaction with 146 inputs.
- An answer that comes while a sheet is open never moves what is read in it: each picture has its height from the start.
- `verify-addresses` reads every address out of `app/src` and knows what stands in one by its name: `height` or `ref` for a block, `id` or `txid` for a transaction. L2 tried it: `/api/xmr/block/${height}/weights` and `/api/xmr/decoys/${id}` pass, and nothing under `api/` has to change.
- Every CSS rule stays under `.mm`. No new dependency. No figure comes from the mockup's replay.
- An existing assertion that says the opposite of section 3 may change, and only that far: the requests after opening a block or a listed transaction, the words of the mosaic's rest and of the payouts row, `not read here` in a miner's `amount`, the order of the sheet, and first-seen times. List each with its old and new text.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] The six pictures stand after the confirmations, two across, at 1,760, 1,440, 768 and 390 px. No sideways scroll in the sheet, nothing cut, and no text under 12 px.
- [x] `status` is right at 0, 3 and 10 of 10, for a longer lock, and without a known number. Fails when: an em-dash has a filled part.
- [x] The orbits' distances and the bins equal a reckoning of the test's own. All members have one size, one colour and one strength. Fails when: one can be told from the others by anything but its age.
- [x] The barcode has every listed transaction by fee, widths as weights, and the dashed line where block +1 ends. A mined one shows its block or its words.
- [x] Ages are asked for once, after the transaction's own record is there, and never for a pending one that was only opened. A 503 says so in words, and `read it again` works.
- [x] A pool list from a fresh server and a record with `first`: every pending transaction in it has its time in strip, table, lane and inspector, the earlier of the two. Fails when: a dash stays, or a later time wins.
- [x] `poolrecord` is read once at the start, again after a sleep, and with the strata in view once a minute in all.
- [x] A block that was mined before the page was opened shows every transaction in its mosaic, areas as weights, and the rest is the miner's own to the byte. Fails when: weights of another hash or with a row missing are used.
- [x] A block more than 720 back asks for no weights and stands as in MM-4.
- [x] Payouts: the sheet and the cell show the same bubbles, number and sum for the same block, and its transaction is asked for once. Fails when: missing amounts give bubbles.
- [x] The strata's line runs from first seen to mined, or to now, and the picture keeps its height.
- [x] No animation frame is asked for with the inspector closed, the pictures out of view, the tab hidden, or under reduced motion, where each picture stands complete. In view at most 30 drawings a second.
- [x] No task over 50 ms with 740 payouts, and with 146 inputs.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, only the page's own three ceilings moved, and no shard is planned longer than 460 s.
- [x] The `verify` skill was run on `/live/mempool?mm=1` at 1,760, 1,440 and 390 px and on `/live/mempool`, by mouse and by keyboard, with the steps in section 7.
- [x] `design-reviewer` compared the two sheets with the mockup and section 3. `director-quality` re-judged the figures, the reads and the gates. Both in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-6, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-mm-model.mjs
node verify-shards.mjs
node ../api/_tests/verify-addresses.mjs
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-mm.mjs
node verify-mm-list.mjs
node verify-mm-insp.mjs
node verify-mm-cells.mjs
node verify-mm-pics.mjs
node verify-motion.mjs
node verify-govern.mjs
node verify-csp-dom.mjs
node verify-hydrate.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed. L2 may want to look first at DECISIONS 2 (words that differ from the handoff's own) and at NOTES 1 (the ring ages of old transactions, which the API gets wrong).
MODEL: the lead on the session's configured model, `design-reviewer` and `director-quality` on the models pinned for their seats. Both reviewers' own MODEL lines agreed with their pins. No fallback, no other seat. The lead wrote the code and the gates.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 18 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. `scripts/check.sh` was run by hand on the final tree, exit 0.
REVIEW: both in a fresh context, neither wrote any of it.
- **`design-reviewer`** compared the two sheets with the mockup and with section 3. Round 1: REQUEST CHANGES, 4 Should-fix and 4 Nits. Round 2: REQUEST CHANGES, 1 Blocker and 4 Nits. Its levels are Blocker, Should-fix and Nit.
- **`director-quality`** judged the figures, the reads and the gates, and is the run's one re-judgment home for gate tooling. It reckoned ages, first times, weights, tiers and payouts from production's answers with scripts of its own and found them right, and it planted faults of its own: 42 in round 1, more in round 2. Round 1: FAIL, 2 Medium and 8 Low. Round 2: FAIL, 1 Medium and 6 Low.
- All 18 findings of round 1 are fixed. Both reviewers looked at each of them again and agree.
- **The Blocker and the Medium of round 2 are one fault**, and the fix of a finding of round 1 had brought it in. One out of a block's list is no longer read when it is opened, so nobody knows whether it has a lock of its own, and the sheet called it unlocked and spendable all the same. It is fixed in the sheet and in the lane (DECISIONS 11), and both reviewers' own probes show it gone.
- Of the other ten, seven are fixed: five Low and two Nits. One Low and two Nits are NOTES 8, 9 and 11. Not reproduced: none. No finding of Medium or higher is left.
- **Two rounds are what section 4 allows, so nobody but the lead has read what was changed after the second one.** DISCLOSED says what that is.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Gate round 1 of 2 · FAIL · Medium 2, Low 8 · `Inspector.tsx`: named-though-its-row-is-there; `InspBlock.tsx`: reading-while-nothing-is-read.
- Design round 1 of 2 · REQUEST CHANGES · Should-fix 4, Nit 4 · `InspTx.tsx`: rows-jump-at-the-press, a-failed-read-says-not-read; `Pics.tsx`: fee-position-of-what; `pics.ts`: the-young-go-fastest.
- Gate round 2 of 2 · FAIL · Medium 1, Low 6 · `InspTx.tsx`: unread-lock-called-unlocked, brought in by the fix of the first finding of round 1.
- Design round 2 of 2 · REQUEST CHANGES · Blocker 1, Nit 4 · `InspTx.tsx`: unread-lock-called-unlocked, the same.
- After it, no third round: that fault, five Low and two Nits fixed by the lead, and shown gone by the probes that had found them; three findings to NOTES.
DECISIONS:
1. **The pictures are canvas with their words beside them as DOM text.** One component holds the one subscription to the shared clock and draws those that are in view, at most 30 times a second. What each one shows is a pure function in `pics.ts`; `Pics.tsx` only paints it. `fee position` has nothing that moves: it is drawn anew when a pool list comes, and asks for no frame.
2. **Words that differ from the handoff's.** Each time the handoff's own words would have been wrong or too long somewhere.
   - `or longer` stands in full in the inspector. In the table's narrow cell it is `5 m+`, in the strip `first seen here 2 m+ ago`. In both the full words are there for a screen reader and in a title. In full they made the strip a line taller at six widths from 320 to 1,760 px, at the moment the recorder's answer came.
   - Where the recorder's times are known but one or two listed transactions came after its last minute, the strip gives the oldest known time with that `+`. Without the recorder it is as today: an age only when every listed one has a time.
   - A block whose weights could not be read keeps MM-4's bar, and the sentence over it is `Without their weights there is no mosaic`. MM-4's `A node does not say what a mined one weighs` would now be untrue. For a block more than 720 back it stays.
   - The line under the last picture is `fee position · pool` or `fee position · block`, because one barcode shows either, and a reader without the picture hears `14 of 28 pending` or `14 of 60 in its block`.
   - `reproduce this figure` in both sheets said that payouts, and amounts of a miner's own transaction, come from this site's records or from nowhere. That is no longer so, and the two sentences say where each figure comes from now.
3. **Ring ages are not asked for a transaction from before RingCT**, and words say why. The API would give the ages of other outputs (NOTES 1). Its amounts are public, so it has no fog over them either.
4. **A 404 for a block's weights is silent, any other failure is not.** 404 is the API's answer for a block that is too old or was replaced, and then the sheet stands as in MM-4. After a 503 or a line that was cut, words say so and `read it again` asks for the weights alone.
5. **Weights are not asked for where they could not count**: for a block whose list of ids the node did not give whole. They are asked for an empty block and for one above the block list.
6. **The strata's line belongs to the page and not to the cell**, because the inspector and the lane can track one while the strata are far from the screen. It is named in the cell's own line of words and in the picture's label, and it carries the number that the lane gives it.
7. **Every height is reserved from the start**: of the six pictures, of the ages in words, of the mosaic, of the bubbles, and of `read it from the node` with its answers. That line is as high as the longest of its answers, 66 px. So there is some empty room under it, and in exchange neither the press nor any answer moves the rows below.
8. **At 320 px of window the ids in a block's list lose their last six characters**, because each has its rate beside it now.
9. **After a read of the pool's record that failed, the page asks again a minute later**, as in -37 (its DECISIONS 9).
10. **`verify-shards` plan.** The new gate stands in shard 2 beside `verify-mm-insp`; `verify-memdetail` went from 2 to 1, `verify-legality` from 2 to 5 and `verify-failure` from 3 to 4. By the times of run 51492613271, and with 30 s for the new gate as measured here, the longest shard is planned at 454 s.
11. **One out of a block's list is not named to the server any more when it is opened**, where the page holds what its block weighs. Its rate, tier, fee, weight, inputs and outputs are in its row then, and the pin says that opening one that is on the page sends nothing. -36 (F.4) had ordered that read because the page held nothing of it, and its DECISIONS 7 already left it out where the page did. While the weights are on their way the read waits for them. Where they are not to be had, for a block over 720 back or after a read that failed, it is made at once as before.
   **So nobody has read then whether it has a lock of its own**, which only its own record says. Under ten confirmations the sheet counts to ten as before, and `needs` says `9 or more`. From ten on it is headed `Mined` and not `Unlocked`, its line says `10 of 10 · its lock was not read here` and `10 at the least`, the four figures are em-dashes, its picture has ten parts lit and is not complete, and it has no receipt. The same goes for one that was seen pending here and mined since. `read it from the node` settles it, and moves nothing if there is no such lock. **When one out of a block's list is tracked, the lane reads its record once for that**, and again at the next block after a read that failed: it counts to the lock too, and until now it had the answer from the read at opening.
12. **Existing assertions that changed**, each only as far as section 4 allows:

   `verify-mm-insp`:

   | Where | Old text | New text | The fault that turned it red |
   |---|---|---|---|
   | §1, at four widths | `all of that together asked for the two blocks and the listed transaction, once each, and for nothing that is on the page` | `… asked for the two blocks and then what they weigh, and for the listed transaction and then the ages in its rings, once each, …`; each read before the one that follows from it, because the order of the rest depends on how fast the gate moves on | the ages asked for before the record |
   | §5 | `the block's own transaction is asked for once, when check this proof yourself is opened, …`, after the block | the same words, after the block and its weights | the weights not asked for |
   | §6 | `opened a second time, more than 15 s later, it is not read again` | `… it is not read again, and neither is what it weighs or its own transaction with the 717 payouts` | the same |
   | §6 | `and what was read of the first block is still there after a second one was read`, two requests | the same words, five | the same |
   | §6 | `while 25 more blocks are read, …`, 27 requests | the same words, 28 | the same |
   | §7 | `a block that was read when it came, …, is not read again when it is opened. All four …` | `… is not read again when it is opened: it is only asked what its transactions weigh, and here nobody knows. All four …` | the same |
   | §7 | `… one button offers the rest` | `… one button offers the rest, and brings the ages in its rings too` | the weights; the ages |
   | §7 | `a rate, by weight, stands beside each that was seen pending`: the first `span` of a row | the same words: the row's own `span` | the rate of another row |
   | §9 | `pressed, it is asked for once: rings, …` | `pressed, it is asked for once, and then once for the ages in its rings: rings, …` | the ages not asked for |
   | §9 | `one out of a mined block's list is read at once, and once: its rate …` | `… is read at once, and once, and then the ages in its rings: its rate …` | the weights; the ages |
   | §9 | `a miner's own transaction has no fee, no ring and no funnel`; its amount `public in a miner's own transaction, but not read here` | `… no funnel, and where the node did not say what it paid, an em-dash stands for that`; its amount `— in all · to 1 output` | an amount of 0 |
   | §9 | `what find has just asked is not asked again by opening its answer` | `… by opening its answer. The ages in its rings are, once, but for a miner's own, which has none` | the ages not asked for |
   | §9 | `…: it says what it was told, and nothing is sent again` | `…: it says what it was told, and only the ages in its rings are asked for, which nobody had asked before` | the weights; the ages |
   | §10 | `… are named by the one request for each, which the browser does not keep, and by nothing else, open or closed` | `… are named by two requests for each, its record and then the ages in its rings, which the browser does not keep, and by nothing else, open or closed` | the weights; the ages |
   | §11 | `…; closed or scrolled out of view, that clock stands and nothing is drawn` | `…; closed, or scrolled to where neither it nor a picture is in view, that clock stands and nothing is drawn` | the clock always on |
   | §13 | `a block above the block list may be asked for, …`, one request | the same words, with its weights | the weights not asked for |
   | §17 | `… a block by its height or its hash and a transaction by its id, and nothing else` | `… a block by its height or its hash, what it weighs, a transaction by its id and the ages in its rings, and nothing else` | the weights; the ages; a request that does not belong |
   | §17 | no console error but for a lookup that failed | the same, and but for a block's weights with 404 | an error in the console |

   `verify-mm-cells` and `verify-mm`:

   | Where | Old text | New text | The fault that turned it red |
   |---|---|---|---|
   | cells §13 | `at the top of the page nothing new is asked for. The minutes are read when their cell comes near and then every 60 s, the hours every 3,600 s, and neither while its cell is away; the payouts' two reads are made once` | `at the top of the page only the minutes are new, read once for the first-seen times. The strata take that read too, and then one every 60 s while they are near; the hours are read every 3,600 s, and not while their cell is away; the payouts' two reads are made once` | both series read wherever the reader is |
   | cells §13 | which reads are the cells' own: both series | the same words, the hours alone | the minutes asked for without their pace |
   | cells §15 | `… the two series, and a block or a transaction that was asked for` | `… the two series, a block or a transaction that was asked for, and what the block weighs` | a request that does not belong |
   | cells §15 | as §17 of `verify-mm-insp` | the same | an error in the console |
   | mm §9 | `against Classic the page adds exactly the queue and the three feeds` | `against Classic the page adds exactly the queue and four feeds, and of these it reads the pool's record once` | the pool's record not read |
   | mm, on an arrival | `… the names once, as their minute is over, and …` | `… the names once, as their minute is over, the pool's record once, as the clock went on by over 90 s, and …` | the same |

   The sheet's order is checked in the new gate; no older assertion had fixed it.

LOG-LINE:
- XMRIRISH-20261223-40 · done · v7 — MM-5b: in the inspector of the V7 mempool page at `/live/mempool?mm=1` a transaction has six small pictures of what the chain says of it, among them its rings with the age of every member, none set off from the others, and a block shows all of its transactions by weight and every payout it made, also when it was mined before the page was opened; a visitor who has just come sees since when each pending transaction waits, and the strata show the way of the one tracked last; opening a transaction that is on the page still asks for nothing; no new dependency · PR #271
LEDGER-LINE: none proposed
INFERRED: 0 of 14 corrected by L2 so far; the brief leaves these open.
- An answer that cannot be used counts as a read that failed: the same words, and it can be asked for again. So does one whose ages do not fit the transaction.
- Without a block list there is nothing to count an age from. The pictures say `no block list to count from`, and are there once it comes.
- What is not read and what could not be read are told apart in the rings, the ages and the outputs alike, and while the record is on its way all three say `asking the node`.
- A ring member that is as young as its transaction's own block, or younger, makes the answer unusable. No such member can exist.
- `Half of them under` is the middle of all ages; of an even number the mean of the two in the middle.
- An age in words is reckoned at two minutes a block, as the page does for the wait.
- The orbits have one scale for all transactions, over seven decades of blocks, so that two pictures can be compared.
- Of a pool list that is cut the place by fee counts the whole pool, as the page's own model does, and the dashed line stands only where the list holds all of block +1.
- A longer lock fills its ten parts by `confirmations ÷ needed`; one until a date fills none.
- The barcode of a mined transaction goes by its block's rows, highest fee first, without the miner's own.
- The number in `payouts` counts outputs of the block's own transaction; where neither it nor the weights are known it is the recorder's, with its chip.
- The strata's line ends at the miner's clock of the block, as the block lines do.
- `Tracked last` is the last one on the lane that is still there. When it is taken off, the one before it has the line.
- Rates in a block's list are by weight and so not compared with the recorder's, which are by byte.
SCOPE SWEEP: `app/src/moneromempool/` (`Bubbles.tsx`, `Pics.tsx` and `pics.ts` new; `Funnel.tsx`, `InspBlock.tsx`, `InspTx.tsx`, `Inspector.tsx`, `Lane.tsx`, `Payouts.tsx`, `Sheet.tsx`, `Strata.tsx`, `Table.tsx`, `insp.ts`, `mm.tsx`, `model.ts`, `past.ts`, `reads.ts`, `seen.ts`, `track.ts`, `moneromempool.css`), `app/verify-mm-pics.mjs` new, `app/verify-mm.mjs`, `app/verify-mm-insp.mjs`, `app/verify-mm-cells.mjs`, `app/verify-mm-model.mjs`, `app/verify-mm-page.mjs`, `app/verify-bundle.mjs`, `app/scripts/ci-shards.mjs`, `app/package.json` (the new gate's script and its place in `verify:e2e`) and this file. No dependency, nothing under `api/`, nothing of Classic, nothing in `docs/v7-mockups/`. `LOG.md`, `PLANNING-LEDGER.md` and `SCENARIOS.md` are untouched.
DISCLOSED:
- **The branch was moved before the work began.** The session's branch stood at `6e8f364`, the head of `main` then, without a commit of its own. It was moved forward to `6c6d107`.
- **MM-4 said of a transaction from before RingCT that its amounts are hidden.** That was untrue, and is corrected in the sheet's rows as well as in the picture.
- **Three faults of the page were found by driving it with real answers, and fixed**: the two sentences of `reproduce this figure`, the mosaic's sentence over weights that could not be read, and the strip that grew by a line when the recorder's times came.
- **One was found by rereading, and fixed**: with the sheet open, switching the system to reduced motion left five pictures half way instead of complete.
- **Planting faults showed weak checks, and they were sharpened.** Four of the model and several of the new browser gate were weaker than their words, or waited for ever. One that came with the first review compared the test's own colours and not what is drawn: its fault stayed green, and it was rewritten. The tables below are from the last versions.
- **The first check of the new gate has an artificial fault**: the page is held up for 60 ms on purpose, because no fault that belongs to the page is that slow on this machine.
- **`verify-mm-insp` was red once in Chromium 148 and green in the container's own version.** Its check of the rates in a block's list took the first `span` of a row, which is the end of the id now. It reads the row's own `span`.
- **Thirteen answers were read from production** on 24 Dec, 04:33 to 04:35 UTC, by GET and through the Vercel connector, because this container cannot reach the site: the pool's list, the recorder's minutes, the block list, two blocks with their weights, three transactions, two with ring ages. They were replayed into the local build and reckoned again by a script of its own. Nothing of them is in the repo.
- **Helpers moved into the shared test module**: those that find, open and read a sheet came from `verify-mm-insp`, those that run a section from `verify-mm-cells`. The shared world answers a block's weights with 404 unless a gate says otherwise, and the browser writes a line for each such answer; the older gates let that line through and no other.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **What was changed after the second round of review, and read by nobody else**: in the sheet the words, figures, picture and receipt of a transaction whose lock was not read (`InspTx.tsx`, `unlockOf` in `insp.ts`); in the lane when it asks about one that is in a block (`askDue` in `track.ts`); two moments in which an id was named without need (`Inspector.tsx`); three rules of the style sheet; and the checks that go with them. Each new check was seen to fail on a broken copy, and all the `mm` gates ran again.
- **Checks that waited for a time and now wait for the page**: three scenes of the new gate, and one of `verify-mm-insp`, which compared the list of requests a moment before the last one had left. `director-quality` saw the older one red once in six runs without a fault, and one of the new ones with the processor slowed down. What they assert is the same.
- **The new gate failed once under load, and nobody knows why**: with the processor slowed down and the machine busy, one scene did not finish within its 8 s. That was before the waits above. On the final files it ran four times at once, each run four times slower than alone, and all four were green.
PR: #271, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/271
NOTES: for L2 and MM-6
1. **`/api/xmr/decoys/<id>` is wrong for old transactions.** It asks the node for each ring member with `amount: 0`. Ring members of a transaction from before RingCT, and of a later one that spends an old output with a visible amount, are counted within that amount. So the node names other outputs, and their heights are wrong. The page does not ask for the first kind, and does not use an answer in which a member is not older than the transaction itself. A wrong answer whose heights happen to be older cannot be told from a right one here, because `/api/xmr/tx/<id>` gives no input amounts. The remedy is in `api/`: use the input's own amount, or leave such an input out.
2. **A transaction that came after the recorder's last minute has no time** until the record is read again: on 24 Dec these were 2 of 28. The page reads the record once when it opens (C.1). One more read about a minute later would give each its time.
3. **Text on `ci.yml`:** its comment with the number of gates is out of date since V7-02, and `verify-shards` still has a floor of 49 while there are 54. Neither is in this handoff's list.
4. **For the phone layout of MM-6:** two pictures stand side by side from a window of 374 px on, 370 px high in all. In a narrower one, a 360 px phone for example, they stand one under the other and take 712 px, because the lines under them need their width at 12 px.
5. **The lane calls one that was seen pending here `unlocked` after ten confirmations although nobody has read its record.** It does so since -32, and `verify-mm-list` pins it. The inspector does not any more (DECISIONS 11), so the two can differ for the same one. MM-6 could let the lane say it as the inspector does, or read the record once when the tenth confirmation comes. That would name to the server one that was never named to it before. One that was tracked out of a block's list is read; while that answer is on its way, and after a read that failed, the lane says `unlocked` as well, as the base commit does.
6. **A pending one counts to ten as well**, though it may have a lock of its own. Its sheet says `lock: not read`. A known limit since -36.
7. **When a record turns out to hold such a lock**, the heading over the slots, the line under them and the sentence under the four figures need up to one or two lines more, and what stands below moves by 18 to 57 px. It did so in MM-4 too, where the record came by itself. Without such a lock nothing moves.
8. **One out of a block's list says `ring size: not read`** beside a picture with 16 members for each input. For the newest 720 blocks the row could say `16 · the network's rule`, as the pending sheet does. An older check pins the words.
9. **While a block's weights are on their way**, one that is opened from its list says `not read` and offers `read it from the node`, though its row is there in under a second. It could say that it waits for them.
10. **At 360 and 320 px a block whose read failed** has `read it again` on two lines, and the rows below move by 24 px. The base commit does the same.
11. **When the page's block list is more than ten blocks behind the node**, right ring ages count as `could not be read`, because a member seems younger than the newest block. `read it again` brings them once the list is in step. And ages that came while there was no block list at all are kept without that look: if they do not fit, there is no button (read in the code, not tried).
KNOWN LIMITS (also in the pull request):
- **Not yet seen on a live feed.** The gates use made-up answers with the exact form of the real ones, and production's own answers of 24 Dec were replayed into the local build. The browser of this container cannot reach a preview.
- **Ring ages of old outputs** can be wrong without a sign of it (NOTES 1).
- **First-seen times**: a transaction that came after the recorder's last minute has a dash until the record is read again (NOTES 2).
- **The lane says `unlocked` after ten confirmations** of one that was seen pending here, though nobody has read whether it has a lock of its own. It did so before; the inspector does not any more (NOTES 5).
- **50 ms** holds at this machine's full speed. With the CPU four times slower, the first sheet that is opened on a page takes 55 to 120 ms in one task; at the base commit it is 71 to 86 ms there. Later ones are mostly under 50 ms, and at times 51 to 78 ms. The gate's check goes by the quietest of three fresh loads, so that it does not go red on a busy runner.
- **The pictures cost something while they are in view**: about 49 ms of drawing in each second with all six in view, drawn by software. Out of view, in a hidden tab, closed or under reduced motion they cost nothing.
- **The rows below `amount` grow when the node's record comes**, as in MM-4. Everything down to there stays where it is.
- **What was changed after the second review was read by nobody but the lead**: what the sheet and the lane say of a transaction whose lock was not read, and when they ask for it (DISCLOSED). Each of its checks was seen to fail, and all gates ran again.
- **Only Chromium**: 148, which CI has, and the container's own. No Firefox, no Safari, no real phone, no screen reader.
- **Classic flashes first** on a slow connection. Accepted by Aqua until MM-6.

BASE COMMIT: `6c6d107` (`6c6d1075677cdb096b3cc3ab7b6d66580c1915f5`, the #270 merge), the head of `v7` before the work and after it.

EVERY REQUEST THE PAGE CAN MAKE, by path and cause. **Bold** is new with this handoff.

| Path | Cause |
|---|---|
| `/api/xmr/mempool/queue` · `/api/xmr/mempool` · `/api/xmr/fees` | every 3 s |
| `/api/xmr/tip` | every 15 s |
| `/api/xmr/network` · `/api/xmr/blocks?limit=100` | with a tip read, when the tip has moved, could not be read, or 5 minutes have passed |
| `/api/feeds?src=blockrecord` · `/api/feeds?src=blockfees` | every 60 s |
| `/api/feeds?src=blockattr` | once a minute at most, on a timer of its own: while the newest block of the block list has no name yet, else when the last answer is 5 minutes old |
| `/api/feeds?src=poolrecord&res=1m` | once a minute, also after a read that failed, while the fee strata are within 300 px of the screen · **once when the page opens, and again when two lists of the pool came more than 90 s apart, wherever the reader is; a minute after such a read that failed. It is one reader for both, so there are never two within a minute** |
| `/api/feeds?src=chainrecord` | once an hour while the hashrate is within 300 px of the screen, and a minute after a read that failed |
| `/api/coingecko?path=simple/price&…` | every 5 minutes |
| `/api/xmr/block/<height>` | as in MM-5: a block that arrives, that is looked up or opened, or whose payouts the cell wants |
| **`/api/xmr/block/<height>/weights`** | **once for each block that is open in the inspector, right after the block itself, if it is less than 720 back and its list of ids is whole · once for each press of `read it again` after a read that failed** |
| `/api/xmr/block/<64 hex>` | once when `find` is pressed on a hash that is no transaction's |
| `/api/xmr/tx/<64 hex>` | as in MM-5: what is looked up or tracked and not known here, what `read it from the node` is pressed for, and the own transaction of the block whose payouts the cell shows · **one out of a block's list when it is opened, but only where the page holds neither its row in the pool nor what its block weighs** (until now, whenever it had not been seen pending) · **the same one when it is tracked, once, and once a block after a read that failed** (until now the read at opening served for this) · **the own transaction of a block that is open in the inspector and pays more than two outputs, if neither the cell nor the proof has read it** |
| **`/api/xmr/decoys/<64 hex>`** | **once for each transaction that is open and whose own record the page has read; never for a miner's own or for one from before RingCT · once for each press of `read it again` after a read that failed** |

The same path is not sent twice within 15 s; for a block by its height that holds as long as the block list names the same block there. What was read is kept for the last 24 blocks, for what each weighs, and for the ages of the last 24 transactions. With the tab hidden nothing is asked. Opening a transaction that is on the page and was not read sends nothing. The last three rows, and a block that is opened, name what the reader has asked for, and are sent with `no-store`.

EVERY DIFFERENCE FROM THE MOCKUP:

| In the mockup | On the page | Why |
|---|---|---|
| **The six pictures** | | |
| Heading `pictures` with other words | `pictures · what the chain says of it` | says whose word it is |
| `status`: a ring without gaps, dust that crosses it | ten parts with a gap between them, brighter where they are not lit, and the dust stays inside | the parts can be counted, each with 3:1 or more |
| `rings`: tilted ellipses, a glow that adds up, trails | circles, no glow, no trails | on an ellipse a member's distance changes, and here distance is age; where glows overlap one member would look stronger |
| The nearer the faster | all go at one speed on the screen, 14 px a second | speed would set the youngest off |
| Its own scale for each transaction | one scale for all, over seven decades of blocks | two pictures can be compared |
| `ring ages`: young ones tinted | one colour, one size, one strength | section 3, A.3 |
| Grains rain without pause | some eight are on their way at a time, and the piles stand | a pile can be read; more grains to a member where there are few |
| `1 d` and `1 y` over their lines | left of them | no word on a line |
| `outputs`: always eight characters of a key | 8, 6 or 4 of them and `…`, by how many keys stand side by side | room at 12 px, and a key that is cut says so |
| `fee position` for either barcode | `· pool` or `· block` behind it | one cannot tell from the bars |
| `fee position`: `block +1` over its line | beside it, on the side where there is room | no word on a line |
| Once mined, `#N` | the same of its block, or `mined in N` where the page holds no weights | A.6 |
| For any transaction fog | for one from before RingCT, words | its amounts are public |
| No line for ages in words | one, with the count, the youngest, the oldest and the middle | A |
| Ten confirmations make any transaction unlocked, with its receipt | only one whose own record was read; else `its lock was not read here` | it may have a lock of its own (DECISIONS 11) |
| **The block** | | |
| Payouts under the heading of the cell | `coinbase payouts · paid in the block itself` | whose payouts, and that they are proven by the block |
| Amounts and sizes of the replay | the block's own | section 4 |
| **The strata's line** | | |
| In the row of the clock times | on the ground of the picture, right under it | the times stand there |
| Drawn from the left edge when it was seen before | clipped there, without a mark at that end | a mark would say that it was first seen then |
| `tracked · seen → mined` | with the lane's number, and `left` or `last list` where it has no block | the page can track several, and one can leave |
| **At 320 px** | | |
| Not drawn for it | one picture under the other (below 374 px of window), shorter ids | room |

EACH NEW ASSERTION AND THE FAULT THAT TURNED IT RED. Every fault went into a copy, never into the tree: 82 in the model, 97 in the new browser gate, and those of DECISIONS 12 against the three older ones. Every new and every changed assertion was seen red by at least one fault, for its own reason, in one browser. `Seen red` counts them.

Offline, `verify-mm-model`:

| Section | Seen red | The faults |
|---|---|---|
| §42 the ring members | 11 of 11 | `age_blocks` for the height; a mark of more inputs that is not a boolean; an answer about another transaction; an age a block too many; ages from the transaction's own block; a member as young as that block; one from above the block list; all 146 asked of an answer that has 32; bins rounded and not cut; a scale one bin short; minutes up to 60 blocks; the upper of the two in the middle |
| §43 rings and ages | 6 of 6 | the near members larger; a pace by the place in the ring; the outer ones faster on the screen; the young grains in another colour; five grains to a member; as many in the air as there are grains |
| §44 status, observer, outputs | 11 of 11 | the last part never lit; parts rounded up; a number nobody knows fills all; dust outside the ring; dust that jumps onto its lattice; white at 9 of 10; one picture for all; fog beside the fee; five keys; sparks at rest; one ring size named for all |
| §45 the barcode | 9 of 9 | by fee alone, whatever block it goes in; bars of one width; an end where the list does not hold all of the block; a picture for one that is not in it; the place among the listed only; gaps between the bars; dots that jump with a new list; one name for the pool and for a block; a bar for one whose weight nobody knows |
| §46 what a block weighs | 9 of 9 | two fields exchanged; another hash; two rows made into one, as heavy as both; a fee that was not given refuses all; the tier only above its floor; in the block's order; one without a fee first; the first row left out; the pool's row before the block's; another square than the mockup's |
| §47 since when | 16 of 16 | 15 characters of the id; fields in another order; an empty record counts as none; no `or longer`; the later time wins; `or longer` lost with the next list, or kept although an earlier time has come; the node's clock compared with this one's; the lane without the words; the recorder's time only for one that was listed here; the node's own time overruled; none for one that has just left; the strip's `+` only where the oldest one has it; an age without the recorder although one has none; the recorder heard beside the node's clock; of two that are as old, the one that is not `or longer` |
| §48 the strata's line | 8 of 8 | none while it is listed; `nobody knows` counts as `not mined`; a mark at the start of one that waited longer; a line before the window; a line backwards; words on one of 100 px; words on the median's; `or before` left out |
| §32 what one still needs, one line more | 1 of 1 | while nobody has read whether it has a lock of its own: done at ten; ten said to be enough; a pending one counted so too |
| §33 a mined block, one line more | 1 of 1 | a read that failed says that nobody knows the weights |
| §27 the lane, one line more | 1 of 1 | one out of a block's list is never asked for; not again after a read that failed; again whatever came |

In the browser, `verify-mm-pics`, all of it new:

| Section | Seen red | The faults |
|---|---|---|
| §1 740 payouts and 146 inputs — the page is not held up | 1 of 1 | the page held up for 60 ms (DISCLOSED) |
| §2 the clock | 6 of 6 | 60 drawings a second; a way that is no circle; out of view and still drawn; the clock runs whatever is in view; movement under reduced motion; half way when it is switched on while the sheet is open |
| §3 both sheets at five widths | 25 of 25 | three across; two across where there is no room; no height kept for the ages in words; none for the line of the button, or too little for the longest answer; none for the mosaic; more words for a lock that was not read; words of 11 px |
| §4 status and receipt | 5 of 5 | a part lit for an em-dash; parts that are not lit too faint to be counted; on its lattice too early; a receipt for each that is mined; a square of 44 px |
| §5 rings and ages | 8 of 8 | another scale; the young ones in another colour; other bins; young grains in another colour; names 5 px beside their lines; without the sentence; ages that stand still; four inputs |
| §6 observer and outputs | 7 of 7 | ages asked for on opening; more fog for one; its words leave one out; no view tag; keys that are cut without a word; an old one asked about too; only the first of the payouts; drawn in the pixels of the screen |
| §7 the place by fee | 5 of 5 | bars of one width; its name beside another place; does not say whose fees they are, or names a block that it does not have; counts what is listed; a mined one without its block, or called pending; and without words |
| §8 the read of the ages | 8 of 8 | both asked for at once; `not read` whatever is the case; its record asked for again too; whatever came is taken; ages that do not fit are kept, and so is the failure after them; a failed read is as good as none; ages without a block list count as failed; does not say that there are more; a second answer is taken as it comes |
| §9 since when | 8 of 8 | a later time wins; the times cut in a cell that is too narrow; a form that is not known; the strip leaves out that it may be longer; the strip says it in full and grows; the `+` is read out; an answer that is no use counts as the read |
| §10 a block from before | 14 of 14 | the lowest fee first; the old words for the rest; the rate of another row; opened without its row; named to the server although its row is there; does not wait for the weights; the sheet reads the payouts by itself; neither the hash nor the sum looked at; `read it again` sends nothing; one block too many; does not say that it reads; says that nobody knows the weights; does not say what the bar stands on; a lock that nobody has read taken for none; its record asked for again although the reader has it, or although something else is open; the lane never reads one that is in a block; waits for weights that nobody asks for; does not see that they are about to be asked for |
| §11 the payouts | 7 of 7 | one payout too few; read by each that wants it; bubbles of one size where nobody knows; `reading the amounts` while nothing is read; two outputs too |
| §12 the strata's line | 5 of 5 | from another time; the first instead of the last; on to now with an old list; mined and it goes on; it stays when it was given up |
| §13 hygiene | 3 of 3 | a picture from another host, another feed, an error in the console |

THE `verify` SKILL. All steps on the local build, the final one, with production's own answers of 24 Dec, 04:34 UTC, replayed into it. No step had an error, a line in the console or a request to another host.

- 1,760, 1,440 and 768 px, by mouse, and 390 px, by touch. A pending transaction with 4 inputs was opened: the pictures say `not read` where its rings and keys would stand, and nothing was sent. `read it from the node` sent its record and then its ages: `64 ages, from 26 min to 5.7 y, half of them under 28 h`, and `14 of 28 pending`. Tracked, it had its line in the strata, and the cell said `tracked 1: the line`.
- The same four: block 3,834,401 by its height in `find`. It sent the block, its weights and its own transaction. 41 transactions in the mosaic, the rest `1.7 KB: the miner's own transaction`, 40 payouts as bubbles, 0.6156 XMR in all, chip `node`. Its transaction with 12 inputs, from the list, was there at once from its row, without a request: 9,101 wt, 320,000 pcn/wt, `5 of 41 in its block`, headed `Mined`, `its lock was not read here`, and without a receipt. `read it from the node` brought `Unlocked`, its receipt, `192 ages, from 11 h to 8.4 y, half of them under 38 h`, and `+7 more`. Pressing `track` there instead sent its record once and then its ages, and the sheet and the lane both said `unlocked`.
- All of these figures were reckoned again from the raw answers by a script of its own, and agree: the youngest member of the first one 13 blocks old, the oldest 1,488,675, the middle 836; of the second 325, 2,203,627 and 1,146; the 41 weights and the miner's own 1,653 bytes add up to 87,347; the fees are the reward less 0.6 XMR to the last digit, and so are the 40 payouts.
- 1,440 px, by keyboard only: `/` leads to `find`, Enter opens the block with the focus on its heading. The mosaic and the bubbles are one stop each, the arrows go through their parts, Enter opens the transaction under them. The six pictures are no stops. `read it from the node` works by Enter and keeps the focus. `Esc` gives it back to where the sheet was opened.
- The strip at first read `first seen here 2 m+ ago`, with `or longer` in its title and for a screen reader, and was no higher than before.
- The API fails, 1,440 px. Ages with 503: both pictures say `could not be read`, and the button says from when on they can be asked for again. Weights with 503: the tier bar of MM-4 with the sentence that without their weights there is no mosaic, and `read it again`. The pool's record with 503: the page as before this handoff.
- Both answers held back, 320 × 700 px: `asking the node` in the pictures, `which is being read` over the bar, ids shortened, nothing cut. The same with the window going from 1,760 over 1,440, 1,100, 768, 767 and 390 down to 320 px while the weights are awaited, and back once they are there: never a sideways scroll, and the same block stayed open.
- Reduced motion, 1,440 and 390 px: every picture stands complete, and nobody asks for an animation frame.
- Themes `classic`, `indigo` and `phosphor`, 1,440 px: the page has its own colours in all three. The faintest text of the two sheets has 5.86:1, the smallest 12 px.
- Arriving: the command palette leads to Classic, and nothing links to the new page. The typed address with `?mm=1` opens it. `?tx=` and `?block=` beside it open no sheet and send nothing. `?mm=2` is Classic.
- Classic at `/live/mempool`, 1,440 and 390 px, beside the base commit's build: the same picture, the same words but for a running clock, the same 40 stops by Tab, the same reads and files.

UNVERIFIED: live data on the preview, because this container's browser cannot reach it; a real phone and a screen reader, because there is none here.

THE PAGE'S SIZES (bytes, Node 22, zlib level 9):

| | Before (MM-5) | Now | New ceiling, 15 % over it |
|---|---|---|---|
| JS raw | 194,903 | 217,433 | 250,048 |
| JS gzip | 68,842 | 77,828 | 89,503 |
| CSS gzip | 9,706 | 10,110 | 11,627 |

No other ceiling moved. The site's own sums stand where they were at the base commit, 267,595 bytes of script at first load, 823,806 on demand and 20,087 of CSS gzip, and so does the number of script files, 67. The other 66 of them and the site's own stylesheet differ from the base only in the names of files that they load.

SECTION 6, one after the other, on the files of the last commit but one:

| Command | Exit | Checks | At the base |
|---|---|---|---|
| `npm run typecheck` | 0 | — |  |
| `npm run build` | 0 | — |  |
| `npm run verify:static` | 0 | 26 gates | 26 gates |
| `npm run verify:bundle` | 0 | 41 | 41 |
| `node verify-mm-model.mjs` | 0 | 549 | 476 |
| `node verify-shards.mjs` | 0 | 24 | 24 |
| `node ../api/_tests/verify-addresses.mjs` | 0 | 52 | 52 |
| `node verify-mm.mjs` | 0 | 197 | 197 |
| `node verify-mm-list.mjs` | 0 | 157 | 157 |
| `node verify-mm-insp.mjs` | 0 | 153 | 153 |
| `node verify-mm-cells.mjs` | 0 | 105 | 105 |
| `node verify-mm-pics.mjs` | 0 | 102 | new |
| `node verify-motion.mjs` | 0 | 25 | 25 |
| `node verify-govern.mjs` | 0 | 50 | 50 |
| `node verify-csp-dom.mjs` | 0 | 35 | 35 |
| `node verify-hydrate.mjs` | 0 | 29 | 29 |

The browser gates ran against `node scripts/serve-dist.mjs` with that build, in the container's own Chromium. The five `mm` gates ran before that in Chrome for Testing 148.0.7778.96, the version that CI has, on the same build: `verify-mm` 197, `verify-mm-list` 157, `verify-mm-insp` 153, `verify-mm-cells` 105, `verify-mm-pics` 102, all with exit 0. No check was skipped. Six of `verify:static`, in `verify-hero` and `verify-ia`, are marked as fixtured by their own files, which this handoff does not touch.

## 8 · FEEDBACK (L2 to L3, read first)

- **#269 (-37)** is merged and matches its report. L2's answers to its notes stand in section 8 of -39. Its notes 2, 3, 5, 6 and 9 are taken up here.
- **Its lesson on browsers.** CI was red on a real fault that Chromium 159 did not show: the page had left something to the browser that 148 does differently. So CI's version runs here before the first push.
- **FOLDS.** None.
- **NEXT** on `v7`: the fee weather, then MM-6, the swap with Classic.
