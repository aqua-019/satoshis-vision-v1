---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261227-83
branch: claude/festive-cori-bf6csi
base: v7
status: in_progress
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

- [ ] The heads of all seven branches are contained in this one: `git merge-base --is-ancestor` says so for each.
- [ ] A file that only one side changed is as that side has it. Each file with a clash is named in section 7 with the number of the rule.
- [ ] `verify-bundle` finds all 21 simulators and every page in its folder, and the build has the same.
- [ ] The map, the door and the foot name the Tree, and `verify-ia` holds it.
- [ ] Every one of the 58 addresses has its own title, line and picture, also at `/`, at `/future/tree` and at the protocol pages.
- [ ] CI makes one call for each simulator and one for the frame. Fails when: a simulator has no call, or two are open at the same time.
- [ ] A simulator that leaves a timer, a frame or a worker behind turns its call red, also when the next page has a stage of its own.
- [ ] A month beside the start of the upgrade turns `verify-future` red on a protocol page, and so does an entry with a day after the day of the facts.
- [ ] `verify-stage` §4 is green for Mission, Jamtis, FCMP++ and the overview of the protocols, at 390 and 1,440 px.
- [ ] The buttons of `/operate/node` stand in one line each at 390 px.
- [ ] CI is green on the last commit, every shard of it. Then all its jobs run a second time, and are green again. A gate that is green in only one of two runs is not done.
- [ ] Each new assertion was seen to fail once on a broken copy, listed in section 7.
- [ ] `director-quality` read parts B and C in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with `NOTES:`, and `status:` is `done`. The pull request into `v7` is a draft, with Known limits in its text.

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
LOG-LINE: none, `v7` takes no stamp
NOTES:

Also give: the base commit · for each clash the file and the rule · the seconds of each shard in both runs of CI.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 27 Dec 2026 · to the drafts that are in `v7`

- **VERIFY.** `v7` stands at the base above, with #291 to #294, #296 to #298, #300 to #303, #305 and #307 to #309. On it all static gates, the server's tests and the build are green, and `verify-bundle` has the one red line of section 2. L2 looked at each of these pages on a desk and on a phone.
- **ANSWERS** to open notes are in part D.
- **FOLDS.** None.
- **NEXT** on `v7`: -79, the header and the facts that the site was built with.
