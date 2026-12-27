---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-74
branch: claude/gracious-shannon-uapkpb
base: v7
status: done
archived: false
mode: normal
outcome: "The new engine, Address loom and The keyhole stand as approved: three gears on one shaft, one cloth from five keys, and light through a keyhole, all three by the daily facts."
written_by: cowork
owner: claude-code
---

# HANDOFF — The new engine, Address loom and The keyhole

Base: `git fetch origin`, then look whether `handoffs/HANDOFF-XMRIRISH-20261226-68.md` is on `origin/v7` with `status: done`.

- **If it is,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/nifty-lovelace-nf76y2`, the branch of -68, and mind `Before -68 is merged` below. Should that head not build, take its commit `3d2905df6eeda7399787e1c3f139b385f4d12af8`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-74.md` first. The pull request goes into `v7`, never `main`.

**Read first:** section 7 of -68, `How a simulator is added, for -71 to -77`: ten steps, and you follow them. The head of `app/src/v7/sim/page.tsx` lists the files, and `app/src/v7/sim/decoy/` is the example. Then `docs/v7-mockups/pages/README.md`, and the lines of `SHEETS.md` there for these three. Where they and this file differ, this file counts. Nothing is attached.

**Before -68 is merged.** Its frame stands, it builds, and Time tide runs in it. It is being reviewed, so small things in `sim/frame.tsx`, `sim/parts.tsx` and `verify-p-sim.mjs` may still change.

- The stop check counts the open boxes of the handoffs of -68 and -54, too, while you are on that branch. They are not yours: do nothing about them, and leave those files as they are.
- When your three are done, push your branch and look every ten minutes whether -68 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, and take the stills again if `src/stage` or the frame has changed. Only then section 6 and the draft.
- You may resolve every clash in that merge yourself. Where both sides can stand, both stay. A count is counted anew.

Visible on `v7` previews only, until V7 is released. **Six other sessions build simulators at the same time, and others build pages.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **The new engine, Address loom and The keyhole look and work as approved,** in the frame of -68.
- **What they show is worked out by the rule that they explain,** and the page says that it is a model.
- **Nothing true that the old three say, or let the reader do, is lost without a word.**

## 2 · CONTEXT

Aqua ruled the 20 simulators final on 26 Dec 2026.

| `?p=` | Name | Explains | In `docs/v7-mockups/pages/src/sims/` | The old one |
|---|---|---|---|---|
| `seraphis` | The new engine | Seraphis | `45-seraphis.js`, `#seraphissim` | `src/protocols/seraphis.tsx` |
| `jamtis` | Address loom | Jamtis | `50-jamtis.js`, `#jamtissim` | `jamtis.tsx` |
| `carrot` | The keyhole | Carrot | `55-carrot.js`, `#carrotsim` | `carrot.tsx` |

In the mockup one file holds a whole simulator: `scene` is its picture, `dock` its controls, `init` what they do and the sums, `below` the parts under the stage.

**The rules, and what they give:**

- **The new engine.** One signature answers three questions today: is the coin on the chain, is it yours and unspent, does it add up. Seraphis answers each with a proof of its own.
- **Address loom.** Parts of the address with their lengths, and levels of access, in the order of the facts: today 5, 22 and 220 characters, and five levels.
- **The keyhole.** Four levels of access today, each with what it can and cannot see.

**Live, and where from:**

- Everything that can change, from `useStanding("protocols")`: the state of the three, their sentence `now`, the figures `split`, `lives-on`, `repositories`, `length`, `review`, `addresses` and `pull-request`, the parts of an address, and the levels with `can` and `cannot`.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

- CLSAG, the signature of today, since 17 Oct 2020: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>

## 3 · SCOPE

**IN**

**A. The three simulators,** each a folder in `app/src/v7/sim/`, called `seraphis`, `jamtis` and `carrot`: the stage with its scene, the card, every control and every state of the mockup, the parts below, the stills, the limits.

**B. The sums** stand in a file of their own, without React and without a page, so that the gate can run them in Node. With the mockup's seed they give the mockup's numbers. Every sentence round a number holds for every value: one or many, more or less than half, none at all.

**C. The fixed facts** stand in a `facts.ts` of the simulator, each with its day and its link, and the page shows the link where the mockup does. A fixed fact is a date, a figure, or what a person did. How something works is none: it has to agree with Moneropedia. A fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old three: what they say, and what they let the reader do. What the new ones leave out stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Nothing of the upgrade is typed.** The levels are the facts', in their number, their order and their words. `can` and `cannot` hold what follows on `can` and `can't`.
- **The two tables** (which key can do what) know the five and the four levels of today by their names. When the facts name other levels, more or fewer, the table steps back, and `can` and `cannot` of each level stand in its place. The title counts the levels.
- **The new engine.** `Change the first part` works with three parts, and with one piece everything stands still for four seconds. Seraphis is the design that FCMP++ grew out of, and it is not planned any more: its state comes first.
- **Address loom.** `Weave another` weaves the next row. The parts of the cloth are as wide as the parts are long. What the old one lets the reader do with the checksum stands on `/future/protocol?p=jamtis`: lead there.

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
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -74. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#seraphissim`.
- `limits.json` of each: `firstLoadGz` 110,000 at most (Time tide has 105,215), `sceneGz` 5,500. The other two are what you measure and a tenth more. No limit of `verify-vitals` or `verify-cls` moves.
- Long sums (a thousand rings, three days of blocks) must not hold up the page: 50 ms in one piece at most on a computer six times slower.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-p-sim` is green for `seraphis`, `jamtis` and `carrot`, at 390 and 1,440 px, with motion and without.
- [x] The `check.mjs` of each works the sums out in Node, and with the mockup's seeds they give the numbers of section 2. Fails when: one rule or one constant changes.
- [x] A test file of facts with six levels, other lengths and other states changes all three, their pictures and their counts, and no old value is left. A set of levels that the tables do not know shows no table.
- [x] A protocol that the facts lack, or a part that is `null`, leaves the simulator whole with the words that do not change.
- [x] A search of the three folders for `383`, `v17`, `v18`, `247`, `Beta` and a year finds ids, comments and settled history only.
- [x] The widths of the cloth's parts stand in the ratio of their lengths, within a twentieth.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out once. With reduced motion every state can still be reached. Leaving the simulator stops it: no frame, no timer, no worker.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old three.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/sim?p=seraphis`, `/learn/sim?p=jamtis` and `/learn/sim?p=carrot`, each with every control moved once, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

STATUS: done. The three stand in the frame of -68 as approved, by the daily facts, and section 6 is green on the tree of the draft. L2 may want to look first at "Where they differ from the mockup", at "What went, with its subject", and at SCOPE SWEEP, because one shared gate had to change.
MODEL: the lead for the code, the checks and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup; after the last merge two readers in the seat of `director-quality` and six on the model of the lead.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. Two boxes need a word:
- **Nothing outside YOURS** is measured against the branch of -68, as L2 ruled. `v7` at `257b3750` has the same tree, so `git diff --name-only 257b3750...HEAD` says the same: 36 files, of which 34 lie in the three folders, one is this file, and one is `app/verify-future.mjs`, whose line on these simulators was red.
- **The section 6 commands** ran once each on `92550229`, in the browser version and with the fonts of CI, and all exit 0: typecheck, build, the offline gates, `verify-bundle` 75, the 19 gates of `api/_tests`, `verify-p-sim` 74 for the three, `verify-sims`, `verify-stage` 121, `verify-hydrate` 42 and 1 skipped, `verify-origins`, `verify-contrast` 150 and 1 skipped, `verify-mobile` 80 and 1 skipped. After that only `app/verify-future.mjs` and this file changed. The typecheck, the offline gates and `verify-bundle` ran again on that. The browser gates of section 6 do not read that file.
- **Beside section 6,** because they open these pages or read their files: `verify-future` 320 and 2 skipped (it broke off once at a click on `/future` without a script, while `verify-contrast` ran beside it, and was green alone right after), and `verify-p-simulators`, `verify-nojs`, `verify-nav`, `verify-reduce`, `verify-ground`, all with exit 0.
- **Not run any more,** because L2 ended the session: `verify-cls`, `verify-degraded`, `verify-allreal-dom` on this last state. CI runs them.
- **CI was not awaited here.** L2 looks at it.
REVIEW: two rounds, both in fresh contexts that did not build it, on this branch merged with the newest state of -68. One re-judgment home for the rules, the numbers, the list of D and the checks: `director-quality`. For the look and the use: `design-reviewer`.
- Round 1: 16 findings, no High, 8 Medium, 8 Low. Two of the Medium ones are the same fault, so there were seven:
  1. The new engine: "nothing lies below zero" stood among what the one signature shows. It has a proof of its own.
  2. The checks stayed green with yes and no swapped on the page, and with the names over the wrong wheels. They compared the rule and only counted the names. Now they read the page.
  3. The link from Address loom promised a control that today's page of Jamtis does not have. Its words are others now, and the loss is named in the list, under DISCLOSED and in the notes. Both judges had this one.
  4. The keyhole and the list of D: today's view key does show the change.
  5. Address loom: that a new row is being woven was read again with every key that was picked after it.
  6. The new engine: its card became a live region only in the step that changed its words. No screen reader was at hand to hear whether that is too late. It is one from the start now.
  7. Address loom: the lines over the three parts of the address were grey, and not in their colours.
- Round 2, only on what had changed: both pass. No finding of Medium or higher is left, none came back, and no repair did harm elsewhere. `director-quality` rebuilt seven faults of its own against the rewritten checks, and all were caught. 7 findings, all Low: two were rows of this report and are put right, the others stand under NOTES.
- **After the last merge** the merge and this report were read once more: five readers in fresh contexts, and three others who tried to refute what those had found. Nobody changed anything, and it was no third round on the simulators. Of 19 findings 2 were Medium, the last state of -68 that was missing here and a report that still told of the state before the merges, and 17 Low, nearly all of them words of this report. They are put right or stand under NOTES.
- **One of them led to a fault that section 6 does not ask about:** `verify-future` §18, which CI runs, was red on The new engine. Another one led to a measurement: The keyhole held up a computer six times slower for 53 to 83 ms in one piece while it was built, where section 4 allows 50. Both are repaired.
- **What was changed for that,** the line of the shared gate, one line of a check and the pauses in two scenes, was judged by `director-quality` in a fresh context, because nobody judges a gate that he has changed himself: one Medium finding, in two forms. As first written, the new rule of the gate let "mainnet expected in October" pass below a past year, and as repaired still "the fork is due in October". Now a month takes the year of its figure only after a verb that says that something was done in it, as in "proposed in March". The judge had named a repair that closes it and wanted no third look, and the last form is stricter than that one. Of seventeen notes that were tried before and after, only such ones are read differently. There was no finding on the scenes or on the check. Two Low stand under NOTES and DISCLOSED.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Round 1: FAIL, 8 Medium in 7 faults. `seraphis/form.tsx · rule` · `jamtis and seraphis/check.mjs · page not read` · `jamtis/form.tsx · link` (twice) · `carrot/form.tsx and list of D · view key` · `jamtis/form.tsx · read again` · `seraphis/form.tsx · live region` · `jamtis/keys.css · colour`. All repaired, and each but the texts has a line in a check that was red with the old state.
- Round 2: PASS and PASS. Medium or higher: 8, then 0.
- After the last merge, on the changed lines alone: `verify-future.mjs · rule`, 1 Medium, then the same in other words, then closed.

*Base: `v7` at `257b3750`, whose tree is the one of `445b544b`, the last state of the branch of -68. In this branch are, by merges, `v7` at `430d9ee1`, the branch of -68 at `3fec5114` and then at `445b544b`, and `main` at `a451c2d7`. What goes into `v7` or `main` after that is not in it, as L2 ruled.*

**The list of D: what the old three say or let the reader do, and where it is now.** `M` = left out by the mockup. The old sentences are shortened in places.

| Old sentence, or control | Now |
|---|---|
| **The old Seraphis** (`?p=seraphis`) | |
| "One blob becomes three separable proofs." "Today a single ring signature proves output membership, key ownership, and amount validity all at once. Seraphis pulls those into independent, swappable pieces." | "One engine, three parts", with "One piece" and "Three parts on one shaft" on the card. |
| Two buttons for the proof behind the first question: "Grootle · Seraphis default" and "FCMP++ slot · projected" | `Change the first part`. The ring of 16 goes, a proof about the whole chain comes, and with a second press the ring is back. That Seraphis's own proof was to be Grootle: M, and it stands nowhere else. |
| "Ownership + amount: untouched. The swap stops at membership." "The membership slot can take a different proof system later without re-deriving ownership or amount." | "One part changed, two still run. The other two never noticed." and "A better one can take the place of the old one." |
| "A modular engine, not a single cast part. Pull on any thread and the whole proof unravels." "Touch one property and you re-derive the whole thing." | `Today: one piece`, then `Change the first part`: "It stands still. All three jobs hang on one signature. Whoever wants to change one of them has to build a new engine." |
| "Signature size −30%", "Verify time +40%", and "≈−48%*", "≈+70%*" for the other proof | No source, so they do not ship. The old page itself calls the second pair "illustrative only". The first pair stands on today's `/future/protocol?p=seraphis`, until its page in V7 comes. |
| The names "composition proof" for the ownership and "Bulletproof+ range proof" for the amount | "That none lies below zero has a proof of its own, today as well." The name Bulletproofs+ stands in today's `?p=ringct` and `?p=fcmp`, and in the approved tabs Origin and Tech of `/monero`. The composition proof: M, and it stands nowhere else. |
| "BETA, audit in progress", "Ships after FCMP++", "complementary upgrades, not competing ones", "pre-audit" | Wrong now. Its state, its sentence and three figures of the daily facts are the first thing below the stage: off the path to the fork, FCMP++ split from it in 2024. |
| "Pairs with Jamtis" | "What goes on from it: Jamtis, as a cut-down draft for the new curves." |
| Six buttons for a ladder of six keys: "Generate-address", "Find-received", "Unlock-amounts", "View-balance", "Prove-spend", "Master", each with what it can and cannot | Those were the levels of Seraphis's own wallet, which went with the plan. The levels of today are in Address loom (five) and The keyhole (four), and each can be picked there. A level that makes a part of the proof and cannot spend alone, "Prove-spend", is in neither of them. The short names of the keys (`s_ga` to `k_m`), "a keyring instead of one master key" and UkoeHB's "wallet-key-hierarchy spec": M. |
| Who holds which: "Exchange address server", "Payment processor", "Hardware wallet" | M. Address loom says: "Whoever looks after a shop, a tax return or a wallet on a phone needs to see something, and not everything." The three holders stand on today's `/future/protocol?p=seraphis`. |
| "A clean-room redesign of Monero's transaction structure by UkoeHB" | M. It stands on today's `/future/protocol?p=seraphis`, and the approved page for it in V7 names who proposed it and when. |
| "The largest consensus change in Monero's history" | No source, and no longer planned. |
| **The old Jamtis** (`?p=jamtis`) | |
| "The address that defends itself." "Six named spans and a checksum over all of them." "75 characters, −21%." | Wrong now: three parts, with the lengths and the words of the daily facts. "Checksum: a 128-bit hash of everything else in the address" is one of them. |
| **"Mutate a character", and the checksum fails: "CHECKSUM MISMATCH — REJECTED"** | It goes to `/future/protocol?p=jamtis`, as section 3 says, and "What the checksum is for →" leads there from Address loom. **Today's page there has no such control, it comes with the page of Jamtis in V7.** Until then nobody can try it. |
| "New address" | `Weave another`: the next address of the same wallet is woven into the cloth. |
| Six spans to pick, each with its sentence | The parts stand below the drawing, each in its colour and with the facts' sentence. Nothing has to be picked for that. |
| "Network prefix: mainnet, stagenet, testnet" | "Header: xmr, a version, and the network: m for mainnet." |
| "View-balance key", "View-received key" and "Spend key" as spans of the address, "The only span that authorizes moving funds. Never leaves cold storage." | Wrong: an address holds public keys only, and nothing in it can spend. "Payload: three public keys and the address tag, 160 bytes." |
| "Address tag: native sub-address identifier baked into the address, no lookup table to scan." "Wallets scan less to find the same outputs." | The tag is named in the payload. What it is for is the figure `tag` of the facts, on the approved page for Jamtis in V7. That no table has to be looked up, and that wallets scan less for it: M. What the approved page names as less work is the view tag, and that is another one. |
| "Light wallet / POS terminal: holds the view-received key only, sees incoming payments, cannot see outgoing spends, full balance." "Auditor / accountant: holds the view-balance key, sees the full balance, cannot spend." | The keys "View received" and "View all", on the card, in the picture and in the table. |
| "Two view keys, not one." "Handing out the wrong one used to mean handing over your whole history." | The same two keys. The second sentence is wrong: today's view key shows what came in, the change too, and nothing that went out. |
| "Legacy address: no structure, no checksum signal. One character differs at position 52 of 95. Nothing in the string tells you that. The funds are gone." | **Wrong:** an address of today ends with a checksum of four bytes, and a wallet refuses one with a wrong character. |
| "A classic Monero address is 95 characters of base58" | Right, and M. It stands on today's `/future/protocol?p=jamtis`. The facts have the 95 characters, beside the length of the new one, and not the base58. |
| "A look-alike address that fools the eye still fails the checksum. A wallet UI can point at the exact span that's wrong." | Wrong: a look-alike is an address of its own and has a checksum that fits, and a checksum does not say where the mistake is. What helps against it in the draft: its first 30 characters come out differently, and those are what people compare. The approved page for Jamtis in V7 begins with that. |
| "Designed by tevador (author of RandomX) alongside Seraphis", "Paired protocol", "For the next fork the developers lean to a cut-down form of it" | The facts' sentence names tevador and what the developers lean to. That it began with Seraphis stands in The new engine. "Author of RandomX": M, and it stands on today's `/future/protocol?p=jamtis`. |
| "Model, not spec: this checksum is a deterministic hash, tevador's is a different algorithm. Real spec: gist.github.com/tevador" | There is no checksum here any more. The chip says "Model, not live data". The old, full draft is linked on today's `/future/protocol?p=jamtis`, and as a source on the approved page for Seraphis in V7. The approved page for Jamtis links the draft of now. |
| "BETA", "View keys 2", "Status BETA", "−21%" | The facts' own state, and as many keys as they have. |
| **The old Carrot** (`?p=carrot`) | |
| "A keyhole, not the front door." "An accountant standing outside can watch money arrive, never what sits in the vault." | The picture, with "The keyhole" as its name. |
| Two panes: "Sealed forever" with spends, change and balance, and "Auditor view" | One wallet behind one wall. Three heaps of coins, "came in", "your change" and "spent", are dark until a key shows them. |
| "Hand over bounded view key", "Revoke bounded view key" | A key is picked, one of the facts' four. With "Generate address" nobody sees anything. |
| Five incoming payments with amounts, and "visible total" | M. The amounts were made up. |
| "Handed to auditor: cVK_in_…" | M. A made-up string. |
| "Compare: today's full view key", "exposes 4 of 4: incoming + spends + change + balance", "which also hands over every outgoing payment … and the running balance" | **Wrong:** today's view key cannot see what is spent, so it knows no balance. Section 2.2.4 of `carrot.md` says so of today's view-only wallets. Now: "Today's view key shows what came in, your change too, and nothing that went out, so nobody can prove a balance with it." |
| "every change output" | Right, by section 2.2.3 of `carrot.md`, and so "your change too" stands in that sentence. The mockup does not have it. With "View received" of Carrot the change stays dark. |
| "Carrot bounded key exposes 1 of 4 categories, incoming only" | "View received" lights one heap of three, and its row in the table has one yes more than the key before it. |
| "Outgoing transfers need the spend key or the full view key." "Balance is a spend-side computation." | Seeing them is meant, and today's view key does not show them. With the keys of Carrot "View all" and "Master" do: the columns "See what went out" and "See the balance" of the table. |
| "The auditor's wallet software can decrypt amounts and timestamps of payments received. Nothing else crosses the boundary." | "Whoever has this key can see incoming payments. He can't see its own change or what is spent." |
| "The exact key-splitting mechanism is still spec-draft", "Carrot is not finalized or deployed" | The first half is wrong now: the design is written down and was reviewed. The figures say "Reviewed from outside: the design and the core code" and "Its core code: #9559, not merged". |
| "Cryptonote Address on Rerandomizable-RingCT Output Transactions", "jeffro256's answer to the institutional question: how does a business prove revenue to an accountant without handing over surveillance-grade access to its whole financial life?" | M. Both stand on today's `/future/protocol?p=carrot`. |
| "No fork, wallet-by-wallet": "An addressing protocol, not a consensus change", "to stay compatible with today's addresses" | "Addresses of today: would have stayed valid, on today's curves only." That it needs no fork of its own: M, and it stands on today's `/future/protocol?p=carrot`. |
| "Era: FCMP++" | M. That it was to come with the fork of FCMP++ stands on today's `/future/protocol?p=carrot`. |
| "On the new curves its subaddresses don't work, and the developers lean to Jamtis in its place." "BETA · unlikely on the new curves" | The facts' sentence and state. |
| **All three** | |
| "no date set" | M. The new ones name no date of the upgrade at all. That none is set stands in the line at the foot of every page on a wide screen, on `/future`, on today's `/future/protocol`, and in V7 on the approved page of Jamtis. |
| "See github.com/jeffro256/carrot for the current draft" | M. It stands on today's `/future/protocol?p=carrot` and on the approved one. |

**When the old `/future/protocol` goes,** these go with it, because the approved pages of V7 do not say them: the three holders of Seraphis's keys, that tevador wrote RandomX, that an address of today is base58, and of Carrot its full name, the question that it answers and that the answer is jeffro256's, that it was to come with the fork of FCMP++, and that it needed no fork of its own.

**Where they differ from the mockup, and why**

*Address loom*
- **One cell of the table is another one: "Find received" cannot make addresses.** The mockup says yes. Section 5.6 of tevador's draft, as of 26 Dec 2026, 21:55, gives that level the secret to "recognize all public wallet addresses", and the public keys that make one to the others. The other 24 cells agree with it.
- The title counts the keys, as section 3 says of the table's.
- The names of the parts are there only while the cloth is this address. While another one is being built, or on the still of another one, they are not.
- For more than three parts there are eight colours, and the names after the first hang at two heights by turns. An address of more than 1,000 characters is drawn with 1,000 threads.
- The drawing is described with the number of its colours. The title above it is the sum of the parts, not the figure `length`; today both are the same.
- The link to `/future/protocol?p=jamtis`, which section 3 asks for, stands above the drawing. It says "What the checksum is for →", which is true of today's page there and of the one that comes.
- The names of the parts have a darker ground than the frame gives a label, because the cloth is brightest where the shuttle has just been. The mockup has a shadow only.
- That a new row is being woven is said to the ear until a key is picked, and where the picture stands still to the eye as well. The mockup says nothing.
- Which dots are brighter comes from another generator of random numbers. It cannot be seen.

*The keyhole*
- With another number of levels each key opens the wall a little further than the one before it, and a heap is lit and named, or neither. With four it is the mockup's.
- The names of the heaps are there or not. In the mockup they fade, and half of a colour cannot be read.
- A variable of the shader that nothing uses is gone.
- Today's view key shows "your change too". The mockup leaves it out, and it is what Carrot's own key for incoming payments does differently.

*The new engine*
- **The answer to "Does it add up?" is another one.** The mockup says that nothing lies below zero, as if the one signature showed it. That has a proof of its own today, and now the page says so.
- The words over the wheels are there or not, for the same reason.
- The wheels and the card start again together, four seconds after the last press, as section 3 says of everything. In the mockup the wheels take 2.4 seconds, and the card 4.2 from the first press.
- That it runs again is not read out, because nobody pressed anything. From the second try on the card adds "That was try number 2." for the ear, so that it says something new.
- One link beside "Three questions" leads to the source of both fixed facts, CLSAG since 2020 and the ring of 16. The mockup has them without one.

*Two of them, or all*
- The key that is picked is marked in the table, and the names there are buttons. In the mockup a row can be picked with the keyboard as well, but it is not announced as a button, and the picked one is not marked.
- On a phone the whole table is on the screen, with its headings upright. In the mockup it is 640 px wide and has to be pushed.
- When the facts have other keys, `can` and `cannot` of each stand in place of the table, as section 3 says. Each can be picked there, too.
- Where the picture stands still, the card says what it shows.
- Where the facts are silent there is a dash and "The daily facts say nothing about it right now." The headings and the card then have words that no mockup shows. In Address loom: "More than one key, one cloth.", "Each row is an address. A wallet makes as many as it likes, and only its keys show that they belong together.", "What an address is made of". In The keyhole: "A key for each pair of eyes. The more a key may see, the wider the hole in the wall, and the more coins come to light.", "That is what the levels of Carrot were made for." In both: "More than one key, one wallet".
- The scenes of The new engine and The keyhole pause more often while they are built, so that the page can answer in between. Every number of every point is the same as without it.

**Every number that the gate compares with the mockup**

| | The new engine | Address loom | The keyhole |
|---|---|---|---|
| Points of the scene, kind by kind, each with the sums and the squares of its twelve numbers | 233,510 | 187,365 | 264,789 |
| Camera, light, fog, glow and ground, and the numbers for the shader | 8 numbers, in 4 states | 8 numbers, for 5 keys | 2 numbers, for 4 keys |
| Cards, word by word, in the rule and on the page | 4 | 5, on the page 2 | 4, on the page 2 |
| Cells of the table, in the rule and on the page at both widths | | 25, of which one is not the mockup's | 20 |
| Beside that | the words over the three wheels, and a ring of 16 in those of the cards | 5, 22 and 220 characters, five keys, the places of the parts. Their names stand over the middle of the parts that are drawn, not where the mockup writes them | four keys, the places of the three names |

In The keyhole the page also tells the shader how many teeth the key shows. The mockup takes that from the first number, what the key sees. The three questions and the four seconds of The new engine are held against sections 2 and 3, not against the mockup.

**First load, gzip, and what comes after it, in bytes**

| | First load with its form | Scripts of its own, unpacked | Sheet of its own, gzip | Scene, gzip | Stills |
|---|---|---|---|---|---|
| The new engine | 109,838 | 5,240 | 0 | 2,656 | 84,070 and 42,330 |
| Address loom | 110,453 | 5,084 | 542, shared with The keyhole | 2,947 | 85,262 and 41,972 |
| The keyhole | 109,857 | 3,329 | 542, shared with Address loom | 3,316 | 88,558 and 40,154 |

`limits.json` has 110,000 for the first load of each. The gate adds 100 bytes for each page and each simulator in a folder, so its line is 110,700 now.

**The faults that were planted.** Each line of the three `check.mjs` was red once, on a throwaway copy with the fault. The lines that were rewritten after the first round of the review were red again after that, by faults of mine or of `director-quality`:

| Line | Fault → red |
|---|---|
| *The new engine:* the three questions and their proofs | a part that was changed does not change back · one proof answers two questions |
| the points, the camera, the light, the numbers | the second wheel 1 wider |
| the four cards | another word on a card |
| its wheels stand while it does | the wheels do not hear of it |
| four seconds after the last press, read out once | the four seconds do not begin again with a second press · that it runs again is read out · the card is no live region before a press |
| the card on the page, and the questions over the wheels with what answers them | they stay over the one piece · the first answer stays "one of 16" · two of them over each other's wheel · the card without its last line · on a build whose own copy has another state, the check without the facts of the mockup |
| its two fixed facts (a line of `verify-p-sim`) | one without a day |
| other facts, and no date | one of the three figures left out · its state typed · a year typed |
| no facts | nothing said about it · figures that are `null` break the page |
| *Address loom:* the cells of the table | one cell · the mockup's own yes for "Find received" · a table that holds for any five keys |
| the points and the numbers | the row on the loom at 40.6 instead of 40.62 · a part three threads too wide |
| the five cards | the state with a capital within the line |
| the widths of the parts, their names, their dots, twice | the first name hangs 16 too far out · a part three threads too wide |
| the table on the page, at both widths | yes and no swapped, dot and word |
| a key picked in the table | a row that is dead · names that are dead for the keyboard only · the card without what the key can't · the card goes on speaking of the new row |
| the parts below, with their colours | the lines over them grey |
| the names over the cloth, the key, the rows | the picture does not hear of a new row · not of the key · the names over the wrong parts |
| other facts, and no date | the number of colours typed · "Five keys" typed · a month typed |
| no facts | the link without `?p=jamtis` · "Five keys" typed |
| *The keyhole:* the cells of the table | one cell · a table that holds for any four keys |
| the points and the numbers | the bow of the key 1 wider |
| the four cards | the state with a capital within the line |
| one key, or eight | a heap that is half lit · eight teeth that overlap |
| the table on the page, at both widths | yes and no swapped, dot and word |
| a key picked in the table | a row that is dead · names that are dead for the keyboard only · the card without what the key can't |
| what is lit and named, and the teeth | the teeth do not hear of the key · the names never go · two heaps with each other's name |
| other facts, and no date | the number of levels typed · a month typed with its year |
| no facts | "these levels" where there are none · figures that are `null` break the page |
| *`verify-future` §18, a shared gate:* its control, with a month below a year | the rule taken out · the year of another figure · the months left out instead of dated · another year in the note not asked about · the words for what is to come not asked about · any month dated, and not only one in which something was done |
| no month on the eight pages of the four | the rule taken out · facts that say 2027 where they say 2024 |

That line also waits for the simulator itself now. With scripts that came 2.5 seconds late the old wait had read Time tide in place of two of the four simulators, and the new one read all four.

**What went, with its subject**

- `verify-sims` §4, **the checksum of a Jamtis address:** it fits at first, one changed character breaks it, and then nothing says any more that it fits. The control comes back with the page of Jamtis in V7, and until then nobody has it or checks it. Held here: the link there, in every state of the facts.
- `verify-sims` §6, **the sealed pane of Carrot:** it has no field for an amount, it always says that it is sealed, and the other pane never names a spend or a balance. There are no amounts any more. Held here: which heaps each key lights and names, for one to eight keys, and that none is half lit.
- `verify-future` §18, which `verify-p-sim` asks of the old ones only since 27 December: **that Carrot, Seraphis and Jamtis say that there is no date yet.** The mockup does not say it, and so the new ones do not. Held here: with other facts no year is left on the page but 2020 as that of CLSAG, and no month that is written out or stands beside a number, March and May by themselves excepted. With the facts of the build §18 still asks these pages for months of any kind.
- `verify-sims` §1, §3 and §8, a name of its own, the chip and no sideways scrolling at 390 px: `verify-p-sim` asks them.
- `verify-sims` §9, **the picture survives a change of the window with reduced motion:** that was about a canvas that is wiped. The picture is an image then. The dots in Address loom are a canvas, and `verify-stage` asks of every such drawing that it is made again at another width.
- `verify-sims` §10, **the pictures a second on a processor six times slower:** nobody asks it of these three any more. `verify-stage` holds that the engine draws fewer pixels when its pictures come late.
- `verify-contrast` §5, **how well all words of a simulator can be read while it moves:** it stepped aside with -68. `verify-p-sim` asks it of the words over the picture, at two moments in each theme. The text below the picture is measured where nothing moves, by `verify-contrast` §2, and in these three nothing below the picture does.
- `verify-reduce`: that no animation runs with reduced motion is asked by `verify-p-sim`. **That there is no `<animate>` in the page is not asked any more.** The three folders have none.
- `verify-chart-legibility` never had one of the three.

**The `verify` skill,** on the built site, local `/api` at 501

- `?p=seraphis`, at 1,440 px from the wall of the simulators, at 1,760 and 390 px by its address, there by touch: "Change the first part" → "One part changed, two still run." · "Today: one piece" → "One piece." · "Change the first part" → "It stands still.", and after 4.2 to 4.4 seconds "One piece." again · "Seraphis: three parts" → "Three parts on one shaft."
- `?p=jamtis`, the same way: "Find received", "View received", "View all", "Master" and "Address generator", each named on the card with what it can and can't and "Key n of 5". "Weave another", and a new address stands in the cloth. A row of the table picks the same key as the dock. The corrected cell at the three widths, in Classic, Indigo and Phosphor.
- `?p=carrot`, the same way: "Generate address", "View all", "Master", "View received", each with its heaps lit and named, and "Key n of 4". A row of the table does the same.
- Each of the three at 1,440 and 390 px in Indigo and Phosphor. With reduced motion every state is there in words, and the chip says "Still picture". The window shrunk to 390 px while it loads, and widened again. With the script of the scene blocked: the still, the chip, and the card says so. `?p=` in capitals: "There is no machine by that name." With facts of another day (six levels, four parts), with none, and with the longest that the server lets through.
- After the first round of the review, at 1,440, 1,760 and 390 px, with motion and without, in the three themes: "Weave another" twice, then "Master": the card speaks of row 1, of row 2, and then of the key alone. The three lines in the colours of the parts. The new engine: the card is listened to from the start, and not when it runs again by itself. "What the checksum is for →" with the keyboard and by touch leads to `/future/protocol?p=jamtis`.
- After the last merge and the last change, at 1,440 and 390 px with motion and at 1,760 px without: every control of the three by key or by touch, a row of each table, the link to `/future/protocol?p=jamtis`, and the way in from the wall. On a slow computer a control was used before the picture was there: the card answered at once, and the picture came with that state. When the page was left in the middle of the building, nothing stayed behind.
- Never anything out to the side. The console had the 501 of the local server and a hint about the missing graphics card, and nothing else.

DECISIONS:
- **27 Dec 2026, L2:** this handoff does not wait for -68 in `v7`. The branch of -68 is taken in, the box on files outside YOURS is measured against it, the draft says so in its first line, and the files of -68 stay as they are.
- **27 Dec 2026, L2 for Aqua:** from `257b3750` on `v7` stands still for this handoff. No further merge of `v7` or `main`, and no new run of section 6 because one of them moved. That takes the place of the line in section 4 that asks for it. Once the draft is green it stays as it is.
- **27 Dec 2026, L2:** two reds in CI are not of this handoff. One is a line of `verify-bundle` on the first load of `sim/stressnet` or `sim/decoy`, which `v7` has by itself since #293 and #294, and #302 repairs it for all. The other is the step `390 panels that fail` of `verify-contrast`, a timeout on the old page of the network that comes and goes. Nobody looks for their cause here, no limit is changed and nothing is merged for them. When #302 is in, the draft gets the new `v7` through the button on GitHub, and CI runs again.
- **27 Dec 2026, L2 for Aqua:** the session ends with the push of this report and the draft. CI is looked at by L2, and a red or cancelled run is no reason to go on here.
- **How I read it:** `445b544b`, the last state of the branch of -68, was still missing here, and I took it in. It changes the handoff of -68 alone, and without it the comparison with `v7` names 706 files. Section 6 ran once more because of my own change, and not because of a merge.
LEDGER-LINE: none.
INFERRED:
- **"Its state comes first"** in The new engine: the first part below the stage is the one with its state, and the card has it in its last line from the start.
- **The four seconds count from the last press.** Whoever presses again within them waits four seconds from then on.
- **What a key sees with another number of levels** lies evenly between nothing and all, in the facts' order. The facts do not say how far each one goes.
- **The part of section 3 on what a control changes:** it is read out by the card, once. The names of the keys in the table are buttons as well, and the card is what answers them.
SCOPE SWEEP: the three folders, this file, and `app/verify-future.mjs`, which section 3 gives to me where a line names one of these simulators and is red. §18 did and was. The daily facts have the figure "2024" with the note "proposed in March, explained on getmonero.org in April", The new engine shows both as the mockup does, and the gate read two months without a year. Three things are other there now: a month in the note of a figure that is a year is read with that year where the words before it say that something was done in it, and every other month as before · the control beside it has six such figures · the gate waits for the simulator itself and not for any title. No other line of a shared gate had to change.
DISCLOSED:
- **Until the page of Jamtis in V7 is there, nobody can change a character of an address on this site.** The old Address loom could do it, and today's `/future/protocol?p=jamtis` cannot.
- **The mockup in `docs/v7-mockups` still has the wrong cell.** It is not mine to change.
- **The planted faults ran on throwaway copies outside the repo,** all of them removed since.
- **That change reaches further than the line that was red.** §18 has one function that reads a page and one wait, and they serve all its pages. Nothing else reads differently today: no static page has a figure of that kind, and the old simulators have a wait of their own.
- **I had not run `verify-future` before the last merge,** because section 6 leaves it to CI. A reader who tried to refute a finding saw that it would be red.
- **In the rehearsal that an earlier version of this section spoke of,** `verify-origins` had looked at another server of mine. The run that counts did not.
- **The figures of a protocol moved to a file of their own after that** (`figures.tsx`), unchanged, because Address loom loaded them for nothing.
PR: the draft of this branch into `v7`, opened on the commit that holds this report.
LOG-LINE:
- XMRIRISH-20261226-74 · done · v7 — three simulators of V7 in the frame of -68: The new engine, one signature that answers three questions or three wheels on one shaft, with what has become of Seraphis first; Address loom, an address of the new kind woven from the parts that the daily facts have, and what each of the five keys can and can't do; The keyhole, four keys and which of three heaps of coins each of them lights; nothing of the upgrade is typed, and with other facts they say something else
NOTES, for L2:
- **The page of Jamtis in V7 should land before `v7` goes to `main`,** or readers lose the control with the checksum for that time. Once it is there, the link in Address loom may say "Change one character and see what happens →". That is one line in `jamtis/form.tsx`.
- **"Find received" in the mockup:** see the corrected cell above. If a later page has that table too, it needs the same.
- **With the longest facts that the server lets through** (eight keys, parts with names of 24 letters) the dock covers the last line of the card in Address loom at 1,440 px, and the names over the cloth overlap. At 390 px, and in The keyhole, all fits.
- **The gate can take facts that arrive at that moment for the answer of the first control** that it works. The three checks here wait until their facts are there.
- **A scene that imports something from a file of its page** makes the page carry the list of all its files, 250 bytes gzip. `decoy` does so.
- **The ring of 16** stands in the facts of The new engine with its source. Time tide says it as well and has none.
- **"View received" of Jamtis:** the table has a plain yes under "See the amounts", as in the mockup, and its card says that it can't see the amounts that were spent. Both are true.
- **On a phone, while the server does not answer,** the site's banner "DEGRADED" covers the first line of the title until one scrolls. It does so on every simulator.
- **A long state does not wrap in its chip** (`.chip` of the frame). Today's all fit.
- **`aloud={false}` of the frame** makes the card a live region in the same step that changes its words. No screen reader was at hand to hear whether that is too late. The new engine is left with it in one place: the first press after its four seconds, so perhaps "That was try number 2." is not heard. It would be gone if the card were listened to again a moment after the step back.
- **With motion no line of a check holds** that the sentence on a new row goes when a key is picked. It is asked where the picture stands still, and was seen by hand with motion.
- **Address loom with a still picture:** the card says "New row number 1 is being woven." right above "The picture stands still." "Is woven" would fit there better.
- **With other facts the checks here do not see every month:** "by March.", "in Oct", "in spring" or "next year" would pass. With the facts of the build `verify-future` §18 sees them.
- **For whoever brings another page with figures of the facts:** §18 takes a month with the year of its figure where the year stands in an element with the class `fig`, in the same `div` as the note. -73 (#297) changes two lines right above that one. Both sides can stand.
- **For whoever brings the folder of `/future/protocol`:** the wait of §18 is not enough there. The static page of that address has a title and no stage, so the list of the protocols could be read in place of the page of one of them. It has to wait for the protocol's own title.
- **Step 3 of -68 says a pause every 5,000 points.** A few pieces are longer: one of 10,800 in The new engine, a box that `cage` of the frame draws in one go, up to 8,000 in Address loom, and one of 6,254 in The keyhole. On a computer six times slower the longest took 41 to 45 ms, 27 to 32 and 35 to 42. Address loom, which was not changed for that, had reached 52 once in an earlier measurement, while the machine was busy.
- **`verify-gpu` reads `src/mempool` and `src/protocols`,** and not `src/v7`. The three folders have no transition and no keyframes.
- **What the frame does not do for a simulator with a table or many keys,** solved in my folders: the ground of a label over a bright picture is too thin for 4.5 to 1, and `.tb5` is 640 px wide on a phone. A choice of three places or more wraps by itself there since the last change of the frame. `keys.css` does it for two long names as well.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
