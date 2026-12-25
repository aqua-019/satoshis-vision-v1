---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-44
branch: claude/dreamy-goodall-ei7qw5
base: v7
status: done
archived: false
mode: normal
outcome: "The new mempool page is the site's mempool page: it stands at its address without a key, its own static HTML is there before any script, and Classic, the old transaction page and their tests are gone."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-6b · the swap: the new mempool page takes the address

Base: `origin/v7` at `bb1896f` (`bb1896fd5462cdf77745bef90c7025f6133d8cfc`, the #274 merge). `git fetch origin`; if it is anything else, STOP and tell Aqua. Nothing comes in from `main`. Put the session's assigned branch on `origin/v7`. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, until V7 is released.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- `/live/mempool`, `?block=`, `?tx=`, `/live/mempool/tx/<id>` and every old `?v=` link open the new page.
- The page is there as static HTML, in its own style, and the browser takes that over without throwing it away.
- It does not jump while its figures come.
- Classic, the old transaction page and what only they need are deleted. What their tests check of other pages is kept.

## 2 · CONTEXT

Decided by Aqua on 24 Dec: Classic and the old transaction page go at the swap. An opened block stands in the address, an opened transaction never does, and a transaction is linked with `copy link` only. The bottom bar drops on this page what the page's own strip shows. A phone layout stays with 7.1. The page is called `Mempool` in the menu, and its heading is `MoneroMempool`.

**L2 did the swap on a copy of the base.** What it met:

- **Making it static fails** with `still suspended after render passes`, for a few places that ask for a browser while they render: `namedIn(window.location)` and `matchMedia` in `Inspector.tsx`, `window.location.origin` in `Repro` in `Sheet.tsx`, and in `Weather.tsx` a `useSyncExternalStore` without a server's snapshot. With these four changed the page came out as 26 KB, with an em-dash for every live figure and no made-up one.
- **Its style is missing at the first paint.** The page's stylesheet comes with its script, so the static HTML stood bare for a moment, with the strip 659 px high and not 78. A link to it in the head of that one file ended that.
- **React threw the static HTML away** (errors 425 and 422) because of one text: the `curl` line, which has the site's own origin in it. With `https://xmr.irish` there until the page is taken over, there was no such error at 390, 768, 1,440 and 1,760 px.
- **It jumps while it loads,** with real answers, by the layout-shift score:

| Width | Score | What moves |
|---|---|---|
| 390 | 0.014 | the row under the strip |
| 768 | 0.055 | the strip, then the forecast's cell |
| 1,440 | 0.285 | the strip grows from 78 to 94 px when a second line comes; then the chain's cell from 671 to 697 |
| 1,760 | 0.074 | the lane, and the inspector's own column |

- **`verify-cls` does not see that.** Its made-up feed has no figures for this page, so it reads 0.0001, under its 0.005.
- **It is heavier.** The first load is 173 KB of script gzipped (90,527 for the site and 82,841 for the page), where Classic had 101 KB. On the slow phone of `verify-vitals` the largest paint was still at 2.5 s, of 4.35 s.
- **A transaction link shows Home first,** on the live site too: `vercel.json` hands `/live/mempool/tx/:txid` to `/index.html`, and that is Home's static page.
- **`classic` is also the name of the site's default theme** (`data-theme="classic"`, `VisualContext.tsx`, `styles-theme.css`, `index.html`). That stays.
- **What goes and what asks for it** is listed in NOTES 1 and 2 of -43. About 3,360 lines of source and 4,900 of tests.

Red on L2's copy, of the gates it ran: `verify-bundle` (Classic's chunk, and the route's file), `verify-hydrate` (the route's chunk), `verify-shell` (the rail), `verify-nav` (Classic's pan box). Green: `verify:static`, `verify-cls`, `verify-vitals`. The other browser gates were not run on it.

## 3 · SCOPE

**IN**

**A. The address.**

1. Both paths render the new page, by any query. `isV7` asks for no key any more, or goes. `mm=1` and `v` are keys that the page does not know, and stay as they are.
2. The route table says that the page has no rail and is fluid. No other file has a rule of its own for that.
3. The page's script is preloaded and tried again as every route's is. But no path with an id in it is ever written into a store.
4. A transaction link shows the mempool page's own static HTML first, on Vercel and in `serve-dist`.

**B. The static page.**

1. It is the page's own, with its heading, its cells and its words, an em-dash for each live figure, and nothing that depends on the day it was built.
2. It has its style at the first paint, in that file only. No other page fetches this stylesheet.
3. The browser takes it over with no recoverable error, on any host.
4. A width that shows the inspector's own column gets it without a jump.

**C. No jump.** What an answer brings has its room before: the strip's second line, the forecast's and the lane's lines, the rows of the chain. That is so at 390, 768, 1,440, 1,600 and 1,760 px. The strip and the cells may be that much higher from the start. `verify-cls` gets answers with the form of the real ones for this page, and these widths.

**D. What goes.**

1. Classic, the old transaction page, and each file, style rule, constant and prop that only they need. A rule goes only when no element of another page or of the new one has its class.
2. The ten gates of NOTES 2 whose subject is Classic. First, every check in them that is about something else moves to a gate that stays, with its text: `verify-memstats` also opens Home, `/live/network` and `/learn/sim`. In section 7 a list says of each gate how many checks went, how many moved and where to.
3. The gates that name Classic beside other things lose or change only those lines.
4. Comments that say `Classic is the default view`, or explain a rule by it, are corrected where the line stays.

**E. The site around it.**

1. `⌘K`: a height opens that block. An id of 64 characters opens that transaction or block in the page, without the id in the address or in the history. The same when the page is open already.
2. The bottom bar has no `HEIGHT`, `HASH` and `MEMPOOL` on this page, because the strip has them. The state, `TXS`, `RING`, `FORK`, the UTC clock and the links stay. On every other page it is as it is.
3. The Terms, section `Links you share`: no more a mempool view. A link that `copy link` makes names a transaction, and the address bar does not. Keep the warning that whoever opens it learns which one it was.
4. Everything else that links to the mempool still arrives.

**F. The tests of the new page** open it without `mm=1`. One check each holds that the key changes nothing, and that `?v=` of a removed view opens the page.

**G. Sizes.** The first load of `/live/mempool` gets a ceiling of its own, at most 180,000 B gzip, and one for the transaction's path. The page's own ceilings stay. Ceilings that Classic held up come down to what is measured with the usual room. No other goes up.

**OUT:** `api/` · the page's looks, but for C · a phone layout and the wider way to hold the page (7.1) · replay, compare, film strip, ledger line, toasts (V8) · Home, Updates, the Tree and the other pages · `CLAUDE.md` and `.claude/`: list in NOTES which of its passages no longer hold · `docs/v7-mockups/`.

**CITES:** I-01, I-05, R-01, R-03, R-04, R-07, R-08, R-11.

**PINS:** what the page reads, and how often · an id is in no request but the ones that -43 names, in no store and in no log · back and close work as -43 has them · with the weather paused the page at rest asks for no frame · every other page looks and works as at the base · the theme `classic`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- Work in this order, with a commit for each: A with B, then C, F, E, D, G. So the page stands at its address, static and tested, before anything is deleted.
- One planted fault for each new assertion, in one browser.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.
- Run the `mm` browser gates in Chromium 148, CI's version, before the first push, from Chrome for Testing `148.0.7778.96` with `CHROME_PATH`. Another version need not be run.
- A gate waits for a state of the page and not for a time.

**For this change.**

- The page stays one script and one stylesheet. No new dependency. Every CSS rule of the page stays under `.mm`. No text on a canvas.
- No check is weakened to get past the swap. One that goes has lost its subject, and section 7 names that subject.
- An existing assertion that changes is listed with its old and new text.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, or a score in C cannot be reached without changing how the page looks, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `/live/mempool`, `?block=`, `?tx=`, `/live/mempool/tx/<id>`, `?mm=1`, `?v=orbital` and `/mempool/tx/<id>` open the new page, at 1,440 and 390 px, by a link, by a reload and from another page. Fails when: any of them shows the rail or a part of Classic.
- [x] `dist/live/mempool/index.html` holds the page's heading and cells, and no figure, time or date. Two builds of one tree give the same file. Fails when: a digit stands where a live figure belongs.
- [x] With its scripts blocked the page is styled at the first paint, at 390 and 1,440 px, and no other page's HTML links that stylesheet.
- [x] It is hydrated with no recoverable error on `localhost` and on a host with another name, at 390, 768, 1,440 and 1,760 px. Fails when: the origin differs and the page is drawn anew.
- [x] A transaction link's first HTML is the mempool page's and not Home's, in `serve-dist` and in `vercel.json`.
- [x] With answers of the real form, the layout-shift score from the start until 8 s after is at most 0.01 at each of the five widths of C. `verify-cls` measures that, and was red on the base's page.
- [x] No file, style rule or export is left that only Classic or the old transaction page used, and a search for their names finds nothing but the theme. Fails when: another page has lost a style: L2 compares 18 pages before and after.
- [x] The list of D.2 is complete: each check of the ten gates went with its named subject, or stands in a gate that runs in CI.
- [x] `⌘K` with a height and with an id opens each, from another page and on the page itself. The id is in no address, history entry or store.
- [x] The bottom bar lacks the three on this page and has them on every other. The Terms say what E.3 asks.
- [x] After a script that failed twice on a transaction link, no store holds the id.
- [x] `verify-vitals` is green for `/live/mempool` with its ceilings as they are, and `verify-mm-cells` and `verify-mm-insp` are green three times of three on two processor cores.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0. The only ceilings that went up are the two of G.
- [x] The `verify` skill was run on the page, a block link, a transaction link, Home, `/live/network` and `/about/terms`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` looked at the first paint, the page before and after its figures come, and the bottom bar, at 1,440 and 390 px. `director-quality` re-judged the deletion, the gates that went, the hydration and the ids. Both in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-mm-model.mjs
node verify-shards.mjs
for g in ../api/_tests/verify-*.mjs; do node "$g" || exit 1; done
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
for g in mm mm-list mm-insp mm-cells mm-pics hydrate cls vitals nojs shell nav pageshell palette terms degraded csp-dom reduce motion govern mobile; do node "verify-$g.mjs" || exit 1; done
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed. L2 may want to look first at DECISIONS 1, 2 and 9, which reach beyond the mempool page, at the KNOWN LIMITS, at what DISCLOSED says of the gates, and at NOTES 1, the passages of `CLAUDE.md` that no longer hold.
MODEL: the lead on the session's configured model, `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. Both reviewers' own MODEL lines agreed with their pins. No fallback, no other seat. The lead wrote the code and the gates.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. `scripts/check.sh` was run by hand on the final tree, exit 0.
REVIEW: both in a fresh context, neither wrote any of it.
- `design-reviewer`, round 1: REQUEST CHANGES, 1 Medium, 3 Low, 1 Nit. Medium: with a pool that could be read only in part, or a read that fails after a good one, the page jumped as it had done before with its figures (0.023 to 0.044 from the start), because those words had no room. Low: a transaction link at 390 px moved its pictures when the answer came (0.11 to 0.12); of this page's bottom bar nothing could be seen on a phone, because all nine parts ended up behind the tab bar; the `⌘K` row for an id was cut off on a phone before it said what it opens. Nit: what was typed into the find box before the script came was gone after it. All were reproduced and are fixed, each with a check but the second one, whose numbers are in NOTES 12.
- `director-quality`, round 1: PASS, 3 Low. Leftovers that only Classic or the old page read, in files that others use too: fields of the feed, the spacing scale, `--status-warn`. A malformed address ended `serve-dist`, as at the base. `docs/v6-mempool-views-spec.md` read as if it were current. All were reproduced and are fixed. It planted five defects of its own in copies, and the gates caught all five.
- `design-reviewer`, round 2, on `1471700`: REQUEST CHANGES, 1 High, 2 Low, 1 Nit. High: the new check of the palette's rows was red in Chromium 148, the version that CI has, and there the last digit of a height was cut at 390 px. The fix of round 1 had made room for the id, and the lead had seen the check green in another version (DISCLOSED). Low: with two unusual states of the pool at once the page still moves (KNOWN LIMITS), and a block's link still moves when its answer comes (NOTES 12). Nit: the span of an unlock stood without `or more` when the lock could not be read. It confirmed the other fixes of round 1 by measuring them again, and said of the reserved room at rest that it would keep it.
- `director-quality`, round 2, on `1471700`: FAIL for that same finding, as Medium, and nothing else. Its three findings of round 1 are closed. Against a build of the commit before, exactly the checks that were new or stricter went red, and no check was weakened. No id was found in an address, a history entry, a store, the title, the console or a referrer on 15 ways of opening one. It saw no need for a third review of this fix: the check in 148 closes it.
- **After round 2** the High and the Nit are fixed, and a height's row has 28 px to spare at the tightest of ten widths from 320 to 768 px. `verify-palette` is green in 148 and in 159, and red in 148 with the rows as they were. The two Low stay, with their numbers. So nothing of Medium or higher is left. The five commits after the reviews, `5651be1`, `91fd717`, `934387f`, `db11ddb` and `59c705c`, were judged by nobody but the lead, its gates and the `verify` skill, because section 4 allows two rounds. The last four came out of the rounds on two processor cores (DISCLOSED): two change the page, by a few lines of `reads.ts`, `Lane.tsx` and `bits.tsx`, and two only what gates wait for.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · REQUEST CHANGES · Medium 1, Low 3, Nit 1 · `moneromempool.css`: no-room-for-a-failed-or-partial-read · `moneromempool.css`: no-room-in-the-transaction's-sheet · `Footer.tsx`: bar-behind-the-tab-bar · `CommandPalette.tsx`: id-row-cut-on-a-phone · `Find.tsx`: typed-before-the-script-is-wiped
- Quality round 1 of 2 · PASS · Low 3 · `types.ts`+`map.ts`+`styles.css`: read-by-Classic-only · `serve-dist.mjs`: malformed-address-ends-it · `v6-mempool-views-spec.md`: record-reads-as-current
- Design round 2 of 2 · REQUEST CHANGES · High 1, Low 2, Nit 1 · `CommandPalette.tsx`+`styles.css`: height-row-cut-in-CI's-browser (the row of round 1 again, by another cause: the lead had measured it in the wrong version) · `moneromempool.css`: two-states-at-once · `InspBlock.tsx`: a-block's-link-moves · `insp.ts`: span-without-or-more
- Quality round 2 of 2 · FAIL · Medium 1 · `styles.css`: height-row-cut-in-CI's-browser, the same
- Closed after round 2: the row and the span. Left as Low: the two others.
- Found by the lead itself after round 2, on two processor cores, and closed: `verify-mm-page.mjs`: a-press-before-the-script · `reads.ts`: a-block-read-twice (seen by both reviewers under load in round 2; the first fix closed one of its two ways) · `verify-mm-cells.mjs`: a-stop-of-a-fixed-time · `Lane.tsx`+`bits.tsx`: a-timer-takes-the-next-words
DECISIONS:
1. **Every address of the page gets the one static file, and the browser takes that over at each of them.** What the address names, a block or a transaction, is opened right after. Until then the reader sees the page at rest with an em-dash for each figure, and no `loading…`. The file holds no day and no host: the host in the lines to run yourself comes when the page runs.
2. **The site's one reload of a script that failed twice is remembered under the route's name,** for every route and not for this one alone. `/learn/:tab` and `/monero/:tab` have one reload for the route now and not one for each tab.
3. **What waits for an answer has the room of the answer,** also where a read fails after a good one, or a pool could be read only in part. Strip, chain, forecast, field, lane and notes are as high with an em-dash as with figures, from fixed least heights in the page's stylesheet. The column at rest leaves out `what this is` while the pool is being read, because its words are of what the pool holds. Nothing else of the look changed.
4. **`⌘K` hands an id to the page in memory** (`wanted` in `routes/shell.ts`), and it is gone as soon as the page took it or the reader is elsewhere. The row for an id is a button, so that no link holds the id. The row for a height is a link with `?block=`. If the page's script fails and the site reloads, the id is lost and the page opens without it.
5. **Which figures the bottom bar has is a property of the route,** beside its rail and its width, in `routes/shell.ts`. The feed's state and the hint for `⌘K` stay on this page. On a phone this page's bar has the room of the tab bar under it, so that all nine of its parts can be read at the page's end. On the other pages part of it stands behind the tab bar, as at the base.
6. **The Terms say what the page does:** a block that you open is in the address, a transaction that you open is not, and the link of `copy link` names it for whoever gets it. Their date is 25 December 2026 now. The release note of `v7` should name that change.
7. **`verify-confirmations` computes on the page's own functions now.** It held Classic's; its sums are the same.
8. **Three gates changed shards,** because the ten that went left the shards unequal and `verify-cls` takes about two minutes now: `verify-mobile` from 4 to 1, `verify-cls` from 5 to 3, `verify-resilience-dom` from 2 to 4.
9. **What only Classic read went from shared files too,** by D.1's words `constant and prop`: in the feed a transaction's age, ring size, inputs and outputs, a block's count and three totals of the pool, with what the browser read of the answer for them; in the stylesheet the spacing scale `--sp-1` to `--sp-7` and `--status-warn`. The requests are the same. What nobody read at the base either stays (NOTES 8).
10. **Before its script comes the find box keeps what is typed, and the Enter key does nothing.** Without that the static page would lose the text, and Enter would load it anew without the `?block=` of its address.
11. **The two notes of -43 that section 8 allows:** 10 is done, a mined transaction with a lock that nobody could read says `#… or later` and `~… or more`. 11 is more than a line and stays.

LOG-LINE:
- XMRIRISH-20261224-44 · done · v7 — MM-6b: the new mempool page is the site's mempool page: it stands at `/live/mempool`, `?block=`, `?tx=` and `/live/mempool/tx/<id>` without a key, with its own static HTML and stylesheet before any script, which the browser takes over at every address without an error; nothing jumps while its figures come (layout shift 0.35 at worst before, 0.003 now); `⌘K` opens a height or an id in it, and no id is in an address, a history entry or a store; the bottom bar drops there what the strip shows; Classic, the old transaction page and ten gates are gone, 36 of their checks moved · PR #276
LEDGER-LINE: none proposed
INFERRED: 0 of 9 corrected by L2 so far; the brief leaves these open.
- `?v=` of a view that is gone opens the page and stays in the address, like every key that the page does not know.
- A `?tx=` or a path with an id that is none opens the page at rest, as -43 has it.
- `Styled at first paint, in that file only` means the link stands in the head of that one file. The other pages load the stylesheet with the page's script, when the reader goes there.
- The path of a transaction has no file of its own. It gets the mempool page's, with the address as it came.
- `As a press on the page does` holds for the focus too: `⌘K` leaves it on the heading of what was opened.
- A hash of a block that is given to `⌘K` is asked for as a transaction first and then as a block, as find does it, because nothing tells the two apart.
- What the bottom bar leaves out it leaves out at every width, also at 390 px.
- `The usual room` over what is measured is that of the ceilings before: about 490 B of the site's stylesheet, 1 to 3 KB of the raw sums, and about 4 KB of a route's first load.
- A gate that opened Classic only because it was the site's mempool page keeps its check on the new page. That is not a check that moved, and it is in the table of changed ones.
SCOPE SWEEP: `app/src/moneromempool/` (`mm`, `bits`, `Find`, `Field`, `InspBlock`, `InspNext`, `InspTx`, `Inspector`, `Lane`, `Sheet`, `Weather` with `.tsx`, `insp`, `model`, `reads` with `.ts`, and `moneromempool.css`), `App.tsx`, `main.tsx`, `routes/shell.ts`, `routes/useRouteChrome.ts`, `layout/SiteLayout.tsx`, `layout/Footer.tsx`, `nav/CommandPalette.tsx`, `nav/usePrefetch.ts`, `design/useViewTransitionNavigate.ts`, `pages/TermsPage.tsx`, `data/types.ts`, `data/map.ts`, `styles.css`, `styles-legibility.css`; what only Classic used in `mempool/conf.ts`, `mempool/mem-stats.tsx` and `design/` (a prop each of `Stat`, `Provenance` and `SkeletonBox`); `coldboot/ColdBootConsole.tsx` and `views/protocols.tsx`, which used something from a file that went and have it themselves now; and comments in 22 more files of `app/src`; 12 files deleted from `app/src/pages`, `src/mempool` and `src/views`; `app/scripts/` (`prerender`, `routes`, `serve-dist`, `ci-shards`), `vite.config.ts`, `package.json` (scripts only), `vercel.json` (one line), `.github/workflows/ci.yml` (names of gates); 10 gates deleted, 32 changed and 15 more in their comments alone, with two of their shared modules; `README.md`, `app/README.md`, `app/PORTING.md`, `app/MIGRATION.md`, `app/PERF-BASELINE.md` and `docs/v6-mempool-views-spec.md`; this file. No dependency, nothing in `api/`, `docs/v7-mockups/`, `CLAUDE.md` or `.claude/`. `LOG.md`, `PLANNING-LEDGER.md` and `SCENARIOS.md` are untouched.
DISCLOSED:
- **The branch was moved before the work began.** The session's branch stood at `7b0c88b`, the head of `main` before, without a commit of its own. It was moved to `bb1896f`.
- **`verify:bundle` is red in the middle of the branch,** with one row at `3dc3bf7` (the first load of the page) and two at `540bcb4` (the count of the chunks as well), because the ceilings are the last step of the order in section 4. `833d097` settles both.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose. Each cut of a gate had to be green on an unbroken copy in the same machinery first. One of them was not caught at first: `verify-cls` did not look into the page's column when that lost its room. It does now, and the fault was planted again.
- **The lead's gates ran in the wrong browser until the second round of review, and ten of them until the draft was open.** Its runner took the container's own Chrome 159 and not the 148 of CI, because a variable of the container named that one. Both reviewers found it by the check that was red in 148 alone. From then on the runner named 148 itself. But a gate that looks for a browser on its own does not listen to that. Four of section 6 (`verify-nojs`, `verify-pageshell`, `verify-degraded`, `verify-mobile`) and six beside it still got 159 in the final run, while the first version of this report said 148. The lead saw it after the draft was open and ran these ten once more, in 148: all green, with the same number of checks. So everything in SECTION 6 and the two-core rounds is from 148 now. The planted faults ran in 148 too, but for those of six gates (EACH NEW ASSERTION, below).
- **The page's own gates could press a button before the page's script had taken over,** because they waited for boxes that the static file has now. It came up as one red in the third round of `verify-mm-cells` on two cores, in the one state whose words the static file has as well. `open` in `verify-mm-page` now waits until the page has asked for its pool list, which only its own script does, and so do two reloads in `verify-mm-list`. With the page's script held back by 1.5 s that section is red in the old gate and green in the new one. All five page gates ran in full with the script that late, two at a time: every assertion was green but for one job of `verify-mm-insp`, which missed the 4 s that it gives an animation while the machine was overloaded; alone it was green three times of three. No assertion changed, and the three rounds on two cores were run again from the start.
- **Two mistakes of the lead in its own gates.** The helper that presses `⌘K` in `verify-mm-insp` raced with the palette twice: it took the old words for the new ones, and it pressed while the last dialog was fading out, when the site does not listen (at the base neither). It waits for both states now. No assertion of that gate changed for it.
- **Three waits of the base's gates were too short for a busy machine,** and wait for a state now. `verify-mm-cells` counted the controls of three cells before the heartbeat's button was there, which comes with the block list. `verify-mm-insp` left a block before the page had asked what it weighs, and counted that read. The first was proven with a block list that comes late, the second with its two faults planted again. The third is `verify-mm-cells` §14: on a page 600 px high it went past the payouts after a fixed 0.9 s. When the block's answer came later than that, the page rightly left the picture undrawn until the cell came back, and the gate waited for it in vain. That was red in two of three runs on two cores, on a machine that was slower by a quarter that hour. It stays at each cell now until that cell's picture stands, and §13 waits for the reads that are due before it counts those that are not. Under the same load 160 of 160 runs of that part are green, where 7 of 160 were, and a fault planted for each of the three checks is still caught. The words and figures of all these are the same.
- **Three faults of the page that were there before** came up and are fixed in passing. Two are in `reads.ts`: a block whose read failed before the block list came was read a second time when that came (`usePayouts`), and so was one whose read was on its way then, or had come and was not drawn yet (`useLookups`). The lead's first fix of the second one, in `5651be1`, had closed only the first of its two ways. The rounds on two cores showed the other: under load 12 of 26 runs read a block twice before `934387f`, and none of 28 after it. The third is a timer in `Lane.tsx`: it takes away what the lane says out loud after 6 s, and when its time came in the very moment in which the next words did, it took those. In one round on two cores nothing was heard where a sixth transaction is refused. The copy button in `bits.tsx` had the same with its 4 s. Each timer takes away its own words only since `59c705c`. **A fourth came with the static page,** and the page's own gates found it in step F: a block that is not mined yet, named by an address, was asked for at the node, because in the take-over the page does not know the newest height yet. What an address names is opened one render later in that case (`Inspector.tsx`).
- **`director-quality` took down the shared local server** with a malformed address and said so. That is its second finding, and it is fixed.
- **One answer of the base's preview was read by GET** through the Vercel connector, on 25 Dec: the pool with its times of first sight. The feed of `verify-cls` has the form of that answer. The connector makes or reuses a share link for such a read, which ends within a day. With the draft open, three pages of this branch's own preview were read the same way (above `UNVERIFIED`). Nothing was written.
- **Chrome for Testing 148.0.7778.96** was downloaded into the scratch folder for the runs that section 4 asks for. Nothing was installed in the repo.
PR: #276, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/276
NOTES: for L2 and the next handoffs
1. **What no longer holds in `CLAUDE.md`,** by its line at the base, for the release PR: 18 to 25 (`v7` has no Classic view any more either), the counts of gates in 27 to 290, 279 (`verify:perf-classic`), 313 to 316 (a transaction's path does not fall through to the site's shell, and there is no `?v=`), 438 to 470, 473 to 529, 562, 569 to 594, 646 to 663, 682 to 685, 864 to 878 and 884. In `.claude/skills/verify/SKILL.md` line 27 names `?v=` views.
2. **Gates that went, by D.2:** the rule against `ctx.shadowBlur` in a canvas was held by `verify-memshell` for files of `src/mempool` only. No gate holds it now. `src/moneromempool` does not use it.
3. **A sentence that is not true any more:** the stressnet explorer says it has the `same layout, same four-tier vocabulary, same confirmation reading` as the mempool page `and a NODE badge on every panel instead of a MODEL one`. The first half was about Classic. That page is out of scope here.
4. **The Terms' next bullet** says that the id of a transaction reaches the server `if you use the transaction tracker`. A look-up by `⌘K` or by find sends it too. E.3 is about the other bullet, so it stands.
5. **Comments in `api/`** name `feeTierIndex` of Classic: `api/xmr.js:469`, `api/_record-core.js:1048`, `api/_tests/verify-tx-parse.mjs:162`.
6. **Old records stay as they are:** `docs/SESSION-NOTES-ARCHIVE.md`, `claude/V2-VIEW-CONFORMANCE.md`, `claude/FINDING-fit-scale-type.md`, and `app/legacy/mempool/*.jsx`, from which `npm run port` would write into `src/mempool/` again.
7. **About twenty comments** in `src/coldboot`, `src/protocols`, `src/design` and `src/pages` name `mempool/useMemCanvas.ts`, which went with V7-02.
8. **Unread at the base already, and left:** in the feed `Tx.seed`, `Peer.*` and seven fields of `MoneroLive` (`hardfork`, `protocol`, `peerCount`, `incomingPeers`, `outgoingPeers`, `peers`, `lastUpdate`); 14 custom properties, among them `--fs-hero` and `--bp-mobile`; the keyframes `bg-pulse`, `bg-pulse-soft`, `hexpulse`, `streamY` and `ringExp`; the exports `SkeletonText` and `PAGE_W`.
9. **What the base does too, and is left:** `⌘K` is not heard for about 0.2 s after a dialog closed, nor while a text field has the focus, the find box too; the palette says `1 of 69` beside one row; the site's head grows from 57 to 91 px at 720 px when the price comes; `NavTop` marks a menu item as current only when the address has no query; a page that is left within 40 ms of its start, for any other, can have React's error 421; a link to a section of `/operate/superstress/explorer` can end 172 px short of it.
10. **If the page's script fails twice,** the site's own full-page error stands there, as on every route. An id that was given to `⌘K` before is lost with the reload.
11. **`verify-resilience-dom` part C waits a fixed 1.5 s** and is red on a busy machine, at the base too. Alone it is green. 22 gates have the port 4173 written into them and do not listen to `VERIFY_BASE`. 18 look for a browser on their own and do not listen to `CHROME_PATH`: with that variable alone they run in another version than the rest. Two checks of `verify-mm-insp` §12, to which slab the transactions of two and of three blocks fly, look at the last drawings before a stroke ends. They were red when four whole gates ran at once on four cores, and never with one gate on two. They are the base's, word for word.
12. **A block or a transaction link:** C is about the page at rest. The scores of such links went down with it. The largest left is a block's at 768 px, because its rows for time, weight, pool and list have no room before:

| Score with the answer, base → now | 390 px | 768 px | 1,440 px | 1,760 px |
|---|---|---|---|---|
| a block link | 0.114 → 0.046 | 0.156 → 0.073 | 0.206 → 0.033 | 0.100 → 0.036 |
| a pending transaction | 0.231 → 0.005 | 0.078 → 0.002 | 0.208 → 0.002 | 0.049 → 0.002 |
| a mined transaction | 0.130 → 0.006 | 0.078 → 0.002 | 0.207 → 0.001 | 0.049 → 0.002 |

13. **-43's note 11 stays** (the skip link while a block is open).

KNOWN LIMITS (also in the pull request):
- **Not seen on a live feed in a browser.** The gates use made-up answers with the form of the real ones. The browser of this container cannot reach a preview.
- **The layout shift is held for the page at rest, with one thing wrong at a time.** Two unusual states at once can still take one more line of words: a read that fails after one that gave only a part of the pool scores 0.05 at 390 px and 0.10 to 0.13 at 1,760 px, and less than 0.004 at the three widths between. A block's link still moves when its answer comes (0.03 to 0.07), because a block's rows are as many as its answer has.
- **The first load of the mempool page is heavier than Classic's:** 173,103 B of script gzipped, where Classic had 101,118. In `verify-vitals`, a slow phone, the largest paint is at 2.3 s, of 4.35 allowed.
- **An id that is given to `⌘K` is lost** if the page's script fails twice and the site reloads. The page opens without it then. That is the price of keeping it out of the address and of every store.
- **On a phone it is the page as it was,** one column under a strip that scrolls. The layout for phones comes with 7.1.
- **Only Chromium**: 148, which CI has, and the container's own. No Firefox, no Safari, no real phone, no screen reader.

BASE COMMIT: `bb1896f` (`bb1896fd5462cdf77745bef90c7025f6133d8cfc`, the #274 merge), the head of `v7` before the work and after it.

THE COMMITS, in the order of section 4: the handoff `2b1ac85` · A with B `3dc3bf7` · C `a8ae393` · F `f75f11f` · E `fbe35a6` · D `540bcb4` · G `833d097` · a helper of `verify-mm-insp` `46d323a` · what the first round of review found `1471700`, and the second `5651be1` · what the rounds on two cores found `91fd717`, `934387f`, `db11ddb` and `59c705c` · this report `eed164a`, and a correction of what it said about the browser.

EVERY REQUEST THAT THE PAGE CAN MAKE is as -43 lists it, and as often. New is only who can cause one: a height or an id that is given to `⌘K` makes the same reads as a press on the page.

THE SCORES OF C, by `verify-cls`: answers of the real form, a slow phone's processor and line, from the start until 8 s after.

| Width | The base's page | Now | Boxes that moved when the figures came, at the base and now |
|---|---|---|---|
| 390 px | 0.0143 | 0.0001 | 98 of 118, and 0 of 118 |
| 768 px | 0.0536 | 0.0017 | 109 of 118, and 0 of 118 |
| 1,440 px | 0.1880 | 0.0015 | 98 of 118, and 0 of 118 |
| 1,600 px | 0.1545 | 0.0024 | 97 of 118, and 0 of 118 |
| 1,760 px | 0.3457 | 0.0020 | 100 of 118, and 0 of 118 |

THE CEILINGS, in bytes; gzip but for the two raw sums:

| What | Measured at the base | Ceiling before | Measured now | Ceiling now |
|---|---|---|---|---|
| the site's stylesheet | 20,087 | 20,500 | 18,749 | 19,250 |
| the scripts that load on demand, raw | 823,322 | 824,250 | 750,688 | 751,750 |
| all scripts, raw | 1,091,582 | 1,092,750 | 1,017,345 | 1,020,250 |
| how many scripts there are | 67 | 66 ± 4 | 58 | 58 ± 4 |
| **the first load of `/live/mempool`** | 101,118 (Classic) | 104,500 | 173,103 | **177,500** |
| **the first load of `/live/mempool/tx/<id>`** | no row | none | 173,103 | **177,500** |

The two in bold are G's and the only ones that went up. The other ceilings stay as they were, and so do the page's own three: 231,251 of 250,048 B of script raw, 83,174 of 89,503 gzipped, and 11,004 of 11,627 of stylesheet. At the base they measured 230,898, 83,056 and 10,958.

THE SEARCH FOR THE NAMES. In `app/src`, `app/scripts`, the gates, the configuration and the READMEs the names of the 12 files, of their components, hooks, exports and classes stand only where something is said to be absent: `verify-bundle` (the ids that must be in no chunk, and its record of the chunks that left), `verify-ia` 573 to 596 (`MEMPOOL_VIEW_COL`), `verify-nojs` 201 and 228 (`.mp-switcher`, `.mp-fit`) and a comment in `verify-palette` 83. Everywhere else `classic` is the theme or the plain word. The stressnet explorer calls its own drawing `the classic explorer layout`, in its page, `pages/future/data.ts` and `verify-explorer`; that is another page's text.

THE LINES: source, `app/src`, `.ts`, `.tsx` and `.css`: 70,959 before, 66,453 now (+543, −5,049); of these the page's own folder 16,089 before, 16,225 now (+237, −101). Tests, `app/verify-*.mjs` with their shared modules: 55,258 before, 50,580 now (+1,265, −5,943), in 94 files before and 84 now. `app/scripts`: 1,753 before, 1,738 now (+62, −77). The whole diff touches 144 files, 22 of them deleted, and adds one, this handoff.

SECTION 6, on the final tree, the browser gates one after the other, in Chromium 148.0.7778.96:

| Command | Exit | Checks | At the base |
|---|---|---|---|
| `npm run typecheck` | 0 | | |
| `npm run build`, twice | 0 | the page's own file is the same to the byte | |
| `npm run verify:static` | 0 | 24 gates | 26 gates |
| `npm run verify:bundle` | 0 | 42 | 41 |
| `verify-mm-model` | 0 | 584 | 584 |
| `verify-shards` | 0 | 26 | 26 |
| the 18 gates of `api/_tests` | 0 | all | the same |
| `verify-mm` | 0 | 191 | 200 |
| `verify-mm-list` | 0 | 163 | 163 |
| `verify-mm-insp` | 0 | 186 | 181 |
| `verify-mm-cells` | 0 | 155 | 152 |
| `verify-mm-pics` | 0 | 143 | 143 |
| `verify-hydrate` | 0 | 32 | 29 |
| `verify-cls` | 0 | 35 | 20 |
| `verify-vitals` | 0 | 19 | 19 |
| `verify-nojs` | 0 | 49 | 42 |
| `verify-shell` | 0 | 112 | 96 |
| `verify-nav` | 0 | 134 | 134 |
| `verify-pageshell` | 0 | 480 | 482 |
| `verify-palette` | 0 | 54 | 53 |
| `verify-terms` | 0 | 70 | 67 |
| `verify-degraded` | 0 | 63 | 61 |
| `verify-csp-dom` | 0 | 35 | 35 |
| `verify-reduce` | 0 | 26 | 26 |
| `verify-motion` | 0 | 25 | 25 |
| `verify-govern` | 0 | 50 | 50 |
| `verify-mobile` | 0 | 81, 1 skipped | 79, 1 skipped |

ON TWO PROCESSOR CORES, the gate and the server pinned to the same two, in Chromium 148, on the final tree: `verify-mm-cells` three times of three, 155 checks each in 221, 229, 190 s, and `verify-mm-insp` three times of three, 186 checks each in 218, 215, 215 s.

BESIDE SECTION 6, once each in the same browser on the final tree: the 14 other browser gates that this change touches (`allreal-dom`, `coldboot`, `coldboot-live`, `discrete`, `explorer`, `failure`, `future`, `legality`, `markets-dom`, `perf`, `protocol`, `redirects` with `--live`, `superstress`, `tiers-dom`). All green.

THE SHARDS OF CI, by the estimates in `ci-shards.mjs`, each under the 460 s that one may take: 1 about 420 s and 10 s of `verify:static`, 2 about 405, 3 about 410, 4 about 385, 5 about 390. What they took on the runner stands in the pull request.

THE TEN GATES OF D.2, each run at the base on the base's build, so the numbers are what they really checked: 807 checks in all, 36 moved, 771 went with their subject.

| Gate | Checks | Went | Moved | The subject of what went, and who holds the same of the new page |
|---|---|---|---|---|
| `verify-memviews` | 97 | 97 | 0 | Classic under each old `?v=`, its tracked row, its two transaction tables, its type and SVG text at five widths, and that its view switcher is gone. Old names in the address: `verify-mm` §1. No switcher and no link with `?v=`: `verify-nojs`, `verify-ia` |
| `verify-memdetail` | 10 | 10 | 0 | the figures of Classic's strip (5), and the transaction tracked in Classic (5). Tracking: `verify-mm-list` |
| `verify-memphone` | 451 | 451 | 0 | Classic on 15 phones: type, scrollers, ladder, panel heads, cards, table. Type, targets and overflow of the new page: `verify-mm`, `verify-mm-cells`, `verify-mobile` |
| `verify-memstats` | 121 | 85 | 36, to `verify-allreal-dom`, scenario E | §1 to §6, 36 checks: Classic's strip and the ages in its table. §7, 49 checks: strip, list, cards, tiers and state of Classic, and the bottom bar and the rail on its page |
| `verify-memshell` | 23 | 23 | 0 | the list of views and their common shell (9), Classic's length and background (2), a note on its type (1), the rule against `ctx.shadowBlur` for ten files of `src/mempool` (10), of which two are left and draw on no canvas. That `src/mempool` has no `Math.random` (1): `verify-prng` §6, for all of `src` |
| `verify-memperf` | 1 | 1 | 0 | the frame rate of the views with a canvas; Classic had none |
| `verify-tracking` | 54 | 54 | 0 | a transaction searched and tracked in Classic, and its `?tx=`. Of the new page: `verify-mm-insp` §17 and `verify-mm-list` |
| `verify-txdetail` | 38 | 38 | 0 | the functions of `mempool/detail-map.ts`, which fed Classic's panel and the old transaction page. Of the new page: `verify-mm-model` and `verify-mm-pics` |
| `verify-glide` | 12 | 12 | 0 | how Classic's ribbon moves when a block comes |
| `verify-perf-classic` | none | | | a measurement of Classic's frame time, by hand only |

The 36 that moved keep their words, without the letter of their old section and with `E:` in front. One, `[lost]`, read Classic's strip as well as three other places: it lost that word and that figure. The rail's two are read on `/live/network`.

EACH NEW ASSERTION AND THE FAULT THAT TURNED IT RED. Every fault was planted in a copy outside the repo and run in one browser: Chromium 148, or the container's 159 for the six gates that look for a browser on their own (`verify-nojs`, `verify-pageshell`, `verify-degraded`, `verify-mobile`, `verify-allreal-dom`, `verify-perf`). Each gate was green on an unbroken copy in the same machinery first.

| Gate | Assertion | The fault |
|---|---|---|
| `verify-cls`, 5 | the mempool page at 390, 768, 1,440, 1,600 and 1,760 px: its layout-shift score is 0.01 at most | the base's page: red at all five |
| `verify-cls`, 5 | the same five: each of its boxes is as high with the figures as without, and stands where it stood | the base's page: red at all five |
| `verify-cls`, 5 | the same five, with a read that fails after a good one and with a pool that could be read only in part: each box of the page, and from 1,700 px on of its column, stays as it is | the strip, the chain's head, the drawing's foot and the column, each with the room that it had before the review: red at all five, at 390, at 390 and at 1,760 px |
| `verify-nojs`, 1 | the page's stylesheet is linked in the head of its own file, after the site's, and no other of the 28 documents names it | its own file does not link it; the Terms link it as well |
| `verify-nojs`, 1 | the file has the page's heading, its 10 cells with their words, and an em-dash for each of the strip's 8 figures | another heading, a cell without its words, a height |
| `verify-nojs`, 1 | and of numbers only the 21 that its sentences and scales have: no figure, no time, no date | a height; the day of its build |
| `verify-nojs`, 1 | made again 400 days later and in another time zone it is the same to the byte | the day of its build |
| `verify-nojs`, 3 | at 390, 1,440 and 1,760 px with scripts off the page has its own style, and each part stands where it does once the page runs, with the inspector in its column | its own file does not link the stylesheet |
| `verify-hydrate` §5b, 1 | all 48 loads (four widths, two hosts, six addresses) took the one static page over: no recoverable error, its strip kept, no loading… between, what the address names opens, the host in what it says to run, and the address as it came | the static page has the day of its build and the host that it is on; a transaction link gets Home's file |
| `verify-hydrate` §5b, 1 | a height typed into the find box and entered before the script came is still there after it, the address too, and then the Enter key looks it up | the box as it was before the review, which emptied itself; and the Enter key, which loaded the page anew |
| `verify-hydrate` §4b, 2 | `/live/mempool` and a transaction link: the page's script is asked for within 150 ms of the start | the script is not asked for before the site stands; a transaction link gets Home's file |
| `verify-degraded` C4, 1 | the page's chunk failed under a transaction link, before and after the one reload, and the guard names the route | the guard is written under the address |
| `verify-degraded` C4, 1 | and no store, cookie, title or history entry holds the id, while the address still does | the same |
| `verify-mm` §1, 1 | `mm=1`, with which the page was opened while another stood here, changes nothing at any of them, nor does another value: the same is open, the same is asked for, and the key stays in the address | the key is taken out of the address |
| `verify-mm` §1, 1 | and `?v=` of a view that is gone opens the page, with the block that stands beside it | a `?v=` keeps the block beside it shut |
| `verify-mm-cells` §6, 1 | nor is one that failed before anybody knew how far the chain is, when that comes; but it is once the chain has another block there | the page's code as it was before: a failed read is made again when the chain's height comes |
| `verify-mm-cells` §6, 1 | and one that is on its way when that comes is not made a second time, for the payouts or for a reader who opens that block | the page's code as it was before: the read is sent again as soon as the block list has that block |
| `verify-mm-cells` §6, 1 | nor is one whose answer is here by then, when a reader opens that block before the page has drawn it | the page's code as it was in `5651be1`: two reads, three times of three |
| `verify-mm-insp` §10, 1 | words that come in the moment in which the ones before them are taken away stay: what the lane says out loud, and what is said of a copy | the page's code as it was before, for the lane's timer and for that of a copy: each is red in its half |
| `verify-mm-insp` §17, 2 | 1,440 and 390 px: `⌘K` on another page opens the block of a height, by a link that names it, and the transaction of an id, with the focus on its heading. That id is in no address, in no step of the history or its state, no attribute of the row, no store and no request but its own two | from another page `⌘K` goes to the address of the transaction |
| `verify-mm-insp` §17, 1 | and on the page itself it opens a height, the hash of a block and a transaction as a press on the page does: a block is one step that back takes away again, a transaction leaves none, and its id is in no address, history or store | the same, on the page itself |
| `verify-mm-insp` §17, 1 | an id that was given to `⌘K` is not opened later, when the reader went back before the page was there; and one that is given to it while the page is hidden, because another one is on its way, is opened as it shows again | what was given to it stays wanted when the reader goes elsewhere |
| `verify-palette` §5c, 1 | at 390 and 320 px a height's row can be read whole, and an id's as far as what it opens | the rows as they were: `Inspect` and `Inspect trans` at 390 px; and with their note, as after the first round: `Inspect block #3,700,11` there, and `Inspect block #` at 320 px |
| `verify-mobile` 10c3, 2 | 390 and 320 px: at the end of the mempool page all 9 parts of its bottom bar stand above the tab bar | the bar as it was: 9 and 6 of them behind it |
| `verify-shell` 2c, 16 | eight pages at two widths: what the bottom bar has after the feed's state | the mempool page keeps HEIGHT, HASH and MEMPOOL; every other page loses them |
| `verify-terms` §2e, 3 | opening a transaction does not put it in the address, and the link of the button `copy link`, which the page has, does · the warning stands: whoever opens such a link learns which transaction it was · and no link is said to name a mempool view, of which there is one | the paragraph says that the address bar names it, its warning is out, and a link names a mempool view again |
| `verify-confirmations`, 2 | the chain shows 11 mined blocks · a block that is not mined yet has no count | the chain shows one block less; it has one |
| `verify-bundle`, 1 | the first load of the transaction's path | 5 KB more |

In `verify-allreal-dom`, scenario E, the 36 that moved were each seen red there too: the rows are counted and not what the node says there is; an answer without a list is taken as a pool that was read; an emptied pool keeps its rows, and 100 of 100 are called a part; what the node calls a part is taken as the whole; without buckets the weight is that of the rows, and the session chart stops after two samples.

EACH EXISTING ASSERTION THAT CHANGED, its old and its new text, and the fault that turned the new one red. `—` in the third column: it is gone, and the fourth names the subject that is.

| Where | Before | Now | The fault, or the subject that is gone |
|---|---|---|---|
| `verify-mm` §1 | no key: Classic renders and the new chunk is never requested · no key: Classic still hydrates its prerendered markup | — | Classic at the address |
| `verify-mm` §1 | `?mm=0`, `?mm=true`, `?mm=`, `?mm=1x`, `?MM=1`: Classic, and no request for the new chunk (5) | — | Classic behind a value that is not the key's. That a value changes nothing is one of the new ones |
| `verify-mm` §1 | `?mm=1`: the page comes from its own chunk and stylesheet | the page comes from its own chunk and stylesheet, each asked for once | the static file names the stylesheet by another address |
| `verify-mm` §1 | `?mm=1`: booted with createRoot, nothing to mismatch | its static file is taken over, with nothing to mismatch | the static page has the day of its build and the host that it is on; nothing is hydrated |
| `verify-mm` §1 | `?mm=1`: no Classic markup is left on the page | — | Classic's markup |
| `verify-mm` §1 | with the key the page stands at each of its addresses, without the rail, and nothing of Classic or of the old transaction page: … | the page stands at each of its addresses, alone and without the rail: … | the mempool page has the rail |
| `verify-mm` §1 | with `?block=` and `?tx=` it opens the transaction, … | the same words, at the address without the key | a block in the address goes before a transaction |
| `verify-mm` §1 | without the key `/live/mempool`, `?block=` and `?tx=` are Classic with its rail, and none asks for the new chunk · and `/live/mempool/tx/<id>` is the old transaction page, which does not either | — | Classic and the old transaction page |
| `verify-mm` §1 | exactly one file names the key in src/, and on one line: the door, which the layout asks too before it drops the rail (no nav, no ⌘K entry, no route) | no file in src/ names the key, to read it or to link to it (no nav, no ⌘K entry, no route) | the page reads `mm`, and a menu item carries it |
| `verify-mm` §5, §13 | the switch · the face is session state: no URL change, … (wanted `?mm=1`) | the same words (wanted no query) | both switches write themselves into the address |
| `verify-mm` §9 | against Classic the page adds exactly the queue and four feeds, … | to what every page of the site reads it adds exactly the queue and four feeds, … | the page asks for one more |
| `verify-mm` §12 | `?mm=1`: no rail in any of N states from React's first commit on (the static document before it is Classic's) | no rail in any of N states of the document, from the static file on | the mempool page has the rail |
| `verify-mm` §12 | with no key, and with `mm=2`, the rail stands as before | — | Classic's rail |
| `verify-mm` §11, and the same line in `-list`, `-insp`, `-cells` | no hydration warning and nothing recovered on any load (wanted the mode `render`) | the same words (wanted `hydrate`) | nothing is hydrated |
| `verify-mm-insp` §17 | a link inside the site opens what it names …, and back goes the same way. One without the key is the old page, and back from there is this one | … and back goes the same way | the page does not follow a link inside the site; the last sentence had the old page as its subject |
| `verify-mm-cells` (3) | what is read stays where it is … while the first row gets 75 px higher | the same words; the made-up pool list is said to be cut, because the row that names how many are missing now has its room from the start (step C) | the page does not hold what is read; it holds twice |
| `verify-shell` | 0d CONTROL · missing rail on /live/mempool goes RED | … on /live/markets goes RED | the markets page has no rail, and the gate's table agrees |
| `verify-shell` 0b, 2b | the mempool page with a rail | without one | the mempool page has the rail |
| `verify-ia` | explicit dynamic tx rewrite /live/mempool/tx/:txid -> /index.html exists | … -> /live/mempool/index.html exists | a transaction link gets Home's file |
| `verify-ia` §7b | registry parses N view ids · `views/index.tsx` binds a component to each of the N registered ids | — | the list of views |
| `verify-redirects` | vercel.json declares explicit /live/mempool/tx/:txid -> /index.html rewrite | … -> /live/mempool/index.html rewrite | the same |
| `verify-redirects` 7c | dynamic tx route … -> HTTP 200 with app shell | … with the mempool page's own static HTML, byte for byte | the same |
| `verify-hydrate` §4 | the first target, for hydration only, is `MempoolPage.tsx` | it is `mm.tsx`, and what is pressed is its find box | nothing is hydrated |
| `verify-hydrate` §5 | /live/mempool/tx/<64-hex> takes createRoot | — (its place is §5b) | the old transaction page, which had no static file |
| `verify-nojs` | V7-02 control: /live/mempool prerenders its chrome, breadcrumb and the classic view | … its chrome row, breadcrumb and the page itself | the page does not say where its root is |
| `verify-nav` §3b (4) | `.mp-canvas-scroll` is scrollable past 400 on /live/mempool at 1440x800 · parked `.mp-canvas-scroll` at 400 · the pan box is gone on /markets · Back restores `.mp-canvas-scroll` to 400 ±2 | the mempool page is scrollable past 400 at 1440x800 · parked the mempool page at 400 · the mempool page is gone on /markets · Back restores the mempool page to 400 ±2 | the page does not say where its root is, and the markets page has that mark; for the last one also: the page's scroll is not kept |
| `verify-pageshell` | the table's two rows: `/live/mempool` fluid with the rail, the transaction's path standard | both fluid without it | the mempool page has the rail; it is not fluid and stands in the width of the other pages |
| `verify-pageshell` | (`.main` metric skipped on a fluid route) | `.main` no h-scroll is measured there too, with the page's own overflow | a cell wider than the page |
| `verify-pageshell` (3) | /live/mempool@1024: the shell-level NetRail is in the DOM · … is still collapsed | /live/markets@1024: the same | the markets page has no rail; the rail is not collapsed there |
| `verify-pageshell` | /live/mempool@390: `.mp-canvas-scroll--reflow` exists (Classic opted in) · `.mp-view--reflow` exists | — | Classic's reflow layer |
| `verify-pageshell` | /live/mempool@390: Classic does NOT pan | the page does NOT pan | a cell wider than the page |
| `verify-mobile` §7 | Classic (the default view) opts into the reflow layer · Classic does not pan | the mempool page's cells stand in one column · the mempool page does not pan | the same |
| `verify-perf` §7 | /live/mempool (classic) holds N live intervals · Classic never mounted, … | /live/mempool holds N live intervals · the mempool page never mounted, … | six clocks more; the page does not say where its root is |
| `verify-motion` (5 waits) | waits for `.mp-shell` | waits for `[data-mm-root]` | no words changed |
| `verify-degraded` B2 | it degrades to the readable home prerender, not a blank page | it degrades to the readable static mempool page, not to Home or a blank page | a transaction link gets Home's file, with its scripts dead |
| `verify-reduce` | 1 · mempool (classic) · still under reduce | 1 · mempool · still under reduce | a part of the page moves |
| `verify-vitals` | what is pressed on `/live/mempool` were Classic's fee tier and tab | the find box and its button | a press on find keeps the page busy for 0.7 s |
| `verify-explorer` | among a badge's classes `prov--inline` is excepted | it is not, because no badge has it any more | a badge of the explorer says `NODE` |
| `verify-confirmations` (7) | tx <id> … over `mempool/live-detail.ts` | #<height> … over the page's own `confirmationsOf`, with the same sums | the page counts one short; the feed counts one too many and keeps 60 blocks; one that is not mined yet has a count; the feed keeps every block that it ever had |
| `verify-mm-model`, `verify-mm-pics` | a mined transaction whose own lock nobody could read needs so many confirmations or more, and once ten are there nothing is said (`#3,800,012`, `~2 m 03 s`) | the same, and `its block is that one or a later one` (`#3,800,012 or later`, `~2 m 03 s or more`, and the span `13 s–5 min or more`) | the words as they were, all of them and the span alone |
| `verify-confirmations` | #<height> feed label (…) === conf (…) | — | `Block.conf`, a count that the feed made for Classic alone |
| `verify-confirmations` | tx … blockHeight pinned — never hops | — | the height that Classic took from a hash of the id |
| `verify-chartkit` | classic uses MemViewShell · marks a tracked tx · exposes shared stats · glide-enter-kf not redeclared in src/ | — | Classic's file, and its glide |
| `verify-chartkit` (3) | conf.ts exports RIBBON_BLOCKS · no ribbon slices on CONF_UNLOCK (use RIBBON_BLOCKS) · no literal blocks.slice(0, 10) left | model.ts exports RIBBON_MINED · … (use RIBBON_MINED) · no literal blocks.slice(0, 10) or (0, 11) left, in the new page's folder | the number has another name, one slice is cut by the unlock depth and one by a bare 11 |
| `verify-govern` §6 (3) | D0697 is actually ADOPTED — src/mempool/tx-detail.tsx imports the hook · all three tx-detail loading sites are gated · it gates the pending INDICATOR, not the data — the txid still renders while the lookup is in flight | … — the 3 files that the hook's own header names import the hook · all three refresh sites are gated · … — what a panel holds still renders while a refresh is in flight | one of the three does not import it; one refresh is not behind it; what a panel holds goes while a refresh is on its way |
| `verify-shards` (2) | expected hardening gate floor >= 49 · the 5 heaviest gates (memviews, tracking, memphone, hydrate, vitals) sit in distinct shards | >= 48 · the 5 anchors (mm, mm-insp, cls, hydrate, coldboot) sit in distinct shards | a gate is lost from the chain and from its shard; two of the five in one shard |
| `verify-bundle` §3b | no route's static closure contains it (it loads only behind ?mm=1) | /live/mempool and the transaction's path are the only ones whose static closure contains it | the transaction's path opens another page |
| `verify-bundle` §3b | exactly one stylesheet is the workshop's own · no prerendered page links that stylesheet (it is not render-blocking anywhere) | … is the page's own · /live/mempool is the only prerendered page that links that stylesheet (it is render-blocking nowhere else) | the page is a part of the site's first script and stylesheet; its own file does not link it; the Terms link it as well |
| `verify-bundle` | V7-02 control: Classic ships as exactly one lazy view chunk · the 9 ids of removed views are in no chunk | V7-02 control: the mempool page ships as exactly one lazy chunk · the 12 ids | the page is a part of the site's first script; the base's build |
| `verify-bundle` | every route in scripts/routes.mjs maps to exactly one chunk (17 routes) | every route in scripts/routes.mjs, and the transaction's path, maps to exactly one chunk (18 of them) | `App.tsx` says what the path opens in a form that the gate does not know |
| `verify-bundle`, the ceilings | as in the table below | as in the table below | 5 KB more in every measured size; 600 B more of the site's stylesheet and five scripts more |

THE `verify` SKILL. The last walk was on the build of `59c705c`, in Chromium 148, with a made-up chain and pool behind `/api`:
- **The seven addresses of section 5** at 1,760×990, 1,440×900 and 390×844, each by a link on the Terms, by a reload and from `/learn`: 63 of 63 open the page with its one heading, without the rail or anything of Classic, and with what they name open or nothing. The address stays as it was typed, and `/mempool/tx/<id>` becomes `/live/mempool/tx/<id>`. The static file is taken over, nothing is recovered, nothing scrolls sideways.
- **The page, a block link, a transaction link, Home, `/live/network` and `/about/terms`** at the same three sizes, 18 pictures looked at. The bottom bar of the first three has the state, TXS, RING, FORK, the clock and the links; that of the others has HEIGHT, HASH and MEMPOOL as well. The Terms have their new date and paragraph.
- **`⌘K` on the Terms with an id:** the transaction is open with the focus on its heading, the new step of the history is `/live/mempool`, and no store holds the id. On the page itself with a height: the block is open and `?block=` is one step, which back takes away.
- **The console** had one kind of line, the made-up node's own 404 for what one block weighs.

Before that, what each later commit changed, on its own build:
- `59c705c`, at 1,440 px `classic`, 768 `indigo` and 390 `phosphor`, from Home by the menu: five tracked, and a sixth is refused out loud and in its row. Asked again after 5 s, the words stand for 6 s from then on and go. `copied`, pressed again after 3 s, the same with its 4 s, and the clipboard holds the whole id. At 1,440 and 390 px by the address, with a browser that refuses the clipboard: `the browser refused, so nothing was copied`, and it goes. No line in the console.
- `934387f`, at 1,440 px `classic`, 768 `indigo`, 390 `phosphor` and `classic`: a new block that the record names before the block list has it, with 740 payouts, is asked for once. Pressed in that moment it opens and asks only for what it weighs. Closed and opened again it asks for nothing. By its link: one read of the block and one of its weights. A read that fails says `the read failed · again in 15 s`, and 20 s later `read it again` works.
- `5651be1`, at seven widths from 320 to 1,760 px, 390 in all three themes: the two rows of `⌘K` can be read, from three pages. A mined transaction whose lock nobody could read says `or later` and `or more`, in its span too.
- `1471700`, at 390, 768, 1,440 and 1,760 px: the page with a pool that is read whole, read in part and not read, and the end of the page on a phone, where all nine parts of the bottom bar stand above the tab bar.

ON THE BRANCH PREVIEW of `59c705c`, read by GET and without a browser: `/live/mempool`, a transaction link and an old `/mempool/tx/<id>`, both with a made-up id, answer with the same document to the byte, which is the one of the local build. It has the heading `MoneroMempool`, the page's stylesheet in its head, and nothing of the id.

UNVERIFIED: live data in a browser on the branch preview, a real phone, a screen reader, Firefox and Safari.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -43 (#274)

- **VERIFY.** #274 is merged into `v7` as `bb1896f` and MATCHES its section 7. On the preview with live data all nine kinds of address opened the right thing at two widths, the fold-out of an old transaction equalled the answer, ten transactions opened from the table named no id to anybody, and one out of a mined block was `Unlocked` by its block. On L2's two cores `verify-mm-cells`, `verify-mm-insp` and `verify-mm` were green.
- **DECISIONS 1 to 8** stand.
- **ANSWERS to its notes.** 1 and 2 are the plan here. 3 and 4 end here. 5 and 8 go into the next handoff on `main`. 6, 7, 9 and 12 stay. 10 and 11 may be done here if they cost a line each. 13 is worth a comment beside `lazyRoute`.
- **FOLDS.** None.
- **NEXT** on `v7`: the Updates page.
