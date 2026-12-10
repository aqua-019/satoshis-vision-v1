---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261210-05
branch: fix/csp-hardening-2
status: done
archived: true
written_by: claude
owner: neon
---

# HANDOFF — CSP hardening, part 2: frame-ancestors, form-action, drop X-XSS-Protection, production headers in serve-dist

## 1 · GOAL
On `fix/csp-hardening-2` off `a8bd1a6`:
- The production CSP gains `frame-ancestors 'none'` and `form-action 'self'`.
- The deprecated `X-XSS-Protection` header is removed.
- `scripts/serve-dist.mjs` sends the same headers vercel.json sets, so all 47 browser gates run under the
  real production policy instead of none.
- The README's security-headers block matches vercel.json exactly, and a gate keeps it that way.

There is no runtime JS change and the JS/CSS bundle delta is 0 B.

## 2 · CONTEXT
- Base: `main` `a8bd1a6`. `SITE_PR = 221` = logMax. This PR should be #223: stamp `SITE_PR` and the LOG line
  together once GitHub confirms the number (M11 pattern).
- vercel.json catch-all `/(.*)` block today: X-Frame-Options DENY · X-Content-Type-Options nosniff ·
  X-XSS-Protection "1; mode=block" · Referrer-Policy no-referrer · Permissions-Policy · HSTS · CSP
  (3 sha256 pins from #221). A second rule sets immutable Cache-Control on static assets.
- `X-XSS-Protection` is deprecated. Chromium removed its XSS auditor, and the header can add risk in old
  engines. `X-Frame-Options: DENY` STAYS for older browsers; `frame-ancestors 'none'` is its modern
  equivalent, and the two must agree.
- `app/verify-csp.mjs`: `PINNED_OTHER_DIRECTIVES` (line ~48, commented "pinned verbatim against 0fb4704")
  holds every non-script-src directive, and the gate REJECTS unknown directives (~line 209). The two new
  directives must be added there, or it goes red.
- `app/verify-csp-dom.mjs` injects the CSP with `ctx.route('**/*')`, spreading `res.headers()` and then
  overwriting `content-security-policy` (~lines 78–83). It still works if serve-dist also sends the header,
  because the route's value wins. Keep its positive control working.
- `app/scripts/serve-dist.mjs` (93 lines) sends only content-type and content-length today. No gate in
  `app/*.mjs` uses `bypassCSP`, `addScriptTag`, `setContent` or iframes. `page.evaluate` and
  `addInitScript` aren't subject to script-src. So enabling the headers SHOULD leave all 47 gates green,
  and any red is a real finding.
- The site's only form is the mempool search (`app/src/mempool/mempool-shared.tsx` ~276; `submit` calls
  `e.preventDefault()` at ~253). With JS off it submits GET to its own URL, which `form-action 'self'`
  allows. No iframes, eval, `new Function` or blob workers exist in `app/src`.
- README.md "Security headers" (~lines 124–145) says the policy is "quoted in full", yet it is ALREADY
  STALE: it still shows `script-src 'self' 'unsafe-inline'` (pre-#221) and lists X-XSS-Protection.
  The site's own text (`TermsPage.tsx` ~312, `SitePage.tsx` ~393) only cites `connect-src 'self'`, which is
  unchanged; leave those files alone.

## 3 · SCOPE
IN:
1. **vercel.json**, catch-all block only:
   - Append `frame-ancestors 'none'; form-action 'self';` to the CSP, after `base-uri 'self';`.
   - Delete the `X-XSS-Protection` entry.
   - Everything else stays byte-identical: the 3 pins, every other header, the asset Cache-Control rule,
     rewrites, functions and crons.
2. **app/verify-csp.mjs:**
   a. Add `'frame-ancestors': "'none'"` and `'form-action': "'self'"` to `PINNED_OTHER_DIRECTIVES`, and update
      its comment to "pinned against a8bd1a6 + -05".
   b. New assertions:
      - vercel.json has NO X-XSS-Protection header.
      - X-Frame-Options is still exactly DENY.
      - frame-ancestors is 'none' (it agrees with DENY).
      - The README "Security headers" code block equals vercel.json's catch-all headers: every key and value,
        and the CSP compared directive by directive after whitespace normalisation. Every pin must be quoted.
   c. Planted controls, run in-process on copies:
      - CSP without frame-ancestors → red.
      - X-XSS-Protection re-added → red.
      - README CSP that differs by one directive → red.
3. **README.md "Security headers":**
   - Quote the new CSP in full, with all 3 sha256 pins, wrapped for readability the way it already is.
   - Drop X-XSS-Protection.
   - Add one sentence each on what `frame-ancestors 'none'` and `form-action 'self'` close (the site can't be
     framed; forms can't post off-site), plus that the script hashes are gated by verify-csp. Keep the
     existing prose style.
4. **app/scripts/serve-dist.mjs:**
   - At startup, read `../vercel.json` and apply every `headers[]` rule whose `source` matches the request
     path, the way Vercel does. Treat a source as an anchored RegExp (`^…$`); that's exact for both current
     sources, `/(.*)` and the asset pattern.
   - THROW at startup if any source uses path-to-regexp syntax this matcher can't model (`:param`, `*`
     without parens, `{}`), so a future rule can't silently go unmirrored.
   - Apply the headers to every response, including the 501 /api answer, as Vercel's catch-all does.
   - Escape hatch for local debugging only: `SERVE_DIST_NO_HEADERS=1` disables the headers and prints a loud
     warning on startup. Keep the existing file/index/SPA/501 order unchanged.
5. **app/verify-csp-dom.mjs**, new sections; keep the existing §1–§3 and controls:
   §0 parity:
   - Fetch `/`, `/live/mempool` and one hashed `.js` asset from serve-dist. The catch-all headers must equal
     vercel.json's exactly, and the asset must also carry the immutable Cache-Control.
   - FAIL if the headers are missing. This is what stops CI from ever running with the escape hatch on.
   §4 frame-ancestors:
   - From a page on a different origin (e.g. `about:blank`), add an iframe pointing at serve-dist `/`.
     The framed document must NOT load, and Chromium must log the frame-ancestors / X-Frame-Options refusal.
   - Control: route that one response with both headers stripped. The iframe now loads.
   §5 form-action:
   - On `/live/mempool` under the real CSP, use `page.evaluate` to build and submit a form with
     `action="https://evil.example/x"`. Expect ≥1 `securitypolicyviolation` with violatedDirective
     `form-action`, and the page URL unchanged.
   - Control: a same-origin action, `/live/mempool?q=1`, causes no violation and navigates.
6. **Run every browser gate under the real headers:** the full `verify:e2e` (42) plus fit, mobile,
   perf-runtime, tracking and memstats, with serve-dist in its new default mode.
   - If any gate goes red, first decide which it is: (a) the gate relied on there being no headers, or
     (b) the app is ALREADY broken in production under this policy.
   - (a): make the smallest fix to the gate and record it in §7.
   - (b): STOP and report. Don't relax the policy, and NEVER add `bypassCSP`.

OUT (non-goals):
- CSP reporting (report-to/report-uri). It needs an endpoint and would send visitors' URLs to us, which is
  a privacy decision for Aqua; list it as an open question in §8.
- `style-src` without `'unsafe-inline'` (a separate project), Trusted Types, COOP/COEP/CORP.
- Changing the HSTS, Permissions-Policy or Referrer-Policy values.
- `app/src/**` (including the TermsPage/SitePage text), `relay/**`, `.github/workflows/ci.yml`, and
  verify-bundle budgets.
- Any Vercel deployment.

## 4 · CONSTRAINTS
- Stack: React 18 · Vite 5 · TS strict · Node 22 · CommonJS `api/`.
- No new dependencies. serve-dist stays dependency-free (`node:` modules only).
- The 3 sha256 pins and `app/index.html` must not change. If any inline script hash changes, STOP:
  that means something outside this scope moved.
- `package.json` changes only if a NEW gate file is added, and then only its scripts line. Prefer extending
  `verify-csp.mjs` and `verify-csp-dom.mjs`, which are already wired into verify:static and verify:e2e.
- Use `git --no-optional-locks` for read-only git. No Vercel deployments without asking Aqua; the
  automatic Git-integration preview on push is fine.
- Stop at the local commit and report. Push only on Aqua's go-ahead. NEVER merge: report green CI and wait.

## 5 · DONE-CRITERIA  — the gate reads ONLY this section
- [x] `npm run typecheck` exits 0; `npm run build` exits 0 and prerenders 29 routes
- [x] `npm run verify:bundle` exits 0 with 0 B JS/CSS delta; `npm run verify:report` exits 0
- [x] vercel.json: CSP ends `… base-uri 'self'; frame-ancestors 'none'; form-action 'self';` with the same 3
      pins; there is no X-XSS-Protection; everything else is byte-identical to `a8bd1a6`
- [x] `node verify-csp.mjs` exits 0 and its new controls (missing frame-ancestors, X-XSS re-added,
      README drift) each go red in-process
- [x] The README block equals vercel.json (checked by verify-csp)
- [x] serve-dist sends the vercel.json headers by default; an unsupported source syntax throws;
      `SERVE_DIST_NO_HEADERS=1` warns
- [x] `node verify-csp-dom.mjs` exits 0: §0 parity, §4 framing blocked and control loads,
      §5 off-site form blocked and control allowed, and §1–§3 still green
- [x] `npm run verify:static` exits 0 (24); every api/_tests suite and the offline gates exit 0
- [x] Full `verify:e2e` (42) plus fit, mobile, perf-runtime, tracking and memstats are green under the real
      headers. Every gate fix is listed in §7 with its (a)/(b) classification. Windows-only reds are paired
      against `a8bd1a6`
- [x] One local commit on `fix/csp-hardening-2`, NOT pushed

## 6 · VERIFY COMMANDS
```bash
cd app
npm run typecheck
npm run build
npm run verify:bundle
npm run verify:report
node verify-csp.mjs
npm run verify:static
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
node scripts/serve-dist.mjs &
npm run wait-preview
curl -sI http://localhost:4173/ | grep -i -E "content-security|x-frame|x-xss|referrer|permissions|strict-transport|nosniff"
node verify-csp-dom.mjs
npm run verify:e2e
npm run verify:fit
npm run verify:mobile
npm run verify:perf-runtime
npm run verify:tracking
npm run verify:memstats
```

## 7 · REPORT  — claude code fills this on exit, completely
status: done
archived-closed: 2026-12-10
pr: #223 (https://github.com/aqua-019/satoshis-vision-v1/pull/223)
commits: 5a6dbc6, 1aa89c4 (merged as 4d6d6f8; CI Run #364 green on both jobs: `typecheck + build + offline gates` 54s, `hardening gates` 33m48s)
deps added: none (`app/package.json` and `app/package-lock.json` untouched; `serve-dist.mjs` uses `node:` built-ins only)
deviations from spec:
- In `app/verify-csp-dom.mjs` §4 (`frame-ancestors 'none'`), framing `http://localhost:4173/` (`Loopback` IP address space) from `about:blank` (`Unknown` IP address space) is pre-blocked in Chromium 148 by `net::ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS` before `frame-ancestors` or `X-Frame-Options` is evaluated (zero CSP console error, vacuous block). §4 therefore serves the cross-origin outer page from an ephemeral loopback server (`http://127.0.0.1:<port>/` — cross-origin by host and port, same Loopback IP address space) so Chromium genuinely fetches `serve-dist`, fails with `net::ERR_BLOCKED_BY_RESPONSE`, and emits the exact `frame-ancestors 'none'` console refusal (and explicitly asserts no `LOCAL_NETWORK_ACCESS` pre-block).
- PR-creation note: GitHub returned transient HTTP 500s on both GraphQL (`gh pr create`) and REST (`POST /pulls`) immediately after pushing `5a6dbc6` (GitHub incident, resolved ~28 min later); per M11, the `SITE_PR = 223` + `handoffs/LOG.md` stamp (`1aa89c4`) waited until GitHub confirmed PR `#223`.
scope sweep: 7 files total (6 modified + 1 added), all strictly inside §3 IN:
- Modified (6): `vercel.json`, `README.md`, `app/scripts/serve-dist.mjs`, `app/verify-csp.mjs`, `app/verify-csp-dom.mjs`, `app/verify-discrete.mjs` (classification `(a)` fix in `armNextFrameProbe` only).
- Added (1): `handoffs/HANDOFF-XMRIRISH-20261210-05.md`.
- Untouched: `main`, `app/index.html` (all 3 sha256 pins unchanged), `app/src/**`, `app/package.json`, `app/package-lock.json`, `app/verify-bundle.mjs`, `.github/workflows/ci.yml`, `relay/**`, `handoffs/LOG.md`.
serve-dist header evidence (curl -sI output):
- `curl -sI http://localhost:4173/`:
  - `HTTP/1.1 200 OK`
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: no-referrer`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-oTrM0KhgKUwfZitx2kbwO+wUjkw+tJu/KjHO8ZWX4kg=' 'sha256-U3O2skDv9kUT3nchtlr36zU1I20QAFHVq8R5ZrUBjic=' 'sha256-YjFjEA8U0RKj72gIOQkEiwtm9bDTKhkYxauIiQiQfTk='; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self';`
  - `content-type: text/html; charset=utf-8` / `content-length: 48680` (zero `X-XSS-Protection`)
- `curl -sI http://localhost:4173/api/status`: `HTTP/1.1 501 Not Implemented` carrying all 6 identical catch-all headers and zero `X-XSS-Protection`.
- Asset check (`verify-csp-dom.mjs` §0b on `/assets/index-DL1kZGog.js`): `HTTP 200` with all 6 catch-all headers plus `Cache-Control: public, max-age=31536000, immutable`.
- Escape-hatch check (`SERVE_DIST_NO_HEADERS=1` on `:4179`): logs `[serve-dist] WARNING: SERVE_DIST_NO_HEADERS=1 — vercel.json security headers are DISABLED (local debugging only; verify-csp-dom will fail).` to stderr, omits CSP/XFO headers, and causes `verify-csp-dom.mjs` to exit `1`.
gates that went red under real headers, with the (a)/(b) classification and fix:
- `app/verify-discrete.mjs` — **classification `(a)` (gate relied on absent CSP headers, not an app bug)**: `armNextFrameProbe` (`verify-discrete.mjs:80–90`) ran `new Function('return (' + src + ')')()` asynchronously inside a `keydown` → `requestAnimationFrame` callback, executing later in the page's own realm where production `script-src` (no `'unsafe-eval'`) refuses it; `window.__probe` stayed `null` and `readProbe` timed out at §3 (`:326`). (`verify-mobile.mjs:236`'s `new Function` is unaffected because it runs synchronously inside CDP `page.evaluate`, which Chromium exempts from CSP.)
  - **Fix:** Replaced only `armNextFrameProbe`'s body to compile `window.__probeFn = () => (${expr})` through CDP (`page.evaluate` with a string) before attaching the `keydown` → `requestAnimationFrame` listener. Verified `3/3` green (`6.2s`, `6.2s`, `6.3s`) under real headers on Chromium `148.0.7778.96`.
- Zero `(b)` app defects under real production headers across all 47 browser gates.
verification log (exact counts on `fix/csp-hardening-2`, Playwright 1.60 bundled Chromium `148.0.7778.96`):
- Offline, build, bundle, API, and static gates (all EXIT 0):
  - `npm run typecheck`: EXIT 0
  - `npm run build`: EXIT 0 (29 routes prerendered; byte-identical `/assets/index-DL1kZGog.js` vs `a8bd1a6`; all 3 inline script hashes unchanged)
  - `npm run verify:bundle`: EXIT 0 (`33 passed · 0 failed`; `eager 87.4 KB gzip`, `css 20.6 KB gzip`, `80` chunks — 0 B JS/CSS delta); `npm run verify:report`: EXIT 0
  - `node verify-csp.mjs`: EXIT 0 (`35 passed · 0 failed`: §1 policy + zero `X-XSS-Protection` + `DENY`/`frame-ancestors` agreement, §1b README parity across all 6 headers, §1c `serve-dist` source matcher accepting both rules and throwing on `:param`/bare `*`/`{}`, §2 `app/index.html`, §3 29 `dist/**/*.html` files, §4 all 7 planted controls red)
  - `node verify-tiers.mjs`, `node verify-cbpending.mjs`, `verify-stale`, `verify-confirmations`, `verify-txdetail`, `verify-feedcache`: all EXIT 0
  - All 9 `../api/_tests/verify-*.mjs` suites (including `verify-cors.mjs` `17/0`): all EXIT 0
  - `npm run verify:static` (all 24 static gates): EXIT 0
- Full 42 `verify:e2e` + 5 standalone browser hardening gates (`47` total) under `serve-dist` real headers:
  - `43/47` EXIT 0 (`verify-csp-dom.mjs` `35/0` [§0a–§5 including framing refusal + control and off-site `form-action` refusal + control], `verify-discrete.mjs` `3/3` green after `(a)` fix, `verify-releases-dom.mjs` `74/0`, `verify-coldboot-live` `22/0`, `verify-palette` `50/0`, `verify-memphone` `451/0`, `verify-site` `81/0`, `verify-terms` `67/0`, `verify-thesis` `62/0`, `verify-cls` `20/0`, `verify-orb` `222/0` [2 skipped], `verify-fit`, `verify-perf`, `verify-tracking` `184/0`, `verify-memstats` `80/0`, and all remaining 28 gates).
  - `4/47` Windows-only / machine-calibrated reds, ALL FOUR paired against an isolated `a8bd1a6` worktree build (byte-identical `/assets/index-DL1kZGog.js`) on Chromium 148:
    - `verify-protocol.mjs`: HEAD `61 passed · 1 failed` (320px) vs `a8bd1a6` `61 passed · 1 failed` (identical).
    - `verify-mobile.mjs`: HEAD `74 passed · 1 skipped · 2 failed` (320px) vs `a8bd1a6` `74 passed · 1 skipped · 2 failed` (identical).
    - `verify-coldboot.mjs`: HEAD `217 passed · 1 failed` (`390` at 10x CPU) vs `a8bd1a6` `217 passed · 1 failed` (identical).
    - `verify-vitals.mjs` (port-swapped `:4173` ↔ `:4174`): Round 1 (`HEAD :4173` `12/0/7` vs `BASE :4174` `17/0/2`); Round 2 swapped (`BASE :4173` `16/0/3` [`/` 3012/348, `/live/mempool` 4480/280, `/live/markets` 4804/374, `/learn/sim` 5124/318] vs `HEAD :4174` `16/0/3` [`/` 3056/371, `/live/mempool` 4416/271, `/live/markets` 4812/392, `/learn/sim` 5204/291]). Identical 16/3 tally in swapped round; zero regression.
- Production verification (`2026-12-10 ~18:20Z`, post-merge on `main` `4d6d6f8`):
  - Production serves `"v6 · #223"`. The CSP ends `"base-uri 'self'; frame-ancestors 'none'; form-action 'self';"` with the same 3 pins; `X-XSS-Protection` is absent; `X-Frame-Options: DENY` and every other header are unchanged.
  - Chromium against production, 5 routes × 1440/390 = 10 loads: 0 CSP violations, 0 console CSP errors, and the pre-paint theme applied on all 10.
  - A cross-origin page iframing `https://www.xmr.irish/` gets `net::ERR_BLOCKED_BY_RESPONSE`, and the `frame-ancestors` refusal is logged.
  - An off-site form submit on `/live/mempool` raises a `form-action` violation and the URL is unchanged.
  - `/api/xmr/mempool` with `Origin: https://evil.example`: 200, no `access-control-*`, 48 txs.
- Explicitly NOT run locally (superseded by CI Run `#364` and production verification above): `npm ci` (`package-lock.json` untouched).
notes for ARCHITECTURE.md patch: none required (extending `vercel.json` headers and mirroring them in `serve-dist.mjs` aligns test harness fidelity with production without altering runtime architecture).
open questions: see §8 on CSP violation reporting (privacy decision for Aqua); PR `#223` merged as `4d6d6f8` (`v6 · #223` live and verified on xmr.irish).

## 8 · LOOP FEEDBACK  — the ledger, and L2's answer to it
- 2026-12-10 (claude): post-merge production check for #223:
  (1) `curl -sI https://www.xmr.irish/`: the CSP has frame-ancestors 'none' and form-action 'self', the 3
      pins are unchanged, and there is no X-XSS-Protection.
  (2) A cross-origin iframe of https://www.xmr.irish/ is refused.
  (3) Load /, /live/mempool and /learn/sim with the console open: zero CSP errors, and the mempool
      search still works.
  Rollback: Vercel instant rollback to the #222 deployment, then revert.
- 2026-12-10 (post-merge closure on `v6 · #223` / `4d6d6f8`): all checks above verified green in production (details in §7).
- Carried forward:
  - Open question for Aqua: CSP violation reporting (privacy — sends page URLs to a collector; only go to a first-party, no-logging endpoint, if at all).
  - Remaining follow-ups: `style-src` without `'unsafe-inline'`; desktop reduced-motion double tables; v7 persistent layout route (loading shell, `#pill`).
