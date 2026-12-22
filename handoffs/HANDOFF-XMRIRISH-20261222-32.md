---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-32
branch: claude/brave-cori-0e82xd
base: v7
status: done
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

- [x] Tiers: with all four in block 1 there is one card, also when more than the median is pending. With positions 1, 1, 3 and `null` there are four, each with its own words. Fails when: the card is chosen by weight, or `null` reads as a number.
- [x] Tiers: costs equal rate × weight for the four transactions, in all three units, and USD is an em-dash without a price. Fails when: a size of the mockup is used.
- [x] Table: every listed transaction is in the group of its own `block`, in seat order, and the group figures are the model's on a cut list too. Fails when: a row that the model skipped is counted into block 1.
- [x] Table: with the pointer or the focus in it, two new answers move no row, the button counts what is new and gone, and leaving brings it up to date. Fails when: a row moves under the pointer.
- [x] Table: 1,500 rows can be opened in steps, by mouse and by keyboard, and an answer is taken in within 50 ms, with the figure in section 7.
- [x] Find: each line of the table in D gives its answer, and the requests are exactly those it names. Fails when: a prefix, an address or a word list leaves the browser, or anything is sent before find is pressed.
- [x] Find: a failed read says that it failed. Fails when: a 500 reads as "no transaction".
- [x] Privacy: with five tracked and three looked up, no id is in the address, the title, the history, storage or the console, and a reload shows an empty lane. Fails when: an id is found in any of them.
  (The page writes none. The browser's own console line for a lookup that got a 404 names the id: DISCLOSED.)
- [x] Lane: one transaction goes through pending, left, mined, 1 to 10 and unlocked on the test clock with no request of its own. Fails when: it is asked for, or the count is off by one.
- [x] Lane: an unknown id is asked for once when it is added and once per block, never twice within 15 s, and not at all after it is found. A 404 reads as `not in this node's pool`.
- [x] The marks: a tracked transaction is lit in all three faces, its slab is ringed when it is mined, and five labels do not overlap at 1,440, 1,000 and 390 px. Fails when: `fillText` appears in `src/moneromempool/`.
- [x] Waiting: when 45 of 48 leave and the block comes 13 s later, no grain vanishes in between, and exactly the mined ones fly, from where they stand. With the block first, nothing waits. With no block, they fade at 60 s. Fails when: the field empties before the flight, as on the base.
- [x] Every state in G shows as written, at 1,440, 1,000 and 390 px, with no sideways scroll. Fails when: a missing list reads 0.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. No existing assertion of `verify-mm` or `verify-mm-model` changed, except the 30 s of `REMEMBER_MS`.
  (Two assertions of `verify-mm` §15 changed as well, as ruled on 2026-12-22, because section 3, F needs it: DECISIONS 1.)
- [x] The section 6 commands exit 0, only the page's own three ceilings moved, and no shard is planned longer than the longest one of today.
- [x] The `verify` skill was run on `/live/mempool?mm=1` at 1,440, 1,000 and 390 px and on `/live/mempool`, by mouse and by keyboard, with the steps in section 7.
- [x] `design-reviewer` compared the four parts with the mockup, and `director-quality` re-judged the lookups, the privacy rule and the gates, both in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-4, and `status:` is `done`.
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

STATUS: DONE. Everything in section 3 is built, tested and reviewed. The one clash between sections 3 and 5 was ruled during the session: DECISIONS 1.
MODEL: the lead on the session's configured model, `design-reviewer` and `director-quality` on the models pinned for their seats. Both reviewers' own MODEL lines agreed with their pins. No fallback, no other seat; the lead wrote the code and the gates.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`, set by Aqua for this session. `printenv CLAUDE_EFFORT` printed `max` at the end. It had printed `xhigh` at the start, before that.
GATE-TALLY: evaluated 19 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. `scripts/check.sh` was run by hand on the final tree, exit 0. No try of the three was used.
REVIEW: both in a fresh context, neither wrote any of it.
- `design-reviewer`: REQUEST CHANGES (Medium 3, Low 6, Nit 4), then REQUEST CHANGES (Medium 1, Nit 4), then APPROVE on the final build (Nit 2). In its third round it also found one High and one Medium; both were fixed and judged again within that round.
- `director-quality` on the lookups, the privacy rule and the gates: FAIL (Medium 4, Low 5, Nit 1), then PASS (Low 2, both since fixed), then PASS (Low 5, left as ruled: DISCLOSED). This was the run's one re-judgment home for gate tooling and privacy. Not reproduced: 0.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Gate round 1 of 3 · FAIL · Medium 4 · `track.ts`: asked-while-listed, block-called-absent, reward-unlocked-at-ten; `verify-mm-list.mjs`: console-check-wider-than-tested. The common cause of the first two: the lane counted from the moment the page noticed that something had left, and not from the last list that had it.
- Gate round 2 of 3 · PASS · Medium 4 → 0 · two new Lows, both fixed.
- Gate round 3 of 3 · PASS · Medium 0 · five new Lows, left as ruled · `verify-mm-list.mjs`: in-view-ignores-the-header, card-height-in-one-unit, word-changes-not-counted, no-floor-on-costs; `verify-mm.mjs`: flight-time-includes-the-wait. No fingerprint came back.
- Design round 1 of 3 · REQUEST CHANGES · Medium 3 · `Table.tsx`: refusal-out-of-sight; `Find.tsx`: focus-lost-after-track; `moneromempool.css`: columns-collide-at-320-and-360.
- Design round 2 of 3 · REQUEST CHANGES · Medium 3 → 1 · `moneromempool.css`: refusal-cuts-a-figure, caused by a fix of round 1.
- Design round 3 of 3 · APPROVE · High 1 → 0 (`Table.tsx`, `mm.tsx`: find-scrolls-the-header-away) and Medium 1 → 0 (`Table.tsx`: focus-under-the-tab-bar). No fingerprint came back.
DECISIONS:
1. **Two assertions of `verify-mm` §15 changed. Ruled by L2 through Aqua on 2026-12-22.** Section 5 allowed no change to an existing assertion except the 30 s of `REMEMBER_MS`, and section 3, F asks for the opposite of what two of them held. The ruling: F wins. Its limits: only the §15 case of transactions that leave the pool, and other expectations of §15 that F makes impossible. Three claims stay: nothing flies before a block says so, only the block's own ids fly, and they land as the stroke ends. All three are asserted in the rewritten case. The third is the old line, unchanged, but in this case it no longer tells a flight from a jump: DISCLOSED.

   | | Old text | New text | Probe that failed the new one |
   |---|---|---|---|
   | §15, a | `transactions that leave the pool fade where they are, within a third of a second (…); nothing flies before a block says so` | `transactions that leave the pool wait at their seats: … drawings, all the same; nothing fades and nothing flies before a block says so` | nothing waits, as on the base: the grains go from 4,150 to 2,190 before any block |
   | §15, b | `remembered: the 1,530 grains of the 4 mined ones fly from the seats they had, the one that merely left does not` | `then the 1,530 grains of the 4 mined ones fly from those seats, the one that merely left fades where it is, within a third of a second, and the rest settles` | every one that left flies: 1,960 grains leave the block, not 1,530. Red as well when nothing waits |
   | model §19 | `held ids and those that left within 30 s fly once each; …` | `… within 60 s …` | `REMEMBER_MS` back at 30 s |

   With F in place the two old texts were red: `2 drawings, 1960 loose`, and `20 % of the old seats · 1960,2480,2560,2694`. In that case the test clock now moves before the transactions leave, and not after. No other assertion of the two gates changed, and `verify-mm` still makes 195 checks.
2. **A miner's reward is not called `unlocked` at ten.** The table in section 3, E says ten confirmations for every transaction. A coinbase output is locked for 60 blocks, and P2Pool payouts are such outputs, so readers here will look them up. `/api/xmr/tx/` names each transaction's own lock, and the lane keeps to it when it is longer than ten: `in 3,700,103 · 21 of 60`. Undo: `needOf` in `track.ts` returns ten.
3. **An unexplained one that left reads `left the pool · in no block seen here` after 60 s.** The table gives no word for that. It is asked about once per block from then on, as E.4 says.
4. **An old tip is not a tip.** With a block list that is over its age, a height above it reads `not mined 15 m ago, when the tip was 3,700,123`. The brief's `not mined yet` would be a guess.
5. **The lookups' 404 stays as it is.** Ruled on 2026-12-22: no change to `api/` here, and the page keeps the brief's words. The fix on the server comes in a later handoff on `main`.
6. **The base stays `acb54e1`.** Ruled on 2026-12-22: `main` is not synced here, although #262 is merged there.
7. **`track anyway` when nothing was found.** A payment sent a moment ago reads exactly like an id that does not exist, so find offers to follow it, and says so in the button.
8. **No fourth round.** Ruled on 2026-12-22: with every gate green and nothing of Medium or higher left after the third round, the work is finished, and Low findings go to DISCLOSED unfixed.
LOG-LINE:
- XMRIRISH-20261222-32 · done · v7 — MM-3: the V7 mempool page at `/live/mempool?mm=1` says what each of the node's four fee tiers buys and costs, lists every pending transaction by projected block and holds still while it is read, finds a height, a block or a transaction without sending anything before find is pressed, and follows up to five transactions from the pool to their unlock, lit in the field; mined grains wait at their seats until their block arrives; tracked ids are kept in memory only; lookups only for what is not on the page; no new dependency · PR #263
LEDGER-LINE: none proposed
INFERRED: 0 of 6 corrected by L2 so far; the brief leaves these open.
- Minutes are the block position times the mean interval, without taking off what has passed since the last block (B.5 to the letter).
- "Once per arriving block" is asked once that block's own list has been read, because the list may already explain it.
- The table holds the ages as well as the rows while it is read. On touch no pointer leaves, so after a tap in the table it stays held until a tap elsewhere.
- In the lane the place stands in the state (`pending · seat 12 · block +1`) and not a second time in the line below.
- What the console may hold is what the page writes. The browser's own line for a failed request is not the page's (see DISCLOSED).
- "Taken in within 50 ms" is the longest time an answer keeps the page from drawing, because the point of the rule is that the field is not slowed.
SCOPE SWEEP: `app/src/moneromempool/` (`Find.tsx`, `Lane.tsx`, `Table.tsx`, `Tiers.tsx`, `bits.tsx`, `list.ts` and `track.ts` new; `mm.tsx`, `Field.tsx`, `field.ts`, `model.ts`, `reads.ts`, `moneromempool.css`), `app/verify-mm-list.mjs` and `app/verify-mm-page.mjs` new, `app/verify-mm.mjs`, `app/verify-mm-model.mjs`, `app/verify-bundle.mjs`, `app/scripts/ci-shards.mjs`, `app/package.json` (the new gate's script and its place in `verify:e2e`) and this file. No dependency, route, environment value or `api/` change. Nothing listed under OUT was touched. Two things outside the four parts. The control `the projection's assumptions` was 18 px high and is 24 now, in the same place, with the page's own focus ring, because section 4 asks for that on every control. And in the field's head the state word has one width and stands at the left with the switch: with a longer word the head grew by a line, and since this page is longer than MM-2's, a phone could now be scrolled to where the field slid out of view and back by itself. `/live/mempool` without the key is untouched: the 28 prerendered pages are the base build's once the hashes in the chunk names are taken out, and the other 24 files outside `assets/` are the same bytes.
DISCLOSED:
- **The browser names a looked-up id in its own console.** For a lookup that gets a 404 or a 500, Chromium writes `Failed to load resource` with the request's address, and the id is in that address. The page writes nothing. It cannot be suppressed from the page, only by an answer other than 404, which is `api/` and OUT. The site's own server sees every looked-up id in the path as well. The privacy box in section 5 is ticked for what the page does; `verify-mm-list` §6 asserts exactly that and counts the browser's lines.
- **Two rounds of review and every gate missed a High in this branch.** Find brought its row into view with the browser's `scrollIntoView`, which also scrolls boxes that no reader can scroll back. On windows from 769 px the site's header went out of view until a reload, by up to 311 px at 1440 × 900. The third design round found it. The page no longer uses that call, and `verify-mm-list` §4 checks after each of 32 steps, at three window sizes, that nothing around the page is scrolled.
- **Found in the same round and fixed:** a row that was being read moved when something above the table changed its height (by up to 248 px); on windows up to 720 px the arrow keys and the Tab key left the focus under the site's tab bar; and after a click in the table, the pointer passing over it later took the focus from the keys.
- **One check of the new gate failed now and then, and the page was not the cause.** The gate copied whole canvases as lists of a million numbers. That kept its own process busy for seconds, and a page beside it got no answers. The copy is one string now, with the same numbers. No time limit was raised.
- **Left from the reviews, each Low or Nit.** From the last design round: the field's head has one line more than before at about 1,000 px, at 390 and at 1,160 px, which is the price of its steady height; and with the pointer only resting on the table, what a reader opens or finds above it by keyboard can move the page by some 20 px. From the earlier ones: at 320 px the inputs and outputs of a very large transaction stand close to its fee; and when several tracked ones stand in one line of the field, their numbers share one hairline. NOTES 4, 5 and 9 hold the rest.
- **Five Low findings of the last gate round, left as ruled (DECISIONS 8).** One is in the page: in `XMR/1k wt`, on a page 896 to about 950 px wide, four tier cards are 26 px higher than the one card, so the table moves by that much when one becomes four. `verify-mm-list` §1 says `from 896 to 1,920 px` but measures in the default unit only. Four are in the gates; the page does nothing wrong there today:
  - `verify-mm-list` §4 judges `in view` against the window, not against the page's top edge, so a row behind the site's header would pass. The reviewer walked the same 96 steps and could see every element. Its fix, tried on both builds, is to compare with `Math.max(0, <top of .mm>) - 1` in the `step` test. This is the one to take first.
  - `verify-mm` §15, `… land on the slab as the stroke ends`: in the rewritten case the time in flight now counts the wait before the block too, so grains that jump instead of flying would pass there. The first case of §15 catches that, and the page flies both with the same code.
  - `verify-mm-list` §9, `its word changes once and stands`: a change in the first 80 ms after a scroll is not counted.
  - `verify-mm-list` §1, `at none of 17 widths`: it would pass if the page showed no cost at all.
- **I gave the last gate round a wrong count.** I named 18 new checks; there were 23. The reviewer noticed, and read the other five as well.
- **The tiles cross-fade differently than in MM-2.** The old way laid the old picture over the new one, so the half-clear tiles past the median got brighter in between although nothing about them had changed. With F there are more such fades, so both pictures now get their share, and what is the same in both stays as it is.
- The fixtures of `verify-mm` were brought to the wire's own shape when they moved to `verify-mm-page.mjs`: the tiers as four objects, and a hash of its own for each block.
- Every fault was planted in a copy. The tree never held one.
- `verify-shards` keeps its floor of 49 gates while there are 51 now; it was not in this handoff's list of files.
- One timing was read from the wrong copy once, because an older server still held the port. It was thrown away and taken again.
PR: #263, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/263
NOTES: for MM-4
1. **A row knows its transaction, and the lookups are made.** Rows carry `data-mm-row`, and `Lookups` in `reads.ts` gives `tx(id)` and `block(ref)` with the rule of 15 s in one place. An inspector should go through it, so that no id is asked for twice.
2. **`Painter.point(id)`** is shared by the table and the field through one small object, `link` in `mm.tsx`. The table's row and the field's grain can light each other.
3. **Room:** the page's JS has 14,488 bytes raw and 5,051 gzip left under the new ceilings, its CSS 902 gzip. The site's `lazyJsRaw` is at 803.21 of 803.22 KiB: a byte outside the page's chunk is red.
4. **`/` is a one-character shortcut for the whole page**, as D.1 asks, and there is no way to turn it off (WCAG 2.1.4). Pointing at a tier card has no keyboard counterpart (B.6 says pointing; the card's own words give the place).
5. **The foot's `1–22 of 137`** counts the rows shown. With several groups they are not the first 22 of the list. The design reviewer suggests `22 of 137 shown`. The words are the brief's, so this is L2's to rule.
6. **`/api/xmr/tx/<id>` and `/api/xmr/block/<ref>` answer 404 in two cases**: no node has it, and no node could be reached (`api/xmr.js`). The page cannot tell them apart and says `no transaction or block with this id at the node` for both. Once the server answers 5xx for the second case, the page says `the read failed` by itself: that path is built and tested.
7. **When `tip_height` comes with the next sync of `main`** (#262 is merged there), the field says `a block took 139 · waiting for it` and find counts from the newer tip by themselves. Both are tested with made-up answers.
8. **Time:** `verify-mm-list` takes about two minutes and stands in shard 2, `verify-mm` about three minutes in shard 1. From the CI times in the comment, shard 2 comes to about 312 s, and the longest shard was at about 416 s. That sum is UNVERIFIED until CI has run.
9. **Two small things to weigh:** in `USD` a card shows the dollar amount twice, once as its figure and once in the cost line; and the field's pointer line says `KB` for a single transaction where the table says its weight, because an assertion of MM-2 fixes that text.
10. **At the swap (MM-6)** the notes of -31 still hold.

KNOWN LIMITS (also in the pull request):
- **A looked-up id shows in the browser's own console line when the node does not know it**, and the site's server sees it in the path. See DISCLOSED.
- **"Not found" can also mean that no node could be reached.** `/api/xmr/tx/` and `/api/xmr/block/` answer 404 for both. The fix belongs on the server and comes in a later handoff on `main`.
- **A mined grain can wait for nothing.** Until `main` is synced into `v7` the shared feed can miss a new block for minutes. The wait then runs out after 60 s and the grains fade, as they would without a block.
- **A block that is replaced is not noticed.** Once a tracked transaction is in a block, the page keeps that height.
- **A block that only a lookup knows reads `1 confirmation` for up to 15 s**, until the page's own tip read comes. `tip_height` ends that.
- **A longer lock is only known for what was looked up.** The pool's list names no lock, so a transaction tracked from a row counts to ten.
- **While no pool list comes, a tracked one stays `last seen pending`**, with the reason, and the node is not asked about it. Find still asks.
- **A tracked id that the node does not know is sent again once per block**, until it is stopped (E.4).
- **Only tested on made-up answers.** The live feed was not opened in a browser before the pull request.
- **Turning a tablet while a row is being read loses the place**, because the page and the window take turns at scrolling on either side of 769 px.
- **On a window that is higher than the whole page** there is nothing to scroll, so a row that is being read can still move by up to 18 px when the strip or the field's foot gains a line.
- **Only Chromium.** No Firefox, no Safari, no real phone, no screen reader. How the page holds a row still while a phone's scroll is still running out was only tried with made-up touches.
- **With all 1,500 rows open**, the rows follow an answer by some tens of milliseconds. The field is not held up.
- **Classic flashes first** on a slow connection. Accepted by Aqua until MM-6.

EVERY REQUEST THE PAGE CAN MAKE, by path and cause. The first nine are the reads it always made, at the paces they always had. The last three are where something is new:

| Path | Cause |
|---|---|
| `/api/xmr/mempool/queue` · `/api/xmr/mempool` · `/api/xmr/fees` | every 3 s |
| `/api/xmr/tip` | every 15 s |
| `/api/xmr/network` · `/api/xmr/blocks?limit=100` | with a tip read, when the tip has moved, could not be read, or 5 minutes have passed |
| `/api/feeds?src=blockrecord` · `/api/feeds?src=blockfees` | every 60 s |
| `/api/coingecko?path=simple/price&…` | every 5 minutes |
| `/api/xmr/block/<height>` | once for each block that arrives while the page holds a projection, as before · once when `find` is pressed on a height that is not in the block list |
| `/api/xmr/block/<64 hex>` | once when `find` is pressed on 64 hex characters that are not on the page and that the node does not know as a transaction |
| `/api/xmr/tx/<64 hex>` | once when `find` is pressed on 64 hex characters that are not on the page · for a tracked one, once when nothing here has ever listed it, then once for each block that came since it was last seen, until its own block is known. Never while the last pool list had it |

Nothing is asked for twice within 15 s. None of them has a body. What was typed is only ever sent when it is a height or 64 hex characters, and only when `find` is pressed. `verify-mm-list` §11 compares the paths of all its loads with this list.

EVERY DIFFERENCE FROM THE MOCKUP:

| In the mockup | On the page | Why |
|---|---|---|
| **Find** | | |
| the answer opens the inspector | one line under the box; a pending id also opens its group and focuses its row, a height rings its slab | OUT; D.4 |
| other words for each answer | the words of section 3, D | D |
| no `track` in the answer | a `track` button behind every answer about a transaction, `track anyway` when nothing was found | E.1 |
| the gauge starts at nine characters | from four, where the search by the start of an id begins | D.1 |
| no warning | `Ids and heights only. Never paste a key or a seed.`, always there and in orange on focus, so that the focus moves nothing | D.3 |
| `FIND`, and the `/` key cap at every size | `find`, and no key cap on a touch screen or at 340 px and under | the page's own buttons; there is no such key, or the line in the box would be cut |
| a row of its own at 1000 px | beside the path; a row of its own under 700 px | A |
| **Tiers** | | |
| Priority, Fast, Normal, Economy, dearest first | the node's own names, cheapest first | B.1 |
| a sign, a `1 block` tag, the name in the tier's colour | a swatch in the colour, the name in ink | the place line says the same as the tag; two of the four colours are under 4.5:1 |
| units `pcn/B · XMR/KB · usd`, sizes in KB | `pcn/wt · XMR/1k wt · USD`, and the four weights measured for the brief | B.3 |
| `within 3 blocks · ~6 min` | `block +3 · ~6 min` | B.2 |
| the cost to six decimals with `≈`, the dollars with `~` | eight decimals, the step wallets round to, and `$` with four | it is the product of two exact figures |
| `retypes every tier…`, and a long note on positions | the label `your tx`, the sources, and what weight is needed past the next block | B.3; B.5 |
| one card when the pool weighs no more than the median | one card when all four tiers are in the next block by the model, else four | B.1 |
| a card is a button and stays lit | no button: pointing at one draws its line in the field | B.6; there is nothing to open |
| no source for the price | the price, where it is from, and since when it is old | section 4 |
| the fee strata chart | not there | OUT |
| four cards in a row from 700 px | from 860 px, and one card is as high as four | the costs do not fit on one line before; the table's place does not depend on the tiers, except in one unit at about 900 px (DISCLOSED) |
| the unit beside the figure | under it up to 480 px, in all four alike | the widest figures broke in one card only |
| **Table** | | |
| a `<table>` whose rows open the inspector | a grid with one stop for the Tab key; arrow keys, Home and End move, `t` tracks; no pointer cursor | C.5; OUT |
| the title `MEMPOOL`, a subtitle, a count of blocks | `pending`, the sources, what the keys do | A |
| `PCN/B ▾` as a sort mark | no mark | nothing can be sorted |
| no column for tracking | a narrow one with `track` or `stop` | C.1 |
| the size in KB, the fee to six decimals | the weight, and eight decimals | C.1 |
| a tracked id and its figures in orange | the row's ground and its number in the lane's colour | the number is what links the row, the lane and the field |
| groups by adding up weights against the median | by the model's own block for each row, with the model's own figures | C.2 |
| `+ 120 more` is text | a button, 50 at a time, and one that folds | C.3 |
| `▲ 1 new · queued`, always in the middle over the column names | `▲ 12 new · 3 gone · show`, in the empty part of the first group's head, on narrow screens in a place of its own | C.4; it must not cover a word |
| leaving rows fade, new ones slide in | neither | G: the settle stroke stays the only CSS animation |
| `SEEN`, and a note that arrivals are reconstructed | `received` or `seen here`, by whose clock it is | C.1 |
| the sentence names the median rate and the weight ahead | it names the count, the fees, how many clear next, and the seat of each tracked one | C.6 |
| **Lane** | | |
| `try a test tx` | `try one from the pool` | E.5, and nothing on this page is a test |
| a `session` chip, and a description in the head | the sources; the description only while the lane is empty | one line on a phone |
| `mined · 7 to go` | `in 3,833,609 · 3 of 10 · ~14 min to go` | E.3 |
| the seat in a column of its own | in the state: `pending · seat 84 · block +1` | one line on a phone |
| `seen 4 m` | `received 4 m ago` or `seen here 4 m ago` | C.1 |
| a message at the pointer for a sixth one | the words where it was asked for: the row, the answer, the lane | E.1 |
| tier and rate hidden under 700 px | they stay | they fit |
| rows are clickable, one is the main one, they enter with a movement | none of the three | OUT; G |
| the rail is read out | hidden from screen readers | the state beside it says the same |
| **Field** | | |
| labels written on the canvas | DOM text, 12 px or more | A, and section 4 |
| labels may cover each other | they make room, with a hairline to the grain they belong to | A.3 |
| a tracked tile is filled | an outline, in two pieces when it runs on into the next column | the fill is the tier's colour |
| what left the pool fades at once | it stays, and the state says how many wait for the block | F |
| the switch and the state word at the right edge of the head | at the left, and the word has one width | with a longer word the head grew by a line, and on a phone the field then slid out of view and back by itself |
| **Chrome** | | |
| the source chip and the switch stand beside the path | under it from 700 to 890 px, with find in their place | the line in the find box would be cut |

EACH NEW ASSERTION AND THE FAULT THAT TURNED IT RED. Every fault went into a copy, never into the tree: 99 in the model and 136 in the browser one by one, and the build from before each of the last two rounds of fixes for the checks that came with them (marked *). Offline, `verify-mm-model`, §22 to §28, none that stayed green, and the one in §19 that section 3, F changes:

| Assertions | Fault planted in the copy |
|---|---|
| §19 held ids and those that left within 60 s fly once each; one gone for longer does not | it remembers for 30 s |
| §22 inputs, outputs, each tier's rate and block, the tip; a tier past block 8 stays null; unreadable tiers cost only the tiers; what is no count | the tip dropped; `null` read as block 9; unreadable tiers fail the answer; any order of tiers; what is no count reads as `null`; inputs and outputs dropped |
| §23 those that left keep seats and place; the three that stay stand; no shared seat; the end line; nothing waits; the rest around them; the collar; the lower one wins; the words | the place not kept; new ones over the seats that wait; only the seat or only the place minded; the end line drawn; a new object for nothing; past the collar; order of arrival; the words the wrong way round |
| §24 one card or four; places and minutes; bars; notes; no estimate; the four weights; costs; units; USD | by the weight of the pool; minutes for a null place; one tier in block 1 is enough; bars against the rest; the note always there; one word for all; another default; 3,000 for every shape; the cost for the rate; a zero for a small amount |
| §25 groups, order, figures, no model, 10-5-3-2, 50 at a time, folding, tracked rows, find's row, the bar, the fees, the foot, the sentence, the seats, what changed, the button, whose clock | empty groups kept; a skipped row in the block before; rows counted for the model's figure; `block +1` without a model; 10-5-3-3; 100 at a time; every group folds; tracked rows hidden; one row short; a linear bar; rates added up; a part given as the sum (two ways); listed for total; the block's sentence left out; `11st`; only the difference counted; only the new ones named; every clock the node's |
| §26 46 entries; capitals; the gauge; the fixed words; a failed read; the start of an id; several; the next eight; a height by the newer tip or by an old one; one line for a block and for a transaction; answers about something else | thirteen words; no seed phrase at all; words joined by a dash or a comma are none; only some of the joiners split; anything counts as a word; words counted before the address is; three characters; capitals not read; a gauge for a height; the warning cut; `not found` for a failed read; the hash's capitals; many said to be none; seven blocks; the old tip taken for the tip; a weight of zero; any answer taken (two ways); `pcn/wt` for bytes; seats from zero |
| §27 pending to unlocked; a longer lock, by height and by time; nobody asked while it is listed; a late answer; back again; when it is asked for; a list that ran out; 404; the height kept; the newer word; no list; five; weight or bytes; whose clock; the rail; one announcement; a lock for good, by a number past the safe integers or by a height, and long waits in days * | one confirmation short; asked before the block's list is in; asked while listed; counted from the last question only, or from the last list only; the last block renewed as it leaves; any block's height taken; a mined one comes back; `left` kept; asked after 10 s; asked because the list ran out; tracked from its row as if never seen; the lock dropped, cut to ten, or over although it is not; every lock read as a height; a failed read called a 404, or not said; `no block has it yet`; the height dropped; the older word; pending without a list; numbers given twice; `pcn/B` for weight; KB for weight; every clock the node's; eleven ticks; the ticks or the count always out of ten; announced each time; such a lock taken for none, and `~1017209996 min to go` * |
| §28 numbers level with their rows; a storm label's place; five on one spot; no flutter; where a tier joins; nowhere past what is drawn | out of the vessel; past the right edge; labels ignore each other; back at once; by rate only; drawn all the same |

In the browser, `verify-mm-list`, all of it new, every check red at least once, and the two in `verify-mm` §15 that were rewritten:

| Assertions | Fault planted in the copy |
|---|---|
| §1 the note, the place, the share, the cost, the line in the field, no list, the price's age, its failure; four cards that turn into one under the pointer *; four in a row as high as one *; no cost that goes on in a second line with its dot * | each word or figure changed by itself; the line drawn from the floor; the last price kept as if it were new; its failure not said; the line is back with nothing pointed at * |
| §2 groups and figures, the columns, the units, the clock, no pointer cursor, `more`, `fold`, the sentence | the skipped row in the group before; outputs before inputs; `XMR/kB`; the wrong clock; a pointer cursor; the wrong block named; 25 at a time; never folds; no seat in the sentence |
| §3 what grows above it, by up to 420 px, moves no row under the pointer, the finger or the keys, also at the page's end *, and it keeps its rows meanwhile; the page does not scroll by itself for a reader who has gone elsewhere; the pointer passing over does not take the focus from the keys *; still under the pointer and under the focus; the arrow keys; focus by mouse; `t`; leaving it; the change said once; the light in the field; the ages | it holds on although nobody reads it; it never holds; it counts itself held but draws every new list all the same; End stops one short; the focus holds nothing; `t` stops the row; said with every answer; the last row stays lit; the light goes out; every second a new list; only the pointer lights; corrected only when the browser reports the new size; a tap's focus counts for ever, and the browser's own way back is counted twice |
| §4 what is found, and where the arrow keys and the Tab key go, is in view, clear of the site's tab bar, and nothing around the page is scrolled, at three window sizes *; each kind of entry; what is sent, and when; the seed; the warning; `/`; tracked from the answer; a late answer; pasted lines; an old tip; confirmations from the newer tip *; the page's own focus ring * | the box keeps the phrase; the notice gone with a second Enter; asked twice; the answer's age left out; a failed read taken for a 404; sent while typing; the warning hidden until focus; `/` does not select; with a modifier; the lookup forgotten; the group stays shut; the slab not ringed; a found row does not get the focus; no focus after `track`; no `track anyway`; lines joined into one word; the pool's newer tip ignored; the old tip taken for the tip; counted from the older tip *; the site's orange ring * |
| §5 the whole way to unlocked; the rail; no request for it; the ring; one announcement, and it does not stay; an unknown id; five; the three refusals, each in its place and said each time; `stop`; 60 s; a reward's lock; the mean; away from the tab; a list that ran out, and its age; what a row was told goes with the list * | one block behind; one tick more; weight dropped once mined; asked although mined; the ring in another colour; announced each time; it stays; asked every time; KB for bytes; the empty lane says nothing; every refusal in the same place, in the wrong row, once for three, or for good; the focus lost; 90 s; no lock but ten; two minutes for every page; asked when the list ran out or the tab was left; its last block renewed; tracked without its row; no age; the refusal is there again when the list comes back * |
| §6 nothing kept in the address, the title, the history, storage or by the page in the console; a reload forgets it | written to storage; to the address; to the console; the box remembered; the lane asks again |
| §7 five labels in three faces at three widths; the ring; the caret; they follow | the caret 8 px off; labels on each other; the ring too wide; the mark left out; the seat one off; labels stay where they were; the numbers in ink |
| §8 the seats are held, for 13 s and for 55 s; they fly at the block; what is left fades; the rest closes up; held, hidden, off screen | nothing waits, as on the base; 2 s; the end line drawn meanwhile; those that waited do not fly; nothing fades; clusters laid anew; tiles not rebuilt; the block taken for the next one; 50 s |
| §9 one height of the field's head at 22 widths for all of its seven words *, and a word that does not flip while a phone is scrolled past the field *; thirteen states in words; type, contrast, cut text, height of controls; the layout; the Tab key; the columns and the cards at six widths; at 32 widths, a refusal in a row hides whole figures or none *, and the line in the find box is whole * | no note in the table; rows for an empty pool; 11 px; a dark grey; a button of 20 px; the older control at its 18 px; a line past the edge; find under the path; the tiers at 60 %; every row a stop; no ring; the columns and the button as they were before; the unit in one card, or in all, on the wrong line; `149,` left of 149,400 *; the line cut * |
| §10 1,500 rows by mouse and by keyboard; what an answer costs | 100 at a time; rows out of view laid out; every row drawn anew |
| §11 no loop, nothing transforms, no other host, no message, hydration | a loop and a pulse; a shift; a picture from elsewhere and a request of its own; an error; hydrated on `?mm=1` |
| `verify-mm` §15 those that left wait for the block; remembered ones fly and the one that merely left does not | nothing waits; every leaver flies |

- `verify-bundle`: with MM-2's three ceilings this tree is red on exactly those three.
- Not new, and green under every one of these faults: §19's `what the block does not list stays` and `no list, no flight`, both from MM-2 and unchanged.

THE `verify` SKILL, before the commit, on the final build, on made-up answers from a pool that keeps changing:
- 1,440 px, by mouse, address typed: the tiers in all three units; an id typed to the end and nothing sent; a height rings its slab; one above the tip is `not mined yet`; a pending id opens its group and has the focus; an id the node has mined costs one read; an unknown one costs two and says so; an address and twelve words send nothing, and the words are gone from the box. With the pointer in the table no row moved while answers came, and the button brought it up to date. Five tracked, a sixth refused.
- 1,440 px, a block at the real pace: `95 left · waiting for the block`, and the grains stayed until it came, some 13 s later. Then they flew, both tracked ones read `in 3,700,124 · 1 of 10`, their slab was ringed, and there was one read of the block.
- 1,000 px, by keyboard only: `/`, a height, a pending id, Enter, the arrow keys, Home, End, `t`; Tab from the box through every control to one row and its button, each with its ring.
- 390 px, by touch: find, `try one`, open a group, `track`; no sideways scroll. After a tap on `track` the table stays held until a tap elsewhere.
- 390 px by touch, 900 and 1,440 px by keyboard, a sixth one: the refusal is said once, stays over an answer, and goes with a tap elsewhere or a step out of the table.
- The feed cut for 40 s: the last rows stay, with their age. For 200 s: `no pool list for over 150 s`, no row and no zero. The window made small while loading, then wide: laid out again.
- 320 to 1,440 px, what is above the table grows and shrinks by up to 420 px while a row is read, by mouse, finger and keys, also at the page's end: the row moved by 0.8 px at most.
- Long locks: `locked for over 100 years`, `4 of 5,001 · ~7 d to go`.
- `/live/mempool` through the nav at 1,440, 1,000 and 390 px against the base build: the same words, the same picture by hash, the same reads, and none of this page's files loaded.
- Themes `indigo` and `phosphor` at 1,440 and 390 px: the page keeps its own colours, as before.
- Console: nothing but the browser's own lines for lookups that got a 404 (DISCLOSED).
- UNVERIFIED: the live feed, a real phone, a screen reader, Firefox and Safari.

THE PAGE'S SIZES (bytes, Node 22, zlib level 9):

| | before (MM-2) | now | new ceiling |
|---|---|---|---|
| JS raw | 56,003 | 96,585 | 111,073 |
| JS gzip | 19,659 | 33,667 | 38,718 |
| CSS gzip | 3,782 | 6,007 | 6,909 |

AN ANSWER WITH 1,500 ROWS OPEN, in ms, four CPU cores, the longest of 24 answers with nothing opened and of 76 with all open:

| | nothing opened | all 1,500 open |
|---|---|---|
| the longest stretch in which the page cannot draw | 10 | 19 |
| all the work an answer costs | 42 | 83 |
| until the rows are up to date | 17 | 63 |

The first line is the one that slows the field, and it is what `verify-mm-list` §10 holds under 50 ms. The rows are drawn between the field's frames. With other test programs running beside it, 42 ms was seen once.

SECTION 6, on the final tree, one after the other: `npm run typecheck`, `npm run build`, `npm run verify:static`, `npm run verify:bundle` (41 checks), `verify-mm-model` (276), `verify-shards` (24); then `verify-mm` (195), `verify-mm-list` (156), `verify-shell` (96), `verify-motion` (25), `verify-govern` (50), `verify-csp-dom` (35), `verify-hydrate` (29). All 13 exit 0, each at its first run there, nothing skipped.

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
