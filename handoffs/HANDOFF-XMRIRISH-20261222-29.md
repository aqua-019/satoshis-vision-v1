---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-29
branch: claude/gifted-lamport-4vyha0
base: main
status: done
archived: false
mode: chaos
outcome: "When the mempool is very full or nodes are slow, the page still lists what is pending and no total is wrong, and after an outage no block goes missing from the record."
rows: [S-01, S-02, S-03]
invariants: [I-04, I-05, I-06]
row_budget: 3
target: local
approvals: standard
effort: {}
written_by: cowork
owner: claude-code
---

# HANDOFF — PARTIAL: chaos: the list survives a very full mempool, no wrong total, no block lost after an outage

Base: `origin/main` at `0a53b0e` (`0a53b0e4c6cd1daa33ef7016c6e967fde9fb4b75`, the #258 merge). `git fetch origin`; if `origin/main` is anything else, STOP and report. Put the session's assigned branch there and write this file to `handoffs/HANDOFF-XMRIRISH-20261222-29.md`. The pull request goes into `main`.

One writing worker is enough. All three rows are server code; the page changes by one line. S-01 comes first: it is the one that can happen on production any day.

## 1 · GOAL

- A mempool of any size still gives a list, whole or marked partial, and a read never drags in more than it needs from volunteers' nodes.
- A pool that was read only in part never passes for the whole pool: not in the stored history, not in the block audit, not on the page.
- After an outage of any length, every block that still fits the record gets its row, and the recorder never locks itself out while catching up.

## 2 · CONTEXT

Measured by L2 on 22 Dec with the merged code of the base against simulated nodes and a simulated store. No real node was touched. The figures for production come from the site's own feeds. Re-measure a line number before relying on it.

### S-01 · a very large pool

A whole list is about 5.4 answer bytes for each transaction byte, a batch of `/get_transactions` about 9.7. The cap for both is 8 MB (`api/_bounded.js:16-28`). So a pool over about 1.55 MB has no readable whole list, and the read goes to ids and batches of 100. Two things then go wrong:

1. **Too late.** An answer that is too long is streamed up to 8 MB before it is dropped, twice, and that uses up the 12 seconds.
2. **Too big.** When the transactions average more than about 8.6 KB, a batch of 100 is itself over 8 MB. Every node is asked, every answer is dropped, and nothing is left.

This is close to daily life. Production's own record shows 1.64 MB with 327 transactions (5.0 KB each) at 10:26 UTC on 22 Dec, and minutes later the pool averaged 9.1 KB at 1.4 MB. Each condition was met that morning, only not at once.

Simulated, four reads a point. "Slow" is one node that never answers, one restricted and three honest at 4 MB/s, a fresh server for each read. "Fast" is five honest nodes at 12 MB/s and a warm server.

| Pool | Base, slow | Trial, slow | Base, fast | Trial, fast |
|---|---|---|---|---|
| 1,000 of 1,500 bytes | whole | whole | | |
| 1,040 of 1,500 bytes | no list | 500 to 600, marked partial | | |
| 1,600 of 1,500 bytes | no list | 500 to 600, marked partial | | |
| 162 of 9,500 bytes | whole | whole | | |
| 170 of 9,500 bytes | no list | 66, marked partial | **no list, 108 MB pulled a read** | whole in 2.4 s, 15 MB |
| 250 of 9,500 bytes | no list | 66, marked partial | **no list, 108 MB pulled a read** | whole in 3.2 s, 22 MB |

On a warm server with slow nodes the base loses the heavy list on every read as well.

**The obvious fix is only half.** Refusing an answer at its header when it states a size over the cap rescues the light pools. With 170 heavy transactions every read is still empty, because the batches are too big.

**One layout that works, tried by L2.**
- `boundedJson` drops an answer whose stated `content-length` is over the cap before reading it. Every reader shares it; the gates in `api/_tests` for the other readers stayed green.
- The batch size comes from the average weight in the pool statistics (aiming at about 6 MB, never above 100 ids), and is halved when two nodes refuse the same batch as too long. Without statistics it starts at 100, as today.

### S-02 · a pool with more transactions than the fallback reads

After S-01 this is no longer rare: a slow read of a heavy pool also ends in a part.

When the whole list is over 8 MB, the read goes to ids and batches, which stop at 1,000 (`api/xmr.js:652`). `readPool` already knows this and says so in `poolComplete` (`:1141-1147`). Three readers ignore it:

| Reader | Where | With 2,500 pending, today |
|---|---|---|
| The page's feed | `shapeMempool`, `api/xmr.js:1159-1260` | `tx_count` 1,000, tiers, median and next block worked out from those 1,000, nothing says partial |
| The pool history | `api/cron/record.js:709` | a sample of 1,000 is stored |
| The block audit | `api/cron/record.js:1190-1211` | the next-block snapshot is kept with `partial: false`, so later rows would count the unread ones as "unseen" |

**One layout that works, tried by L2.** When `poolComplete` is `false`:
- `tx_count` is the number of ids the answering node listed. That is `hashes_total` (`:920`, `:929`), which `readPool` does not hand on yet. Do not use the count from the pool statistics: another node may have given it, and it can be missing.
- `fee_histogram`, `projected_block`, `median_fee_rate`, `p98_fee_rate` and `untiered_tx_count` are `null`, and the answer carries `pool_complete: false`. The field is absent on a whole read, so today's answers stay as they are.
- The snapshot is `null`. The history then stores no sample by itself, because `poolSample` needs the four buckets.

With this, 1,000 pending reads as before, 1,040 and 2,500 read as 1,040 and 2,500, and neither is stored. `verify-tx-parse`, `verify-queue`, `verify-bounded` and `verify-feeds` passed unedited.

**The page.** #258 already shows dashes for missing tiers and a missing next block, and the node's own total for the weight. One place does not: with a null median the shared strip prints `MEDIAN 0 pcn/B`. The fix is one condition at `app/src/mempool/mem-stats.tsx:177`, with the type at `app/src/data/types.ts:133`. L2's build with it crossed no size ceiling.

### S-03 · several blocks at once after an outage

`api/cron/record.js:792` takes the newest three new blocks and drops the rest for good. Today 3,832,972 and 3,832,973 are missing on production for that reason.

**The obvious fix has a trap.** Taking the oldest three first passes at 3, 4 and 8 blocks. After an outage of 90 blocks (three hours) it locks the recorder: the jump guard at `:768` counts from the time the newest row was *seen*, a catch-up row was seen a minute ago, so the real tip looks impossible and every run answers 500 `block tip refused`. That is worse than today.

| Blocks missed | Base: never recorded | Oldest first, guard as it is | L2's trial |
|---|---|---|---|
| 3 | 0 | 0 | 0, first run |
| 4 | 1 | 0 | 0 after 2 runs |
| 8 | 5 | 0 | 0 after 3 runs |
| 90 | 87 | 75 after two hours, answering 500 | 0 after 38 runs, with a new block every two minutes |
| 200 | 197 | 194 after two hours, answering 500 | 0 after 85 runs, the same |
| 800 | 797 | 797 after two hours, answering 500 | the newest 720, no hole |

**One layout that works, tried by L2.** The heights run from `max(last + 1, top - BLOCKS_MAX + 1)` upwards, three a run. The guard counts from the newest row's own header time when that row was recorded more than 20 minutes after it was mined, otherwise from `seen` as today.

**The other candidate** is to keep the newest three first and fill the holes below with what is left of the three. It keeps the audit of new blocks during a catch-up and needs no change to the guard. But a quiet minute does not read the block record, so it cannot know there is a hole without one more stored hint or one more store read a minute. Both ask first (section 4).

**What stays true either way.** A header time comes from a node, so say in the review what a lying node could gain from it. With oldest first the record cannot leap: it only grows from its own newest row, three at a time.

## 3 · SCOPE

**IN**

**A. The ledger.** Add these three lines to `handoffs/PLANNING-LEDGER.md`:

```
- I-04 · 2026-12-22 · While at least two honest nodes answer, a pool read returns a list within 13 s (its 12 s budget and the last answer), whole or marked partial · source Aqua, 2026-12-22
- I-05 · 2026-12-21 · A count shown or stored as a total covers everything it names. A partial read is marked partial, or not stored · source Aqua, 2026-12-21
- I-06 · 2026-12-21 · Every block a node can still serve gets a row in the block record while it is inside the record's 720 blocks · source Aqua, 2026-12-21
```

**B. The rows.** Add these three to `handoffs/SCENARIOS.md`, then run them in this order.

```
### S-01 · A very large pool, on a fresh or a warm server
- status: UNRUN
- invariants: I-04
- failing side: fails on main at 0a53b0e. At 4 MB/s every read has no list at 1,040 and 1,600 light transactions and at 170 heavy ones. With five fast nodes every read has no list at 170 heavy ones, and pulls 108 MB
- break: readPool against five simulated nodes. Slow: one that never answers, one restricted, three honest, a fresh module load per read. Fast: five honest at 12 MB/s, one module load. Light is 1,500 bytes a transaction, heavy 9,500. Whole list 5.4 answer bytes per transaction byte, a batch 9.7, 150 ms to the first byte, a truthful content-length
- target: local
- reach route: verify skill -> /live/mempool, on the built site with that answer behind /api/xmr/*
- widths and languages: 390 and 1440 px; English, the only language
- numbers: reads with no list, of 12. Slow at 3, 4 and 5 MB/s with 1,000, 1,040 and 1,600 light and 162, 170 and 250 heavy; fast with 170 and 250 heavy. Now at 4 MB/s: none, all, all, none, all, all; fast: all, all. Pass: none at every point, each read within 13 s, a partial list says it is partial, and no fast read pulls more than 30 MB
- pins: verify-bounded.mjs:55 (the 8 MB cap) and its count of the places that name it · verify-tx-parse.mjs L5 and L6 (the second over-cap answer is the last whole-list call) · L12 to L14 and L18 (batches) · L19, L20 and L23 (whom the fallback asks, in what order)

### S-02 · A pool with more transactions than the fallback reads
- status: UNRUN
- invariants: I-05
- failing side: fails on main at 0a53b0e. 2,500 pending transactions are stored by the recorder and sent to the page as 1,000, with nothing in either that says partial, and the audit's snapshot calls the part whole
- break: three simulated nodes whose whole list is over 8 MB, so the read goes to ids and batches, which stop at 1,000 ids
- target: local
- reach route: verify skill -> /live/mempool, and the newest sample of /api/feeds?src=poolrecord
- widths and languages: 390 and 1440 px; English, the only language
- numbers: the total stored and the total shown, at 1,000, 1,040 and 2,500 pending. Now: 1,000 each time. Pass: 1,000 at the first point; above it the true total, or marked partial, or no sample
- pins: verify-tx-parse.mjs L12 (1,000 of 1,100 read) · verify-queue.mjs Q23 (every field of the /api/xmr/mempool answer) · verify-record.mjs P1 (the 14 numbers of a pool sample)

### S-03 · Several blocks at once after an outage
- status: UNRUN
- invariants: I-06
- failing side: fails on main at 0a53b0e. Of 8 new blocks, 5 never get a row. On production, 3,832,972 and 3,832,973 have none
- break: every node call of the recorder fails while n blocks are mined, then answers again; one-minute runs follow, with a new block every second run for n = 90 and 200
- target: local
- reach route: verify skill -> /api/feeds?src=blockrecord, the feed the V7 mempool page reads
- widths and languages: a feed, so none apply; English field names stay as they are
- numbers: blocks that never get a row, for n = 3, 4 and 8, then 90 and 200. Now: 0, 1 and 5, then 87 and 197. Pass: 0 each time, within four runs for the first three, within 45 and 100 for the last two, and no run answers 500
- pins: verify-record.mjs K2, K4, K17, M1, N6 and AT8 (the newest three first, and the jump guard)
```

**C. The fixes,** each from the session's own menu. L2's layouts above are a guide, not an instruction.

**D. Lasting tests.** Each row's break becomes a case in the gate that owns the code: S-01 in `verify-tx-parse.mjs` and `verify-bounded.mjs`, with a clock that does not make the gate wait; S-02 in `verify-tx-parse.mjs` and `verify-record.mjs`, the median dash in `verify-memstats.mjs`, S-03 in `verify-record.mjs`. No new gate file.

**E. The words in the code** that describe the old rule: the gap rule at the head of `api/cron/record.js`, the comment above `BLOCKS_PER_RUN` in `api/_record-core.js`, the notes on `shapeMempool`, on the batches and on the 8 MB cap.

**OUT:** raising the 8 MB cap, the 12 s budget or the 1,000-id limit · filling the two old holes on production, which leave the record by themselves within a day · the fee and attribution parts, apart from what follows from the new order of heights · the nine older mempool views · the V7 page and `v7` · `vercel.json`.

**KNOWN LIMITS,** for the pull request:
- While the pool can be read only in part (more than 1,000 waiting, or a heavy pool on slow nodes), its history has a gap and the page shows the true total with dashes for tiers, median and next block. On slow nodes the figures can come and go between two reads.
- A node behind a proxy may not state its answer's size. Such an answer is still read up to 8 MB, as today.
- The older Sediment view prints a median of 0 in that case. V7 removes that view.
- With oldest first: blocks mined during a catch-up get their row late, with the time they were recorded as `seen`, and no audit.

**CITES:** I-04, I-05, I-06, R-01, R-02, R-03, R-04, R-07, R-08.

**PINS:** every existing assertion, with two exceptions.

*S-01.* L18 describes a batch that every node refuses as too long, and may change when batches are split. If the batch size comes from the statistics, L5, L12, L13 and L14 go red too, because the helper's default at `verify-tx-parse.mjs:1010` says 10 KB a transaction while its batches are tiny. With 1,500 bytes a transaction there, L2's trial had only L18 red. `verify-bounded.mjs` counts how often `MAX_TX_LIST_BYTES` is named in `api/`; a fourth mention in `xmr.js` turns it red.

*S-03.* It changes which heights a run asks for, so assertions about exactly that may change in K2, K4, K17, M1 and AT8. L2's trial turned nothing else red there. The guard's limits do not move: 33 blocks after 60 s is refused and 32 is accepted, 34 after 61 s is refused and 33 is accepted, 31 after 0 s is refused. If the fix reads header times, the stored rows of K17 and of N6 (b) need a header time close to their `seen`. As they are, mined an hour ago and seen a minute ago, they describe a catch-up. With that one change, L2's trial kept every refusal. List each edited assertion in section 7 with its old and new value.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A row that is WAITING does not hold it back: the title then starts with `PARTIAL:`.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, the row statuses, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**Asks first, added for this handoff.**

- Anything that pulls more bytes from the public nodes in one read or one run than `main` does at the same point, asks more nodes for the whole list, or reads more often. Smaller batches in place of one that is too long are what S-01 is for and are allowed. One `get_block` for each missed block, at most three a run, is what the row is for and is allowed.
- Any new column, key or `meta` field in the stored record, and any extra store read or write on a minute with no new block.

**For this change.**

- No real node and no real store in a test or a trial. Everything here runs on stubs.
- In the S-02 stub, give the ids different first 16 characters. The snapshot keeps only those, so ids that count up from zero fall together.
- Size ceilings: none should be crossed. `/operate/node` and `/future/protocol` have about 6 bytes left, and a new version label can move a route by up to 16. If one of those two goes over, raise that one alone to the next multiple of 250 that leaves at least 100 bytes, with the measured comment, and say so in DISCLOSED. Any other raise: STOP and report.
- `verify-coldboot-live` reads paths out of `goto`, an array or a HOME constant. Do not keep a page path in an object literal in a gate.
- **Two known reds in CI that are not yours.** (a) A shard that fails at "Install Chromium", before any gate ran. (b) `verify-memdetail` on `main` can read `{}` on a slow runner. For either, re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] All three rows were seen to fail on the base before the first fix, with the numbers in section 7. Fails when: a row is fixed without its red run.
- [x] S-01, slow nodes: at every point of the row no read is without a list, each ends within 13 s, and each partial one says so. Fails when: 170 heavy transactions still give no list, as on the base and as with the header check alone.
- [x] S-01, fast nodes: 170 and 250 heavy transactions are listed whole, and no read pulls more than 30 MB. Fails when: a read pulls 108 MB and lists nothing, as on the base.
- [x] S-01, ordinary pools: for a pool under the cap the calls to nodes are the base's, one for one. Fails when: a small pool costs a request more.
- [x] S-02, feed: with 2,500 pending the answer's `tx_count` is 2,500, it says `pool_complete: false`, and no tier, median or next-block figure is worked out from the part. With 1,000 pending the answer is byte for byte the base's. Fails when: `tx_count` is 1,000 at 2,500, as on the base.
- [x] S-02, record: with 1,040 and with 2,500 pending no sample and no snapshot is stored. Fails when: a sample of 1,000 is stored, or a snapshot with `partial: false`, as on the base.
- [x] S-02, page: on the built site with that answer behind it, `/live/mempool`, `/live/network`, `/` and the footer read 2500 (the shared strip: 2.50K), and the median is a dash, at 1440 and 390 px. Fails when: any of them reads 1,000 or "0 pcn/B".
- [x] S-03: for n = 3, 4 and 8 every missed block has its row within four runs. Fails when: 1 and 5 are missing, as on the base.
- [x] S-03, long outages: for n = 90 within 45 runs and n = 200 within 100, with a new block every second run, nothing is missing and no run answers 500. For n = 800 the record ends with 720 rows and no hole. Fails when: a run says `block tip refused`.
- [x] The jump guard refuses and accepts at exactly the limits in PINS. Fails when: a jump that the base refuses for a row recorded on time is accepted.
- [ ] No run asks nodes for more than the base does, except one `get_block` per missed block, at most three a run. Fails when: the call lists of a normal minute differ from the base.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value. Fails when: an assertion outside PINS' exception changed.
- [x] The section 6 commands exit 0.
- [x] The `verify` skill was run on the reach routes, with the steps in section 7.
- [ ] Re-judged in a fresh context by `director-quality`, because this is node and record code. No finding of Medium or higher is left.
- [x] Every cited row has a status in section 7 and in `handoffs/SCENARIOS.md`, and I-04, I-05 and I-06 are in the ledger.
- [ ] The draft pull request into `main` is open with Known limits in its text, then the stamp commit is pushed (`SITE_PR` = its number, the LOG line, the row statuses, section 7 filled) and CI is green on it.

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
node verify-memstats.mjs
node verify-coldboot-live.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: PARTIAL. S-02 and S-03 are done. S-01 passes its own stress on every point, but its review did not converge: one case with a lying node is open. Aqua accepted it as a known limit, see DECISIONS 10. No fifth round.
MODEL: the lead and `director-quality`, each on the model pinned for its seat in CLAUDE.md's lineup. No other seat was called.
EFFORT: `director-quality` as pinned in its agent file, no per-call override. The lead ran at the session's own setting; `printenv CLAUDE_EFFORT` prints `xhigh`.
GATE-TALLY: evaluated 17 boxes, 3 open. Two stay open because S-01 is not converged: the node requests beyond `main`, which Aqua approved one by one (DECISIONS 8, 9 and 11), and the Medium that is left (DECISIONS 10). The third asks for a green CI on the commit that holds this report, so it cannot be ticked here.
REVIEW: `director-quality` · fresh context yes · S-01 four rounds and one narrow check, S-02 and S-03 two each · verdict: S-02 and S-03 PASS, S-01 FAIL · Medium found on S-01, in order: 2, 1, 0, 1, 1 · open: Medium 1 (S-01), accepted by Aqua as a known limit, none in S-02 and S-03 · Low: fixed 6, the others in DISCLOSED · not reproduced 0.
SCENARIO-STATUS: S-01 NOT CONVERGING · S-02 EXECUTED · S-03 EXECUTED, 2 of 3. WAITING 0. NOT CONVERGING 1.
LOOP LOG:

*Red runs, all three on the base's own `api/` (`0a53b0e`) before the first fix. The merged code runs unedited on a virtual clock, over simulated nodes and a simulated store. No real node and no real store.*

S-01, base. "Pulled" is what the nodes sent in one read, in MiB.

| Pool | Slow 3 MB/s | Slow 4 MB/s | Slow 5 MB/s | No list, of 12 | Fast 12 MB/s |
|---|---|---|---|---|---|
| 1,000 × 1,500 | whole, 11.0 s, 7.7 | whole, 10.3 s, 7.7 | whole, 9.9 s, 7.7 | 0 | |
| 1,040 × 1,500 | none, 12.0 s, 10.1 | none, 12.0 s, 13.6 | none, 12.1 s, 16.1 | 12 | |
| 1,600 × 1,500 | none, 12.0 s, 10.2 | none, 12.0 s, 13.6 | none, 12.0 s, 16.2 | 12 | |
| 162 × 9,500 | whole, 11.1 s, 7.9 | whole, 10.4 s, 7.9 | whole, 10.0 s, 7.9 | 0 | |
| 170 × 9,500 | none, 12.0 s, 10.1 | none, 12.0 s, 13.6 | none, 12.1 s, 16.1 | 12 | none in 4 of 4, 12.0 s, 108.0 |
| 250 × 9,500 | none, 12.0 s, 10.1 | none, 12.0 s, 13.6 | none, 12.1 s, 16.1 | 12 | none in 4 of 4, 12.0 s, 108.1 |

S-02, base, three nodes, 1,700 bytes a transaction.

| Pending | `tx_count` sent | Says partial | Tiers, median, next block | Sample stored | Snapshot |
|---|---|---|---|---|---|
| 1,000 | 1,000 | no | from all 1,000 | 1,000 | 191 + 809 ids, `partial: false` |
| 1,040 | 1,000 | no | from 1,000 | 1,000 | 191 + 809 ids, `partial: false` |
| 2,500 | 1,000 | no | from 1,000 | 1,000 | 191 + 809 ids, `partial: false` |

S-03, base.

| Blocks missed | Runs after it | Never recorded | Runs that answered 500 |
|---|---|---|---|
| 3 | 4 | 0 | 0 |
| 4 | 4 | 1 | 0 |
| 8 | 4 | 5 | 0 |
| 90, then one every second run | 45 | 87 | 0 |
| 200, the same | 100 | 197 | 0 |
| 800, the same | 360 | 797 | 0 |

*LOOP LOG, one line per iteration. Times are UTC, 2026-12-22. The review of S-01 came back after S-02 and S-03 were done, so its round 2 is logged after them.*

`S-01 · r1/3 · fp I-04/no-list/api/xmr/mempool · no list 12 of 12 slow and 4 of 4 fast at every point over the limits -> none, 15.0 and 22.0 MiB a fast read (108.1) · menu A drop an answer that states a size over the cap, size batches to 4 MB from the average transaction, halve on refusal, at most 6 refusals a read (rec, UNDO) · B stop at one over-cap whole list in place of two (UNDO, one wrong node would then cost every read its whole list) · C raise the cap or the time budget (OUT) · chose A · EXECUTED · 11:38`

S-01, after. Same nodes, same clock.

| Pool | Slow 3 MB/s | Slow 4 MB/s | Slow 5 MB/s | No list, of 12 | Fast 12 MB/s |
|---|---|---|---|---|---|
| 1,000 × 1,500 | whole, 11.0 s, 7.7 | whole, 10.3 s, 7.7 | whole, 9.9 s, 7.7 | 0 | |
| 1,040 × 1,500 | 500, says partial, 12.0 s, 7.1 | 600, partial, 12.0 s, 9.0 | 700, partial, 12.0 s, 10.5 | 0 | |
| 1,600 × 1,500 | 500, partial, 12.0 s, 7.1 | 600, partial, 12.0 s, 8.9 | 700, partial, 12.0 s, 10.4 | 0 | |
| 162 × 9,500 | whole, 11.1 s, 7.9 | whole, 10.4 s, 7.9 | whole, 10.0 s, 7.9 | 0 | |
| 170 × 9,500 | 90, partial, 12.0 s, 8.4 | 90, partial, 12.0 s, 11.2 | 135, partial, 12.0 s, 13.3 | 0 | whole in 4 of 4, 2.4 s, 15.0 |
| 250 × 9,500 | 90, partial, 12.0 s, 8.4 | 90, partial, 12.0 s, 11.2 | 135, partial, 12.0 s, 13.3 | 0 | whole in 4 of 4, 3.3 s, 22.0 |

Beyond the row, base against fix on the same simulator: all 20 orders of the five nodes at the six points and three speeds (360 reads) have a list, within 13 s, and none pulls more than the base did. Where the base read a pool whole, the list of calls to nodes is the same, one for one.

`S-02 · r1/3 · fp I-05/part-as-whole/api/xmr/mempool · 2,500 pending shown and stored as 1,000 -> shown as 2,500 with pool_complete false, nothing stored · menu A the listing node's own count, null for whatever would come from the part, no sample, no snapshot (rec, UNDO) · B keep the figures from the part and mark them partial (UNDO, still a wrong total on every page that does not read the mark) · C raise the 1,000-id limit (OUT) · chose A · EXECUTED · 11:47`

S-02, after. Same nodes.

| Pending | `tx_count` sent | Says partial | Tiers, median, next block | Sample stored | Snapshot |
|---|---|---|---|---|---|
| 1,000 | 1,000 | field absent, answer byte for byte the base's | from all 1,000 | 1,000 | 191 + 809 ids, `partial: false` |
| 1,040 | 1,040 | `pool_complete: false` | null | none | none |
| 2,500 | 2,500 | `pool_complete: false` | null | none | none |

`S-03 · r1/3 · fp I-06/blocks-never-recorded/api/cron/record · 8 missed: 5 never recorded -> 0 after 3 runs; 90: 87 -> 0 after 36; 200: 197 -> 0 after 80 · menu A oldest first, a late row counted from its run's earliest header time, no leap on that count (rec, UNDO) · B newest first and fill the holes below (ASK, one more stored hint or store read a minute) · C oldest first, guard as it is (UNDO, stalls with 500 from 90 missed) · chose A · EXECUTED · 11:52`

S-03, after. A new block every second run from 90 on.

| Missed | Runs given | Never recorded, base | Never recorded, now | Complete after run | Runs answering 500 |
|---|---|---|---|---|---|
| 3 | 4 | 0 | 0 | 1 | 0 |
| 4 | 4 | 1 | 0 | 2 | 0 |
| 8 | 4 | 5 | 0 | 3 | 0 |
| 90 | 45 | 87 | 0 | 36 | 0 |
| 200 | 100 | 197 | 0 | 80 | 0 |
| 800 | 360 | 797 | the newest 720, no hole | 288 | 0 |

`S-01 · r2/3 · fp I-04/no-list-by-one-node/api/xmr/mempool · review found two ways a lying node leaves a read with no list where the base had one: 6 of 6 reads with one such node, 1 of 6 with two -> 0 of 6 and 0 of 6 · menu A the limit of six refusals per node's list, and nodes over the cap only for the whole list asked before nodes that refused a batch (rec, UNDO) · B a higher limit for the whole read (UNDO, one node can still use it up) · chose A · EXECUTED · 12:13`

Round 2, the review's own cases, reads with a list out of 6. The simulator and the nodes are the reviewer's.

| Case | Base | Round 1 | Round 2 |
|---|---|---|---|
| one node lists large mined transactions, 1,600 pending | 6 | 0 | 6 |
| the same, every node restricted, an ordinary pool of 250 | 6 | 0 | 6 |
| two honest nodes and two that call every batch too long | 6 | 5 | 6 |

Random hostile nodes, 466 reads from three seeds: none without a list where the base had one, none over 13 s. The row's own tables above came out the same, figure for figure, on the round 2 code.

`S-01 · r3/3 · fp I-04/no-list-by-one-node/api/xmr/mempool · the review's third way: one node lists 1,000 mined transactions of 25,000 bytes, honest nodes serve them, no list in 15 of 16 reads where the base had one -> 0 of 16 · menu A stop a list when most of a batch is mined (UNDO) · B stop it when a batch adds fewer than half as many pool transactions as it asked for (rec, UNDO) · C a share of the time for each list (UNDO, slow honest nodes would lose rows) · chose B · EXECUTED · 12:46`

Round 3, reads with a list out of 4, and the most the honest nodes sent in one read.

| Case | Base | Round 2 | Round 3 |
|---|---|---|---|
| 1,600 pending, the lying node asked first | 4, 77 MiB | 0, 93 MiB | 4, 20 MiB |
| 1,600 pending, it is the fourth | 4, 77 MiB | 1, 75 MiB | 4, 20 MiB |
| 250 pending, every node restricted | 4, 48 MiB | 0, 94 MiB | 4, 9 MiB |
| 250 pending, 900 mined ids listed before the pool | 4, 48 MiB | 0, 94 MiB | 4, 9 MiB |

Random hostile nodes, 1,236 reads on the reviewer's three simulators: none without a list where the base had one, none over 13 s. The tables of all three rows came out the same again.

`S-03 · r2/3 · fp I-06/blocks-never-recorded/api/cron/record · from the review, Low: one catch-up run answered with header times of now: 36 min of 500 at 90 missed, 442 min and 196 blocks lost at 700 -> 0 and 0 at all six sizes · menu A the runs of the last ten minutes count, not only the newest (rec, UNDO) · B leave it as a limit (UNDO) · chose A · EXECUTED · 12:46`

After the review passed round 3, one condition was added for its Low about extra requests: with nothing left to read, no other node is asked. A block found in the middle of a read, honest nodes, reads that start within 15 s of a block (the reviewer's simulator):

| | Without the condition | With it |
|---|---|---|
| Reads that differ from the base | 103 of 3,097 | 40 of 4,251 |
| Calls to nodes, over the base | 1.9% | 0.3% |
| Most extra ids asked in one read | 598 | 343 |
| Lists lost | 0 | 0 |

`S-01 · after r3/3 · fp I-04/no-list-by-one-node/api/xmr/mempool · the fingerprint came back in the narrow check of that condition, by another route · reproduced · NOT CONVERGING, no fourth round · why, as I see it: S-01 made batches small enough to be answered, so one node's list can now use up time that the base never gave it. Each round closed one way to do that. What is missing is a limit on the time one list may take, and that is a decision about the row, not a patch · 13:23`

`S-01 · after r3/3, decision 8 carried out · the rule narrowed to what Aqua approved, and one more request that `main` does not make taken out · my first try lost the list in 5 of 846 hostile reads where the base had one -> 0 of 918 · near a block 66 of 6,821 reads differ from the base, 0.3% more calls · 47 of 47 broken copies red · 13:40`

`S-01 · r4, allowed by Aqua · fp I-04/no-list-by-one-node/api/xmr/mempool · no list in 4 of 4 reads at 3 and 5 MB/s -> whole in 4 of 4 at 3 to 10 MB/s · menu A half of the time left for a list's first transaction (rec, approved) · B a lower limit on refusals (UNDO, a heavy pool on honest nodes needs them) · chose A · my first version lost 22 of about 1,700 lists the code before it gave, because the next list started at 100 ids again -> the size learned goes along · random slow nodes: 744 honest reads none lost against the base, 728 with liars one, which the code before it did not have either · 55 of 55 broken copies red · 13:55`

`S-01 · after r4 · fp I-04/no-list-by-one-node/api/xmr/mempool · one case with a lying node is open · NOT CONVERGING, no fifth round · 14:15`

*What a lying node could gain from the header-time rule (S-03).* Before: with a tip inside the jump bound (30 blocks, plus one per 30 s) it could move the record's newest row ahead by that much in one run. That is unchanged for a row recorded on time. A node that answers `get_block` with an old header time makes its own row look like a catch-up row, and the bound then counts from that time, so a far higher tip is no longer refused with a 500 on the next run. What it gets for that is three heights, the ones right after the newest row: no leap is possible on that count, and each of the three still has to be answered as a block of its own height. Honest nodes answer those with the real blocks, or with nothing once the real tip is reached, and the next on-time row brings the old bound back. What is lost is the loud 500 for those runs. A tip that stays false can lead the record ahead three rows a run, where it was up to thirty and more; past 30 ahead of an honest tip the other guard answers 500, as before.

*Bytes each S-01 read pulled* are the last figure of each cell in the two S-01 tables: 13.6 -> 9.0 MiB for 1,040 light and 13.6 -> 11.2 MiB for 170 heavy transactions at 4 MB/s, 108.0 -> 15.0 and 108.1 -> 22.0 MiB on fast nodes, and the same 7.7 and 7.9 MiB for the two pools the base read whole.

*New assertions and the broken copy that failed each.* Every copy lives outside the repo; the branch was never mutated.

| Gate | New assertion | Seen to fail on |
|---|---|---|
| verify-bounded 6b | an answer that states a size over its cap is dropped unread, by all three readers | the check taken out of either reader; `>=` for `>`; a stated size trusted when the body is longer; a header that is not a number; the body not cancelled; the check before the abort; the base's file |
| verify-tx-parse L32b to L32g (round 2) | a list of large transactions from elsewhere costs that node's own six tries; nodes over the cap for the whole list before refusers; a short answer makes the list a part; a node that failed earlier in the read comes last; the retry sizes its batches from the statistics | one limit or one size for the whole read; over-cap nodes last; refusers first; a short answer taken as whole; the order only after a refusal; a retry without statistics |
| verify-tx-parse L32h to L32j (round 3) | a list of mined transactions ends after one answered batch; half of a batch is kept; when every list is like that, the fullest is given, as a part | no such rule; `<=` for `<`; the rest of the list read on; the stale answer returned at once; dropped; the first or the last kept in place of the fullest |
| verify-tx-parse L32j, L32e (changed after decision 8) | nothing but the approved case asks for another list | the wider rule; an extra request put back |
| verify-tx-parse L32l | after a refusal the requests are the base's | the line that keeps the order taken out |
| verify-tx-parse S6 | a second list after a block ends inside the same 12 s | a budget of its own for the second list; a longer budget |
| verify-tx-parse L32m (round 4) | a later batch that is mostly mined counts like the first | only the first batch counts |
| verify-tx-parse S7, S7b, S8 (round 4) | one lying node, two, and one with a harmless first batch do not cost slow nodes that state no size their list; the next list's first batch starts at the size learned, later ones do not | no half-time rule; an answered batch is enough; the size forgotten; the size kept for all batches |
| verify-tx-parse S9, S10 (round 4) | with honest nodes only nothing is lost by moving on; a list no other node can replace comes back with all of the time left, and its ids are asked for once | the size forgotten; the list never comes back; it comes back with half of the time; its ids are asked for again |
| verify-tx-parse L32k | with nothing left to read no other node is asked | the rule without that condition |
| verify-tx-parse L33b (round 3) | an id listed but not read keeps its first sighting | only the ids that were read |
| verify-tx-parse L25 to L32 | batch sizes, halving, which node is asked next, at most 6 refusals for one node's list | a fixed 100; no halving; no order; cold nodes first; no bound; the largest size as average; a floor of 1; the cap as aim; a small first batch; two refusals needed; sizes that grow; waiting for the statistics; the base's file |
| verify-tx-parse S1 to S5 | the row's points on simulated nodes, bytes, and one for one calls | shorter call timeouts; a longer budget; a part called whole; one call more; the base's file for S1, S2 and S5. S3 and S4 pass on the base, as they must: they pin that ordinary pools cost the base's calls |
| verify-tx-parse L33 | 1,001 and 2,500 are counted and marked as a part | the base's rule; the count taken from the statistics |
| verify-tx-parse L34 | nothing is worked out from the part | the base's rule; tiers, next block, median and untiered count, each put back alone |
| verify-tx-parse L35 | 1,000 is whole, with no new field | the field sent always |
| verify-tx-parse L36 | no totals from any node: null | the sum over the part; the statistics' count |
| verify-tx-parse L37 | `/mempool/projected` on a part is cached like an answer | the cache rule taken out |
| verify-record K9b | no sample and no snapshot of a part | the base's rule; the snapshot check taken out |
| verify-memstats 7h, 10 assertions | the four pages read 2500, the median is a dash, no backlog without a weight, also at 390 px | the base's `app/src` (3 of 10); a copy that counts the rows sent and prints 0 for a missing tier (all 10) |
| verify-record K17b, S-03 round 2 | the runs of the last ten minutes count (599 s), an earlier one does not (600 s), nor does an unusable row | the newest run only; `>=`; one second less; unusable rows counted |
| verify-record K17b | the catch-up count, its two limits, no leap, the run's earliest header time | no catch-up rule; a leap on a header time; never a leap; one height too many; `>=`; 1,201 s; every late row; no count; the newest header only; any run's header; guard off; the base's file |
| verify-record K17c | the outages of the row, run by run | newest first; no catch-up rule; an unreadable block passed over; four a run; the base's file |

*Edited assertions, old -> new.*

| Assertion | Old | New |
|---|---|---|
| L18 | a batch every node refuses is asked of 3 nodes at 50 ids | asked at 50, 50, 25, 25, 12 and 12, then the partial list of 100 |
| L32, written in round 1 | six refusals end the read, one node's ids asked for | six refusals end one node's list; all six nodes' lists are tried, then unavailable. The old one pinned the fault the review found |
| K17b, written in round 1 | the header times of a run 60 s earlier do not count: refused | those of a run up to 599 s earlier count: accepted; 600 s earlier: refused |
| `pool()` default in the L cases | statistics of 1,500,000 bytes for 150 transactions | 225,000 (1,500 a transaction) |
| K2, heights for a gap of 4 | N-2, N-1, N, then N-3 for the fees | N-3, N-2, N-1 |
| K2, stored after it | N-4, N-2, N-1, N; `lastBlock` N | N-4, N-3, N-2, N-1; `lastBlock` N-1. New beside it: the next minute adds N, no hole |
| K2, a gap of 9 | N-2, N-1, N, N-8, N-7 | N-8, N-7, N-6 |
| K2, unusable newest row at N-1, hint N-4 | asks N-2, N-1, N, N-3 | asks N, N-3, N-2; what is stored is the same |
| K4, first two heights, row written, `lastBlock`, deadline, retry | N-2 and N-1; N-2; N-2; N-2; N-2 to N | N-3 and N-2; N-3; N-3; N-3; N-3 to N-1 |
| K17, stored rows' header time | about an hour before `seen` | 20 s before `seen` |
| K17, heights at 32 behind | N-2, N-1, N, N-31, N-30, and "the block part's three come first" | N-31, N-30, N-29; the second assertion fell away, no other call is left |
| M1, newest row before the run | N-4 | N-3, so that three new blocks still end at N |
| N6 (b), stored row's header time | hours before `seen` | 20 s before `seen` |
| AT8, a gap of 9 | N-2, N-1, N; next run adds N+1 only, attr 1 | N-8, N-7, N-6; next run adds the next three, attr 3 |

Every refusal and acceptance limit in K17 is as it was: 33 after 60 s, 34 after 61 s and 31 after 0 s refused; 32, 33 and 30 accepted.

*The `verify` skill, on the built site with the real `/api/xmr` code behind it and simulated nodes. Classic theme.*
- S-01 · `/live/mempool` · 1440 and 390 · slow nodes at 4 MB/s, 1,600 pending. Base: dashes and "Awaiting mempool snapshot from node…". Now: transactions listed, console clean, nothing wider than the screen. Fast nodes, 250 heavy: all 250 listed in under 4 s.
- S-02 · 2,500 pending · 1440 and 390 · `/live/mempool`: strip 2.50K, weight 4150.4 KB, median a dash; tiers and next block dashes; "showing 14 of 100 listed · 2500 tx in mempool". `/live/network`: tile "2500 tx". `/`: tile "2500 tx". Footer on all three: "MEMPOOL 2500". Console clean, no overflow.
- S-02 · `/api/feeds?src=poolrecord&res=1m` after one run: 1,000 pending gives a sample of 1,000; 1,040 and 2,500 give none. The base stores 1,000 each time.
- S-03 · `/api/feeds?src=blockrecord` after an outage of 8 and of 90: 0 heights absent, against 5 and 87 on the base. Same 14 fields, same cache line. With the store down it says `unavailable`; an unknown `src` is a 400.
- UNVERIFIED: live nodes and the live store (constraint), the other two themes and 768 px (no style changed).

DECISIONS:
1. S-01: batches aim at 4 MB from the pool's own average, not at the 8 MB cap, so that one batch fits in a slow node's time.
2. S-02: the count of a part is what the node that listed the ids listed. The statistics may come from another node, so they only give the weight and the fees.
3. S-02: `/api/xmr/mempool/projected` answers null for a part, and keeps the 3 s cache of an answer. As a failed list it would be asked for every second, which is "reads more often".
4. S-02: `/live/network` claims no backlog when no node gave the pool's weight. Section 3 does not name it. Without it a missing weight read "0.00 blocks deep, healthy".
5. S-03: the catch-up counts from the earliest header time of the rows recorded in the last ten minutes, where L2's trial used the newest row's own. A miner may date a block two hours ahead: with one in four such blocks, L2's layout fell behind for good at 90 missed. Now nothing is missing there.
6. S-01: a list whose batches were not all answered in full is a part, and no other node is asked for what is missing.
7. S-03: no leap on the catch-up count. L2's layout allowed `top - 719` there too.
8. APPROVED, S-01, on the ask-first list: the read asks for one more list of ids each time a node says that more than half of a batch is already mined and part of the list is still unread. DECIDED-IN-SESSION: Aqua, 2026-12-22, approved the extra request when a node says that more than half of a batch is already mined. Limits: it stays inside the 12 s read budget, its worst case in bytes is written down here, and nothing else that asks more of the nodes is approved with it. Aqua approved it again on 2026-12-22 with the corrected figure below.
   - What changed for it: the rule had been wider than this approval. It now fires on mined ids only, and one other extra request is gone.
   - Budget: the extra list gets what is left of the same 12 s. Test S6 holds it there; a copy that gives it 12 s of its own goes red.
   - Worst case in bytes, honest nodes, CORRECTED after the approval: at least 63.0 MB more in one read, not 10.9. My search stopped at 9,500 bytes a transaction. With heavier ones a batch holds 5 to 20 ids, and an ordinary block takes over half of it. Both figures compare with the same code without this rule. They are the most a search found, not a proven limit.

     | Honest nodes, one read | `main` | Without the rule | With it |
     |---|---|---|---|
     | 111 transactions of 9,500 bytes | not kept | 10.2 MB | 21.1 MB |
     | 55 of about 60,000 bytes, a block of 576 kB | 66.9 MB, no list | 34.6 MB | 97.5 MB |
     | 63 of about 100,000 bytes, a block of 549 kB (the most over `main`) | 66.9 MB, no list | 62.2 MB | 115.3 MB |
     | 60 of 85,000 bytes, a block of 255 kB (run again by the lead) | 80.3 MB, no list | 49.5 MB | 92.4 MB |

     The first row is mine, from 3,411 reads around a block, together 0.4% more. Rows two and three are the reviewer's, on the code before round 4.
   - The rule can also turn a whole list into a part with honest nodes: 40 transactions of 85,000 bytes at 5 MB/s give 20 as a part, and 37 as the whole without it. `main` has none there.
   - Worst case in bytes, lying nodes: it can happen once for each node's list. One liar: 43.7 MB more (48.5 -> 92.2). Five liars among six nodes at 50 MB/s: 138.6 MB more (48.5 -> 187.1). The only hard limit is 12 s at the speed of the nodes.
   - Section 3 already allows smaller batches in place of one that is too long, and I did not read this answer as taking that back. They do pull more than `main` where `main` ends with no list: 37.0 -> 68.0 MB for 737 transactions of 9,500 bytes.
9. APPROVED, S-01, a fourth round. After three rounds one finding was open: a lying node, together with honest nodes that are slow and do not state an answer's size, left every read without a list where `main` gives one. Aqua was asked for one more round, with the note that it asks a second node for its list sooner, which decision 8 does not cover. DECIDED-IN-SESSION: Aqua, 2026-12-22, approved this one round, with the second node asked for its list sooner. Built: a node's list has half of the time left to give its first transaction, then the next node's list is read. The other options were to look at the real nodes first, to accept the case as a limit, or to take S-01 out.
   - Cost, over 1,472 random simulated reads: 0.2% less data than before this round with honest nodes, 0.7% more with lying ones.
10. DECIDED, S-01 is NOT CONVERGING after four rounds, and one case with a lying node is open. Aqua accepted it as a known limit. DECIDED-IN-SESSION: Aqua, 2026-12-22, ruled that the branch is pushed and the draft opened with a title that starts with `PARTIAL:`. Limit: no fifth round. The details are with Aqua, for a follow-up row by L2. They are not in this repo.
   - With honest nodes only, 744 random reads: `main` had no list in 412, this branch in 145, and none was lost.
11. APPROVED, S-01, on the ask-first list: in some reads it asks more nodes for the whole list than `main`. An answer that states its size is refused at once, and the read uses the time `main` spent waiting. DECIDED-IN-SESSION: Aqua, 2026-12-22, approved these further requests for the whole list. Limit: they use only the time that `main` spent waiting, inside the same 12 s.
   - Measured with honest nodes and no block, on the code of round 4: 48 of 1,359 reads ask for more whole lists. In 45 of them `main` had no list at all. The reviewer counted 340 of 3,858, most at 1 to 2 MB/s, with fewer bytes in total at every speed.
   - The same freed time also gives more batches: 36 of the 1,359 reads where `main` had a list and 100 ids fit in one answer. The most extra data the reviewer saw in such a read was 4.3 MiB.
LEDGER-LINE: none proposed beyond I-04, I-05 and I-06, which are in the ledger.
INFERRED: 0 corrected.
- "A minute with no new block" in section 4 is a minute with nothing to record. During a catch-up such a minute reads and writes the blocks blob, because blocks are still missing.
- "Oldest first" includes heights above an unusable newest row: nothing at or below it can be appended.
SCOPE SWEEP: `api/_bounded.js`, `api/xmr.js`, `api/cron/record.js`, `api/_record-core.js`, three gates in `api/_tests/`, `app/verify-memstats.mjs`, four files in `app/src` (one type change, one dash, one guard, one type-only fallback), the ledger, the rows and this file; in the stamp commit `app/src/data/siteVersion.ts` and `handoffs/LOG.md`. No new gate file, no new stored field, no dependency, nothing under OUT.
DISCLOSED:
- DECISIONS 8 was on the ask-first list, and by the chaos rules I should have parked it before building it. I saw the extra requests only when the review measured them. Aqua approved it afterwards.
- The byte figure Aqua first had for DECISIONS 8 was too low, see the correction there. Aqua approved it again with the right one.
- DECISIONS 11 was on the ask-first list as well. I built it without seeing it, and the review found it. Aqua approved it afterwards.
- Some smaller limits about false answers from a node are with Aqua as well, not here.
- The local commits were regrouped before the first push: rounds 2 to 4 of S-01 are one commit, and section 7 is one.
- S-01: a list that ends because its batches were too long is given as a part, although another node's list may be whole.
- Bytes, S-01. "None pulls more than the base did" holds at the row's six points. Heavier pools can pull more even from honest nodes that state their sizes: 400 transactions of 40,000 bytes at 5 MB/s went from 27.0 to 45.4 MiB, and from no list to 120 transactions. I read that as the smaller batches section 3 allows.
- Bytes, S-01. When NO node states its answer's size, the read still goes up to the cap twice before the batches. Of 60 such fast reads at 170 heavy transactions 12 pulled more than the base's did, and 20 of 60 at 250 (24.2 -> 30.9 MiB, for example). Each of those gives a list where the base gave none.
- Bytes, S-01, beyond the row. With nodes that lie about sizes, 250 heavy goes from 16.1 to 22.0 MiB, and a pool of 900 heavy transactions up to 79 MiB, where the base pulled 16 to 40 and had no list.
- A warm server with slow nodes can list fewer transactions in a single read than the base: 3 of 312 reads (1,000 -> 800). The mean is about twice the base's.
- A pool made only of transactions near the size limit (149,400 bytes), with no statistics or false ones, still gives no list, as on the base.
- With two honest nodes and three bad ones 169 of 390 reads beyond the row have no list. None of them had one on the base.
- When every id of a batch has left the pool, monerod leaves `txs` out of its answer, and the node is marked down for it, as on the base.
- Without a stated size and on slow nodes, 24 of 60 reads at 1,040 pending have no list, as on the base (measured by the reviewer).
- S-01, a block found in the middle of a read: with only one usable node and more than 100 waiting, that one read can show a part, with the count from before the block, where the base showed the whole (58 of 6,173 reads near a block, before the last condition). On nodes that take 1 to 3.5 s a call a whole list became a part in 28 of 5,765 such reads. The next read is right again.
- S-01: if a lying node lists 1 real id among 999 mined ones and no other node gives a list, the count reads 1,000, marked as a part. The base said 1, as the whole.
- Dead nodes, S-01. On a server that has just started, with two of five nodes dead and the others at 4 MB/s, the first read of 170 heavy transactions has no list in 6 of 10 orders (10 of 10 on the base); by the third read all have one. With both dead nodes first, even 30 small transactions give no list on the first read, as on the base.
- Averages of 7.8 to 8.6 KB still ask for 100 ids at once, about 8 MB. At 2 MB/s, below the row's speeds, 12 of 60 such reads had no list (measured by the reviewer on round 1). Without statistics and above about 35 KB on average there is none either, as on the base.
- `tx_count` of a part is one node's count. A lying node can inflate it, up to what fits in the 2 MB answer that lists ids.
- Three older views do not know the dash: Sediment and Constellation print a median of 0 for a part, Terminal's fee gauge falls to 0 then, and its pool bar reads 0% when no node gave the weight. They are OUT.
- S-03: a block that no node can serve holds back the ones after it, for a day at most; then it has left the newest 720. The base skipped it after three more blocks. A wait, not a hole.
- S-03: after one false header time a forged tip can be accepted for ten minutes. It gains three rows, with no 500 after it.
- S-03: a node that answers about half of the runs or more with false header times can still hold a catch-up up, from about 60 missed blocks on, and at 80% of the runs blocks are lost (measured by the reviewer). On the base one forged tip does more harm at that point: 608 minutes of 500 after 90 missed (measured by the reviewer).
- S-03: if every miner dated blocks an hour or more ahead at once, a catch-up would pause with 500s, and at two hours ahead and 60 blocks missed it would not finish. With mixed header times (one in ten, one in four, random between one hour behind and two ahead) nothing is missing and no run answers 500.
- S-03: a row whose miner dated it more than 20 minutes back counts as a late row, so the bound is wider for the next run, without a leap.
- The browser gates ask for a browser this machine does not have. They ran against the installed Chromium through a folder outside the repo. No gate or config changed for it.
- A local commit briefly held the reviewer's worktree as an embedded repository. It was taken out before anything was pushed.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/260 (draft, `PARTIAL:`)

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1
VERIFY: MATCHES §7
ANSWERS: S-01, the open case is accepted as a known limit and gets its own row, S-04 (Aqua, 2026-12-22). Next status RULED.
NEXT: done.
