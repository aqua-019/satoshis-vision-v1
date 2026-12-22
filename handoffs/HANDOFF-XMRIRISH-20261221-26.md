---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261221-26
branch: claude/intelligent-feynman-64nf3v
base: main
status: in_progress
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

- [ ] A pool answer of 3 MB is read whole through `readPool`: `pool_list` is `ok`, `pool_source` is `pool`, and every transaction is listed. Fails when: `pool_list` is `unavailable`, as it is on the base commit.
- [ ] A batch answer of 2,111,633 bytes or more gives a fee row through the job's own default `rpcHttp`, with only the global `fetch` stubbed. Fails when: the run logs `fees=skipped` and the cursor stays, as on the base commit, or when the test injects its own `rpcHttp`, because that passes while production still fails.
- [ ] A pool batch answer between 2 and 8 MB is read whole by `hydratePoolHashes`. Fails when: the read returns null.
- [ ] An answer over 8 MB is refused on all three paths, and its stream is cancelled. Fails when: any of the three reads it to the end.
- [ ] Two over-cap answers to `/get_transaction_pool` in one read are the last such calls in it, and the fallback then runs even if no node answered 404. One over-cap answer does not stop the cascade. Fails when: a third node is asked for the whole list, or a single bad node ends the read.
- [ ] `MAX_TX_LIST_BYTES` is used at exactly three call sites, and `MAX_UPSTREAM_BYTES` everywhere else as before. Fails when: a search finds a fourth, or `verify-bounded` loses its 2 MB pin.
- [ ] The fees catch-up never asks for a height below `lastBlock - 239`, and the block record's oldest row still wins when it is higher. Fails when: a cursor 800 blocks behind asks for a lower one.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in §7. Fails when: an assertion has no red run.
- [ ] The §6 commands exit 0.
- [ ] The `verify` skill's steps for a change under `api/` are listed in §7, each one run, or under UNVERIFIED with the reason.
- [ ] Re-judged in a fresh context by `director-quality`, because this touches RPC reads. No finding of Medium or higher is open.
- [ ] The ledger holds the nine lines word for word, with their ids as given and no existing line changed. Fails when: the diff of that file removes or edits a line, or an id R-05, R-09 or R-12 appears.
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

STATUS:
MODEL:
EFFORT:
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

Also give: the size and time of the largest fixture parsed · each new assertion with the probe that failed it · which gate assertions changed and why · the last line starting `gate:` that the session saw, or that none appeared.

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
