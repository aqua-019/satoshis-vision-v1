---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-50
branch: claude/sharp-dijkstra-4wuakh
base: main
status: in_progress
archived: false
mode: normal
outcome: "The site's server takes a facts file that also holds the forks, the sentences on the curves, the words of two drawings and the five protocols, so that no page has to have them typed in."
written_by: cowork
owner: claude-code
---

# HANDOFF — the facts file may hold four more entries

Base: `origin/main` at `2f25a45` (`2f25a45f9a76e890489c16927844bd354818eef8`, the #278 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-50.md` first.

One writing worker is enough. Server code only, no page changes. Two other sessions work on `v7` at the same time.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge.

## 1 · GOAL

- **Everything the site says about the upgrade can come from the daily checks.** The file that they write may hold it, and the server lets it through.
- **Nothing breaks on the way.** Today's file goes on passing until the new one is there, and an entry that is there once cannot get lost unseen.

## 2 · CONTEXT

Aqua ruled on 25 Dec that every figure and detail about the upgrade comes from the scheduled checks, and none is typed into the site.

- **The file** is `data/updates.json` in the public repository `aqua-019/irishupdates`. The job `/api/cron/upgrade` reads it from `main` there every hour and keeps the last good one. `api/_updates-core.js` decides what is good, by hand-copied rules of `scripts/check-core.mjs` there. An unknown key makes a file bad.
- **The new rules and the new file** are at commit `ec2f698efe09016f9c5cc07828ce0e8d9ec6b5ce` of that repository, on the branch `next`: 89,380 bytes. L2 brings them to `main` there once this handoff is live, never before. All keys of today have the same content in it.
- **What is new in the rules:**
  - four keys that a file may do without: `phases`, `curveText`, `drawings`, `protocols`. `SHAPE` there has their form, and `README.md` says what they hold;
  - a key of the last good file that is missing in the new one is a problem: `has lost <key>`;
  - no fork twice in `phases` and one `next` at most, no protocol twice, and no figure twice in one protocol;
  - the host `cuprate.org`, and the account `Cuprate` at GitHub.
- **L2 tried it on a copy.** Both files pass. On 12,000 damaged copies the check there and the one here found the same number of problems each time. Of the 19 gates in `api/_tests/` one turned red, `verify-upgrade.mjs`, in one place: the hash of the tables.

## 3 · SCOPE

**IN**

**A. The rules.** `api/_updates-core.js` gets the rules of the commit above, and its header and the note in `verify-upgrade.mjs` name it. A problem still never says what the file has there. The hash in the test becomes the one of the new tables.

**B. The tests.** The file of that commit lies among the fixtures beside today's, and both pass. The cases of section 5 are added.

**C. The ledger.** These three lines go to the end of `handoffs/PLANNING-LEDGER.md`, word for word. The first is the one that -49 proposed.

```
- I-11 · 2026-12-25 · A stored record is begun anew only when the store says that its key does not exist, and a write counts only when the store says that it was done · source Aqua, 2026-12-25
- R-14 · 2026-12-25 · Every figure and state about the upgrade that the site shows comes from the file of R-13, on every page, and none is typed into the code. The scheduled checks write it once a day, which takes the place of the six hours in R-10. What the checks have no source for is not shown · source Aqua, 2026-12-25
- R-15 · 2026-12-25 · Text on every page is readable in all three themes: 12 px or larger at every width, and at least 4.5 to 1 against what is behind it, or 3 to 1 where it is large. This replaces R-11 · source Aqua, 2026-12-25
```

**OUT:** any page · the job, the address and what they answer · a change to the other repository · the content of the file.

**CITES:** I-01, I-05, I-06, R-01, R-02, R-03, R-04, R-07, R-10, R-13. I-11, R-14 and R-15 are new with this handoff.

**PINS:** a file without the four keys passes as long as the last good one has none of them either · every address gives the bytes it gives today · no code is loaded from the other repository, only data.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.**

- One planted fault for each new assertion.
- One round of review. What is Low after it goes into `NOTES:`.
- Section 7 fits on one screen and a half.

**For this change.**

- No real store, GitHub or feed in a test.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Today's file and the one of the commit above both pass. Fails when: the four keys are asked for, or unknown.
- [ ] After a good file with the four keys, one without `phases`, `curveText`, `drawings` or `protocols` is refused, and the job keeps the last good one. After one without them, one with them is taken. Fails when: a key gets lost and the file passes.
- [ ] Each of these is refused: two `next` forks, a fork twice, a protocol twice, one of the five missing, a figure twice in one protocol, a tone that is none of the three, a part of an address with a length of 0, `<b>` in a `now`, a figure without a link, and an unknown key inside a protocol.
- [ ] A link to `https://cuprate.org/…` and one to `https://github.com/Cuprate/…` pass. One to `https://user.cuprate.org/…` and one to `https://github.com/cuprate/…` do not.
- [ ] On the same inputs the check here and the one at `ec2f698` find the same number of problems with no exception, compared once by the session and not in CI. Fails when: a limit, a host or an account differs.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [ ] Re-judged in a fresh context by `director-quality`: a way in which a file that passes loses something or carries something it should not. No finding of Medium or higher is left.
- [ ] On the preview `src=upgrade` answers with a 200 and `live`.
- [ ] The three lines of C stand at the end of the ledger, word for word, and no other line of it changed.
- [ ] Section 7 is filled, the LOG line is in and CI is green on the last commit of the pull request into `main`, opened as a draft before the stamp commit, with Known limits in its text.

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
NOTES:

Also give: the base commit · each new assertion with the probe that failed it · each edited one with its old and new text.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -49 (#278)

- **VERIFY.** Live since 25 Dec as `2f25a45`, and MATCHES its section 7. L2 ran the 19 gates again, compared the two checks on 30,000 copies and planted 13 faults: 12 were caught, and the other changes nothing. After the merge the recorder's runs were fine, all records were whole and the other jobs saved.
- **ANSWERS to its notes.** The review's note on the shared rules goes to Aqua.
- **FOLDS.** Its ledger line is I-11, in C here.
- **NEXT** on `main`: open.
