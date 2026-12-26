---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-54
branch: claude/charming-cori-k4vc63
base: v7
status: blocked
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

- [ ] The 222 files stand in `docs/v7-mockups/pages/`, `node docs/v7-mockups/pages/build.mjs` builds a page from them that opens at `#gap`, and `verify-future` finds nothing in them.
- [ ] **A folder is enough.** A throwaway folder for `/operate/node` with a page, a stylesheet, a scene and its limits shows up in the router, the static file, the stylesheet link, `verify-bundle` and `verify-stage`, and `git status` names nothing outside it. Without it the old page stands there again. The same for one page out of `MoneroPage`, `EducationPage` and `ProtocolPage` each.
- [ ] A gate `verify-p-x.mjs` that fails turns CI's list red without being named anywhere.
- [ ] No static file holds a `<canvas`. With scripts blocked the 404 page shows its still and every word, at 390 and 1,440 px.
- [ ] From one stage to another and back, the canvas is the same element. Fails when: a page makes its own.
- [ ] With the tab hidden, and with the stage scrolled out of view, no frame is drawn in two seconds, and the picture goes on afterwards. Fails when: one of the two is left out.
- [ ] With reduced motion, with saved data and without WebGL2 the still stands, neither engine nor scene is fetched, and the pin still points at the gap. After a lost context the page is whole.
- [ ] On a phone of 390 px with a touch screen the picture moves.
- [ ] For each folder, at the second of its still and 1,440 px: between 2 and 60 of 100 picture points are lit, no line of the console is an error, and the picture is close to the mockup's, by a measure that a shifted camera and a missing part fail.
- [ ] In the probe a stage of eleven screens gives `scroll` 0 at its top and 1 at its end, forwards and backwards, at 390 and 1,440 px. A `Photo` whose data change is drawn once more and not again.
- [ ] Text over a picture has 4.5 to 1 against what is drawn behind it, read from the screen, in all three themes.
- [ ] The first text of a page stands before the engine is asked for. `verify-cls` and `verify-vitals` keep their limits.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on a made-up address, `/monero/origin`, `/learn/quotes`, `/future/protocol?p=carrot`, `/future` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared the 404 page with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged B and D: could eleven sessions really add their pages at once, what runs unseen, what is not given back, what a new scene could break. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-palette`, `verify-origins`, `verify-nojs`, `verify-hydrate`, `verify-nav`, `verify-shell`, `verify-motion`, `verify-cls`, `verify-vitals`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: BLOCKED on 26 Dec 2026, before any work on A to G. `V7-pages.zip` did not reach the session.
QUESTION: please attach `V7-pages.zip` again (4,289,645 bytes, SHA-256 `78f04713…fde031`). The session's record holds the text of this handoff and no file, and nothing of that size is on its disk. What section 2 says about the repo was checked against `c055258` in the meantime and holds; what it says about the attached file could not be.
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

Also give: the base commit · **how a page is added, in ten lines, for -59 to -68 and -52** · the sizes of the engine, the scene and the stills · the first load of every page before and after · frames a second at 1,440 px and at 390 px on the slowest setting that you tried · where the 404 page differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -48 (#282)

- **VERIFY.** Merged on 26 Dec as `c055258`, and MATCHES its section 7. L2 built it and opened all 27 static addresses: 624 requests to the site, none to another.
- **DECISIONS** 1 to 13: agreed. **INFERRED:** all eight stand.
- **ANSWERS to its notes.** 1 to 3: went to -51. 4: they stay typed until the facts file has a key. 5, 6 and 11: with -52, the protocol pages. 7: agreed, 16 px. 8: the menu goes with -55. 9: the day of each row of `ready` is shown with -52. 10: closed, the newer file stands since 26 Dec. 12: L2 adds it to the facts file.
- **FOLDS.** None.
- **NEXT** on `v7`: -55, -57 and -58 beside this one. After its merge all at once: -59 Mission and Sources, -60 Node and Mine, -61 Superstress and Peers, -62 Network, -63 Markets and Market, -64 Overview, Origin and Tech, -65 Legality and Attacks, -66 Bitcoin, Demand and Bottom line, -67 Journey, Timeline and Quotes, -68 Simulators, -52 Protocols. Then -69 takes the old pages away.
