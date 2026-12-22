---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261221-28
branch: claude/dazzling-pasteur-40ucln
base: v7
status: in_progress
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

- [ ] The branch's first new commit is one merge commit with the parents `203f56a` and `753a460`. Fails when: the merge was squashed or rebased, or the parent is a later commit of `main`.
- [ ] Between `203f56a` and the merge commit exactly 40 paths differ: the 38 above, `ci.yml` and `siteVersion.ts`. Fails when: one is missing, or any other path is listed.
- [ ] The 38 files equal `main`'s copy at `753a460`, byte for byte. Fails when: a diff of those paths against `753a460` prints a line.
- [ ] `ci.yml` has `v7` under both triggers and the `verify-viewkey` step, and `siteVersion.ts` differs from the copy at `203f56a` only in the number 256. Fails when: either side's change is gone.
- [ ] Under `app/` and `docs/`, the only path that differs from `203f56a` is `app/src/data/siteVersion.ts`. Fails when: any V7 page, gate or mockup changed, or one of the nine removed mempool views is back.
- [ ] `bash .claude/hooks/gate-selftest.sh` reports 0 failed, and the section 6 commands exit 0 with no ceiling moved.
- [ ] The `verify` skill was run on a local build of `/live/mempool` and `/live/mempool?mm=1`, with the steps in section 7. Fails when: either page does not draw, or throws an uncaught error.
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
for g in ../api/_tests/verify-*.mjs; do node "$g" || exit 1; done
```

The browser gates are left to CI.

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

Also give: the merge commit's full hash and its two parents · the bundle table's `lazyJsRaw` line.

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
