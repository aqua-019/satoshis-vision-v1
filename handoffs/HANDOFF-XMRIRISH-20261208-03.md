---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261208-03
branch: fix/restricted-mempool-rpc
status: done
archived: true
written_by: carbon
owner: carbon
---

# HANDOFF — Restricted-RPC mempool hydration, per-endpoint 404 memory, and verified REFERENCE_MAINNET refresh

## 1 · GOAL
On `fix/restricted-mempool-rpc` off `37fa9c4`, `/api/xmr/mempool` (and its `/mempool/recent`, `/mempool/projected`, and `/` consumers) recovers live mempool transactions even when every reachable node runs restricted RPC (`HTTP 404` on `/get_transaction_pool`) by reading txids from JSON `/get_transaction_pool_hashes` and hydrating them via `/get_transactions` (`decode_as_json: true`) in batches of `<= 100` (deriving `blob_size` from `as_hex.length / 2`, leaving `weight` `null` unless the node supplies a finite number, and tracking ages honestly via `FIRST_SEEN` with explicit response provenance rather than inventing timestamps); `rpcHttp` and `fetchPoolJson` (plus `/get_transactions` callers) stop benching whole nodes with `markNodeDown()` on `HTTP 404`, remembering unsupported endpoints per `(node, endpoint)` instead while timeouts, DNS/TLS/socket failures, and `5xx` still mark nodes down; restricted/404 pool nodes are exposed in `restricted_pool_nodes` alongside `empty_pool_nodes` under the same public-host-only redaction rule; and `REFERENCE_MAINNET` replaces the three dead/self-signed hosts plus burst-flaky `hashvault` with the six `iad1`-verified nodes across all four pinning files (`api/_nodes.js`, `api/_tests/verify-nodehealth.mjs`, `api/_tests/verify-tx-parse.mjs`, `app/verify-fixtures.mjs`).

## 2 · CONTEXT
- Base commit on `main`: `37fa9c4` (merge of PR `#218`, docs-only write-back for `#217`).
- Carry-over from `HANDOFF-XMRIRISH-20261208-02.md` §8: live production probing on `v6 · #217` showed `/api/xmr/mempool` returning `tx_count: 0`, `bytes_total > 0`, `empty_pool_nodes: []` because restricted nodes return `HTTP 404` on `/get_transaction_pool` (which `fetchPoolJson` treated as a full transport failure via `markNodeDown()`), compounded by dead/self-signed default nodes in `REFERENCE_MAINNET`.
- `SITE_PR` stays at `217` in this local commit (`handoffs/LOG.md` has `logMax = 217`; PR `#218` was docs-only, so this PR will be `#219` — `SITE_PR` and `handoffs/LOG.md` bump together once GitHub confirms `#219`, matching the M11 / `#217` pattern).
- Relevant files:
  - `api/xmr.js` (per-endpoint 404 memory, restricted-RPC pool hydration path, `restricted_pool_nodes`, provenance fields, `weight` preservation)
  - `api/_nodes.js` (approved 6-host `REFERENCE_MAINNET`)
  - `api/_tests/verify-nodehealth.mjs` (pinned default cascade order)
  - `api/_tests/verify-tx-parse.mjs` (updated public-host fixtures + two-polarity unit tests for 404 memory, restricted hydration batching `<= 100`, `blob_size`/`weight`/`FIRST_SEEN` provenance, and redaction)
  - `app/verify-fixtures.mjs` (`STATUS_FIXTURE.cascade.referenceHosts` parity)

### Probe Evidence — `2026-12-08` (Vercel `iad1`, Node `v24.22.3`, 2 independent readings)
- **Run 1 (`2026-12-08T20:00:02Z`, `iad1`):** tip `3823627`, pool = `75` txs / `154,443` B
- **Run 2 (`2026-12-08T20:00:41Z`, `iad1`):** tip `3823627`, pool = `88` txs / `220,122` B
- Every reachable host answered **JSON** on `/get_transaction_pool_hashes` (`{ status: "OK", tx_hashes: [...] }`) and returned `as_hex` + `as_json` with `received_timestamp: 0` and no `weight` field (`weight: null`) on `/get_transactions` (`decode_as_json: true`). Because 100% of reachable hosts answered JSON on `/get_transaction_pool_hashes`, no binary epee `.bin` parser is required.
- Note on population data source: `api/_fixtures/monerofail-health.json` is an 18-host synthetic unit-test fixture; candidates below were drawn from live `https://monero.fail/health.json` (1,055 clearnet entries, the census `api/nodes.js` reads) and verified with two readings from Vercel `iad1`.

#### Current 6 `REFERENCE_MAINNET` hosts (probed `2026-12-08`)

| Host | `monero.fail` | Pool route | Run 1 (`iad1`, `20:00:02Z`) | Run 2 (`iad1`, `20:00:41Z`) | Local probe | Decision |
|---|---|---|---|---|---|---|
| `http://node.moneroworld.com:18089` | Absent | Dead | `EBUSY` all 4 (`105–113ms`) | `EBUSY` all 4 (`110–121ms`) | `ENOTFOUND` | **Removed** |
| `http://nodes.hashvault.pro:18081` | `21/26` | Hashes-only (`404` / resets) | `info ECONNRESET`, `pool 404 (423ms)`, `hashes 200 [75] (315ms)`, `stats 200 (422ms)`, `hydrate UND_ERR_SOCKET` | `info 200 (404ms)`, `pool UND_ERR_SOCKET`, `hashes 200 [88] (419ms)`, `stats 200 (455ms)`, `hydrate 200 (126ms)` | Timeout | **Replaced** (`node.chaoswg.dev`) |
| `http://node.community.rino.io:18081` | Absent | Dead | `EBUSY` all 4 (`173–176ms`) | `EBUSY` all 4 (`218–221ms`) | `ENOTFOUND` | **Removed** |
| `http://opennode.xmr-tw.org:18089` | `21/21` | **Direct `/get_transaction_pool` (`200`)** + hashes (`200`) | `info 200 (224ms)`, `pool 200 [75] (283ms)`, `hashes 200 (248ms)`, `stats 200 (246ms)`, `hydrate 200 (13ms)` | `info 200 (330ms)`, `pool 200 [88] (345ms)`, `hashes 200 (287ms)`, `stats 200 (292ms)`, `hydrate 200 (30ms)` | Timeout | **Kept (slot 1)** |
| `https://node.sethforprivacy.com:18089` | Absent (`http://` `21/63`) | Broken TLS | `DEPTH_ZERO_SELF_SIGNED_CERT` all 4 (`362–411ms`) | `DEPTH_ZERO_SELF_SIGNED_CERT` all 4 (`304–347ms`) | Self-signed cert | **Removed** |
| `https://xmr-node.cakewallet.com:18081` | `21/21` | Hashes-only (`pool 404`, JSON hashes `200`) | `info 200 (426ms)`, `pool 404 (424ms)`, `hashes 200 [75] (453ms)`, `stats 200 (452ms)`, `hydrate 200 (23ms)` | `info 200 (1199ms)`, `pool 404 (379ms)`, `hashes 200 [88] (1200ms)`, `stats 200 (366ms)`, `hydrate 200 (68ms)` | `pool 404`, `hashes 200` | **Kept (slot 2)** |

#### Probed `monero.fail` clearnet candidates (`2026-12-08`, `iad1`)

| Candidate | `monero.fail` | Pool route | Run 1 (`iad1`, `20:00:02Z`) | Run 2 (`iad1`, `20:00:41Z`) | Selection |
|---|---|---|---|---|---|
| `https://mainnet.xmr.kernal.eu:18089` | `21/21` | Hashes-only (`pool 404`, JSON hashes `200`) | `info 200 (713ms)`, `pool 404 (707ms)`, `hashes 200 [75] (711ms)`, `stats 200 (706ms)`, `hydrate 200 (215ms)` | `info 200 (813ms)`, `pool 404 (810ms)`, `hashes 200 [88] (800ms)`, `stats 200 (803ms)`, `hydrate 200 (231ms)` | **Selected (slot 3)** |
| `https://xmr.privacygateway.io` | `21/21` | **Direct `/get_transaction_pool` (`200`)** + hashes (`200`) | `info 200 (1234ms)`, `pool 200 [75] (1223ms)`, `hashes 200 (1181ms)`, `stats 200 (1220ms)`, `hydrate 200 (222ms)` | `info 200 (1382ms)`, `pool 200 [88] (1461ms)`, `hashes 200 (1375ms)`, `stats 200 (1374ms)`, `hydrate 200 (186ms)` | **Selected (slot 4)** |
| `https://anstee.dev:18081` | `21/21` | **Direct `/get_transaction_pool` (`200`)** + hashes (`200`) | `info 200 (1212ms)`, `pool 200 [75] (1301ms)`, `hashes 200 (1210ms)`, `stats 200 (1213ms)`, `hydrate 200 (171ms)` | `info 200 (1250ms)`, `pool 200 [88] (1338ms)`, `hashes 200 (1248ms)`, `stats 200 (1246ms)`, `hydrate 200 (173ms)` | **Selected (slot 5)** |
| `https://node.chaoswg.dev` | `21/21` | Hashes-only (`pool 404`, JSON hashes `200`) | `info 200 (911ms)`, `pool 404 (890ms)`, `hashes 200 [75] (918ms)`, `stats 200 (922ms)`, `hydrate 200 (141ms)` | `info 200 (980ms)`, `pool 404 (1002ms)`, `hashes 200 [88] (1008ms)`, `stats 200 (987ms)`, `hydrate 200 (141ms)` | **Selected (slot 6)** |
| `https://xmr.carlslab.de` | `21/21` | Hashes-only (`pool 404`, JSON hashes `200`) | `info 200 (933ms)`, `pool 404 (947ms)`, `hashes 200 [75] (952ms)`, `stats 200 (937ms)`, `hydrate 200 (216ms)` | `info 200 (1049ms)`, `pool 404 (1044ms)`, `hashes 200 [88] (1026ms)`, `stats 200 (1034ms)`, `hydrate 200 (222ms)` | Runner-up |
| `https://node3.monerodevs.org:18089` | `17/17` | Hashes-only (`pool 404`, JSON hashes `200`) | `info 200 (1240ms)`, `pool 404 (1294ms)`, `hashes 200 [75] (1196ms)`, `stats 200 (1231ms)`, `hydrate 200 (206ms)` | `info 200 (684ms)`, `pool 404 (675ms)`, `hashes 200 [88] (680ms)`, `stats 200 (631ms)`, `hydrate 200 (203ms)` | Runner-up |
| `https://xmr-au-1.cryptovps.io` | `21/21` | **Direct `/get_transaction_pool` (`200`)** + hashes (`200`) | `info 200 (1857ms)`, `pool 200 [75] (1897ms)`, `hashes 200 (1891ms)`, `stats 200 (1846ms)`, `hydrate 200 (227ms)` | `info 200 (2188ms)`, `pool 200 [88] (2195ms)`, `hashes 200 (2193ms)`, `stats 200 (2187ms)`, `hydrate 200 (550ms)` | Runner-up (slower, AU) |
| `https://xmr.sy.st` | `17/17` | **Direct `/get_transaction_pool` (`200`)** + hashes (`200`) | `info 200 (1902ms)`, `pool 200 [75] (2028ms)`, `hashes 200 (1870ms)`, `stats 200 (1904ms)`, `hydrate 200 (315ms)` | `info 200 (1955ms)`, `pool 200 [88] (2076ms)`, `hashes 200 (1957ms)`, `stats 200 (1957ms)`, `hydrate 200 (334ms)` | Runner-up (slower) |
| `https://node2.monerodevs.org:18089` | `17/17` | Hashes-only (`pool 404`) + unstable `stats` | `info 200 (666ms)`, `pool 404 (654ms)`, `hashes 200 (660ms)`, `stats ECONNRESET`, `hydrate 200 (1005ms)` | `info 200 (598ms)`, `pool 404 (608ms)`, `hashes 200 (589ms)`, `stats ECONNRESET`, `hydrate 200 (1113ms)` | Rejected (`stats` reset 2/2) |
| `http://node.sethforprivacy.com:18089` | `21/63` | Hashes-only / unstable | `info ECONNRESET`, `pool 404 (411ms)`, `hashes UND_ERR_SOCKET`, `stats ECONNRESET` | `info 200 (347ms)`, `pool/hashes/stats ECONNRESET` | Rejected (resets 2/2) |

#### Approved `REFERENCE_MAINNET` final order (6 hosts: 3 direct-pool + 3 hashes-only)
1. `http://opennode.xmr-tw.org:18089`
2. `https://xmr-node.cakewallet.com:18081`
3. `https://mainnet.xmr.kernal.eu:18089`
4. `https://xmr.privacygateway.io`
5. `https://anstee.dev:18081`
6. `https://node.chaoswg.dev`

## 3 · SCOPE
IN:
- **Restricted-RPC pool path (`api/xmr.js`):** When `/get_transaction_pool` returns `HTTP 404` (or all direct-pool candidates fail/are known-404), fetch txids via JSON `/get_transaction_pool_hashes`, hydrate them with `/get_transactions` (`decode_as_json: true`) in chunks of `<= 100` (`TX_BATCH_SIZE = 100`), skip any entry with `in_pool === false` (mined between the two calls), derive `blob_size` via `txSizeFromEntry(raw)` (`as_hex.length / 2`), leave `weight: null` unless the node provides a finite numeric `weight`, keep `receive_time: 0` so `FIRST_SEEN` provides honest site-observed arrival bounds, emit zero `"amount"` keys, and publish explicit provenance (`pool_source: 'pool' | 'hashes+txs' | null`, `receive_time_source: 'node' | 'first_seen' | null`).
- **Per-`(node, endpoint)` 404 memory (`api/xmr.js`):** In `rpcHttp`, `fetchPoolJson`, and `/get_transactions` callers (`handleTx`, `decoys/`), treat `HTTP 404` as "endpoint unsupported on this node" — record `(node, endpoint)` in warm-Lambda `UNSUPPORTED_ENDPOINTS` (with cooldown expiry so nodes are never permanently dropped) and call `markNodeUp(node)` rather than `markNodeDown(node)`. Timeouts, DNS/TLS/socket failures, and `5xx` (or other non-404 `!res.ok`) continue to call `markNodeDown(node)`.
- **Restricted/404 reporting (`api/xmr.js`):** Expose `restricted_pool_nodes` alongside `empty_pool_nodes` in `/api/xmr/mempool` using the exact same `safeNodeLabel` redaction rule (public `REFERENCE_MAINNET` hosts shown as `host:port` or `hostname`, env-supplied operator hosts redacted to `'configured-node'`).
- **Approved `REFERENCE_MAINNET` refresh (4 pinning files):** Update `api/_nodes.js`, `api/_tests/verify-nodehealth.mjs`, `api/_tests/verify-tx-parse.mjs`, and `app/verify-fixtures.mjs` in the same commit with the approved 6-host order above.
- **Two-polarity offline tests (`api/_tests/verify-tx-parse.mjs`):** Verify 404 per-endpoint memory (no `markNodeDown` on 404; `5xx`/timeout/DNS still call `markNodeDown`), `restricted_pool_nodes` public display & private-host redaction, restricted-RPC JSON `/get_transaction_pool_hashes` + batched `<= 100` `/get_transactions` hydration (>100 txids split across chunks, `blob_size = as_hex.length / 2`, `weight === null` when omitted and numeric when supplied, `receive_time === 0` + `FIRST_SEEN` sighting + `pool_source: 'hashes+txs'` / `receive_time_source: 'first_seen'`, `in_pool: false` filtered, zero `"amount"` keys), warm-Lambda skip of known-404 nodes, and empty-hashes vs non-empty-stats preservation of `FIRST_SEEN`.

OUT (non-goals):
- Any commit directly to `main`.
- Pushing to `origin` before explicit go-ahead.
- Binary epee `.bin` parser (every reachable node probed on `iad1` answered JSON `/get_transaction_pool_hashes`).
- Any edits to `app/src/` runtime code, `app/src/data/siteVersion.ts` (stays at `SITE_PR = 217` until PR opens), `app/verify-bundle.mjs`, `handoffs/LOG.md`, or `.github/workflows/ci.yml`.
- Creating any Vercel deployment without prior approval.

## 4 · CONSTRAINTS
- Stack: React 18 · Vite 5 · TypeScript strict · Node 22 · CommonJS `api/xmr.js` & `api/_nodes.js`.
- New dependencies: none (`app/package.json` and `app/package-lock.json` untouched).
- Privacy & truth invariants: never emit an `"amount"` key in tx JSON; never leak `MONERO_PRIMARY_NODE` / `MONERO_REFERENCE_MAINNET` hostnames in public JSON or logs; never fabricate `receive_time`, `weight`, or `blob_size`.
- Do not touch: `main`, `app/src/`, `app/verify-bundle.mjs`, `app/package.json`, `.github/workflows/ci.yml`, `handoffs/LOG.md`.
- Push policy: stop at the local commit on `fix/restricted-mempool-rpc` and report full counts; push only on explicit go-ahead.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
- [x] `npm run typecheck` exits 0
- [x] `npm run build` exits 0 and prerenders 29 routes
- [x] `npm run verify:bundle` exits 0 (0 B delta; all budgets untouched) and `npm run verify:report` exits 0
- [x] All offline gates exit 0: `verify-tiers.mjs`, `verify-cbpending.mjs`, all 8 `../api/_tests/verify-*.mjs` suites (including updated `verify-nodehealth.mjs`, `verify-status.mjs`, and expanded `verify-tx-parse.mjs`), `verify-stale.mjs`, `verify-confirmations.mjs`, `verify-txdetail.mjs`, `verify-feedcache.mjs`
- [x] `npm run verify:static` (all 22 static gates) exits 0
- [x] Two-polarity restricted-RPC pool hydration verified offline in `api/_tests/verify-tx-parse.mjs`: `404` on `/get_transaction_pool` hydrates via `/get_transaction_pool_hashes` + `<= 100`-chunk `/get_transactions` (`decode_as_json: true`), derives `blob_size` from `as_hex.length / 2`, leaves `weight: null` unless provided, uses `FIRST_SEEN` with explicit `pool_source` / `receive_time_source` provenance, emits zero `"amount"` keys
- [x] Two-polarity per-endpoint 404 memory verified offline in `api/_tests/verify-tx-parse.mjs`: `404` in `rpcHttp` and `fetchPoolJson` never calls `markNodeDown()`, remembers `(node, endpoint)` without benching other endpoints, surfaces public-only `restricted_pool_nodes` with private-host redaction; `5xx` and transport errors still call `markNodeDown()`
- [x] All 4 pinning files (`api/_nodes.js`, `api/_tests/verify-nodehealth.mjs`, `api/_tests/verify-tx-parse.mjs`, `app/verify-fixtures.mjs`) updated consistently to the approved 6-host `REFERENCE_MAINNET` order
- [x] Full 41 `verify:e2e` browser gates + 5 standalone hardening gates (`verify:fit`, `verify:mobile`, `verify:perf-runtime`, `verify:tracking`, `verify:memstats`) run against `scripts/serve-dist.mjs` on Playwright bundled Chromium 148, with all Windows-only failures paired against post-`#218` `main` (`37fa9c4`)
- [x] Committed locally on `fix/restricted-mempool-rpc` with one-line `iad1` probe summary in the commit message, NOT pushed pending go-ahead

## 6 · VERIFY COMMANDS

```bash
cd app
npm run typecheck
npm run build
npm run verify:bundle
npm run verify:report
node verify-tiers.mjs
node verify-cbpending.mjs
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
node verify-stale.mjs && node verify-confirmations.mjs && node verify-txdetail.mjs && node verify-feedcache.mjs
npm run verify:static
node scripts/serve-dist.mjs &
npm run wait-preview
npm run verify:e2e
npm run verify:fit
npm run verify:mobile
npm run verify:perf-runtime
npm run verify:tracking
npm run verify:memstats
```

## 7 · REPORT  — claude code fills this on exit, completely
status: done
archived-closed: 2026-12-09
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/219
commits: 1bf1db5, d811944 (merged into main as c0a0fd9; PR #219 CI Run #353 green on both jobs)
deps added: none (`app/package.json` and `app/package-lock.json` untouched)
deviations from spec:
- No binary epee `.bin` fallback added because 100% of reachable nodes probed on Vercel `iad1` (2026-12-08, 2 readings) answered clean JSON on `/get_transaction_pool_hashes`.
- `SITE_PR` stays at `217` in the local commit (`handoffs/LOG.md` has `logMax = 217`; PR `#218` was docs-only, so this PR will be `#219` — `SITE_PR = 219` and `handoffs/LOG.md` `#219` will land together once GitHub confirms `#219`, matching the M11 / `#217` pattern).
scope sweep: 6 files total (5 modified + this handoff), all strictly inside §3 IN — `api/xmr.js`, `api/_nodes.js`, `api/_tests/verify-nodehealth.mjs`, `api/_tests/verify-tx-parse.mjs`, `app/verify-fixtures.mjs`, `handoffs/HANDOFF-XMRIRISH-20261208-03.md`. Zero edits to `app/src/`, `app/verify-bundle.mjs`, `app/package.json`, `handoffs/LOG.md`, or `.github/workflows/ci.yml` (`dist/assets/index-CAVlYXsn.js` byte-identical to `37fa9c4`).
verification log (exact commands and counts on `fix/restricted-mempool-rpc`, Playwright 1.60 bundled Chromium `148.0.7778.96`):
- Offline/static CI parity (19/19 EXIT 0):
  - `npm run typecheck`: EXIT 0
  - `npm run build`: EXIT 0 (29 routes prerendered: 19 primary + 10 sub-tabs; sitemap.xml + robots.txt generated; 0 B frontend delta vs `37fa9c4`)
  - `npm run verify:bundle`: EXIT 0 (`33 passed · 0 fixtured · 0 skipped · 0 failed`)
  - `npm run verify:report`: EXIT 0
  - `node verify-tiers.mjs`: EXIT 0
  - `node verify-cbpending.mjs`: EXIT 0 (`27 passed · 0 failed`)
  - `node ../api/_tests/verify-feeds.mjs`: EXIT 0
  - `node ../api/_tests/verify-history.mjs`: EXIT 0
  - `node ../api/_tests/verify-markets.mjs`: EXIT 0
  - `node ../api/_tests/verify-nodehealth.mjs`: EXIT 0 (24 assertions passed on new 6-host order)
  - `node ../api/_tests/verify-nodes.mjs`: EXIT 0 (`101 passed · 12 fixtured · 1 skipped · 0 failed`)
  - `node ../api/_tests/verify-releases-pipe.mjs`: EXIT 0 (`79 passed · 0 failed`)
  - `node ../api/_tests/verify-status.mjs`: EXIT 0 (`28 passed · 6 fixtured · 0 failed`)
  - `node ../api/_tests/verify-tx-parse.mjs`: EXIT 0 (106 assertions passed, including 23 new two-polarity tests for per-endpoint 404 memory in `rpcHttp`/`fetchPoolJson`, restricted-RPC `/get_transaction_pool_hashes` + `<= 100`-chunk `/get_transactions` hydration, `blob_size`/`weight`/`FIRST_SEEN` provenance, warm skip, mixed cascade, and private-host redaction)
  - `node verify-stale.mjs`: EXIT 0
  - `node verify-confirmations.mjs`: EXIT 0
  - `node verify-txdetail.mjs`: EXIT 0
  - `node verify-feedcache.mjs`: EXIT 0
  - `npm run verify:static` (all 22 static gates): EXIT 0
- Full 41 `verify:e2e` + 5 standalone browser hardening gates (`46` total, run against `scripts/serve-dist.mjs` on `:4173` using Playwright 1.60 bundled Chromium `148.0.7778.96`):
  - `42/46` EXIT 0 (`verify-coldboot-live` 22/0, `verify-palette` 50/0, `verify-charts`, `verify-memviews`, `verify-memdetail`, `verify-glide`, `verify-memphone` 451/0, `verify-markets-dom`, `verify-nodes-dom` 22/0, `verify-degraded` on Chromium 148, `verify-nojs`, `verify-origins`, `verify-tor`, `verify-future`, `verify-peers` 72/0, `verify-superstress` 90/0, `verify-explorer` 82/0 under Git Bash `sh.exe` + Windows `file://` import hook, `verify-mine` 64/0, `verify-site` 81/0, `verify-terms` 67/0 with Windows `file://` import hook, `verify-thesis` 62/0, `verify-releases-dom` 74/0 on 3/5 runs [paired 3/5 `0.00000` vs 2/5 `0.15190` on both HEAD and `37fa9c4`], `verify-legality` 69/0, `verify-contrast` 32/0, `verify-roles` 72/0, `verify-ground` 43/0, `verify-motion` 25/0, `verify-nav` 129/0, `verify-discrete`, `verify-govern` 50/0, `verify-reduce` 31/0, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls` 20/0, `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-orb` 222/0 [2 skipped], `verify-stream` 17/0, `verify-fit`, `verify-perf`, `verify-tracking` 184/0, `verify-memstats` 80/0).
  - `4/46` Windows-only / machine-calibrated failures, EVERY ONE paired against an isolated worktree build of post-`#218` `main` (`37fa9c4`, byte-identical `index-CAVlYXsn.js`) on Chromium 148:
    - `verify-coldboot.mjs`: HEAD `217 passed · 1 failed` (`390 @10x CPU`) vs BASE `217 passed · 1 failed` (identical).
    - `verify-protocol.mjs`: HEAD `61 passed · 1 failed` (`320: 1 column, 2 elements past the edge`) vs BASE `61 passed · 1 failed` (identical).
    - `verify-mobile.mjs`: HEAD `74 passed · 1 skipped · 2 failed` (320px) vs BASE `74 passed · 1 skipped · 2 failed` (identical).
    - `verify-vitals.mjs` (port-swapped `:4173` ↔ `:4174`): Round 1 (`HEAD :4173` 11/6skip/2fail vs `BASE :4174` 12/4skip/3fail — `/` 3036/401 vs 3804/1156, `/live/mempool` 4408/275 vs 6276/958); Round 2 swapped (`BASE :4173` 15/0skip/4fail vs `HEAD :4174` 16/0skip/3fail — `/` 3280/426 vs 3092/348, `/live/mempool` 4384/246 vs 4288/252 GREEN, `/live/markets` 4860/398 vs 5020/472, `/learn/sim` 5224/356 vs 5264/342). Zero regression across ports.
    - Plus `verify-releases-dom.mjs` §10 intermittent timing race paired across 5 runs on each tree: HEAD 3/5 `74/0` (`CLS 0.00000`) + 2/5 `73/1` (`CLS 0.15190`) vs BASE `37fa9c4` 3/5 `74/0` (`CLS 0.00000`) + 2/5 `73/1` (`CLS 0.15190` / `0.15129`).
- Production verification (post-merge on `c0a0fd9`):
  - Production serves `"v6 · #219"` (`main` `c0a0fd9`).
  - `/api/status`: `primaryConfigured: false`, 6 `referenceHosts` = `opennode.xmr-tw.org:18089`, `xmr-node.cakewallet.com:18081`, `mainnet.xmr.kernal.eu:18089`, `xmr.privacygateway.io`, `anstee.dev:18081`, `node.chaoswg.dev`.
  - `/api/xmr/mempool`: 12/12 samples returned real txs (`tx_count` `98→123`, `0.35–1.35 s`) after merge; 4/4 on `2026-12-09 ~14:37Z` (`tx_count` `37`, `0.1–1.1 s`). Before the fix: `2/8`.
  - Every sample: `pool_source: "pool"`, `receive_time_source: "first_seen"`, `empty_pool_nodes: []`, `restricted_pool_nodes: [xmr-tw, cakewallet, kernal.eu]` (`opennode.xmr-tw.org:18089`, `xmr-node.cakewallet.com:18081`, `mainnet.xmr.kernal.eu:18089`) — `404` is now a per-endpoint cooldown, not a `markNodeDown`.
- Explicitly NOT run locally (superseded by CI Run `#353` and production verification above):
  - `npm ci` (existing clean `node_modules` already installed matching lockfile; `package.json`/`package-lock.json` untouched).
notes for ARCHITECTURE.md patch: none required (`UNSUPPORTED_ENDPOINTS` is warm-Lambda-only like `_nodes.js`, `EMPTY_POOL`, and `FIRST_SEEN`; `restricted_pool_nodes` honors `status.js`'s public-host-only redaction rule).
open questions: none — PR `#219` merged as `c0a0fd9` (`v6 · #219` live and verified on xmr.irish); notes and backlog carried forward in §8 below.

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it
- 2026-12-08: Slot 1 (`http://opennode.xmr-tw.org:18089`) stays plain HTTP for latency (`224–345ms` direct `/get_transaction_pool` from `iad1`, vs `1181–1461ms` for the fastest HTTPS direct-pool node) until `MONERO_PRIMARY_NODE` is set.
- 2026-12-09 (post-merge production verification on `v6 · #219` / `c0a0fd9`):
  - `opennode.xmr-tw.org` served the full pool from `iad1` on `2026-12-08` but `404`s `/get_transaction_pool` on `2026-12-09` (still answers `get_info` and blocks). Volunteer nodes change daily; no code change now — the per-endpoint `404` cooldown handles it.
  - Slot 1 is still plain HTTP. `MONERO_PRIMARY_NODE` (Aqua's decision) fixes speed and integrity.
  - Open: Aqua to delete probe preview `dpl_CqvoUKpgCVCVojJyRvUXMpqmEkP6`.
  - Backlog carried forward: CSP hashes for the 3 inline scripts, CORS origin restriction, desktop reduced-motion double tables, v7 persistent layout route (loading shell, `#pill`).
