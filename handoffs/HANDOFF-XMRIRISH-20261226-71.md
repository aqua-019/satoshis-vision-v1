---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-71
branch: claude/pensive-ride-sus1pn
base: v7
status: done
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

- [x] `verify-p-sim` is green for `dandelion`, `viewtags` and `ospead`, at 390 and 1,440 px, with motion and without.
- [x] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [x] Ten thousand stems have five hops on average, within a twentieth, and none has less than one.
- [x] With the slider at 0 the card says 23.5 and 4.2, at 100 it says 7.6 and 13.2, and on the way it never rises by more than a tenth of a point. Fails when: one of the four numbers of the curve changes.
- [x] `Another sixteen` names the coin with the highest share of real to decoy, checked by hand for five rings, and says truthfully whether it was the real one.
- [x] The card of Lighthouse in fog is right for nights with none, one and five boats that fit by chance.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/sim?p=dandelion`, `/learn/sim?p=viewtags` and `/learn/sim?p=ospead`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

STATUS: DONE. Everything in section 3 is built, tested and reviewed, and stands on `v7` at `257b3750`, with -68 in it. L2 may want to look first at the first point of INFERRED, where section 5 and the approved curve do not agree to the letter, at the first and the last two differences of Botanical bloom, and in NOTES at what is still true and stands nowhere else now.
MODEL: the lead for the code, the sums, the gates and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Section 6 ran once on `c1a73bec`, with `v7`, the branch of -68 and `main` in it, from its first line to its last, in CI's browser, Chromium 148, and with the fonts that CI has: all exit 0, in 17 minutes. After it nothing but the handoff of -68 came in (`a93d3d55`), and the commands without a browser ran once more on that: all exit 0. Besides these, 16 gates were run one by one on the same tree before `main` came in, and exit 0: the 15 whose source names the address or the folder of the simulators, and `verify-coldboot-live`. In a rehearsal `verify-sims` had one red line while a second run took the processor, the speed of `carrot`, one of the old ones, and none alone. One box needs a word:
- "names nothing outside YOURS": against `v7` at `257b3750`, which has -68 in it, the command names the 27 files of the three folders and this file. Against the branch of -68, as L2 had ruled, it names the same.
REVIEW: both in fresh contexts that did not build it. The rules, the numbers, the checks and the list of D: `director-quality`. The look and the use: `design-reviewer`.
- Round 1, five passes: 28 findings, 1 High, 10 Medium, 17 Low, one of them found twice. All were reproduced.
- The High one: on the way to the new cut the tailor's figure rises again, and neither the check nor this report said so. Both do now. The curve stays the mockup's (see INFERRED).
- Of the Medium ones seven are repaired on the pages and in the checks, and one in the list of D. Two are differences of Botanical bloom from the mockup that this report had not named: the first stem on arrival, which is named below with its reason, and "25" on the axis, which was repaired after round 2.
- Of the Low ones three are repaired, because each made something false or unsure: a line of a check that was red once in eight runs, a comment in it, and the slider's word one step away from its ends. What they found wrong in this report is corrected, and the rest stands under the differences or under NOTES.
- Round 2, three passes, only on what had changed since: 11 findings, no High, 3 Medium, 8 Low, one of them found twice. All were reproduced. Of round 1 nothing was left open.
- The three Medium ones are repaired. "25" stands on the axis again where there is room for it. The line "is read out once" had taken the switch of an attribute for something that is read out. And five lines of the checks named more than they looked at. Each repair was tried in the way in which the judge had found the fault. No third round has looked at them, nor at the six lines of the checks that the rehearsal of section 6 changed after it (see DISCLOSED).
- Of the Low ones the sentence on the blue curve is repaired, because by the word it was false, and a comma, because a check reads that sentence now. Four were mistakes in this report and are corrected. One stands under NOTES.
- After the merges two readers held the three folders against the newer frame, and this report against git and the records. The pages and the rules were not judged a third time. 11 findings, one of them found twice: ten in the words of this report and of the pull request, corrected, and one in `verify-p-sim`, which stands under NOTES. One of the ten was a planted fault whose red nobody had written down. It was planted once more, and it is red.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1: 28 (1 High, 10 Medium, 17 Low) · round 2: 11 (0 High, 3 Medium, 8 Low)

*Base: `c5afca0383670d8092d6c7b5215db3300c5ce8c8`, the head of the branch of -68 when this began, because -68 was not in `v7` yet. At the end came in, as L2 ruled, `v7` at `430d9ee1`, with -54 in it, and the branch of -68, at `3fec5114` and once more at its last commit, `445b544b`; and `main` at `a451c2d7`, because it had moved (section 4). Four merges with `--no-ff`, no clash. The tree of `445b544b` is byte for byte that of `v7` at `257b3750`, where -68 came in with #292. So that is the `v7` this one stands on.*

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
| Botanical bloom | 300 stems from the first seed on: hops, sway and place of the bloom, to nine digits (but for the seven longer ones) · 231 and 97 of 1,000, payment by payment · the lengths of 3,000 stems · and by the rule alone: 10,000 stems have 5.01 hops on average, none less than one · 92 of the 97 come from a sender who hands it straight to a listener | "231" and "97" with the words beside them · the card after five more payments: hops, count, average · the two new sentences, by the word · the bloom and its name in the picture, for two payments, and for the second one the hops, the sway and the place that the picture is given |
| Lighthouse in fog | 61 nights of 1,024 boats: where each lies, which fit, which is yours, how many are to open (4 on the first) · which 8 of 2,048 payments fit · and by the rule alone: in a thousand nights one in 255 fits by chance | the card on each of the 61 nights, with none, one, five and up to 15 by chance · "2,048" and "8" with the words beside them · the name of your boat in the picture on two nights, and on the second its green light at the same place |
| Camouflage tailor | the shares of 170 steps of age, for real coins, today's decoys and the new ones · the best guess at all 101 cuts: 23.5 and 4.2 at 0, 7.6 and 13.2 at 100, equal to what `facts.ts` has from the source, and from one cut to the next it never rises by more than 0.04 points (the new cut stands 0.22 above the lowest, see INFERRED) · the thousand rings at three cuts, ring by ring: 242, 108, 60 | 50 rings of `Another sixteen`, each worked out by hand in the check: which coin is named, how old both are, right or wrong (8 right, one "just as old") · 242 → 60, 23.5 → 7.6, 4.2 → 13.2 with the button, and back · at eight cuts, among them both sides of each border, the card's words, to be seen and to be heard, both figures, the slider's word and the thousand |

The picture of each is held against the mockup's at second 8: 100.0 of 100 of the light lies at the same place.

**Sizes, in bytes,** as section 6 measured them after the merges

| | First load, gzip | Its own scripts, raw | Its scene, gzip | Stills |
|---|---|---|---|---|
| Botanical bloom | 106,724 | 7,204 | 2,895 | 85,386 and 44,116 |
| Lighthouse in fog | 106,160 | 5,867 | 3,028 | 85,356 and 42,168 |
| Camouflage tailor | 109,349 | 12,968 | 3,187 | 79,446 and 36,558 |
| For comparison: Time tide | 107,120 | 8,000 | 2,814 | not touched |

None has a style sheet of its own. `limits.json` of each says 110,000 and 5,500, as section 4 names them, and for the scripts what was measured and a tenth more. Since then Botanical bloom has 323 bytes more, the tailor 113 and the lighthouse 13, all inside their limits.

**The list of D: what the old three say or let the reader do, and what became of it.** `M` = left out by the mockup.

| Old | Now |
|---|---|
| **Botanical bloom** (`dandelion.tsx`) | |
| "P2 · Dandelion++", "MONERO PROTOCOL · 02 · NETWORK PRIVACY · BIP D++", "FIG. 02 · BOTANICAL · STEM ⟶ FLUFF", "P2P TOPOLOGY · UNROLLED HORIZONTAL", the badge "Ready" | M. "BIP D++" is wrong besides: BIPs are Bitcoin's proposals. |
| "Dandelion++ — where the *originator* gets lost" | "Where did it *begin?*" |
| "A transaction grows along a private stem of peers." "Stem forward." "1-of-1 stem" | "Each computer hands it to one other, until one of them tells everybody." |
| "a coin flip with p=0.1 converts the stem into a broadcast 'fluff'", "p_fluff = 0.10", "p=0.10" at each hop, "STEM PROB 0.90", "FLUFF PROB 0.10", "Each peer flips a biased coin: p=0.10 fluff, p=0.90 keep stemming" | Wrong: it is 20 in 100. "20 in 100, 39 seconds" with the link to the file, and "One in five blooms right after it". |
| "Stem 10", "1 / 0.10 = 10 hops", "a random peer at hop ~10" | Wrong: five on average. "On average 5 hops", and 3,000 stems, a grain each, with a mark at "average 5". |
| "the original sender is hidden in a tree of plausible originators", "Any one of those peers could have been the originator." | True, and now it has a measure: when one computer in ten listens, the first guess is right for 97 of 1,000 payments with a stem, and for 231 without. That is the first part below the stage. |
| "The probability concentrates on no single node.", "OBSCURITY ∞", "ORIGINATOR · obscurity", "adversary set ≈ 2, 4, 8 …+" | Wrong, by the same two figures. |
| "EMBARGO 39s, if no fluff seen", "If no fluff is seen within 39s, the peer flips to fluff anyway. Anti-stall." | "Should one get stuck, an alarm goes off after 39 seconds on average, and the payment is told to everybody." "Within 39s" was wrong: 39 is the average, and each computer draws its own. |
| "STEM PHASE private · deterministic", "FLUFF PHASE gossip · broadcast", "FLUFF ✦", "3 hops · private", and on the drawing "ORIGIN", "h1", "h2" … | "5 hops in the dark.", and on the picture "the sender", a bead for each computer, and "heard here first". The word "fluff" stands in the tab Tech of `/monero`. |
| "A dandelion. The transaction is a single seedhead that grows along a private stem, peer to peer. At some hop the stem snaps — and the seeds puff outward, gossiping to the whole network at once." | The picture itself, and the name. |
| "From the outside, by the time you see a transaction broadcast (the fluff phase), it has already passed through an unknown number of stem hops." | "From outside, only the bloom can be seen.", and `What a listener sees`. |
| "Tx leaves the wallet to its one stem-relay peer (chosen at startup, sticky for ~10 min).", "Stem-relay TTL 600 s" | "The first hop is certain, because a sender always passes it on", with its link. The rest: **M, and it stands nowhere else.** It was true but for "at startup": a computer picks two such neighbours, gives all its own payments to one of them, and picks anew every ten minutes. |
| "Standard gossip — to all 8–12 peers, then their peers, exponential reach.", "N-of-N fluff" | "until one of them tells everybody", and the bloom. The number of neighbours: M. |
| "Mempool inclusion. Block solvers see the tx, include in the next block." | M. It is what `/live/mempool` shows. |
| "a network observer who logs the first peer to broadcast a transaction is looking at a random peer at hop ~10, not the originator. The originator is one of many plausible upstream nodes — and they vary per tx, per peer, per minute." | "A listener hears the bloom. What came before it, he doesn't, unless he stands on the stem." `Send another` shows that the next one takes another way. |
| It ran by itself, and nothing could be pressed. | `Send another`, `What a listener sees`. The next payment still comes by itself, after 19 seconds. |
| **Lighthouse in fog** (`view-tags.tsx`) | |
| "P3 · View Tags", "MONERO PROTOCOL · 03 · WALLET SYNC · 2022 UPGRADE", "FIG. 03 · LIGHTHOUSE-IN-FOG · SCAN RACE", "1-byte hint", "Ready" | M. The year stands in the tab Tech of `/monero`: "Since 2022, every output carries a 1-byte hint". |
| "Hard-fork v15", "Hardfork v15 · Aug 2022" | M. The number and the month stand nowhere else that is right: the timeline of `/learn` and the tab Origin of `/monero` name 2023 and 2024 (see NOTES). The link "30 to 40%" leads to the announcement of that upgrade. |
| "View tags — a 256× wallet speedup for free", "SPEEDUP 256×", "Wallet scan ~256× faster" | Wrong, as section 3 says. "All in all a wallet needs 30 to 40% less time", with its link. |
| "your wallet must compute ECDH against every output ever created", "Full ECDH on all 256" | True, with the byte as without: "For each payment the wallet first finds a secret that only you and the sender can know. That step stays." |
| "no need to do the slow ECDH", "Full ECDH on ~4 candidates" | Wrong, for that reason. "The byte saves the second one, 255 times out of 256." |
| "255/256 outputs are rejected by a fast equality check before any expensive math", "she dismisses 255 of 256 with a glance" | "Let 255 *go by.*" "Your wallet knows which byte yours would have, and lets 1,020 go by." "Before any" was wrong, for the same reason. |
| "~256 ms/block", "~1 ms/block", "OUTPUTS / BLOCK ~256", "PRE-2022 SCAN 256 ms", "VIEW-TAGGED 4 ms", "memcmp prefilter", "Mobile sync minutes → seconds" | Invented: no source. "Where the time goes" stands in their place, and has one. |
| Two walls of 256 cells side by side, "WITHOUT VIEW TAGS · pre-2022" and "WITH VIEW TAGS · v15+", the left one slower, with "Scanned n/256 outputs" below each | `With the byte` and `Without it` on the same 1,024 boats, "1,024 seen · 4 opened", and below them the 2,048 grains twice. |
| The cells show their byte under the pointer: "output #12 · tag=0x3f" | M. |
| "A lighthouse keeper, searching for one ship in fog. Without view tags she walks the cliff edge inspecting every silhouette. With view tags every non-matching ship has a different color signal lamp." | The picture itself. |
| "If the byte doesn't match what your view-key would produce, the output cannot possibly be yours." "If it does match, you still do the full check (4 in 1024 false positives on average)." "~1/256 of outputs" | "One in 256 has the right byte by chance", "What has to *be opened*", and on the card how many of the opened ones are there by chance. |
| "Zero cost to privacy", "Privacy delta ±0 bits", "Why this is privacy-neutral: the tag leaks nothing an attacker couldn't already learn by trying to match … Adversaries observe the same 1/256 hit-rate for every wallet — no fingerprint.", "It's a self-inflicted false-positive rate for an enormous win in scan time." | M. The tab Tech of `/monero` says: "No privacy loss — the tag carries no identifying information." |
| "Tx size overhead +1 byte", "1 byte appended to the output. Visible to all." | "Every payment carries one byte." It is one for each output, and a transaction has two or more. That all can see it: M. |
| "Sender computes r·A", "tag = first byte of H("view_tag" ‖ r·A ‖ idx)", "Wallet recomputes tag from a·R", "derived from the same shared secret used for the full output ownership check" | "a secret that only you and the sender can know". The letters, and that the byte comes out of that same secret, stand in `?p=stealth`. |
| It ran by itself, and nothing could be pressed. | `With the byte`, `Without it`, `Another night`. |
| **Camouflage tailor** (`ospead.tsx`) | |
| "OSPEAD · Camouflage Tailor", "MONERO RESEARCH · ECONOMICS OF DECOYS", "FIG. O1 · DECOY vs REAL-SPEND DENSITY · ILLUSTRATIVE", "Illustrative curves" | M. The gold curve is not illustrative any more: it is the wallet's own rule, and OSPEAD's. The blue one is, and the page says it: "Nobody can see the real ages: blue is an estimate, shaped so that both published results come out." |
| "OUTPUT AGE ⟶ (log scale)", the legend "estimated REAL spends", "current gamma decoys", "OSPEAD refit decoys", and "Figures · Rucknium / MRL, preliminary" | "a minute, an hour, a day, a month, a year" on the coat and below the hills, "Blue is how old real coins are, gold how old the decoys are", and the link "Rucknium, OSPEAD". That the ages lie by their logarithm: M, and the marks show it. |
| The text for the ear beside the drawing: today's curve "peaks at older output ages than the estimated real-spend curve", the new one "tracks" it closely | The card says it: "The decoys are mostly older", "The decoys are as young and as old as real coins". The text beside the drawing names only what is in it, and is the same at every cut. |
| "the camouflage doesn't match the *forest*" | "Does the coat *fit?*" |
| "Ring signatures only hide you if your decoys look like real spends." "The hiding only works if that distribution matches how outputs are really spent." | "The decoys are mostly older, so a young coin stands out in red." and, when it fits, "The decoys are as young and as old as real coins. A guess is now hardly better than chance." |
| "Monero Research Lab's OSPEAD work estimates the true spend distribution and compares it against the distribution wallets actually sample from. The gap between the two curves is the finding." | "Rucknium, who researches for Monero, estimated it from the rings since August 2022.", and the two hills: "Blue is how old real coins are, gold how old the decoys are." |
| "ACTIVE RESEARCH · not shipped", "STATUS RESEARCH, not deployed", "Deployment: not before the next fork" | "The wallets still cut the old way, as of 26 Dec 2026", and "it would have to come with an upgrade of the network". |
| "Not peer-reviewed", "Peer review: not yet", "preliminary" | **Still true, and M.** The source says that the work "has not yet been formally peer-reviewed"; "preliminary" is not its word. The page says "estimated". It stands nowhere else on the site. |
| "they rest on assumptions about ring-member independence and on how many users run patched wallets" | **Still true, and M.** It stands nowhere else. |
| "sampled from a fixed gamma distribution over output age" | "The wallets still cut the old way, as of 26 Dec 2026, and Time tide shows how." |
| "OSPEAD — Optimal Static Parametric Estimation of Arbitrary Distributions, by Rucknium at the Monero Research Lab, CCS-funded" | "Rucknium, who researches for Monero". The long name, and who paid for it: M, nowhere else. |
| "The pattern was cut decades ago from a photograph of the forest. The forest has since changed." | The picture shows that the coat doesn't fit. **Why it doesn't is true, and M, nowhere else:** the wallets' rule was taken from how people spent in Monero's first three years. "Decades" was wrong: Monero began in 2014. |
| "You cannot observe real spends directly. Every ring member looks alike on-chain. The real-spend distribution has to be recovered statistically, not read off." | "Nobody can see the real ages: blue is an estimate". |
| "A Bonhomme–Jochmans–Robin estimator separates rings built by the standard algorithm from those built by third-party wallets; a Patra–Sen inversion then separates the decoy density from the real-spend density." | M, nowhere else. It is in the work that "Rucknium, OSPEAD" links to. |
| "estimated attack success 23.5%, an effective ring of 4.2 rather than 16", "7.6%, effective ring 13.2 — close to the 6.25% ideal", the bar "EFFECTIVE RING 4.2 of 16 nominal" | "Right in 23.5 of 100 · as if only 4.2 stood there", at every cut between the two, and "By pure chance it would be 6.3." |
| "too few decoys here · Δ 12", "too many decoys here", "matched", on a line that runs along the ages | M. What is bare is red on the coat, and the hills show where one is higher than the other. |
| "✗ mismatch — decoys skew older than real spends", "✓ mismatch largely closed" | "Too short below.", "It gets closer.", "It fits." |
| "Most real spends happen soon after an output is received", "Worst affected: spends of young outputs", "they just ask which ring member the sampler was unlikely to have chosen" | "Many coins are spent in their first hours.", and "An observer sees sixteen ages and names the one that the coat covers worst." |
| "The attacker does not need to break any cryptography" | **True, and M, nowhere else.** |
| "Spending an older output is, today, the better-camouflaged act — which is precisely backwards from how people actually use money." | M, nowhere else. |
| "A change to decoy selection is only safe if wallets adopt it near-uniformly — a split population is itself a fingerprint." | "*All at once, or not at all.* If some wallets changed their coat and others didn't, the coat itself would tell them apart." |
| "FCMP++ retires decoy sampling altogether by proving membership in the whole chain" | "With FCMP++ a payment no longer hides among 16 coins, but among all of them.", with the link to Murmuration. |
| "Decoy selection · Time tide → — read that first; this is its sequel." | The link to Time tide. Time tide links back. |
| The buttons "Current gamma sampler" and "Apply OSPEAD refit" | "Back to today's" and "Cut it anew", and the slider between them. `Another sixteen` is new. |

**Where the pages differ from the mockup, and why**

*All three*
- The camera's shift to the side goes by the height of the stage and not by its width, because the still fills the stage by its height. So the picture that comes stands where the still stood. On a stage as large as the mockup's it is the mockup's place to the pixel. On the page at 1,440 px the stage is 810 px high and not 846, and the sender stands 3 px further left, your boat 27. At 1,760 px Botanical bloom lies 25 px further left.
- The words over the picture appear and go at once. The mockup fades them. The frame's `Label` only switches, and words that fade are under 4.5 to 1 on the way.
- Where the picture stands still, the card says in one more sentence what it shows, as Time tide does.
- `glide()` replaces what the mockup eases by a constant for each picture, and a `pow()` of what may be below zero is written out.

*Botanical bloom*
- On arrival the first stem stands there grown, its seeds in the air. The stage goes on from where the still stands, at second 8, so the first stem that is seen to grow is the second one, after about eleven seconds. In the mockup the first one grows, too. The other way would be a jump from the open bloom back to bare ground.
- "A listener hears the bloom. What came before it, he doesn't, *unless he stands on the stem.*" and "With a stem, that happens almost only when the sender hands it straight to one of them." are new. Of the 97 right guesses 92 come from a listener on the stem, so the mockup's sentence and its number don't go together.
- A stem is not cut after 17 hops. In 300 stems seven are longer. The picture has 17 beads, as in the mockup.
- The last column of the histogram is called "26+", because it holds all that are longer still. "25", the column beside it, has its name in a window from 1,100 px on. In a narrower one there is room for one of the two, and "26+" says more.
- "The first hop is certain, because a sender always passes it on." is new, with the link to `levin_notify.cpp` that section 2 names. Without it "On average 5 hops" and "20 in 100" can't be brought together. The next sentence says "right after it" for "after the first hop".
- While the thousand payments are worked out there is an em-dash. A payment that comes by itself is not read out.
- On the still the words "the sender" go when the listener is chosen. The light itself is in the picture and stays, and the card says that this picture shows the stem.

*Lighthouse in fog*
- "Without the byte the wallet works out the whole address of every single payment, *to find the one that is yours.*" The mockup says "only to see that it isn't yours", and one of them is.
- "None has it by chance, so this one is yours." on the nights with none. The mockup has "This one is yours.", and section 3 E asks that the card names how many.
- More than twelve that fit are a number. The mockup has words up to twelve and then says "undefined to open". On a phone the words beside the second step end where the drawing ends.
- The beam goes on from where it stands on the still. A variable of the shader that nothing uses is left out. The noise of the rock is worked out by a function in `scene.ts`, equal to the stage's at 200,000 places, because the stage's would count against Time tide's limit (see NOTES).

*Camouflage tailor*
- "Nobody can see the real ages: blue is an estimate, shaped so that both published results come out." is new. In the mockup the blue one simply is "how old real coins are".
- The slider says "as today" and "the new one" at its two ends alone. The mockup says so one step before, too, where the figures beside it are others.
- "An age counts from the moment when the coin can be spent." is new. The ages in the drawing begin there, and without the sentence "a minute" is wrong: nobody can spend a coin that is a minute old.
- "Rucknium … *estimated* it", not "worked it out". The source says estimate.
- Links: to the upgrade of the network, to `wallet2.cpp` with the day, and to Time tide, as section 3 E asks.
- "The real one is just as old." when both are of the same age. The mockup says "The real one is 2 hours old." after "a coin that is 2 hours old".
- The ear gets one sentence when the cut has come to rest, and not one for each step. The answer below is read out after `Another sixteen` alone, as a whole, and when the cut has come to rest. The thousand grains are called "1,000 grains, 242 of them lit." The mockup's name for them says "lit where the guess is right", and not how many.
- More than four coins of one age stand closer to each other, so that none leaves the drawing. On a phone "a year" stands at its edge.
- The two drawings keep their canvas while the cut moves. With the frame's `useDrawing` and `Thousand` they flicker (see NOTES).

**The faults that were planted,** in copies, each in one browser. Each line of the three `check.mjs` was red once:

| `check.mjs` | Fault → what turned red |
|---|---|
| Botanical bloom | a random number less before the first hop → 300 stems, and the card · 61 computers listen instead of 60 → 252 and 107 · the first hop counted twice → 6.01 hops on average, none less than two · the sums in one piece → 304 ms · the card counts one payment too few · the light of the sender stays on for a listener (89 → 161) · the next one never comes by itself · it is read out aloud · **after the review:** the picture keeps the first stem while the name goes on · a listener on the stem says nothing → 0 of the 97 · the next one comes after 21 seconds · **after the second review:** always seven beads, beside "4 hops" · the bloom keeps the first one's place to the side · "hardly ever" for "almost only" · the card is silent about a listener on the stem · the words beside 231 and 97 changed over · **after the rehearsal,** once more: always seven beads · the sums in one piece → 280 ms on the quickest of four pages |
| Lighthouse in fog | a random number less before the first boat → all 61 nights · another byte is the right one → 10 of 2,048 instead of 8 · "One have it by chance" → night 13 · the picture keeps the first night → the name stays at its place · the picture does not hear of "Without it" → 404 of 684 points of green light are left · **after the review:** the boats stay those of the first night while the name goes on → the green light at 1,314 px, the name at 524 · 9 of 2,048 below · **after the second review:** the words beside 2,048 and 8 changed over |
| Camouflage tailor | 4.562 for 4.462 → 22.4 and 4.5 instead of 23.5 and 4.2, five lines red · another seed → 240, 122 and 57 rings · the guess by the most common age, not by the share → 84, 65 and 61, and other coins named · right and wrong changed over · the drawings stay at today's cut · a new canvas at every step · every step read out · the answer below always read out · the picture does not hear of the cut · the button leads there and not back · the thousand rings twelve times over → 121 ms in one piece · a drawing that keeps its width in a narrower window · the link to Time tide opens another one · **after the review:** the way between the two cuts swings toward the real ages, here and in the mockup's lines → each step small, and the new cut 0.29 above the lowest · the answer below doesn't wait for the cut · it is read out in pieces · with reduced motion the sentence about the picture comes before the outcome · "It is closer." for "It gets closer." · "It fits." from 80 on · "as today" at 1 · **after the second review:** the number of the ring stands there on the way, too, so that nothing is new when the answer may be read out · at each cut the ear gets the words of the nearer end · **after the rehearsal,** once more: the picture does not hear of the cut · the button does not lead back · a drawing that keeps its width · the thousand rings twelve times over → 112 ms on the quickest of eight ways |
| The tailor's sums, in Node | a hair on each number of the two rules: 20.72, 0.5653 and 8.057 for the curve, 19.38 and 1.62 for the wallet's, nine blocks of waiting, 25 minutes, 15 in a ring. Each red |
| `verify-p-sim`, the facts | a fact without its day → "3 fixed facts, each with a link … and with its day" |

**What went, with its subject.** The three gates below leave the old ones out by themselves.

- `verify-sims`, of all three: that the address opens the right one, and the chip. `verify-p-sim` asks it.
- `verify-sims`, of OSPEAD alone: a badge MODEL on its drawing. The frame's chips "Model, not live data" and "Worked out in your browser" stand there now. No sideways scroll at 390 px, and a picture with reduced motion: `verify-p-sim` asks it of each. That a drawing survives another width: the tailor's `check.mjs`, for its two. That Time tide and the tailor lead to each other: the two `check.mjs`. **Not asked any more:** that it holds 80% of the frames a second of the other simulators on a processor six times slower. In its place no piece of its script may take longer than 50 ms there, on the quickest of at most eight ways, and Botanical bloom has such a line, too, on the quickest of at most four pages. What else runs on the computer only adds time.
- `verify-reduce`, of all three: no animation runs with reduced motion. `verify-p-sim` asks it. **Not asked any more:** that no `<animate>` stands in the page, which the browser does not count among its animations. None of the three has one. Botanical bloom was also one of the two pages that prove that something does move without that wish. The mempool is left.
- `verify-chart-legibility`, of Botanical bloom alone: the words in its drawing are large enough, inside it, and none run together, and the text beside it is not much larger. The drawings are canvases now, and `verify-contrast` reads the size and the contrast of every word in them, at 390 and 1,440 px. **Not asked any more:** that they lie inside, that none run together, and that the text beside a drawing is at most 1.6 times as large. The first two were measured once by hand, for all three, at 390, 1,440 and 1,760 px: 12.5 to 15 px, all inside, none together.

**The `verify` skill,** on the built site, local `/api` at 501. Every control was moved once at each width.

- `/learn/sim?p=dandelion`, 1,760 px, Classic, from `/about/terms` by the palette: the bloom stands open and its seeds fly. `Send another`: a new stem grows from the sender, hop by hop, its bloom bursts, "4 hops in the dark.", two payments, on average 5.5. `What a listener sees`: the sender's light and its name go, two red rings run round the bloom, "heard here first". `All of it` brings the stem back.
- The same at 1,440 px by its address, and at 390 px by touch from the list of the wall. The page stands at its top.
- `/learn/sim?p=viewtags`, the same three ways. `Without it`: all 1,024 lamps light up as the beam comes by, "yours" and the green light go. `With the byte` brings them back. `Another night`: three to open, then four, and the boat with the name lies elsewhere.
- `/learn/sim?p=ospead`, the same three ways. The slider to the middle: "It gets closer.", 9.6 of 100, as if 10.4. `Cut it anew`: the coat closes on the body, the red goes, "It fits.", 7.6 and 13.2, and below 242 falls to 60 while the gold hill moves over to the blue one. `Another sixteen`: other coins, another answer. `Back to today's` leads back to 23.5 and 4.2.
- With reduced motion, at 1,440 px: the still with its chip, every control works, and the card says what the picture shows. Once another state is chosen the picture is dimmed.
- Indigo and Phosphor, switched in the design panel, at 1,440 px: stage and parts, all readable.
- Broken: the script of the scene blocked → the still, its chip, and every control as with reduced motion. The window made smaller while it loads and larger again → the canvas follows, nothing stands out to the side.
- After the repairs of the first review once more, all three at the three widths, by the same three ways, and with reduced motion: every control, the same words but for the new ones, nothing else to see. "time saved" is grey in all three themes.
- After the repairs of the second review: Botanical bloom and the tailor at the three widths, by the same three ways, and with reduced motion. Every control, the same words but for the two new sentences. "25" stands on the axis at 1,440 and 1,760 px and not at 390. The window made narrower and wider again beside the histogram: the names on the axis follow, and the drawing is back in the next picture.
- After the merges, in the newer frame of -68: all three at the three widths, by the same three ways, and with reduced motion. Every control answered in the same words. The parts below the stage are the same picture as before, point for point, but for the topmost row, where the moving stage ends. The stills, taken once more in that frame, are the same byte for byte.
- The console had the 501 of the local server and a hint of the browser about the screenshots, and nothing else.
- UNVERIFIED: a real phone, a computer with a graphics card, any browser but Chromium, and a real screen reader. What is read out was judged by the attributes of the page and by the text that changes. Some readers may stay silent when `aria-live` turns to `polite` together with the new text, as it does for the tailor's answer and in the frame.

DECISIONS:
1. **Ruled by L2 on 27 Dec 2026, after three hours of looking for -68 in `v7`: this one goes on without waiting for it.** `origin/v7` comes in first, then the branch of -68, each with `--no-ff`, and section 6 runs on that tree. Limits: the box on files outside YOURS is measured against the branch of -68 and not against `v7`. The draft says in its first line that it contains the commits of -68 and is merged after it. The files of -68 stay as they are, and what would have to change in one of them stands under NOTES.
2. **Ruled by L2 on 27 Dec 2026: from now on `v7` stands still for this one.** No further merge of `v7` or `main`, and no new run of section 6 because one of them has moved. It takes the place of the line in section 4 that asks for both before the draft. Limits: the run that was under way is finished, the draft goes into `v7`, its CI is awaited, and there it ends. L2 tests the merged tree and speaks up if something clashes.
LEDGER-LINE: none.
INFERRED:
- **On the way to the new cut the figure rises again, a little.** It falls to 7.36 at 89 and ends at 7.58, in the approved mockup as here, cut by cut. Section 5 says that on the way it never rises by more than a tenth of a point. From one cut to the next it never does: 0.04 at most, and what the card shows goes 7.4, 7.5, 7.6. Read as "never more than a tenth above its lowest", the sentence and the mockup can't both hold. The check asks for both, the step (0.1) and how far the new cut stands above the lowest (0.25). Another curve for the real ages would be a matter for Aqua.
- **A stem has no longest one.** The mockup cuts after 17 hops, the rule doesn't, and section 5 asks for the rule's average.
- **"The first hop is certain" stands on the page,** with the link of section 2 that had no place in the mockup.
- **The numbers of the stem are rolled for each payment.** The source rolls once for each computer and ten minutes, and a payment meets the same chance at each hop. So the average is the same.
- **The words for the ear.** The tailor's card changes with every step of the slider. It is read out in one sentence when it has come to rest, because section 5 asks for "read out once".
SCOPE SWEEP: 27 files in the three folders, and this file, against `v7` at `257b3750`. No line of a shared gate had to change, and no file of -68.
DISCLOSED:
- With three more folders Time tide's first load was 46 bytes over its limit for a while, because the lighthouse took `noise3` from the stage. It is worked out in the lighthouse's own scene now, and Time tide's files are as they were.
- **One of the new lines let its own fault pass, twice.** It asks whether the picture grows another stem, too. First names 40 px apart were too near for a light that may lie 30 px beside each. Then the sender's orange light, while it fades, drew the middle of all that is reddish past the right place for a moment. It counts the violet seeds and the rose rings alone now, and the same fault was red three times out of three.
- One line of Botanical bloom's check was red once in eight runs of the reviewer on an unchanged tree. The page's clock ran on beside the steps of the check. It stands still now: 19.2 seconds, idle and with the processor busy.
- **Eight more faults, planted by a judge in round 2, left my checks green.** Seven of them are red now. The eighth keeps the other 1,023 boats where they were and moves yours alone. No line holds that, and the name of the line says now what it does hold: "your boat lies elsewhere".
- **One line of the tailor's check held by luck.** Before it looks whether the red is gone it went back to the picture by `scrollTo`, and here `main` scrolls and not the window. A picture that nobody sees stands still, so the line was green only when a strip of the stage happened to stay in sight. It was red in one run beside other gates. It goes to the stage itself now. After that the line on the narrower window let its own fault pass, because the two drawings were painted only when the window had changed already. It looks at them in the wide one first now, and the fault is red again.
- Four more lines were red in CI's browser while other gates ran beside it, all of them because of the check and not of the page: `Send another` compared the picture with the second payment when the third had come by itself, `Back to today's` was read one step too early, the second drawing in the narrow window was asked for its width while nobody saw it, and 50 ms were 52 on a busy computer. Each waits for the state itself now, or takes the quickest of several. Botanical bloom's 50 ms were never red, and take the quickest of up to four pages now as well.
- The reviewer who planted faults of its own in round 1 was stopped by auto mode at `git checkout HEAD -- …` in its own copy, and did not go round it. So three of the four faults that I had asked for were planted, in one build.
- The public repositories `monero-project/monero` and `Rucknium/OSPEAD` were read to check the rules. Nothing was copied from them.
- My first look at Indigo and Phosphor was void: it had set the theme by a name that the site doesn't know. The one above was taken with the design panel.
PR: #300, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/300. It was opened on `bba1499b`, and after that came section 7 and its boxes alone. What CI said stands in its text
LOG-LINE:
- XMRIRISH-20261226-71 · done · v7 — Botanical bloom, Lighthouse in fog and Camouflage tailor stand as approved, in the frame of -68: a payment that is handed on in the dark until somebody tells everybody, and the first guess is right for 97 of 1,000 instead of 231; one byte that lets a wallet pass 255 of 256 boats by; a coat of decoys that leads from 23.5 right guesses in 100 with today's cut to 7.6 with OSPEAD's. What the old three had wrong is gone, ten hops on average and a wallet 256 times faster. Each has a `check.mjs` that works its sums out beside the mockup's own code · PR #300
NOTES:
- **Still true, left out by the mockup, and said nowhere else on the site:** OSPEAD has not been peer-reviewed · it rests on assumptions: that the coins of a ring are independent of each other, and how many people use a wallet that has been patched · why today's cut doesn't fit: it was taken from how people spent in Monero's first three years · an attacker needs to break no cryptography for it · an old coin is better hidden than a young one · its long name, and that the community paid for it · the names of the two estimators · a computer passes stems on to two neighbours, all its own to one of them, and picks anew every ten minutes · view tags came with v15, in August 2022. L2 may want the first three back.
- **The palette finds the three by "Dandelion++", "View tags" and "OSPEAD"** and not by their new names, as it is with Time tide. `src/nav` belongs to -69 or later.
- **Other pages say what these three no longer do.** View tags came on 13 August 2022: `data/timeline.ts` says "Jul 2023", `pages/monero/OriginTab.tsx` "2023-04" and "2024-01". `pages/monero/TechTab.tsx` has "skip 255/256 of work on outputs that aren't theirs" (the first step stays) and a stem of "hand-picked peers" (they are picked at random). `pages/monero/AttacksTab.tsx` has the "Dandelion++ rollout in 2018": it came with release 0.16.0.0, on 23 May 2020, says getmonero.org. It also has "Patched in v0.18 with new gamma distribution", and the wallets have 19.28 and 1.61 to this day. `pages/monero/BottomLineTab.tsx` and `pages/_education/Journey.tsx` say that Dandelion++ is "defeating" network-level deanonymization and surveillance, and with a stem 97 of 1,000 are still guessed.
- **What the list of D finds on other old pages may go with them:** "fluff", "Since 2022" and "No privacy loss" stand in the tab Tech of `/monero`, and r·A and a·R in `?p=stealth`. The approved mockups of those two have none of it. Whoever builds them keeps it or names it.
- **Time tide's limit is nearly full:** 107,120 of 107,200 bytes, with these three folders in the tree. What one simulator takes from a file that all share (`parts.tsx`, `stage/geo`) stands in the first load of every one. `Slider` is in it since the tailor and costs the next ones nothing. Whoever takes `noise3` from the stage adds it to all, and does better to work it out in the scene, as the lighthouse does.
- **`verify-p-sim` lets a dead button below the stage pass** when the control before it is still at work. With a dead `Another sixteen`, planted in a copy, its three lines on the controls stay green: with motion the cut that is still on its way answers for the button, and with reduced motion the words for the ear do, which come 400 ms after `Cut it anew`. Two lines of the tailor's own check are red. `changes()` in that gate would have to wait until nothing has changed and nothing was read out for longer than that, 600 ms for example. The file belongs to -68 and stays as it is.
- The frame, solved in my folders: `useDrawing` and `Thousand` throw their canvas away for every change, which flickers when something moves (`useKept` in the tailor's form keeps it). `ox` of a camera counts by the width of the stage and the still by its height, so picture and still lie apart at other widths (`SIDE` in the three scenes). `verify-p-sim` goes on for 15 seconds when no page came.
- **On some nights your boat is not to be seen.** At 1,440 px it lies outside the picture on nights 3, 30, 38, 44 and 52 of the first 61, and under the card on 12, 14 and 22. Night 3 is two presses away. On a phone no name stands in the picture, the boat is outside it on 6 of the first 20 nights, and on arrival its light stands at the very edge, at 388 of 390 px. Boats and camera are the mockup's. For phones that is 7.1.
- With reduced motion the tailor's card changes its height twice within half a second after `Cut it anew` and `Back to today's`, because the sentence on the still picture comes with the words for the ear, and those wait until the cut has come to rest.
- At 390 px the tailor's slider is 160 to 191 px wide, by the length of the word beside it. So a finger that drags back from "the new one" moves nothing for about 50 px, and then the cut jumps. It is the frame's `Slider`, and the mockup does the same.
- With reduced motion `Another night` changes nothing that is to be seen while `Without it` is chosen: the card has the same words for every night, as in the mockup. The ear hears "Night 2."
- **60 of 1,000 is less than chance, 62.5.** Where several ages stand out alike, the mockup's guess takes one that is not the real coin. Over 400,000 rings that gives 7.23 of 100, and a guess at random among them 7.60, which is the exact 7.58 of the card. The rest is the draw of this thousand. It would change the mockup's 242 and 60, so it is a matter for Aqua.
- "From the rings since August 2022", as section 2 has it: the data end in October 2024.
- "An alarm goes off after 39 seconds on average": each computer on the stem draws its own, so with several of them the first one goes off sooner.
- At neighbouring seeds the mockup's random numbers begin alike, so some lengths of a stem come several times in a row. Kept as approved.
- "He" for the listener and the observer is the mockup's word.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
