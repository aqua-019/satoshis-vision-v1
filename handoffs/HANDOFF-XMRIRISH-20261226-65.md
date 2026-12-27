---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-65
branch: claude/wizardly-fermat-q5m63u
base: v7
status: done
archived: false
mode: normal
outcome: "Legality and Attacks stand as approved: a globe that shows where the light is on, and a vessel that was mended with gold."
written_by: cowork
owner: claude-code
---

# HANDOFF — Legality and Attacks

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-65.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Legality and Attacks look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `legality` | Legality | `/monero/legality` | `monero/40-legal.js`, `41-legal-page.js`, `globe.json` |
| `attacks` | Attacks | `/monero/attacks` | `monero/60-attacks.js`, `61-attacks-page.js` |

**Legality has grown since these files went into the repo.** Ten places are new, and the words of ten others were corrected. The first commit puts four newer files over the ones that are there. From the root of the repo:

```
B=https://raw.githubusercontent.com/aqua-019/irishupdates/0b5a3e71e12a3376bbadac00c7601f85490e3f26/legality-31
cd docs/v7-mockups/pages/src/monero
for f in 40-legal.js 41-legal-page.js globe.json page.html; do curl -sSfL "$B/$f" -o "$f" || exit 1; done
sha256sum 40-legal.js 41-legal-page.js globe.json page.html
```

```
fdf8677182828fe9337639c4c321290b19d0052df6ffc92e8953ae21452ea4c0  40-legal.js
9fa1a993c362cb4f1ac2560f2dfd482db5a0cbe79acd629e3d58e2b3d7e6ef8d  41-legal-page.js
8fc88133cfc66a7242b8c96811b8752e9d2a4b7079ecb5b5044fe00048938e2d  globe.json
b544db2627c35c4d2988fbdcaa81ea0c83a47e7d6349254020948732f058bec6  page.html
```

If a file does not come or a sum differs, STOP and tell Aqua. It is data and drawing code to read and port, and none of it runs in the build.

On these two pages a wrong line does harm. Somebody may act on what stands beside his country, and an attack that never was damages the site's word. The rows of the old legality page and their sources stand in `pages/monero/legality/data.ts`.

**Live, and where from:**

- Nothing but the day until which the rows were checked.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Legality:

- United States: <https://www.irs.gov/form1099da>
- New York State: <https://www.dfs.ny.gov/industry_guidance/industry_letters/il20231115_listing_virtual_currencies>
- Canada: https://fintrac-canafe.canada.ca/guidance-directives/transaction-operation/lvctr/lvctr-eng and https://fintrac-canafe.canada.ca/guidance-directives/transaction-operation/indicators-indicateurs/vc_mltf-eng
- European Union, trading: <https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-76-operation-trading-platform-crypto>
- European Union, from 10 Jul 2027: <https://eur-lex.europa.eu/eli/reg/2024/1624/oj>
- Germany: <https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-76-operation-trading-platform-crypto>
- United Kingdom: <https://cryptoslate.com/jesse-powell-addresses-reasons-for-kraken-dropping-monero-in-the-u-k/>
- Switzerland: <https://www.finma.ch/en/%7E/media/finma/dokumente/dokumentencenter/myfinma/faktenblaetter/faktenblatt-kryptobasierte-vermoegenswerte.pdf>
- Japan: <https://www.businessinsider.jp/article/167666/>
- South Korea: <https://fsc.go.kr/eng/pr010101/75563>
- Australia: https://www.austrac.gov.au/business/how-comply-guidance-and-resources/guidance-resources/indicators-suspicious-activity-digital-currency-cryptocurrency-sector and https://cointelegraph.com/news/australian-exchanges-delist-privacy-coins-amid-chainalysis-integration
- Russia, paying: <https://cryptoslate.com/crypto-laws/russia-federal-law-259-fz-digital-financial-assets-currency/>
- Russia, mining: <https://interfax.com/newsroom/top-stories/104968/>
- China: <https://english.www.gov.cn/statecouncil/ministries/202109/24/content_WS614dc30bc6d0df57f98e0c84.html>
- Dubai, licensed companies: <https://cointelegraph.com/news/dubai-difc-dfsa-crypto-token-suitability-rule-change>
- Dubai, financial centre: <https://www.simmons-simmons.com/en/publications/cmkpciqym00h8u7k8g0i8q6ao/changes-to-the-difc-crypto-token-regulation-from-12-january-2026>
- India: <https://www.azbpartners.com/wp-content/uploads/2026/01/Client-Update-FIU-Guidelines-2026-AZB-January-14-2026.pdf>
- Indonesia: <https://www.dfdl.com/insights/content-hub/articles/crypto-assets-in-indonesia/>
- Turkey: <https://cms.law/en/tur/legal-updates/Turkey-introduces-its-first-regulation-on-Crypto-Assets>
- Mexico: https://www.hklaw.com/en/insights/publications/2026/08/nuevas-reglas-de-caracter-general-de-la-ley-antilavado-en-mexico and https://dof.gob.mx/nota_detalle_popup.php?codigo=5552303
- Argentina: <https://www.argentina.gob.ar/normativa/nacional/norma-410635/texto>
- South Africa: https://cms.law/en/int/expert-guides/cms-expert-guide-to-crypto-regulation/south-africa and https://www.resbank.co.za/content/dam/sarb/publications/media-releases/2026/draft-crypto-manual.pdf
- Brazil (Resolution 520 of the central bank, Article 64, § 2, III): <https://www.normasbrasil.com.br/norma/resolucao-520-2025_486181.html>
- Singapore (the guidelines of 30 June 2025, paragraphs 5-3 and II-2-9): <https://www.mas.gov.sg/regulation/guidelines/guidelines-to-notice-psn02-on-aml-and-cft---dpt>
- Abu Dhabi (the financial centre, rules of 10 June 2025): <https://www.adgm.com/media/announcements/adgm-fsra-implements-amendments-to-its-digital-asset-regulatory-framework>
- Philippines (Memorandum M-2026-023, June 2026): <https://decrypt.co/371124/philippines-issues-stricter-crypto-listing-rules-bans-privacy-coins>
- Thailand (both rules since 1 April 2022): <https://www.tilleke.com/insights/thailands-sec-updates-regulatory-framework-for-digital-asset-business-operators/>
- Kazakhstan, the list of coins: <https://nationalbank.kz/en/page/authorized-unsecured-assets-list>
- Kazakhstan, mining and paying: https://www.futura.law/services/crypto-license-kazakhstan and https://cryptoslate.com/crypto-laws/kazakhstan-law-digital-assets-193-vii-lrk/
- Hong Kong (paragraphs 12.1.8 and 12.2.2): <https://www.sfc.hk/-/media/EN/assets/components/codes/files-current/web/guidelines/guideline-on-anti-money-laundering-and-counter-financing-of-terrorism-for-licensed-corporations/AML-Guideline-for-LCs-and-SFC-licensed-VASPs_Eng_1-Jun-2023.pdf>
- Taiwan, the law of 30 June 2026 and the draft of 6 November: https://focustaiwan.tw/business/202606300016 and https://www.cryptocity.tw/news/taiwan-fsc-eight-crypto-regulations-vasp-stablecoin-lending
- Vietnam: https://www.allenandgledhill.com/publication/articles/31333/establishes-digital-technology-framework-and-launches-crypto-asset-market-pilot-program and https://flaw.vn/en/digital-assets-crypto-vietnam-2026-framework-pilot-roadmap/
- Nigeria, the draft of 20 August 2026: <https://sec.gov.ng/documents/1503/Proposed_Rules_on_Digital_and_Virtual_Asset_Operations_Custody_and_Markets.pdf>
- Nigeria, who may trade: <https://sec.gov.ng/for-investors/keep-track-of-circulars/sec-nigeria-grants-approvals-to-digital-asset-exchanges-and-other-virtual-asset-service-providers/>
- Ukraine, the law of 25 November 2026: <https://en.interfax.com.ua/news/economic/1242107.html>
- Algeria (Law 25-10 of 24 July 2025): <https://news.bitcoin.com/algeria-enacts-sweeping-ban-on-crypto-use-exchange-and-mining>

The eleven doors:

- 2018-06-18, Japan: <https://www.businessinsider.jp/article/167666/>
- 2021-03-25, South Korea: <https://fsc.go.kr/eng/pr010101/75563>
- 2021-11-26, Kraken, United Kingdom: <https://cryptoslate.com/jesse-powell-addresses-reasons-for-kraken-dropping-monero-in-the-u-k/>
- 2022-04-01, Thailand: <https://www.tilleke.com/insights/thailands-sec-updates-regulatory-framework-for-digital-asset-business-operators/>
- 2024-01-05, OKX: <https://cointelegraph.com/news/monero-drops-multi-month-lows-binance-delisting>
- 2024-02-20, Binance: <https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5>
- 2024-10-31, Kraken, EEA: <https://support.kraken.com/articles/support-for-monero-xmr-in-europe>
- 2024-11-07, LocalMonero: <https://decrypt.co/229844/monero-exchange-localmonero-is-winding-down-its-operations>
- 2024-12-30, European Union: <https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-76-operation-trading-platform-crypto>
- 2026-06, Philippines: <https://decrypt.co/371124/philippines-issues-stricter-crypto-listing-rules-bans-privacy-coins>
- 2027-07-10, European Union: <https://eur-lex.europa.eu/eli/reg/2024/1624/oj>

Attacks, the ten in their order:

- 4 Sep 2014: <https://www.getmonero.org/resources/research-lab/pubs/MRL-0002.pdf>
- 19 Feb 2017: <https://www.getmonero.org/2017/05/17/disclosure-of-a-major-bug-in-cryptonote-based-currencies.html>
- Apr 2017: <https://www.getmonero.org/2018/03/29/response-to-an-empirical-analysis-of-traceability.html>
- 5 Sep 2018: <https://www.getmonero.org/2018/09/05/a-post-mortum-of-the-multiple-counting-bug-2018-09-05.html>
- 25 Sep 2018: <https://www.getmonero.org/2018/09/25/a-post-mortum-of-the-burning-bug.html>
- 20 Sep 2021: <https://www.getmonero.org/2021/09/20/post-mortem-of-decoy-selection-bugs.html>
- 6 Dec 2021: <https://www.getmonero.org/2021/12/06/vulnerability-multisig.html>
- 1 Sep 2023: <https://www.getmonero.org/2023/11/04/ccs-wallet-incident.html>
- 26 Aug 2025: <https://www.getmonero.org/2025/08/26/post-mortem-of-find-and-save-rings-bug.html>
- 14 Sep 2025: <https://www.theblock.co/news/ecosystems/2025-09-15-monero-shaken-by-block-reorg-reviving-tensions-with-qubic-370628>

Attacks, those who are paid to look:

- Up to $625,000, 30 Sep 2020: <https://sam.gov/opp/5ab94eae1a8d422e88945b64181c6018/view>
- The video of September 2024: <https://cointelegraph.com/news/chainalysis-leak-monero-traceability>
- What it does not show: <https://protos.com/news/no-moneros-privacy-didnt-suddenly-break-in-this-viral-video/>
- 14 to 15% of the nodes: <https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights>
- What the owner of somebody else’s node can see: <https://www.getmonero.org/resources/moneropedia/remote-node.html>
- 25 words: <https://www.getmonero.org/resources/moneropedia/mnemonicseed.html>

**Words that change against the mockup.** L2 checked every sentence once more, and these lose:

- `docs/v7-mockups/pages/SHEETS.md` counts 21 places. The newer files above are right.

## 3 · SCOPE

**IN**

**A. The pages,** in `legality`, `attacks` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Legality.** Thirty-one places and five things to do. Each row has its primary source, the day of the rule and the day of the check, and says `No clear rule` where there is none. `This is no legal advice` stands where it can be seen. The eleven closed doors with their days.
- **What L2 corrected** stands in `SHEETS.md`: the two EU regulations, India, Dubai, Russia, China, Kraken, Binance, LocalMonero, Australia. Where the old row says something else, the sheet is right. The newer files of section 2 come before both: they give each row its five answers and its words.
- **Attacks.** Ten of them, each with the day it was found, the day it was over, and the link to who said so. The bounties of Europol, the NCA and the FBI, `DDoS 2019` and `Supply-chain attempts 2022` have no source and stay out. The contracts of the American tax office of September 2020 stay.

**F. The gates:** `verify-legality` follows the new page, `verify-p-attacks` is new. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. Also the four mockup files that section 2 renews. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -65. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#legality`.
- First load, gzip: 110,000 at most for each. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] `verify-stage` is green for `legality`, `attacks`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [x] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [x] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [x] Each of the 31 places can be picked in the picture and in the list, and both show the same row.
- [x] All 155 answers (31 by 5) are compared one by one with the newer files and the old data in section 7, with the source for each that changed.
- [x] Each of the ten attacks has two days and a link, and the seams of gold in the picture are ten.
- [x] No row says `legal` where the source only says nothing.
- [x] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [x] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [x] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [x] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [x] The `verify` skill was run on `/monero/legality` with three places and all five things to do, `/monero/attacks` with all ten, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-legality`, `verify-p-attacks`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: DONE. Both pages stand as approved on the ground of -54, with their stills, their limits and their gates. L2 may want to look first at DECISIONS 1 and 3, at the first three points of DISCLOSED, and at NOTES 12, 13 and 30.
MODEL: the lead on the session's configured model, which wrote both pages and both gates. Seven `researcher` seats in one workflow read the links. In each round of review one `design-reviewer` and one `director-quality` for each page, on the models pinned for their seats. No override and no fallback, no writing worker.
EFFORT: the lead at `max`; `printenv CLAUDE_EFFORT` printed `max`. All other seats xhigh, as pinned.
GATE-TALLY: evaluated 15 boxes, 1 open: the last one asks for a green CI on the commit that holds this report, so it cannot be ticked here. The pull request carries the result. Five boxes need a word:
- **Box 1, `verify-stage`.** 121 passed, with 29 for each of the two pages. With scripts blocked every word and every table is there: that gate and the two gates of the pages look at it at 390 and 1,440 px.
- **Box 2, a test answer with other values.** Neither page has a live figure. Both gates answer the feeds with other values and with silence, and the pages stay word for word the same.
- **Box 10, the files.** See SCOPE SWEEP: five of them are #286 and came with the merge of `main`.
- **Box 11, the commands of section 6.** All exit 0 on `eb928f1`, in Chromium 148.0.7778.96 with the fonts that CI has: typecheck · build · `verify:static` · `verify:bundle` 62 · the 19 gates of `api/_tests` · `verify-stage` 121 · `verify-legality` 50 · `verify-p-attacks` 27 · `verify-nojs` · `verify-hydrate` 44 · `verify-origins` · `verify-cls` 35 · `verify-contrast` 163 · `verify-mobile` 80. Two commits earlier, on `6f7eab7`, all of them were green in the container's own Chromium 159 too. Two lines are skipped: the old note on a country in `verify-contrast`, which Legality's `opens.mjs` covers, and one in `verify-mobile` by its own design. `verify-coldboot-live`, which reads every gate file, is green as well (21).
- **Box 13, the reviews.** The last repairs were made after the second round, and section 4 allows no third. What shows them stands under REVIEW.
REVIEW: fresh context yes, four seats. Round 1: 45 findings, 5 High, 16 Medium, 24 Low. Every High and Medium was reproduced and repaired. Round 2, the last: 19 of those 21 settled, 2 in part, and 15 new findings: no High, 5 Medium, 10 Low. The 5 Medium were reproduced and are repaired. Section 4 allows no third round, so nobody in a fresh context has looked at these last repairs. What shows them: the reviewer's own two scripts, run again on the repaired page, and new assertions, each seen red once. What is Low stands in the notes.
SCENARIO-STATUS: none, normal mode
LOOP LOG:
- Round 1 of 2 · Legality · FAIL and REQUEST CHANGES · 3 High, 8 Medium, 9 Low. High: the list in the card worked half without a script, a click on a country picked its neighbour, Russia's law of 2026 was missing. Medium: a click on a name could pick its neighbour too, names lay over one another, the page spoke of moving lights under a still, China's notice was out of date, `Allowed` said more than its sources, mining in the Emirates, and two gaps in the gate. Repaired in `6e6915f`.
- Round 1 of 2 · Attacks · FAIL and REQUEST CHANGES · 2 High, 8 Medium, 15 Low. High: two rows said `closed` and `fixed` where their own sources say less. Medium: three sentences that promised too much, what a grey grain is, a card that showed only its first link, two gaps in the gate, and a wrong line in this report. Repaired in `7a73a93`.
- Round 2 of 2 · Legality · FAIL and REQUEST CHANGES · 0 High, 3 Medium, 4 Low. Medium: a click on the light of a mast could pick the neighbour whose land lies below it, on the still nothing but the names could be picked in the picture, and `every trade` said more than Russia's law. Repaired in `a67d755`.
- Round 2 of 2 · Attacks · FAIL and APPROVE · 0 High, 2 Medium, 6 Low. Medium: the gate looked at the light in single pictures only, and this report gave a wrong reason for the words on exchanges. Repaired in `ab7ab48` and below.
DECISIONS:
1. **Ruled by Aqua on 27 Dec 2026 (UTC), and closed by L2 on the same day: the eight answers stay as this branch has them,** with their sentences and links, because accuracy counts more than the wording that was approved. The approved file said `Allowed` where the text of a law says no: Turkey and Indonesia for `Trade on an exchange`, Dubai and Abu Dhabi for `Trade in person` and for `Pay with it`. There the page says `Forbidden`. For `Mine it` in Dubai and Abu Dhabi it says `No clear rule`, because the same law punishes dealing in such coins and no source says whether mining is meant. The limit: these eight answers and the words of their four rows. What the laws say:
   - **Turkey.** The whole text of Communiqué III-35/B.2 was fetched from the Official Gazette. The articles on listing, on the start and on the transition were read, and the rest was searched for exceptions. The only one is for one-of-a-kind tokens and items in games (Article 21(3)). A coin that a platform lists may not be of a kind that makes transfers possible by hiding wallet addresses (Article 21(1)(d)). That is in force since 30 June 2025 (Article 55).
   - **Indonesia.** Regulation 27 of 2024 and its change, Regulation 23 of 2025, were fetched from the regulator and read in the same way. There is no exception. A coin has to be traceable, or have no feature that hides who owns and who pays (Article 8(1)(d)). The change of 10 November 2025 left that article as it was. Nothing may be traded that is not on the exchange's list (Article 9(3)). All 1,514 rows of [the list of the exchange CFX](https://www.cfx.co.id/id/products-and-services/crypto-asset-list) were read on 27 Dec 2026: Monero and Zcash are not on it, Dash is. The list of the second exchange, ICEx, was not read. A Monero user there writes that the exchanges [dropped it by the end of December 2024](https://insights.ditatompel.com/tutorials/swap-xmr-btc-monero-com/).
   - **The Emirates.** Both official sites, the central bank's rulebook and the government's law portal, refuse automated readers, so this law was read as an extract only. Article 30(2) speaks of `any person who promotes, offers for sale, provides services, or deals in` coins that are wholly anonymous or that keep the authorities from tracing a payment: at least three months in prison, a fine of at least AED 50,000, or both. It names no coin, and no case against a private person was found. L2 read two law firms on it: DLA Piper names promoting, selling and using products that hide who pays, and Clyde & Co names Article 30 as a ban on such coins. The rule on what shops may take leaves out Abu Dhabi's financial centre.
   - It can be undone: four rows in `facts.ts` with their sentences, and new stills, because the picture shows `Trade on an exchange`.
2. **Ruled by L2 on 26 Dec 2026:** two links of section 2 had died since they were checked, and two others take their place: CoinCodex for Australia, Watson Farley & Williams for Vietnam. It holds for these two links alone, and the words on the page stay. Done.
3. **When something approved was changed.** An answer only where the text of a law or of a regulator says something else, and two searches made apart from each other agree. A sentence only where its source says something else, or nothing, or where a review showed that it promises too much. That makes eight answers and thirteen sentences of Legality, two sentences of its key, and the places of Attacks that the table of differences lists, each with its reason. One word was changed to be clearer: `Fixed before it was announced`. Everything else stayed as approved.
4. **Links that are not in section 2: twenty-eight.** Section 3, E asks for the primary source of each row, and for two days of each attack with who said so. Section 2 has one link for most of them. They are listed below.
5. **All ten attacks stand in the open,** as a list under the drawing. The mockup shows them one at a time on the card. Section 5 wants every word there without a script, and E wants two days and a link for each.
6. **Five names stand on the still of the globe too,** without a script, on stages wider than 1,250 px. `verify-stage` counts the lines of text with and without a script. Below that width the card lies over some of them, and on the tall still there is no room.
7. **The branch was pushed as a backup without a pull request,** as section 4 allows, until DECISION 1 was ruled and -54 stood in `v7`.
8. **Ruled by L2 on 27 Dec 2026: Russia keeps `Allowed, but hard` for `Trade on an exchange`,** as approved. It was asked because `Forbidden` could be said too. For that: an ordinary buyer gets Bitcoin, Ether and USDT from a licensed dealer and no Monero. Against it: by the Bank of Russia's release on the law, qualified investors may buy any coin, and until 1 July 2027 two people may still trade. Its proposal of 23 December 2025 did keep `anonymous ones` from qualified investors too, but that was not yet the law. The row's words say what an ordinary buyer gets.
9. **Allowed by Aqua on 27 Dec 2026 (UTC), on two approval cards:** this repository's cloud environment may reach four sites more, `www.resmigazete.gov.tr`, `ojk.go.id`, `uaelegislation.gov.ae` and `www.cfx.co.id`. A fifth, `rulebook.centralbank.ae`, was opened with the first card and closed again with the second, because it refuses automated readers. The limit: they were for reading the laws of DECISION 1, once. All four can be taken out again.
10. **The two merges.** `v7` at `430d9ee` (#288) and then `main` at `a451c2d` (#286), each with `--no-ff`. Two files collided with `v7`: `verify-contrast` stands as `v7` has it, because it finds the folders by itself now, so this branch's one line in it is gone. `verify-legality` stands as this branch has it, because `v7` only skips the old gate once a folder is there. With `main` nothing collided, and `SITE_PR` and the LOG are as `main` has them.
11. **Ruled by L2 on 27 Dec 2026: South Korea leads to [the release in Korean](https://www.fsc.go.kr/no010101/75591),** in the row and among the doors, named `Financial Services Commission, in Korean`. L2 opened it: the release of 22 March 2021 forbids registered companies to handle coins whose trades are hard to follow, in force from 25 March. The English page of section 2 does not show the ban. The words and the day stay. Done in `6f7eab7`. By L2's word this needs no new round of review, only the gates and one look of the lead at 390 and 1,440 px.
12. **Ruled by Aqua and L2 on 27 Dec 2026: `v7` stands still for this branch.** Its base is `430d9ee` (#288). No further merge of `v7` or `main`, and no new run of section 6 because one of them moved. This takes the place of the line in section 4 that asks for it. L2 tests the merged tree.
13. **Ruled by L2 on 27 Dec 2026: two reds in CI are not this branch's.** Lines of `verify-bundle` that begin with `sim/`, which `v7` itself has since #293 and #294, and the step `390 panels that fail` of `verify-contrast`, which is the old Network page and comes and goes. #302 brings the repair of the first for everybody. Nothing is looked for, no limit is changed and nothing is merged for them here.
LEDGER-LINE: none proposed
INFERRED: the brief leaves these open.
- `The day it was over` is the day of the release with the repair. Where Monero names only a month, it is the month. For `Payments without cover` it is February 2017, when nearly every payment used RingCT, and `the day it was found` is the paper of September 2014 that described the hole. The list on the stage keeps the mockup's `April 2017`, when the study came. For the one that is open it is the day on which somebody last looked.
- For `Shared wallets` and for `A wallet that told too much` no source gives the day on which it was found. The page says `Told` and `Possible since` there.
- `The seams of gold are ten`: nine are gold and the tenth is red, because it is open. The lede says `Nine are closed.`
- `No row says legal where the source only says nothing`: the word stands in no row. `Allowed` is explained under the list as `We found no rule against it. That is not the same as a rule that allows it.`
- `Its primary source`: where the text of a law cannot be linked, the source of section 2 stands, for Japan, the United Kingdom, India and the Philippines among others.
- `A day or at least a year`: a month counts.
- `Names nothing outside YOURS` is read as what this branch itself changed, without what the merge of `main` brought.
SCOPE SWEEP: 27 files against `v7` at `430d9ee`, none outside YOURS: the two folders with their stills, `verify-legality`, the new `verify-p-attacks`, the four mockup files of section 2, and this file. `git diff --name-only 430d9ee HEAD` names five more: `api/nodes.js`, `api/_tests/verify-nodes.mjs`, `app/src/data/siteVersion.ts`, `handoffs/LOG.md` and the handoff of -80. They are #286 and came with the merge of `main` that section 4 orders, and `v7` has them too by now, word for word. GitHub lists the same 32 for the pull request. On a local copy the three dots of section 5 name hundreds of files by now: `main` has come into both branches by different ways, so git has two common ancestors to choose from and takes the older one. Nothing was added to the dependencies.
DISCLOSED:
- **Most sources were read as extracts of a search.** This session's network lets through only a few hosts. The reports on `www.getmonero.org`, the pages on `monero.observer`, and the articles named in DECISION 1 on Turkey and Indonesia were opened and read. All the others were read as extracts only, those behind a changed answer in two searches made apart from each other. L2 has read what section 2 links.
- **What Aqua was told of the laws was a little too much.** The question for DECISION 1 said that both laws had been read in full. They had been fetched in full. Read were the articles on listing, what they exempt, the start and the transition, and the rest was searched. Aqua was told so afterwards.
- **Both new gates let faults through at first.** The reviewers planted thirteen, and none of them turned a gate red. Ten of them do now. The other three are changed facts: a letter in Algeria's row, the sum of the stolen purse, the day of `Coins from nothing`. No gate holds a second copy of the facts, so only somebody who reads the source can see those. In the second round they planted seven more, and all seven stayed green. The one that was Medium, a light that stays where it is while the picture moves, is red now. The other six stand in note 13.
- **This report was wrong in four places,** which the second round found: a reason that Moneropedia does not give, one link too few in a count, Russia's reason, and three points against DECISION 1 that stood in a note only. All four are corrected.
- **A fault of mine that no gate saw,** found by using the page: after a pick in the list the whole site, its head too, was pushed up by 61 px, because the texts for screen readers hung on the frame. Repaired in `648c94b`, and a new assertion holds it.
- **Two more, found by -54's `verify-stage`** in a trial merge: without a script the names on the globe were missing, and on a phone the wide list counted as past the edge. Repaired in `be3fe58`.
- **One assertion of `verify-p-attacks` failed now and then,** because it waited in a way that the site's own security rule forbids. It waits for a state of the page now, and has been green in every run since.
- **The section 6 commands were rehearsed in a trial merge** with -54's branch before it stood in `v7`, and all passed. `verify-contrast` was red once, on `/live/network` with its panels made to fail: that state took longer than 30 seconds while I measured something else on the same machine. Alone it was green.
- **On this branch they were started four times.** The first run, on `533f4e8`, was stopped after `verify-nojs`, green so far, because L2's new link for South Korea came in. The second, whole, on `6f7eab7` in the container's own browser, was green. The third, whole, on `df41cf4` in Chromium 148 with the fonts that CI has, had one red gate, `verify-contrast`. The one that counts is the fourth, whole, on `eb928f1`, in CI's browser and fonts again.
- **Two more faults of mine that only CI's browser and fonts show,** both on Legality. On a phone everything under the first sentence moved up by 25 px once the web fonts were there (0.0156, allowed are 0.005), because its width was given in `ch`, and 1ch is that of whichever font is showing. It stands in `em` now on both pages, as the ground does it for the headline, and reads 0.0004. With Geist every box stands on the same pixel as before (`df41cf4`). And the name `European Union` on the globe had 4.06 to 1 at its worst, where 4.5 are needed, because its letters take a little more room there and reach over brighter land. All names have a soft dark ground now, and the faintest has 8.01 (`eb928f1`).
- **The trial merges were made in copies outside the repo** and were never pushed. Every fault was planted in a copy too.
- **Chromium 148 was downloaded into the scratch folder,** because the container's own browser is another one than CI's. Nothing was installed in the repo.
PR: #307, a draft into `v7`, https://github.com/aqua-019/satoshis-vision-v1/pull/307, opened on `eb928f1`. After it nothing changed but this section, the ticks of section 5 and `status:`.
LOG-LINE:
- XMRIRISH-20261226-65 · done · v7 — Legality and Attacks as approved: at `/monero/legality` a globe with 31 places and five things to do, 155 answers that each lead to a source with its day, and eleven doors, ten that closed and one that will; at `/monero/attacks` a vessel with ten cracks, nine closed with gold and one still open, each with its days and who said so; eight answers for Turkey, Indonesia, Dubai and Abu Dhabi follow the text of the law and not the approved file; `verify-legality` follows the new page, `verify-p-attacks` is new

### Base, figures, sizes

**Base commit:** `2903663f`, on the branch of -54. Since 27 Dec 2026 the branch stands on `v7` at `430d9ee` (#288) and on `main` at `a451c2d` (#286), and there it stays (DECISION 12).

**Live figures:** none, on both pages. The one thing that moves is the day until which the rows were checked. No feed has it: it is worked out from the day of each row. When one row is read again on another day, the sentence says `between … and …`. Both gates answer the feeds with other values and with silence, and the pages stay word for word the same.

**Bytes,** gzip unless it says otherwise. Both old pages were tabs of `/monero`, so each cost its whole first load. The new ones were measured by `verify-bundle` on `eb928f1`. `/monero` itself has 77 bytes left under its limit, so no limit had to move.

| | Before | Legality | Attacks | Allowed |
|---|---|---|---|---|
| First load | 116,294 | 105,891 | 102,582 | 110,000 |
| Scene, after it | none | 5,388 | 3,107 | 5,500 |
| Still, wide (WebP) | none | 77,682 | 82,946 | 90,000 |
| Still, tall (WebP) | none | 39,818 | 43,698 | 45,000 |

### The 155 answers, one by one

`L` allowed · `R` allowed, but hard · `U` no clear rule · `X` forbidden. One letter: the old page, the approved file and this page say the same (for the ten new places: the approved file and this page). Three letters in bold: old page · approved file · this page. Of the 155, 142 are the same and 13 are not.
| Place | Keep it | Exchange | In person | Mine it | Pay with it |
|---|---|---|---|---|---|
| United States | L | R | L | L | L |
| New York State | L | R | L | L | L |
| Canada | L | R | L | L | L |
| European Union | L | X | L | L | L |
| Germany | L | X | L | L | L |
| United Kingdom | L | R | L | L | L |
| Switzerland | L | L | L | L | L |
| Japan | L | X | L | L | L |
| South Korea | L | X | U | L | L |
| Australia | L | R | L | L | L |
| Russia | L | R | L | R | **R · X · X** |
| China | **X · U · U** | X | X | X | X |
| Dubai | L | **R · X · X** | **L · L · X** | **L · L · U** | **L · L · X** |
| India | L | **U · X · X** | L | L | U |
| Singapore | L | R | L | L | L |
| Indonesia | L | **L · L · X** | L | L | X |
| Turkey | L | **L · L · X** | L | L | X |
| Brazil | L | **L · R · R** | L | L | L |
| Mexico | L | L | L | L | L |
| Argentina | L | L | L | L | L |
| South Africa | L | L | L | L | L |
| Abu Dhabi (new) | L | X | **new · L · X** | **new · L · U** | **new · L · X** |
| Philippines (new) | L | X | L | L | L |
| Thailand (new) | L | X | L | L | R |
| Kazakhstan (new) | L | X | U | R | X |
| Hong Kong (new) | L | R | L | L | L |
| Taiwan (new) | L | R | L | L | L |
| Vietnam (new) | L | R | R | U | X |
| Nigeria (new) | L | R | L | L | L |
| Ukraine (new) | L | U | L | L | U |
| Algeria (new) | X | X | X | X | X |

**The thirteen that changed, with their source:**

| Place | What | From, to | Why | Source |
|---|---|---|---|---|
| Russia | Pay with it | R, X | Paying with crypto inside the country is forbidden since 1 January 2021. | [Law 259-FZ](https://cryptoslate.com/crypto-laws/russia-federal-law-259-fz-digital-financial-assets-currency/) |
| China | Keep it | X, U | The notice of 6 February 2026, like the one of 24 September 2021 that it replaces, forbids business with crypto. Neither speaks of keeping it. | [Notice of 2026](https://www.pbc.gov.cn/tiaofasi/144941/3581332/2026020619591971323/index.html), [of 2021](https://english.www.gov.cn/statecouncil/ministries/202109/24/content_WS614dc30bc6d0df57f98e0c84.html) |
| Dubai | Exchange | R, X | Licensed companies may not, since February 2023. | [Cointelegraph on the regulator VARA](https://cointelegraph.com/news/dubai-difc-dfsa-crypto-token-suitability-rule-change) |
| India | Exchange | U, X | On 8 January 2026 the financial intelligence unit told exchanges to stop. | [AZB & Partners](https://www.azbpartners.com/wp-content/uploads/2026/01/Client-Update-FIU-Guidelines-2026-AZB-January-14-2026.pdf) |
| Brazil | Exchange | L, R | Since 2 February 2026 exchanges need a licence and must justify each coin. | [Resolution 520](https://www.normasbrasil.com.br/norma/resolucao-520-2025_486181.html) |
| Turkey | Exchange | L, X | Platforms may not list coins that hide the addresses of their users. Article 21(1)(d), published 13 March 2025, in force since 30 June 2025. | [Communiqué III-35/B.2](https://www.resmigazete.gov.tr/eskiler/2025/03/20250313-6.htm) |
| Indonesia | Exchange | L, X | Only coins that can be traced may be listed, and nothing else may be traded. Articles 8(1)(d) and 9, in force since 10 January 2025, the second as changed on 10 November 2025. | [Regulation 27 of 2024](https://ojk.go.id/id/regulasi/Pages/POJK-27-2024-AKD-AK.aspx), [its change](https://ojk.go.id/id/regulasi/Pages/POJK-23-2025-Perubahan-POJK-27-Tahun-2024-tentang-Penyelenggaraan-Perdagangan-Aset-Keuangan-Digital-Termasuk-Aset-Kripto.aspx), [the list of coins](https://www.cfx.co.id/id/products-and-services/crypto-asset-list) |
| Dubai, Abu Dhabi | In person | L, X | A federal law punishes whoever trades coins that cannot be traced. Article 30(2), in force since 14 October 2025. | [Decree-Law 10 of 2025](https://rulebook.centralbank.ae/en/rulebook/federal-decree-law-no-10-2025-regarding-anti-money-laundering-and-combating-financing), also [on the government’s portal](https://uaelegislation.gov.ae/en/legislations/3314/download) |
| Dubai, Abu Dhabi | Mine it | L, U | The same article punishes whoever deals in such coins. No source says whether mining is meant. | [Decree-Law 10 of 2025](https://rulebook.centralbank.ae/en/rulebook/federal-decree-law-no-10-2025-regarding-anti-money-laundering-and-combating-financing) |
| Dubai, Abu Dhabi | Pay with it | L, X | Shops may only take tokens that the central bank has approved. Article 2, August 2024. The year in which it did not apply yet is over. | [Payment token rules](https://rulebook.centralbank.ae/en/rulebook/article-2-prohibitions-activities-and-promotions) |

The first five are the approved file's own changes against the old page. The last eight are ours (DECISION 1).

**Russia was looked at again, and its answers stay (DECISION 8).** Since 17 November 2026 licensed dealers may sell ordinary buyers only [Bitcoin, Ether and USDT](https://www.cbr.ru/eng/press/event/?id=32966). For qualified investors the Bank of Russia first proposed [any coin `except for anonymous ones`](https://cbr.ru/eng/press/event/?id=28215), on 23 December 2025. Its [release on the law](https://www.cbr.ru/eng/press/event/?id=32724) says any coin, without that exception.

**The words that changed against the approved file, thirteen rows:**

| Place | Approved | Now | Why |
|---|---|---|---|
| United States | "A few exchanges list it, most of the large ones don’t." | "Most of the large exchanges don’t list it." | No source says which few do. |
| European Union | "Keeping and sending it yourself stays legal." | "The ban does not reach a wallet that you keep yourself." | Section 5: nothing is called legal where the source only says nothing. |
| United Kingdom | "Exchanges have to register, and those that did dropped it." | "Exchanges have to register. Kraken dropped it in November 2021, and we found no registered one that sells it." | The source speaks of Kraken alone. |
| Japan | "Licensed exchanges dropped it in 2018, under pressure from the regulator." | "Coincheck dropped it in June 2018, under pressure from the regulator. The exchanges’ own association bars coins that can’t be traced." | The same. The bar for all stands in the association's rule of 30 July 2018. |
| Russia | "Paying with crypto inside the country is forbidden since 2021. Mining has to be registered since November 2024." | "Paying with crypto inside the country is forbidden since 2021, and companies that mine have to register. Since 17 November 2026 licensed dealers may sell ordinary buyers only Bitcoin, Ether and USDT. From 1 July 2027 two people may trade only through such a dealer." | People who use little power need not register. The rest is the law of 4 August 2026 and what the Bank of Russia made of it. The law knows other exceptions, such as trade with other countries, so the sentence speaks of two people alone. |
| China | "All business with crypto is forbidden since September 2021, and so is mining." | The same, and "A notice of February 2026 says so again." | The notice of 2021 was replaced by a new one. |
| Dubai | "Forbidden to licensed companies since 2023, and in the financial centre since 12 January 2026." | "Forbidden to licensed companies since 2023. Since October 2025 a federal law punishes whoever trades coins that can’t be traced, and shops may only take tokens that the central bank has approved." | The two new answers. The ban of the financial centre by name ends on 1 January 2027 ([its regulator, 15 December 2026](https://www.dfsa.ae/news/dfsa-publishes-amendments-crypto-and-investment-token-definitions)). |
| Abu Dhabi | "The rule stands in writing since June 2025." | "Since October 2025 a federal law punishes whoever trades coins that can’t be traced, and shops may only take tokens that the central bank has approved." | The two new answers. |
| Indonesia | "Trading is allowed for the coins on an exchange’s list. Paying with crypto is not." | "Exchanges may only list coins that can be traced. Paying with crypto is not allowed." | The new answer. |
| Turkey | "Paying with crypto is forbidden since April 2021." | "Exchanges may not list coins that hide the addresses of their users. Paying with crypto is forbidden since April 2021." | The new answer. |
| South Africa | "A draft of April 2026 would put crypto under the limits on moving money abroad, and it is not law yet." | "Drafts of 2026 would put crypto under the limits on moving money abroad, and they are not law yet." | A second draft came in August 2026. |
| Ukraine | "A first law on crypto was passed on 25 November 2026." | "A law on crypto was passed on 25 November 2026." | One of 17 February 2022 was passed before it and never took effect. |
| Algeria | "Everything is forbidden since July 2025, owning it too." | "Everything is forbidden by a law of July 2025, owning it too." | Owning and trading were forbidden before that law. |

**Among the doors:** `Japan · Licensed exchanges drop it` says `Coincheck drops it, under pressure from the regulator`, with its day. LocalMonero is in, as section 2 has it, and `Jan 2026 · Dubai and India` is out, because section 2 has no link for it. **In the key** two sentences are new: `We found no rule against it. That is not the same as a rule that allows it.` for `Nothing special applies. It is treated like any other digital money.`, and `The law does not say it clearly, or nobody applies what it says.` for `No clear rule, or none that anyone applies.`

### Links that are not in section 2

| For | Link | Why it is there |
|---|---|---|
| Emirates, in person and mining | [Decree-Law 10 of 2025](https://rulebook.centralbank.ae/en/rulebook/federal-decree-law-no-10-2025-regarding-anti-money-laundering-and-combating-financing) | the changed answers |
| Emirates, paying | [Article 2 of the payment token rules](https://rulebook.centralbank.ae/en/rulebook/article-2-prohibitions-activities-and-promotions) | the changed answer |
| Indonesia | [OJK, Regulation 27 of 2024](https://ojk.go.id/id/regulasi/Pages/POJK-27-2024-AKD-AK.aspx) | the changed answer |
| Turkey | [Communiqué III-35/B.2](https://www.resmigazete.gov.tr/eskiler/2025/03/20250313-6.htm) | the changed answer |
| Russia | [Bank of Russia, what may be sold](https://www.cbr.ru/eng/press/event/?id=32966), [trades between two people](https://www.cbr.ru/Reception/TopicalMessage/Page/11929) | the law of 2026 |
| China | [the notice in force](https://www.pbc.gov.cn/tiaofasi/144941/3581332/2026020619591971323/index.html) | it replaces the one of 2021 |
| South Korea | [Financial Services Commission, in Korean](https://www.fsc.go.kr/no010101/75591) | L2's ruling (DECISION 11) |
| United Kingdom | [FCA](https://www.fca.org.uk/news/news-stories/fca-becomes-aml-and-ctf-supervisor-uk-cryptoasset-activities) | who has to register, and since when |
| Japan | [JVCEA](https://jvcea.or.jp/cms/wp-content/themes/jvcea/images/pdf/public/public_20230517-01.pdf) | the rule that bars it for all |
| Australia | [CoinCodex](https://coincodex.com/article/9325/australian-exchanges-are-delisting-privacy-coins-as-they-succumb-to-regulatory-pressure/) | L2's ruling |
| Vietnam | [Watson Farley & Williams](https://www.wfw.com/articles/landmark-legislation-regulates-digital-assets-in-vietnam/) | L2's ruling |
| Payments without cover | [Monero's first answer](https://www.getmonero.org/2017/04/19/an-unofficial-response-to-an-empirical-analysis-of-linkability.html), [Monero Research Lab](https://www.getmonero.org/resources/research-lab/pubs/MRL-0001.pdf) | that the study came in April 2017, and that the hole was described in September 2014 |
| One deposit, counted twice | [the first repair](https://github.com/monero-project/monero/pull/3985), [Monero's roadmap](https://www.getmonero.org/resources/roadmap/) | found in June, repaired in July 2018 |
| Coins that burn | [Cointelegraph](https://cointelegraph.com/news/open-source-club-monero-dodges-yet-another-attack-with-communitys-help) | that it was known in September before the report |
| Decoys badly chosen | [CoinDesk](https://www.coindesk.com/markets/2021/07/27/bug-found-in-decoy-algorithm-for-privacy-coin-monero), [release 0.17.2.3](https://www.getmonero.org/2021/08/31/monero-0.17.2.3-released.html), [the report of 2023](https://www.getmonero.org/2023/06/08/10block-old-decoy-selection-bug.html) | both days, and the second fault of its kind |
| Shared wallets | [release 0.18.0.0](https://www.getmonero.org/2022/07/19/monero-0.18.0.0-released.html), [Monero's manual](https://docs.getmonero.org/multisignature/) | the day it was over, and that such wallets are still an experiment |
| A wallet that told too much | [release 0.12.0.0](https://www.getmonero.org/2018/03/29/monero-0.12.0.0-released.html), [release 0.18.4.2](https://www.getmonero.org/2025/08/26/monero-0.18.4.2-released.html) | both days |
| Eighteen blocks rewritten | [Research Lab, 23 December 2026](https://monero.observer/monero-research-lab-meeting-23-december-2026/) | that it is still open |
| How well a payment can be guessed | [Monero Observer](https://monero.observer/rucknium-publicly-releases-ospead-documents-code/) | the first estimate of 2025 |
| How long until it held | [Monero’s own reports](https://www.getmonero.org/blog/) | the mockup’s own link |
| The tax office | [Decrypt](https://decrypt.co/43451/irs-1-million-contracts-data-firms-crack-monero) | who the two companies are |

Four links of section 2 are not shown. Three are replaced by L2's rulings: the two that had died (DECISION 2) and South Korea's (DECISION 11). The fourth is Simmons & Simmons on Dubai's financial centre, because the row does not speak of that centre any more.

**Facts of the mockup that did not ship, because no source has them:** `What they built was never shown.` (tax office) · `comparing times, fees and slips of the users` (Chainalysis; the reports speak of matching payments with internet addresses) · `The protocol was not touched` (stolen purse; Monero's report says that it cannot tell how it happened) · `A few exchanges list it` (United States) · `Jan 2026 · Dubai and India` as one door.

### The list of D, old against new

Each sentence of the old pages stands on the left. **Kept** says how it reads now. **Elsewhere** names the page. **Out** means that the mockup has no place for it. **No source** means that neither section 2 nor the old page has a link for it, so by section 3, C it may not ship.

**Attacks** (old: `pages/monero/AttacksTab.tsx`, a page without a single link)

| The old page | Now |
|---|---|
| "Survived attacks · open record" | Out. |
| "A decade of people trying, and failing." | Wrong: some did not fail. On 4 September 2014 the chain was split, and on 1 September 2023 2,675.73 XMR were stolen. The headline is "Mended with gold." |
| "Every attempted break, every contract bounty, every academic deanonymisation paper — on the record." | Wrong: nobody can vouch for "every", and none of it had a source. |
| "Bounties · what was offered, what was delivered" | Kept as "Those who are paid to look". |
| "2020 · IRS-CI": "Chainalysis + Integra Fec", "Offered: $625,000" | Kept: "The tax office, 2020", with two links. The sum is the most that each of the two could get. |
| "Vendor declared no usable tracing capability. Contract not renewed at full scope." | No source. |
| "2021 · CipherTrace": "Mastercard subsidiary", "Offered: Confidential". "Filed a Monero-tracing patent. Public capabilities never demonstrated; product line discontinued." | Out, no source. |
| "2022 · IRS-CI": "Chainalysis (renewed)", "Offered: $1,250,000". "Refocused on metadata correlation (timing, IP) rather than on-chain breaks. No protocol-level deanonymisation." | No source, as `SHEETS.md` says. |
| "2024 · Europol": "Internal R&D", "Offered: EUR 700,000". "Disclosed limitations report citing FCMP++ as making future approaches infeasible." | No source (section 3, E). |
| "2024 · FBI": "Internal + private vendor", "Offered: Unknown". "Leaked court filings suggest reliance on operational-security failures, not protocol breaks." | No source (section 3, E). |
| "2025 · UK NCA": "Open contract", "Offered: GBP 350,000". "No public completion. Vendor unwilling to provide tracing guarantees." | No source (section 3, E). |
| "Academic deanonymisation attempts · 2017–2024" | Out as a section. Of its five papers the subjects of the first and the third stand among the ten cracks. |
| "An Empirical Analysis of Linkability in Monero (Möser et al., 2017)", "Mitigated". "Identified the 0-decoy issue — when most users picked decoys of 0, real spenders were obvious." | Kept: "Payments without cover", with three links. |
| "Patched immediately." | Wrong: the hole was described in September 2014. Every payment has had to carry decoys since March 2016, and with RingCT it was closed in February 2017, before the paper came. The row says "Closed since February 2017". |
| "Mandatory minimum ring-3, then ring-7, then ring-11, then ring-16." | Out, and one step was missing: 3 in March 2016, 5 in September 2017, 7 in April 2018, 11 in October 2018 ([Monero's roadmap](https://www.getmonero.org/resources/roadmap/)), 16 in August 2022. Today's 16 stand elsewhere: `/monero/tech`. |
| "Traceable Monero (Yu et al., 2019)", "Mitigated". "Studied legacy chain pre-RingCT. Conclusions don't extend to post-2017 transactions." | Wrong: [the paper of that name](https://ieeexplore.ieee.org/abstract/document/8685178) (Li, Yang, Susilo, Yu and others) attacks nothing. It proposes a coin whose anonymity an authority can lift. Another study of 2019 was probably meant, ["New Empirical Traceability Analysis of CryptoNote-Style Blockchains"](https://research.monash.edu/en/publications/new-empirical-traceability-analysis-of-cryptonote-style-blockchai/) (Yu, Au and others). It found Monero as it was then safe against such counting, so it is no crack of its own. |
| "Decoy Selection Heuristics Revisited (Ronge et al., 2021)", "Improved". "Showed decoy-selection algorithm had subtle bias. Patched in v0.18 with new gamma distribution." | Wrong: their paper of 2021 is called ["Foundations of Ring Sampling"](https://petsymposium.org/popets/2021/popets-2021-0047.php). The faults in Monero's own choice were reported on 27 July 2021 and fixed in 0.17.2.3: "Decoys badly chosen". |
| "Eve, Alice and the Onion (anonymous, 2023)", "Inconclusive". "Attempted Tor-layer correlation against onion-routed nodes. Findings did not generalise to a population of nodes." | No source: no paper of that name could be found. |
| "FCMP Analysis (kayabaNerve + Diamond, 2024)", "Pre-deployment". "Formal-method analysis. Confirms anonymity-set expands to full UTXO set with no privacy regressions vs current ring system." | Out, no source, and no attack. What FCMP++ is stands elsewhere: `/future/protocol?p=fcmp`. |
| "Operational attacks · sybils, KYC pressure, infrastructure" | Out as a section. |
| "Sybil attempt · 2014–2015". "Early P2P network seeded with hostile nodes designed to map peer-to-IP." | No source. Nodes that listen today are on the page: "Listeners in the network, 2026". |
| "Mitigated by Dandelion++ rollout in 2018." | Wrong: [Monero's roadmap](https://www.getmonero.org/resources/roadmap/) has it in April 2020. What it does stands elsewhere: `/monero/tech`, `/learn/sim?p=dandelion`. |
| "Net effect: brief operational risk; permanent design improvement." | No source. |
| "KYC pressure · 2018–present". "Continuous regulatory campaign to remove Monero from CEX rails." | Elsewhere: `/monero/legality`, "One shop after another", eleven doors with their days and links. |
| "Material on liquidity; immaterial on the protocol. Atomic swaps absorbing displaced volume." | No source. Where one trades without an exchange stands elsewhere: `/live/markets`. |
| "Infrastructure DDoS · 2019". "Coordinated DDoS targeting community nodes during a hardfork window. Network reorganised onto private/cloud-hosted nodes; no chain halt." | No source (section 3, E). |
| "Malware mining campaigns". "RandomX is CPU-friendly, which attracts misuse. Counterargument: same property gives Monero its mining decentralisation; few coins can claim a 7%-network-share permissionless pool." | Out, and the 7% have neither a day nor a source. That RandomX keeps ordinary processors in the game stands elsewhere: `/operate/mine`. |
| "Supply-chain attempts · 2022". "Malicious commits attempted on monero-project repo. Detected by maintainers in review; no shipped binary affected. Reproducible builds harden this." | No source (section 3, E). A real case with a source is another one: [false downloads of the wallet on 18 November 2019](https://www.getmonero.org/2019/11/19/warning-compromised-binaries.html). It is not among the ten that were approved (note 9). |
| "The take-away". "After eleven years, six government bounties, and a dozen serious academic papers, no party has publicly demonstrated a method to deanonymise a current-protocol Monero transaction at scale." | Kept, and more exact: "No one has shown in public a sure way to read a payment of today from the chain alone. But a guess does better than it should", with the estimate of 2025 and its link. The two counts are out: one of the six bounties has a source, and the page itself had five papers. |
| "Operational attacks — phishing, timing correlation, KYC at the on-ramp — remain effective against careless users." | Kept as the section "What breaks first is the person": the shop knows your name, a node that isn't yours, words given away. |
| "The protocol itself has held." | Wrong as it stands: the faults of 2014 and 2017 were in the protocol, and the blocks of September 2025 are still open. The page says "These are ten of Monero’s cracks. Nine are closed." |
| "FCMP++ will close most remaining theoretical attack surface when it activates — no date set." | Elsewhere: `/future` and `/future/protocol?p=fcmp`, with "no date set". |

**Legality, the page** (old: `pages/monero/LegalityTab.tsx` and `legality/`)

| The old page | Now |
|---|---|
| "Legal status · jurisdictions · per-activity" | Out. |
| "Where Monero is, and isn’t, legal." | Kept as "Where the light is on." |
| "Monero itself has never been outlawed in most countries. What's restricted, jurisdiction by jurisdiction, is specific activities — centralized exchange access, mining, or merchant acceptance." | Kept: "Hardly anyone forbids you to own it. What they close is the shop." |
| "Search, filter, or open any jurisdiction for the detail.", with "Search jurisdictions", "Search country, activity, note", "21 of 21 jurisdictions shown", "No jurisdiction matches …" and "Clear" | The search field and the four filters are out, and their words with them. A place is picked in the picture, on the card or in the list, where all rows stand open. |
| "Legal status at a glance". "5 fully legal · 1 unclear · 8 restricted · 7 with an activity banned — of 21 jurisdictions" | Kept in another form: the sums stand beside the globe for each of the five things to do. A sum over the worst answer of each row is out, and with it the headline of each row ("Legal for all five", "Illegal" and so on). |
| "Holding is legal in 20 of 21. What's actually restricted is mostly exchange listing (14 of 21)." | Kept: the sums say 29 of 31 for "Keep it", and 4 of 31 for "Trade on an exchange". |
| "Country × activity matrix". "21 jurisdictions · open any row for the detail". The heads "Country", "Hold", "CEX", "P2P", "Mine", "Pay" | Kept: "Thirty-one places, five things to do", with the five in plain words as heads. |
| "Notes last updated 2026-06-05 – 2026-07-31. That is when each claim was last written — not a re-verification against current law. Open a row for its sources." In each open row "Note last updated" with its day | No longer true: every row was read again on 26 December 2026, and says so with its links. |
| "Sources". "Dashed entries are named in the note above but carry no link — no primary source URL we can vouch for without guessing a path." For screen readers: "— named in this note, not linked" | No longer needed: every row has a link, with its name and its day. |
| "⚠ This is design preview content. Verify current legal status before relying on it for any jurisdiction or activity. Laws change quickly in crypto." | Kept: "This is no legal advice" on the card and above the list, there with "and rules change". |
| "Quick reference · 5 activities × 4 statuses". "Legal": "No specific restriction. Treated like any digital asset." | Kept: "Allowed", "We found no rule against it. That is not the same as a rule that allows it." |
| "Restricted": "Permitted but with reporting requirements or licensing limits." | Kept: "Allowed, but hard", "Not forbidden, but a licence, a report or a bank stands in the way, so few offer it." |
| "Illegal": "Specifically prohibited or fully criminalized for individuals." | Kept: "Forbidden", "The law or the regulator says no." The old words were wrong for most rows, where the ban is on exchanges and not on people. |
| "Unclear": "Legal grey zone; no specific guidance or active enforcement." | Kept: "No clear rule", "The law does not say it clearly, or nobody applies what it says." |
| "Activity legend:" "Hold / self-custody · Centralized exchange trade · Peer-to-peer trade · Mining · Accept as payment" | Kept: "Keep it", "Trade on an exchange", "Trade in person", "Mine it", "Pay with it". |
| "Exchange delistings · timeline". "The long retreat from regulated venues." | Kept: "One shop after another". |
| "Delisting is a regulatory artefact, not a verdict on the protocol. Jurisdictions have made compliance with anti-anonymity rules incompatible with listing." | Kept: "When a rule asks an exchange to know where every coin has been, it has two choices with Monero: leave the country, or leave the coin." |
| "The on-ramps thinned; the protocol did not." | Out. |
| "2018-06-18". "Japan FSA · all privacy coins", "All licensed JP exchanges", "FSA orders 'anonymous virtual currencies' removed from licensed venues" | Kept with its day, and corrected: the source shows one exchange, Coincheck, that dropped it under pressure from the regulator. The bar for all is a rule of the exchanges' own association, of 30 July 2018. |
| "2020-12-31". "BitBay (PL)", "Polish exchange", "AML directive pre-MiCA" | Out, and the day is wrong: [trading ended on 19 February 2020](https://www.coindesk.com/another-crypto-exchange-is-dropping-privacy-coin-monero-over-compliance-risk/). |
| "2021-01-26". "Shapeshift exits all crypto", "ShapeShift", "Pivot to DEX model · indirect Monero loss" | Out, and wrong: [it took Monero off in November 2020](https://decrypt.co/47508/shapeshift-quietly-delists-monero-privacy-coin), and [because of the regulators](https://decrypt.co/47823/shapeshift-confirms-regulatory-risk-led-to-privacy-coin-delistings). |
| "2023-06-21". "Kraken UK", "Kraken UK retail", "FCA registration requirement" | The day is wrong: 26 November 2021. Kept so among the doors. |
| "2023-11-08". "Binance · global delisting", "Binance globally on regulated rails", "Compliance with multiple jurisdictions" | The day is wrong: 20 February 2024. Kept so among the doors. |
| "2024-12-30". "MiCA enforcement live", "All EU CASPs", "Anti-anonymity provisions of EU Markets in Crypto-Assets" | Kept: "Trading platforms may not list it". Article 76 speaks of trading platforms and not of all companies. |
| "2025-09-15". "LocalMonero.co shuts down", "P2P platform itself", "Operator citing increasing legal complexity" | The day is wrong: 7 November 2024. Kept so among the doors, without the reason, which the source does not give. |
| "2026-01-22". "73 delistings YTD", "Various CEXs", "Cumulative MiCA / OFAC / AUSTRAC pressure across 2025" | Wrong as a day of 2026: the 73 are of 2025. Elsewhere: `/monero/thesis` and `/live/markets/thesis`. That TRM Labs only cites reports for it is said in the brief of `/monero/thesis` alone (note 25). |

**Legality, the 21 notes.** Where a sentence only says that something is legal, unregulated or unaffected, it stands in the answers of the row now.

| The old note | Now |
|---|---|
| United States. "FinCEN classifies XMR as a 'convertible virtual currency'." | Out. |
| "Several US-facing exchanges have delisted (Kraken, Bittrex, Coinbase)." | Kept as "Most of the large exchanges don’t list it." The names are out: Coinbase never listed it (`SHEETS.md`). |
| "Non-custodial holding, P2P trade, mining, and accepting XMR as payment remain fully legal in all 50 states." | Kept: "No ban." and four answers "Allowed". |
| New York. "BitLicense (23 NYCRR Part 200) creates significant regulatory barriers for BUSINESSES offering XMR services in New York — a $5,000 application fee, extensive compliance, and roughly 30 licences issued since 2015." | Kept: "A company with a BitLicense can’t add a coin that hides its users on its own. The regulator has to approve each one." The fee and the number of licences are out. |
| "It is not a ban on the technology. Individuals may legally hold, mine, and send Monero in NY." | Kept: four answers "Allowed". |
| "Most exchanges block NY users because of compliance cost, not because individual use is illegal." | No source. |
| "Acquire via P2P, atomic swaps, or non-custodial venues (Haveno, Trocador)." | Elsewhere: `/live/markets`, but for Trocador, which no other page names. |
| Canada. "FINTRAC reporting threshold of $10K CAD applies to MSBs but not individuals." | Kept: "Exchanges must report each crypto payment of 10,000 dollars or more that they receive". |
| "Kraken Canada still lists XMR." | Wrong: [it ended on 2 September 2025](https://support.kraken.com/articles/notice-of-delisting-xmr-canada). |
| "Mining is taxed as business income; payment acceptance treated like any commodity." | Out. The page says nothing on taxes but for the reports in the United States. |
| European Union. "MiCA Article 76 prohibits CASPs from listing privacy coins as of Dec 30, 2024." | Kept, for trading platforms. |
| "Holding, P2P trade, mining, and merchant acceptance remain legal across all 27 member states." | Kept: four answers "Allowed". |
| "Wallet providers exempted (so far)." | Out of date: "From 10 July 2027 no company may hold it for customers. The ban does not reach a wallet that you keep yourself." |
| United Kingdom. "FCA registration requirement effectively delisted XMR from UK-licensed CEXs." | Kept: "Exchanges have to register. Kraken dropped it in November 2021, and we found no registered one that sells it." |
| "The Travel Rule applies to MSBs, not individuals." | Out. |
| "P2P and self-custody remain fully unrestricted." | Kept in the answers. |
| Japan. "FSA banned 'anonymous virtual currencies' from JFSA-licensed exchanges in 2018." | Corrected, as among the doors above. |
| "P2P, holding, mining, and merchant use are not regulated at the individual level." | Kept in the answers. |
| South Korea. "FSC required 'dark coin' delisting from licensed exchanges in 2021." | Kept: "Exchanges may not handle it since March 2021." |
| "P2P platforms operate in legal grey zone (no specific ban; AML reporting required at scale)." | Kept: the answer "No clear rule" for "Trade in person". |
| Switzerland. "FINMA treats Monero like any virtual asset." | Kept: "as with any other coin". |
| "Bity offers up to CHF 1,000/day KYC-free." | Out, no source. |
| "Zug ('Crypto Valley') accepts XMR for tax payments below CHF 100K." | Wrong: [Zug takes Bitcoin and Ether only](https://zg.ch/de/news/2023/May/hoechstbetrag-fuer-steuerzahlungen-mit-kryptowaehrungen-neu-1-5-millionen-franken), up to 1.5 million francs since 2023. |
| Germany. "BaFin treats XMR as 'units of account'." | Out. |
| "MiCA delisting applies." | Kept: "The rules of the European Union." |
| "Held >1 year = tax-free under §23 EStG (private sale rule)." | Out, as all on taxes. |
| "Payment acceptance fully legal." | Kept in the answers. |
| Australia. "AUSTRAC pressured major exchanges (Coinbase, Binance) to delist privacy coins in 2020." | Corrected: "Exchanges began to drop it in 2020, and the authority lists privacy coins as a warning sign." Coinbase never listed it (`SHEETS.md`). |
| "ATO treats Monero like any digital asset for CGT." | Out, as all on taxes. |
| "P2P and mining unaffected." | Kept in the answers. |
| Russia. "Crypto mining permitted for registered entities only since Nov 2024." | Corrected: "companies that mine have to register", with the day beside its link. By the source, people who use little power need not. |
| "Crypto payments for goods/services within Russia are prohibited (only cross-border)." | Kept: "Paying with crypto inside the country is forbidden since 2021." The answer beside it said "Restricted" and says "Forbidden" now. |
| China. "Total crypto ban since 2021. All transactions, exchanges, mining, and holding are prohibited." | Corrected: "All business with crypto is forbidden since September 2021, and so is mining. A notice of February 2026 says so again." Keeping it is not clearly forbidden. |
| "Enforcement focuses on businesses; individual holders face confiscation." | No source. |
| Dubai. "Dubai's VARA permits regulated venues to delist privacy assets (most have)." | Wrong: it is forbidden to licensed companies since 2023. |
| "Free zones (ADGM, DIFC) have relaxed individual rules." | Wrong: both forbid it to their companies. Abu Dhabi has a row of its own. |
| "P2P and self-custody fully legal." | Half wrong: keeping it is allowed, trading in person is not. See the changed answers above. |
| Brazil. "CVM treats Monero like any crypto." | Out of date: Resolution 520 of the central bank holds since 2 February 2026. |
| "Bitso (regional CEX) lists XMR." | No source. |
| "Mining taxed as business activity. Merchant acceptance is common in fintech and remittance corridors." | Out, no source. |
| Singapore. "MAS guidance disfavors privacy coins on regulated venues but doesn't prohibit them." | Kept: "Not forbidden. A licensed company has to weigh the risk before it offers a coin that hides its users." |
| "Most retail-facing CEXs have delisted; P2P and merchant payment fully legal." | The first half has no source, the second is kept in the answers. |
| Mexico. "Banxico requires authorization for fintechs offering crypto; Monero not singled out." | Corrected: "No rule names it. Banks may not offer crypto to their customers". |
| "Bitso continues to list. Merchant acceptance growing in border corridors." | No source. |
| India. "30% flat tax on crypto gains + 1% TDS on transfers since 2022." | Out, as all on taxes. |
| "Most Indian CEXs do not list XMR." | Kept, and firmer: "In January 2026 the financial intelligence unit told exchanges to stop dealing in it." |
| "Holding and mining are legal; payment use exists in legal grey zone." | Kept in the answers, with "No clear rule" for paying. |
| Indonesia. "Bappebti permits crypto trading as a commodity." | Out of date: the financial authority OJK took over on 10 January 2025. |
| "Bank Indonesia prohibits using crypto as a payment method." | Kept: "Paying with crypto is not allowed." |
| "Some local exchanges list XMR." | Corrected: "Exchanges may only list coins that can be traced." |
| Turkey. "Crypto payments for goods/services banned since 2021." | Kept: "Paying with crypto is forbidden since April 2021." |
| "Trading and holding remain fully legal. Major Turkish exchanges list XMR." | Corrected: "Exchanges may not list coins that hide the addresses of their users." Keeping it and trading in person stay "Allowed". |
| Argentina. "Crypto activity broadly permitted." | Kept: five answers "Allowed". |
| "Heavy inflation drives extensive P2P trading. Monero used in remittance corridors via Lemon Cash and Bitso." | No source. |
| South Africa. "SARB classifies crypto as a 'financial asset'." | Out of date: crypto is a financial product since 19 October 2022, so "Exchanges need a licence." |
| "Luno doesn't list XMR but VALR does." | No source. |
| "Mining is taxed; payment acceptance unrestricted." | The first half is out, as all on taxes, the second is kept in the answers. |

### Where the pages differ from the mockup, and why

**Legality**

| What | Why |
|---|---|
| Each answer and sentence listed above | the sources |
| Sources, days and `This is no legal advice.` stand on the card and in every row | section 3, C and E |
| The name on the card is a list from which one can pick | each place has to be picked by keyboard and by touch |
| The names on the globe can be clicked. They hide under the card, over the buttons, at the back of the globe and where another one stands already. They have a stronger shadow and a soft dark ground, and take the colours of the picture that is shown | so that they can be read |
| A click or a tap on the globe picks a place: the name that is pressed, or the light of a mast, or else the country whose land it is, and nothing where that country has no row. At sea and beside the globe it is the nearest mast. The still answers in the same way. The first press there fetches the scene’s file, because only that knows whose land is whose | section 5: each place can be picked in the picture, and with reduced motion too. In the mockup a click on the globe does nothing |
| Seven names (New York, Germany, Switzerland, Abu Dhabi, Hong Kong, Taiwan, Vietnam) show only while they are picked or pointed at | a neighbour's name lies there |
| New York State has a light of its own on the globe | it is one of the 31, and could not be picked in the picture before |
| The list on the card has the height of its text line and a half | easier to hit with a finger |
| `No clear rule` for `Unclear`, `with no clear rule` in the sums | section 3, E |
| Eleven doors in rows of six and five, not nine and two | wider days and a link in each |
| Months in full, `30 December 2024` | one way of writing a day on both pages |
| The row that is picked is marked in the list | the card is out of sight there |
| On a phone the five buttons stand in several lines, and a finger between them reaches the globe | touch alone |
| Under the still a note says what it shows, and no sentence speaks of something that moves. The list on the card can be used once the script is there | reduced motion, and the page without a script |
| The note about the moving lights is in a stronger ink | 4.5 to 1 |
| The globe's data are packed, 20,654 lights on land. Compared one by one with the approved file | the size of the scene |

**Attacks**

| What | Mockup | Now | Why |
|---|---|---|---|
| The ten attacks | one at a time, on the card | also as a list under the drawing, each with two days and its links | section 3, E and section 5 |
| A forged block | `Fixed in days` | `Fixed in 2 days` | 4 to 6 September 2014 |
| The lede | `These are Monero’s cracks.` | `These are ten of Monero’s cracks.` | there are more than ten |
| Payments without cover | `Two studies show that early payments, sent without decoys, can be followed. By then every payment has to carry some.` | `A study shows that early payments, sent without decoys, can be followed, and many others through them. Decoys are a must since March 2016, and RingCT closes the rest.` | the source answers one study, and says that decoys alone did not close it |
| The same | `Closed since March 2016` | `Closed since February 2017` | the same |
| Coins that burn | `Fixed before it was told` | `Fixed before it was announced` | clearer |
| Decoys badly chosen | `reported 26 July 2021`, 36 grains | 27 July, 35 grains | the first report that can be linked |
| The same | `A fault gives some payments away when coins are spent soon after they came.` | `A fault makes a payment easier to follow when its coins are spent soon after they came. Another of the same kind turns up in 2023 and is fixed in 0.18.2.2.` | the report says no more, and there is a second one |
| Shared wallets | `Everybody is told to stop until the repair is out.` | `The known faults are repaired, but it is still an experiment and off by default. Share one only with people you trust.` | what the release and Monero’s manual say |
| The same | `Fixed` | `Fixed in 0.18.0.0` | the release |
| A stolen purse | `The protocol was not touched, and` | `The report can’t say how, and` | the report |
| A wallet that told too much | `2,700 days unseen` | `there for 2,707 days` | counted; nobody says when it was first seen |
| How long until it held | `A flaw that is found gets closed quickly. The dangerous time is the one before.` | `Gold are the days from the report of a flaw to its repair, and often they are few. Grey are the days on which a flaw was simply there. That is the dangerous time.` | shared wallets took 225 days, and grey was not explained |
| Those who are paid to look | `No one has shown in public how to read a payment of today from the chain alone. These try to come close.` | `No one has shown in public a sure way to read a payment of today from the chain alone. But a guess does better than it should: a first estimate of 2025 says that it is right about one time in four, where chance would be one in sixteen. These try to come closer.` | the estimate of 2025, with its link |
| The shop knows your name | `What you do afterwards, it can’t.` | `What you do afterwards, it can’t, unless the coins come back to it.` | A shop that sees both ends can guess again. Monero’s own [post of 27 April 2024](https://www.getmonero.org/2024/04/27/fcmps.html) names this attack, `EAE`, among those that rings do not withstand |
| The tax office | `Two companies get a contract. What they built was never shown.` | `Two companies get a contract, Chainalysis and Integra FEC.` | no source for the rest |
| Chainalysis | `and comparing times, fees and slips of the users` | `to match payments with internet addresses` | the two reports |
| The drawing of the days | one picture with its texts in it | text on the page and one drawing for each, exactly one grain a day, in several lines on a phone | texts can be read, found and scaled |
| The card | day, name, words, end | also both days and every link. It stays bright where no line can lead to its crack, and stands lower on a low window | section 3, C; reduced motion, narrow and low windows |
| Points | 300,000 at most | 190,000 | none is missing: the vessel has 164,825, and all are the same as in the mockup |
| Header | | the frame's own, 7 px higher | the ground |

On both pages the crumb is the frame's, and the camera and what is lit move by the time that has passed and not by the picture, so that they are as fast on every screen.

### Planted faults

Each assertion of the two gates was seen to fail once, on a copy that was broken on purpose, in one browser. Those that are new or changed since the first round of review are marked with *, those since the second with **.

**`verify-legality`, 50 assertions, all new or rewritten**

| Assertion | The fault that turned it red |
|---|---|
| 31 places, 155 answers | two places with the same number |
| each of the 53 rules and 11 doors has a link and a day | one link over `http` |
| each row says when somebody read its sources | a row checked on 5 January 2027 |
| a row read again on another day changes the sentence | the sentence took the first day only |
| the 20,654 lights lie where the approved globe has them | one letter of the packed globe changed |
| the globe gives each place the light of its answer | the globe did not hear what was asked |
| of 52 cities each lies on the land of its own row, those of other countries on nobody's, and neither does the sea * | the coast drawn too narrowly |
| all 31 rows, word for word and mark for mark, without a script (390 and 1,440) * | the mark for `No clear rule` drawn as the one for `Allowed, but hard`; before, other words in Algeria's row |
| all eleven doors with their day, and the one that is still open looks different (390 and 1,440) * | the open one drawn like the others; before, the year alone |
| `This is no legal advice` can be seen (390 and 1,440) | gone from the card |
| the word `legal` stands nowhere on the page but in `This is no legal advice` * | `Keeping it is legal nearly everywhere.` in the lede |
| the five things to do stand in one order: card, buttons, list * | the heads of the list turned round |
| the key shows each mark with its word and what it means * | the meaning of `Allowed` beside `No clear rule` |
| without a script the list on the card can't be changed, and no sentence speaks of something that moves * | the list could be changed; apart from that, the words for a moving picture |
| the names on the still lie clear of one another * | all of them shown |
| no link tells where its visitor came from | `noreferrer` gone |
| four answers, a word and a shape each | the half mark drawn full |
| it opens with the European Union and exchanges | it opened with `Keep it` |
| a click on a name picks its place | the names did not react |
| a click on the last letter of each name does so too * | the name under the pointer did not count |
| each of the 31 can be picked in the picture, at the light of its mast or by its name ** | the light of New York State could not be caught; before, the wrong number of the place was taken |
| a click on each of 27 cities picks the row of its country, and nothing where that has none ** | the land did not count |
| a click on the light of a mast picks its place and not the land below, 25 points ** | the land won over the light |
| on the whole way no name lies over another * | all of them shown |
| the page says that its lights move once they do * | it was never told |
| what was picked is read out | the words were left out |
| each of the 31 can be picked in the list | Algeria's row picked Nigeria |
| the picture is in sight again, head and foot stay | the page as it was before the repair |
| each of the five changes the sums | the sums stayed those of the first |
| the sums are read out | nothing was read out |
| the sentence says what the rows say | a day typed by hand |
| a place can be typed into the card | the card swallowed the letters |
| the tab key goes everywhere, and nowhere else | the links of the doors left out |
| the space bar and the enter key | the buttons knew the mouse only |
| reduced motion: all can be reached, and the note says what is shown * | the note was wrong for another place; before, it never came |
| on the still a click on land is answered the first time ** | the first press fetched the scene's file and was forgotten |
| on the still a click on each of 27 cities ** | nobody fetched whose land it is |
| on the still a click on the light of a mast, 25 points ** | the land won over the light |
| a finger on the globe | the globe did not answer to touch |
| a finger on each of 22 cities ** | the land did not count |
| a finger on the light of a mast, 28 points ** | the land won over the light |
| on the still a finger on land is answered the first time, on each of 22 cities, and on the light of a mast, 28 points: three assertions ** | the same three faults as for the click |
| a finger on buttons and rows, and the colours of the names | the buttons did not answer to touch; apart from that, the names in the colours of what was not shown |
| nothing runs past the edge | the key 130% wide |
| no feed has a say | the height of a feed shown |

With November and December swapped on the page, fifteen of the 32 of the first version were red: the gate writes each day by itself.

**`verify-p-attacks`, 27 assertions, all new**

| Assertion | The fault that turned it red |
|---|---|
| ten attacks, two days and a link each, and the day in the list is one of theirs * | another month in the list; before, one link over `http` |
| what has become of each follows from its days and links * | `Closed since March 2016`; before, `Fixed in 4 days` for three |
| what an office or a company did has a link and a day, and so has the estimate * | the estimate without a day; before, TRM Labs without one |
| ten seams, nine of gold and one open * | the gold drawn red; before, the open one of gold |
| the shader is told to light up the one that is picked alone, and it comes to the front * | it was told another one |
| and in the picture that one shines * | the shader read another one |
| in the moving picture the light leaves the one before and shines on this one, and the vessel turns to it ** | the light stayed where it was; apart from that, the vessel did not turn |
| all ten, word for word, without a script, and all of it can be seen (390 and 1,440) * | what has become of each hidden; apart from that, the links hidden |
| those who are paid, with the estimate, and what breaks first (390 and 1,440) * | the day of the estimate not shown |
| what the page sums up is what its rows say (390 and 1,440) * | `All ten are closed.` |
| nothing without a source | `The FBI pays too.` added |
| no link tells where its visitor came from | `noreferrer` gone |
| it opens with `Coins from nothing` | it opened with the first |
| each of the ten can be picked, and the card says what its row says * | the card with its first link alone; before, the ninth was not marked |
| what was picked is read out | the words were left out |
| the vessel turns to it, and the line leads there | the vessel was always told the second |
| the days beside each drawing, and what they count * | `mended in` and `there for` left out; before, a span written out twice |
| as many grains as days | one fewer |
| the tab key goes everywhere, and nowhere else | one more stop |
| the space bar and the enter key | the keys were swallowed |
| reduced motion: all can be read, and the note says what is shown * | the card with its first link alone; before, the note never came |
| a finger picks each * | the same; before, the buttons did not answer to touch |
| nothing runs past the edge | the list 130% wide |
| no feed has a say | the height of a feed shown |

With July and August swapped on the page, eight of the 23 of the first version were red.

### What the old `verify-legality` asked and the new one does not

| Subject | Why it is gone |
|---|---|
| the count of rows, sources and activities that the gate read out of `data.ts` as text, and the pair that proved its own stripping of comments | the new gate loads `facts.ts` itself |
| the row of a phone as a card: no header, no name broken letter by letter, the headline status before any tap, nothing clipped, chips of 12 px, the tap that opens it with `aria-expanded` and `aria-controls`, its five lines | there are no cards. The list is a table that can be pushed sideways |
| the matrix at 1,440 px: chips on the grid, heads over their columns, cells of 88 px | another table |
| the four filters, their counts that add up to 21, narrowing and restoring, the search for `germ` and `bitlicense` | no filter and no search |
| New York is never red, and no severity stands without its answers | there is no headline status any more. The answers of each row are compared word for word |
| sources without a link: at least one, not clickable, with their note | each has a link now |
| no `?` and no `#` in a source | Mexico's official gazette needs one |
| not every row may carry today's day, never `verified`, always `last updated`, both ends of the range, `not a re-verification` | every row was read again on one day, and says so. The gate asks that the sentence follows from the rows |
| at 320 px nothing is clipped | section 4: 390, 1,440 and 1,760 px only |

One word and one shape for each status, 5 answers in each row, a link that leads out, and a day for each stay, in the new form.

**`verify-contrast`** is as `v7` has it. It finds the two folders by itself and opens the states that their `opens.mjs` names.
### The walk (`verify` skill)

Rows with ° were walked on 27 Dec 2026 after both merges, in `533f4e8`, the others before them, in `ab7ab48`. Since then four things have changed on the pages: one rule of a stylesheet went, because the ground has it itself now, South Korea has another link, the width of the first sentence stands in `em`, and the names on the globe have a soft dark ground. After the third the boxes of that sentence were measured at the three widths, the same as before, and both pages were looked at once more at 390 and 1,440 px. After the fourth the globe was looked at with its names at 1,440 px, before and after: no edge shows. On a phone there are no names on it.

The built site, served as Vercel would. The feeds answer 501 here, so the header and the foot show an em-dash, and the site's own yellow line says that they are silent. Nothing on the two pages needs them.

| Page | Width | How | What was seen |
|---|---|---|---|
| Legality | 1,440 | opened through the command palette, mouse | opens with the European Union and `Trade on an exchange`. The five things to do give 29/0/1/1, 4/12/1/14, 24/1/2/4, 24/2/3/2 and 19/1/2/9 (allowed, hard, no clear rule, forbidden), and each marks its line on the card |
| Legality ° | 1,440 | mouse: Turkey by its name on the globe, Dubai in the card, Indonesia in the list, each with all five things to do | 15 looks. Each time the five answers on the card, the marked line, the counts at the left, the marked row of the list and what is read out agree with `facts.ts`, and all links of the row are there. The globe turns to each |
| Legality | 1,440 | a click on 130 cities that lie in front | 104 give the right row and 10 lie under the card. 16 give another one or nothing: eight towns nearer to a neighbour than one light of the globe, four under a name, two small islands, and Brussels and Luxembourg, over which Switzerland's light stands |
| Legality | 1,440 | a click in the middle and at the top of each of the 13 lights that can be seen, for `Keep it` and for `Trade on an exchange`, with the reviewer's own script | 46 of 48 pick that place. The other two hit the name `European Union`, which lies over Ukraine's short light, and pick what the name says |
| Legality | 1,440 | the row of Japan in the list | the picture comes back into sight with Japan on the card. Head and foot of the site stay |
| Legality | 1,440 | Russia, China, Dubai and Abu Dhabi picked in the list | the changed rows: hard on exchanges in Russia, four times forbidden in China, `No clear rule` for mining in Dubai and Abu Dhabi |
| Legality | 1,440 and 390 | mouse and finger: South Korea in the list, on `6f7eab7` | the new link in the card, in the row and at the door, in two lines at most, nothing past the edge, no word in the console |
| Legality ° | 1,760 | the address typed, keyboard alone: Turkey and Dubai typed into the card, Indonesia with the enter key in the list, each with all five | the same 15 looks, all right |
| Legality ° | 390 | finger: Turkey by a tap on Ankara on the globe, Dubai in the card, Indonesia in the list, each with all five | the same 15 looks, all right. A phone has no names on the globe, as in the mockup |
| Legality | 390 | a finger on 130 cities that lie in front | 116 give the right row and 4 lie under the card. 10 give another one or nothing: towns near a border and two small islands |
| Legality | 1,440 | reduced motion | the picture stands still, the note says `The arcs of light are payments`, and what the still shows once another place is picked |
| Legality | 1,440 and 390 | reduced motion, and no WebGL2 at 1,440: a click or a finger on four cities and three masts of the still | each picks its place, the first one too |
| Legality | 1,440 | the scene blocked on purpose | in the picture the masts and the names answer, and land alone does nothing. The still stays, China picked from the list: no clear rule, then four times forbidden. The note says `The picture stands still. It shows Europe and “Trade on an exchange”` |
| Attacks ° | 1,440 | opened through the command palette, mouse, all ten | each time the card with its two days and all its links, the vessel turned, the line to the crack. The tenth is red and `Still open` |
| Attacks ° | 1,760 | the address typed, keyboard, all ten | the same |
| Attacks ° | 390 | finger, all ten | the same, the card above the list. No line there: the frame hides it on a phone, as the mockup does |
| Attacks ° | 1,440 | reduced motion, all ten | the picture stands still, the card stays bright, and the note says which crack is shown |
| Attacks ° | 1,440 | the scene blocked on purpose | the still stays, and all ten can be read |
| Both | 1,440 | Indigo and Phosphor | headline, card, buttons and lines take the theme's colours. The picture keeps its own |

No error in the console but the one of the scene that was blocked.

NOTES:

*Days on which a row has to be looked at again*
1. 1 January 2027: Dubai's financial centre drops its ban by name. The row does not speak of it any more.
2. 21 January 2027: China's draft on what counts as mining closes.
3. Early 2027: Taiwan's rules are planned to start. Their drafts were open until 16 December 2026.
4. 1 July 2027: Ukraine's law takes effect. In Russia trades between two people end on the same day. Both rows speak of the future until then.
5. 10 July 2027: the second EU rule. Its sentence and its door speak of the future until then.
6. 25 October 2027: the United Kingdom's new rules for crypto companies.
7. No day yet: Nigeria's draft, South Africa's two drafts, the first licence in Vietnam (none by 17 December 2026).

*For L2 to decide.* By L2's word of 27 Dec 2026 both, and the days above, are on its list for the launch.

8. **More doors have closed since June 2026.** By several reports KuCoin ended its trade in Monero on 30 November and closes withdrawals on 31 December 2026 at 08:00 UTC. MEXC stopped in the middle of November, Kraken for India on 10 April and for the Emirates on 16 June. The eleven on the page are the approved ones.
9. **The false downloads of 18 November 2019** could be an eleventh crack: Monero's own site served a malicious wallet for fourteen hours ([Monero's warning](https://www.getmonero.org/2019/11/19/warning-compromised-binaries.html)).

*Rows whose source could be stronger*

10. Canada: Kraken ended Monero for its Canadian customers on [2 September 2025](https://support.kraken.com/articles/notice-of-delisting-xmr-canada). The row could say so. The day of the warning signs, 2 December 2020, comes from a second source.
11. South Korea: settled, see DECISION 11.
12. Indonesia: the row could name [the list of coins](https://www.cfx.co.id/id/products-and-services/crypto-asset-list) as a source of its own. It says more than the rule does, because Dash, Beam, Secret and Verge are on it and Monero is not. Turkey: the row gives the day on which the rule was published, 13 March 2025, and it applies since 30 June 2025. Abu Dhabi: the rule on what shops may take leaves out the financial centres.
13. No gate holds a second copy of the facts. A letter, a sum or a day that is changed in `facts.ts` alone goes unseen where the row's words do not speak against it. The same goes for sentences that stand on the page itself: what gold and grey mean, the colours of the grains, the figures of the estimate of 2025. Of a mark the gate of Legality reads the class and the colour it is given, and not what the stylesheet makes of it. It does not read the little label of a cell in the list, nor the note while the scene is blocked.
14. Brazil: `Monero is not named` could not be proved from extracts. Hong Kong: neither could paragraph 12.1.8. Kazakhstan: since 1 May 2026 a law (259-VIII, Article 12-1) lets coins be traded only through licensed or registered operators and not be paid with. The row cites the law as it stood in 2023.
15. Australia: another extract gives 1 October 2024, not 30 September, for the warning signs. Philippines: the memorandum was signed on 5 June 2026. Ukraine: signed on 23 December 2026.
16. Kraken left Ireland and Belgium on 10 June 2024, before the rest of the area. LocalMonero took no new trades after 14 May 2024. Binance still has a perpetual future on Monero.

*Attacks*

17. The theft of 1 September 2023 was noticed on 28 September. A donation of 2,696.73 XMR reached the general fund, by monero.observer. Monero's report only says that the fund will cover the loss, so `Made good` says a little more, and `Nine are closed` counts a theft whose cause nobody can tell.
18. `Coins from nothing`: three days to the release with the repair. By the report the network was safe only with the fork of 14 April 2017.
19. Nobody has checked the Chainalysis video independently. TRM Labs says that some of the odd nodes may simply be set up wrongly.
20. `Whoever has the 25 words`: Moneropedia also knows seeds of 16 words, and its entry on remote nodes does not name Tor. `Its first answer` calls itself unofficial. The agenda is for the meeting of 23 December, its page is of 16 December.
21. A paper of December 2026, [The Tell in the Ring](https://arxiv.org/abs/2612.38402), shows that what P2Pool publishes about its payouts narrows down who spent them. By what could be read of it, it names no coin for certain, so `a sure way` still holds. It could stand beside the estimate of 2025.

*Use and looks, Low, left as they are*

22. Legality: Taiwan's name is away for part of the swing. `Russia` stands above the stage after Singapore and Indonesia. After a pick by keyboard in the list the focus stays in the list. On a window of 1,440 by 700 px the edge of Russia's card goes 5 px under the foot bar, and its text stays clear. Over bright land some names fall under 4.5 to 1 in parts.
23. Attacks: on a phone a tap on a lower row changes nothing in sight but the row, as in the mockup. After a pick by keyboard the links of the card lie ten steps back. The list of ten has no heading of its own. Without a script the three drawings are empty room. In the list on the stage colour alone tells the open one, and the card and the rows below say it in words. At 390 px one link under `Those who are paid to look` breaks inside its name. On a window of 1,440 by 700 px the days and links of the card lie below the edge. The one gold grain of the third drawing could be taken for a repair one day after a report. The words on exchanges speak of one shop alone, and two that share their records see as much.

*For other pages.* Settled by L2 on 27 Dec 2026: the new Timeline has Coincheck, and the old pages go.

24. The approved Timeline says of 18 June 2018 that Japan's licensed exchanges have to drop such coins. The source shows Coincheck. The rule for all is of 30 July 2018. Its line on Dubai's financial centre (12 January 2026) is right for that day, and the ban ends on 1 January 2027.
25. `/monero/thesis` and `/live/markets/thesis` state 73 delistings flatly. That TRM Labs only cites reports for them is said in the brief of the first alone.
26. Of the old pages that stay for now, `/learn` still says `still unfilled` of the tax office's offer, and `/monero/bottomline` counts it among the bounties. Two companies got the contract.

*The ground*

27. The still knows one state only, so a pick without the scene cannot be seen in the picture. The note under it says so.
28. Without a script the site's own notice and menu stand above the stage and push it down by 196 px at 1,440. All that is the site's, and nothing is lost.
29. `verify-origins` asks port 4173 and does not listen to `VERIFY_BASE`, unlike the gates beside it.
30. **Other pages may be red in CI for the same two reasons as Legality was here.** The ground's `.lede` has `46ch`, that of the 404 page `26ch`, and the mockup gives the width of all its 25 first sentences in `ch`. In `em` nothing moves when the fonts come: 1ch of Geist is .6667em, so 26ch is `17.334em`. And a name that lies over a scene needs a dark ground of its own, because `verify-contrast` does not count a glow.

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
