/**
 * api/cron/record.js — `/api/cron/record`, the sole writer of the pool,
 * chain and block history the V7 visuals read: one pool sample a minute, one
 * chain sample an hour, one long-term chain point a day, a few seed headers an
 * hour until the chain's whole history is covered at 15,000-block spacing,
 * one row per mined block with one row per UTC day built from those rows, one
 * fee row per height from the fees cursor up to the newest recorded block (what
 * its transactions paid), and one attribution row per block it fetched (which
 * registry pool the block was proven to be paid to).
 *
 * Scheduled sampler guarded by `CRON_SECRET` (fail-closed). It calls the node
 * cascade that `api/xmr.js` already owns (`readPool` + `shapeMempool`,
 * `getVerifiedTipInfo`, `rpc`, `rpcHttp`) and writes seven versioned blobs to the
 * store; `api/feeds.js` (`?src=poolrecord`, `?src=chainrecord`,
 * `?src=blockrecord`, `?src=blockfees`, `?src=blockattr`) serves them with ZERO
 * node calls and zero GitHub calls. This job makes no GitHub call at all.
 *
 * ── A ZERO AND A FAILURE ARE DIFFERENT ────────────────────────────────────
 * A pool the node listed and found empty is a real zero and is recorded. A pool
 * list the node could not give — or four fee tiers it did not give — is not
 * recorded at all: that minute is absent from the series. Nothing is
 * interpolated, smoothed, carried forward or defaulted, and a failed node call
 * is never turned into a number.
 *
 * ── NEVER LOSE STORED DATA ────────────────────────────────────────────────
 * A run may only APPEND, and drop from the front at a cap. A store that cannot
 * be read (error, unconfigured) stops the run with a 500 before any node call
 * and before any write. A stored 1-minute blob of the wrong shape stops the run
 * the same way. A 10-minute or chain blob that cannot be read, or has the wrong
 * shape, is never written: that part reports `failed` and the run answers 500,
 * while the pool minute already sampled is still written to the 1-minute blob
 * (with `meta` not advanced for the failed part), because a pool minute cannot
 * be rebuilt later. An empty store (key absent)
 * starts a new blob. The 10-minute and chain blobs are written BEFORE the
 * 1-minute blob, so the 1-minute blob's `meta` (the times that let a normal
 * minute skip reading the other two keys) never records a write that did not
 * happen; and `meta` is only a hint — when it is stale the blob it points at is
 * authoritative and `meta` is corrected from it. The one exception is
 * `meta.lastFees`, a cursor that may sit above the newest fee row (a passed
 * height moves it without a row): the higher of the two is used.
 *
 * ── THE BLOCK RECORD (XMRIRISH-20261221-22) ───────────────────────────────
 * What is recorded. One row per mined block, `BLOCK_FIELDS` order: the block's
 * own height, the miner's header timestamp, this job's clock (`seen`), weight,
 * transaction count, reward, difficulty, the number of outputs in the miner's
 * transaction, and six audit columns. One row per UTC date of `seen`, built
 * from those rows, in the days blob. `api/feeds.js?src=blockrecord` serves both.
 *
 * The gap rule. On a run whose pool part ran, `top` is the newest existing
 * block (`get_info.height - 1`, from the run's verified tip). With no recorded
 * block, only `top` is recorded. Otherwise the heights in `(last, top]` are
 * recorded OLDEST first, `BLOCKS_PER_RUN` of them a run, so the blocks of an
 * outage are caught up over the next runs and none is left out: rows are only
 * ever appended, and a height passed over would stay a hole. Only heights that
 * have already left the newest `BLOCKS_MAX` are passed over. While it catches
 * up, a new block waits its turn: its row comes late, with the time it was
 * recorded as `seen` and no audit, and a run with no new block still reads and
 * writes the blocks blob. A block no node can serve holds the ones after it back
 * until one can, or until it has left the newest `BLOCKS_MAX`. `last` is the
 * newest row in the blocks blob (authoritative) and falls back to
 * `meta.lastBlock` (a hint) only when the blob's newest row is unusable. A
 * minute with no new block reads nothing and writes nothing extra. Each height
 * is one `get_block` by height raced against the run's deadline; the first one
 * that fails ends the part and later heights wait for the next run. Write
 * order: days blob (only when a UTC date has finished), blocks blob, then the
 * attribution and fees blobs, the 10-minute and chain blobs, and the 1-minute
 * blob last. `meta.lastBlock` advances only to the last height whose row was
 * written, and only in the 1-minute blob that is written last; the one other
 * thing that moves it is a correction to the blocks blob's newest row (the blob
 * is authoritative): where the hint is absent or above that row (the re-anchor
 * rule below), and where it is below it on a run with no newer block to fetch.
 * An unreadable or wrong-shape blocks or days blob is never overwritten: that
 * part reports `failed` and the run answers 500, while the pool minute is still
 * written.
 *
 * The two guards. The verified tip comes from a node, so the record does not
 * follow it blindly. A stored record more than `BLOCK_AHEAD_MAX` (30) blocks
 * ABOVE the tip (judged on the blob's newest row ONLY, and only when that row is
 * valid: a `meta.lastBlock` that far ahead of the tip with no usable row is a
 * first run, which is the reset below), or a tip more than `BLOCK_AHEAD_MAX` plus
 * one block per `BLOCK_RATE_S` (30 s) elapsed since the newest stored row was
 * seen ABOVE that row (the catch-up rule below aside), answers `failed`: 500
 * with `error: "block tip refused"`
 * (unless the run also failed otherwise: any failed store write answers `store
 * write failed`, a failed coarse or chain part `store read failed`), so the
 * alarm is loud; no `get_block`; nothing written for blocks or days; and the
 * attr and fees parts are held at `skipped` for that run. A `meta.lastBlock`
 * more than `BLOCK_AHEAD_MAX` ahead of the tip is never trusted for a skip: the
 * blob decides. Operator reset: delete `xmri:record:blocks:v1`. What the next run
 * does depends on `meta.lastBlock`. More than `BLOCK_AHEAD_MAX` above the tip (or
 * absent): the run reads the empty blob and records only the newest block.
 * Otherwise (a hint at or below the tip, or up to `BLOCK_AHEAD_MAX` above it) the
 * record goes on from the hint: a hint at or above the tip answers `notdue`
 * without reading the blocks blob until the tip passes it, and a hint below the
 * tip reads the empty blob and records the heights after the hint.
 * The catch-up rule. In a catch-up the newest row was seen a minute ago and mined
 * hours ago, so counting from `seen` would refuse the honest tip. A row recorded
 * more than `BLOCK_LATE_S` (20 min) after its header time is counted from that
 * time instead: the earliest one among the rows of its run, which share `seen`,
 * because a miner may date a block up to two hours ahead and one such header
 * would stop the catch-up. The header time is a node's word, so it buys no
 * leap: such a run starts at the very next height, `BLOCKS_PER_RUN` at most, and
 * passing over heights needs the count from `seen`. A node that forges it can
 * therefore grow the record by three rows a run, where a lie inside the jump
 * bound could always move it by thirty and more, and it loses the 500 of that run.
 * The re-anchor rule. A run that finds the record started over treats it so,
 * whichever run finds it. That is any of three conditions: the blocks blob has
 * no usable newest row and the hint is absent or more than `BLOCK_AHEAD_MAX`
 * above the tip (a first start, or the reset above); the 1-minute blob holds no
 * hint at all; or the blob's newest row is BELOW `meta.lastBlock` (the blob is
 * authoritative: `meta.lastBlock` is only ever written after it, so the record
 * was started over underneath the 1-minute blob). Where the blob has a usable
 * newest row the run also sets `meta.lastBlock` to it. Such a run sets
 * `meta.lastFees` to just below the oldest recorded block (null when that is
 * block 0) and clears `meta.lastAttr` (a run that leaves no block row in the
 * record moves neither: the next one does), so a cursor that sat above the new
 * record cannot hold the fees part back, and the first recorded block still
 * gets its FEE row when this run's fees part is skipped, fails or cannot read
 * its blob. The fees blob's newest row still wins where it is higher. Only the
 * fee row is guaranteed: clearing `meta.lastAttr` keeps a stale hint from
 * calling new heights already judged, and a height whose attr part was skipped
 * or failed gets no attribution row and is never back-filled, the attribution
 * blob always deciding. Because the finding does not depend on this run's own
 * 1-minute write, a reset or first start whose own 1-minute write failed is
 * found again by the next run that reads the blocks blob, which sees a blob
 * below the same stale hint, or still no hint. Normally that is the very next
 * run; but a stale hint at most `BLOCK_AHEAD_MAX` above the tip answers
 * `notdue` without reading the blob until the tip passes it, and blocks mined
 * during that wait can stay without a fee row. Only a run whose tip is not
 * refused re-anchors, so a node's answers alone cannot trigger it.
 * Delete `xmri:record:blockfees:v1` and `xmri:record:blockattr:v1` with the
 * blocks blob: otherwise fee and attribution rows keyed above the re-anchored
 * block record are refused (500) once they sit more than `BLOCK_AHEAD_MAX` above
 * it, and are waited out (`notdue`) below that, because only newer heights are
 * ever appended. (That same run sets `meta.firstBlock` from the re-anchored blob.)
 * Reset only once the verified tip is honest again: a
 * reset taken while a lying node answers re-anchors on its tip. Residual: the
 * very first run (empty blob, no hint) has no anchor and accepts the verified
 * tip as given, and a node that stays the tip source can still lead the record
 * ahead inside the jump bound, after which the guards answer 500 until reset.
 *
 * The snapshot and the audit. After the block part, the job projects the
 * pool it just read (`projectQueue` from `api/_queue.js`, the node's own
 * `block_weight_limit` halved) and keeps the 16-hex-character prefix of every
 * pending transaction id — block 1 apart from the rest, in queue order — as
 * `snap` in the 1-minute blob. It is recomputed on every run whose pool part
 * ran, so a failed block fetch never keeps an old projection alive, and it is
 * `null` when the pool list is not `ok`, the node gave no block weight limit,
 * or a block landed between the pool read and the verified tip. A block row
 * carries an audit only when the snapshot the blob held at the START of the
 * run is the projection of that very block (`snap.height === height`) and is
 * at most `SNAP_MAX_AGE_S` (150) seconds old: `projected` (block 1's size),
 * `matched`, `left_out`, `pulled` (mined, but placed deeper or nowhere),
 * `unseen` (mined, not in the projection), `age`. Otherwise all six are null.
 *
 * ── THE BLOCK FEES (XMRIRISH-20261221-23) ─────────────────────────────────
 * What is recorded. One row per height from the fees cursor up to the newest
 * recorded block, `FEE_FIELDS` order, including heights in a gap of the block
 * record (this part reads each height): the block's own height (the key that joins
 * a row to `src=blockrecord` where that height has a block row), its transaction
 * count, the fees those transactions paid in total (piconero), their blob bytes,
 * the transactions and bytes in each of the node's four fee tiers, the lowest,
 * median and highest fee rate (piconero per byte, floored), and the four tier
 * floors the row was classified against. `api/feeds.js?src=blockfees` serves them.
 *
 * COMPLETE OR ABSENT. A row is built only from a block whose EVERY transaction
 * was read: the transaction ids come from the block's own `get_block` (the
 * answer must hold exactly the header's `num_txes` of them, each a 64-character
 * lower-case hex id, no id twice), each batch of `TX_BATCH_SIZE` (100) is one
 * `/get_transactions` with `decode_as_json`, and the answer must hold exactly
 * as many entries as were asked, each one of the ids asked, none twice, none
 * still in the pool, none from another block, each with a fee that is a
 * non-negative integer and a blob size that is a positive integer. Anything
 * else — a short answer, a stranger, a missing fee, a lost race with the
 * deadline — gives that height no row (whether the part goes on or stops there:
 * the three outcomes below). A block claiming more than `FEES_MAX_TXS` (2,000)
 * ids gets no row and costs no `/get_transactions`. A row is never built from
 * part of a block, never estimated, never carried forward.
 *
 * The gap rule (XMRIRISH-20261221-25: a run without a usable answer delays a fee
 * row, and the row is given up only once its block is more than `FEES_RETRY_BLOCKS`
 * old). The fees part follows the attr part: it works up to the newest height the
 * block record holds AFTER this run's block part (`meta.lastBlock`), OLDEST first
 * from a cursor. `last`, the cursor, is the
 * higher of the newest stored fee row's height (authoritative) and `meta.lastFees`,
 * which is now a CURSOR and so may sit above the newest row (a passed height moves
 * it without a row); the hint counts only while it is not more than
 * `BLOCK_AHEAD_MAX` above `meta.lastBlock`, and a blob written before this part
 * has none (it reads as null). The newest row's height is read whether or not the
 * row is valid: it is the key `appendFeeRows` compares with, so a damaged newest
 * row above the cursor holds the cursor at its height (`notdue` until
 * `meta.lastBlock` passes it, then rows resume above it) instead of making the
 * part read the same heights every minute for ever, each row refused at the
 * append. A row more than `BLOCK_AHEAD_MAX` above `meta.lastBlock` is refused (below).
 * With no cursor yet (a store that has block rows but neither a fees hint nor a
 * fees row, or a block record whose oldest row is block 0), only the newest block
 * is tried; if that attempt ends in RETRY (below) the cursor is set to the height
 * just below it (`lastBlock - 1`, never a negative: with `lastBlock` 0 it stays
 * null), so the next run asks for that height again instead of starting at the
 * then-newest block. A run that found the record started over (a first start, a
 * reset, a 1-minute blob with no hint) does not come here unless the oldest
 * recorded block is 0: the re-anchor rule (THE TWO GUARDS) has already set the
 * cursor to just below it, so the first recorded block gets its fee row even when
 * this run's fees part is skipped, fails or cannot read its blob.
 * Otherwise the heights from `max(last + 1, floor, lastBlock - (FEES_MAX - 1))` up
 * to `lastBlock` are done, at most `FEES_PER_RUN` (2) of them, oldest first. `floor`
 * is the block record's oldest row: the first valid row of the blocks blob when this
 * run's block part read it, else `meta.firstBlock` (kept from the last run that did);
 * catch-up never reads a height below it. With no floor known yet the part
 * answers `skipped` before any store read and learns it on the next run whose
 * block part reads the blocks blob. The third term is the oldest row of a full ring
 * that ends at `lastBlock` (`FEES_MAX` is 240; the block record keeps 720): an older
 * row would be dropped again before the record is current, so a cursor left further
 * behind skips to it and the heights between get no fee row (XMRIRISH-20261221-26).
 * Each height ends in one of three outcomes:
 *   ROW   a fee row was built: it is appended and the cursor moves to it.
 *   PASS  the BLOCK itself cannot give a row, so it is passed at once and not
 *         asked for again (the cursor moves past it, no row; the pass lives
 *         only in `meta.lastFees`, so a failed 1-minute write or a re-anchor
 *         can make it asked for once more): its id list is not exactly its
 *         `num_txes` ids, it claims more than `FEES_MAX_TXS`, an id is not a
 *         lower-case 64-hex id or is twice, or every transaction was read and
 *         `feeRow` still refused the numbers. A node answer that carries no id
 *         list, or one of the wrong length, counts as the block's own list and
 *         is passed too (it cannot be told apart).
 *   RETRY the NODE did not give a complete answer: no `get_block`, a lost race,
 *         a `/get_transactions` that is null (no node answered, or each answer was
 *         over `MAX_TX_LIST_BYTES`), late, cut by `FEES_END_MS` or
 *         short, or an entry that is a stranger, a repeat, still in the pool,
 *         from another block, or without a fee that is a non-negative integer or
 *         a blob size that is a positive integer (checked PER ENTRY, so a
 *         pruned or partial answer is a RETRY, never a PASS). The part stops
 *         there and the height is asked again next run. Once it is more than
 *         `FEES_RETRY_BLOCKS` (30) blocks below `lastBlock` AND was the first
 *         height this run tried, it is PASSED instead (the cursor moves past
 *         it); the part still stops for this run. A height is passed only after
 *         a run that began with it: the second height of a run gets only the
 *         time the first left, so a RETRY there says nothing about the node and
 *         the height is merely stopped at, and the next run starts with it.
 * The loop-top check at `FEES_END_MS` stops BEFORE trying a height: no pass, no
 * cursor move (with no cursor yet it is set to `lastBlock - 1`, as after a
 * RETRY). A minute with nothing pending reads nothing and writes nothing extra:
 * `meta.lastFees` is equal to `meta.lastBlock` (or up to `BLOCK_AHEAD_MAX`
 * above it) and the part answers `notdue` before any store read; a minute with
 * no new block but a cursor that lags is pending fee work (it reads the fees
 * blob and asks the node). A hint more than `BLOCK_AHEAD_MAX` above
 * `meta.lastBlock` is never trusted: the blob decides, and an empty blob
 * restarts the fees record at the newest block. A fees blob whose newest stored
 * ROW (its height, valid or not) is more than `BLOCK_AHEAD_MAX` above
 * `meta.lastBlock` answers `failed`: 500 `block tip refused` (unless another
 * part failed otherwise), no node call, nothing written.
 * The part reuses the block part's own `get_block` answer for a height it just
 * fetched (the normal case: no second `get_block`); a height the block part did
 * not fetch costs one.
 *
 * The fees part runs only on a run whose pool part ran, whose block part did not
 * refuse the tip, whose pool read gave the node's four fee-tier floors (the same
 * floors the pool sample stores as r0..r3), and while under
 * `FEES_START_BUDGET_MS` (25 s) of the run have elapsed; otherwise `skipped` and
 * it reads nothing. `skipped` is also the answer of a run that wrote no row: the
 * first height it tried got no usable node answer, or it only passed heights
 * (the cursor moved), so `fees=skipped` can stand beside an appended pool part.
 * That does not by itself mean a slow node. The cause measured on production on
 * 2026-12-21 was this job's own byte cap: the first batch of block 3,833,079 weighs
 * 2,111,633 bytes, 14,481 over the 2 MB every read had then, so all five nodes that
 * answered were refused (`body-too-large` in the log), the height was asked again
 * every minute and newer rows waited behind it. A batch is now read up to
 * `MAX_TX_LIST_BYTES` (8 MB); at today's block weight limit of 600,000 a batch of one
 * block stays under 6 MB (XMRIRISH-20261221-26).
 * Write order: the fees blob is written inside the part, after the attr part and
 * before the snapshot, the coarse and chain parts and the 1-minute blob;
 * `meta.lastFees` advances only to the cursor of a run whose fees-blob write
 * succeeded (at or above the newest row written) or, for a run that wrote no row
 * and only PASSED heights, to the cursor with no fees-blob write, or, for a run
 * with no cursor yet whose one height ended in RETRY, to `lastBlock - 1` with no
 * fees-blob write; it is also corrected to the cursor the blob and a trusted hint
 * give (up to the blob's newest row) on a run with no height due, and set by the
 * re-anchor rule (THE TWO GUARDS) to just below the oldest recorded block; and
 * only in the 1-minute blob that is written last. A failed fees-blob write moves
 * no cursor. An unreadable or wrong-shape fees blob is never overwritten: the
 * part reports `failed` and the run answers 500, while the pool minute and the
 * block rows are still written. A run where nothing could be built writes
 * nothing and is not a failure.
 *
 * ── THE BLOCK ATTRIBUTION (XMRIRISH-20261221-25) ──────────────────────────
 * What is recorded. One row per block this run fetched, `ATTR_FIELDS` order:
 * the block's own height (the key that joins a row to `src=blockrecord` and
 * `src=blockfees`), the pool the block was proven to be paid to (a registry id,
 * `p2pool`, or null), the evidence (`viewkey`, `shape` or null), the index of the
 * registry wallet that proved it, the coinbase output count, the first 8 tags of
 * the extra field's tag order (a longer order is cut, never refused: a readable
 * coinbase gets a row, except one of more than `MAX_PAYOUT_OUTPUTS` (256)
 * outputs that is not P2Pool-shaped, which is not examined), the extra-nonce
 * length and the number of merge-mining tags (both facts of the whole field),
 * and `rv`, the registry version that judged the row. The proof is
 * `api/_viewkey.js`'s (`proveCoinbase`, from the miner transaction alone, against
 * the registry of `api/_pool-keys.js`); `pool: null` means nothing on the block
 * proves a pool — it is not "solo". `api/feeds.js?src=blockattr` serves the rows,
 * the public registry (never a view key) and a summary.
 *
 * COMPLETE OR ABSENT, NEVER RE-JUDGED, ZERO NODE CALLS. A row is built only when
 * the miner transaction of that block's own `get_block` answer parses and
 * `proveCoinbase` returns a result that passes `attrRowValid`; an unreadable
 * miner transaction gives that height no row. A written row is never changed:
 * the ring is append only, capped from the front at `ATTR_MAX` (240, about 8
 * hours), and a later registry version judges only later blocks. The part judges
 * ONLY the heights in `blockAnswers` — the `get_block` answers the block part
 * fetched in this very run, each kept once it is the asked height's block and
 * before the block row's own checks, so an attribution row can exist for a height
 * whose block row was refused or not written — and makes no node call of its own
 * (never `rpc`, `rpcHttp`, `readPool` or the tip): a height the block part did
 * not fetch gets no row and is never back-filled.
 *
 * The hint and the blob. The part follows the block part and precedes the fees
 * part. A run whose pool part ran but whose block part fetched nothing answers
 * `notdue` with no store read and no write. Otherwise `meta.lastAttr` (a hint:
 * the newest height this part wrote or found already judged, cleared by the
 * re-anchor rule; absent in a blob written before this part, which reads as null)
 * answers `notdue` before any
 * store read when it is at or above every judged height; a hint more than
 * `BLOCK_AHEAD_MAX` above `meta.lastBlock` is never trusted. Else the blob is
 * read: its newest row (authoritative when it is valid) says which heights are
 * judged already, the hint only when that row is not usable. An unreadable or
 * wrong-shape blob is never overwritten: the part reports `failed`, the run
 * answers 500, and the pool minute and the block rows are still written. A
 * valid newest row more than `BLOCK_AHEAD_MAX` above `meta.lastBlock` is
 * refused the way the fees record is (`failed`, nothing written, `block tip
 * refused` unless another part failed otherwise). `skipped` is what a refused
 * tip (nothing read), the 40 s start budget, a run whose pool part did not run,
 * or new blocks with no readable miner transaction among them answers.
 *
 * Write order. Days blob (only when a UTC date has finished), blocks blob, THEN
 * the attr blob (after the block part, before the fees part), the fees blob, the
 * 10-minute and chain blobs as before, the 1-minute blob last. `meta.lastAttr`
 * advances only to the newest height whose row was written (or is corrected to
 * the blob's newest row when nothing new is due, or cleared by the re-anchor
 * rule), and only in the 1-minute blob that is written last. `meta.firstBlock`,
 * the block record's oldest row (the fees part's floor), is kept the same way.
 *
 * ── HEIGHT CONVENTION ─────────────────────────────────────────────────────
 * `height` in every pool and chain sample is `get_info.height` exactly as
 * `/api/xmr/network` reports it: monerod's block COUNT, the height the NEXT
 * block will have. The newest existing block is `height - 1`. The blocks since
 * the previous hourly sample are therefore the block heights
 * `prev.height … top.height - 1`, fetched with one `get_block_headers_range
 * { start_height: prev.height, end_height: top.height - 1 }` (the
 * `end_height: now - 1` idiom of `historyHeaders` in api/xmr.js), and
 * `nb = top.height - prev.height`. Seed points are real block headers in
 * block-height space, so the seed plan runs to `top.height - 1`.
 *
 * ── THE BUDGET, STATED ────────────────────────────────────────────────────
 * Node calls (JSON-RPC/HTTP to monerod through the existing cascade; the first
 * healthy node answers):
 *   per minute, pool part: readPool (what handleMempool wraps) = get_info + get_transaction_pool_stats
 *     + get_fee_estimate + the pool list (1 `/get_transaction_pool` on an
 *     unrestricted node; on a restricted node `/get_transaction_pool_hashes` +
 *     ceil(txs/100) batched `/get_transactions`) -> >= 4; getVerifiedTipInfo =
 *     2 get_info (primary + cross-check). ~= 6 per minute plus restricted
 *     hydration batches; cascade fallbacks only on failure. The list is the heavy
 *     one: 5.4 bytes per byte of pool (measured), so 2 MB at a pool of roughly 320 to
 *     390 KB. One node is read to at most MAX_TX_LIST_BYTES (8 MB), and after two
 *     nodes over that in one read the hashes and batches are asked for instead: at
 *     most 10 batches, each to the same 8 MB a try, and those weigh more: 9.6 to 9.9
 *     bytes per transaction byte.
 *   per hour, chain part: 1 get_block_headers_range (~30 blocks) + <= 8
 *     get_block_header_by_height (seed, until complete; afterwards ~1 per ~21
 *     days as the chain passes the next multiple of 15000).
 *   per hour total ~= 60 x 6 + 1 + 8 = 369 (+ hydration batches).
 *   block part: 1 `get_block` per recorded block, and none on a minute with no
 *     block to record -> ~720 a day at the 2-minute target (<= BLOCKS_PER_RUN = 3 a
 *     run; after an outage, 3 a run until the missed ones have their rows). The pool read is the SAME read as before (`readPool` once, then
 *     `shapeMempool`): the block record adds no pool call.
 *   fees part: per recorded block, 0 extra `get_block` when the block part
 *     fetched it in the same run (the normal case), else 1; plus
 *     ceil(txs / 100) `/get_transactions` (1 for a block of <= 100 txs, 2 for
 *     101-200); <= FEES_PER_RUN = 2 blocks a run; none on a minute with nothing
 *     pending. Roughly 1-2 node calls per block, ~720 blocks a day. Worst case a
 *     run: FEES_PER_RUN x (1 get_block + FEES_MAX_TXS / TX_BATCH_SIZE
 *     `/get_transactions`) = 2 x (1 + 20) = 42, while TX_BATCH_SIZE is 100; a block
 *     claiming more than FEES_MAX_TXS ids costs its get_block and no more. A
 *     backlog (a skipped or slow run) is paid back two blocks a run at one extra
 *     `get_block` per height, because the block part's answer is gone by then (a
 *     height this run's block part fetched costs none). The 42-call worst case
 *     stands. BYTES: a `/get_transactions` answer weighs 9.6 to 9.9 bytes per
 *     transaction byte (seven blocks measured, 1.3 to 3.0 MB for the first 100 ids of
 *     each), so a block at the 600,000 weight limit is under 6 MB over all its
 *     batches and a run's two blocks under 12 MB, when the first node asked answers.
 *   attr part: 0 node calls, always (it judges the `get_block` answers the block
 *     part already holds); ~ a few ms of CPU per block (`proveCoinbase`, five
 *     registry entries).
 *   GitHub: ZERO calls from this job. The GitHub budget stays <= 28 of 60 per
 *   hour (releases <= 24 + codebase <= 4); X is untouched.
 * Store commands (Upstash REST: GET and SET only, no lists, no expiry, no SDK):
 *   per minute 1 GET + 1 SET = 2 -> 2,880/day
 *   10-minute blob: + 1 GET + 1 SET every 10 minutes -> 288/day
 *   chain blob, hourly: + 1 GET + 1 SET -> 48/day
 *   blocks blob: a run with >= 1 new block adds 1 GET + 1 SET of the blocks
 *     blob (~720 runs a day) -> ~1,440/day = ~43,200 per 30 days; a minute
 *     with no block to record adds none
 *   days blob: a UTC date change adds 1 GET + 1 SET -> 2/day
 *   fees blob: a run with a fee row adds 1 GET + 1 SET of the fees blob (~720
 *     runs a day) -> ~1,440/day = ~43,200 per 30 days; a minute with nothing to
 *     do adds none (`meta.lastFees` is the hint). CATCH-UP minutes (a fee height
 *     the node did not answer, or a backlog) add 1 GET of the fees blob each
 *     (+1 SET when a row is written) on a minute with no new block too: a height
 *     is asked again for at most `FEES_RETRY_BLOCKS` (30) blocks, ~60 minutes at
 *     the 2-minute target, so ~60 extra GETs per stuck height; if the node
 *     failed every minute of a day, +1,440 GET at most. THE NODE SIDE
 *     MULTIPLIES TOO: one stuck height of 2,000 transactions (`FEES_MAX_TXS`) is
 *     asked again on every run while it is within `FEES_RETRY_BLOCKS`, up to 1
 *     `get_block` + 20 `/get_transactions` (`TX_BATCH_SIZE` 100) a run for about
 *     60 minutes, so at most about 1,260 node calls per such height; an
 *     ordinary block costs about 2 a run. EACH CALL IS A CASCADE: a node that fails
 *     or answers over the cap is followed by the next, so a call that no node can
 *     satisfy is one request to every node (six reference nodes, and the configured
 *     one if there is one), each read up to its cap. Under the 2 MB cap that was the
 *     cost of a large block: five nodes read to 2 MB and refused is about 10 MB a
 *     minute, about 0.6 GB over the 60 minutes, and no row. The same batch read whole
 *     is 2.1 MB, once.
 *   attr blob: a run with >= 1 new block adds 1 GET + 1 SET of the attr blob
 *     (~720 runs a day) -> ~1,440/day = ~43,200 per 30 days; a minute with no
 *     new block adds none (`blockAnswers` is empty: `notdue`, no read).
 *     Traffic: the blob measures 10,908 bytes at ATTR_MAX = 240 realistic rows
 *     (~45.5 bytes a row; a row is at most ~100 bytes, so ~24 KB worst case), and
 *     each such run moves it twice: 2 x 10,908 = 21,816 bytes x 720 runs x 30
 *     days = 21,600 runs = 471 MB, ~0.5 GB per 30 days.
 *   total ~= 3,216 + 1,442 + 1,440 + 1,440 = ~7,538/day ~= 226,000 per 30 days.
 *   (The snapshot rides in the 1-minute blob that is already written every
 *   minute: no extra command.)
 *   beside it: the releases cron writes 1 SET per run (+1 GET only on a partial
 *   failure) x 144 runs/day (every 10 minutes) = 144-288/day; the codebase cron
 *   does 1 GET + 1 SET x 24 runs/day = 48/day; the X cron (every 15 minutes, 96
 *   runs/day) does 1 GET + 1 SET per run plus occasional avatar SETs only once
 *   X_BEARER_TOKEN is set and writes nothing while it is unset. All small beside
 *   this job.
 * Vercel invocations: 1,440/day = 43,200 per 30 days.
 *
 * ── RUN-TIME BUDGET ───────────────────────────────────────────────────────
 * `maxDuration` is 60 s. The chain part starts only while less than 40 s of the
 * run have elapsed (CHAIN_START_BUDGET_MS) and every chain node call is raced
 * against a 44 s deadline (CHAIN_DEADLINE_MS): losing that race is a failure
 * (null), never a partial number, and leaves the remaining store writes inside
 * the platform limit. The fees part starts only while less than 25 s have
 * elapsed (FEES_START_BUDGET_MS) and every node call in it is raced against
 * FEES_END_MS (30 s), not the 44 s deadline, so the chain part's 40 s start gate
 * survives a slow or hostile node in the fees part: losing that race means no
 * row for that height in this run, never a partial one; it is asked again. At
 * most FEES_MAX_TXS / TX_BATCH_SIZE
 * `/get_transactions` per block (20 while TX_BATCH_SIZE is 100). Its store calls
 * are bounded only by the store client's own abort timeouts, not by FEES_END_MS.
 *
 * Nothing in a response or a log line carries a hostname, a transaction id, an
 * upstream body, a store `detail` string or an exception message: status words
 * are fixed vocabularies and the one log line is counts and milliseconds.
 *
 * CommonJS, matching `api/cron/releases.js`, `api/cron/x.js` and
 * `api/cron/codebase.js`.
 */

const { storeRead, storeWrite } = require('../_releases-core.js');
const { MAX_TX_LIST_BYTES } = require('../_bounded.js');
const { readPool, shapeMempool, getVerifiedTipInfo, rpc, rpcHttp, TX_BATCH_SIZE } = require('../xmr.js');
const { projectQueue } = require('../_queue.js');
const { proveCoinbase } = require('../_viewkey.js');
const { POOL_KEYS, POOL_KEYS_VERSION } = require('../_pool-keys.js');
const {
  POOL_1M_KEY,
  POOL_10M_KEY,
  CHAIN_KEY,
  BLOCKS_KEY,
  BLOCKDAYS_KEY,
  BLOCKFEES_KEY,
  BLOCKATTR_KEY,
  POOL_1M_MAX,
  POOL_10M_MAX,
  CHAIN_HOURLY_MAX,
  CHAIN_DAILY_MAX,
  BLOCKS_MAX,
  BLOCKDAYS_MAX,
  FEES_MAX,
  ATTR_MAX,
  FEES_RETRY_BLOCKS,
  BLOCKS_PER_RUN,
  FEES_PER_RUN,
  FEES_MAX_TXS,
  SEED_STEP,
  isFiniteNum,
  isCount,
  isTxid,
  tipHeight,
  newestT,
  poolSample,
  appendRing,
  poolDue,
  coarseDue,
  chainDue,
  dailyDue,
  chainTop,
  targetOf,
  chainSpan,
  chainSample,
  seedPlan,
  seedPoint,
  valid1m,
  valid10m,
  validChain,
  new1m,
  new10m,
  newChain,
  hourlyRow,
  validSnap,
  snapshot,
  auditBlock,
  blockFacts,
  blockRow,
  blockRowValid,
  dayFold,
  validBlocks,
  validDays,
  newBlocks,
  newDays,
  appendRows,
  rowHeight,
  appendDays,
  txFeeFacts,
  feeRow,
  validFees,
  newFees,
  appendFeeRows,
  attrRow,
  attrRowValid,
  validAttr,
  newAttr,
  appendAttrRows,
} = require('../_record-core.js');

const CHAIN_START_BUDGET_MS = 40_000; // chain part starts only while elapsed < this
const CHAIN_DEADLINE_MS = 44_000; // every chain node call is raced against this; losing the race = a failure
const FEES_START_BUDGET_MS = 25_000; // the fees part starts only while elapsed < this
const FEES_END_MS = 30_000; // every fees-part node call is raced against this; the part stops starting work at it
const BLOCK_AHEAD_MAX = 30; // blocks the stored record may sit above the verified tip (reorg, lagging node)
const BLOCK_RATE_S = 30; // the fastest plausible sustained block rate: one per 30 s (4x the 120 s target)
const BLOCK_LATE_S = 1200; // a row recorded this long after its header time was recorded in a catch-up, not as it was mined

function sendJson(res, status, payload) {
  res.statusCode = status;
  return res.end(JSON.stringify(payload));
}

/** A store read that gave us something we can build on: a stored value or a clean "absent". */
function readUsable(r) {
  return !!r && (r.state === 'live' || r.state === 'empty');
}

/** `meta` is a hint: keep each time only when it is a finite number, and
 *  `lastBlock`, `lastFees`, `lastAttr` and `firstBlock` only when they are block
 *  heights (non-negative integers). A blob written before the block record has no
 *  `lastBlock`, one written before the fees part has no `lastFees`, and one
 *  written before the attribution has no `lastAttr` or `firstBlock`: each reads
 *  as null. */
function normMeta(meta) {
  const m = meta != null && typeof meta === 'object' ? meta : {};
  return {
    last10m: isFiniteNum(m.last10m) ? m.last10m : null,
    lastChain: isFiniteNum(m.lastChain) ? m.lastChain : null,
    lastBlock: isCount(m.lastBlock) ? m.lastBlock : null,
    lastFees: isCount(m.lastFees) ? m.lastFees : null,
    lastAttr: isCount(m.lastAttr) ? m.lastAttr : null,
    firstBlock: isCount(m.firstBlock) ? m.firstBlock : null,
  };
}

/** The height of the first valid row of a block record's rows, or null: the oldest block the record holds. */
function floorOf(rows) {
  if (!Array.isArray(rows)) return null;
  for (const r of rows) {
    if (blockRowValid(r)) return r[0];
  }
  return null;
}

/** Run `fn` so a synchronous throw and a rejection both become one rejected promise. */
async function call(fn) {
  return fn();
}

/** The node's four fee-tier floors from the run's shaped pool, or null: the SAME
 *  four numbers the pool sample stores as r0..r3, read regardless of `pool_list`. */
function feeTiersOf(mv) {
  const t = mv != null && typeof mv === 'object' ? mv.fee_tiers : undefined;
  if (!Array.isArray(t) || t.length !== 4) return null;
  for (let k = 0; k < 4; k++) {
    if (!isFiniteNum(t[k])) return null;
  }
  return t.slice();
}

async function runCronRecord(
  req,
  res,
  {
    nowMs = Date.now(), // the run's sample clock; nowS = Math.floor(nowMs / 1000)
    clock = () => Date.now(), // elapsed clock for the budgets and ms=
    readPool: readPoolFn = () => readPool(),
    shapeMempool: shapeFn = (read) => shapeMempool(read),
    tipInfo = () => getVerifiedTipInfo(),
    rpc: rpcFn = (method, params) => rpc(method, params),
    rpcHttp: rpcHttpFn = (path, payload, deps) => rpcHttp(path, payload, deps), // `deps` carries the byte cap of a transaction batch
    registry = POOL_KEYS, // the attribution registry (api/_pool-keys.js); injectable for the gate
    registryVersion = POOL_KEYS_VERSION,
  } = {},
) {
  const startMs = clock();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  /* The guard is copied from api/cron/releases.js and runs BEFORE any fetch,
     any store call and any node call. */
  const secret = process.env.CRON_SECRET;
  const auth = req?.headers?.authorization || '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return sendJson(res, 401, {
      ok: false,
      error: secret ? 'unauthorized' : 'CRON_SECRET is not set on this deployment',
    });
  }

  try {
    const nowS = Math.floor(nowMs / 1000);

    /* Race one chain node call against the run's deadline. Any rejection, a
       thrown error from `rpcFn`, or losing the race resolves null. The timer
       is always cleared so a won race never keeps the run alive. */
    async function race(thunk, limitMs = CHAIN_DEADLINE_MS) {
      let timer = null;
      const deadline = new Promise((resolve) => {
        const left = Math.max(0, limitMs - (clock() - startMs));
        timer = setTimeout(() => resolve(null), left);
      });
      try {
        return await Promise.race([call(thunk).catch(() => null), deadline]);
      } finally {
        clearTimeout(timer);
      }
    }

    /* ── the 1-minute blob, read upfront: no store, no run ── */
    const r1 = await storeRead(POOL_1M_KEY);
    if (!readUsable(r1)) {
      return sendJson(res, 500, { ok: false, error: 'store read failed' });
    }
    let blob1m;
    if (r1.state === 'empty') {
      blob1m = new1m();
    } else {
      if (!valid1m(r1.value)) {
        return sendJson(res, 500, { ok: false, error: 'store shape invalid' });
      }
      blob1m = {
        v: 1,
        updatedAt: typeof r1.value.updatedAt === 'string' ? r1.value.updatedAt : null,
        samples: r1.value.samples,
        meta: normMeta(r1.value.meta),
        /* optional: a blob written before the block record has none, and a
           malformed one is treated as none — never an error */
        snap: validSnap(r1.value.snap) ? r1.value.snap : null,
      };
    }
    const meta = normMeta(blob1m.meta);
    /* The snapshot the blob held when this run began: the ONLY projection a
       block seen in this run is audited against. */
    const snapIn = blob1m.snap;

    let pool = 'recent';
    let coarse = 'notdue';
    let chain = 'notdue';
    let blocks = 'notdue';
    let fees = 'skipped';
    let attr = 'skipped';
    let auditCount = 0;
    let tipRefused = false; // a block-part guard tripped: the verified tip and the stored record disagree
    let feesRefused = false; // the fees part's guard tripped: the fees record sits above the block record
    let attrRefused = false; // the attr part's guard tripped: the attribution record sits above the block record
    /* The height of the first valid row of the blocks blob as this run leaves it
       (null when the blob was not read, or was refused / unreadable): the floor the
       fees part never reads below. */
    let blocksFloor = null;
    /* True when this run found the block record started over, in any of three ways:
       the blocks blob has no usable newest row and no trusted hint (a first start or
       an operator reset); the 1-minute blob holds no hint at all; or the blob's newest
       row is BELOW `meta.lastBlock`. Whichever run finds it moves the fees cursor and
       clears the attribution hint (below, after the block part). */
    let reanchored = false;
    let seedAdded = 0;
    let dirty1m = false;
    let writeFailed = false;
    let info = null;
    let infoFetched = false;
    let sample = null;
    let poolRan = false;
    let read = null;
    let mv = null; // the shaped pool: the histogram sample and the fee tiers both come from it
    /* The raw `get_block` answers the block part fetched this run, by height, each
       kept once it is the asked height's block and before the block row's own
       checks (so an attribution row can exist for a height whose block row was
       refused or not written): the attr part judges them and the fees part reuses
       them rather than asking the node again. */
    const blockAnswers = new Map();

    /* ── pool part ── */
    if (poolDue(blob1m, nowS)) {
      const [m, i] = await Promise.allSettled([call(readPoolFn), call(tipInfo)]);
      read = m.status === 'fulfilled' ? m.value : null;
      info = i.status === 'fulfilled' ? i.value : null;
      infoFetched = true;
      poolRan = true;

      /* ONE pool read, two shapes: the histogram sample here, the queue
         snapshot below. A shaping failure is a minute the node could not list. */
      if (read) {
        try {
          mv = shapeFn(read);
        } catch (_) {
          mv = null;
        }
      }

      // null for a pool that could not be listed, and for one read only in part: that has no tiers (I-05)
      sample = poolSample(mv, tipHeight(info), nowS);
      if (sample === null) {
        pool = 'unavailable';
      } else {
        const next = appendRing(blob1m.samples, sample, POOL_1M_MAX);
        if (next.length > blob1m.samples.length || next[next.length - 1] === sample) {
          pool = 'appended';
          blob1m.samples = next;
          dirty1m = true;
        }
      }
    }

    /* ── block part: one row per newly mined block (runs only when the pool
       part ran; every other minute it reads nothing) ── */
    if (poolRan) {
      if (clock() - startMs >= CHAIN_START_BUDGET_MS) {
        blocks = 'skipped';
      } else {
        const tipH = tipHeight(info);
        if (tipH === null) {
          blocks = 'skipped'; // no verified tip: nothing read, due again next run
        } else {
          const top = tipH - 1; // the newest block that exists
          const hint = meta.lastBlock;
          /* A hint far ABOVE the verified chain is not a position to wait for: it
             is read through the blob, which decides (see `last` below). */
          const ahead = hint !== null && hint - top > BLOCK_AHEAD_MAX;
          if (hint !== null && top <= hint && !ahead) {
            blocks = 'notdue'; // the normal minute: no store read, no node call
          } else {
            const rb = await storeRead(BLOCKS_KEY);
            let blobB = null;
            if (readUsable(rb)) {
              if (rb.state === 'empty') {
                blobB = newBlocks();
              } else if (validBlocks(rb.value)) {
                blobB = {
                  v: 1,
                  updatedAt: typeof rb.value.updatedAt === 'string' ? rb.value.updatedAt : null,
                  rows: rb.value.rows,
                  day: rb.value.day === undefined ? null : rb.value.day,
                };
              }
            }
            if (blobB === null) {
              blocks = 'failed'; // unreadable or wrong shape: never overwrite
            } else {
              /* The blob is authoritative, `meta` a hint — and a hint that is AHEAD
                 of the verified chain is not trusted at all: the blob decides, so
                 an empty blob restarts the record as a first run. */
              const newest = blobB.rows.length > 0 ? blobB.rows[blobB.rows.length - 1] : null;
              const lastRow = newest !== null && blockRowValid(newest) ? newest : null;
              const last = lastRow !== null ? lastRow[0] : ahead ? null : hint;
              /* Could the chain have grown from the newest row to `top` since that moment? */
              const couldBe = (sinceS) => top - last <= BLOCK_AHEAD_MAX + Math.ceil(Math.max(0, nowS - sinceS) / BLOCK_RATE_S);
              const sinceSeen = lastRow === null || couldBe(lastRow[2]);
              /* When the blocks of the last few runs were mined: the earliest header time among the rows
                 recorded within BLOCK_LATE_S / 2 of the newest one. Not that row's own, because a miner
                 may date a block two hours ahead, and not only its run's, because one node may answer a
                 whole run with false times. A row recorded on time never looks late for it: its header
                 is a minute or so older than its `seen`. */
              const minedS = lastRow === null ? 0 : Math.min(...blobB.rows.filter((r) => blockRowValid(r) && r[2] > lastRow[2] - BLOCK_LATE_S / 2).map((r) => r[1]));
              const catchingUp = lastRow !== null && lastRow[2] - minedS > BLOCK_LATE_S && couldBe(minedS);
              if (last !== null && last - top > BLOCK_AHEAD_MAX) {
                blocks = 'failed'; // the stored record is above the verified chain: no get_block, nothing written
                tipRefused = true;
              } else if (!sinceSeen && !catchingUp) {
                blocks = 'failed'; // more new blocks than could exist since the newest stored row: no get_block, nothing written
                tipRefused = true;
              } else {
                /* The record was read and not refused: whatever this run leaves in it,
                   its oldest row is the floor the fees part never reads below. A
                   successful write below replaces it from the rows as stored. */
                blocksFloor = floorOf(blobB.rows);
                /* The blocks blob is authoritative, and `meta.lastBlock` is only ever written
                   after it. The record counts as started over when there is no usable row and
                   no trusted hint (a first start or a reset), when the 1-minute blob holds no
                   hint at all, or when the blob's newest row is BELOW the hint (the record was
                   started over underneath the 1-minute blob). Only reached when the tip is not
                   refused, so a node's answers alone cannot trigger it. */
                reanchored = last === null || hint === null || last < hint;
                if (reanchored && last !== null) {
                  meta.lastBlock = last;
                  dirty1m = true;
                }
                const heights = [];
                if (last === null) {
                  heights.push(top);
                } else {
                  /* Oldest first, above the newest stored row even when that row is unusable:
                     nothing at or below it can be appended. What no longer fits in the record is
                     passed over, but never on a header time alone (see the catch-up rule). */
                  const from = Math.max(last, rowHeight(newest) ?? last, sinceSeen ? top - BLOCKS_MAX : 0) + 1;
                  for (let h = from; h <= top && heights.length < BLOCKS_PER_RUN; h++) heights.push(h);
                }

                if (heights.length === 0) {
                  blocks = 'notdue';
                  if (meta.lastBlock !== last) {
                    meta.lastBlock = last;
                    dirty1m = true;
                  }
                } else {
                  const rows = [];
                  for (const h of heights) {
                    if (clock() - startMs >= CHAIN_DEADLINE_MS) break;
                    const got = await race(() => rpcFn('get_block', { height: h }));
                    const f = blockFacts(got, h);
                    if (f === null) break;
                    blockAnswers.set(h, got);
                    const audit = Array.isArray(f.minedIds) ? auditBlock(snapIn, h, f.minedIds, nowS) : null;
                    const row = blockRow(f.header, f.payouts, audit, nowS);
                    if (row === null) break;
                    rows.push(row);
                  }

                  const stored = appendRows(blobB.rows, rows, BLOCKS_MAX);
                  const written = rows.filter((r) => stored.includes(r));
                  if (written.length === 0) {
                    blocks = 'skipped'; // nothing fetched (or nothing new): nothing written, due again
                  } else {
                    const { current, finished } = dayFold(blobB.day, written);
                    let daysOk = true;
                    if (finished.length > 0) {
                      const rd = await storeRead(BLOCKDAYS_KEY);
                      let blobD = null;
                      if (readUsable(rd)) {
                        if (rd.state === 'empty') {
                          blobD = newDays();
                        } else if (validDays(rd.value)) {
                          blobD = {
                            v: 1,
                            updatedAt: typeof rd.value.updatedAt === 'string' ? rd.value.updatedAt : null,
                            rows: rd.value.rows,
                          };
                        }
                      }
                      if (blobD === null) {
                        daysOk = false; // the finished day still lives in blocks.day: write nothing
                      } else {
                        blobD.rows = appendDays(blobD.rows, finished, BLOCKDAYS_MAX);
                        blobD.updatedAt = new Date(nowMs).toISOString();
                        const wd = await storeWrite(blobD, BLOCKDAYS_KEY);
                        if (!wd || !wd.ok) {
                          daysOk = false;
                          writeFailed = true;
                        }
                      }
                    }
                    if (!daysOk) {
                      blocks = 'failed';
                    } else {
                      blobB.rows = stored;
                      blobB.day = current;
                      blobB.updatedAt = new Date(nowMs).toISOString();
                      const wb = await storeWrite(blobB, BLOCKS_KEY);
                      if (!wb || !wb.ok) {
                        blocks = 'failed';
                        writeFailed = true;
                      } else {
                        blocks = written.length;
                        auditCount = written.filter((r) => r[8] !== null).length;
                        meta.lastBlock = written[written.length - 1][0];
                        blocksFloor = floorOf(stored);
                        dirty1m = true;
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    /* The block record's oldest row, as the block part left it, is the floor of
       the fees part's catch-up; the hint keeps it for the runs that never read the
       blocks blob. A first-ever run (no hint) learns it on its first block run. */
    if (blocksFloor !== null && meta.firstBlock !== blocksFloor) {
      meta.firstBlock = blocksFloor;
      dirty1m = true;
    }

    /* A record found started over (see `reanchored`): the fees cursor goes to just
       below the oldest recorded block, so the first recorded block gets its FEE row
       even when this run's fees part is skipped, fails or cannot read its blob. The
       attribution hint is cleared, which only keeps a stale hint from calling new
       heights already judged: a height whose attr part is skipped or fails gets no
       attribution row and is never back-filled. The blobs still decide: the fees
       blob's newest row wins when it is higher (`last` below), the attribution blob
       always. */
    if (reanchored && blocksFloor !== null) {
      meta.lastFees = blocksFloor >= 1 ? blocksFloor - 1 : null;
      meta.lastAttr = null;
      dirty1m = true;
    }

    /* ── attr part: one attribution row per block the block part fetched THIS run
       (runs only when the pool part ran; a minute with no new block reads and
       writes nothing). ZERO node calls: it judges the `get_block` answers the
       block part already holds, once, and never back-fills. Complete or absent:
       see the header. ── */
    if (poolRan && tipRefused) {
      attr = 'skipped'; // the block part refused the tip this run: no read, nothing written
    } else if (poolRan) {
      if (clock() - startMs >= CHAIN_START_BUDGET_MS) {
        attr = 'skipped';
      } else {
        const judged = [...blockAnswers.keys()].sort((a, b) => a - b); // ONLY this run's get_block answers
        if (judged.length === 0) {
          attr = 'notdue'; // no new block: no store read, no store write
        } else {
          const lastBlock = meta.lastBlock; // the block record's newest height AFTER this run's block part
          const hint = meta.lastAttr;
          /* A hint far ABOVE the block record is not a position to wait for: it is
             read through the blob, which decides (see `last` below). */
          const ahead = hint !== null && lastBlock !== null && hint - lastBlock > BLOCK_AHEAD_MAX;
          if (hint !== null && !ahead && judged[judged.length - 1] <= hint) {
            attr = 'notdue'; // every judged height is already judged: no store read
          } else {
            const ra = await storeRead(BLOCKATTR_KEY);
            let blobA = null;
            if (readUsable(ra)) {
              if (ra.state === 'empty') {
                blobA = newAttr();
              } else if (validAttr(ra.value)) {
                blobA = {
                  v: 1,
                  updatedAt: typeof ra.value.updatedAt === 'string' ? ra.value.updatedAt : null,
                  rows: ra.value.rows,
                };
              }
            }
            if (blobA === null) {
              attr = 'failed'; // unreadable or wrong shape: never overwrite
            } else {
              /* The blob is authoritative, `meta` a hint — and a hint that is AHEAD of
                 the block record is not trusted at all. */
              const newestRow = blobA.rows.length > 0 ? blobA.rows[blobA.rows.length - 1] : null;
              const lastRow = newestRow !== null && attrRowValid(newestRow) ? newestRow : null;
              const last = lastRow !== null ? lastRow[0] : ahead ? null : hint;
              if (lastRow !== null && lastBlock !== null && lastRow[0] - lastBlock > BLOCK_AHEAD_MAX) {
                attr = 'failed'; // the attribution record is above the block record: nothing written
                attrRefused = true;
              } else {
                const rows = [];
                for (const h of judged) {
                  if (last !== null && h <= last) continue; // judged already: a written row is never changed
                  let minerTx;
                  let ts;
                  try {
                    const ans = blockAnswers.get(h);
                    minerTx = JSON.parse(ans.json).miner_tx;
                    ts = ans.block_header.timestamp;
                  } catch (_) {
                    continue; // an unreadable block JSON: no row for this height
                  }
                  let proof = null;
                  try {
                    proof = proveCoinbase(minerTx, ts, registry);
                  } catch (_) {
                    proof = null;
                  }
                  const row = proof ? attrRow(h, proof, registryVersion) : null;
                  if (row !== null) rows.push(row);
                }

                const stored = appendAttrRows(blobA.rows, rows, ATTR_MAX);
                const written = rows.filter((r) => stored.includes(r));
                if (written.length === 0) {
                  if (last !== null && judged.every((h) => h <= last)) {
                    attr = 'notdue'; // nothing new: the blob was authoritative and `meta` was stale
                    if (meta.lastAttr !== last) {
                      meta.lastAttr = last;
                      dirty1m = true;
                    }
                  } else {
                    attr = 'skipped'; // no readable miner transaction among the new heights: nothing written
                  }
                } else {
                  blobA.rows = stored;
                  blobA.updatedAt = new Date(nowMs).toISOString();
                  const w = await storeWrite(blobA, BLOCKATTR_KEY);
                  if (!w || !w.ok) {
                    attr = 'failed';
                    writeFailed = true;
                  } else {
                    attr = written.length;
                    meta.lastAttr = written[written.length - 1][0];
                    dirty1m = true;
                  }
                }
              }
            }
          }
        }
      }
    }

    /* ── fees part: one fee row per height from a cursor up to the newest recorded
       block, OLDEST first, from the block's own transactions (runs only when the
       pool part ran; a minute with nothing pending reads nothing). Complete or
       absent: see the header. ── */
    if (poolRan && tipRefused) {
      fees = 'skipped'; // the block part refused the tip this run: no read, no node call, nothing written
    } else if (poolRan) {
      const tiers = feeTiersOf(mv);
      if (tiers === null) {
        fees = 'skipped'; // no four floors this run: nothing read, due again next run
      } else if (clock() - startMs >= FEES_START_BUDGET_MS) {
        fees = 'skipped';
      } else {
        const lastBlock = meta.lastBlock; // the block record's newest height AFTER this run's block part
        const hint = meta.lastFees; // a CURSOR: it may sit above the newest fee row (a passed height moves it without a row)
        /* A hint far ABOVE the block record is not a position to wait for: it is
           read through the blob, which decides (see `last` below). */
        const ahead = hint !== null && hint - lastBlock > BLOCK_AHEAD_MAX;
        /* Catch-up never reaches below the block record's oldest row. */
        const floor = blocksFloor !== null ? blocksFloor : meta.firstBlock;
        if (lastBlock === null || (hint !== null && lastBlock <= hint && !ahead)) {
          fees = 'notdue'; // the normal minute: no store read, no node call
        } else if (floor === null) {
          fees = 'skipped'; // the floor is learned on the next run whose block part reads the blocks blob: no store read
        } else {
          const rf = await storeRead(BLOCKFEES_KEY);
          let blobF = null;
          if (readUsable(rf)) {
            if (rf.state === 'empty') {
              blobF = newFees();
            } else if (validFees(rf.value)) {
              blobF = {
                v: 1,
                updatedAt: typeof rf.value.updatedAt === 'string' ? rf.value.updatedAt : null,
                rows: rf.value.rows,
              };
            }
          }
          if (blobF === null) {
            fees = 'failed'; // unreadable or wrong shape: never overwrite
          } else {
            /* The cursor: the newest fee row (authoritative) or the hint, whichever is
               higher — the hint only when it is not AHEAD of the block record. An empty
               blob with no usable hint restarts the fees record at the newest block (a RETRY
               there leaves the cursor just below it). The row's height is read whether or not
               the row is valid: `appendFeeRows` compares with the newest stored row's height
               too, so a damaged newest row above the cursor would otherwise make this part read
               the same heights every minute for ever, each row refused at the append. */
            const newestRow = blobF.rows.length > 0 ? blobF.rows[blobF.rows.length - 1] : null;
            const rowH = Array.isArray(newestRow) && Number.isSafeInteger(newestRow[0]) ? newestRow[0] : null;
            const trustedHint = hint !== null && !ahead ? hint : null;
            const last = rowH !== null && trustedHint !== null ? Math.max(rowH, trustedHint) : rowH !== null ? rowH : trustedHint;
            /* A fees record far above the block record is refused, not waited for —
               judged on the ROW, since the cursor may legitimately run ahead of it:
               no node call, nothing written. */
            const refused = rowH !== null && rowH - lastBlock > BLOCK_AHEAD_MAX;
            const heights = [];
            if (last === null) {
              heights.push(lastBlock); // the first-run rule: only the newest block
            } else {
              /* Never below the oldest row a full ring ending at `lastBlock` holds: such a row
                 would be dropped again before the record is current. */
              const oldestKept = lastBlock - (FEES_MAX - 1);
              for (let h = Math.max(last + 1, floor, oldestKept); h <= lastBlock && heights.length < FEES_PER_RUN; h++) heights.push(h);
            }

            if (refused) {
              fees = 'failed';
              feesRefused = true;
            } else if (heights.length === 0) {
              fees = 'notdue';
              if (meta.lastFees !== last) {
                meta.lastFees = last;
                dirty1m = true;
              }
            } else {
              /* One height's outcome. ROW: a fee row was built. PASS: the block itself
                 cannot give a row (its id list is not its own num_txes ids, too many ids,
                 an id that is not a transaction id or is twice, or a complete read the
                 range checks refuse): not asked for again. RETRY: the node did not give a
                 complete answer (none, a lost race, a short or partial batch, a stranger,
                 a transaction still in the pool, from another block, or without a usable
                 fee or size): tried again next run. */
              const ROW = 0;
              const PASS = 1;
              const RETRY = 2;
              const feeOutcome = async (h) => {
                const got = blockAnswers.has(h)
                  ? blockAnswers.get(h)
                  : await race(() => rpcFn('get_block', { height: h }), FEES_END_MS);
                const f = blockFacts(got, h);
                if (f === null) return { kind: RETRY };
                if (f.minedIds === null) return { kind: PASS }; // not exactly num_txes ids: the block's own list
                const askedIds = f.minedIds; // exactly the header's num_txes ids (blockFacts)
                if (askedIds.length > FEES_MAX_TXS) return { kind: PASS }; // too many ids to read: no /get_transactions, no row
                if (!askedIds.every(isTxid) || new Set(askedIds).size !== askedIds.length) return { kind: PASS };

                const txs = [];
                const seen = new Set();
                for (let offset = 0; offset < askedIds.length; offset += TX_BATCH_SIZE) {
                  if (clock() - startMs >= FEES_END_MS) return { kind: RETRY }; // cut mid-block
                  const chunk = askedIds.slice(offset, offset + TX_BATCH_SIZE);
                  const chunkSet = new Set(chunk);
                  const j = await race(
                    () => rpcHttpFn(
                      '/get_transactions',
                      { txs_hashes: chunk, decode_as_json: true },
                      { maxBytes: MAX_TX_LIST_BYTES },
                    ),
                    FEES_END_MS,
                  );
                  const list = j != null && typeof j === 'object' && Array.isArray(j.txs) ? j.txs : null;
                  if (list === null || list.length !== chunk.length) return { kind: RETRY };
                  for (const entry of list) {
                    const t = txFeeFacts(entry);
                    if (
                      t === null ||
                      t.hash === null ||
                      !chunkSet.has(t.hash) ||
                      seen.has(t.hash) ||
                      t.inPool !== false ||
                      !(t.blockHeight === null || t.blockHeight === h) ||
                      !isCount(t.fee) ||
                      !(Number.isSafeInteger(t.size) && t.size > 0)
                    ) {
                      return { kind: RETRY }; // a pruned or partial node answer is the node's, not the block's
                    }
                    seen.add(t.hash);
                    txs.push({ fee: t.fee, size: t.size });
                  }
                }
                if (txs.length !== askedIds.length || txs.length !== f.header.num_txes) return { kind: RETRY };

                const row = feeRow(h, txs, tiers);
                return row === null ? { kind: PASS } : { kind: ROW, row };
              };

              const rows = [];
              /* With no cursor yet the one height tried is `lastBlock`; a RETRY there must leave the
                 cursor just below it so the next run asks for it again (never a negative height). */
              let cursor = last === null ? (lastBlock >= 1 ? lastBlock - 1 : null) : last;
              for (const h of heights) {
                if (clock() - startMs >= FEES_END_MS) break; // before trying a height: no pass, no cursor move
                const o = await feeOutcome(h);
                if (o.kind === ROW) {
                  rows.push(o.row);
                  cursor = h;
                  continue;
                }
                if (o.kind === PASS) {
                  cursor = h;
                  continue;
                }
                /* Too old to keep asking the node: passed, but only when this run began with it (the
                   second height of a run gets only the time the first left: its RETRY proves nothing). */
                if (h === heights[0] && lastBlock - h > FEES_RETRY_BLOCKS) cursor = h;
                break; // the node did not answer: stop here, this height is tried again next run
              }

              const stored = appendFeeRows(blobF.rows, rows, FEES_MAX);
              const written = rows.filter((r) => stored.includes(r));
              if (written.length === 0) {
                fees = 'skipped'; // nothing built (or nothing new): no fees-blob write
                /* Heights that were only PASSED move the cursor, the blob does not. (A built
                   row is always appended, since every height tried is above the newest stored
                   row's; were one ever not, it would not be a pass and the cursor would stay.) */
                if (rows.length === 0 && cursor !== null && (last === null || cursor > last)) {
                  meta.lastFees = cursor;
                  dirty1m = true;
                }
              } else {
                blobF.rows = stored;
                blobF.updatedAt = new Date(nowMs).toISOString();
                const w = await storeWrite(blobF, BLOCKFEES_KEY);
                if (!w || !w.ok) {
                  fees = 'failed';
                  writeFailed = true;
                } else {
                  fees = written.length;
                  meta.lastFees = cursor; // at or above the newest row written
                  dirty1m = true;
                }
              }
            }
          }
        }
      }
    }

    /* ── snapshot: the pool just read, projected, for the NEXT run's audit.
       Recomputed on every run whose pool part ran (a failed block fetch never
       keeps an old projection alive); carried unchanged when it did not. ── */
    if (poolRan) {
      let next = null;
      try {
        const limit = read?.info?.block_weight_limit;
        const readTip = tipHeight(read?.info);
        const ok =
          !!read &&
          read.listAvailable === true &&
          read.poolComplete !== false && // a part of the pool projects no block, and would call the rest unseen
          Array.isArray(read.txs) &&
          Number.isSafeInteger(limit) &&
          limit > 0 &&
          readTip !== null &&
          readTip === tipHeight(info); // a block landed mid-run: not this block's projection
        next = ok
          ? snapshot(projectQueue(read.txs, { median: Math.floor(limit / 2) }), readTip, nowS, read.txs)
          : null;
      } catch (_) {
        next = null;
      }
      if (next !== null || snapIn !== null) dirty1m = true; // clearing a stored snapshot needs a write too
      blob1m.snap = next;
    }

    /* ── coarse part: the same sample, once per 10 minutes ── */
    if (pool === 'appended') {
      if (coarseDue(meta.last10m, sample[0])) {
        const r10 = await storeRead(POOL_10M_KEY);
        let blob10 = null;
        if (readUsable(r10)) {
          if (r10.state === 'empty') {
            blob10 = new10m();
          } else if (valid10m(r10.value)) {
            blob10 = {
              v: 1,
              updatedAt: typeof r10.value.updatedAt === 'string' ? r10.value.updatedAt : null,
              samples: r10.value.samples,
            };
          }
        }
        if (blob10 === null) {
          coarse = 'failed'; // unreadable or wrong shape: never overwrite
        } else if (!coarseDue(newestT(blob10.samples), sample[0])) {
          /* The blob is authoritative and `meta` was stale. */
          coarse = 'notdue';
          meta.last10m = newestT(blob10.samples);
          dirty1m = true;
        } else {
          blob10.samples = appendRing(blob10.samples, sample, POOL_10M_MAX);
          blob10.updatedAt = new Date(nowMs).toISOString();
          const w = await storeWrite(blob10, POOL_10M_KEY);
          if (!w || !w.ok) {
            coarse = 'failed';
            writeFailed = true;
          } else {
            coarse = 'appended';
            meta.last10m = sample[0];
            dirty1m = true;
          }
        }
      }
    }

    /* ── chain part ── */
    if (chainDue(meta.lastChain, nowS)) {
      if (clock() - startMs >= CHAIN_START_BUDGET_MS) {
        chain = 'skipped';
      } else {
        if (!infoFetched) {
          try {
            info = await tipInfo();
          } catch (_) {
            info = null;
          }
          infoFetched = true;
        }
        const top = chainTop(info);
        if (top === null) {
          chain = 'skipped'; // nothing read, nothing written; due again next minute
        } else {
          const rc = await storeRead(CHAIN_KEY);
          let blobC = null;
          if (readUsable(rc)) {
            if (rc.state === 'empty') {
              blobC = newChain();
            } else if (validChain(rc.value)) {
              blobC = {
                v: 1,
                updatedAt: typeof rc.value.updatedAt === 'string' ? rc.value.updatedAt : null,
                target: isFiniteNum(rc.value.target) && rc.value.target > 0 ? rc.value.target : null,
                hourly: rc.value.hourly,
                daily: rc.value.daily,
                seed: {
                  step: SEED_STEP,
                  next: rc.value.seed.next,
                  points: rc.value.seed.points,
                },
              };
            }
          }
          if (blobC === null) {
            chain = 'failed'; // unreadable or wrong shape: never overwrite
          } else if (!chainDue(newestT(blobC.hourly), nowS)) {
            chain = 'notdue';
            meta.lastChain = newestT(blobC.hourly);
            dirty1m = true;
          } else {
            const hl = blobC.hourly;
            const last = hl.length > 0 ? hl[hl.length - 1] : null;
            /* The stored newest row feeds arithmetic and node params only if it is a
               well-formed hourly row; otherwise this run measures as a first sample
               (null dt, nb, sd). The row itself stays in the ring: a run never drops
               stored data. */
            const prev = hourlyRow(last) ? last : null;
            const span = chainSpan(prev, top);
            let headers = null;
            if (span) {
              const got = await race(() =>
                rpcFn('get_block_headers_range', {
                  start_height: span.start_height,
                  end_height: span.end_height,
                }),
              );
              headers = got?.headers ?? null;
            }
            const s = chainSample(prev, top, headers, nowS);
            if (s === null) {
              chain = 'skipped';
            } else {
              blobC.hourly = appendRing(blobC.hourly, s, CHAIN_HOURLY_MAX);
              if (dailyDue(blobC.daily, s[0])) {
                blobC.daily = appendRing(blobC.daily, [s[0], s[1], s[2]], CHAIN_DAILY_MAX);
              }
              const tgt = targetOf(info);
              if (tgt !== null) blobC.target = tgt; // else keep the stored value: metadata, not a series

              /* seed: real block headers, stopping at the first failure with `next` unchanged */
              const seed = {
                step: SEED_STEP,
                next: blobC.seed.next,
                points: blobC.seed.points.slice(),
              };
              for (const h of seedPlan(blobC.seed, top.height - 1)) {
                if (clock() - startMs >= CHAIN_DEADLINE_MS) break;
                const p = seedPoint(
                  await race(() => rpcFn('get_block_header_by_height', { height: h })),
                  h,
                );
                if (p === null) break;
                seed.points.push(p);
                seed.next = h + SEED_STEP;
                seedAdded++;
              }
              blobC.seed = seed;

              blobC.updatedAt = new Date(nowMs).toISOString();
              const w = await storeWrite(blobC, CHAIN_KEY);
              if (!w || !w.ok) {
                chain = 'failed';
                writeFailed = true;
                seedAdded = 0;
              } else {
                chain = 'appended';
                meta.lastChain = s[0];
                dirty1m = true;
              }
            }
          }
        }
      }
    }

    /* ── the 1-minute blob last, so `meta` never records a write that did not happen ── */
    if (dirty1m) {
      blob1m.meta = meta;
      blob1m.updatedAt = new Date(nowMs).toISOString();
      const w = await storeWrite(blob1m, POOL_1M_KEY);
      if (!w || !w.ok) writeFailed = true;
    }

    console.log(
      `[record] pool=${pool} coarse=${coarse} chain=${chain} seed=${seedAdded} ms=${clock() - startMs} blocks=${blocks} audit=${auditCount} fees=${fees} attr=${attr}`,
    );

    /* 'block tip refused' only when EVERY failed part failed by refusal. */
    const blocksByRefusal = blocks !== 'failed' || tipRefused;
    const feesByRefusal = fees !== 'failed' || feesRefused;
    const attrByRefusal = attr !== 'failed' || attrRefused;
    const failed =
      writeFailed ||
      coarse === 'failed' ||
      chain === 'failed' ||
      blocks === 'failed' ||
      fees === 'failed' ||
      attr === 'failed';
    if (!failed) {
      return sendJson(res, 200, {
        ok: true,
        pool,
        coarse,
        chain,
        seed: seedAdded,
        blocks,
        audit: auditCount,
        fees,
        attr,
      });
    }
    return sendJson(res, 500, {
      ok: false,
      error: writeFailed
        ? 'store write failed'
        : (tipRefused || feesRefused || attrRefused) &&
            blocksByRefusal &&
            feesByRefusal &&
            attrByRefusal &&
            coarse !== 'failed' &&
            chain !== 'failed'
          ? 'block tip refused'
          : 'store read failed',
      pool,
      coarse,
      chain,
      seed: seedAdded,
      blocks,
      audit: auditCount,
      fees,
      attr,
    });
  } catch (_) {
    /* Nothing from the exception — no message, no stack — reaches the response. */
    try {
      return sendJson(res, 500, { ok: false, error: 'record failed' });
    } catch (_e) {
      return undefined;
    }
  }
}

const handler = (req, res) => runCronRecord(req, res);
handler.runCronRecord = runCronRecord;

module.exports = handler;
