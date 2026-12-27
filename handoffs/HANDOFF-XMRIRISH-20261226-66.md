---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-66
branch: claude/optimistic-fermat-nhsexz
base: v7
status: done
archived: false
mode: normal
outcome: "Bitcoin, Demand and Bottom line stand as approved: two houses at night, seven forces on one core, and the end of a trail."
written_by: cowork
owner: claude-code
---

# HANDOFF — Bitcoin, Demand and Bottom line

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-66.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Bitcoin, Demand and Bottom line look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `bitcoin` | Bitcoin | `/monero/comparison` | `monero/50-bitcoin.js`, `51-bitcoin-page.js` |
| `thesis7` | Demand | `/monero/thesis` | `monero/70-seven.js`, `71-seven-page.js` |
| `bottom` | Bottom line | `/monero/bottomline` | `monero/80-bottom.js` |

Three chapters that argue. The old Demand page has 28 sources in `thesisData.ts` and a gate, `verify-thesis`. The comparison names what Bitcoin does better, and that stays.

**Live, and where from:**

- Bitcoin: reward, block time and hashrate of Monero from the hooks. What miners will be paid in 2060 is worked out from the two rules, and the page says so.
- Bitcoin, `Coins today`: Monero's from `/api/xmr/emission`. Bitcoin's is worked out from its rule, 450 a day until the next halving, rounded to a tenth of a million, and the page says so. The line over the table has today's date.
- Bottom line: the ring of today and what comes after it from `useStanding("protocols")` and `fork`. `more than 150 million` is the note of the figure `set` of FCMP++ there.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Bitcoin:

- First block on 3 Jan 2009, a block every ten minutes, half the reward every 210,000 blocks: <https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp>
- First block on 18 April 2014: <https://bitcointalk.org/index.php?topic=563821.0>
- A block every two minutes, 0.3 XMR a minute for good, 300 kB without a loss: <https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h>
- Taproot, 14 Nov 2021: <https://www.theblock.co/linked/124276/bitcoin-taproot-activated>
- How the room in a block grows, in Monero: <https://www.getmonero.org/resources/moneropedia/scalability.html>
- The fixed limit, in Bitcoin: <https://github.com/bitcoin/bitcoin/blob/master/src/consensus/consensus.h>
- Mining on any processor: <https://github.com/tevador/RandomX#readme>
- All move on one day: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- A payment with one input and two outputs takes 222 bytes on the disk, which Bitcoin counts as 141. Monero’s takes 1,533: <https://bitcoinops.org/en/tools/calc-size/>
- 19,687,500 bitcoins at the halving on 20 Apr 2024, 450 a day since then: <https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp>

Demand:

- 1. A form for each sale: <https://www.irs.gov/form1099da>
- 1. EU, since 1 Jan 2026: <https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en>
- 1 and 2. GENIUS: signed on 18 Jul 2025, in force on 18 Jan 2027 at the latest, and who issues must be able to freeze: <https://www.govinfo.gov/content/pkg/PLAW-119publ27/html/PLAW-119publ27.htm>
- 1. EU, 10 Jul 2027: <https://eur-lex.europa.eu/eli/reg/2024/1624/oj>
- 2. Five years on 6 Nov 2025, four years on 19 Nov 2025: <https://www.justice.gov/usao-sdny/pr/founders-samourai-wallet-cryptocurrency-mixing-service-sentenced-five-and-four-years>
- 3. 76,000 cameras mapped, more than 5,000 agencies, 17 Feb 2026: <https://www.npr.org/2026/02/17/nx-s1-5612825/flock-contracts-canceled-immigration-surveillance-concerns>
- 3. At least 56 towns in 2026: <https://www.newsweek.com/map-shows-cities-canceling-flock-cameras-amid-backlash-12372862>
- 4. About 70,000 people, October 2025: <https://discord.com/press-releases/update-on-security-incident-involving-third-party-customer-service>
- 4. A million e-mail and 272,000 home addresses, 2020: <https://www.ledger.com/blog/update-efforts-to-protect-your-data-and-prosecute-the-scammers>
- 5. 48%, and 73 exchanges by reports: <https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights>
- 6. $104 billion of $154 billion in 2025: https://www.theblock.co/news/regulation/2026-01-08-crypto-crime-150-billion-usd-2025-state-actors-scale-onchain-chainalysis-384753 and https://decrypt.co/360146/iran-regime-crypto-activity-topped-3-billion-illicit-transactions-2025
- 7. The rings and their years: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- CLARITY, 49 to 50: <https://www.theblock.co/news/regulation/2026-09-15-this-one-stings-clarity-act-fails-senate-is-cryptos-biggest-regulatory-push-dead-415135>

Bottom line:

- A ring of 16 since 13 Aug 2022: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- Who pays you again and again can sometimes narrow you down (the EAE attack): <https://www.getmonero.org/2024/04/27/fcmps.html>
- What the owner of somebody else’s node can see: <https://www.getmonero.org/resources/moneropedia/remote-node.html>

**Words that change against the mockup.** L2 checked every sentence once more, and these lose:

- Bitcoin, `It is lighter`: `about a tenth of the space` becomes `about a seventh of the space`. A tenth is only right in the unit in which Bitcoin gives a discount.
- Demand 1: `pass their customers’ trades to the tax office` becomes `collect their customers’ trades for the tax office`, and after it stands `The first lists are due in 2027.`
- Demand 3: `More than 5,000 agencies use them` becomes `One maker alone has contracts with more than 5,000 police agencies.`
- Demand 3: `Thirty towns have thrown them out again` becomes `At least 56 towns turned them off or turned them down in 2026.`
- Demand 4: the second and third sentence become `In October 2025 Discord said that pictures of the identity papers of about 70,000 people may have leaked from a supplier. The e-mail addresses of a million Ledger customers are out since 2020, and 272,000 home addresses with them.`

## 3 · SCOPE

**IN**

**A. The pages,** in `bitcoin`, `thesis7`, `bottom` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Bitcoin.** Taproot dates from 14 Nov 2021. `Where Bitcoin is stronger` is as long as the other side.
- **Demand.** Seven forces, one to be picked in the picture and in the row. CLARITY is no law: the Senate's vote to take it up failed 49 to 50 on 15 Sep 2026. GENIUS was signed on 18 Jul 2025 and takes effect in January 2027. The 73 delistings of 2025 are `some reports`, cited by TRM Labs. The sentences against Samourai's founders as in the mockup.
- **Bottom line.** 1, 16, 256, 4,096 and 65,536: rings of sixteen, four steps back, drawn and counted. `Where the answer is yes` stays as plain as it is: an exchange that knows you, an address that you show, a computer that is not yours.

**F. The gates:** `verify-thesis` follows the new Demand page, `verify-p-bitcoin` and `verify-p-bottom` are new. The rows for these pages in `verify-chart-legibility` follow. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -66. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#bitcoin`.
- First load, gzip: 110,000 at most for each. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-stage` is green for `bitcoin`, `thesis7`, `bottom`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Every one of the 28 old sources is used again or named in section 7 with the reason.
- [x] The curve of what miners are paid is right at five years for both coins against a calculation by hand.
- [x] Each step back shows sixteen times as many lights as the one before, counted in the scene.
- [x] Both sides of the comparison have the same number of lines, and none of them claims what its source does not say.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/monero/comparison`, `/monero/thesis` with each of the seven, `/monero/bottomline` with each of the four steps, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-thesis`, `verify-p-bitcoin`, `verify-p-bottom`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Everything in section 3 is built, tested and reviewed, and `v7` at `257b3750` (#292), the base from here on, and `main` at `a451c2d` (#286) are in the branch. L2 may want to look first at DECISION 4, at LOOP LOG 15, at the second half of DISCLOSED, and at NOTES 1, 15 and 18.
MODEL: the lead on the session's configured model, which wrote the pages and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. No writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: it asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result.
REVIEW: two rounds, each in a fresh context.
- **Round 1, on `e3a207c`,** three `design-reviewer`, one for each page, and two `director-quality`, one for the figures and the gates and one for the facts and the list of D. All five asked for changes: none high, 14 different ones medium, 26 low. The 14 are repaired, each with a check that was red before and is green now. The low ones stand in NOTES.
- **Round 2, the last, only on what changed since,** on `7bf24f6` with the ground of -54 at `39a44c4`: one `design-reviewer`, and two `director-quality` for the same two parts as before. The one for the figures and the gates approved. The other two asked for one change each, both medium, and both are made. 13 low ones: those about a page or a gate stand in NOTES, those about this report are corrected in it.
SCENARIO-STATUS: none, normal mode
LOOP LOG: `file · rule · severity`. Round 1: 14 findings, 1 to 14. Round 2: 2 findings, 15 and 16, and 13 of the 14 confirmed as closed. All are closed now.
1. `bitcoin/coins.ts · a figure is right on every day · medium`: from January to April of a halving year the curve left out one step. It counts by the year now. The gate asks at the end of 2027, on 1 Feb 2028, in 2031 and in January 2032.
2. `bitcoin/page.tsx · a fact has the link that says it · medium`: the 1,533 bytes stood under a link that does not have them. The line names the payment they were read from.
3. `bitcoin/page.tsx · every state with less motion · medium`: the second state was only there in words. It has a still of its own now.
4. `thesis7/page.css · nothing lies on a name · medium`: between 901 and 1,200 px III and IV ran under the card. Looked at in 21 sizes of the window.
5. `verify-p-bottom.mjs · a check that sees nothing · medium`: it stayed green with the live figures typed in. It answers with other values now.
6. `bottom/page.tsx · a silent feed leaves no wrong sentence · medium`: without a figure for the ring sentences were broken and two drawings empty. Every sentence holds without it, and a drawing without a figure is not there.
7. `verify-p-bitcoin.mjs · a check that sees nothing · medium`: it stayed green with wrong fixed figures. It reads them from the page now.
8. `verify-p-bitcoin.mjs · a check that sees nothing · medium`: one dot in place of each heap passed. It counts the grains of the curve, of the tree and of the cloud.
9. `thesis7/facts.ts · day and source · medium`: 104 and 154 billion stood under each other's source, and Decrypt's month was wrong.
10. `thesis7/facts.ts · day and source · medium`: the counts of the towns and of TRM Labs stood without their days.
11. `bitcoin/page.tsx · a fixed fact without a source · medium`: `It is everywhere`, see DECISION 4.
12. `thesis7/page.tsx · more than its source says · medium`: the duty to freeze stood there without the country, and as if it held today.
13. `thesis7/page.tsx · more than its source says · medium`: `and it has not happened yet`. It went.
14. `section 7 · the list of D leaves nothing out · medium`: it left out sentences of the old pages. All 424 were gone through again.
15. `thesis7/page.css · nothing lies on a name · medium`, **the same as 4:** in windows higher than wide, from 901 to about 1,000 px, the moving picture still put III under the card. III ends before the card in every window now. The reviewer had laid this very rule over the page and found it right. `verify-thesis` looks into one such window with the picture in motion, red before and green now. Beyond that I worked the seven names out for 2,070 window sizes over the whole swing of the camera: none lies under the card. By `CLAUDE.md` a finding that comes back is NOT CONVERGING, and the handoff allows no third round, so nobody but me has looked at the page since this last change of one rule.
16. `section 7 · a quote is what the page says · medium`: the list of D still quoted the old sentence on stablecoins. Corrected, and a script compared every quote in the list with the built pages.
DECISIONS:
1. **The scenes are the mockup's, point for point.** The order of the random numbers is kept, so each picture has the same points at the same places: 192,263, 189,502 and 185,754. They were compared as numbers, with the shaders. Over 100,000 points are built in slices.
2. **The day of a fixed fact** is the day on which it happened. What somebody counted has the day on which they published it, and what a code or a site says has the day on which it was read, 26 Dec 2026. Where a source has only a month or a year, only that stands there. Bitcoin’s line on the 73 exchanges has the year in which they left.
3. **Every state can be read without the picture.** Beside each control stands a sentence, or a card, that says what is shown and is read out. With reduced motion, with data saving and without WebGL the still stands alone, and the words change all the same. With scripts blocked the words of the states that nobody can reach there stand below the row.
4. **Bitcoin, `It is everywhere`, is worded anew.** The mockup says that every exchange, many banks and some funds have it. That is what companies do, and neither section 2 nor the old page has a source for it. Now: `More exchanges have it, and buying a large amount moves the price less. By some reports, 73 of them dropped Monero in 2025.` The link is that of TRM Labs. That more exchanges have it follows from the 73 and has no source of its own, and the part on the price is how a market works.
5. **Bitcoin: both payouts are counted on 365 days,** so Monero's is 157,680 a year and Bitcoin's of today 164,250. `Today both make nearly the same number.` stands while they are within 10 % of each other. After the next halving it says `Today Monero makes more of them.`
6. **Bitcoin: how many coins there are today** goes on after the halving of 2028 by the same rule, with an era of 210,000 blocks at ten minutes each, which ends on 17 Apr 2028.
7. **Demand: the names in the picture have a dark shadow of their own.** On a stream that shines they had less than 4.5 to 1.
8. **Demand and the static file.** The seven names stand in the page without a script too, where the camera of the still has them. No other page of the ground has words that lie in the picture, so the way to do it is in this folder (`PLACED` in `page.tsx`).
9. **Bottom line: 15,000 grains in place of 15,400.** The mockup counted 154 million outputs. The daily facts say `more than 150 million`, and a grain is 10,000 of them.
10. **Bottom line without the figure.** Should the daily check no longer say how large a ring is, the page says `many` and `a ring today`, with dashes for the numbers, and leaves out the drawing.
11. **Bitcoin: the second still lies in `before/`** and not in `stills/`, because `take-stills` empties that folder and takes only the first state. `node src/v7/bitcoin/before/take.mjs` takes it again, after `npm run build`.
RULED by L2 on 27 Dec 2026, in one text for eight sessions, with what it means here:
- All decisions above stand, and so do the words of NOTES 4 and 11. Nothing on the three pages changes. What follows from that text needs no new review.
- The row `/monero` in `verify-bundle` may go to `117_000` if it turns red only because there are more folders. It is green here (116,295 of 116,600), so it was not touched.
- A draft that is green stays as it is, also when `v7` moves on, unless GitHub says that the two clash.
- In a second text, for this branch alone: `app/verify-chart-legibility.mjs` goes back to exactly what `v7` has, in a commit of its own. It runs in no shard of CI, -69 takes it out, and five branches change the same lines. Done in `3f8765d`. This takes the place of the last sentence of part F, and nothing else changes with it.
- In a third text, for the sessions that are at this point: `v7` stands still for this branch at the state that it has, `257b3750` (#292). No further merge of `v7` or `main` and no new run of section 6 because one of them moved, in place of the line in section 4 that asks for it. CI and L2 test the merged tree. Once the draft is green it stays as it is.
LEDGER-LINE: none proposed
INFERRED: the brief leaves these open.
- `The same number of lines` on both sides of the comparison means the points in the list, three and three, and not lines of text on the screen.
- `A test answer with other values changes every live figure` is asked of each figure by itself: pace, coins, reward and hashrate on Bitcoin, the ring with all that follows from it, the crowd and the start on Bottom line, the crowd and the start in the seventh sentence of Demand.
- `Every word and every table of the pages is there` with scripts blocked: the live figures are the dash or the copy of the daily facts that is built in, and the words behind a button that does nothing there stand below it.
- `Right against a calculation by hand` for the curve: the years 2026, 2028, 2032, 2040 and 2060, typed into the gate and not taken from the code.
- On a phone the seven names are not in the picture, as in the mockup, and the row does it alone.
SCOPE SWEEP: `git diff --name-only origin/v7...HEAD` names 40 files. 34 lie in the three folders, and beside them stand `app/verify-contrast-page.mjs`, `app/verify-p-bitcoin.mjs`, `app/verify-p-bottom.mjs`, `app/verify-pageshell.mjs`, `app/verify-thesis.mjs`, `handoffs/HANDOFF-XMRIRISH-20261226-66.md`. Nothing of this is outside YOURS.
DISCLOSED:
- **The session's branch was moved before the work began.** It stood at `e6a3999`, a state of `main`, without a commit of its own, and was set on `2903663f`, as the handoff says.
- **Two more environment values were printed once, against section 4:** beside `CLAUDE_EFFORT` also the two places where the container keeps its browser. Neither is a secret, and nothing of it is in the repo.
- **A commit of mine was amended once** before anything was pushed, because it had no signature.
- **The branch was pushed as a backup** at 21:55 and 23:10 UTC on 26 Dec 2026, and at 00:10, 00:26, 01:00, 01:24 and 01:38 UTC on 27 Dec, before -54 was in `v7`, and at 04:33 UTC with what L2's second text asks for, each time without a pull request.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **What was read outside:** the reviewers of round 1 opened public files of the projects that section 2 links to, pages of `getmonero.org`, and a public copy of the text of the report by Chainalysis, all without an account and without a word about this project. I asked the preview of the branch of -54 for three answers of `/api/xmr` and got the login page of Vercel. I did not try to get past it.
- **Round 2:** the reader of the facts asked a web search again and tried to open Newsweek, Decrypt and TRM Labs once each, in vain. The reader of the gates planted nine faults in a copy of its own, and all three page gates stayed green: NOTES 15 says what they do not see.
- **Faults of mine that my own checks found, and that are repaired:** the names over the picture were too faint while their stream shone; Bitcoin's two names lay under the line that says that the feeds are down, and so did the edge of Demand's card; the outer dates of Demand's first drawing stood outside of it on a phone; on Bottom line the list lay over the picture on a phone; without a script Demand had no names in the picture; each lede changed its number of lines when the font came, and all below it jumped (0.013 to 0.018 at 390 px, 0.0006 at most now); words that only a screen reader hears made the frame of the site scroll at 1,440 px; my own gates ran out of time in the Chromium of CI, where a moving picture holds up every other page of the same browser. They are measured in both now, and the look that LOOP LOG 15 added was too slow there at first, too.
- **The preview was left alone.** A connected tool of Vercel could open it by making a share link for the deployment. That changes who can open it, so I did not use it, and the live answers stay UNVERIFIED.
- **One read was refused** by the rule against merging through `gh api`, because its filter asked for the field `merged_at`. I read the list of open pull requests without that field.
- **All branches of the repo were fetched once** and not by name, to see whether another session's page leans on what NOTE 18 describes. They were only read.
- **The merge was rehearsed** in copies outside the repo while -54 was still being written, once with all commands of section 6.
- **`v7` and `main` were merged in as they moved,** as section 4 asks: `v7` at #288, `main` at #286, and `v7` again at #292. Section 6 ran after the first two and once more after the last.
PR: #305, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/305. It was opened on `72f7ac6`, and after it came this line alone. What CI said stands in its text.
LOG-LINE:
- XMRIRISH-20261226-66 · done · v7 — Bitcoin, Demand and Bottom line as approved: two houses at night, seven forces on one core, and one payment followed back through 65,536 lights; 39 fixed facts, each with its day and its link; `verify-thesis` asks the new page, `verify-p-bitcoin` and `verify-p-bottom` are new.
NOTES: for L2 and the next handoffs
1. **On a phone the line that says that the feeds are down covers the first line of every V7 headline.** It is 91 px high at 390 px, and the 404 page of the ground has it too. NOTE 17 of -54 gives it to -55.
2. **The ground has no stand-in face with the widths of Geist,** as it has for the serif and the mono. A page whose lede stands above other content jumps on a phone when the font comes, if the number of lines changes. Here the lines are broken by hand. A stand-in for Geist in the ground would spare every page that.
3. **When FCMP++ is active, Bottom line has to be written anew:** the picture and the three locks are about rings. Should the figure `ring` no longer read `<number> outputs`, the page shows a dash in its place and claims nothing.
4. **`At least 56 towns` is a count from August 2026 that Newsweek took from DeFlock.** Later ones are higher: 149 and then 153 cities and counties by DeFlock, 209 local governments in the database of the Institute for Justice on 15 Sep and 311 on 19 Nov 2026. The sentence stays true, and L2 has ruled that it stays.
5. **Most sources were not opened in this session.** Of the hosts that the three pages link to, the container's network allows `github.com` and `www.getmonero.org`. All others L2 read on 26 Dec 2026. What a web search could confirm is confirmed, see REVIEW.
6. **Lines that speak of the old pages and were left:** a comment in `verify-lib.mjs` names §4 of `verify-thesis`, which is §7 now; a message in `verify-hero.mjs` names a line of the old `BottomLineTab.tsx`; `verify-desktop.mjs`, which nothing runs, opens `/monero/bottomline` in search of a long page; `verify-future.mjs` reads the old `thesisData.ts`, which stays until -69.
7. **`verify-pageshell` runs in no shard of CI.** It looks for two figures on Bottom line and is green here. That the words of a drawing stay inside it and off each other is asked by no gate since `verify-chart-legibility` went back to what `v7` has (see RULED).
8. **The next halving of Bitcoin is worked out** for 17 Apr 2028. The real day will be some days off, and `FACTS.btcCoins` with `coins.ts` then want the real one.
9. **Narrower than 390 px.** At 360 px the last button of Demand's row, VII, is cut by 16 px and can still be tapped. At 320 px it lies outside of the picture, and only the keys reach it. All seven stand in the list below. At 320 px the grains of neighbouring years touch on Bitcoin, and at 360 px two labels of Demand's first drawing run together. All of it belongs to 7.1.
10. **The payment of 1,533 bytes** is the one that the mockup's own notes name, `08cef678…` in block 3,836,454. No node could be asked from here whether it stands there. The page of Bitcoin Optech has the parts of the 222 bytes and not the 1,533, though section 2 gives it for both.
11. **What the second review gave L2 to weigh, none of it wrong, and L2 has ruled that the words stay:** Bitcoin says that of a Monero payment there is `nothing to follow`, and that it `shows nothing`, while a ring of 16 leaves odds, as Bottom line says · Bitcoin's side leaves out what many would name first, that it is the oldest and has the most miners · `since 20 Apr 2024` is not in the file that is linked for it · the upgrade of August 2022 had two days, the 13th and the 14th, one for each step · the blog post linked for the pattern that gives you away names the attack and does not explain it · Tor hides where a wallet speaks from, and not when · Ledger may have named more than 272,000 addresses later · the four dates of Demand's first drawing include July 2027, which the text beside it does not explain.
12. **What changes with the daily facts:** after FCMP++ has started, Demand's VII still says `of 16 since 2022` · a ring larger than 20 is drawn as 20 lights · both gates ask for the ring of 16 and the 150 million of the copy that is built in, so they turn red on a right page when that copy changes, and the expected values are then to be set anew.
13. **Small things that were left:** a block without a reward would show `0.0000 with its fees` · Monero's `Coins today` says NODE, though the site's server works it out from the height · with less motion Demand's picture keeps the stream of II lit, whatever is picked, and on a phone a step on Bottom line changes only its button and the list · without a script Bottom line speaks of a crowd at the left and the right that only a script draws · the words of Demand's first two drawings stand about 10 px lower than in the mockup · the arrow ↗ is read out as part of each link's name · `verify-thesis` does not read the lines `One grain is …`, the dates under the first drawing, the headline and the last card.
14. **The server answers an empty list of blocks with 200 when no node answers,** so the page then shows a dash with NODE and not with `unavailable`. That is `api/`, and not touched here.
15. **What the three page gates do not see,** each tried by the second review with a fault that left them green. The pages are right in every one of them:
    - Grains are counted, but not where they lie or whether they shine. A heap drawn on one spot passes, and so do 48 lit dots in the colour of the dark ones.
    - With less motion on a phone, Bitcoin's second still could be the first one.
    - The two headings over Bitcoin's table are not read. Of Demand's buttons only two are followed into the picture, and in V only the numbers and a few words are asked for.
    - A crowd counted in billions is worked out in Bottom line, and no gate asks for it.
16. **Small things from the second review that were left:**
    - Demand, 901 to 921 px wide: the box of IV reaches up to 3 px onto that of VII. No letters touch.
    - Demand, 1,760 by 700 or 800 px: in the still, VI passes the lower edge of the picture by 3 px.
    - Bitcoin on a slow line, with motion: who presses the second button before the scene is there sees its still, and then for a quarter of a second the one of tonight.
    - Bitcoin, `It is lighter`: the small print does not say which of the two sizes is Monero's. It has to be read from the heading and the block. Its 222 bytes come from adding up the parts that Optech lists for a payment of the common kind with a signature of 71 bytes. The calculator itself shows 140.5 for what Bitcoin counts, and 226 bytes for the oldest kind.
    - Bottom line, should the daily facts lose both figures: a heading over nothing but the link to Updates.
17. **The footer in windows narrower than about 1,200 px** wraps onto two or three lines, 41 to 53 px high, and `frame.css` reckons with 28.5. At 901 px two pixels of Demand's row of buttons lie under it.
18. **One sentence in the guide of -54 does not hold** (HOW A PAGE IS ADDED, step 2). `hidden` with the class `nojs-reveal` stays shut inside a V7 page when no script runs, measured in Chromium 148 and 159: `.v7 [hidden]` in `frame.css` is `!important` inside a layer, and that beats the `!important` in the `<noscript>` of `index.html`. No page leans on it so far, and each session has a way of its own, here `.noscript` in the two sheets. One rule in the frame's layer would do it for all, also for a part that has a `display` of its own, which it leaves shut as long as the script runs. Tried in a copy with JavaScript off, with a bundle that never comes and on a healthy page: `.v7 .nojs-reveal[hidden]:is([data-boot="dead"] *) { display: block !important; } @media (scripting: none) { .v7 .nojs-reveal[hidden] { display: block !important; } }`.
19. **Scripts that are blocked by a rule and not by a switch** (NoScript, the Tor Browser at its safest level) were not tried. `(scripting: none)` may not match there. Two lines would then be missing: Bitcoin's sentence on where the coins were before, and Demand's on the stone.
20. **`ci.yml` gives its jobs no `timeout-minutes`,** so a gate that hangs would run until GitHub's own limit. It was so before.

**The base commit:** `2903663f`. On 27 Dec 2026 `v7` was merged in at `430d9ee1`, with -54 in it, then `main` at `a451c2d`, then `v7` at `257b3750`, which is the base from here on (see RULED). No still changed with any of them.

**Every live figure and its feed**

| Page | Figure | From | When it is silent |
|---|---|---|---|
| Bitcoin | `pace`, what each of the last blocks took on average | the blocks of `/api/xmr`, by the clocks of their miners | — and NODE · unavailable |
| Bitcoin | `reward`, what the last block paid with its fees | the same blocks | — and NODE · unavailable |
| Bitcoin | `hashrate` | the state of the network from `/api/xmr` | — and NODE · unavailable |
| Bitcoin | `coins`, Monero's of today | `/api/xmr/emission`, asked by this page alone (`supply.ts`) | — and NODE · unavailable |
| Bitcoin | Bitcoin's coins of today, `now 450 a day`, `Numbers of …`, the first year of the drawing | worked out from the rule and the reader's day, MODEL | they need no feed |
| Demand | VII: `every output on the chain` and `Its start: no date set` | `useStanding("protocols")`, the figure `set` of FCMP++, and `useStanding("fork")` | the copy that is built in, and — if the figure is gone |
| Demand | how many of the four dates of I are lit | the reader's day | it needs no feed |
| Bottom line | the ring in five places, and 16, 256, 4,096 and 65,536 that follow from it, in words and in the scene | `useStanding("protocols")`, the figure `ring` of FCMP++ | the same copy. If the figure is gone or no number of outputs: `many`, `a ring today`, a dash at each step, and no drawing of a ring |
| Bottom line | `more than 150 million outputs` and the 15,000 grains | the note of the figure `set` there | the same copy. If it is gone: no crowd, and nothing is said of it |
| Bottom line | `Its start: no date set` | `useStanding("fork")` | the same copy, and — if it is gone |

A feed that stops leaves the last good value with NODE · stale.

**Sizes, in bytes** (gzip for code)

| | Bitcoin | Demand | Bottom line | May have |
|---|---|---|---|---|
| First load before | 116,294 | 132,480 | 116,294 | |
| First load now | 103,211 | 107,536 | 104,440 | 110,000 |
| Scene, after it | 3,470 | 2,386 | 1,691 | 5,500 |
| Still, wide | 83,836 | 76,168 | 79,742 | 90,000 |
| Still, tall | 44,558 | 38,512 | 39,668 | 45,000 |
| Still of the second state, wide and tall, only where nothing moves | 81,264 and 40,540 | | | |
| Points in the scene | 192,263 | 189,502 | 185,754 | |

**Where the pages differ from the mockup, and why.** The words that section 2 changes are not listed.

All three:
- The words of the drawings stand in the page and not on the canvas, so that they can be read without a script, by a screen reader and at 12 px or more.
- The links to the sources stand in small print where the fact is, because each needs one.
- The lede's lines are broken by hand where Geist breaks them in the mockup. The font comes after the first text, and with any other the number of lines changed.
- What was text at opacity .32 or fainter than 4.5 to 1 has an ink of at least 4.5 to 1 instead.
- With scripts blocked, or a bundle that never comes, the words of a state that nobody can reach there stand below the row: one line on Bitcoin, one on Demand. Bottom line has all of its steps in the list.

Bitcoin:
- A sentence beside `Tonight` and `Where the coins were before` says what is shown, and is read out.
- With less motion the second state has a still of its own, taken from the same scene. The ground hangs the lines from the cards to the houses only on the still of the stage, so this one has none.
- MODEL stands on both drawings and at Bitcoin's coins of today.
- `What the glass gives away` is two drawings, the tree and the cloud, with their words beside them, and below them on a phone.
- Under the table's values stand the figures of now: what the last blocks took and paid, and the hashrate.
- `It is everywhere` is worded anew (DECISION 4), the years are counted on 365 days (DECISION 5), and `about a seventh` comes with the two sizes and with where each was read.
- `Today both make nearly the same number.` stands only while it is true.
- When the feeds are down, the two names in the picture give way to the line that says so.

Demand:
- The names in the picture are buttons, have a dark shadow (DECISION 7) and stand in the static page (DECISION 8). None leaves the picture at its edge.
- III stands nearer to the stone, and so does IV where the window is wider than high. II stands a little higher above the row. In the mockup the numeral of IV lies under the card, and the name on its own stream at its brightest.
- II begins `In the United States, who issues a stablecoin must be able to freeze it: the law takes hold in January 2027.` The mockup has the duty without the country and as if it held today.
- VI ends with `That they will change to Monero is our guess.` The mockup's `and it has not happened yet` has no source and went.
- `Our own view:` stands before the opinion in I, as it does at the end of the page.
- In I stands that CLARITY is no law, with the vote. Section 3 asks for it, and the mockup has no words for it.
- The names of the links carry their days. `Updates` in place of `irishupdates`, because that is what the site calls it.
- `One grain is 100 people.` stands at the drawing of IV, as the other drawings say what their grain is.
- The card is read out, and it gives way to the line that says that the feeds are down.
- On a phone the outer dates of the first drawing stand a little further in.

Bottom line:
- MODEL stands beside the control, and the sentence there is read out with the number.
- Steps that are not followed are thin and pale and not at opacity .32.
- Three lines with sources, and `From the daily check: Updates` under the crowd.
- The words hold without a figure of the ring (DECISION 10).
- 15,000 grains (DECISION 9). They get smaller with the width, so that a phone does not have one white disc.
- Ring and crowd stand side by side on every screen, because the words say left and right.
- On a phone the list of the steps stands under its buttons. In the mockup it lies over the picture there.

**The planted faults.** Each new or changed assertion was red on a copy with a fault in it, in one browser. A letter is one copy with several faults that do not touch each other.

| Gate | Assertions | Copies | What was broken |
|---|---|---|---|
| `verify-p-bitcoin` | 46 | A to J, Z, and one without the rule | the rule of the coins, the years, the 10 %, a feed that is not asked or stays, a link, a day, each fixed figure, a line of the comparison, the grains of the three drawings, the control, the second still, a dash, the line for who has no script, the frame that must not scroll |
| `verify-thesis` | 54 | A to F, J, K, N, T, U, Z, AA, BB | a figure in each of the seven, a link, each drawing, the card by touch and keys, the picture, the daily figure, a name off its place, cut off or under the card, a word that is missing without a script |
| `verify-p-bottom` | 39 | A, B, C, H, I, V to Z, Z2 | a word, a link, the lights of a step, the control, the ring, the crowd or the start typed in, a figure that is gone or in other words |
| `verify-pageshell` | 2 figures | P, Q | the steps of 4,096 and of 65,536 |
| `verify-contrast` | the three `opens.mjs` | K | one state in each page that is too faint only after a press: Bitcoin's second sentence (2.52 to 1), Demand's card (2.45), Bottom line's list (1.99). Red at 1,440 and 390 px in all three themes |

`verify-p-bottom` does not see whether the shader itself reads which steps are lit. With that fault alone the first picture has a little more light at its right edge (21 of 255 in place of 17), too close to tell apart. It asks what the page hands to the scene, and that the picture follows.

**What went from the gates, with its subject**

`verify-thesis` asked the old page of `/monero/thesis`. Gone with it:
- §0, how much text `thesisData.ts` has: the page is short on purpose. §1 now has the sentences themselves.
- §1, the row of eight tabs, its order, and that the old tab was loaded late: V7 has no such row. `verify-nav` holds the addresses.
- §1, that the panels begin at the top: there are none.
- §2, the 21 sentences on why two pressures overlap: list D, left out.
- §3, the 28 sources, the two that nothing used and the three without a day: the new §2 has the 20 facts, each with a day and a link. What became of the 28 stands in the list of D.
- §4, the smallest letters at 1,440 px, and nothing wider than 320 px: the new §7 has 12 px and the width at 1,440 and 390 px. Nothing asks about 320 px any more, where the last button of the row lies outside (NOTES 9).
- §5, the briefs in the site's dialog: there are none. The card is asked instead, by touch and by keys.
- §6, raw HTML in the briefs: the new §2 has that nothing is written as raw HTML.
- §7, that the arrows end in a panel: the new §6 has that the names lie on no other word.
- §8, less motion: the new §6.
- That the page takes nothing from its address: gone, because the new one has no such code.
- §9, the colours of the old sheet in the three themes: `verify-contrast` measures the page in all three.

The other shared gates:
- `verify-chart-legibility` is again exactly what `v7` has, by L2's word (see RULED), and asks nothing about these pages. Part F had asked for rows, and this branch had three: every word of a drawing at 12 px or more, inside of its drawing, and on no other word. They went with `3f8765d`. Run once more from a copy, they were green on the merged pages. `verify-stage` asks for the 12 px on every page in a folder. The other two no gate asks any more.
- `verify-pageshell` looked for `$625,000` and `$22,000,000` on Bottom line. It looks for `4,096` and `65,536` now. The two sums are in the list of D.
- `verify-contrast-page` answers `/api/xmr/emission` too, one line, so that Bitcoin's `Coins today` is there when its colours are measured.
- `verify-origins` and `verify-contrast` look away by themselves, with the words that -54 gave them, and no line of theirs is mine. The first opened the seven briefs of the old Demand page and asked every link for `https` and `rel`: the new §2 asks that of every link on the page. The second measured one of those briefs: it now presses what the three `opens.mjs` name.

**The `verify` skill,** on the merged tree as it stands in `1302519`. What came after it changed neither these pages nor the ground. The site was served as Vercel serves it, `/api` had the answers of the site's own fixtures, and the picture was drawn by the processor.

- **`/monero/comparison`,** reached once through the palette (`vs bitcoin`, from `/monero`) and once by its address. At 1,760, 1,440 and 390 px in Classic, both states pressed, by click and on the phone by touch: with `Where the coins were before` the older houses and the ways between them come, with `Tonight` they go, and the sentence beside the buttons is read out.
- **`/monero/thesis`,** through the palette (`thesis`) and by its address. At the three widths, `All` and each of the seven pressed: the stream lights up, the others go dim, and the card says what the row below says. In windows higher than wide (944 by 949 px in Classic and Indigo, 1,024 by 1,366 px in Phosphor) III was picked in the picture too, the camera swung, and the window was turned twice: no name lies on the card or on another.
- **`/monero/bottomline`,** through the palette (`bottom line`) and by its address. At the three widths, each of the four steps pressed: the light goes one step further back, the picture gives it room, the list follows, and the number is read out.
- **On all three pages and at every width** the picture moves, nothing reaches past the edge, the browser asks nobody but the site, and the console is silent, but for Chromium's own `GPU stall` when a script takes a picture of the screen.
- **Indigo and Phosphor** at 1,440 px with less motion: the still stands, no picture is loaded, and every section reads well.
- **Broken on purpose:** feeds that fall silent after they spoke keep the last values with NODE · stale. Feeds that never answer leave four dashes on Bitcoin with NODE · unavailable, and the built-in copy of the daily facts on the other two. With JavaScript off, and with a bundle that never comes, not one word is missing at 1,440 and 390 px, compared piece by piece with the healthy page. Bitcoin’s table then has the day on which its rule was read, 26 December 2026. A window that shrinks from 1,440 to 390 px while the picture loads leaves nothing past the edge.
- UNVERIFIED: live answers of the real nodes, a graphics card, a real telephone, a screen reader, and any browser but Chromium.

### The list of D: old against new

Every statement of the three old pages, in their order. Sentences that say the same share a row, and a long passage stands there under its headline or its first words. **Kept**: the new page says it, in the words given. **Wrong**: what is right, and where from. **Elsewhere**: the approved page that says it. **Left out**: the approved mockup does not say it, and I put nothing back. "Our own" marks an old sentence that was an opinion or a conclusion and never had a source.

**1 · Bitcoin** (`VsBitcoinTab.tsx`)

| The old page | Now |
|---|---|
| "Two answers to the same question." | Kept, as the title. |
| "Bitcoin chose transparency and scarcity. Monero chose privacy and predictability. Both can be right. Both have tradeoffs." | Kept in other words: "One shows everything. The other proves everything and shows nothing", and a list for each side of where it is stronger. |
| Genesis date: April 18, 2014 · January 3, 2009. "Bitcoin is 5 years older." | Kept: "First block". The five years can be read from the two dates. |
| Premine: 0 · 0. "Both fair launches. Rare." | Elsewhere for Monero: Market, "No early sale and no coins set aside". For Bitcoin left out. |
| Founder reward: none · none. "Satoshi mined alongside everyone." | Left out. |
| Foundation, VCs: "None · CCS only" · "Multiple foundations". "Monero has no central org." | Left out. |
| Block time: 2 min · 10 min | Kept: "A new block". |
| "Monero confirms 5× faster." | Left out. It says how often a block comes, not how safe a payment is after it. |
| Block size: "Dynamic" · "1 MB (4 MB witness)". "XMR scales with median tx demand." | Kept: "grows with demand" · "a fixed limit". Wrong: "1 MB (4 MB witness)". The code counts 4,000,000 units of weight (`consensus.h`). |
| Hardfork cadence: "~12–18 months". "XMR ships protocol upgrades aggressively." | Wrong: the last one was on 13 Aug 2022, more than four years ago. Kept: "all move on one day, as on 13 Aug 2022". |
| Hardfork cadence of Bitcoin: "Years; soft forks only" | Kept: "old versions keep working, as with Taproot, 14 Nov 2021". |
| "XMR · BTC · side-by-side" | Kept: "Side by side". |
| Privacy: "Mandatory · all txs" · "Optional · CoinJoin". "Different defaults." | Kept: "you and the receiver" · "everyone, for good", and "It is the same for all". CoinJoin is left out. |
| Fungibility: "Cryptographic" · "Tainted by history". "No coin can be blacklisted on XMR." | Kept: "No coin has a past. One can’t be turned away for where it has been." |
| Supply: "Asymptotic · 22M+" · "Hard cap · 21M" | Wrong for Monero twice: 18.9 million are there today (live), and there is no end to go towards. Kept: "no end, 0.6 a block" · "21 million". |
| "Different monetary theses." | Left out. |
| Emission post-2140: "0.6 XMR / block · forever" · "0 BTC / block (predicted)". "Tail emission vs hard cap." | Kept, for 2060 instead of 2140: the drawing "Who pays the guards in 2060?". |
| Mining algo: "RandomX · CPU-friendly" · "SHA-256 · ASIC-only" | Kept: "any processor" · "special machines". |
| "XMR resists mining centralisation." | Left out, and too strong: in September 2025 one pool replaced 18 blocks (Attacks, Timeline). |
| P2Pool: "Yes · 7% network share" | Elsewhere: Mine, and Network with the live shares. The 7% had no source. |
| P2Pool, Bitcoin: "No equivalent (Stratum V2 partial)". "XMR has a true permissionless pool." | Wrong: the first P2Pool was made for Bitcoin and runs on `bitcoind` (`github.com/p2pool/p2pool`). Left out. |
| Transaction fees: "Sub-cent · stable" · "$0.40 – $40+ · volatile". "Predictable on XMR." | Left out, no source. Monero’s fees of today: Network, live. |
| Throughput: "~2 tps avg · dynamic" · "~4–7 tps". "Comparable layer-1." | Wrong for Monero: the 720 blocks recorded for the mockup of Network hold 23,884 payments, 0.28 a second. Left out. |
| Lightning, L2: "No · monolithic privacy" · "Yes · Lightning". "Different design choices." | Kept: "Small, fast payments": "on the chain itself" · "Lightning, beside the chain". |
| Anonymity set: "16 → 150M+ (FCMP++)" · "1 (unless mixed)" | Elsewhere for Monero: Bottom line, "Sixteen today, all of them next", from the daily check. Kept for Bitcoin: the drawing "What the glass gives away", where the way back is open. |
| "Order-of-magnitude difference." | Left out. From 16 to 150 million it is nearly seven orders. |
| Wallet sync (cold): "~15–60 min" · "Hours (full node)". "XMR uses view-tags + LWS." | Left out, no source, and it sets a wallet against a full node. View tags: Tech. |
| Exchange listings: "Thinning (regulatory)" · "Universal". "Different surface area." | Kept: "More exchanges have it", and "By some reports, 73 of them dropped Monero in 2025." |
| DEX liquidity: "Growing · Haveno/Basic" · "Growing · Bisq/Lightning". "Both moving same direction." | Left out, no source. Where Monero trades today: Markets, live. |
| Censorship resistance: "Tor/I2P 38% peer share" · "Tor 6% peer share". "XMR has stronger network privacy." | Left out, no source. How many public nodes are behind Tor: Network, live. |

**2 · Demand** (`ThesisTab.tsx`, `thesisData.ts`)

| The old page | Now |
|---|---|
| "Demand drivers · as of September 2026" | Left out. Each source line has its own day. |
| "Seven pressures, and one of them is a prison sentence." | Kept, as the title. |
| "Every figure is quoted from a named source, dated where its publisher dates it … Where the argument is ours, it says so … a thesis you cannot check is a slogan." | Kept: "Every number names its source. Where a sentence is our own view, it says so." The two sources without a date are gone, each has its day, its month or its year. |
| The titles of the seven, from "Regulatory Progression Toward Total Transparency" to "Monero Exponentially Develops Onwards" | Kept in plain words, from "Everything reported" to "It keeps growing". |
| The seven shared themes to be traced, the arrows between the panels, the legend, "II is drawn largest because it is the hinge", and the 21 sentences on why two pressures overlap | Left out, all of it our own. The new page has one picture for all seven instead. |
| **I** · "GENIUS is law but its requirements bite in January 2027" · the clause on "18 months after the date of enactment" · Elliptic’s reading of it | Kept: "GENIUS, the law on stablecoins, takes hold in January 2027", with the law itself as the link. |
| I · "CLARITY passed the House in July 2025 and is still in the Senate, the Banking Committee markup was indefinitely postponed" · "House-passed, Senate-pending, contested" | Wrong by now: the Senate’s vote to take it up failed 49 to 50 on 15 Sep 2026. Kept in that form. That the markup was postponed "over disagreement about whether stablecoin issuers may pay interest" is left out. |
| I · "The wave is forward-looking, not spent." · "The compliance burden is ahead of the reader" | Left out, our own. |
| I · "1099-DA: US brokers report digital-asset proceeds to the IRS … begins with the 2026 filing season" | Kept: "American brokers send one for each sale". |
| I · "DAC8: live 1 January 2026. Obliges providers to report customer identity and transaction detail" | Kept: "since 1 January 2026 companies in the EU collect their customers’ trades for the tax office. The first lists are due in 2027." |
| I · "CARF: the OECD framework DAC8 implements" | Left out. |
| I · GENIUS: "100% reserve backing" | Left out. The duty to freeze is in II. |
| I · "Four reporting regimes land between 2026 and 2027." | Kept as the drawing of four dates. The fourth is now the EU’s 10 Jul 2027 in place of CLARITY. |
| I · "None of them can reach an asset whose ledger does not record who paid whom" · "Every mandate is a compliance cost … a marketing budget" · "No source says these mandates create Monero demand" · "A rule that can only be enforced against what it can see …" | Kept in one sentence: "Our own view: what must be reported is only what can be seen." |
| I · What the version before had said wrong about GENIUS and CLARITY | Left out, it is about the page and not about the subject. The same for the figures cut from V ("89%", "$450M+") and VI ("$1,320", "$68,000") and the notes on missing figures in IV and VII. |
| **II** · "Stablecoins are freezable by statute" · Skadden’s sentence · Treasury’s rule · "Read that as a design spec …" | Kept: "In the United States, who issues a stablecoin must be able to freeze it: the law takes hold in January 2027.", with the law as the link. |
| II · "$3.29B USDT frozen, 2023–2025" · "7,268 addresses" · "$1.75B on TRON" · "$109M USDC, 372 addresses" · "~30×" | Left out. |
| II · "Bitcoin privacy is a service, so it has a CEO, and he is serving five years" · Rodriguez 5 years, 6 Nov 2025 · Hill 4 years, 19 Nov 2025 | Kept: "Bitcoin’s privacy was sold as a service, so it had an owner. In November 2025 the two founders of Samourai Wallet were sentenced to five and to four years", and a grain for each day. The names are left out. |
| II · the charge · "$237 million" · "80,000+ BTC, over $2 billion" · "$6,367,139.69", fines and supervised release · the prosecutor’s sentence | Left out. The linked page of the Department of Justice has them. |
| II · "Monero privacy is a protocol property" · "no operator to indict and no switch to reach" · "The structural difference" · "Stablecoins can be frozen because the law requires the switch to exist …" | Kept as the last sentence of the page: "Stablecoins can be frozen because the law wants a switch. Bitcoin’s privacy can be jailed because a service has an owner. Monero has neither. Our own view." |
| II · "The strongest point on the page …" · "This is the panel that makes the argument for Monero specifically" | Left out, our own. |
| **III** · "76,000 readers mapped", by DeFlock.me | Kept: "76,000 cameras that read number plates have been mapped in the United States". |
| III · "Flock holds contracts with more than 5,000 law enforcement agencies" | Kept: "One maker alone has contracts with more than 5,000 police agencies." |
| III · "At least 30 localities deactivated or canceled since the beginning of 2025" · "thirty towns have now voted it out" | Overtaken: "At least 56 towns turned them off or turned them down in 2026." |
| III · Flagstaff: "14 days, down from 30" · "There is no national standard, retention is set locally" · AI video search, live feeds, "15-second clips" | Left out. |
| III · 1994 CALEA · 2001 PATRIOT Act · 2003 Room 641A · 2005 CALEA expanded · 2008 Section 702 · 2013 Snowden · 2015 USA FREEDOM Act · "Why 1994 matters to a page about money" | Left out. No other approved page has them. |
| III · ACLU’s campaign "Get the Flock Out" · "Privacy for Profits" · "Councils are holding hearings" | Left out. |
| III · "You can verify this one by walking outside" · "Surveillance became infrastructure with a procurement contract" · "The refusal is the news" · "The awareness is the new variable" · "The plate reader was the wedge" · "A privacy argument needs an audience" · "The link to financial privacy", and that no source there mentions Monero | Left out, our own. |
| **IV** · "Personal data rises in value. The supply of private data only ever shrinks. Nothing puts data back." · "The asymmetry" | Kept in one sentence: "What leaks is out for good." The rest is left out, our own. |
| IV · Ledger 2020: "Over 1 million email addresses, with names, phone numbers and physical addresses" | Kept, and exact: "The e-mail addresses of a million Ledger customers are out since 2020, and 272,000 home addresses with them." |
| IV · "The only point on this page with no statistics" · why there is no total for the value of data | Overtaken: IV now has three numbers with their sources, and still no total. |
| IV · Ledger, January 2026, through Global-e | Left out. |
| IV · Discord 2025: "approximately 70,000 users that may have had government-ID photos exposed" · the supplier 5CA | Kept: "In October 2025 Discord said that pictures of the identity papers of about 70,000 people may have leaked from a supplier." The supplier’s name is left out. |
| IV · Discord: "Also names, emails, IP addresses, partial card data and support-chat transcripts" | Left out. |
| IV · "The pattern: their vendors did" · "You cannot audit a company’s subcontractors" · "crypto users are on it twice" | Left out, our own, except "from a supplier". |
| IV · "Financial data is the densest personal record" · "Monero … never written" | Left out, our own. |
| **V** · "48% of newly launched darknet markets supported only Monero" | Kept: "48% of the darknet markets that opened in 2025 take Monero and nothing else." |
| V · "Some reports suggest there were 73 exchanges delisting Monero in 2025 alone" | Kept with the hedge: "73 exchanges dropped it in the same year, by reports TRM Labs cites". |
| V · "On-chain usage has not meaningfully contracted" | Kept: "and people kept using it". |
| V · "Volumes in 2024 and 2025 were significantly higher than in 2020–2021" | Left out. |
| V · "Around 14–15% of reachable peers exhibited non-standard behaviour" | Elsewhere: Attacks, "Listeners in the network, 2026". |
| V · "Illicit demand is not the thesis, it is the leading indicator" · "It does not claim illicit use is the thesis" | Kept: "The part we don’t like to print, and it shows who needs it most." |
| V · "The cleanest natural experiment in crypto" · "Delistings are a supply-of-access shock" · "inelastic demand" | Left out, our own. |
| **VI** · "Sanctioned entities moved $104 billion in 2025" · "$154 billion total illicit volume" · "on chains it can read" | Kept: "104 billion dollars in 2025, on chains that can be read. That was two thirds of all the illegal flows Chainalysis counted." |
| VI · "694% year over year" · "~$3 billion, Iran" | Left out. |
| VI · "Chainalysis does not say sanctioned actors are moving to Monero" · "The exit inference is ours, and conditional" · "The part that is a prediction" | Kept: "That they will change to Monero is our guess." |
| VI · "Monero is the largest such asset" | Left out, no source. |
| VI · "The most-abused argument in the privacy-coin case" · "two options: stop transacting, or transact where attribution fails" · "these flows were measured", which is itself the demonstration | Left out, our own. That Chainalysis counted them is kept: "all the illegal flows Chainalysis counted". |
| VI · Iran’s mining in 2021 (Elliptic): 4.5% of the hashrate, "$1bn", "10 million barrels" | Left out, and five years old. |
| **VII** · "FCMP++ replaces 16-member decoy rings with membership proofs over the entire UTXO set" | Kept: "of 16 since 2022, and with FCMP++ every output on the chain", from the daily check. New: the five rings since 2016, drawn. |
| VII · "Mainnet date: not committed" · "Any date you read elsewhere is a working plan" | Kept: "Its start: no date set", from the daily check. |
| VII · "Chain analysis against rings is hard but finite, and the decoy set is the bound on it" | Elsewhere: Bottom line, "A ring leaves odds, not certainty." |
| VII · Alpha stressnet, block 2847330, 3 Oct 2025 | Elsewhere: Timeline, "The first test network". That the program of that day "will likely have bugs" is left out. |
| VII · the milestone `fcmp++ hf`, "not a press release" | Elsewhere: Updates, "On the fork’s milestone", with how many are closed and open today. |
| VII · "CARROT has been formally audited" | Elsewhere: Carrot, "it was reviewed for today’s curves". |
| VII · "an audit of the addressing protocol is not an audit of the whole system" | Elsewhere: FCMP++, "Each review covers one part, at one moment." |
| VII · "150M+ UTXOs … unsourced here on purpose" | Overtaken: the facts file has "more than 150 million" with its source, and Bottom line shows it. |
| VII · "Every other pressure on this page is external. This one is the asset answering." | Kept: "Six press on money from outside. The seventh pushes back from within." |
| VII · "The argument does not need a date" · "The privacy floor is rising while the surveillance pressure rises" | Left out, our own. |
| The closing box: "Every one of these has the same escape valve" · "money whose record is never written" · "exactly one widely-used asset that satisfies it" · its seven rows | Left out, our own, except the sentence kept under II. That the ledger "records no payer, no payee, no amount" stands on Bottom line, "Three questions, three locks". |

**3 · Bottom line** (`BottomLineTab.tsx`)

| The old page | Now |
|---|---|
| "The investment thesis" · "The Bottom Line" | Left out. The page asks "Can it be traced?" and is no advice to invest. |
| "A record of government attempts to break Monero, the billions spent in failure, and the structural case for private money" | Wrong: no source for billions. What is on record, $625,000: Attacks. |
| "$625K+, IRS bounty (2020)" | Elsewhere: Attacks, Timeline (30 Sep 2020). |
| "0 successful traces" | Wrong as it stands: nobody can know it. Kept: "Not by reading the chain", and "Where the answer is yes" with the three ways that work. |
| "73 exchange delistings (2025)" | Elsewhere: Demand V and Bitcoin, "by some reports". |
| "+195% price growth YoY" · "And yet XMR rose 195%" | Wrong: 2025 was +124% (`SHEETS.md`, from CoinGecko’s daily values). The price: Market. |
| "In a world where every transaction is tracked and every human reduced to a data point" · "an age of total surveillance" | Left out, our own. |
| "Monero is the only mathematical guarantee of financial privacy on Earth." | Wrong: "A ring leaves odds, not certainty." |
| "Those in power see your bank accounts, your card purchases, your Bitcoin transactions on a permanent public ledger." | Bitcoin’s part elsewhere: Bitcoin, "everyone, for good". The rest left out. |
| "With Monero they see nothing." | Wrong: time, size and fee are in the open (Overview, "All that is written down"; Tech has the fee), and a node hears where a payment comes from. |
| "Ring signatures hide the sender, stealth addresses hide the receiver, RingCT hides the amount." | Kept: "Three questions, three locks". |
| "Not private by policy — private by mathematics." | Left out, our own. |
| "This is why the IRS offered $625,000 to crack it (they failed)" | Elsewhere: Attacks, "What they built was never shown". |
| "When the bounty failed, the government escalated" · "Chainalysis won a $22M contract to trace it (their own leaked training admits they cannot)" · the card "$22,000,000, IRS → Chainalysis, 2021 – present, failure, no break" | The sum has no source and is out. The video elsewhere: Attacks, "It does not show broken mathematics". What it says they rely on, exchanges, network addresses and mistakes: "Where the answer is yes". |
| "They can only trace Monero when the user errs, never when the protocol holds." | Wrong: who listens in the network needs no error. Kept: "Somebody listens". |
| "demand for privacy is not a crime. It is a human right." · "Privacy is not a crime. It is a right." — the Monero community | Left out: our own, and a quote without a source. |
| "Two paths: TradFi integration vs financial sovereignty", its two sentences | Left out, our own. The comparison: Bitcoin. |
| Table · "All transactions visible" · "All transactions encrypted" | Elsewhere: Bitcoin, "Who can read a payment". |
| Table · Surveillance-sharing agreements: "Possible — Chainalysis works" · "Impossible — cryptography prevents" | Wrong subject: such an agreement is made between exchanges, about trading. Left out. |
| Table · Blockchain intelligence tools: "Effective" · "Ineffective — probabilistic only" | Kept: "A ring leaves odds, not certainty". Who sells such tools: Attacks. |
| Table · AML / CFT compliance: "Can meet requirements" · "Cannot comply — by design" | Wrong: these laws bind companies, not a chain. Country by country: Legality. |
| Table · Source of funds: "Traceable on-chain" · "Untraceable — ring signatures" | Bitcoin’s part elsewhere: Bitcoin, "What the glass gives away". Monero’s is wrong as it stands: "Whoever pays you again and again can sometimes narrow them down." |
| Table · Institutional custody · ETF approval, January 2024 · "Commodity — CFTC" · "Privacy coin — restricted" | Left out, no source. What is forbidden where: Legality. |
| Table · Financial privacy: "None — public ledger" · "Complete — mathematical guarantee" | Wrong for Monero, as above: odds, not certainty. |
| "Government bounties & failed attempts" · "consistent failure to produce a working trace" | Elsewhere: Attacks, "Those who are paid to look". |
| Card · "$625,000 … Stagnant — unfilled" · "22 companies applied; Chainalysis and Integra FEC were selected and given 8 months. The deadline passed." | Elsewhere: Attacks, "Two companies get a contract. What they built was never shown." So "unfilled" is wrong. The 22 companies and the 8 months had no source. |
| Card · CipherTrace’s CEO: "more of a probabilistic game" | Left out, no source. |
| Card · CipherTrace, DHS contract, August 2020: "world’s first Monero-tracing toolkit" · "lacked wallet identification" · "Researchers noted …" | Elsewhere: Timeline, 31 Aug 2020, "CipherTrace says so. No proof is shown in public." The rest had no source. |
| "Why it cannot be traced" · "impervious to surveillance — not by policy, but by the laws of cryptography" | Wrong: the page now has "Where the answer is yes". |
| "Every transaction is signed by a ring of 16 possible signers. Determining which one actually signed is computationally infeasible." | Kept: "Each payment is signed by a ring. The chain shows that one of them paid. It can’t show which." "Infeasible" is too strong, see odds. |
| "Each transaction creates a one-time address. Even the same recipient never repeats." | Kept: "No two payments go to the same one, not even when the same person receives them." |
| "Pedersen commitments and range proofs hide amounts while proving no coins were created from nothing." | Kept: "The network checks that nothing was made out of nothing, and never sees the number." How: Tech. |
| "Bulletproofs+ … cut transaction size ~80%+ with no trusted setup. Privacy made cheap." | Elsewhere: Timeline, 18 Oct 2018. Wrong name: the 80% are those of Bulletproofs, not of Bulletproofs+ in 2022. |
| "RandomX: CPU-optimized, ASIC-resistant … One CPU, one vote — as Satoshi intended." | Elsewhere: Bitcoin, "Any computer can mine". The quote is left out. |
| "Dandelion++ … defeating network-level deanonymization" | Elsewhere: Tech. "Defeating" is too strong: "A node that you don’t own sees when your wallet speaks, and from where". |
| "Every ban proves it works" · "The more Monero is prohibited, the higher its value rises" · "regulators would keep it on exchanges as a honeypot" · "They delist it because they cannot see inside" | Left out, our own, and no source for a cause. |
| Binance, Feb 20, 2024 · "Price recovers and surges past pre-delisting levels" | Elsewhere: Legality, Timeline ("The price recovers within a year"). |
| Kraken (EEA), Oct 31, 2024 · "balances force-converted to BTC" · "Earlier delistings in Ireland & Belgium" | Elsewhere: Legality, Timeline. The last two had no source. |
| OKX, Jan 2024 | Elsewhere: Legality, 5 Jan 2024. |
| Dubai VARA, Jan 12, 2025 · "Monero hits an all-time high the next day" | Wrong: VARA’s rule is of Feb 2023, that of the financial centre (DFSA) of 12 Jan 2026, and the high of 14 Jan 2026. Elsewhere: Legality, Timeline. |
| EU MiCA / AMLR, effective 2027 · "Self-custody and P2P remain accessible" | Elsewhere: Legality, 30 Dec 2024 and 10 Jul 2027. |
| Haveno DEX, 2024 – 2025 · "When CEXes delist, DEXs emerge" | Elsewhere: Timeline (7 Nov 2024, "Haveno goes on"), Markets. The sentence is left out, our own. |
| "The surveillance state sees everything. Monero is the one thing they cannot see. That is not a bug — that is the entire point." | Wrong as it stands. Kept in its place: "The chain keeps the secret. People don’t always." |

**The 28 old sources**

| Used again (4) | Where |
|---|---|
| `npr` | Demand III. The old address had a typing error (`survillance`). |
| `trm` | Demand V, and Bitcoin, "It is everywhere". |
| `disc` | Demand IV. |
| `genius` | Demand I and II, now the printed law (Public Law 119-27) instead of the bill. |

| Not used again (24) | Why |
|---|---|
| `irs` | Same sentences, now from the Department of Justice, which has both dates on one page. |
| `skad` | A law firm’s reading. The law itself is linked. |
| `ell` | Written in February 2026, before the vote. The Block of 15 Sep 2026 has the result. |
| `irs99` | A page on the rules of 2024. The form itself is linked. |
| `rsm` | A tax firm’s reading. The page of the EU Commission is linked. |
| `cha`, `chasanc`, `bh` | The same figures of Chainalysis, now from Decrypt (March 2026, the 104 billion) and The Block (8 Jan 2026, the 154 billion), whose articles L2 has read. |
| `hibp`, `ledceo` | The million addresses. Ledger’s own later post has both figures, the million and the 272,000. |
| `mo`, `hf` | The test network and the milestone. What the upgrade does today comes from the facts file, which has its own links on Updates. |
| `fedreg` | Treasury’s proposed rule. The mockup leaves it out, the law is enough for the sentence. |
| `aml` | The frozen dollars. Left out by the mockup. |
| `aclu`, `aclu2`, `dn` | The campaign against one maker of cameras. Left out by the mockup. |
| `calea`, `umich`, `fcc` | The history since 1994. Left out by the mockup. |
| `led26` | Ledger’s second leak, through Global-e. Left out by the mockup. |
| `ell21` | Iran’s mining in 2021. Left out by the mockup, and five years old. |
| `bis`, `seiz` | No sentence of the old page ever used them. |

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
