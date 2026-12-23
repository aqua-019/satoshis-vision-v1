---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-34
branch: claude/eloquent-maxwell-tn4m1v
base: main
status: done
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

- [x] For each of the four addresses: one node says no and the others are silent gives 404, all silent gives 503 without caching, a node that has it after others said no gives 200. Fails when: silence reads as "not found".
- [x] A method error, an HTTP 500 and a broken answer are no "no". Fails when: one of them gives 404.
- [x] The zero hash, and a node that sends another block than the one asked for, give 404. Fails when: block 0 comes back.
- [x] `decoys` without an answer to `/get_outs`, or with too few outputs, gives 503. Fails when: a ring of `null` ages is sent.
- [x] `coinbase_outputs` has one entry for each output, adds up to `miner_reward`, and is `null` for every other transaction. No answer has a key named `amount`.
- [x] The weight function gives 460, 1,433 and 3,430 above the size at 4, 8 and 16 outputs, and the right step at 1, 2, 3, 5 and 9. Fails when: an edge is off by one.
- [x] A block's rows stand in the order of its `tx_hashes`, and their weights with the coinbase add up to the block's weight. Fails when: a row is missing, doubled or from another block, and 200 is sent.
- [x] A size that is off by one byte gives 503 and one log line. An empty block gives 200 with no rows.
- [x] The oldest of the newest 720 blocks is answered. The one below it is not, and no node is asked for its transactions.
- [x] A pending id keeps its first time over later runs, over a run without a list and over nine minutes of absence, and loses it after ten. Fails when: a time gets later while the id is there.
- [x] A blob from before this change runs cleanly, and a broken `first` is started again without touching the samples or the snapshot. Fails when: a sample or an audit is lost.
- [x] The recorder's runs make the same store commands as before, and `poolrecord` without `first` in the store is today's answer plus `first: null`.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new value.
- [x] The section 6 commands exit 0.
- [x] Re-judged in a fresh context by `director-quality`: silence against "no", the sum check, and that no sample or audit can be lost. No finding of Medium or higher is left.
- [x] The head comments of `api/xmr.js`, `api/feeds.js` and `api/_record-core.js` say what is new and what it costs a node.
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

STATUS: DONE
MODEL: the lead and `director-quality`, each on the model pinned for its seat in CLAUDE.md's lineup. The reviewer's own MODEL line agreed with its pin in all three rounds. No fallback, and no other seat was called.
EFFORT: `director-quality` as pinned in its agent file, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: a green CI on the commit that holds this report cannot be ticked in that commit. The pull request carries the result.
REVIEW: `director-quality` · fresh context yes · 3 rounds, FAIL, FAIL, PASS · Medium 3, all closed · Low 12: 8 closed, 1 among the known limits (L2), 2 disclosed (L8, L12), 1 that goes to Aqua directly (L5) · not reproduced 0. It wrote its own probes, among them random mixes of nodes, random blocks, whole hours of the recorder against the old one, and real sockets that hang.
SCENARIO-STATUS: none, normal mode
LOOP LOG:

*Base: `9fbf5aa`, `origin/main` with #264. Everything ran on stubs or on stand-ins over local HTTP: the new code met no real node and no real store before the preview. Seven read-only requests went to production as it is, see DISCLOSED.*

- round 1 · FAIL · 2 Medium, 8 Low. Nothing was found that loses a sample, a snapshot or an audit.
  - Medium M1 · `xmr.js · findBlock · block with nothing filled in` · monerod sends one when it is busy or wants to be paid. It was taken for another block than the one asked for: 404, and no other node was asked. Reproduced. FIXED: only a result that names a block ends the walk, any other sends it on.
  - Medium M2 · `tests · guards that nothing held` · three guards could be taken out and every gate stayed green: an id in capitals, a listed entry without a usable id, a snapshot that holds only a part of the pool. Reproduced on a broken copy each. FIXED: a check for each.
  - Low L1 · `feeds.js · head comment` · a run that has nothing else to store does not store its first times either, and the comment did not say so. FIXED, with a check that they never cause a write. Among the known limits.
  - Low L2 · `_record-core.js · above 1,500` · an id without room that a node's list is without for a run comes back as a new one. Among the known limits.
  - Low L3 · `_record-core.js · bytes an id` · one that has left takes more than 30 bytes. Measured and pinned: see DECISIONS, D.
  - Low L4 · `_weights.js · head comment` · it said too much of what the sum catches. FIXED, also in the known limits.
  - Low L5 · goes to Aqua directly.
  - Low L6 · `tests · time limits` · nothing held the 25 s of the weights. FIXED, and the 6 s a node and 12 s in all of the four lookups with it.
  - Low L7 · `record.js · which snapshot` · nothing held that the job hands over the one of the run before. FIXED.
  - Low L8 · `detail-map.ts:15 · stale comment` · out of scope, see DISCLOSED.
- round 2 · FAIL · 1 Medium, 3 Low. M1 and M2 closed. The server code held in every probe.
  - Medium M3 · `tests · a node that hangs` · the stand-in ended the wait itself. So the time limits' tests stayed green with a timer that cuts nothing off, with a request that is not bound to it, and with a body that is read without it. Reproduced on three broken copies: all 17 gates green. FIXED: in the tests a node that hangs is cut off by the code's own timer or not at all, and a second kind begins its answer and never ends it. The copies now turn 6, 6 and 2 checks red in one gate and 2, 2 and 1 in the other. The same three breaks of the block's lookup and two of `/get_outs` are red as well.
  - Low L9 · `_record-core.js · above 1,500` · the comment said that a time is never a later one. FIXED, there and in the known limits.
  - Low L10 · `_weights.js · head comment` · the sum does not catch a wrong size from a node that gives a wrong block weight with it. FIXED, there and in the known limits.
  - Low L11 · `tests · a "no" and then an unfilled block` · nothing held that the "no" still counts. FIXED, for each kind of broken answer.
  - Then, on my own account, every small break of the changed lines was tried, one at a time (747 copies). Those that no gate noticed were read one by one. Most change nothing. The others got a check: that `/block/<ref>` keeps its `no-store`, that the transactions are asked for in decoded form, what is no height, a payout of nothing, what an HTTP error says beside it, and how a node is marked.
- round 3 · PASS · nothing of Medium or higher, 1 Low. All of the earlier findings that were to be fixed are closed. The server code is, token for token, that of round 2.
  - What the reviewer ran anew: 2,000 random mixes of nodes that say no, fail or stay silent, 1,200 random blocks, and 200 minutes of the recorder with 78 audits against the old one. Nothing wrong was found. Of twelve broken time limits eleven turn a gate red, and the twelfth changes nothing. With the real `fetch` and the real clock, against a server that hangs, the answers are a 503 after 12.0 s and after 25.0 s, as in the tests. It ran the 747 copies again on the final tests: 46 go unnoticed, and it read them all. One belongs to L12, the others change nothing for a caller.
  - Low L12 · `verify-tx-parse.mjs · guards without a check` · three breaks that no gate would notice. The code is right in all three. DISCLOSED.

*What a caller gets. The real handlers behind a local HTTP server, with six stand-in nodes and a stand-in store that speak HTTP too.*

| Request | Answer |
|---|---|
| block by height, by hash, and `/txs` | 200, as before |
| a miner's transaction | 200, `coinbase_outputs` has its three payouts, their sum is `miner_reward` |
| another transaction | 200, `coinbase_outputs` is null |
| decoys | 200, 16 ages |
| weights of a block of 120 transactions | 200, 120 rows, the sum fits; 2 `get_info`, 1 `get_block`, 2 `/get_transactions`; `s-maxage=86400`, and 60 for the newest block |
| weights of an empty block | 200, no rows, no `/get_transactions` |
| weights of the 720th block / the 721st | 200 / 404 `Only the newest 720 blocks`, by height without asking for the block, by hash without asking for its transactions |
| the zero hash, plain and with `/weights` | 404 |
| a height or an id that nobody has | 404, after all six said so |
| every node refuses, sends a 500, a web page, "busy" or a block with nothing filled in, or does not have the method | 503 `Node unavailable`, `no-store`, on each address |
| two busy nodes, the third has it | 200 on each address |
| the fourth node says no, the others refuse | 404 on each address |
| five nodes say no, the last one has it | 200 on each address |
| decoys, `/get_outs` one output short | 503, `no-store` |
| every node hangs, or begins an answer and never ends it | 503 after 12 s |
| the first says no, the others hang | 404 after 12 s |
| the block comes, its transactions hang or never end | 503 `Weights unavailable` after 25 s, one log line: `check failed: transactions` |
| weights with a parameter | 400 |

*The recorder and its feed, sixteen minutes on the same stand-ins, starting from a blob as it is stored today:* one read and one write of the blob in every minute, except the second of two minutes without a list, which writes nothing, as today. An id kept its time over runs without a list and over its absence, and was dropped by the run ten minutes after the first that missed it. A broken `first` was begun again with all samples and the snapshot in place.

*Classic's pages, in a browser, the old `api/` against the new one on the same stand-ins.*

| On `/live/mempool/tx/<id>` | Before | Now |
|---|---|---|
| no node has the transaction | 404, "Not returned by the node" | the same |
| no node answers | 404, "Not returned by the node" | 503, the same words |
| `/get_outs` gives nothing | sixteen rows of dashes, with "no" under UNLOCKED | "decoy ages unavailable from the node" |

The pages never told a 404 from anything else: `getJSON` (`app/src/data/http.ts:11`) turns every answer that is not a success into `null`. So nothing reads as "not found" that did not before, and nobody is told the difference yet. On `v7`, `ask()` in `app/src/moneromempool/reads.ts` takes 404 for "none" and everything else for "failed": there the 503 will show by itself.

*What D adds to the store a month.* A simulation through the real `firstAfter`, one read and one write a minute for 31 days. Ids that left the pool less than ten minutes ago are kept too.

| Pending | Ids kept | Bytes on average (an id) | A month |
|---|---|---|---|
| 100, 17.5 new ones a minute | about 210 | 3,600 (17.1) | 0.33 GB |
| 100, all of them fresh | about 600 | 9,900 (16.5) | 0.89 GB |
| 1,500, 17.5 new ones a minute | 1,499 | 24,130 (16.1) | 2.16 GB |

The stop line, 1 GB at 100, holds. A page that reads the feed all the time would add as much again for each edge region; none does today. **At 1,500 for a whole month the store would pass its plan:** 5.7 GB for the recorder and 0.4 for the claims job as they are, 2.4 more for the snapshot's own ids, which are there today, and 2.16 for this: about 10.6 of 10 GB. Without this change it would be about 8.5.

*What one uncached call of C costs a node.* 9.6 to 9.9 bytes for each byte of the transactions (`api/cron/record.js:384`), about 200 bytes a transaction for the block itself.

| | Block of 100 KB | Block of 300 KB |
|---|---|---|
| Transactions, at 1.9 to 2.8 KB each | 36 to 53 | 107 to 158 |
| Questions | 2 `get_info`, 1 `get_block`, 1 `/get_transactions` | the same, with 2 `/get_transactions` |
| Answer | about 1 MB | about 3 MB |

The block read on the preview fits: 302 KB, 145 transactions, two questions for them.

All but one `get_info` come from the node that is first in line. While somebody asks every minute, a block costs that about twenty times before it is ten deep, then once a day, for each edge region. A batch is read to 8 MB: 100 transactions of more than about 850 KB together would not come, and the answer would be 503. No block can hold that while the chain's limit is near today's 600 KB.

*Section 6.* Once, on the tree of the code commit: `npm run typecheck`, `npm run build`, `npm run verify:static`, `npm run verify:bundle` and the 17 gates in `api/_tests/`. Every one exits 0. With the stamp in place `typecheck` and `verify:static` ran again, because a static gate reads the version number and the log.

*The preview of the code commit. Each address was read once, with real nodes and with production's store, which it only reads.*

| Address | Answer |
|---|---|
| `/api/xmr/block/3834343` | 200, 145 ids, `block_weight` 301,981 |
| the same with `/txs?limit=2` | 200, the first 2 of 145 ids |
| the same with `/weights` | 200, 145 rows `[size, weight, fee, inputs, outputs]` and `miner: { size: 1615, outputs: 39 }`. Added up apart from the code, the weights and the 1,615 make 301,981. The sizes alone would make 283,712: the block has transactions with 3, 4, 5, 6, 11 and 16 outputs |
| `/api/xmr/tx/<its miner's transaction>` | 200, `coinbase_outputs` with 39 payouts. Their sum is the block's reward, 651,047,017,593 |
| `/api/xmr/tx/<its first transaction>` | 200, `coinbase_outputs: null`. Size, fee, inputs and outputs are those of the first row |
| `/api/xmr/decoys/<the same one>` | 200, 16 ages, from 50 to 396 blocks |
| `/api/xmr/block/<64 zeros>` | 404 `Block not found`, `no-store` |
| `/api/xmr/tx/<an id nobody has>` | 404 `Transaction not found`, `no-store` |
| `/api/xmr/block/3833000/weights` | 404 `Only the newest 720 blocks`, `no-store` |
| `/api/feeds?src=poolrecord&res=1m` | 200, the samples and the rule as today, `first: null`: the recorder does not run on a preview |

UNVERIFIED on a deployment: the 503, because the nodes answered, and `first` with times in it, which begins with the first run in production. Both were seen on the stand-ins.

*New assertions and for each a broken copy that failed it: 443, and one more in an older case (M12). 210 broken copies. Each copy had one change and stood outside the repo.*

```
verify-tx-parse.mjs: 215 checks in 82 lines, 69 broken copies
34a · block/3828631: one node says no, the others are silent → 404 (and 4 more like it) <- the last node asked decides (block)
34b · block/3828631: all are silent → 503, not cached (and 4 more like it) <- silence reads as "not found"
34c · block/3828631: and each of the six was asked once, in order (and 4 more like it) <- the nodes are asked twice (block)
34d · block/3828631: a node that has it after four said no → 200, cached as ever (and 4 more like it) <- a block gets the cache time of its weights
34e · block/3828631: a method it does not have is no "no" → 503 (and 2 more like it) <- any error of a node is a "no" (block)
34e · block/3828631: and after a method it does not have the next node is asked → 200 (and 2 more like it) <- only the first node is asked (block)
34e · block/3828631: a busy node is no "no" → 503 (and 4 more like it) <- any error of a node is a "no" (block)
34e · block/3828631: and after a busy node the next node is asked → 200 (and 4 more like it) <- only the first node is asked (block)
34e · block/3828631: an HTTP 500 is no "no" → 503 (and 4 more like it) <- silence reads as "not found"
34e · block/3828631: and after an HTTP 500 the next node is asked → 200 (and 4 more like it) <- only the first node is asked (block)
34e · block/3828631: an HTTP 404 is no "no" → 503 (and 4 more like it) <- silence reads as "not found"
34e · block/3828631: and after an HTTP 404 the next node is asked → 200 (and 4 more like it) <- only the first node is asked (block)
34e · block/3828631: a null is no "no" → 503 (and 4 more like it) <- silence reads as "not found"
34e · block/3828631: and after a null the next node is asked → 200 (and 4 more like it) <- only the first node is asked (block)
34e · block/3828631: an empty answer is no "no" → 503 (and 4 more like it) <- silence reads as "not found"
34e · block/3828631: and after an empty answer the next node is asked → 200 (and 4 more like it) <- only the first node is asked (block)
34e · block/3828631: an error without a code is no "no" → 503 (and 2 more like it) <- any error of a node is a "no" (block)
34e · block/3828631: and after an error without a code the next node is asked → 200 (and 2 more like it) <- only the first node is asked (block)
34e · block/3828631: a result without a block is no "no" → 503 (and 2 more like it) <- a result without a block is "not found"
34e · block/3828631: and after a result without a block the next node is asked → 200 (and 2 more like it) <- a result that is no answer ends the walk (block)
34e · block/3828631: a busy node, that fills in nothing is no "no" → 503 (and 2 more like it) <- a result without a block is "not found"
34e · block/3828631: and after a busy node, that fills in nothing the next node is asked → 200 (and 2 more like it) <- a result that is no answer ends the walk (block)
34e · block/3828631: a block that is not OK is no "no" → 503 (and 2 more like it) <- the status of a block is not looked at
34e · block/3828631: and after a block that is not OK the next node is asked → 200 (and 2 more like it) <- the status of a block is not looked at
34e · block/3828631: a block without its hash is no "no" → 503 (and 2 more like it) <- a block may be without its hash
34e · block/3828631: and after a block without its hash the next node is asked → 200 (and 2 more like it) <- a block may be without its hash
34e · block/3828631: a block without its height is no "no" → 503 (and 2 more like it) <- a block may be without its height
34e · block/3828631: and after a block without its height the next node is asked → 200 (and 2 more like it) <- a block may be without its height
34e · block/3828631: a block below zero is no "no" → 503 (and 2 more like it) <- a block below zero is a block
34e · block/3828631: and after a block below zero the next node is asked → 200 (and 2 more like it) <- a block below zero is a block
34e · block/3828631: the error for a hash is no "no" → 503 (and 1 more like it) <- -2 and -5 are a "no" for a height and a hash alike
34e · block/3828631: and after the error for a hash the next node is asked → 200 (and 1 more like it) <- only the first node is asked (block)
34e · block/3828631: and none of these takes back the "no" of the node before → 404 (and 4 more like it) <- a block with nothing filled in takes back the "no" before it
34t · block/3828631: a node that hangs is given 6 s, and all of them together 12 → 503 (and 4 more like it) <- the timer of the block lookup cuts nothing off
34t · block/3828631: a node whose answer never ends is given 6 s, and all of them together 12 → 503 (and 4 more like it) <- the time of the block lookup ends with the head of the answer
34t · block/3828631: the first says no and the others hang: 404 after 12 s (and 4 more like it) <- the first "no" ends the walk (block)
34e · block/<hash>: the error for a height is no "no" → 503 <- -2 and -5 are a "no" for a height and a hash alike
34e · block/<hash>: and after the error for a height the next node is asked → 200 <- only the first node is asked (block)
34e · tx/<id>: an OK and nothing else is no "no" → 503 (and 1 more like it) <- an OK and nothing else is a "no"
34e · tx/<id>: and after an OK and nothing else the next node is asked → 200 (and 1 more like it) <- an answer that is none ends the walk (transaction)
34e · tx/<id>: a list that is no OK is no "no" → 503 (and 1 more like it) <- the status of the answer is not looked at
34e · tx/<id>: and after a list that is no OK the next node is asked → 200 (and 1 more like it) <- an answer that is none ends the walk (transaction)
34e · tx/<id>: a list without a status is no "no" → 503 (and 1 more like it) <- the status of the answer is not looked at
34e · tx/<id>: and after a list without a status the next node is asked → 200 (and 1 more like it) <- an answer that is none ends the walk (transaction)
34e · tx/<id>: a list of what cannot be read is no "no" → 503 (and 1 more like it) <- a list that cannot be read is a list without it
34e · tx/<id>: and after a list of what cannot be read the next node is asked → 200 (and 1 more like it) <- the first transaction of a list is ours (as before)
34e · tx/<id>: another id that is missed is no "no" → 503 (and 1 more like it) <- any id that is missed is a "no"
34e · tx/<id>: and after another id that is missed the next node is asked → 200 (and 1 more like it) <- an answer that is none ends the walk (transaction)
34e · tx/<id>: a list that is none is no "no" → 503 (and 1 more like it) <- a list that is none counts by its missed_tx
34e · tx/<id>: and after a list that is none the next node is asked → 200 (and 1 more like it) <- an answer that is none ends the walk (transaction)
34f · block/<zero hash>: the node sends block 0 → 404 <- the zero hash is taken for height 0
34g · block/<ref>: a node that sends another block → 404 (and 1 more like it) <- whatever block comes is the one that was asked for
34h · block/nonsense: 404, and no node is asked (and 9 more like it) <- what is neither a height nor a hash is asked for
34f · block/<zero hash>/txs: the node sends block 0 → 404 <- the zero hash is taken for height 0
34i · a block hash in capitals is the same hash <- a hash in capitals is another hash
34i · tx/<id in capitals>: the same transaction, whether the node sends its id in small letters or as it was typed <- an id in capitals is another id
34i · tx/<id in capitals>: and missed is missed <- an id is missed only as it was typed
34i · decoys/<id in capitals>: the same transaction, whether the node sends its id in small letters or as it was typed <- an id in capitals is another id
34i · decoys/<id in capitals>: and missed is missed <- an id is missed only as it was typed
34j · tx/<id>: a node that sends another transaction → 404 (and 1 more like it) <- the first transaction of a list is ours (as before)
34k · tx/<id>: of two transactions the one that was asked for is read <- the first transaction of a list is ours (as before)
34u · tx/<id>: a node that does not have the method is asked last, for a block first as ever <- a node without the method is marked down for everything
34u · tx/<id>: and first again once it has answered <- a node that lacked the method once is last for good
34u · tx/<id>: one that sent something else is asked last <- a node that sends something else is not marked down
34u · tx/<id>: so is one that was silent, until it answers, if only with a no <- a silent node keeps its place
34l · decoys/<id>: every member has its age <- an age is one block too high
34m · decoys/<id>: no answer to /get_outs → 503, not cached <- ages are sent whatever /get_outs gave (as before)
34m · decoys/<id>: an HTTP 500 to /get_outs → 503, not cached <- ages are sent whatever /get_outs gave (as before)
34m · decoys/<id>: no outputs to /get_outs → 503, not cached <- ages are sent whatever /get_outs gave (as before)
34m · decoys/<id>: one output too few to /get_outs → 503, not cached <- the number of outputs is not counted
34m · decoys/<id>: one too many to /get_outs → 503, not cached <- more outputs than were asked for are taken
34m · decoys/<id>: outputs without a height to /get_outs → 503, not cached <- the heights of the outputs are not checked
34m · decoys/<id>: outputs below zero to /get_outs → 503, not cached <- an output below zero has an age
34m · decoys/<id>: an output that is none to /get_outs → 503, not cached <- the heights of the outputs are not checked
34m · decoys/<id>: for /get_outs a node that hangs is given 8 s, and all of them together 12 → 503 <- the timer of /get_outs cuts nothing off
34m · decoys/<id>: for /get_outs a node whose answer never ends is given 8 s, and all of them together 12 → 503 <- the time of /get_outs ends with the head of the answer
34n · decoys/<id>: without a height that two nodes give there is no age → 503 <- ages are sent without a tip (as before)
34o · coinbase_outputs: one entry for each output, in their order, and miner_reward is their sum <- the payouts are sorted
34p · coinbase_outputs: all 740 of a P2Pool block <- only the first 100 payouts are given
34q · coinbase_outputs: one that is too big to hold exactly makes it null as a whole (and 4 more like it) <- a payout that is no exact number is passed on
34r · coinbase_outputs: null for a transaction that is no coinbase <- an ordinary transaction has payouts too
34s · /api/xmr/tx/<id> gives them, one of nothing too, and no key of the answer is named amount <- a payout of nothing makes them null

verify-weights.mjs: 65 checks in 61 lines, 72 broken copies
W1 · Bulletproofs+: nothing up to 2 outputs, then 460 for 3 and 4, 1,433 for 5 to 8, 3,430 for 9 to 16 <- three outputs are free too
W1 · Bulletproofs (type 3): 537, 1,664 and 3,968 at the same steps (and 2 more like it) <- Bulletproofs are reckoned as Bulletproofs+
W1 · before Bulletproofs (type 0) the weight is the size, whatever the outputs (and 2 more like it) <- transactions from before Bulletproofs are charged too
W1 · a type this rule does not know has no weight <- a type of proof that is not known weighs its size
W1 · neither have numbers that no transaction has <- seventeen outputs are reckoned with
W2 · the recorder's facts, and inputs, outputs and weight beside them <- inputs and outputs are swapped
W2 · the bytes may come in two parts <- bytes in two parts are not read
W2 · with one part missing there is no size, so no weight <- numbers no transaction has are reckoned with
W2 · one from before RingCT: the fee is what the outputs leave of the inputs, the weight its size <- a transaction from before RingCT has no weight
W2 · amounts that cannot be held exactly give no fee <- amounts that cannot be held exactly give a fee
W2 · what cannot be read is null, and nothing throws <- outputs that are no list are counted
W3 · by height: one row for each transaction, in the order of tx_hashes, though the node sends them backwards <- the rows stand as the node sent them
W3 · and nothing is logged <- every answer writes a line
W3 · it costs 2 get_info, 1 get_block and 1 get_transactions <- the block is asked for twice
W3 · no key is named amount <- a key is named amount
W3 · by hash, in capitals too: the same <- a hash in capitals is another hash
W3 · an empty block, a real one: 200 with no rows, and its coinbase measures what the chain says it weighs <- a key is named amount
W3 · for which no node is asked for transactions <- nodes are asked for the transactions of an empty block
W3 · 250 transactions: 250 rows in order <- only the first batch is read
W3 · read in three batches of at most 100, each asked for once <- all transactions are asked for at once
W3 · a node that leaves one out is followed by the next, which then keeps the lead <- every batch begins with the block's node again
W3 · the node that had the block is the first to be asked for its transactions <- the node that gave the block has no lead
W4 · one is missing, with every node: 503 and one line <- the transactions of an answer are not counted
W4 · one is there twice, with every node: 503 and one line <- a transaction that comes twice counts once
W4 · one is there twice in place of another, with every node: 503 and one line <- a transaction may stand twice
W4 · one is a stranger, with every node: 503 and one line <- a stranger is taken
W4 · one is still in the pool, with every node: 503 and one line <- one that is still pending is taken
W4 · one is from the block before, with every node: 503 and one line <- one from another block is taken
W4 · the node does not say which block one is in, with every node: 503 and one line <- one whose block nobody says is taken
W4 · one came without its bytes, with every node: 503 and one line <- one without its bytes is taken
W4 · one came without its fee, with every node: 503 and one line <- one without a fee is taken
W4 · one cannot be read, with every node: 503 and one line <- one that cannot be read is not looked at
W4 · no node answers for the transactions: the same <- transactions that did not come are left out of the rows
W4 · every node fails for the transactions: the same <- transactions that did not come are left out of the rows
W4 · one size is off by one byte: 503 and one line, and nobody is asked again <- after a failed sum everything is read again
W4 · so it is when the block says one more <- the sum is not checked
W4 · a kind of proof that is newer than the rule: 503 and one line <- a proof that is not known goes to the sum
W4 · a block that counts one transaction more than it names: 503, one line, and no transaction is asked for <- the block's list is not held against its count
W4 · a block that names one twice: 503, one line, and no transaction is asked for <- a block may name a transaction twice
W4 · a block that comes without its bytes: 503, one line, and no transaction is asked for <- a coinbase that cannot be measured is not noticed
W4 · a block that does not say when it was made: 503, one line, and no transaction is asked for <- a coinbase that cannot be measured is not noticed
W4 · a block that comes without the miner's transaction: 503, one line, and no transaction is asked for <- a coinbase that cannot be measured is not noticed
W4 · a block that has not one byte of the miner's transaction: 503, one line, and no transaction is asked for <- a miner's transaction of no bytes is one
W5 · the oldest of them is answered <- the oldest of the 720 is refused
W5 · the one below it is not, and no node is asked for it <- a block that is too old is asked for first
W5 · asked for by its hash, no node is asked for its transactions <- by hash every block of the chain is answered
W5 · kept for a minute, and for a day from the tenth confirmation on <- the day begins with the eleventh confirmation
W5 · without a height that two nodes give: 503 <- without a height nothing is checked
W5 · when no node answers for the block: 503 <- silence reads as "not found"
W5 · when they are busy, and send one with nothing filled in: 503 too <- a block with nothing filled in is another block
W5 · when only the first of them is: the next one is asked <- a result that is no answer ends the walk
W5 · a height that is not there yet: 404 <- a node's "no" reads as silence
W5 · the zero hash, for which a node sends block 0: 404 <- whatever block comes is the one that was asked for
W5 · a node that sends another block: 404 <- whatever block comes is the one that was asked for
W5 · a block beside the chain: 404 <- a block beside the chain is answered
W5 · neither a height nor a hash: 404, and no node is asked <- nonsense is asked for
W5 · it takes no parameter <- it takes parameters
W6 · every node hangs over the transactions: 503 and one line <- transactions that did not come are left out of the rows
W6 · every node hangs over the transactions: each has 8 s for a batch, and after 25 s it is over <- the timer of the transaction walk cuts nothing off
W6 · their answers never end: 503 and one line <- transactions that did not come are left out of the rows
W6 · their answers never end: each has 8 s for a batch, and after 25 s it is over <- the time of the transaction walk ends with the head of the answer

verify-record.mjs: 163 checks in 70 lines, 68 broken copies
M12 · positive control: a node may leave out which block a transaction is in <- one whose block is not said is refused
F1 · 1,500 ids, ten minutes, two fields <- the fields are named otherwise
F1 · stored: the ids of one run as one string, under its seconds from since <- since is the last run
F1 · answered: one row an id, the longest waiting first <- the fields are named otherwise
F1 · over two hundred later runs it keeps its time <- every run gives an id its own time
F1 · over runs that could not list the pool too <- a run without a list forgets everything
F1 · such a run changes nothing at all <- a pool that could not be listed is an empty one
F1 · and half an hour of them takes nothing away <- a pool that could not be listed is an empty one
F1 · an empty pool, listed whole, begins the record <- an empty pool does not begin the record
F1 · a run without a list does not, nor does a part of one <- a part begins the record
F1 · no time is made earlier: since is the first run that kept them <- the rows are given by id
F1 · a listed entry without a usable id is passed over, and spoils nothing <- an entry without an id counts as one
F2 · stored apart, under the first run that missed it <- since is the last run
F2 · nine minutes after that run it is still there, with its time <- an id goes after nine minutes
F2 · ten minutes after it is not <- an id goes after eleven minutes
F2 · back after nine minutes: its first time, not a later one <- an id that comes back gets a later time
F2 · back after ten: new <- an id that comes back after ten minutes gets its old time
F2 · the ten minutes begin again when it has been back <- an id that is back is still counted as gone
F2 · and end again <- an id goes after eleven minutes
F2 · past the ten minutes a run without a list removes nothing, nor does a part <- the ten minutes end without a whole list too
F2 · the next whole list does <- a run without a list forgets everything
F2 · half an hour of parts without it: still there <- an id goes as soon as the pool is without it
F2 · a part adds what is new and calls nothing gone <- a part adds nothing
F2 · a part that has it brings it back <- a part does not bring an id back
F3 · 1,490 are waiting and 20 come: the 1,490 stay, ten of the new ones find room <- one id less is kept
F3 · whatever the order of the list <- the youngest are kept, not the longest waiting
F3 · when there is room again, the ones that had none have no time: a later one would be wrong <- one id less is kept
F3 · one that was not pending a minute before gets its time <- after a cut nobody gets a time
F3 · without the list of the run before nobody can tell: no time <- without the last list a new id gets a time all the same
F3 · nor when it was only a part: the ones it is without may have waited all along <- a part of the last list is taken for the whole
F3 · once they have left, the record has everybody's time again <- that ids had no room is never forgotten
F4 · precondition: all 1,500 are kept as they are <- one id less is kept
F4 · every id with a time of its own: 44999 bytes for 1,500 ids <- the rows are stored unpacked beside the packed ones
F4 · precondition: all 1,500 are kept <- one id less is kept
F4 · ten of them missed since, by a run each: 45128 bytes, at most 14 more for each of those runs <- the rows are stored unpacked beside the packed ones
F4 · an hour of 17 new ones a minute: 16.9 bytes an id, 272 ids <- an id goes as soon as the pool is without it
F5 · positive control: the good one is read <- the rows are given by id
F5 · a text: the feed has none (and 21 more like it) <- a broken record is an empty one
F5 · a text: a whole list begins it again (and 21 more like it) <- those that stand first in the list are kept
F5 · a text: a part or no list leaves none (and 21 more like it) <- a part begins the record
F5 · and what is handed in is not changed <- what is handed in is changed
F6 · precondition: the fixture has no such key <- fixture: the old blob has the key
F6 · minute 0: 200, a sample, one read and one write as ever (and 4 more like it) <- the first times are read again from the store
F6 · minute 0: nothing but its one line is logged (and 4 more like it) <- the first times write a line of their own
F6 · after five of them each id has the time of the run that first listed it <- an id that comes back gets a later time
F6 · since is the first of them; five more samples, and the snapshot of the last list <- a blob without a good record is begun again
F6 · a read that hands out no list begins none <- the job takes no list for an empty one
F6 · while one is without a time, the snapshot of the run before tells who is new <- the job hands over the snapshot of this run
F7 · a run with a good one: a sample, a block with its audit, and the next snapshot <- fixture: no block to audit
F7 · which goes on with it <- the job forgets what is stored
F7 · none, as before this change: the same answer and the same store commands (and 5 more like it) <- a broken record costs the snapshot
F7 · none, as before this change: the same samples, snapshot and meta (and 5 more like it) <- a blob without a good record is begun again
F7 · none, as before this change: the same audited row (and 5 more like it) <- a broken record costs the snapshot
F7 · none, as before this change: and the first times begin with this run (and 5 more like it) <- the job keeps no first times
F8 · no list: the blob is written for its snapshot, the first times are as they were <- the ten minutes end without a whole list too
F8 · no list and nothing to store: no write <- the first times cause a write
F8 · precondition: a pool read in part, of which every id is known <- the read hands out only the ids it has read
F8 · a part: what is stored stays, and every id that was listed is added, read or not <- the job takes a part for the whole
F8 · those and no others <- the job takes a part for the whole
F8 · a part and nothing else to store: no write, its ids wait for the next run <- the first times cause a write
F8 · precondition: a pool read whole <- fixture: the pool is read only in part
F8 · a whole list and nothing else to store: no write either <- a whole list is a reason to write
F8 · a run that does not read the pool carries them on <- the job forgets what is stored
F9 · no such key in the store: today's answer to the byte, and first: null (and 2 more like it) <- the key is left out where the store has none
F9 · one row an id, those that left less than ten minutes ago too <- the fields are named otherwise
F9 · the rule gets a sentence, everything else is as today to the byte <- the rule does not get its sentence
F9 · one sentence, that says what t is <- the rule gets two sentences
F9 · the same caching, and one read of the store <- the answer is cached for longer
F9 · the 10-minute answer is today's, whatever the store holds <- the 10-minute answer has them too
F9 · an empty store: today's answer and first: null <- the answer of an empty store has no such key
F9 · and for 10 minutes today's <- and the 10-minute one has it
V1 · the edited one: poolrecord: exact envelope keys <- the feed leaves out first where the store has none
```

*Edited assertion, one.*

| Where | Old value | New value |
|---|---|---|
| `verify-record.mjs`, V1, "poolrecord: exact envelope keys" | `source, status, res, updatedAt, rule, fields, samples` | the same and `first` |

No assertion expected a 404 where no node answered, so none changed to 503.

DECISIONS:

Mine, where the brief left room:

- **A.** 64 digits are always a hash, never a height. `-2` is a "no" only for a height and `-5` only for a hash: for a height, `-5` is an error inside the node. The first block a node gives ends the search, also when it is another one: 404. A block without its hash or its height, or with a status other than OK, is what a busy node sends. It is no answer, and the next node is asked. A node whose list is without the transaction is followed by the next, as today. An answer that has only the old `txs_as_json` is none. `decoys` also gives 503 for more outputs than were asked for, for an output without a height, and when no height is known that two nodes give: none of these has ages to send.
- **C.** A block beside the chain is `Block not found`. A failed check is 503 `Weights unavailable`, without a second try. Each transaction has to say which block it is in; the recorder goes on taking one that does not. A kind of proof that the rule does not know fails the check named `weight`. A transaction from before RingCT gets its fee from its open amounts.
- **D.** Stored in a packed form, 16 to 17 bytes an id instead of 30: the ids of one run as one string, under its seconds from `since`. The answer has them in the form of the brief. The record is begun by a whole list only, or its first times would look like arrivals. A part of a list, or one that another node's count speaks against, adds ids and brings them back, but calls none gone. It never causes a write. So a run that has nothing else to store, such as the second in a row for which no node gave its fee tiers, leaves its new ids to the next one, and the rule sentence says "first listed and stored". An id that had no room among the 1,500 gets no time later either, because it would be wrong. The one exception is an id that a node's whole list is without for a run: it comes back as a new one. An id that has left the pool, alone with its two times, takes up to 43 bytes. That is at most 14 more for each of the last ten runs that missed one, and 1,500 ids together stay far below 30 each. The feed's rule has its new sentence only where there are first times, so an answer without them is today's to the byte.

For Aqua and L2:

- Nothing was ruled during the session.

LEDGER-LINE: none. For L2 to weigh as an invariant: "a lookup says 404 only on a node's word; when no node answers it says 503, and neither is cached".
INFERRED: "The newest 720 blocks" are the heights from the block count less 720 on, the count being the one two nodes give. "Cached for a day" is `s-maxage=86400` alone, without a stale time after it. "Gets one sentence" is one sentence in the answer, not a second rule. The weight rule is monerod's `get_transaction_weight_clawback` as the brief gives it; its form for older proofs, and that older transactions weigh their size, is from memory of the same function.
SCOPE SWEEP: `api/xmr.js`, `api/_weights.js` (new), `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js` (its head comment only), the three test files, one step in `ci.yml`, this file, `handoffs/LOG.md` and the version stamp. No page, no `vercel.json`, no dependency, no size ceiling. `/api/xmr/mempool` and `/queue` keep their own first sightings.
DISCLOSED:

- **Moved code.** The recorder's checks of a mined block are now two functions in `api/_record-core.js` that the new address uses too, as C5 asks. The two copies of the walk through the nodes, one for a transaction and one for its decoys, are one.
- **A stale comment is left:** `app/src/mempool/detail-map.ts:15` names `handleTx` and `handleBlockDetail`, which are gone. `app/src` is out of scope.
- **Two of the new checks threw instead of turning red** on a broken copy. The proof run found them, and they are fixed.
- **Seven read-only requests went to production,** six to `/api/xmr/emission` and one to `/api/xmr/network`, to learn how the edge caches an answer. They used a share link that the Vercel tool makes for a deployment's own address; it ends by itself within a day.
- **An older gap is left:** when a node sends a transaction with the right id but without usable JSON, `/tx` answers 200 with a fee of 0 and no outputs, and `/decoys` 200 without inputs, as before this change.
- **One check was added to an older case:** that the recorder takes a node's answer that leaves out the block of a transaction. No case held that, and the moved code had to keep it.
- **Three guards have no check** (L12). The code is right, but no gate would notice if it took a block's height as text or as a fraction, or if it marked a node as down because it does not have a transaction or has sent a block with nothing filled in. The first needs a node that sends what monerod does not. The two others would change the order of the next questions for a while. It was left as it is, because a change to the tests after the last allowed round would not have been judged. Closing the first is one more entry in group 34's list of broken answers, `blockOf({ height: String(HEIGHT) })`.
- **The gates of the browser did not run here.** CI runs them.

PR: https://github.com/aqua-019/satoshis-vision-v1/pull/267, a draft into `main`

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -33 (#264)

- **VERIFY:** MATCHES section 7. In production since 2026-12-22. L2 ran the job against the real lists, observers and chain with a store in memory: 226 of 240 blocks named, 19 of 19 of P2Pool's proven, and no private key in what it wrote.
- **ANSWERS.** Its note that the attribution rows hold no hash: measured here, 0 of 720 rows are of a replaced block. It waits until that changes.
- **FOLDS.** None.
- **NEXT** on `main`: how the pool is read. Every read asks for every transaction again.
