---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-22
branch: claude/happy-franklin-c1n0sk
target: main
status: done
archived: true
archived-closed: 2026-12-21
written_by: cowork
owner: claude-code
---

# HANDOFF — the block record: the queue model on production, and one stored record per block

Base: `origin/main` at `866029d` (`866029d3005e4310393a1db5ca5ddfbc69faf0ea`, the #249 merge) and `origin/v7` at `659ab8b` (`659ab8b033b0b7719db13011627d4eb8f10f46f3`, the #250 merge). `git fetch origin`; if either is anything else, STOP and report. Put the session's assigned `claude/…` branch at `origin/main` and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-22.md`. **The pull request targets `main`, not `v7`.** Do not touch `v7`; you only read from it.

**Why `main`:** Aqua ruled on 21 Dec that the block audit is kept in two places: the browser leads for speed, and the store keeps the history for everyone. Scheduled jobs run on production only, so the store half lands here. It needs the queue model, which -21 put on `v7`. Part A brings that code across unchanged; Part B builds the record on it.

**Visible change in production:**
- the status bar and the Network page's Fork stat read "FCMP++ no date set" instead of naming March 2027;
- a block panel prints an em-dash for a field the node did not send;
- two routes exist that no page reads yet (`/api/xmr/mempool/queue`, `/api/xmr/mempool/seat/<txid>`), and one new feed (`/api/feeds?src=blockrecord`).

**For Aqua, at merge time:** a merge commit. Merging deploys production. Added cost: one node call and two store commands per block, about 720 blocks a day, so roughly 43,000 more store commands per 30 days on top of the recorder's 96,000.

## L2 RESOLUTION (answers to -20's ledger)

- **VERIFY.** #249 merged into `main` as `866029d` with its checks green; production reads `v6 · #249`. L2 read production on 21 Dec at 15:16 UTC: `src=poolrecord` live with 117 samples since 13:19 (spacing 60 s, one 120 s gap), 12 coarse samples, `src=chainrecord` live with two hourly samples (the second: `dt` 3600, `nb` 35, `sd` 26339222323328) and 16 seed points up to height 225,000. #250 (-21, the queue model) merged into `v7` as `659ab8b` with its checks green; L2's own reference of the rule agreed with `api/_queue.js` on 400 random pools.
- **ANSWERS** to -20's open questions.
  1. *(keep the pool minute when the 10-minute or chain blob cannot be read)* Accepted as built. The same rule applies to the new blobs here.
  2. *(refuse samples answered by the plain-HTTP fallback node)* Not now. The recorder stores what the site itself would show. It stays a design question for the node work in V8.
  3. *(is the read-only store token set in production)* Aqua's to check in Vercel. Nothing here depends on it.
- **Dispositions** of -20's deferred audit items: 1 (cache-key variance) waits on Aqua's firewall rate-limit decision; 4, 5 and 6 are accepted as they stand; a second log line is still not wanted.
- **FINDINGS.**
  1. -21 landed server code on `v7` that a production job now needs. From here on, server-side work that a scheduled job depends on lands on `main` first and reaches `v7` by the next sync.
  2. *(-21 §8, the float32 threshold)* Ruling: the model keeps its exact comparison. It will state the departure from monerod as one of its `assumptions`. That edit waits until `main` and `v7` hold identical copies of the file and have been merged once; it is not made here.
  3. *(-21 §8, `monero/TechTab.tsx:25`)* It stays, with the `/future` data and the simulator badge, for the Updates page port: `verify-future` §18 requires the date in three files.
- **FOLDS.** None. `CLAUDE.md`, `.claude/` and the template are not edited here.

**Push rule (Aqua, 20 Dec).** When every local gate is green and you have no open `QUESTION:`, push the branch and open a draft pull request into `main` without waiting. Then make the stamp commit (§4), push it, and watch CI. If a gate is red, or anything below says STOP, do not push: report. Never merge. Never push to `main` or `v7`. After the pull request merges, do nothing further: no follow-up pull request.

## 1 · GOAL

- `main` carries -21's code, byte for byte: the queue model, its two routes, its gate, the `verify-bands` fix, the block detail fix and the two "no date set" strings.
- The recorder keeps one row per mined block: its header facts, how many coinbase outputs it paid, and, when the recorder held a fresh projection for it, how the block compared with that projection.
- It keeps one row per UTC day built from those rows, for block-time averages and audit totals.
- `/api/feeds?src=blockrecord` serves both from the store only.
- The audit stays honest: it compares against a projection up to about a minute old, says so, and separates what the miner pulled from deeper in the queue from what the recorder never saw.

## 2 · CONTEXT

Measured by L2 from raw files on `main` at `866029d` and `v7` at `659ab8b`.

- **The seven -21 code commits on `v7`, in order:** `0617c63` (model and routes), `4e37801` (its gate and CI step), `21508c2` (`verify-bands` exit code), `9fc69ae` (block detail: a missing node field is `null`; the panel's em-dash), `b837963` (footer), `708ca6f` (gate pins), `59c84b2` (Network page).
- **They apply to `main` cleanly in principle:** `api/xmr.js`, `app/verify-bands.mjs`, `app/src/mempool/tx-detail.tsx`, `app/src/layout/Footer.tsx` and `app/src/pages/NetworkPage.tsx` are byte-identical on `main` and on `v7` before -21. `.github/workflows/ci.yml` differs between the branches, but the new step sits after "Gate: pool and chain recorder", which both have.
- **The files as they must end up** (SHA-256 on `v7` at `659ab8b`):
  - `api/_queue.js` `b4be22181887e36471c6d9bb9abbd510ecb75489f1cab7700d1c80dc1f32aa01`
  - `api/xmr.js` `f8e65d95d21ed493fc8dbf8bf53253fa42b942145242ad1a4fe7fef38e56e0fb`
  - `api/_tests/verify-queue.mjs` `a9c66547c6a487a25b8fea287449a06854be49e7908a1162d12ec44e303c5dbb`
  - `app/verify-bands.mjs` `a0f02d7d629f00431bc0ef0ed89de0a335a3d655359395009a6094b266b3bd67`
  - `app/src/layout/Footer.tsx` `d8bdc70f42b0ec47838b8af8be0186c1fe2524d930a41055fb24826339d01d47`
  - `app/src/pages/NetworkPage.tsx` `75b7111c46315970b0e2d5144d660d9e0662a51752815c06c8e0571530cc1f80`
  - `app/src/mempool/tx-detail.tsx` `87013b4683e283494fe4ab039d6aa94e5b5f7855b3454dad631e5c4db56b7e2d`
- **What the model gives the recorder:** `api/xmr.js` exports `readPool` and `shapeMempool` (`handleMempool` is the two in sequence), so one pool read yields both the tier histogram the recorder already samples and the full row list. `api/_queue.js` exports `projectQueue(rows, { median })`.
- **The recorder today** (`api/cron/record.js`, `api/_record-core.js`): one read and one write of the 1-minute blob on a normal minute; `meta: { last10m, lastChain }` hints; blobs written before the 1-minute blob; an unreadable or wrong-shape blob never overwritten; one `[record]` log line. Production already holds live blobs under the three existing keys.
- **Heights:** as in -20, `height` from `get_info` is the block count, so the newest existing block is `height − 1`, and the block a projection is for has block height equal to the count at snapshot time.
- **Bundle room on `main`:** -21 measured +5 B eager gzip and +78 B lazy raw. `main`'s ceilings are `lazyJsRaw` 1,067,250 against 1,067,051 measured, and `totalJsRaw` 1,335,750 against 1,335,496.

## 3 · SCOPE

**IN — Part A, the port (the lead alone)**

1. First `git show --stat` each of the seven commits. Together they may touch only the seven files in §2 and `.github/workflows/ci.yml`. If one also touches another path (a `v7` handoff file, say), pick that commit with `-n`, leave the other path out, commit it under its original message, and list it in §7. Then `git cherry-pick -x 0617c63 4e37801 21508c2 9fc69ae b837963 708ca6f 59c84b2`, in that order. A conflict in `.github/workflows/ci.yml` is resolved by adding the one "Gate: mempool queue model" step after the recorder's step and nothing else. A conflict anywhere else: abort, STOP, `QUESTION:`.
2. Prove the result: `sha256sum` of the seven files in §2 matches, and `git diff origin/v7 -- <each of the seven>` prints nothing.

**IN — Part B, the block record**

3. **`api/_record-core.js`:**
   - Keys `xmri:record:blocks:v1` and `xmri:record:blockdays:v1`. Constants `BLOCKS_MAX = 720`, `BLOCKDAYS_MAX = 3650`, `BLOCKS_PER_RUN = 3`, `SNAP_IDS_MAX = 4000`, `SNAP_MAX_AGE_S = 150`, `ID_PREFIX_HEX = 16`.
   - `snapshot(projection, height, nowS)` → `{ t, height, b1, rest, partial }` or `null`. `b1` is the id prefix (first 16 hex characters) of every transaction the model puts in block 1; `rest` is the prefix of every other pending transaction, in queue order. If `b1` alone exceeds `SNAP_IDS_MAX`, return `null`. If both together exceed it, cut `rest` and set `partial: true`.
   - `auditBlock(snap, blockHeight, minedIds, nowS)` → `{ projected, matched, left_out, pulled, unseen, age }` or `null`. It is `null` unless `snap` exists, `blockHeight === snap.height`, and `nowS − snap.t ≤ SNAP_MAX_AGE_S`. `projected` is the size of `b1`; `matched` the mined ids found in `b1`; `left_out` is `projected − matched`; `pulled` the mined ids found in `rest`; `unseen` the mined ids in neither; `age` is `nowS − snap.t`. When `snap.partial`, `pulled` and `unseen` are both `null`. The miner's own transaction is never counted.
   - `blockRow(header, payouts, audit, nowS)` → an array in this fixed order:
     `[height, timestamp, seen, weight, txs, reward, difficulty, payouts, projected, matched, left_out, pulled, unseen, age]`. `timestamp` is the header's own; `seen` is this job's clock; `payouts` is the number of outputs in the miner's transaction, or `null`; the last six are `null` when there is no audit. It returns `null` if a header field is missing or not a finite number.
   - `dayAdd(day, row)`: accumulates one row per UTC date of `seen`: `[date, blocks, txs, weight, reward, first_timestamp, last_timestamp, first_seen, last_seen, audited, projected, matched, left_out, pulled, unseen]`, sums where the name is plural or a quantity, first and last where it says so. `pulled` and `unseen` sum only rows where they are numbers.
   - Validators and the envelope builder for the feed (item 5).
4. **`api/cron/record.js`:**
   - Call `readPool()` once and `shapeMempool(read)` for the pool sample, in place of `handleMempool()`. The sample must be the same numbers as before.
   - **Block part,** after the pool read and before the snapshot is replaced. `top` is the newest existing block height. With `meta.lastBlock` absent, record only `top`. Otherwise the new heights are those in `(meta.lastBlock, top]`; take the newest `BLOCKS_PER_RUN` of them, oldest first. Older ones in a longer gap are not recorded: a gap is absent rows, never invented ones. When there are none, the part is `notdue` and reads nothing.
   - For each height: one `get_block` by height, raced against the run's deadline; the header, `tx_hashes`, and the miner transaction's output count from the block's JSON. Build the audit with the snapshot the blob held at the start of the run, then the row. Stop at the first height that fails; later heights wait for the next run.
   - Read the blocks blob, append the rows, fold each into the current day, and when the UTC date changes move the finished day to the days blob (read, append, write). Write order: days blob, blocks blob, then the 1-minute blob. `meta.lastBlock` advances only to the last height whose row was written.
   - **Snapshot,** after the block part: when the pool list is `ok` and the node reported a block weight limit, `projectQueue(read.txs, { median: limit ÷ 2 })` and store `snapshot(...)` as `snap` in the 1-minute blob. Otherwise `snap: null`. The snapshot's `height` comes from the pool read's own `get_info` (`read.info`), and if that differs from the tip height the run verified, a block landed mid-run and `snap` is `null`. A failed block fetch does not keep an old snapshot alive.
   - The blobs in production today keep working: no version bump. An absent `snap` and an absent `meta.lastBlock` read as `null`. An unreadable or wrong-shape blocks or days blob is never overwritten: the part reports `failed`, the run answers 500, and the pool minute is still written.
   - A minute with no new block still costs exactly one store read and one store write.
   - The log line gains two tokens at the end: `blocks=<n|notdue|skipped|failed> audit=<n>`. The response gains `blocks` and `audit`. Still no hostname, transaction id, upstream body or exception text anywhere.
   - Extend the header's budget arithmetic.
5. **`api/feeds.js`:** `src=blockrecord` (key `src`), store only, read-only token. Live → `200 { source: "blockrecord", status: "live", updatedAt, rule, fields, rows, day: { fields, current }, days: { fields, rows } }`, `Cache-Control: s-maxage=60, stale-while-revalidate=300`. `rule` says, in one line each: the audit compares the mined block with the recorder's projection taken up to `SNAP_MAX_AGE_S` seconds earlier; `unseen` includes transactions that arrived after that projection; `timestamp` is the miner's and `seen` is the recorder's, at one-minute resolution. An empty, unconfigured or unreadable blocks blob → degraded 200, `s-maxage=30`. An unreadable days blob alone leaves `days.rows` empty. Zero node calls. Update `FEEDS_SRC_KEYS` and the contract comment.
6. **`api/_tests/verify-record.mjs`:** new named cases, offline:
   - Snapshot: `b1` and `rest` are prefixes in queue order; over the cap `rest` is cut and `partial` set; `b1` alone over the cap → `null`; no limit or no list → `snap: null`.
   - Audit: wrong height → `null`; age 150 passes and 151 is `null`; `matched + left_out = projected`; `matched + pulled + unseen` equals the mined count; `partial` → `pulled` and `unseen` `null` with `matched` still counted; no snapshot → `null`.
   - Rows and days: field order; a missing header field → `null`; a day rolls exactly at the UTC date change; `pulled` and `unseen` skip `null`s.
   - Job: the first run records only the newest block; four new blocks → the newest three, oldest first; only the block whose height equals the snapshot's gets an audit; a failed `get_block` stops the part with `lastBlock` at the last written height; a production-shaped 1-minute blob with no `snap` and no `lastBlock` runs cleanly; a wrong-shape blocks blob → `failed`, 500, never overwritten, pool minute written; no new block → one read, one write, no `get_block`; a new block → exactly one `get_block`, one more read and one more write; the pool sample equals what `handleMempool` would have given; the log line's new shape.
   - Serving: live envelope with store calls only; empty → degraded 200; an unknown key → 400; days unreadable → rows still live.
7. Nothing else changes in `vercel.json`, in `.github/workflows/ci.yml` beyond Part A's step, or in `verify-nodes.mjs`: no function and no cron is added.

**OUT (non-goals)**

- **Any edit to the seven ported files after the cherry-picks.** `main` and `v7` must hold identical copies until the next sync has merged them; a difference now is a conflict then. If Part B seems to need a change in `api/xmr.js` or `api/_queue.js`, STOP and return `QUESTION:`.
- The browser half of the audit, any page that reads these feeds, and the mined-block summary with per-transaction fees: later handoffs on `v7`.
- The float32 assumption text. The remaining March 2027 strings. Backfilling blocks from before this job's first run.
- New store commands (lists, expiry, pipelines) or an SDK. `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, anything on `v7`.

## 4 · CONSTRAINTS

- **An audit is only what was measured.** No audit for a block the recorder held no fresh projection for. Nothing is estimated, interpolated or carried forward. A block the node could not serve is retried, and after the gap rule passes it by it is simply absent.
- **Never lose stored data.** Runs append, and drop from the front at a cap. The live production blobs must read correctly on the first run of the new code.
- **Credentials:** the job writes with the write token; the feed reads with the read-only token. Never read, print or ask for a token or an environment value.
- **Reviews before the push:** `security-auditor` on the changed job and the new feed. `director-quality`, or the lead against execution transcripts, re-judges every new or changed assertion, each with a failing-side probe; say in §7 who.
- **Classify every red** (a) caused by your change, fix the code; (b) cannot hold for a reason this brief did not foresee, STOP and `QUESTION:`. Assertion changes are allowed only in `verify-record.mjs` (new cases, and the existing log-line and call-count cases that this handoff changes on purpose). `verify-queue.mjs` arrives by cherry-pick and is not edited. `verify-bands` arriving with a real exit code is expected to be green; if it is red on `main`, STOP.
- **Bundle:** no ceiling raised. Part A is expected to add about +5 B eager gzip and +78 B lazy raw; Part B adds nothing. If a ceiling would be exceeded, STOP and `QUESTION:` with the numbers.
- **Self-closing, on `main`'s rules:** after the draft pull request exists and you know its number `N`, ONE stamp commit sets `SITE_PR = N`, adds the LOG line (`- XMRIRISH-20261221-22 · done — v6 · #N …`) and closes this file: `status: done`, `archived: true`, `archived-closed: <date>`, §7 complete. Use the real number.
- **Git:** no amend, no rebase, no force-push. Part A's seven commits stay as cherry-picks; Part B is its own commits. Ask before any Vercel deployment.
- **Fix rounds:** each fix is one new commit with a "fix round n" note in §8. After two rounds still red, STOP and report.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths.

## 5 · DONE-CRITERIA

- [ ] The seven files match the SHA-256 values in §2, and `git diff origin/v7 --` each of them prints nothing, at the final commit.
- [ ] `git grep -n "FCMP++ Mar 2027" -- app/src` prints nothing.
- [ ] `/api/xmr/mempool/queue` and `/api/xmr/mempool/seat/<txid>` answer; `verify-queue.mjs` is green and unedited.
- [ ] The job records at most `BLOCKS_PER_RUN` blocks a run, audits only a block it held a fresh projection for, and costs one read and one write on a minute with no new block.
- [ ] `src=blockrecord` reads the store only.
- [ ] `verify-record.mjs` covers every case in item 6 by name, each shown failing once on a broken subject; its earlier cases still pass or are changed only as §4 allows, each change listed.
- [ ] `typecheck`, `build`, `verify:static` (with `verify-bands` able to fail), `verify:bundle` (no raise), every `api/_tests/verify-*.mjs`, the six offline app gates: green. Locally against `serve-dist`: `verify-memdetail`, `verify-allreal-dom`, `verify-degraded`, `verify-future` and `verify-coldboot-live`: green.
- [ ] `git diff --name-only origin/main HEAD` lists only: the seven ported files, `.github/workflows/ci.yml`, `api/_record-core.js`, `api/cron/record.js`, `api/feeds.js`, `api/_tests/verify-record.mjs`, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and this handoff.
- [ ] `security-auditor` returned no open finding; the gate re-judgment is recorded.
- [ ] §7 complete. This file's `status:` is `done`.
- [ ] Pushed, the draft pull request into `main` open, the stamp commit pushed, and CI green on the latest commit.

## 6 · VERIFY COMMANDS

```
git fetch origin && git rev-parse origin/main origin/v7
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
node scripts/serve-dist.mjs &
npm run wait-preview
for f in verify-memdetail verify-allreal-dom verify-degraded verify-future verify-coldboot-live; do node "$f.mjs" || exit 1; done
cd .. && sha256sum api/_queue.js api/xmr.js api/_tests/verify-queue.mjs app/verify-bands.mjs app/src/layout/Footer.tsx app/src/pages/NetworkPage.tsx app/src/mempool/tx-detail.tsx
git diff --name-only origin/main HEAD
```

**Before merge** (L2 checks the preview): the queue and seat routes answer and agree; `src=blockrecord` → 200, `unavailable` unless the preview shares production's store; an unknown key → 400; `/api/cron/record` without the secret → 401; the status bar reads "no date set"; `/live/mempool` and a block panel render as before.

**After merge** (L2 checks production): the label reads `v6 · #N`; the first run's log line carries `blocks=` and `audit=`; within a few minutes `src=blockrecord` is live with a first row; the next block after that carries an audit whose `matched + left_out` equals `projected`; `src=poolrecord` keeps gaining one sample a minute with no break at the deploy.

## 7 · REPORT

status: done
archived-closed: 2026-12-21
pr (into main): #251 · https://github.com/aqua-019/satoshis-vision-v1/pull/251 (draft)
branch (the session's): claude/happy-franklin-c1n0sk
commits: `8c04387` docs(handoffs): open the handoff · Part A cherry-picks `8ba37d4` (0617c63) · `7ae0813` (4e37801) · `18c6d0b` (21508c2) · `52dbd82` (9fc69ae) · `971179a` (b837963) · `f7ade2d` (708ca6f) · `bf97044` (59c84b2) · Part B `7457891` feat(api): the block record · `a6967f3` test(api): verify-record · `3d56af7` fix(api): fix round 1 · then this stamp commit.
base SHAs (main, v7): `866029d3005e4310393a1db5ca5ddfbc69faf0ea`, `659ab8b033b0b7719db13011627d4eb8f10f46f3` (re-fetched at the final gate, unchanged).
node version(s): v22.23.5 (local). CI uses the workflow's own.
port (cherry-picks · conflicts · the seven SHA-256 values): `git show --stat` of all seven first: they touch only the seven §2 files and `.github/workflows/ci.yml`, so no `-n` pick was needed. Before picking, the five files the seven share with `main` were confirmed byte-identical on `main` and on `3d5aeec` (v7 before -21). `git cherry-pick -x` in the stated order: zero conflicts; `ci.yml` auto-merged and gained only the "Gate: mempool queue model" step (`if: always()`, `node ../api/_tests/verify-queue.mjs`) after the recorder's step. At the final commit all seven `sha256sum` values match §2 exactly and `git diff origin/v7 -- <each>` prints 0 bytes.
files added or changed: Part A: the seven §2 files + `.github/workflows/ci.yml`. Part B: `api/_record-core.js` (keys, constants, `BLOCK_FIELDS`/`DAY_FIELDS`/`BLOCK_RULE`, `snapshot`, `validSnap`, `auditBlock`, `blockFacts`, `blockRow`, `blockRowValid`, `dayKey`, `dayAdd`, `dayFold`, `dayRowValid`, `validBlocks`, `validDays`, `newBlocks`, `newDays`, `appendRows`, `appendDays`, `blockEnvelope`, `blockDegraded`; `new1m` gains `snap` and `meta.lastBlock`), `api/cron/record.js` (readPool + shapeMempool, block part, snapshot, two guards, log tokens, budget arithmetic), `api/feeds.js` (`src=blockrecord`, `FEEDS_SRC_KEYS`, contract comment), `api/_tests/verify-record.mjs`. Stamp: `app/src/data/siteVersion.ts`, `handoffs/LOG.md`, this file.
cases in verify-record (name · the probe that failed it): 40 → 82, all green; every new case and every changed assertion red under at least one mutant aimed at it, on an isolated copy, restored and `cmp`-proven. Test-engineer: 181 round-0 mutants + 40 fix-round mutants + 12 re-expressed after the fix round's re-indent; the 7 that red nothing are equivalent mutants, each reasoned (S13, A13, R09, D28, E06, J26, W10). Per case, one example: X3 constants · C01 `ID_PREFIX_HEX` 16→15 · X4 appendRows/appendDays · P01 `k >= newest` · X5 blockFacts · F01 header-height check removed · B1 snapshot prefixes in queue order · S01 unseated-rows loop dropped · B2 over the cap `rest` cut + `partial` · S03 `partial` never set · B3 `b1` alone over the cap → null · S06 · B4 no limit / no list → `snap: null` · J22 median = limit · A1 wrong height → null · A01 · A2 age 150 passes, 151 null · A02/A03 · A3 `matched + left_out = projected` · A07 · A4 `matched + pulled + unseen` = mined count · A06 · A5 `partial` → pulled/unseen null, matched counted · A08/A09 · A6 no snapshot → null · V01–V06 · D1 field order · R02–R07 · D2 a missing header field → null · R01 `block_size` fallback · D3 a day rolls exactly at the UTC date change · D01/D02 dayKey shifts · D4 pulled/unseen skip nulls · D07 null→0 · D5 a day never holds an unsafe sum · N01 the validity check removed · K1 first run records only the newest block · J01 · K2 four new blocks → newest three, oldest first · J02/J03 · K3 only the snapshot's height is audited · J30 · K4 a failed `get_block` stops the part, `lastBlock` at the last written height · J04/J06 · K5 a production-shaped 1-minute blob (no `snap`, no `lastBlock`) runs cleanly · J43 · K6 wrong-shape blocks blob → failed, 500, never overwritten, pool minute written · J11 · K7 no new block → one read, one write, no `get_block` · J07/J08 · K8 a new block → exactly one `get_block`, one more read, one more write · J14 · K9 the pool sample equals `handleMempool`'s · J15/J16 · K10 the log line's new shape · J17, J58–J60 · K11 a finished day moves to the days blob, days → blocks → 1m write order · J18/J40 · K12 days unreadable → failed, nothing written · J19 · K13 a tip that moved mid-run → `snap: null` · J21 · K14 a hostile reward cannot wedge the record · N01/N03 · K15 a stored record more than 30 above the tip → failed, "block tip refused" · N08/N10/N12 · K16 the operator reset · N13 · K17 an implausible jump → failed (60 s, 61 s, 0 s, 3600 s boundaries) · N15–N21 · K18 an ahead hint heals from the blob · N23/N24 · K19 the 500's error text names the cause · N25–N30 · W1 live envelope, store calls only · E04/W02 · W2 empty → degraded 200 · W04/W06 · W3 unknown key → 400 · W01 · W4 days unreadable → rows still live · N34/N37 · W5 an EMPTY days key is not degraded · N35/N36.
assertions changed (gate · check · why): verify-record J5 · the 200 body gains `blocks: 'notdue', audit: 0`; the carried meta gains `lastBlock`; the written blob carries `snap: null` (new assertion); the empty-store reads become `[1m, blocks, 10m, chain]` · the job now returns and stores these, and a first run has no hint so it reads the blocks blob. verify-record J8 · the log-line regex ends `ms=\d+ blocks=(\d+|notdue|skipped|failed) audit=\d+$`; the dedupe key strips ` ms=\d+` anywhere; `/ ms=1234$/` → `/ ms=1234 blocks=/` · the log line's new shape (§3 item 4). verify-record W4 (this handoff's own case) · its four Cache-Control checks for an unusable days blob `s-maxage=60, stale-while-revalidate=300` → `s-maxage=30` · fix round 1, F3. No other existing assertion changed; `verify-queue.mjs` arrived by cherry-pick and is unedited.
security-auditor result: round 1 on `7457891`: 0 Critical · 0 High · 2 Medium · 2 Low · 2 Info, each executed on a stubbed store and stubbed nodes. F1 Medium (a hostile reward wedges the record) FIXED · F2 Medium (an inflated tip freezes it silently) FIXED · F3 Low (a degraded days part cached at the full TTL) FIXED · F4 Low (worst-case run time ~86 s) ACCEPTED AS RISK · F5/F6 Info ACCEPTED. Round 2 on the fix: F1–F3 CLOSED by the auditor's own harnesses; 0 Medium; N1–N3 Low DEFERRED and N4 Info ACCEPTED, reasons in §8. CLEAR with executed evidence: the auth guard runs first (401, zero store and node calls, for every wrong secret), no host, txid prefix, upstream body or exception text in any response or log line (including the new `block tip refused`), GET/SET only, read-only token on every feed GET and the write token on every job SET, store keys are constants, the 2 MB body cap holds, `__proto__` in node JSON pollutes nothing. Pre-existing items outside the diff were reported and not changed: a non-constant-time bearer compare, the 401 text naming `CRON_SECRET`, `storeConfig(false)` falling back to the write token when `KV_REST_API_READ_ONLY_TOKEN` is unset, and case variants of `src` as distinct cache keys.
gate re-judgment (who · verdict): the LEAD, flat mode: no director was spawned (backend-api, test-engineer and security-auditor were delegated directly, never three at once on one branch), so the named re-judgment home is the lead, against the test-engineer's mutation transcripts plus 12 mutants of the lead's own on a separate isolated copy, each run beside an unchanged control that read green: day keyed on the miner timestamp (D3), audit count of every written row (K1/K3/K5/K8/K10/K11), live cache 60→61 (W1/W4), snapshot height from the verified tip (B4/K13), blocks failure not failing the run (K6/K12), jump guard aged on the timestamp (K17), ceil→round (K17), ahead test `>=` (K15), the jump branch not flagging `tipRefused` (K17), overflow checked on the reward column only (D5), overflow check removed (D5/K14). Verdict: every new and changed assertion falsifiable; none inert. The lead's first probe run read exit 1 on the control: the isolated copy lacked `app/verify-reporter.mjs`. The control caught it, the copy was fixed, and every result above is from the corrected run.
budget (node calls and store commands, per block and per day, beside the recorder's own): node: 1 `get_block` per recorded block, ~720 a day at the 2-minute target, at most `BLOCKS_PER_RUN = 3` a run, none on a minute with no new block; the pool read is the same single `readPool` as before. Store: a run with a new block adds 1 GET + 1 SET of the blocks blob (~1,440 a day); a UTC date change adds 1 GET + 1 SET of the days blob (2 a day); a guard trip costs the 1 GET and no SET. Beside the recorder's own 3,216 a day: total ~4,658 a day, ~139,700 per 30 days. The feed: 1 GET of blocks, +1 GET of days when blocks is live; zero node calls.
blob sizes (measured on fixtures at the caps, and the 1-minute blob with a full snapshot): blocks blob, 720 audited rows + a current day: 61,197 B (test-engineer fixture; 61,266 B on the backend's and the auditor's). Days blob, 3,650 rows: 452,655 B. 1-minute blob, 360 samples, no snapshot: 26,130 B; with a full 4,000-prefix snapshot (b1 150 + rest 3,850): 102,191 B (92,371 B and 104,643 B on the other two fixtures: the spread is fixture content, not the code); with a realistic ~60-transaction snapshot: ~27,330 B.
bundle (before → after): Part A only, measured against an isolated build of `origin/main`: totalJsRaw 1,335,496 → 1,335,577 (+81) · lazyJsRaw 1,067,051 → 1,067,129 (+78) · eagerJsRaw 268,445 → 268,448 (+3) · eagerJsGz (gzip -9) 90,549 → 90,558 (+9). `verify-bundle` 31/31, no ceiling raised; margins lazyJsRaw 121 B, totalJsRaw 173 B. Part B adds 0 B (no `app/` file).
gates (name · result): on `3d56af7`, the final code commit: `npm ci` ok · `typecheck` 0 · `build` 0 · `verify:static` 0 (`verify-bands` 52/0, now with a real exit code) · `verify:bundle` 31/31 · `api/_tests`: bounded ✅ · codebase 39/0 · cors 25/0 · feeds ✅ · history ✅ · markets ✅ · nodehealth ✅ · nodes 106/12 fixtured/1 skipped/0 · queue 30/0 · record 82/0 · releases-pipe 83/0 · status 33/6 fixtured/0 · tx-parse ✅ · x 73/0 · offline app: tiers ✅ · cbpending 27/0 · stale ✅ · confirmations ✅ · txdetail ✅ · feedcache ✅ · against `serve-dist` (listener confirmed by `lsof` → this checkout, served entry `index-ECS6lVOI.js` = `dist/index.html`'s): memdetail ✅ · allreal-dom ✅ · degraded ✅ · future ✅ · coldboot-live 21/0 (22 on the Part A tree: its 0a-2 mtime check is deliberately not run when the tree is clean and the stamp equals HEAD; 21 on two further runs). `git grep -n "FCMP++ Mar 2027" -- app/src`: nothing. CI on the stamp commit: see the pull request.
deps added: none.
deviations from spec: (1) `snapshot(projection, height, nowS, rows)` takes a fourth argument: `rest` also holds the rows the model seats nowhere (§3 says "every other pending transaction", and `projectQueue`'s `ordered` omits the double-spend and incomplete exclusions); `b1`/`rest` de-duplicated. (2) `rule` is four lines: the three §3 names plus one on how day rows group and sum. (3) Extra named cases X4 (appendRows/appendDays) and X5 (blockFacts) beyond item 6's list. (4) Fix round 1 added behaviour the spec did not describe: `dayAdd` passes over a row that would make the day invalid; the two guards (`BLOCK_AHEAD_MAX = 30`, `BLOCK_RATE_S = 30`) answer `failed`/500 with the new error text `block tip refused`; a hint more than 30 above the tip is read through the blob, so an empty blob restarts the record (§3 says "with `meta.lastBlock` absent, record only `top`"; an AHEAD hint is now treated as absent); a payload whose days blob is unusable is cached at `s-maxage=30` (§3 item 5 gives the live header without naming this case; CLAUDE.md forbids a degraded payload at the full TTL). (5) The lead edited one comment-only passage of `api/cron/record.js`'s header (the reset caution); no lead-written code.
scope sweep: `git diff --name-only origin/main HEAD` lists exactly the §5 set: `.github/workflows/ci.yml`, `api/_queue.js`, `api/_record-core.js`, `api/_tests/verify-queue.mjs`, `api/_tests/verify-record.mjs`, `api/cron/record.js`, `api/feeds.js`, `api/xmr.js`, `app/src/layout/Footer.tsx`, `app/src/mempool/tx-detail.tsx`, `app/src/pages/NetworkPage.tsx`, `app/verify-bands.mjs`, this file, plus `app/src/data/siteVersion.ts` and `handoffs/LOG.md` in this stamp commit. `vercel.json`, `verify-nodes.mjs`, `CLAUDE.md`, `.claude/`, `_TEMPLATE.md` and `v7` untouched; nothing pushed to `main` or `v7`; no Vercel deployment.
NOTES (for the page that will read this feed): an audit is null on any block the recorder held no projection for within 150 s, which includes every block of a minute the pool read failed. `unseen` counts transactions that arrived after the projection, so a large `unseen` on a busy block is expected, not a model miss. `pulled`/`unseen` are null when the projection was cut at 4,000 ids. The rows ring holds 720 blocks (~1 day); `days` holds finished UTC days by the recorder's `seen`, not the miner's timestamp. `days.rows` empty with `Cache-Control: s-maxage=30` means the days blob was unreadable, not that no day has finished. A day's `blocks` can be lower than the rows listed for that date if a row's sums were passed over (a hostile node only, §8 N3): compare the two before showing a day total. The 1-minute blob is ~27 KB at a typical pool and ~102 KB at the 4,000-id cap; read and written every minute at the cap that is ~9 GB a month against Upstash Free's 10 GB, so a long mempool flood is the bandwidth case to watch. During a guard trip the cron answers 500 `block tip refused` every minute and the feed keeps serving the last good rows.
open questions: none blocking. For L2: confirm the F3 reading (a live payload with an unusable days part cached at 30 s); rule on N1–N3 (the fix that removes the class is tip verification in `api/xmr.js`, a later handoff on `v7`); Aqua to check `KV_REST_API_READ_ONLY_TOKEN` is set in Vercel production, as the handoff already notes.

## 8 · LOOP FEEDBACK

<entries, dated, minimal context>

- 2026-12-21 · **fix round 1** (one commit, after `a6967f3`) · source: `security-auditor` on the Part B diff, 0 Critical / 0 High / 2 Medium / 2 Low / 2 Info. Fingerprints and dispositions:
  - F1 · `api/_record-core.js` `dayAdd` · Medium · a hostile `get_block` reward (2^53−1) made the stored day an unsafe sum, so `validBlocks` failed on every later read and the block record answered `failed` forever. FIXED: a row whose sums would leave an invalid day is passed over like an invalid row.
  - F2 · `api/cron/record.js` block part · Medium · an inflated verified tip stored a forged row, `meta.lastBlock` followed it and every later run answered `notdue` with no alarm; a reset needed editing the 1-minute blob. FIXED: `BLOCK_AHEAD_MAX = 30` and a jump bound (30 + one block per 30 s since the newest row's `seen`) answer `failed`, 500, `error: "block tip refused"`; a hint more than 30 above the tip is read through the blob, so deleting `xmri:record:blocks:v1` restarts the record.
  - F3 · `api/feeds.js` blockrecord · Low · days blob unusable → live payload at the full TTL. FIXED: `s-maxage=30` for that case; an EMPTY days key keeps the full header (CLAUDE.md: never cache a degraded payload at the full TTL). W4's header checks changed accordingly.
  - F4 · `api/cron/record.js` time budget · Low · ACCEPTED AS RISK, no change: the ~86 s worst case needs a node at its 44 s race limit and every store call at its timeout at once; with the store timing out the 1-minute write fails regardless; the next run recovers.
  - F5, F6 · Info · recorded in §7.
  - Round 2 (re-review of the fix, same auditor): F1–F3 CLOSED by its own executed harnesses; 0 Medium; three new Low, all of the hostile-node-as-tip-source class, DEFERRED: N1 a node that stays the tip source can ratchet the record ahead inside the jump bound (~31 blocks a run), after which the guards answer 500 until reset — the real fix is tip verification in `api/xmr.js` (`getVerifiedTipInfo` prefers the higher height), which this handoff forbids editing; N2 an empty blob (first run, or a reset taken while a lying node answers) has no anchor — anchoring on `meta.lastBlock` would false-alarm forever after a long block-part outage, so the runbook line "reset only once the tip is honest again" is in the job's header instead; N3 a hostile first row of a UTC day leaves that day's aggregate excluding the later rows (the rows ring is complete) — a skipped-row marker would change the spec's fixed 15-field day row. N4 Info: honest false alarms exist (a reorg deeper than 31, a 10x surge during a recorder outage), loud and self-healing.
  - Convergence: round 1 → 2 Medium + 2 Low; round 2 → 0 Medium + 3 Low. Stopped by judgment, not by the cap: a third round would trade hostile-node residuals against more honest false alarms, and the fix that removes the class lives in a file this handoff forbids.
  - Gate: `verify-record` 74 → 82 (D5, K14–K19, W5 new; W4's four Cache-Control checks changed). Every new case and the changed W4 shown red under a targeted mutant (test-engineer, 40 new mutants, plus 12 re-expressed round-0 mutants) and independently by the lead (6 mutants, control green).
