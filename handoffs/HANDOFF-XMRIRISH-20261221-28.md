---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261221-28
branch: claude/dazzling-pasteur-40ucln
base: v7
status: done
archived: false
mode: normal
outcome: "The V7 branch has everything that is live: the v6 stack, the pool names and the busy-mempool fix."
written_by: cowork
owner: claude-code
---

# HANDOFF — bring `main` into `v7`, and nothing else

Base: `origin/v7` at `203f56a` (`203f56a6a2deac42b9db76506d4742cd6739d131`, the #253 merge). What comes in: the commit `753a460` (`753a4604bb95f8b61b2f8d8d5f1307a6a446641e`, the #256 merge on `main`). `git fetch origin`; if `origin/v7` is anything else, STOP and report. `origin/main` may already be further, because -27 runs beside this one. Merge the commit named here, not the branch.

The pull request goes into `v7`, never `main`.

**For Aqua, at merge time:** a merge commit, never a squash. After a squash, the next sync and the V7 release would bring all of this again.

## 1 · GOAL

- Sessions on `v7` read the v6 stack: its agents, hooks, gate, template, ledger and scenarios.
- `v7` has the server work of #254 and #256: pool names by view key, fee rows that catch up, and transaction lists read up to 8 MB.
- Everything V7 already has stays exactly as it is.

This comes before the next MoneroMempool handoff, because sessions read their rules from the branch they work on.

## 2 · CONTEXT

Measured by L2 on 21 Dec, from raw files at both commits.

- **GitHub reports the two branches as able to merge.** L2 ran the same merge on copies in a scratch folder: no conflict.
- **40 files come in.** `main` alone changed 38 of them. Two changed on both sides and merge by themselves:
  - `.github/workflows/ci.yml` keeps `v7` under both triggers and gains the `verify-viewkey` step.
  - `app/src/data/siteVersion.ts` keeps `v7`'s structure. Only `SITE_PR` moves, to 256. `SITE_REL` stays 0.
- **The 38:**

```
.claude/agents/backend-api.md
.claude/agents/chain-integrator.md
.claude/agents/design-reviewer.md
.claude/agents/devops-deployer.md
.claude/agents/director-build.md
.claude/agents/director-quality.md
.claude/agents/docs-scribe.md
.claude/agents/motion-designer.md
.claude/agents/researcher.md
.claude/agents/security-auditor.md
.claude/agents/test-engineer.md
.claude/agents/ui-builder.md
.claude/hooks/gate-selftest.sh
.claude/hooks/stop-gate.sh
.claude/settings.json
.claude/skills/chaos-mode/SKILL.md
.claude/skills/verify/SKILL.md
.github/workflows/gate.yml
CLAUDE.md
api/_bounded.js
api/_pool-keys.js
api/_record-core.js
api/_tests/verify-bounded.mjs
api/_tests/verify-record.mjs
api/_tests/verify-tx-parse.mjs
api/_tests/verify-viewkey.mjs
api/_viewkey.js
api/cron/record.js
api/feeds.js
api/xmr.js
handoffs/HANDOFF-XMRIRISH-20261221-25.md
handoffs/HANDOFF-XMRIRISH-20261221-26.md
handoffs/LOG.md
handoffs/PLANNING-LEDGER.md
handoffs/SCENARIOS.md
handoffs/_TEMPLATE.md
scripts/aqua-lead.sh
scripts/check.sh
```

- **The merged tree was green in L2's copy:** typecheck, build, `verify:static`, `verify:bundle` (41 passed, no ceiling moved), all 15 API gates, and the gate's self-test. The browser gates were not run on it.
- **-15 and -19 still show open boxes in their section 5. Leave both files alone.** Both are merged work on `v7`, and L2 ran `stop-gate.sh` on this merge and on a simulated V7 release: it leaves them out, because their copy on a base branch is the same. An edit here would make the gate count them again.
- `v7` has 17 bytes left under `lazyJsRaw` (822,483 of 822,500). Nothing here changes a byte of page code, so it stays. The next handoff on `v7` will meet it.

## 3 · SCOPE

**IN**
1. Put the session's assigned branch at `origin/v7`. Merge the named commit first, before any other work: `git merge --no-ff 753a4604bb95f8b61b2f8d8d5f1307a6a446641e`. Until then the tree holds the v5 stack.
2. After the merge, read `CLAUDE.md` again, because the rules in the tree have changed.
3. Write this file to `handoffs/HANDOFF-XMRIRISH-20261221-28.md` and commit it after the merge commit.
4. Check the result as section 5 says.

**OUT:** every other edit. No page code, no API code, no gate, no ceiling, no version label · `CLAUDE.md` and `.claude/` beyond what the merge brings · -15 and -19 · `docs/v7-mockups/` · -27's work, which reaches `v7` with the next sync.

**CITES:** R-01, R-03, R-04, R-07 (the ledger that holds them arrives with the merge).

**PINS:** none move.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**For this change.**

- One writing worker is enough. No design work.
- If the merge stops on a conflict, abort it and return `QUESTION:` with the file names. L2 saw none, so a conflict means something moved.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and a first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.

## 5 · DONE-CRITERIA

- [x] The branch's first new commit is one merge commit with the parents `203f56a` and `753a460`. Fails when: the merge was squashed or rebased, or the parent is a later commit of `main`.
- [x] Between `203f56a` and the merge commit exactly 40 paths differ: the 38 above, `ci.yml` and `siteVersion.ts`. Fails when: one is missing, or any other path is listed.
- [x] The 38 files equal `main`'s copy at `753a460`, byte for byte. Fails when: a diff of those paths against `753a460` prints a line.
- [x] `ci.yml` has `v7` under both triggers and the `verify-viewkey` step, and `siteVersion.ts` differs from the copy at `203f56a` only in the number 256. Fails when: either side's change is gone.
- [x] Under `app/` and `docs/`, the only path that differs from `203f56a` is `app/src/data/siteVersion.ts`. Fails when: any V7 page, gate or mockup changed, or one of the nine removed mempool views is back.
- [x] `bash .claude/hooks/gate-selftest.sh` reports 0 failed, and the section 6 commands exit 0 with no ceiling moved.
- [x] The `verify` skill was run on a local build of `/live/mempool` and `/live/mempool?mm=1`, with the steps in section 7. Fails when: either page does not draw, or throws an uncaught error.
- [x] Re-judged in a fresh context by `director-quality`, who compares the merge commit with its two parents and does not review the merged code again. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:`, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
for g in ../api/_tests/verify-*.mjs; do node "$g" || exit 1; done
```

The browser gates are left to CI.

## 7 · REPORT

STATUS: DONE
MODEL: the lead on the session's configured model, and `director-quality` on the model pinned for its seat. The reviewer's own MODEL line agreed with its pin. No fallback, no other seat.
EFFORT: `director-quality` xhigh, as pinned in its agent file, no per-call override. `printenv CLAUDE_EFFORT` printed `xhigh` for the lead, not the `max` that the lineup names.
GATE-TALLY: evaluated 10 boxes, 1 open. The open one asks for a green CI on the commit that holds this report, so it cannot be ticked here; the pull request carries the result. No try of 3 was used.
REVIEW: `director-quality` · fresh context yes · 1 round, PASS · Important 0 · Nits 0 · not reproduced 0. It compared the merge commit with its two parents and did not review the merged code again. Its three pre-existing notes are under SEEN ON THE WAY.
SCENARIO-STATUS: none, normal mode
LOOP LOG: none, no round failed
DECISIONS: none open. Nothing was blocked.
LOG-LINE:
- XMRIRISH-20261221-28 · done · v7 — `main` at 753a460 brought into v7 by one merge commit (626b249, parents 203f56a and 753a460, no conflict, no hand edit): the AQUA v6 stack (#255), pool names by view key and fee rows that catch up (#254), and transaction lists read up to 8 MB (#256); 40 paths, of which 38 are main's copies byte for byte, ci.yml keeps v7 under both triggers and gains the view-key step, siteVersion.ts moves SITE_PR 252 -> 256 with SITE_REL still 0; under app/ and docs/ nothing else changed; director-quality PASS, 0 findings; typecheck, build, verify:static, verify:bundle 41/41 at unchanged ceilings, all 15 api/_tests and the gate self-test green · PR #257
LEDGER-LINE: none proposed
INFERRED: 0 of 2 corrected.
- The order in section 4 (draft first, then this commit) is used in place of the exit order in `CLAUDE.md`, as this handoff says.
- "The section 6 commands exit 0" is taken as each command's own exit code, recorded one by one.
SCOPE SWEEP: the 40 merged paths and this file. No dependency added, no other edit, nothing under OUT touched.
DISCLOSED:
- One read was refused by the deny rule on `gh api` calls that contain the word "merge": a comparison of the two branches, whose output field is called `merge_base_commit`. It was not tried another way. The merge base was proven from the local clone instead: it is `17b4690`, the clone is shallow, and no shallow boundary lies in either side's range.
- The lead's first page probe reported an uncaught `setAttribute` error on every page. The cause is the probe's theme helper, `newThemedPage` in `app/verify-lib.mjs`, which runs before the document has a root element: the same error appears on `/robots.txt`. Ten visits without the helper gave no error, and an error planted on purpose was caught. The helper is not changed.
- The preview was read through the Vercel connector, which makes a temporary share link that expires within 23 hours. Nothing was changed there.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/257, a draft into `v7`

THE MERGE COMMIT: `626b24963f64d72fadeaaea28e9b8997c9d36315`
- parents `203f56a6a2deac42b9db76506d4742cd6739d131` and `753a4604bb95f8b61b2f8d8d5f1307a6a446641e`, in that order. `origin/v7` and `origin/main` were at exactly these two when the branch was pushed.
- Its tree, `d6f20c6b4764d4ef7add6207c9ce432fb48a7d6d`, is the one `git merge-tree` writes from the two parents by itself.
- 40 paths against `203f56a`: 27 changed, 13 added, 0 removed. The 38 listed paths against `753a460`: 0 lines, in content and file mode. The same probe against `203f56a` prints 38, so it can fail.

THE BUNDLE TABLE: `lazyJsRaw        803.21      803.22    100%` (KB), which is 822,483 of 822,500 bytes. No ceiling moved; `verify-bundle.mjs` is unchanged from `203f56a`.

SECTION 6: `typecheck` 0 · `build` 0 · `verify:static` 0 · `verify:bundle` 0, 41 passed · the 15 API gates 0 each · `gate-selftest.sh` 34 of 34, 0 failed.

THE `verify` SKILL'S STEPS, run on 22 Dec:
- `/live/mempool` by typed URL · 390, 768 and 1440 in `classic`, 1440 in `indigo` and `phosphor` · Classic draws with the search box, the tiles (blank while loading), the confirmation ribbon (dashes) and the fee cards; no sideways scroll of the document.
- `/live/mempool` through the nav from `/learn` · 1440, `classic` · the same page.
- `/live/mempool?mm=1` by typed URL · the same widths and themes · the MoneroMempool page draws: eight strip figures, two slabs that say "the pool read failed", "No forecast". Nothing links to it, so there is no nav arrival. The MEAN and MEDIAN switch was pressed once and answered.
- Console on both: no uncaught error. The only messages are the failed `/api/` reads (501 from the local server). No request to another host.
- Broken once, both pages: every `/api/` read cut off and the window shrunk from 1440 to 390 while loading. Both still draw. The MoneroMempool page shows dashes only.
- The label reads `v6 · r0`, as before: `SITE_PR` is not shown on `v7`.
- The branch preview of `5882069`, live nodes: `/api/xmr/mempool/queue` 200, `pool_list: ok`, 120 of 120 transactions, complete, eight projected blocks · `/api/feeds?src=blockfees` 200, live, with the 19 fields in the order V7's page accepts · `/api/feeds?src=blockattr` 200, live, 152 blocks, 74 of them named · `/api/xmr/mempool/queue?x=1` 400.
- Shots were taken in a scratch folder and are not committed.
- UNVERIFIED: the two pages in a browser with live data, because the preview was read route by route and not opened in one · a live list above 2 MB, because the pool held 120 transactions · the upstream-down case on the preview, which needs the nodes themselves down · motion, because no page code changed · the browser gates, which are left to CI.

SEEN ON THE WAY, not changed. All of it was there before this merge:
- `CLAUDE.md` still describes `verify-fit`, `FitView`, `useMemCanvas` and the ten mempool views, which `v7` removed. Sessions on `v7` will read that as current.
- `app/scripts/verify-all.mjs` says it runs every gate CI reaches, but lists 7 of the 15 API gates.
- With no answer from any node, Classic's fee cards say "0 TX" and "no tx at this tier". That is a zero no node reported. -26 saw the same on `main`.
- A comment in `api/xmr.js` names `api/verify-history.mjs`, which is now in `api/_tests/`.
- For MM-2: V7's page is the first browser reader of `/api/xmr/mempool/queue`. With the 8 MB cap, a cache miss on a busy pool can fetch a large list for that route as well as for `/api/xmr/mempool`. Both are cached for 3 s. By reading, not measured.

GATE NOTES: `stop-gate.sh --ci` against `origin/v7` judges this handoff only. The two it reports as left out are -25 and -26, which came in with the merge; -15 and -19 are not touched by this branch, so it does not look at them.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION

- **VERIFY.** #253 (-24) is merged into `v7` as `203f56a`. #254 (-25), #255 (the v6 stack) and #256 (-26) are merged into `main`, and all three are live or in force there.
- **ANSWERS.** -24 left no open question. Its notes for MM-2 and for L2 are taken up in the MM-2 brief, not here.
- **RULES THAT CHANGED** since the last handoff on `v7`:
  1. `status: done` closes a handoff. `archived` stays `false`, and nobody has to flip it.
  2. The base branch is named in `base:`, in this file's header.
  3. On `v7`, `handoffs/LOG.md`, the ledger and the scenarios are not edited. Lines for them go in section 7.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-2, the projected block, with the left rail hidden on the V7 page.
