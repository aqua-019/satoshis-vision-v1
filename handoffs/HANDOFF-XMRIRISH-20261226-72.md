---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-72
branch: claude/loving-feynman-cvusj8
base: v7
status: done
archived: false
mode: normal
outcome: "Assembly line, Two-key chamber and Balance stand as approved: a payment on a belt with five gates, two lights whose waves make a crystal, and sealed letters on a scale."
written_by: cowork
owner: claude-code
---

# HANDOFF — Assembly line, Two-key chamber and Balance

Base: `git fetch origin`, then look whether `handoffs/HANDOFF-XMRIRISH-20261226-68.md` is on `origin/v7` with `status: done`.

- **If it is,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/nifty-lovelace-nf76y2`, the branch of -68, and mind `Before -68 is merged` below. Should that head not build, take its commit `3d2905df6eeda7399787e1c3f139b385f4d12af8`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-72.md` first. The pull request goes into `v7`, never `main`.

**Read first:** section 7 of -68, `How a simulator is added, for -71 to -77`: ten steps, and you follow them. The head of `app/src/v7/sim/page.tsx` lists the files, and `app/src/v7/sim/decoy/` is the example. Then `docs/v7-mockups/pages/README.md`, and the lines of `SHEETS.md` there for these three. Where they and this file differ, this file counts. Nothing is attached.

**Before -68 is merged.** Its frame stands, it builds, and Time tide runs in it. It is being reviewed, so small things in `sim/frame.tsx`, `sim/parts.tsx` and `verify-p-sim.mjs` may still change.

- The stop check counts the open boxes of the handoffs of -68 and -54, too, while you are on that branch. They are not yours: do nothing about them, and leave those files as they are.
- When your three are done, push your branch and look every ten minutes whether -68 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, and take the stills again if `src/stage` or the frame has changed. Only then section 6 and the draft.
- You may resolve every clash in that merge yourself. Where both sides can stand, both stay. A count is counted anew.

Visible on `v7` previews only, until V7 is released. **Six other sessions build simulators at the same time, and others build pages.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Assembly line, Two-key chamber and Balance look and work as approved,** in the frame of -68.
- **What they show is worked out by the rule that they explain,** and the page says that it is a model.
- **Nothing true that the old three say, or let the reader do, is lost without a word.**

## 2 · CONTEXT

Aqua ruled the 20 simulators final on 26 Dec 2026.

| `?p=` | Name | Explains | In `docs/v7-mockups/pages/src/sims/` | The old one |
|---|---|---|---|---|
| `ringct` | Assembly line | RingCT | `20-ringct.js`, `#ringct` | `src/protocols/ringct.tsx` |
| `stealth` | Two-key chamber | One-time address | `25-stealth.js`, `#stealth` | `stealth.tsx` |
| `balance` | Balance | Hidden amounts | `40-balance.js`, `#balance` | `metaphors.tsx` |

In the mockup one file holds a whole simulator: `scene` is its picture, `dock` its controls, `init` what they do and the sums, `below` the parts under the stage.

**The rules, and what they give:**

- **Assembly line.** The payment is the one of `/monero/tech`: block 3,836,454, 1,533 bytes. By gate: 80 for the amounts, 74 for the ring, 110 for the two boxes, 640 for the range, 608 for the seal, 21 in the open.
- **Two-key chamber.** Real sums with toy numbers: powers of 2, of which only the rest after dividing by 1,000,003 is kept. Both sides find the same secret for every throw of the dice.
- **Balance.** Real sums with toy numbers: a lock is 7 to the power of a random number times 3,914,491 to the power of the amount in hundredths, and only the rest after dividing by 2,147,483,647 is kept. The locks on both sides, multiplied, agree exactly when the amounts do.

**Live, and where from:**

- Nothing. All three are models and say so. The payment of the Assembly line is real, and it is named as one.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

- A ring of 16 and Bulletproofs+, since 13 Aug 2022: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- How an amount is kept above zero: <https://www.getmonero.org/resources/moneropedia/bulletproofs.html>
- The most that a box can hold: 2 to the power of 64 of the smallest unit, 18,446,744 XMR: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- One address for each payment: <https://www.getmonero.org/resources/moneropedia/stealthaddress.html>
- The real numbers have some 76 digits: <https://www.rfc-editor.org/rfc/rfc8032>

## 3 · SCOPE

**IN**

**A. The three simulators,** each a folder in `app/src/v7/sim/`, called `ringct`, `stealth` and `balance`: the stage with its scene, the card, every control and every state of the mockup, the parts below, the stills, the limits.

**B. The sums** stand in a file of their own, without React and without a page, so that the gate can run them in Node. With the mockup's seed they give the mockup's numbers. Every sentence round a number holds for every value: one or many, more or less than half, none at all.

**C. The fixed facts** stand in a `facts.ts` of the simulator, each with its day and its link, and the page shows the link where the mockup does. A fixed fact is a date, a figure, or what a person did. How something works is none: it has to agree with Moneropedia. A fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old three: what they say, and what they let the reader do. What the new ones leave out stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Assembly line.** Six places to stand and an amount from 0.1 to 99.9 XMR. The boxes carry that amount until the first gate and nothing after it.
- **Two-key chamber.** `Pay again` lets one more crystal grow, up to twelve, then it begins anew. `What the world sees` against `What your wallet sees`. `Roll the dice again` works out a new pair on both sides, step by step.
- **Balance.** Three senders: honest, five coins too many, a letter with less than nothing. The second one tips the scale. The third one balances, and the range proof refuses it. `Open the letters` shows the amounts, and the fee is open always.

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
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -72. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#ringct`.
- `limits.json` of each: `firstLoadGz` 110,000 at most (Time tide has 105,215), `sceneGz` 5,500. The other two are what you measure and a tenth more. No limit of `verify-vitals` or `verify-cls` moves.
- Long sums (a thousand rings, three days of blocks) must not hold up the page: 50 ms in one piece at most on a computer six times slower.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-p-sim` is green for `ringct`, `stealth` and `balance`, at 390 and 1,440 px, with motion and without.
- [x] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [x] The six parts add up to 1,533 bytes and agree with the four of `/monero/tech`: 74 and 608 are its 682, 80 and 640 its 720.
- [x] For a thousand throws of the dice both sides find the same secret, and for none of them does what is sent along equal it.
- [x] For a thousand payments the two products agree when the amounts do and differ when they do not. The payment with minus three agrees and is refused all the same.
- [x] Letters that are closed give no amount away: not in the page, not in an attribute, not in what is read out.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/sim?p=ringct`, `/learn/sim?p=stealth` and `/learn/sim?p=balance`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

STATUS: DONE. Everything in section 3 is built, tested and reviewed. The branch has `v7` at `430d9ee` (#288), `main` at `a451c2d` (#286) and the branch of -68 at `445b544` (#292) in it. **It goes into `v7` after -68.** L2 may want to look first at the last line of REVIEW, for what was repaired after round 2 has been seen by no second pair of eyes, and at DISCLOSED.
MODEL: the lead for the code, the checks and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open, the one of the draft and CI.
- **Section 6 on `283674e`,** the last commit that changed code. Every command exits 0: typecheck, build, `verify:static`, `verify:bundle` (75 passed), the 19 files of `api/_tests`, and then, one after the other, in CI's Chromium 148 with CI's fonts, `verify-p-sim ringct stealth balance` (67 passed), `verify-sims`, `verify-stage` (121), `verify-hydrate` (42, 1 skipped), `verify-origins`, `verify-contrast` (150, 1 skipped), `verify-mobile` (80, 1 skipped). Nothing failed. After that commit came only the last merge of -68's branch, which brought its report and no code, and this section.
- **In Chromium 159:** `verify-p-sim` for the three on the same commit, 67 passed. The other six passed there in a rehearsal, on the same code but for the five files of `main`.
- **Of the gates that are left to CI** I ran the eleven that look at a simulator, at the wall, at the node count or at the other gates, in 148 as well: `verify-p-simulators`, `verify-chart-legibility`, `verify-reduce`, `verify-ground`, `verify-nojs`, `verify-degraded`, `verify-nav`, `verify-perf`, `verify-vitals`, `verify-peers`, `verify-coldboot-live`. All exit 0.
- **The box about files outside YOURS,** measured as L2 ruled: `git diff --name-only origin/claude/nifty-lovelace-nf76y2...HEAD` names the three folders and this file, and nothing else.
REVIEW: two rounds, each in a fresh context.
- **Round 1, on `576762e`:** `design-reviewer` three times, once for each simulator, and `director-quality` twice, for the rules with the numbers and for the list of D. 19 findings, 17 different ones: 1 High, 5 Medium, 11 Low. The Two-key chamber had none.
  - **High:** the page said that only the receiver can read the number in the two boxes. The sender knows it as well. The sentence is right now.
  - **Medium, repaired:** the link to the "same payment", which is not on today's `/monero/tech` · the amounts over the right pan that ran together · three kinds of gap in the list of D · one more thing that `verify-reduce` had asked.
  - **Low, repaired all the same,** because section 3 or 4 asks for it, or because it was a line of this report: a sentence round a number of the Balance · two texts of checks that said more than they look at · building in pieces of over 50 ms · four lines here. The other four stand in NOTES.
- **Round 2, on `251539f`, only what had changed:** `design-reviewer` once, for the pages and the pictures, and `director-quality` once, for the words, the figures and the checks. 7 findings, 6 different ones: 1 Medium, 5 Low.
  - **Medium, repaired in `6f1ffb7`:** on a phone the two open amounts over the left pan of the Balance read as one number, "16.876.92". The check of round 1 had missed it, for it looked at 1,440 px alone.
  - **Low:** that check was too weak at 1,440 px, too, and is repaired with it. Three quotes in the list of D and one sentence on the tab Tech were wrong here, and are right now. The other two stand in NOTES.
  - **What was repaired after round 2** was seen by the gate, by its planted faults and by me, and by no second pair of eyes. So were the shorter pieces in which the three pictures are built since then.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1: 17 (1 High, 5 Medium, 11 Low) · round 2: 6 (0, 1, 5). One rule came twice, the amounts that run together: in round 1 over the right pan of the Balance, in round 2 over the left one, on a phone. Its check looks at both pans and at both widths now.

*Base: `c5afca0383670d8092d6c7b5215db3300c5ce8c8`, the head of -68's branch when this session began. Merged into this branch since, each with `--no-ff` and none with a clash: `v7` at `430d9ee` (#288), the branch of -68 at `3fec511`, `main` at `a451c2d` (#286), and the branch of -68 once more at `445b544` (#292).*

**Live figures:** none. The payment of the Assembly line is a real one and named as one.

**Sizes, in bytes**

| | Its script | First load with it, gzip | Its stylesheet, gzip | Its scene, gzip | Points in the picture | Stills |
|---|---|---|---|---|---|---|
| Assembly line | 7,340 | 106,605 | 0 | 3,021 | 149,830 | 85,772 and 37,402 |
| Two-key chamber | 6,546 | 106,047 | 121 | 2,616 | 191,738 | 85,700 and 43,730 |
| Balance | 8,430 | 106,973 | 116 | 3,389 | 169,956 | 84,698 and 38,842 |

**Every number that the gate compares with the mockup**

- **All three:** the picture at the second of the still, 100.0 of 100 of its light in the same place, each. The titles of the parts, the names of the controls.
- **Assembly line:** the five of its legend, 80, 74, 110, 640, 608. The four in the mockup of `/monero/tech`, 682, 720, 110, 21. The colour of each of the 1,533 dots, 111 in a row. Where the names of the gates stand, at each of the six places.
- **Two-key chamber:** 40 throws of the dice, eight numbers each. The first: dice 57,412, sent along 897,840, public number 364,280, private number 48,271, and 478,901 on both sides. The ten of the thousand boxes: 44, 107, 167, 267, 315, 596, 734, 823, 972, 998. The card for one payment up to twelve, for the world and for the wallet.
- **Balance:** 120 payments, forty from each sender: every amount, five locks and two products each, and whether they agree. The first: 16.87 and 6.92 go in, 11.24, 12.54 and 0.01 come out, and both sides give 339,035,991. With five coins too many the right one gives 2,139,374,953.
- **Once, by hand, and not in the gate:** the 511,524 points of the three pictures are the mockup's, but for the four amounts in the open letters of the Balance. The numbers that a scene hands over were compared in 720, 1,680 and 960 moments. Two of them differ when the page opens: the fourth crystal, and the wave over the lamps of the Balance. All three stand below.

**The stills** were taken again after the merges, because the frame had changed. All six came out byte for byte as they were.

**The list of D: what the old three say and the new ones do not.** `M` = left out by the mockup. "Nowhere else" = on no other page of V7: neither in a mockup in `docs/v7-mockups`, nor in `app/src/v7`, nor on the mempool page and Updates, which stand already. "The tab Tech", "Origin" and "Learn" mean the new pages of the mockup. "Today's Timeline" is the one that stands now.

**None of the old three had a control.** What moved, moved by itself.

| Old sentence | Now |
|---|---|
| **The old Assembly line** (`?p=ringct`) | |
| One station after the other lit up for two seconds, and all five stood there with their texts | "Where to stand" with six places, and the amount. At "Whole line" all five names stand there, and the card shows one gate at a time. |
| The drawing: a vault with a lock, a mill that presses, a wax seal with turning rays, outputs that pulse | M. The picture is a new one: boxes on a belt under five gates. |
| "MONERO PROTOCOL · 04", "FIG. 04 · ASSEMBLY LINE · L → R", the badge "Ready", "SEALED ✓", "The metaphor", "Why so much math" | M. They say nothing about the protocol. |
| "LIVE" | Wrong: nothing in it was. "Model, not live data." |
| "RingCT — building a confidential transaction", the badge "RingCT" | "In open, out sealed." RingCT stands in the list of the 21 and on the wall. |
| "CLSAG + BULLETPROOFS+", the badges, and the titles of stations 4 and 5 | "Bulletproofs+" stands at the source link. CLSAG: M, it stands in `?p=seraphis` and in the tab Tech. |
| "A Monero transaction is assembled across five cryptographic stations: input commitment, decoy ring, blinded outputs, range proof, and finally a ring signature seal." "A confidential transaction is built on a five-station assembly line." | "Five gates · one payment": Amount, Ring, Two boxes, Range, Seal. |
| "Each station hides a different property of the transaction." "Each station seals one property." "Stations · what each hides" | Wrong for one of them: the range proof hides nothing, it proves. "Each of them closes what the others leave open." |
| "C = aG + xH", "value · blinded", "Pedersen commitment C = aG + xH hides the value x behind a random blinding scalar a." | "A number goes in, and a lock comes out that nobody but you and the receiver can read." That a random number goes in with it: `?p=balance`. The formula: M, nowhere else. The name Pedersen: M, nowhere else. Today's Learn and Timeline have it, and so have today's tabs Tech and Bottom line. |
| "RING 16", sixteen lights with one that is brighter, "15 … decoys join the real spender" | "15 others stand around. … there are 16 that could have been spent, and yours is one." |
| "statistically indistinguishable" | Wrong: `?p=ospead` works out how often a guess is right. |
| "See P1 · Decoy Selection." | "All twenty-one" at the end of the page. |
| "out_0", "out_1", "C=a'G+x'H", "Outputs blinded", "New commitments for each recipient." | "One box becomes two." "Two locks, and what the receiver needs to read them." |
| "x'=stealth" | Wrong: the address has no place in that formula. "Each has a new address of its own that is used this one time." |
| "Σ in − Σ out = 0", "Sum check" | The fee was missing. "As much goes in as comes out, the fee included." |
| "(proven in the rangeproof, not revealed)" | Wrong: the range proof says nothing about the sum. It stands at the seal now. |
| "range proof · O(log n)", "A logarithmic-size proof that every output is in [0, 2⁶⁴]. Prevents inflation." | "A proof shows that every amount lies between zero and 2 to the power of 64 of the smallest unit." "More boxes make it only a little longer." "Without the range proof: … somebody could make coins that nobody notices." |
| "BP+(C₀, C₁)", "~700 bytes" | One proof for both boxes, 640 bytes. |
| "(was ~13 KB pre-BP)" | Wrong: that was the whole payment. That payments shrank: Learn and Origin. That the proofs of two boxes were 12,352 of those bytes and are 640 now: M, nowhere else. |
| "CLSAG(ring, σ) 1.5 KB (was 2.2 KB pre-CLSAG)" | Wrong: 608 with the lock on what goes in. 1.5 kB is the whole payment. |
| "CLSAG", "σ · 16-ring", "1 of 16 keys signed; verifier can't say which." | "One signature for 16. It proves that one of the 16 signed", and "nobody else can tell who paid". |
| "A single linkable spontaneous anonymous group signature." | M, and the long name stands nowhere else. What "linkable" is for: "that it wasn't spent before". |
| "FINAL TX RECORD — what hits the wire": `version = 2`, `unlock_time = 0` | "Counters, types and the fee", 21 bytes that stand in the open. The two by name: M. The mempool page shows both for every payment. |
| `key_image`, `ring: [k0..k15]` | "The way to 16 earlier coins, and the mark of the one that was spent." There are no 16 keys in a payment, as the old one had it. The name key image: `?p=seraphis`, Tech. |
| `commitment: C₀, view_tag: 0x7a` and the same for the second | "Two locks", and "two bytes for the wallets". The name view tag: `?p=viewtags`, Tech. |
| `extra = [ tx_pub_key, payment_id?, view_tags ]` | "The key to them, and a number that only you and the receiver can read." The names: Tech. View tags do not stand there. |
| "TX SIZE 1.8 KB, typical 2-out" | Out of date: with a ring of 11 and two coins in it was some 1.9 kB (getmonero.org, 31 Jul 2020). The payment here has 1,533 bytes with one coin in. With two it would be about 2.2 kB, by my own sum. |
| "VS 2017 −86%, BP, BP+, CLSAG wins" | It rested on the 1.8 KB. The payment here has 88% less than the 13.2 kB of 2017 (getmonero.org, 7 Dec 2017): M, nowhere else. What made payments smaller: Learn and Origin. |
| "VERIFY TIME ~7 ms, batch verify" | No source. That the range proofs of many payments are checked together: M, nowhere else. |
| "ANON PER TX 16, ring members" | "There are 16 that could have been spent", for the one coin that goes in here. With two coins there are two rings. |
| "By the time the package leaves the line, value is hidden, sender is hidden, amount-range is proven without revealing, and the whole thing is signed by one of sixteen possible authors." "The hard problem: prove the transaction is valid (no inflation, signed by an owner) without revealing sender, recipient, or amount." | "By the last gate nobody else can tell who paid, whom, or how much. What everybody can check is that nothing was made up." |
| "none of the stations alone protects the transaction" | "No gate is enough by itself." |
| "Privacy is the product of all five running together. Drop any one and the others collapse" | Wrong: without the range proof everything stays hidden. "Take one away" says what each one's absence opens. |
| "— which is why FCMP++ replaces the entire ring-selection station rather than patching it." | That it replaces the ring: `?p=fcmp` and `/future/protocol`. "Which is why" is wrong. |
| "RingCT is the answer assembled out of zero-knowledge primitives — each one specifically picked to surrender no information." | Wrong at the end: the 16, the mark of the spent coin, the number of boxes and the fee are open. The word zero-knowledge: M, nowhere else about Monero. Today's Bottom line and `/future` have it. |
| **The old Two-key chamber** (`?p=stealth`) | |
| The steps of both sides lit up by themselves in 14 seconds: "computing…", "awaiting derivation", "P = 8b6a7c91f4d8…3e7", always the same | "Pay again", "What the world sees", "What your wallet sees", and "Roll the dice again", which works the steps out anew. The old numbers were typed. The steps end with the secret, where the old ones went on to the address and its key: M. |
| The drawing: two figures in two rooms, a light that blinks, a core that grows and breathes | M. The picture is a new one: two lights whose waves make a crystal. |
| "MONERO PROTOCOL · 05", "FIG. 05 · TWO-KEY CHAMBER", "Ready", "The metaphor", "What this gives you", "See P3 · View Tags" | M. The list of the 21 leads to the view tags. |
| "Stealth address", "ONE-TIME OUTPUTS", "One-time output key" | "One-time address", in the list and on the wall. |
| "DIFFIE-HELLMAN", "This is Diffie-Hellman." | "Two people work out one secret, and send each other nothing that would give it away." The name: M, nowhere else. |
| "ed25519" | "The sums run on a curve", with the link to RFC 8032. The name: M. Updates has it. |
| "View key + Spend key", "ADDRESS COMPONENTS A · B", "Every Monero address is two public keys: A (view) and B (spend)." | "The wallet that has the private view key" finds the payments. "Spending them takes a second key." That the address itself is two public keys: M, nowhere else. |
| "ALICE · sender · ephemeral", "BOB · receiver · long-term" | "The sender's dice, new for each payment", "your address, always the same". |
| "Alice and Bob never talk", "Neither speaks." | "… send each other nothing that would give it away." |
| "Alice and Bob compute the same secret", "without exchanging a single byte beyond Bob's public address" | The first half: "Two people work out one secret." The second is wrong: R goes on the chain, as its own step 3 says. "Sends along." |
| "Every transaction lands at a one-time output key that only Bob can recognize" | "From outside they are four new addresses that have nothing in common with each other, or with the one you gave out." The sender knows it as well, so it says "from outside" and "from the chain alone". |
| "and only Bob can spend.", "Spendable by Bob, who knows x = s + b.", "DERIVED P, x: output key + spend key" | "Spending them takes a second key." The formula: M, nowhere else. |
| "r ← random scalar", "EPHEMERAL r, alice tosses", "she generates a fresh scalar r" | "Rolls the dice. Only the sender knows it." |
| "R = r · G", "share R on-chain", "observe: R from chain" | "Sends along: 2 to the power of the dice." "Reads on the chain what the sender sent along." |
| "forgets: r (after send)" | Wrong: the wallet keeps it. |
| "s = H( r · A ) — she controls r, she has Bob's public A.", "s = H( a · R ) — he controls a, he sees R on chain." | "Takes your public number to the power of the dice" and "takes it to the power of the private number". That a hash is taken of it: M, nowhere else. |
| "Both arrive at the same s", "✓ SAME SECRET", "The two computations · same result" | "The same number from both ends." "The secret, on both sides." |
| "Because r · A = r·(a·G) = a·(r·G) = a · R." | M, and why it comes out the same stands nowhere else. The page shows that it does. |
| "From that secret she derives a brand-new one-time output key P.", "P = s·G + B", "s·G + B == P ?" | "The new address is made from it." The formula: M, nowhere else. |
| "visible to all", "Visible to everyone." | "What the world sees." |
| "never reveals: a · b" | "Has a private number. Only you know it." |
| "LINKABILITY 0 across txs", "none", "Recipient privacy: no address reuse" | "0 can be tied to you", "Ten payments, ten addresses". |
| "even Alice can't recognize her own past payments to Bob" | Wrong: she worked the address out, and her wallet can prove the payment. |
| "Watch-only wallets: view key sees, can't spend" | "Spending them takes a second key." A till with only a view key: `/operate/superstress`. |
| "Sub-addresses: unlimited from one seed" | M, nowhere else. Today's Timeline has it. |
| "the same shared secret s derives the 1-byte view tag — so the prefilter works on every output, without giving an attacker any new information." | That there is a byte, and what it saves: `?p=viewtags`. That it is made from this secret and gives nothing away: M, nowhere else. |
| "Two strangers stand in opposite rooms. Each holds half the math. … the same secret materializes — and from it, a one-time door that only one of them can unlock." | "Two keys make a third." |
| **The old Balance** (`?p=balance`) | |
| The beam swung without end, beside "✓ commitment balance verified" and "bulletproofs+ range proof valid" | Three senders, "Open the letters", "Another payment" and a table with the sums. The beam is level or it tips, as the sums say, and the card says when there is a range proof and when there cannot be one. |
| The drawing: grains that drift behind the scale | M. Lamps all round stand for those who look on. |
| "MONERO PROTOCOL · 14 · CONFIDENTIAL AMOUNTS", "Ready", "Why it matters" | "Hidden amounts", in the list and on the wall. The rest: M. |
| "A balance that verifies without opening the envelopes.", "The two pans hold sealed envelopes of unknown value. The balance still verifies.", "verifiable by anyone · without opening any envelope" | "It adds up, unseen." "Everybody can see that as much goes in as comes out. How much that is stays in the letters." |
| "That is the magic of Pedersen commitments and Bulletproofs+ — proof of equality, without disclosure." | Wrong for Bulletproofs+: that both sides are equal the locks show by themselves. "So a payment carries a second proof." Pedersen: as above. |
| The badges "RingCT", "BP+ range proof" | "The range proof isn't fooled", with the link "Bulletproofs". The name with the plus: `?p=ringct`, Tech. |
| "INPUTS · 3 sealed", "OUTPUTS · 2 sealed" | Two go in and two come out. It is an example in both. |
| "Σ inputs = Σ outputs + fee" | "What goes in", "what comes out, and the fee". In the old drawing the fee lay in no pan. |
| "COMMITMENT 32 B, Pedersen · per envelope" | M. Tech has 64 for two of them. |
| "RANGE PROOF ≈ 96 B, BP+ · per output" | Wrong: 640 for the two boxes of a payment. `?p=ringct` has it. |
| "HIDDEN ADD-OP C₁ + C₂ equals C₃", "Anyone can verify that C₁ + C₂ = C₃ — that the inputs equal the outputs — without ever seeing the individual values." | "Multiply the locks on both sides, and they agree exactly when the amounts do." "In Monero … the sums run on a curve, where points are added." The old sentence had left the fee out. |
| "VERIFICATION log(n), bulletproofs" | Wrong: the size grows like that, and not the checking. `?p=ringct`: "More boxes make it only a little longer." |
| "How commitments hide and prove at once", "A Pedersen commitment C = aG + rH lets you publish "a sealed envelope" whose value you can later prove, but never reveal." | "Each hidden amount is locked into a number that gives nothing away." The formula has it the wrong way round, in Monero the random number goes with G: M. "Never reveal" is wrong, the receiver reads it with every payment. |
| "G and H are two elliptic-curve generators." | "In Monero … the sums run on a curve." That there are two: M, nowhere else. |
| "a is the value (amount). r is a random blinding factor." | "… because a random one goes in with it." This is not in the mockup. |
| "Bulletproofs+ adds the second proof: "every a is in [0, 2⁶⁴)" — i.e. nobody minted a negative amount." | "… a second proof, that each box that comes out holds between 0 and 18.4 million XMR. Minus three has no place on that line." |
| "The two proofs together make confidential transactions mathematically airtight." | M. "Airtight" promises too much: the ring signature has a part in it, and all of it rests on the curve being hard. |
| "Without confidential amounts, Monero would still leak who's rich." | Half true, for an amount does not say whose it is. `?p=ringct`: "Without the hidden amount two payments of the same odd sum can be told to belong together." |
| "With them, every transaction is a sealed-envelope equation that any node can audit but no node can read." | "Everybody can see …", as above. That it is so for every payment: Learn and Origin. |

**Where they differ from the mockup, and why**

*All three*
- Where the picture stands still, the card says what the picture shows, once something else has been picked.
- `pow()` of what may be below zero is a product, and what the shaders never used is gone. The room for points is little more than there are.
- Every fixed fact has its link. That makes seven, where the mockup has one.
- **The points are built in more and shorter pieces.** On a processor six times slower the longest piece was 42, 37 and 55 ms at most, in sixteen cold runs each. One run of the 48 was over 50. What is left there is the browser translating the code for the first time, and no pause can cut that. Time tide, measured beside them, had 43 to 67. It moves no point.

*Assembly line*
- **Sentences that were not quite true.** "Nobody but you and the receiver can read" the lock, and "nobody else can tell": the two of you can. "Of the smallest unit" after 2 to the power of 64, because the slider beside it counts in XMR. "The fee included." "Closes what the others leave open" for "hides", because a proof hides nothing.
- **The bytes add up now.** The legend's five make 1,512 of the 1,533, so a line below it names the 21 that stand in the open. Two boxes: the 11 bytes of the encrypted payment ID are "a number that only you and the receiver can read". Seal: "and the lock on what goes in".
- "More boxes make it only a little longer" is new. It keeps what the old one said of the size of the proof.
- The payment has its day, its block, its "one coin in", and its whole id, so that anybody can look it up anywhere. No address of the site holds the id.
- Beside it a link leads to `/monero/tech`: "The tools behind the gates, one by one". That is true of the page that -64 builds. The one of today has no word on the range proof, the fourth gate.
- The haze behind the first gate is the same for every amount. In the mockup another amount shifts the random numbers of all that is built after it, and so the whole picture.
- On a phone the six places take two rows, the legend wraps, and the drawing has about 58 dots in a row where the mockup has 52.
- The drawing says its six parts to the ear. The amount is read out by the slider alone.

*Two-key chamber*
- "Of the ten can be picked out **from the chain alone**", for "by anybody who looks at the chain": the sender can pick out his own.
- "Spending them takes a second key." and "The new address is made from it." are new. They keep what the old one said of the spend key and of the address.
- After a throw one sentence is read out, and the visible sum is hidden from the ear.
- The two labels on the water have a darker ground. In Indigo and Phosphor their second line had 3.96 to 4.44 to 1, now 5.28 at least.
- The words for "no payment" are gone: it cannot happen.
- When the page opens, three crystals are there and the fourth is growing, as after "Pay again". In the mockup all four are there at once.

*Balance*
- **The open letters:** the two amounts over a pan hang further apart, by 8 units each on the left and by 12 on the right, and all at one depth. In the mockup those on the right run together, and the minus of "−3.00" lies in the 8 beside it. On a phone those on the left read as one number, too. Now the room between two amounts is at least twice the widest gap inside of one, by a sum over 3,000 payments, at 390, 1,440 and 1,760 px, at both ends of the camera's sway and in its middle.
- **The second sender:** "has put more in the right pan than lies in the left one. Nobody has to read the letters: everybody sees the scale tip." In the mockup nobody can read them, and the receiver can.
- "Only the fee is open to everybody" is said on the card, because the receiver reads his amount as well.
- The wave over the lamps does not run when the page opens. The frame lets a picture begin at the second of its still, and there the mockup's first wave is over. It runs for each payment and each sender after that.
- The digits of another amount take their random numbers from a source of their own. In the mockup they shift those of all that is built after them, and so the whole picture.
- **How the sums work:** that a random number goes into the lock of each hidden amount, that the random ones cancel out, that they are new for every payment in Monero and never change here, and that the real sums run on a curve, where points are added.
- "Multiplied, and the same" or "and not the same" stands there in words. In the mockup only the colour says it.
- "So a payment carries a second proof, that each box that comes out …": there is one proof for all of them, and what goes in needs none.
- A closed letter says "sealed" to the ear, and the card has the number of the payment for it, so that "Another payment" is heard.
- The columns of the table are wider than the frame's. A lock can have ten digits, and on a phone it ran over the edge.
- On a phone the bars leave room for their words, and the three senders take two rows.
- **Kept, because it is approved:** with the third sender the letter with less than nothing turns red while it is closed, too, and the card says "minus three". The reader has picked that sender. The fee of 0.01 is an example. The link says "Bulletproofs", as that page does, and in use is Bulletproofs+.

**The faults that were planted,** each in a copy, in one browser. Each of the 21 new assertions was red once, and with nothing broken all were green.

| | Fault → what turned red |
|---|---|
| Assembly line, 8 assertions | the range proof doubles once too often → the six parts · another number in the tab Tech → the four · the payment not named as a real one, and its id cut short → what the page says of it · the colours one gate too late → the dots · a slider that goes down to nothing → the amounts · the amount goes on after the first gate → the picture after it · the slider does not reach the picture → its points · the camera of the fourth gate stands at the third → the six places |
| Two-key chamber, 6 assertions | another private number, and the secret itself sent along → the 40 throws and the thousand · the world sees the ten as well → the thousand boxes · "One of them are yours" → the card · the sum read out as well, and dice that answer to a mouse alone → the dice · the picture does not hear of the next payment → the crystals |
| Balance, 7 assertions | another second base, and random numbers that do not cancel out → the 120 payments · less than nothing let through → the thousand of each sender · only the colour says that the products differ → what the page says · the amount of a closed letter in an attribute → closed letters · the columns as narrow as the frame's → the room for ten digits · the amounts as close as in the mockup, only those on the left as close as there, and each at the depth of its own letter → that the two over a pan stand clear of each other, at 390 and at 1,440 px · letters that stay closed in the picture → the picture |

**What went, with its subject.** No line of a shared gate was changed.

- **`verify-sims` §10, from now on:** the frames a second of `seraphis`, `jamtis`, `carrot`, `cuprate`, `stressnet` and `ospead`, on a processor six times slower. They were measured against `stealth` and `ringct`, and it asks nothing of the six any more: "not asked: the two that the others are compared with have a folder now".
- `verify-sims` §1 and §3, that each opens a simulator of its own, and its chip: `verify-p-sim` has both.
- `verify-reduce`: no animation with reduced motion. `verify-p-sim` has it. **That no `<animate>`, `<animateTransform>` or `<animateMotion>` is in the page:** nobody asks that now. The three have none.
- `verify-gpu`, that no transition and no keyframe moves a thing by its place or its size: it reads `src/mempool` and `src/protocols` alone, so nobody asks it of a simulator in a folder. The stylesheets of the three have neither.
- `verify-chart-legibility`, `ringct` alone: labels of 12 px and more: `verify-contrast` has the size of all that is written. **That no two labels of the drawing overlap, and that none lies outside of it:** nobody asks that now. The new drawing has no label, its legend is text.

**The `verify` skill,** on the built site, at 1,760, 1,440 and 390 px, local `/api` at 501

- **Each of the three:** by its address (200), by the palette, and on a phone by touch from the wall. Every control was moved once at each of the three widths, and once more with reduced motion, and each time the card or the part below said what had happened. Nothing stood out to the side. Classic, Indigo and Phosphor.
- **The picture moves,** and with reduced motion it stands, with no canvas and the chip "Still picture".
- **Broken on purpose:** the script of the engine blocked, and the window made smaller while it loads. The still stands, its chip is there, and every control goes on working.
- `?p=ringct`: the six places, the slider with a finger. `?p=stealth`: four crystals to twelve and one, both ways to look, the dice. `?p=balance`: three senders, the letters open and closed, the next payment.
- The console was quiet, but for the one line in NOTES about the palette.
- **Once more on the merged build,** before its commit: every control, every width and every sentence were the same.

DECISIONS:
1. **Ruled by L2 on 27 Dec 2026 (UTC):** this branch does not wait until -68 is in `v7`. `origin/v7` comes into it, then the branch of -68, each with `--no-ff`, and section 6 runs on that tree. The box about files outside YOURS is measured against the branch of -68, not against `v7`. The draft says in its first line that it has the commits of -68 in it and goes in after it. The limit: the files of -68 stay as they are. If one of them had to change, it stands in NOTES.
LEDGER-LINE: none.
INFERRED:
- **`main` came in as well,** as the third merge, because section 4 asks for it when it has moved. L2's ruling names `v7` and the branch of -68. -68 has taken it in, too. `SITE_PR` and the LOG are as `main` has them.
- **The payment stands in `payment.ts`, not in `facts.ts`,** because there is no page to link it to: the site links no block explorer. Its source is the chain. So the page has its day, its block and its whole id, and anybody can look it up. The id stands there as text and in no address of the site, which is L2's rule in -64.
- **"A commit for each: the sums, the page, the picture"** is read as one commit for each simulator with all three in it.
- **The haze behind the first gate stays the same for every amount,** because section 3 says "nothing after it".
- **The amounts in the open letters were moved apart,** because section 3 says that `Open the letters` shows them. It is the one place where a picture is not the mockup's.
SCOPE SWEEP: the three folders and this file. Beside them only what the merges brought.
DISCLOSED:
- **What was not tested:** any browser but Chromium, and any real phone. How many frames a second the pictures reach was not measured on a real device.
- **What I could not look up from here.** The payment: no block explorer can be reached. The session of -64 read it from the chain, and I compared with what stands on its branch: the same id, block and day, 1,533 bytes, one coin in, two boxes out, a ring of 16. Its list of the bytes, kind by kind, has the lengths of my six parts. RFC 8032: `rfc-editor.org` is refused here. L2 read it. I counted the digits: the order of the base point has 76.
PR: #296, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/296. It was opened on `365a4ed`, and after it came this section alone. What CI says of it stands there.
LOG-LINE:
- XMRIRISH-20261226-72 · done — v7 · #296 three simulators stand as approved, each a folder in the frame of -68: Assembly line (`/learn/sim?p=ringct`), a real payment of 1,533 bytes on a belt with five gates; Two-key chamber (`?p=stealth`), two lights whose waves make a crystal for each payment; Balance (`?p=balance`), sealed letters on a scale that tips for coins made up and is fooled by less than nothing. What they show is worked out by the rule that they explain, and they say MODEL
NOTES:
- **Left as they are, from the review (Low):**
  - At the first gate the digits have two layers, and from the side they can read "112.5" for 12.5. The mockup has the same.
  - At 1,440 by 800 the label of the first gate crosses the title. At 1,440 by 900 with reduced motion it touches the chip "Still picture".
  - With reduced motion the card says "with 12.5 XMR", and in the still no amount can be read.
  - The outer chain of the right pan crosses the last digit of the right amount at many moments. It can still be read.
  - The gate takes the id of the payment from `payment.ts`, as the page does. A wrong digit there would stay green. The id was compared by hand with the branch of -64.
  - `cryptonote_config.h` says the 2 to the power of 64 of all coins together. Of one amount `src/ringct/bulletproofs_plus.cc` says it, `maxN = 64`. Section 2 names the first.
- **`take-stills.mjs` can drop a still without a word.** In a rehearsal `sim/balance` came back without its tall one. It lists the stages as soon as a title is there, and the title of the static file can be there before the simulator is. No gate asks for the tall still of a simulator: `verify-p-sim` compares the wide one, `verify-stage` counts those of all of `sim` together. Whoever takes stills counts them, two for each stage.
- **`verify-sims` §10** asks nothing of six simulators any more, see "What went". Until -76 and -77 are in, nobody measures how fluent those six are.
- **`verify-p-sim` could ask two things more** of every simulator, one line each: no `<animate>` in the page, and no transition or keyframe on a place or a size. See "What went".
- **The frame, four things, the first three solved in the folder here.** No file of -68 had to change. A long `Choice` wraps by itself in it now, so the two rules that did it here went in `283674e`, and every button of the two docks stands where it stood.
  - Its ground under a label (.3) is not enough over a bright picture that moves, in Indigo and Phosphor. Here it was 3.96 to 4.44 to 1.
  - Its columns for `.lck` have no room for a number of ten digits on a phone.
  - Labels of two lines sit half a line too low, where the mockup centres them.
  - At 1,440 by 800 the dock lies partly under the status bar, and at 960 by 700 the card covers the left pan of the Balance.
- **The link to `/monero/tech`** reads "The tools behind the gates, one by one". Until -64 is in, the page behind it has none for the range proof. After that it can say "The same payment, taken apart byte by byte". It is one line in `ringct/form.tsx`, and no check looks at its words.
- **The palette finds a simulator only by the word in `protocol-meta.ts`:** "RingCT", "One-time address", "Balance". "Assembly line" and "Two-key chamber" find nothing.
- **React says "This Suspense boundary received an update before it finished hydrating" (#421)** now and then, when the palette is used while the wall is still waking up. Seen twice in 32 tries, for `decoy` and for `stealth`, both while the address was still `/learn/simulators`. The page came all the same.
- **Three dates of today's `timeline.ts` do not fit what Monero says itself:** RingCT on 10 Jan 2017 and Bulletproofs in March 2018, where the table in its README has 5 Jan 2017 and 18 Oct 2018. And subaddresses in Sept 2018: the wallet of 0.12.0 has them, and that version was needed from 6 Apr 2018 on.
- **Words that stand on no page of V7:** Pedersen, Diffie-Hellman, zero-knowledge for what Monero has today, "spend key" and "view key" for the two of an address. The three say what each of them does. Whoever searches V7 for the word finds nothing.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
