---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-80
branch: claude/ecstatic-goldberg-drl5k5
base: main
status: done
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

- [x] One warm server, asked at 0, 1, 10 and 20 minutes: it passes on the first, the third and the fourth request, and each of those says `live` with the count that the source has then. Fails when: the old branch comes back.
- [x] The source fails at 26 minutes: the count of minute 20 comes as `stale`. It still fails at 57 minutes: `unavailable`, without a count.
- [x] A list without `i2p` gives `live`, `full`, `partial: false`, 0 for I2P, and `s-maxage=300, stale-while-revalidate=900`. One without `clear`, one without `onion`, one with `i2p: null` and one with an unknown section stay `partial` and `degraded`.
- [x] `sampledAt` is the newest across the nights into Monday, Thursday and Friday, and one that is no date is passed over.
- [x] The answer has the keys and types that it had. `verify-nodes-dom` and `verify-cls` stay green in CI.
- [x] Each new assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [x] `director-quality` read the diff in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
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

STATUS: DONE, but for the last box: it asks for a green CI on the commit that holds this report. The pull request carries that result.
MODEL: the lead for the code and the tests, `backend-api` and `test-engineer` as readers, `director-quality` as the judge, each on the model pinned for its seat in CLAUDE.md's lineup. No fallback.
EFFORT: the three seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 9 boxes, 1 open, the last one.
REVIEW: one round in fresh contexts on `217d03e`, FAIL, and a second look at its fix `4eac620`, PASS. The server was right both times: 36,000 answers over random times, twice, are those of the judge's own model. All six Medium lay in what the new tests let through. What is left is Low, see NOTES.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · 6 Medium in `verify-nodes.mjs`: HTTP code not read · answer from memory not read · expected answer taken from the server's own object · no partial list over time · a failed request of a cold server not counted, nor one left for later · `sampledAt` only over nodes that answer. Round 2 · 0.

*Base: `e6a3999b081313ad29a845ab1291fca4764ecbb5`. Twelve new checks in `verify-nodes.mjs`,* 120 now and 108 before. Each of the twelve was red on a broken copy:

| New | Red when |
|---|---|
| asked at 0, 1, 10 and 20 minutes: passed on at the first, third and fourth, live with the count of then | the early branch is back · the last answer is never fresh · it comes with `no-store` |
| minute 1 gives the answer of minute 0 | it gets the time of now |
| the source fails: minute 20 as `stale` at 26, `unavailable` at 57 | no last answer · kept for 60 minutes · sent as 502 |
| each of the four failures, one request each | one of them does not fall back · asked twice · fresh for 2 or 6 minutes |
| `unavailable` names its reason and holds no count | a count of 0 before the first answer |
| a partial list on a warm server | it is not kept · it does not come back as `stale` |
| a list without `i2p` is whole | a missing `i2p` makes it partial |
| ten other lists stay partial | one of the shapes counts as whole |
| `sampledAt` after midnight, three nights | the largest text wins · only nodes that answer count |
| no date gives `null`, `2026-08-03T12:05:45Z` is one | the text comes out · that form is no date |
| the same keys and types, live and stale | a key more or less · a number as text |
| no host name of the list in them | the host of an I2P node stands in `source` |

*Measured once:*
- **Against the base:** the first answer to 4,000 made-up lists, with checks of one day, and to the fixture has the same bytes and headers, but for the 188 that only lack `i2p`. None of those is partial any more.
- **The branch preview with the real source,** 27 Dec: `live`, `full`, 415 of 463, 0 for I2P at 00:12 UTC, and at 00:17 it asked again. Production at 23:57: `stale`, with a check 37 minutes old.
- **The `verify` skill:** `/live/network` over 65 minutes of a moved clock, the source down from 26 to 62. Before: STALE from 5 to 25 without a request, no count from 30 to 60. Now: live until 25, STALE from 30 to 50, no count at 55 and 60, live again at 65.
- **Box 5:** `verify-nodes-dom` and `verify-cls` are green, here and in CI on `4eac620`.
- **Section 6** exits 0, on `4eac620` and again with the stamp. No size limit had to go up.

DECISIONS: none by Aqua in this session.
LEDGER-LINE: none.
INFERRED: **`sampledAt` keeps the source's own words,** `Sat, 26 Dec 2026 23:20:04 GMT`: C says which check, not in which form. A text is a date when it is written like that or like `2026-08-03T12:05:45Z`, with or without milliseconds, and in no other way. That keeps an address out of the answer.
SCOPE SWEEP: no other address and no page, in `app/` only the version. `v7` has both files as they were at the base, so bringing `main` into it will not clash there.
DISCLOSED:
- **Older comments in `api/nodes.js`** that were not true are corrected too: how often it asks, where `api/markets.js` does the same, why 45 seconds.
- **My first comparison with the base** had no list without `i2p` in which a node answered. It was repeated with better lists.
- **Reading the preview and production** made share links that end after 23 hours. No link or token was printed.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/286, a draft into `main`
LOG-LINE: the last line of `handoffs/LOG.md`, added with the stamp.
NOTES, for L2:
- **`/live/network` prints the time of the check wrongly,** twice: `2026 23 UTC`. It cuts out the place where ISO 8601 has the time. Older. Either both places read the date, or the server gives it in that form, which is one line.
- **The same page says that 8.19277108433735% agree on the tip and 332 nodes are behind.** Most heights are spread over 121 blocks, about four hours: monero.fail seems to check its nodes one after the other, and the page compares them as if of one moment. Older. At 390 and 768 px the values of that panel lie on the line below.
- Low · an answer without a node, like `{}`, takes the place of the last count: `live` with 0, and STALE with 0 if the source then fails. A and B ask for it. One condition and one test would keep the last real count.
- Low · with B the usual list gets the long times: a count can still say `live` 25 minutes after it was fetched, 5 in the server and 20 at the edge.
- Low · of two requests at the same time, the one that fails calls the other's new count `stale`. Older.
- Low · nine older lines of `verify-nodes` print a comparison and check nothing. A comment in `useNodePopulation.ts` still explains `stale` the old way, and the one on `newestCheck` leaves out the milliseconds.
- Low · the new tests would not see a partial list asked for twice by a cold server, `sampledAt` without nodes that have no height or no history, or a wrong time in a second `stale` answer.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -70 (#285)

- **VERIFY.** Live since 26 Dec as `e6a3999`, and MATCHES its section 7. The hourly job ran twice after it without a problem, and the page has the links of the new facts.
- **INFERRED:** all stand.
- **ANSWERS to its notes.** The rules that were missing are in the other repository since 26 Dec. This one gets them with -79, on `v7`, together with a new built-in copy of the facts.
- **FOLDS.** None.
- **NEXT** on `main`: open.
