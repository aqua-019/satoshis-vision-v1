---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261223-39
branch: claude/modest-fermi-k5wplc
base: v7
status: done
archived: false
mode: normal
outcome: "The V7 branch has the API that is live: miners' payouts and every transaction's weight, first-seen times that outlast a page, and one form for every address."
written_by: cowork
owner: claude-code
---

# HANDOFF — bring `main` into `v7` a third time, and nothing else

Base: `origin/v7` at `c6560e8` (`c6560e855643c44520a8a0409e874264dfaa020e`, the #269 merge). What comes in: the commit `6e8f364` (`6e8f364add99b8c38feb8ca0e148e19e3af63def`, the #268 merge on `main`). `git fetch origin`; if `origin/v7` is anything else, STOP and report. `origin/main` may be further by then. Merge the commit named here, not the branch.

The pull request goes into `v7`, never `main`.

**For Aqua, at merge time:** a merge commit, never a squash. After a squash, the next sync and the V7 release would bring all of this again.

## 1 · GOAL

- `v7` has the work of #267 and #268: a 404 only on a node's word, `coinbase_outputs`, `/api/xmr/block/<ref>/weights`, `first` in the pool record, one form for every address, and answers that are given again.
- The payouts cell of #269 shows its bubbles and their sum without a line of its own changing. Until now it says `the amounts are not known here`.
- Everything V7 already has stays exactly as it is.

This comes before MM-5b, which draws from the weights and the first-seen times.

## 2 · CONTEXT

Measured by L2 on 23 Dec. L2 built the merged tree on copies and ran the gates on it.

- **The merge base is `9fbf5aa`,** the commit that the second sync (-35) brought in.
- **29 files come in, without a conflict.** `main` alone changed 27 of them. Two changed on both sides and merge by themselves:
  - `.github/workflows/ci.yml`: `v7` keeps its own steps, and two arrive, `Gate: block weights` and `Gate: API addresses and held answers`.
  - `app/src/data/siteVersion.ts`: only `SITE_PR` moves, from 264 to 268.
- **No page code comes in,** and no gate, ceiling or limit needs a change. So this handoff has no edit of its own but this file.
- **The new address rule refuses V7 nothing.** `verify-addresses` finds 49 addresses in the merged `app/src`, and all are answered. L2 also opened 18 pages of the merged build at 1,440 and 390 px with the live API behind them: 394 reads, none refused, none failed, no page error, and 47 payouts of one block drawn with their sum.
- **The 27 files:**

```
api/_held.js
api/_query.js
api/_record-core.js
api/_tests/verify-addresses.mjs
api/_tests/verify-codebase.mjs
api/_tests/verify-cors.mjs
api/_tests/verify-feeds.mjs
api/_tests/verify-markets.mjs
api/_tests/verify-poolclaims.mjs
api/_tests/verify-queue.mjs
api/_tests/verify-record.mjs
api/_tests/verify-releases-pipe.mjs
api/_tests/verify-tx-parse.mjs
api/_tests/verify-weights.mjs
api/_tests/verify-x.mjs
api/_weights.js
api/coingecko.js
api/cron/record.js
api/feeds.js
api/markets.js
api/nodes.js
api/releases.js
api/status.js
api/xmr.js
handoffs/HANDOFF-XMRIRISH-20261223-34.md
handoffs/HANDOFF-XMRIRISH-20261223-38.md
handoffs/LOG.md
```

- **Gates on the merged tree, in L2's copy, all green:** the typecheck, all 18 API gates (`verify-addresses` 52, `verify-weights` 65, `verify-record` 164), `verify:static`, `verify:bundle` (41), `verify-mm-model` (476), and in the browser `verify-mm` 197, `verify-mm-cells` 105, `verify-mm-insp` 153 and `verify-memstats` 121.

## 3 · SCOPE

**IN**
1. Put the session's assigned branch at `origin/v7`. Merge the named commit first, before any other work: `git merge --no-ff 6e8f364add99b8c38feb8ca0e148e19e3af63def`. The merge commit holds nothing but the merge.
2. A second commit with this file as `handoffs/HANDOFF-XMRIRISH-20261223-39.md`, and no other change.
3. Check the result as section 5 says.

**OUT:** every other edit. No page code, no API code, no gate, no ceiling · the notes of -37 (L2 has them, section 8) · `CLAUDE.md` and `.claude/` · `docs/v7-mockups/`.

**CITES:** R-01, R-03, R-04, R-07.

**PINS:** every gate and every ceiling, unedited: `verify-mm` (197 checks), `verify-mm-list` (157), `verify-mm-insp` (153), `verify-mm-cells` (105), `verify-mm-model` (476).

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.

**For this change.**

- This is a small one. One writing worker is enough, no design work, no planted faults, no new checks.
- Any conflict means that something moved: abort the merge and return `QUESTION:` with the file names. The same if a gate is red on the merged tree.
- `api/cron/record.js` runs on production only, so nothing is recorded twice.
- CI has Chromium 148. If a browser gate is green here and red there, run it in 148 before you look for a reason in the code.
- A shard that fails at "Install Chromium", before any gate ran, is not yours. Re-run it once, or ask Aqua to. A second red is a real one.

## 5 · DONE-CRITERIA

- [x] The branch's first new commit is one merge commit with the parents `c6560e8` and `6e8f364`. Fails when: the merge was squashed or rebased, or the parent is a later commit of `main`.
- [x] Between `c6560e8` and the merge commit exactly 29 paths differ: the 27 above and the two of section 2. Fails when: one is missing, or any other path is listed.
- [x] The 27 files equal `main`'s copy at `6e8f364`, byte for byte. Fails when: a diff of those paths against `6e8f364` prints a line.
- [x] In the merge commit `ci.yml` differs from `v7`'s copy only in the two new steps, and `siteVersion.ts` only in the number 268. Fails when: either side's change is gone.
- [x] After the merge commit only this file changes. Fails when: any other path is in a later commit.
- [x] The section 6 commands exit 0.
- [x] The `verify` skill was run on a local build of `/live/mempool`, `/live/mempool?mm=1` and `/live/network`, with the steps in section 7. With a made-up coinbase that has `coinbase_outputs`, the payouts cell draws them and names their sum. Fails when: a page does not draw, or throws an uncaught error.
- [x] Re-judged in a fresh context by `director-quality`, who compares the merge commit with its two parents and does not review the merged code again. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:`, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-mm-model.mjs
for g in ../api/_tests/verify-*.mjs; do node "$g" || exit 1; done
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-mm.mjs
node verify-mm-cells.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE. Boxes 1 to 9 are closed with evidence. Box 10 waits for CI on the commit that holds this report.
MODEL: the lead on the session's configured model, and `director-quality` on the model pinned for its seat. The reviewer's own MODEL line agreed with its pin. No fallback, no other seat.
EFFORT: `director-quality` xhigh, as pinned in its agent file, no per-call override. `printenv CLAUDE_EFFORT` printed `max` for the lead.
GATE-TALLY: `stop-gate.sh --ci` against `origin/v7`: evaluated 10 boxes, 0 open, 1 left for the PR step, 2 handoffs left out (judged on a base branch), `check.sh` passed. The one left is box 10: it asks for a green CI on this very commit, so it cannot be ticked here, and the pull request carries the result. No try of 3 was used.
REVIEW: `director-quality` · fresh context yes · 1 round · verdict PASS · High 0, Medium 0, Low 1 · not reproduced 0. The Low finding is the first point under SEEN ON THE WAY. The lead reproduced it on the page; it is not fixed, because section 3 keeps page code out. The review compared the merge commit with its parents and their base over all 610 paths, put the merged API behind the built pages (173 reads, all 200), and ran four gates that section 6 does not name (`verify-tiers`, `verify-cls`, `verify-orb` and `verify-nodes-dom`). It did not review the merged code again.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1 · 1 Low · no fix made · ended.
DECISIONS: none made, none open.
LOG-LINE:
- XMRIRISH-20261223-39 · done · v7 — `main` at 6e8f364 brought into v7 by one merge commit (ae1ee95, parents c6560e8 and 6e8f364, no conflict): a 404 only on a node's word, `coinbase_outputs`, the weights of a block and `first` in the pool record (#267), one form for every address and held answers (#268); 29 paths, 27 of them main's copies byte for byte; ci.yml gains the steps for block weights and for addresses and held answers, SITE_PR moves 264 -> 268; nothing else edited; the payouts cell of #269 draws its bubbles and names their sum without a line of its own changing; director-quality found the merge faithful and left nothing of Medium or higher; typecheck, build, verify:static, verify:bundle 41/41, verify-mm-model 476, all 18 api/_tests, verify-mm 197 and verify-mm-cells 105 green · PR #270
LEDGER-LINE: none proposed
INFERRED: 0 of 2 corrected.
- The payouts cell and `find` were driven twice, with the API code that `v7` had and with the merged one, so that the failing side is on file. Section 5 asks for the merged side only.
- The branch preview was read route by route, as in -35. This handoff does not ask for it.
SCOPE SWEEP: the 29 merged paths and this file. No dependency added, no limit or check changed, nothing under OUT touched.
DISCLOSED:
- The assigned branch stood at `6e8f364` when the session began. It held no commit of its own and was not on the remote, so it was put at `origin/v7` before the merge.
- The clone was shallow. Its history was fetched in full, because the merge base was not in it.
- One read of an old pull request through `gh api` was refused by the deny rules, because its filter named a field with the word "merge" in it. The field was not needed, and the read was made without it.
- The nodes, the store and the recorder's clock behind the local pages were made up, in a scratch folder. The API code and the recorder were the real ones.
- Two of the lead's own page steps failed at first and were corrected: one looked for the wrong link in the menu, one wanted a third pending transaction just after a block had emptied the pool. No page was at fault.
- One check inside `verify-nodes` was skipped by the gate itself, because it needs monero.fail, which this container cannot reach.
- The preview was read through the Vercel connector, which makes a temporary share link that expires within 23 hours. Nothing was changed there.
- The first `aqua-gate` run, on `400ed0d`, is red as section 4 expects: nine boxes were still open in that commit, and nothing else failed.
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/270, a draft into `v7`

THE MERGE COMMIT: `ae1ee9556b752e513df79857877877cfc5d35d4a`
- parents `c6560e855643c44520a8a0409e874264dfaa020e` and `6e8f364add99b8c38feb8ca0e148e19e3af63def`, in that order. `origin/v7` and `origin/main` were at exactly these two when the branch was pushed.
- No conflict. `git merge-tree` writes the same tree without a working copy, `283c96e0427ab33d1149e900720cdc84945d941f`. Git joined two files itself, `ci.yml` and `siteVersion.ts`.
- 29 paths against `c6560e8`. The 27 listed paths against `6e8f364`: 0 lines, and the same modes. The same command against `c6560e8`, as a control: 5,356 lines.
- `ci.yml` against `v7`'s copy: 15 lines added, none removed. They are the two steps. `siteVersion.ts`: `SITE_PR` 264 -> 268.
- What `v7` had changed since the last sync has the same patch id before and after the merge.

SECTION 6, at `400ed0d`: `typecheck` 0 · `build` 0, 27 routes · `verify:static` 0 · `verify:bundle` 0, 41 passed · `verify-mm-model` 0, 476 passed · the 18 API gates 0 each · `verify-mm` 0, 197 passed · `verify-mm-cells` 0, 105 passed.
- `lazyJsRaw` 823,806 of 824,250 bytes, `totalJsRaw` 1,091,401 of 1,092,750.

THE `verify` SKILL'S STEPS, on a local build.
- The probe itself: an error thrown in a timer, a rejection, a console error and a 404, all planted, were all caught.
- `/live/mempool`, `/live/mempool?mm=1` and `/live/network` by typed URL · 390, 768 and 1440 in `classic`, 1440 in `indigo` and `phosphor` · all fifteen draw and name the newest block, without sideways scroll, failed read, uncaught error, console message or request to another host.
- The payouts cell, on a block whose coinbase pays 35 · with the API code `v7` had: "35 payouts in 3,835,002", no bubble, "the amounts are not known here", "— XMR in all" · merged, at 1440, at 390, and at 1440 in `phosphor` with reduced motion: 35 bubbles, "0.6703 XMR in all", the biggest 0.06125 XMR, all equal to sums made from the made-up coinbase. The keys and the mouse read single payouts. One read of the block and one of its coinbase.
- `find` with an unknown id while no node answers · with the API code `v7` had: "no transaction or block with this id at the node" · merged: "the read failed, so this says nothing about whether it exists. try again in 15 s". With the nodes there, both say the first sentence, and that is right.
- Arrival from `/learn` through the palette and the menu · 1440 · the mempool page and Network draw.
- Broken once: nodes and store down and the window shrunk from 1440 to 390 while loading · all three draw, with dashes, no made-up zero and no uncaught error.
- The API · 200: `tip`, a block, its `weights`, the queue, and `poolrecord&res=1m`, which now has `first` (`v7` had none) · 400: `/api/xmr/Tip`, `src=MRL`, a height with a leading zero, an unknown parameter · an unknown id: 404 with nodes, 503 without.
- The branch preview of `400ed0d`, live nodes: `/api/xmr/tip` 200, 3,834,635 · block 3,834,631 200, and its coinbase has 42 `coinbase_outputs`, which add up to the block's reward to the last digit, 0.61753846 XMR. V7's own parser takes all 42; without the field it takes none · that block's `weights` 200, 98 rows, and with the coinbase's 1,730 they add up to the block's own weight, 235,590 · the queue 200, `pool_list: ok`, 35 of 35, `tip_height` 3,834,635 · `blockattr` 200, live, 240 blocks · an unknown id 404 · `/api/xmr/Tip`, `src=MRL` and `/api/xmr/block/03834631` 400 each.
- Shots were taken in a scratch folder and are not committed. Looked at: the payouts cell before and after at 1440 and after at 390, the three pages at 1440 in `classic`, and the V7 page at 390 and with everything down.
- UNVERIFIED: the three pages in a browser with live data, because the preview was read route by route · `first` in the pool record on the preview; it was read locally only · the upstream-down case on the preview, which needs the nodes themselves down · the other browser gates, among them `verify-mm-list` and `verify-mm-insp`, and anything in Chromium 148, all left to CI · motion, which nobody looked at · browsers other than Chromium.

SEEN ON THE WAY, not changed:
- Low, from the review, for MM-5b: `app/src/moneromempool/InspTx.tsx:225`. For a miner's own transaction the inspector says "public in a miner's own transaction, but not read here", while the payouts cell on the same page now draws those amounts. To see it, open a coinbase with several outputs through `find`. `verify-mm-insp.mjs:941` pins the text, so it changes with it. Answer 9 in section 8 is close to it, but does not name this text.
- `verify-tiers` reads the text of `api/xmr.js`, and neither section 6 nor `verify:static` runs it. It passes here, and CI runs it as a step of its own. A later sync that brings `api/` changes could name it.
- A comment in `api/_tests/verify-addresses.mjs:560` says that the pages of v7 "are not on this branch". On `v7` they are. The check itself is right.
- `app/scripts/verify-all.mjs` names seven of the API gates, and neither of the two new ones. `main`'s copy is the same.
- 444 bytes are left under `lazyJsRaw`, as before.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · to -37 (#269)

- **VERIFY.** #269 is merged into `v7` as `c6560e8`, a merge commit, and MATCHES its section 7. L2 compared the figures of its cells with its own sums on live data, ran `verify-mm-cells` on the last push in Chromium 148 and 158, 105 of 105 each, and opened the preview at 1,760, 1,440 and 390 px. #267 and #268 are merged into `main` and live.
- **The cost L2 owed.** At 1,000 px with the CPU slowed six times, holding the page takes 0.4 ms for each change of height, 1.4 ms at most. In 45 s of live data it was not needed once. It stays as it is.
- **ANSWERS to its notes.** 1, the strata's reads: 60 s at the edge for the pool record, in the next `main` handoff, before MM-6 links the page. 3, the tracked transaction in the strata: in MM-5b. 5, the three new things: in MM-5b. 7, the floor of `verify-shards`: with the V7 release. 8, a lighter colour for `fast`: Aqua decides it from a picture first. 9, payouts from the coinbase itself: in MM-5b. 10, the wider way to hold the page: in the MM-6 brief.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-5b, the transaction visuals in the inspector.
