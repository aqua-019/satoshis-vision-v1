---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-51
branch: claude/nice-lamport-bo7jay
base: v7
status: done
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

- [x] Section 7 gives the table of section 2 as measured by the new gate, for the base and for the result, in all six rows.
- [x] On every address, at 1,440 and 390 px and in all three themes, no visible text is under 12 px and none under 4.5 to 1, or 3 to 1 where it is 24 px or larger, or 18.7 px and bold. Exceptions are at most ten kinds, each with its reason. Fails when: `--fs-label` goes back to 11 px, `--ink-40` to its old value, or one rule of B to its old size.
- [x] The same holds for what C lists, opened one after the other in each theme, and for a page whose feeds have failed.
- [x] Text on a canvas of the simulators is drawn at 12 px or larger, as it stands on the screen.
- [x] At 1,280, 1,440, 1,760 and 390 px no page scrolls sideways, and no text is cut off or covered that was not before, compared address by address. The bar at the foot is one line where it was one.
- [x] `verify-cls`, `verify-vitals`, `verify-mobile` and `verify-coldboot` keep their limits. Fails when: a page moves more than before while it loads.
- [x] The gate finds a new address without being told, names the text when it fails, and takes four minutes in CI at most.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each floor that changed is listed with its old and new value. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/`, `/live/markets`, `/live/network`, `/mempool`, `/learn/sim?p=seraphis`, `/monero/thesis`, `/operate/superstress` and `/about/sources`, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared these eight pages before and after in all three themes: still the same site, the steps between the inks can be seen, nothing crowded. `director-quality` re-judged the gate: what it does not see, and what slips through its exceptions. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-contrast.mjs` says, these one after the other: `verify-contrast`, `verify-chart-legibility`, `verify-mobile`, `verify-cls`, `verify-coldboot`, `verify-nav`, `verify-shell`, `verify-markets-dom`, `verify-releases-dom`, `verify-nodes-dom`, `verify-peers`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed, and `v7` at `c055258` and `main` at `0748b48` are in the branch. L2 may want to look first at DECISIONS 2, 4, 6 and 10, and at NOTES 1, 2, 5 and 29.
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The MODEL line of each return agreed with its pin. No fallback, no other seat, no writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 12 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Three boxes need a word:
- Box 6: `verify-vitals` was red on this machine and is green in CI, on the first run of the draft (NOTE 32). The other three are green there too.
- Box 7: `verify-contrast` took 179 s in that run, of the 240 that it allows itself.
- Box 8: two commands of section 6 did not exit 0 in the first run here. One was a fault of mine and is repaired, the other is load on this machine, and L2 has ruled on both (DECISION 18).

What `scripts/check.sh` runs was green, `verify:static` on `3aba948` and the typecheck on `e594e71`.
REVIEW: both seats in a fresh context, neither wrote any of it. `design-reviewer` ran twice at the same time in each round, with four of the eight pages each.
- `design-reviewer`, round 1, on `0869ba9`: REQUEST CHANGES twice, 6 Medium, 12 Low, and from both "still the same site, much easier to read". Medium: the paused panel on `/live/network` no longer looked paused; on a phone the plates of the candle chart's change covered candles; the simulators' picker had one row more at 1,280 px; the thesis' row of themes, the sticky line of the stressnet hub and the head of a simulator ran into a second line or into each other. All were reproduced and are repaired. Of the Low, nine are repaired and three stay, with the reason in DECISION 8 (plates on a phone, named once by each) and NOTES 6 (classic's upper inks).
- `director-quality`, round 1, on `0869ba9`: FAIL, 1 High, 4 Medium, 8 Low: "the measure itself is sound". High: a text that was made invisible was dropped without a word. Medium: what a style sheet moves was not looked at; states of the feeds that the fixtures never gave were not seen; a note that looked different from another one was skipped; a second opening in a known file was not found. It planted eleven faults of its own that all stayed green. All were reproduced. The five are repaired, and its faults are red now. Of the Low, six are repaired and two are named at the head of the gate as what it does not see.
- `design-reviewer`, round 2 (the last), on `afaacad`: APPROVE for `/`, `/live/markets`, `/live/network`, the mempool and `/future`; REQUEST CHANGES for the simulators, the thesis, the stressnet hub and the sources, with 1 High and 1 Medium; 5 Low between them. "It is still the same site", from both. High: between 769 and about 1,180 px the badges beside a simulator's title squeezed the title into a narrow column and ran out of the head. Medium: the simulators' picker needed a third row at 1,536 and 1,600 px. Both were reproduced and are repaired (`7dd373b`), and the reviewer's own scripts find nothing any more. The five Low stand in NOTES 14 to 18, as L2 ruled (DECISION 16).
- `director-quality`, round 2 (the last), on `afaacad`: FAIL, no High, 3 Medium, 11 Low. "The site itself is clean wherever I measured it. All three Mediums are holes in the gate." A skeleton excused a hidden text on every page and not only where data is awaited, and the cold boot's exception took any text that was cut away; of a `clip-path` only one side was read, and a text without a size was dropped without a word; the pattern of the answered feeds had no end, so an endpoint below one of them counted as answered. Of the thirteen findings of round 1 it found twelve gone or named at the head of the gate; the thirteenth, the time in CI, only CI can settle. The three are repaired in `3aba948`, and each was seen to fail on a broken copy. The eleven Low stand in NOTES 20 to 30 as it reported them, by L2's word (DECISION 17).
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · REQUEST CHANGES · Medium 6, Low 12 · `NetworkPage.tsx`: a-paused-panel-looks-live · `CandleCanvas.tsx`: plates-cover-candles-on-a-phone · `SimulatePage.tsx`: picker-one-row-more-at-1280 · `styles.css`: theme-row-wraps · `StressnetExplorerSection.tsx`: sticky-line-in-two-lines · `styles.css`: head-touches-its-chip · Low: `charts.tsx`: plates-on-data · `HomePage.tsx`: card-heads-out-of-line · `ColdBootConsole.tsx`: chip-runs-on-from-the-sentence, ring-words-beside-the-ring · `MarketsPage.tsx`: venue-tags-wrap · `styles.css`: hover-lost-while-a-theme-is-lit · `metaphors.tsx`: three-boxes-over-the-pendulum, doubled-question-mark · `SourcesPage.tsx`: a-line-starts-with-a-separator · `use-proto-canvas.tsx`: inks-of-its-own · classic's upper inks close, named by both
- Quality round 1 of 2 · FAIL · High 1, Medium 4, Low 8 · `verify-contrast-page.mjs`: invisible-dropped, motion-unseen, fixture-states, false-reds, disabled-spreads-to-a-section, marker-and-fill-colour · `verify-contrast.mjs`: looks-ignores-attributes, opener-per-file, themes-by-hand, widths-named-wrong, sizes-held-in-px-only, floor-hides-the-list, time-is-an-estimate
- Design round 2 of 2 · APPROVE and REQUEST CHANGES · High 1, Medium 1, Low 5 · `styles.css`: badges-squeeze-the-title-below-1180 · `SimulatePage.tsx`: picker-third-row-at-1536 · Low: `charts.tsx`: axis-plates-on-data-at-1280, first-date-cut-by-4-px · `updates.css`: a-passed-target-loses-its-green · `SuperstressPage.tsx`: an-address-breaks-inside-a-word · `styles.css`: arrows-hidden-while-a-theme-is-lit · of round 1 still there, as decided: plates-on-data on a phone, classic's upper inks, venue-tags-wrap for one venue
- Quality round 2 of 2 · FAIL · High 0, Medium 3, Low 11 · `verify-contrast.mjs`: exception-wider-than-its-reason · `verify-contrast-page.mjs`: clipped-or-scaled-away (what was left of round 1's invisible-dropped), feeds-without-an-end · Low: static-ink-under-no-preference, opener-sentence-claims-too-much, input-submit-value, blinking-dash, looks-without-fill-opacity, list-ends-at-25, low-floors, wheel-labels, a line of the evidence, time, count-not-stable
- After it, by L2's word, no third round: the three Medium repaired, each with one planted fault
- Section 6 on `3aba948` · all green but two: `verify-coldboot` 219 of 220, `ColdBootConsole.tsx`: orb-slot-under-its-floor-at-1280x800, repaired in `e594e71` · `verify-cls` 34 of 35, load on this machine, 35 of 35 in L2's run on the same commit
- CI on the first run of the draft, `d98c092` · the build and all five shards green · `aqua-gate` red for boxes 6 and 7 alone, which waited for that run
DECISIONS:
1. **What a text is, and against what it is measured.** A text is an element that holds words of its own; what a sheet writes before or after it, the mark of a list, the hint in a field, a word in a drawing and a word on a canvas count too. Its size is what stands on the screen after every scaling. Its ground is what the browser painted behind each letter: a picture of the page with the letters taken away. So a gradient, a bar of a chart or a second panel counts as the reader sees it, and a text counts with its worst part. A word that blinks counts at its faintest. A text whose ink cannot be known (under a filter, a mask or a blend) is reported and not guessed. Measured in this way the base gives the table of section 2 within a few points, so nothing contradicted it.
2. **What opens is found by the code and not by a list.** The gate knows each file that opens something (a dialog, a note, a menu, a sheet) and how many places in it do. One place more turns it red until it is given a way to be opened. Of openings that differ only in their words one of each look is measured, and each is opened. Which pages show live data the gate finds out by itself, from the sources that a page names. A request that no fixture answers turns it red too.
3. **There is one new token, `--mark`,** and no new colour: it is what `--ink-40` was in each theme before A. Marks that are no text use it, as A.3 asks for `LED_OFF`: bars, dots, rules and rings.
4. **A state that was shown by fading is shown in another way.** In the traced thesis the other panels lose their hue and stand on the page's own ground. An event outside the filter of the timeline loses its colours, an option that is not chosen and a column that waits take a fainter step of ink, a paused panel has a dashed border, and on `/future` only the marks of a date that has passed fade. The word `stale` blinks between full and .6; it went down to .2 before (1.52 to 1).
5. **Three exceptions are left, where ten are allowed:** see THE EXCEPTIONS below. What has its place on the page and cannot be seen at all is told as well, and only four kinds of that are let through. What a page does not show at all, and what is there for screen readers, passes without a line.
6. **Three values on axes are not drawn any more,** because each stood outside of its plot: `340 sat` on `/live/markets` and `7.00` on `/live/network`, which the edge of their drawing cut through or which lay on the line of dates, and `40M` on `/monero/tech`, which stood above its drawing, where no reader could see it. That one is also the only word in which a static page differs from the base; the other 27 carry the same text. The candle chart has left such values out since p3·13. No other text was dropped or shortened.
7. **What gave way where a row was too tight,** in the order that D gives: letter spacing first (the list stands below), then gaps, then the row got higher. In the heads of the panels `UPD 12s` and `· checking` have no letter spacing any more, so that they fill the places kept for them. The heads had jumped while a feed was asked, on the base too.
8. **Text in drawings keeps 12 px at every scale.** On a phone the drawings that cannot hold it are as wide as they need and are pushed sideways within their frame, as their siblings already were. Dates that ran into each other stand in two rows. Words that something crosses (sparks, the arm of the metronome, trees, the beam of the lighthouse) stand on a plate of the stage's own ground. Words in drawings stand or are gone; they do not fade. On a phone the values of an axis stay inside the plot, on opaque plates over bars and candles: the site has them there, a margin for them would be a phone's layout, and a plate that lets the bars through would take the text under 4.5 to 1.
9. **The cold boot stays at 12 px,** as C allows. Its figures keep the size that they had. On windows lower than 900 px the gaps give way first and then the globe, so that the panes keep their last lines; on the base those lay below the panes at 1,280 by 720 and 1,536 by 730 px.
10. **On a phone three rules that already stood in the code take effect again.** One of them is the strip of tabs on `/monero/…`: it stood letter by letter, 262 px high, and is one line of 38 px now that can be pushed sideways and shows its open tab. A phone's layout is out of scope, so this is for L2 to see.
11. **Selected text counts too.** In `phosphor` it stood at 2.56 to 1; it takes that theme's brightest ink now.
12. **The bar for missing data stays at 12 px** and has no letter spacing, so that it keeps its one line at 1,440 px.
13. **The gate runs the site as a reader without view transitions gets it,** which is also how Tor Browser shows it. Chance has a seed, the clock is held from the first moment, and a theme is changed by the site's own switch on the open page. Charts that are only drawn once a reader gets to them are drawn.
14. **The five shards are spread anew,** because the gate takes minutes now. The file allows 460 s for each. On the first run of the draft they took 438, 472, 470, 443 and 460 s, so two are a little over it (NOTE 33).
15. **Ruled by L2 on 26 Dec 2026 (UTC):** `v7` at `c055258` and `main` at `0748b48` come into the branch before the second review, so that section 6 runs once, at the end. `/future` and the Outlook are in the gate, and what is left there may be repaired in place. Of the three notes that -48 left for -51 only the Outlook's inks belong here; `overflow-x: clip` and the width of the fallback font go to a later handoff. And as an exception to section 4, limited to that one push: the branch was pushed as a backup before the second review, without a pull request.
16. **Ruled by L2 on 26 Dec 2026 (UTC), during the second review:** the two repairs of that round are finished and pushed; after them only what is Medium or higher is repaired, and what is Low goes into NOTES, because the new pages of V7 replace these layouts. The widths are 390, 1,280, 1,440 and 1,760 px and no others. The second round looks only at what changed since the first. Then, once: fetch, merge what moved, all local gates, section 7, push, the draft. Every step is pushed.
17. **Ruled by L2 on 26 Dec 2026 (UTC), after the quality seat's second report:** its Low findings go into NOTES as reported, neither reproduced nor repaired. For the three repairs in the gate one planted fault each is the proof. There is no third review. Then section 6 once, section 7 and the draft.
18. **Ruled by L2 on 26 Dec 2026 (UTC), after the first run of section 6:** the red of `verify-cls` is load on this machine and is not measured any further. The cold boot takes the gap of 5.5 px, with one run each of `verify-coldboot` and `verify-contrast`. The rest of section 6 does not run again: a gate that was green once on this branch counts, NOTES name what did not run on the last commit, and CI runs all of them. No new round of review, no new walk. If CI shows a red, only that one is repaired.
LEDGER-LINE: none proposed
INFERRED: 0 of 9 corrected by L2 so far; the brief leaves these open.
- `Every address of the site` means the 58 that the site can show by its routes, tabs, simulators and protocols, with one transaction's page and one address that leads nowhere among them. What a transaction can look like else (unknown, paid out by a block) is opened with what C lists.
- `Exceptions` are kinds of texts that may be fainter. That a control which cannot be used needs 3 to 1 is a rule of B; it is listed among them all the same.
- `24 px or larger, or 18.7 px and bold`: bold is a weight of 700 and more.
- `As it stands on the screen` includes the scale of a drawing, a transform and a zoom, and not the density of the screen.
- `No text is cut off that was not before` was compared at 1,280, 1,440, 1,760 and 390 px, with feeds that answer and with feeds that stopped.
- `The bar at the foot` is one line at 1,440 px and up, and three at 1,280 px but on the mempool's pages, as before.
- `A page moves more than before while it loads` was compared with answers that take 900 ms, and once with web fonts that come 700 ms late (NOTES 5).
- Hidden text for screen readers is no visible text. Neither is what the reader cannot bring into view.
- `The headings stay` means the steps of the scale from `--fs-h6` up.
SCOPE SWEEP: 73 files beside this one. `app/src/`: the sheets `styles.css`, `styles-theme.css`, `styles-legibility.css` and `updates/updates.css`; 16 files of `protocols/`; 32 of `pages/`; the cold boot (3); `design/` (5) and `NavTop.tsx`. Most of them are one or two inline sizes. `app/index.html`: one size of the page without a script. Gates: `verify-contrast` (rewritten) and its new part `verify-contrast-page`; new floors in eight others; `scripts/ci-shards.mjs`. Not touched: `OutlookTab.tsx`, `nav/ia.ts`, the components of `updates/`, `api/`, and every word of the site.
DISCLOSED:
- **The session's branch was moved before the work began.** It stood at `2f25a45`, a state of `main`, without a commit of its own, and was moved to `84a0df1` by a fast-forward.
- **Three merges came in:** `main` at `0bf9508` (#280), then `v7` at `c055258` (#282) and `main` at `0748b48` (#281). None had a conflict, and each is what git made by itself. `SITE_PR` and the LOG stand as `main` has them.
- **The branch was pushed once before the gates were through,** as a backup, by L2's word (DECISION 15).
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Faults of mine that my own checks found, and that are repaired:** the icons of the phone's bar had kept `classic`'s grey in the other two themes; the traced thesis let the page shine through its panels; the gate put the site's bars back before it took its picture, so that a bar could stand behind a text on the phone; the exception for `STALE` was too wide, because a sentence that happened to have the word was enough for it; two circles in the balance's drawing took a mixed colour that an old browser does not know, which `verify-legibility` forbids.
- **Two holes in the gate were found by hand after the first review,** by moving the pointer over everything, by using every control inside the pages and by scrolling: a sheet that scrolls was laid open without the ground around it, and 89 labels of the mempool's charts were not measured, because those are only drawn when they come into sight. Both are closed, each with a planted text. No text on the site was too faint because of them.
- **The panels' heads were touched once more after the gate was done** (`05ca81f`), because looking at the pages for the review showed that they jump.
- **The finding High of the second round was mine and none of my checks saw it.** It came with `47ef8a5`. Layouts were compared at 1,280, 1,440, 1,760 and 390 px, and it lay between 769 and about 1,180 px. No gate holds it: `verify-contrast` does not see a text out of its box.
- **Section 6 found one more fault of mine.** `verify-coldboot` wants 400 px for the place of the globe at 1,280 by 800 px. Since `afaacad` it had 393.9, because the badge after the sentence about Dandelion++ had got a line of its own (a Low finding of the first round), and I had not run that gate again after it. The gaps between the rows of a pane give way a little earlier now, 5.5 px in place of 7.2 at that window, and the globe has 405 px. From 900 px of height up nothing changed. The gate's floor is as it was.
- **Two figures that I gave Aqua during the session were wrong.** `verify-resilience-dom` is red in 3 of 6 runs in this container, on the base as well as on the result, and not in `4 of 7` and `2 of 5`. And the texts over other texts on the base, outside of the Updates page, are fewer than the `19 pairs at the desk and 72 on the phone` that I named: my script had counted some that lie side by side. The right figures stand below.
- **Two texts that were cut off on a phone before are whole now,** in the panel of the node population on `/live/network`: `not coordinates.` and `blocks behind`. The panel is 36 px higher there and reserves that height, so nothing jumps.
- **Chromium 148.0.7778.96** was downloaded into the scratch folder, because the container's own browser is another one than CI's. Nothing was installed in the repo.
- **One run of the gate on the untouched site timed out in one look,** at the panels of `/live/network` that are made to fail, on a phone. 480 repeats of that look, 400 of them beside a full run of the gate, did not bring it back, and no full run since then had it. The cause is not known. Should CI show it, it is a fault of the gate and not of the page.
PR: #283, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/283. It was opened on `d98c092`, and after it came section 7 and its boxes alone
LOG-LINE:
- XMRIRISH-20261225-51 · done · v7 — text that can be read on every page: no text under 12 px and none fainter than 4.5 to 1 on all 58 addresses, in what opens and with feeds that stopped, at 1,440 and 390 px in the three themes, where half of the texts were too small and up to 45 % too faint; `verify-contrast` measures some 14,000 texts per theme as they stand on the screen, names the page, the text and the value, and finds a new address by itself
NOTES: for L2 and the next handoffs
1. **`CLAUDE.md` still says that above 720 px the floor is 11 px.** It is 12 px everywhere now. By its own rules that file is a matter for the release.
2. **`verify-chart-legibility` runs in no shard of CI.** It was red on the base (57 passed, 7 failed), is renewed and green now, and could be wired in. What it holds for the drawings `verify-contrast` holds as well, at two widths.
3. **At the end of every page on a phone half of the bar at the foot stands under the tab bar:** 10 of its 20 texts at 390 px, all 20 at 720 px, on the base too. `styles.css:2346` gives the room only to the short form of the bar. It was left because a phone's layout is out of scope.
4. **`verify-resilience-dom` part C reads the fallback 1.5 s after the load** and does not wait for it. In this container it is red in 3 of 6 runs, on the base as on the result; in CI it is green. `verify-markets-dom` is red on a busy machine for the same kind of reason, as -47 said in its NOTES 12. So is `verify-cls`: it reads the panel of the nodes 3.0 s after the load, and here that panel had its figures after 2.1 to 3.3 s, on the old site after 2.5 to 3.7 (12 loads each).
5. **Web fonts that come late move two pages more than before on a phone.** With fonts 700 ms after the first paint `/monero/legality` scores 0.110 (0.067 before) and `/monero/thesis` 0.096 (0.001 before), because their first sentence has one line more or less in the fallback face. With fonts that are there in time nothing changed. L2 has given the width of the fallback font to a later handoff; these two pages are its test.
6. **In `classic` the upper steps of ink are close:** 1.14 and 1.15 to 1 between neighbours, where the other two themes have 1.37 to 1.45. Both reviewers named it. The values are the ones of A. There is room only above, by brightening `--ink-100` and `--ink-80`.
7. **The accent in three canvases is not orange.** `resolveAccentData()` in `seraphis.tsx`, `ospead.tsx` and `cuprate.tsx` takes `#rrggbb` only. The token is registered as a colour, so the browser answers `rgb(255, 122, 26)`, and the drawings fall back to another accent or to white. The base does the same.
8. **Without a script the drawing on `/learn/sim` cannot measure its width,** so its 15 words stand at 11.6 px at 1,440 px and at 7.1 px at 390 px (6.5 before). It is the only drawing of a simulator in a static page.
9. **Words and figures that are wrong or odd, seen on the way** and left, because the words are out of scope: the heading of the fifth brief on `/monero/thesis` shows `&amp;` as it is written (`thesisData.ts:180`); `NetworkPage.tsx:500` prints a share as `80.95238095238095%`; the Jamtis drawing says `CHECKSU`; the cold boot's log says `routes · 17 static`.
10. **Seen on the base too, and left, because a phone's layout is out of scope** (all at 390 px): the two side panels of the simulator of stealth addresses break letter by letter; `XMR · ZEC · BCN…` is cut; `0.04% spr` and its neighbours stand 13 px out of their box; `PARTNER` touches the text beside it on `/operate/peers`; the kicker of brief V runs under `CLOSE ×`; the 16 tiles of the decoys' drawing stack as squares of 334 px. In `indigo` and `phosphor` every tab of the bar wears the accent, so the open one stands out only by its icon.
11. **The cold boot, on the base too:** in a window 657 px high two of its panes end 36 and 28 px below their frame (97 and 17 on the base); on a phone the first four lines of the log have rolled out of theirs, and `decoys sampled …` is cut.
12. **Some marks went brighter with the label that they stand beside,** because both take `--ink-60`, in `classic` alone: the dot before each source's name (62 places), the ring for `Unclear` on `/monero/legality`, Bytecoin's line on `/monero/origin`, and one dot of the journey.
13. **Four heads of `/live/network` still get 20 px higher on a phone** while `· checking` is shown (six on the base). On a desk none does.
14. **At 1,280 px the values of an axis stand on plates over the data** in eight charts of half a page's width, six on `/live/network` and two on `/live/markets`. They have that place on the base too, where the bars hide them. `yInside = W < 420` in `charts.tsx` (three times) with 400 in place of 420 would give them the margin that they have from 1,366 px up. Low, from the second round, not tried on the final tree.
15. **On `/future` a target whose date has passed has a grey mark in the list,** while its mark on the timeline keeps the green, faded. Its shape still tells it from an outside date. `updates.css`, `.u-targets li[data-past]`: the mark could keep the colour of its kind at .6. Low, from the second round.
16. **The first date of the ratio chart loses 4 px at 1,280 px** (12 px on the base), and `Kraken (UK/EEA)` has `·DELISTED` on a second line at every desk width. Both Low, both better than before.
17. **On a phone the address of the repository on `/operate/superstress` breaks inside a word** (`eigenwalle/t-core`), where it broke at the hyphen before. Low.
18. **While a theme of the thesis is lit the arrows no longer show across the panels that went dim,** because those stand on the page's own ground now. Low.
19. **Seen on the base too:** the badges `COINGECKO` and `SESSION` touch each other on the card of the market cap.
20. **The gate, from the quality seat's second round, all Low and as reported (20 to 30).** `verify-contrast-page.mjs`: an ink that a sheet gives only to readers who have not asked for less motion, without an animation, is not seen and not named. No text of the site differs that way.
21. `verify-contrast.mjs`: its head promises red for "one more place in the code that opens something". `role={"tooltip"}` and a `role="dialog"` behind a plain button, both faint, stayed green.
22. `verify-contrast-page.mjs`: the word on an `<input type="submit">` is not measured and not named. The site has none.
23. `verify-contrast-page.mjs`: a lone `—` that blinks to .05 is taken for a mark and called good.
24. `verify-contrast.mjs`: two notes that differ only in `fill-opacity` may count as the same look. Read in the code, not shown failing.
25. `verify-contrast.mjs`: a list in a failure ends after 25 lines. In one of its runs two real faults stood behind "… and n more".
26. `verify-contrast.mjs`: some floors for the number of texts are low: 300 for what opens, 1,000 without data and 500 in motion, against about 1,700, 5,300 and 2,000 real ones.
27. `verify-contrast.mjs`: the wheel's labels on `/future` would be excused if all of them stayed invisible. `verify-future` catches that.
28. The evidence that I gave the seat said that only four kinds of unseen texts are let through. What is not shown (4,173 times) and what is for screen readers (266) passes silently as well; DECISION 5 says so now.
29. **The time of the gate:** the seat's runs took 205 to 333 s on a busy machine here, against the 240 s that it allows itself in CI. In CI it took 179 s on the first run of the draft.
30. `verify-contrast.mjs`: the number of texts is not quite stable; one line gave 13,628 instead of 13,630.
31. **What did not run on the last commit.** `e594e71` changes the gaps of the cold boot on low windows, and nothing after it touches the site. On it ran the typecheck, the build, `verify-coldboot` and `verify-contrast`. On the commit before it, `3aba948`, ran the rest of section 6, green: `verify:static`, `verify:bundle`, the gates of `api/`, `verify-chart-legibility`, `verify-mobile`, `verify-nav`, `verify-shell`, `verify-markets-dom`, `verify-releases-dom`, `verify-nodes-dom`, `verify-peers`, and `verify-cls` in L2's hands. The other browser gates were green on earlier states of this branch, `verify-orb` and `verify-failure` last on `afaacad`. Never run here: `verify-mm-insp`, `verify-perf` and `verify-redirects --live`. All of them were green in CI on the first run of the draft. CI runs all of them on the last commit but `verify-chart-legibility`, which is in no shard (NOTE 2).
32. **`verify-vitals` is red on this machine** in 3 of its 22 lines: `/live/mempool` blocks for 429 ms, of 300, and `/future` for 558, of 400, with its first large paint after 3,108 ms, of 3,000. It reads the clock of the machine, and the old site was not measured beside it. In CI, on the first run of the draft, it is green: 22 passed. `/live/mempool` blocks for 11 ms, of 300, and `/future` for 54, of 400, with its first large paint after 2,644 ms, of 3,000.
33. **The shards of CI take longer.** The longest took 472 s on the first run of the draft, and 433 s on the last run of `v7`. `ci-shards.mjs` plans with 460 s for each; two are over it, by 12 and 10 s. No gate holds that figure and all are green, so nothing was changed for it. The next gate that is added needs a sixth shard, or a new spread.

KNOWN LIMITS (also in the pull request):
- **Only Chromium,** 148 as in CI. No Firefox, no Safari, no real phone, and no reader with weak eyes. The contrast is the ratio of WCAG 2, which says little about thin letters.
- **The gate measures at 1,440 and 390 px.** At 1,280 and 1,760 px every address was measured by hand: 85,752 texts in the three themes, none under 12 px and none too faint. Two labels in the mempool's drawing at 1,760 px came out at 1.02 to 1 in the first picture, because the drawing paints a part only when it comes into sight, on the base too; a moment later they stand at 10 to 1. Widths between those four were not compared; the finding High of the second round lay there. That a rule has no size under 12 px holds at every width (`verify-legibility`).
- **All feeds were fixtures.** A figure from the real server can be longer than those and take a line more.
- **A simulator is looked at four times, 2.5 s apart.** What comes later or for a moment only is not seen. By hand the 21 simulators and the address of one that does not exist were watched for 48 moments each: 2,565 texts, the lowest at 4.53 to 1.
- **What the gate does not see** stands at its head: a text over another one, out of its box or under a bar wherever the page stands; a veil that a text shows through; letters that are part of a picture; what only comes when a control inside a page is used, and the ink of one that has the pointer or the focus; a page without its script; any other width. By hand: every control inside the pages was used once (1,702 of them, 1,042 new looks), and the pointer and the focus were put on everything (83,000 texts each): nothing too small or too faint. Texts over each other and out of their box were compared with the base at four widths.
- **The pages are a little higher:** 3.0% at 1,440 px, 2.5% at 1,280, 1.1% at 1,760 and about the same on a phone, on average. The table is in section 7.
- **On a phone the tabs of `/monero/…` look different:** one line that is pushed sideways, where they stood letter by letter (DECISION 10).
- **Two rounds of review were the limit.** What was repaired after the second one was not seen by a fresh pair of eyes: the badges beside a simulator's title and the rows of the picker, which the reviewer's own scripts find in order now; three holes in the gate, each proven with a planted fault; and the gaps of the cold boot on windows lower than 900 px.

BASE COMMIT: `84a0df1` (the #279 merge), the head of `v7` before the work. It came to `c055258` (#282) while the work went on, and that is in the branch.

THE COMMITS, in the order of section 4:

- `9485bfb` the measuring part of E, with this file · `02c888b` A · `7a8ef5f` B · `47ef8a5` and `82c3aa0` C with D · `dba279b` E, the gate
- `2fc1f14` the merge of `main` at #280 · `05ca81f` the panels' heads keep their height · `0869ba9` a watermark is excused only by the head of its panel · `4818696` the merge of `v7` at #282 · `e9c37d3` the merge of `main` at #281
- `af703ad` and `afaacad` what the first round of review found, in the gate and on the pages · `7dd373b` and `3aba948` what the second one found, on the pages and in the gate
- `e594e71` the red that section 6 found in the cold boot · after it only commits of this report

THE TABLE of section 2, before and after, both measured by the new gate:

| | Base: texts | under 12 px | too faint | Result: texts | under 12 px | too faint |
|---|---|---|---|---|---|---|
| 1,440 px, `classic` | 12,829 | 6,586 (51.3%) | 5,779 (45.0%) | 14,269 | 0 | 0 |
| 1,440 px, `indigo` | 12,829 | 6,586 (51.3%) | 1,748 (13.6%) | 14,269 | 0 | 0 |
| 1,440 px, `phosphor` | 12,829 | 6,586 (51.3%) | 1,736 (13.5%) | 14,269 | 0 | 0 |
| 390 px, `classic` | 12,193 | 127 (1.0%) | 5,445 (44.7%) | 13,629 | 0 | 0 |
| 390 px, `indigo` | 12,195 | 127 (1.0%) | 1,505 (12.3%) | 13,631 | 0 | 0 |
| 390 px, `phosphor` | 12,195 | 127 (1.0%) | 1,491 (12.2%) | 13,631 | 0 | 0 |

Too faint means under 4.5 to 1, or under 3 to 1 where the text is large. The base is `84a0df1`, the result `e594e71`. All 58 addresses were measured, where L2 took 45. The result has more texts because the second half of the Updates page (#282) came in with a merge; before it both had some 12,680.

THE EXCEPTIONS, with their reasons:

| | What | How faint | How often | Why |
|---|---|---|---|---|
| 1 | `STALE`, written large across a chart whose feed stopped | 1.04 to 1 and up | 54 | a watermark: the head of the same panel says it in an ink that can be read, and the gate looks for that word there |
| 2 | a control that cannot be used right now | 3 to 1 at least | 52 | the rule of B |
| 3 | a mark that blinks, the `●` at the foot | down to a fifth of its strength for a moment | 456 | it is no text, and the word beside it says the same |

What has its place and cannot be seen at all, by name: a link past the menu or a list, which shows itself with the focus (456 times) · the wheel's labels of the other stages on `/future` (66 times) · the body of a panel whose data is awaited (228 times) · the first lines of the cold boot's log on a phone (12 times). Anything else that is there and cannot be seen turns the gate red.

WHERE A PAGE GOT HIGHER, and by how much, live feeds, all addresses:

| Width | On average | Most, in px | Most, in per cent |
|---|---|---|---|
| 1,440 px | +3.0%; 29 of 58 addresses higher, none lower | `/about/terms` +633 (8%) · `/operate/superstress` +561 (7%) · `/learn` +483 (7%) · `/operate/mine` +415 (9%) · `/learn/timeline` +393 (6%) | `/future/protocol?p=fcmp` 1,433 → 1,626 (13%) · `/monero/origin` 3,389 → 3,758 (11%) · `/operate/mine` 4,456 → 4,871 (9%) · `/monero/tech` 1,739 → 1,898 (9%) · `/monero/comparison` 1,365 → 1,487 (9%) |
| 390 px | −0.2%; 25 higher, 30 lower (+0.6% without the thesis) | `/about/terms` +2,342 (18%) · `/operate/superstress` +1,270 (10%) · `/learn` +953 (7%) · `/about/site` +877 (11%) · `/operate/mine` +864 (11%) | the same, and `/live/markets/thesis` 7,872 → 8,674 (10%) |
| 1,280 px | +2.5%; 29 higher, none lower | `/about/terms` +539 (7%) · `/learn` +458 (7%) · `/operate/superstress` +408 (5%) | `/future/protocol?p=fcmp` 1,454 → 1,643 (13%) · `/monero/comparison` 1,352 → 1,508 (12%) · `/future/protocol?p=cuprate` 1,127 → 1,253 (11%) |
| 1,760 px | +1.1%; 29 higher, none lower | `/operate/superstress` +254 (3%) · `/about/terms` +188 (2%) · `/live/markets` +178 (6%) | `/live/markets` 2,976 → 3,154 (6%) · `/monero/thesis` 3,412 → 3,584 (5%) |

The other addresses fill the window and do not scroll as a whole. `/monero/thesis` is half as high on a phone, 11,610 → 6,253 px, because its last grid stood letter by letter there (DECISION 10). Both sites were measured in CI's browser.

THE LAYOUT AGAINST THE BASE, address by address, at 1,280, 1,440, 1,760 and 390 px:

Against `v7` at `c055258`, which is the base with the Updates page of -48. No page scrolls sideways at any of the four widths. The bar at the foot is one line at 1,440 and 1,760 px on all 58 addresses, at 1,280 px one line on the two of the mempool and three on the others, as before; on a phone it has 4 lines where it had 5. All four widths together, old → new: texts that are cut off 102 → 25 (20 of the 25 are the repository's name in one table of `/future` on a phone), out of their box 24 → 13, over another text 177 → 15. Not one of those that are left is new. With feeds that stopped: the same, and the bar for missing data is one line at 1,440 px where it had two; it lies over the first line of the page, as before. The words of every address were compared too, at 1,440 and 390 px: beside the three values of DECISION 6 only values are gone that lay wholly outside of their drawing before, and the numbers of the old ring in the drawing of FCMP++, which go now where they faded.

ROWS THAT TAKE ONE LINE MORE, because spacing and gaps could not help: the right side of some panel heads on `/live/markets` and `/live/network` goes below the title (five heads at 1,440 px, thirteen at 1,280, one at 1,600, none from 1,760 up) · on `/monero/thesis` the figures `1099-DA …` (1 → 2 lines at 1,280 and 1,440), `Rodriguez …` (1 → 2 from 1,760) and `76,000 readers …` (3 → 4) · the links of `/future/protocol?p=fcmp` (5 → 6 rows) · the caption of `/operate/mine` at 1,440 px (1 → 2) · two captions of the quotes at 1,440 px.

LETTER SPACING THAT GAVE WAY, in em: heads of panels .16 → .05 at a desk, `UPD …` .08 → 0, `· checking` → 0 · the bar at the foot .05 → .02 · titles of small charts .16 → .04 · `SOON` .18 → .10 · heads of the rail .2 → .1 · the source badges on the globes .14 → 0, `ILLUSTRATIVE` .14 → .06 · `.kicker` .16 → .14 · the names of the cards on the home page .18 → .14 · simulators: names in the picker .1 → .06 and their second line .04 → 0, heads of the panel .22 → .1, badges .14 → .06, names of values .06 → .02, the figure's line .18 → .1 on a phone, the counts of view tags 0 → −.025 · the thesis: kickers .1 → .04, sources .07 → .02, chips .1 → .02, `FULL BRIEF` .1 → .04, the row of themes .12 → .04 and .1 → .02 · the stressnet hub's line .1 → .02 and its sentence .04 → 0 · protocol cards .12 and .16 → .04 and .08, names in their drawings .18 → .06 · the state of an attack .14 → .06 · glosses of the sources and dates of the journey .04 → 0 · dates of the candle chart on a phone 0 → −.03 · one line of the cold boot and the links of the peers 0 → −.01. Columns that grew: names of the sources 150 → 164 px, dates of the journey 200 → 204 (its gap 24 → 20), venues 130 → 172.

FLOORS, old → new. None went down.

| Gate | Old | New |
|---|---|---|
| `verify-legibility` | `--fs-label` clamp(11px, 0.74vw, 12px) · `--fs-mono` clamp(12.5px, 0.9vw, 14px) · `--fs-body` clamp(14px, 1vw, 16.5px) · `--fs-chart-tick` 11 px | clamp(12px, 0.86vw, 13px) · clamp(13px, 0.95vw, 14.5px) · clamp(15px, 1.1vw, 17px) · 12 px |
| the same | sizes in drawings: 11 in nine files | 12 in every `.tsx`; section 7b is new and reads every size of the sheets and the canvases, 234 in all |
| `verify-chart-legibility` | 11 px at 1,440 px, the marked drawings | 12 px, every drawing |
| `verify-markets-dom` | labels of the hero and marks of events 11 px | 12 px. In the view of 7 days the hour may stand on a line of its own |
| `verify-releases-dom` | 11 px | 12 px |
| `verify-nodes-dom` | 12 px `or the token` | 12 px, the panel's head included |
| `verify-mobile` §6 | 22 small texts in drawings are allowed | none |
| `verify-coldboot` §L | five exemptions, 12 px `or the token`, 20 texts at least, a wait of 2.5 s | no exemption, 12 px, 40 texts at least, a wait for the state; the splash with the texts of its drawings |
| `verify-multiline` §6 | names at the edge of a plot 11 px apart | 13 px |
| `verify-contrast` | classic's `--ink-80` 5.79 and `--ink-60` 3.0 to 1 on a panel | 6.75 and 5.89, and `--ink-40` 4.80. All else in it is new |

EACH ASSERTION, SEEN TO FAIL once on a copy with a fault in it. The first rows are `verify-contrast`:

| Where | The fault | What the gate said |
|---|---|---|
| §2 to §6, sizes | `--fs-label` back at `clamp(11px, 0.74vw, 12px)` | at 1,440 px in every section and theme: 4,237 of 12,676 texts under 12 px (33.4%) * |
| §2 to §6, contrast | classic's `--ink-40` back at an alpha of .32 | `classic` in every section, at both widths: 2,531 texts (20.0%) at 1,440 px, `“· monero.fail” 1.71 to 1`, and `--ink-40 1.74 to 1` in §8 * |
| the same, one rule each | the simulators' steps back at 10.5 px; the menu's notes at 10 px; the bar `OFFLINE` at 11 px; a label of the cold boot at 11 px; the palette's empty line in `--ink-20`; the dates that have passed on `/future` faded again | each with page, text, size and value, as `/learn/sim · div.proto-step.done > p · 10.50 px`, `/future · li > a · 2.78 to 1` |
| the same, marks of a list | the marks on `/future` in `--ink-20` | `disc` 1.30 to 1, `decimal` 1.26 |
| §1 addresses | a page in the router that is on no list | `/unlisted` |
| §2 a new address | a new tab under `/monero/…`, first line at 11 px in `--ink-20` | nobody told the gate: `/monero/planted · div > p · 11.00 px · 1.22 to 1 · “A new page 0”` |
| §1 what opens | a new file with a pop-up; a file that opens nothing any more; a third opening in `NavTop.tsx` | `design/NewPop.tsx: 2 places, and 0 are known` · `TechTab.tsx: 0 places, and 1 are known` · `NavTop.tsx: 3 places, and 2 are known` |
| §1 themes, answers, fills | a fourth theme; a request without an answer; a text with a fill of its own | `it offers classic, phosphor, indigo, slate` · `/api/pulse` · `styles.css` |
| §2 every address, with something to show | one address left out in one theme; `/about/terms` emptied | `/learn: 4 looks` · `/about/terms` by name |
| §2 to §6, what cannot be seen | seven headings made invisible, in two ways; a text cut away by its box | each by name: `invisible by div > div.kicker` |
| §2 to §6, what moves | the path line breathes down to a quarter | `“Network nominal”, at the faintest that it gets` 1.29, 1.49 and 1.46 to 1 |
| the same, only where the reason holds (second round) | the table of venues left behind its skeleton although its feed has answered; the word of the cold boot's button pushed out of it | `“Kraken” · invisible by a skeleton` and the rest of the table · `“Enter ▸” · cut away by div > button.proto-btn` |
| the same, cut or scaled away (second round) | `clip-path: inset(0 100% 0 0)` on the titles; `scale(0)` on a line of a panel's head | `/live/markets · “where XMR trades” · cut away by div > h1.serif` · `“XMR · ZEC · BCN …” · without a size` |
| §1 answers, below a known address (second round) | a panel on `/operate/mine` that reads `/api/xmr/network/hashrate` | `/api/xmr/network/hashrate?range=1d` |
| §3 looks | notes that look different from their siblings, in `--ink-20` | `note on a chart 7` 1.23 to 1 · `what a block pays` and `a transaction in a block` 1.37 to 1.40 |
| §3 openings | the class renamed that a note needs; the palette left out in one theme | `each of the 18 was open` · `/live/markets · palette` |
| §4 feeds that stopped | nothing says any more that a feed stopped; the line of a page that still loads in `--ink-20` | `0 addresses whose feeds stopped` · `it is still loading · “loading…”` 1.22, 1.32 and 1.40 to 1 |
| §5 the simulators | the bloodhound's words and one line of a canvas at 11 px; one simulator seen three times instead of four | page, moment, text and size · `the smallest 11.00 px as it stands on the screen` · `/learn/sim?p=silo` |
| exceptions | eleven kinds; the word `stale` gone from the heads of the panels; the wheel's labels not named | `11 kinds of exception` · every watermark by name (1.04 to 1), none excused · the labels by name |
| §7 the measure | 44 texts and marks on an empty page, right and wrong ones; then 52 faults in the measure itself, one at a time | each of the 52 turned one or more of the 44 red |
| §8 the inks | classic's `--ink-80` at .87; indigo's `--ink-60` from a token that nobody declares; the ink of a selected text | `6.01 to 1 (at least 6.70)` · `the four steps can be told apart: 1.41, 1.00, 2.08` · `2.93 to 1 (at least 4.5)` |
| §9 a theme on the open page | another `--surface-ground`; panels half transparent; a switch that does not switch | each of its four lines |
| the time in CI | the clock moved on by minutes, with `CI=1` | `it took 243 s, of 240 at most` |
| `verify-legibility` | each of the four tokens back; 11 px in `styles.css`, on a canvas and on an attribute; the rules renamed | each by file and line · `23 sizes read` |
| `verify-chart-legibility` | 11 px in place of 12 in all sheets and six inline sizes; the emission chart without words | `31 labels, none under 12px` · `draws at least one chart` |
| `verify-markets-dom` | `--fs-label: 11px`; an hour without its day in the view of 7 days | 1,104 labels and 22 marks under 12 px · the pattern of the dates |
| `verify-releases-dom`, `verify-nodes-dom`, `verify-mobile`, `verify-coldboot` | 11 px in the sheets | §6 · `every text ≥ 12` · §1 and §6 · §L with 8 texts, and the splash at 360, 390 and 430 px |
| `verify-coldboot` §L, how many | the home page without content | `Home has texts to measure: 1 (need ≥40)` |
| `verify-multiline` §6 | the distance back at 11 px | `min observed: 11.00` |

\* Seen on the tree before `v7` at `c055258` came in, so its number of texts is the one of that day.

WHAT `verify-contrast` LOOKED AT in its last run, on `e594e71`: 162 assertions, all green, in 208 s on this machine. In CI it has one more, its own time.

| Section | What | Looks and texts per theme |
|---|---|---|
| §2 | 58 addresses at rest | 14,269 texts at 1,440 px, 13,631 at 390 px |
| §3 | what opens: 24 places in 16 files, 23 kinds at 1,440 px and 21 on the phone | 53 looks, 1,717 texts · 50 looks, 1,723 texts |
| §4 | no data: 7 addresses whose feeds stopped, 11 that never had an answer, feeds that are still asked, panels that failed, a page that did not load and one that still loads | 22 looks, 5,744 texts · 22 looks, 5,284 texts |
| §5 | the 21 simulators and the address of one that does not exist, at 4 moments each | 31 to 36 looks, 2,088 to 2,351 texts · 30 to 35 looks, 1,997 to 2,249 texts; 1,366 times a text on a canvas, the smallest 12.00 px |
| §6 | the cold boot | 357 texts · 175 texts |
| §7 | the measure itself, on an empty page | 44 texts and marks, right ones and wrong ones |

THE `verify` SKILL, in Chromium 148 with the built site of `7dd373b` (after it only the gate changed, and the gaps of the cold boot on windows lower than 900 px), at 1,760, 1,440 and 390 px, with a real pointer and a real clock, and feeds from fixtures that answer after 300 ms. Each page was seen in all three themes, chosen in the design panel. Everywhere: nothing scrolls sideways, the bar at the foot is one line at a desk, and the console is quiet but for the 404 of one block's weights, which the fixture gives.

- `/` · first visit with a clean profile: the cold boot's console, then Enter (tapped on the phone), then the home page.
- `/live/markets` · by the menu, on the phone by the tab bar. The pointer on a candle opens its note (`2026-12-20 16:00Z O $412 H $421 …`).
- `/live/network` · by the command palette. The pointer on a chart gives its value (`6.42`).
- `/mempool` · typed, leads to `/live/mempool`. A mined block opened, its sheet read in the three themes, closed.
- `/learn/sim?p=seraphis` · typed. `FCMP++ SLOT · PROJECTED` pressed, it is the one that is chosen then; the drawing watched for some seconds.
- `/monero/thesis` · by the menu. A theme pressed, five panels lit and the others read beside them; brief II opened, closed with Escape.
- `/operate/superstress` · by the palette. A fold opened.
- `/about/sources` · typed, scrolled.
- Broken on purpose: `/live/markets` with feeds that fail shows the bar `DEGRADED` in full, and the page stays readable behind it.
- For the two repairs of the last round, `/learn/sim` once more at 390, 1,280, 1,440 and 1,760 px: all 21 simulators picked one after the other, nothing cut off, the picker in two rows; `?p=nosuch` says `NO SUCH SIMULATOR`; the window made narrow while the page loads.

UNVERIFIED: live data, because every feed was a fixture; a real phone; another browser. The pictures were looked at and are not kept in the repo.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -47 (#279)

- **VERIFY.** Merged on 25 Dec as `84a0df1`, and MATCHES its section 7.
- **ANSWERS to its notes.** Note 15, the small labels that are hard to read in `classic`, is this handoff, for the whole site. The others are answered in -48.
- **FOLDS.** None.
- **NEXT** on `v7`: -52, the protocol pages from the facts.
