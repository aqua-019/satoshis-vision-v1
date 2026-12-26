---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-55
branch: claude/focused-pasteur-3wi7u4
base: v7
status: blocked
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

- [ ] Each page stands once in the list, no name twice, each address opens that page, and each route but Home, the 404 page, a simulator and a transaction is in it. The names in the row, the map, the door and the foot are the list's. Fails when: one is typed elsewhere.
- [ ] On every static address the word and the page are marked, in the static HTML and after the takeover, at 390 and 1,440 px. With scripts blocked every page can be reached from every page.
- [ ] Pointing for 130 ms shows a word's row and hides nothing of the page. A pointer that only crosses the words changes nothing. The keys do what B says.
- [ ] In the map, Enter opens for `node` Node, `fee` Network, `price` Markets, `mine` Mine, `law` Legality, `fork` The upgrade, `satoshi` Quotes, `donate` Mission, `privacy` Overview, `seraphis` Seraphis, `view key` Carrot. `decoy` shows Time tide. A word that fits nothing says so.
- [ ] `3836454` opens that block. An id of 64 characters opens in the mempool, and afterwards it is in no address, history entry, store or attribute.
- [ ] Who has not chosen gets Classic: with scripts blocked, before the first paint, after the takeover, and when the store holds a word that is none of the three. A colour that was chosen in the map stands after a reload before anything is painted, and one stored by V6 still counts. Only the map's foot offers a colour. Fails when: a second place does.
- [ ] Following the door from the Mempool visits every page once and ends at Home. Back returns to where the page was left. `Page n of` is right everywhere.
- [ ] At 320, 360, 390 and 430 px no word of the bar is cut, each target has 44 px, the open page is in view in the row, nothing scrolls sideways, and the bar covers neither the door nor the foot.
- [ ] No page moves while the header comes to life, and `verify-cls` keeps its limits. No picture of the map is fetched before the map is asked for, and no door's before it is near.
- [ ] On the Updates page and the mempool the header and the page's own strip take no more than 110 px together while reading.
- [ ] `design-reviewer` gets ten errands and only the header, the map and the door, no address bar, at 1,440 and 390 px: the price, run a node, is it legal here, when is the fork, a block by its height, the donation address, what is Carrot, a simulator on fees, the terms, back to where I was. None takes more than two presses and one word typed.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/`, `/live/mempool`, `/monero/attacks`, `/learn/sim?p=decoy`, `/future`, `/operate/node` and `/about/terms`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` also compared every state with the mockup in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the lookups, the focus and what is fetched when. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:`, and `status:` is `done`.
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

QUESTION: 26 Dec 2026. The ruling of that day says to stop if anything but `app/verify-future.mjs` clashes. Merging `origin/v7` (559c6a8, with #283) into this branch clashes in four more files. Nothing has been merged yet.

| File | What clashes | Proposed |
|---|---|---|
| `app/src/pages/_education/EduTabs.tsx` | -51 added a `ref` to each tab, -55 changed the line under it | keep both lines. Part G deletes the file |
| `app/src/pages/monero/MoneroTabs.tsx` | the same | the same |
| `app/src/styles.css` | -51 recoloured the old ⌘K search, -55 took it out with the search | leave it out |
| `app/verify-contrast.mjs` | -51 wrote it anew, -55 changed how it opens the looks panel | v7's side whole. Then its places for the old menus, search and panel are pointed at the new ones |

`origin/main` (b702227, with #284) clashes only as the ruling says. Tried in a throwaway copy with these answers, v7's side in `verify-future.mjs` and `xmrhub.io` in `verify-peers.mjs`: type check, build, `verify:static`, `verify:bundle` and the gates under `api/_tests` pass, and `SITE_PR` and LOG are as `main` has them. No browser gate was run on that copy.

Done until here: parts A and C, each with its commit. Open: D, B with F, E with G and H, I.

STATUS: blocked, waiting for the answer to the question above
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
LOG-LINE:
NOTES:

Also give: the base commit · the entries of the menus before and after · the first load of every page before and after · the ten errands with their presses · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to -48 stand in -54.
