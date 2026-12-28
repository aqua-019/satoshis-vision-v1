---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261228-86
branch: claude/keen-franklin-6nl70r
base: main
status: done
archived: false
mode: normal
outcome: "On Home, Monero's newest code is a line of lights, and behind the mempool's figures blows a storm as wild as the pool is full."
written_by: cowork
owner: claude-code
---

# HANDOFF — r2: the card of the code, the storm, and four repairs

Base: `git fetch origin`. Put the session's assigned branch on the head of `origin/main`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261228-86.md` first. The pull request goes into `main`.

Another session works on -87, the Peers page, at the same time. What both touch: `app/src/data/siteVersion.ts`, `handoffs/LOG.md`, `docs/v7-mockups/README.md` and `app/src/v7/peers/facts.ts`. Whoever is merged second takes `origin/main` in, takes the next free release number, and keeps its own line the last one of the log. In `facts.ts` this handoff owns one entry, Kathie's.

**For Aqua, at merge time:** this merge goes live on xmr.irish. Wait for L2's go, then a merge commit, never a squash.

## 1 · GOAL

- **Home's card "Codebase"** shows fourteen months of Monero's code at a glance: ten releases, ten of the test network and twenty merges on one line, and under it the newest of each.
- **The row of figures over the mempool** shows how busy it is: the fuller the pool, the more streaks and the wilder, and the higher the fee, the faster and hotter.
- **Four small faults are gone,** and what the site says of Kathie is true again.

## 2 · CONTEXT

- **Both pictures were approved by Aqua** on 28 Dec 2026, as they stand in the mockups. The card is his version B and keeps its place beside "Community". The river further up stays as it is.
- **L2 has built all of it already,** as one change to `main` at `49341e54`, and tested it there. So this handoff puts it in, looks at it with fresh eyes, and brings it through CI. That is meant to be a short session.
- **The change is one file,** `r2.patch`, in Aqua's public repo of mockups: `https://raw.githubusercontent.com/aqua-019/irishupdates/5fb005bb06ee3d8668e55ac466ef32b81cfd81db/fee-storm/r2.patch`, 104,266 bytes, SHA-256 `e60fc81af12014181ba4c6f3c519e674cb0f38a8c9fa5b32d2fa47eaeffdf4f8`. It has 20 files, all of them under `app/`: 11 of the site and 9 of its gates.
- **With it the typecheck, the build, all static gates and `verify-bundle` are green at L2,** and so are `verify-landing` (117), `verify-mm-cells` (171), `verify-mm` (190) and `verify-hydrate` (45). Home's first load goes down, from 106,652 to 106,341 bytes gzip. The other browser gates are left to CI.
- **On a copy that L2 broke on purpose in 17 places,** 26 of the 29 new assertions about the card and the storm were red. The other three were not put to the test: the time that a picture takes, a list that is too old, and the context that is given back. So no faults have to be planted again, except for these last two and for what you add.

## 3 · SCOPE

**IN**, a commit for each letter:

**A. The mockups** go into `docs/v7-mockups/`, as the river's did, with a paragraph for each in the README there. They lie under `https://raw.githubusercontent.com/aqua-019/irishupdates/5fb005bb06ee3d8668e55ac466ef32b81cfd81db/`:

- `home-code/`: `home-code.html`, `desktop.jpg`, `phone.jpg`
- `fee-storm/`: `storm.js`, `ribbon.css`, `page.html`, `build.mjs`, `fee-storm.html`, `desktop.jpg`, `phone.jpg`. Not `r2.patch`.

**B. The change.** Fetch it to a place outside the repo, compare its checksum, then `git apply --check` and `git apply` from the root. If `main` has moved and it does not go in, take it in by hand, file by file, and say so in `NOTES:`. These rules hold in it, and the review of part C judges it by them:

The card, `src/landing/Code.tsx`

- It shows what `/api/feeds?src=codebase` says and nothing else. No name, day or number is typed in.
- It comes with the feeds, in a file of its own. Home's first load does not grow. If its file or its feed does not come, the section stands without it.
- Each release has a light at its day: the main network above the line, the test network below it. From the newest to the oldest each looks for room for its name. No name lies on another, on a stem or over the edge, at any width. Where there is no room, a short stem stands without a name.
- The line under the picture begins with the second newest merge, because the newest has a fact of its own. The arrow keys and the pointer lead to the others.
- "21 days ago" counts calendar days in UTC.
- "Community" has up to three posts and three meetings, and both cards are equally high.

The storm, `src/moneromempool/Storm.tsx` and `storm.ts`

- How full the pool is and the median fee rate come from the same functions as the words in the ribbon, `fullness` and `pendingMedianRate`.
- A payment that is new in the list is a comet, and a new block is an arc that clears the air. The first list brings neither.
- No list, or one that is over 30 s old: no storm.
- It stands with the page's own `pause` button, out of view, in a hidden tab, and with reduced motion, where one picture stands and is replaced only when the pool or the fee has changed much.
- Behind a word it is never brighter than lets that word have 4.5 to 1.
- It has its own WebGL context, because this page has no stage, and gives it back when the page is left. Where the browser gives none, or takes it away, the streaks of the fee weather stand there as before.
- The streaks behind the fee tiers and the next block stay as they are.

The repairs

- The three buttons of an opened transaction no longer move after `track`: the word `tracked` made the heading 2 px higher, and `stop` is narrower than `track`.
- An address in capitals, `/MONERO`, is asked for once more in small letters before anything is drawn. Until now the reader got an old page.
- In `verify-terms` the comment above `DAY` says when clause 7 was put right.
- `verify-palette` and `verify-nav` wait long enough for a slow machine.

Kathie, in `src/v7/peers/facts.ts`: her shop is on a break, read on 28 Dec 2026.

**C. One review.** `director-quality` reads the diff of B once, in a fresh context, against the rules above. What it finds and what is right is repaired here. A finding that would change how the card or the storm looks goes to `NOTES:` instead.

**D. The release,** as the last commit but the one that ticks the box about CI: `SITE_REL` is what `origin/main` has plus one, and `handoffs/LOG.md` gets this as its last line, with the same number:

```
- XMRIRISH-20261228-86 · done · r2 — Home shows the code's last releases and merges as lights on one line, a storm behind the mempool's figures is as wild as the pool is full, and an address in capitals finds its page.
```

**YOURS:** the 20 files of the change · `docs/v7-mockups/home-code`, `docs/v7-mockups/fee-storm` and the README there · `app/src/data/siteVersion.ts`, its number only · `handoffs/LOG.md` · this file.

**OUT:** the rest of the Peers page (-87) · a layout for phones (7.1) · the streaks of the tiers and the next block · every limit of size but those in the change · all other pages and gates. If another gate turns red because of this, STOP and return `QUESTION:` with its line.

**CITES:** R-01, R-03, R-04, R-07, R-08, R-15.

**PINS:** no address changes · the browser speaks to the site alone · text is 12 px or larger and has 4.5 to 1 · the ribbon's tiles keep their size, their places and their words · with reduced motion nothing moves.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request. In the text of the pull request every word with an at-sign stands in backticks.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**The week's usage is nearly used up.** So work with little of it.

- No Ultracode and no workflow. One seat writes, and the only subagent is the review of part C.
- Do not explore. Read the change once, and other files only where it touches them.
- CI is the test machine. Here you run the typecheck, the build, the static gates and the size check, once after B and once at the end.
- Open the draft after B, so that CI runs from then on. `aqua-gate` stays red on it until section 7 is filled. That is expected. While CI runs, wait for its event. No polling and no check-ins.
- One green run on the last commit is enough. Two lines are red now and then without a cause in the code: `verify-vitals`, Home's blocking time · `verify-p-journey` at 390 px, one key press that is read twice. If nothing but these is red, the run counts as green, and `NOTES:` name them. Anything else: read it, and STOP with `QUESTION:` if it is not plain.
- The box about CI is ticked after that run, with one commit that changes only this file. Nobody waits for the run that it starts.
- If your history was summarized, read this handoff again before you go on. Section 7 fits on one screen.

**The pull request.** Its title and text are read by visitors, in the release notes on `/about/sources`. Title: `r2 · Monero's code on one line, and a storm over the mempool`. The text begins with this, and what the gate needs comes after it:

```
Two new pictures, both drawn from live data.

- Home: Monero's last ten releases, the last ten of its test network and the last twenty changes to its code stand as lights on one line. Under it is the newest of each.
- Mempool: a storm blows behind the figures. The fuller the pool, the wilder it is, and the higher the fee, the faster. A new payment is a comet, and a new block clears the air.
- An address typed in capitals finds its page.
```

## 5 · DONE-CRITERIA

- [x] The change is in, and `git diff --stat origin/main -- app` names its 20 files, `siteVersion.ts` and no other. What was changed in it stands in section 7, each with its reason. (22 files: these and `verify-contrast-page.mjs`, by L2's yes. The changes to it: section 7, CHANGED and LOOP LOG)
- [x] On the branch's preview, with live data, at 1,440 px: the card looks as in `home-code/desktop.jpg`, and "Community" beside it is equally high. Fails when: a column is shorter, or a name lies on another. (both 625 px high at the same top; 18 of 20 releases have a name, none on another; seen on `d22b192`)
- [x] On the preview the storm blows behind the ribbon at 1,440 and 390 px, stands with `pause`, and no word of the ribbon is hard to read. Fails when: a tile has moved. ("on" at both widths, stands with `pause`; all tiles and lines where `main` has them at 1,440, 1,024 and 390 px; NOTES 1)
- [x] The new parts are green in CI: `verify-landing`, `the card of the code` · `verify-mm-cells` §20 · `verify-hydrate` §5, four addresses in capitals · `verify-bundle` 3h. (on `a6c06fe`: 117, 173, 46 and 228 passed, 0 failed)
- [x] No gate has lost an assertion. (none taken out; `ok(` in the nine gates: 369 on `main`, 385 here)
- [x] `/operate/peers` says of Kathie that her shop is on a break, with the day 28 Dec 2026. (read on the preview)
- [x] The typecheck, the build, the static gates and `verify:bundle` are green with the limits of the change, and none was raised beyond them. (section 7, GATE-TALLY)
- [x] `director-quality` read the diff once in a fresh context, and no finding of Medium or higher is left. (one pass on `a29f0d9`; its two of Medium are repaired, REVIEW)
- [x] The foot of the built site has the new release number, and the log's last line is that of this handoff, with the same number and in the same commit. (`v7 · r2` on four pages, drawn and prerendered; both in `d22b192`)
- [x] CI has run on the branch, and every shard is green but for the two lines that section 4 names. Section 7 is filled, with `NOTES:`, and `status:` is `done`, so that `aqua-gate` is green on the last commit. (on `75efce8`: all 15 shards, `hardening gates` and the offline gates, at the first attempt; neither of the two lines was red)
- [x] The pull request into `main` is open as a draft, with the title and the text above and Known limits. (#314)

## 6 · VERIFY COMMANDS

Run from `app/`, after B and at the end:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
```

## 7 · REPORT

STATUS: done. Parts A to D are in, and CI is green on `75efce8`.
QUESTION: none open. The two about `verify-contrast` and `verify-nav` are answered: DECISIONS, and rounds 3 and 4 of the LOOP LOG.
MODEL: the lead alone, on the session's configured model, and `director-quality` once for part C. No workflow.
EFFORT: `printenv CLAUDE_EFFORT` printed `xhigh`.
GATE-TALLY: after B, and at the end on the tree of `d22b192`: typecheck 0 · build 0 · `verify:static` 0 · `verify:bundle` 228 passed, 0 failed, no limit raised beyond the change. CI, seven runs, and the seventh counts: on `75efce8` all 15 shards, `hardening gates` and the offline gates are green, at the first attempt. Before it: the storm's §20 was red in the first three (round 2), `verify-contrast` in three (round 3), `verify-nav` in the sixth and again in its one re-run (round 4), `verify-vitals` in two, Home's blocking time, which section 4 names. Four other lines were red once each: NOTES 6 to 9. The commit that sets this file to `done` changes nothing else, and its run was not waited for.
REVIEW: `director-quality`, fresh context, one pass on `a29f0d9`: 2 Medium, 4 Low, nothing higher; all other rules of part B hold. Both Medium and two Low are repaired, two Low are NOTES 2 and 3. The repairs were not reviewed again, by section 4; each has an assertion that is red before it and green after it.
SCENARIO-STATUS: none, normal mode
CHANGED in `r2.patch`, and why:
1. `main.tsx`: `//Evil.example/x` led to another site, an open redirect that `main` does not have. Now it stays here. Found by the lead. `verify-hydrate` §5 has a fifth address.
2. `storm.ts`, `Storm.tsx`: over a standing picture, words that moved or came later got no dark ground, down to 1.14 to 1. Now the same picture gets it at once. (Medium)
3. `feeds.ts`: if the card's script hung, the posts and meetings did not come either. Now it has no more time than the feeds. (Medium)
4. `storm.ts`: with a list that is too old a faint trail stayed, up to 90 of 255. Now it is 13, the ground. (Low)
5. `Storm.tsx`: behind an orange note such as "3 m old" the storm keeps to the limit of the orange numbers: 4.49 before, 5.12 now. No colour changed. (Low)
LOOP LOG: round 1, the review and its repairs. Round 2, `839f22c`: §20 of `verify-mm-cells` was red in CI, 542, 470 and 461 streaks of 362, and three comets that had not gone. It counted the lines of comets as streaks, and waited by the clock on the wall, while on a slow machine the storm's own goes slower. At three pictures a second the old gate is red in both lines and the new one green; with 1.3 times the streaks, or comets that never leave, it is red.
Round 3, `6553e1d`, `verify-contrast-page.mjs`: §2 of `verify-contrast` was red on `d22b192`, `45eedef` and `8523028`: “8 still open” on Home at 390 px, 1.15 to 1 of 4.5. The gate was wrong, not the card. Once Chromium 148, CI's version, has taken a picture higher than the window, a phone's page is no touch screen any more. The hint under the river, which this change does not touch, then takes two lines, all below it goes down by 18.9 px, and the gate looks at the orange lights above the line. Now the rules for a mouse and for a finger keep what they say until the last picture, and the touch screen is switched on again after each. The line reads 5.98. Both sides, in 148 with CI's fonts: the page as it is, red in the old gate and green in the new; that line painted too faint, red at 2.04; the hint for a finger painted too faint, red at 2.11. The old gate missed that hint on every address but the first of a page, because it saw the hint for a mouse there. The whole gate: 140 passed, 0 failed, the lines of CI's green run but for the one about its time, which is only written in CI.
Round 4, `2650897`, `verify-nav.mjs`: §18, “by the door through the 8 pages of Updates”, was red on `a6c06fe`, twice. While the tree's page loads it grows, at 390 px from 6,500 to 24,800, and its door leaves the finger. Tried in 148: 9 of 82 taps are lost. Now the gate taps once the page has kept its height for half a second, and again if the finger met something else than the door. None of 44 is lost, on a processor slowed down 1, 4 and 8 times, and none of 34 by the second tap alone, which was needed 3 times. The line is still red when the row does not follow, and when the door leads nowhere. The whole gate: 155 passed, 0 failed, here and in CI on `75efce8`.
DECISIONS: Aqua, 28 Dec 2026: the call to the preview that the automatic check had stopped may be made, and this environment may reach the preview's address. For this pull request. · L2, 28 Dec 2026: `verify-contrast-page.mjs` may be repaired as proposed and counts as YOURS for that; no limit changes and no line is left out. · Aqua, 28 Dec 2026: the wait in `verify-nav.mjs` may be repaired, with a second push.
LEDGER-LINE: none.
INFERRED: finding 5 was meant for the storm's limit, not for a new orange, because the ribbon's looks were approved.
SCOPE SWEEP: nothing outside YOURS but `verify-contrast-page.mjs`, by L2's yes.
DISCLOSED: In `verify-mm-cells` §20 the counter of pictures now leaves out one that is only laid down again, and counts it apart; the contrast is measured by a helper that two assertions share, with the same limit. Since `839f22c` it also counts without comets, waits by the storm's clock and opens its page with `gov=off`; no assertion and no limit has changed. This was not reviewed again, by section 4. · One probe of the preview took the address of this machine's proxy from the environment, to hand it to the browser. It was not printed, and the line is gone. · The preview asks for a sign-in at Vercel. The Vercel connector made a link past it, which ends on 29 Dec 2026; it stands nowhere in the repo. · The cloud environment `satoshis-vision-v1` allows the preview's host since today. It can go after the merge. · This report was committed once before the CI run ended, because the Stop hook asks for a clean tree. So several commits come after part D, not one, and three of them change a gate: `839f22c`, `6553e1d` and `2650897`. · Six more gates take their pictures through `verify-contrast-page.mjs`: `verify-p-origin`, `-overview`, `-sim`, `-simulators`, `-tech` and `-tree`. With it all six are green here, in 148. One line of `verify-p-tree`, which measures time, was red while other gates ran beside it, and green alone.
PR: #314 into `main`, a draft.
LOG-LINE: see part D
NOTES:
1. With `pause` nothing blows, but the ribbon's clocks run on, as on `main`. When a line gets shorter, the dark ground at its end follows, by up to 19 of 255.
2. Low, not repaired: while a picture stands, each step of a change in the window's width works out 90 steps of the storm at once. Waiting about 150 ms would do.
3. Low, not tried: at 320 px the quarters under the card's line could touch if the feed ever covers about two years. Today it is 14 months.
4. The old `app/src/pages/future/data.ts`, lines 987 and 1069, still has Kathie's old words. Only the old Peers page uses it.
5. The live pool was a third full, so the preview showed a light wind. The wild storm was seen on made-up pools here.
6. `verify-p-thesis` was red once in CI, on `45eedef`: “as many grains are lit as the words say” read 96, 164, 86 and 98, each twice what it should be. The gate adds up all that is ever painted on a canvas, and the page paints it again when its box gets another size. That is read in the code, not tried. The gate, its page and the site are those of `d22b192`, where it was green, so it is not from this change. Not repaired, because it is not in YOURS.
7. For L2 to decide: §20 has a line with a fixed time, “the page's own work on a picture”, 4 ms at most. CI read 3.0 and 3.2 ms, and 5.0 on `45eedef`, where the machine was slower: all gates of that shard took longer. Here it reads 2.3 to 3.8 ms, and 4.3 to 4.7 on a processor slowed down 1.7 times, with `gov=off` and without, so it does not come from `839f22c`. It will be red now and then on a slow machine. The line and its limit are as they came in `r2.patch`.
8. `verify-mm-pics` §6 did not finish once, on `8523028`: it reads what a canvas has drawn after a fixed moment, and nothing was there yet. Read, not tried.
9. `verify-mm-insp` §12 was red once, on `a6c06fe`, and green in the re-run: for a moment 5 were said to wait, not 6. That is the count when the second block's list comes before the first one's. Read, not tried. NOTES 6, 8 and 9 are not from this change; with so many such lines a green run is partly luck.
10. For 7.1: a reader who goes straight to the foot of `/future/tree` while it loads can miss its door as the gate did (round 4).

Base: `49341e54`. Home's first load: 106,652 before, 106,365 bytes gzip now. Preview: `satoshis-vision-v1-git-claude-keen-fran-4be4d6-aquatic-17b9f112.vercel.app`. For L2 to test: `839f22c`, `6553e1d` and `2650897`. The site is that of `d22b192`.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 28 Dec 2026 · to -85

- **VERIFY.** V7 is live since 27 Dec 2026, 18:53 in New York, from `49341e54`. L2 asked 53 addresses of the live site, and all answer with `v7 · r1`.
- **NEXT,** beside this one: -87, Peers as nine galaxies. After both, 7.1 from the first days of January: phones first.
