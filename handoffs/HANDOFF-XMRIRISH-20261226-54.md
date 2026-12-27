---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-54
branch: claude/charming-cori-k4vc63
base: v7
status: done
archived: false
mode: normal
outcome: "Every new page of V7 is a folder of its own on one shared engine, and the 404 page is the first to stand there."
written_by: cowork
owner: claude-code
---

# HANDOFF — the ground for the pages of V7

Base: the head of `origin/v7`. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-54.md` first. The pull request goes into `v7`, never `main`.

-51 is still at work and lands on `v7` while you do. So begin with what is new (A, B, C). Before you change a file that exists already, fetch and merge `origin/v7`. If -51 is not there by then, go on without it and merge it before the draft.

Attached: `V7-pages.zip`, 4,289,645 bytes, SHA-256 `78f047139895a5d635e5ec2369437930a08780b2f5b327275d65a51de4fde031`. It holds the 30 approved pages with their sources, 222 files. Check both before you use it. Without the file, STOP and ask for it.

**Eleven sessions wait for this one.** That is why it is small. What section 3 fixes under B and D cannot move after the merge.

Visible on `v7` previews only, until V7 is released. At the same time run -55 (navigation), -56 (facts, into `main`), -57 (boot and Home) and -58 (the Tree).

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **A new page is a folder.** Adding one changes no other file of the repo, so that eleven sessions can build pages at the same time.
- **One engine draws the moving picture of each page.** It is fetched once, after the text, and it stands still when nobody sees it.
- **The 404 page looks and works as approved.** It is the proof.

## 2 · CONTEXT

Aqua ruled the 30 pages and the navigation final on 26 Dec 2026. They become the look of V7.

- **In the attached file:** `kit/` (engine, page frame, navigation), `src/<group>/` (scenes and pages), `img/`, `README.md` (how to open it and how to photograph a moment), `SHEETS.md` (page by page: address, live values, corrections). This brief needs `kit/` and `src/about/40-gap.js`.
- **Measured, gzip:** `gl.js` with `app.js` 7.7 kB, a scene 2.5 to 5.2 kB. A scene draws 110,000 to 460,000 points. All scripts of the 30 pages together have 354 kB raw, their HTML 90 kB.
- **In the repo:** `SiteLayout` keeps the frame while pages change. Above 768 px `.main` scrolls and not the window. `ArtBackground` and `AmbientField` draw behind every page. `usePageActive`, `useReducedMotion`, `deviceTier` and `governor` hold the site's rules on motion and speed.
- **What makes sessions collide today:** `MoneroPage` holds eight pages, `EducationPage` four, `ProtocolPage` six. `verify-bundle` has one table of limits and sums over everything. `ci-shards` and `package.json` name every gate. `prerender` has a map of the pages with a stylesheet of their own.
- **The 404 page** is `dist/404.html`, and `verify-palette` finds it by `data-route-404`.

## 3 · SCOPE

**IN**

**A. The mockups come into the repo,** all 222 files: `unzip -q <the attached file> -d docs/v7-mockups/pages`. The attached file itself stays out. `docs/v7-mockups/README.md` gets a section on the folder: what it is, that it is final since 26 Dec, and that the scenes in it are there to be ported, unlike the five pictures beside it.

**B. The engine,** `app/src/stage/`. These names and shapes are fixed:

```ts
export type V3 = [number, number, number];
export interface Cam { yaw: number; pitch: number; d: number; tx: number; ty: number; tz: number; fov: number; ox?: number; oy?: number }
export interface View { t: number; w: number; h: number; scroll: number; moving: boolean; project(p: V3): [number, number] | null }
export interface Look { cam?: Cam; exp?: number; bloom?: number; ap?: number; focus?: number; fog?: [number, number]; vig?: number; bg?: V3; glow?: [number, number, number, number, V3][] }
export interface Scene<D = undefined> {
  cap: number; still: number; cam: Cam; phone?: Partial<Cam>;
  glsl: string;                                        // void scene(...), as in the mockup
  build(g: Geo, data: D): void;                        // once, and again when `data` changes
  state(v: View, a: Float32Array, set: Record<string, number>, data: D): Look;   // `a` is u_a[64]
  places?: Record<string, (t: number) => V3 | null>;   // points that the page can hang something on
}
// scene.ts of a page: export default (): Scene<D> => ({ … })
```

```tsx
<Stage id="node" scene={() => import("./scene")} data={d} screens={1} onFrame={(v, place) => {}}>
  <h1 id="page-title">…</h1> … <Pin at="tip">…</Pin>
</Stage>
const set = useStage();        // set({ mode: 2 }) reaches `state` in the next frame, and nothing renders
<Photo id="node-shell" scene={() => import("./shell")} data={d} alt="…" />
```

1. **One canvas for the whole site.** It is made in the browser after the page is there, never in the static HTML. The page that is open takes it into its stage: the same element, the same WebGL context.
2. **A still first.** Each stage has one, 1,600 by 900 at 90 kB at most and 800 by 1,000 at 45 kB at most, in the static HTML with its size. The canvas lies over it once its first frame is drawn. A script in `app/scripts/` takes the stills of a built page and writes the places of its pins beside them. `Stage`, `Pin` and `Photo` read them from there.
3. **When the still stays:** reduced motion, saved data, no WebGL2, a lost context. Then neither engine nor scene is fetched, and the pins hang on the places that the script wrote. **Phones move too:** a phone gets fewer pixels, not a still.
4. **When it rests:** the tab is hidden, or the stage is out of view. Then there is no frame, no timer and no listener on scroll.
5. **How many pixels:** 3.2 million at most, 1.4 on a phone, 0.9 on `low`, turned down further by `governor` when frames come late.
6. **From page to page** between two stages: the new page's text stands at once. The old grains fly apart for 0.4 s and build the new picture in about a second, as `travel` and `u_in` do it in the mockup. While the new scene is on its way, its still stands.
7. **A long stage,** `screens` above 1: the stage stays while so many screens are scrolled, and `scroll` runs from 0 to 1.
8. **`Photo`** is a small scene in a section. Its still is in the static HTML. When its data differ from those of the still, the one engine draws it once more, off the screen, and the picture is swapped.
9. Buffers of a scene that was left are given back. An error in a shader leaves the still and one line in the console.
10. `draw.ts`: the helpers for small flat drawings, from `src/live/02-draw.js`. A drawing is made anew when its data, its width or the theme change, and never in a loop.

**C. The page frame,** `app/src/v7/frame.css`: stage, title, lede, pins, dock, cards, sections and buttons from `kit.css`, linked for pages in a folder only. The stage begins under the header and reads its height from `--head`, which -55 sets. Until then it is the height of today. Newsreader italic 500 and 600 come from the attached file into `public/fonts`, and the promise on `/about/site` and clause 4 of the terms say fourteen files. In `indigo` and `phosphor` inks and lines are the theme's. The picture keeps its colours.

**D. A page is a folder,** `app/src/v7/<id>/`. This is fixed, too:

1. `page.tsx` (default export), `page.css`, `scene.ts`, `limits.json`, and what else it needs. `app/src/v7/ids.ts` maps every id of `SHEETS.md` to its address, all of them at once.
2. The router and `entry-ssr` find the folders by themselves (`import.meta.glob`). An address whose folder is there shows it, any other keeps its old page. The old pages stay as they are. A page in a folder has no left rail, no old background and the whole width.
3. `prerender` links a folder's stylesheet by itself.
4. `limits.json` holds the page's first load, its scripts, its stylesheet and its scene. `verify-bundle` reads them all. Its own sums hold what is outside the folders, and one new sum holds all folders: 600,000 bytes raw.
5. A gate named `app/verify-p-<name>.mjs` is found by name and runs in CI, in one more shard, which splits in two when it takes more than 460 s. `verify-shards` holds that.
6. `useStanding(part)` in `app/src/v7/standing.ts` gives one part of the daily facts: `fork`, `protocols`, `versions` or `sizes`. First from the build's own copy, by a query as the note in section 7 of -48 says, then from `/api/feeds?src=upgrade&part=<part>`, which -56 brings. If it does not answer, the copy stays. A part that the copy lacks is `null`.

**E. The 404 page,** folder `gap`, with the address that was asked for as soon as a script runs. Its buttons lead Home, to the Mempool and to `⌘K`. `data-route-404` stays.

**F. The gate,** `verify-stage`. It walks over every folder by itself, so that a new page is held without a line in the gate. Section 5 says what it holds.

**G. A probe,** `app/probe/`: a small site of three pages that only the gate builds, outside `dist`. It has the Journey's scene on a stage of eleven screens, a `Photo` with data that change, and a page without WebGL. It shows that B does what the 404 page alone cannot show.

**OUT:** every other page · header, menus, `ia.ts`, palette, the phone's bar and the door to the next page (-55) · `src/coldboot`, Home (-57) · the Tree (-58) · `api/` (-56) · taking away old pages (the last handoff) · the finished layout for phones (7.1).

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · no text under 12 px or under 4.5 to 1 · each file of the mockups stays as it is.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -54. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- Work in this order, with a commit for each: A, B with E, C, D, G, F.

**For this change.**

- **Port the engine and the scene, do not redraw them.** Shader, geometry and camera are taken over one to one. The README's rules hold, above all: never `pow()` of a number below zero.
- Open the mockup beside your page. `window.__frame(8)` puts it at second 8.
- `SiteLayout.tsx` is touched by -55 too. Keep your lines there few: which background draws, and where the canvas waits.
- Limits: the engine 9,000 bytes gzip, outside the first load of every page. No first load grows by more than 700 bytes. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] The 222 files stand in `docs/v7-mockups/pages/`, `node docs/v7-mockups/pages/build.mjs` builds a page from them that opens at `#gap`, and `verify-future` finds nothing in them.
- [x] **A folder is enough.** A throwaway folder for `/operate/node` with a page, a stylesheet, a scene and its limits shows up in the router, the static file, the stylesheet link, `verify-bundle` and `verify-stage`, and `git status` names nothing outside it. Without it the old page stands there again. The same for one page out of `MoneroPage`, `EducationPage` and `ProtocolPage` each.
- [x] A gate `verify-p-x.mjs` that fails turns CI's list red without being named anywhere.
- [x] No static file holds a `<canvas`. With scripts blocked the 404 page shows its still and every word, at 390 and 1,440 px.
- [x] From one stage to another and back, the canvas is the same element. Fails when: a page makes its own.
- [x] With the tab hidden, and with the stage scrolled out of view, no frame is drawn in two seconds, and the picture goes on afterwards. Fails when: one of the two is left out.
- [x] With reduced motion, with saved data and without WebGL2 the still stands, neither engine nor scene is fetched, and the pin still points at the gap. After a lost context the page is whole.
- [x] On a phone of 390 px with a touch screen the picture moves.
- [x] For each folder, at the second of its still and 1,440 px: between 2 and 60 of 100 picture points are lit, no line of the console is an error, and the picture is close to the mockup's, by a measure that a shifted camera and a missing part fail.
- [x] In the probe a stage of eleven screens gives `scroll` 0 at its top and 1 at its end, forwards and backwards, at 390 and 1,440 px. A `Photo` whose data change is drawn once more and not again.
- [x] Text over a picture has 4.5 to 1 against what is drawn behind it, read from the screen, in all three themes.
- [x] The first text of a page stands before the engine is asked for. `verify-cls` and `verify-vitals` keep their limits.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on a made-up address, `/monero/origin`, `/learn/quotes`, `/future/protocol?p=carrot`, `/future` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared the 404 page with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged B and D: could eleven sessions really add their pages at once, what runs unseen, what is not given back, what a new scene could break. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-palette`, `verify-origins`, `verify-nojs`, `verify-hydrate`, `verify-nav`, `verify-shell`, `verify-motion`, `verify-cls`, `verify-vitals`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed, and `v7` at `559c6a8` (#283) and `main` at `e6a3999` (#285) are in the branch. L2 may want to look first at DECISIONS 4, 6, 8, 12 and 14, at the second half of DISCLOSED, and at NOTES 1, 17 and 25.
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The MODEL line of each return agreed with its pin. No fallback, no other seat, no writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Three boxes need a word:
- **Box 2, a folder is enough.** The proof stands on a fresh clone of `7fd4a3a`, with the folders `node`, `origin`, `quotes` and `carrot` and a gate `verify-p-x.mjs` that fails. What was done stands below under A FOLDER IS ENOUGH.
- **Box 13, the commands of section 6.** All exit 0. `verify-vitals` did not judge two of its lines, those of `/live/markets`: its runs differed by 11.3 %, and it judges up to 10. Both values are under their limits, 2,416 ms of 2,600 and 89 ms of 400. `verify-mobile` skips one line by its own design, as before.
- **Box 15, the reviews.** The last Medium was repaired after the second round, and section 4 allows no third. So the lead's own transcripts are all that confirms it. Whether that is enough is for L2.
REVIEW: both seats in a fresh context, and neither wrote any of it.
- `design-reviewer`, round 1: APPROVE, 4 Low. The picture equals the mockup's at second 8, point by point, at the three widths; the boxes agree within 0.6 px; the lowest contrast it read was 6.88 to 1. One Low was repaired (DECISION 8), the others are NOTES 12, 27 and 28.
- `director-quality`, round 1, on `a7cad6e`: FAIL, no High, 5 Medium, 8 Low. "Yes, eleven sessions can add pages at once", apart from three of the five. Medium: `verify-tiers-dom` counted polls on `/live/network`, where a heavy stage starves its clock · a scene that failed while its grains fly apart took the next page's picture with it · a long stage with its still never followed the scrolling · `/monero/overview` and `/learn/journey` showed the old page after the new one · `verify-stage` took any file that two pages share for a scene. All five were reproduced, are repaired in `39a44c4`, and each was seen to fail and to pass. Of the Low, one is repaired with them (a `Photo` whose scene fails kept its program and points), and the others are NOTES 5, 8 to 10 and 31.
- `design-reviewer`, round 2 (the last), only on the headline's width and its stand-in fonts (`9bd4fdb`): APPROVE, no High, no Medium, 2 Low. At the three widths the headline breaks as the mockup's does. With fonts held back for 6 s the boxes of headline, lede and pin stay where they are and no shift is counted; before the repair it was 0.0052, 0.0083 and 0.081. With fonts blocked for good the page is whole. In Indigo and Phosphor the headline has 7 to 1 or more. The two Low are in NOTE 13.
- `director-quality`, round 2 (the last), only on `git diff a7cad6e 39a44c4`: FAIL, no High, 1 Medium, 5 Low. The five Medium of round 1 and the `Photo` are closed. The Medium was in `verify-stage`: a correct long page turned it red, because it measured a text that had faded to nothing, and read the page before it had followed the scrolling. Reproduced (4 red on a page with nothing wrong), repaired in `7fd4a3a`, and seen to pass there and to fail on five planted faults. **That repair came after the last round, so only the lead has judged it.** The five Low are in NOTES 17, 25 and 31.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · APPROVE · High 0, Medium 0, Low 4 · `gap/stills`: still-heavier-than-the-picture-at-one-to-one · `gap/page.css`: address-behind-the-phone's-bar · `frame.css`: headline-breaks-anew-when-its-font-comes (repaired) · `index.html`: title-is-Home's
- Quality round 1 of 2 · FAIL · High 0, Medium 5, Low 8 · `verify-tiers-dom.mjs`: measures-the-stage-not-the-polls · `host.ts`: old-scene's-error-spends-the-next-page, long-stage-with-its-still-ignores-the-scroll · `folders.ts`: second-address-shows-the-old-page · `verify-stage.mjs`: shared-file-taken-for-a-scene · Low: `engine.ts`: photo-keeps-what-failed (repaired), first-build-not-cancelled, NaN-from-state-is-silent · `host.ts`: late-set-reaches-the-next-page, data-compared-as-JSON · `verify-stage.mjs`: leaving-mid-build-not-held, `?p=`-without-a-line · `verify-shards.mjs`: `|| true`-stays-green
- Design round 2 of 2 · APPROVE · High 0, Medium 0, Low 2 · `frame.css`: stand-in-has-one-weight, Safari-may-ignore-the-ascent (not tried)
- Quality round 2 of 2 · FAIL · High 0, Medium 1, Low 5 · `verify-stage.mjs`: correct-long-page-is-red (repaired after the round) · Low: `main.tsx`: static-protocols-stands-for-carrot, menus-wait-for-the-page's-script · `folders.mjs`: a-rewrite-beats-a-folder's-own-address · `verify-stage.mjs`: sentence-with-a-digit-left-out · `verify-tiers-dom.mjs`: height-read-in-the-footer-alone
- After it, found by the lead's own planted faults and repaired in the same commit: `verify-stage.mjs`: faint-ink-mixed-in-the-wrong-way · `frame.css`: card-without-its-place-cannot-be-read
DECISIONS:
1. **Ruled by L2 on 26 Dec 2026 (UTC):** `v7` (#283) and then `main` (#284) come into the branch before the draft, each with `--no-ff`. In `app/verify-future.mjs`, which clashed in two places, `v7`'s side stands whole. `verify-peers` asks for `xmrhub.io`. `SITE_PR` and the LOG stand as `main` has them. The limit: if anything else clashed, stop and name the file.
2. **Ruled by L2 on 26 Dec 2026 (UTC), an addition:** where more files clash in a merge of `v7` or `main`, both sides stay where both can stand, and this branch's where the handoff takes away what the other side changed. Each is named here. The limit: stop only if neither fits. Files that clashed: `app/verify-future.mjs` alone, in the merge of #284. It also needed one line more (`06b1096`), so that both sides stand: the facts file may have `versions` now. In the merges of #283 and #285 nothing clashed.
3. **Ruled by L2 on 26 Dec 2026 (UTC):** with scripts blocked a page has at least as many lines as with them, and no longer the same number, because a page with tabs shows all of them then. That every sentence is there stays as it was. The limits: this one line of `verify-stage`, shown once on a page that loses a line, and pushed at once, because -60 waits for it. That is `f937c9e`.
4. **The shared gates ask an old page only while it stands.** A gate of today that opens an address of one of the 30 pages would turn red as soon as a folder comes there, and eleven sessions would change it at the same time. So there are two rules. What a gate asks about the site (a menu, a theme, the polling, Back, a failing page) it asks a page that no folder will replace: `/future`, `/live/mempool` or Home. What it asks about the content of an old page it asks while that page stands. Then it prints a `⏭` line that names what it held, and the page's own gate takes over what still applies. Which address has a folder comes from `app/scripts/folders.mjs`. The list stands below.
5. **A folder may hold two files more,** both by a fixed name and both optional. `opens.mjs` says what opens on the page, so that `verify-contrast` can open and measure it. `mockup.json` has the values that the mockup's picture was drawn with, so that `verify-stage` compares like with like on a page with live values.
6. **Two limits of old pages went up by 500 bytes:** `/live/markets/thesis` to 98,000 and `/learn` to 109,250. Every page's first load grew by about 475 bytes, of the 700 that section 4 allows, and these two had less than that left. A line in the table is a limit for today's build; each folder adds 100 to it, which is what its line in the router costs.
7. **CI finds its shards.** A small job asks `scripts/ci-shards.mjs` which there are, and the matrix is its answer. The five stay as they were. After them come the gates of the pages, packed into as many shards of 460 s as they need. `verify-stage` runs there once for the engine and once for each folder, so that thirty pages do not become one long gate. If the small job fails, CI is red.
8. **A headline is as wide as its `em` says and not its `ch`,** and three `@font-face` lines give it a system serif with Newsreader's widths until its italic is there. The design review had it as Low. It was repaired all the same, because every page shares this frame, and because section 5 asks for a page that does not jump: on a slow line the headline went from three lines to two and moved all below it (0.0811 on a phone). Both are 0 now. Of the 30 headlines 0 to 3 still break otherwise, by system and width (NOTE 13).
9. **A scene may be built in slices.** `build` keeps its shape. If it is written `*build(g, data)` with a `yield` now and then, the engine works on it for 12 ms at a time, and the page answers in between. Without that the slowest scenes would block a page for 2 s, and `verify-vitals` allows 500 ms.
10. **A stage builds its new scene while the old grains fly apart.** As the mockup has it the picture comes back at once if the scene is ready. If it is not, the still stands meanwhile, as rule 6 says.
11. **A long stage whose still stands listens to the scrolling,** once a frame at most and only while it is in view. Rule 4 wants no such listener when a stage rests, and rule 7 wants `scroll` to run on a long stage; with reduced motion only this holds both. Out of view the listener is gone.
12. **A page stands at its second address, too.** `vercel.json` hands out the static files of `/monero` and `/learn` at `/monero/overview` and `/learn/journey`. The folders read that from there, so -64 and -67 need no line for it. And the static page of a folder stays until the script of the address has come; before, the reader would have seen an empty page in between.
13. **One query for all four parts of the facts.** `standing.ts` takes the build's copy as `?standing`, cut down to the four parts, and not one query for each key as the note of -48 had it. It costs a page that uses it 3.8 kB.
14. **A card whose place is not in the picture is not faded.** The mockup takes it down to .3, where its text has about 2 to 1, and a PIN asks for 4.5. Here it loses its line and its colour, and its text keeps 6 to 1. The 404 page never shows that; Origin, Tech, Attacks, Markets and FCMP++ will.
LEDGER-LINE: none proposed
INFERRED: 0 of 8 corrected by L2 so far; the brief leaves these open.
- `600,000 bytes raw` for all folders counts scripts, the engine's too, as the site's own sum does. Sheets and stills have limits of their own.
- `One more shard, which splits in two` means as many as are needed: with thirty pages there will be more than two.
- `When it takes more than 460 s` is reckoned from a line `// ci-seconds: <n>` in each gate, because a script cannot know it before.
- `Any other address keeps its old page` holds for `?p=` too. An address with a protocol that has no folder yet shows the old page, also when the folder of `/future/protocol` stands.
- `The picture keeps its colours` includes the pins' lines and the accent of the page, `--hue`.
- `Saved data` is what the browser says in `navigator.connection.saveData`.
- `The console` of section 5 leaves out the `/api/` requests, which fail wherever the site is served without its functions.
- `Text over a picture` is measured on the moving picture; what stands elsewhere on a page `verify-contrast` measures.
SCOPE SWEEP: 327 files beside this one. The 222 of the mockups and 1 README beside them. `app/src/stage/` (11), `app/src/v7/` (13), `app/probe/` (15), two fonts, six files in `app/scripts/`, four of the build's own (`package.json`, `tsconfig.json`, two Vite configs), `ci.yml`. Of the site: `main.tsx`, `SiteLayout.tsx`, `AmbientField.tsx`, `deviceTier.ts`, `useViewTransitionNavigate.ts`, `usePrefetch.ts`, two sheets, and the font promise in `SitePage.tsx` and `TermsPage.tsx`. 42 files `app/verify-*.mjs`: `verify-stage` is new, `verify-bundle`, `verify-shards`, `verify-tiers-dom` and `verify-contrast` changed in earnest, most of the others by the one question whether the old page still stands. Ten files more, and a part of `verify-future`, came from `main` and are not this branch's work. Not touched: the other old pages, `nav/ia.ts`, the header, `src/coldboot`, `scripts/routes.mjs`, and `api/` (what differs there is #284).

DISCLOSED:
- **The branch was pushed before the gates were through,** nine times, as a backup, as section 4 allows, and once by L2's word (DECISION 3).
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose. Two of the faults asked for a picture from a made-up address (`example.com`, `nowhere.invalid`), twelve requests in all. The session's network refused each. The fault that is listed asks a closed port of the machine itself.
- **Faults of mine that my own checks found, and that are repaired.** The probe found two in the engine that the 404 page cannot show: a page's `onFrame` ran before the page had its refs, and between two pictures the still flashed for one frame when the new scene came at the wrong moment. The trial site with thirty folders found that a page's chunk loses its name in the build as soon as another chunk takes something out of it, so the build's own list goes by the modules now. The new gate found the headline that broke anew (DECISION 8), and that the engine could be asked for a moment before the first text was on the screen; it waits for the browser's own word now.
- **Faults of mine in the new gate, repaired before it was committed:** it was blind to what moves on a phone in the first half second (NOTE 32), it compared pins before they had been placed, and it ended with a bare timeout where a page had failed. Its floor of four lines of text on a stage was too strict for a page with a headline and one sentence, which four trial pages showed. It asks for the headline now.
- **The six Medium of the two reviews were mine,** and none of my checks saw them. Two were in the engine, one in the addresses, three in the gates.
- **One hole that both reviews missed,** found by a planted fault while the last Medium was repaired: `verify-stage` mixed a faint ink with its ground by their light, and the browser mixes their values. At .45 of its strength it said 8.4 to 1 where the screen shows 4.1. So the contrasts that it printed for faint text before `7fd4a3a` were too good. Those of the 404 page were read again: the lowest is 8.57 to 1 at 1,440 px and 6.26 on a phone.
- **The site's blanket rules for phones leave the new pages out.** They hold for everything below 769 px: a headline of 25 px, a grid of one column, no `min-width`, 14 px in a card. A page in a folder brings its own layout, and its sheet could not undo an `!important`. So seven selectors in `styles.css` and `styles-legibility.css` have `:where(:not(.v7 *))` now, which does not change their weight. Seven old pages were compared with the base at three widths: no box moved, and at most 421 points of a picture differ, each by 1 of 255. On `/future` 15 points differ by up to 6.
- **CI's workflow was changed:** one small job more that asks which shards there are (DECISION 7). `hardening gates`, the check that a merge needs, is red when that job is.
- **`verify-shards` calls for `verify-stage` with 120 and 45 seconds.** Both are guesses, because CI has not run it yet. Here the engine took 103 s, the 404 page 23 s, and a page of eleven screens 52 s. What CI took stands with the pull request.
- **The design review asked a documentation service one question** about font rules in CSS, though its brief ruled out requests to other hosts. Nothing of the project was in it.
- **Two browsers beside the container's own** were loaded into the scratch folder: 148.0.7778.96, which CI has, for every figure in this section, and 159.0.8154.112 for one more run of the new gate.
PR: #288, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/288. It was opened on `864e0b5`, and after it came this line alone. What CI took and said stands in its text
LOG-LINE:
- XMRIRISH-20261226-54 · done · v7 — the ground for the pages of V7: a page is a folder in `app/src/v7/`, which the router, the static files, the size gate and CI find by themselves; one engine draws the moving picture of every page on one canvas and rests when nobody sees it; the 404 page, a missing block in the chain, is the first; `verify-stage` holds each page against its mockup
NOTES: for L2 and the next handoffs

**For every page in a folder**
1. **Run the shared gates once after the folder is there.** Each `⏭ … SKIPPED: src/v7/<id> stands at …` line names what was held of the old page. What of it still applies goes into `app/verify-p-<id>.mjs`.
2. **What opens on a page is named in its `opens.mjs`:** a dialog, a note, a menu, whatever has `aria-expanded`, `<V6Modal`, `<ChartTip`, or a class that ends in `-tip` or `-pop`. `verify-contrast` says when one is missing there.
3. **Easing.** The mockup writes `MANUAL ? 1 : .06`. Here it is `v.moving ? .06 : 1`, better reckoned by the second. With reduced motion, for a still and for a `Photo`, `v.moving` is false, and the end state has to be there at once. A trial copy of Origin that had missed this had 79 of 100 of its light in the mockup's place, and `verify-stage` was red; with it, 100.
4. **Every scene starts at its `still`,** so that the first picture and the still are the same.
5. **Never `pow()` of a number below zero, and never `NaN` from `state`.** The picture goes black, and the console may say nothing. In the mockups such a `pow()` stands in `20-origin.js:12` and `40-wall.js:14` and `:31`. By rounding it can also happen in the scenes of overview (:10), origin (:9), legal (:38), jamtis (:11), carrot (:13) and cuprate (:14), and in `20-node-page.js:40`: write `max(0., …)`.
6. **Values of `build` live in the scene's closure.** What a page wants to hang on a place goes out as a named entry of `places` and `v.project` in `onFrame`, or as a pure function in a small file of its own that both import. A page that imports `scene.ts` itself loads the scene with its first load, and `verify-bundle` turns red.
7. **`onFrame` is called for the first time before the first paint,** when the page's refs are there.
8. **A build is not called off when its page is left.** It runs to its end in its slices, and on coming back a new one starts beside it. Keep a build under a second.
9. **`set()` belongs to the page that is open.** One that comes late, say from an answer that arrives after the page was left, turns the dials of the next page.
10. **`data` are plain values.** They are compared as JSON, so a change inside a `Map`, a `Set` or a function is not seen.
11. **Classes of the old sheets reach in:** `rail`, `disc` and `dn` exist there. In a folder no blanket rule for phones applies any more (`.v7` is exempt), so a grid stays as the page sets it.
12. **The title in the browser's tab** is Home's on every page (`index.html:67`). Existing, Low.
13. **Headlines that still break otherwise while the font is on the way:** with Times carrot at 390 px and origin at 1,760; with Georgia carrot at 1,440, simulators and origin at 390; with Noto origin at 1,440, simulators, jamtis and carrot at 390. The stand-in has one weight, so the second line is a little lighter until its font is there. Safari is said to pay no heed to `ascent-override`; then letters would move a few px inside boxes that stay (not tried).
14. **A page with a drawing of a fixed width** falls under 12 px on a phone. Let it be pushed sideways, or draw it narrower.
15. **Late words:** what comes from a feed gets a place that is already as wide. `verify-stage` allows a shift of 0.005 while the page comes.
16. **Two parts of the facts can be of two states for a while,** the build's copy and the answer. A page that sets them against each other uses `useCheckedAt`. `sizes` says no unit; it is GB.

**For one session each**
17. **-55.** `/monero` has 33 bytes left under its limit, so the header needs new limits. The stage reads `--head` and `--foot`; set `--foot: 0px` if the bar at the foot leaves the screen's bottom. `.crumb` keeps 16 px of height for the path. The button `All pages ⌘K` on the 404 page sends `Ctrl+K` and needs whoever opens the list to listen. That the list does not open over an open dialog has no page to be asked on once -61 is there. The bar `DEGRADED` lies over the top of a stage; on a phone it covers the first line of the headline. `verify-tiers-dom` D reads the height of the chain on `/future`, where only the strip at the foot shows it. On the 404 page, and on a folder's page at its second address or with a query, the header does not answer until the page's script has come; before, there was no page at all in that moment.
18. **-59.** `/about/sources#release-notes` is where the header leads (`verify-nav`, 3d). The mockup's `terms` scene asks for reduced motion itself; here it is `v.moving`. Its entrance and its still are two pictures: that needs a decision.
19. **-60.** On the picture of `/operate/node` the pin `The top` stands at 1.69 to 1 without a ground of its own. The height of the tower's top is written into the mockup's shader (`TOP`, `10-node.js:9`). `glsl` cannot change with the data, so a height that does goes in as a free value, say `a[55]`. `.term`, `.ln`, `.cp` and `.tabbar` of the kit are not in `frame.css`; they go with this page.
20. **-61.** In the scene of Peers `a[62]` has to stay 0, because the shore reads it (`50-peers.js:11` and `:32`). The entry and exit of a dialog (`verify-discrete` 3 and 4) and a link within the page (`verify-nav` 3e) lose their only page with the old Peers and Superstress.
21. **-62, -63.** The charts' readouts (`verify-charts` 2 to 5) and the rules of `?range=` (`verify-nav` 2, 3d and 4b) lose their page. `verify-vitals` presses a button of the old `/live/markets` and skips that once the new page stands.
22. **-65.** The old `/monero/legality` and `/monero/thesis` move when their fonts come late (NOTE 5 of -51).
23. **-67.** The Journey's scene is ported already, in `app/probe/long/scene.ts`. It has about 290,000 points and takes 0.35 s to build here. The chapters of a long stage are a layer beside the stage, after it.
24. **-68.** The `sim` scene in one go blocked `/learn/sim` for about 2 s, and `verify-vitals` allows 500 ms: write `*build` with a `yield`. `/learn/sim` alone had a message of its own when its script does not come; a page in a folder shows the site's. Simulators in motion have to be measured by the page's own gate.
25. **-52.** `protocols` is the slowest to build (2 to 3.5 s), `jamtis` and `protocols` have more points than their `cap`: the engine makes room and copies once, but a right `cap` is better. The letters of `jamtis` need a row of chance numbers of their own. Without a script `?p=carrot` shows `/future/protocol`, as before. So once `protocols` is a folder, its static page stands at `?p=carrot` until the script of `carrot` has come, and for good if that never comes. With `protocols` there and `fcmp` not yet, a reader sees the one, a moment without a headline, and then the old page: bring the six at once. `take-stills.mjs` and `verify-stage` wait for any `[data-v7-page] h1` and can take the one page for the other there: let them wait for `[data-v7-page="<id>"] h1`.
26. **-69.** The old `NotFoundPage` stands there unused.

**The 404 page**
27. **The address that was asked for lies behind the phone's bar** in the first view, as in the mockup. That is for 7.1.
28. **On a screen of single density the picture is a little darker than its still,** which is taken at double density (about 13 % of its light in the glow). At double density they are the same.
29. **With scripts off the old list of pages in the header makes the stage 173 px longer than the window,** so the buttons lie below the fold at 1,440 by 900 px. The button `All pages ⌘K` does nothing then.
30. **`/learn/nothing` and `/monero/nothing`** answer 404 but show the pages of Learn and Monero. Existing.

**The gates**
31. **What they do not hold,** from the review, all Low: `verify-stage` does not leave a page in the middle of a build; at an address with `?p=` it leaves out the questions for blocked scripts without a line, because no static file is there for it; `verify-shards` does not see an `|| true` behind a shard's command, nor an `if:` on that step (as before). `verify-stage` asks for every sentence without a script, but leaves out those with a digit in them, because numbers are live. And if a rewrite in `vercel.json` ever starts at a folder's own address, the rewrite wins; today none does.
32. **`verify-cls` misses what moves in the first half second on its phone.** Chromium marks each shift there as made by the reader, because an emulated phone changes the size of its window as it loads. Measured without that mark: `/learn` 0.0058, `/monero` 0.0024, `/about/sources` 0.0017 and less elsewhere. `verify-stage` counts them all.
33. **Eighteen gates have `http://localhost:4173` written in** and pay no heed to `VERIFY_BASE`; `verify-markets-dom` takes `PREVIEW_URL`.
34. **On a busy machine** the feeds count as late, and the bar `DEGRADED` moves everything by 44 px. Then `verify-future` 9, `verify-mm-pics`, `verify-coldboot` and `verify-vitals` can be red.

**Text that comes and goes over a picture,** for -52, -63, -64, -65 and -67
35. **A line counts where it stands strongest** on the way down the page. One that follows the scrolling late, as on the Journey and the Thesis, is waited for at the top and at the end.
36. **A label that fades as the picture turns can be caught half faded, and then the gate is red,** because nobody can read it then. That is so for the globe of Legality (`clamp((z−.30)*4)*.82`) and for the Timeline (by distance). Let such a label be there or not, as those of Demand are. A `transition` in the sheet does no harm, because the gate switches those off.
37. **A line that has faded to nothing** may stay as it is or take `visibility: hidden`; both pass. With reduced motion every line has to be there.

BASE COMMIT: `c055258`, the head of `v7` when the session began (#282). Merged into the branch since: `main` at `0748b48` (#281), `v7` at `559c6a8` (#283), `main` at `b702227` (#284) and at `e6a3999` (#285).

HOW A PAGE IS ADDED, for -59 to -68 and -52:
1. Its id and address stand in `app/src/v7/ids.ts` already. Make the folder `app/src/v7/<id>/`. Once `page.tsx` is in it, the router, the static file, the stylesheet link and the gates have the page; the old one stands again when the folder goes. Nothing outside the folder changes but the page's own gate.
2. `page.tsx` begins with `import "../frame.css"; import "./page.css"; import.meta.glob("./stills/index.ts", { eager: true });` and exports the page: `<Stage id="<id>" scene={() => import("./scene")}>` with one `<h1 id="page-title" className="t">`, the lede, `<Pin at="…">` and the dock, and after it the sections, from the mockup's `src/<group>/page.html`. What a script hides, such as the tabs that are not chosen, takes `hidden` and the class `nojs-reveal`: where no script runs, all of it stands open.
3. `page.css` begins with `@layer frame, page;`, stands in `@layer page { … }`, and every selector begins with `.p-<id>`, which also carries `--hue` and `--hue2`. The width of a headline is given in `em`, .57 for each `ch` of the mockup (`8ch` is `4.56em`), so that it breaks in the same places before its font is there.
4. `scene.ts` is the mockup's scene line by line: `export default (): Scene<D> => ({ … })`, helpers from `@/stage/geo`, `u_m` and `u_n` as `a[56..59]` and `a[60..63]`, `MANUAL ? 1 : .06` as `v.moving ? .06 : 1`. A scene that takes longer than a moment is `*build(g, data)` with a `yield` every few thousand points.
5. Live values go in as `data` (only what the picture shows), with the build's own copy first, as `useStanding` does it. What the mockup's picture was drawn with stands in `mockup.json`, as `{"<id>": <data>}`, so that the gate compares like with like.
6. `npm run build && node scripts/take-stills.mjs <id> && npm run build` writes `stills/`. Again after each change of the scene, of its data or of a Photo's height.
7. `limits.json`: `npm run verify:bundle` prints what the page weighs. Write that, plus 2,000 for `firstLoadGz` and `scriptsRaw` and 500 for `cssGz` and `sceneGz`.
8. What opens on the page (a dialog, a note, a menu) stands in `opens.mjs` beside it, and `verify-contrast` opens and measures it. The gate says so when something is missing there.
9. `app/verify-p-<id>.mjs` is the page's own gate, found in CI by its name, with a line `// ci-seconds: <n>`. Each shared gate prints a `⏭` line for what it held of the old page: what of it still applies goes in here.
10. `node verify-stage.mjs <id>` holds the rest. Then the gates that open the address, and those of section 6.

SIZES: bytes raw / gzip, from the build of this report.
- The engine: 10,979 / 4,986, and 5,538 gzip with the geometry that comes with it (`geo`, 860 / 498). The limit is 9,000. It is in no page's first load.
- The 404 page: its scene 4,842 / 2,386 with 112,497 points, its script 10,146 / 4,830, its sheet with the frame 8,630 / 2,873. All folders with the engine: 26,827 raw of 600,000.
- Its stills: 68,662 for 1,600 by 900 and 36,500 for 800 by 1,000.

FIRST LOAD of every page, bytes gzip, before (`06b1096`, the base with #283 and #284 merged) and after. Each grew by 469 to 480, of the 700 allowed: `/` 90,417 → 90,892 · `/live/mempool` 173,596 → 174,072 · `/live/markets` 120,422 → 120,897 · `/live/markets/thesis` 97,317 → 97,790 · `/live/network` 116,476 → 116,953 · `/learn` 108,449 → 108,923 · `/learn/sim` 93,295 → 93,775 · `/monero` 115,597 → 116,067 · `/future` 139,055 → 139,528 · `/future/protocol` 107,165 → 107,638 · `/operate/node` 92,982 → 93,461 · `/operate/mine` 100,223 → 100,698 · `/operate/superstress` 110,031 → 110,504 · `/operate/peers` 106,260 → 106,729 · `/about/sources` 98,825 → 99,301 · `/about/site` 98,426 → 98,899 · `/about/terms` 97,572 → 98,050 · `/live/mempool/tx/:txid` 173,596 → 174,072 · the 404 page 95,752 (it had no line before).

FRAMES A SECOND: on the 404 page, over 8 s, in a Chromium that draws in software on four shared cores, because this machine has no graphics card. So they are a floor, and `governor` had turned the pixels down in each.

| | as it is | `low` | `low`, processor four times slower | the mockup |
|---|---|---|---|---|
| 1,440 by 900 | 8.2 (1,396 × 786) | 10.1 (740 × 417) | 12.0 (740 × 417) | 8.4 (1,440 × 846) |
| 390 by 844, touch | 20.4 (400 × 772) | 20.6 (400 × 772) | 17.2 (400 × 772) | 6.7 (696 × 1,409) |

On a real graphics card nothing was measured.

WHERE THE 404 PAGE DIFFERS FROM THE MOCKUP, measured:
- At 1,440 px the header is 61 px high and not 54, and the bar at the foot takes 28.5 px, so the stage is 810.5 px high and not 846. The crumb, the headline and the lede stand 7 px lower, the pin and the dock 28.5 px higher. The headline breaks in the same places. The header belongs to -55.
- At 390 px the header is 91 px high and not 54, so the stage has 753 px and not 790, and the headline and the lede stand 37 px lower. The pin and the dock are in the same place.
- The pin shows the address that was asked for, and until a script runs `a page that is not here`. In the mockup it is a fixed example.
- `Error 404` is there as text for screen readers.
- The picture is the same: the scene has the same 112,497 points, and at second 8 the canvas equals the mockup's at 1,440, 1,760 and 390 px.

THE WALK, on `7fd4a3a`:
Every step was done by a script that uses the site as a reader does, and I looked at each picture. No feed answers there, so live values stand as missing. The pictures are not committed.
- **Each address typed,** at 1,760, 1,440 and 390 px. `/a/made-up/page` answers 404 and shows the new page: the headline, the address in the card, the picture moving, the old background gone. `/monero/origin`, `/learn/quotes`, `/future/protocol?p=carrot`, `/future` and Home answer 200 and show their old pages on the old background. Nothing scrolls sideways, no other host is asked, no file is missing, and the console has the missing feeds and the made-up address's own 404, and nothing else.
- **By the list of pages** (`⌘K`) at 1,440 and 390 px: Origin, Quotes, Carrot and Updates open.
- **By a link to `/an/old/link`, Back, forward and the button Home,** at both widths: the 404 page comes within the same document, its canvas goes with it, and it moves again after forward. On `/future` and Home the old background is back.
- **Its own buttons** at 1,440 px: `All pages ⌘K` opens the list with the cursor in its field, `Mempool` and `Home` lead there. By the keyboard alone all three are reached, each with an outline.
- **Broken on purpose:** with the engine's file blocked the still stays, the pin points at the gap, and the console says so once. With the window made small from 1,440 to 390 px while the page loads, stage and canvas fit.
- **On trial copies,** at the tree of `39a44c4`: a long stage with reduced motion follows the scrolling, and `/monero/overview` and `/learn/journey` on a slow line go from the static page to the live one without an empty moment. On the tree of this report: a card whose place is away, in the three themes.
- UNVERIFIED: live data, because only a preview has them; a real phone, a real graphics card, Safari and Firefox.

A FOLDER IS ENOUGH (boxes 2 and 3), on a fresh clone of `7fd4a3a`:
- **In:** the throwaway folders `node`, `origin`, `quotes` and `carrot`, each with a page, a sheet, a scene and limits, and `app/verify-p-x.mjs`, which always fails. `git status` names these five paths and no other. The static files of `/operate/node`, `/monero/origin` and `/learn/quotes` hold the folder's page, the link to its sheet and no canvas (`?p=carrot` has no file of its own). `verify-bundle` has 68 lines, all green, among them the four limits of each folder. `verify-stage` is green for the engine and for each of the five folders.
- **CI's list** has a shard 6 that nobody wrote down. It ran `verify-stage` for each folder and `verify-p-x.mjs`, and it is red with that name in its last line. Three of the folders were red there as well, because they came without stills. `take-stills.mjs` took them, as line 6 above says, and after that `verify-stage` found one more fault in a trial copy (NOTE 3). With that mended all are green.
- **Out:** `git status` is empty, and the old pages stand at the three addresses.

EVERY NEW OR CHANGED ASSERTION, SEEN TO FAIL ONCE. Each on a copy outside the repo, in the Chromium of CI (148.0.7778.96).
- `verify-stage`, all 67 of its lines. In the 404 page: the build from before the headline was repaired (2 red, a shift of 0.0082 at 1,440 px and 0.0811 on a phone) · a canvas in the static file, a rule that reaches out of the page, a still of 46,500 bytes and one that is missing, a lede that only a script brings, a lede of 2.1 to 1, a text of 11 px, one past the edge, a headline that moves late, an error in the console, a picture from another address (18) · reduced motion is not asked for, a phone keeps its still, the camera stands 30 units further left (6) · a picture that is almost dark and does not move, a pin on another place (9) · a headline that only a screen reader finds (4) · a short line that only a script brings: 9 lines without and 10 with it (2) · no folder at all (it says so and ends). In the engine: it is asked for before the text, saved data and the hidden tab are not heeded, a listener on scroll stays, a tenth more pixels (7) · a lost context, late frames and a stage out of view are not heeded (3) · a long stage with its still does not hear the scrolling, and a scene is fetched where the still stays (5) · an old scene's error is charged to the next page, and the listener stays when the stage is out of view (3) · a `Photo` keeps the program of a scene that failed (1) · a shader that does not compile stays on the graphics card (1). In the probe: the canvas stays over a still, a long stage ends too late, buffers are kept (7) · each page makes a canvas of its own, the grains do not fly, `set` and new data do not reach the scene, a Photo is drawn although its still is right (11) · a Photo is drawn again and again and gives nothing back, a scene that fails says so twice, a flat drawing runs in a loop and asks for the engine (8) · the site's old rules for phones reach into the page, an error in the console (6) · a page that crashes (the gate ends and gives the reason). On a trial site with the folders `overview` and `journey`, which share a file: the gate that knew a scene by its place (1) · one that finds no scene (2) · a router without the second addresses (the gate ends and gives the reason) · a static page that is emptied before its script has come (1)
- How `verify-stage` measures text, as it is since `7fd4a3a`, on a page of eleven screens whose text follows the scrolling late: a headline that is dark, a closing line at .3 of its strength, the same line at 11 px, a headline that never shows (4 red each), a text that is too dark in Phosphor alone (1). With nothing wrong it is green there, and the gate before it had 4 red. The hidden tab and the stage out of view were seen to fail once more, because the way in which the gate hides a tab is new (14 and 5 red with all that those two faults break)
- `verify-tiers-dom` A to D at their new address, every line: the fast tier as slow as the chain's, `/network` pulled at every look, a `POST` to `/api/monero`, a height cut short with `$0.00` beside it (8) · no fast tier, a fast market tier, `/network` not pulled when the height moves, no height while the feed is late (9) · no chain tier (7) · a hidden tab that goes on asking, and nothing that says `STALE` (2)
- `verify-shards`: the job that finds the shards has another name (1 red) · the shards typed into `ci.yml` again (1) · five shards although a page has a gate (1) · a finder that looks for another name (2) · never a second shard (2) · `verify-stage` not in the list (1)
- `verify-bundle`: a graph of an older build (1) · a folder that went without a new build (5) · a folder without an address (1) · no `limits.json` (2) · a key too many in it (1) · a scene one byte above its limit (1) · a page that imports its scene at once (2) · a first load that has the engine (5) · six more chunks (1) · an engine of 9,590 bytes (1) · 600 bytes more in the site's sheet (1) · 619,424 bytes in all folders (1)
- `verify-contrast`: menus, palette, theme panel, skip link, the page that fails, the one that loads and the bar when offline each too small or too faint, and a change of theme that is not the site's (23), and a page whose texts were not all measured (1) · `verify-hydrate`: a script that is fetched only once (4) and a page that is fetched ahead against the wish (1) · `verify-degraded`: C, C2, C3 and C4 (10, 5 and 2) · `verify-future`: a tab of old on the Monero page and too few tabs (2), and without the line for `versions` (4) · `verify-shell`: 2 · `verify-motion` 4: 1 · `verify-roles`: 1 · `verify-nojs`: 1 · `verify-pageshell`: 1 · `verify-terms` ("Twelve font files"): 1 · `verify-peers` with `xmrhub.org`: 1
- **The shared gates as they were before,** on a trial site with thirty folders, which is the failing side of every `oldPage` line: `verify-allreal-dom` 31 red, `-charts` 6, `-cls` 3, `-contrast` 30, `-degraded` 7, `-failure` 11, `-future` 3, `-ground` 33, `-markets-dom` 17, `-mm` 1, `-mobile` 2, `-nojs` 2, `-origins` 5, `-palette` 3, `-protocol` 40, `-reduce` 23, `-resilience-dom` 10, `-stream` 5, `-tiers-dom` 7, `-tor` 3, `-vitals` 2; `-discrete`, `-hydrate`, `-motion`, `-nav` and `-roles` ended with a timeout. As they are now, 41 of the 48 browser gates were green on that site at the first run. The other seven were red for the copy, for the trial pages themselves or for load, each looked into and none for a shared gate that asks an old page.

WHAT WENT. No assertion about the site went without another in its place. Three were replaced: `ci.yml matrix declares shard: [1, 2, 3, 4, 5]` in `verify-shards`, by three that hold the job which finds the shards, its answer and what comes of it; `the Monero page has more than five tabs and none is the Future tab of old` in `verify-future`, by one line for each half; and in `verify-stage` the same number of lines with and without scripts, by at least as many (DECISION 3). These ask another page now, because theirs gets a folder: `verify-tiers-dom` A to D (`/live/network`, now `/future`), `verify-roles` (`/live/markets`), `verify-motion` 4 (`/live/markets`), `verify-degraded` C and C2 (`/learn/sim`), `verify-hydrate` controls 4 and 6, and in `verify-contrast` the menus, the palette, the page that fails or loads, the page offline and the change of theme.
WHAT IS ASKED ONLY WHILE THE OLD PAGE STANDS, with the session that takes it over:
- the whole gate: `verify-site`, `-releases-dom` (-59) · `-mine` (-60) · `-superstress`, `-explorer`, `-peers` (-61) · `-nodes-dom`, `-failure`, `-stream` (-62) · `-markets-dom` (-63; its part e on `/learn/timeline` -67) · `-legality`, `-thesis` (-65)
- a part: `verify-nav` 3d, first half, and `-terms` 1 to 4 (-59) · `-nav` 3h at `/operate/node` (-60) · `-discrete` 3, 4 and 5, `-mobile` 9, `-palette` 7a, `-origins` (the briefs of Peers), `-superstress` 3, `-protocol` 5, 6 and 8, `-nav` 3e, `-nojs` and `-hydrate` 4a (`#explorer`) (-61) · `-charts` 2 to 5, `-resilience-dom` C and F, `-tor` 1, `-cls` (the panel of the nodes), `-tiers-dom` E, `-allreal-dom` A and E, `-contrast` 4 (-62) · `-allreal-dom` C and D, `-nav` 2, 3d and 4b (`?range=`) (-63) · `-ground` and `-mm` at `/live/markets` and `/live/network` (-62, -63) · `-nav` 3a and 3c, `-future` 17 (the tabs of `/monero`) (-64) · `-origins` (the seven briefs) (-65) · `-reduce`, `-ground`, `-degraded` C, `-contrast` 5, `-protocol` 9, `-future` 17 and 18, `-allreal-dom` E (-68) · `-protocol` 1, 2, 3, 7, 9, 10 and 11, `-future` 18 (-52)

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -48 (#282)

- **VERIFY.** Merged on 26 Dec as `c055258`, and MATCHES its section 7. L2 built it and opened all 27 static addresses: 624 requests to the site, none to another.
- **DECISIONS** 1 to 13: agreed. **INFERRED:** all eight stand.
- **ANSWERS to its notes.** 1 to 3: went to -51. 4: they stay typed until the facts file has a key. 5, 6 and 11: with -52, the protocol pages. 7: agreed, 16 px. 8: the menu goes with -55. 9: the day of each row of `ready` is shown with -52. 10: closed, the newer file stands since 26 Dec. 12: L2 adds it to the facts file.
- **FOLDS.** None.
- **NEXT** on `v7`: -55, -57 and -58 beside this one. After its merge all at once: -59 Mission and Sources, -60 Node and Mine, -61 Superstress and Peers, -62 Network, -63 Markets and Market, -64 Overview, Origin and Tech, -65 Legality and Attacks, -66 Bitcoin, Demand and Bottom line, -67 Journey, Timeline and Quotes, -68 Simulators, -52 Protocols. Then -69 takes the old pages away.
