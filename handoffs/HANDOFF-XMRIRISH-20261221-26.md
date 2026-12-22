---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261221-26
branch: claude/intelligent-feynman-64nf3v
base: main
status: done
archived: false
mode: normal
outcome: "When the mempool is busy, the site still lists its transactions, and big blocks get their fee row."
written_by: cowork
owner: claude-code
---

# HANDOFF — the mempool list survives a busy pool: a larger, still bounded cap for transaction lists

Base: `origin/main` at `a8a923b` (`a8a923bd6ab411e2b6e40f7c44044131db7e97d5`, the #255 merge). `git fetch origin`; if `origin/main` is anything else, STOP and report. Put the session's assigned branch there and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-26.md`. The pull request goes into `main`, not `v7`.

Read §8 first: it holds L2's answers to -25. This is a small fix for a live fault, and the first handoff on stack v6. One writing worker is enough.

## 1 · GOAL

- A node's transaction list is read whole up to 8 MB. Today it is refused above 2 MB, so on a busy pool the site says the list is unavailable, although every node answered.
- The recorder writes a fee row for a large block. Today such a block is refused, asked again every minute for about an hour, and then passed without a row, while newer fee rows wait behind it.
- Every other upstream read keeps the 2 MB cap. No read becomes unbounded.
- The standing rulings are in `handoffs/PLANNING-LEDGER.md`, so later handoffs can cite them.

## 2 · CONTEXT

Measured by L2 on 21 Dec, on `main` at `2509cfc`, on production, and against public nodes. #255 changed nothing under `app/` or `api/`. Re-measure line numbers before relying on one.

**The cap.** `api/_bounded.js:14`, `MAX_UPSTREAM_BYTES = 2 * 1024 * 1024`. A body over it throws `BODY_TOO_LARGE`, which logs `body-too-large` and cold-marks the node.

**What a node's answer weighs:**

| Call | Answer bytes per transaction byte | 2 MB is reached at | 8 MB is reached at |
|---|---|---|---|
| `/get_transaction_pool` | 5.4 (two pools measured) | a pool of roughly 320 to 390 KB | roughly 1.3 to 1.5 MB |
| `/get_transactions`, 100 ids, `decode_as_json` | 9.6 to 9.9 (seven blocks measured) | about 212 KB of transactions | about 850 KB |

Real blocks, first 100 ids of each: 3,833,079 answers 2,111,633 bytes (14,481 over the cap) · 3,833,018 2,147,770 · 3,833,065 2,723,033 · 3,833,060 2,839,156 · 3,832,963 2,966,301. Two that fit: 3,832,971 2,026,023 · 3,833,078 1,295,370. A block's weight limit is 600,000, so one batch from one block stays under 6 MB.

**Seen on production, 21 Dec (UTC).**
- The pool record has no sample from 21:29 to 21:51 and from 22:27 to 22:33, and the runs L2 read there log `pool=unavailable`. In the 22:29 run, `/get_transaction_pool` was refused as `body-too-large`, and then so was the fallback's batch, node after node.
- `/api/xmr/mempool` hit the same refusals at 22:29:53, so a reader's request was affected. That route, `/api/xmr/mempool/queue` and the recorder share `readPool`.
- `[record] ... fees=skipped` every minute from 22:22, with five nodes answering `/get_transactions body-too-large` for block 3,833,079.

**Where it is read** (`api/xmr.js` unless said): `fetchPoolJson`, line 733 · `hydratePoolHashes`, line 853 · `rpcHttp`, line 325, which already takes `deps.maxBytes` · the fees part, `api/cron/record.js:1073-1076`, which calls `rpcHttpFn('/get_transactions', ...)` with no third argument · `api/cron/record.js:564`, the job's default `rpcHttp: rpcHttpFn = (path, payload) => rpcHttp(path, payload)`, which would drop one.

**Two of the six nodes** answer 404 on `/get_transaction_pool` (restricted RPC). That is what opens the hashes-and-batches fallback in `readPool`.

## 3 · SCOPE

**IN**

**A. The cap for transaction lists.** `api/_bounded.js`, `api/xmr.js`.
1. Add and export `MAX_TX_LIST_BYTES = 8 * 1024 * 1024` in `api/_bounded.js`, with the table's reason in its comment. `MAX_UPSTREAM_BYTES` and the default of every reader stay as they are.
2. Use it in exactly two places in `api/xmr.js`: the body read in `fetchPoolJson`, and the batch read in `hydratePoolHashes`.
3. When two nodes in one `readPool` call answer `/get_transaction_pool` over the cap, stop asking further nodes for the whole list: the pool is that big everywhere, and each try pulls 8 MB from a volunteer's node. One over-cap answer does not stop it, because one node may be wrong. This holds in both loops that call `fetchPoolJson`.
4. After such a stop, the hashes-and-batches fallback runs even when no node has answered 404. It keeps its limits (100 ids a batch, 1,000 in all, the cascade budget), and `pool_complete` keeps telling the truth about a partial read.
5. Cold-marking on an over-cap answer stays: it moves a node that streams without end to the back.

**B. The fees part.** `api/cron/record.js`.
1. Pass `{ maxBytes: MAX_TX_LIST_BYTES }` as the third argument of the `/get_transactions` call, **and make the default wrapper on line 564 take a third argument and pass it on to `rpcHttp`**. Without the second half the cap never reaches production: on a trial build with a 2,111,633-byte answer, a test that injected its own three-argument `rpcHttp` gave `fees=1` while the default wrapper gave `fees=skipped`. With both halves, both gave `fees=1`. Nothing else about a height's outcome changes: ROW, PASS, RETRY and the 30-block rule stay.
2. The catch-up starts no lower than `lastBlock - (FEES_MAX - 1)`, the oldest row the ring can hold. The block record's oldest row stays the floor when it is higher.
3. Correct the header where it explains skipped fee rows by a slow node, and its traffic figures.

**C. Records.** Append these nine lines under `## Entries` in `handoffs/PLANNING-LEDGER.md`, word for word. R-05, R-09 and R-12 are left out on purpose: keep the gaps, do not renumber.

```
- R-01 · 2026-12-21 · A handoff closes inside its own pull request, with no second one just to close it · source Aqua, 2026-12-21
- R-02 · 2026-12-21 · I-03 covers anything that sends, receives or signs. Read-only mainnet node queries and mainnet block fixtures are allowed in this repo · source Aqua, 2026-12-21
- R-03 · 2026-12-21 · Sessions push their own branch and open the pull request without asking · source Aqua, 2026-12-21
- R-04 · 2026-12-21 · Aqua merges pull requests and promotes production himself · source stack v6
- R-06 · 2026-12-21 · A pool's published view key may sit in the repo: it cannot spend, so I-01 does not cover it. Every other private key stays out. The site links to the pool's page instead of showing the key · source Aqua, 2026-12-21
- R-07 · 2026-12-21 · The repo is public: at-words go in backticks, and no other project of Aqua's is named in a handoff, commit or pull request · source stack brief rev 4
- R-08 · 2026-12-21 · Live data is never emulated or simulated. Simulators carry the MODEL tag · source Aqua, 2026-12-21
- R-10 · 2026-12-21 · FCMP++ reads "no date set". Any timing is an estimate from the Updates page data, all sources, refreshed at least every 6 hours · source Aqua, 2026-12-21
- R-11 · 2026-12-21 · V7 desktop text is 12 px or larger · source Aqua, 2026-12-21
```

**OUT:** tip verification · the block part's order (it still records only the newest three) · -25's two deferred Lows on the fees cursor · the attribution rule and the pool registry · `identifyPool` and `/api/xmr/mining/pools` · anything a page draws · `vercel.json` · `v7`.

**KNOWN LIMIT,** no code change here; carry it into the pull request's Known limits: on a pool too big even for 8 MB, two slow refusals can use up the 12 s cascade budget before the fallback starts. In a trial with reads of about 7 s, the list was still unavailable.

**CITES:** I-01, I-03, R-01, R-02, R-03, R-04, R-06, R-07, R-08, R-10, R-11. The nine R- lines above hold from the start of this handoff.

**PINS:** `MAX_UPSTREAM_BYTES === 2 * 1024 * 1024` (pinned at `api/_tests/verify-bounded.mjs:45`) · `TX_BATCH_SIZE = 100` · `MAX_RESTRICTED_HYDRATE_TXS = 1000` · `FEES_PER_RUN = 2` · `FEES_RETRY_BLOCKS = 30` · `FEES_MAX = 240` · the response shape of `/api/xmr/mempool` and `/api/xmr/mempool/queue`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value.
- No local machine path in a handoff, commit or pull request.

**For this change.**

- No new dependency, no new environment value, no new route, no change to a store key or a row's columns.
- Fixtures for large answers are generated in the test at run time, not committed as megabytes of JSON.
- **`/learn` has 15 bytes left** under its ceiling of 108,500 in `app/verify-bundle.mjs`, and a new version label moves each route's compressed size by up to 16 bytes. If `verify:bundle` goes red on `/learn` alone, with no change under `app/` but the stamp, raise that one ceiling to 108,750 with the usual measured comment, and say so in DISCLOSED. No other ceiling moves.
- **Two known reds in CI that are not yours.** (a) A shard that fails at "Install Chromium", before any gate ran, is the runner's package server (seen on `main` on 21 Dec). (b) `verify-memdetail` on `main` still waits a fixed 2,600 ms and can read `{}` on a slow runner; the fix is on `v7`. For either, re-run that job once, or ask Aqua to. Do not edit the gate here. A second red is a real one.
- If the repo contradicts §2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] A pool answer of 3 MB is read whole through `readPool`: `pool_list` is `ok`, `pool_source` is `pool`, and every transaction is listed. Fails when: `pool_list` is `unavailable`, as it is on the base commit.
- [x] A batch answer of 2,111,633 bytes or more gives a fee row through the job's own default `rpcHttp`, with only the global `fetch` stubbed. Fails when: the run logs `fees=skipped` and the cursor stays, as on the base commit, or when the test injects its own `rpcHttp`, because that passes while production still fails.
- [x] A pool batch answer between 2 and 8 MB is read whole by `hydratePoolHashes`. Fails when: the read returns null.
- [x] An answer over 8 MB is refused on all three paths, and its stream is cancelled. Fails when: any of the three reads it to the end.
- [x] Two over-cap answers to `/get_transaction_pool` in one read are the last such calls in it, and the fallback then runs even if no node answered 404. One over-cap answer does not stop the cascade. Fails when: a third node is asked for the whole list, or a single bad node ends the read.
- [x] `MAX_TX_LIST_BYTES` is used at exactly three call sites, and `MAX_UPSTREAM_BYTES` everywhere else as before. Fails when: a search finds a fourth, or `verify-bounded` loses its 2 MB pin.
- [x] The fees catch-up never asks for a height below `lastBlock - 239`, and the block record's oldest row still wins when it is higher. Fails when: a cursor 800 blocks behind asks for a lower one.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in §7. Fails when: an assertion has no red run.
- [x] The §6 commands exit 0.
- [x] The `verify` skill's steps for a change under `api/` are listed in §7, each one run, or under UNVERIFIED with the reason.
- [x] Re-judged in a fresh context by `director-quality`, because this touches RPC reads. No finding of Medium or higher is open.
- [x] The ledger holds the nine lines word for word, with their ids as given and no existing line changed. Fails when: the diff of that file removes or edits a line, or an id R-05, R-09 or R-12 appears.
- [ ] The draft pull request into `main` is open with Known limits in its text, then the stamp commit is pushed (`SITE_PR` = its number, the LOG line, §7 filled) and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node ../api/_tests/verify-bounded.mjs
node ../api/_tests/verify-tx-parse.mjs
node ../api/_tests/verify-nodehealth.mjs
node ../api/_tests/verify-queue.mjs
node ../api/_tests/verify-record.mjs
node ../api/_tests/verify-viewkey.mjs
```

The browser gates, `verify-future.mjs` among them, are left to CI.

## 7 · REPORT

STATUS: DONE
MODEL: the lead and `director-quality`, each on the model pinned for its seat in CLAUDE.md's lineup. The reviewer's own MODEL line agreed with its pin. No fallback, and no other seat was called.
EFFORT: `director-quality` as pinned in its agent file, no per-call override. The lead ran at the session's own setting.
GATE-TALLY: evaluated 13 boxes, 1 open. The open one asks for a green CI on the commit that holds this report, so it cannot be ticked here; the pull request carries the result. No try of 3 was used.
REVIEW: `director-quality` · fresh context yes · 2 rounds, FAIL then PASS · Important 1, closed · Low 10, of which 5 closed and 5 are known limits (below) · not reproduced 0.
- After the PASS, three edits to the gates that the reviewer had proposed: N1 and N2 as written, N3 by adding the missing forms. Each has a red and a green run. `api/_bounded.js`, `api/xmr.js` and `api/cron/record.js` are byte for byte the files it judged.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- round 1 · FAIL · 1 Medium, 7 Low, 3 low-confidence.
  - Medium M1 `api/xmr.js` · after the stop, the fallback went back first to the two nodes that had just answered over the cap, and warmed them again. Reproduced: with two nodes that stream without end and then hang, the base commit lists 150 transactions in 15 ms, and this change's first version said `unavailable` after 12 s. FIXED (DECISIONS 1).
  - Low L1 `verify-tx-parse` · what counts as over the cap was half covered. FIXED: L7 now runs an HTTP failure, cut JSON, a dead connection and an abort.
  - Low L2 `verify-bounded` · a body read that goes round the bounded readers was not seen. FIXED: such reads are counted, and pinned to the three older ones in `_releases-core.js`.
  - Low L3 to L7 · KNOWN LIMITS, no code change.
  - Low-confidence · three behaviours no gate pinned. Each has a check now (L17, L18, a row in L3 of `verify-record`).
- round 2 · PASS · 0 Medium, 8 Low: L3 to L7 carried, 3 new.
  - L4 restated by the reviewer as a regression against `main` in one corner. Reproduced; see DECISIONS 3.
  - N1 · nothing checked that a node that is down is still asked last. FIXED: L23.
  - N2 · the count in the second loop was only checked for answers in a row. FIXED: L24.
  - N3 · the scan for raw reads missed `for await` and pipes. FIXED: both are counted, with a control.
DECISIONS:
1. The fallback's order. The handoff gives none, and the old one was taken before the read began. It is now: restricted nodes as before, then nodes that are up and not over the cap, then the over-cap ones, then the rest. The reviewer had proposed moving only the over-cap nodes, to the very end. Both ran on six scenarios with the real health memory and the real 12 s budget, and in round 2 the reviewer judged the shipped order the better trade:

   | Scenario | base | first version | reviewer's | shipped |
   |---|---|---|---|---|
   | two stream without end, four good | listed | lost | listed | listed |
   | two honest over the cap, four known to be down | lost | listed | lost | listed |
   | the same, the dead ones first in the list | lost | listed | lost | listed |
   | the first hangs, two over the cap, three good | listed | lost | lost | listed |
   | all six honest and over the cap | lost | listed | listed | listed |
   | as on production: three restricted, two over, one down | listed | listed | listed | listed |

   It costs something: two honest over-cap nodes followed by a node marked up that hangs is lost now, and the first version served it. Undo: one array literal in `readPool`. The order also applies on the older 404 path; the reviewer found no combination there that came out differently.
2. After the stop an empty answer is not believed, also when no pool stats contradict it (`statsNonEmpty || poolTooBig()`). §3 A.4 does not say this. Without it the new path could report `ok` with 0 transactions right after two nodes had sent more than 8 MB of pool. Undo: one expression.
3. FOR AQUA OR L2 · a list over 8 MB can run out of time where `main` did not. `main` gave up on each node at 2 MB, so it still had time for the batches, as long as those stayed under 2 MB. Simulated on the production-like layout, one read every 10 s: `main` lost 0 of 12, this change 5 of 12 at 2 and 3 MB/s, 4 at 4, 3 at 5, and 0 at 6 and 8. With one restricted node, one that hangs and three over the cap it lost 6 of 6 at 3 to 5 MB/s, and `main` none.
   - How near production is: in two recorder runs the nodes took 0.65 to 1.5 s for each refused 2 MB answer, so 5 MB/s or slower is the normal case. The pool record of 11.6 hours has no pool above 380,654 bytes, about a quarter of what 8 MB takes. But it could not see larger ones, because those were the reads that were refused.
   - (a) Leave it, as §3's KNOWN LIMIT says. Done here.
   - (b) The reviewer's sketch: in the first loop, stop asking for whole lists when under 4 s remain and a restricted node is known. By the reviewer's runs it lost 0 of 12 at 3, 5 and 8 MB/s and still 5 of 12 at 2, and six gates passed. Not measured: how often it would swap a whole list for the fallback's 1,000. A few lines, and as few to undo.
   - Recommendation: (a) now, then a week of the 10-minute pool record. With this change it can see pools up to about 1.3 MB, so it will show whether (b) is needed. A no to (b) means that on such a pool some reads have no list, as today above roughly 350 KB.
LEDGER-LINE: the nine lines of part C are in `handoffs/PLANNING-LEDGER.md`. None proposed beyond them.
INFERRED: 0 of 4 corrected.
- "Over the cap" means the reader's own `BODY_TOO_LARGE` and nothing else. A timeout, a cut body or an HTTP error does not count towards the two.
- The two are counted over both loops of one read together, and a new read starts at zero.
- `lastBlock` in B.2 is the block record's newest height after this run's block part, not the chain's tip.
- `status: done` with `archived: false`, because `_TEMPLATE.md` sets `archived` once L2 confirms.
SCOPE SWEEP: `api/_bounded.js`, `api/xmr.js`, `api/cron/record.js`, their three gates, `handoffs/PLANNING-LEDGER.md` and this file; in the stamp commit `app/src/data/siteVersion.ts` and `handoffs/LOG.md`. No dependency, route, environment value, store key or row column. Nothing listed under OUT was touched, and every PIN holds.
DISCLOSED:
- R-06 is not the line part C had. Aqua gave a new wording with the task, and both this file and the ledger carry that one.
- Section 4's order (draft first, then the stamp commit) was used in place of CLAUDE.md's exit order, as Aqua said.
- The first version of this change had a regression of its own (M1). The review found it, not the lead.
- `/learn` measures 108,492 bytes with the new label, 8 under its ceiling. No ceiling was raised. The next stamp may need it.
- The comment beside `MAX_UPSTREAM_BYTES` was reworded, because it no longer covers every read. Its value and its pin are unchanged.
- Gate files touched: `verify-bounded`, `verify-tx-parse`, `verify-record`. Existing lines that changed: imports, one header comment, and `mkRouter` in `verify-record`, which got a `node` option that is off by default.
- Four of the lead's own probes were wrong at first and were corrected before the final count: one broke a comment instead of the code, one broke both loops instead of one, one broke two places at once and so hid the gap behind L1, and one crashed the job instead of moving the bound. The first try at the page check used batches that were too light, so `main` passed it; it was repeated with real weights.
- Read on Vercel, nothing changed there: production logs, the public pool record, and the branch preview. The connector makes a temporary share link to a deployment it reads; it expires within 23 hours.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/256, a draft into `main`

KNOWN LIMITS (also in the pull request):
- A list over 8 MB: DECISIONS 3. Below about 1 MB/s a list near 8 MB is cut by the 8 s limit per node, which counts as a timeout and never opens the fallback.
- A batch that every node answers over 8 MB (100 transactions of more than about 850 KB together) is asked of each node, and again through the next node that lists the hashes. Only the 12 s budget ends it. The structure is older; each try is heavier now. One block cannot reach it, a pool can.
- Two nodes that stream without end and then hang, while every other node is marked down but would answer, still lose that one read.
- Older and unchanged, for a later handoff: `poolSample` stores a partial pool as a full sample (it looks at `pool_list` only) · `pool_complete` is true when a batch answer leaves ids out, because it counts ids asked · one over-cap answer, then an empty list, with no pool stats, still reads as an empty pool.

SEEN ON THE WAY, not changed (§3 leaves out what a page draws):
- `/api/xmr/mempool` sends at most 100 rows (`api/xmr.js:1231`) and the page counts those rows, so a pool of 400 reads as "100 txs" and "214.8 KB pool". `tx_count` in the same answer has the real number.
- When a first visit gets no list, the tiles show a dash, but the sidebar and the footer say 0 transactions, and the fee cards say "no tx at this tier", beside a green LIVE badge. That is a zero no node reported.

FIXTURES: the largest answer parsed is 8,388,608 bytes (`verify-bounded`). The largest pool read whole through `readPool` is 8,388,056 bytes, 937 transactions, in 19 to 24 ms. The largest one refused is 25,165,824 bytes, cut after 8,454,144. All are generated at run time. Peak extra memory, measured outside the gates: 42 MB for the largest list, 69 MB for the fallback after two refusals.

NEW ASSERTIONS AND THE PROBES THAT FAILED THEM: 46 new. 60 probes on throwaway copies, and one unmodified copy green. No assertion is without a red run. In brackets, one or two probes of several.
- `verify-bounded` (17): the 8 MB pin [cap 16 MB] · exactly at the cap is read [`>=` for `>`] · one byte more is refused [one byte let through] · a longer body is cancelled at the cap [no cancel; refused only at the end] · each of the three readers still defaults to 2 MB, three assertions [that reader's default raised] · exactly three reads name the larger cap [a fourth; one of the three back at 2 MB] · nothing else mentions it [an alias] · only approved caps are named [a literal; 99 times the cap] · every bounded read names or inherits a cap [one that names none] · the two that inherit fall back to 2 MB [the fallback raised] · no body is read past the bounded readers but for the three older ones [`feeds.js`, `nodes.js` and `xmr.js` each reading raw; `for await`] · four controls of the scan [comments read; strings taken for comments; reads not counted; a sent answer taken for a read; `for await` or a pipe unknown]
- `verify-tx-parse` (25): L0 fixtures [an over-cap fixture that fits] · L1, L2, L10, L11 [the whole list at 2 MB] · L3 one over-cap answer does not stop it [stops after one; no cancel] · L4 the node is marked cold [left warm] · L5, L6 the second is the last whole-list call [never stops; the stop does not open the fallback] · L7 only over-cap answers count [any other failure counts] · L8, L9 the second loop [it does not count; it does not stop] · L12 the limits stay [1,100 ids for 1,000] · L13 a 3 MB batch is read [the batch at 2 MB] · L14 a batch over 8 MB is refused [99 times the cap] · L15 an empty hash list after the stop [believed] · L16 control, an empty pool stays an empty pool [never believed] · L17 a batch of mined transactions [read as an empty pool] · L18 a refused later batch gives a partial list that says so [the whole list lost] · L19 to L22 whom the fallback asks [the old order; the reviewer's order; a warmed node counted as up; no place for the over-cap ones; a node that is down counted as up] · L23 a node that is down is asked last [not asked at all] · L24 the count survives a failure in the second loop [started again]
- `verify-record` (4): L1 the fee row through the job's own callers at 2,111,633 and 2,966,301 bytes [the wrapper drops its third argument; the call names no cap] · L2 over 8 MB refused, the height waits [no real cap; no cancel] · L3 the start height [no bound; one too low; one too high; counted from the chain's tip; the block record's floor gone] · L4 120 runs from 800 behind [no bound; one off either way]

CHANGED ASSERTIONS: none. `main`'s own copies of the six gates also pass on the new code, unedited.

THE `verify` SKILL'S STEPS, run on 22 Dec:
- `/live/mempool` · 1440 and 390 by typed URL, 768 through a nav link · classic · the built site with the real handler behind `/api/xmr/*` and six simulated nodes (400 transactions, whole list 4.63 MB, a batch 2.06 MB, three nodes restricted, one down). On `main`'s code the tiles are dashes and nothing is listed. With this change the transactions are listed, with weight, oldest and median. No sideways scroll and no new console message at any width.
- The API on that setup. Good: `/mempool` 200, `ok`, 400 transactions from `pool`; `/mempool/queue` 200, 400 listed, complete. Bad: `?x=1` and `/seat/nope` 400, no node asked. Every node down: 200 with `pool_list: unavailable`. A list over 8 MB: two whole-list calls, then 1,000 transactions through hashes and batches, `pool_complete: false`.
- Broken once: with the list on screen every node goes down. The page keeps the last list and its age counts up.
- The branch preview of `1ce428d`, live nodes: `/api/xmr/mempool` 200, `ok`, `pool`, 12 transactions, two nodes named as restricted. `/api/xmr/mempool/queue` 200, 14 listed, complete. `?x=1` 400, `/seat/nope` 400.
- UNVERIFIED: the upstream-down case on the preview, which needs the nodes themselves down (run locally instead) · a live answer above 2 MB, because the pool held 12 to 14 transactions · the recorder on live nodes, which runs only on production · the other two themes and motion, because nothing under `app/` changed but the label · memory on Vercel.

SECTION 6: every command exits 0, before the first commit and again with the stamp in place. `verify:bundle` 31 of 31. The other nine API gates exit 0 as well.

LAST LINE STARTING `gate:`: none appeared in the session up to this commit. Run by hand in CI mode on this tree, the same script printed `gate: evaluated 13 boxes in 1 handoffs, 0 open, 1 left for the PR step, check.sh passed`.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · to -25 (#254)

- **VERIFY: MATCHES §7.** Merged as `2509cfc`; production reads `v6 · #254`. L2's own prover gave the same verdict on 169 of 169 real blocks before the merge, and on the first three rows production wrote (3,833,079 `p2pool` by shape, 3,833,080 and 3,833,081 `hashvault` by view key). No view key's value is in any feed or log L2 read.
- **FINDINGS.**
  1. **Medium, live · `api/xmr.js:733` and `:853`.** On a busy pool the list goes unavailable, because every node's answer is over 2 MB. Older than -25. To see it fail: give `readPool` a stubbed `/get_transaction_pool` answer of 3 MB on every node, and `pool_list` is `unavailable`. Part A.
  2. **Medium · `api/cron/record.js:1074`.** The same cap refuses a large block's batch. L2's cause in -25 (a slow node) was wrong, and Part C of -25 followed it: since #254 the refused block also holds up every newer fee row, for about 30 blocks. To see it fail: block 3,833,079 on production from 22:22 UTC on 21 Dec, or a stubbed batch answer of 2,111,633 bytes. Part B.
- **ANSWERS** to -25's open questions.
  1. *The walk after a long outage:* yes, bound it to what the ring holds. Part B.2.
  2. *A dust output naming a `coinbasePayouts` pool:* accepted for now. The page will show such a match on a coinbase of several outputs as inferred, not proven. The rule itself is looked at again with tip verification.
  3. *The two Lows on the fees cursor (Sec-F2, Sim-F2):* deferred to the tip-verification handoff.
  4. *Source links for the registry:* Aqua is collecting them. They stay null until then.
- **FOLDS.** Nine standing rulings become ledger lines: R-01 to R-04, R-06 to R-08, R-10 and R-11. Part C. L2's own working rules stay in section 4.
- **NEXT.** -25 is closed and archived. After this handoff: tip verification, with the block part's order and the two Lows.
