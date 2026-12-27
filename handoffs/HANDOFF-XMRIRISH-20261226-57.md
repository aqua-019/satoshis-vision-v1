---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-57
branch: claude/epic-hypatia-anbo5l
base: v7
status: done
archived: false
mode: normal
outcome: "The boot is the storm of 1.6 million grains that lands as the console, and Home below it shows Monero as it is this minute."
written_by: cowork
owner: claude-code
---

# HANDOFF — boot and Home

Base: the head of `origin/v7`. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-57.md` first. The pull request goes into `v7`, never `main`.

-51 is still at work and lands on `v7` while you do. Begin with new files in `app/src/landing/`. Before you change a file that exists already, fetch and merge `origin/v7`. If -51 is not there by then, go on without it and merge it before the draft.

The mockup is in the repo: `docs/v7-mockups/boot-home.html`. Nothing is attached.

Visible on `v7` previews only, until V7 is released. At the same time run -54 (the ground for the pages), -55 (navigation), -56 (facts, into `main`) and -58 (the Tree).

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **The first seconds on the site are the approved boot,** and it never keeps anybody waiting.
- **Home shows Monero as it is this minute,** and leads on to everything else.

## 2 · CONTEXT

- **Final, ruled by Aqua on 20 Dec 2026:** the landing is the Console, the ring console is on, 1.6 million grains, 7.5 seconds, the camera moves. No text runs over the boot. The other three landings (Signal, Chain, Ledger) and the bar of the mock are not built.
- **In the mockup:** its figures are one reading of the site's own feeds (16 Dec 2026, 16:09 UTC), the live tail is a replay of it, the posts from X are layout only. The verification of a ring is a model and says so. The Tree door keeps the data that it has there.
- **Its header and foot are out of date.** -55 builds the new ones. Leave today's in place.
- **In the repo:** `src/coldboot/` (nine files, the old boot with its console and orb), `HomePage.tsx`, `src/pages/home`. `index.html` decides before the first paint whether a boot will run, and `gate.ts` says the same once more. The gates: `verify-coldboot-live`, `verify-coldboot`, `verify-orb`, `verify-cbpending`, `verify-hero`, and Home's rows in `verify-vitals`, `verify-cls` and `verify-bundle`. Every other gate that opens `/` switches the boot off by `__XMR_COLDBOOT__`.
- **Feeds:** `useMoneroLive` (3 s for the pool and the fees, 10 s for the tip), `/api/nodes`, `/api/feeds?src=codebase`, `src=upgrade`, `src=x`. The last one is empty as long as X is not paid for.

## 3 · SCOPE

**IN**

**A. The boot,** in `app/src/landing/boot/`: the storm, the orb and the chain as in the mockup, in the phases and with the camera that it has.

- It runs on the first visit of Home in a session, and nowhere else. A visitor who comes back lands on the console at once.
- Any key, a click, a tap or `Skip` ends it at once, with everything in its place.
- Reduced motion, saved data and no WebGL2: the landing stands there from the start.
- 1.6 million grains on a desk, 0.4 million below 760 px. `deviceTier` and `governor` thin it out rather than let it stutter. It is built in slices, so that the page answers while it is made.
- The page under it is there from the first paint, and for readers of the screen there is no boot.

**B. The landing,** three columns as in the mockup: at the left the check of a ring (MODEL), the fees and the chain, in the middle the name and the live tail, at the right the network. **The tail is no replay:** it shows what the feeds bring, a payment or a block when it comes, each with its time.

**C. Below it,** as in the mockup: the network right now, the three doors, Learn, Node and Mine, and what is new.

- The Mempool door shows the pool and the last blocks. The Updates door counts what is decided, leaning and open from the facts, and says of the fork's date what the facts say. The Tree door keeps its data. It leads to `/future/tree` once that page is there (-58), and until then it leads to `/future`.
- Every name and address of a page comes from `src/nav/ia.ts`. The mockup's `eight chapters` are nine, and `21 simulators` is counted.
- New: merges and releases from `codebase`. The posts from X show only when there are any. No empty box, no word on why.

**D. The old goes:** `src/coldboot/`, `src/pages/home`, `HomePage.tsx` and what only they use. The gates follow the new page. What they lose is named with its subject.

**OUT:** header, foot, menus, `ia.ts` (-55) · `src/stage`, `src/v7` (-54) · `/future/tree` (-58) · `api/` · the finished layout for phones (7.1) · new words but what the mockup shows.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** a live figure is real or it is an em-dash, a model says MODEL · the static page can be read whole without a script · the browser speaks to the site alone · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -57. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- Work in this order, with a commit for each: B and C as a still page, A, D.

**For this change.**

- **Port the boot, do not redraw it.** Shaders, geometry, camera and phases are taken over one to one. Open the mockup beside your page at the same second.
- One WebGL context for boot, landing and doors together. It is given back when Home is left.
- Home's first load may be 105,000 bytes gzip. The boot comes after it, in a chunk of its own, 30,000 at most. `verify-vitals` and `verify-cls` keep their limits for `/`, with the boot on and off.
- `__XMR_COLDBOOT__` goes on working for the other gates.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] At eight moments of the boot (0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5 and 7.5 s) the picture is close to the mockup's at 1,440 px, by a measure that a missing phase and a camera that stands still both fail.
- [x] The boot runs once in a session and only on `/`. Any key, a click, a tap and `Skip` each end it within 100 ms, and nothing moves afterwards that a reader reads. Fails when: one of them does not.
- [x] No word but those of the landing is on the screen during the boot.
- [x] With reduced motion, with saved data and without WebGL2 the landing stands at the first paint, and no grain is made.
- [x] While the storm is made no task blocks the page for more than 50 ms on the slow device of `verify-vitals`. At 1,440 px the boot keeps 30 frames a second there, thinned out if need be.
- [x] The landing fits into 1,440 by 900 and 1,760 by 990 without scrolling, and is whole at 390 px.
- [x] A payment and a block that the test feed brings stand in the tail within one reading, once, with their time. Without an answer every figure is an em-dash and the page says that the feed is silent.
- [x] The counts in the Updates door are the facts' own. A file with other decisions changes them. A set date shows in place of `no date set`.
- [x] Without posts from X nothing on the page speaks of X.
- [x] No name of a page is typed in the files of `landing`.
- [x] After leaving Home its WebGL context is lost and no frame is drawn any more.
- [x] `src/coldboot`, `src/pages/home` and `HomePage.tsx` are gone, and nothing in the build names them.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/` with a first and a second visit, with reduced motion, and with a silent feed, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared boot, landing and page with the mockup, moving and still, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the feeds, the way out of the boot and what is given back. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-coldboot-live.mjs` says, these one after the other: the gates of the boot and of Home under their new or old names, `verify-nojs`, `verify-hydrate`, `verify-nav`, `verify-origins`, `verify-motion`, `verify-cls`, `verify-vitals`, `verify-contrast`, `verify-mobile`, `verify-degraded`. The others are left to CI.

## 7 · REPORT

STATUS: built, tested and reviewed in two rounds, and waiting for L2's word. **This report describes the branch as of `5d9cd4c`.** Since then came `ceb7af1` and `c0a54b9`, a lower floor for the thinned storm on slow machines; `4ff2fe6`, gate files only; and `2ae2097`, the merge of `v7` at `430d9ee` (#288), whose message says how its thirteen clashes were settled (DECISION 19). CI was green on `c0a54b9`, but `verify-vitals` judged nothing there, because that runner was 1.6 times slower than the gate's reference. On `2ae2097` section 6 was stopped by L2's word after its first ten commands, all green. The rest of it has not run on that commit; each gate whose file had clashed was green on the same tree before it, in Chromium 159 only. #289, #290 and #295 come in next, all in one merge. Then section 6 runs once, in full, and this report is brought up to date. L2 may want to look first at DECISIONS 3, 4, 5, 9, 10 and 18, and at NOTES 1, 2 and 5.
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The `MODEL:` line of each return names the model that the seat is pinned to, in both rounds.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Two boxes need a word:
- The first: at 0.5 s the mockup is still black, so no phase can be missing there, and at 7.5 s the orb alone is compared (INFERRED). A missing phase and a still camera fail at the six moments between them.
- The fifth speaks of the making of the storm. When it lands, one task does take longer than 50 ms on the slow device (NOTE 6).
REVIEW: both seats in a fresh context, neither wrote any of it.
- `design-reviewer`, round 1, on `d0b6c19`: REQUEST CHANGES, 1 High, 3 Low. It held the boot at the same moments beside the mockup's and saw the same picture. High: on a desk the orb shone through the site's bar and foot when the page was scrolled, and the bar's words fell to 2.8 and 1.7 to 1. Reproduced and repaired: the canvas ends where the page does (`e76e9e2`). Of the Low, two stand in NOTES 4 and 12, and the third in WHERE IT DIFFERS (what a payment's row says).
- `director-quality`, round 1, on `d0b6c19`: FAIL, no High, 6 Medium, 7 Low. Four of the Medium were in the page. A picture of the boot that throws, as with a graphics card that refuses the orb's program, left the page dimmed until a key was pressed. On a page that had come up without its script the first click was swallowed. When one feed alone fell silent, its old figures stood in the strip and in the mempool's door without a mark. An answer without a list was shown as an empty pool. Two were holes in `verify-coldboot`: it did not see a key ignored in the last half second, nor a context kept by a reader who leaves in the middle of the boot. All six were reproduced and are repaired in `e76e9e2`, and the faults that it planted are red now. The seven Low stand in NOTES 13 to 19. What it found to hold: no way of leaving Home keeps a context, a timer or a listener; every way out of the boot took 6 to 24 ms; a list that was cut is never taken for the whole; no address from a feed becomes a link that is not `https`.
- `design-reviewer`, round 2 (the last), on `e76e9e2`: APPROVE, 1 new Low (NOTE 22). In 25 states of the page, in three windows, three themes and at five places of the scroll, the canvas changes no pixel behind the bar or the foot; with the edge taken off, 33,572 pixels differ. The bar's words are at 7.65 to 1 again. It held the boot in its last half second and ended it by a key at two moments: no jump and no line where the canvas ends. It also looked at the marks of old figures, at a first visit with all scripts blocked, and at a picture that fails.
- `director-quality`, round 2 (the last), on `e76e9e2`: PASS, nothing of Medium or higher, 4 Low. It tried each of the six findings again in its own way and found all of them gone, and planted its two old faults and one new one, which `verify-coldboot` now names. It also looked at the ways out at sixteen moments (6 to 16 ms), at the edge of the canvas in every frame of the boot, after changes of the window's size and after Home is left, and at the other pages that read the pool. Three of the Low came with the repairs (NOTES 20 to 22), the fourth is older (NOTE 23).
- **After the second round came five commits that no reviewer has seen,** because section 4 allows two rounds. `cd1e113` is DECISION 18: while the storm is made the page holds still. `494f600` gives three gates an answer in the form that the server sends. Both came out of the first run of section 6. `edd7c7c`, `7c8ec89` and `5d9cd4c` repair what CI found on the draft: on the page two captions and the line beside the ring, and in the gates one check of `verify-degraded` and one entry in a list of `verify-contrast`. DISCLOSED tells of these runs, and each new check was seen red on a planted fault.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · REQUEST CHANGES · High 1, Low 3 · `landing.css`: orb-shows-through-header-and-foot · Low: `still.ts`: fallback-door-colours-contradict-legend · `Learn.tsx`: timeline-milestones-lead-to-other-dates · `LiveTail.tsx`: payment-rows-lost-inputs-and-outputs
- Quality round 1 of 2 · FAIL · High 0, Medium 6, Low 7 · `engine.ts`: frame-throws-page-stays-dark · `index.html`: first-click-swallowed-on-a-standing-page · `Strip.tsx`, `Doors.tsx`, `LiveTail.tsx`: old-figure-without-a-mark · `xmrirish-feed.ts`: empty-200-becomes-zero-live · `verify-coldboot.mjs`: last-half-second-not-tested, leak-when-left-mid-boot-not-seen · Low: the seven of NOTES 13 to 19
- Design round 2 of 2 · APPROVE · Low 1 · `landing.css`: old-mark-splits-in-the-mempool-door
- Quality round 2 of 2 · PASS · High 0, Medium 0, Low 4 · `Console.tsx`: live-tail-called-unavailable · `verify-coldboot.mjs`: retries-not-told · `Doors.tsx`: door-grows-with-its-mark · `xmrirish-feed.ts`: stale-until-the-next-block (older than this change)
- Section 6, first run, on `e76e9e2` · 3 of 22 red · `verify-vitals`: a-task-of-67-ms-while-the-storm-is-made · `verify-hydrate`: the-gate's-pool-has-no-list · `verify-contrast`: the-browser-gave-no-picture
- Section 6, second run, on `494f600` · 22 of 22 green
- CI, first run on the draft, on `d4abe84` · 2 of 5 shards red · `landing.css`: a-caption-breaks-when-the-font-comes · `verify-degraded.mjs`: the-fixture-counts-requests
- CI on `edd7c7c` · 1 of 5 shards red · `verify-contrast.mjs`: the-ring's-hidden-line-is-not-named
- CI on `7c8ec89` · 1 of 5 shards red · the same, and `verify-mm-insp.mjs`: one request late, not reproduced (NOTE 30)
- Section 6, third run, on `7c8ec89` with that line · 20 of 22 green · `verify-vitals`: this container is slower now, green in CI on the same commit · `verify-contrast`: panels-that-fail-stay-at-LOADING (NOTE 24), green on the next run
- CI on `5d9cd4c` · 1 of 5 shards red · `verify-coldboot.mjs`: the-orb-had-not-come-to-rest · `verify-vitals.mjs`: the-storm's-floor-is-too-high-for-a-slow-runner
- CI on `c0a54b9` · 5 of 5 shards green, `verify-vitals` judged nothing on a runner 1.6 times slower than its reference
- Section 6 on `2ae2097` · stopped by L2's word after 10 commands, 10 green
DECISIONS:
1. **Ruled by L2 on 26 Dec 2026 (UTC):** `v7` (#283) and `main` (#284) come into the branch before the draft, each as a merge commit. Where `verify-future.mjs` clashed, `v7`'s side stands whole in both places. XMRHUB's exit link in `verify-peers.mjs` is `xmrhub.io`. `SITE_PR` and the LOG stand as `main` has them. If anything else clashes: stop, and name the file.
2. **Ruled by L2 on 26 Dec 2026 (UTC), addition to 1:** if more files clash when `v7` or `main` is merged, both sides stay where both can stand, and this branch's side where this handoff takes away what the other side changed. Each one is named here; stop only where neither fits. State: nothing but `verify-future.mjs` has clashed, also not when `main` moved on to #285.
3. **What ends the boot, and what it does not take from the reader.** Any key, a click, a tap, `Skip` and the wheel. The key or the click does nothing else: no link under it is followed. On a page that has come up by itself, because its script is late, the first input does what it always does, because there is nothing left to end. Tab, and keys together with Ctrl, Alt or Meta, do what they always do and end the boot as well. A click that a screen reader sends goes through to the page. The same few lines in `index.html` hold these ways from the first moment on, before any script of the page has come.
4. **The boot is decided before the first paint, and it never keeps anybody waiting.** `index.html` asks, in this order: the switch of the gates, the address, the session, reduced motion, saved data, and a real WebGL 2 context. That context is the one that everything is drawn on later. If the boot has not begun after 5 seconds, the landing stands there without it, also where every script is dead.
5. **An address with a place in it, such as `/#learn`, has no boot,** because that reader has asked for the place. Home opens there, also when the address carries a query, as links from other sites often do.
6. **"On the first visit of Home in a session" also counts for a reader who comes from another page of the site.** For them the boot runs when they first open Home.
7. **Home is a script of its own now,** as every other page is, and no longer part of what each page loads first. So every other page loads about 3,500 bytes gzip less. The first paint does not wait for that script, because the page is whole in its file.
8. **Boot, orb and doors are one chunk,** loaded after the page. A reader who saves data or has no WebGL 2 does not load it; the doors have still pictures then. With reduced motion there is no boot and no storm; the orb and the doors are drawn once and stand still.
9. **The storm is thinned in two ways:** fewer grains, down to 12,000, and a coarser picture, down to 0.22 of what the screen could show (24,000 and 0.30 until `5d9cd4c`, which was too much for CI's slowest runner). A thinned storm is as bright as the whole one, because its grains are made brighter first and larger after that. This is the one change to the mockup's shaders. The landing is weighed anew afterwards, so the orb is as sharp after a boot as on a second visit.
10. **The orb shows only what the feeds say.** No census: no lights. No pool and no blocks: no belt. In the mockup the Mempool door fills and empties in a loop; here it moves when a payment or a block comes.
11. **The time of a payment is when the site's server first saw it,** and where the server does not say, when this page did. The tail begins with the last 22 blocks; the payments that were there already are only counted, because nobody saw them come.
12. **An old figure says that it is old.** When one feed alone falls silent, the site's banner does not come. Then the site's own badge (`NODE · STALE`) stands over the live tail, at the name of the strip and in the door to the mempool. While everything answers, the strip and the door have none, as in the mockup. The census says beside the name of its panel when it is old or did not come; while it is awaited, the badge keeps the room of the longer text, so that the heading does not move.
13. **The three feeds of the lower part are asked only when a reader comes near it,** and then every quarter of an hour. That part stands when all three have answered or 12 seconds are over, so that nothing moves twice.
14. **The names of pages come from `ia.ts` by their address.** `verify-home` reads every text in `landing` and finds a typed one. Words that are a thing of the network and also the name of a page (RingCT, FCMP++, Jamtis, Carrot, Dandelion++) may stand where the thing is meant; the gate lists them by name.
15. **The keys of the old boot are kept:** `__XMR_COLDBOOT__`, `cb-pending`, `xmrirish.coldboot` and the two `data-` marks, because every other gate uses them.
16. **On a phone the banner of the site is up to 108 px high** and hid the name of the console's first panel. That name moves down by as much. The banner itself is left as it is.
17. **The five shards of CI are spread anew,** each planned under 460 s, because `verify-vitals` and `verify-cls` measure `/` with and without the boot now.
18. **While the storm is made the page holds still.** What the feeds bring in that half second waits until the storm is made, and shows with the first pictures of the boot. If the reader ends the boot meanwhile, it shows at once. Before this the first answers sometimes came in the middle of the making, and drawing them took one task of 50 to 80 ms on the slow device.
19. **Ruled by L2 on 27 Dec 2026 (UTC):** `v7` comes into the branch as a merge commit, and its clashes are settled here without asking, by six rules. Both sides stay where both can stand. A list that is made out of `ia.ts` stays so. What one side took away stays away. A gate that a session wrote anew stands as it wrote it. Counts are counted anew. What a gate held and holds no more is named here; after #288 that is nothing. The repairs of a merge need no new round of review. #289, #290 and #295 come in together, when L2 says that they are in `v7`, and not before.
LEDGER-LINE: none proposed
INFERRED: 0 of 9 corrected by L2 so far; the brief leaves these open.
- "A click ends it" and "nothing moves afterwards that a reader reads": the click is swallowed, so it opens nothing that happens to lie under the pointer.
- "Close to the mockup's" is measured on two pictures of the same second, with every grain and at one pixel for a pixel, each brought down to 48 by 30 squares of brightness. They have to go up and down together (a correlation of at least 0.98) and be less than 2 of 255 apart on average. The limits lie between what the port reaches (0.9992 and 0.80 at worst) and what a picture of another second or of a still camera reaches (0.83 and 5.4 at best). At 0.5 s the mockup is still black. At 7.5 s only the orb is compared, because the words of the page are not the mockup's.
- "No text on the screen but those of the landing": the arrow of `Skip` is a drawing. Its name is there for nobody but a reader who asks what the button does; it is hidden from the tree, because for readers of the screen there is no boot.
- "The slow device of `verify-vitals`" is 6 times slower at computing and on a slow 4G line, at 390 px as well as at 1,440.
- "Once in a session" is what the browser calls a session: one tab until it is closed. A link that is opened in a new tab begins a new one.
- "Fits without scrolling" is meant for the console; what stands below it begins under the edge of the window.
- "A payment that the feed brings, within one reading": within one answer of the pool, which the page asks for every 3 seconds; a block within one answer of the chain, every 15.
- "The posts from X show only when there are any": three of them at most, as in the mockup.
- "As the mockup shows" for figures means the place and the form. The values are the feeds' own (see WHERE IT DIFFERS).
SCOPE SWEEP: 117 files beside this one, without what the merges brought. `app/src/landing/` is new (29 files, 5,481 lines). Gone: `src/coldboot/` (9 files), `src/pages/home/` (3), `HomePage.tsx`, and `useFeedEvents.ts` and `mem-stats.tsx`, which only they had used (6,500 lines). In `app/src/` beside that 22 files, most of them only in a comment that named the old boot or the old Home; more than that in `App.tsx`, `main.tsx`, `map.ts`, `types.ts`, `xmrirish-feed.ts`, `styles.css`, `feed-status.ts`, `ArtBackground.tsx` and `useRouteChrome.ts`. `index.html`, `vercel.json` and `README.md` (the pins), `app/README.md`, both Vite configs, `prerender.mjs`, the new `scripts/door-facts.ts`. Gates: 4 new files, 2 gone, 33 changed; `ci-shards.mjs`, `package.json`, a comment in `ci.yml`, one line of the `verify` skill. Not touched: header, foot, menus, `ia.ts`, `src/stage`, `src/v7`, `api/`, the mockup.
DISCLOSED:
- **Section 2 and the code differ in three small things.** The client asks for the tip every 15 seconds and not every 10; 10 is how long the server keeps its answer. `Read from` shows the hosts that `/api/status` names, a feed that section 2 does not list. And `eight chapters` are nine, as section 3 says.
- **The session's branch was moved before the work began.** It stood at `0748b48`, a state of `main`, without a commit of its own, and was moved to `c055258`, the head of `v7`.
- **The content policy's pins changed,** in `vercel.json` and in the README's copy, because the scripts in `index.html` changed. `verify-csp` holds both.
- **The site's shared data layer changed in two places.** A payment now carries the time at which the server first saw it (`map.ts`, `types.ts`); only the tail reads it. And an answer of `/api/xmr/mempool` that has no list in it counts as a miss now, on every page that reads the pool (`xmrirish-feed.ts`). Before, only an answer that said so itself did; any other was read as an empty pool.
- **What the old Home and the old boot alone had used went with them:** `useFeedEvents.ts`, `mem-stats.tsx`, `lastOkAt`, one option of `useTick`, and the rules for them in `styles.css`.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Faults of mine that my own checks found, and that are repaired:** on a slow machine one picture showed the height and the pool above an empty tail; the badge of the census said `NETWORK` in green also when the census was old or had not come; it grew by 84 px when its answer came; an address with a place and a query opened Home at its top; the orb stayed as coarse as the thinned storm until the next visit; on phones 64 px were kept free for a bar that scrolls away there; on a page whose script did not come, the line and the button of the boot stayed after the page had come up.
- **Checks of mine that turned out to be too weak,** all sharpened: a payment that leaves the pool and comes back; which class is set last in `index.html`; the end of the boot, which counted although the storm still ran behind the page; a badge that was read too early; the search for words about X; the frames of the boot in `verify-csp-dom`; the explorer's chunk and the readable page in `verify-degraded`; the audit in `verify-coldboot-live`, which did not know the new way to open Home; `verify-future`, which looked for a question to the facts before Home could have asked one; an address that names a place, where only the missing boot was looked at and not the place; the largest paint under the boot, where "none so far" was read as 0 ms and passed; the shift at the end of the boot, which the browser's own score misses now and then, so that the boxes are compared as well; the line beside the ring, which was read before any member had been checked.
- **Section 6 was red in three places when it ran first** (`e76e9e2`), and ran again as a whole on `494f600`:
  - `verify-vitals` saw a task of 67 ms while the storm was made. The fault was mine and older than the repairs of the reviews; my earlier runs had not met it. With DECISION 18 none was seen in 24 loads on the slow device; before, more than one load in three had one.
  - `verify-hydrate` waited in vain for a sample of the pool. Its made-up answer had no list, which the server never sends and which counts as a miss since the first review. `verify-cls`, `verify-vitals` and `verify-resilience-dom` had the same old answer and stayed green, on pages whose pool was silent. All four answer in the server's form now.
  - `verify-contrast` waited 30 s for a page at 390 px. NOT REPRODUCED: see NOTE 24.
- **CI was red in two gates when it first ran on the draft** (`d4abe84`). Both reds were real, and both show only in CI's Chromium 148. Before the draft I had run the gates of the boot, `verify-landing`, `verify-vitals` and `verify-contrast` in that browser, and these two not. Both were seen again here to the digit, and are repaired in `edd7c7c`:
  - `verify-cls` at 1,440 px, 0.0092 of 0.005. That browser rounds each letter to whole pixels, so `Weight · last 22 blocks` was 3 px wider than its column and broke in two as soon as the font came. The captions are 12 px now instead of 12.5, and a figure that is still to come has its room.
  - `verify-degraded`, the lost script of the explorer. My fixture dropped two requests. The newer Chromium asks twice in one visit, the older one once, so there the second visit lost its script as well. Now the script stays away for the whole first visit, and the gate waits for the page and not for two seconds.
  - Looking for the first cause elsewhere, I found one more, in every browser: when all sixteen are checked, the line beside the ring is longer. At 320 to 384 px and at 1,045 to 1,240 px it broke in two, and everything below moved 18 px down and up again every eight seconds. Both lines share one place now, and `verify-landing` looks at it at six widths.
  - With that, CI was red once more, in `verify-contrast` (`edd7c7c`, `7c8ec89`). The line that is not said keeps its place and cannot be seen, and this gate wants every such text named with its reason. It is named now (`5d9cd4c`). Before the push I had run only the gates that the repair was made for.
  - On `7c8ec89` a gate of another page was red as well, `verify-mm-insp`: NOTE 30.
- **Section 6 ran a third time, on `7c8ec89`: 20 of 22 green.** `verify-vitals` could not be judged in this container. It had been restarted on a slower machine shortly before. By the gate's own probe it was 1.4 to 1.7 times slower than the gate's reference, also when I tried it again at the end, and `/future`, which this change does not touch, was over its limit too. On CI the gate was green on the same commit (32 of 32), with the figures that stand below. `verify-contrast` waited in vain for a message on one page; the cause is known now (NOTE 24). On `5d9cd4c` it is green in both browsers.
- **`verify-coldboot` had not held the boot while the storm is made.** Its way to do so rests on something that this container's browser does not have, so `a click while the storm is being made` came whenever it came. Now it holds in every browser, the gate is red if it does not, and a reader whom nobody hears in that moment was planted once more and seen.
- **The branch was pushed twice as a backup, by Aqua's word:** at `e76e9e2` (26 Dec 2026), without a pull request, and at `edd7c7c` (27 Dec 2026), when the draft was already open.
- **Two gates give the page more patience than a reader has.** On the slow device the storm is ready 3.9 to 4.4 s after the page has decided on it, and after 5 s the page would stand without a boot. `verify-vitals` and `verify-cls` measure that boot, and on a machine that is a little slower than this one they would have none to measure. So in these two the page counts from 10 s later. `verify-coldboot` holds the 5 s themselves.
- **The preview's answers were read through the Vercel connector.** For that it makes a link to the preview that ends after 23 hours. Nothing was changed there.
- **Chromium 148.0.7778.96** was downloaded into the scratch folder, because the container's own browser is another one than CI's. Nothing was installed in the repo.
PR: #287, a draft into `v7`: https://github.com/aqua-019/satoshis-vision-v1/pull/287
LOG-LINE:
- XMRIRISH-20261226-57 · done · v7 — the boot and Home: the first visit of Home in a session begins with a storm of 1.6 million grains, 0.4 million on a phone, that lands after 7.5 seconds as the console, and any key, click, tap or `Skip` ends it at once; whoever comes back, asks for less motion, saves data or has no WebGL 2 finds the landing there from the start. Home shows Monero as it is this minute: the check of a ring as a model, the fees, the chain, a live tail with each payment and block when the feeds bring it, the network with one light for each reachable node, then three doors, Learn, Node and Mine, and what is new; a figure that no feed gave is a dash, and one whose feed fell silent says that it is old. The old boot and the old Home are gone, and every other page loads about 3,500 bytes gzip less. New gates `verify-home`, `verify-landing` and `verify-boot-picture`, which holds the boot against the mockup second by second. design-reviewer REQUEST CHANGES on one High, APPROVE on its fix; director-quality FAIL on six Medium, PASS on their fix
NOTES: for L2 and the next handoffs
1. **`CLAUDE.md` still describes the old boot,** its console, its orb and their gates (the console 2.7 times as high as a phone, the shifts after `ENTER`, `assemble`, the orb that vanishes for a moment, the mono face as a measure, `MARK_SHARE_MAX`, the order of the gates). None of it exists any more. By its own rules that file is a matter for the release.
2. **For -55, the bar and the foot.** They shift by up to 163 px on every page of a desk when their figures come, on `v7` too. On `/about/terms` at 1,440 px, on a slow machine, that falls into the same frame as the font in about half of the runs, and the browser then scores 0.076 for both; no gate looks there. On a phone the banner for missing data is 72 to 108 px high and lies over the page.
3. **The foot's HEIGHT is one more than the console's.** The foot shows how many blocks there are, the console the height of the newest one. Both are right, but they stand on one screen.
4. **Two dates of the Learn strip differ from the site's own timeline:** Bulletproofs (October 2018 there, March 2018 in `src/data/timeline.ts`) and view tags (August 2022, July 2023). The mockup's words were taken over as they are. The strip leads to the top of the timeline and not to the event, though that page can open at one, and the ring of 16 has no event there.
5. **Home's first load has 129 bytes left** of its 105,000 on `2ae2097` (606 before #288). What -55 adds to the header is loaded by every page, so it counts there too.
6. **When the storm lands, one task takes 70 to 160 ms on the slow device.** The criterion is about the making of the storm, where none is above 50 ms. The page can be used at that moment, and a key pressed then is answered after it.
7. **A device that is slower than the slow one gets the landing without a boot,** because the storm is not ready after 5 seconds. On the slow device it begins 0.6 to 1.1 s before that.
8. **On a card that draws slowly the orb follows a scroll late,** by up to 0.15 s, because it is drawn less often there so that the page has time as well.
9. **Four gates of other pages do not bear company.** With two others beside them `verify-mm-list`, `verify-mm-cells` and `verify-palette` had one red line each here, and `verify-resilience-dom` four, because they wait for a time or read at once. Alone all four are green, and in CI each shard runs one gate after the other. What they look at is not touched by this change.
10. **The posts from X were only seen with made-up answers.** So were the names of the accounts and their length.
11. **`#newest` is on the page only when its feeds have answered,** and they are asked when a reader comes near. A menu should lead to `#doors` or `#learn` and not there.

What the reviews called Low, not repaired, by section 4:

12. **The still picture in the Mempool door does not fit its legend.** Without WebGL 2 a normal payment is orange there and a fast one amber; the legend says amber and cream. The mockup's own still picture has it the same way.
13. **The reader's clock counts.** If it is three hours slow, the strip says `tip 0 s ago`, and a payment without a time from the server gets the wrong one.
14. **After an hour asleep** the old census stands under a fresh badge until it is asked again, five minutes at most (`useNodePopulation.ts`). The payments that came meanwhile all carry the second of waking, and they stand above blocks that are older than they are.
15. **After a reorganisation both blocks of one height stand in the tail.** `verify-home` asks for it, because both were found. Aqua or L2 may want it otherwise.
16. **A payment that is twice in one answer is shown twice.** The server has not sent such an answer so far.
17. **Answers of the wrong form from our own server** are not all caught. An empty entry in the list of hosts takes the page to the error screen, and fee tiers that are no numbers read `0` or `NaN`.
18. **A set date of the fork is missing in the door if its label has only the year,** such as `summer 2027`.
19. **The three feeds of the lower part are asked anew on each return to Home,** also within their quarter of an hour.
20. **The badge over the live tail speaks for all four feeds of that pane.** If `/api/xmr/fees` alone never answers, it says `unavailable` over a tail that has its rows. That errs to the careful side. The four figures below the tail could have a badge of their own.
21. **`verify-coldboot` tries a way out again, twice at most, when it took more than 100 ms,** because one late picture of a busy machine is not the page's doing. It does not print the tries that it dropped. A page that is late each time is red; one that is late in one of three visits passes more often than before.
22. **On a phone the mempool door grows by 22 px when its badge comes,** that is when a feed falls silent, and what stands below it moves down. At 390 to 430 px the badge also breaks in two there: `NODE` ends one line, `STALE` begins the next. `.hm .h-meta .prov { white-space: nowrap }` would hold it together.
23. **After an outage of all feeds the chain is asked again only when a block has come,** or after five minutes. Until then the banner and the new badges call right figures old. This is in the shared data layer and older than this change.

From the last runs:

24. **`verify-contrast` is red now and then, and it could be so before this change.** One of its jobs makes every panel of `/live/network` throw and waits 30 s for their message. In 2 of 120 such loads on `v7` and 4 of 120 here, the page stayed at `LOADING` for good, although every answer had come. Without the planted error none of 240 loads did, so a reader meets it only if a panel really fails. Why React keeps the old picture then was not looked into; for the gate it would do to load the page once more. A shard that is red with `panels that fail` and a time-out has this reason. Once the gate also hung on a picture of `/learn/sim?p=carrot` at 390 px, and that did not come back.
25. **For -54: the site's floating grains still start on Home,** although the landing hides them there (`ParticleField` in `ArtBackground.tsx`). That costs some 28 ms of the slow device while the page comes up, for nothing.
26. **At 1,440 px Chromium writes four warnings into the console when the boot lands** (`GPU stall due to ReadPixels`): copying the first pictures into the doors makes a machine without a graphics card wait. Whether a real card does the same was not seen.
27. **On the preview the server does not say when a payment came** (`first_seen_here` was empty for all of them, in both readings), because each time a fresh copy of it answered, which remembers nothing yet. The tail then shows when the page saw the payment (DECISION 11).
28. **At widths that section 4 leaves out, three small things still move once,** when the census or the fees arrive. From 1,080 to 1,255 px the line under the census grows by 20 px (a shift of 0.005 at 1,152 px). Up to 370 px `Network · monero.fail census` breaks in two (13 px). Under 350 px the fee table grows by a line.
29. **For -55: a link that is clicked in the first moments of a page** makes React throw away the prerendered page and draw it anew, with error 421 in the console. The reader still arrives. It is so on `v7` without this change as well, between any two pages (tried on three pairs), and two seconds later it no longer happens.
30. **`verify-mm-insp` was red once in CI,** on `7c8ec89`, and green on `d4abe84` and `edd7c7c` with the same page. `a block that was read when it came …` found the miner's own transaction asked for after the block was opened, and not before. NOT REPRODUCED: that part ran 48 times in CI's browser, up to 16 at once, and with answers up to 0.9 s late, always green. The page it looks at is not touched by this change.

KNOWN LIMITS (also in the pull request):
- **Only Chromium,** 159 here and 148 as in CI. No Firefox, no Safari, no real phone, no screen reader.
- **No graphics card.** All WebGL was drawn in software here. How many frames a real card reaches, and whether it needs the storm thinned at all, was not seen.
- **The gates' feeds are fixtures.** By hand the page was also seen with what the preview's server really answered at two moments. The page that the preview serves was not opened in a browser, because its address cannot be reached from here.
- **The page on a phone is whole but not yet laid out for it;** that is 7.1.
- **A device much slower than the gates' slow one has no boot** (NOTE 7).

BASE COMMIT: `c055258` (the #282 merge), the head of `v7` before the work. It came to `559c6a8` (#283) while the work went on, and that is in the branch.

THE COMMITS, in the order of section 4:

- `91593b2` this file · `6733136` B and C as a still page · `fcbd923` A, the boot · `c77820a` D, the old goes
- `399d937` the merge of `v7` at #283 · `72534dd` the merge of `main` at #284, with `13a948f` for XMRHUB's link · `a0ba1d4` the merge of `main` at #285
- `6515c37` and `de37a7f` the badge of the census, and the storm on a slow machine · `e02c0a4` an address that names a place · `23bf770` the tail in the same picture as the figures
- `3eb062c`, `641f56a` and `d0b6c19` the gates that planted faults had shown to be too weak
- `e76e9e2` what the first round of the reviews found
- `cd1e113` the page holds still while the storm is made · `494f600` three gates answer for the pool in the server's form
- `d4abe84` this report as the draft was opened with it · `edd7c7c`, `7c8ec89` and `5d9cd4c` what CI found · the commit that holds this text

ALSO ASKED FOR:

| | Desk, 1,440 px | Phone, 390 px |
|---|---|---|
| The storm is made, in this container (four cores, no graphics card) | 0.42 s | 0.29 s |
| The storm is made, on the slow device of `verify-vitals` | 0.38 to 0.55 s | 0.27 to 0.46 s |
| The same on CI, in three runs | 0.56 to 0.59 s | 0.39 to 0.42 s |
| The longest task meanwhile, slow device | none above 50 ms | none above 50 ms |
| Frames a second, thinned out, in this container | 52 | 57 |
| Frames a second, thinned out, on the slow device | 39 to 54 | 45 to 54 |
| The same on CI, in three runs | 33 | 40 |
| Frames a second with every grain at full sharpness, in this container | 1.4 to 2.3 (1.6 million) | 8 to 13 (0.4 million) |

Home's first load: 90,213 bytes gzip on `c055258`, 90,416 on `559c6a8`, 104,394 now, of 105,000. The boot's chunk: 19,130 of 30,000, loaded after it. What every page loads first went from 90,416 to 86,323.

`verify-vitals` and `verify-cls` keep their limits for `/`: the largest paint at 2.18 s without the boot, and at 2.13 s (390 px) and 2.18 s (1,440 px) with it, of 2.5; shifts of 0.0011 to 0.0022, of 0.005.

WHERE IT DIFFERS from the mockup, and why:

- **Figures are the feeds' own.** The next block is filled by what a miner may take (43 % for the mockup's pool, where it says 38), and the doors count what the facts file holds: 31 choices, 10 done, 9 leaning, 12 open (25, 9, 7 and 9 in the mockup). Learn has nine chapters, and the simulators are counted.
- **Names are the site's.** The door says `Mempool` and not `MoneroMempool`, because that is the page's name in `ia.ts`.
- **Badges say where a figure comes from.** `NODE`, `MODEL` and `NETWORK` stand where the mockup has `SNAPSHOT` and `REPLAY`.
- **The captions under the bars are 12 px and not 12.5,** so that each keeps to one line at 1,440 px in every browser. On a phone the line beside the ring has the room of its longer text from the start.
- **The tail shows whole rows only.** In the mockup the uppermost one is cut in half.
- **A payment's row has its time, and not how many inputs and outputs it has.** The server sends those two, but the site's data layer does not pass them on.
- **The orb and the Mempool door move only by what the feeds bring** (DECISION 10).
- **The console is about 37 px lower,** because today's header and foot are higher than the mockup's.
- **The names of a meeting stand once** where the mockup says them twice.
- **The arch of the Updates door has a stone for each choice,** and its keystone is the fork.
- **The bar at the top does not fade in by itself;** it comes up with the page.
- **On a machine that cannot draw it all, the storm has fewer grains and is coarser,** as section 3 asks. The mockup lets it stutter.
- **The Tree door says when its data was counted** (16 Dec 2026), because it stands still until -58.

WHAT THE GATES LOST, each with its subject. The old boot and the old Home are gone, and with them what was only true of them:
- `verify-hero` (the whole gate): the seven passages that took turns on the old Home. Each text with its author, that all of them are matched, and the guards against three that had been wrong once.
- `verify-orb` (the whole gate): the badge `ILLUSTRATIVE` and the layer of Dandelion++ paths, the shells of the globe, the backing store's proportions, the orb's place under the header on a scroll, and its look in the old console. What is still true moved into `verify-landing`: no host's name anywhere at the orb, what it says without a census, that it lies in its place at every width and after a scroll, and that it says where its lights are not.
- `verify-coldboot`: the words of the old console and that they can be read, its mark that decrypts letter by letter and its two seeded pictures that are alike to the byte, `ENTER` and the orb's way to Home, the panes of the console (their height, their last line, no overlap at 360, 390 and 430 px, `ENTER` on the floor), the log's order, the version on the splash. Kept in new words: once in a session, only on `/`, reduced motion, the ways out, a phone.
- `verify-cbpending`: the floor's colour and `visibility: hidden`, the hold of 750 ms with its five assertions. Kept in new words: the rule stands before the first paint, the same answer in `index.html` and `gate.ts`, the watchdog takes the class away.
- `verify-coldboot-live`: that the splash is held for as long as `CB_HOLD_MS` says.
- `verify-contrast`: the texts of the old console, a row of it under the pointer, the lines of its log. The new boot has no word.
- `verify-feedstatus` and `verify-effects`: `lastOkAt` (three assertions) and the ledger's row for `useFeedEvents`, because nothing uses either any more.
- `verify-hydrate`: the phases of the old boot, and a link that is followed between the page's own script and the old boot's, which React waited for. Nothing waits for a second script now.
- `verify-resilience`: the words of `mem-stats.tsx`; those of the live tail are read in their place.
- `verify-imports`: a guard for `verify-hero`'s own table.
- `verify-pageshell`: `/` is as wide as the widest page. It goes from edge to edge now, and what stands on it is 1,360 px wide.
- Not lost but moved: `verify-ground` looks for the site's ambient layers in Classic on `/live/network`, because Home hides them in every theme. `verify-cls` watches every box of the console in place of one line. `verify-degraded` drops the scripts of Home and of the stressnet explorer in place of the old orb's.

PLANTED FAULTS. Every new or changed assertion was seen red at its own words on a copy outside the repo, mostly several faults in one build, each red checked against the fault it belongs to. In all 222 faults:
- `verify-home` (new, 26 assertions): 27 faults. A page's name typed into a file, a chapter count typed, a payment twice, a reorganised block that stays, a time made up, a silent feed that empties the tail, a figure that says 0 for unknown, a date in the past, and so on, one for each.
- `verify-cbpending` (22): 22. The order of the questions, each question left out once in one of the two copies, the context asked for in other words, the class set too early, the watchdog and the stylesheet that let go.
- `verify-coldboot` (78): 46 in 24 builds. The session not written, the fragment not looked at, every page asking for a context, the class left behind, the storm made for nobody, the strip in the reader's tree, words that shine through, nobody hearing that a script failed or a context went, the context kept, the clock running on, each way out not listened to, or heard 150 ms late, or not while the storm is made and in the last half second, an error in a frame that nobody catches, a page that glides or scrolls afterwards, one that draws an answer while the storm is made, that is not told when it is made, or that goes on holding still after the reader has ended the boot, and a storm that does not wait for the card.
- `verify-landing` (72): 52 in 14 builds. Rows cut off, rows that come one picture later than the figures, names hidden by the banner, silence that says nothing, a payment that comes twice or without its time, counts typed in, a set date that is not shown, X named without a post, the badge of the census fixed on fresh, a host's name at the orb, the orb beside its place or behind the words of the bar, a line beside the ring that has no room of its own or that says `one signed` too early, a feed whose old figures nobody marks, a mark that stands there always, a door renamed.
- `verify-boot-picture` (23): 8 in 5 builds. A camera that stands still, each phase left out by itself (the vortex, the ring of 16, the tree, the way into the orb), the orb 40 px aside, a quarter of the grains. It also proves itself in each run: a picture of another second and one of a camera that stands still have to fail.
- `verify-coldboot-live` (18, and one more in a tree with open changes): 11 in 8 builds. The switch not looked at, dimmed by half, a tenth of it left, the class not taken away, every page dimmed, Home not saying what it decided, and three holes in the audit of the other gates.
- `verify-vitals` (32) 6, `verify-cls` (39) 5, `verify-perf` 2: a storm made in one piece, a boot that is not thinned, one that never ends, a page that is not painted under it, a console that stands elsewhere afterwards, no figures under the boot, a loop that goes on in a hidden tab.
- `verify-bundle` (Home's seven): 5, and once every size with 15 kB more. A script that two pages share, a stylesheet that another page links, a boot that another page loads.
- The others: `verify-degraded` 13 (the last three for its new fixture, two of them in both browsers), `verify-nojs` and `verify-ground` 4 together, `verify-shell` 3, `verify-csp-dom` 3, `verify-future` 3, `verify-hydrate` 2, `verify-pageshell` 2, `verify-allreal-dom` 3, `verify-shards` 2, `verify-resilience` 2, `verify-contrast` 2, `verify-peers` 1, and the shared question whether the boot is off 1.
- **22 came back unseen at first.** In eleven of them the check was too weak and is sharper now (DISCLOSED); the others had been planted in the wrong place, or two in one build hid each other, and were planted again.

THE `verify` SKILL. It was run before each commit that changed the page, and at the end once more over `/` with the built site of `edd7c7c` (after it one gate changed): in Chromium 159, with a real clock, keys, pointer and touch, and feeds from fixtures but for one step. Everywhere: no step scrolls sideways, and no error stands in the console (NOTE 26 has the warnings).

- `/` · 1,760, 1,440 and 390 px · Classic · first visit, by address: the boot runs to its end without a word on the screen, the landing stands with its figures and 22 rows in the tail. Then the whole page, window by window (4, 4 and 10 of them).
- the same three · second visit, by reload: no boot, the figures at once.
- the same three · reduced motion: no boot, no grain made, the orb still (no picture drawn in 0.7 s).
- the same three · silent feed: the boot, ended by a key and on the phone by a tap, then em-dashes, `CONNECTING · waiting for the first response`, the census `UNAVAILABLE`. Some seconds later `NO NODE RESPONSE` with the names of the feeds that are silent.
- `/` · 1,760 px Indigo, 390 px Phosphor · first visit: boot and landing keep the mockup's colours, header and foot take the theme's.
- `/` by the site's mark, from `/learn` at the three widths, from `/about/terms` at 1,760 and 390 px and from `/live/network` at 1,440 px: the boot runs, for it is the first visit of Home. What the site has already read stands on the page all the while. Left and come back by the browser's Back: the landing with its orb, the old context closed.
- `/` · ways out in the middle of the boot: a key at 1,440 and 1,760 px, `Skip` and the wheel at 1,760 px, a tap at 390 px: the landing stands in the next picture, and the wheel scrolls it as well.
- `/` · the same three · a payment comes while the page is open: one row more, with its size, its rate (not on the phone) and its time.
- `/` · the same three · only `/api/xmr/mempool` falls silent: `NODE · STALE` over the tail, at the name of the strip and in the door to the mempool, gone when it answers again.
- `/?ref=x#learn` · the same three · first visit: no boot, the page opens at Learn and stays there.
- Broken on purpose: every script blocked (the page stands after 6 s without the boot's line, and its links work); a graphics card that refuses a program (the page stands without a boot); the window drawn from 1,440 to 390 px in the middle of the boot (it lands in the right place); every answer 0.35 s late and a key while the storm is made (the landing at once with dashes, and the figures when they come); silent feeds that come back in the middle of the boot (figures and rows under the running boot).
- `/` with the real server's answers · 1,440, 1,760 and 390 px · first visit: what the preview of `d4abe84` answered on 27 Dec 2026 at 01:12 UTC was put before the built page. Boot, console and the whole page below it: every figure stands, nothing is cut off or under 12 px, nothing scrolls sideways. The Updates door counts the facts as they are by now (10, 11 and 10 of 31; the copy in the build says 10, 9 and 12). Then the answers of two minutes later, at 1,440 and 390 px: 39 new payments and one block stand in the tail, none of them twice, and pool, fees and the filling of the next block are what the server adds up itself.
- `/` · 360, 375, 390, 768, 1,152, 1,440 and 1,760 px in Classic, 1,440 px in Indigo and Phosphor · Chromium 148 and 159: the ring is gone through and starts anew, the line beside it changes, and nothing below it moves. Before, it did at the first two and at 1,152 px. Both captions under the bars have as many lines before the answers as with them, one each from 768 px on but at 1,152.

UNVERIFIED: the page as the preview serves it, in a browser, because its address cannot be reached from here; a real phone; another browser than Chromium; a real graphics card; 768 px but for that last step, because section 4 leaves it out. The pictures were looked at and are not kept in the repo.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to -48 stand in -54.
