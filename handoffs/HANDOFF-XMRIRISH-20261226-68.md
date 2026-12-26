---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-68
branch: claude/nifty-lovelace-nf76y2
base: v7
status: in_progress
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

- [ ] `verify-stage` is green for `simulators`, `sim`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] The 34 files stand in `docs/v7-mockups/pages/`, `node docs/v7-mockups/pages/build.mjs` builds a page from them that opens at `#thermostat`, and `verify-future` finds nothing in them.
- [ ] **A folder is enough.** A throwaway folder for `metronome` with a form, a scene, its sums and its limits shows up in the page, in `verify-p-sim`, in `verify-bundle` and in the script of the stills, and `git status` names nothing outside it. Without it the old one stands there again.
- [ ] Each of the 21 opens from the wall and by its address, in the new frame, at 390 and 1,440 px, and the old twenty draw what they drew before.
- [ ] A thousand casts of Time tide give ages whose median and quarters agree with the wallet's curve, within a twentieth. Guessing the newest one is right about as often as the page says.
- [ ] With a fixed seed the cast is the mockup's: the real one is the ninth of sixteen.
- [ ] Leaving a simulator stops it: no frame, no timer, no worker.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/learn/simulators`, `/learn/sim?p=decoy`, `?p=fcmp`, `?p=skyline`, `?p=stressnet` and `?p=nonsense`, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-simulators`, `verify-p-sim`, `verify-sims`, `verify-reduce`, `verify-ground`, `verify-perf`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: in progress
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

Also give: the base commit · **how a simulator is added, in ten lines, for -71 to -77** · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
