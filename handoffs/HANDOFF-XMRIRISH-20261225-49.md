---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-49
branch: claude/nifty-gauss-cljgc1
base: main
status: in_progress
archived: false
mode: normal
outcome: "A store that answers without saying anything never counts as an empty one, so no job begins its record again because of it. The check of the facts file has the rules of the newest one in its own repository, and a feed's post is read only as far as it is needed."
written_by: cowork
owner: claude-code
---

# HANDOFF — three small rules for what the server reads

Base: `origin/main` at `b29dc2d` (`b29dc2dbde8d53f44267a26ef6fcd07970cb0b06`, the #277 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-49.md` first.

One writing worker is enough. Server code only, no page changes. Another session works on `v7` at the same time.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge.

## 1 · GOAL

- **The records are safe from an odd answer of the store.** They cannot be made again: the pool's minutes, the blocks and their days.
- **The facts file is judged by the same rules on both sides.** What its own repository lets through passes here, and the other way round.
- **No feed can keep a function busy.**

## 2 · CONTEXT

Measured by L2 on 25 Dec at the base. Re-measure a line number before relying on it.

- **The store.** `storeRead` in `api/_releases-core.js` calls a key empty when `result` is `null` and also when there is no `result` at all: `{}`, `[]`, `null` and `{"error":"…"}` with a 200 are all `empty`. The store writes `{"result":null}` for a key that does not exist. `api/cron/record.js` begins a record anew when it hears `empty`, at seven keys, and the write at the end of the run replaces the old one. No such answer was ever seen.
- **The facts' rules** moved on at `aqua-019/irishupdates`, commit `e6f4da84d12da8e20c16ca1a8e751bbaa829b209`, file `scripts/check-core.mjs`. The data file is the same as at `b01f35e`. New there: `ACCOUNTS`, the twelve accounts that a link at `github.com` or `gist.github.com` and a `repo` may name · a link has to begin with `https://<host>/` as it is written · `U+00AD` and `U+061C` are refused in a text. The two rules that were stricter here, about impossible days and the source of a fork, are in it as well.
- **A feed's post.** `parseAtom` in `api/feeds.js` looks through each post as a whole. A post of 480,000 characters takes it 18 s. In today's feed of getmonero.org the longest has 12,611 characters, and title, link and day end by the 301st. `api/cron/upgrade.js` cuts each post at 2,000 before it calls `parseAtom`, and `src=getmonero` does not.
- **L2 tried all three on a copy.** Of the 19 gates in `api/_tests/` one turns red, `verify-upgrade.mjs`, in four places: two cases that name accounts outside the list, the hash of the tables, and the run with made-up repositories. On 30,000 changed copies of the file both checks find the same number of problems. A post of 2 MB takes 2 ms, and today's feed gives the same 20 posts.

## 3 · SCOPE

**IN**

**A. The store.** `storeRead` says `empty` only for an answer that is an object with a `result` of its own, which is `null`. An answer without one is an `error`, like one that cannot be read. What `error` leads to in each job and address stays as it is.

**B. The facts' rules.** `api/_updates-core.js` gets the rules of the commit above. Its header and the note in `verify-upgrade.mjs` name that commit, and no longer say that two rules are stricter here. A problem still never says what the file has there, neither the host nor the account. The hash in the test is the one of the tables of that commit, with `ACCOUNTS` among them.

**C. The posts.** `parseAtom` looks at the first 2,000 characters of each post. The job calls it without a cut of its own.

**OUT:** any page · the wording and the shape of the facts · a change to the other repository · what a job does with an empty store · a limit on how often one caller may ask: that is a setting of the platform and needs no code.

**CITES:** I-01, I-05, I-06, R-01, R-02, R-03, R-04, R-07, R-10, R-13.

**PINS:** a key that does not exist is still `empty`, so a new record can begin · every address gives the bytes it gives today · no code is loaded from the other repository, only data.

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
- Section 7 in this handoff fits on two screens. The list of faults is a table with one line each.

**For this change.**

- No real store, GitHub or feed in a test.
- A made-up repository in `verify-upgrade.mjs` gets the name of an account on the list, so that the run still has more of them than it may ask for. The count of 16 questions stays.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] `storeRead` calls each of these an `error`, each with a 200: `{}`, `[]`, `null`, `5` and `{"error":"…"}`. `{"result":null}` is `empty`, and a stored value is `live`. Fails when: one of them is `empty`.
- [ ] A run of the recorder whose store answers `{"error":"…"}` with a 200 writes nothing and is a 500, for the 1-minute record. For each of its six other keys that record is left as it was. With `{"result":null}` a record begins. Fails when: the old record is replaced.
- [ ] The same answer makes no other job write over what it had: `releases`, `x`, `codebase`, `poolclaims`, `upgrade`.
- [ ] Today's file at `main` of the other repository passes. Each of these is refused: a link to another account at `github.com` and at `gist.github.com`, one that climbs out of a listed account with `..`, a listed account in other capitals, `https://github.com` alone, `https://@github.com/tevador/x`, `https://github.com:443/tevador/x`, a `repo` of another account, and a text with `U+00AD` or `U+061C`.
- [ ] On the same inputs the check here and the one at `e6f4da8` find the same number of problems with no exception, compared once by the session and not in CI. Fails when: an account, a host or a limit differs.
- [ ] `src=getmonero` and the job give the same posts from today's feed as before. A post of 2 MB made of unfinished tags is through in under half a second at both.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [ ] Re-judged in a fresh context by `director-quality`: an answer of the store that still loses a record, and a link that passes and should not. No finding of Medium or higher is left.
- [ ] On the preview, one request each: `src=upgrade`, `src=getmonero&n=5`, `src=poolrecord`, `src=blockrecord` and `src=codebase` answer with a 200.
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

Also give: the base commit · each new assertion with the probe that failed it · each edited one with its old and new text · for each job, what it does now with a store that answers without a `result`.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -46 (#277)

- **VERIFY.** Live since 25 Dec as `b29dc2d`, and MATCHES its section 7. The first run at 16:52 UTC read everything: no problem in the file, 13 of the 27 states, 7 pushes, 12 and 12 headlines, 15 questions to GitHub, 4.8 s. The answer holds the file as it is, and its states are the ones that GitHub gives.
- **ANSWERS to its notes.** Its open box is closed: L2 opened the three pages on the preview in a browser and found no failed request. The headline about Certbot belongs there, because the page has that step among its outside facts, so `curve` stays in the list. Low L6 and the store without a `result` are B and A here. The count of the gates in `CLAUDE.md` is a matter for the stack.
- **FOLDS.** None.
- **NEXT** on `main`: open.
