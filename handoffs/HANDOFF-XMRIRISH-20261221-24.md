---
handoff: v2
project: XMR.IRISH
task_id: XMRIRISH-20261221-24
branch: claude/cool-archimedes-002re6
target: v7
status: done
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

- [x] `git merge-base --is-ancestor origin/main HEAD` succeeds; the label on the preview still reads `v6 · r0`.
- [x] -21's handoff file is archived as in item 2.
- [x] `/live/mempool` renders Classic with the same DOM as at the base (the Classic gates, unchanged, are green), and its network log shows no request for the new chunk.
- [x] `/live/mempool?mm=1` renders the strip, the chrome row, the ribbon and the forecast, with no console error and no hydration warning.
- [x] `verify-mm-model.mjs` and `verify-mm.mjs` cover items 15 and 16 by name, each assertion shown failing once on a broken subject.
- [x] `git grep -n "fonts.googleapis\|fonts.gstatic" -- app/src` prints nothing.
- [x] `git diff --stat origin/v7 HEAD -- app/src/styles.css app/src/mempool api vercel.json`, leaving out what the merge brought, is empty.
- [x] `typecheck`, `build`, `verify:static`, `verify:bundle` (no existing ceiling raised), every `api/_tests/verify-*.mjs`, the six offline app gates and `verify-mm-model`: green. Against a build of HEAD: `verify-mm`, `verify-memviews`, `verify-memshell`, `verify-memdetail`, `verify-memphone`, `verify-hydrate`, `verify-allreal-dom`, `verify-degraded`, `verify-legibility`, `verify-csp-dom`: green. `verify-shards` green.
- [x] §7 complete. This file's `status:` is `done`.
- [ ] Pushed, the draft pull request into `v7` open, and its CI green on the latest commit. (Cannot be true in the commit that closes this file; the session's final message states it.)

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

status: done
archived-closed: (at the merge)
pr (into v7): #253 · https://github.com/aqua-019/satoshis-vision-v1/pull/253 (draft; predicted #253)
branch (the session's): `claude/cool-archimedes-002re6`
commits:
- `259b5a7` merge: `origin/main` into `v7` (part A)
- `3ce5558` docs(handoff): close -21, open -24 (part B)
- `5728a8f` feat(mempool): the data layer (part D)
- `52d1c48` feat(mempool): strip, chrome row, ribbon, forecast (parts E, F)
- `85c87e5` feat(mempool): the `?mm=1` door (part C)
- `c0a861e` test(mempool): both gates and the chunk's ceilings (part G)
- `4f8527b` fix(mempool): design review round 1
- `0debf89` fix(mempool): design review round 2
- `54e55f8` docs(handoff): first close
- `1b61e7e` test(gates): `verify-memdetail` waits for the pool count (Amendment 1, item 1)
- `7e9aac9` fix(mempool): the pool's age (Amendment 1, item 2)
- then this closing commit
base SHAs (v7, main): `659ab8b033b0b7719db13011627d4eb8f10f46f3`, `17b46908116ed76c537a21f3519c0911802c64f7`. Re-fetched before the push and unchanged.
node version(s): v22.23.5 locally. CI uses the workflow's own.
merge (paths merged cleanly on both sides · conflicts and the rule applied):
- No conflict; rules 3 to 6 were not needed. Nothing was edited by hand.
- From `main` (8 paths): `api/_record-core.js`, `api/_tests/verify-record.mjs`, `api/cron/record.js`, `api/feeds.js`, `app/src/data/siteVersion.ts` (`SITE_PR` 252, label still `v6 · r0`), handoffs -22 and -23, `handoffs/LOG.md`.
files added or changed (leaving out what the merge brought):
- `app/src/moneromempool/model.ts` (new): the pure model.
- `app/src/moneromempool/reads.ts` (new): every request the page makes.
- `app/src/moneromempool/mm.tsx` and `moneromempool.css` (new): the page and its own stylesheet.
- `app/src/pages/MempoolPage.tsx`: the door.
- `app/src/data/usePolling.ts`: a fourth tier, `record`, 60 s. The other three are unchanged.
- `app/verify-mm-model.mjs`, `app/verify-mm.mjs` (new); `app/verify-bundle.mjs`, `app/package.json`, `app/scripts/ci-shards.mjs`.
- `app/verify-memdetail.mjs`: `open()` only (Amendment 1, item 1). No assertion changed.
the door (how the key is read · why there is no hydration mismatch):
- `params.get("mm") === "1"`, tested after Classic's hooks and before its JSX. Any other value falls through to Classic.
- `main.tsx` hydrates only a URL with an empty query string, so a `?mm=` URL always boots with `createRoot`: there is no prerendered markup to mismatch.
- Without the key nothing changed: `dist/live/mempool/index.html` is identical to a build of `3ce5558` once chunk hashes are normalised (67,680 bytes, 0 differing lines), and `verify-hydrate` is green.
readers (route · cadence · what pauses it):
- `/api/xmr/mempool/queue` · the pool's own tier (3 s) · a hidden tab.
- `/api/feeds?src=blockrecord` and `?src=blockfees` · 60 s, together · a hidden tab.
- `/api/xmr/block/H` · once per arrival, only when a queue answer taken while H − 1 was newest is at most 150 s old.
- The page's one-second clock also stops while the tab is hidden. `verify-mm` proves that no read runs then; the clock's stop is by reading.
model cases in verify-mm-model (name · the probe that failed it): 132 assertions in 14 groups. 122 single-defect mutants were run on isolated copies; every assertion was red under at least one, and every mutant reddened something. One example per group:
- 1 the queue answer · seven projected blocks accepted
- 2 the record feeds · the field list compared as a set
- 3 the queue's state · a held answer passed off as live
- 4 the unavailable page · MEMPOOL defaults to 0
- 5 no model, a cut list, a partial read · a partial read passes as whole
- 6 the strip · fill measured against the limit; the oldest of the timed rows standing for the whole pool; a first sighting read as the transaction's age
- 7 the ribbon · the unlock line hard-coded at 10; a mean from 29 rows
- 8 mined slabs · a missing fee row borrows its neighbour's
- 9 the audit marks · the recorded audit wins
- 10 the differential · see below
- 11 which projection audits a block · the latest always used
- 12 formatters and forecast · an empty floor reads 0
- 13 source · the mockup's price in the page; a selector outside `.mm`
- 14 contract · the API renames `fee_tier`, or stops saying `truncated`
browser cases in verify-mm (name · the probe that failed it): 99 assertions in 11 sections. Nine defective builds (about 50 planted defects) on isolated copies; every assertion was red under at least one, and the control build was green. One example per section:
- §1 the door · any spelling of the key accepted; a link in `index.html`
- §2 the strip · order reversed; a value altered
- §3 the ribbon · the wrong fees; a tab stop on a slab
- §4 the forecast · seven cells
- §5 the switch · it writes the URL
- §6 arrival · opacity added to the stroke; the block read twice; an audit dropped by the next block
- §7 reduced motion · both guards removed
- §8 item 6 · MEMPOOL reads 0; the stale mark missing
- §9 cost · the queue read twice a tick; a read while hidden
- §10 legibility · 11 px text, a cut label, a line through a figure, low contrast on a hot slab
- §11 hygiene · an image from another host; hydration forced
audit differential (fixtures · result): `auditSession(projectionOf(answer))` equals `auditBlock(snapshot(projection))` on seven shared fixtures: an ordinary block, a partial projection, an empty block, nothing matched, another block's projection, one 151 s old, and an unreadable id.
source words (added to ProvSource or not · where each is used): `ProvSource` is unchanged. The page has its own chip words: node, network, model, derived in the strip; node, network, model, recorded, session in the chain cell's header.
where the model's assumptions are shown: in the projected slab's `title`, and in a disclosure under the forecast ("the projection's assumptions") that the slab points to with `aria-describedby`.
which wire field a mined slab's weight is: `block_weight` from `/api/xmr/blocks`.
gate re-judgment (who · verdict): the lead, against the probe transcripts · ACCEPTED. The new assertions in `verify-bundle` (8) were each shown red: by the inflate hook, and by two builds that merge the page back into Classic's chunk, where the original ceilings also go red. `verify-memdetail`'s new wait was shown both ways: with Classic's script held back 5 s, the old gate gives CI's `{}` and five failures on `3ce5558` and on this branch, and the new one is green on both; with the stats removed from the page, the new gate fails the same five by name and passes its other five.
gates (name · result), on `7e9aac9`, the final code commit, with `.perf/build-sha.txt` equal to it:
- `typecheck` 0 · `build` 0 · `verify:static` 0 · `verify:bundle` 41/0. `npm ci` was not re-run at the end: no dependency changed, and CI runs it.
- `api/_tests`: all 14 green (bounded, codebase 39, cors 25, feeds, history, markets, nodehealth, nodes 106 with 12 fixtured and 1 skipped, queue 30, record 118, releases-pipe 83, status 33 with 6 fixtured, tx-parse, x 73).
- Offline app gates: tiers, cbpending 27, stale, confirmations, txdetail, feedcache, mm-model 132, shards 24: green.
- Against the build: mm 99, memviews, memshell, memdetail, memphone 451, hydrate 29, allreal-dom, degraded, legibility, csp-dom 35: green.
- memdetail 10/10, with its new wait.
- CI on `54e55f8`: every job green but shard 2, on `verify-memdetail` alone (§8). CI on the latest commit: see the pull request.
bundle (before → after · the new chunk and its ceiling):
- `lazyJsRaw` 822,149 → 822,483 (ceiling 822,500, unchanged; 17 B left). `totalJsRaw` 1,089,318 → 1,089,663. CSS gzip 20,087 → 20,087. Chunks 66 → 67.
- Classic's `MempoolPage` chunk grew by 0.2 kB gzip, under the 1 kB limit.
- The new chunk `mm-*.js`: 29,314 B raw, 9,897 B gzip; ceilings 33,424 and 11,264. Its stylesheet: 3,204 B gzip; ceiling 3,685. Each ceiling is the measurement at `0debf89` plus 15% and was not moved for Amendment 1.
deps added: none.
deviations from spec (L2 accepted 1, 2 and 3 in Amendment 1):
1. **The new chunk is counted apart from three existing totals.** `lazyJsRaw`, `totalJsRaw` and the CSS total had 351 B, 1,682 B and 413 B of room, so a chunk with its own ceiling could not also sit inside them. `verify-bundle` leaves the page's one script and one stylesheet out of those totals, and only while they are one lazy chunk that no route loads and no prerendered page links. If that stops being true they count again. No ceiling number was changed.
2. **A failed queue read keeps the last good answer** (up to 150 s). Item 6's first bullet read alone would blank the figures on one failed read; its second bullet speaks of "the last good queue answer" and its age. The held answer is marked at once with the cause and its age.
3. **Which projection audits a block.** The live feed learns of a block up to 15 s late, so the latest answer tagged for H can already be the pool after H. The page uses the latest one that still lists a transaction the block mined, and shows no session audit when none does.
4. A record feed that stops answering keeps its last rows for 180 s, then its figures are em-dashes.
5. The strip is also marked when the block list or network read is failing, and the queue figures when `pool_complete` is not `true`.
6. Item 7's age of the oldest `seen` is replaced by Amendment 1's rule: only when every listed row has one, and "first seen here" when the times are this site's own.
7. `CONF_UNLOCK` is passed in by the door and the page file is `mm.tsx`, both to keep Classic's chunk small.
differences from the mockup (what · why):
- Slabs are 112 px at every width, not 112/104/94: five rows of 12 px text need it.
- The strip lays out by the width it has, not the window's, because the site's side rail takes 260 px. Its second lines wrap instead of being cut.
- The dashed line is placed at median ÷ limit from the network's figures, and means only the median: the projected slab's fill is a tint.
- Text on a slab is full ink, for contrast on a hot, full block. The rate is not orange.
- The queued slab's caption is "overflow".
- The slabs' top and side faces are cut with `clip-path`, not skewed, so nothing is transformed at rest.
scope sweep:
- `git diff --stat origin/v7 HEAD` over `app/src/styles.css`, `app/src/mempool`, `vercel.json` is empty, and over `api` it shows only what the merge brought.
- `git grep -n "fonts.googleapis\|fonts.gstatic" -- app/src` prints nothing.
- Not touched: `handoffs/LOG.md` (beyond the merge), `SITE_*`, `CLAUDE.md`, `.claude/`, `_TEMPLATE.md`, `docs/v7-mockups/`, the view registry, every Classic gate.
- `app/scripts/verify-all.mjs` needed no edit: it reads both chains from `package.json`, so both gates are in its run.
- Nothing was pushed to `main` or `v7`, and no Vercel deployment was made by hand.
LOG-LINE:
- XMRIRISH-20261221-24 · done · v7 — MM-1 MoneroMempool begins: `/live/mempool?mm=1` shows the vitals strip, the chain ribbon and the eight-block forecast on live data, with a session audit of each arriving block; Classic unchanged and nothing links to the key; `verify-mm-model` 132 and `verify-mm` 99, each assertion probed; `verify-memdetail` waits for the stats instead of 2,600 ms; `main` synced (#252) · PR #253
NOTES (for MM-2: what the projected block will need from this data layer):
- `QueueAnswer.rows` already holds every listed transaction with id, weight, fee, rate, tier, seen and seat; block 1 is `block === 1`. `reads.queue.last` is the held answer and `queueStatus` its state.
- **The queue answer has no tip height.** For up to 15 s after a block, the projected slab can carry the next block's content under the height just mined. One field on `/api/xmr/mempool/queue` (the tip the pool was read at) would close this and make deviation 3 unnecessary. L2 is putting it in a `main` handoff.
- `useMmReads` takes the newest height as an argument; add readers there, so the page's requests stay in one file.
- `lazyJsRaw` has 17 B left. Anything added to Classic's `MempoolPage` chunk needs that ceiling decided first; the page's own chunk has about 4.3 kB raw.
- The site's side rail shows the block count (newest + 1) as BLOCK HEIGHT; this page shows the newest block. Both are right and they differ by one on screen.
- `app/verify-shards.mjs` keeps its floor at 49; the count is now 50.
open questions: none.

## 8 · LOOP FEEDBACK

<entries, dated, minimal context>

- 2026-12-21 · **fix round 1** (`4f8527b`) · source: `design-reviewer` on `c0a861e`, 2 blockers and 10 should-fix. A held queue answer was silent about a failed read (CORRECTED: marked at once; the em-dash reading of item 6 was not taken, see §7 deviation 2). Text on a hot, full slab fell to 3.4:1 (CORRECTED, now gated at 4.5:1). A missing fee row drew the coldest heat; a tiny fee printed as 0.0000; a failing chain read was not marked; an unknown target had a default; the ribbon could not be scrolled from the keyboard; the band had no words; a block landing during an audit read dropped that audit (all CORRECTED).
- 2026-12-21 · **fix round 2** (`0debf89`) · the same reviewer on round 1: 1 blocker, 1 should-fix. A pool read in part (`pool_complete` not `true`) showed its count, fee and fill as whole (CORRECTED: marked). Transactions the model seats nowhere are now counted in the chain cell.
- 2026-12-21 · round 3 · the same reviewer on `0debf89`: APPROVE, no blocker and no should-fix, three nits left as they are (the partial mark shares the stale mark's colour; with no model the left-out count is not given; the count and the weight differ by the left-out rows, said in the chain cell and not on MEMPOOL). Blockers by round: 2, 1, 0. A further round would most likely find wording.
- 2026-12-21 · DEFERRED · a missing `tx_count` on `/api/xmr/blocks` becomes 0 in the shared feed's mapper (`app/src/data/map.ts`), so a mined slab would read "0 tx". The mapper also feeds Classic, which is out of scope.
- 2026-12-21 · DEFERRED · the queue answer carries no tip height (§7 NOTES).
- 2026-12-21 · The recorder and the session differ on one kind of transaction: one flagged as a double spend is not in the queue's list, so if it is mined the session counts it as unseen and the recorder as pulled. ▲ is the same either way.
- 2026-12-21 · WEIGHT is labelled NETWORK as item 7 says. The site's `ProvSource` uses NETWORK for the census of other nodes, and this figure comes from the site's own node.
- 2026-12-21 · Three assertions were found inert by the probes and fixed: a 29-row fixture that read its size from the model's own constant, an audit fixture with nothing unseen, and tier counts that read the same reversed.
- 2026-12-21 · **CI red on `54e55f8`** · shard 2, `verify-memdetail`: the first cold load read `{}` after a fixed 2,600 ms sleep. Not caused by this branch: L2 got the same five failures on `659ab8b` by reading before the stats render, and the lead got them on `3ce5558` by holding Classic's script back 5 s. That runner was stalling before any gate ran (`vite build` took 13.2 s, against 2.0 s on the base run). At normal speed Classic's stats appear 184 ms after `load` here and 162 ms on the base.
- 2026-12-21 · **Amendment 1** (L2) · item 1, `verify-memdetail` (`1b61e7e`). The wait is on the `mempool` stat rather than on any stat: the other pool stats render with it, while `eta` comes from another feed and could satisfy "any" alone. Item 2, the pool's age (`7e9aac9`). Item 3, deviations 1, 2 and 3 accepted. The amendment came from live data, which this session could not reach: 4 of 26 rows had a time, all of them this site's own.
- 2026-12-21 · For L2 · the queue route says `receive_time_source: "node"` when at least ONE transaction carries the node's time. The rest of that pool can still be this site's sightings, so an age labelled "old" may be a first sighting. `model.tiebreak` is `first_seen` in that case, so the wire can already tell the two apart. Not acted on: Amendment 1 names `receive_time_source` only.
