---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261214-13
branch: chore/v7-00a-data-hygiene
status: done
archived: true
archived-closed: 2026-12-15
written_by: cowork
owner: neon
---

# HANDOFF — V7-00a: data hygiene and node trust (p5·00 refreshed + X2, X5, X6)

Base: `main` after the -12 write-back merges (`2076aff` is #237). Record the exact SHA in §7, cut `chore/v7-00a-data-hygiene`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261214-13.md`.

**Nothing in this PR is visual.** It ships to production on its own, on `main`, per the V7 roadmap (V7-00a, "`main`, production"). It must not change what any page shows, except that values which are wrong today become honest dashes or real data.

## 1 · GOAL

The data layer is trustworthy and cheap before V7 builds on it. When this is done:

- **Nodes:** HTTPS nodes answer first. A node reporting the wrong network or not being synced is never used. The chain height is cross-checked against a second node.
- **Upstream reads:** every read is bounded end to end, covering the body as well as the headers and with a size cap, and a node counts as healthy only after a valid parse.
- **CoinGecko:** this site stops spending its 10,000-call month at one call per visitor-minute.
- **The commits feed:** `/api/feeds?src=commits` serves real commits, never a silent empty list.
- **Agent tooling:** the two unpinned MCP servers and the parked `relay/` are gone.

## 2 · CONTEXT

**Sources:**

- `claude/prompts/p5-00-data-hygiene.md`, written 2026-11-02 against `63fde66`. Aqua can paste it; its essentials are restated below.
- The November security audit's findings H1, M2 and M3. Its full report is the Claude Doc linked from `claude/SECURITY-AUDIT-2026-11.md`.
- The V7 roadmap's hardening table: X2, X5 and X6 land here.

**Much of p5·00 has already shipped since November.** Re-audit every item against current `main` first, and only change what is still open. Measured on `main` at `43db245` on 2026-12-14. #237 touched no `api/` file, so these still hold; re-check anyway:

| p5·00 / X item | State on `main` 2026-12-14 | Action |
|---|---|---|
| §1 node list: dead hosts out | **Done.** Re-verified on Dec 8 from iad1 (HANDOFF-…-20261208-03). The six are: `http://opennode.xmr-tw.org:18089`, then five HTTPS hosts (cakewallet, kernal, privacygateway, anstee, chaoswg). | X2 work below |
| §2 mempool list via hashes, 404 ≠ node down | **Largely done.** `api/xmr.js` has the hashes + `get_transactions` path (~:530), and its comments (~:80–84, ~:353, ~:502) say 404 never calls `markNodeDown`. Live `/api/xmr/mempool` returned `tx_count` 38 with 38 rows today. | Verify only: null-never-0 on a failed list, and a short cache on degraded answers. Close any gap. |
| §3 CoinGecko budget | **Not done.** Spot is still `s-maxage=60, max-age=30` (`api/coingecko.js` ~:169). Tickers are `s-maxage=120`. `usePolling.ts` `market: 60_000` (:47). History is already 3600. | Do it (§3.3) |
| §4 failure logging | **Not done.** No `console.warn('[node]' …)` or `('[coingecko]' …)` lines exist. | Do it (§3.4) |
| §5 commits feed | **Not done.** `/api/feeds?src=commits` → `items: []` live today. The "DORMANT" block in `api/feeds.js` ~:37–55 is still there. | Do it (§3.5) |
| X2 node trust (audit H1) | **Open.** An `http://` node is still first. `nettype` and `synchronized` are read (`api/xmr.js` ~:1168–1170) but nothing rejects on them. There's no height cross-check. | Do it (§3.1) |
| X5 upstream bounds (audit M2) | **Open.** `clearTimeout` runs before the body is read, at `api/xmr.js` ~:61, :161, :499, :536, :593, :1112 and :1544. `markNodeUp` runs before a valid parse (e.g. ~:67, :1115, :1122, :1547, :1552). There's no size cap. | Do it (§3.2) |
| X6 agent tooling (audit M3, L7) | **Open.** `.mcp.json` runs `npx -y @modelcontextprotocol/server-github` (archived) with a GitHub token, plus `…/server-fetch` (not on npm). `.claude/hooks/session-start.sh` :31–32 pre-fetches both. `relay/` still exists. | Do it (§3.6) |

- **Standing rules:**
  - The site never invents figures: a missing value is "—", never 0.
  - The first render equals the prerender.
  - Run gates under Node 22 as well as the local Node.
  - Bundle headroom is small: read the current numbers.
- **The CoinGecko plan stays free/Demo** (10,000 calls a month, 100 a minute) until V8 (Aqua, 2026-11-22).
- **`MONERO_PRIMARY_NODE` stays unset** (Aqua: own node not before 2027).

## 3 · SCOPE

**IN**

1. **X2 · node trust** (`api/_nodes.js`, `api/xmr.js`):
   - **Order:** HTTPS nodes first; the `http://` host goes last.
     - Keep the Dec 8 verified set unless a node is now dead. Re-probe all six once, the way -03 did, and record the readings in §7.
     - The "DO NOT reorder" comment names `verify-nodehealth.mjs`, `verify-tx-parse.mjs` and `app/verify-fixtures.mjs`. Update them in the same change and say why the order changed, and when.
   - **Reject bad answers:** a `get_info` answer whose `nettype` isn't `mainnet`, or whose `synchronized` is false, makes that node unusable for this request. It's skipped like a transport failure, but it does **not** cold-mark the node for an hour: use a short mark (e.g. 5 min).
   - **Cross-check the height:** when a request reads the chain tip, compare `height` against a second node's `get_info`. Use the next healthy node; one extra call per tip read is acceptable at the existing cache TTLs.
     - If the two differ by more than 2 blocks, prefer the higher height only if that node also passes the checks above. Log one `[node] height-mismatch` line.
     - The response carries no extra field unless one already exists for provenance.
   - **Tests:** unit-test all three paths in `api/_tests/` with fixtures: a wrong-network answer, an unsynced answer, and a height mismatch.
2. **X5 · bounded upstream reads:**
   - For every upstream `fetch` in `api/xmr.js` (each `clearTimeout` site listed in §2) and in `api/coingecko.js`, `api/markets.js`, `api/feeds.js` and `api/nodes.js`, the abort timer covers the **body read and parse**. Clear it after `json()` / `text()` resolves.
   - Cap response size at 2 MB for JSON-RPC and pool reads (larger only where a real response needs it; list any in §7). Read the body as text up to the cap, then parse. Over the cap counts as a transport failure.
   - `markNodeUp` only after the body parsed and has the expected shape.
   - Write one small shared helper (e.g. `boundedJson(res, { maxBytes, signal })`) rather than seven copies. Unit-test it: timeout mid-body, over-cap body, invalid JSON, and valid JSON.
3. **CoinGecko budget** (p5·00 §3):
   - **Spot:** `public, s-maxage=300, stale-while-revalidate=600, max-age=60`.
   - **Tickers:** `public, s-maxage=900, stale-while-revalidate=1800, max-age=120`.
   - Leave history at 3600.
   - **`usePolling.ts`:** `market: 300_000`. Update the comment and any gate asserting 60 s.
   - **`api/markets.js` `backoffDelays()`:** a single retry, `[2000]`. A 429 counts against the minute window. Update the gate asserting its shape.
   - Fix the stale budget comment near the top of `api/coingecko.js`: Demo is 10,000 calls a month at 100 a minute.
4. **Failure logging:** add one compact line per transport failure, per path-unsupported mark and per trust rejection: `console.warn('[node]', host, path, reason)`. Add `console.warn('[coingecko] upstream', status, path)` per upstream 429/5xx. Nothing on success. No query strings, txids or client data in the lines.
5. **Commits feed** (p5·00 §5): `src=commits` reads the release ledger from KV through `api/_releases-core.js`, the same read `/api/releases` uses.
   - **Mapping:** each commit maps to the existing contract `{ v, note, date, sha, url }` with `v = short`, newest first, capped by `n` (default 12).
   - **Versioned subjects:** keep the `vX.Y.Z — note` parser; a subject that parses keeps its parsed `v` and `note`.
   - **When KV is down:** one GitHub call, labelled `source: 'github-fallback'`.
   - **When both fail:** `items: []` with `status: 'unavailable'`. That's a stated absence.
   - **On success:** `source: 'ledger'`, plus the ledger's `polledAt`.
   - Rewrite the DORMANT comment block.
   - **`api/_tests/verify-feeds.mjs` cases:** a 3-commit ledger gives 3 items; KV and GitHub both down gives `unavailable`; a versioned subject is kept.
6. **X6 · agent tooling:**
   - Remove both servers from `.mcp.json`. If that leaves `.mcp.json` empty, delete the file or leave `{ "mcpServers": {} }`, whichever the hooks expect.
   - Remove `session-start.sh` lines :31–32, and `.mcp.json` from its line-9 file list if it's deleted.
   - Delete `relay/` and anything that only exists for it (grep `relay` in CI, scripts, README and `vercel.json`).
   - If CI or a gate references `relay/`, update it, and note that the audit's L7 is closed.
7. **Mempool honesty check** (p5·00 §2, verify only):
   - Confirm that a failed list returns `tx_count: null` / `recent_txs: null` (with `tx_count_reported` from pool stats when known), never 0, and that degraded answers carry a short cache (`s-maxage=1`).
   - If either is missing, add it with a fixture test. If both already hold, record where in §7.

**OUT (non-goals)**

- X3 (named CoinGecko queries) and X4 (API strictness). Those are V7-00b, and they touch the same files after this merges.
- X7 (CSP re-hash). Done in -04/-05; re-hashed later with the boot sequence.
- The `relay` replacement, primary-node wiring, any UI or design change, and any `api/xmr.js` refactor beyond what §3.1/§3.2 need.
- New dependencies.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Ask before any Vercel deployment.
- Probing public nodes is fine at the -03 scale (a few calls each). No load tests.
- Classify reds (a) or (b). Assertion changes are allowed only for the node order, the 60 s → 300 s market poll, the backoff shape and the commits-feed contract. List each in §7. Anything else means STOP.
- **Honesty:** never turn a missing value into 0, and never relabel a model or fallback value as live. `verify-allreal-dom`, `verify-degraded` and `verify-feedstatus` stay green.
- **Bundle:** client change is one constant, so it should be ≈0 B. Raises are pre-approved only if a ceiling fails by under 250 B, rounded up to the next 250 B. Beyond that, STOP.

## 5 · DONE-CRITERIA

- [x] **Re-audit table** in §7: each row of §2 marked done-before / done-here / verified, with file:line.
- [x] **X2:**
  - HTTPS first, `http://` last, with readings from a fresh probe.
  - Wrong-network and unsynced answers rejected with a short mark.
  - Height cross-check, with a `[node] height-mismatch` line.
  - Fixture tests for all three.
  - `/api/status` `referenceHosts` order matches.
- [x] **X5:** `boundedJson` (or equivalent) used at every upstream read. Timeout covers the body; 2 MB cap; `markNodeUp` only after a valid parse. Helper unit tests green.
- [x] **CoinGecko:**
  - spot `s-maxage=300`, tickers `s-maxage=900`, history unchanged
  - client market poll at 300 s
  - backoff `[2000]`
  - budget comment fixed
  - gates updated
- [x] **Logging:** `[node]` and `[coingecko]` lines on failure only, and no client data in them.
- [x] **Commits feed:** a ledger-backed `src=commits` with `source: 'ledger'`, the stated-absence path, and `verify-feeds` cases green.
- [x] **X6:** both MCP servers removed, hook lines gone, `relay/` deleted, no dangling references (`git grep -n relay` reviewed).
- [x] **Mempool honesty:** confirmed or fixed, with file:line.
- [x] **Gates:**
  - `typecheck` · `build` (27 + 404) · `verify:static` · `verify:bundle`
  - all `api/_tests` green
  - full `verify:e2e` + `fit`, `mobile`, `perf-runtime`, `tracking` and `memstats` under Node 22
- [x] §7/§8 filled. ONE local commit. M11 stamp once the PR exists. Shared-memory status updated at the handoff points.

## 6 · VERIFY COMMANDS

```
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
node scripts/serve-dist.mjs &
npm run verify:e2e
npm run verify:fit && npm run verify:mobile && npm run verify:perf-runtime && npm run verify:tracking && npm run verify:memstats
git grep -n "relay" -- . ':!handoffs' ':!docs'
```

**After merge, on the live domain** (Claude checks these too):

- `/api/status` `referenceHosts`: HTTPS first.
- `/api/xmr/mempool` sampled 10× at 6 s spacing: `tx_count > 0` whenever `bytes_total > 0`, or else `null` with `pool_list: 'unavailable'`. Never 0.
- `curl -sI` the spot price twice, 2 min apart: the second is `x-vercel-cache: HIT` or `STALE`.
- `/api/feeds?src=commits`: ≥1 item, `source: 'ledger'`, and the newest `sha` equals `/api/releases` `commits[0].sha`.

## 7 · REPORT

status: done
archived-closed: 2026-12-15
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/238
commits: 37cbcb7, 164e894 (merged into main as f6bcfd7 / f6bcfd7af8f4ec5184a4ed6b2ab2857ca63b581d)
CI: v5 CI on 164e894 — https://github.com/aqua-019/satoshis-vision-v1/actions/runs/49558857800 (typecheck + build + offline gates: success [46s], hardening gates: success [35m2s])
Independent verification (Claude, 2026-12-15, Linux, Node 22.23.5 + Chromium 158): 37cbcb7's tree byte-identical to the verified tree; typecheck, build (27 routes + 404.html), verify:static 25/25, verify:bundle with a 0 B delta; all 10 api/_tests and 6 offline app gates pass; 50/50 browser gates (verify-markets-dom and verify-vitals failed once on timing and passed on re-run; verify-protocol 64/0 and verify-mobile 80/0 on Linux). Preview: /api/coingecko, /api/markets, /api/status, /api/xmr/tip, /api/xmr/mempool, /api/nodes and /api/feeds?src=commits all 200 on Vercel's nodejs24.x runtime.
Production verification (Claude, 2026-12-15, about 14:48 UTC):
  - /api/status referenceHosts: the five HTTPS hosts, then opennode.xmr-tw.org:18089.
  - /api/xmr/mempool, 10 samples at 6 s: tx_count 117–124, equal to tx_count_reported, pool_list "ok", never 0.
  - Spot price: two GETs 5 s apart → MISS, then HIT (age 5 s, then 10 s).
  - /api/feeds?src=commits: source "ledger", 12 items, newest 77f2da8 = /api/releases commits[0].sha.
  - Runtime logs: "[node] <host> /get_transaction_pool unsupported-404" in the specified format, with no query strings or client data.
base SHA: 2076affe1bcc8046d3b2e506ede0af35ee9cb5a0 (2076aff, Merge PR #237 chore/followups-12; merged directly without a separate -12 write-back PR)
node version(s): v22.24.0 (CI parity: typecheck, build, verify:static 25/25, verify:bundle 31/31, all 10 api/_tests, 6 offline app gates, full 50-gate browser suite on Chromium 148) + v24.13.0 (system Node: all 10 api/_tests + verify-tiers)
re-audit table (item → before / here / verified, file:line):
- p5·00 §1 node list (dead hosts out) → done-before (re-verified Dec 8 in -03 / #219) + reordered HTTPS-first here under X2: `api/_nodes.js:31-42`, `api/status.js:91-98,138`, `app/verify-fixtures.mjs:67-75`
- p5·00 §2 mempool list via hashes, 404 ≠ node down, failed-list honesty & degraded cache → hashes+txs & 404 memory done-before (`api/xmr.js:217-278,617-820`); failed-list null-never-0 (`tx_count: null`, `recent_txs: null`, `tx_count_reported`, `pool_list: 'unavailable'`) + degraded `s-maxage=1` done-here: `api/xmr.js:485-491,1007-1111`, tested in `api/_tests/verify-tx-parse.mjs`
- p5·00 §3 CoinGecko budget → done-here: `api/coingecko.js:37-54` (Demo 10,000/mo @ 100/min), `api/coingecko.js:190-196` (spot `s-maxage=300, swr=600, max-age=60`; tickers `s-maxage=900, swr=1800, max-age=120`; history unchanged `3600`), `app/src/data/usePolling.ts:42-49` (`market: 300_000`), `api/markets.js:325-332` (`backoffDelays() => [2000]`)
- p5·00 §4 failure logging → done-here: `api/xmr.js:56-58,100-137,245-251,303-331,644-769,1309-1340,1758-1788` (`console.warn('[node]', host, path, reason)` via `safeNodeLabel`, no query strings/txids/client data, nothing on success) and `api/coingecko.js:142-156`, `api/markets.js:368-386` (`console.warn('[coingecko] upstream', status, cleanPath)` on 429/5xx only, query strings stripped)
- p5·00 §5 commits feed → done-here: `api/feeds.js:37-49,343-364,452-460,536-579` (KV ledger read via `api/_releases-core.js` `storeRead()`, `source: 'ledger'` + `polledAt`, `v = short` with `vX.Y.Z — note` parser preserved, single-call `source: 'github-fallback'` when KV unavailable, HTTP 200 `items: []` + `status: 'unavailable'` + `s-maxage=30` when both fail)
- X2 node trust (audit H1) → done-here: `api/_nodes.js:31-42,57-79` (HTTPS 1–5 first, `http://` last; `markNodeUntrusted` 5-min `UNTRUSTED_COOLDOWN_MS`), `api/xmr.js:62-212` (`validateGetInfo` rejecting wrong `nettype` or `synchronized !== true` with short mark; `getVerifiedTipInfo` height cross-check across next healthy trusted node logging `[node] height-mismatch` on `> 2` block diff and preferring higher validated height)
- X5 upstream bounds (audit M2) → done-here: shared `api/_bounded.js:1-130` (`MAX_UPSTREAM_BYTES = 2 MB`, `boundedText`, `boundedJson`, abort timer covering body read & parse, stream cancellation on cap/timeout), wired into all upstream `fetch` sites in `api/xmr.js` (including `mining/pools/live` and `markNodeUp` strictly after valid parse & shape), `api/coingecko.js:126-168`, `api/markets.js:353-396`, `api/feeds.js:307-339,370-489`, and `api/nodes.js:24,368-373`; unit-tested in `api/_tests/verify-bounded.mjs` and `api/_tests/verify-tx-parse.mjs` (every real response including live `monero.fail/health.json` at `322,932 B` fits under the 2 MB cap — no per-endpoint cap override needed)
- X6 agent tooling (audit M3, L7) → done-here: deleted `.mcp.json`, removed `.mcp.json` and lines 29–38 (`server-github`/`server-fetch` npx pre-cache + `GITHUB_TOKEN` MCP note) from `.claude/hooks/session-start.sh`, deleted entire `relay/` directory (28 files) — closes audit findings M3 and L7
node probe readings (host → https, get_info ok, nettype, synchronized, height, pool path — probed 2026-12-15T13:02Z):
- `https://xmr-node.cakewallet.com:18081` → https: true, get_info ok: true, nettype: mainnet, synchronized: true, height: 3828493, pool path: hashes+txs (404 direct; 16 hashes) · monero.fail 38/38
- `https://mainnet.xmr.kernal.eu:18089` → https: true, get_info ok: true, nettype: mainnet, synchronized: true, height: 3828493, pool path: hashes+txs (404 direct; 16 hashes) · monero.fail 38/38
- `https://xmr.privacygateway.io` → https: true, get_info ok: true, nettype: mainnet, synchronized: true, height: 3828493, pool path: direct (200; 16 txs) · monero.fail 38/38
- `https://anstee.dev:18081` → https: true, get_info ok: true, nettype: mainnet, synchronized: true, height: 3828493, pool path: direct (200; 16 txs) · monero.fail 38/38
- `https://node.chaoswg.dev` → https: true, get_info ok: true, nettype: mainnet, synchronized: true, height: 3828493, pool path: hashes+txs (404 direct; 16 hashes) · monero.fail 38/38
- `http://opennode.xmr-tw.org:18089` → https: false, get_info ok: false (timeout at 6s and 10s from local Windows, same as -03), nettype: null, synchronized: null, height: null, pool path: timeout · monero.fail 27/38 (`available: false`, `last_height: 3826981`, intermittently flapping); moved to last fallback slot 6 so active traffic stays on the 5 healthy HTTPS nodes, and X2 sync/height cross-check prevents serving stale height if reached
deps added: none (`app/package.json` and `app/package-lock.json` untouched)
deviations from spec:
- None. `SITE_PR` stays at `237` and `handoffs/LOG.md` untouched on this local commit per M11 (stamped once PR number exists). `CLAUDE.md` untouched per governance rules.
- Added standalone `api/_tests/verify-bounded.mjs` (picked up by `for f in ../api/_tests/verify-*.mjs`) and also asserted `boundedJson` + `rpc` X5 bounds inside `api/_tests/verify-tx-parse.mjs` so CI's existing `build` job runs them without touching `.github/workflows/ci.yml` or `app/package.json`.
scope sweep:
- Added (3): `api/_bounded.js`, `api/_tests/verify-bounded.mjs`, `handoffs/HANDOFF-XMRIRISH-20261214-13.md`
- Modified (15): `.claude/hooks/session-start.sh`, `api/_nodes.js`, `api/xmr.js`, `api/coingecko.js`, `api/markets.js`, `api/feeds.js`, `api/nodes.js`, `app/src/data/usePolling.ts`, `app/verify-fixtures.mjs`, `app/verify-tiers.mjs`, `api/_tests/verify-nodehealth.mjs`, `api/_tests/verify-status.mjs`, `api/_tests/verify-tx-parse.mjs`, `api/_tests/verify-markets.mjs`, `api/_tests/verify-feeds.mjs`
- Deleted (29): `.mcp.json` + 28 files under `relay/`
- `git grep -n "relay" -- . ':!handoffs' ':!docs'` reviewed (63 remaining matches: monerod `relayed`/`do_not_relay` fields, Dandelion++ stem-relay copy, `"relayout"` comments, optional `VITE_RELAY_WS` client hook, v6 `"relay"` view name, and `CLAUDE.md:21,28,1147` which is untouched; zero references to deleted `relay/` directory in CI, scripts, README, or `vercel.json`).
- LF hygiene: 0 CR bytes across all 18 added/modified files (including `.claude/hooks/session-start.sh`).
- Verification log (Node `v22.24.0` + Chromium 148):
  - `npm run typecheck` · `npm run build` (27 routes + `404.html`, sitemap 17) · `npm run verify:static` (25/25) · `npm run verify:bundle` (31/31): EXIT 0
  - All 10 `api/_tests/verify-*.mjs` suites (`verify-bounded` 12/0, `verify-cors` 17/0, `verify-feeds`, `verify-history`, `verify-markets`, `verify-nodehealth`, `verify-nodes` 101/12fixtured/1skip/0, `verify-releases-pipe` 79/0, `verify-status` 30/6fixtured/0, `verify-tx-parse`) + 6 offline app gates (`verify-tiers`, `verify-cbpending`, `verify-stale`, `verify-confirmations`, `verify-txdetail`, `verify-feedcache`): EXIT 0 on BOTH Node `v22.24.0` and Node `v24.13.0`
  - Full 50-gate browser hardening run against `node scripts/serve-dist.mjs` (45 `verify:e2e` + `verify:fit`, `verify:mobile`, `verify:perf-runtime`, `verify:tracking`, `verify:memstats`): `47/50` EXIT 0 (`verify-hydrate` 29/0, `verify-coldboot-live` 22/0, `verify-coldboot` 220/0, `verify-orb` 222/0 [2 skip], `verify-allreal-dom`, `verify-degraded`, `verify-tiers-dom`, `verify-cls` 20/0, `verify-stream` 17/0, `verify-csp-dom` 35/0, `verify-redirects --live` 35/0, `verify-explorer` 89/0, `verify-terms` 67/0, `verify-nav` 151/0, `verify-shell` 96/0, `verify-fit`, `verify-perf-runtime`, `verify-tracking` 207/0, `verify-memstats` 80/0). The 3 local fails are the pre-existing Windows-only / machine-calibrated baselines (0 B bundle delta vs `main` `2076aff`; Linux CI is their check): `verify-protocol` 63/1 (320px DirectWrite `"⌘ DESIGN"` pill, accepted in -12), `verify-mobile` 78/1skip/2 (Windows-only 320px DirectWrite checks), and `verify-vitals` 15/4 (local laptop wall-clock LCP/blocking calibrated to Linux CI runners).
changed gate assertions (before → after):
- Node order (X2): `api/_tests/verify-nodehealth.mjs` `HISTORICAL` (`opennode` first → 5 HTTPS hosts first, `opennode` last, plus HTTPS-first invariant + `markNodeUntrusted` 5-min tests); `app/verify-fixtures.mjs` `STATUS_FIXTURE.cascade.referenceHosts` (same HTTPS-first order); `api/_tests/verify-status.mjs` (added `referenceHosts` parity & HTTPS-first order assertion); `api/_tests/verify-tx-parse.mjs` (added `REFERENCE_MAINNET` HTTPS-first assertion + X2 wrong-network/unsynced/height-mismatch + X5 bounds + §3.7 failed-list honesty tests).
- Market poll cadence (p5·00 §3): `app/verify-tiers.mjs:53,66,175,200` (`TIER_MS.market === 60_000` / `backoffMs(60_000, 5)` → `300_000`).
- Markets backoff shape (p5·00 §3): `api/_tests/verify-markets.mjs:245-251` (`delays.length >= 3`, strictly increasing, sum `>= 10_000`, `delays[0] >= 1000` → `delays.length === 1 && delays[0] === 2000`), plus added offline `api/coingecko.js` Cache-Control (`s-maxage=300/900/3600`) and `[coingecko] upstream` log assertions.
- Commits feed contract (p5·00 §5): `api/_tests/verify-feeds.mjs` (kept all existing `mapCommits`/`mapPulls`/`parseCommitVersion` assertions untouched; added offline `src=commits` handler tests for 3-commit KV ledger `source: 'ledger'`, versioned subject retention, KV-down `source: 'github-fallback'`, and both-down `items: []` + `status: 'unavailable'` + `s-maxage=30`).
- Bounded upstream reader (X5): added `api/_tests/verify-bounded.mjs` (12 assertions: valid stream, mid-body timeout `AbortError`, custom & `> 2 MB` `BODY_TOO_LARGE` cancellation, `SyntaxError`, minimal test-double cap).
bundle before/after:
- `totalJsRaw`: 1,334,910 B → 1,334,910 B (0 B delta; ceiling 1,335,000, 90 B margin)
- `lazyJsRaw`: 1,066,822 B → 1,066,822 B (0 B delta; ceiling 1,067,000, 178 B margin)
- `eagerJsRaw`: 268,088 B → 268,088 B (0 B delta; ceiling 280,000, 11,912 B margin)
- `eagerJsGz`: 90,473 B → 90,473 B (0 B delta; ceiling 96,000) · `cssGz`: 21,374 B → 21,374 B (ceiling 21,700)
- Per-route first loads: all 17 routes 0 B delta (`/future/protocol` 109,736 / 109,750, `/future` 114,884 / 115,000) — **0 ceiling raises needed**.
open questions: none.

## 8 · LOOP FEEDBACK
- `http://opennode.xmr-tw.org:18089` was intermittently flapping (`monero.fail` `27/38`, `last_height: 3826981`, timed out locally) on 2026-12-15; moved to last fallback slot 6 behind the 5 `38/38` HTTPS nodes and guarded by X2 sync/height cross-checks. Consider replacing slot 6 with a 6th HTTPS node in a future pass if `opennode` stays degraded.
- `CLAUDE.md:21,28` still mentions the now-deleted `relay/` directory; left untouched per governance rule (fold on next approved `CLAUDE.md` update).
- Next queued after this merges: V7-00b (X3 named CoinGecko queries + X4 API strictness).
- §6's spot-cache probe uses `curl -sI`, which sends HEAD, and Vercel never serves HEAD from cache (MISS every time). Future briefs should probe with GET: `curl -s -D - -o /dev/null <url>`.
- Cold-start mempool cost: a cold function's first mempool read waits for two 404s (cakewallet, then kernal; about 0.34 s each from iad1) before privacygateway serves the full pool. Putting privacygateway and anstee first among the HTTPS hosts would remove it; that changes node-order assertions, so it needs Aqua's approval.
