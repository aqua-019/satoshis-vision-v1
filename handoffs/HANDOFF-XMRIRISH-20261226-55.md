---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-55
branch: claude/focused-pasteur-3wi7u4
base: v7
status: done
archived: false
mode: normal
outcome: "Five words, one row, one map and one door lead through V7, and every page is two presses away from every other."
written_by: cowork
owner: claude-code
---

# HANDOFF — the navigation of V7

Base: the head of `origin/v7`. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-55.md` first. The pull request goes into `v7`, never `main`.

-51 is still at work and lands on `v7` while you do. So begin with new files (the list, the row, the map, the door). Before you change a file that exists already, fetch and merge `origin/v7`. If -51 is not there by then, go on without it and merge it before the draft.

Attached: `V7-pages.zip`, 4,289,645 bytes, SHA-256 `78f047139895a5d635e5ec2369437930a08780b2f5b327275d65a51de4fde031`. It holds the 30 approved pages with their sources, 222 files. Check both before you use it. Without the file, STOP and ask for it.

Visible on `v7` previews only, until V7 is released. At the same time run -54 (the ground for the pages), -56 (facts, into `main`), -57 (boot and Home) and -58 (the Tree).

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **A visitor always knows where he is, what else is here, and where to go next.**
- **Every page is two presses away from every other,** on the desk and on the phone, and there is one name for each page.
- **It looks and works as approved.**

## 2 · CONTEXT

Visitors of V6 praised what they found and lost their way between the pages. Aqua ruled the new navigation final on 26 Dec 2026. The same day he ruled **Classic the look of V7**: the default for everybody, with Indigo and Phosphor as a choice beside it.

- **Today:** the menus have 56 entries, 36 of them under Learn, and five names lead to two pages each. The header also carries two prices, a status, the version, a panel for the looks and the search.
- **New:** 31 pages in one reading order, no name twice, the longest list nine.
- **In the attached file:** `kit/nav.js` with `SITE`, the one list of names, lines, colours and search words. `kit/nav.css`. `img/th-*.webp`, 31 small pictures, 92 kB together. `img/nx-*.webp`, 31 wide ones, 885 kB together. `SHEETS.md` with the address of each page. No address changes.
- **In the repo:** `src/nav/ia.ts` feeds `NavTop`, `BottomTabBar`, `SectionSheet`, `CommandPalette`, `Crumbs`, `SitePage`, `Under` of the Updates page and Home's counts. `registries.mjs` copies names by hand. Tab strips stand on `/monero/*` and `/learn/*`. `CommandPalette` is fetched with the first `⌘K`, sits on `V6Modal`, and knows how to look up a block and a transaction without ever writing a transaction's id into an address.
- **The gates that hold the old one:** `verify-ia` §7 to §7c, `verify-nav` §7 to §10, `verify-shell` §5, all of `verify-palette`, `verify-mobile` §3 and §10. A few lines in `verify-protocol`, `verify-motion`, `verify-coldboot`, `verify-cls`, `verify-v508`, `verify-nojs`, `verify-vitals`, `verify-bundle` and `verify-terms` look at the old header, too.

## 3 · SCOPE

**IN**

**A. One list.** `ia.ts` is it: word, id, name, address, line, colour and search words of each page, in reading order, as `SITE` has them. It keeps its shape (`label`, `path`, `blurb`, `cols`, `items`), so that what reads it goes on working. Names are typed there and nowhere else. **The tree is not built yet:** until its route exists it stands in no row, no map, no door and no count. The one who lands second, you or -58, takes that line away.

**B. The header.** The mark leads Home. Then **Live · Learn · Explore · Updates · Take part**, and `All pages ⌘K` at the right. A word leads to the first page of its list. Under the words, one row with the pages of the word that you are in, the open one marked, hung under its word.

- Pointing at another word for 130 ms, or its focus, shows that word's row instead. Leaving the header brings the own row back after 260 ms. Nothing drops over the page.
- With the keyboard: the arrow down goes from a word into its row, left and right move along, Escape goes back to the word.
- On About's pages the row shows Sources, Mission and Terms, and no word is lit. On Home and on the 404 page there is no row until a word is pointed at. On a simulator's page Simulators is marked and the simulator's name stands after it.
- Words 54 px, row 44 px, in the static HTML from the start. `--head` on the root tells every page how high the header is.
- Where a page has a strip of its own that stays in view (the Updates page, the mempool), the row rolls up while the page is read downwards, and comes back on the way up.

**C. The map,** behind `All pages`, `⌘K` and `Ctrl K`. All 31 pages with picture, name and line, in six columns. `Where to?` has the focus.

- Typing lights up the pages that fit. The one whose name begins with what was typed comes first, and Enter opens it. On a phone only what was found is shown.
- A line under the field shows what is no page: the simulators, Home, a block by its height, a transaction or block by its id. The lookups do what `CommandPalette` does today, word for word: **an id stands in no address, no history, no store and no attribute.**
- **The colours.** Classic is what everybody gets who has not chosen. Indigo and Phosphor stand beside it as small buttons at the map's foot, as in the mockup, and nowhere else: not in the header, not among the pages, not in what the field finds. They change words and lines, never a picture. What a visitor had stored still counts, before the first paint. The panel for the looks goes, and with it calm, busy and chaotic, because the pictures take the place of that background.
- One dialog, as today: focus stays inside, Escape closes, the focus goes back.

**D. The door** at the end of what scrolls, on every page but Home and the 404 page: one wide picture with the name and the line of the next page, `← ` with the one before, the line of grains with this page's grain lit, and `Page n of 31`. The last page leads Home. A simulator's page has the door of Simulators.

**E. The phone,** up to 900 px as in the mockup: the five words in a bar at the bottom, the row under the mark to swipe, the same map and the same door. `BottomTabBar` and `SectionSheet` go.

**F. The foot,** as in the mockup: the time, the state of the feeds, the release with its link of today, Sources, Mission, Terms. Height, hashrate, pool, ring and fork leave it, and so do both prices and the status in the header. Home, Network, Markets and the mempool have them. The region that tells screen readers of a broken feed stays.

**G. What says the same twice goes:** the tab strips on `/monero/*` and `/learn/*`, and the line with the path above a title.

**H. Without a script** the words and the row are links, and the foot holds all pages by word in a `<noscript>`, to which `All pages` leads.

**I. Ahead of time:** when the door comes near, or a name is pointed at, the next page's script is fetched, not on saved data. The map's code, words and pictures come with the first press or when its button is pointed at.

**OUT:** `App.tsx`, `routes.mjs`, `prerender`, `ids.ts`, `src/stage`, `src/v7`, the backgrounds (-54) · `src/coldboot`, Home (-57) · the list on `/about/site` (-59 takes it away) · the strip of protocols on `/future/protocol` (-52) · the left rail (-62, -63) · the finished layout for phones (7.1).

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** no address changes, every redirect holds · one `h1#page-title` on a page, focus and scroll after a change of page as today · the browser speaks to the site alone · no text under 12 px or under 4.5 to 1.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -55. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- Work in this order, with a commit for each: A, C, D, B with F, E with G and H, I.

**For this change.**

- Open the mockup beside your page: `kit/nav.js` shows every state. Port the look, not its code.
- `SiteLayout.tsx` is touched by -54 too. Keep your lines there few. In `verify-bundle` change only what your files need.
- The first load of no page grows by more than 300 bytes. `NavTop` gets smaller. The map is a chunk of its own, 9,000 bytes gzip at most, without its pictures.
- No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] Each page stands once in the list, no name twice, each address opens that page, and each route but Home, the 404 page, a simulator and a transaction is in it. The names in the row, the map, the door and the foot are the list's. Fails when: one is typed elsewhere.
- [x] On every static address the word and the page are marked, in the static HTML and after the takeover, at 390 and 1,440 px. With scripts blocked every page can be reached from every page.
- [x] Pointing for 130 ms shows a word's row and hides nothing of the page. A pointer that only crosses the words changes nothing. The keys do what B says.
- [x] In the map, Enter opens for `node` Node, `fee` Network, `price` Markets, `mine` Mine, `law` Legality, `fork` The upgrade, `satoshi` Quotes, `donate` Mission, `privacy` Overview, `seraphis` Seraphis, `view key` Carrot. `decoy` shows Time tide. A word that fits nothing says so.
- [x] `3836454` opens that block. An id of 64 characters opens in the mempool, and afterwards it is in no address, history entry, store or attribute.
- [x] Who has not chosen gets Classic: with scripts blocked, before the first paint, after the takeover, and when the store holds a word that is none of the three. A colour that was chosen in the map stands after a reload before anything is painted, and one stored by V6 still counts. Only the map's foot offers a colour. Fails when: a second place does.
- [x] Following the door from the Mempool visits every page once and ends at Home. Back returns to where the page was left. `Page n of` is right everywhere.
- [x] At 320, 360, 390 and 430 px no word of the bar is cut, each target has 44 px, the open page is in view in the row, nothing scrolls sideways, and the bar covers neither the door nor the foot.
- [x] No page moves while the header comes to life, and `verify-cls` keeps its limits. No picture of the map is fetched before the map is asked for, and no door's before it is near.
- [x] On the Updates page and the mempool the header and the page's own strip take no more than 110 px together while reading.
- [x] `design-reviewer` gets ten errands and only the header, the map and the door, no address bar, at 1,440 and 390 px: the price, run a node, is it legal here, when is the fork, a block by its height, the donation address, what is Carrot, a simulator on fees, the terms, back to where I was. None takes more than two presses and one word typed.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/`, `/live/mempool`, `/monero/attacks`, `/learn/sim?p=decoy`, `/future`, `/operate/node` and `/about/terms`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` also compared every state with the mockup in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the lookups, the focus and what is fetched when. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-nav.mjs` says, these one after the other: `verify-nav`, `verify-palette`, `verify-shell`, `verify-mobile`, `verify-nojs`, `verify-hydrate`, `verify-cls`, `verify-vitals`, `verify-motion`, `verify-protocol`, `verify-coldboot`, `verify-terms`, `verify-contrast`, `verify-mm`. The others are left to CI.

## 7 · REPORT

STATUS: done. Five words, one row, one map and one door lead through V7, on the desk and on the phone, and every page is two presses away from every other. Where to look first: DECISIONS 4 to 11, because later pages build on what the header says about itself, and because there I chose where the handoff leaves it open · NOTES 1 to 4, for -58, -54, -57 and -59 · NOTES 13 to 20, what the review found of low weight and is not repaired. One thing needs a hand: the first press on "All pages" on a real iPhone, to see whether its keyboard comes (DECISION 11).
MODEL: the lead on the session's configured model, which wrote the code and the gates alone. `design-reviewer` and `director-quality` on the models pinned for their seats, no override, and the MODEL line of each return agreed with its pin. At the start seven `test-engineer` seats read which gate asks what of the old navigation; they changed nothing, and their returns have no MODEL line. No fallback, no writing worker.
EFFORT: `design-reviewer`, `director-quality` and `test-engineer` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 16 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Two boxes need a word:
- *No finding of Medium or higher is left:* none that I know of. But one of round 1, the fonts at a first visit, is answered and not mended (DECISION 18, for L2 to overrule). And the last look of each kind ended with some that were mended after it, which no reviewer has seen (REVIEW).
- *The donation address,* one of the ten errands, ends at the Mission: the site names no address, only the link to Kuno (NOTE 22).
REVIEW: two rounds, each seat in a fresh context, with no word of what the other had found.
- **Round 1, on `0c5552b`.** `design-reviewer`, the ten errands with only the header, the map and the door at 1,440 and 390 px: REQUEST CHANGES, High 1, Medium 2, Low 4. `design-reviewer`, every state beside the mockup in Classic, with one look each at Indigo and Phosphor: APPROVE, Low 4. `director-quality`, the lookups, the focus and what is fetched when: GATE: FAIL, Medium 5, Low 2; "the lookups themselves pass: an id is held in fewer places than before". The High and all Medium are mended (`8a3fbf2`, `84d039f`), but for one: the fonts at a first visit. DECISION 18 answers it with a reading of the handoff. That is mine, and round 2 was asked not to judge it. One Low, a line of the door at 4.2 to 1, is mended too, because section 3 pins 4.5.
- **Round 2, on `84d039f`,** what had changed since. `design-reviewer`: the five points it had to look at are mended; REQUEST CHANGES, Medium 2, Low 1 (on a phone the page that Enter opens could lie under the keyboard, and an iPhone would bring none at the first press). `director-quality` on the same three subjects: the repairs hold, "GATE: FAIL. One Medium is left" (a page that is loaded anew for the map was not called off when the reader went on). All three are mended (`ba609ed`).
- **The gates,** by `director-quality`, their first look in round 2: "GATE: FAIL", Medium 5, Low 2: seven faults that no gate noticed, the site itself right in all of them. Nothing that `verify-contrast` measured had fallen away, and no limit had moved. Their second look, on `426d3b7`, at what had changed since: the five are closed, and fourteen faults planted in the page's last repairs turn red; "GATE: FAIL", Medium 3, Low 3, each Medium another cause of a harm of the first look, the site right again. The three are closed (`7eda762`), and each was seen red. The Low ones are in NOTE 20.
- **No reviewer has looked at the last repairs,** the page's in `ba609ed`, `2af5ac0` and `81a7da3` and the gates' in `7eda762`, because the two rounds are used up. Each has an assertion that was seen red, and I tried the page's by hand at both widths in both browsers.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Round 1, `0c5552b`: High 1, Medium 7, Low 10. `AllPages.tsx`: three-presses-on-a-phone (High) · `AllPages.tsx`: back-leaves-the-map · `V6Modal.tsx`: focus-scrolls-to-the-top · `V6Modal.tsx`: shift-tab-leaves-the-box · `NavTop.tsx`: a-failed-load-stays · `styles.css`: notice-hides-the-title · `Door.tsx`: picture-of-another-door · `styles-nav.css`: fonts-at-a-first-visit (DECISION 18).
- Round 2, `84d039f`, the page: High 0, Medium 3, Low 3, none of them a fingerprint of round 1. `all-pages.css`: enter-opens-under-the-keyboard · `NavTop.tsx`: no-keyboard-at-the-first-press-on-an-iphone · `NavTop.tsx`: the-new-load-is-not-called-off.
- Round 2, `84d039f`, the gates for the first time: Medium 5, Low 2. `verify-cls.mjs`: header-grows-above-900 · `verify-palette.mjs`: a-setter-by-another-name · `verify-palette.mjs`: an-id-inside-a-store · `verify-nojs.mjs`: all-pages-on-one-page-only · `verify-nav.mjs`: the-row-after-a-press.
- The gates' second look, `426d3b7`: High 0, Medium 3, Low 3. `verify-palette.mjs`: comments-that-take-code-with-them · `verify-palette.mjs`: a-database-that-the-map-opens · `verify-nav.mjs`: the-row-among-the-protocols.
- The commands of section 6, on `7eda762` and `2af5ac0`: two reds, both from the repairs of round 2. `NavTop.tsx`: a-method-that-main-forbids · `NavTop.tsx`: a-press-in-the-map-shuts-it.
- Medium and higher went from 8 to 3 for the page and from 5 to 3 for the gates, and no fingerprint came back. All of them are mended now.
DECISIONS:
1. **Ruled by L2 on 26 Dec 2026:** the tree is one of the 31 pages. Until its route exists every count says 30. A simulator is in no list. The names move into `ia.ts`, the ids may stay where they are.
2. **Ruled by L2 on 26 Dec 2026:** `v7` (#283) and `main` (#284) were merged into this branch, in that order. In `verify-future.mjs` v7's side stands in both places, and `SITE_PR` and LOG are as `main` has them. Four more files clashed with `v7`: `EduTabs.tsx` and `MoneroTabs.tsx` kept both lines (both files went with G), the old search's block stays out of `styles.css`, and `verify-contrast.mjs` is v7's, with its places for the menus, the search and the looks panel pointed at the new ones. What each of them became stands under THE GATES below. #285 came from `main` later, without a clash.
3. **Ruled by L2 on 26 Dec 2026, for later clashes:** both sides stay where both can stand, and this branch's where this handoff takes away what the other side changed. A stop only where neither fits. There was no such clash.
4. **What a later page needs to know.** The header says how high it is: `--head` (54 px, the row and the safe area) and `--row`, `--bar` for the phone's bar, `--stick` for what is to stick under the header where the document scrolls. `--head` does not change while the row is rolled up; `data-up` on `<html>` says that it is, and what hangs under the header moves by `translate` with `--row`, because a changed `top` is a layout shift. A page says in `routes/shell.ts` with `rolls: true` that it has a strip of its own. Another one whose picture begins under the row can do the same.
5. **The row is solid by itself and in the static page.** The script makes it clear at the very top of a page. So a page without a script, or before it, never has words on a picture.
6. **A jump counts as the place where reading begins:** by the address, by Back, by a link to a place on the page, or by one single step after opening. The row stays there, or comes back. It also stays while a word was asked for or the keyboard is in the header.
7. **What comes ahead of time is held back on saved data alone.** Until now a phone with four cores or fewer did not fetch ahead either; the handoff names saved data only.
8. **If the map's script or its stylesheet cannot be had** but the site answers (the header asks it for `robots.txt`, its smallest file), the page is loaded anew, once for each press, and the map opens there by itself. A browser may keep a failed script as failed for as long as the page stands (Chromium 148 does), so asking again in the same page is not enough. Without a connection the page stays as it is, and the button has the focus. The map is there for who waits for it: another word, Escape or Back before it has come goes on without it, and a load that has begun for it is stopped. The old search put the fallback screen in the place of the page.
9. **The list of simulators** keeps its names in `views/protocol-meta.ts`, and the map reads them there. Everything else that is named by the row, the map, the door, the bar, the foot, Home, `/about/site`, the fallback screen and the static page comes from `ia.ts`.
10. **The path above a title goes on every page but Home,** which is out of scope and keeps what it shows. What the line said besides is still said: Markets' freshness stands in the small line of its header, Network's target and fork in its panels, the partners' and the protocols' number in their headers. Only Learn's blinking "PRIVACY IS NOT OPTIONAL" is gone.
11. **The field of the map has the focus on a phone too.** The mockup leaves it without up to 900 px, but then a block by its height or a simulator takes three presses there, one more than section 5 allows. The keyboard lies over half of the window. So there the page that Enter opens stands above the others that were found, three simulators instead of six stand under the field, and the first pull at the pages puts the keyboard away. Safari on a phone brings its keyboard only for a focus that is given within the press, and at the first press the map's script is still on its way. A field that nobody sees takes the focus until then, and goes when the map has come. What is typed anywhere in the dialog goes into the map's field.
12. **Without a script** the button "All pages" is hidden and a link stands in its place, to the list in the foot.
13. **A thirteenth font file,** the italic of the mockup's names, under a name of its own (`Newsreader Voice`, 24 kB). Under the family's own name `/future` fetched it with the page.
14. **Every note that a page is loading is as high as the window,** so that door and foot never come into view before the page and are pushed away by it.
15. **Back closes the map** and goes to the page before. It stood open over that page at first.
16. **The notice of a feed that is down is one short line up to 768 px** ("DEGRADED — showing the last good values"), because its four lines lay over the page's title now that the path line above it is gone. A screen reader gets the whole sentence.
17. **The mark is set in 700 and not in 600:** the mockup has no file for its 600 and thickens the 500, which looks like 700, and the pages load that file already. That saves 22 kB at a first visit.
18. **"First load" is read as `verify-bundle` measures it** and as -47 and -48 gave it: script and styles, packed. It gets smaller on every page. Fonts are not in it. Geist 500, the weight of the words, the row and the names, is a file that most pages did not fetch before: 13 kB once, then it is in the browser's store.
LEDGER-LINE: none proposed
INFERRED:
- "Names are typed there and nowhere else" is about pages. The simulators' names keep their place in `views/protocol-meta.ts`, as L2 ruled, and the map reads them there.
- A transaction's address shows the Mempool, so it has the Mempool's word, row and door.
- "First load" is `verify-bundle`'s measure (DECISION 18).
- "At the end of what scrolls": on the Mempool from 769 px that is the page's own box, so door and foot stand in there.
- A step of the wheel or a swipe is no press. Where an errand needs one it is said.
- The words, the row and the bar are the same links for everybody: a word leads to the first page of its list also when its own row is open.
SCOPE SWEEP: 180 files beside this one: 79 in `app/src` (7 new, 11 gone, 1,426 lines fewer), 62 pictures and one font, 36 gates and their helpers (648 lines fewer), `app/index.html` and `vite.config.ts`, which writes the links of the fallback screen from `ia.ts`. `App.tsx`, `scripts/` (`routes.mjs`, `prerender.mjs`), `src/coldboot`, `src/stage`, `src/v7`, `ids.ts`, `vercel.json`, `package.json`, the workflow and the shards are as in `v7`. Eight more files (`api/`, two handoffs, the LOG) came with `main` and are as they are there. Touched beside the scope, each for one reason:
- `pages/home/sections.ts`: Home counts the simulators where they are registered, because they stand in no list any more. The numbers on Home are the same.
- `design/AmbientField.tsx`, `design/ArtBackground.tsx`: calm, busy and chaotic went with the panel for the looks; the background is what "busy" was, which was the default.
- `design/ChromeStatus.tsx` and its rules in `styles.css`: the notice for missing data (DECISION 16).
- `pages/future/V6Modal.tsx`, which the dialogs of Updates and of the partners use too: a variant for the map, the Tab key and radio buttons, the box itself as a stop, and a focus that goes back without scrolling.
- `moneromempool/`: door and foot inside the page's box, what sticks under the header, the map as its search, and two faults that the door brought to light (DISCLOSED 2).
- Comments alone in fourteen files that named the old header, its search or its panel.
DISCLOSED:
- **My own faults on the way,** found by a gate, by walking through the pages or by the review, and mended before the draft: Tab through what stays in view moved the page on by a window's height a step · the row came one frame too late for the keyboard · the note "loading …" was 100 px high on a wide screen, so door and foot were pushed away by a simulator · `/future` fetched the names' new face with the page · the door jumped on a simulator's page · the inspector's sheet floated 46 px above a phone's bar while the row was rolled up · the three presses, the hidden title, Back, the page at its top, Shift Tab, the dead map and the wrong picture of the first review · the page under a phone's keyboard, and the map that came to a reader who had gone on, of the second.
- **Three faults of the page that are older than this work** came to light with it and are mended here, because the door or the foot stands where they show: the Mempool's table drifted by 1 px with each new block at some widths, because half pixels were lost · a long group that was folded under the pointer kept the table from taking new blocks · placeholder rows of Markets hung 586 px below the foot on a phone.
- **Checks that I touched beyond the new names:** `verify-orb` §8 had lost its subject and stayed green · `verify-contrast` took a box that scrolls and ends where the window does for one that is cut away · `verify-motion` asked from outside what was moving, and on a busy machine the slide was over by then; the page writes it down itself now · `verify-vitals` skipped where its button was missing, and fails now · `verify-superstress` found its `<noscript>` in the words of a comment.
- **Bounded waits.** Where an assertion says that something does not happen (no second reload, nothing opens without a connection, the page does not move) the gate waits 200 to 700 ms, because an absence is no state that one could wait for. Each of them has a comment that says so.
- **The gates' first list said more than the gates held.** Their first look, in round 2, planted seven faults that no gate noticed: five of them (the header above 900 px, the colours, the stores, "All pages" without a script, the phone's row) concern done-criteria and are closed; the reviewer's own faults turn red now. The site was right in all of them.
- **A part of `verify-palette` that I wrote last waited for ever** when its own fault was planted. It ends after ten seconds now and is red.
- **Changed after the reviews, because the commands of section 6 were red twice.** Both come from the last repair of the page, `ba609ed`, which no reviewer has seen, and I had not run these two gates on it before. `verify-addresses`, which came with `main` (-56), allows a page no other method than `GET`, and the header asked with a `HEAD` whether the site answers; now it reads `robots.txt` (`2af5ac0`). And `verify-contrast` chooses a colour in the very moment in which the map is there: a press in that moment, as the second one of a double click, still counted as one of a reader who goes on without the map, and shut it. The listener ends now in the commit that brings the map (`81a7da3`), and `verify-palette` asks for that by itself. Both were tried by hand at 1,440 and 390 px in both browsers, their faults were seen red, and section 6 was run again from the top each time.
- **I had repaired points of low weight** (one of NOTE 18, three of NOTE 20), against section 4, and took them back before the commits.
- **Load on this machine.** `verify-resilience-dom` fails in part C here while other browsers run, on `v7`'s own build as well (three of three, side by side); alone it is green, as in CI. `verify-mm-cells` and `verify-mm-list` had one red line each while a dozen processes ran beside them, neither of them one that I changed; alone they are green, 155 and 163.
- **The branch was pushed as a backup** after each step, without a pull request, as section 4 allows.
- Comments in `verify-bundle.mjs` and `verify-cls.mjs` still tell how the old header's budgets came about. They are history and name what is gone.
PR: #289, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/289. It was opened on `81a7da3`, and after it came section 7 and its boxes alone
LOG-LINE:
- XMRIRISH-20261226-55 · done · v7 — the navigation of V7: five words, one row under them, one map behind `All pages` and `⌘K` and one door at the end of every page lead through 30 pages with one name each, and every page is two presses away from every other, on the desk and on the phone, where the menus had 56 entries and five names led to two pages each; who has not chosen a colour gets Classic; no address changed, and without a script the same links and a list of all pages stand in every file; `verify-ia`, `-nav`, `-palette`, `-mobile` and `-nojs` hold it
NOTES:
**For the other handoffs**
1. **-58, the tree:** its line, colour, search words and pictures are here already. One filter in `section()` of `nav/ia.ts` leaves it out; whoever lands second takes that line away. The counts, the door's order and "Page n of" follow by themselves, and `verify-ia` turns red as soon as the route exists and the filter still stands.
2. **-54, the ground:** in `SiteLayout.tsx` this branch has the header, the bar, and door and foot inside the Suspense. The Mempool has its own door and foot inside `.mm`, because the page scrolls in there. What the header's variables mean stands in DECISION 4.
3. **-57, boot and Home:** the inline script of `index.html` still names `.nav-noscript` and "NavTop's six `<button>` triggers" in a comment; its hash is pinned, so it was left alone. A comment in `coldboot/Orb.tsx` names `.topbar`. Home keeps its small path line and its own words. Geist 500 is above the fold on every page now: a preload would spare the header's words the 5 px that they slide once, at the first visit.
4. **-59:** the list of all pages on `/about/site` stands as it was, from the new list. **-52:** the strip on `/future/protocol` stands. Seven files in `src/protocols/` import `NavTop` and `Crumbs` without using them, as before.
5. **The count of L2 and mine:** the address that was one too many in my question was not `/learn/sim`, which I had left out already, but `/learn/journey`, the second address of the page at `/learn`. The result is the same, 30.

**What a reader may meet**
6. In a tab that is older than the last deploy the first press on "All pages" loads the page anew, because the map's file is gone, and the map opens by itself. A word's link does the same, as every link did before.
7. In a browser that does not know `scroll-initial-target` (Firefox, Safari), the phone's row begins at its left end until the script comes, and stays there without one.
8. From 769 to about 900 px the notice for missing data takes two lines and covers the small line above a title, as it covered the path line before. At the very top of Updates it lies over the page's own strip, as before.
9. In Chromium 148, which puts letters on whole pixels, a row hangs 3 to 4 px right of its word's letters; in 159 it is 0.5 px at most.
10. Without a script the foot says CONNECTING, as the header's status did.
11. Whoever folds a long group on the Mempool with the mouse lands at the page's end, as before. That end shows door and foot now.
12. The pictures of map and door are immutable for a year by their names (`vercel.json` says so for every `.webp`): a new picture needs a new name.

**Found by the review, of low weight, not repaired**
13. **Searching:** words that carry nothing find nothing ("run a node", "what is carrot", "how to buy", "terms of service"), as in the mockup; leaving them out is a small change in `AllPages.tsx`. "wallet" shows Jamtis first, "about" The upgrade, "history" not the Timeline, and "donation", "anonymous", "traceable" and "ring size" find nothing: the words are the list's. What stands under the field does not say that it is a simulator ("Auction · Mempool fees").
14. **Pointing:** a slow move from a word to a page far at the right of its row (more than about 0.8 s) rests on the next word for more than 130 ms, and the row changes. A word that gets the keyboard's focus within 260 ms after the pointer has left the header loses its row to the page's own.
15. **The door:** the thin ring round it, when it is pointed at, lies under the picture and is not seen, in the mockup either; the picture's slow growing and the ring for the keyboard are. On a phone the glow of the lit grain is cut off straight on the first and the last page.
16. The line under the lit word has the page's colour of the list. The mockup draws it in the colour of its own sheet, which is another one on Node, Protocols, Tech and Legality.
17. Coming to Demand inside the site, the door is near while the page's text is on its way, so Market's picture and script are fetched then already.
18. **The map on a phone:** a finger that is dragged along the field, as to move the cursor in it, puts the keyboard away as well. What is typed before the map has come is lost. Up to 900 px the Tab key goes on in the order of the list, while the page that Enter opens stands first.
19. **A page that was loaded anew for the map** stands at its top, as after any new load, and when the map is closed the focus is on the page and not on the button. Who leaves for another site with Back while that load is on its way finds the map open at the next visit of that page in the same tab.
20. **Gaps in the gates,** where the site itself is right: none looks at the end of a page from 769 to 900 px, where the bar would cover the foot if its room there went · none asks for the dash that stands for the time in the static foot, though the waits of the gates take the time there as the sign that the script runs · none presses Back while the map's script is on its way · `verify-nojs` takes a list for good that is there but not painted, or whose end cannot be scrolled to · `verify-nav` §17 measures the box of the page and not its title, and goes on where the script does not come in time.

**Seen by the reviewers, older than this work or another handoff's**
21. **-57:** Home's cards still say Monero, Learn, Future and Operate. Its card "Learn" leads to `/learn`, which the header has under Explore, and the header's Learn leads to `/monero`. The 404 page says "Try the nav above", and a phone has the words at the bottom.
22. There is no donation address on the site, only the link to Kuno. The errand ends at the Mission, where it stands.
23. **7.1:** on a phone `/learn/sim?p=…` shows the picker of 21 first and the simulator below it. The clover takes `/about/site` for 3.4 s when one arrives.
24. A double click on "All pages" opens the map and shuts it again, because the second press falls on "Close" or beside the map; so did the old search. Two presses on two links within 20 ms: the first wins. A page's own stylesheet that failed once is not asked for again until a reload. Ctrl K opens the map over the boot, as it opened the search. The code for the last three is as it was. The notice for missing data says "the last good values" also where no value has come yet, as its long sentence did.
25. The id of a lookup stands in the path of its request to this site and in the browser's `performance` entries until a reload, as before.
26. **Some twenty gates read less than they seem to.** They take comments out of a source file with a pattern that begins at `/*`, and the text `/api/*` on the Sources page is such a beginning: lines 162 to 360 of `SourcesPage.tsx` are not looked at by them, `verify-legibility`, `-origins`, `-roles`, `-contrast`, `-govern`, `-tor` and `-prng` among them. `verify-palette` reads whole files now. The others are a small piece of work of their own.
27. **With -57 (#287, as it stood at `d4abe84`), for whoever is merged second.** Eleven files clash, and none of them in what a page does. Gone in both: `design/ThemeToggle.tsx` (went here), `pages/home/sections.ts` and `verify-orb.mjs` (went there). Both sides: the imports of `verify-lib.mjs` and `vite.config.ts`, and the two blocks of `verify-bundle.mjs`, which both call themselves 3d; its `siteCss` leaves out `MAP_CSS` as well, and the lower limit for the first script is the one to keep. `verify-allreal-dom.mjs`: theirs, without the foot, which has no figure of the pool any more. `verify-future.mjs`: either. The rest is comments (`siteVersion.ts`, `usePendingDelay.ts`, `verify-shell.mjs`).
   One clash git does not show: `landing/names.ts` there looks a page up by the end of its address, the words first, and stops the build where there is none. In this list Journey is `/learn` and not `/learn/journey`, the page of the simulators is `/learn/simulators`, no word ends in "live", `sectionLandingPath` is gone (a word's `path` is that of its first page), and the simulators are counted by `SIMULATORS` in `nav/simulators.ts`. And the Mempool would be called "Live", Learn "Explore" and Node "Take part", because a word has the address of its first page now. Asked by the whole address in `PAGES`, and in `NAV_IA` for the words, all of them are found.

### What the handoff asks for besides

**The base commit:** `c055258`. `v7` at `559c6a8` (#283), `main` at `b702227` (#284) and at `e6a3999` (#285) were merged in on the way.

**The entries of the menus:** before 56 in five menus and one direct link, the longest list 36, and five names that led to two pages each. Now 30 pages under six words, no name twice, the longest list nine.

**The first load of every page,** script and styles, gzip, bytes, as `verify-bundle` measures it. The change is against `v7` as it is now.

| page | base `c055258` | `v7` at `559c6a8` | now | change |
|---|--:|--:|--:|--:|
| `/` | 90,213 | 90,416 | 88,950 | −1,466 |
| `/live/mempool` | 173,392 | 173,596 | 172,276 | −1,320 |
| `/live/markets` | 119,483 | 120,425 | 118,926 | −1,499 |
| `/live/markets/thesis` | 96,913 | 97,315 | 95,820 | −1,495 |
| `/live/network` | 115,560 | 116,482 | 114,961 | −1,521 |
| `/learn` | 108,158 | 108,451 | 106,605 | −1,846 |
| `/learn/sim` | 93,089 | 93,294 | 91,768 | −1,526 |
| `/monero` | 115,229 | 115,594 | 113,780 | −1,814 |
| `/future` | 138,857 | 139,057 | 137,588 | −1,469 |
| `/future/protocol` | 106,956 | 107,172 | 105,656 | −1,516 |
| `/operate/node` | 92,770 | 92,984 | 91,491 | −1,493 |
| `/operate/mine` | 100,020 | 100,226 | 98,733 | −1,493 |
| `/operate/superstress` | 109,846 | 110,042 | 108,541 | −1,501 |
| `/operate/peers` | 106,055 | 106,265 | 104,820 | −1,445 |
| `/about/sources` | 98,630 | 98,837 | 97,329 | −1,508 |
| `/about/site` | 98,222 | 98,425 | 96,931 | −1,494 |
| `/about/terms` | 97,370 | 97,573 | 96,072 | −1,501 |
| `/live/mempool/tx/:txid` | 173,392 | 173,596 | 172,276 | −1,320 |

The styles of all pages 18,713 → 18,780 (limit 19,100). The map with its dialog and its styles, without pictures: 5,629 of 9,000. Chunks 57 → 56. `NavTop.tsx` 559 → 284 lines, 27,022 → 13,222 bytes, and the script that comes with every page 90,416 → 88,950 (gzip).
**What a first visit fetches besides,** which the table does not count (DECISION 18), `v7` against now, HTML, fonts and pictures included: Geist 500, 13 kB, is new on every page but Updates, so most pages come to 12 kB more in all, once. The Mempool also takes the bold face of the mark, 22 kB, which every other page had already: 34 kB more. Updates has 1 kB less. Where the door is near at once, its picture, the italic face of its name and the next page's script come too, as section I asks: at 1,440 px Simulators' `/learn/sim` 107 kB more, `/future/protocol` 74, `/monero` 72, `/operate/node` 71, `/operate/peers` 59; at 390 px only `/monero` and `/future/protocol`, the same.

**The ten errands,** with the header, the map and the door alone, no address bar. Presses and words typed, from `/` and from Quotes the same. `design-reviewer` did them again in both rounds.

| errand | 1,440 px | 390 px | way |
|---|---|---|---|
| the price | 1 | 2 | Markets in Live's row · on a phone Live, Markets |
| run a node | 1 | 1 | Take part |
| is it legal here | 1 | 2 | Legality in Learn's row · on a phone Learn, Legality |
| when is the fork | 1 | 1 | Updates |
| a block by its height | 2 and a word | 2 and a word | All pages, `3836454`, Enter |
| the donation address | 2 and a word | 2 and a word | All pages, `donate`, Enter: Mission |
| what is Carrot | 1 | 2 | Carrot in Updates' row · on a phone Updates, a swipe, Carrot |
| a simulator on fees | 2 and a word | 2 and a word | All pages, `fee`, "Auction" under the field |
| the terms | 1 | 1 | Terms in the foot |
| back to where I was | 1 | 1 | Back, to the same pixel |

**Where it differs from the mockup, and why:**
- 30 and not 31 pages, because the tree is not built.
- The grains of the door are targets of 24 px for a pointer (21 px apart in the mockup), and decoration on a phone. A link of a phone's row is 45 px high, one of the foot 44 px, so the foot stands in three lines there.
- The words of the row take the colour's own ink, so that they keep 4.5 to 1 in all three. A small dark corner lies under "Next" on the door's picture on a phone, for the same reason.
- The foot says how the feeds are ("Feeds live", "CONNECTING", "NO NODE RESPONSE", "OFFLINE", "STALE · reconnecting"), as the header did, where the mockup has "Chain read …". And it has the release with its link of today.
- From 769 to 900 px what scrolls ends above the bar and does not pass under it.
- On a phone the page that Enter opens stands first under the field, and three simulators at most stand above it, where the mockup keeps the reading order and shows six (DECISION 11).
- The field of the map has the focus on a phone too (DECISION 11), Back closes the map (15), the mark is set in 700 (17), and the row is solid by itself (5).
- After a jump the row stays (6). On the Mempool from 769 px the foot is as wide as the box that scrolls.
- Without a script "All pages" is a link to the list in the foot (12), which the mockup has no state for.

### The gates: each new or changed assertion, and the fault it was seen red on

263 faults, planted in copies of the site, one for an assertion, in Chromium 148 (the one CI has). A copy was built each time, prerendered where the static page is looked at.

- **`verify-ia` (22, and two more after D):** a tab dropped · a word renamed · About among the words · a word leads to its second page · the tree let in · a page left out · a dead address · a name twice · an address twice · a page without a colour · a page without search words · "20 machines" · "eight short chapters" · "All six" · a slash at the end of an address · a simulator without a page · every address under the first word · a removed view back in the list · `MEMPOOL_VIEW_COL` exported again · a page that is part of another · a partner in the list · `id="outlook"` gone · a small picture missing · a name typed in the door.
- **`verify-palette` (72):** Ctrl Shift K does nothing · Close does nothing · a colour that is not chosen counts as the last stop of Tab · About is missing · Enter also presses the button that gets the focus back · signs without a word fit everything · a height with commas is no height · any stored word counts as a colour · a colour lower than 44 px · small texts too dim in Classic, in Phosphor, dimmed names in Indigo · the script comes with the page · the field does not get the focus · it opens while another field has the focus · the open page told by its path alone · the first in reading order comes first · Enter opens Home when nothing was found · React holds the field's text in its attribute · the colour stored elsewhere · the choice lost with a reload · the choice not stored · what was not found still shown on a phone · something moves under reduced motion · what is typed elsewhere in the dialog is lost · a search word missing · everything dimmed before a word is typed · seven simulators shown · a simulator not found by what it explains · Enter does not open what is no page · Indigo changes the pictures · the foot offers a colour · Carrot after Seraphis is no other page · a picture missing. After the first review: on a phone the field has no focus · the keyboard stays when the pages are pulled at · Shift Tab leaves the map from its box · Back leaves the map open · the router hears of Back first · closing the map goes to the top of the page · the page is not loaded anew for a script, for a stylesheet, when both fail for longer · the map does not open by itself then · without a connection the page is loaded anew all the same · the second press does nothing any more · the page is loaded anew again and again · the pictures of what was not found are not dimmed. After the second: on a phone the page that Enter opens stands where the list has it · only its word comes first, and not the page under it · six simulators stand under the field · no field has the focus within the press · the field that nobody sees stays · nothing has the focus after the map, or where it could not be had · the map comes unasked to a reader who has pressed another word, or Escape, while its script is on its way, while the site is asked, and while the page is loaded anew (×6) · that load is not stopped (×2) · the answer comes late and counts all the same (×2) · an id is kept in a cache · a lookup leaves a database · `/about/site` offers a colour by a setter with another name · and one past the setter · Sources offers one, the setter handed on · the map keeps the ids in a database of its own. And on a real state, before it was mended: a press in the moment in which the map comes shuts it.
- **`verify-nav`:** the mark leads elsewhere · the ninth page of a word is missing in its row · the row of Explore hangs 20 px too far · a page missing in the foot · the own row comes back after 300 ms · the arrow to the left does nothing · Escape in About's row leads nowhere · a word counts as pointed at after 90 ms · the pointer brings the own row back too late · Home moves when a row comes · the pointer takes the row away from the keyboard · the page moves when another row is shown · the row does not come back (Updates and Mempool, both widths) · the strip stays where it was under a lower header (both widths) · the row stays away from the keyboard (Updates and Mempool, both widths) · a word that is pointed at brings no row back (Updates, Mempool) · the next page has no row (×4) · the row rolls up on every page (×2) · the Mempool has a strip that stays too (×2) · a word not marked in the static page · the protocols not told apart once the script runs · the static row of a phone begins at its first page, and stays there with the script · the row says "decoy" for Time tide (×2) · the bar leads to the second page of a word · the button too low · the bar covers the foot · the bar goes at 900 px already · the Tab key moves the page on · the next page comes with this one (×2) · saved data is spent (×2) · a pointer that crosses a name fetches · the keyboard fetches nothing · the note while a page loads is 100 px high · a door leaves out a page · an address that nobody serves has a door · the picture is asked for with the page (×3) · Back lands 200 px too high (Mempool, Updates, a simulator, a phone) · the release notes stand 300 px down · another page begins where the last one was read (×2) · the link in the foot does nothing. After the first review: the notice hides titles on a phone · its line is as high as on a desk · its line is the whole sentence · a screen reader gets the short sentence alone · a single protocol fetches the picture of another door · its own picture never comes. After the second: the header grows as it comes to life, so that every page jumps down (1,440, 820 and 390 px) · the row stays behind after a press, on the way through Learn, and from one protocol to the next.
- **`verify-shell`:** a door missing on the Mission (static, 1,440, 390) · the foot says 2025 (×2) · the header is a new one on each page (×2) · door and foot stand there while a page loads (×2) · two feet on the Mempool (×2) · a redirect paints the header first (×2) · no bar on Home · a door on the 404 page.
- **`verify-nojs`:** a page missing in the foot's list · "All pages" leaves the list out of the window at 1,440 and under the header at 390 · the mark leads elsewhere (×2) · the Mempool's chrome row not in its file · a height stands in the Mempool's file. After the second: the list is hidden on the Mempool (×2) · it begins above the window.
- **`verify-mobile`:** the button 36 px high · the bar covers the foot · something in the Mempool wider than a phone · four words at 320 px · Seraphis in no row (390, 320) · the last name of a row leads nowhere (390, 320) · the map in another order (390, 320) · a page of the map does not open (390, 320) · Mine in no list.
- **`verify-contrast`:** the names in the row too dim · a fourth colour in the map · the line about more simulators does not come. Seen red on real states before they were mended: "Next" on the door at 1.63 to 1 · what opens, looked at while the browser is offline · the reading of a box that ends where the window does · its new planted case.
- **`verify-mm-insp`:** the inspector 30 px too low, in two windows · an id in an attribute of the map's button. On real states: the foot reaching out of the box (×2) · a phone's sheet 46 px above the bar while the row is rolled up (×2).
- **`verify-mm-list`:** what is found lies under the header · the row moves away from the pointer at 1,440, 800 and 390 px · the field on a line of its own at 1,440. On real states: a folded group holds the table (×2).
- **`verify-mm-cells`:** on real states: the read line drifts 1 px with each growth at 1,000 px (×2) · §13 at 390 px.
- **`verify-future`:** the strip stays under the notice, also with the keyboard in it · a protocol has another name in its section · the Monero page leads to no other · the wire under the header · what comes next under the strip · the bar covers what has the focus. On the state before F: 14 reds.
- **`verify-orb`:** the orb shows through the header of a phone · that header goes away with the page · Home has no header at 1,440 px.
- **`verify-protocol`:** Updates shows the row of Live · Seraphis in no row. **`verify-terms`:** the Mission before Sources · the fallback screen does not lead to the terms · a link of the page leads out. **`verify-thesis`:** the panels reach out of a phone · a page missing in the row · Demand before Attacks.
- **`verify-allreal-dom`:** before an answer the foot says "NO NODE RESPONSE" · without one "CONNECTING" · no endpoint named · "Feeds up" · a stale feed called something else · an empty pool has nine payments · a list that did not come is an empty pool, on Home too.
- **`verify-degraded`:** a word of the bar leads elsewhere · a name missing in the row · the open page not marked · another heading. **`verify-releases-dom`:** the foot's release leads to another page. **`verify-releases`:** the version from elsewhere · the foot takes the list of releases with it.
- **`verify-hydrate`:** a chosen colour is not stored · the static foot is another one. **`verify-motion`:** the button does not open the map · the page slides under reduced motion too · no transition runs there · the page does not slide. **`verify-vitals`:** its button is not found (a failure now; it was skipped before). **`verify-bundle`:** the map comes with every page · the map weighs more than 9,000 bytes. **`verify-legibility`:** a rule outside the layers in each of the two new sheets.
- **`verify-peers`:** XMRHUB leads to its old address · one of the five has another name · nothing there at 390 px. **`verify-superstress`:** the block for who has no script is gone, with its rule. **`verify-resilience-dom`:** a page with a broken panel is empty. **`verify-redirects`:** a tab is gone.

### What went, and what holds its subject now

- **`verify-ia`:** five tabs, Mempool as the one direct word, the section of 27 addresses, every address a leaf of a menu, 55 leaves, no `?v=` column, one protocol column, Updates' two columns, the ids of the protocols (missing, unknown, twice, without a name), the footer's four items and the header of About. The list itself holds all of it: 30 pages, each once, each with an address that is served. Two subjects are gone with the menus: "`FUTURE_PROTOCOLS` and `ECOSYSTEM` are disjoint" and "Learn has no way to `/future`".
- **`verify-nav` §7 to §10:** the five tabs at eight widths, what each menu holds, 80, 200 and 220 ms of hover, the tab bar to 720 px and its sheets, the pill under the tab, the active tab on 27 addresses. Now §13 (words, rows, names, hanging), §14 (130 and 260 ms), §17 (what is marked on every address, in the static page and with the script) and §18 (the bar). The pill has no successor: the line under a word is a part of it.
- **`verify-palette`:** 69 destinations by typing (now 30 pages and 21 simulators), the arrow keys in the result list, the ranking by word starts, no row for a mempool view (now in `verify-ia`), every destination without a 404 (now `verify-nav` §17).
- **`verify-shell`:** §5's pill, §8's tab bar, and height, hashrate, pool, ring and fork in the bottom bar. They left the foot with F.
- **`verify-mobile`:** §3's five targets of 40 px (now bar and header at 44), §4's room under `main` (now the foot ends above the bar), and of §10 the counts of the sheets, their rows, their motion (the map's is held by `verify-palette`), the ghost control and the nine parts of the bottom bar.
- **`verify-nojs`:** 17 named addresses in the navigation (now all 30 in each of the 28 files) and the path line. **`verify-protocol` §4** and **`verify-degraded` B1, B2:** the menus opened one by one (now the row). **`verify-orb` §8** at 768 px and below: "0 px of overlap, because the bar scrolls away" (now how much of the orb shows under a header that stays). **`verify-hydrate` §1c:** the background's own setting went with the panel for the looks.
- **`verify-allreal-dom`:** the pool's size in the foot of three pages, and `MEMPOOL 0` among the false zeros. Home's tile and the rail hold the subject.
- **`verify-terms` §5:** four items of the footer with the terms last, and the link in the source of `index.html`, which the build writes now. **`verify-pageshell` §6** and **`verify-v508`** (in no shard): the wrapping of the tab strip, the line about the button for the looks.

### `verify-contrast`: what each old place became

v7's gate stands whole. The five menus of the header became the row of another word, at 1,440 px. The search became the map at both widths, with nothing and with six things typed: `pro`, `s`, a word that fits nothing, a height, an id, and the colours. The looks panel became the colours at the map's foot, and by them the gate changes the theme, as a reader does. The sheets of the tab bar became the map at 390 px; the bar and the row are measured with every page. The status and the prices in the header became the foot. It measures v7's 58 addresses.
Mended in it: a box that scrolls and ends exactly at the window's edge counted as cut away (the old fixed foot had hidden that) · what opens on `/live/network` while the browser is offline needs the map's script first · what the page says for itself is read without the foot · the planted block has a place of its own, so that a line for screen readers does not make the page around it scroll.

### The `verify` skill, step by step

Served with `scripts/serve-dist.mjs` from a full build. `/api/*` answers 501 there, so live panels showed that nothing answers; the Mempool's list and inspector were walked with made-up data. Chromium 159.

**The seven addresses of section 5, on the final state, at 1,760, 1,440 and 390 px, Classic:**
- Each typed: one `h1`, 0 px sideways, console clean. Marked: `/` nothing, and no row and no door · `/live/mempool` Live, Mempool · `/monero/attacks` Learn, Attacks · `/learn/sim?p=decoy` Explore, Simulators, and "Time tide" after it · `/future` Updates, The upgrade · `/operate/node` Take part, Node · `/about/terms` no word, Terms.
- Doors: Mempool "← Home · Page 1 of 30 · Network" · Attacks "← Bitcoin · Page 9 of 30 · Demand" · Time tide "← Quotes · Page 16 of 30 · The upgrade" · The upgrade "← Simulators · Page 17 of 30 · Protocols" · Node "← Cuprate · Page 24 of 30 · Mine" · Terms "← Mission · Page 30 of 30 · Home". Each was pressed: the next page stood at its top with the focus on `main`, and Back came to the same pixel.
- Each reached by the header, the simulator by the map, Terms by the foot: top 0, focus on `main`.
- The map on each: 30 names, 0 px sideways, the focus in the field, on a phone too, and Escape gave it back.

**On the way, step by step:**
- **The map:** in all three colours at 390 and 1,440, Classic at 768 and 1,760. From `/`: `node` and Enter open Node, Back returns to `/`; the third Tab stop and Enter open Network. An id of 64 characters by Tab and Enter opens its transaction and stands in no address. From FCMP++ at 700 px to Carrot and back: 700 px again. Read down to 980 px on Sources, opened and closed, at 390 and 1,440 px in all three colours: still 980 px, the focus on the button. Pulled at with a finger at 390 px: the map moves, the field lets go of the focus. Back with the map open and a word typed: the page before, no dialog, the focus on `main`; Forward: Sources at 980 px. Broken once: with its script and stylesheet blocked, a press loads the page anew once and it stands there; with both back, one press opens the map with the focus in the field. Without a connection nothing is loaded and nothing opens; with one again it opens.
- **The map on a phone, after round 2:** at 390 px in all three colours and at 768 in Classic, `node` puts Node first, 217 px from the top, and Enter opens it; `simulator` puts Simulators at 355 px under three of them and "and 18 more simulators"; `fees` shows Auction, and a tap opens it. At 1,440 px, also with reduced motion, as before: the columns stay and six simulators stand under the field. Its script held back once: nothing on the page changes but the button's line, the page stays at 600 px, a field has the focus within the press and the map's own takes it over; letters that are typed before that are lost.
- **Going on before the map is there,** at 390 and 1,440 px in both browsers, with its script on its way, refused, or the page being loaded anew: another word, Escape and Back each win, no map comes, and what was typed on the next page stays. The button pressed twice before the map is there: it opens once (after that, NOTE 24). With the browser's own Stop the next press opens it. On the last commit once more, all 24 of these, and a colour that is pressed in the very moment in which the map comes: it is chosen, and the map stays.
- **The door:** by mouse, keyboard and touch. With picture and font blocked it is as high (332 px) and leads on. On `/future/protocol?p=cuprate` it shows Node, with Node's picture; Protocols without a script shows FCMP++ with its own. Without scripts: Attacks, Demand, Market.
- **The header:** with a clock under control 129 ms do nothing and 130 ms show the row; 259 ms keep it, 260 ms bring the own one back; five words crossed at 100 ms each change nothing. The row rolls up in 150 ms on Updates and the Mempool, at once under reduced motion, and the page's own strip stands at it in every frame. The notice of a feed that is down stands under row or words. At 390 and 768 px it is one line, 100 to 130 px, and the title begins at 152 and 154; at 769 px two lines, 100 to 156, title at 170; at 1,440 px 98 to 142, title at 171. In all three colours, and offline ("OFFLINE — no reading is being refreshed"). Broken once: the page's script blocked, word, page and row stand and lead on. The window shrunk to 700 px while loading and grown again: right.
- **The phone:** by touch from `/`: the bar to Updates, the row to Carrot, read down to 900 px, `law` and Enter to Legality, Back to Carrot at 900 px, the door to Cuprate. Turned to 844 × 390: the bar stays at the foot. 320 × 640, 360 × 740 and 430 × 932: no word cut, every target 44 px or more, 0 px sideways. 768, 820 and 900 px as on the phone, 901 with words in the header.
- **Without scripts:** `All pages` leads to the list in the foot, 30 links to 30 pages, at 1,440, 820 and 390 px.
- **Ahead of time:** Node read down to the door, then the line cut, then the door pressed: Mine opens from memory. Mine's script refused while the door came near: the press asks again. On Attacks nothing of another page is fetched at load; pointing at Live fetches the Mempool's script; words only crossed fetch nothing; on saved data only a press fetches.
- **The Mempool, made-up data:** a transaction opened after reading down at 390 × 844, 390 × 640, 720, 768, 820 and 1,440 px, in all three colours: the panel goes with the row from 700 px on, the phone's sheet stays on the bar. Opened at 1,440 and shrunk to 390 with the panel open: right. The feed silent: the same. Escape closes it. A group of 180 opened and folded by mouse: the table lets go.

UNVERIFIED: no real phone and so no real on-screen keyboard, no Firefox, no Safari. Live data only by the gates' made-up feeds.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to -48 stand in -54.
