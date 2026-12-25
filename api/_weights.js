/* api/_weights.js — what every transaction of a block weighs (XMRIRISH-20261223-34).

   Pure: no network, no store, no clock. `/api/xmr/block/<height or hash>/weights`
   (api/xmr.js) asks the nodes and hands their answers in. What a mined transaction's
   entry has to look like is what the recorder asks of it too (api/_record-core.js).

   A node does not say what a mined transaction weighs. It follows from the
   transaction itself (`txWeight`), and it can be checked: with the miner's
   transaction the weights add up to the `block_weight` in the block's own header.
   An answer that does not is not given. So a wrong size, a missing transaction and
   a rule that has changed all show. What leaves the sum right does not: a wrong
   fee, a wrong lock, a wrong number of inputs, two wrong sizes that cancel out, or
   a size and a `block_weight` that are wrong by as much, from a node that gave
   both. There it is one node's word.

   Nor does a node say it of a pending transaction that is asked for by its id. The shared reading of
   the pool works it out here too (`weightOf`, XMRIRISH-20261224-45). There no sum checks it.

   Underscore-prefixed so Vercel excludes it from serverless routing. */

'use strict';

const { isCount, hexBytes, decodedTx, txFeeFacts, askableIds, minedBatch, blockFacts } = require('./_record-core.js');

const WEIGHT_FIELDS = Object.freeze(['size', 'weight', 'fee', 'inputs', 'outputs']);

/* `rct_signatures.type`: how the output amounts are proven. */
const RCT_NONE = 0;
const RCT_BORROMEAN_MAX = 2; // up to here the weight is the size
const RCT_BULLETPROOF_MAX = 5;
const RCT_BULLETPROOF_PLUS = 6;
const PROOF_OUTPUTS_MAX = 16; // of one transaction, by consensus

/**
 * What a transaction of `size` bytes weighs, or null where that is not known: a type of proof that is
 * newer than this file, or numbers no transaction has.
 * One proof covers all outputs and grows with their logarithm, but the work of checking it with their
 * number. So a transaction with more than two is charged 80 % of what the shared proof saves it
 * (monerod's `get_transaction_weight_clawback`). `f` is how many 32-byte values the proof has beside
 * the ones that grow.
 */
function txWeight(size, outputs, rctType) {
  if (!(isCount(size) && size > 0 && isCount(outputs) && outputs > 0)) return null;
  if (!(isCount(rctType) && rctType <= RCT_BULLETPROOF_PLUS)) return null;
  if (rctType <= RCT_BORROMEAN_MAX) return size;
  if (outputs > PROOF_OUTPUTS_MAX) return null;
  if (outputs <= 2) return size;
  const f = rctType <= RCT_BULLETPROOF_MAX ? 9 : 6;
  const log2n = 32 - Math.clz32(outputs - 1); // of the outputs rounded up to a power of two
  const n = 2 ** log2n;
  return size + Math.floor(((n * 16 * (f + 14) - 32 * (f + 2 * (log2n + 6))) * 4) / 5);
}

/* The fee of a transaction from before RingCT: what its outputs leave of its inputs. Old outputs that
   no others match can still only be spent by one. */
function openFee({ vin, vout }) {
  const sum = (amounts) => amounts.reduce((a, b) => a + b, 0);
  const spent = sum(vin.map((i) => i?.key?.amount));
  return isCount(spent) ? spent - sum(vout.map((o) => o?.amount)) : null;
}

/** What a transaction of `size` bytes weighs, from its decoded JSON, or null where `txWeight` knows no
 *  weight or the JSON is none. */
function weightOf(json, size) {
  return Array.isArray(json?.vout) ? txWeight(size, json.vout.length, json.version === 1 ? RCT_NONE : json.rct_signatures?.type) : null;
}

/** The `unlock_time` in a transaction's decoded JSON, or null when there is none that can be read. It is
 *  the number that `JSON.parse` makes of it, so past 2^53 it is the nearest one that a number can hold. */
function lockOf(json) {
  const lock = json?.unlock_time;
  return Number.isInteger(lock) && lock >= 0 ? lock : null;
}

/** What one `/get_transactions` entry says of a transaction: the recorder's facts (`txFeeFacts`) and its
 *  inputs, outputs, weight and lock (`lockOf`), or null when it cannot be read. */
function txWeightFacts(raw) {
  const json = decodedTx(raw);
  if (json === null || !Array.isArray(json.vin) || !Array.isArray(json.vout)) return null;
  const facts = txFeeFacts({ ...raw, as_json: json });
  return {
    ...facts,
    fee: json.version === 1 ? openFee(json) : facts.fee,
    inputs: json.vin.length,
    outputs: json.vout.length,
    weight: weightOf(json, facts.size),
    lock: lockOf(json),
  };
}

/** The facts of the transactions `ids` from one `/get_transactions` answer, by id, or null unless it
 *  has all of them and says of each one that it was mined at `height`. */
function weightBatch(answer, ids, height) {
  return minedBatch(answer, ids, height, (raw) => {
    const t = txWeightFacts(raw);
    return t !== null && t.blockHeight === height ? t : null;
  });
}

/* How many bytes monero's varint takes for `n`: seven bits of it in each. */
const varintBytes = (n) => (isCount(n) ? Math.ceil(n.toString(2).length / 7) : NaN);

/* The bytes of the miner's transaction: what the block's own blob has beside its head (two versions, the
   time, the last block's hash, a 4-byte nonce) and the list of its `txs` ids. Not above 0 when the
   answer is without one of these. */
function minerTxBytes(block, txs) {
  const { major_version: major, minor_version: minor, timestamp } = block.block_header;
  const head = varintBytes(major) + varintBytes(minor) + varintBytes(timestamp) + 32 + 4;
  return hexBytes(block.blob) - head - (varintBytes(txs) + 32 * txs);
}

/**
 * The body of `/block/<ref>/weights` for a node's own `get_block` result: `{ body }`, or `{ failed }`,
 * the first check it did not pass:
 *   ids           the block names as many transactions as it counts, and none twice
 *   miner         the miner's transaction can be measured
 *   transactions  every one of them came, once, mined in this block and with all of its bytes
 *   weight        there is a rule for what each of them weighs
 *   sum           the weights add up to the block's
 * `locks` has `[index in rows, unlock_time]` for each transaction with a lock of its own. It is empty
 * when none has one, and null when one of them could not be read: then nobody can say which have none.
 * `readTxs(ids, height)` gives the facts of the transactions by id (`weightBatch`), or null when not all
 * of them came. It is not called for a block that fails before.
 */
async function weighBlock(block, readTxs) {
  const { height, hash, block_weight: blockWeight } = block.block_header;
  const own = blockFacts(block, height);
  const ids = askableIds(own?.minedIds);
  if (ids === null) return { failed: 'ids' };
  const miner = { size: minerTxBytes(block, ids.length), outputs: own.payouts };
  if (!(miner.size > 0 && miner.outputs > 0)) return { failed: 'miner' };

  const facts = await readTxs(ids, height);
  const txs = facts === null ? [] : ids.map((id) => facts.get(id)).filter(Boolean);
  if (txs.length !== ids.length) return { failed: 'transactions' };
  if (txs.some((t) => t.weight === null)) return { failed: 'weight' };
  if (txs.reduce((sum, t) => sum + t.weight, miner.size) !== blockWeight) return { failed: 'sum' };

  const rows = txs.map((t) => WEIGHT_FIELDS.map((field) => t[field]));
  const locks = txs.some((t) => t.lock === null) ? null : txs.map((t, i) => [i, t.lock]).filter(([, lock]) => lock !== 0);
  return { body: { height, hash, block_weight: blockWeight, fields: [...WEIGHT_FIELDS], rows, locks, miner } };
}

module.exports = { WEIGHT_FIELDS, txWeight, weightOf, lockOf, txWeightFacts, weightBatch, weighBlock };
