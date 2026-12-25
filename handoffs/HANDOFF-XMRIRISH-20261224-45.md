---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-45
branch: claude/tender-einstein-qi1ftr
base: main
status: in_progress
archived: false
mode: normal
outcome: "Between two whole readings of the pool the site asks the nodes only for the ids and for the transactions it does not have yet, no address of its API gives a made-up figure about mining, and a lock is never taken for none."
written_by: cowork
owner: claude-code
---

# HANDOFF — read only what is new in the pool, and three wrong answers less

Base: `origin/main` at `7b0c88b` (`7b0c88b3362d45e551d55901b0d5c1acd21a4394`, the #272 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261224-45.md` first.

One writing worker is enough. Server code only: no page changes. Another session works on `v7` at the same time. It touches no file under `api/`.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge.

## 1 · GOAL

- **The pool costs the nodes a fraction of today,** and nobody who looks at the page can tell.
- **Two addresses that nothing uses and that say wrong things are gone.**
- **A lock is said as it is:** a very large one does not blank its whole block, and a record that cannot be read does not say `0`.

## 2 · CONTEXT

Measured by L2 on 24 Dec on production and at the base. Re-measure a line number before relying on it.

- **Who reads.** `sharedPool` (`api/xmr.js` 1929) serves `''`, `mempool`, `mempool/recent`, `mempool/projected`, `mempool/queue` and `mempool/seat/<id>`. While somebody has the page open it reads anew about every 3 s, by `readPool` (1324): `get_info`, the whole of `/get_transaction_pool`, the stats of a second node, and the fee estimate. All eight of L2's readings were `pool_source: pool`.
- **What that weighs.** By the recorder's 499 samples of the last 3.5 days the pool holds 143 KB in 56 transactions on average, 307 KB at the 90th percentile and 1,473 KB in 609 at the most. A new transaction comes every 3.3 s and has 2.5 KB. With the factors in `api/_bounded.js` (5.4 answer bytes for a transaction byte in the whole list, 9.7 in a batch) that is about 770 KB for a whole reading, and about 26 KB for the ids and what is new. With somebody always there it is about 22 GB a day against 1 GB.
- **What is there already.** `fetchPoolHashesJson`, the batches of `hydratePoolHashes`, and the judge of `newPoolSizes`, which holds I-07. `fetchRestrictedPool` uses them for nodes that refuse the whole list. It knows nothing between two readings.
- **Weights.** An entry out of a batch has `weight: null` today. `txWeight` in `api/_weights.js` works it out by the network's own rule. L2 held it against the node's own word for 99 pending transactions, 7 of them with more than two outputs: none differed.
- **Arrival times.** The nodes give none (0 of 62 rows), so an entry out of a batch lacks nothing there.
- **`/api/xmr/mining/pools`** asks nodes 102 or 103 questions for a fresh answer, and says of all 1,000 blocks that they are `Solo/Unknown`, 100 %. **`/api/xmr/mining/pools/live`** says of six pools that none is live, and gives a network hashrate of 5 GH/s when no node answers. No page on `main` or `v7` asks for either. The site names pools from the recorder's proofs. Two gates lean on them for something else: `verify-history.mjs` (155) takes `handlePools` as the end of a piece of source, and `app/verify-tiers.mjs` (133) looks at its edge time.
- **`identifyPool` and `POOL_TAGS`** also serve `pool_name` in a block's answer, which the page on `main` prints. They go with V7.
- **Locks.** `txWeightFacts` takes only a safe whole number, so one lock past 2^53 makes `locks` null for its whole block. `/tx/<id>` hands the same value on as a rounded number. `parseTransaction` (2149) and `poolTxParts` (573) say `unlock_time: 0` also when the record could not be decoded.

## 3 · SCOPE

**IN**

**A. The light reading,** for those who share a reading, and for nobody else.

1. The first reading of a running instance is a whole one, as today, and so is one at least every 5 minutes.
2. In between it asks for the ids of one node's pool and reads by `/get_transactions` only those it does not hold. `get_info`, the second node's word and the fee estimate are asked for as today.
3. It stands only where all is plain: the list is `agreed` or `alone` by today's judge, and each listed id is held, was read now, or is said to be mined already. More than 100 unknown ids, an answer that lacks one, a list in doubt or any failure: then a whole reading is made instead, at once and inside the same 12 s.
4. What is held is the row and its counts, not the node's answer. What depends on the moment is worked out anew each time: the tier, the first sighting, the place. An id that is listed no more is dropped.
5. A node whose list or batch is set aside takes with it every row that it gave.
6. A row from a batch has the weight of `txWeight`, and null where there is no rule for it. Where an answer says where its weights are from, one by the rule has a word of its own.
7. `pool_source` has a word of its own for a light reading. The answers have no other new or changed field.
8. The recorder reads for itself and whole, always. `readPool`, as it is exported, stays as it is.

**B. What goes.** `/api/xmr/mining/pools` and `/api/xmr/mining/pools/live`, with `handlePools`, its cache, its entries in the lists of addresses, edge times and held answers, and the checks whose only subject they are. They answer like any address that does not exist. `identifyPool` and `POOL_TAGS` stay for `pool_name`.

**C. Locks.**

1. `locks` hands on any lock above 0 as the number `/tx/<id>` gives for it, also past 2^53. It is `null` only when one could not be read.
2. `unlock_time` is `null` in `/tx/<id>` and in the pool's rows when the transaction could not be decoded or has no such field. A `0` is a `0` that was read.

**OUT:** any page code, also the `v7` page's check of a lock (L2 has it for the next handoff there) · the recorder · a limit on how often one caller may ask · `identifyPool` · the thresholds of the judge · reading the pool by other addresses than the three named.

**CITES:** I-01, I-04, I-05, I-07, I-08, R-01, R-02, R-03, R-04, R-07, R-08.

**PINS:** a reading that counts as whole covers every listed id · nothing gets older than today: 3 s, and 1 s without a list · ten who ask at once read once · the bytes of every answer, but for A.6, A.7 and C · no id, key or answer of a node in a log · nothing of this is in the store.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.**

- One planted fault for each new assertion.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.

**For this change.**

- When in doubt, read whole. The light way is the shortcut, and today's way stays complete beside it.
- No load test, on production or on a preview. Single requests only.
- No real node or store in a test. Test ids and keys in fixtures are made up.
- An existing test that counts questions to a node, or that names an address of B, changes only that far. List each with its old and new text.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] On the same stubs a light reading and a whole one give the same bytes at each of the six addresses, but for `pool_source` and the word for the weights. That holds after transactions came, left, were mined, and after the tiers changed. Fails when: a held row keeps an old tier or first sighting.
- [ ] A light reading asks for the whole list never, for ids once, and for each unknown transaction once. With nothing new it asks for no transaction.
- [ ] Each of these leads to a whole reading in the same request, inside 12 s: an id left out of a batch's answer, 101 unknown ids, two nodes that contradict the list, a second node that cannot settle it, a refused address, a timeout. Fails when: any of them is given out as the whole pool.
- [ ] An empty list of ids is believed only as today: by a second node that holds none, or where no other answers and none says it holds some.
- [ ] After a node's list was set aside, no row that it gave is in any answer. Fails when: a held row with its made-up fee is given once more.
- [ ] A whole reading is made at the first request and again after 5 minutes at the latest, by the test's own clock. Ten who ask at once cause one reading of either kind.
- [ ] The recorder, in the same process as held rows, asks for the whole list. Fails when: it gets a held row.
- [ ] Weights of rows from a batch equal the rule for one, two, three, five and sixteen outputs, and are null for a type of proof that is not known.
- [ ] Both addresses of B answer as an address that does not exist, ask no node, and nothing in `api/` or `app/` names them but the checks that they are gone. `pool_name` in a block's answer is today's.
- [ ] `locks` with a lock past 2^53 names it, and the block's other locks beside it. `null` stands only for one that could not be read. All other bytes of the answer are today's.
- [ ] `unlock_time` is `null` for a record that cannot be decoded and for one without the field, and `0` for one that says `0`, in `/tx/<id>` and in the pool's rows.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [ ] Re-judged in a fresh context by `director-quality`: a light reading that passes for whole and is not, a row that outlives its node, and a recorder that meets a held value. No finding of Medium or higher is left.
- [ ] On the preview, one request each: twelve readings of `mempool` four seconds apart show the light way at work and counts that agree with `tx_count_reported` within the judge's limits, both addresses of B are gone, and `/`, `/live/mempool`, `/live/network` and one transaction show no failed `/api/` request.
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

The browser gates are left to CI.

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
NOTES:

Also give: the base commit · each new assertion with the probe that failed it · each edited one with its old and new text · how many questions and how many answer bytes a whole and a light reading cost on the stubs, for a pool of 56 and of 609 transactions.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -41 (#272)

- **VERIFY.** Live since 24 Dec as `7b0c88b`, and MATCHES its section 7. On the live site all six ring members of the old transaction are older than it, the recorder lost no minute, and Vercel had no error in the half hour after.
- **THE OPEN BOX.** L2 opened the preview's pages in a browser and asked for the ages there: right, with no failed request.
- **ANSWERS to its notes.** The made-up hashrate goes with B. The words of the old transaction page and its ages in days are settled on `v7`.
- **FROM `v7`.** MM-6a (#274) found both parts of C.
- **FOLDS.** None.
- **NEXT** on `main`: open. A limit on how often one caller may ask is the first in line.
