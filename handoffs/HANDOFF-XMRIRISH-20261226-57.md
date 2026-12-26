---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-57
branch: claude/epic-hypatia-anbo5l
base: v7
status: in_progress
archived: false
mode: normal
outcome: "The boot is the storm of 1.6 million grains that lands as the console, and Home below it shows Monero as it is this minute."
written_by: cowork
owner: claude-code
---

# HANDOFF — boot and Home

Base: the head of `origin/v7`. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-57.md` first. The pull request goes into `v7`, never `main`.

-51 is still at work and lands on `v7` while you do. Begin with new files in `app/src/landing/`. Before you change a file that exists already, fetch and merge `origin/v7`. If -51 is not there by then, go on without it and merge it before the draft.

The mockup is in the repo: `docs/v7-mockups/boot-home.html`. Nothing is attached.

Visible on `v7` previews only, until V7 is released. At the same time run -54 (the ground for the pages), -55 (navigation), -56 (facts, into `main`) and -58 (the Tree).

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **The first seconds on the site are the approved boot,** and it never keeps anybody waiting.
- **Home shows Monero as it is this minute,** and leads on to everything else.

## 2 · CONTEXT

- **Final, ruled by Aqua on 20 Dec 2026:** the landing is the Console, the ring console is on, 1.6 million grains, 7.5 seconds, the camera moves. No text runs over the boot. The other three landings (Signal, Chain, Ledger) and the bar of the mock are not built.
- **In the mockup:** its figures are one reading of the site's own feeds (16 Dec 2026, 16:09 UTC), the live tail is a replay of it, the posts from X are layout only. The verification of a ring is a model and says so. The Tree door keeps the data that it has there.
- **Its header and foot are out of date.** -55 builds the new ones. Leave today's in place.
- **In the repo:** `src/coldboot/` (nine files, the old boot with its console and orb), `HomePage.tsx`, `src/pages/home`. `index.html` decides before the first paint whether a boot will run, and `gate.ts` says the same once more. The gates: `verify-coldboot-live`, `verify-coldboot`, `verify-orb`, `verify-cbpending`, `verify-hero`, and Home's rows in `verify-vitals`, `verify-cls` and `verify-bundle`. Every other gate that opens `/` switches the boot off by `__XMR_COLDBOOT__`.
- **Feeds:** `useMoneroLive` (3 s for the pool and the fees, 10 s for the tip), `/api/nodes`, `/api/feeds?src=codebase`, `src=upgrade`, `src=x`. The last one is empty as long as X is not paid for.

## 3 · SCOPE

**IN**

**A. The boot,** in `app/src/landing/boot/`: the storm, the orb and the chain as in the mockup, in the phases and with the camera that it has.

- It runs on the first visit of Home in a session, and nowhere else. A visitor who comes back lands on the console at once.
- Any key, a click, a tap or `Skip` ends it at once, with everything in its place.
- Reduced motion, saved data and no WebGL2: the landing stands there from the start.
- 1.6 million grains on a desk, 0.4 million below 760 px. `deviceTier` and `governor` thin it out rather than let it stutter. It is built in slices, so that the page answers while it is made.
- The page under it is there from the first paint, and for readers of the screen there is no boot.

**B. The landing,** three columns as in the mockup: at the left the check of a ring (MODEL), the fees and the chain, in the middle the name and the live tail, at the right the network. **The tail is no replay:** it shows what the feeds bring, a payment or a block when it comes, each with its time.

**C. Below it,** as in the mockup: the network right now, the three doors, Learn, Node and Mine, and what is new.

- The Mempool door shows the pool and the last blocks. The Updates door counts what is decided, leaning and open from the facts, and says of the fork's date what the facts say. The Tree door keeps its data. It leads to `/future/tree` once that page is there (-58), and until then it leads to `/future`.
- Every name and address of a page comes from `src/nav/ia.ts`. The mockup's `eight chapters` are nine, and `21 simulators` is counted.
- New: merges and releases from `codebase`. The posts from X show only when there are any. No empty box, no word on why.

**D. The old goes:** `src/coldboot/`, `src/pages/home`, `HomePage.tsx` and what only they use. The gates follow the new page. What they lose is named with its subject.

**OUT:** header, foot, menus, `ia.ts` (-55) · `src/stage`, `src/v7` (-54) · `/future/tree` (-58) · `api/` · the finished layout for phones (7.1) · new words but what the mockup shows.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** a live figure is real or it is an em-dash, a model says MODEL · the static page can be read whole without a script · the browser speaks to the site alone · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -57. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- Work in this order, with a commit for each: B and C as a still page, A, D.

**For this change.**

- **Port the boot, do not redraw it.** Shaders, geometry, camera and phases are taken over one to one. Open the mockup beside your page at the same second.
- One WebGL context for boot, landing and doors together. It is given back when Home is left.
- Home's first load may be 105,000 bytes gzip. The boot comes after it, in a chunk of its own, 30,000 at most. `verify-vitals` and `verify-cls` keep their limits for `/`, with the boot on and off.
- `__XMR_COLDBOOT__` goes on working for the other gates.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] At eight moments of the boot (0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5 and 7.5 s) the picture is close to the mockup's at 1,440 px, by a measure that a missing phase and a camera that stands still both fail.
- [ ] The boot runs once in a session and only on `/`. Any key, a click, a tap and `Skip` each end it within 100 ms, and nothing moves afterwards that a reader reads. Fails when: one of them does not.
- [ ] No word but those of the landing is on the screen during the boot.
- [ ] With reduced motion, with saved data and without WebGL2 the landing stands at the first paint, and no grain is made.
- [ ] While the storm is made no task blocks the page for more than 50 ms on the slow device of `verify-vitals`. At 1,440 px the boot keeps 30 frames a second there, thinned out if need be.
- [ ] The landing fits into 1,440 by 900 and 1,760 by 990 without scrolling, and is whole at 390 px.
- [ ] A payment and a block that the test feed brings stand in the tail within one reading, once, with their time. Without an answer every figure is an em-dash and the page says that the feed is silent.
- [ ] The counts in the Updates door are the facts' own. A file with other decisions changes them. A set date shows in place of `no date set`.
- [ ] Without posts from X nothing on the page speaks of X.
- [ ] No name of a page is typed in the files of `landing`.
- [ ] After leaving Home its WebGL context is lost and no frame is drawn any more.
- [ ] `src/coldboot`, `src/pages/home` and `HomePage.tsx` are gone, and nothing in the build names them.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/` with a first and a second visit, with reduced motion, and with a silent feed, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared boot, landing and page with the mockup, moving and still, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the feeds, the way out of the boot and what is given back. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-coldboot-live.mjs` says, these one after the other: the gates of the boot and of Home under their new or old names, `verify-nojs`, `verify-hydrate`, `verify-nav`, `verify-origins`, `verify-motion`, `verify-cls`, `verify-vitals`, `verify-contrast`, `verify-mobile`, `verify-degraded`. The others are left to CI.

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
LOG-LINE:
NOTES:

Also give: the base commit · how long the storm takes to make, on the desk and on the slow device · frames a second during the boot, thinned out and not · Home's first load before and after, and the boot's chunk · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to -48 stand in -54.
