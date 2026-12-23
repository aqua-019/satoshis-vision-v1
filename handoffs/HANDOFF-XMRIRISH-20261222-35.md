---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-35
branch: claude/quirky-darwin-6g2e2c
base: v7
status: in_progress
archived: false
mode: normal
outcome: "The V7 branch has everything that is live: a mempool count and a height that one wrong node cannot move, new blocks in seconds, and the pool names."
written_by: cowork
owner: claude-code
---

# HANDOFF — bring `main` into `v7` a second time, and nothing else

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

- [ ] The branch's first new commit is one merge commit with the parents `f2d8691` and `9fbf5aa`. Fails when: the merge was squashed or rebased, or the parent is a later commit of `main`.
- [ ] Between `f2d8691` and the merge commit exactly 44 paths differ: the 40 above and the four of section 2. Fails when: one is missing, or any other path is listed.
- [ ] The 40 files equal `main`'s copy at `9fbf5aa`, byte for byte. Fails when: a diff of those paths against `9fbf5aa` prints a line.
- [ ] In the merge commit `verify-bundle.mjs` differs from `v7`'s copy only in the five route ceilings and their comments, `ci.yml` only in the new step, and `siteVersion.ts` only in the number 264. Fails when: either side's change is gone.
- [ ] The second commit touches the two gates and this file, and each gate only as section 3 says. Fails when: another ceiling moved, or another check changed.
- [ ] None of the nine removed mempool views is back, and no file under `app/src/moneromempool/` or `docs/` differs from `f2d8691`.
- [ ] The section 6 commands exit 0.
- [ ] The `verify` skill was run on a local build of `/live/mempool`, `/live/mempool?mm=1` and `/live/network`, with the steps in section 7. With a made-up answer whose `tip_height` is above the block list, the V7 page says that a block took the transactions. Fails when: a page does not draw, or throws an uncaught error.
- [ ] Re-judged in a fresh context by `director-quality`, who compares the merge commit with its two parents and does not review the merged code again. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:`, and `status:` is `done`.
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

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LOG-LINE:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:

Also give: the merge commit's full hash and its two parents · the bundle table's `totalJsRaw` and `lazyJsRaw` lines.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION

- **VERIFY.** #263 (-32) is merged into `v7` as `f2d8691`, a merge commit, and MATCHES its section 7. L2 ran its gates and tested the page on live data at 1,440, 1,000, 768, 390 and 320 px. #258 and #260 to #264 are merged into `main` and live.
- **FINDING on #263, not for this handoff:** when two blocks land within one height check, the page reads neither block's list, and their grains fade instead of flying. The fix is in MM-4.
- **ANSWERS.** The notes of -32 for MM-4 are taken up in the MM-4 brief.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-4, the inspector (XMRIRISH-20261222-36).
