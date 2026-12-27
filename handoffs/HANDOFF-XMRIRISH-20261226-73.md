---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-73
branch: claude/charming-mayer-g2ufs5
base: v7
status: done
archived: false
mode: normal
outcome: "Murmuration and Bloodhound stand as approved: sixteen birds or the whole flock, and a hound that has to choose sixteen ways three times."
written_by: cowork
owner: claude-code
---

# HANDOFF — Murmuration and Bloodhound

Base: `git fetch origin`, then look whether `handoffs/HANDOFF-XMRIRISH-20261226-68.md` is on `origin/v7` with `status: done`.

- **If it is,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/nifty-lovelace-nf76y2`, the branch of -68, and mind `Before -68 is merged` below. Should that head not build, take its commit `3d2905df6eeda7399787e1c3f139b385f4d12af8`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-73.md` first. The pull request goes into `v7`, never `main`.

**Read first:** section 7 of -68, `How a simulator is added, for -71 to -77`: ten steps, and you follow them. The head of `app/src/v7/sim/page.tsx` lists the files, and `app/src/v7/sim/decoy/` is the example. Then `docs/v7-mockups/pages/README.md`, and the lines of `SHEETS.md` there for these two. Where they and this file differ, this file counts. Nothing is attached.

**Before -68 is merged.** Its frame stands, it builds, and Time tide runs in it. It is being reviewed, so small things in `sim/frame.tsx`, `sim/parts.tsx` and `verify-p-sim.mjs` may still change.

- The stop check counts the open boxes of the handoffs of -68 and -54, too, while you are on that branch. They are not yours: do nothing about them, and leave those files as they are.
- When your two are done, push your branch and look every ten minutes whether -68 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, and take the stills again if `src/stage` or the frame has changed. Only then section 6 and the draft.
- You may resolve every clash in that merge yourself. Where both sides can stand, both stay. A count is counted anew.

Visible on `v7` previews only, until V7 is released. **Six other sessions build simulators at the same time, and others build pages.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Murmuration and Bloodhound look and work as approved,** in the frame of -68.
- **What they show is worked out by the rule that they explain,** and the page says that it is a model.
- **Nothing true that the old two say, or let the reader do, is lost without a word.**

## 2 · CONTEXT

Aqua ruled the 20 simulators final on 26 Dec 2026.

| `?p=` | Name | Explains | In `docs/v7-mockups/pages/src/sims/` | The old one |
|---|---|---|---|---|
| `fcmp` | Murmuration | FCMP++ | `30-fcmp.js`, `#fcmpsim` | `src/protocols/fcmp.tsx` |
| `bloodhound` | Bloodhound | Privacy attacks | `35-bloodhound.js`, `#bloodhound` | `metaphors.tsx` |

In the mockup one file holds a whole simulator: `scene` is its picture, `dock` its controls, `init` what they do and the sums, `below` the parts under the stage.

**The rules, and what they give:**

- **Murmuration.** Today one of 16, with FCMP++ one of all coins on the chain. Who guesses among the 16 is right once in 16 by luck.
- **Bloodhound.** Three payments back a guesser has 16 to the power of three ways: 4,096. With the smallest rings of the past: 1, 27, 125, 343 and 1,331.

**Live, and where from:**

- Murmuration: how many coins (figure `set`), the size of a payment now and later, the time to check it, the fee, the state and the date, from `useStanding("protocols")` and `fork`. One grain of the flock's drawing stands for that number divided by 40,000, and the page says how many that is. When no number can be read from the note, that sentence goes.
- Bloodhound: nothing.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

- The smallest rings: 3 since 22 Mar 2016, 5 since 16 Sep 2017, 7 since 6 Apr 2018, 11 since 18 Oct 2018, 16 since 13 Aug 2022: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>

## 3 · SCOPE

**IN**

**A. The two simulators,** each a folder in `app/src/v7/sim/`, called `fcmp` and `bloodhound`: the stage with its scene, the card, every control and every state of the mockup, the parts below, the stills, the limits.

**B. The sums** stand in a file of their own, without React and without a page, so that the gate can run them in Node. With the mockup's seed they give the mockup's numbers. Every sentence round a number holds for every value: one or many, more or less than half, none at all.

**C. The fixed facts** stand in a `facts.ts` of the simulator, each with its day and its link, and the page shows the link where the mockup does. A fixed fact is a date, a figure, or what a person did. How something works is none: it has to agree with Moneropedia. A fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old two: what they say, and what they let the reader do. What the new ones leave out stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Murmuration.** Tap a bird, and it says whether that was right, with a count of the tries. `Show me` tells which it was, and in the whole flock it is lost again at once. **Nothing of the upgrade is typed:** `150 million`, `7.6 kB` and the rest are the facts'. A figure that is missing is an em-dash, and the sentence round it holds.
- **Bloodhound.** `Let it run` sends it through three rings, and it counts how often it was right. `An open ledger` has one way and nothing to choose. `Show the way` marks the true one in both. It leads to Camouflage tailor for the age of a coin and to Botanical bloom for the node.

**F. The checks:** no new gate file. `verify-p-sim` finds each folder and asks what all simulators have in common. What only one of yours has to hold stands in a `check.mjs` in its folder, as `decoy/` has one: the sums against the mockup, and what section 5 says of it. `verify-sims`, `verify-reduce` and `verify-chart-legibility` leave the old ones out by themselves: do not touch them. What they held on these two and yours do not hold is named with its subject.

**YOURS:** the two folders above, and those lines of a shared gate that name one of these simulators and turn red.

**OUT, whatever happens:** the frame and the parts of -68 · `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/`, `protocol-meta.ts` · the old simulators in `src/protocols/`, which stay in the tree until -69 · the finished layout for phones (7.1). If the frame lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title` · an address with an unknown `p` never opens another simulator.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -73. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#fcmpsim`.
- `limits.json` of each: `firstLoadGz` 110,000 at most (Time tide has 105,215), `sceneGz` 5,500. The other two are what you measure and a tenth more. No limit of `verify-vitals` or `verify-cls` moves.
- Long sums (a thousand rings, three days of blocks) must not hold up the page: 50 ms in one piece at most on a computer six times slower.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-p-sim` is green for `fcmp` and `bloodhound`, at 390 and 1,440 px, with motion and without.
- [x] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [x] A test file of facts with other figures and another state changes the card, the four figures and the grain's share, and no old value is left.
- [x] A thousand taps on random birds are right once in 16, within a third. The bird that is real has no mark, no name and no place in the page that gives it away before it is shown.
- [x] A thousand runs of the hound choose each way about equally often, and the page says `Right, for once` only when all three choices were right.
- [x] The six clusters have exactly 1, 27, 125, 343, 1,331 and 4,096 grains.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old two.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/sim?p=fcmp` and `/learn/sim?p=bloodhound`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

STATUS: done. Both simulators are built, tested and reviewed. `v7` at `257b3750` is in the branch, with -54 (#288) and -68 (#292) in it, and so is `main` at `a451c2d7` (#286). L2 may want to look first at NOTES 1, which is a question, at the last point of REVIEW, and at the changed line of `verify-future`.
MODEL: the lead for the code, the gates and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Three boxes need a word:
- The one about files outside YOURS is measured against the branch of -68, as L2 ruled (DECISIONS). `git diff --name-only origin/claude/nifty-lovelace-nf76y2...HEAD` names the two folders, this file and `app/verify-future.mjs`, one line of which had turned red because of Murmuration, and nothing else. None of them is a file that -68 has changed. No merge had a clash.
- The one on the commands of section 6: they ran on the tree with `v7`, -68 and `main` in it, and each exits 0. After them came only the last five commits of -68, which change nothing here but its handoff. `verify-p-sim` is green in CI's browser as well. The 45 other gates of CI's browser shards were green here, too: 19 on the merged tree, and 26 on the rehearsal of this merge, whose `app/src` is the same but for the number in `siteVersion.ts`.
- The one on the review is closed with a reservation: the last two repairs came after the last round, and no fresh pair of eyes has seen them (REVIEW).
REVIEW: two rounds, the two judges in a fresh context each time, and neither wrote any of it. `director-quality` for the rules, the numbers, the checks and the list of D, `design-reviewer` for the look and the use. Nothing was dismissed, and nothing came back.
- `design-reviewer`, round 1, on `09b6187`: REQUEST CHANGES, no High, 3 Medium (it called one of them a blocker), 5 Low. The three: "The orange one was right" over a picture with nothing orange in it but the hound · on the still "where the coin went" hung over no way · there "and it is marked" with nothing marked. Repaired in `b32df65`.
- `director-quality`, round 1, on `09b6187`: FAIL, no High, 6 Medium, 12 Low. Three were sentences: "that is all that a guesser has" · "What you do after that it can't see" · the same "and it is marked". Three were lines of the checks that held less than they say: that nothing gives the real bird away looked only at the stage · the run was compared on one trail alone · "no figure is typed" looked only for whole sentences. Repaired in `f7ac107`.
- `director-quality`, round 2, only on what had changed: REQUEST CHANGES, no High, 1 Medium, 3 Low. The band of light on the still, and what the scene says of its last picture, were each checked against the function that draws them. Repaired: the check takes the way of the coin from the mockup now.
- `design-reviewer`, round 2, only on what had changed: REQUEST CHANGES, no High, 1 Medium, 2 Low. "One of them was right" while the orange way ran in plain view at the left, at the bottom, or between the buttons of a phone. Repaired: any piece of the way 20 px inside the picture counts now, and the check measures with the page's own boxes how much of the way is free.
- **The last two repairs came after the last round,** and section 4 allows no third. They are `c5380f0`: one line of `bloodhound/scene.ts` and two of `bloodhound/check.mjs`. The gate, the planted faults and my own look at the examples of the review are all that confirms them.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · REQUEST CHANGES · High 0, Medium 3, Low 5 · `bloodhound/form.tsx`: orange-one-with-nothing-orange, label-over-no-way-on-the-still, marked-with-nothing-marked · Low: NOTES 1, 4, 6, 7 and 8
- Quality round 1 of 2 · FAIL · High 0, Medium 6, Low 12 · `fcmp/form.tsx`: all-that-a-guesser-has · `bloodhound/form.tsx`: can't-see-what-comes-after, marked-with-nothing-marked · `fcmp/check.mjs`: looks-only-at-the-stage, looks-only-for-whole-sentences · `bloodhound/check.mjs`: run-compared-on-one-trail · Low: NOTES 5, 9, 10 and 11, and three gaps in this section, closed
- Quality round 2 of 2 · REQUEST CHANGES · High 0, Medium 1, Low 3 · `bloodhound/check.mjs`: checked-against-its-own-function · Low: NOTES 2 and 9
- Design round 2 of 2 · REQUEST CHANGES · High 0, Medium 1, Low 2 · `bloodhound/scene.ts`: one-of-them-with-the-orange-way-in-view · Low: NOTES 2 and 3
- After it, found on a rehearsed merge by a gate that section 6 leaves to CI: `verify-future.mjs`: camera's-number-taken-for-a-year, repaired in `5f9c4cb`

*Base: `c5afca0383670d8092d6c7b5215db3300c5ce8c8`, the head of the branch of -68 when this one began. Merged into it at the end, each with a merge commit: `origin/v7` at `430d9ee1`, the branch of -68 at `3fec5114`, `origin/main` at `a451c2d7`, and then the finished branch of -68 at `445b544b`. The frame had changed since the stills were taken. Taken again they are the same, byte for byte. After the draft Aqua brought `v7` at `257b3750` in, where -68 is merged. That changed no file.*

**The list of D: what the old two say and the new ones do not.** `M` = left out by the mockup. "Elsewhere" is the site as it stands on `v7` today: other sessions are writing `/monero`, `/future` and the other simulators anew.

| Old sentence | Now |
|---|---|
| **The old Murmuration** (`src/protocols/fcmp.tsx`) | |
| "MONERO PROTOCOL · 06 · FULL-CHAIN MEMBERSHIP PROOFS", "FIG. 06 · MURMURATION · 16 → 150M+ · LIVE" | M. "LIVE" was wrong, nothing in it was. The chip says "Model, not live data". The full name stands at `/future/protocol?p=fcmp`. |
| "FCMP++ — when the anonymity set becomes everything" | "Which bird is you?" The term "anonymity set": M. It stands at `/future/protocol?p=fcmp`, in the tab "vs Bitcoin" of `/monero` and in the Timeline. |
| "Today: a transaction hides among 16 ring members. With FCMP++ it hides among every output that has ever existed." | "today: your coin and fifteen others that your wallet picked", and "with FCMP++: every coin on the chain". |
| "The statistical attacks that bound ring-signature privacy to 1/16 no longer apply — they require finite, addressable candidate sets." | "No others are picked, so there is nothing to pick them out by." The old reason was wrong: the chain is finite, too. |
| The badges "Curve Trees" and "Helios + Selene" | M. "A curve-tree membership proof" stands at `/future/protocol?p=fcmp`, the two curves in the Updates. |
| "No date set", three times | From the daily facts: "1 in more than 150 million · no date set · fork v17". |
| A film of 13 seconds that nobody could stop: "ANON SET", from 16 to "150,824,007", "RING-16 · CLSAG", "TRANSITIONING…", "GROWING…", "ENTIRE CHAIN · FCMP++", "UPGRADE", from 0 to 100% | The reader goes from one to the other and back: "Today: a ring of 16", "With FCMP++: the whole flock". 150,824,007 was typed. The numbers on the way and the per cent were made up. CLSAG stands in `?p=ringct`, in the tab Origin of `/monero` and in the Timeline. |
| The candles "#0" to "#15" | "Bird 1 of 16" to "Bird 16 of 16", for a screen reader. |
| "ALL OF IT · EVERY OUTPUT EVER MINED" | "Any of them." and "every coin on the chain". "Mined" was wrong: most outputs come from payments. |
| "Before · ring 16": "Anonymity set 16", "P(guess real spender) 1/16 = 6.25%" | "16", and "Luck alone: 1 in 16". The per cent: M. |
| "After · FCMP++": "150,824,007", "~0 · < 1/n" | "1 in more than 150 million", from the facts. "< 1/n" was wrong, it is 1/n. |
| "Tx weight 1.5 KB" and "~3 KB" | "Transaction, 1 input and 2 outputs: 7.6 kB" and "about 14.1 kB" on the new curves, from the facts. "~3 KB" was out of date. Today's size: M. `?p=ringct` has one. |
| "Heuristic exposure: small", then "none (asymptotic)". "Output-age sampling: required, gameable", then "N/A" | "No others are picked, so there is nothing to pick them out by." How the ages are picked, and whether that can be gamed, is what `?p=decoy` and `?p=ospead` are about. |
| "EAE class attacks: applicable", then "retired" | M, and it stands nowhere else. |
| The drawing "CURVE TREE · depth-bounded commitment hierarchy", "ROOT · O(log n) membership proof" | M. That the proof grows only with the logarithm of the number of coins stands nowhere else. |
| "A murmuration of starlings. Pick one bird. Now pick one of the same kind out of a flock of 150 million birds, all flying together, all indistinguishable." | The picture itself, and "Tap the bird that you think is real." That they are starlings: M. |
| "Where ring signatures hand the analyst 15 alternatives, FCMP++ hands them every output ever made." | The two drawings of "A grain for each that it could be". |
| "prove that the spent output is somewhere in a commitment tree (the chain's entire UTXO set) without identifying which leaf", and step 2, "Proof of inclusion" | "A payment proves that its coin is somewhere on the chain", and "The proof only says that it is one of the flock." "UTXO set" was wrong: nobody can see which coins are spent, so those are in it, too. |
| "Combined with linkability — to prevent double-spending — the construction is privacy-preserving with no sampling step at all", and step 3: "A deterministic image of the spent key is published — duplicate keys = double spend, detectable without revealing which output." | "No others are picked." Each payment in `/live/mempool` shows its key images, and `/future/protocol?p=fcmp` names them. That they keep a coin from being spent twice: M. It stands nowhere else but for a hint in the console of the cold boot, "key image · unique". -57 (#287) builds that anew, and its Home has "key image not seen before". |
| Step 1: "All outputs are inserted into a Curve Tree, a depth-bounded hierarchy of group commitments. New leaves are added per block." | M, and it stands nowhere else. |
| Step 4: "Output ownership and scanning machinery carry over. It needs new addresses: the curves it is moving to don't fit today's." | M. The addresses stand at `/future/protocol?p=fcmp`, in the Updates and in the Timeline. "Carry over" is out of date: with new addresses and curves a wallet scans in another way. |
| "Tx fees: slight increase (larger proofs)" | Out of date. "Fee of a small transaction: about 4 to 5 times today’s", from the facts. |
| "Wallet sync: unchanged" | Out of date. "Scanning gets slower: about 3 times on the new curve" stands in the Updates. Here: M. |
| "Existing outputs: migrated into the tree on upgrade" | M. "Old coins move across once" stands in the Updates. |
| "Ring size selector: retired from UI — there is no ring", "Decoy selection education: historical context" | M. |
| "FCMP++ stacks Curve Trees (two-cycle elliptic groups, Helios + Selene) with generalized Schnorr proofs and a Bulletproofs+ inner argument. Net result: a ~3 KB proof per spend, verifiable in batches, that the leaf is under the root." | M. The Updates name the curves and "Bulletproofs, the general form", which is what it uses in place of Bulletproofs+. "~3 KB" is out of date: the facts have 6.2 kB for the membership proof. "In batches" stands nowhere else. |
| "Why the wait: the math is correct; the audit surface is enormous. MRL is being careful — this is the largest privacy upgrade since RingCT in 2017." | M. What it waits for is what the Updates are about, with "Audits and testing". `/future/protocol?p=fcmp` has what one review found. |
| Nothing to press | Sixteen birds to tap, "Show me", "Another payment" and the two ways, with a count of the tries. |
| **The old Bloodhound** (`src/protocols/metaphors.tsx`) | |
| "MONERO ATTACKS · 13 · PRIVACY DEFENSE", "Ready", "10 yrs holding", "YEARS HOLDING 10+ since 2014" | M. |
| "Six stations. The bloodhound loses the scent at every one." | "Where did the scent go?" One station, the ring, three times in a row. The other five are the next rows. |
| "RING SIGS · 15 false trails" | "At each payment sixteen coins could have been spent", said while the hound runs. Where the picture stands still it does not run, and "After three payments there were 4,096 ways" says it. |
| "STEALTH · no recurring scent", "RINGCT · amounts erased" | M. `?p=stealth`, `?p=ringct` and the tab Tech of `/monero`. |
| "DANDELION++ · false origin" | "Who runs your node", with the way to Botanical bloom. |
| "VIEW TAGS · scent unrelated", "View tags hide who's scanning" | Wrong, they hide nothing. "One byte tells a wallet what to skip", says the wall, and `?p=viewtags` shows it. |
| "FCMP++ · forest smells same", "FCMP++ hides everything in a sea of 150M+ outputs" | `?p=fcmp`. "Everything" was wrong: it hides which coin is spent. |
| "Each station erases one dimension of the trail. By station 6 there's nothing left to chase." "They create a problem that's statistically intractable." "Monero is, by construction, scentless." | It promised too much. "More than luck, and less than a trail", and the three things that a tracker has. How far the ring alone goes is worked out: 1 in 4,096 after three payments. |
| "Chainalysis. CipherTrace. Integra Labs. They follow the trail until they hit a Monero privacy primitive — and the scent is gone.", "CHAINALYSIS" below the hound | M. The firms stand in the tabs Attacks and Bottom Line of `/monero` and in the Timeline. "Integra Labs" was wrong, it is Integra FEC. |
| "After ten years and $1.25M in bounties, the hound is still confused.", "$1.25M failed", "ACTIVE ATTACKERS 3+", "SUCCESS RATE 0%", "LARGEST BOUNTY $625K · 2020 · IRS" | M. None had a source. The amounts stand in the tabs Attacks and Bottom Line and in the Timeline. The tab Attacks has a larger one than the "largest": $1,250,000 in 2022. |
| "The bounties that didn't work" | M. "Government bounties & failed attempts" in the tab Bottom Line, and the tab Attacks. |
| "Every privacy primitive masks one dimension of the trail." | M. The tab Tech has one question for each: who receives, who sends, how much, where from. |
| "None of them can be defeated independently." "Each layer alone could be broken with effort." | M. The one says the opposite of the other. |
| "Ring signatures hide which input was spent. Stealth addresses hide who received. RingCT hides how much. Dandelion++ hides where it came from." | The first is the picture. The others stand in the tab Tech, and in the tab Bottom Line as "Protects · Receiver", "Amount" and "Network". |
| "TRAIL ↓", "? ?" | M. |
| Nothing to press | "Let it run", the two kinds of trail and "Show the way", with a count of the runs. |

Not in the table, because they say nothing of their own: the headings of the panels and of the four steps of the old Murmuration, and in the old Bloodhound "known bounties", "reported" and "The bloodhound is good".

**Two rows of the list in -68 are out of date with this.** It says that `?p=fcmp` has the term "anonymity set", and CLSAG. The new one has neither. The other places that it names, and those above, stand.

**What the shared gates held on the old two, and what holds it now**

- `verify-sims`: that each opens a simulator of its own, and has the chip that it is not live. `verify-p-sim` asks both, by the title and the picture.
- `verify-reduce`: that nothing runs with reduced motion. `verify-p-sim` asks it.
- `verify-chart-legibility`: that no label in a drawing is under 12 px, stands out of it or runs into another, and how much larger the text beside it is. The new drawings have no words in them. `verify-p-sim` has the size of every text and holds what is written over the picture. The rest has no subject any more.
- `verify-future` §18 asked the old Murmuration for "no date set". It steps aside by name since -68. The `check.mjs` holds the words of the facts. That no month is named is still asked of the page.
- `verify-ground` steps aside by name since -68.
- **One line of a shared gate turned red and was changed:** `verify-future` §18, that no month of the upgrade is named in the files of `app/src`. It took "2057" for a year, out of 189.2057, where a bird stands on the still of Murmuration. The script that takes the stills writes such numbers into `stills/index.ts`, in one line with the name `sim-fcmp`. The line leaves out these generated files now, and nothing else: 290 of 295 are read.

**Where they differ from the mockup, and why**

*Murmuration*
- **Which bird is real.** The mockup counts its seed on by one, and then the real bird is each time a neighbour of the last one: 5, 4, 3, 2, 1, 0, 15, 14. Who has seen that knows the next. Here the seeds come in no order. The first payment is the mockup's.
- The scene hears which bird is real when it is shown, and forgets it when its light is out. In the mockup it knows from the start, and the words "this one" already hang on the bird, unseen.
- The orange dot of the sixteen in the drawing is another one, because it gave the first bird away. For a screen reader the drawing says that one of its dots is orange.
- "…and that is all that a guesser gets from it", not "…has". Who guesses has the age of the coins, too, and that is what Camouflage tailor is about.
- In the whole flock the light goes out by itself after 1.8 seconds. In the mockup it stays on. The handoff asks for the first.
- With the other way begins another payment, or who saw the bird in the flock would know it in the ring.
- **The figures** are the facts': how many coins, what a grain stands for, the state, the date, the four of the cost, and the day on which they were last looked up. The mockup has the first two typed. A missing one is a dash, and what cannot be said without it goes.
- The state and the date stand in the protocols and in the fork. The one that was looked up last counts.
- The flock is drawn in pieces of 2,500 grains, so that it does not hold up a slow computer, and with smaller grains on a narrow screen, where they ran into each other. Both drawings are fetched when they are seen, for the first load.
- The four figures go into two columns or one where there is no room.

*Bloodhound*
- **The right way glowed.** In the mockup it has more grains than any other, and they shine to the horizon before the hound has chosen. Here what it has more is dark until the way is marked.
- The seeds come in no order, for the same reason. The first trail is the mockup's.
- Each run and each choice has a trail of its own, and the orange of the last way does not flash up on the next. The points of a new trail come in pieces, and the hound waits for them.
- The hound sets out from the place where it waits on the still, so the picture does not jump.
- **"The orange one was right" is said only where a reader sees something orange.** The camera follows the hound only part of the way, as in the mockup, and at the end of about four runs in ten nothing of the coin's way is in the picture (385 of 1,000 at 1,440 px, 379 at 1,760, 461 at 390). The scene works that out when the hound stands, for the place where the camera comes to rest. Then it is "One of them was right", and on an open ledger "There is only the one", without "and it is marked".
- **On the still no way can light up,** so a band of orange light lies over it on the way of the coin, as soon as that is marked.
- "What you do after that, it can only guess", not "it can't see". An exchange knows the coin that it paid out, and can look for it in later rings.
- After "Show the way" on an open ledger the card says that there is only the one, because after each button it has other words. The button shows that it is pressed.
- **Below** stand six boxes in place of one drawing with words in it, for the words can be read out and grow with the page. They have the whole day of each upgrade. The light round a cluster goes by its ring, and its dots are smaller on a narrow screen. Before the first of them stands "until 22 Mar 2016" and not "2014", for which there is no source. A phone has two columns.
- `pow()` in the shader never gets a number below zero, on no computer.

*Both*
- For a screen reader the card counts the payments and the trails, says which bird it was, and names the ways by their numbers from the left.
- **Where the picture stands still** the card says what it shows and what it would show, the birds have rings, and the ways have their numbers in sight.

**Every number that the gate compares with the mockup.** The mockup runs beside the page and gives its own.

| | Murmuration | Bloodhound |
|---|---|---|
| The sums | the real bird of 40 payments | the hound's choice and the coin's way in 40 runs |
| The scene | 262,728 points with 13 numbers each, the shader, the camera, the second of the still | 226,777 points on each of two trails, the shader, the camera, the second of the still |
| The state | the 64 numbers of the shader, the light, the fog and the camera, at 4 moments in 4 states, and where the 16 birds are | the same at 3 moments in 4 states. And three runs, two on trails with rings and one on an open ledger, picture by picture from the last one before the hound sets out to the 620th, with where each ends |
| The way of the coin on the snow | | on 33 trails at 100 points each, for the band of light over the still, and on 100 trails at 388 points, for what the scene says of its last picture |
| Both | the title, the chip, the picture in motion (90 of 100 of the light at the same place), the parts and the controls by name, and at least as many labels, drawings and sources | |

**The faults that were planted.** Each line of the two `check.mjs` was red at least once, on a copy with the fault, in one browser. Unbroken, all are green. No assertion of a shared gate went, and one was changed.

| Simulator | Fault → what turned red |
|---|---|
| Murmuration, 15 lines | another constant in the cast → the 40 birds · one blade of reed less → the scene · the scene never forgets the real bird → it is not told · a range taken for a number → the number of coins · one figure typed, and once the day → another file of facts, and the figures that were built in · the date of the fork never asked → a missing figure is a dash · twice as many grains in one piece → the drawings · every tap counts as right → a thousand taps · a space more in the name of the real bird → the page looks the same whichever is real · the picture is told at once → it hears of the bird when it is shown · in the flock the light stays on → it is lost again · the seeds count on → one real bird does not give the next away · the orange dot of the drawing is the first real bird → which dot is orange · the real bird in a title below the stage → the page is the same whichever is real · two figures of the upgrade typed into a sentence → no figure is typed |
| Bloodhound, 15 lines | another constant in the cast, and once a square for the cube → the 40 runs and the ways · the valley a little steeper → the scene · the right way glows from the start → no way has more light · a faster hound → the run · it does not wait for its points → on a new trail it waits · only a hundred trails → each way about as often, and right by luck · one right choice of three is enough → "Right, for once" · the way is marked while the hound still runs → a run is over when it stands · an open ledger counts as a guess → that is no guess · one grain too many → the six clusters · a link to another simulator → where it leads · the seeds count on → one trail does not give the next away · in the picture the hound takes the ways of the first run every time, and once the words stand at the way of the first trail → the run · the scene says of every last picture that the coin's way is in it, once it looks where the camera is and not where it comes to rest, once it leaves out the left of the picture and its lowest quarter, and once a way 200 px outside counts as in it → what the scene says of its last picture · the card says "the orange one" whatever the scene says → the words after a run · the band lies on the ways of the hound, once it has no colour, once there is none on an open ledger, and once the card does not say that the way is marked; and the way of the coin itself is wrong: on the other side, another third payment, half of each stretch, without the height of the snow → the band on the still · in motion the card does not say so → an open ledger has one way |
| Both, a line of `verify-p-sim` | a fact without its link → "5 fixed facts, each with a link" |
| `verify-future` §18, the changed line | "until March 2027 when FCMP++ comes" typed into Murmuration → red, and it names the file. As it was before: red on 189.2057, with nothing wrong |

**The size of each script, scene and still,** in bytes, on the merged tree. The gate adds 100 to a first load for each folder of a page and of a simulator, six today.

| | Murmuration | Bloodhound |
|---|---|---|
| First load, gzip | 110,297 of 110,000 + 600 | 107,322 of 110,000 + 600 |
| Its own script, raw | 20,292 of 21,600 | 9,594 of 10,550 |
| Scene, gzip | 2,530 of 5,500 | 3,674 of 5,500 |
| Stills, wide and tall | 89,282 and 44,180 | 86,856 and 44,910 |

**The `verify` skill,** on the built site of the merged tree, at 1,760, 1,440 and 390 px (there by touch), local `/api` at 501

- `?p=fcmp`, at 1,760 px from the list of the 21, at 1,440 from the palette, at 390 by its address: bird 7 tapped, "No. It was the orange one.", one bird turns orange, 0 right of 1. Then "Today: a ring of 16", "With FCMP++: the whole flock", "Show me" and "Another payment", each once. The card has other words each time, the count stays, and in the flock one bird lights up and is lost again.
- `?p=bloodhound`, by the same three ways: after "Let it run" the hound chooses three times and stands, "The orange one was right", and the orange way is in the picture at all three widths. Then "A ring at each payment", "An open ledger" and "Show the way", each once: a new trail, one way, and that one lights up and is named.
- Both with reduced motion, at 1,440 and 390 px: the still with its chip, the rings round the birds, and the band of light on the way of the coin. Every state is reached, and the card says what the picture shows and what it would show.
- Both in Indigo at 1,440 and in Phosphor at 390 px: the card and the controls take the colours of the theme, the picture keeps its own.
- Broken in two ways: the window shrunk from 1,440 to 390 px while it loaded, and every request to `/api` cut off. Both go on, Murmuration with the figures that the site was built with.
- Nothing stood out to the side, nothing was asked of another origin, and the console had the 501 of the local server and hints about the missing graphics card, and nothing else.

DECISIONS:
- **27 Dec 2026, L2: the draft does not wait until -68 is in `v7`.** The branch of -68 comes into this one with `--no-ff`, after `origin/v7`, and section 6 runs on that tree. The box about files outside YOURS is measured against the branch of -68 and not against `v7`. The pull request says in its first line that it contains the commits of -68 and is merged after it. The files of -68 stay as they are: what would have to change there goes into NOTES.
LEDGER-LINE: none.
INFERRED: 0 of 4 corrected so far; the handoff leaves these open.
- **The seeds come in no order on the page.** Section 5 wants the mockup's numbers with the mockup's seeds, and that nothing gives the real bird away. With seeds that count on by one the second is not so. The sums give the mockup's numbers, and the page takes the seeds from a list without order.
- **"Within a third"** is 42 to 83 of a thousand taps. **"About equally often"** is 35 to 90 of a thousand runs for each way at each payment, where 62.5 is even.
- **How many coins there are** stands in the facts as a note, "more than 150 million", and not as a number. The page reads the number out of it. From a note without one, with two or with a range it reads none, and shows a dash.
- **What the facts say of the state and the date** stands in two places, the protocols and the fork. The one that was looked up last counts.
SCOPE SWEEP: the two folders, this file, and one line of `app/verify-future.mjs` that had turned red. No file of -68, and nothing in `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, the site's stylesheets, `protocol-meta.ts`, the old simulators or `api/`. No package was added.
DISCLOSED:
- **The work began on the branch of -68,** before that was in `v7`, as the head of this file allows. The branch was pushed as a backup several times before the last gates had run, as section 4 allows.
- **The last two repairs were seen by no fresh pair of eyes** (REVIEW). Neither was the line of `verify-future`, which was changed after the second round. It was seen to pass and to fail.
- **`bloodhound/check.mjs` takes the comparison with the mockup from `fcmp/check.mjs`.** Whoever takes the one folder away has to move it.
- **One planted fault stayed in a throwaway copy** after its run, and the next one was judged on top of it. It was seen because two lines were red and not one. The copy was put right, and that fault planted again.
- **At the rehearsal of the merge 13 gates had measured the wrong build,** the one without it, and were green. They look at port 4173, whatever address they are given (NOTES 18). It was seen when this report was checked, and they ran again on the merged tree.
- **One browser beside the container's own** was loaded into the scratch folder: 148.0.7778.96, which CI has.
PR: #297, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/297. It was opened on `73c4d507`. After that came section 7 alone, and Aqua's update of the branch. Its first line says that it is merged after -68, which is in `v7` since 27 Dec 2026, 04:40 UTC.
LOG-LINE:
- XMRIRISH-20261226-73 · done · v7 — Murmuration (`/learn/sim?p=fcmp`) and Bloodhound (`/learn/sim?p=bloodhound`) in the new frame of the simulators: sixteen birds of which one paid, and with FCMP++ the whole flock, with every figure of the upgrade out of the daily facts; and a hound that has to choose one of sixteen ways at three payments, which by luck is right once in 4,096; nothing on the page gives the real one away before it is shown; sums, scenes and runs are held against the approved mockup, point by point and picture by picture; with reduced motion, saved data or no graphics card a still stands there and every state can be reached; first loads 110,297 and 107,322 bytes · PR #297
NOTES: for L2. 1 is a question, 2 to 9 are what the reviews called Low and nobody repaired, the rest was seen on the way.

1. **May the camera of Bloodhound follow the hound further?** As in the mockup it goes with it 0.62 of the way, and to the sides no further than 330. So at the end of 1,000 runs the hound is outside the picture in 405 at 1,440 px, in 396 at 1,760 and in 741 at 390, while the card says "It stands in the snow." or, on an open ledger, "There it is." If the camera followed the whole way it would be none at all three. Section 4 wants the camera one to one, so it stayed.
2. Bloodhound: what the card says at the end of a run fits the window in which it ran. Who makes the window much narrower after it, or turns the phone, can read "The orange one was right" with nothing orange in the picture, or the other way round. The camera's slow swing can do the same with a way that touches the edge.
3. Bloodhound: where the picture stands still, and motion is allowed again while the page is open, the card says "One of them was right" with the orange way in plain view.
4. Bloodhound: "Counted from the left" counts ways that end left of the picture as well.
5. Bloodhound: with reduced motion the card never says "It has the scent.", for nothing runs.
6. Murmuration, where the picture stands still, in the whole flock: after `Show me` the card says "This one." and nothing is shown.
7. Murmuration: `Another payment` before a guess, or in the flock, changes nothing that can be seen. It is only read out.
8. Murmuration: the one orange grain in the large drawing is faint, and at 390 px hard to find.
9. What the two `check.mjs` would not notice: the words "this one" at the bird beside · the way of the coin named in the card before it is marked · `Show me` counted as a try · a light in the flock that goes out after 12 seconds and not after 1.8 · a wrong number in a sentence of the card, such as "15 paid" · a link to the front of the repository and not to its table · six clusters of the same size · something read out twice (it is once, measured by hand) · the card of an open ledger after a run that ends outside the picture, and after `Show the way` has taken the light away · a drawing below the stage that gives the real bird away by its colours and not in the page. And `fcmp/check.mjs` ends with an error, not with a red line, should the facts lose the entry `size-next`.
10. The number of coins is read out of a note in the facts, "more than 150 million". From "no more than 160 million" the page would make "more than 160 million". Today's note is read rightly.
11. "Today: a ring of 16" is typed in Murmuration. It turns wrong on the day of the fork.
12. **The palette does not find Murmuration by its name,** only as "FCMP++". It finds each of the 21 by one of its two names, the `label` in the site's list, and by the other none: Bloodhound by its own, not as "Privacy attacks", and Time tide only as "Decoy selection". The list of all pages in -55 (#289) has both names of each.
13. `/future/protocol?p=fcmp` still has "Proof size ~3-4 KB" and "Verify ~35 ms", typed, beside the 7.6 kB and 37 ms of the facts. `?p=ringct` gives today's payment two sizes, 1.5 KB and 1.8 KB.
14. **The first load of `?p=fcmp` is 297 bytes over the bare 110,000,** within the room that the gate gives for each folder of a page and of a simulator. The shared scripts grow with the simulators that come: `geo.ts` took up to 499 bytes more with these two. Time tide has 342 bytes left of its limit.
15. At 390 px the band "DEGRADED" covers the first line of the title. That is the frame's, on every page with a stage. And the front edge of the snowfield can be seen there, as in the mockup. Both are for 7.1.
16. `verify-p-sim` reads where the things in the picture are right after a press on a phone. In a scene that moves fast it could tap beside one. It did not here.
17. **`verify-future` could turn red on a still of Carrot, Jamtis or Seraphis, too, with nothing wrong,** as it did on Murmuration's: when a number of the camera in `stills/index.ts` has four digits that look like a year from 2027 on. Those that -74 has pushed have none today, but each new still can bring one. Section 6 does not have that gate, so it shows only in CI. The line that is changed here stops it for all of them.
18. **18 browser gates look at port 4173, whatever `VERIFY_BASE` says:** `allreal-dom`, `charts`, `degraded`, `desktop`, `explorer`, `gradients`, `markets-dom`, `mine`, `origins`, `pageshell`, `perf`, `releases-dom`, `site`, `superstress`, `terms`, `tiers-dom`, `tor` and `v508`. Who has two builds on two ports gets a green result for the wrong one, and no word of it. `BASE` from `verify-lib.mjs` in their place would do.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
