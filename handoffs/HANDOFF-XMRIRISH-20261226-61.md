---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-61
branch: claude/loving-feynman-7rzi0l
base: v7
status: done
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

- [x] `verify-stage` is green for `superstress`, `peers`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] No figure of the test network stands on the page without its name beside it. With the test network silent the page says so and shows none.
- [x] Another version in the facts changes the app's card and its place in the rack, and a version that is missing is an em-dash.
- [x] Each of the nine lights can be picked in the picture and in the list, by pointer, touch and keyboard, and both show the same one.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/operate/superstress`, `/operate/superstress` with the test network silent, and `/operate/peers`, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-superstress`, `verify-explorer`, `verify-peers`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Both pages stand as approved, on the ground of -54, with `v7` at `430d9ee` (#288) and `main` at `a451c2d` (#286) in the branch. The answers of Aqua and L2 are built in (DECISIONS 14 to 16). L2 may want to look first at DECISIONS 2 and 4 and at NOTES 1, 2 and 16.
MODEL: the lead on the session's configured model, which wrote the code, the gates and this report. `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The MODEL line of each return agreed with its pin. No writing worker, no fallback. Five reading agents on the session's model went through the old pages and the old gates; they changed nothing.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 14 boxes, 1 open: it asks for a draft that is green in CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Three boxes need a word:
- **Box 9, the diff against `v7`.** It names five files more than YOURS, all of #286, which came with the merge of `main` that section 4 asks for: `api/nodes.js`, its test, `siteVersion.ts`, the handoff of -80 and the LOG. Against the pure merge of `v7` and `main` the branch changes 39 files and this handoff, all inside YOURS.
- **Box 10, the commands of section 6.** All exit 0 on `9b66bad`, run here in CI's Chromium 148 with CI's set of fonts. `verify-coldboot-live` was run beside them, because the branch has new gate files.
- **Box 12, the reviews.** The second round of `director-quality` ended with a finding of Medium, in a gate. It is repaired and seen to fail on both of its faults, and no reviewer has looked at that repair. Two things came after both rounds: the sentence on Superbrain, for which L2 asked for no new one, and the four lines of `superstress/page.css` that keep the page still when the web fonts come, which `verify-stage` holds.
REVIEW: both in a fresh context, neither wrote any of it.
- `director-quality` · round 1 on `e387e1e` · FAIL · Medium 4, Low 8. It read every fact against its source and the list of D against the old pages, and planted 11 faults of its own, of which 4 stayed green. All four Medium ones reproduced and repaired: the link of "what each app is and needs" led to the front page of the store, which says the opposite for Superstress, and no gate looked at where a fixed fact leads · the sentence on what is tested had one of its two sources · Privacy Gateway's card said "None of them asks for an account" and not that the card asks for a name · five lines of the list of D were untrue. Of the Low ones, two were wrong sentences in rare states, which section 5 does not allow, and two were gaps in this report: those four are repaired, too. The others are in DECISION 8 and in NOTES 6 and 13.
- `design-reviewer` · round 1 on `e387e1e` · REQUEST CHANGES · Medium 4, Low 7. It held every section and state beside the mockup, still and moving, in Classic, with a look at Indigo and Phosphor, and used both pages by keyboard, by touch and without a script. At 1,440 by 900 px both "look and move like the mockup". All four Medium ones reproduced and repaired: without a script the five names under the picture and "Copy" took the focus and did nothing · in windows of 4 to 3 the name XMRHUB lay on the sentence under the headline · above 1,280 px a window that is not wide cut off "Privacy Gateway" · on a phone the wind tunnel drew three of its twelve blocks. The Low ones are in NOTES 9 and 13 and among the differences from the mockup.
- `design-reviewer` · round 2 on `f4f1e14` · APPROVE · Low 3. All four Medium findings are closed: tried still and moving in ten windows, after a change of the window's size, by keyboard, by touch and without a script. Its Low findings, and one more that it saw beside them, are in NOTE 13.
- `director-quality` · round 2 on `f4f1e14` · FAIL · Medium 1, Low 1. The four repairs of round 1 hold, and it found no harm on either page, with 16 faults of its own and the names on Peers in 39 more windows. The Medium finding stood in a gate: `verify-explorer` said "all twelve blocks are drawn" and counted the numbers under them, so it was green over an empty drawing, too. Reproduced and repaired in the way it had tried out: a block counts when the lowest row of its grains stands over its number. An empty drawing and one with three blocks now turn the gate red at 1,440 and at 390 px, and so does every other fault on its list. The other assertions of the five gates were looked through for the same mistake, and none has it. This was the last round, so no reviewer has seen the repair itself; both pages are as they were judged. The Low finding is the wording of NOTE 13, and it is corrected.
SCENARIO-STATUS: none, normal mode
LOOP LOG: - Gate round 1 of 2 · FAIL · Medium 4, Low 8 · `superstress/facts.ts`: a-link-that-says-the-opposite; `superstress/page.tsx`: half-a-sentence-without-its-source; `peers/facts.ts`: no-account-yet-a-name; the list of D: five-lines-untrue.
- Design round 1 of 2 · REQUEST CHANGES · Medium 4, Low 7 · `superstress/page.tsx`: dead-controls-without-a-script; `peers/page.css`: a-name-on-the-sentence; `peers/page.css`: a-name-cut-at-the-edge; `superstress/Tunnel.tsx`: three-blocks-of-twelve.
- Design round 2 of 2 · APPROVE · Low 3 · `peers/page.css`: name-over-headline; `superstress/page.css`: hand-cursor-on-words; `peers/facts.ts`: which-card.
- Gate round 2 of 2 · FAIL · Medium 1, Low 1 · `verify-explorer.mjs`: green-when-its-subject-is-absent; NOTE 13: says-less-than-is-there. Both repaired after it, and no fingerprint of round 1 came back.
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

1. **The base is `2903663f`,** the head of -54's branch on 26 Dec 2026, because -54 was not in `v7` then. Its later heads came in by merges, and at the end `v7` with -54 (`430d9ee`, #288) and then `main` with #286 (`a451c2d`), each with `--no-ff`. Nothing clashed. `src/stage` did not change after the stills were taken.
2. **Superstress needs no other app.** Its manifest names no dependency, because it brings its own node. The mockup says "The one app all five need", "All five need it" and "Needs Monero" on its card, and the old page had the same mistake. The page says four now.
3. **MoneroSpace, confirmed by L2 on 27 Dec 2026.** Part E wants its §5 as strict as it is, and the approved card differs from what §5 held: it says "Why it matters" and has no note on an open question. The page follows the approved card, but for the sentence on its look, which is left out. §5 is a closed list now: everything that its card and its pin may say stands there word by word, and any other sentence that names it is red.
4. **"No public address" is said of Superstress** and not of the test chain, as the mockup has it. The test network is the developers' own and has public nodes: the app itself is set to three of them. The reason beside it is the mockup's, and it leads to the store's own text.
5. **What is tested** is the sentence of the daily facts, whole, with all its links. The mockup had shortened it by hand. The day beside "No date set" is the day of the daily check.
6. **The wind tunnel** draws its twelve blocks at every width. In a card narrower than 860 px the drawing is pushed sideways, by touch or with the arrow keys, where the mockup pushes the whole card. The words at its two lines stay on the screen. A sentence under it names the two figures that its last read-out rests on, each with its note and its link.
7. **Peers: what a day says.** The mockup dates the pictures in the head, 18 August 2026 for all of them. Two are artwork and one is new. So each picture says itself what it is and from which day, on the card and in the panel. The day beside a link is the day on which our words were read there.
8. **Peers: four texts differ from the mockup's after a look at the sites on 26 Dec 2026. Confirmed by L2 on 27 Dec 2026.** kyc.rip: the mockup describes a guide to buying from person to person, and to what the big on-ramps record. The site has neither any more. It compares the swaps of many services without an account and grades each, with privacy tools of its own beside that, and this is what the card says now. Its label stays "No-KYC resources". Privacy Gateway: "None of them asks for an account" is true by its own words, but its card asks for a name and an email address, and the card on our page says so now. XMRHUB: "hand-kept" went, because the site does not say so and takes requests for entries. Monerica: it says that some of its links may pay it, and not which ones.
9. **Peers: the list picks, too.** Section 5 asks for it, and the mockup's cards have no control for it. Each card has "Show this light", and the picked card has an outline. The lamp in the picture can be picked as well as its name.
10. **Peers: a name is a link to its card,** and "Show this light" a link to its name. With a script both open the panel. So the page answers without a script, too, and nothing on it is hidden there.
11. **Peers: a soft dark lies behind the nine names and the sentence under the headline.** Beams pass behind them, and on a phone the moon stands there. With the mockup's shadow alone the faintest name fell to 1.7 to 1. Now it has 7.0 at 1,440 px, the lowest of 48 moments.
12. **Peers in windows that are not wide,** from 901 px on: nine names have no room side by side. Up to 1,280 px XMRHUB and xmr.club stand higher. There, and in every window less wide than 10 to 7, Privacy Gateway stands higher, too, and to the left of its line. The sentence under the headline is a little narrower up to 1,080 px and in those windows. No name leaves the picture at any size.
13. **Without a script** both pages say every word. On Superstress the slider and its drawing are gone then, because they would do nothing, and the figures stand for the storm that is written beside them. The five names under the picture and "Copy" are words that take no focus, and one click on the command picks all of it.
14. **Ruled by Aqua on 26 Dec 2026: the page says whom Superbrain mines for.** The sentence stands under "Points a miner at Superbrain", in the ruling's words. Its link leads to the two lines of the store's file for Superbrain that say so, at the commit that the ruling names. The day beside it is 27 Dec 2026: on that day the store had nothing newer, and the script that starts the app does the same. Two gates hold the sentence and the link.
15. **Ruled by L2 on 27 Dec 2026, after -54 had come into `v7`.** DECISIONS 3 and 8 stand, with the four texts on Peers. The old rule for figures of the test chain goes, and the name of the network beside the one figure is enough: the rule stood on the old page alone, so nothing had to change. What this answer changes needs no new round of review, the gates and one look of the lead at 390 and 1,440 px are enough. The limits: if the row `/monero` of `verify-bundle` turns red only because there are more folders, it goes to `117_000` (it did not turn red) · once the draft is green it stays as it is, unless GitHub says that it clashes.
16. **Ruled by L2 on 27 Dec 2026: `v7` stands still for this branch at `430d9ee`** (#288). No later state of `v7` or `main` is merged, and section 6 is not run again because one of them moved. This takes the place of the line in section 4 that asks for it. CI judges the branch merged with the newest `v7`, and L2 tests the merged tree. The limit: once the draft is green it stays as it is.
LEDGER-LINE: none proposed
INFERRED: 0 of 9 corrected by L2 so far; the brief leaves these open.
- "Its place in the rack" is the card at the picture that follows the picked app, with its line to the unit. The picture itself shows no version.
- "The test network silent" is the part `protocols` silent, or without FCMP++, or without one of the two figures. Each was tried.
- "Picked in the list" is the control on the card.
- "By touch" was tried on a phone, where the names stand under the picture, and on a tablet, where they stand in it.
- XMRHUB's new picture has no day of its own. Its chart ends at about 12:55, and it came with a commit of 26 Dec 2026, so the page says 26 Dec 2026.
- "The links are today's" means all links of the old window of each project, and not only the one on the old card.
- A fixed fact's day is the day on which we read the source, and not the day on which something happened there.
- "What the new ones do not say" leaves out names of buttons, heads and the path at the top.
- "The first load" is what `verify-bundle` counts: scripts alone, gzip.
SCOPE SWEEP: 39 files beside this one, all inside YOURS: 15 in `app/src/v7/superstress`, 18 in `app/src/v7/peers`, the three gates of part F, two new ones named `verify-p-superstress` and `verify-p-peers`, and the mockup's `img/peer-xmrhub.webp`. No shared gate was touched. Five files more came from `main` with #286 and are not this branch's work.
DISCLOSED:
- **The branch was pushed several times before the gates were through,** as a backup, without a pull request.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Faults of mine that the gates of -54 found, and that are repaired:** 28 lines of Peers and the word "Copy" were missing without a script. `verify-contrast` found the names in the harbour, and on a phone the sentence under the headline, fainter than 4.5 to 1.
- **Faults of mine that my own checks found, and that are repaired:** on a phone an address like `?p=monerica` opened its panel below the screen; a link within the page moved the whole site by up to 61 px, because lines for screen readers stretched its shell; XMRHUB's name lay under a neighbour's line in a window of 1,000 by 1,300 px.
- **A fault of mine that only CI's set of fonts shows, found before the draft and repaired:** on a phone everything under the sentence of Superstress jumped up by one line when the web fonts came (0.0174, and `verify-stage` allows 0.005). The sentence keeps room for its fourth line now, and the free space above the names gives it, so everything ends where it stood before.
- **Aqua allowed five more hosts for this environment on 26 Dec 2026:** `xmrhub.io`, `monerica.com`, `xmr.club`, `kyc.rip` and `privacygateway.io`, to read what the cards say of them. They can go out again. Privacy Gateway refused an automated browser, so it was read from the one document that it served.
- **Three public repositories were read in copies outside the repo,** at the commits that the page links to or names: the store, SuperAtomic's source and the node app. For Cake Wallet its two public repositories.
- **Not read again:** Kathie's page on XMR Bazaar, whose card carries 23 Aug 2026.
- **Chromium 148.0.7778.96** was downloaded into the scratch folder, because the container's own browser is another one than CI's. Nothing was installed in the repo.
- **The history of the session was summarized several times.** The handoff was read again after each.
PR: #303, a draft into `v7`
LOG-LINE:
- XMRIRISH-20261226-61 · done · v7 — #303 Superstress and Peers as approved: five apps in a rack over a test chain, with what is tested and its figures from the daily facts and a wind tunnel that says MODEL; nine lights round a harbour that can be picked in the picture and in the list; every fixed fact with its link and its day, and both pages whole without a script
NOTES: for L2 and the next handoffs
L2 has answered NOTES 3 to 7, 9, 11, 12 and 14 on 27 Dec 2026: they are on its list or stay as they are. The new wind tunnel among the simulators takes the size from the same daily facts (NOTE 5), and the menu has other words with #289 (NOTE 7).
1. **SuperAtomic pays its makers, too, and the page does not say so.** By the store's own text "the 1% maker dev tip is baked into the swap pricing floor and shown in the dashboard". The ruling names Superbrain alone (DECISION 14).
2. **The versions are dashes until the daily facts have the part `versions`.** The page asks it for `monero-node`, `superbrain`, `superpay`, `monerospace`, `superstress` and `superatomic`. The server's rules for the part have come with #284, and allow these six.
3. **The old rule for figures of the test chain goes** (DECISION 15). It asked for a banner, a colour and a badge of their own (line 26 of the list below), stood on the old page alone, and goes with it.
4. **`/about/sources` explains confirmations one short:** "the chain tip minus a block's height". `/live/mempool` counts one more, and right.
5. **The same block takes two times on this site.** `/learn/sim?p=stressnet` counts with 3.5 kB and 35 ms and gets 7.1 s. This page counts with the daily facts, 7.6 kB and 37 ms, and gets 3.4 s. That is for whoever builds the simulators.
6. **"We vouch for all of them"** on Peers stands beside "Mention is not endorsement" on `/about/terms`. Two things that the sites themselves say, and the cards do not: xmr.club, which grades kyc.rip, is kept by the person who runs kyc.rip · XMRHUB has games for money since its relaunch. "The original directory.", the mockup's line on Monerica, stands there without a source.
7. **The menu still says "Beta-chain explorer · simulated"** for `#explorer`, which is the wind tunnel now (`nav/ia.ts`, OUT here).
8. **The picture on Superstress has a cable from the node to all five apps,** also to the one that has its own. The scene was ported one to one.
9. **For the ground, solved in the folders:** the router does not follow a `#place` when a link comes from another page, so each page has to · a line for screen readers can stretch the site's shell, so a page needs `position: relative` · `useDrawing` makes a new canvas for each value, so the tunnel has its own · `verify-stage` looks at one moment, so a page whose lights sweep behind its words needs room above 4.5 · `verify-contrast` does not count a shadow, so a halo has to be a ground of its own · the line that names the silent feeds lies over the first lines of every page with a stage: on a phone it covers the first line of the headline, on `gap`, too, and the page cannot make room for it without a jump · with reduced motion the still keeps what it shows, whatever is picked: the card and the button change, the lit unit and the beams do not · in a 4 to 3 window the still stands about 65 px higher than the moving picture, and at 1,760 by 990 px it cuts off the moon and the node · `verify-origins` asks port 4173 and no other, and takes a page that never came for one that asks for nothing. Only its part on `/monero/thesis` notices, and that part goes when the page gets its folder.
10. **`verify-contrast` and `verify-hydrate` see Superstress with dashes for versions,** until their fixtures have the part. `verify-p-superstress` sees it with both.
11. **The approved panel on Peers covers the lights at the right edge** (Monerica, Privacy Gateway, Kathie) while it is open. Escape or Close uncovers them, and the list under the picture has all nine.
12. **Pictures of the mockup:** kyc.rip has another look today than in its picture of 18 Aug 2026; XMRHUB writes itself "XMR Hub"; Cake Wallet's has lost its transparent ground and shows black with specks round the phones; Kathie's has a dark line at its upper edge; the five of the apps are 780 by 930 px, of which only the middle is seen.
13. **Low, not repaired:** `verify-superstress` §5 does not read a hidden hint or a text from the stylesheet on MoneroSpace's card · no gate would see one project's words on another's card · the note in `verify-superstress` on the manifests names the day of the store's last commit, 5 Dec 2026, and the page the day of reading · on Peers a thin line touches the last letters of a neighbour's name in some windows below 960 px and in tall ones, for a part of the camera's drift also at 1,366 by 768 and 1,536 by 864, as in the mockup, and while the still stands XMRHUB's line passes through the headline or the sentence in windows of 901 to about 950 px, and through the sentence in one that is nearly a square · at 1,024 by 768 px a click in the middle of Privacy Gateway's lamp picks Kathie, whose name lies over it, while its own name picks it · at 1,366 by 768 px the last letters of "Directory and swap" under XMRHUB answer to kyc.rip for some seconds of the camera's swing, and no word lies on another there · the site's bar for missing data covers 10 px of the open panel's picture · a screen reader hears "Navigated to operate peers" at each pick, as before · from the design review: the ground of a picture's caption lets the picture through a little; "A day beside a link: when we read it there" asks to be read twice; a row of links can break within a name, "37 / ms" under the tunnel, too; Space on a name scrolls the page, because the name is a link, and Enter picks it; a clipboard that says no gives only "Refused"; without a script the pointer is still a hand over the five names under the picture; "The card asks for a name" on Privacy Gateway's card means its prepaid card, and stands on a page made of cards.
14. **The model lets the median grow to 510 kB at most,** 1.7 times the long-term one. The page does not say so.
15. **`src/App.tsx` still loads the chunk of the old explorer** when somebody asks for it. It goes with the old pages (-69).
16. **Two links of one site are told apart by their number alone.** The sentence on what is tested has `github.com` and `github.com #11440` today. Should the facts bring two addresses without a number, both would be called `github.com`, as on the protocol pages. The rule that L2 set for those would do here, too.
17. **The cloud container has Inter installed, and CI has not.** Inter is nearly as wide as Geist, so a page that moves when its fonts come can be green in the container and red in CI. DejaVu Sans, which CI falls back to, takes one line more here and there. A set of fonts like CI's (`FONTCONFIG_FILE`, without `fonts-inter`, `fonts-jetbrains-mono`, `fonts-crosextra-carlito`, `fonts-crosextra-caladea` and `fonts-opensymbol`) shows it before the push.

Base commit: `2903663fb3df9b7767c784abdd871e84dd9dc36f`, the head of -54's branch, because -54 was not in `v7` on 26 Dec 2026. The last merges: `430d9ee` of `v7` (#288), which is the base of the draft (DECISION 16), and `a451c2d` of `main` (#286).

**EVERY LIVE FIGURE WITH ITS FEED.** All of them stand on Superstress. The browser asks `/api/feeds?src=upgrade&part=…`, and the build's own copy stands there first. Peers has none: the mockup shows no pulse of a repository.

| On the page | Feed | Silent |
|---|---|---|
| Version of each of the five apps, on its card and on the card at the rack | `useStanding("versions")` | — |
| Version of Monero Node, at the picture | `useStanding("versions")`, `monero-node` | — |
| "Versions from the daily check of …" | `useCheckedAt("versions")` | "The daily facts name no version of these five right now" |
| What is tested here, with its two links | `useStanding("protocols")`, `fcmp`, `now` | the page says so |
| Size of a transaction, 7.6 kB, with its note and link | the same, figure `size` | the page says so, and names no figure |
| Time to verify it, 37 ms, with its note and link | the same, figure `verify` | the page says so, and names no figure |
| "Time to check it", 3.4 s of 120 | those two through the model | — |
| "No date set", with its link | `useStanding("fork")` | cannot be silent, the server's check wants it |
| "From the daily check of …" | `useCheckedAt("fork")` | the same |

The other four read-outs of the wind tunnel (next block, cost to the miner, fees, left waiting) come from the model alone, and its heading says "Model, nothing here was measured".

**THE FIXED FACTS,** each with its link and its day on the page. Superstress has 5: what each app is and needs (the store's own table, 26 Dec 2026) · whom Superbrain mines for, and the 1% (the store's own notes, 27 Dec 2026) · who makes the node app (its repository, 26 Dec 2026) · the licence of SuperAtomic's engine (its source, 26 Dec 2026) · that Superstress is a stack of its own behind Tor (the store's text, 26 Dec 2026). Peers has 8, one for each project that can be read somewhere: seven of 26 Dec 2026, and Kathie of 23 Aug 2026. No fact had to be left out for want of a source.

**FIRST LOAD,** gzip, as `verify-bundle` counts it, and the sizes:

| | before | after | at most | scene, gzip | still, wide and tall |
|---|---|---|---|---|---|
| `/operate/superstress` | 110,607 | 107,443 | 110,000 | 3,592 | 89,338 and 44,868 |
| `/operate/peers` | 106,910 | 101,321 | 106,200 | 3,236 | 87,996 and 42,572 |

**WHERE THE PAGES DIFFER FROM THE MOCKUP, AND WHY**

*Both*
- The path above the headline, the foot and the door to the next page are not there. They come with -55.
- The links and days of the fixed facts stand beside the words (part C).
- The widths of the headlines are given in em and not in ch, so that a line breaks at the same word before the font is there.

*Superstress*
- "each fed by a node of your own" for "all fed by your own node", "The node four of them read" for "The one app all five need", "Four of the five read it, and Superstress brings its own." for "All five need it.", "Needs no other app" for "Needs Monero" on its card (DECISION 2).
- MoneroSpace's card has one sentence less, the one on its look (part E).
- Beside the miner's command stands one sentence more, on whose wallet a fresh Superbrain fills (DECISION 14).
- The six versions are dashes today, and the line above the cards says why. "Versions from the store's own files" is "What each app is and needs: the store's own table" under the cards, because the versions do not come from there. The link to the store itself stands in the last step of the installation.
- "What is tested here" has the whole sentence of the facts in place of "Beta 3.1, on the old curves".
- "Superstress has no public address" for "The test chain has no public address" (DECISION 4).
- "by deverickapollo and CryptoGrampy" for "by deverickapollo". The app's own README names both. The version beside it is gone from the fixed line, because it is live.
- On a narrow screen the drawing of the tunnel is pushed sideways and not the whole card, and the words at its two lines stand over it. A sentence under it names its two figures (DECISION 6).
- On a phone the five names under the picture stand in two rows, where the mockup cuts off the last of them. The sentence under the headline keeps room for a fourth line, so that nothing moves when the web fonts come.

*Peers*
- XMRHUB's address, label and picture (part E).
- Four texts, on kyc.rip, XMRHUB, Monerica and Privacy Gateway (DECISION 8).
- "The pictures are copies" for "The pictures are captures", and what each is, with its day, stands on it.
- The further links of the old page stand on the cards: six X accounts, Kathie's page for tips, the five apps on this site, and Cake Wallet's source, second app, manual and build for Monero alone.
- "Show this light" on each card, the outline of the picked card, and the lamp that can be picked.
- The picked light stands in the address (`?p=`), as on the old page. The panel takes the focus and gives it back, and Escape closes it.
- The soft dark behind the names and the sentence, and the places of the names in windows that are not wide (DECISIONS 11 and 12).
- No `pow()` of a number below zero in the shader. The picture is the same.

**WHAT THE GATES LOST, WITH ITS SUBJECT.** No line of a shared gate was changed.

*`verify-superstress`,* 92 assertions before and 32 now. 25 stay, 30 live on in another form, here or in `verify-p-superstress`, one is new (DECISION 14), and 37 went with their subject: rows that open and close (8) · the maintainer's quotes, word for word (5) · whose ports the page names, and that they are settings (5) · the note on MoneroSpace's open question (4), whose place the closed list of §5 takes · the brief on Peers with the same five lines (2) · the table of the node app (2) and that I2P is only named as missing (1) · the two empty boxes (2) · the two technical reasons for no live panel (2) · the rule for test-chain data (2) · the pulse of the repository (2) · four links to other pages (1) · a second table of the apps in the source (1).

*`verify-explorer`,* 78 before and 27 now. 24 stay, 26 live on in another form, and 28 went: the banner that stays in sight, also on a phone, and its words (12) · the simulated payments and their ids (4) · the colour of its own (3) · confirmations of simulated blocks (3) · the row of links (3) · the four tiers of fees (2) · that "simulated" is said three times (1). In its place: `#explorer` and the old address lead to the wind tunnel, it says MODEL, nothing in it claims a live reading, and its figures and its picture follow the slider.

*`verify-peers`,* 73 before and 22 now, with 30 more in `verify-p-peers`. What went: the four steps to install the store, and the five apps by name (both in `verify-superstress` §2 and §4 now) · the pulse of the repository, live and silent, with last push and last issue as two readings · the window over the page, and that it has two columns only with a picture · that a card shows no picture · that a click anywhere on a card opens it · that "Links" stands only over links.

What nine shared gates leave to these: `verify-discrete` §3 to §5 (the window of a project) is in `verify-p-peers` §2 · `verify-mobile` §9 in `verify-peers` §6 · `verify-origins` in `verify-peers` §5 · `verify-palette` in `verify-p-peers` §3 · `verify-protocol` §5 to §8 in `verify-peers` §3 and §6 · `verify-contrast` §3 opens the nine panels through `opens.mjs` of the folder · `verify-nav` §3e and `verify-hydrate` (the way to `#explorer`) are in `verify-p-superstress` §8 · `verify-nojs` (the explorer without a script) in its §7.

**EACH ASSERTION WAS SEEN RED ONCE,** in Chromium, on a copy with one of these faults:

- `verify-superstress`, 32 of 32: its static file is gone · a card lacks what it needs, without scripts · the heading has another id · an app is spelled in another way · the lede counts six · the page opens with another app · every button up to the picked one is pressed · the card at the rack says why, too · a picture is missing · the pictures have a text that nobody sees · Superstress is said to need Monero · the first step says that all five read the node · the last step names another app · the node is not said to be on mainnet · the steps have no numbers · the steps begin with another one · the command has another port · the sentence on whose wallet it fills is gone, or leaves out the 1%, or no longer follows the line on Superbrain, or its link leads to the front page of the store · MoneroSpace's card has one sentence more · Superbrain has the words of MoneroSpace · another sentence speaks of MoneroSpace · the store's repository is not linked · the panel is only not there yet · the panel has no reason · a sentence promises an endpoint · the test chain is not marked · a port of the node stands on the page · the third way is I2P · a link leads to no place · the terminal is wider than a phone · a text is 10 px · something moves with reduced motion.
- `verify-explorer`, 27 of 27: `#explorer` is another section · the old address is no redirect · the page does not follow the hash itself · the mark says something else · the mark is not seen · a sentence claims to be a reading · the picture has another label · the page reads the main chain · something looks like a hash · a port of the test chain is named · a live view is promised · no block has a grain · only the first three blocks have grains · the blocks do not follow the storm · only as many blocks as fit on the screen · the words stand elsewhere than their lines · the word at the median does not follow · the words at the lines are lost on a phone · the slider ends at 90 · the model has another rule · a read-out has another name · nothing waits is not said · the storm is not said to be too much · the middle is not said to hold · the picture is painted once · the grains are laid by lot, in the source and in the build · reduced motion has other figures · something moves with reduced motion.
- `verify-p-superstress`, 40 of 40: only the first source of a sentence is shown · the version of the node counts for the five · seconds are taken for milliseconds · a fixed fact leads to another part of the file, or to the front page of the store · the page takes no answer · one figure keeps the mockup's value · the copy has another fork · the card in the rack has one version for all · both figures get the name of the network · the notes of the figures are lost · a figure without a note ends in a comma · a silent part is not said to be silent · silent versions are not said to be silent · figures that are missing are not said to be · a version that is missing is a question mark · a fixed fact is not on the page · a fixed fact was read tomorrow · a day is typed in another file · a link cannot be reached · a button does not show that it has the focus · the card at the rack is not read out · the figures are not read out · "Install them" leads to the tunnel · Copy takes the prompt along · two apps have one place in the rack · the card lies over the picture on a phone · a sentence is missing without scripts · without scripts the word "Copy" is lost · the names under the rack look like buttons without scripts, and "Copy" does · a button takes the focus without scripts · the slider stands there without scripts · the blocks cannot be pushed sideways · the box of the blocks has no name · it cannot take the focus · without scripts one click picks no command · a hidden line stretches the site's shell · the place moves when the script comes · a link within the page leaves no way back.
- `verify-peers`, 22 of 22: its static file is gone · a card lacks its text without a script · another heading · the picture says another kind · the lede counts eight · XMRHUB has its old address · a link takes the page along · the ninth says that it comes soon · xmr.club with a count · a picture comes from elsewhere · a picture has the box of another · a picture says nothing of itself · a capture is not called one · artwork with a day · an empty box promises a picture · XMRHUB has another picture · every panel shows one picture · a name is wider than a phone · a card is wider than a phone · small text in the panel alone · a control is too low · two columns everywhere · the heading pulses · a script asks elsewhere.
- `verify-p-peers`, 30 of 30: a day that is still to come · a year typed into the page · the lamp in the picture answers nothing · the control of a card is a bare link · neither the picture nor the list says which light is picked · the panel lies out of sight on a tablet · a phone does not go to the panel · Escape does nothing · the focus stays on the control · closing loses the focus · the list marks another card · no ring round what has the focus · "See all nine" leads nowhere · the shell can be scrolled by a link · an address takes the focus · on a phone an address leaves its panel below the screen · Back loses the place of the reader · an unknown address opens a light · a pick leaves no way back · the link to the apps leads elsewhere · one Escape closes both · the stylesheet puts a name elsewhere · every name at the same height · the sentence is as wide as on a wide screen · the outermost name to the right of its line · nothing holds a name on the stage · names too large for a wide screen · the scene does not hear of the light · a sentence only with a script · a hint that is hidden without a script · a panel in the static file · a name leads to another card · the card does not show that it was picked.

**THE WALKS** (`verify` skill), on `9b66bad`, the last commit that changes a page, in CI's Chromium 148 with CI's set of fonts. The local server answers 501 under `/api/`, so the facts are the build's copy, or a mock where it says so. The console showed nothing but those answers.

*`/operate/superstress`*
- 1,440 x 900, Classic, moving, by ⌘K "superstress" from `/learn`: each of the five names changes the card in the stage and the line to its unit. "Install them" leads to `#install`. "Copy" says "Copied", and the clipboard holds `xmrig -o umbrel.local:8888 -u "Rig Name" -p x`. Under the command stands whose wallet Superbrain fills, and its link opens the two lines of the store's file in a tab of its own. End on the slider: "More arrives than fits. The rest waits, and fees bid against each other.", next block 1.02 MB, all of the reward, 13.5 times the lowest fee, 1.44 MB left waiting, 5.0 s of 120. Back leads to where the reader was.
- 1,760 x 990, reduced motion, by the address with `#explorer`: the wind tunnel stands at the top of the window, and there is no canvas in the stage. Enter on SuperPay changes the card. Made 700 px wide while it is open: nothing past the edge.
- 390 x 844, by touch, moving, by the address: a tap on MoneroSpace changes the card, two swipes push the twelve blocks to the oldest one, and nothing reaches past the edge. With the web fonts late, and with none at all, the names, the button and the card stand at the same pixel as with them.

*`/operate/superstress` with the test network silent* (a later answer without `protocols`)
- 1,440 moving, 1,760 with reduced motion, 390 by touch: "What is tested here" is a dash with "The daily facts say nothing of it right now." No figure in kB, MB or ms stands outside the tunnel. In it "Time to check it" is a dash, with the reason under it, and the four other figures are there. "No date set" stays and carries the day of that answer.

*`/operate/peers`*
- 1,440 x 900, Classic, moving, by the menu from `/future`: a click on the name XMRHUB opens its panel with the focus on it and `?p=xmrhub`. A click on Cake Wallet's lamp changes to that one. Escape closes it, the address is clean, and the focus is on the name. "Show this light" on Monerica's card opens its panel in view. Its link opens the site in a tab of its own that knows nothing of ours. Back: no panel, and the reader is at the list again.
- 1,760 x 990, reduced motion, by `?p=mac`: the panel without a picture is open, and there is no canvas. Close, then Tab to Kathie and Enter: Kathie's light is picked. Made 700 px wide: nothing past the edge.
- 390 x 844, by touch, moving, by `?p=nonsense`: no panel, and the page is whole. A tap on "Show this light" on xmr.club's card brings the panel into view above the bar (14 to 453 of 844 px). Close: the address is clean, and nothing reaches past the edge.

*Before that, on the commits that led here:* both pages in Indigo and Phosphor at 390, 768, 1,024 and 1,440 px · without a script a name on Peers leads to its card and "Show this light" back to the name, and one click on Superstress picks the command · a picture that does not come leaves its words and its caption · Ctrl and click on a name opens `/operate/peers#monerica` in a tab of its own · a phone turned on its side · a window made narrow while the page loads.
*Not tried:* a real phone, Safari, Firefox, a screen reader that speaks. What a screen reader gets was read from the page.

**THE LIST OF D.** What the two old pages say and the new ones do not. What has no line here is said on the new pages, in their own words. "The store" is the public repository `brainchainz/Monero-Superbrain`, read on 26 Dec 2026.

*Superstress, wrong on the old page*

1. "The official Monero app is the one prerequisite every app here shares", "Monero: every app in the store needs it", and "needs · Monero" on Superstress. Four of the five need it. Superstress needs no other app, by its manifest and by the store's own table, and brings its own node. The mockup has the same mistake, and so has the front page of the store.
2. MoneroSpace "additionally needs Bitcoin and Electrs". Its manifest asks for Monero alone. Only SuperAtomic needs the other two.
3. "Monero Node v0.18.5.1". Out of date. The version comes from the daily facts now.
4. MoneroSpace reads the beta chain ("monerospace on the beta chain", "MoneroSpace points at that chain", "a visual mempool for the beta chain"). It reads the mainnet node, by the settings that it exports.
5. Superstress's own ports "are not documented anywhere this site can cite". The store's file for the app names them.
6. The parameters of the chain "are not documented anywhere we can cite", not even whether it is a fork of a testnet. It is one. The app starts its node with `--testnet`, and the first stressnet left Monero's testnet on 3 Oct 2025 at block 2,847,330, as `/learn/timeline` says.
7. "A community FCMP++ stress-test chain running on Umbrel nodes." It is the developers' test network, open to everyone since May 2026 (`/future`). The app joins it.
8. "It runs the same software as the real chain." It runs the test version of the next rules, which mainnet does not have yet.

*Superstress, said elsewhere*

9. P2Pool has no company, no operator, no account and no balance that somebody holds for you: `/operate/mine`.
10. FCMP++ puts a proof over the whole chain in the place of the ring signature, as fork v17: `/future/protocol?p=fcmp`.
11. The browser may speak to this site alone: `/about/terms` and `/about/site`.
12. The links to the stressnet simulator, the FCMP++ page, Peers and Node: the menu of every page.

*Superstress, left out by the mockup*

13. The pulse of the store's repository: stars, open issues, last push, last issue, and what it says when one of them does not come. It was the one live reading of the old page, and stood on the old Peers page, too.
14. The store is "a third-party catalogue", "not a login", and "stays up exactly as long as you keep it running". The new page has: "It is a list that your Umbrel reads", "None of them is a service."
15. SuperPay: the payment goes straight to your wallet, and nobody in between can freeze it, take a percentage or report it.
16. SuperAtomic: its engine is a fork of `eigenwallet/core`, its complete source is published, and that is worth saying in public. Why it needs Bitcoin and Electrs: it reads Bitcoin's chain. The link to the source and its licence stay.
17. MoneroSpace: that the origin of its look is an open question. The new page says nothing of its look at all.
18. The wallet lab: that it shows a transaction from inside, and what it is good for: a wallet's author finds the mistake before the users do.
19. Why Superstress uses Tor alone: taking part does not show where you are, and so few take part that a list of their addresses is worth something.
20. The node app: whose image it runs, its own port 9976, that Tor is bundled and I2P is not, that its ports are settings, and that the wrong node app costs you an afternoon. In the app's own repository the image has another name today and the page another port, 8889. What Umbrel's store says was not read.
21. The ports 18081, 18083 and 18089, and the maintainer's own words with "We asked. This is what came back." The three ways in stay. 18083 stands on `/operate/mine` and 18089 on `/operate/node`. 18081 stands on neither.
22. All three ways end on your own box, so this site cannot show what your node returns, and a way through this site would put it between you and your machine.
23. What a public endpoint would be: one machine that everybody reads and has to trust, and a single point of failure. That none is planned. That the site argues the same of mainnet.
24. Of the stressnet: "proofs at speed" (`/learn/sim?p=stressnet` has it), and why a fork cannot be taken back: every node follows the new rules or leaves, and there is no rehearsal and no rollback.
25. A change of the rules breaks wallets as readily as nodes.
26. The rule for figures of the test chain, should this site ever show any live: a banner, a colour and a badge of their own, and never in one panel with mainnet's. By L2's answer the rule goes (NOTE 3).
27. "What you have at the end": a summary. Its parts stand on the page.
28. The label "sovereignty tooling", and five boxes for screenshots that never held one.

*The simulated explorer, left out by the ruling of 26 Dec 2026.* Everything that it showed was made by the model: twelve blocks with their payments and confirmations, a fee structure in four tiers, 33 payments with ids that begin with `sim:`, the detail of a picked block, a clock at thirty times the speed. Of its sentences:

29. Wrong: "Confirmations are tip − height." That is one short. `/live/mempool` counts right (NOTE 4).
30. Wrong: "NORMAL clears once the pool drains, ~5 blocks", "ECONOMY outbid while the storm holds". At that storm the pool was empty after every block.
31. Wrong: "the same scheme the mainnet explorer uses", "same layout, same four-tier vocabulary", "a NODE badge on every panel". The mempool page has the node's four tiers under other names, another layout, and panels that say MODEL.
32. Wrong: "FCMP++ verification for a block this size is 7.1s of the 120s budget (5.9%)." It counted with 3.5 kB and 35 ms. With the figures of the daily facts the same block takes 3.4 s. The true half of it, that the rule for the size of blocks gives first and not the proof, is on `/learn/sim?p=stressnet`.
33. Said elsewhere: the penalty as ((B/M)−1)², and the cap at twice the median, on `/learn/sim?p=stressnet` and `/live/network`. That blocks come at random: `/live/mempool` and `/live/network`.
34. Said in other words: "NOT a reading" is "Model, nothing here was measured" now, and "cap exceeded, backlog growing" is "More arrives than fits. The rest waits".
35. Left out: that the storm is the only input, which block is the newest, and the links to the simulator and to the real mempool. The menu has both.

*Peers, wrong on the old page*

36. XMRHUB's picture. It is from before the relaunch, and the page has the new one. "A curated directory": its site does not say so today, and it takes requests for entries. The mockup had "hand-kept", which went for the same reason.
37. Superbrain: lines 1 and 2 again.
38. Monerica "is the oldest directory … which is why it leads". It stood fifth, and it does now.
39. Privacy Gateway: "Our own mining guide argues that a pool's honesty is visible in what it discloses before you connect." The guide has no such argument.
40. "Read and described from their own sources." Not Privacy Gateway, as the old page said itself. It was read for the new page on 26 Dec 2026.
41. kyc.rip "documents the no-KYC path: where to acquire XMR peer-to-peer, which services respect users, and what surveillance the mainstream on-ramps actually perform", and in xmr.club's text "kyc.rip documents the route". Its site has no such pages any more. It compares the swaps of many services and grades them, with tools of its own beside that. The mockup had the sentence, too.
42. xmr.club's entries "are checked by hand rather than crowd-submitted". Everybody can hand one in today. Each is still checked by hand.

*Peers, said elsewhere*

43. The path back to the home page: the bar at the top. The five apps by name, how to install them, and the fork of `eigenwallet/core`: `/operate/superstress`, to which Superbrain's card leads (and line 16).

*Peers, left out by the mockup*

44. The pulse of the store's repository, as in line 13.
45. "The surfaces around the protocol", the labels "partner" and "collaborator", and that they link to us as we do to them. XMRHUB's directory lists us today. On the pages of kyc.rip, xmr.club, Monerica and Privacy Gateway that were read there is no link to us.
46. XMRHUB: that both sites are sisters, and "Deep-link targets land here once finalized", an announcement.
47. kyc.rip: what the name means ("rest in peace, KYC"), that Monero hides a payment but not how you came by the coins, and that those who describe the way run a part of it.
48. xmr.club: what published rules are good for, how it differs from kyc.rip, and that whoever keeps the list names what they use themselves.
49. Superbrain: line 14 again, and "Umbrel app store listing · link pending", an empty place.
50. Monerica: that it is the oldest here and was the first to link back, its American words of freedom, merchant services and VPNs, that it is indexed by hand, that a link there is no endorsement, that it needs no JavaScript and no cookies, that each listing has a mark, and two opinions on it.
51. Privacy Gateway: that its swap desk is without KYC, what each of the four rails is for, that the pool asks for nothing but the address to be paid, its own address and its way of paying (PPLNS), and that scheme, fee and floor stand beside the field for the address.
52. Kathie: her designs by name, that XMR Bazaar is a market for Monero, that she is the only person among the nine, what her tipping page shows, that her X account is behind a login, and the thought that a currency is one only if somebody takes it.
53. Cake Wallet: who makes it and since when, that it holds other coins, the name Cupcake (the link stays), how the two phones pay together (one holds the view keys, the other signs, and they read each other's screens), the coins and systems of both, Apple's privacy label, the audit, and that swaps inside the wallet go through other companies.
54. Monero Arts Culture: what is meant by the iconography, that it is what we mean to build next, and why we say openly that it is ours.
55. The long text and the wide window of each project. The panel over the harbour and the card say the same words now.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
