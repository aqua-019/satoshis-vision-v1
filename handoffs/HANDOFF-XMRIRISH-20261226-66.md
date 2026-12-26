---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261226-66
branch: claude/optimistic-fermat-nhsexz
base: v7
status: in_progress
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

- [ ] `verify-stage` is green for `bitcoin`, `thesis7`, `bottom`, and with scripts blocked every word and every table of the pages is there, at 390 and 1,440 px.
- [ ] A test answer with other values changes every live figure, and a silent feed leaves an em-dash and no wrong sentence. Fails when: one figure keeps the mockup's value.
- [ ] Every fixed fact has a link, and a day or at least a year, and the gate counts them. Fails when: one has none.
- [ ] Every one of the 28 old sources is used again or named in section 7 with the reason.
- [ ] The curve of what miners are paid is right at five years for both coins against a calculation by hand.
- [ ] Each step back shows sixteen times as many lights as the one before, counted in the scene.
- [ ] Both sides of the comparison have the same number of lines, and none of them claims what its source does not say.
- [ ] Every control works with the keyboard alone and by touch alone, and what it changes is read out. With reduced motion every state can still be reached.
- [ ] The list of D stands in section 7, and L2 can tick it off without opening the old pages.
- [ ] `git diff --name-only origin/v7...HEAD`, after the last merge, names nothing outside YOURS.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/monero/comparison`, `/monero/thesis` with each of the seven, `/monero/bottomline` with each of the four steps, at 1,760, 1,440 and 390 px, with the steps in section 7.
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

Then, with the built site served as `verify-site.mjs` says, these one after the other: `verify-stage`, `verify-thesis`, `verify-p-bitcoin`, `verify-p-bottom`, `verify-nojs`, `verify-hydrate`, `verify-origins`, `verify-cls`, `verify-contrast`, `verify-mobile`. The others are left to CI.

## 7 · REPORT

STATUS: in progress. Base commit `2903663f`, the head of the branch of -54 on 26 Dec 2026.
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
