---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-44
branch: claude/dreamy-goodall-ei7qw5
base: v7
status: in_progress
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

- [ ] `/live/mempool`, `?block=`, `?tx=`, `/live/mempool/tx/<id>`, `?mm=1`, `?v=orbital` and `/mempool/tx/<id>` open the new page, at 1,440 and 390 px, by a link, by a reload and from another page. Fails when: any of them shows the rail or a part of Classic.
- [ ] `dist/live/mempool/index.html` holds the page's heading and cells, and no figure, time or date. Two builds of one tree give the same file. Fails when: a digit stands where a live figure belongs.
- [ ] With its scripts blocked the page is styled at the first paint, at 390 and 1,440 px, and no other page's HTML links that stylesheet.
- [ ] It is hydrated with no recoverable error on `localhost` and on a host with another name, at 390, 768, 1,440 and 1,760 px. Fails when: the origin differs and the page is drawn anew.
- [ ] A transaction link's first HTML is the mempool page's and not Home's, in `serve-dist` and in `vercel.json`.
- [ ] With answers of the real form, the layout-shift score from the start until 8 s after is at most 0.01 at each of the five widths of C. `verify-cls` measures that, and was red on the base's page.
- [ ] No file, style rule or export is left that only Classic or the old transaction page used, and a search for their names finds nothing but the theme. Fails when: another page has lost a style: L2 compares 18 pages before and after.
- [ ] The list of D.2 is complete: each check of the ten gates went with its named subject, or stands in a gate that runs in CI.
- [ ] `⌘K` with a height and with an id opens each, from another page and on the page itself. The id is in no address, history entry or store.
- [ ] The bottom bar lacks the three on this page and has them on every other. The Terms say what E.3 asks.
- [ ] After a script that failed twice on a transaction link, no store holds the id.
- [ ] `verify-vitals` is green for `/live/mempool` with its ceilings as they are, and `verify-mm-cells` and `verify-mm-insp` are green three times of three on two processor cores.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0. The only ceilings that went up are the two of G.
- [ ] The `verify` skill was run on the page, a block link, a transaction link, Home, `/live/network` and `/about/terms`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` looked at the first paint, the page before and after its figures come, and the bottom bar, at 1,440 and 390 px. `director-quality` re-judged the deletion, the gates that went, the hydration and the ids. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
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

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LOG-LINE:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
NOTES:

Also give: each new assertion with the probe that failed it · each changed one with its old and new text · the list of D.2 · the lines of source and of tests before and after · every ceiling that moved, with both values · the scores of C before and after.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -43 (#274)

- **VERIFY.** #274 is merged into `v7` as `bb1896f` and MATCHES its section 7. On the preview with live data all nine kinds of address opened the right thing at two widths, the fold-out of an old transaction equalled the answer, ten transactions opened from the table named no id to anybody, and one out of a mined block was `Unlocked` by its block. On L2's two cores `verify-mm-cells`, `verify-mm-insp` and `verify-mm` were green.
- **DECISIONS 1 to 8** stand.
- **ANSWERS to its notes.** 1 and 2 are the plan here. 3 and 4 end here. 5 and 8 go into the next handoff on `main`. 6, 7, 9 and 12 stay. 10 and 11 may be done here if they cost a line each. 13 is worth a comment beside `lazyRoute`.
- **FOLDS.** None.
- **NEXT** on `v7`: the Updates page.
