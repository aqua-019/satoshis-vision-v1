---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-30
branch: claude/gifted-pascal-fzqvwo
base: main
status: done
archived: false
mode: chaos
outcome: "The number of waiting transactions and the block height on the site are right even when one node is wrong, and a new block shows up seconds after it is known, not minutes."
rows: [S-04, S-05, S-06]
invariants: [I-07, I-08, I-09]
row_budget: 3
target: local
approvals: standard
effort: {}
written_by: cowork
owner: claude-code
---

# HANDOFF — chaos: no single node decides, and a new block is never late

Base: `origin/main` at `1befb3e` (`1befb3e5e928619d77a2e094504821b202d132cf`, the #261 merge). `git fetch origin`; if `origin/main` is anything else, STOP and report. Put the session's assigned branch there and write this file to `handoffs/HANDOFF-XMRIRISH-20261222-30.md`. The pull request goes into `main`.

Aqua gives the session one more file beside this one: the **private annex**. It holds the exact cases of S-04 and L2's simulator. Read it before starting. It never goes into the repo. If it is missing, STOP and ask Aqua for it.

One writing worker is enough. Order: S-06 (one line on the page), S-05 (one function), S-04 (the pool read).

## 1 · GOAL

- What the site calls the whole mempool is what a second node counts as well. Where nodes disagree and nobody can tell, the page says it has a part.
- The height the site shows and works from is one that two nodes give.
- A new block is on the page at the next height check after a node lists it.

## 2 · CONTEXT

Measured by L2 on 22 Dec on `41ce862`, whose `app/` and `api/` are the base's, with simulated nodes on a virtual clock. No real node was touched. Re-measure a line number before relying on it.

### S-04 · the pool read believes the first node that answers

This is the follow-up row that S-01 was promised in #260. It turned out wider than the case found there: it also concerns an ordinary pool on an ordinary day. In L2's simulation one of six nodes, at random, does not tell the truth; the others are a random mix of fast, slow, restricted and dead ones. Three seeds, 540 reads a point.

| Pool | Wrong total called whole, base | L2's trial | No list with honest nodes, base | L2's trial |
|---|---|---|---|---|
| Light | 193 | 0 | 8 | 7 |
| Light, a block during the read | 104 | 0 | 1 | 2 |
| Heavy | 305 | 0 | 39 | 38 |
| Heavy, a block during the read | 228 | 0 | 29 | 29 |

With honest nodes the trial asked 2.5 pool questions a read where the base asks 2.4 (light), 8.7 for 8.3 (heavy), and pulled 1 % more data.

**One layout that works, tried by L2** (about 85 lines, all in `api/xmr.js`; the batches of #260 stay as they are):
- The pool statistics are asked of a node other than the first one asked for the list. That is the same number of requests as today, and it is a second opinion on the size.
- Two sizes agree within 20 % or within 10, whichever is more. If they agree, the list stands. If not, more nodes are asked for their size, one at a time: the statistics, or `tx_pool_size` from `get_info` when a node answers the first question with an error. A list that two others contradict is set aside and the next node's is read.
- The same test is made on the result of the batches: what was read plus what was left unread, against the second node. The first test of an ids list runs beside the first batch, so that slow nodes lose no time to it.
- A size question gets 2.5 s, not 8. A dead node otherwise uses up the budget.
- When the time is up or nobody agrees, the list is a part (`pool_complete: false`), with the size that two nodes give as the total if there is one.
- A node whose batches made a contradicted list is asked last for the rest of the read.

It is a guide, not an instruction. It is also not finished: three rules from #260 are red on it (see PINS).

### S-05 · one height is enough to mislead the site

`getVerifiedTipInfo` (`api/xmr.js:198`) asks two nodes, and when they differ by more than two blocks it takes the higher one. Four simulated nodes, how far the answer is off:

| Nodes say | Base | L2's trial | Questions, base | Trial |
|---|---|---|---|---|
| all the same | 0 | 0 | 2 | 2 |
| first or second 1,000 too high | +1,000 | 0 | 2 | 3 |
| first or second 1,000 too low | 0 | 0 | 2 | 3 |
| first one 5 behind | 0 | 0 | 2 | 3 |
| two wrong ones that differ | +2,000 | 0 | 2 | 4 |
| two wrong ones that agree | +1,000 | +1,000 | 2 | 2 |
| only two answer, one too high | +1,000 | +1,000 | 2 | 4 |

The same height is the end of the range that `/api/xmr/blocks` asks for. One node that is 3 too high is enough: the block list comes back with 0 of 100 blocks. In the trial it has all 100.

**One layout that works:** ask on until two nodes agree within two blocks and take that one. With exactly two answers that differ, the higher one, as today. With three or more answers and no two alike, no height (`null`, as today when no node answers). No existing assertion went red.

### S-06 · a new block can stay off the page for five minutes

`chainTick` (`app/src/data/xmrirish-feed.ts:259-303`) pulls the block list once per change of height and then counts that height as handled, also when the list it got does not hold the new block yet. That happens: the list is cached for 15 s and served stale for 30 s more, the height for 10 s and 30 s, and the two can come from different nodes. The next pull is due at the next change of height or after `FULL_REFRESH_FLOOR_MS`, five minutes.

Reproduced on the built site: one list without the new block, then lists with it. Base: not shown in 12 s, in which the height was checked 30 times. With the fix: shown after 1.1 s.

**The fix is one condition:** the height counts as handled only when the newest block of the list is at that height or above. `/api/xmr/blocks` is sorted newest first, and its newest height equals `/api/xmr/tip` on production. Comparing with one less lets the fault through; L2 tried it. As short an expression as this keeps every size ceiling:

```ts
if (tipHeight !== null && (blocks as { height: number }[] | null)?.[0]?.height! >= tipHeight) lastTip.current = tipHeight;
```

## 3 · SCOPE

**IN**

**A. The ledger.** Add these lines to `handoffs/PLANNING-LEDGER.md`:

```
- I-07 · 2026-12-22 · A pool is called whole only when no two other nodes contradict its size. While a second node answers, a size that nobody confirms is marked as a part · source Aqua, 2026-12-22
- I-08 · 2026-12-22 · While three nodes answer and two agree, a height the site shows or works from is one that two nodes give, within two blocks · source Aqua, 2026-12-22
- I-09 · 2026-12-22 · A new block is on the page at the first height check after the block list holds it · source Aqua, 2026-12-22
```

**B. The rows.** Add these three to `handoffs/SCENARIOS.md`.

```
### S-04 · One node is wrong about the pool
- status: UNRUN
- invariants: I-07, I-04
- failing side: fails on main at 1befb3e. With one of six simulated nodes wrong, 193 of 540 reads of a light pool and 305 of 540 of a heavy one give a wrong total and call it whole
- break: readPool against six simulated nodes on a virtual clock, a random mix of fast, slow, restricted and dead ones, one of them wrong about the pool. Three fixed seeds, 60 sets of nodes each, three reads a set. Then the fixed cases of the follow-up to S-01
- target: local
- reach route: verify skill -> /live/mempool and the footer, on the built site with that answer behind /api/xmr/*
- widths and languages: 390 and 1440 px; English, the only language
- numbers: reads that call a wrong total whole, of 540 a point. Light, light with a block, heavy, heavy with a block. Now: 193, 104, 305, 228. Pass: 0 at each. With honest nodes, reads with no list: now 77 of 2,160 over the four points. Pass: no more than 77, and no read over 13 s
- pins: verify-tx-parse.mjs L and S cases (who is asked, in what order) · verify-queue.mjs Q23 and X3 (the answer's fields, and one read for all shapes) · verify-record.mjs K9b (no sample of a part)

### S-05 · One node is wrong about the height
- status: UNRUN
- invariants: I-08
- failing side: fails on main at 1befb3e. One node 1,000 blocks too high moves the site's height by 1,000, and one that is 3 too high empties the block list
- break: getVerifiedTipInfo, then /api/xmr/tip and /api/xmr/blocks, against four simulated nodes of which one is 3 or 1,000 too high, 1,000 too low or 5 behind, asked first or second
- target: local
- reach route: verify skill -> /live/mempool, /live/network and the footer, on the built site with those answers behind /api/xmr/*
- widths and languages: 390 and 1440 px; English, the only language
- numbers: how far the height is off, and how many of 100 blocks are listed. Now: +1,000 and 0. Pass: 0 and 100, with at most one more question when one node is wrong and none when all agree
- pins: verify-tx-parse.mjs, the four height cross-check cases (two nodes only: the higher one, one height-mismatch line) · verify-record.mjs K17 (the jump guard)

### S-06 · The block list is behind the height
- status: UNRUN
- invariants: I-09
- failing side: fails on main at 1befb3e. After one list without the new block the page does not ask again for up to five minutes
- break: the built site with a height that moves by one, and a block list that holds the new block only from the second request on, then only from the fifth
- target: local
- reach route: verify skill -> /live/mempool and /live/network
- widths and languages: 390 and 1440 px; English, the only language
- numbers: height checks between the list holding the new block and the page showing it. Now: more than 30. Pass: 1. With a list that never holds it: at most one pull a check, and no feed marked as failed
- pins: verify-tiers.mjs and verify-tiers-dom.mjs (a still height costs no pull) · verify-stream.mjs phase B (one render a pull)
```

**C. The fixes,** each from the session's own menu.

**D. One field for the V7 page.** `/api/xmr/mempool/queue` gets `tip_height`: the height of the newest block at the time of this read, from the `get_info` that `readPool` already asks for, minus one, or `null`. The V7 page needs it to know that a block took the transactions that just left, before the block itself arrives. It is a hint for the drawing and is never printed as the chain's height. No new request. L2 tried it: `verify-queue` stayed green unedited.

**E. Lasting tests.** S-04 and S-05 in `verify-tx-parse.mjs`, `tip_height` in `verify-queue.mjs`, S-06 in `verify-tiers.mjs` or `verify-tiers-dom.mjs`. No new gate file. The gate must not wait on a real clock.

**F. Closing S-01.** When S-04 is EXECUTED, set S-01's status line to `RULED · 2026-12-22 · Aqua accepted the open case as a known limit; S-04 closes it`. In `handoffs/HANDOFF-XMRIRISH-20261222-29.md`, change text in two places only:
- Section 7, DECISIONS 8 to 11: replace each quoted answer after `DECIDED-IN-SESSION:` by what was ruled, its limit and the date. The entries already say it in the sentences around the quote.
- Section 8: add `L2 RESOLUTION · round 1`, `VERIFY: MATCHES §7`, `ANSWERS: S-01, the open case is accepted as a known limit and gets its own row, S-04 (Aqua, 2026-12-22). Next status RULED.`, `NEXT: done.`

**G. The words in the code** that describe the old rules: the note above `getVerifiedTipInfo`, the head of `readPool`, the notes on `poolComplete` and `hashesTotal`, the comment above `chainTick`'s bookkeeping, and the field list of the queue.

**OUT:** the 8 MB cap, the 12 s budget, the 1,000-id limit · how batches are sized and halved · how long an answer is cached, and any limit on the data of one read (the next handoff) · the recorder's guards · choosing or ranking the public nodes · the fee floors · the nine older mempool views · the V7 page and `v7` · `vercel.json`.

**KNOWN LIMITS,** for the pull request:
- Two nodes that are wrong in the same way at the same time can still mislead the site. So can one, while no more than one other node answers.
- A size that is off by less than 20 %, or by 10 or fewer, is not noticed. Honest nodes differ by that much.
- When nodes disagree, a read costs more small questions, and sometimes another node's list. Some reads that gave a wrong total before now give a part, or no list, and the next read tries again.

**CITES:** I-04, I-05, I-06, I-07, I-08, I-09, R-01, R-02, R-03, R-04, R-07, R-08.

**PINS:** every existing assertion, with these exceptions.

*S-04.* `verify-tx-parse.mjs` gives its simulated nodes statistics of 150 transactions whatever list they serve (the default of `pool()`). Under the new rule that is a node contradicting the list. Make the default follow the list first; on the base that changes no result. With it, L2's trial had ten red:
- The warm follow-up in one hop, L32d, L32h, L32i, L33, L35 and L37: the case's own statistics contradict its list, or it counts calls. The fixture may change, the claim may not.
- **S5, S7b and S10 must hold as they are.** They pin what Aqua approved for #260: batches do not wait for late statistics, the next list starts at the size learned, and a list that no other node can replace keeps all of the time.
- `verify-bounded.mjs` counts how often the fallback cap is named in `api/`. L2's trial left it green.

*S-06.* `verify-stream.mjs` moves the height but always serves the same block list, so its phase B goes red (13 pulls for 3). Its stub must serve a list that ends at the height it reports. The two assertions stay. Green unedited with the fix: `verify-tiers`, `verify-tiers-dom`, `verify-allreal-dom`, `verify-failure`, `verify-resilience`, `verify-tracking`, `verify-memstats`, `verify-memdetail`, `verify-feedstatus`, `verify-glide`.

List every edited assertion or stub in section 7 with its old and new value.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- **Push once, when the work is finished.** Until then nothing about S-04 or S-05 leaves the session: no early branch, no draft, no comment. If one of the two ends unfixed, its row, its numbers and its part of section 2 stay out of what is pushed, and the session tells Aqua in the chat instead.
- The annex, its file name and its cases by name stay out of the repo, the commits and the pull request. The lasting tests may of course contain the cases: they ship with the fix.
- Push the branch and open the draft only with every local gate green and no open question. A row that is WAITING does not hold it back: the title then starts with `PARTIAL:`.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**Allowed by this brief, on the ask-first list otherwise.** Aqua releases it with the brief.

- When the size of a list is contradicted or not confirmed: small questions (`/get_transaction_pool_stats`, `get_info`) to other nodes, each node at most once a read for each of the two, and the next node's list, inside the same 12 s.
- When two heights differ by more than two blocks: `get_info` from the next nodes until two agree.
- When the block list is behind the height: one pull of the list and of the network figures per height check, until it has caught up.

**Asks first, added for this handoff.**

- With honest nodes and no block in between: any request more than the base makes for the same pool, apart from size questions, and more than 2 % more data over the four points of S-04.
- Anything that asks more nodes or pulls more bytes than the list above.

**For this change.**

- No real node and no real store in a test or a trial.
- Size ceilings: none should be crossed. `/operate/node` is at its limit to the byte with L2's fix (93,250 of 93,250) and `/future/protocol` has 7 bytes left. A new version label can move a route by up to 16. If one of those two goes over, raise that one alone to the next multiple of 250 that leaves at least 100 bytes, with the measured comment, and say so in DISCLOSED. Any other raise: STOP and report.
- **Two known reds in CI that are not yours.** (a) A shard that fails at "Install Chromium", before any gate ran. (b) `verify-memdetail` on `main` can read `{}` on a slow runner. For either, re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] All three rows were seen to fail on the base before the first fix, with the numbers in section 7. Fails when: a row is fixed without its red run.
- [x] S-04: at each of the four points no read of 540 calls a wrong total whole. Fails when: 193, 104, 305 or 228 do, as on the base.
- [x] S-04, the fixed cases of the annex: none gives a wrong total as whole. Fails when: a case that is wrong on the base still is.
- [x] S-04, honest nodes: over the four points no more than 77 of 2,160 reads have no list, none is over 13 s, and an ordinary pool costs the base's calls, one for one, in number. Fails when: slow or dead nodes use up the time with size questions.
- [x] S-04, page: with a pool of 170 and one wrong node behind the built site, `/live/mempool` and the footer read 170 at 1440 and 390 px. Fails when: they read 2, as on the base.
- [x] S-05: every line of the table in section 2 reads as in the trial's column, and `/api/xmr/blocks` lists 100 blocks with one node 3 or 1,000 too high. Fails when: the height is off by 1,000 or the list is empty.
- [x] S-05: when all nodes agree the calls are the base's, one for one, and the recorder's gate is green unedited. Fails when: a third node is asked for nothing.
- [x] S-06: the new block is on the page at the first height check after the list holds it, for a list that is one and four requests behind. Fails when: it is not there after 30 checks, as on the base.
- [x] S-06: a still height still costs no pull, and a list that never catches up costs at most one pull a check and marks no feed as failed. Fails when: `verify-tiers-dom` is red.
- [x] `tip_height` is on the queue answer as an integer or `null`, with no extra request. Fails when: the queue route's call list differs from `/mempool`'s.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value. Fails when: an assertion outside PINS' exceptions changed.
- [x] The section 6 commands exit 0.
- [x] The `verify` skill was run on the reach routes, with the steps in section 7.
- [x] Re-judged in a fresh context by `director-quality`, because this is node code. No finding of Medium or higher is left.
- [x] Every cited row has a status in section 7 and in `handoffs/SCENARIOS.md`, the three ledger lines are in, S-01 is closed as in F, and the title starts with `PARTIAL:` unless all three rows are EXECUTED.
- [ ] Section 7 is filled, the LOG line is in and CI is green on the last commit of the pull request into `main`, opened as a draft before the stamp commit, with Known limits in its text.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-tiers-dom.mjs
node verify-stream.mjs
node verify-memstats.mjs
node verify-coldboot-live.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE. All three rows fail on the base and pass here. S-01 is closed by S-04.
MODEL: the lead and `director-quality`, each on the model pinned for its seat in CLAUDE.md's lineup. No other seat was called.
EFFORT: `director-quality` as pinned in its agent file, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 16 boxes, 1 open: a green CI on the commit that holds this report cannot be ticked in that commit. The pull request carries the result.
REVIEW: `director-quality` · fresh context yes · three rounds. Round 1: FAIL, 1 High, 3 Medium, 5 Low. Round 2: PASS, 3 new Low. Round 3, only on what changed since: PASS, 1 new Low. Each of the four above Low was reproduced, fixed and shown to pass on the same check · open: nothing of Medium or higher · Low: fixed or in DISCLOSED · not reproduced 0. It wrote its own probes and ran 100 broken copies of the code. It confirms that no older assertion changed its claim.
SCENARIO-STATUS: S-04 EXECUTED · S-05 EXECUTED · S-06 EXECUTED, 3 of 3. S-01 RULED. WAITING 0. NOT CONVERGING 0.
LOOP LOG:

*Red runs, all three on the base (`1befb3e`), before the first fix. The merged code ran unedited over simulated nodes. No real node, no real store.*

S-04, base. 540 reads a point: three seeds, 60 sets of six nodes, three reads a set, virtual clock. "Calls" counts every request to a node.

| Pool | One of six wrong: wrong total called whole | a part | no list | MB a read | Calls a read | All honest: wrong called whole | a part | no list | MB a read | Calls a read |
|---|---|---|---|---|---|---|---|---|---|---|
| Light | 193 | 0 | 2 | 1.15 | 4.32 | 0 | 0 | 8 | 1.59 | 4.49 |
| Light, a block during the read | 104 | 0 | 2 | 1.20 | 4.37 | 0 | 0 | 1 | 1.46 | 4.40 |
| Heavy | 305 | 47, of which 21 with a wrong total | 22 | 7.89 | 9.17 | 0 | 55 | 39 | 18.76 | 10.50 |
| Heavy, a block during the read | 228 | 32, of which 13 with a wrong total | 13 | 6.76 | 7.62 | 0 | 42 | 29 | 15.82 | 9.77 |

No read took longer than 13 s. The page on the base's built site, with 170 waiting and one node that lists 2: `/live/mempool` and the footer read 2, at 1440 and at 390 px. With honest nodes they read 170.

S-05, base. Four simulated nodes.

| Nodes say | Off by | Questions |
|---|---|---|
| all the same | 0 | 2 |
| first or second 1,000 too high | +1,000 | 2 |
| first or second 1,000 too low | 0 | 2 |
| first one 5 behind | 0 | 2 |
| two wrong ones that differ | +2,000 | 2 |
| two wrong ones that agree | +1,000 | 2 |
| only two answer, one too high | +1,000 | 2 |

Through the real handler: with one node 3 too high, and with one 1,000 too high, `/api/xmr/blocks` lists 0 of 100 blocks.

S-06, base's built site, height check every 400 ms. The height moves by one and the block list follows one or four requests late.

| Page and width | List behind by | On the page | Height checks | List pulls |
|---|---|---|---|---|
| `/live/network`, 1440 | 1 | not in 12 s | 25 | 1 |
| `/live/mempool`, 390 | 1 | not in 12 s | 26 | 1 |
| `/live/network`, 390 | 4 | not in 12 s | 25 | 1 |
| `/live/mempool`, 1440 | 4 | not in 12 s | 26 | 1 |

The final node tests against the base's code: 36 of the 41 new S-04 and S-05 assertions fail and no older one does. The five that pass are guards (S-04f, i, u, z2 and S-05a). Each of them failed on a broken copy.

*Iterations. Times are UTC, 2026-12-22.*

`S-06 · r1/3 · fp I-09/late block list/app xmrirish-feed chainTick · not on the page after 25 checks -> on the page after 1 check, for a list 1 and 4 requests behind; a list that never catches up: 1 pull a check · menu A the height counts as handled once the list holds its block (rec, UNDO) · B a shorter cache for the list (ASK, out of scope) · C the list's own height in its answer (UNDO) · chose A · EXECUTED · 16:14`

S-06, after. Same site, same steps.

| Page and width | List behind by | On the page after | Checks after the list holds it | Pulls |
|---|---|---|---|---|
| `/live/network`, 1440 | 1 | 0.9 s | 1 | 2 |
| `/live/mempool`, 390 | 1 | 0.8 s | 1 | 2 |
| `/live/network`, 390 | 4 | 2.3 s | 1 | 5 |
| `/live/mempool`, 1440 | 4 | 2.2 s | 1 | 5 |

A list that never holds the block: 12 pulls for 12 checks, and no feed marked as failed.

`S-05 · r1/3 · fp I-08/one node sets the height/api xmr.js getVerifiedTipInfo · off by 1,000 and 0 of 100 blocks listed -> 0 and 100, with 3 questions when one node is wrong and 2 when all agree · menu A ask on until two nodes agree within two blocks (rec, UNDO) · B always ask three and take the middle one (ASK, one more question every time) · C judge by the last height seen in this process (UNDO, blind after a cold start) · chose A · ROUND 1 OF 3: the review found one Medium · 18:07`

`S-05 · r2/3 · same fp · one wrong node beside two silent ones: 1,000 off -> 0 · still A, with a turn of 2.5 s for a silent node once there is a height, and no height while a node is unasked (UNDO) · review PASS · EXECUTED · 19:11`

S-05, after. Same nodes.

| Nodes say | Off by | Questions |
|---|---|---|
| all the same | 0 | 2 |
| first or second 1,000 too high | 0 | 3 |
| first or second 1,000 too low | 0 | 3 |
| first one 5 behind | 0 | 3 |
| two wrong ones that differ | 0 | 4 |
| two wrong ones that agree | +1,000 | 2 |
| only two answer, one too high | +1,000 | 4 |

The last two are the limits the brief names. Through the real handler, with one node 3 or 1,000 too high: `/api/xmr/tip` is right and `/api/xmr/blocks` lists 100 of 100.

`S-04 · r1/3 · fp I-07/one node sets the total/api xmr.js readPool · wrong total called whole, of 540 a point: 193, 104, 305, 228 -> 0, 0, 0, 0 · menu A a second opinion on the size of every list, and more only when it differs (rec, UNDO) · B always read two lists (ASK, twice the data) · C believe the statistics over the list (UNDO, one node still decides) · chose A · ROUND 1 OF 3: the review found one High and two Medium in cases the four points do not hold · 18:07`

`S-04 · r2/3 · same fp · all three fixed, each with a test that fails without the fix; the four points again: 0, 0, 0, 0 · still A (UNDO) · review PASS, one slow case left · ROUND 2 OF 3 · 19:11`

`S-04 · r3/3 · same fp · first node restricted and four silent: 6.2 s a read -> 2.7 s; the four points again: 0, 0, 0, 0, and honest reads with no list 77 -> 67 of 2,160 · still A, only the order of the size questions changed (UNDO) · review PASS · EXECUTED · 19:34`

S-04, after. Same nodes, same clock.

| Pool | One of six wrong: wrong total called whole | a part | no list | MB a read | Calls a read | All honest: wrong called whole | a part | no list | MB a read | Calls a read |
|---|---|---|---|---|---|---|---|---|---|---|
| Light | 0 | 6 | 1 | 1.92 | 5.75 | 0 | 0 | 3 | 1.61 | 4.85 |
| Light, a block during the read | 0 | 1 | 0 | 1.62 | 5.61 | 0 | 1 | 1 | 1.49 | 4.85 |
| Heavy | 0 | 89 | 18 | 20.18 | 13.91 | 0 | 53 | 39 | 18.82 | 11.32 |
| Heavy, a block during the read | 0 | 74 | 1 | 16.54 | 12.73 | 0 | 48 | 24 | 16.31 | 11.03 |

Every part above carries a right total. No read took longer than 13 s. The fixed cases of the follow-up to S-01: none gives a wrong total as whole.

*Questions and data a read with honest nodes, before -> after.*

| Pool | Lists, ids and batches | Pool statistics | `get_info` | Fee estimate | MB | Mean time |
|---|---|---|---|---|---|---|
| Light | 1.24 -> 1.24 | 1.14 -> 1.38 | 1.06 -> 1.17 | 1.06 -> 1.06 | 1.59 -> 1.61 | 1.08 -> 1.17 s |
| Light, a block during the read | 1.22 -> 1.29 | 1.12 -> 1.39 | 1.03 -> 1.14 | 1.03 -> 1.03 | 1.46 -> 1.49 | 0.86 -> 1.01 s |
| Heavy | 7.21 -> 7.20 | 1.15 -> 1.78 | 1.07 -> 1.27 | 1.07 -> 1.06 | 18.76 -> 18.82 | 5.97 -> 6.05 s |
| Heavy, a block during the read | 6.59 -> 6.85 | 1.12 -> 1.89 | 1.03 -> 1.26 | 1.03 -> 1.03 | 15.82 -> 16.31 | 5.28 -> 5.43 s |

- Over the four points: 77 -> 67 of 2,160 reads with no list, and 20,320 -> 20,642 MB, 1.6 % more. The brief's line is 2 %.
- An ordinary pool, all nodes up: the base's four calls, one for one. The size question goes to another node than the first one asked for the list.
- Honest nodes and no block, apart from size questions: 1,058 of 1,080 reads make the same number of requests or fewer, 22 make more. In 12 of those the base ended with no list or a part. In the other 10 another node was asked first, because the marks of nodes that failed run out at another moment; those 10 make 12 requests more and pull 16.9 MB less. L2's trial has 12 reads with more.
- Five further seeds, all four points: 0 of 7,194 reads give a wrong total as whole. With honest nodes 137 -> 132 of 3,600 have no list, for 1.1 % more data.

*The `verify` skill on the reach routes. The built site with the real `api/xmr.js` behind `/api/xmr/*`, talking to simulated nodes. "Base" is the base's page with the base's code.*

| Behind the site | Page and width | Base | Now |
|---|---|---|---|
| 170 waiting, all nodes honest | `/live/mempool` and the footer, 1440 and 390 | 170 | 170 |
| 170 waiting, one node wrong about it | the same | 2 | 170 |
| 170 waiting, only two nodes answer and differ | the same | "2 txs", 3 KB, an oldest and a median; footer 2 | "2, a part", dashes for weight, oldest, median and the next block's transactions; footer a dash |
| one node 3 blocks too high | `/live/mempool`, `/live/network` and the footer, 1440, 768 and 390 | 3,833,203 or still a dash, no block listed | 3,833,200, blocks listed |
| one node 1,000 blocks too high | the same | 3,834,200 or still a dash, no block listed | 3,833,200, blocks listed |

- `/live/mempool` and `/live/network` by typed address, 390, 768 and 1440, `classic`: as in the table. Console: only the 501 of the endpoints this local site does not have, as on the base.
- `/live/mempool` at 390 and 1440, `indigo` and `phosphor`, with one wrong node and with two that differ: the same words, readable in both.
- Home, command palette, `/live/mempool`, 1440: the same.
- The feed cut while the page is open: the numbers stay, and "STALE · reconnecting" comes 8 to 11 s later, as on the base.
- Every node down, both pages, 390 and 1440: dashes and no number, as on the base.
- The start screen on a first visit, 390 and 1440, with an unknown total: "— tx" in its list, its log and its tile.
- All ten mempool views, 1440, with an unknown total: no error, and no `NaN`, `null` or `undefined` on the page.
- The routes called directly, with honest nodes, one wrong one, two that differ and all down: 200 for `/mempool`, `/mempool/queue`, `/tip` and `/blocks`, 404 for an unknown one, 400 for a bad transaction id. As on the base, but for the fields this work changes.
- S-06, watched live: the table "S-06, after".
- Motion: nothing that moves was changed, so it was not looked at.
- UNVERIFIED: the branch preview, because it asks real nodes, which the brief rules out for this work. The shots are kept outside the repo.

*New assertions and what failed each. Every broken copy lives outside the repo; the branch was never mutated.*

| Gate | New assertion | Seen to fail on |
|---|---|---|
| verify-tx-parse S-05a | four nodes that agree: two questions | a third node asked although two agree |
| S-05b | one node 3 or 1,000 too high, 5 behind or 1,000 too low, first or second: right after one more question | the base; a tolerance of 3 |
| S-05c | one `height-mismatch` line names every height, and no node is marked for it | the base; no line; the first node marked |
| S-05d, e | two wrong ones that differ do not win; with the other two a block apart, 3 ahead or behind is still the odd one out | the base; the higher of three; the first match in place of the nearest; the lower one of a pair |
| S-05f | only two answer and differ: the higher one; only one: that one | the base; one answer not taken |
| S-05g | four answers and no two alike: no height | the base; the highest one taken anyway |
| S-05h | `/api/xmr/tip` and `/api/xmr/blocks` with one node 3 or 1,000 too high: right, and 100 blocks | the base; a tolerance of 3 |
| S-05i | no two alike: every node is asked once, not once a retry | the base; a retry on disagreement |
| S-05j, k | silent or slow nodes do not make a wrong height win; each is marked once, and nothing is left running | the base; no turn, so 6 s for each; an answer after its turn thrown away; no mark; open questions not cut |
| S-05l, m | one answer is no height while a node is unasked, and is one when all others are silent | the base; the first taken without the rest; the second not taken; a node marked twice |
| S-04a | honest nodes: the pool, whole, for four calls, and the size question goes elsewhere | the base; the question sent to the first node asked for the list; one more opinion always; the statistics asked for twice |
| S-04b | one node lists 2, none, or 1,000 of its own: the pool, whole, from the next one | the base; the first answer believed; one node against it is enough |
| S-04c, d | batches answered falsely, with and without statistics from any node | the base; batches not judged; the same node asked for the next batches |
| S-04e | one wrong node in any of five places, 160 cases: always a list, whole or a part of the right total | the base; batches not judged; one node against it is enough |
| S-04f | in none of them a node is asked twice for its statistics, or more than once for `get_info` beside the read's own | the statistics asked for twice; `get_info` asked for twice |
| S-04g | two answer and differ: a part with no total, nothing is worked out from it, cached like any list | the base; doubt not marked; the list's own count as the total; the statistics of any node; cached as a failure |
| S-04h | the only list is contradicted by two: a part, with their size as the total | the base; doubt not marked |
| S-04i | no other node answers: the list stands | an earlier version of this fix, see DISCLOSED |
| S-04j | silent nodes cost 2.5 s, and 6 s more when no other node answers at all; who had its turn is marked down, who was asked just before the end is not; nothing is left on its way | the base; a wait of 5 s; one node at a time; no mark; every open question marked; open questions not cut |
| S-04k | an empty pool is read as empty, whatever one node says | the base; the missing field never believed; always believed |
| S-04l | the pool's weight comes from a node that holds as many as the list | the base; the weight taken from any node |
| S-04m | a list in doubt does not change when a transaction was first seen | the base; sightings noted from it |
| S-04n | an answer clears the mark a node had when it was asked, not one it got since | the base; every mark cleared; none cleared |
| S-04o | each transaction once, and an odd row does not end the read | the base; repeats kept; rows without an id counted; the guard for a `tx_json` of null taken out |
| S-04p, q | slow answers, or a time that runs out, do not make a wrong list the pool | the base; the last turn as short as the others; silence before its turn taken as absence |
| S-04r | a node that has just been silent is not the next one asked for its list, for whole lists and for ids | the old order, once for each of the two |
| S-04s | a node whose batches made a list shorter does not vouch for it | the base; only the node that listed the ids left out |
| S-04t | contradicted when off by more than a fifth and by more than 10: 135 and 136 of 170, 34 and 35 of 45 | the base; 19 % and 25 %; 9 and 11 |
| S-04u | statistics that count none but weigh something say nothing | the check taken out |
| S-04v | of two lists set aside the one nearest to what two nodes hold is given | the base; the longest one given |
| S-04w | a list that a block has overtaken has a total when another node counted as many, else none | the base; the verdict on its ids ignored, both ways |
| S-04x | a list of 1,000 ids that others contradict is left after the batch that is running, whatever its batches give | the base; the verdict not looked at between batches |
| S-04y | a node is marked once for a question it does not answer, and not when `get_info` answers instead | the base; no mark; marked for its statistics alone; marked again after its turn |
| S-04z | once another node has answered, the last ones have 2.5 s and no more | the base; the last turn always 6 s |
| S-04z2 | a node that is up is asked for its size before those that are down, and beside them once one was silent | the code before the third review round; "up first" taken out |
| S-04z3 | where two and two agree, the two that answered last give the size | the base; the older two taken |
| verify-queue X8 | `tip_height`: height minus one from the read's own `get_info`, or `null`; `/mempool` has no such field; the same calls as `/mempool` | the height itself; 0 taken as a height; text taken as a height; `null` when the list failed; a `get_info` of its own |
| verify-tiers-dom E, 9 assertions | the list is asked for again at the first check after it holds the block; on the page after one pull a check; then no pull; a list that never holds it costs one pull a check, marks nothing as failed and adds one hashrate sample | the base (7); height minus one (7); a height never handled (3); two pulls a check (3); the pull marked as failed (1); one sample a pull (1) |
| verify-memstats 7i, 13 assertions | a list in doubt reads "a part" or a dash on every page, at 390 and 1440 px, is no sample in the session chart, and the next whole list reads in full | the base's page; the listed rows as the count (8); the word left out of the strip, its one-line form, the list head, the caption (1 each); the sample taken (1); a doubt that never ends (2) |

The order of the size questions also holds up S7b, an older assertion: it goes red when the node whose list is read next is asked for its size before the others.

*Edited assertions and stubs. No assertion changed its claim; what changed is what the simulated nodes say.*

| Where | Old | New |
|---|---|---|
| verify-tx-parse, `pool()` default statistics | 150 transactions, 225,000 bytes, whatever the list | the list that node serves: its count, 1,500 bytes each |
| "failover reaches node with real txs", and the warm follow-up in one hop | statistics of 185 transactions for a list of 1 | 1 transaction; weight, fees and oldest as they were |
| L32d | the default | 150 transactions of 20,000 bytes, as its list |
| L32h | the default, on both pools | no statistics |
| L32i | the default | 125 transactions, as its list |
| L33, L35 and L37; L34 reads the same answers | 7 transactions, 4,000,000 bytes, for 300, 1,001, 2,500 or 1,000 listed | 7 fewer than listed; weight and fees as they were |
| verify-stream, the stub | `/blocks`: always the same 40 blocks, newest `H`; the height starts at `H - 1` | 40 blocks that end at the height the stub reports; it starts at `H - 4` |
| verify-tiers-dom, the stub | `setup({ count })` | takes the tiers, the height, the network figures and the list as well; the old answers are the defaults |

S5, S7b and S10 hold as they were, and so does every other gate named in PINS. On the base's code all 217 older checks of verify-tx-parse are green with the edited statistics, so they change no old result.

DECISIONS:
None waits for Aqua. Choices the brief left open:
1. S-04: a list in doubt has a total only where two nodes agree on one. Without that `tx_count` and every other total is `null`. The page then says "a part" or shows a dash, wherever it prints the count.
2. S-04: nothing is worked out from a list in doubt: no tiers, median, next block or oldest, no sample, no snapshot, and no first-seen time. It is cached as long as any other list.
3. S-04: the pool's weight and fees come only from a node that holds as many transactions as the list. Without one the weight is a dash.
4. S-04: a size question has 2.5 s, as the brief says, and then the next node is asked. When nobody is left to ask and no other node has said anything, the last ones have 6 s. With 2.5 s there as well, a few slow nodes make the first one's list the pool.
5. S-04: a node that lets a size question go unanswered is marked as down, as it is for any other call. One that was asked just before the read ended is not. An answer clears only the mark a node had when it was asked, because an answer to a small question must not clear a mark it got meanwhile for its list.
6. S-05: once there is a height, a node has 2.5 s before the next one is asked beside it. Its answer still counts when it comes. Without this, one wrong node and two silent ones use up the time.
7. S-04, page: the strip of `/live/mempool` says "a part" where it said "txs", or "of the mempool" where it is one line, and Classic's list says "a part of the tx in mempool". The page had no word for a list in doubt.
8. The two size ceilings the brief allows, see DISCLOSED.
LEDGER-LINE: I-07, I-08 and I-09 are in the ledger, as the brief gives them. No others proposed.
INFERRED: 0 corrected.
- "Each node at most once a read for each of the two" is about the size questions. The read's own `get_info`, which the base asks as well, is not counted in it.
- "An ordinary pool costs the base's calls, one for one, in number": the statistics question may go to another node than on the base.
- "The first height check after the list holds it" is the first check that comes after an answer in which the list has the block.
- "Until it has caught up" is about the block list. See the last S-06 line in DISCLOSED for the network figures.
SCOPE SWEEP: `api/xmr.js` · two gates in `api/_tests/` · three gates in `app/` and the two ceilings in `app/verify-bundle.mjs` · in `app/src` the feed (one condition), the map and two types, the strip and Classic's list head, the session chart and a caption on `/live/network`, the count on the start screen · the ledger, the rows, -29 and this file · in the stamp commit `app/src/data/siteVersion.ts` and `handoffs/LOG.md`. One new field in an answer, `tip_height`, as asked, and one that can now be `null` in a part, `tx_count`. No new gate file, no stored field, no dependency, nothing under OUT.
DISCLOSED:
- **A fault in my own first version, found by S-04i.** When all other nodes failed at the same moment, an honest node's list could be called a part for one read. Fixed, and all points measured again.
- **Two ceilings raised, as the brief allows.** `/future/protocol` 110,000 -> 110,250 (109,993 -> 110,021 B with this release's label) and `/operate/node` 93,250 -> 93,500 (93,250 -> 93,267 B). Both carry the eager entry, which holds the new words and conditions. 229 and 233 bytes are left.
- **One fixture outside PINS' list.** "failover reaches node with real txs" stands right before the warm follow-up and has the same fault: its statistics count 185 for a list of 1. With them the new rule gives "1 of 185, a part". The claim is unchanged. L2's trial left it green because it asks for the statistics only once there.
- **Requests with honest nodes.** 10 of 1,080 reads without a block make 12 requests more than the base for the same whole list, beside the size questions, and pull less data (COST, third line). The fix never asks for more in such a read; the order of the nodes differs, because marks run out at another moment. L2's trial has the same effect.
- **Time, honest nodes.** A light pool takes 0.1 s more on average, and one read in ten takes 2.6 s or more where it was 1.4 s: a size question to a node that does not answer. When no other node answers at all, the first read takes 8.7 s and the next ones 6.2 s, where the base took 0.2 to 0.3 s and believed the one that was left.
- **Time, one wrong node.** When another node is silent as well, about one read every half minute takes 2.5 s more than with another order of the size questions. That order is what fixed the slow case in S-04, round 3.
- **Data with one wrong node.** 9,178 -> 21,735 MB over the four points, about what honest nodes cost. The base stopped at the false answer.
- **No height while four or five of six nodes hang.** The time is up before the last ones are asked. Four: 1 of 15 first checks and none of 45 later ones. Five: 3 of 6 and 9 of 18. With a seventh node, six that hang mean no height at all. An open page keeps its last one. Shorter turns would let one wrong height stand, so this stays.
- **A part's total can be lower than the rows listed**, because it is what two nodes give and the list is another one's. The page would then say "14 of 100 listed · 40 tx in mempool". 0 of 4,320 simulated reads. Left as it is.
- **Reactor and Terminal have a strip of their own** and print the listed rows without a word when the total is unknown. They are among the nine older views, which are out of scope.
- **Marks for a list over 8 MB.** Such a node is marked as down, as before. On the base its own statistics, answered a moment later, cleared the mark. That question now mostly goes to another node, so the mark stays. Twelve reads in a row, 720 a point: heavy pools without a list 77 -> 68, mean time 6.0 -> 5.7 s, 17.4 -> 18.0 MB a read.
- **An answer changed beyond the rows.** monerod leaves `transactions` out when its pool is empty. The base called that "unavailable". It is now an empty pool when another node holds none either. A list with a `null` row or a `tx_json` of `null` ended the read with a 500; it is read now.
- When only restricted nodes answer beside four or five silent ones, there is no list in 12 s, as on the base.
- Nodes that answer the statistics with an error cost two small questions more, 0.45 s and not 0.15 s.
- Counts asked for just before a block can speak against a list read just after it. Seen once in 1,800 reads: a part, never a wrong whole.
- S-06: the hashrate chart gets one sample a height. The base also added one at the five-minute pull while the height stood still.
- S-06: when `/network` fails or is itself a block behind, the height still counts as handled once the list holds the block, and its figures wait for the next block or five minutes, as on the base.
- `api/cron/record.js` still says in a comment that a run asks for two `get_info`. That is right while nodes agree; with one wrong it is three. The file is the recorder's and was left alone.
- `verify-tiers-dom` D, "repeated failures raise the STALE indicator", cannot fail: the page carries that word at all times. Left as it is.
- The first drafts of seven new assertions could not fail, and the review found thirteen broken copies that no test caught. The tests were changed until each of them turned one red.
- The browser gates ask for a browser this machine does not have. They ran against the installed Chromium through a folder outside the repo. No gate or config changed for it.
PR: opened as a draft after this commit; the stamp commit fills in its number.

## 8 · FEEDBACK (L2 to L3, read first)

