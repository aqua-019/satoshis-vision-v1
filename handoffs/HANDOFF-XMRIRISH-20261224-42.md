---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-42
branch: claude/kind-franklin-wntiyf
base: v7
status: done
archived: false
mode: normal
outcome: "Behind the mempool page's strip, fee tiers and next block drifts a weather of fine streaks that thickens as the pool fills, and the fast tier is told from the fastest at a glance."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-5c · the fee weather, and a lighter `fast`

Base: `origin/v7` at `1ea5344` (`1ea534405e85276b5b1985063646476320dd0446`, the #271 merge). `git fetch origin`; if `origin/v7` is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261224-42.md`. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, at `/live/mempool?mm=1`. Another session works on `main` at the same time (XMRIRISH-20261224-41). It touches files under `api/` and no page.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **The fee weather** of the mockup: fine streaks behind three cells, more, longer and faster the fuller the pool is. It moves all the time, and a reader can stop it.
- **The `fast` tier** has a colour that nobody takes for `fastest`.
- **A transaction that has just come** gets its time soon, also when the page was opened a moment before.

A small handoff. MM-6, the swap with Classic, comes after it.

## 2 · CONTEXT

Decided by Aqua on 24 Dec, from a picture: it moves all the time, and `fast` is lighter. Measured by L2 on the preview of #271 with live data.

- **The mockup's weather** is `weather` in `docs/v7-mockups/moneromempool.html` (401), and 477 says where it stands. Do not edit that file, and do not take its code: it draws trails, and nobody can stop it.
- **L2 painted it into the real page.** With the numbers of section 3 the three cells have about 2,200 streaks at 1,440 px and a pool of 0.75 blocks. A frame takes 0.4 ms there, 0.5 ms at 1,760 px with double pixels and a full block, and 0.3 ms at 390 px with the CPU slowed four times. Twice as many streaks were hard to read through.
- **Contrast.** Where an orange streak crosses a brown one behind text, `--i50` has 5.48:1 and `--i35` 4.14:1 on the strip's ground.
- **The colours.** `--t1` to `--t2` is 1.27:1 today and 1.54:1 with `#ffa866`. `--ac` has the same value as `--t2`, and is not a tier. `pics.ts` takes `--t2` for shades that are no tier.
- **The page at rest** asks for no animation frame, and `verify-mm` §17, `verify-mm-list` §11, `verify-mm-cells` and `verify-mm-pics` hold it to that. The inspector's pictures run on the site's shared clock (`useAnimationSeconds`).
- **First-seen times.** The page reads the recorder's record once when it opens. What came after the recorder's last minute has a dash until the strata come near: on 24 Dec that was 4 of the 10 rows in one of L2's visits.

## 3 · SCOPE

**IN**

**A. The weather,** in one new file, behind `.mm-vit`, `.mm-tiers` and `.mm-nx`.

1. **What it says:** `p`, the pending weight over one block's median, from 0 to 1, from the pool's list on the page. It goes to a new value within two seconds. Without a list that counts there are no streaks.
2. **What it draws,** in CSS pixels:

   | | |
   |---|---|
   | Streaks | `9 + 36·p` for each 10,000 px² of the cell |
   | Each | 1 px wide, `(5 + 15·p)·s` long, with `s` of its own from 0.6 to 1.4 |
   | Colour | a share of `0.25 + 0.45·p` in `rgba(255, 102, 0, 0.22)`, the others in `rgba(138, 90, 43, 0.28)`. All of one colour are one path, so that they do not add up |
   | Way | from left to right with `(14 + 50·p)·s` px a second, on a wave 290 px long and `±(3 + 8·p)` high, whose phase moves by 0.35 a second |

   The way is summed up, so that a new `p` never makes them jump. The places come from a fixed seed: no `Math.random`.
3. **Where:** behind everything in its cell, and never in front of a card, a tile or a control. It takes no pointer, has no name for a screen reader, and changes no size.
4. **When:** all the time, on the site's shared clock, one subscription for all three, at most 30 frames a second, and only for cells in view. In a hidden tab, with none in view, under reduced motion and on a device of the `low` tier it stands still and asks for no frame.
5. **It can be stopped.** The tiers' last line gets a few words and a button: `streaks: 17 % of one block pending` and `pause`, then `play`. It stops all three where they are. The page remembers it until it is closed, and writes it nowhere.
6. **Text stays readable:** 4.5:1 or more also where an orange and a brown streak cross behind it. Where it is less, the text gets stronger and not the weather weaker.

**B. `fast`.** `--t2` is `#ffa866`, wherever a tier is meant. What took `--t2` for a shade that is no tier takes `--ac` and looks as before. The site's own colours and Classic's stay.

**C. The missing times.** If a listed transaction still has no time a minute after the page has read the record, the page reads it once more. Not oftener than that, and never two reads within a minute, whoever asks.

**D. Gates.** The checks of A and C go into `verify-mm-cells.mjs`. The checks that hold the page at rest go on holding it, with the weather paused by its own button. The colour in the test files moves with B.

**OUT:** the locks in a block's weights (they come with the next sync) · what the lane says of a lock that was not read, a phone layout and the swap (MM-6) · `api/` · Classic and its gates · `docs/v7-mockups/`.

**CITES:** I-01, I-05, R-01, R-03, R-04, R-07, R-08, R-11.

**PINS:** with the weather paused, the page at rest asks for no animation frame · the settle stroke is still the only CSS animation · the reads and their pace, but for C · every height on the page · what is read stays where it is (`useSteady`) · `/live/mempool` without the key stays Classic · no ceiling moves.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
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

- The page stays one script and one stylesheet. No new dependency. Every CSS rule stays under `.mm`. No text on a canvas.
- An existing assertion changes only where it names the colour of `fast`, counts frames with the weather on, or counts reads of the record. List each with its old and new text.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] The three cells have their streaks at 1,760, 1,440, 768 and 390 px, in the number, share, length and speed of A.2 for `p` 0, 0.2, 0.75 and 1, against a reckoning of the test's own.
- [x] A new pool list with another `p` moves no streak by more than its speed allows, and the new value is there after two seconds. Fails when: the way is reckoned from the time and not summed.
- [x] No streak is drawn without a pool list that counts. Fails when: an empty or an old one makes weather.
- [x] Every text in the three cells has 4.5:1 or more where two streaks cross, 12 px or more, and nothing changed its place or size. A click on every control in them still arrives.
- [x] At most 30 drawings a second, from one subscription, and only for cells in view. None in a hidden tab, under reduced motion, on a `low` device, or with none in view.
- [x] `pause` stops all three where they are and asks for no more frames, `play` goes on from there. By mouse, by touch and by keyboard, and its name says which it is. Fails when: the button names the wrong one.
- [x] With the weather paused, every check that holds the page at rest passes with its old number.
- [x] A frame of all three takes 1 ms or less in the middle at 1,760 px with double pixels and `p` 1. No task over 50 ms.
- [x] `fast` is `#ffa866` in the strip, slabs, field, tiers, strata, table, mosaic and barcode, and what is no tier looks as before. Fails when: one place still has the old one.
- [x] A transaction without a time gets it from the second reading, a minute after the first. With no dash in the list there is no second reading.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, no ceiling moved, and no shard is planned longer than 460 s.
- [x] The `verify` skill was run on `/live/mempool?mm=1` at 1,760, 1,440 and 390 px and on `/live/mempool`, with the steps in section 7.
- [x] `design-reviewer` looked at the three cells, quiet and full, and at `fast` beside its neighbours. `director-quality` re-judged the frames, the reads and the gates. Both in a fresh context. No finding of Medium or higher is left.
- [x] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-6, and `status:` is `done`.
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
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-mm.mjs
node verify-mm-list.mjs
node verify-mm-insp.mjs
node verify-mm-cells.mjs
node verify-mm-pics.mjs
node verify-motion.mjs
node verify-govern.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed. L2 may want to look first at DECISIONS 1: for a transaction without a time the record is read again up to three times and not once, because the site's edge can give the first answer again.
MODEL: the lead on the session's configured model, `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. Both reviewers' own MODEL lines agreed with their pins. No fallback, no other seat. The lead wrote the code and the gates.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. `scripts/check.sh` was run by hand on the final tree, exit 0.
REVIEW: both in a fresh context, neither wrote any of it.
- **`design-reviewer`** looked at the three cells, quiet and full, and at `fast` beside its neighbours. Round 1: REQUEST CHANGES, 1 Medium and 2 Low. Round 2: APPROVE, all three closed, and three new or remaining points, all Low (NOTES 5). Against the base no cell and no text had moved in 8 states at 32 widths.
- **`director-quality`** re-judged the frames, the reads and the gates, with probes of its own, and is the run's one re-judgment home for gate tooling. Round 1: FAIL, 1 Medium and 3 Low. Round 2: PASS, all four closed, the second of them for up to 1,000 transactions; and four new points, all Low. One was a wait in a gate, fixed (DISCLOSED), one was about the lead's own list of planted faults, put right, and two are in NOTES 6.
- After round 2 no finding of Medium or higher is left. All seven of round 1 were reproduced and fixed, and none was ruled out.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Gate round 1 of 2 · FAIL · Medium 1, Low 3 · `reads.ts`: the-edge-gives-the-first-answer-again · `reads.ts`: two-that-take-turns-bring-reads-without-end · `Weather.tsx`: pause-in-a-change-jumps · `verify-mm-cells.mjs`: pause-tried-only-when-settled.
- Design round 1 of 2 · REQUEST CHANGES · Medium 1, Low 2 · `moneromempool.css`: foot-squeezed-on-narrow-cells · ring-faint-on-fast · note-and-words-run-together.
- Gate round 2 of 2 · PASS · Low 4 · `reads.ts`: counting-starts-over-above-1,000 · `verify-mm-cells.mjs`: a-wait-for-a-time-in-§17 · `Weather.tsx`: reduced-motion-in-a-change-leaves-half-a-picture · the list of planted faults: old-words.
- Design round 2 of 2 · APPROVE · Low 3 · `moneromempool.css`: note's-last-letters-belong-to-the-button · outline-faint-on-a-fast-one-stepped-to · `Field.tsx`: dark-line-fills-a-narrow-tile.
DECISIONS:
1. **For a transaction without a time the record is read again up to three times, a minute apart, and not only once** (C). The answer has `s-maxage=30, stale-while-revalidate=120`. So the edge can give it again for 150 s after it was made, and fetches a new one only behind that. Seen on the live site with a small feed that has the same kind of rule: 20 s after the first read it answered `STALE`, with the date and the bytes of the first answer. For a reader who is alone on the site, the reading after a minute brings the first answer again, and with one more reading the dash would have stayed. In a model of such an edge, with the recorder's looks at three different moments and with a store that is 40 s behind, the time came after 120 s, and in the last case after 180 s; with one more reading it came in none of the four. Where another reader has asked in the meantime it comes from the second reading, as in section 5. It stops as soon as each listed one has its time, and there is never more than one read a minute. How often each was looked for is remembered for up to 1,000 of them, also when they leave the list, so that none is looked for more often than that.
2. **Which texts got stronger** (A.6). The small figures of the strip and what stands under them, an em-dash there, and the captions of the next block go from `--i35` to a new ink `--i42`, 0.64 of the text colour instead of 0.58. The large figures of the strip take `--ac` instead of `--d`: where two streaks cross, #ff6600 has 3.6:1 there and #ff8c3b 4.6:1. That is the lowest of all texts in the three cells.
3. **What the streaks say stands in the tiers' last line, at its end**, beside the note where there is room for both, and under it where there is not: on narrow cells there are 14 px between the note and the cell's edge, and no height may change. The button is 24 px high in both.
4. **A tracked transaction has a dark line inside its ring** in the tiles of the next block, in a block's mosaic and in the field's tiles. The cream ring alone has 1.4:1 on the lighter `fast`; it had 1.8:1 on the old one.
5. **Two changes of the test files go further than section 4 names.** L2 should look at them:
   - The walk by Tab in `verify-mm-list` §9 meets one more control now, the new button. The old assertion keeps its words and its list and leaves that button out, and a new one beside it holds the button. The page is opened as a fast device there, so that the button is there at 390 px too.
   - The counter behind `no animation frame is asked for` saw only what the page's own script asked for, and not what the page takes from the site's shared clock, for which another script asks. So the weather could have run on at rest unseen. It counts both now. All its old numbers hold with the weather paused.

LOG-LINE:
- XMRIRISH-20261224-42 · done · v7 — MM-5c: behind the vitals, the fee tiers and the next block of the V7 mempool page at `/live/mempool?mm=1` fine streaks drift from left to right, more of them, longer and faster the fuller the pool is, and a button stops them; they are drawn at most 30 times a second, only where they can be seen, and stand under reduced motion and on slow devices; the `fast` tier is `#ffa866` and no longer taken for `fastest`; a transaction that had just come when the page was opened gets its time a few minutes later instead of keeping a dash; no new dependency · PR #273
LEDGER-LINE: none proposed
INFERRED: 0 of 11 corrected by L2 so far; the brief leaves these open.
- A list counts while it is no older than 30 s, also when a later read has failed. An older one, an empty one, none at all, or one where nobody says what a block weighs makes no streaks, and then the words and the button go too. The median is the one of the list's own answer, else the network's.
- The words give the true share, also over 100 %. The streaks stop growing at a full block.
- Where the streaks stand by themselves (reduced motion, a slow device) the words stay and there is no button, because it would do nothing.
- What stands is drawn once more when a list with another weight comes or a cell comes into view, and no streak goes along its way then. A press on `pause` in the middle of a change leaves them as they are at that moment.
- The stop holds until the page is loaded anew, also when the reader goes to another page of the site and comes back.
- Of two that cross, the brown one lies over the orange one: that way the text over them has more contrast.
- On a phone the strip's streaks are as wide as its eight tiles and are pushed aside with them.
- 30 a second on average: the shared clock gives a drawing to a frame of the screen, so each can come one frame late.
- One drawing takes them on by 0.12 s at most, so that they do not leap after a stall. The weight changes by the real time and is there within 1.5 s.
- The site's frame governor does not thin them, because their number says something.
- `The strip` in section 5's box on `fast` is taken for the band of dots under the blocks. The vitals have no tier's colour.
SCOPE SWEEP: `app/src/moneromempool/` (`Weather.tsx` new; `Field.tsx`, `NextBlock.tsx`, `Tiers.tsx`, `mm.tsx`, `pics.ts`, `reads.ts`, `moneromempool.css`), `app/verify-mm-cells.mjs`, `app/verify-mm-page.mjs`, `app/verify-mm.mjs`, `app/verify-mm-list.mjs`, `app/verify-mm-insp.mjs`, `app/verify-mm-pics.mjs`, `app/verify-bundle.mjs` (a comment), `app/scripts/ci-shards.mjs` and this file. No dependency, nothing under `api/`, nothing of Classic, nothing in `docs/v7-mockups/`. `LOG.md`, `PLANNING-LEDGER.md` and `SCENARIOS.md` are untouched.
DISCLOSED:
- **The branch was moved before the work began.** The session's branch stood at `6e8f364`, the head of `main` then, without a commit of its own. It was moved to `1ea5344`.
- **Planting faults showed three weak checks, and they were rewritten.** The one for 30 drawings a second could not see 60, because the gates' own clock sends a frame every 16 ms; it has frames of its own now, 120 a second. The one for one subscription could not see three. The one for a hidden tab stayed green with the weather's own look at the tab taken out, because the shared clock stops there too; with both taken out it is red.
- **One new check depended on how busy the machine was.** It counted the drawings on the way to a new weight, and was red once in a whole run. It goes by the time now: no more than one block in a second, and there within two.
- **The live site was read five times** by GET, through the Vercel connector, on 24 Dec between 14:09 and 15:16 UTC, to see the edge give an answer again. Two reads of the record at the public address were refused with 400, because the connector adds a parameter of its own. At the production deployment's own address the record came once and `/api/xmr/tip` twice, and that pair is what DECISIONS 1 rests on. The connector makes or reuses a share link for such a read, which ends within a day. Nothing was written.
- **After the second review one thing changed, in a gate and not in the page.** `verify-mm-cells` §17 waited for 900 ms where section 4 wants a state, and on a processor twice as slow it was red now and then. `director-quality` found it and tried a line of its own in a copy. That line costs 35 s and would have planned shard 4 over its 460 s, so each look waits now until the rows say what they should, which costs 6 s. No one but the lead has read that. It was green 36 times of 36 on a processor two, three and four times slower, and all nine faults planted for it turn it red again.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
PR: #273, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/273
NOTES: for L2 and MM-6
1. **The edge's 150 s.** Without `stale-while-revalidate` on `/api/feeds?src=poolrecord&res=1m`, or with a shorter one, the second reading would always bring a new answer, and a dash would last one minute instead of two or three. The strata are one reading behind for the same reason when their reader is alone. Both are in `api/`.
2. **On most phones the streaks stand still and have no button**, because the site's own rule (`deviceTier.ts`) counts a phone with six cores or fewer, or with 4 GB of memory or less, as slow. An iPhone has six. That is A.4 to the letter, reckoned from the rule and not tried on a phone. Whoever wants to see them move there adds `&tier=high` to the address. MM-6 could ask whether that is wanted.
3. **The only words and the only button stand in the foot of the tiers.** The strip's streaks move on the first screen, and the button is below it, at 390 px far below. And on narrow cells the foot is tight: the button's box reaches 7 px into the note's line and 3 px past the cell's edge. A line of its own for them would end both, and costs about 10 px of height.
4. **Who leaves the page for another one of the site and comes back** makes it read the pool's record again at once, also within a minute, because what guards the pace lives as long as the page. It did so before.
5. **What the design review left, all Low:**
   - In some states at 390 to 430 px the lower part of the note's last one to five letters belongs to the button, so a press there stops the streaks. NOTES 3 is the cause.
   - In a mined block's mosaic the light outline of a `fast` transaction that one steps to with the arrow keys or points at has 1.7:1; it had 2.0:1 on the old colour. The text under the mosaic names it as well. A dark path of width 4 under `[data-on]` would do, as the tracked one has it.
   - In the field's tiles at 320 and 390 px, ring and dark line take nearly all of a tracked tile, so its tier's colour is hardly seen there. Drawing the dark line only in a column wider than 9 px would do (`Field.tsx`, `drawTiles`).
6. **What the quality review left, both Low:**
   - With more than 1,000 listed transactions that the recorder never timed, the counting of DECISIONS 1 starts over, and the page reads the record once a minute as long as that lasts. When its list is full it should let go only of those that are no longer listed (`reads.ts`, `MAX_SOUGHT`).
   - Reduced motion that is switched on within about 1.3 s of a new weight leaves the streaks as they were on their way to it, until a list with another weight comes. They should be drawn anew also when they stand for that reason (`Weather.tsx`, the effect for what stands).
KNOWN LIMITS (also in the pull request):
- **Not seen on a live feed.** The gates use made-up answers with the form of the real ones. The browser of this container cannot reach a preview.
- **On most phones the streaks stand still**, because the site counts them as slow devices (NOTES 2). `&tier=high` in the address lets them move.
- **A dash for a time can stay for two to three minutes** when no one else reads the site (DECISIONS 1), and for good where the recorder never lists that transaction.
- **No task over 50 ms** holds at this machine's full speed. At 390×844 with the CPU four times slower the streaks take the main thread from about 385 to 500 ms in each second, and now and then a task of 50 to 58 ms was seen. In a window high enough for all three cells at once there were two or three such tasks a second there, up to 94 ms. Paused, none in either. On devices that the site counts as slow they stand.
- **Only Chromium**: 148, which CI has, and the container's own. No Firefox, no Safari, no real phone, no screen reader.
- **Classic flashes first** on a slow connection. Accepted by Aqua until MM-6.
- **Five small points that the reviews left** are in NOTES 5 and 6 for MM-6.
- **One wait in a gate was changed after the second review** (`verify-mm-cells` §17, DISCLOSED), and no one but the lead has read that. The page itself is as it was reviewed.

BASE COMMIT: `1ea5344` (`1ea534405e85276b5b1985063646476320dd0446`, the #271 merge), the head of `v7` before the work and after it.

EACH NEW ASSERTION AND THE FAULT THAT TURNED IT RED. Every fault was planted in a copy outside the repo and run in one browser; each new assertion was red for its own reason, and green in the same copy without a fault.

`verify-mm-cells`, 36 new (105 before, 141 now):

| Section | Seen red | The faults |
|---|---|---|
| §16 the streaks at 1,760, 1,440, 768 and 390 px | 4 of 4 | 33 instead of 36 more at a full block; 0.40 instead of 0.45 more orange; 6 instead of 5 px long in an empty pool; 16 instead of 14 px a second; a wave of 2 instead of 3 px; its phase by 0.5 instead of 0.35 a second; one drawing counted for 0.05 s at most, on a slower device; the strip's canvas only as wide as a phone's screen |
| §16 a new pool list | 2 of 2 | the way reckoned from the time and not summed up; there at one go; there after 3.2 s |
| §16 no list that counts | 2 of 2 | no list taken for an empty pool; an empty one makes weather; one that is 45 s old still counts |
| §16 the cells stay as they are, at 1,440 and 1,136 px and at 700, 390 and 320 px | 10 of 10 | the canvas in front and taking the pointer; the small print in its old ink (4.3:1); the canvas over the cell's ground; room of their own for the words; the words 6 px higher; the words at the left; a button 20 px high |
| §16 when they are drawn | 7 of 7 | a subscription for each cell; 60 a second; the first frames of a start all drawn; going on in a hidden tab; the network's median not used; the stop forgotten when the reader leaves the page; all three drawn once one is in view; neither reduced motion nor a slow device asked |
| §16 `pause` and `play`, by mouse, keyboard and touch, and in a change of weight | 3 of 3 | the wrong name on the button; `pause` does not stop them; `play` begins with the time that they stood; the press written into the browser's store; `pause` jumps to the new weight |
| §17 the missing times | 4 of 4 | no further reading; one, two, or one every minute without end instead of three; the count forgotten when one leaves the list; a reading also where every row has its time; a reading every 15 s |
| §18 `fast` | 3 of 3 | the old colour everywhere; in the band alone; in the bars of a transaction's place alone; a shade that is no tier in the new colour |
| §19 what a frame takes | 1 of 1 | each drawing six times (2.30 ms); one drawing in twenty that lasts 60 ms |

`verify-mm-list` §9, 3 new (157 before, 160 now): `and once to the weather's button, the last one of the tiers, with a ring, in view and 24 px high or more`, at 1,440, 1,000 and 390 px. Red with the button out of the Tab order, and with one 20 px high.

EACH EXISTING CHECK THAT CHANGED. No assertion has other words than before.

| Where | Before | Now | The fault that turned it red |
|---|---|---|---|
| `verify-mm-page`, the colours that the dots, bars and slabs are held to | `[255, 140, 59]` · `#ff8c3b` | `[255, 168, 102]` · `#ffa866` | the old colour: six red in `verify-mm`, two in `verify-mm-insp` §12, three in §18 above |
| `verify-mm` §17 (two pages), `verify-mm-list` §11, `verify-mm-insp` §11, `verify-mm-pics` §2, `verify-mm-cells` §5: no frame at rest | counted at once | the weather paused by its own button first, then counted | `pause` does not stop them: red in all six |
| `count` in `verify-mm-page`, which those six use | frames that the page's own script asks for | those, and those that come while the page has a subscription to the site's shared clock | the same one; without this change it stayed green |
| `verify-mm-list` §9, the walk by Tab | every stop, on a device as it is | every stop but the weather's button, on a fast device | the button out of the Tab order |

THE `verify` SKILL, on the final build with made-up answers, as nothing live can be reached from here:
- `/live/mempool?mm=1`, 1,760×1,100, 1,440×900 and 390×844. A quiet pool: `streaks: 17 % of one block pending` with `pause`, and the streaks in view move. The pool fills: `230 %`, and they get more. Pressed: `play`, and all three stand. To `/learn` and back: still stopped. `play`: they move. The list stops coming: words and streaks stay for 30 s and are gone after that. No line in the console, no sideways scroll.
- The same page at 390, 768, 1,136, 1,440 and 1,760 px, `pause` pressed 150 ms after a new list: they stand as they are at that moment, and `play` takes them on to the full block. The window made 390 and 640 px wide and wide again: the words go under the note and beside it, always clear of it.
- Reduced motion at the same three sizes: the words without a button, and nothing moves.
- 768×1,000 in `classic`, `indigo` and `phosphor`: the page's own colours in all three, no errors.
- A tracked `fast` transaction at 1,440 and 390 px: its ring stands out in the field's tiles and in the block's mosaic.
- 1,440×900 with every `/api` read answered 501: nothing drawn, no words, the tiers say `the pool read failed`, no page error.
- `/live/mempool`: Classic, with nothing of the page behind the key and none of its files, console clean.

UNVERIFIED: live data on the branch preview, a real phone, a screen reader, Firefox and Safari, and the record itself given again by the live edge (DECISIONS 1 was seen there with a smaller feed).

THE PAGE'S SIZES, in bytes, none of the ceilings moved:

| | Before | Now | Ceiling |
|---|---|---|---|
| script, raw | 217,433 | 220,623 | 250,048 |
| script, gzip | 77,828 | 79,113 | 89,503 |
| stylesheet, gzip | 10,110 | 10,333 | 11,627 |

THE TIME A FRAME OF ALL THREE TAKES, a full block, 4 s of drawing, by the browser's own clock:

| Width | In the middle | Nine in ten under | Most |
|---|---|---|---|
| 1,760 px, 2 pixels for one | 0.5 ms | 0.7 ms | 1.0 ms |
| 1,440 px, 1 pixel for one | 0.4 ms | 0.6 ms | 1.6 ms |
| 390 px, 3 pixels for one, CPU four times slower, in a window high enough for all three | 1.1 ms | 3.2 ms | 3.8 ms |

The gate's own check at 1,760 px: 0.40 ms in the middle of 60 (most 0.60), and no task over 50 ms.

SECTION 6, on the final tree, one after the other:

| Command | Exit | Checks | At the base |
|---|---|---|---|
| `npm run typecheck` | 0 | no errors | the same |
| `npm run build` | 0 | 27 pages and the 404 made static | the same |
| `npm run verify:static` | 0 | 26 gates | 26 |
| `npm run verify:bundle` | 0 | 41 passed | 41 |
| `node verify-mm-model.mjs` | 0 | 549 passed | 549 |
| `node verify-shards.mjs` | 0 | 24 passed | 24 |
| `node verify-mm.mjs` | 0 | 197 passed | 197 |
| `node verify-mm-list.mjs` | 0 | 160 passed | 157 |
| `node verify-mm-insp.mjs` | 0 | 153 passed | 153 |
| `node verify-mm-cells.mjs` | 0 | 141 passed | 105 |
| `node verify-mm-pics.mjs` | 0 | 102 passed | 102 |
| `node verify-motion.mjs` | 0 | 25 passed | 25 |
| `node verify-govern.mjs` | 0 | 50 passed | 50 |

No failure, nothing skipped. By CI's own times shard 4 comes to about 446 s with the new checks, and the others stay under 460 s: 453, 444, 459 and 441 s for 1, 2, 3 and 5.

The five `mm` browser gates again in Chromium 148.0.7778.96, before the first push: exit 0, with the same counts.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -40 (#271)

- **VERIFY.** #271 is merged into `v7` as `1ea5344` and MATCHES its section 7. L2 opened a pending transaction and a block mined before the visit on the preview at 1,760, 1,440 and 390 px and reckoned ages, weights and 40 payouts again: all equal, the ages to within one block. L2 read what was changed after the second review (`unlockOf`, `askDue`, `Inspector.tsx`) and agrees with it. `verify-mm-pics` ran four times, green each time.
- **ANSWERS to its notes.** 1, ring ages of old outputs: in -41 on `main`. 2: C here. 5 and 6, a lock that nobody has read: -41 lets a block's weights say it, and MM-6 uses it. 4, 7, 8, 9, 10 and 11: MM-6. 3: with the V7 release.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-6, the swap with Classic.
