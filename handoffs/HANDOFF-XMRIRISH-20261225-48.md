---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-48
branch: claude/affectionate-turing-gqqoei
base: v7
status: in_progress
archived: false
mode: normal
outcome: "`/future` is whole: the curves, the work and its people, who is ready, what is funded, the live wire and what happens next, each from the daily file of facts, and nothing about the upgrade on that page or in the Outlook under it is typed into the code."
written_by: cowork
owner: claude-code
---

# HANDOFF — U-2 · the Updates page, second half

Base: `origin/v7` at `84a0df1` (`84a0df1611ead6138f0838d83cf22d39ffb81ed4`, the #279 merge). `git fetch origin`; if it is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-48.md` first. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, until V7 is released. Two other sessions work at the same time: -50 on `main`, under `api/` only, and -51 on `v7`, on how readable the text is on every other page.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Whoever wants to know who does what, and what moved today, finds it on one page.**
- **The page keeps itself current.** New facts from the daily checks show by themselves, down to the rail, the drawings and the Outlook.
- **What the checks do not say, the page does not say.**

## 2 · CONTEXT

Decided by Aqua: `docs/v7-mockups/updates.html` is final. On 25 Dec he approved the look of `Who is ready`, `What is being funded` and the third strength bar, as D and E describe them. The same day he ruled that every figure and detail about the upgrade comes from the scheduled checks (R-14, which -50 adds to the ledger). The five protocol pages move in the menu from Learn to Updates.

- **The new facts file** is `data/updates.json` of `aqua-019/irishupdates` at commit `ec2f698efe09016f9c5cc07828ce0e8d9ec6b5ce`: 89,380 bytes, 22,700 gzipped. To the keys of the snapshot it adds `phases` (the rail), `curveText`, `drawings` and `protocols`. `SHAPE` in `scripts/check-core.mjs` there gives their form, and the README says what they hold.
- **The server** takes those four keys once -50 is live and L2 has moved the file to `main` there. Until then `src=upgrade` answers without them, and the page stands on its snapshot.
- **The answer has two more parts,** read by the server every hour: `github`, with `states` (`monero-project/monero#11924` to `state` and `updatedAt`) and `pushes` (a repository to a time), and `news`, with `official` and `observer`, each a list of `day`, `title`, `link`. Each has its `ReadAt`.
- **What stands from -47:** the parts are in `app/src/updates/`. `sections.ts` holds the order of the sections and the strip, and a stage links to `curves` or `work` once that section exists. `facts.ts` checks what the page reads. `sources.ts` numbers the sources and decides what a link is. `Rest`, `Said`, `Chips`, `Out` and `Section` are in `bits.tsx`.
- **Typed facts that are left:** the stops of the rail (`Under.tsx`), the words of two drawings (`Drawing.tsx`), and two entries of `OutlookTab.tsx`, which contradict the facts.
- **The mockup at 1,440 px:** the curves are 924 by 863 px, the work 924 by 2,134, the wire 372 by 918, what happens next 1,328 by 260. The wire's column begins at 1,180 px. Below that the wire stands between the story and the decisions. The mockup's sentences on the curves are typed there; the page takes them from `curveText`.
- **`verify-mm-insp` holds itself up,** and CI was red once for it. Note 20 of -47 has the cause, the repair and the measurements.
- **Sizes now:** `/future` loads 131,022 bytes at most. The page's own files are held at 49,078, 76,236 (the facts) and 6,414 bytes in `UPD_BUDGET`.

## 3 · SCOPE

**IN**

**A. First, by itself: the test that holds itself up.** In `tape` (`verify-mm-page.mjs`) the page hands its recording over as one string: `return JSON.stringify({ end, ts, f })`, with `JSON.parse(…)` around the `await page.evaluate(…)`. No wait, limit or assertion changes. `verify-mm`, `verify-mm-insp` and `verify-mm-list` read through it.

**B. The facts.**

1. The snapshot becomes the file of the commit above, with its commit named.
2. The page checks every key it now reads, the four new ones too. An answer that lacks one is not taken. The rule that newer facts are taken whole or not at all stays.
3. `github` and `news` are taken from every `live` answer, also when its facts are no newer. They have no part in the static HTML.

**C. The curves,** after the cards. `curveText` gives the sentences and the curves' names.

1. The strengths: a scale from 0 to 200 bits with the dashed line at 128, the three entries of `strength`, today's beside the next. Known attacks are cream, the rumoured one orange, green where it reaches 128. `published` is striped in orange, at 45 degrees, with its note beside it.
2. `What it costs` from `compare`, the drawing of the three curves, and the fold with the table of `curves`.

**D. The work,** after the curves.

1. The four releases, the legend, and the eight lanes of `repos` in two columns. A mark can be picked by pointer and keyboard, and its event is read out below the lane. The links to pull requests, issues and commits stand under it; the eighth lane, the design notes, is no repository and has one link. The time of the last push comes from `github.pushes`, with `after the last check` where it is.
2. The table of open pull requests, with the merged and closed ones in a fold. The state is the file's, or the server's where that was read after the last check. `milestone` stands beside it.
3. `Who is doing what`: the leading people, the others in a fold. A name elsewhere on the page that is in `people` leads there.
4. `Who is ready`, from `ready`: one row each, 220 px for the name, 150 px for its state, the rest for the text, the state 22 px high in 12 px mono.
5. `What is being funded`, from `funding`: 140 px, the rest, 150 px, with a bar 8 px high, cream, and green with `· complete` when the goal is reached. The amounts are in XMR, and the day they were read stands beside them.

**E. The live wire.** Everything with a day: `messages`, the events of `repos`, `outside`, `news.observer` and `news.official`, newest first, under `All`, `GitHub`, `Dev chat`, `News`, `Official` and `Outside` with their counts. A tab with nothing in it says so.

1. It is one element in the HTML, and style alone puts it at the side or between the sections. From 1,180 px on it stays in view while the sections pass.
2. `Replay 10 days` brings the items in one by one, only when asked, and stops at its button. Under reduced motion the button is not there.
3. Its foot lists `sources` as `Feeds`, each with its text. The strip gets the mockup's line with the eight newest items and its two buttons, and the next meeting from `meetings`.
4. An entry that comes later never moves what is being read.

**F. What happens next,** before the sources: the next three of `targets`, by the browser's clock. The static HTML names the next three after `checkedAt`.

**G. Nothing typed.** The rail comes from `phases`. The words and tones of the two drawings come from `drawings`. In the Outlook the entries on FCMP++ and on Seraphis and Jamtis become one entry for each of the three, with `when`, `line` and `now` of `protocols`, in the look they have. The other entries stay as they are.

**H. The menu.** The column `Protocols` moves from Learn to Updates in `nav/ia.ts`, after the column `Updates`. `Roadmap rail` becomes `The next upgrade`, with the note `what is known, with its sources`. `Updates` still leads to `/future` first.

**OUT:** the five protocol pages, Home's passage on Carrot and `views/protocol-meta.ts`, which are -52 · every page's text sizes and inks but this one's, which are -51 · the Tree, the Boot, Home · a phone layout beyond what the mockup does by itself · X · any file under `api/` but by a merge.

**CITES:** I-05, R-01, R-02, R-03, R-04, R-07, R-08, R-10, R-11, R-13. R-14 and R-15 come with -50.

**PINS:** the browser asks only this site · every address, anchor and landing stays · a late answer moves nothing that is being read · the mockup's `DATA` is nowhere in the build · no text of 11 px and none under 4.5 to 1 on this page.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -48.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- Work in this order, with a commit for each: A, B with G, C, D, E, F with H.
- One planted fault for each new assertion, in one browser.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.
- Run the page's browser gate in Chromium 148, CI's version, before the first push, with `CHROME_PATH`.
- A gate waits for a state of the page and not for a time.

**For this change.**

- Look at the mockup in a browser beside your page, at 1,440 and 1,760 px, before you call a section done. Port the look, not its code.
- -51 changes the sheets of the whole site at the same time. Rules for this page go into `updates.css` only. If something in `styles.css`, `styles-theme.css` or `styles-legibility.css` stands in the way, put it into `NOTES:`.
- The heights that the waiting parts keep are measured afresh, because the sections get narrower.
- The limit of `/future` is what is measured plus 2,000 bytes, at most 180,000. If more is needed, the wire's older half comes with the script and not in the HTML. `UPD_BUDGET` is set to what is measured. No other limit goes up.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, or the mockup and the facts cannot be brought together, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] After A alone `verify-mm`, `verify-mm-insp` and `verify-mm-list` are green, and `verify-mm-insp` is green once more with eight busy loops beside it.
- [ ] `dist/future/index.html` holds every entry of `strength`, `compare`, `curves`, `releases`, `repos`, `prs`, `people`, `ready`, `funding`, `phases` and `drawings`, word for word, and the wire's newest 40. With scripts blocked the page can be read and every fold opens, at 390 and 1,440 px. Fails when: one entry is missing.
- [ ] A newer `live` answer with other words in `phases`, `drawings`, `curveText`, `protocols`, `people` and `funding` changes the rail, both drawings, the curves, the Outlook, the people and the funding together. Fails when: one of them keeps the old words.
- [ ] An answer that lacks one of the four new keys, or has one of a wrong kind, changes no fact, and no error shows.
- [ ] An answer with the same `checkedAt` but another state of a pull request, a later push and a new headline of the news changes these three and nothing else. A state that was read before the last check changes nothing.
- [ ] No text about the upgrade stands in `app/src/updates/` or `OutlookTab.tsx` that is not a label: a search for `Carrot`, `CARROT`, `Jamtis`, `Seraphis`, `v17`, `v18` and `383` finds only ids and comments. Fails when: one of the old stops, words or entries is put back.
- [ ] The wire's counts agree with its entries under each tab, each entry leads to its source, and the newest is at the top. `Replay` ends by itself with the same list as before, and a newer answer during it does not break it.
- [ ] From 1,180 px on the wire stands beside the sections and stays in view, below that between the story and the decisions, with one order for the Tab key and no error at the takeover at 390, 768, 1,180, 1,440 and 1,760 px. The layout-shift score is at most 0.01, also when a newer answer comes.
- [ ] Each lane's marks can be picked by keyboard, and the event is read out. No mark hides another so that it cannot be picked.
- [ ] No text on the page is under 12 px or under 4.5 to 1, in all three themes, but for what -51 changes in the site's own inks; section 7 names those. Nothing scrolls sideways.
- [ ] The menu shows the protocol pages under Updates and no more under Learn, on the desk and on the phone, and `verify-ia` holds that. `/future#outlook`, `/future/outlook`, `/monero/future` and `/future/protocol` land where they did.
- [ ] `verify-vitals` keeps its ceilings for `/future`, and nothing else in the build grew but by a merge.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/future`, `/future#work`, `/future#outlook`, `/learn`, `/mempool` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared each section with the mockup at 1,440 and 1,760 px. `director-quality` re-judged the facts against the file, the swap, the wire and what is still typed. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-future.mjs` says, these one after the other: `verify-future`, `verify-hydrate`, `verify-nojs`, `verify-cls`, `verify-nav`, `verify-motion`, `verify-protocol`, `verify-mm`, `verify-mm-insp`, `verify-mm-list`. The others are left to CI.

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

Also give: the base commit · what was measured for the first load of `/future`, before and after, by chunk · each assertion that went, with its subject · where the page differs from the mockup, and why · how another page can read `protocols` without loading the whole file, for -52.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -47 (#279)

- **VERIFY.** Merged on 25 Dec as `84a0df1`, and MATCHES its section 7. L2 built it, ran the gates in Chromium 148 and tried the page by itself: a newer answer takes over whole at three widths with a shift of at most 0.004, ten kinds of bad answer change nothing, all 144 texts that L2 looked for stand in the HTML, and Back lands on the spot. A copy with the old way of going back turns `verify-hydrate` red.
- **DECISIONS** 1 to 12: agreed.
- **ANSWERS to its notes.** 1: the Outlook is G here, Home's sentence is -52. 2: the protocol pages are -52, and their figures come from `protocols`. 5: H. 7: `drawings` has the audits now. 13: a matter for the stack. 15: Aqua wants it on every page, that is -51. 16: with -52. 17: the snapshot here has the same `checkedAt` and more keys. 20: A.
- **FOLDS.** None.
- **NEXT** on `v7`: -52, the protocol pages from the facts.
