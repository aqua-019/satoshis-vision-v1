---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-21
branch: claude/epic-albattani-wc1cei
target: v7
status: done
archived: true
archived-closed: 2026-12-21
written_by: cowork
owner: claude-code
---


# HANDOFF — D5 · the mempool queue model: projected blocks by monerod's rule, a seat for every pending transaction

Base: `origin/v7` at `a91ab1e` (`a91ab1e7f31f7d4f804bff916bc659d7a6226d98`, the #247 merge) and `origin/main` at `866029d` (`866029d3005e4310393a1db5ca5ddfbc69faf0ea`, the #249 merge). `git fetch origin`; if either is anything else, STOP and report. Put the session's assigned `claude/…` branch at `origin/v7` and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-21.md`. **The pull request targets `v7`, never `main`.**

**Visible change, on `v7` previews only:** almost none. The status bar stops naming a fork month. A block panel shows an em-dash where it showed `NaN` or a made-up 0. Everything else is server-side: two new `/api/xmr` routes that no page reads yet.

**For Aqua, at merge time:** a merge commit.

## L2 RESOLUTION (answers to -19's ledger)

- **VERIFY.** #247 merged into `v7` as `a91ab1e`, a two-parent merge commit, on 21 Dec. The session reports CI green on its head `b53a245`: the build job, shards 1 to 5 (49 of 49 gates) and `hardening gates`; L2 did not see the checks itself. L2 checked the preview in a real browser before the merge: Classic only on `/live/mempool` and on `?v=reactor`, `?v=terminal` and `?v=orbital`; a `?block=` link opened its block; ⌘K listed Mempool once; the label read `v6 · r0`; no page error, no request to another host, no sideways overflow at 390 px. `classic.tsx`, `CLAUDE.md`, `handoffs/LOG.md`, `vercel.json` and `siteVersion.ts` were byte-identical to the base. After the merge the session opened #248 (archive -19, add a LOG line). Aqua closed it unmerged on L2's advice: `v7` handoffs do not edit `handoffs/LOG.md`, and that line would have conflicted with `main`'s at this sync. -20 (the recorder) then merged into `main` as `866029d`, pull request #249, with all its checks green; `main` now carries `SITE_PR = 249`, one new line in `handoffs/LOG.md`, `api/cron/record.js`, `api/_record-core.js`, `api/_tests/verify-record.mjs`, and an eighth `functions` entry in `vercel.json`. L2 read production after the merge: the label is `v6 · #249`; the job's first two runs logged `[record] pool=appended coarse=appended chain=appended seed=8` at 13:19 UTC and `pool=appended coarse=notdue chain=notdue seed=0` at 13:20; `src=poolrecord` and `src=chainrecord` are `live`.
- **ANSWERS** to -19's four questions.
  1. *(`verify-bands` cannot fail)* Fixed here, §3 Part D item 10.
  2. *(`verify-vitals`' stale fixture)* The search form stays the measured interaction for now. The fixture is refreshed in the handoff that ports MoneroMempool, when the page's payload changes anyway.
  3. *(Classic's desktop pan)* Leave it unasserted. MoneroMempool replaces Classic's place; asserting a layout that is about to go buys nothing.
  4. *(the block panel's missing field)* Fixed here, §3 Part D item 11.
- **Dispositions** of -19's other deferred items. 2 (`BarSeries` runtime probe): DEFERRED to the handoff that next touches `/live/network`'s gates. 4 (`verify-hydrate` serves no feed): ACCEPTED, by design. 6 and 7 (the vacuous `open()` wait; fourteen `waitForFunction` calls whose bound is never applied): DEFERRED to one gate-tooling handoff, with the three gates' own browser lookup from -18. 8 (`verify-memperf` is inert): DEFERRED; it is re-pointed at MoneroMempool when that exists. 9 (stale comments): fix only those in files this handoff edits. 10 and 11 (orphan gates, unprovable CSS): ACCEPTED as they stand.
- **Deviations in -19, ruled.** The CSS fix for the phone header: ACCEPTED. Commit `5e10a08`'s wrong message: ACCEPTED as corrected by `09f87a1`; history is not rewritten, and nobody reverts or cherry-picks the first without the second. Re-pointing a check whose subject survives onto Classic: ACCEPTED, and it is now the rule (§4).
- **FINDINGS.** `app/src/layout/Footer.tsx` line 67 prints the literal `FCMP++ Mar 2027` on every page, on `main` and `v7`. No fork date is set, and Aqua ruled on 28 Nov that the site says so. Fixed here, §3 Part D item 12.
- **FOLDS.** None. `CLAUDE.md`, `.claude/` and the template are not edited on `v7`.

**Push rule (Aqua, 20 Dec).** When every local gate is green and you have no open `QUESTION:`, push the branch and open a draft pull request into `v7` without waiting. Then watch its CI. If a gate is red, or anything below says STOP, do not push: report. Never merge. Never push to `main` or `v7`. After the pull request merges, do nothing further: no follow-up pull request.

## 1 · GOAL

- `v7` carries everything `main` has, including -20's recorder.
- The server can answer, for the pool as it is now: which pending transactions would be in the next block and in each of the seven after it, by the rule monerod itself uses to build a block; where every pending transaction sits in that queue; and which block a new transaction at each of the node's four fee tiers would land in.
- A single transaction's seat can be asked for by id.
- Classic keeps working exactly as it does: its route and its payload do not change.

This is the model the V7 MoneroMempool is drawn from. It builds no part of that page.

## 2 · CONTEXT

Measured by L2 on `v7` at `a91ab1e` from raw files, and on monerod's `release-v0.18` branch (latest tag `v0.18.5.5`) on 21 Dec. Re-measure line numbers before relying on one.

- **What exists:** `handleMempool` in `api/xmr.js` (about line 904). It reads the pool with a fallback for restricted nodes, classifies each transaction by the node's four `get_fee_estimate` floors, and builds `projected_block` by sorting on fee rate and filling to `block_weight_limit` (600 kB). That is not how a block is built: a miner's template stops near the median, 300 kB, unless fees pay the penalty. It returns the first 100 rows as `recent_txs`.
- **monerod's rule** (`tx_memory_pool::fill_block_template`, `src/cryptonote_core/tx_pool.cpp`; `get_block_reward`, `src/cryptonote_basic/cryptonote_basic_impl.cpp`; `create_block_template`, `src/cryptonote_core/blockchain.cpp`):
  - Order: fee ÷ weight, highest first; ties by receive time, earliest first; then by transaction id bytes.
  - `median = block_weight_limit ÷ 2`. `max = 2 × median − 600` (the bytes reserved for the miner's own transaction).
  - Walk the order. For each transaction of weight `w` and fee `f`, with `W` the weight and `F` the fees accepted so far: if `W + w > max`, skip it. Otherwise `coinbase = reward(W + w) + F + f`; if `coinbase` is below the best coinbase so far, skip it; otherwise accept it and that coinbase becomes the best. Skipping continues the walk; it does not end it. The best coinbase starts at `reward(0)`.
  - `reward(W)`, with `M = max(median, 300000)` and `B` the base reward: `B` when `W ≤ M`; otherwise `floor(floor(B × (2M − W) × W ÷ M) ÷ M)`, in integers wider than 64 bits (use `BigInt`).
  - `B` is the tail emission, 600,000,000,000 piconero a block, which `handleEmission` in `api/xmr.js` already states.
  - Checked values at `M = 300000`: `reward(300000) = 600000000000`; `reward(300001) = 599999999993`; `reward(306700) = 599700733333`; `reward(330000) = 594000000000`; `reward(450000) = 450000000000`; `reward(599400) = 2397600000`.
  - monerod also skips transactions that are not yet relayed, not ready, or that spend a key image already in the template. A public node shows only one of these: `double_spend_seen`.
- **What a public node does not give:** per-transaction receive times on the restricted fallback (`receive_time_source` already says which source applies), and `weight` on that same fallback (rows carry `blob_size`; `weight` may be `null`).
- **The page that will read this, not built here:** `docs/v7-mockups/moneromempool.html`: the chain ribbon's projected slabs, the eight-cell forecast, the tracked lane's "seat n · block +k", fee tiers "by block position", and the pending table grouped by projected block. Arrivals between polls are the page's own business (it compares successive polls); the server does not report an inflow.
- **Tests' home:** `api/_tests/`, offline, with `deps` injected as the existing pool tests do. `api/` is CommonJS where `xmr.js` is; match the file you edit.

## 3 · SCOPE

**IN — Part A, the sync (the lead alone)**

1. `git merge --no-ff origin/main` on the branch, resolved by the rules in §4. No hand edits outside conflict hunks.

**IN — Part B, close -19**

2. In `handoffs/HANDOFF-XMRIRISH-20261220-19.md`: `archived: true`, `archived-closed: <date>`, and in §7 the pull request (#247), the merge commit (`a91ab1e`) and "CI green on `b53a245`, per the session". Nothing else in that file.

**IN — Part C, the queue model**

3. **`api/_queue.js` (new, CommonJS, pure, no network):**
   - `reward(weight, median, base)` as in §2, `BigInt` inside, exact on the checked values.
   - `orderPool(rows)`: the order in §2. A row's weight is its `weight` when the node gave one, else its `blob_size`. Receive time is the node's when present, else the site's first sighting, else unknown; unknown sorts after known, then by id.
   - `fillBlock(ordered, median, base)` → the accepted rows, the skipped rows in order, and the block's `weight`, `fees`, `coinbase` and `penalty` (`base − reward(weight)`).
   - `projectQueue(rows, { median, base, blocks: 8 })`: run `fillBlock`, then run it again on what was skipped, up to eight blocks. Rows flagged `double_spend_seen` are left out of every block and counted. Returns the blocks, each row's `seat` (1-based place in the order) and `block` (1 to 8, or `null` past the eighth), and what is left beyond.
   - `tierPositions(rows, tiers, opts)`: for each tier floor, add one phantom transaction of `REF_WEIGHT = 2200` bytes (a two-input, two-output transaction) at exactly that rate, placed behind every real row paying that rate or more, run `projectQueue`, and report the block the phantom lands in.
4. **`GET /api/xmr/mempool/queue`** (keys: the path only). From one pool read:
   ```
   { pool_list, pool_source, receive_time_source,
     model: { rule, source_ref, median_weight, max_weight, base_reward, ref_weight,
              weight_source, tiebreak, assumptions: [...] },
     txs_total, txs_listed, truncated, excluded_double_spend,
     txs:    [ { txid, weight, fee, fee_rate, fee_tier, inputs, outputs, seen, block } ],
     blocks: [ { index, tx_count, weight, fees, fee_rate_floor, fee_rate_median,
                 fill_pct, over_median, penalty } ],
     beyond: { tx_count, weight },
     tiers:  [ { tier, rate, weight_ahead, block } ] }
   ```
   - `txs` is in seat order (index + 1 is the seat), at most `QUEUE_LIST_MAX = 1500` rows; the model always runs over the whole pool, so `blocks`, `beyond` and `tiers` are exact even when `truncated` is true.
   - `median_weight` is the node's `block_weight_limit ÷ 2`. When the node did not report a limit, `model` and everything derived from it are `null`: never fall back to 300 kB silently.
   - `weight_source` is `"node"`, `"blob_size"` or `"mixed"`; `tiebreak` is `"node"`, `"first_seen"` or `"txid"`. `assumptions` names, in fixed strings: the median does not move across the eight blocks; no transaction arrives; readiness and key-image conflicts are unknown beyond `double_spend_seen`.
   - `tiers` is `null` when the node gave no fee estimate; the rest still answers.
   - When the pool list failed: `pool_list: "unavailable"`, and `model`, `txs`, `blocks`, `beyond`, `tiers` are `null`. Never an empty list for a failed read.
   - Cache: the fast tier, as `mempool`; the degraded rules in `cacheControlFor` apply unchanged.
5. **`GET /api/xmr/mempool/seat/<txid>`** (64 hex characters, else 400 with a fixed string): `{ txid, in_pool, seat, block, weight_ahead, txs_total }`; `in_pool: false` with `null`s when it is not pending; the same unavailable rule. Same cache tier.
6. **One pool read, two shapes.** `handleMempool` may be split so both routes share its pool read and its rows. Its own result must stay deep-equal to today's on every existing fixture, and `/api/xmr/mempool`, `mempool/recent` and `mempool/projected` answer as before. `projected_block` is not changed here; Classic still reads it.
7. **`api/_tests/verify-queue.mjs` (new):** offline; every fetch stubbed. Named cases:
   - `reward`: the six checked values; `W > 2M` refused.
   - Order: rate first; equal rates by earlier receive time; equal again by id; unknown receive time after known.
   - Under the median: every row in block 1, no penalty, `over_median` false.
   - Past the median: a row whose fee exceeds the penalty it causes is accepted; one whose fee does not is skipped; a later, smaller row that pays is still accepted after a skip.
   - The hard limit: a row that would pass `2M − 600` is skipped.
   - Eight blocks and `beyond`: tx counts over the blocks plus `beyond` plus `excluded_double_spend` equal `txs_total`; every listed row's `block` agrees with the block that holds it; seats are 1..n with no gap.
   - `double_spend_seen` rows are in no block.
   - Weight fallback: `weight_source` reads `"blob_size"` and `"mixed"` on the matching fixtures.
   - Tiers: an empty pool puts all four in block 1; a pool with one full block of high-fee weight puts the lowest tier in block 2; no fee estimate → `tiers: null`.
   - Routes: an unavailable pool → `null`s and the degraded cache header; no reported limit → `model: null`; `truncated` at 1,501 rows with exact `blocks`; an unknown query key → 400; a bad txid on `seat` → 400; a txid not in the pool → `in_pool: false`.
   - Unchanged: `handleMempool`'s result deep-equal before and after on the existing fixtures.
8. **CI:** one step in the build job beside the other `api/_tests` steps, "Gate: mempool queue model" (`node ../api/_tests/verify-queue.mjs`).
9. **`api/xmr.js` contract comment and the cache table** gain the two routes. The allowed-keys function gains them.

**IN — Part D, three small repairs**

10. **`app/verify-bands.mjs`:** exit with the reporter's result (`process.exit(r.finish())`, as the other gates do). Then list in §7 every other gate whose last statement discards the reporter's result the same way, and fix each one found. Probe each fix: break one assertion, see a non-zero exit, restore.
11. **Block detail, missing fields:** in `handleBlockDetail`, `long_term_weight` is the node's number or `null`, not `|| 0`. The block panel prints an em-dash for `null`. Then read every other `|| 0` and `|| <literal>` on a node-reported field in `handleBlocks` and `handleBlockDetail`; fix those of the same kind (a missing field shown as a real number) and list each in §7 with its verdict. Leave the `tip` route's `target: info?.target || 120` for `QUESTION:` unless a reader can be shown to handle `null`.
12. **`app/src/layout/Footer.tsx` line 67:** the fork cell reads `FORK v<n> · FCMP++ no date set`. No month, no quarter, no year.

**OUT (non-goals)**

- Any MoneroMempool page code, any client reader for the two new routes, and any change to Classic beyond item 11's em-dash.
- Changing `projected_block`, `recent_txs` or anything else `/api/xmr/mempool` returns.
- Mined-block summaries (fees, median rate, payouts, the per-block composition band): the next handoff.
- Block audit (what a miner added or left out against the projection). It needs a memory of each projection, and where that lives, the store or the browser session, is Aqua's open decision.
- Reading -20's recorder feeds from a page.
- `handoffs/LOG.md`, `SITE_PR`, `SITE_REL`, `SITE_ERA`, `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, `docs/v7-mockups/`, `vercel.json`.

## 4 · CONSTRAINTS

- **Conflict rules for Part A, in order:**
  1. Changed on one side only: git takes it.
  2. Changed on both sides and merged cleanly: accept, list the path in §7, and re-read the result for `siteVersion.ts`, `ci.yml` and `LOG.md`.
  3. A conflict in `app/src/data/siteVersion.ts`: keep `v7`'s structure and take `main`'s `SITE_PR` value. `SITE_REL` stays 0.
  4. A conflict in `.github/workflows/ci.yml`: take `main`'s content and keep `v7` in both branch lists, and keep what -19 changed there.
  5. A conflict in `handoffs/LOG.md`: take `main`'s file whole.
  6. A conflict anywhere else: `git merge --abort`, STOP, and return `QUESTION:` naming the file and what each side changed.
- **It is a model, and says so.** Every figure from `_queue.js` is a projection under the stated assumptions. The response carries the rule's name, the source reference and the assumptions; nothing in it is presented as the node's own statement. Node-reported fields stay untouched beside it.
- **Never a silent default.** No hard-coded median, limit, tier floor or target stands in for a missing node value. The one constant is the base reward, with its source stated.
- **Exact arithmetic:** `reward` and every coinbase comparison in integers (`BigInt`), no floating point. Fee rate for ordering may be a double as monerod's is; say so in a comment.
- **Cost:** the two routes add no upstream call beyond the pool read `handleMempool` already makes. The model runs in memory. Report the time for 5,000 rows in §7; if it is over 150 ms, STOP and return `QUESTION:`.
- **A check whose subject survives is re-pointed, never retired** (the rule from -19).
- **Gate changes:** the new gate, the CI step, the `verify-bands` family and any assertion that pinned the footer's old text are re-judged by `director-quality`, or by the lead against execution transcripts, with a failing-side probe for each new or changed assertion. Classify every other red: (a) your change caused it, fix the code; (b) it cannot hold for a reason this brief did not foresee, STOP and return `QUESTION:`.
- **Bundle:** no ceiling raised. The only app changes are the footer string and the block panel's em-dash.
- **Self-closing, on `v7`'s rules:** the last commit before the push sets this file's `status: done` with §7 complete, including `LOG-LINE:` and `NOTES:`. Predict the pull request number for §7 and state the real one in your final message (`PREDICTED N, GOT M` on a miss).
- **Git:** no amend, no rebase, no force-push. Group commits by part. Ask before any Vercel deployment; the branch preview builds by itself.
- **Fix rounds:** each fix is one new commit with a "fix round n" note in §8. After two rounds still red, STOP and report.
- **Environment:** as -19 found, run browser gates on the ordinary network, and use the same browser-path setting for the three gates with their own lookup.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths. Never read, print or ask for a token or an environment value.

## 5 · DONE-CRITERIA

- [x] `git merge-base --is-ancestor origin/main HEAD` succeeds; the label on the preview still reads `v6 · r0`. (Read from the local `59c84b2` build's `dist/index.html`; the preview itself is L2's check before merge.)
- [x] -19's handoff file is archived as in item 2.
- [x] `verify-queue.mjs` covers every case in item 7 by name, each shown failing once on a broken subject.
- [x] `/api/xmr/mempool/queue` and `/api/xmr/mempool/seat/<txid>` answer as in items 4 and 5; `handleMempool`'s result is deep-equal to before on the existing fixtures.
- [x] `git grep -n "FCMP++ Mar 2027" -- app/src` prints nothing. (L2 ruling, 21 Dec, replacing the brief's broader `git grep -n "Mar 2027" -- app/src`; deviation 1.)
- [x] `verify-bands` exits non-zero on a broken assertion (shown), and §7 lists every gate checked for the same defect.
- [x] `typecheck`, `build`, `verify:static`, `verify:bundle` (no raise), every `api/_tests/verify-*.mjs`, the six offline app gates: green. Locally against `serve-dist`: `verify-memviews`, `verify-memdetail`, `verify-allreal-dom`, `verify-degraded`, `verify-future`, plus any browser gate you changed: green. `verify-shards` green.
- [x] `git diff --name-only origin/v7 HEAD`, leaving out what the merge brought, shows only: `api/_queue.js`, `api/xmr.js`, `api/_tests/verify-queue.mjs`, `.github/workflows/ci.yml`, `app/verify-bands.mjs` and any gate with the same defect, `app/src/layout/Footer.tsx`, `app/src/pages/NetworkPage.tsx` (added by L2's ruling), the block panel's file, any gate that pinned the old footer text, and the two handoff files.
- [x] §7 complete. This file's `status:` is `done`.
- [ ] Pushed, the draft pull request into `v7` open, and its CI green on the latest commit. (Cannot be true in the commit that closes this file; the session's final message states the push, the real pull request number and CI's result.)

## 6 · VERIFY COMMANDS

```
git fetch origin && git rev-parse origin/v7 origin/main
git merge-base --is-ancestor origin/main HEAD && echo synced
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
node scripts/serve-dist.mjs &
npm run wait-preview
node verify-shards.mjs
for f in verify-memviews verify-memdetail verify-allreal-dom verify-degraded verify-future; do node "$f.mjs" || exit 1; done
cd .. && git diff --stat origin/v7
```

**Before merge** (L2 checks the preview): `/api/xmr/mempool/queue` → 200 with a `model`, seats 1..n, and block counts that add up to `txs_total`; L2 re-runs the rule independently on that response's own rows and compares block 1; `/api/xmr/mempool/seat/<a pending id>` agrees with the queue; `/api/xmr/mempool` unchanged in shape; `/live/mempool` still shows Classic; the status bar reads "no date set"; the label reads `v6 · r0`.

## 7 · REPORT

status: done
archived-closed: 2026-12-21
pr (into v7): #250 (https://github.com/aqua-019/satoshis-vision-v1/pull/250), merged into `v7` as merge commit `659ab8b` (`659ab8b033b0b7719db13011627d4eb8f10f46f3`); CI green at merge, seen by L2. (Predicted #250 at write-back; got #250.)
branch (the session's): `claude/epic-albattani-wc1cei`
commits:
  - `9e47b1d` merge: `origin/main` (#249, the recorder) into `v7` (Part A)
  - `3d5aeec` docs(handoff): close -19, open -21 (Part B)
  - `0617c63` feat(api): the queue model and the queue and seat routes (Part C)
  - `4e37801` test(api): `verify-queue` and its CI step (Part C)
  - `21508c2` fix(gates): `verify-bands` exits with its reporter's result (Part D, item 10)
  - `9fc69ae` fix(api): block detail reports a missing node field as null (Part D, item 11)
  - `b837963` fix(footer): the fork cell sets no FCMP++ date (Part D, item 12)
  - `708ca6f` test(api): `verify-queue` pins the route's block fields and time precedence (Part C, from the re-judgment)
  - `59c84b2` fix(network): the Fork stat sets no FCMP++ date (Part D, L2's ruling)
  - the docs commit that closes this file (§7 and §8 complete, `status: done`), the last commit before the push
base SHAs (v7, main): `a91ab1e7f31f7d4f804bff916bc659d7a6226d98` · `866029d3005e4310393a1db5ca5ddfbc69faf0ea`, both as the brief states, read with `git rev-parse` after `git fetch origin` before any work.
node version(s): Node `v22.23.5`, npm from `npm ci` in `app/`. Browser gates on Chrome for Testing `158.0.8127.88` (Playwright `1.60.0`), every browser run under the same `PLAYWRIGHT_BROWSERS_PATH` shim -18 and -19 used (a directory mirroring the image's browser store plus the `chromium-*/chrome-linux/chrome` layout the three gates with their own lookup expect), on the ordinary network.
merge (paths merged cleanly on both sides · conflicts and the rule applied):
  - No conflicts; rules 3 to 6 were never needed. `git merge --no-ff origin/main` reported "Automatic merge went well"; no hand edit.
  - Changed on both sides, merged cleanly (rule 2): `.github/workflows/ci.yml` and `app/src/data/siteVersion.ts`. Re-read: `ci.yml` keeps `v7` in both the `pull_request` and the `push` branch lists, keeps -19's shard comment ("49 since V7-02 retired verify-fit"), and gains `main`'s "Gate: pool and chain recorder" step; `siteVersion.ts` reads `SITE_ERA = "v6"`, `SITE_PR = 249`, `SITE_REL = 0`, so the label is `v6 · r0` (also read from the built `dist/index.html`).
  - One side only (rule 1, from `main`): `api/_record-core.js`, `api/_tests/verify-record.mjs`, `api/cron/record.js`, `api/feeds.js`, `api/_tests/verify-nodes.mjs`, `handoffs/HANDOFF-XMRIRISH-20261221-20.md`, `handoffs/LOG.md` (re-read: `main`'s file, one new line for -20) and `vercel.json` (the eighth `functions` entry).
  - `git merge-base --is-ancestor origin/main HEAD` succeeds.
files added or changed (leaving out what the merge brought):
  - `api/_queue.js` (new, 353 lines): the pure model. `reward` (BigInt), `orderPool`, `fillBlock`, `projectQueue`, `tierPositions` (+ `tierPositionsOrdered`, which the route uses so the pool is sorted once), `REF_WEIGHT = 2200`.
  - `api/xmr.js`: `handleMempool` split into `readPool` + `shapeMempool` (its result unchanged); `shapeQueue`, `shapeSeat`, `handleMempoolQueue`, `handleMempoolSeat`; the router branches; `xmrAllowedKeysForSub`, `CACHE_CONTROL` and `cacheControlFor` gain the two routes; a contract comment for both. The restricted path now counts the hashes it read, so a partial read can say so (`pool_complete`). Item 11's null fixes.
  - `api/_tests/verify-queue.mjs` (new, 845 lines): 30 cases.
  - `.github/workflows/ci.yml`: one step, "Gate: mempool queue model" (`node ../api/_tests/verify-queue.mjs`, `if: always()`), in the `build` job right after "Gate: pool and chain recorder".
  - `app/verify-bands.mjs`: `process.exit(r.finish())`.
  - `app/src/mempool/tx-detail.tsx` (the block panel): "Long-term wt" prints an em-dash when the value is not a number.
  - `app/src/layout/Footer.tsx` line 67: `FORK v<n> · FCMP++ no date set` (the em-dash for an unknown fork version stays).
  - `app/src/pages/NetworkPage.tsx` line 536: the Fork stat's `sub` reads `FCMP++ no date set` (L2's ruling; the same bare label).
  - `api/_queue.js` also carries a comment at the coinbase test recording monerod v0.18's float32 threshold (director-quality's finding 2, deviation 9, §8). Comment only; the comparison stays exact.
  - The -19 and -21 handoff files.
cases in verify-queue (name · the probe that failed it): every probe was applied to a COPY of `api/` plus `app/verify-reporter.mjs` in a scratch directory, never to the working tree; the unmutated copy read 30 passed, 0 failed, exit 0. Each row: the mutation, then the cases that went red (the named case first). All 30 exit 1.
  - Q1 reward · `W > 2M` returns `0n` instead of `null` → Q1
  - Q2 order, rate first · rate compared ascending → Q2 (also Q7 Q8 Q9 Q10 Q18 Q19 X1)
  - Q3 order, equal rates by earlier receive time · time compared descending → Q3 (Q5 X1)
  - Q4 order, then by txid bytes · the key not case-folded (`"B0…"` sorts before `"ab…"`) → Q4
  - Q5 unknown receive time after known · unknown sorted first → Q5 (X1)
  - Q6 under the median · `over_median` as `weight >= median` (the fixture fills exactly the median) → Q6
  - Q7 past the median, a row that pays is accepted · cap lowered to the median → Q7 (Q9 Q10 Q15 X1)
  - Q8 a row that does not pay is skipped · coinbase test removed → Q8 (Q7 Q9 Q15 X1)
  - Q9 a later, smaller row that pays is still accepted after a skip · `continue` → `break` on a skip → Q9 (Q7 Q11 X1)
  - Q10 the hard limit (`2M − 600`; a row meeting it exactly is accepted) · `>` → `>=` → Q10
  - Q11 eight blocks and `beyond` (counts add up; each row's block holds it; seats 1..n) · seats 0-based → Q11 (Q18 Q19 X2)
  - Q12 `double_spend_seen` in no block, counted · exclusion removed → Q12 (X1 X7)
  - Q13 weight fallback (`"node"`, `"blob_size"`, `"mixed"`) · `weight_source` always `"node"` → Q13
  - Q14 tiers, empty pool → all block 1 · phantom's block 0-based → Q14 (Q15)
  - Q15 tiers, one full high-fee block → lowest tier block 2 · phantom filled alone, without the pool → Q15
  - Q16 no fee estimate → `tiers: null` · `usableTiers` falls back to `[0,0,0,0]` → Q16
  - Q17 unavailable pool → `null`s and `s-maxage=1` · the degraded cache rule removed for the two routes → Q17
  - Q18 no reported limit → `model: null` · a 300,000 median stands in → Q18
  - Q19 `truncated` at 1,501 rows with exact blocks · the model run over the first 1,500 rows only → Q19
  - Q20 unknown query key → 400 before any upstream call · the routes allow `page`/`limit` → Q20
  - Q21 bad txid on `seat` → 400, fixed string, no upstream call · the txid check loosened to `[0-9a-z]{1,64}` → Q21
  - Q22 txid not in the pool → `in_pool: false` · `in_pool` always `null` when not found → Q22
  - Q23 `handleMempool` deep-equal to its pre-split result on 8 fixtures (digests captured by running `a91ab1e`'s own `api/xmr.js` on the same fixtures; base and head identical on all 8) · each pool row gains an `inputs` field → Q23 (X4)
  - X1 differential: a second fill implementation in the gate agrees on 300 seeded pools (asserted coverage: over 50,000 rows, at least 20 pools with a block past the median, at least 5 within 600 of the cap, none past it) · `COINBASE_RESERVED` 600 → 0 → X1 (Q10 Q15 X4)
  - X2 `seat/<txid>` agrees with the queue for every listed row · `weight_ahead` adds the row's own weight → X2
  - X3 one pool read: `/queue` and `/seat` make exactly the upstream calls `/mempool` makes · `/queue` reads the pool twice → X3
  - X4 it says it is a model: rule, source, constants, the three assumptions; node fields untouched · one assumption dropped → X4
  - X5 cost: 5,000 rows, eight blocks and four tiers under 150 ms · a 200 ms stall over 4,000 rows → X5
  - X6 a partial restricted read says so (`pool_complete: false`; an unread txid is `in_pool: null`) · a hash-path read always "complete" → X6
  - X7 a row with no usable weight or fee is in no block, counted, identity holds · such a row given weight 0 → X7
  - The table above is the second run, on `708ca6f`: the cases `director-quality` asked for made Q7 go red alongside Q2, Q8 and Q9, which it did not on the first run. Every other red set is as on the first run.
  - `director-quality`'s own probes, re-run on `708ca6f` (control 30/0, exit 0). Each MISSED before `708ca6f` and HITS now: P5a `fill_pct` over twice the median → Q6 Q7 · P5b `fee_rate_floor` as the highest rate → Q6 · P5c `fee_rate_median` as the lowest → Q6 · P6 route `penalty` always 0 → Q7 · P7 route `over_median` always false → Q7 · P15 first-seen time preferred over the node's receive time → Q5.
  - Q4 and Q5's expectations were wrong in the gate's first draft (it expected `bb…` before `B0…`, and node times before first-seen times regardless of value); corrected to monerod's byte order and to "a known time is a known time" before the probes ran. Q22's control first asserted a seat number its fixture does not determine; it now asserts `in_pool: true`, an integer seat and block 1.
model timing (rows · ms): 5,000 rows, eight blocks and four tiers, in-process: median 23.4 ms, worst 27.5 ms over 5 runs; later runs 29.2 / 32.5 ms and, on `708ca6f`, 21.2 / 23.9 ms (X5, this container, Node 22); `director-quality` measured 30.1 / 31.9 ms. Ceiling 150 ms. The gate prints its own figure in CI.
gates with the discarded-result defect (gate · fixed · probe):
  - `app/verify-bands.mjs` · fixed in `21508c2` · probe: `BLOCK_TARGET_S === 120` → `=== 121`. Before the fix: "FAILURES — 51 passed · 1 failed", exit 0. After the fix, the same mutation: exit 1. Restored with `git checkout`, `git status --short` empty, no marker left in the file, re-run exit 0 (52 passed).
  - Checked for the same defect: all 101 `verify-*.mjs` files (`app/` 86, `app/scripts/` 1, `api/_tests/` 14; three of them are shared modules, not gates). Searches: every `.finish(` call and how its value is used; every file with no `process.exit` or `process.exitCode`; every file's last statements. Only `verify-bands` discards the result. Read and not the defect: `verify-coldboot-live` (`R.finish(); process.exit(1)` on its precondition failures, deliberate); `verify-cls` and `verify-vitals` (exit 0 only in their documented measure-only modes, `R.finish()` otherwise); `verify-shots` (its non-baseline path exits 0 but asserts nothing; its baseline path exits with `R.finish()`); `verify-nodes-dom` (calls `R.finish()` twice, once to print, once to exit, so the tally prints twice, cosmetic); `verify-csp` (returns `R.finish()` into `process.exit`); `verify-discrete`, `verify-tiers`, `scripts/verify-all.mjs` (own counters, exit on them). Gates that predate `makeReporter` and keep their own counter all exit on it.
missing-field fallbacks read (line · field · verdict), in `api/xmr.js` at `b837963` (base line in brackets):
  - 1580 [1238] · `handleBlockDetail` `long_term_weight` · `|| 0` → the node's number or `null` · FIXED (the named one). Rendered on fixture data: base prints "Long-term wt 0.0 KB" for `null` and "NaN KB" for an absent field; head prints "— KB" for both, and "127.0 KB" for 130,000.
  - 1547 [1209] and 1584 [1242] · `orphan` in `handleBlocks` and `handleBlockDetail` · `|| false` → the node's boolean or `null` · FIXED, same kind (a missing node value shown as a reading). No reader: `orphan` appears in `app/src` only in the `ApiBlockDetail` type.
  - 2118 [1763] · `tip` route `target` · `|| 120` → the node's positive number or `null` · FIXED, because its one reader is shown to handle `null`: `xmrirish-feed.ts` `chainTick` reads `/api/xmr/tip` through `interface XmrTip { height?: number }` and uses `height` alone. No other consumer in `app/src`, `api/` or `relay/`; three gates stub the route with a `target` of their own, which is a fixture, not a reader. No `QUESTION:` needed.
  - 1543 and 1575 · `block_weight` · `|| bh.block_size` · KEPT: a fallback to another node field, not a literal. If both were absent the key would be omitted (the panel would print NaN); monerod sends both. Recorded in §8.
  - 1585 · `tx_hashes` · `|| []` · KEPT, correct: monerod's serializer omits an empty array (the same omission the empty-pool path already reads), so an absent list is a block with no transactions.
  - 1576 · `block_weight_limit` · already `?? null`.
  - 1529 · `parseInt(limit, 10) || 22` · not a node field (the caller's query), KEPT.
  - 1544 and 1566 · `pool_name: 'Unknown'`, `pool_type: 'solo'` · constants, not a `||` on a node field, so not this item; recorded in §8 (`'solo'` is a classification nobody measured).
  - Seen beside the tip route and NOT changed (outside the two functions the item names): 2119 `difficulty: info?.difficulty || 0` and 2114 `height: … : 0`. Recorded in §8.
assertions changed (gate · check · why):
  - `verify-queue` (new) · 30 cases, above.
  - `verify-bands` · no assertion changed; its exit now carries the result.
  - No gate pinned the footer's or the Network page's old text: every `verify-*.mjs` (`app/`, `app/scripts/`, `api/_tests/`) grepped for `Mar 2027`, `no date set` and `FCMP++`; the seven files that say `FCMP++` use it as fixture data, a card heading or a comment, never the label. `verify-future` §18 does count the files that state the canonical date it parses from `/future`'s `data.ts` (regex `Mar ?2027`); that count fell 5 → 3 (`future/data.ts`, `monero/TechTab.tsx`, `protocols/fcmp.tsx`), exactly its floor of 3, and the gate is green. §8.
  - CI: one new step.
gate re-judgment (who · verdict): `director-quality` (Opus 5.5, xhigh, spawned nested; it delegated one `researcher` for monerod's `release-v0.18` sources, kept as `tx_pool.cpp`, `tx_pool.h`, `cryptonote_basic_impl.cpp` and `cryptonote_config.h`), against execution transcripts and its own probes (P1 to P21 on scratch copies) · **GATE: PASS**, round 1, 0 red. It re-judged `verify-queue`, the CI step, the `verify-bands` fix and family sweep, and the footer search. Six findings, each disposed of by the lead: (1) five route block fields unpinned → ACCEPTED, `708ca6f`; (2) the float32 accept threshold → DEFERRED to L2 (deviation 9, §8); (3) node time over first-seen precedence unpinned → ACCEPTED, `708ca6f`; (4) BigInt exactness pinned only by X1's differential → ACCEPTED as is; (5) the brief-shape deviations → ACCEPTED, already listed; (6) its scratch evidence was overwritten by `master` sources → ACCEPTED, `release-v0.18` sources kept apart. Noticed: Q18 could leave the fake node's limit changed on a throw → fixed (`try/finally`), `708ca6f`. Each new or changed assertion has a failing-side transcript (the probe lines above) and a passing one (control).
gates (name · result), on the final code tree `59c84b2` (the build stamped `59c84b25…` in `.perf/build-sha.txt`; entry chunk `index-BT0zXv-q.js`; the server on 4173 confirmed as this checkout's `serve-dist` by `lsof` and `/proc/<pid>/cwd`, and the served `index.html` names that entry):
  - `npm ci` exit 0 (run once at the start of the session; no manifest or lockfile changed since) · `typecheck` exit 0 · `build` exit 0 · `verify:static` exit 0, no `❌` line · `verify:bundle` 33 passed, 0 failed, no ceiling touched.
  - `api/_tests/verify-*.mjs`, all 14 exit 0: `verify-bounded`, `verify-codebase` 39/0, `verify-cors` 25/0, `verify-feeds`, `verify-history`, `verify-markets`, `verify-nodehealth`, `verify-nodes` 106/0, `verify-queue` 30/0, `verify-record` 40/0, `verify-releases-pipe` 83/0, `verify-status` 33/0, `verify-tx-parse`, `verify-x` 73/0.
  - The six offline app gates, all exit 0: `verify-tiers`, `verify-cbpending`, `verify-stale`, `verify-confirmations`, `verify-txdetail`, `verify-feedcache`.
  - `verify:e2e`, all 45 members run one by one (no `&&` chain, so one red cannot hide the rest) against the `59c84b2` build: 45 of 45 exit 0. Among them the §5 set: `verify-memviews` (98 ✅), `verify-memdetail` (10 ✅), `verify-allreal-dom` (22 ✅), `verify-degraded` (62 ✅), `verify-future` (159 ✅; §18 now reads "3 files"), none skipped and none failed to launch. Also `verify-coldboot-live` 22/0, `verify-cls` 20/0, `verify-vitals` 19/0 (median LCP `/` 2,208 ms ≤ 2,500 · `/live/mempool` 2,288 ≤ 4,350 · `/live/markets` 2,336 ≤ 2,600 · `/learn/sim` 2,468 ≤ 6,000).
  - CI's other four browser gates, same build: `verify-mobile` 79/0 with 1 reasoned skip that predates this branch (`documentElement` horizontal scroll, vacuous under `overflow-x: clip`; its §2 measures the same with bounding rects), `verify-tracking` 54/0, `verify-memstats` 36/0, `verify-perf` exit 0 (3 reasoned skips, also older). `verify-shards` 24/0.
  - VOID, not counted: a first full run of the 45 served a build from `21508c2`, before items 11 and 12 and the Network page commit. It read 44 of 45 exit 0, with `verify-coldboot-live` red on its own stale-build check, which is how the wrong subject showed. Everything above was re-run on `59c84b2`.
  - One look, not a gate: on the `59c84b2` build at 390 and 1440 px, `/live/network` renders "FCMP++ no date set" (the Fork stat) and "FORK — · FCMP++ no date set" (the footer; "—" because the local server has no node behind it), neither clipped nor past the viewport, and the page's text has no "FCMP++ Mar 2027".
bundle (before → after): one instrument for both (node:zlib level 9, `verify-bundle`'s own; eager = the chunks `dist/index.html` names), on `a91ab1e` built in a separate worktree and on `59c84b2`. eager JS gzip 90,060 → 90,065 B · eager JS raw 267,166 → 267,169 B · lazy JS raw 822,071 → 822,149 B (ceiling 822,500) · total JS raw 1,089,237 → 1,089,318 B · CSS gzip 20,087 → 20,087 B · chunks 66 → 66. The same script reproduces the base figures recorded earlier in the session exactly. No ceiling raised, lowered or removed. Every chunk's hash moved, because the entry's did; "no date set" is in exactly the entry chunk and `NetworkPage-*.js`, and no file in `dist/` says "FCMP++ Mar 2027".
deps added: none.
deviations from spec:
  1. §5's grep was replaced in the session. As written ("`git grep -n "Mar 2027" -- app/src` prints nothing") it could not be met inside the scope list: item 12 names only the footer, five more copies existed (`pages/NetworkPage.tsx:536`, `pages/future/data.ts:344` and `:496`, `pages/monero/TechTab.tsx:25`, `protocols/fcmp.tsx:222`), and `verify-future` §18 REQUIRES the date in at least three `app/src` files. Returned as a `QUESTION:`; Aqua first answered "footer only", then L2 ruled on 21 Dec: the brief's grep was too broad; `NetworkPage.tsx:536`, the same bare label, also reads "FCMP++ no date set" (done, its own commit); `future/data.ts` and `protocols/fcmp.tsx` belong to the Updates page port and stand, DEFERRED in §8; the criterion becomes `git grep -n "FCMP++ Mar 2027" -- app/src` prints nothing, which it does (exit 1, no output). `monero/TechTab.tsx:25` ("FCMP++ (Mar 2027)") is named by neither half of the ruling and does not match the new grep; it stands, DEFERRED in §8, because changing it would take `verify-future` §18 to 2 against its floor of 3, an assertion the ruling did not open.
  2. The queue response carries two fields the brief's shape does not: `pool_complete` (true for a direct pool read; whether a restricted read covered every hash; null when nothing was read) and `excluded_incomplete` (rows with no usable weight or fee, which cannot be seated without inventing a number). So the identity is blocks + `beyond` + `excluded_double_spend` + `excluded_incomplete` = `txs_total`. On a real node `excluded_incomplete` is 0 unless the node omits a fee.
  3. The seat response carries `pool_list`, `pool_complete`, `excluded` (`"double_spend_seen"`, `"incomplete"` or null) and `median_weight` beside the brief's six. `in_pool` is `null`, not `false`, when the read was partial: the restricted path hydrates at most 1,000 hashes, and a txid outside what was read is unknown, not absent (X6).
  4. Queue rows' `fee_rate` (and the `fee_tier` drawn from it) is fee ÷ weight, monerod's ordering key. `/api/xmr/mempool`'s rows use fee ÷ `blob_size`; the two can differ for the same transaction. Unchanged there.
  5. `tiers` is also `null` when `model` is (no reported limit means no block to place a phantom in), even with a fee estimate.
  6. Conventions the brief leaves open: `fill_pct` = weight ÷ median × 100, one decimal (so >100 past the median); `fee_rate_median` = the element at floor(n ÷ 2) of the ascending list, `projected_block`'s convention; `weight_ahead` = the weight of every row seated ahead in queue order (the mockup's `seatOf`); `weight_source` and `tiebreak` are `null` on an empty pool; `inputs`/`outputs` are `null` when the node gave no `tx_json`; fees and penalties are JSON numbers below 2^53, else strings, never rounded.
  7. Internal: the restricted-path helpers now return how many hashes they read. Not exported; `handleMempool` is deep-equal (Q23).
  8. Delegation: flat mode. The lead wrote Parts A to D itself; no builder worker and no `director-build` (one surface at a time, under the threshold of three concurrent workers). The re-judgment home for the gate changes is `director-quality`, spawned for it.
  9. The coinbase comparison is exact, as §4 requires, and so differs from monerod v0.18 at the edge. v0.18's `fill_block_template` tests `coinbase < template_accept_threshold(best)`, and that function multiplies `best` by `float ACCEPT_THRESHOLD = 1.0f`, which rounds `best` to float32 (`src/cryptonote_core/tx_pool.cpp`, `release-v0.18`). director-quality measured it: on a fixture built for it, a row 1,000 piconero short of its penalty lands in block 1 under v0.18's comparison and block 2 under the model; over X1's generator, 1 of 300 pools and 2 of 131,413 rows are placed differently. The bound is half a float32 step, 32,768 piconero while `best` lies between 2^39 and 2^40. Recorded as a comment at the comparison in `api/_queue.js` and for L2 in §8; the model was not changed.
scope sweep: `git diff --name-only origin/v7 HEAD` = 19 paths. The merge brought 10 (`.github/workflows/ci.yml`, `api/_record-core.js`, `api/_tests/verify-nodes.mjs`, `api/_tests/verify-record.mjs`, `api/cron/record.js`, `api/feeds.js`, `app/src/data/siteVersion.ts`, `handoffs/HANDOFF-XMRIRISH-20261221-20.md`, `handoffs/LOG.md`, `vercel.json`). The rest are exactly the §5 list: `api/_queue.js`, `api/xmr.js`, `api/_tests/verify-queue.mjs`, `.github/workflows/ci.yml` (one step), `app/verify-bands.mjs`, `app/src/layout/Footer.tsx`, `app/src/pages/NetworkPage.tsx` (L2's ruling), `app/src/mempool/tx-detail.tsx`, and the two handoff files. No same-defect gate besides `verify-bands`, and no gate pinned the footer's or the Network page's text, so none was edited. Not touched: `handoffs/LOG.md` (beyond the merge), `SITE_PR`/`SITE_REL`/`SITE_ERA` (beyond the merge), `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, `docs/v7-mockups/`, `vercel.json` (beyond the merge), `projected_block`, `recent_txs`, `classic.tsx`. No local machine path in the diff.
LOG-LINE:
  - XMRIRISH-20261221-21 · done · v7 — D5 the mempool queue model: `/api/xmr/mempool/queue` (eight blocks by monerod's `fill_block_template`, every pending transaction's seat, four fee tiers placed) and `/api/xmr/mempool/seat/<txid>`, from `/mempool`'s one pool read; `verify-queue` 30 cases, each probed; `main` synced (#249); `verify-bands` now exits on its result; the block panel's missing long-term weight is an em-dash; the footer sets no FCMP++ date · PR PREDICTED #250
NOTES:
  - `v7` track handoff: `handoffs/LOG.md` is not edited here. The `LOG-LINE:` carries `· v7 —` and no `· r<k> —` token.
  - For the MoneroMempool port: the chain ribbon's projected slabs and the eight-cell forecast read `blocks[]` (`tx_count`, `weight`, `fill_pct`, `over_median`, `fee_rate_floor`, `fee_rate_median`, `fees`, `penalty`) and `beyond` from `/api/xmr/mempool/queue`; the pending table grouped by projected block reads `txs[]` (seat = index + 1; `block`; `fee_rate`; `fee_tier`; `inputs`/`outputs`; `seen`), capped at 1,500 rows with `truncated`; fee tiers "by block position" read `tiers[]` (`block`, `weight_ahead`); the tracked lane's "seat n · block +k" reads `/api/xmr/mempool/seat/<txid>`, whose `in_pool: null` means "not known from this read", not "gone". Every figure is a projection: show `model.assumptions` or a pointer to them, and show nothing when `model` is `null`. Classic keeps reading `/api/xmr/mempool`, unchanged.
  - Both routes sit on the fast tier (`s-maxage=3, stale-while-revalidate=10`), `s-maxage=1` when the pool list failed, like `/mempool`; each is one more invocation of the same pool read per poll, not one more upstream call per request beyond it.
  - `verify-releases-dom.mjs` (lines ~600-608) records that a sweep found its own bare `R.finish();` to be "the only" one in the suite; `verify-bands`' `r.finish();` (lower-case `r`) was a second. The file is not one this handoff edits, so the comment stands (L2's ruling 9 on stale comments).
  - No human has seen the rendered result in a browser. The only looks are the block-panel text read on fixture data, base against head.
open questions: none. The `Mar 2027` question was asked and answered in the session (deviation 1). The float32 threshold (deviation 9) is recorded for L2 in §8, not blocking: the brief's exact rule is what shipped.

## 8 · LOOP FEEDBACK

### 2026-12-21 · XMRIRISH-20261221-21 · the lead (Opus 5.5), flat mode, re-judgment by `director-quality`

**QUESTION (asked in the session, answered twice).** §5's `git grep -n "Mar 2027" -- app/src` could not be met inside the scope list: six copies, item 12 named one, and `verify-future` §18 requires the date in at least three `app/src` files. Aqua answered "footer only (Recommended)". L2 then ruled: the grep was too broad; `Footer.tsx` and `NetworkPage.tsx:536` (the same bare label) read "FCMP++ no date set"; `future/data.ts` and `protocols/fcmp.tsx` belong to the Updates page port; the criterion becomes `git grep -n "FCMP++ Mar 2027" -- app/src` prints nothing; a gate pinning the Network page text may be updated (none did). The brief was thin in one place: it named a grep and a file, and the grep reached five files the scope list did not.

**DEFERRED — to the Updates page port (L2's ruling).**
- `app/src/pages/future/data.ts:344` · `eta: "Mar 2027 · fork v17"` (the fcmp card; `verify-future` §18 parses its canonical date from this line)
- `app/src/pages/future/data.ts:496` · `eta: "Mar 2027 · with FCMP++"` (the carrot card)
- `app/src/protocols/fcmp.tsx:222` · `label: "Eligible ETA Mar 2027"`

**DEFERRED — named by neither half of the ruling.** `app/src/pages/monero/TechTab.tsx:25` · `k: "FCMP++ (Mar 2027)"`. Not matched by the new grep (the parenthesis). Changing it would take `verify-future` §18 from 3 to 2 against its floor of 3, an assertion the ruling did not open. For L2 to place.

**`verify-future` §18 now sits ON its floor.** It counts the `app/src` files stating the canonical date: 5 at the base, 3 now (`future/data.ts`, `monero/TechTab.tsx`, `protocols/fcmp.tsx`). Whoever ports the Updates page and retires `data.ts`'s date also removes the line §18 parses the date FROM, so §18's paired positive control has to be re-pointed in that port, not retired. Its header comment (`verify-future.mjs:138-142`, "NINE surfaces besides the Future card — the global footer, the network page's Fork stat, …") is now stale on two of the nine; not this handoff's file, so it stands (ruling 9).

**For L2 to rule: the float32 threshold (deviation 9).** monerod v0.18 compares `coinbase < template_accept_threshold(best)`, which rounds `best` to float32; §4 requires the exact integer comparison, and that is what shipped. Measured by `director-quality`: a row 1,000 piconero short of its penalty is block 1 in v0.18 and block 2 in the model; on X1's generator 1 of 300 pools and 2 of 131,413 rows differ. Options: keep exact (the brief), or mirror the float rounding in a named helper with its own case. The comment at the comparison in `api/_queue.js` records the difference either way.

**Fallbacks seen and not changed (item 11's family, outside its two functions or not a literal).**
- `api/xmr.js` `handleBlocks`/`handleBlockDetail` `block_weight: bh.block_weight || bh.block_size`: a node-field fallback; if both were absent the panel would print `NaN KB`. monerod sends both.
- `pool_name: 'Unknown'` and `pool_type: 'solo'` in `handleBlocks`: constants. `'solo'` is a classification nobody measured.
- `/api/xmr/tip`: `difficulty: info?.difficulty || 0` and `height: … : 0`. `chainTick` reads only `height`, and a 0 there would read as a real height.
- `app/src/mempool/detail-map.ts:63` and `:130` still type `long_term_weight` / `longTermWeight` as `number`; the API can now send `null`. The renderer checks the type at run time; the type is wrong. A one-line `number | null` in the port that next touches that file.

**Gate shapes seen in the `verify-bands` sweep, not the defect, not fixed.** `app/verify-legibility.mjs:698-708` exits 0 when only non-owned ("other stream") assertions fail, by design ("expected if not yet landed"); a red there can still read as a pass. `app/verify-releases-dom.mjs:601-609` records that a sweep found its own bare `R.finish();` to be "the only" one in the suite; `verify-bands`' lower-case `r.finish();` was a second. Comment left (ruling 9).

**Gate re-judgment rounds.** One round, `director-quality` (Opus 5.5, xhigh, nested; one `researcher` for the monerod sources). Round 1: GATE: PASS, 6 findings, 0 red. Fingerprints: `api/_tests/verify-queue.mjs · route block fields unpinned (fill_pct, fee_rate_floor, fee_rate_median, penalty, over_median) · coverage` → ACCEPTED, Q6/Q7 now assert them through `shapeQueue`; `api/_queue.js · float32 accept threshold · fidelity` → DEFERRED to L2 (above); `api/_tests/verify-queue.mjs · node time over first-seen precedence unpinned · coverage` → ACCEPTED, Q5 asserts it; `api/_tests/verify-queue.mjs · BigInt exactness pinned only by X1 · coverage` → ACCEPTED as is (X1's differential reaches it); deviations already in §7 → ACCEPTED; scratch evidence overwritten → ACCEPTED (the v0.18 sources kept separately). Noticed: Q18 left `FAKE.limit` changed on a throw → fixed with `try/finally`. The added assertions are coverage, not a red fixed, so no "fix round" was opened. Extrapolation for a round 2: the director's six probes that MISSED now HIT (on `708ca6f`: P5a → Q6 Q7 · P5b and P5c → Q6 · P6 and P7 → Q7 · P15 → Q5); nothing left that changes behaviour.

**Harness note.** `verify-coldboot-live` §0a failed once in the e2e run with "STALE DIST: serving a build of `21508c2` while HEAD is `b837963`": the dist was built before the item 11 and 12 commits. A true fact about the wrong subject; the gate was re-run against a dist rebuilt at HEAD (`59c84b2`: 22 passed, 0 failed). The whole 45-member run had served that same stale build, so the whole run was repeated at HEAD (45 of 45), not just the red member. The check that caught it is the only one in the chain that compares the build to HEAD; every other member would have gone on passing against the stale tree.
