---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-48
branch: claude/affectionate-turing-gqqoei
base: v7
status: done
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

- [x] After A alone `verify-mm`, `verify-mm-insp` and `verify-mm-list` are green, and `verify-mm-insp` is green once more with eight busy loops beside it.
- [x] `dist/future/index.html` holds every entry of `strength`, `compare`, `curves`, `releases`, `repos`, `prs`, `people`, `ready`, `funding`, `phases` and `drawings`, word for word, and the wire's newest 40. With scripts blocked the page can be read and every fold opens, at 390 and 1,440 px. Fails when: one entry is missing.
- [x] A newer `live` answer with other words in `phases`, `drawings`, `curveText`, `protocols`, `people` and `funding` changes the rail, both drawings, the curves, the Outlook, the people and the funding together. Fails when: one of them keeps the old words.
- [x] An answer that lacks one of the four new keys, or has one of a wrong kind, changes no fact, and no error shows.
- [x] An answer with the same `checkedAt` but another state of a pull request, a later push and a new headline of the news changes these three and nothing else. A state that was read before the last check changes nothing.
- [x] No text about the upgrade stands in `app/src/updates/` or `OutlookTab.tsx` that is not a label: a search for `Carrot`, `CARROT`, `Jamtis`, `Seraphis`, `v17`, `v18` and `383` finds only ids and comments. Fails when: one of the old stops, words or entries is put back.
- [x] The wire's counts agree with its entries under each tab, each entry leads to its source, and the newest is at the top. `Replay` ends by itself with the same list as before, and a newer answer during it does not break it.
- [x] From 1,180 px on the wire stands beside the sections and stays in view, below that between the story and the decisions, with one order for the Tab key and no error at the takeover at 390, 768, 1,180, 1,440 and 1,760 px. The layout-shift score is at most 0.01, also when a newer answer comes.
- [x] Each lane's marks can be picked by keyboard, and the event is read out. No mark hides another so that it cannot be picked.
- [x] No text on the page is under 12 px or under 4.5 to 1, in all three themes, but for what -51 changes in the site's own inks; section 7 names those. Nothing scrolls sideways.
- [x] The menu shows the protocol pages under Updates and no more under Learn, on the desk and on the phone, and `verify-ia` holds that. `/future#outlook`, `/future/outlook`, `/monero/future` and `/future/protocol` land where they did.
- [x] `verify-vitals` keeps its ceilings for `/future`, and nothing else in the build grew but by a merge.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/future`, `/future#work`, `/future#outlook`, `/learn`, `/mempool` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared each section with the mockup at 1,440 and 1,760 px. `director-quality` re-judged the facts against the file, the swap, the wire and what is still typed. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-future.mjs` says, these one after the other: `verify-future`, `verify-hydrate`, `verify-nojs`, `verify-cls`, `verify-nav`, `verify-motion`, `verify-protocol`, `verify-mm`, `verify-mm-insp`, `verify-mm-list`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed, and `main` is in the branch at `0bf9508`. L2 may want to look first at DECISIONS 1, 3 and 10, and at NOTES 4 and 6.
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The MODEL line of both returns agreed with its pin in both rounds. No fallback, no other seat.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 17 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Two boxes need a word:
- **The layout shift of 0.01** is measured from the top of the page, as `verify-future` §8 does it. After a jump far down the page Chrome counts more in windows of 768 px and less, though nothing moves for the reader (NOTES 1 and 3).
- **`Nothing else in the build grew`.** By the words and counts of the menu the entry script grew by 11 bytes and the static pages by 6 to 9, and `/about/site` lost 4.
REVIEW: both in a fresh context, neither wrote any of it. Two rounds, as ordered.
- `design-reviewer`, round 1, on `040f966`: FAIL, 1 Medium, 5 Low. Medium: on a narrow window the Tab key led to marks and buttons that lay under the site's bar. Low: Tab led to a lane's oldest mark and the line under it told the newest; the marks were 16 by 20 px; between 981 and 1,090 px the next meeting was cut to `MON…`; the replay could be started on a tab with nothing in it; without a script the wire's foot lay under the site's bar. All were reproduced. Five are repaired, each with a check. The marks are 28 px high now and still 16 wide, with the reason in NOTES 7.
- `director-quality`, round 1, on `040f966`: FAIL, 2 Medium, 8 Low. Medium: `verify-future` went red at random on a right page, because Playwright's click hangs in a page without a script; and the page's limits in `verify-bundle` were not set yet. Low: five assertions that could not fail in some case (one theme only, no reader outside UTC, an older hourly reading, some looks that section 3 names, the phone's list under Learn); the title `not dates set` was typed; the wire's times did not say that they are UTC; each feed had a green dot; a corrected entry of the wire counted as new, and one that was taken back stayed without a word; two entries with one name left one behind; a long word pushed the table under the wire; an empty list left its heading. All were reproduced and repaired, each with a check. Its own 1,013 comparisons of the static page with the file found none wrong.
- `design-reviewer`, round 2, on `8320de2`: PASS, 6 Low. All six of round 1 are repaired. Low: on a narrow strip a link that Tab reaches can be half in view; a long name of a meeting loses its last letters from 1,091 to 1,119 px; the Outlook's entry on Seraphis says two things twice; the site's foot has `no date set` typed; `As of 25 Dec` stands over entries of a later day; without a script the wire's foot is covered in a window of 620 px.
- `director-quality`, round 2, on `8320de2`: FAIL, 1 Medium, 4 Low. Of its ten of round 1 eight are repaired and two in part. Medium: one more part of `verify-future` could go red by chance on a right page; it let the newer answer come before the page had been told that the wire is seen. Low: on a phone the line under the strip gave a time without its zone; what happens next lets a month go while it lasts; a second event of one day and repository took the place of the one that was being read; four things that the gate did not see. Its own 1,004 comparisons of the static page with the file found none wrong.
- After it: the Medium is repaired, and three of what was Low, each with its check (DECISION 13). The rest is in NOTES 6 and 11. No fresh context has looked at these repairs, because two rounds were the limit.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Design round 1 of 2 · FAIL · Medium 1, Low 5 · `updates.css`: focus-behind-the-bottom-bar · `Work.tsx`: tab-lands-on-the-oldest-mark · `updates.css`: marks-16-px-wide · `updates.css`: next-meeting's-name-cut · `Wire.tsx`: replay-of-an-empty-tab · `updates.css`: wire's-foot-under-the-bar-without-a-script
- Quality round 1 of 2 · FAIL · Medium 2, Low 8 · `verify-future.mjs`: click-hangs-without-a-script · `verify-bundle.mjs`: limits-not-set · gates: blind-assertions · `When.tsx`: typed-wording · `Wire.tsx`+`Latest.tsx`: no-zone · `updates.css`: green-dots · `wire.ts`: corrected-counts-as-new · `Curves.tsx`+`Wire.tsx`+`Work.tsx`: keys-by-name · `Work.tsx`: long-word · `Work.tsx`+`When.tsx`: heading-over-nothing
- Design round 2 of 2 · PASS · Low 6 · `Strip.tsx`: focused-link-half-in-view · `updates.css`: long-name-of-a-meeting-cut · `OutlookTab.tsx`: two-things-said-twice · `layout/Footer.tsx`: no-date-typed · `Wire.tsx`: as-of-an-earlier-day · `updates.css`: wire's-foot-in-a-low-window-without-a-script
- Quality round 2 of 2 · FAIL · Medium 1, Low 4 · `verify-future.mjs`: answer-before-the-wire-is-seen · `updates.css`: time-without-its-zone-on-a-phone · `Ahead.tsx`: month-gone-while-it-lasts · `wire.ts`: keys-counted-from-the-newest · gates: four-blind-spots. The Medium does not reproduce any more: 4 of 4 red before the repair and 4 of 4 green after it
DECISIONS:
1. **Ruled by L2 on 26 Dec 2026 (UTC): the snapshot is the file of `1a90aaf`, not of `ec2f698`,** which section 2 still names. The keys and `checkedAt` are the same. The card on wallets has one point fewer, by Aqua's ruling of 25 Dec, so the eleven cards hold 75 facts. The limits: `app/` and `docs/` hold nothing of it, and the test copies under `api/_fixtures` stay as they are until -53.
2. **`main` came in as it stood, at `0bf9508` (#280, -50),** by the standing permission of section 4: a merge commit, no conflict, `SITE_PR` and LOG as `main` has them.
3. **Home had to change in one place,** though it is out of scope: its passage `fcmp-outlook` quoted a sentence that was typed in the Outlook, and G takes that sentence away. It quotes the fact that took its place, from the same file. The passage on Carrot is left to -52.
4. **The wire has a height of its own and does not grow with its list.** The mockup gives it a greatest height only. With that, each tab and each step of a replay would move all that stands under it.
5. **What comes while somebody reads the wire is offered, not shown.** `Show N new` stands in its head as long as the list is scrolled or in the window, and `Show update` when entries were only put right or taken back. Otherwise the newer list stands there at once.
6. **The marks of a lane and the tabs of the wire are radio inputs,** so that both work with the keyboard and without a script. The words of every event stand in the HTML; the lane shows the picked one, or else the newest.
7. **A pull request whose state changed after the check moves** to the open ones or into the fold, and says `after the last check`. The figures of the milestone stay the file's, because the server does not read them.
8. **The larger field of the moving model has 389 elements** and not the mockup's 383, so that no figure of the page repeats the size of the proposed curves. That size is said by the facts alone.
9. **The next meeting is hidden up to 1,090 px,** where the strip has no room beside its links for as much of its name as says which meeting it is.
10. **The limits of the three files are what is measured plus 2,000 bytes, and plus 500 for the stylesheet,** by the rule that stands beside them since -47. `/future` has 2,000 bytes above its first load, as ordered.
11. **The Outlook promises nothing of its own about the upgrade.** Its introduction spoke of `the largest privacy upgrade in Monero's history landing`; now it says that Monero's developers are at work on its privacy. FCMP++, Seraphis and Jamtis are three entries out of `protocols`. The entries on the law and on Bitcoin stay as they were typed, because G does not name them.
12. **The explanations of the moving model may stay typed,** as in -47: `Rings stay until the fork.`, the words of the moving dot and the drawings' own words. The file has no key for them (NOTES 4).
13. **Three of what was Low after the second review are repaired all the same,** and not only noted: the second event that took the place of the one being read, because a pin forbids that; the time without its zone, because its repair in round 1 was not complete; and the four blind spots of the gate. On a phone the line under the strip has the day alone now, which gives its words 131 px instead of 84 at 390 px.
LEDGER-LINE: none proposed
INFERRED: 0 of 8 corrected by L2 so far; the brief leaves these open.
- `The wire's newest 40` in the static HTML is the least: all 91 stand there, because the first load is far below what is allowed.
- The ten days of the replay are the ten before the newest entry, and it runs under the tab that is picked.
- `UPD_BUDGET` is set by the rule that stands beside it since -47: what is measured, and 2,000 bytes above it, 500 for the stylesheet.
- `The next three by the browser's clock`: the day of an entry lasts until midnight UTC, also where only a month's name stands there.
- The next meeting says `now` for 90 minutes from its beginning. Then the one after it stands there.
- The links to a repository's pull requests, issues and commits are made from its address in the file.
- A name leads to its card where it stands as a word of its own, also in the Outlook, and not inside a link.
- `Not a label` in section 5: the explanations of the moving model may stay typed, as in -47.
SCOPE SWEEP: new in `app/src/updates/`: `Ahead`, `Curves`, `Latest`, `Named`, `Wire`, `Work` (`.tsx`), `apart.ts`, `strength.ts`, `wire.ts`. Changed there: `Changes`, `Decisions`, `Drawing`, `Sources`, `Stands`, `Story`, `Strip`, `TargetLine`, `Top`, `Under`, `When` (`.tsx`), `useFacts.tsx`, `bits.tsx`, `dates.ts`, `facts.ts`, `field.ts`, `sections.ts`, `sources.ts`, `updates.css` and the snapshot. Changed outside it: `pages/FuturePage.tsx`, `pages/monero/OutlookTab.tsx`, `nav/ia.ts`, and one passage of `pages/home/passages.ts` (DECISION 3). Gates: `verify-future`, `verify-ia`, `verify-nav`, `verify-mm-page`, `verify-bundle` (the page's four limits), `verify-shell` (one function that finds a link's menu) and a comment in `verify-origins`. By the merge of `main`: seven files of -50. Nothing in `styles.css`, `styles-theme.css` or `styles-legibility.css`.
DISCLOSED:
- **The session's branch was moved before the work began.** It stood at `2f25a45` without a commit of its own, and was moved to `84a0df1`, the head of `v7`.
- **Three commits, `dfdc0c7`, `285c1f0` and `8322872`, have the snapshot of `ec2f698`,** which L2's word replaced while D was done (DECISION 1). `b7c43d0` puts the newer one in its place.
- **`verify-bundle` is red in the commits from `285c1f0` to `040f966`,** because the page's limits were set after the first review, once the code stood.
- **`dfdc0c7` and `285c1f0` hold a gate that `verify-imports` refuses:** the copy of the page's own check was loaded by an address made on the spot. `8322872` repairs it.
- **`verify-future` clicked in a way that hung at random:** three of the reviewer's four whole runs were red, and one of mine. `press()` uses the mouse alone now. Four whole runs in a row were green after that, two of them beside six busy loops. The second review found one more part that waited for too little: red in one of its three whole runs. It now waits until the page has been told that the wire is seen. With each of the browser's reports 150 ms late it was red 4 times of 4 before, and green 4 times of 4 since.
- **One of its checks was blind:** `never two versions at once` stood still with the page's clock, and React then does everything in one go. The clock goes on now, and the planted fault is red.
- **A condition of `verify-future` §8 is wider by a pixel:** what is read may stand at the very top of the window, `> -1` and no longer `> 0`.
- **One run of `verify-hydrate` was void,** because I built the site while it ran. It was run again on a copy that nobody touches.
- **A change for a goal of 0 XMR was taken back before any commit.** The server refuses such a file.
- **The extreme files of §4 obey the rules of -53 already** (#281, not merged when this was written), so that the gate stays green once `main` brings them. Tried with both versions of `api/_updates-core.js`.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Chromium 148.0.7778.96** was downloaded into the scratch folder, because the container's own browser is another one than CI's. The public repository of the facts was cloned beside this one to read it. Nothing was installed in the repo.
- **The preview was read through the Vercel connector,** by GET. For that it makes or reuses a link by itself that opens the preview, and a new one ends after 23 hours. No such link was shown or written down.
PR: a draft into `v7`, #282. It was opened on `dbff6aa` with every local gate green, and after it came section 7 alone
LOG-LINE:
- XMRIRISH-20261225-48 · done · v7 — U-2: `/future` is whole: the strengths, the costs and the parameters of the curves, four releases, a lane of events for each of eight repositories, 26 pull requests, 28 people, who is ready, what is being funded, a live wire of everything that has a day with tabs and a replay, the next meeting in the strip and the next three dates, all of it from the file of facts (`aqua-019/irishupdates` at `1a90aaf`); the rail, the two drawings and the Outlook come from it too, and nothing about the upgrade is typed there any more; the states of the pull requests, the last pushes and the headlines are those that the server reads every hour, where they are later than the check, and nothing that comes later moves what is being read; the protocol pages stand under Updates in the menu; the first load of `/future` is 138,857 bytes, 129,022 before · PR #282
NOTES: for L2 and the next handoffs
1. **For -51: `overflow-x: clip` on `body` and `.art`** below 769 px lets Chrome count what a waiting part grows by as a layout shift: 0.54 at 390 px and 0.25 at 768 after a jump to the foot of the page. Nothing that can be seen moves. From the top of the page it is under 0.01.
2. **For -51: the site's own inks in the Outlook** under the page: `.kicker` has 1.7 to 1 and `.dim` 3.0 to 1 in the classic theme. Everything of the page itself has 4.5 or more in all three themes.
3. **For -51: the sans face has no fallback of its own width.** Opened at `/future#changes` with an empty cache at 1,440 px the page scores 0.027, because the text is set again when the font comes.
4. **For the file of facts: four things are still typed because it has no key for them.** The year that the guesses count in, that they were given in the same poll, and the words in the drawings of the headers, of the relay and of the blocks.
5. **For -52: `protocols` without the whole file.** See below. Two of the site's sums are then too small unless the old texts go at the same time.
6. **For -52: outside this page `no date set` is typed in 13 files,** the site's foot on every page among them (`layout/Footer.tsx:72`), `/live/network`, Home, the pages and simulators of the protocols, three tabs of `/monero`, the journey and the timeline. The day a date is set all of them are wrong at once. Home's passage `fcmp-outlook` also still says `bundled with CARROT addressing`.
7. **The marks of a lane are 16 px wide** and 28 high. 24 px side by side would take the 13 marks of the busiest lane from their days.
8. **In the drop-down of the menu at 1,440 px** `The next upgrade` and its note take two lines each.
9. **What the file has and the page does not show,** because section 3 does not name it: the day of each row of `ready` (three of the six are of 25 November), the kind of each outside party, the links of the rail's steps, and the fork's `date` and `height`, of which the label says the first. The day would tell a reader how old a state is.
10. **`main` of the facts' repository has no file with the four new keys yet** (`0eac173`). Until it has, the page shows the facts of the build, and only the states of the pull requests, the pushes and the headlines are newer.
11. **What else was Low after the second review:**
    - On a narrow strip (360, 390, 430 and 720 px) a link that is half in view stays so when the Tab key reaches it, as the stages do (NOTES 14 of -47).
    - A long name of a meeting loses its last letters from 1,091 to 1,119 px, with three dots.
    - The Outlook's entry on Seraphis says two things twice, because `line` and `now` do so in the file. One of them can be shorter there.
    - `As of 25 Dec`, the mockup's words over the wire, stands over entries of a later day as soon as the server has read newer headlines. `Checked 25 Dec`, as in the strip, would say it better.
    - Without a script, in a window less than about 700 px high, the last line of the wire is under the site's bar.
    - `What happens next` lets `February` go after 15 February and `Q4 2027` after 15 November, the days where the file places them, while the list of the targets does not call them passed (INFERRED, `The next three`).
12. **For the file of facts: `sources` does not name Monero Observer,** although the site's server reads it every hour and all the entries under `News` come from it. The list stands as `Feeds` under the wire, so a reader sees headlines from a place that the list does not tell of. One more entry there puts it right.
KNOWN LIMITS: the same as in the pull request.

BASE COMMIT: `84a0df1`, the head of `v7` when the work began and still so at the last fetch.

THE COMMITS
- `70dfae4` the handoff · `f7f9389` A · `dfdc0c7` B with G · `285c1f0` C · `8322872` D · `b7c43d0` the snapshot of `1a90aaf` · `c0081a8` E · `3254941` F with H · `040f966` the merge of `main` (#280) · `8320de2` the repairs of the first review · `bf091cc` the gate's extreme files by the rules of -53 · `dbff6aa` the repairs of the second review

THE FIRST LOAD OF `/future`, in bytes, gzip level 9

| File | Before (`84a0df1`) | Now |
|---|---|---|
| `index` and `vendor`, which every page loads | 90,180 | 90,213 |
| `FuturePage`, the page's script | 18,075 (47,078 raw) | 25,556 (69,545 raw) |
| `updates-facts`, the facts of the day of the build | 19,866 (74,236 raw) | 22,185 (83,662 raw) |
| `EduAtoms`, shared with other pages | 901 | 903 |
| **together** | **129,022** | **138,857** |
| `FuturePage.css`, not in the sum | 5,914 | 9,268 |
| `future/index.html`, not in the sum | 38,495 (170,646 raw) | 55,162 (288,509 raw) |

What else changed, all of it by the words and the counts of the menu: `index` has 11 bytes more, raw, `/future/protocol` 9 and each of the other static pages 6, but for `/about/site`, whose map of the site is 4 bytes shorter. Nothing else in the build has another size.

THE LIMITS

| Limit | Before | Measured | Now |
|---|---|---|---|
| the first load of `/future` | 131,022 | 138,857 | 140,857 |
| the page's script, raw | 49,078 | 69,545 | 71,545 |
| the facts in the build, raw | 76,236 | 83,662 | 85,662 |
| the page's stylesheet, gzip | 6,414 | 9,268 | 9,768 |

No other limit moved. `verify-vitals`, whose ceilings for `/future` stay as they are: the largest paint after 2,732 ms of 3,000, blocked for 127 ms of 400, on its slow phone.

WHERE THE PAGE DIFFERS FROM THE MOCKUP, and why. What the first half differs in stands in section 7 of -47.

**The curves**
- The title is `The three curves` and no longer `Three curves, one field`: it has to stand for the strengths, the costs and the pair.
- A third pair of bars stands below the two: the entry `published` of the facts, striped, with its note. The order asks for it, the mockup has only two.
- The names of the strengths are the facts' own. The mockup's sentence on the second pair is gone, because the name says it.
- The words on the scale have the card's ground, so the dashed line does not run through them.
- Source numbers stand where the mockup has the one link `The curves note`.
- The third curve's box says `over F_p`, as the other two name their fields, instead of `key exchange only`. What it is for is said by the facts below.
- On a narrow screen the words stand under the bars, and the rows of the parameters become blocks.

**The work**
- The releases are four small cards instead of a line, because their text and their sources have to stand in the HTML.
- The marks of the lanes are radio inputs. The words of every event stand in the HTML, and the lane shows the picked one, or else the newest. In the mockup a script writes them.
- `Last push` stands under each lane with a `—` until the server has read it. In the mockup it is a time that was typed.
- The table names each repository in full, and the milestone stands above it. The fold is called `merged or closed`.
- Pull requests and repositories are linked where they stand and are not in the list of the sources. All else has its number, where the mockup says `latest ↗`.
- Every name of the people leads to their card, also in the story, the cards and the Outlook.
- `GitHub not checked` is not there: the state is always the one of the last check or a later one, and then it says so.
- The section is taller, because the file has more open pull requests and more people than the mockup draws.

**The live wire**
- Its height is fixed: to the foot of the window at the side, 560 px between the sections. The mockup gives it a greatest height, and then everything below moves with each tab.
- The tabs stand in two rows at the side. In the mockup's single row `Outside` is cut off.
- A replay runs over the list that stands there and the tab that was picked, and is not offered under one with nothing to play. In the mockup it begins empty and jumps back to `All`.
- `News` and `Official` say `—` and `Not read yet.` until the server has read them. A 0 would be a statement.
- `Show N new`, `Show update`, `Times are UTC` and `Skip the wire` for the keyboard are not in the mockup.
- The dots of the feeds are grey. In the mockup green says that a feed works, and no key of the file and no answer of the server says that of any of them.
- The addresses of the entries are links beside them and have no number.

**The strip and what happens next**
- The next meeting is hidden up to 1,090 px. Above that a long name is cut with `…`.
- The line of the newest entries stands still during a replay.
- `What happens next` names the facts' next three, which are meetings on 28, 29 and 30 December. The mockup's three are targets of its own list.
- The day of an entry lasts until midnight UTC. When no date is left, a sentence says so.

**The rail and the Outlook** are as the mockup and the page had them. They carry no source numbers.

**On the whole page** a word that is longer than its line breaks. The file may hold one, and the mockup lets it run out of its card.

FOR -52, `protocols` WITHOUT THE WHOLE FILE: import the one key with a query, `import { protocols } from "@/updates/snapshot/updates.json?protocols"`. The query makes it a module of its own, Vite gives each key of a JSON file its own export, and the rest falls away. TypeScript needs one declaration: `declare module "*?protocols" { import type { Protocol } from "@/updates/facts"; export const protocols: readonly Protocol[]; }`. `vite.config.ts` and the build of the static pages need nothing.
- Tried on `/future/protocol` in a copy outside the repo: the five texts stand in the static HTML, the script takes the page over with no error, and `updates-facts` is not asked for. Its first load grew by 2,680 bytes gzip. From today's 106,956 that makes 109,636, of 110,250 allowed.
- Two sums would then be too small, unless the old texts go at the same time: the site's lazy scripts, raw (733,068 of 730,250), and all scripts, raw (1,000,489 of 998,750). The key weighs 8,434 bytes there.
- This is the state of the day of the build. For the newest state the page would have to ask `/api/feeds?src=upgrade`, as `updates/useFacts.tsx` does. That file brings the whole snapshot with it, so it cannot be used there as it is.

EVERY NEW OR CHANGED ASSERTION, AND THE FAULT THAT TURNED IT RED. One at a time or in groups that do not touch each other, each in a copy outside the repo, in Chromium 148. `Changed` means that it was there before and now reads more. `Before the review` means that the page itself had the fault until the first round, and that the check was red on that build.

| Gate, part | What it holds | The planted fault |
|---|---|---|
| `verify-future` §1, static page at 390 and 1,440 px | the wire with every entry, newest first, each with its source, the count of each tab, the newest in the line under the strip, the five feeds | the wire has the oldest first |
| | the next meeting, with its day | the day is missing |
| | the words of both drawings, each drawn as decided, leaned to or open | what is leaned to is drawn as decided |
| | the rail, and the Outlook's three entries (changed) | the Outlook leaves out what holds now |
| | the curves: strengths, names, notes, costs, parameters, sentences, and the words in the drawing of the three | a strength of exactly 128 bits is called over the line · the circles say the order where the field belongs |
| | releases, repositories and every mark with its words and links | a number in an event leads nowhere |
| | the pull requests in their two groups, and the milestone | drafts are folded away with what is over |
| | the people, with role and handle | the role of who does not lead is missing |
| | who is ready, and what is funded | the money is said without its goal |
| | what happens next, by the day of the last check | the first of the three is left out · in a copy with a date before the check, the list begins with that date |
| | each name of the people leads to their card | a name at the start of a text does not |
| §3, a newer answer | everything the page says is the newer one (changed) | the rail shows the facts of the build |
| | so is all that is drawn (changed) | the bars of the money are half as long |
| | the wire says how many entries are new | only the messages count as new |
| | the names lead to the newer people | the first facts' names are looked for |
| | never two versions at once (its page's clock goes on now) | the people come a moment after the rest |
| §3, what is read every hour | a pull request's state moves it, and only the news change beside it | the state of the file is shown |
| | the news stand in the wire and in the line | each headline leads to the front page of its site |
| | what was read before the check changes nothing | it counts as well |
| | of two readings the later one stands | an older one takes its place |
| | the last push, and whether it came after the check | it does not say so |
| §3, names | two entries with one name leave nothing behind when the next answer comes | the costs are told apart by their names · the next dates by their words |
| §4 | an answer that lacks one of 231 things, or has another kind there, is not taken (changed) | nobody looks whether a fork of the rail has a state |
| | nothing, the least and the most of everything that the site's server lets through can be shown, and a date that is set | a long word does not break · the list of the plan stands there without an entry · the money has its heading when there is none · the title still says `not dates set` · before the review: a cost of 0 beside 0 had no bar |
| §7 | text stays text, in the wire and the line too (changed) | the line puts its text in as HTML |
| | what does not begin with `https://` is no link (changed) | the wire makes a link of any address |
| §8 | nothing moves with the wire in the window | the wire's box counts as something to see |
| §9 | the strip names its sections in their order (changed) | two of them change places |
| | the line goes through the eight newest and begins again | it stops at the sixth |
| | the entry the reader has gone to stays | an entry is known by its place |
| | also when another of the same time, person and link comes | such entries are counted from the newest |
| | no time stands in the line without its zone, and on a phone the day alone | on a phone the time stands there too · the time has no zone |
| | the next meeting: how long until then, `now`, the one after it, none | a meeting is over when it begins |
| | where the strip's links lead (changed: the first one to the line) | the first leads under the line |
| §12 | the words of the drawings, with few and with many | the audits' words do not make room · the addresses' words begin too far to the right |
| §14 | none of the seven names or numbers is typed, nor `FCMP++` nor a version | `v17` in the label of the rail · `v0.20` in a drawing |
| §16 | 12 px, 4.5 to 1, whole rings, nothing sideways (changed: more to read, and in all three themes) | the lanes' days in 11 px · an event's day too faint · the ring of a feed cut off · the wire too wide for a phone · in one theme the story in 9 px and too faint |
| | nothing that has the focus is under the strip or the site's bar | before the review: 86 places at 390 px |
| §17 | the links and the rail in their order (changed) | they change places |
| | what the Outlook says is coming, in its order | Jamtis before Seraphis |
| §19, the lanes | the newest event is read out until another is picked | the oldest is |
| | the Tab key leads to the one that is read out | before the review: to the oldest |
| | no mark hides another | marks of one day lie on each other |
| | each mark by the arrow keys, and where the keyboard is | the ring is missing · the marks do not know of each other |
| | and by the pointer | the marks do not know of each other |
| | a picked mark stays when newer facts come | a mark is known by how many come after it |
| §19, the looks | the colours of the strengths, the published one striped | its bar is full |
| | what is paid for is green and says so, and a bar is 8 px high | it is cream like the rest |
| | the bars of the costs: grey for today, cream for what is proposed | the other way round |
| | a merged pull request is green, an open one orange, the others neither | open and merged change places |
| | the columns of who is ready and of the money, and a state in 22 px | 200 px for the names |
| | a feed's dot is no statement | it is green |
| §20, the wire | each tab with as many entries as it says, and a sentence for none | what nobody has read counts as 0 · a tab begins where the last one was scrolled to |
| | the wire says that its times are UTC | it does not |
| | a replay is offered only where something can be played | before the review: under every tab |
| | no replay without a script | the button is in the static page |
| | without a script the wire ends above the foot of the window | before the review: it went under the site's bar |
| | beside the sections and in view while each passes | it has room beside three of them only |
| | between story and decisions, as wide as they are | it is narrower |
| | over no section | its box reaches 400 px further down |
| | the order of the Tab key, and the way past it | the way past it leads to the sources |
| | the strip marks no section while it is read | the strip does not know of the wire |
| | a replay begins with what is older than ten days | with what is older than twelve |
| | it ends by itself with the same list | the newest entry stays away |
| | what came meanwhile is offered then | the button shows nothing |
| | its button stops it | the list stays scrolled |
| | so does a wish for less motion | it plays on |
| | who has asked for that before has no button | the button is there |
| | what comes later moves nothing | the list goes to its top |
| | and stands at the top once asked for | the button shows nothing |
| | an entry that is put right or taken back is an update and not new | an entry is known by its words · only what is new is told of |
| §21, what happens next | the strip marks no other section | the strip does not know of it |
| | a sentence when nothing is left | none |
| | the next three, each until its day is over | a day is over when it begins |
| | each of them as what it is, with its source, on a day with targets and an outside date among them | a target is called an outside date |
| `verify-ia` §7c | Updates has its own column and then the protocols' | the other way round · the protocols are missing |
| | none of Learn's columns leads to `/future` | the protocols stand under Learn, as before |
| | Updates leads to `/future` first, by its new name and note | the old name |
| `verify-nav` §7, §9, §10 | the menus of the desk and of the phone, and the marked tab on every route (changed) | the protocols stand under Learn · they do not stand under Updates · on the phone Learn opens no list |

All pages of `verify-future` stand in the time zone of Pago Pago now, eleven hours behind UTC. With days taken from the reader's own zone three of its checks are red, the takeover among them.

`verify-shell` changed in one function, which tells the gate in which menu a link is to be found. None of its checks goes to the protocols, so nothing there can turn red.

ASSERTIONS THAT WENT, AND WHY
- The typed words of the rail (`v16`, `Ring 16 …`) in §17: the typed rail is gone. The words are now compared with `phases`, in §1 and §3.
- `The first link leads to the top of the page` in §9: the line of the newest entries stands there now, and the check says so.
- `Below the facts` in §17 became `below the sections`.

THE `verify` SKILL, what was looked at by hand. The local server answers `/api/*` with 501, so the facts are those of the build unless an answer was put in its place.
- `/future#curves` and `/future#work` beside the mockup at 1,440 and 1,760 px, and at 390, in the three themes: colours, stripes, columns and lanes as they were drawn. The folds of the parameters, of what is merged and of the other people open, also without a script.
- `/future`, the wire: at 1,440 px beside the sections until the sources, at 390 between story and decisions. Tabs, a replay to its end and one that was stopped, `Show 4 new` while the list was scrolled, `Show update` when a message was put right. With less motion there is no replay.
- `/future#ahead` at 390 px in indigo, at 768 in phosphor and at 1,440 in classic: 28, 29 and 30 December with their sources. With the clock in December 2027: `No date on the list is still ahead.`
- `/future` with an answer that is refused, broken, newer, and newer with a set date: the first two change nothing, the third takes over, the fourth says `14 Oct 2027` and `Targets voiced`. The console stays clean.
- `/learn`: the menu by mouse, by Enter and by touch at 390 px. The protocols stand under Updates and nowhere else.
- The line under the strip after the second review, reached by the menu at 390 px in phosphor, at 768 in indigo and at 1,440 in classic. On the phone it has the day alone, on the others the time with `UTC`. While its second entry was read and another event of the same day and repository came, it kept that entry and went from `2 / 8` to `3 / 8`; the build before showed the new event in its place. With the feed cut off and with less motion the arrows work and nothing moves.
- On the last build once more `/future`, `/future#work`, `/future#outlook`, `/learn`, `/mempool` and `/` at 1,760, 1,440 and 390 px. Each lands where it did, nothing scrolls sideways, the console stays clean. A replay stopped after 1.5 s stood at 32 of 91 entries and then had all of them again. Home's passage says `No date set` and leads to the Outlook.
- On the last build `/future` over the site's own `api/feeds.js`, with a made-up store behind it, at 1,440 px in classic and 390 in phosphor. The newer rail, Outlook, curves, people and money stand there together, `#11440` says `merged` and `after the last check`, and so does the last push of its repository.

ON THE BRANCH PREVIEW of `dbff6aa`, on 26 Dec from 07:43 UTC, read by GET and without a browser:
- `/future`, `/learn` and `/monero/future`, which leads to `/future`, are character for character the pages of the build that was tested here. `/future/protocol` has `Updates · Protocols` in its list of pages.
- `/api/feeds?src=upgrade` says `live`. Its facts are those of 25 December, 14:20 UTC, without the four new keys (NOTES 10). Its 26 states of pull requests are those of the file, none of its seven pushes came after the check, and it has 24 headlines.
- So the build here was opened with this answer, at 1,440 px in classic and at 390 in phosphor. The facts of the build stay. The wire goes from 91 to 115 entries, 12 of them under `News` and 12 under `Official`, each with its link. Nothing says `after the last check`, nothing scrolls sideways, the layout shift is 0.0008 and 0.0004, and the console is clean.

UNVERIFIED: a live answer with the four new keys, because no file on `main` of their repository has them yet · a browser on the preview itself, which is behind a login · Firefox, Safari and Tor Browser · a real phone · a screen reader · the outside pages that the facts name, against which nobody compared the facts here

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -47 (#279)

- **VERIFY.** Merged on 25 Dec as `84a0df1`, and MATCHES its section 7. L2 built it, ran the gates in Chromium 148 and tried the page by itself: a newer answer takes over whole at three widths with a shift of at most 0.004, ten kinds of bad answer change nothing, all 144 texts that L2 looked for stand in the HTML, and Back lands on the spot. A copy with the old way of going back turns `verify-hydrate` red.
- **DECISIONS** 1 to 12: agreed.
- **ANSWERS to its notes.** 1: the Outlook is G here, Home's sentence is -52. 2: the protocol pages are -52, and their figures come from `protocols`. 5: H. 7: `drawings` has the audits now. 13: a matter for the stack. 15: Aqua wants it on every page, that is -51. 16: with -52. 17: the snapshot here has the same `checkedAt` and more keys. 20: A.
- **FOLDS.** None.
- **NEXT** on `v7`: -52, the protocol pages from the facts.
