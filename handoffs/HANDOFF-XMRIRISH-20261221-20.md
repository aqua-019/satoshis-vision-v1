---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-20
branch: claude/cool-bohr-wvu5op
target: main
status: in_progress
archived: false
written_by: cowork
owner: claude-code
---

# HANDOFF — the recorder: pool and chain history, sampled by a scheduled job into the store

Base: `origin/main` at `6a0d53a` (`6a0d53a542c23264630d667d57a947e73ea33b0c`, the #245 merge). `git fetch origin`; if `origin/main` is anything else, STOP and report. Put the session's assigned `claude/…` branch at `origin/main` and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-20.md`. **The pull request targets `main`, not `v7`.**

**Why `main`:** Vercel runs scheduled jobs on the production deployment only. Two V7 visuals need stored history: fee strata needs pool history, which cannot be rebuilt later, and the hashrate hairline needs chain history that public nodes will not serve on demand. Both only start accumulating once this job is live. `v7` is the V7 workshop branch; handoffs -18 and -19 ran there and their files are not on `main`. Do not touch `v7`.

**Visible change: none.** No page reads the two new feeds yet. Merging this deploys production and the job starts on the next minute.

**For Aqua, at merge time:** a merge commit. The job is scheduled every minute (about 43,200 runs and roughly 97,000 store commands per 30 days). If that is more than you want to pay for, say so before merging: the cadence is one line in `vercel.json` plus one constant.

## L2 RESOLUTION (answers to -17's ledger)

- **VERIFY.** #245 merged into `main` as `6a0d53a` on 16 Dec; production has stayed there. L2 read production on 21 Dec 12:29 UTC: `/api/feeds?src=codebase` answers 200 `status: "live"`, `polledAt` 12:17:39 UTC, both release channels, the milestone and 20 merged pull requests; `/api/feeds?src=x` answers 200 `status: "unavailable"` (the X token is still unset, expected); `/api/xmr/mempool` answers 200 with `pool_list: "ok"`, four `fee_tiers` and a four-bucket `fee_histogram`; `/api/xmr/network` answers 200 with `target_seconds: 120`. So the store is configured in production and the hourly job runs.
- **ANSWERS.**
  1. *(-17 §8 item 1, an empty 200 must not blank stored data)* Accepted, and it carries into this job in its own form: see §4 "A zero and a failure are different".
- **FINDINGS.** Vercel's documentation now calls `crons` in `vercel.json` a legacy feature beside "Schedules". The repo's three jobs use `crons`. This handoff adds a fourth the same way and migrates nothing.
- **FOLDS.** None. `CLAUDE.md`, `.claude/` and the template are not edited here.

**Push rule (Aqua, 20 Dec).** When every local gate is green and you have no open `QUESTION:`, push the branch and open a draft pull request into `main` without waiting. Then make the stamp commit (§4), push it, and watch CI. If a gate is red, or anything below says STOP, do not push: report. Never merge. Never push to `main` or `v7`. After the pull request merges, do nothing further: no follow-up pull request.

## 1 · GOAL

- A scheduled job, `/api/cron/record`, samples two things into the store and nothing else writes them:
  - **the pool, once a minute:** pending bytes and transaction counts by the node's own four fee tiers, with the tip height and the tier floors at that moment;
  - **the chain, once an hour:** the tip's height and difficulty, and what the blocks since the previous sample measured; once a day, a long-term point; and, a few heights per hour until complete, one header every 15,000 blocks back to the start of the chain.
- `/api/feeds?src=poolrecord` and `/api/feeds?src=chainrecord` serve those series from the store only, with zero node calls.
- The series stay honest: every number is the node's or is derived from the node's by a rule stated in the envelope. A minute the node could not answer is a missing sample, never a zero.

## 2 · CONTEXT

Measured by L2 on `main` at `6a0d53a` from raw files. Re-measure before relying on a line number.

- **Patterns to copy:** `api/cron/codebase.js` and `api/cron/releases.js` (the `CRON_SECRET` guard, the upfront `storeRead` with 500 on a store error, carry-forward, fixed error strings, one structured log line); `api/_releases-core.js` (`storeRead` / `storeWrite`, plain `GET /get/<key>` and `POST /set/<key>`, the read-only token on the serving path); `api/_codebase-core.js` (a frozen, pure core module); the `src=codebase` branch of `api/feeds.js` (a store-only `src`, `FEEDS_SRC_KEYS`, live and degraded envelopes).
- **The pool, already computed:** `handleMempool` in `api/xmr.js` is exported and takes injected `deps`. Its result carries `pool_list` (`"ok"` or `"unavailable"`), `fee_tiers` (the node's four floors, slow to fastest, or `null`) and `fee_histogram` (four buckets with `tx_count` and `bytes`, or `null`). It does not return the tip height; `getVerifiedTipInfo` (exported) does.
- **Headers on public nodes:** `RESTRICTED_HEADER_SPAN = 1000` in `api/xmr.js`. A restricted node refuses `get_block_headers_range` past that span, so long history cannot be read on demand. That is why the chain series is recorded. `rpc` is exported.
- **`vercel.json`:** three `crons` (`/api/cron/releases` every 10 minutes, `/api/cron/x` every 15, `/api/cron/codebase` hourly at :17) and seven `functions` entries. `api/_tests/verify-nodes.mjs` §13a pins that count at 7 (about line 778).
- **CI:** `.github/workflows/ci.yml` runs each `api/_tests/verify-*.mjs` as its own named step in the build job; the newest is "codebase feed job" (about line 171).
- **Existing name to avoid:** `api/_tests/verify-history.mjs` already tests the on-demand `network/hashrate` ranges. This job is "record" everywhere, so the two are never confused.
- **What will read these later, on `v7` (not built here):** fee strata and the hashrate hairline in `docs/v7-mockups/moneromempool.html` on `v7`. You do not need that file.

## 3 · SCOPE

**IN**

1. **`api/_record-core.js` (new, CommonJS, pure, no network):**
   - Keys: `xmri:record:pool:1m:v1`, `xmri:record:pool:10m:v1`, `xmri:record:chain:v1`.
   - Caps: `POOL_1M_MAX = 360`, `POOL_10M_MAX = 1008`, `CHAIN_HOURLY_MAX = 720`, `CHAIN_DAILY_MAX = 3650`, `SEED_STEP = 15000`, `SEED_PER_RUN = 8`.
   - `poolSample(mempool, tipHeight, nowS)` → an array in this fixed order, or `null`:
     `[t, height, b0, b1, b2, b3, n0, n1, n2, n3, r0, r1, r2, r3]`: `t` unix seconds; `height` the tip as `/api/xmr/network` reports it, or `null`; `b` pending bytes and `n` transaction counts per tier from `fee_histogram`; `r` the four `fee_tiers` floors; tiers slow to fastest. It returns `null` unless `pool_list === "ok"`, `fee_tiers` is four finite numbers and `fee_histogram` is four buckets of finite numbers.
   - `appendRing(samples, sample, cap)`: ascending by `t`, drops from the front at the cap, never reorders.
   - `chainSample(prev, top, headersSincePrev, nowS)` → `[t, height, difficulty, dt, nb, sd]`: `dt` seconds since the previous hourly sample by this job's own clock; `nb` blocks in `(prev.height, top.height]`; `sd` the sum of those blocks' `difficulty`. `dt`, `nb` and `sd` are `null` on the first sample, when the span exceeds `RESTRICTED_HEADER_SPAN`, or when the headers returned do not cover the span exactly.
   - `seedPlan(seed, topHeight)` → the next heights to fetch: multiples of `SEED_STEP` from `seed.next`, at most `SEED_PER_RUN`, never above `topHeight`.
   - Envelope builders for both feeds (item 3).
2. **`api/cron/record.js` (new):**
   - The `CRON_SECRET` guard exactly as `api/cron/releases.js`.
   - Read the 1-minute blob. A store error or an unconfigured store → 500, no write. An empty store starts a new blob. A stored blob of the wrong shape (`v` not 1, `samples` not an array) → 500, no write: never overwrite what you cannot read.
   - **Pool part:** skip when the newest 1-minute sample is under 30 s old. Otherwise call `handleMempool()` and `getVerifiedTipInfo()`, build `poolSample`, and append it when it is not `null`.
   - **Coarse part:** when the newest 10-minute sample is 600 s or more behind this run's sample (or there is none), read the 10-minute blob, append the same sample, write it.
   - **Chain part,** when the newest hourly sample is 3,600 s old or more (or there is none), and under 40 s of the run have elapsed: read the chain blob; one `get_block_headers_range` over `(prev.height, top.height]` when that span is within `RESTRICTED_HEADER_SPAN`; append the hourly sample; append `[t, height, difficulty]` to `daily` when its newest is 86,400 s old or more; fetch the `seedPlan` heights with `get_block_header_by_height`, appending `[height, timestamp, difficulty]` per success and stopping at the first failure with `seed.next` unchanged; write the chain blob.
   - Blobs: 1-minute `{ v: 1, updatedAt, samples, meta: { last10m, lastChain } }` (the `meta` times let a normal minute skip reading the other two keys); 10-minute `{ v: 1, updatedAt, samples }`; chain `{ v: 1, updatedAt, target, hourly, daily, seed: { step, next, points } }`, where `target` is the node-reported block target or `null`, never a literal 120.
   - A normal minute costs exactly one store read and one store write. A write that fails → 500.
   - Response: 200 `{ ok: true, pool, coarse, chain, seed }` with fixed status words; one log line `[record] pool=<appended|recent|unavailable> coarse=<appended|notdue|failed> chain=<appended|notdue|skipped|failed> seed=<n> ms=<n>`. No hostname, no transaction id, no upstream body, in the log or the response.
   - Header comment with the budget arithmetic: node calls per run and per hour, store commands per day, beside the other three jobs.
3. **`api/feeds.js`:**
   - `src=poolrecord` (keys `src`, `res`; `res` is `1m`, the default, or `10m`; any other value → 400 with a fixed string that echoes no input). Live → `200 { source: "poolrecord", status: "live", res, updatedAt, fields: [the 14 names in order], samples }`. `Cache-Control: s-maxage=30, stale-while-revalidate=120` for `1m`; `s-maxage=300, stale-while-revalidate=1200` for `10m`.
   - `src=chainrecord` (key `src`). Live → `200 { source: "chainrecord", status: "live", updatedAt, target, hourly: { fields, samples }, daily: { fields, samples }, seed: { step, complete, fields, points } }`. `Cache-Control: s-maxage=600, stale-while-revalidate=3600`.
   - Each envelope carries a one-line `rule` string saying how the derived fields are made (for example: `dt`, `nb`, `sd` are measured between this job's own hourly runs; seed timestamps are the block header's own).
   - Empty, unconfigured or error store → degraded `200 { source, status: "unavailable", updatedAt: null }` with empty series, `s-maxage=30`.
   - Zero node calls and zero GitHub calls on both paths. Update `FEEDS_SRC_KEYS` and the contract comment.
4. **`vercel.json`:** add the cron `{ "path": "/api/cron/record", "schedule": "* * * * *" }` and `"api/cron/record.js": { "maxDuration": 60 }`. Nothing else.
5. **`api/_tests/verify-record.mjs` (new):** offline; every fetch stubbed; an unstubbed URL throws. Named cases:
   - `poolSample`: a normal pool → 14 numbers in the stated order; `pool_list: "unavailable"` → `null`; `fee_tiers: null` → `null`; a non-finite number anywhere → `null`; an empty pool with `pool_list: "ok"` → a sample of zeros.
   - Rings: the 361st sample drops the oldest; order stays ascending; the under-30-s guard skips; the coarse sample lands exactly when 600 s have passed.
   - `chainSample`: the first sample has `null` `dt`, `nb`, `sd`; the second has `nb` equal to the height difference and `sd` equal to the sum over exactly those headers; a span past 1,000 → `null`s; headers that do not cover the span → `null`s; the daily point lands at 86,400 s.
   - Seed: at most 8 heights per run; a failed height stops the run with `next` unchanged; never above the tip; `complete` turns true.
   - Job: no secret, or a wrong one → 401 with zero fetches; a store read error → 500 with zero writes; a wrong-shape blob → 500 with zero writes; a normal minute → exactly one store read and one store write and no header call; an unavailable pool → no sample appended; a failed write → 500; the log line's shape; no hostname or transaction id in the log or the response.
   - Serving: a live store → the envelope with calls to the store only; an empty store → degraded 200, `s-maxage=30`; an unknown query key → 400; an unknown `res` → 400; `res=10m` reads the 10-minute key.
6. **`.github/workflows/ci.yml`:** one step after "codebase feed job", in the same shape: "Gate: pool and chain recorder" (`node ../api/_tests/verify-record.mjs`). Nothing else.
7. **`api/_tests/verify-nodes.mjs` §13a:** the pinned `functions` count 7 → 8, with a comment naming this handoff.

**OUT (non-goals)**

- Any page, client code, type or bundle change. The V7 mempool data layer (projected blocks, seats, tiers by block position, forecast, block audit): that is the next handoff, on `v7`.
- Any change to `handleMempool`, to the `/api/xmr` routes or to their cache headers. This job calls them; it does not edit them.
- New store commands (lists, expiry, pipelines) and any SDK. `GET` and `SET` only.
- Moving the repo's jobs from `crons` to Schedules. A node of our own. Arrival times per transaction.
- `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, anything on `v7`.

## 4 · CONSTRAINTS

- **A zero and a failure are different.** An empty pool that the node listed successfully is a real zero and is recorded. A pool list the node could not give is not recorded at all. Nothing in either series is interpolated, smoothed, carried forward or defaulted.
- **Never lose stored data.** A run may only append, and drop from the front at a cap. It never writes a blob with fewer samples than it read for any other reason. A blob it cannot parse stops the run.
- **Credentials:** the job holds the write token; the serving path reads with the read-only token as `storeRead` already does. Never read, print or ask for a token or an environment value. Environment variable names in code are fine.
- **Reviews before the push:** `security-auditor` on the new function (the secret guard, no leak of hosts, ids or bodies, no input reaching a store key or a URL). `director-quality`, or the lead against execution transcripts, re-judges the new gate and the §13a change, with a failing-side probe for each new named case; say in §7 which of the two did it.
- **Classify every red** (a) caused by your change, fix the code; (b) cannot hold for a reason this brief did not foresee, STOP and return `QUESTION:`. Assertion changes are allowed only in: the new `verify-record.mjs`; the one CI step; `verify-nodes.mjs` §13a; and, if an existing check pins the list of valid `src` values, that list gaining the two new names. Anything else red means STOP.
- **Bundle:** 0 B delta. Any change → STOP.
- **Self-closing, on `main`'s rules:** after the draft pull request exists and you know its number `N`, ONE stamp commit sets `SITE_PR = N` in `app/src/data/siteVersion.ts`, adds the LOG line (`- XMRIRISH-20261221-20 · done — v6 · #N …`) to `handoffs/LOG.md`, and closes this file: front-matter `status: done`, `archived: true`, `archived-closed: <date>`; §7 complete. Use the real number; do not predict it.
- **Git:** no amend, no rebase, no force-push. Ask before any Vercel deployment; the branch preview builds by itself on push.
- **Fix rounds:** if CI is red after the push, each fix is one new commit with a "fix round n" note in §8. After two rounds still red, STOP and report.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths.

## 5 · DONE-CRITERIA

- [ ] `/api/cron/record` refuses without the secret, appends at most one pool sample a minute, and never writes a zero for a failed read.
- [ ] `src=poolrecord` and `src=chainrecord` read the store only, with zero node and zero GitHub calls asserted.
- [ ] `verify-record.mjs` covers every case in §3.5 by name, each shown failing once on a broken subject.
- [ ] `vercel.json`, `ci.yml` and `verify-nodes.mjs` gain exactly their entries. `git diff --name-only origin/main HEAD` lists only: the three new files under `api/`, `api/feeds.js`, `vercel.json`, `.github/workflows/ci.yml`, `api/_tests/verify-nodes.mjs`, any existing test that pinned the `src` list, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and this handoff.
- [ ] `typecheck`, `build`, `verify:static`, `verify:bundle` (0 B delta), every `api/_tests/verify-*.mjs` and the six offline app gates: green.
- [ ] `security-auditor` returned no open finding; the gate re-judgment is recorded.
- [ ] §7 complete, including the budget arithmetic and `NOTES:` for the page that will read these feeds. This file's `status:` is `done`.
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

**Before merge** (L2 checks the preview): `/api/feeds?src=poolrecord` and `?src=chainrecord` → 200, `status: "unavailable"` unless the preview shares production's store; `&foo=1` → 400; `src=poolrecord&res=2m` → 400; `/api/cron/record` without the secret → 401; the codebase, X and `/api/xmr` routes unchanged.

**After merge** (L2 checks production): within a few minutes `src=poolrecord` is `live` and gains one sample a minute, checked against `/api/xmr/mempool` at the same moment; `src=chainrecord` is `live` after the first run, gains an hourly sample, and its seed grows by up to 8 points an hour; the runtime log shows `[record]` lines; the label reads `v6 · #N`.

## 7 · REPORT

status:
archived-closed:
pr (into main):
branch (the session's):
commits:
base SHA (main):
node version(s):
files added or changed:
gates (name · result):
cases in verify-record (name · the probe that failed it):
security-auditor result:
gate re-judgment (who · verdict):
budget (node calls per run and per hour · store commands per day · beside the other jobs):
blob sizes (measured on fixtures at the caps):
deps added:
deviations from spec:
scope sweep:
NOTES (for the page that will read these feeds):
open questions:

## 8 · LOOP FEEDBACK

<entries, dated, minimal context>
