---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-62
branch: claude/practical-hopper-emhprl
base: v7
status: done
archived: false
mode: normal
outcome: "Network stands as approved: a day of Monero round one dial, block by block, and it goes on while you look."
written_by: cowork
owner: claude-code
---

# HANDOFF — Network

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-62.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for this page. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where the page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Network looks and works as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old page says is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `network` | Network | `/live/network` | `live/10-net.js`, `20-net-page.js`, `02-draw.js` |

The old page has bands, small multiples, a stream of the difficulty, the population of the nodes and a list of blocks. Eight gates look at it. The new one shows the same subjects in the approved form.

**Live, and where from:**

- The day: 720 blocks with time, size, payments and reward from `/api/feeds?src=blockrecord`. What they paid from `src=blockfees`. Who found them from `src=blockattr`, with the claims in it.
- The work behind the blocks since 2014 from `src=chainrecord`, of the last day from the block record.
- Public nodes and those on Tor from `/api/nodes`. The latest blocks, hashrate, difficulty and the node that was read from the hooks of the site.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Network:

- A miner keeps the whole reward up to 300 kB, and pays for more: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- How the size of a block grows with demand: <https://www.getmonero.org/resources/moneropedia/scalability.html>
- 6 Apr 2018, the first new rules against special machines: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- The list of public nodes: <https://monero.fail>


## 3 · SCOPE

**IN**

**A. The page,** in `network` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old page sentence by sentence. What the new one does not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **It goes on.** A new block takes its place on the dial and the oldest one leaves, without the picture starting anew. The three marks (busiest, longest wait, nodes) move with it.
- **Who found it:** proven, claimed and not known have the marks that Aqua ruled on 22 Dec: full, half-filled, empty. A named pool leads to its own page. A block of which nothing is known is never called solo.
- **Fee levels** are the four of the wallet, in the units of the mockup.
- The left rail goes on this page. Its figures are in the page.

**F. The gates:** `verify-bands`, `verify-confirmations`, `verify-nodes-dom`, `verify-tiers-dom`, `verify-stream` and `verify-resilience-dom` follow the new page or go, and so do the rows for this page in `verify-charts`, `verify-chart-legibility` and `verify-chartkit`. What they lose is named with its subject.

**YOURS:** the folder above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name this page and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old page, which stays in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static page can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -62. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- Work in this order, with a commit for each: the page without its picture, the picture, the gate.

**For this change.**

- **Port the scene, do not redraw it.** Shader, geometry and camera are taken over one to one. Never `pow()` of a number below zero.
- **How a page is added:** `app/src/v7/gap/` is the example. `page.tsx` takes in `../frame.css`, `./page.css` and `import.meta.glob("./stills/index.ts", { eager: true })`. In `page.css` everything stands in `@layer page`, and every selector begins with `.p-<id>`. Stills: `npm run build`, `node scripts/take-stills.mjs <id>`, `npm run build`. A `Photo` needs its `aspect-ratio` in the stylesheet before that.
- **From the mockup to the scene:** `u_m` and `u_n` are `a[56]` to `a[63]`, `App.now` is `v.t`, `App.V.proj` is `v.project`, and what a button changes arrives in `set`. A number in the shader that follows from data goes through `a`, because the shader is not built again when the data change. More than 100,000 points are built in slices (`*build`), so that the page answers meanwhile.
- From 769 px on `main` scrolls and not the window.
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#network`.
- First load, gzip: 116,400 at most. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-stage` is green for `network`, and with scripts blocked every word and every table of the page is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] The dial has one mark for every block of the record, at its minute, and a gap of 40 minutes in a test record can be seen as a gap.
- [x] A new block in the test feed moves the dial, the three marks, the list and the counts together, once, and nothing jumps that is being read.
- [x] The shares of the pools add up to the number of blocks, each with its mark, and the unknown ones are drawn at their full size.
- [x] `Since 2014` and `Last 24 hours`, and the three views of the day, each show the feed's own values, checked at five points.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old page.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/live/network`, the same after a new block, with the block record silent, and with every feed silent, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-network`, the gates of F, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE, but for the last box: it asks for a green CI on the commit that holds this report. The pull request carries that result.
MODEL: the lead for the page, its picture and its gate. Three readers for the old page and the shared gates, on the lead's model. `director-quality` and `design-reviewer` as the judges, each on the model pinned for its seat in CLAUDE.md's lineup. No fallback, no second writing worker.
EFFORT: the two judges as pinned, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open, the last one. In the eleventh one gate of F is red by hand, `verify-chart-legibility`, on L2's order, see DECISIONS.
REVIEW: both seats in a fresh context, two rounds each, and neither wrote any of it.
- `director-quality`, round 1, on `4ed13bb`: CHANGES NEEDED, 4 Medium, 11 Low. The figures and the facts were right with the day as it was. Medium: a block that nobody had looked at yet, or whose claims could not be read, was called one without a claim; “A part of the list was missing” would have stood there every day; old fees were called the last 240 blocks'; the report named the wrong subject for `verify-failure`, and nothing asked for the right one.
- `design-reviewer`, round 1, on `4ed13bb`: CHANGES NEEDED, 3 Medium, 5 Low. Medium: the plates behind two labels in Room to grow hid the newest blocks over the free limit; every new block was read out in “The work behind every block”; “Last 24 hours” showed four hours without a word when the record was silent.
- Round 2, on `6d2af0e`, only on what had changed: both APPROVED, and nothing of Medium or higher is left. `director-quality` held the state against the server's real answers and all 74 names of the gate against the logs of the broken copies. `design-reviewer` found the three points gone at 390, 1,440 and 1,760 px. What they rated Low stands in NOTES. One of it I repaired, see DISCLOSED.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Quality round 1 of 2 · CHANGES NEEDED · Medium 4, Low 11 · `names.ts`: not-looked-at-is-no-claim · `page.tsx`: a-part-is-always-missing, old-fees-are-the-last · this file: wrong-subject-of-a-gate · all FIXED in `f067c0c`
- Design round 1 of 2 · CHANGES NEEDED · Medium 3, Low 5 · `page.css`: plates-hide-blocks · `page.tsx`: each-block-read-out, short-day-unsaid · all FIXED in `f067c0c`
- Quality round 2 of 2 · APPROVED · Medium 0, Low 5 · `page.css`: a-box-takes-the-taps, older than the change, FIXED
- Design round 2 of 2 · APPROVED · Medium 0, Low 7, two of them for the phone
DECISIONS:
- **L2, 27 Dec 2026, through Aqua:** `app/verify-chart-legibility.mjs` goes back to what `v7` has, in a commit of its own, `879d70f`. Five branches would collide in its list of routes, no shard runs it, and -69 removes it. Limits: this one file, and nothing else changes with it. Its row for this page is back, so two of its lines are red when somebody runs it by hand, see section 6.
- **L2, 27 Dec 2026, through Aqua:** the base of this branch is `v7` as it is in it now, at `430d9ee` (#288). What goes into `v7` or `main` after that is not brought in, and section 6 is not run again for it. That replaces the line of section 4 on fetching once more before the draft. Limits: until the draft is green, and from then on it stays as it is. L2 tests the state with everything in it, and says so if something clashes.
LEDGER-LINE: none proposed
INFERRED:
- **A day** is the newest 720 blocks of the record and the list together. A turn of the dial is 24 hours, or longer when they took longer.
- **“Together, once”:** everything that a new block changes changes in one step of the page. What its feeds bring later, the fees and the finder, comes with the block when the record has it first, and in one second step when the list has it first.
- **The three marks:** the busiest block's and the longest wait's go with their blocks. The one at the nodes has no block to go with. It hangs on the nearest light, as in the mockup.
- **The dates of 2016 and 2019** have no link of their own in section 2. They stand in the table that it names for 6 Apr 2018, so they ship.
- **The gates in F “follow or go”:** -54 lets them pass over a page that has a folder, so none had to be rewritten. To delete those that only read the old page takes `ci-shards.mjs` and `package.json`, which are not mine. That belongs to -69.
SCOPE SWEEP: `git diff --name-only origin/v7...HEAD` names 24 files. 19 are this handoff's: the 16 of `app/src/v7/network/`, `app/verify-p-network.mjs`, `app/verify-chartkit.mjs`, named in F, and this file. The other five are #286 and came with `main`: `api/nodes.js`, `api/_tests/verify-nodes.mjs`, handoff -80, `handoffs/LOG.md`, and `app/src/data/siteVersion.ts`. The first four are as `main` has them, and in the last one only the number of `SITE_PR` moved. Nothing in OUT was touched by me.
DISCLOSED:
- **Handoff 54's branch was merged into this one four times** before it was in `v7`, at `a414522`, `9fe8a4e`, `39a44c4` and `e80761f`, to have its hook, its limits and its gates. None had a conflict.
- **`main` had moved,** so it came in as well, as section 4 asks: `a451c2d` with #286, which has the count of the public nodes ask its source again. That is why its five files stand in the diff against `v7`. Nothing of this page had to follow it.
- **`useStanding` was a stand-in of mine** until `b7a3629`.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Faults of my own gate, found on the way and closed:** it judged before the last feed had answered, so one planted fault slipped through; it moved the clock while an answer was still on its way; it did not see that something round the page could be scrolled.
- **One correction of mine was wrong at first:** it counted every block without a claim as one that nobody had looked at. The gate caught it before it was in the tree.
- **After the second round two things changed, without a third.** Between 580 and 900 px the box round the nodes took the taps for the link to `monero.fail`. That is rated Low, but section 5 wants every control to work by touch, so the box takes none now, as the judge proposed. The new check was red without that line. And a helper in `reads.ts` has another name: `verify-addresses` reads the addresses in `app/src` by the name of what they are given to, and it took this one for others of the same name.
- **With the last state of -54 a card without its place looks another way,** and no judge has seen that here. The ground used to fade it, and this page had a rule against that. Now the ground turns it grey, so the rule went (`ba735c2`). That happens when a feed is silent from the start. Its lines have 5.5 to 1 or more at 1,440 and 390 px in all three colours.
- **Beyond Medium, two things were repaired in the first round,** because the line beside them changed: 720 blocks in less than 20 hours were called a short day, and a link that was pressed with the mouse held its list still.
- **The contrast of the letters over the picture** was first measured without the light that goes round behind them. The gate asks for it at 1,440 px. At 390 and 1,760 px I measured it by hand: 5.1 and 5.4 to 1 at least.
- **One shared gate has another comment:** `verify-chartkit`. `verify-chart-legibility` had a line less until L2 had it put back.
- **Two parts of a gate had gone without a word.** `verify-resilience-dom` A and B look for the placeholders of the old page and pass when there are none. I found that only on the merged tree, after both reviews, and then compared what CI's 31 browser gates that go to this address say about the old page and about the new one, line by line. The last table has the result.
- **Chromium 148,** which CI has, was downloaded into the scratch folder. The container's own browser is another one, and the page was not tried in it.
PR: a draft into `v7`, opened after this commit. The next one has its number.
LOG-LINE:
- XMRIRISH-20261226-62 · done · v7 — Network is a page of V7: a day of Monero round one dial, 720 blocks where the clock put them with a grain for each payment, and it goes on with every new block. Under it the waits against pure chance, the room up to the two limits, who found the last 240 blocks with a full, a half or an empty mark, the difficulty since 2014, what a payment costs, the public nodes, the latest blocks and the node that is read. Every figure comes from its feed or is an em-dash, and an old one says from when it is. Four fixed facts, each with its day and its link. `verify-p-network` has 75 checks, and every one was red once.
NOTES: for L2 and the next handoffs. The first two are about the ground and the new shell. The others are Low, and none of them is repaired.
1. **`useStanding` puts the copy of every part into the first load of a page that asks for one.** This page needs `fork`, 0.6 kB gzip, and carries 3.2, most of it `protocols`. When the facts file has `versions` and `sizes`, or longer texts, the first load of this page goes over its limit, although nothing of it has changed: 116,341 of 116,400 today. A copy for each part in `standing.ts` would give 2.5 kB back to every such page.
2. **When -54 and -55 come together, three lines are missing.** On a trial merge of #289 at `695406e` into this branch, outside the repo, every page in a folder could be pushed sideways, by 22 px at 1,440 and 12 on a phone, the 404 page as well as this one: the new foot takes back an inset that `.main--page` does not have. `--in-x: 0px; --in-y: 0px;` in that rule of `frame.css` closes it. `--foot: 0px` gives the stage the height of the window. And `app/probe/main.tsx` has to import `styles-nav.css`, else `verify-stage engine` ends with a timeout. With the three, `verify-p-network` (75), `verify-stage network` (29) and `engine` (40) are green, and the page looks right in the new shell at 1,440 and 390 px. On a phone the room for the bar stands under the foot twice then.
3. **For -69:** `verify-bands` and `verify-confirmations` hold files of the old page, and `verify-nodes-dom`, `verify-stream` and `verify-failure` have nothing left to ask. They go with the old page. One thing goes that nobody else asks: `verify-tiers-dom` E, a list that never has the newest block costs one pull a check and marks no feed. That is the site's polling and not this page's.
4. **For the server, `api/nodes.js`:** it does not look at the network of a node, and monero.fail's list has all of them. 18 of the 421 that answered stood near the heights 3,160,000 and 2,280,900 and are probably test networks (not checked), and they count among the 463. The list never has a part for I2P either: by its own code it puts every node that is not on Tor under `clear`. So a node on I2P counts as one on the open internet, and the 0 for I2P that the server gives is not a count. This page shows I2P only when there is one.
5. **The foot of the site counts blocks and calls it the height:** it is one more than the page's newest block. That goes with -55.
6. **When every feed is silent from the start,** the site's banner speaks of the last good value while the page has only dashes.
7. **The site's banner lies over the page,** on every page and on purpose, so that nothing moves when it comes. Here it covers 4 px of the upper mark at 1,440 px, and at 390 px, where it has five lines, the first line and a half of the headline. The card at the end of the page touches the bar at the foot. Both go with -55: on a phone its banner has one line, and its door stands under the card.
8. **For the phone (7.1):** the last line of the lede stands over columns of grains at 390 px. Its letters have 5.1 to 1 against the mean of what is behind them, and less against a single bright grain. The buttons are 34 px high, links in a line 16 to 21, and the table of the blocks is pushed sideways. Under the four columns of the fees the names stand two by two, so “Normal” is under the second column. A press on “Since 2014” moves both buttons by 49 px, because the two sentences differ in length.
9. **When the first answers come, the sections under the dial grow,** by 22 to 82 px at 1,440 px, and on a phone the list of the pools goes from 172 to 605 px. The browser holds the place of a reader who has gone down already. At 390 px it does not for one who reads “The work behind every block”: that moves by 432 px, once. A browser that cannot hold the place moves more. The old page moved by up to 355 and 779 px, this one by 82 and 602. No judge has seen this, and the rating is mine. Room for the usual number of pools and lines would close it.
10. **From 768 to 1,200 px** the word at the line of 2018 crosses the line of 2019, as in the mockup, and between 640 and 900 px the glow round the nodes ends at the edge of its drawing.
11. **At 900 px and below** the list of the pools comes before its heading for the Tab key, because it stands on the left at the desk.
12. **Without a script** both rows of buttons are there and do nothing.
13. **The outline of a block's number** in the table is cut off on the left by the box that scrolls.
14. **“Last 0 hours”** stands over Room to grow when the record is silent and the list has only blocks of the last half hour.
15. **The lines about ASICs and RandomX** stay under the last 24 hours, and “One grain is one payment” stays when there is no payment.
16. **`si` writes “1000.0 G”** just below 1 T.
17. **After a gap of 50 minutes** the colours by age change in one picture and not slowly.
18. **In Size and Waiting time** a block with a single grain stands at half its height. The mockup's formula does that.
19. **The average payment is counted in bytes of size.** Monero charges by weight, which was about 5 % more in the pool of that evening. The record holds only the size.
20. **Two links are short of their fact:** the one for the first 300 kB says “from v5”, and the day of version 5 is in the list of upgrades. That list has 6 Apr 2018 and does not name ASICs.
21. **“Most nodes never show up on such a list”** is the mockup's sentence and has no source. “The block itself shows it” is approved, and for P2Pool it takes the key that its observers publish. “From one node at a time” leaves out that a few questions go to several.
22. **What `verify-p-network` does not see:** a wrong date or a wrong link of a fact, the words of Proven and Claimed changed over, a block's number that opens its neighbour, the violet of the nodes behind Tor without motion, and a time that is local and says UTC.
23. **The approved colours of the pools are too close for some eyes:** green and yellow, and two pale ones. Every row has its name in letters, so none hangs on the colour.
24. **There is no reading under the pointer,** as in the mockup.
25. **The narrow still has 43,278 of its 45,000 bytes.** A picture with more light would not fit.
26. **`verify-stage` measures the light of a live picture without its data.** With a day in it, only the page's own gate looks.
27. **What is read out after a press stays in the page.** A screen reader that goes line by line meets the sentence about the difficulty twice, the second time with the figure from the press.
28. **“Not looked at yet: 4.”** does not say that the 4 are among the “Not known”, it wraps at 1,440 px, and at 0 it could go. When the last such row leaves the table, its columns move by up to 40 px.
29. **With several new blocks just over 300 kB** their grains cover the “kB” of “free up to here, 300 kB”. The mockup stacks them the same way.
30. **When both feeds of the blocks are out and the names are there,** the list of pools says “Not read yet.”, though it is the blocks that are missing.
31. **One planted fault turns the gate red only as “did not finish”:** a mark on the ring for a block that nobody has looked at. The log does not say what is wrong.
32. **For the Mempool page:** a block that the pools' lists have not answered for yet is called one that no pool has a claim to, or P2Pool's by its form. This page says “Not looked at yet”.

### The base and the weights

The base commit is `2903663f`, and since then -54's branch was merged into this one with `--no-ff`: at `a414522`, at `9fe8a4e`, at `39a44c4`, and at `e80761f`. On 27 Dec 2026 `v7` came in at `430d9ee`, which has -54 (#288), and `main` at `a451c2d`.

| | Before | Now | Limit |
|---|---|---|---|
| First load of `/live/network`, gzip | 117,187 | 116,341 | 116,400 |
| Scripts of the page | – | 48,947 | 50,200 |
| Stylesheet of the page, gzip | – | 5,177 | 5,600 |
| Scene, gzip, fetched after the first load | – | 3,953 | 4,400 |
| Still, wide and narrow | – | 70,806 and 43,278 bytes | 90,000 and 45,000 |

### Section 6

Run on the merged tree, `ab59929`, with `v7` and `main` in it, in Chromium 148. Every command exited 0.

- `typecheck`, `build`, `verify:static`, `verify:bundle` (59 checks), and the 19 files of `api/_tests/`.
- `verify-stage` 94 checks, `verify-contrast` 163, `verify-mobile` 80, `verify-p-network` 75, `verify-chart-legibility` 74, `verify-bands` 52, `verify-hydrate` 44, `verify-cls` 33, `verify-chartkit` 33, `verify-resilience-dom` 12. `verify-charts`, `verify-confirmations`, `verify-tiers-dom`, `verify-nojs` and `verify-origins` pass as well.
- `verify-nodes-dom` and `verify-stream` pass by asking nothing: the page they look at has a folder.

After that came L2's order, `879d70f`, which changes one gate and no file of the site. On that commit `typecheck`, `build`, `verify:static` and `verify:bundle` exited 0 once more, and so did the other 20 of CI's 31 browser gates that go to this address, `verify-perf` among them.

`verify-chart-legibility` is red by hand since then, 80 checks and 2 failures: at 390 and at 1,440 px it wants a chart in SVG on this page.

### Every live figure and its feed

| Where | What | Feed |
|---|---|---|
| The dial, the lede, the middle, the busiest one, the longest wait | Blocks, payments, height, time, waits | `/api/feeds?src=blockrecord`, with the newest blocks of `/api/xmr/blocks` on top |
| Around it, Nodes that open their door | Public nodes, on the open internet, behind Tor, answered, did not, the time of the list | `/api/nodes` |
| Hashrate, Difficulty, Payments ever, The chain | The hashrate is the difficulty divided by 120 s | `/api/xmr/network` |
| Waiting now | Payments and their size | `/api/xmr/mempool` |
| Next upgrade | Its date or “No date set”. Its name, FCMP++, is typed | `/api/feeds?src=upgrade&part=fork`, through `useStanding` |
| Two minutes is an average | Average, middle one, under a minute, ten minutes or more, one grain for each block | As the dial. The line of pure chance is worked out and says MODEL |
| Room to grow | Each block at its size and minute | As the dial. The two limits: `/api/xmr/network` |
| Who found the last 240 | Pool, count, proven or claimed or not known, and how many nobody has looked at yet | `/api/feeds?src=blockattr`, matched to the blocks of the dial. The pools' own lists are a part of that answer that can be silent alone |
| The work behind every block | Since 2014 | `/api/feeds?src=chainrecord`, and the newest block of the dial at its end |
| | Last 24 hours | As the dial |
| What a payment costs | Average size, how many paid which level | `/api/feeds?src=blockfees` |
| | The four levels | `/api/xmr/fees`, or `/api/xmr/network`, or else the record's own |
| | Price and its time | `/api/coingecko` |
| The latest blocks | All of the row, and the finder | As the dial, the hash from `/api/xmr/blocks`, the finder from `src=blockattr` |
| The node this page reads | All rows | `/api/xmr/network` |

### The fixed facts and their sources

All four were read again at their source on 26 Dec 2026.

| On the page | Link |
|---|---|
| The target is two minutes since 22 Mar 2016 | Monero's list of upgrades, version 2 |
| The first 300 kB are free since 15 Apr 2017 | `cryptonote_config.h`, `CRYPTONOTE_BLOCK_GRANTED_FULL_REWARD_ZONE_V5`, and version 5 in the list of upgrades |
| 6 Apr 2018, first new rules against ASICs | Monero's list of upgrades, version 7 |
| 30 Nov 2019, RandomX | Monero's list of upgrades, version 12 |

How a block grows with demand leads to Moneropedia, and the list of nodes to monero.fail. The two dates of 2016 and 2019 have no link of their own in section 2. They stand in the same table that section 2 names for 6 Apr 2018, so they ship.

Not shipped: the 1,533 bytes that the mockup takes for a payment. No source names them. The page takes the average payment of the last 240 blocks and says so.

### The list of D: what the old page says and the new one does not

All statements of the old page were read one by one, in `NetworkPage.tsx`, `pages/network/`, `NetRail.tsx` and the parts that they show. What is missing in this list, the new page says as well, often in other words.

| The old page | Why not any more |
|---|---|
| **The head** | |
| “xmr.irish / Live / Network / Chain telemetry” | Left out by the mockup. The header marks Live |
| “Network telemetry”, “Network — the numbers.” | The mockup has its own title |
| “Pools, blocks, hashrate, difficulty, fees, fork readiness.” | Wrong: it named no pool and measured no readiness |
| “The raw telemetry for the chain you trust.” | Wrong: the hashrate was worked out, the waits were filtered, and the nodes are somebody else's list |
| The light that pulses before “Block target 2:00” and before the height | Wrong: it pulsed also while no node answered |
| “NODE live node telemetry”, “NETWORK public node population”, and at each panel NODE or NETWORK with “loading”, “stale”, “unavailable” | Left out by the mockup as labels. The new page says it in words where it matters: “as of 14:08 UTC”, “Not read yet.”, “Our own record does not answer right now.”, “List: monero.fail”. NETWORK was wrong: that list is not the network |
| “in band”, “above band”, “outside band”, and every sentence about a band, its σ, its window and its samples | Left out by the mockup, which has no bands. Partly wrong as well: “above band” also stood for a value below it, and a single wait was judged although the same page says that this cannot be done |
| LIVE, STALE · reconnecting, CONNECTING, NO NODE RESPONSE, OFFLINE and their explanations | Said elsewhere: in the site's foot on every page, and in the banner under the header. Until -55 in the header as well |
| “UPDATED 14:03:22” | Wrong: it was UTC and did not say so. An old figure now says itself from when it is |
| “Block height”, also as “Chain tip” and in the rail | Wrong: it was the number of blocks, one more than the height of the newest block. The new page shows the newest block |
| “live” under two figures | Wrong: typed, it stood beside an em-dash too |
| “adj every 720” | Wrong: the difficulty changes with every block, and 720 blocks is how far it looks back |
| “FCMP++ no date set”, typed | Now from the facts file |
| “0 samples”, “last 0 blocks” before the first answer | Wrong: a nought where nothing had been read |
| **At every panel** | |
| “UPD 12s”, “last response”, “this endpoint has not answered yet”, “last-good values”, “· checking”, “STALE” across a drawing, “waiting for data” | Left out by the mockup. See “as of” above |
| “This panel failed to render its data from …”, “The rest of the page is unaffected.”, “Retry”, “attempt 2” | The mockup has no panels, so there is no boundary for each. “Retry” was wrong: nothing was asked again |
| “Node answered with zero blocks in range”, at six places | Wrong: it stood there exactly when no node had answered |
| “/api/… not answering — no … to chart” at each drawing | Said in words: “Our own record does not answer right now.” |
| Names and values under the pointer | Left out by the mockup. They were there for the mouse only |
| **Hashrate, difficulty, what waits** | |
| “Network hashrate is not measured — no node can observe it. It is derived as difficulty ÷ 120 s …” | Shorter: “worked out, not measured”. The mockup leaves the sum out |
| “Node reported no hashrate for this sample” | Could never be shown |
| The curves of this visit for hashrate, waiting payments and price, “N samples”, ▲ and ▼ in percent | Left out by the mockup. The percentages did not say over what time |
| “Δ 812.73G” | Wrong: Δ is a change, and this was the difficulty itself |
| “Difficulty · last 14 blocks”, “Difficulty is the retarget controller's output; the cadence strip below is the process it controls.” | Left out by the mockup |
| The links to the simulators Thermostat, Metronome and Skyline | Said elsewhere: on the page of the simulators, which has all three |
| “Difficulty · streaming · 24 h”, “streamed”, “seeded history + chain tier”, “chain tier only — seed unavailable”, “The line above is current.” | Wrong: nothing streamed. It was every third block of the day and the last hundred, asked for once, and the last two also stood there while that was still being read |
| “The window and its label come from the endpoint's own envelope …”, “N headers carried no usable timestamp and were dropped …” | Left out by the mockup |
| “Depth is mempool bytes ÷ the node's own dynamic block weight limit. The divisor is node-reported, not assumed. Right now: 0.02 blocks deep” | Left out by the mockup. The Mempool page shows the next block and how full it gets |
| “Under 1 block clears next block; over 3 the backlog outlives several.” | Wrong: above half of the limit a bigger block costs the miner a part of the reward |
| “13.3 KB”, “293.0 KB”, “585.9 KB” | Wrong: these counted 1,024 bytes, beside a column that counted 1,000. Now all count 1,000 |
| “Block fullness · last 14 blocks”, “cap ≈ 600 KB”, “older”, “newer” | Room to grow has every block of the day between the two limits |
| **How long the blocks took** | |
| “Block cadence · last N intervals”, “mean 118s”, “μ 118s”, “95 intervals”, “filtered to 5–1800 s” | Wrong: waits under 5 s were left out, which lifts the average of a healthy chain to about 125 s, and only one place said so. The new page leaves none out |
| The strip “slow ↑ · target 120s · ↓ fast” | Left out by the mockup. The dial shows every wait under Waiting time |
| “The strip itself carries no health band on purpose — a single interval cannot be judged against a target.”, “block arrivals are Poisson” | Shorter: “Finding a block is luck, so the waits scatter.” |
| “count · seconds” | Wrong: from 120 s on the axis counted minutes |
| “Block production · 30.1 blocks/h” | Left out by the mockup. The average wait says the same |
| “Small multiples · 6 series” and their sentences | Left out by the mockup |
| **Fees** | |
| “Fee histogram” of the waiting payments, “median ~20,000 pcn/B”, “Over 8 mempool tx”, “low”, “high” | Left out by the mockup, which shows what was paid in the last 240 blocks. What waits stands on the Mempool page with its fees. With fewer than four payments each count was drawn eight times |
| “/api/xmr/fees not answering — no fee data to bucket” | Wrong: the bars did not come from there |
| “Mempool reachable — no size samples recorded yet”, “Mempool answered with no fee-paying transactions” | The page has neither drawing. An empty pool is “0 payments” |
| The four levels in “pcn/B” and in “XMR/kB” | The same levels in the unit of the mockup, nXMR a byte |
| **Pools** | |
| “unattributed”, “100%”, “14/14 recent blocks report pool "Unknown"”, “Pool Unknown” | Wrong: the server typed that on every row |
| “Coinbase outputs are one-time stealth addresses — pools can't be matched on-chain”, and the three sentences behind “why ⓘ” | Wrong by now: a pool that publishes its view key proves its blocks, and others list them |
| **Nodes** | |
| “Node sync · height, velocity, census”, “your node slots in beside”, “NETWORK · public node census” | Wrong: no node's sync was shown, no reader's node can be put there, and two of the five rows came from the node that is read |
| “Nodes agreeing on tip · within 2 blocks 98.32402234636871%” | Wrong: not rounded, and measured against the most common height of the list, not against the tip above it |
| “Height agreement”, “mode”, “Lagging set”, “clusters”, “worst … behind”, “Availability · rolling checks” | Left out by the mockup |
| “Tor and I2P have no location — monero.fail returns hosts, not coordinates.” | Left out by the mockup: there is no map |
| “/api/nodes did not answer” with its reasons, “monero.fail did not answer”, “try again” | Shorter: “The list does not answer right now.” The page asks again by itself. The second was wrong for two of its reasons, when the list had answered |
| “Daemon —” | A restricted node sends no version. The row is there as soon as one does |
| “syncing” | Could never be shown |
| “Alt blocks 0” | Wrong: a restricted node always says 0. Now “this node does not say” |
| “DB size 311.4 GB” without a word | It stays, with “rounded up”: a restricted node rounds up to 5 GiB |
| “Your node · peer telemetry”, “Soon”, “peer telemetry paused”, “Peer topology …”, “The public node cascade …” | Shorter: “The site's own node, with its peers and its own view of the network, comes with V8.” |
| The bar of the median against the limit, “penalty zone”, “quadratic”, “is 2× the median” | In plain words: “a bigger block costs a part of it”. Room to grow has both limits as lines with their figures. The bar was always half full, by rule |
| “Age 3m20s”, twelve rows | Wrong: the age stood still after the list was read. Now the time in UTC, and ten rows as in the mockup |
| **The left rail** | |
| XMR/USD and its day | Said elsewhere: on Markets. Until -55 in the header as well |
| XMR/BTC | Said elsewhere: on Markets |
| The price of this visit with “max” and “min” | Left out by the mockup |
| The clock | Left out by the mockup. It was the time of the node's last answer and did not say so. A figure that is old now has that time beside it |
| “Data & sources →” | Said elsewhere: in the footer |
| Height, hashrate, difficulty, target, what waits, version, network, size, sync, newest block, levels, all payments | In the page |

The title in the tab and the description come with -78.

### Where it differs from the mockup, and why

- **The picture before the day is there.** The still shows the empty dial, because a day that is made up is not allowed. In the light of the mockup it was almost black, so it has more, and that light goes into the blocks as they stand up.
- **A turn of the dial** is 24 hours, or as long as the 720 blocks took and ten minutes, when that is more. Else the newest would stand over the oldest.
- **The mark of the busiest block** stands at its block in all three views. In the mockup it hangs at a fixed height in two of them.
- **The lights of the finders** come up with their blocks and not before them.
- **Behind the small letters on the dial** lies a soft dark plate. The light goes round behind them, and without it they had 3 to 1 for a second in each turn.
- **More than 150,000 payments a day:** one grain stands for several then, and the lede says so.
- **“Nobody claims it”** for an unknown block became “No clear claim, and we don't guess.”, because for a disputed one two do. Beside it stands how many blocks nobody has looked at yet: the names always come some minutes after the block. In the table such a block says “Not looked at yet”. The Mempool page says the same of a block that has no row at all. Of one that only the pools' lists have not answered for, it says that no pool has a claim to it, or takes P2Pool from its form.
- **The cost of a payment** uses the average size of the last 240 blocks and not 1,533 bytes. “which is what most of them pay” stands there only when that is so. When the record of the fees has stopped, the sentence names the block up to which it goes.
- **What the node says about itself** has “rounded up” and “this node does not say” where a restricted node hides something.
- **An old figure** says from when it is, and a feed that is silent has a sentence. “Last 24 hours” says it when the rest of the day is missing.
- **Links** at the fixed facts, at the pools' names and at the block numbers. The mockup has the facts without them.
- **Words and figures of the drawings** are text of the page and not painted, so they can be read aloud. The ticks of the axes stay painted.
- **A line for each power of ten** in the work behind every block, as its sentence says. The columns of dots under it stand 4 px apart, so the bright bands that the mockup has from 2014 to 2016, where its points lie close, are not there.
- **The hours under Room to grow** leave out one that would be cut off at the edge. The mockup writes it.
- **The door to the next page** at the foot of the mockup is not there yet. It comes with -55, for all pages.

### What was driven

The steps of the `verify` skill at `/live/network`, in Chromium 148 with a software renderer, on the built site behind `serve-dist.mjs`. A test feed in the browser answered with the mockup's day. The console was clean in every run.

| State | Width and look | What was seen |
|---|---|---|
| A new block | 1,760, 1,440 and 390 px Classic, 1,440 Phosphor | In one step #3,836,451 becomes #3,836,452 in the middle, 23,884 payments become 23,849, because the oldest block took more with it than the new one brought, SupportXMR goes from 75 to 76 and Kryptex from 46 to 45, and the table has a new first row. The dial goes on and does not begin anew |
| The block record silent | 1,760, 1,440 and 390 px | The 100 blocks of the list stand at their hours, and the rest of the dial is empty. “The rest of the day is not on our record right now.” The marks are at the busiest and the longest of these |
| Every feed silent from the start | 1,760, 1,440 and 390 px | An empty dial, an em-dash for every figure, no nought, and in each section the sentence that its feed does not answer |
| Every feed silent after a good answer | 1,760, 1,440 and 390 px Classic, 1,440 Indigo | The picture and all figures stay. The six under the dial say “as of 00:07 UTC”, and the banner of the site is there |
| No WebGL2 | 1,440 px | The still, with the blocks drawn on it, and all three views |
| The graphics card lets go of the picture, then a new block | 1,440 px | The same, and the new block is on it |
| Saved data | 390 px | The same. Neither the engine nor the scene is asked for |
| The engine seven seconds late | 1,440 and 390 px | The blocks stand on the still until it comes, then the moving picture takes its place |
| The ways in and out | 1,440 px | By the menu, the palette, the button to the Mempool page, a block's number, back, and ten times to and fro: one page load, one title, one canvas, and 0.7 MB more in memory |
| The server's own answers of 26 Dec 2026, 22:55 to 23:00 UTC | 1,760, 1,440 and 390 px | Every figure is what a recount of the answers gives |

UNVERIFIED: a real graphics card, a real screen reader, Safari and Firefox. The preview of the branch builds, and the network of this session does not let a browser reach it. Its look at 768 px was seen on an earlier build only.

### Each new assertion, and when it was red

Fourteen broken copies of the tree with 80 planted faults, in one browser. Every one of the 75 assertions of `verify-p-network` was red at least once.

| Assertion | Red when |
|---|---|
| At every place stands what its feed says: a day with a gap | The hashrate keeps the mockup's 6.77 GH/s. “A part of the list was missing” although nothing is |
| The same, on another day | The same figure. A block that nobody has looked at counts as “Not known” |
| The same, with one of each | “1 payments” |
| The same, on a fast day | It is said to be short, although all of its 720 blocks are there |
| The same, on a full and slow day | “One grain is one payment” although it is five. “The last 240 blocks” although the record of the fees stopped 40 blocks ago |
| Each feed is asked once | The fees are asked twice |
| All feeds silent | “0 blocks” and not an em-dash |
| Answers that make no sense | “0.00 MH/s” for an answer without a difficulty |
| Only `blockrecord` silent | A short day is not said to be short |
| And “Last 24 hours” says so, too | It does not |
| Only `blockfees` | “A payment of 0 bytes” |
| Only `blockattr` | “Who found the last 240” although nobody is known |
| Only `chainrecord` | The mockup's 497,692 |
| Only `upgrade` | An em-dash and not “No date set” |
| Only `nodes` | “Not read yet.” although it has failed |
| Only `tip` | Nothing is read without it |
| Only `network` | “Payments ever 0” |
| Only `blocks` | “…” for a hash that is not there |
| Only `mempool` | “0.0 kB” waiting |
| Only `fees` | The levels of the node are not used |
| Only `coingecko` | “$0.00” |
| Only the pools' own lists | Their blocks count as blocks that no list claims |
| Only `network`, after a good answer: its figures stay, say from when they are, and the others go on | The hashrate does not say it |
| The same for `mempool` | “Waiting now” goes by the age of another feed |
| For `coingecko` | The price has the time of another feed |
| For `blockrecord`, `blockfees` and `blockattr` | The time of the last answer is missing |
| For the pools' own lists | The names that they gave are gone, or the time is missing |
| Before the first answer | It says that the record does not answer |
| After all fall silent | An old figure does not say from when it is |
| The site says that they are old | The banner is off |
| Without a script, at 390 and 1,440 px: every line is in the file | A paragraph comes only with the script |
| The same: nothing hidden, the table has a row, one title | The table is empty |
| Each fixed fact has its year and one link | RandomX has none |
| The sources, and no link tells where the reader came from | `noreferrer` is missing |
| A block is a column of its own, at its minute, a grain for each payment | One block left out, and blocks two minutes apart |
| 40 minutes without a block are a dark gap | Blocks two minutes apart |
| In three views as high as payments, size and wait, the mark on the busiest | The mark at the mockup's fixed height |
| A new block: built once, with it, without the oldest | Its finder comes a moment later |
| The picture goes on from where it was | The dial jumps to its new place |
| The marks go with their blocks, and to a new one that is more | The longest wait stays where it was |
| Engine and scene fetched once, and nothing went wrong | The scene complains on the console |
| Without motion: 720 blocks on the still | All grains in one row. A block that nobody has looked at has a mark for its finder |
| “6 h ago” and the others at their hours | It stands at five |
| The three views can be reached | All three are the first |
| Neither engine nor scene is fetched | The page asks for the scene |
| A new block, first in the record or first in the list: everything changes in one step, each drawing once | Record, fees and names come in three steps, and names that say the same are a new picture |
| While the keyboard is in the list of blocks or of pools, its rows stay | They change |
| A link in it that was pressed with the mouse holds nothing back | The rows stay |
| A grain for each block over its half minute | A wait goes to the nearest half minute |
| The line of pure chance | It is too high |
| Room to grow: five blocks at size and minute | Two hundredths too low |
| A block lies over the words in a drawing | The words lie over it |
| Since 2014: five points | The years stand evenly |
| The last 24 hours: five points | Each block has the first one's difficulty. A whole day is said to be short |
| Grains for each level, a light for each node | One grain too few |
| Each of the 240 blocks has a mark | One missing for each pool |
| The unknown ones are as large | They are smaller |
| Full, half, empty | Claimed looks like proven |
| Nobody is called a solo miner | “so a solo miner” |
| Five buttons, with the keyboard and by touch, read out | Nothing is read out, and a button is 20 px high |
| Nothing lies over a link or a button, at 390, 768 and 1,440 px | The box round the nodes takes the taps for the link to `monero.fail` at 768 px |
| A new block is not read out | The difficulty of each new block is |
| The Tab key goes through all and shows where it is | No outline in the table |
| No letter under 12 px, over another or over the edge, at 390, 1,440 and 1,760 px | 11 px, a label over the edge, a row wider than the window, a shell that scrolls round the page |
| The letters over the picture have 4.5 to 1 with a full day behind them | The plate is missing: 2.9 |

### What the shared gates no longer ask here

-54 let its gates pass over a page that has a folder. What they lose at `/live/network`, by subject:

| Gate | What it no longer asks | Who asks now |
|---|---|---|
| `verify-nodes-dom`, all of it | The census: counts, networks, agreement, lagging set, states | `verify-p-network` for the counts, the networks and the states. The rest is not on the page |
| `verify-stream`, all of it | The chart of the difficulty is drawn once for each new block and for no other tick, and the small charts share one grammar | `verify-p-network`: a new block draws each drawing once, and nothing is drawn without one. The new page has no small charts |
| `verify-failure`, all of it | When one address fails after it had answered, exactly what it feeds is marked as old and keeps its last figures, and the rest stays live | `verify-p-network`: seven feeds fall silent, one at a time, after a good answer |
| `verify-resilience-dom` A and B | Four placeholders of the old page: what comes is in them from the start, keeps its room and is faded in, or is there at once without motion | Nobody, because this page has none. How much its sections grow stands in NOTES. Markets and Sources still have such placeholders, and `verify-resilience` reads only their code |
| `verify-resilience-dom` C and F | A panel that breaks is caught by its boundary, which names the address and offers to try again. The last good figures stay while a panel says “· checking”, and in a hidden tab it does not say so | The boundary and “· checking”: nobody, because the page has neither. `verify-p-network` feeds answers that make no sense, asks for the last good figures, and waiting has to read otherwise than failing |
| `verify-tiers-dom` E | The page catches up with a list that comes late, a list that never does costs one pull a check and marks no feed, and the chart of the hashrate gets one sample a height | The first: `verify-p-network`, where the record has a block before the list, and this gate itself on `/live/mempool`. The second: nobody. It is the site's polling. The chart is gone |
| `verify-charts` 2 to 5 | The read-out under the pointer, reduced motion, a label at the edge | Reduced motion and the edge: `verify-p-network`. There is no read-out |
| `verify-allreal-dom` A and E | An em-dash for the height, and what the page says of the pool when the site knows all of it, a part, nothing, or a number that is in doubt | `verify-p-network` for the height, for all of the pool, for a list of 100 out of more, and for silence. The other states I looked at by hand on 27 Dec 2026: in each “Waiting now” says what the site's foot says, from the same two helpers |
| `verify-contrast` 3 and 4, `verify-ground`, `verify-cls` (one line), `verify-mm` (the rail), `verify-tor` 1 | The old panels, their ground, the rail, one request each | `verify-stage` for contrast and shift, `verify-p-network` for the requests |
| `verify-chart-legibility` | Nothing: the file is as `v7` has it. Its row for this page asks for a chart in SVG, and the page has none | `verify-p-network`: the letters of the drawings |
| `verify-chartkit` | Only a comment changed | – |
| `verify-bands`, `verify-confirmations` | Nothing: they read files of the old page, which stay until -69 | – |

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
