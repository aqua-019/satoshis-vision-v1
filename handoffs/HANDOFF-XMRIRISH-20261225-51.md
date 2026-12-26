---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-51
branch: claude/nice-lamport-bo7jay
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Every page can be read without effort in all three themes: no text under 12 px, none fainter than 4.5 to 1, and a gate that measures every address holds it."
written_by: cowork
owner: claude-code
---

# HANDOFF — text that can be read, on every page

Base: `origin/v7` at `84a0df1` (`84a0df1611ead6138f0838d83cf22d39ffb81ed4`, the #279 merge). `git fetch origin`; if it is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-51.md` first. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, until V7 is released. Two other sessions work at the same time: -50 on `main`, under `api/` only, and -48 on `v7`, on the Updates page and the menu's order.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Whoever sits at a desk reads every label, figure and note without leaning in,** in each theme.
- **The site looks like itself.** The same colours, the same places, only larger and brighter where it was hard to read.
- **It stays so.** What makes a text too small or too faint again turns a gate red.

## 2 · CONTEXT

Aqua ruled on 25 Dec that text is made readable on the whole site (R-15, which -50 adds to the ledger: 12 px or larger at every width, 4.5 to 1 against what is behind it, 3 to 1 where it is large). He saw the labels in the sizes and inks of A on two pages before.

L2 measured 45 addresses on the preview of the base, each visible text with the size and the ink that the browser ends up with, over what is behind it:

| | Texts | Under 12 px | Under 4.5 to 1 |
|---|---|---|---|
| 1,440 px, `classic` | 11,276 | 51% | 48% |
| 1,440 px, `indigo` | 11,354 | 52% | 14% |
| 1,440 px, `phosphor` | 11,430 | 51% | 14% |
| 390 px, `classic` | 10,950 | 1% | 48% |
| 390 px, the other two | 10,952 each | 1% | 12% |

- **Worst off** are `/live/markets`, `/operate/superstress`, `/about/sources`, `/live/network` and `/monero/thesis`.
- **Where the sizes come from.** `--fs-label` is 11 px at a desk (`clamp(11px, 0.74vw, 12px)`), `--fs-chart-tick` is 11 px, and 47 rules in `styles.css` and `styles-legibility.css` name 8 to 11.5 px outright, `td`, `th`, `.pill`, `.proto-btn` and `.footer-tele` among them. So do 13 places in `MarketsThesisTab.tsx`, `design/primitives.tsx`, `design/chart-kit.tsx` and `ColdBootConsole.tsx`, and the canvases in `protocols/`, at 9 to 11 px.
- **Where the faintness comes from.** In `classic` `--ink-40`, the ink of most labels, gives 1.7 to 1, and `--ink-60` 3.0. `--ink-40` gives 3.5 in `indigo` and 2.5 in `phosphor`. `--ink-20` is meant for lines, but 14 rules and 10 inline styles set text in it, at 1.2 to 1.5.
- **L2 tried A on all 45 addresses at 1,440 px.** What was too small fell from about 5,800 texts to 238, and what was too faint in `classic` from 5,407 to 229. No page scrolled sideways. The bar at the foot broke into two lines, and one more text on `/live/network` was cut off.
- **What was left after that:** the counts in the menu (`.navitem .cnt`), 1.2 to 1, on every page. `svg` texts of 11 px in the simulators and of 10.7 to 11.9 px on `/live/markets/thesis`, where the drawing is scaled. `svg` texts of 1.0 to 3.1 to 1 in `/learn/sim`, `/learn/sim?p=fcmp`, `/live/markets` and `/live/network`. Eleven buttons of `/learn/sim?p=seraphis`, 2.3 to 2.6 to 1. Some 35 texts on Home in `indigo` and `phosphor`, eight on `/monero/thesis`, and the badge `soon` on `/live/network`.
- **Gates that hold the old sizes:** `verify-legibility` (the scale, word for word, and the tick size), `verify-chart-legibility` (floor 11 at 1,440 px), `verify-markets-dom`, `verify-releases-dom`, `verify-coldboot`, and notes in `verify-mobile`, `verify-peers` and `verify-nodes-dom`. `verify-contrast` measures the inks on their ground, not the texts on the pages.

## 3 · SCOPE

**IN**

**A. The scale and the inks,** in the sheets that hold them.

1. `--fs-label: clamp(12px, 0.86vw, 13px)`, `--fs-mono: clamp(13px, 0.95vw, 14.5px)`, `--fs-body: clamp(15px, 1.1vw, 17px)`, `--fs-chart-tick: 12px`. The headings stay.
2. `classic`: `--ink-40` gets an alpha of 0.76, `--ink-60` 0.86, `--ink-80` 0.93, in the colour they have. `indigo`: `--ink-40` is `#8B86A2`. `phosphor`: `--ink-40` is `rgba(200,240,200,.54)`. The four steps can still be told apart.
3. `--ink-20` is for lines and marks. Text that has it gets `--ink-40`. A mark that is no text and used `--ink-40`, such as `LED_OFF` in `NavTop.tsx`, keeps the look it has.

**B. The rest, at its place.** Every rule and every inline size under 12 px goes to a step of the scale or to 12 px. What section 2 lists as left over is repaired. A drawing's text counts as it stands on the screen, after scaling, and on a canvas too. A state that is shown by making text fainter is shown in another way, or stays at 4.5 to 1. A control that cannot be used right now stays at 3 to 1 or more.

**C. What opens:** the menu, the command palette, the design panel, the popups, the sheets of the phone, tooltips and the bar for missing data. L2 did not measure them. The cold boot gets the inks and 12 px at least. If its layout cannot hold the larger steps, it stays at 12 px.

**D. The layout holds.** The bar at the foot stays on one line wherever it is on one today. No text is cut off, runs over another or leaves its box that did not before. Where a row gets too tight, its gaps and letter spacing give way first, then the row gets higher. No text is shortened or dropped.

**E. The gate.** `verify-contrast` walks every address of the site, each simulator and each protocol page among them, at 1,440 and 390 px in all three themes. It measures each visible text for size and contrast as section 2 does, with a short list of exceptions, each with its reason. It names the page, the text and the measured value. A new address is in it by itself. A theme is changed on the page that is open, not by loading it again, and the gate takes four minutes in CI at most.

**OUT:** `app/src/updates/`, `OutlookTab.tsx` and `nav/ia.ts`, which are -48's · any wording · a new colour, font or theme · headings · a phone layout · the look of the mempool's blocks.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11. R-15 comes with -50.

**PINS:** each colour keeps its meaning · no page scrolls sideways · reduced motion stays as it is · the static pages carry the same text as before.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -51.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- Begin with the measuring part of E, so that the old state is known by your own numbers. Then A, B, C with D, and the gate last. A commit for each.
- One planted fault for each new assertion, in one browser.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.
- A gate waits for a state of the page and not for a time.

**For this change.**

- Look at each kind of page before and after, side by side, in all three themes. A value of A that looks wrong on a page is changed in one place for all, and section 7 says why.
- Gates that hold an old size get the new one, and none gets a lower floor. Section 7 lists each with its old and new value.
- The sheets stay under their limit. No limit in `verify-bundle` goes up but by at most 250 bytes for one that this change alone crosses. Name it.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, the first gate run on the draft, and `verify-mm-insp` in its wait for the end of a stroke, which -48 repairs. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Section 7 gives the table of section 2 as measured by the new gate, for the base and for the result, in all six rows.
- [ ] On every address, at 1,440 and 390 px and in all three themes, no visible text is under 12 px and none under 4.5 to 1, or 3 to 1 where it is 24 px or larger, or 18.7 px and bold. Exceptions are at most ten kinds, each with its reason. Fails when: `--fs-label` goes back to 11 px, `--ink-40` to its old value, or one rule of B to its old size.
- [ ] The same holds for what C lists, opened one after the other in each theme, and for a page whose feeds have failed.
- [ ] Text on a canvas of the simulators is drawn at 12 px or larger, as it stands on the screen.
- [ ] At 1,280, 1,440, 1,760 and 390 px no page scrolls sideways, and no text is cut off or covered that was not before, compared address by address. The bar at the foot is one line where it was one.
- [ ] `verify-cls`, `verify-vitals`, `verify-mobile` and `verify-coldboot` keep their limits. Fails when: a page moves more than before while it loads.
- [ ] The gate finds a new address without being told, names the text when it fails, and takes four minutes in CI at most.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each floor that changed is listed with its old and new value. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/`, `/live/markets`, `/live/network`, `/mempool`, `/learn/sim?p=seraphis`, `/monero/thesis`, `/operate/superstress` and `/about/sources`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared these eight pages before and after in all three themes: still the same site, the steps between the inks can be seen, nothing crowded. `director-quality` re-judged the gate: what it does not see, and what slips through its exceptions. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-contrast.mjs` says, these one after the other: `verify-contrast`, `verify-chart-legibility`, `verify-mobile`, `verify-cls`, `verify-coldboot`, `verify-nav`, `verify-shell`, `verify-markets-dom`, `verify-releases-dom`, `verify-nodes-dom`, `verify-peers`. The others are left to CI.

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

Also give: the base commit · the table of section 2, before and after · the exceptions with their reasons · where a page got higher, and by how much.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -47 (#279)

- **VERIFY.** Merged on 25 Dec as `84a0df1`, and MATCHES its section 7.
- **ANSWERS to its notes.** Note 15, the small labels that are hard to read in `classic`, is this handoff, for the whole site. The others are answered in -48.
- **FOLDS.** None.
- **NEXT** on `v7`: -52, the protocol pages from the facts.
