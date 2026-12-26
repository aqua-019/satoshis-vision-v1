---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-60
branch: claude/dazzling-planck-ticf7h
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Node and Mine stand as approved: the chain as a tower, the processor as a city, and every command can be copied and works."
written_by: cowork
owner: claude-code
---

# HANDOFF — Node and Mine

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-60.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Node and Mine look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `node` | Node | `/operate/node` | `operate/10-node.js`, `20-node-page.js` |
| `mine` | Mine | `/operate/mine` | `operate/30-mine.js`, `31-mine-page.js` |

Two pages on which a wrong command costs somebody an evening, or his privacy. `verify-mine` holds the commands of the old page today, Node has no gate of its own.

**Live, and where from:**

- Node: the newest block and the size of the chain (`database_size`) from the hooks of the site. The size full and pruned from `useStanding("sizes")`, the newest Monero from `versions`.
- Mine: hashrate, difficulty, reward and price from the hooks. The newest P2Pool and XMRig from `versions`.
- What a computer finds, and how long it takes, is worked out from these and from RandomX's own table of processors. It says that it is an average.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Node:

- Size, full and pruned, with its month (live from `sizes`): <https://github.com/monero-project/monero#pruning>
- Memory: 2 GB at least, 4 GB is better: <https://guides.monero.com/docs/tutorials/monero-node>
- The first sync can take several days, and the Umbrel app needs about 300 GB: <https://github.com/getumbrel/umbrel-apps/blob/master/monero/umbrel-app.yml>
- What `tx-proxy` and `anonymous-inbound` do: <https://github.com/monero-project/monero/blob/master/docs/ANONYMITY_NETWORKS.md>
- From source: about 2 GB of memory for each job: <https://github.com/monero-project/monero#compiling-monero-from-source>

Mine:

- 2,080 MiB, 256 MiB in light mode, 2 MiB of shared cache for each thread: <https://github.com/tevador/RandomX#readme>
- Speeds of the processors: <https://github.com/tevador/RandomX#cpu-performance>
- Four outside reviews, May to August 2019: <https://github.com/tevador/RandomX#audits>
- RandomX since 30 Nov 2019: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- Fees, smallest payments and the six hours of P2Pool: <https://github.com/SChernykh/p2pool#pool-mining-vs-solo-mining-vs-p2pool-mining>
- 1% for the authors of XMRig, and how to turn it off: <https://github.com/xmrig/xmrig#donations>

**Words that change against the mockup.** L2 checked every sentence once more, and these lose:

- Node, `Five ways in`: `Setting one up takes minutes.` goes, and the sentence after it stays.
- Node, `What it asks for`: Memory says `2 GB` and `at least. 4 GB is better.` The first sync says `up to several days`. `Traffic` and `Your time` go, because nobody has measured them.
- Node: `about 12 minutes` goes, in `From source` and in `Behind Tor and I2P`. The Raspberry Pi is `a quiet box that stays on all day`, without a word on how well it keeps up.

## 3 · SCOPE

**IN**

**A. The pages,** in `node`, `mine` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Commands** stand in one list a page, are shown and copied from there, and the gate reads that list. Those of the mockup are right, with the corrections in `SHEETS.md`: the image is a community image, port 18089 is published to 127.0.0.1 only, with P2Pool the node runs without `--no-zmq`, and turning off XMRig's donation takes a change in its source.
- **Node.** `Play the first sync` is a model and says so. Will it fit: the four drives against the size of today, full and pruned. Behind Tor: with `tx-proxy` only your own payments go that way, and the page says so.
- **Mine.** The three ways to point a miner and the four systems as in the mockup. On P2Pool the address is public: that warning stands before the first command with an address in it. The page has no field for an address. The reader puts his own in place of the marked words.

**F. The gates:** `verify-mine` follows the new page, `verify-p-node` is new. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -60. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#node`.
- First load, gzip: `/operate/node` 93,000 and `/operate/mine` 100,200 at most. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] `verify-stage` is green for `node`, `mine`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Every command of both pages stands once in its list, is shown and copied from there byte for byte, and the gate knows each one. Fails when: a flag, a port or a path changes.
- [ ] No command opens a port to the world, runs as root without need, or fetches a program without the way to check it.
- [ ] The time to a block is right to a tenth against a calculation by hand, for four processors and two network rates.
- [ ] A chain that grows by a tenth moves the tower and the drives.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/operate/node`, `/operate/mine`, both with a silent feed, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-node`, `verify-mine`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS:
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

Also give: the base commit · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
