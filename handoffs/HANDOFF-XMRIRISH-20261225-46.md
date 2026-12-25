---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-46
branch: claude/charming-hopper-jwas6k
base: main
status: in_progress
archived: false
mode: normal
outcome: "The site's server holds the facts of the Updates page: every hour it reads one public file, takes it only when every record passes, adds what GitHub and two news feeds say, and gives all of it at one address."
written_by: cowork
owner: claude-code
---

# HANDOFF — the facts of the Updates page, read and checked every hour

Base: `origin/main` at `568163b` (`568163b668385daec221639af7fdd9bb8ca67593`, the #275 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-46.md` first.

One writing worker is enough. Server code only: no page changes, and no page asks for the new address yet.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge.

## 1 · GOAL

- **The Updates page of V7 gets facts that keep themselves current,** without a release and without a person in between.
- **Nothing wrong gets through.** A file that breaks one rule is not shown in part. The last good one stays.
- **The visitor's browser asks only this site.**

## 2 · CONTEXT

Measured by L2 on 25 Dec. Re-measure a line number before relying on it.

- **The file.** `https://raw.githubusercontent.com/aqua-019/irishupdates/main/data/updates.json`: public, 79,055 bytes, `text/plain`. A daily task rewrites it at about 07:45 New York time. That repository's `README.md` says what each key holds.
- **Its rules** are one pure function without dependencies, `checkUpdates` in `scripts/check-core.mjs`, at commit `b01f35e46792926103f2bb88a18fa5bf8e2dd953` there. They cover the shape, lengths and number of records, the allowed characters, real dates, the hosts a link may go to, order in time, a fork date without a primary source, a file older or much smaller than the last good one, and 200,000 bytes at most.
- **The pattern is here already:** `api/cron/codebase.js` with `api/_codebase-core.js`, and `src=codebase` in `api/feeds.js`.
- **GitHub without a token** allows 60 questions an hour. `releases` uses up to 24 and `codebase` up to 4. Reading `raw.githubusercontent.com` is not one of the 60.
- **One question is enough for most pull requests.** `/repos/<repo>/issues?state=all&sort=updated&direction=desc&per_page=100` of `monero-project/monero` weighs 464 KB, reaches back 7 days, and has `state`, `draft` and `pull_request.merged_at` for each. 17 of its entries changed in the last 24 hours. Of the 20 open ones that the file tracks there, 6 were in it: the others have not moved for longer.
- **getmonero.org's feed** (`FEEDS.getmonero`) weighs 135 KB, and `parseAtom` reads it.
- **Monero Observer's feed,** `https://monero.observer/feed.xml`, weighs 2,466,271 bytes, more than `MAX_UPSTREAM_BYTES`. It is RSS 2.0, newest first, and answers a `Range`. Its first 20 items end at byte 45,877. It announces everything about Monero, coins and shops too.
- **Free minutes.** `releases` runs at every 10th, `x` at every 15th, `codebase` at 17, `poolclaims` at 3, 8, 13 and so on, `record` every minute.

## 3 · SCOPE

**IN**

**A. The check,** `api/_updates-core.js`: `checkUpdates` with the same shape, limits, host list and rules as at the commit above, as CommonJS. The host list in this repo is the one that counts here.

**B. The job,** `api/cron/upgrade.js`, at minute 52 of every hour, 60 s at most, behind `CRON_SECRET` like the others. It writes one key, `xmri:upgrade:v1`, and is its only writer. Four parts, each with its own last good state and time. One that fails leaves the others alone.

1. **The file.** Read from the fixed address above, no redirect followed, 200,000 bytes at most. It replaces the last good one only when `checkUpdates` finds nothing, with the last good one as `previous`. Otherwise the last good one stays, and the store keeps since when files are refused and how many problems the newest one has.
2. **Pull requests.** For each repository in the file's `prs`, three at most, the one question above. A tracked one that is in no answer and has no known state is asked for by itself, 6 at most in a run, so the first hours fill it. A state is `open`, `draft`, `merged` or `closed`, with the time GitHub last changed it. States of pull requests that the file no longer names are dropped.
3. **Repositories.** For each address in the file's `repos` that is `https://github.com/<owner>/<name>`, 7 at most: the time of the last push.
4. **News.** The newest 12 posts of getmonero.org, and of Monero Observer's first 131,072 bytes, asked for by `Range`, the newest 12 whose title is about the upgrade: `FCMP`, `Carrot`, `Jamtis`, `Helios`, `Selene`, `turnstile`, `stressnet`, `curve`, `quantum`, `Bulletproofs`, `Cuprate`, `Research Lab`, `Monero Tech`, `hard fork` or `network upgrade`, in any case. Day, title and link of each. A title loses a leading `[ANN]` or the like, is cut at 160 characters, and is left out when it still has an angle bracket. Links go only to the feed's own host. The item that the cut goes through is left out.

After a 403 or 429 from GitHub the run asks GitHub nothing more. A run asks GitHub 16 times at most, which makes 44 of the 60 with the other jobs. The notes in `api/cron/codebase.js` and `api/cron/record.js` that state the sum say the new one.

**C. The address,** `/api/feeds?src=upgrade`, no other parameter. It reads the store once and asks nobody.

- Live: `source`, `status: "live"`, `facts` (the last good file as it is), `file` (when it was read last, and if refused since when and how many problems), `github` (states by `<repo>#<number>`, pushes by repository, when read), `news` (`official`, `observer`, when read). `s-maxage=900, stale-while-revalidate=3600`.
- Nothing usable in the store: 200 with `status: "unavailable"`, the same keys, `null` or empty, `s-maxage=30`.
- `facts` passes `checkUpdates` once more on the way out, by the clock of the request and without `previous`. When it does not, that is the unavailable answer.

**D. Planning ledger.** Add to `handoffs/PLANNING-LEDGER.md`, with R-13 if it is free:

`- R-13 · 2026-12-25 · The facts on the Updates page come from the file in aqua-019/irishupdates and go live without a person's review once they pass the server's checks. A file that fails leaves the last good one in place · source Aqua, 2026-12-25`

**OUT:** any page, the menu and `/future` (they come on `v7`, L2 has the handoff) · a token for GitHub · opening the links in the file · `src=getmonero`, `src=codebase` and `src=ghrepo`, which stay as they are · a write to the other repository.

**CITES:** I-01, R-01, R-02, R-03, R-04, R-07, R-08, R-10.

**PINS:** no code is ever loaded from the other repository, only data · every other address gives the bytes it gives today · an answer never mixes two files · nothing of a refused file is in an answer or a log, only counts · R-10 holds in the data: no fork date without a primary source.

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
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.

**For this change.**

- No real GitHub, feed or store in a test. A copy of today's file is the fixture, with its commit named beside it.
- The counts of jobs and functions in `verify-nodes.mjs` (780) and `verify-poolclaims.mjs` (901), and the list of addresses in `verify-addresses.mjs`, change only that far. List each with its old and new text.
- A page's size limit that the stamp alone crosses may be raised by 250 bytes. Name it.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and `verify-memdetail` reading `{}` on a slow runner. Re-run that job once, or ask Aqua to. A second red is a real one.
- If the repo or the file contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Today's file passes. Each of these is refused: a missing key, an unknown key, `__proto__` as a key, an angle bracket, an at-sign, a direction mark, a web address inside a text, an `http:` link, a link with a login or a port, a host that only looks like one on the list, 30 February, a record twice, messages out of order, a time in the future, a fork date while `set` is false, a fork set without a primary source, 200,001 bytes, a file older than the last good one, and one with under 70 % of its records.
- [ ] On the same inputs the check here and the one at the named commit find the same number of problems, compared once by the session and not in CI. Fails when: a limit or a host differs.
- [ ] After a refused file `facts` has the same bytes as before it, `file` says since when, and the first good file after it clears that. Fails when: one record of the refused file is in the answer.
- [ ] Each of these leaves the last good state of its own part and lets the other three go on: a timeout, a 404, a 500, a body too long, broken JSON, a redirect. A 403 or 429 from GitHub ends the questions to GitHub for that run.
- [ ] A run asks GitHub 16 times at most, with 27 tracked pull requests of which none is known. The first run fills 6 of those that are in no list, the next run 6 more, and one that is known is never asked for by itself.
- [ ] A draft that was merged reads `merged`, a closed one without a merge `closed`. An older answer never replaces a newer state.
- [ ] Of Monero Observer's feed no more than 131,072 bytes are read when it honours `Range`. When it does not, its last good news stays. A headline about a coin or a shop is not in the answer, and one about Jamtis is.
- [ ] `/api/feeds?src=upgrade` reads the store once and asks nobody else. An empty, broken or unreachable store gives the unavailable answer. A second parameter, or another way to write the address, is a 400 like for the other sources.
- [ ] Without `CRON_SECRET`, or with a wrong one, the job answers 401 before it reads or asks anything. When the store cannot be read it writes nothing.
- [ ] No log line has a text, a link or a title from outside, only counts and times.
- [ ] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0, and the new test file runs in CI and in `verify-all`.
- [ ] Re-judged in a fresh context by `director-quality`: a file that passes and should not, a part of a refused file that is shown, and a run that spends more of GitHub's 60 than stated. No finding of Medium or higher is left.
- [ ] On the preview, one request each: `src=upgrade` gives the unavailable answer or a live one and never an error, the job without its secret is a 401, and `/`, `/future` and `/live/mempool` show no failed `/api/` request.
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

Also give: the base commit · each new assertion with the probe that failed it · each edited one with its old and new text · the size of the stored value and of the answer, plain and compressed · how many questions a first and a later run ask, by host.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -45 (#275)

- **VERIFY.** Live since 25 Dec as `568163b`, and MATCHES its section 7. 134 comparisons of the preview with the live site, 118 of them light readings, showed no difference in any figure. On the live site 28 readings all add up with the light way at work, the recorder lost no minute, and both removed addresses are gone.
- **ANSWERS to its notes.** The raised limit of `/about/sources` stands. Its open box is closed: L2 opened eight of the preview's pages in a browser and found no failed request.
- **FROM `v7`.** The page's own check of a lock past 2^53 comes with the next handoff there.
- **FOLDS.** None.
- **NEXT** on `main`: a limit on how often one caller may ask.
