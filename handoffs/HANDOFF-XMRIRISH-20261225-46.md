---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-46
branch: claude/charming-hopper-jwas6k
base: main
status: done
archived: false
mode: normal
outcome: "The site's server holds the facts of the Updates page: every hour it reads one public file, takes it only when every record passes, adds what GitHub and two news feeds say, and gives all of it at one address."
written_by: cowork
owner: claude-code
---

# HANDOFF — PARTIAL: the facts of the Updates page, read and checked every hour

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

- [x] Today's file passes. Each of these is refused: a missing key, an unknown key, `__proto__` as a key, an angle bracket, an at-sign, a direction mark, a web address inside a text, an `http:` link, a link with a login or a port, a host that only looks like one on the list, 30 February, a record twice, messages out of order, a time in the future, a fork date while `set` is false, a fork set without a primary source, 200,001 bytes, a file older than the last good one, and one with under 70 % of its records.
- [x] On the same inputs the check here and the one at the named commit find the same number of problems, compared once by the session and not in CI. Fails when: a limit or a host differs.
- [x] After a refused file `facts` has the same bytes as before it, `file` says since when, and the first good file after it clears that. Fails when: one record of the refused file is in the answer.
- [x] Each of these leaves the last good state of its own part and lets the other three go on: a timeout, a 404, a 500, a body too long, broken JSON, a redirect. A 403 or 429 from GitHub ends the questions to GitHub for that run.
- [x] A run asks GitHub 16 times at most, with 27 tracked pull requests of which none is known. The first run fills 6 of those that are in no list, the next run 6 more, and one that is known is never asked for by itself.
- [x] A draft that was merged reads `merged`, a closed one without a merge `closed`. An older answer never replaces a newer state.
- [x] Of Monero Observer's feed no more than 131,072 bytes are read when it honours `Range`. When it does not, its last good news stays. A headline about a coin or a shop is not in the answer, and one about Jamtis is.
- [x] `/api/feeds?src=upgrade` reads the store once and asks nobody else. An empty, broken or unreachable store gives the unavailable answer. A second parameter, or another way to write the address, is a 400 like for the other sources.
- [x] Without `CRON_SECRET`, or with a wrong one, the job answers 401 before it reads or asks anything. When the store cannot be read it writes nothing.
- [x] No log line has a text, a link or a title from outside, only counts and times.
- [x] Each new assertion was seen to fail once on a broken copy, and each edited one is listed with its old and new text. The section 6 commands exit 0, and the new test file runs in CI and in `verify-all`.
- [x] Re-judged in a fresh context by `director-quality`: a file that passes and should not, a part of a refused file that is shown, and a run that spends more of GitHub's 60 than stated. No finding of Medium or higher is left.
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

STATUS: PARTIAL. All of section 3 is built, and twelve boxes are closed. The one about the preview stays open in one point that this session cannot reach, a browser on the preview itself, see UNVERIFIED below.
MODEL: the lead, which wrote the code, `director-quality` for the review, and `devops-deployer` to read the preview, each on the model pinned for its seat in CLAUDE.md's lineup. The MODEL line of every return agreed with its pin. No fallback.
EFFORT: `director-quality` and `devops-deployer` as pinned in their agent files, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 14 boxes, 2 open. One is the box about the preview. The other asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result.
REVIEW: `director-quality` · fresh context yes · 2 rounds, PASS, PASS · Medium or higher 0 in both · Low 7 in the first, five fixed and two left, 5 in the second, four fixed and one left, see NOTES · not reproduced 0. In both rounds it wrote its own probes and faults. After them the same seat looked at the lines that settled the second one and nothing else: each confirmed, nothing new
SCENARIO-STATUS: none, normal mode
LOOP LOG:

*Base: `568163b` (`568163b668385daec221639af7fdd9bb8ca67593`), `origin/main` with #275. Until the preview everything ran on stubs: no real GitHub, feed or store.*

- round 1, on the first code commit · PASS · 0 Medium or higher, 7 Low.
  - A file that passes and should not: none. 44,254 cases over all 206 places of the shape and 9,196 random changes, each beside the original check. The only differences are the two stricter rules under DISCLOSED.
  - A part of a refused file that is shown: none, in the answer, the store or the log.
  - A run that spends more of GitHub's 60 than stated: none. 16 is the most.
  - The other addresses of `/api/feeds`: 1,020 comparisons with the base, no difference.
  - Low L1 · `api/cron/upgrade.js · B.2` · the time of the states moved although a fourth repository's list had not been asked for. Reproduced. FIXED, with an assertion.
  - Low L2 · `api/cron/upgrade.js · B` · two runs at the same time ask twice, and the later one's file stays for an hour. Reproduced. Left, the header says it now.
  - Low L3 · `api/_releases-core.js · older` · a store that answers 200 without a `result` counts as empty, and a run with a refused file then wrote nothing good over the last good file. Reproduced. FIXED in the job, see DECISIONS.
  - Low L4 · `api/cron/upgrade.js · B.4` · `FCMP&#43;&#43;` stayed as it is in a headline. Reproduced. FIXED, with a case.
  - Low L5 · `api/cron/upgrade.js · B.4` · the cut at 160 characters could leave half an emoji. Reproduced. FIXED, with a case.
  - Low L6 · `api/_updates-core.js · A` · two invisible characters and two odd forms of a link pass, here and in the original. Reproduced. Left, see NOTES.
  - Low L7 · `verify-upgrade.mjs` · about 30 rules could be broken without a red. Reproduced. FIXED: ten assertions more, 71 other broken files, 81 by now, and the hash of the tables.
- round 2, on the commit that settled round 1 · PASS · 0 Medium or higher, 5 Low.
  - L1, L3, L4, L5 and L7 confirmed as settled. The job that writes nothing without a good file looks the same at the address as before.
  - Again no file that passes and should not, no part of a refused file, and 16 questions at most, tried with files of 1 to 60 repositories. 19,683 made-up hostile headlines left nothing that is not allowed.
  - Low R2-1 · `api/cron/upgrade.js · B.4` · numeric entities were decoded in a title and not in its link, so `fcmp&#43;&#43;` in an address led to a page that does not exist. Reproduced. FIXED, with a case.
  - Low R2-2 · `api/cron/upgrade.js · B` · a store that only seems empty and a good file: the run begins anew, so for some hours the file can be an older one and states can be missing. Reproduced. Left, the header says it.
  - Low R2-3 · `verify-upgrade.mjs` · a title said that it holds all patterns, and the one of the primary sources was not among them. Reproduced. FIXED: the title says less, and there are two cases more.
  - Low R2-4 · `verify-upgrade.mjs` · other marks in a link, the place where a space may stand at the end, the 60 problems at most and the form of the stored file part could be changed without a red. Reproduced. FIXED, with 14 cases.
  - Low R2-5 · `api/cron/upgrade.js · B.4` · two halves of a character with an invisible one between them became one invisible character. Reproduced. FIXED, with a case.
- after the rounds · only the lines that settled round 2, the same seat · PASS, each of them confirmed, nothing new. It put 360,168 made-up links through the job: 44,514 reached the answer, and every one is a plain https link to the feed's own host. See DISCLOSED.

*What is kept, and what is answered.*

| With today's file | Plain | gzip |
|---|---|---|
| the stored value after a first run | 79,705 bytes | 20,364 bytes |
| the answer after it | 79,735 bytes | 20,388 bytes |
| the stored value with all 27 states and 24 headlines of 160 characters | 86,949 bytes | 20,621 bytes |
| the answer then | 86,979 bytes | 20,645 bytes |

That is about 125 MB a month to and from the store, and 302 MB if the file were as long as it may be. The check on the way out takes about 1 ms.

*What a run asks, by host.*

| Host | A first run | A later one that knows all | At most |
|---|---|---|---|
| `api.github.com` | 15: 2 lists, 6 pull requests, 7 repositories | 9: 2 lists, 7 repositories | 16: 3 lists, 6 pull requests, 7 repositories |
| `raw.githubusercontent.com` | 1 | 1 | 1 |
| `www.getmonero.org` | 1 | 1 | 1 |
| `monero.observer` | 1, for 131,072 bytes | the same | the same |
| the store | 1 read, 1 write | the same | the same |

*The check here and the one at the named commit,* compared by this session and not in CI: 110,668 changed copies of today's file, with changes to the shape, the lengths, the links, the days, the order and the counts. Both find the same number of problems. The two exceptions are meant, see DISCLOSED. The shape, the limits, the hosts and the patterns have the same hash, and the gate holds it.

*Section 6.* On the tree of the last code commit: `npm run typecheck`, `npm run build`, `npm run verify:static`, `npm run verify:bundle` and the 19 gates in `api/_tests/`. Every one exits 0. With the stamp in place the first four ran again, 0 as well, and no page's size limit had to go up.

*The `verify` skill, local part.* The job and the address behind a real HTTP server, with a made-up store and made-up sources.

- The address before the first run: 200, `unavailable`, the same keys, `s-maxage=30`, one read of the store.
- The job without its secret: 401, nobody asked. With it: 200, 1 read, the three other hosts once each, GitHub 15 times, 1 write.
- The address after it: live, `s-maxage=900, stale-while-revalidate=3600`, one read of the store and nobody else, the facts as they are in the file. `FCMP&#43;&#43;` reads `FCMP++`, in a link too, and the shop is not there.
- A refused file with a word of its own in it: the facts are as before, the word is nowhere, `file` says since when and that it has 1 problem.
- The same with a store that only seems empty: the job answers 500 `there is no good file` and writes nothing. After that the facts are still there.
- `&n=5`, `SRC=upgrade` and `src` twice: 400, `no-store`, nobody asked.
- The store down: the address is `unavailable` with 30 s, the job 500 `store read failed`.
- The stamp: `v6 · #277` stands in the header of `/`, `/future` and `/live/mempool` at 390, 768 and 1,440 px, and leads to the release notes.
- With Node's own `fetch`, on this machine: of a feed of 2.5 MB 131,072 bytes come. A redirect, an endless body, a `Range` that is not honoured and a 429 each keep the last good state.

*CI on the draft before the stamp.* `typecheck + build + offline gates` was green, with the new gate in it. `aqua-gate` was red, as the handoff has it for that commit: its log names the open boxes and nothing else. The five shards with the browser gates were still running when this was written. What counts is the run on the stamp commit.

*The preview of the last code commit.* 25 Dec, 16:07 to 16:09 UTC, 24 addresses, one request each, through the Vercel tool, the only way from this session to a preview. The lead checked the raw answers.

| Address | Answer |
|---|---|
| `/api/feeds?src=upgrade` | 200, `unavailable`, every key there and null or empty: the job has not run yet |
| `/api/cron/upgrade` without its secret | 401, `unauthorized` |
| `/api/feeds?src=upgrade&n=5` | 400, `unknown parameter` |
| `/`, `/future`, `/live/mempool` | 200 each |
| `/api/xmr/mempool`, `/fees`, `/tip`, `/network`, `/blocks?limit=100` | 200 each: 15 transactions with `pool_list` `ok`, four tiers, block 3,835,781, and 100 blocks |
| `/api/coingecko?path=simple/price` with its three parameters | 200, both coins |
| `/api/nodes` | 200, `live`, and by its own word partial, which is the state of its source |
| `/api/feeds?src=getmonero&n=5` | 200, five posts |
| `/api/feeds?src=mrl&n=6` | 200, five rows |
| `/api/feeds?src=ghrepo&repo=`, nine repositories | 200 each |

*Its pages.* In a local Chromium, with the preview's own answers behind this build, the three pages asked for 18 addresses, all of them in the table: 7 on `/`, 17 on `/future` and 6 on `/live/mempool`. At 1,440 and at 390 px no request failed, nothing was asked elsewhere, the console was silent, and nothing was wider than the window. None of them asks for `src=upgrade`.

UNVERIFIED on the preview, and so its box stays open and the title says PARTIAL:

- **A browser on the preview itself.** This container's network does not allow its host, asked once at 16:12 UTC. It takes a minute in a browser that is logged in to Vercel: open `/`, `/future` and `/live/mempool` and look for a failed `/api/` request. Vercel's comment on the pull request has the link.

UNVERIFIED anywhere:

- **The two feeds as they are today,** see DISCLOSED. getmonero.org's is the one that `src=getmonero` reads and shows already. Of Monero Observer's, section 2 says that it is RSS 2.0, newest first, and answers a `Range`. How titles and links are written in it was not seen here. After the first run the log says whether it was read, and the address whether there are headlines.
- **The job with the real store, the real file and the real GitHub.** Its first run is the one at minute 52 after the merge, and `[upgrade] unread=none` in the log means that it read all of it.
- How long a run takes there. It stops asking after 44 s, and the function has 60.
- What the edge makes of the times over hours.

*New assertions, and for each a broken copy that failed it.* Each copy had one change and stood outside the repo. What stands after `<-` is that change. There were 216, and each of the 77 assertions of `verify-upgrade.mjs` was red at least once.

```
A · the check
today's file passes <- 20 messages are the most, not 120
refused: a missing key <- a key that is not there is no matter
refused: an unknown key <- nor is one that nobody knows
refused: `__proto__` as a key <- an unknown key is looked for along the prototype too
refused: `__proto__` as a channel <- the name of a channel is not looked at
refused: an angle bracket <- angle brackets are allowed
refused: an at-sign <- the at-sign is
refused: a direction mark <- the marks U+202A to U+202E are
refused: a web address inside a text <- `https://` in a text is
refused: one without its https <- `www.` is
refused: an http: link <- `http:` links pass
refused: a link with a login <- the login is not looked at
refused: a link with a port <- the port is not
refused: a host that begins like one on the list <- a host has to begin like one on the list
refused: a host that ends like one on the list <- it has to end like one
refused: 30 February <- 30 February is what the clock makes of it
refused: a day in a 13th month <- an impossible month throws
refused: a record twice <- a pull request may stand there twice
refused: messages out of order <- the order of the messages is no matter
refused: a time in the future <- `checkedAt` may be still to come
refused: a day in the future <- the days of `outside` may
refused: a fork date while `set` is false <- a date may stand beside `set: false`
refused: a height while `set` is false <- a height may stand beside `set: false`
refused: a fork set without a date <- a fork may be set without a date
refused: a fork set without a primary source <- the source of a fork is not looked at
refused: one whose source only begins like a primary one <- only as it is written
refused: 200,001 bytes <- one byte more is allowed
refused: a file older than the last good one <- an older file is taken
refused: one with under 70 % of its records <- 69 % are enough
refused: each of 81 other files that break one rule <- `>` is allowed · the backslash is · control characters are · the marks U+200B to U+200F are · the marks U+2060 to U+206F are · U+FEFF is · `http://` in a text is · `HTTPS://` is · a number passes as text · the length of a text is not looked at · nor a space at its ends · any word passes for one of a list · text passes as a number · the range of a number is not looked at · no least number · no greatest · a number passes for true or false · a list with a day in it passes as one · 24:00 passes as a time · a number as a link has another problem · a link may be longer than 300 characters · a space in it is allowed · a quotation mark is · a password without a name is · a number passes as an id · or as a channel · a list passes as the set of channels · there may be 13 channels · a record as a list throws · the number of records is not looked at · a list as a record has other problems · two stages may have the same id · two decisions · two changes · two rows of `strength` · two releases · two people may have the same name · two repositories · two entries of `ready` · the order of the story is no matter · nor is that of `outside` · nor that of the targets · nor that of the meetings · nor that of the events · an event may be still to come · a day of the story may · a message may · a message may name any channel · or one that every object has · a goal may be 0 · the source of a fork may be monero-project/monero-site · `newerThan` is not looked at · a primary source may stand anywhere in the address · in a link the single quotation mark is allowed · the opening angle bracket is · the closing one is · the backslash is, in a link · the caret is · the backtick is · the opening brace is · the bar is · the closing brace is
the shape, its limits and patterns, the hosts and the 60 problems at most are those of the named commit <- one more host · one character more in a text · one more in the owner of a repository · the lede may end in a space · 61 problems are counted
what lies just inside a limit passes <- 71 % are asked for · 200,000 bytes are too many already · getmonero.org is no primary source
a problem says where, and never what the file has there <- the key is named · the name of the channel is
B · the job
a first run: one read and one write of the store, the file, the two feeds, and GitHub 15 times, one question after the other <- the repositories are asked at the same time · a list has 99 entries
every question says who asks and carries no secret, and only the second feed is asked for a part <- the site does not say who it is · the secret of the job goes along · GitHub is not told which form is wanted
it keeps the file as it is, and the states, pushes and headlines with the times <- the time of the pushes stays · the time of the states does
27 pull requests of which none is known or in a list: 6 more are filled in each run, and none is asked for twice <- 5 a run · a known one is asked for by itself
numbers that GitHub does not know do not keep the others out <- each hour begins with the same ones
a run asks GitHub 16 times at most: 3 lists, 6 pull requests and 7 repositories <- 4 lists · 8 repositories · 7 pull requests
with more repositories among the pull requests than a run asks for lists, the time of the states does not move <- the three lists that were read count as all
the last push is asked for only where the address is `https://github.com/<owner>/<name>` <- any address at github.com is asked for · the beginning of a longer address is
a merged draft reads `merged`, one closed without a merge `closed`, and an issue has no state and is not asked for again <- a draft stays one when it is merged · an issue counts as a pull request · an issue is asked for again
an older answer never replaces a newer state or push, and a time still to come is not taken <- the newest answer wins · a time still to come is taken · the newest push does, whatever its time
what the file no longer names is dropped <- old states are kept · old pushes are
a 403 from GitHub is the last question of the run, and what came before it is kept <- a 403 does not end the questions
a 429 from GitHub is the last question of the run, and what came before it is kept <- a 429 does not
no answer in time: the part it hits keeps its last good state and time, and the others move on <- no limit for the answer
a body that never ends: the part it hits keeps its last good state and time, and the others move on <- none for its body
a 404: the part it hits keeps its last good state and time, and the others move on <- a 404 is read as a file
a 500: the part it hits keeps its last good state and time, and the others move on <- a 500 is read as an answer
a body too long: the part it hits keeps its last good state and time, and the others move on <- no limit for an answer · none for the second feed · a file too long counts as none
broken JSON, or a feed without an item: the part it hits keeps its last good state and time, and the others move on <- a feed without an item empties the news
a redirect: the part it hits keeps its last good state and time, and the others move on <- a redirect is followed
control: without a failure all five parts move on <- the news never move on
a refused file changes no byte of `facts`, nothing of it is kept, answered or asked for, and `file` says since when; the first good one clears that <- since when is counted anew each time · the refused file is taken · a part of it is kept · the good file after it does not clear that
a file that is older or much smaller than the last good one is refused by the job <- the last good file is not looked at
a store that cannot be read: 500, and nothing is asked or written <- a store that fails counts as empty · one that is not set up does
no secret, no request's secret or a wrong one: 401 before anything is read or asked <- no secret on the server is no matter · a secret without `Bearer` is enough
a store that cannot be written, or a run in which nothing answers, is a 500, and the second writes nothing <- a run that read nothing is written · a write that failed is a 200 · a run that read nothing is written again
a run in which only one list answers keeps the state that it brought, and no time moves <- only a time that moved counts as read
without a good file nothing is written: a store that seems empty may only have failed to say what it holds <- nothing good is written over the last good file
of a kept file that does not pass any more nothing is asked for, and it keeps no good one out <- a kept file from the future keeps every other out · a kept file is not looked at before GitHub is asked
what goes wrong inside of a run is a 500 without a word about it, and nothing is written <- the error is described
a part of another form in the store counts as never read, and the rest is used <- a kept part is taken as it is · the links of the kept news are not looked at · any word is a state · any time of a state · any time of the states · any time of a push · any time of the news · a record as a list of news · any day of a headline
an answer has 8 s <- 80 s
after 44 s no question is started, and none is waited for: what there is gets written <- questions go on after 44 s · the last answer has its full 8 s
of Monero Observer's feed 131,072 bytes are read and the newest 12 about the upgrade kept: tags, entities and invisible characters gone, no coin, no shop, and not the item that the cut goes through <- one byte less is asked for · the item that the cut goes through is kept · the leading tag stays · an angle bracket is no matter · every headline is taken · the invisible characters stay · a title has 161 characters · half an emoji stays at the cut · numeric entities stay · one beyond the last character throws · a hexadecimal one is read as decimal · two halves become one invisible character
each of the 15 words, in any case, makes a headline one about the upgrade <- without FCMP · without Carrot · without Jamtis · without Helios · without Selene · without turnstile · without stressnet · without curve · without quantum · without Bulletproofs · without Cuprate · without Research Lab · without Monero Tech · without hard fork · without network upgrade · capital letters count
when `Range` is not honoured the feed is dropped unread, and an answer longer than was asked for as soon as it is too long: the last good news stay <- a whole feed is read too · a part from the middle is · an unwanted answer is not dropped · 2 MB of the second feed may come
a headline needs a day, and a plain link to the feed's own host once its entities are decoded; a feed that has none about the upgrade gives an empty list with its time <- any host of the list will do · a day is not needed · numeric entities stay in a link · a link is looked at before they are decoded
of getmonero.org the newest 12 posts are kept, and a feed in the form of the real one is read <- 13 posts
a feed that is made to be slow to read does not hold the run up <- a post is read to its end
C · the address
live: the last good file and what belongs to it, from one read of the store and nobody else <- another `s-maxage` · the store is read twice
unavailable: the same keys, null or empty, for 30 s, when the store is empty, broken, unreachable, not set up, of another form, or its facts do not pass by the clock of the request <- the facts are not looked at on the way out · the long time for an empty answer · any time of the file is taken · any time of a refusal is · any number of problems is
a second parameter or another way to write the address is a 400, and nobody is asked <- `n` is allowed
D · schedule and log
every hour at minute 52, on which only the recorder runs too, for 60 s at most <- at minute 45 · 61 s
a line of the log and a reply of the job hold counts, times and words of ours, and nothing from outside <- the title of a post is in the line · a failure writes a line of its own

verify-addresses.mjs, edited
each plain address answers with its edge time and asks for no more than it says, `src=upgrade` too <- another `s-maxage` · the store is read twice
```

*Existing assertions that say something else now, old and new,* each seen to fail as well.

| Where | Old | New | Seen to fail |
|---|---|---|---|
| `verify-nodes`, the functions of `vercel.json` | `=== 9`, "exactly 9 entries" | `=== 10`, "exactly 10 entries" | the new entry left out |
| `verify-poolclaims` C19, the jobs | `[60, 5]`, "and there is no sixth job" | `[60, 6]`, "and there is no seventh job" | the new job left out |
| `verify-addresses`, the plain addresses of `feeds` | without the new one | `['/api/feeds?src=upgrade', 's-maxage=900, stale-while-revalidate=3600', '1 store']`, and a value for its key in the made-up store | as above |
| `verify-bounded`, the names that may stand for a cap | `MAX_UPSTREAM_BYTES`, `MAX_TX_LIST_BYTES`, `AVATAR_MAX_BYTES`, `POOL_LIST_MAX_BYTES` | the same, `FACTS_MAX_BYTES` and `OBSERVER_MAX_BYTES` | a cap by another name, and a read without one |

DECISIONS:
- **What L2 left open, and what was chosen.**
  - *A file that is too long or no JSON* counts as refused, with 1 problem. After a timeout, a 404, a 500 or a redirect there is no file to judge, so nothing of that part changes, its time neither.
  - *Without any good file nothing is written,* also not the news of that run. Nobody could see them, because the address is `unavailable` without facts. And a store that seems empty may only have failed to say what it holds.
  - *Which unknown pull requests are asked for:* six in the file's order, and every hour begins six further on. So numbers that GitHub does not know cannot keep the others out.
  - *When a time moves:* `statesReadAt` when every repository of the pull requests gave its list, `pushesReadAt` when every one asked for gave its push. After half an answer the new states are there, and the time stays.
  - *How long a run takes:* 8 s for an answer, and after 44 s no question is started or waited for.
- **The check judges a kept file again before it is used,** as the last good one and for the questions to GitHub. One that does not pass any more keeps no good one out.
LEDGER-LINE: R-13, in `handoffs/PLANNING-LEDGER.md`, as section 3 D has it
INFERRED:
- "The newest" posts and items are the first ones of a feed. Section 2 says that of Monero Observer's, and the preview shows it of getmonero.org's.
- The day of a headline is the day in UTC.
- "`[ANN]` or the like" is anything in square brackets at the beginning, more than one of them too.
- Whether a title is about the upgrade is judged on all of it, before the tag goes and before the cut.
- "An angle bracket" leaves a title out after its entities are decoded, and invisible characters go.
- A number in the file's `prs` that is an issue at GitHub has no state. When it was seen in a list it is not asked for by itself.
SCOPE SWEEP:
- `xmri:upgrade:v1` has one writer and one reader. No page asks for the new address, and no file under `app/src` changed but for the version stamp.
- The sum of GitHub's 60 stood in two files, `api/cron/codebase.js` and `api/cron/record.js`. Both say 44 now. No other place names it or lists the jobs.
- `src=getmonero`, `src=codebase` and `src=ghrepo` are as they were. `parseAtom` and `decodeEntities` are used by the job and unchanged. `api/feeds.js` also hands out `FEEDS` now, so that the feed's address stands in one place.
- `api/_releases-core.js`, whose store functions the job shares, is unchanged.

DISCLOSED:
- **Two rules are stricter here than at the named commit,** so the number of problems can differ there. An impossible month or day, `2026-13-45`, is a problem here, and the original stops with a `RangeError`. And the source of a fork has to be a primary one also after `..` in its address is worked out: `https://github.com/monero-project/monero/../../x/y` leads to somebody else's page, and the original takes it. Today's file is not touched by either.
- **`verify-bounded.mjs` was edited, which the handoff does not name.** It knows by name which caps a bounded read may have, and the two of this job are new: 200,000 and 131,072 bytes. Without the two names CI is red.
- **Only the beginning of each post is read,** 2,000 characters, because the older patterns in `api/feeds.js` are slow on a very long one. `src=getmonero` keeps them as they are.
- **The other repository was cloned to read it,** at the named commit and outside of this one. Nothing was written there, and nothing of it is loaded but data.
- **The two feeds are refused by this session's network,** once each and before the code was written. No other way around was tried.
- **The browser gates did not run here.** CI ran them.
- **Four Low findings of the second round were fixed and not put under NOTES,** where the handoff has what is Low after it. They took a few lines of the job and some cases of the test, and one of them would have sent readers of a headline to a page that does not exist. The same seat then looked at these lines alone.
- **Six planted faults showed nothing at first,** because they changed nothing that a test could see. The faults or the cases were made better, and each turns its assertion red now.
- **To read a preview, Vercel's tool makes a share link by itself,** or takes one that is there. It ends after 23 hours. No link and no token was read or printed.

PR: https://github.com/aqua-019/satoshis-vision-v1/pull/277, a draft into `main`
NOTES:
- Low L2 and Low R2-2 of the review, left as they are because the header of the job says them: two runs at the same time ask twice, and a store that only seems empty makes a run with a good file begin anew. Both take care of themselves within some hours.
- **The check judges form, not meaning.** What a text says is as right as the file's writer has it. That follows from R-13, and the rules at the named commit are the same. A stricter rule belongs in both repositories at once. What that means in practice is in the final message to Aqua.
- Low L6 of the review, left as it is: `U+061C` and `U+00AD` pass in a text, and so do `https://@github.com/x` and `https://github.com:443/x`. A stricter rule here alone would let the file's writer pass a file that this side refuses. It belongs in both at once.
- A repository that is renamed or gone stops `pushesReadAt` for good. Its old push stays, and only `unread=repos` in the log shows it.
- When a repository's list cannot be read for about a week, a pull request that moved in that time and has dropped out of the newest hundred keeps its old state until it moves again. Section 3 says that a known one is never asked for by itself.
- In the shape a `number` may have a fraction, as in the original.
- A 200 from the store without a `result` counts as empty for every job that uses `storeRead`. Here it does little harm now, see Low R2-2. The other jobs were not looked at.
- CLAUDE.md's count of the gates was out of date before this change.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -45 (#275)

- **VERIFY.** Live since 25 Dec as `568163b`, and MATCHES its section 7. 134 comparisons of the preview with the live site, 118 of them light readings, showed no difference in any figure. On the live site 28 readings all add up with the light way at work, the recorder lost no minute, and both removed addresses are gone.
- **ANSWERS to its notes.** The raised limit of `/about/sources` stands. Its open box is closed: L2 opened eight of the preview's pages in a browser and found no failed request.
- **FROM `v7`.** The page's own check of a lock past 2^53 comes with the next handoff there.
- **FOLDS.** None.
- **NEXT** on `main`: a limit on how often one caller may ask.
