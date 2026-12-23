---
handoff: v3
project: XMR.IRISH
task_id: XMRIRISH-20261222-36
branch: claude/laughing-pascal-98en7g
base: v7
status: in_progress
archived: false
mode: normal
outcome: "On the V7 mempool page you can open any block or transaction and read what is known about it, with the pool that mined a block marked as proven or only claimed."
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-4 · the inspector, and who mined each block

Base: `origin/v7` with handoff -35 merged. Check it first: `git fetch origin`, then `handoffs/HANDOFF-XMRIRISH-20261222-35.md` must be on `origin/v7` with its section 7 filled. If it is not, STOP and tell Aqua. It is marked PARTIAL for one open finding, and that one is fixed here (section 3, G, point 5). Put the session's assigned branch on that commit, name the commit in section 7, and write this file to `handoffs/HANDOFF-XMRIRISH-20261222-36.md`. The pull request goes into `v7`, never `main`.

Visible on `v7` previews only, at `/live/mempool?mm=1`. Nothing links to it. Classic and production are untouched.

**For Aqua, at merge time:** a merge commit, never a squash.

## 1 · GOAL

- **The inspector:** one panel for a mined block, a projected block or a transaction, opened from the ribbon, the forecast, the field, the table, the lane and find.
- **Who mined it:** a mark and the pool's name under each mined slab, and a `mined by` row with its evidence in the inspector. A pool's own claim never looks like a proof.
- **Three flaws of MM-3 go:** the transactions of two blocks that land together fly to their slabs, a first sighting that was known stays known, and confirmations are counted only from a height that two nodes gave.

The series: MM-1 to MM-3 are done. MM-4 is this one. MM-5 brings the remaining cells and the small transaction visuals, MM-6 the swap with Classic.

## 2 · CONTEXT

Measured by L2 on 22 Dec on production, and on `v7` with `main` merged in. Re-measure a line number before relying on it.

**The design of record:** `docs/v7-mockups/moneromempool.html`. Do not edit it.

| Part | Mockup |
|---|---|
| Frame | markup 351; styles 154 to 156; wide 267 to 269; phone 301 to 303; behaviour 621 to 624 |
| Transaction | `txSheet` 604 to 615, `slotsH` 601, `etaOf` 602, `gq` 470; styles 157 to 182; funnel 768 to 779 |
| Block | `blockSheet` 616 and 617; `blockExtra` 814; mosaic 700 to 710 |
| Projected block | `projSheet7` 790 to 798; curve 799 to 804; tiles 805 to 811 |
| Pool marks | not in the mockup. Aqua approved three on 2026-12-21 and the half-filled one, for a claim, on 2026-12-22. All are in section 3, C. L2 made the grey ring dashed, so that it differs from the hollow pip in shape too |

**Where a name comes from.** `/api/feeds?src=blockattr`, 7 KB on the wire. `rows` are the view-key proofs and P2Pool's form, `claims.rows` the lists and the side-chain proofs, `registry` and `claims.pools` the names and sites. Both cover 240 blocks. A name can be late: the attribution row comes within a minute or two of the block, and a list's claim took 97 to 1,366 s in the first hour, half of them over 210 s. **`/api/xmr/block/` still says `pool_name: "Solo/Unknown"` for every block. Never show that field.**

**What the server says about a block:** `/api/xmr/block/<height>` has `hash`, `prev_hash`, `timestamp`, `reward`, `difficulty`, `block_weight`, `tx_count`, `tx_hashes` in the block's order, and `miner_tx_hash`. 0.6 to 3.5 KB for 1 to 44 transactions. The recorded rows add fees, the median rate, the payouts and the audit for the last 720 blocks.

**What it does not say:**
- The weight or fee of a mined transaction. The page knows those only for what it saw pending. L2 read the pool every 3 s for twelve minutes: 257 of 263 transactions in 11 blocks were known before their block. The page reads less often and knows fewer.
- What fills the rest of a block. The miner's own transaction counts towards the weight and is never pending. Block 3,833,905 came from P2Pool with 740 payouts: that one transaction weighs 29 KB, a quarter of the block.
- The amounts of a coinbase's payouts. `/api/xmr/tx/<miner_tx_hash>` gives their number, keys and view tags. So the payout bubbles wait for a handoff on `main`.
- The ages of ring members. `key_offsets` are there, the blocks they stand for are not.

**What it says about one transaction:** `/api/xmr/tx/<id>`: inputs with a key image and 16 offsets each, outputs with a one-time key and a view tag, `fee`, `blob_size`, `rct_type`, `unlock_time`. 0.9 to 1.2 KB. Weight is not in it.

**Two blocks at once.** The page looks for a new height every 15 s. Over the last 720 blocks, 20 % shared such a window with another one, by their own times, and they held 14 % of all transactions. `reads.ts` then reads neither list: it looks at the newest height only, and holds a projection for the one below it. L2 saw it live with 3,833,829 and 3,833,830: 42 transactions stood under `42 left · waiting for the block` for 50 s beside the finished slab, and faded. A list that comes also ends the wait of those that are in the next block.

**First sightings get lost.** Each server instance remembers its own. When a fresh one answers, every `seen` it did not see arrive is `null`: on production 65 of 65 known times went blank within two minutes, and the lane's `seen here 36 s ago` became a dash.

**The height of one node.** `tip_height` in the queue answer comes from a single node. The API's own text calls it a hint, never to be shown as the chain's height, and I-08 asks for two nodes. `mm.tsx` takes the larger of it and the block list's newest, and hands that to find and the lane. L2 raised it by 12 on the preview of #265: a transaction mined seconds before read `unlocked` instead of `1 of 10`, and find said 13 confirmations.

**The frame around the page.** From 769 px the page's root `.mm` is what scrolls, below it the window does. A mined slab's caption is 130 to 142 px wide, 18 characters at 12 px.

**Room.** The page's script is 96,585 bytes raw, 33,667 gzip, its sheet 6,007 gzip. `verify-mm` takes about three minutes, `verify-mm-list` two.

## 3 · SCOPE

**IN**

**A. The frame.**
1. An `aside` with a head (kind, source chip, a short state, `×`) and its own scroll. It shows one thing at a time, and opening another replaces it.
2. From 1,700 px of page width it is a column of its own, 480 px at the right, always there. At rest it shows the next block, and closing something returns to that.
3. From 700 px it lies over the right edge, 460 px wide, from under the site's header to above its footer. The mockup opens it at the height of the click; this page scrolls inside itself, so a fixed place is steadier. It has no backdrop and does not trap the focus.
4. Under 700 px it is a sheet above the site's tab bar, at most 76 % of the window high. No drag handle, because it cannot be dragged. `×` is at least 44 px there.
5. Opening moves the focus to its heading. `Esc` or `×` closes it and gives the focus back to what opened it, or to the ribbon when that is gone. A new answer changes figures in place and never the scroll position or the focus.
6. Nothing about it goes into the address, the title, the history, storage or the console. A reload closes it.

**B. What opens it.**

| From | Opens |
|---|---|
| A slab | The block, or the projection. The ribbon stays one stop for the Tab key: arrow keys move between slabs, Enter opens |
| A cell of the forecast that is not empty | That projected block |
| A grain, cluster or tile in the field, by click or tap | The transaction |
| A row of the table: a click, or Enter | The transaction. `t` still tracks. Rows get a pointer cursor now |
| A lane row's id | The transaction |
| Find's answer | Pressing `find` works as today. The line gets an `open` button beside `track` |
| Inside it | A listed transaction, a tile, `mined in 3,833,609` |

The slab of what is open is outlined, apart from the rings for tracked and found. The table holds still while its row is open, as if it were being read.

**C. Who mined it.**
1. `blockattr` is read with the record tier, once a minute at most, and only when the newest mined block has no name yet or five minutes have passed.
2. The evidence, strongest first:

| The feed says | Mark | Words under the slab | In the inspector |
|---|---|---|---|
| `viewkey` in `rows` | filled pip with a tick | `SupportXMR` | `proven · view key` |
| `sidechain` in `claims` | the same | `P2Pool` | `proven · side chain`, and the number of payouts |
| `list` in `claims` | pip, left half filled | `Kryptex` | `claimed · the pool's own list`. `Kryptex lists this block as its own. Nothing on the block proves it.` |
| `shape` in `rows` and nothing better | hollow pip | `P2Pool` | `inferred · its form`. `It has the form P2Pool builds. The proof usually follows within ten minutes.` |
| `disputed`, without a proof | grey ring, dashed | `unattributed` | `More than one pool has a claim to this block, so none is named.` |
| a row, and nobody | grey ring, dashed | `unattributed` | `No pool has a claim to it. A name can come minutes or hours after the block, and some miners publish nothing.` |
| no row yet, or the feed is out | none | an em-dash | `not looked at yet`, or the page's words for a recorded feed that is out |

3. One caption line per mined slab holds the mark and the name. The payout words (`1 payout`) leave the slab for the inspector, the audit marks stay. The ribbon's legend explains the marks. The slab's label says the evidence in words (`claimed by Kryptex`). The marks differ in shape, not only in colour, and are SVG or CSS, never a glyph.
4. **Check this proof yourself,** a disclosure for `viewkey` only. Opened, it reads the block's coinbase once and shows: the pool's address, shortened, with copy; `view key: published by the pool`, a link to the registry's `source`, or to its `site` (a bare host name) while that is empty; the transaction's public key; the output, its key and its view tag. Then four plain sentences: what was derived from what, and that this site did it when it recorded the block and does not repeat it here. **No surface prints a view key.**
5. For `sidechain` one sentence says that the key and the root that P2Pool publishes fit the block, with a link to `p2pool.io`. **Never link to or read an address from `claims.sources`: P2Pool's answers there hold private keys.**
6. Links open in a new tab without opener and referrer.

**D. A mined block.** Heading `Block 3,833,883` with `hardening`, from ten confirmations `engraved`; the hash with copy; then rows: time (UTC, age, `miner's clock`) · confirmations · interval · weight and its share of the median · transactions · payouts · median fee · total fees · reward (`tail 0.6 + fees`, and the penalty when there is one) · mined by · audit · difficulty.
1. The page's own data fills what it can. One read of `/api/xmr/block/<height>` brings the rest, and none when its arrival was read already. Keep what a read said for the 24 newest that were read, and forget it when the block list shows another hash at that height.
2. What nobody recorded is an em-dash. Zero stays a zero.
3. **Transactions,** in the block's own order: six, then a button for 50 more. A rate stands beside those the page saw pending.
4. **Mosaic,** when the page saw at least half of the block's weight pending: those transactions as in the mockup, highest fee first, and one hatched area for the rest with its weight and the words `the miner's own transaction, and what this page did not see pending`. Otherwise the four fee tiers of the block's `blockfees` row as one bar, and a sentence that says why.
5. `reproduce this figure`: the site's own address for this block, as a `curl` line with copy.

**E. A projected block.** As in the mockup: place and minutes, median rate and what your transaction from the tiers pays at it, fee span, total fees and their share of the tail reward, transactions, weight, the tracked ones with their seats, what waits behind. Then the fee curve, the tile field and what a projection is. All figures come from the queue answer's model, and none is worked out by adding up weights. Without a model or a list: the page's existing words. The tile field stands still while the pointer or the focus is in it, and a tile opens its transaction.

**F. A transaction.**
1. Heading: `Pending`, `Mined`, `Unlocked`, or the lane's words when it is none of them. The id with copy, `track` or `stop`, and `copy link`: it copies the address of the site's transaction page for this id, and says that the link names this transaction. The link is built when it is pressed and shown nowhere before.
2. Ten slots, one per confirmation, or per tenth of a longer lock as in the lane. Then needs, unlocks at, about when, and the 10–90 % span, from the mockup's `gq` with the page's mean interval, marked `model`.
3. Rows: fee rate and tier, fee and USD, weight or bytes, position, first seen, amount, ring size, spent-output tag, outputs, lock. Hidden values are the mockup's fog with its words. The units rule stays: pcn/wt while the weight is known, else pcn/B.
4. **Nothing is sent by opening a transaction that is on the page.** What the page does not hold stands as `not read`, with one button, `read it from the node`, and the words that this names the id to this site's server. A transaction opened from a mined block's list is read at once, because the page holds nothing else about it. All reads go through `Lookups`, with its 15 s.
5. **Ring funnel** as in the mockup, for up to four inputs and four outputs, with the rest in words. Every strand is drawn alike, and nothing marks a spend. Its dots move through `design/useAnimationClock.ts`, at most 30 frames a second, only while it is in view. Under reduced motion they stand.
6. `reproduce this figure`, as in D.

**G. The three flaws.**
1. When the height moves by more than one, the list of each new block is read, up to five, oldest first. One read per block, as before. The audit runs for each block that has a projection.
2. A list ends the wait only for its own transactions. The others wait on until the lists of all blocks up to the newest answer's `tip_height` have come or failed, or their 60 s are over. Then they fade. Each flies to its own slab.
3. The state word never says `waiting for the block` when all those lists are in.
4. `reads.ts` keeps the earliest first sighting it was given for an id while that id is pending or tracked. When the answers have none, and an earlier answer of this page did not list it, the page's own time counts as `seen here`. A time of the node's and one of the site's are never mixed. The table and the lane read from there.
5. Every height that is shown, and every confirmation, comes from the block list. That holds for the lane, find, the inspector and what the lane remembers of an answer. `tip_height` decides three things only: the word `a block took 139 · waiting for it`, how long the wait of point 2 may last, and whether find may ask the server for a height above the block list. What that lookup returns is shown with an em-dash for its confirmations until the block list has reached it.

**H. Small things from the MM-3 review.** The table's foot reads `22 of 137 shown · by fee`. In `XMR/1k wt` the four cards are no higher than the one card at 896 to 950 px. `verify-mm-list` §4 compares with the page's top edge, as the reviewer tried it. The comment at `model.ts:143` says that the field does not come yet: correct it.

**I. Gates.** The evidence order, the words, the slots, the span, the waiting rule and the sightings are pure functions, tested in `verify-mm-model.mjs`. The browser checks go into one new file, `app/verify-mm-insp.mjs`, with the shared page module, in `verify:e2e` and in the shard with the most room. The page's three own ceilings are set again at the measured size plus 15 %. No other ceiling moves.

**OUT:** the six small transaction visuals, ring ages and the receipt art (MM-5) · payout bubbles · a test transaction · the pool's share over days · a list of pools · deep links with `?block=` and `?tx=`, and closing with the browser's back button (MM-6) · everything under `api/` · Classic and its gates · `docs/v7-mockups/`.

**CITES:** I-01, I-05, I-08, I-10, R-01, R-03, R-04, R-06, R-07, R-08, R-11, R-12.

**PINS:** the settle stroke is still the only CSS animation, so the current slot does not pulse · nothing transforms under reduced motion · the page's reads and their pace, plus `blockattr` as in C, the block lists of G and the reads of D and F, and no other · find's rules on what is sent · five tracked at most · `?block=` and `?tx=` are not read with the key (`verify-mm` §1) · `/live/mempool` without the key stays Classic.

## 4 · CONSTRAINTS

**L2 instructions.** L2's own working rules for this handoff. They are not ledger lines.

- Never merge. Never push to `main`, `v7` or any release branch.
- Push the branch and open the draft only with every local gate green and no open question.
- Open the draft pull request first, then push one last commit with section 7. On `v7` that commit holds this file only: no `SITE_PR`, no LOG line, no ledger line. The first `aqua-gate` run, on the draft before it, may be red. The run on the last commit is the one that counts.
- Never read, print or ask for a token or an environment value. One exception: `printenv CLAUDE_EFFORT`, for the EFFORT line.
- No local machine path in a handoff, commit or pull request.
- What Aqua decides during the session goes into section 7 as what was ruled, its limits and the date, without quoting the chat.

**For this change.**

- The page stays one script and one stylesheet. No dynamic import, no new module that other pages would load, no import from `src/mempool/`. `design/Disclosure.tsx` and `design/useAnimationClock.ts` may be used if no other page's size changes.
- No text on a canvas: labels, axes and tile names are DOM text. Text is 12 px or larger and at least 4.5:1, every control has a visible focus and is at least 24 px high.
- Every CSS rule stays under `.mm`. No new dependency. No figure comes from the mockup's replay.
- Mind what scrolls. MM-3's last review found that `scrollIntoView` pushed the site's header out of view for good, and the page has its own `bring()` since then.
- An existing assertion that says the opposite of section 3 may change, and only that far: the reads in `verify-mm` and `verify-mm-list`, the find line of `verify-mm-list` that takes `tip_height` for the tip, the slab captions, the words of the foot, and what happens to a transaction that a list does not name. List each with its old and new text.
- Test ids, addresses and keys in fixtures are made up.
- Two known reds in CI that are not yours: a shard that fails at "Install Chromium" before any gate ran, and the first gate run on the draft. Re-run the shard once, or ask Aqua to. A second red is a real one.
- If the repo contradicts section 2, STOP and return `QUESTION:`.

## 5 · DONE-CRITERIA

- [ ] Each line of the table in B opens what it says, by mouse, by touch and by keyboard, at 1,760, 1,440, 1,000 and 390 px. Fails when: a line needs a pointer.
- [ ] Focus goes in and comes back, `Esc` closes, and no new answer moves the scroll position or the focus of an open inspector. Fails when: the site's header or anything around the page is scrolled.
- [ ] From 1,700 px the next block stands in its column at rest. Under 700 px the sheet leaves the tab bar free. No sideways scroll at any width.
- [ ] Marks: each line of the table in C shows its mark and words, for made-up rows of every kind, and the order of evidence holds for every pair. Fails when: a claim has the mark or a word of a proof, or `Solo` appears anywhere.
- [ ] A view-key proof whose claims row says `disputed` stays `proven`. Fails when: the pool's name is gone.
- [ ] The disclosure asks once, and only when it is opened. No view key and no address of `claims.sources` is in the document, a request or a link. Fails when: a planted key is found.
- [ ] A block: rows that nobody recorded are em-dashes, an empty block says so, the reward line adds up to the reward. A block read once is not read again. Fails when: a missing figure reads 0.
- [ ] The mosaic shows only what was seen pending, and the hatched rest is the block's weight minus theirs. A block with 740 payouts and every transaction seen still has its hatched quarter. Fails when: a weight is guessed.
- [ ] A projected block's figures equal the model's on a cut list too. Fails when: rows are added up.
- [ ] A transaction on the page opens without a request, the button sends one, and one from a mined block's list sends one. Fails when: opening a pending one sends its id.
- [ ] Privacy: after opening, tracking, copying and closing five transactions no id is in the address, the title, the history, storage or the console. `copy link` writes the clipboard only when it is pressed, and says so when the browser refuses.
- [ ] The funnel is drawn from the inputs and outputs it is given, asks for no frame when closed, out of view or under reduced motion, and marks no strand.
- [ ] Two blocks in one check, and three: each block's transactions fly to their own slab, each list is read once, and none stands under `waiting for the block` afterwards. Fails when: they fade, as on the base.
- [ ] A transaction of block N+1 that left before the list of N came stays at its seat until its own list comes. Fails when: it fades and comes back to fly.
- [ ] With a `tip_height` 12 above the block list, a transaction in the newest block stays at `1 of 10` in the lane, in find's answer and in the inspector, and no line prints the higher number. Fails when: it reads `unlocked`, as on the base.
- [ ] A first sighting once shown is never replaced by a dash or a later time while the transaction is on the page. Fails when: a fresh server's answer blanks it.
- [ ] Every state (loading, unlisted, failed, expired, held, cut, empty) shows as written in each of the three views, at 1,440 and 390 px.
- [ ] Each new or changed assertion was seen to fail once on a broken copy, listed in section 7. The section 6 commands exit 0, only the page's own three ceilings moved, and no shard is planned longer than the longest one of today.
- [ ] The `verify` skill was run on `/live/mempool?mm=1` at 1,760, 1,440, 1,000 and 390 px and on `/live/mempool`, by mouse and by keyboard, with the steps in section 7.
- [ ] `design-reviewer` compared the three views and the marks with the mockup and section 3, C. `director-quality` re-judged the evidence, the lookups, the privacy rule and the gates. Both in a fresh context. No finding of Medium or higher is left.
- [ ] Section 7 is filled, with a `LOG-LINE:` and `NOTES:` for MM-5, and `status:` is `done`.
- [ ] The draft pull request into `v7` is open with Known limits in its text, the last commit is pushed, and CI is green on it.

## 6 · VERIFY COMMANDS

Run once, at the end, from `app/`:

```
npm run typecheck
npm run build
npm run verify:static
npm run verify:bundle
node verify-mm-model.mjs
node verify-shards.mjs
```

Then against `node scripts/serve-dist.mjs`, one after the other:

```
node verify-mm.mjs
node verify-mm-list.mjs
node verify-mm-insp.mjs
node verify-shell.mjs
node verify-motion.mjs
node verify-govern.mjs
node verify-csp-dom.mjs
node verify-hydrate.mjs
```

The other browser gates are left to CI.

## 7 · REPORT

STATUS:
MODEL:
EFFORT: <per seat, as dispatched, plus the output of `printenv CLAUDE_EFFORT`>
GATE-TALLY:
REVIEW:
SCENARIO-STATUS: none, normal mode
LOOP LOG:
DECISIONS:
LOG-LINE:
LEDGER-LINE:
INFERRED:
SCOPE SWEEP:
DISCLOSED:
PR:
NOTES:

Also give: the base commit · each new assertion with the probe that failed it · each changed one with its old and new text · the page's three sizes before and after · every request the page can make, by path and cause · every difference from the mockup, with the reason.

## 8 · FEEDBACK (L2 to L3, read first)

L2 RESOLUTION · round 1 · to -32 (#263)

- **VERIFY:** MATCHES section 7. #263 is merged into `v7` as `f2d8691`. On live data L2 looked up 17 kinds of entry, followed three transactions from the pool to 4 of 10, and saw no row move in 25 s of reading.
- **-35 (#265)** MATCHES its section 7 as well: 40 files equal `main`'s, and the two gates changed only as told. Its one open finding is section 3, G, point 5.
- **FINDINGS on live data:** two blocks at once, lost sightings, and the height of one node. All three are section 3, G here. The third is L2's error too: the brief of -35 named it as a gain.
- **ANSWERS** to its notes.
  1. and 2. Rows, `Lookups` and `link`: use them, as you propose.
  3. Room: section 3, I.
  4. `/` stays as it is. Pointing at a tier card needs no counterpart on the keyboard.
  5. The foot: section 3, H.
  6. The 404 of the two lookups: a later handoff on `main`. Keep the words.
  7. `tip_height` has arrived with -35. It is one node's word, so section 3, G, point 5 limits what it may do.
  9. In `USD` the cost line shows the XMR only. The field's pointer line says the weight, as the table does. The one assertion that fixes its text may change.
- **RULED since** (Aqua, 2026-12-22): the names from the pools' own lists are shown in V7.0, as claims. This replaces the ruling of 2026-12-21 that they wait. The half-filled mark is approved. The registry's `source` links are still to come, and nothing here waits for them.
- **FOLDS.** None.
- **NEXT** on `v7`: MM-5.
