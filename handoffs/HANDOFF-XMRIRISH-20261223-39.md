---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-39
branch: claude/modest-fermi-k5wplc
base: v7
status: in_progress
archived: false
mode: normal
outcome: "The V7 branch has the API that is live: miners' payouts and every transaction's weight, first-seen times that outlast a page, and one form for every address."
written_by: cowork
owner: claude-code
---

# HANDOFF — bring `main` into `v7` a third time, and nothing else

Base: `origin/v7` at `c6560e8` (`c6560e855643c44520a8a0409e874264dfaa020e`, the #269 merge). What comes in: the commit `6e8f364` (`6e8f364add99b8c38feb8ca0e148e19e3af63def`, the #268 merge on `main`). `git fetch origin`; if `origin/v7` is anything else, STOP and report. `origin/main` may be further by then. Merge the commit named here, not the branch.

The pull request goes into `v7`, never `main`.

**For Aqua, at merge time:** a merge commit, never a squash. After a squash, the next sync and the V7 release would bring all of this again.

## 1 · GOAL

- `v7` has the work of #267 and #268: a 404 only on a node's word, `coinbase_outputs`, `/api/xmr/block/<ref>/weights`, `first` in the pool record, one form for every address, and answers that are given again.
- The payouts cell of #269 shows its bubbles and their sum without a line of its own changing. Until now it says `the amounts are not known here`.
- Everything V7 already has stays exactly as it is.

This comes before MM-5b, which draws from the weights and the first-seen times.

## 2 · CONTEXT

Measured by L2 on 23 Dec. L2 built the merged tree on copies and ran the gates on it.

- **The merge base is `9fbf5aa`,** the commit that the second sync (-35) brought in.
- **29 files come in, without a conflict.** `main` alone changed 27 of them. Two changed on both sides and merge by themselves:
  - `.github/workflows/ci.yml`: `v7` keeps its own steps, and two arrive, `Gate: block weights` and `Gate: API addresses and held answers`.
  - `app/src/data/siteVersion.ts`: only `SITE_PR` moves, from 264 to 268.
- **No page code comes in,** and no gate, ceiling or limit needs a change. So this handoff has no edit of its own but this file.
- **The new address rule refuses V7 nothing.** `verify-addresses` finds 49 addresses in the merged `app/src`, and all are answered. L2 also opened 18 pages of the merged build at 1,440 and 390 px with the live API behind them: 394 reads, none refused, none failed, no page error, and 47 payouts of one block drawn with their sum.
- **The 27 files:**

```
api/_held.js
api/_query.js
api/_record-core.js
api/_tests/verify-addresses.mjs
api/_tests/verify-codebase.mjs
api/_tests/verify-cors.mjs
api/_tests/verify-feeds.mjs
api/_tests/verify-markets.mjs
api/_tests/verify-poolclaims.mjs
api/_tests/verify-queue.mjs
api/_tests/verify-record.mjs
api/_tests/verify-releases-pipe.mjs
api/_tests/verify-tx-parse.mjs
api/_tests/verify-weights.mjs
api/_tests/verify-x.mjs
api/_weights.js
api/coingecko.js
api/cron/record.js
api/feeds.js
api/markets.js
api/nodes.js
api/releases.js
api/status.js
api/xmr.js
handoffs/HANDOFF-XMRIRISH-20261223-34.md
handoffs/HANDOFF-XMRIRISH-20261223-38.md
handoffs/LOG.md
```

- **Gates on the merged tree, in L2's copy, all green:** the typecheck, all 18 API gates (`verify-addresses` 52, `verify-weights` 65, `verify-record` 164), `verify:static`, `verify:bundle` (41), `verify-mm-model` (476), and in the browser `verify-mm` 197, `verify-mm-cells` 105, `verify-mm-insp` 153 and `verify-memstats` 121.

## 3 · SCOPE

**IN**
1. Put the session's assigned branch at `origin/v7`. Merge the named commit first, before any other work: `git merge --no-ff 6e8f364add99b8c38feb8ca0e148e19e3af63def`. The merge commit holds nothing but the merge.
2. A second commit with this file as `handoffs/HANDOFF-XMRIRISH-20261223-39.md`, and no other change.
3. Check the result as section 5 says.

**OUT:** every other edit. No page code, no API code, no gate, no ceiling · the notes of -37 (L2 has them, section 8) · `CLAUDE.md` and `.claude/` · `docs/v7-mockups/`.

**CITES:** R-01, R-03, R-04, R-07.

**PINS:** every gate and every ceiling, unedited: `verify-mm` (197 checks), `verify-mm-list` (157), `verify-mm-insp` (153), `verify-mm-cells` (105), `verify-mm-model` (476).

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**For this change.**

- This is a small one. One writing worker is enough, no design work, no planted faults, no new checks.
- Any conflict means that something moved: abort the merge and return `QUESTION:` with the file names. The same if a gate is red on the merged tree.
- `api/cron/record.js` runs on production only, so nothing is recorded twice.
- CI has Chromium 148. If a browser gate is green here and red there, run it in 148 before you look for a reason in the code.
- A shard that fails at "Install Chromium", before any gate ran, is not yours. Re-run it once, or ask Aqua to. A second red is a real one.

## 5 · DONE-CRITERIA

- [ ] The branch's first new commit is one merge commit with the parents `c6560e8` and `6e8f364`. Fails when: the merge was squashed or rebased, or the parent is a later commit of `main`.
- [ ] Between `c6560e8` and the merge commit exactly 29 paths differ: the 27 above and the two of section 2. Fails when: one is missing, or any other path is listed.
- [ ] The 27 files equal `main`'s copy at `6e8f364`, byte for byte. Fails when: a diff of those paths against `6e8f364` prints a line.
- [ ] In the merge commit `ci.yml` differs from `v7`'s copy only in the two new steps, and `siteVersion.ts` only in the number 268. Fails when: either side's change is gone.
- [ ] After the merge commit only this file changes. Fails when: any other path is in a later commit.
- [ ] The section 6 commands exit 0.
- [ ] The `verify` skill was run on a local build of `/live/mempool`, `/live/mempool?mm=1` and `/live/network`, with the steps in section 7. With a made-up coinbase that has `coinbase_outputs`, the payouts cell draws them and names their sum. Fails when: a page does not draw, or throws an uncaught error.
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
node verify-mm.mjs
node verify-mm-cells.mjs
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

Also give: the merge commit's full hash and its two parents.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · to -37 (#269)

- **VERIFY.** #269 is merged into `v7` as `c6560e8`, a merge commit, and MATCHES its section 7. L2 compared the figures of its cells with its own sums on live data, ran `verify-mm-cells` on the last push in Chromium 148 and 158, 105 of 105 each, and opened the preview at 1,760, 1,440 and 390 px. #267 and #268 are merged into `main` and live.
- **The cost L2 owed.** At 1,000 px with the CPU slowed six times, holding the page takes 0.4 ms for each change of height, 1.4 ms at most. In 45 s of live data it was not needed once. It stays as it is.
- **ANSWERS to its notes.** 1, the strata's reads: 60 s at the edge for the pool record, in the next `main` handoff, before MM-6 links the page. 3, the tracked transaction in the strata: in MM-5b. 5, the three new things: in MM-5b. 7, the floor of `verify-shards`: with the V7 release. 8, a lighter colour for `fast`: Aqua decides it from a picture first. 9, payouts from the coinbase itself: in MM-5b. 10, the wider way to hold the page: in the MM-6 brief.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-5b, the transaction visuals in the inspector.
