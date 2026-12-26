---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-47
branch: claude/magical-thompson-5mwk8y
base: v7
status: done
archived: false
mode: normal
outcome: "`/future` opens with the new Updates page: what is known about the upgrade, how it came to that, what is decided and what would change, each fact with its source, in the static HTML and then current from the site's own server, and no page names a month for the fork."
written_by: cowork
owner: claude-code
---

# HANDOFF — U-1 · the Updates page, first half, and its facts

Base: `origin/v7` at `b85b680` (`b85b680e6cfe11e8badce679fba05eb7308bd9ce`, the #276 merge). `git fetch origin`; if it is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-47.md` first. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, until V7 is released. Another session works on `main` at the same time, under `api/` only.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Whoever opens `/future` knows in a minute where the upgrade stands,** and can follow each fact to its source.
- **The page is whole without a script and without an answer from the server.** Then it says as of when.
- **Nobody is told a month for the fork.** Nobody has set one.

The second half is U-2, handoff -48: the curves, the work with its people, who is ready, what is funded, the live wire, what happens next, and the menu.

## 2 · CONTEXT

Decided by Aqua: `docs/v7-mockups/updates.html` is final. The page keeps the address `/future`. The roadmap rail and the Outlook stay under it, with one row of links; the other old cards go. FCMP++ reads "no date set" (R-10). On 25 Dec he approved the folding of facts described in C.6. A phone layout stays with 7.1.

- **The facts** are `data/updates.json` in the public repository `aqua-019/irishupdates`, at commit `b01f35e46792926103f2bb88a18fa5bf8e2dd953`: 79,055 bytes, 20,038 gzipped. Its `README.md` says what each key holds, and `SHAPE` in `scripts/check-core.mjs` gives the shape. A daily task rewrites it. The mockup's own `DATA` is of 12 Dec and only shows the look.
- **The server's side** is handoff -46, in work on `main`: `/api/feeds?src=upgrade` gives `{ source, status, facts, file, github, news }`. `status` is `live` or `unavailable`, `facts` is that file, checked. `v7` does not have it yet and answers 400. The page takes that as unavailable. L2 brings it over with -48.
- **`main` to `v7`.** L2 tried the merge of `568163b` on a copy: 13 paths, no conflict, and typecheck, build, `verify:static`, `verify:bundle` and the 18 API gates are green on it.
- **The mempool page is the pattern** for a page of its own style: one chunk and one stylesheet under one root class, linked in the head of its own static file by `scripts/prerender.mjs`, which now expects exactly one such page.
- **The mockup,** measured at 1,440 px: the wrap is 1,360 px wide at most with 16 px at its sides; the hero has two columns, 1.05 to 1; `Where it stands` is 208 px high, the dates 852 px. From 1,180 px on, the sections below stand 924 px wide beside a 372 px column, which is the live wire's.
- **Fonts.** The site has one italic of Newsreader, weight 400. The mockup asks for 500.
- **What leans on the old page:** `verify-future`, whose 18 parts are mostly about the old cards; `verify-discrete` (part 5), `verify-motion` (the card that grows into its window), `verify-hydrate`, `verify-nojs`, `verify-nav`, `verify-shell`, `verify-pageshell`, `verify-feedcache`, `verify-perf`, `verify-protocol`, `verify-tor`, `verify-bundle` (115,250 bytes for `/future`). `EcoPopup`, `V6Modal`, `ProtocolDetail` and `repoPulse` serve other pages too.
- **`verify-future` part 18 demands a month:** it reads `Mar 2027` from the FCMP++ entry of `future/data.ts` and wants it on three surfaces at least.
- **Texts that today's facts contradict,** beside the months: `future/data.ts` says that FCMP++ comes without new addresses, that Carrot rides the same fork and is merging for it, and that Jamtis ships with v18. The rail says `FCMP++ + Carrot` for v17 and `Seraphis + Jamtis` for v18.

## 3 · SCOPE

**IN**

**A. First, by itself.**

1. `git merge --no-ff 568163b668385daec221639af7fdd9bb8ca67593`. `SITE_PR` and LOG are taken as `main` has them.
2. `locksOf` in `app/src/moneromempool/track.ts` takes any whole number above 0 as a lock, also past 2^53. The server names those now. The case `2 ** 64` in `verify-mm-model.mjs` moves from the refused ones to the taken ones.

**B. The facts on the page.**

1. The file of the commit above lies in the repo as it is, as the **snapshot**, with its commit named. It is a chunk of its own that only this page loads. The static HTML and the first render come from it.
2. Once the page stands, it asks `/api/feeds?src=upgrade` once, and again every 15 minutes while it is in view. A `live` answer whose `facts.checkedAt` is newer than what stands replaces all of it at once. Anything else changes nothing.
3. The page says `Last check` with day and time in UTC. When that is over 36 hours old it says so, in the mockup's words. `Late` is worked out in the browser and is not in the static HTML.
4. Text from the facts is only ever text. A link is one only when it begins with `https://`, and opens in a new tab with `noopener noreferrer`.

**C. The page,** in the mockup's look and order. All type is 12 px or larger.

1. **The strip** with the page's sections and the late mark. It names only sections that are there. The site's own bar and menu stay as on every page.
2. **The top:** headline, `Fork date` with `fork.label` and one line, the four captions, and the moving model with its four stages, its bar against the 128-bit line, `Pause` and `What is the moving dot?`. The bar's figures come from `strength`. The mark `MODEL` and its sentence stay. The model's labels are HTML and not text on a canvas. It stands still under reduced motion, in a hidden tab and out of view. A sentence under the model that can become untrue, such as that the curves are not audited yet, is left out.
3. **Where it stands:** the five stages. A stage links to its section once that section exists.
4. **Dates:** the line of targets and their list, the poll, the guesses at the earliest activation. The line begins with the month of its first entry or today's, whichever is earlier, and ends a month after its last. A target someone voiced is drawn as in the mockup and never called a date. `fork.points` stand under this section's heading.
5. **How it got here** and **Decided, leaning, open.** Each column of decisions shows four; the rest folds.
6. **What would change:** eleven cards, each with its drawing, its state, one line, and its facts as a list. Up to three show, and `Show all <n>` folds the rest open, 44 px high, 12 px mono, full width of the card. The mockup's paragraph in that place goes. The drawings follow the ids: `ring`, `curves` (`bits`), `turnstile` (`gate`), `addresses` (`fork4`), `seeds` (`seed`), `fees` (`fee`), `headers` (`header`), `relay`, `blocks` (`diff`), `audits` (`audit`), `postquantum` (`pq`). Two change: the audits' drawing shows phases 1 to 3 done, curves and Jamtis needed; the post-quantum one shows two steps, the fork and a fully post-quantum protocol.
7. **Sources:** the numbered chips at the facts, and the list at the end with the way back.

Folds are `<details>`, so they work without a script. The column of the live wire comes with U-2. Until then the sections take the whole width. The italic is the one the site has; no new font.

**D. Under it.** One row of links to the five protocol pages and the Superstress hub, then the rail, then the Outlook with its address `#outlook`. What only the old page used goes: its header, its three bands, the stressnet band, the news card, the automation card and their windows, styles and exports. The link to the stressnet card in `protocols/stressnet.tsx` goes to the hub.

**E. No month for the fork,** on any page. `no date set` stands in place of `Mar 2027`, `March 2027`, `2027 · fork v18`, `2027+` and the like for FCMP++, Carrot, Seraphis and Jamtis: `protocols/fcmp.tsx` (3), `protocols/carrot.tsx` (2), `protocols/seraphis.tsx` (3), `MarketsThesisTab.tsx`, `AttacksTab.tsx`, `TechTab.tsx`, `Journey.tsx`, `future/data.ts` (5). A sentence that leans on "the working plan" loses that half. Then the texts of section 2 that the facts contradict:

- FCMP++, on addresses: `It needs new addresses: the curves it is moving to don't fit today's.`
- Carrot, on the fork: `Carrot was to ride the same fork. On the new curves its subaddresses don't work, and the developers lean to Jamtis in its place.` Its state is `BETA · unlikely on the new curves`.
- Jamtis, in place of `ships with v18`: `no date set · leaning for the next fork`.
- The rail: v17 is `FCMP++ on larger curves, new addresses`, v18 is `Only the new transactions`, both `no date set`. The last stop is `Later`, `Post-quantum Monero`, `research`.

Dates of laws and past events stay.

**F. Notes.** `docs/v7-mockups/README.md` gets two lines: the Tree's address is `/future/tree`; the folds of C.6 were approved on 25 Dec.

**OUT:** all of U-2 · the menu (`nav/ia.ts`) · the Tree, the Boot and Home · a phone layout beyond what the mockup does by itself · X · any file under `api/` but by the merge · the wording of the facts.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-08, R-10, R-11.

**PINS:** the browser asks only this site · no figure or fact of the page is typed into its code, but the model's own field · the mockup's `DATA` is nowhere in the build · each fact on the page stands in the file, word for word · the Outlook's content stays.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- Work in this order, with a commit for each: A, B, C.1 to C.3, C.4 with C.5, C.6 with C.7, D, E with F.
- One planted fault for each new assertion, in one browser.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.
- Run the page's browser gate in Chromium 148, CI's version, before the first push, with `CHROME_PATH`.
- A gate waits for a state of the page and not for a time.

**For this change.**

- Look at the mockup in a browser beside your page, at 1,440 and 1,760 px, before you call a section done. Port the look, not its code.
- One script and one stylesheet for the page, every rule under its one root class, beside the snapshot's chunk. No new dependency.
- The limit of `/future` is set to what is measured plus 2,000 bytes, at most 165,000. No other limit goes up.
- No check is weakened to get past the change. One that goes has lost its subject, and section 7 names that subject. `verify-future` becomes the gate of the new page.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, or the mockup and the facts cannot be brought together, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] After A alone, before anything else changed, the section 6 commands exit 0. A block with a lock of `2 ** 64` names it, and the block's other locks beside it.
  - On `aba0648`: every command of section 6 exits 0 (typecheck, build, static, bundle 42 passed, 18 API gates, the ten browser gates). In Chromium 148 on `/live/mempool` at 1,440, 768 and 390 px a block with a lock of `2 ** 64` is named `for good`, with the block's other locks beside it.
- [x] `dist/future/index.html` holds the headline, `No date set`, all 14 steps, 31 decisions, 11 cards with their 76 facts and every source, with its style linked. With scripts blocked it can be read and every fold opens, at 390 and 1,440 px. Fails when: one fact of the snapshot's `story`, `decisions`, `changes`, `targets` or `fork` is missing.
  - `verify-future` §1 at 390 and 1,440 px without a script, each text against the file, and `verify-nojs`. A copy without a step, a decision, a fact, a target or a point about the fork is red.
- [x] It is hydrated with no recoverable error at 390, 768, 1,440 and 1,760 px, and no other page's HTML links its stylesheet or loads the snapshot.
  - `verify-future` §16 and §2, `verify-hydrate`, and `verify-bundle` for what loads the three files.
- [x] A newer `live` answer replaces the headline, a decision, a card's fact and `Last check` together. An older one, `unavailable`, a 400, a 500, a timeout and broken JSON each change nothing and show no error. Fails when: two versions stand on the page at once.
  - `verify-future` §3 and §4: all that the page says and draws is the newer one at once, and 14 answers that are none change nothing. By hand the same over the server's own code.
- [x] With such a newer answer the layout-shift score from the start until 8 s after is at most 0.01 at 768, 1,440 and 1,760 px, and an opened fold stays open.
  - `verify-future` §8: 0.0011, 0.0006 and 0.0002, from the top of the page. NOTES 19 has what a start further down scores.
- [x] A fact with `<b>`, an answer with a `javascript:` or `http:` link, and a name that is a key of `Object.prototype` do no harm: text stays text, and such a link is no link.
  - `verify-future` §7.
- [x] The late mark comes at 36 hours by the test's clock and not before, and is not in the static HTML.
  - `verify-future` §6: not a minute before 36 hours, but a minute after. §1: not in the static HTML.
- [x] The model moves by itself, stops at `Pause`, in a hidden tab, out of view and under reduced motion, and each of its four stages can be picked by keyboard. It has the word `MODEL`, and its labels can be selected as text.
  - `verify-future` §10.
- [x] No text on the page is under 12 px, nothing scrolls sideways at 1,180, 1,440 and 1,760 px, and each chip leads to its source and back.
  - `verify-future` §16 at five widths, and §13 for the chips.
- [x] The row of links, the rail and the Outlook stand under the page, `/future#outlook`, `/future/outlook` and `/monero/future` land where they did, and a search for the names of the old cards finds nothing.
  - `verify-future` §17.
- [x] No page and no static file says a month, a quarter or a year for FCMP++, Carrot, Seraphis or Jamtis to come, but where the Updates page's own facts tell what somebody said. `verify-future` holds that, with the old text of each place as its control. Fails when: one of the 17 places of E is put back.
  - `verify-future` §18, in the sources, on 28 static pages and on 8 that need a script, with the old texts as its controls.
- [x] `verify-vitals` measures `/future` as well: the largest paint at 3,000 ms at most and 400 ms of blocking on that gate's slow phone, with the other ceilings as they are. Nothing else in the build grew but by the merge.
  - `verify-vitals` on `9d89d08`: 2,676 ms and 74 ms here, 2,492 ms and 0 ms on CI's runner. What grew by order or for a repair stands in GATE-TALLY.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
  - The tables of section 7. Section 6 on `9d89d08`: every command exits 0.
- [x] The `verify` skill was run on `/future`, `/future#outlook`, `/future/protocol?p=fcmp`, `/operate/peers`, `/operate/superstress` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
  - On `9d89d08`, the merged tree.
- [x] `design-reviewer` compared each section with the mockup at 1,440 and 1,760 px. `director-quality` re-judged the facts against the file, the swap, the deletion and the words of E. Both in a fresh context. No finding of Medium or higher is left.
  - Round 2, on `e12d089`: APPROVE and PASS. What is left is Low and stands in NOTES.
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

Then, with the built site served as `verify-future.mjs` says, these one after the other: `verify-future`, `verify-hydrate`, `verify-nojs`, `verify-cls`, `verify-discrete`, `verify-motion`, `verify-nav`, `verify-protocol`, `verify-peers`, `verify-superstress`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed, and `main` is in the branch. L2 may want to look first at DECISIONS 1, 2, 6, 11 and 12, and at NOTES 1, 2 and 15, which wait for a ruling. NOTES 20 is the first item of -48.
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The MODEL line of both returns agreed with its pin. No fallback, no other seat.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. `scripts/check.sh` was run by hand on the final tree, exit 0. Two boxes need a word:
- **The layout shift of 0.01** is measured from the top of the page, as `verify-future` §8 does it. Opened at a place far down the page it scores more, though the place stands still for the reader (NOTES 19).
- **`Nothing else in the build grew but by the merge`.** The merge at `2f25a45` changed no size in the build, and the site's three sums went down. Within them `index` grew by 246 bytes for the repairs of DECISION 2, the pages of the protocols and of the trusted peers took over the windows of the old cards, as D orders, and four files grew by less than 70 bytes for the words of E.
REVIEW: both in a fresh context, neither wrote any of it.
- `design-reviewer`, round 1, on `a57af6e`: REQUEST CHANGES, 3 Medium, 6 Low. Medium: the ring around the two buttons of the field was cut off; the site's own bar for missing data hid the page's strip above 768 px; a newer answer moved what was being read at 768 px and below. Low: marks near today hid each other on the line; a target of a day that is over said nothing; after a longer answer one of the four captions was smaller than the others; the bars of the folds stand at different heights in a row of cards; the arrow of a source leads to its first use and not to where the reader came from; the line was 8 px wider than its card at 1,180 px. It found no difference from the mockup that was not on the author's list. All were reproduced. Seven are fixed, each with a check. Two of the Low stay, with the reason in NOTES 3 and 4.
- `director-quality`, round 1, on `a57af6e`: FAIL, 4 Medium, 4 Low. Medium: a link that was followed before the page's script was there took the static page away for 1.3 to 1.8 s on a slow phone; a newer answer moved the reader, the same as above; and two holes in `verify-future`, which stayed green with old figures beside new texts, and with a month for the fork that names no year or is broken over two lines. Low: no check held the titles, the kinds and whether a text can be seen; the ring and the sizes of the curves were typed beside the model; two wait for a ruling (NOTES 1 and 2). It planted twelve faults of its own, and nine stayed green. All were reproduced. Six are fixed, and its nine faults are red now.
- **After round 2** `design-reviewer`, on `e12d089`: APPROVE. The seven are closed by the scripts that had shown them, and the reasons for the other two hold. Three Low are left, in NOTES 6, 9 and 14. It names two things of Medium weight that are older than this change and wait for a ruling: the Outlook's sentence (NOTES 1) and the ink of its small labels (NOTES 15).
- **After round 2** `director-quality`, on `e12d089`: PASS. Findings 1 to 6 are closed: its nine faults are red, and so are six more that it planted in `useRouteChrome.ts`. It found no row that cannot fail and no race, and the three gates of this change are green on two cores. The other two wait for a ruling (NOTES 1 and 2). Four new Low: Back to another page was held back while the static page of the first one stood, which my own fix had brought; on two pages Back lands beside the place on a narrow screen; three ways to name the upgrade together with a month that `verify-future` §18 did not know; and a date that is a range. The first and the third were fixed after the round, the first with the line that the reviewer had tried, each with a check that a planted fault turned red. No fresh context has judged those two, nor the merge of `main` that came after them, whose files were reviewed there. The second and the fourth are in NOTES 16 and 8.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · REQUEST CHANGES · Medium 3, Low 6 · `updates.css`: ring-of-the-field-buttons-cut-off · `updates.css`+`Strip.tsx`: strip-under-the-site's-bar · `useFacts.tsx`+`styles.css`: a-newer-answer-moves-the-reader · `TargetLine.tsx`: marks-near-today-hide-each-other · `When.tsx`: a-day-that-is-over-says-nothing · `SameRoom.tsx`: one-caption-smaller · `updates.css`: fold-bars-at-different-heights · `Sources.tsx`: arrow-leads-to-the-first-use · `TargetLine.tsx`: line-wider-than-its-card
- Quality round 1 of 2 · FAIL · Medium 4, Low 4 · `useRouteChrome.ts`: an-early-link-takes-the-static-page-away · `useFacts.tsx`: a-newer-answer-moves-the-reader, the same · `verify-future.mjs`: §3-sees-only-texts · `verify-future.mjs`: §18-needs-a-year-on-the-same-line · `verify-future.mjs`: words-and-visibility-unchecked · `Top.tsx`: typed-facts-beside-the-model · `OutlookTab.tsx`: contradicts-the-facts-above-it · `jamtis.tsx`: older-figures-beside-the-facts
- Design round 2 of 2 · APPROVE · Low 3 · `updates.css`: a-high-bar-covers-the-strip-at-769-px · `SamePlace.tsx`: the-browser-scores-a-shift-though-nothing-moves · `updates.css`: a-stage-half-in-view-is-not-scrolled-to
- Quality round 2 of 2 · PASS · Low 6, of them 4 new · `useRouteChrome.ts`: back-to-another-page-is-held-back · `styles.css`: back-lands-beside-the-place-under-a-late-line · `verify-future.mjs`: §18-does-not-know-the-word-upgrade · `When.tsx`: a-range-is-over-on-its-second-day
DECISIONS:
1. **A part of the page that is not near the screen has no layout yet,** in browsers that keep what is read in its place while something above it grows (Chromium and Firefox, so Tor Browser too). The page is about 9,700 px high on a desk and 24,400 on a phone, and the layout of all of it held the slow phone of `verify-vitals` back for 1,138 ms before it showed anything; now it is 74. Each part gets its layout when it comes within one and a half windows, or at once when the address names a place on the page. Nothing in the window moves by that, and a jump that no address names, such as the browser's own search, ends within 2 px of its goal. Safari lays out the whole page as before.
2. **Five faults of the whole site's way of moving are repaired,** in files that section 3 does not name, because the page has 368 links to places on itself and they brought all five out. Four are in `routes/useRouteChrome.ts`: a link to a place on the same page led nowhere once the reader had scrolled, and Back stayed where it was; Back found a page at its top when the next page's script had loaded slowly, which from the links to the protocols was every second time; a link that was followed before the page's script was there took the static page away until it came; and who had read on in the static page was put at the top when it came. The fifth is one line in `styles.css`: up to 768 px no browser kept what is read in its place when something above it grew, on any page, because it held on to the site's background layers, which never move. `verify-nav` §3e to §3h and `verify-hydrate` §4a hold them.
3. **An answer of the server is used whole or not at all.** The page checks every key that it reads, though the server has checked them, takes nothing of an answer that lacks one, and gives a question up after 20 s. While the site is open, a way back to the page begins with the newest facts it has seen.
4. **When newer facts take over, what is being read stays where it is.** The page sees to that itself (`SamePlace.tsx`): a browser holds on to the first thing in the window, which can lie under the strip, and Safari does nothing. The first screen stays as high as it was: shorter words leave room, longer ones are set smaller until they fit, all four captions alike.
5. **`/future` is counted apart in `verify-bundle`,** as the mempool page is, on the condition that nothing else loads its three files. The order wants its first load up to 165,000 bytes and no other ceiling raised, and the site's three sums would have had to go up for it. Those went down instead, by what the old cards left.
6. **E reaches further than its 17 places,** because section 5 says `no page`. Changed too: the Outlook's label and its two dates with the word `Scheduled`, Home's label of the Outlook's kind, the hub's sentence, the index of the protocols, and the timeline's event `FCMP++ Mainnet Hard Fork`, which says `No date set` and has no place in time any more, so the markets chart counts it as undated. And, where the four ordered texts would have been contradicted on the same page: v18, v19 and `ships with Seraphis` in the simulators, `carry over unchanged`, three metric tiles, the first line about Carrot, and one sentence more about Jamtis.
7. **The drawings have words and no figures,** but for the strengths, which are the facts'. The mockup's `16`, `255-bit`, `25 words` or `0.00003` would be figures typed into the code.
8. **The ring and the sizes of the curves in the model's words are read out of the captions,** because the file has no key for them. Where a caption names none, the model names none. The line at 128 bits is typed, as C.2 names it, and `Rings stay until the fork.` and `With FCMP++ the ring goes away.` are the model's own sentences.
9. **The Outlook is in the page's own script now.** It had one of its own that came later, and a link within the page that was followed before that took the Outlook away until it was there. `verify-bundle` holds that no part of the page waits for a script of its own.
10. **Four gates learnt something about the new page.** `verify-pageshell` reads from its table how wide a page's own content is and holds that. `verify-site` leaves one line out of its search for bot challenges: the network's `turnstile` in the drawing. `verify-markets-dom` tests its rule for close events on a year that has two such pairs, because the pair that it used was the fork and an event five days after it. `verify-future` reads the sources with TypeScript's parser, which the repo has already, because a sentence that is broken over lines cannot be found line by line.
11. **Ruled by Aqua on 25 Dec 2026: `main` comes in with -47 instead of -48,** before the draft, at `2f25a45` (#277 and #278) and as a merge commit: 26 files, no conflict. The limits: `SITE_PR` and the LOG stand as `main` has them, this branch adds no stamp of its own, the snapshot of the facts stays at `b01f35e`, and no other file under `api/` changes. Before it `verify-addresses` was red on the branch, because `v7`'s server did not know the address that the page asks; now it is green.
12. **Ruled by Aqua on 26 Dec 2026 (UTC): the gate `verify-mm-insp` stays as it is in #279, and its repair comes first in -48.** It holds itself up, and CI was red once for that. The cause, the measurements and the proposed repair stand in NOTES 20.
LEDGER-LINE: none proposed
INFERRED: 0 of 9 corrected by L2 so far; the brief leaves these open.
- `While it is in view` in B.2 means that the page's tab is in front.
- The 15 minutes run from the last question, not from its answer. A tab that comes back after longer than that asks at once.
- `36 hours old` runs from `checkedAt`, not from the time of the server's answer.
- A target is marked as passed once its day is over in UTC, also where somebody only aimed at that day (`31 Dec`). A month, a season or `About 8 Jan` is no day and never is.
- What a person guessed at stands in their own words beside the dot, because the dot alone would be a figure of ours.
- People are named as text until `people` comes with U-2, and no list of names is typed into the code.
- `Names only sections that are there` holds for the stages as well: `Curves` and `The work` are no links yet.
- The facts' `published` strength belongs to the curves. Until U-2 its two sources are not in the list.
- `A search for the names of the old cards` means their components, classes and labels, in `app/src` and in the build.
SCOPE SWEEP: new: `app/src/updates/` (24 files, the snapshot among them). Changed for the page: `pages/FuturePage.tsx`, `App.tsx`, `vite.config.ts`, `scripts/prerender.mjs`. For D: `pages/future/` (`EcoPopup`, `FutureMini`, `ProtocolDetail` and `ProtocolPage` with `.tsx`, `data.ts`; `cards.tsx` and `ProtoPopup.tsx` deleted), `protocols/stressnet.tsx`, `pages/SuperstressPage.tsx`, `data/useCachedFeed.ts`, `styles.css`, `styles-motion.css`, `styles-legibility.css`, and comments in 16 more files of `app/src`. For E: the 16 files of DECISION 6 and of the order. For A: the merge's 13 paths, `moneromempool/track.ts` with `verify-mm-model`. By the ruling (DECISION 11): the 26 paths of the second merge. Beyond section 3: `routes/useRouteChrome.ts` and one rule of `styles.css` (DECISION 2). Gates: `verify-future` rewritten, 16 changed, 6 in comments alone, `scripts/ci-shards.mjs`, where one gate changed its shard. `docs/v7-mockups/README.md`. No new dependency, and nothing under `api/` but by the two merges of `main`: everything there is as at `2f25a45`.
DISCLOSED:
- **The session's branch was moved before the work began.** It stood at `568163b`, a state of `main`, without a commit of its own, and was moved to `b85b680`, the head of `v7`.
- **The merge of A.1 was committed before the `verify` skill had run on it;** it ran right after, on that same tree. Every other commit of code had it before.
- **`5dc86d9` had a fault that I put in and found two hours later:** an address that names something around the page, such as `#main`, where `Skip to content` leads, left the page blank. `a57af6e` repairs it, and `verify-future` §9 holds it.
- **The page's gate was too mild twice.** Planting the faults showed the first weak spots (`a57af6e`): it could begin before the script had taken the page over; its clock went on by itself; it read the drawings at four widths and not at all from 320 to 1,440 px; its walk with the Tab key could step over a covered link. Then nine of twelve faults that `director-quality` planted stayed green (`e12d089`): the newer answer of the gate had other texts and the old figures, links and kinds. Now everything in it is another, and what is drawn from it is measured. No assertion of `verify-future` is without a fault that turned it red.
- **Six faults of mine were too mild and were replaced,** the last one after the review: a waiting part inside a waiting part moves the page only if it is higher than it says, and since the heights were measured afresh it was not.
- **My first repair of the early link had a hole.** After one such link and Back the site's router heard of no link any more. A probe found it before the commit.
- **The two rows for `/future` in `verify-vitals` have no planted fault.** They were red by themselves on the first build of the page: 3,140 ms for the largest paint and 1,138 ms of blocking.
- **`verify-coldboot-live` found that `verify-future` opened Home behind the cold boot.** It switches it off now, like the 22 others.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **After the last review I made one small finding worse and took my change back.** To repair Back (NOTES 16) I had kept the rule of `styles.css` to the Updates page. On two cores one row of `verify-hydrate` failed, and I first looked in the wrong place and changed how the check waits after Back. Both changes are undone, and none was ever committed. The first of the red runs has no log: a helper of mine had written over it.
- **The preview was read through the Vercel connector,** by GET. For that it makes or reuses a link by itself that opens the preview, and a new one ends after 23 hours. No such link was shown or written down. To open the preview in a browser from here I would have had to ask for one. It is a token, so I did not.
- **Chromium 148.0.7778.96** was downloaded into the scratch folder, because the container's own browser is another one than CI's. Nothing was installed in the repo.
- **Two walks by hand were in the wrong theme** and were done again: a probe wrote the theme under a wrong name, so what was noted as indigo and phosphor had been classic.
PR: #279, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/279
LOG-LINE:
- XMRIRISH-20261225-47 · done · v7 — U-1: `/future` opens with the new Updates page, first half: a strip, the moving model, the five stages, the line of the 19 targets with the poll and the 13 guesses, the story in 14 steps, 31 decisions, eleven cards with 76 facts, and 138 numbered sources; all of it stands in the static HTML from one file of facts (`aqua-019/irishupdates` at `b01f35e`), and the page asks `/api/feeds?src=upgrade` for a newer one, once and then every 15 minutes, and takes it whole or not at all, without moving what is being read; the rail and the Outlook stand below, the old cards are gone; no page names a month for FCMP++, Carrot, Seraphis or Jamtis any more; on every page a link to a place on the same page works, also before the script is there, and Back returns to it; the first load of `/future` is 129,022 bytes, 114,366 before · PR #279
NOTES: for L2 and the next handoffs
1. **Two sentences contradict the facts and need a ruling.** The Outlook, which stands right under the facts and whose content is pinned, says that FCMP++ comes `bundled with CARROT addressing` and is `backward compatible with 95-character addresses` (`pages/monero/OutlookTab.tsx:15`). Home says the first of the two (`pages/home/passages.ts:174`). By the facts FCMP++ needs new addresses, of 247 characters in the draft, and Carrot's subaddresses do not work on the new curves. Both reviewers advise to change them.
2. **Older figures that the facts have overtaken,** for the same ruling: Jamtis with 75 characters, where the draft has 247 (`future/data.ts`, `protocols/jamtis.tsx`, `views/protocol-meta.ts`); Seraphis `ships after FCMP++`; `wallet sync unchanged` in the simulator of FCMP++, where scanning is about three times slower; and there too a transaction of `~3 KB`, where it has 7.6 kB on the test network and about 14.1 on the new curves.
3. **The bars of the folds stand at different heights** in a row of cards. Lined up at the foot of the cards, each would jump up under the pointer by its gap of 32 to 73 px when it is opened.
4. **The arrow of a source leads to its first use,** as in the mockup, also when the reader came from a later one. The browser's Back returns there.
5. **The menu** calls `/future` `Roadmap rail` and says `2026–2030 forward outlook`. It is out of scope here and comes with U-2.
6. **The site's own bar for missing data lies over the top of every page.** On this one it covers the strip as long as the page stands at its very top. Later the strip stands 44 px lower, which is the bar's height on a desk; between 769 and 774 px, with four feeds failing, the bar is 69 px high and still covers the upper 13 of a link's 30 px. At 390 px it also covers the upper 15 px of the headline; `/operate/node` has the same with 7 px. Room for it would push the page down under the reader.
7. **The audits' drawing** says `needed` for the curves and Jamtis, as ordered. Nobody but us can change that when an audit begins: it is not in the facts.
8. **A meeting or a talk of several days** counts as passed after its first day, because the facts have one day for it.
9. **With much longer captions** than any so far, made up for the test, the first screen grows by 20 px at 768 px (a layout shift of 0.010; less than 0.003 at 1,440 and 1,760). With an ordinary newer answer it stays at about 0.001. For a reader further down, Chrome scores a shift for what grew above (0.05 at 768 px and 0.16 at 390, with a much longer story), though what is read does not move.
10. **Nobody reads any more:** `useReleaseNotes` in `data/useCachedFeed.ts` (nobody did at the base), and on the server `src=mrl` and `src=getmonero` of `/api/feeds`, since the news card went.
11. **Seen at the base too, and left:** on the other pages the phone's tab bar can cover what the Tab key reaches; a window that is made narrower than 768 px shows its page from the top; a page that is printed from the wide layout is one window long; above 768 px, who followed a link within a page before the site's very first script ran does not come back to the old place with Back; the kicker of `/future/protocol` says `the five that follow FCMP++`, though FCMP++ is one of the five.
12. **`verify-markets-dom`, `verify-resilience-dom` part C, two rows of `verify-mm-cells` and one wait of `verify-mm-insp`** measure or wait fixed times and are red on a busy machine. Alone they are green. For the last one the cause is known: NOTES 20.
13. **`CLAUDE.md` still describes the old page** in two entries: the red of `/future@1600` by `.v6-proto-grid`, which is gone, and the files that name MoneroSpace, which are `future/data.ts`, `SuperstressPage.tsx` and `SitePage.tsx` now. By §8 that file is a matter for the stack.
14. **On a narrow screen the row of stages scrolls sideways,** as in the mockup. A stage that is half in view stays so when the Tab key reaches it, because the browser scrolls only to what is out of view (390 and 768 px).
15. **The Outlook's small labels are hard to read in `classic`:** 1.71 to 3.00 to 1 in nine places, where 4.5 is asked. It is the site's own ink for such labels on every page, and on this one the only text below 4.5.
16. **A line that grows late, and Back on a narrow screen.** `Live repo pulse` on `/operate/superstress` and `/operate/peers` is a line or two high until its feed has answered. Since DECISION 2 the browser holds what is read in its place at 768 px and below too, so Back lands beside the place where that line stands above it: at 390 px by 58 px when the feed answers and 172 when it fails, on the peers' page by 87 and 219. At the base Back was right there, and what was being read jumped by as much instead. A line that has its height from the start would settle both. To keep the rule to the Updates page does not: `verify-hydrate` §4a turned red for it in 2 of 18 runs on a loaded machine, by the row `/operate/superstress at 390 px: #explorer is reached and stays in its place when the script comes (0 and 58 px from the top)`. The check was right. It is as strict as it was, and with the rule on every page again the same 18 runs are green, and so is the case forced by a late answer at 390, 768 and 1,440 px.
17. **The facts file has moved on by one commit,** `50191c8`: it takes one entry out of `prs`, which was an issue and no pull request, and leaves `checkedAt` as it is. No part of this half reads `prs`, so the page shows the same. For U-2: the page takes only a file with a later `checkedAt`, so a change without one reaches no reader.
18. **`verify-future` §18 does not know every way to say when.** `In 3 months`, `within six months`, `by year-end`, `by Easter`, `FCMP++: May` and `will come in march` pass it, and it is red for two that are harmless: a past season with its year, and a past month without one. None of them stands on the site.
19. **Chrome scores a layout shift when the page is opened at a place far down** (`/future#sources`, `/future#outlook`, also by the old `/future/outlook`) **and the web fonts come after that.** The text above gets its final height, and the browser moves the page along with it. In every frame that was painted the place stood where it belongs, also with the fonts 0.8 and 2.5 s late, so the reader sees the text take its font and nothing else. With the fonts as they come from the local server: up to 0.056 at 390 px, 0.030 at 768 and 0.021 at 1,440. With fonts 0.8 s late: 0.71 in sum for the Outlook on a phone. Other pages have it too: `/operate/superstress#explorer` 0.09 and 0.44 at 768 px. Fallback fonts closer to the width of the web fonts would make it smaller, which is a matter for the whole site.
20. **First in -48, by DECISION 12: a gate of `v7` holds itself up, and CI was red once for it.**
    - **Seen:** on `16648e8`, which changes this file alone, `verify-mm-insp` failed in shard 2 with 183 passed and 2 failed. In §12 the wait for the end of a slab's stroke ran out (`strokeOver`, 4 s). The row on hydration in §18 only follows from that, because a part that is cut off never notes how its page came up. 21 runs in CI before it were green. The last eight of them took 86 to 100 s for this gate, this one 116.
    - **Cause:** `tape` (`verify-mm-page.mjs`) hands a recording of some 90,000 squares out of the page one by one. While they are unpacked, the gate's process stands still, and none of its other parts hears its page. So a wait runs out that is long over in the page. The gate and its helper are the same files on this branch as on `v7`.
    - **Repair, proposed:** the page hands the recording over as one string. In `tape`, `return { end, ts, f }` becomes `return JSON.stringify({ end, ts, f })`, and `JSON.parse(…)` goes around the `await page.evaluate(…)`. No wait, limit or assertion changes. The recording is the same: three of them, of 90,400 to 100,350 squares, were compared, and only a zero with a minus sign becomes a plain one.
    - **Measured,** in Chromium 148 on four cores, quiet and with eight busy loops beside it:

    | | Quiet | Busy |
    |---|---|---|
    | the stroke in the page, from start to end | 2.0 to 2.1 s | 2.0 to 2.4 s |
    | reading one recording, as it is · repaired | 1.6 to 2.9 s · 0.1 s | 5.3 to 9.9 s · 0.2 to 0.3 s |
    | the gate stands still at a stretch, as it is · repaired | up to 0.7 s · under 0.3 s | up to 2.8 s · under 0.3 s |
    | the longest wait for the end of a stroke, as it is · repaired | 2.1 s · 2.1 s | 5.9 to 9.3 s · 2.0 s |
    | the whole gate on `v7` alone, as it is | 186 passed | 183 passed, the same 2 failed |
    | the whole gate on `v7` alone, repaired | 186 passed | 186 passed |

    - **Not run with the repair:** `verify-mm` and `verify-mm-list`, which read their recordings through the same helper. Until it is in, the red can come back on any branch and on `v7`.

KNOWN LIMITS (also in the pull request):
- **No newer answer was seen from the real server, and no browser was on the preview itself.** The preview's server answers `live`, but with the check time of the snapshot, so nothing changes on the page yet. That a newer file is taken was seen with made-up ones, also through the server's own code. The preview is behind Vercel's login. Its static page is byte for byte the one built here, so that one was opened here with the seven answers that the preview gave.
- **Only Chromium,** 148 as in CI. No Firefox, no Safari, no real phone, no screen reader. Safari lays out the whole page at once instead of part by part; how long that takes on a slow phone was not measured.
- **On a phone it is the mockup's own narrow layout:** one column, about 24,400 px long. The layout for phones comes with 7.1.
- **The facts are as new as the site's server has them,** and in the static page as new as the snapshot in the build. The page says when they were checked, and marks it after 36 hours.
- **Texts outside the page still contradict its facts** and wait for a ruling (NOTES 1 and 2): the Outlook, which stands right under them, and Home say that FCMP++ comes bundled with Carrot's addressing, and Jamtis, Seraphis and the simulator of FCMP++ still have older figures.
- **Back on a narrow screen lands beside the place** on `/operate/superstress` and `/operate/peers`, by one to a few lines, when a feed above it answers late (NOTES 16). What is being read stays where it is there now, which it did not before.
- **Opened at a place far down the page, as by `/future#outlook`, Chrome scores a layout shift** when the web fonts come after that: up to 0.06, and with late fonts on a phone 0.71. For the reader the place stands still (NOTES 19). From the top of the page the score is 0.001.
- **Two rounds of review were the limit.** No fresh context has looked at the two small fixes after the second one, each held by a check, nor at the branch after `main` came in.

BASE COMMIT: `b85b680` (the #276 merge), the head of `v7` before the work and after it.

THE COMMITS, in the order of section 4: the handoff `f1cbdd0` · A.1, the merge of `main` at `568163b` `c1ecbf2` · A.2 `aba0648` · B `3e1b010` · C.1 to C.3 `07f523f` · a link within a page `a852700` · C.4 with C.5 `5b8053e` · C.6 with C.7 `ce88347` · the way back `7cc0e0a` · D `3548878` · E with F `c0eebfd` · the parts that wait for their layout, with the ceilings `5dc86d9` · a fix of that `a57af6e` · what the first review found `e12d089` · the last round `622e018` · `main` at `2f25a45`, by the ruling of DECISION 11, `9d89d08`

THE FIRST LOAD OF `/future`, gzip:

| | Before | Now |
|---|---|---|
| what every page loads (`index`, `vendor`) | 89,934 | 90,180 |
| the page's own script, now with the Outlook in it | 4,608 | 18,075 |
| the facts of the day of the build | | 19,866 |
| `EduAtoms`, which the Outlook shares with other pages | | 901 |
| `repoPulse` · `useCachedFeed` · `V6Modal` · `ProtocolDetail` · `EcoPopup` | 12,321 · 1,252 · 1,002 · 3,476 · 1,773 | |
| **together** | **114,366** in 8 files | **129,022** in 5 files |
| its own stylesheet | | 5,914 |

The Outlook came after that before, with 1,939 bytes of its own and `EduAtoms`. `Before` is the build of step A, so the merge is in it.

WHAT ELSE GREW, gzip: `index`, which every page loads, by 246 bytes, for the repairs of DECISION 2 · the page of the protocols by 2,738 and that of the trusted peers by 982, because the windows of the old cards moved there with their code (5,249 before) · less than 70 each in four files whose words changed for E. All other files are as large as before or smaller: the site's stylesheet by 151.

THE CEILINGS, in bytes; gzip but for the raw sums:

| What | Ceiling before | Measured now | Ceiling now |
|---|---|---|---|
| the first load of `/future` | 115,250 | 129,022 | 131,022 |
| the page's script, raw · the facts, raw · its stylesheet | none | 47,078 · 74,236 · 5,914 | 49,078 · 76,236 · 6,414 |
| the site's stylesheet, without the two pages that have their own | 19,250 | 18,598 | 19,100 |
| the scripts that load on demand, raw, without those two | 751,750 | 724,634 | 730,250 |
| all scripts, raw, without those two | 1,020,250 | 992,044 | 998,750 |
| `verify-vitals`, `/future`: largest paint · blocking | not measured | 2,676 ms · 74 ms | 3,000 ms · 400 ms |

EACH ASSERTION THAT WENT, with its subject:

| Gate | What it asserted | Its subject, which went |
|---|---|---|
| `verify-future` 1 | five protocol cards show stars and age without a click | the cards of the first band |
| `verify-future` 3 | the automation card draws four repositories, each with its figures | the automation card |
| `verify-future` 4, 5a, 5b | the news card lists the research issues and the announcements, and says it when one fails | the news card |
| `verify-future` 13 | the rail's phase of v18 is the phase of the Seraphis and of the Jamtis card | the cards. The rail's own words are held by §17 |
| `verify-future` 15, its half in the page | the stressnet window names MoneroSpace and claims no lineage | the stressnet band. The hub's words are held by `verify-superstress` §5, and §15 still walks the repo |
| `verify-future` 16 and 17, their half about the automation card | two ages of the research repository, four different repositories | the automation card. The rest moved (below) |
| `verify-future` 18 | `Mar 2027` stands on three surfaces at least | the month. §18 asserts the opposite now |
| `verify-future` G1, G2 | the order of the old sections, and which card stands in which band | the old sections and the three bands. The strip's order and §17 hold the new ones |
| `verify-future` G5 | the stressnet window has one picture of ours, dated, and leads to the explorer | the stressnet band |
| `verify-motion` 5, four assertions | a card grows into its window, by one name that does not linger | the card. No other page grows one |
| `verify-origins`, two | the stressnet window can be opened, and its picture has loaded | the stressnet band |
| `verify-explorer` §9, three | the stressnet card leads to the explorer and says `simulated` | the stressnet card |
| `verify-sims`, one (wired to nothing) | the stressnet card opens the stressnet simulator | the stressnet card |
| `verify-pageshell`, two | the page of `/future` is 1,680 px wide | that width. In its place: the ground goes from edge to edge, and what stands on it is 1,360 px wide in the middle |

MOVED, because their subject stands elsewhere now: from `verify-future` 2, 6, 11, 11b, 11c, 17, F, G3, G4, G6 and H to `verify-protocol` §9 to §11; 10 and 16 to `verify-peers` §12 and §13; 12 to its own §17. Held already, at the base too: 7 by `verify-origins` and `verify-csp-dom` for every route, 8 and 9 by `verify-peers` §10. `verify-discrete` tests the exit of a window on `/operate/peers` and the cascade on `/future/protocol` now.

WHAT U-2 CAN BUILD ON, all under `app/src/updates/`:

- **The store of the facts** is `useFacts.tsx`: `StandingFacts` around the page, `useFacts()` for the facts that stand, `useSources()` for their numbers. It asks `/api/feeds?src=upgrade` and swaps the whole state at once. What the page reads of a file is typed and checked in `facts.ts` (`Facts`, `readable`, `newer`): a part that needs `curves`, `prs`, `people` or `outside` adds its key in both places. `SNAPSHOT_COMMIT` names the commit of the snapshot.
- **A section** is `Section` in `bits.tsx` with an id, a heading and a line. Its place in the strip is a line in `sections.ts`, and a stage of `Where it stands` links to it as soon as it is there. The parts are `Strip`, `Top`, `Stands`, `When` with `TargetLine`, `Story`, `Decisions`, `Changes` with `Drawing`, `Sources`, and `Under` for what stands below.
- **The numbered chip** is `Chips` in `bits.tsx` (class `u-chip`), and `Said` is a fact with its chips. Which address has which number is decided in `sources.ts`, down the page: a new section adds its links to `places()` in its place, and all numbers follow. A chip is `#c-<n>`, its line in the list `#s-<n>`, a target `#target-<n>`.
- **The clock** is `useNow()` in `clock.tsx`: null in the static page, then the time, every 20 s while the tab is in front. `Fresh.tsx` has `Last check` and the late mark, `SamePlace.tsx` keeps what is being read in its place when newer facts come, `SameRoom.tsx` keeps the first screen as high as it was, `dates.ts` writes days and months in UTC, `field.ts` is the moving model.
- **The stylesheet** is `updates.css`, every rule under `.upd`. What is below the facts is under `.u-under` and uses the site's own colours. A section with the class `u-later` waits for its layout until it comes near the screen: give a new one its likely height as `--tall`, beside the others. A waiting part may not stand in another one: a section whose parts wait by themselves is `inParts`, as `When` is.

WHERE THE PAGE DIFFERS FROM THE MOCKUP, and why. What U-2 brings is left out here.

**The whole page**
- `Latest`, the next meeting's chip in the strip, `Curves`, `The work` and the column of the live wire are not there: they are U-2's. Until then the sections take the whole width, so six steps of the story, four cards of changes and three columns of decisions stand in a row at 1,440 px and more.
- The strip stands under the site's own bar, which stays as on every page, and under the second one that the site shows when it has no data, once the page has moved.
- The italic is Newsreader 400, the only one the site has. The mockup asks for 500.
- The grey for small print is a little lighter than the mockup's, for its contrast on this ground.
- People are plain text. What the mockup links them to comes with U-2.
- A part that is not near the screen has no layout yet (`content-visibility: auto`) and stands about as high as it will need.

**Top**
- The kicker above the headline is left out: it is in the mockup's own `DATA` and not in the facts.
- The two columns are 1 to 1, as the mockup shows them in a browser. Its rule says 1.05 to 1, but the content decides there.
- `fork.text` stands on a line of its own under `Fork date · No date set`.
- Each strength reads `about N bits`, as the facts have it. The bar has two of the three strengths; the third belongs to the curves of U-2.
- `The curves are not audited yet.` under the model is left out, because it can become untrue.
- When newer facts take over, the first screen keeps its room.

**Dates**
- `fork.points` stand in a row of four under the heading, which the mockup does not have.
- `The white line is today` is left out: that line has its own words, `today` and the day. The sentence about the orange diamonds speaks of dates from outside and not of one, because the facts may have several.
- The numbers of the targets stand in one row with leads to their marks, and marks of one place are stacked with a ring in the colour of the ground, because the facts have several in one place. The line is 122 px high for that, not 112. It is 1,092 px wide, not 1,120, so that it fits its card at 1,180 px; only its empty margins went.
- Only a day is marked as passed, no month or season. One that somebody aimed at reads `passed`, never `date passed`.
- The poll's sentence is the story's own, its heading names the poll's day, and its legend is the facts' columns.
- Beside each guess stands what that person said. On a phone the chart of the guesses keeps 460 px and scrolls in its card.
- Sentences of the mockup that count something and are not in the facts are left out.

**What would change**
- A list of facts and a fold in place of the mockup's paragraph, as the handoff orders. An unfolded card grows alone.
- The title, the drawing, the state and the line are the link, not the whole card, because the facts in it have links of their own.
- A card is at least 300 px wide, not 262: words of the drawings were cut at that width.
- A long state stands on a line of its own under the title. `In review` is green, as the facts' `lean`.
- The drawings have words and no figure, but for the strengths, because no figure may be typed into the code: `16` is `a ring`, `255-bit` and `383-bit` are `today` and `next`, `25 words` and `16 words` are `legacy seed` and `new seed`, the two fees are `today` and `next`, `push to all` and `announce + fetch` are `today` and `relay v2`.
- `tree root in every header` reads `tree root in every block header`, and `block times only move forward` reads `block times may only move forward`, as the facts have it.
- The drawing of the addresses has two branches, `Carrot` (stopped) and `Jamtis` (dashed), not four: the other two are not in the facts.
- The audits and the post-quantum one are as the handoff orders them.

**Sources**
- `and feed` is left out of the sentence, because there is none yet. Every row names the section where its source is used first.

**Under the page** (not in the mockup, by step D of the handoff)
- The links are labelled `Read on`. The rail has four stops. The Outlook's small labels are 12 px on this page.

EACH NEW ASSERTION AND THE FAULT THAT TURNED IT RED. Every fault was planted in a copy outside the repo and run in one browser, Chromium 148. Where a row counts several assertions of one kind, each of them was red with a fault of its own or with the one that is named. The commits of the review's fixes are in it.

| Gate | Assertion | The fault |
|---|---|---|
| `verify-future` §1, at 390 and 1,440 px without a script | headline, `No date set` with its line and the four captions · 5 stages, 14 steps, 31 decisions, 11 cards with 76 facts, the poll and the 13 guesses, the strengths, 138 sources, each in the file's words | the line about the fork is cut short · a stage, a step, a decision, a fact, a guess is missing · another word in the poll · a strength without its source |
| | 4 points about the fork and 19 targets, each read out as what it is, and a mark for each on the line | a point, a target is missing · a due date is read out as a meeting · every mark is one of a target |
| | each section and each column under its own title | two sections, two columns have each other's title |
| | when the facts were checked, and not how long ago | the age is worked out at the first render |
| | four of a column and up to three of a card are shown, the rest is folded, every fold opens, and a card's bar is 44 px high | five are shown · four are shown · the last of a fold stays hidden · the bar is 40 px high |
| §2 | of 28 static files only its own links the sheet, and none names its script or the snapshot · no rule of the sheet begins outside the page's root | another page links the sheet · names the snapshot · a rule without the root |
| | one stylesheet, one script and the snapshot · three other pages load none of it and do not ask for the facts | the facts are in the page's script · the menu asks for them |
| §3, a newer answer | all that the page says is the newer one, with its figures, links, kinds and numbers | the guesses, the votes, the targets of the line, old counts, tones or links stay |
| | and so is all that it draws: marks, guesses, votes, strengths, and the time of the check | the bars keep their length · the strengths keep their height · a month is as long as a year · the time is the snapshot's |
| | never two versions at once | the story follows 100 ms later |
| | the folds the reader opened stay open, and no other opens | the cards are made anew with each check |
| §4, 14 answers that are none | an older check, the same one, `unavailable` with and without facts, 400, 500, broken JSON, a page instead of it, no connection, no answer at all, four facts of a wrong shape: nothing changes and no error is shown | each is taken once by a fault of its own · an error is shown after each |
| | and after all of them it still takes a newer one | it gives up after the 14th |
| §5 | it asks once when it stands · not before the 15 minutes are over, though the first question had no answer · again after them · not from a tab behind another · at once when that comes back | it asks twice · after 10 minutes · every 30 · the tab is not asked · it waits another 15 minutes |
| §6 | late a minute after 36 hours and not a minute before | late after 35 · after 37 |
| §7 | text stays text · what does not begin with `https://` is no link and has no number · a card with a name that every object has, or that the page does not know, has no drawing | a fact is put in as HTML · every address counts · the drawings are a plain object · such a card has the first drawing |
| §8 | a layout shift of 0.01 at most at 768, 1,440 and 1,760 px, with a newer answer and with a check that is late | a line comes in above the page once the script runs · the first screen does not keep its room |
| | what is being read stays where it is when a newer answer comes, at 390 and 1,440 px | the page leaves it to the browser |
| | four captions are set smaller together, and take no more room | only the longest is |
| | reading from the end of the page upwards nothing moves by itself, at 390 and 1,440 px | a part that waits stands in a part that waits · the browser may not hold what is read |
| §9 | the strip names the sections that are there, in their order, and leads to each, 16 px below itself, at 390, 768 and 1,440 px | two are swapped · nothing keeps a place clear of the strip |
| | a stage links to its section where that is there, and only there | every stage links |
| | neither the strip nor a phone's bar covers one of the links on the way down or up with the Tab key | nothing keeps a place clear of the strip |
| | with the site's own bar up the strip leaves the headline free, comes out for the keyboard, and stands under the bar once the page has moved, each link leading to its section, at 1,180 and 1,440 px | the strip stays under the bar · lies on the headline · marks the section before |
| | the page stands at `#main`, `#root`, at a place that is not there and at one that every object has | it takes every place that an address names |
| §10 | the model moves by itself and goes on to its next stage · stops at `Pause`, in a tab behind another, out of view and with less motion | it waits for `Play` · a stage stands ten times as long · `Pause` does not stop it · the tab, the place, the wish for less motion is not asked |
| | its four stages can be picked with the keyboard, and are read out · its labels can be selected · no word is drawn on its canvas · it says `MODEL`, that this is no live data, and nothing about an audit | the stage is not read out · labels cannot be selected · a word is drawn · the word is another |
| | its bar has the strengths of the facts that stand, today's and the larger curves' | the known one is the snapshot's |
| | its words name the ring and the sizes of the captions that stand, others with others, and none with none | the ring is typed · the larger size is read out of the first caption |
| §11 | the line runs from the month of its first target, or today's if that is earlier, to a month after its last | it begins with its first target · ends with its last |
| | 19 marks, each in the shape of its kind and at its place in time, each guess at its own in the year, each bar as long as what it stands for | a due date is a circle · a month is as long as a year · the votes' parts are of one length |
| | no number lies on another, no mark is hidden, and on the day of a meeting its mark can be seen as well as today's | the numbers do not make way · today is drawn over the marks |
| | today stands at today · a day that is over says so, also where somebody only aimed at it, and what is no day never does | today is a day ahead · an aimed day is never over · a rough one is |
| §12 | each card has its drawing with no word that its facts do not have, as large as it was drawn, and no word is cut off from 320 to 1,440 px | a figure that the facts do not have · 290 px wide · cards of 262 px |
| §13 | a number leads to its line, which is marked, the arrow back to where it is used first, also into a fold that was shut, and the strip marks where that is | the line is not marked · the arrow leads to the last place · the fold stays shut · the strip marks the first section |
| | each source is numbered, opens in a new tab without a way back into this one, and says how often it is used | the uses are not counted |
| §16 | the script takes the static page over with no error · the browser asks only this site · no text is under 12 px and nothing scrolls sideways, at five widths | the age at the first render · a picture from elsewhere · 11 px · a line of 1,120 px |
| | each text of the facts can be seen and stands out from its ground by 4.5 to 1 | the stages are not shown · the cards' text has the colour of the ground |
| | the ring around what the Tab key reaches is nowhere cut off | the ring stands out of its box |
| §17 | the row of links, the rail and the Outlook stand in that order below the facts, each whole | the rail above the links · the hub is missing · a quarter at the next fork · another heading |
| | `/future#outlook`, `/future/outlook` and `/monero/future` land where they did | the page is put at its top · the redirect leads elsewhere |
| | nothing is left of the old cards in 235 files of `app/src` and in the build | `ProtocolCard` in a comment |
| §18 | no month, quarter, season or year for the four in the sources, in 28 static pages and on 8 pages that need a script, but where the facts say what somebody said | three of the 17 old texts are back · a month without a year · one on the line after the name · one that names only the upgrade, on a page and out of the gate's words |
| | its controls: each of the 22 old texts is found, also without a year or broken over lines, and a law, the halving and what has happened are not | the gate does not know `tentative` · reads line by line · takes every date for one of the fork |
| | the four corrected texts say what the facts say, and what they contradict is gone | the sentence about the addresses is gone · Carrot rides the same fork again |
| `verify-hydrate` §4a | a link followed in the static page at 390 and 1,440 px, on `/future`, `/operate/superstress` and `/live/mempool`: it is reached and stays when the script comes, and Back leads to where it was followed | the router hears of it at once · is never told · the place is not kept |
| | `/future` loaded again, and Back to `/about/sources` before its script: that page stands | Back to another page is held back too |
| | a link and Back, two links and Back, one before the site's first script: the same | the router gets the page too early · the place is kept under the wrong entry |
| | who has read on in the static page is left there when the script comes, and Back from another page leads there | the page goes to its top · the place is not kept |
| `verify-hydrate` §4 | `/future` is taken over 3 s late without an error, keeps its heading and can be used | its button takes no click |
| `verify-nav` §3e | a link within `/future` followed from 0 and from 300 px leads to its place, and Back returns, at 390 and 1,440 px | the page goes to its top · no place is kept |
| §3f | Back finds the place though the next page's script came late | the hidden page is taken for it |
| §3g | Back finds the link where it was, though what was read has no layout yet | no height is remembered |
| §3h | what is read stays when something above it grows, at 390 and 768 px on two pages | the browser holds on to a background layer |
| `verify-bundle` | the page's script, facts and stylesheet, each at most its ceiling · nothing else loads them · no part of the page waits for a script of its own | 30 KB more · another page loads each · the Outlook has its own script again |
| `verify-nojs` | the page's sheet is linked in the head of its own file, after the site's, and nowhere else | not linked · another page links it |
| `verify-pageshell` | the ground of `/future` goes from edge to edge, and what stands on it is 1,360 px wide in the middle | the old box of 1,680 px · 1,300 px |
| `verify-vitals` | `/future`: the largest paint at 3,000 ms at most, 400 ms of blocking | none was planted. The first build of the page was red: 3,140 and 1,138 ms |
| `verify-protocol` §9 | four protocols offer their simulator, Cuprate the stress test, and the button lands on it · one without a simulator would say so · an unknown one is named | the button has another name · leads to one simulator for all · the words are others · it is not named |
| §10 | the page of FCMP++ has a block about the review: who, when, what was found and what was reviewed, where the report is, and that FCMP++ is not on mainnet · no sentence claims a network free of exploits | the block, the firm, the count, the word `implementation`, the link, the sentence is missing or another · a sentence claims it |
| §11 | a repository's figures are the answer's, say how old they are and what they count · it is asked for once a day · an answer that fails is named and the rest stands · a long address widens nothing at three widths | the counts do not say it · a promise in place of the age · asked again on a reload · `fetching` for ever · the address does not wrap |
| `verify-peers` §12, §13 | a window has one `VISIT`, in a new tab without an opener, and its heading as its name · the last push and the last issue each say their own age | the way out keeps an opener · the heading has no id · the push speaks for the issues |
| `verify-feedcache` | two hooks read the shared cache | a third hook reads by itself |
| `verify-markets-dom` | an event without a date is counted as undated and drawn nowhere · close ones are gathered with a count, two apart are not, and a group draws no band | it has a position · is drawn near the end · nothing is gathered · two flags stand on each other · a group draws a band |
| `verify-discrete` | the exit of a window on `/operate/peers`: its frame, its veil, and none before anything is opened | the window goes at once · one stands from the start |
| `verify-site` §7 | no code of a bot challenge in `app/src`, but for one line about the network's turnstile | a challenge in the same file · the word in another file |

SECTION 6, on the merged tree `9d89d08`, the browser gates one after the other, in Chromium 148.0.7778.96:

| Command | Exit | Checks | After A |
|---|---|---|---|
| `npm run typecheck` | 0 |  |  |
| `npm run build` | 0 |  |  |
| `npm run verify:static` | 0 | 8953 | 8955 |
| `npm run verify:bundle` | 0 | 49 | 42 |
| the 19 gates of `api/_tests`, 18 after A | 0 | 1772 | 1648 |
| `verify-future` | 0 | 192 | 158 |
| `verify-hydrate` | 0 | 44 | 32 |
| `verify-nojs` | 0 | 49 | 49 |
| `verify-cls` | 0 | 35 | 35 |
| `verify-discrete` | 0 | 30 | 30 |
| `verify-motion` | 0 | 21 | 25 |
| `verify-nav` | 0 | 154 | 134 |
| `verify-protocol` | 0 | 91 | 64 |
| `verify-peers` | 0 | 76 | 72 |
| `verify-superstress` | 0 | 90 | 90 |

ON TWO PROCESSOR CORES, the gate and the server pinned to the same two, in the same browser: `verify-future` 77 s, `verify-hydrate` 232 s and `verify-nav` 108 s, run by `director-quality` on `e12d089`, all green. After the last fix `verify-hydrate` §4a 18 times, three runs at once: 18 of 18 green (NOTES 16).

BESIDE SECTION 6: `verify-vitals` on the merged tree, alone: 22 passed, `/future` with 2,676 ms for the largest paint and 74 ms of blocking. On `e12d089`, once each in the same browser, 24 other browser gates (`coldboot`, `coldboot-live`, `contrast`, `csp-dom`, `explorer`, `failure`, `ground`, `hero`, `legality`, `mm`, `mm-cells`, `mm-insp`, `mm-list`, `mm-pics`, `mobile`, `orb`, `pageshell`, `palette`, `reduce`, `resilience-dom`, `roles`, `shell`, `site`, `stream`) and `thesis`, all green. The merged tree differs from that one by one condition in `useRouteChrome.ts` and by the merge. The rest is left to CI, as section 6 says.

THE SHARDS OF CI, by the estimates in `ci-shards.mjs`, each under the 460 s that one may take: 1 about 425 s, 2 about 410, 3 about 425, 4 about 390, 5 about 440. `verify-tiers-dom` moved from the fifth to the fourth, because `verify-future` takes about 70 s now. What they took on the runner stands in the pull request.

THE `verify` SKILL. The last walk was on the merged tree `9d89d08`, in Chromium 148. Every console was clean, every static page was taken over with nothing recovered, and nothing scrolled sideways:
- **The six addresses of section 5** at 1,760 px `classic`, 1,440 `indigo` and 390 `phosphor`:
  - `/future`, from the menu: the headline, `No date set` and `Last check 25 Dec 2026, 14:20 UTC`. `Pause` stops the model and `Play` starts it. Each link of the strip leads to its section, 131 px below the window's top, 70 on the phone, and is marked. A card's fold shows its 5 facts, their number 33 leads to line 33 of the list, and its arrow leads back to the number.
  - `/future#outlook`, typed: the Outlook stands under the bar, with the row of six links above it. The last one opens the hub at its top, and Back returns to the row. `/future/outlook` ends at `/future#outlook`, and `/monero/future` at `/future`.
  - `/future/protocol?p=fcmp`, typed: FCMP++ with `no date set`, that it needs new addresses, and the review by Trail of Bits. Its button opens the simulator, which says `no date set` three times.
  - `/operate/peers`, typed: nine cards. One opens its window with the way to the project, Escape closes it, and the focus is on the card's button again.
  - `/operate/superstress`, typed: `When it comes, and as which fork: no date set · fork v17.` A row opens.
  - Home, a first visit: the cold boot, Enter, and in the passage on FCMP++ `No date set`, whose link leads to `/future#outlook`.
- **The page over the merged server code itself,** the real handler of `api/feeds.js` with a store made up for the walk, at 1,440 px `classic` and 390 `phosphor`: with the newest file of the facts' repository it answers `live` and nothing changes, because that file has the snapshot's `checkedAt`. A newer file brings its headline, its decision, its fact and `Last check` at once. With an empty store, with one that fails and with a file whose link leads to a foreign host it answers `unavailable`, and the page stands as it was, without an error.
- **Back to another page while the static page still stands,** at 1,440 px `classic`, 768 `indigo` and 390 `phosphor`: from `/about/sources` by the menu to `/future`, loaded again on a slow line, and Back before the page's script. The new page's loading line stands within 150 ms and the page as soon as it is there; before the fix the old page stood under the new address until then. Forward, and the same from the hub, work too. When the page's script never comes, Back leads out of it.

Before that, what each step changed, on its own build:
- `e12d089`, on a slow line at 1,440 px `classic`, 768 `indigo` and 390 `phosphor`: `Story` in the strip is reached before the page's script is there, nothing moves when it comes, and Back returns. The site's bar for missing data covers the strip only as long as the page stands at its very top. The ring around `255-bit today` is whole. A newer answer while a card is read with its fold open: the card stays at 479, 463 and 397 px, moved by 1 px at most, the fold stays open and `Last check` is new.
- `a57af6e`, at 768 px `indigo` and 390 `phosphor`: `Skip to content` leads to `/future#main` and the page stands with its eight sections. `#root`, `#nowhere` and `#%E0%A4%A` stand at the top, `#sources`, `#s-38` and `#outlook` at their places.
- `5dc86d9`: read by the wheel at 1,440 px and by Page Down at 768, no window was empty, and none was without a script at 390 and 1,440 px.
- `c0eebfd`, E's words, each on its page: the protocols and their simulators, `/monero/tech`, `/monero/attacks`, `/live/markets/thesis`, `/learn`, `/learn/timeline`, the Outlook, the hub and Home. The markets chart of one year says `5 undated at this zoom`.
- `3548878`: the six links under the facts lead to their pages and Back returns. With the repository's feed answering 500 the pulse of the protocols' page names the address that failed.
- The mockup stood beside the page at 1,440 and 1,760 px for each section, by the author and then by `design-reviewer`.

ON THE BRANCH PREVIEW of `9d89d08`, on 26 Dec from 01:19 UTC, read by GET and without a browser:
- **`/api/feeds?src=upgrade`** answers 200 with `live`: the facts' file, which the server read at 00:52, 26 states and 7 pushes from GitHub, and 24 pieces of news. The facts have the snapshot's `checkedAt`, 25 Dec 2026, 14:20 UTC, and differ from it in `prs` alone, 26 for 27 (NOTES 17). With a parameter that it does not know (`&n=5`) it answers 400 with `no-store`.
- **`/future`** answers 200, and its 170,646 bytes are those of the build here.
- **So the build here was opened with the preview's own seven answers:** the facts, the newest height, the network, the fees, the blocks, the pool and the price. At 1,440 px `classic`, 768 `indigo` and 390 `phosphor` it is taken over with nothing recovered, says `No date set` and `Last check 25 Dec 2026, 14:20 UTC · 11 h ago` without the late mark, and has the preview's figures in the site's own bars (on the phone these show `LIVE` alone). Nothing is sideways, no other host is asked, and the console is clean. When the answer comes, no word of the page changes and nothing moves. With the same answer checked an hour later `Last check` says 15:20 UTC, and the rest stands.

UNVERIFIED: a browser on the preview itself, a newer answer from the real server, Firefox and Safari, a real phone, a screen reader.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -44 (#276)

- **VERIFY.** Merged on 25 Dec as `b85b680`, and MATCHES its section 7. L2 opened 11 kinds of address on the preview: each shows the new page, taken over with no recoverable error. With live data the layout-shift score at rest is at most 0.002 at five widths. 16 other pages and the page for a missing address were compared before and after: only the Terms changed. No style that is used is missing.
- **ANSWERS to its notes.** The passages of `CLAUDE.md` that are out of date are a matter for the stack, not for this handoff. The date of the Terms is set on the day V7 is released. The jump of a link to a block that is not mined yet stays with 7.1.
- **FOLDS.** None.
- **NEXT** on `v7`: -48, the second half of this page, with `main`'s next state.
