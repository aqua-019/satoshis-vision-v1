---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-32
branch: claude/brave-cori-0e82xd
base: v7
status: in_progress
archived: false
mode: normal
outcome: "On the V7 mempool page you can see what each fee tier buys, read every pending transaction by projected block, find one, and follow up to five of them to ten confirmations."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-3 · fee tiers, the pending table, find, and the tracked lane

Base: `origin/v7` at `acb54e1` (`acb54e11387b7e41d764926ff0bb9c82fd74078a`, the #259 merge). `git fetch origin`; if `origin/v7` is anything else, STOP and report. Put the session's assigned branch there and write this file to `handoffs/HANDOFF-XMRIRISH-20261222-32.md`. **The pull request goes into `v7`, never `main`.**

Visible on `v7` previews only, at `/live/mempool?mm=1`. Nothing links to it. Classic and production are untouched. Handoff -30 runs on `main` at the same time. Neither waits for the other.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Fee tiers:** what each of the node's four tiers buys right now, by block position, and what it costs for your transaction.
- **The pending table:** every pending transaction, in groups by projected block, that holds still while you read it.
- **Find:** a height, a block hash or a transaction id. Nothing is sent before you press find, and only what has to be.
- **The tracked lane:** up to five transactions, from the pool through ten confirmations, lit in the field and marked on their slab.
- **Mined grains wait in place** until their block arrives, instead of vanishing and popping back to fly.

The series: MM-1 and MM-2 are done. **MM-3 is this one.** Then `main` is synced into `v7`, and MM-4 is the inspector.

## 2 · CONTEXT

Measured by L2 on 22 Dec on `v7` at `acb54e1` and on production. Re-measure a line number before relying on it.

**The design of record:** `docs/v7-mockups/moneromempool.html`. Do not edit it.

| Part | Mockup |
|---|---|
| Find box and its answer line, `data-k="3"` | markup 332; styles 66, 67, 260; behaviour 665, 666, 686 and 687 |
| Fee tiers, `data-k="8"` | markup 338, 339 (up to the note); styles 114 to 121; `rTiers` 573 to 576 |
| Pending table, `data-k="13"` | markup 344; styles 133 to 142, narrow 293 to 300; `rTable` 587 to 592 |
| Tracked lane, `data-k="6"` | markup 334; styles 100 to 109; `laneRow` 567 to 570; its stage rail 225 to 233 and 746 to 747 |
| Tracked marks: grains and caret 524, 526; storm ring 389; tile 704; slab 92 | |

**The data is already on the page.** `/api/xmr/mempool/queue` carries everything the tiers and the table need. `parseQueue` drops three things this handoff wants back: each row's `inputs` and `outputs`, and `tiers`: four of `{ tier, rate, weight_ahead, block }`, or `null` when the node gave no estimate. `block` is where a transaction of 2,200 weight units at that rate would land, 1 to 8, or `null` past the eighth.

**Do not decide "everything fits" by weight.** Just before block 3,833,609 the pool held 317.0 KB, and the model put 302.1 KB of it into the next block, more than the 300 KB median. The mockup cuts at the median. The model's `block` is the answer.

**The mockup's transaction sizes are one input off.** On 120 pending transactions of today: 1 in and 2 out weighs 1,533, 2 in 2,221, 3 in 2,907, 5 in 4,277, 7 in 5,655. Each further input adds about 687. With more than two outputs the weight is also more than the bytes: 1 in and 6 out was 3,582 weight units and 2,149 bytes.

**The page's rule on units stays:** pending rates are fee ÷ weight, `pcn/wt`. A mined transaction from `/api/xmr/tx/<id>` has its bytes but no weight, so a rate from there is `pcn/B`. The two are never mixed.

**What the server can say about one id:** `/api/xmr/tx/<64 hex>` gives `in_pool`, `confirmed`, `block_height`, `fee`, `blob_size`, `input_count` and `output_count`, or 404 (which took 1.6 s). `/api/xmr/block/<height or hash>` gives the block, or 404. The live feed already holds the last 100 blocks with their hashes, and the USD price.

**Mined transactions leave the queue before the page knows the block.** On production today 139 of 158 left 22 s before the block list had their block, 45 of 48 left 13 s before, 4 of 67 left 19 s before, and 69 of 69 left 40 s before. In MM-2 the field empties at that moment, and the grains come back seconds later to fly. L2 saw it on the live preview in two of three blocks. The other order happens too: the block came first and 20 mined transactions were still listed.

**Cost today:** the page's script is 56,003 bytes raw, 19,659 gzip, its stylesheet 3,782 gzip. `verify-mm` takes about three minutes, and a CI shard about eight.

## 3 · SCOPE

**IN**

**A. Layout.** The lane goes under the chain and the forecast, in the chain's column. Below that row come the fee tiers, then the pending table, each at full width until MM-5 gives them neighbours. The find box takes the free space of the chrome row, and a row of its own under 700 px of page width.

**B. Fee tiers.**
1. When all four tiers land in the next block: one card, `every tier · next block · #3,833,612`, with the cheapest tier's rate and what your transaction costs at it, and the four rates in a line. The note says that any rate from that one up is in the next block.
2. Otherwise four cards, cheapest first: the name, `next block` or `block +3 · ~6 min` or `past block +8`, the rate, the cost, and a bar with the tier's share of the pending weight. The note says how much weight is past the next block.
3. A switch for the unit: `pcn/wt`, `XMR/1k wt`, `USD`. USD is the cost of your transaction at the feed's price, with its age when that is stale, and an em-dash without one.
4. `your tx`: 1 in · 2 out · 1,530 wt; 2 in · 2 out · 2,220 wt (the default); 3 in · 2 out · 2,910 wt; 6 in · 2 out · 4,970 wt. Both choices are session state.
5. Minutes are the block position times the page's mean interval, or the target without one, always with `~`. The cell's chips say `node` for the rates and `model` for the positions.
6. Pointing at one of the four cards draws one dashed line in the block face, at the level where a transaction of that rate would join.
7. No estimate: `the node gave no fee estimate`. No list: the page's existing words.

**C. The pending table.**
1. Columns: id (ten characters and the last six), weight, fee in XMR, `pcn/wt` with its bar, tier, in/out, and `seen here` or `received`, by the answer's `receive_time_source`. A missing value is an em-dash. One more narrow column holds the `track` button, because there is no inspector yet.
2. Groups by the row's own `block`, in seat order: `block +1 · 130 tx · 302.1 KB · next`, then `~4 min` and so on, then `past block +8`. The figures of a group are the model's, not the sum of the rows shown. Without a model: one group, `by fee · no model`.
3. Each group shows 10, 5, 3, then 2 rows. `+ 120 more in block +1` is a button that shows 50 more at a time, and one that folds the group again. Tracked rows are always shown.
4. **It holds still while it is read:** while the pointer or the keyboard focus is in it, the rows stay, and a button says `▲ 12 new · 3 gone · show`. Leaving the table, or the button, brings it up to date. It is drawn when an answer comes, not every second.
5. Rows are reached with the arrow keys, and `t` tracks the row in focus. A row is not a link and has no pointer cursor yet. Pointing at a row lights its grains in the field, through the painter's `point`.
6. Foot: `1–22 of 137 · by fee`, and the pending fees in XMR when the list is whole. One sentence under it says the same in words, with the tracked transaction's seat.
7. Under 700 px of page width a row takes two lines, as in the mockup. No sideways scroll.

**D. Find.**
1. `/` puts the cursor in the box unless something is being typed elsewhere. A hexadecimal entry shows how long it is: `41 / 64`.
2. **Nothing is sent while typing.** On Enter or `find`:

| Entry | Answer |
|---|---|
| A height up to the tip | The block in one line: height, confirmations, transactions, weight, age. If its slab is on the ribbon, it is scrolled to and ringed. A block that the feed does not hold costs one read |
| A height above the tip | `not mined yet · the tip is 3,833,611`, and `block +n` for the next eight |
| 64 hex characters | First among the pending rows (its group opens, the row is scrolled to and gets the focus) and the feed's block hashes. Otherwise one read as a transaction, and on 404 one as a block. Then one line, or `no transaction or block with this id at the node` |
| 4 to 63 hex characters | Only among the pending rows and the feed's blocks: the match, `3 start with …`, or `nothing listed here starts with …`. Never sent |
| A Monero address | `addresses never appear on the chain, so there is nothing to look up`. Never sent |
| Twelve words or more | `this looks like a seed phrase. it was not sent. do not paste it anywhere`, and the box is emptied |
| Anything else | `a height, a block hash or a transaction id`. Never sent |

3. A private key is 64 hex characters as well and cannot be told from an id. So the box says, whenever it has the focus: `Ids and heights only. Never paste a key or a seed.`
4. The answer line is announced to screen readers. For a transaction it has a `track` button. A failed read says so and is not called "not found".

**E. The tracked lane.**
1. Up to five, numbered. Added from a row, from find, or with `try one from the pool`, which takes the first untracked row of the next block. A sixth is refused in words.
2. **It is kept in memory only.** A tracked or looked-up id never goes into the address, the title, the history, storage or the console. A reload forgets it, and the lane's empty state says so.
3. Each row: number, id, tier, rate, state, a button to stop, then weight, place, first sighting and the stage rail: `seen`, `+2`, `+1`, `mined`, ten ticks, `3/10`.

| State | How the page knows |
|---|---|
| `pending · seat 12 · block +1` | The row is in the newest answer. No request |
| `left the pool · waiting for the block` | It was there and is gone, for up to 60 s |
| `in 3,833,609 · 3 of 10 · ~14 min to go` | Its id is in a block's list that the page already reads per arrival, or `/api/xmr/tx/` says so. The height is kept, and the confirmations are counted from the newest height |
| `unlocked` | Ten confirmations. The row stays until it is removed, and asks for nothing more |
| `not in this node's pool` | `/api/xmr/tx/` answered 404 |

4. **Requests:** none for a transaction that is on the page. `/api/xmr/tx/<id>` once when an unknown id is added, and once per arriving block while it is neither pending nor mined. Never two for the same id within 15 s.
5. A transaction that was pending here keeps its weight and its `pcn/wt`. One that the page only knows from the chain shows its bytes and `pcn/B`.
6. In the field: its grains in the mockup's tracked colour with a halo, and a caret at the right edge with its number. In the storm a ring and `tracked · 2`; in the tiles an outline. The slab that holds it gets a ring and says so in its label. Numbers and labels are DOM text. Past the collar it is not drawn; the lane says where it is.
7. A change of state is announced once, politely.

**F. Mined grains wait.**
1. When transactions leave the newest answer and no block list explains it yet, they stay at their seats at the bottom, and the rest is laid out above them. The state word is `139 left · waiting for the block`. The foot keeps the newest answer's figures, and `next block ends here` is not drawn meanwhile.
2. When a block's list arrives, those on it fly from where they stand, and the rest settles down. Those that are not on it fade, as today.
3. Without an explanation they fade after 60 s. `REMEMBER_MS` becomes 60 s with it. Until `main` is synced, the shared feed can miss a new block for minutes (handoff -30 fixes it there). Then the wait simply runs out. Do not touch the feed here; say it in Known limits.
4. In all three faces. Where the field may not move (reduced motion, hidden, held), the newest answer is drawn, as today.
5. When the answer carries `tip_height` and it is above the page's newest height, the word is `a block took 139 · waiting for it`. The field comes with the next sync of `main`; until then it is absent, and that is normal.
6. L2 has not tried this one. If it cannot be done without a second loop or a visible jump, STOP and return `QUESTION:` with what you saw.

**G. States.** Loading, unlisted, failed, expired: the page's existing words in the tiers and the table, no rows, no zero. Held: the last rows, marked with their age. Cut or partial: the existing note, in the table's head too. Empty pool: `nothing pending`, and the tiers as they are.

**H. Gates.**
- The groups, the tier cards, the entry rules of find, the lane's states and the waiting set are pure functions, tested in `verify-mm-model.mjs`.
- Browser checks: `verify-mm.mjs` keeps what it has. The new ones go into **one** new file, `app/verify-mm-list.mjs`, with the shared fixture and page helpers in one module that both import. Add it to `verify:e2e` and to a shard in `app/scripts/ci-shards.mjs` so that no shard grows past the longest one of today, and correct that file's note on `verify-mm`'s time.
- `verify-bundle`: the page's three own ceilings are set again at the measured size plus 15 %, with the measured comment. No other ceiling moves.

**OUT:** the inspector and everything that opens it · fee strata, fee weather and the other reference visuals · the next-block, payouts, node and cadence cells · a tracked list that survives a reload, and links to a transaction · a phone layout beyond "nothing is cut" · everything under `api/` · Classic and its gates · `docs/v7-mockups/`.

**CITES:** R-01, R-03, R-04, R-06, R-07, R-08, R-11.

**PINS:** the settle stroke is still the only CSS animation · nothing transforms under reduced motion · the page's reads and their pace, plus the lookups of D and E and no other · one block read per arrival · `?block=` and `?tx=` are not read with the key (`verify-mm` §1) · only the block's own ids fly · `/live/mempool` without the key stays Classic, its prerendered HTML unchanged but for chunk hashes.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**For this change.**

- **The page stays one script and one stylesheet.** `lazyJsRaw` and `totalJsRaw` are full, and `verify-bundle` leaves the page out of them only while that is true. No dynamic import, no new module that other pages would load, no import from `src/mempool/`.
- **One loop.** The table, the tiers and the lane use none. The dashed line, the carets and the waiting grains are drawn by the painter that exists.
- The table with every group open and 1,500 rows must not slow the field: an answer is taken in within 50 ms on the test machine.
- Text is 12 px or larger and at least 4.5:1, every control has a visible focus and is at least 24 px high.
- No figure comes from the mockup's replay, and nothing is called live that is not. Every CSS rule stays under `.mm`. No new dependency.
- Test ids in fixtures are made up. No real address, key or seed appears in a test, a fixture or a screenshot.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Tiers: with all four in block 1 there is one card, also when more than the median is pending. With positions 1, 1, 3 and `null` there are four, each with its own words. Fails when: the card is chosen by weight, or `null` reads as a number.
- [ ] Tiers: costs equal rate × weight for the four transactions, in all three units, and USD is an em-dash without a price. Fails when: a size of the mockup is used.
- [ ] Table: every listed transaction is in the group of its own `block`, in seat order, and the group figures are the model's on a cut list too. Fails when: a row that the model skipped is counted into block 1.
- [ ] Table: with the pointer or the focus in it, two new answers move no row, the button counts what is new and gone, and leaving brings it up to date. Fails when: a row moves under the pointer.
- [ ] Table: 1,500 rows can be opened in steps, by mouse and by keyboard, and an answer is taken in within 50 ms, with the figure in section 7.
- [ ] Find: each line of the table in D gives its answer, and the requests are exactly those it names. Fails when: a prefix, an address or a word list leaves the browser, or anything is sent before find is pressed.
- [ ] Find: a failed read says that it failed. Fails when: a 500 reads as "no transaction".
- [ ] Privacy: with five tracked and three looked up, no id is in the address, the title, the history, storage or the console, and a reload shows an empty lane. Fails when: an id is found in any of them.
- [ ] Lane: one transaction goes through pending, left, mined, 1 to 10 and unlocked on the test clock with no request of its own. Fails when: it is asked for, or the count is off by one.
- [ ] Lane: an unknown id is asked for once when it is added and once per block, never twice within 15 s, and not at all after it is found. A 404 reads as `not in this node's pool`.
- [ ] The marks: a tracked transaction is lit in all three faces, its slab is ringed when it is mined, and five labels do not overlap at 1,440, 1,000 and 390 px. Fails when: `fillText` appears in `src/moneromempool/`.
- [ ] Waiting: when 45 of 48 leave and the block comes 13 s later, no grain vanishes in between, and exactly the mined ones fly, from where they stand. With the block first, nothing waits. With no block, they fade at 60 s. Fails when: the field empties before the flight, as on the base.
- [ ] Every state in G shows as written, at 1,440, 1,000 and 390 px, with no sideways scroll. Fails when: a missing list reads 0.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. No existing assertion of `verify-mm` or `verify-mm-model` changed, except the 30 s of `REMEMBER_MS`.
- [ ] The section 6 commands exit 0, only the page's own three ceilings moved, and no shard is planned longer than the longest one of today.
- [ ] The `verify` skill was run on `/live/mempool?mm=1` at 1,440, 1,000 and 390 px and on `/live/mempool`, by mouse and by keyboard, with the steps in section 7.
- [ ] `design-reviewer` compared the four parts with the mockup, and `director-quality` re-judged the lookups, the privacy rule and the gates, both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-4, and `status:` is `done`.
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

Also give: each new assertion with the probe that failed it · the page's three sizes before and after · the longest time an answer took with 1,500 rows open · every request the page can make, by path and cause · every difference from the mockup, with the reason.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -31 (#259)

- **VERIFY: MATCHES section 7.** #259 is merged into `v7` as `acb54e1`, a merge commit. L2 compared the files, ran the build and the gates, and opened the preview on live data at 1,440, 1,000, 768 and 390 px. Real blocks of 147, 99, 51 and 9 transactions landed: one block read each, no other request, no error.
- **FINDING**, 22 Dec: the field empties before the flight when the queue answer comes first. That is section 3, F here.
- **ANSWERS** to its notes.
  1. Room: the page's own ceilings are set again here, as in MM-2.
  2. `verify-mm`'s time: section 3, H.
  3. Classic's flash stays until MM-6 (Aqua, 2026-12-22).
- **FOLDS.** None.
- **NEXT** on `v7`: a second sync of `main`, then MM-4, the inspector.
