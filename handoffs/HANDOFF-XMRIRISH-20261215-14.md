---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261215-14
branch: chore/v7-00b-api-strictness
status: done
archived: true
archived-closed: 2026-12-15
written_by: cowork
owner: neon
---

# HANDOFF — V7-00b: API strictness (X3, X4) and CI shards

Base: `main` at `abef6066109b5c9b1a1e95786dbb1fa01c38c18f` (#239, the -12/-13 write-back). `git pull --ff-only origin main` and confirm HEAD is that SHA; record it in §7. Cut `chore/v7-00b-api-strictness` and write this file to `handoffs/HANDOFF-XMRIRISH-20261215-14.md`.

**Nothing in this PR is visual.** It ships to production on its own, on `main`. Every page renders exactly as before.

## 1 · GOAL

- `/api/coingecko` answers only the five queries the site makes, and spends no upstream call on anything else (X3, audit H2).
- Every `/api/*` endpoint refuses what it doesn't serve: wrong methods and unknown query keys get a fixed answer before any upstream call. Error bodies carry fixed strings. Upstream failures become cacheable degraded answers. `mining/pools` stops costing about 100 node calls per edge miss. Feed links are https-only, and the X handle lookup can't reach the prototype chain (X4: audit H3, L3, L4, L5).
- CI's 35-minute "hardening gates" job runs as parallel shards, so a PR's checks finish in roughly 10 to 12 minutes, with the same gates and the same pass/fail.

## 2 · CONTEXT (re-audit first; measured on `main` at `f6bcfd7`/`abef606`, 2026-12-15)

| Item | State on main | Action |
|---|---|---|
| X3 named queries | Open. `ALLOWED` in `api/coingecko.js` (~:64) admits any coin id for market_chart, ohlc and tickers. `ALLOWED_PARAMS` includes `precision`, which no client sends. Unknown params are dropped but still make a new edge cache key | Do it (§3.1) |
| 405 on non-GET | Partly. `xmr.js:1615`, `status.js:125`, `nodes.js:310` already do OPTIONS → 200 empty, other non-GET → 405 `{ error: "GET only" }`. `coingecko.js`, `markets.js`, `feeds.js`, `releases.js` have no check; a POST runs uncached and spends upstream (H3) | Do it for the four (§3.2) |
| 400 on unknown query keys | Open, except feeds' unknown `src` and handle. Keys read today: xmr `_p` (injected by the vercel.json rewrite `/api/xmr/:path*` → `/api/xmr?_p=:path*`), `limit`, `page`, `range`; feeds `src`, `n`, `repo`, `handle`; markets `days`; releases `src`; nodes and status none; coingecko `path` plus its params | Do it (§3.3) |
| Fixed error strings | Open. `feeds.js` (~:630) returns `e.message` and `hint`; `markets.js` (~:590) returns `detail: err.message`; coingecko's 400 echoes the requested `path` | Do it (§3.6) |
| Degraded 200 | Open. `markets.js` (~:588) and `coingecko.js` (~:200) answer 502; feeds failures answer 5xx or 501. Vercel never caches those, so the negative caches near `feeds.js:562` and `markets.js:562` never apply (H3) | Do it for feeds, markets, coingecko (§3.4) |
| mining/pools cache | Open. `handlePools` (~`xmr.js:1524`) makes about 100 RPC calls per uncached request; only the edge `s-maxage=300` protects it | Do it (§3.5) |
| CORS dropped | Done before: no `Access-Control-*` header in `api/` or `vercel.json` since #221; `verify-cors` (17/0) guards it | Verify only; extend `verify-cors` to the four files in §3.2 |
| https-only feed links | Open. Links mapped from the Atom, GitHub and MRL sources are not scheme-checked (L4) | Do it (§3.7) |
| Own-property handle lookup | Open: `feeds.js` (~:609) `X_HANDLES[raw]` (L3) | Do it (§3.7) |
| CI hardening job | One job, `needs: build`, about 35 min (run 49558857800: 35m2s). It runs `verify:static`, then the whole `verify:e2e` `&&` chain, then fit, mobile, perf-runtime, tracking and memstats, and uploads `app/.perf/` as `vitals-measurements`. The first red in the chain stops every gate after it | Shard it (§3.8) |

**The client's five price queries** (grep-confirmed on `f6bcfd7`):

1. Spot: `simple/price` · `ids=monero,bitcoin` · `vs_currencies=usd` · `include_24hr_change=true` (`app/src/data/xmrirish-feed.ts:95`)
2. OHLC: `coins/monero/ohlc` · `vs_currency=usd` · `days=30` (`useMarketHistory.ts:416`, `FINE_DAYS`)
3. USD chart: `coins/monero/market_chart` · `vs_currency=usd` · `days` 90 or 365 (`MID_DAYS`, `DEEP_DAYS`)
4. BTC chart: the same with `vs_currency=btc`
5. Tickers: `coins/monero/tickers`, no params (`useTickers.ts:103`)

Re-grep before you start. If the client sends anything else, add it and say so in §7.

- **Standing rules:** the site never invents figures (a missing value is "—", never 0); the first render equals the prerender; run gates under Node 22 as well as the local Node; bundle headroom is small, so read the current numbers.
- The CoinGecko plan stays free/Demo until V8.
- Standard GitHub-hosted runners are free on this public repo; the Free plan runs up to 20 jobs at once.

## 3 · SCOPE

**IN**

1. **X3 · named queries** (`api/coingecko.js`):
   - Replace the regex allowlist and the param pass-through with a table of the five queries. Each names its exact path and the exact keys and values it takes.
   - Anything else → 400 `{ error: "unsupported query" }` before any upstream call, echoing no input. Normalise key order and reject duplicate keys, so one query is one cache key upstream.
   - Keep the cache tiers from #238 (spot 300, tickers 900, history 3600), the last-good stale path, the single 429 retry and the `[coingecko]` logging.
2. **Methods** (`coingecko.js`, `markets.js`, `feeds.js`, `releases.js`): the house pattern from `xmr.js:1615`. OPTIONS → 200 empty, with no upstream call; any other non-GET → 405 `{ error: "GET only" }`; no CORS headers. `api/cron/` is out of scope: leave its method handling alone.
3. **Unknown query keys** → 400 `{ error: "unknown parameter" }` on every public endpoint, before any upstream call. The allowed keys per endpoint are the lists in §2; xmr must keep `_p`. Values keep today's validation.
4. **Degraded 200** (`feeds.js`, `markets.js`, `coingecko.js`): an upstream failure with no last-good body answers HTTP 200 with the endpoint's existing envelope plus `status: "unavailable"` (feeds' commits path has done this since #238) and `Cache-Control: s-maxage=30`.
   - Every client reader of these three endpoints treats that body exactly like a failed fetch today: the same stale/last-good path, the same feed-status count, the same em-dash.
   - No reader may render an empty list or a 0 from it. Add a fixture test per reader.
   - If any reader can't be changed without a visible change, STOP and report.
   - `xmr.js` stays as it is here: its history routes already use `ok: false` envelopes, and the node 503s are out of scope.
5. **mining/pools** (`api/xmr.js`): a module-scope cache keyed on the tip height, TTL 300 s, so a warm instance answers a repeat without the ~100 RPC calls. Never cache a failed or partial result as good.
6. **Fixed error strings** across `api/`: no `err.message`, `hint` or exception `detail`, and no request input, in any response body. Log detail server-side in the existing `[node]` / `[coingecko]` style if useful, with no query strings or client data.
7. **Feeds hygiene** (`feeds.js`):
   - Every emitted link is `https:`. Either drop the item or set its link to null: pick whichever the reader already handles, and say which.
   - The handle lookup uses own properties only (`Object.hasOwn` or a `Map`).
8. **CI shards** (`.github/workflows/ci.yml`, plus the two new scripts below):
   - **One list of shards.** Add `app/scripts/ci-shards.mjs`, exporting 4 or 5 lists of gate invocations, each exactly as it runs today (keep `verify-redirects.mjs --live` with its flag). Shards together hold every gate in the `verify:e2e` chain plus `verify-fit`, `verify-mobile`, `verify-perf`, `verify-tracking` and `verify-memstats`.
   - **Balance.** Read per-gate times from the last green hardening run on `main` and balance the shards so the longest is no more than about 9 minutes. The heaviest gates go in different shards: memviews, hydrate, tracking, memphone, coldboot, nav, vitals, mobile. Keep `verify-vitals` and `verify-perf` together in one shard.
   - **Shard runner.** Add `app/scripts/run-shard.mjs <n>`. It runs that shard's gates one after another and keeps going past a red. It prints `✅`/`❌` per gate in the current log format, writes each red as a GitHub `::error::` annotation naming the gate, and exits non-zero if any gate in the shard failed.
   - **The matrix job.** Replace the single hardening job with a matrix job named `hardening shard <n>`, with `needs: build`, `if: ${{ !cancelled() }}` and `fail-fast: false`. Each shard runs, in order: checkout, Node 22 with the npm cache, `npm ci`, the Chromium install, build, serve-dist, wait-preview, then its shard.
   - **Static gates.** `verify:static` runs once, in shard 1.
   - **Vitals artifact.** The `vitals-measurements` upload (`app/.perf/`, `include-hidden-files`, `if-no-files-found: error`) moves to the shard that runs `verify-vitals`. No other shard uploads under that name.
   - **The required check.** A summary job named exactly `hardening gates` has `needs:` every shard and `if: always()`. It fails if any shard failed or was cancelled. Branch protection may require that name, so it must not change. The build job stays exactly as it is.
   - **No gate lost.** Add a static gate, `app/verify-shards.mjs`, wired into `verify:static` (25 → 26). It checks that the shard lists together equal the `verify:e2e` chain from `package.json` plus the five extras, each exactly once, with arguments intact. It also checks that each listed file exists. Include a planted control that drops one gate and must fail.
   - `npm run verify:e2e` stays unchanged for local runs.

**OUT (non-goals)**

- X7 (done in #221/#223), X1 (dashboards), the X feed's server side (the next handoff on `main`), U1, any UI change.
- `api/xmr.js` beyond §3.3 and §3.5.
- Changing any gate's assertions or the build job.
- New dependencies.
- A cron-plus-KV price store.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Ask before any Vercel deployment.
- Classify reds (a) or (b). Assertion changes are allowed only for:
  - the coingecko allowlist and its 400 body;
  - status codes that move from 5xx/501 to the degraded 200;
  - the 405/OPTIONS checks extended to the four files;
  - error-string assertions that expected an exception message;
  - `verify:static` going from 25 to 26 gates for `verify-shards`.

  List each in §7. Anything else means STOP.
- **Honesty:** `verify-allreal-dom`, `verify-degraded`, `verify-feedstatus` and `verify-feedcache` stay green. A degraded 200 is never shown as live, as empty or as 0.
- **Bundle:** the client change is the degraded-200 readers only. Raises are pre-approved only if a ceiling fails by under 250 B, rounded up to the next 250 B. Beyond that, STOP.
- **CI:** the workflow's triggers stay as they are (`v7` is added later, by the release-number handoff).
- `siteVersion.ts` and `handoffs/LOG.md` wait for the PR number (M11). Don't touch `CLAUDE.md`.

## 5 · DONE-CRITERIA

- [x] **Re-audit table** in §7: each row of §2 marked done-before / done-here / verified, with file:line.
- [x] **X3:** the five named queries; everything else 400 before upstream. Unit tests: each of the five passes; each with one extra key or one wrong value fails; a non-monero coin fails; no fetch is made on a 400.
- [x] **Methods:** OPTIONS/405 on all seven handlers; `verify-cors` extended to the four new files.
- [x] **Unknown keys:** 400 on every endpoint, tested per endpoint; every xmr sub-route still works through `_p`.
- [x] **Degraded 200:** in the three handlers, every reader updated, fixture tests green.
- [x] **mining/pools:** module cache with a test (a second call inside the TTL makes 0 RPC calls; a failure is not cached).
- [x] **Fixed error strings:** `git grep -n "message" -- api` reviewed; a test proves a thrown error's message never reaches a body.
- [x] **Feeds hygiene:** https-only links and the own-property lookup, both tested.
- [ ] **CI shards:** `verify-shards` green with its control; the shard map and each shard's measured local time are in §7. *(PR CI wall-clock against run 49558857800 35m2s recorded after push.)*
- [x] **Gates:**
  - `typecheck` · `build` (27 + 404) · `verify:static` (26/26) · `verify:bundle` (31/31 with Aqua-approved raises)
  - all 10 `api/_tests` green (Node `v22.24.0` + `v24.13.0`)
  - all 6 offline app gates green (Node `v22.24.0`)
  - all 50 browser gates (`verify:e2e` + `fit`, `mobile`, `perf-runtime`, `tracking`, `memstats`) run via `node scripts/run-shard.mjs 1..5` under Node `v22.24.0` + Chromium 148 (`47/50` green locally; 3 reds are the known Windows/local baselines)
- [x] §7/§8 filled. ONE local commit. M11 stamp once the PR exists. Shared-memory status updated at the handoff points.

## 6 · VERIFY COMMANDS

```
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
node scripts/serve-dist.mjs &
npm run verify:e2e
npm run verify:fit && npm run verify:mobile && npm run verify:perf-runtime && npm run verify:tracking && npm run verify:memstats
# each shard on its own: run one line per shard defined in scripts/ci-shards.mjs
node scripts/run-shard.mjs 1
node scripts/run-shard.mjs 2
node scripts/run-shard.mjs 3
node scripts/run-shard.mjs 4
node scripts/run-shard.mjs 5
git grep -n "message" -- api
```

**After merge, on the live domain** (Claude checks these; always GET, never `curl -I`):

- `/api/coingecko?path=coins/bitcoin/ohlc&vs_currency=usd&days=30` → 400. Each of the five named queries → 200.
- `curl -s -X POST -o /dev/null -w '%{http_code}' https://xmr.irish/api/markets` → 405.
- `/api/feeds?src=commits&foo=1` → 400. `/api/feeds?src=commits` → 200 from the ledger.
- `/api/xmr/mining/pools` twice inside a minute → the second answer is a cache HIT or reports the same tip.
- Home and Markets render prices, charts and tickers as before (checked in a browser).
- The merge's CI run on `main` shows the shards and `hardening gates` green.

## 7 · REPORT

status: done
archived-closed: 2026-12-15
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/240
commits: d8075e9, 40167d1 (M11 stamp, SITE_PR = 240), 2e6b274 (fix round 1), d015378 (fix round 2); merged into main as aa4a489 (aa4a4892d707255441ef6045ff80f211406968f9)
CI: https://github.com/aqua-019/satoshis-vision-v1/actions/runs/49614355429 on d015378 — typecheck + build + offline gates, hardening shard 1–5, and hardening gates: all success.
Independent verification (Claude, 2026-12-15, Linux, Node 22.23.5 + Chromium 158):
  - d8075e9: typecheck, build, verify:static 26/26, verify:bundle 31/31 (raises match Aqua's ruling exactly), all 10 api tests and the 6 offline gates pass. The preview probe on 40167d1 found the class (b) STOP: every path-style /api/xmr call returned 400 (fix round 1).
  - 2e6b274: the 10 new rewrite-echo cases pass, and 8 of them fail against the pre-fix api/xmr.js, so the test catches the bug. Preview: /api/xmr tip, mempool, fees, network, blocks?limit=100, block/<height>, network/hashrate?range=1d and mining/pools (second call HIT) → 200; /api/xmr/tip?rogue=1 and /api/xmr/mempool?page=1 → 400.
  - d015378: the ci.yml change is only the job-level `defaults.run.working-directory: .` override in `hardening gates`.
Production verification (Claude, 2026-12-15, about 18:35 UTC; main's tree == d015378's tree):
  - The label reads `v6 · #240`.
  - /api/xmr: tip, mempool, fees, network, blocks?limit=100, block/3828640, network/hashrate?range=1d, mining/pools → 200; mining/pools served HIT on two calls; tip?rogue=1 and mempool?page=1 → 400.
  - CoinGecko: the bitcoin ohlc query → 400; the five named queries → 200.
  - /api/feeds?src=commits&foo=1 → 400; /api/feeds?src=commits → 200 (source "ledger"); /api/markets and /api/nodes → 200; POST /api/markets → 405; OPTIONS /api/markets → 200.
base SHA: abef6066109b5c9b1a1e95786dbb1fa01c38c18f
node version(s): v22.24.0 (typecheck, build, verify:static 26/26, verify:bundle, all 10 api/_tests, all 6 offline app gates, all 5 browser shards w/ Playwright Chromium 148) + v24.13.0 (all 10 api/_tests)
re-audit table (item → before / here / verified, file:line):
  - X3 named queries → open before → done-here: `api/coingecko.js:26-143` (`NAMED_QUERIES` table of exact 5 client queries, canonical key order, duplicate-key rejection via `api/_query.js`, `400 { error: "unsupported query" }` echoing no input); verified in `api/_tests/verify-markets.mjs`
  - 405 on non-GET / OPTIONS 200 empty → partly done-before (`api/xmr.js:1707-1708`, `api/status.js:127-128`, `api/nodes.js:312-319`) → done-here for the four remaining public handlers: `api/coingecko.js:151-158`, `api/markets.js:591-597`, `api/feeds.js:530-539`, `api/releases.js:84-93` (`api/cron/releases.js` method handling untouched per §3.2); verified across all 7 handlers in `api/_tests/verify-cors.mjs` (25/0)
  - 400 on unknown query keys → open before → done-here via shared `api/_query.js` (`hasUnknownKey`, `hasDuplicateKeys`, `collectSingleParams`): `api/coingecko.js:160`, `api/markets.js:599`, `api/feeds.js:542,552`, `api/releases.js:96`, `api/status.js:129`, `api/nodes.js:322`, `api/xmr.js:1710,1724` (keeps `_p` rewrite key + per-subroute allowlist); verified per endpoint in `verify-markets.mjs`, `verify-feeds.mjs`, `verify-releases-pipe.mjs`, `verify-status.mjs`, `verify-nodes.mjs`, `verify-tx-parse.mjs`
  - Fixed error strings → open before → done-here across `api/coingecko.js`, `api/markets.js`, `api/feeds.js`, `api/releases.js`, `api/xmr.js`, `api/cron/releases.js`; `git grep -n "message" -- api` audited (zero exception `.message`, `hint`, or `detail` reaches any response body); verified by thrown-error tests in `verify-markets.mjs`, `verify-feeds.mjs`, `verify-releases-pipe.mjs`
  - Degraded 200 (`status: "unavailable"`, `Cache-Control: s-maxage=30`) → open before → done-here in `api/coingecko.js:145-147`, `api/markets.js:578-585,627`, `api/feeds.js:560-700` + all 5 client readers updated and fixture-tested (see below)
  - mining/pools module-scope cache → open before → done-here in `api/xmr.js:29-40,1566-1660` (`poolsCache` keyed on tip height, `POOLS_CACHE_TTL_MS = 300_000`, never caches failed/partial results, degraded `s-maxage=30` on empty); verified in `api/_tests/verify-tx-parse.mjs` (0 RPC calls on warm hit, invalidation on height/TTL, non-caching of null tip / partial headers / failed sample)
  - CORS dropped → done-before (#221) → verified + extended `api/_tests/verify-cors.mjs` (25/0) to all 7 public handlers and 12 `api/**/*.js` files
  - https-only feed links → open before → done-here in `api/feeds.js:82-90` (`isHttpsUrl` enforced in `parseAtom:152`, `mapIssues:216`, `mapPulls:322`, `mapLedgerCommits:380`, `getXPosts:518`, dropping non-`https:` items); verified in `api/_tests/verify-feeds.mjs`
  - Own-property X handle lookup → open before → done-here in `api/feeds.js:77-80,665` (null-prototype `X_HANDLES` + `Object.hasOwn`); verified against `constructor`/`toString`/`__proto__` in `api/_tests/verify-feeds.mjs`
  - CI hardening shards → open before (run 49558857800: 35m2s single job) → done-here in `app/scripts/ci-shards.mjs`, `app/scripts/run-shard.mjs`, `app/verify-shards.mjs`, `app/package.json` (`verify:static` 25 → 26), `.github/workflows/ci.yml` (`build` untouched, 5-way `verify_shard` matrix + summary job named `hardening gates` with `if: always()`); verified locally (`verify-shards` 24/0 + all 5 shards run)
the client's query list as re-grepped:
  - CoinGecko (exact 5, zero others in `app/src/`):
    1. `app/src/data/xmrirish-feed.ts:96` — `/api/coingecko?path=simple/price&ids=monero,bitcoin&vs_currencies=usd&include_24hr_change=true`
    2. `app/src/data/useMarketHistory.ts:427` — `/api/coingecko?path=coins/monero/ohlc&vs_currency=usd&days=30`
    3. `app/src/data/useMarketHistory.ts:439` — `/api/coingecko?path=coins/monero/market_chart&vs_currency=usd&days=90|365`
    4. `app/src/data/useMarketHistory.ts:439` — `/api/coingecko?path=coins/monero/market_chart&vs_currency=btc&days=90|365`
    5. `app/src/data/useTickers.ts:111` — `/api/coingecko?path=coins/monero/tickers`
  - Other `/api/*` call sites in `app/src/`: `/api/status` (no params), `/api/nodes` (no params), `/api/releases?src=ledger`, `/api/markets?days=7|30|90|365`, `/api/feeds` (`src=ghrepo&repo=`, `src=mrl&n=`, `src=getmonero&n=`, `src=pulls&n=`), `/api/xmr/{mempool,fees,tip,network}`, `/api/xmr/blocks?limit=100`, `/api/xmr/tx/:id`, `/api/xmr/block/:ref`, `/api/xmr/decoys/:id`, `/api/xmr/network/difficulty?range=1d`
deps added: none
deviations from spec:
  - `api/releases.js`: on unknown `src`, `note` is now fixed (`"unknown src"`) and store errors return fixed `"the store did not answer usefully"` (dropping `hit.detail`), while keeping `source: src` in the 400 body because `api/_tests/verify-releases-pipe.mjs:165` explicitly gates `bad.json?.source === 'getmonero'` (outside §4's allowed assertion changes).
  - `api/feeds.js`: https-only filtering drops non-`https:` items across all live serving paths (`parseAtom`, `mapIssues`, `mapPulls`, `mapLedgerCommits`, `getXPosts`) because `app/src/pages/future/cards.tsx:216,240` keys and renders `<a href={p.url}>` directly on `p.url`; legacy unused `feeds.mapCommits` was left untouched so `api/_tests/verify-releases-pipe.mjs:291` fixture parity with `api/_releases-core.js` (`html_url: 'u3'`) stays green.
scope sweep: 30 files touched/added (0 CR bytes everywhere): `api/_query.js`, `api/coingecko.js`, `api/markets.js`, `api/feeds.js`, `api/releases.js`, `api/cron/releases.js`, `api/status.js`, `api/nodes.js`, `api/xmr.js`, `app/src/data/map.ts`, `app/src/data/xmrirish-feed.ts`, `app/src/data/useMarketHistory.ts`, `app/src/data/useTickers.ts`, `app/src/data/useCachedFeed.ts`, `app/scripts/ci-shards.mjs`, `app/scripts/run-shard.mjs`, `app/verify-shards.mjs`, `app/verify-bundle.mjs`, `app/package.json`, `.github/workflows/ci.yml`, `api/_tests/verify-cors.mjs`, `api/_tests/verify-markets.mjs`, `api/_tests/verify-feeds.mjs`, `api/_tests/verify-releases-pipe.mjs`, `api/_tests/verify-status.mjs`, `api/_tests/verify-nodes.mjs`, `api/_tests/verify-tx-parse.mjs`, `app/verify-stale.mjs`, `app/verify-feedcache.mjs`, `handoffs/HANDOFF-XMRIRISH-20261215-14.md`. Confirmed untouched on initial commit: `app/src/data/siteVersion.ts` (`SITE_PR = 238`), `handoffs/LOG.md`, `CLAUDE.md`, `app/src/design/VisualContext.tsx`.
changed gate assertions (before → after):
  - `api/_tests/verify-cors.mjs`: OPTIONS/405 checks on 3 handlers (`status`, `nodes`, `xmr`) → all 7 public handlers (`status`, `nodes`, `xmr`, `feeds`, `releases`, `coingecko`, `markets`) with 0 upstream calls and 0 CORS headers (`17/0` → `25/0`).
  - `api/_tests/verify-markets.mjs`: CoinGecko regex allowlist & arbitrary coin acceptance → exact 5 `NAMED_QUERIES`, canonical key order, duplicate rejection, non-Monero / extra-param / wrong-value 400 (`{ error: "unsupported query" }` / `"unknown parameter"`) with 0 fetches; total outage 502 → degraded 200 (`status: "unavailable"`, `s-maxage=30`, zero `err.message`/`detail` leaked).
  - `api/_tests/verify-feeds.mjs`: added OPTIONS/405, unknown query key 400 (0 fetches), prototype-chain X handle rejection (`constructor`/`toString`/`__proto__`), `isHttpsUrl` dropping `http:`/`javascript:`/`data:` links across Atom/MRL/pulls/commits/X, degraded 200 (`status: "unavailable"`, `s-maxage=30`) on upstream failure / unconfigured X token (was 5xx/501), and fixed error strings (no `err.message`/`hint`).
  - `api/_tests/verify-releases-pipe.mjs`: store-error note expecting `hit.detail` → fixed `"the store did not answer usefully"` with zero exception message leaked; added OPTIONS/405 and unknown query key 400 (`83/0`).
  - `api/_tests/verify-status.mjs`, `api/_tests/verify-nodes.mjs`, `api/_tests/verify-tx-parse.mjs`: added unknown query key 400 (0 fetches), `_p` sub-route preservation & fixed 404, and `handlePools` module-scope tip-height 300 s cache tests (`33/6/0`, `103/12/1/0`, all checks passed).
  - `app/verify-stale.mjs`, `app/verify-feedcache.mjs`: added degraded-200 fixture tests for all 5 client reader modules (all passed).
  - `app/package.json`: `verify:static` 25 → 26 gates, appending `&& node verify-shards.mjs` (`24/0` including 5 planted negative controls).
degraded-200 readers changed (file:line → test):
  - `app/src/data/map.ts:334` (`parseSpotMarket`) + `app/src/data/xmrirish-feed.ts:302` (`marketTick`) → `app/verify-feedcache.mjs` §8 (`parseSpotMarket` rejects `{ status: "unavailable", monero: { usd: 0 } }` and `usd: 0`, accepts live spot)
  - `app/src/data/useMarketHistory.ts:403` (`unwrapCgBody` in `getJson:413`) → `app/verify-stale.mjs` §11 (`unwrapCgBody` throws on `{ status: "unavailable" }`, passes valid OHLC/chart)
  - `app/src/data/useMarketHistory.ts:586` (`unwrapMarketsEnvelope` in `getMarketsJson:597`) → `app/verify-stale.mjs` §11 (`unwrapMarketsEnvelope` throws on degraded-200 envelope and null, passes live envelope)
  - `app/src/data/useTickers.ts:85` (`parseTickersResponse` in `useTickers:113`) → `app/verify-feedcache.mjs` §8 (`parseTickersResponse` rejects `{ status: "unavailable", tickers: [] }` and empty list, accepts live tickers)
  - `app/src/data/useCachedFeed.ts:167,180` (`parseRepoPulseResponse` in `useRepoPulse:221`; `parseFeedItemsResponse` in `useMrlIssues:240`, `useMoneroBlog:250`, `useReleaseNotes:394`) → `app/verify-feedcache.mjs` §8 (both reject `{ status: "unavailable" }` even with `items` present, return `null`, never `[]` or `0`)
shard map (shard → gates → local time, Node v22.24.0 + Playwright Chromium 148 on Windows):
  - Shard 1 (CI est. ~397s incl. `verify:static`) → `coldboot-live`, `palette`, `charts`, `memviews`, `glide`, `fit`, `memstats`, `peers`, `superstress`, `explorer`, `mine`, `site`, `terms`, `thesis` (14 gates) → **434.4s (14/14 PASS)**
  - Shard 2 (CI est. ~401s) → `memdetail`, `tor`, `future`, `protocol`, `releases-dom`, `legality`, `tracking`, `contrast`, `roles`, `nojs`, `redirects --live`, `allreal-dom` (12 gates) → **433.3s (11/12 PASS; sole red: `verify-protocol.mjs` 63/1 known Windows 320 px DirectWrite `"⌘ DESIGN"` pill baseline; `run-shard.mjs` emitted `::error::` and completed all 8 remaining gates)**
  - Shard 3 (CI est. ~401s) → `memphone`, `nav`, `shell`, `markets-dom`, `nodes-dom`, `ground`, `motion`, `failure` (8 gates) → **464.5s (8/8 PASS)**
  - Shard 4 (CI est. ~416s) → `hydrate`, `mobile`, `degraded`, `origins`, `csp-dom`, `discrete`, `govern`, `reduce`, `resilience-dom`, `stream` (10 gates) → **481.8s (8/10 in shard + `verify-hydrate.mjs` passed 29/29 on standalone rerun after 1-off +11.6ms §4b `/operate/superstress` laptop timing overshoot → 9/10 PASS; sole Windows red: `verify-mobile.mjs` 78/2 known Windows 320 px DirectWrite `"⌘ DESIGN"` pill baseline)**
  - Shard 5 (CI est. ~409s; uploads `vitals-measurements` from `app/.perf/`) → `coldboot`, `orb`, `tiers-dom`, `cls`, `perf`, `vitals` (6 gates) → **459.4s (4/6 in shard + `verify-orb.mjs` passed 222/222 on standalone rerun after 1-off 55-px topbar capture diff → 5/6 PASS; sole Windows red: `verify-vitals.mjs` 13/6 local laptop CPU timing `cpu probe 219–232 ms`; `app/.perf/vitals.json` written and 0 `.perf` files in `app/dist/`)**
CI wall-clock: run 49558857800 (one job) 35m2s → run 49611415392 on 2e6b274: 9m50s (build 0:50; shards 7:37 / 8:24 / 8:32 / 8:49 / 8:10, all green; the summary job failed to start, fixed in round 2) → run 49614355429 on d015378: 9m22s, all 7 checks green.
bundle before/after (`abef606` → current build, Node v22.24.0; `verify-bundle.mjs` 31/31 PASS with Aqua-approved raises):
  - `eagerJsRaw`: `268,088` → `268,445` (+357 B, ≤ `280,000` PASS) — `VisualContext.tsx:37` pulls `useMarketHistory.ts` into `assets/index-*.js` alongside `map.ts`, so `parseSpotMarket` + `unwrapCgBody` + `unwrapMarketsEnvelope` landed in the eager entry (+126 B gzip across all 17 routes)
  - `eagerJsGz`: `90,434` → `90,560` (+126 B, ≤ `96,000` PASS)
  - `cssGz`: `21,374` → `21,374` (0 B, ≤ `21,700` PASS)
  - `lazyJsRaw`: `1,066,822` → `1,067,051` (+229 B; raised `1,067,000` → `1,067,250`, `-14 (V7-00b degraded-200 readers)`)
  - `totalJsRaw`: `1,334,910` → `1,335,496` (+586 B; raised `1,335,000` → `1,335,750` per Aqua ruling, `-14 (V7-00b degraded-200 readers)`)
  - Per-route gzip ceilings raised (+250 B each, all `< 250 B` over, `-14 (V7-00b degraded-200 readers)`):
    - `/live/markets/thesis`: `97,274` (raised `97,250` → `97,500`)
    - `/learn/sim`: `94,284` (raised `94,250` → `94,500`)
    - `/monero`: `115,794` (raised `115,750` → `116,000`)
    - `/future`: `115,015` (raised `115,000` → `115,250`)
    - `/future/protocol`: `109,867` (raised `109,750` → `110,000`)
    - `/operate/peers`: `109,026` (raised `109,000` → `109,250`)
    - `/about/sources`: `99,086` (raised `99,000` → `99,250`)
  - Chunk count: `80` (within `76±4`, unchanged)
open questions: none

## 8 · LOOP FEEDBACK

1. **Leaf Lesson (10th sighting — `useMarketHistory.ts` in eager entry):** `useMarketHistory.ts` ships in the eager entry (`assets/index-*.js`) because `app/src/design/VisualContext.tsx:37` imports `safeStore` from it, and `app/src/data/useCachedFeed.ts:30` / `app/src/data/useTickers.ts:12` import its cache helpers (`cacheKey`, `readCache`, `writeCache`, `safeStore`). A follow-up moves those storage/cache helpers to a leaf module (leaving `VisualContext.tsx` and `safeStore` untouched in this PR).
2. **Chunk count margin:** stays at `80` of `76±4` (unchanged from `-12`/`-13`; re-centre on the next new chunk).
3. **Local Windows shard run:** `run-shard.mjs` proved continue-past-red + `::error::` annotations locally; all 5 shards balanced tightly (`433s–482s`, ~7m13s–8m02s each locally).
4. **Fix round 1 (class (b) preview STOP — rewrite `path` echo on `/api/xmr`):** Claude's preview check on `#240` (`40167d1`) caught every path-style chain call (`/api/xmr/tip`, `/api/xmr/mempool`, `/api/xmr/blocks?limit=3`, `/api/xmr/mining/pools`) returning `400 {"error":"unknown parameter"}` while `/api/xmr?_p=tip` returned `200`. Cause: `vercel.json:44` rewrites `/api/xmr/:path*` → `/api/xmr?_p=:path*`, and Vercel also forwards the named `:path*` capture as `path` in the query string alongside `_p` — missed by offline tests (`{ _p }` only) and fixture-based `serve-dist`. Fixed in `api/xmr.js` only by adding `REWRITE_ECHO_KEY = 'path'` (allowed and ignored; routing remains strictly on `_p`) to `XMR_GLOBAL_KEYS` and all 4 per-sub-route key sets (`XMR_PATH_ONLY_KEYS`, `XMR_BLOCKS_KEYS`, `XMR_BLOCK_TXS_KEYS`, `XMR_HISTORY_KEYS`), plus a 10-case Vercel `{ _p, path }` test block in `api/_tests/verify-tx-parse.mjs` (covering scalar/array `path`, raw-URL `?_p=tip&path=tip`, routing isolation on `tx/not-a-txid`, and continued 400 rejection of `rogue` and disallowed per-sub-route keys). `siteVersion.ts` and `handoffs/LOG.md` untouched.
5. **Fix round 2 (CI wiring — `hardening gates` summary job working directory):** On CI run `49611415392` (`2e6b274`, total wall-clock `09:50` vs `35m2s` on `49558857800`), `typecheck + build + offline gates` (`00:50`) and all five `hardening shard 1..5` jobs succeeded (`07:37`, `08:24`, `08:32`, `08:49`, `08:10`), while the checkout-less `verify` (`hardening gates`) summary job failed to start `/usr/bin/bash` in `00:02` because workflow-level `defaults.run.working-directory: app` (`.github/workflows/ci.yml:55`) points to `app/`, which does not exist without a checkout step. Fixed in `.github/workflows/ci.yml` with a job-level `defaults.run.working-directory: .` override directly under `if: always()` in `verify` (keeping job id, exact `hardening gates` name, `needs: [verify_shard]`, `if: always()`, and script unchanged). `verify:static` (`26/26`, `verify-shards` `24/0`) green under Node `v22.24.0`. `siteVersion.ts` and `handoffs/LOG.md` untouched.
6. Offline handler tests can't see Vercel's routing. Vercel passes a rewrite's named parameter (`:path*` in vercel.json) into the query string as `path`, next to `_p`; only the preview probe caught it. From -15 on, Claude checks the pull request's preview before merge.
7. Only a real CI run proves a ci.yml change. The workflow-level `defaults.run.working-directory: app` breaks any job without a checkout, and `verify-shards` can't see that.
8. Pre-existing, not from -14 (production on #238 returned the identical body): /api/xmr/mining/pools reports all 1000 blocks as "Solo/Unknown", and its last_block_height trails the tip (3828631 vs 3828640 at check time). Follow-up: pool identification.
9. The commits feed lags merges until the ledger cron runs (newest was 05ec688 right after the #240 merge). Expected, not a defect.
10. CI annotation: "Node.js 20 is deprecated" on the v4 actions (checkout, setup-node, upload-artifact). Follow-up: bump them.
11. Follow-up (#49 on the roadmap): move `safeStore` to a leaf module so `useMarketHistory.ts` leaves the eager entry (item 1's Leaf Lesson).
