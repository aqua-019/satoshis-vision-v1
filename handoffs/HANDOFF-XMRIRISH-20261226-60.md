---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-60
branch: claude/dazzling-planck-ticf7h
base: v7
status: done
archived: false
mode: normal
outcome: "Node and Mine stand as approved: the chain as a tower, the processor as a city, and every command can be copied and works."
written_by: cowork
owner: claude-code
---

# HANDOFF — PARTIAL: Node and Mine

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

- [x] `verify-stage` is green for `node`, `mine`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every command of both pages stands once in its list, is shown and copied from there byte for byte, and the gate knows each one. Fails when: a flag, a port or a path changes.
- [x] No command opens a port to the world, runs as root without need, or fetches a program without the way to check it.
- [x] The time to a block is right to a tenth against a calculation by hand, for four processors and two network rates.
- [x] A chain that grows by a tenth moves the tower and the drives.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/operate/node`, `/operate/mine`, both with a silent feed, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-node`, `verify-mine`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE, but for the last gates of section 6 (PARTIAL) and for CI on the commit that holds this report.
MODEL: the lead on the session's configured model, which wrote the pages and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. No fallback, no other seat, no writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 15 boxes, 2 open: section 6 was stopped before its last gates, and CI on this commit. `scripts/check.sh` consists of the type check and the static gates: both exit 0 on the last commit of code.
PARTIAL: L2 ended the session on 27 December 2026, because the weekly usage is near its limit. CI does the rest.
Not run any more on the last commit of code (`24349ee`): `verify-cls`, `verify-contrast`, `verify-mobile`.
- Where the evidence stands. Box 1: `verify-stage node` and `verify-stage mine`, 29 passed each; the words without a script, line by line, in §2 of both page gates. Box 2: §3 of both, on Mine also with the price, the blocks or the network missing. Boxes 3 to 5: §1 and §2 of both. Box 6: §1 of `verify-mine`. Box 7: §4 of `verify-p-node`.
- Box 8: by keyboard alone in §5 of both and §3 of `verify-mine`, each kind of control by touch alone in §6 of both. In §5 the picture rests, because the browser asks for reduced motion. Box 9: "List D" below. Box 10: SCOPE SWEEP. Box 11: "Planted faults" and "What `verify-mine` no longer holds" below, and SECTION 6. Box 12: "Verify skill" below. Box 13: REVIEW, with what its last two points leave open. Box 14: this section.
REVIEW: two seats in a fresh context, neither wrote any of it, two rounds.
- `design-reviewer`, round 1, twice at the same time, a page each: Node 1 Medium and 5 Low, Mine 1 Medium and 4 Low. Medium: in windows lower than about 830 px the row of buttons lay under the site's bar at the bottom; without a script the words of Light mode were missing. Both were reproduced and are repaired, and a gate holds them.
- `director-quality`, round 1, twice at the same time: **FAIL twice.** Facts, commands and list D: 1 High, 6 Medium, 5 Low. High: the Pi's start line put the chain on the card. Figures and gates: 3 High, 5 Medium, 5 Low: "none of 357 comparisons differs", but the gates let 22 of its own 23 faults pass, among them a foreign address for a download, the RPC port named as the one to open, and two files with their lines swapped. All of Medium and higher were reproduced and are repaired. One had low confidence (macOS, below) and is worded so that it holds either way.
- `design-reviewer`, round 2, both pages, what had changed since round 1: 3 Medium and 6 Low. All that round 1 had named was gone. Medium: in windows narrower than about 1,330 px the pane "Newest block" lay on the figures of Node's last years; Mine did not say that a pruned node will do; macOS may block the ready-made programs, and the page was silent about it. All three were reproduced and are repaired.
- `director-quality`, round 2, both pages and both gates: **FAIL, narrowly.** 2 Medium, 6 Low, and "both pages are right as they stand". Medium: the gates still let sentences pass that keep coins or privacy safe, four on Mine and one on Node. That is what was left of a finding of round 1. Both were reproduced and are repaired at the root: each gate now holds every word of its page, and no longer a list of chosen sentences.
- **Nobody has judged the repairs after round 2 in a fresh context**, because section 4 allows two rounds. What stands for them is the planted faults: 44 more, among them all 32 of the second round's own.
- **L2's six points of 27 December (DECISIONS 13) had no third round.** L2 ruled that the gates and one look of the lead at 390 and 1,440 px are enough. Both were done, and each assertion that is new or has changed was seen to fail once. The repair of Mine's lede (DISCLOSED) came after that and has been judged by the gate and by me alone.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · Medium 2, Low 9 · `node/page.css`: dock-under-the-status-bar · `mine/page.tsx`: light-mode-words-missing-without-a-script · Low: `node/page.tsx`: lands-on-top-reworded, year-notes-cut-at-1024 · `node/below.tsx`: about-300-gb-lost-its-highlight · `node/page.tsx`: picture-stays-still-while-it-loads · both: buttons-do-nothing-without-a-script · `mine/below.tsx`: commit-sentence-unclear, differences-not-listed · `mine/page.tsx`: source-line-stands-alone
- Quality round 1 of 2 · FAIL, FAIL · High 4, Medium 11, Low 10 · `node/commands.ts`: pi-chain-on-card, source-check-proves-nothing · `node/below.tsx`: restart-without-stop · `mine/page.tsx`: button-skips-address-warning · `mine/below.tsx`: node-size-and-days-missing, windows-folder-missing, macos-p2pool-ready-made, read-out-disagrees-with-the-figures · `node/page.tsx`: year-label-without-a-place · both gates: links-not-held, safety-sentences-and-ports-not-held · `verify-p-node.mjs`: file-and-order-of-lines-not-held, version-guard-untested, years-notes-pruned-not-held · `verify-mine.mjs`: speeds-promises-chip-not-held
- Design round 2 of 2 · Medium 3, Low 6 · `node/page.css`: newest-block-over-the-years · `mine/below.tsx`: pruned-node-not-said, macos-blocks-downloads · Low: both pages: dock-under-the-bar-below-800 · `node/page.css`: dock-under-the-other-nodes-at-901 · `node/parts.tsx`: tabs-out-of-sight-after-an-address · `mine/below.tsx`: will-it-fit-lands-at-the-top · `node/below.tsx`: lsblk-wording, restart-has-no-line
- Quality round 2 of 2 · FAIL · Medium 2, Low 6 · `verify-mine.mjs`: safety-sentences-not-held (came back from round 1, smaller) · `verify-p-node.mjs`: tor-promise-not-held · Low: `node/page.css`: places-of-the-years-share-a-name-with-a-colour-of-the-frame · `node/below.tsx`: restart-from-source, pruned-not-said-in-two-ways, lsblk-needs-a-mounted-drive · both gates: seven-gaps · this report: one-row-on-the-old-gate
DECISIONS:
1. **Base.** The work began on `2903663` of -54's branch and moved with it to `a414522` and `e5dc013` before the first commit. `9fe8a4e` came in with a merge. Then `f937c9e`, `39a44c4`, `7fd4a3a`, `864e0b5` and `e80761f` of the same branch came in, the last with -54 done. On 27 December followed `origin/v7` (`430d9ee`, #288), `origin/main` (`a451c2d`, #286) and `origin/v7` once more (`257b375`, #292), each with `--no-ff` and without a clash. `SITE_PR` is 286, as in `main` and in `v7`, and LOG is as both have it.
2. **Open port.** Section 3 E says that the mockup's commands are right, section 5 that none opens a port to the world. Section 5 counts: Docker no longer publishes 18080, every `monerod` line has `--no-igd`, P2Pool has `--no-upnp`. Sentences say which ports to open on purpose, and which never.
3. **Checks before programs.** Section 5 wants a way to check for whatever is fetched. So cosign, the signed list of hashes, the signature of Monero's source and the signature of XMRig's source came in as steps of their own.
4. **The first load** holds the stage and nothing else. The sections' script comes after the picture. Until then, and if it never comes, the static text stands there with everything open.
5. **The counts of the years** are read from the chain: the first block of each year on both sides of midnight UTC. The mockup's were up to 12 off.
6. **Two lists a page lie one level down** (`lists/`), because `verify-stage` took every `.ts` that lies directly in the folder for a scene when they were written.
7. **P2Pool on macOS** comes ready-made (13). Its release page answers 403 from here, so L2 looked. What can be read from here agrees: P2Pool's own release scripts make a `macos-aarch64` and a `macos-x64` file, each with the program in one folder. Until 27 December the page built it from source.
8. **Every word is held.** Both gates have the whole text of their page, line by line: as it stands without a script, with answers, and when nobody answers. Whoever changes a sentence there has to change it in the gate, too. Lists of chosen sentences had left some out twice, on two pages where a word left out can cost somebody his coins or his privacy.
9. **The pane "Newest block"** goes to the other side of the tower where it would lie on the figures of the last years. The mockup has it on the right at any width.
10. **Ruled by L2 on 26 December 2026:** Node's first load may take 100,200 bytes gzip, the same as Mine's. It replaces the 93,000 of section 4, which came from the old page. For this page alone.
11. **Ruled by L2 on 26 December 2026:** the line of `verify-stage` that wanted as many lines without a script as with one is not changed here. The session of -54 changes it, for every page with tabs. It has done so in `f937c9e`, which is in this branch.
12. **Allowed by Aqua on 27 December 2026 (UTC):** this environment may reach `guides.monero.com` and `support.apple.com`, so that two statements could be read at their source. Both hold. The sentence on macOS was then tied to the comparison of the SHA-256, because Apple warns against the step without it.
13. **Ruled by L2 on 27 December 2026,** six points for these two pages, all carried out, and no new round of review for them:
    - macOS: all three programs come ready-made, the page says which of P2Pool's two files to take, and the terminal has three steps. The steps for building it are gone, with their commands and the sentence on the commit. No version number.
    - Windows: comparing the SHA-256 comes before anything runs as administrator.
    - Raspberry Pi: who fetches again gets the new program, list and key in place of the old ones. In place of `/YOUR_DRIVE` goes the folder that `lsblk` lists under MOUNTPOINTS.
    - Mine asks again whether mining is allowed where the reader is, with a link to `/monero/legality`.
    - Node's `What it asks for` has the traffic again, from the guide that gives the memory.
14. **Ruled by L2 on 27 December 2026** for all page sessions: if the row `/monero` in `verify-bundle` turns red only because there are more folders, it goes to 117,000. It did not turn red here (116,205 of 116,500 bytes), so it stands as `v7` has it.
15. **Ruled by L2 on 27 December 2026,** after #292 had been merged here: `v7` stands still for this branch from then on. No further merge of `v7` or `main`, and no new run of section 6 because one of them has moved. It takes the place of the line in section 4 that asks to fetch once more before the draft. The base of this report is `257b375` (#292). CI runs on the branch together with the newest `v7`, and L2 tests the merged tree.
16. **Ruled by L2 on 27 December 2026:** two reds of CI are not this branch's, and nothing is done about them here. `verify-bundle` with a line on `sim/stressnet` or `sim/decoy` has been in `v7` itself since #293 and #294, and #302 brings the repair. One step of `verify-contrast` (`390 panels that fail: page.waitForSelector: Timeout`) is the old Network page, and it comes and goes. Once #302 is in, this draft gets the new `v7` through GitHub, and CI runs again.
LEDGER-LINE: none proposed
INFERRED:
- "A fact that has none there, and none on the old page, does not ship": a fact ships, too, if the approved mockup has it and an official page says it. Each is in the table below.
- "Every command once in its list": a command may stand in more than one terminal (the node, P2Pool and the miner are the same on Linux and macOS). It is in the list once.
- "An answer on mining for each country": the page says "for each country on its list", because Legality has 21 places and not every country.
- "The mockup's own readings go": where a feed has not answered, the sentence falls away or says so. It never shows a figure of the build's day, but for the build's own copy of the daily facts, with its date.
- "Every state": a state that a click brings is read out by an `aria-live` region beside the control, also where the mockup only repaints.
SCOPE SWEEP: `git diff --name-only origin/v7...HEAD` names 31 files: 28 in `app/src/v7/node` and `app/src/v7/mine`, `app/verify-p-node.mjs` (new), `app/verify-mine.mjs` and this file. Nothing else, and no line of a shared gate. No dependency.
SECTION 6: run on `24349ee`, exit 0 for each of these. Type check, build, `verify:static`, `verify:bundle` (72 passed) and the 19 checks under `api/`, one after the other. In a browser: `verify-stage` (175), `verify-p-node` (76), `verify-mine` (64), `verify-nojs`, `verify-hydrate` (42), `verify-origins`. The browser gates ran one after the other in Chromium 148.0.7778.96 with CI's fonts, because CI has that browser and lacks five of the font packages here. `verify-coldboot-live` was run with them, since it reads each gate's source.
DISCLOSED:
- For trials, Ubuntu's `monero`, `tor` and `netcat-openbsd` were installed in this container, not in the repo. One of my trials of the Pi's line made the folder `/YOUR_DRIVE` in the container's root, with an empty chain in it. Its removal was refused by a safety check, so it is still there. It goes with the container.
- Until the session of -54 had changed its line, `verify-stage` was run here from a copy with that one word changed. The copy is deleted, and the last runs are those of the real one.
- The gates of the first round were green and still held neither links, nor the order of lines, nor the sentences that matter most. The table of faults of that round could not show it, because it lists what an assertion catches and not what no assertion looks at.
- The card "Behind Tor" grew by 26 px with its fifth step, after the first review, and I did not take its still again then. Until 27 December its picture was cropped a little at the sides, also while the second round looked at it. It fits now. All other stills came out byte for byte the same on the engine of `39a44c4`.
- `verify-origins` and `verify-superstress` always ask port 4173 and pay no heed to `VERIFY_BASE`. Here an older build of these pages was served on that port (21:40 UTC on 26 December), so what the two had said that night was about that one. I noticed it when I read note 33 of -54. Both were run again on the current build and are green, and in the run of section 6 there is only one build to ask.
- `verify-mine` had a race, which one of my own runs on a busy machine brought to light: it pressed a button of the static file before its part of the page was awake, the press was lost, and the gate ended with an error instead of a red line. With that part's script a second and a half late the old gate ends that way, and the new one passes. It now waits for a figure that only the awake page shows, and `verify-p-node` does the same in the one place where it could have happened.
- One group of planted faults (Mine, ten of them) first ran into my own time limit of 170 seconds for the reason above, and one of the ten had not been judged. The group ran again alone, all ten red.
- The new lines of the Raspberry Pi: the list and the key were fetched from the real addresses, twice, and the second pair took the place of the first. The host of the program itself is closed here, so that line and the one that unpacks it were run with two stand-in releases of my own. With the old lines a second fetch started the old program; with the new ones the new release starts.
- **`verify-stage` was red for Mine on 27 December,** the first time it ran here in CI's browser with CI's fonts. On a phone the buttons and the first pin jumped up by 25 px once Geist had come, a shift of 0.0166 where 0.005 is allowed. The lede took three lines in the face that stands in for Geist, and two in Geist. All earlier runs were green: until Geist has come, this container shows Inter, which runs 5 percent wider than Geist, and CI shows DejaVu Sans, which runs 11 percent wider. Now the lede's width is given in `em`, which no font changes, and Arial at the width of Geist stands in. The finished page is the same to the pixel: same boxes, same line breaks, at seven widths from 360 to 1,760 px. The shift is 0.0000 on a phone and at 1,440 px.
- In the first run of section 6 that day the checks under `api/` ran three at a time, beside the type check and the static gates. The one that measures time (`verify-queue`, X5) was red with 169.5 ms against 150. One after the other, as section 6 has them, all 19 are green.
- P2Pool, XMRig, cosign and the Umbrel app were not run (see UNVERIFIED under "Verify skill").
PR: https://github.com/aqua-019/satoshis-vision-v1/pull/308, a draft into `v7`
LOG-LINE: - XMRIRISH-20261226-60 · done — v7 · #308 Node and Mine stand as approved, on the ground of -54: the chain as a tower, the processor as a city. Every command stands once in a list, is shown and copied from there, and opens no port to the world; figures come from the feeds, facts lead to their sources. `verify-p-node` is new, `verify-mine` follows the new page, and both hold every word. design-reviewer and director-quality, two rounds each · https://github.com/aqua-019/satoshis-vision-v1/pull/308
NOTES:
For L2 to act on or to know:
1. **No red line of `verify-stage` is left.** Line 284 wanted as many lines without a script as with one, and a page with tabs has more: Node 180 against 123 at 1,440 px, Mine 177 against 107. The session of -54 has changed it (`f937c9e`), and it is in `v7`.
2. **Node's first load** is 99,077 bytes, within the 100,200 of DECISIONS 10. The site's own entry takes 91,032 of them, so 93,000 had left less than 2,000 for the page.
3. **P2Pool for macOS:** answered (DECISIONS 13). What is left: XMRig's release page answers 403 from here, too, so nobody here has read which of XMRig's files is for which Mac, and the page says nothing about it.
4. **A source for the traffic:** answered (DECISIONS 13), and the traffic is on the page.
5. **After New Year,** and on L2's list for it: the first block of 2027 goes into `STARTS` in `node/chain.ts` (expected near 3,840,676), and Node's stills are taken again. Then 2027 has its floor and its label in the resting picture. Until then 2026 and 2027 say "about", because their ends are worked out. The line of sources under the stage still says "read from the chain" for them.

On the ground of -54:

6. **For every page with tabs.** L2 has tested this (27 December 2026): it is right, belongs to the ground and gets a handoff of its own. The repair will not be `:not(.nojs-reveal)`, because a part with a `display` of its own would then stand open with a script, too. What was measured: section 7 of -54 tells the next pages to hide what a script hides with `hidden` and the class `nojs-reveal`, and says that it then stands open where no script runs. Inside `.v7` it does not: `.v7 [hidden]` in the layer `frame` is `!important` and wins. Measured on the ground of `864e0b5`: `display: none` on `/operate/node` and on the 404 page, `block` on the old Peers page. `verify-stage` does not see it. Node with its tabs hidden that way has 121 lines without a script instead of 176, four of its five ways can't be read, and the gate is green (29 passed); `verify-p-node` has 7 red. These two pages use a rule of their own (`html[data-tier]:not([data-boot="dead"])`) and stand open.
7. The frame gives a stage at least 760 px. In a window lower than about 830 px whatever stands at its foot lies under the site's bar. These two pages lift their row of buttons. Other pages with a dock may need it too.
8. `verify-stage` took each `.ts` that lies directly in a page's folder for a scene, so the lists of these pages lie one level down. Since `39a44c4` it knows a scene by its shader.
9. `verify-stage` measures the contrast of the moving picture at a few moments. The labels of Node's years were at 1.91 to 1 when a block flew past behind them, and the gate was green. 40 moments for each state, in all three themes, is what found it. The lowest is 5.85 to 1 now.
10. `.sr-only` inside the frame stretched `main` on a phone. Solved in the pages' own stylesheets.
11. When the network fails, the site's band for it stands over the title on a phone.
12. After a link inside the page, Back lands at the top if the page had been opened from another one (`useRouteChrome.ts`). The same on the old pages.
    From its list for all pages: note 1, the one question that a shared gate had for the old Node page (`verify-nav` 3h, what is read stays where it is when something above it grows), is §8 of `verify-p-node` now. Note 5, the power in the shells behind Tor, is kept at zero or more.

Low, from the two seats, not repaired:

13. Windows: the order is right now (DECISIONS 13). Monero's file is compared with the hash beside its download there, where Node uses the signed list.
14. Docker: the page's line replaces the image's own, and with it the list of banned addresses that the image brings along (`--ban-list`). The mockup had left it out, too.
15. Raspberry Pi, a second `wget`: repaired (DECISIONS 13).
16. "Is mining allowed where you are?": back (DECISIONS 13).
17. The site rounds the hashrate to 0.01 GH/s. "The network equals" can be off by about a thousand computers for that; from the difficulty it would be exact.
18. When only the node stops answering, the last figures stay with the green dot of the chip Network.
19. If the public node that answers were a pruned one, "The whole chain takes about" would say a third of the truth. Nothing compares it with `sizes`.
20. macOS, the sentence on the commit: gone with the steps for building P2Pool (DECISIONS 13).
21. "Memory and cache: RandomX's own notes" stands alone under Mine's stage.
22. Without a script the buttons for copying, for the drives, the processors and the modes stand there and do nothing.
23. "It lands on top, and your node checks it against the whole chain." is not among the words that section 2 changes. The reason stands under "Where the pages differ from the mockup". "About 300 GB" on Umbrel's card has lost the mockup's highlight.
24. At 1,024 px the notes of 2016 and 2022 are cut at the right edge of Node's stage. No width of this handoff, so it is for 7.1.
25. Behind Tor, "start it as before": from source this line does not work a second time, because the reader stands in the folder of `monerod` already and its `cd build/*/…` fails there, in plain sight. A line to copy for the second start would help in all five ways.
26. From source and on the Pi the start line makes a pruned node, and only Docker says so in words.
27. The words on `lsblk`: repaired (DECISIONS 13).
28. In windows lower than about 800 px one has to scroll for the buttons over the picture (the mockup, too, at 720). At 1,280 by 800, where the site's bar has two lines, it touches the lower edge of the row. At 901 px wide the raised row runs under "The other nodes".
29. `/operate/node#pi` leads to the top of that way, so the tabs stand just out of sight. Changing the hash on the open page does nothing.
30. "Will it fit on your drive?" on Mine opens Node at its top. The section stands about two screens further down.
31. At 901 to 1,024 px the note of 2019 is cut at the right edge as well (see 24).

Not verified, or outside:

32. **Not tried:** a start on a full chain, a build from source to its end, Windows, macOS and Android, `cosign`, P2Pool and XMRig.

New on 27 December, on the ground:

33. The frame has faces that stand in for the headline's and for the mono face until these have come, and none for Geist. Where the system's own face is a wide one (DejaVu Sans, as in CI), a paragraph may take a line more at first and then let go of it. Mine has such a face of its own now (Arial with `size-adjust: 103.5%`). In the frame it would serve every page, and the two lines in `mine/page.css` could go. And a width in `ch` changes with the face, one in `em` does not. For the sessions that build pages now: run `verify-stage` once with DejaVu Sans as the system's face before the draft, because CI does.

Also give: the base commit · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

### List D · what the old pages say, and where it is now

In the old pages' reading order. **Stays** means said on the new page, in these or simpler words.

**Node**

| Old page | Now |
|---|---|
| "monerod · five paths · pick one" | stays: "Five ways in" |
| "Run a node. Sovereign in 12 minutes." | the mockup has its own title. The 12 minutes: nobody has measured them |
| "A full Monero node verifies every block. Yours, not someone else's." | stays: the lede |
| "CLI on a Pi, Docker on a server, or click-to-install on macOS." | stays: the five tabs |
| Disk "~205 GB, as of v16" | wrong today. "Will it fit on your drive?" has the size of now |
| RAM "4 GB min, 8 GB rec" | wrong against the guide of section 2: 2 GB at least, 4 GB is better |
| Bandwidth "~5 GB/day after sync" | nobody has measured it. Now "100 GB a month", at least, with its link |
| Initial sync "8–24 hrs, SSD strongly rec" | no source. Now "up to several days" with its link. For the Pi: the chain belongs on an NVMe drive |
| "Quick path · docker · 60 seconds", "The fastest way." | nobody has measured either |
| "Pulls the official image" | wrong: it is a community image. The page says who keeps it and how to check who built it |
| "starts a pruned node listening on 18089" | stays, with how to get the full chain |
| `docker volume create monerod-data` | not needed: `docker run -v` makes the volume |
| `docker run … -p 18080:18080 -p 18089:18089 … sethsimmons/simple-monerod:latest …` | wrong in two places: it opened port 18089 to the world, and the image has another name today. Both corrected |
| `docker logs -f monerod` | stays |
| "Privacy path · Tor + I2P · 12 minutes" | stays as "Behind Tor and I2P", without the time |
| "Your peers see neither your IP nor your geography." | wrong: only your own transactions go that way, and blocks sync over the normal connection. The page says so |
| "apt install tor i2pd · enable systemd" | stays in words, for every system |
| "open ports 9050 / 7656" | wrong: both programs listen on the machine itself, nothing is to be opened, and `tx-proxy` wants i2pd's port 4447 |
| "Edit `monerod.conf`: add tx-proxy & anonymous-inbound lines." | wrong name: Monero reads `~/.bitmonero/bitmonero.conf`. The lines stand there now, ready to copy |
| "curl through Tor to check your .onion is reachable." | stays, with the command and what a good answer looks like |
| "GUI bundle from getmonero.org. Pre-configured. Good first node." | stays: "The app", with the two modes that run a node of your own |
| "External NVMe required. Pi 5 + 8GB SDRAM keeps up nicely." | the first stays. The second: nobody has measured it (section 2) |
| "Bare metal · monerod -d" | wrong: `monerod` has no option `-d` and stops with an error. Now `--detach` |
| "Build from source. ~12 min on a modern CPU." | the first stays. The time: nobody has measured it (section 2) |
| "Pinned releases on getmonero.org." | stays: `git checkout vVERSION`, and the links to the downloads |
| "After sync · sanity check", `get_info`, "Expected: height · 120 · mainnet" | stays: "Is it in step?" |

**Mine**

| Old page | Now |
|---|---|
| "Mine Monero. On the computer you already own." | stays |
| "RandomX is proof of work designed so an ordinary CPU stays competitive." | stays: the lede |
| "This is the doing page: what to install, what to run, and what it costs you to know." | left out by the mockup |
| "RandomX, CPU-optimized, since 2019" | stays: last section, with the day |
| "2080 MiB, fast mode · 256 MiB light" | stays: the pin Memory and the two buttons |
| "64-bit. P2Pool: no 32-bit / ARMv7", and why | stays for the phone, where it matters ("The phone must be 64-bit"). The reason was left out by the mockup |
| Network hashrate, live | stays: the chip Network |
| "simple, hyper-decentralized, and open to almost any practical device with a CPU" | left out by the mockup |
| "Three programs on one machine: your node, P2Pool, a miner." | stays: "Start on what you have" |
| "No account, no operator, no application, no minimum balance. Nothing to be approved for." | "no operator" stays, at P2Pool. The rest was left out by the mockup |
| RandomX in its own words ("optimized for general-purpose CPUs …"), "not obsolete against a machine built to beat it" | said by the lede and the three pins. The quotation was left out by the mockup |
| Light mode "works and is much slower" | stays: the pin Memory in light mode |
| "A laptop qualifies. A Pi 5 qualifies. A phone qualifies." | laptop and phone stay in their steps. The Pi 5 was left out by the mockup |
| "the tail emission pays 0.6 XMR per block with no end date, so there is always a reward to mine for" | stays: "Always something to mine for" |
| "Monero has no security cliff waiting for it" | left out by the mockup |
| "a decision the network keeps making"; work on a successor is under way, and the page asserts nothing about it | the first stays, with the link to the open research. The rest was left out by the mockup |
| "Three ways to point a miner, and they are not equivalent." | stays |
| P2Pool's own words on pool, solo and P2Pool mining | its content stands in the three columns, with the link. The quotation was left out by the mockup |
| "This page recommends P2Pool, and the walkthroughs below all target it." | stays: "Our pick", "The steps below all go to P2Pool" |
| The label "a decentralization gradient", and the tags "centralizes" and "no custody" | left out by the mockup. What they mean stands in the three columns |
| Hosted pool: easiest, holds unpaid funds, decides what you mine, could attack the network, 0–3%, 0.001–0.01 XMR | stays |
| Solo: nobody else chooses, 0%, 0.6 XMR, long silences | stays |
| Solo: "as stable as your own node" | left out by the mockup |
| P2Pool: "You run a node and a P2Pool daemon beside your miner — that is the whole extra cost." | the first half stays: "all three programs: your node, P2Pool, a miner". The second says too much: the node also wants room for the chain and days for its first sync, and the page says so now |
| P2Pool: a chain of its own, no operator, no custody, pays directly, 0%, about 0.00027 XMR | stays |
| P2Pool slower than a block every six hours: some shares go unpaid; it averages out; no promise about your week | stays |
| "and even above that, luck can carry a share through the window unpaid" | left out by the mockup |
| No pool share is shown, "because it cannot be measured from the chain", so any ranking is a survey | half right today: this site marks the pools that publish a key. Now "Who found a block can't be read from the chain alone", with the way to the Mempool page |
| The Skyline simulator models pools | left out by the mockup; it stands under Learn |
| "Wallet addresses are public on P2Pool", a new wallet, Monero's own privacy stays, a separate account, Tor or I2P | stays, before the first command with an address |
| "a fresh wallet is the whole fix" | says too much: the new address is public, too |
| "Each block is complete on its own" | wrong for the phone, which needs a computer at home. Reworded |
| "Almost every command below is quoted verbatim … Three are not …" | goes: the lines have changed (see below), and the page no longer says that it quotes |
| "a primary address, the one starting with 4" | stays |
| Windows: three programs, the folder `Monero`, SmartScreen, once as administrator | stays, and says now from which folder the commands run |
| "Any wallet address configured in XMRig is ignored" | stays, the other way round: "The address in the P2Pool line is the one that gets paid" |
| Speed and shares together are the check | stays |
| Linux: huge pages, ports 18080 and 37888, a quiet log, no more than ten minutes, less than 10 Mbit | stays. The ports are the reader's choice now |
| Linux: "The reference platform upstream", the file `linux-static-x64`, compile both, the list of packages | left out by the mockup. P2Pool's own steps are linked |
| macOS: XMRig ready-made, P2Pool a short build, hot and loud, fewer threads | stays, but for the build: P2Pool comes ready-made now, too |
| macOS: P2Pool "is built from source, which is five commands"; the link to the "click-to-install macOS bundle" | the first is no longer true: its releases have a file for each kind of Mac. The link: Monero for macOS is linked at its own download page, and Node has "The app" |
| macOS: "needs no prior C++ knowledge", throttling "will quietly take the speed back" | the first goes with the build, the second was left out by the mockup |
| Android: Termux from F-Droid or GitHub, do not mix them, 64-bit, your own P2Pool's address, heat, battery, charger, short stretches, participation and not income | stays. "A flat battery and a throttled CPU within minutes" was left out by the mockup, which says that heat ages a battery |
| Android: what is wrong with the Play build, why packages do not mix, why `hwloc` is off, no ready-made XMRig | left out by the mockup |
| Android: "XMRig documents its build at xmrig.com/docs …" | goes with the claim to quote |
| Android: the full stack on the phone is possible, but it is a poor place for a node | left out by the mockup: "A phone gets the miner" |
| XMRig gives 1% to its authors, one minute in every hundred | stays |
| "The level is a configuration option and can be turned down." | wrong: the option can only raise it |
| "What 'hyper-decentralized' looks like", with its captions | goes with that picture; the processor and the disc have its place |
| "Run a node first", "Every walkthrough above starts with a synced node of your own." | stays: "Your node comes first", with what the chain takes today, how long the first sync can last, and the way to Node |
| Umbrel: the Superbrain community store has P2Pool and XMRig in one app | stays, with the link. That it is a community store and not Umbrel's own, and that it takes miners from your home network: said there |
| "Is mining legal where you are?" | stays: "Is mining allowed where you are?", with the link to `/monero/legality` |
| 30 November 2019, four outside reviews | stays |
| Links to the timeline and to the network page | left out by the mockup; both are in the menu |

### Live figures and their feeds

| Page | Figure | From |
|---|---|---|
| Node | newest block; blocks of the running year; floors of the tower; the count in the first sync; the height in "Is it in step?" | the site's hooks, the node's `height` |
| Node | size of the chain, full | `database_size` of the node. Without it `useStanding("sizes")`, with its month |
| Node | size of the chain, pruned | `useStanding("sizes")`, with its month |
| Node | share of the drive, what is left, the grains, what is read out | worked out from the size |
| Node | newest Monero and its day; the version in the three lines from source | `useStanding("versions")`, `monero` |
| Node | version of Umbrel's app | `useStanding("versions")`, `monero-node` |
| Mine | network | the hooks, `hashrate` |
| Mine | how many of your computer the network is, and the grains of the disc | `hashrate` through RandomX's table |
| Mine | a block of your own | `difficulty` through RandomX's table |
| Mine | what it earns in a day | your part of `hashrate`, times 720, times the average `reward` of the newest blocks, fees included |
| Mine | the same in dollars | the hooks, `price` |
| Mine | newest P2Pool and XMRig | `useStanding("versions")`, `p2pool` and `xmrig` |
| Mine | how much the chain takes, beside "Your node comes first" | `database_size` of the node. Without it the sentence has no size |

The site's own copy of `versions` and `sizes` is still empty. Until the daily check has filled it and the feed answers, these say "—". Both gates were run once against a copy with versions and sizes in it, too, and stay green.

### What the pages weigh

In bytes, as `verify-bundle` prints them. "Before" is the old page on `v7` at `559c6a8`.

| | Node | Mine |
|---|---|---|
| First load before, gzip | 92,984 | 100,226 |
| First load now, gzip | 99,077 | 98,223 |
| The scene, which comes after it, gzip | 3,023 | 3,594 |
| Stylesheet, gzip | 5,166 | 4,826 |
| All scripts but the scene, raw | 27,876 | 27,577 |
| Still, wide and tall | 88,536 and 40,880 | 87,758 and 43,300 |
| The picture further down | 113,280 | 83,054 |

### Fixed facts beyond the links of section 2

Each stands in `facts.ts` with its day and its link. All were read on 26 December 2026, and the two that say so on 27 December.

| Page | Fact | Source |
|---|---|---|
| Node | the first block of each year, and so the blocks of each | read from the chain on this site; the link opens the first block of 2026 |
| Node | what happened in 2016, 2019 and 2022, beside the floors (in the mockup) | Monero's own table of upgrades |
| Node | traffic: 100 GB a month at least, on a line of 10 Mbps or more (27 December) | the guide of section 2 that gives the memory |
| Node | the image: who keeps it, that it is built from source, and not official (in `SHEETS.md`) | the image's own notes |
| Node | fingerprint of the key that signs Monero's list of hashes | getmonero.org, the guide to checking a download |
| Node | fingerprint of the key that signs most versions of Monero's source | the keys in Monero's repository. It signed 15 of the last 16 versions; 0.18.5.4 was signed by another maintainer, and the page says what to do then |
| Node | Umbrel's app and who makes it (in the mockup) | the app's repository |
| Node | a setting for the power of an external drive (in the mockup) | Monero's own notes, "On the Raspberry Pi" |
| Mine | a new wallet, and an account with few rights (on the old page) | P2Pool, "General considerations" |
| Mine | no more than ten minutes for P2Pool's first sync; 10 Mbit (on the old page) | P2Pool, "Mining on GNU/Linux" |
| Mine | several days for the node's first sync (section 2 has it for Node) | the Umbrel app's own notes |
| Mine | which of P2Pool's two files for the Mac is for which chip (27 December) | P2Pool's newest release, opened by L2; its release scripts say the same |
| Mine | Termux from F-Droid or GitHub, and not from Google Play (on the old page) | Termux's own notes |
| Mine | fingerprint of the key that signs XMRig's commits | the key in XMRig's repository |
| Mine | Superbrain has P2Pool and XMRig in one app (on the old page) | the Superstress page |
| Mine | 0.6 XMR without an end (on the old page) | Moneropedia, tail emission |

Did not ship, because nobody has measured them or there is no source: a Pi 5 with 8 GB "keeps up nicely", 5 GB a day, 8 to 24 hours on an SSD, 12 minutes, 60 seconds, "the fastest way", 8 GB of memory.

### Where the pages differ from the mockup, and why

What section 2 orders is not listed again.

**Both**
- Each step in a terminal has a line over it that says what it does. The `$` is drawn by the stylesheet, so what is selected and copied is the command alone.
- Only the stage is in the first load. The sections under it stand in the static file, and their script comes after the picture. If it never comes, the text stays and every way stands open.
- Each fixed fact has its source beside it, and so there are a few more small links.
- The row of buttons over the picture stands higher in a window lower than about 830 px. The frame gives every stage at least 760 px, and the buttons would lie under the site's own bar at the bottom. That carries down to about 800 px. In a lower window one has to scroll a little for them, as in the mockup.
- What the buttons over the picture would say stands there in words as long as no script runs.
- On a phone the panes, the drives and the pictures stand under each other. The finished layout for phones is 7.1.

**Node, the stage**
- "It lands on top, and your node checks it against the whole chain." In the mockup "the check runs down the whole chain", which reads as if all old blocks were checked anew.
- The blocks of each year are counted from the first block of each year on the chain. They are up to 12 off the mockup's. The running year waits for the feed.
- What a button of the dock changes is said beside it, and read out. The first sync has the chip Model and a running count. A picture that rests says "The picture stands still."
- Each year's label has a dark ground, because the blocks on their way in fly past behind it. A line under the stage names the sources.
- The pane "Newest block" stands on the left of the tower in a window narrower than about 1,330 px, and in one nearly as high as wide. On the right, where the mockup has it at any width, it would lie on the figures of the last years. From there on it stands on the right.
- A year that began after the still was taken has no label in the resting picture, because the still has no floor for it. It stands in the list, for those who have it read out and on phones.

**Node, the ways**
- Docker: a check of who built the image comes first. The line no longer publishes port 18080 by itself (section 5: no command opens a port to the world). A sentence says when to do it.
- The app: no version is typed. A third link says how to check the hash.
- Raspberry Pi: the list of hashes, its key and the check stand before the start, and `--no-igd` keeps Monero from asking the router for an open port. The start line says where the chain goes (`--data-dir`): without it the chain landed on the card, against the sentence above it. Each file is fetched under its own name (`-O`) and unpacked into a folder without a version, so that a newer release takes the place of the old one.
- From source: the keys come in and the signature is checked before the version is taken and built. After `git checkout` the keys of some who sign are missing. The page names the key and says what to do if another maintainer has signed. The version is the newest one by the feed, and `VERSION` until that has answered. A fourth step starts the node, which the mockup left to the reader.

**Node, the rest**
- `What it asks for` has three of the mockup's four again: memory, traffic and the first sync. The traffic says what its source says, 100 GB a month at least, in place of the mockup's 5 GB a day. "Your time, 12 minutes" stays out: nobody has measured it.
- "Will it fit" has a sentence for a feed that has not answered, says "about" before the size, and "A pruned node does" where only that one fits.
- Behind Tor: "the nodes that get them don't see your address" for "no peer can tie them to your address", which promises more than Monero's notes do. The two lines that make the onion address were missing, and without them the third line of the mockup does nothing. There are five steps now. One of them stops the node before it starts again, because a second start alone goes unnoticed and changes nothing. The page says what a good answer looks like (an empty one), whom it is for, and that Monero itself calls it experimental.
- The file is `~/.bitmonero/bitmonero.conf`. The mockup had `monerod.conf`, which Monero does not read.
- The light of the shells behind Tor is a power, and rounding could take its base below zero, which can turn the whole picture black (note 5 of -54). It is kept at zero or more. The still is byte for byte the same.
- "Is it in step?": the answer stands in three lines, as `jq` prints it. The page says that it needs `curl` and `jq`, which port the app's own node answers on, and how to see what is wrong when nothing comes back (`--detach` hides it).

**Mine**
- "You and the rest of them": the time to a block is told to a tenth ("15.2 years" for "about 16 years"), as section 5 asks. The worth in dollars is a line of its own, because a day's average has to hold without a price, too. The disc shrinks and grows with the network, and all four processors share one scale.
- "What shows is that this address belongs to a miner, and what it was paid." The second half is new: P2Pool's blocks pay each address openly.
- "Each one is complete" is not true for the phone, which gets the miner alone. The page says which of the three programs each system gets.
- The word to replace is named, `YOUR_WALLET_ADDRESS`, and not called "the yellow words", for those who do not see the colour.
- "Start mining" leads to the warning, and the four systems follow right below it. In the mockup it led past the warning.
- "Your node comes first", with what the chain takes today and how long the first sync can last. Before, one learned only after the start that it needs a drive and days. The way out stands there, too: `--prune-blockchain`, with which P2Pool works as well. P2Pool's own page says so.
- "Is mining allowed where you are?" and its link come back from the old page, as the first sentence of "Start on what you have".
- Windows: the SHA-256 is compared before XMRig runs as administrator; in the mockup that sentence stands above all others. In which folder to open the command prompt, what to answer the firewall, and P2Pool's own steps for Windows as a link. "Windows may still block files …, and close it again": opening each program once is only for that.
- macOS: P2Pool comes ready-made, too. The mockup builds it from source, but its releases have a file for each kind of Mac, and the page says which one to take. The line under the name in the row of systems follows. And what to do when the system blocks a program from the internet, once its SHA-256 was right: the mockup has such a sentence for Windows alone. Apple warns that overriding this check is the most common way to infect a Mac, so the sentence hangs on the comparison.
- The links under a system lead to the programs' newest releases and to P2Pool's steps. The phone's lead to Termux and to XMRig's key.
- "Always something to mine for": the link to RandomX leads to its four reviews, and two more name the sources of the day and of the 0.6 XMR.
- `--no-igd` for the node and `--no-upnp` for P2Pool, so that neither asks the router for an open port. A sentence says which two ports to open on purpose, and which one never.
- How to check: SHA-256 for what is ready-made, the signature for XMRig's source on Android. That makes five steps on Android.
- Docker and P2Pool: the mockup's sentence said to leave out `--no-zmq`. That alone does not work, because P2Pool also has to reach the port. The sentence has all three parts now.
- "0.6 XMR and its fees", as in the pin A hit.
- "Who found a block can't be read from the chain alone" and the way to the Mempool page, instead of the old page's "cannot be measured".

### What `verify-mine` no longer holds

| Old section | What it held | Now |
|---|---|---|
| 0 | that enough of `MinePage.tsx` could be read | goes: the gate imports the page's lists |
| 1 | the page answers, has its title, and four panels without a script | stays, with every line and paragraph, at two widths |
| 2 | four rows, one open at a time, with their `aria` | stays, for the four tabs |
| 3 | twelve lines word for word from upstream, three that are not, and that the page admits it | each line byte for byte against a list of the gate. That the page admits it goes: it no longer says that it quotes |
| 4 | no figure for earnings | goes: the approved page shows a day's average. It is held against figures worked out by hand |
| 4 | one place for "H/s"; the address is public; a new wallet; 1%; no "RandomX 2"; no promise; no share of a pool | stays, in the systems that are closed at the moment too, and for RandomX's future and for shares of the network with the old gate's own words |
| 4 | "cannot be measured" | goes: half right today. "can't be read from the chain alone" is held instead |
| 5 | live network or an em-dash | stays, for every live figure |
| 5 | the badge with the source | goes: the new pages name their sources in a line |
| 6, 9 | the drawing of equal peers, and that it moves or rests | goes with the drawing. The new picture is held by `verify-stage`, the disc by its grains |
| 9 | that nothing on the page is animated by the stylesheet with reduced motion | goes: the frame's stylesheet turns it off for every page in a folder, and no gate holds that for this one |
| 7 | links inside the site lead to real pages, Node among them | stays. The site itself is asked for each, because the list of routes doesn't have the tabs of a page, and Legality is one |
| 8 | 390 px: nothing under 12 px | stays |
| 8 | 390 px: nothing past the edge | `verify-mobile` and `verify-stage` hold it |

### Planted faults

Each was planted in a copy outside the repo, which was built, served and judged by the gate. Every assertion was red at least once, 183 faults in all. 14 of them are for L2's six points. They and all whose text, command or assertion had changed, 53 together, were planted on 27 December on the pages as they are now, the others on the pages as they were before it. 54 are the second judge's own: 23 from round 1, of which 22 had passed the gates of that day, and 31 from round 2, of which 17 had passed. A 32nd went with its sentence on macOS. The two states that pass: the pages as they are, and the same with a filled copy of `versions` and `sizes`.

**`verify-p-node`**

| Assertion | Planted fault |
|---|---|
| all 23 commands are the ones this gate knows, byte for byte | the Docker line loses --no-zmq · the node of the Pi and of the source asks the router for a port · the program is fetched beside the old one |
| no command opens a port to the world | the Pi listens on every address · the node of the Pi and of the source asks the router for a port |
| none runs as root without need | sudo before make |
| none fetches a program without the one that checks it | the Pi’s download loses its check |
| what is fetched a second time takes the place of the first | the program is fetched beside the old one · the folder of any version, so of the old one too |
| all 16 fixed facts have the words, the day and the source this gate knows | the memory fact links another page · one digit in the key of Monero’s source · the list of keys leads to a fork · the traffic fact is of another day |
| each year begins with the block read from the chain | one digit in the first block of 2021 |
| years after the last one read are worked out, and marked as such | no leap years |
| 8 chains on a drive come out as by hand | a drive may say 100% |
| the model of a first sync runs from none to all, rests, and begins again | the model runs 11 seconds |
| one title, and every way, line and paragraph stands there | the ways hide without a script too |
| and what each button over the picture would say | the two sentences for readers without a script are gone |
| each of the 23 commands stands there once, in its terminal and its place | one command stands twice · unpacked before it is checked · the lines for Tor stand under Monero’s file … · … and Monero’s under Tor’s · the Pi starts Monero before it is unpacked · the version is taken before its signature is asked for · the line that stops the node is gone · the program is fetched beside the old one |
| and what the reader puts his own word for is marked in it | the drive’s own path is not marked as the reader’s |
| 16 links leave the site, and each goes where its name says | the app’s download leads to a foreign host · the list of keys leads to a fork |
| 16 facts, and each links its source | the memory loses its source · the list of keys leads to a fork · traffic without its source |
| every word is the one this gate knows, in 92 lines: without a script, with the figures of a test answer, and when nobody answers | a sentence that needs the figure · nothing on who built the image · the file that monerod does not read · lsblk is not said · "publish port 18089" instead of 18080 · the Pi: no word that the hash has to be in the list · Umbrel is said to hide everything · "experimental" is gone from Tor · Tor hides that you run a node · Docker: leave the flag out to save room · no word that the folder and file may be missing · the mockup’s promise on Tor · two sentences on the ports of Docker change places · a size that isn’t there · a restart without a stop · traffic as in the mockup, which nobody has measured · a sentence that only the live page says |
| the blocks of each full year are there with what happened in it, and the running one waits | each year one block more · what happened stands one floor too low |
| no figure stands there but those of the build’s own copy | the newest block of the still where none has come |
| they stand while it is on its way, and answer once it is there | the sections change with the buttons over them |
| if it never comes they stay, with every way open | nothing is kept |
| 8 figures at 4,220,283 blocks | the app shows the version of Monero |
| and no broken word round them | a field that isn’t there |
| 15 years, those worked out say “about”, and each stands above the one before or is not in the picture | what happened stands one floor too low · worked-out years stand without "about", as if read · a year that began after the still stands in its middle |
| nothing but a version gets into a command | any text of the feed gets into the commands · the guard lets a tail through |
| a pruned node is named only for a drive on which it fits | "a pruned node does" on a drive that is too small for it, too · a pruned node judged against another drive |
| a silent feed leaves an em-dash for each that the copy hasn’t either | the newest block of the still where none has come |
| and no broken word, and nothing thrown | a size that isn’t there |
| and the commands wait for the reader’s own words | a version typed into the command |
| without a node, the size is that of the notes, with its month | the notes’ size said to be the node’s |
| two more years are two more floors, each above the one before | the floors are those of the still |
| and the old floors make room for them | the camera stays where it is |
| the drive has as many grains as the chain has gigabytes | one grain too many |
| and says so to those who don’t see it | the picture’s label without the state |
| three states of the tower, each read out, one at a time, and only the first sync is a model | the pruned node is a model too · both messages stand there with a script too |
| and a picture that rests says so | a picture that rests keeps silent about it |
| the button leads down to the ways, and the site’s header stays where it is | the button leads nowhere · the hidden messages stretch the site’s frame |
| five ways, one at a time | two ways at once |
| each command is copied as it is shown, with the newest version in its place | the copy keeps the placeholder · the start line from source keeps VERSION |
| four drives against the full chain | too small says something else |
| and against a pruned one, in words that are read out | no word on the pruned node · a pruned node is said to check less |
| where copying is refused, the command is selected instead | nothing is selected |
| and nothing broke on the way | a button that throws |
| the buttons over the picture stand on the first screen of a window 800 px high | the buttons stand where the mockup has them, at every height |
| and each year has a ground of its own, because blocks on their way in fly past behind it | the years have no ground · the ground of the years is thin |
| 1280 × 800 and 1000 × 1300 px: thirteen years beside the tower, and no pane lies on one | a year without a place stands in the middle of a tall window · the pane "Newest block" stays on the right at any width · the places in the tall still have the name of the frame’s text colour (page) · the places in the tall still have the name of the frame’s text colour (stylesheet) |
| and each stands in the same place without a script | without a script the years hang from the window and not from the stage |
| an address that names a way opens it and leads there, on a slow computer too | an address that names a way opens it and stays at the top |
| a pruned node whose picture moves says what stays bright, and not that it stands still | a moving picture of the pruned node says it stands still |
| the first sync counts up to the newest block, and says which year it is in | the first sync counts down · the first sync always says 2022 |
| and says that it is a model | the model calls itself live |
| a way and its command answer to a finger | a line break goes along |
| and so do the drives | Pruned changes nothing |
| nothing to hit is too small for one | small buttons on a phone |
| none of those that nobody has measured, or that are wrong | a time nobody measured · traffic as in the mockup, which nobody has measured |
| no text is under 12 px at 1,440 px either | the years in 11 px |
| 390, 768 and 1440 px: what is read stays where it is when the page above it grows | the page takes itself out of the browser’s hold on what is read |

**`verify-mine`**

| Assertion | Planted fault |
|---|---|
| all 13 commands are the ones this gate knows, byte for byte | one peer more · a phone fetches with a tool that does not check |
| no command opens a port to the world | the node may ask the router |
| none runs as root without need | sudo before make |
| none fetches a program without the one that checks it | the phone’s miner loses its check · a phone fetches with a tool that does not check |
| and each word that is the reader’s own is marked as one | the home address is not marked |
| all 20 fixed facts have the words, the day and the source this gate knows | the reviews in another month · the first sync of P2Pool takes an hour · the first sync of the node takes a few hours · the fact on the Mac files links the source |
| four processors are as fast as in RandomX’s table | a processor a little faster |
| the time to a block is right to a tenth, for four processors and two network rates | a year of 365 days |
| and stays a sentence for a network of any size | a network of less than one computer |
| one title, and every pin, system, line and paragraph stands there | the systems hide without a script too |
| and what each of the two modes would say | the two sentences for readers without a script are gone |
| 16 lines of four systems, each from the list, in its terminal and its place | the miner of Linux on Windows · Linux starts the miner before P2Pool · macOS: the miner before P2Pool |
| and what the reader puts his own word for is marked in it | no word of a command is marked |
| 17 links leave the site, and each goes where its name says | the XMRig download leads to a foreign host · the fact on the Mac files links the source |
| every word is the one this gate knows, in 125 lines: without a script, with the figures of a test answer, and when nobody answers | the Docker sentence publishes a port to the world · no word on the week · the first sync of P2Pool takes an hour · cmd is not said · "open port 18081", the node’s RPC, instead of 18080 · the address in XMRig is said to be paid · Android builds without waiting for a good signature · Windows: nothing about comparing the hash · an address that starts with 8, which P2Pool refuses · the pool is free of charge · no word on an account with few rights, nor on Tor · all three as administrator, always · the pool is said to keep the coins safe · the two options for Docker change places · "Nothing here opens your router" is gone · the fees of the pool and of P2Pool change places · no word that a pruned node will do · macOS: open a blocked program whatever its hash says · the first sync of the node takes a few hours · Windows: choose Cancel at the firewall · macOS: the files for Apple and Intel change places · Windows: as administrator before the hash is compared · no word on whether mining is allowed · a sentence that only the live page says |
| 20 facts, and each links its source | the donation loses its source · the fact on the Mac files links the source |
| the warning that an address is public stands before the first line that asks for one | the warning goes from its place … · … to the end of the page |
| and the page has no field to put one in | a field for the address |
| each link inside the site has its name and its place, and the page behind it is there | a link to a page that isn’t there · "Will it fit" leads to the mempool · Legality leads to a page that isn’t there · page and list name an address that the site doesn’t have · the same, in the list of the gate |
| no text is under 12 px | the tabs’ second line in 11 px |
| no figure stands there but those of the build’s own copy | the mockup’s network where none has come |
| they stand while it is on its way, and answer once it is there | the sections change with the button over them |
| if it never comes they stay, with every system open | nothing is kept |
| 8 figures at 13.33 GH/s | XMRig shows the version of P2Pool · the size of the chain is that of the mockup · the chain in GiB |
| four processors, each as by hand, and read out | the figures of before are read out · the earnings lose "on average" where they are read out |
| and no broken word round them | a figure that isn’t there |
| the network’s is the only speed in the text: how fast a computer is, the table says | a computer’s own speed · a phone’s own speed, in the Android panel |
| a silent feed leaves an em-dash for each that the copy hasn’t either | the mockup’s network where none has come |
| without a price only the dollars are missing | a price where none has come |
| without the blocks only what a day earns | a reward where no block has come |
| without the network nothing is worked out from the rest | the mockup’s network where none has come |
| 7843 and 26144 grains for two processors at 13.33 GH/s | one grain too few |
| none without the network, and the picture’s label says so | the picture’s label without the feed |
| and a processor picked meanwhile is read out without a figure | the dash is read out |
| which is gone as soon as the figures have come | what was read out stays when the figures come · the readout goes only when the price changes |
| light mode and back, each read out and alone in its pane, and the picture is a model | an eighth becomes a quarter · the picture’s chip Model says Live · both modes stand in the pane with a script too |
| the button leads down to the warning, with the four systems right below, and the site’s header stays where it is | the button leads nowhere · the button leads past the warning · the button leads to the three ways |
| four systems, one at a time | two systems at once |
| each line is copied as it is shown | a line break goes along |
| where copying is refused, the line is selected instead | nothing is selected |
| the buttons over the picture stand on the first screen of a window 800 px high | the buttons stand where the mockup has them, at every height |
| the mode, the way to the warning, a processor, a system and its line answer to a finger | the mode does not change on a phone · the button leads past the warning |
| nothing to hit is too small for one | small buttons on a phone |
| none of those that are wrong, or that promise something | the page says what you earn · the page promises the future of RandomX · a share of the network without a number · the pool’s share of the network |

### Verify skill

By hand in a browser, in Classic, with the live answers of 26 December 2026 and with a silent feed.

**`/operate/node`**
- From another page through the palette ("run a node", Enter): the page opens at its top, and the focus is on `main`.
- "Pick a way in" leads to the five ways, and Back works. `/operate/node#pi` and `#source`, typed as an address, open that way and lead to it.
- 1,760 px, live: newest block 3,836,621, thirteen floors with their years, all three buttons of the dock. The first sync builds the tower, counts, and begins again.
- 1,760 px, silent: "—" for each figure, "The size of the chain hasn't come through.", and the commands wait with `VERSION`.
- 1,440 px: all five ways, both kinds of node and all four drives. Copying puts the bare command on the clipboard, with 0.18.5.5 in the lines from source, and `/YOUR_DRIVE` in the start line of the Pi.
- A window 800 px high: the row of buttons ends 36 px over the lower edge, above the site's bar. At 720 px one has to scroll 44 px for it, because the frame gives a stage at least 760.
- With reduced motion: a pruned node and the first sync say "The picture stands still."
- The window made narrow (390 px) while the page loads: nothing stands past the edge, and made wide again everything is back.
- 390 px, silent, by touch: "Pruned node" and a way answer. The console says nothing in any of these.
- After the second review, with a moving picture: at 1,280 by 800 px the pane "Newest block" stands on the left of the tower, at 1,000 by 1,300, 1,440 by 900 and 1,760 by 900 on the right, and no year lies under it. "Pruned node" says "They stay bright." Silent and without a script, at 1,280 px, everything has the same place.
- After L2's six points, at 1,440 and 390 px: the way of the Raspberry Pi, with each of its five lines copied, and `What it asks for` in three columns and in two. Nothing stands past the edge, and the console says nothing.

**`/operate/mine`**
- From another page through the palette ("mine monero", Enter): the page opens at its top, and the focus is on `main`.
- 1,760 px, live, for the four processors: 1,178,000 of them, 4.5 years, 0.00037 XMR, $0.15 · 1,658,000, 6.3 years, 0.00026 XMR, $0.11 · 3,999,000, 15.2 years, 0.00011 XMR, $0.04 · 13,329,000, 50.7 years, 0.000033 XMR, $0.01. The disc grows and shrinks with them.
- Light mode: the pin says 256 MiB and why, and the picture follows.
- "Start mining" leads to the warning. It stands whole on the screen, and "Start on what you have" below it. "Will it fit on your drive?" leads to Node, and Back returns to the same place. The systems have three, five, three and five lines, one system at a time. `/operate/mine#macos`, typed as an address, opens macOS. The link to the Mempool page works.
- 1,760 px, silent: "—" for each figure, the disc shows "you" alone, and what is read out says "How large the network is hasn't come through." As soon as the feed answers, the figures stand there, that sentence is gone, and the size of the chain (311 GB) appears beside "Your node comes first".
- 1,440 px: copying the P2Pool line of Windows gives the line with `YOUR_WALLET_ADDRESS` in it.
- The window made narrow while the page loads: nothing stands past the edge.
- 390 px, silent, by touch: Light mode and Android answer. The console says nothing in any of these.
- After the second review, at 1,440 px live, at 1,760 and 390 px silent: "Your node comes first" says what to add for a pruned node, with the size of the chain only where one has come, and macOS what to do with a blocked program. Nothing stands past the edge.
- After L2's six points, at 1,440 by mouse and 390 px by touch: the sentence on the law, whose link opens Legality, and Back, the row of systems, Windows, and macOS with its P2Pool line copied. Nothing stands past the edge, and the console says nothing.

UNVERIFIED: The release pages of P2Pool and XMRig answer 403 from here. That P2Pool has two files for the Mac was read by L2, and what its release scripts make agrees. P2Pool and XMRig were not run here. Their options were read in their own notes and in P2Pool's source. The check of the Docker image was not run, because its host is closed here; its form was read in the notes of cosign. The Umbrel app was not installed. That P2Pool works with a pruned node was read on its own page. The steps for a program that macOS blocks were read in Apple's guide, and nobody tried them on a Mac. What did run here: the lines of the Pi for fetching and unpacking, twice, with a newer stand-in release the second time, `monerod` with the lines of the Pi and of P2Pool, its configuration file, Tor with the two lines, i2pd's port, `get_info` through `jq`, the check of the hashes with a right file, a foreign file and a line added below the signature, and the signature of Monero 0.18.5.5.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
