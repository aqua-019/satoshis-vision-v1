---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-80
branch: claude/ecstatic-goldberg-drl5k5
base: main
status: in_progress
archived: false
mode: normal
outcome: "The number of public nodes is as new as its source, and it says STALE only when the source does not answer."
written_by: cowork
owner: claude-code
---

# HANDOFF — the node count asks its source again

Base: `origin/main` at `e6a3999` (`e6a3999b081313ad29a845ab1291fca4764ecbb5`, the #285 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-80.md` first. The pull request goes into `main`.

One server file and its gate, no page changes. Many other sessions work on `v7` at the same time. None of them touches these two files.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge: the word STALE beside the node count goes away.

## 1 · GOAL

- **Whoever reads the number of public nodes gets the newest count that the source has.** Today it is up to half an hour old, and marked STALE for 29 of 30 minutes, although the source answers.
- **STALE means again what it says:** the source did not answer, and this is the last count that it gave.

## 2 · CONTEXT

Three faults in `api/nodes.js`, all three replayed by L2 on 26 Dec 2026 with a clock that can be moved:

- **It does not ask again.** A warm server keeps the last answer. Once that is no longer fresh, the branch `else if (age < graceMs)` serves it as `stale` until it is 30 minutes old, and monero.fail is not asked. Further down the file has it right: after a request that failed, the last answer comes as `stale`.
- **Every answer counts as incomplete.** monero.fail leaves out a section that has no node in it. Today `monero` holds `clear` (278), `onion` (185) and `web_compatible`, and no `i2p`. `parseHealth` calls that `partial`, so the quality is `degraded`, and the answer is fresh for 45 seconds instead of 300.
- **After midnight it names the older time.** `sampledAt` is the largest one as text: `Sun, 27 Dec 2026 23:50:00 GMT` beats `Mon, 28 Dec 2026 00:10:00 GMT`. That is wrong in the first hours of each Monday, Thursday and Friday.

Measured at 23:43 UTC: the source had checks from 23:40, the site said 23:20 and `stale`. The source renews itself about every ten minutes.

No test asks a warm server a second time, so all of them stay green with the faults and without.

## 3 · SCOPE

**IN**

**A. It asks again.** Fresh: the last answer, without a request, as today. No longer fresh: the source is asked. Only when it does not answer, for one of the four reasons, the last answer comes as `stale`, until 30 minutes after it was fetched, as today. The early branch goes.

**B. A list without `i2p` is whole.** It has no I2P nodes, and that is 0. A `clear` or `onion` that is missing, a section that is `null`, an unknown section and an answer that cannot be read stay `partial`.

**C. `sampledAt` is the newest by time.** What is no date does not count. With none left it is `null`, as today.

**D. The gate** `verify-nodes` gets a warm server: one handler, a clock that is moved, a source that is counted and can fail.

**OUT:** every page · `api/_nodes.js` · how long an answer is fresh, and the 30 minutes · the other addresses. L2 looked at them: `api/markets.js` asks first and falls back after a failure, the others keep no answer of this kind.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the keys of the answer and their types, which `useNodePopulation.ts` checks · no host name in an answer · an unavailable answer holds no count · never `no-store` · one request to the source for each request that is passed on.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion.
- One round of review. What is Low after it goes into `NOTES:`.
- Section 7 fits on one screen.

**For this change.**

- No real source in a test. `verify-nodes` counts the requests that nobody stubbed, and that stays 0.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- A known red in CI that is not yours: a shard that fails at "Install Chromium" before any gate ran. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] One warm server, asked at 0, 1, 10 and 20 minutes: it passes on the first, the third and the fourth request, and each of those says `live` with the count that the source has then. Fails when: the old branch comes back.
- [ ] The source fails at 26 minutes: the count of minute 20 comes as `stale`. It still fails at 57 minutes: `unavailable`, without a count.
- [ ] A list without `i2p` gives `live`, `full`, `partial: false`, 0 for I2P, and `s-maxage=300, stale-while-revalidate=900`. One without `clear`, one without `onion`, one with `i2p: null` and one with an unknown section stay `partial` and `degraded`.
- [ ] `sampledAt` is the newest across the nights into Monday, Thursday and Friday, and one that is no date is passed over.
- [ ] The answer has the keys and types that it had. `verify-nodes-dom` and `verify-cls` stay green in CI.
- [ ] Each new assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [ ] `director-quality` read the diff in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
- [ ] The draft pull request into `main` is open with Known limits in its text, the stamp commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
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
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
LOG-LINE:
NOTES:

Also give: the base commit · each new assertion with the probe that failed it.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -70 (#285)

- **VERIFY.** Live since 26 Dec as `e6a3999`, and MATCHES its section 7. The hourly job ran twice after it without a problem, and the page has the links of the new facts.
- **INFERRED:** all stand.
- **ANSWERS to its notes.** The rules that were missing are in the other repository since 26 Dec. This one gets them with -79, on `v7`, together with a new built-in copy of the facts.
- **FOLDS.** None.
- **NEXT** on `main`: open.
