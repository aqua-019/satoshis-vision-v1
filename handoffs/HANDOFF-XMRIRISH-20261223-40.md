---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-40
branch: claude/wizardly-mayer-ng94bk
base: v7
status: in_progress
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

- [ ] The six pictures stand after the confirmations, two across, at 1,760, 1,440, 768 and 390 px. No sideways scroll in the sheet, nothing cut, and no text under 12 px.
- [ ] `status` is right at 0, 3 and 10 of 10, for a longer lock, and without a known number. Fails when: an em-dash has a filled part.
- [ ] The orbits' distances and the bins equal a reckoning of the test's own. All members have one size, one colour and one strength. Fails when: one can be told from the others by anything but its age.
- [ ] The barcode has every listed transaction by fee, widths as weights, and the dashed line where block +1 ends. A mined one shows its block or its words.
- [ ] Ages are asked for once, after the transaction's own record is there, and never for a pending one that was only opened. A 503 says so in words, and `read it again` works.
- [ ] A pool list from a fresh server and a record with `first`: every pending transaction in it has its time in strip, table, lane and inspector, the earlier of the two. Fails when: a dash stays, or a later time wins.
- [ ] `poolrecord` is read once at the start, again after a sleep, and with the strata in view once a minute in all.
- [ ] A block that was mined before the page was opened shows every transaction in its mosaic, areas as weights, and the rest is the miner's own to the byte. Fails when: weights of another hash or with a row missing are used.
- [ ] A block more than 720 back asks for no weights and stands as in MM-4.
- [ ] Payouts: the sheet and the cell show the same bubbles, number and sum for the same block, and its transaction is asked for once. Fails when: missing amounts give bubbles.
- [ ] The strata's line runs from first seen to mined, or to now, and the picture keeps its height.
- [ ] No animation frame is asked for with the inspector closed, the pictures out of view, the tab hidden, or under reduced motion, where each picture stands complete. In view at most 30 drawings a second.
- [ ] No task over 50 ms with 740 payouts, and with 146 inputs.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, only the page's own three ceilings moved, and no shard is planned longer than 460 s.
- [ ] The `verify` skill was run on `/live/mempool?mm=1` at 1,760, 1,440 and 390 px and on `/live/mempool`, by mouse and by keyboard, with the steps in section 7.
- [ ] `design-reviewer` compared the two sheets with the mockup and section 3. `director-quality` re-judged the figures, the reads and the gates. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-6, and `status:` is `done`.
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

Also give: the base commit · each new assertion with the probe that failed it · each changed one with its old and new text · the page's three sizes before and after · every request the page can make, by path and cause, with what is new in bold · every difference from the mockup, with the reason.

## 8 · FEEDBACK (L2 to L3, read first)

- **#269 (-37)** is merged and matches its report. L2's answers to its notes stand in section 8 of -39. Its notes 2, 3, 5, 6 and 9 are taken up here.
- **Its lesson on browsers.** CI was red on a real fault that Chromium 159 did not show: the page had left something to the browser that 148 does differently. So CI's version runs here before the first push.
- **FOLDS.** None.
- **NEXT** on `v7`: the fee weather, then MM-6, the swap with Classic.
