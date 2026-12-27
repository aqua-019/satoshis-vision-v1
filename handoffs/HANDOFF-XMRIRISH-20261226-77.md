---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-77
branch: claude/eloquent-faraday-7p3huc
base: v7
status: done
archived: false
mode: normal
outcome: "Skyline, Eternal hearth and Grain silo stand as approved: a town with a lit window for each block, a fire that gets a log with every block, and two silos that fill and leak."
written_by: cowork
owner: claude-code
---

# HANDOFF — Skyline, Eternal hearth and Grain silo

Base: `git fetch origin`, then look whether `handoffs/HANDOFF-XMRIRISH-20261226-68.md` is on `origin/v7` with `status: done`.

- **If it is,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/nifty-lovelace-nf76y2`, the branch of -68, and mind `Before -68 is merged` below. Should that head not build, take its commit `3d2905df6eeda7399787e1c3f139b385f4d12af8`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-77.md` first. The pull request goes into `v7`, never `main`.

**Read first:** section 7 of -68, `How a simulator is added, for -71 to -77`: ten steps, and you follow them. The head of `app/src/v7/sim/page.tsx` lists the files, and `app/src/v7/sim/decoy/` is the example. Then `docs/v7-mockups/pages/README.md`, and the lines of `SHEETS.md` there for these three. Where they and this file differ, this file counts. Nothing is attached.

**Before -68 is merged.** Its frame stands, it builds, and Time tide runs in it. It is being reviewed, so small things in `sim/frame.tsx`, `sim/parts.tsx` and `verify-p-sim.mjs` may still change.

- The stop check counts the open boxes of the handoffs of -68 and -54, too, while you are on that branch. They are not yours: do nothing about them, and leave those files as they are.
- When your three are done, push your branch and look every ten minutes whether -68 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, and take the stills again if `src/stage` or the frame has changed. Only then section 6 and the draft.
- You may resolve every clash in that merge yourself. Where both sides can stand, both stay. A count is counted anew.

Visible on `v7` previews only, until V7 is released. **Six other sessions build simulators at the same time, and others build pages.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Skyline, Eternal hearth and Grain silo look and work as approved,** in the frame of -68.
- **What they show is worked out by the rule that they explain,** and the page says that it is a model.
- **Nothing true that the old three say, or let the reader do, is lost without a word.**

## 2 · CONTEXT

Aqua ruled the 20 simulators final on 26 Dec 2026.

| `?p=` | Name | Explains | In `docs/v7-mockups/pages/src/sims/` | The old one |
|---|---|---|---|---|
| `skyline` | Skyline | Pools | `85-skyline.js`, `#skyline` | `src/protocols/metaphors.tsx`, `pool-data.ts` |
| `hearth` | Eternal hearth | Tail emission | `92-hearth.js`, `#hearth` | `metaphors.tsx` |
| `silo` | Grain silo | New coins | `94-silo.js`, `#silo` | `metaphors.tsx` |

In the mockup one file holds a whole simulator: `scene` is its picture, `dock` its controls, `init` what they do and the sums, `below` the parts under the stage.

**The rules, and what they give:**

- **Skyline.** A house for each pool, a window for each block. On 26 Dec 2026 the two tallest together had 121 of 240, 50.4%, so two would have to join to have more than half.
- **Eternal hearth.** 0.6 XMR with every block, 157,788 a year, whatever the year. The share of new coins is that number divided by all coins of that year.
- **Grain silo.** Each year a chosen share is lost, and what is new is added. Monero: 157,788. Bitcoin: 19,687,500 at the halving on 20 Apr 2024, 450 a day since then, half as much from the spring of 2028 and every four years after. With 0.5% lost a year there are 7.7 million of Bitcoin and 26.9 million of Monero after 200 years, and Monero settles at 31.6 million.

**Live, and where from:**

- Skyline: the last 240 blocks from `/api/feeds?src=blockattr`, with the marks of the Network page: proven, claimed, not known.
- Eternal hearth: all coins so far from `/api/xmr/emission`. What the fees came to is what the last 720 blocks paid above 0.6 XMR, from `src=blockrecord`: 0.0088 XMR a block on 26 Dec 2026.
- Grain silo: Monero's coins from `/api/xmr/emission`, Bitcoin's from its rule, as `/monero/comparison` works them out.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

- 0.3 XMR a minute for good: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- 9 Jun 2022, block 2,641,623: the first one with exactly 0.6 XMR of new coins, read from the chain by L2: `/live/mempool?block=2641623`
- Half the reward every 210,000 blocks, and 50 at the start: <https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp>

## 3 · SCOPE

**IN**

**A. The three simulators,** each a folder in `app/src/v7/sim/`, called `skyline`, `hearth` and `silo`: the stage with its scene, the card, every control and every state of the mockup, the parts below, the stills, the limits.

**B. The sums** stand in a file of their own, without React and without a page, so that the gate can run them in Node. With the mockup's seed they give the mockup's numbers. Every sentence round a number holds for every value: one or many, more or less than half, none at all.

**C. The fixed facts** stand in a `facts.ts` of the simulator, each with its day and its link, and the page shows the link where the mockup does. A fixed fact is a date, a figure, or what a person did. How something works is none: it has to agree with Moneropedia. A fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old three: what they say, and what they let the reader do. What the new ones leave out stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Skyline** is the one that is no model: the chip says `The last 240 blocks`. The number of houses follows the feed. When there are more pools than places, the smallest share one house and are named together. A block of which nothing is known is never called solo. `The two largest join` says `More than half` only when it is, with one decimal between 48 and 52 of 100. The words on what more than half can do and cannot do stay as they are.
- **Eternal hearth.** 0 to 200 years, `Fed for ever` and `Never fed again`. The fire keeps its size, and the heap grows with the coins. The columns of 2014 to 2025 are the twelve numbers in the mockup, checked against the chain and fixed. This year's is what the chain has above their sum, and later ones follow the rule. `Never fed again` says what a block would pay today without new coins.
- **Grain silo.** 0 to 300 years, and a loss of 0 to 2% a year. **Nobody knows how much is lost,** and the page says so beside the slider. The words on Bitcoin say what is so and do not mock.

**F. The checks:** no new gate file. `verify-p-sim` finds each folder and asks what all simulators have in common. What only one of yours has to hold stands in a `check.mjs` in its folder, as `decoy/` has one: the sums against the mockup, and what section 5 says of it. `verify-sims`, `verify-reduce` and `verify-chart-legibility` leave the old ones out by themselves: do not touch them. What they held on these three and yours do not hold is named with its subject.

**YOURS:** the three folders above, and those lines of a shared gate that name one of these simulators and turn red.

**OUT, whatever happens:** the frame and the parts of -68 · `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/`, `protocol-meta.ts` · the old simulators in `src/protocols/`, which stay in the tree until -69 · the finished layout for phones (7.1). If the frame lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title` · an address with an unknown `p` never opens another simulator.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -77. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- One simulator after the other, with a commit for each: the sums, the page, the picture.

**For this change.**

- **Port the scenes, do not redraw them.** Shader, geometry and camera are taken over one to one. Never `pow()` of a number below zero.
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#skyline`.
- `limits.json` of each: `firstLoadGz` 110,000 at most (Time tide has 105,215), `sceneGz` 5,500. The other two are what you measure and a tenth more. No limit of `verify-vitals` or `verify-cls` moves.
- Long sums (a thousand rings, three days of blocks) must not hold up the page: 50 ms in one piece at most on a computer six times slower.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-p-sim` is green for `skyline`, `hearth` and `silo`, at 390 and 1,440 px, with motion and without.
- [x] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [x] Test answers with one pool, with five and with twenty give a town whose windows add up to the number of blocks, with the marks of the Network page, and a sentence that is right for each.
- [x] The twelve years add up to Monero's own formula at the height that ended 2025, within a thousandth, and the share of new coins falls every year.
- [x] With no loss Bitcoin comes to 21.0 million and never above it: the mockup counts in months and ends 6,600 too high, so count in days. With 1 and 2% lost a year Monero is within a hundredth of 157,788 divided by the loss after 300 years, and with 0.1% it has come about a third of the way.
- [x] A silent feed leaves the town dark with one sentence, and the other two run on with the coins of 26 Dec 2026 and name that day.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/sim?p=skyline`, `/learn/sim?p=hearth` and `/learn/sim?p=silo`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared every section and state with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the rules against their sources, the numbers, and the list of D. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-p-sim` with the names of yours, `verify-sims`, `verify-stage`, `verify-hydrate`, `verify-origins`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: done. The three stand as approved, in the frame of -68, and the draft is open. L2 may want to look first at DECISIONS, at the three boxes under GATE-TALLY, and at the first two of NOTES.
MODEL: the lead for the code, the checks and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Three boxes need a word:
- **Nothing outside YOURS.** L2 ruled that this is measured against the branch of -68. `git diff --name-only origin/claude/nifty-lovelace-nf76y2...HEAD` names the 29 files of the three folders, this file, and `app/verify-contrast-page.mjs` by the other ruling. The branch of -68 is in this one up to its last commit, `445b544` (#292). Now that -68 is in `v7`, `git diff --name-only origin/v7...HEAD` names the same 31 files.
- **Every fixed fact has a link.** The gate counts them. The 0.0088 XMR of fees on 26 Dec 2026 have a day and no link. Section 2 has them under `Live`, as a reading of the site's own feed, and not among the fixed facts.
- **The reviews.** Two rounds were the limit. So what was repaired after the second, in two checks and on no page, is confirmed by planted faults and by the lead alone.

Section 6 ran on `afb7f5b`, in Chromium 148 and with the fonts that CI has, from its first line to its last, and every command had exit 0: typecheck, build, `verify:static`, `verify-bundle` 75 passed, the 19 checks of `api/`, `verify-p-sim` 105, `verify-sims`, `verify-stage` 121, `verify-hydrate` 42, `verify-origins`, `verify-contrast` 150, `verify-mobile` 80. It took twelve minutes. Three lines step aside by themselves: one each in `verify-hydrate` and `verify-contrast` that asked the simulators at their old address, as -68 explains, and one in `verify-mobile` that could never be red. What came after that commit is this file, and a merge of `v7` that changed no file: -68 had come into it in the very state on which this run stood.
REVIEW: two rounds, each with both seats in fresh contexts that did not build it. One re-judgment home for the rules, the numbers and the checks: `director-quality`. For the look and the use: `design-reviewer`.
- Round 1, on `2a1d9dd`: `director-quality` FAIL with 5 Medium and 9 Low, `design-reviewer` REQUEST CHANGES with 4 Medium and 5 Low, no High. All nine Medium are repaired in `9285a2c`, each with a line in a check that fails without it: a tower with no more than half stood above the line of one half · blocks said to be nobody's when the pools' own lists had stopped · the chip lit over blocks of another day · the coins of 26 Dec 2026, 1,266 too many and without a link · two faults that no check saw · with reduced motion live names over the houses of another day · "both are equal" in Grain silo · P2Pool among those that would have to join · names in the title and in one another.
- Round 2, on `9285a2c`, and only on what had changed: `director-quality` FAIL with 1 Medium and 6 Low, `design-reviewer` APPROVE with 3 Low. No wrong sentence and no wrong number stood on the pages. The Medium was in Skyline's `check.mjs`: on the card of the two largest it asked for the count and the share, and a wrong sentence after them stayed green. It is repaired in `4f14a1b`: that card is compared word for word with one worked out from the blocks. Eight planted faults turned it red, and the page has not changed. The reviewer had tried the same repair in its own copy, green and red. There was no third round, as section 4 says.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1: 23 (0 High, 9 Medium, 14 Low) · round 2: 10 (0 High, 1 Medium, 9 Low), of the Low one was found by both

*Base: `9b04cc1a8256225ca702b6d78455d7a2328064ba`, the head of the branch of -68 at 23:46 UTC on 26 Dec 2026, with its later commits merged in up to its last, `445b544`, and with `origin/v7` at `430d9ee` and `origin/main` at `a451c2d` since 04:12 UTC on 27 Dec 2026, and last with `origin/v7` at `257b375`, in which -68 is.*

**What stands where.** Each folder follows the ten steps of -68. No other file of the site has changed, and of the tests one, see DECISIONS.

| | Sums, without React | Fixed facts | What only this one has to hold |
|---|---|---|---|
| `skyline` | `town.ts`: whose a block is, the houses, every sentence | none: all that it shows comes from the feed, and the 240 blocks of 26 Dec 2026 stand in `town.ts` | `check.mjs`, 24 lines |
| `hearth` | `fire.ts`, and `coins.ts`, which Grain silo has too | `facts.ts`: 0.3 XMR a minute, the twelve years, all coins of 26 Dec 2026. In `fire.ts` the block of 9 June 2022, and the fees of 26 Dec 2026, 0.0088 XMR, from section 2: a number that the site's own record gave, so it has no link. It is shown only when the feed is silent, with its day | `check.mjs`, 16 lines |
| `silo` | `grain.ts` | `facts.ts`: Bitcoin's rule, and from `hearth` Monero's and the coins of 26 Dec 2026 | `check.mjs`, 19 lines |

**What is live, and what a silent feed leaves**

| | Asks | Without an answer |
|---|---|---|
| Skyline | `src=blockattr`, once a minute | Until the first answer it is the town of 26 Dec 2026: the card says so in every state, and the chip is not lit. When nobody answers, or nobody has for eight minutes, or the pools' own lists are half an hour older than the blocks, the town is dark, with one sentence and a dash |
| Eternal hearth | `/api/xmr/emission` and `src=blockrecord`, each until it answers once | The coins and the fees of 26 Dec 2026, and the card names that day |
| Grain silo | `/api/xmr/emission`, until it answers once | The coins of 26 Dec 2026, and the card names that day. Bitcoin's days are counted from the coins of Monero, so both silos are of the same day |

A list that nobody has added to for an hour and a half is not called "the last blocks". It says up to which day it goes.

**Sizes, in bytes**

| | First load, gzip, with its page | Script of the page | Stylesheets | Scene, gzip | Stills, wide and tall | Points, and room for |
|---|---|---|---|---|---|---|
| Skyline | 110,496 | 16,014 | 0 | 3,096 | 85,690 and 39,344 | 90,626 of 120,000 |
| Eternal hearth | 107,046 | 6,802 | 0 | 3,278 | 85,142 and 39,178 | 275,185 of 300,000 |
| Grain silo | 107,546 | 7,924 | 0 | 2,835 | 85,680 and 41,952 | 411,064 of 412,000 |

`limits.json` has 110,000 and 5,500 as ordered, and the script of the page as measured and a tenth more. With four folders the gate lets each have 110,700 of first load, so Skyline has 204 left, see NOTES.

**Every number that the gate compares with the mockup**

| | What the check holds against the mockup |
|---|---|
| Skyline | its 240 blocks: ten houses, each at its place and as tall, and the line of one half as high · the two tallest have 121 of 240, "50.4%", so two would have to join · the 90,626 points of the picture, one by one · where the names hang |
| Eternal hearth | 157,788 a year, 0.0088 XMR of fees, the twelve numbers of 2014 to 2025 · with its 18,850,335 XMR of 26 Dec 2026 the words of the card in each of the 201 years, and when the fire is out · that the page’s own number of that day is 1,266 less · the 275,185 points |
| Grain silo | 157,788 again · with 18,850,335 to begin with Monero's coins for 21 losses in 301 years · Bitcoin's never 7,000 away, because the mockup counts in months · the words of the card in 6,318 of the 6,321 states, the other three named · the eight values that move the picture, in seven states · the 411,064 points |
| All three | `verify-p-sim`: the title, the chip, the parts, the controls by name, the labels, the drawings, the sources, and the light of the picture and of the still, place by place |

**Where the pages differ from the mockup, and why**

*Skyline*
- "half of all blocks" stands in full ink. The mockup fades it to .4, and then it has less than 4.5 to 1.
- The feed knows two marks more than the mockup: a block that somebody claims against another's proof, and one that only has the form of P2Pool's. Both are "Not known", as on the Network page, and the card says what is known of them.
- It has sentences for what the mockup never meets: one pool, none at all, exactly half, P2Pool among the two largest, several in one house. "It would take a third" stands there only when it is three. "No more than half together" instead of "Less than half", because it can be exactly half.
- P2Pool has no owner who could agree to anything. So it is left out when the page counts how many would have to join. With the mockup’s blocks it is two either way.
- The line of one half is as high as in the mockup with the mockup’s blocks. But a floor that is not full is as high as a full one, and two houses have two roofs: with other blocks a tower with half of them or less could stand above it. There the line stands just above the tower.
- The places go by size, also for the house that the small pools share: in the mockup the tallest stands in the middle, and with twenty pools the shared one can be the tallest. "Not known" stays at the right end.
- Where two names would run into each other, that of the taller house is raised. With the mockup’s blocks none is.
- "half of all blocks" is left out where the upper edge would cut it.
- With a silent feed the town is dark, with one sentence and a dash. So it is when the pools’ own lists are half an hour older than the blocks: then nobody can tell whose a block is not. Until the first answer it is the town of 26 Dec 2026, and says so.
- The chip is lit only when these are the last 240 blocks. Until the first answer it is not, and every state of the card says that they are of 26 Dec 2026. When nothing was added for an hour and a half the chip itself says up to which day they are.
- Twelve colours more, for pools that the mockup does not know. A pool keeps the one that it got first.
- When a pool has more than the tallest of the mockup, the camera stands further back, or the roof would be cut off.
- Each house draws its chances from a row of its own, so that one more block does not change the houses beside it. With the mockup's blocks the points are the mockup's.
- With reduced motion the stage is one town of one day: houses, names, figures and card are those of 26 Dec 2026. The last blocks are in the two parts below, and the card says so until a house is picked or the two are joined.
- A house that is picked again is put down. Room for 120,000 points instead of 330,000.

*Eternal hearth*
- All coins of 26 Dec 2026 are 18,849,069. The mockup has 1,266 more: it reckons as if no block had ever been paid less for being large, and then the 0.6 XMR begin 2,110 blocks too soon.
- The fees are said "on average", with the number of blocks that they were counted over. Until the chain answers, and where it does not, the page names 26 Dec 2026.
- A second link beside the columns, to the formula in Monero's code. "9 June 2022" leads to its block.
- When nothing is fed any more, the label of the next block goes at once.
- It has sentences for no fees, very small ones, and more than the 0.6 itself, and for one block or an old list. The drawing says its numbers in its label.
- This year's column is what the chain has above the twelve numbers, as the handoff says. The mockup has it typed.
- Room for 300,000 points instead of 340,000.

*Grain silo*
- Bitcoin is counted in days, and starts at 20,128,500 coins on 26 Dec 2026. The mockup counts in months, starts at 20,130,000 and ends 6,600 too high. So in 308 of 6,321 states the rounded number of Bitcoin is another one, by a tenth of a million or, below one million, by a thousand. In three the card has another sentence: there Bitcoin gets nothing at all any more, and the mockup still says "less and less".
- "Nobody knows how much is lost" stands beside the slider, which section 3 asks for.
- "If one coin in 200 is lost each year, as many are lost as come in once there are 31.6 million, and there it stays." The mockup says "both are equal at 31.6 million", and that reads as if Bitcoin and Monero were.
- Three links to the sources below the columns. The mockup has none there.
- The coins of both stand on the card too, for a phone, where no words stand in the picture, and for the ear.
- Sentences for a silent feed and for the picture that stands still. On a narrow drawing there are fewer words on the axis, and they do not run into each other.
- The year 300 is the year 300. The mockup's slider ends there, but its sums stop a month before it.
- Room for 412,000 points: the mockup makes 411,064 and has room for 340,000, so its last ones never came.

**The list of D: what the old three say and let the reader do, and the new ones do not.** `M` = left out by the mockup. None of the old three had a control: each ran round by itself, the hearth through 50 years and the silo through 200. So nothing that the reader could do is lost.

| Old sentence | Now |
|---|---|
| **Skyline** | |
| "MONERO PROTOCOL · 12 · POOL DECENTRALIZATION", "M6 · Skyline", "P2Pool ↑", "HHI · illustrative", "Educational" | M. The chip says "The last 240 blocks". |
| "A skyline of mining pools. The cathedral is the goal." | "Who builds the tallest?" P2Pool keeps its spire. That it is the goal: M. |
| "Each pool is a building, height = hashrate share." | "The more blocks a pool finds, the taller its house." |
| "Tall red towers are centralized custodial pools." | M. Each pool has a colour of its own. Who holds your coins stands on `/operate/mine`. MoneroOcean stood in the green of "decentralized", and that was wrong: it has an owner like the others. |
| "The cathedral is P2Pool — decentralized, no fee, no operator." | "It has no owner: the miners share without one." That it takes no fee: `/operate/mine`. |
| "Pool shares here are illustrative: Monero coinbases don't tag pools, so distribution can't be measured on-chain." "this site queries no third-party pool API, so on-chain pool distribution is unknowable." | Wrong by now. Each of the last 240 blocks is proven, claimed or not known, as on the Network page. |
| "POOLS TRACKED 7", "P2POOL SHARE 7.2%", "TOP-3 SHARE 83%", "HHI 3,086", "HHI · CONCENTRATION … CONCENTRATED", and the seven names with their shares, MineXMR among them | Wrong: the shares were made up, and "Solo / Unknown" with 44.6% counted as one pool. Now the houses of the feed, "The two largest join", and "How many have half?". |
| "What HHI means": "The Herfindahl-Hirschman Index measures market concentration. Sub-1,500 is competitive; over 2,500 is concentrated." | M, and it stands nowhere else. The tree has no source for it. |
| "Monero's skyline rotates over months. A pool dominates, miners migrate, a competitor rises." | "Any miner can leave his pool at any time." That it has come to pass: M, and nowhere else. |
| "P2Pool sits at the center because it's the one structure that doesn't compete — it lets thousands of solo miners pool their hashes without giving up custody." | "In P2Pool there is no owner to leave: each miner builds his own blocks." That he keeps his coins: `/operate/mine`. |
| "Goal: P2Pool over 50%. Risk: any single pool over 33%." | M. What somebody with more than half could do, and what not, stands below the picture. |
| **Eternal hearth** | |
| "MONERO ECONOMICS · 07 · TAIL EMISSION", "M1 · Eternal Hearth", "Forever", "0.6 XMR / block", "Ready" | M. |
| "The hearth that refuses to go cold." | "A fire that is fed for ever." |
| "Block subsidy burns down for ~8 years. Then the tail emission of 0.6 XMR per block keeps the embers glowing forever." "Every block forever pays the miner 0.6 XMR." "TAIL · 0.6 XMR forever · every block" | "One log for each block. Every two minutes 0.6 XMR are new, and it never stops." The first years are the columns of 2014 to 2025. |
| "There is no security-budget cliff." "THE HEARTH · SECURITY BUDGET" "A coin without a security budget is a coin slowly turning into an honor system." | `Never fed again` shows it: "Only the fees would be left for the miners. They guard the chain, and few would do it for that." Also `/monero` and `/monero/tech`. The last sentence: M. |
| "YEAR … since fork (2014)", 1 to 50 | The slider, 0 to 200 years from now. |
| "REWARD COMPOSITION · SUBSIDY …% · TAIL …%" | Wrong: a made-up curve, by which 43 of 100 parts of the reward would still be the old one today. Since 9 June 2022 it is the 0.6 alone. What comes on top are the fees, and `Never fed again` has both figures. |
| "TAIL APR ≈ 0.87%" | 0.84%, worked out from the coins of now, and again for each year of the slider. |
| "BLOCK TIME 2 min constant" | "Every two minutes." Constant is wrong: two minutes are the mean. How far apart they come is the subject of Metronome. |
| "≈ 158K XMR / year" | 157,788. |
| "Bitcoin emission halves every four years and trends to zero by 2140. The security comes from miner fees" | Grain silo: "half as much every four years … Around the year 2140 the last ones come, and then a miner lives on fees." |
| "fees only protect the chain when there's demand for blockspace. Quiet weeks erode the budget." | M, and it stands nowhere else. |
| "Why permanent emission": "Monero takes the opposite stance. The tail emission guarantees that a miner is always paid 0.6 XMR per block, regardless of fees." | The 0.6 XMR over the next log. What would be left without them: `Never fed again`. |
| "The supply curve becomes asymptotically linear; inflation falls below 1% per year and keeps falling, but never reaches zero." | "The heap is larger and the fire is not. So what is new counts for less and less", with the share: 0.84% now, 0.46% in 100 years, 0.31% in 200. |
| "This is the only crypto economy that's been designed for the year 2200." | It has no source, so it does not ship. |
| "~9.0 → 0.6 over ~8 years per CryptoNote curve." | Wrong: it began with 17.59 XMR a block. The columns show every year, and "The formula in the code" is the link beside them. |
| "June 2022: subsidy reaches the floor." | "9 June 2022", with the link to its block. |
| **Grain silo** | |
| "MONERO ECONOMICS · 09 · MONETARY POLICY", "M3 · Grain Silo", "BTC: hard cap 21M", "XMR: linear tail", "Ready" | M. |
| "Two silos. One stops pouring. One never does." "both faucets pouring", "XMR tail = constant", "BTC faucet closed forever" | "What is left in the end?" and, with nothing lost, "One closed, one open. Bitcoin’s last coins came around 2140. Monero still gets 0.6 with each block." |
| "Bitcoin's faucet halves every four years and shuts off by 2140. Monero's faucet ramps down for ~8 years and then settles at a permanent trickle of 0.6 XMR per block." | "Bitcoin: half as much every four years", "Monero: the same few for ever." The first eight years: Eternal hearth. |
| "BITCOIN …M / 21M cap", "MONERO …M / 50M cap" and "[shut]" in the silos | Wrong: Monero has no cap, and both curves were made up. Now the coins of each year by the rule, less what is lost. That Bitcoin gets nothing more: "One closed, one open." |
| "YEAR … since launch", "BTC INFL …%", "XMR INFL …%" | 0 to 300 years from now. The two percentages were made up. Monero's stands in Eternal hearth, Bitcoin's: M. |
| "XMR SUPPLY (now) ~18.4M", "+0.6 / block" | 18.8 million, from the chain, and "0.6 XMR come with each block." |
| "BTC SUPPLY (now) ~19.7M", "approaching 21M" | Old: 20.1 million, by the rule. With nothing lost "Bitcoin’s silo fills up to 21 million and closes." |
| "XMR LIMIT — asymptotic" | Wrong: with nothing lost there is none. With a loss Monero settles at 157,788 divided by it, and the ring in the picture and the card show where. |
| "BTC LIMIT 21M hard cap" | "No more than 21 million will ever be made." |
| "The honest cliff" "Sound money is not the same as zero-emission money." "Bitcoin's "hard cap" is also its security cliff." | M. The handoff wants words on Bitcoin that say what is so and do not mock. |
| "When the subsidy goes to zero, miner revenue depends entirely on fees." | "and then a miner lives on fees", and `/monero/comparison` of V7. The tab Vs Bitcoin of today has only the row "0 BTC / block (predicted)". |
| "If fees can't fund proof-of-work in 2140, the chain inherits the security of whoever pays them." | M, and it stands nowhere else. |
| "Monero accepts a small perpetual dilution as the price of a perpetually-paid miner." | "0.6 XMR come with each block. As a share of all coins that is less each year." What it is the price of: Eternal hearth and `/monero/tech`. |
| "The two silos look almost identical for the first decade. They diverge for the next two centuries." | "Three hundred years", the chart, for whichever loss is chosen. |
| "You cannot eat a hard cap." — Fluffypony, defending the tail at the 2017 fork. | It has no source, so it does not ship. |

"Said elsewhere" means the pages that are approved for V7, `docs/v7-mockups/pages/src`. In the tree of today the same stands in the tabs Overview, Tech and Vs Bitcoin of `/monero` and on `/operate/mine`.

**The faults that were planted.** 69 runs with 89 changed lines, each in a copy outside the repo and in one browser. Each of the 59 lines that are new was red at least once, and an unbroken copy of each folder was green. The last eight runs belong to the repair after the second review.

| `check.mjs` of | Fault → what turned red |
|---|---|
| Skyline, the rule | two places of the houses exchanged → the ten houses of the mockup · one decimal only up to 0.2 from the half → "50.4%" · a roof with 419 of its 420 points → the points one by one · a block that has only the form of P2Pool's counted as one of which nobody says anything → what the mempool page says of each · eleven houses; one pool left out of the shared house; "More than half." at exactly half; P2Pool as an owner who could agree, on the card and in the count; one alone with 100%; half called more than half in the count; the houses not by their size; the largest house below the line although it has more than half; the line at its old height; "One are claimed" → the towns of 1 to 240 blocks · on the card of the two largest: "a third" where it takes four; the wrong pool "alone has more than half"; "alone" at exactly half; "with an owner" the wrong way round; P2Pool counted on the card; one too few; "One owner would have the say" at less than half → the same line, which compares that card word for word · the line at its old height, and the line of the two in one without a look at the houses beside them → "above the line of one half stands only what has more than half" · an old list called "the last" → an hour and a half · pools' lists that are ten times as old → "nobody can tell whose a block is not" |
| Skyline, the names in the picture | no name is raised; raised in the order of the houses and not from the ground up; as high as the house without its spire; steps back too far → no name runs into another, into the title or out of the picture · the words of the line never hidden, and always hidden → "half of all blocks" stands at its line |
| Skyline, the page | one window too few for each pool, and another word in a sentence → one, five and twenty pools, two lines each · names missing in the shared house → "all of them are named" · "Mined solo." → never solo · the town of now under reduced motion → all of 26 Dec 2026 · the names in the wrong order, and one of them half under the card → "each name hangs over the house of its pool, and none is under the card" · names at their old places → no two touch on the page · the chip lit too soon; no day on the chip of a list that stands still; no day on the card when a house is picked → the chip and the card before the first answer · the names left in the dark → one sentence, no name and no figure · the lamps always on, and dark after 480,000 s instead of ms → "the lights go on", and eight minutes |
| Eternal hearth, the rule | 0.31 XMR a minute, and 0.0089 XMR of fees → the mockup's numbers · the share with one decimal → the words in 201 years · 61,999 points of the heap → the points · 177,496 for 2025 → the formula of Monero · the coins of the mockup for those of the chain → what it had on 26 Dec 2026 · the share by the coins of now → falls every year · this year's column without what is left over from whole years → the columns · a heap without the root, and a fire that shrinks → the fire keeps its size · "nothing" gone → no fees, hardly any, more than the new coins · fees below zero → an answer that makes no sense is none |
| Eternal hearth, the page | a fixed fee on the card; the slider does not feed again; "9 July 2022"; no day for the coins; asks for ever; the sentence of the still gone → one line each |
| Grain silo, the rules | 979 days → 26 Dec 2026 · the new coins added before the loss → the mockup's coins in 300 years · settles a year too low → 31.6 million · 50.1 at the start → 19,687,500 · nothing rounded down → never above 21 million · a year of 365 days → where Monero settles · another year for "Both have a leak." → the words in 6,321 states · 0.75 for 0.55 → "next to nothing" is so |
| Grain silo, the picture and the page | 65,999 grains → the points · 0.6 for 0.62 in the stream → how full the silos are · the coins of the chosen year in place of those that lie in the picture → what stands above them · a fact without its link, and one that is not exported → two facts with a day and a link · "both are equal" → where Monero settles · Bitcoin's days stand still; the note on a line of its own; "none lost each year"; no day for the coins; the coins jump; the phone's line for the ear alone; the sentence of the still gone → one line each |

In the shared gates no assertion is new or changed. The answer that `verify-contrast` got for `/api/xmr/emission` (see DECISIONS) has its red side too: without it the line "every feed that a page asks has an answer made for it" was red and named that feed. With it the gate has 150 passed and none failed.

Four of the planted ones did not turn the expected line red at first. One was caught by the line beside it, because the towns ask the same. One broke the check itself, which reads on now. One was too rare in the made-up towns, so there is a fourth kind of town, and it was red with each of six seeds. One broke the page before anything was asked, so the same was planted in another way. They ran again, and each was red.

**What went, with its subject**

- `verify-sims` §1 and §3, for these three: that each opens, that no two are the same one, and that it says that it is not live data. `verify-p-sim` asks for the title, the open entry of the list and the chip of the mockup. Skyline's chip is "The last 240 blocks", because it is the one that is no model. What else stands in §3 to §10 was never asked of these three.
- `verify-reduce`: that nothing runs with reduced motion, and that no `<animate>` stands in the page. `verify-p-sim` asks that no picture and no animation runs. That there is no `<animate>` is asked by nobody any more. These three have none.
- `verify-chart-legibility`, Skyline alone: that a word in its drawing has 12 px on the screen, lies inside the drawing and does not run into another on its line. The size is asked by `verify-contrast`, on a canvas too. **That a word on a canvas lies inside it, and that no two run into each other, is asked by no gate.** Skyline writes the name of a pool only where its part of the line is wide enough for it.

**The `verify` skill,** on the built site, with answers of the feeds as the site gave them on 26 Dec 2026, at 1,760 px from the list, at 1,440 px by the address, and at 390 px by touch. Every control was moved once at each width, with the same words on the card.

- `?p=skyline`: Kryptex picked, "56 of the last 240 blocks. The pool names them on its website.", 23%. P2Pool, 27 blocks, 11%, with the key that proves it and without an owner. `The two largest join`: "Not half yet. Kryptex and SupportXMR together found 104 of the last 240 blocks. It would take a third.", 43% in one hand. Nanopool picked from there, then `As it is`. Both parts below, and the link to Mine.
- The same with reduced motion: the chip says "Blocks of 26 Dec 2026" and is not lit, the names and the card are of that day, and "The last 240 blocks are below." Joined: "More than half.", 121 blocks, 50.4%, the picture dimmed, "The picture stands still and shows them side by side."
- The answer held back: the chip not lit, "These are 240 blocks of 26 Dec 2026. The last ones are on their way.", and with a house picked or the two joined "The blocks are of 26 Dec 2026, until the last ones come." With the answer the chip is lit, and the house that was picked stays picked, with 56 blocks in place of 46.
- A silent feed: dark, one sentence and a dash, and joined "In the dark nobody can say what the two largest have together." The same when the pools' lists are two hours behind the blocks. A list that stood still for forty hours: "Blocks up to 25 Dec 2026", not lit.
- `?p=hearth`: "One log for each block." 18.8 million, 0.84%. After 100 years 34.6 million, 0.46%. `Never fed again`: "The fire goes out." and 0.009 XMR instead of 0.609. The slider to 200 years feeds it again: 50.4 million, 0.31%. Both parts, and the link to block 2,641,623. With reduced motion by the arrow keys and End, and with the sentence that says so. With a silent feed the coins and the fees "of 26 Dec 2026".
- `?p=silo`: "Both have a leak." 20.1 and 18.8 million, and Monero settles at 31.6. After 203 years "One runs dry.", 7.6 and 27.0. With 2% lost 350,000 and 8.1 million. With nothing lost "One closed, one open.", 21.0 and 50.9. Both parts, and the link to Eternal hearth. With reduced motion the same words, and the sentence that says so. With a silent feed the day is named, and the window was shrunk to 390 px and back while it was open.
- Each once in Indigo at 1,440 px and in Phosphor at 390 px. The console had nothing in any of the 26 visits.
All of this on the tree of `9285a2c`. Since then no file of the three pages has changed, only two checks, a shared test and what came with the merges.
- On the merged tree once more, with the answers that this branch's own preview gave on 27 Dec 2026 at 04:32 UTC. `?p=skyline`: ten houses, Kryptex 56, SupportXMR 52, Nanopool 44, HashVault 26, P2Pool 22, C3Pool 15, MoneroOcean 7, HeroMiners 2, SkyPool 1 and 15 not known, together 240. Counted by hand from the same answer it is the same, and its own summary has the same marks, 107 proven, 118 claimed, 15 not known. Joined: "Not half yet.", 108 blocks, 45%, "It would take a third." The other two: 18,849,139.8 XMR, so 18.8 million and 0.84%. Six visits, at 1,440 and 390 px, with the two joined and apart again. Nothing in the console.

DECISIONS: two rulings of L2, both on 27 Dec 2026.
- **The contrast gate.** This branch may add the made-up answer for `/api/xmr/emission` to `app/verify-contrast-page.mjs`, which is outside YOURS. Limits: letter for letter from the branch of -64 (`claude/upbeat-clarke-8vkdlh`), both places, the line that works out `emission` with `handleEmission` of `api/xmr.js` and the line that answers with it. The file is the same as there, byte for byte. -66 has a version of its own, and when they meet, that of -64 stands. Why it was needed: `verify-contrast` turns red when a page asks for a feed that it has no answer for, and section 3 tells Eternal hearth and Grain silo to ask for this one.
- **No waiting for -68.** The draft may go up before -68 is in `v7`. In the end -68 came in at 04:40 UTC, two minutes before the draft was opened. Limits: `origin/v7` and then the branch of -68 are merged in with `--no-ff`, section 6 runs on that tree, the box about files outside YOURS is measured against the branch of -68 and not against `v7`, the text of the pull request begins with the two sentences that say so, and what would have to change in the files of -68 goes into NOTES. Nothing has to.
- `main` had moved in the same minute as `v7` (#286, the node count). It is merged as well, by the rule in section 4.
LEDGER-LINE: none.
INFERRED:
- **When a feed is silent.** Skyline goes dark at once when the first answer does not come, and later eight minutes after the last one, as the mempool page does with the same list.
- **"The last 240" and an old list.** The site keeps the last good list for a while. When its newest entry is an hour and a half old the page says "up to 5 Jan 2027" and "of these 240 blocks".
- **The coins are asked for until there is one answer, and then no more.** 432 XMR a day change nothing on either page within an hour.
- **Which year is "this year" follows from the coins** and not from the clock of the reader's computer. So the column of 2026 is full at New Year to within a few days, and the one of 2027 begins by itself.
- **A year has 365.25 days,** in the 157,788 as in the days of Bitcoin.
- **A house of the not known takes a place too.** With it nine places are left for pools, and without it ten.
- **Grain silo takes the coins, their feed and Monero's rule from the folder of Eternal hearth,** so that one number has one place. All three `check.mjs` compare the points with the same lines, in `skyline/points.mjs`.
- **Bitcoin "from its rule, as `/monero/comparison` works them out":** in the tree that page is still an old table without such a sum. The silo follows the numbers of section 2.
SCOPE SWEEP: the three folders, this file, and four lines in `app/verify-contrast-page.mjs` by the ruling under DECISIONS. Nothing in the frame, `src/stage`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, the site's stylesheets, `api/`, `protocol-meta.ts` or the old simulators.
DISCLOSED:
- **The branch was pushed as a backup** at 01:12, 01:53, 01:59, 03:46 and 04:03 UTC on 27 Dec 2026, before -68 was in `v7`, and without a pull request.
- **The branch of -68 was merged into mine at 23:55 UTC on 26 Dec 2026 and at 01:13 and 01:57 UTC on 27 Dec 2026, and at 04:12 and 04:30 UTC, as L2 had ruled by then,** before it was in `v7`, because the handoff builds on it.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **The answers of the feeds were read from the site's own `v7` preview,** once each, and two of them once more from this branch's own preview, and kept outside the repo for the walk of the `verify` skill. Nothing of them stands in the repo. The tool that reads a preview makes a link to it that can be shared, and the link ends by itself within 23 hours.
- **What was read outside:** public files of `monero-project/monero` and `bitcoin/bitcoin`, and by a reviewer Moneropedia, without an account and without a word about this project. The last block of each year and the one of 9 June 2022 were read from the site's own `v7` preview. Chromium 148, the one of CI, was loaded from Google's public store into a folder outside the repo.
- **Faults of mine that my own checks found, and that are repaired:** two pools with one name in the list of colours · with reduced motion the names of now hung over the houses of 26 Dec 2026, whichever stood there · the sentence that says so made the card so tall that it covered the first house · two checks of Grain silo that could not see their fault · six that read the page before it was there, or before the answer was, and four of them were red now and then. They wait for the state that they read. The last of the six came to light in the first run of section 6 on the merged tree, in CI's browser with CI's fonts: Grain silo's card on a phone was read before the coins had come. With every answer 1.5 s late the old check is red with the words of that run, and the three of now are green, with a late picture too. The page was right: until the chain answers it names the coins of 26 Dec 2026.
- **The branch of this session stood on a commit of `main`,** without work of its own, and was moved to the base that the handoff names before anything was written.
- **The machine of this session was started anew at 02:20 and at 04:10 UTC on 27 Dec 2026,** the second time in the middle of the second review. Nothing was lost, and `design-reviewer` went on from where it was.
- **My first repair of the chip turned a line of `verify-p-sim` red** in one of two runs. I changed the repair and not the gate. See NOTES.
- **Section 6 was begun three times on the merged tree.** The first run had the red line above, and I stopped it after `verify-stage`. I stopped the second when the branch of -68 had moved. The third is the one under GATE-TALLY.
PR: #299, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/299. It was opened on `559f55f`. After that came the merge of `v7` with -68 in it, `4bb7db0`, and this section alone. What CI said stands in its text.
LOG-LINE:
- XMRIRISH-20261226-77 · done · v7 — three simulators as approved, each a folder in the frame of -68. Skyline at `/learn/sim?p=skyline`: a house for each pool and a lit window for each of the last 240 blocks, from the site's own feed, in place of made-up shares. Eternal hearth at `?p=hearth`: 0.6 XMR with every block, 0 to 200 years on, and what a block would pay if no new coins came. Grain silo at `?p=silo`: Bitcoin and Monero, 0 to 300 years on, with a loss that the reader chooses. The sums run without a page, and the `check.mjs` of each folder holds them against the mockup
NOTES, for L2:
- **Two pages say what is no longer so.** `src/pages/NetworkPage.tsx`: "HHI concentration is explored in the Skyline simulator", and that pools "can't be matched on-chain". `src/pages/MinePage.tsx`: "Skyline simulator models pool concentration with figures it labels illustrative", and that it "cannot be measured from the chain". Both are outside YOURS.
- **Skyline is the largest of the three.** Its first load is 110,496 bytes with its page. The gate gives each folder 120 bytes and 40 for each other one on top of the 110,000, because the shared parts get a file of their own. If more is added to those parts, it is the first one to turn red. Its own reader of the feed saves most: `moneromempool/who.ts` would bring the whole model of the mempool page. `check.mjs` compares the two over 15,600 blocks.
- **The supply that the site's node gives and the twelve numbers of the mockup do not come from one count.** Against the formula in the code the feed is about 171 XMR low and the sum of the twelve 1,266 high. So the column of this year has 1,437 XMR less than it should, a hundredth of it. Nobody can see that in grains of 25,000.
- **`api/xmr.js` says that the tail emission began on 2022-05-15,** and the tab Tech of `/monero` has "May 2022 (block 1,978,433)" and "157,680 XMR per year". On the chain it is 9 Jun 2022, block 2,641,623, and 157,788. The three simulators do not use these.
- **The gate wants an `https://` address for each export of `facts.ts`,** so block 2,641,623, whose link leads to a page of this site, stands in `fire.ts`. The `check.mjs` counts it with the others.
- **`verify-contrast` sees Skyline with eleven made-up blocks only.** I measured it by hand in three themes with the ten houses of the mockup, 7.05 to 1 at the lowest, and with 24 made-up pools, 7.53.
- **`verify-p-sim` reads the chip once, in the moment in which React has taken over,** and does not wait for a feed. So a chip that follows a feed has to say the mockup's words before the first answer too. Skyline's does, and is not lit until then. The words "Blocks of 26 Dec 2026" there turned the line red in one of two runs.
- **Not asked by any gate:** whether words on a canvas run into each other. See "What went".
- The line "DEGRADED" of the old shell lies over the first line of the title at 390 px, as on every simulator. At 1,440 px it covers the upper 43 px of the stage, and there the name of a very tall house.
- The three old ones, their styles and `pool-data.ts` stay in the tree until -69.
- **Found Low in the review, and left as it is, as the handoff says.** Skyline: at 1,440 px the smallest house stands mostly under the card, as in the mockup, and is reached by keyboard and by its other half · with two in one the largest pool has no name of its own over the tower, as in the mockup · over the dark town the chip still says "The last 240 blocks", not lit · "Not known" does not say how many blocks its house holds when somebody claims some of them · for P2Pool the card speaks of the key that the pool gives out, and by `who.ts` it is a key and the root of its side chain. Eternal hearth: "0.6 XMR with each block" is the most that is new, and a block that is larger than usual brings less · until about 5 Jan 2027 the column of 2026 is counted on, because by the coins the year turns with block 3,843,248. Grain silo: the stream of lost coins breaks off and jumps every 2.5 s, by the same line of the shader as in the mockup. Both: any number of coins below a billion is believed · a tab that stays open keeps the first answer.
- **Found Low in the second review, and left as it is as well.** Skyline with reduced motion: when a house is picked or the two are joined the card says "of these 240 blocks" and no day, and only the chip above it says "Blocks of 26 Dec 2026". Both reviewers named this one, and "These are blocks of 26 Dec 2026." on the card would settle it · until the scripts of the picture have come, the names of now hang over the still of 26 Dec 2026, as in the first round · on a phone the chip says "The last 240 blocks" until the first answer, not lit, and the card with the day begins at the lower edge. Grain silo: the link "Its formula" does not say that it stands for the 18,849,069 coins too. Eternal hearth calls the same address "The formula in the code". What no line of a `check.mjs` asks, and is right today: that the chip goes out when the feed falls silent after an answer · ", which they do not pass" and the day of an old list in the words below · "432 a day" and the 157,788 in the label of the hearth's drawing.
- **For the frame:** in the still picture it draws a white ring over every place that can be tapped (`page.css`), so over every house of Skyline. The card becomes `aria-live="polite"` in the same change that brings its new words (`frame.tsx`). Whether every screen reader says those words was not tried.
- **For the mempool page:** `moneromempool/who.ts` does not notice when the pools' own lists stand still while the blocks go on. It then says "nobody" of blocks that a pool may have found. Skyline goes dark in that case.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
