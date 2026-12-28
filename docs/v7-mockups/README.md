# v7 design mockups — the five final pictures V7 builds against, and the 30 pages

Status: added by XMRIRISH-20261220-18 (V7-01, housekeeping on `v7`; no `app/`, `api/` or
`relay/` change).

All five were made in the XMR.IRSH project and ruled final by Aqua (Boot and Home, and the
Tree, on 20 Dec 2026). They used to exist only as artifacts, so every handoff that built
against one needed it attached by hand. Committing them turns "see attached" into "read this
path at this line", which is the whole purpose of this directory. `docs/v6-mockups/` is the
precedent.

## The 30 pages, in `pages/`

Added by XMRIRISH-20261226-54: 222 files, exactly as they came out of the XMR.IRSH project.
They are the 30 pages of V7 and its navigation, with their sources. Aqua ruled them final on
26 Dec 2026. `pages/README.md` says how to open them and how to photograph one at an exact
second, and `pages/SHEETS.md` says for each page its address, what is live in it and what the
old text had wrong.

**The scenes in `pages/src/` and the engine in `pages/kit/` are there to be ported.** That is
the difference to the five files below, which are pictures. The engine is ported already: it is
`app/src/stage/`. A page is ported into its own folder, `app/src/v7/<id>/`. Shader, geometry and
camera of a scene are taken over one to one. What a page shows as a number is not: it comes from
its live source, or it is an em-dash.

What is said further down holds for these files too: nothing in the app imports them, nobody
edits them, and a file that is added has to pass `app/verify-future.mjs`. Unlike the five, they
carry their fonts with them and ask no other server for anything.

## The river on Home, in `home-timeline/`

Added by XMRIRISH-20261227-84. Aqua approved it on 27 Dec 2026, in the place of the strip `.h-line` under "Learn" on Home. The
page is L2's own work and may be taken over; `verify-landing` opens it and holds every name on Home to its place there.

| File | Bytes | SHA-256 | Authoritative for |
|---|---|---|---|
| `home-timeline/home-timeline.html` | 16,229 | `780ce7d5b8553f02769c7ac2bc4458a5fb924375a5b6677b3f4898a498f26f63` | The river: form, places (`WIDE`, `LAPTOP`), colours and words |
| `home-timeline/desktop.jpg` | 450,545 | `56e036df1438abd7b9c70014a51087033a89d478ea72af88a2d3e2c3ccbb5398` | How it looks at 1,440 px |
| `home-timeline/phone.jpg` | 269,645 | `3e6a94f08dc738ef80325cab75a3007ce633c25c495af5ce6f3c1db9334fc34e` | How it looks at 390 px |

## The card of the code on Home, in `home-code/`

Added by XMRIRISH-20261228-86. Aqua approved it on 28 Dec 2026, as version B, in the place of the column "Codebase" on Home,
beside "Community". It is L2's own work and may be taken over; the site's card is `app/src/landing/Code.tsx`. The releases and
merges in it are a snapshot of the site's own feed of 28 Dec 2026. The site shows what `/api/feeds?src=codebase` says.

| File | Bytes | SHA-256 | Authoritative for |
|---|---|---|---|
| `home-code/home-code.html` | 22,486 | `a966b7e9533f29d40a31287f0eddd017e925cfabe58c515e51e118d00c03cb76` | The card: form, places, colours and words |
| `home-code/desktop.jpg` | 122,534 | `f46ff949793be343f172027731d5c8f980a7e95a062c44f776744f027e27e680` | How it looks at 1,440 px |
| `home-code/phone.jpg` | 171,385 | `36497eb4f535b5d7a19c160e5715b0e4c6f27d293e2aad43d4185546d0ea416b` | How it looks at 390 px |

## The storm behind the mempool's ribbon, in `fee-storm/`

Added by XMRIRISH-20261228-86. Aqua approved it on 28 Dec 2026, in the place of the fine streaks behind the ribbon. It is L2's
own work and may be taken over; on the site it is `storm.ts` and `Storm.tsx` in `app/src/moneromempool/`. The numbers in the
mockup's tiles are made up, and its two sliders and two buttons are there to try it out. `node build.mjs`, run in that folder,
puts `storm.js` and `ribbon.css` into `page.html` and writes `fee-storm.html`.

| File | Bytes | SHA-256 | Authoritative for |
|---|---|---|---|
| `fee-storm/storm.js` | 21,695 | `001bb5830c2c9b57e85a6643f66485e695ca1c724d27b4ee070cab2db79e0c48` | The storm: what the pool and the fee make of it, light and wind |
| `fee-storm/ribbon.css` | 645 | `bc470bbc23497f9bc986aa5af09ba2b3bd8ef0e7544133855c9b6a52550f9f2f` | What changes in the ribbon's own colours |
| `fee-storm/page.html` | 7,536 | `839201ddda583ae83bda0a033bf3b120339a365c97c5fc70da89af52c2bcbe87` | Nothing: the page around it |
| `fee-storm/build.mjs` | 309 | `4abb7c6a9328a1887bffbb62121d42b15958d3e3082b738c4b5574e58d3520e4` | Nothing: it puts the page together |
| `fee-storm/fee-storm.html` | 29,855 | `4268b95cc98fa2651e7b5863764c6cd4ddb80a60538dca182fd016133c76a85f` | The whole page, to open in a browser |
| `fee-storm/desktop.jpg` | 265,146 | `42bc4909b9930aca903b3e6b16409b9da731cc511c4f2d87ee1bc957d19347db` | How it looks at 1,440 px, from a calm pool to a full one, and with a new block |
| `fee-storm/phone.jpg` | 39,298 | `27d33357094d4140678e1443c9a0c3fd3fe9ec54f9ee7262b33a1115dcd3eb8d` | How it looks at 390 px |

## The nine galaxies on Peers, in `peers-galaxies/`

Added by XMRIRISH-20261228-87. Aqua approved the picture on 28 Dec 2026, in its second version. It takes the place of the nine
lighthouses on `/operate/peers`. The page is L2's own work and may be taken over; `verify-stage` opens it and compares the page's
picture with it.

| File | Bytes | SHA-256 | Authoritative for |
|---|---|---|---|
| `peers-galaxies/peers-galaxies.html` | 61,944 | `9f37bb5cdd249c2f5b8a22109ab9b9df29214fc47e4fec66cf3a8a9f4c2a6026` | The picture, the words and the hands, in one file |
| `peers-galaxies/all-nine.jpg` | 138,125 | `bc983d67a636efacb180085a13f012271e0b2592693c991db940febfae7184c5` | All nine at 1,440 px |
| `peers-galaxies/one-galaxy.jpg` | 91,944 | `484886641e47d74c35f0424994eb264cd2665dcbaf12e8984f6a7a06fb5df737` | One galaxy at 1,440 px |
| `peers-galaxies/one-planet.jpg` | 102,610 | `a82893700bbee14a317caf952e1dca8e5cbb8cefa235cd177e753b08c9e9b24d` | One planet at 1,440 px |
| `peers-galaxies/phone.jpg` | 157,389 | `aa5a153d99cf5a4238f407d6fe19e0f56d97df8d2184fc816a374659c51d02bc` | How it looks on a phone |

`build.mjs` puts `page.html`, `data.js`, `scene.js` and `page.js` together into `peers-galaxies.html`.

## The five files

Each file is the artifact's page source, saved unchanged from the version named in the table.
Bytes are the size the artifact server reported for that version, and the saved file matches
it exactly. SHA-256 is of the committed file.

| File | Artifact | Version | Bytes | SHA-256 | Authoritative for |
|---|---|---|---|---|---|
| `boot-home.html` | https://claude.ai/artifact/Jc2y9YV2hfzYjZdStz553v | `1797824486-05b2` | 129,610 | `d928283d1ec6b5eff987778c02808545027cdc63046bd115c207ec8966638339` | The boot and Home |
| `moneromempool.html` | https://claude.ai/artifact/PKf4YuWxaRE6X7hodvVGFo | `1795890379-f232` | 240,004 | `f10dcf9183415d3c0532ae84272b3c619e966174b517126423a21aa547978944` | MoneroMempool, desktop |
| `moneromempool-phone.html` | https://claude.ai/artifact/RChw8NouU8fn7wwMS6oFpH | `1797096595-d954` | 268,331 | `df4554d2e69f6f972b731a753668287f34cd39eb430ff9f950ffcdfcf68bba94` | MoneroMempool, phone (release 7.1, not 7.0) |
| `updates.html` | https://claude.ai/artifact/8kuhoxj9VL9esuFTBPHR3H | `1797094348-8a6e` | 158,520 | `f7486a1d950e91f21e7873a5fd00f6c5543391271f6f7f759f66dc07dd400bc5` | The Updates page, which lands at `/future` |
| `tree.html` | https://claude.ai/artifact/DFWpPSBaDiZ81LfEFL87BE | `1797266156-2691` | 747,540 | `966bbd14767acdd0e81591c801d8a1c52c4064b32dfa9d9a3f5bfd753026104a` | The Tree, a new route under Updates (its address: see below) |

To check a file against this table: `sha256sum docs/v7-mockups/*.html` and `wc -c`. The
artifact may have moved on since; this table pins what was ruled final, not what the link
serves today.

## What ships, and what is real in each

**Boot and Home ships as:** the Console landing, ring console on, 1.6 million dots,
7.5 seconds, camera on. The mock bar and the other three landings (Signal, Chain, Ledger) are
not built. They are in `boot-home.html` as alternatives, not as scope.

**What is real in `boot-home.html`:** its numbers are one snapshot of the site's own API
(16 Dec 2026, 16:09 UTC). Ring verification is a model, and says so. The live tail is a
replay of that snapshot. The X posts are layout only.

**Refresh:** when built, the live tail follows the site's 3-second fast tier, not the
mockup's replay.

**The doors:** the Tree door keeps the data in the mockup. It does not follow the daily
checks.

**The Tree's address:** `/future/tree`.

**The folds in the Updates page's cards:** each card shows up to three facts as a list and
folds the rest open, in place of the mockup's paragraph. Approved by Aqua on 25 Dec 2026.

**Phone:** every phone layout belongs to 7.1, in every file here, not only in
`moneromempool-phone.html`. None of them is 7.0 scope.

The ruling records what is real and what is a placeholder for `boot-home.html` only. For the
other four, read the file itself before you treat any figure in it as real. The site's rule
still holds when you build from any of them: a live number is real or it is an em-dash.

## These are pictures, not code to copy

Nothing under `docs/v7-mockups/` is imported, bundled, typechecked, routed or served. Treat
each of the five files as a picture of an intended surface, not as an implementation to copy.

- **Do not edit a mockup**, to tidy it or to match an implementation. These are the design
  record. A mockup rewritten to agree with the code it specified has stopped being a spec.
- **They are not subject to the site's CSP, and unlike the v6 set they DO make a request.**
  Each of the five loads a stylesheet from `fonts.googleapis.com` when opened in a browser
  (one `<link rel="stylesheet">` each; `boot-home.html` also preconnects). The site itself
  self-hosts every font and makes zero third-party browser requests. That rule governs
  what is served, which these are not. So do not copy a mockup's `<head>` into the app, and
  do not "fix" the mockups to match app conventions.
- **Docs only.** Do not add them to a build, an entry-point list, a route table or a lint
  scope. Nothing in `vite`, `vercel.json`, the prerenderer or the sitemap generator sees
  this directory.

One gate reads the files here: `app/verify-future.mjs` §15 walks the whole repo for `.md` and
`.html` and fails on an unproven lineage claim about MoneroSpace (`LINEAGE_RX`). Every
file in this directory was tested against it before it was committed, and none
matches. Any file added here later must pass the same test.
