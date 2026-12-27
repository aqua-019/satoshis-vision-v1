---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-75
branch: claude/confident-meitner-fj9m8s
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Twin engines, Wind tunnel and Auction stand as approved: one block through two programs, a storm of payments on one block, and a hall with 128 seats."
written_by: cowork
owner: claude-code
---

# HANDOFF — Twin engines, Wind tunnel and Auction

Base: `git fetch origin`, then look whether `handoffs/HANDOFF-XMRIRISH-20261226-68.md` is on `origin/v7` with `status: done`.

- **If it is,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/nifty-lovelace-nf76y2`, the branch of -68, and mind `Before -68 is merged` below. Should that head not build, take its commit `3d2905df6eeda7399787e1c3f139b385f4d12af8`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-75.md` first. The pull request goes into `v7`, never `main`.

**Read first:** section 7 of -68, `How a simulator is added, for -71 to -77`: ten steps, and you follow them. The head of `app/src/v7/sim/page.tsx` lists the files, and `app/src/v7/sim/decoy/` is the example. Then `docs/v7-mockups/pages/README.md`, and the lines of `SHEETS.md` there for these three. Where they and this file differ, this file counts. Nothing is attached.

**Before -68 is merged.** Its frame stands, it builds, and Time tide runs in it. It is being reviewed, so small things in `sim/frame.tsx`, `sim/parts.tsx` and `verify-p-sim.mjs` may still change.

- The stop check counts the open boxes of the handoffs of -68 and -54, too, while you are on that branch. They are not yours: do nothing about them, and leave those files as they are.
- When your three are done, push your branch and look every ten minutes whether -68 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, and take the stills again if `src/stage` or the frame has changed. Only then section 6 and the draft.
- You may resolve every clash in that merge yourself. Where both sides can stand, both stay. A count is counted anew.

Visible on `v7` previews only, until V7 is released. **Six other sessions build simulators at the same time, and others build pages.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Twin engines, Wind tunnel and Auction look and work as approved,** in the frame of -68.
- **What they show is worked out by the rule that they explain,** and the page says that it is a model.
- **Nothing true that the old three say, or let the reader do, is lost without a word.**

## 2 · CONTEXT

Aqua ruled the 20 simulators final on 26 Dec 2026.

| `?p=` | Name | Explains | In `docs/v7-mockups/pages/src/sims/` | The old one |
|---|---|---|---|---|
| `cuprate` | Twin engines | Cuprate | `60-cuprate.js`, `#cupratesim` | `src/protocols/cuprate.tsx` |
| `stressnet` | Wind tunnel | Stress network | `65-stressnet.js`, `#stressnet` | `stressnet.tsx`, `stressnet-model.ts`, `stressnet-chain.ts` |
| `auction` | Auction | Fees | `96-auction.js`, `#auction` | `metaphors.tsx` |

In the mockup one file holds a whole simulator: `scene` is its picture, `dock` its controls, `init` what they do and the sums, `below` the parts under the stage.

**The rules, and what they give:**

- **One file of rules for both of the last two:** 300 kB are free. Above the median M of the last 100 blocks (300 kB at least) a block of B loses (B / M - 1) squared of the reward of 0.6 XMR, and it may have twice M at most. A miner adds a payment as long as its fee is worth that loss. The four fees of today are 20, 80, 320 and 4,000 nanonero a byte. At 300 kB it pays with them to go 0.5, 2, 8 and 100 of 100 above M.
- **Wind tunnel** runs 2,160 blocks, three days. At its start, 140 payments a minute of 1.5 kB at the fee `Normal`: the largest block has 585 kB, the longest wait is 3.4 hours, 0.1% of the reward is given up at most, and the queue is gone after 41 hours. At hour 20 a block has 392 kB and the wait is 3.3 hours.
- **Auction.** Seats are 300,000 bytes divided by the size of an ordinary payment: 128. The highest fee sits first, and of two equal ones the older. The rush lasts 30 blocks, you come after ten, and afterwards it is as quiet as today. With 333 payments a block you wait 36 blocks at the lowest fee, and with the three others you are in the next one. With 1,200 it is 156, 57, 9 and 1.
- **Twin engines** has no sums. A block goes through two programs, and they agree or they do not.

**Live, and where from:**

- Twin engines: state, `release`, `sync` and the sentence `now` of Cuprate from `useStanding("protocols")`.
- Wind tunnel: the size of a payment with FCMP++ from there, too (figure `size`). When it cannot be read as a number, that button goes.
- Auction: the four fees and the price from the hooks of the site. How many choose which fee, how large an ordinary payment is, how many come in a block, and how much of the 300 kB was taken, from the last 240 rows of `/api/feeds?src=blockfees`: on 26 Dec 2026 66, 14, 19 and 1 of 100, 2,327 bytes, 34 and 79 kB.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

- 4 Sep 2014: two blocks with one fingerprint, 514 entries, two of them left out: <https://www.getmonero.org/resources/research-lab/pubs/MRL-0002.pdf>
- Block 202,612: <https://github.com/monero-project/monero/blob/master/src/cryptonote_basic/cryptonote_format_utils.cpp>
- 300 kB, 100 blocks, 0.6 XMR: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- The loss, the most that a block may have, and the four fees: <https://github.com/monero-project/monero/blob/master/src/cryptonote_core/blockchain.cpp>
- The highest fee first, then the older payment: <https://github.com/monero-project/monero/blob/master/src/cryptonote_core/tx_pool.h>

## 3 · SCOPE

**IN**

**A. The three simulators,** each a folder in `app/src/v7/sim/`, called `cuprate`, `stressnet` and `auction`: the stage with its scene, the card, every control and every state of the mockup, the parts below, the stills, the limits.

**B. The sums** stand in a file of their own, without React and without a page, so that the gate can run them in Node. With the mockup's seed they give the mockup's numbers. Every sentence round a number holds for every value: one or many, more or less than half, none at all.

**C. The fixed facts** stand in a `facts.ts` of the simulator, each with its day and its link, and the page shows the link where the mockup does. A fixed fact is a date, a figure, or what a person did. How something works is none: it has to agree with Moneropedia. A fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old three: what they say, and what they let the reader do. What the new ones leave out stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Twin engines.** Good block, bad block, a mistake in one program; two programs or one: six states. `Nobody notices` is the point of it.
- **Wind tunnel.** Payments a minute, what they pay, what kind. It works through three days at once and plays them. The columns, the red line and the three figures below come from the same run.
- **Auction.** With no crowd the page says that the lowest fee gets a seat as fast as the highest. `You` sits or waits where the rules put you. The hall gets seats when the fees pay for them. The table below names blocks and minutes for all four fees. A rise of the price changes the cents and nothing else.

**F. The checks:** no new gate file. `verify-p-sim` finds each folder and asks what all simulators have in common. What only one of yours has to hold stands in a `check.mjs` in its folder, as `decoy/` has one: the sums against the mockup, and what section 5 says of it. `verify-sims`, `verify-reduce` and `verify-chart-legibility` leave the old ones out by themselves: do not touch them. What they held on these three and yours do not hold is named with its subject.

**YOURS:** the three folders above, and those lines of a shared gate that name one of these simulators and turn red. The file of the rules stands in the folder `stressnet`, and Auction reads it from there.

**OUT, whatever happens:** the frame and the parts of -68 · `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/`, `protocol-meta.ts` · the old simulators in `src/protocols/`, which stay in the tree until -69 · the finished layout for phones (7.1). If the frame lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title` · an address with an unknown `p` never opens another simulator.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -75. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#cupratesim`.
- `limits.json` of each: `firstLoadGz` 110,000 at most (Time tide has 105,215), `sceneGz` 6,500 at most for the Auction and 5,500 for the others. The other two are what you measure and a tenth more. No limit of `verify-vitals` or `verify-cls` moves.
- Long sums (a thousand rings, three days of blocks) must not hold up the page: 50 ms in one piece at most on a computer six times slower.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] `verify-p-sim` is green for `cuprate`, `stressnet` and `auction`, at 390 and 1,440 px, with motion and without.
- [ ] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [ ] The rules agree with `blockchain.cpp`: for a median of 300 kB and one of 1 MB, a block of 1, 1.25, 1.5 and 2 times M costs the miner what the program says, to the last digit that the page shows.
- [ ] The wait of the Auction's table is right against a count by hand for 34, 150, 333 and 1,200 payments a block at all four fees, and it never gets shorter when more payments come.
- [ ] Other fees, another mix and another price in a test answer change the Auction's card, table, seats and figures. With a silent feed it runs on with the readings of 26 Dec 2026 and names that day.
- [ ] In each of the six states of Twin engines the two lights, the card and the count say the same.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/learn/sim?p=cuprate`, `/learn/sim?p=stressnet` and `/learn/sim?p=auction`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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
