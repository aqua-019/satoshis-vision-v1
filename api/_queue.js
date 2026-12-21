/* ═══════════════════════════════════════════════════════════════
   api/_queue.js — the mempool queue model (D5, XMRIRISH-20261221-21)

   Pure. No network, no clock, no module state. Given the pool rows
   api/xmr.js already reads, it projects which pending transactions a
   miner's block template would hold in the next block and in each of the
   seven after it, by the rule monerod itself uses to build a template.

   EVERY FIGURE THIS FILE PRODUCES IS A PROJECTION, not the node's
   statement. api/xmr.js publishes it beside the node's own fields, with
   the rule's name, its source and its assumptions (see QUEUE_MODEL there).

   The rule, from monero-project/monero release-v0.18 (v0.18.5.5):
     • tx_memory_pool::fill_block_template — src/cryptonote_core/tx_pool.cpp
     • get_block_reward — src/cryptonote_basic/cryptonote_basic_impl.cpp
     • create_block_template — src/cryptonote_core/blockchain.cpp
       (median_weight = m_current_block_cumul_weight_limit / 2, i.e. the
       node's `block_weight_limit` from get_info, halved)

   Order: fee ÷ weight, highest first; ties by receive time, earliest
   first; then by transaction id bytes. Walk the order: a transaction is
   SKIPPED (the walk continues; it does not end) when it would take the
   block past `2 × median − 600`, or when it would leave the coinbase
   (block reward + fees) below the best coinbase so far; otherwise it is
   ACCEPTED and that coinbase becomes the best. The best starts at the
   empty block's reward.

   Arithmetic: the reward and every coinbase comparison are BigInt —
   monerod does them in 128-bit integers (mul128 / div128_64), and a double
   loses the low digits of `B × (2M − W) × W` (~2e20). The ORDERING key,
   fee ÷ weight, is a double, exactly as monerod's own
   `m_txs_by_fee_and_receive_time` key is (`fee / (double)tx_weight`).

   What a public node cannot tell us, and so what this model cannot do:
   monerod also skips a transaction that is not yet relayed, not ready
   (unlock time, missing outputs), or that spends a key image already in
   the template. Only `double_spend_seen` is visible over RPC; those rows
   are left out of every block and counted. The rest is an assumption,
   named in the response.
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* The one constant that stands in for nothing the node reports: the base
   block reward. Tail emission — FINAL_SUBSIDY_PER_MINUTE (300000000000
   piconero, src/cryptonote_config.h) × the 2-minute target — which
   get_block_reward returns whenever the remaining-supply term falls below
   it, as it has every block since height 2641623 (2022-05-15; api/xmr.js
   handleEmission states the same 0.6 XMR). */
const BASE_REWARD_PCN = 600000000000n;

/* CRYPTONOTE_BLOCK_GRANTED_FULL_REWARD_ZONE_V5: get_block_reward never uses
   a median below this ("make it soft"). */
const FULL_REWARD_ZONE = 300000;

/* CRYPTONOTE_COINBASE_BLOB_RESERVED_SIZE: the bytes a template keeps for the
   miner's own transaction. max_total_weight_v5 = 2 × median − this. */
const COINBASE_RESERVED = 600;

/* A two-input, two-output transaction's weight, in bytes: the size of the
   phantom transaction `tierPositions` places at each fee tier. */
const REF_WEIGHT = 2200;

/* How many blocks the projection fills before calling the rest "beyond". */
const QUEUE_BLOCKS = 8;

/* A node receive_time before the chain's genesis is an absence (production
   answers 0), the same reading api/xmr.js and app/src/data/map.ts make. */
const MONERO_GENESIS_S = 1_397_818_193;

function assertWeight(w, name) {
  if (!Number.isSafeInteger(w) || w < 0) throw new TypeError(`${name} must be a non-negative safe integer`);
}

function toBig(x) {
  return typeof x === 'bigint' ? x : BigInt(x);
}

/** monerod get_block_reward for one block of cumulative weight `weight`,
 *  against `median` (the template's median_weight), with base reward
 *  `base` (piconero). Returns a BigInt, or null where monerod's returns
 *  false: a weight above twice the (softened) median is REFUSED. */
function reward(weight, median, base = BASE_REWARD_PCN) {
  assertWeight(weight, 'weight');
  if (!Number.isSafeInteger(median) || median <= 0) throw new TypeError('median must be a positive safe integer');
  const B = toBig(base);
  const M = BigInt(Math.max(median, FULL_REWARD_ZONE));
  const W = BigInt(weight);
  if (W <= M) return B;
  if (W > 2n * M) return null;
  /* floor(floor(B × (2M − W) × W ÷ M) ÷ M). BigInt `/` truncates toward
     zero, which is floor for these non-negative operands. */
  return (B * (2n * M - W) * W / M) / M;
}

/* One pool row (api/xmr.js poolTxRow's shape) → one queue entry, or null
   when the node reported neither a usable weight nor a usable fee for it:
   such a row cannot be placed without inventing a number. */
function toEntry(row) {
  if (!row || typeof row !== 'object' || typeof row.txid !== 'string' || row.txid === '') return null;
  let weight = null;
  let weightFrom = null;
  if (Number.isSafeInteger(row.weight) && row.weight > 0) { weight = row.weight; weightFrom = 'node'; }
  else if (Number.isSafeInteger(row.blob_size) && row.blob_size > 0) { weight = row.blob_size; weightFrom = 'blob_size'; }
  if (weight === null) return null;
  if (!Number.isSafeInteger(row.fee) || row.fee < 0) return null;

  let seen = null;
  let seenFrom = null;
  if (typeof row.receive_time === 'number' && Number.isFinite(row.receive_time) && row.receive_time >= MONERO_GENESIS_S) {
    seen = row.receive_time; seenFrom = 'node';
  } else if (typeof row.first_seen_here === 'number' && Number.isFinite(row.first_seen_here)) {
    seen = row.first_seen_here; seenFrom = 'first_seen';
  }

  return {
    row,
    txid: row.txid,
    key: row.txid.toLowerCase(),      // lowercase hex sorts in byte order
    weight,
    weightFrom,
    fee: row.fee,
    feeBig: BigInt(row.fee),
    rate: row.fee / weight,           // a double, as monerod's ordering key is
    seen,
    seenFrom,
  };
}

/* monerod's order: rate highest first; then known receive time earliest
   first (an unknown time sorts after every known one); then txid bytes. */
function compareEntries(a, b) {
  if (a.rate !== b.rate) return a.rate > b.rate ? -1 : 1;
  const ak = a.seen !== null;
  const bk = b.seen !== null;
  if (ak !== bk) return ak ? -1 : 1;
  if (ak && a.seen !== b.seen) return a.seen - b.seen;
  if (a.key === b.key) return 0;
  return a.key < b.key ? -1 : 1;
}

/** Pool rows → queue entries in monerod's order. Rows that cannot be placed
 *  (see toEntry) are dropped here; projectQueue counts them. */
function orderPool(rows) {
  const out = [];
  for (const r of rows || []) {
    const e = toEntry(r);
    if (e) out.push(e);
  }
  out.sort(compareEntries);
  return out;
}

/** One pass of fill_block_template over `ordered` (queue entries, already in
 *  order). Returns the accepted and skipped entries, each in order, and the
 *  block's weight, fees, coinbase and penalty (base − reward(weight)). */
function fillBlock(ordered, median, base = BASE_REWARD_PCN) {
  if (!Number.isSafeInteger(median) || median <= 0) throw new TypeError('median must be a positive safe integer');
  const B = toBig(base);
  const maxWeight = 2 * median - COINBASE_RESERVED;
  const accepted = [];
  const skipped = [];
  let W = 0;
  let F = 0n;
  let best = reward(0, median, B);
  for (const e of ordered) {
    const next = W + e.weight;
    if (next > maxWeight) { skipped.push(e); continue; }
    const r = reward(next, median, B);
    if (r === null) { skipped.push(e); continue; }   // monerod: get_block_reward false → continue
    const coinbase = r + F + e.feeBig;
    /* Exact, as the handoff specifies (XMRIRISH-20261221-21 §2, §4). monerod
       v0.18 compares against template_accept_threshold(best) = best × a
       float 1.0f, i.e. best ROUNDED TO FLOAT32 (tx_pool.cpp: ACCEPT_THRESHOLD,
       template_accept_threshold, fill_block_template). The rounding goes
       either way by at most half a float32 step — 32,768 piconero while best
       lies between 2^39 and 2^40 — so a row whose coinbase lands that close
       to best can be placed one block apart here and there. Recorded for an
       L2 ruling in -21 §8; not mirrored, because §4 rules out floating point
       in every coinbase comparison. */
    if (coinbase < best) { skipped.push(e); continue; }
    accepted.push(e);
    W = next;
    F += e.feeBig;
    best = coinbase;
  }
  return {
    accepted,
    skipped,
    weight: W,
    fees: F,
    coinbase: best,
    penalty: B - reward(W, median, B),
  };
}

/* fillBlock, then fillBlock again on what it skipped, `blocks` times. */
function runPasses(ordered, median, base, blocks) {
  const out = [];
  let remaining = ordered;
  for (let k = 1; k <= blocks; k++) {
    const b = fillBlock(remaining, median, base);
    out.push(b);
    remaining = b.skipped;
  }
  return { blocks: out, beyond: remaining };
}

function median(sortedAsc) {
  /* The convention api/xmr.js's projected_block already publishes:
     the element at floor(n / 2) of the ascending list. */
  return sortedAsc.length ? sortedAsc[Math.floor(sortedAsc.length / 2)] : null;
}

/** The whole queue: up to `blocks` (default 8) blocks, each row's seat
 *  (1-based place in the order) and block (1..blocks, or null past the last),
 *  what is left beyond, and the rows left out (double_spend_seen; rows with
 *  no usable weight or fee). Seats are 1..n over the ordered rows only: a
 *  left-out row holds no seat.
 *
 *  `median: null` means the node reported no block weight limit. The order
 *  and the seats do not depend on it, so they are still returned; every
 *  block is then unknown — `blocks` and `beyond` are null and each entry's
 *  `block` stays null. No median is ever assumed in its place. */
function projectQueue(rows, opts = {}) {
  const med = opts.median;
  const base = opts.base === undefined ? BASE_REWARD_PCN : toBig(opts.base);
  const nBlocks = opts.blocks === undefined ? QUEUE_BLOCKS : opts.blocks;
  if (!Number.isSafeInteger(nBlocks) || nBlocks < 1) throw new TypeError('blocks must be a positive integer');

  const excludedDoubleSpend = [];
  const candidates = [];
  for (const r of rows || []) {
    if (r && r.double_spend_seen === true) excludedDoubleSpend.push(r);
    else candidates.push(r);
  }
  const ordered = orderPool(candidates);
  const excludedIncomplete = candidates.length - ordered.length;

  let ahead = 0;
  for (let i = 0; i < ordered.length; i++) {
    const e = ordered[i];
    e.seat = i + 1;
    e.weightAhead = ahead;
    e.block = null;
    ahead += e.weight;
  }

  if (med === null) {
    return {
      ordered,
      blocks: null,
      beyond: null,
      excluded_double_spend: excludedDoubleSpend.length,
      excluded_incomplete: excludedIncomplete,
    };
  }

  const { blocks: raw, beyond } = runPasses(ordered, med, base, nBlocks);
  const blocks = raw.map((b, i) => {
    for (const e of b.accepted) e.block = i + 1;
    const rates = b.accepted.map(e => e.rate).sort((x, y) => x - y);
    return {
      index: i + 1,
      accepted: b.accepted,
      tx_count: b.accepted.length,
      weight: b.weight,
      fees: b.fees,
      coinbase: b.coinbase,
      penalty: b.penalty,
      fee_rate_floor: rates.length ? rates[0] : null,
      fee_rate_median: median(rates),
      over_median: b.weight > med,
    };
  });

  return {
    ordered,
    blocks,
    beyond: {
      entries: beyond,
      tx_count: beyond.length,
      weight: beyond.reduce((s, e) => s + e.weight, 0),
    },
    excluded_double_spend: excludedDoubleSpend.length,
    excluded_incomplete: excludedIncomplete,
  };
}

/* tierPositions over entries already in order (the route reuses the order
   projectQueue built rather than sorting the pool five times). */
function tierPositionsOrdered(ordered, tiers, opts = {}) {
  const med = opts.median;
  const base = opts.base === undefined ? BASE_REWARD_PCN : toBig(opts.base);
  const nBlocks = opts.blocks === undefined ? QUEUE_BLOCKS : opts.blocks;
  const labels = opts.labels || ['slow', 'normal', 'fast', 'fastest'];
  return tiers.map((rate, k) => {
    if (!Number.isSafeInteger(rate) || rate < 0) throw new TypeError('a tier floor must be a non-negative integer rate');
    /* "behind every real row paying that rate or more": the first index
       whose rate is below the floor. The order is by rate, descending. */
    let at = ordered.length;
    for (let i = 0; i < ordered.length; i++) {
      if (ordered[i].rate < rate) { at = i; break; }
    }
    const phantom = {
      phantom: true,
      txid: null,
      key: null,
      weight: REF_WEIGHT,
      fee: rate * REF_WEIGHT,
      feeBig: BigInt(rate) * BigInt(REF_WEIGHT),
      rate,
      seen: null,
    };
    let weightAhead = 0;
    for (let i = 0; i < at; i++) weightAhead += ordered[i].weight;
    const withPhantom = ordered.slice(0, at);
    withPhantom.push(phantom);
    for (let i = at; i < ordered.length; i++) withPhantom.push(ordered[i]);
    const { blocks } = runPasses(withPhantom, med, base, nBlocks);
    let block = null;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].accepted.includes(phantom)) { block = i + 1; break; }
    }
    return { tier: labels[k] ?? String(k), rate, weight_ahead: weightAhead, block };
  });
}

/** For each tier floor (piconero per byte of weight, slow → fastest), the
 *  block a REF_WEIGHT transaction paying exactly that rate would land in
 *  (1..blocks, or null past the last), placed behind every real row paying
 *  that rate or more; and the weight ahead of it. Rows flagged
 *  double_spend_seen, and rows that cannot be placed, are left out, as in
 *  projectQueue. */
function tierPositions(rows, tiers, opts = {}) {
  const candidates = (rows || []).filter(r => !(r && r.double_spend_seen === true));
  return tierPositionsOrdered(orderPool(candidates), tiers, opts);
}

module.exports = {
  BASE_REWARD_PCN,
  FULL_REWARD_ZONE,
  COINBASE_RESERVED,
  REF_WEIGHT,
  QUEUE_BLOCKS,
  reward,
  orderPool,
  compareEntries,
  fillBlock,
  projectQueue,
  tierPositions,
  tierPositionsOrdered,
};
