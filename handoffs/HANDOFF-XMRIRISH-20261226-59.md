---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-59
branch: claude/pensive-cerf-jvv3lc
base: v7
status: done
archived: false
mode: normal
outcome: "Mission, Sources and Terms stand as approved: a meadow with one clover of four leaves, every number of the site hanging on its thread, and a safe with nothing in it."
written_by: cowork
owner: claude-code
---

# HANDOFF — Mission, Sources and Terms

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-59.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Mission, Sources and Terms look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `mission` | Mission | `/about/site` | `about/20-meadow.js`, `21-meadow-page.js` |
| `sources` | Sources | `/about/sources` | `about/10-threads.js`, `11-threads-page.js` |
| `terms` | Terms | `/about/terms` | `about/30-safe.js`, `31-safe-page.js`, `terms.json` |

The old Mission page has an overlay with a clover, a list of all pages and the slot of the operator. The old Sources page has the state of the feeds, what the browser saw in this session, and the release notes. The old Terms page has fourteen clauses. A directory outside reads them every month, and `verify-terms` guards its most important sentence.

**Live, and where from:**

- Mission: how many requests the pages of the site make, by kind, and how many go elsewhere: counted by the gate `verify-origins`, with the day of the count.
- Sources: price, height, payments waiting, hashrate, public nodes and those on Tor, the share of one pool in the last 240 blocks, and an ordinary fee in cents, from the hooks of the site. The fork from `useStanding("fork")`, the newest Monero from `versions`.
- Sources: the state of each feed from `/api/status`. The answer times are measured in the reader's browser on the site's own requests. `What changed lately` from `/api/releases?src=ledger`.
- Sources: the trips of a day are counted at build time from the jobs in `vercel.json`: 2,016 today.
- Terms: nothing.

## 3 · SCOPE

**IN**

**A. The pages,** in `mission`, `sources`, `terms` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. A fixed fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Mission.** The clover of four leaves can be found with the pointer, by touch and with the button, and the find is read out. Two things that the mockup leaves out stay: the operator's slot with its two states, below the ways to support, and the two sentences that say what the site is for, over the promises. The ways to support are today's, character for character. The page counts fourteen font files.
- **The count is real:** `verify-origins` counts by kind on every static address, and the page has the numbers with their day from one small file in its folder. The gate fails when they are off by more than a tenth or anything goes to another address.
- **Sources.** Eight ends of threads, as in the mockup. `Pull the next one` works through all of them. A broken thread says what broke, since when, and what the site shows meanwhile.
- **Terms.** The fourteen clauses stay word for word, in their order, with their numbers and anchors, whole in the static page. The plain sentence before each one comes from the mockup, and the page says that the clause is what counts. The full clauses fold as in the mockup, with `<details>` and no script. Only clause 2 stands open, because the directory may read just what can be seen. The day at the top stays the one of today's page, and `In force from the day V7 opens` is left out: L2 names the day of the launch.

**F. The gates:** `verify-site` follows the new Mission page, `verify-releases-dom` the new Sources page, `verify-terms` the new Terms page without losing a check, `verify-origins` gets the count. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -59. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- One page after the other, with a commit for each, its gate with it.

**For this change.**

- **Port the scenes, do not redraw them.** Shader, geometry and camera are taken over one to one. Never `pow()` of a number below zero.
- **How a page is added:** `app/src/v7/gap/` is the example. `page.tsx` takes in `../frame.css`, `./page.css` and `import.meta.glob("./stills/index.ts", { eager: true })`. In `page.css` everything stands in `@layer page`, and every selector begins with `.p-<id>`. Stills: `npm run build`, `node scripts/take-stills.mjs <id>`, `npm run build`. A `Photo` needs its `aspect-ratio` in the stylesheet before that.
- **From the mockup to the scene:** `u_m` and `u_n` are `a[56]` to `a[63]`, `App.now` is `v.t`, `App.V.proj` is `v.project`, and what a button changes arrives in `set`. A number in the shader that follows from data goes through `a`, because the shader is not built again when the data change. More than 100,000 points are built in slices (`*build`), so that the page answers meanwhile.
- From 769 px on `main` scrolls and not the window.
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#mission`.
- First load, gzip: `/about/site` 98,400, `/about/sources` 98,800 and `/about/terms` 97,600 at most. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-stage` is green for `mission`, `sources`, `terms`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] The numbers on Mission are those that the gate counts, and nothing goes to another address. Fails when: one image is loaded from elsewhere.
- [x] The clover of four leaves is found by pointer, by touch and by keyboard. No other clover answers.
- [x] One job more in a copy of `vercel.json` changes the trips of a day on Sources after a build.
- [x] Each of the eight feeds, made silent one after the other, breaks its own thread and no other.
- [x] Every clause of the terms is in the static page, byte for byte as it is on `origin/v7` today, its anchor leads to it, and it unfolds without a script. Clause 2 can be read without a click. Fails when: one word differs.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/about/site`, `/about/sources`, `/about/sources` with one feed silent, `/about/terms` and `/about/terms#identity`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared every section and state with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the figures, the facts against their sources, and the list of D. Both in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
```

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-mission`, `verify-p-sources`, `verify-site`, `verify-releases-dom`, `verify-terms`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed twice. On 27 December `v7` came into the branch with -54 (`430d9ee`, #288), then `main` with #286 (`a451c2d`), then L2's ruling on the count, and then `v7` once more, with the simulators of -68 (`257b375`, #292). Section 6 is green on that. L2 may want to look first at the three plain sentences under "Where it differs", and at the note on #289.
BASE: `v7` at `257b375` (#292), as L2 ruled. The branch began on `2903663`, on the branch of -54, because that was not in `v7` yet.
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. In both rounds the MODEL line of each return agreed with its pin. No fallback, no other seat, no writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 16 boxes in 1 handoffs, 0 open, 1 left for the PR step, check.sh passed. The one for the PR step asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result.
REVIEW:
- **Round 1,** both in a fresh context, on `ea59584`.
  - `director-quality`: FAIL, eight Medium, none higher. A 200 with nothing in it counted as a good answer · "No good answer from monero.fail" although our server had not asked it · a census of "0 public nodes" with "since 1 Jan 1970" · "public nodes" for nodes that are only listed · "Each entry has its own link", which is not so · `verify-terms` did not read the plain sentences · the plain sentences of clauses 4, 9 and 10 say something else than their clause · clause 4 says "Fourteen font files" since -54, under an unchanged day. The first seven are repaired. The day belongs to L2, see NOTES. Every fixed fact held against its source. In the list of D one loss had no name: how many nodes can be reached. The clauses are those of the old page, word for word. Not checked: the address of the fundraiser, which the network here refuses.
  - `design-reviewer`: REQUEST CHANGES, two Medium, four Low. Two numbers lay on each other in windows that are nearly square · without a list the line about it stood far from its heading. Both are repaired, and with the first a Low one: a name lay on the title. The other three stand in NOTES.
  - Found while repairing: the lowest label could be cut off in a low window, and in a wide and low one two labels lay on each other. Both repaired.
- **Round 2,** both in a fresh context, on `341b84d`, on what had changed since the first.
  - `director-quality`: PASS, seven Low, all in NOTES. Each planted fault that it tried again turned the gate red as listed below. No label lay on another in 7,056 still views, 56 moving ones and 40,000 random layouts.
  - `design-reviewer`: APPROVE, four Low. Three stand in NOTES. The fourth, once in about seventy loads: the fee said STALE although every feed was well, cause unknown.
- **After round 2, seen by no reviewer,** each with its check:
  - That fourth point was a fault of this page, and graver than Low, because an ordinary press could cause it. React begins a drawing over when something more urgent comes in, and each time the site's feed gives the same answer a new time. The page counted while it drew, so one answer that was drawn three times passed for two answers without a fee. Now it counts only what has reached the screen. With a press at the moment of drawing the build of `341b84d` was wrong in 16 of 16 loads, this one in none of 16.
  - What `stale` of `/api/nodes` means (INFERRED), the titles of the changes without the marks that only their makers need, and `verify-releases-dom` finds the version label by its address.
  - `verify-terms` sat on chance in two places, and nothing on the page was wrong. Without scripts at 390 px it could look before the letters had come, and in 8 of 60 loads the text above got a line shorter after the jump. And it wrote the address of a clause into the history by hand, which the site takes for "back": then the place it keeps for that entry wins over the clause, in up to half of the tries. No reader goes that way. Now the gate waits for the letters, presses a real link, and looks twice. 40 of 40 runs with four at once are green, and a real link led to the clause in 240 of 240 presses.
  - The same gate finds the header by the link home in it and wants the clause below it where it stays over the page, and `verify-p-sources` asks for a picture of 870 px instead of a window of 960. Both leaned on the header that #289 replaces.
  - `verify-p-sources` looked at the numbers at once after a change of the window's size. In 3 of 100 looks they had not found their places yet. Now it waits for the next picture: none of 100.
  - What L2 ruled on the count of Mission (DECISIONS), which by its own word needs no new round. The lead looked at the page at 1,440 and 390 px.
BOXES:
- `verify-stage`: 148 passed, on all four pages in folders. Without scripts it finds the still, no canvas and every line that the page has with them, at 1,440 and 390 px. Read once more by hand there: no word hidden that the running page shows, and the table whole.
- A test answer with other values, a silent feed: `verify-p-sources`, §2 and §3.
- Fixed facts: `verify-p-mission` §2 counts three, `verify-p-sources` §1 one, each with day and link. Terms has none.
- The numbers on Mission: `verify-origins` part 3, 650 requests on 27 pages, none elsewhere.
- The clover: `verify-p-mission` §4 and the walks.
- One job more: a real build of a copy says 2,064 trips and has a row more. `verify-p-sources` §5.
- Each feed its own thread: `verify-p-sources` §3, the six ends outside, as L2 ruled.
- Every control by keyboard and touch, read out, reduced motion: the page gates, and the walks with Tab alone, by touch and with reduced motion.
- The list of D, the `verify` skill and both reviews: below.
- The clauses: the source of the old page on `origin/v7` at `257b375` and the new one were compared clause by clause, and the two static pages as well. Thirteen are the same to the letter. The fourteenth is the address alone, and it stands there with its link.
- `git diff --name-only origin/v7...HEAD`: 37 files, all of them this branch's own (SCOPE SWEEP).
- The section 6 commands, on `9855f6c`, each with exit 0: the type check, the build, `verify:static`, `verify:bundle` 75, the 19 in `api/_tests`. Then one after the other `verify-stage` 202, `verify-p-mission` 41, `verify-p-sources` 104, `verify-site` 50, `verify-releases-dom` 23, `verify-terms` 89, `verify-nojs`, `verify-hydrate` 42, `verify-origins`, `verify-cls` 35, `verify-contrast` 150, `verify-mobile` 80. Three lines are skipped, as on `v7`: those of `verify-hydrate` and `verify-contrast` ask about `/learn/sim`, and that of `verify-mobile` cannot fail in this shell, so the same gate measures it in another way.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Quality round 1 of 2 · FAIL · Medium 8, Low 5 · `parts.tsx`: an-empty-answer-counts-as-good · `thread-data.ts`: census-silent-though-not-asked, census-of-nothing, listed-is-not-existing, every-entry-has-a-link · `verify-terms.mjs`: plain-sentences-not-read · `clauses.tsx`: plain-4-9-10-against-their-clause, clause-4-counts-fourteen-under-an-old-day · Low: `thread-data.ts`: claims-never-change-the-count, newest-can-be-a-prerelease, daily-checks-judged-once · `verify-releases-dom.mjs`: cannot-fail · `below.tsx`: counted-once-as-a-first-visit
- Design round 1 of 2 · REQUEST CHANGES · Medium 2, Low 4 · `page.tsx`, `page.css`: two-numbers-on-each-other-in-square-windows, message-far-from-its-heading · Low: `page.css`: pulled-number-out-of-sight-below-1180, name-on-the-title (repaired) · `parts.tsx`: a-dash-read-out-while-waiting · `clauses.tsx`: clause-14's-line-hard-to-follow
- Quality round 2 of 2 · PASS · Medium 0, Low 7 · `verify-p-sources.mjs`: top-edge-not-looked-at, since-when-under-empty-answers-held-by-luck, two-conditions-not-held-one-by-one · `parts.tsx`: unchanged-bitcoin-reads-as-missing, one-sentence-for-two-broken-numbers · this file: raised-limits-not-said, two-slips (all three mended)
- Design round 2 of 2 · APPROVE · Medium 0, Low 4 · `page.tsx`: number-beside-its-drop-in-square-windows, lowest-drops-below-the-picture · `parts.tsx`: healthy-fee-says-STALE (repaired) · `thread-data.ts`: sentence-on-start-dates-hard-to-read
DECISIONS:
- Ruled by L2, 26 December 2026, as a correction to section 2, for the Sources page and for nothing else:
  - `/api/status` knows the configuration only and asks nobody. The page takes the number of nodes from it, and no state.
  - The state of a thread comes from its feed's own answer in this visit. Monero nodes and CoinGecko: the site's hooks. monero.fail: `/api/nodes` (`status`, `sampledAt`). The pools: `/api/feeds?src=blockattr` (`status`, `updatedAt`, `claims`). Our daily checks: the facts (`checkedAt`). GitHub: `/api/feeds?src=codebase` (`status`, `polledAt`).
  - "Since when" is the time of the last good answer. Without one the page says: since you opened this page.
  - The newest Monero comes from `src=codebase`, `releases.mainnet[0]`, not from `versions`, and hangs on GitHub's thread as in the mockup.
  - "Each of the eight feeds" in section 5 means the six ends outside. The fee in cents breaks with the price and with the fee. The lucky guess is a model and never breaks.
- Ruled by L2, 27 December 2026, on the count of Mission, as a correction to section 3:
  - `verify-origins` always asks that no request goes to another address, that each one is of a known kind, that every picture moves, and that the numbers in `requests.json` add up.
  - Whether these numbers, and the number of pages, are those of now it asks only where `GITHUB_BASE_REF` is `main`, or with `--release`. Everywhere else it prints the difference and stays green.
  - The count was taken once more in this merge. After that nobody touches the file until the launch, where L2 has it counted anew.
  - None of this needs a new round of review: the gates, and one look of the lead at 390 and 1,440 px.
- Ruled by L2, 27 December 2026, in place of the line in section 4 on fetching once more: `v7` stands still for this branch at the state that it has, `257b375` (#292). No further merge of `v7` or `main`, and no new run of section 6 because one of them moved. The draft is opened, its CI is waited for, and once it is green it stays as it is. CI and L2 test the merged tree, and L2 says so if something clashes.
- Said by L2, 27 December 2026, about two reds in CI that are not this branch's. A line of `verify-bundle` on `sim/stressnet` or `sim/decoy` is in `v7` itself since #293 and #294, and #302 repairs it for everybody. One step of `verify-contrast`, `390 panels that fail`, is the old Network page and comes and goes. Nobody looks for their cause here, no limit is changed, nothing is merged. Once #302 is in, the draft gets the new `v7` through the button on GitHub, and CI runs again.
- Said by L2 on the same day about the notes below: clause 7, the line over the title and the day of the terms are on L2's list. The meaning of the five badges, and a script that is lost while answers come in, are for -69. `--in-x`, `--in-y` and `--foot` for the new header come with #289.
LEDGER-LINE: none proposed
INFERRED:
- "Off by more than a tenth" (Mission), where it is judged: a kind may also be off by five, because a tenth of two pictures is nothing. The sum has to be within a tenth, and the number of pages the same.
- "The numbers add up" (Mission): five kinds and no other, whole numbers, one document for each page that was opened, none to anybody else, and a day that has come.
- "The ways to support are today's, character for character": their labels and addresses. The words round them are the mockup's.
- **The branch of -54 came in five times before it was in `v7`,** at `a414522`, `e5dc013`, `9fe8a4e`, `7fd4a3a` and `e80761f`, each with `--no-ff` and without a conflict. The handoff speaks of `v7` alone, but `useStanding`, `limits.json` and `verify-stage` were ready there, so no stand-in was ever needed. On 27 December `v7` itself followed with #288 (`430d9ee`), `main` with #286 (`a451c2d`), and `v7` again with #292 (`257b375`), all the same way.
- "Take the stills again if `src/stage` has changed": it had, so all six were taken again on 27 December, in a copy. The same files came out, byte for byte.
- **When an answer counts as too old** (Sources), measured by the time that the answer itself gives: the pools after 30 minutes, GitHub after 3 hours, the census after 24, our daily checks after 36. Each is some of the job's own rounds. Then the number stands on with STALE and its age.
- **What `stale` means in the answer of `/api/nodes`** (Sources). On `v7` our server hands out its own copy for half an hour and calls that `stale`, mostly without having asked anybody. On 26 December the site's own server answered so. Taken for a broken thread, it would say "No good answer from monero.fail" to nearly every reader. #286 (XMRIRISH-20261226-80) repairs that, and came into this branch with `main`: from then on `stale` means that monero.fail did not answer. The page is right with both. A `stale` on a whole list breaks the thread, and only the repaired server calls a list without I2P whole. Both server files were run through an hour with a moved clock, monero.fail up and down. "Every 5 to 30 minutes" and "up to 30 min" hold for both as well.
- **An answer without the number is no good answer** (Sources). The site's feed takes every 200 for one, also a list of blocks with nothing in it, fees without a step, payments that nobody could count, and a price without bitcoin. Here each of these breaks the thread of what is missing. So does a census without a node, without a time, or without its half on Tor.
- **A feed whose first request failed has no value** (Sources), although the site's hooks still say "loading" then. The page says "since you opened this page" and shows a dash.
- **The share of SupportXMR** (Sources) counts a block by the proof on the chain, or else by the pool's own claim. Only then does it agree with the mempool page.
- **The globe of nodes** in the picture of Sources keeps the 464 dots of the mockup. No word on the page counts them.
SCOPE SWEEP: 36 files beside this one. `app/src/v7/mission/` (10), `app/src/v7/sources/` (11), `app/src/v7/terms/` (8), each with its two stills. Gates: `verify-p-mission.mjs` and `verify-p-sources.mjs` are new, `verify-site`, `verify-releases-dom`, `verify-terms` and `verify-origins` follow the new pages, `verify-contrast-page` has one line more (DISCLOSED). Not touched: `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, the shared sheets, `src/data`, `api/`, the old pages.
DISCLOSED:
- One command printed two environment values, `CHROME_PATH` and `PLAYWRIGHT_BROWSERS_PATH`, while I looked for the browser. Both are plain folder names of this machine, no token. The handoff allows only `CLAUDE_EFFORT`.
- One read of the pull requests 146 and 145 asked for their merge fields, too, and was denied by a rule that is there to stop merging. I read day, title and text of 111 and 146 without those fields. Later a second read was denied for the same reason. I did not ask again and looked into the history here.
- The limits of Sources in its own `limits.json` went up with the repairs of the first review: `scriptsRaw` from 35,550 to 37,500 and `cssGz` from 5,300 to 5,400. The scripts had grown by about 2,100 bytes and the stylesheet by about 100, for the labels that give way and for answers that lack their number. The first load stayed under the handoff's figure throughout.
- To see the page on real answers, the preview of this branch was read through the Vercel connector, which makes a link to that one deployment that ends after 23 hours. Nothing else was changed there.
- `app/verify-contrast-page.mjs` belongs to all pages. Its one new line answers a feed that only Sources asks, see "The gates".
PR: #306, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/306. It was opened on `94dfee1`. After it came this line and what L2 said on two known reds (DECISIONS). What CI said stands in its text
LOG-LINE:
- XMRIRISH-20261226-59 · done · v7 — Mission, Sources and Terms as pages of V7: a meadow with one clover of four leaves over the requests of the site, which a gate counts; twelve live numbers, each on a thread to where it comes from, and the thread of a silent feed goes dark and says what broke; an empty safe over the fourteen clauses, word for word as before
NOTES:
- **For the launch: the count on Mission.** `npm run build`, `node verify-origins.mjs --count`, `npm run build`, and `app/src/v7/mission/requests.json` goes into the commit. Until then the gate prints what has moved. The pull request of the release goes into `main`, so there it is red until somebody has counted.
- On L2's list: clause 7 of the terms says of the source code "see section 10". The source code is section 11. It stands so on today's page and was carried over word for word.
- On L2's list: the shell's "DEGRADED" bar lies over the top of `main`. On a phone it covers the first line of the title of every page in a folder. It belongs to `src/layout`, so nothing was done here.
- **For whoever lands second, #289 or this one:** `verify-releases-dom.mjs` and `verify-terms.mjs` clash, because both change them. This branch's side stands whole in both: it finds the version label by its address and the header by its link home, wherever they stand. Both branches were joined in a copy (#289 at `ac9cf5c`, with `--in-x` and `--in-y` at 0 as they come with it), and the gates of these three pages were green there, but for the next point. Of the ten other drafts that were open on 27 December, 04:45 UTC, none clashes with this branch in a file where it does not clash with `v7` itself.
- **For L2 and #289: with the new header the stills of every page in a folder have to be taken again.** It makes the stage at 1,440 by 900 774 px high instead of 811, and the stills have today's shape, 1,600 by 900. So `verify-stage` is red there for all of them, also for the 404 page: 79 to 90 of 100 points of light agree, at least 90 are asked. A reader would see the picture jump a little as it begins to move. Tried in the same copy: 860 instead of 900 for `wide` in `app/scripts/take-stills.mjs`, then the stills of the four pages taken again. All four are green. The simulators of #292 were not in that copy yet.
- `Stage` cannot be told by a page how the reader came to it, so a scene cannot open anything on entry (see "Where it differs").
- For L2: `verify-origins` opens every page and counts, which takes about 50 seconds more than before. With it the slowest shard in CI is close to its limit of 460 seconds.
- For -69: the badges NODE, COINGECKO, NETWORK, SESSION and MODEL had their legend on the old Sources page. The new one explains the ends in plain words and not these five. Whoever takes the old pages out has to look whether a badge is left without its meaning.
- For whoever builds next: `verify-addresses` takes every text in `app/src` that holds `/api/` for an address that a page asks. A list of the server's own jobs trips over it.
- For whoever builds next: a clock that Playwright holds still hands out frames without end, so a page with a moving picture gets slow under it. Only the gate feels that.
- For whoever builds next: a width given in `ch` moves the page when its letters arrive; `em` does not.
- For whoever builds next: an address with an anchor that a gate writes into the history by hand counts as "back" for the site, and the place that it keeps for that entry can win over the anchor. A gate has to press a link.
- For whoever builds next: `verify-hydrate` loads a page twice and compares every word. A figure that the browser measures itself is another one each time, so it may be written down only when somebody can see it.
- **React can miss that a script is lost while feeds answer.** When the script of a part that loads later never came, and answers changed the page meanwhile, 7 of 60 pages kept that part as the file had it, with buttons that do nothing. Sources asks for the script itself now and puts the plain words there: 60 of 60. Every page with a part that loads later and live figures above it can have this.
- **On L2's list, the day of the terms.** Clause 4 says "Fourteen font files" since -54, before it said "Twelve". The page goes on saying "last updated 25 December 2026", because section 3 leaves that day to L2. Whoever sets the day of the launch should count this word as a change of the terms.
- For whoever owns `src/data`: `note()` in `xmrirish-feed.ts` takes the time inside the function that it hands to React, and React may run that more than once. So one answer can get two times. Sources sees through that now, and elsewhere it moves an age by a moment. Taking the time before would end it.
- For whoever owns `src/data`: `note("fees", …)` and `note("blocks", …)` in `xmrirish-feed.ts` count an answer with nothing in it as good. The page sees through that, but only from its own opening on. A reader who comes from another page of the site while no node answers reads the time of arriving as "since".
- Low, from the first review, not repaired as section 4 says:
  - Sources, 901 to 1,179 px wide: the button stands by the card and the numbers below the picture. So the number that was pulled can be out of sight, and the card names its source and not the number.
  - Sources, in the first second: a number that is pulled before its answer has come is read out as a dash, without a word that none has come yet.
  - Terms: "That is the full clause: Contact" under clause 14 is hard to follow. "Contact: this is the whole clause." would be plainer.
  - Sources: the pool's own list hardly ever changes the count of SupportXMR, and yet the number breaks when that list is out. It follows from what L2 ruled.
  - Sources: `releases.mainnet[0]` can also be a first test of a release, or a late one of an older line. As ruled.
  - Sources: whether our daily checks are late is judged once, five seconds after the page has opened.
  - Mission: the count opens each address once, as a first visit. "Everything it asked for" does not say so.
  - `api/nodes.js` compares monero.fail's times as text, which can be wrong round midnight, and calls every answer a part, because monero.fail has no list for I2P. #286 repairs both.
- Low, from the second review, not repaired either:
  - Sources, in very wide windows with reduced motion or without a script: at 2,560 by 940 the names "CoinGecko" and "monero.fail" lie behind the header, at 3,440 by 1,300 "monero.fail". `verify-p-sources` looks whether a label is cut at the bottom and at the sides, not at the top.
  - Sources: if bitcoin's price and its change in 24 hours are the same twice, to the last digit, while the price of XMR moves, the page takes that for an answer without bitcoin. "The same in bitcoin" then stands still, and after the second time says so. Only `src/data` could tell the two apart.
  - Sources: under an end stands one sentence, for its first broken number. When one of its numbers never came and another broke later, it says "You see the last good one" for both.
  - Sources: a reader who leaves the page and comes back while the nodes send empty answers can see the old number without a mark until the second of them.
  - Sources, an older Safari may show dashes in the table, because it does not say how many bytes came. Read in the code, not tried.
  - Sources, with reduced motion in windows that are nearly square (1,180 by 1,124, 1,280 by 1,024, 1,366 by 1,024): "blocks so far" and "payments waiting" stand 58 to 111 px beside their own drop, and that of the payments lies behind the card. At 1,180 the drop of the newest Monero is out of the picture.
  - Sources, at 2,560 by 600: three names of ends lie above the picture.
  - Sources, "A start date without a link to Monero's own site or release is refused.": "We take a start date only with a link to Monero's own site or to the release itself." would be plainer.
  - `verify-p-sources`: three things are true on the page and would not turn it red if they broke, or not each time: "since when" under empty answers · a census without a node, or without a time, when it has the other · that it takes two empty answers and not one.
- Small: if the script of the clauses is lost on the way from another page to `/about/terms#legal`, the page loads anew with all clauses, but stays at its top.

Also give: the base commit · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

### List D · what the old pages say and the new ones do not

**Terms.** The fourteen clauses are the same, word for word, with number, title and text (`verify-terms` §7 holds a fingerprint of each). Outside the clauses the old page had four more things, and the mockup has none of them:

| Old page | Why it is not on the new one |
|---|---|
| "non-profit · educational · non-custodial" over the title | said elsewhere: clauses 8, 1 and 3 |
| "What this site does, what it will never do, and what it does not promise." | left out by the mockup; it announces the clauses and says nothing itself |
| The two paragraphs before clause 1: what the site is, that the terms are short, and that "everything asserted here is enforced by something in the site's public source code" | what the site is stands in clauses 1 and 8. The rest was left out by the mockup, and the last sentence says more than code can hold: no code proves that nobody was ever asked for a name |
| The card at the end: the site "collects nothing, holds nothing, and asks for nothing", and if a claim and the code disagree, the claim is the bug | the first half is the lede ("We hold no money, no names and no logs"). The second was left out by the mockup |

**Mission**

| Old page | Why it is not on the new one |
|---|---|
| "xmr.irish: a non-profit educational system & blockchain explorer", "non-profit · educational · no trackers" | said elsewhere: clauses 1 and 8 of the terms, and here in the second of the two sentences that stayed |
| "Everything this site says about itself, and where to check it." "An argument you can check, built out of live data." "Nothing here reports on you." | left out by the mockup; they announce what follows |
| "There is nothing to buy here, no account to make, no wallet to connect, and nothing that takes custody of anything. It holds no funds and cannot move money." | said elsewhere: clauses 1, 2 and 3 |
| The name "XMR IRISH Fund" | left out by the mockup. Where the money goes is said ("the hosting, the nodes and the work") |
| Why no total is shown: a live one would be a request to somebody else's server, a typed one is wrong the day after | left out by the mockup. That none is shown is said here ("How much has come in is written there") and in clause 3 |
| "The site is on its sixth generation." | wrong from now on: this is the seventh |
| Of the fourth: no build step, how the 22 were counted, polling, lazy loading, an embedded exchange widget, "None of it survives" | left out by the mockup. The 22 pages can be opened through their link |
| Of the fifth: one vocabulary for sources, the fallback for hardened browsers, the page that says where each number comes from | left out by the mockup. That page is Sources |
| The simulators are "the one place invented values are allowed and labelled as such" | said elsewhere: clause 6 |
| Version stamps stopped after v6.1.9, a release goes by the number of its pull request, the label at the top is checked on every build, before v4 the records run out | left out by the mockup |
| "If you use Monero, you already know why this matters … an ethos you cannot check is a slogan." | left out by the mockup; its point is the heading, "Six promises you can check. Each one names what holds it in place." |
| Beacons, tracking pixels, interstitials; that a policy forbids requests elsewhere and a gate checks it from both ends; that repository activity is fetched by the server, too | said elsewhere: clause 4 |
| "Every route is real HTML, generated at build time … never the price of admission." | said elsewhere: clause 5 |
| `scripts/prerender.mjs`, `api/ proxies` and `verify-origins` as what holds a promise | left out by the mockup, which names one thing for each. The count leads to `verify-origins` |
| Caching joins readers into one request; what the browser stores on the reader's own machine | said elsewhere: clause 4 |
| "there is nobody to sell an exception to" | said elsewhere: clause 8 |
| The links to the release notes and to the sources | left out by the mockup; both are in the menu |
| The list of all pages | left out by the mockup; the menu, `⌘K` and `sitemap.xml` have them |
| The clovers that flew over the page as it opened, and the small one that stood in it | left out by the mockup; the meadow has taken their place |

**Sources**

| Old page | Why it is not on the new one |
|---|---|
| "Every figure on this site is attributed to exactly one of five sources. This is the legend.", with the five words NODE, COINGECKO, NETWORK, SESSION and MODEL | left out by the mockup: eight ends with plain names have taken their place. The badges with those words still stand on the old pages, until -69 |
| "read-only · non-custodial" and the paragraph under "What this is": no funds, no accounts, no custody, no wallets, no sign-ups | said elsewhere: clauses 1, 2 and 3 of the terms |
| "Your browser only ever talks to this origin: all live data arrives through same-origin /api/* proxies" | said here in other words ("it speaks to xmr.irish and to nobody else"), and the table names the addresses |
| "every chart is drawn locally with self-hosted Canvas 2D" | left out by the mockup |
| "no trackers, no analytics, and no external fonts or scripts" | said elsewhere: clause 4, and the promises on Mission |
| The badge is no "fake data" warning; no fabricated data is left since v5.0.18 | said elsewhere: Mission (the fifth generation) and clause 6. Here: "It is never a guess." |
| NODE: the fork version and the details of a payment come from nodes, too; polling goes on and recovers by itself | left out by the mockup |
| COINGECKO: the change in 24 hours, the candles | left out by the mockup, which says "the price history" |
| SESSION: the number of confirmations as the example | another example stands in its place, the fee in cents |
| MODEL: "The /simulate simulators" | wrong: they stand at `/learn/sim`. What a model is, is said here |
| NETWORK: the census says "which versions and protocol features they advertise" | wrong: what the site gets from it (`/api/nodes`) has neither |
| NETWORK: how many public nodes can be reached | said elsewhere: `/live/network` ("Reachable nodes"). Here all that monero.fail lists are counted, and the page says so |
| NETWORK: a third party makes it, the site names no hosts of nodes, and NODE and NETWORK are two different things | left out by the mockup, up to "A count, never a map of people." |
| "why one panel is empty": peer data needs a node of our own | said elsewhere: `/live/network`, in that panel |
| "What this deployment answers", left column: the addresses and settings from `/api/status`, and that this is no check of whether a node answers | ruled by L2: the page takes the number of nodes from it and nothing else |
| The same, right column: what this browser has seen of each address | here under each end: the time of its last good answer, or what broke and since when. The table has the time that each address took |
| "active · versioned maintenance" | left out by the mockup |
| "Ordered by ship date, not version number …", "older ones by version" | wrong for this list, which has no versions |
| The notes from v5.0.14 to v5.0.20 | left out by the mockup. What lasts of them is on Mission (the fifth generation) and in clause 5 |
| Once the server has answered: how many changes and how many commits there are, the commits, the whole text of each change | left out by the mockup: the newest six, each with its link, and a link to all |

### Live figures and their feeds

**Terms.** None.

**Mission.** The requests, by kind and in all: `app/src/v7/mission/requests.json`, written by `node verify-origins.mjs --count` with the day. On 27 December 2026: 650 on 27 pages, 262 code and styles, 184 live figures, 172 letters, 27 pages, 5 pictures, none elsewhere. Before the simulators came in it was 630.

**Sources**

| Figure | Where it comes from |
|---|---|
| price, and the same in bitcoin | `/api/coingecko` by the site's feed (`price`, `btcRatio`) |
| blocks so far | `/api/xmr/blocks?limit=100` by the site's feed: the newest height and one, because the first block has the height 0. Not from the tip, which can come from another node |
| payments waiting | `/api/xmr/mempool` by the site's feed |
| mining | `/api/xmr/network` by the site's feed |
| public nodes listed, and those on Tor | `/api/nodes` by `useNodePopulation` (`split`, with monero.fail's own time, `sampledAt`) |
| blocks by SupportXMR in the last 240 | `/api/feeds?src=blockattr`: the rows, and for a row without a name the pool's own list (`claims`) |
| start of FCMP++ | `useStanding("fork")`, its `label` |
| newest Monero | `/api/feeds?src=codebase`, `releases.mainnet[0]` |
| an ordinary fee | the lowest fee of `/api/xmr/fees`, times 1,530 (one coin in, two out, as on the mempool page), times the price |
| how many nodes are asked in turn | `/api/status` |
| the state of each thread, and since when | the answers above, as L2 ruled |
| 2,016 trips a day, by job | the jobs in `vercel.json`, counted by the build |
| how long each address took | the browser's own record of the requests of this page, written down while the table can be seen |
| what changed lately | `/api/releases?src=ledger` by `useReleaseLedger` |

`1 in 16`, a lucky guess, is a model and says MODEL.

### Fixed facts and their sources

**Mission**, in `facts.ts`:
- the fourth generation, 2 May 2026: the last state of the repository before the application came, 22 pages at its root, counted
- the fifth, 16 June 2026: pull request 111, whose text says that every invented figure went
- the sixth, 31 July 2026: pull request 146, whose text says that the 22 pages went and every route became a static page

**Sources**, in `facts.ts`:
- a payment hides its sender among 16 since 13 August 2022: getmonero.org, "Monero will undergo a network upgrade on 13th August, 2022", which names "A ring-size increase from 11 to 16"

**Terms.** None but its own day.

### First load, scenes and stills

| Page | First load before | after | limit | Scene, gzip | Points | Still, wide / tall |
|---|---|---|---|---|---|---|
| `/about/terms` | 98,235 | 96,634 | 97,600 | 2,610 | 228,493 | 87,620 / 43,480 |
| `/about/site` | 99,082 | 97,314 | 98,400 | 2,577 | 256,452 | 88,518 / 43,078 |
| `/about/sources` | 99,730 | 97,482 | 98,800 | 3,887 | 72,194 | 75,568 / 35,844 |

Of Sources, 12,130 bytes come after the first picture: the twelve numbers and all below the stage.

### Where it differs from the mockup, and why

**Terms**
- The door stands open from the first picture and only sways. In the mockup it opens over seven seconds. Here a page begins on its still, in which it stands open, and it would have had to jump shut first.
- Clause 2 stands open, as section 3 asks, and is as tall as five others. So 3 to 6 stand on its left, and from 7 on the pairs are the mockup's. Folded, everything stands as in the mockup.
- Under clause 14 there is one more line, "That is the full clause: Contact", because its title would be missing otherwise.
- Where the mockup says "In force from the day V7 opens", today's day stands.
- Three of the plain sentences are not the mockup's, because their clause says something else. Section 3 takes these sentences from the mockup, so L2 can take each back:
  - Clause 4: "its ID goes **through our server** to a node", not "its ID goes to a node". The clause says that the ID "reaches this site’s server".
  - Clause 9: "**We weigh each one on its merits.** What we don’t have, we can’t hand over.", not "We read each one and answer it." The clause promises no answer.
  - Clause 10: "Break it, **break in**, or hammer it. That is all.", not "Break it, or hammer it. That is all." The clause forbids going round security, too.
- For a reader who hears the page or reads it as bare text, "We know none of these things about you:" stands before the list of eighteen. Without it, that list under "What we know about you" says the opposite.

**Mission**
- The clover of four leaves answers as far as its leaves reach, and its place goes with the wind. The mockup had a circle of 44 px round a point on its stem, up to 60 px beside its head.
- On the still, where nothing can light up, a golden ring shows the find.
- After a find with the pointer the button also says "Hide it again". In the mockup it went on offering "Show me".
- 650 requests, not 624, and fourteen font files. The count and the generations 4 to 6 have their day and their link.
- The two sentences over the promises and the operator's slot are back, as section 3 asks. The buttons of the ways to support have today's labels.

**Sources**
- At 1,179 px and narrower the twelve numbers stand in a grid under the picture. In the mockup two of them lie on each other there, and one goes half under the card: 3,700,124 reads as 700,124. From 1,180 px on they hang in the picture as in the mockup, each kept between the card and the edge. For the same reason the card gets narrower below about 1,350 px.
- **Where two labels would lie on each other, one gives way:** the lower one goes down, or the upper one up where the edge leaves no room below. In a window that is nearly square (1,280 by 1,024) the mockup puts the height of the chain half under the card, where 3,836,451 reads as 451. Here it stands beside the card, and there it lay on "price of one XMR". They go little by little, so nothing jumps while the picture moves, mostly by a few pixels, by 45 at most, and by 63 in a window as low as 2,560 by 600. No number hangs over the lower edge of the picture: in a low window the lowest are held there, while their drops lie below it, up to 79 px at 1,760 by 800 and 118 at 1,920 by 800. The names of the ends begin beside the title.
- A broken thread loses its light in the picture, too. With reduced motion, where only the still shows, the number, the card and the list say it.
- Under each end stands the time of its last good answer, or what broke, since when and what is shown meanwhile. An old number says STALE and its age, the lucky guess says MODEL.
- `xmr.irish, the one door` has dark behind it. Over the light of the ring it was under 4.5 to 1 in Indigo.
- Texts that were not right: "Six public nodes are asked in turn" (the number comes from `/api/status`, in the name of the end), "which version they run" (the census has none), "history every hour" (that of a week is kept for 15 minutes), "public nodes" (it is those that monero.fail lists, answering or not), "At most every 5 minutes" for monero.fail (our server asks it every half hour, and with #286 every 5 minutes, both only while somebody reads), and "Each entry has its own link, and an entry without a source is refused" (14 entries have none; what is refused is a start date without a link).
- Added: for words the server also reads X, getmonero.org and monero.observer. "Six places outside" would leave them out otherwise. And the ring's day with its link under "A model", because "1 in 16" rests on it.
- The dots of a day stand at the minutes at which the jobs really run, not spread evenly over the hour.
- The table has the twelve addresses that this page asks, and says "this page". The mockup had seven, one of which only the Markets page asks.
- The titles of the changes are GitHub's, without the step before them ("U-2 ·") and the number of the handoff after them. So the nine rows that the mockup had by hand come out letter for letter.
- The numbers of the changes lead to GitHub, and a line over the list says when it was read there. Room is kept for the list, so that nothing moves when it comes. Without a list the line stands in the middle of that room, beside the heading.

### The gates

Each fault was planted in a copy of the built site. Each check that is new or was changed has been red at least once this way.

**`verify-p-mission`, new, 41 checks**

| Red are | when |
|---|---|
| words, count, scale and figures of the static file | six of them are changed |
| the count's link, the three days with their links | the count leads elsewhere, a day has no year, a fact has no link |
| the two fields of dots | a dot has a wrong colour, the empty field has dots, a field has no name |
| no other clover answers | others do |
| it answers as far as its leaves | it answers less far |
| found by pointer, by touch, by keyboard, and the button knows | a press does nothing · the button only ever shows · it is out of the way of the Tab key |
| nothing gives it away at first | it is found at the start |
| its light goes on where the page looks | the page looks beside its place |
| one box that is read out, no error | the box is made anew, the page has an error |
| the button puts a ring round it | the ring stands beside the clover |
| every word stays when the script of the lower part is lost | nothing is kept |

**`verify-p-sources`, new, 104 checks**

| Red are | when |
|---|---|
| dashes, names, figures and the one fixed fact of the static file | one figure, one name, one number more and one link are changed |
| the weight of a payment, the times that the server keeps an answer, the rhythms of the jobs | each is another in the source that it is compared with · the table says "30 min" for the census, and its rhythm is "5 to 20 minutes" |
| every word stays when the script for the numbers is lost | nothing is kept |
| all twelve numbers with one answer, and all eleven with another | one keeps the mockup's value · the first block is not counted |
| the words for one, for none and for a block instead of a day · the number of nodes · the price in the three states | they are typed for many · listed nodes are called public nodes |
| all twelve hold with the copy that our server keeps of the census | that copy counts as an old answer |
| `stale` on a whole list breaks the thread of monero.fail, and no other | it counts as good |
| an answer that is drawn over, because the reader presses meanwhile, stays one good answer | answers are counted while they are drawn |
| a fee reads well when it is small and when it is large | a small one reads as nothing |
| the answers of the gate differ in every number | one is alike |
| each of the six ends breaks its own numbers and no other, from the start and later | six numbers hang on one feed too many |
| the card, the list and the words that are read out say what broke, since when and what is shown | what they say is vague · the break is not read out |
| an answer with nothing in it, an old answer | each counts as a good one |
| no node answers our server, from the start and later | nothing in the answer counts as something · a miss is never counted |
| a price without bitcoin, payments that nobody could count, a census without Tor, and one without a node and a time | bitcoin hangs on the price alone · not counted reads as none · each half of the census counts as a whole one |
| the button goes through all twelve | it leaves out every second one |
| no number and no name lies under anything else, at four widths | one lies under something |
| no line lies on another and none is cut, in nine windows, with each of the twelve pulled, with a third line under eleven of them, and in the static page | no label gives way beside the still · the names of the ends lie over the title · a label may hang below the picture · one that gives way may go below it · none goes up where there is no room below |
| nor while the picture moves, and nothing jumps | no label gives way there · each goes the whole way at once · the picture has another height, so that nothing is in the way |
| by keyboard, by touch | the numbers have no place for the Tab key · they are too low for a finger |
| the picture follows, and a broken thread goes dark | the picture hears nothing |
| trips, names, rhythms and grains, in the file and on the running page | the count is typed, a job has no name, grains are missing |
| a job more is a row more | a job of one weekday counts for every day |
| the table: addresses, times, a dash for the failed one, where it was measured, and nothing written while nobody sees it | one address is missing, the times are typed, the failed one has a time · the times are written from the start |
| no error | the console has one |

A real build of a copy with one job more in `vercel.json` (every 30 minutes) says 2,064 trips and has a row more.

**`verify-releases-dom`, follows the new list, 23 checks**

| Red are | when |
|---|---|
| each title without the step before it and the number of its order after it | nothing is taken off |
| title, days, links that tell GitHub nothing | the title is another, a change has no day, a link tells where it comes from |
| the newest six, in the order of the answer, and no commits | they are sorted by day · commits are among them |
| the time over the list is that of the data | it is that of the answer |
| empty, failed and foreign answers, each with its own words, and nothing of a foreign one | an empty one reads as "no changes" · nothing is said · a foreign one is told like none · it is shown |
| the version names a release, wherever it stands, and its link leads to the list | it names a change, or a version of old · it leads to the top of the page |
| 390 px, reduced motion, nothing moves when the list comes | too small and too wide · something moves · no room is kept |
| without a list the line stands beside the heading, at 390 px right below it | it stands at the top of the empty room |

`verify-nav` §3d asks its first half only while the old page stands, since -54: the version in the header leads to the list, the page scrolls there itself, and nothing takes the reader back. The row on the version holds that for the new page. Only the word "hash", which the router's own notes gave as the reason, is asked by nobody now.

Gone with its subject: the counts in the header line and the archive of five · the seam between two ways of counting versions · the commits as a second tier · the scroll box with its cap · the texts of the changes with their marks for a cut · "rev 1" and "Checked … ago", whose place the time over the list has taken · the words "deployment issue" and the address in the notices · the comparison of the header with the newest change, which nothing could turn red: no change of the new list has the number of a release. `verify-releases` (its part 8) holds the header against `handoffs/LOG.md`.

**`verify-site`, follows the new Mission page, 50 checks**

| Red are | when |
|---|---|
| eight sentences in the static file, no canvas in it | they are gone, it has one |
| reduced motion: the still, no canvas, no engine, no scene, every word, nothing moves | the wish is not heard · the still does not load · an endless animation, SMIL and a hidden promise |
| the layout shift | the title breaks anew when the letters come |
| six promises, each with what proves it | five · another connect-src, another Referrer-Policy, twelve fonts, a test and a script that do not exist, `/about/site` not in `verify-origins`, "captcha" in the source |
| the three ways to support, no total, no request elsewhere, their words | another address, a link that tells, "$5,000", a picture from elsewhere, no words |
| the operator's slot | none · a state "maybe", above the ways, a second address in the source · a pending one that is a link, a handle in the source |
| 390 px | too wide, text in a drawing, hidden sections |
| the order, the sentences over the promises | two sections change places, the sentences stand below |
| the ways ask and do not nag | one follows the reader, stands in a dialog, has a number, is bigger · one is a button |

Gone with its subject: §2 to §4, the overlay with its clover (the meadow is judged by `verify-stage` and `verify-p-mission`) · §9, the list of all pages · in §7 the paths of files that the old promises named, for the new ones name six proofs · in §12 support as second and the list as last section, and one way that is bigger than the others, for the mockup has three alike.

**`verify-terms`, 89 checks, none lost**

| Red are | when |
|---|---|
| the clauses are text | a picture stands in a clause, the file has a canvas |
| fourteen fonts | there is one more |
| §7, wording, order, numbers, anchors, plain sentences, the day | one word of clause 9 is another · the plain sentence of clause 2 or 4 says something else |
| §2, no way out in the guarantee, now also in the plain sentence before it | "at this time" stands in it |
| the eleven controls of §7 and the new one of §2 | the check of the wording, of the plain sentences or of the way out is blind |
| §4, the links of the page itself | it has none · one leads to another address |
| §8, without scripts: the anchor, folding | the anchor leads elsewhere · the title is cut by 7 px or stands 20 px too low · a header that stays lies over the title (it is green where the page leaves room for one) · clause 3 stands open · the navigation is pushed up by 2 px, or has no height |
| §9, a link pressed on another page | the anchor leads nowhere · the same four as in §8 · the page goes back to its top a tenth of a second later · it is loaded anew |

One check has another subject: "no picture on the page" is "no picture in the clauses", because the stage has one.

**`verify-contrast-page`, one line more**

It answers `/api/feeds?src=codebase`, which no page asked before. Without the line `verify-contrast` is red at "every feed that a page asks has an answer made for it". The branch of -57 answers the same feed, in the server's whole form. This line stands behind theirs, so theirs counts once both are in `v7`, and this one can go.

**`verify-origins`, part 3 is new**

| Red are | when |
|---|---|
| nothing goes elsewhere | a picture from elsewhere on one page |
| each request is of a known kind, every picture moves | a film on a page, a scene that never comes |
| what the page says adds up | 28 pages opened and 27 documents · a kind is missing · one request to somebody else · a day that has not come |
| the number of pages, each kind and all of them, on the way into `main` and with `--release` | 22 pages and 529 requests stand in the file. The same file is green on the way into `v7` and without a target, and the difference is printed |
| each kind within a tenth, all of them within a tenth | 200 instead of 236 · each is just within, all together are not |

### Verify skill

- `/about/terms`, 1,760, 1,440, 768 and 390, classic: the safe stands open, the moth flies, text and picture as in the mockup, nothing in the console. Indigo and phosphor at 1,440: inks change, the picture stays.
- `/about/terms#custody` and `#legal`, loaded and from another page, 1,440 and 390, with scripts and without: the clause stands at the top and the navigation stays. The first try found that the jump pushed the navigation out of the window at 1,440. Fixed, and in the gate.
- From the command palette: the page opens at its top with all fourteen clauses, back and forward work.
- Reduced motion: the still, no canvas, no engine and no scene fetched.
- Broken on purpose: without the scene's script the still stays. Without the clauses' script on the way from another page, the page loads anew by itself and has all fourteen.
- `/about/site`, 1,760, 1,440 and 768 with the mouse, 390 by touch, classic: the first press on the clover finds it, it lights up golden, the card says so. No side scrolling, nothing in the console. Indigo and phosphor at 1,440, every section: inks and lines change, the picture stays.
- With Tab alone: button, the count's link, the three days, the three ways to support, each with its outline. Then the page begins again.
- From the command palette: the page opens at its top with all five sections. Back and forward work.
- Reduced motion: the still, a ring round the clover once it is found, no engine and no scene fetched.
- Broken on purpose: without the scene's script the still stays and the button shows the ring. Without the script of the lower part the page used to end in the site's error screen. Fixed, and in the gate: every word of the static page stays. Made narrow while it loads: nothing stands out.
- `/about/sources`, with a made-up API: 1,760, 1,440 and 768 with the mouse, 390 by touch, classic, every section; indigo and phosphor at 1,440. The button goes on from number to number, a number itself can be pulled, the card, the light in the picture and the words for a screen reader follow. No side scrolling, nothing in the console.
- `/about/sources` with CoinGecko silent, 1,760, 1,440 and 390. From the start: price, bitcoin and fee show a dash, their drops are dark, the card says "No good answer since you opened this page. A dash until one comes." After a good answer: the three numbers stay, each with STALE, and the card says since when and how old they are. The other nine do not change.
- `/about/sources` after the repairs of the first review, again at 1,760, 1,440, 768 and 390, and at 1,280 by 1,024, where two labels had lain on each other: every number stands free. The line that says why there is no list ("No answer from /api/releases.") stands beside the heading.
- `/about/sources`, the table, 1,760, 1,440 and 390: dashes as long as nobody sees it, then all twelve times at once. The quick ones are new after seven seconds. Also after a long visit elsewhere, when the browser's own record of requests is full, no row stays empty.
- `/about/sources` on the real answers: on 27 December, 01:46 UTC, the twelve addresses were read from the preview of this branch, whose server uses the live store, and the page was opened on them at 1,440, 1,760 and 390. All twelve numbers are those of the answers (3,836,781 blocks, 462 nodes and 184 on Tor, 52 of 240, v0.18.5.5, 1.2 cents …). It showed that real titles carry the numbers of our orders, which no made-up answer had. They are cut now.
- `/about/sources` before the last change of the page went in, 1,760, 1,440 and 390 by touch, still and moving, also on a processor four times slower: the button pressed up to 84 times in the first two and a half seconds, while the answers came. Nothing ever called itself old. Then in through the command palette from `/about/terms`, and the nodes sent a fee list with nothing in it: with the second one the fee alone says STALE, the card and the voice say what broke and since when. With the next good list the mark goes, and "Good answers again from the Monero nodes." is read out.
- `/about/sources` while our server says that monero.fail did not answer it, 1,440, 1,760 and 390: 431 and 178 stay with "STALE, 14 min old", the card and the list say since when, the other ten do not change.
- `/about/terms#identity`, 1,760, 1,440 and 390: clause 2 stands at the top and open. At 390 the navigation scrolls away with the page, as on every page. Clauses 4, 9 and 10 have their new plain sentences, and clause 4 unfolds by mouse and by touch.
- With Tab alone: button, the twelve numbers, the day of the ring, the table, `All of them`, the six changes, each with its outline and in view.
- From the command palette: the page opens at its top with all twelve numbers. Back and forward work. `/about/sources#release-notes` at 390: the list stands at the top.
- Reduced motion: the still, no engine and no scene fetched, every number can be pulled.
- Broken on purpose: without the scene's script the still stays. Without the script for the numbers, typed address or from another page: every word of the static file stays, and the button goes. Made narrow while it loads: nothing stands out.

- **Once more, on the finished ground of -54** (27 December, 03:37 UTC), all five addresses at 1,760, 1,440 and 390, still as described: no error in the console, no side scrolling. `/about/terms#identity`: clause 2 stands open at the top. `/about/sources` with CoinGecko silent: three dashes and "No good answer since you opened this page. A dash until one comes.", after a good answer the last numbers with STALE and since when. The six jobs have their names and rhythms in words at 1,440 and 390.
- After L2's ruling on the count, and again with the simulators in (27 December, 04:43 UTC), `/about/site` at 1,440 and 390, moving: 650 requests, counted 27 December 2026, both fields and the five kinds agree. Nothing in the console, nothing stands out at the side. Of the pages nothing else has changed since the walk above.
- The version label pressed on `/about/terms`, `/about/site` and `/operate/node`, 1,440 and 390, 120 times: it leads to `/about/sources#release-notes`, and after a visit elsewhere Back leads there again. A link to `/about/terms#custody`, pressed on three pages, 240 times: clause 3 stands at the top each time.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
