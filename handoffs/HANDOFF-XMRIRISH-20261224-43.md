---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-43
branch: claude/kind-einstein-k505ij
base: v7
status: in_progress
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

- [ ] The first new commit is one merge commit with the parents `5003185` and `7b0c88b`, and 14 paths differ in it from `5003185`. `api/` equals `main`'s at `7b0c88b` byte for byte, then and at the end. Fails when: it was squashed or rebased.
- [ ] Each address of B.1 opens what it names, at 1,440 and 390 px, with both keys at once, with a malformed one, with a height that is not mined yet and with an id that no node knows. Fails when: a malformed `tx` keeps the block closed.
- [ ] The address holds the opened block and no other thing the page opened. After opening ten transactions from the table, the lane, find and a block's list, no id stands in the address or the history. Other keys are still there.
- [ ] Back closes an opened block, once, after one block and after three. Closing with the button, with Escape or by opening something else leaves no step that changes nothing.
- [ ] Without `mm=1`, `/live/mempool`, `/live/mempool?block=`, `/live/mempool?tx=` and `/live/mempool/tx/<id>` are as at the base, and their own gates pass unedited.
- [ ] The fold-out has every field of C.2, equal to the answer, for an ordinary one, a miner's own with 750 outputs, one with 139 inputs, and one from before RingCT. It sends nothing. Closed, it has made none of its content.
- [ ] No word in it calls a key image a sender, a key a recipient or a member the real one, and for the old one nothing says `hidden`.
- [ ] The ages of an old transaction are shown in the picture and in the fold-out, and a member from block 219,873 is within 1 % of 4,482 days on 24 Dec 2026. One from after 1,009,827 has the same age as before.
- [ ] With made-up `locks` a transaction with a lock, one without and one with `null` are right in the lane and in the sheet, in the same words, before and after ten confirmations. Fails when: `unlocked` stands where nobody read the lock.
- [ ] A tracked one that is mined causes at most one read of its block's weights and no read of its id. Fails when: the id is in any request.
- [ ] The streaks move on a device rated `low`, at 360, 390 and 430 px, with the button. Under reduced motion they stand, complete and without it. There words, note and button do not overlap, and a press on each arrives.
- [ ] `verify-mm-cells` is green five times of five on two processor cores, every old assertion is still in it, and no shard is planned longer than 460 s.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, and no ceiling moved.
- [ ] The `verify` skill was run on the four addresses with `mm=1` and on the four without, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` looked at the fold-out, the lane and the tiers' last line at 390 px. `director-quality` re-judged the addresses, the history, the reads and the locks. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-6b, and `status:` is `done`.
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

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LOG-LINE:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
NOTES:

Also give: the base and the merge commit · each new assertion with the probe that failed it · each changed one with its old and new text · the page's three sizes before and after · for MM-6b, a list of what still asks for `mm=1`, and of every file, gate and link that only Classic needs.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -42 (#273)

- **VERIFY.** #273 is merged into `v7` as `5003185` and MATCHES its section 7, but for one thing: `verify-mm-cells` is not steady on two cores (G here). CI was green in both runs. On the preview with live data the words equal L2's own sums at every width, `pause` and `play` work, and no read failed.
- **DECISIONS 1 to 5** stand. The three further reads for a missing time are right. Since #272 the edge holds that record for 60 s and may give it for 120 s more. L2 went through that by hand: the third reading still brings it. Put the new figures into the comment in `reads.ts`.
- **ANSWERS to its notes.** 1: the edge stays as it is. 2 and 3: F here. 4: stays. 5: the button over the note is F, and the two others may be done here if they cost a line each. 6: F.
- **To -40:** notes 5 and 6 are E, note 1 is D. 8, 9, 10 and 11: only if they come by themselves.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-6b, the swap itself.
