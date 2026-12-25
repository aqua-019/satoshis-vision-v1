---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261225-47
branch: claude/magical-thompson-5mwk8y
base: v7
status: in_progress
archived: false
mode: normal
outcome: "`/future` opens with the new Updates page: what is known about the upgrade, how it came to that, what is decided and what would change, each fact with its source, in the static HTML and then current from the site's own server, and no page names a month for the fork."
written_by: cowork
owner: claude-code
---

# HANDOFF — U-1 · the Updates page, first half, and its facts

Base: `origin/v7` at `b85b680` (`b85b680e6cfe11e8badce679fba05eb7308bd9ce`, the #276 merge). `git fetch origin`; if it is anything else, STOP and tell Aqua. Put the session's assigned branch on it, and write this file to `handoffs/HANDOFF-XMRIRISH-20261225-47.md` first. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, until V7 is released. Another session works on `main` at the same time, under `api/` only.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **Whoever opens `/future` knows in a minute where the upgrade stands,** and can follow each fact to its source.
- **The page is whole without a script and without an answer from the server.** Then it says as of when.
- **Nobody is told a month for the fork.** Nobody has set one.

The second half is U-2, handoff -48: the curves, the work with its people, who is ready, what is funded, the live wire, what happens next, and the menu.

## 2 · CONTEXT

Decided by Aqua: `docs/v7-mockups/updates.html` is final. The page keeps the address `/future`. The roadmap rail and the Outlook stay under it, with one row of links; the other old cards go. FCMP++ reads "no date set" (R-10). On 25 Dec he approved the folding of facts described in C.6. A phone layout stays with 7.1.

- **The facts** are `data/updates.json` in the public repository `aqua-019/irishupdates`, at commit `b01f35e46792926103f2bb88a18fa5bf8e2dd953`: 79,055 bytes, 20,038 gzipped. Its `README.md` says what each key holds, and `SHAPE` in `scripts/check-core.mjs` gives the shape. A daily task rewrites it. The mockup's own `DATA` is of 12 Dec and only shows the look.
- **The server's side** is handoff -46, in work on `main`: `/api/feeds?src=upgrade` gives `{ source, status, facts, file, github, news }`. `status` is `live` or `unavailable`, `facts` is that file, checked. `v7` does not have it yet and answers 400. The page takes that as unavailable. L2 brings it over with -48.
- **`main` to `v7`.** L2 tried the merge of `568163b` on a copy: 13 paths, no conflict, and typecheck, build, `verify:static`, `verify:bundle` and the 18 API gates are green on it.
- **The mempool page is the pattern** for a page of its own style: one chunk and one stylesheet under one root class, linked in the head of its own static file by `scripts/prerender.mjs`, which now expects exactly one such page.
- **The mockup,** measured at 1,440 px: the wrap is 1,360 px wide at most with 16 px at its sides; the hero has two columns, 1.05 to 1; `Where it stands` is 208 px high, the dates 852 px. From 1,180 px on, the sections below stand 924 px wide beside a 372 px column, which is the live wire's.
- **Fonts.** The site has one italic of Newsreader, weight 400. The mockup asks for 500.
- **What leans on the old page:** `verify-future`, whose 18 parts are mostly about the old cards; `verify-discrete` (part 5), `verify-motion` (the card that grows into its window), `verify-hydrate`, `verify-nojs`, `verify-nav`, `verify-shell`, `verify-pageshell`, `verify-feedcache`, `verify-perf`, `verify-protocol`, `verify-tor`, `verify-bundle` (115,250 bytes for `/future`). `EcoPopup`, `V6Modal`, `ProtocolDetail` and `repoPulse` serve other pages too.
- **`verify-future` part 18 demands a month:** it reads `Mar 2027` from the FCMP++ entry of `future/data.ts` and wants it on three surfaces at least.
- **Texts that today's facts contradict,** beside the months: `future/data.ts` says that FCMP++ comes without new addresses, that Carrot rides the same fork and is merging for it, and that Jamtis ships with v18. The rail says `FCMP++ + Carrot` for v17 and `Seraphis + Jamtis` for v18.

## 3 · SCOPE

**IN**

**A. First, by itself.**

1. `git merge --no-ff 568163b668385daec221639af7fdd9bb8ca67593`. `SITE_PR` and LOG are taken as `main` has them.
2. `locksOf` in `app/src/moneromempool/track.ts` takes any whole number above 0 as a lock, also past 2^53. The server names those now. The case `2 ** 64` in `verify-mm-model.mjs` moves from the refused ones to the taken ones.

**B. The facts on the page.**

1. The file of the commit above lies in the repo as it is, as the **snapshot**, with its commit named. It is a chunk of its own that only this page loads. The static HTML and the first render come from it.
2. Once the page stands, it asks `/api/feeds?src=upgrade` once, and again every 15 minutes while it is in view. A `live` answer whose `facts.checkedAt` is newer than what stands replaces all of it at once. Anything else changes nothing.
3. The page says `Last check` with day and time in UTC. When that is over 36 hours old it says so, in the mockup's words. `Late` is worked out in the browser and is not in the static HTML.
4. Text from the facts is only ever text. A link is one only when it begins with `https://`, and opens in a new tab with `noopener noreferrer`.

**C. The page,** in the mockup's look and order. All type is 12 px or larger.

1. **The strip** with the page's sections and the late mark. It names only sections that are there. The site's own bar and menu stay as on every page.
2. **The top:** headline, `Fork date` with `fork.label` and one line, the four captions, and the moving model with its four stages, its bar against the 128-bit line, `Pause` and `What is the moving dot?`. The bar's figures come from `strength`. The mark `MODEL` and its sentence stay. The model's labels are HTML and not text on a canvas. It stands still under reduced motion, in a hidden tab and out of view. A sentence under the model that can become untrue, such as that the curves are not audited yet, is left out.
3. **Where it stands:** the five stages. A stage links to its section once that section exists.
4. **Dates:** the line of targets and their list, the poll, the guesses at the earliest activation. The line begins with the month of its first entry or today's, whichever is earlier, and ends a month after its last. A target someone voiced is drawn as in the mockup and never called a date. `fork.points` stand under this section's heading.
5. **How it got here** and **Decided, leaning, open.** Each column of decisions shows four; the rest folds.
6. **What would change:** eleven cards, each with its drawing, its state, one line, and its facts as a list. Up to three show, and `Show all <n>` folds the rest open, 44 px high, 12 px mono, full width of the card. The mockup's paragraph in that place goes. The drawings follow the ids: `ring`, `curves` (`bits`), `turnstile` (`gate`), `addresses` (`fork4`), `seeds` (`seed`), `fees` (`fee`), `headers` (`header`), `relay`, `blocks` (`diff`), `audits` (`audit`), `postquantum` (`pq`). Two change: the audits' drawing shows phases 1 to 3 done, curves and Jamtis needed; the post-quantum one shows two steps, the fork and a fully post-quantum protocol.
7. **Sources:** the numbered chips at the facts, and the list at the end with the way back.

Folds are `<details>`, so they work without a script. The column of the live wire comes with U-2. Until then the sections take the whole width. The italic is the one the site has; no new font.

**D. Under it.** One row of links to the five protocol pages and the Superstress hub, then the rail, then the Outlook with its address `#outlook`. What only the old page used goes: its header, its three bands, the stressnet band, the news card, the automation card and their windows, styles and exports. The link to the stressnet card in `protocols/stressnet.tsx` goes to the hub.

**E. No month for the fork,** on any page. `no date set` stands in place of `Mar 2027`, `March 2027`, `2027 · fork v18`, `2027+` and the like for FCMP++, Carrot, Seraphis and Jamtis: `protocols/fcmp.tsx` (3), `protocols/carrot.tsx` (2), `protocols/seraphis.tsx` (3), `MarketsThesisTab.tsx`, `AttacksTab.tsx`, `TechTab.tsx`, `Journey.tsx`, `future/data.ts` (5). A sentence that leans on "the working plan" loses that half. Then the texts of section 2 that the facts contradict:

- FCMP++, on addresses: `It needs new addresses: the curves it is moving to don't fit today's.`
- Carrot, on the fork: `Carrot was to ride the same fork. On the new curves its subaddresses don't work, and the developers lean to Jamtis in its place.` Its state is `BETA · unlikely on the new curves`.
- Jamtis, in place of `ships with v18`: `no date set · leaning for the next fork`.
- The rail: v17 is `FCMP++ on larger curves, new addresses`, v18 is `Only the new transactions`, both `no date set`. The last stop is `Later`, `Post-quantum Monero`, `research`.

Dates of laws and past events stay.

**F. Notes.** `docs/v7-mockups/README.md` gets two lines: the Tree's address is `/future/tree`; the folds of C.6 were approved on 25 Dec.

**OUT:** all of U-2 · the menu (`nav/ia.ts`) · the Tree, the Boot and Home · a phone layout beyond what the mockup does by itself · X · any file under `api/` but by the merge · the wording of the facts.

**CITES:** R-01, R-02, R-03, R-04, R-07, R-08, R-10, R-11.

**PINS:** the browser asks only this site · no figure or fact of the page is typed into its code, but the model's own field · the mockup's `DATA` is nowhere in the build · each fact on the page stands in the file, word for word · the Outlook's content stays.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge the pull request. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- `v7` takes no stamp: after the draft, section 7 only, no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**Keep it short.** One writing worker is enough.

- Work in this order, with a commit for each: A, B, C.1 to C.3, C.4 with C.5, C.6 with C.7, D, E with F.
- One planted fault for each new assertion, in one browser.
- Two rounds of review at most. What is Low after the second goes into `NOTES:`.
- Run the page's browser gate in Chromium 148, CI's version, before the first push, with `CHROME_PATH`.
- A gate waits for a state of the page and not for a time.

**For this change.**

- Look at the mockup in a browser beside your page, at 1,440 and 1,760 px, before you call a section done. Port the look, not its code.
- One script and one stylesheet for the page, every rule under its one root class, beside the snapshot's chunk. No new dependency.
- The limit of `/future` is set to what is measured plus 2,000 bytes, at most 165,000. No other limit goes up.
- No check is weakened to get past the change. One that goes has lost its subject, and section 7 names that subject. `verify-future` becomes the gate of the new page.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, or the mockup and the facts cannot be brought together, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [x] After A alone, before anything else changed, the section 6 commands exit 0. A block with a lock of `2 ** 64` names it, and the block's other locks beside it.
  - On `aba0648`: every command of section 6 exits 0 (typecheck, build, static, bundle 42 passed, 18 API gates, the ten browser gates). In Chromium 148 on `/live/mempool` at 1,440, 768 and 390 px a block with a lock of `2 ** 64` is named `for good`, with the block's other locks beside it.
- [ ] `dist/future/index.html` holds the headline, `No date set`, all 14 steps, 31 decisions, 11 cards with their 76 facts and every source, with its style linked. With scripts blocked it can be read and every fold opens, at 390 and 1,440 px. Fails when: one fact of the snapshot's `story`, `decisions`, `changes`, `targets` or `fork` is missing.
- [ ] It is hydrated with no recoverable error at 390, 768, 1,440 and 1,760 px, and no other page's HTML links its stylesheet or loads the snapshot.
- [ ] A newer `live` answer replaces the headline, a decision, a card's fact and `Last check` together. An older one, `unavailable`, a 400, a 500, a timeout and broken JSON each change nothing and show no error. Fails when: two versions stand on the page at once.
- [ ] With such a newer answer the layout-shift score from the start until 8 s after is at most 0.01 at 768, 1,440 and 1,760 px, and an opened fold stays open.
- [ ] A fact with `<b>`, an answer with a `javascript:` or `http:` link, and a name that is a key of `Object.prototype` do no harm: text stays text, and such a link is no link.
- [ ] The late mark comes at 36 hours by the test's clock and not before, and is not in the static HTML.
- [ ] The model moves by itself, stops at `Pause`, in a hidden tab, out of view and under reduced motion, and each of its four stages can be picked by keyboard. It has the word `MODEL`, and its labels can be selected as text.
- [ ] No text on the page is under 12 px, nothing scrolls sideways at 1,180, 1,440 and 1,760 px, and each chip leads to its source and back.
- [ ] The row of links, the rail and the Outlook stand under the page, `/future#outlook`, `/future/outlook` and `/monero/future` land where they did, and a search for the names of the old cards finds nothing.
- [ ] No page and no static file says a month, a quarter or a year for FCMP++, Carrot, Seraphis or Jamtis to come, but where the Updates page's own facts tell what somebody said. `verify-future` holds that, with the old text of each place as its control. Fails when: one of the 17 places of E is put back.
- [ ] `verify-vitals` measures `/future` as well: the largest paint at 3,000 ms at most and 400 ms of blocking on that gate's slow phone, with the other ceilings as they are. Nothing else in the build grew but by the merge.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7, and each that went is named with its subject. The section 6 commands exit 0.
- [ ] The `verify` skill was run on `/future`, `/future#outlook`, `/future/protocol?p=fcmp`, `/operate/peers`, `/operate/superstress` and Home, at 1,760, 1,440 and 390 px, with the steps in section 7.
- [ ] `design-reviewer` compared each section with the mockup at 1,440 and 1,760 px. `director-quality` re-judged the facts against the file, the swap, the deletion and the words of E. Both in a fresh context. No finding of Medium or higher is left.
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

Then, with the built site served as `verify-future.mjs` says, these one after the other: `verify-future`, `verify-hydrate`, `verify-nojs`, `verify-cls`, `verify-discrete`, `verify-motion`, `verify-nav`, `verify-protocol`, `verify-peers`, `verify-superstress`. The others are left to CI.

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

Also give: the base commit · what was measured for the first load of `/future`, before and after, by chunk · each assertion that went, with its subject · where the page differs from the mockup, and why · what U-2 can build on: the names of the page's parts, of the chip and of the store of the facts.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -44 (#276)

- **VERIFY.** Merged on 25 Dec as `b85b680`, and MATCHES its section 7. L2 opened 11 kinds of address on the preview: each shows the new page, taken over with no recoverable error. With live data the layout-shift score at rest is at most 0.002 at five widths. 16 other pages and the page for a missing address were compared before and after: only the Terms changed. No style that is used is missing.
- **ANSWERS to its notes.** The passages of `CLAUDE.md` that are out of date are a matter for the stack, not for this handoff. The date of the Terms is set on the day V7 is released. The jump of a link to a block that is not mined yet stays with 7.1.
- **FOLDS.** None.
- **NEXT** on `v7`: -48, the second half of this page, with `main`'s next state.
