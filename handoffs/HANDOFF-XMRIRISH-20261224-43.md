---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-43
branch: claude/kind-einstein-k505ij
base: v7
status: done
archived: false
mode: normal
outcome: "The new mempool page can do everything that the old one is still needed for: a link opens a block or a transaction in it, a transaction's whole record can be read, and it says truly whether one is unlocked."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-6a · what the new mempool page needs before the swap

Base: `origin/v7` at `5003185` (`5003185190d80b9d47d02500941b3a249f262a22`, the #273 merge). What comes in first: the commit `7b0c88b` (`7b0c88b3362d45e551d55901b0d5c1acd21a4394`, the #272 merge on `main`). `git fetch origin`; if `origin/v7` is anything else, STOP and tell Aqua. `origin/main` may be further by then: merge the commit named here, not the branch. Put the session's assigned branch on `origin/v7`. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, and only with `mm=1` in the address.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

MM-6 is the swap: the new page takes `/live/mempool`, and Classic goes. It is cut in two. This one gives the new page what only Classic has today, still behind its key. The next one (MM-6b) takes the key away and deletes Classic.

- `v7` has the server of #272.
- Links to a block and to a transaction open it in the new page.
- The whole record of a transaction can be read there.
- The lane and the inspector know whether a transaction has a lock, and say the same.
- The streaks move on phones too.

## 2 · CONTEXT

Decided by Aqua on 24 Dec: an opened block is written into the address, an opened transaction never is. A transaction is linked with `copy link` only. The old transaction page goes at the swap, and its raw details move into a fold-out. The streaks move on phones as well.

- **The merge.** L2 built it on copies: 14 paths differ from `v7`, no conflict. Eleven come from `main` as they are, `handoffs/HANDOFF-XMRIRISH-20261224-41.md` is new, and `app/src/data/siteVersion.ts` and `app/verify-shards.mjs` merge by themselves. Typecheck, build, `verify:static`, `verify:bundle`, `verify-mm-model` and all 18 API gates are green on the result.
- **Opening.** `show()` and `close()` in `Inspector.tsx` are the one way in and out. Neither touches the address. `MempoolPage.tsx` reads `?tx=` and `?block=` for Classic, and says which goes first. `⌘K` links to both, and `copy link` makes `/live/mempool/tx/<id>`.
- **The record.** `parseChainTx` keeps a part of `/api/xmr/tx/<id>`. Not kept: `version`, `key_offsets`, `extra_hex` as a whole, `block_timestamp`. The sheet shows keys and key images cut short, four at most. What the old page shows is in `src/mempool/tx-detail.tsx`, `FullTxDetail`.
- **How large one can be.** In 240 blocks up to 3,835,080: one with 139 inputs and 16 outputs, 36 KB as JSON, and a miner's own with 750 outputs.
- **Locks.** `/api/xmr/block/<ref>/weights` now has `locks`: `[index in rows, unlock_time]` for each one that has a lock, `[]` for none, `null` when one could not be read. None of the 9,946 transactions in those 240 blocks had one, so the gates need a made-up answer.
- **Old transactions.** `/api/xmr/decoys/<id>` is right for them since #272. The one listed transaction of block 1,200,000 is an example, with members from 219,873 to 1,199,988. The server still gives no amounts for them, though these are public on the chain.
- **Block time.** Before block 1,009,827 a block took one minute, measured 63 s, and since then two, measured 118 s. The page counts two for all: the member from block 219,873 is 4,482 days old and comes out as 5,021. With both it is 4,473.
- **The streaks** stand on phones because the site rates an iPhone `low`. L2 let them move at 390 px with the CPU slowed four times: the main thread is busy for about 75 % of the time, and for about 21 % with them paused. 20 drawings a second and single pixels cost the same as 30 and double ones. About half of it is the browser copying every canvas of the page for each frame, which L2's machine does without a graphics chip. So this handoff sets no figure for a phone, and Aqua tries it on his own.
- **`verify-mm-cells` fails on two processor cores,** four times of four, each time with one page that ran into its time limit, and not always in the same section. With three pages at once instead of six it failed too. Without section 16 it was green, 113 of 113. That section has up to six large moving pages open at once.

## 3 · SCOPE

**IN**

**A. The merge,** before any other work: `git merge --no-ff 7b0c88b3362d45e551d55901b0d5c1acd21a4394`. The commit holds nothing else. Then one commit with this file as `handoffs/HANDOFF-XMRIRISH-20261224-43.md`.

**B. Addresses.** All of this with `mm=1` only. Without it every address does what it does today.

1. `?block=<height>` opens that block. `?tx=<id>` and `/live/mempool/tx/<id>` open that transaction. A well-formed `tx` goes before `block`, and a malformed one counts as not there. `/live/mempool/tx/<id>?mm=1` is the new page, without the rail, and not the old one.
2. Opening a block in the page writes `block` into the address. The page never writes a transaction there, and neither the next block. One that came with the address stays in it until it is closed or something else is opened, and is gone then. All other keys stay.
3. The browser's back button closes a block that was opened. Going from block to block adds no step. Closing it another way leaves no step that does nothing.
4. What an address names is opened as if pressed: the heading has the focus, and what the page does not hold is asked for at once, because the address has named it already. What the node does not know is said in find's words.

**C. The whole record.** In a transaction's sheet a fold-out, `everything the node gave`, closed at first.

1. It is there once the record is, and sends nothing itself. Its content is made when it is opened.
2. It has: version, signature type, bytes, fee and `unlock_time` as given; for each input the whole key image, the ring's size, the offsets, and once they are read each member's block and age; for each output the whole one-time key and its view tag; `extra` in hex with its length; and the answer itself as text. Each long value can be copied.
3. Of a long list 16 stand at first, and a button shows the rest.
4. The rules of the sheet hold: a key image is not a sender, a key is no recipient, no member is called the real one. For a transaction from before RingCT nothing says `hidden`: its amounts are public, and this site's server does not give them.

**D. Old transactions.** Ring ages are read for them as for any other, and `not given for one from before RingCT` goes. Wherever the page turns a distance in blocks into time, blocks before 1,009,827 count one minute.

**E. Locks.**

1. The page takes `locks` with a block's weights.
2. When a tracked or an opened transaction is in a block the page may ask weights for, and nobody has read its own record, the page reads that block's weights. That names the block and not the transaction.
3. The lane and the sheet say the same of the same transaction. `unlocked` stands only where its lock is known: from its record or from `locks`. Where nobody could read it, both say so. Where nobody has looked for its block yet, both have an em-dash and not a `0` of ten.

**F. The weather.**

1. It moves on every device. It stands under reduced motion, when a reader has stopped it, in a hidden tab and with none of the three in view. Every phone has the button then.
2. In a narrow cell the words and the button have a line of their own under the note, and nothing lies over anything. The cell may be that much higher.
3. Two small ones from -42: reduced motion that is switched on while the weight changes leaves them complete and not halfway, and with more than 1,000 transactions that never got a time the count of further reads does not start over.

**G. `verify-mm-cells`** is green on two cores: fewer of the large moving pages at once, and no longer time limits. Every assertion stays.

**OUT, for MM-6b:** the page without its key · Classic, the old transaction page and their gates · the page's own prerendered HTML · the bottom bar, `⌘K`, the pages for no script and the Terms. **OUT altogether:** `api/` beyond the merge · a phone layout and the wider way to hold the page (7.1) · replay, compare, film strip, ledger line, toasts (V8) · `docs/v7-mockups/`.

**CITES:** I-01, I-05, R-01, R-03, R-04, R-07, R-08, R-11.

**PINS:** without `mm=1` nothing changes, on any address · opening a transaction that the page holds names it to nobody · an id is in no request but the ones named here, in no store and in no log · with the weather paused the page at rest asks for no frame · the reads and their pace, but for E.2 · what is read stays where it is (`useSteady`) · no ceiling moves.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.
- Run the `mm` browser gates in Chromium 148, CI's version, before the first push, from Chrome for Testing `148.0.7778.96` with `CHROME_PATH`. Another version need not be run.
- A gate waits for a state of the page and not for a time.

**For this change.**

- A conflict in the merge, or a red gate on the merged tree before any other edit, means that something moved: return `QUESTION:` with the file names.
- The page stays one script and one stylesheet. No new dependency. Every CSS rule stays under `.mm`. No text on a canvas.
- The key `mm=1` is asked for in one place that MM-6b can take out.
- An existing assertion changes only where B to F ask for another behaviour. List each with its old and new text.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] The first new commit is one merge commit with the parents `5003185` and `7b0c88b`, and 14 paths differ in it from `5003185`. `api/` equals `main`'s at `7b0c88b` byte for byte, then and at the end. Fails when: it was squashed or rebased.
- [x] Each address of B.1 opens what it names, at 1,440 and 390 px, with both keys at once, with a malformed one, with a height that is not mined yet and with an id that no node knows. Fails when: a malformed `tx` keeps the block closed.
- [x] The address holds the opened block and no other thing the page opened. After opening ten transactions from the table, the lane, find and a block's list, no id stands in the address or the history. Other keys are still there.
- [x] Back closes an opened block, once, after one block and after three. Closing with the button, with Escape or by opening something else leaves no step that changes nothing.
- [x] Without `mm=1`, `/live/mempool`, `/live/mempool?block=`, `/live/mempool?tx=` and `/live/mempool/tx/<id>` are as at the base, and their own gates pass unedited.
- [x] The fold-out has every field of C.2, equal to the answer, for an ordinary one, a miner's own with 750 outputs, one with 139 inputs, and one from before RingCT. It sends nothing. Closed, it has made none of its content.
- [x] No word in it calls a key image a sender, a key a recipient or a member the real one, and for the old one nothing says `hidden`.
- [x] The ages of an old transaction are shown in the picture and in the fold-out, and a member from block 219,873 is within 1 % of 4,482 days on 24 Dec 2026. One from after 1,009,827 has the same age as before.
- [x] With made-up `locks` a transaction with a lock, one without and one with `null` are right in the lane and in the sheet, in the same words, before and after ten confirmations. Fails when: `unlocked` stands where nobody read the lock.
- [x] A tracked one that is mined causes at most one read of its block's weights and no read of its id. Fails when: the id is in any request.
- [x] The streaks move on a device rated `low`, at 360, 390 and 430 px, with the button. Under reduced motion they stand, complete and without it. There words, note and button do not overlap, and a press on each arrives.
- [x] `verify-mm-cells` is green five times of five on two processor cores, every old assertion is still in it, and no shard is planned longer than 460 s.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, and no ceiling moved.
- [x] The `verify` skill was run on the four addresses with `mm=1` and on the four without, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` looked at the fold-out, the lane and the tiers' last line at 390 px. `director-quality` re-judged the addresses, the history, the reads and the locks. Both in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-6b, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-mm-model.mjs
node verify-shards.mjs
for g in ../api/_tests/verify-*.mjs; do node "$g" || exit 1; done
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-mm.mjs
node verify-mm-list.mjs
node verify-mm-insp.mjs
node verify-mm-cells.mjs
node verify-mm-pics.mjs
node verify-tracking.mjs
node verify-memdetail.mjs
node verify-motion.mjs
node verify-govern.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed. L2 may want to look first at DECISIONS 4 and 8, which say what lane and sheet do where the lock or the block of a transaction is not plain, and at NOTES 5, a limit that only the server can end.
MODEL: the lead on the session's configured model, `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. Both reviewers' own MODEL lines agreed with their pins. No fallback, no other seat. The lead wrote the code and the gates.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. `scripts/check.sh` was run by hand on the final tree, exit 0.
REVIEW: both in a fresh context, neither wrote any of it.
- `design-reviewer`, round 1: REQUEST CHANGES, 4 Medium and 5 Low. The lane's rail had the colour of an unlocked one at ten confirmations while nobody had read the lock. The ring tables' columns jumped when the ages came. The fold-out's words about offsets were wrong for one from before RingCT. In a narrow column the ring of a tracked tile was hard to see. Low: the ring tables had no name; the words of a copy pushed the button; the pointed-at and the tracked outline looked alike; signature type 0 had no words; `11 conf` over `10 of 10` with a lock that nobody read. All were reproduced. Eight are fixed, each with a check; the last one stays, because both figures are true (note 6).
- `director-quality`, round 1: FAIL, 1 High, 4 Medium, 2 Low, no security hole. High: `verify-mm-model` was red on the reviewed commit, because the lead's last style line had a comma inside `:is()`. Medium: an answer that came after the reader had left for another page rewrote that page's address; the button to read a pending one that came with the address did nothing or said `asking the node` for good; after an outage the lane did not know the block that the sheet had; `verify-mm-insp` was not steady on two cores. Low: a record that does not say its lock counted as having none; a red that came after its part had ended was lost. All were reproduced and are fixed, each with a check but the last one, which a probe of the helper itself shows in both ways. The lead's first fix for the late answer was half of one: while the script of the next page is on its way the page that was left is still there, hidden, and the answer still wrote into the next page's address. The lead found that by looking for the same cause around the fix, and the address is written in one place now, which runs only while the page is shown. Its proposal for the third Medium would have called a pending transaction mined after a reorganisation, so the rule is narrower here: a block's list counts where the pool's list is older or does not have it.
- `design-reviewer`, round 2: APPROVE. All nine looked at again: eight fixed, the ninth accepted as left. One new Low, which the base has too (note 10).
- `director-quality`, round 2: FAIL, 1 Medium and 2 Low, and all seven of round 1 fixed. Medium: what the address names was looked up again when the page was shown after it had been hidden. So for a reader who opened a transaction out of a block's list, left for a page whose script was still on its way, and came back, the site's server was asked for that transaction by its id, without a press. It was in the page's first commit already, and it has the same root as the late answer above. The reviewer wrote the fix, three lines, and its check, and said that with both as they stand it has no other objection and needs no third round. The lead reproduced it, saw the check red without the fix, and took both word for word: the source, the built script and the page's own gates in the last commit are byte for byte those that the reviewer had tested. Low: the window of one check was so high that another read could come into it (fixed with the same patch, one number); lane and sheet can still differ for a moment (note 12).
- After that no finding of Medium or higher is left. All that were found were reproduced, and none was ruled out.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · REQUEST CHANGES · Medium 4, Low 5 · `Lane.tsx`: rail-done-with-an-unread-lock · `moneromempool.css`: ring-table-columns-jump · `Given.tsx`: offsets-count-among-all · `Field.tsx`: ring-faint-in-a-narrow-column · `Given.tsx`: ring-table-without-a-name · `Given.tsx`: copy-pushes-its-button · `moneromempool.css`: pointed-at-and-tracked-look-alike · `Given.tsx`: type-0-without-words · `InspTx.tsx`: 11-conf-above-10-of-10
- Quality round 1 of 2 · FAIL · High 1, Medium 4, Low 2 · `moneromempool.css`: selector-starts-at-mm · `Inspector.tsx`: writes-after-unmount · `Inspector.tsx`+`InspTx.tsx`: dead-read-button · `track.ts`: lane-and-sheet-differ · `verify-mm-insp.mjs`: fixed-waits · `track.ts`: lock-not-said-counts-as-none · `verify-mm-page.mjs`: late-red-lost
- Design round 2 of 2 · APPROVE · Low 1 · `insp.ts`: names-one-block-with-an-unread-lock
- Quality round 2 of 2 · FAIL, then fixed with the reviewer's own patch · Medium 1, Low 2 · `Inspector.tsx`: seek-runs-again-when-shown · `verify-mm-insp.mjs`: §5-window-height · `Lane.tsx`+`track.ts`: lane-and-sheet-for-one-pool-list
DECISIONS:
1. **A block that is opened over one that came with the address takes its place, and adds no step.** So back leaves the page then, as section 3 has it for going from block to block. A block that is opened after a transaction that came with the address takes that out and adds its own step.
2. **A height is asked for at once also while the page does not know yet how far the chain is.** For one that is not mined yet this can be one read, which the node answers with none. Once the height is known the sheet says `not mined yet`, in find's words, and asks for nothing more.
3. **An id in the address that no transaction has is asked for as a block's hash too**, as find does it. When it is one, the block is opened and its height takes the place of the id in the address, in the same step.
4. **While nobody has read whether a mined one has a lock, both say so in one of three ways**: `is being read now`, `could not be read`, `was not read here`. It has its count of ten and is not called `unlocked`, also after ten.
5. **The streaks are drawn 30 times a second on every device.** The site's shared clock gives a slower one only a part of what is asked for, so the page asks for more there. At 390 px with the CPU slowed four times and no graphics chip the main thread was busy for 25 % of the time with them paused, 36 % at about 19 drawings a second and 38 % at 25 to 30.
6. **How many pages a gate has open at once goes by the processor's cores**: six on four cores and four on two, and of those that move three and two. Parts that count frames or measure time run alone. `verify-mm-insp` and `verify-mm-list` run side by side as well now, which wins back the time that the new checks take. No time limit of `verify-mm-cells` grew.
7. **The two contrasts that -42 left** are in it, with checks. In a narrow column of the field the ring of a tracked tile is thinner now and has its dark line, so that the tier's colour is still seen. In a mosaic the one that is pointed at has a dark edge and a dashed outline.
8. **A block that was read for another reason tells the lane too that a tracked one is in it,** as when a reader opens that block after an outage. It counts where the pool's last list no longer has the transaction, or is older than the block: after a reorganisation the list of a block can name one that is pending again.

LOG-LINE:
- XMRIRISH-20261224-43 · done · v7 — MM-6a: the V7 mempool page, still behind `mm=1`, can do what the old one is needed for: `?block=<height>`, `?tx=<id>` and `/live/mempool/tx/<id>` open what they name, an opened block is written into the address and back closes it, an opened transaction never is; a transaction's whole record is in a fold-out, with every key image, ring, one-time key and its `extra`; the lane and the sheet say the same of a lock, which the page learns from its block and not by naming the transaction, and `unlocked` stands only where it is known; old transactions have their right ages; the streaks move on phones too; no new dependency · PR #274
LEDGER-LINE: none proposed
INFERRED: 0 of 11 corrected by L2 so far; the brief leaves these open.
- A block that is not mined yet is opened with its heading and `not mined yet`, and its address stays: once it is mined, the sheet has it.
- What stands after the `#` of an address stays there too, like every key that the page does not know.
- After closing with the button a forward step stays in the browser and opens the block again. That is the browser's own, and it does something.
- `at most one read of its block's weights` holds for as long as the page is open: a read that failed is not repeated for that reason. The words then say that it could not be read, and the button for the record is there.
- One in the pool whose record a reader has asked for, and that has a lock, counts to that lock from the block that it is projected into. One that nobody read counts to ten, as before.
- A block's own transaction is in no row of the weights and is locked for 60 blocks by the rules, so its block is not asked for that.
- `Closed, it has made none of its content` holds after it was open as well: it is thrown away then.
- The answer as text is the whole answer, indented by two, with fields that the page does not know.
- Each ring has one button for its offsets, all of them with commas between, and not one for each number.
- The member's age in the fold-out is told in the same words as in the picture.
- In a cell narrower than 576 px the line for the streaks' words is there also while they say nothing, so that nothing moves when they come: +22 px.
SCOPE SWEEP: `app/src/moneromempool/` (new: `address.ts`, `given.ts`, `Given.tsx`; changed: `Field`, `InspBlock`, `InspTx`, `Inspector`, `Lane`, `Sheet`, `Weather`, `bits`, `mm` with `.tsx`, `insp`, `model`, `past`, `pics`, `reads`, `track` with `.ts`, and `moneromempool.css`), the door in `app/src/App.tsx` and `app/src/routes/shell.ts` with `app/src/layout/SiteLayout.tsx`, `app/src/routes/useRouteChrome.ts`, `app/src/routes/RouteAnnouncer.tsx` and `app/src/pages/MempoolPage.tsx`, the six `app/verify-mm*.mjs` and their helpers, `app/verify-bundle.mjs` (a comment), `app/scripts/ci-shards.mjs` and this file. No dependency, nothing in `docs/v7-mockups/`. `api/` is `main`'s at `7b0c88b`, byte for byte. `LOG.md`, `PLANNING-LEDGER.md` and `SCENARIOS.md` are untouched.
DISCLOSED:
- **The branch was moved before the work began.** The session's branch stood at `7b0c88b`, the head of `main` then, without a commit of its own. It was moved to `5003185`.
- **One assertion was split and one was taken apart in `verify-mm-model` §27.** The one about a block's list is one for an old block now, and a new one for the newest 720. `One that a node was asked about, that is in the pool, or that just left it, has none` held three states. The first two are as they were, and the third has a check of its own, because E.3 asks for something else there.
- **Two things go past the wording of section 3.** `RouteAnnouncer.tsx` and `useRouteChrome.ts` have a line each, so that a step inside the page is not read out as another page and moves neither focus nor scroll. And the lane shows rate, size and tier of a mined one from its block's weights, as the sheet does, because it has them now.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose. The first runs of that machinery were wrong in themselves: copies without `vercel.json` and without the prerendered pages answered 404 and looked red. Since then each cut of a gate has to be green on an unbroken copy first, and all faults were run again under that rule.
- **The API of `main`'s deployment at `7b0c88b` was read by GET through the Vercel connector** on 24 Dec, about 20:28 UTC: the block list, one block and its weights, block 1,200,000, three transactions and the ages of two. The `verify` steps below use those answers. The preview of this branch was read in the same way at 23:25 UTC, for the last line of the `verify` steps. Nothing was written. The connector makes or reuses a share link for such a read, which ends within a day.
- **The first commit of the page had a red gate.** `verify-mm-model` was 579 passed and 1 failed there: the last two lines of style were committed after that gate's last run. `director-quality` found it. Since then every gate without a browser ran after the last edit of each commit.
- **`verify-mm-insp` was not steady** on two cores and under load. Three checks that waited for a time, and one that read right after a resize, wait for a state now, and one has a lower window. No text and no expectation of theirs changed. `director-quality` found four of the five, a run beside other work the fifth.
- **The first version of DECISIONS 8 was wrong** and was seen before it was committed: on it `verify-mm-insp` was red, because a pending one was called mined.
- **`verify-tracking` and `verify-memdetail` found no browser at first** in the last run and ended within a second. They look for one in a folder named `chrome-linux`, and in this container it is named `chrome-linux64`. With a link of that name outside the repo both ran, unedited, and those are the runs in the table.
- **Chrome for Testing 148.0.7778.96** was downloaded into the scratch folder for the runs that section 4 asks for. Nothing was installed in the repo.
PR: #274, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/274
NOTES: for L2 and MM-6b
1. **What still asks for `mm=1`:** the function `isV7` in `app/src/routes/shell.ts`, one line of it, and nothing else in `src/`. `App.tsx` (`Mempool`) and `Inspector.tsx` (`ours`) ask it, and in its own file `shellFor`, which `SiteLayout.tsx` uses, and `pageOf`, which `useRouteChrome.ts` and `RouteAnnouncer.tsx` use. `verify-mm` §1 holds it to that. The gates open the page with `mm=1` through `open` in `verify-mm-page.mjs`; addresses with the key in their own text are in `verify-mm` (most of them), `verify-mm-insp`, `verify-mm-cells`, `verify-mm-pics`, `verify-mm-list` and `verify-mm-model`.
2. **What only Classic or the old transaction page needs,** so far as the imports say:
   - Files: `pages/MempoolPage.tsx`, `pages/MempoolTxPage.tsx`, `mempool/useDragPan.ts`. And once `views/index.tsx` no longer names Classic (the file stays: `views/protocols.tsx` takes `lazyView` and `ViewComponent` from it): `mempool/classic.tsx`, `mempool/mempool-shared.tsx`, `mempool/tx-detail.tsx`, `mempool/live-detail.ts`, `mempool/detail-map.ts`, `mempool/useLadderAnchor.ts`, `mempool/useRibbonGlide.ts`, `views/mempool-meta.ts`. The rules for `.mp-*` and `.mem-*` in `styles.css` and `styles-legibility.css`.
   - Stays: `mempool/conf.ts` (`App.tsx` hands `CONF_UNLOCK` to the new page), `mempool/mem-stats.tsx` (the cold boot's console), `views/protocol-meta.ts`.
   - Gates about Classic or the old page: `verify-memviews`, `-memdetail`, `-memphone`, `-memstats`, `-memshell`, `-memperf`, `-tracking`, `-txdetail`, `-glide`, `-perf-classic`.
   - Gates that open `/live/mempool` among others, or name one of these files, and need an edit: `verify-bundle`, `-hydrate`, `-ia`, `-nav`, `-shell`, `-csp-dom`, `-perf`, `-vitals`, `-pageshell`, `-motion`, `-nojs`, `-redirects`, `-mobile`, `-coldboot-live`, `-reduce`, `-govern`, `-palette`, `-degraded`, `-cls`, `-tiers-dom`, `-shards`, `-origins`, `-explorer`, `-chartkit`, `-cbpending`, `-future`, `-legality`, `-markets-dom`, `-protocol`, and the list in `verify-lib`.
   - Links and texts: `nav/CommandPalette.tsx` (a transaction and a block), `nav/ia.ts`, `pages/home/sections.ts`, `pages/HomePage.tsx`, `pages/operate/StressnetExplorerSection.tsx`, `index.html`, `design/RootBoundary.tsx`, `design/useViewTransitionNavigate.ts`, `scripts/routes.mjs`, `vercel.json` (four lines), `pages/TermsPage.tsx`.
3. **With the key, Classic's or the old transaction page's own script is still fetched** at the four addresses, because the site preloads what a path's route names before it looks at the key. It ends with the swap.
4. **The site's own reload of a script that failed twice writes the path into the tab's storage**, and for `/live/mempool/tx/<id>` that path has the id in it. The new page does not use it. The old one does, as before.
5. **A lock that is past what a number holds** (`for good`, 2^64 and the like) makes the server give `null` for its whole block. Lane and sheet then say of each transaction in it that its lock could not be read, and its own record says `for good` once a reader asks for it. None of the 9,946 of section 2 had one. Handing such a lock on as text would end that. It is in `api/_weights.js`.
6. **Over ten confirmations with a lock that nobody could read** the sheet has `11 conf` at its top and `10 of 10` in its line. Both are true: the first counts blocks, the second what is needed at the least. `design-reviewer` marked it Low.
7. **When the ages of the rings fail,** the button to ask again is at the top of the sheet, far above the fold-out that has the em-dashes.
8. **`api/xmr.js` sends `unlock_time: 0` also for a record that it could not decode** (`txJson.unlock_time || 0`). The page then takes it for one without a lock. The page does tell `0` from a field that is not there.
9. **After a reorganisation the page keeps the first block of one that was mined,** as before.
10. **Below ten confirmations with a lock that nobody could read** the sheet names one block and one time for the unlocking, beside `6 or more` and `its lock could not be read`. They are the earliest ones, and it does not say so. The base has the same. `design-reviewer` marked it Low (`insp.ts`).
11. **The site's own skip link, pressed while a block is open,** makes a step of the browser's own with `#main` behind the address. Closing the block then takes it out of that step only, and going back once more opens it again. Rare, and left.
12. **Lane and sheet can still differ for a moment** where the page's own read of a new block failed, a pool list as new as that block still has the transaction, and the reader opens it out of that block: the sheet says `Mined`, the lane `pending · seat 1`. It ends with the next pool list that no longer has it. `director-quality` marked it Low (`Lane.tsx` `visit`, `track.ts` `laneSee`).
13. **A page that is being left stays there, hidden, until the script of the next one has come,** and React runs its layout effects again when the reader comes back before that. Two of this run's Medium findings had that root. Whoever adds an effect to the page that asks or writes something should think of it; `ours` and `came` in `Inspector.tsx` are the two places now.
KNOWN LIMITS (also in the pull request):
- **Not seen on a live feed in a browser.** The gates use made-up answers with the form of the real ones, and the last walk used real answers that were read once. The browser of this container cannot reach a preview.
- **What the streaks cost on a real phone is not known.** They move on every device now, 30 times a second. At 390 px with the CPU slowed four times and no graphics chip the main thread was busy for 25 % of the time with them paused and for about 38 % with them moving. Aqua tries it on a phone.
- **One in the pool that has a lock** counts to ten until it is mined, or until a reader asks for its record: nobody has read its lock before that, and asking would name it.
- **A lock that is past what a number holds** makes the server say of the whole block that a lock could not be read. Lane and sheet say so then of each transaction in it.
- **More than 720 blocks back** the server does not say what a block weighs. A tracked one there that nobody here saw pending is asked for by its id, as before.
- **The amounts of one from before RingCT** are public, and this site's server does not give them. The page does not say that they are hidden, and does not show them.
- **Classic flashes first** on a slow connection, and `⌘K` and the menu lead to Classic also from the new page, because their links name no key. Both end with the swap.
- **Only Chromium**: 148, which CI has, and the container's own. No Firefox, no Safari, no real phone, no screen reader.
- **The last round of `director-quality` ended with one finding of Medium.** Its own fix, three lines, and its check are in, byte for byte as it had tested them. It has not looked again, because the handoff allows two rounds.

BASE COMMIT: `5003185` (`5003185190d80b9d47d02500941b3a249f262a22`, the #273 merge), the head of `v7` before the work and after it. MERGE COMMIT: `7658b91` (`7658b91f7d3676804fee1c158e21d73771744b49`), parents `5003185` and `7b0c88b`, no conflict; 14 paths differ in it from `5003185`, and `api/` equals `main`'s at `7b0c88b`. On that tree, before any other edit, typecheck, build, `verify:static`, `verify:bundle`, `verify-mm-model`, `verify-shards` and all 18 API gates were green.

EVERY REQUEST THAT THE PAGE CAN MAKE, all to this site and all by GET. Each is also in the head of `reads.ts`.
- By itself, as before and at the same pace: `/api/xmr/tip`, `/api/xmr/blocks?limit=100`, `/api/xmr/network`, `/api/xmr/fees`, `/api/xmr/mempool`, `/api/xmr/mempool/queue`, `/api/coingecko` for the price, and of `/api/feeds` the blocks' names, fees and record, the pool's record and the chain's. For a new block that somebody waits for, its list by `/api/xmr/block/<height>`, and for the payouts the own transaction of the newest block, if it pays more than two outputs.
- `/api/xmr/block/<height>`: when a block is opened, by a press or by an address. `/api/xmr/block/<hash>`: when find or an address names an id that no transaction has.
- `/api/xmr/block/<height>/weights`: when a block of the newest 720 is opened, as before. **New:** once for the block of a tracked or an opened transaction whose lock nobody has read.
- `/api/xmr/tx/<id>`: when a reader asks for the record, with find or with the button, and for a block's own transaction when that block or its proof is opened, as before. For a tracked one out of a block's list that nobody saw pending as before too, but now only where the block cannot say its lock, which is more than 720 blocks back. **New:** when the address names it.
- `/api/xmr/decoys/<id>`: with the record, for the ages in its rings. **New:** for one from before RingCT too.

THE PAGE'S SIZES, in bytes, none of the ceilings moved:

| | Before | Now | Ceiling | Left |
|---|---|---|---|---|
| script, raw | 220,623 | 230,378 | 250,048 | 19,670 |
| script, gzip | 79,113 | 82,842 | 89,503 | 6,661 |
| stylesheet, gzip | 10,333 | 10,580 | 11,627 | 1,047 |

Without the key `/live/mempool` loads 101,114 B gzip at first, of 104,500.

SECTION 6, on the final tree, the browser gates one after the other:

| Command | Exit | Checks | At the base |
|---|---|---|---|
| `npm run typecheck` | 0 | no errors | the same |
| `npm run build` | 0 | 27 pages and the 404 made static | the same |
| `npm run verify:static` | 0 | 26 gates | 26 |
| `npm run verify:bundle` | 0 | 41 passed | 41 |
| `node verify-mm-model.mjs` | 0 | 584 passed | 549 |
| `node verify-shards.mjs` | 0 | 26 passed | 24 |
| `../api/_tests/verify-*.mjs` | 0 | 18 of 18 gates green | 18 with the merge |
| `node verify-mm.mjs` | 0 | 200 passed | 197 |
| `node verify-mm-list.mjs` | 0 | 163 passed | 160 |
| `node verify-mm-insp.mjs` | 0 | 181 passed | 153 |
| `node verify-mm-cells.mjs` | 0 | 152 passed | 141 |
| `node verify-mm-pics.mjs` | 0 | 143 passed | 102 |
| `node verify-tracking.mjs` | 0 | 54 passed | the same |
| `node verify-memdetail.mjs` | 0 | 10 passed | the same |
| `node verify-motion.mjs` | 0 | 25 passed | the same |
| `node verify-govern.mjs` | 0 | 50 passed | the same |

On two processor cores, with the site's server on the same two: `verify-mm-cells` 5 of 5 green, 152 checks each, in 213 to 235 s; `verify-mm-insp` 3 of 3, 180 each, in 190 to 198 s; `verify-mm-list`, 163 checks, in 146 s. That was before the last fix, three lines in `Inspector.tsx`. With it each was green there once more: 232 s, 196 s with 181 checks, and 149 s.

The five `mm` browser gates in Chromium 148.0.7778.96, before the first push: exit 0, with the same counts (200, 163, 181, 152, 143).

The five parts of the browser gates in CI are planned at about 452 to 458 s, under the 460 s: the times of the last two runs of -42 in CI, and for the gates that changed what they take here, scaled to that. What each took in CI is in the text of the pull request.

EACH NEW ASSERTION AND THE FAULT THAT TURNED IT RED. Every fault was planted in a copy outside the repo and run in one browser. Each new assertion was red for its own reason there, and green in the same cut of its gate on an unbroken copy.

`verify-mm` §1, 4 new (197 before, 200 now):

| Assertion | The fault |
|---|---|
| with the key the page stands at each of its addresses, without the rail, and nothing of Classic or of the old transaction page | the old transaction page has no door |
| with `?block=` and `?tx=` it opens the transaction, which is asked for once and then once for its rings, and the address is left as it came | a block goes before a transaction |
| without the key `/live/mempool`, `?block=` and `?tx=` are Classic with its rail, and none asks for the new chunk | an address with a block needs no key |
| and `/live/mempool/tx/<id>` is the old transaction page, which does not either | the path of a transaction needs no key |

`verify-mm-insp` §17, the address and the history, 27 new, and §7, 1 new (153 before, 181 now):

| Assertion | The fault |
|---|---|
| a block by its height is opened, with the focus on its heading, and asked for (this and the next nine at 1,440 and 390 px) | what an address names does not get the focus |
| a transaction by its id too: as a key, in capitals, in the path, and before a block | an id in capitals stays in capitals |
| a malformed id counts as not there, as a key and in the path: the block beside it is opened | a malformed id keeps the block closed |
| with nothing else, or a height that is none, nothing is opened and nothing is asked for | a height with a letter behind it is a height |
| a height that is not mined yet: it says so, and asks for nothing | it is asked for |
| and where the page does not know yet how far the chain is it asks for it at once, and says the same as soon as it does | it is asked for only once the chain's height is known |
| a height for which the node gives no block: it says so, and offers to ask again | the block is said to be none |
| an id that no node knows is asked for as a transaction and as a block's hash, and answered in find's words | it is not asked for as a block |
| a block's hash: the block is opened, and the address names its height from then on | it gets a step of its own |
| one in the pool is asked for at once as well | it is asked for only after the pool's list is there |
| 1,440 and 390 px: a block that is opened is written into the address, beside every key that was there, and is one step. Back closes it, forward opens it again; focus, scroll, no announcement | what stands after the `#` is lost; a step inside the page is announced as another page |
| the same two: from block to block no step is added, so back closes the third of three at once; none was read twice | each block gets a step of its own |
| the same two: closed with the button, with Escape, by opening a transaction or the next block, it takes its step back | closing leaves the step |
| the same two: and back leaves the page then | closing leaves the step |
| ten transactions, opened from the table, the lane, find and the list of a block: no id is in the address, in any step of the history or its state, the title, storage, a cookie or the console | an opened transaction is kept in the history's state |
| a transaction that came with the address stays there while blocks and answers come in, is in no other request than its own two, and in no store. Closed, it is gone from the address | it stays there when it is closed |
| a block that is opened after a transaction that came with the address takes that out and adds its own step. One that is opened after a block that came with it takes that one's place | a block takes the place of a transaction that came with the address |
| a link inside the site opens what it names without another page being announced, and back goes the same way. One without the key is the old page | a step inside the page is announced as another page |
| a first read that fails says so, and nothing is said of what does not exist. After 15 s it can be asked for again | a read that failed says that there is none |
| one that the pool has, and for which the node fails or knows nothing: it says so, and is not asked for as a block. After 15 s the button asks for it again, once | the button asks as the address did, also for one that the pool has; one that the pool has by then is still looked for as a block |
| an answer that comes once the reader has gone to another page of the site leaves the address of that one alone | the answer writes the address itself, whatever page that is of by then |
| the same while the script of that page is on its way and this one is still there, hidden: its address is left alone, and back opens the block that the id is of | the same; a block whose hash the address had gets a step of its own |
| one out of a block's list is still open when the reader comes back before the next page's script was there, and nobody was asked about it | the address is looked up again each time the page is shown after it was hidden |
| §7: the one they stand on in the mosaic has a dark edge under its light outline, as the tracked one has, and its outline is dashed and the other one is not | the one that is pointed at has no dark edge; its outline is a line like the tracked one's |

`verify-mm-pics` §13 and §14, 41 new (102 before, 143 now). §13 looks at four of them: an ordinary one, a miner's own with 750 outputs, one with 139 inputs, one from before RingCT.

| Assertion | The fault |
|---|---|
| 4 times: of each long list 16 stand there at first; the button shows the rest, and the first of those has the focus | eight stand there at first |
| 4 times: version, signature type, bytes, fee and `unlock_time`, every key image, ring and offset with the block and the age of its member, every one-time key and view tag, `extra` with its length, and the answer itself: each as the node gave it. Each ring is a table with a name | the version is the signature type; a member whose age is not here has a 0; type 0 has no words; a ring has no name |
| 4 times: each of the long values can be copied, whole | a copy is cut short |
| 4 times: it is closed at first and sends nothing, and closed, before and after, it has none of its content | its content is made while it is closed |
| 4 times: no word in it makes a key image a sender, a key a recipient, or one member the real one; for the old one nothing in the whole sheet says that an amount is hidden | a one-time key is called a recipient; the old one is taken for one with hidden amounts |
| 1,440 and 390 px: while the ages are on their way an em-dash stands for each and it says why; they come into their places and move nothing | a member whose age is not here has a 0; the columns are as wide as what is in them |
| 1,440 and 390 px: what is said of a copy, refused or done, stands on its button and moves nothing | it stands after its button; a browser that refuses says it in three words |
| 1,440 and 390 px: nothing in it is cut, under 12 px or fainter than 4.5:1, and nothing scrolls sideways | a long value stands on one line |
| 1,440 and 390 px: the member from block 219,873 is as old in the pictures' words as here, and its blocks before 1,009,827 count one minute | a block has always taken two minutes |
| §14, in three worlds (one with a height as its lock, one with a date, two without; `null` for the block; no answer): before anybody has found their block, an em-dash stands for the confirmations in both, and not a 0 | one that has left the pool has a 0 |
| the same three: while that is read both say so, of a tracked one and of one that is only open | while it is read it is said to be unreadable |
| the same three: both count to the lock, name the date, or call it unlocked, each where it is right; or both say that it could not be read, and ten confirmations do not make it unlocked; after one confirmation and after eleven. The lane's rail has the colour of an unlocked one only where it is unlocked | unlocked once ten are there, whether the lock was read or not; the lock that the block names is left out; the rail has that colour at ten, whatever is known of the lock |
| the same three: that took one read of what their block weighs, for all four, and no id is in any request | a tracked one that was mined is asked for by its id |
| one that is opened out of a block of before has its lock from the same weights, the lane says the same, and it is named to nobody | the lock that the block names is left out |

`verify-mm-cells` §16 and §17, 11 new (141 before, 152 now):

| Assertion | The fault |
|---|---|
| 768 px: a slower device draws them as often as a fast one: 30 times a second | a slower device gets a part of the frames |
| 360, 390 and 430 px on a device rated `low`: the note, and under it on a line of their own the streaks' words and the button of 24 px, lie clear of one another, and a tap on each arrives there | the words stand on the note's line |
| the same three: all three move, 30 times a second. A tap on the button stops them, and the next one lets them go on | a slower device gets a part of the frames |
| the same three: motion that the reader's device switches off on the way from a full block to 0.2 leaves them as many as 0.2 are due, in one drawing, and without the button; none is drawn after it | motion that is switched off leaves them halfway; a device rated `low` moves them under reduced motion too |
| §17: and 1,100 that never get a time are looked for three times and not again, as one is | with more than a thousand the count starts over |

`verify-mm-list` §7, 3 new (160 before, 163 now): at 1,440, 1,000 and 390 px a tracked tile has a dark line inside its ring and then the tier's own colour. All three are red without that line. At 390 px, where a column is narrow, the ring and the line together are as wide as the ring is in a wider one: red where the line is left out there, and red where the two are as wide as in a wider column.

`verify-mm-model`, 35 new (549 before, 584 now), each red with a fault of its own in the pure functions. §27, 4: out of the list of one of the newest 720 blocks no transaction is asked for; one that the list of a block names, which was read since, is in that block, and nobody is asked about it; that counts where the pool's last list still has it as well, but only if the block came after that list; one that has left the pool has an em-dash until somebody finds its block. §42, 2: blocks before 1,009,827 count one minute; the member from block 219,873 is within 1 % of 4,482 days. §49, 15: the locks. §50, 4: the record. §51, 10: the address, the last of them that the hash of a block in it is replaced by its height in the same step.

EACH EXISTING ASSERTION THAT CHANGED, and the fault that turned it red.

| Where | Before | Now | The fault |
|---|---|---|---|
| `verify-mm` §1 | with the key, `?block=` and `?tx=` are not read: no transaction read, no Classic panel, the URL is left alone | the first two of its new ones above | as above |
| `verify-mm` §1 | exactly two files name the key in src/, the door and the layout that drops the rail (no nav, no ⌘K entry, no route) | exactly one file names the key in src/, and on one line: the door, which the layout asks too before it drops the rail (no nav, no ⌘K entry, no route) | the layout asks for the key itself |
| `verify-mm-list` §5 | no request for it in all that time: one read for each of the 11 blocks, which the page makes anyway | …, and one for what the block that holds it weighs, which says whether it has a lock | the lane does not ask what a block weighs |
| `verify-mm-list` §5 | …the list of each is read, so nobody is asked about the two that are gone, and both are in the right block | …the list of each is read, and once what the one with both of them weighs, so nobody is asked… | the same |
| `verify-mm-list` §5 | …it waits for the block, whose own list has it | …, whose own list has it, and whose weights say that it has no lock | the same |
| `verify-mm-list` §11 | and to this one the reads it always makes, one block or transaction by its id or height, and nothing else | …, one block or transaction by its id or height, what a block weighs that holds a tracked one, and nothing else | the same |
| `verify-mm-insp` §2 | a reload closes it | a reload opens the block again that was open, for the address names it, and closes a transaction, which the address never names | a reload closes the block |
| `verify-mm-insp` §6 | the same text; wanted `this node has no block at that height` | wanted `the node gave no block for this height` | a block that the node does not give is said to be none |
| `verify-mm-insp` §7 | a block that was read when it came, and whose own transaction the payouts have read, is not read again when it is opened: it is only asked what its transactions weigh, and here nobody knows. All four… | a block that was read when it came, that the tracked one in it has asked for what its transactions weigh, which here nobody knows, and whose own transaction the payouts have read, is not read again when it is opened. All four… | the lane does not ask what a block weighs |
| `verify-mm-insp` §7 | the page saw it pending, so it opens with what was known of it then and without a request; one button offers the rest, and brings the ages in its rings too | …and without a request: only its lock is not known, and it says so. One button offers the rest, its lock with it, and brings the ages in its rings too | the sheet does not say that the lock is not known |
| `verify-mm-insp` §9 | when that fails, it says so, and what it does not know is an em-dash or `not read` | …is an em-dash, `not read` or, of its lock, which its block could not say either, `could not be read` | the same |
| `verify-mm-insp` §10 | one out of a block's list and one that find looked up are named by two requests for each, … and by nothing else, open or closed | the same, and: Only the block in whose list the first was has become a step of the history | an opened transaction is kept in the history's state |
| `verify-mm-pics` §5 | each of the 32 members is as far from its input as the logarithm of its age says, from 9 blocks to 3,000,000 | …, and of those before 1,009,827 two count as one | a block has always taken two minutes |
| `verify-mm-pics` §6 | one from before RingCT has no fog, and the ages in its rings are not asked for: the node would give those of other outputs | one from before RingCT has no fog, and the ages in its rings are read and drawn like any other one's | the ages of one from before RingCT are not asked for |
| `verify-mm-pics` §10 | while nobody has read whether it has a lock of its own… | while nobody could read whether it has a lock of its own… | unlocked once ten are there, whether the lock was read or not |
| `verify-mm-pics` §10 | one that has such a lock looks the same until it is read. Tracked out of the list, its record is asked for once, and the lane and the sheet count to its lock | one that has such a lock looks the same until it is read. Tracked out of the list it is named to nobody, and the lane says what the sheet says; once the reader has asked for its record, both count to its lock | one out of the list of a new block is asked for by its id |
| `verify-mm-cells` §16 | under reduced motion, and on a device of the low tier, they stand, without a frame and without a button; another list is drawn once, and two loads give the same picture | under reduced motion they stand, on a fast device and on one of the low tier, without a frame and without a button; another list is drawn once, and two loads give the same picture | a device rated `low` moves them under reduced motion too |
| `verify-mm-model` §27 | one out of a block's list that nobody here saw pending is asked for once, for its lock, … | one out of an old block's list that nobody here saw pending is asked for once, for its lock, … | it is not asked for again after a read that failed |
| `verify-mm-model` §27 | one that a node was asked about, that is in the pool, or that just left it, has none | one that a node was asked about, or that is in the pool, has none; the third has the new one above | one in the pool has an em-dash |
| `verify-mm-model` §32 | a lock in words: a height, a date, for good | a lock in words: none, a height, a date, for good | a lock of 0 is a height |
| `verify-mm-model` §32 | a lock that is read after its block's list named it still counts | …still counts, whatever block it is told with, and so does that it has none | a record counts only with its own block |
| `verify-mm-model` §32 | its key images, its one-time keys and view tags, its signature type and its public key; what cannot be read is nothing: the same text; wanted no lock (`null`) of a record that says 0 | wanted 0, which is `it has none`; `null` is `the record does not say` | a record that says 0 is taken for one that does not say |

With the same text and only another fixture, because the server or the page gives more now: `verify-mm-list` §5 (a run from the pool to `unlocked`), `verify-mm-insp` §5 (a window of 500 px and not 600, so that the payouts' own read stays out of it whatever comes first; red when the proof is read before it is opened), §9 and §12, `verify-mm-pics` §3, §5 (two) and §12, `verify-mm-cells` §17 (the site's edge holds the record for 60 s and may give it for 120 s more, since #272; it was 30 and 120), `verify-mm-model` §27, §31, §32, §45, §46 and §47. A script that lists every text of the six gates before and now found no other one gone.

THE `verify` SKILL, on the build of the last page commit, with the real answers of 24 Dec 2026, 20:28 UTC, played back by the probe, and a made-up pool:
- **The four addresses with `mm=1`** (`/live/mempool?mm=1`; `&block=3835184`; `&tx=` with the one listed transaction of block 1,200,000; `/live/mempool/tx/<id>?mm=1`) at 1,760×990, 1,440×900 and 390×844: the new page without the rail, one main heading. The block, an unlocked one and one that was just mined are opened with the focus on their heading. Asked for: the block and its weights, or the transaction and the ages of its rings, and nothing else beside the page's own reads. The address stays as it was typed. No sideways scroll, no line in the console.
- **The four without `mm=1`** at the same three sizes: Classic with its rail, three times, and the old transaction page. Laid beside the build of the base: markup, text, title, boxes, requests and console the same, 12 of 12. One thing can differ there from load to load, on the base's build as well (2 of 5 loads): at 390 px Classic with `?tx=` comes to rest at one of two scroll places, 47 px apart.
- `?mm=1&range=7d` at 1,440 and 390 px: a block pressed: `&block=3835184` stands beside the other key, one step. A transaction out of its list: the block's key goes and the step is taken back, and no id stands in the address. Tracked: `in 3,835,184 · 3 of 10 · ~14 min to go`, in the lane and the sheet. Its record asked for: `read from the node`, and the fold-out is there. Escape closes, back leaves the site, forward comes back with nothing open.
- Three blocks one after the other: one step, and one press on back closes. From the site's menu to `/live/mempool`: Classic. `⌘K` with a height: Classic, as before, because its links name no key.
- The hash of a block in the address, and off to `/learn` while it is looked up, with that page's script held back: `/learn` stays in the address when the answer comes, and when the script does. Back before the script has come: the block is open, its height is in the address, and it is still the first step.
- A transaction out of a block's list open, off to `/learn` with its script held back, and back: the same sheet, and nobody was asked about it. The same with one of the pool and with a block.
- The fold-out open in `classic`, `indigo` and `phosphor`, at 1,440 and 390 px: the page's own colours in all three, no line in the console.
- 390×844, a device rated `low`: six of six pictures of the tiers, 0.5 s apart, differ; `streaks: 138 % of one block pending` with `pause`. A tap: they stand, `play`. With reduced motion they stand, and there is no button.
- A block's own transaction by its address: `3 of 60 · 57 more`, and it unlocks at #3,835,243.
- The network cut at 390 px: `the read failed`, with the button to ask again. The phone turned to 844×390: the sheet is still open.
- Every `/api` read answered 501: a transaction says `the read failed`, a block opens with its heading.
- The branch preview, by single reads and without a browser: block 3,835,268 has 123 transactions, and what it weighs has 123 rows and `"locks":[]`. `/live/mempool?mm=1&block=3835268` and `/live/mempool/tx/<id>?mm=1` answer 200.

UNVERIFIED: live data in a browser on the branch preview, a real phone, a screen reader, Firefox and Safari.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -42 (#273)

- **VERIFY.** #273 is merged into `v7` as `5003185` and MATCHES its section 7, but for one thing: `verify-mm-cells` is not steady on two cores (G here). CI was green in both runs. On the preview with live data the words equal L2's own sums at every width, `pause` and `play` work, and no read failed.
- **DECISIONS 1 to 5** stand. The three further reads for a missing time are right. Since #272 the edge holds that record for 60 s and may give it for 120 s more. L2 went through that by hand: the third reading still brings it. Put the new figures into the comment in `reads.ts`.
- **ANSWERS to its notes.** 1: the edge stays as it is. 2 and 3: F here. 4: stays. 5: the button over the note is F, and the two others may be done here if they cost a line each. 6: F.
- **To -40:** notes 5 and 6 are E, note 1 is D. 8, 9, 10 and 11: only if they come by themselves.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-6b, the swap itself.
