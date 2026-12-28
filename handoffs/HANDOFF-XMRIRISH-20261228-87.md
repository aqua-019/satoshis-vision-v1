---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261228-87
branch: claude/brave-gauss-rd9m78
base: main
status: done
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

- [x] The change is in, and `git diff --stat origin/main -- app` names its 21 files, `siteVersion.ts` and no other. What was changed in it stands in section 7, each with its reason. (22 files: the 21 and `siteVersion.ts`. What changed in five of them stands in REVIEW)
- [x] On the branch's preview, at 1,440 px, the page looks as in `peers-galaxies/all-nine.jpg`, one galaxy as in `one-galaxy.jpg`, and one planet as in `one-planet.jpg`. Fails when: a name lies on words, or a galaxy is cut off by the edge. (looked at on the same files, not on the preview itself: DISCLOSED 1. All three agree, no name on words, nothing cut off)
- [x] On the preview a galaxy and a planet can be opened and left again by pointer and by keyboard, and the wheel scrolls the page. (on the same files, DISCLOSED 1: by pointer, by keyboard, and the wheel scrolls)
- [x] The parts that are new are green in CI: `verify-p-peers` §2, the galaxy itself, and §5 · `verify-peers` §2, the planets · `verify-stage`, `peers`. (CI on `af01f9d`, run 52373862245: `verify-p-peers` 44 passed, shard 12 · `verify-peers` 22 passed, shard 3 · `verify-stage` for `peers` 34 passed, shard 15 · 0 failed in each)
- [x] No gate has lost an assertion but those about lamps, beams and the picture in the panel, which the page no longer has. (the review listed what went. The one that was loosened without need, the count of the names, is as strict as before)
- [x] The typecheck, the build, the static gates and `verify:bundle` are green with the limits of the change, and none was raised beyond them. (GATE-TALLY)
- [x] `director-quality` read the diff once in a fresh context, and no finding of Medium or higher is left. (REVIEW: three of the four of Medium are repaired. The fourth would change the look of the cards, and is ruled: it comes in 7.1, NOTES 1)
- [x] The foot of the built site has the new release number, and the log's last line is that of this handoff, with the same number and in the same commit. (`v7 · r3` in both, one commit, the one that takes `main` in)
- [x] CI has run on the branch, and every shard is green but for the lines that section 4 names. Section 7 is filled, with `NOTES:`, and `status:` is `done`, so that `aqua-gate` is green on the last commit. (the same run: all 15 shards green on the first try, no red line. `aqua-gate` was red there for these two boxes alone, and the commit that ticks them changes only this file)
- [x] The pull request into `main` is open as a draft, with the title and the text above and Known limits. (#315)

## 6 · VERIFY COMMANDS

Run from `app/`, after B and at the end:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
```

## 7 · REPORT

STATUS: done. Parts A to D, a commit for each, and one more for a step of `verify-p-peers` that CI found (LOOP LOG). Then `main` with -86 was taken in, and this is r3. The finding of the review that was open is ruled (NOTES 1).
MODEL: the lead alone, on the session's configured model, and `director-quality` for part C. No other seat, no workflow.
EFFORT: `printenv CLAUDE_EFFORT` printed `xhigh`.
GATE-TALLY: after B and at the end: typecheck 0 · build 0 · `verify:static` 0 · `verify:bundle` 224 passed, 0 failed, with the limits of the change. Here, too, for the lines of part C: `verify-p-peers` 44 passed, 0 failed on the repaired build, and on the build of B its four new or changed lines of §5 are red and all others green. After the step that CI found, in CI's browser on the same build: `verify-p-peers` 44 passed, `verify-peers` 22 passed, 0 failed in both, and `verify:static` 0. With `main` at `df840ba` taken in: typecheck 0 · build 0 · `verify:static` 0 · `verify:bundle` 228 passed, 0 failed, and all 28 pages of the build say `v7 · r3`.
REVIEW: `director-quality`, once, on `418c3f4`: no High, 4 Medium, 6 Low, 5 nits. Repaired in part C, and nothing of it can be seen but a cursor and the ring of the focus:
- `scene.ts`, `page.tsx`, `hands.ts` (Medium): with a galaxy open, a click on another one flies there, as in the mockup. It led back to all nine.
- `page.tsx` (Medium): a planet that is picked leads to its words with the focus. The focus fell to nowhere.
- `verify-p-peers.mjs` (Medium): the check of the names counts all nine again (`own + 18`; it said "at least `own + 9`"). With four names hidden it is red now, and was green.
- `page.tsx` (Low, and CI's red line in `verify-p-peers` §5 on B): after a press on the picture the focus is on `main`, and the way back looked at `body` alone.
- `scene.ts` (Low): a program that fails is given back with all the others. 12 programs and 8 shaders had stayed.
- `hands.ts` (Low, nit): the second half of a double click does not lead out · the arrows to the left and right turn the picture · a button let go unseen holds nothing.
- `page.css` (Low): on the still two fingers make the page larger again, and the cursor promises no grab.
SCENARIO-STATUS: none, normal mode
LOOP LOG: CI on B, `418c3f4`: 13 of 15 shards green. Red: 12, `verify-p-peers` §5, repaired in C · 5, `verify-vitals`, Home's blocking time, a known line. CI on C, `1fe115e`, and on D, `18f6849`: 12 red in both, two lines of `verify-p-peers` §5 that part C had added or changed. The gate gave the focus to the name of a planet once, in the moment when it came back. For its first picture or two such a name is still `visibility: hidden` and takes no focus, and in CI that lasts up to a second. So Enter opened nothing. The page is right: it tries again with every picture. The gate now waits until the name has the focus. Shown in CI's browser, Chromium 148, with a name that is slow to come back: the old step opens nothing, the new one opens the planet, and with a name that never comes back the new one is red. In the container's Chromium 159 the old step waits by itself, so part C was green here. Also red on D: 2, `verify-mm-insp`, a known line · 5, `verify-vitals`, on Home. CI on `b81b6c3`, with the repaired gate: 12 of 15 shards green, 12 among them. Red: 1, `verify-palette`, and 2, `verify-mm-insp`, both known · 3, `verify-nav` §18, the door that moves while the Tree loads, which -86 repairs. These three were run once more and were green. CI on `af01f9d`, with `main` and -86 in it, is the run that counts: all 15 shards green on the first try.
DECISIONS: Aqua, 28 Dec 2026: the network of the cloud environment also allows the host of this branch's preview. That host alone, for this environment. · Aqua, 28 Dec 2026: in this release the cards keep the links alone. What each of the 46 planets is for comes in 7.1, folded up on each card, and until then it stands in the known limits. For the cards of Peers only. · L2, 28 Dec 2026: -86 is merged first, so this release is r3 and takes `main` in. It goes out with the cards as they are, and the finding counts as ruled. L2's own patch for the focus in `verify-p-peers` is not put in, the repair on this branch stays.
LEDGER-LINE: none.
INFERRED: "it gets the number" of part D: `main` was at r1 when D was written, so D said r2, as -86 did. -86 was merged first, and this is r3.
SCOPE SWEEP: under `app/` the 21 files of the change and `siteVersion.ts`. Part C touches five of the 21. No limit raised.
DISCLOSED:
1. The preview is behind Vercel's sign-in. To open it in a browser takes a link with a token in it, and section 4 forbids to read one. So boxes 2 and 3 were done in Chromium without a graphics card on the build of the same commit, `1fe115e`, and the preview serves the same files: a script that names the entry has the same MD5 in both, and from there the hashed names lead to the page and its scene. The commit of part D changes the number alone. No iPhone, no Safari and no real graphics card has seen it.
2. The tool that read those files makes a share link for the deployment, which ends after 23 hours. No link and no token was printed.
3. One combined command was refused, because it read a field with "merge" in its name. It was not tried another way.
4. The step of `verify-p-peers` that was repaired after D has not been read in a fresh context: the one review was over. What shows that it holds stands in LOOP LOG.
5. Part C's gate was pushed after a run in the container's own browser alone. A run in CI's would have shown the two red lines before the push.
PR: #315 into `main`, a draft, `r3 · Peers as nine galaxies`.
LOG-LINE: see part D
NOTES:
1. **Ruled, see DECISIONS (a Medium of the review).** What each of the 46 planets is for can be read only in the moving picture. With reduced motion, without a graphics card or without a script the cards have the links and the day, but not these sentences. Section 1 says that all of it is there without the picture, section 3 asks for links alone. The sentences come in 7.1.
2. Left as they are, all small: motion switched off while the programs are made leaves one picture that stands still over the still (`host.ts`, older than this change and shared by all scenes) · a galaxy opened by its address at 1,200 px keeps a dark ground that is a little too high until the next step (its repair changes the look) · a context lost while the programs are made leaves a line in the console, and the still stays · two in the engine that only a scene to come could meet.
3. A drag that begins on a name turns nothing, as in the mockup, because a name is a link.
4. Red and known in CI: none in the run that counts. What was red before it stands in LOOP LOG.

Base: `df840ba` (`main`, with -86). The scene, gzip: 13,779 bytes of 14,200. Preview: `satoshis-vision-v1-git-claude-brave-gau-06919e-aquatic-17b9f112.vercel.app`. For L2 to test: `af01f9d`. L2 has checked its preview on 28 Dec 2026. The commit after it changes only this file.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · 28 Dec 2026 · to -85

- VERIFY. V7 is live since 27 Dec 2026, 18:53 in New York, from `49341e54`. L2 asked 53 addresses of the live site, and all answer with `v7 · r1`.
- BESIDE THIS ONE: -86, Home's card of the code and the storm over the mempool. After both, 7.1 from the first days of January: phones first.
