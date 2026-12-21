---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-24
branch: claude/cool-archimedes-002re6
target: v7
status: in_progress
archived: false
written_by: cowork
owner: claude-code
---

# HANDOFF — MM-1 · MoneroMempool begins: the workshop door, the page's data layer, the vitals strip, the chain ribbon and the forecast

Base: `origin/v7` at `659ab8b` (`659ab8b033b0b7719db13011627d4eb8f10f46f3`, the #250 merge) and `origin/main` at `17b4690` (`17b46908116ed76c537a21f3519c0911802c64f7`, the #252 merge). `git fetch origin`; if either is anything else, STOP and report. Put the session's assigned `claude/…` branch at `origin/v7` and write this file to `handoffs/HANDOFF-XMRIRISH-20261221-24.md`. **The pull request targets `v7`, never `main`.**

**Visible change, on `v7` previews only:** `/live/mempool` is unchanged and still shows Classic. `/live/mempool?mm=1` shows the first part of the V7 MoneroMempool: the eight-figure vitals strip, the chain ribbon (what is queued, the projected next block, the last eleven mined blocks) and the eight-block forecast, all on live data. Nothing links to it. Production is untouched.

**For Aqua, at merge time:** a merge commit.

## L2 RESOLUTION (answers to -21's ledger)

- **VERIFY.** #250 merged into `v7` as `659ab8b`, a merge commit, with every check green at merge (L2 saw the checks page). The merged files were byte-identical to the ones L2 reviewed. Since then `main` took two handoffs. -22 (#251, `cea680b`): the queue model's seven files carried to `main` unchanged, and the recorder now keeps one row per mined block with an audit against its own projection. -23 (#252, `17b4690`): one fee row per recorded block and `/api/feeds?src=blockfees`. Production reads `v6 · #252`. L2 recomputed the first fee row (block 3,832,947) from the chain through `/api/xmr`: 19 of 19 columns equal. In its first 88 minutes the block record audited 31 blocks: of 1,715 transactions projected, 1,354 were mined; of 1,498 mined, 90% had been projected.
- **ANSWERS** to -21 §8.
  1. *(the float32 threshold)* The exact comparison stays. The departure from monerod becomes one more entry in the model's `assumptions`. That is a server edit, so it lands on `main` in the tip-verification handoff, not here.
  2. *(`monero/TechTab.tsx:25`)* It goes with the other three dated strings, in the Updates page port, where `verify-future` §18 is re-pointed.
  3. *(fallbacks seen in `api/xmr.js`: the weight fallback, the constant `'Unknown'` and `'solo'`, the tip route's `|| 0`)* DEFERRED to the tip-verification handoff on `main`. The consequence here is a rule in §4: this page never prints a pool name or pool type from `/api/xmr/blocks`.
  4. *(`detail-map.ts` types `long_term_weight` as `number`)* Stays deferred; this handoff does not touch that file.
  5. *(`verify-legibility` exiting 0 on non-owned failures; the stale comment in `verify-releases-dom`)* DEFERRED to the gate-tooling handoff.
  6. *(the stale `dist` in the e2e run)* ACCEPTED as a rule, in §6: build at HEAD, then run every browser gate against that build.
- **A rule since -22.** Server work that a production scheduled job depends on lands on `main` first and reaches `v7` by sync. So this handoff edits nothing under `api/` and nothing in `vercel.json`.
- **FINDINGS.** On production the node gave no pool list for 15 consecutive minutes on 21 Dec (17:57 to 18:11 UTC, each read ending at its 12-second limit), and for 19 of the last 300 minutes in all. Blocks kept arriving throughout. The page built here must have a designed state for that: §3 item 6.
- **FOLDS.** None. `CLAUDE.md`, `.claude/` and the template are not edited on `v7`.

**Push rule (Aqua, 20 Dec).** When every local gate is green and you have no open `QUESTION:`, push the branch and open a draft pull request into `v7` without waiting. Then watch its CI. If a gate is red, or anything below says STOP, do not push: report. Never merge. Never push to `main` or `v7`. After the pull request merges, do nothing further: no follow-up pull request.

## 1 · GOAL

- `v7` carries everything `main` has, including the block record and the block fees.
- The V7 MoneroMempool exists as a page of its own, reachable only by a workshop key, built beside Classic and not inside it.
- Its top part works on live data: the vitals strip, the chain ribbon with the projected block drawn from the queue model, mined blocks with their fees and their audit, and the eight-block forecast.
- A block's arrival moves the ribbon once, with the settle stroke and no other motion.
- Classic, its route, its payloads and every gate that proves it are exactly as they were.

The series, in order (no dates): **MM-1** this handoff. **MM-2** the projected block (block, storm, tiles). **MM-3** fee tiers, the pending table grouped by projected block, the tracked lane, find. **MM-4** the inspector (projected-block page, block page, transaction page). **MM-5** the remaining cells and the eight reference visuals, the dock, the ledger. **MM-6** the swap: MoneroMempool takes `/live/mempool`, and Classic and its gates retire.

## 2 · CONTEXT

Measured by L2 on `v7` at `659ab8b` and `main` at `17b4690` from raw files, and on production on 21 Dec. Re-measure line numbers before relying on one.

- **The design of record:** `docs/v7-mockups/moneromempool.html` (848 long lines; do not edit it). Its regions carry `data-k`: 1 top bar, 2 vitals strip (line 321), 3 chrome row (330), 4 CHAIN cell (333), 5 forecast (`#fc`), 6 tracked lane, 7 projected block, 8 fee tiers, 9 next block, 10 payouts and peers, 11 cadence and emission, 12 hashrate, 13 pending table, 14 this node, 15 dock, 16 ledger. This handoff builds 2, 3 (without the find box), 4 and 5.
- **Where the ribbon is drawn in the mockup:** `slabM` (mined, line 546), `slabP` (projected, 549), `slabQ` (queued, 551), `ribHTML` (553: queued, projected, a "now" divider, then eleven mined slabs with an "unlock · 10 conf" divider before the tenth), `stroke` (555 to 560, the settle stroke, `T = 1950` ms), `bands` (561: one dot per transaction, coloured by fee tier, with `+n` when they do not fit), `rFc` (566, the forecast), `rVit` (571, the strip). The slab styles are at lines 71 to 84. The mockup's mined slab already has a place for the audit: `▲ n ▼ n`.
- **The mockup replays recorded blocks.** Its controls bar (`.mock`), its replay clock and its data arrays are not part of the page.
- **Fonts:** the mockup loads Geist, JetBrains Mono and Newsreader from a font host. The site already serves all three itself (`/fonts/…`, declared in `app/src/styles.css`). The page uses those.
- **What the page reads, all same-origin:**
  - The live feed Classic already uses (`useMoneroLive()`, `app/src/data/DataContext.tsx`): height, difficulty, target, the weight limit and median, and the block list from `/api/xmr/blocks?limit=100`.
  - `/api/xmr/mempool/queue` (fast tier, `s-maxage=3`): `pool_list`, `pool_complete`, `model` (`median_weight`, `max_weight`, `base_reward`, `ref_weight`, `assumptions`; `null` when the node gave no limit), `txs_total`, `truncated`, `txs[]` (`txid`, `weight`, `fee`, `fee_rate`, `fee_tier`, `inputs`, `outputs`, `seen`, `block`), `blocks[]` of eight (`index`, `tx_count`, `weight`, `fees`, `fee_rate_floor`, `fee_rate_median`, `fill_pct`, `over_median`, `penalty`), `beyond`, `tiers[]`. On production `seen` is often `null`.
  - `/api/feeds?src=blockrecord` (cached 60 s): `fields` and `rows` of `[height, timestamp, seen, weight, txs, reward, difficulty, payouts, projected, matched, left_out, pulled, unseen, age]`. The six audit columns are `null` for a block the recorder could not audit.
  - `/api/feeds?src=blockfees` (cached 60 s): `rows` of `[height, txs, fees, bytes, n0..n3, b0..b3, rate_min, rate_median, rate_max, r0..r3]`. It has rows only from block 3,832,947 on, and it runs up to a minute or two behind the tip.
  - `/api/xmr/block/<height>`: `tx_hashes` (the miner's own transaction is not in it).
  - `v7` previews read production's store, so both feeds answer `live` on a preview.
- **Two bases for a fee rate.** The queue's `fee_rate` is fee ÷ weight. A fee row's rates are fee ÷ blob bytes, because a node does not report a mined transaction's weight. They are close and not the same.
- **The audit rule** is `auditBlock` in `api/_record-core.js` (exported; `SNAP_MAX_AGE_S = 150`): `matched` is what the projection's block 1 and the mined block share, `left_out` the rest of block 1, `pulled` the mined transactions the projection had seated deeper, `unseen` the mined ones it had never listed; a partial projection leaves `pulled` and `unseen` `null`.
- **The page today:** `app/src/pages/MempoolPage.tsx` (133 lines) mounts the one registry view, `app/src/mempool/classic.tsx`, inside `.mp-shell`. The route is prerendered with no query string, and the app hydrates.
- **Source words:** `ProvSource` in `app/src/design/provenance.tsx` is `node | network | coingecko | session | model`. The mockup also says DERIVED, and this page needs a word for figures read from the store.
- **Rulings (Aqua):** the mockup is final for V7 (28 Nov); settle is the only block-flow motion; the projected block's three faces come later (MM-2); text is 12 px or larger everywhere; no clovers on blocks; block audit is both, with the browser session leading and the store for history (21 Dec); phone layouts belong to 7.1, but every desktop page must not break at phone width.

## 3 · SCOPE

**IN — Part A, the sync (the lead alone)**

1. `git merge --no-ff origin/main`, resolved by the rules in §4. No hand edits outside conflict hunks. L2 expects no conflict: the seven queue-model files and the CI step lists are identical on both branches.

**IN — Part B, close -21**

2. In `handoffs/HANDOFF-XMRIRISH-20261221-21.md`: `archived: true`, `archived-closed: <date>`, and in §7 the pull request (#250), the merge commit (`659ab8b`) and "CI green at merge, seen by L2". Nothing else in that file.

**IN — Part C, the workshop door**

3. `/live/mempool` with no `mm` key renders Classic exactly as now. With `?mm=1` it renders the new page from its own lazy chunk. Any other value of `mm` is Classic.
4. Nothing links to the key: not the nav, not ⌘K, not the no-JS list, not the sitemap, not the route table. With the key, `?block=` and `?tx=` are ignored for now. The page's `<h1>` (screen-reader-only, as Classic's is) reads "MoneroMempool".

**IN — Part D, the page's data layer** (a new directory, `app/src/moneromempool/`)

5. **Readers.** One for `/api/xmr/mempool/queue`, at the cadence the site already uses for the pool and never faster, pausing when the tab is hidden as the existing polling does. One each for `src=blockrecord` and `src=blockfees`, every 60 seconds. No other new request, except item 12's one block read per arrival.
6. **A pure model** (no network, no clock of its own: `now` is an argument) that turns the live feed, the last queue answer and the two record feeds into what the strip, the ribbon and the forecast show. Its states, each with a named offline case:
   - `pool_list` is `"unavailable"`, or the queue read failed: the queued and projected slabs and the forecast say so in words, the strip's MEMPOOL, FEE and BLOCK FILL show an em-dash, and mined blocks carry on.
   - The last good queue answer is older than 30 seconds: it is shown with its age. Older than 150 seconds: it is replaced by the unavailable state.
   - `model` is `null`: nothing from the model is shown.
   - `truncated` is `true`: the count says "first 1,500 of n".
   - A record feed is not `live`, or has no row for a height: that block's fees, rate, payouts, band and audit show an em-dash or nothing. Never a zero, never a neighbour's value.
   - A fee row or a block row whose `fields` list is not the one in §2: the feed is treated as unavailable.

**IN — Part E, the vitals strip and the chrome row**

7. **Eight figures, in the mockup's order, each with its source word:**
   - HEIGHT · NODE: the newest mined block's height, and its age.
   - MEMPOOL · NODE: `txs_total`, the pending weight, and the age of the oldest `seen` (em-dash when no row has one).
   - FEE · MEDIAN · NODE: the median `fee_rate` of the pending rows, and that rate × `model.ref_weight` in XMR, with the reference weight named.
   - NEXT BLOCK · MODEL: time since the newest block's header timestamp, against the measured mean interval (item 9).
   - HASHRATE · DERIVED: difficulty ÷ target, with the formula shown.
   - WEIGHT · NETWORK: the median, and the limit.
   - BLOCK FILL · MODEL: pending weight ÷ median, as a percentage.
   - PEERS · NETWORK: an em-dash and "restricted RPC".
8. **The chrome row:** the site's breadcrumb and the MEAN | MEDIAN switch. The switch changes which fee rate the slabs print (mean = fees ÷ weight for pending, fees ÷ bytes for mined, floored; median = `fee_rate_median` or `rate_median`). It is session state only. No find box yet.

**IN — Part F, the chain ribbon and the forecast**

9. **The ribbon, left to right as in the mockup:**
   - **Queued:** everything the model does not place in block 1 (blocks 2 to 8 and `beyond`): weight, count, "past the lip", the height newest + 2. With nothing past block 1 it reads as the mockup's empty form.
   - **Projected:** `blocks[0]`: weight, fees in XMR, the rate, the count, the height newest + 1, "projected · model", and "~m:ss mean". The mean is the mean interval between header timestamps over the block record's rows, shown only from 30 rows up; below that it reads "~2:00 target".
   - **Mined, the newest eleven:** weight, fees, rate, count, age, height, confirmations, `Δ` to the previous block (an em-dash when the difference is not positive), and the payout count from the block record ("1 payout", "717 payouts"). Fees and rate come from the fee row. The "now" and "unlock · 10 conf" dividers as in the mockup, the second driven by `CONF_UNLOCK`.
   - **Fill, heat, median line:** fill = weight ÷ the limit, the dashed line at the median, heat from the rate, as the mockup computes them.
   - **The band:** one dot per transaction by fee tier, highest first, `+n` when they do not fit. Pending slabs take tiers from the queue's rows. A mined slab takes `n3, n2, n1, n0` from its fee row; with no fee row it has no band.
10. **The forecast:** eight cells, `+1` to `+8`: `fee_rate_floor` or an em-dash, and the weight or "empty".
11. **Arrival.** When the newest height advances, the ribbon moves once with the settle stroke (1,950 ms, transforms only). Several blocks in one poll are one stroke. Under reduced motion there is no stroke; the new state replaces the old.
12. **The audit on a mined slab, `▲ added ▼ left out`.**
    - **Recorded:** from the block record's row: `▲` = `pulled + unseen`, `▼` = `left_out`. No mark when the six columns are `null`; `▲` is an em-dash when only those two are `null`.
    - **Session:** when a block at height H arrives and the page holds a queue answer taken while H − 1 was newest, no older than 150 seconds, read `/api/xmr/block/H` once and apply the same rule to whole transaction ids. Block 1 is the rows with `block === 1`; the rest are the other listed rows; the projection is partial when `truncated` is `true` or `pool_complete` is not `true`. Only the block that directly follows the projection is audited.
    - **Which one shows:** the session's figure when this session has one for that height, otherwise the recorded one. The slab's title gives all five numbers, the projection's age and which of the two it is.
    - **A pure function, proved equal** to `auditBlock` on shared fixtures, including a partial one, an empty block and a block with nothing matched.
13. **Slabs are not controls yet.** No pointer cursor, no "tap → inspector" hint, not buttons. Each has an accessible label. MM-4 makes them open the inspector.
14. **The cell header names every source it uses** in the mockup's chip style. If `derived` and `recorded` are added to `ProvSource`, the addition is additive and listed in §7; no existing source is renamed.

**IN — Part G, gates**

15. **`app/verify-mm-model.mjs`** (offline): every state in item 6, the eight strip figures on a fixture, the queued-slab sum, the mean-interval rule on both sides of 30 rows, the band counts, and item 12's differential.
16. **`app/verify-mm.mjs`** (browser, against the build, with the page's five reads answered from fixtures):
    - without the key: Classic, and the new chunk is not requested;
    - with the key: the strip's eight figures, the ribbon's thirteen slabs and the forecast's eight cells equal the fixture's values;
    - an arrival runs one stroke and ends in the right order; under reduced motion no element is ever transformed;
    - the unavailable state reads as item 6 says;
    - no text under 12 px, no sideways overflow at 390 px and at 1,440 px, no request to another host, no console error and no hydration warning;
    - a recorded audit and a session audit each show, and the session one wins.
17. Both gates are registered where gates are listed (`app/package.json`, `app/scripts/ci-shards.mjs` or the CI step list, `app/scripts/verify-all.mjs`); `verify-shards` stays green.

**OUT (non-goals)**

- Regions 1, 6 to 16 of the mockup, the inspector, the find box, keys, tracking, and any phone layout.
- Any edit under `api/`, to `vercel.json`, to Classic (`app/src/mempool/**`), to the view registry, or to a gate that proves Classic, beyond registering the two new gates.
- Reading `src=poolrecord` or `src=chainrecord` (later cells use them).
- A pool name on any slab. A payout count is measured; a pool name is not.
- `handoffs/LOG.md`, `SITE_PR`, `SITE_REL`, `SITE_ERA`, `CLAUDE.md`, `.claude/`, `handoffs/_TEMPLATE.md`, `docs/v7-mockups/`.

## 4 · CONSTRAINTS

- **Conflict rules for Part A, in order:**
  1. Changed on one side only: git takes it.
  2. Changed on both sides and merged cleanly: accept, list the path in §7, and re-read the result for `siteVersion.ts`, `ci.yml` and `LOG.md`.
  3. A conflict in `app/src/data/siteVersion.ts`: keep `v7`'s structure and take `main`'s `SITE_PR` value. `SITE_REL` stays 0.
  4. A conflict in `.github/workflows/ci.yml`: take `main`'s content and keep `v7` in both branch lists, and keep what -19 changed there.
  5. A conflict in `handoffs/LOG.md`: take `main`'s file whole.
  6. A conflict anywhere else: `git merge --abort`, STOP, and return `QUESTION:` naming the file and what each side changed.
- **Real or an em-dash.** Every figure on the page is the node's, the store's, the model's or the session's, and says which. A missing value is an em-dash, never 0 and never a default. No number from the mockup's replay data reaches the page.
- **A projection says it is one.** Everything from the queue model carries MODEL, and the model's `assumptions` are reachable from the projected slab (a title or a disclosure; your choice, stated in §7).
- **Two rate bases are never mixed.** No mean, median or comparison is computed across pending and mined rates. The cell says once, in words, which base each side uses.
- **No pool name or pool type** from `/api/xmr/blocks` appears on this page.
- **Hydration:** the prerendered page is Classic's. The door must not produce a hydration mismatch with the key present, and must not change Classic's first render without it.
- **Styles:** the page's CSS ships with its own chunk, every rule under one root class, with the mockup's palette as variables on that root. `app/src/styles.css` does not grow. Fonts are the site's own files; nothing is fetched from another host (`connect-src 'self'` and the zero-third-party rule hold).
- **Motion:** the settle stroke is the only animation in this handoff. Reduced motion stops it. No timer runs while the tab is hidden.
- **Cost:** per open tab, the queue read at the pool cadence, two feed reads a minute, and one block read per arrival. Nothing else.
- **The mockup is a picture.** Port its look and its arithmetic; do not import it, copy its `<head>`, or carry its replay machinery. Code from the outside explorer it was modelled on is never pasted (AGPL-3.0); only this repo's own mockup is the source.
- **Bundle:** no existing ceiling is raised. The new chunk gets its own ceiling at its measured size plus 15%, recorded in §7. If an existing chunk would have to grow by more than 1 kB gzip, STOP and return `QUESTION:`.
- **Dependencies:** none added.
- **A check whose subject survives is re-pointed, never retired.** No Classic gate changes here.
- **Gate changes:** the two new gates and their registration are re-judged by `director-quality`, or by the lead against execution transcripts, with a failing-side probe for each assertion. Classify every other red: (a) your change caused it, fix the code; (b) it cannot hold for a reason this brief did not foresee, STOP and return `QUESTION:`.
- **Self-closing, on `v7`'s rules:** the last commit before the push sets this file's `status: done` with §7 complete, including `LOG-LINE:` and `NOTES:`. Predict the pull request number for §7 and state the real one in your final message (`PREDICTED N, GOT M` on a miss).
- **Git:** no amend, no rebase, no force-push. Group commits by part. Ask before any Vercel deployment; the branch preview builds by itself.
- **Fix rounds:** each fix is one new commit with a "fix round n" note in §8. After two rounds still red, STOP and report.
- **Environment:** run browser gates on the ordinary network, with the same browser-path setting as -19 for the three gates that have their own lookup.
- **Public repo:** every at-word in a commit message or the pull request body goes in backticks. No local machine paths. Never read, print or ask for a token or an environment value.

## 5 · DONE-CRITERIA

- [ ] `git merge-base --is-ancestor origin/main HEAD` succeeds; the label on the preview still reads `v6 · r0`.
- [ ] -21's handoff file is archived as in item 2.
- [ ] `/live/mempool` renders Classic with the same DOM as at the base (the Classic gates, unchanged, are green), and its network log shows no request for the new chunk.
- [ ] `/live/mempool?mm=1` renders the strip, the chrome row, the ribbon and the forecast, with no console error and no hydration warning.
- [ ] `verify-mm-model.mjs` and `verify-mm.mjs` cover items 15 and 16 by name, each assertion shown failing once on a broken subject.
- [ ] `git grep -n "fonts.googleapis\|fonts.gstatic" -- app/src` prints nothing.
- [ ] `git diff --stat origin/v7 HEAD -- app/src/styles.css app/src/mempool api vercel.json`, leaving out what the merge brought, is empty.
- [ ] `typecheck`, `build`, `verify:static`, `verify:bundle` (no existing ceiling raised), every `api/_tests/verify-*.mjs`, the six offline app gates and `verify-mm-model`: green. Against a build of HEAD: `verify-mm`, `verify-memviews`, `verify-memshell`, `verify-memdetail`, `verify-memphone`, `verify-hydrate`, `verify-allreal-dom`, `verify-degraded`, `verify-legibility`, `verify-csp-dom`: green. `verify-shards` green.
- [ ] §7 complete. This file's `status:` is `done`.
- [ ] Pushed, the draft pull request into `v7` open, and its CI green on the latest commit.

## 6 · VERIFY COMMANDS

```
git fetch origin && git rev-parse origin/v7 origin/main
git merge-base --is-ancestor origin/main HEAD && echo synced
cd app && npm ci
npm run typecheck && npm run build && npm run verify:static && npm run verify:bundle
for f in ../api/_tests/verify-*.mjs; do node "$f" || exit 1; done
for f in verify-tiers verify-cbpending verify-stale verify-confirmations verify-txdetail verify-feedcache verify-mm-model; do node "$f.mjs" || exit 1; done
git rev-parse HEAD && cat .perf/build-sha.txt
node scripts/serve-dist.mjs &
npm run wait-preview
node verify-shards.mjs
for f in verify-mm verify-memviews verify-memshell verify-memdetail verify-memphone verify-hydrate verify-allreal-dom verify-degraded verify-legibility verify-csp-dom; do node "$f.mjs" || exit 1; done
cd .. && git diff --stat origin/v7
```

The build served must be a build of HEAD: the two hashes on the `git rev-parse` line must match before any browser gate runs. Rebuild after every commit that changes `app/`.

**Before merge** (L2 checks the preview in a real browser): `/live/mempool` is Classic; `/live/mempool?mm=1` shows the strip, the ribbon and the forecast; L2 compares the projected slab and the forecast with `/api/xmr/mempool/queue` read at the same moment, one mined slab's fees and band with its fee row, and one audit with its block-record row; L2 waits for a block and watches one settle stroke; no request leaves the origin; the label reads `v6 · r0`.

**Your final message** gives Aqua the preview address with `/live/mempool?mm=1` on it.

## 7 · REPORT

status:
archived-closed:
pr (into v7):
branch (the session's):
commits:
base SHAs (v7, main):
node version(s):
merge (paths merged cleanly on both sides · conflicts and the rule applied):
files added or changed:
the door (how the key is read · why there is no hydration mismatch):
readers (route · cadence · what pauses it):
model cases in verify-mm-model (name · the probe that failed it):
browser cases in verify-mm (name · the probe that failed it):
audit differential (fixtures · result):
source words (added to ProvSource or not · where each is used):
where the model's assumptions are shown:
which wire field a mined slab's weight is:
gate re-judgment (who · verdict):
gates (name · result):
bundle (before → after · the new chunk and its ceiling):
deps added:
deviations from spec:
differences from the mockup (what · why):
scope sweep:
LOG-LINE:
NOTES (for MM-2: what the projected block will need from this data layer):
open questions:

## 8 · LOOP FEEDBACK

<entries, dated, minimal context>
