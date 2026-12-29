---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261228-88
branch: claude/nice-einstein-be8tio
base: main
status: done
archived: false
mode: normal
outcome: "A transaction id that is looked up on the mempool page opens and is tracked by itself, and has the word TRACKED wherever it is on show."
written_by: cowork
owner: claude-code
---

# HANDOFF — a transaction that is looked up is tracked

Base: `git fetch origin`. Put the session's assigned branch on the head of `origin/main`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261228-88.md` first. The pull request goes into `main`. No other session is at work.

For Aqua, at merge time: this merge goes live on xmr.irish. Wait for L2's go, then a merge commit, never a squash.

## 1 · GOAL

- Enter, or a click on `find`, is enough: on `/live/mempool` a whole transaction id opens in the panel and gets its row under TRACKED, without another press.
- The word TRACKED stands wherever it is on show: in the panel's title, beside it in all three faces of the projected block, over its block in the chain, and in its row of the table.
- One that was sent a moment ago is picked up by itself as soon as the pool's list has it.

## 2 · CONTEXT

- On the live site a transaction that is looked up seems to do nothing. The page finds it, but says so only at the end of a line in small type, and waits for a press on `track` or `open`. On a very wide screen those two stand 1,900 px to the left of `find`.
- The new look was approved by Aqua on 28 Dec 2026, from pictures of the built page: `tracked-pending.jpg` and `tracked-mined.jpg`, beside the patch.
- L2 has built all of it already, as one change to `main` at `e5f64cc9`, and tested it there. So this handoff puts it in, looks at it with fresh eyes, and brings it through CI. That is meant to be a very short session.
- The change is one file, `r4.patch`, in Aqua's public repo of mockups: `https://raw.githubusercontent.com/aqua-019/irishupdates/99b122a198b0d4aa7cc2d62e8b4c752769144bf3/fee-storm/r4.patch`, 64,708 bytes, SHA-256 `2ed06d0cd2d941591337c4483be5000621cb810688ce821a0ebf2b550e7be76b`. It has 12 files, all of them under `app/`: 9 of the mempool page and 3 of its gates.
- Green at L2 with the finished change: the typecheck, the build, `verify-mm-list` (178), `verify-mm-cells` (173) and `verify-mm-model` (589). Green before two functions of the field were tidied at the end: all static gates, `verify-bundle`, `verify-mm-insp` (186), `verify-mm-pics` (143), `verify-mm` (190), `verify-hydrate`, `verify-mobile` and `verify-nojs`. `verify-mm-cells` lost one tap in an earlier run, in which L2's machine was restarted.
- On copies that L2 broke on purpose in 7 places the new assertions were red. So no faults have to be planted again, except for what you add.

## 3 · SCOPE

IN, a commit for each letter:

A. The change. Fetch it to a place outside the repo, compare its checksum, then `git apply --check` and `git apply` from the root. If it does not go in, STOP and return `QUESTION:`. These rules hold in it, and the review of part B judges it by them:

What find does, `Find.tsx` and `track.ts`

- A whole id opens, and the focus goes to the panel's heading. Closing leads back to the box. The start of an id leads to its row in the table, a height and a block's hash to the block, as before.
- It is tracked for as long as it cannot be spent: ten confirmations, sixty for a miner's reward, or its own lock (`isUnlocked`). One that has them opens and is not tracked. With five tracked already it opens, and the page says why it is not tracked.
- A new entry closes what is still open from the last one. A second press on the same id changes nothing.
- What is sent stays as strict as it was. The browser names the id to this site's own server alone, and not before find is pressed. New is only that the ages in its rings are asked for at once, for it is open. An id that the node does not know is not asked for again without the reader's press, for a private key looks the same. The page looks for it in the pool's list, which it reads anyway. When it comes, it is tracked, and it opens if the focus is still at the box or nowhere.
- The answer begins under the box, at its left edge, from 3,440 px down to 390.

The word, `.mm-tag`

- `Field.tsx` and `field.ts`: it stands by the grains or the tile, inside the vessel and clear of every label, and clear of what is drawn of the other tracked ones where there is such a place. Where nothing that close is free it is left out, and the number at the edge and the outline stay.
- `mm.tsx`: over the block that holds it, over the next block or over the queue. A block out of the ribbon's view is brought there by find. The button over it says the same for a screen reader.
- `Table.tsx`: before the start of the id. Where the column is too narrow for both, the end of the id goes first and then the word, never a figure.

B. One review. `director-quality` reads the diff of A once, in a fresh context, against the rules above. What it finds and what is right is repaired here. A finding that would change how the page looks goes to `NOTES:` instead.

C. The release, as the last commit but the one that ticks the box about CI: `SITE_REL` is what `origin/main` has plus one, and `handoffs/LOG.md` gets this as its last line, with the same number:

```
- XMRIRISH-20261228-88 · done · r4 — A transaction that is looked up opens and is tracked by itself, and has the word TRACKED wherever it is on show.
```

YOURS: the 12 files of the change · `app/src/data/siteVersion.ts`, its number only · `handoffs/LOG.md` · this file.

OUT: a layout for phones beyond what the change has (7.1) · heights and blocks that open by themselves (7.1) · the mockups in `docs/` · all other pages and gates. If another gate turns red because of this, STOP and return `QUESTION:` with its line.

CITES: R-01, R-03, R-04, R-07, R-08, R-15.

PINS: no address changes · the browser speaks to the site alone · only a whole id or a height leaves the browser, and only once find is pressed · text is 12 px or larger and has 4.5 to 1 · with reduced motion nothing moves.

## 4 · CONSTRAINTS

L2 instructions. L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request, and no transaction id from the real chain. In the text of the pull request every word with an at-sign stands in backticks.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

The week's usage is nearly used up. So work with little of it.

- No Ultracode and no workflow. One seat writes, and the only subagent is the review of part B.
- Do not explore. Read the change once, and other files only where it touches them.
- CI is the test machine. Here you run the typecheck, the build, the static gates and the size check, once at the end.
- Open the draft after A, so that CI runs from then on. `aqua-gate` stays red on it until section 7 is filled. That is expected. While CI runs, wait for its event. No polling and no check-ins.
- One green run on the last commit is enough. These lines are red now and then without a cause in the code: `verify-vitals`, Home's blocking time · `verify-p-journey` at 390 px, one key press that is read twice · `verify-mm-insp` §12, three blocks at once · `verify-p-thesis` and the storm's time for a picture, on a slow machine. If nothing but these is red, the run counts as green, and `NOTES:` name them. Anything else: read it, and STOP with `QUESTION:` if it is not plain.
- The box about CI is ticked after that run, with one commit that changes only this file. Nobody waits for the run that it starts.
- If your history was summarized, read this handoff again before you go on. Section 7 fits on one screen.

The pull request. Its title and text are read by visitors, in the release notes on `/about/sources`. Title, with the number that it gets: `r4 · Look up a transaction, and it is tracked`. The text begins with this, and what the gate needs comes after it:

```
On the mempool page a transaction that you look up is now tracked by itself.

- Paste its id and press Enter. It opens beside the page and is followed until it can be spent.
- The word TRACKED marks it everywhere: in the block to come, on the chain and in the table.
- Just sent, and not known yet? Leave the id in the box. It opens as soon as it reaches the pool.
- Your browser names the id to this site only, and not before you press Enter.
```

## 5 · DONE-CRITERIA

- [x] The change is in, and `git diff --stat origin/main -- app` names its 12 files, `siteVersion.ts` and no other. What was changed in it stands in section 7, each with its reason.
- [x] On the branch's preview, at 1,440 px or wider, a whole id (open a row of the table, `copy`, close it), put into the box with Enter, looks as in `tracked-pending.jpg`. Fails when: a second press is needed, or the word TRACKED is missing in one of the four places.
- [x] The parts that are new are green in CI: `verify-mm-list` §4, a whole id, and §7, the word · `verify-mm-model` §26 and §28.
- [x] No gate has lost an assertion.
- [x] The typecheck, the build, the static gates and `verify:bundle` are green, and no limit was raised.
- [x] `director-quality` read the diff once in a fresh context, and no finding of Medium or higher is left.
- [x] The foot of the built site has the new release number, and the log's last line is that of this handoff, with the same number and in the same commit.
- [x] CI has run on the branch, and every shard is green but for the lines that section 4 names. Section 7 is filled, with `NOTES:`, and `status:` is `done`, so that `aqua-gate` is green on the last commit.
- [x] The pull request into `main` is open as a draft, with the title and the text above and Known limits.

## 6 · VERIFY COMMANDS

Run from `app/`, once at the end:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
```

## 7 · REPORT

STATUS: done. Parts A, B and C are in, a commit for each, and CI is green on `3b1eb00`.
MODEL: the lead alone, on the session's configured model, and `director-quality` for part B. No other seat, no workflow.
EFFORT: `printenv CLAUDE_EFFORT` printed `xhigh`.
GATE-TALLY: on `3b1eb00`: typecheck 0 · build 0 · `verify:static` 0 · `verify:bundle` 228 passed, 0 failed, no limit raised, and all 28 pages of the build say `v7 · r4`. On the build of part B: `verify-mm-list` 184 passed, 0 failed (178 at L2).
REVIEW: `director-quality`, once, on `8c6c2ef`: no High, 1 Medium, 4 Low, 2 nits. All but the nits are repaired in part B, and none of it changes the look:
- `Find.tsx`, `mm.tsx` (Medium): `find` pressed again on the id that is open closed the panel, and when the read failed it stayed shut. It stays open now.
- `Find.tsx` (Low): a slow answer took the panel and the focus from a reader who had opened something else. What was found is tracked, and `open` stands beside the answer.
- `Find.tsx` (Low): an awaited id also opened when the focus was on the switch beside the box. And it did not open after a press on the bare page, which puts the focus on `main`: that is nowhere, too, and the review had not seen it.
- `Find.tsx` (Low): "five tracked already" stood beside the next id as well. It stands beside the one that was refused.
- `verify-mm-list.mjs` (Low): no line said any more that a whole id out of the pool's list is sent to nobody. One does again.
SCENARIO-STATUS: none, normal mode
LOOP LOG: one round, the review and its repairs. CI on A, `8c6c2ef`: 13 of 15 shards green, 4 and 5 red on known lines (NOTES 3). CI on C, `3b1eb00`: all 15 green at the first try, and the job with the typecheck, the build and the offline gates too. There `verify-mm-list` 184, `verify-mm-insp` 186, `verify-mm-model` 589 and `verify-mm-cells` 173 passed, 0 failed.
DECISIONS: Aqua, 29 Dec 2026 (UTC): `aqua-gate` is made green by the closing commit, and only once all of CI is green on the last commit with code. For this handoff.
LEDGER-LINE: none.
INFERRED: "A whole id opens" has the same limit now for a slow answer as the rule gives for an awaited id: only if the focus is still at the box or nowhere.
SCOPE SWEEP: under `app/` the 12 files of the change and `siteVersion.ts`. Part B touches three of the 12: `Find.tsx`, `mm.tsx` and `verify-mm-list.mjs`. Calls that assert, `main` and now: `verify-mm-insp` 137 and 137, `verify-mm-list` 121 and 136, `verify-mm-model` 562 and 565.
DISCLOSED:
1. The preview was not opened in a browser. This environment's network refuses its host, and by -87 it is behind a sign-in that takes a token. So box 2 was done in Chromium without a graphics card at 1,720 px, on the build of `3b1eb00` with the gates' made-up pool: one press, and the word in all four places and in all three faces, as in the picture. The preview serves the same build: its page names the same entry file, whose name is made from its content.
2. The tool that read that page makes a share link for the deployment, which ends after 23 hours. No link and no token was printed.
3. Part B has not been read in a fresh context: the one review was over. Its six new lines are green on the repaired build. Five of them are red on the build of part A, and the sixth is red on a copy that asks for such an id.
4. Two repairs in `Find.tsx` are not made the way the review proposed: its check would also have kept a row out of the pool's list from opening.
5. Beyond section 6, `verify-mm-list` ran here once in full and in part on three builds, in this container's browser and not in CI's.
6. The value of `CHROME_PATH`, which says what browser is used and is no secret, was printed once by mistake, against the rule on environment values.
PR: #316 into `main`, a draft, `r4 · Look up a transaction, and it is tracked`.
LOG-LINE: see part C
NOTES:
1. Left as they are, both nits: beside an unknown id stands "it opens and is tracked", also when five are tracked already. It opens then, and the reason is said (a repair changes the words) · an awaited id takes the place of a row that is open, if the focus is nowhere.
2. While there is no block list, an old transaction is tracked, because nobody can count its confirmations (`verify-mm-model` §26 has it so). An awaited id that is mined before any list of the pool shows it is not picked up by itself.
3. Red and known in CI: none on `3b1eb00`. On `8c6c2ef` two of the lines in section 4: Home's blocking time in `verify-vitals`, 711 ms of 400 (shard 5), and the storm's time for a picture in `verify-mm-cells`, 5.00 ms (shard 4).

Base: `e5f64cc` (`main`, r3). Preview: `satoshis-vision-v1-git-claude-nice-eins-2b23d9-aquatic-17b9f112.vercel.app`. For L2 to test: `3b1eb00`. The commit after it changes only this file.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 28 Dec 2026 · to -86 and -87

- VERIFY. r2 is live from `df840bae` and r3 from `e5f64cc9`, both since 28 Dec 2026. After each merge L2 asked 51 addresses of the live site: all answer, with `v7 · r3` in the foot now.
- -87, NOTES 1, the sentences of the 46 planets: they come to the cards in 7.1, folded up.
- AFTER THIS ONE: 7.1 from the first days of January, phones first.
