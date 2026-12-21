---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-21
branch: claude/epic-albattani-wc1cei
target: v7
status: in_progress
archived: false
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

- [ ] `git merge-base --is-ancestor origin/main HEAD` succeeds; the label on the preview still reads `v6 · r0`.
- [ ] -19's handoff file is archived as in item 2.
- [ ] `verify-queue.mjs` covers every case in item 7 by name, each shown failing once on a broken subject.
- [ ] `/api/xmr/mempool/queue` and `/api/xmr/mempool/seat/<txid>` answer as in items 4 and 5; `handleMempool`'s result is deep-equal to before on the existing fixtures.
- [ ] `git grep -n "Mar 2027" -- app/src` prints nothing.
- [ ] `verify-bands` exits non-zero on a broken assertion (shown), and §7 lists every gate checked for the same defect.
- [ ] `typecheck`, `build`, `verify:static`, `verify:bundle` (no raise), every `api/_tests/verify-*.mjs`, the six offline app gates: green. Locally against `serve-dist`: `verify-memviews`, `verify-memdetail`, `verify-allreal-dom`, `verify-degraded`, `verify-future`, plus any browser gate you changed: green. `verify-shards` green.
- [ ] `git diff --name-only origin/v7 HEAD`, leaving out what the merge brought, shows only: `api/_queue.js`, `api/xmr.js`, `api/_tests/verify-queue.mjs`, `.github/workflows/ci.yml`, `app/verify-bands.mjs` and any gate with the same defect, `app/src/layout/Footer.tsx`, the block panel's file, any gate that pinned the old footer text, and the two handoff files.
- [ ] §7 complete. This file's `status:` is `done`.
- [ ] Pushed, the draft pull request into `v7` open, and its CI green on the latest commit.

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

status:
archived-closed:
pr (into v7):
branch (the session's):
commits:
base SHAs (v7, main):
node version(s):
merge (paths merged cleanly on both sides · conflicts and the rule applied):
files added or changed:
cases in verify-queue (name · the probe that failed it):
model timing (rows · ms):
gates with the discarded-result defect (gate · fixed · probe):
missing-field fallbacks read (line · field · verdict):
assertions changed (gate · check · why):
gate re-judgment (who · verdict):
gates (name · result):
bundle (before → after):
deps added:
deviations from spec:
scope sweep:
LOG-LINE:
NOTES (for the MoneroMempool port: what the page reads, and from which route):
open questions:

## 8 · LOOP FEEDBACK

<entries, dated, minimal context>
