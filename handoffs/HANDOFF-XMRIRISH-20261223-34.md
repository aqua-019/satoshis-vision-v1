---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-34
branch: claude/eloquent-maxwell-tn4m1v
base: main
status: in_progress
archived: false
mode: normal
outcome: "The site can tell a transaction that does not exist from a node that does not answer, and it knows what every transaction of a recent block weighs, what each miner was paid, and since when it has seen a pending one."
written_by: cowork
owner: claude-code
---

# HANDOFF — four facts for the V7 mempool page

Base: `origin/main` at `9fbf5aa` (the #264 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261223-34.md`. The pull request goes into `main`.

One writing worker is enough. Server code only: no page changes. Another session works on `v7` at the same time (XMRIRISH-20261223-37). It touches no file under `api/`.

## 1 · GOAL

- **"Not found" means that a node said so.** When no node answers, the site says that instead.
- **A P2Pool block's payouts have their amounts.** They are the only output amounts Monero shows.
- **Every transaction of a recent block has its weight,** so the V7 page can draw the whole block, also when nobody saw it pending.
- **A pending transaction keeps the time the site first saw it,** whichever server instance answers and since before the visitor came.

## 2 · CONTEXT

Measured by L2 on 23 Dec on production and on `main` at `9fbf5aa`. Re-measure a line number before relying on it.

**Not found, or no answer.** `/api/xmr/block/99999999` and `/api/xmr/tx/<64 zeros>` answer 404, which is right. They answer the same 404 when no node answered at all: `rpc()` (`api/xmr.js:198`) and `handleTx` (2043) return `null` for both, and `handleBlockDetail` (1906) hands that on. The V7 page then says that nobody knows a transaction that is there. Two cases beside it:
- `/api/xmr/block/<64 zeros>` answers 200 with block 0. The node takes the zero hash for "none given". Nothing compares the hash that came with the one asked for.
- `/api/xmr/decoys/<id>` (2552) answers 200 with every age `null` when `/get_outs` got no answer, and that is cached for 60 s.

**Payouts.** `parseTransaction` (1958) sums a coinbase's outputs into `miner_reward` and drops the single ones. The word `amount` may not be a key of any answer: `verify-tx-parse.mjs:94`, 213 and 244 pin it. Block 3,833,905 has 740 payouts.

**Weights.** A node does not say what a mined transaction weighs. It follows from the size and the number of outputs, by the rule in monerod's `get_transaction_weight_clawback`: with one or two outputs the weight is the size. Above that, with `n` the outputs rounded up to a power of two and `f` 6 for Bulletproofs+ (9 for Bulletproofs before it):

`weight = size + floor((n × 16 × (f + 14) − 32 × (f + 2 × (log2(n) + 6))) × 4 / 5)`

| Outputs | 3 or 4 | 5 to 8 | 9 to 16 |
|---|---|---|---|
| Added to the size (f = 6) | 460 | 1,433 | 3,430 |

L2 checked it twice. For 40 pending transactions it gives the node's own weight each time. For blocks 3,834,278, 3,834,277 and 3,834,270 (105, 47 and 118 transactions, 26 of them with more than two outputs) the weights and the size of the coinbase add up to the block's weight exactly.

A `/get_transactions` answer is 9.6 to 9.9 times the size of what it holds (`api/cron/record.js:384`), so a block of 300 KB costs about 3 MB from a node. The recorder's fees part reads every new block in this way already (`api/cron/record.js:1110` to 1160), with checks worth taking over.

**First seen.** Each server instance keeps its own first sightings (`api/xmr.js:443` to 470). A fresh one has none. The V7 page keeps what it was told once, but a visitor who has just come sees a dash, or `seen here 8 s ago` for a transaction that waits since an hour. The recorder lists the pool every minute and keeps the first 16 characters of every pending id in its 1-minute blob for the audit (`snapshot`, `api/_record-core.js:541`), but not since when.

**The store** is on the free plan: 500,000 commands and 10 GB a month. The recorder uses about 5.7 GB.

**No replaced blocks.** L2 compared all 720 rows of `blockrecord` with the chain: none belongs to a block that was replaced since. So the missing hash in the attribution rows is not worth a change now.

## 3 · SCOPE

**IN**

**A. Not found, or no answer.** For `/api/xmr/block/<ref>`, its `/txs`, `/api/xmr/tx/<id>` and `/api/xmr/decoys/<id>`:
1. 404 when at least one node answered that it does not have it, and none had it. For a block that is monerod's own error for an unknown height or hash (`-2`, `-5`), for a transaction an answered list without it.
2. 503 with `{ "error": "Node unavailable" }` and `Cache-Control: no-store` when no node answered. Any other error of a node, such as a method it does not have, is no answer.
3. A block whose hash or height is not the one that was asked for is not found.
4. `decoys` answers 503 when `/get_outs` got no answer, or fewer outputs than were asked for. Ages that are all `null` are never sent.
5. The nodes are asked in the same order, for the same time, and as often as today.

**B. Payouts.** `/api/xmr/tx/<id>` gets `coinbase_outputs`: for a coinbase the piconero of each output, in the order of `outputs`, else `null`. If one of them is not a whole number that JavaScript holds exactly, it is `null` as a whole. `miner_reward` stays, and is their sum.

**C. Weights.** A new address, `/api/xmr/block/<height or hash>/weights`:

`{ height, hash, block_weight, fields: ["size","weight","fee","inputs","outputs"], rows: [[…], …], miner: { size, outputs } }`

1. One row for each transaction, in the order of the block's own `tx_hashes`. No ids: the block's answer has them.
2. **Whole or nothing.** Each transaction must be there once, mined in this block and with all of its bytes. The weights and the coinbase's size must add up to `block_weight`. If not: 503, and one log line that says which check failed.
3. Only for the newest 720 blocks, by the height that two nodes give (I-08). An older one is 404 with `{ "error": "Only the newest 720 blocks" }`. That keeps anybody from walking the chain at the nodes' expense.
4. With ten confirmations or more it is cached for a day, below that for 60 s.
5. The formula is a pure function with its own test. So is the one that reads a transaction's facts. Where the recorder's code already does it, use that, and do not copy it.

**D. First seen.**
1. The recorder's 1-minute blob gets one more key, `first`: for each pending transaction the first 16 characters of its id and the time (unix seconds) of the run that first listed it. 30 bytes an id at most, 1,500 ids at most, the longest waiting kept.
2. An id that is not in the pool any more stays for ten minutes, because nodes differ. A run that could not list the pool, or only a part, removes nothing.
3. An id keeps its first time as long as it is there. No time is made earlier, worked out or repaired.
4. `/api/feeds?src=poolrecord` with `res=1m` gets `first: { since, fields: ["id16","t"], rows }`, `since` being the first run that kept them. Everything it has today stays byte for byte. `res=10m` does not change. Without the key in the store `first` is `null`.
5. No further store command: the blob is read and written every minute today. Its rule gets one sentence that says what `t` is.

**E. Lasting tests,** all stubbed: D in `verify-record.mjs`, A and B in the files that test those addresses today, C in a new `api/_tests/verify-weights.mjs` with its own step in `.github/workflows/ci.yml`.

**OUT:** any page · the first sightings inside `/api/xmr/mempool` and `/queue`, which stay as they are · how the pool is read, its limits and its caching (a handoff of its own follows) · `identifyPool`, `Solo/Unknown` and `/api/xmr/mining/pools`, which go with the V7 release · a hash in the attribution rows · weights in the store · `vercel.json`.

**CITES:** I-01, I-04, I-05, I-06, I-08, R-01, R-02, R-03, R-04, R-07, R-08.

**PINS:** no key named `amount` in any answer · `verify-record`'s cases on the 1-minute blob, the snapshot, the audit and the store's commands · `verify-tx-parse` on `handleTx` and the pool · `verify-bounded`'s count of the size cap's name · today's keys of every answer, with their values. An assertion that names the exact keys of `poolrecord` or of a transaction may change, by the new key and nothing else. One that expects 404 where no node answered may change to 503. List each with its old and new value.

**KNOWN LIMITS,** for the pull request:
- One node's word is enough for "not found", and for a transaction's size and fee. The sum in C catches a wrong size, not a wrong fee.
- First-seen times are as fine as the recorder's minute. A transaction that came and went between two runs has none.
- After an outage of the recorder, what is pending gets the time of the first run after it.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**For this change.**

- No real node and no real store in a test. Ids, keys and hashes in fixtures are made up; block fixtures from mainnet are allowed (R-02).
- The recorder's run must not get longer: D works on the pool it has read already.
- Before the pull request, work out in section 7 what D adds to the store's traffic a month, at 100 pending transactions and at 1,500. Above 1 GB at 100: STOP and return `QUESTION:`.
- No new dependency. Under `app/src` only the version stamp changes.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] For each of the four addresses: one node says no and the others are silent gives 404, all silent gives 503 without caching, a node that has it after others said no gives 200. Fails when: silence reads as "not found".
- [ ] A method error, an HTTP 500 and a broken answer are no "no". Fails when: one of them gives 404.
- [ ] The zero hash, and a node that sends another block than the one asked for, give 404. Fails when: block 0 comes back.
- [ ] `decoys` without an answer to `/get_outs`, or with too few outputs, gives 503. Fails when: a ring of `null` ages is sent.
- [ ] `coinbase_outputs` has one entry for each output, adds up to `miner_reward`, and is `null` for every other transaction. No answer has a key named `amount`.
- [ ] The weight function gives 460, 1,433 and 3,430 above the size at 4, 8 and 16 outputs, and the right step at 1, 2, 3, 5 and 9. Fails when: an edge is off by one.
- [ ] A block's rows stand in the order of its `tx_hashes`, and their weights with the coinbase add up to the block's weight. Fails when: a row is missing, doubled or from another block, and 200 is sent.
- [ ] A size that is off by one byte gives 503 and one log line. An empty block gives 200 with no rows.
- [ ] The oldest of the newest 720 blocks is answered. The one below it is not, and no node is asked for its transactions.
- [ ] A pending id keeps its first time over later runs, over a run without a list and over nine minutes of absence, and loses it after ten. Fails when: a time gets later while the id is there.
- [ ] A blob from before this change runs cleanly, and a broken `first` is started again without touching the samples or the snapshot. Fails when: a sample or an audit is lost.
- [ ] The recorder's runs make the same store commands as before, and `poolrecord` without `first` in the store is today's answer plus `first: null`.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value.
- [ ] The section 6 commands exit 0.
- [ ] Re-judged in a fresh context by `director-quality`: silence against "no", the sum check, and that no sample or audit can be lost. No finding of Medium or higher is left.
- [ ] The head comments of `api/xmr.js`, `api/feeds.js` and `api/_record-core.js` say what is new and what it costs a node.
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

The browser gates are left to CI. The `verify` skill has no page to run on: no surface changes. If the preview can be reached, read each of the four addresses once there and give the answers' form in section 7.

## 7 · REPORT

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:

Also give: the base commit · each new assertion with the probe that failed it · each edited assertion with its old and new value · what D adds to the store a month · what one uncached call of C costs a node, for a block of 100 and of 300 KB · anything on Classic's pages that reads a 404 as "not found" and now gets a 503.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -33 (#264)

- **VERIFY:** MATCHES section 7. In production since 2026-12-22. L2 ran the job against the real lists, observers and chain with a store in memory: 226 of 240 blocks named, 19 of 19 of P2Pool's proven, and no private key in what it wrote.
- **ANSWERS.** Its note that the attribution rows hold no hash: measured here, 0 of 720 rows are of a replaced block. It waits until that changes.
- **FOLDS.** None.
- **NEXT** on `main`: how the pool is read. Every read asks for every transaction again.
