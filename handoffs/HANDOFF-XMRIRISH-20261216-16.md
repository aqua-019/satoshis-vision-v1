---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261216-16
branch: feat/u3-x-feed-server
target: main
status: done
archived: true
archived-closed: 2026-12-16
written_by: cowork
owner: neon
---

# HANDOFF — U3 server side: the scheduled X job, its store and the endpoint

Base: `main` at `df4571e` (`df4571eecae35420c5d109182b0ea03855bfb5c4`, the #242 merge). `git fetch origin`, confirm `origin/main` is `df4571e`; if not, STOP and report. Cut `feat/u3-x-feed-server` from `origin/main` and write this file to `handoffs/HANDOFF-XMRIRISH-20261216-16.md`. The pull request targets `main`.

**Visible change: none.** No page reads the X feed yet; the surface is U4 on `v7`. Production keeps working exactly as now. The X token is not set by this handoff, so after merge the job runs every 15 minutes and skips cleanly until Aqua sets it.

## 1 · GOAL

- Step 1 of the X plan (roadmap, Feeds tab): a scheduled server job reads a short list of X accounts into the site's store, and `/api/feeds?src=x` serves only from that store. A visitor can never cause a paid X call.
- The job is safe to switch on: it refuses without `CRON_SECRET`, does nothing without `X_BEARER_TOKEN`, caps its own daily spend, and never blanks good data on a failure.
- The real monthly cost becomes measurable from the job's own log line weeks before the surface ships.

## 2 · CONTEXT

- **Previous handoffs (post-merge facts; from now on these live in the next brief, not in a write-back PR):**
  - -14 (#240): merged into `main` as `aa4a489`. CI run 49614355429 green in 9m22s (35m02s before sharding). Claude's preview and production checks passed: label `v6 · #240`; every `/api/xmr` route 200 with unknown keys 400; the five named CoinGecko queries 200 and others 400; POST 405. Closed by #242 (`main` = `df4571e`), the last separate write-back.
  - -15 (#241, into `v7`): merged as `41a6caf`. PR run 49624224653 and the `v7` push run 49626281393 both green, which proves the `v7` triggers. `v7` previews read `v6 · r0`. Closed by #243 (`v7` = `6b7cf3f`).
- **The X plan (roadmap, Feeds tab; Aqua's Nov 22 ruling: X is in):**
  - Pay-per-use: $0.005 per post returned, $0.010 per profile returned; the same post or profile again within one UTC day is not charged ("soft guarantee"). A spending limit in X's console caps each cycle ($15 suggested).
  - The job reads each account's posts newer than the last one stored, stores only final posts, re-reads the posts on display once a day and drops any X no longer returns, and refreshes profiles (name, picture) weekly. The endpoint reads the store and nothing else. If X refuses or the limit is reached, the surface shows when it last updated; it never shows an empty feed as if nobody posted.
  - X's display rules (for the later surface): author picture, name and @username linked to the profile; the full post text unaltered with live mentions, hashtags and links; the time linked to the post; "View on X"; the X logo. The picture is fetched on the server and served from xmr.irish; nothing loads from X in the browser.
- **One correction to the plan, checked Dec 16:** the Feeds tab says "take posts at least 35 minutes old" because X's API docs give a 30-minute edit window. X's Help Center gives 1 hour. So "final" is decided by the post's own `edit_controls.editable_until` (requested with `tweet.fields=edit_controls`); a post with no `edit_controls` counts as final 65 minutes after `created_at`.
- **Today's X code (`api/feeds.js`):** `getXPosts` (~:490–527) calls `api.x.com` on a visitor's request when `X_BEARER_TOKEN` is set, truncates text at 140 characters, and re-buys the same posts daily. No page calls it. `X_HANDLES` (~:77) names two accounts: `monero`, `MoneroResearchL`. `FEEDS_SRC_KEYS` (~:63) maps each `src` to its allowed query keys.
- **Patterns to copy:**
  - `api/cron/releases.js`: the `CRON_SECRET` guard (fails closed), `Promise.allSettled`, carry-forward of failed parts, "nothing recovered → 500 and no write".
  - `api/_releases-core.js`: `storeRead(key)` (never throws; `state: live | empty | unconfigured | error`) and `storeWrite(value, key)`. The store is Upstash REST via `KV_REST_API_*`; serving code uses the read-only token. Key naming: `xmri:…:v1`.
  - `api/_bounded.js` for every upstream read; `isHttpsUrl` in `feeds.js` for every emitted link; CommonJS throughout `api/`.
- **CI:** the build job lists api tests one step each. `verify-bounded.mjs` and `verify-cors.mjs` are not listed, so CI has never run them. This handoff adds them with the new test.

## 3 · SCOPE

**IN**

1. **`api/_x-core.js` (new, CommonJS):** constants and pure functions; the only file besides `api/cron/x.js` that may contain `api.x.com`.
   - `X_ACCOUNTS`: frozen `["monero", "MoneroResearchL"]`; throw at load if more than 10.
   - Keys: `xmri:x:feed:v1`; avatars one key each, `xmri:x:avatar:v1:<lowercase username>`.
   - Caps: `DISPLAY_MAX = 30`, `FIRST_RUN_MAX = 5`, `PER_CALL_MAX = 20`, `DAY_POST_CAP = 150`, `DAY_PROFILE_CAP = 2 × X_ACCOUNTS.length`, `PROFILE_REFRESH_MS` = 7 days, `FALLBACK_FINAL_MS` = 65 minutes, `AVATAR_MAX_BYTES = 65536`, avatar hosts `["pbs.twimg.com"]`, avatar types `image/jpeg`, `image/png`, `image/webp`.
   - `isFinal(post, nowMs)`: true when `edit_controls.editable_until` parses and is in the past; with no `edit_controls`, true when `created_at` + 65 min is in the past.
   - `mapPost(raw, username)`: `{ id, username, created_at, text, entities, url }`. `text` is `note_tweet.text` when present, else `text`, **never truncated or altered**; `entities` likewise from `note_tweet.entities` or `entities`; `id` must match `^[0-9]+$` or the post is dropped; `url` is `https://x.com/<username>/status/<id>`.
   - `mergePosts(stored, incoming)`: dedupe by id, newest first (compare ids as BigInt), keep `DISPLAY_MAX`.
   - `applyRecheck(stored, returned)`: keep returned posts with refreshed fields, drop ids X didn't return.
   - Budget helpers: UTC day key, `canSpend(usage, kind, n)`, `record(usage, kind, n)`.
2. **`api/cron/x.js` (new):**
   - The `CRON_SECRET` guard exactly as `api/cron/releases.js` (401, fails closed).
   - No `X_BEARER_TOKEN` → `200 { ok: true, skipped: "X_BEARER_TOKEN is not set" }`, zero upstream calls, zero store writes.
   - Read `xmri:x:feed:v1`. A store `error` → 500, no write (never overwrite a state it couldn't read).
   - Profiles, when missing or older than 7 days and the day's profile budget allows: `GET https://api.x.com/2/users/by?usernames=<list>&user.fields=name,username,profile_image_url`. Then each avatar: https only, host allowlisted, read through `_bounded.js` with the 64 KB cap, `Content-Type` allowlisted; stored as `{ mime, b64, fetchedAt }`. A failed avatar keeps the old one.
   - Posts per account: `GET https://api.x.com/2/users/<id>/tweets?exclude=replies,retweets&max_results=<5 on the first run, else 20>&tweet.fields=created_at,entities,note_tweet,edit_controls` plus `&since_id=<sinceId>` once one exists. **No `expansions`**: profile data stays out of posts responses, so the Feeds tab's open billing question can't arise. Store only final posts; advance the account's `sinceId` only to the newest **stored** id, so a pending post is read again next run (free within the UTC day).
   - Once per UTC day (`lastRecheckDay`): `GET https://api.x.com/2/tweets?ids=<stored ids, ≤100>&tweet.fields=created_at,entities,note_tweet,edit_controls` → `applyRecheck`. A failed re-read drops nothing and retries next run.
   - Budget: count posts and profiles returned per UTC day in the blob's `usage { day, posts, profiles }`; skip any call the day's cap can't cover. Log one line per run: `[x] posts=<n> profiles=<n> day=<YYYY-MM-DD> dayPosts=<n> dayProfiles=<n>` (plus `[x] daily cap reached` when it applies). Never log or return the token, request headers or upstream bodies; fixed error strings only.
   - Write only when something was recovered; a failed account keeps its previous posts; nothing recovered → 500, no write. Blob: `{ v: 1, polledAt, accounts: { <username>: { id, name, username, profileFetchedAt, sinceId } }, posts: [...], lastRecheckDay, usage }`.
3. **`api/feeds.js`:**
   - Delete `getXPosts`, the old `X_HANDLES` and every `X_BEARER_TOKEN` / `api.x.com` reference. The serving path never calls X.
   - `src=x` (keys `src`, `handle`, `n`; `n` 1–30, default 10): reads `xmri:x:feed:v1` only. Live → `200 { source: "x", status: "live", polledAt, accounts: [{ username, name, avatar: "/api/feeds?src=xavatar&handle=<lowercase username>" }], items: [{ id, username, created_at, text, entities, url }] }`, newest first; `handle` filters to one account through a null-prototype map of `X_ACCOUNTS` and `Object.hasOwn`; an unknown handle → 400 `{ error: "unknown handle" }`. `Cache-Control: s-maxage=60, stale-while-revalidate=600`. Empty, unconfigured or error store → degraded `200 { source: "x", status: "unavailable", polledAt: null, items: [] }` with `s-maxage=30`.
   - `src=xavatar` (keys `src`, `handle`): serves the stored bytes with the stored `Content-Type` (only the three allowed), `Cache-Control: s-maxage=86400, stale-while-revalidate=604800`. Missing → 404 `{ error: "not found" }`, `s-maxage=60`. Unknown handle → 400.
   - Update `FEEDS_SRC_KEYS`, `FEEDS_ALLOWED_KEYS` if needed, and the contract comment at the top.
4. **`vercel.json`:** add the cron `{ "path": "/api/cron/x", "schedule": "*/15 * * * *" }` and `"api/cron/x.js": { "maxDuration": 60 }` under `functions`. Nothing else.
5. **`api/_tests/verify-x.mjs` (new):** offline; every fetch stubbed and an unstubbed URL throws. Named cases:
   - `isFinal`: `editable_until` past → final; future → not; no `edit_controls`, created 66 min ago → final; 64 min → not.
   - `mapPost`: a 600-character `note_tweet` stays 600 characters; entities kept; a non-numeric id dropped; URL shape.
   - Cron guard: no `CRON_SECRET` → 401; wrong secret → 401; no token → 200 skipped with 0 fetches and 0 store writes.
   - First run: one `users/by` call, two avatar fetches, two timeline calls with `max_results=5` and no `since_id`; only final posts stored; `sinceId` = newest stored id.
   - Second run: `since_id` sent; a post pending last run is stored once final; no duplicate ids.
   - Re-read: runs once per UTC day; a post missing from `/2/tweets` is dropped; a failed re-read drops nothing.
   - Budget: at the day cap, no X call is made and the log says so.
   - Avatar guard: a non-allowlisted host, `http:`, a wrong type, or more than 64 KB → not stored, the previous avatar kept.
   - Partial failure: one timeline fails → the other's posts stored and the failed account's previous posts kept; everything fails → 500, no write.
   - No token text and no upstream body in any response or captured log line.
   - Serving: `src=x` with a live store → the envelope above and **0 fetches to `api.x.com`** across the whole serving block; empty store → degraded 200 `status: "unavailable"`, `s-maxage=30`; handle filter; unknown handle 400; `src=xavatar` → bytes and type; missing → 404; unknown query key → 400.
   - Source scan: `api/feeds.js` contains neither `api.x.com` nor `X_BEARER_TOKEN`.
6. **`api/_tests/verify-feeds.mjs`:** only the `x (no token)` degraded case changes. `src=x` now reads the store, so with the store stubbed empty it must still answer degraded 200 `status: "unavailable"`, `s-maxage=30`, with no `hint`. Same assertion shape; adjust its setup and label only.
7. **`.github/workflows/ci.yml`:** in the "typecheck + build + offline gates" job, add three steps right after "Gate: feeds proxy", in the existing shape (`if: always()`, `run: node ../api/_tests/<file>`): "Gate: X feed job" (`verify-x.mjs`), "Gate: bounded upstream reads" (`verify-bounded.mjs`), "Gate: no CORS on api" (`verify-cors.mjs`). Nothing else in the workflow changes.

**OUT (non-goals)**

- Any page, client code or bundle change (the surface is U4 on `v7`, Build 3); the X logo; the README claims line.
- Setting `X_BEARER_TOKEN` or any env var (Aqua, after merge, Production only). Never ask for the token and never print env values.
- Accounts beyond the two current handles (Aqua's list comes later as a one-line change), U1 (-17), new dependencies.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge, never push to `main`. Ask before any Vercel deployment (the PR preview builds by itself).
- Classify reds (a) or (b). Assertion changes are allowed only for: the `x (no token)` case in `verify-feeds.mjs`; the new `verify-x.mjs`; the three CI steps above. Anything else means STOP.
- **Honesty:** never an empty feed that reads as "nobody posted": every non-live answer carries `status: "unavailable"`. Never drop stored posts because a read failed.
- **Spend:** the job is the only caller of `api.x.com`, its daily caps hold even if X's console limit were missing, and the serving path makes zero X calls (asserted).
- **Bundle:** no app change, so `verify:bundle` shows a 0 B delta. Any change → STOP.
- **`ci.yml`:** only the three steps, inside the existing job (it has a checkout, so the `app` working directory exists). Only the PR's own CI run proves them.
- **Self-closing handoff (new rule, replaces the separate write-back PR):** once the PR number `N` exists, make ONE stamp commit that sets `SITE_PR = N`, adds the LOG line (`- XMRIRISH-20261216-16 · done — v6 · #N …`), and closes this file: frontmatter `status: done`, `archived: true`, `archived-closed: <date>`; §7 `status: done`, `pr:` link, `commits:` list.
- **Fix rounds:** each fix is ONE new commit on top. No amend, no rebase, no force-push. Update §7 `commits:` and add a "fix round n" note to §8, then stop for Aqua's go-ahead before pushing.

## 5 · DONE-CRITERIA

- [x] `/api/feeds?src=x` reads the store only, with zero `api.x.com` calls asserted; `getXPosts` and every token reference are gone from `api/feeds.js`.
- [x] `/api/cron/x` refuses without the secret, skips without the token, stores only final posts, re-reads daily, respects the caps, and never blanks good data.
- [x] `verify-x.mjs` covers every case in §3.5 by name (plus `boundedBuffer` §13 and the 3 brief corrections, `73/0`); `verify-feeds.mjs` changes only the `x (no token)` → `x (empty store)` case.
- [x] `vercel.json` gains exactly the cron and the function entry; `ci.yml` gains exactly the three steps.
- [x] **Gates (Node 22):** `typecheck` · `build` (27 + 404.html, 17 sitemap URLs) · `verify:static` (26/26) · `verify:bundle` (31/31, 0 B delta) · all 11 `api/_tests` (`verify-x` 73/0, `verify-nodes` 104/12/1/0, `verify-bounded` 12/12, `verify-cors` 25/0, `verify-releases-pipe` 83/0, `verify-status` 33/6/0, `verify-feeds`/`verify-history`/`verify-markets`/`verify-nodehealth`/`verify-tx-parse` pass) · all 6 offline app gates. No browser gate is touched, so none runs locally; the PR's CI runs the full suite (5 shards + `hardening gates`).
- [x] §7 filled. ONE local commit ready on `feat/u3-x-feed-server`; after the PR number exists, ONE stamp-and-close commit (sets `SITE_PR`, adds `LOG.md` line, and closes this file).

## 6 · VERIFY COMMANDS

```
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
git grep -n -e "api.x.com" -e "X_BEARER_TOKEN" -- api/feeds.js   # expect no output
git diff --stat origin/main
```

**Before merge** (Claude checks the PR's Vercel preview; the token is unset there):

- `/api/feeds?src=x` → 200 `status: "unavailable"` (empty store); `/api/feeds?src=xavatar&handle=monero` → 404; `/api/feeds?src=x&foo=1` → 400; `/api/cron/x` without the secret → 401.
- Unchanged: `/api/feeds?src=commits`, `/api/xmr/tip`, the named CoinGecko queries → 200.
- The PR's CI: all 7 checks green on the latest commit, including the three new steps.

**After merge** (Claude checks production): the same answers, and the label reads `v6 · #N`. Then Aqua's go-live steps: an X developer account, credits and a $15 spending limit in X's console, then `X_BEARER_TOKEN` in Vercel (Production only). After the next 15-minute run Claude checks `src=x` → `status: "live"` with a `polledAt`, the avatars, and the runtime log's `[x]` line.

## 7 · REPORT

status: done
archived-closed: 2026-12-16
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/244
commits: `af31d89` (`af31d89243c9d07a29071b632b98db456303104e`, implementation) + stamp-and-close commit (`SITE_PR = 244`, `handoffs/LOG.md` line, handoff close)
base SHA: `df4571eecae35420c5d109182b0ea03855bfb5c4` (`origin/main`, #242 merge)
node version(s): Node `v22.24.0` (all §6 gates run explicitly under Node 22)
deviations from spec:
  - `api/_bounded.js` (accepted by Aqua): added `boundedBuffer` sharing `readStreamBounded` because avatars are binary JPEG/PNG/WebP bytes and `boundedText`'s UTF-8 decode would corrupt binary bytes; keeps one capped loop for text, JSON, and bytes. `api/_tests/verify-bounded.mjs` stays 12/12 unchanged, and `boundedBuffer` is covered in `api/_tests/verify-x.mjs` §13 (streaming mid-stream cutoff `BODY_TOO_LARGE`, pre-aborted & mid-stream `AbortSignal` -> `AbortError`, exact non-UTF-8 JPEG `Buffer`, and `arrayBuffer()` fallback enforcing cap).
cases → test names (§3.5, `api/_tests/verify-x.mjs`: `73 passed · 0 fixtured · 0 skipped · 0 failed`):
  - `isFinal` (`§1 · isFinal`, 6): `editable_until in past -> true`; `editable_until in future -> false even if created_at > 65m ago`; `no edit_controls, created_at 66 min ago -> true`; `no edit_controls, created_at 64 min ago -> false`; `edit_controls without parseable editable_until, created_at 66 min ago -> true (fallback to 65m)`; `edit_controls without parseable editable_until, created_at 64 min ago -> false (fallback to 65m)`
  - `mapPost` (`§2 · mapPost & assertAccountsCap`, 8): 600-character `note_tweet.text` unaltered; `note_tweet.entities` intact; `url` equals `https://x.com/<username>/status/<id>`; fallback `entities` intact; non-numeric ids `'abc'`, `''`, `'123x'` dropped (`null`); `assertAccountsCap` allows `<= 10` and throws `> 10`
  - Cron guard (`§3 · Cron guard`, 4): no `CRON_SECRET` -> 401 (0 fetches, 0 writes); wrong secret -> 401 (0 fetches, 0 writes); no `X_BEARER_TOKEN` -> `200 { ok: true, skipped: "X_BEARER_TOKEN is not set" }` (0 fetches, 0 writes); KV read HTTP 500 -> 500 (0 X calls, 0 writes)
  - First run (`§4 · First run`, 8): 200 ok; 1 `users/by`; 2 `pbs.twimg.com` avatar fetches with NO `Authorization`; 0 `/2/tweets`; 2 timelines with `max_results=5`, `exclude=replies,retweets`, `tweet.fields=created_at,entities,note_tweet,edit_controls`, NO `since_id`, NO `expansions`; only final posts stored (pending `2000` excluded); `sinceId` = newest stored final id (`1500`); stored blob schema (`v: 1`, `polledAt`, `accounts`, `posts`, `lastRecheckDay`, `usage`)
  - Second run (`§5 · Second run & mergePosts`, 5): 200 ok; same-day `nowMs + 70m` makes 0 `users/by`, 0 avatars, 0 `/2/tweets`; `max_results=20` + `since_id=<run1 sinceId>`; pending `2000` now stored & `sinceId` advances with 0 duplicates; `mergePosts` dedupes, sorts BigInt descending, caps at `DISPLAY_MAX=30`
  - Re-read (`§6 · Re-read (daily)`, 7): `day + 1` runs `/2/tweets?ids=...&tweet.fields=...` (NO `expansions`) once; omitted `1200` dropped, returned `1500` refreshed, `lastRecheckDay` updated; second same-day run makes 0 `/2/tweets`; `day + 2` 503 drops nothing and keeps `lastRecheckDay`; next run retries; `day + 3` empty `200 {}` (neither `data` nor `errors`) drops nothing and keeps `lastRecheckDay`; `200` with `errors` naming stored id `1400` (no `data`) drops `1400` and advances `lastRecheckDay`
  - Budget (`§7 · Budget`, 2): at `DAY_POST_CAP` (150) with fresh profiles -> 0 X calls, `[x] daily cap reached` logged, 0 store writes, prior `polledAt` preserved; at `DAY_PROFILE_CAP` (4) with stale profiles -> 0 `users/by` calls, `[x] daily cap reached` logged
  - Avatar guard (`§8 · Avatar guard`, 5): rejects non-allowlisted host (`https://evil.example/a.png`), non-HTTPS (`http://pbs.twimg.com/a.png`), wrong `Content-Type` (`image/svg+xml`), `> 65536` B JPEG stream, and redirect under `redirect: "error"`; passes `redirect: "error"` on every avatar fetch and preserves previous valid avatar bytes
  - Partial & total failure (`§9 · Partial & total failure`, 2): one 503 timeline stores succeeding account's posts while preserving failed account's posts & `sinceId`; all-fail -> HTTP 500, 0 store writes, previous blob untouched
  - Secret & body hygiene (`§10 · Secret & body hygiene`, 2): sentinel bearer token and upstream error body never appear in any HTTP response or captured `console.log`/`console.warn`; mandatory `[x] posts=... profiles=... day=... dayPosts=... dayProfiles=...` log format verified
  - Serving (`§11 · Serving (/api/feeds)`, 17): `src=x` live envelope, `Cache-Control: s-maxage=60, stale-while-revalidate=600`, newest-first, default `n=10`, `handle` filter (`MoneroResearchL` & lowercase `moneroresearchl`), `n` 1..30; unknown & prototype handles (`nobody`, `__proto__`, `constructor`, `toString`) -> 400 with 0 fetches; empty/unconfigured/error store -> degraded 200 `{ source: "x", status: "unavailable", polledAt: null, items: [] }` + `s-maxage=30`; `src=xavatar&handle=monero` exact binary bytes, `image/png`, `s-maxage=86400, stale-while-revalidate=604800`; missing avatar -> 404 `{ error: "not found" }` + `s-maxage=60`; unknown/missing avatar handle -> 400; unknown query keys on `src=x` & `src=xavatar` -> 400; **0 fetches to `api.x.com`** across the entire serving section
  - Source scan (`§12 · Source scan`, 2): `api/feeds.js` contains neither `api.x.com` nor `X_BEARER_TOKEN`; across `api/**/*.js` (excluding `_tests`/`_fixtures`), only `api/_x-core.js` / `api/cron/x.js` may contain `api.x.com`
  - `boundedBuffer` addendum (`§13 · boundedBuffer`, 5): streaming over-cap cut off mid-stream (`cancelled=true`, `pulled=3/10`, `BODY_TOO_LARGE`); pre-aborted & mid-stream `AbortSignal` (`AbortError`, `cancelled=true`); multi-chunk non-UTF-8 JPEG stream -> exact `Buffer`; `arrayBuffer()` fallback within / `BODY_TOO_LARGE` over `maxBytes`
changed gate assertions (before → after):
  - `api/_tests/verify-feeds.mjs`: only the `x (no token)` degraded-200 case adjusted to `x (empty store)` (stubs KV `/get/` -> `{ result: null }` instead of deleting `X_BEARER_TOKEN`; identical `200`, `status: "unavailable"`, `s-maxage=30`, no-`hint` assertions; 0 assertions added/removed).
  - `api/_tests/verify-nodes.mjs` §13a (approved by Aqua): `vercel.json functions` count `5 → 6` (`U3 -16: 5 -> 6 for api/cron/x.js`); `104 passed · 12 fixtured · 1 skipped · 0 failed`.
  - `api/_tests/verify-x.mjs` *(new)*: `0 → 73` assertions across 13 named sections (12 §3.5 + §13 `boundedBuffer`), strictly offline (unstubbed `fetch` throws).
  - `.github/workflows/ci.yml` (`build` job): `+3` `if: always()` steps right after `"Gate: feeds proxy"` — `"Gate: X feed job"` (`verify-x.mjs`), `"Gate: bounded upstream reads"` (`verify-bounded.mjs`, 12/12 untouched), `"Gate: no CORS on api"` (`verify-cors.mjs`, 25/0).
bundle before/after (`verify-bundle.mjs` 31/31 PASS, **0 B delta** across all metrics):
  - `totalJsRaw`: `1,335,496 B` → `1,335,496 B` (`0 B`; ceiling `1,335,750`)
  - `eagerJsRaw`: `268,445 B` → `268,445 B` (`0 B`; ceiling `280,000`)
  - `lazyJsRaw`: `1,067,051 B` → `1,067,051 B` (`0 B`; ceiling `1,067,250`)
  - `eagerJsGz`: `90,544 B` → `90,544 B` (`0 B`; ceiling `96,000`)
  - `cssGz`: `21,374 B` → `21,374 B` (`0 B`; ceiling `21,700`)
files touched:
  - Added (4): `api/_x-core.js`, `api/cron/x.js`, `api/_tests/verify-x.mjs`, `handoffs/HANDOFF-XMRIRISH-20261216-16.md`
  - Modified (6): `api/_bounded.js`, `api/feeds.js`, `api/_tests/verify-feeds.mjs`, `api/_tests/verify-nodes.mjs`, `vercel.json`, `.github/workflows/ci.yml`
  - Confirmed untouched in `af31d89`: `app/src/**`, `app/src/data/siteVersion.ts` (stamped `SITE_PR = 244` in the follow-up commit), `api/_tests/verify-bounded.mjs`, `handoffs/LOG.md` (stamped in the follow-up commit), `CLAUDE.md`.
X calls per run, as designed (first run / steady state / daily re-read):
  - Config: `X_ACCOUNTS = ["monero", "MoneroResearchL"]` (2 accounts), cron `*/15 * * * *` (96 runs/day), `FIRST_RUN_MAX = 5`, `PER_CALL_MAX = 20`, `DISPLAY_MAX = 30`, `DAY_POST_CAP = 150`, `DAY_PROFILE_CAP = 4`, `PROFILE_REFRESH_MS = 7d`; X pay-per-use `$0.005/post`, `$0.010/profile`, same-UTC-day dedupe soft guarantee, `pbs.twimg.com` avatars unbilled.
  - **First run:** `3` X API calls (`1` `/2/users/by` [2 profiles] + `2` `/2/users/:id/tweets` with `max_results=5`, no `since_id`, `0` `/2/tweets`) + `2` unbilled `pbs.twimg.com` avatar fetches → ≤ `2` profiles + ≤ `10` posts (≤ `$0.070`).
  - **Steady state (15-min run, same UTC day, profiles < 7d):** `2` X API calls (`2` `/2/users/:id/tweets` with `max_results=20` and `since_id`; `0` `users/by`, `0` `/2/tweets`, `0` avatar fetches) → only new/pending posts returned (`0` billed posts when quiet).
  - **Daily re-read (first run of new UTC day):** `3` X API calls (`1` `/2/tweets?ids=...` for ≤ `30` stored post IDs + `2` timeline calls; once every 7d adds `1` `users/by` + `2` unbilled avatar fetches = `4` X API calls).
  - **Spend ceiling vs expected:** hard caps enforce `DAY_POST_CAP = 150` (≤ `$0.75/day`) + `DAY_PROFILE_CAP = 4` (≤ `$0.04/day`) = **≤ `$0.79/day` (~`$23.70/30d`)** even without X's console limit; expected steady-state (~2–5 posts/day + 30 daily rechecks + 2 profiles/7d) is **`~$0.16–$0.20/day` (`~$5–$6/month`)**, well under the `$15` console cap. Serving `/api/feeds?src=x` & `src=xavatar` makes **0** X calls.
open questions: none

## 8 · LOOP FEEDBACK

1. **Brief correction — `api/_x-core.js` `isFinal` fallback:** when `edit_controls` exists on a post object without a parseable `editable_until`, `isFinal` now falls back to `created_at + 65 min` instead of returning `false` forever (which would stall `since_id` behind that post and re-buy it every UTC day). Covered by 2 new `verify-x.mjs` §1 cases (66m → final, 64m → not).
2. **Brief correction — `api/cron/x.js` daily re-read empty-200 handling:** a `200` from `/2/tweets` whose body has neither non-empty `data` nor `errors` naming stored IDs (e.g. `{}`) counts as a failed re-read (drops nothing, keeps `lastRecheckDay`, retries next run), while a `200` whose `errors` name stored IDs (`resource_id` / `value` / `id`) still drops those posts. Covered by 2 new `verify-x.mjs` §6 cases.
3. **Brief correction — avatar `redirect: "error"`:** `fetchAndStoreAvatar` passes `redirect: "error"` to `fetch()` (X's `pbs.twimg.com` image host does not redirect), preventing any request from ever leaving the allowlisted host. Covered in `verify-x.mjs` §8.
4. **Gate count update (`api/_tests/verify-nodes.mjs` §13a):** adding `api/cron/x.js` to `vercel.json` `functions` tripped §13a's exact-count pin (`5 → 6`). Approved by Aqua before commit and updated with comment `"U3 -16: 5 -> 6 for api/cron/x.js"`.
5. **Accepted deviation (`api/_bounded.js`):** added `boundedBuffer` sharing `readStreamBounded` for binary avatar reads (`verify-bounded.mjs` 12/12 untouched, `boundedBuffer` covered in `verify-x.mjs` §13).
