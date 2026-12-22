---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-29
branch: claude/gifted-lamport-4vyha0
base: main
status: in_progress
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

# HANDOFF — chaos: the list survives a very full mempool, no wrong total, no block lost after an outage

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

- [ ] All three rows were seen to fail on the base before the first fix, with the numbers in section 7. Fails when: a row is fixed without its red run.
- [ ] S-01, slow nodes: at every point of the row no read is without a list, each ends within 13 s, and each partial one says so. Fails when: 170 heavy transactions still give no list, as on the base and as with the header check alone.
- [ ] S-01, fast nodes: 170 and 250 heavy transactions are listed whole, and no read pulls more than 30 MB. Fails when: a read pulls 108 MB and lists nothing, as on the base.
- [ ] S-01, ordinary pools: for a pool under the cap the calls to nodes are the base's, one for one. Fails when: a small pool costs a request more.
- [ ] S-02, feed: with 2,500 pending the answer's `tx_count` is 2,500, it says `pool_complete: false`, and no tier, median or next-block figure is worked out from the part. With 1,000 pending the answer is byte for byte the base's. Fails when: `tx_count` is 1,000 at 2,500, as on the base.
- [ ] S-02, record: with 1,040 and with 2,500 pending no sample and no snapshot is stored. Fails when: a sample of 1,000 is stored, or a snapshot with `partial: false`, as on the base.
- [ ] S-02, page: on the built site with that answer behind it, `/live/mempool`, `/live/network`, `/` and the footer read 2500 (the shared strip: 2.50K), and the median is a dash, at 1440 and 390 px. Fails when: any of them reads 1,000 or "0 pcn/B".
- [ ] S-03: for n = 3, 4 and 8 every missed block has its row within four runs. Fails when: 1 and 5 are missing, as on the base.
- [ ] S-03, long outages: for n = 90 within 45 runs and n = 200 within 100, with a new block every second run, nothing is missing and no run answers 500. For n = 800 the record ends with 720 rows and no hole. Fails when: a run says `block tip refused`.
- [ ] The jump guard refuses and accepts at exactly the limits in PINS. Fails when: a jump that the base refuses for a row recorded on time is accepted.
- [ ] No run asks nodes for more than the base does, except one `get_block` per missed block, at most three a run. Fails when: the call lists of a normal minute differ from the base.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value. Fails when: an assertion outside PINS' exception changed.
- [ ] The section 6 commands exit 0.
- [ ] The `verify` skill was run on the reach routes, with the steps in section 7.
- [ ] Re-judged in a fresh context by `director-quality`, because this is node and record code. No finding of Medium or higher is left.
- [ ] Every cited row has a status in section 7 and in `handoffs/SCENARIOS.md`, and I-04, I-05 and I-06 are in the ledger.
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

STATUS:
MODEL:
EFFORT:
GATE-TALLY:
REVIEW:
SCENARIO-STATUS:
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

DECISIONS:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:

## 8 · FEEDBACK (L2 to L3, read first)
