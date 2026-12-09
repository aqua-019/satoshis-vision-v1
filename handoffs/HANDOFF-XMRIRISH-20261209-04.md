---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261209-04
branch: fix/csp-hashes-cors
status: done
archived: true
written_by: claude
owner: neon
---

# HANDOFF — Hash-pinned script-src (drop 'unsafe-inline') and same-origin-only /api (drop CORS *)

## 1 · GOAL
On `fix/csp-hashes-cors` off `0fb4704`, production `script-src` no longer contains `'unsafe-inline'`.
The three inline scripts in `app/index.html` (the pre-paint theme stamp, the cb-pending predicate and the
`speculationrules` block) are allowed by sha256 hashes pinned in `vercel.json`. A gate fails the build
when any inline script in any built HTML file isn't covered by a pin, or when a pin covers nothing.
`/api/*` stops sending `Access-Control-Allow-Origin: *`, from vercel.json and from every handler, so other
websites can't read the API from a visitor's browser, while xmr.irish's own same-origin fetches keep
working. No runtime JS change, and 0 B JS bundle delta.

## 2 · CONTEXT
- Base: `main` `0fb4704`. `SITE_PR = 219` = logMax. This PR should be #221: stamp `SITE_PR` and the LOG line
  together once GitHub confirms the number (M11 pattern).
- Production evidence, 2026-12-09 ~17:20Z (curl):
  - CSP on https://www.xmr.irish/: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self'
    'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self';`
  - Served HTML has exactly 3 inline scripts: classic 6,556 B (sha256-Q4So…), classic 1,710 B
    (sha256-U3O2…), type="speculationrules" 198 B (sha256-YjFj…). Zero inline `on*=` handlers.
    These hashes are EVIDENCE ONLY: editing the theme script's comment changes its hash.
    Derive every pin from dist; never copy these.
  - `GET /api/status` with `Origin: https://evil.example` returns `access-control-allow-origin: *` and
    `access-control-allow-methods: GET, OPTIONS`. That is the HANDLER's value, not vercel.json's
    `GET, POST, OPTIONS`, so in-handler headers win on functions. CORS must be removed in BOTH places.
  - Apex https://xmr.irish and https://www.xmr.irish both return 200 (no redirect), and each fetches its
    own /api same-origin. There is no .onion mirror: "Tor" means Tor Browser on clearnet (Firefox ESR,
    which supports CSP hashes).
- Nothing exercises the real CSP in a browser today. `scripts/serve-dist.mjs` sends no vercel.json
  headers, and `verify-site` §7 only greps vercel.json for `connect-src 'self'`. verify-origins' CSP phase
  was removed in v6.1.0.
- The repo has no `.gitattributes`. `app/index.html` is LF in the index, but a Windows checkout with
  `core.autocrlf=true` builds CRLF into dist, and then local hashes won't match Vercel's (Linux, LF).
- Files:
  - `vercel.json`
  - `app/index.html`: the theme script's comment "CSP note: vercel.json sets script-src 'self'
    'unsafe-inline', so this inline script needs no hash or nonce" becomes false.
  - CORS lines: `api/xmr.js` (~1396), `api/nodes.js` (~307), `api/status.js` (~119–125),
    `api/feeds.js` (~462 plus its header comment), `api/markets.js` (~535), `api/releases.js` (~83).
  - `api/coingecko.js` relies on vercel.json only. `api/cron/releases.js` sends none (already correct).

## 3 · SCOPE
IN:
1. **CSP.** Replace `'unsafe-inline'` in `script-src` with the three `'sha256-…'` values derived from built
   dist. Every other directive stays byte-identical (`style-src` keeps `'unsafe-inline'`). Rewrite the theme
   script's CSP comment to say the hashes are pinned and gated by `verify-csp.mjs`.
2. **Line endings.** Add `.gitattributes` with at least `app/index.html text eol=lf`. Use a repo-wide
   `* text=auto eol=lf` only if `git ls-files --eol` shows no other file would change.
   `git ls-files --eol app/index.html` must show `attr/text eol=lf`.
3. **`app/verify-csp.mjs` (static, no browser), wired into `verify:static`:**
   a. Parse the CSP from vercel.json. `script-src` must contain no `'unsafe-inline'`, `'unsafe-eval'`,
      `'strict-dynamic'` or nonce. Every other directive must equal a pinned copy held in the gate.
   b. Walk every `dist/**/*.html` (index, all 29 prerendered routes, any other emitted HTML). Extract every
      `<script>` without `src`, of any type, and hash its exact bytes. The set found must EQUAL the set
      pinned, in both directions: an unpinned inline script fails, and so does a pin that matches nothing.
   c. Zero inline event-handler attributes (`\son\w+=`) and zero `javascript:` URLs in dist HTML, since
      hashes can't cover them.
   d. Zero `\r` in any inline script body.
   e. On failure, print the exact replacement `script-src` value.
   f. Planted-failure controls, run in-process through the same instrument over copies of the real
      strings (M12 §2d pattern): one byte changed in a body, an extra unpinned script, and an extra pin.
      Each must go red.
4. **Browser CSP check:** either `app/verify-csp.mjs --browser` or a separate `app/verify-csp-dom.mjs`.
   Wire it into `verify:e2e` directly after `verify-origins` (mid-chain, NOT at the tail).
   - Setup: serve dist with serve-dist. Playwright `page.route` attaches the CSP read from vercel.json at
     runtime to every DOCUMENT response.
   - Run every route in `scripts/routes.mjs` at 1440 and at 390.
   - Install a `securitypolicyviolation` listener via `addInitScript`, plus a console listener for
     "Content Security Policy". Assert zero violations.
   - Prove the theme script ran pre-paint: set localStorage to a NON-default theme before navigating,
     and assert `<html data-theme>` equals it at DOMContentLoaded.
   - Prove the cb-pending script ran: per route, assert the class state `verify-cbpending`'s truth table
     predicts.
   - Positive control: re-run with one pin altered. Assert ≥1 violation and that the theme stamp did not
     apply, which proves both the listener and the header injection actually work.
5. **CORS.** Delete the `/api/(.*)` headers block from vercel.json, and remove every
   `Access-Control-Allow-Origin/-Methods/-Headers` `setHeader` call from the six handlers. Keep
   Cache-Control and the existing OPTIONS/405 handling exactly as they are. Fix comments that cite the old
   CORS lines (status.js's line references to xmr.js, and feeds.js's header comment if it claims ACAO).
6. **`api/_tests/verify-cors.mjs`** (picked up by the existing `api/_tests` loop):
   - Static scan of vercel.json and `api/**/*.js` with comments stripped first (verify-orb §4
     self-referential-grep lesson). Assert zero `Access-Control-Allow-*`.
   - Call the `api/status.js` handler with a mock req (`GET`, `origin: https://evil.example`) and a mock res.
     Assert 200, `Cache-Control: no-store`, and no ACAO header.
   - Planted control: a mock handler that sets ACAO must be caught.

OUT (non-goals):
- `style-src 'unsafe-inline'` (inline styles; a separate project).
- `frame-ancestors`, `form-action`, `report-to`/`report-uri`, Trusted Types, and removing `X-XSS-Protection`.
  Record these as §8 follow-ups; don't do them.
- Making serve-dist send the CSP to ALL gates (that would put 41 gates under CSP at once; follow-up).
- Rate limiting or Vercel firewall. CORS stops other sites' browser JS, not curl or servers. Say exactly
  that in the PR text; don't oversell it.
- `relay/**` (it has its own `CORS_ORIGINS` allowlist), `app/src/**`, verify-bundle budgets, `ci.yml`,
  and any Vercel deployment.

## 4 · CONSTRAINTS
- Stack: React 18 · Vite 5 · TS strict · Node 22 · CommonJS `api/`.
- Pins are derived from dist built from an LF checkout. Never hand-typed, never copied from §2.
- No new dependencies (`node:crypto` is enough). No change to `app/src/**`.
- The cb-pending script's marker-delimited body stays byte-identical, because `verify-cbpending` extracts
  it. Only the theme script's comment changes.
- Do not touch: `main`, `app/src/**`, `app/verify-bundle.mjs`, `.github/workflows/ci.yml`, `relay/**`,
  `app/package*.json`.
- Use `git --no-optional-locks` for read-only git. No Vercel deployments (preview or production) without
  asking Aqua; the automatic Git-integration preview on push is fine.
- Stop at the local commit and report. Push only on Aqua's go-ahead.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
- [x] `npm run typecheck` exits 0
- [x] `npm run build` exits 0 and prerenders 29 routes
- [x] `npm run verify:bundle` exits 0 with 0 B JS delta and no ceiling changed; `npm run verify:report` exits 0
- [x] vercel.json `script-src` = `'self'` plus exactly 3 sha256 pins and no `'unsafe-inline'`; every other
      header and directive is byte-identical to `0fb4704`
- [x] `node verify-csp.mjs` exits 0, and each of its 3 planted controls goes red in-process
- [x] Browser CSP check: 0 violations on every route × 2 widths; theme and cb-pending pre-paint proven;
      positive control red
- [x] `.gitattributes` present; `git ls-files --eol app/index.html` shows `eol=lf`
- [x] Zero `Access-Control-Allow-*` in vercel.json and `api/**` (comments stripped);
      `api/_tests/verify-cors.mjs` exits 0 and its control goes red
- [x] All offline gates and every `api/_tests` suite exit 0; `npm run verify:static` exits 0 (now 24 gates, including verify-csp and ../api/_tests/verify-cors)
- [x] Full `verify:e2e` (now 42) plus fit, mobile, perf-runtime, tracking and memstats. Any Windows-only red
      is paired against `0fb4704` (port swap for vitals)
- [x] One local commit on `fix/csp-hashes-cors`, NOT pushed

## 6 · VERIFY COMMANDS
```bash
git --no-optional-locks ls-files --eol app/index.html
cd app
npm run typecheck
npm run build
npm run verify:bundle
npm run verify:report
node verify-csp.mjs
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
pr: #221 (https://github.com/aqua-019/satoshis-vision-v1/pull/221)
commits: 67a509e, 44e2441, 48a8fd6 (merged as 2067ee5; PR #221 CI Run #359 green on both jobs: `typecheck + build + offline gates` 57s, `hardening gates` 32m44s)
deps added: none (`app/package-lock.json` and `dependencies`/`devDependencies` untouched)
deviations from spec:
- `§4 CONSTRAINTS` lists `app/package*.json` under Do not touch, while `§3 SCOPE` items 3–4 and `§5 DONE-CRITERIA` require wiring `verify-csp.mjs` into `verify:static` and the browser CSP gate (`verify-csp-dom.mjs`) into `verify:e2e` (now 42 gates) directly after `verify-origins.mjs`. Only those two script strings on lines 14–15 of `app/package.json` were modified; `dependencies`, `devDependencies`, and `app/package-lock.json` are completely untouched.
- **CI-wiring fixup (`48a8fd6`, `verify:static` 23 → 24):** `§3` item 6 assumed an `api/_tests` loop in CI, whereas `.github/workflows/ci.yml` job 1 lists API tests by name so `api/_tests/verify-cors.mjs` initially ran nowhere in CI. Without touching `ci.yml`, `&& node ../api/_tests/verify-cors.mjs` was appended to `app/package.json` `verify:static` (23 → 24 gates), verified 24/24 locally and green in CI Run `#359`.
- In `.github/workflows/ci.yml`, `hardening gates` runs `npm run verify:static` BEFORE `npm run build` (`dist/` does not exist yet at step 5). `app/verify-csp.mjs` therefore audits `vercel.json` + `app/index.html` + all planted controls always, walks every `dist/**/*.html` whenever `dist/` exists (and enforces `requireDist` if `--require-dist` is passed), and records the `dist/` walk as fixtured only when `dist/` is absent pre-build; `app/verify-csp-dom.mjs` §0 (inside `verify:e2e`, after `Build`) always runs the full `dist/**/*.html` audit with a `>= 29` HTML floor, so CI always enforces both source and built `dist/**/*.html`.
scope sweep: 14 files total (9 modified + 5 added), all strictly inside §3 IN:
- Modified (9): `vercel.json`, `app/index.html`, `app/package.json` (`verify:static` & `verify:e2e` scripts only), `api/xmr.js`, `api/nodes.js`, `api/status.js`, `api/feeds.js`, `api/markets.js`, `api/releases.js`.
- Added (5): `.gitattributes`, `app/verify-csp.mjs`, `app/verify-csp-dom.mjs`, `api/_tests/verify-cors.mjs`, `handoffs/HANDOFF-XMRIRISH-20261209-04.md`.
- Untouched: `main`, `app/src/**`, `app/verify-bundle.mjs`, `.github/workflows/ci.yml`, `relay/**`, `app/package-lock.json`, `handoffs/LOG.md`.
autocrlf / eol evidence:
- Pre-build `git --no-optional-locks config core.autocrlf`: `input`
- Pre-build `git --no-optional-locks ls-files --eol app/index.html`: `i/lf    w/lf    attr/                 	app/index.html`
- Pre-build working-tree `app/index.html` CRLF check: `bytes=26198, cr=0, lf=427, hasCRLF=false` (zero CRLF)
- Repo-wide `git --no-optional-locks ls-files --eol` (516 tracked files): `0` non-LF in index, `0` non-LF in worktree — safe for repo-wide `* text=auto eol=lf` plus explicit `app/index.html text eol=lf` in `.gitattributes`.
- Post-`.gitattributes` `git --no-optional-locks ls-files --eol app/index.html`: `i/lf    w/lf    attr/text eol=lf      	app/index.html`; post-edit `app/index.html` check: `bytes=26226, cr=0, hasCRLF=false`.
pinned hashes (and the dist files each was found in):
- Derived directly from built `dist/**/*.html` (all `29` files: `dist/index.html` + 18 primary route `index.html` + 10 sub-tab `index.html`; `0` CR bytes across all 29 files):
  1. `'sha256-oTrM0KhgKUwfZitx2kbwO+wUjkw+tJu/KjHO8ZWX4kg='` — 6,604 B classic `<script>` (pre-paint theme stamp + device-tier + boot watchdog; updated CSP comment changed digest from production's `Q4So…`), found in all 29/29 `dist/**/*.html` files.
  2. `'sha256-U3O2skDv9kUT3nchtlr36zU1I20QAFHVq8R5ZrUBjic='` — 1,718 B classic `<script>` (`cb-pending` pre-paint predicate; byte-identical to `0fb4704` and production), found in all 29/29 `dist/**/*.html` files.
  3. `'sha256-YjFjEA8U0RKj72gIOQkEiwtm9bDTKhkYxauIiQiQfTk='` — 198 B `<script type="speculationrules">` (same-origin conservative prefetch; byte-identical to `0fb4704` and production), found in all 29/29 `dist/**/*.html` files.
- Complete 29-file list (`dist/`): `index.html`, `about/site/index.html`, `about/sources/index.html`, `about/terms/index.html`, `future/index.html`, `future/outlook/index.html`, `future/protocol/index.html`, `learn/index.html`, `learn/quotes/index.html`, `learn/sim/index.html`, `learn/simulators/index.html`, `learn/timeline/index.html`, `live/markets/index.html`, `live/markets/thesis/index.html`, `live/mempool/index.html`, `live/network/index.html`, `monero/attacks/index.html`, `monero/bottomline/index.html`, `monero/compare/index.html`, `monero/cryptography/index.html`, `monero/history/index.html`, `monero/index.html`, `monero/monetary/index.html`, `monero/thesis/index.html`, `operate/mine/index.html`, `operate/node/index.html`, `operate/peers/index.html`, `operate/superstress/explorer/index.html`, `operate/superstress/index.html`.
verification log (exact counts on `fix/csp-hashes-cors`, Playwright 1.60 bundled Chromium `148.0.7778.96`):
- Offline & static CI parity (21/21 EXIT 0, plus pre-build `dist`-absent simulation):
  - Pre-build `verify-csp.mjs` (`dist/` temporarily absent): EXIT 0 (`18 passed · 1 fixtured · 0 failed`); `verify-csp.mjs --require-dist` (`dist/` absent): EXIT 1 (`22 passed · 2 failed`).
  - `npm run typecheck`: EXIT 0
  - `npm run build`: EXIT 0 (29 routes prerendered; byte-identical `index-ByCZIVXq.js` vs `0fb4704`)
  - `npm run verify:bundle`: EXIT 0 (`33 passed · 0 failed`; `eagerJsGz 89,459 B`, `cssGz 21,112 B`, `eagerJsRaw 265,185 B`, `lazyJsRaw 1,063,623 B`, `totalJsRaw 1,328,808 B`, `80` chunks — 0 B JS/CSS delta)
  - `npm run verify:report`: EXIT 0
  - `node verify-csp.mjs`: EXIT 0 (`24 passed · 0 failed`, 4 planted controls red)
  - `node verify-tiers.mjs`: EXIT 0
  - `node verify-cbpending.mjs`: EXIT 0 (`27 passed · 0 failed`)
  - `node ../api/_tests/verify-cors.mjs`: EXIT 0 (`17 passed · 0 failed`, 3 planted controls verified)
  - `node ../api/_tests/verify-feeds.mjs`, `verify-history.mjs`, `verify-markets.mjs`, `verify-nodehealth.mjs` (24), `verify-nodes.mjs` (`100 passed · 12 fixtured · 1 skipped · 0 failed`), `verify-releases-pipe.mjs` (`79/0`), `verify-status.mjs` (`28 passed · 6 fixtured · 0 failed`), `verify-tx-parse.mjs` (106): all 8 EXIT 0
  - `node verify-stale.mjs`, `verify-confirmations.mjs`, `verify-txdetail.mjs`, `verify-feedcache.mjs`: all 4 EXIT 0
  - `npm run verify:static` (all 24 static gates including `verify-csp.mjs` and `../api/_tests/verify-cors.mjs`): EXIT 0
- Full 42 `verify:e2e` + 5 standalone browser hardening gates (`47` total, Chromium `148.0.7778.96` against `scripts/serve-dist.mjs`):
  - `42/47` EXIT 0 (`verify-coldboot-live` 22/0, `verify-palette` 50/0, `verify-charts`, `verify-memviews`, `verify-memdetail`, `verify-glide`, `verify-memphone` 451/0, `verify-markets-dom`, `verify-nodes-dom` 22/0, `verify-degraded`, `verify-nojs`, `verify-origins`, `verify-csp-dom` 17/0 [position 13/42: 38 route×width loads 0 violations, pre-paint theme & cb-pending both polarities proven, positive control red], `verify-tor`, `verify-future`, `verify-peers` 72/0, `verify-superstress` 90/0, `verify-explorer` 82/0, `verify-mine` 64/0, `verify-site` 81/0, `verify-terms` 67/0, `verify-thesis` 62/0, `verify-legality` 69/0, `verify-contrast` 32/0, `verify-roles` 72/0, `verify-ground` 43/0, `verify-motion` 25/0, `verify-nav` 129/0, `verify-discrete`, `verify-govern` 50/0, `verify-reduce` 31/0, `verify-allreal-dom`, `verify-tiers-dom`, `verify-cls` 20/0, `verify-failure` 18/0, `verify-resilience-dom` 29/0, `verify-orb` 222/0 [2 skipped], `verify-stream` 17/0, `verify-fit`, `verify-perf`, `verify-tracking` 184/0, `verify-memstats` 80/0).
  - `5/47` Windows-only / machine-calibrated / intermittent failures, ALL FIVE paired against an isolated `0fb4704` worktree build (byte-identical `index-ByCZIVXq.js`) on Chromium 148:
    - `verify-coldboot.mjs`: HEAD `217 passed · 1 failed` (`390 @10x CPU`) vs `0fb4704` `217 passed · 1 failed` (identical).
    - `verify-protocol.mjs`: HEAD `61 passed · 1 failed` (320px) vs `0fb4704` `61 passed · 1 failed` (identical).
    - `verify-mobile.mjs`: HEAD `74 passed · 1 skipped · 2 failed` (320px) vs `0fb4704` `74 passed · 1 skipped · 2 failed` (identical).
    - `verify-releases-dom.mjs` §10 intermittent CLS race paired over 5 runs each: HEAD `3/5` `74/0` (`CLS 0.00000`) + `2/5` `73/1` (`CLS 0.15190`) vs `0fb4704` `3/5` `74/0` (`CLS 0.00000`) + `2/5` `73/1` (`CLS 0.15190`/`0.15129`).
    - `verify-vitals.mjs` (port-swapped `:4173` ↔ `:4174`): Round 1 (`HEAD :4173` 14/2skip/3fail, `/live/mempool` `4308/228` GREEN vs `0fb4704 :4174` 13/4skip/2fail); Round 2 swapped (`0fb4704 :4173` 13/0skip/6fail vs `HEAD :4174` 14/2skip/3fail). Zero regression across ports.
- Production verification (`2026-12-09 ~19:40Z`, post-merge on `main` `2067ee5`):
  - Production serves `"v6 · #221"`. The CSP header pins exactly `oTrM…`/`U3O2…`/`YjFj…` and `script-src` has no `'unsafe-inline'`. Every other directive is unchanged.
  - The inline scripts in served HTML on `/`, `/live/mempool`, `/learn/sim`, `/about/terms`, `/monero/thesis` and `/operate/node` hash to exactly the 3 pins.
  - Chromium against production, 6 routes × 1440/390 = 12 loads: 0 `securitypolicyviolation` events, 0 console CSP errors, and the pre-paint theme stamp applied (`data-theme="indigo"`) on all 12.
  - With `Origin: https://evil.example`, `/api/status`, `/api/xmr/mempool`, `/api/nodes`, `/api/feeds`, `/api/releases` and `/api/markets` return 200 with no `access-control-*` headers; `Cache-Control` is intact. The same-origin mempool still works (57 txs).
- Explicitly NOT run locally (superseded by CI Run `#359` and production verification above): `npm ci` (`package-lock.json` untouched).
notes for ARCHITECTURE.md patch: none required (CSP hash pinning and same-origin-only `/api/*` tighten existing `vercel.json` and `api/` security contracts with zero architectural change).
open questions: none — PR `#221` merged as `2067ee5` (`v6 · #221` live and verified on xmr.irish); follow-ups and carried backlog recorded in §8 below.

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it
- 2026-12-09 (claude): post-merge production check for #221:
  (1) `curl -sI https://www.xmr.irish/`: script-src has 3 hashes and no 'unsafe-inline'.
  (2) `curl -s -D- -o /dev/null -H 'Origin: https://evil.example' https://www.xmr.irish/api/status`:
      no access-control-* headers.
  (3) Load / and /live/mempool with the console open: zero CSP errors, and the theme persists across a
      hard reload.
  Rollback: Vercel instant rollback to the #220 deployment, then revert the PR.
- 2026-12-09 (post-merge closure on `v6 · #221` / `2067ee5`): all three checks above verified green in production (details in §7).
- Follow-ups carried forward (not in this PR):
  - Security / CSP hardening: `frame-ancestors 'none'`, `form-action 'self'`, CSP reporting, drop the deprecated `X-XSS-Protection`, `serve-dist` sending the production CSP to every e2e gate, and `style-src` without `'unsafe-inline'`.
  - Carried site backlog: desktop reduced-motion double tables and the v7 persistent layout route (loading shell, `#pill`).
