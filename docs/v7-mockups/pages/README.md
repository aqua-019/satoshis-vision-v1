# V7 mockups: 30 pages, 21 simulators and the navigation

Final since 26 Dec 2026, ruled by Aqua: the pages and the navigation in the morning, the 20 other simulators and the longer Legality page in the afternoon. All were drawn in the XMR.IRSH project. Nothing here is bundled, routed or served.

## See them

`node docs/v7-mockups/pages/build.mjs <out.html>`, then open that file. Every page is at `#<id>`, for example `#terms`, and every simulator too, for example `#thermostat`.

To photograph a page at an exact moment, set `window.__manual = true` before it loads (in Playwright `addInitScript`), wait for `window.__ready`, and call `window.__frame(8)`: the picture then stands at second 8. `window.__pr` sets the pixels per CSS pixel. The approved top pictures stand at the second in each scene's `still`, mostly 8.

## What is where

| Folder | What it holds |
|---|---|
| `kit/gl.js` | The engine: one WebGL2 canvas, light added up from points, depth of field, two blooms, and `Geo`, `glyph`, `noise3`, `rng`, `Camera`, `camMat` |
| `kit/app.js` | One canvas for all pages, the clock, the pins with their lines, the flight from page to page (`travel`, `fly`, uniform `u_in`) |
| `kit/kit.css`, `kit/parts.js` | The page frame: stage, title, lede, pin, dock, sections, buttons |
| `kit/nav.js`, `kit/nav.css` | The navigation. `SITE` is the one list of names, lines, colours and search words, in reading order |
| `src/<group>/NN-name.js` | A scene: `App.pages.<id>` with `hue`, `cam`, `glsl`, `build(G)`, `state(t)` |
| `src/<group>/NN+1-name-page.js` | What the page does: tabs, sliders, small canvases |
| `src/<group>/page.html`, `page.css` | The words and the layout |
| `src/sims/05-frame.js` | The frame of a simulator: `simpage(id, {h1, dock, over, scene, below, init})`, the helpers of the scenes (`GX`) and of the drawings (`thousand`, `grains`), the list of the 21 |
| `src/sims/NN-name.js` | One simulator: its scene, its controls, its sums and its words, all in one file |
| `img/th-*.webp`, `img/nx-*.webp` | The small pictures of the map and the wide ones of the door at a page's end |
| `SHEETS.md` | Page by page: its address, what is live, what the old text had wrong |

## Rules of the engine

- A scene's `glsl` is one function, `scene(kind, seed, aux, p, q, c, size, dof)`. `kind` picks the part, `aux` its number, `u_a[64]` carries what the page changes.
- Light only adds up. Nothing hides what is behind it, so a thing in front is drawn brighter and what is behind it darker.
- Never `pow()` of a number that can be below zero. One NaN turns the whole picture black.
- Points under 0.0012 in brightness are not drawn. Halos are single large points: keep them few, they cost the most.

## What is real

The figures are readings of 26 Dec 2026, 13:30 to 15:09 UTC, from the site's own addresses and CoinGecko. When a page is built, each of them comes from its live source, or it is an em-dash. `SHEETS.md` says which. Simulators and models say MODEL.

The layout for the phone here is a fit and not the finished one, which stays in 7.1.
