---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-37
branch: claude/great-ptolemy-ocih63
base: v7
status: in_progress
archived: false
mode: normal
outcome: "The V7 mempool page is whole: its fee history, the wait for the next block, miners' payouts, the rhythm of the blocks, the hashrate since 2014 and the state of the node stand in their places around the pool."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-5 · the remaining cells, and the page's final grid

Base: `origin/v7` at `df6d4f2` (`df6d4f2c522ee1ec4c52e312d8e942ddf4d7ebe7`, the #266 merge). `git fetch origin`; if `origin/v7` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261223-37.md`. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, at `/live/mempool?mm=1`. Nothing links to it. Classic and production are untouched. Another session works on `main` at the same time (XMRIRISH-20261223-34). It changes files under `api/`, and this one changes none.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Six cells take their places:** fee strata, next block, coinbase payouts, block cadence with emission, hashrate and difficulty, and the nodes.
- **The page gets the mockup's grid,** and the fee tiers and the pending table get their neighbours.
- **Every figure is recorded or measured.** No cell shows a replay, a made-up history or a drawn network.

The series: MM-1 to MM-4 are done. MM-5 is this one. MM-5b brings the small pictures inside the inspector and the fee weather, MM-6 the swap with Classic.

## 2 · CONTEXT

Measured by L2 on 23 Dec on production and on `v7` at `df6d4f2`. Re-measure a line number before relying on it.

**The design of record:** `docs/v7-mockups/moneromempool.html`. Do not edit it.

| Part | Mockup |
|---|---|
| Grid | 254 to 258, `.two` 124 and 287; markup 338 to 345 |
| Fee strata | `strata` 724 to 733 |
| Next block | markup 340; `rEta` 579, `heart` 395, `gauge` 735 to 747 |
| Payouts | markup 341; `payInit` 781 to 784, `payouts` 785 |
| Cadence, emission | markup 342; `rCad` 581 to 584, `emission` 750 to 756 |
| Hashrate | markup 343; `hair` 760 to 765 |
| Node | markup 345; `rNode` 593 |

**The data is there.** No page reads the first two yet.

| Feed | What it holds | On the wire |
|---|---|---|
| `/api/feeds?src=poolrecord` | one sample a minute for six hours: `t`, `height`, pending bytes `b0` to `b3` and transactions `n0` to `n3` by fee tier, slow to fastest. A minute that could not be read is missing | 7 KB |
| `/api/feeds?src=chainrecord` | `seed`: 256 headers, one every 15,000 blocks since 2014, each with its own time and difficulty. `daily`: one sample a day since 21 Dec. `hourly`: 48 samples, with `dt` the seconds, `nb` the blocks and `sd` the summed difficulty of that hour | 5 KB |
| `blockrecord`, `blockfees` | 720 and 240 blocks. The page reads both | |
| `/api/xmr/blocks?limit=100` | the page reads it. 99 intervals | |
| `/api/xmr/network` | the page reads it: `synchronized`, `database_size` (300.6 GB), `alt_blocks_count`, `top_block_hash`, `major_version`, the fee floors, the median and the limit. `version` is empty and there is no peer count, because public nodes hide both | |

- **Hashrate.** `difficulty ÷ target`, the target being 60 s below height 1,009,827 and 120 s from there on. Measured for one hour: `sd ÷ dt`. The last sample of 23 Dec gives 7.27 GH/s, where the difficulty says 7.06. The seed has one header a point, so the mockup's hairs cannot be drawn for the years, only for the last 48 hours.
- **Payouts.** `blockrecord` has their number for each block. Their amounts come with -34: `coinbase_outputs` in `/api/xmr/tx/<coinbase>`, piconero in the order of the outputs, or `null`. It reaches `v7` with the next sync, so until then the field is missing on this branch's preview. Block 3,833,905 has 740 payouts. 57 of the last 720 blocks have more than two.
- **New coins.** `reward − fees` of a block is 0.6 XMR less the penalty. That holds for all 240 blocks with a fee row: 3,834,278, over the median, gives 0.599703407333, and 3,834,277, under it, 0.6.

**The page now.** `mm.tsx` puts the tiers and the table under the first row at full width. The first row has two columns from 1,100 px of page width. All breakpoints of the tiers and the table go by the page's width (`@container mm`), and both will be narrower than the page. From 1,700 px the inspector's column takes 480 px.

**Room.** The page's script is 152,508 bytes raw, 53,337 gzip, its sheet 8,030 gzip. In CI `verify-mm` takes 190 s, `verify-mm-list` about 125 s, `verify-mm-insp` 137 s, and the longest shard 449 s. The site's own sum `lazyJsRaw` has 444 bytes left.

## 3 · SCOPE

**IN**

**A. The grid.** From 1,100 px of page width, as in the mockup: fee tiers with the strata under them beside `next block` and `coinbase payouts`; cadence (two thirds) beside hashrate; the table (two thirds) beside the nodes. Below that one column, in the same order. The order in the document is the order on the page. The tiers and the table choose their form by the width of their own cell. No cell scrolls sideways, and the first row stays as it is.

**B. Fee strata,** under the tiers, chip `recorded`. `poolrecord`, the last hour or the last six, by a switch.
1. Pending bytes by tier, stacked, the fastest at the bottom because it is mined first. The scale goes to twice the median, or to the peak when that is higher. A dashed line at the median.
2. A thin line for each block at its time, with the last three digits of its height where there is room.
3. **A minute that is missing is a gap,** hatched and as wide as it was. Nothing is drawn across it.
4. A dot at the right edge for the page's own newest answer. The caption says that the record is in bytes and the median in weight.
5. Pointing or the arrow keys read out one minute: its time, the height, bytes and transactions by tier.

**C. Next block,** chip `model`.
1. The ring: the time since the newest block, by its miner's clock as in the strip, full at six minutes, with the 10–90 % span of one block marked on it.
2. The gauge: pending weight from 0 to twice the median. A pale mark for the last block's weight. `past the lip a miner pays to grow the block`.
3. `last`, `mean` with the number of blocks it is from, `half come within`, `10–90 %`. The span is `gq`'s in `insp.ts`, not a second formula.
4. The heartbeat of the last 20 minutes, a spike for each block, as high as the root of its transactions. It moves once a second and asks for no animation frame.
5. Without a pool list: the gauge has no needle and the figures are em-dashes. Ring and heartbeat go on.

**D. Coinbase payouts,** chip `node`, for the newest recorded block with more than two payouts.
1. `38 payouts in 3,834,270`, a button that opens that block, and its miner with the mark of MM-4.
2. When the cell has come near the screen, the page reads the block if it is not held, then its coinbase, once for each such block, through `Lookups`.
3. **Bubbles:** one for each payout, area by amount, packed as in the mockup, the same picture for the same block. Pointing or the arrow keys read out one: `payout 0.00951 XMR`. Under it the sum and the mockup's sentence on how other pools pay: later, in ordinary transactions with hidden amounts.
4. Without `coinbase_outputs`: the number, and `the amounts are not known here`. Never bubbles of equal size.
5. The mockup's `peers` face falls away. It draws a network that nobody can see.

**E. Block cadence and emission,** chip `node`, by the mockup's switch.
1. The last 99 intervals as bars. The dashed line is the target, the band the mean of the last 30 with twice its standard error, and the words say so. Over five minutes a bar is brighter. When a miner's clock is behind the one before, the bar has no height and its value is `−0:12`.
2. `median`, `mean`, `over 5 min`, `longest`. Pointing or the arrow keys read out a block and its interval. A click or Enter opens it.
3. **Emission:** the last 30 blocks as stairs. A step is the block's `reward − fees`, its tread the wait. A block without a fee row leaves its step hatched, and it is in no sum. The caption gives the sum, for how many blocks, and what was forfeited as penalty.

**F. Hashrate and difficulty,** chip `derived`. `chainrecord`.
1. Since 2014, on a log scale from 1 MH/s: seed, then daily, then the page's own newest. Dashed lines at the two changes of the proof of work, `ASICs out` (height 1,546,000, April 2018) and `RandomX` (height 1,978,433, November 2019), and the words that hashes do not compare across them.
2. The last 48 hours: the line by difficulty, and for each hour a hair to what that hour measured. An hour without a measurement has no hair.
3. Pointing or the arrow keys read out a point: its date, both figures, the difficulty.

**G. The nodes,** chip `node`. Heading `nodes`, and one sentence: this site asks several public nodes, and does not say which one gave a figure. Rows: synced or not · newest block and the start of its hash, which opens it · database · alternative blocks · pool · fee floor · median and limit · mean interval · protocol version · `software: hidden` · `peers: hidden`, with why, and that the site's own node will show them in V8. Then how often the pool, the tip and the records are read, and how old the last answer of each is. `reproduce this figure`: this site's `/api/xmr/network`.

**H. From the notes of -36.**
1. The lane says `—/10`, not `0/10`, where nobody has looked yet or the read failed. The inspector says `— of 10` already.
2. A pending transaction under a pool list that has expired has an em-dash for its confirmations, in the lane and in the inspector. It may be in a block by then.

**I. The reads.** `poolrecord` once a minute and `chainrecord` once an hour, each only once its cell has come near the screen, and only while it is there. `poolrecord` always with `res=1m`. Nothing else is added but D's.

**J. Gates.** What a cell works out is a pure function, tested in `verify-mm-model.mjs`. The browser checks go into one new file, `app/verify-mm-cells.mjs`, with the shared page module, in `verify:e2e` and in a shard. The page's own three ceilings are set again at the measured size plus 15 %. No other ceiling moves.

**OUT:** the small pictures in the inspector, ring ages, payouts and the full mosaic there, the kept first-seen times, and the fee weather behind the strip, the tiers and the next block (MM-5b) · replay, compare, the film strip, the ledger line and toasts (they need the site's own node, or the site has its own) · a phone layout beyond "nothing is cut" · deep links and the swap (MM-6) · everything under `api/` · Classic and its gates · `docs/v7-mockups/`.

**CITES:** I-01, I-05, I-08, I-10, R-01, R-03, R-04, R-07, R-08, R-11.

**PINS:** the settle stroke is still the only CSS animation · nothing transforms under reduced motion · every height and confirmation from the block list (MM-4) · opening sends what it sent in MM-4 · the reads and their pace, plus I and D, and no other · the inspector's place and its `Esc` · `?block=` and `?tx=` are not read with the key · `/live/mempool` without the key stays Classic.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**For this change.**

- The page stays one script and one stylesheet. No dynamic import, no new module that other pages would load, no import from `src/mempool/`.
- No text on a canvas: axes, labels and read-outs are DOM text, 12 px or larger and at least 4.5:1. Every picture has one Tab stop, a label that says its main figures, and its read-out by arrow keys. Every control is at least 24 px high.
- A picture is drawn when its data, its size or its read-out changes, and at no other time. Off the screen nothing is drawn. The bubbles never hold the page up for more than 50 ms at a time, with 740 of them.
- A new answer never moves what a reader looks at: each cell keeps its height from the first paint, also while its data is loading or out.
- Every CSS rule stays under `.mm`. No new dependency. No figure comes from the mockup's replay, its 230 samples among them.
- An existing assertion that says the opposite of section 3 may change, and only that far: the list of requests, the place and width of the tiers and the table, and the lane's `0/10` (`verify-mm-model` §27). List each with its old and new text.
- In a test that turns a feed off, wait with `again()` before the clock moves, as -36 found.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] At 1,920, 1,760, 1,440, 1,100, 1,000, 768 and 390 px the grid is as in A, with the inspector open and closed. No sideways scroll, nothing cut, and the table has the form that its own width calls for. Fails when: a column of the table is cut at 1,440 px.
- [ ] No cell changes its height when its data comes, fails or ages. Fails when: something under it moves.
- [ ] Strata: the areas at a minute are the sample's bytes, the fastest at the bottom. Two missing minutes are a gap of two minutes. Fails when: a line crosses it.
- [ ] The strata's caption tells bytes from weight, and the dot is the page's own newest answer.
- [ ] The next block: ring, span and gauge are right at 0, at the mean, at six minutes and beyond, at 0, 1 and 2 medians and above. Fails when: the needle leaves the dial, or stands at 0 without a pool list.
- [ ] The heartbeat asks for no animation frame, and nothing is drawn while its cell is off the screen.
- [ ] Payouts: the bubbles' areas are to each other as the amounts, none lies on another, all are inside, and the same block gives the same picture. With 740 no task takes over 50 ms. Fails when: missing amounts give bubbles.
- [ ] The payouts' reads are made once for each block, and not before the cell came near the screen.
- [ ] Cadence: the 99 bars are the block list's intervals, a clock that is behind gives `−` and no bar, and median, mean and longest equal a reckoning of the test's own.
- [ ] Emission: a block over the median has a step under 0.6 XMR, the sum leaves out blocks without a fee row, and the words say how many it has.
- [ ] Hashrate: a seed point below height 1,009,827 uses 60 s and the next one 120 s. The two forks stand at their dates. An hour's hair ends at `sd ÷ dt`. Fails when: the target is taken as 120 s throughout.
- [ ] The nodes: what a public node hides reads `hidden`, never 0. A network read that failed gives em-dashes and an age.
- [ ] Every read-out works by mouse, touch and keyboard, says the same in all three, and is announced once.
- [ ] Every state (loading, out, old, empty, in part) shows in each cell in words, at 1,440 and 390 px. Fails when: a missing figure reads 0.
- [ ] The lane and the inspector agree on the em-dash of H, in both cases.
- [ ] The page asks for what I says, at that pace, and for nothing while the cells are off the screen.
- [ ] Under reduced motion every picture stands complete at once.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, only the page's own three ceilings moved, and no shard is planned longer than 460 s.
- [ ] The `verify` skill was run on `/live/mempool?mm=1` at 1,760, 1,440, 1,000 and 390 px and on `/live/mempool`, by mouse and by keyboard, with the steps in section 7.
- [ ] `design-reviewer` compared the six cells and the grid with the mockup and section 3. `director-quality` re-judged the figures, the reads and the gates. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-5b, and `status:` is `done`.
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
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-mm.mjs
node verify-mm-list.mjs
node verify-mm-insp.mjs
node verify-mm-cells.mjs
node verify-shell.mjs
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

Also give: the base commit · each new assertion with the probe that failed it · each changed one with its old and new text · the page's three sizes before and after · every request the page can make, by path and cause · every difference from the mockup, with the reason.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -36 (#266)

- **VERIFY:** MATCHES section 7. Merged into `v7` as `df6d4f2`. L2 ran the preview on live data at four widths: every opener, the marks of 11 blocks against the feed, the proof of one, two blocks that came together, one node's height raised by 12, and a server without first-seen times. No finding.
- **ANSWERS** to its notes.
  - DECISIONS 1 and 7: both right. The brief had the order of `disputed` and `shape` wrong.
  2. The weight of every mined transaction comes with -34. MM-5b uses it.
  8. Find stays as it is: the row has the focus, and Enter or a tap opens it.
  10. 0 of 720 recorded blocks were replaced since, so the hash waits.
  12. and 13. Section 3, H.
  14. Both stay for 7.1 and the phone layout.
- **FOLDS.** None.
- **NEXT** on `v7`: the sync of -34, then MM-5b.
