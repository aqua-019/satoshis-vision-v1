---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-58
branch: claude/lucid-thompson-48nqd5
base: v7
status: done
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

- [x] The record has every entry of the mockup's, compared one by one, and a changed, a missing and a misplaced entry each fail the check.
- [x] A copy of the record with one month more moves the last recorded day, the tables and the border of the model, and no other file changed.
- [x] From five places on three days (1 Jul 2016, 30 Nov 2019, the last recorded day) the picture is close to the mockup's at 1,440 px, by a measure that a missing limb and a shifted camera fail.
- [x] `MODEL` stands on the page on each day after the last recorded one, and on none before.
- [x] While the tree is made no task blocks the page for more than 50 ms on the slow device of `verify-vitals`.
- [x] With the tab hidden, with the tree out of view and with nothing moving, no frame is drawn in two seconds. After leaving the page its context is lost.
- [x] With reduced motion, with saved data and without WebGL2 the still stands and neither the scene nor its geometry is fetched. The day can still be set, and log and tables follow it.
- [x] With scripts blocked the page shows the still, the key and all four tables, at 390 and 1,440 px.
- [x] Everything under C works with the keyboard alone and by touch alone, and the page still scrolls on a phone. Fails when: a finger on the tree holds the page fast.
- [x] Each limb, year, day and root in the tables leads to its source, and each link goes to a host of the facts file's list or to `github.com`.
- [x] The page is in the router, the static files, the sitemap and the menu, and the gates that walk over every address walk over it, too.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/future/tree`, on its record, on `/future` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [x] `design-reviewer` compared the page with the mockup, moving and still, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the record against the mockup's, the border to the model, and what runs unseen. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-p-tree`, `verify-nojs`, `verify-hydrate`, `verify-nav`, `verify-shell`, `verify-origins`, `verify-motion`, `verify-cls`, `verify-vitals`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed. `v7` (#283, #288, #292) and `main` (#284, #285, #286) are in the branch. `v7` comes in once more when it has #289, and section 6 then runs in full (DECISION 9). L2 may want to look first at DECISIONS 1 to 3, INFERRED 1 to 3 and NOTES 1 to 3.
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The MODEL line of each return agreed with its pin. No fallback, no other seat, no writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 16 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result.
REVIEW: both in a fresh context, neither wrote any of it.
- `design-reviewer`, round 1, on `c427aba`: REQUEST CHANGES, 2 High, 1 Medium, 4 Low, and of the pictures of the canvas "pixel-for-pixel the mockup's". High: played on to its end the tree fell back to 18 Apr 2014; the open log had no room for its entries in a laptop's window. Medium: on a phone the line that says of which day the still is lay on the tree's bright tip, about 3 to 1. All were reproduced and are repaired in `7da16b1`. The four Low are NOTES 7 to 10.
- `director-quality`, round 1, on `c427aba`: FAIL, no High, 3 Medium, 13 Low. Its own comparison of the record with the mockup's, 49,410 values, found the seven links of INFERRED 5 and no other difference. Medium: the same day had other sums depending on how one came to it, and older merges were spread over their month as if that were exact; §10 of the gate stayed green when entries led to the wrong page; its §12 looked for written names in two kinds of element only. It planted twelve faults of its own, and the gate saw two. The three are repaired in `7da16b1`, and its faults on them are red now. Of the Low, one that could turn CI red by chance is repaired, one asked for a line in this report, and eleven are NOTES 11 to 21.
- `design-reviewer`, round 2, on `7da16b1`, only what changed since: REQUEST CHANGES, 1 Medium, and one Low outside the change. The box of a picked thing stood partly under the open log at 1,440 px, in 6 of 8 entries at 900 px of height and in 8 of 8 at 760. Repaired after it. Its own two scripts, run again on the repaired page, find no box over the log in 16 entries and 34 picks by keyboard. No third round is allowed, so its author has not seen the repair.
- `director-quality`, round 2, on `7da16b1`, only what changed since: **PASS**, no High, no Medium, 3 Low. By a script of its own the sums under the title and in the boxes are right on all 5,736 days. Of sixteen more faults that it planted in what the page says, the gate saw six. What the other ten were is NOTES 22, the rest 23 and 24.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- round 1 · 6 findings of Medium or higher · `play.ts · played to its end the tree falls back to 2014 · High` · `tree.css · the open log has no room in a laptop's window · High` · `tree.css · the line on the still, on a phone · Medium` · `facts.ts · a day's sums hang on the way to it · Medium` · `verify-p-tree.mjs · §10 lets wrong entries through · Medium` · `verify-p-tree.mjs · §12 looks in two kinds of element · Medium` · all reproduced, all repaired in `7da16b1`
- round 2 · 1 · `labels.ts · a picked box under the open log · Medium`, new: it came with the repair of the second one of round 1 · reproduced, repaired · 0 left. No fingerprint came back
DECISIONS:
1. **Ruled by L2 on 26 Dec 2026: how `v7` and `main` come in.** `origin/v7` first, then `origin/main`, each with `--no-ff`. `app/verify-future.mjs` as `v7` has it in both places where they clash; `xmrhub\.org` becomes `xmrhub\.io` in the check of XMRHUB's exit link in `app/verify-peers.mjs`; `SITE_PR` and `handoffs/LOG.md` as `main` has them. Limits: for merges before the draft.
2. **Ruled by L2 on the same day, in addition: if more files clash,** both sides stay where both can stand, and this branch's where the handoff takes away what the other side changed. Each such file is named here, and only if neither fits is it a stop. **One did, and git did not show it: `app/verify-future.mjs`,** the same file as in 1. `v7`'s side of it makes facts up, and `main`'s newer check of the facts (#284) wants each program once among the versions, and with a number. With both, 4 of its 320 assertions were red in CI. Both sides stand now by one line, word for word that of the draft of -54 (#288).
3. **A tree that is drawn by the processor gives way to the still.** Chromium 148 refuses such a drawing surface to a page that asks for a graphics card, Chromium 159 hands it out all the same. So a tree that needs more than 200 ms for each of eight frames in a row, at its thinnest, ends, and the still stands there again. The driver's name would say it at once, but asking for it is how readers are told apart, so the page does not.
4. **Words on the tree have a ground of their own,** a soft shade behind the title, dark grounds under the years and the rails' captions, darker glass and buttons. The mockup has none, and the trunk's tip is nearly white: turned behind the title it left its words 1.1 to 1. With pure white behind every word the least is now 4.7 to 1.
5. **Written-out names stay in the record and off the page.** The record has every entry of the mockup's, and so 183 people who sign their commits with a name of several words. The page shows a signature only if it is one word, as a handle is, and else leads to the source.
6. **Limits for the page in `verify-bundle`:** its scripts 116,230 bytes raw, the living tree 45,000 gzip as ordered, its stylesheet 6,936 gzip, its first load 105,000 gzip as ordered. The first and third are what was measured plus 2,000 and plus 500, by the rule that stands beside them. They are carved out of the site's sums, as the MoneroMempool page's are, so no other page's limit moved.
7. **The log stands beside the six places, not over them, and the sums go by whole days.** Both came out of round 1 and both leave the mockup. Why stands below, under `Where the page differs`.
8. **The still for phones is half as heavy, and the head of the page's file asks for the two stylesheets first, then for the still that fits,** and then for the fonts. Before that the largest paint stood at 2,976 to 3,068 ms of 3,000 on the slow phone here, and the gate went red now and then. With the still asked for alone, one load in four still came some 450 ms late, because the scripts had taken the stylesheet's place in the line: 2,600, 3,028 and 3,032 ms in one of CI's two runs, which the gate declined to judge. With the stylesheets first, nine loads in three runs of the gate took 2,576 to 2,668.
9. **Ruled by L2 on 27 Dec 2026: the draft follows `v7`,** though section 4 lets it stay as it is once it is green. `v7` comes in now, and once more when #289 (navigation) is in it, with `--no-ff` and into the same draft. What clashes is settled without asking, by six rules: both sides stand where both can · a list of pages that #289 makes out of `nav/ia.ts` stays away · what one side took away stays away · a gate that a page's session wrote anew stands as it wrote it · a count is counted anew · what a gate holds no more is named here. `verify-p-tree` leaves shard 2 and the chain `verify:e2e` and says itself how long it takes. Limits: these merges, no round of review for their repairs, and a stop only if two of the rules contradict each other. On the merge with #292 only the gates of the files that clashed were run here. Section 6 runs in full on the one with #289, and until then nothing is run or followed.
LEDGER-LINE: none proposed
INFERRED: the brief leaves these open; L2 has corrected none so far.
1. **There are eleven limbs.** The mockup says `13 limbs` and counts two that it calls `Not a repository`. The page counts the repositories and shows the two beside them.
2. **The whole last day counts as recorded,** also after the hour of the reading. MODEL begins at midnight UTC.
3. **`since` stays 1 Sep 2026 in newer records.** From that day on merges stand with their commits, reviewers and hashes, and newer records only add to them. If it moved, the days before it would leave the table.
4. `Three years ahead`, the pace of the last twelve months and their share for each limb are how the mockup's model works, and are typed in the code as such.
5. Seven sources of the mockup lie on hosts that are not on the list of the facts file, or are private documents. They lead to a public page of the same people on the list: Least Authority and Veridise on GitHub, the announcements and the roadmap on `getmonero.org`, the MAGIC fund on `magicgrants.org`. Where there is none the page says `no public page`.
6. `Title, description` in E: all pages of the site share the one title and description in `index.html`. The page has its `h1`, its lede, and its label and note in the menu.
7. A day after the last one whose chat was read says so, and not that nobody spoke.
8. A recorded day with neither merges nor chat says `Nothing recorded for this day` and leads to its commits on GitHub.
9. `as many picture points as its Auto takes`: at most 6.3 million on a desk and 1.4 on a phone, the mockup's own figures, and fewer where the stage has fewer.
SCOPE SWEEP: new: `app/public/tree/record.json`, `app/src/tree/` (31 files and two stills), `app/src/pages/TreePage.tsx`, `app/verify-p-tree.mjs`. A line or two for the address in `App.tsx`, `design/RootBoundary.tsx`, `nav/ia.ts`, `entry-ssr.tsx`, `index.html`, `scripts/routes.mjs`, `routes.d.mts`, `ci-shards.mjs` (its comments), `vite.config.ts` and `package.json`. `scripts/prerender.mjs` also checks the record, links the page's stylesheet, and asks for the stylesheets and the still before anything else. Gates: `verify-bundle`, `-contrast`, `-contrast-page`, `-csp`, `-csp-dom`, `-hydrate`, `-ia`, `-lib`, `-mobile`, `-nav`, `-nojs`, `-origins`, `-pageshell`, `-redirects`, `-shell`, `-vitals`. Since the merges of 27 Dec `verify-future`, `-peers`, `-shards` and `ci.yml` are word for word as `v7` has them. Nothing in the site's shared stylesheets, in `api/` or in the mockup.
DISCLOSED:
- **The session's branch was moved before the work began,** from `0748b48`, without a commit of its own, to `c055258`, the head of `v7`.
- **A merge was begun in the wrong order** (`main` before `v7`) and taken back before anything was committed.
- **Five assertions of the new gate proved nothing at first,** and were found by the planted faults or by running the whole gates on the good tree: one compared a day with itself; the names on the tree at 390 px were not measured, because the log lay over them; the links of the still's log were not among those checked; the strip with the keys was tried where it covers nothing; and the row for this page in `verify-pageshell` had a wrong width, so that it was red on the good page, too. All are repaired, and red and green were seen again.
- **`verify-contrast` had a blind spot** that was there before: it called text at the end of a box that scrolls and is as wide as the page `cut away`. It sees it now, and a control holds that. That control, too, was inert in its first version.
- **Its picture of a whole page is not what a reader sees of the Tree:** it is taken in a window as high as the page, and there the stage and its still are cut otherwise. So the caption's 2.2 to 1 on a phone was missed. The stage is now measured in place as well.
- **Two exceptions more in `verify-contrast`,** both for `/future/tree` alone: words that are true only while a tree lives, and a text of a panel over the tree, if the same text was measured in its panel by itself.
- **`verify-hydrate` waits for the Tree to say how it stands,** at most ten seconds, before it compares its words.
- **The stills are pictures of the mockup's canvas** on the last recorded day, not of the page's. The gate holds the two together.
- **The page has a seam for tests,** `window.__XMR_TREE__`. It lets a gate hold how much is drawn. A page of the site never sets it.
- **`No task over 50 ms` leaves the drawing itself out.** Without a graphics card the processor draws, and the browser waits for it. What is measured is all that the page's own scripts do, from the start of the tree until all can be done with it.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Chromium 148.0.7778.96** was downloaded into the scratch folder, because the container's own browser is another one than CI's. Nothing was installed in the repo.
- **The reference of the slow phone has one home now.** `CPU_REF_MS` and its probe moved from `verify-vitals` to `verify-lib`, unchanged, and `verify-p-tree` §5 sets its phone by them. Otherwise a runner a third slower than this machine would measure another phone.
- **`verify-p-tree` was red by chance twice,** and both times the gate was at fault. Once it read a box that was fading out for 0.16 s as if it stood there: it waits for fades now, tried on a copy where they last two seconds, and on two processor cores alone. Once a touch came so late that the tree had played on to its end, and started it anew: it is given more way now, tried on a copy where each touch comes 700 ms late, on which the gate as it was is red.
- **Two of the later faults were first measured on a wrong page.** Three servers of an experiment of mine still held the ports of the copies. A figure that could not be true showed it, both were repeated, and the tool now refuses a port that somebody answers on. No earlier run was touched: all had ended before those servers began.
- **CI's first run on the draft was red in two gates** that section 6 leaves to CI, and so had not been run here. `verify-coldboot-live`: the new gate switched the cold boot off, though it never opens Home, where alone there is one. It does so no more. `verify-future`: DECISION 2. Both reds were seen here as well, and then the same checks green.
- **What came after round 2 no reviewer has seen,** because the handoff allows two rounds: the place of a picked box (`labels.ts`), the lighter still and the lines in the head that ask for it and for the stylesheets (`prerender.mjs`), five places in `verify-p-tree`, the line in `verify-future`, and the merges of 27 Dec. They rest on the gates, on planted faults and on the reviewer's own scripts.
- **`verify-contrast` stood still once,** on the first merge of 27 Dec, while another gate ran beside it: one move of the mouse on `/live/markets` never came back. Alone it was green. Why the browser stopped is not known. No two browser gates have run side by side here since.
- **One Low is repaired against the rule,** because it broke the goal `no code changes with it`: the gate pressed an entry in the log of the last recorded day, and a day may have none. It goes to the last day that has one now.
PR: #290, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/290. It was opened on `b6a3c27`. After that came its number here, and then the repair of what CI found
LOG-LINE:
- XMRIRISH-20261226-58 · done · v7 — the Tree at `/future/tree`: twelve years of Monero's code as one growing tree, from a record of eleven repositories, chat and checks that says until when it goes (`tree/record.json`, read on 14 Dec 2026); it can be turned, slid and neared, set to any day since 2014 and grown from there, and picked by mouse, touch and keyboard; past the last recorded day the page says MODEL; without a script, with reduced motion, saved data or no graphics card a still stands there, with the key and all tables; a newer record is a file and no code; first load 94,358 bytes · PR #290
NOTES: for L2 and the next handoffs
1. **For -57 and -55: the page is there.** Its address is `R.FUTURE_TREE` in `scripts/routes.mjs`, and its line in the menu stands after The upgrade. The switch that hides it comes with #289.
2. **A newer record is one file, `app/public/tree/record.json`,** and neither the page nor a gate changes with it: tried with one of 31 days more, and with one whose last day has no entry. Its shape and rules stand below. The build stops on one that breaks them and says where. For a newer one `verify-p-tree` §1 asks that what was over on 14 Dec 2026 is still in it word by word, but for one entry in a hundred that was written anew since.
3. **The stills show 14 Dec 2026** and say so under them. A newer one is two files, `app/src/tree/still/<day>-wide.webp` (2,400 × 1,014) and `<day>-tall.webp` (780 × 1,386). They are the canvas alone, from the place `Tree`, with the light off, as WebP at quality 86 and 60. 180 kB at most each, as ordered, but **the tall one should stay near 32 kB:** the largest paint hangs on it.
4. **What the largest paint waits for** is the site's shared stylesheet, 93 kB on the gate's server, which does not compress. It shares the slow line with the still, the fonts and the scripts. Measured in turns, six loads each: as it was 3,068 ms, with the lighter still 2,904, with the preload besides 2,840. In turns again, eight loads each: 2,600 to 3,088 with the still asked for alone, 2,548 to 2,576 with the stylesheets before it. Half the page's own stylesheet would bring some 70 ms more, and is left alone.
5. **Not measured: how a real graphics card draws it.** There is none here and none in CI. How fast it runs and how soon it stands should be looked at once on a desk and on a phone, on the preview.
6. **The upgrades lead to a heading in Monero's own README,** `#scheduled-software-upgrades`. It was not opened from here.

Low findings of the reviews, not repaired:

7. The log of the last day shows raw backticks and a title that ends in the middle of a word, as the mockup does. The title is cut in the record itself.
8. The box of 17 of the 54 twigs with a name says `Opened —.`, as in the mockup: their opening day was not read.
9. After Enter on `View` or `Key`, Tab passes the other buttons at the top before it comes to the panel.
10. The panel `Key` is short on a laptop: 302 of its 847 px at 1,440 × 900. It scrolls.
11. Motion switched off in the moment in which the scene's script is on its way: a dead canvas comes back, unseen over the still, and the geometry is fetched for nothing.
12. **For whoever writes a newer record:** the check lets five mistakes through. A line break in a title or a name (the titles after it then stand on other merges), two entries of one release line, a code in `show` that names nothing, the same pull request twice with the counts to match, and more than 65,535 commits in one merge.
13. On the slow phone, when one comes from another page, one task of 56 to 93 ms about a second before the tree's start, outside of what section 5 asks.

What `verify-p-tree` would not see:

14. nothing of the model drawn past the last recorded day (measured by hand against the mockup's on three such days: as close as the others);
15. motion switched off while the tree lives, if `TreePage.tsx` no longer told it;
16. a worker that is not ended when the page is left;
17. a loop of frames that runs on out of view without drawing;
18. the page held up for 300 ms just before the tree's start;
19. a box of the chat with other numbers than the record's;
20. the words at the tag of a release, which the mockup has in its code and not in `RAW`;
21. `node verify-p-tree.mjs 99` runs no section and exits 0.
22. **Wrong pages that §4 and §10 of `verify-p-tree` let through,** if somebody changes that code. The page has none of them. The boxes of two limbs swapped, because only their sum is compared · a limb's age, and how many limbs there are on a day · the commits of an old month all on its first day · an old month's log empty, or a day's log with its first entry alone · titles of older pull requests shifted by one, because only the number is asked for · a merge's date in the tables a day late · a release tag's box without a link · an older merge's arrow to the last recorded day.
23. **For whoever moves `since`:** it stays 2026-09-01 (INFERRED 3). A season that begins in October would be refused by the build, though it is right: at that month's border the history of `lws` counts one commit in September and the season in October (27 and 36, 26 and 37). And a season with fewer than 500 entries turns §10 red. The check also lets through a commit that is counted in another month of the season, and an older merge that is still open by name.
24. **In the data itself:** the table of the years therefore has 324 and 317 commits for September and October 2026, and the days have 323 and 318. The days of 3, 9 and 11 December show four merges that the sum does not count: #11807, #11822, #11015 and a proposal of `ccs`. They went into release branches or beside the repositories.
25. The End key on the short rail goes to 1 Jan 2027, one day past the rail.

For the merge with #289:

26. **What the merge with #289 has to do here,** besides what git will show: the line with `id !== "tree"` in `nav/ia.ts` goes out, lists of pages that are made from there stay away, and the header, the map, the door and the foot have #289's names in every gate. Then all sizes and counts of this report are taken anew.
KNOWN LIMITS: the same as in the pull request.

BASE COMMIT: `c055258`, the head of `v7` when the work began.

THE COMMITS
- `ff12e6e` the handoff · `e58e940` A · `97bef17` E with D · `c70bf7b` the merge of `v7` (#283) · `786bff9` the merge of `main` (#284) · `390036f` B · `d2ec5ed` C · `e7ce0f0` the merge of `main` (#285) · `c427aba` F · `7da16b1` the repairs after round 1 · `24053c2` those after round 2, and the lighter still · `b6a3c27` and `5b27276` this report · `9ba0849` the repair of what CI found · `5199ec9` the merge of `v7` (#288) · `904aaf5` the merge of `v7` (#292) · then the last changes here

THE MERGES OF 27 DEC 2026, and how each clash was settled
1. **`v7` with #288, seven files, both sides in each.** `ci.yml`: as `v7` has it · `ci-shards.mjs`: `v7`'s lists without `verify-p-tree`, and the seconds of shards 2 and 5 as CI measured them · `prerender.mjs`: the Tree's stylesheet beside those of the folders · `verify-bundle`: the Tree's files and the folders' are both taken out of the site's sums · `verify-contrast`: the Tree's entries, and the one for `/future` where `v7` moved it · `verify-nojs`: three pages with a stylesheet of their own, 29 files, and `v7`'s check of the folders · `verify-pageshell`: `v7`'s line for folders, and the Tree's width.
2. **`v7` with #292, one file.** `verify-vitals`: `v7`'s line for a page in a folder. The probe of the processor stays in `verify-lib`, where this branch moved it.
3. **What git did not show.** `src/tree/still.ts` declared `import.meta.glob` a second time, beside `src/stage/files.d.ts`, and uses that one now · `verify-p-tree` §11 took `src/v7/ids.ts`, the addresses of the folders, for a list of the site's own, and leaves it out by name.
4. **What a gate holds no more.** `verify-shards`: that `verify-p-tree` is in CI's list. It runs as long as its file is there, as every gate that is found by its name.

THE SHAPE OF THE RECORD. Days are decimals since 18 Apr 2014, 00:00 UTC, and every list that stands in time runs forward.
1. `schema` 1 · `readAt` when the repositories were read, UTC, to the minute · `since` the first day of the season, 2026-09-01 · `until` for each part the last day it covers, none after `readAt`
2. `repos` `{id, name, role, url, note?}`, the trunk first · `saplings`, sources that are no repository: `{id, name, role, url?, note, from, root}`
3. `hist.<id>` `{first, m: [[month, commits, merges]], au: {year: authors}, n}`: `n` is the sum of both columns, month 0 is April 2014
4. `tags` `[[name, day]]` of the trunk · `otags.<id>` of the others · `rel.<line>` `{fork, first, last, by: {year: commits}, n}` for each release line
5. `mg.<id>` three numbers for each merge before `since`: day, days it was open, commits · `mgx.<id>` `[number, title, who]` in the same order
6. `season.<id>` since then: a merge `[number, day, title, who, commits, [their days], [reviewers], hash]`, a direct commit `[number or null, day, title, who, hash]`
7. `logs.<channel>.<day>` `[messages, people, [24 hours]]`: the hours add up to the messages
8. `named` the twigs `{r, k, n, t?, w?, o, ot, len?, e?, en?, ev?, b?, draft?, hot?, url?}`: `r` its limb, `o` the day it was opened, `e` `[day, "merged" or "closed"]`, `ev` `[[day, "c" "m" or "v", count, text]]` · `story`, `notes` and `tagNotes` are words for a box, by the thing, the day or the tag
9. `upgrades` `[[day, name, text]]` · `out` `[[day, name, text, url]]` · `meet` `[[weekday, channel, hour, name]]`, Sunday is 0 · `tasks` `[[name, time, what, its time in UTC as a part of the day, 1 or 0 for switched off]]`
10. `roots` `[[group, what, [[source, what, url or ""]]]]` · `show` what the picture points out by itself: `l:` a limb, `b:` a twig, `g:` a root, `u:` an upgrade, `w:` a statement, `t:` a tag

What the build holds against each other, besides the shape and the order in time:
- The merges that `hist.<id>` counts are the rows of `mg.<id>` and the merges of `season.<id>` together. A newer record therefore adds to `hist`, `season`, `logs` and so on, and leaves `since`, `mg` and `mgx` as they are.
- `since` is the first day of a month. From that month on `hist.<id>` counts as many commits as `season.<id>` dates from `since` on: each merge is one, with those of its commits that are not older, and each direct commit is one.
- A pull request that `season` lists as merged has not another end in `named`.

HOW LONG THE TREE TAKES TO MAKE, from the start of its script, drawing left out

| Where | Made after | Lives after | Task over 50 ms |
|---|---|---|---|
| desk, 1,440 px, 2.25 million grains, five loads | 1.4 to 1.6 s | 1.7 to 2.3 s | not asked |
| the slow phone of `verify-vitals`, 390 px, 0.7 million, seven loads | 1.3 to 1.5 s | 1.6 to 2.2 s | none |

The geometry alone, in Node: 0.9 s for the desk and 0.33 to 0.42 for the phone, where the mockup's code takes 3.9 and 1.1. It is made in a worker.

THE FIRST LOAD OF `/future/tree`, in bytes, gzip level 9. Measured before the merges of 27 Dec; with them it is 94,835 bytes, and all of it is taken anew on the last one

| File | Bytes |
|---|---|
| `index` and `vendor`, which every page loads | 90,442 |
| `TreePage`, the page's own script | 3,761 (8,596 raw) |
| **together** | **94,358** by the gate's count, of 105,000 |
| `TreePage.css`, not in the sum | 6,697 (28,945 raw) |
| `future/tree/index.html`, not in the sum | 55,849 (444,416 raw) |
| the still, wide or tall, not in the sum | 124,806 or 31,650 |

What comes after the text: what one can do, `app`, 9,662 · the record 188,881 (620,220 raw) · the living tree, `life`, 20,594 of 45,000, or 38,860 with its geometry, its parts and its worker. Where only the still stands, `life` and what follows it are not asked for.

Every other page grew by 146 bytes in the script they share and by 17 to 25 in its own HTML, 171 at the most of the 200 allowed, all of it the page's line in the lists of addresses.

WHERE THE PAGE DIFFERS FROM THE MOCKUP, and why

**Left out, as ordered:** its header, the panel `Render`, the counters, the design record. With `Render` go the choice between particles and pixels and the setting for the glow.

**What it says**
- Handles in place of written-out names (DECISION 5), eleven limbs (INFERRED 1), public sources (INFERRED 5).
- `Latest` in place of `Today`: the last recorded day is not today.
- MODEL also stands in every box, in the log, in the lengths of the limbs and in what is read out. The mockup says it under the title and on the rails. The long rail's zone is called `Room ahead`, as the layer is.
- The sums are counted by whole days. A merge counts on its own day, and so does a commit of the season. The older commits are known only by month: they are spread over its days, and the page says `about`. The mockup spreads the merges, too, and counts by the hour, so the same day had other sums depending on how one came to it. It spreads a limb's commits by year, and its trunk could have more than the whole tree. A limb's age is counted in whole days, too.
- The log's note on the days ahead ends with `The next reading adds the next real days.`, and not with `The next daily check adds the next real day.`: a newer record comes as a file, and not every day.

**What one does**
- Keys work while the focus is in the stage, not on the whole page (WCAG 2.1.4), and there are more of them: tilt, slide, from limb to limb, twig to twig, root to root and mote to mote. A strip lists them while the tree has the focus of a keyboard.
- On a phone a finger that goes up or down scrolls the page, one that goes across turns the tree, two slide and pinch. In the mockup one finger does all and holds the page. The six places stand in the panel `View`.
- Growing from 2014 leaves the eye where it is once somebody has moved it.
- `Show on the tree` leads from every entry of the log, the sources and the tables to its place and day.

**How it looks**
- Grounds under the words (DECISION 4). Text under 12 px is 12 px.
- The log stands beside the six places and not over them. Over them a window of 1,440 × 900 px leaves its entries 122 px and one of 760 px none, and the mockup has the same flaw. Beside them it is 427 and 287 px.
- The box of a picked thing never covers the title, the buttons or the time panel, and scrolls when its story is longer. Boxes and names keep clear of each other and of the panels.
- One panel stays open where the stage becomes too narrow for two.
- The page stands in the site's frame, under its header and its bar for missing data, and keeps clear of both.
- The first moment is the still, with a line that says of which day it is. The living tree comes over it.
- What is left between the two pictures at 1,440 px is .054 of 255 on average at the most, in the densest cells at the trunk's tip.

EVERY NEW OR CHANGED ASSERTION, AND THE FAULT THAT TURNED IT RED. Each in a copy outside the repo, in Chromium 148.

| Gate, part | What it holds | The planted fault |
|---|---|---|
| `verify-p-tree` §1, the record | it holds the mockup's 7,598 entries, each at its place, and none more | a title changed · a statement missing · two tasks change places |
|  | a changed, a missing and a misplaced entry in each of 14 lists is found, 42 copies | the gate compares places only, not what stands there |
|  | the page's own check stops 21 broken files and says where | the check knows no order in time · one fault that takes out three demands: `since` within a month, commits not counted, a merge that is open by name |
| §2, a month more | the days, the years, the lengths of the limbs and the words go on to the new last day by themselves | one fault each: the last day, the last year, the date over the lengths, the date in the last words are typed |
|  | MODEL begins the day after it | the border is typed as 14 Dec 2026 |
|  | the page says all of that instead of what its file has, and its rails go as far | the page keeps the words of its own file |
| §3, the picture | the whole tree, the room ahead, the crown, the roots and from above, on three days | the camera a tenth of a degree off · a limb is not drawn |
|  | the measure tells both of these faults by itself | the measure is made loose |
| §4, the days | on each of 5,736 days the title, the log and a box say it after the last recorded day and not before | the log of such a day says `Day` · the last recorded day counts as the model's |
|  | the static page says it nowhere, and what a model is | it says it in its last words |
|  | both rails say it on the same days | they say `model` |
|  | on the page: nowhere on the last recorded day and three before it, everywhere on the first and the last day after it | as the first of these |
|  | on each day the words under the title have the merges and commits that the raw file lists until its end, the boxes of the limbs add up to the same, and `about` stands before the season alone | 500 commits too many · the merges of a month all on its middle day |
|  | the page says the same sums and lengths of a day from whichever side one comes to it | the lengths follow the hour |
| §5, the making | no task over 50 ms on the slow phone, set to the reference of `verify-vitals`, and one of 80 ms made on purpose is seen | a task of 60 ms while the tree is made |
| §6, at rest | no frame in two seconds while hidden, out of view or at rest | it draws on where nobody looks · it draws on when nothing moves |
|  | it draws again when it is seen | it does not wake |
|  | its one context is lost when the page is left | the context is not given back |
| §7, the still | reduced motion, saved data, no WebGL2, no graphics card: the still, and no canvas over it | the still is not shown · saved data is not asked about |
|  | neither scene nor geometry is asked for | the scene is fetched for everybody |
|  | a button and the rail set the day, and log and tables follow | the button does nothing |
|  | a tree whose context is lost gives way to the still | the same fault |
|  | where frames come slowly less than half is drawn, and all of it when they come fast | the dial stands still |
|  | a tree that is far too slow gives way to the still | it goes on |
|  | a broken record leaves the still and the words | it takes the words away |
| §8, without scripts | the still, the key and the four tables at 390 and at 1,440 px | no roots on a phone · a row of the key missing on a wide page |
|  | the last recorded day is marked in the static page | it is not |
|  | the head of the page's file asks for the two stylesheets, then for the still that fits, before the fonts and each of them once, and no other file asks for a still | it asks for both stills on every stage · for none · another page asks for one, too · the still before the stylesheets · a stylesheet in another mode than its link, so that it comes twice |
| §9, by keyboard and by touch, each | the four layers go off and on | the motes cannot be put away |
|  | turn, tilt, slide, nearer, the six places | two keys that tilt do nothing · a finger across does not turn |
|  | the day by keys, buttons and both rails, growing, playing on to the end and back to the first day, and it rests there | a key goes on by 31 days instead of 30 · a tap on a rail does nothing · at the end it goes back to 2014 · a second press does not stop it |
|  | a limb, a twig, a root and motes are picked, read out and let go | the key for the roots goes to the chat · a tap picks nothing |
|  | a finger that goes up the tree scrolls the page | the tree holds the finger fast |
|  | the strip with the keys covers neither what is picked nor a panel, at 1,440 and at 390 px | the words do not know of the strip · it does not give way on a phone |
| §9, with a mouse | drag, Shift, wheel, click, hover | Shift does not slide |
|  | at 1,440 × 760 px the log has room for its entries, and covers no box, nor the places, nor the bar of the days | it is 300 px lower · it lies over the places |
|  | there the box of what an entry leads to stands clear of the log, the places, the bar and the other boxes | it looks at the stage's edges alone |
| §10, the sources | each limb, year, month, recorded day and root leads to its source, or says that there is no public page | one fault each: a release line leads to the trunk · the months lead nowhere · an empty day leads nowhere · a rootlet without a page does not say so |
|  | each of the season's 988 entries stands on its day, and each of 6,011 merges in its month, under its own address, and no other does | the entries of a day lead to the trunk · a commit is looked for in the trunk · a merge leads to the list of merges |
|  | so does each row of the logs, and the link of each of 6,842 boxes leads to what the box tells of | the box of a bead leads to the upgrades |
|  | all 20,232 links go to `github.com` or a host of the facts file, and tell it nothing | a source on another host · a link without `noreferrer` |
|  | each of 6,947 arrows leads to a thing that stands on the tree that day | the arrow of a tag leads nowhere |
|  | from a day in the model an arrow leads back to a recorded one, but a limb's and a root's keep the day | a limb's leads back, too |
| §11, the address | the router, the static files, the sitemap and the menu have it | the sitemap does without it |
|  | so do the 14 files that name two thirds of the addresses | one of them does without it |
| §12, hygiene | none of the 183 written names is on the page, but where a title in git does so itself (two do) | written names are shown · in the tables alone · beside a commit's title |
|  | no title of the record is in a script | one is |
|  | no word on the living tree is under 12 px or too faint, whatever stands behind it, at both widths and in three themes | names at 11 px · no shade behind the title · the glass does not dim · the box of a picked thing covers the day on a phone |
| every load of the gate | the browser speaks to the site alone | a picture from another host, with headers that allow it |
|  | nothing is said of an error | one is logged |
| the build itself | it stops on a record that breaks the check | two commits out of order: `season.monero[5]: is out of order in time` |
|  | and where it does not find the still that the page's head has to ask for | the picture is written otherwise |
| `verify-bundle` | the Tree's scripts, its living part, its stylesheet and its first load (new) | 60 kB more in every sum |
|  | nothing else loads one of its six scripts or links its stylesheet (new) | another page does |
|  | 63 chunks, 4 more or less (was 58) | the count as it was |
| `verify-vitals` | largest paint 3,000 ms, blocked 400 ms (new row) | the still comes four seconds late · 700 ms of blocking |
| `verify-contrast` | the log, the key and the sources in their panels, and what cannot be seen is told (changed) | the log at 11 px · a text of a panel cut away |
|  | the Tree's stage in a window of the reader's height, and not only on the picture of the whole page (new) | the still's caption on the bare still: 2.08 to 1 at 390 px, in all three themes |
|  | text at the end of a box that scrolls and is as wide as the page is measured (new) | the helper as it was |
| `verify-pageshell` | the record is 1,280 px wide, in the middle (new row; by hand only, not in CI) | it is 1,180 |
| `verify-future` | the facts it makes up keep the check's rule for versions (changed) | the gate as it was: `versions has the same record twice` |
| `verify-csp-dom`, `-ia`, `-nav`, `-nojs`, `-shell` | one page and one address more in each count, and the line in the menu (changed) | the address is taken off the list · its line out of the menu · it stands under Learn · its static file is served without its body · another page links its stylesheet |
| `verify-csp`, `-hydrate`, `-mobile`, `-redirects` | one address more in each count (changed) | the address is taken off the list, planted by `director-quality` |
| `verify-origins` | no other host, on this page, too (changed) | a picture from another host |
| `verify-hydrate` | this page's words are compared once it says how it stands (changed) | the page marked its last recorded day 250 ms after the text: the fault was the page's own, and is repaired |

A record 31 days longer as the site's own file, with no code changed: `verify-p-tree`, `verify-nojs` and `verify-hydrate` stay green, and `verify-p-tree` also where the last of those days has no entry.

SECTION 6, on `24053c2`, one after the other, in Chromium 148: `typecheck`, `build`, `verify:static`, `verify:bundle` 55, the 19 files of `api/_tests`, `verify-p-tree` 67, `-nojs`, `-hydrate` 44, `-nav` 157, `-shell` 112, `-origins`, `-motion` 21, `-cls` 35, `-vitals` 24, `-contrast` 163, `-mobile` 82 and one skip that `v7` has as well. All 16 exit 0. After that came what CI's first run asked for: the order in the head of `future/tree/index.html`, the only file of the build that changed, the line in `verify-future`, the switch and the check of that head in `verify-p-tree`, and CI's seconds in `ci-shards.mjs`. With it all 16 were run again and exit 0, with the same counts, `-vitals` three times. So do, of the gates left to CI, `verify-coldboot-live` 22, `-future` 320, `-csp-dom` 35, `-ground` 43, `-tor`, `-perf` and `-degraded`.
On the merges of 27 Dec, in CI's browser and with its fonts: `typecheck`, `build`, `verify:static`, `verify:bundle` (62 checks, then 72) and the files of `api/_tests` on both; `verify-nojs`, `-pageshell`, `-contrast` 164 and `-p-tree` on the first, of which the last had one red, the list of addresses in 3 above, and its part is green since; `-vitals` 24 on the second. The rest is CI's until the merge with #289.

THE `verify` SKILL, on the built site as `serve-dist` serves it, cold boot off, 26 and 27 Dec 2026

1. `/future/tree` typed at 1,440, 1,760 and 390 px, Classic: `The Monero tree`, the still first, then the living tree over it; nothing wider than the page; no error in the console.
2. With the mouse at 1,440: turned, slid, neared, all six places, a box opened under the pointer, #170 picked, its link to GitHub, let go by a click beside it; each layer off and on; both rails; grown from 2014 and played on past 14 December, where the title, the log and every box say MODEL.
3. With the keyboard alone at 1,440: the same from the first Tab on, and from limb to limb, twig, root and mote, each read out; `Show on the tree` from the days, the years, the limbs, the roots, the sources and the log.
4. By touch alone at 390: a finger up the tree scrolls the page and leaves the tree as it is, one across turns it, two pinch and slide; places, layers, rails, picking.
5. Its record: each link of its bar puts its part right under the bar. `/future/tree#day-2026-10-09` typed: the fold opens and the day stands there.
6. Reduced motion at 1,440 and 390: the still, the day by buttons and rail, log and tables follow; the scene is not asked for. Motion switched off while it grew: the still, at that day.
7. The record blocked, at all three widths: the still, 105 days and all words stay; the console says that the record did not come.
8. Through the menu with the mouse at 1,440 and with a finger at 390, and through the palette from Home; left while it grew, and back again.
9. Indigo and Phosphor at 1,440 and 390, log and key open, a twig picked. `prefers-contrast: more` at 1,440: the grounds are solid.
10. `/future` and Home at all three widths: as before, nothing wider than the page.

Found and repaired on the way: the nine release lines' links led nowhere · a finger that scrolled the page also turned the tree · on a phone the panels lay over the buttons, and the box of a picked thing over the title · the strip with the keys covered what was picked · near the trunk's tip the boxes were tried for a place one by one, for more than sixty frames.
After round 1, at 1,440, 1,760 and 390 px: played on to the end it rests at 30 Dec 2029, once more begins in 2014, played back it rests at 18 Apr 2014; the counts are the same whether one steps on to a day or back to it; the log open beside the places at 900 and 760 px of height; the line on the still in three themes; an arrow from a day in the model.
After round 2: the first entries of the log pressed at 1,440 × 900 and × 760 px and at 390: the box stands whole and beside the log, its link can be read. The still at 390 and 1,440 px without scripts: sharp, asked for once. Nothing in the console, also not of a preload that was not used.
After CI's first run: the page typed at 390, 1,440 and 1,760 px, on a slow line at 390 and 1,440, without scripts at both, and with the window made narrow while it loads. The first thing that shows has its colours and the still already; the two stylesheets, one still and the fonts are asked for in this order, each once; nothing in the console. `/future` and Home as before.
On the merges of 27 Dec, at 390, 1,440 and 1,760 px: from the 404 page, from the wall of the simulators and from Time tide, which share one canvas, to the Tree by the menu, from the first by the palette as well, and with Back and Forward. The shared canvas is kept, the Tree gives its context back each time, and nothing of it stays when it is left while it is made. At 390 and 1,440: Indigo, Phosphor, reduced motion, no scripts; at 1,440 the record blocked and the window made narrow while it loads. `/future` and Home as before. Nothing in the console.
UNVERIFIED: a real graphics card, a real phone, a screen reader (what is read out was checked as text).

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to -48 stand in -54.
