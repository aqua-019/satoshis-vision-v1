---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-23
branch: claude/sweet-albattani-xraq3m
target: main
status: done
archived: true
archived-closed: 2026-12-21
written_by: cowork
owner: claude-code
---

# HANDOFF — block fees: what each mined block's transactions paid, kept by the recorder

Base: `origin/main` at `cea680b` (`cea680b3afaaed5e122ddf02d88e29a363dc2a7a`, the #251 merge). `git fetch origin`; if `origin/main` is anything else, STOP and report. Put the session's assigned `claude/…` branch at `origin/main` and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-23.md`. **The pull request targets `main`, not `v7`.** Do not touch `v7`.

**Why:** the V7 mempool page draws each recent block with its fees, its median fee rate and a band of one dot per transaction tinted by fee tier. The block record keeps header facts and the audit, but nothing about what the block's transactions paid. Working that out on demand costs a fan of node calls per visitor. The recorder already fetches every new block; it now fetches that block's transactions once, for everyone. A scheduled job runs on production only, so this lands on `main` (the rule from -22: server work a job depends on lands here first).

**Visible change: none.** One new feed, `/api/feeds?src=blockfees`, that no page reads yet.

**For Aqua, at merge time:** a merge commit. Added cost per block: one or two node calls and two store commands, about 43,000 more store commands per 30 days (about 183,000 in all, of the Free plan's 500,000). Bandwidth: about 1.1 GB more per 30 days, on top of L2's estimate of 5.7 GB against the Free plan's 10 GB. You chose on 21 Dec to move the store to pay-as-you-go; this is comfortable there, and tight if the store is still on Free.

## L2 RESOLUTION (answers to -22's ledger)

- **VERIFY.** #251 merged into `main` as `cea680b` with its checks green; production reads `v6 · #251` and the status bar reads "FCMP++ no date set". The seven ported files were byte-identical to `v7`. L2 ran the 82-case gate and the 30-case queue gate itself, and ran the job for 41 simulated minutes from a production-shaped blob: all 20 audits matched L2's own expectation. On production the new code's first run was 16:38:07 UTC: `pool=unavailable … blocks=1 audit=0`, then `pool=appended … blocks=1 audit=0` at 16:39. `src=blockrecord` is live; its first two rows (3,832,902 and 3,832,903) carry no audit because the minute before each had no projection. `/api/xmr/mempool/queue` answers on production.
- **ANSWERS** to -22's open questions.
  1. *(F3: a live payload whose days part is unusable is cached for 30 s)* Confirmed. That is the reading of the rule.
  2. *(N1 to N3: a node that stays the source of the chain height)* DEFERRED to its own handoff on tip verification. It will target `main`, not `v7`, by the rule from -22, and it is not this one: `api/xmr.js` and `api/_queue.js` stay untouched here too.
  3. *(the read-only store token)* L2 saw the variable's name in Vercel on 21 Dec: it is set for all environments. Closed.
- **Accepted from -22:** the two tip guards, the day-sum guard, the fourth `snapshot` argument, the four-line `rule`.
- **FINDINGS.** The store is Upstash for Redis on the Free plan (seen in Vercel, 21 Dec). Aqua ruled the same day to move it to pay-as-you-go; that is his click.
- **FOLDS.** None. `CLAUDE.md`, `.claude/` and the template are not edited here.

**Push rule (Aqua, 20 Dec).** When every local gate is green and you have no open `QUESTION:`, push the branch and open a draft pull request into `main` without waiting. Then make the stamp commit (§4), push it, and watch CI. If a gate is red, or anything below says STOP, do not push: report. Never merge. Never push to `main` or `v7`. After the pull request merges, do nothing further: no follow-up pull request.

## 1 · GOAL

- For each block the recorder has recorded, it keeps one fee row: the fees its transactions paid in total, their bytes, how many transactions and how many bytes fall in each of the node's four fee tiers, and the lowest, median and highest fee rate.
- `/api/feeds?src=blockfees` serves those rows from the store only.
- A row is either complete or absent. A block whose transactions could not all be read gets no row yet, and is tried again.

## 2 · CONTEXT

Measured by L2 from raw files on the #251 head, which is what `main` now holds.

- **The recorder** (`api/cron/record.js`, `api/_record-core.js`): parts run in this order: pool, block, snapshot, coarse, chain; the 1-minute blob is written last and carries `meta: { last10m, lastChain, lastBlock }` hints and `snap`. The block part takes the newest `BLOCKS_PER_RUN = 3` new heights, one `get_block` each, and already holds each block's header and `tx_hashes` in the run.
- **Per-transaction facts, already parsed elsewhere:** `api/xmr.js` exports `rpcHttp`, `TX_BATCH_SIZE` (100, the restricted-node ceiling for `/get_transactions`), `parseTransaction(raw, txid)` and `txSizeFromEntry(raw)`. A mined transaction's fee is in its decoded JSON; its size is its blob's byte length. A node does not report a mined transaction's weight.
- **Tiers:** `feeTierIndex(rate, tiers)` (exported) is the one classification the API uses. The pool sample already takes the node's four floors from the run's pool read.
- **Rows live today:** `xmri:record:blocks:v1` holds 14-column rows. Do not change that shape: this handoff adds a second ring beside it.
- **Patterns to copy:** everything -22 built: the hint in `meta` with the blob's newest row as the authority, the deadline race, the write order, "an unreadable blob is never overwritten", the envelope builder, the degraded envelope, `FEEDS_SRC_KEYS`.

## 3 · SCOPE

**IN**

1. **`api/_record-core.js`:**
   - Key `xmri:record:blockfees:v1`. Constants `FEES_MAX = 240`, `FEES_PER_RUN = 2`.
   - `feeRow(height, txs, tiers)` → an array in this fixed order, or `null`:
     `[height, txs, fees, bytes, n0, n1, n2, n3, b0, b1, b2, b3, rate_min, rate_median, rate_max, r0, r1, r2, r3]`. `txs` is the transaction count; `fees` the sum of their fees in piconero; `bytes` the sum of their blob sizes; `n` and `b` the count and bytes per tier, slow to fastest, by `feeTierIndex(fee ÷ size, tiers)`; the three rates are fee ÷ size floored to an integer, the median being the element at `floor(n ÷ 2)` of the ascending list; `r` the four tier floors used.
   - It returns `null` unless every transaction has a fee that is a non-negative safe integer and a size that is a positive safe integer, `tiers` is four finite numbers, and every sum is a safe integer. A block with no transactions gives a row of zeros with the three rates `null`.
   - Validators, `appendFeeRows` (ascending by height, cap from the front, never a duplicate height), and the feed envelope.
2. **`api/cron/record.js`, a fees part,** after the block part and before the snapshot:
   - It runs only when the pool part ran, the run's pool read gave four tier floors, and under 25 s of the run have elapsed. Otherwise `skipped`, and it reads nothing.
   - `last` is the newest row in the fees blob, with `meta.lastFees` as a hint so a minute with nothing to do reads nothing. The heights to do are those in `(lastFees, lastBlock]`, where `lastBlock` is the newest height the block record holds after this run's block part; take the newest `FEES_PER_RUN`, oldest first. With `meta.lastFees` absent, do only the newest recorded block. Older heights in a longer gap are not done.
   - For each height: reuse the block part's `get_block` answer when this run has it, otherwise one `get_block`. Then `/get_transactions` for its `tx_hashes` with `decode_as_json: true`, in batches of `TX_BATCH_SIZE`, each raced against the run's deadline. The row is built only if the number of transactions returned equals both `tx_hashes.length` and the header's `num_txes`, and each returned hash is one that was asked for. Anything else: no row for that height, stop the part, try again next run.
   - Read the fees blob, append, write it before the 1-minute blob. `meta.lastFees` advances only to the last height written. An unreadable or wrong-shape fees blob is never overwritten: `failed`, the run answers 500, and the pool minute and the block rows are still written.
   - The blobs in production keep working with no version bump: an absent `meta.lastFees` reads as `null`.
   - A minute with no new block still costs exactly one store read and one store write.
   - The log line gains one token at the end: `fees=<n|notdue|skipped|failed>`. The response gains `fees`. Still no hostname, transaction id, upstream body or exception text.
   - Extend the header's budget arithmetic.
3. **`api/feeds.js`:** `src=blockfees` (key `src`), store only, read-only token. Live → `200 { source: "blockfees", status: "live", updatedAt, rule, fields, rows }`, `Cache-Control: s-maxage=60, stale-while-revalidate=300`. `rule` says: sizes are blob bytes, because a node does not report a mined transaction's weight; rates are fee ÷ bytes; tiers are the node's floors at the time the row was made, carried in the row. Empty, unconfigured or unreadable → degraded 200, `s-maxage=30`. Zero node calls. Update `FEEDS_SRC_KEYS` and the contract comment.
4. **`api/_tests/verify-record.mjs`:** new named cases, offline:
   - `feeRow`: field order; the tier counts add to `txs` and the tier bytes to `bytes`; the median picks element `floor(n ÷ 2)`; an empty block → zeros and `null` rates; a missing fee, a zero size, a non-integer fee, or an unsafe sum → `null`; three finite tiers → `null`.
   - Job: the first run does only the newest recorded block; three recorded blocks behind → the newest two, oldest first; a block of 150 transactions makes exactly two `/get_transactions` calls; a block already fetched by the block part makes no second `get_block`; a short answer (149 of 150) → no row, `lastFees` unchanged; an answer holding a hash that was not asked for → no row; no tier floors this run → `skipped`, nothing read; a production-shaped 1-minute blob with no `lastFees` runs cleanly; a wrong-shape fees blob → `failed`, 500, never overwritten, pool minute and block rows written; no new block → one read, one write, no node call beyond the pool read; the log line's new shape.
   - Serving: live envelope with store calls only; empty → degraded 200; an unknown key → 400.
5. Nothing changes in `vercel.json`, `.github/workflows/ci.yml` or `verify-nodes.mjs`: no function, no cron and no CI step is added.

**OUT (non-goals)**

- Any edit to `api/xmr.js` or `api/_queue.js`. If this seems to need one, STOP and `QUESTION:`.
- Changing the 14-column block rows, the day rows, the audit, or the guards.
- Per-transaction rows, coinbase output values, daily fee totals, backfilling blocks from before this job's first run.
- Any page or client code. New store commands or an SDK. `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, anything on `v7`.

## 4 · CONSTRAINTS

- **Complete or absent.** A fee row is never built from part of a block. Nothing is estimated, scaled up from a sample, or carried forward.
- **A node's answer is input, not truth.** Every number from a transaction is range-checked before it is summed; one hostile or malformed entry costs that block its row and nothing else. No stored value may ever make the blob unreadable.
- **Never lose stored data.** Runs append, and drop from the front at the cap. The live production blobs must read correctly on the first run of the new code.
- **Credentials:** the job writes with the write token; the feed reads with the read-only token. Never read, print or ask for a token or an environment value.
- **Reviews before the push:** `security-auditor` on the fees part and the new feed. `director-quality`, or the lead against execution transcripts, re-judges every new or changed assertion, each with a failing-side probe; say in §7 who.
- **Classify every red** (a) caused by your change, fix the code; (b) cannot hold for a reason this brief did not foresee, STOP and `QUESTION:`. Assertion changes are allowed only in `verify-record.mjs`: the new cases, and the existing log-line, response-shape and call-count cases this handoff changes on purpose, each listed in §7.
- **Bundle:** 0 B delta. Any change → STOP.
- **Self-closing, on `main`'s rules:** after the draft pull request exists and you know its number `N`, ONE stamp commit sets `SITE_PR = N`, adds the LOG line (`- XMRIRISH-20261221-23 · done — v6 · #N …`) and closes this file: `status: done`, `archived: true`, `archived-closed: <date>`, §7 complete. Use the real number.
- **Git:** no amend, no rebase, no force-push. Ask before any Vercel deployment.
- **Fix rounds:** each fix is one new commit with a "fix round n" note in §8. After two rounds still red, STOP and report.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths.

## 5 · DONE-CRITERIA

- [x] The job builds a fee row only from a block whose every transaction it read, does at most `FEES_PER_RUN` blocks a run, and costs one read and one write on a minute with no new block.
- [x] `src=blockfees` reads the store only.
- [x] `git diff origin/main HEAD -- api/xmr.js api/_queue.js` prints nothing.
- [x] `verify-record.mjs` covers every case in item 4 by name, each shown failing once on a broken subject; changed earlier cases are listed.
- [x] `typecheck`, `build`, `verify:static`, `verify:bundle` (0 B delta), every `api/_tests/verify-*.mjs`, the six offline app gates: green.
- [x] `git diff --name-only origin/main HEAD` lists only: `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js`, `api/_tests/verify-record.mjs`, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and this handoff.
- [x] `security-auditor` returned no open Medium or higher finding; the gate re-judgment is recorded.
- [x] §7 complete, with the measured fees blob size at the cap. This file's `status:` is `done`.
- [ ] Pushed, the draft pull request into `main` open, the stamp commit pushed, and CI green on the latest commit.

## 6 · VERIFY COMMANDS

```
git fetch origin && git rev-parse origin/main
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
cd .. && git diff --name-only origin/main HEAD && git diff --stat origin/main
```

No browser gate is touched; the pull request's CI runs the full suite.

**Before merge** (L2 checks the preview): `src=blockfees` → 200, `unavailable` (the job runs on production only); an unknown key → 400; `/api/cron/record` without the secret → 401; `src=blockrecord`, `src=poolrecord` and the queue route unchanged.

**After merge** (L2 checks production): the label reads `v6 · #N`; the log line carries `fees=`; within a few minutes `src=blockfees` is live; L2 recomputes one row from the chain itself (the block's transactions, read through `/api/xmr`) and compares every column; `src=blockrecord` and `src=poolrecord` keep their cadence with no break at the deploy.

## 7 · REPORT

status: done
archived-closed: 2026-12-21
pr (into main): #252 · https://github.com/aqua-019/satoshis-vision-v1/pull/252 (draft)
branch (the session's): claude/sweet-albattani-xraq3m
commits:
- `8fc8391` docs(handoffs): open the handoff
- `e8279b9` feat(api): block fees and `src=blockfees`
- `3363484` test(api): verify-record 82 → 111
- `967dc60` fix(api): fix round 1
- `1bebdaa` fix(api): fix round 2
- then this stamp commit
base SHA (main): `cea680b3afaaed5e122ddf02d88e29a363dc2a7a`. It was re-fetched at the final gate and is unchanged.
node version(s): v22.23.5 locally. CI uses the workflow's own.
files added or changed:
- `api/_record-core.js`:
  - constants: `BLOCKFEES_KEY`, `FEES_MAX` 240, `FEES_PER_RUN` 2, `FEES_MAX_TXS` 2000, `FEE_FIELDS` (19), `FEE_RULE` (4 lines);
  - functions: `tierIndex` (a local copy of `feeTiersOf`'s comparisons, pinned by E8 at every boundary), `isTxid`, `hexBytes`, `txFeeFacts`, `feeRow`, `feeRowValid`, `validFees`, `newFees`, `appendFeeRows`, `feeEnvelope`, `feeDegraded`;
  - `new1m` gains `meta.lastFees`.
- `api/cron/record.js`:
  - the fees part, with the block part's `get_block` answer reused;
  - `FEES_START_BUDGET_MS` 25 s and `FEES_END_MS` 30 s, through `race(thunk, limitMs)`;
  - the `BLOCK_AHEAD_MAX` guard on the fees hint and the fees record;
  - held at `skipped` on a refused tip;
  - `fees=` on the log line and `fees` in the response;
  - the header, including the budget arithmetic and the runbook.
- `api/feeds.js`: `src=blockfees`, `FEEDS_SRC_KEYS`, and the contract comment.
- `api/_tests/verify-record.mjs`: 82 → 118.
- Stamp commit: `app/src/data/siteVersion.ts`, `handoffs/LOG.md`, this file.
cases in verify-record (name · the probe that failed it): 82 → 118, all green. Every new case and every changed assertion was red under at least one mutant aimed at it, on an isolated copy, restored and `cmp`-proven.
- Test-engineer, round 0: 158 mutant runs; 17 that red nothing are equivalent, each reasoned.
- Test-engineer, rounds 1 and 2: m1–m16 and n1–n2; m12 is equivalent after round 2, reasoned in §8.
- Lead: L1–L14, R1–R11 (R7 anchored twice), S1–S4.
One example probe per case:
- E1 field order · E-order1 (fees/bytes swapped)
- E2 tier sums · E-tier1 (`<` → `<=` on a floor)
- E3 median floor(n÷2) · E-med (lower middle) and L1
- E4 empty block · E-empty
- E5 a missing fee, a zero size or an unsafe sum → null · E-gFeesSum and L12
- E6 three tiers → null · E-gTiersArr
- E7 the handoff's literals · E7-key and E7-max
- E8 `tierIndex` matches `feeTierIndex` · E-tierfin and L8
- E9 `txFeeFacts` · E9-pruned and E9-inpool
- E10 `feeRowValid`/`appendFeeRows` · E10-nsum and E10-append
- E11 `FEES_MAX_TXS` = 20 × `TX_BATCH_SIZE` · m11 (2100)
- M1 first run does the newest only · M-nolast
- M2 newest two, oldest first · M-window and L9
- M3 150 txs → two calls · M-batch and L13
- M4 no second `get_block` · M-reuse and L5
- M5 a short answer → no row · M-count and L3
- M6 a stranger → no row · M-stranger and L4
- M7 no tiers → skipped · M-tiers
- M8 production-shaped meta · M-norm
- M9 wrong-shape blob → 500, never overwritten · M-pred and L6
- M10 a quiet minute: one read, one write · M-notdue, L2 and m13
- M11 log line · M-log
- M12 a duplicate, in-pool, other-block or fee-less entry · M-dup and L11
- M13 no hash, host or upstream text · M13-hash and M13-upstream
- M14 the 25 s start budget · M-start and L10
- M15 hand-computed row · Z-readkey
- N1 the 2,000-id cap · m1, m2 and R1
- N2 `FEES_END_MS` · m3, m4a, m4b, R2 and R3
- N3 an ahead hint · m5, m6 and R4
- N4 a fees record far above is refused · m7, m8, R5, R6 and R10
- N5 refusal-only 500 text · m10 and R9
- N6 a refused tip holds the fees part · n1, n2, S1, S2 and S4
- Z1 live envelope · Z-env-filter
- Z2 empty → degraded · Z-deg-status
- Z3 unknown key → 400 · Z-keyset
- Z4 wrong-shape or unreadable → degraded · Z-nostore and L14
assertions changed (gate · check · why), every one in verify-record. Each is the response, log or call-count shape this handoff changes on purpose, or a fix round's own behaviour:
- X3 · `new1m().meta` gains `lastFees: null`.
- J5 · the 200 body gains `fees: 'notdue'`; the carried meta gains `lastFees`; the empty-store reads become `[1m, blocks, blockfees, 10m, chain]`.
- J8 and K10 · the log-line regexes end ` fees=(\d+|notdue|skipped|failed)$`.
- K1 and K8 · the response gains `fees: 1`; reads gain KFEES after KBLOCKS; writes become `[blocks, blockfees, 1m]`.
- K5 · the written meta gains `lastFees`.
- K7 · the response gains `fees: 'notdue'`.
- K11 · the response gains `fees: 1`; reads gain KFEES after KDAYS; writes become `[days, blocks, blockfees, 1m]`.
- Round 1, M10 · the `NEWEST + 1000` iteration becomes `NEWEST + 30`. The old iteration asserted the F2 defect; +31 and +1000 move to N3.
- Round 2, M9 · "refused tip AND unreadable fees blob" now expects `[500, failed, skipped, block tip refused]` with zero fees reads or writes, and its guard-only control expects fees `skipped`.
- Round 2, N5(c) · replaced, because its state no longer exists.
Fixture call-site moves (not assertions): K2, K4, K7 and K15 pass the new `fees:` seed option; K18's two seeds set an honest `lastFees`.
No check was loosened.
security-auditor result:
- Round 1, on `e8279b9`: 0 Critical · 0 High · 2 Medium · 1 Low · 7 Info, every finding executed against a stubbed store and stubbed nodes.
  - F1 Medium (a hostile `get_block` with 31,296 ids starved the chain part every minute): FIXED.
  - F2 Medium (an ahead `meta.lastFees` skipped the read forever, so the documented reset did nothing): FIXED.
  - F3 Low (run time): FIXED by F1.
- Re-audit, on `967dc60`: F1–F3 CLOSED by the auditor's own harnesses, and 0 Medium.
  - N4 Low (the fees part ran on a block record the block part had just refused): FIXED in round 2.
- Re-check, on `1bebdaa`: N4 CLOSED. No new finding at Low or above. Nothing at Medium or above is open.
- DEFERRED:
  - A node holding exactly 2,000 ids can still spend up to 30 s a minute (Low; the option is a back-off).
  - The block part's own `get_block` still races 44 s (pre-existing; the block guards are out of scope).
- ACCEPTED, all Info:
  - I1 a persistently bad height costs a GET and a few node calls a minute until the window rolls.
  - I2 a junk newest row is store corruption only.
  - I3 a lying node can fabricate rows, the block record's trust class.
  - I4 no reorg revision.
  - I5 a pruned node gives no row.
  - I6 `updatedAt` is passed through.
  - I7 no lock between concurrent runs.
  - I8 a fees-only refusal reads `block tip refused`; the body's `blocks`/`fees` fields tell them apart.
  - I9 a real block over 2,000 ids gets no row.
  - I10 the 42-call worst case counts cascade fetches.
  - C5 a refused tip hides a wrong-shape fees blob until the tip is honest.
- CLEAR, with executed evidence:
  - the `CRON_SECRET` guard is byte-identical and runs first (8 wrong-secret cases: 401, zero store and node calls);
  - a 400,000-input fuzz of `txFeeFacts`/`feeRow` found 0 violations, and every built row passes `feeRowValid` after a JSON round trip;
  - ~50 hostile `/get_transactions` shapes, `__proto__` included, pollute nothing;
  - an unreadable or wrong-shape fees blob is never written, and the pool minute and block rows still are;
  - no host, txid, upstream body, store detail or exception text reaches any response or log line, shown by 12 needle scenarios plus a refusal-path scenario, with a mutant positive control flagged;
  - the feed makes 1 KV GET with the read-only token and zero node calls;
  - one pass of the real 6-node cascade bounds the amplification;
  - no new `process.env` read, sink or dependency.
- Pre-existing, outside the diff, reported and unchanged:
  - `storeConfig(false)` falls back to the write token when `KV_REST_API_READ_ONLY_TOKEN` is unset;
  - the bearer compare is not constant-time, and the 401 text names `CRON_SECRET`;
  - case and spelling variants of `src` are distinct cache keys;
  - `rpcHttp` warns name public reference hosts;
  - -22's N1–N3 and F4.
gate re-judgment (who · verdict): the LEAD, in flat mode. No director was spawned: backend-api, test-engineer and security-auditor were delegated directly, and at most two at once on one branch. The named re-judgment home is therefore the lead.
- The lead worked from the test-engineer's mutation transcripts and the auditor's harness transcripts.
- The lead also ran 30 mutants of its own on a separate isolated copy, beside an unchanged control that read green before and after each set, with every restore `cmp`-identical:
  - L1–L14 on the feature;
  - R1–R11 on fix round 1, with R7 anchored twice because the first anchor matched the block part too;
  - S1–S4 on fix round 2.
- L7, R8 and S3 are identity mutants and read NONE. Every other mutant redded the case aimed at it.
- Verdict: every new and changed assertion is falsifiable, and none is inert. The one inert gap found, m4b, was closed by N2(c) before the commit.
budget (node calls and store commands, per block and per day, beside the recorder's own):
- Node calls per recorded block:
  - 0 `get_block` when the block part fetched it in the same run (the normal case), else 1;
  - plus ceil(txs ÷ 100) `/get_transactions`;
  - at most `FEES_PER_RUN` = 2 blocks a run;
  - none on a minute with no new block;
  - worst case 2 × (1 + 20) = 42 a run;
  - ~1–2 a block, about 720–1,440 a day.
- Store: a run that writes a fee row adds 1 GET + 1 SET of the fees blob, ~1,440 a day = ~43,200 per 30 days.
  - A quiet minute adds none: 1 read and 1 write in all, asserted by M10.
  - A refusal costs 1 GET and no SET.
- Totals: beside the recorder's 3,216 a day and the block record's 1,442, the total is ~6,098 a day, ~183,000 per 30 days.
- Bandwidth: ~25 KB read and written per block, ~1.1 GB per 30 days.
- The feed makes 1 GET and zero node calls.
blob sizes:
- The fees blob at the cap (240 realistic rows) measures 24,883 B, ~104 B a row. The pessimistic bound is 64,375 B, and the auditor's 240 rows measured 20,822 B.
- A full 240-row `src=blockfees` response measures 23,159 B.
- The largest `/get_transactions` answer on a fixture: 100 synthetic 2-in/2-out entries make 1,085,250 B (1.035 MiB) against the 2 MiB `MAX_UPSTREAM_BYTES`, so ~1.9× headroom.
- The cap is reached at an average of ~2,995 B a transaction in a full batch. See NOTES.
gates (name · result), on `1bebdaa`, the final code commit:
- `npm ci` ok · `typecheck` 0 · `build` 0 · `verify:static` 0 · `verify:bundle` 31/31.
- `api/_tests`: bounded ✅ · codebase 39/0 · cors 25/0 · feeds ✅ · history ✅ · markets ✅ · nodehealth ✅ · nodes 106/12 fixtured/1 skipped/0 · queue 30/0 · record 118/0 · releases-pipe 83/0 · status 33/6 fixtured/0 · tx-parse ✅ · x 73/0.
- Offline app gates: tiers ✅ · cbpending 27/0 · stale ✅ · confirmations ✅ · txdetail ✅ · feedcache ✅.
- `git diff origin/main HEAD -- api/xmr.js api/_queue.js` prints nothing.
- CI on the stamp commit: see the pull request.
bundle (before → after): 0 B. `app/dist` was built from an isolated worktree of `origin/main` and from this branch, and the two are byte-identical file for file: 213 files, every SHA-256 equal. That covers eagerJsRaw 268,448, lazyJsRaw 1,067,129 and totalJsRaw 1,335,577 B. No ceiling was touched. The stamp moves `SITE_PR` 251 → 252, one digit at the same length: every size is unchanged, and `verify:bundle` was re-run 31/31 on the stamped tree.
deps added: none.
deviations from spec:
1. `_record-core.js` carries its own `tierIndex`, because the pure core may not require `api/xmr.js`. E8 pins it to `feeTierIndex` at every boundary, and the job still classifies against the four floors the pool read gave.
2. `txFeeFacts` reads `txnFee` and the blob bytes directly rather than through `parseTransaction`. A pruned entry counts only when both halves are present.
3. Refusals beyond the spec's list:
   - an entry still `in_pool`, or carrying another `block_height`;
   - a malformed or repeated id in `get_block`;
   - more than `FEES_MAX_TXS` (2,000) ids (fix round 1).
4. The fees part has its own end, `FEES_END_MS` 30 s (fix round 1). The spec said only "raced against the deadline".
5. The fees hint and record are guarded by `BLOCK_AHEAD_MAX` (fix round 1), and a refused tip holds the part at `skipped` (fix round 2). The spec's "`meta.lastFees` as a hint" is now "a hint, distrusted when far ahead".
6. A fees read failure keeps the existing `store read failed` text, and a fees-record refusal reuses `block tip refused`. No new error text was added.
7. Cases E7–E11, M12–M15, N1–N6 and Z4 go beyond item 4's list.
8. The lead edited comment-only header text in `api/cron/record.js` (the operator-reset caution, since rewritten by fix round 1) and wrote no code.
scope sweep:
- `git diff --name-only origin/main HEAD` lists exactly the §5 set: `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js`, `api/_tests/verify-record.mjs`, this file, plus `app/src/data/siteVersion.ts` and `handoffs/LOG.md` in this stamp commit.
- Untouched: `api/xmr.js`, `api/_queue.js`, `vercel.json`, `.github/workflows/ci.yml`, `verify-nodes.mjs`, `CLAUDE.md`, `.claude/`, `_TEMPLATE.md` and `v7`.
- Nothing was pushed to `main` or `v7`, and there was no Vercel deployment.
NOTES (for the page that will read this feed):
- Join to `src=blockrecord` on `height`, and tolerate a missing partner on either side. A fee row can exist for a height whose block row was dropped, and a block row can have no fee row.
- A missing fee row means that block was never read completely, not that it paid nothing. It is never estimated and never back-filled: only the newest two heights a run are tried.
- `fees`, `bytes`, `b0..b3` are piconero and blob bytes.
- `rate_*` are floored piconero per byte, and are null only for an empty block. A node does not report a mined transaction's weight, so the rate is per blob byte, not per weight unit.
- Tiers are judged against `r0..r3`, carried in the row, so a row stays readable if the node's floors move.
- The rows ring is 240 blocks, about 8 hours.
- A block whose transactions sum past the 2 MiB per-answer cap in one batch of 100 (an average above ~3 KB each), or that claims more than 2,000 ids, has no row by design.
- During a tip refusal the cron answers 500 every minute, the fees part is held at `skipped`, and the feed keeps serving the last good rows.
- Operator reset: delete `xmri:record:blockfees:v1` together with `xmri:record:blocks:v1` (the job's header has the runbook).
open questions: none blocking. For L2 to rule on:
- (1) The DEFERRED Low: a node holding exactly 2,000 ids can spend up to 30 s a minute; a back-off per height would remove it.
- (2) Real-chain evidence for the 2,000 cap and the 2 MiB batch headroom. Real block sizes were not measured here: the cap and the headroom figures are fixture-based.
- (3) Aqua to confirm `KV_REST_API_READ_ONLY_TOKEN` is set in Vercel production. -22 noted it, and this feed relies on it the same way.

## 8 · LOOP FEEDBACK

<entries, dated, minimal context>

- 2026-12-21 · **fix round 1** (one commit, after `3363484`) · source: `security-auditor` on `e8279b9`, 0 Critical / 0 High / 2 Medium / 1 Low / 7 Info, every finding executed on a stubbed store and stubbed nodes (the real `rpc`/`rpcHttp` cascades with a stubbed fetch for the hostile-node cases). Fingerprints and dispositions:
  - F1 · `api/cron/record.js` fees part · Medium · no cap on the ids one `get_block` may claim, and the fees part shared the 44 s `CHAIN_DEADLINE_MS`. One consistent hostile node claimed 31,296 ids in a 2 MiB answer, the part issued 626 `/get_transactions` (~205 MB), and at 100 ms a batch every run reached 44 s, so the chain part's 40 s start gate failed every minute. FIXED: `FEES_MAX_TXS = 2000` (`api/_record-core.js`): a block claiming more ids gets no row and costs no `/get_transactions`. Also `FEES_END_MS = 30_000`: the fees part's node calls race it through `race(thunk, limitMs)`, and its two loop checks use it. Block and chain calls keep 44 s by the default argument, and N2(b) asserts that.
  - F2 · `api/cron/record.js` fees part · Medium · a `meta.lastFees` at or above `meta.lastBlock` was trusted for a skip with no store read. The documented operator reset (delete the fees key) therefore did nothing while the hint sat ahead, and a fees row far above the block record wedged the part silently. FIXED by mirroring the block part's guard with `BLOCK_AHEAD_MAX` (30):
    - a hint more than 30 above `meta.lastBlock` is read through the blob, and an empty blob restarts the fees record at the newest block;
    - a fees blob whose newest valid row is more than 30 above `meta.lastBlock` answers `fees=failed`, 500 `block tip refused`, with no node call and nothing written;
    - the 500 text says `block tip refused` only when every failed part failed by refusal, and is otherwise unchanged;
    - the header runbook is rewritten.
  - F3 · run time · Low · up to +44 s on fast-block paths, with 10 profiles newly over 60 s. Addressed by F1's `FEES_END_MS`; the re-audit measures the 30 s choice against the auditor's own 36 s proposal.
  - I1–I7 · Info · recorded in §7, no change.
  - P1–P5 · pre-existing, outside the diff · recorded in §7, no change.
  - Preflight rulings, backend-api: F2's refusal is chained as `if (refused) … else if (heights.length === 0)` so the ~75-line block is not re-indented (CORRECTED from the worker's plan). The block part's own 44 s exposure is pre-existing and its guards are out of scope (DEFERRED, see §7).
  - Preflight rulings, test-engineer: the 2,000-tx row in N1 is asserted whole, from hand arithmetic (CORRECTED from a validity-only check). The virtual-time patch honours `clearTimeout` and is restored in a `finally`.
  - Two existing reds caused by the fix, both on purpose: M10's `NEWEST + 1000` iteration asserted the F2 defect, and became `NEWEST + 30`, the bound. K18's seed defaulted `meta.lastFees` to its ahead block hint, so `fees: NEWEST` was added to its two seeds and its assertions are byte-identical.
  - Gate: `verify-record` 111 → 117 (E11, N1–N5 new). Test-engineer: 11 required mutants (m1–m11) plus m3a/b, m4a/b and m12–m16, each red; m4b redded nothing until N2(c) was added, which closed an inert gap. Lead: 12 mutants of different shapes on a separate isolated copy (R1–R11 with R7 anchored twice, R8 the identity mutant), every one red on its target case and R8 reading NONE, with controls green before and after and each restore `cmp`-identical to the working tree.
- 2026-12-21 · **fix round 2** (one commit, after `967dc60`) · source: the same `security-auditor`'s re-audit of round 1. F1, F2 and F3 are CLOSED by its own harnesses:
  - F1: 0 `/get_transactions` against 31,296 claimed ids, and the chain part `appended` under the hostile node.
  - F2: the documented reset works end to end, and a fees record at 9e15 now answers a loud 500 every minute.
  - F3: `FEES_END_MS` measured at 30 s against the auditor's own 36 s on the same 864-profile grid:
    - fast-block subset max: 57.2 s at 30 s, 63.1 s at 36 s, 71.3 s as shipped;
    - profiles newly over 60 s against `cea680b`: 0 at 30 s, 2 at 36 s, 10 as shipped;
    - fee rows on the 192 honest profiles: 52, 52 and 52;
    - so the 30 s choice is measured, not asserted.
  - Result: 0 Medium.
  - New, and fingerprinted:
    - N4 · `api/cron/record.js` fees part entry · Low · present since `e8279b9`. The fees part ran on `meta.lastBlock` in a run whose block part had just refused the tip. An honest node got 1 fees GET and 1 hopeless `get_block` a minute; a lying node got a fabricated row written at the inflated height, with `meta.lastFees` following it. FIXED: `if (poolRan && tipRefused) { fees = 'skipped'; } else if (poolRan) { … }`. A refused run computes no tiers and makes no fees read, no node call and no write. The two-guards header says so, and its parenthetical is trimmed back to "a coarse or chain part also failed".
    - The F1 residual (a node holding exactly 2,000 ids can still spend up to 30 s a minute) is CHANGED to Low and DEFERRED, with a back-off as the option.
    - I8 Info: a fees-only refusal reads `block tip refused` while `blocks` is healthy. ACCEPTED, because the body's part fields tell them apart.
    - I9 and I10 Info: a real block over 2,000 ids gets no row and is retried while it is in the window, and the 42-call worst case counts cascade fetches. Both recorded in §7.
  - Preflight rulings:
    - backend-api: CORRECTED a redundant ternary to the `poolRan && tipRefused` guard.
    - test-engineer: CORRECTED N6 route (b)'s seed to two heights behind, so that the mutant removing the guard shows reads, node calls and a write, and not only a changed label.
  - Re-check: the auditor confirmed N4 CLOSED on its D1/D2 harness. Both routes give 0 fees reads, 0 node calls and no row, with the 500 still loud. No new finding at Low or above. One Info: C5, a refused tip beside a wrong-shape fees blob, now reads `block tip refused`, because the fees part no longer reads; the blob is checked again once the tip is honest.
  - Gate: `verify-record` 117 → 118 (N6 new). These existing assertions changed on purpose:
    - M9's "refused tip AND unreadable fees blob" now expects `[500, failed, skipped, block tip refused]` and zero fees reads or writes;
    - M9's guard-only control now expects fees `skipped`, not `notdue`;
    - N5(c), "tip refused + fees refused", is unreachable and is replaced by "a refused tip skips the fees part even with a fees record far above".
  - Mutants, test-engineer: n1 and n2 red M9, N5 and N6. m1–m16 were re-run and each is still red, except m12 (the `feesByRefusal` term dropped). m12 is now an EQUIVALENT mutant, reasoned: that term differs only when a non-refusal fees failure coexists with a refusal, and on a tip-refused run fees is held at `skipped`.
  - Mutants, lead, on a separate isolated copy: S1 (a guard that cannot fire), S2 (`notdue` for `skipped`) and S4 (the jump guard no longer flagging `tipRefused`) each red. S4 reds K17 and N6, which proves N6 route (b) rides the jump guard. S3, the identity mutant, reads NONE, and controls are green before and after.
  - Convergence: round 1 → 2 Medium + 1 Low; round 2 → 0 Medium + 1 Low (fixed) + Info; re-check → 0 findings at Low or above. Stopped clean inside the two-round cap.
