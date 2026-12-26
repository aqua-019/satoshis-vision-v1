---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-61
branch: claude/loving-feynman-7rzi0l
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Superstress and Peers stand as approved: a rack of five apps over a chain that exists to be broken, and a harbour with nine lights."
written_by: cowork
owner: claude-code
---

# HANDOFF — Superstress and Peers

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-61.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Superstress and Peers look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `superstress` | Superstress | `/operate/superstress` | `operate/40-superstress.js`, `41-superstress-page.js` |
| `peers` | Peers | `/operate/peers` | `operate/50-peers.js`, `51-peers-page.js` |

The old Superstress page has a live view of the test network (`StressnetExplorerSection`, `verify-explorer`). The old Peers page shows nine projects and the pulse of a few repositories.

**Live, and where from:**

- Superstress: the versions of the six apps from `useStanding("versions")`. The test network from the feed that the old page reads.
- Peers: nothing but the pulse of the repositories that the old page has, if the mockup shows it.

## 3 · SCOPE

**IN**

**A. The pages,** in `superstress`, `peers` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. A fixed fact without a source does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Superstress.** MoneroSpace is named by what it does and by nothing else: the gate `verify-superstress` §5 stays as strict as it is, and `verify-future` §15 walks over your files, too. It needs only Monero, by its manifest. The test chain is called a test chain wherever a figure of it stands, and is never mixed with mainnet.
- **The wind tunnel** is a model and says so.
- **Peers.** Nine projects, each with its link and the line of the mockup. The links are today's but for one: XMRHUB has moved to `https://xmrhub.io/`, and its label follows. The pictures come from the mockup's `img/`, no brand mark is drawn anew. XMRHUB's picture there is from before its relaunch. The new one is `https://raw.githubusercontent.com/aqua-019/irishupdates/048191fd18b9b530408268675f3925ca25c9638b/peers/peer-xmrhub.webp`, SHA-256 `151240650540c285773d2af0fada9d48e098319f9e02fe9b6b04d2134f9d1898`, and takes the place of `img/peer-xmrhub.webp`. If it does not come or the sum differs, STOP and tell Aqua. Its X account stays `@XMRHub_org`: the new site itself names it as the official one.

**F. The gates:** `verify-superstress`, `verify-explorer` and `verify-peers` follow the new pages. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. Also the mockup's `img/peer-xmrhub.webp`. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -61. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#superstress`.
- First load, gzip: `/operate/superstress` 110,000 and `/operate/peers` 106,200 at most. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] `verify-stage` is green for `superstress`, `peers`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] No figure of the test network stands on the page without its name beside it. With the test network silent the page says so and shows none.
- [ ] Another version in the facts changes the app's card and its place in the rack, and a version that is missing is an em-dash.
- [ ] Each of the nine lights can be picked in the picture and in the list, by pointer, touch and keyboard, and both show the same one.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/operate/superstress`, `/operate/superstress` with the test network silent, and `/operate/peers`, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-superstress`, `verify-explorer`, `verify-peers`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: in progress
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:

- **QUESTION of 26 Dec 2026, answered the same day.** Section 2 says that the old Superstress page has a live view of the test network, and that the new page reads the same feed. The repo has no such feed:
  - `StressnetExplorerSection` draws a simulation (`MODEL_SOURCE` in `app/src/protocols/stressnet-chain.ts`). Its banner says: "every number in this explorer is produced by a model on this site."
  - `SuperstressPage` says: "There is no public endpoint for the beta chain, none is planned, and the chain is self-hosted by design". All it reads live is the GitHub pulse of `brainchainz/Monero-Superbrain`.
  - Nothing in `api/` reads the test chain. `releases.stressnet` holds releases of the software, and `api/status.js` counts nodes from the settings.
  - `verify-explorer` §2 fails on a sentence that claims a live reading. `verify-superstress` §6 wants the words "no public endpoint" and the reason why there is no live panel.
  - The approved mockup says: "A live panel here · there won't be one". The new menu of -55 has no entry for the explorer any more.

  Two boxes of section 5 rest on the answer: the one on figures of the test network, and the run of `verify` with that network silent. Three ways:
  1. **As the mockup has it (proposed).** No live view. What the page says of the test network comes from the daily facts, `useStanding("protocols")`: the state of FCMP++, and the size and the time of a transaction (7.6 kB and 37 ms on 26 Dec), each with the network's name beside it. If that part is silent, the page says so and shows none. The wind tunnel stays a model. The simulated explorer goes into the list of D as left out by the mockup, and `#explorer`, where the old address `/operate/superstress/explorer` leads, becomes the wind tunnel.
  2. The simulated explorer stays as one more section, marked as a model. The mockup has no place for it.
  3. Another feed was meant. Then it has to be named.

  **Ruled by L2, 26 Dec 2026: way 1.** Section 2 is wrong there: no live feed of the test network exists, and there won't be one. The limits of the ruling:
  - The page says of the test network what the mockup says: what is tested, when it comes to mainnet, and that there won't be a live panel, with the reason. The first two come from the daily facts. If a part is silent, the page says so and shows no figure of it.
  - A figure keeps its note from the facts. The size is from the test network. The time is not, so it does not carry that name.
  - The wind tunnel stays, marked as a model. The simulated explorer goes into the list of D. `#explorer` keeps working and leads to the wind tunnel.
  - `verify-explorer` follows: `#explorer` leads to the wind tunnel, it says MODEL, and nothing there claims a live reading. What it held about the old explorer is named with its subject.
  - Both boxes of section 5 stay. "The test network silent" now means that this part of the daily facts is silent.

LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
LOG-LINE:
NOTES:

Base commit: `2903663fb3df9b7767c784abdd871e84dd9dc36f`, the head of -54's branch, because -54 was not in `v7` on 26 Dec 2026.

Also give: the base commit · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
