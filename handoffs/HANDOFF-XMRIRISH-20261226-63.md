---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-63
branch: claude/loving-ramanujan-p9c9ig
base: v7
status: in_progress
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

- [ ] `verify-stage` is green for `markets`, `thesis`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Each range shows the feed's own values, checked at its first, last, lowest and highest point. A range whose answer fails says so and keeps the others.
- [ ] The long line has no seam: where fixed points and feed meet, they differ by less than a hundredth.
- [ ] On Market each of the seven steps stands at its own place in the long stage, forwards and backwards, and can be reached without the wheel.
- [ ] No sentence on either page tells the reader to buy, to sell or what the price will do.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/live/markets` in each range, `/live/markets/thesis` from top to end and back, both with a silent feed, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared every section and state with the mockup, still and moving, in Classic, with one look each at Indigo and Phosphor. `director-quality` re-judged the figures, the facts against their sources, and the list of D. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-thesis`, `verify-markets-dom`, `verify-roles`, `verify-charts`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: in progress. On the branch of -54 (`2903663f`) until that is in `v7`.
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

Also give: the base commit · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
