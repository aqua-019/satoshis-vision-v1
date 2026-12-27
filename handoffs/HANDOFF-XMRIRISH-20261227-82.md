---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261227-82
branch: claude/jolly-lamport-lso6t3
base: main
status: done
archived: false
mode: normal
outcome: "Three figures of the site are right to the last digit: the public nodes, the lowest and highest price of a stretch, and all coins so far."
written_by: cowork
owner: claude-code
---

# HANDOFF — three figures of our server

Base: `origin/main` at `a451c2d` (`a451c2d7b78a58186eb24eef0b3e92ab5046c4f1`, the #286 merge). `git fetch origin`; if `origin/main` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261227-82.md` first. The pull request goes into `main`.

Three server files and their gates, no page changes. Many other sessions work on `v7` at the same time. None of them touches `api/`.

**For Aqua, at merge time:** a merge commit, never a squash. This one goes live with the merge. The number of public nodes gets smaller, about 379 of 438 instead of 397 of 462: 24 of them never belonged to Monero's own network.

## 1 · GOAL

- **Public nodes are those of Monero's own network.** Today nodes of other networks are counted with them.
- **The lowest and the highest price of a stretch are those that it really had.** Today both can be among the prices that our server leaves out.
- **All coins so far are counted from the exact start,** and the day on which the reward became 0.6 is the right one.

## 2 · CONTEXT

L2 read all four at their source on 27 Dec 2026.

- **Other networks among the nodes.** monero.fail's list has nodes of the test networks under `monero`, and does not say which. At 04:17 UTC it had 462 nodes in `clear` and `onion`, 397 of them reachable. The chain stood at 3,836,850. Of the reachable ones 379 were at most 108 blocks behind it. The other 18 stood far away, 11 near 2,280,900 and 7 near 3,160,000. Of those that did not answer, 6 had a last height far away, too. The middle one of all reachable heights was 3,836,791.
- **A list without a node.** An answer like `{}` takes the place of the last count: `live` with 0, and `stale` with 0 if the source then fails. From the notes of -80.
- **Prices that are left out.** `downsample` in `api/markets.js` makes 400 prices of a longer list by taking them at even steps. A lowest or a highest price between two steps is gone. So on one day 90 days could have a higher lowest price than 30 days, which stand inside them.
- **The coins.** `handleEmission` in `api/xmr.js` counts from a rounded 18,132,000 XMR at block 2,641,623 and names 15 May 2022. By Monero's own rule the reward of a block is what is still to come, divided by 2 to the power of 19, and never less than 0.6 XMR. What is to come at all is 2 to the power of 64 of the smallest unit, less one. So the reward reaches 0.6 when 18,132,171.27 XMR exist, to less than one coin. Block 2,641,623 is the first that pays exactly 0.6 and its fees, and it came on 9 June 2022, 00:28:57 UTC: L2 read it from the chain.

## 3 · SCOPE

**IN**

**A. A node of another network is in no count.** The measure is the middle one of the heights of all reachable nodes, not the most frequent one: a small network whose nodes were all looked at in the same minute could win that. A node whose last height is more than 100,000 blocks from it, up or down, is left out before anything is counted, reachable or not: seen, reachable, the split, how often they answer, the heights. A node without a height stays, as today. Without any reachable height nobody is left out. No new key: `excluded` keeps its meaning, a line that could not be read, because pages say so.

**B. An answer without a single node is no answer.** It is treated like one that cannot be read: the last count comes as `stale`, and without one `unavailable` with that reason.

**C. A shortened list keeps its lowest and its highest.** `downsample` gives the first point, the last one, and of each group between them the lowest and the highest, in the order of time. Every point is a real one, and a longer list still gives exactly as many as asked for. Where a group's lowest and highest are the same point, a second one of that group comes along. A price that is missing or no number is never the lowest.

**D. The coins from the exact start.** 18,132,171.27 XMR and `2022-06-09` go into `handleEmission`, and the day into the remark of `api/_queue.js`. The answer keeps its keys, and the other points of the curve stay: they agree with the rule to a coin.

**E. The gates:** `verify-nodes`, `verify-markets` and `verify-tx-parse` hold it.

**OUT:** every page · how long an answer is fresh · the three times of -80 · `api/feeds.js`, `api/coingecko.js` and the jobs.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the keys of the three answers and their types · no host name in an answer · an unavailable answer holds no count · never `no-store` · one request to a source for each request that is passed on.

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

- [x] A list with 379 reachable nodes within 108 blocks of the chain, 11 near 2,280,900, 7 near 3,160,000 and 6 far ones that do not answer gives 438 seen and 379 reachable, and none of the 24 in the split, the bars or the heights. Fails when: one of them is counted.
- [x] The same when all 11 have the very same height and no other height occurs as often. Fails when: the most frequent height is the measure.
- [x] A node 100,000 blocks away counts, one 100,001 away does not, above and below. One without a height counts. With no reachable node at all nobody is left out.
- [x] `excluded` counts what it counted before, and no key of the answer is new or gone.
- [x] After a good count an answer `{}`, one with an empty `monero` and one with an empty `clear` and `onion` give that count as `stale`. A cold server says `unavailable`, with a reason, and holds no count.
- [x] Of 2,160 prices with one lowest and one highest at any place, 400 come back with both, the first and the last, in order, each of them a real one. Tried at every place, the second and the last but one among them. Fails when: the even steps come back, or a group ends one place too early.
- [x] A list of equal prices, one with gaps, one of exactly 400 and one of 401 give what C says, without an error.
- [x] `handleEmission` gives 18,132,171.27 at block 2,641,623, `2022-06-09`, and 0.6 more for each block after it. The curve still agrees with the rule to a coin at 400,000 and 2,400,000.
- [x] The answers have the keys and types that they had. `verify-nodes-dom`, `verify-markets-dom` and `verify-cls` stay green in CI.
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
MODEL: the lead for the code and the tests, `director-quality` as the judge, each on the model pinned for its seat in CLAUDE.md's lineup. No fallback.
EFFORT: the judge as pinned. For the lead `printenv CLAUDE_EFFORT` prints `xhigh`.
GATE-TALLY: evaluated 13 boxes, 1 open, the last one.
REVIEW: one round in a fresh context on `55a58d2`, FAIL on one Medium in a test. The server was right. Fixed in `9ae3952`, which touches tests only, so the judge asked for no second reading.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · 1 Medium in `verify-markets.mjs`: the even steps stayed green for 401 prices, and nothing covered the 721 of 30 days. Reproduced, fixed, the same probe is red now. Its Low ones are fixed too.

*Base: `a451c2d7b78a58186eb24eef0b3e92ab5046c4f1`. 24 new checks:* `verify-nodes` 127, 120 before · `verify-markets` 131, 120 before · `verify-tx-parse` 508, 502 before. 38 broken copies, each red:

| New | Red when |
|---|---|
| 462 nodes give 438 and 379, none of the 24 in any count (2, one with 11 equal heights) | nobody is left out · they go into `excluded` · the silent ones stay · the most frequent height is the measure · `sampledAt` is of the whole list |
| 100,000 blocks count, 100,001 do not, no height counts | `<` for `<=` · only below · one without a height is left out |
| no reachable height, two far apart | nobody is left at all · the mean of the two |
| I2P, alone too | not looked at there · a list with only I2P is no answer |
| no node: the last count as `stale` · `unavailable` when cold (2) | it is an answer · only a missing `monero` is none · another reason |
| lowest and highest at every place of 401, 721 and 2,160 (3) | even steps, also only under 800 · a group ends one too early or begins one too late |
| each group's two · equal prices · gaps · 400 as they are · 2 to 60 (5) | a group's lowest is dropped · one point twice · a missing price is 0 · 400 are cut · groups rounded up |
| the page draws one line | all places go to groups · nothing is filled up |
| the 90-day answer: its prices, its keys and types (2) | `null` becomes 0 · times of other prices · prices as text |
| 18,132,171.27 and 0.6 a block · two decimals · the day (3) | the rounded start · one block off · not rounded · the old day |
| the curve's tail · its other points · keys and types (3) | it keeps the rounded start · one point is off, at 1,600,000 or 6,000,000 · a key more |

*Measured once:*
- **The branch preview with real sources,** 27 Dec, 04:39 UTC: 378 of 438 nodes, all from 3,836,749 to 3,836,854. All coins 18,849,314.67 at 3,836,862. Of the 30 price lines 26 lacked their true low or high on production: XMR's 90-day low was 247.08 there and 241.47 on the preview. Block 2,641,623 has the time 9 June 2022, 00:28:57 UTC.
- **The `verify` skill** on `/live/network` and `/live/markets` before and after, 390, 768 and 1440 px, Network in the three themes: 397 of 462 became 379 of 438, and the lines stay in one piece.
- **Box 9:** `verify-nodes-dom`, `verify-markets-dom` and `verify-cls` are green here. **Section 6** exits 0, on `9ae3952` and again with the stamp. No size limit had to go up.

DECISIONS: none by Aqua in this session.
LEDGER-LINE: none.
INFERRED:
- **Groups take nine tenths of the 400 places, the rest fills the widest steps.** With all places in groups the page breaks a line where nothing is missing, because its own rule calls a step of more than three usual ones a gap: 7.5 to 96 % of made-up 90-day lines, by their shape. C holds as written: exactly 400, real points, each group's two.
- `sampledAt` is the newest check of the nodes that are counted. Of two middle heights the higher one is the measure. A height of 0 is no height. A list in which no line can be read is an answer without a node. The reason is `upstream-malformed`.
SCOPE SWEEP: `api/nodes.js`, `api/markets.js`, `api/xmr.js`, the remark in `api/_queue.js`, the three gates. In `app/` only the version.
DISCLOSED:
- **Two older checks of `verify-nodes` got a list with one silent node,** because an empty one is no answer any more, and `{}` and `null` moved to the new check.
- **A missing price is `null` in a line,** where it was 0.
- **Two browser gates ran here through a preload** that names the installed Chromium. No gate file was touched for it.
- **Reading the preview and production** made share links that end after 23 hours. No link or token was printed.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/304, a draft into `main`
LOG-LINE: the last line of `handoffs/LOG.md`, added with the stamp.
NOTES, for L2:
- **The corrected coin count reaches no page.** Nothing in `app/src` asks for `/api/xmr/emission`. `MarketsPage.tsx:167` has its own start of 18,132,000, on `v7` too: `/live/markets` stays 171 coins low, and its remark "Same constants as the backend" is no longer true.
- **Two pages name another start of the tail:** `TechTab.tsx:205` says May 2022 and block 1,978,433, `timeline.ts:121` says August 2022.
- Low · a real hole of about six hours in the source breaks a line a little more often: `mimblewimblecoin` over 30 days is two pieces, and was one.
- Low · `numOrNull(null)` is still 0 elsewhere in `api/markets.js`, so a missing 24-hour change reads as 0. Older.
- Low · if only nodes of another network answered, their height would be the measure.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -80 (#286)

- **VERIFY.** Live since 27 Dec 2026, 04:03 UTC, as `a451c2d`, and MATCHES its section 7. L2 read the live answer at 04:07 and at 04:14: the second one had asked the source again at 04:10 and said `live`, `full`, 398 instead of 397.
- **INFERRED:** stands.
- **ANSWERS to its notes.** A list without a node is part B here. The time `2026 23 UTC` and the share that agrees on the tip go with the old Network page, and the new one shows neither. The other Low ones stay as they are.
- **FOLDS.** None.
- **NEXT** on `main`: open.
