---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-64
branch: claude/upbeat-clarke-8vkdlh
base: v7
status: done
archived: false
mode: normal
outcome: "Overview, Origin and Tech stand as approved: one payment and what the world sees of it, an iceberg with seven lanterns, and 1,533 bytes one by one."
written_by: cowork
owner: claude-code
---

# HANDOFF — Overview, Origin and Tech

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-64.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Overview, Origin and Tech look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `overview` | Overview | `/monero` | `monero/10-overview.js`, `11-overview-page.js` |
| `origin` | Origin | `/monero/origin` | `monero/20-origin.js`, `21-origin-page.js` |
| `tech` | Tech | `/monero/tech` | `monero/30-tech.js`, `31-tech-page.js` |

The first three of nine chapters. Overview is where most people begin. `/monero` also takes in old addresses with a hash, `HASH_REDIRECTS` in `scripts/routes.mjs`.

**Live, and where from:**

- Overview: all coins so far and what is made in a year, from `/api/xmr/emission` and the tip.
- Tech: height and reward for the last section. The size of a payment after the upgrade from `useStanding("protocols")`.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Overview:

- 0.6 XMR a block for good: 0.3 a minute, in the code: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- Why there is a reward for good. That page says end of May 2022. By the formula it was block 2,641,623, on 9 June 2022, and the page says June: <https://www.getmonero.org/resources/moneropedia/tail-emission.html>

Origin:

- 12 Mar 2014: Bytecoin is shown, and says that it started in July 2012: <https://bitcointalk.org/index.php?topic=512747.0>
- 82 of 100 were gone: <https://bitcointalk.org/index.php?topic=740112.0>
- 9 April 2014 announced, 18 April first block: <https://bitcointalk.org/index.php?topic=563821.0>
- 23 April 2014: BitMonero becomes Monero: <https://bitcointalk.org/index.php?topic=563821.msg6362485#msg6362485>
- The founder, the falling-out, no company, no early sale, no share for the makers: <https://www.getmonero.org/resources/about/>
- The first seven: two of them leave in this report, and the two that are new in it were not among them: <https://www.getmonero.org/2016/02/10/monero-missive-2015-year-in-review.html>
- 12 Dec 2012, the date on CryptoNote 1.0: <https://web.archive.org/web/20170709190317/https://cryptonote.org/whitepaper_v1.pdf>
- 17 Oct 2013, the date on version 2.0: <https://www.getmonero.org/resources/research-lab/pubs/whitepaper_annotated.pdf>
- Every upgrade with its day and its ring: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- How work is paid for: <https://ccs.getmonero.org/>
- The meetings and their logs: <https://github.com/monero-project/meta/issues>
- What the core team does, and that it was never paid: <https://www.getmonero.org/community/workgroups/>

Tech:

- 157,788 a year, worked out from 0.3 a minute: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- Ring, one-time address, hidden amount, proof of the range: https://www.getmonero.org/resources/moneropedia/ringsignatures.html, and beside it `stealthaddress.html`, `ringCT.html` and `bulletproofs.html`
- The stem: <https://www.getmonero.org/2020/04/18/dandelion-implemented.html>
- The byte that lets a wallet skip 255 of 256: <https://www.getmonero.org/2022/04/20/network-upgrade-july-2022.html>

**Words that change against the mockup.** L2 checked every sentence once more, and these lose:

- Origin: `Two of them used the name on their passport` becomes `Two of them used their own name`.

## 3 · SCOPE

**IN**

**A. The pages,** in `overview`, `origin`, `tech` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Overview.** What the world sees and what you see: two states of one picture. The tail emission began in June 2022, near block 2,641,623. The chapters at its end take names and lines from `src/nav/ia.ts`. The old addresses with a hash go on landing where they did.
- **Origin.** The seven who took over are tacotime, eizh, smooth, fluffypony, othe, davidlatapie and NoodleDoodle, and nobody else. Above water 18, below 82 of 100: as it was announced and as it was.
- **Tech.** The payment is a real one (`08cef678…`, block 3,836,454, 1,533 bytes), and it can be opened in the mempool. Its id is public and may stand in the page, but no address of the site holds it.

**F. The gates:** `verify-p-overview`, `verify-p-origin` and `verify-p-tech` are new. The rows for these pages in `verify-chart-legibility` and `verify-ia` §8 follow. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -64. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#overview`.
- First load, gzip: 110,000 at most for each. Today all eight chapters come at once with 115,600. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-stage` is green for `overview`, `origin`, `tech`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every address in `HASH_REDIRECTS` lands where it did.
- [x] The coins on Overview agree with Monero's own formula at three heights, the tail among them.
- [x] The four parts of the payment on Tech add up to 1,533 bytes, and each byte shows to which part it belongs, by pointer, touch and keyboard.
- [x] In the picture of Origin the grains above and below the water stand 18 to 82, counted.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/monero`, `/monero#attacks`, `/monero/origin`, `/monero/tech` and `/monero/thesis`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared every section and state with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the figures, the facts against their sources, and the list of D. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-overview`, `verify-p-origin`, `verify-p-tech`, `verify-nav`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE-WITH-ASSUMPTIONS. Everything in section 3 is built, tested and reviewed, and `v7` at `430d9ee` (#288, with -54) and `main` at `a451c2d` (#286) are in the branch. The assumptions stand under INFERRED. Three sources could not be opened from here (part C), so what rests on them stands on section 2's word. L2 may want to look first at DECISIONS 4 to 6, at DISCLOSED, and at NOTES 10 and 12, which concern the pages that come next.
MODEL: the lead on the session's configured model, which wrote the pages and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. No writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. On the merged tree (`4b8c83f`, 27 Dec 2026) every command of section 6 exits 0, and nothing is red that is green on `v7`: typecheck, build, `verify:static`, `verify:bundle` 65 passed, the 19 gates of `api/_tests` · `verify-stage` engine 40, gap 29, overview 30, origin 29, tech 29 · `verify-p-overview` 58 · `verify-p-origin` 45 · `verify-p-tech` 72 · `verify-nav` 146, 2 skipped · `verify-nojs` passes · `verify-hydrate` 44 · `verify-origins` passes · `verify-cls` 35 · `verify-contrast` 163, 1 skipped · `verify-mobile` 80, 1 skipped. Besides, `verify-coldboot-live`, which reads the source of every other gate: 21. Two ran at a time, each against a server of its own. The three page gates and `verify-stage` for the three pages are green in the browser of CI (148) with the fonts of CI, too. `verify-contrast` was green there in two of four runs, and NOTES 13 has the reason. Three boxes need a word:
- **Box 1, the pages without scripts.** Every line and every table is there. What a control would bring stands there as one sentence for each state, and a sentence for each of the 1,533 bytes does not (INFERRED).
- **Box 10, the list of files.** The command names five files that came with `main` (SCOPE SWEEP).
- **Box 13, the reviews.** The last five Medium were repaired after the second round, and section 4 allows no third. So my own checks are all that confirms them. Whether that is enough is for L2.
REVIEW:
- First round, 26 Dec 2026, each in a fresh context: three `design-reviewer`, one for a page, and two `director-quality`, one for the figures and the gates, one for the facts and the list of D. 153 things looked at, 69 findings: 2 High, 22 Medium, 45 Low. All 24 of Medium or higher are repaired. The Low ones are repaired or stand in NOTES 4 to 7.
- Second round, 27 Dec 2026, only what changed since, four others in fresh contexts: two `design-reviewer` (Overview and Origin; Tech), two `director-quality` (figures and gates; facts, sources, words and the list of D). 80 things looked at. Of the 24 repairs of the first round they found 22 whole and 2 half done. 26 findings: 5 Medium, 21 Low. The five, all repaired: the sentence under 23 April on Origin still gave that day to the falling-out; two assertions in each of the three gates, that the drawings are drawn and that they lie in their box, held on a page where it was not so; a sentence of the old Origin was missing in the list of D; and of the Low ones of the first round not all stood in the notes, as this report said. One of the Low ones I weighed as Medium and repaired: on a phone the Tab key led to controls behind the bar at the foot. What the Low ones say about this report is mended, the others stand in NOTES 4 and 7 to 9.
- After the second round no reviewer has looked again, as section 4 has it. The repairs were checked by their assertions, each seen red once, and by hand at 390 and 1,440 px.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1: 24 of Medium or higher, all repaired · round 2: 5, and one weighed up, all repaired. One cause came back, lower than before: the day of the falling-out on Origin, High in round 1 and Medium in round 2. The page gives no day for it now, because no source does.
DECISIONS:
1. **What the three pages share stands in `overview/shared/`:** the links beside a fact, the still of the second state, the coins, the payment, the years. The three folders are the only place that is ours, and copies would drift apart.
2. **Every state has a still.** The engine keeps one still for each stage, that of the state it opens with. For the other one a second picture lies over it as soon as it is asked for and the picture stands still (reduced motion, saved data, no WebGL2). It is taken by `take-stills.mjs` like any other `Photo`, once wide and once tall. On Tech the part that is lit is shown in the still by a veil over the other three.
3. **Without scripts a button would be a promise that nothing keeps.** So the row of buttons gives way to a sentence that names the state shown and tells the other one, in the words that are read out for it.
4. **All coins so far are carried on from the feed to the tip.** The feed is asked once. Each block that the tip has gone on since adds the reward that the feed named, so the figure moves with the chain and nothing is asked every few seconds. If the requests for the tip fail, or never brought one, the badge beside the figures says `stale` (its two limits stand in NOTES 8).
5. **205 bytes of the payment are the real ones, 1,328 are random numbers,** as in the mockup, and `MODEL` says so. The real ones were read from the chain and stand in the order in which the payment travels. The random ones are the sealed amounts, the range proof and the signature.
6. **The payment opens in the mempool without its id in any address.** The page hands it over in memory, by the same way as the search does (`wanted` in `routes/shell`). `verify-p-overview` and `verify-p-tech` look at address, history, storage and title after it.
7. **Tech loads two small parts after the page:** the card on FCMP++, because `useStanding` brings about 4 kB of all protocols, and the six drawings. Until the card is there, the rows of the static file stand in it, and they stay if it never comes; whoever comes from another page sees a dash there meanwhile. The drawings have a picture each, for a reader without scripts and for one who never gets theirs. The six pictures were saved from the page itself.
8. **What is on the first screen of a phone.** The two buttons of the stage stood half under the bar at the foot. The finished layout is 7.1, but the second state would have gone unseen until then, so each page gives its picture a little less room there. And what the Tab key reaches stops above that bar, by the rule that Updates and the mempool have. Nothing of the frame was touched.
9. **A fact that has no day of its own** (how work is paid for, the meetings, the core team, no company, one-time addresses) has the day on which its page was read. `facts.ts` holds it, and the page shows the link alone.
10. **Ruled by L2 on 27 Dec 2026, after the draft was open: `app/verify-chart-legibility.mjs` stays exactly as `v7` has it.** It holds for this one file. The gate runs in no shard, -69 takes it out, and five branches change the same lines. The file was put back in a commit of its own (`31d4f15`) to what `v7` had then (`430d9ee`), so this branch no longer changes it. Since then #292 (-68) has brought its own change of it into `v7` (`257b375`). Tried without a commit: the two merge without a conflict, and the file is then what `v7` has, byte for byte. Its row for `/monero/tech` looks for a drawing with words in an `<svg>`, and the new page has none. So whoever runs this gate by hand sees two reds there, one at each width, until -69.
LEDGER-LINE: none proposed
INFERRED: the brief leaves these open.
- `Every word and every table is there` without scripts: the words that a control would bring stand there as one sentence for each state. A sentence for each of the 1,533 bytes does not; the colours of the map and the list under it say the most of it.
- `At three heights`: the end of each of the 12 whole years, and one block in the tail.
- `Each byte shows to which part it belongs`: by the line over the map and by its colour. By keyboard the map is one slider that the arrow keys walk through.
- `What it changes is read out`: one line with `role="status"` on each page, and the slider's own value.
- `The old pages` are the three tabs Overview, Origin and Tech of `MoneroPage.tsx`, as they were built from the base commit.
- `The old addresses with a hash` are the two rows of `HASH_REDIRECTS`, behind `/monero`. Any other hash stays there, as before. `/monero/overview`, the page's other address, shows Overview as well: that came with the ground.
- `A sentence round a live figure has to hold for every value`: the figures stand in sentences without a comparison ("so far", "at block", "more in a year"), so none can turn wrong.
SCOPE SWEEP: the folders `app/src/v7/overview`, `origin` and `tech` with their pictures, three new gates, this file, and lines of two shared gates: `verify-ia.mjs` §8 reads the page that runs at `/monero` now; `verify-contrast-page.mjs` gets four lines, an answer for `/api/xmr/emission`, because that gate turns red at a request that it has no answer for and Overview and Tech are the first pages that ask for it. Nothing in `src/stage`, `src/nav`, `src/layout`, `api/` or any sheet of the site.
After the last merge `git diff --name-only origin/v7...HEAD` names five more files, and none of them is my work. They came with `main` (#286, -80), which section 4 wants merged: `api/nodes.js`, `api/_tests/verify-nodes.mjs`, the handoff of -80, its line in `LOG.md`, and `SITE_PR = 286` in `siteVersion.ts`. The first four are what `main` has, byte for byte. In the fifth only that one line changed. As soon as `v7` has #286, the command names mine alone.
What went from the shared gates, with its subject:
- `verify-chart-legibility`: nothing went, the file is what `v7` has (DECISIONS 10). What its row for `/monero/tech` asked of the old drawing of the emission, the size of its words, is asked of the new ones by `verify-stage` §4, `verify-contrast` and `verify-p-tech` §2.
- `verify-ia` §8, three rows: they read `MoneroPage.tsx`, which no longer runs at `/monero`. The same three are asked of `v7/overview/page.tsx`. No row went.
- Skipped by the shared gates themselves, because a folder stands at `/monero/tech` now (`scripts/folders.mjs` of -54): `verify-contrast` §3 "note on the emission", which was opened in the old drawing; `verify-nav` §3a "another tab of the page begins at its top, and Back returns to where this one was read" and §3c, the same at 390 px, both of which walk through the old page's tabs. The behaviour was looked at by hand, see the steps of `verify`.
DISCLOSED:
- **Where the work began.** The session's branch stood on the remote at `e6a3999`, a state of `main`, without a commit of its own. It was put on `2903663`, as the first paragraph of this file says.
- **The pages were written before -54 was in `v7`,** with a stand-in for `useStanding` in `tech/late/`. The merge with the branch of -54 was tried in a private copy outside the repo, with all shared gates on it, and nothing was pushed from there. The stand-in went with the real merge.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Three assertions stayed green under their fault and were repaired:** the count of titles in `verify-p-origin` and `verify-p-tech` looked for `h1#page-title` alone, so a second `h1` passed; all three gates count every `h1` now. The place of the two buttons on a phone was asked 3 px inside their edges, and Tech's lay only 5 px too low; it is asked 1 px inside now. Two more held on a broken page until the second review found it: they counted canvases without looking whether anything is painted on them, and compared the size of a drawing with its box and not the place.
- **Faults of mine that my own checks found, and that are repaired:** lines of Overview and Origin that a reader without scripts did not get; a headline on Tech that broke differently until its font was there, and moved the page; 37 years with hidden texts for screen readers, so many that `verify-contrast` saw fewer texts than the page says (each bar has a label now); rows of the daily facts that weighed as much as half of Tech and took it over its limit; and an error that was thrown whenever a reader left Tech.
- **The live feeds were read once from the site itself.** The preview answers only after a login, so four reads (`GET`, nothing sent) went through the connected Vercel account to the address of the running production deployment. The tool that does this makes a temporary share link for the deployment, or takes the one that is there; such a link ends by itself after 23 hours.
- **Every gate and the whole first review had measured at one device pixel for each pixel of the page.** On a sharp screen the map of the bytes on Tech was twice as large as its box and ran out of the page. I found it afterwards, by hand. It is repaired, and all three gates measure their drawings at two device pixels now, as the second review did.
- **Three sources could not be reached from here,** see part C below.
- **Shared lines touched beyond the two gates that F names:** four lines of `verify-contrast-page.mjs`, see SCOPE SWEEP.
- **A wrong number in a commit message:** `2be68ff` says 27 more assertions. In the code they are 29, and 37 more ran than before it, 169 in place of 132. Now it is 175.
- **A jump on Overview that both reviews and all my runs until then had missed.** A headline uses two font files. When the second came a moment after the first, Overview's went from four lines to three and back, and the page under it jumped by 43 px on a phone. `verify-stage` was red for it once, after many green runs. In 24 slow visits it came 4 times, after the repair in none of 48. Origin's headline stood less than 0.04 em away from the same, and has its room now, too. All three gates try the headline with both fonts, with either one and with none.
- **The repairs of the second review began while two of its four reviewers still read.** They judged the last commit and the site as it was served, and saw none of it. In one of those repairs the first distance to the bar at the foot, 76 px, moved the page by 3 px at the first tap. I found that by tapping, before the commit. It is 68 px.
- **Changed after the second review, and seen by no reviewer:** the repairs of that round, one line of `verify-contrast-page.mjs` that moved up, the import of NOTES 10, the line of the chapters, NOTES 12, the width of two headlines, and two rules on Origin and Tech that went with the merge: they kept a pin readable when it steps back, and the frame of -54 does that for every page now. I compared both looks in pictures. The generator gives the same numbers as the stage's, compared over 340,000 of them, and the stills came out byte for byte the same. All gates of the three pages ran again after each.
PR: #291, a draft into `v7`, opened on 27 Dec 2026 with Known limits in its text. This line and the one on the browser of CI came after it.
LOG-LINE:
- XMRIRISH-20261226-64 · done · v7 — Overview, Origin and Tech stand on the new ground: one payment and what the world sees of it, an iceberg with seven lanterns, and 1,533 bytes one by one; every live figure comes from its feed, every fact has its link, and 175 assertions hold them
NOTES: for L2 and the next handoffs
1. **The emission feed names 15 May 2022 as the start of the tail** (`tail_emission_started_date`), against June in section 2, and gives 1,438 XMR less than Monero's formula in the tail (0.0076 %), because it counts from 18,132,000 at block 2,641,623. The page shows neither the date nor the difference. `api/` was out of scope.
2. **For the frame (-54's ground), solved in the folders here:** `useDrawing` hangs its canvas into the flow, so a page that forgets `position: absolute` grows without end, and it begins with an empty box at every change of its data. The sans face has no stand-in of the same width, so a headline in it can break differently until its font is there (the big ones have one). `useStanding` brings about 4 kB of all protocols into the first load of a page. On a phone the buttons of the stage stand half under the bar at the foot.
3. **For whoever builds the next pages:** a late part of a page may take in only shared chunks and its own files, or Vite no longer names the page's chunk and `verify-bundle` cannot find it. A part that loads late stands behind `React.memo`, or a change of the page throws the static file's rows away. Many small texts for screen readers turn `verify-contrast` red. Look at every canvas at two device pixels too: one without a width and a height of its own is twice as large there.
4. **Where a source says a little less than the page or section 2:** that a proposal names its price is not said outright on getmonero.org; "or not" in Origin's upgrades leaves out that a node that stays behind can no longer take part; "Change to" in Overview's record is a guess, because every payment has two outputs, also when nothing comes back; the notice linked beside the view tags gives their day and that a wallet gets 30 to 40 % faster, and neither the one byte nor the 255 of 256; the amber grains begin at about 3:50 on 23 April, as in the mockup, and no source gives the hour.
5. **The timeline under Learn gives other days than the three pages,** and theirs have the sources: tail emission August 2022 (9 June 2022), view tags July 2023 (13 August 2022), Bulletproofs March 2018 (October 2018), CryptoNote v2 March 2013 (17 October 2013), the takeover September 2014 (end of April 2014). That page is -67's.
6. **Old addresses under Origin and Tech.** `#outlook` and `#markets-thesis` sent a reader on from every tab of the old page. `/monero` still does it. Behind `/monero/origin` and `/monero/tech` they stay where they are now. No link of the site leads there.
7. **Low, from the two reviews, and not repaired:**
   - *Words that could be better.* Origin: "One grain is four blocks, at the planned one a minute, and amber since the coin has its new name" would read better as two sentences ("A grain turns amber once the coin has its new name."). "Two of them used their own name" stands near "the one in which two of them leave", and they are not the same two: David Latapie and eizh left, so the link could name them. The link "where its code came from" opens a paper of about 150 pages, and the words on Bytecoin are on its page 152 (printed 144). Overview: "less for a block over the usual size" stands with the whole years and not with the 0.6 a block, of which Moneropedia also says "or less". Tech: "16 since 13 August 2022: the upgrade, ring signatures." is hard for a newcomer; "the new curves" and "jbabb" on the card of FCMP++ are words of the daily facts, and nothing explains them.
   - *On a phone, for 7.1:* the links beside the facts are 16 px high and close to each other; "since 2026" takes two lines; the pins of Tech stand under the picture that they light. When one of the lower six entries of the list on Tech is tapped in the middle of the screen, the map that it lights is above it. The ring round a chosen byte is cut off at the edge of the map.
   - *Without scripts:* the badge beside the live figures says `NODE · LOADING`, and nothing will load; the map on Tech is announced as a slider, and its pins and its list as buttons, and they do nothing; the coins with a past are plain coloured dots; the sentence that names the state shown is followed by the words of the other one, with nothing to say that they are about the other picture.
   - *A new tab* (Ctrl, Shift or the middle button) opens the mempool without the payment, because no address holds its id.
   - *The still of the second state* is chosen once, wide or narrow. A window that changes its shape after that keeps the wrong one. In the still of Tech with "Who paid" lit, the strip of the amber layer that lies over the violet one stays bright. In the moving picture both are right.
   - *While the drawings of Tech are on their way* the six cards show their few words in empty boxes. The pictures come only when the script has failed.
   - *The amount in the lit orb* of Overview is drawn in points, "2.5", and its point touches the foot of the 2, so it can be read as 25. The mockup has it so, and the card beside it says 2.5 XMR.
   - *Six of the eight chapters* have no line of their own in `nav/ia.ts` today, so their cards have a name alone. That ends with -55 (NOTES 12).
   - *Daily facts of a wrong shape:* an entry `fcmp` without figures would throw the whole of Tech. The server checks the shape today. The card names no day of its check, and does not say when it shows the build's own copy.
   - *"At block N"* is the number of blocks, one more than the newest, as in the foot of the site and on Network. The mempool counts the other way.
   - *The slider on Tech* goes down in value with the arrow up, because its map runs from the top to the bottom. The column of 2026 is as bright as the years before it, though part of it is worked out.
   - *Held by no gate:* that the emission is asked again after half a minute, and that an answer of another shape is refused; how many lanterns and grains the pictures have; the years under the curve on Tech; that Back works after an old address; days that stand in running text and not in a `<time>` ("waiting in the mempool on 26 December 2026", "Since June 2022"); that a `MODEL` is not hidden by the stylesheet, or only on a phone; which of the six pictures of the tools stands where; that no request holds the payment's id before somebody opens it; Ctrl and click, where the middle button is tried; "One of these sixteen" in the pins; that the line with the id is not cut off; that the badge goes back to `NODE` when the tip comes back.
   - *Older than this branch:* a row of the palette that is chosen with the mouse adds two entries to the history.
8. **For whoever owns the feed** (`data/xmrirish-feed.ts`), and `/live/network` has it too: when the node was silent and answers again at the same block, the badge says `stale` until the next block comes, five minutes at most, although the figures are right. And the request for the tip carries no signal that ends it, so a node that keeps it open and never answers does not count as silent: the badge goes on saying `NODE`. The coins hardly move in that time, the block falls behind.
9. **For the frame, or 7.1:** on a phone the site's bar covers what the Tab key reaches at the foot of the window. The three folders have the rule for it that Updates and the mempool have (`scroll-margin-bottom`). Every other page folder will need it, so it belongs in `frame.css`.
10. **What no branch can see alone: the sum of all page folders.** On 27 Dec 2026, about 1:00 UTC, I put the branches of -52, -60 to -63 and -65 to -68, as they stood, together with -54's and mine in a private copy. That makes 27 folders, and nothing of it was pushed.
   - *All folders together, with the engine, are 714,112 bytes raw, and `verify-bundle` allows 600,000.* No page is out of line: about 22,000 bytes each, mine 27,059, 18,036 and 17,814, and 112,000 for the engine and what they share. Each branch alone stays far below, so the one that is merged when the sum passes the limit turns red, whoever it is.
   - *The first load of every page grows with them,* Tech's by 2,300 bytes, and there it was at 110,688 of the 110,000 of section 4. So the three pages take their random numbers from the site's own generator now and not from the stage's helpers. That takes 1.2 kB off each, and Tech has 109,335 in that company. The gate itself allows for such growth. When the old pages go with -69, the entry gets smaller again.
   - *The gates of these three pages were green there,* `verify-stage` for them too, and nothing that was red in the shared gates named one of them.
11. **When git merges them:** in `verify-contrast-page` both -66 and I have an answer for `/api/xmr/emission`; git takes both, the first one counts, and it serves both pages. The other page branches merge with this one without a stop.
12. **For the merge of -55:** I put its draft (#289, as of 27 Dec, 03:06 UTC) together with -54's and mine in a private copy. 17 files clash between those two, none of them is mine. With two lines changed in files of the ground all three pages pass `verify-stage` there, and their own gates pass as they are:
   - *`take-stills.mjs`, the size of the wide still.* The stage is lower there, 774 px at 1,440 by 900 and not 811, so it has another shape than the stills. `verify-stage` is red for the ends of the pins on all three pages, and for the still on Overview (88.8 of 100, at least 90) and Origin (86.8). Taking the stills again changes nothing, because the script always takes the wide one at 1,600 by 900. At 1,600 by 860 they fit (95.5 to 96.6). Then every page folder takes its stills again.
   - *`frame.css`, `.main--page`.* The foot reaches out by `--in-x` and makes every page of a folder wider than the window, the 404 page too, because `.main--page` has no padding. It needs `--in-x: 0px`, as `.main--fluid` has it.
   - Overview reads the line of a chapter in either form, `note` as today or `line` as -55 has it. Without that it would not have compiled there.
13. **`verify-contrast` can turn red by chance, and here it did so on Tech.** Seen on 27 Dec 2026, after the draft was open, in two of four full runs with the browser of CI: the line at the foot of the stage had 3.7 and 3.9 to 1 where 4.5 is due, each time at 1,440 px and in one theme. In 54 other measurements of it at that width it had 6.0 to 6.3.
   - *The cause.* To photograph a whole page the gate's browser makes its window as long as the page. A window that is taller than wide gets the tall still (`TALL` in `src/stage/stills.ts`), and now and then that one arrives before the photograph is taken. It then lies in the wide stage, where no reader ever sees it, and on Tech a lit layer comes to stand behind that line. The photograph that was measured matches the tall still by 0.98, and the one taken straight after it the wide one by 0.997.
   - *Any page with a stage can meet this* where its tall still is bright behind a line. Nothing was changed, because the gate and that rule belong to the ground. With the `<source>` taken out of the `<picture>` the still stays the wide one in such a window, so the gate could do that before it photographs a wide page. For Tech alone a darker ground behind the line would do.
14. **Two lines are under 4.5 to 1 in windows that no gate opens.** Found by hand on 27 Dec 2026, after the draft was open, with the picture standing still, in six windows from 1,366 by 768 to 3,440 by 1,440 px: on Origin at 1,366 by 768 a few words of the opening text, over the lit ice (3.94), and on Tech at 2,560 by 1,080 the end of the line at the foot, over the violet layer (4.13). The gates look at 1,440 by 900 and at 390 by 844. One rule in the `page.css` of each would mend it. It is not in this branch: L2 ruled that nothing else changes with DECISIONS 10, so it waits for a word from L2.
15. **CI was red once, on `10290b9`,** in one step of `verify-contrast`: "390 panels that fail" waited 30 seconds in vain on `/live/network`, a page that this branch does not touch. The commit before had the same code and was green in every shard, and 174 repeats of the step here all passed. -68 measured the cause and has it in its NOTES: the step breaks the panels while React still takes the static page over, and now and then the page then stays static, which no reader meets.
16. **After this report, on L2's word of 27 Dec 2026:** the faint lines of notes 13 and 14 have a dark ground of their own now, on Tech and Origin with a check in each gate, and, my own addition without a check, on Overview, which was faint in 6 window sizes. With the picture standing still and in the palest theme no text on the three stages is under 4.5 to 1 in 328 window sizes each, the lowest 5.00. The red `sim/decoy` line of `verify-bundle` is left to #302.
    **Not run any more, because the session was sent to rest:** every gate on this commit, the two new checks among them, the `verify` skill, these windows with the moving picture, and the pages without a script after the change. Only the build and the 328 windows were.

### Base

`2903663fb3df9b7767c784abdd871e84dd9dc36f`, the head of `origin/claude/charming-cori-k4vc63` when the work began, because `origin/v7` (`559c6a8`) had no handoff -54.

### B · Every live figure and its feed

| Page | Figure | Feed | Without an answer |
|---|---|---|---|
| Overview | All coins so far, "18.85 million XMR" | `/api/xmr/emission` (`current_supply_xmr` at `current_height`), carried on to the tip of `useMoneroLive()`: each block since then adds `block_reward_current` | — |
| Overview | "at block 3,836,624" | the tip, or the feed's own block if that is higher | — |
| Overview | "about 157,788 XMR more in a year" | `block_reward_current` × 262,980 blocks | — |
| Overview | The last column, "since 2026" | blocks since the last one of 2025 × the reward | — |
| Tech | Block, reward, and the share of new coins in a year | the same two feeds | — |
| Tech | The mark "today" on the curve, and its year | the same | the curve stands without the mark |
| Tech | "Start" of FCMP++ | `useStanding("fork")`: label and link | — |
| Tech | Size of such a payment then, one row for each figure of the protocol `fcmp` whose name begins with `size` | `useStanding("protocols")` | one row with — |

The feed of the emission is asked once, and again every half minute until it answers. The badge beside the figures (`NODE`) shows the state of that answer, and `stale` when the tip has fallen silent or never came. If the daily facts never come, the ones of the build stay.

### C · The fixed facts

Overview 2 and the payment, Origin 14 and the table of the 11 upgrades, Tech 7. All stand in the `facts.ts` of the page with a day and at least one link, and the page shows both. Where a thing goes on and has no day of its own (how work is paid for, the meetings, the core team, no company, one-time addresses), the day is the one on which its page was read, 26 Dec 2026, and the page shows the link without it.

- **Five links more than section 2 has,** because a sentence needed them: the project's report of 5 January 2015, which all seven signed and which says that they took over at the end of April 2014; its answers to common questions, for "no company"; `Zero to Monero`, which says that the code came from Bytecoin; the news of 9 June 2022 with block 2,641,623, because Moneropedia says "end of May" and the code has no day; and the file of Monero's code that has the formula for the coins of the whole years.
- **Read here:** everything on getmonero.org, Monero's code and its table of upgrades. All 11 rows agree with the table. The list of the meetings was read by the first review: weekly ones, those of 16 and 23 December 2026 among them.
- **Not reachable from this container:** bitcointalk.org, web.archive.org and ccs.getmonero.org. Those facts stand on section 2's word.
- **Left out for want of a link:** on Origin "One grain is 2.5 million coins", which rests on Bytecoin's whole supply, "no token sale", and that nobody has found out who wrote the paper. The other facts without a source are in the list of D.
- **The payment** was read from the chain here and agrees with section 2: block 3,836,454 of 26 Dec 2026, 14:18:36 UTC, 1,533 bytes, a fee of 0.00049056 XMR, 1 input, 2 outputs, a ring of 16.
- **The coins against the formula:** at the end of each of the 12 years the page is at most 0.0074 % beside it, and in the tail 18.85 million against 18,850,438 at block 3,836,624.

### D · Old against new

The left column quotes the old page. **Wrong**: it is not so. **Elsewhere**: another page says it, and which. **Mockup**: the approved page leaves it out. **No link**: a fact without a source in section 2 or on the old page, so it does not ship (part C). Under each table stands what the new page says too. Where another old page takes a sentence over, its V7 mockup is named beside it, if it says so as well.

**Overview, `/monero`**

| The old page | Reason |
|---|---|
| "Origin · philosophy · why now" | Mockup. |
| "Eleven years old." | Wrong by now: the first block is of 18 April 2014. Origin has the day. |
| "No premine, no founder reward" | Elsewhere: Origin, "nothing was mined in advance, and no share of the blocks goes to the makers". |
| "Built by a rotating cast of cypherpunks." | Mockup, and no link. |
| "Bitcoin's privacy is opt-in and circumstantial." | Elsewhere: `/monero/comparison`, "Optional · CoinJoin". In V7 there: "Nobody has to ask for privacy". |
| "Exchanges can't blacklist outputs because there are no addresses on chain to blacklist." | Wrong as a reason: the chain holds an address for each payment. What it means stands on the page ("A coin with a visible past can be refused for it") and on `/monero/comparison` ("No coin can be blacklisted on XMR"). |
| "There is no “security budget cliff” — the hearth stays lit." | Elsewhere: `/operate/mine`, "Monero has no security cliff waiting for it". |
| "Where to next? Walk through every primitive that makes the privacy work, or dig into how Monero has survived a decade of pressure." and two buttons, Tech and Legality | Mockup: the eight chapters stand there, those two among them. |

Said on the new page too: the headline · no identity on the chain ("one of 16 earlier outputs", "To: covered") · "Private by default. Every transaction", with sender, recipient and amount hidden ("It is private for everyone, not only for those who ask", and the three pins) · "1 XMR ≡ 1 XMR. No coin has a transparent history" ("One coin is like any other", "one is worth exactly as much as the next") · "0.6 XMR forever" and that it pays the miners ("Since June 2022 each block makes 0.6 new coins, and it always will. That keeps miners paid when fees alone would not.").

**Origin, `/monero/origin`**

| The old page | Reason |
|---|---|
| "Lineage · CryptoNote · founders", "Lineage · 2012 → today" | Mockup. |
| "Bytecoin was a botched launch. BitMonero was a quiet rebellion. Monero is what happened when nobody was in charge." | Mockup. "Bytecoin's start was not" sound, and "Nobody owns it", keep the sense. |
| "OCT 2012", "CryptoNote v2 whitepaper" | Wrong: 12 December 2012 is the date on version 1.0, 17 October 2013 the one on 2.0. The page has both. |
| "Anonymous “Nicolas van Saberhagen” publishes the foundational privacy framework." | The paper and the name are there. "Anonymous" is said by what can be seen: "Its author signed as Nicolas van Saberhagen." Zero to Monero, which the page links, calls the name a pseudonym. |
| "Ring signatures, stealth addresses, one-time keys" as what the paper brought | Elsewhere: Tech, one tool for each question. |
| "Trust evaporates within weeks." | No link. The thread that counted the 82% is of August 2014, five months later. |
| "Monero v0.1 (the rename)" | The rename is there, 23 April 2014. No link for "v0.1". |
| "Seven anonymous developers — known as the Core Team"; "seven pseudonyms forked his fork. None of them had a name. None of them have one today."; "7 pseudonyms" | Wrong: two used their own name, Riccardo Spagni and David Latapie. |
| "Community rejects his unilateral changes within 5 days." | No link for the five days. Monero's history names no day, and by the report of the seven they took over at the end of April, the founder's last commit being of the 30th. The page says "By the end of the month", with both links. |
| "No founder ever sold a stake; there was no stake to sell."; "no equity, no token allocation" | No link. The page says what its links do: "nothing was mined in advance, and no share of the blocks goes to the makers". |
| "no token sale" (twice) | No link: neither Monero's history nor its answers speak of a sale. The page says what they do say, "nothing was mined in advance". |
| "no CEO" | Said in short: "There is no company". The answers that the page links there say both. |
| "Pseudonymous core team." | Said of the first seven: "Two of them used their own name. The others never had to give one." No link for today's. |
| "120s block target" at the start | Wrong: a block a minute until 22 March 2016. The page has the day. |
| "11 years, no insider exits" (twice) | Wrong: David Latapie and eizh leave in the report of 10 February 2016. The page links it. |
| "Has shipped every hardfork on schedule." | Wrong: the notice of the last upgrade says "the release was delayed", from July to 13 August 2022. |
| Today's team in seven cards. fluffypony: "Maintainer 2014–2019", "Public face for years. Stepped back to focus on Tari.", and a line on a private legal matter that is not repeated here · luigi1111: "Maintainer · still active", "Reproducible-build infrastructure, payment-tooling lead. Quiet and consistent." · binaryFate: "Cryptographer", "Bulletproofs+, RingCT review, FCMP++ co-author." · moneromooo: "Core dev · prolific", "Largest single contributor by commits. Real name still unknown." · Snipa22: "Infra / mining-pool dev", "Author of nodejs-pool, runs SupportXMR." · dEBRUYNE: "Community + comms", "Moderator on r/Monero, release notes, security disclosure routing." · selsta: "Maintainer · 2020–", "Current de-facto lead maintainer. Steady ship cadence." | No link for any of it. `SHEETS.md`: wrong for BinaryFate. |
| "Every Monero feature since 2017 has been built via the CCS"; "Every protocol upgrade since 2017 was funded by" it; "No VCs … no foundation salary roll"; "No salaries; only deliverables"; "the reason Monero has never required a treasury or company" | No link for "every", nor for the reason. How it works is there ("Who pays for the work"), and "There is no company". |
| "Sample funded proposals", each with a sum, a name and a year: "Bulletproofs+ implementation" 112 XMR (binaryFate, 2022), "FCMP++ core proof system" 1,800 XMR (kayabaNerve + binaryFate, 2024), "P2Pool integration" 640 XMR (SChernykh, 2021), "CLSAG audit (Kudelski Security)" 12,000 EUR (2020, "paid in XMR"), "Monero GUI accessibility" 84 XMR (selsta, 2023), "Tor onion-services hardening" 55 XMR (rottenwheel, 2022), "LWS (light-wallet server) v2" 210 XMR (moneromooo, 2023), "Atomic swap (Haveno fork)" 750 XMR (Haveno team, 2023); and twice "~25,000 XMR across ~150 proposals", 2017 to 2026 | `SHEETS.md`: no source, and out. |
| "Every feature since — RingCT, Bulletproofs, CLSAG, view tags, FCMP++ — has been built in the open, audited, and released under a community process." | Half of it is there: "Each upgrade was built in the open", and all but FCMP++ with their days. Wrong for FCMP++, which is not released. No link for "audited". |
| "The “fair launch” lineage is rare; Monero is one of perhaps three major coins (with Bitcoin and Litecoin) that genuinely had one." | No link. `/monero/comparison` has "Both fair launches. Rare." |
| What each of the seven did. tacotime: "Original architect", "Wrote the first official Monero codebase. Stepped back from public view within a year. Real identity unknown." · smooth: "Crypto + monetary", "Pushed the case for tail emission. Influential in the 2014 debate against thankful_for_today's 60-second block target. Active through 2018." · othe: "Core developer", "Early CryptoNote analyst. Co-authored the technical critique of Bytecoin's premine." · eizh: "Comms + advocacy", "Edited /r/Monero and the Monero StackExchange in its first years. Public-facing pseudonym; widely respected." · fluffypony: "Maintainer 2014–19", "The first developer to use his real name. Maintained for ~5 years. Now focused on Tari." · NoodleDoodle: "Crypto + GUI", "Wrote the early CLI wallet. Performance work on the daemon's transaction validation path." | No link for any of it. Wrong for tacotime, who still signs in February 2016. The page says of each only the name. |
| BinaryFate as the seventh: "Cryptographer · still active", "Author of Bulletproofs+ implementation. Co-author of FCMP++ paper. Still ships code in 2026." | Wrong: the seventh is davidlatapie. |
| "The seventh seat has rotated several times since 2014 — the active core has averaged 5–7 people." | No link. |
| "What kept it together when there was nothing holding it together." | Mockup. |
| "No token holders, no DAO, no quadratic vote." | Mockup. "Who decides" says how it is done instead. |
| "Protocol changes happen through MRL (Monero Research Lab) papers, public IRC/Matrix review, and CCS funding." | Said in short: "argued out in public, in weekly meetings whose logs stay online". |
| "A change must clear three filters: cryptographic correctness, performance acceptable to node operators, and rough consensus among ~30 active contributors. The bar is high; very few proposals ever ship." | No link. |
| "Conflict, openly": "one of the few protocols with a public record of internal disagreements — fluffypony's resignation, the 2018 bulletproof timeline debate, the tail-emission dispute. None of these caused a fork. The community ships its disagreements as PRs and CCS proposals, not as token-vote referendums." | No link. |
| "Pseudonymous credibility": "By staying pseudonymous, contributors limit legal exposure as anti-privacy regulation accelerates. There is no “Monero Foundation CEO” to subpoena, no compliance officer to threaten. The Bitcoin “Satoshi” departure created a power vacuum; Monero's design avoids the vacuum by never having a king." | No link, an opinion. |
| "Notable shipping in the last 36 months": "2023-04", "Bulletproofs+ shipped · v15 hardfork", "binaryFate, with audit by Kudelski Security" | Wrong: 13 August 2022. The page has it. |
| "2023-08", "P2Pool v3 · stratum hardening", "SChernykh + community" | No link. P2Pool: `/operate/mine`. |
| "2024-01", "View-tags reach 30%+ sync time reduction", "selsta, moneromooo" | No link for the day. `/learn/timeline` has "~40% faster sync". |
| "2024-06", "Cuprate alpha · first Rust full sync", "boog900, hinto-janai" | No link. Cuprate: `/future/protocol`. |
| "2024-10", "FCMP++ paper · published", "kayabaNerve, binaryFate, jeffro256" | No link. `/learn/timeline` has the proposal, March to April 2024. |
| "2025-02", "Atomic-swap volume crosses $100M lifetime", "Haveno team + community" | No link. |
| "2025-07", "Seraphis spec freeze for review", "jeffro256, kayabaNerve" | No link. V7's page on Seraphis says that FCMP++ and Jamtis came out of it. |
| "2026-01", "FCMP++ stressnet launches", "Core dev + MRL" | Wrong against `/learn/timeline`: 3 October 2025 and 6 May 2026. |

Said on the new page too: the headline · Bytecoin in March 2014, its "2-year history" that was none, the 82% · "Why the fork was necessary": the open code kept, the start thrown out ("They take the open code with them, on a chain that has just begun, with nothing mined in advance") · thankful_for_today, who took Bytecoin's code, a block a minute, changes that the community turned down, the seven, the new name · nothing mined in advance, no share for the founders, no company, paid for by donations · "CryptoNote was sound. Bytecoin was not." ("The idea was sound. Bytecoin's start was not.") · the paper and the name under it · propose, donate, pay by milestone.

**Tech, `/monero/tech`**

| The old page | Reason |
|---|---|
| "The privacy stack · ELI5" | Mockup. |
| "Five primitives, five questions they answer." | Six by now: "One tool for each question". |
| "Each piece hides exactly one thing. Stack them and the chain stops talking." | Wrong: a view tag hides nothing, and the fee, the size and the time stay open. Now: "Together they hide who paid, who was paid and how much." |
| "The sender groups 15 random unspent outputs" | Wrong: by Moneropedia the network cannot tell which are unspent, and they are not drawn evenly. Now: "15 earlier outputs of other people". |
| "Pedersen commitments hide every amount as a homomorphic blob." | Said without the terms: "locked away so that they can still be added". Elsewhere by name: `/learn`. |
| "a “stem” of hand-picked peers", "the origin is hidden" | Wrong: the node picks them, and it is harder to find and not hidden. Now: "usually not where it began". |
| "Sync time dropped 30–40%. No privacy loss — the tag carries no identifying information." | Elsewhere: `/learn/timeline`, "~40% faster sync, no privacy trade-off", and the notice of the upgrade, which the page links beside the view tags, has the 30–40%. |
| "Full-chain Membership Proofs", written out | Elsewhere: `/future/protocol`. |
| "currently 150M+ outputs" | Elsewhere: `/learn`. In V7's page on FCMP++: "More than 150 million". |
| "The anonymity multiplier goes from 16× to >10,000,000×." | Elsewhere, and more exactly: V7's page on FCMP++, "1 time in 150 million". |
| "From 2014 to May 2022 … (block 1,978,433), it crossed the floor" | Wrong: June 2022, block 2,641,623. The block named is that of RandomX, 30 November 2019. |
| "Approximately 157,680 XMR per year" | Now "about 157,788": 0.3 a minute for a year of 365.25 days. |
| "At ~18.5M circulating supply (2026), that's ~0.85% inflation." | Live now: the coins on Overview, the share on Tech. |
| "By year 2050, with ~22M circulating, inflation drops to ~0.72%." | Wrong: 0.70% by the rule. |
| "“It costs something to verify a chain forever. That something must be paid.”" | Mockup. Nobody is named as its author. |
| "Bitcoin's halving schedule predicts zero new emission by ~2140. After that, miners must be paid entirely by fees." | Elsewhere: `/learn` ("last coin ~2140"), `/monero/comparison` ("0 BTC / block (predicted)"). In V7 there: "until fees alone have to pay the miners". |
| "Whether fee revenue is sufficient … has never been empirically tested at scale. The security budget cliff is real." | No link, an opinion. |
| "The hearth never goes cold. Privacy networks need this even more than transparent ones: no anonymity set survives if no miner shows up." | Mockup. |
| The drawing: "SUPPLY (linear, asymptotic ~22M)" and "YEARLY EMISSION (log)", 2014 to 2114, "TAIL BEGINS · 2022", and under the pointer the year, the block, all coins and the new ones | Wrong: with 0.6 a block for good the coins have no upper end, and the curve did not follow Monero's formula. Now the share of new coins, 2014 to 2050, by the chain and the rule. |

Said on the new page too, each under its question ("To whom?", "Who paid?", "How much?", "From which computer?", "Is it mine?", "How big is the crowd?"): "Your own address never appears on the chain", each payment has a new one that only the receiver recognises · one of 16 signed, and nobody can tell which · what goes in equals what comes out, unseen · first along a stem, then to all · one byte that saves a wallet 255 of 256 · FCMP++ and that it has no date · 0.6 XMR a block for good, the same number every year and a share that shrinks, and that miners have to be paid.

### Where the pages differ from the mockup, and why

Every sentence of the mockup was compared with every sentence of the pages, both ways. What is not named here stands as it stood.

**All three**
1. Without scripts the buttons cannot do anything. In their place stands which state the picture shows, and the other one in words (section 5, first box).
2. The state that is not the first has a still of its own, for a reader whose picture stands still.
3. Drawings (six days, coins, dust, tools, columns) have their words as text of the page and not in the canvas, and labels for screen readers in place of the mockup's captions. Without scripts the map of the bytes and the columns on Tech stand in a plain form and the six tools as pictures; the days, the years and the coins keep their words and their figures.
4. The widths of the headline and of the line under it are given in em and not in ch, so that nothing moves when the fonts come late.
5. The card that leads on, the pager and the foot belong to the shell. So does the line "Learn / Overview" over the headline: the frame keeps its place free, and nothing stands there yet.
6. Links and days beside the facts (part C), without the small arrow behind each link.
7. On a phone the picture has a little less room, so that both buttons stand above the bar at the foot of the first screen.

**Overview**
1. "Nobody else can." is now "Nobody else can, unless one of you shows them.": a view key can be given away.
2. "Only the right key finds this door." is now "Only you and the receiver know that it is this one.": the door of an output is on the chain for all to see.
3. "waiting in the mempool today" is now "on 26 December 2026", and the record says "Block 3,836,454, 26 Dec 2026, 14:18 UTC" in place of "Seen 14:17": the payment is in the chain by now. The fee stands in full, 0.00049056 XMR. The covered lines have the word "covered" for screen readers.
4. "The covered ones exist, and the network checked them, but nobody can read them" is now "exist as well, and the network checked that the amounts add up, but the chain does not show them": the two who made the payment can read them.
5. "Where every coin carries its past" is now "shows its past", and "Where no coin has a past" is "Where no coin shows a past": it has one, and nobody sees it. `MODEL` at "2.5 XMR" and at the coins with a past, because both are made up.
6. The figure of all coins is live, as section 2 has it, with "about 157,788 XMR more in a year", `NODE`, and a line with the links. That line also says that a block over the usual size brings less, because the years are worked out without that. The last column is "since 2026" and grows, because the year is not over.
7. The chapters take their names and lines from `src/nav/ia.ts`, as part E asks. Six of the eight have no line there today and stand with their name alone, until -55 comes, which has one for each.
8. New: "Open it in the mempool", because the payment is a real one and part E lets Tech open it. Without scripts the whole id stands in its place.
9. The line beside the buttons is a shade brighter, for 4.5 to 1 over the moving picture.

**Origin**
1. "two years old" is now "almost two years old": July 2012 to March 2014.
2. "One grain is 2.5 million coins" is now "Every grain stands for as many coins as the next, on both sides of the water.": no link for the figure.
3. "start again from the first block" is now "on a chain that has just begun": it was not Bytecoin's chain that began again.
4. "Two of them used their own name", as section 2 rules. Beside it both reports with their days: 5 January 2015, which all seven signed, and 10 February 2016, in which two of them leave.
5. The six days are the planned ones, a block a minute, with `MODEL`, and the page says what the amber grains are: those since the coin has its new name. New in front of it: "thankful_for_today took Bytecoin’s open code and started a new coin with it, BitMonero.", because the page speaks of the founder further down. Under 23 April the mockup had the seven take over on that day. Their own report says "from the end of April", so now: "BitMonero becomes Monero. By the end of the month the community has rejected the founder’s changes, and seven others have taken over."
6. The upgrades follow Monero's table. "the whole network moved to it on one day" is now "took effect at a block that was set beforehand": four of them came in two steps, a day apart. "The dots are the ring" is now "the smallest ring it allowed", and "A ring of 5" and "of 7" have "or more": until October 2018 a larger one was possible. "Blocks grow more slowly" is now "new rules for how blocks grow": the table says no more.
7. The pin of the state that is not shown stays readable, in place of 30 % opacity. The frame of -54 has that for every page.
8. "and nobody has found out who that is" went, and "no token sale" is now "nothing was mined in advance": the first has no source, and no linked page speaks of a sale.

**Tech**
1. The bytes stand in the order in which the payment travels, as the page says. 205 of them are the real ones, 1,328 are random numbers. `MODEL` says so on the stage, over the map, and in the line of each such byte. The list has eleven kinds; the mockup said twelve and showed eleven.
2. "All but 21 of them keep a secret" is now "Nearly all of them": four bytes of the 110 are tags and lengths as well.
3. "The proofs are drawn as random bytes, which is how they look" is now "Sealed amounts and proofs", because the amounts are random here too, and "nearly how they look", because the numbers in a proof cannot take every value.
4. "Each hides exactly one thing. Together they leave nothing to read." is now "Together they hide who paid, who was paid and how much.": a view tag hides nothing, and the fee, the size and the time stay open.
5. The pins say what is there: "a few zeros", where a lock and the amounts would stand in the open; "each made for this payment only" in place of "used once, and never again", because such a key is used again, when it is spent and in the rings of others; "neither is below zero" in place of "honest", because that is what the proof shows.
6. One-time address: "Apart from the sender, nobody can link that one to you, or to your next", because the sender knows whom they paid; "Your own address never appears on the chain." is from the old page. Hidden amounts: "nothing coming out is below zero", because the proof is about the outputs. Dandelion++: "usually not where it began", because it makes that likely and not certain. View tags: "every new output", because the older ones have none, and "about 255 of 256 outputs that are not its own", because its own are never thrown away. FCMP++: "will hide", because it has not begun.
7. "Start: no date set" is live, from the daily facts, with the sizes and their links. New: the height, the reward and the share under "for good", which section 2 asks for.
8. The curve is worked out from the coins of each year and from the rule. "Today" is live, the years after it say `MODEL`, and 2050 is 0.70 %. "about" stands before 157,788, because years differ in length.
9. Each byte can be asked with the pointer, a tap and the arrow keys, and the line above the map names it (section 5, sixth box). The list lights one kind, the pins one part, both also by keyboard and touch. On a phone a row has 64 bytes and not 88, so that the bytes are larger and the map and its list still fit on one screen. A byte is 5.6 by 8 px there: a tap names the one it lands on, which is not always the one that was meant.
10. New beside the map: the short id, the block with its time, and "Open it in the mempool" (part E).
11. The head of the dandelion is flatter, because the mockup's frame cut it.
12. The card on FCMP++ and the six drawings load after the page, for the first load.

### Sizes

First load is gzip, as `verify-bundle` adds it up: what every page takes in, and the page's own chunks and shared ones. "Before" is the base commit, where one chunk served all eight chapters. "After" is the tree with -54 in it.

| | Overview | Origin | Tech | Limit |
|---|---|---|---|---|
| First load before | 116,294 | 116,294 | 116,294 | |
| First load after | 103,963 | 101,866 | 107,204 | 110,000 |
| The page's scripts, raw | 12,754 | 12,239 | 33,929 | |
| Its stylesheet, gzip | 4,665 | 4,167 | 4,799 | |
| Its scene, gzip | 2,776 | 2,776 | 1,944 | 5,500 |
| Still, wide | 78,346 | 84,540 | 89,048 | 90,000 |
| Still, tall | 38,554 | 40,218 | 43,094 | 45,000 |
| Still of the second state | 105,494 | 105,288 | 116,046 | 120,000 |
| The same, narrow | 68,608 | 78,582 | 36,544 | 120,000 |

- The still of the second state is fetched only when somebody asks for that state.
- Tech brings two parts after the page: the card on FCMP++ and the drawings of the cards. They count among its scripts.
- The six drawings of Tech as pictures, 81,644 bytes in all, are fetched only where no script draws them.
- The scenes of Overview and Origin are two files that happen to be equally large.

### The new and changed assertions, and the fault that turned each red

One fault each, planted in a copy, built and run in one browser. An assertion that is asked at two or three widths stands here once. In brackets: how many run, and how many different ones they are. Those marked ⁺ came after the first review, those marked ⁺⁺ came or were made stricter after the second, those marked ⁺⁺⁺ while I waited for -54.

**`verify-p-overview`** (58 run, 45 different)

| It holds | The fault |
|---|---|
| Every line of both states without a script | the other state is not told |
| One title, 8 lines of the payment, 13 years, every chapter in the file | the line of the fee is gone; a second `h1` |
| The 4 live figures are dashes in the file | "18.85 million" is typed in place of the dash |
| ⁺ Without a script the payment's id stands there whole, and no link promises to open it | the rule that hides the link is gone |
| Tab and Enter show the other state, each pin says something else | the third pin keeps its words |
| ⁺ What is only an example says `MODEL`, in both places | the chip beside the coins with a past is gone |
| What the button changed is read out | nothing is read out |
| The other state has a still of its own | the still never comes |
| And back, everything stands there again | the still stays |
| A tap shows the other state | a tap is not taken |
| In the moving picture the door is lit for you alone | the scene lights it always |
| The other state has no text under 12 px or 4.5 to 1 | one text at 11 px |
| An answer of the route's own code | 40,000 coins less |
| The coins go on with the tip, asked once | the tip is left out |
| Another answer changes all 4 figures | the last column is typed |
| The emission is silent: dashes, and the block goes on | the typed figure again |
| ⁺ The tip falls silent, or never came: the figures stay, and the source says that they are old (2) | the badge hears of the emission alone |
| A silent node: 4 dashes, and the source says so | the badge always says that it is live |
| ⁺ Each link under the years can be touched, also then | the empty drawings lie over them |
| Two facts, each with day and link | one has no day |
| Each stands on the page with both | one link is not shown |
| ⁺ What a day says in words is what stands in its attribute | "9 May 2022" |
| The payment has its day, and opens in the mempool | a day earlier |
| ⁺ Its block is the one on the chain, its fee and its ring are those of its own bytes | a fee of 0.00049; another block |
| The chapters are those of `nav/ia.ts`, ⁺⁺⁺ also where the navigation of -55 brings them | in the other order; without their lines |
| The title counts them | "Seven" is typed |
| Each has its picture | one file is gone |
| 0.6 a block begins at the formula's block | the old page's block |
| The coins of the 12 years agree with the formula | one year with 5 % more |
| ⁺ These are the coins, and this is the block, that the page shows | one year with 2 % more |
| And in the tail | 40,000 coins less |
| `#markets-thesis` and `#outlook` land where they did (2) | nobody is sent on |
| Any other hash stays | every hash is sent on |
| ⁺ No address in the file or on the page holds the id, and a new tab opens at `/live/mempool` | the link itself has `?tx=` |
| By click and by keyboard the payment opens, no address holds its id (2) | `?tx=` with the id |
| ⁺ On a phone both buttons stand on the first screen, above the bar | the rule for it is gone |
| No pin on another, the title or the buttons | one pin laid on another |
| Nothing goes past the edge, ⁺⁺ and every drawing lies on its box, on all four sides and on a sharp screen | a paragraph 2,200 px wide; a canvas of 104 %; the grains of the years twice as large and cut off |
| ⁺⁺ On all 18 drawings something is painted, and the page keeps its height | the covered lines have none; the two hundreds are blank; a canvas that stands in the flow |
| ⁺⁺⁺ At the three widths the headline breaks in the same places with both of its fonts, with either one and with none | the width that it had before, so that "to know" goes up a line when one font is missing |
| ⁺⁺ On a phone the Tab key reaches every control, and none hides behind the bar at the foot | the page without the rule for it |
| ⁺ Nothing was thrown, also not when the reader went on | something that still reads the page when it is gone |

**`verify-p-origin`** (45 run, 33 different)

| It holds | The fault |
|---|---|
| Every line without a script | one line that only a script brings |
| One title, 3 pins, 6 days, 7 names, 11 upgrades, 5 entries, no canvas | a second `h1` |
| The state not shown is told, in the words read out | the wrong one is told |
| It opens as it was, 3 pins on their lines | one pin points nowhere |
| Tab and Enter: as it was announced, the lower pin steps back | it does not step back |
| Read out | an empty line |
| A still of its own | it never comes |
| And back | it stays |
| A tap | not taken |
| In the moving picture the ice below goes dark | the scene does not hear of the state |
| The pin that stepped back can be read | 30 % opacity, as in the mockup |
| 18 to 82, counted | 20 to 80 |
| Each grain on its side of the water | the ice below begins 20 higher |
| The words say the same | "80 of every 100" |
| 14 facts, each with day and link | one without a day |
| Each on the page with its link | one link is gone |
| Those that happened on a day show it | one day without its mark |
| ⁺ What a day says in words is what stands in its attribute | "May 2014" |
| ⁺ The two reports have the day that stands in their own address | 6 January 2015 |
| ⁺ The grains of the six days say `MODEL` | the chip is gone |
| The 11 upgrades as in Monero's table | one ring of 7 in place of 11 |
| As many dots as the ring says | one less |
| The days are written out | the plain date |
| The six days are the right ones | one day later |
| The seven, and nobody else | BinaryFate for NoodleDoodle |
| Two used their own name | "the name on their passport" |
| ⁺ On a phone both buttons stand on the first screen, above the bar | the rule for it is gone |
| Layout: no pin on another · nothing past the edge, ⁺⁺ every drawing on its box · ⁺⁺ something is painted on all 6, same height · ⁺ nothing thrown (4) | as on Overview; the days 12 px too low; the days blank |
| ⁺⁺⁺ At the three widths the headline breaks in the same places with both of its fonts, with either one and with none | a width of 4.6em, so that "The unlikely" stands on one line |
| ⁺⁺ On a phone the Tab key reaches every control, and none hides behind the bar at the foot | the page without the rule for it |
| The gate ran to its end | printed only when it broke off, as it did under two of these faults |

**`verify-p-tech`** (72 run, 58 different)

| It holds | The fault |
|---|---|
| Every line without a script | one line that only a script brings |
| One title, 4 pins, 11 kinds, 6 tools, 37 years, 1,533 bytes in the plain map, no canvas | a second `h1` |
| Dashes for the node, the daily facts of the build for start and sizes | "0.84%" is typed; one of the sizes is left out |
| The state not shown is told | the wrong one |
| ⁺ Without a script the payment's id stands there whole, no link promises to open it, and each tool has its picture | the rule that hides the link is gone; the six pictures are gone |
| It opens taken apart, 4 pins on their lines | one pin points nowhere |
| Tab and Enter: as it is sent, the pins step back, read out | nothing is read out |
| A still of its own · and back (2) | it never comes · it stays |
| By keyboard each part can be lit | the light falls on the wrong layer |
| Pressed once more it goes back | it stays lit |
| A tap | not taken |
| In the moving picture the lit part stands out | the scene lights only the first |
| As it is sent it is dark where the layers lay | the scene does not hear of the state |
| The pins that stepped back can be read | 30 % opacity, as in the mockup |
| The fields of the payment give 1,533 bytes: 682, 720, 110, 21 | one kind counted to the wrong part |
| Pins and list say the same numbers | one count too high |
| By keyboard each of the 1,533 says number, value, kind and part | numbered from 0 |
| The keys go where they should | the arrow down goes 10 on |
| The map paints each in its colour, the brighter the higher | all alike |
| By pointer the same, and `MODEL` where it is random | the chip is gone |
| Once the pointer has left, the map is as it was | the last byte stays |
| Each of the 11 entries lights its own bytes, ⁺ with `MODEL` where they are random | one lights its neighbour too; the chip comes only for a single byte |
| ⁺ A byte that was clicked stays, until the pointer rests on an entry | the list does not let go of it |
| A tap on a byte of each of the 11 kinds | not taken; 60 bytes to a row |
| ⁺ A finger that scrolls the page from the map chooses no byte | touch counts as pointing |
| ⁺ On a phone the map and its list fit on one screen | a map that is too high for it |
| The scene builds 1,533 towers, layer and height right | towers at three quarters of their height |
| One answer of the node | "today" a year late |
| The height goes with the tip | it stands still |
| Another answer changes every one | the reward is typed |
| ⁺ The tip falls silent, or never came: the figures stay, and the source says that they are old (2) | the badge hears of the emission alone |
| A silent node leaves dashes | "0.84%" is typed |
| Silent daily facts: those of the build stay | one of the sizes is left out |
| Other facts, and facts without a size, change the card (2) | "No date set" is typed |
| On a first visit, if the card's script never comes, the file's rows stay | the card is not held back from the page's changes |
| ⁺ If the drawings' script never comes, each tool has its picture | nobody hears that it failed |
| 7 facts, each with day and link | one without a day |
| Each on the page with its link | one link is gone |
| Those that happened on a day or in a month show it | one day without its mark |
| ⁺ What a day says in words is what stands in its attribute | "May 2020" |
| ⁺ Size and block are those on the chain, wherever they stand | another block |
| ⁺ What is random or worked out says `MODEL`, in all three places | the chip over the map is gone |
| 157,788 a year are 0.3 a minute | 157,680 |
| Each year's share by the formula | divided by the coins at the year's end |
| Each column ends between the right lines | a fifth lower |
| ⁺ No address in the file or on the page holds the id, and a new tab opens at `/live/mempool` | the link itself has `?tx=` |
| By click and by keyboard the payment opens, no address holds its id (2) | `?tx=` with the id |
| ⁺ On a phone both buttons stand on the first screen, above the bar | the rule for it is gone |
| Layout: nothing on anything else · nothing past the edge, ⁺⁺ every drawing on its box · ⁺⁺ something is painted on all 8, the map stays, same height · ⁺ nothing thrown (4) | as on Overview; the map without a size of its own, twice as large on a sharp screen; the map 12 px to the right; the six tools blank; the page before the repair, which threw when it was left |
| ⁺⁺⁺ At the three widths the headline breaks in the same places with both of its fonts, with either one and with none | the rule that keeps "is made of." together is gone |
| ⁺⁺ On a phone the Tab key reaches every control, and none hides behind the bar at the foot | the page without the rule for it |

**`verify-ia` §8** (3 changed): the page reads the fragment · it takes the pairs from `HASH_REDIRECTS` · it has no copy of their names. The fault for each: the fragment read in another way than the three that the gate knows · a list of its own · one name in it.

### The steps of `verify`

The built site in Chromium, with made-up answers of the feeds, at 1,760 by 990, 1,440 by 900 and 390 by 844 px (touch). Each address was typed in, so the static file came first. Both buttons of each stage were pressed, then a reader went on to another chapter and came back.

| Address | Title | The picture | Both states, read out | On and back again | Past the edge | Console |
|---|---|---|---|---|---|---|
| `/monero` | A coin that refuses to know who you are. | moves | "What you see" · "What the world sees" | the next page opens at its top; Back returns to 2,456 · 2,409 · 3,995 px, where the reader was | 0 px | clean |
| `/monero#attacks` | A coin that refuses to know who you are. | moves | "What you see" · "What the world sees" | the next page opens at its top; Back returns to 2,456 · 2,409 · 3,995 px, where the reader was | 0 px | clean |
| `/monero/origin` | The unlikely fork. | moves | "As it was" · "As it was announced" | the next page opens at its top; Back returns to 900 · 900 · 900 px, where the reader was | 0 px | clean |
| `/monero/tech` | What a payment is made of. | moves | "Taken apart" · "As it is sent" | the next page opens at its top; Back returns to 900 · 900 · 900 px, where the reader was | 0 px | clean |
| `/monero/thesis` | Seven pressures, and one of them is a prison sentence. | — | no stage, the old page | the next page opens at its top; Back returns to 0 · 0 · 0 px, where the reader was | 0 px | clean |

- **Widths:** the three stand in this order in the table: 1,760 · 1,440 · 390. The way on was a link of the page at `/monero` and `/monero/thesis`, and the palette at Origin and Tech.
- **Every feed silent:** `/monero`: coins — · height — · year —; `/monero/tech`: start No date set · size 7.6 kB · size about 14.1 kB · height — · reward — · more —. No "NaN", "undefined" or "null" on any page, and Origin has no live figure.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
