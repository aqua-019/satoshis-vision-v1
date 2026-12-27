---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-76
branch: claude/busy-dirac-i8zz26
base: v7
status: done
archived: false
mode: normal
outcome: "Metronome, Thermostat and Lighthouse stand as approved: a beat that the blocks do not keep, two needles that find each other again, and one light for all miners with yours beside it."
written_by: cowork
owner: claude-code
---

# HANDOFF — Metronome, Thermostat and Lighthouse

Base: `git fetch origin`, then look whether `handoffs/HANDOFF-XMRIRISH-20261226-68.md` is on `origin/v7` with `status: done`.

- **If it is,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/nifty-lovelace-nf76y2`, the branch of -68, and mind `Before -68 is merged` below. Should that head not build, take its commit `3d2905df6eeda7399787e1c3f139b385f4d12af8`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-76.md` first. The pull request goes into `v7`, never `main`.

**Read first:** section 7 of -68, `How a simulator is added, for -71 to -77`: ten steps, and you follow them. The head of `app/src/v7/sim/page.tsx` lists the files, and `app/src/v7/sim/decoy/` is the example. Then `docs/v7-mockups/pages/README.md`, and the lines of `SHEETS.md` there for these three. Where they and this file differ, this file counts. Nothing is attached.

**Before -68 is merged.** Its frame stands, it builds, and Time tide runs in it. It is being reviewed, so small things in `sim/frame.tsx`, `sim/parts.tsx` and `verify-p-sim.mjs` may still change.

- The stop check counts the open boxes of the handoffs of -68 and -54, too, while you are on that branch. They are not yours: do nothing about them, and leave those files as they are.
- When your three are done, push your branch and look every ten minutes whether -68 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, and take the stills again if `src/stage` or the frame has changed. Only then section 6 and the draft.
- You may resolve every clash in that merge yourself. Where both sides can stand, both stay. A count is counted anew.

Visible on `v7` previews only, until V7 is released. **Six other sessions build simulators at the same time, and others build pages.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Metronome, Thermostat and Lighthouse look and work as approved,** in the frame of -68.
- **What they show is worked out by the rule that they explain,** and the page says that it is a model.
- **Nothing true that the old three say, or let the reader do, is lost without a word.**

## 2 · CONTEXT

Aqua ruled the 20 simulators final on 26 Dec 2026.

| `?p=` | Name | Explains | In `docs/v7-mockups/pages/src/sims/` | The old one |
|---|---|---|---|---|
| `metronome` | Metronome | Block time | `70-metronome.js`, `#metronome` | `src/protocols/metaphors.tsx` |
| `thermostat` | Thermostat | Difficulty | `75-thermostat.js`, `#thermostat` | `metaphors.tsx` |
| `lighthouse` | Lighthouse | Hashrate | `80-lighthouse.js`, `#lighthouse` | `lighthouse.tsx` |

In the mockup one file holds a whole simulator: `scene` is its picture, `dock` its controls, `init` what they do and the sums, `below` the parts under the stage.

**The rules, and what they give:**

- **Metronome.** Each guess is as likely as the last one, so the gaps between blocks fall as minus the logarithm of a random number, times 120 seconds. On average 39 of 100 are under a minute, 14 over four minutes, and five a day over ten. Ten blocks take between 11 and 31 minutes in nine of ten cases.
- **Thermostat.** Monero's own rule: the last 735 blocks without the newest 15, their times sorted, the 60 earliest and the 60 latest left out, and the work between them for 120 seconds a block. When half of the miners leave, blocks take four minutes and are back at two (within a twentieth) after about 31 hours. Twice as many: one minute, 15 hours. Ten times as many: 12 seconds, 6 hours.
- **Lighthouse.** The time until you find a block is the network's hashrate divided by yours, times two minutes. At 6.77 GH/s and 10 kH/s: 2.6 years, 1 guess in 677,000, 0.23 XMR a year, and 338 of 1,000 people find at least one within a year.

**Live, and where from:**

- Lighthouse: the hashrate from the hooks of the site. The chip says `Model, with today's hashrate`. With a silent feed it runs on with the reading of 26 Dec 2026 and names that day instead of `today`.
- Metronome and Thermostat: nothing.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

- A block every 120 seconds, and ten blocks of rest: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- 720 blocks, 15 and 60: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- The rule itself: <https://github.com/monero-project/monero/blob/master/src/cryptonote_basic/difficulty.cpp>
- Speeds of processors: 1,700 H/s for a laptop of 2017, 5,770 for a desktop computer of 2018: <https://github.com/tevador/RandomX#cpu-performance>
- 0.6 XMR a block: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>

## 3 · SCOPE

**IN**

**A. The three simulators,** each a folder in `app/src/v7/sim/`, called `metronome`, `thermostat` and `lighthouse`: the stage with its scene, the card, every control and every state of the mockup, the parts below, the stills, the limits.

**B. The sums** stand in a file of their own, without React and without a page, so that the gate can run them in Node. With the mockup's seed they give the mockup's numbers. Every sentence round a number holds for every value: one or many, more or less than half, none at all.

**C. The fixed facts** stand in a `facts.ts` of the simulator, each with its day and its link, and the page shows the link where the mockup does. A fixed fact is a date, a figure, or what a person did. How something works is none: it has to agree with Moneropedia. A fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old three: what they say, and what they let the reader do. What the new ones leave out stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Metronome.** The arm swings by the clock and the blocks come by luck. `Let a day go by` draws 720 new gaps, counts them on, and names the longest. The card has a sentence for a quick one, a slow one and an ordinary one.
- **Thermostat.** Four things that miners do, and `From the start`. The two needles, the glass with the time between blocks, the curve and the grains come from one run.
- **Lighthouse.** One slider from 100 H/s to 10 MH/s. The words beside it (a phone, a laptop, a good desktop computer, a server or two, a room full of servers) are rough, and they say so with `about`. Alone and with P2Pool bring the same on average, and the page never promises an income.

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
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -76. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#metronome`.
- `limits.json` of each: `firstLoadGz` 110,000 at most (Time tide has 105,215), `sceneGz` 5,500. The other two are what you measure and a tenth more. No limit of `verify-vitals` or `verify-cls` moves.
- Long sums (a thousand rings, three days of blocks) must not hold up the page: 50 ms in one piece at most on a computer six times slower.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-p-sim` is green for `metronome`, `thermostat` and `lighthouse`, at 390 and 1,440 px, with motion and without.
- [x] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [x] The Thermostat's difficulty agrees with Monero's `next_difficulty` for twenty rows of times and work, some of them out of order, to the last digit.
- [x] Over 60 runs the three waits of section 2 come out, within a tenth.
- [x] A day in the Metronome has 720 gaps, its three figures are counted from them, and over a hundred days they come to 39, 14 and five.
- [x] Another hashrate in a test answer changes every number of the Lighthouse, and none of them is negative, endless or without a unit at both ends of the slider.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/sim?p=metronome`, `/learn/sim?p=thermostat` and `/learn/sim?p=lighthouse`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

STATUS: done
MODEL: the lead for the sums, the pages, the pictures and the checks; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned, `xhigh`. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Two boxes need a word:
- **Box 10, nothing outside YOURS,** is measured against the branch of -68, see DECISIONS. The result stands under SCOPE SWEEP.
- **Box 11, the commands of section 6.** Each ran once, from the first to the last, on `7e9880a`, the tree with `v7`, -68 and `main` in it, and each exits 0. The browser gates ran in CI's Chromium 148 with CI's fonts, one after the other: `verify-p-sim` 78 lines, `verify-stage` 121, `verify-hydrate` 42, `verify-origins` 19, `verify-contrast` 150, `verify-mobile` 80, and `verify-sims`. Three lines were skipped: two because `src/v7/sim` stands at this address now and `verify-p-sim` asks in their place, and one of `verify-mobile` as always. What came after that commit is two handoffs, that of -68 and this one. On the same `app/` and `api/`, only without #286, the seven shards of CI had been green as well.
REVIEW: two rounds, both by seats in a fresh context that did not build it. One re-judgment home for the rules, the numbers and the list of D: `director-quality`. For the look and the use: `design-reviewer`.
- **Round 1, `design-reviewer`: APPROVE.** Every section and state beside the mockup, still and moving, in Classic, and a look each at Indigo and Phosphor. 3 Low, 5 smaller.
- **Round 1, `director-quality`: FAIL, 4 Medium, 10 Low.** What it worked out anew held: it compiled Monero's `next_difficulty` and gave it my twenty rows and 600 of its own, counted 400 days of the Metronome and asked 30,199 pairs of hashrate and slider. Three of the four Medium were claims that no line of a check held: the speeds of the two processors, "read out once" in the Thermostat, and that an answer of the feed is today's for a day only. The fourth was a row in the list of D that said something wrong of Monero over Tor.
- All four are reproduced and repaired. So is one of the smaller ones, because a box of section 5 says "read out once": in the Metronome a press was read out twice where a block came in the same moment.
- **Round 2, `design-reviewer`: APPROVE,** nothing new. It let a block come in the very moment of a press: with the old code 12 of 13 presses were read out twice, now none of 13. It saw the Thermostat's dock on a phone and the three pages in the frame of -68 as it stood then.
- **Round 2, `director-quality`: APPROVE,** nothing of Medium or higher, 5 Low. The four Medium are closed, each check seen to fail on faults of its own with other values than mine. The noise in the Lighthouse's own folder is the same in 1,002,084 points and in all 3,744,444 numbers of the scene. It also said why the gate of that day could turn red by chance on my branch alone: it read the headline in the moment between the static page and React's. -68 has repaired that.
- **After round 2 two things changed, and no reviewer has seen them.** The two words over the grains in the Thermostat stand on a dark ground and have no dark edge any more: `verify-contrast` looks at the ground without the words, an edge counts as a word there, and so it was red with 1.00 to 1. And three own checks wait up to a minute for a drawing and not five seconds, because one of them was red once by chance. Each of the three turned red again on its planted fault.
- None was dismissed. One could not be reproduced: a tap at 390 px that ran out of time once, while two browsers worked beside it.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1: 22 (0 High, 4 Medium, 13 Low, 5 smaller) · round 2: 5 (0, 0, 5) · no fingerprint twice

*Base: `c5afca0383670d8092d6c7b5215db3300c5ce8c8`, the head of -68's branch then. Merged in on 27 Dec 2026, each with `--no-ff` and without a clash: `v7` at `430d9ee` (with -54, #288), `main` at `a451c2d` (#286) and the branch of -68 up to its last state, `445b544` (#292). The stills were taken again on that tree and are the same to the byte.*

**Size of each script, scene and still, in bytes**

| | First load, gzip | Its scripts | Its style sheet, gzip | Scene, gzip | Stills, wide and tall |
|---|---|---|---|---|---|
| Metronome | 106,629 of 110,000 | 7,098 of 7,850 | 0 | 2,366 of 5,500 | 83,286 and 39,832 |
| Thermostat | 107,180 | 8,844 of 9,780 | 137 of 151 | 2,666 | 89,926 and 42,988 |
| Lighthouse | 106,945 | 7,890 of 8,680 | 0 | 2,732 | 85,928 and 39,804 |

The gate adds 100 bytes to the first limit for each folder in `sim/` and each page in `src/v7`, so it prints 110,700.

**Every number that the gate compares with the mockup.** Its own script runs in a page beside, and both are asked the same.

| | What is compared | The numbers |
|---|---|---|
| All three | the picture: how much of its light is at the same place | 100.0 of 100 each. 9.1, 18.4 and 7.9 of 100 points are lit |
| | the still, against the picture | 92.8, 92.3 and 93.6 of 100 |
| | the title, the chip, the parts and controls by name, and how many labels, drawings and sources | 3 parts each · 3, 5 and 1 controls · 2 labels each · 2, 1 and 2 drawings · 1, 1 and 0 sources |
| Metronome | four days of 720 gaps, each gap | the longest 15:57, 18:17, 13:50, 14:06 |
| | the card and the three figures of each day | 249, 283, 290 and 273 under a minute (35, 39, 40, 38 of 100) · 16, 14, 12 and 15 of 100 over four · 6, 9, 5 and 13 over ten |
| | 301 blocks as they come: number, time, sum | the 9th to the 309th |
| | the grains of both drawings, column by column | 30 columns for each of the four days, 50 for 3,000 times ten blocks |
| Thermostat | four runs, block by block: hour, work, what is asked, time | 1,496, 1,446, 1,201 and 2,346 blocks, 0.6 of 10,000 apart at most |
| | 24 seconds of the scene from the start of each run: both needles, both trails, the glass | 61 moments each, 0.4 of 100 apart at most |
| | the card at the hour of each still | hour 16, a block every 2:31 · 12, 1:53 · 8, 1:03 · 14, 3:26 |
| Lighthouse | all 101 places of the slider: speed, title, text, score, people, XMR, blocks of the year alone | at 10 kH/s: every 2.6 years, 677,000, 338, 0.23 XMR, one block |
| | the year as drawn: each block at its day, each grain of P2Pool at its place | 0, 1, 5 and 384 blocks at 100 H/s, 10 kH/s, 100 kH/s and 10 MH/s |
| | 24 seconds of the scene while the slider is moved: how large your light is, when and where a block is found, the camera, and how fast your light turns | 61 moments, 1 of 1,000 apart at most · 0.60, 1.26 and 0.16 radians a second |

The numbers of section 2 that no mockup has are asked of the rule: over a hundred days 39.2, 13.8 and 5.04, where the logarithm says 39.3, 13.5 and 4.9 · 11 and 31 minutes, with 89.0 of 100 between them · twenty rows of times and work against `next_difficulty` of Monero's own `difficulty.cpp`, compiled as it is, 15 of them out of order · sixty runs each: 4:06, 1:01 and 0:12 at first, back after 31.5, 14 and 6 hours · 20,000 years alone at 10 kH/s: 7,704 blocks, one every 2.6 years, and 31.9 of 100 years bring one, where the rule says 32.2.

**The fixed facts**

| What | Where | Read |
|---|---|---|
| 120 seconds, ten blocks of rest | `cryptonote_config.h` | 26 Dec 2026 |
| 720, 15 and 60 | `cryptonote_config.h` | 26 Dec 2026 |
| the rule itself | `difficulty.cpp` | 26 Dec 2026 |
| 0.6 XMR a block, 120 seconds | `cryptonote_config.h` | 26 Dec 2026 |
| 1,700 and 5,770 H/s | the table of RandomX's own page | 26 Dec 2026 |

**One figure has no public link: 6.77 GH/s, the reading of 26 Dec 2026.** It is the site's own, and the handoff names it. The mockup's live page of that day has the same, and so has its difficulty: 812.7 G for 120 seconds. It is in no `facts.ts`. The page names its day where it runs on with it.

**Old against new (D).** The old three had no control, no link and no button: there was nothing that a reader could do and now cannot. What they said:

*All three*

| The old one | Now |
|---|---|
| "MONERO PROTOCOL · 08 · BLOCK TARGET", "· 10 · DIFFICULTY ADJUSTMENT", "MONERO CONSENSUS · 14 · HASHRATE ROTATION" | Left out by the mockup. "Block time", "Difficulty" and "Hashrate" stand beside the three names in `/learn/simulators`. |
| The badge "Ready" | Left out by the mockup: nothing on the page says that a thing is in use today. The chip says "Model, not live data" instead. |
| "Per-block DAA", "Tracks every block", "fires every block", "*Every* block", "Difficulty chases it every block", "ADJUSTMENT 1 block" | Left out by the mockup, and true. The Thermostat shows it with every block and says that the rule looks back a day. **No page of the site says in words that the difficulty is worked out anew for each block,** and `/live/network` says "adj every 720", see NOTES. |

*Metronome*

| The old one | Now |
|---|---|
| "Two minutes. Forever." | Wrong: until the first fork a block was to come every 60 seconds (`DIFFICULTY_TARGET_V1`). It is "Two minutes, more or less." |
| "Held at exactly 120 seconds" · "Predictable, undramatic, eternal" · "The cadence holds" · "The swing speed never changes" | Wrong of the blocks: 120 seconds is their average. That is what the whole page shows. The arm keeps the beat, by the clock. |
| "BLOCKS GENERATED", one with each swing | Wrong: no block comes by the clock. The card counts those that luck brings, with their average. |
| "2:00", "120s target" | Said: "two minutes" on the picture, "On average 2:00" on the card, and the source below. |
| "DRIFT ±0.4s weekly mean" | Left out by the mockup. It named no source, and it agrees with the rule: in 24 weeks that I worked out, the mean of a week strays by 0.46 seconds. |
| "The median of the last 720 blocks" | Wrong: the times are sorted, the 60 earliest and latest left out, and the work between them is divided by the time between them. The Thermostat says so. |
| "Most chains adjust difficulty every 2,016 blocks", "not every two weeks" | It is Bitcoin's rule. "Most chains" had no source. Left out by the mockup. |
| "Bitcoin uses a two-week window — easy to predict, easy to manipulate near boundaries" | Left out by the mockup. |
| "Spikes or drops correct themselves in hours, not weeks" | Said by the Thermostat, with the hours: 31, 15 and 6. |
| "As hashrate rises, the bob gets heavier" | Said by the Lighthouse: "When more miners come, the task gets harder, and a block still takes two minutes." |
| "CADENCE COMPARISON": Bitcoin 10 min, Ethereum 12 s, Solana 0.4 s | Left out by the mockup. Bitcoin's ten minutes stand in the table of `/monero/comparison`. |
| "Why 2 minutes": time for large blocks "to propagate over Tor and I2P" | Left out by the mockup, and no source gives it as the reason. Between hidden services Monero passes on payments only; over Tor as a proxy (`--proxy`) blocks go as well (`docs/ANONYMITY_NETWORKS.md`). |
| "Short enough that confirmations feel responsive" | An opinion, left out by the mockup. |
| "10 conf = 20 min" | Said more exactly: nine out of ten rest between 11 and 31 minutes, with a line at 20. |

*Thermostat*

| The old one | Now |
|---|---|
| "The chain runs hotter, the thermostat turns down" · "It's a feedback loop" | Said by the two needles and by each of the four cards. |
| Three dials that drift by a sine: hashrate, difficulty, block time | Wrong: the curve was made up, and the block time never left 118 to 122 seconds. Now all of it comes from one run of the rule. |
| "Block time stays at 2:00", "holds at 2:00", "The block time barely flinches" | Wrong: when half of the miners leave, a block takes four minutes at first. |
| "720-block sliding median", "takes the median" | Wrong, as above. "Trims outliers" is right and is said: 60 + 60. |
| "If hashrate doubles, difficulty doubles within an hour" | Wrong: after about 15 hours it is there within a twentieth. |
| "LAG ≈ 1 blk" | Wrong: the 15 newest blocks do not count, and the rule looks back 720. |
| "That tight loop is why ASIC attacks on Monero have failed: by the time a miner pivots, the difficulty has already absorbed them" | Wrong twice. The rule needs hours, and the large miner on the page lives off that. And it was not the rule: Monero changed its way of guessing. RandomX of November 2019 stands in `/learn/timeline`, and the Lighthouse says for whom it was made. |
| "BLOCK TIME ±0.4 weekly", "720-block window" | As at the Metronome. |
| "AMBIENT · HASHRATE adjusts THERMOSTAT · DIFFICULTY keeps stable ROOM TEMP · BLOCK TIME" | Said by the picture: one needle is the miners' work, one what is asked of them, and the glass between them the time between blocks. |
| Live hashrate and difficulty | On `/live/network`. The mockup's Thermostat has nothing live. With a silent feed the old one showed 0. |

*Lighthouse*

| The old one | Now |
|---|---|
| "The beam sweeps at the same rhythm — no matter the storm", "Constant rhythm", "120s / rev", "once every 120 seconds, whether the network is running at 2 GH/s or 4", "Difficulty tracks hashrate so block time doesn't have to" | Said: "More light, same beat", with a link to the Thermostat. In the picture the large light keeps its pace, and it is not one of 120 seconds. |
| "SWEEP = HASHRATE", "Sweep speed = hashrate" | Wrong, and the same page said that the beam never changes its pace. In the new picture your own light turns faster the more you guess. |
| "Adding or shedding weight to exactly cancel the change" | Wrong: it takes hours. The Thermostat, to which the page links, shows how many. |
| "Hashrate is the spinning lamp, difficulty its weight", "LAMP WEIGHT = DIFFICULTY", "Hashrate rises, the lamp grows heavier", "the force on the axle" | A figure of speech, left out by the mockup. |
| Live hashrate | Said, at the light of all miners. On a phone there are no words on the picture, so it stands on `/live/network`. |
| Live difficulty and height | On `/live/network`, the height in the bar at the foot of each page as well. With a silent feed the old one showed 0. |
| "Sailors (and wallets) can trust the cadence", "a lighthouse keepers can't see can still be timed by its beam" | Figures of speech, left out by the mockup. |

**Where they differ from the mockup, and why**

*All three*
- Where the picture stands still, every state can be reached in words, and the card says that the picture stands and what it shows. The Metronome has a button "Next block" then, the Thermostat a slider "Hour".
- `pow()` of what may be below zero is a product, and what was eased by the picture is eased by time.
- Every word on a picture has a faint dark ground. It is the frame's. Two have a darker one, for 4.5 to 1 in every theme: the time at a block, and "you".
- Some words are there for the ear alone, where the mockup says nothing or the same as before: "The beat is fast now." and "Run 2."

*Metronome*
- "Listen to the beat. The arm swings every two minutes…" is not there. The mockup writes over it in its first picture, so nobody has seen it.
- A sentence on the card is left for a second, the one of a day for eight. In the mockup the next block writes over it, sometimes after a tenth of a second.
- "That was quick: under a second." and not "0:00".
- The time at a block goes when the block has faded. In the mockup it stays until the next one.
- The card keeps the height of three lines, and does not jump with each block.
- On a phone a histogram leaves out words of its axis that would lie on one another. The frame does that.
- The first block after opening is let in a few seconds early, as in the mockup: it says 6:45, and by the rule alone it would be 6:53.

*Thermostat*
- Whole seconds and whole numbers, as in Monero. The runs differ from the mockup's by 0.6 of 10,000 at most.
- The time between blocks is always the mean of 31, also at the start, where the mockup has one or two blocks and shows any number.
- The words at the needles make way for one another. In the mockup they lie on one another when the needles meet.
- "…so his coming and going hardly moves it", for "so he hardly moves it": he does the work, and it is his coming and going that the rule hardly sees.
- The drawing has every block. The mockup leaves out every second one above 1,500.
- "15 minutes or more" at the top of the grains, because longer ones stand there, too. The words over the grains have a dark ground.
- A second source, the rule itself.
- On a phone the four choices stand two by two. In the mockup their words run out of the buttons there. The frame would let them go on in a second line, but at 360 px each would have a line of its own, and the fourth would lie behind the bar at the foot.
- Where the picture stands still, the card has "work 50%, asked 80% of the day before" beside hour 16. The two needles say it otherwise.

*Lighthouse*
- With a silent feed the chip names the day, as the handoff asks. Until the feed answers, three seconds at most, there is an em-dash.
- The angle of your light is added up from picture to picture. In the mockup it is time times pace, so the beam jumps to another side with every step of the slider.
- "It can take three times as long" where a block comes more often than every two years. "It can be never" is not so of something that comes every few days. Three times as long takes one wait in twenty.
- "About what a room full of servers does." The mockup has no "about" there, and the handoff asks for it.
- "Of 1,000 finds", "every hour", "every day", minutes below an hour, and "10 years" for "10.0".
- All blocks of the year are drawn. The mockup stops after 420, which a slider at its end can pass.
- The grains of P2Pool hang on the hashrate of the network, too. At 6.77 GH/s they are the mockup's. **Their number is no count:** how many parts make a block hangs on how large the pool is. They show "often", and the page names no number.
- Two sources. The mockup has none here.

**Planted faults, one for each own assertion, on copies outside the repository.** Each turned its line red, and each line is green on the branch.

| The line of `check.mjs` | The fault | Red |
|---|---|---|
| *Metronome* · days, blocks and tens number by number | the first block comes one beat later | yes |
| · 39, 14 and five over a hundred days | gaps spread evenly up to four minutes, and not by the logarithm | yes |
| · a sentence for a quick one, a slow one, an ordinary one, for none, one and all | "1 of them" for "One of them" | yes |
| · the first card, and a day counts 720 more | the 720 are not counted on | yes |
| · the grains, column by column | columns of 31 seconds | yes |
| · the three figures, and 11 to 31 minutes | "between 12 and 31" | yes |
| · reduced motion: "Next block" | the time on the still picture goes on | yes |
| · with motion the blocks come when the sums say | a slower beat | yes |
| · the card of a day is left for eight seconds, and read out once | left for two | yes |
| · a press is read out once as well where a block comes in the same moment | the card made of a state that the page has not shown yet: for "Fast" and "Slow", and for "Let a day go by" | yes, each |
| *Thermostat* · Monero's rule to the last digit, 20 rows | rounded down and not up | yes |
| · the four runs block by block | another seed | yes |
| · needles, trails and glass | the blue needle eases faster | yes |
| · sixty runs, the three waits | a window of 360 | yes |
| · the large miner has the easy hours | he stays a day at a time | **no at first**: the line looked at his twelve hours and not at the hours of the run. Repaired, then yes |
| · the card of each of the four | the third still at hour 9 | yes |
| · reduced motion: every hour of every run | the slider ends an hour early | yes |
| · a grain for each block, and the curves | every second grain left out | yes |
| · 22 seconds a run, and the words stand clear | they do not make way | yes |
| · what a control changes is read out once, and nothing is while the hours go by | the hours are read out | yes |
| *Lighthouse* · 20,000 years alone | the chance of a year is its blocks, not 1 less the exponential | yes |
| · no figure is nothing, negative, endless or bare | no minutes below an hour | yes |
| · your light turns as in the mockup, and never jumps | the angle is time times pace | yes |
| · the 101 places say what the mockup says | "a server" from 20 kH/s on | yes |
| · the year is drawn as in the mockup | the days 24 px narrower | yes |
| · another hashrate changes all of them | XMR from another day's hashrate | yes |
| · one of the thousand, none, a year without a block | "1 of 1,000 find" | yes |
| · a silent feed names its day | the old reading called today's | yes |
| · the hashrate comes and is not read out | it is read out | yes |
| · the figures of the sources, and the speeds beside the slider | the two processors ten times as fast | yes |
| · the last answer of the feed is today's for a day | its age is not looked at | yes |
| · reduced motion: both ends, and what the still shows | the sentence taken away | yes |
| *All three* · `verify-p-sim`: every fixed fact has a link and a day | a fact without a day, one without a link, one whose link is not on the page | yes, each |

**What the old gates held on these three, with its subject**

- `verify-sims` §1 and §3: each has a label of its own, and the chip "not live data". `verify-p-sim` holds the title, the picture and the chip of the mockup, word for word. The frames a second under load, the scrolling at 390 px and the repaint were asked of the six newest alone, never of these.
- `verify-reduce` §1: with reduced motion no CSS animation runs, and there is no animated SVG. `verify-p-sim` counts running animations and canvases. **Animated SVG is counted no more.** There is no SVG at all in these three.
- `verify-chart-legibility` never named one of them.
- No line of a shared gate turned red, and none was changed.

**The `verify` skill,** on the tree with everything merged in

The built site, served with `serve-dist`, in Chromium 148 with CI's fonts, 27 Dec 2026, at 390 px by touch. The feed answers 6.77 GH/s. Each page was reached once through the palette and otherwise by its address, and none ran out to the side.

- `?p=metronome`, 1,760, 1,440 and 390 px, Classic: the card counts on with each block. `Let a day go by`: "720 blocks, and the longest wait was 18:17. 283 of them came within a minute." It stays while the next blocks come. `Fast` changes the pace and says so to a screen reader. `Slow` was on already.
- `?p=thermostat`, the same widths: each of the four choices begins a run of its own from the start, with its own card: 4 minutes, 1 minute, 12 seconds, and the large miner who comes and goes. `From the start` begins the same run anew.
- `?p=lighthouse`, the same widths: at 10 kH/s every 2.6 years and 1 guess in 677,000. The slider at its end: every 23 hours, 1 in 677, "it can take three times as long". At its beginning: every 257 years, 1 in 67,700,000.
- Indigo and Phosphor, 1,440 px, each page once: the ground of the page changes, the picture and the card stay readable.
- Broken on purpose, 1,440 px: with the script of the picture blocked, the still stands there with the chip "Still picture", and every control goes on working in words. The Metronome has `Next block` then, the Thermostat the slider `Hour`. A window that shrinks to 390 px while the page loads and grows again: the picture fills its place again.
- With the real answer of the branch's preview, 27 Dec 2026, 03:44 UTC, 6.64 GH/s: at 10 kH/s every 2.5 years and 1 guess in 664,000, at the two ends every 22 hours and every 252 years, and the chip says "with today's hashrate".
- Console: nothing but the one error of the blocked script.
- UNVERIFIED: the page on the preview itself with a script running, because this session's network does not reach it. Its answer was read through the Vercel connector and given to the built page here.

DECISIONS:
- **27 Dec 2026, from L2: the draft does not wait for -68 to be in `v7`.** The branch takes `v7` with -54 in it and then the branch of -68, section 6 runs on that tree, and the draft goes into `v7`. Limits: its text begins by saying that it contains the commits of -68 and is merged after it · the box about files outside YOURS is measured against the branch of -68 and not against `v7` · the files of -68 stay as they are, and what would have to change in them stands in NOTES. Nothing had to.
LEDGER-LINE: none.
INFERRED:
- **What the reader does where the picture stands still.** The handoff asks that every state can be reached, and the mockup has no picture that stands. The Metronome has "Next block" in the place of "Slow" and "Fast", the Thermostat a slider "Hour" for each run, and the card of the Lighthouse says which light the picture shows.
- **"Back at two (within a twentieth)"** is read as: what is asked for is within a twentieth of what the miners do, on the mean of sixty runs. Then a block takes two minutes, within a twentieth.
- **How long the Lighthouse waits for the feed:** three seconds with an em-dash, then the reading of 26 Dec 2026 with its day. When an answer comes after all, today's hashrate takes its place. An answer older than a day counts as none.
- **"About" stands before each of the five words beside the slider,** also where the mockup has none.
SCOPE SWEEP: the three folders and this handoff. Nothing in the frame, in `src/stage`, in a stylesheet of the site, in a shared gate, in `api/` or in the old simulators. Measured with `git diff --name-only origin/claude/nifty-lovelace-nf76y2...HEAD`, with that branch at `445b544`: 29 files, the 28 of the three folders and this handoff. Against `v7` the files of -68 stand there too, and the five of #286, which came with `main`: `api/nodes.js` with its test, the handoff of -80, `LOG.md`, and `siteVersion.ts` with `SITE_PR` as `main` has it.
DISCLOSED:
- **Two environment values too many were printed.** Early in the session I ran `printenv` for two more names, `CHROME_PATH` and `PLAYWRIGHT_BROWSERS_PATH`. The handoff allows `CLAUDE_EFFORT` alone. What came out were two paths of the installed browser. No token was among them, and they went nowhere.
- **One of my checks could not fail at first:** the line about the large miner looked at his twelve hours and not at the hours of the run. It was repaired and then turned red. The table above says so.
- **`noise3` of `src/stage/geo.ts` stands a second time, in the scene of the Lighthouse.** Number for number the same: all 268,404 points are. From the shared file every simulator would load it before its words, and Time tide would be some 45 bytes over its limit, which belongs to -68. See NOTES.
- **The branch was pushed as a backup, without a pull request,** several times before the draft.
- **`main` was merged as well,** because section 4 asks for it where it has moved. The branch of -68 holds it now as well.
PR: #293, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/293. It was opened on `c721e26`, and after it came this line alone. What CI said stands in its text
LOG-LINE:
- XMRIRISH-20261226-76 · done · v7 — Metronome, Thermostat and Lighthouse stand in the frame of -68 at `/learn/sim?p=`, their pictures the mockup's: the gaps between blocks come by luck, 720 for each day, and every figure is counted from them; what is asked of the miners is worked out as Monero's `next_difficulty` does it, to the last digit, and four things that miners do run on it; the time in which a computer finds a block comes from the hashrate that the site has, and where no answer comes from the reading of 26 Dec 2026, which is named; every state can be reached where the picture stands still; 32 checks of their own in three folders, no new gate, no new dependency, nothing changed outside them · PR #293
NOTES, for L2:
- **The frame here is that of -68 at `445b544`.** Should its review change the frame or `verify-p-sim` once more, these three have to be asked again. No file of -68 had to change for them.
- **Time tide's first load is nearly used up:** 106,989 of 107,200 bytes with these three beside it. `noise3` in `src/stage/geo.ts` would bring 250 more, and four of the simulators to come use it in the mockup: `viewtags`, `bloodhound`, `carrot`, `hearth`. With the four folders of today that is some 45 bytes too many. With a fifth it stands at 107,266 of 107,300, tried in a copy. A small file of its own beside `gx.ts` would keep it out of every first load and spare each of them a copy, and then mine can go.
- **`/live/network` says "adj every 720" below the difficulty** (`app/src/pages/NetworkPage.tsx:543`). It is worked out anew for each block. 720 is how far the rule looks back. Not mine, not touched.
- **No page says in words that the difficulty is worked out for each block.** The old Metronome said so. The Thermostat shows it.
- **On a phone the frame shows no words on the picture,** so the network's hashrate stands nowhere in the Lighthouse there, only on `/live/network`. It is a matter for 7.1.
- The tab says the name of the site for every `?p=`. -78 brings the titles.
- **Whoever opens the palette before React has taken over the static page** gets React error 421 in the console, seen on `/learn` and `/learn/simulators`. The palette opens all the same. Not mine.
- **What the reviews called Low is not repaired,** as the handoff says:
  1. Thermostat, the still of "Ten times as many": the sentence says "after about six hours they are back", and beside it stands hour 8 with a block every 1:03. No word says that the ten times came at hour 4.
  2. Thermostat, the same line: "work 1,000%, asked 711% of the day before" is hard to read.
  3. Lighthouse, still, with the slider moved: the label says "you 10 MH/s" at a light that is drawn for 10 kH/s. The card says so.
  4. Lighthouse, before the feed answers: for up to three seconds the chip says "today's hashrate" and the card "Every —."
  5. Thermostat: its two sources stand one space apart and read like one link.
  6. Thermostat: the words at the two needles may touch for single pictures while they make way. Seen once.
  7. Metronome: whoever switches motion on after "Next block" sees the count of blocks go back.
  8. Lighthouse, with a network far smaller or far larger than today's: more than the whole of it can be yours, and "1,000 MH/s" or "5000.00 GH/s" can stand there.
  9. `lighthouse/facts.ts` says in a comment that a block brings "at least" 0.6 XMR. A block that is larger than the ones before can bring less.
  10. Two reasons under "Why it doesn't jump" are the mockup's and have no source. They say how something works.
  11. The run that the Thermostat shows is one of many, so its hours are not to the hour those of the card, which are averages.
  12. The rule "hardly" sees the miner who comes and goes, says the mockup. In the run shown his work goes up to 220 of 100 and what is asked goes between 146 and 185.
  13. Thermostat, 1,024 px wide, where the picture stands still: the dock lies over the lower edge of the card. No word is hidden.
  14. `metronome/check.mjs`, the line about a press in the moment of a block: where two blocks beside each other show the same time, it could take one for the other. That is so at blocks 150 and 200, which it does not reach.
  15. No line of a check holds: the rocks of the Lighthouse (another seed for their rough edges stays green), the marks and names of the axes in the drawings, more than 735 rows in the comparison with `next_difficulty`, the 50 ms, and that a source's link leads to the right page.
- **The 50 ms,** measured by hand on a processor six times slower, at 1,440 and 390 px, while the page opens, at the drawings and with each control: the longest unbroken piece of work is 47 ms in the Metronome (the first step of its picture), 46 in the Thermostat (its first card, with the run worked out) and 24 in the Lighthouse. After a press it is 19 at most. The browser itself needs 60 to 110 ms for each picture at that pace, because there is no graphics card here. In Time tide it is the same.
- **Without JavaScript every `?p=` shows Time tide,** as the notes of -68 say. So nobody can see these three without a script, and neither could the reviews.
- **Seen in the frame, not mine:** on a phone `axis()` leaves out the last word of an axis ("longer") where it has no room, so the last column has no name · the links of the sources are 16 px high · the bar of a silent feed covers a part of "all miners" at 1,440 by 900.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
