---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261220-18
branch: chore/v7-sync-main-and-mockups
target: v7
status: done
archived: true
archived-closed: 2026-12-20
written_by: cowork
owner: claude-code
---

# HANDOFF — V7-01 · bring `v7` level with `main`, and pin the five final mockups in the repo

Base: `origin/v7` at `6b7cf3f` (`6b7cf3f57cf2244bf3afd2ef9cf743b98fee3886`, the #243 merge). `origin/main` at `6a0d53a` (`6a0d53a542c23264630d667d57a947e73ea33b0c`, the #245 merge). Their merge base is `aa4a489` (`aa4a4892d707255441ef6045ff80f211406968f9`, the #240 merge).

`git fetch origin` first. If `origin/v7` is not `6b7cf3f`, STOP and report. If `origin/main` has moved past `6a0d53a`, merge the newer head and record its SHA in §7. Cut `chore/v7-sync-main-and-mockups` from `origin/v7` and write this file to `handoffs/HANDOFF-XMRIRISH-20261220-18.md`. **The pull request targets `v7`, never `main`.**

This is the first V7 handoff run by Claude Code under AquaStack V5; -14 to -17 ran elsewhere. It is a flat run. The lead does Part A alone, because one context has to own the merge. Part B may go to one worker.

**Visible change:** none in production. On the `v7` preview the label stays `v6 · r0`, and the two server-side feed jobs that `main` gained arrive on `v7`.

**For Aqua, at merge time:** merge this pull request with a merge commit, not a squash or a rebase. A squash drops `main` from `v7`'s history and the same conflicts return at the next sync.

## L2 RESOLUTION (answers to -17's ledger)

- **VERIFY.** #244 and #245 merged to `main` on 16 Dec; their production deployments are Ready for `32a8272` and `6a0d53a` (Vercel records, re-read 20 Dec). Production read `v6 · #245` on 16 Dec.
- **ANSWERS.** -17 §8 item 1 (keep the stored list when a 200 answers empty): accepted as built.
- **FINDINGS.** `v7` has not moved since #243. `main` has not moved since #245.
- **FOLDS.** None.

## 1 · GOAL

- `v7` contains everything on `main`: `origin/main` is an ancestor of the branch, every `v7`-only change from #241 and #243 survives, and every gate is green on the result.
- The five final V7 mockups are files in the repo under `docs/v7-mockups/`, each pinned to an artifact version and a SHA-256, with a README that says what each is authoritative for. Later handoffs cite them by path and line instead of asking for an attachment.

## 2 · CONTEXT

Measured by L2 on 20 Dec from raw files and Vercel records. L2 does not run git on this repo, so the items marked "not measured" are yours to measure.

- **`v7` since `aa4a489`:** #241 (the release number: `SITE_REL`, `v6 · r0`, `v7` added to `ci.yml`'s two branch lists; six files) and #243 (the close of -15).
- **`main` since `aa4a489`:** #242 (the close of -14), #244 (the X feed job) and #245 (the codebase feed job). Each stamped `SITE_PR` and added a line to `handoffs/LOG.md`.
- **Byte-identical on both branches:** `CLAUDE.md` (113,307 B), `.claude/settings.json`, `handoffs/_TEMPLATE.md`. None of them can conflict. If one does, STOP.
- **`app/src/data/siteVersion.ts`:** on `main`, 6,448 B with `export const SITE_PR = 245;`. On `v7`, 6,625 B with `SITE_REL` at 0 and `SITE_ERA` still `"v6"`. -15 left the `SITE_PR` lines on `v7` untouched, so this file may merge cleanly.
- **`handoffs/LOG.md`:** 304,062 B on `main`, 300,572 B on `v7`. No `v7` handoff edits it.
- **Not measured:** the list of files each side changed. Get it with `git diff --name-only aa4a489 origin/v7` and `git diff --name-only aa4a489 origin/main`. The paths in both lists are where conflicts can occur.
- **Precedent for Part B:** `docs/v6-mockups/README.md`. Follow its shape: a table of files, then what is real and what is a placeholder in each.

**The five mockups.** All were made in the XMR.IRSH project and ruled final by Aqua (Boot and Home, the Tree: 20 Dec).

| Save as | Artifact | Version to pin | About | Authoritative for |
|---|---|---|---|---|
| `boot-home.html` | https://claude.ai/artifact/Jc2y9YV2hfzYjZdStz553v | `1797824486-05b2` | 129 KB | The boot and Home |
| `moneromempool.html` | https://claude.ai/artifact/PKf4YuWxaRE6X7hodvVGFo | `1795890379-f232` | 240 KB | MoneroMempool, desktop |
| `moneromempool-phone.html` | https://claude.ai/artifact/RChw8NouU8fn7wwMS6oFpH | `1797096595-d954` | 268 KB | MoneroMempool, phone (release 7.1, not 7.0) |
| `updates.html` | https://claude.ai/artifact/8kuhoxj9VL9esuFTBPHR3H | `1797094348-8a6e` | 158 KB | The Updates page, which lands at `/future` |
| `tree.html` | https://claude.ai/artifact/DFWpPSBaDiZ81LfEFL87BE | `1797266156-2691` | 747 KB | The Tree, a new route under Updates (name not yet ruled) |

Facts the README must carry, beyond the table:

- **Boot and Home ships as:** the Console landing, ring console on, 1.6 million dots, 7.5 seconds, camera on. The mock bar and the other three landings (Signal, Chain, Ledger) are not built.
- **What is real in `boot-home.html`:** its numbers are one snapshot of the site's own API (16 Dec 2026, 16:09 UTC). Ring verification is a model and says so. The live tail is a replay of that snapshot. The X posts are layout only.
- **Refresh:** the live tail follows the site's 3-second fast tier.
- **The doors:** the Tree door keeps the data in the mockup; it does not follow the daily checks.
- **Phone:** every phone layout belongs to 7.1.
- **These are pictures, not code to copy.** Nothing under `docs/v7-mockups/` is imported, bundled, routed or served.

## 3 · SCOPE

**IN — Part A, the sync**

1. `git merge --no-ff origin/main` on the branch, resolved by the rules in §4.
2. Nothing else. No hand edits outside conflict hunks.

**IN — Part B, the mockups**

3. Read each artifact by its link with the Artifact tool and save the page's full source, unchanged, to `docs/v7-mockups/<name>`. If the version you are served is not the one in the table, save it anyway and record both ids in §7.
4. `docs/v7-mockups/README.md`: the table (file, artifact link, version id, bytes, SHA-256, authoritative for) and the facts listed in §2.
5. This handoff file, §7 filled.

**OUT (non-goals)**

- Any change under `app/src/`, `api/` or `vercel.json` that the merge did not bring.
- Editing `handoffs/LOG.md`, `SITE_PR`, `SITE_REL`, `SITE_ERA`, `CLAUDE.md` or anything under `.claude/` by hand.
- Building anything from the mockups. Editing a mockup's source, even to tidy it.
- The X account list. It waits on Aqua confirming the X token and billing.
- Any phone work.

## 4 · CONSTRAINTS

- **Git:** stop at the local commits. Push only on Aqua's go-ahead. Never merge. Never push to `main` or `v7` directly; the cloud proxy does not stop you, so this rule is yours to keep. No amend, no rebase, no force-push. Ask before any Vercel deployment (the branch preview builds by itself on push).
- **Conflict rules, in order:**
  1. Changed on one side only: git takes it. Nothing to do.
  2. Changed on both sides and merged cleanly: accept, list the path in §7, and re-read the result for `siteVersion.ts`, `ci.yml` and `LOG.md`.
  3. A textual conflict in `app/src/data/siteVersion.ts`: keep `v7`'s structure and take `main`'s `SITE_PR` value. `SITE_REL` stays 0 and `SITE_ERA` stays `"v6"`.
  4. A textual conflict in `.github/workflows/ci.yml`: take `main`'s content and keep `v7` in both branch lists. Nothing else.
  5. A textual conflict in `handoffs/LOG.md` or a handoff file: keep every line from both sides, `main`'s lines in `main`'s order. Invent nothing.
  6. A textual conflict anywhere else (any `verify-*.mjs`, `app/scripts/ci-shards.mjs`, `app/src/`, `api/`): do not resolve it. `git merge --abort`, STOP, and return `QUESTION:` naming the file and what each side changed.
- **Reds after the merge:** classify each. (a) Your resolution caused it: fix it inside the rules above. (b) A gate from one side fails on content from the other: STOP and return `QUESTION:`. No assertion change and no bundle ceiling raise is pre-approved.
- **Mockup files:** no seat reads one whole. They are 129 KB to 747 KB. Use `wc -c`, `sha256sum` and `grep -c`. Before the commit, test each new file against `LINEAGE_RX` from `app/verify-future.mjs`. A match means STOP: do not commit that file, return `QUESTION:`.
- **If the session cannot read artifacts:** ask Aqua to attach the five with `/artifacts`. If that fails too, finish Part A, leave Part B out, STOP and say so.
- **Feeds on previews:** the X and codebase feed endpoints from `main` may answer with their empty states on a preview. Their token and store are Aqua's to set. Never read, print or ask for a token or an environment value. An empty state is not a red; a failing gate still is.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths anywhere.
- **Fix rounds:** if a check fails after the push, each fix is ONE new commit. Add a "fix round n" note to §8 (what failed, why, the fix) and stop again for the go-ahead.
- **Pull request number:** predict it at write-back (the repo's highest issue or pull request number plus one) for §7's `pr:` line. State the real number in your final message. On a miss, report `PREDICTED N, GOT M` and commit nothing more.

## 5 · DONE-CRITERIA

- [x] `git merge-base --is-ancestor origin/main HEAD` exits 0, and `git merge-base --is-ancestor 6b7cf3f HEAD` exits 0.
- [x] `git grep -nE '^(<<<<<<<|>>>>>>>)( |$)' -- . ':!docs/v6-mockups' ':!docs/v7-mockups'` prints nothing.
- [x] `git diff --name-only origin/main HEAD` lists only: the paths in `git diff --name-only aa4a489 6b7cf3f`, the six files under `docs/v7-mockups/`, and this handoff file. Any other path: STOP.
- [x] `siteVersion.ts`: `SITE_REL` is 0, `SITE_ERA` is `"v6"`, `SITE_PR` equals `main`'s value. The built label is `v6 · r0`.
- [x] `git diff origin/main HEAD -- .github/workflows/ci.yml` shows `v7` added to the two branch lists and nothing else.
- [x] `CLAUDE.md`, `.claude/` and `handoffs/_TEMPLATE.md` are unchanged against `origin/v7`.
- [x] Gates: `typecheck`, `build`, `verify:static`, `verify:bundle` (0 raises), every `api/_tests/verify-*.mjs`, and the six offline app gates, all green.
- [x] `docs/v7-mockups/` holds exactly five `.html` files and `README.md`. `sha256sum docs/v7-mockups/*.html` matches the README line for line.
- [x] `LINEAGE_RX` matches none of the six new files and not this handoff file (`verify-future` green inside `verify:static`). (Premise corrected in §7: `verify-future` is a `verify:e2e` member, not `verify:static`; run standalone, 159/0.)
- [x] §7 is complete: every conflict and how it was resolved, the both-sides list, the SHA-256 table, `LOG-LINE:` and `NOTES:`.
- [ ] Three commits on the branch: the merge, the mockups, this handoff. After the go-ahead: pushed, the pull request into `v7` opened, and its own CI run green on the latest commit (all 5 shards and `hardening gates`). If no CI run appears, STOP.

## 6 · VERIFY COMMANDS

```
git fetch origin
git diff --name-only aa4a489 origin/v7 | sort > /tmp/v7.txt
git diff --name-only aa4a489 origin/main | sort > /tmp/main.txt
comm -12 /tmp/v7.txt /tmp/main.txt
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache; do node "$f.mjs" || exit 1; done
cd .. && sha256sum docs/v7-mockups/*.html && wc -c docs/v7-mockups/*
git merge-base --is-ancestor origin/main HEAD && echo MAIN-IS-IN
git diff --name-only origin/main HEAD
git diff --stat origin/v7
```

If Chromium is available in the session, also run `verify-releases-dom`, `verify-coldboot`, `verify-allreal-dom` and `verify-degraded` against `node scripts/serve-dist.mjs`, as -15 did. If it is not, say so in §7; the pull request's CI is then the browser verdict. The full browser suite runs only there.

**Before merge** (L2 checks the pull request's Vercel preview): the label reads `v6 · r0`; `/api/xmr/tip` and `/api/xmr/mempool` answer 200; CI is green on the latest commit.

**After merge into `v7`** (L2 checks): the `v7` preview reads `v6 · r0`; the push's CI run on `v7` is green; production is untouched at `6a0d53a`.

## 7 · REPORT

status: done
archived-closed: 2026-12-20
pr (into v7): #246 (https://github.com/aqua-019/satoshis-vision-v1/pull/246), merged into `v7` as merge commit `99702ce` (`99702ce75b4f263839dcd97f87a30ba2f44edc78`); ran on the branch `claude/eager-meitner-5x8z2o`; CI green, per Aqua. (Predicted #246 at write-back; got #246.)
commits: 1 · `8428d6d` merge of `origin/main` (`6a0d53a`) into `v7` (`6b7cf3f`), `--no-ff` · 2 · `854dc85` the five mockups + README · 3 · this handoff (the commit that carries this file)
base SHAs (v7, main, merge base): `origin/v7` `6b7cf3f57cf2244bf3afd2ef9cf743b98fee3886` (as briefed) · `origin/main` `6a0d53a542c23264630d667d57a947e73ea33b0c` (as briefed; had not moved) · merge base `aa4a4892d707255441ef6045ff80f211406968f9` (as briefed)
node version(s): Node `v22.23.5`, npm from `npm ci` (lockfile untouched). Browser gates: Chrome for Testing `158.0.8127.88`.
conflicts (path · rule applied · what was kept): NONE. `git merge --no-ff origin/main` completed with no textual conflict, so rules 3–6 never applied and no hunk was hand-edited.
merged cleanly on both sides (paths), rule 2, each re-read after the merge:
  - `.github/workflows/ci.yml`: `v7` added the branch lists (lines 45–52), `main` added four named api gate steps (`verify-x`, `verify-bounded`, `verify-cors`, `verify-codebase`), and the hunks are ~100 lines apart. `git diff origin/main HEAD -- .github/workflows/ci.yml` is exactly `+ - v7` under `pull_request.branches` and `+ - v7` under `push.branches`, nothing else.
  - `app/src/data/siteVersion.ts`: `v7` changed the header comment (lines 28–89) and lines 101+, `main` changed line 99 only, with line 100 (blank) untouched between them, as -15 designed. Result: `SITE_ERA = "v6"` (:94), `SITE_PR = 245` (:99, main's value), `SITE_REL = 0` (:104), `SITE_VERSION = \`${SITE_ERA} · r${SITE_REL}\`` (:113).
  - `handoffs/LOG.md`: changed on `main` only (`v7` never touched it since `aa4a489`), so rule 1. Re-read anyway: the result is main's file, 304,062 B, 940 lines, last line `XMRIRISH-20261216-17 · done — v6 · #245 …`.
reds (a or b, and what was done): NONE in the tree. Three ENVIRONMENTAL launch failures, which are neither (a) nor (b), and no gate or source was changed for them: `verify-future`, `verify-allreal-dom` and `verify-degraded` each carry a LOCAL `findChrome()` that ignores `CHROME_PATH` and looks for `chromium-*/chrome-linux/chrome`. This container ships `chrome-linux64`, so they fell through to Playwright 1.60's default build (`chromium_headless_shell-1223`, absent) and then WebKit (absent) and threw before asserting anything. `verify-releases-dom` and `verify-coldboot` use `verify-lib`'s finder, which honours `CHROME_PATH`, and were green on the first run. Re-run with `PLAYWRIGHT_BROWSERS_PATH` pointed at a scratch dir holding `chromium-1243/chrome-linux/chrome` → the container's Chromium 158 (the same build the other two used): all three green. CI installs the matching Chromium, so this cannot occur there.
mockups (file · artifact version served · bytes · sha256), every served version equal to the pinned one:
  - `boot-home.html` · `1797824486-05b2` · 129,610 · `d928283d1ec6b5eff987778c02808545027cdc63046bd115c207ec8966638339`
  - `moneromempool.html` · `1795890379-f232` · 240,004 · `f10dcf9183415d3c0532ae84272b3c619e966174b517126423a21aa547978944`
  - `moneromempool-phone.html` · `1797096595-d954` · 268,331 · `df4554d2e69f6f972b731a753668287f34cd39eb430ff9f950ffcdfcf68bba94`
  - `updates.html` · `1797094348-8a6e` · 158,520 · `f7486a1d950e91f21e7873a5fd00f6c5543391271f6f7f759f66dc07dd400bc5`
  - `tree.html` · `1797266156-2691` · 747,540 · `966bbd14767acdd0e81591c801d8a1c52c4064b32dfa9d9a3f5bfd753026104a`
  Each byte count equals the size the artifact server reported for that version. Each sha256 was taken on the working file AND on the committed blob (`git show HEAD:<path> | sha256sum`), and the two agree, so neither `.gitattributes` nor line-ending handling altered a byte.
artifact access (read by link, attached, or failed): read by link. `list_files` on each link returned the served version id (all five equal the table) and then `read_file` with `paths: ["index.html"]` made the client save each page to disk whole and unwrapped. No model context ever held a file's content, which keeps §4's "no seat reads one whole" literally true. Inspected only with `wc -c`, `sha256sum`, `cmp`, `grep -c` and a node `LINEAGE_RX` test.
gates (name · result), all on the final tree (merge + mockups + this file in the working tree):
  - `typecheck` exit 0 · `build` exit 0 (17 sitemap URLs; entry chunk `index-TeAH0Jab.js`, the same hash -15 recorded for the `v7` preview) · built label `v6 · r0`: the bundle holds `const da="v6",fa=0,ha=\`${da} · r${fa}\``, and `dist/index.html` prerenders `v6 · r0` once
  - `verify:static` exit 0, all 26 members green (e.g. hero 24/0, ia 52/0, redirects 22/0, bands 52/0, prng 22/0, resilience 52/0, cbpending 27/0, csp 39/0, cors 25/0, imports 14/0, shards 24/0)
  - `verify:bundle` 31 passed · 0 failed, 0 ceiling raises (`app/verify-bundle.mjs` identical to both `origin/v7` and `origin/main`). Printed (KiB, built / ceiling): `totalJsRaw` 1304.19 / 1304.44 · `eagerJsRaw` 262.15 / 273.44 · `lazyJsRaw` 1042.04 / 1042.24 · `eagerJsGz` 88.43 / 93.75 · `cssGz` 20.87 / 21.19
  - `api/_tests/verify-*.mjs`, all 12 exit 0: bounded ✓ · codebase 39/0 · cors 25/0 · feeds ✓ · history ✓ · markets ✓ · nodehealth ✓ · nodes 105/0 (12 fixtured, 1 skipped) · releases-pipe 83/0 · status 33/0 · tx-parse ✓ · x 73/0
  - six offline app gates, all exit 0: tiers ✓ · cbpending 27/0 · stale ✓ · confirmations ✓ · txdetail ✓ · feedcache ✓
  - browser (Chromium 158 against `node scripts/serve-dist.mjs 4173`): `verify-releases-dom` 74/0 · `verify-coldboot` 220/0 · `verify-allreal-dom` 22/0 · `verify-degraded` 62/0 · `verify-future` 159/0, including §15 `no MoneroSpace lineage claim anywhere in the tree (found 0)`. The tree walk covers `docs/v7-mockups/` and this file.
  - The server's identity was proven, not assumed: `lsof` is not installed and `/proc/net/tcp` does not show this listener, so "port free" could not be measured directly. Instead: the entry chunk served equals `dist/index.html`'s, and stopping my server took `:4173` to `000` before restarting.
deps added: none (`npm ci` against the committed lockfile; no `package.json` or lockfile change)
deviations from spec:
  1. BRANCH: the work is on `claude/eager-meitner-5x8z2o`, not `chore/v7-sync-main-and-mockups`. This cloud session may push only to its assigned branch. It was cut from `origin/v7` `6b7cf3f` exactly as the brief says (it previously sat at `6a0d53a` with no commits of its own), and its upstream was unset so a bare `git push` cannot reach `v7`. The PR head will be this branch and its base `v7`.
  2. §5's parenthetical "`verify-future` green inside `verify:static`" has a false premise: `verify-future` is a `verify:e2e` member and drives a browser. So `verify:static` going green proves nothing about it. It was run standalone against the served build instead (159/0), and every new file was ALSO tested against `LINEAGE_RX` by a node script before its commit (all clean).
  3. Flat run with no worker. Part B was done by the lead, because the save-to-disk read made a worker unnecessary: no file content entered any context. No director spawned, so no spawn mode to prove. No gate script, verification tool or acceptance criterion was changed, so no mandatory re-judgment class arose.
  4. The README carries one fact beyond §2's list, because it is measured and the v6 precedent would otherwise mislead: all five mockups load a stylesheet from `fonts.googleapis.com` when opened. The v6 README says its files make no network requests; these do.
scope sweep: `git diff --name-only origin/main HEAD` = 13 paths: the 6 in `git diff --name-only aa4a489 6b7cf3f` (`ci.yml`, `siteVersion.ts`, `verify-coldboot.mjs`, `verify-releases-dom.mjs`, `verify-releases.mjs`, `HANDOFF-…-15.md`) + the 6 under `docs/v7-mockups/` + this file. 0 unexpected. Against `origin/main`, the only path under `app/src`, `api/` or `vercel.json` is `siteVersion.ts`, which is `v7`'s own #241 change. `CLAUDE.md`, `.claude/` and `handoffs/_TEMPLATE.md` are identical to `origin/v7`. `handoffs/LOG.md`, `SITE_PR`, `SITE_REL` and `SITE_ERA` were not hand-edited. No conflict markers outside the mockup dirs. `git diff --stat origin/v7`: 25 files, +10,906 / −115 (main's 18 + the 7 new files).
LOG-LINE:
  - XMRIRISH-20261220-18 · done · v7 — V7-01 sync and mockups: merged `origin/main` `6a0d53a` (#242, #244, #245: X and codebase feed jobs, `SITE_PR` 245) into `v7` `6b7cf3f` with `--no-ff` and zero conflicts (`ci.yml` and `siteVersion.ts` merged cleanly on both sides; label stays `v6 · r0`), and pinned the five final V7 mockups (boot-home, moneromempool, moneromempool-phone, updates, tree) under `docs/v7-mockups/` with a README carrying version ids, bytes and SHA-256 · PR #246 (predicted)
NOTES:
  - `v7` track handoff: `handoffs/LOG.md` is not edited on `v7` (as with -15). The `LOG-LINE:` above is staged here for the future fold into `main`, and deliberately carries `· v7 —` and no `· r<k> —` token, so it can never satisfy or break `verify-releases`' release-line rules.
  - Merge with a MERGE COMMIT, as the brief says. A squash or rebase drops `6a0d53a` from `v7`'s ancestry and the next sync re-conflicts.
  - The merge changes no client bytes in the entry chunk (`index-TeAH0Jab.js`, as on -15's `v7` preview), because main's additions are server-side (`api/`, `vercel.json` crons) plus an un-rendered `SITE_PR`. The preview check is therefore the label and the two feed endpoints, which may answer their empty states until Aqua sets the token and store. That is expected, not a red.
  - Artifact visibility: the artifact server reports `updates.html`'s source ("Monero Upgrade VIII") as PUBLIC. It said nothing similar of the other four. Committing the five links to a public repo grants no access to a private artifact.
  - The README records what is real and what is a placeholder for `boot-home.html` only, because the ruling supplies those facts for that file only. It says so, and tells the reader to check the other four before trusting any figure, rather than inventing a characterisation.
open questions: none blocking. Three for L2 in §8 (items 2–4).

## 8 · LOOP FEEDBACK

- 2026-12-21 · item 1 · INFERRED (resolved without asking): §2's facts were given for `boot-home.html` only, while §2's "Precedent" asks for "what is real and what is a placeholder in each". The README records the ruling's facts and says plainly that the other four were not characterised, instead of reading 1.5 MB of untrusted HTML to invent a characterisation.
- 2026-12-21 · item 2 · SPEC-WAS-AMBIGUOUS: §5 says "`verify-future` green inside `verify:static`", but `verify-future` is in `verify:e2e` (`app/package.json`), so the stated proof would pass vacuously. Suggested FOLD: make the criterion "`node verify-future.mjs` against `serve-dist` passes §15", or add a static-only lineage check to `verify:static`. The second is a gate-tooling change, needing `director-quality` re-judgment, and is out of this handoff's scope.
- 2026-12-21 · item 3 · NOTICED: three browser gates (`verify-future`, `verify-allreal-dom`, `verify-degraded`) each re-declare a `findChrome()` that ignores `CHROME_PATH` and knows only the `chrome-linux` layout. `verify-lib.mjs` has the shared one, which handles both. In this cloud container they cannot launch without a `PLAYWRIGHT_BROWSERS_PATH` shim; CI is unaffected. Suggested FOLD for a later handoff (gate tooling, so re-judged): import `launchChromium` from `verify-lib` in all three. This is the "second home for an invariant" defect CLAUDE.md records elsewhere.
- 2026-12-21 · item 4 · QUESTION (process, not blocking): the brief asks for exactly three commits AND for §7 to be final, but the last §5 box (pushed, PR open, CI green) can only be ticked after the push. Flipping `status:` to `done` then needs a fourth commit, which "three commits" and "commit nothing more" forbid. As built: front-matter stays `in_progress`, and the post-push facts (real PR number, CI run ids) go into the final message, for L2 to fold into the next brief. That is the convention -15's §8 established ("post-merge facts go into the next brief"). L2 to confirm, or to authorise a one-line close commit.
- 2026-12-21 · item 5 · NOTICED (cloud sessions): the branch name in front-matter cannot be honoured in a Claude Code cloud session, which may push only to its assigned `claude/…` branch. Suggested FOLD in `_TEMPLATE.md` or the cloud section of `CLAUDE.md`: in a cloud session the session's branch stands in for `branch:`, and §7 records it.
