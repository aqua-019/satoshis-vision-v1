---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-49
branch: claude/nifty-gauss-cljgc1
base: main
status: done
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

- [x] `storeRead` calls each of these an `error`, each with a 200: `{}`, `[]`, `null`, `5` and `{"error":"…"}`. `{"result":null}` is `empty`, and a stored value is `live`. Fails when: one of them is `empty`.
- [x] A run of the recorder whose store answers `{"error":"…"}` with a 200 writes nothing and is a 500, for the 1-minute record. For each of its six other keys that record is left as it was. With `{"result":null}` a record begins. Fails when: the old record is replaced.
- [x] The same answer makes no other job write over what it had: `releases`, `x`, `codebase`, `poolclaims`, `upgrade`.
- [x] Today's file at `main` of the other repository passes. Each of these is refused: a link to another account at `github.com` and at `gist.github.com`, one that climbs out of a listed account with `..`, a listed account in other capitals, `https://github.com` alone, `https://@github.com/tevador/x`, `https://github.com:443/tevador/x`, a `repo` of another account, and a text with `U+00AD` or `U+061C`.
- [x] On the same inputs the check here and the one at `e6f4da8` find the same number of problems with no exception, compared once by the session and not in CI. Fails when: an account, a host or a limit differs.
- [x] `src=getmonero` and the job give the same posts from today's feed as before. A post of 2 MB made of unfinished tags is through in under half a second at both.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0.
- [x] Re-judged in a fresh context by `director-quality`: an answer of the store that still loses a record, and a link that passes and should not. No finding of Medium or higher is left.
- [x] On the preview, one request each: `src=upgrade`, `src=getmonero&n=5`, `src=poolrecord`, `src=blockrecord` and `src=codebase` answer with a 200.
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

STATUS: DONE, but for the last box: it asks for a green CI on the commit that holds this report. The pull request carries that result.
MODEL: the lead, which wrote the code, and `director-quality` for the review, each on the model pinned for its seat in CLAUDE.md's lineup. The MODEL line of its return agreed with the pin. No fallback.
EFFORT: `director-quality` as pinned in its agent file, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 10 boxes, 1 open, the last one.
REVIEW: `director-quality` · fresh context yes · 1 round, FAIL · Medium 1, fixed · Low 5, four fixed and one left, see NOTES · not reproduced 0. After the fix the same seat looked at the changed lines alone: PASS, each confirmed, nothing new
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1, all of it reproduced
- Medium · `api/_releases-core.js · the ruling on writes` · any `result` counted as a write that was done, `{"result":null}` too, and at the key of the days a finished day was lost for good, with a 200. FIXED: only `OK` counts. After eleven odd answers at each of the seven keys the recorder is a 500 now, and no day is lost.
- Low · `api/_releases-core.js · A` · `{"result":5}` was `live`, and four jobs began anew. FIXED, with two cases.
- Low, three · `api/_tests` · no test saw a write without a time limit, a `repo` whose account only begins like a listed one, or `releases` going on without the pulls. FIXED, a case each.
- Low · `api/cron/x.js` · left, see NOTES.

*Base: `b29dc2d` (`b29dc2dbde8d53f44267a26ef6fcd07970cb0b06`), `origin/main` with #277.*

*What each job does now when the store answers a 200 without a `result`:*

| Job | To a read | To a write |
|---|---|---|
| `record` | The 1-minute record: 500 after that one read, nothing written. Each of the six others: it stays as it was, the pool's minute is still kept, 500 | 500, and the next run makes up for it, but never for a block's attribution, as the job's header says |
| `releases` | Read only when GitHub gave one of the two lists: 500, nothing written | 500 |
| `x`, `codebase`, `poolclaims`, `upgrade` | 500 before anybody is asked, nothing written | 500 |

At the base `x`, `codebase`, `upgrade`, and `releases` without one list, wrote a new record over the old one after that read and answered 200, and `record` did so at each of its seven keys.

*The 46 new assertions,* and the planted fault that turned each red:

| Fault | Red |
|---|---|
| `storeRead` as it was | `releases-pipe`: six answers without a `result`, or with an `error` beside it, are an error · `record` O1 · `x` · `codebase` |
| a `result` that is no text is live | `releases-pipe`: `{"result":5}` and `{"result":{}}` are an error |
| `{"result":null}` is an error | `releases-pipe`: it is an empty key · `record` O2 |
| a stored value is given back unread | `releases-pipe`: it is live |
| `storeWrite` as it was | `releases-pipe`: after eleven other answers a write was not done · `record` O3 |
| no write counts | `releases-pipe`: after `{"result":"OK"}` it was done |
| a write has no time limit | `releases-pipe`: one whose answer does not end is given up |
| `releases` as it was | `releases-pipe`: one list missing, the store with `{"error":"…"}` or an HTTP 500, four cases |
| `releases` stops at an empty store too | `releases-pipe`: with no ledger yet it begins with the other list |
| the account of a link is not looked at | `upgrade`: another account at `github.com` |
| it is looked at only at `github.com` | `upgrade`: another one at `gist.github.com` |
| it is taken before `..` counts | `upgrade`: a link that climbs out |
| its capitals do not matter | `upgrade`: a listed account in other capitals |
| a link may be written in any way | `upgrade`: one that ends with its host, an empty login, the port 443 |
| the account of a `repo` is not looked at | `upgrade`: a repository of another account |
| `U+00AD` is allowed | `upgrade`: a soft hyphen |
| `U+061C` is allowed | `upgrade`: an Arabic letter mark |
| a post is read up to its 1,999th character | `feeds`: one whose link ends with the 2,000th is read |
| up to its 2,001st | `feeds`: one whose link ends there is not, and the next one is |
| up to its 200,000th | `upgrade`: a post of 2 MB, in a run and at `src=getmonero` |

*The edited ones,* all but the first in `verify-upgrade.mjs`. Each was red once too.

| Assertion | Old | New |
|---|---|---|
| `poolclaims` C9, a store that cannot be read | HTTP 500 | also `{"error":"ERR"}` with a 200 |
| the same for `upgrade` | four ways | also that one |
| the hash of the tables | `… the hosts and the 60 problems …`, `9e7a6656…28c7f3` | `… the hosts, the accounts and the 60 problems …`, `dd45b973…82455a` |
| an empty store and a refused file | `without a good file nothing is written: a store that seems empty may only have failed to say what it holds` | `with nothing in the store a refused file writes nothing, and a good one begins` |
| a source that only begins like a primary one | `…/monero/../../x/y` | `…/monero/../../tevador/y` |
| each of the other files that break one rule | 81, one at `github.com/x/y?…` | 90, that one at `github.com/tevador/y?…` |
| a problem says where, and never what the file has there | 7 problems | 9, two with the mark as an account |
| a refused file changes no byte of `facts` | 3 problems | 5 |
| 16 questions at most · the time of the states · the last push | accounts `a`, `b`, `c`, `more` | `tevador`, `plowsof`, `apple`, `cake-tech` |

*Measured once by the session:*
- **Both checks on the same inputs:** 123,803 cases, 12,531 of them good files: no difference in number, no exception. With one account, host, limit or character changed on one side, 26,949, 26,887, 1 and 207 differ.
- **Today's file and feeds:** the file has no problem, the job stores the same bytes as at the base, and `src=getmonero` gives the same at six values of `n`. A post of 2 MB takes a run 41 ms at most, and the address 7 ms. **77 addresses** with a full, an empty and a failing store: status, `Cache-Control` and bytes as at the base.
- **Section 6** exits 0, on the code commit and again with the stamp. No page's size limit had to go up. **The `verify` skill** through a real HTTP server: a bad query is a 400, a job without its secret a 401, and an answer of the store that hangs, is cut off or too long is given up in its time. In a browser `/about/sources` is as before, and with an odd store it adds that the store did not answer usefully.
- **The preview,** 25 Dec, 17:58 UTC, one request each: the five addresses of the box are a 200, and the facts at `src=upgrade` are today's file, so it passes the new rules. `src=upgrade&x=1` is a 400, `/api/cron/releases` without its secret a 401.

DECISIONS:
- **Ruled by Aqua on 25 Dec, for this pull request.** Section 3 A and box 3 say two things about `releases`. Box 3 holds: when GitHub gave only one of the two lists and the store cannot be read, the run writes nothing and answers 500. A key that does not exist still begins a record.
- **Ruled by Aqua on 25 Dec, for this pull request.** The same answer to a write, which section 2 does not name, is closed too: a write counts only when the answer has a `result`.
LEDGER-LINE: `I-11 · 2026-12-25 · A stored record is begun anew only when the store says that its key does not exist, and a write counts only when the store says that it was done · source Aqua, 2026-12-25`
INFERRED:
- A write counts only when that `result` is `OK`, which Upstash documents for a plain `SET`, the only kind that the jobs send. That is stricter than the ruling's words, and the Medium is why.
- An answer with a `result` and an `error` is an error, and so is a `result` that is neither `null` nor a text. The jobs write JSON, and that comes back as a text.
- `releases` stops at any store that cannot be read, not only at the odd answer.
SCOPE SWEEP: whoever uses the store does it through these two functions: the six jobs, `api/feeds.js` and `api/releases.js`. `parseAtom` has two callers, `src=getmonero` and the job. Under `app/src` only the version stamp changed.
DISCLOSED:
- **Eight old cases of `verify-upgrade` turned red, where section 2 counts four places.** The run with made-up repositories is three of them. A refused file has two problems more, and a store that only seems empty is an error now, so that case is gone.
- **`verify-addresses.mjs` was touched too:** its made-up store answered a write with `null` and says `OK` now.
- **The other repository was cloned to read it,** and its file and the two feeds were fetched for the comparisons. To read a preview, Vercel's tool makes a share link that ends after 23 hours. No link or token was printed.
- **The browser gates did not run here.** CI runs them.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/278, a draft into `main`
NOTES:
- **A real answer to a write is seen only after the merge,** because the jobs run in production alone. The recorder is the first, within a minute. If the store worded it in another way, the jobs would answer 500 `store write failed`, and the records would still go on.
- Low, older · `api/cron/x.js:106` · when the write of the profile picture fails, the job tries again only after seven days. Sooner costs paid reads, so that is Aqua's to decide.
- Older · a stored text that is no record, like `{}`, still makes `releases`, `x`, `codebase` and `upgrade` begin anew. Only something else that writes to these keys could put one there.
- `/about/sources` says "the store holds no ledger yet" also when the store cannot be read. Pages are out of this handoff.
- What the review says about the rules that both repositories share goes to Aqua directly.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -46 (#277)

- **VERIFY.** Live since 25 Dec as `b29dc2d`, and MATCHES its section 7. The first run at 16:52 UTC read everything: no problem in the file, 13 of the 27 states, 7 pushes, 12 and 12 headlines, 15 questions to GitHub, 4.8 s. The answer holds the file as it is, and its states are the ones that GitHub gives.
- **ANSWERS to its notes.** Its open box is closed: L2 opened the three pages on the preview in a browser and found no failed request. The headline about Certbot belongs there, because the page has that step among its outside facts, so `curve` stays in the list. Low L6 and the store without a `result` are B and A here. The count of the gates in `CLAUDE.md` is a matter for the stack.
- **FOLDS.** None.
- **NEXT** on `main`: open.
