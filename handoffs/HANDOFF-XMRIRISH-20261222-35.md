---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-35
branch: claude/quirky-darwin-6g2e2c
base: v7
status: done
archived: false
mode: normal
outcome: "The V7 branch has everything that is live: a mempool count and a height that one wrong node cannot move, new blocks in seconds, and the pool names."
written_by: cowork
owner: claude-code
---

# HANDOFF — PARTIAL: bring `main` into `v7` a second time, and nothing else

Base: `origin/v7` at `f2d8691` (`f2d869192dabc98c036560d094ad18ab6a94adcb`, the #263 merge). What comes in: the commit `9fbf5aa` (`9fbf5aa82a8d47083c15cde1e44f740546731ef8`, the #264 merge on `main`). `git fetch origin`; if `origin/v7` is anything else, STOP and report. `origin/main` may be further by then. Merge the commit named here, not the branch.

The pull request goes into `v7`, never `main`.

**For Aqua, at merge time:** a merge commit, never a squash. After a squash, the next sync and the V7 release would bring all of this again.

## 1 · GOAL

- `v7` has the work of #258 and #260 to #264: the whole mempool counted, a very full pool read, one wrong node outvoted, the height that two nodes give, new blocks at the next check, `tip_height` in the queue feed, and the pool claims with P2Pool's proof.
- The V7 mempool page gets two of these without a line of its own changing: it can say `a block took 139 · waiting for it`, and find and the lane count from the newer height.
- Everything V7 already has stays exactly as it is.

This comes before MM-4, because the inspector shows the pool names.

## 2 · CONTEXT

Measured by L2 on 22 Dec, from raw files at both commits. L2 built the merged tree on copies and ran the gates on it.

- **The merge base is `753a460`,** the commit the first sync (-28) brought in.
- **44 files come in.** `main` alone changed 40 of them. Four changed on both sides:
  - `.github/workflows/ci.yml` merges by itself: `v7` stays under both triggers, and the step for `verify-poolclaims` arrives.
  - `app/src/data/siteVersion.ts` merges by itself: only `SITE_PR` moves, from 256 to 264.
  - `app/verify-memstats.mjs` merges by itself, **but one of its new checks is red on `v7`** (below).
  - `app/verify-bundle.mjs` **has the only conflict, two places:** the lines of `totalJsRaw` and `lazyJsRaw`. Five route ceilings that `main` raised arrive beside it without a conflict.
- **The conflict.** `v7` lowered both limits when the nine old mempool views left (1,091,000 and 822,500). `main` raised its own, larger ones. Neither side is right for the merged tree. It was built with 1,091,392 bytes in total and 823,806 lazy, on Node 22: 392 and 1,306 over `v7`'s limits, from the pool wording of #258 and #262.
- **The red check.** `verify-memstats` 7i, `the one-line strip`, opens `/live/mempool?v=reactor`. That view is gone on `v7`, and nothing there draws the strip in one line any more. Without its three lines the other 121 checks are green.
- **The 40 files:**

```
.claude/skills/chaos-mode/SKILL.md
CLAUDE.md
api/_bounded.js
api/_claims-core.js
api/_pool-lists.js
api/_record-core.js
api/_tests/verify-bounded.mjs
api/_tests/verify-nodes.mjs
api/_tests/verify-poolclaims.mjs
api/_tests/verify-queue.mjs
api/_tests/verify-record.mjs
api/_tests/verify-tx-parse.mjs
api/cron/poolclaims.js
api/cron/record.js
api/feeds.js
api/xmr.js
app/src/coldboot/ColdBootConsole.tsx
app/src/data/feed-status.ts
app/src/data/map.ts
app/src/data/types.ts
app/src/data/xmrirish-feed.ts
app/src/layout/Footer.tsx
app/src/layout/NetRail.tsx
app/src/mempool/classic.tsx
app/src/mempool/mem-stats.tsx
app/src/mempool/mempool-shared.tsx
app/src/pages/HomePage.tsx
app/src/pages/NetworkPage.tsx
app/src/protocols/metaphors.tsx
app/verify-stream.mjs
app/verify-tiers-dom.mjs
handoffs/HANDOFF-XMRIRISH-20261221-27.md
handoffs/HANDOFF-XMRIRISH-20261222-29.md
handoffs/HANDOFF-XMRIRISH-20261222-30.md
handoffs/HANDOFF-XMRIRISH-20261222-33.md
handoffs/LOG.md
handoffs/PLANNING-LEDGER.md
handoffs/SCENARIOS.md
handoffs/_TEMPLATE.md
vercel.json
```

- **The note at the top of `CLAUDE.md`** says that some mempool passages describe `main` and not `v7`. It arrives with the merge and stays. The V7 release takes it out.
- **Browser gates on the merged tree, in L2's copy:** 51 of the 52 that ran are green, with the two changes of section 3 in place. Among them: `verify-mm` 195, `verify-mm-list` 156, `verify-memstats` 121, `verify-shell` 96, `verify-memphone` 451. The one that failed, `verify-coldboot-live`, needs a git checkout, and L2's copy is not one. The typecheck, all API gates, `verify:static`, `verify:bundle` (41) and `verify-mm-model` (276) are green too.

## 3 · SCOPE

**IN**
1. Put the session's assigned branch at `origin/v7`. Merge the named commit first, before any other work: `git merge --no-ff 9fbf5aa82a8d47083c15cde1e44f740546731ef8`. In `app/verify-bundle.mjs` keep `v7`'s side in both places, so that the merge commit holds nothing but the merge.
2. After the merge, read `CLAUDE.md` again, because the rules in the tree have changed.
3. A second commit, with these three changes and no other:
   - `app/verify-bundle.mjs`: `lazyJsRaw` to 824,250 and `totalJsRaw` to 1,092,750, each with a comment that names this handoff and the measured size. The gap between the two stays 268,500. If your build measures more than 100 bytes away from section 2, STOP and return `QUESTION:`.
   - `app/verify-memstats.mjs`: the three lines of 7i's one-line strip go, from the `goto` to its `same(…)`.
   - This file as `handoffs/HANDOFF-XMRIRISH-20261222-35.md`.
4. Check the result as section 5 says.

**OUT:** every other edit. No page code, no API code, no other gate or ceiling · the one-line form in `mem-stats.tsx`, although nothing on `v7` uses it now (it goes with Classic) · `CLAUDE.md` and `.claude/` beyond what the merge brings · `docs/v7-mockups/`.

**CITES:** R-01, R-03, R-04, R-07.

**PINS:** the page's own three ceilings in `verify-bundle` · `verify-mm` (195 checks), `verify-mm-list` (156) and `verify-mm-model` (276), unedited.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**For this change.**

- One writing worker is enough. No design work.
- A conflict in any other file means that something moved: abort the merge and return `QUESTION:` with the file names.
- `vercel.json` brings a fifth scheduled job. Jobs run on production only, so nothing runs twice.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.

## 5 · DONE-CRITERIA

- [x] The branch's first new commit is one merge commit with the parents `f2d8691` and `9fbf5aa`. Fails when: the merge was squashed or rebased, or the parent is a later commit of `main`.
- [x] Between `f2d8691` and the merge commit exactly 44 paths differ: the 40 above and the four of section 2. Fails when: one is missing, or any other path is listed.
- [x] The 40 files equal `main`'s copy at `9fbf5aa`, byte for byte. Fails when: a diff of those paths against `9fbf5aa` prints a line.
- [x] In the merge commit `verify-bundle.mjs` differs from `v7`'s copy only in the five route ceilings and their comments, `ci.yml` only in the new step, and `siteVersion.ts` only in the number 264. Fails when: either side's change is gone.
- [x] The second commit touches the two gates and this file, and each gate only as section 3 says. Fails when: another ceiling moved, or another check changed.
- [x] None of the nine removed mempool views is back, and no file under `app/src/moneromempool/` or `docs/` differs from `f2d8691`.
- [x] The section 6 commands exit 0.
- [x] The `verify` skill was run on a local build of `/live/mempool`, `/live/mempool?mm=1` and `/live/network`, with the steps in section 7. With a made-up answer whose `tip_height` is above the block list, the V7 page says that a block took the transactions. Fails when: a page does not draw, or throws an uncaught error.
- [ ] Re-judged in a fresh context by `director-quality`, who compares the merge commit with its two parents and does not review the merged code again. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:`, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-mm-model.mjs
for g in ../api/_tests/verify-*.mjs; do node "$g" || exit 1; done
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-memstats.mjs
node verify-mm.mjs
node verify-mm-list.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: PARTIAL. The merge and both gate changes are done. Box 9 stays open, because the review left one finding of Medium severity on the V7 mempool page. Aqua accepted it for this merge, see DECISIONS 1. Box 11 waits for CI on the commit that holds this report.
MODEL: the lead on the session's configured model, and `director-quality` on the model pinned for its seat. The reviewer's own MODEL line agreed with its pin. No fallback, no other seat.
EFFORT: `director-quality` xhigh, as pinned in its agent file, no per-call override. `printenv CLAUDE_EFFORT` printed `max` for the lead.
GATE-TALLY: `stop-gate.sh --ci` against `origin/v7`: evaluated 11 boxes, 0 open, 1 left for the PR step, 1 waived. Box 9 is waived as PARTIAL. Box 11 asks for a green CI on this very commit, so it cannot be ticked here; the pull request carries the result. No try of 3 was used.
REVIEW: `director-quality` · fresh context yes · 1 round · verdict FAIL, for the one Medium finding only: it found the merge faithful, nothing dropped or loosened, and both gate changes right · open: Medium 1, accepted by Aqua · Low 4, under SEEN ON THE WAY · not reproduced 0. It compared the merge commit with its two parents and did not review the merged code again. There was no second round, because nothing was changed after the first.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · 1 Medium, 4 Low · no fix made, Aqua ruled on the Medium one · ended.
DECISIONS: 1 made, none open.
1. DECIDED-IN-SESSION: Aqua, 2026-12-23. The review's Medium finding, on the V7 mempool page, is accepted for this merge and is fixed in MM-4. Limit: no page change here. The other options were a page fix in this pull request, against section 3, and to push nothing until L2 had decided. The details are with Aqua, for the MM-4 brief. They are not in this repo.
LOG-LINE:
- XMRIRISH-20261222-35 · done (PARTIAL) · v7 — `main` at 9fbf5aa brought into v7 by one merge commit (f63c4ac, parents f2d8691 and 9fbf5aa; one conflict, in two places of verify-bundle.mjs, both kept as v7 had them): the whole mempool counted and never shown as empty when no node answers (#258), a very full pool read and no block missing after an outage (#260), one wrong node outvoted, the height two nodes give and `tip_height` in the queue feed (#262), the pool claims with P2Pool's proof (#264) and stack patch 5 (#261); 44 paths, 40 of them main's copies byte for byte; ci.yml gains the pool-claims step, SITE_PR moves 256 -> 264, five route limits rise by one step of 250; a second commit raises lazyJsRaw to 824,250 and totalJsRaw to 1,092,750 (measured 823,806 and 1,091,392) and drops the one check in verify-memstats that opened the removed Reactor view; director-quality found the merge faithful and left one Medium finding on the V7 mempool page, which Aqua accepted for this merge and which MM-4 fixes; typecheck, build, verify:static, verify:bundle 41/41, verify-mm-model 276, all 16 api/_tests, verify-memstats 121, verify-mm 195 and verify-mm-list 156 green · PR #265
LEDGER-LINE: none proposed
INFERRED: 0 of 4 corrected.
- The accepted finding is recorded the way #260 did it: the box stays open and both titles begin with `PARTIAL:`. This handoff does not say how.
- The comments in `verify-bundle.mjs` name #260 beside #258 and #262 as the cause of the growth. Section 2 names only the last two, but #260 also put null guards into page files that ship.
- Both changed gates were run once on the merge commit, before their change, to have the failing side on file. Section 6 asks only for the run at the end.
- The `verify` skill's steps ran on the build of the merge commit. The second commit changes no shipped file: all 72 built files carry the same content hash in both builds.
SCOPE SWEEP: the 44 merged paths, the two gates and this file. No dependency added, no other limit or check changed, nothing under OUT touched.
DISCLOSED:
- The assigned branch stood at `9fbf5aa` when the session began. It held no commit of its own and was not on the remote, so it was put at `origin/v7` before the merge.
- `verify-memstats` did not start at first: in this container Chromium lies in a folder name that the gate does not look for. It ran with `PLAYWRIGHT_BROWSERS_PATH` pointing at a scratch folder with a link to the installed browser. 25 gates have such a search of their own and ignore `CHROME_PATH`. Nothing in the repo was changed for it.
- The lead's first page probe pinned the browser's clock in a way that hid errors thrown in timers. A control with a planted error showed it. The probe was fixed, and every visit below is from the fixed one, with the control passing in each run.
- The page checks that belong to the accepted finding are left out of this report on purpose. They went to Aqua with it.
- The preview was read through the Vercel connector, which makes a temporary share link that expires within 23 hours. Nothing was changed there.
- The first `aqua-gate` run, on `3c57702`, is red as section 4 expects: ten boxes were still open in that commit, and nothing else failed.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/265, a draft into `v7`, its title begins with `PARTIAL:`

THE MERGE COMMIT: `f63c4ac5ebe1d950c3dde0d1047098ed7a65a015`
- parents `f2d869192dabc98c036560d094ad18ab6a94adcb` and `9fbf5aa82a8d47083c15cde1e44f740546731ef8`, in that order. `origin/v7` and `origin/main` were at exactly these two when the branch was pushed.
- The conflict in `app/verify-bundle.mjs` was resolved twice, by `git merge-file --ours` and by taking the marked blocks out: the two results are the same file, and `git merge-tree` with the `ours` option writes the same tree, `e0589a978df99f3123ff791573db41443d0e8c4d`.
- 44 paths against `f2d8691`. The 40 listed paths against `9fbf5aa`: 0 lines.
- `verify-memstats.mjs` against `v7`'s copy: 263 lines added, none removed.

THE BUNDLE TABLE (KB), 41 passed:
- `totalJsRaw      1065.81     1067.14    100%`, which is 1,091,392 of 1,092,750 bytes
- `lazyJsRaw        804.50      804.93    100%`, which is 823,806 of 824,250 bytes
- Both are 0 bytes away from section 2. The gap between the two limits is 268,500, as before.

BOTH SIDES OF THE CHANGED GATES:
- `verify-bundle`: on the merge commit exit 1, 39 passed and 2 failed (`lazy JS 823806 B raw ≤ 822500`, `total JS 1091392 B raw ≤ 1091000`). With the new limits exit 0, 41 passed.
- `verify-memstats`: on the merge commit exit 1, 121 passed and 1 failed (`7i [in doubt] the one-line strip`). Without that check exit 0, 121 passed.

SECTION 6, at `3c57702`: `typecheck` 0 · `build` 0, 27 routes · `verify:static` 0 · `verify:bundle` 0, 41 passed · `verify-mm-model` 0, 276 passed · the 16 API gates 0 each · `verify-memstats` 0, 121 passed · `verify-mm` 0, 195 passed · `verify-mm-list` 0, 156 passed. One check inside `verify-nodes` was skipped by the gate itself, because it needs monero.fail, which this container cannot reach.

THE `verify` SKILL'S STEPS, on a local build. The API code was the real one; the nodes behind it were a small server on the same machine, and the first one asked was wrong on purpose (12 transactions instead of 160).
- `/live/mempool`, `/live/mempool?mm=1` and `/live/network` by typed URL · 390, 768 and 1440 in `classic`, 1440 in `indigo` and `phosphor` · all fifteen draw and say 160, without sideways scroll, uncaught error or request to another host. On the code `v7` had, Classic says 12 with the same nodes.
- A `tip_height` one above the block list, with 139 of the 160 gone · V7 page, 1440 and 390 · "still · settled" becomes "a block took 139 · waiting for it". On the server code `v7` had, the page says "139 left · waiting for the block".
- Then the block arrives in the list · it stands in the ribbon with its 139 transactions, and nothing waits any more.
- Arrival from `/learn` through the palette and the menu · 1440 · all three pages draw.
- Console: nothing on the two mempool pages. On Network only the 501 answers for routes that the local server does not have.
- Broken once: every `/api/` read failing and the window shrunk from 1440 to 390 while loading · all three still draw, with dashes and no made-up zero.
- The branch preview of `3c57702`, live nodes: `/api/xmr/mempool/queue` 200, `pool_list: ok`, 275 of 275 transactions, complete, `tip_height` 3,833,921; V7's own parser takes the answer whole, with eight projected blocks · `/api/xmr/tip` 200, seconds apart, 3,833,921 as well · `/api/feeds?src=blockattr` 200, live, 240 blocks, and its new `claims` has 90 by view key, 14 by side chain, 117 by list and 19 without a name · `/api/xmr/mempool/queue?x=1` 400.
- Shots were taken in a scratch folder, looked at, and are not committed.
- UNVERIFIED: the three pages in a browser with live data, because the preview was read route by route · the upstream-down case on the preview, which needs the nodes themselves down · `/api/feeds?src=blockfees` on the preview, whose form this merge does not change · motion and reduced motion, which nobody looked at · browsers other than Chromium · the other browser gates, which are left to CI.

SEEN ON THE WAY, not changed:
- The five route limits that came from `main` are one step looser than `v7` needs: all five routes still fit `v7`'s old numbers. Section 5 asks for `main`'s numbers, so they stay.
- 444 bytes are left under `lazyJsRaw`, so the next change to page code on `v7` will meet that limit.
- The one-line form in `mem-stats.tsx` cannot be reached on `v7` and now has no check. Section 3 keeps it until Classic goes.
- A comment in `app/src/moneromempool/model.ts:143` is out of date since this merge.
- The site's bottom bar and the V7 page's strip show heights that differ by one: the bar prints the number of blocks, the strip the newest block. This merge changes neither.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION

- **VERIFY.** #263 (-32) is merged into `v7` as `f2d8691`, a merge commit, and MATCHES its section 7. L2 ran its gates and tested the page on live data at 1,440, 1,000, 768, 390 and 320 px. #258 and #260 to #264 are merged into `main` and live.
- **FINDING on #263, not for this handoff:** when two blocks land within one height check, the page reads neither block's list, and their grains fade instead of flying. The fix is in MM-4.
- **ANSWERS.** The notes of -32 for MM-4 are taken up in the MM-4 brief.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-4, the inspector (XMRIRISH-20261222-36).
