---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261227-85
branch: claude/practical-babbage-aimtoj
base: main
status: done
archived: false
mode: normal
outcome: "xmr.irish is V7."
written_by: cowork
owner: claude-code
---

# HANDOFF — V7 goes live: `v7` into `main`

Base: `git fetch origin`. `origin/v7` has to have `handoffs/HANDOFF-XMRIRISH-20261227-84.md` with `status: done`. If not, STOP and tell Aqua. Put the session's assigned branch on the head of `origin/v7`, then merge `origin/main` into it with a merge commit. After that, and before anything else, write this file to `handoffs/HANDOFF-XMRIRISH-20261227-85.md`. The pull request goes into `main`.

Nobody else works on `v7` or `main` now.

**For Aqua, at merge time:** this merge puts V7 on xmr.irish. Wait for L2's go, then a merge commit, never a squash.

## 1 · GOAL

- **V7 takes the place of the old site,** with every repair that `main` got in the meantime.
- **The label counts releases from here on:** `v7 · r1`.
- **Nothing else changes.** What a reader sees was approved and tested on `v7`.

## 2 · CONTEXT

L2 went through this whole release once, on `v7` as it stood on 27 Dec 2026. What follows is what worked, and what stood in the way.

- **The merge.** `main` has one change that `v7` lacks, #304: ten files, seven of them under `api/`, and no conflict.
- **`aqua-gate` is required on `main`,** though not on `v7`. On the way into `main` it reads every handoff that `main` does not have, more than forty. Eleven boxes of two old ones were never ticked, so it would stay red: one in -15, ten in -19. All eleven were done, and their own reports show it.
- **The numbers on `/about/site`** are judged only on the way into `main`. The file says 27 pages and 650 requests. CI counts 28 and 939, in the log of shard 4 of #312: `code 432, live 225, letters 199, pages 28, pictures 55`.
- **The built-in facts stay those of 25 Dec.** A newer copy turns 29 lines of `verify-future` red, because that gate has the day in it, and goes over two limits of size. The live site reads the newest facts from its own server anyway. So this waits for 7.1.

## 3 · SCOPE

**IN**, a commit for each letter:

**A. The label,** in `app/src/data/siteVersion.ts`.

- `SITE_ERA` is `"v7"` and `SITE_REL` is `1`. `SITE_PR` goes, with its comment.
- In the comment at the top, the two sections `ZERO STATE ON v7 …` and `WHY LINES 95–100 STAY UNTOUCHED …` give way to this one:

```
 * ── HOW A RELEASE MOVES IT ──────────────────────────────────────────────
 * A pull request into `main` that changes the site adds one to `SITE_REL`
 * and writes its line in `handoffs/LOG.md` with the same number, both in
 * one commit. Nothing is read from GitHub and nothing is predicted. A pull
 * request into a release branch writes no line and leaves the number alone:
 * its `LOG-LINE:` is folded into the log by the release.
```

- The comment of `SITE_ERA` ends with `V7 took the place of the v6 site with r1.`, and that of `SITE_REL` says: the last release line of `handoffs/LOG.md` carries the same number.

**B. The log.** `handoffs/LOG.md` gets the lines of all work on `v7`, in the order of their numbers. Run this from the root of the repo with `node <file> >> handoffs/LOG.md`, and do not commit it. It gives 42 lines, and names -83 and -84, which have none:

```js
import { readFileSync, readdirSync } from "node:fs";
const log = readFileSync("handoffs/LOG.md", "utf8");
for (const f of readdirSync("handoffs").sort()) {
  const id = f.match(/^HANDOFF-(XMRIRISH-(\d{8})-\d+)\.md$/);
  if (!id || id[2] < "20261215" || log.includes(`- ${id[1]} · `)) continue;
  const m = readFileSync(`handoffs/${f}`, "utf8").match(/^LOG-LINE:[ \t]*(?:\r?\n)?[ \t]*(.*)$/m);
  const line = (m?.[1] ?? "").trim().replace(/^`(.*)`$/, "$1").replace(/^- /, "");
  if (line.startsWith(`${id[1]} · `)) console.log(`- ${line}`);
  else console.error(`no line: ${id[1]}`);
}
```

Then these three by hand. The last one stays the last line of the file:

```
- XMRIRISH-20261227-83 · done · v7 — #311 the last seven come together: the navigation, the boot and Home, and every page and simulator of V7 stand in one branch, each with its checks.
- XMRIRISH-20261227-84 · done · v7 — #312 the river on Home with Jamtis beside FCMP++, the header says when numbers are late, and the old bar is gone. Clause 7 of the terms names section 11, and an unknown chapter answers 404.
- XMRIRISH-20261227-85 · done · r1 — V7 goes live: every page and 21 simulators drawn anew, one navigation, the mempool explorer, the Tree, and an Updates page whose facts are checked once a day. The label counts releases from here on, and no number of a pull request is predicted any more.
```

**C. The day of the terms.** `DAY` in `app/src/v7/terms/page.tsx` is the day of this session in New York, written like `28 December 2026`. `app/verify-terms.mjs` has the same day in its own `DAY` and follows. Clause 7 has a new number in it since -84, and clause 13 says that the day changes with the terms.

**D. The numbers on `/about/site`.** `app/src/v7/mission/requests.json` gets what CI counted on the last commit of #312, since CI judges it. Do not count here: a browser of another build asks for the small icon in another way.

```json
{
  "day": "2026-12-27",
  "pages": 28,
  "elsewhere": 0,
  "kinds": {
    "code": 432,
    "live": 225,
    "letters": 199,
    "pages": 28,
    "pictures": 55
  }
}
```

**E. The eleven boxes.** Tick them, change no word of them, and put behind each where its evidence stands:

- -15, the box about `ci.yml` and the run of CI: `(section 7: run 49624224653 of #241, and every pull request into v7 since)`.
- -19, all ten: `(section 7; merged as #247, a91ab1e)`.

**YOURS:** `app/src/data/siteVersion.ts` · `app/src/v7/terms/page.tsx` · `app/verify-terms.mjs`, its `DAY` only · `app/src/v7/mission/requests.json` · `handoffs/LOG.md` · the handoffs -15 and -19, section 5 only · this file · what the merge of `main` brings.

**OUT:** everything else. No page, no style, no other gate and no limit changes. If a gate asks for a change outside of this list, STOP and return `QUESTION:` with its line.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request. In the text of the pull request every word with an at-sign stands in backticks.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**The week's usage is nearly used up. So work with little of it.**

- No Ultracode, no workflow, no subagents and no review: this handoff changes no code that a reader meets, and L2 tests the whole before Aqua merges.
- Do not explore. The files are named above.
- **CI is the test machine.** Here you run the typecheck, the build, the static gates and the size check, once, after E.
- While CI runs, wait for its event. No polling and no check-ins.
- One green run is enough. Three lines are red now and then without a cause in the code, and L2 knows them: `verify-mm-insp`, that a copy moves none of the three buttons · `verify-nav`, that the open page is in view in the row · `verify-vitals`, Home's blocking time. If nothing but these is red, the run counts as green. `NOTES:` name them, and nobody looks for the cause here.
- Anything else that is red: read it, and STOP with `QUESTION:` if it is not plain.
- The box about CI is ticked after that run, with one commit that changes only this file.
- Section 7 fits on half a screen.

**The pull request.** Its title and text are read by visitors, in the release notes on `/about/sources`. Title: `r1 · V7, xmr.irish built anew`. The text begins with this, and what the gate needs comes after it:

```
Every page of xmr.irish is new. Its pictures move, its numbers are real ones, and where something is worked out it says MODEL.

- Live: a mempool explorer that shows the next blocks and what the chain says of a payment, a day of the network round one dial, and the price from five distances.
- Learn: Monero in nine chapters.
- Explore: its history as a river with 51 stops, the journey, the quotes, and 21 simulators.
- Updates: FCMP++, Jamtis, Seraphis, Carrot and Cuprate from their own sources, checked once a day, and twelve years of Monero's code as a growing tree.
- Take part: every command for a node and for mining, ready to copy.

As before, everything comes from xmr.irish itself: no trackers, and no request to anybody else.
```

## 5 · DONE-CRITERIA

- [x] The branch holds `origin/v7` and `origin/main`: `git merge-base --is-ancestor` says yes to both. (yes to both, `d3fc7c7` and `df1c857`)
- [x] `git diff --name-only origin/v7...HEAD` names nothing outside YOURS. (16 files, all in YOURS or brought by the merge of `main`)
- [x] The foot of the built site says `v7 · r1`, and no file under `app/src` or `app/scripts` has `SITE_PR` in its code. (all 28 built pages; `SITE_PR` stands in two comments only)
- [x] `handoffs/LOG.md` has one line more for each handoff of `v7`, 45 in all. Its last line is that of this handoff, and the only one with a release number. (45 added, 0 taken away; one line with `r1`, the last)
- [x] The terms carry the day of this session, twice. (27 December 2026, in the built page)
- [x] `/about/site` says 28 pages and 939 requests, and shard 4 is green on the way into `main`. (counted 939 on 28 pages, 10 of 10 gates, on `1cd2888`)
- [x] No box of -15 and -19 is without a tick, but the one about opening the pull request. No word of a criterion changed. (only -19's box about the pull request is open)
- [x] The typecheck, the build, the static gates and `verify:bundle` are green, with no limit raised. (section 7, GATE-TALLY)
- [x] CI has run on the branch, and every shard is green but for the three lines that section 4 names. Section 7 is filled, with `NOTES:`, and `status:` is `done`, so that `aqua-gate` is green on the last commit. (run 52182438093 on `1cd2888`, green by L2's ruling, DECISIONS)
- [x] The pull request into `main` is open as a draft, with the title and the text above. (#313)

## 6 · VERIFY COMMANDS

Run from `app/`, once, after E:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
```

## 7 · REPORT

STATUS: done. Parts A to E, a commit for each. The run on `1cd2888` counts as green by L2's ruling (DECISIONS).
MODEL: the lead alone, on the session's configured model. No other seat, no workflow.
EFFORT: `printenv CLAUDE_EFFORT` printed `xhigh`.
GATE-TALLY: once, after E, on `1cd2888`: typecheck 0 · build 0 · `verify:static` 0, with `verify-releases` in its armed state · `verify:bundle` 224 passed, 0 failed, no limit raised.
REVIEW: none, by section 4
SCENARIO-STATUS: none, normal mode
LOOP LOG: CI on `1cd2888`, run 52182438093: 12 of 15 shards green. Red: 2, with a line that section 4 names, 1 and 15, with lines that it did not (NOTES 3 to 5). Not run again.
DECISIONS: L2, 27 Dec 2026, for the run on `1cd2888`: it counts as green and is not run again. The lines of NOTES 4 and 5 belong to the known ones: a slow runner, both green on #312 with the same code and in every run at L2.
LEDGER-LINE: none.
INFERRED: the day of this session is 27 December 2026 (17:34 in New York when it began). "All ten" of -19 are the ten above its box about the pull request.
SCOPE SWEEP: nothing outside YOURS. No page, style, gate or limit changed but the four values that part A, C and D name.
DISCLOSED: The first command that opened the pull request was denied by the rule `gh api *merge*`: it asked for the field `mergeable_state` in the answer. The same draft was opened without that field. The script of part B named -85 too, because this file was there already; its line came by hand, as planned.
PR: #313 into `main`, opened as a draft. Aqua marked it ready for review on 27 Dec 2026, while CI ran.
LOG-LINE: see part B
NOTES:
1. `app/verify-terms.mjs`, the comment above `DAY`: it says that clause 7 was put right after that day. With the new day this is no longer so. Only `DAY` was in YOURS, so the comment stays, for -81.
2. The old `app/src/pages/TermsPage.tsx` still says 25 December 2026. `/about/terms` shows the new page. By -84's note 6 an address in capitals still shows an old page in the browser, so `/ABOUT/TERMS` should show the old day; not tried. Goes with -69.
3. Red and known, shard 2: `verify-mm-insp`, a copy moves none of the three buttons. They moved by 2 px.
4. Red and known by L2's ruling, shard 1: `verify-palette` §3, "mine". The map took longer to close than the 3 s that the gate waits. The address and the focus were right.
5. Red and known by L2's ruling, shard 15: `verify-p-journey` at 390 px. One press of an arrow key was read twice, so every stone after it is off by one, and the five red lines are that one.

Merged: `d3fc7c7` (`v7`) and `df1c857` (`main`), as `2f5b57b`. For L2 to test: `1cd2888`; the commit after it changes only this file.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 27 Dec 2026 · to -84

- **NEXT,** after this one: 7.1, from the first days of January. Phones come first, then the built-in facts with a gate that has no day in it, one file for each of the 26 addresses with `?p=` (built, it waits on `claude/v7-part-e`), links in the facts by the stricter rules, one source for the newest version, words that the search does not know, the old code (-69) and the loose ends (-81).
