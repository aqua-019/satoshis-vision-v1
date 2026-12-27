---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-71
branch: claude/pensive-ride-sus1pn
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Botanical bloom, Lighthouse in fog and Camouflage tailor stand as approved: a payment that grows a stem, a beam that lets 255 boats go by, and a coat of decoys that does not fit yet."
written_by: cowork
owner: claude-code
---

# HANDOFF — Botanical bloom, Lighthouse in fog and Camouflage tailor

Base: `git fetch origin`, then look whether `handoffs/HANDOFF-XMRIRISH-20261226-68.md` is on `origin/v7` with `status: done`.

- **If it is,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/nifty-lovelace-nf76y2`, the branch of -68, and mind `Before -68 is merged` below. Should that head not build, take its commit `3d2905df6eeda7399787e1c3f139b385f4d12af8`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-71.md` first. The pull request goes into `v7`, never `main`.

**Read first:** section 7 of -68, `How a simulator is added, for -71 to -77`: ten steps, and you follow them. The head of `app/src/v7/sim/page.tsx` lists the files, and `app/src/v7/sim/decoy/` is the example. Then `docs/v7-mockups/pages/README.md`, and the lines of `SHEETS.md` there for these three. Where they and this file differ, this file counts. Nothing is attached.

**Before -68 is merged.** Its frame stands, it builds, and Time tide runs in it. It is being reviewed, so small things in `sim/frame.tsx`, `sim/parts.tsx` and `verify-p-sim.mjs` may still change.

- The stop check counts the open boxes of the handoffs of -68 and -54, too, while you are on that branch. They are not yours: do nothing about them, and leave those files as they are.
- When your three are done, push your branch and look every ten minutes whether -68 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, and take the stills again if `src/stage` or the frame has changed. Only then section 6 and the draft.
- You may resolve every clash in that merge yourself. Where both sides can stand, both stay. A count is counted anew.

Visible on `v7` previews only, until V7 is released. **Six other sessions build simulators at the same time, and others build pages.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Botanical bloom, Lighthouse in fog and Camouflage tailor look and work as approved,** in the frame of -68.
- **What they show is worked out by the rule that they explain,** and the page says that it is a model.
- **Nothing true that the old three say, or let the reader do, is lost without a word.**

## 2 · CONTEXT

Aqua ruled the 20 simulators final on 26 Dec 2026.

| `?p=` | Name | Explains | In `docs/v7-mockups/pages/src/sims/` | The old one |
|---|---|---|---|---|
| `dandelion` | Botanical bloom | Dandelion++ | `10-dandelion.js`, `#dandelion` | `src/protocols/dandelion.tsx` |
| `viewtags` | Lighthouse in fog | View tags | `15-viewtags.js`, `#viewtags` | `view-tags.tsx` |
| `ospead` | Camouflage tailor | OSPEAD | `90-ospead.js`, `#ospead` | `ospead.tsx` |

In the mockup one file holds a whole simulator: `scene` is its picture, `dock` its controls, `init` what they do and the sums, `below` the parts under the stage.

**The rules, and what they give:**

- **Botanical bloom.** The sender always passes his own payment on. Each computer after him tells everybody in 20 of 100 cases. So a stem has five hops on average. On a made-up network of 600 computers, 60 of which listen, the first guess is right for 231 of 1,000 payments when the sender tells everybody at once, and for 97 of 1,000 with a stem.
- **Lighthouse in fog.** One byte, so one payment in 256 fits by chance. Of 1,024 boats four are opened at the start, of 2,048 payments eight.
- **Camouflage tailor.** Today's cut is the wallet's own rule: gamma over the logarithm of the age, shape 19.28, rate 1.61, ten blocks of waiting, and the first half hour spread evenly. The new one is the curve that OSPEAD proposes: log-GB2 with 4.462, 20.62, 0.5553 and 7.957. The real ages are that curve, lifted where its paper says that it falls short, and set so that both published results come out. The best guess is worked out exactly and not drawn: right in 23.5 of 100 rings today, as if 4.2 coins stood there, and in 7.6 with the new cut, as if 13.2 did. Of the thousand rings drawn beside it 242 are guessed right.

**Live, and where from:**

- Nothing. All three are models and say so.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

- 20 in 100, and 39 seconds until the alarm: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- The sender's own payment always goes to the stem: <https://github.com/monero-project/monero/blob/master/src/cryptonote_protocol/levin_notify.cpp>
- A wallet needs 30 to 40% less time: <https://www.getmonero.org/2022/04/20/network-upgrade-july-2022.html>
- 23.5%, 7.6%, 4.2, 13.2 and the four numbers of the curve, for rings since August 2022: <https://rucknium.github.io/OSPEAD/CCS-milestone-2/OSPEAD-docs/_book/performance-evaluation.html>
- Today's rule: `GAMMA_SHAPE 19.28`, `GAMMA_SCALE (1/1.61)`: <https://github.com/monero-project/monero/blob/master/src/wallet/wallet2.cpp>
- A new cut has to come with an upgrade of the network: <https://www.getmonero.org/2025/04/05/ospead-optimal-ring-signature-research.html>

## 3 · SCOPE

**IN**

**A. The three simulators,** each a folder in `app/src/v7/sim/`, called `dandelion`, `viewtags` and `ospead`: the stage with its scene, the card, every control and every state of the mockup, the parts below, the stills, the limits.

**B. The sums** stand in a file of their own, without React and without a page, so that the gate can run them in Node. With the mockup's seed they give the mockup's numbers. Every sentence round a number holds for every value: one or many, more or less than half, none at all.

**C. The fixed facts** stand in a `facts.ts` of the simulator, each with its day and its link, and the page shows the link where the mockup does. A fixed fact is a date, a figure, or what a person did. How something works is none: it has to agree with Moneropedia. A fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old three: what they say, and what they let the reader do. What the new ones leave out stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Botanical bloom.** `Send another` grows a new stem by the rule and counts on. `What a listener sees` leaves nothing but the bloom.
- **Lighthouse in fog.** `Another night` draws new bytes, and the card names how many have the right one by chance: none, one, several. The old line that a wallet gets 256 times faster is wrong and goes.
- **Camouflage tailor.** The slider and `Cut it anew` lead from today's cut to the new one and back, and the figure, the card, the curves and the thousand guesses move together. `The wallets still cut the old way` stands with the day on which it was checked. Time tide and this one lead to each other, as they do today.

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
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -71. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#dandelion`.
- `limits.json` of each: `firstLoadGz` 110,000 at most (Time tide has 105,215), `sceneGz` 5,500. The other two are what you measure and a tenth more. No limit of `verify-vitals` or `verify-cls` moves.
- Long sums (a thousand rings, three days of blocks) must not hold up the page: 50 ms in one piece at most on a computer six times slower.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] `verify-p-sim` is green for `dandelion`, `viewtags` and `ospead`, at 390 and 1,440 px, with motion and without.
- [ ] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [ ] Ten thousand stems have five hops on average, within a twentieth, and none has less than one.
- [ ] With the slider at 0 the card says 23.5 and 4.2, at 100 it says 7.6 and 13.2, and on the way it never rises by more than a tenth of a point. Fails when: one of the four numbers of the curve changes.
- [ ] `Another sixteen` names the coin with the highest share of real to decoy, checked by hand for five rings, and says truthfully whether it was the real one.
- [ ] The card of Lighthouse in fog is right for nights with none, one and five boats that fit by chance.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/learn/sim?p=dandelion`, `/learn/sim?p=viewtags` and `/learn/sim?p=ospead`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

STATUS: in progress
MODEL: the lead for the code, the sums, the gates and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: to follow
REVIEW: to follow
SCENARIO-STATUS: none, normal mode
LOOP LOG: to follow

*Base: `c5afca0383670d8092d6c7b5215db3300c5ce8c8`, the head of the branch of -68 when this began, because -68 was not in `v7` yet. to follow*

**The fixed facts,** each read again at its source on 27 Dec 2026

| What the page says | Where it stands |
|---|---|
| 20 in 100, and 39 seconds on average | `cryptonote_config.h`, `CRYPTONOTE_DANDELIONPP_FLUFF_PROBABILITY 20` and `CRYPTONOTE_DANDELIONPP_EMBARGO_AVERAGE 39` |
| A sender always passes it on | `levin_notify.cpp`: a payment that comes from the computer itself takes the stem, whatever that computer does with others |
| 30 to 40% less time | getmonero.org, 20 Apr 2022: "30-40%" |
| 23.5 → 7.6 of 100, as if 4.2 and 13.2 coins, and 4.462, 20.62, 0.5553, 7.957 | the page of OSPEAD that section 2 names, table 13.1 and the text before it: 23.540%, 7.590%, 4.2, 13.2 |
| Today's rule | `wallet2.cpp`: `GAMMA_SHAPE 19.28`, `GAMMA_SCALE (1/1.61)`, ten blocks of 120 seconds, a recent window of 1,800 seconds |
| A new cut has to come with an upgrade of the network | getmonero.org, 5 Apr 2025: an upgrade "would be required for safest deployment" |

**The numbers that the gate compares with the mockup,** each by the mockup's own lines, run beside ours

| | In Node, against the mockup's code | On the page |
|---|---|---|
| Botanical bloom | 300 stems from the first seed on: hops, sway and place of the bloom, to nine digits (but for the seven longer ones) · 231 and 97 of 1,000, payment by payment · the lengths of 3,000 stems · and by the rule alone: 10,000 stems have 5.01 hops on average, none less than one | "231" and "97" · the card after five more payments: hops, count, average |
| Lighthouse in fog | 61 nights of 1,024 boats: where each lies, which fit, which is yours, how many are to open (4 on the first) · which 8 of 2,048 payments fit · and by the rule alone: in a thousand nights one in 255 fits by chance | the card on each of the 61 nights, with none, one, five and up to 15 by chance |
| Camouflage tailor | the shares of 170 steps of age, for real coins, today's decoys and the new ones · the best guess at all 101 cuts: 23.5 and 4.2 at 0, 7.6 and 13.2 at 100, equal to what `facts.ts` has from the source, and it never rises by more than 0.04 points · the thousand rings at three cuts, ring by ring: 242, 108, 60 | 50 rings of `Another sixteen`, each worked out by hand in the check: which coin is named, how old both are, right or wrong (8 right, one "just as old") · 242 → 60, 23.5 → 7.6, 4.2 → 13.2 with the button, and back |

The picture of each is held against the mockup's at second 8: 100.0 of 100 of the light lies at the same place.

**Sizes, in bytes**

| | First load, gzip | Its own scripts, raw | Its scene, gzip | Stills |
|---|---|---|---|---|
| Botanical bloom | 106,473 | 6,881 | 2,894 | 85,386 and 44,116 |
| Lighthouse in fog | 106,050 | 5,854 | 3,028 | 85,356 and 42,168 |
| Camouflage tailor | 109,155 | 12,855 | 3,189 | 79,446 and 36,558 |
| For comparison: Time tide | 107,014 | 8,000 | 2,818 | not touched |

None has a style sheet of its own. `limits.json` of each says 110,000 and 5,500, as section 4 names them, and what is measured and a tenth more for the scripts.

**The list of D: what the old three say or let the reader do, and what became of it.** `M` = left out by the mockup.

| Old | Now |
|---|---|
| **Botanical bloom** (`dandelion.tsx`) | |
| "P2 · Dandelion++", "MONERO PROTOCOL · 02 · NETWORK PRIVACY · BIP D++", "FIG. 02 · BOTANICAL · STEM ⟶ FLUFF", "P2P TOPOLOGY · UNROLLED HORIZONTAL", the badge "Ready" | M. "BIP D++" is wrong besides: BIPs are Bitcoin's proposals. |
| "Dandelion++ — where the *originator* gets lost" | "Where did it *begin?*" |
| "A transaction grows along a private stem of peers." "Stem forward." "1-of-1 stem" | "Each computer hands it to one other, until one of them tells everybody." |
| "a coin flip with p=0.1 converts the stem into a broadcast 'fluff'", "p_fluff = 0.10", "p=0.10" at each hop, "STEM PROB 0.90", "FLUFF PROB 0.10", "Each peer flips a biased coin: p=0.10 fluff, p=0.90 keep stemming" | Wrong: it is 20 in 100. "20 in 100, 39 seconds" with the link to the file, and "One in five blooms right after it". |
| "Stem 10", "1 / 0.10 = 10 hops", "a random peer at hop ~10" | Wrong: five on average. "On average 5 hops", and 3,000 stems, a grain each, with a mark at "average 5". |
| "the original sender is hidden in a tree of plausible originators", "Any one of those peers could have been the originator. The probability concentrates on no single node.", "OBSCURITY ∞", "ORIGINATOR · obscurity", "adversary set ≈ 2, 4, 8 …+" | Wrong: the first guess is right for 97 of 1,000 payments with a stem, and for 231 without, when one computer in ten listens. That is the first part below the stage. |
| "EMBARGO 39s, if no fluff seen", "If no fluff is seen within 39s, the peer flips to fluff anyway. Anti-stall." | "Should one get stuck, an alarm goes off after 39 seconds on average, and the payment is told to everybody." "Within 39s" was wrong: 39 is the average, and each computer draws its own. |
| "STEM PHASE private · deterministic", "FLUFF PHASE gossip · broadcast", "FLUFF ✦", "3 hops · private" | "5 hops in the dark.", and on the picture "the sender" and "heard here first". The word "fluff" stands in the tab Tech of `/monero`. |
| "A dandelion. The transaction is a single seedhead that grows along a private stem, peer to peer. At some hop the stem snaps — and the seeds puff outward, gossiping to the whole network at once." | The picture itself, and the name. |
| "From the outside, by the time you see a transaction broadcast (the fluff phase), it has already passed through an unknown number of stem hops." | "From outside, only the bloom can be seen.", and `What a listener sees`. |
| "Tx leaves the wallet to its one stem-relay peer (chosen at startup, sticky for ~10 min).", "Stem-relay TTL 600 s" | "The first hop is certain, because a sender always passes it on", with its link. The rest: **M, and it stands nowhere else.** It was wrong in part: a computer picks two such neighbours and new ones every ten minutes, not at startup alone. |
| "Standard gossip — to all 8–12 peers, then their peers, exponential reach.", "N-of-N fluff" | "until one of them tells everybody", and the bloom. The number of neighbours: M. |
| "Mempool inclusion. Block solvers see the tx, include in the next block." | M. It is what `/live/mempool` shows. |
| "a network observer who logs the first peer to broadcast a transaction is looking at a random peer at hop ~10, not the originator. The originator is one of many plausible upstream nodes — and they vary per tx, per peer, per minute." | "A listener hears the bloom. What came before it, he doesn't." `Send another` shows that the next one takes another way. |
| It ran by itself, and nothing could be pressed. | `Send another`, `What a listener sees`. The next payment still comes by itself, after 19 seconds. |
| **Lighthouse in fog** (`view-tags.tsx`) | |
| "P3 · View Tags", "MONERO PROTOCOL · 03 · WALLET SYNC · 2022 UPGRADE", "FIG. 03 · LIGHTHOUSE-IN-FOG · SCAN RACE", "1-byte hint", "Ready" | M. The year stands in the tab Tech of `/monero`: "Since 2022, every output carries a 1-byte hint". |
| "Hard-fork v15", "Hardfork v15 · Aug 2022" | M. The number and the month stand nowhere else that is right: the timeline of `/learn` and the tab Origin of `/monero` name 2023 and 2024 (see NOTES). The link "30 to 40%" leads to the announcement of that upgrade. |
| "View tags — a 256× wallet speedup for free", "SPEEDUP 256×", "Wallet scan ~256× faster" | Wrong, as section 3 says. "All in all a wallet needs 30 to 40% less time", with its link. |
| "your wallet must compute ECDH against every output ever created", "no need to do the slow ECDH", "Full ECDH on all 256", "Full ECDH on ~4 candidates" | Wrong: that is the first step, and it is needed with the byte, too. "For each payment the wallet first finds a secret that only you and the sender can know. That step stays. The byte saves the second one, 255 times out of 256." |
| "255/256 outputs are rejected by a fast equality check before any expensive math", "she dismisses 255 of 256 with a glance" | "Let 255 *go by.*" "Your wallet knows which byte yours would have, and lets 1,020 go by." "Before any" was wrong, for the same reason. |
| "~256 ms/block", "~1 ms/block", "OUTPUTS / BLOCK ~256", "PRE-2022 SCAN 256 ms", "VIEW-TAGGED 4 ms", "Mobile sync minutes → seconds" | Invented: no source. "Where the time goes" stands in their place, and has one. |
| Two walls of 256 cells side by side, and the left one is slower | `With the byte` and `Without it` on the same 1,024 boats, and below them the 2,048 grains twice. |
| The cells show their byte under the pointer: "output #12 · tag=0x3f" | M. |
| "A lighthouse keeper, searching for one ship in fog. Without view tags she walks the cliff edge inspecting every silhouette. With view tags every non-matching ship has a different color signal lamp." | The picture itself. |
| "If the byte doesn't match what your view-key would produce, the output cannot possibly be yours." "If it does match, you still do the full check (4 in 1024 false positives on average)." "~1/256 of outputs" | "One in 256 has the right byte by chance", "What has to *be opened*", and on the card how many of the opened ones are there by chance. |
| "Zero cost to privacy", "Privacy delta ±0 bits", "Why this is privacy-neutral: the tag leaks nothing an attacker couldn't already learn by trying to match … Adversaries observe the same 1/256 hit-rate for every wallet — no fingerprint." | M. The tab Tech of `/monero` says: "No privacy loss — the tag carries no identifying information." |
| "Tx size overhead +1 byte", "1 byte appended to the output. Visible to all." | "Every payment carries one byte." It is one for each output, and a transaction has two or more. That all can see it: M. |
| "Sender computes r·A", "tag = first byte of H("view_tag" ‖ r·A ‖ idx)", "Wallet recomputes tag from a·R", "derived from the same shared secret used for the full output ownership check" | "a secret that only you and the sender can know". The letters, and that the byte comes out of that same secret, stand in `?p=stealth`. |
| It ran by itself, and nothing could be pressed. | `With the byte`, `Without it`, `Another night`. |
| **Camouflage tailor** (`ospead.tsx`) | |
| "OSPEAD · Camouflage Tailor", "MONERO RESEARCH · ECONOMICS OF DECOYS", "FIG. O1 · DECOY vs REAL-SPEND DENSITY · ILLUSTRATIVE", "Illustrative curves" | M. Illustrative no more: the ages of the decoys come from the wallet's own curve and from OSPEAD's. |
| "the camouflage doesn't match the *forest*" | "Does the coat *fit?*" |
| "Ring signatures only hide you if your decoys look like real spends." "The hiding only works if that distribution matches how outputs are really spent." | "The decoys are mostly older, so a young coin stands out in red." and, when it fits, "The decoys are as young and as old as real coins. A guess is now hardly better than chance." |
| "Monero Research Lab's OSPEAD work estimates the true spend distribution and compares it against the distribution wallets actually sample from. The gap between the two curves is the finding." | "Rucknium, who researches for Monero, estimated it from the rings since August 2022.", and the two hills: "Blue is how old real coins are, gold how old the decoys are." |
| "ACTIVE RESEARCH · not shipped", "STATUS RESEARCH, not deployed", "Deployment: not before the next fork" | "The wallets still cut the old way, as of 26 Dec 2026", and "it would have to come with an upgrade of the network". |
| "Not peer-reviewed", "Peer review: not yet", "preliminary" | **Still true, and M.** The page says "estimated". It stands nowhere else on the site. |
| "they rest on assumptions about ring-member independence and on how many users run patched wallets" | **Still true, and M.** It stands nowhere else. |
| "sampled from a fixed gamma distribution over output age" | "The wallets still cut the old way, and Time tide shows how." |
| "OSPEAD — Optimal Static Parametric Estimation of Arbitrary Distributions, by Rucknium at the Monero Research Lab, CCS-funded" | "Rucknium, who researches for Monero". The long name, and who paid for it: M, nowhere else. |
| "The pattern was cut decades ago from a photograph of the forest. The forest has since changed." | The picture itself. "Decades" was wrong: Monero began in 2014. |
| "You cannot observe real spends directly. Every ring member looks alike on-chain. The real-spend distribution has to be recovered statistically, not read off." | "estimated it from the rings". The reason: M. |
| "A Bonhomme–Jochmans–Robin estimator separates rings built by the standard algorithm from those built by third-party wallets; a Patra–Sen inversion then separates the decoy density from the real-spend density." | M, nowhere else. It is in the work that "Rucknium, OSPEAD" links to. |
| "estimated attack success 23.5%, an effective ring of 4.2 rather than 16", "7.6%, effective ring 13.2 — close to the 6.25% ideal", the bar "EFFECTIVE RING 4.2 of 16 nominal" | "Right in 23.5 of 100 · as if only 4.2 stood there", at every cut between the two, and "By pure chance it would be 6.3." |
| "too few decoys here · Δ 12", "too many decoys here", "matched", on a line that runs along the ages | M. What is bare is red on the coat, and the hills show where one is higher than the other. |
| "✗ mismatch — decoys skew older than real spends", "✓ mismatch largely closed" | "Too short below.", "It gets closer.", "It fits." |
| "Most real spends happen soon after an output is received", "Worst affected: spends of young outputs", "they just ask which ring member the sampler was unlikely to have chosen" | "Many coins are spent in their first hours.", and "An observer sees sixteen ages and names the one that the coat covers worst." |
| "Spending an older output is, today, the better-camouflaged act — which is precisely backwards from how people actually use money." | M, nowhere else. |
| "A change to decoy selection is only safe if wallets adopt it near-uniformly — a split population is itself a fingerprint." | "*All at once, or not at all.* If some wallets changed their coat and others didn't, the coat itself would tell them apart." |
| "FCMP++ retires decoy sampling altogether by proving membership in the whole chain" | "With FCMP++ a payment no longer hides among 16 coins, but among all of them.", with the link to Murmuration. |
| "Decoy selection · Time tide → — read that first; this is its sequel." | The link to Time tide. Time tide links back. |
| The buttons "Current gamma sampler" and "Apply OSPEAD refit" | "Back to today's" and "Cut it anew", and the slider between them. `Another sixteen` is new. |

**Where the pages differ from the mockup, and why**

*All three*
- The camera's shift to the side goes by the height of the stage and not by its width, because the still fills the stage by its height. So the picture that comes stands where the still stood. At 1,440 px it is the mockup's place to the pixel. At 1,760 px Botanical bloom lies about 22 px further left than in the mockup, the other two less.
- The words over the picture appear and go at once. The mockup fades them.
- Where the picture stands still, the card says in one more sentence what it shows, as Time tide does.
- `glide()` replaces what the mockup eases by a constant for each picture, and a `pow()` of what may be below zero is written out.

*Botanical bloom*
- A stem is not cut after 17 hops. In 300 stems seven are longer. The picture has 17 beads, as in the mockup.
- The last column of the histogram is called "26+", because it holds all that are longer still.
- "The first hop is certain, because a sender always passes it on." is new, with the link to `levin_notify.cpp` that section 2 names. Without it "On average 5 hops" and "20 in 100" can't be brought together. The next sentence says "right after it" for "after the first hop".
- While the thousand payments are worked out there is an em-dash. A payment that comes by itself is not read out.
- On the still the words "the sender" go when the listener is chosen. The light itself is in the picture and stays, and the card says that this picture shows the stem.

*Lighthouse in fog*
- "Without the byte the wallet works out the whole address of every single payment, *to find the one that is yours.*" The mockup says "only to see that it isn't yours", and one of them is.
- "None has it by chance, so this one is yours." on the nights with none. The mockup has "This one is yours.", and section 3 E asks that the card names how many.
- More than twelve that fit are a number. The mockup has words up to twelve and then says "undefined to open". On a phone the words beside the second step end where the drawing ends.
- The beam goes on from where it stands on the still. A variable of the shader that nothing uses is left out. The noise in the water is worked out by a function in `scene.ts`, equal to the stage's at 200,000 places, because the stage's would count against Time tide's limit (see NOTES).

*Camouflage tailor*
- "An age counts from the moment when the coin can be spent." is new. The ages in the drawing begin there, and without the sentence "a minute" is wrong: nobody can spend a coin that is a minute old.
- "Rucknium … *estimated* it", not "worked it out". The source says estimate.
- Links: to the upgrade of the network, to `wallet2.cpp` with the day, and to Time tide, as section 3 E asks.
- "The real one is just as old." when both are of the same age. The mockup says "The real one is 2 hours old." after "a coin that is 2 hours old".
- The ear gets one sentence when the cut has come to rest, and not one for each step. The answer below is read out after `Another sixteen` alone.
- More than four coins of one age stand closer to each other, so that none leaves the drawing. On a phone "a year" stands at its edge.
- The two drawings keep their canvas while the cut moves. With the frame's `useDrawing` and `Thousand` they flicker (see NOTES).

**The faults that were planted,** in copies, in one browser. Each line of the three `check.mjs` was red once:

| `check.mjs` | Fault → what turned red |
|---|---|
| Botanical bloom | a random number less before the first hop → 300 stems, and the card · 61 computers listen instead of 60 → 252 and 107 · the first hop counted twice → 6.01 hops on average, none less than two · the sums in one piece → 304 ms · the card counts one payment too few · the light of the sender stays on for a listener (89 → 161) · the next one never comes by itself · it is read out aloud |
| Lighthouse in fog | a random number less before the first boat → all 61 nights · another byte is the right one → 10 of 2,048 instead of 8 · "One have it by chance" → night 13 · the picture keeps the first night → the name stays at its place · the picture does not hear of "Without it" → 404 of 684 points of green light are left |
| Camouflage tailor | 4.562 for 4.462 → 22.4 and 4.5 instead of 23.5 and 4.2, five lines red · another seed → 240, 122 and 57 rings · the guess by the most common age, not by the share → 84, 65 and 61, and other coins named · right and wrong changed over · the drawings stay at today's cut · a new canvas at every step · every step read out · the answer below always read out · the picture does not hear of the cut · the button leads there and not back · the thousand rings twelve times over → 121 ms in one piece · a drawing that keeps its width in a narrower window · the link to Time tide opens another one |
| The tailor's sums, in Node | a hair on each number of the two rules: 20.72, 0.5653 and 8.057 for the curve, 19.38 and 1.62 for the wallet's, nine blocks of waiting, 25 minutes, 15 in a ring. Each red |
| `verify-p-sim`, the facts | a fact without its day → "3 fixed facts, each with a link … and with its day" |

**What went, with its subject.** The three gates below leave the old ones out by themselves.

- `verify-sims`, for all three: that the address opens the right one, the chip, no sideways scroll at 390 px, and a picture with reduced motion. `verify-p-sim` asks it. That Time tide and the tailor lead to each other: the two `check.mjs`. That a drawing survives another width: the tailor's `check.mjs`, for its two. **Not asked any more:** that OSPEAD holds 80% of the frames a second of the other simulators on a processor six times slower. In its place no piece of its script may take longer than 50 ms there, and Botanical bloom has the same line.
- `verify-reduce`, for all three: no animation runs with reduced motion. `verify-p-sim` asks it. Botanical bloom was also one of the two pages that prove that something does move without that wish. The mempool is left.
- `verify-chart-legibility`, for Botanical bloom: the words in its drawing are large enough, inside it, and none run together, and the text beside it is not much larger. The drawings are canvases now, and **no gate reads the words in them.** Measured once by hand, for all three, at 390, 1,440 and 1,760 px: 12.5 to 15 px, all inside, none together.

**The `verify` skill,** on the built site, local `/api` at 501. Every control was moved once at each width.

- `/learn/sim?p=dandelion`, 1,760 px, Classic, from `/about/terms` by the palette: the stem grows, the bloom bursts, the seeds fly. `Send another`: "4 hops in the dark.", two payments, on average 5.5. `What a listener sees`: the sender's light and its name go, two red rings run round the bloom, "heard here first". `All of it` brings the stem back.
- The same at 1,440 px by its address, and at 390 px by touch from the list of the wall. The page stands at its top.
- `/learn/sim?p=viewtags`, the same three ways. `Without it`: all 1,024 lamps light up as the beam comes by, "yours" and the green light go. `With the byte` brings them back. `Another night`: three to open, then four, and the boat with the name lies elsewhere.
- `/learn/sim?p=ospead`, the same three ways. The slider to the middle: "It gets closer.", 9.6 of 100, as if 10.4. `Cut it anew`: the coat closes on the body, the red goes, "It fits.", 7.6 and 13.2, and below 242 falls to 60 while the gold hill moves over to the blue one. `Another sixteen`: other coins, another answer. `Back to today's` leads back to 23.5 and 4.2.
- With reduced motion, at 1,440 px: the still with its chip, every control works, and the card says what the picture shows. Once another state is chosen the picture is dimmed.
- Indigo and Phosphor, switched in the design panel, at 1,440 px: stage and parts, all readable.
- Broken: the script of the scene blocked → the still, its chip, and every control as with reduced motion. The window made smaller while it loads and larger again → the canvas follows, nothing stands out to the side.
- The console had the 501 of the local server and a hint of the browser about the screenshots, and nothing else.
- UNVERIFIED: a real phone, and a computer with a graphics card.

DECISIONS: none. Aqua ruled nothing during this session.
LEDGER-LINE: none.
INFERRED:
- **A stem has no longest one.** The mockup cuts after 17 hops, the rule doesn't, and section 5 asks for the rule's average.
- **"The first hop is certain" stands on the page,** with the link of section 2 that had no place in the mockup.
- **The numbers of the stem are rolled for each payment.** The source rolls once for each computer and ten minutes, and a payment meets the same chance at each hop. So the average is the same.
- **The words for the ear.** The tailor's card changes with every step of the slider. It is read out in one sentence when it has come to rest, because section 5 asks for "read out once".
SCOPE SWEEP: to follow
DISCLOSED:
- With three more folders Time tide's first load was 46 bytes over its limit for a while, because the lighthouse took `noise3` from the stage. It is worked out in the lighthouse's own scene now, and Time tide's files are as they were.
- The public repositories `monero-project/monero` and `Rucknium/OSPEAD` were read to check the rules. Nothing was copied from them.
- My first look at Indigo and Phosphor was void: it had set the theme by a name that the site doesn't know. The one above was taken with the design panel.
PR: to follow
LOG-LINE: to follow
NOTES:
- **Still true, left out by the mockup, and said nowhere else on the site:** OSPEAD is preliminary and not peer-reviewed · it rests on assumptions: that the coins of a ring are independent of each other, and how many people use a wallet that has been patched · its long name, and that the community paid for it · the names of the two estimators · an old coin is better hidden than a young one · a computer passes stems on to two neighbours, and picks new ones every ten minutes. L2 may want the first one back.
- **The palette finds the three by "Dandelion++", "View tags" and "OSPEAD"** and not by their new names, as it is with Time tide. `src/nav` belongs to -69 or later.
- Two other pages have the view tags at the wrong time. The upgrade was on 13 August 2022. `data/timeline.ts` says "Jul 2023", and `pages/monero/OriginTab.tsx` "2023-04" and "2024-01".
- **Time tide's limit is nearly full.** What two simulators take from a shared file stands in the first load of every one. `random.ts` takes `rng` from `stage/geo`, so all of that file is in it. Whoever merges a folder with `Slider`, `Bar` or `noise3` meets the same.
- The frame, solved in my folders: `useDrawing` and `Thousand` throw their canvas away for every change, which flickers when something moves (`useKept` in the tailor's form keeps it). `ox` of a camera counts by the width of the stage and the still by its height, so picture and still lie apart at other widths (`SIDE` in the three scenes). `verify-p-sim` goes on for 15 seconds when no page came.
- On two of the first 24 nights your boat lies at the right edge at 1,440 px, and its name is cut or outside. On a phone no name stands in the picture, and your boat is outside it on 6 of 20 nights. Boats and camera are the mockup's. For phones that is 7.1.
- At neighbouring seeds the mockup's random numbers begin alike, so some lengths of a stem come several times in a row. Kept as approved.
- "He" for the listener and the observer is the mockup's word.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
