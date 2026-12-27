---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-63
branch: claude/loving-ramanujan-p9c9ig
base: v7
status: done
archived: false
mode: normal
outcome: "Markets and Market stand as approved: the price as five ranges of mountains, and one line that refuses to die."
written_by: cowork
owner: claude-code
---

# HANDOFF — Markets and Market

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-63.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Markets and Market look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `markets` | Markets | `/live/markets` | `live/30-mkt.js`, `31-mkt-page.js`, `29-long.js` |
| `thesis` | Market | `/live/markets/thesis` | `live/40-thesis.js`, `41-thesis-page.js`, `29-long.js` |

Two pages on the price. The first shows it as it is, the second tells its story while the reader scrolls. Neither advises anybody to buy or sell.

**Live, and where from:**

- `/api/markets` for 7, 30, 90 and 365 days: price, volume, value, rank, the other privacy coins and the largest ones. The four-hour candles, the venues and the pair with bitcoin from the feeds that the old page reads.
- `Since 2014`: CoinGecko gives 365 days on the free plan. So the 120 points in `mk.json` (key `m`, one every 39 days from 21 May 2014 to 26 Dec 2026) stand fixed in the folder, and the last 365 days come from the feed over them. That holds until December 2027.
- Highest and lowest ever from the feed's `meta`.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Markets, doors that closed:

- 2024-01-05, OKX: <https://cointelegraph.com/news/monero-drops-multi-month-lows-binance-delisting>
- 2024-02-20, Binance: <https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5>
- 2024-10-31, Kraken, EEA: <https://support.kraken.com/articles/support-for-monero-xmr-in-europe>
- 2024-11-07, LocalMonero: <https://decrypt.co/229844/monero-exchange-localmonero-is-winding-down-its-operations>
- 73 in 2025, by reports that TRM Labs cites: <https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights>

Markets, without an exchange:

- Haveno. Others run its networks, and the project itself endorses none: <https://github.com/haveno-dex/haveno#readme>
- BasicSwap: <https://github.com/basicswap/basicswap#readme>
- eigenwallet: <https://github.com/eigenwallet/core#readme>
- Bisq: <https://github.com/bisq-network/bisq#readme>
- FixedFloat, SimpleSwap and ChangeNOW swap XMR on 26 Dec 2026. They are named without a link, as today

Market:

- No early sale, no share for the makers: <https://www.getmonero.org/resources/about/>
- Every price in the story, as a daily value: <https://www.coingecko.com/en/coins/monero/historical_data>
- 6 Feb 2024: Binance says that it will stop, on 20 Feb: <https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5>
- 48% of the darknet markets that opened in 2025, and the 73 exchanges: <https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights>
- 79% of 104 central banks (82), asked in 2025: <https://www.bis.org/publications/cpmi-brief-14-setting-foundation-results-2025-bis-survey-tokenisation-retail-central-bank-digital.pdf>
- 43% put privacy first, 14 Apr 2021: <https://www.ecb.europa.eu/press/pr/date/2021/html/ecb.pr210414~ca3013c852.en.html>
- 1 Jan 2026, companies in the EU: <https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en>
- Form 1099-DA, United States: <https://www.irs.gov/form1099da>
- 49 to 50, 15 Sep 2026: <https://www.theblock.co/news/regulation/2026-09-15-this-one-stings-clarity-act-fails-senate-is-cryptos-biggest-regulatory-push-dead-415135>
- 10 Jul 2027, Article 79: <https://eur-lex.europa.eu/eli/reg/2024/1624/oj>

**Words that change against the mockup.** L2 checked every sentence once more, and these lose:

- Market, `What keeps it burning`: `91%` of 93 central banks was the survey of 2024. The newest one says `79%` of 104, and 82 of 104 grains are lit. Its sentence: `of 104 central banks asked in 2025 are working on digital money of their own. More and more of it is meant for banks among themselves.`
- Markets, Haveno: `Independent networks run it.` RetoSwap is not named, because the project endorses no network.
- Market, `The mathematics can age`: `from 255-bit curves to 383-bit ones` becomes `to larger curves`, because no figure of the upgrade is typed.

## 3 · SCOPE

**IN**

**A. The pages,** in `markets`, `thesis` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Markets.** The five ranges keep one scale of colour. The nearest one says its lowest and highest. Bisq trades XMR against BTC and not against ordinary money.
- **Doors that closed** and **Without an exchange** are fixed facts with a day and a link each.
- **Market** opens with a long stage of seven screens and seven steps, from `It starts with nothing sold` to `And this month`. The prices in its story are CoinGecko's daily values, as `SHEETS.md` has them. `And this month` is live. `What speaks against it` is as long as in the mockup and stays.
- The left rail goes on Markets.

**F. The gates:** `verify-markets-dom` and `verify-roles` follow the new page, and so do the rows for these pages in `verify-charts`, `verify-chart-legibility`, `verify-motion` and `verify-cls`. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -63. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#markets`.
- First load, gzip: `/live/markets` 120,400 and `/live/markets/thesis` 97,300 at most. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-stage` is green for `markets`, `thesis`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Each range shows the feed's own values, checked at its first, last, lowest and highest point. A range whose answer fails says so and keeps the others.
- [x] The long line has no seam: where fixed points and feed meet, they differ by less than a hundredth.
- [x] On Market each of the seven steps stands at its own place in the long stage, forwards and backwards, and can be reached without the wheel.
- [x] No sentence on either page tells the reader to buy, to sell or what the price will do.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/live/markets` in each range, `/live/markets/thesis` from top to end and back, both with a silent feed, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-thesis`, `verify-markets-dom`, `verify-roles`, `verify-charts`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Both pages are built, tested and reviewed, and `v7` with -54 is in the branch. L2 answered DECISIONS 3, 4 and 6 and NOTES 3, 7, 11 and 12 on 27 December (DECISION 11).
MODEL: the lead on the session's configured model, which wrote the code and the gates; `design-reviewer` and `director-quality` on the models pinned for their seats, with no override. The MODEL line of each return agreed with its pin. No fallback, no other seat, no writing worker.
EFFORT: `design-reviewer` and `director-quality` xhigh, as pinned in their agent files, no per-call override. The lead at `max`. `printenv CLAUDE_EFFORT` printed `max`.
GATE-TALLY: evaluated 15 boxes, 1 open: 15 asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Three boxes need a word: 10, beside what is mine the list names the five files that came with `main` (#286), which section 4 orders to merge. 11, all sixteen commands of section 6 exit 0 on `725ba77`, after the last merge. After them came `b357faa` alone (DECISION 12), a file that none of them runs, and the static checks once more, green. What they skip is named in their output: `verify-contrast` three lines on notes of the old charts, `verify-mobile` one by its own design, `verify-nodes` one that asks monero.fail itself. 13, nobody but me has judged the repairs of the second review.
REVIEW: both seats in a fresh context, neither wrote any of it. The home of the re-judgment is `director-quality`.

| Round | Commit | Seat | Verdict | Findings |
|---|---|---|---|---|
| 1 | `46d8a6a` | `director-quality`, both pages | REQUEST CHANGES | High 1, Medium 1, Low 6 |
| 1 | `46d8a6a` | `design-reviewer`, Markets | REQUEST CHANGES | Medium 2, Low 4 |
| 1 | `46d8a6a` | `design-reviewer`, Market | REQUEST CHANGES | Medium 2, Low 6 |
| 2 | `c4bd229` | `director-quality`, what changed | REQUEST CHANGES | Medium 3, Low 7 |
| 2 | `c4bd229` | `design-reviewer`, what changed | REQUEST CHANGES | High 1, Low 3 |

**Every High and Medium is repaired, and none is dismissed.** Each was reproduced first. Each repair has a check in a gate that was seen red without it. After round 2 I ran the reviewers' own scripts for these findings again, and what they had shown is gone. The repairs of round 2 were judged by nobody but me, because the handoff ends the review after two rounds.

One fingerprint came back: the record. Round 1 had it for the price of this minute, and my repair left out the week, the candles and the card "Since 2014". Round 2 found that. Every price on the page counts now, in one place of the code.

What the seats could not check (UNVERIFIED):
- **Sources:** trmlabs.com, binance.com, cointelegraph.com, support.kraken.com and decrypt.co could not be reached from here. bis.org, ecb.europa.eu, taxation-customs.ec.europa.eu, irs.gov, theblock.co and eur-lex.europa.eu were compared by the extracts of a search only. Some summaries of Article 79 say 1 July 2027 and not 10 July. CoinGecko's page of daily values was not opened: the prices were held against its data instead, and agree.
- **Whether OKX and LocalMonero did on the day what the reports say,** and whether the sentence of the old page on the euro pilots is true (list of D).
- **A real graphics card, a real phone, a swipe, Safari, Firefox, a screen reader.**
- That the site's server can keep a record for a day was read in `api/markets.js` and not seen to happen.

What they did check: the fixed prices agree with CoinGecko's data · 119 of the 120 fixed points differ from it by 0.103% at most (the last is the day of the mockup, and the feed lies over it), and at the seam with the year the two differ by less than 0.1% · getmonero.org, Moneropedia on RingCT and the READMEs of Haveno, BasicSwap and Bisq say what the pages say · no sentence gives advice or says what the price will do.

SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Round 1 of 2 · quality, both pages · REQUEST CHANGES · High 1, Medium 1, Low 6 · `markets/page.tsx`: an old record is named beside a higher price · `markets/price/reading.ts`: the lowest of 90 days stands above the lowest of 30
- Round 1 of 2 · design, Markets · REQUEST CHANGES · Medium 2, Low 4 · `markets/page.tsx`: "no answer yet" beside five ridges that have one · `markets/page.css`: the note on an old answer covers the drawing under it
- Round 1 of 2 · design, Market · REQUEST CHANGES · Medium 2, Low 6 · `thesis/page.css`: the last card covers the note on the scale · `thesis/page.css`: without a script the steps run together on a phone
- Round 2 of 2 · quality · REQUEST CHANGES · Medium 3, Low 7 · `markets/page.tsx`: "Since 2014" keeps the old record · `markets/price/reading.ts`: a price has the time of another coin · `markets/page.tsx`: one old ridge makes all prices old
- Round 2 of 2 · design · REQUEST CHANGES · High 1, Low 3 · `markets/page.tsx`: a higher price of the week is not the highest ever
- After round 2 · the High and the three Medium are repaired in `4e39b94`, each with a check and a planted fault. No third round, as section 4 says
- 27 Dec 2026 · L2's answers · one sentence in `035b1fb`, with its check and a planted fault. No new round, as L2 says
DECISIONS:
1. **Ruled by L2 on 26 Dec 2026, for -63 and -68:** the first load of a page with a moving picture may be up to 100,200 bytes gzip, also where section 4 says less, because the smaller numbers came from the old pages and the 404 page of -54 alone weighs about 96,000. It counts for Market. `/live/markets` keeps its 120,400.
2. **Ruled by Aqua on 26 Dec 2026:** the branch is pushed as a backup before it is finished, without a pull request.
3. **The picture of Markets waits for the reader,** for the first move or four seconds. Without a graphics card its first frames hold the page up for most of a second, and `verify-vitals` allows 400 ms. Until then the stored picture stands, with its day in the sentence beside it.
4. **"Highest ever" and "Lowest ever" are the highest and the lowest of all that the page has:** CoinGecko's own two records, the five ridges, the candles and the price of this minute. The site's server keeps the two records for 24 hours, so on the day of a new record the page would name the old one beside a higher price.
5. **Each stretch says of how many prices its lowest and highest are.** The site's server thins an answer out to 400 prices, so 90 days can miss the hour that 30 days have. `api/` is out of scope.
6. **The line beside the buttons speaks for all prices on the stage together.** The newest gives the time. What is older beside it is named with its day, "stale: 90 days (21 Dec)". When nothing newer is there, the whole line says stale. The time of a ridge is that of its own last price: the hook has one time for a whole group of coins only.
7. **What lies below the stage of Market comes in a second script** (`more/`). Without a script it stands in the static page.
8. **The way without the wheel is a row of eight links,** one for each card of the mockup: the seven steps and the four lows. Each has an address (`#step-2020`), none fills the way back, and with less motion each lights the price of its day in the stored picture.
9. **Markets keeps the name of its gate,** `verify-markets-dom`, because section 6 asks for it. It is written anew. Market has `verify-p-thesis`. `verify-thesis` belongs to `/monero/thesis` and was not touched.
10. **Low findings of the reviews are not repaired, as section 4 says.** They stand in NOTES. What concerns this report and not the pages was corrected all the same: the gaps in the list of D, its editions, and two sentences of the list of differences. So were the words that the gates look for.
11. **Ruled by L2 on 27 Dec 2026:** DECISIONS 3, 4 and 6 stand. The sentence over the closed doors on Markets is "No price comes through a closed door any more.", and the gate holds it. What L2's answers change needs no new round of review: the gates and one look of the lead at 390 and 1,440 px are enough. If the row `/monero` in `verify-bundle` turns red only because there are more folders, it becomes 117,000 in every session.
12. **Ruled by L2 on 27 Dec 2026:** `app/verify-chart-legibility.mjs` is again exactly what `v7` has, in a commit of its own (`b357faa`), because it runs in no shard, -69 takes it out, and five branches change the same lines. I had taken both addresses out of its list. Run by hand it has four red lines until -69, two at each address, because neither page has a chart in SVG.
LEDGER-LINE: none proposed
INFERRED: 0 of 5 corrected by L2 so far; the brief leaves these open.
- `Each of the seven steps`: the mockup has eight cards. The eighth, the four lows, is the end of the walk and is held like the others.
- `Every fixed fact has a link`: what something is or how it works needs none. The three companies that swap at once are named without one, because nothing is said of them but "Many coins".
- `A silent feed leaves an em-dash and no wrong sentence`: a sentence that a feed cannot fill says that CoinGecko gives no answer, and the stored picture says its day.
- `Advice`: the gates know the sentences with words of this kind that have been read, and turn red at a new one. They cannot judge a sentence in other words.
- `Said elsewhere` in the list of D means the new pages of the mockups, unless it says "today's".
SCOPE SWEEP: the two folders `app/src/v7/markets` and `app/src/v7/thesis` with their stills; `verify-markets-dom` (written anew) and `verify-p-thesis` (new); one place each in `verify-vitals` and `verify-charts` that named one of these pages and turned red; and this file. Not touched: `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, the site's style sheets, `api/`, the old pages.
DISCLOSED:
- **The branch holds merges that are not my work:** `main` at `e6a3999` (#285) and `a451c2d` (#286), as L2 allowed, the branch of -54 while it was not finished (`a414522`, `9fe8a4e`, `39a44c4`, `7fd4a3a`, `e80761f`), as the handoff orders, and `v7` at `430d9ee`, which has -54. None had a conflict. So against `v7` this branch also names the five files of #286, until `v7` has them: `api/nodes.js`, its test, `siteVersion.ts`, LOG and the handoff of -80.
- **The branch was pushed eight times before all gates were through,** as a backup (DECISION 2).
- **The preview's own answers were read once,** on 26 Dec 2026, to see the pages with real data. The preview is behind a login. The Vercel connector made a link for it that ends after 23 hours. No token was read or printed.
- **Every fault was planted in a copy outside the repo.** The tree was never broken on purpose.
- **Chromium 148.0.7778.96, CI's version,** was downloaded into the scratch folder, because the container has another one (159). Nothing was installed in the repo beside its own packages.
- **Faults of mine that the `verify` run found, and that are repaired:** the site's notice covered the first line of the summit's card · "1 year" named a highest price below the summit of the same year.
- **Faults of mine that the real answers found, and that are repaired:** the lowest of 90 days stood above the lowest of 30, on the same day.
- **Faults of mine that the reviews found, and that are repaired:** see REVIEW. One came back in the second round, because my first repair had left out some of its cases.
- **A fault of mine that `verify-stage` found after the second review, and that is repaired:** a card on Markets jumped by a line when the font came, 0.0053 where 0.005 is allowed. Nobody but me has judged the repair: the card has a least height now.
- **The merge of `39a44c4` turned three checks of `verify-stage` red on Market,** all in my page: the title did not come back after a jump to the top, and at one place a card changed just while it was measured. Both are repaired.
- **After `7fd4a3a` I took a rule of my own out:** the summit's card on Markets was hidden where the ground now greys it. Three lines of `markets/page.css`, judged by nobody but me.
- **One red run of `verify-hydrate` was my setup.** The gate reads the names of the scripts from the folder that it runs in, and that folder held an older build than the one being served. With one build for both it is green, 44 of 44.
PR: #298, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/298. After it came this line alone. What CI said stands in its text.
LOG-LINE:
- XMRIRISH-20261226-63 · done · v7 — Markets and Market on the V7 engine: one price as five ridges of light with a button for each, and twelve years of it as a wall of fire with eight stops that need no wheel; every figure comes from its feed and says when it is old or missing, every fixed fact has its link and its day, and the long line has no seam until December 2027; `verify-markets-dom` is written anew and `verify-p-thesis` is new, 96 assertions
NOTES: for L2 and the next handoffs
1. **A change of exactly 0 in 24 hours stands as an em-dash.** `src/data/map.ts:286` gives 0 also when CoinGecko does not say it, and a page cannot tell the two apart.
2. **The jars say "No answer from CoinGecko yet" also after a failure and for an empty list.** `useTickers` stays on "loading" in both cases.
3. **Answered (DECISION 11):** the mockup's "The price does not come from them any more" stood over a list that includes Kraken, which left the EEA alone and is the largest jar further up. The new sentence holds for all four.
4. **The site's server thins long answers out by taking every n-th price, and keeps the highest and lowest price ever for 24 hours as new** (`api/markets.js`). If it kept the lowest and highest of each group, "of 433 prices" could go.
5. **For the phone's layout (7.1), Market:** at 2014 the card covers the price at the head of the fire, at 2024 its day · the card "Four lows" lies over the wall, where the mockup has it at the top · on the first step the wall is hidden behind the card.
6. **For the phone's layout (7.1), Markets:** the page below the jars moves by about 1,080 px when the exchanges answer, because twelve jars in two columns are that much higher than their place.
7. **The site's notice that its feeds are down** lies over the top of every stage. On a phone it is 91 px high and covers the first line of the headline, on the 404 page of -54 too. The old pages have the breadcrumb there. While it stands, `main` has a `scroll-padding-top` of 44 px, which moves `scrollIntoView`. It goes with the new header, says L2.
8. **With less motion Market shows the stored picture at every step.** It lights the price of the day, and has no rings and no line at the last step, though the card speaks of a line.
9. **Without a script Market still says "Scroll to walk through it ↓",** and the text above the jars speaks of grains that only a script draws. The figures stand there.
10. **When only the hourly prices fail on Market,** "And this month" uses the daily ones, so its low ($247 on 6 December in the test) stands beside the $241 of the four lows, which is a fixed fact.
11. **The engine without a graphics card:** Chromium reads each frame back on the main thread. A page with a stage and a row in `verify-vitals` cannot hold 400 ms if the engine starts at once. Markets waits by itself (DECISION 3). The wait would be better in `host.ts`, for all pages. L2 has it on the list for the ground.
12. **`/monero` stands 67 bytes under its limit for the first load,** 116,233 of 116,300 with three folders. With one it was 15. Each folder adds about 75 bytes to every page, and `verify-bundle` allows 100 for it. So the next folder can turn that row red. L2 has ruled what to do then (DECISION 11). Here it is green and was not touched.
13. **A page with nothing in it but a stage weighs about 96,000 bytes,** and a page may have 97,300 (section 4) to 100,200 (L2's word). What is left for a page is little.
14. **On a second visit within seven days** the answers of the first one are called "stale · reconnecting" until the new ones come, and the room for the note over each drawing goes with them. Whoever has scrolled there on a phone by then sees the drawings move up by 36 and 54 px.
15. **A record that the price of this minute makes** carries the mark of the older records, when CoinGecko's own two are old: "Highest ever $901.50, 26 Dec 2026 · stale, 24 Dec".
16. **Before the first move on Markets** the cards count the prices of the feed, while the stored picture shows those of its own day.
17. **In "Side by side" one coin's older line among new ones** ends on its own day and has no mark in the list.
18. **In a low window** (1,366 × 657) the note on the scale of Market lies below the edge at every step, because of the least height that `frame.css` gives a stage.
19. **What the gates do not see:** whether the summit's card on Markets still has its line when it names a new record, which it must not · a sentence with advice in the states with an old answer or none, which only the gate of Market reads in all of its states · a step link on a phone without a script that is 40 to 43 px wide. They are 44.
20. **eigenwallet's README does not say "atomic", "BTC" or "Monero"** any more. The sentence on it follows section 2.

**The base commit:** `2903663f`, the head of -54's branch when the work began. Since then came in, each with `--no-ff` and without a conflict: `main` at `e6a3999` (#285), and the branch of -54 at `a414522`, `9fe8a4e`, `39a44c4`, `7fd4a3a` and `e80761f`. The last one changed only its handoff. Then `v7` at `430d9ee`, which has -54, and `main` at `a451c2d` (#286).

**First load, scenes and stills,** in bytes.

| | Markets | Market |
|---|---|---|
| First load before, gzip (the old page) | 121,346 | 97,958 |
| First load now, gzip, and `limits.json` | 111,528 of 113,524 | 96,467 of 98,466 |
| Section 4 allows | 120,400 | 97,300, and 100,200 by L2's word (DECISION 1) |
| Scripts of the page, as they are | 25,056 of 27,053 | 28,924 of 30,924 |
| Style sheet, gzip | 4,713 of 5,213 | 4,733 of 5,233 |
| Scene, gzip, 5,500 allowed | 4,047 of 4,547 | 2,846 of 3,346 |
| Still, wide, 90,000 allowed | 89,672 | 87,944 |
| Still, tall, 45,000 allowed | 42,456 | 38,926 |

The stills were taken again on 27 December with the finished engine: the same four files, byte for byte.

**Every live figure with its feed.**

| Markets | Feed |
|---|---|
| Price in dollars and its change in 24 hours (under the title, "In dollars") · the price in bitcoin · "Prices from CoinGecko, day, time" | `/api/coingecko`, `simple/price`, every 60 seconds |
| The five ranges: the picture, the change at each name, the first, lowest, highest and last price, and the change of each stretch · how many years stand at the back, and on what day each ridge ends | `/api/markets?days=7`, `30`, `90`, `365`. "Since 2014" is 120 fixed points, the 365 days of the feed over them, and the highest and lowest price ever |
| "The highest summit", "Highest ever", "Lowest ever", each with its day | `meta` of `/api/markets`, or a price beyond it in any other answer of this table |
| "All coins together" and the rank | Monero's row in `/api/markets` |
| Thirty days of candles and what is read out of them | `/api/coingecko`, `ohlc`, 30 days |
| "Priced in bitcoin", the line and its sentence | `/api/coingecko`, `market_chart` in bitcoin, 365 days. The year in dollars beside it: `/api/markets?days=365` |
| "Side by side": which coins, their order, rank, price and change | `/api/markets?days=30`, privacy coins and largest coins |
| "Traded in 24 hours", on how many exchanges · the jars with volume, pairs and how many are flagged · "And with less" | `/api/coingecko`, `tickers` |

| Market | Feed |
|---|---|
| The last 365 days of the wall, its end, its day, the years under it, whose prices they are | `/api/markets?days=365` and the newest hourly price |
| "Twelve years", "Each time" (or "The first three times") in the opening | The end of the wall and the fourth low |
| "And this month": the month, the highest and the lowest of ninety days with their days, the price today | `/api/coingecko`, `market_chart`, 90 days, by the hour |
| "Four lows": the years, the fourth low, whether a line through all four goes up · the fourth jar · the fourth label in the picture | Both of the above |
| "It has never been cheaper", "The highest it has been" | Hold until one of the two, or `meta`, has a lower or a higher price. Then the first goes, and the second says "it had been" |
| "Its start: …", and the day of the check | `useStanding("fork")`, `useCheckedAt("fork")` |

**Where it differs from the mockup, and why.**

Both pages
- The stored picture stands first, and the moving one takes its place. On Markets that is with the reader's first move, or after four seconds: without a graphics card the first frames hold the page up for most of a second, and the words come before that. On Market it is as soon as the browser has a moment, as the ground of -54 has it.
- No fact of the mockups was left out for want of a source (C). What section 2 changes is changed.
- Every fixed fact shows its link, and figures of the feeds have words of their own for "stored", "in part", "old" and "no answer". The mockup had none of these states.
- Soft dark ground lies under words over the picture (lede, names at the ridges, years, prices, notes), so that they keep 4.5 to 1.
- On a phone the picture stands a little lower or the cards higher. On Market the card still covers the price at the head of the fire at 2014, and its day at 2024. The mockup hides that price there. The finished layout for phones is 7.1.

Markets
- "Since 2014" says $797.73 as its highest, not $709.98: the feed's highest ever, not the highest of the 120 points. "On 11 exchanges", not 9, because the feed says so.
- A stretch says of how many prices its lowest and highest are. The site's server thins a long answer out to 400 prices, so 90 days can miss the lowest hour of 30 days, and it did on 26 December.
- The highest and the lowest price ever are those of all prices on the page, on the summit's card, among the six figures and for "Since 2014". CoinGecko's own two can be a day old.
- While a stretch stands in front that does not reach the summit, or when the year has no answer, its card stays and loses its colour and its line. That is the ground's rule since `7fd4a3a`. The mockup fades the card to .3, where nobody can read it.
- What is read out of the candles begins with "four hours to", because CoinGecko stamps a candle with its end.
- "The largest coins" have their rank and price, as the privacy coins have.
- Beside Monero in "Side by side" stands the same change as at the ridge of 30 days. In the mockup the two series begin an hour apart, across a jump of 7%, and say −10.8% and −17.5%.
- A drawing with an old answer has a note above it, with the day of the answer. The line beside the buttons speaks for the ridges and the price of this minute together, and names what is older beside a newer one.
- The summit's card stands by the height of the picture, and lower while the site shows its notice.
- The jars fill the width and wrap on a phone; "And with less" names the small exchanges, which the mockup left out. The grains follow the volume.
- A table for screen readers has the five ranges in figures.
- The Haveno sentence is as section 2 rules it.
- The sentence over the closed doors is "No price comes through a closed door any more." (DECISION 11). The mockup's "The price does not come from them any more" is not true of Kraken, which left the EEA alone.
- The scene has room for 206,000 points, not 330,000: what it draws needs no more.

Market
- Eight buttons for the steps, at the foot on the right, beside the wheel. Section 5 asks for a way without the wheel.
- "And this month" is a list of prices with their days, so that it holds for every value. The last price is the feed's, so $397 and not $404.
- "Four lows, 2015 to 2026", and "A line through all four goes up." instead of "The dotted line runs through all four", which says it only to those who see it.
- The wall goes through the hour of the summit and of the last low, which the cards name. The daily values alone miss both.
- A sudden jump of half the way or more, as an address can make it, cuts. The buttons scroll, so there the picture flies through the steps, as in the mockup.
- "79%", "104" and 82 grains, "to larger curves" and the CLARITY link are as section 2 rules them.
- The first jar "held 100 grains at the first price that is kept": its fall starts there and not at a summit.
- The card "Four lows" stands a little higher. With its line for the source it would cover the note on the scale at the step "And this month". Between two steps every card passes over that note.
- "Jan to Dec 2026" instead of "January to December 2026", so that it has one line on a phone. "From each summit up to 2026 it lost 63% or more. In January of that year it took three weeks." instead of "so far" and "the last one", because a new summit would make both wrong.
- What lies below the stage comes in a second script. Without a script the cards stand in rows under the picture.

**What the gates lost, with the subject, and where it went.**

| Gate | What went | Subject | Where it stands now |
|---|---|---|---|
| `verify-markets-dom` | the count and the names of the panels, the legend, the badges of the coin groups, the order of the panels | the layout of the old page | gone with the page. The new sections are in groups 1 to 7 |
| `verify-markets-dom` | candles at every density, the brush, the table of days, the bars of volume | the old candle chart (`CandleCanvas`, D0847) | the new candles: count, colours, first, last, highest and lowest, and what each says to keyboard and finger |
| `verify-markets-dom` | one cursor through all charts (D0834) | four charts with one axis of time | gone: the new page has one chart with a cursor |
| `verify-markets-dom` | events on the price chart (D0833) | the notes of the timeline at the price | said by Timeline. Group 8 still holds the 49 events themselves, word for word as before |
| `verify-markets-dom` | how many requests each range of the old page made | the old ranges | the new page asks for each answer once, counted |
| `verify-markets-dom` | no sentence claims that Monero is the first of its kind | the old headings | no sentence of the new pages does. The gate looks for words that tell the reader to buy, to sell or what comes |
| `verify-chart-legibility` | nothing: the file is as `v7` has it (DECISION 12) | the size of the text in the SVG charts of both old pages | neither has an SVG chart, so by hand it is red at both. The words in the drawings of Markets: `verify-markets-dom` 6. Everything on both: `verify-stage`, `verify-contrast`, `verify-mobile` |
| `verify-charts` | `/live/markets` in the list for gradient ids | no two SVG charts share a gradient | no SVG gradient there |
| `verify-vitals` | nothing. The button that it presses on `/live/markets` has the new name | | |
| `verify-nav` 2, 3d and 4b (skipped since -54) | a change of `?range=` keeps the focus and the place on the page, makes no entry in the history, and the range that the page begins with is not written | the ranges of the old page | `verify-markets-dom` 5, on the new ranges |
| `verify-allreal-dom` C and D (skipped since -54) | with no feed the candles and coins of the last visit are shown and called stale, one without a price has a dash, nothing says $0.00 | a silent feed on the old page | `verify-markets-dom` 2 |
| `verify-contrast` 3 (skipped since -54) | the contrast of the notes on a candle, a line, an event and the cycles | notes that opened at the pointer in the old charts | nothing opens on the new pages. What a candle says stands in the page, and is measured there like all other text |
| `verify-ground` and `verify-mm` at `/live/markets` (skipped since -54) | no aurora shines through a panel, and `?mm=1` leaves the rail alone | the background and the rail of the old frame | gone with it: a page of V7 has neither. The last group of `verify-markets-dom` holds that nothing stands beside the picture |

`verify-roles`, `verify-motion` and `verify-cls` are green for both pages without a change.

**In CI's browser with CI's fonts** (Chromium 148, and DejaVu Sans where this machine has Inter) 26 browser gates ran on `83b7d36`, among them the two that had turned other drafts red, `verify-coldboot-live` and `verify-future`. None was red. All of section 6 ran the same way on the merged tree.

**Planted faults.** Each new or changed assertion was seen red once, in Chromium 159, on a copy outside the repo.

`verify-markets-dom`, 65 assertions, 71 faults
- 1 · two answers with nothing in common: the price stays at 396.57 · each name shows the first range's change · lowest and highest are swapped in the table · the year in bitcoin counts from its first day · the largest coins lose their rank · the lowest ever is the highest · the day of the prices is missing · the price in bitcoin has a dollar sign · a flagged pair is not said · the highest of a stretch is its last · one exchange too many · a small price loses its third figure · one small exchange is not named · high and low of the last four hours are swapped · a grain is said to be half of what it is · the picture keeps the still's prices · a figure is typed into a sentence · the price of this minute does not count as a record · the prices of a stretch are counted one short · the year does not count for a record · an hour of the week does not count for a record · the summit of January 2026 is lost in the days of the year · a candle that ends at midnight counts for the next day · the card of the stretch since 2014 keeps the old record · the row of the table since 2014 keeps the old record
- 2 · no answer, one stretch without, an old one: no dash for the price in bitcoin · the still does not say its day · a stretch without an answer says nothing · silence says "today" · one drawing does not say that the feed is silent · one silent range takes the others with it · an old answer does not say that it is old · a coin without a price shows nothing · the summit card stands under the notice of the site · the line beside the buttons knows the price of this minute alone · the note on an old answer lies over the top of its drawing · one old ridge makes all of them old by name · the note over the coins takes the time of the whole group · the oldest answer speaks for all of them · the old list of all coins has no mark · only the first of two days is named · a ridge has the time of its first price · the card of a stretch is only as high as its text
- 3 · the fixed facts: a closed door has no link · a closed door has no day for a machine · a source can reach back into the page · a sentence says what the price will do · a place without a source is added · a sentence foretells a climb · the label of the candles gives advice · the old sentence over the closed doors is back
- 4 · the long line: the fixed year is one day late · the feed does not replace the fixed points
- 5 · each control, and what it says: Page Up goes five candles · the table of places leaves its box · the card is not read out · "All five" keeps its address · the last coin is the last but one · the engine does not ask for reduced motion · Monero changes its colour · a finger cannot choose a range · a finger cannot read a candle · a finger cannot change the coins · the way back leads through every range
- 6 · the drawings: a month stands every nine pixels · a short history is drawn from the first day · a name stands on the head without a script
- 7 · what the page asks for: a sixth range is asked for · a picture comes from another site
- the page itself: a strip stands beside the page · a script fails

`verify-p-thesis`, 31 assertions, 35 faults
- 1 · two answers with nothing in common: the opening says "each time" whatever the low is · a higher summit does not change the title of 2026 · the fourth low stays at 241 dollars · a live price is typed into a sentence · the label in the picture keeps the still's low · "never cheaper" stays after a lower price · the fourth jar keeps its low · the highest always stands first · the wall misses its fourth low · this month ends with the price of the mockup · the wall does not say whose prices it has
- 2 · no answer, an old one, half of one, and odd prices: silence keeps December 2026 as this month · a flat price is said three times · silence says "today" in the opening · the lowest always stands first · an old answer is not said to be old · without the hours the year is not asked · an old wall does not say that it is old
- 3 · the fixed facts: a source has lost its day · the second source of a fact is not shown · a link of a step gives a way back · a jar has one lit grain too many · the page gives advice · a price of the story is not the one of its day · a sentence foretells a climb
- 4 · the walk: only the date of a step is read out · a still lights the price of another step · the cards stand under the buttons on a phone · a step stands at the place of another day · the wall does not burn back · the site's notice moves each step · the last card covers the note on the scale · without a script the buttons on a phone are as narrow as their words
- 5 · what the page asks for: the page asks for the deep prices too · a script fails

**The `verify` skill, what I did and saw.** The built site on this machine, with the mockup's figures as the answers of the feeds, Chromium 159. Pictures were looked at and not kept in the repo.

`/live/markets`
- 1,440 px, Classic, from `/learn` through the menu: the focus is on the page, the picture moves with the first move. The five buttons by mouse: 7 days $352.54 to $417.18, +7.0% · 30 days $243.86 to $480.43, −17.5% · 90 days $241.47 to $645.57, −27.7% · 1 year $247.08 to $711.46, −10.8% · Since 2014 $0.22 to $797.73. The address follows, "All five" clears it, Back leads to `/learn`. The console is silent.
- 1,760 px, Indigo, typed with `?range=1Y`: that ridge stands and its button is pressed.
- 390 px, Phosphor, by touch: 30 days and Since 2014 change the card, the address and the picture. Nothing reaches past the edge.
- 1,440 px, less motion, keys alone: all five ranges, the focus stays. In the candles the arrows and Home read out each candle.
- No feed at all: em-dashes, the reasons, "Every ridge ends on 26 Dec 2026". **Found and repaired:** the site's notice that its feeds are down covered the first line of the summit's card.
- An address that is none (`?range=zzz`), and the window made small while it loads: all five ranges, whole.
- **Found and repaired:** "1 year" called $711.46 the highest of the stretch, while the card beside it names $797.73 inside that year. The year is made of daily prices. Each stretch says now of how many prices its lowest and highest are.

`/live/markets/thesis`
- 1,440 px, Classic, from `/monero` by a link: with the wheel from the top to the end and back. Each step comes at its place in both directions (0.18, 0.30, 0.42, 0.54, 0.70, 0.81, 0.94, 1), with its day and its price at the head of the fire. At the top again the title is back. The console is silent.
- 1,760 px, Indigo, by the buttons: 2014, 2020, 2026, Now, Lows, each to the same place.
- 390 px, Phosphor, by touch: 2014, 2021, 2026, Now, Lows and back to 2018. The jars below stand two by two. Nothing reaches past the edge.
- 1,440 px, less motion, keys alone: Tab and Enter lead through all eight, each lights the price of its day in the stored picture and is read out.
- No feed at all: "And this month" has an em-dash and says that CoinGecko gives no answer. The six steps before it, the lows and the jars keep their fixed prices with their days. The notice of the site covers nothing.
- An address with a step in it (`#step-2020`): the page opens there, at both widths, with and without motion. The window made small while it loads: whole.

Both pages with the real answers of the preview, 26 December 2026, 23:29 UTC, put behind the local site at 1,440 px
- Markets: $388.50, −6.8% in 24 hours, 15th, $47.3 M on 11 exchanges · 7 days $352.54 to $417.18, +2.0% · 30 days $241.47 to $466.92, −15.1% · 90 days $243.86 to $645.57, −29.0% · 1 year $247.08 to $711.46, −12.6% · since 2014 ×157 · highest $797.73 on 14 January 2026, lowest $0.22 on 13 January 2015. The console is silent.
- Market: "$650 on 22 October, $241 on 5 December, $389 today."
- **Found and repaired:** the lowest of 90 days stood above the lowest of 30 days, on the same day. The site's server thins long answers out to 400 prices. That is why each stretch names its number of prices.

After the repairs of the first review
- `/live/markets`, 1,440 px, Classic, through the menu, with a price above the record: $852.63 and its day stand on the summit's card and under "Highest ever".
- 390 px, Phosphor, the feeds stop while the page is open: a few minutes later the line beside the buttons says "CoinGecko · stale · reconnecting" with the time of the last answer.
- 390 and 1,440 px, Classic, an answer of yesterday and none today: each drawing has its note above it, and the stage says how old its prices are.
- `/live/markets/thesis`, 1,440 px the whole way with the wheel and back, 390 px by touch, less motion with the keys, no feed: each step at its place, the last card clear of the note on the scale, the title back at the top.

After the repairs of the second review
- `/live/markets`, 1,440 px, Classic, through the menu, with an hour of $901.50 in the week that is over again: the summit's card says $901.50 and 25 December 2026, without a line to a ridge that does not reach so high. "Highest ever" and the card "Since 2014" say the same.
- 390 px, Phosphor, by touch, with 90 days of 21 December and all the rest new: "Prices from CoinGecko, 26 Dec, 14:41 UTC · stale: 90 days (21 Dec)", and the card of that stretch ends on its day.
- 1,760 px, Indigo, less motion, keys alone, CoinGecko gives no records: em-dashes for the highest and the lowest ever, and "Since 2014" keeps the summit of January 2026.
- 1,440 px, the feeds stop while the page is open: between 6 and 12 minutes later the line and the price say "stale", with the day.
- The line in its longest forms, at 390, 1,440 and 1,760 px: it touches nothing, and nothing passes the edge.
- **Found by `verify-stage` and repaired:** the card of the nearest ridge jumped by a line when the font came (0.0053 of 0.005 allowed). It keeps its height now (0.0002).
- Both pages with the real answers of 26 December once more, at 1,440 and 390 px: the same figures as above, and the console is silent.

The whole set once more on `4e39b94`, 27 December 2026: both pages in Classic at 390, 1,440 and 1,760 px, each with the feed and without one
- Markets, by mouse and on the phone by touch: the five ranges and "All five". The figures are those above at every width, the address follows. Without a feed each range has an em-dash and its reason, and so have the summit and the six figures.
- Market, by the wheel and on the phone by a finger: from the top to the end and back. The seven steps and the four lows come in their order both ways, and at the top the title is back. Without a feed "And this month" has the em-dash and its reason, and the others are as with one.
- Nothing passes the edge. The console is silent, and without a feed it names the failed requests only. I looked at the pictures of the ranges and of the way down.
- With scripts blocked, at 390 and 1,440 px: both tables of Markets stand there with all rows and cells, and both pages have the same headings as with a script.

The summit's card with the ground's new rule, 27 December 2026
- 1,440 px, Classic, through the menu: with 7 and 90 days it is grey and has no line, with 1 year and "All five" it has both again. 390 px, Indigo, by touch: the same with 30 days and Since 2014.
- 1,440 px, Phosphor, less motion, keys alone: the stored picture stays, and the card keeps its colour and its line. 1,760 px, no feed: an em-dash and its reason, grey with 7 days.
- Over the ridges its words have 5.34 to 1 or more: 216 lines measured, in three themes and three windows.

The sentence over the closed doors, 27 December 2026
- 1,440 px, Classic, through the menu: three lines beside the list of the four. 390 px, by address: four lines. 390 px, Indigo, no feed, and 1,440 px without a script: the same words. Nothing passes the edge. The console names only the requests that the silent feed fails, and Chromium's own remark on reading the picture back.

UNVERIFIED: a real graphics card, a real phone, Safari and Firefox, a screen reader; the title in the tab and the picture of a shared link, which come with -78.

**D · Markets.** What the old page says and the new one does not, or says in another way. Where another page is named, the new one of `docs/v7-mockups/pages` is meant, unless it says "today's".

| Old page | Now |
|---|---|
| "Markets, where XMR trades" · "Spot price, peer-group performance, real per-exchange volume and spreads. Delistings tracked separately." | Title and lede of the mockup. All four subjects have their own section |
| XMR/BTC with the lowest and highest of the range | The figure stays. In place of the two values the drawing "Priced in bitcoin" shows the year, and its sentence says how far it stands above its low. Left out by the mockup |
| Market cap, "18.9M circ · tail emission" | The value is CoinGecko's own now, with the rank. The number of coins: left out by the mockup, said on Overview (the stock, year by year) and vs Bitcoin |
| 24h volume, "N pairs" | "on N exchanges". The pairs stand at each exchange |
| ATH and ATL with month and year | Stay, with the day |
| Ranges 7D, 30D, 90D, 1Y. Without one: 30D | Stay, also in the address (`?range=`). New: "Since 2014" and "All five", which is what stands there without one |
| Candles for a window of the reader's choice: a strip to pull, volume under the candles, a table, "Drag the strip to pan …" | Thirty days in steps of four hours, read out one by one with mouse, finger or arrow keys. The strip, the volume and the table: left out by the mockup |
| The 49 events as marks on the candles, and one line through all four charts | Left out by the mockup. All 49 stand on today's Timeline (`/learn/timeline`). The new one has 49 of its own choice, without some of these |
| XMR/BTC in sat, "Floor · Peak" | The same line over one year, in bitcoin |
| XMR against the largest coins, and the privacy coins, for the chosen range | One drawing with two buttons, thirty days. Other ranges: left out by the mockup |
| "also in top N": up to four coins without a line, with price and market cap | Left out by the mockup. Each coin in the drawing has its rank and price, no market cap |
| Exchange table: venue, pair, volume, spread, FLAGGED · "Liquidity by venue" with the best spread | One jar for each exchange, with volume, number of pairs and how many are flagged. The single pairs and the spreads: left out by the mockup |
| "Binance, delisted Feb 2024" | 20 February 2024, with its source |
| "OKX (EEA), delisted 2024" | Wrong: OKX took all pairs out everywhere, 5 January 2024 |
| "Kraken (UK/EEA), delisted 2024" | Half wrong: 31 October 2024 is the EEA alone. The United Kingdom was 26 November 2021, said on the new Legality. Today's has 21 June 2023 |
| Haveno "XMR↔BTC, EUR, USD · atomic · DEX" | "Bank money, cash, BTC and more". "Atomic" was wrong: both sides lock the coins together |
| BasicSwap "XMR↔BTC, LTC, BCH · atomic · DEX" | Stays |
| RetoSwap "XMR↔ETH, USDC · atomic · DEX" | Out by ruling, because Haveno endorses no network. "Atomic" was wrong as well, it is one of Haveno's networks |
| FixedFloat "20+", SimpleSwap "100+", ChangeNOW "200+ assets" | "Many coins". The numbers have no source |
| Bisq "XMR↔fiat (P2P)" | Wrong: it trades XMR against BTC |
| LocalMonero "p2p · shut down 2024" | "Closed for good", 7 November 2024 |
| "Decentralized and P2P venues don't report 24h volume to aggregators, listing them without numbers is the honest version." | "These report no volume, so there is no number beside them." |

**D · Market.**

| Old page | Now |
|---|---|
| "Price action · thesis · macro view · 2026" · "The refusing-to-die chart." · "Eleven years of price action and a thesis for what's next. The market hasn't decided yet whether scarcity-of-privacy is a premium or a discount." | "The chart that refuses to die." with a lede of the wall. The second sentence says what the market thinks: left out by the mockup |
| "The thesis · what Monero represents": "In a world where every transaction is tracked, every purchase logged, and every human reduced to a data point, Monero exists as the only mathematical guarantee of financial privacy on Earth." · "This is not hyperbole. This is cryptographic fact." | Not to be shown to be true ("only", "guarantee"). What the mathematics hides, and from whom, is said on Technical |
| "Those in power, governments, corporations, surveillance states, have visibility over everything." · They see bank accounts, card purchases, Bitcoin transactions, and know of donations, books and money sent to sanctioned countries · "With Monero, they see nothing." | Too wide as a sentence: the shop, the exchange and the network can still see something, as Attacks says. Left out by the mockup |
| "Ring signatures hide the sender. Stealth addresses hide the receiver. RingCT hides the amount. The entire transaction is a mathematical black box. Not private by policy. Not private by promise. Private by mathematics." | Said on Technical and Bottom line |
| "$625,000 IRS bounty for cracking Monero. They failed." | Said on Attacks ("The tax office, 2020"). "They failed" was wrong: what was built was never shown |
| "$22M Chainalysis contract to trace it. Their own leaked training admits they cannot." | The training video stands on Attacks ("Chainalysis, 2024"), and it does not say "cannot". The 22 million have no source on the old page |
| "73 exchange delistings in 2025 alone. Because they cannot comply …" | "73 left in 2025, by reports that TRM Labs cites", here and on Markets. The reason had no source |
| "+195%, Monero's price in 2025. Because demand for privacy is not a crime" · "$799.89 in mid-January 2026, a 195% move from early 2025" | Wrong: CoinGecko has 193.24 on 1 January 2025 and 433 a year later, which is 124%, and 797.73 as the highest |
| "It wasn't one catalyst. It was the convergence of several forces …" | An opinion on why the price rose. Left out by the mockup |
| "Political shift: high-profile US policymakers reframed privacy as a 'constitutional right' …" · "Technical breakout: cleared multi-year resistance into price discovery …" | No source on the old page, and the second one reads a chart. Left out by the mockup |
| "Zcash collapse: ECC dev team resignation triggered a ~20% ZEC drawdown. Major capital rotation directly into Monero." | No source. Left out by the mockup |
| "Paradox validation: Dubai DFSA ban …, CLARITY Act progress …" | Dubai stands on the new Legality and Timeline (January 2026). Today's Timeline has June 2024. CLARITY has not passed: "49 to 50", 15 September 2026 |
| "The descent: by early February XMR retraced 57%, driven by accelerated delistings including Binance." | "Three weeks later it is $293", which is 63%. Binance left in 2024 and not in 2026 |
| "Pattern: pump on validation, retrace on access restriction, higher lows each cycle." | A rule for what the price does next, without a source. The higher lows stay, as "Four lows" |
| I "The GENIUS and CLARITY Acts now require …", 1099-DA, DAC8 | CLARITY was wrong, see above. DAC8 and 1099-DA stand here, GENIUS on Demand |
| I "Every new reporting mandate is essentially free marketing for the one asset that can't be surveilled." | An opinion, and "can't be surveilled" is too wide. Left out by the mockup |
| II "Iran, the IRGC, and the BTC→XMR migration": over 3 billion, 1,320 dollars for a bitcoin, 694% | No sources on the old page. Demand has sanctions with a source and says that a change to Monero is a guess |
| III "48% of newly launched darknet marketplaces …", "89% of active markets", "$450M+" a month | 48% stands here with its source. 89% and 450 million have none |
| III "Every Chainalysis upgrade, every BTC seizure using on-chain forensics, pushes more volume into XMR permanently." | No source, and "permanently" says what will be. Left out by the mockup |
| IV "91 of 93 central banks", the digital yuan, "EU is deep into digital-euro pilots", "41% of public comments" | Now the survey of 2025: 79% of 104. The ECB's own figure is 43%. The yuan and the pilots: left out by the mockup, and neither has a source in section 2 |
| IV "Every CBDC launch creates a new cohort of users who realize their government can now see every transaction, freeze funds programmatically, and restrict spending categories. Monero becomes the escape valve." | No source, and not true of every such money: most of what is planned is for banks among themselves, as the new sentence says. The rest is an opinion. Left out by the mockup |
| V "FCMP++ (no date set) … 150M+ UTXO", Cuprate, "Seraphis & Jamtis … in beta/audit" | "16 → all", with the start from the daily check. Cuprate, Seraphis and Jamtis have their own pages. Seraphis itself is no longer planned |
| VI "The world is simultaneously doing two contradictory things: making transparent crypto the regulated norm (GENIUS, CLARITY, DAC8, 1099-DA, Travel Rule) while expanding state surveillance capacity …" · "Every step in that direction creates organic, non-speculative demand …" | An opinion on why people buy, without a source. Left out by the mockup |
| VI "Structural inevitability", 0.6 XMR per block, "73 exchanges delisted; on-chain activity stayed flat or grew" | "Inevitability" says what will be. The 0.6 stands on Overview, Mine and Bitcoin. The activity: no source here, Demand says that people kept using it |
| "The convergence", two lists: "Regulation tightens. Surveillance expands. CBDCs launch. Chain analytics improves. Reporting mandates multiply. The tracked economy becomes inescapable." and "One protocol. Mathematically private. Perpetually maintained. Increasingly hardened. Supply fixed at tail emission. Access window narrows with every delisting." · "The demand is structural. The supply is fixed. The technology is unbroken." | Slogans. "Supply fixed" was wrong: 0.6 new coins with each block, without an end. Left out by the mockup |
| "exchange delistings reduce liquidity, regulatory crackdowns could intensify, and quantum computing is a theoretical long-term risk" | Stays, as "What speaks against it", longer and with sources |
| "But every demand driver identified above is substantiated …" | Goes with the drivers |
| "The Monero Archive, 2026" and "The Monero Archive, March 2026" | Signatures of the old text. Left out by the mockup |
| "Four cycles, four higher lows." with four peaks: $494 (Jan 2018, −92% to $40), $517 (May 2021, −74% to $135), $487 (Mar 2025, −42% to $282), $799.89 (Jan 2026, −57%) | The wall and the four jars. By CoinGecko's daily values: $542 to $33.38 (−94%), $456 to $104 (−77%), $797.73 to $241 (−70%). There was no summit of $487 in March 2025, the price then was about $218 |
| The notes at the peaks: "Pre-bulletproofs, fee shock, exchange hype", "DeFi bull, ring-16 mandatory, Bulletproofs+", "Post-MiCA panic …", "Convergence …" | Left out by the mockup. The upgrades stand with their days on Origin and Timeline |

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
