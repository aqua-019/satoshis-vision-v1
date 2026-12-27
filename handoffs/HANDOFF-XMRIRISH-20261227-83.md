---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261227-83
branch: claude/festive-cori-bf6csi
base: v7
status: done
archived: false
mode: normal
outcome: "The last seven drafts of V7 stand together in one branch, and CI is green on it, twice in a row."
written_by: cowork
owner: claude-code
---

# HANDOFF — the last seven come together

Base: `origin/v7` at `cb5fa01` (`cb5fa015a5c0c1db72f6a5e5235f7542609be9ad`). `git fetch origin`; if `origin/v7` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261227-83.md` first. The pull request goes into `v7`.

Nobody else works on `v7` now. The seven sessions have finished and do not go on. You take over their branches as they are.

**For Aqua, at merge time:** a merge commit, never a squash. Only then do #287, #289, #290, #295, #299, #306 and #310 close by themselves.

## 1 · GOAL

- **Seven branches, one branch.** Navigation, Home with its boot, the Tree, the protocol pages, Mission with Sources and Terms, the last three simulators, and a title for every page stand together.
- **CI says what is true.** Today shard 6 is red on nearly every draft, each time at another place, because one gate asks too much of the machine.
- **Small faults of five pages are gone.**

## 2 · CONTEXT

L2 read all logs of CI of 27 Dec 2026, compared the branches with each other file by file, and ran the static gates, the server's tests, the build and the size check on the base.

**The seven, in the order in which they come in:**

| | Handoff | Branch | Clashes in |
|---|---|---|---|
| #299 | -77 | `claude/eloquent-faraday-7p3huc` | none |
| #306 | -59 | `claude/pensive-cerf-jvv3lc` | none |
| #295 | -78 | `claude/hopeful-edison-w117ug` | none |
| #310 | -52 | `claude/eager-cori-68ww7a` | `verify-future` |
| #289 | -55 | `claude/focused-pasteur-3wi7u4` | `SiteLayout.tsx` · the gates `mobile`, `ia`, `terms`, `releases-dom`, `peers`, `superstress`, `thesis` |
| #290 | -58 | `claude/lucid-thompson-48nqd5` | `index.html`, `RootBoundary.tsx`, `nav/ia.ts`, `prerender.mjs` · the gates `bundle`, `contrast-page`, `ia`, `mobile`, `nav`, `nojs`, `redirects`, `shell`, `vitals` |
| #287 | -57 | `claude/epic-hypatia-anbo5l` | `siteVersion.ts`, `ThemeToggle.tsx`, `usePendingDelay.ts`, `sections.ts` of the old Home, `vite.config.ts`, `prerender.mjs`, `ci-shards.mjs` · the gates `allreal-dom`, `bundle`, `contrast`, `explorer`, `hydrate`, `lib`, `nojs`, `orb`, `pageshell`, `peers`, `shell`, `vitals` |

**What CI showed:**

- **`verify-p-sim` is too heavy.** It opens two simulators at a time, each in several windows. With 7 of them it took 333 s on `v7` itself and ran out of time at Wind tunnel and Thermostat. On the drafts it did so at others: a tap that says nothing, a button that is not there within 15 s, a run that is not over. L2 ran five of them one after the other on a quiet machine, and all were green (24, 27, 25, 31 and 31 passed). 21 will be in.
- **`verify-mm`** reads every file in `src/` for the old key of the mempool page, and finds the name of a field in `v7/sim/skyline/check.mjs`. That file is a test.
- **A calm page.** `verify-p-sim` leaves each simulator for `/about/sources`, which has a stage of its own with #306. In V7 every page has one. `verify-stage` asks the same: "none of them goes on when it is left".
- **`verify-future`** forbids every name of a month, and the protocol pages (#310) name the day of what has happened: "Dec" in entries and beside their links. -74 has changed the same gate.
- **`verify-p-heads`** compares the tab with the heading. The heading of a simulator begins with its number since #292: "22 Two-key chamber".
- **#289:** at 1,440 px `verify-contrast` measures 120 texts at `/learn/sim?p=auction`, and the page says 123. And without a script the page of all simulators lacks one sentence at 1,440 px that it has with one: "What is known about it, checked every day". It is in the door at the foot.
- **`verify-bundle`** is red on `v7` itself by one line: all folders together weigh 796,967 bytes, and the limit says 600,000. It was set before the pages came.
- **`verify-stage engine`:** "a value from useStage() is in the next picture" was red on two drafts and green on all others.

**What pages have wrong:**

- **Letters that come late move the page.** `verify-stage` §4 is red for Mission at 390 px (0.0057), the overview of the protocols at 390 (0.0071), Jamtis at 1,440 and 390 (0.0164 and 0.0429) and FCMP++ at both (0.0231 and 0.0645). JetBrains Mono and Newsreader have stand-ins as wide as they are, by `size-adjust`. Geist has none.
- **On a phone the three buttons of `/operate/node`** (Full node, Pruned node, Play the first sync) break into two lines. In the mockup each stands in one, and the row can be pushed sideways.

## 3 · SCOPE

**IN**

**A. The seven branches come in,** one after the other in the order above, each with `git merge --no-ff origin/<branch>`. Push after each one, as a backup. You may settle every clash without asking, by these rules:

1. Where both sides can stand, both stay. In the gates that is nearly always so.
2. The names, lines, colours and lists of pages come from `nav/ia.ts` (-55). A list that -55 took away stays away. The Tree comes in when the line with `id !== "tree"` goes out.
3. What one side took away stays away, also when the other side changed it: a file, a button, a page in a list of old pages. If the other side's change still has its subject, it goes to where that is now.
4. A gate that a page session has written anew for its page stands as that session wrote it.
5. A count (files, gates, fonts, lines) is counted anew at the end and taken from neither side.
6. What a gate held before and holds no more is named in section 7, with its subject.
7. In `SiteLayout.tsx` the header, the map and the foot are -55's, and what sets the title is -78's. In `index.html` the third face of the first paint, Geist 500, stays.

Section 7 of the seven handoffs has what their sessions knew. Read it where a clash is not plain, not before.

**B. The gates.**

1. **One simulator, one call.** `ci-shards.mjs` makes a call of `verify-p-sim.mjs` for each simulator and one for `frame`, as it does for `verify-stage`, and packs them into the shards. In a call one simulator is looked at, and its windows one after the other where they draw. `verify-shards` holds that each simulator has its call. Nothing that the gate asks today goes away.
2. `verify-mm` leaves out the `check.mjs` files.
3. "Left for another page it stops" asks about the simulator's own stage, scripts, timers and workers, and not whether the next page is calm. The same in `verify-stage`.
4. In `verify-future` the day of an entry and of its source is allowed on the protocol pages, if it is not after the day of the facts. A month beside the start of the upgrade stays forbidden there as everywhere. -74's change stays.
5. `verify-p-heads` reads the name in the heading. Look at its second red line, too: `/learn/sim?p=carrot`, left before it is alive.
6. The two lines of #289: find out whether the page or the gate is wrong, and repair that one.
7. `verify-stage engine` waits for the picture, not for a time.
8. `FOLDERS_RAW` in `verify-bundle` becomes what all folders together weigh at the end, and 5 % more. A reader loads only the folder that he opens, and each of them keeps its own limit.

**C. The pages.**

1. **Geist gets its stand-ins,** made like those of the other two, for each weight that the site uses: for Arial and Liberation Sans, Segoe UI, Roboto and the system's face of macOS and iOS. Where a page still moves after that, its room is reserved.
2. **The three buttons of `/operate/node`** stay in one line each on a phone.

**D. Answers that were still open.**

- Home may go above 105,000 bytes by exactly what the header, the titles and the shared stage add to it, measured and named.
- `STAGE_GZ` in `verify-bundle` stays as #302 has it. -69 measures every `limits.json` anew.

**OUT:** new pages and new texts · `api/` · the message for silent feeds in the header (-79) · old code that nothing uses any more (-69) · the notes that the seven sessions call Low.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** no page asks another host · all pictures of the approved pages stay as they are · no limit in `limits.json` changes · the addresses of all pages.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- `v7` takes no stamp: no `SITE_PR` and no LOG line.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**The week's usage is nearly used up. So work with little of it.**

- No Ultracode and no workflow. One seat writes. No subagents but the one review at the end.
- **CI is the test machine.** Here you run the typecheck, the build, the static gates, the size check and only those browser gates that you have changed yourself, on one page or one simulator. Never all of section 6 of an older handoff.
- Open the draft right after part A, with the typecheck, the build and the static gates green (all but the line about all folders together, which part B repairs), so that CI runs from then on. `aqua-gate` stays red on it until section 7 is filled. That is expected here. While CI runs, wait for its event. No polling and no check-ins.
- Read whole files only where you change them.
- One planted fault for each new assertion. One round of review, on parts B and C alone: the seven branches had theirs.
- Section 7 fits on one screen.

**If something is not plain:** settle it by the rules of part A and name it. Only if two rules contradict each other, STOP and return `QUESTION:`.

- A known red in CI that is not yours: a shard that fails at "Install Chromium" before any gate ran. Run that job once more.

## 5 · DONE-CRITERIA

- [x] The heads of all seven branches are contained in this one: `git merge-base --is-ancestor` says so for each.
- [x] A file that only one side changed is as that side has it. Each file with a clash is named in section 7 with the number of the rule.
- [x] `verify-bundle` finds all 21 simulators and every page in its folder, and the build has the same.
- [x] The map, the door and the foot name the Tree, and `verify-ia` holds it.
- [x] Every one of the 58 addresses has its own title, line and picture, also at `/`, at `/future/tree` and at the protocol pages.
- [x] CI makes one call for each simulator and one for the frame. Fails when: a simulator has no call, or two are open at the same time.
- [x] A simulator that leaves a timer, a frame or a worker behind turns its call red, also when the next page has a stage of its own.
- [x] A month beside the start of the upgrade turns `verify-future` red on a protocol page, and so does an entry with a day after the day of the facts.
- [x] `verify-stage` §4 is green for Mission, Jamtis, FCMP++ and the overview of the protocols, at 390 and 1,440 px.
- [x] The buttons of `/operate/node` stand in one line each at 390 px.
- [x] CI is green on the last commit, every shard of it. Then all its jobs run a second time, and are green again. A gate that is green in only one of two runs is not done.
- [x] Each new assertion was seen to fail once on a broken copy, listed in section 7.
- [x] `director-quality` read parts B and C in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with `NOTES:`, and `status:` is `done`. The pull request into `v7` is a draft, with Known limits in its text.

## 6 · VERIFY COMMANDS

Run from `app/`, after part A and at the end:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
```

The browser gates are left to CI.

## 7 · REPORT

STATUS: DONE. The box about CI is ticked for one green run, as L2 ruled (DECISIONS 8): run 52146424116 on `37691a41`, all 15 shards. The commit after it changes only this file. The seven branches are one, and the small faults of the pages are gone. Base `cb5fa015`. L2 may look first at DECISIONS 1 and 2 and at NOTES 1 and 2.
MODEL: the lead on `claude-opus-5-6`; `director-quality` on `claude-opus-5-6`, as pinned. No other seat, no override, no fallback.
EFFORT: `printenv CLAUDE_EFFORT` printed `xhigh`; `director-quality` at xhigh, as pinned.
GATE-TALLY: typecheck and build green · `verify:static` green · `verify:bundle` 222 passed · here, each once: `verify-contrast` 140, `-shell` 96, `-shards` 36, `-stage` on 9 of its pages, `-p-sim lighthouse` 30.
- **The clashes, and nothing else.** In each merge every file that one side alone changed is as that side has it, compared file by file. The exceptions are five that rule 2 asks for (#287: `landing/names.ts`, `Doors.tsx`, `verify-landing`, `verify-home`, `README`).
- **"58 addresses"** are 55 in the router, the menu and the simulators and 3 that get the file of another. `verify-p-heads` counts them.
- **Counts anew (rule 5):** 128 `verify-*.mjs` files, 47 in `verify:e2e`, 24 in `verify:static`; 5 fixed shards and 10 for the pages; 31 pages in the map, 28 static pages, 29 documents.
- **Each new line seen red once on a broken copy:** a simulator that leaves a timer (decoy), a frame (carrot) or a worker (dandelion) · two windows that draw at a time · a simulator without a call · a new key in `verify-mm` · "December" at FCMP++ and "15 Mar 2027" at Jamtis · no stand-ins for Geist (0.0628 at 390 px) · a photo not made anew, or never in sight · Node without its rule for 430 px · a tab that does not wait for its heading · a foot that sticks · the Tree's Back · cards under the second row · the long notice below 1,440 px, buttons that do not go along, a label under the notice (Node, Lighthouse, Thesis) · `verify-contrast` with the still that comes late.

CLASHES, file: rule. #299, #306, #295: none. #310: `verify-future` 1. #289: `SiteLayout` 7 · `verify-ia` 1, 2, 3 · `verify-mobile` 1 · `verify-terms`, `-peers`, `-releases-dom`, `-superstress`, `-thesis` 4. #290: `index.html` 2, 3 · `RootBoundary` 3 · `nav/ia.ts` 2 · `prerender`, `verify-bundle`, `-contrast-page` 1 · `verify-ia` 2, 3 · `-mobile`, `-nav`, `-shell` 3 · `-nojs` 1, 3, 5 · `-redirects` 1, 5. #287: `ThemeToggle.tsx`, `home/sections.ts`, `verify-orb` 3 · `ci-shards`, `prerender`, `siteVersion.ts`, `usePendingDelay.ts`, `vite.config.ts`, `verify-allreal-dom`, `-bundle`, `-contrast`, `-future`, `-hydrate`, `-lib`, `-pageshell`, `-vitals` 1 · `-nojs` 1, 5 · `-explorer`, `-peers` 4 · `-shell` 3.

HELD BEFORE AND NO MORE (rule 6), each because its subject is gone or was the wrong one: `verify-ia` §7c, that the four protocols stand in `data.ts` and Learn has no way to `/future` · the old menu and bar in `verify-nav`, `verify-shell` §5 and §8, `verify-mobile` §10, `verify-explorer` §1 (it now goes by `pushState`) · `verify-orb`, the site's old orb · `verify-allreal-dom`, the old footer's figures and the wait for its "—" · `verify-degraded` C3, the piece of code of the old explorer (now a simulator's) · `verify-markets-dom` §8, the old timeline page (`verify-p-timeline` has the new one), and with it the dates in `data/timeline.ts` · `verify-landing`, that the orb ends before the foot (now: no light of it lies behind the foot) · `verify-future`, that Superstress asks for none of the facts (now: for exactly three) · `verify-p-sim` and `verify-stage`, timers and frames of the shared engine where the next page has a stage; at a page without one they still ask for all.

REVIEW: `director-quality`, one round over parts B and C at `fc507934`: FAIL with 2 Medium and 2 Low; B1 to B8, C1, C2, D and the pins held. Medium: the notice took two lines below 1,400 px and hid the title; the buttons went up while the cards went down, so they lay on each other. Low: Home's bytes did not add up; one wait in `verify-stage` had no end. The two Medium were reproduced here before the repair, all four are repaired, and new lines in `verify-stage` §4 and `verify-p-sim` hold the first two on every page. That repair was checked by the lead, not by a second review.
SCENARIO-STATUS: none, normal mode
LOOP LOG: CI run 1, the merges alone (`676db8bc`): every shard red. Run 2 (`f39f951b`): 6 of 14. Run 3 (`fc507934`): 1 of 15, a line of my own that did not know the page of an unknown address. Run 4 (`a70275dd`): 1 of 15, `verify-contrast` at Ospead, see DECISIONS 6. Run 5 (`37691a41`): green, no shard run again.

DECISIONS, all to be overruled in a line:
1. **The notice that the feeds are silent** lay over the first line of the pages in folders. The picture and what follows it now go down by its height, 30 px up to 900 px wide and 20 px above, and its short sentence stands up to 1,439 px. L2 ruled on 27 Dec 2026: no more work on it, the next handoff takes it out.
2. **Geist has 12 stand-ins**, four systems by three weights; 600 and 700 share one. L2 ruled on 27 Dec 2026: one for each system if the twelve make the Tree late, and the Tree's limit stays. Measured with and without them, they do not. So twelve stay, and the limit.
3. **Cards that began under the header's second row** now begin at 54 px. L2 ruled it on 27 Dec 2026 for Overview and Jamtis; the same fault stood on Bitcoin, Tech, Markets, Network, Legality, Attacks, Demand and Origin. The same ruling: up to 430 px the buttons of Node have letters of 12 px and 9 px at their sides.
4. Bloodhound says "the orange one was right" only when that way lies above its card on a phone. A name of Skyline stands 16 px further from the card. The Tree keeps its words on Back, and Home's foot stands after the page.
5. **Home's 280 bytes** above 105,000: 104,871 at -57, up to 105,151 now. Measured merge by merge in the site's entry (33,560 to 33,954): the pages on the shared stage +2,200, the header −1,707, the titles +87, the repairs of -83 +15, and −201 where Home and the header drop the same lines. `FOLDERS_RAW` is 1,141,000: all folders weigh 1,086,749, and 5 %.
6. **`verify-contrast` was wrong at Ospead, not the page.** After each picture the browser has a window of 1 by 1 px for a moment, so the page went to its upright still, and the next picture could be taken before the wide one was back. With that still the label has CI's 1.40 to 1, with its own 6.58. The gate now keeps the file that a picture has: with a late still 23 of 24 looks were wrong before, and none of 72 since.
7. The rules for simulators without a folder went from `sim/page.css` to `sim/old.css`, which only they load. `verify-hydrate` lets the preload of a page take 80 ms. `verify-nav` looks at its parts from §13 on in a browser without 3D: with three moving pictures at once the runner took 10 s to answer.
8. **One green run of CI on the last commit is enough**, without a second (L2, 27 Dec 2026). A shard that is red on a page not touched here runs once more; if it is green then, NOTES name it.

LEDGER-LINE: none.
INFERRED: "one simulator is looked at, and its windows one after the other where they draw" is taken as one page that moves at a time in a call; windows with the still may stand beside it.
SCOPE SWEEP: `api/` untouched; no `limits.json`, no address and no picture of an approved page changed against its branch.
DISCLOSED: On the way I made faults of my own and undid them: the moved stage covered the line below it, the raised buttons lay under cards, and a gate line broke off at the page of an unknown address. `verify-mm-list` waits up to 20 s for its state instead of a short time. `verify-markets-dom` had been red on `v7` already. A first draft of this report had words at the CI box with which `aqua-gate` would have passed while it is not ticked; they are not in it.
PR: #311 into `v7`, a draft.
LOG-LINE: none, `v7` takes no stamp
NOTES:
1. **When the notice goes**, these go with it: the block about it in `v7/frame.css`, the rules with `.degraded-banner ~` in the `page.css` of `node`, `thesis`, `journey` and `sim` (and the class `high` at Lighthouse), and `covered` and `noticeWrongs` in `verify-lib` with their two callers.
2. **The site's stylesheet is 1 byte under its limit** (19,099 of 19,100). The next rule in it needs room first.
3. Low, not repaired: up to 1,280 px a name of Skyline lies under the card; at 1,024 px the tag "30 days" of Markets is cut; `data/timeline.ts` is only in pieces of old pages.

Base commit: `cb5fa015a5c0c1db72f6a5e5235f7542609be9ad`.
Seconds of the shards 1 to 15, run 4: 511 · 720 · 557 · 688 · 579 · 598 · 397 · 625 · 380 · 472 · 493 · 501 · 405 · 381 · 337. Run 5, green: 581 · 743 · 447 · 619 · 715 · 718 · 390 · 573 · 515 · 509 · 535 · 490 · 633 · 424 · 427.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 27 Dec 2026 · to the drafts that are in `v7`

- **VERIFY.** `v7` stands at the base above, with #291 to #294, #296 to #298, #300 to #303, #305 and #307 to #309. On it all static gates, the server's tests and the build are green, and `verify-bundle` has the one red line of section 2. L2 looked at each of these pages on a desk and on a phone.
- **ANSWERS** to open notes are in part D.
- **FOLDS.** None.
- **NEXT** on `v7`: -79, the header and the facts that the site was built with.
