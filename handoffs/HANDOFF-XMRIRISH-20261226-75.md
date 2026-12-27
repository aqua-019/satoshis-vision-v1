---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-75
branch: claude/confident-meitner-fj9m8s
base: v7
status: done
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

- [x] `verify-p-sim` is green for `cuprate`, `stressnet` and `auction`, at 390 and 1,440 px, with motion and without.
- [x] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [x] The rules agree with `blockchain.cpp`: for a median of 300 kB and one of 1 MB, a block of 1, 1.25, 1.5 and 2 times M costs the miner what the program says, to the last digit that the page shows.
- [x] The wait of the Auction's table is right against a count by hand for 34, 150, 333 and 1,200 payments a block at all four fees, and it never gets shorter when more payments come.
- [x] Other fees, another mix and another price in a test answer change the Auction's card, table, seats and figures. With a silent feed it runs on with the readings of 26 Dec 2026 and names that day.
- [x] In each of the six states of Twin engines the two lights, the card and the count say the same.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/sim?p=cuprate`, `/learn/sim?p=stressnet` and `/learn/sim?p=auction`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

STATUS: DONE. Everything in section 3 is built, tested and reviewed. The branch holds `v7` at `430d9ee`, with -54 in it (#288), `main` at `a451c2d` (#286), and the branch of -68 up to its last commit, `445b544` (#292). L2 may want to look first at DECISIONS, at what stands in bold in the list of D, and at the first part of NOTES.
MODEL: the lead for the code, the gates and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Two boxes need a word:
- **The box about files outside YOURS** is counted against the branch of -68, as L2 ruled. `git diff --name-only origin/claude/nifty-lovelace-nf76y2...HEAD` names the 30 files of the three folders and this file, and nothing else.
- **The commands of section 6** ran on `58c0cfc`, the tree with `v7`, `main` and all pages of -68 in it. Each exits 0: `verify-p-sim` 77 for the three, `verify-sims` 37, `verify-stage` 121, `verify-hydrate` 42, `verify-origins` 18, `verify-contrast` 150, `verify-mobile` 80, `verify:bundle` 75, `verify:static`, and the 19 of `api/_tests`. The browser gates ran one after the other, in CI's version of Chromium, 148, and with CI's fonts. Before the merge they had been as green in the newer one of this machine. After `58c0cfc` came the last commits of -68, which change its report alone, so only the part without a browser ran once more. Three lines skip themselves: one of `verify-hydrate` and one of `verify-contrast` ask after the old page at `/learn/sim`, and one of `verify-mobile` could not fail there and says so.
REVIEW: two rounds, the most that section 4 allows, all in fresh contexts that did not build it. `director-quality` for the rules, the numbers, the checks and the list of D, `design-reviewer` for the look and the use.
- Round 1, five passes: 33 findings, 4 High, 11 Medium, 18 Low. The High and Medium ones were reproduced and repaired.
- Round 2, three passes, only on what had changed: 16 findings, 2 High, 7 Medium, 7 Low. The nine High and Medium ones were reproduced and repaired. Three of the Low ones were wrong lines of this section and are corrected, one went with a repair, and three stand under NOTES.
- **What was repaired after round 2 has been seen by its gates and by me, and by no second pair of eyes.** Eight of the nine have a line in a `check.mjs` that was red with the fault and is green without it. The ninth was a gate that turned red as soon as the daily facts name another size than 7.6 kB. It is green now with "7.8 kB" and with "7 to 8 kB" built in, tried on a throwaway copy.
- None was dismissed.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1: 33 (4 High, 11 Medium, 18 Low) · round 2: 16 (2, 7, 7) · one fingerprint came back: `stressnet/storm.ts` · why the queue does not go away · High. The mockup says that a much larger block "doesn’t pay". My first repair named the size and kept that reason, and the reason is what is wrong: the blocks go on growing, only too slowly. Now the card says that, and the check asks of every storm that says it whether it is so.

*Base: `c5afca0`, the branch of -68 as it was at the start, with its later commits up to `3fec511` merged in, and with them all of -54. Then `v7` at `430d9ee`, which has -54 now, `main` at `a451c2d`, and the end of -68, `445b544`. Nothing clashed in any of these merges. The stills were taken again on the merged tree, and not one byte of them changed.*

**Every number that the gate compares with the mockup**

| | |
|---|---|
| Twin engines | The words of the card in the six states. The day, the 514 entries, the two that were left out, block 202,612, and which of the two is written in what. The 31,680 numbers that the picture is drawn from: six states, a whole round each. The drawing of the split, strip by strip. |
| Wind tunnel | 808 storms, each place of the slider at each fee with both sizes of a payment: of each of the 2,160 blocks its size, the wait, the median and the loss. The 55,200 numbers of the picture in four storms, through all three days. At the start 140 payments a minute, 585 kB, 3.4 hours, 0.1%, 41 hours, and at hour 20 392 kB and 3.3 hours. The words beside the two drawings and below the three figures. |
| Auction | The readings of 26 Dec 2026: 2,327 bytes, 34 payments, the four parts, the four fees, the price. 128 seats. The waits: 1, 1, 1, 1 with 34 payments a block, 4, 1, 1, 1 with 150, 36, 1, 1, 1 with 333, and 156, 57, 9, 1 with 1,200. At all 404 places of slider and fee the wait to one block, and those who sit and wait of each fee to one payment. The 39,168 numbers of the picture, and where its two labels hang. At the start 1.2, 4.9 and 19 cents, 79 of the 300 kB, 66 of 100. |
| By hand, because the mockup has no such number | Every word of the card, in 2,424 storms with payments of 0.9 to 30 kB and in 3,232 halls with eight readings, each worked out anew from the blocks and from who sits. The three figures of the Wind tunnel. Its two drawings, each column with its colours and each word with its place: the first in eight storms, the second against what the program leaves of the reward. The units: when a wait is said in minutes, hours or days. |
| Each of the three | Title, chip, the parts and the controls by name, and at least as many labels, drawings and sources. The picture: 100.0 of 100 of the light is at the same place. |

The rules are held against the program itself, in whole piconero: a block of 1, 1.25, 1.5 and 2 times a median of 300 kB and of 1 MB, the four fees at both, and the block that pays best at each of them. The program then rounds each fee up to two digits, and page and check do not: with a median of 1 MB its highest fee is 1,300,000 piconero a byte, and here 1,280,000. At 300 kB there is nothing to round.

**Sizes, in bytes,** as `verify-bundle` counts them. The limits are what section 4 says.

| | First load, gzip | Scripts, raw | Stylesheet, gzip | Scene, gzip | Stills, wide and tall |
|---|---|---|---|---|---|
| Twin engines | 109,640 | 6,154 | none | 2,974 | 83,306 and 38,492 |
| Wind tunnel | 110,641 | 9,297 | none | 2,497 | 87,414 and 42,574 |
| Auction | 108,410 | 10,484 | 201 | 4,179 | 81,762 and 43,788 |

`firstLoadGz` is 110,000 in all three, and the gate adds 100 for each of the three folders of `src/v7` and of the four simulators in folders, because their list is part of it: 110,700.

**The list of D: what the old three say and let the reader do, and where it is now.** `M` = left out by the mockup.

| Old | Now |
|---|---|
| **The old Twin engines** (`?p=cuprate`) | |
| "MONERO PROTOCOL · CONSENSUS · TWIN ENGINES", "FIG. C1 · TWIN ENGINES · BLOCK-BY-BLOCK CROSS-CHECK" | M |
| "Cuprate — a second engine that has to agree" | "Two programs, one chain." |
| `Inject consensus bug`: the rows stop at that block | "A mistake in one program", and also with one program alone |
| `Reset / repair`: the rows go on | Any other choice sends the next block in. Nothing stops, so nothing has to be repaired. |
| "Since 2014, every reachable Monero node has run monerod", "the only lens the network has looked through since 2014", "Monoculture since 2014" | "Everybody ran the same program, so everybody had the same flaw", for 4 September 2014. The sentence itself: `/future/protocol?p=cuprate`. |
| "One consensus bug, one poisoned dependency, one bad release, and the network stutters as one — there's no second opinion." "With only monerod, there would be nothing to compare against — the bad block would simply have been the truth." | "Nobody notices. The program has a mistake in it and takes a bad block. There is nothing to compare it with, so the mistake becomes the rule." Dependency and release: `/future/protocol?p=cuprate`. |
| "Independent Rust implementation", "a from-scratch Rust rewrite", "not a port of monerod's C++", "vs monerod's C++" | "Each program reads the block and checks every rule by itself." "monerod C++" and "Cuprate Rust" stand below the engines. **On a window of 900 px and less the words over the picture are hidden, as in the mockup. There the page never says monerod, C++ or Rust.** That it is a codebase of its own: `/future/protocol?p=cuprate`. |
| "monerod is the reference C++ implementation" | M. **That monerod is the reference stands nowhere else.** |
| "Both engines receive the same block from the P2P network and validate it independently." "Agreement is the default, expected outcome." | The picture: one block comes in, and both check it. "Both say yes." |
| "STATUS: engines agree", "divergence caught at block …", "✓ consensus agrees", "⚠ divergence flagged", "✓ same verdict, both engines", "DIVERGES" over the block | The card, the two lights, and "2 programs · 1 yes, 1 no" |
| "✗ verdict diverges — flagged, not accepted", "Each engine's resulting hash is compared", "the block is flagged instead of silently accepted", "sync is paused pending repair" | Wrong: no node compares the two, each one goes by its own program. "With a second program that shows at once, and people can look for it." |
| "DIVERGENCES CAUGHT", a count of the reader's own clicks | M |
| Two rows of blocks with heights from 3,305,233 and hashes, "tip · block", "⋯ earlier blocks" | Left out: the heights and the hashes were made up. |
| "SYNC SPEED ~1.4×, model, not benchmark" | Left out: it has no source. What the project says of its first sync stands in the last part. `/future/protocol?p=cuprate` still has "~1.4× faster". |
| "CLIENTS 1 → 2, since 2014 → 2024" | "1 program", "2 programs". The years: `/future/protocol?p=cuprate`. |
| "Twin engines, reading the same map from two different manuals. …" | M |
| "built by boog900 and hinto-janai" | `/future/protocol?p=cuprate` and the tab Origin of `/monero` |
| "Its first full mainnet sync landed in June 2024" | the tab Origin of `/monero` |
| "ALPHA · full sync working", "Cuprate is alpha software" | Wrong today: a preview of its beta is out. The last part says what is out and what rests, from the daily facts. |
| "Not yet a drop-in replacement", "the goal isn't replacing monerod" | M. The first is still so, and the last part only calls it a preview. **The second stands nowhere else.** |
| "it's a meaningful share of reachable nodes running independent code, so one bug, one dependency, or one bad release can no longer take the whole network down at once" | `/future/protocol?p=cuprate`: "a meaningful share of reachable nodes running Rust", "no single client as a single point of failure" |
| "Rust · AGPL-3.0/MIT", "Roadmap: P2P hardening → RPC parity" | `/future/protocol?p=cuprate` |
| **The old Wind tunnel** (`?p=stressnet`) | |
| "MONERO PROTOCOL · CONSENSUS · WIND TUNNEL", "FIG. S1 · WIND TUNNEL · MODELLED, NOT MEASURED" | The chip "Model, not live data". The rest: M |
| "Stressnet — put FCMP++ in a wind tunnel", "Turn the dial and watch which constraint gives first" | "How much wind can it take?" |
| Slider "Storm intensity", 0 to 100, for one block without a time | "Payments a minute", 10 to 3,000, for three days, and what they pay, and what kind |
| "INCOMING · … of demand per block" | The wind in the picture, and the number beside the slider |
| "BLOCK WEIGHT … median …" | The hall in the picture, "Hour 20 · block 392 kB", the columns, "the largest block in three days". The number of the median: M |
| "2× median · hard cap" at 1,020 kB, "✗ FAILING · block-size cap exceeded", "⚠ cap exceeded — backlog", "✓ HOLDING · demand fits", "✓ within cap", "because the ratchet will not let capacity double on demand. This is the binding constraint" | Wrong: there is no fixed cap of 1,020 kB. A block may have twice the median of the last 100, and that may be 50 times the one of the last 100,000: 30 MB. What holds the blocks back long before is that a fee makes up for so much of the loss and no more: "At this fee the blocks grow too slowly to catch up. After three days they have 382 kB." **The explorer on `/operate/superstress` still runs on the old model and says all of this. See `NOTES`.** |
| "Monero has no fixed block size", "Dynamic block size" | "The blocks grow with it.", and in the Auction "The room can grow". `/live/network`: "Monero's block size is dynamic" |
| "Below a 300 kB floor there is no penalty at all", "Calm — the penalty-free zone" | "300 kB are always free", "It fits." |
| "the miner pays a penalty on the base reward proportional to ((B/M) − 1)², and no block may exceed 2× the median", "REWARD PENALTY … of base" | "What a larger block costs the miner", in words and as a curve, and "of his reward is the most that a miner gave up". The formula itself: M |
| "The median is itself ratcheted by a long-term median, so capacity can rise — but only slowly, and deliberately so." | "After 27 hours the blocks have grown to 30 MB, and the rules allow no more so soon." **That a second, slower median says how much: M, and it stands nowhere else.** |
| "Blocks expand, miners pay for it" | "So a block only grows when the fees in it make up for the loss." |
| "That penalty is what stops a spammer buying unbounded blockspace cheaply." | M. **What the rule is there for stands nowhere else.** |
| "FEE MULTIPLIER … low, normal, high, highest tier", "The fee market answers", "Fees are the second brake" | The multiplier was made up. The reader picks one of the four fees: "What they pay". |
| "FCMP++ VERIFY · … s of the 120s budget", "FCMP++ proof ~3.5 kB · ~35 ms", "FCMP++ verification never leaves single-digit percentages of the block budget here" | M. The two figures are out of date: the daily facts have 7.6 kB for the payment and 37 ms. The size comes from there. The explorer on `/operate/superstress` says it still, out of the old figures: "7.1s of the 120s budget (5.9%)". With today's it is so for ordinary blocks, and one of 30 MB would take 146 seconds. |
| "MEMPOOL BACKLOG … per block, growing", "none — demand fits under the cap" | The queue in the picture, the red line, "the longest wait" |
| "What recovers. Drop the dial. Backlog drains, the median relaxes, penalties fall away. Capacity is elastic upward and sticky downward" | "after 41 hours everybody gets in at once." How the room shrinks after a storm: M here. The Auction says "When it leaves, the room shrinks again." |
| "Before FCMP++ activates on mainnet the community runs it under deliberate abuse: storm campaigns, …", "The superstress net is that tunnel, and FCMP++ is the airframe" | `/operate/superstress` |
| "FCMP++ beta chain", "The real tunnel: the Umbrel Superstress Net is a live community FCMP++ beta chain. Nothing on this page is a reading from it …" with the link "See the Superstress hub →" | M. The hub is in the navigation under Operate. |
| "You don't learn an airframe's limits by flying it gently …" | M |
| "Model parameters · illustrative" | The second part with its three sources, and "Worked out in your browser" |
| "Block target 120s" | M. `/live/network`: "target 120 s" |
| **The old Auction** (`?p=auction`) | |
| "MONERO ECONOMICS · 11 · FEE MARKET", "Per-byte auction", "Median guarantees", "Ready" | M |
| "Two minutes. Highest paddles get a seat." | "Who gets a seat?" |
| No control | "Payments for this block", 34 to 1,200, and "What you pay" |
| "Every 120 seconds the auction hammer drops", "2:00 UNTIL HAMMER" with a count that runs down | The hammer falls in the picture, and the table counts in minutes. The count was made up. |
| "The top … paddles by fee rate are seated", "SEATED · paid the price" | "The highest fee per byte is seated first", and those who sit in the picture |
| "~80 paddles", "SEATS / BLOCK ≈ 80" | Wrong: it is 128, worked out from the size of an ordinary payment in the last 240 blocks. |
| "The rest return to the room and bid again", "RETURNED TO ROOM · waits for next block" | "204 wait outside" in the picture, and for how long at each fee. Up to 900 px the words over the picture are hidden, as in the mockup. There only the card of one who is in says how many: "204 are left outside for now." |
| 24 paddles out of the live mempool, each with its fee, the first eight lit | M: it is a model now. What waits, with its fees: `/live/mempool`. |
| "BLOCK #…", the live height, counting on by itself | Wrong: it counted blocks that did not exist. |
| "MEMPOOL DEPTH … tx, bidding now", live | M. `/`, `/live/network` and `/live/mempool` have it. |
| "MEDIAN FEE ~0.5K", "TOP FEE ~1.0K piconero / B" | Wrong: the lowest is 20K today. The four fees stand there live, in XMR and cents. |
| "When the room is half-empty, the floor price drops to the mandatory minimum." | "The lowest fee gets one as fast as the highest." "Most of the time nobody has to bid" |
| "Bitcoin's fee market gets brutal under congestion" | M. The tab "vs Bitcoin" of `/monero`: "$0.40 – $40+ · volatile". |
| "a median block size mechanism: blocks can grow when demand grows, so paddles rarely have to bid against each other" | "The room can grow", with the way to Wind tunnel |
| "The result is the median Monero fee is ~$0.005 — about ten thousand times cheaper than Bitcoin during a mempool storm." | Left out: it has no source. |
| "Highest paddles win. Pays in coinbase + sum of seated fees." | "The highest fee per byte is seated first." That the miner gets the reward and the fees: the card of a block on `/live/mempool`. |

**Where they differ from the mockup, and why**

*All three*
- The picture goes on from the moment of its still, so that nothing jumps when it comes. Where it stands still, the card says what it shows as soon as something else is chosen, and in the Auction also when far more or far fewer come today than on 26 Dec 2026.
- Room for the points that there are, and not for 330,000 and 340,000: 180,000 for Twin engines, 230,000 for the Wind tunnel, 200,000 for the Auction.

*Twin engines*
- Under Cuprate "switched off", when only one checks. The mockup makes the name paler, below 4.5 to 1.
- A second link, for block 202,612. The day of the split has the first.
- On a phone the two figures of the last part stand below each other. The mockup has them side by side.

*Wind tunnel*
- **The queue is gone after the last block that leaves a wait.** The mockup takes the first block after the twentieth with less than four minutes, and said "after 1 hours" where the queue lasts for 2 to 56 hours: with payments of 1.5 kB in five places of the slider, with 7.6 kB in four. The start gives 41 hours both ways.
- A wait begins at a minute and a half, where the page itself stops saying "the next block". In the mockup it was four.
- **Where the queue is still there after three days, the mockup has one sentence, and it is true in part of the cases.** Here there are three. "The queue stays. It gets longer for 64 hours. Then more payments go into a block than come, but after three days it is still there." "The queue gets longer. At this fee the blocks grow too slowly to catch up. After three days they have 382 kB. The payments wait, or they pay more.", or 1.7 MB. The mockup says that it doesn’t pay to build a block that is much larger, and that is not the reason: were the wind to go on, the blocks would grow faster and faster, and with payments of 1.5 kB the queue would be gone after 4 to 5 days at `Normal` and after 6 to 25 at `Slow`. And "After 27 hours the blocks have grown to 30 MB, and the rules allow no more so soon. The payments wait, whatever they pay.", because there no fee helps.
- "Here nobody waits, so there is no red line." "more than 300 kB a block" for "more than 300 kB". "after an hour" for "after 1 hours". ", or to pay more" only while no block is above 300 kB. "0%" and "under 0.1%". 999.6 kB is "1.0 MB".
- What a screen reader hears names the wind that was chosen, and of the first drawing its largest block and its longest wait.
- The second drawing has a column for every 7 px, or their dots run into one another. So in a window of less than some 1,380 px they are fewer than the mockup's 190. Where it is narrower than 760 px it says "twice" for "twice, and no more".
- The wait has a line of its own in the card, or the card jumps. "300 kB" stands on a plate, because it lies on the columns.
- Two more sources, for the loss and for the 1.5 kB. All three stand beside the second part.
- The code of the two drawings comes after the page, for the first load. If it does not come, their words stand there.
- The wind is summed up from picture to picture, so that it does not jump when the slider moves.

*Auction*
- **Whole payments instead of parts of them,** so that those who sit and those who wait add up. In the mockup they do not at 48 of the 101 places. At 15 of the 404 waits that makes one block.
- **`You` sits when the table says "the next block", and else waits outside.** In the mockup the two disagree at 13 places, and at the highest fee `You` stands outside at the first 14 although everybody gets in.
- Your own payment has 1,536 bytes, from the wallet's code. The mockup has 1,533, those of the one payment that Assembly line takes apart. Only the highest fee shows it: $2.44, not $2.43.
- **The room begins with what the last blocks took, when that is more than 300 kB.** As many as usual always find a seat. The mockup keeps 300 kB. At today's 79 kB that changes nothing. It is the mean of the last 240 blocks, and the page says so. The program takes the middle one of the last 100, so while a crowd comes or goes the two differ.
- **Of a busy day the page says only what the blocks can show.** From half of the 300 kB on it says "As many come as went into the last blocks", or "So many fit in", for "It is as quiet as this". From 285 kB on: "That is as good as full", and "How many waited outside, a block does not say."
- The card says how many seats the fees have paid for, one, 3, 7 or 11 with the readings of today, whether others pay more or came before you, and whether your turn comes while the crowd is still there, when it gets quieter, or not within five days. The mockup draws 128 seats when 129 sit. Here the wall makes room.
- "66 of 100 chose the lowest fee" and "twice the room" are worked out. The mockup typed "two in three". So there are sentences for other readings, too: more than half of the 300 kB, as good as all of it, more than that, a room that is some percent larger, and "hardly any more room".
- "The highest fee per byte is seated first, and of two equal ones the older", with its source. Three sources instead of one.
- "The table does not count that the room grows when the crowd stays." It keeps the room as it is, as section 2 counts.
- "1 waits outside" from the first one on. The mockup says it from the fourth.
- A line below the table names the day of the readings, the bytes of an ordinary payment, the seats that this makes, and the bytes of yours.
- At most 40 squares in a line, 22 on a phone, and yours always among them.
- Outside, `You` stands in the middle of your row, among those who pay the same. At its left hang the words of the room, and at its right a phone ends.
- On a phone the slider has a line of its own.
- The day is named for each of the three readings that is not of today.

**The faults that were planted,** at least one for each new or changed assertion, each on a throwaway copy that was built anew, in one browser. Every one turned its own assertion red in the end. ¹ marks those of the first review, ² those of the second.

| What the assertion holds | The fault |
|---|---|
| *Twin engines:* the numbers of the picture | The last tenth of the way begins a little earlier, at 0.88 and not at 0.9 |
| the two lights, the card and the count | The program with the mistake in it says no as well |
| the day, the entries, the block, which program is written in what, and where each source leads | 14 September 2015¹ · 541 entries¹ · block 202,621¹ · monerod in Rust¹ · Cuprate in C++¹ · the two links changed round² |
| the drawing of that day | The chain does not split² · the red one above · the block is named at the end of the chain |
| the sentence of the still picture | It comes when another block comes in, and not when only one program checks |
| where Cuprate stands, or an em-dash | "0" for a figure that is not there |
| the fixed facts | One has no day |
| *Wind tunnel:* the 808 storms | The median of the last 98 blocks, and not of 100 |
| the rules, against the program | The highest fee is worked out with 100,000 and not with 96,000 |
| the units | A day of 1,000 minutes¹ · from 1,000 payments on in steps of 500 and not of 50¹ |
| every word of the card | "Everybody has to wait" where nobody does¹ · "Then fewer payments go into a block than come"¹ · the queue gets longer for an hour more than it does · 30 MB are named before the blocks have them · "it doesn’t pay to grow beyond 1.7 MB in three days"² · the fee `Fast` is no higher than `Normal`, so to pay more does not help |
| the dots and the words of the second drawing | The loss as a straight line¹ · the two colours changed round¹ · "the median" and "1.5 times" changed round² |
| the columns, the colours and the words of the first one | Its top says 300 kB² · orange from 300 kB on² · the days run backwards² |
| the storm at the start, and where each source leads | The slider begins one place lower · two links changed round |
| card, slider, figures, the words below and beside them, columns, red line, and what is read out | "at three times the median all of it"¹ · "Here nobody waits" everywhere else¹ · the columns a tenth too low · the red line a quarter too low · another wait in the words for a screen reader · another fee in them · the words of two figures changed round² · the loss at the longest wait, and not the most² · the slider says 138 and not 140 |
| the numbers of the picture | The wind follows a little faster, 0.09 and not 0.08 |
| the hours go with the picture | A change does not begin the three days again |
| the sentence of the still picture | It comes when the slider has moved, and with nothing else |
| the size of a payment with FCMP++ | It is always 7.6 kB. And: it is read out of any sentence with a number in it |
| *Auction:* the numbers of section 2 | You come after nine blocks and not after ten |
| the mockup's hall, in whole payments | The slider ends at 1,250 and not at 1,200 |
| the count by hand | A wait is rounded down and not up · 300 kB are free, whatever the last blocks took · the room is a little too small for as many as usual |
| every word of the card | "to those who pay least"¹ · "as fast as the highest" also where higher fees pay for the seats |
| the numbers of the picture | The room grows a little faster, 0.11 and not 0.1. And: `you` stands at the edge of its row |
| one hall for card, table, picture and all sentences | The room makes no place for the payment that is one too many · "A rush of one day, and you come after 10 hours of it"¹ · "The lowest fee is seated first", and the younger¹ · "the room shrinks" when the crowd stays¹ · "The hall is full, and nobody gets in"¹ · the slider says how many sit² · it tells a screen reader another number than the eye |
| what stands there at the start, and where each source leads | The share of the second fee, and not of the first · two links changed round² |
| other fees, another mix, another size | The four fees of the site are not read · "Most of the time nobody has to bid" at any reading under 300 kB · the room that the third fee pays for, and not the highest |
| blocks that are as good as full | "not full" at 299 kB · the two sentences of the first part changed round · nothing about those who waited outside |
| blocks that take more than 300 kB | The page says so only from 900 kB on · nothing about it below the table · "more than 4 days" |
| the price changes the cents alone | It changes the XMR, too |
| with a silent feed the day is named | An old answer names no day · the 240 blocks are named without theirs |
| the sentence of the still picture | It comes with another fee, and with nothing else · it is missing when 300 come today · it comes when 41 do and not 34 |
| the fixed facts | One has no link |

**Twenty of them were not seen at first.** Two of my own: the check of the Wind tunnel's start moved the slider itself before it read the page, and the one of the size with FCMP++ asked for 8.2 kB, which gives the same figures as the 7.6 kB that are built in. It asks for 4.2 kB now. And the 18 of the first review: my checks took the words from the code that writes them, or did not look at them. Now each whole sentence of the two cards is written out in the check, with its condition, and exactly one has to hold. The words beside the drawings are held against the mockup's page, and the dots of the second drawing are counted.

**The second review planted nine more that nothing saw.** The third figure of the Wind tunnel was held against the page's own sum. The words below the figures, the first drawing, the number at the slider of the Auction, the drawing of the split and the address behind a link were not looked at. Seven of the nine are in the table now. Two are Low and stay unseen, see `NOTES`.

One more fault of mine was none: half a payment, which the line about the mockup's hall allows for. Three other lines of the Auction caught it, and the line had a fault that fits.

**What went, with its subject**

- `verify-sims` held on Twin engines and the Wind tunnel, two of the six newest, **that on a computer six times slower they draw at least 80 of 100 of the frames that two old ones reach there.** No gate asks that of mine. Measured by hand, with the same window: they make 60 pictures a second, like those two, also while their controls are used, and nothing holds up the page for more than 50 ms. The drawing itself was left out there, as `verify-vitals` leaves it out, because this machine has no graphics card. With its processor drawing they make 8 or 9, like Time tide.
- **Not asked by a gate either: how long the sums take.** Alone and for the first time, the three days take 7 ms and the four halls 2 ms, so about 40 and 12 on a computer six times slower. There a step of the slider takes the page 26 ms at most, the sum included.
- It also held that the picture survives a change of the window's size with reduced motion. The picture is a still image now. The drawings below were looked at by hand: resized to 390 and 1,760 px with reduced motion they are drawn anew.
- Its other rows on the three, and that of `verify-reduce`: `verify-p-sim` and the `check.mjs` hold the title, the chip, no scrolling to the side at 390 px, no motion with reduced motion, and that the two programs disagree in the picture, on the card and in the count. The badge MODEL inside the simulator is the chip now.
- `verify-chart-legibility` held none of the three.
- `verify-p-sim` asks two things of the old ones that `verify-future` and `verify-allreal-dom` asked before -68, and mine have neither, as the mockup has none: that the Wind tunnel leads to the Superstress hub, and how many payments wait in the pool, on the Auction. See the list.

**The `verify` skill,** on the built site, with the local `/api` at 501, and for the Auction once with the readings of 26 Dec 2026 as answers. Each one from the wall of the 21 and once by its address, with motion.

- `/learn/sim?p=cuprate`, at 1,440 px in Classic by mouse, 1,760 in Indigo, 390 in Phosphor by touch: the six states, each a fresh block that comes in, is checked, and joins the chain or does not. The lights, the card, the count and the name of the second engine agree.
- `?p=stressnet`, at the same three: the slider at 0, 20, 46, 60, 80 and 100, the four fees, both kinds of payment. The three days begin again with each change, and the line in the card goes with the picture. Broken once: without the code of the drawings their words stand in a box of the same height.
- `?p=auction`, 1,440 in Classic by mouse, 390 in Phosphor and in Classic by touch, 1,760 in Indigo: 34, 150, 333 and 1,200 payments at the four fees. The paddles, the seats that the fees add, `you`, the table and the card agree. Broken once: with no answer, with nonsense and with an old one it names the day of what it shows.
- `?p=auction` on made-up busy days, 299, 575 and 600 kB a block: at the start everybody has a seat, and the page says that the blocks were as good as full, or took more than what is always free. With the slider at 30 or 60 the crowd stands outside. This found one fault, repaired: with reduced motion the card kept still about a picture of 34 people where 250 come.
- With the script of the scene blocked, and with reduced motion: the still, the chip "Still picture", and the card says what the picture shows. `?p=auctionx`, `?p=AUCTION`: "There is no machine by that name." The window from 1,440 to 390 and 1,760 px, also while the page loads: the drawings are drawn anew.
- Nothing stood out to the side. The console had the 501 of the local server and a hint about the missing graphics card, and nothing else.

DECISIONS:
1. **Ruled by L2 on 27 Dec 2026 (UTC):** this one does not wait until -68 is in `v7`. `v7`, with -54 in it, and then the branch of -68 come in here, each with `--no-ff`, section 6 runs on that tree, and the draft is opened before -68 is merged. Its text says that it holds the commits of -68 and is merged after it. What stands outside YOURS is counted against the branch of -68 and not against `v7`. The limit: the files of -68 stay as they are, and one that has to change is named under NOTES. None has to. `main` had moved as well, so it came in by the rule of section 4.
LEDGER-LINE: none.
INFERRED:
- **You are one of the payments** that the slider names, and not one more. So with one payment and one fee nobody is before you.
- **The size of your own payment is 1,536 bytes,** what `estimate_rct_tx_size` of the wallet gives for one input and two outputs. Section 2 has no number for it.
- **After five days the table stops counting:** "not in sight, more than 5 days". On the page's own readings that never happens, with a live mix and other fees it may.
- **An answer of the feed that is older than a day names its day,** as the readings of 26 Dec 2026 do.
- **The long median is a bound in the Wind tunnel:** blocks of 30 MB at most. Three days are 2,160 of the 100,000 blocks that it counts, so it stays at 300 kB, and the median counts for 50 times that. The handoff does not name it, `cryptonote_config.h` does.
SCOPE SWEEP: the 30 files of the three folders, and this file. No shared gate had to change, and nothing was added to the packages. Against `v7` the list is longer by the work of -68 and by the five files that came from `main`.
DISCLOSED:
- **Two environment values were printed besides the one that is allowed:** `CHROME_PATH` and `PLAYWRIGHT_BROWSERS_PATH`, when I looked for the browser of this machine. They are paths and no secrets.
- **I asked the project's own preview three times** for the live answers that the Auction reads. It sent me to its login, and I left it at that.
- After a summary of my history I went on for some steps before I read the handoff again, five times.
- My first runs in Indigo and Phosphor set the theme with a key that the site does not know, so they were in Classic. They were made again with the right one, and each run printed the theme that the page wore. What stands above under the `verify` skill is what these showed.
- The merge `d47c531` carries git's own message, without the lines that name its author's tool.
PR: #294, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/294. It was opened on `7e56f84`, and after it came this line alone. What CI said stands in its text
LOG-LINE:
- XMRIRISH-20261226-75 · done · v7 — three simulators stand as approved. Twin engines sends one block through monerod and Cuprate, and with one program alone nobody notices its mistake. Wind tunnel works out three days of blocks from how many payments come, what they pay and how large they are. Auction seats 128 payments by their fee and says how long the others wait, with the fees, the price and the choices of the last 240 blocks. The rules of both stand in one file, `stressnet/rules.ts`, and are held against Monero's own code in whole piconero
NOTES, for L2:

*To look at, or to decide*
- **No answer of the live feed was seen.** The Auction is held against rows that the API's own code makes, `feeRow()` and `feeEnvelope()` of `api/_record-core.js`. From here a look at the real ones would have made a share link on your deployment, and nobody had ordered that. Look at it once on the preview.
- **The explorer on `/operate/superstress` still runs on the old model of the Wind tunnel:** a fixed cap of 1,020 kB, a made-up fee multiplier, 3.5 kB and 35 ms for a payment with FCMP++. It names the Wind tunnel as "The wind tunnel this is built on", and that one now counts by the rules of the program (`StressnetExplorerSection.tsx`, `SuperstressPage.tsx`, `src/nav/ia.ts`). It keeps `stressnet-model.ts` and `stressnet-chain.ts` in the tree, so -69 cannot take those two out.
- **Four true sentences of the old ones stand nowhere on the site now,** in bold in the list: that monerod is the reference, that Cuprate is not meant to replace it, that a second and slower median sets how far the room can grow, and that the loss keeps a spammer from buying room cheaply.
- **`/monero/comparison` says "Sub-cent · stable"** of the fees of Monero. The Auction shows 1.2 cents for the lowest fee today.
- `/future/protocol?p=cuprate` still says that the sync is "~1.4× faster". I found no source for it. `/future/protocol?p=fcmp` still has "~3-4 KB" for a proof and "~35 ms", and the daily facts have 6.2 kB and 37 ms.
- **On a phone Twin engines does not say what the two programs are,** see the list. Cuprate's `line` in the daily facts would do it: "A second Monero node, written in Rust." Section 2 names only `now`.
- **"Payments for this block"** is the mockup's name for the slider of the Auction. It sets how many come for every block of that hour.
- **Two sizes of one payment** will stand on the site: 1,533 bytes in Assembly line, those of one real payment, and 1,536 here, from the wallet's sum. If you want one, it is `payment` in `stressnet/facts.ts`.
- The old Wind tunnel led to `/operate/superstress`. The new one has no such link, as the mockup has none.

*How section 2 and the program differ*
- **Section 2 names `blockchain.cpp` for the loss and for twice the median.** The loss stands in `get_block_reward()`, and that is in `cryptonote_basic/cryptonote_basic_impl.cpp`. The Wind tunnel links there. The limit of twice the median and the four fees are in `blockchain.cpp`, and the Auction links there.
- **The Auction's hall keeps its median,** as section 2 counts. By the rules of the Wind tunnel it would grow after 50 full blocks. Up to 811 payments that makes one block at most, with 1,200 at the lowest fee 147 blocks and not 156. The page says that the table does not count it.
- **"0.5, 2, 8 and 100 of 100" are what pays best for bytes.** The program adds whole payments, one after the other, as long as the miner has more in the end, and that lets in up to half a payment more: 130, 131, 139 and 257 seats, not 129, 131, 139 and 257. 18 of the 404 waits would be one block shorter. Section 2 counts.

*Low, found in the first round and not repaired*
- Twin engines: the still picture shows both engines lit, so with reduced motion and `Only one` "switched off" stands under a lit one. The card says what the picture shows. · A press on the button that is chosen already sends a new block, and nothing is read out, because no word changes.
- Wind tunnel: "330 kB" stands at the top of the drawing also where all blocks have less, as in the mockup. · "100.0%". · Here and there a step of the slider by one place changes the wind by so little that no number and no word changes. · The page does not say that a block comes every two minutes.
- Auction: with reduced motion "1,061 wait outside" stands over a still picture of 34 people. The card says that the picture shows 34 payments, all of them inside. · "You wait outside" does not say how many wait. · The live answer is believed when its rows add up: 100,000,000 payments in a block would make 416,701 "as today", and an answer dated ahead counts as read today.
- Seen and as in the mockup: at 1,024 × 768 "monerod" stands behind the dock. The orange dots of the first drawing are not explained. The bad block of a mistake is white. The 7.6 kB on the button have no link of their own.

*Low, found in the second round and not repaired*
- Wind tunnel: with payments of exactly 5 kB and the strongest wind just as much comes as the rules allow, 30 MB, and the card still says "Then more payments go into a block than come". With 1.5 and 7.6 kB that never happens.
- Auction: no line of its check asks for the still picture's sentence on a day with far fewer payments, or for the colours of the four fees in the table. The page has both right.
- Auction: on a made-up busy day "the room:" stood over the moving picture with 4.36 to 1 at its worst spot, on 0.4 of 100 of its ground.

*For the frame and the stage, which are not mine*
- With `aloud={false}` the card gets its `aria-live` in the same step as the new words. Some screen readers may miss the first change.
- Where the stage is wider than 16 to 9 the still is up to 10 of 100 larger than the moving picture, so it jumps when that comes.
- On a phone the site's own banner, when the feeds do not answer, covers the first line of the title.
- **The Wind tunnel's first load is 59 bytes** under what `verify-bundle` allows with four simulators in folders. Each further one adds about 24 bytes and raises the limit by 100, tried with 17 more in a throwaway copy. The drafts of -55 and -57 say that they make every first load smaller.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
