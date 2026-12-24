---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261224-42
branch: claude/kind-franklin-wntiyf
base: v7
status: in_progress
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

- [ ] The three cells have their streaks at 1,760, 1,440, 768 and 390 px, in the number, share, length and speed of A.2 for `p` 0, 0.2, 0.75 and 1, against a reckoning of the test's own.
- [ ] A new pool list with another `p` moves no streak by more than its speed allows, and the new value is there after two seconds. Fails when: the way is reckoned from the time and not summed.
- [ ] No streak is drawn without a pool list that counts. Fails when: an empty or an old one makes weather.
- [ ] Every text in the three cells has 4.5:1 or more where two streaks cross, 12 px or more, and nothing changed its place or size. A click on every control in them still arrives.
- [ ] At most 30 drawings a second, from one subscription, and only for cells in view. None in a hidden tab, under reduced motion, on a `low` device, or with none in view.
- [ ] `pause` stops all three where they are and asks for no more frames, `play` goes on from there. By mouse, by touch and by keyboard, and its name says which it is. Fails when: the button names the wrong one.
- [ ] With the weather paused, every check that holds the page at rest passes with its old number.
- [ ] A frame of all three takes 1 ms or less in the middle at 1,760 px with double pixels and `p` 1. No task over 50 ms.
- [ ] `fast` is `#ffa866` in the strip, slabs, field, tiers, strata, table, mosaic and barcode, and what is no tier looks as before. Fails when: one place still has the old one.
- [ ] A transaction without a time gets it from the second reading, a minute after the first. With no dash in the list there is no second reading.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, no ceiling moved, and no shard is planned longer than 460 s.
- [ ] The `verify` skill was run on `/live/mempool?mm=1` at 1,760, 1,440 and 390 px and on `/live/mempool`, with the steps in section 7.
- [ ] `design-reviewer` looked at the three cells, quiet and full, and at `fast` beside its neighbours. `director-quality` re-judged the frames, the reads and the gates. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-6, and `status:` is `done`.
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

Also give: the base commit · each new assertion with the probe that failed it · each changed one with its old and new text · the page's three sizes before and after · the time a frame takes, at three widths.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -40 (#271)

- **VERIFY.** #271 is merged into `v7` as `1ea5344` and MATCHES its section 7. L2 opened a pending transaction and a block mined before the visit on the preview at 1,760, 1,440 and 390 px and reckoned ages, weights and 40 payouts again: all equal, the ages to within one block. L2 read what was changed after the second review (`unlockOf`, `askDue`, `Inspector.tsx`) and agrees with it. `verify-mm-pics` ran four times, green each time.
- **ANSWERS to its notes.** 1, ring ages of old outputs: in -41 on `main`. 2: C here. 5 and 6, a lock that nobody has read: -41 lets a block's weights say it, and MM-6 uses it. 4, 7, 8, 9, 10 and 11: MM-6. 3: with the V7 release.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-6, the swap with Classic.
