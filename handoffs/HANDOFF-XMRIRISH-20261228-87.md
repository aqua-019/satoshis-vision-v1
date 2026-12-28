---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261228-87
branch: claude/brave-gauss-rd9m78
base: main
status: in_progress
archived: false
mode: normal
outcome: "The Peers page is nine galaxies round one clover: a reader flies to each, and its pages stand round it as planets."
written_by: cowork
owner: claude-code
---

# HANDOFF — Peers as nine galaxies

Base: `git fetch origin`. Put the session's assigned branch on the head of `origin/main`, and write this file to `handoffs/HANDOFF-XMRIRISH-20261228-87.md` first. The pull request goes into `main`.

Another session works on -86, Home's card and the storm over the mempool, at the same time. What both touch: `app/src/data/siteVersion.ts`, `handoffs/LOG.md`, `docs/v7-mockups/README.md` and one entry of `app/src/v7/peers/facts.ts`, Kathie's, where both say the same. L2 has merged the two changes in both orders, and nothing collided under `app/`. Whoever is merged second takes `origin/main` in, takes the next free release number, and keeps its own line the last one of the log.

For Aqua, at merge time: this merge goes live on xmr.irish. Wait for L2's go, then a merge commit, never a squash.

## 1 · GOAL

- `/operate/peers` shows nine galaxies round one clover of glass, one for each project the site stands beside, each in a colour and a shape of its own.
- A click flies to one: its words stand beside it, and its pages go round it as planets. A click on a planet flies on to that page's words and its link.
- All of it is there without the picture, too: in the cards below, with reduced motion, without a graphics card and without a script.

## 2 · CONTEXT

- The picture was approved by Aqua on 28 Dec 2026 as it stands in the mockup, in its second version. It replaces the nine lighthouses. The addresses stay: `/operate/peers?p=<id>`.
- L2 has built all of it already, as one change to `main` at `49341e54`, and tested it there. So this handoff puts it in, looks at it with fresh eyes, and brings it through CI. That is meant to be a short session.
- The change is one file, `r3.patch`, in Aqua's public repo of mockups: `https://raw.githubusercontent.com/aqua-019/irishupdates/0a047c33122c0fa7a66fe86ac7220a8e260a2579/peers-galaxies/r3.patch`, 799,350 bytes, SHA-256 `a48f8d3473e8f1c901202afdfc66d88d33972a24e0fc33309d6780e86804abc7`. It has 21 files, all of them under `app/`: 18 of the site, five pictures among them, and 3 of its gates. One of the 21 goes: `src/v7/peers/lights.ts`.
- With it the typecheck, the build, all static gates and `verify-bundle` are green at L2, alone and together with -86. So are `verify-peers` (22), `verify-p-peers` (41) and `verify-stage peers` (34), and 18 of the shared browser gates, `verify-contrast`, `verify-hydrate` and `verify-mobile` among them. `verify-nav` had its known line in §17. `verify-responsive` has the same ten red lines at L2 with the change and without it, about other pages, so CI has to judge that one.
- Its picture and the mockup's have 99.9 of 100 of their light at the same place (`verify-stage` §3).
- On a copy that L2 broke on purpose in 12 places every new assertion was red. The one about the names in the moving picture was red on L2's own drafts instead. So no faults have to be planted again, except for what you add.

## 3 · SCOPE

IN, a commit for each letter:

**A. The mockup** goes into `docs/v7-mockups/peers-galaxies/`, with a paragraph in the README there: `scene.js`, `data.js`, `page.html`, `page.js`, `build.mjs`, `peers-galaxies.html`, `all-nine.jpg`, `one-galaxy.jpg`, `one-planet.jpg`, `phone.jpg`. They lie under `https://raw.githubusercontent.com/aqua-019/irishupdates/0a047c33122c0fa7a66fe86ac7220a8e260a2579/peers-galaxies/`. Not `r3.patch`, and not the three pictures that the change itself brings. `verify-stage` compares the page with `peers-galaxies.html`, so this commit comes first.

**B. The change.** Fetch it to a place outside the repo, compare its checksum, then `git apply --check` and `git apply` from the root. If `main` has moved and it does not go in, try `git apply --3way`, and else take it in by hand, file by file, and say so in `NOTES:`. These rules hold in it, and the review of part C judges it by them:

The stage, `src/stage/`

- A scene can draw itself: `Own` in `types.ts` is a scene that takes the stage's one context and gives back `draw` and `free`. Every other scene goes the way it went before.
- The stage keeps what is its own: when a picture is drawn, the still, the names' places, and what happens when the context is lost.

The picture, `src/v7/peers/scene.ts`

- It begins as the still, all nine from the same place, and goes on from there without a jump, whatever is open.
- It asks for no file and no address, and gives back every buffer, texture and program when the page is left.
- `sky.ts` has the nine in their order, with colour and number of planets. The ids are addresses and never change.
- XMR.IRISH is the clover in the middle. The one bridge between two galaxies stands for one developer who runs both, kyc.rip and xmr.club. No other claim is drawn.
- No project's logo is shown.

The hands, `hands.ts`

- A click on a galaxy or a planet flies there, and on nothing one level out, as Escape does. Dragging turns, two fingers, Ctrl with the wheel and the two buttons bring it nearer. The wheel alone scrolls the page, and so does one finger that moves up or down.
- All of it can be done by keyboard, too. Who picks a galaxy comes to its words with the focus, and closing them leads back to its name, as soon as that can be seen again.

The words, `facts.ts` and `page.tsx`

- 46 planets, each with its name, what it is for and its address, read there on 28 Dec 2026. No number that changes from week to week stands in them. The cards have all of them as links, with that day.
- A name lies on no other words, on the still and on the moving picture, from 1,000 px on. The name of a planet that would stand on the words is hidden.
- On a screen under 1,200 px the words stand under the picture, and the galaxy hangs low enough to be seen beside them.

**C. One review.** `director-quality` reads the diff of B once, in a fresh context, against the rules above. What it finds and what is right is repaired here. A finding that would change how the page looks goes to `NOTES:` instead.

**D. The release**, as the last commit but the one that ticks the box about CI: `SITE_REL` is what `origin/main` has plus one, and `handoffs/LOG.md` gets this as its last line, with the same number, here written for r3:

```
- XMRIRISH-20261228-87 · done · r3 — Peers is nine galaxies round one clover: a click flies to each, and its pages stand round it as planets.
```

YOURS: the 21 files of the change · `docs/v7-mockups/peers-galaxies` and the README there · `app/src/data/siteVersion.ts`, its number only · `handoffs/LOG.md` · this file.

OUT: Home, the mempool and everything else of -86 · a layout for phones beyond what the change has (7.1) · every other scene · every limit of size but that of the page itself · all other pages and gates. If another gate turns red because of this, STOP and return `QUESTION:` with its line.

CITES: R-01, R-03, R-04, R-07, R-08, R-15.

PINS: no address changes · the browser speaks to the site alone · one WebGL context on the page, the stage's · text is 12 px or larger and has 4.5 to 1 · with reduced motion nothing moves.

## 4 · CONSTRAINTS

L2 instructions. L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request. In the text of the pull request every word with an at-sign stands in backticks.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

The week's usage is nearly used up. So work with little of it.

- No Ultracode and no workflow. One seat writes, and the only subagent is the review of part C.
- Do not explore. Read the change once, and other files only where it touches them.
- CI is the test machine. Here you run the typecheck, the build, the static gates and the size check, once after B and once at the end.
- Open the draft after B, so that CI runs from then on. `aqua-gate` stays red on it until section 7 is filled. That is expected. While CI runs, wait for its event. No polling and no check-ins.
- One green run on the last commit is enough. These lines are red now and then without a cause in the code: `verify-vitals`, Home's blocking time · `verify-p-journey` at 390 px, one key press that is read twice · and, until -86 is in `main`, `verify-mm-insp`, 2 px after `track` · `verify-nav` §17 and `verify-palette`, a wait that is too short. If nothing but these is red, the run counts as green, and `NOTES:` name them. Anything else: read it, and STOP with `QUESTION:` if it is not plain.
- The box about CI is ticked after that run, with one commit that changes only this file. Nobody waits for the run that it starts.
- If your history was summarized, read this handoff again before you go on. Section 7 fits on one screen.

The pull request. Its title and text are read by visitors, in the release notes on `/about/sources`. Title, with the number that it gets: `r3 · Peers as nine galaxies`. The text begins with this, and what the gate needs comes after it:

```
The nine projects we stand beside are nine galaxies round one clover.

- Click a galaxy to fly there. Its words stand beside it, and its pages go round it as planets.
- Click a planet to read what that page is for, and to open it.
- Drag to turn, pinch or + and − to zoom. Escape leads back out.
- The cards below have every page as a link, with the day on which we read it.
```

## 5 · DONE-CRITERIA

- [ ] The change is in, and `git diff --stat origin/main -- app` names its 21 files, `siteVersion.ts` and no other. What was changed in it stands in section 7, each with its reason.
- [ ] On the branch's preview, at 1,440 px, the page looks as in `peers-galaxies/all-nine.jpg`, one galaxy as in `one-galaxy.jpg`, and one planet as in `one-planet.jpg`. Fails when: a name lies on words, or a galaxy is cut off by the edge.
- [ ] On the preview a galaxy and a planet can be opened and left again by pointer and by keyboard, and the wheel scrolls the page.
- [ ] The parts that are new are green in CI: `verify-p-peers` §2, the galaxy itself, and §5 · `verify-peers` §2, the planets · `verify-stage`, `peers`.
- [ ] No gate has lost an assertion but those about lamps, beams and the picture in the panel, which the page no longer has.
- [ ] The typecheck, the build, the static gates and `verify:bundle` are green with the limits of the change, and none was raised beyond them.
- [ ] `director-quality` read the diff once in a fresh context, and no finding of Medium or higher is left.
- [ ] The foot of the built site has the new release number, and the log's last line is that of this handoff, with the same number and in the same commit.
- [ ] CI has run on the branch, and every shard is green but for the lines that section 4 names. Section 7 is filled, with `NOTES:`, and `status:` is `done`, so that `aqua-gate` is green on the last commit.
- [ ] The pull request into `main` is open as a draft, with the title and the text above and Known limits.

## 6 · VERIFY COMMANDS

Run from `app/`, after B and at the end:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
```

## 7 · REPORT

STATUS:
MODEL:
EFFORT:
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
LOG-LINE: see part D
NOTES:

Also give: the base commit · the size of the page's scene, gzip · the address of the preview · the commit that L2 has to test.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 28 Dec 2026 · to -85

- VERIFY. V7 is live since 27 Dec 2026, 18:53 in New York, from `49341e54`. L2 asked 53 addresses of the live site, and all answer with `v7 · r1`.
- BESIDE THIS ONE: -86, Home's card of the code and the storm over the mempool. After both, 7.1 from the first days of January: phones first.
