---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261216-17
branch: feat/u1-codebase-feed-server
target: main
status: done
archived: true
archived-closed: 2026-12-16
written_by: cowork
owner: neon
---

# HANDOFF — U1 server side: releases and the FCMP++ milestone, read by a scheduled job

Base: `main` at `32a8272` (`32a82725a8955b08e34b2efc9466fe9ce0225273`, the #244 merge). `git fetch origin`, confirm `origin/main` is `32a8272`; if not, STOP and report. Cut `feat/u1-codebase-feed-server` from `origin/main` and write this file to `handoffs/HANDOFF-XMRIRISH-20261216-17.md`. The pull request targets `main`.

**Visible change: none.** No page reads the codebase feed yet; the surface is U4 on `v7`. The job starts filling the store as soon as it deploys, so the data is there when the surface lands.

## 1 · GOAL

- U1's open server-side parts: Monero's releases (mainnet and the FCMP++ stressnet builds), the `fcmp++ hf` milestone's counts, and the pull requests merged into it, read from GitHub by an hourly job into the store. `/api/feeds?src=codebase` serves only from the store.
- The numbers stay honest: raw counts and dates from GitHub, stressnet builds never labelled as mainnet, and nothing that reads as "FCMP++ is N% done".

## 2 · CONTEXT

- **Previous handoff (-16, #244; post-merge facts):**
  - Implementation `af31d89`, stamp-and-close `083c071` (`SITE_PR = 244`, LOG line, handoff closed); merged into `main` as `32a8272`. The first self-closed handoff: no write-back PR.
  - CI run 49821652718 on `083c071`: all 7 checks green, including the three new build-job steps (the first CI runs of `verify-bounded` and `verify-cors`). The earlier run 49821371511 on `af31d89` failed once in hardening shard 3 (exit 1; the annotation doesn't name the gate) and the same code passed on the next run, so it is treated as a flake. If a shard-3 gate fails again, name it in §8. The push run on `main` is 49824914194.
  - Claude's checks: an independent re-run on `df4571e` all green; mutation probes caught (undoing the `isFinal` fallback; one X call on the `src=x` path). Preview and production: `src=x` → 200 `status: "unavailable"` (no token yet), `src=xavatar` → 404, unknown keys → 400, `/api/cron/x` without the secret → 401; `mrl`, `getmonero`, `commits`, `/api/xmr` and CoinGecko unchanged; the label reads `v6 · #244`.
  - Three brief corrections landed in -16 (§8 there): the `isFinal` fallback when `editable_until` is missing, the empty-200 re-read guard, avatars fetched with `redirect: "error"`. `api/_bounded.js` now exports `boundedBuffer`. `verify-nodes` §13a pins the `functions` count, now 6.
  - `X_BEARER_TOKEN` is not set yet (Aqua's go-live step), so `/api/cron/x` skips every 15 minutes. Nothing in -17 depends on it.
- **Roadmap, U1:** "Codebase feed: releases, merged pull requests and the FCMP++ milestone across the Monero repos, read server-side from GitHub." Already done: getmonero.org (`src=getmonero`), repo pulse (`src=ghrepo`), the site's own pull requests (`src=pulls`), and the commits feed from the release ledger (#238). Open: releases and the FCMP++ milestone.
- **Sources (project fact sheet, checked Nov 25 to Dec 16):**
  - `monero-project/monero` releases: GitHub REST (the Atom feed was blocked to the fetcher). Latest mainnet release 0.18.5.5 "Fluorine Fermi" (Dec 7, per getmonero.org's feed on Dec 16).
  - `seraphis-migration/monero` releases: the FCMP++ beta stressnet builds (v3 on Oct 5). These are test-network builds, not mainnet.
  - The `fcmp++ hf` milestone on `monero-project/monero`: on Nov 25 the milestones list showed 12 open and 30 closed, and the milestone page 10 open and 31 closed (GitHub caching). The fork ships as v0.20, after at least one v0.19.x release.
  - FCMP++ is not on mainnet. Closed-item counts are GitHub's bookkeeping, not progress toward launch.
- **GitHub budget:** unauthenticated, 60 requests an hour per egress IP, shared. `api/cron/releases.js` uses up to 24 an hour. This job adds up to 4 an hour: 28 of 60.
- **Patterns to copy:** `api/cron/releases.js` (the `CRON_SECRET` guard, `Promise.allSettled`, carry-forward, "nothing recovered → 500, no write"); `api/_releases-core.js` (`storeRead` / `storeWrite`, `xmri:…:v1` keys, `GH_HEADERS`); `api/cron/x.js` and `api/_x-core.js` from -16 (the newest example of a store-only `src`); `isHttpsUrl` for every emitted link.

## 3 · SCOPE

**IN**

1. **`api/_releases-core.js`:** add `GH_HEADERS` to `module.exports`. No other change.
2. **`api/_codebase-core.js` (new, CommonJS):**
   - Sources, frozen: releases of `monero-project/monero` (`channel: "mainnet"`) and `seraphis-migration/monero` (`channel: "stressnet"`); the milestone `{ repo: "monero-project/monero", title: "fcmp++ hf" }`.
   - Key `xmri:codebase:v1`. Caps: `RELEASES_PER_REPO = 10`, `MERGED_MAX = 20`, `TITLE_MAX = 200` characters.
   - `mapReleases(json, repo, channel)` → `[{ tag, name, publishedAt, url, prerelease, channel }]`, newest first. Drafts dropped; `url` must start with `https://github.com/` (via `isHttpsUrl` plus the host check); `name` falls back to `tag`; titles trimmed to `TITLE_MAX` with "…".
   - `mapMilestone(list, title)` → `{ number, title, openItems, closedItems, updatedAt, dueOn, url }`. The title must match **exactly** (case-insensitive, trimmed): `fcmp++ hf followup` is not a match. No percentage field.
   - `mapMerged(issues)` → `[{ number, title, mergedAt, url, author }]`: only items whose `pull_request.merged_at` is set (issues and closed-unmerged PRs are dropped), newest merge first, `MERGED_MAX` kept.
3. **`api/cron/codebase.js` (new):**
   - The `CRON_SECRET` guard exactly as `api/cron/releases.js`.
   - Four GitHub calls with `GH_HEADERS`, each through `_bounded.js` with a timeout: the two `/releases?per_page=10`; `/repos/monero-project/monero/milestones?state=all&per_page=100`; and `/repos/monero-project/monero/issues?milestone=<number>&state=closed&sort=updated&direction=desc&per_page=50`. The issues call takes the number from this run's milestone lookup, or from the stored blob when the lookup failed; with neither, it is skipped.
   - `Promise.allSettled` per source; a failed source keeps its stored value; nothing recovered → 500, no write.
   - Blob: `{ v: 1, polledAt, releases: { mainnet: [...], stressnet: [...] }, milestone: {...} | null, merged: [...] }`.
   - One log line per run: `[codebase] releases=<n> milestone=<ok|kept|none> merged=<n> calls=<n>`. Fixed error strings; no upstream bodies.
   - Header comment with the budget arithmetic: up to 4 calls an hour, 28 of 60 together with the releases cron.
4. **`api/feeds.js`:** `src=codebase` (keys `src` only): reads `xmri:codebase:v1` only. Live → `200 { source: "codebase", status: "live", polledAt, releases, milestone, merged }`, `Cache-Control: s-maxage=300, stale-while-revalidate=3600`. Empty, unconfigured or error store → degraded `200 { source: "codebase", status: "unavailable", polledAt: null }`, `s-maxage=30`. Zero GitHub calls on this path. Update `FEEDS_SRC_KEYS` and the contract comment.
5. **`vercel.json`:** add the cron `{ "path": "/api/cron/codebase", "schedule": "17 * * * *" }` and `"api/cron/codebase.js": { "maxDuration": 60 }`. Nothing else.
6. **`api/_tests/verify-codebase.mjs` (new):** offline, every fetch stubbed, an unstubbed URL throws. Named cases:
   - `mapReleases`: a draft dropped; a prerelease flagged; an `http:` or `javascript:` URL dropped; a non-github.com URL dropped; the channel carried.
   - `mapMilestone`: an exact title match; `fcmp++ hf followup` not matched; counts carried; no percentage field.
   - `mapMerged`: a merged PR kept; a closed-unmerged PR dropped; an issue dropped; newest merge first; the cap holds.
   - Cron: no secret or a wrong one → 401; a normal run makes exactly 4 calls; a failed releases call keeps that channel's stored list; a failed milestone lookup uses the stored number for the issues call; everything fails → 500, no write; the log line's shape.
   - Serving: a live store → the envelope with **0 calls to `api.github.com`**; an empty store → degraded 200 `status: "unavailable"`, `s-maxage=30`; an unknown query key → 400.
7. **`.github/workflows/ci.yml`:** one step after "Gate: no CORS on api", in the same shape: "Gate: codebase feed job" (`node ../api/_tests/verify-codebase.mjs`). Nothing else.

**OUT (non-goals)**

- Any page, client code or bundle change (the surface is U4 on `v7`); U2 (community feeds); pull-request streams from repos other than the milestone; meeting logs and chat sources; a GitHub token.

## 4 · CONSTRAINTS

- Stop at the local commit. Push only on Aqua's go-ahead. Never merge, never push to `main`. Ask before any Vercel deployment (the PR preview builds by itself).
- Classify reds (a) or (b). Assertion changes are allowed only for: the new `verify-codebase.mjs`; the one CI step; and `verify-nodes.mjs` §13a, the pinned count of `vercel.json` `functions` entries, from 6 to 7 for `api/cron/codebase.js` (comment: "U1 -17: 6 -> 7 for api/cron/codebase.js"; -16 made it 6). Any other existing gate that goes red means STOP.
- **Honesty:** stressnet releases carry `channel: "stressnet"` and never appear under `mainnet`; the milestone carries raw counts and GitHub's `updatedAt`, no percentage; a non-live answer always carries `status: "unavailable"`.
- **Budget:** at most 4 GitHub calls per run, hourly; the serving path makes none (asserted).
- **Bundle:** 0 B delta. Any change → STOP.
- **Self-closing handoff:** once the PR number `N` exists, ONE stamp commit sets `SITE_PR = N`, adds the LOG line (`- XMRIRISH-20261216-17 · done — v6 · #N …`), and closes this file: frontmatter `status: done`, `archived: true`, `archived-closed: <date>`; §7 `status: done`, `pr:` link, `commits:` list.
- **Fix rounds:** each fix is ONE new commit on top, no amend, rebase or force-push; update §7 `commits:` and add a "fix round n" note to §8; stop for Aqua's go-ahead before pushing.

## 5 · DONE-CRITERIA

- [x] `/api/feeds?src=codebase` reads the store only, with zero GitHub calls asserted.
- [x] `/api/cron/codebase` refuses without the secret, makes at most 4 calls, carries forward failed sources, and never blanks good data.
- [x] Stressnet never labelled mainnet; no percentage field anywhere.
- [x] `verify-codebase.mjs` covers every case in §3.6 by name (plus empty-200 non-blanking cases, `39/0`); `vercel.json` and `ci.yml` gain exactly their entries; `_releases-core.js` gains only the export.
- [x] **Gates (Node 22):** `typecheck` · `build` (27 + 404.html, 17 sitemap URLs) · `verify:static` (26/26) · `verify:bundle` (31/31, 0 B delta) · all 12 `api/_tests` (`verify-codebase` 39/0, `verify-nodes` 105/12/1/0, `verify-bounded` 12/12, `verify-cors` 25/0, `verify-releases-pipe` 83/0, `verify-x` 73/0, `verify-status` 33/6/0, `verify-feeds`/`verify-history`/`verify-markets`/`verify-nodehealth`/`verify-tx-parse` pass) · all 6 offline app gates. No browser gate is touched; the PR's CI runs the full suite.
- [x] §7 filled. ONE local commit; after the PR number exists, ONE stamp-and-close commit.

## 6 · VERIFY COMMANDS

```
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
git diff --stat origin/main
```

**Before merge** (Claude checks the PR's Vercel preview): `/api/feeds?src=codebase` → 200 `status: "unavailable"` (the preview's store has no codebase blob yet); `/api/feeds?src=codebase&foo=1` → 400; `/api/cron/codebase` without the secret → 401; the X, commits and `/api/xmr` routes unchanged; the PR's CI green on all 7 checks.

**After merge** (Claude checks production): after the first hourly run, `src=codebase` → `status: "live"` with both release channels, the `fcmp++ hf` counts and merged pull requests, each checked against GitHub; the runtime log's `[codebase]` line; the label reads `v6 · #N`.

## 7 · REPORT

status: done
archived-closed: 2026-12-16
pr: https://github.com/aqua-019/satoshis-vision-v1/pull/245
commits: `12e6adc` (`12e6adc06bb8281c3fa754569e131dc9d885dec6`, implementation) + stamp-and-close commit (`SITE_PR = 245`, `handoffs/LOG.md` line, handoff close)
base SHA: `32a82725a8955b08e34b2efc9466fe9ce0225273` (`origin/main`, #244 merge)
node version(s): Node `v22.24.0` (all §6 gates run explicitly under Node 22)
cases → test names (§3.6, `api/_tests/verify-codebase.mjs`: `39 passed · 0 fixtured · 0 skipped · 0 failed`):
  - `mapReleases` & core constants (`§1 · mapReleases & core constants`, 9): `GH_HEADERS` exported from `api/_releases-core.js` with `User-Agent` and `Accept`; `RELEASE_SOURCES` & `MILESTONE_SOURCE` frozen with exact values, `CODEBASE_KEY = 'xmri:codebase:v1'`, caps `10/20/200`; draft dropped while non-drafts kept; `prerelease` `true` vs `false` flagged; `http:`, `javascript:`, `evil.example`, and `github.com.evil.example` URLs all dropped; `name` falls back to `tag` when empty/null; `channel` carried (`mainnet` vs `stressnet`); title > `200` chars trimmed to `<= 200` ending in `'…'`; newest-first sort before slice & `RELEASES_PER_REPO = 10` cap.
  - `mapMilestone` (`§2 · mapMilestone`, 5): exact title match (`'fcmp++ hf'` and `'  FCMP++ HF  '`); `'fcmp++ hf followup'` rejected alone and skipped when both exist; `number`, `title`, `openItems`, `closedItems`, `updatedAt`, `dueOn`, `url` carried; no percentage/progress/ratio field (`Object.keys(ms)` strictly 7 keys); rejects non-`github.com` / non-`https:` milestone URLs.
  - `mapMerged` (`§3 · mapMerged`, 4): merged PR kept with exact `{ number, title, mergedAt, url, author }`; closed-unmerged PR (`merged_at: null`) and plain issue (no `pull_request`) dropped; title > `200` chars trimmed with `'…'` and non-`github.com` / non-`https:` URLs dropped; newest-merge-first sort before slice across 25 items (`updated_at` reversed) & `MERGED_MAX = 20` cap.
  - Cron (`§4 · Cron (/api/cron/codebase)`, 15): `CRON_SECRET` unset -> `401` (0 fetches, 0 writes); missing/wrong `Authorization` -> `401` (0 fetches, 0 writes); KV read HTTP 500 -> `500` (0 GitHub calls, 0 writes); normal run -> `200`, makes 4 exact `api.github.com` calls with `GH_HEADERS`; writes `xmri:codebase:v1` (`v: 1`, `polledAt`, separated `mainnet`/`stressnet`, 7-key `milestone`, `merged`); normal run log `[codebase] releases=2 milestone=ok merged=1 calls=4`; mainnet 503 & stressnet 503 tested separately (keeps stored channel list, refreshes other); failed `/milestones` lookup with stored `milestone.number` -> uses stored number for `/issues` (4 calls, `milestone=kept`, updates `merged`); failed `/milestones` on empty store -> skips `/issues` (3 calls, `milestone=none`); everything fails (503) -> `500`, 0 writes, prior blob untouched; sentinel upstream error text never appears in HTTP responses or console logs; empty `200 []` for mainnet releases, stressnet releases, and issues each preserves non-empty stored lists and counts as not recovered (`500` & 0 writes when sole 200).
  - Serving (`§5 · Serving (/api/feeds?src=codebase)`, 6): live store -> `200` `{ source: "codebase", status: "live", polledAt, releases, milestone, merged }` + `Cache-Control: s-maxage=300, stale-while-revalidate=3600` + stressnet separate + no percentage field + **0 calls to `api.github.com`**; empty, unconfigured, and error store -> degraded `200` `{ source: "codebase", status: "unavailable", polledAt: null }` + `s-maxage=30`; unknown query keys (`?src=codebase&foo=1` and `?src=codebase&n=5`) -> `400` `{ error: "unknown parameter" }` (0 fetches); non-vacuity KV reads (`3 > 0`) and `0` calls to `api.github.com` across the entire serving section.
changed gate assertions (before → after):
  - `api/_tests/verify-nodes.mjs` §13a (pre-approved in §4): `vercel.json functions` count `6 → 7` (`U1 -17: 6 -> 7 for api/cron/codebase.js`); `105 passed · 12 fixtured · 1 skipped · 0 failed`.
  - `api/_tests/verify-codebase.mjs` *(new)*: `0 → 39` assertions across 5 named sections, strictly offline (unstubbed `fetch` throws).
  - `.github/workflows/ci.yml` (`build` job): `+1` `if: always()` step right after `"Gate: no CORS on api"` — `"Gate: codebase feed job"` (`node ../api/_tests/verify-codebase.mjs`).
bundle before/after (`verify-bundle.mjs` 31/31 PASS, **0 B delta** across all metrics):
  - `totalJsRaw`: `1,335,496 B` → `1,335,496 B` (`0 B`; ceiling `1,335,750`)
  - `eagerJsRaw`: `268,445 B` → `268,445 B` (`0 B`; ceiling `280,000`)
  - `lazyJsRaw`: `1,067,051 B` → `1,067,051 B` (`0 B`; ceiling `1,067,250`)
  - `eagerJsGz`: `90,547 B` → `90,547 B` (`0 B`; ceiling `96,000`)
  - `cssGz`: `21,374 B` → `21,374 B` (`0 B`; ceiling `21,700`)
files touched:
  - Added (4): `api/_codebase-core.js`, `api/cron/codebase.js`, `api/_tests/verify-codebase.mjs`, `handoffs/HANDOFF-XMRIRISH-20261216-17.md`
  - Modified (5): `api/_releases-core.js`, `api/feeds.js`, `api/_tests/verify-nodes.mjs`, `vercel.json`, `.github/workflows/ci.yml`
  - Confirmed untouched in `12e6adc`: `app/src/**`, `app/src/data/siteVersion.ts` (stamped `SITE_PR = 245` in the follow-up commit), `handoffs/LOG.md` (stamped in the follow-up commit), `CLAUDE.md`, and all other `verify-*.mjs` files.
GitHub calls per run and per hour (with the releases cron):
  - `/api/cron/codebase` (`17 * * * *`, 1 run/hr): `<= 4` GitHub calls/run (`2` `/releases?per_page=10`, `1` `/milestones?state=all&per_page=100`, `1` `/issues?milestone=<n>&state=closed&sort=updated&direction=desc&per_page=50`, or `3` when no milestone number is available) = **`<= 4` calls/hour**.
  - `/api/feeds?src=codebase`: **`0`** GitHub calls (store-only read of `xmri:codebase:v1`).
  - Combined with `/api/cron/releases` (`*/10 * * * *`, 6 runs/hr × `<= 4` calls/run = `<= 24` calls/hr): **`<= 28` of `60` calls/hour** shared unauthenticated GitHub egress budget.
open questions: none

## 8 · LOOP FEEDBACK

1. **Brief correction — empty-200 list preservation in `api/cron/codebase.js`:** a successful (`200`) GitHub response whose mapped result is empty (`[]`) for `mainnet` releases, `stressnet` releases, or `merged` PRs now preserves any non-empty stored list and counts that source as not recovered (preventing a transient empty or filtered `200 []` response from blanking good stored data; returning `500` with `0` writes if no other source recovered). Covered by 3 new cases in `api/_tests/verify-codebase.mjs` §4 (`39/0`).
