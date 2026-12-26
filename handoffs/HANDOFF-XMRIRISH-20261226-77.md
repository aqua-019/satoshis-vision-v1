---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-77
branch: claude/eloquent-faraday-7p3huc
base: v7
status: in_progress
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

- [ ] `verify-p-sim` is green for `skyline`, `hearth` and `silo`, at 390 and 1,440 px, with motion and without.
- [ ] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [ ] Test answers with one pool, with five and with twenty give a town whose windows add up to the number of blocks, with the marks of the Network page, and a sentence that is right for each.
- [ ] The twelve years add up to Monero's own formula at the height that ended 2025, within a thousandth, and the share of new coins falls every year.
- [ ] With no loss Bitcoin comes to 21.0 million and never above it: the mockup counts in months and ends 6,600 too high, so count in days. With 1 and 2% lost a year Monero is within a hundredth of 157,788 divided by the loss after 300 years, and with 0.1% it has come about a third of the way.
- [ ] A silent feed leaves the town dark with one sentence, and the other two run on with the coins of 26 Dec 2026 and name that day.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/learn/sim?p=skyline`, `/learn/sim?p=hearth` and `/learn/sim?p=silo`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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
