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

## 8 · FEEDBACK (L2 to L3, read first)

None is open for this one. The answers to earlier reports stand in -54.
