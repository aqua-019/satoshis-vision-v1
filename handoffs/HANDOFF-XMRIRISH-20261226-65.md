---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-65
branch: claude/wizardly-fermat-q5m63u
base: v7
status: in_progress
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

- [ ] `verify-stage` is green for `legality`, `attacks`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Each of the 31 places can be picked in the picture and in the list, and both show the same row.
- [ ] All 155 answers (31 by 5) are compared one by one with the newer files and the old data in section 7, with the source for each that changed.
- [ ] Each of the ten attacks has two days and a link, and the seams of gold in the picture are ten.
- [ ] No row says `legal` where the source only says nothing.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/monero/legality` with three places and all five things to do, `/monero/attacks` with all ten, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-legality`, `verify-p-attacks`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: in progress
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
