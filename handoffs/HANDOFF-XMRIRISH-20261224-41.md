---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-41
branch: claude/cool-davinci-tja4jj
base: main
status: in_progress
archived: false
mode: normal
outcome: "The ages of ring members are right for old transactions too, a block says which of its transactions have a lock, and one reading of the pool serves everybody who asks at the same time."
written_by: cowork
owner: claude-code
---

# HANDOFF — one reading of the pool, right ages for old rings, and locks

Base: `origin/main` at `6e8f364` (`6e8f364add99b8c38feb8ca0e148e19e3af63def`, the #268 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261224-41.md`. The pull request goes into `main`.

One writing worker is enough. Server code only: no page changes. Another session may work on `v7` at the same time. It touches no file under `api/`.

## 1 · GOAL

- **Ring ages are right** for every transaction, also for one that spends an old output with a visible amount.
- **The weights of a block say which of its transactions have a lock of their own,** so that a page can call the others unlocked.
- **The pool is read once** for all who ask within three seconds, and an answer about the chain that is still good is given again.

## 2 · CONTEXT

Measured by L2 on 24 Dec on production. Re-measure a line number before relying on it.

- **Old rings.** `decoys/` in `api/xmr.js` asks `/get_outs` for every member with `amount: 0` (2734). The comment above it says that older outputs are not surfaced. But the route answers for them: for the first listed transaction of block 1,200,000 all six members are younger than the transaction itself, which cannot be. An old output is counted among those of its own amount, and each input names that in `vin[].key.amount`. It is 0 for a RingCT output.
- **Locks.** `/block/<ref>/weights` (`api/_weights.js`) reads every transaction of the block and gives `fields` `size, weight, fee, inputs, outputs`. It says nothing of `unlock_time`. The page on `v7` takes the answer only if `fields` is exactly these five.
- **The pool.** `readPool` (1314) serves `''`, `mempool`, `mempool/recent`, `mempool/projected`, `mempool/queue` and `mempool/seat/<id>`, and each request reads anew. The page on `v7` asks for `queue` and `mempool` every 3 s, so the whole pool comes from the nodes twice. In 14 rounds L2 saw `pool_source: pool` each time, a node's whole list. As JSON such a list is about ten times the size of what it holds (`api/cron/record.js`, near 384).
- **The recorder** calls `readPool` too (`api/cron/record.js` 607), once a minute.
- **Held answers.** `api/_held.js` holds finished answers for `api/feeds.js` and `api/releases.js` since #268. `api/xmr.js` holds none. Its edge times stand in `CACHE_CONTROL` and `cacheControlFor`.
- **The pool's record.** `src=poolrecord&res=1m` has `s-maxage=30`. The recorder writes it once a minute, and the page asks once a minute.

## 3 · SCOPE

**IN**

**A. Ring ages.**
1. Each member is asked for within the amount of its own input. An input without a readable amount counts as 0 if the transaction is version 2, else there is no answer.
2. A member that is not older than its transaction's own block makes the answer unusable: 503, not cached. A pending transaction is held against the newest block.
3. The form of the answer stays. The two comments say what holds now.

**B. Locks.** `/block/<ref>/weights` gets one new key beside `rows`: `locks`, a list of `[index in rows, unlock_time]` for each transaction whose `unlock_time` is not 0. An empty list says that none has one. `null` when one of them could not be read. `fields`, `rows` and `miner` stay as they are, byte for byte.

**C. One reading of the pool.** In `api/xmr.js`, for the six addresses above.
1. Who asks while a reading is under way waits for it. Who asks within 3 s after it has ended gets it again.
2. Each answer's `s-maxage` is what is left of those 3 s, at least 1. A reading without a list is good for 1 s, as today. So nothing gets older than it can today.
3. A reading that throws is not held.
4. **The recorder reads for itself, always.** `readPool` as it exports it stays as it is. What is shared stands around it.

**D. Held answers** for what `api/xmr.js` says of the chain under a fixed address: `tip`, `blocks/tip`, `network`, `blocks`, `block_intervals`, `network/hashrate`, `network/difficulty`, `emission`, `mining/pools`, `mining/pools/live`. With `heldAnswers()` as in `api/feeds.js`, each for its own `s-maxage`. Not for an address with an id, a hash or a height in it.

**E. The pool's record** at `res=1m` has `s-maxage=60, stale-while-revalidate=120`. Its degraded answer keeps 30.

**F. Two small ones.** `app/scripts/verify-all.mjs` names every gate in `api/_tests/`, and a check fails when one is missing. The comment in `verify-addresses.mjs` near 560 says what is true on both branches.

**OUT:** reading only what is new in the pool (the next handoff on `main`) · how the pool is read, its checks and its limits · the first sightings · a limit on how often one caller may ask · `api/cron/` · the pages, but for the version stamp · `vercel.json` · the relay.

**CITES:** I-01, I-02, I-05, I-06, I-07, R-01, R-03, R-04, R-07, R-08.

**PINS:** the bytes of the first answer to every address are today's, but for A, B and E · the recorder's readings and what it writes · no answer gets older than it can today, but for E · one form for each address (#268) · an answer that no node stands behind is 503 and not cached · no new dependency.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.**

- One planted fault for each new assertion.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.

**For this change.**

- No load test, on production or on a preview. Single requests only.
- No real node or store in a test. Test ids and keys in fixtures are made up.
- An old amount can be larger than 2^53. Those that others can match are a digit and zeros, which a number holds exactly. An amount that would come out changed gives no answer, 503.
- An existing test that counts readings, or that names an edge time from E, changes only that far. List each with its old and new text.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Ages: with a made-up transaction of two inputs, one of an old amount and one of 0, each member is asked for within its own input's amount. Fails when: one amount serves for both.
- [ ] A member that is as young as its transaction's own block gives 503, and nothing is cached. For a pending one the newest block counts.
- [ ] For a transaction whose inputs are all RingCT the answer and the question to the node are today's, byte for byte.
- [ ] `locks` is right for a block with none, with one and with several, and `null` when one could not be read. All other bytes of the answer are today's.
- [ ] The page's own reader of the weights on `v7` (`parseWeights` in `track.ts`) takes the new answer. Fails when: `fields` or a row has grown.
- [ ] Ten questions at once for `queue` and `mempool` read the pool once. So do ten in a row within 3 s. After that, once more.
- [ ] The two answers of one reading fit together: the same transactions, the same time. Each is what it would be alone, proven against the old function on the same stubs.
- [ ] The `s-maxage` of a shared reading plus its age is never more than 3, and a reading without a list is read anew after 1 s. One that threw is read anew at once.
- [ ] The recorder, in the same process as a held reading, reads for itself. Fails when: it gets the held one.
- [ ] D: each of its addresses, asked twice within its time, asks the nodes once, and the second answer has the same bytes and what is left of `s-maxage`. A degraded one has its own short time. A block, a transaction and a ring are asked for each time.
- [ ] `poolrecord` at `1m` has 60 s, at `10m` 300 s, degraded 30 s.
- [ ] F's check turns red when a gate is taken out of the list.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [ ] Re-judged in a fresh context by `director-quality`: an age that is wrong and not refused, an answer that outlives its time, and a recorder that meets a held value. No finding of Medium or higher is left.
- [ ] On the preview, one request each: the ages of the first listed transaction of block 1,200,000 are all above 0 and older than its block, the weights of a recent block have `locks`, and `/`, `/live/mempool`, `/live/network` and one transaction show no failed `/api/` request.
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

Also give: the base commit · each new assertion with the probe that failed it · each edited one with its old and new text · how many questions one reading of the pool costs now and before, for the page's two addresses.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -38 (#268)

- **VERIFY:** MATCHES section 7. Live since 23 Dec as `6e8f364`. L2 tried about 40 spellings and 17 headers on the live site: none gets past the edge. Twelve pages at two widths made no request that is refused. The recorder lost no minute.
- **ANSWERS.** Held answers for `/api/xmr/…` are C and D here. A limit on how often one caller may ask stays open.
- **FROM `v7`.** MM-5b (#271) found A and wished for B.
- **FOLDS.** None.
- **NEXT** on `main`: read only what is new in the pool.
