---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-68
branch: claude/nifty-lovelace-nf76y2
base: v7
status: done
archived: false
mode: normal
outcome: "The wall of 21 simulators stands as approved, a simulator is a folder in one frame, and the first one in it is new: a night sea on which one light of sixteen is real."
written_by: cowork
owner: claude-code
---

# HANDOFF — Simulators, their frame, and Time tide

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-68.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Simulators and (each simulator) look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `simulators` | Simulators | `/learn/simulators` | `learn/40-wall.js` |
| `sim` | (each simulator) | `/learn/sim?p=<id>` | `sims/05-frame.js` (the frame), `learn/50-tide.js`, `51-tide-page.js` (Time tide) |

**Seven sessions wait for this one.** -71 to -77 bring the other twenty simulators, all at once, as soon as it is merged. What section 3 fixes for them cannot move after the merge.

**The twenty have been approved since these files went into the repo.** The first commit puts 34 files over the ones that are there: 27 new ones in `src/sims/`, and seven that now know them. From the root of the repo:

```
curl -sSfLO https://raw.githubusercontent.com/aqua-019/irishupdates/c071318b0302406b1ee31bdea15ae8ddbd8a3f6b/V7-sims.zip
echo "caf647dd800f6bba0058e337188deb440ecad467537e6c4ef43a59f201c32223  V7-sims.zip" | sha256sum -c &&
  unzip -qo V7-sims.zip -d docs/v7-mockups/pages; rm V7-sims.zip
```

If the sum differs, STOP. The file itself stays out of the repo.

The 21 simulators live in `src/protocols/` and are listed in `views/protocol-meta.ts`. Only Time tide (`decoy`) gets its new form here.

**Live, and where from:**

- Nothing. Time tide is a model and says so.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Time tide:

- The curve in the wallet: shape 19.28, rate 1.61: <https://github.com/monero-project/monero/blob/master/src/wallet/wallet2.cpp>


## 3 · SCOPE

**IN**

**A. The pages,** in `simulators`, `sim` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **The wall** shows 21 screens in its groups, each with its name, its line and what it explains. `protocol-meta.ts` gets the names and lines of the mockup's list, and with them go two old errors: a wallet does not get 256 times faster, and an address of Jamtis does not have 75 characters. The navigation of -55 (`src/nav/simulators.ts`) reads its names from there: change words and leave the fields and their meaning as they are. The group is called `Upgrades and ideas`. Seraphis is the design that FCMP++ grew out of, and it is not planned any more.
- **The frame** is the one of `05-frame.js`: title, chip, stage, a card that says what just happened, a dock with the controls, the parts below, and all twenty-one at the end. An old simulator runs in its stage as it is, with its own controls and its own words, until its new form comes.
- **A simulator is a folder,** `app/src/v7/sim/<p>/`: `form.tsx` (default export), `scene.ts`, its sums in a file without React, `facts.ts`, `stills/`, `limits.json`. The page finds it by itself (`import.meta.glob`), and so do the gate, the limits and the script of the stills. Where there is no folder, the old one stands. Adding one changes no other file. `decoy` is the first.
- **What they share** stands once, beside the page: the card, which is read out when it changes, the sliders, buttons and choices of the dock, a thousand grains, the histogram of grains, the random numbers with a seed (`lcg`, `rng`) and the helpers of the shaders (`GX`). With the same seed they give the mockup's numbers.
- **Time tide.** The ages come from the wallet's own curve: gamma over the logarithm of the age in seconds, shape 19.28, rate 1.61, with the ten blocks of waiting. `Picked as wallets do` against `Picked evenly from all years`. `Cast again` throws sixteen new ones, `Show me` tells which was real. It leads to `?p=ospead`, as it does today.
- **An unknown `p`** names what was asked for, with the wall below it. It never opens another simulator. `?p=` keeps every name that it has today.

**F. The gates:** `verify-p-sim.mjs` is new and walks over every simulator's folder by itself: it opens at its address, its picture is close to the mockup's by the measure of `verify-stage`, its controls work with the keyboard and change the card, with motion and without, it has its chip, and it stops when it is left. `verify-sims` asks which simulators have a folder and holds the others only, so that -71 to -77 need not touch it. The rows for `/learn/sim` follow in `verify-reduce`, `verify-ground`, `verify-perf`, `verify-vitals`, `verify-explorer`, `verify-chart-legibility` and `verify-protocol`. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. Also `views/protocol-meta.ts`, the 34 files of the mockup, and in the tools of -54 (`take-stills.mjs`, `folders.mjs`, `verify-bundle`) what they have to know about a folder in `sim`. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -68. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#simulators`.
- First load, gzip: `/learn/simulators` 100,000 and `/learn/sim` 93,300 at most. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-stage` is green for `simulators`, `sim`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] The 34 files stand in `docs/v7-mockups/pages/`, `node docs/v7-mockups/pages/build.mjs` builds a page from them that opens at `#thermostat`, and `verify-future` finds nothing in them.
- [x] **A folder is enough.** A throwaway folder for `metronome` with a form, a scene, its sums and its limits shows up in the page, in `verify-p-sim`, in `verify-bundle` and in the script of the stills, and `git status` names nothing outside it. Without it the old one stands there again.
- [x] Each of the 21 opens from the wall and by its address, in the new frame, at 390 and 1,440 px, and the old twenty draw what they drew before.
- [x] A thousand casts of Time tide give ages whose median and quarters agree with the wallet's curve, within a twentieth. Guessing the newest one is right about as often as the page says.
- [x] With a fixed seed the cast is the mockup's: the real one is the ninth of sixteen.
- [x] Leaving a simulator stops it: no frame, no timer, no worker.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/learn/simulators`, `/learn/sim?p=decoy`, `?p=fcmp`, `?p=skyline`, `?p=stressnet` and `?p=nonsense`, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-simulators`, `verify-p-sim`, `verify-sims`, `verify-reduce`, `verify-ground`, `verify-perf`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: done. Everything in section 3 is built, tested and reviewed, and `v7` at `430d9ee` (with -54) and `main` at `a451c2d` (#286) are in the branch. L2 may want to look first at the steps for -71 to -77, at "What went, with its subject", at DISCLOSED, and at the note that the ground does not tell a page when its scene did not come.
MODEL: the lead for the code, the gates and the pictures; `design-reviewer` and `director-quality` as judges, each on the model pinned for its seat in CLAUDE.md's lineup.
EFFORT: the two seats as pinned. For the lead `printenv CLAUDE_EFFORT` prints `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Three boxes need a word:
- **Box 12, nothing outside YOURS.** `verify-stage.mjs` stands under DISCLOSED, and what came with `main` under SCOPE SWEEP.
- **Box 13, the commands of section 6.** All exit 0 on `f9731a2`, the tree with `v7` and `main` in it, in CI's browser and with CI's fonts, the gates one after the other. No gate is red that is green on `v7`. What came after that commit is this file alone. The two new gates are green in a newer Chromium as well. The 39 browser gates that section 6 leaves to CI were run before the merge, with all of -54 in the tree: exit 0, `verify-mm-cells`, `verify-mm-insp` and `verify-mm-list` only when nothing else ran beside them. What was red on the way stands under REVIEW, and one step of `verify-contrast` that is not of these pages under NOTES.
- **Box 15, the reviews.** Two rounds were the limit, so the repairs of the second are confirmed by their gates and by the lead alone.
REVIEW: two rounds, both in fresh contexts that did not build it. One re-judgment home for gates, code and figures: `director-quality`. For the look and the use: `design-reviewer`.
- Round 1, five passes: 23 findings, 1 High, 13 Medium, 9 Low. The High and Medium ones are 11 different faults, all reproduced and repaired.
- Round 2, two passes, only on the repairs: 6 findings, 5 Medium, 1 Low. The five are reproduced and repaired. The repairs of round 1 held.
- None was dismissed, and none came back. What is Low stands under NOTES. **What was repaired after round 2 has been seen by its gates and by me, and by no second pair of eyes.**
- The rehearsal of section 6 found two more after that. On a phone "Point at a screen" stands on the bright line round the one who looks at the wall, and had 3.35 to 1 in a quarter of the moments. `verify-stage` looks at one, and had met better ones. The words have a ground now, 8.84 at the lowest by the stricter measure that -54 brought in since, and the wall's gate has a line for it.
- The other: the frame looked every 400 ms whether its picture had come, also in a tab that nobody sees, and `verify-perf` was red. It stops there now. The same look put back what had stood at the first render, so a simulator whose data come later could not be picked with the pointer where the picture stands still. The trial with `skyline` showed that, and `verify-p-sim` asks it now.
- While waiting for -54 a fourth trial showed one more, in the dock on a phone. It is told below. And three questions that shared gates had asked of the old simulators had gone with their address. `verify-p-sim` asks them now.
SCENARIO-STATUS: none, normal mode
LOOP LOG: round 1: 23 (1 High, 13 Medium, 9 Low) · round 2: 6 (0, 5, 1) · no fingerprint twice

*Base: `2903663fb3df9b7767c784abdd871e84dd9dc36f`, the branch of -54, with its later commits up to its last, `e80761f`. Since 27 Dec 2026 `origin/v7` at `430d9ee` (with -54, #288) and `origin/main` at `a451c2d` (#286) are merged in.*

**How a simulator is added, for -71 to -77**

1. Make `app/src/v7/sim/<p>/`, with the name that `?p=` has today. No other file changes. `decoy/` is the example, and the head of `sim/page.tsx` lists the files. Two more, for the gate alone, stand in step 9.
2. `form.tsx` returns a `<Frame>`. `title` with its `<em>`, `wide` is the number that the mockup has before `ch`, `say` is the card, `score` the line below it, `dock` the controls, `over` the `<Label>`s (`style` takes the colour, the alignment and the size that the mockup writes into one, and a `span` in it is its small second line), `spots` what can be picked in the picture, each with a name for the ear that says what it is, and the parts below are its children. It takes in `import.meta.glob("./stills/index.ts", { eager: true })`.
3. `scene.ts` is the mockup's, one to one, with `GX`, `stars`, `seg` and the others from `../gx`. `glide()` replaces what the mockup eases by a constant for each picture. `pow()` of what may be below zero becomes a product. More than 100,000 points go into a `*build` with a `yield` every 5,000: a `yield` draws no random number, so it changes nothing in the picture.
4. The sums stand in a file without React, with `lcg` and `rng` from `../random`. Drawn in the same order, the random numbers are the mockup's, and so are its figures.
5. In `facts.ts` every export has `href` and `day`, and a `<Source of={…}>` shows it. The gate counts them, and a source that is none of them is red.
6. **After every button the card has other words, in every state of it,** if only for the ear (`sr-only`). A card that changes by itself gets `aloud={false}`, a figure that runs by itself goes into `running`. What the scene finds out or moves by its own clock reaches the page as a place, read in `onFrame`. Where the picture stands still there is no scene, so the page takes the last value at once. With a slider the words change within five steps of an arrow key.
7. `Thousand` and `Grains` are there. The canvas of a drawing of your own lies `position: absolute` in a box of fixed height, or it grows with every frame. Its `aria-label` is what stands there without a script.
8. `npm run build`, `node scripts/take-stills.mjs sim/<p>`, `npm run build`. Then `limits.json`, from what `npm run verify:bundle` prints. The stills are taken while no feed answers, so a picture of live data has to look right when it is empty. Those data go into `data` of the `<Frame>`, held by a `useMemo`, because a new object builds the scene again. What the reader changes in the shape itself goes the same way, as the mockup does with `App.S.upload` in View tags, Assembly line, Bloodhound and Balance: the old picture goes on until the new one is there, so a slider needs no wait of its own.
9. `node verify-p-sim.mjs <p>` asks the rest. **It compares yours with the mockup's:** the parts and the controls by name, and at least as many labels, drawings and sources. Controls below the stage count too, a row of a table that can be picked among them: Jamtis, Carrot, the two-key chamber and the tailor have some. It works each one, and something there or on the card has to change. What only yours has to hold goes into a `check.mjs` in the folder, as `decoy/` has one. Where yours differs from the mockup on purpose, that file exports `has`, with the reason beside it, and the line of the gate prints what differs. With live data it exports `feeds` as well, which answers with the mockup's own values, and a `mockup.json` holds those of the scene.
10. **Where the picture stands still,** `useStill()` is true: with reduced motion, saved data or no WebGL2, and when the scene or the engine does not come. The last two show a moment after the page is there. The frame has the chip and the rings. What else your picture would have shown, the card says.
11. `verify-sims`, `verify-reduce` and `verify-chart-legibility` leave the old one out by themselves, and so does `verify-p-sim` with what it asks only of an old one: that FCMP++, Carrot, Seraphis and Jamtis say that there is no date yet, that the stress test leads to the Superstress hub, and that the depth in the fee auction is what the route knows of the pool. What of it still holds for yours goes into its `check.mjs`. What they held and yours loses, name it.

**Tried with four folders, in throwaway copies.** `metronome`, as the handoff asks. `ospead`, the hardest of the twenty: a slider, a scene that moves its own value, a button below the stage and drawings of its own. `skyline`: live figures, here from a made-up feed, a chip of its own, and houses that are picked by their area. And `ringct`: a slider that builds the scene again, letters made of grains, six places to choose from, and labels that come and go with them.
- The page, the gate, the limits and the script of the stills found each by themselves. Nothing outside its folder had changed, and without it the old one stands there again.
- `ospead` passed all 16 lines of `verify-p-sim` at its first run, with 100.0 of 100 of the light in the same place. It showed one gap, that a `Label` took no `style`, and that is closed. Its first load is 107,553 bytes with its form, its scene 2,983.
- `skyline` has 100.0 of 100, too, and with a silent feed an empty town and an em-dash. It showed a fault of the gate: that held the still, which is taken while no feed answers, against the picture of a feed that does. It is repaired, as is what the frame did with data that come later, and `skyline` passes all 16 lines.
- `ringct` has 100.0 of 100 as well. It showed that six places to choose from stand out to the side of a phone, as in the mockup. Such a choice goes on in a second line now, and `ringct` passes all 16 lines.
- I then went through the mockups of all twenty for what they take from its frame, its kit and its stylesheet for simulators. The frame, the parts, `src/stage` and `sim/page.css` have all of it, so no folder needs a stylesheet of its own. Only `.vh` is called `sr-only` here.
- What the gate holds a picture against is steady for all 21: drawn three times, in two orders and alone, each mockup gives the same picture to 100.0 of 100, and 2.7 to 25.5 of 100 points are lit, where the gate allows 2 to 60.
- With all 21 in folders, 18 of them copies of `metronome` and `ospead`, every limit holds. The second folder moves Time tide's first load by 900 bytes, because the shared parts get a file of their own, and each one after it by 40. The gate takes four minutes then.

**Live figures:** none. Time tide is a model, and so is the wall.

**First load, gzip, and what comes after it, in bytes**

| | Before | Now | Scene, gzip | Stills |
|---|---|---|---|---|
| `/learn/simulators` | 108,954, a tab of `/learn` | 97,618 | 3,180 | 81,526 and 43,758 |
| `/learn/sim` | 93,979 | 92,658 | | |
| Time tide in it | | 105,643 with its form | 2,952 | 87,630 and 42,560 |

**The page is counted as before,** without the script of the single simulator, because that is a second request, as it was on the old page. Whoever counts it in has 105,643 for Time tide: 90,911 are the site's own script, 1,747 the page, 4,106 the stage, 8,879 the frame, the parts and Time tide itself. That is 5,443 over the 100,200.

**The list of D: what the old pages say and the new ones do not.** `M` = left out by the mockup.

| Old sentence | Now |
|---|---|
| **The old wall** (`/learn/simulators`) | |
| "Interactive · 15 protocol simulators" | Wrong: it counted two of the three lists. "Twenty-one machines you can touch." |
| "See the cryptography move." "Every privacy primitive in the Monero stack, rendered as a metaphor you can run. Open any one full-bleed in the simulator." | M. The chip "Models, not live data" and "Run it →" stand on the stage. |
| Groups "Privacy primitives", "Metaphors & economics" | The four groups of the mockup. |
| "Run simulator →" on each card | "Run it →" on the card in the picture. In the list below the whole entry is the link. |
| View tags: "256× wallet scan acceleration with a 1-byte hint." | Wrong, as section 3 says. "One byte tells a wallet what to skip." |
| Jamtis: "75 characters with meaning, and a checksum that bites." | Wrong, as section 3 says. "Weaves addresses with separate powers." |
| FCMP++: "Ring of 16 → anonymity set of 150M+ outputs." | "From a ring of 16 to the whole flock." The number stands in the simulator and in the tab Tech of `/monero`. |
| Decoy selection: "Gamma-over-log-age decoy sampling across the timeline." | "The wallet fishes 15 others out of the past." That the curve lies over the logarithm of the age: M. |
| Dandelion++: "Stem-then-fluff propagation hides the origin peer." RingCT: "Output → confidential tx in five stations." Stealth address: "Diffie-Hellman exchange across silent rooms." Seraphis: "Membership, ownership and amount proofs pulled apart." Carrot: "Incoming visible; spends and balance sealed." Cuprate: "Two implementations agreeing block by block." Stressnet: "FCMP++ under deliberate load; dynamic block size responds." OSPEAD: "The decoy distribution vs how outputs are really spent." Hearth: "Volumetric flame — subsidy vs tail over 50 years." Metronome: "The 2-minute block heartbeat." Silo: "BTC fixed cap vs XMR perpetual faucet." Thermostat: "Two needles tracking toward target." Lighthouse: "Sweep speed = hashrate; difficulty keeps the rhythm at 2:00." Auction: "Bidding paddles set the fee market." Skyline: "City skyline + HHI concentration index." Bloodhound: "A hound losing the scent." Balance: "Sealed envelope on a balance scale." | The lines of the mockup's list. What the old line said is what that simulator shows and says itself. The names "Stressnet", "Stealth address", "Block target", "Monetary policy", "Difficulty adjustment", "Hashrate rotation", "Mempool fees", "Pool decentralization" and "Confidential amounts" are the mockup's now, too. |
| The status "PRIVACY IS NOT OPTIONAL" and the four tabs of Learn | M. The way to Journey, Timeline and Quotes is the navigation. |
| **The old page of a simulator** (`/learn/sim`) | |
| "educational models of protocol behaviour — not live chain data" beside the badge MODEL | The chip "Model, not live data" on every simulator, old and new. |
| The switcher with the four groups above the simulator | "All twenty-one" at the end of every simulator, each in the colour of its group. |
| "There is no simulator with the id “x”." | "There is no machine by that name. You asked for “x”." |
| "You were not redirected to a different simulator, because showing you the wrong protocol would be worse than showing you nothing." | M. It is still so, and the gate holds it. |
| "Pick one of the 21 registered simulators from the switcher above." and the list "Registered ids" | "These are the 21 that there are", and the wall with its 21 links below it. |
| "the simulators failed to load — this is usually a blocked or dropped request. Retry, or carry on with the rest of the site." | "Time tide did not come. One of its scripts was blocked, or the connection was cut off." with "Load it again" and "All simulators". |
| **The old Time tide** (`?p=decoy`) | |
| "MONERO PROTOCOL · 01 · RING SIGNATURES · CLSAG", "FIG. 01", the badge "Ready" | M. CLSAG stands in `?p=ringct`, `?p=fcmp`, and with its audit in the tab Origin of `/monero`. |
| "Decoy selection — 16 statistical twins" | "Which one is real?" and "One of these 16 is yours." |
| "The signer chooses 15 decoys from the chain's own UTXO set, weighted toward recent ages." | On the wall: "The wallet fishes 15 others out of the past." Here: "The wallet expects most coins to be spent again within days, so most of the others come from there too." |
| "From the verifier's seat, none of the 16 is distinguishable from any other." | "The signature proves that one of them is spent, and not which." |
| "gamma over log-age · model approx", "Drawn here: log-space approx", "The curve drawn here is a log-space approximation of that shape" | Wrong now: the ages come from the wallet's curve itself. |
| "not the wallet's exact sampler" | **Still true, and M.** The wallet does not draw an age under twenty minutes again, as the page does, but puts it anywhere into the first half hour. It counts the age in outputs, by the pace of the last year. And it takes none from before RingCT. |
| "DENSITY CURVE = SAMPLING WEIGHT", "The curve is the sampling density." | M, in words. The sea is still as high as many coins are picked at that age, and the histogram below counts 3,000 picks. |
| "AGE OF OUTPUT ⟶ (days since mined)", "◀ MORE RECENT · OLDER ▶", 0 to 90 days | "an hour old, a day, a week, a month, a year" on the water, and the same marks below the histogram. |
| "↓ TRUE SPENDER", shown from the start | Only when it is asked for: "Show me". |
| "SPOTLIGHT TEST — pick the real spender", 16 tiles with one lit from the start | The 16 buoys can be picked, and the card counts how often that was right. |
| "Verifier sees: 16 valid signatures" | Wrong: there is one signature for all 16. |
| "P(spotting real spender) → 1/16", "P(guess) 1/16 ≈ 6.25%", "Anonymity set 16", "Ring size 16" | "luck alone: 1 in 16". The term "anonymity set" stands in `?p=fcmp`. |
| "The buoys are 16 UTXOs the wallet pulled up from the chain. One of them is the real spender. Fifteen are statistical doppelgängers." | "Your boat has a line to every buoy. The signature proves that one of them is spent, and not which." The word UTXO: M. |
| "Monero samples each ring member from a gamma distribution applied to the log of output age (wallet2's gamma_picker, shape ≈ 19.28, rate ≈ 1.61) — heavy near recent outputs, where most real spends occur, tapering into older ones." | "The curve in the wallet", with "gamma, shape 19.28, rate 1.61" and the link to the file. That it lies over the logarithm of the age: M. |
| "The intent is that the distribution matches real spending behaviour, so the true spender's age is always somewhere on the wave the verifier already expects" | "The wallet expects most coins to be spent again within days, so most of the others come from there too." |
| "whether it actually does is the open question OSPEAD studies." "this whole mechanism rests on the decoy distribution matching how outputs are really spent. Monero Research Lab's OSPEAD work asks whether it does." | "Whether people really spend like that is another question. Open the OSPEAD simulator →" That it is work of the Monero Research Lab stands there. |
| "True spender age 7d" | Another one with each cast. The card says how old it is and which one by age. |
| "Sample 15 ages. From the gamma picker over log-age. Most land in the last week." | "3,000 picks, one grain each", and the sentence after it. |
| "Resolve to UTXOs. Pick a random output that existed at each sampled age." | "A pick is an age, and a coin that is about as old is then taken." The mockup does not have this sentence. |
| "Shuffle. Mix the real spender in among the 15. Order is uniform." | M, and it stands nowhere else. The buoys lie in such an order. |
| "Sign ring. CLSAG — one of the 16 keys produces a valid signature." | "The signature proves that one of them is spent, and not which." |
| "Cracks in the wall: heuristic analysis can sometimes shift probability away from 1/16 toward a smaller set (output-age outliers, multi-input pattern matching)." | The part about age is "Why the choice matters". The part about several inputs: M, and it stands nowhere else. |
| "FCMP++ retires this surface entirely — see F6 · FCMP++." | Said in `?p=fcmp` and `?p=ospead`. |

**Where the pages differ from the mockup, and why**

*The wall*
- The shader of the mockup takes `pow()` of numbers below zero. Here they are squared by hand.
- The zoom before a screen opens was for the film. A click opens the screen that is lit. A finger lights one up first and opens it with the second tap.
- The dock lets a finger through to the screens behind it. "Point at a screen" has a stronger ink and a thin dark ground, for 4.5 to 1. Without a script it goes on: "or take one from the list below".
- Where the picture stands still, no other screen can light up. A line goes round the one that the card names.

*The frame*
- The card is read out when it changes. The line of crumbs is there and hidden: the row of -55 says it.
- The labels on the picture stand in full ink on a thin dark ground, because the sea behind them moves and has every brightness.
- **Where the picture stands still** there is a chip "Still picture", the buoys have rings, and the card says that the picture shows the first cast. Every state can be reached, in words and rings. It is so, too, without WebGL2, and when the scene or the engine does not come.
- A page for a simulator whose script did not come. Without a script a drawing is described in words, the dock says that the controls need JavaScript, the card that nothing answers, and "Worked out in your browser" goes on with "or when this page was built".

*Time tide*
- `Cast again` does not show the next real one for a second, as the mockup does. The lines from the boat stand in the first picture already.
- "Right." has no "That was luck." when the others are picked evenly, because then it was not.
- The link to `?p=ospead`, which the handoff asks for, stands below the curve.
- Room for 190,000 points instead of 320,000. It has 186,074, as the mockup.
- On a phone some of the sixteen lie outside the picture, as in the mockup, and the real one of the first cast is one of them. A ring with an arrow at the edge shows where it is.
- For a screen reader each buoy has its number and its age, and the card says the number of the real one.
- "A pick is an age, and a coin that is about as old is then taken" stands below the curve, because the page works with ages and the wallet with coins.
- At 390 px "929" and the names below the curve no longer run into each other.

**The faults that were planted.** Each line of a gate that is new or changed was red once, on a copy with the fault:

| Gate | Fault → what turned red |
|---|---|
| `verify-p-simulators`, 29 lines | *what it says:* a word in a line of `protocol-meta.ts` · an address with another name · two simulators with each other's address · one digit of a colour · another title · the chip without "not live data" · a `console.error`. *Seen without a script:* the list shown by a script only · another screen lit on the still · a list 1,500 px wide · the dock with nothing but "Point at a screen". *In use:* the line always round Murmuration · a line in every picture that stands · no line where the scene does not come · a second canvas · the card always live · no click on the picture · the pointer takes the next screen · the focus picks nothing · Enter does nothing · nothing lights up under the pointer · the words in the dock without their ground (3.28 to 1) |
| `verify-p-sim`, for each folder | the day of the fact gone · a drawing without a height · "Show me" off while the picture stands · the dock swallows keys · an interval that never ends · labels at 30% ink · a text of 11 px · the dock covered at 390 px · a `console.error` · the camera turned by .04 (picture 86.0, still 85.4 of 100), and once by .2 under live data (81.7 and 81.7) · another title of a part, two labels and a drawing less · a source that is no fact · no picture at 390 px, twice red · a slider that says nothing, while one whose words change with every third step passes · below the stage a dead button and a dead row, while working ones pass, the row that is picked already among them · a `has` with a number for a list · no scene at all: 7 lines red · all 21 as copies of `decoy`: 20 wrong titles, 20 wrong pictures, 2 wrong chips · no folder at all: "0 in folders" · on the picture that stands, the places of the first render, before the data were there |
| `verify-p-sim`, Time tide's own | another cast · another seed · other words on the card · a wrong age · a count that is not set back · a link that leads elsewhere · no light for "Show me" · ages times 1.01 · the buoys called "from the left" · a wrong number for the real one · no ring at the edge |
| `verify-p-sim`, the frame | `aria-live` off · a seed that is .001 off · easing by picture instead of time · a name that is not encoded · a name that every object has, `constructor` and two others · the page not at its top after a link · the chip gone · an interval that never ends · labels in the wrong unit · the chip not without a script · the words about controls and figures not without a script · a scene or an engine that does not come and nobody notices · the same without WebGL2 · the card without its line where there is no script · no boundary round a simulator · another one as the first · the static page gone too early · a drawing without its words · six places to choose from without the second line · in the old ones: FCMP++ with a year instead of “no date set”, the stress test's link to another page, and a depth that counts the list and not the pool |
| `verify-bundle` | the scene in the script of the form · a folder that the build does not know · no `limits.json` |
| `verify-stage` | the scene fetched with reduced motion · a still 9,000 bytes heavier, in the folder of a simulator |
| `verify-sims` | two names open the same one · the chip gone · a link that leads elsewhere · an old one that works 25 ms for each picture |
| `verify-reduce`, `verify-chart-legibility` | an animation without end, 20 rows · labels of 4 px, 10 rows · a text of 40 px beside labels of 12 |
| `verify-vitals` | a scene that works 100 ms for each picture: 1,040 of 500 ms |

**What went, with its subject**

- `verify-sims` §2, an unknown `?p=`: `verify-p-sim` asks it. The other rows of `verify-sims`, and those of `verify-reduce` and `verify-chart-legibility`, no longer hold Time tide. `verify-p-sim` holds its picture, its chip, the size of its text and that nothing moves with reduced motion. How much larger the text beside a chart is than the words in it is not asked of it, for it has no such text. When the six newest get a folder, their frames a second under load are not asked any more: that is for -71 to -77 to name.
- `verify-ground`, that the aurora does not shine through the stage and the panel of a simulator: a page in a folder has no aurora, so the row could not fail. It steps aside by name.
- `verify-protocol` §9, the unknown `?p=`, steps aside. `verify-p-sim` asks it. `verify-explorer` only names the page in a comment.
- `verify-vitals`, `/learn/sim`: **the time in which a machine without a graphics card draws the picture.** This browser draws it with the processor, and the main thread waits 60 to 130 ms for each one, on every page with a stage. With the drawing the row says 1,093 of 500 ms, without it 184. The limits are as they were, and what the page itself does is measured as before.
- Not in the handoff, but -54's section 7 lists them for this session, and they step aside by name: `verify-contrast` §5 no longer sees the simulators in motion. For one with a folder `verify-p-sim` does it. For the old twenty I ran that very question once in a copy of the gate: each at four moments, at both widths and in three themes, 12,387 texts, none under 12 px and none too faint. `verify-degraded` and `verify-hydrate` asked `/learn/sim` when its script does not come: `verify-p-sim` asks it for the script of the simulator, and the script of the page itself is a matter of the ground, as for every page in a folder. Three questions still apply as long as an old one stands in the frame, so `verify-p-sim` asks them now: that the four of the upgrade say that there is no date yet, and that the stress test leads to the Superstress hub (`verify-future` §17 and §18), and that the depth in the fee auction is what the route knows of the pool (`verify-allreal-dom` E). That no page names a month for the upgrade `verify-future` asks of every address as before.

**The `verify` skill,** on the built site, at 1,760, 1,440 and 390 px (there by touch), local `/api` at 501

- `/learn/simulators`: from the palette. The screen under the pointer lights up and its card says so, a click opens it, Back leads to the wall with one canvas. With the script of the scene blocked the still stands and the cards work. Shrunk and widened, the canvas follows. Classic, Indigo and Phosphor.
- `?p=decoy`: from the wall, at its top. "Show me", "Cast again", a buoy picked in the picture, the other way to pick: the card says each time what happened. Nothing stands out to the side. From the list on to Murmuration, whose own controls work, and back.
- `?p=fcmp`, `?p=skyline`, `?p=stressnet`: the old ones in the new frame, whole. `?p=nonsense`: "There is no machine by that name. You asked for “nonsense”." and the wall with its 21 links.
- After the first review, and again on the ground's next commit: the still wall by mouse and by touch, from 900 to 1,760 px, with motion switched on and off while it is open, in three themes. `?p=constructor`. "Show me" six times on a phone, with motion and without. Scene and engine blocked, each once. Scripts held back for a second: the static page stands until then. Both pages without a script.
- After the second: Time tide without a script at the three widths, and without WebGL2 by its address, from the wall and by touch: the chip and the rings are there 0.9 seconds after loading, before anything is pressed.
- After the rehearsal: the words in the dock of the wall at 390 px in the three themes, moving, still and without a script, at 1,440 px from the palette, and at 1,760 px. Time tide in a tab behind another: nothing of it runs there, and once it is in front its picture comes, or stands with the chip and the rings. A buoy picked, cast again: with motion, with reduced motion, and without WebGL2 at 1,440 and 390 px. The dock on a phone with six places, in the trial folder: each tapped in all three themes, the card follows, the page does not move to the side. Time tide's dock and card stand where they stood, at 390, 1,440 and 1,760 px.
- The console had the 501 of the local server and a hint about the missing graphics card, and nothing else.

DECISIONS:
- **26 Dec 2026, for -63 and -68: the first load of a page with a moving picture may be up to 100,200 bytes gzip,** also where section 4 names less. Nothing had to stop for it. `/learn/simulators` has 97,618 and `/learn/sim` 92,658, so both keep the smaller number too.
LEDGER-LINE: none.
INFERRED:
- **A folder may also have a `check.mjs`** for what only that simulator has to hold, and a `mockup.json`. It may export `has`, for what differs from the mockup on purpose. Section 3 does not name them. Without them it is judged as well.
- **Without a script every `?p=` shows Time tide,** because a static host has one file for each path. It was so before.
- **The stage of a simulator is called `sim-<p>`,** and that of Time tide `sim`, because `verify-stage` looks for one with the name of the folder.
- **"About as often as the page says":** the page says 67 and 929 of 1,000, with the seeds of the mockup. Thirty thousand other payments each way give 61.9 and 926.5. The gate allows three standard deviations.
SCOPE SWEEP: the two folders with their pictures, two new gates, `protocol-meta.ts`, the 34 files of the mockup, `folders.mjs`, `take-stills.mjs` and `verify-bundle`, and of the shared gates `verify-sims`, `verify-reduce`, `verify-chart-legibility`, `verify-vitals` and `verify-stage`. Nothing in `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, the site's stylesheets or `api/`. `git diff --name-only origin/v7...HEAD` names five files more, because `main` had moved and section 4 wants it merged in: `api/nodes.js` with its test, the handoff of -80 and `LOG.md` stand as `main` has them, and in `siteVersion.ts` one line differs from `v7`, `SITE_PR`, as `main` has it.
DISCLOSED:
- **`verify-stage.mjs` was changed.** YOURS does not name it, but its lines for `sim` were red. Two expressions: stills are looked for in the folders of the simulators, too.
- **`verify-ground.mjs` was changed and put back.** The rows that I had written could not fail.
- **`verify-sims` measures a simulator that is too slow a second time.** It was red once in some sixty measurements, at 42 pictures a second where 54 to 60 are usual.
- **Seven files of the mockup were overwritten** by those of the archive, as ordered. The three trials ran in copies outside the repo.
- **The message of commit `98977e7` counts wrong.** Ten of the twenty mockups colour a label and two make one larger, not eleven and three. What the commit does is right.
PR: #292, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/292. It was opened on `e1e5457`, and after it came this line alone. What CI said stands in its text
LOG-LINE:
- XMRIRISH-20261226-68 · done · v7 — the simulators of V7: a wall of 21 screens at `/learn/simulators`, each of which opens its simulator; one frame at `/learn/sim?p=<id>` with the picture, a card that says what just happened, the controls and the list of all 21; a simulator is a folder in `app/src/v7/sim/`, which the page, its gate, the limits and the script of the stills find by themselves; Time tide, sixteen buoys of which one is real, is the first, and the other twenty run in the frame as they were
NOTES, for L2:
- **For whoever has a row in `verify-vitals`:** every page with a stage draws by hand there. The row for a page in a folder now leaves the drawing out by itself.
- **21 simulators as big as Time tide, with the wall and the frame, take 339 of the 600 kB** that all folders have together.
- **On a phone the line "DEGRADED" lies over the first line of the headline** of every page with a stage, -54's page for a wrong address too. On the old pages it lies over the line above the headline.
- When the script of a page in a folder does not come, the site's own error page stands there, with none of the words of the static page.
- **`verify-contrast` can be red now and then, and the pages are not the reason.** Its step "panels that fail" makes the panels of `/live/network` throw while React still takes the static page over. With eight pages at once 22 of 660 then stayed static, and the step waits in vain. Without the throw 400 of 400 came alive, so no reader meets it. It would be gone if the panels threw only once the page is alive.
- `verify-sims` hangs on neither npm nor CI, as before. That each of the old twenty opens and stops is held in CI by `verify-p-sim`. What Jamtis, Cuprate and Carrot do in particular is held by `verify-sims` alone, so whoever brings them has to run it, or to put it into the `check.mjs` of the folder.
- `verify-contrast` §1 wants to know every dialog. No simulator of the mockup has one. If one ever does, it belongs into a file `opens.mjs`.
- `src/nav/registries.d.mts` still names the old four groups. -55 takes the file away.
- The tab says the name of the site for every `?p=`. -78 brings the titles.
- **The ground does not tell a page that its scene did not come, or that there is no WebGL2.** So the frame and the wall ask for the engine as well, and see it fail, and the frame looks every 400 ms for `quiet()` until the picture moves. One `pose()` after `canvas()` has failed would do. A scene that a graphics card refuses leaves the still without the chip. If `src/stage` gets a word for it, a few lines in both go.
- With a slow connection `?p=<id>` shows the static page of Time tide, then "loading simulator…" without a headline, then the simulator. The ground waits for the script of the page and not for that of the simulator in it.
- The source of the tailor's fact, `rucknium.github.io`, is not among the hosts that this environment allows. Whoever brings `ospead` in cannot read it from here.
- On the wall, without WebGL2, the line round the screen that the card names comes with the first pick and not before. The arrow keys go through the things in a picture by their number, so where two lie close one may step back a little.
- Low findings of the reviews, not repaired:
  - The description of the histogram says that its top is near one day and that it ends at 12 years. It is a broad hill from 7 to 29 hours, and the oldest pick is 12.7 years old.
  - An unknown name is shown as it stands in the address, `two%20words`, and a long one can end within a sign. The old page showed `two words`.
  - The line "the still, and the card of the screen that is lit on it" does not look which screen is lit on the still. The comparison of `verify-stage` does.
  - A second "Show me" says nothing new.
  - The ages go up to 12.69 years, as in the mockup. The wallet picks among RingCT outputs only, and those are younger. For an age under 20 minutes it takes one from the 30 minutes after that, where the page draws again.
  - The head of `sim/page.tsx` does not name `check.mjs` and `mockup.json`.
  - On a phone the answer on the card lies below the bar with the tabs, and two to five of the sixteen buoys lie outside the picture. Both belong to 7.1.
  - The chip "Model, not live data" stands over Lighthouse, Thermostat and Auction, too, which read the live feed and show 0 when it is silent. It was so before. It is for the sessions that bring them.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
