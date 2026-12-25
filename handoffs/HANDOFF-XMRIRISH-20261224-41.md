---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-41
branch: claude/cool-davinci-tja4jj
base: main
status: done
archived: false
mode: normal
outcome: "The ages of ring members are right for old transactions too, a block says which of its transactions have a lock, and one reading of the pool serves everybody who asks at the same time."
written_by: cowork
owner: claude-code
---

# HANDOFF — PARTIAL: one reading of the pool, right ages for old rings, and locks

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

- [x] Ages: with a made-up transaction of two inputs, one of an old amount and one of 0, each member is asked for within its own input's amount. Fails when: one amount serves for both.
- [x] A member that is as young as its transaction's own block gives 503, and nothing is cached. For a pending one the newest block counts.
- [x] For a transaction whose inputs are all RingCT the answer and the question to the node are today's, byte for byte.
- [x] `locks` is right for a block with none, with one and with several, and `null` when one could not be read. All other bytes of the answer are today's.
- [x] The page's own reader of the weights on `v7` (`parseWeights` in `track.ts`) takes the new answer. Fails when: `fields` or a row has grown.
- [x] Ten questions at once for `queue` and `mempool` read the pool once. So do ten in a row within 3 s. After that, once more.
- [x] The two answers of one reading fit together: the same transactions, the same time. Each is what it would be alone, proven against the old function on the same stubs.
- [x] The `s-maxage` of a shared reading plus its age is never more than 3, and a reading without a list is read anew after 1 s. One that threw is read anew at once.
- [x] The recorder, in the same process as a held reading, reads for itself. Fails when: it gets the held one.
- [x] D: each of its addresses, asked twice within its time, asks the nodes once, and the second answer has the same bytes and what is left of `s-maxage`. A degraded one has its own short time. A block, a transaction and a ring are asked for each time.
- [x] `poolrecord` at `1m` has 60 s, at `10m` 300 s, degraded 30 s.
- [x] F's check turns red when a gate is taken out of the list.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [x] Re-judged in a fresh context by `director-quality`: an age that is wrong and not refused, an answer that outlives its time, and a recorder that meets a held value. No finding of Medium or higher is left.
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

STATUS: PARTIAL. All of section 3 is built, and fourteen boxes are closed. The one about the preview stays open in one point that this session cannot reach, a browser on the preview itself, see UNVERIFIED below.
MODEL: the lead, `director-quality` for the review, and `devops-deployer` to fetch four pages of the preview, each on the model pinned for its seat in CLAUDE.md's lineup. The MODEL line of every return agreed with its pin. No fallback.
EFFORT: `director-quality` and `devops-deployer` as pinned in their agent files, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 16 boxes, 2 open. One is the box about the preview. The other asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result.
REVIEW: `director-quality` · fresh context yes · 2 rounds, PASS, PASS · Medium or higher 0 · Low 5 in the first, all fixed, 0 in the second · not reproduced 0. In both rounds it wrote its own probes: random transactions and nodes, answers at random times, the old functions against the new ones, and faults of its own.
SCENARIO-STATUS: none, normal mode
LOOP LOG:

*Base: `6e8f364` (`6e8f364add99b8c38feb8ca0e148e19e3af63def`), `origin/main` with #268. Until the preview everything ran on stubs: no real node and no real store.*

- round 1 · PASS · nothing of Medium or higher, 5 Low.
  - An age that is wrong and not refused: none from a node that does as it is asked, in 6,000 random transactions. The old code gives 3,391 wrong answers on the same ones.
  - An answer that outlives its time: none, in about 168,000 answers of the pool and 144,000 of the chain at random times. The same run went red on four broken copies.
  - A recorder that meets a held value: no. The real recorder ran with a reading held and with one under way.
  - First answers of `/api/xmr` in 1,200 random worlds, old against new: 33,600, no difference. The weights were not among them.
  - Of its 25 faults 19 turned the check red that it had in mind and two more another one. Two were L2 and L4. Two change nothing that can be reached today.
  - Low L1 · `xmr.js · a held reading says another time later` · it kept since when the pool is watched as it stands and not as it stood, so its `first_seen_since` could change. Reproduced. No effect in production was found. FIXED: the kept reading has its own, and Q25 holds it.
  - Low L2 · `verify-addresses.mjs · a name that is true only while the test's clock stands` · "who waited for it gets its whole time". And nothing held that the one who had the reading made gets it. Reproduced. FIXED: the name says so, and a new check runs on a clock that goes on.
  - Low L3 · `verify-addresses.mjs · a reading without a list called good for one second` · it is read anew as soon as a millisecond has passed. Reproduced. FIXED: the name says it, and the check asks after a millisecond.
  - Low L4 · `verify-tx-parse.mjs · a refusal that no test held` · an amount that comes as a number past 2^53. Reproduced. FIXED: the third 34v.
  - Low L5 · `_weights.js · a comment` · the list of what the sum does not show had no wrong lock in it. FIXED.
- round 2 · PASS · only what had changed since round 1, nothing found. L1 to L5 closed.
  - What it ran: the 6 new broken copies and the 14 of part C again, and 6 more of its own, all red. The 18 gates. 8,400 first answers, old against new, 62,929 answers of the pool and 54,284 of the chain at random times, and 3,600 answers made from 400 readings: nothing wrong, and never two readings of the pool at once.

*What one reading of the pool costs, and the two addresses that the mempool page of `v7` asks for every 3 s, `/api/xmr/mempool` and `/api/xmr/mempool/queue`.* Questions to the nodes, counted on the queue gate's fake nodes with 120 pending transactions, the old functions against the new ones. The pages of `main` ask for `mempool` alone.

| How the nodes give the pool | One reading, before and now | Both addresses before | Both now |
|---|---|---|---|
| the list in one piece, the ordinary case | 4 | 8 | 4 |
| by ids and batches | 12 | 18 | 12 |
| no node gives a list | 9 | 22 | 9 |

The four of an ordinary reading are the height, the list, the pool's own count, and the fee estimate. Asked again while the reading is good, both cost nothing.

*How long the reading is good.* It counts from the end of a reading.

| Age of the reading | What the next one gets |
|---|---|
| under way | waits for it, and gets it |
| up to 1 s | the same reading, `s-maxage=2` |
| up to 2 s | the same reading, `s-maxage=1` |
| more than 2 s, without a list as soon as it has ended | the pool is read anew, `s-maxage=3`, without a list 1 |

*The first answers, the old functions against the new ones, on the same stubs.* The 78 plain addresses that `verify-addresses` knows, in 40 runs: 37 states of the nodes and the other sources, an empty pool, `POST` and `OPTIONS`. Of 3,120 answers 2,999 are the same in status, headers, bytes and in who was asked what. The others:

| How many | What differs |
|---|---|
| 72 | the pool's record at 1m: 60 for 30 and nothing else (E) |
| 46 | the weights of a block: `locks` and nothing else (B) |
| 3 | `/api/markets` with its source down: the same questions, but two that go out side by side were tried again in another order. That file is unchanged |

The ring among them has RingCT inputs alone, so A changes nothing there.

*`v7`'s own reader.* `parseWeights` of `track.ts`, from `origin/v7` at `1ea5344`, on answers of the new function: it takes them with no lock, with two, and with `null`. With a sixth name in `fields`, with a longer row, and with both it gives nothing. That ran once, because CI has no `v7` beside it. What holds it from now on is that all other bytes are what they were (`verify-weights`, eight times).

*A reading is not changed by those who use it.* The reading was compared before and after all three shapes, and frozen and shaped again in the other order, in six states of the pool: the same each time.

*Section 6.* Once, on the tree of the code commit: `npm run typecheck`, `npm run build`, `npm run verify:static`, `npm run verify:bundle` and the 18 gates in `api/_tests/`. Every one exits 0. With the stamp in place `typecheck` and `verify:static` ran again, because a static gate reads the version number and the log.

*The `verify` skill, local part.* The build of the code commit, the theme `classic`, and the real functions over local HTTP with made-up nodes behind them.

- Ten questions at once, half for the list and half for the queue: 4 questions to the nodes, `s-maxage` 3 for the first and 2 for the nine that waited, and the same 40 transactions in both. A moment later the pool had one more, and the answer was still the 40, with 2 s and without a question. The recorder's own reading then cost 4 questions. Three seconds later it was 41, with 4 questions.
- The ten addresses of the chain, asked twice: the same bytes, 2 s less, and no question the second time.
- Four bad requests: 400, `no-store`.
- Every node down: the list and the queue say `unavailable` with 1 s. `tip` says height 0 and `blocks` an empty list, as before. `network`, a ring and the weights are 503, `no-store`. When the nodes were back, `tip` had the right height at once.
- 1,440 px: `/`, `/live/mempool`, `/live/network`, a pending transaction, an old one, and one with a ring member as young as itself. Every `/api/` request was 200 and the console silent, until the ages of the last one were asked for. They are 503, the page says "decoy ages unavailable from the node", and the console has its one line about that.
- The ages of the old transaction at 1,440, 768 and 390 px by the typed address, and at 1,440 px through the nav and the page's own search: right each time, nothing wider than the window.
- The nodes went down while `/live/mempool` was open: the last good values stay, with "STALE". Nodes back: it is gone. No failed request, no page error.
- Not run: the themes `indigo` and `phosphor`, and motion, because no page changed.

*The preview of the code commit.* 24 Dec, 13:31 to 13:39 UTC, 23 single requests through the Vercel tool, the only way from this session to a preview. Each was a MISS at the edge.

| Asked for | Answer |
|---|---|
| `/api/xmr/block/1200000` | 200, one listed transaction, `effcceb9a7e4464c7d13a0474f7822afb20b2e80e72031ec11f30a9276f24051` |
| its `/api/xmr/decoys/<id>`, input 0 | 200. Blocks 219,873 · 1,128,988 · 1,199,988, ages 3,615,116 · 2,706,001 · 2,635,001 |
| the same, input 1 | blocks 418,304 · 1,170,143 · 1,199,988, ages 3,416,685 · 2,664,846 · 2,635,001. So all six are above 0 and older than block 1,200,000 |
| its `/api/xmr/tx/<id>` | 200, version 1, rings of 3 |
| `/api/xmr/block/3834984/weights` | 200, 16 rows, `locks` is `[]` |
| what the pages ask for besides: `tip`, `blocks?limit=100`, `mempool`, `fees`, `network`, `network/difficulty?range=1d`, `/api/nodes` and the price from `/api/coingecko` | 200, all eight |
| `/api/xmr/mempool/projected`, and one second later `mempool/seat/<id>` | 200, both speak of 42 transactions |
| `/api/xmr/blocks`, and one second later `/api/xmr/blocks?limit=22`: two addresses for the edge, one question for the function | 200, the same bytes |
| `/api/xmr/block/219873`, for the date of the oldest member | 200, 16 September 2014 |
| `/api/xmr/decoys/zz` | 400, `no-store` |
| one small script file | 200. It names the entry file of the local build |
| the pages `/`, `/live/mempool`, `/live/network` and `/live/mempool/tx/<id>` | 200. The local build byte for byte, but for Vercel's own toolbar script at the end of `/` |

*Its pages.* In a local Chromium, with the preview's own answers behind this build, the four pages asked for ten addresses, all of them in the table. No request failed and the console was silent, at 1,440 px, and for the transaction at 390 px too. With "Resolve ring ages" pressed the page shows the six ages above.

UNVERIFIED on the preview, and so its box stays open and the title says PARTIAL:

- **A browser on the preview itself.** This container's network does not allow its host. It takes a minute in a browser that is logged in to Vercel: open the four pages, press "Resolve ring ages" on the transaction, and look for a failed `/api/` request.

UNVERIFIED anywhere:

- What several running copies of the function and the edge make of the shared times. The edge does not show an `s-maxage` to the one who asks.
- `locks` for a real block with a locked transaction in it. The one that was read has none.
- An amount past 2^53 at a real node. The question holds it as a plain number of up to 20 digits.
- Nodes that are down, on the preview. It cannot be brought about there and was done locally.

*New assertions, and for each a broken copy that failed it.* Each copy had one change and stood outside the repo. What stands after `<-` is that change. 50 copies: 14 for A, 5 for B, 18 for C, 8 for D, 2 for E and 3 for F. Each turned the check red that it was made for.

```
verify-tx-parse.mjs, group 34
34v an old amount in one input and 0 in the other, each member asked for within its own input's <- the first input's amount for all · 0 for all
34v an amount past 2^53 is asked for as the chain has it, one that would come out changed is no answer <- long amounts are read as numbers · a changed one is taken
34v of an amount that comes as a number nobody can tell past 2^53 whether it was changed: it is no answer <- it is taken, however long · it is never taken
34w an unreadable amount counts as 0 in version 2 and is no answer in version 1: not there, a null, a word, below zero, not whole <- always 0 · never 0
34x mined, with a member from the block before its own -> its age <- a member one block older is refused too
34x mined, with a member from its own block -> 503 <- it passes
34x mined, with a member from a later block -> 503 <- no look at the members' heights
34x pending, with a member from the block before the newest -> its age <- a member one block older is refused too
34x pending, with a member from the newest block -> 503 <- it passes
34x mined above the newest block that is known, with a member from there -> 503 <- its height is taken as it is
34x mined, nobody says where -> 503 <- no look at the members' heights
34y with RingCT inputs alone the question and the answer are what they were, byte for byte <- the question names the index first · the answer names the amount

verify-weights.mjs, W3
locks: none has one <- always null
locks: one has · several have, until a block or a time <- always empty
locks: one does not say · says null · says it as text · is below zero · is past what a number holds <- an unreadable one counts as none
locks, each of the eight: all other bytes are what they were <- each row has grown by the lock

verify-queue.mjs
Q24 one reading makes the answers of all six addresses, each what it would be alone <- the kept reading has lost a field · nothing is shared
Q25 the answers of one reading fit together, whatever has happened since <- what is known of the nodes goes on changing in it · since when the pool is watched goes on changing in it · nothing is shared

verify-addresses.mjs, group B, ten more addresses in its table of held answers
ten at once ask as often as one does, and ten in a row inside its time ask nobody <- nothing of the chain is held
the same bytes, and the same headers but for the time that is left <- one field more · the headers are lost
its s-maxage is what is left <- the first time is said again
after its time it is asked for once more <- all are held for five minutes
each address of the chain gets the answer that it has by itself, also when others are asked at the same time <- the parameters are not part of the question
without a node the history and the pools have their own short time, and are asked for again after it <- nothing is held · held for five minutes
what no node stands behind is not held: the next one asks at once <- it is held too
a block, a transaction and a ring are asked for each time <- they are held too

verify-addresses.mjs, group D
ten at once for the list and the queue ask for one reading, ten in a row inside its time for none, and ten after it for one more <- nobody waits for a reading that is under way · nothing is kept
who waited for it gets its whole time, as long as none has passed <- one second less
when a little has passed, the one who had it read gets its whole time, and who waited gets what is left <- the first gets what is left too · who waited gets the whole time
whichever of the six addresses is asked first, all six are answered from its reading <- one of them reads for itself
its s-maxage is what is left of the 3 s, and with less than one left it is read anew <- 3 for everybody · given for the whole 3 s, with 1 at the end
the time counts from the end of a reading, however long it took <- from its start
one without a list is shared by ten at once too, each with one second, and as soon as a millisecond has passed the pool is read anew <- good for 3 s · good for 2 s · nobody waits for a reading that is under way
one that throws is not held: the next one reads the pool at once <- the failed question stays
the recorder reads the pool for itself, with a reading held in the same process and with one under way <- it gets the shared one · it waits for the one under way

verify-shards.mjs, section 4
each of the 18 gates in api/_tests/ is named <- one is taken out of the list · one is commented out
CONTROL 6: taking one out of the list goes RED <- the check sees nothing
```

*Existing assertions that say something else now, old and new.*

| Where | Old | New |
|---|---|---|
| `verify-tx-parse` 34l, the ages | `[[0, 10, 20, 30], [40, 50, 60, 70]]` | `[[10, 20, 30, 40], [50, 60, 70, 80]]` |
| the same, its first member of the second ring | `block_height: HEIGHT - 40, age_blocks: 40` | `block_height: HEIGHT - 50, age_blocks: 50` |
| `verify-weights` W2, the facts | `weight: 1967 }` | `weight: 1967, lock: 0 }` |
| the same, its name | "the recorder's facts, and inputs, outputs and weight beside them" | "the recorder's facts, and inputs, outputs, weight and lock beside them" |
| `verify-weights` W3, the body of a block | `rows: […], miner:` | `rows: […], locks: [], miner:` |
| the same, the real empty block | `rows: [], miner:` | `rows: [], locks: [], miner:` |
| `verify-record`, `poolrecord` at 1m, twice | `'s-maxage=30, stale-while-revalidate=120'` | `'s-maxage=60, stale-while-revalidate=120'` |
| `verify-addresses`, `poolrecord` and `poolrecord&res=1m` | `'s-maxage=30, stale-while-revalidate=120'` | `'s-maxage=60, stale-while-revalidate=120'` |
| the same, `poolrecord` among the held ones | `30, 1` | `60, 1` |
| `verify-addresses`, "after its time it is asked for once more" | `([address, life, times]) => [address, times, life]` | `([address, life, times, again = times]) => [address, again, life]` |

34l had the youngest member in the newest block, which part A refuses now, so its fixture starts one step deeper. The last row is for `mining/pools`: it has a memory of its own, as before, and costs nothing when it is asked for again right after its time.

DECISIONS:
- **Between 2 and 3 seconds the pool is read anew.** The handoff wants a reading given again for 3 s, an `s-maxage` of at least 1, and the two together never more than 3. In the last second these three do not go together. The pin decides, that nothing gets older than it can today, and it is the rule that #268 has for its held answers. So a reading is given again for 2 s after its end and not for 3, and one without a list only to those who ask while it is being made. The box about ten in a row holds in that sense. `director-quality` looked at it and agrees.
- **An answer that no node stands behind is not held.** `tip`, `blocks/tip`, `blocks` and `mining/pools/live` answer 200 with their edge time when no node answers. That stays, because the first answer stays. The next one that reaches the function asks again.
- **A degraded history and an empty list of pools are held for their own 30 s.** They say of themselves that they are short-lived.
- **A lock past 2^53 counts as one that could not be read,** so `locks` is `null`. A number that is almost right would say something else than the chain.
- **A `locks` of `null` does not shorten the answer's time.** The weights are right without it.
- **What is refused for a ring says what it said,** 503 `Node unavailable`. Three more cases get it, for the same reason: a transaction whose block nobody names, one that is mined above the newest block that two nodes know, with a member from there, and an amount that a number does not hold.
- **The exported `handleMempool`, `handleMempoolQueue` and `handleMempoolSeat` read for themselves,** as `readPool` does. The tests use them as the old functions.
LEDGER-LINE: none
INFERRED:
- An answer goes out with whole seconds, rounded down. Who waits for a reading gets it a few milliseconds after its end, and so mostly 2 and not 3.
- `/api/xmr` is the sixth address. It has the same answer as `/mempool`.
- `/api/xmr/mempool/fees` asks for no pool and is not one of the six. It asks its one question each time, as before.
- The pool's record at 10m, its degraded answer, and all other times at the edge are what they were.
SCOPE SWEEP:
- `api/cron/record.js` is unchanged and loads `readPool`, `shapeMempool` and the plain questions. None of these can give a held value. `api/cron/poolclaims.js` loads only `rpc`.
- `api/_held.js` is used by `feeds.js`, `releases.js` and `coingecko.js` too. Their first answers are what they were, but for E, and so are the gate's checks of their held ones.
- No file under `app/src`, no page and no route changed, but for the version stamp.
- `ci.yml` already ran all 18 gates by name.

DISCLOSED:
- **Helpers of the edited tests were changed too.** The fake nodes of `verify-queue` answer the two questions of a reading by ids and batches, and its stand-in for the platform leaves `_p` and `path` away for `/api/xmr` itself, where the rewrite of `vercel.json` does not apply. The fake pool of `verify-addresses` can grow. In `verify-queue` and `verify-tx-parse` a helper forgets held answers before a call. No assertion was taken out.
- **`verify-shards` reads the text of `verify-all.mjs`,** because that file runs everything when it is imported.
- **The browser gates did not run here.** CI ran them on the code commit, all five shards green.
- **Requests to deployments,** all of them single reads of the preview of the code commit: 19 by the lead and 4 by a reader. The Vercel tool makes a share link for a deployment by itself. It ends within a day.
- **One request from this container to the preview** was refused by the container's network.
- **The comparison of old and new had a fault of its own.** It put pieces of output together as text, so a cut inside a letter garbled one answer of 3,120 and looked like a difference. It puts the bytes together first now, and the run after that is the one in the table.
- **Three commands of the lead were stopped by the rules in the repo's settings** and not done another way: a look at the state of #268, the text of the Stop hook, and a trial of the next sync into `v7` that would have changed no branch.

PR: https://github.com/aqua-019/satoshis-vision-v1/pull/272, a draft into `main`
NOTES:
- `mining/pools/live` still says a made-up 5,000,000,000 H/s for the network when no node answers, and the edge keeps that for 300 s. It was so before, and no page asks for this address, on `main` or on `v7`. It is a figure that nobody measured, so it should go or say so.
- `tip`, `blocks/tip` and `blocks` say 200 with a zero, an empty object and an empty list when no node answers. The pin of this handoff keeps them.
- Section 2 says that a whole list as JSON is about ten times what it holds. `api/cron/record.js` has 5.4 for the whole list and 9.6 to 9.9 for batches. Nothing here depends on it.
- `/api/xmr/tx/<id>` still gives a lock past 2^53 as a rounded number.
- **A wrong lock is not noticed.** `locks` is one node's word: the sum of the weights does not show it, as with a wrong fee, and the answer for a block ten deep is good for a day. The comment in `_weights.js` says so.
- **A node that does not look at the amount it is asked for can still give a wrong age,** when that other output happens to be older than the transaction. The reviewer showed it with a made-up node. Nothing in the answer tells it apart.
- **The transaction page counts days at two minutes a block.** Until March 2016 a block took one. So the member from block 219,873 shows 5,021 days and is 4,482 days old by its block's own time. Its age in blocks is right. `app/src/mempool/detail-map.ts` 281, the same on `v7`.
- **The same page speaks of every transaction as if it were RingCT.** For this old one it says `MLSAG`, `commitment hidden` and `HIDDEN (Pedersen commitment)`, though its amounts are plain on the chain. `app/src/mempool/tx-detail.tsx` 429, 430 and 459.
- CLAUDE.md's count of the gates was out of date before this change.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -38 (#268)

- **VERIFY:** MATCHES section 7. Live since 23 Dec as `6e8f364`. L2 tried about 40 spellings and 17 headers on the live site: none gets past the edge. Twelve pages at two widths made no request that is refused. The recorder lost no minute.
- **ANSWERS.** Held answers for `/api/xmr/…` are C and D here. A limit on how often one caller may ask stays open.
- **FROM `v7`.** MM-5b (#271) found A and wished for B.
- **FOLDS.** None.
- **NEXT** on `main`: read only what is new in the pool.
