---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-20
branch: claude/cool-bohr-wvu5op
target: main
status: done
archived: true
archived-closed: 2026-12-21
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

- [x] `/api/cron/record` refuses without the secret, appends at most one pool sample a minute, and never writes a zero for a failed read.
- [x] `src=poolrecord` and `src=chainrecord` read the store only, with zero node and zero GitHub calls asserted.
- [x] `verify-record.mjs` covers every case in §3.5 by name, each shown failing once on a broken subject.
- [x] `vercel.json`, `ci.yml` and `verify-nodes.mjs` gain exactly their entries. `git diff --name-only origin/main HEAD` lists only: the three new files under `api/`, `api/feeds.js`, `vercel.json`, `.github/workflows/ci.yml`, `api/_tests/verify-nodes.mjs`, any existing test that pinned the `src` list, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and this handoff.
- [x] `typecheck`, `build`, `verify:static`, `verify:bundle` (0 B delta), every `api/_tests/verify-*.mjs` and the six offline app gates: green.
- [x] `security-auditor` returned no open finding; the gate re-judgment is recorded.
- [x] §7 complete, including the budget arithmetic and `NOTES:` for the page that will read these feeds. This file's `status:` is `done`.
- [ ] Pushed, the draft pull request into `main` open, the stamp commit pushed, and CI green on the latest commit. — *Pushed, draft PR #249 open and stamp commit pushed: done. CI is judged on this stamp commit itself, after it is pushed, so it cannot be ticked in it; the result is reported on the pull request.*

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

status: done
archived-closed: 2026-12-21
pr (into main): https://github.com/aqua-019/satoshis-vision-v1/pull/249 (draft)
branch (the session's): `claude/cool-bohr-wvu5op`
commits:
- `1500241` feat(api): record pool and chain history with a per-minute cron job
- the stamp commit (this file closed, `SITE_PR = 249`, the LOG line)
base SHA (main): `6a0d53a542c23264630d667d57a947e73ea33b0c`, checked at the start and again just before the first commit.
node version(s): v22.23.5, local. CI uses its own.
files added or changed:
- new: `api/_record-core.js`, `api/cron/record.js`, `api/_tests/verify-record.mjs`
- changed: `api/feeds.js`, `vercel.json`, `.github/workflows/ci.yml`, `api/_tests/verify-nodes.mjs`
- stamp: `app/src/data/siteVersion.ts`, `handoffs/LOG.md`, and this file
- no existing test pinned the `src` list, so none changed.

gates (name · result), run on the final tree:
- `npm ci` · exit 0
- `typecheck` · exit 0
- `build` · exit 0
- `verify:static` · exit 0
- `verify:bundle` · 31 passed, 0 failed. **0 B delta**: all 81 built js and css assets have identical content-hashed names and sizes against an untouched build of `6a0d53a` (1,443,619 B on both sides), and `dist/index.html` is identical. The stamp changes `SITE_PR` 245 → 249, the same length; it was re-measured after the stamp (see §8).
- `api/_tests/` (13 files, every one exit 0):
  - `verify-record` 40/0
  - `verify-nodes` 106 passed, 12 fixtured, 1 skipped, 0 failed
  - `verify-codebase` 39/0
  - `verify-cors` 25/0
  - `verify-x` 73/0
  - `verify-releases-pipe` 83/0
  - `verify-status` 33 passed, 6 fixtured
  - `verify-bounded`, `verify-feeds`, `verify-history`, `verify-markets`, `verify-nodehealth`, `verify-tx-parse` · all assertions passed
- the six offline app gates · exit 0 each:
  - `verify-tiers`
  - `verify-cbpending` 27/0
  - `verify-stale`
  - `verify-confirmations`
  - `verify-txdetail`
  - `verify-feedcache`

cases in verify-record (name · the probe that failed it). Each probe is one mutation on an isolated copy of `api/` and was red on the case named. Every restore was byte-compared against the repo, and both gates were green before and after the run.

N0 and X:
- N0 harness · the router returns a 404 instead of throwing on a non-KV URL
- X1 · `RESTRICTED_HEADER_SPAN` 1000 → 999 in the core
- X2 · `POOL_10M_MAX` 1008 → 1007

P · poolSample:
- P1 · tier order swapped (b1 ↔ b2)
- P2 · the `pool_list === "ok"` check removed
- P3 · null `fee_tiers` defaulted to zeros; null `fee_histogram` defaulted to zeros
- P4 · NaN or Infinity accepted for a tier; `tx_count` unchecked; `nowS` unchecked
- P5 · an empty pool treated as a failure

R · rings and due rules:
- R1 · the cap drops the newest; the cap is off by one
- R2 · an older sample is appended out of order
- R3 · the 30 s guard removed
- R4 · the coarse boundary changed from `>=` to `>`
- R5 · the `chainDue` boundary changed from `>=` to `>`; the same for `dailyDue`

C · chainSample:
- C1 · the first sample gets zeros instead of nulls; also red when the audit fix is reverted (a malformed stored prev row used raw)
- C2 · `sd` summed wrong; `nb` off by one; the header range ends at `top.height` (the height convention); also red when the audit fix is reverted (the stored target copied unvalidated)
- C3 · the sample span cap off by one; the `chainSpan` cap off by one
- C4 · heights not checked against the span; extra headers tolerated; a non-integer or negative difficulty accepted
- C5 · the daily point lands one second late

S · seed:
- S1 · 9 heights per run
- S2 · a failed height does not stop the run; a failed height advances `next`
- S3 · the plan goes one past the top; the job plans against the block COUNT
- S4 · `complete` never true; the envelope derives `complete` from the count

J · the job:
- J1 · fail-open with no secret set
- J2 · any Bearer accepted
- J3 · a read error treated as an empty store
- J4 · the shape check removed for the 1m blob, for the 10m blob, and for the chain blob
- J5 · the meta hint ignored for the chain part; the same for the 10m part
- J6 · a failed pool read becomes a zero sample
- J7 · a failed 1m write swallowed; the same for a failed 10m write
- J8 · the log key renamed
- J9 · a node error message logged; an rpc error message logged; the pool body logged
- J10 · the 40 s budget boundary changed from `>=` to `>`
- J11 · with no tip the chain key is still read; the tip is not refetched for the chain part
- J12 · the catch-all echoes the error; the catch-all rethrows

V · serving:
- V1 · `poolrecord` makes a GitHub call; `chainrecord` makes a node call; malformed pool rows served; a null stored target served as 120
- V2 · the degraded pool response cached at `s-maxage=300`; a degraded pool served with the live cache headers
- V3 · `chainrecord` accepts `res`
- V4 · any string accepted as `res`; the 400 echoes its input
- V5 · `res=10m` reads the 1m key
- V6 · `chainrecord` dropped from the src list

§13a: red with the `api/cron/record.js` entry removed from `vercel.json`, and red with the count reverted to 7 against the 8-entry config.

Totals: 70 mutations, 70 red on their target case. (Round 1 was 68 probes: 66 red, 1 harness find-string error and 1 miss. See §8.)

security-auditor result: no Critical, High or Medium finding. All four mandated checks pass, each executed against stubbed fetch:
1. The secret guard. It is the same string as the releases, codebase and X jobs: 401 with 0 fetches for no secret, an empty secret, a wrong value, a prefix, lowercase `bearer`, and other methods.
2. No leak. Markers planted in node bodies, node errors, store bodies, store errors and the tokens never appeared in a response, a log line or a stored blob.
3. No caller input reaches a store key or a URL. Keys are constants; `res` is an allowlist; the job's options are not reachable from the caller.
4. The token split. The job writes with the write token; every feeds GET uses the read-only token.

Eight Low or Info items were returned. **Finding 3 (Low, new code) is fixed in this PR**: the job now uses the stored newest hourly row only if `hourlyRow` accepts it, and it keeps a stored `target` only if it is a positive finite number. The fix is pinned by sub-checks in C1, C2 and V1, which went red on the revert. The other seven are dispositioned in §8. None is open against this change.

gate re-judgment (who · verdict): **the lead, against execution transcripts**. `director-quality` was not spawned; this is flat mode, and the lead is the named re-judgment home for this gate-tooling change. Verdict: PASS.
- Every one of the 40 named cases is non-vacuous; each was shown red at least once on a broken subject (70 of 70).
- The §13a change was shown red in both directions.
- The harness controls (N0, the J9 detector self-check, and the positive controls beside each absence assertion) were read and judged.

budget (node calls per run and per hour · store commands per day · beside the other jobs):
- node, per minute: about 6. That is `handleMempool` (≥ 4: `get_info`, pool stats, fee estimate, pool list, plus hydration batches on a restricted node) and 2 `get_info` from `getVerifiedTipInfo`.
- node, per hour: 1 `get_block_headers_range` (about 30 blocks) plus up to 8 `get_block_header_by_height` while the seed is incomplete. Total ≈ 60 × 6 + 1 + 8 = **369 an hour**.
- GitHub: **0** from this job, so the shared budget stays ≤ 28 of 60 an hour (releases ≤ 24, codebase ≤ 4).
- store, each GET and SET:
  - 1m: 2 a minute, 2,880 a day
  - 10m: 288 a day
  - chain: 48 a day
  - total **≈ 3,216 a day, ≈ 96,480 per 30 days**
- beside the other jobs: releases 144-288 a day, codebase 48 a day, X 1 GET + 1 SET per run while its token is set.
- Vercel invocations: 1,440 a day, 43,200 per 30 days.
- run time: the chain part starts only under 40 s elapsed, and every chain node call is raced against 44 s. The worst case is about 60 s, and only if the store hangs on every call at its 5 s and 8 s timeouts (`maxDuration` 60).

blob sizes (measured on fixtures at the caps, `JSON.stringify` bytes):
- stored 1m (360 samples): 30.0 KB
- stored 10m (1,008 samples): 83.7 KB
- stored chain (720 hourly, 3,650 daily, 220 seed points to height 3.3M): 168.6 KB
- served: `poolrecord` 1m 30.5 KB, 10m 84.3 KB; `chainrecord` 169.3 KB
- the auditor's hostile worst case (1.79e308 in every field) is 311 KB, under the store's 1 MB request limit.

deps added: none. `git diff --name-only origin/main HEAD -- '**/package*.json'` is empty. The new files require only relative modules.

deviations from spec:
1. **Height convention.** §3.1 says `nb` counts blocks in `(prev.height, top.height]`, and that `height` is the tip "as `/api/xmr/network` reports it", which is `get_info.height`, the block COUNT. Read literally with count values, that range would ask for block `top.height`, which does not exist yet. Ruled: heights are counts, as §3.1 states. The header range is `[prev.height, top.height - 1]` (the `historyHeaders` idiom), `nb = top.height - prev.height`, which is the same number, and seed points are real headers in block-height space up to `top.height - 1`. Pinned by C2 and S3, and stated in both file headers and in the chain `rule` string.
2. **A 10-minute or chain blob that cannot be read or has the wrong shape.** That blob is never written, its part reports `failed`, and the run answers 500. The pool minute already sampled is still written to the 1-minute blob, with `meta` not advanced for the failed part. §3.2 states "→ 500, no write" for the 1-minute blob, and the job does exactly that there. For the other two, the lead read "stops the run" as stopping that blob, because a pool minute cannot be rebuilt later. Pinned by J4. Listed under open questions.
3. **Additions beyond §3.5's list**, all from statements elsewhere in this spec: N0 (harness control), X1 (the core's span equals `xmr.js`'s export), X2 (literals), R5 (the due-rule boundaries), J10 (the 40 s budget), J11 (tip unavailable at chain time), J12 (the catch-all), and V6 (the src list stays intact).
4. **Envelope extensions.** Degraded envelopes carry `rule`, `fields` and the empty-series shapes (and `res` or `target: null`) beside `source`, `status` and `updatedAt: null`, so a reader parses one shape in both states.
5. **The audit fix** (finding 3) validates stored values the job uses. It is within the owned files and is not in §3.

scope sweep: `git diff --name-only origin/main HEAD` lists exactly the §5 set:
- `.github/workflows/ci.yml`
- `api/_record-core.js`
- `api/_tests/verify-nodes.mjs`
- `api/_tests/verify-record.mjs`
- `api/cron/record.js`
- `api/feeds.js`
- `app/src/data/siteVersion.ts`
- `handoffs/HANDOFF-XMRIRISH-20261221-20.md`
- `handoffs/LOG.md`
- `vercel.json`

Not touched: `api/xmr.js`, `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, and `v7`.

NOTES (for the page that will read these feeds):
- **Height is the block count.** In every pool and hourly or daily row, `height` is `get_info.height`, so the newest block is `height - 1`. Seed points `[height, timestamp, difficulty]` are real block headers in block-height space.
- **A missing minute is absent, not zero.** A minute the node could not list leaves a gap in `t`. Detect it by spacing (about 60 s expected; cron jitter of a few seconds is normal) and never interpolate across it. A sample of zeros is a real empty pool.
- **Pool `height` can be `null`.** It is null when the pool was listed but the tip was not available; the row still counts.
- **`dt`, `nb` and `sd` are all null or all numbers, never partly null.** They are null on the first hourly sample, after a gap of more than 1,000 blocks, or when the headers did not cover the span. Do not draw a rate across a null.
- **Use `dt`, not 3,600.** `dt` is measured by the job's own clock and absorbs cron jitter. Hashrate ≈ `sd / dt`. Mean block time = `dt / nb` when `nb > 0`; `nb` can be 0, and then `sd` is 0.
- **Seed point 0.** The point at height 0 carries timestamp 0, which is the genesis header's own. Skip it or label it on a time axis.
- **`seed.complete`** is derived from the newest hourly row's height − 1. With no hourly row it is `false`, however far `next` has reached. While it is false, the seed is still growing (up to 8 points an hour).
- **`target`** is the node-reported block target or `null`. Never assume 120.
- **`daily`** is one `[t, height, difficulty]` per ≥ 86,400 s, repeated from an hourly run.
- **`res=10m`** samples have the same 14-number tuple as 1m, at ≥ 600 s spacing.
- **Served rows are filtered by row validators.** A malformed stored row is dropped from the response but kept in the store.
- **States:** `status: "live"` or `"unavailable"`. When unavailable, the series are empty, `updatedAt` is `null`, and the cache is 30 s. When live, `poolrecord` 1m caches 30 s, 10m caches 300 s, and `chainrecord` caches 600 s.
- **Every envelope carries `rule`**, a one-line description of how the fields are made. Show it beside the chart as provenance.

open questions:
1. Deviation 2: should an unreadable 10-minute or chain blob also stop the 1-minute write? The cost is losing that pool minute for good.
2. Audit finding 2: should the job refuse to persist samples answered by the plain-HTTP last cascade slot, or bound new samples against the previous one? This is design-level and is not in this PR.
3. The auditor did not verify that `KV_REST_API_READ_ONLY_TOKEN` is set in production; it did not read environment values. If it is unset, `storeRead` falls back to the write token for every store-backed feed, which is existing behaviour.

## 8 · LOOP FEEDBACK

**2026-12-21 · lead (flat mode; no directors spawned).** Workers:
- backend-api ×2: the build, then the audit fix and the header comment fix, the last two as resumes of one agent;
- test-engineer ×1, resumed once;
- security-auditor ×1.

Assumptions and rulings:

- backend-api, build: 8 assumptions, all ACCEPTED.
  1. `appendRing` with a non-array sample returns an unchanged copy.
  2. `res` is normalised to 1m or 10m.
  3. A non-safe-integer `n` gives nulls.
  4. Any read state other than live or empty is a failure.
  5. A null `chainSample` gives `skipped`; this is unreachable.
  6. `normMeta` stays local.
  7. A stored target is kept and re-validated by the envelope. Later tightened by the audit fix.
  8. The parameter is named `tipH`.
- backend-api, NOTICED: it counted 3 `get_info` calls per minute. The ≥ 4 for `handleMempool` already includes its own `get_info`, so the figure of about 6 a minute stands. ACCEPTED as noted.
- test-engineer, A1: "`xmr.js` does not export `RESTRICTED_HEADER_SPAN`." **CORRECTED.** It is exported at `api/xmr.js:2163`. The lead removed the source-text fallback and the unused `readFileSync` import, so X1 now requires the export. A claim about file state from a worker was UNVERIFIED until checked against disk, and the check refuted it.
- test-engineer, A2-A4: ACCEPTED. These are one `R.ok` per named case, the extra cases, and the extra contract assertions.
- security-auditor findings:
  1. Low, cache-key variance via `src` case and key order: **DEFERRED**. It is the pre-existing pattern of every store-backed source; a firewall rate limit is a platform decision.
  2. Low, samples persisted from one untrusted node, with the last cascade slot on plain HTTP: **DEFERRED**. Design-level; carried to open question 2.
  3. Low, stored prev row and target used raw by the job: **CORRECTED**. Fixed in this PR and pinned in C1, C2 and V1.
  4. Info, abort paths log nothing: **DEFERRED**. The 500 body carries a fixed word, and a second log line would change the one-line contract §3.2 sets.
  5. Info, `[node]` warn volume from a once-a-minute caller: **DEFERRED**. The content is pre-existing and safe; the volume follows from the cadence Aqua decides at merge.
  6. Info, the 401 text reveals whether `CRON_SECRET` is set: **DEFERRED**. It is the same in all four jobs; change them together or not at all.
  7. Info, call rate against volunteer nodes: ACCEPTED, no action.
  8. Info, duplicate cron delivery is idempotent: ACCEPTED, no action.
- backend-api, audit fix: the diff baseline was rebuilt by reversing its edits because the file was untracked. ACCEPTED. NOTICED that `seed.points` is not filtered by the job: ACCEPTED, no action, because the job only appends to it and the serving path filters it with `seedRow`.
- backend-api, header comment: re-wrapping neighbouring comment lines. ACCEPTED. It finished both edits just before a stand-down message reached it; the lead had not edited the file, so nothing overlapped.
- test-engineer, follow-up: the fail side of the new sub-checks could not be captured because the code fix landed first. Closed by the lead's mutation harness (probes FXp, FXt and V1d).

Ledger:
- QUESTION: none. INFERRED: none; no PREFLIGHT round was used.
- SPEC-WAS-AMBIGUOUS: "`nb` blocks in `(prev.height, top.height]`" against "height as `/api/xmr/network` reports it", which is the block count. The lead resolved it in the contract before the build (§7 deviation 1).
- **Unwritten in the brief:** the treatment of an unreadable 10m or chain blob (§7 deviation 2, open question 1).

Break-test rounds, by the lead on an isolated copy:
- **Round 1:** 68 probes. 66 red. 1 harness error: a find-string occurred twice, because `} catch (_) {` also appears deeper in the job; the probe was re-anchored. 1 MISS: serving a null stored target as the literal 120 passed, because every live fixture stored 120. Closed by a V1 sub-check over null, "120", −5 and 0.
- **The lead's own harness had a defect:** the probe copy lacked `app/src/data/useNodePopulation.ts`, which `verify-nodes` reads, so its baseline crashed before any probe. Fixed by copying the file. That was a harness fault, not a gate red.
- **Round 2** (final tree, after the audit fix): 70 probes, 70 red, restores byte-verified, both gates green before and after.

CI fix rounds: none at the time of the stamp commit. Any later round is appended below.
