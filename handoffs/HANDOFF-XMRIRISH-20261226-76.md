---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-76
branch: claude/busy-dirac-i8zz26
base: v7
status: in_progress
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

- [ ] `verify-p-sim` is green for `metronome`, `thermostat` and `lighthouse`, at 390 and 1,440 px, with motion and without.
- [ ] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [ ] The Thermostat's difficulty agrees with Monero's `next_difficulty` for twenty rows of times and work, some of them out of order, to the last digit.
- [ ] Over 60 runs the three waits of section 2 come out, within a tenth.
- [ ] A day in the Metronome has 720 gaps, its three figures are counted from them, and over a hundred days they come to 39, 14 and five.
- [ ] Another hashrate in a test answer changes every number of the Lighthouse, and none of them is negative, endless or without a unit at both ends of the slider.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/learn/sim?p=metronome`, `/learn/sim?p=thermostat` and `/learn/sim?p=lighthouse`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared every section and state with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the rules against their sources, the numbers, and the list of D. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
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
LOG-LINE:
NOTES:

Also give: the base commit · the list of D · every number that the gate compares with the mockup · the size of each script, scene and still · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
