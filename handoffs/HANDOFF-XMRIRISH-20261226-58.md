---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-58
branch: claude/lucid-thompson-48nqd5
base: v7
status: in_progress
archived: false
mode: normal
outcome: "The Tree stands at its own address: twelve years of Monero's code as one growing tree, from a record that says how far it goes."
written_by: cowork
owner: claude-code
---

# HANDOFF — the Tree

Base: the head of `origin/v7`. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261226-58.md` first. The pull request goes into `v7`, never `main`.

-51 is still at work and lands on `v7` while you do. Begin with new files in `app/src/tree/`. Before you change a file that exists already, fetch and merge `origin/v7`. If -51 is not there by then, go on without it and merge it before the draft.

The mockup is in the repo: `docs/v7-mockups/tree.html`. Nothing is attached.

Visible on `v7` previews only, until V7 is released. At the same time run -54 (the ground for the pages), -55 (navigation), -56 (facts, into `main`) and -57 (boot and Home).

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **A new page, `/future/tree`,** that looks and works as approved.
- **Nothing on it is made up.** What is recorded says until when, and what lies beyond says MODEL.
- **A newer record is a file,** and no code changes with it.

## 2 · CONTEXT

- **Final, ruled by Aqua on 20 Dec 2026.** The address was ruled on 25 Dec.
- **In the mockup:** height is time, each repository is a limb, each year a sheath of fibres, each merge a knot. One can turn it, slide it, go nearer, set the day, let it grow from 2014, pick what grows on it, and read the whole record below it. 133 kB of code and 570 kB of record (178 kB gzip), from the git history of eleven repositories, read on 14 Dec 2026, and from the daily checks.
- **Only for the mockup:** its header, the panel `Render` with the number of particles and pixels, the counters of frames and particles, and the design record with its catalogue numbers.
- **It has an engine of its own,** older than the one of -54 and made for this one picture. It stays its own.
- **In the repo:** `scripts/routes.mjs` is the list of addresses that the router, the prerenderer, the sitemap and many gates read. Home's Tree door and the menu wait for this page (-57, -55).

## 3 · SCOPE

**IN**

**A. The record,** `app/public/tree/record.json`: what stands in `RAW` of the mockup, and beside it `readAt`, the day until which each part is recorded, and the eleven repositories with their addresses. A check in `app/src/tree/record.ts` knows its shape and its order in time. The build fails on a file that breaks it, and the page then shows the still and the words.

**B. The scene,** `app/src/tree/`: geometry, shaders, camera and light as in the mockup, one to one.

- The record and the scene come after the text. The tree is made in slices or in a worker, so that the page answers while it is made.
- One WebGL context, given back when the page is left. No frame while the tab is hidden, the tree is out of view, or nothing moves.
- 2.25 million grains on a desk and 0.7 million on a phone, as the mockup begins, with as many picture points as its `Auto` takes, and 1.4 million on a phone. `governor` thins both out.
- Reduced motion, saved data, no WebGL2 or a lost context: a still of the tree on the last recorded day, 180 kB at most, that stands in the static HTML for everybody first.

**C. What one can do,** as in the mockup: turn, slide, go nearer, the six places (Tree to Above), the day by day buttons, both rails, growing from 2014, the layers (room ahead, motes, boxes), picking a limb, a twig, a root, a mote. All of it with the keyboard and by touch, too, and what is picked is read out.

**D. The words:** the key, the log of the day, the sources, and the record below the tree with its days, years, limbs and roots. The tables stand in the static HTML. Every item leads to its source. Past the last recorded day the page says `MODEL` wherever a figure or a twig shows.

**E. The page:** its route, title, description, place in the sitemap, `h1#page-title`, and its line in the lists of the gates that walk over every address. In `src/nav/ia.ts` its line stands after The upgrade. If -55 is in `v7` already, take away the switch that hides it. If not, -55 does.

**F. The gate,** `verify-p-tree`: section 5 says what it holds. If -54 is in `v7` already, it is found by its name. If not, enter it by hand.

**OUT:** Home's door (-57) · the menu's look (-55) · `src/stage`, `src/v7` (-54) · reading the repositories each day (L2 brings newer files) · the finished layout for phones (7.1).

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static page can be read whole without a script · the browser speaks to the site alone · no text under 12 px or under 4.5 to 1 · nobody is named but by the public handle in the record · the mockup stays as it is.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -58. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- One planted fault for each new assertion, in one browser.
- Two rounds of review at most, and the second looks only at what changed since the first. What is Low goes into `NOTES:` and is not repaired.
- Widths: 390, 1,440 and 1,760 px. No others, unless something breaks.
- A gate waits for a state of the page and not for a time.
- If your history was summarized, read this handoff again before you go on.
- Work in this order, with a commit for each: A, E with D, B, C, F.

**For this change.**

- **Port the tree, do not redraw it.** Open the mockup beside your page on the same day and from the same place.
- The first load of `/future/tree` is 105,000 bytes gzip at most, the scene's chunk 45,000 at most, and no other page grows by more than 200.
- The record is fetched from the site itself and is not in any script.
- `verify-vitals` gets a row for the page: largest paint 3,000 ms, blocked 400 ms, on its slow phone.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] The record has every entry of the mockup's, compared one by one, and a changed, a missing and a misplaced entry each fail the check.
- [ ] A copy of the record with one month more moves the last recorded day, the tables and the border of the model, and no other file changed.
- [ ] From five places on three days (1 Jul 2016, 30 Nov 2019, the last recorded day) the picture is close to the mockup's at 1,440 px, by a measure that a missing limb and a shifted camera fail.
- [ ] `MODEL` stands on the page on each day after the last recorded one, and on none before.
- [ ] While the tree is made no task blocks the page for more than 50 ms on the slow device of `verify-vitals`.
- [ ] With the tab hidden, with the tree out of view and with nothing moving, no frame is drawn in two seconds. After leaving the page its context is lost.
- [ ] With reduced motion, with saved data and without WebGL2 the still stands and neither the scene nor its geometry is fetched. The day can still be set, and log and tables follow it.
- [ ] With scripts blocked the page shows the still, the key and all four tables, at 390 and 1,440 px.
- [ ] Everything under C works with the keyboard alone and by touch alone, and the page still scrolls on a phone. Fails when: a finger on the tree holds the page fast.
- [ ] Each limb, year, day and root in the tables leads to its source, and each link goes to a host of the facts file's list or to `github.com`.
- [ ] The page is in the router, the static files, the sitemap and the menu, and the gates that walk over every address walk over it, too.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/future/tree`, on its record, on `/future` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared the page with the mockup, moving and still, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the record against the mockup's, the border to the model, and what runs unseen. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-p-tree`, `verify-nojs`, `verify-hydrate`, `verify-nav`, `verify-shell`, `verify-origins`, `verify-motion`, `verify-cls`, `verify-vitals`, `verify-contrast`, `verify-mobile`. The others are left to CI.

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

Also give: the base commit · the shape of the record in ten lines, so that L2 can write a newer one · how long the tree takes to make, on the desk and on the slow device · the page's first load, the chunk and the record · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to -48 stand in -54.
