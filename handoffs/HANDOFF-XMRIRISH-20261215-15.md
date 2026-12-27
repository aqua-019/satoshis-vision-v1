---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261215-15
branch: chore/v7-release-number
target: v7
status: done
archived: true
archived-closed: 2026-12-15
written_by: cowork
owner: neon
---

# HANDOFF — V7 release number (r0 on v7) · the first pull request into v7

Base: `v7` at `aa4a489` (`aa4a4892d707255441ef6045ff80f211406968f9`), fast-forwarded to `main` at -14's merge commit (#240). Claude confirmed `origin/v7` == `origin/main` == `aa4a489`. If `origin/v7` is anything else when you start, STOP and report. `git fetch origin`, cut `chore/v7-release-number` from `origin/v7`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261215-15.md`. **The pull request targets `v7`, never `main`.**

**Visible change, on `v7` previews only:** the top bar and the cold-boot stamp go from `v6 · #240` to `v6 · r0`. Production is untouched: `v7` is not deployed to it.

## 1 · GOAL

- The release label becomes a number the repo owns. `SITE_REL`, written `r<k>`, counts release lines in `handoffs/LOG.md`, and `verify-releases` holds the label to the log. On `v7` it stays at `r0` until the V7 release writes `r1` (Aqua's ruling, Nov 22; design in `claude/V7-RELEASE-NUMBER.md`).
- CI runs on `v7`: on pull requests into it and on pushes to it.
- This is the first pull request into `v7`, and it proves the path: CI on `v7`, the `v7` close rules, and `LOG-LINE:` / `NOTES:` in §7 instead of a LOG.md edit.

## 2 · CONTEXT

- **Design:** `claude/V7-RELEASE-NUMBER.md` (Aqua can paste it). Its essentials are restated here; it was measured on `63fde661`, so re-measure line numbers.
- **Today, on `v7` (= `main`) at `aa4a489`** (line numbers re-measured there):
  - `app/src/data/siteVersion.ts:99` is `export const SITE_PR = 240;`. `main` bumps it in every handoff until the release.
  - `:108` is ``SITE_VERSION = `${SITE_ERA} · #${SITE_PR}` ``.
  - Consumers: the top bar (`NavTop.tsx:352`) and the cold-boot stamp (`ColdBootConsole.tsx:532` and `:746`).
  - `verify-releases.mjs` §6 (~:116–123) asserts the PR-keyed label shape. §8 (~:227–263) holds `SITE_PR` to LOG.md (`logMax <= SITE_PR <= logMax + 1`).
- **LOG patterns:**
  - Any handoff line: `/^- XMRIRISH-\d{8}-\S+ · /`
  - A release line: `/^- XMRIRISH-\d{8}-\S+ · done · r(\d+) — /`. No line matches it today.
- **The `v7` close rules:**
  - A track handoff on `v7` never touches `handoffs/LOG.md`, `SITE_PR`, `CLAUDE.md` or the archive.
  - Its §7 carries `LOG-LINE:` and `NOTES:`, which the release into `main` folds in.
  - There is no M11 stamp on `v7`.
- **After -14:** CI runs as shards under the `hardening gates` summary job, and `verify:static` is 26 gates.
- **Open, and Aqua's call:** the letter (`r`); whether the era flips to `v7` in the foundation handoff or at the release. This handoff leaves the era at `v6`.

## 3 · SCOPE

**IN**

1. **`app/src/data/siteVersion.ts`:**
   - Add `export const SITE_REL = 0;`.
   - Set ``SITE_VERSION = `${SITE_ERA} · r${SITE_REL}` ``.
   - Update the header comment: why `r`; the zero state on `v7`; that the release into `main` writes `r1` and retires `SITE_PR`.
   - **Do not touch lines 95 to 100:** the `SITE_PR` comment and constant, with their blank neighbours. `main` edits line 99 in every handoff, and an untouched neighbourhood keeps each merge of `main` into `v7` clean.
   - The file stays a leaf that imports nothing.
2. **`app/verify-releases.mjs`:**
   - §6: `SITE_VERSION` matches `^v\d+ · r\d+$` and equals `` `${SITE_ERA} · r${SITE_REL}` ``.
   - §6b: re-point its use of `SITE_PR`.
   - §8, rewritten to these rules:

   | Rule | Fails with |
   |---|---|
   | At least 60 handoff lines are found | The log is unreadable or its shape changed |
   | Zero state: with `SITE_REL` at 0, no line carries a release number, and the next three rules don't run | A release shipped and the label sits still |
   | `SITE_REL` above 0: the release numbers read 1, 2, 3 … up to `SITE_REL`, in file order | Not 1, 2, 3 … in order; the label moved with no release line; the label is ahead of the log |
   | `SITE_REL` above 0: the last handoff line is a release line | The last line carries no release number |
   | `SITE_REL` above 0: `SITE_REL` equals the last release number | A release shipped and the label sits still |

   - The twelve cases run inside the gate against inline fixture text, each named:

   | Case | Release numbers in file order | Last line is a release | `SITE_REL` | Result |
   |---|---|---|---|---|
   | Not armed | none | n/a | 0 | pass |
   | Not armed, label moved | none | n/a | 1 | fail |
   | First release | 1 | yes | 1 | pass |
   | Release shipped, label still | 1 | yes | 0 | fail |
   | Label ahead | 1 | yes | 2 | fail |
   | Second release | 1, 2 | yes | 2 | pass |
   | Gap | 1, 3 | yes | 3 | fail |
   | Duplicate | 1, 1 | yes | 1 | fail |
   | Out of order | 2, 1 | yes | 1 | fail |
   | Starts above 1 | 2 | yes | 2 | fail |
   | A plain line last | 1, then a plain line | no | 1 | fail |
   | Folded track lines, then a release | 1, plain, plain, 2 | yes | 2 | pass |

   - The real LOG.md passes with `SITE_REL` at 0.
3. **`app/verify-releases-dom.mjs` §5:**
   - The top-bar label is asserted `^v\d+ · r\d+$`.
   - Its "label agrees with the release notes by pull-request number" check is re-pointed to the release number in the newest note's title, in the fixture.
4. **`app/verify-coldboot.mjs` §9d:** parse `SITE_ERA` and `SITE_REL`; expect `` `${era} · r${rel}` ``.
5. **`app/verify-bundle.mjs`:** re-measure only. The label is a few bytes shorter in the eager entry; raise no ceiling.
6. **`.github/workflows/ci.yml`:** add `v7` under both `pull_request.branches` and `push.branches`. The design names pull requests; the push trigger is added so every merge into `v7` gets its own CI run, as `main` does. Nothing else in the workflow changes.
7. **`app/src/layout/NavTop.tsx` and `app/src/coldboot/ColdBootConsole.tsx`:** owned by this handoff, so no other worker edits them. They import `SITE_VERSION` and should need no edit; if either does, say why in §7.

**OUT (non-goals)**

- `handoffs/LOG.md`, `SITE_PR` and lines 95 to 100 of `siteVersion.ts`, `CLAUDE.md`, the archive.
- The era (it stays `v6` until the release) and the letter (`r`, Aqua's call).
- The release into `main`.
- Any other page, the foundation, new dependencies.

## 4 · CONSTRAINTS

- The pull request goes into `v7` only. Stop at the local commit. Push only on Aqua's go-ahead. Never merge. Never push to `main` or `v7` directly. Ask before any Vercel deployment (the `v7` branch preview builds by itself on push; that's not one you start).
- Classify reds (a) or (b). Assertion changes are allowed only for:
  - `verify-releases` §6, §6b and §8, as above;
  - `verify-releases-dom` §5;
  - `verify-coldboot` §9d.

  Anything else means STOP.
- **Retired checks, for the V5 ledger:** the two `SITE_PR` assertions in `verify-releases` §8 and the PR-keyed label check in `verify-releases-dom` are retired (Aqua, Nov 22). State the count identity in §7: checks before − retired + added = after.
- **Honesty:** `verify-allreal-dom`, `verify-degraded` and `verify-feedstatus` stay green.
- **Bundle:** it should shrink. Raises are pre-approved only if a ceiling fails by under 250 B, rounded up to the next 250 B. Beyond that, STOP.
- **No M11 stamp:** on `v7`, `SITE_PR` and LOG.md are never touched.
- **`ci.yml` (lessons from -14):** add `v7` to the two branch lists and change nothing else. No new jobs or steps. The workflow-level `defaults.run.working-directory` is `app`, so any job without a checkout fails to start (-14 fix round 2). `verify-shards` passing does not prove a job can start: only the pull request's own CI run proves a `ci.yml` change. If no CI run appears on the pull request after the push, STOP and report. Don't work around it.
- **New gate files:** none are expected (the twelve cases are inline fixtures). If you add one anyway, put it in exactly one shard in `app/scripts/ci-shards.mjs`; `verify-shards` must pass.
- **Fix rounds:** if a check fails after the push, each fix is ONE new commit on top of the branch. No amend, no rebase, no force-push. Add a "fix round n" note to §8 (what failed, why, the fix), and stop again for Aqua's go-ahead before pushing.

## 5 · DONE-CRITERIA

- [x] `SITE_REL` is 0, and the label renders `v6 · r0` in the top bar and the cold-boot stamp (`verify-releases-dom` 74/0 and `verify-coldboot` 220/0 green under Node 22.24.0 + Chromium 148).
- [x] `git diff origin/v7 -- app/src/data/siteVersion.ts` shows no change in lines 95 to 100.
- [x] `verify-releases` enforces the rules above; all twelve cases run as named inline fixtures (+ explicit 59-line Rule 1 fail-polarity fixture); the real LOG.md passes in the zero state (`56/0` green).
- [x] `ci.yml` has `v7` under both triggers (`verify-shards` 24/0 locally), and the pull request's own CI ran: every shard and `hardening gates` green (pending push go-ahead and PR into `v7`). (section 7: run 49624224653 of #241, and every pull request into v7 since)
- [x] LOG.md and `CLAUDE.md` untouched; `siteVersion.ts` still imports nothing (`0` imports).
- [x] **Gates:**
  - `typecheck` · `build` (27 + 404.html, 17 sitemap URLs) · `verify:static` (26/26) · `verify:bundle` (31/31, 0 raises)
  - all 10 `api/_tests` green
  - the 6 offline app gates green (`verify-tiers`, `verify-cbpending`, `verify-stale`, `verify-confirmations`, `verify-txdetail`, `verify-feedcache`)
  - the touched browser gates under Node 22 + Chromium 148: `verify-releases-dom` (74/0), `verify-coldboot` (220/0), plus the honesty pair `verify-allreal-dom` (pass) and `verify-degraded` (pass; `verify-feedstatus` passed in `verify:static`)
  - the full suite is NOT run locally: the pull request's CI runs every `verify:e2e` gate plus `fit`, `mobile`, `perf-runtime`, `tracking` and `memstats` across the 5 shards (~10 min). Its result is the e2e verdict.
- [x] §7 filled, with `LOG-LINE:` and `NOTES:`. ONE local commit on `chore/v7-release-number`.

## 6 · VERIFY COMMANDS

```
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
node scripts/serve-dist.mjs &
npm run wait-preview
for f in verify-releases-dom verify-coldboot verify-allreal-dom verify-degraded; do node "$f.mjs" || exit 1; done
git diff origin/v7 -- app/src/data/siteVersion.ts
git diff --stat origin/v7
```

The full browser suite runs in the pull request's CI (5 shards + `hardening gates`), not locally.

**Before merge** (Claude checks the pull request's Vercel preview; the -14 rewrite bug only showed there):

- The top bar and the cold-boot stamp read `v6 · r0`.
- `/api/xmr/tip`, `/api/xmr/mempool` and `/api/feeds?src=commits` return 200 (sanity: v7 carries -14's API rules).
- The pull request's CI: all 5 shards and `hardening gates` green on the latest commit. Runs cancelled by a newer push don't count.

**After merge into `v7`** (Claude checks these):

- The `v7` branch preview: the top bar and the cold-boot stamp read `v6 · r0`.
- The merge's CI run on `v7` shows every shard and `hardening gates` green.
- The merge touches only the files owned in §3.

## 7 · REPORT

status: done
archived-closed: 2026-12-15
pr (into v7): https://github.com/aqua-019/satoshis-vision-v1/pull/241
commits: b70c580; merged into v7 as 41a6caf (41a6caf64c04f777bcec99cc1a3cf076a1b4352e)
CI: PR #241 run 49624224653 on b70c580 (pull_request into v7): success, 9m27s. v7 push run 49626281393 on 41a6caf: success, 14m09s. Both prove the new v7 triggers.
Independent verification (Claude, 2026-12-15, Linux, Node 22.23.5 + Chromium 158), b70c580 on top of aa4a489:
  - Scope: 6 files, parent aa4a489, 0 CR; siteVersion.ts lines 95–100 untouched and no imports; ci.yml adds only `v7` to the two branch lists; NavTop, ColdBootConsole, LOG.md, CLAUDE.md untouched; every removed assertion sits in verify-releases §6/§8, verify-releases-dom §5 or verify-coldboot §9d.
  - Gates: typecheck, build, verify:static 26/26 (verify-releases: the 12 named cases plus the 59-line Rule 1 fixture), verify:bundle 31/31 (−2 B raw), all 10 api tests, the 6 offline gates, verify-releases-dom 74/0, verify-coldboot 220/0, verify-allreal-dom, verify-degraded.
  - Mutation probes on verify-releases: SITE_REL=1 with no release line → fails (Rules 3–5); an r1 release line with SITE_REL=0 → fails (Rule 2); both together → passes.
  - PR preview: the label code builds `v6 · r0`; /api/xmr/tip, /api/xmr/mempool and /api/feeds?src=commits → 200.
After merge (Claude): v7 = 41a6caf with a tree identical to the verified one; the v7 preview serves the same bundle (index-TeAH0Jab.js, `v6 · r0`) and /api/xmr/tip → 200; production untouched (aa4a489, `v6 · #240`).
base SHA (v7): `aa4a4892d707255441ef6045ff80f211406968f9` (`origin/v7 == origin/main == aa4a489`, #240 merge)
node version(s): Node `v22.24.0` + Playwright Chromium 148 (all local gates run explicitly under Node 22 + Chromium 148)
rules → fixture case names:
  - Rule 1 (`>= 60` handoff lines; fails `"The log is unreadable or its shape changed"`): `[Below 60-line floor]` (59 lines, fail) + 60-line plain handoff prefix prepended to all 12 named cases + real `handoffs/LOG.md` (82 handoff lines, pass)
  - Rule 2 (Zero state `SITE_REL === 0`: 0 release lines & post-zero rules skipped; fails `"A release shipped and the label sits still"`): `Not armed` (pass, `postZeroRulesRan: false`), `Release shipped, label still` (fail), plus real `handoffs/LOG.md` (0 release lines, pass)
  - Rule 3 (`SITE_REL > 0`: release numbers read `1, 2, 3 …` up to `SITE_REL` in file order; fails `"the label moved with no release line"` / `"the label is ahead of the log"` / `"Not 1, 2, 3 … in order"`): pass: `First release`, `Second release`, `Folded track lines, then a release`; fail: `Not armed, label moved`, `Label ahead`, `Gap`, `Duplicate`, `Out of order`, `Starts above 1`
  - Rule 4 (`SITE_REL > 0`: last handoff line is a release line; fails `"The last line carries no release number"`): pass: `First release`, `Second release`, `Folded track lines, then a release`; fail: `A plain line last`
  - Rule 5 (`SITE_REL > 0`: `SITE_REL` equals last release number; fails `"A release shipped and the label sits still"`): pass: `First release`, `Second release`, `Folded track lines, then a release`; zero-state counterpart: `Release shipped, label still`
checks before / retired / added / after:
  - `app/verify-releases.mjs`: `45` before − `7` retired/replaced (`3` PR-keyed §6 + `4` PR-keyed §8 staleness, incl. the 2 V5-ledger retired `SITE_PR` bounds) + `18` added (`3` `r`-keyed §6 + `2` real `LOG.md` at `SITE_REL = 0` + `12` named §3.2 inline fixtures + `1` Rule-1 `<60` 59-line fixture) = **`56` after** (counting §6b line 123's in-place `SITE_PR` → `186` re-point as −1/+1 gives `45 − 8 + 19 = 56`; live run: `56 passed · 0 failed`)
  - `app/verify-releases-dom.mjs`: `74` before − `2` retired (`§5` PR-keyed format + PR-number agreement) + `2` added (`§5` `r`-keyed format + newest-note `r(\d+)` title agreement) = **`74` after** (live run: `74 passed · 0 failed`)
  - `app/verify-coldboot.mjs` (`§9d`): `220` before − `2` replaced in-place (`SITE_PR` precondition + `#`-keyed splash stamp) + `2` added (`SITE_REL` precondition + `r`-keyed splash stamp) = **`220` after** (live run: `220 passed · 0 failed`)
  - Combined across the 3 touched gates: **`339` before − `11` retired/replaced + `22` added = `350` after** (`339 − 12 + 23 = 350` counting `§6b` in-place)
changed gate assertions (before → after):
  - `app/verify-releases.mjs` §6: `/^v\d+ · #\d+$/`, `` `${SITE_ERA} · #${SITE_PR}` ``, `SITE_PR > 0` → `/^v\d+ · r\d+$/`, `` `${SITE_ERA} · r${SITE_REL}` ``, `Number.isInteger(SITE_REL) && SITE_REL >= 0`
  - `app/verify-releases.mjs` §6b: `isPrKeyed(prReleaseId(SITE_PR))` → `isPrKeyed(prReleaseId(186))`
  - `app/verify-releases.mjs` §8 (staleness gate only; `CURATED` §7 and shell `<title>` §8 untouched): `LOG.md` PR-URL floor ≥ 10 + `logMax <= SITE_PR <= logMax + 1` → `auditReleaseLog(logText, siteRel)` 5-rule log-order/zero-state gate on real `handoffs/LOG.md` + 12 named inline fixtures + explicit 59-line Rule 1 fail-polarity fixture
  - `app/verify-releases-dom.mjs` §5 (`PULLS` untouched and passed directly): `/^v\d+ · #\d+$/` + `labelPr >= newestId` → `/^v\d+ · r\d+$/` + non-vacuous `newestTitle` read parsing `/\br(\d+)\b/` (`0` when absent) and asserting `labelRel >= noteRel` (`0 >= 0` at `r0`)
  - `app/verify-coldboot.mjs` §9d: parse `SITE_ERA` + `SITE_PR` expecting `` `${era} · #${pr}` `` → parse `SITE_ERA` + `SITE_REL` expecting `` `${era} · r${rel}` `` (`"v6 · r0"`)
bundle before/after:
  - `totalJsRaw`: `1,335,496 B` → `1,335,494 B` (`-2 B` raw; ceiling `1,335,750`, 256 B headroom)
  - `eagerJsRaw`: `268,445 B` → `268,443 B` (`-2 B` raw; ceiling `280,000`)
  - `lazyJsRaw`: `1,067,051 B` → `1,067,051 B` (`0 B`; ceiling `1,067,250`)
  - `eagerJsGz`: `90,544 B` → `90,551 B` (`+7 B` gz; ceiling `96,000`)
  - `cssGz`: `21,374 B` → `21,374 B` (`0 B`; ceiling `21,700`)
  - `verify:bundle`: `31 passed · 0 failed` (0 ceiling raises; `verify-bundle.mjs` untouched)
files touched (NavTop / ColdBootConsole: changed or not, and why):
  - Modified: `app/src/data/siteVersion.ts` (added `SITE_REL = 0`, switched `SITE_VERSION` to `` `${SITE_ERA} · r${SITE_REL}` ``, updated header comment within lines 28–89; **0 diff and 0 line shift in lines 95–100**; `0` imports), `app/verify-releases.mjs`, `app/verify-releases-dom.mjs`, `app/verify-coldboot.mjs`, `.github/workflows/ci.yml` (`- v7` added under `on.pull_request.branches` and `on.push.branches`), plus `handoffs/HANDOFF-XMRIRISH-20261215-15.md`.
  - `NavTop.tsx` and `ColdBootConsole.tsx`: **unchanged (`0` edits)**. Both consume `{SITE_VERSION}` verbatim (`NavTop.tsx:52,352`, `ColdBootConsole.tsx:73,532,746`) with zero `#`-format parsing or assumptions.
  - Confirmed untouched: `handoffs/LOG.md`, `CLAUDE.md`, `app/verify-bundle.mjs`, archive.
  - Gate runs (Node `v22.24.0` + Chromium 148): `typecheck` pass · `build` (27 routes + `404.html`, 17 sitemap URLs) pass · `verify:static` 26/26 pass (`verify-releases` 56/0, `verify-shards` 24/0, `verify-feedstatus` pass) · `verify:bundle` 31/31 pass · all 10 `api/_tests` pass · all 6 offline app gates pass · `verify-releases-dom` 74/0 · `verify-coldboot` 220/0 · `verify-allreal-dom` pass · `verify-degraded` pass. Independent diff/gate review (`reviewer` worker): `APPROVE` (0 findings).
LOG-LINE:
  - XMRIRISH-20261215-15 · done · v7 — v6 · r0 repo-owned release counter (`SITE_REL = 0` on `v7`, `SITE_PR = 240` lines 95–100 preserved for clean `main`->`v7` merges): added `SITE_REL` and switched `SITE_VERSION` to `${SITE_ERA} · r${SITE_REL}` in `app/src/data/siteVersion.ts` (0 imports, `NavTop.tsx` and `ColdBootConsole.tsx` unchanged); rewrote `verify-releases.mjs` §6/§6b/§8 (`auditReleaseLog` 5-rule log-order/zero-state gate + 12 named inline fixtures + `<60`-line floor check), `verify-releases-dom.mjs` §5 (`^v\d+ · r\d+$` + `r<k>` title parity against untouched `PULLS`), and `verify-coldboot.mjs` §9d (`SITE_ERA`/`SITE_REL`); added `v7` `pull_request` and `push` triggers in `.github/workflows/ci.yml` · PR #<PR_NUMBER> (v7)
NOTES:
  - `v7` track handoff: `handoffs/LOG.md`, `CLAUDE.md`, `SITE_PR` (`app/src/data/siteVersion.ts:95-100`), and archive untouched per `v7` close rules; no M11 stamp on `v7`. `LOG-LINE:` and `NOTES:` staged here for the future `r1` release fold into `main`.
  - Retired PR-keyed checks (V5 ledger): `verify-releases.mjs` §8 (`SITE_PR >= logMax`, `SITE_PR <= logMax + 1`) and `verify-releases-dom.mjs` §5 PR-number label agreement check (re-pointed to `r(\d+)` on newest note title, defaulting to `0` when absent).
  - `ci.yml` adds `- v7` only under `on.pull_request.branches` and `on.push.branches` (`verify-shards` 24/0 locally); actual `v7` workflow trigger execution is verified on the PR's own CI run after push.
open questions: none

## 8 · LOOP FEEDBACK

- Per Aqua's clarification on §3.3 (`verify-releases-dom.mjs` §5): kept inline `PULLS` untouched and passed `{ items: PULLS }` directly; re-pointed the agreement check to read `r(\d+)` from the newest note's title (`0` when absent, non-vacuous if the row is missing) and assert `labelRel >= noteRel` (`0 >= 0` at `r0`).
- Local `verify:bundle` confirmed `-2 B` raw (`totalJsRaw` 1,335,494 / 1,335,750, `lazyJsRaw` 1,067,051 / 1,067,250) with 0 ceiling raises; `eagerJsGz` rose `+7 B` (`90,544 -> 90,551`, 5,449 B headroom under 96,000) from gzip encoding of `r0` vs `#240`.
- Remember: after push, PR targets **`v7`** (never `main`), and if no CI run appears on the PR after push, STOP and report per §4.
- §7 was filled before the push, so this handoff needed a follow-up close PR. From -16 on, handoffs close themselves: §7 is final in the handoff's own PR (on main, in the M11 stamp commit), and post-merge facts go into the next brief.
