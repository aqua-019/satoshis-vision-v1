---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261221-27
branch: claude/peaceful-faraday-dwoeej
base: main
status: done
archived: false
mode: normal
outcome: "The site shows how many transactions are really waiting, and a dash instead of 0 when no node gives the list."
written_by: cowork
owner: claude-code
---

# HANDOFF — count the whole mempool, and say so when there is no list

Base: `origin/main` at `753a460` (`753a4604bb95f8b61b2f8d8d5f1307a6a446641e`, the #256 merge). `git fetch origin`; if `origin/main` is anything else, STOP and report. Put the session's assigned branch there and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-27.md`. The pull request goes into `main`. -28 runs beside this one on `v7`; the two share no branch.

One writing worker is enough. No file under `api/` changes.

## 1 · GOAL

- Count, weight, median fee, oldest age and tier counts describe the whole pool, also when it holds more than the 100 transactions the page is sent.
- Wherever only the 100 are shown or charted, the page says so.
- When no node gives a list, the page shows dashes and says that. It never shows 0, "clear" or a live label for a pool nobody read.
- When the pool is really empty, the page shows 0 and the old list goes.
- For a pool of up to 100, nothing on any page changes.

## 2 · CONTEXT

Measured by L2 on 21 Dec, on production, on `753a460`, and on a trial build of this change. Re-measure a line number before relying on it.

**The fault, live.** With 124 transactions waiting, `/live/mempool` said 100 in at least six places: the NEXT card, the projected strip, the list's head, its "Show all" button, and two lines of the left rail. In 25 minutes the pool was over 100 in 15 of 73 samples, with a peak of 171.

**The cause.** `/api/xmr/mempool` sends at most 100 rows (`api/xmr.js:1231`), and the page counts rows. The same answer already describes the whole pool:

| Field | What it is |
|---|---|
| `tx_count` | the whole pool's count; `null` when there is no list |
| `pool_list` | `ok` or `unavailable` |
| `fee_histogram` | four buckets, slow to fastest, each with `tx_count` and `bytes`; `null` when the node gave no tiers |
| `median_fee_rate` | the whole pool's median (the upper middle one) |
| `oldest_tx_age_seconds` | the node's own figure, or `null` |
| `projected_block` | `tx_count` and `bytes` of a fee-sorted fill of the next block |
| `bytes_total` | the node's weight total. It is **not** the sum of the rows' sizes: 185,417 against 165,611 on one live answer |

**Two more faults in the same place.**
- `app/src/data/map.ts:296` keeps the previous list when the answer holds no rows, so an emptied pool still shows its old transactions as live.
- `app/src/data/xmrirish-feed.ts:235` counts every 200 as a success. An answer with `pool_list: "unavailable"` therefore reads as live, with 0 transactions, "Mempool is currently clear" and 0% of block capacity.

**Where rows are counted** (`app/src/`):

| Place | File and lines | What it shows |
|---|---|---|
| Footer | `layout/Footer.tsx:65` | count |
| Left rail | `layout/NetRail.tsx:23, 35, 47` | depth, count and weight. It waits for the network feed, not the mempool feed |
| Home tile | `pages/HomePage.tsx:199` | count |
| Network page | `pages/NetworkPage.tsx:268, 282-283, 330, 535, 597, 721-723` | session chart, fee chart, backlog, tile, panel head, caption. 535 and 597 wait for the network feed |
| Shared figures | `mempool/mem-stats.tsx:94-131, 165` | count, weight, oldest, median, tier bands. The boot console reads them too |
| Classic | `mempool/classic.tsx:164, 359, 391, 421, 472, 537, 626, 667` | NEXT card, tier cards, projected strip, fee depth, list head |
| Shared table | `mempool/mempool-shared.tsx:682` | says "mempool is empty" when only the network feed has answered |
| Fee auction simulator | `protocols/metaphors.tsx:605` | "0 tx" before any answer |

The twelve files under `app/src/` that this touches are byte for byte the same on `v7`, so the change reaches `v7` cleanly with the next sync.

**No gate can see any of this today.** No fixture sends the pool's `tx_count` or `pool_list`.

## 3 · SCOPE

**IN**

**A. The data.** `data/types.ts`, `data/map.ts`, `data/xmrirish-feed.ts`, `data/feed-status.ts`.
1. While `tx_count` is higher than the number of rows sent, the shared state carries the server's whole-pool figures. Otherwise it carries `null`, and every figure comes from the rows as today.
2. An answer with rows replaces the list, also when it has none. An answer without a list keeps the last good one.
3. An answer with `pool_list: "unavailable"` counts as a miss for the mempool feed. The existing rule then applies: two misses in a row make it stale, or down when it never had a list. Add a reason for it, `nolist`, beside `http`, `timeout` and `offline`.

**B. The places.** Every place in the table, by these rules:

| | Up to 100 | List cut (412 waiting, 100 sent) | No list yet | Empty pool |
|---|---|---|---|---|
| Count | rows | 412 | — | 0 |
| Weight | sum of row sizes | sum of the four buckets' `bytes`; `bytes_total` only when there are no buckets | — | 0 |
| Median, oldest | from the rows | the server's; the age counts as the node's | — | — |
| Tier counts and fee depth | from the rows | from the buckets | — | 0 |
| NEXT card | rows | `projected_block.tx_count` | — | 0 |
| Projected strip, foot | as today | the projected block's count and bytes, then `· 412 waiting` when fewer fit | — | 0 |
| Tier cards, "n next block" | as today | left out: the server gives no such figure per tier | left out | as today |
| List head | as today | `showing 14 of 100 listed · 412 tx in mempool` | `— tx in mempool` | as today |
| "Show all" button | as today | `Show all 100 listed transactions` | none | none |
| Fee chart caption, Network | as today | `Over 100 of 412 mempool tx`; the chart stays on the rows | as today | as today |

A tier card whose tier has transactions in the pool but none among the rows shows a dash, not "no tx at this tier". Every mempool figure waits for the mempool feed.

**C. Words for a missing list.** The route did answer, so "node unreachable" and "not answering" are wrong here. Use `no list from any node` where Classic's list head says `polling · 3s`, `No node has given its list of waiting transactions.` in its empty list, and `/api/xmr/mempool has no list from any node — …` in the Network page's notes.

**D. Tests.** One block at the end of `app/verify-memstats.mjs`, just before `await p.close()`, with its own route handler for `/api/xmr/mempool` and its own arithmetic. That spot is the same on `v7`, where the rest of the file differs. No new gate file.

**E. Size ceilings.** `app/verify-bundle.mjs`. Aqua allows one small measured raise per ceiling this change crosses. Raise from your own final build, each to the next multiple of 250 that leaves at least 100 bytes, with the usual measured comment. L2's trial crossed four:

| Ceiling | Now | Trial measured |
|---|---|---|
| `/learn` | 108,500 | 108,605 |
| `/operate/superstress` | 112,000 | 112,057 |
| `lazyJsRaw` | 1,067,250 | 1,067,999 |
| `totalJsRaw` | 1,335,750 | 1,336,692 |

**One layout that works.** L2 built it twice. With every figure mapped in `map.ts`, which loads on all pages, each route grew by about 230 bytes and 12 ceilings were crossed. With the server's answer kept as it came, and read only where it is shown, each route grew by about 110 and four were crossed. Two small helpers in `data/types.ts`, one for the count and one for the weight, served the footer, the rail, Home and Network. Another layout is fine if it meets section 5.

**OUT:** everything under `api/`, the 100-row limit and the rows' order included · the nine older mempool views and their instruments (gone on `v7`; an edit here would conflict with the next sync) · the queue model and the V7 page · `v7`.

**KNOWN LIMITS,** for the pull request:
- The nine older views' own captions still count rows. The shared strip inside them shows the whole pool, so on a busy pool the two differ.
- A tier card's example fee comes from the rows sent.
- "The whole pool" is what the server read. When it could read only a part, `tx_count` counts that part. That is chaos row S-02's subject, not this one's.

**CITES:** R-01, R-03, R-04, R-07, R-08.

**PINS:** every existing assertion in every gate. No fixture sends the new fields, and on L2's trials 19 browser gates passed unedited, those of the mempool, Home, the Network page and the phone among them, with every static gate. If one goes red, the change is wrong, not the gate. Also `CHUNK_COUNT`: the build has 80 chunks, the top of its band, so a new shared module that becomes its own chunk goes red.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one stamp commit (`SITE_PR`, the LOG line, section 7). The first `aqua-gate` run, on the draft before the stamp, may be red. The run on the stamp commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**For this change.**

- No new dependency, colour, type size or panel. Only figures and words change.
- At 320 and 390 px the longer lines may wrap to two. Nothing may be cut or scroll sideways.
- The version label changes with the stamp and can move a route by up to 16 bytes. L2's trial left `/operate/node` 17 bytes and `/future/protocol` 30. If the stamp alone crosses one, raise it by the same rule and say so in DISCLOSED. More than six raised ceilings: STOP and report, because the part that loads on every page has grown too much.
- **Two known reds in CI that are not yours.** (a) A shard that fails at "Install Chromium", before any gate ran. (b) `verify-memdetail` on `main` still waits a fixed 2,600 ms and can read `{}` on a slow runner. For either, re-run that job once, or ask Aqua to. Do not edit the gate here. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

Each of the first five is checked in the new block of `verify-memstats.mjs`, on the rendered page.

- [x] List cut, with `tx_count` 412 and 100 rows: Home, the footer, the rail, the Network tile and panel head, and Classic's strip and list head all read 412. Weight and median equal the gate's own sums over all 412. Fails when: any of them gives 100 as the pool, as on the base commit.
- [x] List cut: the NEXT card and the projected strip read the projected block's count, the strip also says how many wait, and no tier card claims a "next block" figure. Fails when: the NEXT card reads 100 or 412.
- [x] No list from the first answer on: every place in section 2's table shows a dash or section C's words. Fails when: the page prints a 0, "0% of block capacity", "currently clear" or "mempool is empty", as on the base commit.
- [x] A list lost after a good one: the last good list stays, and after two answers without one the panel says stale. Fails when: it still says "polling · 3s", as on the base commit.
- [x] An emptied pool, `ok` with no rows after a list of 40: every count reads 0 and no old row is left. Fails when: the 40 stay, as on the base commit.
- [x] A pool of up to 100 reads as before, and no existing assertion in any gate was edited. Fails when: the diff of a gate file changes or removes a line outside the new block, the ceilings and their comments.
- [x] Each new assertion was seen to fail once on a broken copy, listed in section 7. Fails when: an assertion has no red run.
- [x] Only ceilings that the final build crosses were raised, each once, by section E's rule, with the measured figure in its comment. Fails when: another ceiling moved, or more than six did.
- [x] No path under `api/` differs from the base, and none of the nine older views or their instruments does.
- [x] The section 6 commands exit 0.
- [x] The `verify` skill was run on `/`, `/live/mempool` and `/live/network` with a stubbed pool of 412, at desktop width, 390 px and 320 px, with the steps in section 7. Fails when: a line is cut or the page scrolls sideways.
- [x] Re-judged in a fresh context by `director-quality`, because gate files change. No finding of Medium or higher is left.
- [ ] The draft pull request into `main` is open with Known limits in its text, then the stamp commit is pushed (`SITE_PR` = its number, the LOG line, section 7 filled) and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-feedstatus.mjs
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-memstats.mjs
node verify-memviews.mjs
node verify-memphone.mjs
node verify-failure.mjs
node verify-degraded.mjs
node verify-allreal-dom.mjs
node verify-charts.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE
MODEL: the lead and `director-quality`, each on the model pinned for its seat in CLAUDE.md's lineup. The reviewer's own MODEL line agreed with its pin. No fallback, and no other seat was called.
EFFORT: `director-quality` as pinned in its agent file, no per-call override. The lead ran at the session's own setting; `printenv CLAUDE_EFFORT` prints `xhigh`.
GATE-TALLY: evaluated 13 boxes, 1 open. The open one asks for a green CI on the commit that holds this report, so it cannot be ticked here; the pull request carries the result. No try of 3 was used.
REVIEW: `director-quality` · fresh context yes · 3 rounds, FAIL, FAIL, PASS · Medium 3, all closed · Low 4, of which 2 closed and 2 disclosed (F3, F4) · not reproduced 0. The PASS covers the code and the gates of `b982af1`. After CI's red (DISCLOSED) the reviewer looked again, at the label, the fifth ceiling and the fix: PASS stands, no finding, and no other gate reads the new block's source in a way that could trip.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- round 1 · FAIL · 2 Medium, 2 Low. No wrong figure on any page; both Mediums were in the new gate block.
  - Medium F1 · three places of section 2 had no check: the Network backlog line, the session chart, the projected strip's legend and bars. Reproduced: the base behaviour put back there still gave 58 passed. FIXED with six assertions.
  - Medium F2 · the block waited for the footer and then a fixed 300 ms, while the page body is a separate chunk. Reproduced: 12 red at 4x CPU throttle. FIXED: each tab waits for its own content.
  - Low F3 · Terminal's own line, KNOWN LIMIT. Low F4 · the pill covers one case of four, DECISIONS 1.
- round 2 · FAIL · 1 Medium, 2 Low, all three new and all in the same block. F1 and F2 closed.
  - Medium F5 · on Home and the auction the read "after two misses" came after one. Reproduced: a copy that prints "0 tx" there once the feed is down still gave 64 passed. FIXED: the block lets the further answers in before it reads.
  - Low F6 · the capacity text needs the network feed as well. FIXED: it is awaited.
  - Low F7 · the fee depth's percentages had no check. FIXED.
- round 3 · PASS · nothing new. F5 to F7 closed, on the reviewer's own runs: the whole gate 143 passed, the block at 8x throttle and with a late feed, its second broken copy red in exactly three places, and 99 passed on `v7` with this change applied.
DECISIONS:
1. The Mempool page's own pill read "LIVE · updated 2s ago" beside a column of dashes, because it follows the chain feed. Section 2's table does not name it, section 1 forbids "a live label for a pool nobody read". It now reads "no list from any node" when the chain is live and no node has given a list. It sits in the shared shell, so it also shows on the nine older views, whose files are untouched. The reviewer judged it right under section 1. It still says LIVE in three cases, as on `main`: the mempool route itself fails, a good list was lost, and the seconds before the second miss. Undo: one condition in `MempoolHeartbeat`.
2. The Network page's fee panel reads two feeds, and said "Mempool answered with no fee-paying transactions" when only the fee route had answered. An empty panel now goes by its first feed, the one that holds its content, and a mempool feed without a list reads "has no list from any node", not "not answering". This also covers the page's other panels with two feeds. Undo: one expression in `emptyReason`.
3. The server's answer is kept as it came, only while the list is cut, and read where a figure is shown. The alternative, computing the figures once in the feed, put more code into the part that every page loads.
LEDGER-LINE: none proposed.
INFERRED: 0 corrected.
- "Cut" means that `tx_count` is higher than the number of rows sent. No fixed 100 is written anywhere.
- The first answer without a list says nothing yet: the page shows dashes and "connecting…". The words come with the second, because section 2 counts two misses.
- The oldest age is never below 0, when a node's clock is ahead of the server's.
- With a filter set on a cut list, an empty result says "No listed transactions currently in the X tier", because the tier may well have some.
SCOPE SWEEP: twelve files under `app/src`, `app/verify-memstats.mjs` (one new block), `app/verify-bundle.mjs` (four ceilings) and this file; in the stamp commit `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and a fifth ceiling. No dependency, colour, type size or panel. Nothing listed under OUT was touched, and every PIN holds: 80 chunks.
DISCLOSED:
- CI found one red that the local run had not, and it was this change's. `verify-coldboot-live`, which section 6 does not list, audits which gates open Home, and reads `/` from a `goto`, an array or a `HOME` constant. The new block kept its paths in an object literal, so the audit could not see its visit. Reproduced here with the same line (20 passed, 1 failed), then 22 passed after the paths became pairs in an array. No assertion changed. It cost one more commit after the stamp.
- The stamp alone moved `/live/network` one byte over its ceiling: 116,986 before, 117,001 with the new label, against 117,000. Raised by the same rule. That makes five raised ceilings of the six allowed.
- The pill and the panel text above go beyond section 2's list of places.
- The fee depth's bars are hidden while their figures are unknown. A bar of width 0 would have said "none".
- The browser gates need another Chromium build than this machine has. They ran against the installed one through a launcher outside the repo. No gate or config file was changed for it.
- The block's first run on this change had three reds that were its own reader's fault, not the page's. Corrected before the review.
- The reviewer wrote a patch for round 2's findings. The idea is its own; the lines were written again here and judged as new code in round 3.
- The reviewer's runs overlapped some of the section 6 browser gates, which the handoff wants one after the other. All of those passed.
- The older views' files are untouched, but they draw on the shared figures. On a cut list that changes what they show; see KNOWN LIMITS.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/258, a draft into `main`

KNOWN LIMITS (also in the pull request):
- The nine older views' own captions still count rows. The shared strip inside them shows the whole pool, so on a busy pool the two differ. With no list, those captions still say 0.
- Terminal has no shared strip. Its own line pairs the 100 rows' count with the whole pool's weight.
- A tier card's example fee comes from the rows sent. A tier that waits but is not listed shows a dash.
- "The whole pool" is what the server read. When it could read only a part, the count covers that part (S-02).
- The projected strip's legend counts the whole pool, not the next block, as it did before with the rows.
- The phone table on the mempool views (60 rows) and the fee auction's stage (24 paddles) do not say that they draw from the listed rows. Section 2 names neither.
- Everything was tested on stubbed answers. No live pool above 100 was seen on this branch.

BYTES: the part that loads on every page grew by 257 bytes, 268,448 to 268,705. Gzipped 115 bytes, 90,561 to 90,676.

CEILINGS, each crossed by the final build and raised once, to the next multiple of 250 that leaves at least 100 bytes:

| Ceiling | Old | New | Measured, in bytes |
|---|---|---|---|
| `totalJsRaw` | 1,335,750 | 1,337,250 | 1,336,988 raw |
| `lazyJsRaw` | 1,067,250 | 1,068,500 | 1,068,283 raw |
| `/learn` | 108,500 | 108,750 | 108,611 gzip |
| `/operate/superstress` | 112,000 | 112,250 | 112,062 gzip |
| `/live/network`, by the stamp alone | 117,000 | 117,250 | 117,001 gzip |

With the stamp in place `/learn` measures 108,614 and `/operate/superstress` 112,072. `/operate/node` and `/future/protocol` have 9 bytes left each, so the next stamp may need them.

NEW ASSERTIONS AND THE PROBES THAT FAILED THEM: 63 new, in section 7 of `verify-memstats.mjs`. None is without a red run. The probes: **base**, a build of `753a460`, 52 red · **m1**, a pool of exactly 100 taken for a cut one, and the strip gated on the network feed · **m2**, an answer without a list wipes the rows · **m3**, the pill's and the list's test for "no list" turned round · **R1**, the base behaviour back in the backlog, the session chart and the strip's legend · **R2**, Home and the auction print 0 once the feed is down, and the fee depth's shares come from the rows.
- 7a, 412 waiting and 100 sent (21): Home, the footer on four pages, the rail's two lines on two pages, the Network tile, panel head, fee caption, the auction, the strip's four figures, the list head and button [base] · backlog, session chart [base, R1]
- 7b, 300 fit in the next block (7): NEXT card, projected strip, the four tier cards, a tier not listed [base] · legend, bars [base, R1] · fee depth [base, R2]
- 7c, no tiers from the node (3): weight from `bytes_total`, nobody left waiting, dashes for the tiers [base]
- 7d, exactly 100 (7): list head, button, strip, NEXT card, projected strip, tier cards, fee caption [m1]
- 7e, a list of 40 that is lost (4): the pill says LIVE before [m3] · head and state before [m1] · head and state after [base, m1, m2] · the 40 stay [m2]
- 7f, emptied (7): tile, panel and auction, footer and rail, strip, NEXT card, projected strip, tier cards, list [base]
- 7g, no list from the first answer on (14): after the first answer nothing says empty [base] · the same after two, tile, panel and auction [base, R2] · backlog, legend [base, R1] · strip [m1, m3] · footer and rail, NEXT card, projected strip, tier cards, head and state, pill, both list texts, the Network notes [base]

CHANGED ASSERTIONS: none. The diff of `verify-memstats.mjs` removes no line; that of `verify-bundle.mjs` changes the five ceilings only.

THE `verify` SKILL'S STEPS, run on 22 Dec on the built site, with stubbed answers:
- `/`, `/live/mempool`, `/live/network` · 412 with 100 sent, and no list · 1440, 768, 390 and 320 px · typed URL. The figures as in section 2, no sideways scroll, no new line cut, no console message. A few older texts run past their box on Classic and on the Network page at 320, in the same number as on `main`.
- `/live/mempool` at 390 in indigo and phosphor: the same, readable.
- `/` with a clean profile: the boot console reads "Mempool 412 tx · 777.4 KB". Enter, then the nav link to Mempool: 412.
- Broken once: the mempool route answers 502 after a good list. The list says "stale · last good" and keeps "showing 14 of 100 listed · 412". When the route is back without a list it stays stale; with 12 waiting it reads "showing 12 of 12".
- Reduced motion with no list: the table says that no node has given its list.
- With the stamp in place, the three routes again at 1440, 390 and 320: the label reads `v6 · #258`, the footer 412, no sideways scroll, no console message.
- UNVERIFIED: live node data and the branch preview, which this session did not open · motion, because none changed.

SECTION 6: every command exits 0. `verify:static` and `verify:bundle` (31 passed) were run again with the stamp in place, as were the typecheck, the build and `verify-feedstatus`. The browser gates ran before the stamp: `verify-memstats` 143 passed after its last edit, the other six on the same source.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · to -26 (#256)

- **VERIFY: MATCHES section 7.** Merged as `753a460`; production reads `v6 · #256`. All 12 recorder runs L2 read after the merge logged `fees=2`, and none logged `body-too-large`. Block 3,833,146, which the old build was stuck on, has its fee row. A pool list over 2 MB has not been seen live yet.
- **ANSWERS.**
  1. *DECISIONS 3, a list over 8 MB:* (a), leave it. L2 reproduced the loss you described. Aqua left it out of the chaos rows as well.
  2. *Seen on the way, both points:* this handoff.
  3. *The two older limits, a partial pool stored as full and the block part that records only the newest three:* chaos rows S-02 and S-03, released by Aqua. They come after this handoff.
- **RULES THAT CHANGED.**
  1. `status: done` closes a handoff. `archived` stays `false`, and nobody has to flip it.
  2. Section 7 no longer asks for the last `gate:` line.
  3. The EFFORT line includes `printenv CLAUDE_EFFORT`.
- **FOLDS.** None.
- **NEXT** on `main`: the chaos handoff with S-02 and S-03, then a stack patch, then tip verification.
