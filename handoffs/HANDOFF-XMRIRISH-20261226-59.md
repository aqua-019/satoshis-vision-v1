---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-59
branch: claude/pensive-cerf-jvv3lc
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Mission, Sources and Terms stand as approved: a meadow with one clover of four leaves, every number of the site hanging on its thread, and a safe with nothing in it."
written_by: cowork
owner: claude-code
---

# HANDOFF — Mission, Sources and Terms

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-59.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Mission, Sources and Terms look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `mission` | Mission | `/about/site` | `about/20-meadow.js`, `21-meadow-page.js` |
| `sources` | Sources | `/about/sources` | `about/10-threads.js`, `11-threads-page.js` |
| `terms` | Terms | `/about/terms` | `about/30-safe.js`, `31-safe-page.js`, `terms.json` |

The old Mission page has an overlay with a clover, a list of all pages and the slot of the operator. The old Sources page has the state of the feeds, what the browser saw in this session, and the release notes. The old Terms page has fourteen clauses. A directory outside reads them every month, and `verify-terms` guards its most important sentence.

**Live, and where from:**

- Mission: how many requests the pages of the site make, by kind, and how many go elsewhere: counted by the gate `verify-origins`, with the day of the count.
- Sources: price, height, payments waiting, hashrate, public nodes and those on Tor, the share of one pool in the last 240 blocks, and an ordinary fee in cents, from the hooks of the site. The fork from `useStanding("fork")`, the newest Monero from `versions`.
- Sources: the state of each feed from `/api/status`. The answer times are measured in the reader's browser on the site's own requests. `What changed lately` from `/api/releases?src=ledger`.
- Sources: the trips of a day are counted at build time from the jobs in `vercel.json`: 2,016 today.
- Terms: nothing.

## 3 · SCOPE

**IN**

**A. The pages,** in `mission`, `sources`, `terms` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. A fixed fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Mission.** The clover of four leaves can be found with the pointer, by touch and with the button, and the find is read out. Two things that the mockup leaves out stay: the operator's slot with its two states, below the ways to support, and the two sentences that say what the site is for, over the promises. The ways to support are today's, character for character. The page counts fourteen font files.
- **The count is real:** `verify-origins` counts by kind on every static address, and the page has the numbers with their day from one small file in its folder. The gate fails when they are off by more than a tenth or anything goes to another address.
- **Sources.** Eight ends of threads, as in the mockup. `Pull the next one` works through all of them. A broken thread says what broke, since when, and what the site shows meanwhile.
- **Terms.** The fourteen clauses stay word for word, in their order, with their numbers and anchors, whole in the static page. The plain sentence before each one comes from the mockup, and the page says that the clause is what counts. The full clauses fold as in the mockup, with `<details>` and no script. Only clause 2 stands open, because the directory may read just what can be seen. The day at the top stays the one of today's page, and `In force from the day V7 opens` is left out: L2 names the day of the launch.

**F. The gates:** `verify-site` follows the new Mission page, `verify-releases-dom` the new Sources page, `verify-terms` the new Terms page without losing a check, `verify-origins` gets the count. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -59. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- One page after the other, with a commit for each, its gate with it.

**For this change.**

- **Port the scenes, do not redraw them.** Shader, geometry and camera are taken over one to one. Never `pow()` of a number below zero.
- **How a page is added:** `app/src/v7/gap/` is the example. `page.tsx` takes in `../frame.css`, `./page.css` and `import.meta.glob("./stills/index.ts", { eager: true })`. In `page.css` everything stands in `@layer page`, and every selector begins with `.p-<id>`. Stills: `npm run build`, `node scripts/take-stills.mjs <id>`, `npm run build`. A `Photo` needs its `aspect-ratio` in the stylesheet before that.
- **From the mockup to the scene:** `u_m` and `u_n` are `a[56]` to `a[63]`, `App.now` is `v.t`, `App.V.proj` is `v.project`, and what a button changes arrives in `set`. A number in the shader that follows from data goes through `a`, because the shader is not built again when the data change. More than 100,000 points are built in slices (`*build`), so that the page answers meanwhile.
- From 769 px on `main` scrolls and not the window.
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#mission`.
- First load, gzip: `/about/site` 98,400, `/about/sources` 98,800 and `/about/terms` 97,600 at most. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] `verify-stage` is green for `mission`, `sources`, `terms`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] The numbers on Mission are those that the gate counts, and nothing goes to another address. Fails when: one image is loaded from elsewhere.
- [ ] The clover of four leaves is found by pointer, by touch and by keyboard. No other clover answers.
- [ ] One job more in a copy of `vercel.json` changes the trips of a day on Sources after a build.
- [ ] Each of the eight feeds, made silent one after the other, breaks its own thread and no other.
- [ ] Every clause of the terms is in the static page, byte for byte as it is on `origin/v7` today, its anchor leads to it, and it unfolds without a script. Clause 2 can be read without a click. Fails when: one word differs.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/about/site`, `/about/sources`, `/about/sources` with one feed silent, `/about/terms` and `/about/terms#identity`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared every section and state with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the figures, the facts against their sources, and the list of D. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-mission`, `verify-p-sources`, `verify-site`, `verify-releases-dom`, `verify-terms`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
- Ruled by L2, 26 December 2026, as a correction to section 2, for the Sources page and for nothing else:
  - `/api/status` knows the configuration only and asks nobody. The page takes the number of nodes from it, and no state.
  - The state of a thread comes from its feed's own answer in this visit. Monero nodes and CoinGecko: the site's hooks. monero.fail: `/api/nodes` (`status`, `sampledAt`). The pools: `/api/feeds?src=blockattr` (`status`, `updatedAt`, `claims`). Our daily checks: the facts (`checkedAt`). GitHub: `/api/feeds?src=codebase` (`status`, `polledAt`).
  - "Since when" is the time of the last good answer. Without one the page says: since you opened this page.
  - The newest Monero comes from `src=codebase`, `releases.mainnet[0]`, not from `versions`, and hangs on GitHub's thread as in the mockup.
  - "Each of the eight feeds" in section 5 means the six ends outside. The fee in cents breaks with the price and with the fee. The lucky guess is a model and never breaks.
LEDGER-LINE:
INFERRED:
- "Off by more than a tenth" (Mission): a kind may also be off by five, because a tenth of two pictures is nothing. The sum has to be within a tenth.
- "The ways to support are today's, character for character": their labels and addresses. The words round them are the mockup's.
SCOPE SWEEP:
DISCLOSED:
- One command printed two environment values, `CHROME_PATH` and `PLAYWRIGHT_BROWSERS_PATH`, while I looked for the browser. Both are plain folder names of this machine, no token. The handoff allows only `CLAUDE_EFFORT`.
- One read of the pull requests 146 and 145 asked for their merge fields, too, and was denied by a rule that is there to stop merging. I read day, title and text of 111 and 146 without those fields.
PR:
LOG-LINE:
NOTES:
- **For L2: every page that lands in `v7` changes the count on Mission.** About four more pages in folders, and `verify-origins` is red until somebody counts again: `npm run build`, `node verify-origins.mjs --count`, `npm run build`, and `app/src/v7/mission/requests.json` goes into the commit. The sessions of the other pages may not touch that folder. Either they are allowed to touch this one file, or L2 counts after each merge, and in any case before the launch.
- For Aqua and L2: clause 7 of the terms says of the source code "see section 10". The source code is section 11. It stands so on today's page and was carried over word for word.
- The shell's "DEGRADED" bar lies over the top of `main`. On a phone it covers the first line of the title of every page in a folder. It belongs to `src/layout`, so nothing was done here.
- `Stage` cannot be told by a page how the reader came to it, so a scene cannot open anything on entry (see "Where it differs").

Also give: the base commit · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

### List D · what the old pages say and the new ones do not

**Terms.** The fourteen clauses are the same, word for word, with number, title and text (`verify-terms` §7 holds a fingerprint of each). Outside the clauses the old page had four more things, and the mockup has none of them:

| Old page | Why it is not on the new one |
|---|---|
| "non-profit · educational · non-custodial" over the title | said elsewhere: clauses 8, 1 and 3 |
| "What this site does, what it will never do, and what it does not promise." | left out by the mockup; it announces the clauses and says nothing itself |
| The two paragraphs before clause 1: what the site is, that the terms are short, and that "everything asserted here is enforced by something in the site's public source code" | what the site is stands in clauses 1 and 8. The rest was left out by the mockup, and the last sentence says more than code can hold: no code proves that nobody was ever asked for a name |
| The card at the end: the site "collects nothing, holds nothing, and asks for nothing", and if a claim and the code disagree, the claim is the bug | the first half is the lede ("We hold no money, no names and no logs"). The second was left out by the mockup |

**Mission**

| Old page | Why it is not on the new one |
|---|---|
| "xmr.irish: a non-profit educational system & blockchain explorer", "non-profit · educational · no trackers" | said elsewhere: clauses 1 and 8 of the terms, and here in the second of the two sentences that stayed |
| "Everything this site says about itself, and where to check it." "An argument you can check, built out of live data." "Nothing here reports on you." | left out by the mockup; they announce what follows |
| "There is nothing to buy here, no account to make, no wallet to connect, and nothing that takes custody of anything. It holds no funds and cannot move money." | said elsewhere: clauses 1, 2 and 3 |
| The name "XMR IRISH Fund" | left out by the mockup. Where the money goes is said ("the hosting, the nodes and the work") |
| Why no total is shown: a live one would be a request to somebody else's server, a typed one is wrong the day after | left out by the mockup. That none is shown is said here ("How much has come in is written there") and in clause 3 |
| "The site is on its sixth generation." | wrong from now on: this is the seventh |
| Of the fourth: no build step, how the 22 were counted, polling, lazy loading, an embedded exchange widget, "None of it survives" | left out by the mockup. The 22 pages can be opened through their link |
| Of the fifth: one vocabulary for sources, the fallback for hardened browsers, the page that says where each number comes from | left out by the mockup. That page is Sources |
| The simulators are "the one place invented values are allowed and labelled as such" | said elsewhere: clause 6 |
| Version stamps stopped after v6.1.9, a release goes by the number of its pull request, the label at the top is checked on every build, before v4 the records run out | left out by the mockup |
| "If you use Monero, you already know why this matters … an ethos you cannot check is a slogan." | left out by the mockup; its point is the heading, "Six promises you can check. Each one names what holds it in place." |
| Beacons, tracking pixels, interstitials; that a policy forbids requests elsewhere and a gate checks it from both ends; that repository activity is fetched by the server, too | said elsewhere: clause 4 |
| "Every route is real HTML, generated at build time … never the price of admission." | said elsewhere: clause 5 |
| `scripts/prerender.mjs`, `api/ proxies` and `verify-origins` as what holds a promise | left out by the mockup, which names one thing for each. The count leads to `verify-origins` |
| Caching joins readers into one request; what the browser stores on the reader's own machine | said elsewhere: clause 4 |
| "there is nobody to sell an exception to" | said elsewhere: clause 8 |
| The links to the release notes and to the sources | left out by the mockup; both are in the menu |
| The list of all pages | left out by the mockup; the menu, `⌘K` and `sitemap.xml` have them |
| The clovers that flew over the page as it opened, and the small one that stood in it | left out by the mockup; the meadow has taken their place |

### Live figures and their feeds

**Terms.** None.

**Mission.** The requests, by kind and in all: `app/src/v7/mission/requests.json`, written by `node verify-origins.mjs --count` with the day. On 26 December 2026: 614 on 27 pages, 236 code and styles, 180 live figures, 169 letters, 27 pages, 2 pictures, none elsewhere.

### Fixed facts and their sources

**Mission**, in `facts.ts`:
- the fourth generation, 2 May 2026: the last state of the repository before the application came, 22 pages at its root, counted
- the fifth, 16 June 2026: pull request 111, whose text says that every invented figure went
- the sixth, 31 July 2026: pull request 146, whose text says that the 22 pages went and every route became a static page

**Terms.** None but its own day.

### First load, scenes and stills

| Page | First load before | after | limit | Scene, gzip | Points | Still, wide / tall |
|---|---|---|---|---|---|---|
| `/about/terms` | 98,279 | 96,332 | 97,600 | 2,608 | 228,493 | 87,660 / 43,426 |
| `/about/site` | 99,128 | 96,788 | 98,400 | 2,577 | 256,452 | 88,518 / 43,078 |

### Where it differs from the mockup, and why

**Terms**
- The door stands open from the first picture and only sways. In the mockup it opens over seven seconds. Here a page begins on its still, in which it stands open, and it would have had to jump shut first.
- Clause 2 stands open, as section 3 asks, and is as tall as five others. So 3 to 6 stand on its left, and from 7 on the pairs are the mockup's. Folded, everything stands as in the mockup.
- Under clause 14 there is one more line, "That is the full clause: Contact", because its title would be missing otherwise.
- Where the mockup says "In force from the day V7 opens", today's day stands.
- For a reader who hears the page or reads it as bare text, "We know none of these things about you:" stands before the list of eighteen. Without it, that list under "What we know about you" says the opposite.

**Mission**
- The clover of four leaves answers as far as its leaves reach, and its place goes with the wind. The mockup had a circle of 44 px round a point on its stem, up to 60 px beside its head.
- On the still, where nothing can light up, a golden ring shows the find.
- After a find with the pointer the button also says "Hide it again". In the mockup it went on offering "Show me".
- 614 requests, not 624, and fourteen font files. The count and the generations 4 to 6 have their day and their link.
- The two sentences over the promises and the operator's slot are back, as section 3 asks. The buttons of the ways to support have today's labels.

### Verify skill

- `/about/terms`, 1,760, 1,440, 768 and 390, classic: the safe stands open, the moth flies, text and picture as in the mockup, nothing in the console. Indigo and phosphor at 1,440: inks change, the picture stays.
- `/about/terms#custody` and `#legal`, loaded and from another page, 1,440 and 390, with scripts and without: the clause stands at the top and the navigation stays. The first try found that the jump pushed the navigation out of the window at 1,440. Fixed, and in the gate.
- From the command palette: the page opens at its top with all fourteen clauses, back and forward work.
- Reduced motion: the still, no canvas, no engine and no scene fetched.
- Broken on purpose: without the scene's script the still stays. Without the clauses' script on the way from another page, the page loads anew by itself and has all fourteen.
- `/about/site`, 1,760, 1,440 and 768 with the mouse, 390 by touch, classic: the first press on the clover finds it, it lights up golden, the card says so. No side scrolling, nothing in the console. Indigo and phosphor at 1,440, every section: inks and lines change, the picture stays.
- With Tab alone: button, the count's link, the three days, the three ways to support, each with its outline. Then the page begins again.
- From the command palette: the page opens at its top with all five sections. Back and forward work.
- Reduced motion: the still, a ring round the clover once it is found, no engine and no scene fetched.
- Broken on purpose: without the scene's script the still stays and the button shows the ring. Without the script of the lower part the page used to end in the site's error screen. Fixed, and in the gate: every word of the static page stays. Made narrow while it loads: nothing stands out.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
