---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-67
branch: claude/nice-darwin-v2y2mu
base: v7
status: in_progress
archived: false
mode: normal
outcome: "Journey, Timeline and Quotes stand as approved: ten stones by lantern light, eighteen years as one river, and an empty chair with twenty-eight letters."
written_by: cowork
owner: claude-code
---

# HANDOFF — Journey, Timeline and Quotes

Base: `git fetch origin`, then look whether `origin/v7` has `handoffs/HANDOFF-XMRIRISH-20261226-54.md` with `status: done`.

- **If it has,** put the session's assigned branch on the head of `origin/v7`.
- **If not,** put it on the head of `origin/claude/charming-cori-k4vc63`, the branch of -54, and mind `Before -54 is merged` below. Should that head not build, take its commit `2903663f`, which does.

Write this file to `handoffs/HANDOFF-XMRIRISH-20261226-67.md` first. The pull request goes into `v7`, never `main`.

**Read first:** `docs/v7-mockups/pages/README.md`. The lines of `SHEETS.md` there for these pages. Section 7 of -54, where it says how a page is added, once it is filled. Where they and this file differ, this file counts. Nothing is attached.

**Before -54 is merged.** L2 built a whole page into a folder on that branch on 26 Dec 2026: the router, the static file, its stylesheet, the stills and the way from page to page work. Four things are still to come: `useStanding`, `limits.json`, `verify-stage`, and CI finding `verify-p-*` by name. Parts D and F in section 3 of -54's handoff say what each will be.

- Write everything else first. Where a page needs `useStanding`, a stand-in with the same signature goes into your folder.
- The stop check counts the open boxes of -54's handoff too while you are on its branch. They are not yours: do nothing about them, and leave that file as it is.
- When the rest is done, push your branch and look every ten minutes whether -54 is in `v7`, for three hours at most. Then tell Aqua.
- Once it is in: merge `origin/v7` with `--no-ff`, take the stand-in out, write the limits, take the stills again if `src/stage` has changed. Only then section 6 and the draft.

Visible on `v7` previews only, until V7 is released. **Up to ten other sessions build pages at the same time.** Section 3 says what is yours.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Journey, Timeline and Quotes look and work as approved,** on the ground of -54.
- **Every figure is what it is today,** and every fixed fact leads to its source.
- **Nothing true that the old pages say is lost without a word.**

## 2 · CONTEXT

Aqua ruled the pages final on 26 Dec 2026.

| Folder | Name | Address | In `docs/v7-mockups/pages/src/` |
|---|---|---|---|
| `journey` | Journey | `/learn` | `learn/10-journey.js`, `11-journey-page.js` |
| `timeline` | Timeline | `/learn/timeline` | `learn/20-events.js`, `21-timeline.js`, `22-timeline-page.js` |
| `quotes` | Quotes | `/learn/quotes` | `learn/30-quotes.js`, `31-quotes-page.js`, `sat.json` |

The three stories of the site. More than a dozen dates of the old timeline were wrong, and a dozen of the old quotes were changed, misdated or invented. `data/timeline.ts` also marks events on the old Markets page: leave it as it is.

**Live, and where from:**

- Timeline: the days since the paper and since Monero's first block, counted from today (UTC). Of the fifty events two have no link: `You are here` is today, and the next upgrade comes from `useStanding("fork")`.
- Journey: the start of FCMP++ from `useStanding("fork")`.
- Quotes: the years without a public word, counted from 13 Dec 2010.

**The fixed facts and their links.** L2 read what each one says on 26 Dec 2026.

Journey:

- Each day that the Timeline has, too: its link stands there
- Of about 1.1 million bitcoins almost none has moved: <https://bitquery.io/investigations/satoshi-nakamoto-net-worth>
- Bulletproofs made a payment about 80% smaller: <https://www.getmonero.org/2017/12/07/Monero-Compatible-Bulletproofs.html>
- Hidden amounts are the rule since September 2017, and RandomX came in November 2019: <https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades>
- The four wallets: <https://www.getmonero.org/downloads/>

Timeline:

- 2008-10-31 · The paper: <https://satoshi.nakamotoinstitute.org/emails/cryptography/1/>
- 2009-01-03 · The first block: <https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp>
- 2009-01-12 · The first payment: <https://guinnessworldrecords.com/world-records/696243-first-bitcoin-transaction>
- 2009-10-05 · The first price: <https://web.archive.org/web/20091229132610/http://newlibertystandard.wetpaint.com/page/Exchange+Rate>
- 2009-11-25 · How anonymous is it?: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/10/>
- 2010-05-22 · Two pizzas: <https://bitcointalk.org/index.php?topic=137.0>
- 2010-08-13 · “Not a suggestion”: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/>
- 2010-08-15 · 184 billion too many: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/362/>
- 2010-12-11 · The hornet’s nest: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/>
- 2010-12-12 · The last public post: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/543/>
- 2011-04-23 · “Other things”: <https://plan99.net/~mike/satoshi-emails/thread5.html>
- 2011-06-14 · WikiLeaks takes bitcoin: <https://nonprofitquarterly.org/wikileaks-on-a-bitcoin-raising-campaign/>
- 2012-12-12 · CryptoNote, first paper: <https://web.archive.org/web/20170709190317/https://cryptonote.org/whitepaper_v1.pdf>
- 2013-10-02 · Silk Road is closed: <https://ice.gov/news/releases/hsi-seizes-biggest-anonymous-drug-black-market-website-and-assists-arrest-operator>
- 2013-10-17 · CryptoNote 2.0: <https://www.getmonero.org/resources/research-lab/pubs/whitepaper_annotated.pdf>
- 2013-11-28 · A thousand dollars: <https://www.coingecko.com/en/coins/bitcoin/historical_data>
- 2014-02-28 · Mt. Gox falls: <https://techcrunch.com/2014/02/28/mt-gox-files-for-bankruptcy>
- 2014-03-12 · Bytecoin appears: <https://bitcointalk.org/index.php?topic=512747.0>
- 2014-04-18 · Monero’s first block: <https://bitcointalk.org/index.php?topic=563821.0>
- 2014-04-23 · The users take over: <https://bitcointalk.org/index.php?topic=563821.msg6362485#msg6362485>
- 2014-09-04 · A forged block: <https://www.getmonero.org/resources/research-lab/pubs/MRL-0002.pdf>
- 2014 · Tracing becomes a business: <https://en.wikipedia.org/wiki/Chainalysis>
- 2016-03-22 · No payment without cover: <https://www.getmonero.org/2016/03/22/monero-0.9.3-released.html>
- 2017-01-05 · RingCT: <https://www.getmonero.org/2016/12/14/monero-0.10.1-released.html>
- 2017-05-12 · WannaCry: <https://cyberscoop.com/wannacry-monero-bitcoin/>
- 2018-06-18 · Japan: <https://www.businessinsider.jp/article/167666/>
- 2018-10-18 · Bulletproofs: https://www.getmonero.org/2018/10/11/monero-0.13.0-released.html, and for the 80%: https://www.getmonero.org/2017/12/07/Monero-Compatible-Bulletproofs.html
- 2019-11-30 · RandomX: <https://www.getmonero.org/2019/11/12/monero-0.15-released.html>
- 2020-08-31 · “We can trace it”: <https://www.bankinfosecurity.com/irs-seeks-fresh-ways-to-trace-cryptocurrency-transactions-a-14992>
- 2020-09-30 · $625,000 for a trace: <https://sam.gov/opp/5ab94eae1a8d422e88945b64181c6018/view>
- 2020-10-17 · CLSAG: <https://www.getmonero.org/2020/08/18/network-upgrade-october-2020.html>
- 2021-03-25 · South Korea: <https://fsc.go.kr/eng/pr010101/75563>
- 2021-11-14 · Taproot: <https://www.theblock.co/linked/124276/bitcoin-taproot-activated>
- 2022-06-09 · 0.6 for good: <https://www.getmonero.org/resources/moneropedia/tail-emission.html>
- 2022-08-13 · A ring of 16: <https://www.getmonero.org/2022/04/20/network-upgrade-july-2022.html>
- 2023-06-29 · MiCA is in force: <https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1747059>
- 2023-09-01 · The donations are stolen: <https://www.getmonero.org/2023/11/04/ccs-wallet-incident.html>
- 2024-02-20 · Binance: <https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5>
- 2024-04-27 · FCMP++ is explained: <https://www.getmonero.org/2024/04/27/fcmps.html>
- 2024-10-31 · Kraken in Europe: <https://support.kraken.com/articles/support-for-monero-xmr-in-europe>
- 2024-11-07 · LocalMonero closes: <https://decrypt.co/229844/monero-exchange-localmonero-is-winding-down-its-operations>
- 2025-09-14 · Eighteen blocks rewritten: <https://www.theblock.co/news/ecosystems/2025-09-15-monero-shaken-by-block-reorg-reviving-tensions-with-qubic-370628>
- 2025-10-03 · The first test network: <https://github.com/seraphis-migration/monero/releases>
- 2026-01-01 · DAC8: <https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en>
- 2026-01-12 · Dubai’s financial centre: <https://www.simmons-simmons.com/en/publications/cmkpciqym00h8u7k8g0i8q6ao/changes-to-the-difc-crypto-token-regulation-from-12-january-2026>
- 2026-01-14 · $797.73: <https://www.coingecko.com/en/coins/monero>
- 2026-05-06 · The second test network: <https://github.com/seraphis-migration/monero/releases>
- 2026-09-15 · CLARITY fails: <https://www.theblock.co/news/regulation/2026-09-15-this-one-stings-clarity-act-fails-senate-is-cryptos-biggest-regulatory-push-dead-415135>

Quotes, in the words of the mockup, which L2 compared with the archive letter by letter:

- 2008-11-03 · diverting zombie farms to generating bitcoins instead: <https://satoshi.nakamotoinstitute.org/emails/cryptography/3/>
- 2008-11-14 · I’m better with code than with words though.: <https://satoshi.nakamotoinstitute.org/emails/cryptography/12/>
- 2009-01-16 · It might make sense just to get some in case it catches on.: <https://satoshi.nakamotoinstitute.org/emails/cryptography/17/>
- 2009-02-11 · The root problem with conventional currency is all the trust that’s required: <https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/>
- 2009-02-11 · but they lend it out in waves of credit bubbles: <https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/>
- 2009-02-11 · money can be secure and transactions effortless: <https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/1/>
- 2009-02-15 · only the centrally controlled nature of those systems that doomed them: <https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/2/>
- 2010-02-14 · there will either be very large transaction volume or no volume: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/57/>
- 2010-02-14 · the transaction fee will become the main compensation for nodes: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/57/>
- 2010-02-21 · The price of any commodity tends to gravitate toward the production cost.: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/65/>
- 2010-06-14 · It can last several decades unless there’s some massive breakthrough attack.: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/119/>
- 2010-06-17 · the core design was set in stone for the rest of its lifetime: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/126/>
- 2010-06-21 · Think of it as a donation to everyone.: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/131/>
- 2010-07-29 · I don’t have time to try to convince you, sorry.: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/287/>
- 2010-08-11 · It doesn’t know what transactions or amounts they belong to.: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/342/>
- 2010-08-11 · We’re trying to prove the absence of something: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/339/>
- 2010-08-11 · if it had a kill switch that could be remote triggered, would you do it?: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/340/>
- 2010-08-13 · a way to generate additional blinded variations of a public key: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/>
- 2010-08-13 · something to be signed but not know who signed it: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/>
- 2010-12-05 · the heat you would bring would likely destroy us at this stage: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/523/>
- 2010-12-11 · the swarm is headed towards us: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/>
- 2010-12-11 · It would have been nice to get this attention in any other context.: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/542/>
- 2010-12-12 · there are still more ways to attack than I can count: <https://satoshi.nakamotoinstitute.org/posts/bitcointalk/543/>
- 2014-03-07 · I am not Dorian Nakamoto.: <https://satoshi.nakamotoinstitute.org/posts/p2pfoundation/4/>
- 2008-10-31 · a system for electronic transactions without relying on trust: <https://bitcoin.org/bitcoin.pdf>
- 2008-10-31 · they’ll generate the longest chain and outpace attackers: <https://bitcoin.org/bitcoin.pdf>
- 2009-01-03 · Chancellor on brink of second bailout for banks: <https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp>
- 2011-04-23 · I’ve moved on to other things.: <https://plan99.net/~mike/satoshi-emails/thread5.html>

**Words that change against the mockup.** L2 checked every sentence once more, and these lose:

- Journey, `Ask your own node`: `It takes an evening to set up, and then it fills by itself` becomes `The first sync can take several days, and it runs by itself`.
- Timeline: `66.8 million payments so far` becomes `More than 66 million payments so far`. No feed of the site has the exact number, and this one stays true.
- Journey, `Silence`: `The coins that Satoshi is thought to have mined have never moved` becomes `Of the coins that Satoshi is thought to have mined, almost none has ever moved.`
- Timeline, `Tracing becomes a business`: the sources name the year and not the day. The card says `2014`, the lantern stays where it is, and the sentence is `Chainalysis starts. It reads open ledgers for whoever pays.`

## 3 · SCOPE

**IN**

**A. The pages,** in `journey`, `timeline`, `quotes` under `app/src/v7/`: the stage with its scene, every section, every control and every state of the mockup, the still, the limits.

**B. The figures.** What section 2 calls live comes from its feed, through the hooks that are there. The mockup's own readings go. A sentence round a live figure has to hold for every value: one or many, up or down, none at all.

**C. The fixed facts** stand in a `facts.ts` of the page, each with its day and its link, and the page shows the link. A fixed fact is a date, a figure, or what a person, a company or a law did. How something works is none: it needs no link and has to agree with Moneropedia. The links stand in section 2. A fact that has none there, and none on the old page, does not ship. Section 7 names it.

**D. Old against new.** Go through the old pages sentence by sentence. What the new ones do not say stands in section 7 with the reason: wrong, said elsewhere (where), or left out by the mockup.

**E. In particular:**

- **Journey** is a long stage of eleven screens: ten stones, a gate and the morning. Each stone's words stand in the static page in their order. It can be walked with the arrow keys, and left at any stone.
- **Timeline.** Fifty events of four kinds that can be switched off one by one, a slider, and the whole list below. Each has its link.
- **Quotes.** Word for word and with the day of the archive of the Nakamoto Institute, each with the link to its letter. `If we have to hide transaction amounts`, `For privacy, it's best to use new addresses` and `The possibility of a pseudo-anonymous currency` are in no archive and stay out. 581 messages until 13 Dec 2010, and one line of the old account in March 2014, which is not called his.

**F. The gates:** `verify-p-journey`, `verify-p-timeline` and `verify-p-quotes` are new. What they lose is named with its subject.

**YOURS:** the folders above, their pictures, new gates named `app/verify-p-<id>.mjs`, the gates in F, and of the shared files only those lines of a shared gate that name one of these pages and turn red. The title in the tab, the description and the picture of a shared link come with -78.

**OUT, whatever happens:** `src/stage`, `frame.css`, `ids.ts`, `standing.ts`, `src/nav`, `src/layout`, `styles*.css`, every other folder, `api/` · the old pages, which stay in the tree until -69 · the finished layout for phones (7.1). If the ground lacks something, write it into `NOTES:` and solve it inside your folder.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-11.

**PINS:** the static pages can be read whole without a script · the browser speaks to the site alone · a live figure is real or it is an em-dash, a model says MODEL · no date and no figure of the upgrade is typed · no text under 12 px or under 4.5 to 1 · one `h1#page-title`.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question. A push of the branch alone, as a backup, is allowed at any time.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Before the draft, fetch once more. If `origin/v7` or `origin/main` has moved, merge it into your branch with `--no-ff` and run section 6 again. `SITE_PR` and LOG are taken as `main` has them. Aqua has allowed this for -67. Once the draft is green it stays as it is, also when `v7` moves on: L2 tests the merged tree.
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
- Open the mockup beside your page: `node docs/v7-mockups/pages/build.mjs <out.html>`, then `#journey`.
- First load, gzip: 108,400 at most for each. The scene comes after it, 5,500 bytes at most. No limit of `verify-vitals` or `verify-cls` moves.
- Known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] `verify-stage` is green for `journey`, `timeline`, `quotes`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Every quote is the mockup's, letter by letter, with the day and the link of section 2. Fails when: one word or one day differs.
- [ ] The ten stones come in their order, forwards and backwards, each at its own place, and at 390 px each one's words are whole while it stands there.
- [ ] All fifty events have a day and a link, stand in order in the list, and each lies on the river at its day, within a week.
- [ ] The two counts of days are right on 29 Feb 2028 and on the day after a new year.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/learn` from the first stone to the morning and back, `/learn/timeline` with one kind switched off, `/learn/quotes` with the first, the last and one in the middle, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-p-journey`, `verify-p-timeline`, `verify-p-quotes`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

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

Also give: the base commit · the list of D · every live figure with its feed · the first load before and after, and the size of each scene and still · where it differs from the mockup, and why.

### The list of D: what the old pages say and the new ones do not

Read so: **wrong** = it does not hold, and what holds stands beside it. **Elsewhere** = the approved page of V7 that says it. **Left out** = the mockup leaves it out, and no page of V7 says it. What the new page still says is named as **kept**, so that nothing is skipped. "No source" = none here and none on the old page, so it does not ship. "A view" = no fact in it, and it is left out.

The pages under "elsewhere", as approved in `docs/v7-mockups/pages/src`: Overview `/monero` · Origin `/monero/origin` · Technology `/monero/tech` · Legality `/monero/legality` · Monero and Bitcoin `/monero/comparison` · Attacks `/monero/attacks` · Thesis `/monero/thesis` · Bottom line `/monero/bottomline` · Markets `/live/markets` · Market thesis `/live/markets/thesis` · Protocols `/future/protocol`. Each comes with its own handoff.

**All three old pages:** the line `PRIVACY IS NOT OPTIONAL` beside the path is left out. The row of tabs is the menu now. The old titles are gone: those of the pages ("The Genesis of Privacy", "The Privacy Evolution Timeline", "Satoshi, in his own words"), of the ten chapters, of the five eras and of the events. The new ones are the mockup's. An event's new name stands below only where its day alone would not find it.

#### Journey, the head and ten chapters

| | The old page says | Now |
|---|---|---|
| Head | "An educational journey through digital money", "A deep dive into two revolutionary currencies — and the philosophical thread that connects them" | Left out, no fact in it |
| | "From a message buried in the genesis block to a coin that refuses to know who you are" | Kept, begins with "a paper that nobody noticed" |
| | Buttons to the timeline and to the quotes | Kept, as pictures at the end |
| 01 | "Before there was a price. Before there were exchanges. There was an idea …" | Left out. The first price is on the Timeline, 5 October 2009 |
| | 31 October 2008, a paper of nine pages on a mailing list, hardly anybody notices, the banks are falling | Kept, stone 1 |
| | "On Halloween night", "the worst financial crisis since the Great Depression" | Left out |
| | The paper's title, "Bitcoin: A Peer-to-Peer Electronic Cash System" | Left out. The link "The nine pages" opens it |
| | 3 January 2009, the first block with a headline of The Times | Kept, stone 2 |
| | The hour of it, 18:15 UTC | Left out |
| | The headline in full | Elsewhere: Quotes, 3 January 2009, with the note that these are not Satoshi's own words |
| | "A timestamp. A manifesto. Proof that Bitcoin was born not from greed, but from disgust at a system that privatized profits and socialized losses" | Left out, a reading and no fact |
| | 12 January 2009, Hal Finney receives 10 BTC | Kept, stone 2. Block 170: Timeline |
| | Finney "had worked on PGP, tweets simply: Running bitcoin." | Left out |
| | 22 May 2010, 10,000 BTC for two pizzas | Elsewhere: Timeline |
| | They were Papa John's, "the first real-world Bitcoin transaction", Bitcoin Pizza Day every year and why it is kept | Left out |
| | 12 December 2010, the last public message, then silence | Kept, stone 4 |
| | "No farewell" | Wrong: the last emails came in April 2011. Now "a few emails", with the link to one of 23 April 2011 |
| | "roughly 1 million unmoved BTC" | Wrong as "unmoved": almost none has ever moved. The figure, about 1.1 million, stands behind the link "The coins" |
| | "a protocol that would change the world" | A view |
| | Pull quote on the central bank and the banks, 11 February 2009 | Elsewhere: Quotes, two of its cards of that day |
| 02 | Satoshi knew that the privacy was incomplete and thought about it on the forum in August 2010 | Kept, stone 3 |
| | Thread #174 "Not a suggestion", 10 to 13 August 2010 | Elsewhere: Timeline, 13 August 2010, and Quotes. Its number is left out |
| | "A user named Red raised concerns about Bitcoin's completely public transaction history", "one of the most overlooked conversations in cryptocurrency history" | Left out, the second is a view |
| | Satoshi described "the exact primitives that would become Monero's core privacy layer" | Wrong: he thought aloud and found no way to build it in, as stone 3 says. What Monero does of it stands in the notes on Quotes |
| | Pull quote on group signatures | Elsewhere: Quotes, 13 August 2010, word for word |
| | Pull quote on key blinding | Its first half is elsewhere: Quotes, 13 August 2010, word for word. Its second half is wrong as a quote: "others could not tell the blinded public keys belong to the owner of the original" is in no letter. The letter has "Others could not tell if a blinded key is related to the root key" |
| | "who would finish the work?" | Kept in sense, stone 5: somebody "publishes the missing part" |
| 03 | "Through careful consensus it has evolved, though privacy remains its Achilles heel" | A view |
| | SegWit, August 2017: signatures apart from the data, more room, the way to Lightning, and a quarrel that made Bitcoin Cash | Left out. Lightning alone is elsewhere: Monero and Bitcoin |
| | Taproot, 14 November 2021: complicated payments look like simple ones, and sender, receiver and amount stay visible | Elsewhere: Timeline |
| | Its block 709,632, Schnorr signatures, MAST, Tapscript | Left out |
| | "2024 – 2025 … deadlocked. BIP-324, OP_CAT, covenant proposals — all debated" | Wrong for BIP-324: the release notes of Bitcoin Core have it in 26.0, and on by default in 27.0. The rest is left out |
| | "privacy-by-default remains politically impossible. Too many stakeholders benefit" | Left out, a view without a source |
| 04 | Nicolas van Saberhagen and CryptoNote, October 2013: rings and addresses that are used once | Kept, stone 5 |
| | The paper "opening with: Privacy and anonymity are the most important aspects of electronic cash" | Wrong: that is the first sentence of its section 2.1. Left out |
| | It calls "Bitcoin's traceability a critical flaw" | Wrong: the paper's "critical flaws" are those that a network cannot repair quickly. Left out |
| | Nobody knows who van Saberhagen is | Elsewhere: Origin |
| | 18 April 2014, the first fair start of such a coin, and within days its users take it over from `thankful_for_today` | Kept, stone 6 |
| | Seven people go on without him, and BitMonero becomes Monero | Elsewhere: Origin. The new name: Timeline, too |
| | Monero is Esperanto for "coin" | Left out |
| | "January 2017: Ring Confidential Transactions make hiding amounts mandatory" | Wrong: possible since January 2017, the rule since September. Stone 7 says both |
| | "the first cryptocurrency where sender, receiver, and amount are all hidden by default" | Left out, no source for "the first" |
| | Bulletproofs, October 2018, payments about 80% smaller | Kept, stone 8. "cheaper": Timeline, "and so does its fee". "faster": left out |
| | FCMP++: from rings of 16 to the whole chain, no date yet | Kept, stone 10, with the live start |
| | "beyond probabilistic privacy toward provable untraceability" | Left out. What it does is elsewhere: Protocols, FCMP++ |
| | "150M+ outputs" | Elsewhere: Protocols, FCMP++, live |
| | The beta stressnet of May 2026 | Elsewhere: Timeline, 6 May 2026 |
| | Cuprate | Elsewhere: Protocols, Cuprate |
| 05 | Ring signatures, one-time addresses, hidden amounts and Dandelion++, one card each | Elsewhere: Technology, "One tool for each question" |
| | The words "Pedersen commitments" and "private view key" | Left out there, the thing itself is said |
| | "One currency that cannot be traced" | Elsewhere: Bottom line, "Not by reading the chain", with the ways that do work |
| | "Every single Monero transaction is private — by design, by default" | Elsewhere: Overview, "private for everyone, not only for those who ask". Wrong for the early years: cover is the rule since March 2016, hidden amounts since September 2017 (Timeline) |
| 06 | "Same ethos. Different implementations. One chose transparency. One chose privacy." | Elsewhere: Monero and Bitcoin, "One shows everything. The other proves everything and shows nothing." |
| | First block of each, supply of each (21 million, 0.6 a block without end) | Elsewhere: Monero and Bitcoin. "first cryptocurrency": left out. "community fork": elsewhere, Origin |
| | "last coin ~2140", "deflationary" | Left out |
| | Who can read a payment, coins that can be refused for their past | Elsewhere: Monero and Bitcoin, and Overview |
| | Mining: special machines against any processor | Elsewhere: Monero and Bitcoin. The name SHA-256 is left out |
| | How the supply is checked | Elsewhere: Monero and Bitcoin |
| | "ETF-approved, listed globally" against "Delisted, structurally non-compliant by design" | Elsewhere: Monero and Bitcoin ("Every exchange, many banks and some funds have it"), and Legality. "Delisted" as such is wrong: Markets lists where it trades |
| | The privacy spectrum with two marks, "There is no middle ground" | Left out: marks without a measure, and a view |
| 07 | "73+ exchange delistings since 2018" | Wrong: 73 is the count of the year 2025, by reports that TRM Labs cites. Elsewhere: Thesis, Markets, Market thesis |
| | "$625K IRS bounty — still unfilled" | Wrong: two companies got the contract. Elsewhere: Timeline, 30 September 2020, and Attacks |
| | "$22M Chainalysis contract — still failed" | No source |
| | "0 verified successful traces" | Elsewhere: Attacks, as far as it can be known: "No one has shown in public how to read a payment of today from the chain alone" |
| | "100% of transactions private by default" | Elsewhere: Overview, see 05 |
| | "6+ countries with trading bans" | Elsewhere: Legality, twenty-one places one by one |
| | "10+ years running, zero proven exploits" | Wrong: a forged block split the chain in September 2014 (Timeline), and Attacks lists the others. The years: Timeline, live in days |
| | "3 privacy layers: RingCT, Stealth, Dandelion++" | Elsewhere: Technology. Wrong as a count, the same page named four |
| | "Delisted. Targeted by governments. Hunted by intelligence agencies … because Monero works" | A view |
| | "Chain-analysis firms built a billion-dollar industry on it" | Left out, the figure has no source. That it is a business: Timeline, 2014 |
| | "There is no transparent mode" | Elsewhere: Overview, "private for everyone, not only for those who ask" |
| | "The modern financial system runs on one assumption: every transaction can be watched", "This is why regulators treat it differently", "It's not about crime. It's about control" | A view. What it rests on is elsewhere, with sources: Thesis and Legality |
| 08 | The whole chapter on Wagyu: fees of 3 to 4% in truth, "$300K+" sold each day, four advantages of one company | Left out. No source for any figure, and V7 recommends no company |
| 09 | "Not your keys, not your coins" | Left out as a saying. "Write its secret words on paper and tell nobody" is on the page |
| | Bitcoin wallets: Coldcard, Trezor, Ledger, Keystone, Sparrow, Electrum, Bitcoin Core, and CoinJoin with Wasabi or JoinMarket | Left out |
| | Monero wallets: GUI, Feather, Cake Wallet, Monerujo | Kept, with the link to the official list |
| | Monero CLI, monero.com, Cupcake, and that Feather has Tor built in | Left out |
| | "Privacy is default. No mixing required" | Elsewhere: Overview |
| | Haveno, atomic swaps | Elsewhere: Markets, "Get a little" leads there |
| | Wagyu once more, "Exchange-level pricing, no KYC" | Left out, as in 08 |
| | LocalMonero, closed in 2024, "alternatives emerging" | Elsewhere: Timeline, 7 November 2024. The ways that there are: Markets |
| 10 | "Your Financial Privacy Is Not Negotiable", "Satoshi created Bitcoin to free money from institutional control … Monero finished what Satoshi started" | Left out, views |
| | "The question isn't whether you need privacy today. It's whether you'll still have the option tomorrow." | Left out |
| | Button to the bottom line | Left out, the page is in the menu under Monero |

#### Timeline, its head and 49 events

Head: "From Satoshi's genesis block to the regulatory storm — every pivotal moment in the evolution of financial privacy" is left out. "49 events, 18 years, 5 eras" is fifty events, a live number of years, and five eras with other names. The four kinds stay (Crossover is `Both`, Regulatory is `Rules`), and the old filter dimmed what the new one hides. Ten of the fifty are new and have no line here: `You are here`, `A forged block`, `No payment without cover`, `Japan`, `South Korea`, `Taproot`, `The donations are stolen`, `Kraken in Europe`, `LocalMonero closes`, `Eighteen blocks rewritten`.

| Old day and title | Now | Of its words, not kept, or changed |
|---|---|---|
| Oct 31, 2008 · Bitcoin Whitepaper Published | Same day | The title of the paper: see chapter 01 above. Section 10 on the limits of addresses and a new key for each payment: left out |
| Jan 3, 2009 · Genesis Block Mined | Same day | "a philosophical statement": a view. "50 BTC permanently unspendable": left out |
| Jan 12, 2009 · First Bitcoin Transaction | Same day | "cryptographer": left out |
| Oct 5, 2009 · First BTC Price Established | Same day, as 1,309 bitcoins for a dollar | "$0.00076" is the same figure turned round |
| May 22, 2010 · Bitcoin Pizza Day | Same day | "first commercial transaction", "becomes a medium of exchange": left out |
| Jul 7–8, 2010 · Satoshi's Anonymity Thread (#82) | 25 Nov 2009, `How anonymous is it?` | The thread and its days are real, by the archive's own data: left out. "Satoshi acknowledges the limitations": wrong, his one post there is about a network cut in two. What he did answer is told from 25 Nov 2009 |
| Aug 10–13, 2010 · The 'Not a Suggestion' Thread (#174) | 13 Aug 2010 | "hiding amounts": elsewhere, Quotes, 11 Aug 2010, "It doesn't know what transactions or amounts they belong to". "the exact features that became Monero's core": wrong, see chapter 02 above |
| Aug 15, 2010 · Value Overflow Bug | Same day | "demonstrating both vulnerability and rapid response": a view |
| Dec 5, 2010 · Satoshi's Last Public Post | Wrong, it is two posts: `The hornet's nest` on 11 Dec 2010 and `The last public post` on 12 Dec 2010 | That he found the open ledger unfit for WikiLeaks: wrong, he feared the attention |
| Dec 12, 2010 · Satoshi's Last Known Activity | Same day, `The last public post` | "~1.1M BTC remains untouched": wrong, see chapter 01 above |
| Apr 23, 2011 · Satoshi's Final Email | Same day | Gavin's name: left out |
| June 2011 · WikiLeaks Accepts Bitcoin | 14 June 2011 | "validating censorship resistance": a view |
| Jul 4, 2012 · Bytecoin Launches | Wrong: 12 March 2014. 2012 is what it says of itself | "~80% premined" is 82 of 100. "The first CryptoNote coin", with rings and one-time addresses: left out. "motivating a fair-launch alternative": elsewhere, Origin |
| Dec 12, 2012 · CryptoNote v1 Whitepaper | Same day | Rings and one-time addresses stand at version 2.0. "criticizes Bitcoin's transparent ledger": left out |
| Feb 2013 · Bitcoin Hits $1,000 | Wrong: 28 Nov 2013, on the average of the exchanges | "drawing investors and regulators": left out |
| March 2013 · CryptoNote v2 Whitepaper | Wrong: 17 Oct 2013 | "formalizes unlinkability and untraceability": left out |
| Oct 2013 · Silk Road Shut Down | 2 Oct 2013 | "FBI seizes 144,000 BTC": left out. "The investigation relied heavily on Bitcoin's transparent blockchain": no source, the press release does not say so. "pseudonymous, not anonymous": elsewhere in sense, 25 Nov 2009 |
| 2013 – 2014 · Chain Analysis Firms Founded | 2014, `Tracing becomes a business` | Elliptic (2013) and "dozens of agencies": left out. "a surveillance tool": a view |
| Feb 2014 · Mt. Gox Collapse | 28 Feb 2014 | "Accelerates self-custody": left out |
| Apr 18, 2014 · Monero (BitMonero) Launched | Same day | "A community fork of Bytecoin without the premine": elsewhere, Origin, "They take the open code with them … with nothing mined in advance". "Ring signatures and stealth addresses from day one": left out. "privacy mandatory and default": wrong for the first years, cover is the rule since 22 March 2016 |
| Sept 2014 · Monero Community Takeover | Wrong: 23 April 2014 | "decentralized, community-driven": elsewhere, Origin, who decides |
| Jan 10, 2017 · RingCT Activated | Wrong: 5 Jan 2017 | "Pedersen commitments": left out, see chapter 05 above. "Completes the trifecta": from September on, and the page says so |
| May 2017 · WannaCry Ransomware | 12 May 2017 | "a real-world consequence of Bitcoin's traceability": a view |
| March 2018 · Bulletproofs Implemented | Wrong: 18 Oct 2018 | "Privacy and scalability prove compatible": a view |
| Sept 2018 · Sub-address System | Left out | "Unlimited unique receiving addresses from one wallet": on no page of V7. Wrong month, too: they came with version 0.12 on 29 March 2018 (getmonero.org) |
| Nov 2019 · RandomX Activated | 30 Nov 2019 | "preserving decentralization": a view |
| Jul 2020 · CipherTrace Claims Partial Tracing | 31 Aug 2020 | The contract with the DHS: left out |
| Sept 2020 · IRS Offers $625K Bounty | 30 Sept 2020 | "22 companies apply", the two names: left out. "validates Monero's privacy": a view. "effectively unclaimed": wrong, two companies were hired |
| Oct 2020 · CLSAG Signatures | 17 Oct 2020 | "25% smaller, ~20% faster" and the name MLSAG: left out, now "smaller and faster to check" |
| Nov 2020 · Chainalysis Wins IRS Contract | The same event as 30 Sept 2020 | "$22M": no source. The leaked training: elsewhere, Attacks |
| Apr 2021 · Coinbase Refuses to List XMR | Left out | No source. "A turning point": a view |
| 2021 – 2022 · Exchange Delisting Wave (Bittrex, Huobi) | Left out | No source, also for "the shift toward DEXs and P2P". Single exchanges with their day: Timeline, Legality, Markets |
| Aug 2022 · Tail Emission Begins | Wrong: 9 June 2022 | "Unlike Bitcoin's": elsewhere, Monero and Bitcoin |
| Dec 2022 · EU MiCA Regulation Passed | Wrong: in force since 29 June 2023 | What it means for exchanges: elsewhere, Legality |
| Jul 2023 · View Tags Implemented | Wrong: 13 Aug 2022, with `A ring of 16` | "~40% faster sync", "no privacy trade-off": left out, now 255 of 256 outputs skipped |
| Jan 2024 · EU Bans Anonymous Crypto >€1000 | Left out | Wrong as a day: the rule for companies holds from 10 July 2027. Elsewhere: Legality, Market thesis. The limit of €1,000 has no source |
| May 2024 · Binance Delists Monero | Wrong: 20 Feb 2024 | "independence from CEXes demonstrated": a view |
| June 2024 · Dubai DFSA Bans Privacy Tokens | Wrong: the ban is of 1 Nov 2022, and 12 Jan 2026 widened it | "Dubai's crypto-friendly stance", "a growing global regulatory consensus": views |
| Nov 2024 · Zcash Governance Crisis | Left out | No source. "the most reliable privacy cryptocurrency": a view |
| Jan 2025 · XMR Hits ~$800 ATH | Wrong: 14 Jan 2026, $797.73 | "Surging demand despite delistings": a view. "73 delistings correlate with a +195% price increase": no source |
| 2024 – 2025 · 73 Exchanges Delist XMR | Left out here | Elsewhere: Thesis, Markets, as the count of 2025, and Thesis, "people kept using it". "P2P, atomic swaps and DEXs absorb volume": no source. "No company to sue, no CEO to arrest": elsewhere in sense, Origin, "There is no company" |
| Mar–Apr 2024 · FCMP++ Proposal Published | 27 April 2024, `FCMP++ is explained` | kayabaNerve (Luke Parker) as its author: left out |
| Oct 3, 2025 · FCMP++ Alpha Stressnet Launches | Same day | Block 2,847,330, versions 1 to 1.6 and what each brought ("CARROT addressing, RAM optimizations, and a 5× proof speedup"), the audit by Veridise: left out. Carrot: elsewhere, Protocols, Carrot. What was audited: elsewhere, Protocols, FCMP++ |
| Jan 2026 · EU DAC8 Directive Activates | 1 Jan 2026 | "the most comprehensive surveillance framework yet": left out, a view |
| 2026 · CLARITY Act & GENIUS Act | Wrong for CLARITY: it failed on 15 Sept 2026 | GENIUS and the form 1099-DA: elsewhere, Thesis. "a comprehensive surveillance framework — and driving demand for privacy alternatives": a view |
| May 6, 2026 · FCMP++ Beta Stressnet Launches | Same day | "Final scaling parameters", and which wallets were tried on it: left out |
| 2026 · Cuprate Rust Node | Left out here | A second node, written apart and in Rust: elsewhere, Protocols, Cuprate. That one bug then cannot stop all nodes, and that Rust's memory safety leaves less to attack: left out |
| 2026 · Seraphis & Jamtis in Beta | Left out here | Wrong: Seraphis is no longer on its way, two parts of it live on. Elsewhere: Protocols, Seraphis and Jamtis, with its levels of access. "forward secrecy": left out |
| No date set · FCMP++ Mainnet Hard Fork | `Next`, live | "150M+" and why it needs new addresses: elsewhere, Protocols, FCMP++ |

#### Quotes, 31 of the old page

The new page shows the words that carry a quote, and its link opens the whole letter. So the rest of each sentence is one click away, as far as it was Satoshi's. In four of the old quotes a part was not, and their rows say so (compared with the 582 posts and emails in the archive's own data). The six groups and the mark `★ KEY` are four drawers now. Kept with the same day: 17. Kept with another day, or a more exact one: 11. Out: 3.

The head: "Complete archive" is wrong, the archive has 581 messages until 13 December 2010, as the page says now. "weighted toward the privacy discussions that predicted Monero's core design" is left out, a view.

| The old quote begins | Old day | Now |
|---|---|---|
| What we need is a way to generate additional blinded variations | August 11, 2010 | Wrong day: 13 Aug 2010. Wrong words after the first sentence: "The blinded variations would have the same properties as a public key and could be used to receive payments. Others could not tell the blinded public keys belong to the owner of the original public key" is in no letter |
| With group signatures, it is possible for something to be signed | August 11, 2010 | Wrong day: 13 Aug 2010 |
| The network would track a bunch of independent outpoints | August 11, 2010 | Same day. Its last sentence is wrong: "A private key could have a counter so you can derive any number of random variations of the public key" is in no letter |
| It's hard to think of how to apply zero-knowledge-proofs | August 10, 2010 | Wrong day: 11 Aug 2010. Its end was changed: the letter has "which seems to require knowing about all and checking that the something isn't included" |
| If we have to hide transaction amounts | August 13, 2010 | Out: in no archive |
| For privacy, it's best to use new addresses | July 8, 2010 | Out: in no archive. What he did write stands in his letter of 25 Nov 2009: "For greater privacy, it's best to use bitcoin addresses only once" |
| The possibility of a pseudo-anonymous currency | July 8, 2010 | Out: in no archive |
| The root problem with conventional currency | February 11, 2009 | Same |
| With e-currency based on cryptographic proof | February 11, 2009 | Same |
| A lot of people automatically dismiss e-currency | February 11, 2009 | Wrong day: 15 Feb 2009 |
| If you don't believe me or don't get it | July 29, 2010 | Same |
| It's very attractive to the libertarian viewpoint | November 2008, "Email to Hal Finney" | 14 Nov 2008, on the mailing list |
| I am not Dorian Nakamoto. | March 7, 2014, "after 5 years of silence" | Same day, with the note that it came after five years and that nobody knows who wrote it |
| The Times 03/Jan/2009 Chancellor on brink | January 3, 2009 | Same day, with the note that it is a headline |
| We have proposed a system for electronic transactions | October 31, 2008 | Same |
| The nature of Bitcoin is such that once version 0.1 was released | June 17, 2010 | Same |
| As long as a majority of CPU power is controlled by nodes | October 31, 2008 | Same |
| The Bitcoin network might actually reduce spam | November 14, 2008 | Wrong day: 3 Nov 2008 |
| SHA-256 is very strong | June 14, 2010 | Same day. Its second sentence was changed: the letter has "It's not like the incremental step from MD5 to SHA1" |
| I'm sure that in 20 years | February 14, 2010 | Same |
| Banks must be trusted to hold our money | February 11, 2009 | Same |
| Lost coins only make everyone else's coins worth slightly more | June 21, 2010 | Same |
| In a few decades when the reward gets too small | February 14, 2010 | Same |
| The price of any commodity tends to gravitate | February 21, 2010 | Same |
| It might make sense just to get some in case it catches on | January 17, 2009 | Wrong day: 16 Jan 2009 |
| The software is not at all resistant to DoS attack | December 5, 2010 | Wrong day: 12 Dec 2010, the last post |
| Imagine someone stole something from you | August 2010 | 11 Aug 2010 |
| WikiLeaks has kicked the hornet's nest | December 5, 2010, "Final Public Post" | Wrong day and not the last: 11 Dec 2010 |
| I've moved on to other things. | April 23, 2011 | Same |
| It would have been nice to get this attention | December 5, 2010 | Wrong day: 11 Dec 2010 |
| I make this appeal to WikiLeaks | December 5, 2010 | Same |

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
