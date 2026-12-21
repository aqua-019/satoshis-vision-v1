---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-23
branch: claude/sweet-albattani-xraq3m
target: main
status: in_progress
archived: false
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

- [ ] The job builds a fee row only from a block whose every transaction it read, does at most `FEES_PER_RUN` blocks a run, and costs one read and one write on a minute with no new block.
- [ ] `src=blockfees` reads the store only.
- [ ] `git diff origin/main HEAD -- api/xmr.js api/_queue.js` prints nothing.
- [ ] `verify-record.mjs` covers every case in item 4 by name, each shown failing once on a broken subject; changed earlier cases are listed.
- [ ] `typecheck`, `build`, `verify:static`, `verify:bundle` (0 B delta), every `api/_tests/verify-*.mjs`, the six offline app gates: green.
- [ ] `git diff --name-only origin/main HEAD` lists only: `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js`, `api/_tests/verify-record.mjs`, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and this handoff.
- [ ] `security-auditor` returned no open Medium or higher finding; the gate re-judgment is recorded.
- [ ] §7 complete, with the measured fees blob size at the cap. This file's `status:` is `done`.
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

status:
archived-closed:
pr (into main):
branch (the session's):
commits:
base SHA (main):
node version(s):
files added or changed:
cases in verify-record (name · the probe that failed it):
assertions changed (gate · check · why):
security-auditor result:
gate re-judgment (who · verdict):
budget (node calls and store commands, per block and per day, beside the recorder's own):
blob sizes (the fees blob at the cap · the largest `/get_transactions` answer seen on a fixture):
gates (name · result):
bundle (before → after):
deps added:
deviations from spec:
scope sweep:
NOTES (for the page that will read this feed, and how it joins `src=blockrecord` by height):
open questions:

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
