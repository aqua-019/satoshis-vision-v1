/* verify-tx-parse.mjs — offline unit test for api/xmr.js tx parsing.
   Run: node api/_tests/verify-tx-parse.mjs
   The sandbox has no network egress to Monero nodes, so we verify the pure
   parseTransaction / txSizeFromEntry helpers against committed fixtures that
   mirror a monerod get_transactions(decode_as_json:true) tx entry. */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const xmrHandler = require('../xmr.js');
const {
  parseTransaction, txSizeFromEntry, handleEmission, poolTxRow, feeTierIndex,
  FEE_TIER_LABELS, noteFirstSightings, newFirstSeenState,
  handleMempool, readPool, shapeMempool, shapeQueue, rpc, getVerifiedTipInfo, validateGetInfo, cacheControlFor,
  rpcHttp, fetchPoolJson, hydratedTxToPoolEntry, TX_BATCH_SIZE,
  newEmptyPoolState, poolStatsNonEmpty, poolNodeOrder,
  listEmptyPoolNodes, EMPTY_POOL_COOLDOWN_MS,
  newUnsupportedEndpointsState, recordUnsupportedEndpoint, isEndpointUnsupported, endpointNodeOrder,
  listUnsupportedNodes, UNSUPPORTED_ENDPOINT_COOLDOWN_MS,
} = xmrHandler;
const { REFERENCE_MAINNET, markNodeDown, markNodeUp, isNodeCold, _resetHealth } = require('../_nodes.js');
const { MAX_UPSTREAM_BYTES, MAX_TX_LIST_BYTES, boundedJson } = require('../_bounded.js');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* The request that the function gets for an address as it is typed: the rewrite of vercel.json adds
   the rest of the path as `_p`, the platform once more as `path`, both behind what the caller wrote. */
const asGiven = (address) => {
  const [path, typed] = address.split('?');
  const rest = path.slice('/api/xmr/'.length);
  const pairs = [...new URLSearchParams(typed), ['_p', rest], ['path', rest]];
  return { method: 'GET', url: `${path}?${new URLSearchParams(pairs)}`, query: Object.fromEntries(pairs), headers: {} };
};

let failed = 0;
function check(label, cond) {
  if (cond) {
    console.log(`✅ ${label}`);
  } else {
    console.log(`❌ ${label}`);
    failed++;
  }
}

const TXID = 'a'.repeat(64);

/* Build a 16-member ring key_offsets array (relative offsets). */
const ringOffsets = Array.from({ length: 16 }, (_, i) => i === 0 ? 1234567 : 42 + i);

/* as_json string mirroring what monerod returns. parseTransaction reads:
   version, unlock_time, vin[].key.{k_image,key_offsets}, vout[].target.tagged_key.{key,view_tag},
   rct_signatures.{type,txnFee}, extra. */
const asJson = JSON.stringify({
  version: 2,
  unlock_time: 0,
  vin: [
    { key: { k_image: 'aa'.repeat(32), key_offsets: ringOffsets } },
    { key: { k_image: 'bb'.repeat(32), key_offsets: ringOffsets } },
  ],
  vout: [
    { target: { tagged_key: { key: 'cc'.repeat(32), view_tag: 'aa' } } },
    { target: { tagged_key: { key: 'dd'.repeat(32), view_tag: 'bb' } } },
  ],
  rct_signatures: { type: 6, txnFee: 34160000 },
  extra: [1, 2, 3, 4, 5],
});

/* DELIBERATELY length 5000 (not 3694) so size 2500 proves it's COMPUTED from
   as_hex, not the old 1847 constant. */
const AS_HEX = '0'.repeat(5000);

const confirmedFixture = {
  as_hex: AS_HEX,
  as_json: asJson,
  block_height: 3242000,
  block_hash: 'f'.repeat(64),
  block_timestamp: 1718000000,
  in_pool: false,
  confirmations: 5,
  received_timestamp: 1717999000,
};

const out = parseTransaction(confirmedFixture, TXID);

check('blob_size === 2500 (as_hex.length/2, NOT 1847)', out.blob_size === 2500);
check('blob_size is not the 1847 fallback', out.blob_size !== 1847);
check('fee === 34160000', out.fee === 34160000);
check('fee_rate === 34160000/2500 (real, finite)',
  out.fee_rate === 34160000 / 2500 && Number.isFinite(out.fee_rate));
check('ring_size === 16 (vin[0].key.key_offsets.length)', out.ring_size === 16);
check('input_count === vin.length (2)', out.input_count === 2);
check('output_count === vout.length (2)', out.output_count === 2);
check('block_height === 3242000', out.block_height === 3242000);
check("status === 'confirmed'", out.status === 'confirmed');
check('confirmed === true', out.confirmed === true);
check('txid passed through', out.txid === TXID);
check('confirmations === 5', out.confirmations === 5);
check('rct_type === 6', out.rct_type === 6);
check('has_view_tags === true', out.has_view_tags === true);
check('version === 2', out.version === 2);

/* RingCT — amounts are hidden. No amount/amount_commitment key anywhere. */
const serialized = JSON.stringify(out);
check('no "amount" key in output', !/"amount"/.test(serialized));
check('no "amount_commitment" key in output', !/"amount_commitment"/.test(serialized));

/* Mempool fixture: in_pool true, no block_height. */
const mempoolFixture = {
  as_hex: '0'.repeat(4000),
  as_json: asJson,
  block_height: null,
  block_hash: null,
  in_pool: true,
  confirmations: 0,
  received_timestamp: 1718000123,
};
const memOut = parseTransaction(mempoolFixture, TXID);
check("mempool status === 'mempool'", memOut.status === 'mempool');
check('mempool block_height === null', memOut.block_height === null);
check('mempool confirmed === false', memOut.confirmed === false);
check('mempool in_pool === true', memOut.in_pool === true);
check('mempool blob_size === 2000 (computed)', memOut.blob_size === 2000);

/* txSizeFromEntry edge cases. */
check('txSizeFromEntry({}) === null (NOT 1847)', txSizeFromEntry({}) === null);
check('txSizeFromEntry(null) === null', txSizeFromEntry(null) === null);
check('txSizeFromEntry({as_hex:"abcd"}) === 2', txSizeFromEntry({ as_hex: 'abcd' }) === 2);
check('txSizeFromEntry falls back to pruned/prunable hex',
  txSizeFromEntry({ pruned_as_hex: '00'.repeat(10), prunable_as_hex: '00'.repeat(5) }) === 15);

/* ── p4·M9a · the pool row ────────────────────────────────────────────────
   /get_transaction_pool entries carry `tx_json` (a JSON string), `id_hash`,
   `blob_size`, `fee`, `receive_time`. The pre-p4·M9a builder read ring_size as
   `vin.length` — the INPUT COUNT — and tagged every mainnet tx `priority`
   against thresholds three orders under the fee floor. Both are pinned here
   with a FALSIFIABILITY PAIR each: the assertion, and a computation of what the
   old derivation would have said on the same fixture, which must DIFFER — an
   assertion the old code also satisfies proves nothing about the fix. */
console.log('\n— pool row (p4·M9a) —');
const NODE_TIERS = [20000, 80000, 320000, 4000000];   // monerod get_fee_estimate.fees, pcn/B
const poolEntry = {
  id_hash: 'c1'.repeat(32),
  blob_size: 1532,
  fee: 30640000,                 // 30640000 / 1532 = 20000 pcn/B — the floor, the production sample's rate
  receive_time: 0,               // what production answered on 2026-09-01
  relayed: true, double_spend_seen: false, do_not_relay: false, kept_by_block: false,
  tx_json: asJson,               // two inputs, each a 16-member ring
};
const row = poolTxRow(poolEntry, NODE_TIERS, null);
check('pool ring_size === 16 (vin[0].key.key_offsets.length)', row.ring_size === 16);
check('pool input_count === 2 (vin.length)', row.input_count === 2);
check('CONTROL · the pre-fix derivation (vin.length) reads 2 here, so the assertion above discriminates',
  JSON.parse(asJson).vin.length === 2 && JSON.parse(asJson).vin.length !== row.ring_size);
check('fee_rate === 20000', row.fee_rate === 20000);
check("fee_tier === 'slow' — the node's floor tier, NOT 'priority'", row.fee_tier === 'slow');
check('CONTROL · the pre-fix thresholds (>80 ⇒ priority) would have tagged this rate priority', 20000 > 80);
check('receive_time 0 passes through as 0 (the client decides what an absence is)', row.receive_time === 0);
check('first_seen_here is null when this instance has no sighting', row.first_seen_here === null);
check('first_seen_here carries the sighting when given', poolTxRow(poolEntry, NODE_TIERS, 1718000100).first_seen_here === 1718000100);
check('malformed tx_json degrades the row, not the endpoint (ring 16 by consensus, counts 1/2)',
  (() => { const r = poolTxRow({ ...poolEntry, tx_json: '{not json' }, NODE_TIERS, null); return r.ring_size === 16 && r.input_count === 1 && r.output_count === 2; })());

/* Boundary semantics must equal the client's feeTierIndex (app/src/data/map.ts):
   strict `<` against tiers[1..3], so a rate EXACTLY at a tier floor belongs to
   that tier. */
check("feeTierIndex(19999) === 0 (slow)", feeTierIndex(19999, NODE_TIERS) === 0);
check("feeTierIndex(80000) === 1 (normal — a rate AT the floor is IN the tier)", feeTierIndex(80000, NODE_TIERS) === 1);
check("feeTierIndex(319999) === 1 (normal)", feeTierIndex(319999, NODE_TIERS) === 1);
check("feeTierIndex(4000000) === 3 (fastest)", feeTierIndex(4000000, NODE_TIERS) === 3);
check('feeTierIndex with no tiers === -1, and the row tags null — never a default',
  feeTierIndex(20000, null) === -1 && poolTxRow(poolEntry, null, null).fee_tier === null);
check("FEE_TIER_LABELS is slow·normal·fast·fastest", FEE_TIER_LABELS.join('·') === 'slow·normal·fast·fastest');

/* ── p4·M9a · the sighting memory ─────────────────────────────────────────
   Driven with its own state object over four polls. */
console.log('\n— first-sighting memory (p4·M9a) —');
const st = newFirstSeenState();
noteFirstSightings(st, ['a', 'b'], 1000);            // cold start: a, b already present
check('poll 1 · a txid present at the first poll is NOT stamped', st.seen.size === 0 && st.baseline.has('a') && st.baseline.has('b'));
check('poll 1 · first_seen_since is the first poll', st.since === 1000);
noteFirstSightings(st, ['a', 'b', 'c'], 1003);       // c arrives while watched
check('poll 2 · a txid that arrived while watched is stamped at THAT poll', st.seen.get('c') === 1003);
check('poll 2 · the baseline txids are still not stamped', !st.seen.has('a') && !st.seen.has('b'));
noteFirstSightings(st, ['a', 'c'], 1006);            // b mined
check('poll 3 · c keeps its ORIGINAL stamp on a later poll', st.seen.get('c') === 1003);
check('poll 3 · a baseline txid that left the pool is dropped from the baseline', !st.baseline.has('b') && st.baseline.has('a'));
noteFirstSightings(st, ['a'], 1009);                 // c mined
check('poll 4 · a stamped txid that left the pool is forgotten (bounded by the pool)', !st.seen.has('c') && st.seen.size === 0);
noteFirstSightings(st, ['a', 'b'], 1012);            // b's hash returns (a reorg re-adds it)
check('poll 5 · a txid that left and came back is stamped as a new arrival', st.seen.get('b') === 1012);

/* ── Coinbase / miner_tx integrity ──────────────────────────────────────
   monerod returns coinbase transactions with vin:[{gen:{height}}], rct_signatures:{type:0},
   and plaintext vout[].amount (piconero). Ensure rct_type stays 0 (not || 6),
   ring_size stays 0 (not || 16), miner_reward sums vout piconero, and NO "amount"
   property key is ever serialized anywhere in the response. */
console.log('\n— coinbase tx parsing —');
const coinbaseAsJson = JSON.stringify({
  version: 2,
  unlock_time: 3242060,
  vin: [{ gen: { height: 3242000 } }],
  // verify-tx-parse checks serialized JSON output (never source reads), so plain `amount:` is clearest.
  vout: [{ amount: 600341600000, target: { tagged_key: { key: 'ee'.repeat(32), view_tag: '1a' } } }],
  rct_signatures: { type: 0 },
  extra: [1, 2, 3],
});
const cbOut = parseTransaction({
  as_hex: '00'.repeat(142),
  as_json: coinbaseAsJson,
  block_height: 3242000,
  block_hash: 'f'.repeat(64),
  block_timestamp: 1718000000,
  in_pool: false,
  confirmations: 12,
}, '0'.repeat(64));
check('coinbase is_coinbase === true', cbOut.is_coinbase === true);
check('coinbase gen_height === 3242000', cbOut.gen_height === 3242000);
check('coinbase miner_reward === 600341600000 piconero', cbOut.miner_reward === 600341600000);
check('coinbase rct_type === 0 (NOT coerced to 6)', cbOut.rct_type === 0);
check('coinbase ring_size === 0 (NOT coerced to 16)', cbOut.ring_size === 0);
check('coinbase input_count === 0', cbOut.input_count === 0);
check('coinbase fee === 0', cbOut.fee === 0);
check('coinbase output carries NO "amount" key', !/"amount"/.test(JSON.stringify(cbOut)));
check('regular tx is_coinbase === false and miner_reward === null', out.is_coinbase === false && out.miner_reward === null);
check('malformed as_json degrades gracefully without throwing',
  (() => { const bad = parseTransaction({ as_hex: '0000', as_json: '{corrupt', in_pool: true }, TXID); return bad.blob_size === 2 && bad.in_pool === true; })());

/* ── Pre-2017 version 1 (non-RingCT) user transaction & consensus emission ── */
console.log('\n— pre-2017 v1 tx & emission curve —');
const v1Out = parseTransaction({
  as_hex: '00'.repeat(520),
  as_json: JSON.stringify({
    version: 1,
    unlock_time: 0,
    vin: [
      { key: { amount: 1000000000000, key_offsets: [10, 20, 30, 40, 50], k_image: 'aa'.repeat(32) } },
    ],
    vout: [
      { amount: 990000000000, target: { key: 'bb'.repeat(32) } },
    ],
    extra: [1],
  }),
  block_height: 800000,
  block_hash: 'e'.repeat(64),
  block_timestamp: 1445000000,
  in_pool: false,
  confirmations: 2500000,
}, '1'.repeat(64));
check('pre-2017 v1 tx is_coinbase === false', v1Out.is_coinbase === false);
check('pre-2017 v1 tx version === 1', v1Out.version === 1);
check('pre-2017 v1 tx rct_type === 0 (NOT mislabelled 6)', v1Out.rct_type === 0);
check('pre-2017 v1 tx ring_size === 5', v1Out.ring_size === 5);
check('pre-2017 v1 tx fee derived from vin - vout (10000000000 pcn)', v1Out.fee === 10000000000);
check('pre-2017 v1 tx output carries NO "amount" key', !/"amount"/.test(JSON.stringify(v1Out)));

const em = handleEmission(3700000);
const pt24m = em.curve_points.find((p) => p.height === 2400000);
const pt4m = em.curve_points.find((p) => p.height === 4000000);
const pt5m = em.curve_points.find((p) => p.height === 5000000);
check('emission at block 2.4M matches Monero consensus (~17.95M, not 11.6M)', pt24m && pt24m.supply === 17950013);
check('emission tail slope 4M -> 5M is 0.6 XMR/block (+600,000 XMR)', pt4m && pt5m && Math.round(pt5m.supply - pt4m.supply) === 600000);

/* ── The coins from the exact start of the tail (XMRIRISH-20261227-82) ── */
{
  const TAIL_START = 2641623;
  /* Monero's own rule, in piconero: the reward is what is still to come, divided by 2^20 while a block took
     one minute and by 2^19 since block 1009827, and never less than 0.6 XMR after that. */
  const ALL = 2n ** 64n - 1n;
  const TAIL_REWARD = 600000000000n;
  const xmrOf = (pico) => Number(pico / 10n ** 10n) / 100;
  const byRule = {};
  for (let height = 0, coins = 0n; height <= 2400000; height++) {
    if (height % 400000 === 0) byRule[height] = xmrOf(coins);
    coins += (ALL - coins) >> (height < 1009827 ? 20n : 19n);
  }
  const startOfTail = xmrOf(ALL - TAIL_REWARD * 2n ** 19n);

  const supplyAt = (height) => handleEmission(height).current_supply_xmr;
  const start = handleEmission(TAIL_START);
  const steps = [0, 1, 2, 10, 1195227].map((blocks) => supplyAt(TAIL_START + blocks));
  check(`emission: at block 2,641,623 there are 18,132,171.27 XMR, as the rule gives them, and 0.6 more for each block after it (${steps.join(' · ')})`,
    startOfTail === 18132171.27 && steps.join() === [18132171.27, 18132171.87, 18132172.47, 18132177.27, 18849307.47].join());
  const long = Array.from({ length: 2000 }, (_, i) => supplyAt(3836850 + i)).filter((supply) => !/^\d+(\.\d\d?)?$/.test(String(supply)));
  check(`emission: never more than two decimals (${long.length} of 2,000 have, ${long[0] ?? 'none'})`, long.length === 0);
  check(`emission: the tail began on 2022-06-09, at block 2,641,623 (${start.tail_emission_started_date}, ${start.tail_emission_started_height})`,
    start.tail_emission_started_date === '2022-06-09' && start.tail_emission_started_height === TAIL_START);

  const curve = Object.fromEntries(em.curve_points.map((p) => [p.height, p.supply]));
  const tail = [TAIL_START, 3700000, 4000000, 5000000, 6000000].map((height) => curve[height]);
  check(`emission: the curve has the exact start too, and goes on from it (${tail.join(' · ')})`,
    tail.join() === [18132171.27, 18767197.47, 18947197.47, 19547197.47, 20147197.47].join());
  const off = Object.keys(byRule).map((height) => Math.abs(curve[height] - byRule[height]));
  check(`emission: the curve agrees with the rule to a coin at 400,000, 2,400,000 and the points between them (${off.map((x) => x.toFixed(2)).join(' · ')} off)`,
    off.length === 7 && off.every((x) => x < 1));
  check('emission: the answer has the keys and types that it had',
    JSON.stringify(Object.entries(em).map(([key, value]) => [key, Array.isArray(value) ? Object.values(value[0]).map((x) => typeof x) : typeof value]))
      === JSON.stringify([['current_height', 'number'], ['current_supply_xmr', 'number'], ['tail_emission_started_height', 'number'], ['tail_emission_started_date', 'string'],
        ['block_reward_current', 'number'], ['daily_emission_xmr', 'number'], ['annual_inflation_pct', 'number'], ['curve_points', ['number', 'number']]]));
}

/* ── Empty mempool list failover & offending-node recording ──────────────
   Two-polarity offline verification:
     • Positive: node 0 returns an empty/absent `transactions` list while
       /get_transaction_pool_stats reports 420 KB / 1 tx ⇒ fails over to
       node 1, returns node 1's transactions, records node 0 in emptyPoolState
       + console.warn + public `empty_pool_nodes`, and demotes node 0 to the
       back of the pool cascade on the next request without calling markNodeDown.
     • Negative: when stats ALSO say the pool is empty (txs_total=0, bytes_total=0),
       an empty transactions list does NOT fault node 0 or cascade to node 1.
     • All-empty discrepancy: preserves existing first-seen sightings instead of
       pruning them against a bogus empty list.
     • Privacy: env-supplied private node hostnames never leak into `empty_pool_nodes`
       or warn logs (redacted to "configured-node"). */
console.log('\n— empty mempool list failover —');
const T0_MS = 1_750_000_000_000;
// Public mainnet hosts used in offline failover fixtures. Reordered 2026-12-15
// in api/_nodes.js (V7-00a / X2): HTTPS hosts lead slots 0..4, plain-HTTP
// opennode.xmr-tw.org is slot 5 (checked explicitly below).
const PUB_A = 'http://opennode.xmr-tw.org:18089';
const PUB_B = 'https://xmr-node.cakewallet.com:18081';
const PUB_C = 'https://mainnet.xmr.kernal.eu:18089';
const PUB_D = 'https://xmr.privacygateway.io';
const PUB_E = 'https://anstee.dev:18081';
const PUB_F = 'https://node.chaoswg.dev';
check('REFERENCE_MAINNET puts all 5 HTTPS hosts before the plain-HTTP fallback',
  JSON.stringify(REFERENCE_MAINNET) === JSON.stringify([PUB_B, PUB_C, PUB_D, PUB_E, PUB_F, PUB_A]));
const SAMPLE_POOL_TX = { ...poolEntry, id_hash: 'd1'.repeat(32) };

{
  // Positive polarity: PUB_A omits transactions, PUB_B returns [], PUB_C returns real tx
  const emptyState = newEmptyPoolState();
  const seenState = newFirstSeenState();
  const fetchedUrls = [];
  const downCalls = [];
  const warns = [];
  const mp = await handleMempool({
    now: T0_MS,
    emptyPoolState: emptyState,
    firstSeenState: seenState,
    nodes: () => [PUB_A, PUB_B, PUB_C],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 1, bytes_total: 420000, fee_total: 90000000, oldest: Math.floor(T0_MS / 1000) - 60 } }),
    fetch: async (url) => {
      fetchedUrls.push(url);
      if (url.startsWith(PUB_A)) return { ok: true, json: async () => ({ status: 'OK' }) };
      if (url.startsWith(PUB_B)) return { ok: true, json: async () => ({ status: 'OK', transactions: [] }) };
      return { ok: true, json: async () => ({ status: 'OK', transactions: [SAMPLE_POOL_TX] }) };
    },
    markNodeDown: (n) => downCalls.push(n),
    markNodeUp: () => {},
    warn: (...args) => warns.push(args),
  });
  check('failover reaches node with real txs (tx_count === 1, not 0)', mp.tx_count === 1 && mp.recent_txs.length === 1);
  check('cascade queried PUB_A, PUB_B, then PUB_C in order',
    fetchedUrls.length === 3 && fetchedUrls[0].startsWith(PUB_A) && fetchedUrls[1].startsWith(PUB_B) && fetchedUrls[2].startsWith(PUB_C));
  check('empty-pool nodes are NOT transport-marked down (markNodeDown called 0 times)', downCalls.length === 0);
  check('both offending public nodes recorded in emptyState and empty_pool_nodes',
    emptyState.has(PUB_A) && emptyState.has(PUB_B) && !emptyState.has(PUB_C) &&
    JSON.stringify(mp.empty_pool_nodes) === JSON.stringify(['opennode.xmr-tw.org:18089', 'xmr-node.cakewallet.com:18081']));
  check('structured warn emitted for both offending nodes', warns.length === 2);

  // Second request 3s later on warm instance: PUB_C leads, PUB_A/PUB_B demoted to back
  const fetchedUrls2 = [];
  const mp2 = await handleMempool({
    now: T0_MS + 3000,
    emptyPoolState: emptyState,
    firstSeenState: seenState,
    nodes: () => [PUB_A, PUB_B, PUB_C],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 1, bytes_total: 420000 } }),
    fetch: async (url) => {
      fetchedUrls2.push(url);
      return { ok: true, json: async () => ({ status: 'OK', transactions: [SAMPLE_POOL_TX] }) };
    },
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: () => {},
  });
  check('warm follow-up hits healthy PUB_C FIRST in 1 hop', fetchedUrls2.length === 1 && fetchedUrls2[0].startsWith(PUB_C) && mp2.tx_count === 1);
  check('warm follow-up still reports recorded offending nodes during cooldown',
    JSON.stringify(mp2.empty_pool_nodes) === JSON.stringify(['opennode.xmr-tw.org:18089', 'xmr-node.cakewallet.com:18081']));

  // After cooldown expires, original cascade order is restored and recovery clears offending status
  const restoredOrder = poolNodeOrder([PUB_A, PUB_B, PUB_C], emptyState, T0_MS + EMPTY_POOL_COOLDOWN_MS + 1);
  check('after cooldown expires, original cascade order restores and offenders clear',
    JSON.stringify(restoredOrder) === JSON.stringify([PUB_A, PUB_B, PUB_C]) &&
    listEmptyPoolNodes(emptyState, T0_MS + EMPTY_POOL_COOLDOWN_MS + 1).length === 0);
}

{
  // Negative polarity: genuinely empty pool (txs_total === 0 && bytes_total === 0)
  const emptyState = newEmptyPoolState();
  const seenState = newFirstSeenState();
  const fetchedUrls = [];
  const warns = [];
  const mp = await handleMempool({
    now: T0_MS,
    emptyPoolState: emptyState,
    firstSeenState: seenState,
    nodes: () => [PUB_A, PUB_B],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 0, bytes_total: 0 } }),
    fetch: async (url) => {
      fetchedUrls.push(url);
      return { ok: true, json: async () => ({ status: 'OK', transactions: [] }) };
    },
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: (...args) => warns.push(args),
  });
  check('genuinely empty pool stops at node 0 without cascading or faulting',
    fetchedUrls.length === 1 && mp.tx_count === 0 && emptyState.size === 0 &&
    mp.empty_pool_nodes.length === 0 && warns.length === 0);
  check('poolStatsNonEmpty returns false for zero/missing stats and true for bytes_total>0 or txs_total>0',
    !poolStatsNonEmpty(null) && !poolStatsNonEmpty({ pool_stats: { txs_total: 0, bytes_total: 0 } }) &&
    poolStatsNonEmpty({ pool_stats: { bytes_total: 420000 } }) && poolStatsNonEmpty({ pool_stats: { txs_total: 1 } }));
}

{
  // All-empty discrepancy preserves FIRST_SEEN and redacts private env hostnames
  const SENTINEL_HOST = 'sentinel-private-node-9f1c.invalid:18081';
  const emptyState = newEmptyPoolState();
  const seenState = newFirstSeenState();
  noteFirstSightings(seenState, ['tx-base'], 1000);
  noteFirstSightings(seenState, ['tx-base', 'tx-seen'], 1003);
  const warns = [];
  const mp = await handleMempool({
    now: T0_MS,
    emptyPoolState: emptyState,
    firstSeenState: seenState,
    nodes: () => [`http://${SENTINEL_HOST}`],
    rpc: async () => ({ block_weight_limit: 600000, fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 50, bytes_total: 120000 } }),
    fetch: async () => ({ ok: true, json: async () => ({ status: 'OK', transactions: [] }) }),
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: (...args) => warns.push(args),
  });
  check('all-empty discrepancy does NOT wipe first-seen memory', seenState.seen.get('tx-seen') === 1003);
  check('private env node is recorded internally but redacted in public response and warn log',
    emptyState.has(`http://${SENTINEL_HOST}`) &&
    JSON.stringify(mp.empty_pool_nodes) === JSON.stringify(['configured-node']) &&
    !JSON.stringify(mp).includes(SENTINEL_HOST) &&
    !JSON.stringify(warns).includes(SENTINEL_HOST));
}

/* ── Per-(node, endpoint) 404 memory (rpcHttp & fetchPoolJson) ────────────
   HTTP 404 means "endpoint unsupported on this node" — remember per (node, path)
   and NEVER call markNodeDown(). Timeouts, DNS/network errors, and 5xx STILL
   call markNodeDown(). */
console.log('\n— per-(node, endpoint) 404 memory —');
{
  const unsupported = newUnsupportedEndpointsState();
  const downCalls = [];
  const upCalls = [];
  const warns = [];
  const calls = [];
  const res = await rpcHttp('/get_outs', { outputs: [] }, {
    now: T0_MS,
    unsupportedState: unsupported,
    nodes: () => [PUB_B, PUB_C, PUB_D],
    fetch: async (url) => {
      calls.push(url);
      if (url.startsWith(PUB_B)) return { ok: false, status: 404 };
      if (url.startsWith(PUB_C)) return { ok: false, status: 503 };
      return { ok: true, status: 200, json: async () => ({ status: 'OK', outs: [] }) };
    },
    markNodeDown: (n) => downCalls.push(n),
    markNodeUp: (n) => upCalls.push(n),
    warn: (...a) => warns.push(a),
  });
  check('rpcHttp recovers from 404 on PUB_B and 503 on PUB_C by succeeding on PUB_D',
    res && res.status === 'OK' && calls.length === 3);
  check('rpcHttp 404 on PUB_B does NOT call markNodeDown (only 503 on PUB_C does)',
    !downCalls.includes(PUB_B) && downCalls.includes(PUB_C) && upCalls.includes(PUB_B));
  check('rpcHttp records (PUB_B, /get_outs) without benching PUB_B on /get_transaction_pool_stats',
    isEndpointUnsupported(unsupported, PUB_B, '/get_outs', T0_MS + 1) &&
    !isEndpointUnsupported(unsupported, PUB_B, '/get_transaction_pool_stats', T0_MS + 1) &&
    !isEndpointUnsupported(unsupported, PUB_C, '/get_outs', T0_MS + 1));
  check('endpointNodeOrder demotes PUB_B for /get_outs ONLY and preserves it at slot 0 for other endpoints',
    JSON.stringify(endpointNodeOrder([PUB_B, PUB_C, PUB_D], '/get_outs', unsupported, T0_MS + 1)) === JSON.stringify([PUB_C, PUB_D, PUB_B]) &&
    JSON.stringify(endpointNodeOrder([PUB_B, PUB_C, PUB_D], '/get_transaction_pool_stats', unsupported, T0_MS + 1)) === JSON.stringify([PUB_B, PUB_C, PUB_D]));
  check('after UNSUPPORTED_ENDPOINT_COOLDOWN_MS, unsupported entry expires and order restores',
    !isEndpointUnsupported(unsupported, PUB_B, '/get_outs', T0_MS + UNSUPPORTED_ENDPOINT_COOLDOWN_MS + 1) &&
    JSON.stringify(endpointNodeOrder([PUB_B, PUB_C, PUB_D], '/get_outs', unsupported, T0_MS + UNSUPPORTED_ENDPOINT_COOLDOWN_MS + 1)) === JSON.stringify([PUB_B, PUB_C, PUB_D]));

  // Transport error (timeout/DNS throw) still calls markNodeDown
  const downOnThrow = [];
  await rpcHttp('/get_transaction_pool_stats', {}, {
    now: T0_MS,
    unsupportedState: newUnsupportedEndpointsState(),
    nodes: () => [PUB_A],
    fetch: async () => { throw new Error('ENOTFOUND'); },
    markNodeDown: (n) => downOnThrow.push(n),
    markNodeUp: () => {},
    warn: () => {},
  });
  check('rpcHttp transport/DNS failure still calls markNodeDown', downOnThrow.length === 1 && downOnThrow[0] === PUB_A);
}

{
  // fetchPoolJson: 404 records unsupported without markNodeDown; 502 and timeout call markNodeDown
  const unsupported = newUnsupportedEndpointsState();
  const downCalls = [];
  const upCalls = [];
  const r404 = await fetchPoolJson(
    PUB_B, Date.now() + 5000,
    async () => ({ ok: false, status: 404 }),
    (n) => downCalls.push(n),
    (n) => upCalls.push(n),
    unsupported, T0_MS, () => {},
  );
  const r502 = await fetchPoolJson(
    PUB_C, Date.now() + 5000,
    async () => ({ ok: false, status: 502 }),
    (n) => downCalls.push(n),
    (n) => upCalls.push(n),
    unsupported, T0_MS, () => {},
  );
  const rErr = await fetchPoolJson(
    PUB_D, Date.now() + 5000,
    async () => { throw new Error('AbortError'); },
    (n) => downCalls.push(n),
    (n) => upCalls.push(n),
    unsupported, T0_MS, () => {},
  );
  check('fetchPoolJson 404 returns status 404, records unsupported, and does NOT call markNodeDown',
    r404.status === 404 && r404.data === null &&
    !downCalls.includes(PUB_B) && upCalls.includes(PUB_B) &&
    isEndpointUnsupported(unsupported, PUB_B, '/get_transaction_pool', T0_MS + 1));
  check('fetchPoolJson 502 and timeout still call markNodeDown and do NOT mark unsupported',
    r502.status === 502 && rErr.status === null &&
    downCalls.includes(PUB_C) && downCalls.includes(PUB_D) &&
    !isEndpointUnsupported(unsupported, PUB_C, '/get_transaction_pool', T0_MS + 1) &&
    !isEndpointUnsupported(unsupported, PUB_D, '/get_transaction_pool', T0_MS + 1));
}

/* ── Restricted-RPC mempool hydration (/get_transaction_pool_hashes + /get_transactions) ── */
console.log('\n— restricted-RPC mempool hydration —');
{
  // Pure entry conversion: blob_size from as_hex/2, weight null unless provided, receive_time 0, no "amount" key
  const rawNoWeight = {
    tx_hash: 'e1'.repeat(32),
    as_hex: 'ab'.repeat(1532),
    as_json: asJson,
    in_pool: true,
    relayed: true,
    double_spend_seen: false,
    received_timestamp: 0,
  };
  const entryNoWeight = hydratedTxToPoolEntry(rawNoWeight);
  const rowNoWeight = poolTxRow(entryNoWeight, NODE_TIERS, null);
  check('hydrated blob_size === 1532 (as_hex.length / 2, NOT 1847)', entryNoWeight.blob_size === 1532 && rowNoWeight.blob_size === 1532);
  check('hydrated weight === null when node omits weight', entryNoWeight.weight === null && rowNoWeight.weight === null);
  check('hydrated weight preserved when node provides finite number',
    poolTxRow(hydratedTxToPoolEntry({ ...rawNoWeight, weight: 2048 }), NODE_TIERS, null).weight === 2048);
  check('hydrated receive_time === 0 (never invented)', entryNoWeight.receive_time === 0 && rowNoWeight.receive_time === 0);
  check('hydrated fee === 34160000 and no "amount" key anywhere',
    rowNoWeight.fee === 34160000 && !/"amount"/.test(JSON.stringify(rowNoWeight)));
  check('TX_BATCH_SIZE <= 100 (restricted node cap)', TX_BATCH_SIZE > 0 && TX_BATCH_SIZE <= 100);
}

{
  // End-to-end all-restricted cascade with 125 txids (>100 => 2 batches: 100 + 25),
  // plus 1 mined tx (in_pool: false) filtered out => 124 live mempool txs.
  const unsupported = newUnsupportedEndpointsState();
  const emptyState = newEmptyPoolState();
  const seenState = newFirstSeenState();
  const downCalls = [];
  const fetchedCalls = [];
  const batchSizes = [];
  const makeHash = (i) => i.toString(16).padStart(64, '0');
  const allHashes = Array.from({ length: 125 }, (_, i) => makeHash(i + 1));

  const mockFetch = async (url, opts) => {
    fetchedCalls.push(url);
    if (url.endsWith('/get_transaction_pool')) {
      return { ok: false, status: 404 };
    }
    if (url.endsWith('/get_transaction_pool_hashes')) {
      return { ok: true, status: 200, json: async () => ({ status: 'OK', tx_hashes: allHashes }) };
    }
    if (url.endsWith('/get_transactions')) {
      const body = JSON.parse(opts.body);
      batchSizes.push(body.txs_hashes.length);
      if (body.txs_hashes.length > 100 || body.decode_as_json !== true) {
        return { ok: false, status: 400 };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          status: 'OK',
          txs: body.txs_hashes.map((h, idx) => ({
            tx_hash: h,
            as_hex: '00'.repeat(1600 + (idx % 5) * 10),
            as_json: asJson,
            in_pool: h !== allHashes[124], // last hash already mined -> must be filtered out
            relayed: true,
            double_spend_seen: false,
            received_timestamp: 0,
            ...(idx === 0 ? { weight: 1600 } : {}),
          })),
        }),
      };
    }
    return { ok: false, status: 500 };
  };

  const mp1 = await handleMempool({
    now: T0_MS,
    emptyPoolState: emptyState,
    unsupportedState: unsupported,
    firstSeenState: seenState,
    nodes: () => [PUB_B, PUB_F],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 125, bytes_total: 200000, fee_total: 4270000000 } }),
    fetch: mockFetch,
    markNodeDown: (n) => downCalls.push(n),
    markNodeUp: () => {},
    warn: () => {},
  });

  check('restricted-RPC hydration recovers 124 in-pool txs (125 hashes minus 1 in_pool:false)',
    mp1.tx_count === 124 && mp1.recent_txs.length === 100);
  check('restricted-RPC hydration chunks /get_transactions in batches <= 100 ([100, 25])',
    JSON.stringify(batchSizes) === JSON.stringify([100, 25]));
  check('restricted-RPC provenance reports pool_source="hashes+txs" and receive_time_source="first_seen"',
    mp1.pool_source === 'hashes+txs' && mp1.receive_time_source === 'first_seen');
  check('restricted_pool_nodes exposes both public 404 hosts (with default-port hostname for node.chaoswg.dev)',
    JSON.stringify(mp1.restricted_pool_nodes) === JSON.stringify(['xmr-node.cakewallet.com:18081', 'node.chaoswg.dev']) &&
    mp1.empty_pool_nodes.length === 0);
  check('restricted-RPC 404s never call markNodeDown (downCalls === 0)', downCalls.length === 0);
  check('hydrated rows have computed blob_size (as_hex/2), honest weight (numeric when given, null otherwise), receive_time 0, no "amount" key',
    mp1.recent_txs[0].blob_size === 1600 &&
    mp1.recent_txs[0].weight === 1600 &&
    mp1.recent_txs[1].blob_size === 1610 &&
    mp1.recent_txs[1].weight === null &&
    mp1.recent_txs[0].receive_time === 0 &&
    mp1.recent_txs[0].first_seen_here === null &&
    !/"amount"/.test(JSON.stringify(mp1)));

  // Warm poll 2 (3s later): every node is known-404 on /get_transaction_pool -> skips 404 hops completely
  // and stamps newly arrived txid via FIRST_SEEN!
  const newHash = makeHash(999);
  const poll2Urls = [];
  const mp2 = await handleMempool({
    now: T0_MS + 3000,
    emptyPoolState: emptyState,
    unsupportedState: unsupported,
    firstSeenState: seenState,
    nodes: () => [PUB_B, PUB_F],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 2, bytes_total: 3200 } }),
    fetch: async (url, opts) => {
      poll2Urls.push(url);
      if (url.endsWith('/get_transaction_pool_hashes')) {
        return { ok: true, status: 200, json: async () => ({ status: 'OK', tx_hashes: [allHashes[0], newHash] }) };
      }
      if (url.endsWith('/get_transactions')) {
        const body = JSON.parse(opts.body);
        return {
          ok: true,
          status: 200,
          json: async () => ({
            status: 'OK',
            txs: body.txs_hashes.map((h) => ({
              tx_hash: h, as_hex: '00'.repeat(1600), as_json: asJson, in_pool: true, relayed: true, received_timestamp: 0,
            })),
          }),
        };
      }
      return { ok: false, status: 404 };
    },
    markNodeDown: (n) => downCalls.push(n),
    markNodeUp: () => {},
    warn: () => {},
  });
  const baseRow = mp2.recent_txs.find(t => t.txid === allHashes[0]);
  const newRow = mp2.recent_txs.find(t => t.txid === newHash);
  check('warm follow-up skips /get_transaction_pool 404 round trips completely',
    !poll2Urls.some(u => u.endsWith('/get_transaction_pool')) &&
    poll2Urls[0].endsWith('/get_transaction_pool_hashes'));
  check('warm follow-up stamps newly arrived tx via FIRST_SEEN while keeping baseline tx null',
    baseRow && baseRow.first_seen_here === null &&
    newRow && newRow.first_seen_here === Math.floor((T0_MS + 3000) / 1000) &&
    mp2.first_seen_since === Math.floor(T0_MS / 1000));
}

{
  // Mixed cascade: PUB_B returns 404 on /get_transaction_pool, PUB_A returns direct 200 with real receive_time
  const unsupported = newUnsupportedEndpointsState();
  const emptyState = newEmptyPoolState();
  const seenState = newFirstSeenState();
  const downCalls = [];
  const nodeTime = Math.floor(T0_MS / 1000) - 45;
  const mp = await handleMempool({
    now: T0_MS,
    emptyPoolState: emptyState,
    unsupportedState: unsupported,
    firstSeenState: seenState,
    nodes: () => [PUB_B, PUB_A],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 1, bytes_total: 1532 } }),
    fetch: async (url) => {
      if (url.startsWith(PUB_B)) return { ok: false, status: 404 };
      return { ok: true, status: 200, json: async () => ({ status: 'OK', transactions: [{ ...SAMPLE_POOL_TX, receive_time: nodeTime }] }) };
    },
    markNodeDown: (n) => downCalls.push(n),
    markNodeUp: () => {},
    warn: () => {},
  });
  check('mixed cascade uses direct /get_transaction_pool when available and still reports 404 node',
    mp.tx_count === 1 && mp.pool_source === 'pool' && mp.receive_time_source === 'node' &&
    JSON.stringify(mp.restricted_pool_nodes) === JSON.stringify(['xmr-node.cakewallet.com:18081']) &&
    downCalls.length === 0);
}

{
  // Mixed empty-200 (PUB_A) + restricted-404 (PUB_B) -> falls back to hashes+txs and reports BOTH lists
  const unsupported = newUnsupportedEndpointsState();
  const emptyState = newEmptyPoolState();
  const seenState = newFirstSeenState();
  const h1 = 'f1'.repeat(32);
  const mp = await handleMempool({
    now: T0_MS,
    emptyPoolState: emptyState,
    unsupportedState: unsupported,
    firstSeenState: seenState,
    nodes: () => [PUB_A, PUB_B],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 1, bytes_total: 1600 } }),
    fetch: async (url) => {
      if (url === `${PUB_A}/get_transaction_pool`) return { ok: true, status: 200, json: async () => ({ status: 'OK', transactions: [] }) };
      if (url === `${PUB_B}/get_transaction_pool`) return { ok: false, status: 404 };
      if (url === `${PUB_B}/get_transaction_pool_hashes`) return { ok: true, status: 200, json: async () => ({ status: 'OK', tx_hashes: [h1] }) };
      if (url === `${PUB_B}/get_transactions`) {
        return {
          ok: true, status: 200,
          json: async () => ({ status: 'OK', txs: [{ tx_hash: h1, as_hex: 'aa'.repeat(1600), as_json: asJson, in_pool: true, relayed: true }] }),
        };
      }
      return { ok: false, status: 500 };
    },
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: () => {},
  });
  check('empty-200 node + restricted-404 node recovers via hashes+txs and reports both empty_pool_nodes and restricted_pool_nodes',
    mp.tx_count === 1 && mp.pool_source === 'hashes+txs' &&
    JSON.stringify(mp.empty_pool_nodes) === JSON.stringify(['opennode.xmr-tw.org:18089']) &&
    JSON.stringify(mp.restricted_pool_nodes) === JSON.stringify(['xmr-node.cakewallet.com:18081']));
}

{
  // Privacy & negative controls on restricted_pool_nodes and empty hashes
  const SENTINEL_RESTRICTED = 'sentinel-restricted-4a8d.invalid:18089';
  const unsupported = newUnsupportedEndpointsState();
  const seenState = newFirstSeenState();
  noteFirstSightings(seenState, ['tx-base'], 1000);
  noteFirstSightings(seenState, ['tx-base', 'tx-seen'], 1003);
  const warns = [];
  const mp = await handleMempool({
    now: T0_MS,
    emptyPoolState: newEmptyPoolState(),
    unsupportedState: unsupported,
    firstSeenState: seenState,
    nodes: () => [`https://${SENTINEL_RESTRICTED}`],
    rpc: async () => ({ block_weight_limit: 600000, fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 25, bytes_total: 60000 } }),
    fetch: async (url) => {
      if (url.endsWith('/get_transaction_pool')) return { ok: false, status: 404 };
      if (url.endsWith('/get_transaction_pool_hashes')) return { ok: true, status: 200, json: async () => ({ status: 'OK', tx_hashes: [] }) };
      return { ok: false, status: 404 };
    },
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: (...a) => warns.push(a),
  });
  check('private restricted node is redacted in restricted_pool_nodes and warn logs, and empty hashes under non-empty stats preserves FIRST_SEEN',
    JSON.stringify(mp.restricted_pool_nodes) === JSON.stringify(['configured-node']) &&
    !JSON.stringify(mp).includes(SENTINEL_RESTRICTED) &&
    !JSON.stringify(warns).includes(SENTINEL_RESTRICTED) &&
    seenState.seen.get('tx-seen') === 1003 &&
    listUnsupportedNodes(unsupported, '/get_transaction_pool', T0_MS + UNSUPPORTED_ENDPOINT_COOLDOWN_MS + 1).length === 0);
}

/* ── X2 · node trust (wrong-network, unsynced, height cross-check) ────── */
console.log('\n— X2 node trust & height cross-check —');
{
  // 1) Wrong-network get_info rejected with short mark (NOT markNodeDown), fails over to mainnet node
  const down = [];
  const untrusted = [];
  const up = [];
  const warns = [];
  const info = await rpc('get_info', {}, {
    now: T0_MS,
    nodes: () => [PUB_B, PUB_C],
    fetch: async (url) => {
      if (url.startsWith(PUB_B)) {
        return { ok: true, status: 200, json: async () => ({ result: { nettype: 'stagenet', synchronized: true, height: 2272000 } }) };
      }
      return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828493 } }) };
    },
    markNodeDown: (n) => down.push(n),
    markNodeUntrusted: (n) => untrusted.push(n),
    markNodeUp: (n) => up.push(n),
    warn: (...a) => warns.push(a),
  });
  check('wrong-network node rejected and fails over to mainnet node',
    info && info.nettype === 'mainnet' && info.height === 3828493);
  check('wrong-network node gets short untrusted mark (not markNodeDown) and emits [node] warn',
    untrusted.includes(PUB_B) && !down.includes(PUB_B) && !up.includes(PUB_B) && up.includes(PUB_C) &&
    warns.length === 1 && warns[0][0] === '[node]' && warns[0][1] === 'xmr-node.cakewallet.com:18081' &&
    warns[0][2] === '/json_rpc:get_info' && warns[0][3] === 'wrong-nettype');

  // 2) Unsynced get_info rejected with short mark (NOT markNodeDown), fails over to synced node
  const down2 = [];
  const untrusted2 = [];
  const up2 = [];
  const warns2 = [];
  const info2 = await rpc('get_info', {}, {
    now: T0_MS,
    nodes: () => [PUB_B, PUB_C],
    fetch: async (url) => {
      if (url.startsWith(PUB_B)) {
        return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: false, height: 3828490 } }) };
      }
      return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828493 } }) };
    },
    markNodeDown: (n) => down2.push(n),
    markNodeUntrusted: (n) => untrusted2.push(n),
    markNodeUp: (n) => up2.push(n),
    warn: (...a) => warns2.push(a),
  });
  check('unsynced node rejected and fails over to synced node',
    info2 && info2.synchronized === true && info2.height === 3828493);
  check('unsynced node gets short untrusted mark (not markNodeDown) and emits [node] warn',
    untrusted2.includes(PUB_B) && !down2.includes(PUB_B) && !up2.includes(PUB_B) && up2.includes(PUB_C) &&
    warns2.length === 1 && warns2[0][0] === '[node]' && warns2[0][3] === 'unsynced');

  // 3) Height cross-check: agreement within 2 blocks -> no warn, returns primary
  const warnsAgree = [];
  const agreed = await getVerifiedTipInfo({
    now: T0_MS,
    nodes: () => [PUB_B, PUB_C],
    fetch: async (url) => {
      if (url.startsWith(PUB_B)) {
        return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828493 } }) };
      }
      return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828495 } }) };
    },
    markNodeDown: () => {},
    markNodeUntrusted: () => {},
    markNodeUp: () => {},
    warn: (...a) => warnsAgree.push(a),
  });
  check('height cross-check within 2 blocks returns primary with 0 warnings',
    agreed && agreed.height === 3828493 && warnsAgree.length === 0);

  // 4) Height mismatch (> 2 blocks, both trusted): prefers higher height and logs one [node] height-mismatch line
  const warnsMismatch = [];
  const mismatched = await getVerifiedTipInfo({
    now: T0_MS,
    nodes: () => [PUB_B, PUB_C],
    fetch: async (url) => {
      if (url.startsWith(PUB_B)) {
        return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828400 } }) };
      }
      return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828493 } }) };
    },
    markNodeDown: () => {},
    markNodeUntrusted: () => {},
    markNodeUp: () => {},
    warn: (...a) => warnsMismatch.push(a),
  });
  check('height mismatch (> 2 blocks, both trusted) prefers higher height and logs [node] height-mismatch',
    mismatched && mismatched.height === 3828493 &&
    warnsMismatch.length === 1 && warnsMismatch[0][0] === '[node]' && warnsMismatch[0][1] === 'height-mismatch');

  // 5) Adversarial higher-height node with wrong nettype or unsynced is NEVER preferred over validated primary
  const warnsAdv = [];
  const untrustedAdv = [];
  const adv = await getVerifiedTipInfo({
    now: T0_MS,
    nodes: () => [PUB_B, PUB_C, PUB_D],
    fetch: async (url) => {
      if (url.startsWith(PUB_B)) {
        return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828493 } }) };
      }
      if (url.startsWith(PUB_C)) {
        return { ok: true, status: 200, json: async () => ({ result: { nettype: 'testnet', synchronized: true, height: 9999999 } }) };
      }
      return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828493 } }) };
    },
    markNodeDown: () => {},
    markNodeUntrusted: (n) => untrustedAdv.push(n),
    markNodeUp: () => {},
    warn: (...a) => warnsAdv.push(a),
  });
  check('higher-height wrong-network node is rejected and never overrides validated mainnet height',
    adv && adv.height === 3828493 && untrustedAdv.includes(PUB_C) &&
    warnsAdv.some((w) => w[0] === '[node]' && w[3] === 'wrong-nettype') &&
    !warnsAdv.some((w) => w[1] === 'height-mismatch'));
  check('validateGetInfo rejects missing/invalid fields cleanly',
    !validateGetInfo(null).ok && !validateGetInfo({ nettype: 'mainnet', synchronized: true, height: 0 }).ok);
}

/* ── S-05 · one node is wrong about the height (I-08, XMRIRISH-20261222-30) ──
   `offs` says how far each node's height is from the truth; null is a node that
   does not answer. A range past a node's own newest block is an error, as it is
   in monerod, so a height that is too high empties the block list. */
console.log('\n— S-05 one node is wrong about the height —');
{
  const TOP = 3_833_200; // what get_info says; the newest block is TOP - 1
  const nodesOf = (offs, asked) => async (url, opts) => {
    const i = REFERENCE_MAINNET.findIndex((n) => String(url).startsWith(`${n}/`));
    const { method, params } = JSON.parse(opts.body);
    asked.push(`${i} ${method}`);
    if (offs[i] === null) throw new Error('refused');
    const say = (o) => ({ ok: true, status: 200, json: async () => o });
    if (method === 'get_info') return say({ result: { nettype: 'mainnet', synchronized: true, height: TOP + (offs[i] ?? 0), target: 120, difficulty: 7e11 } });
    if (params.end_height >= TOP || params.start_height > params.end_height) return say({ error: { code: -2, message: 'Invalid start/end heights.' } });
    return say({ result: { headers: Array.from({ length: params.end_height - params.start_height + 1 }, (_, k) => ({ height: params.start_height + k, hash: 'ab'.repeat(32), timestamp: 1_750_000_000 + k * 120, difficulty: 7e11, block_weight: 90_000, reward: 6e11, num_txes: 20, orphan_status: false })) } });
  };
  const tipOf = async (...offs) => {
    const asked = [];
    const warns = [];
    const down = [];
    const info = await getVerifiedTipInfo({
      now: T0_MS, nodes: () => REFERENCE_MAINNET.slice(0, offs.length), fetch: nodesOf(offs, asked),
      markNodeDown: (n) => down.push(n), markNodeUntrusted: (n) => down.push(n), markNodeUp: () => {}, warn: (...a) => warns.push(a),
    });
    return { off: info ? info.height - TOP : null, asked: asked.length, warns, down };
  };
  const brief = (r) => `${r.off === null ? 'no height' : r.off}, ${r.asked} asked`;

  const agree = await tipOf(0, 0, 0, 0);
  check(`S-05a four nodes that agree: the height, and no third node is asked (${brief(agree)})`,
    agree.off === 0 && agree.asked === 2 && agree.warns.length === 0);

  const oneWrong = [];
  for (const by of [3, 1000, -5, -1000]) {
    oneWrong.push([`first ${by}`, await tipOf(by, 0, 0, 0)], [`second ${by}`, await tipOf(0, by, 0, 0)]);
  }
  check(`S-05b one node 3 or 1,000 too high, 5 behind or 1,000 too low, asked first or second: the height is right after one more question (${oneWrong.map(([k, r]) => `${k}: ${brief(r)}`).join(' · ')})`,
    oneWrong.length === 8 && oneWrong.every(([, r]) => r.off === 0 && r.asked === 3));
  const { warns, down } = oneWrong[2][1];
  check('S-05c and one height-mismatch line names every height given, and no node is marked for it',
    warns.length === 1 && warns[0][0] === '[node]' && warns[0][1] === 'height-mismatch' && down.length === 0 &&
    same(warns[0].slice(2), [1000, 0, 0].map((by, i) => `${new URL(REFERENCE_MAINNET[i]).host}=${TOP + by}`)));

  const differ = await tipOf(1000, 2000, 0, 0);
  check(`S-05d two wrong nodes that differ do not win against two that agree (${brief(differ)})`, differ.off === 0 && differ.asked === 4);

  /* The honest two are a block apart for some seconds after every block. */
  const [behind, ahead] = [await tipOf(-3, 0, -1, 0), await tipOf(3, 0, 1, 0)];
  check(`S-05e with the other two a block apart, a node 3 behind or 3 ahead is still the odd one out (${brief(behind)} · ${brief(ahead)})`,
    behind.off === 0 && ahead.off === 1);

  const [two, one] = [await tipOf(0, 1000, null, null), await tipOf(null, 0, null, null)];
  check(`S-05f only two answer and differ: the higher one; only one answers: that one (${brief(two)} · ${brief(one)})`,
    two.off === 1000 && two.asked === 4 && two.warns.filter((w) => w[1] === 'height-mismatch').length === 1 && one.off === 0);
  const none = await tipOf(0, 1000, 2000, 3000);
  check(`S-05g four answers and no two alike: no height (${brief(none)})`, none.off === null && none.asked === 4 && none.warns.length === 1);

  /* The two routes that take their height from it, through the router. */
  const keep = { fetch: globalThis.fetch, warn: console.warn };
  const ask = async (sub, offs) => {
    const asked = [];
    let body;
    const res = { setHeader() {}, status() { return res; }, json(d) { body = d; }, end() {} };
    _resetHealth();
    console.warn = () => {};
    globalThis.fetch = nodesOf(offs, asked);
    try {
      await xmrHandler(asGiven(`/api/xmr/${sub}${sub === 'blocks' ? '?limit=100' : ''}`), res);
    } finally {
      globalThis.fetch = keep.fetch;
      console.warn = keep.warn;
      _resetHealth();
      xmrHandler._resetHeld();
    }
    return { body, asked: asked.filter((a) => a.endsWith('get_info')).length };
  };
  const routed = [];
  for (const offs of [[3], [0, 3], [1000], [0, 1000]]) {
    const [tip, list] = [await ask('tip', offs), await ask('blocks', offs)];
    routed.push({ off: tip.body.height - (TOP - 1), blocks: list.body.length, newest: list.body[0]?.height });
  }
  check(`S-05h /api/xmr/tip and /api/xmr/blocks with one node 3 or 1,000 too high: the height and all 100 blocks (${routed.map((r) => `${r.off} off, ${r.blocks} blocks`).join(' · ')})`,
    routed.every((r) => r.off === 0 && r.blocks === 100 && r.newest === TOP - 1));
  const nobody = await ask('tip', [0, 1000, 2000, 3000, 4000, 5000]);
  check(`S-05i when no two agree each node is asked once, not three times over (${nobody.asked} questions, height ${nobody.body.height})`,
    nobody.asked === 6 && nobody.body.height === 0);
}

/* ── X5 · bounded reads & markNodeUp strictly after valid parse ──────── */
console.log('\n— X5 bounded reads & markNodeUp discipline —');
{
  const down = [];
  const up = [];
  const warns = [];
  const res = await rpc('get_fee_estimate', {}, {
    now: T0_MS,
    maxBytes: 128,
    nodes: () => [PUB_B, PUB_C, PUB_D],
    fetch: async (url) => {
      if (url.startsWith(PUB_B)) {
        return { ok: true, status: 200, text: async () => '{corrupt json' };
      }
      if (url.startsWith(PUB_C)) {
        return { ok: true, status: 200, text: async () => JSON.stringify({ result: { pad: 'x'.repeat(300) } }) };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify({ result: { fees: NODE_TIERS } }) };
    },
    markNodeDown: (n) => down.push(n),
    markNodeUntrusted: () => {},
    markNodeUp: (n) => up.push(n),
    warn: (...a) => warns.push(a),
  });
  check('rpc recovers past invalid JSON and over-cap body without calling markNodeUp on bad nodes',
    res && Array.isArray(res.fees) &&
    down.includes(PUB_B) && down.includes(PUB_C) &&
    !up.includes(PUB_B) && !up.includes(PUB_C) && up.includes(PUB_D) &&
    warns.some((w) => w[0] === '[node]' && w[3] === 'invalid-json') &&
    warns.some((w) => w[0] === '[node]' && w[3] === 'body-too-large'));

  // boundedJson core sanity under CI build job too (valid + over-cap + invalid JSON + mid-body timeout)
  const enc = new TextEncoder();
  const validObj = await boundedJson({
    body: new ReadableStream({ start(c) { c.enqueue(enc.encode('{"ok":true}')); c.close(); } }),
  }, { maxBytes: MAX_UPSTREAM_BYTES });
  check('boundedJson parses valid stream', validObj.ok === true);

  let overCapErr = null;
  try {
    await boundedJson({
      body: new ReadableStream({ start(c) { c.enqueue(enc.encode('{"x":"' + 'a'.repeat(100) + '"}')); c.close(); } }),
    }, { maxBytes: 32 });
  } catch (e) { overCapErr = e; }
  check('boundedJson rejects over-cap stream with BODY_TOO_LARGE', overCapErr?.code === 'BODY_TOO_LARGE');
}

/* ── §3.7 · failed mempool list honesty (null, never 0) & degraded cache ─ */
console.log('\n— mempool failed-list honesty & degraded cache —');
{
  const mpFail = await handleMempool({
    now: T0_MS,
    emptyPoolState: newEmptyPoolState(),
    unsupportedState: newUnsupportedEndpointsState(),
    firstSeenState: newFirstSeenState(),
    nodes: () => [PUB_B],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 42, bytes_total: 98000, fee_total: 120000000 } }),
    fetch: async () => ({ ok: false, status: 503 }),
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: () => {},
  });
  check('failed pool list reports tx_count:null and recent_txs:null (never 0 / []) with pool_list:"unavailable"',
    mpFail.tx_count === null && mpFail.recent_txs === null &&
    mpFail.pool_list === 'unavailable' && mpFail.tx_count_reported === 42 &&
    mpFail.bytes_total === 98000 && mpFail.fee_histogram === null && mpFail.projected_block === null);
  check('degraded mempool response carries Cache-Control: s-maxage=1 (and mempool/recent, mempool/projected)',
    cacheControlFor('mempool', mpFail) === 's-maxage=1' &&
    cacheControlFor('', mpFail) === 's-maxage=1' &&
    cacheControlFor('mempool/recent', mpFail.recent_txs) === 's-maxage=1' &&
    cacheControlFor('mempool/projected', mpFail.projected_block) === 's-maxage=1');

  const mpEmptyOk = await handleMempool({
    now: T0_MS,
    emptyPoolState: newEmptyPoolState(),
    unsupportedState: newUnsupportedEndpointsState(),
    firstSeenState: newFirstSeenState(),
    nodes: () => [PUB_D],
    rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
    rpcHttp: async () => ({ pool_stats: { txs_total: 0, bytes_total: 0 } }),
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ status: 'OK', transactions: [] }) }),
    markNodeDown: () => {},
    markNodeUp: () => {},
    warn: () => {},
  });
  check('genuinely empty mempool keeps tx_count:0, pool_list:"ok", and s-maxage=3',
    mpEmptyOk.tx_count === 0 && Array.isArray(mpEmptyOk.recent_txs) && mpEmptyOk.recent_txs.length === 0 &&
    mpEmptyOk.pool_list === 'ok' && mpEmptyOk.tx_count_reported === 0 &&
    cacheControlFor('mempool', mpEmptyOk) === 's-maxage=3, stale-while-revalidate=10');
}

/* ── L · transaction lists over 2 MB (XMRIRISH-20261221-26) ──────────────
   On a busy pool a node's whole list, and a batch of full transactions, honestly weigh
   more than the 2 MB every other read stops at, so both are read up to
   MAX_TX_LIST_BYTES (8 MB). Every answer below is generated here and served as a real
   stream in 64 KB pieces, so the reader's own byte count and its cancel are what is
   tested. The nodes are scripted: `script[k]` is what the k-th node of the cascade
   answers to /get_transaction_pool (an HTTP status, a body, or an Error it fails with), and
   any node answers hashes and batches. Which nodes are down is the job of the REAL health
   memory in _nodes.js, reset before and after each read. */
console.log('\n— L transaction lists over 2 MB —');
{
  const PIECE = 64 * 1024;
  const MB = 1024 * 1024;
  const nodeOrder = [PUB_B, PUB_C, PUB_D, PUB_E, PUB_F, PUB_A];
  const txid = (i) => i.toString(16).padStart(64, '0');
  const txids = (n) => Array.from({ length: n }, (_, i) => txid(i + 1));

  /* One streamed 200 answer. `st`: how much of it the reader took, and whether it cancelled. */
  function streamed(bytes) {
    const st = { size: bytes.length, sent: 0, cancelled: false };
    const body = new ReadableStream({
      pull(c) {
        if (st.sent >= bytes.length) { c.close(); return; }
        const next = Math.min(bytes.length, st.sent + PIECE);
        c.enqueue(bytes.subarray(st.sent, next));
        st.sent = next;
      },
      cancel() { st.cancelled = true; },
    });
    return { st, res: { ok: true, status: 200, body } };
  }
  const readWhole = (st) => !st.cancelled && st.sent === st.size;
  const cutAtCap = (st) => st.cancelled && st.size > MAX_TX_LIST_BYTES && st.sent <= MAX_TX_LIST_BYTES + 3 * PIECE && st.sent < st.size;

  /* A pool of n transactions, each entry about 8.6 KB: what a 1.6 KB transaction weighs at the
     measured 5.4 answer bytes per transaction byte. */
  const entryOf = (i) => ({ ...poolEntry, id_hash: txid(i), tx_blob: '5'.repeat(8000) });
  const poolBytes = (n) => Buffer.from(JSON.stringify({ status: 'OK', transactions: Array.from({ length: n }, (_, i) => entryOf(i + 1)) }));
  const ENTRY = JSON.stringify(entryOf(1)).length + 1;
  const N_3MB = Math.ceil((3 * MB) / ENTRY);
  const N_MOST = Math.floor((MAX_TX_LIST_BYTES - 64) / ENTRY);
  const good = poolBytes(N_3MB);
  const most = poolBytes(N_MOST);
  const over = poolBytes(N_MOST + 100);
  const empty = Buffer.from('{"status":"OK","transactions":[]}');

  /* A batch answer for the ids asked, padded to at least `size` bytes with the second copy of the
     hex that monerod sends beside `txs`. */
  const batchBytes = (ids, size = 0) => {
    const txs = ids.map((h) => ({ tx_hash: h, as_hex: '00'.repeat(1600), as_json: asJson, in_pool: true, relayed: true, received_timestamp: 0 }));
    const bare = JSON.stringify({ status: 'OK', txs, txs_as_hex: [''] }).length;
    return Buffer.from(JSON.stringify({ status: 'OK', txs, txs_as_hex: ['0'.repeat(Math.max(0, size - bare))] }));
  };

  const asListed = (ids) => ({ txs_total: ids.length, bytes_total: 1500 * ids.length });
  /* `listed`: the ids every node lists, or `(k) => ids` for the k-th. `stats`: the pool stats answer of
     every node; by default it counts what is listed (by the last node), 1,500 bytes each.
     `cold`: the nodes already known to be down, which the cascade puts last. `known`: every node is known to be restricted. `late(log, node)`: runs
     before the stats answer, for what another call of the same read does meanwhile. `at`: seconds after T0_MS. */
  async function pool(script, { listed = txids(150), batch = (ids) => batchBytes(ids), stats = asListed(typeof listed === 'function' ? listed(script.length - 1) : listed), cold = [], late = null, known = false, firstSeenState = newFirstSeenState(), at: secondsOn = 0 } = {}) {
    const nodeList = nodeOrder.slice(0, script.length);
    const unsupportedState = newUnsupportedEndpointsState();
    if (known) for (const n of nodeList) recordUnsupportedEndpoint(unsupportedState, n, '/get_transaction_pool', T0_MS, () => {});
    const log = { list: [], hashes: [], batches: [], down: [], up: [], warns: [] };
    const at = (n) => nodeList.indexOf(n);
    _resetHealth();
    for (const k of cold) markNodeDown(nodeList[k]);
    const cascade = [...nodeList.filter((n) => !isNodeCold(n)), ...nodeList.filter((n) => isNodeCold(n))];
    const read = await readPool({
      now: T0_MS + 1000 * secondsOn,
      emptyPoolState: newEmptyPoolState(),
      unsupportedState,
      firstSeenState,
      nodes: () => cascade,
      rpc: async (m) => (m === 'get_info' ? { block_weight_limit: 600000 } : { fees: NODE_TIERS }),
      rpcHttp: async () => { if (late) await late(log, nodeList); return stats === null ? null : { pool_stats: stats }; },
      fetch: async (url, opts) => {
        const k = nodeList.findIndex((n) => url.startsWith(`${n}/`));
        const path = url.slice(nodeList[k].length);
        if (path === '/get_transaction_pool') {
          if (typeof script[k] === 'number') { log.list.push({ k, st: null }); return { ok: false, status: script[k] }; }
          if (script[k] instanceof Error) { log.list.push({ k, st: null }); throw script[k]; }
          const s = streamed(script[k]);
          log.list.push({ k, st: s.st });
          return s.res;
        }
        if (path === '/get_transaction_pool_hashes') {
          log.hashes.push(k);
          return streamed(Buffer.from(JSON.stringify({ status: 'OK', tx_hashes: typeof listed === 'function' ? listed(k) : listed }))).res;
        }
        if (path === '/get_transactions') {
          const ids = JSON.parse(opts.body).txs_hashes;
          const s = streamed(batch(ids, k));
          log.batches.push({ k, n: ids.length, st: s.st });
          return s.res;
        }
        throw new Error(`unstubbed ${url}`);
      },
      markNodeDown: (n) => { log.down.push(at(n)); markNodeDown(n); },
      markNodeUp: (n) => { log.up.push(at(n)); markNodeUp(n); },
      warn: (...a) => log.warns.push(`${a[2]} ${a[3]}`),
    });
    _resetHealth();
    return { ...log, read, shaped: shapeMempool(read), asked: log.list.map((x) => x.k), ids: read.txs.map((t) => t.txid) };
  }

  check(`L0 fixtures: ${good.length} bytes (3 MB, ${N_3MB} transactions), ${most.length} (just under the cap, ${N_MOST}), ${over.length} (over it)`,
    good.length >= 3 * MB && good.length < 4 * MB &&
    most.length <= MAX_TX_LIST_BYTES && most.length > MAX_TX_LIST_BYTES - 2 * ENTRY && over.length > MAX_TX_LIST_BYTES + 4 * PIECE);

  {
    const r = await pool([good]);
    check('L1 a 3 MB pool list is read whole: pool_list ok, pool_source pool, every transaction listed, node kept warm',
      r.shaped.pool_list === 'ok' && r.shaped.pool_source === 'pool' && r.shaped.tx_count === N_3MB &&
      same(r.ids, txids(N_3MB)) && r.read.poolComplete === true && readWhole(r.list[0].st) && r.down.length === 0);
  }
  {
    const t0 = performance.now();
    const r = await pool([most]);
    const ms = Math.round(performance.now() - t0);
    check(`L2 the largest list that fits is read whole (${most.length} bytes, ${N_MOST} transactions, ${ms} ms)`,
      r.shaped.pool_source === 'pool' && same(r.ids, txids(N_MOST)) && readWhole(r.list[0].st));
  }
  {
    const r = await pool([over, good]);
    check('L3 a list over 8 MB is refused and its stream cancelled, and ONE such answer does not stop the cascade: the next node gives the list',
      cutAtCap(r.list[0].st) && same(r.asked, [0, 1]) && r.shaped.pool_source === 'pool' && same(r.ids, txids(N_3MB)) && r.hashes.length === 0);
    check('L4 the node that answered over the cap is still marked cold and logged body-too-large, the good one is not',
      same(r.down, [0]) && same(r.up, [1]) && same(r.warns, ['/get_transaction_pool body-too-large']));
  }
  {
    const r = await pool([over, over, good, good]);
    check('L5 the SECOND over-cap answer is the last whole-list call, and hashes + batches run although no node answered 404',
      same(r.asked, [0, 1]) && r.list.every((x) => cutAtCap(x.st)) && r.hashes.length === 1 &&
      r.shaped.pool_list === 'ok' && r.shaped.pool_source === 'hashes+txs' &&
      same(r.batches.map((b) => b.n), [100, 50]) && same(r.ids, txids(150)) && r.read.poolComplete === true);
    const last = await pool([over, over]);
    check('L6 the same when those two are the last nodes of the cascade',
      same(last.asked, [0, 1]) && last.shaped.pool_source === 'hashes+txs' && same(last.ids, txids(150)));
  }
  {
    const failures = [503, Buffer.from('{"status":"OK","transactions":['), new TypeError('fetch failed'), Object.assign(new Error('aborted'), { name: 'AbortError' })];
    const beside = [];
    for (const f of failures) beside.push(await pool([over, f, good]));
    const between = await pool([over, 503, 404, over, good]);
    check('L7 only over-cap answers count: a node beside one that answers 503, cut JSON, nothing or too late does not stop the cascade, and two with others between them do',
      beside.length === 4 && beside.every((r) => same(r.asked, [0, 1, 2]) && r.shaped.pool_source === 'pool' && r.hashes.length === 0) &&
      same(between.asked, [0, 1, 2, 3]) && between.shaped.pool_source === 'hashes+txs' && same(between.ids, txids(150)));
  }
  {
    const second = await pool([empty, over, over, good]);
    check('L8 the same stop in the second loop, after a node listed nothing while its stats are not empty',
      same(second.asked, [0, 1, 2]) && second.shaped.pool_source === 'hashes+txs' && same(second.ids, txids(150)));
    const across = await pool([over, empty, over, good]);
    check('L9 the count runs across both loops: one over-cap answer in each is two',
      same(across.asked, [0, 1, 2]) && across.shaped.pool_source === 'hashes+txs' && same(across.ids, txids(150)));
    const one = await pool([empty, over, good]);
    check('L10 one over-cap answer in the second loop does not stop it: the next node gives the list',
      same(one.asked, [0, 1, 2]) && one.shaped.pool_source === 'pool' && same(one.ids, txids(N_3MB)) && one.hashes.length === 0);
  }
  {
    const first = await pool([over, good]);
    const next = await pool([over, good]);
    check('L11 the count belongs to ONE read: a second read with one over-cap answer of its own still goes on to the next node',
      first.shaped.pool_source === 'pool' && same(next.asked, [0, 1]) && next.shaped.pool_source === 'pool');
  }
  {
    const r = await pool([over, over, good], { listed: txids(1100) });
    check('L12 after the stop the fallback keeps its limits and says so: 100 ids a batch, 1,000 of 1,100 read, poolComplete false',
      r.batches.length === 10 && r.batches.every((b) => b.n === 100) &&
      same(r.ids, txids(1000)) && r.read.poolComplete === false && r.shaped.pool_list === 'ok');
  }
  {
    const three = (ids) => batchBytes(ids, 3 * MB);
    const r = await pool([404], { listed: txids(100), batch: three });
    check(`L13 a 3 MB batch is read whole by the hashes path (${r.batches[0]?.st.size} bytes), node kept warm`,
      r.batches.length === 1 && r.batches[0].st.size >= 3 * MB && readWhole(r.batches[0].st) &&
      r.shaped.pool_source === 'hashes+txs' && same(r.ids, txids(100)) && r.read.poolComplete === true && r.down.length === 0);
  }
  {
    const big = batchBytes(txids(100), MAX_TX_LIST_BYTES + 6 * PIECE);
    const r = await pool([404, 404], { listed: txids(100), batch: (ids, k) => (k === 0 ? big : batchBytes(ids)) });
    check('L14 a batch over 8 MB is refused and its stream cancelled, its node marked cold, and the next node asked',
      r.batches.length === 2 && cutAtCap(r.batches[0].st) && same(r.batches.map((b) => b.k), [0, 1]) &&
      same(r.down, [0]) && r.warns.includes('/get_transactions body-too-large') && same(r.ids, txids(100)));
  }
  {
    /* Two nodes have just sent more than 8 MB of pool, so "no transactions" is no answer, also when
       no stats say otherwise: none arrived, or they came from a node that sees no pool. */
    const noStats = [null, { txs_total: 0, bytes_total: 0 }];
    const second = [];
    const none = [];
    for (const stats of noStats) {
      second.push(await pool([over, over], { stats, listed: (k) => (k === 0 ? [] : txids(150)) }));
      none.push(await pool([over, over], { stats, listed: [] }));
    }
    check('L15 after the stop an empty hash list is not believed, whatever the stats say: the next node is asked, and with nothing but empty lists the pool is unavailable, never empty',
      second.every((r) => same(r.hashes, [0, 1]) && r.shaped.pool_source === 'hashes+txs' && same(r.ids, txids(150))) &&
      none.every((r) => same(r.hashes, [0, 1]) && r.shaped.pool_list === 'unavailable' && r.shaped.tx_count !== 0));
    const quiet = await pool([404, 404], { stats: null, listed: [] });
    check('L16 CONTROL · with no such stop an empty hash list still means an empty pool, as before',
      quiet.shaped.pool_list === 'ok' && quiet.shaped.pool_source === 'hashes+txs' && quiet.shaped.tx_count === 0 && quiet.read.poolComplete === true);
    const mined = (ids) => Buffer.from(JSON.stringify({ status: 'OK', txs: ids.map((h) => ({ tx_hash: h, as_hex: '00', as_json: asJson, in_pool: false })) }));
    const gone = await pool([over, over], { stats: null, batch: mined });
    check('L17 nor is a batch that finds every listed transaction already mined: unavailable, never empty',
      same(gone.hashes, [0, 1]) && gone.shaped.pool_list === 'unavailable' && gone.shaped.tx_count !== 0);
  }
  {
    /* 100 ids that fit and 50 that no node can answer under the cap */
    const big = batchBytes(txids(50), MAX_TX_LIST_BYTES + 6 * PIECE);
    const r = await pool([over, over, good], { batch: (ids) => (ids.length === 100 ? batchBytes(ids) : big) });
    const tries = r.batches.filter((b) => b.n !== 100);
    check('L18 a later batch that every node answers over 8 MB is asked for at 50, 25 and 12 ids, of two nodes each, and then leaves a partial list that says so, not an unavailable one',
      same(r.ids, txids(100)) && r.shaped.pool_list === 'ok' && r.read.poolComplete === false &&
      same(tries.map((b) => b.n), [50, 50, 25, 25, 12, 12]) && tries.every((b) => cutAtCap(b.st)));
  }
  {
    /* Whom the fallback asks first. Its hashes come from a node that is up; the two that went over the cap may be
       streaming without end, so they come after those, and before any node that is down. */
    const fresh = await pool([over, over, good, good]);
    check('L19 after the stop the hashes are asked of a node that has not failed, and the two over the cap stay cold',
      same(fresh.hashes, [2]) && fresh.batches.every((b) => b.k === 2) && same(fresh.down, [0, 1]) && !fresh.up.includes(0) && !fresh.up.includes(1));
    const failed = await pool([503, over, over, good, good]);
    check('L20 nor first of a node that failed in this read before the stop',
      same(failed.asked, [0, 1, 2]) && same(failed.hashes, [3]) && same(failed.ids, txids(150)));
    const down = await pool([over, over, good, good], { cold: [2, 3] });
    const downFirst = await pool([good, good, over, over], { cold: [0, 1] });
    const allDown = await pool([503, over, over, good], { cold: [3] });
    check('L21 when no other node is up the over-cap ones are asked before those that are down, known before the read or found in it',
      same(down.asked, [0, 1]) && same(down.hashes, [0]) && same(downFirst.asked, [2, 3]) && same(downFirst.hashes, [2]) &&
      same(allDown.asked, [0, 1, 2]) && same(allDown.hashes, [1]) && [down, downFirst, allDown].every((r) => same(r.ids, txids(150))));
    /* The stats and get_info calls run beside the list and warm the node that answers them. */
    const warmed = await pool([over, over, good, good], {
      late: async (log, nodeList) => {
        for (let i = 0; log.down.length < 2 && i < 100_000; i++) await new Promise((r) => { setImmediate(r); });
        markNodeUp(nodeList[0]);
      },
    });
    check('L22 an over-cap node that another call of the same read has warmed again is still not asked first',
      same(warmed.down, [0, 1]) && same(warmed.hashes, [2]) && same(warmed.ids, txids(150)));
    const tail = await pool([over, over, good], { cold: [2], listed: (k) => (k === 2 ? txids(150) : []) });
    check('L23 a node that is down is asked last, but it is asked',
      same(tail.hashes, [0, 1, 2]) && same(tail.ids, txids(150)));
    const mixed = await pool([empty, over, 503, over, good]);
    check('L24 a failed node between two over-cap ones does not start the count again in the second loop either',
      same(mixed.asked, [0, 1, 2, 3]) && mixed.shaped.pool_source === 'hashes+txs' && same(mixed.ids, txids(150)));
  }
  {
    /* How many ids a batch asks for (S-01). Every transaction in these batches weighs 1,600 bytes. */
    const sizes = (r) => r.batches.map((b) => b.n);
    const of = (average) => ({ stats: { txs_total: 1000, bytes_total: 1000 * average } });
    const border = [await pool([404], of(8648)), await pool([404], of(8649)), await pool([404], of(149_400)), await pool([404], of(5e6))];
    check(`L25 the first batch is 100 ids while 100 transactions of average weight answer in 8 MB, then as many as answer in 4 MB, never under 5 (${border.map((r) => sizes(r)[0]).join(', ')})`,
      same(border.map((r) => sizes(r)[0]), [100, 49, 5, 5]) && border.every((r) => same(r.ids, txids(150)) && r.read.poolComplete === true));
    check('L26 the transactions read correct stats that say too much: after one small batch the size is 100 again',
      same(sizes(border[2]), [5, 100, 45]));
    const blind = [];
    for (const stats of [null, { txs_total: 0, bytes_total: 0 }, { txs_total: 150 }, { bytes_total: 9e9 }]) blind.push(await pool([404], { stats }));
    check('L27 with no average to go by a batch is 100 ids, as before', blind.every((r) => same(sizes(r), [100, 50])));

    const over50 = batchBytes(txids(1), MAX_TX_LIST_BYTES + 6 * PIECE);
    const upTo = (most) => (ids) => (ids.length > most ? over50 : batchBytes(ids));
    const halved = await pool([404, 404, 404], { batch: upTo(50) });
    check('L28 a batch two nodes refuse as too long is asked for again at half the ids, of a node that has not refused, and the size never grows again',
      same(halved.batches.map((b) => [b.k, b.n]), [[0, 100], [1, 100], [2, 50], [2, 50], [2, 50]]) &&
      same(halved.ids, txids(150)) && halved.read.poolComplete === true);
    const alone = await pool([404], { batch: upTo(30) });
    const beside = await pool([404, 404, 404], { batch: (ids, k) => (k === 0 ? upTo(50)(ids) : Buffer.from('{')) });
    check('L29 the same when only one node could say so: it is the only one there, or the others fail',
      same(sizes(alone), [100, 50, 25, 25, 25, 25, 25, 25]) && same(alone.ids, txids(150)) &&
      same(beside.batches.slice(0, 4).map((b) => [b.k, b.n]), [[0, 100], [1, 100], [2, 100], [0, 50]]) && same(beside.ids, txids(150)));
    const liars = (ids, k) => (k < 2 ? over50 : batchBytes(ids));
    const two = await pool([404, 404, 404, 404], { batch: liars, listed: txids(400) });
    check('L30 two nodes that call every batch too long cost one halving: they are not asked again while another node is up',
      same(two.batches.map((b) => b.k), [0, 1, ...Array(8).fill(2)]) && same(sizes(two), [100, 100, ...Array(8).fill(50)]) && same(two.ids, txids(400)));
    const down = await pool([404, 404, 503], { batch: upTo(50) });
    check('L31 a node that refused one batch is asked for a smaller one before a node that is down',
      same(down.batches.map((b) => [b.k, b.n]), [[0, 100], [1, 100], [0, 50], [0, 50], [0, 50]]) && same(down.ids, txids(150)));
    const never = await pool([over, over, good, good, good, good], { batch: () => over50 });
    check('L32 six answers over the cap end the batches of one node\'s list of ids, and when that is so for every node\'s the pool is unavailable, never empty',
      same(sizes(never), Array(6).fill([100, 100, 50, 50, 25, 25]).flat()) && new Set(never.hashes).size === 6 && never.shaped.pool_list === 'unavailable' && never.shaped.tx_count !== 0);
    /* One node lists large transactions that are not in the pool, so every honest node rightly refuses the batch. */
    const mined = Array.from({ length: 150 }, (_, i) => (9000 + i).toString(16).padStart(64, 'e'));
    const listsMined = (liar) => ({ listed: (k) => (k === liar ? mined : txids(150)), batch: (ids, k) => (k === liar ? Buffer.from('{') : mined.includes(ids[0]) ? over50 : batchBytes(ids)) });
    const poison = [await pool(Array(6).fill(404), listsMined(0)), await pool([over, over, 404, 404, 404, 404], listsMined(2))];
    check(`L32b a node that lists large transactions from elsewhere spends its own six tries, not the read's: the next node's list is read whole (${poison.map((r) => sizes(r).join(' ')).join(' · ')})`,
      poison.every((r) => r.hashes.length === 2 && same(r.ids, txids(150)) && r.read.poolComplete === true && same(sizes(r).slice(-2), [100, 50]) && r.batches.length === 9));
    /* The same with transactions that fit once the batch is small: mined, so honest nodes do serve them, and none is in the pool. */
    const old = Array.from({ length: 1000 }, (_, i) => (90_000 + i).toString(16).padStart(64, 'd'));
    const minedAnswer = (ids, from = 0) => Buffer.from(JSON.stringify({ status: 'OK', txs: ids.map((id, i) => ({ ...JSON.parse(batchBytes([id])).txs[0], in_pool: i < from })) }));
    const serves = (ids) => (!old.includes(ids[0]) ? batchBytes(ids) : ids.length > 25 ? over50 : minedAnswer(ids));
    const lists = [await pool(Array(6).fill(404), { listed: (k) => (k === 0 ? old : txids(150)), batch: serves, stats: null }),
      await pool([over, over, 404, 404, 404, 404], { listed: (k) => (k === 2 ? [...old.slice(0, 900), ...txids(100)] : txids(150)), batch: serves, stats: null })];
    check(`L32h a node that lists 1,000 mined transactions gets one answered batch, then the next node's list is read whole (${lists.map((r) => sizes(r).join(' ')).join(' · ')})`,
      lists.every((r) => same(sizes(r).slice(-3), [25, 100, 50]) && r.batches.length === 7 && r.hashes.length === 2 && same(r.ids, txids(150)) && r.read.poolComplete === true));
    const lacks = (n) => (ids) => (ids.length < 100 ? batchBytes(ids) : Buffer.from(JSON.stringify({ ...JSON.parse(batchBytes(ids.slice(n))), missed_tx: ids.slice(0, n) })));
    const others = [await pool([404, 404], { listed: (k) => (k === 0 ? Array(250).fill(txids(1)[0]) : txids(150)) }), await pool([404, 404], { batch: lacks(60) })];
    check('L32j only that, as approved: nothing else in an answer asks another node for its list',
      others.every((r) => same(r.hashes, [0])) && same(others.map(sizes), [[100, 100, 50], [100, 50]]) && same(others.map((r) => r.ids.length), [1, 90]));
    /* `most[k]`: how many of the first batch node k still has in the pool; every later batch is all there. */
    const partMined = (most) => (ids, k) => minedAnswer(ids, ids[0] === txids(1)[0] ? most[k] : ids.length);
    const half = await pool([404, 404], { batch: partMined([50, 100]), stats: asListed(txids(125)) });
    const under = await pool([404, 404], { batch: partMined([49, 100]) });
    const allOld = await pool([404, 404, 404], { listed: txids(200), batch: partMined([20, 40, 30]) });
    check('L32i when a block has just taken half of a batch the list is read on, over half another node is asked; when every list is like that the fullest one is given, as a part',
      same(half.hashes, [0]) && same(half.ids.length, 100) && half.read.poolComplete === true &&
      same(under.hashes, [0, 1]) && same(under.ids, txids(150)) && under.read.poolComplete === true &&
      same(allOld.hashes, [0, 1, 2]) && same(sizes(allOld), [100, 100, 100]) && same(allOld.ids, txids(40)) && allOld.read.poolComplete === false && allOld.shaped.tx_count === 200);
    const lastBatch = [await pool([404, 404], { listed: txids(5), batch: partMined([1, 5]) }), await pool([404, 404], { listed: txids(103), batch: (ids) => minedAnswer(ids, ids.length === 3 ? 1 : 100) })];
    check('L32k with nothing left to read no other node is asked, whatever a block took: a pool of 5 that lost 4, and a last batch of 3 that lost 2',
      lastBatch.every((r) => same(r.hashes, [0]) && r.read.poolComplete === true) && same(lastBatch.map((r) => r.ids.length), [1, 101]) && same(lastBatch.map(sizes), [[5], [100, 3]]));
    const later = await pool([404, 404], { listed: txids(250), batch: (ids, k) => minedAnswer(ids, k === 0 && ids[0] === txids(101)[100] ? 49 : ids.length) });
    check('L32m a later batch counts like the first: over half of the second is mined, so the next list is read, whole',
      same(later.hashes, [0, 1]) && same(later.batches.map((b) => [b.k, b.n]), [[0, 100], [0, 100], [1, 100], [1, 100], [1, 50]]) && same(later.ids, txids(250)) && later.read.poolComplete === true);
    const lastTwo = await pool([over, over, 404, 404], { batch: (ids, k) => (k < 2 ? batchBytes(ids) : over50) });
    check('L32c two nodes that call every batch too long do not keep a read from the two whose whole list was over the cap: those are asked before the liars again',
      same(lastTwo.batches.map((b) => [b.k, b.n]), [[2, 100], [3, 100], [0, 50], [0, 50], [0, 50]]) && same(lastTwo.ids, txids(150)) && lastTwo.read.poolComplete === true);
    const says = (o) => Buffer.from(JSON.stringify({ status: 'OK', ...o }));
    const nothing = await pool([404, 404, 404], { batch: (ids) => (ids.length === 100 ? says({ txs: [] }) : batchBytes(ids)) });
    check('L32e an empty answer asks no more of the nodes than main does: the list goes on and is a part',
      same(nothing.batches.map((b) => [b.k, b.n]), [[0, 100], [0, 50]]) && same(nothing.hashes, [0]) && same(nothing.ids, txids(150).slice(100)) && nothing.read.poolComplete === false && nothing.shaped.tx_count === 150);
    const silent = await pool([404, 404], { listed: txids(170), batch: (ids, k) => (k === 1 ? says({ txs: [] }) : upTo(70)(ids)) });
    check('L32l nor does it change who is asked next: the requests are those of main',
      same(silent.batches.map((b) => [b.k, b.n]), [[0, 100], [1, 100], [0, 70]]) && same(silent.hashes, [0]) && same(silent.ids, txids(170).slice(100)) && silent.read.poolComplete === false && silent.shaped.tx_count === 170);
    const sixty = (missed) => says({ ...JSON.parse(batchBytes(txids(60))), ...(missed ? { missed_tx: txids(100).slice(60) } : {}) });
    const short = await pool([404], { listed: txids(100), batch: () => sixty(false) });
    const told = await pool([404], { listed: txids(100), batch: () => sixty(true) });
    check('L32f an answer that leaves 40 of its 100 ids out makes the list a part, one that accounts for all of them does not',
      [short, told].every((r) => same(r.ids, txids(60))) && short.read.poolComplete === false && short.shaped.tx_count === 100 && told.read.poolComplete === true);
    const failedAsList = await pool([over, over, 404, 404], {
      listed: (k) => { if (k === 2) throw new Error('timeout'); return txids(150); },
      batch: (ids, k) => (k === 3 ? Buffer.from('{') : batchBytes(ids)),
    });
    check('L32g a batch is not asked of a node that failed earlier in the read before the two whose whole list was over the cap',
      same(failedAsList.hashes, [2, 3]) && same(failedAsList.batches.map((b) => [b.k, b.n]), [[3, 100], [0, 100], [0, 50]]) && same(failedAsList.ids, txids(150)));
    const again = await pool([404, 404, 404], { known: true, listed: (k) => (k === 0 ? [] : txids(150)), stats: { txs_total: 150, bytes_total: 150 * 20_000 } });
    check(`L32d where every node is known to be restricted and the first lists nothing, the next one's batches are sized by the stats too (${sizes(again)[0]})`,
      again.asked.length === 0 && same(again.hashes, [0, 1]) && sizes(again)[0] === 21 && same(again.ids, txids(150)));
  }
  {
    /* A part of the pool is never passed off as the whole (S-02, I-05). The stats answer comes from
       another node and counts 7 fewer: the size of the pool is what the node that listed the ids listed. */
    const FROM_THE_PART = ['fee_histogram', 'projected_block', 'median_fee_rate', 'p98_fee_rate', 'untiered_tx_count'];
    const stats = (n) => ({ txs_total: n - 7, bytes_total: 4_000_000, fee_total: 9e9 });
    const at = {};
    for (const n of [1000, 1001, 2500]) at[n] = (await pool([over, over, good], { listed: txids(n), stats: stats(n) })).shaped;
    check(`L33 1,001 and 2,500 pending are counted as that, and marked as read in part (${[1001, 2500].map((n) => `${at[n].tx_count} ${at[n].pool_complete}`).join(', ')})`,
      [1001, 2500].every((n) => at[n].tx_count === n && at[n].pool_complete === false && at[n].pool_list === 'ok' && at[n].recent_txs.length === 100));
    const firstSeenState = newFirstSeenState();
    const seenAt = async (n, seconds, from = 0) => {
      const r = await pool([404], { listed: txids(n).slice(from), firstSeenState, at: seconds });
      return new Map(r.read.txs.map((t) => [t.txid, t.first_seen_here === null ? null : t.first_seen_here - T0_MS / 1000]));
    };
    await seenAt(10, 0);
    const inPart = await seenAt(1050, 3);
    const whole = await seenAt(1050, 6, 60);
    check(`L33b an id listed but not read keeps the moment it was first listed: 50 left out of a part read at 3 s are not dated 6 s by the next whole read (${whole.get(txids(1050)[1049])} s)`,
      inPart.size === 1000 && whole.size === 990 && !inPart.has(txids(1050)[1049]) && [...whole.values()].every((v) => v === 3) &&
      txids(10).every((id) => inPart.get(id) === null));
    check('L34 and no tier, next block, median, p98 or untiered count is worked out from the part; the totals are the node\'s own',
      [1001, 2500].every((n) => FROM_THE_PART.every((k) => at[n][k] === null) && at[n].bytes_total === 4_000_000 && at[n].fees_total === 9e9));
    check('L35 1,000 pending is a whole pool: every figure is there, and the answer has no field it did not have',
      at[1000].tx_count === 1000 && !('pool_complete' in at[1000]) && FROM_THE_PART.every((k) => at[1000][k] !== null) &&
      at[1000].fee_histogram.reduce((n, b) => n + b.tx_count, 0) === 1000 && same(Object.keys(at[2500]).filter((k) => !(k in at[1000])), ['pool_complete']));
    const bare = (await pool([over, over, good], { listed: txids(2500), stats: null })).shaped;
    check('L36 with no totals from any node they are null, not the sum over the part',
      bare.bytes_total === null && bare.fees_total === null && bare.tx_count === 2500);

    /* The route itself: `projected_block` alone is null here because the list is a part. That is an
       answer, so it is cached like one: null for a list that failed is asked for again after 1 s. */
    const keep = { fetch: globalThis.fetch, warn: console.warn };
    const ask = async (sub, n) => {
      _resetHealth();
      console.warn = () => {};
      globalThis.fetch = async (url, opts) => {
        const path = new URL(url).pathname;
        const body = path === '/get_transaction_pool' ? over
          : path === '/get_transaction_pool_hashes' ? Buffer.from(JSON.stringify(n === null ? { status: 'BUSY' } : { status: 'OK', tx_hashes: txids(n) }))
            : path === '/get_transactions' ? batchBytes(JSON.parse(opts.body).txs_hashes)
              : path === '/get_transaction_pool_stats' ? Buffer.from(JSON.stringify({ status: 'OK', pool_stats: stats(n ?? 300) }))
                : Buffer.from(JSON.stringify({ result: JSON.parse(opts.body).method === 'get_info' ? { height: 3_833_000, nettype: 'mainnet', synchronized: true, block_weight_limit: 600000 } : { fees: NODE_TIERS } }));
        return streamed(body).res;
      };
      const out = {};
      const res = { setHeader(k, v) { out[k] = v; }, status() { return res; }, json(d) { out.body = d; }, end() {} };
      try {
        await xmrHandler(asGiven(`/api/xmr/${sub}`), res);
      } finally {
        globalThis.fetch = keep.fetch;
        console.warn = keep.warn;
        _resetHealth();
        xmrHandler._resetHeld();
      }
      return [out['Cache-Control'], out.body];
    };
    const [ttlPart, partBlock] = await ask('mempool/projected', 1001);
    const [ttlWhole, wholeBlock] = await ask('mempool/projected', 300);
    const [ttlFailed, failedBlock] = await ask('mempool/projected', null);
    check(`L37 /mempool/projected on a part is null and no more often asked for than on a whole pool (${ttlPart}; a list that failed: ${ttlFailed})`,
      partBlock === null && wholeBlock?.tx_count > 0 && ttlPart === ttlWhole && failedBlock === null && ttlFailed === 's-maxage=1' && ttlPart !== ttlFailed);
  }
}

/* ── S-01 · a very large pool on slow and on fast nodes (XMRIRISH-20261222-29) ──
   The whole read, with the module's own get_info, stats and fee calls, over five nodes that
   answer at a stated speed: 150 ms to the first byte, a whole list 5.4 answer bytes per
   transaction byte, a batch 9.7, a truthful content-length. Date.now, setTimeout and
   clearTimeout run on a clock that jumps to the next thing anything waits for, so twelve
   seconds of a read take none here. */
console.log('\n— S-01 a very large pool —');
{
  const PIECE = 64 * 1024;
  const FIRST_BYTE_MS = 150;
  const NODES = ['n1', 'n2', 'n3', 'n4', 'n5'].map((n) => `https://${n}.example:18081`);
  const real = { now: Date.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let now = T0_MS;
  let seq = 0;
  const timers = new Map();
  const sleep = (ms) => new Promise((r) => { globalThis.setTimeout(r, ms); });
  async function onFakeClock(run) {
    Date.now = () => Math.floor(now);
    globalThis.setTimeout = (f, ms = 0) => { timers.set(++seq, { at: now + Math.max(0, ms), f }); return seq; };
    globalThis.clearTimeout = (id) => { timers.delete(id); };
    try {
      const from = now;
      let out = null;
      run().then((value) => { out = { value }; }, (error) => { out = { error }; });
      for (;;) {
        await new Promise((r) => { setImmediate(r); });
        await new Promise((r) => { setImmediate(r); });
        if (out) break;
        if (timers.size === 0) throw new Error('the read waits for something no node will send');
        const [id, next] = [...timers].reduce((a, b) => (b[1].at < a[1].at ? b : a));
        timers.delete(id);
        now = Math.max(now, next.at);
        next.f();
      }
      if (out.error) throw out.error;
      return { ...out.value, ms: now - from };
    } finally {
      Object.assign(globalThis, { setTimeout: real.setTimeout, clearTimeout: real.clearTimeout });
      Date.now = real.now;
    }
  }

  const idOf = (i) => (i + 1).toString(16).padStart(16, '0').repeat(4);
  const pad = (o, key, size) => { o[key] = '5'.repeat(Math.max(0, size - JSON.stringify(o).length - 1)); return JSON.stringify(o); };
  const made = new Map();
  const once = (key, make) => { if (!made.has(key)) made.set(key, Buffer.from(make())); return made.get(key); };
  const listOf = (n, B) => once(`list ${n} ${B}`, () => `{"status":"OK","transactions":[${
    Array.from({ length: n }, (_, i) => pad({ ...poolEntry, id_hash: idOf(i), blob_size: B, weight: B }, 'tx_blob', 5.4 * B)).join(',')}]}`);
  const [SMALL, LARGE] = [100_000, 200_000]; // where the ids start that only a lying node lists
  const TOO_LONG = Buffer.alloc(MAX_TX_LIST_BYTES + 1_000_000, 0x20);
  const batchOf = (ids, B, mined = '') => once(`batch ${ids[0]} ${ids.length} ${B} ${mined}`, () => `{"status":"OK","txs":[${
    ids.map((h) => pad({ tx_hash: h, as_hex: '0'.repeat(2 * B), as_json: asJson, in_pool: h > mined, relayed: true, received_timestamp: 0 }, 'prunable_as_hex', 9.7 * B)).join(',')}]}`);

  /* `kinds[k]`: 'h' honest, 'r' restricted (404 on the whole list), 'n' never answers, 'x' fails at once.
     'l' and 'm' lie: they list 1,000 large mined transactions and serve no batch; before them 'm' lists 100 ids of
     which half are small and mined and half unknown. `sized` false: no answer states its size. One server
     process: its memory of nodes lives on from read to read until `cold()`, which is a new process.
     `blockTakes`: that many of the pool are mined as soon as the first list of ids is out. */
  function server(kinds, rate, n, B, { statsMs = 0, blockTakes = 0, sized = true, stats = true } = {}) {
    if (kinds.length !== NODES.length) throw new Error(`a kind for each of ${NODES.length} nodes, not ${kinds.length}`);
    let state;
    const cold = () => { _resetHealth(); state = { emptyPoolState: newEmptyPoolState(), unsupportedState: newUnsupportedEndpointsState(), firstSeenState: newFirstSeenState() }; };
    cold();
    async function read() {
      const calls = [];
      let pulled = 0;
      let gone = 0;
      const answer = async (bytes, signal) => {
        await sleep(FIRST_BYTE_MS);
        if (signal.aborted) throw signal.reason;
        let sent = 0;
        return { ok: true, status: 200, headers: new Headers(sized ? { 'content-length': String(bytes.length) } : {}), body: new ReadableStream({
          async pull(c) {
            if (sent === bytes.length) { c.close(); return; }
            const next = Math.min(bytes.length, sent + PIECE);
            await sleep((next - sent) / (rate * 1000));
            c.enqueue(bytes.subarray(sent, next));
            pulled += next - sent;
            sent = next;
          },
        }, { highWaterMark: 0 }) };
      };
      const fetchNode = async (url, { body, signal }) => {
        const k = NODES.findIndex((h) => url.startsWith(`${h}/`));
        const path = url.slice(NODES[k].length);
        const asked = JSON.parse(body);
        const ids = asked.txs_hashes;
        calls.push(`${k} ${asked.method ?? path}${ids ? ` ${ids.length}` : ''}`);
        const liar = kinds[k] === 'l' || kinds[k] === 'm';
        if (kinds[k] === 'x' || (liar && path === '/get_transactions')) { await sleep(FIRST_BYTE_MS); return { ok: false, status: 503 }; }
        if (path === '/get_transaction_pool_stats' && !stats) { await sleep(FIRST_BYTE_MS); return { ok: false, status: 503 }; }
        if (kinds[k] === 'n') return new Promise((_, no) => { signal.addEventListener('abort', () => no(signal.reason), { once: true }); });
        if (path === '/get_transaction_pool' && (liar || kinds[k] === 'r')) { await sleep(FIRST_BYTE_MS); return { ok: false, status: 404 }; }
        if (path === '/get_transaction_pool') return answer(listOf(n, B), signal);
        if (path === '/get_transactions' && ids[0] >= idOf(LARGE)) return answer(TOO_LONG, signal);
        if (path === '/get_transactions' && ids[0] >= idOf(SMALL)) return answer(Buffer.from(JSON.stringify({ status: 'OK', txs: ids.slice(50).map((h) => ({ tx_hash: h, as_hex: '00', as_json: asJson, in_pool: false })), missed_tx: ids.slice(0, 50) })), signal);
        if (path === '/get_transactions') return answer(batchOf(ids, B, gone ? idOf(gone - 1) : ''), signal);
        if (path === '/get_transaction_pool_stats') await sleep(statsMs);
        const from = gone;
        if (path === '/get_transaction_pool_hashes') gone = blockTakes;
        return answer(Buffer.from(JSON.stringify(
          path === '/get_transaction_pool_hashes' && liar ? { status: 'OK', tx_hashes: Array.from({ length: 1000 }, (_, i) => idOf(kinds[k] === 'm' && i < 100 ? SMALL + i : LARGE + i)) }
            : path === '/get_transaction_pool_hashes' ? { status: 'OK', tx_hashes: Array.from({ length: n - from }, (_, i) => idOf(i + from)) }
            : path === '/get_transaction_pool_stats' ? { status: 'OK', pool_stats: { txs_total: n, bytes_total: n * B } }
              : asked.method === 'get_info' ? { result: { height: 3_833_000, nettype: 'mainnet', synchronized: true, block_weight_limit: 600000 } }
                : { result: { fees: NODE_TIERS } })), signal);
      };
      const deps = {
        nodes: () => [...NODES.filter((u) => !isNodeCold(u)), ...NODES.filter((u) => isNodeCold(u))],
        fetch: fetchNode, warn() {}, markNodeDown, markNodeUp, ...state,
      };
      const r = await onFakeClock(() => readPool({ ...deps, rpc: (m) => rpc(m, {}, deps), rpcHttp: (p) => rpcHttp(p, null, deps) }));
      now += 5000;
      return { ms: r.ms, list: r.listAvailable, rows: r.txs.length, complete: r.poolComplete, pulled, calls };
    }
    return { cold, read };
  }

  /* The slow points: one node that never answers, one restricted, three honest, a new process for every read. The
     four reads of a cell are four orders of the same nodes; the row's own order comes first. */
  const ORDERS = ['nrhhh', 'rnhhh', 'hnrhh', 'hhnhr'];
  const points = [[1000, 1500], [1040, 1500], [1600, 1500], [162, 9500], [170, 9500], [250, 9500]];
  const t0 = performance.now();
  for (const [n, B] of points) {
    const reads = [];
    for (const rate of [3, 4, 5]) for (const order of ORDERS) {
      const s = server([...order], rate, n, B);
      reads.push({ at: `${order}@${rate}`, ...(await s.read()) });
    }
    const none = reads.filter((r) => !r.list);
    const late = reads.filter((r) => r.ms > 13_000);
    const silent = reads.filter((r) => r.list && r.complete !== (r.rows === n));
    const rows = reads.map((r) => r.rows);
    const slowest = Math.max(...reads.map((r) => r.ms)) / 1000;
    check(`S1 slow nodes, ${n} pending of ${B} bytes: every one of 12 reads has a list, within 13 s, and a part says it is one (${Math.min(...rows)} to ${Math.max(...rows)} read, ${slowest.toFixed(1)} s; no list: ${none.map((r) => r.at).join(' ') || 'none'})`,
      reads.length === 12 && none.length === 0 && late.length === 0 && silent.length === 0);
  }
  for (const n of [170, 250]) {
    const s = server([...'hhhhh'], 12, n, 9500);
    const reads = [];
    for (let i = 0; i < 4; i++) reads.push(await s.read());
    check(`S2 fast nodes, one process, ${n} pending of 9500 bytes: listed whole by each of 4 reads, none pulls over 30 MB (${reads.map((r) => (r.pulled / 1e6).toFixed(1)).join(', ')} MB, ${(reads[0].ms / 1000).toFixed(1)} s)`,
      reads.every((r) => r.list && r.rows === n && r.complete === true && r.pulled <= 30e6 && r.ms <= 13_000));
  }
  {
    /* What main asked before any of this, written out: the list of an ordinary pool, and the same pool where every
       node is restricted, on a new process and on one that knows them to be. */
    const aside = ['0 get_info', '0 /get_transaction_pool_stats', '0 get_fee_estimate'];
    const all = (r) => [...r.calls].sort();
    const direct = await server([...'hhhhh'], 12, 250, 1500).read();
    check('S3 an ordinary pool costs what it did: one whole list, and the three calls beside it',
      same(all(direct), [...aside, '0 /get_transaction_pool'].sort()) && direct.complete === true);
    const s = server([...'rrrrr'], 12, 250, 1500);
    const fresh = await s.read();
    const warm = await s.read();
    const batches = ['0 /get_transaction_pool_hashes', '0 /get_transactions 100', '0 /get_transactions 100', '0 /get_transactions 50'];
    check('S4 and where every node is restricted: one 404 a node, once, the ids, and batches of 100, 100 and 50',
      same(all(fresh), [...aside, ...[0, 1, 2, 3, 4].map((k) => `${k} /get_transaction_pool`), ...batches].sort()) &&
      same(all(warm), [...aside, ...batches].sort()) && fresh.complete === true && warm.complete === true);
    /* On a process that knows them all, the ids and batches run beside the stats. */
    const ids = (r) => r.calls.filter((c) => c.includes('/get_transactions')).map((c) => Number(c.split(' ')[2]));
    const known = [];
    for (const statsMs of [0, 5000]) {
      const heavy = server([...'rrrrr'], 12, 170, 9500, { statsMs });
      await heavy.read();
      known.push(await heavy.read());
    }
    check(`S5 there a heavy pool is read whole too: with batches sized by the stats, and without waiting for stats that are late (${known.map((r) => ids(r).join(' ')).join(' · ')} ids)`,
      same(ids(known[0]), [45, 45, 45, 35]) && ids(known[1])[0] === 100 && known.every((r) => r.complete === true && r.rows === 170 && r.pulled <= 30e6 && r.ms < 6000));
  }
  {
    /* The one request more than main makes (approved by Aqua, 2026-12-22): over half of a batch is mined, so a second
       list is read. It gets what is left of the same 12 s, not 12 s of its own. */
    const reads = [];
    for (const rate of [3, 4, 5, 12]) reads.push(await server([...'rrrrr'], rate, 600, 9500, { blockTakes: 30 }).read());
    const lists = (r) => r.calls.filter((c) => c.endsWith('_hashes')).length;
    check(`S6 a second list after a block fits in the same budget of 12 s: cut off there on slow nodes and marked as a part (${reads.map((r) => `${r.rows} in ${(r.ms / 1000).toFixed(1)} s`).join(', ')})`,
      reads.every((r) => r.list && lists(r) === 2 && Math.floor(r.ms) <= 12_000 && r.complete === (r.rows === 570)) && reads.slice(0, 3).every((r) => r.ms > 11_000 && r.complete === false));
  }
  {
    /* Nodes that state no size: each refusal takes 8 MB, and six of them the whole budget. A list that has given
       nothing by half of the time left makes room for the next one (approved by Aqua, 2026-12-22). */
    const all = async (cells, n, B, o) => {
      const out = [];
      for (const [kinds, rate] of cells) { const s = server([...kinds], rate, n, B, { sized: false, ...o }); out.push(await s.read(), await s.read()); }
      return out;
    };
    const line = (rs) => rs.map((r) => `${r.list ? r.rows : 'none'} in ${(r.ms / 1000).toFixed(1)} s`).join(', ');
    const one = await all([['lrrrx', 3], ['lrrrx', 5], ['lrrrx', 6]], 250, 1500);
    check(`S7 a node that lists large mined transactions does not cost slow nodes that state no size their list (${line(one)})`,
      one.every((r) => r.list && r.rows === 250 && r.complete === true && r.ms <= 12_001));
    const second = (r) => { const c = r.calls.filter((x) => !x.startsWith('0 ')); return c.slice(c.findIndex((x) => x.endsWith('_hashes')) + 1).map((x) => Number(x.split(' ')[2])); };
    check(`S7b and only the first batch of the next list is as small as the last one of the list before it (${second(one[0]).join(' ')})`,
      same(second(one[0]), [50, 100, 100]) && same(second(one[1]), [100, 100, 50]));
    const more = await all([['llrrr', 5], ['mrrrx', 3]], 250, 1500);
    check(`S8 nor do two of them, nor one whose first batch is answered but holds nothing of the pool (${line(more)})`,
      more.every((r) => r.list && r.rows >= 100 && r.complete === (r.rows === 250) && r.ms <= 12_001));
    const heavy = await all([['hhhhx', 8]], 80, 30_000, { stats: false });
    check(`S9 with honest nodes only, the next list starts at the batch size the last one had come down to (${line(heavy)})`,
      heavy.every((r) => r.list && r.rows > 0 && r.ms <= 12_001));
    const alone = [...await all([['rxxxx', 3]], 100, 30_000, { stats: false }), ...await all([['rxxxx', 4]], 100, 40_000, { stats: false })];
    check(`S10 where no other node can list the pool the first list has all of the time, and its ids are asked for once (${line(alone)})`,
      alone.every((r) => r.calls.filter((c) => c.startsWith('0 ') && c.endsWith('_hashes')).length === 1 && r.list && r.rows > 0 && r.ms <= 12_001));
  }
  /* ── S-04 · one node is wrong about the pool (I-07) ──
     On the same clock: five nodes that answer in 100 ms, and `words[k]` says where the word of node k is not the
     truth. `lists`: the ids it lists. `rows`: what it makes of the rows of its whole list. `batch`: its answer to
     one. `stats`, `info`: how many it says it holds, null for no such answer; `bytes`: what they weigh. `restricted`:
     no whole list. `noLists`: no list at all. `dead`: every call fails. `mute`: no call is ever answered. `ms`: how
     long an answer takes, or a function of what was asked. `cold`: the nodes already known to be down. An answer states the size a real one would
     have, and leaves an empty list out, as monerod does. */
  console.log('\n— S-04 one node is wrong about the pool —');
  {
    const N = 170;
    const some = (from, n) => Array.from({ length: n }, (_, i) => idOf(from + i));
    const newState = () => ({ emptyPoolState: newEmptyPoolState(), unsupportedState: newUnsupportedEndpointsState(), firstSeenState: newFirstSeenState() });
    async function ask(words, { n = N, weight = 2000, state = newState(), cold = [] } = {}) {
      _resetHealth();
      const inPool = new Set(some(0, n));
      const calls = [];
      const open = new Set(); // questions that are not answered yet
      const fetchNode = async (url, opts) => {
        open.add(opts.signal);
        try { return await answerOf(url, opts); } finally { open.delete(opts.signal); }
      };
      const answerOf = async (url, { body, signal }) => {
        const k = NODES.findIndex((h) => url.startsWith(`${h}/`));
        const word = words[k] ?? {};
        const { method, txs_hashes: ids } = JSON.parse(body);
        const what = method ?? url.slice(NODES[k].length + 1);
        calls.push(`${k} ${what}`);
        if (word.mute) return new Promise((_, no) => { signal.addEventListener('abort', () => no(signal.reason), { once: true }); });
        await sleep(typeof word.ms === 'function' ? word.ms(what) : word.ms ?? 100);
        if (signal.aborted) throw signal.reason;
        const no = (status) => ({ ok: false, status });
        const say = (answer, bytes = 1000) => ({ ok: true, status: 200, headers: new Headers({ 'content-length': String(Math.round(bytes)) }), text: async () => JSON.stringify(answer) });
        if (word.dead) return no(503);
        const listed = word.lists ?? [...inPool];
        if (what === 'get_transaction_pool') {
          if (word.restricted || word.noLists) return no(404);
          const rows = listed.map((h) => ({ ...poolEntry, id_hash: h, blob_size: weight, weight }));
          return say({ status: 'OK', ...(rows.length > 0 && { transactions: word.rows ? word.rows(rows) : rows }) }, listed.length * weight * 5.4);
        }
        if (what === 'get_transaction_pool_hashes') return word.noLists ? no(404) : say({ status: 'OK', ...(listed.length > 0 && { tx_hashes: listed }) });
        if (what === 'get_transactions') {
          const right = { status: 'OK', txs: ids.filter((h) => inPool.has(h)).map((h) => ({ tx_hash: h, as_hex: '0'.repeat(2 * weight), as_json: asJson, in_pool: true, relayed: true, received_timestamp: 0 })), missed_tx: ids.filter((h) => !inPool.has(h)) };
          return word.batch ? say(word.batch(ids, right)) : say(right, ids.length * weight * 9.7);
        }
        const holds = (said) => (said === undefined ? n : said);
        if (what === 'get_transaction_pool_stats') return word.stats === null ? no(503) : say({ status: 'OK', pool_stats: { txs_total: holds(word.stats), bytes_total: word.bytes ?? (word.stats === undefined ? n * weight : holds(word.stats) * 1000) } });
        if (what === 'get_info') return say({ result: { height: 3_833_000, nettype: 'mainnet', synchronized: true, block_weight_limit: 600000, ...(word.info === null ? {} : { tx_pool_size: holds(word.info) }) } });
        return say({ result: { fees: NODE_TIERS } });
      };
      const deps = {
        nodes: () => [...NODES.filter((u) => !isNodeCold(u)), ...NODES.filter((u) => isNodeCold(u))],
        fetch: fetchNode, warn() {}, markNodeDown, markNodeUp, ...state,
      };
      const { r, down, twice, ms, error } = await onFakeClock(async () => {
        for (const k of cold) markNodeDown(NODES[k]);
        const r = await readPool({ ...deps, rpc: (m, p, d) => rpc(m, p ?? {}, { ...deps, ...d }), rpcHttp: (p, b, d) => rpcHttp(p, b ?? null, { ...deps, ...d }) });
        /* On the clock the marks were made on. `twice`: marked more than once, which is down for more than 30 s. */
        return { r, down: NODES.map((u) => isNodeCold(u)), twice: NODES.map((u) => isNodeCold(u, Date.now() + 31_000)) };
      }).catch((error) => ({ error }));
      if (error) return { says: `no answer: ${error.message}` };
      now += 5000;
      const out = shapeMempool(r);
      const whole = r.listAvailable && !('pool_complete' in out);
      return { ms, calls, out, down, twice, open: [...open].filter((signal) => !signal.aborted).length, txs: r.txs, queued: shapeQueue(r).txs_total, says: !r.listAvailable ? 'no list' : whole ? `${out.tx_count} whole` : `${r.txs.length} of ${out.tx_count ?? '?'}` };
    }
    const all = async (cases, o) => {
      const reads = [];
      for (const [name, words] of cases) reads.push({ name, ...(await ask(words, o)) });
      return reads;
    };
    const line = (reads) => reads.map((r) => `${r.name}: ${r.says}`).join(' · ');

    const honest = await ask([]);
    check(`S-04a honest nodes: the pool, whole, for four calls, and the second opinion on its size is not the lister's (${honest.says}: ${honest.calls.join(', ')})`,
      honest.says === '170 whole' && same([...honest.calls].sort(), ['0 get_fee_estimate', '0 get_info', '0 get_transaction_pool', '1 get_transaction_pool_stats']));

    const TWO = { lists: some(0, 2) };
    const SAYS_TWO = { ...TWO, stats: 2, info: 2 };
    const NONE = { lists: [] };
    const OTHERS = { lists: some(50_000, 1000), stats: 1000, info: 1000 };
    const short = await all([
      ['the first lists 2', [TWO]], ['and says 2 everywhere', [SAYS_TWO]], ['the second does', [{}, SAYS_TWO]], ['the third does', [{}, {}, SAYS_TWO]],
      ['the first lists none', [NONE]], ['and says so everywhere', [{ ...NONE, stats: 0, info: 0 }]], ['the first lists 1,000 others', [OTHERS]],
    ]);
    check(`S-04b one node lists 2 of 170, or none, or 1,000 of its own: the pool is read whole from the next one (${line(short)})`,
      short.length === 7 && short.every((r) => r.says === '170 whole'));

    /* A batch is one node's word too. A heavy pool, no node with a whole list: the batches of an honest node come
       back over the cap, and the first node answers them instead. */
    const BATCHES = {
      'all mined': (ids) => ({ status: 'OK', txs: ids.map((h) => ({ tx_hash: h, as_hex: '00', as_json: asJson, in_pool: false })) }),
      'not known': (ids) => ({ status: 'OK', txs: [], missed_tx: ids }),
      empty: () => ({ status: 'OK', txs: [] }),
      'one id repeated': (ids, right) => ({ status: 'OK', txs: ids.map(() => right.txs[0]) }),
      'only one': (ids, right) => ({ status: 'OK', txs: right.txs.slice(0, 1) }),
      'less than half': (ids, right) => ({ status: 'OK', txs: right.txs.slice(0, Math.ceil(ids.length / 2) - 1) }),
      half: (ids, right) => ({ status: 'OK', txs: right.txs.slice(0, Math.ceil(ids.length / 2)) }),
    };
    const R = { restricted: true };
    const answersFirst = (batch, more = {}) => [{ ...R, noLists: true, batch, stats: 100_000 }, R, R, R, R].map((w) => ({ ...w, ...more }));
    const heavy = { weight: 9500 };
    const batches = await all(Object.entries(BATCHES).map(([name, batch]) => [name, answersFirst(batch)]), heavy);
    check(`S-04c batches answered falsely, in seven ways: the pool, whole (${line(batches)})`,
      batches.length === 7 && batches.every((r) => r.says === '170 whole'));
    const noStats = await all(Object.entries(BATCHES).map(([name, batch]) => [name, answersFirst(batch, { stats: null })]), heavy);
    check(`S-04d and where no node gives pool stats: whole, or a part of the size that two nodes hold (${line(noStats)})`,
      noStats.length === 7 && noStats.every((r) => /^170 whole$|^\d+ of 170$/.test(r.says)) && noStats.filter((r) => r.says === '170 whole').length >= 3);

    /* One wrong node in every place, with every one of these answers, where nodes send whole lists and where none does. */
    const says = (n) => ({ stats: n, info: n });
    const NUMBERS = { 'lists 2': TWO, 'lists and says 2': SAYS_TWO, 'lists none': NONE, 'lists none and says so': { ...NONE, ...says(0) }, 'lists 1,000 others': OTHERS, 'says 2': says(2), 'says 100,000': says(100_000), silent: { mute: true }, down: { dead: true } };
    const cells = [];
    for (let k = 0; k < NODES.length; k++) {
      for (const [name, word] of Object.entries(NUMBERS)) cells.push([`${k} ${name}`, NODES.map((_, i) => (i === k ? word : {}))], [`${k} ${name}, ids only`, NODES.map((_, i) => ({ ...R, ...(i === k ? word : {}) }))]);
      for (const [name, batch] of Object.entries(BATCHES)) for (const more of [{}, says(2)]) cells.push([`${k} batches ${name}${more.stats ? ', says 2' : ''}`, NODES.map((_, i) => ({ ...R, ...(i === k ? { batch, ...more } : {}) }))]);
    }
    const swept = await all(cells);
    const wrong = swept.filter((r) => !/^170 whole$|^\d+ of 170$/.test(r.says));
    const part = swept.filter((r) => r.says !== '170 whole');
    check(`S-04e one wrong node in any place, ${cells.length} cases: always a list, whole or a part of 170 (${part.length} parts: ${line(part) || 'none'}; wrong: ${line(wrong) || 'none'})`,
      swept.length === 160 && wrong.length === 0 && part.length <= 6);
    const asked = (r, what) => Math.max(...NODES.map((_, k) => r.calls.filter((c) => c === `${k} ${what}`).length));
    check('S-04f in none of them is a node asked twice for its pool stats, or more than once for get_info beside the question every read begins with',
      [...swept, ...batches, ...noStats].every((r) => asked(r, 'get_transaction_pool_stats') <= 1 && asked(r, 'get_info') <= 2));

    const DOWN = { dead: true };
    const MUTE = { mute: true };
    const inDoubt = await ask([TWO, {}, DOWN, DOWN, DOWN]);
    const inDoubtToo = await ask([SAYS_TWO, {}, DOWN, DOWN, DOWN], { cold: [1] }); // here the only stats are the lister's own
    check(`S-04g two nodes answer and differ: nobody can tell, so the list is a part with no total, nothing is worked out from it, and it is cached like any other (${inDoubt.says}, ${inDoubtToo.says})`,
      [inDoubt, inDoubtToo].every((r) => r.says === '2 of ?' && r.out.recent_txs.length === 2 && cacheControlFor('mempool', r.out) === 's-maxage=3, stale-while-revalidate=10' &&
        ['tx_count', 'tx_count_reported', 'bytes_total', 'fees_total', 'fee_histogram', 'projected_block', 'median_fee_rate', 'oldest_tx_age_seconds'].every((f) => r.out[f] === null)));
    const noOther = await ask([TWO, { noLists: true }, { noLists: true }, DOWN, DOWN]);
    check(`S-04h two nodes contradict the only list there is: a part, and its total is what the two hold (${noOther.says}, ${noOther.out.bytes_total} bytes)`,
      noOther.says === '2 of 170' && noOther.out.bytes_total === 170 * 2000);
    const alone = await all([
      ['the others down', [{}, DOWN, DOWN, DOWN, DOWN]], ['ids only', [R, DOWN, DOWN, DOWN, DOWN]], ['the second lists it', [DOWN, {}, DOWN, DOWN, DOWN]], ['the others silent', [{}, MUTE, MUTE, MUTE, MUTE]],
    ]);
    check(`S-04i no other node answers: the list stands (${line(alone)})`, alone.every((r) => r.says === '170 whole'));

    const took = (reads) => reads.map((r) => `${r.name}: ${r.says} in ${(r.ms / 1000).toFixed(1)} s`).join(' · ');
    const waits = await all([['one', [{}, MUTE]], ['two', [{}, MUTE, MUTE]], ['all others', [{}, MUTE, MUTE, MUTE, MUTE]]]);
    const waitsMore = await ask([{}, SAYS_TWO, MUTE, MUTE, MUTE]);
    check(`S-04j silent nodes cost a read 2.5 s, however many they are, and 6 s more when no other node answers at all; the one that had its turn is taken to be down, one that was asked just before the end is not, and what is still on its way is cut (${took(waits)})`,
      waits.every((r) => r.says === '170 whole' && r.open === 0) && waits[0].ms < 2800 && waits[1].ms < 2800 && waits[2].ms < 8800 && same(waits[1].down, [false, true, false, false, false]));
    check(`S-04z where another node has answered the last ones get 2.5 s too, and no more (${waitsMore.says} in ${(waitsMore.ms / 1000).toFixed(1)} s)`, waitsMore.says === '170 of ?' && waitsMore.ms < 5400);

    const empty = await all([['all agree', []], ['the first says 170', [says(170)]], ['the second does', [{}, says(170)]]], { n: 0 });
    const emptyAlone = await ask([{}, DOWN, DOWN, DOWN, DOWN], { n: 0 });
    check(`S-04k a pool that is empty is read as empty, whatever one node says; an answer without a list that no other node confirms is none (${line(empty)} · alone: ${emptyAlone.says})`,
      empty.every((r) => r.says === '0 whole') && emptyAlone.says === 'no list');

    const weights = await all([['first', [says(100_000)]], ['second', [{}, says(100_000)]]]);
    check(`S-04l the pool's weight comes from a node that holds as many as the list (${weights.map((r) => `${r.name} wrong: ${r.out.tx_count_reported}, ${r.out.bytes_total} bytes`).join(' · ')})`,
      weights.every((r) => r.says === '170 whole' && r.out.tx_count_reported === 170 && r.out.bytes_total === 170 * 2000));

    const state = newState();
    const newest = (r) => r.txs.find((t) => t.txid === idOf(170))?.first_seen_here;
    await ask([], { state });
    const came = await ask([], { state, n: 171 });
    const doubted = await ask([TWO, {}, DOWN, DOWN, DOWN], { state, n: 171 });
    const later = await ask([], { state, n: 171 });
    check(`S-04m a list in doubt does not change when a transaction was first seen here (${newest(came)}, later ${newest(later)})`,
      doubted.says === '2 of ?' && Number.isInteger(newest(came)) && newest(later) === newest(came));

    const marked = async (before, meanwhile) => {
      _resetHealth();
      if (before) markNodeDown(NODES[0]);
      await rpcHttp('/get_transaction_pool_stats', null, { nodes: () => [NODES[0]], warn() {}, fetch: async () => {
        if (meanwhile) markNodeDown(NODES[0]);
        return { ok: true, status: 200, text: async () => '{"status":"OK","pool_stats":{"txs_total":1}}' };
      } });
      return isNodeCold(NODES[0]);
    };
    check('S-04n an answer clears the mark of a node that was down when it was asked, not one it has got since', !(await marked(true, false)) && await marked(false, true));

    /* What is counted is what is listed. 30 rows too many are within the fifth by which honest nodes may differ. */
    const odd = await all([
      ['two of them 85 times over', [{ rows: (r) => Array(85).fill(r.slice(0, 2)).flat() }]], ['30 of them twice', [{ rows: (r) => [...r, ...r.slice(0, 30)] }]],
      ['30 rows without an id', [{ rows: (r) => [...r, ...Array(30).fill({ ...r[0], id_hash: undefined })] }]],
      ['a row that is null', [{ rows: (r) => [...r, null] }]], ['a transaction that is null', [{ rows: (r) => r.map((row) => ({ ...row, tx_json: 'null' })) }]],
    ]);
    check(`S-04o each transaction of a list is counted and listed once, and an odd row does not end the read (${line(odd)}; in the queue: ${odd.map((r) => r.queued).join(', ')})`,
      odd.every((r) => r.says === '170 whole' && r.queued === 170 && new Set(r.txs.map((t) => t.txid)).size === 170));

    /* Silence is no vote for a list: the honest nodes are slow, and on the second line every one is known to be. */
    const SLOW = { ms: 4000 };
    const slowOnes = [
      { name: 'slow', ...(await ask([TWO, SLOW, SLOW, SLOW, SLOW])) }, { name: 'and down since the last read', ...(await ask([TWO, SLOW, SLOW, SLOW, SLOW], { cold: [1, 2, 3, 4] })) },
    ];
    check(`S-04p a node that lists 2 at once does not win because the others need 4 s for an answer (${took(slowOnes)})`,
      slowOnes.every((r) => r.says === '170 whole' && r.ms <= 13_000));
    const cutShort = await ask([MUTE, SAYS_TWO, MUTE, { ms: 3000 }, { ms: 3000 }]);
    check(`S-04q nor because the time is up before they have had their turn (${cutShort.says} in ${(cutShort.ms / 1000).toFixed(1)} s)`, cutShort.says === '2 of ?' && cutShort.ms <= 13_000);
    const knownRestricted = (...ks) => {
      const known = newState();
      for (const k of ks) recordUnsupportedEndpoint(known.unsupportedState, NODES[k], '/get_transaction_pool', now, () => {});
      return known;
    };
    const listsLast = [
      { name: 'whole lists', ...(await ask([TWO, MUTE])) }, { name: 'ids', ...(await ask([{ ...R, ...TWO }, MUTE, R, R, R], { state: knownRestricted(0, 1, 2, 3, 4) })) },
    ];
    check(`S-04r a node that has just been silent is not the next one asked for its list (${took(listsLast)})`, listsLast.every((r) => r.says === '170 whole' && r.ms < 3500));

    const upFirst = [];
    for (const cold of [[], [2, 3, 4]]) upFirst.push(await ask([R, {}, MUTE, MUTE, MUTE], { cold, state: knownRestricted(0) }));
    check(`S-04z2 a node that is up is asked for its size before those that are down, and beside them once one was silent, even where its own list may be read next (${upFirst.map((r) => `${r.says} in ${(r.ms / 1000).toFixed(1)} s`).join(' · ')})`,
      upFirst.every((r) => r.says === '170 whole') && upFirst[0].ms < 2800 && upFirst[1].ms < 300);

    const NO_BATCH = { batch: () => ({ status: 'BUSY' }) };
    const drops = (ids, right) => ({ status: 'OK', txs: right.txs.slice(0, Math.ceil(ids.length / 2)), missed_tx: ids.slice(Math.ceil(ids.length / 2)) });
    const halved = await ask([{ ...R, ...NO_BATCH }, { ...R, batch: drops, ...says(85) }, { ...R, noLists: true, ...NO_BATCH }, { ...R, noLists: true, ...NO_BATCH }, DOWN]);
    check(`S-04s a node whose batches made a list shorter does not vouch for it (${halved.says})`, halved.says === '85 of 170');
    const edges = [await ask([{ lists: some(0, 135) }]), await ask([{ lists: some(0, 136) }]), await ask([{ lists: some(0, 34) }], { n: 45 }), await ask([{ lists: some(0, 35) }], { n: 45 })];
    check(`S-04t a list is contradicted when it is off by more than a fifth and by more than 10: 135 and 136 of 170, 34 and 35 of 45 (${edges.map((r) => r.says).join(' · ')})`,
      same(edges.map((r) => r.says), ['170 whole', '136 whole', '45 whole', '35 whole']));
    const weighs = await ask([{}, { stats: 0, bytes: 340_000, info: null }, DOWN, DOWN, DOWN]);
    check(`S-04u stats that count none but weigh something say nothing about the list (${weighs.says})`, weighs.says === '170 whole');
    const nearest = await ask([{ lists: some(50_000, 700) }, { lists: some(0, 120), ...says(120) }, { noLists: true }, { noLists: true }, DOWN]);
    check(`S-04v of two lists that are set aside the one nearest to what two nodes hold is given, not the longest (${nearest.says})`, nearest.says === '120 of 170');
    /* Nodes 2 and 3 counted before a block (300), nodes 1 and 4 after it (170). Node 1 was silent at first, so all were asked at once. */
    const counted = (n, ms) => ({ noLists: true, ...says(n), ms: (what) => (what.endsWith('_stats') ? ms : 100) });
    const between = await ask([{ lists: some(0, 100) }, counted(170, 3000), counted(300, 100), counted(300, 100), counted(170, 550)]);
    check(`S-04z3 where two and two agree, the two that answered last give the size (${between.says})`, between.says === '100 of 170');
    const mined = { batch: (ids, right) => ({ ...right, txs: right.txs.map((t, i) => ({ ...t, in_pool: i < 40 })) }) };
    const overtaken = [await ask([{ ...R, ...mined }, { ...R, noLists: true, ...says(100) }, DOWN, DOWN, DOWN]), await ask([{ ...R, ...mined }, { ...R, noLists: true }, DOWN, DOWN, DOWN])];
    check(`S-04w a list that a block has overtaken has a total when another node counted as many, else none (${overtaken.map((r) => r.says).join(' · ')})`,
      same(overtaken.map((r) => r.says), ['40 of ?', '40 of 170']));
    const its = (ids) => ({ status: 'OK', txs: ids.map((h) => ({ tx_hash: h, as_hex: '00', as_json: asJson, in_pool: true })) });
    const strange = [await ask([{ ...R, ...OTHERS }, R, R, R, R]), await ask([{ ...R, ...OTHERS, batch: its }, R, R, R, R])];
    const triedOn = strange.map((r) => r.calls.filter((c) => c.endsWith(' get_transactions')).length);
    check(`S-04x a list of 1,000 ids that others contradict is left after the batch that is running, not read to its end, whether its batches give nothing or all they are asked for (${strange.map((r, i) => `${r.says}, ${triedOn[i]} batches`).join(' · ')})`,
      strange.every((r, i) => r.says === '170 whole' && triedOn[i] <= 4));

    const failsLate = [];
    for (const ms of [3000, (what) => (what === 'get_info' ? 3000 : 100)]) failsLate.push(await ask([TWO, { dead: true, ms }, { ms: 1000 }, { ms: 1000 }, { ms: 1000 }]));
    const fails = await ask([{}, { dead: true }]);
    const noStatsHere = await ask([{}, { stats: null }]);
    check('S-04y a node is marked as down once for a question it does not answer, and not when get_info answers in place of its stats',
      same([...failsLate, fails, noStatsHere].map((r) => [r.says, r.down[1], r.twice[1]]), [...Array(3).fill(['170 whole', true, false]), ['170 whole', false, false]]));
  }
  /* ── S-05 · and nodes that do not answer (I-08) ──
     `offs[k]`: how far the height of node k is from the truth, or that and how many ms its answer takes; null: it
     never answers. */
  {
    const TOP = 3_833_200;
    const tipOn = async (...offs) => {
      const [asked, down, open] = [[], [], new Set()];
      const { off, ms, left } = await onFakeClock(async () => {
        const info = await getVerifiedTipInfo({
          nodes: () => NODES.slice(0, offs.length), markNodeDown: (n) => down.push(NODES.indexOf(n)), markNodeUp() {}, warn() {},
          fetch: async (url, { signal }) => {
            const k = NODES.findIndex((n) => url.startsWith(`${n}/`));
            const [off, takes = 100] = [offs[k]].flat();
            asked.push(k);
            open.add(signal);
            if (off === null) await new Promise((_, no) => { signal.addEventListener('abort', () => no(signal.reason), { once: true }); });
            await sleep(takes);
            open.delete(signal);
            return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: TOP + off } }) };
          },
        });
        return { off: info && info.height - TOP, left: [...open].filter((signal) => !signal.aborted).length };
      });
      return { off, asked, down, ms, left, says: `${off === null ? 'no height' : off} in ${(ms / 1000).toFixed(1)} s` };
    };
    const hang = [await tipOn(0, 1000, null, null, 0), await tipOn(1000, null, null, 0, 0), await tipOn(null, 1000, null, 0, 0)];
    check(`S-05j a node 1,000 too high does not win because two others do not answer; those have 2.5 s each once there is a height, are marked once, and nothing is left running (${hang.map((r) => r.says).join(' · ')})`,
      hang.every((r) => r.off === 0 && r.ms < 9500 && r.left === 0) && same(hang[0].down, [2, 3]) && same(hang[0].asked, [0, 1, 2, 3, 4]));
    const slow = await tipOn(1000, [0, 4000], [0, 4000], null, null);
    check(`S-05k nor because the honest ones need 4 s: an answer that comes after its turn counts (${slow.says})`, slow.off === 0 && slow.ms < 7000);
    const unasked = await tipOn(null, [1000, 2400], null, null, 0);
    check(`S-05l one answer is no height while a node is left that nobody has asked (${unasked.says}, asked ${unasked.asked.length} of 5)`, unasked.off === null && unasked.asked.length === 4);
    const onlyOne = await tipOn(0, null, null, null);
    check(`S-05m and it is one when every other node has been asked and is silent; each is marked once (${onlyOne.says})`, onlyOne.off === 0 && onlyOne.ms <= 12_100 && same(onlyOne.down, [1, 2, 3]));
  }
  /* ── LR · between two whole readings only what is new is read (XMRIRISH-20261224-45) ──
     Through the six addresses that show the pool, on the same clock. Six nodes hold the same `pool` and answer in
     100 ms. `says[k]` is what node k answers instead, by what it is asked: a function of the right answer and of what
     was asked, an HTTP status, or null for never. Its `ms` is how long an answer of it takes to begin, and `rest` how
     long it then takes to arrive. `refused`: every node refuses its whole list. `broken`: there is nothing to ask
     with, so a reading throws. The rows of a whole list and of a batch have the fields that monerod gives them. What a
     transaction weighs is typed in. */
  console.log('\n— LR only what is new in the pool —');
  {
    const LIST = 'get_transaction_pool';
    const IDS = 'get_transaction_pool_hashes';
    const BATCH = 'get_transactions';
    const STATS = 'get_transaction_pool_stats';
    const EVERY = ['get_fee_estimate', 'get_info', STATS]; // asked for in any reading
    const ADDED = { 1: 0, 2: 0, 3: 460, 5: 1433, 16: 3430 }; // what the network adds to the size, by the outputs
    const KEY = 'c0ffee'.repeat(10);
    const SEAT = 17;
    const SIX = ['/api/xmr', ...['', '/recent', '/projected', '/queue', `/seat/${idOf(SEAT)}`].map((rest) => `/api/xmr/mempool${rest}`)];
    const TIERS = [20_000, 80_000, 320_000, 4_000_000];
    let pool, mined, says, tiers, refused, broken;
    const log = [];

    /* Transaction `i`: its rate is one of six, so that every tier has some. */
    function put(i, { outputs = 2, type = 6, size = 1500 + 10 * i, twice = false } = {}) {
      const fee = [20_000, 50_000, 90_000, 200_000, 400_000, 5_000_000][i % 6] * size;
      const json = JSON.stringify({ version: 2, unlock_time: 0, vin: Array(1 + (i % 3)).fill({ key: { key_offsets: ringOffsets, k_image: 'aa' } }), vout: Array(outputs).fill({ target: { tagged_key: { key: KEY, view_tag: 'aa' } } }), rct_signatures: { type, txnFee: fee } });
      pool.set(idOf(i), { size, weight: size + (ADDED[outputs] ?? 0), fee, json, twice });
    }
    const drop = (...is) => { for (const i of is) pool.delete(idOf(i)); };
    function start(n = 20) {
      [pool, mined, says, tiers, refused, broken] = [new Map(), new Set(), {}, TIERS, false, false];
      for (let i = 0; i < n; i++) put(i, { outputs: [2, 2, 3, 1, 16, 2, 5][i % 7] });
      now += 86_400_000; // nobody knows any more what a node did not have
      _resetHealth();
      xmrHandler._resetHeld();
    }
    const RIGHT = {
      get_info: () => ({ result: { height: 3_833_000, nettype: 'mainnet', synchronized: true, block_weight_limit: 600_000, tx_pool_size: pool.size } }),
      get_fee_estimate: () => ({ result: { fees: tiers } }),
      [STATS]: () => ({ status: 'OK', pool_stats: { txs_total: pool.size, bytes_total: [...pool.values()].reduce((sum, t) => sum + t.size, 0), fee_total: 1, num_double_spends: [...pool.values()].filter((t) => t.twice).length } }),
      [IDS]: () => ({ status: 'OK', ...(pool.size > 0 && { tx_hashes: [...pool.keys()] }) }),
      [LIST]: () => ({ status: 'OK', ...(pool.size > 0 && { transactions: [...pool].map(([id_hash, t]) => ({ id_hash, blob_size: t.size, weight: t.weight, fee: t.fee, receive_time: 0, relayed: true, double_spend_seen: t.twice, do_not_relay: false, kept_by_block: false, tx_json: t.json })) }) }),
      [BATCH]: ({ txs_hashes: ids }) => ({
        status: 'OK',
        txs: ids.filter((id) => pool.has(id) || mined.has(id)).map((id) => (pool.has(id) ? { tx_hash: id, as_hex: 'ab'.repeat(pool.get(id).size), as_json: pool.get(id).json, in_pool: true, double_spend_seen: pool.get(id).twice, received_timestamp: 0, relayed: true } : { tx_hash: id, as_hex: 'ab', as_json: asJson, in_pool: false, double_spend_seen: false, block_height: 3_832_999 })),
        missed_tx: ids.filter((id) => !pool.has(id) && !mined.has(id)),
      }),
    };

    /** All of `addresses` at once: their answers as they went out, what was asked of whom and when, and how long it took. */
    async function get(addresses = SIX, run = null) {
      const asked = [];
      const begun = now;
      const saved = { fetch: globalThis.fetch, warn: console.warn, error: console.error };
      console.warn = console.error = (...line) => log.push(line.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
      globalThis.fetch = async (url, { body, signal }) => {
        const k = REFERENCE_MAINNET.findIndex((node) => String(url).startsWith(`${node}/`));
        const question = JSON.parse(body);
        const what = question.method ?? String(url).slice(REFERENCE_MAINNET[k].length + 1);
        asked.push({ k, what, ids: question.txs_hashes, at: now - begun });
        const own = refused && what === LIST ? 404 : { ...says[k] }[what in { ...says[k] } ? what : 'any'];
        const cut = new Promise((_, no) => { signal?.addEventListener('abort', () => no(signal.reason), { once: true }); });
        await Promise.race([cut, own === null ? cut : sleep(says[k]?.ms ?? 100)]);
        if (typeof own === 'number') return { ok: false, status: own };
        const right = RIGHT[what](question);
        const json = async () => {
          if (says[k]?.rest) await Promise.race([cut, sleep(says[k].rest)]);
          return own ? Promise.race([cut, own(right, question.txs_hashes)]) : right;
        };
        return { ok: true, status: 200, json };
      };
      if (broken) delete globalThis.fetch;
      const one = async (address) => {
        let answer;
        const res = { setHeader() {}, status() { return res; }, json(data) { answer = data; }, end() {} };
        await xmrHandler(address === '/api/xmr' ? { method: 'GET', url: address, query: {}, headers: {} } : asGiven(address), res);
        return JSON.stringify(answer);
      };
      try {
        const { answers, ms } = await onFakeClock(async () => ({ answers: run ? await run() : await Promise.all(addresses.map(one)) }));
        const count = (what) => asked.filter((q) => q.what === what).length;
        const [mempool, queue] = run ? [] : [1, 4].map((i) => (addresses === SIX ? JSON.parse(answers[i]) : null));
        return { answers, asked, ms, count, mempool, queue, whats: asked.map((q) => q.what).sort(), says: mempool && `${mempool.pool_source}: ${mempool.pool_complete === false ? 'a part, ' : ''}${mempool.tx_count}` };
      } finally {
        Object.assign(globalThis, { fetch: saved.fetch });
        Object.assign(console, { warn: saved.warn, error: saved.error });
      }
    }
    const next = async () => { now += 4000; return get(); };
    const NUMBER = new Map(Array.from({ length: 300 }, (_, i) => [idOf(i), i]));
    const rowsOf = (r) => new Map(r.mempool.recent_txs.map((row) => [row.txid, row]));

    /* The same moments twice: with light readings after the first one, and with nothing held, so that each reads whole.
       And all that where the nodes give their whole list, and where each refuses it. */
    const STEPS = [
      ['the first', () => {}],
      ['nothing new', () => {}],
      ['three came', () => { put(SEAT + 10); put(28, { outputs: 3 }); put(29, { outputs: 16 }); }],
      ['two left, one came', () => { drop(3, 28); put(30, { outputs: 5 }); }],
      ['other tiers', () => { tiers = [40_000, 95_000, 380_000, 6_000_000]; }],
      ['a block took nine, and one that is still listed', () => {
        drop(0, 1, 2, 4, 5, 6, 7, 8, 27);
        mined.add(idOf(40));
        says[0] = { [IDS]: (right) => ({ ...right, tx_hashes: [...right.tx_hashes, idOf(40)] }) };
      }],
      ['one came back', () => { says = {}; put(3, { outputs: 1 }); }],
      ['no fee estimate', () => { tiers = undefined; }],
    ];
    const { firstSeenState } = await (async () => { start(); return (await get([], async () => readPool())).answers; })();
    const from = Math.ceil(now / 1000) * 1000 + 2 * 86_400_000;
    async function through(steps, whole, refusing) {
      start();
      refused = refusing;
      Object.assign(firstSeenState, newFirstSeenState());
      const out = [];
      for (const [i, [name, change]] of steps.entries()) {
        now = from + 4000 * i;
        change();
        if (whole) xmrHandler._resetHeld();
        out.push({ name, ...(await get()) });
      }
      return out;
    }
    const bare = (text) => text.replace(/"(pool_source|weight_source)":"[^"]*"/g, '');
    const both = [];
    for (const word of ['pool', 'hashes+txs']) {
      const [light, whole] = [await through(STEPS, false, word !== 'pool'), await through(STEPS, true, word !== 'pool')];
      both.push({ word, light, whole, differ: light.flatMap((r, i) => SIX.flatMap((address, a) => (bare(r.answers[a]) === bare(whole[i].answers[a]) ? [] : [`${r.name}: ${address}`]))) });
    }
    const [{ light }] = both;
    check(`LR-a at the same moments a light reading and a whole one give the same bytes at all six addresses, but for the two words, whether the nodes give their whole list or refuse it (${both.map((b) => `${b.light.map((r) => `${r.name} ${r.says}`).join(' · ')}; other than whole: ${b.differ.join(', ') || 'none'}`).join(' — ')})`,
      both.length === 2 && both.every((b) => b.light.length === 8 && b.differ.length === 0 && same(b.light.map((r) => r.mempool.pool_source), [b.word, ...Array(7).fill('hashes+new')]) && b.whole.every((r) => r.mempool.pool_source === b.word) && same(b.light.map((r) => r.mempool.tx_count), [20, 20, 23, 22, 22, 13, 14, 14])));
    const field = (i, name) => light.map((r) => rowsOf(r).get(idOf(i))?.[name]);
    check(`LR-a2 CONTROL · among them are a row with a first sighting, one whose tier changes while it is held, and one that is seen anew after it was away (${[field(SEAT + 10, 'first_seen_here'), field(14, 'fee_tier'), field(3, 'first_seen_here')].map((list) => list.map((x) => x ?? '-').join(' ')).join(' · ')})`,
      same(field(SEAT + 10, 'first_seen_here'), [undefined, undefined, ...Array(3).fill(from / 1000 + 8), undefined, undefined, undefined]) && same(field(14, 'fee_tier'), [...Array(4).fill('normal'), ...Array(3).fill('slow'), null]) &&
        same(field(3, 'first_seen_here'), [null, null, null, undefined, undefined, undefined, from / 1000 + 24, from / 1000 + 24]));

    /* A transaction whose row is held has left the pool and is back. That it left is known from the recorder, which has
       read the pool for itself in between. */
    start();
    await get();
    put(20);
    const sights = [(await next()).mempool];
    xmrHandler._resetHeld();
    sights.push((await next()).mempool);
    drop(20);
    now += 4000;
    await get([], async () => { await readPool(); return []; });
    put(20);
    sights.push((await next()).mempool);
    const back = sights.map((m) => [m.pool_source, m.recent_txs.find((row) => row.txid === idOf(20)).first_seen_here - sights[0].recent_txs.at(-1).first_seen_here]);
    check(`LR-q a held row that was away has the later first sighting, as a whole reading would say (${back.map(([source, s]) => `${source}: ${s} s after the first`).join(', ')})`,
      same(back, [['hashes+new', 0], ['pool', 0], ['hashes+new', 12]]));

    const lightly = (...more) => [...EVERY, IDS, ...more].sort();
    const batches = light.map((r) => r.asked.filter((q) => q.what === BATCH).map((q) => q.ids.map((id) => NUMBER.get(id))));
    check(`LR-b a light reading asks for the ids once, for each transaction that is not held once, and never for the whole list (new ones asked for: ${light.map((r, i) => `${r.name}: ${batches[i].flat().join(' ') || 'none'}`).join(' · ')})`,
      same(light.map((r) => r.whats), [[...EVERY, LIST], lightly(), lightly(BATCH), lightly(BATCH), lightly(), lightly(BATCH), lightly(BATCH), lightly()].map((list) => list.sort())) && same(batches, [[], [], [[27, 28, 29]], [[30]], [], [[40]], [[3]], []]));

    /* What makes a reading a whole one. Two transactions have come since the first reading, and node 0 gave that. */
    const half = (right) => ({ ...right, tx_hashes: right.tx_hashes.slice(0, 10) });
    const batchOf = (change) => ({ 0: { [BATCH]: (right, ids) => ({ ...right, txs: change(right.txs, ids) }) } });
    const DEAD = { any: 503 };
    const FAILS = {
      'an id left out': () => batchOf((txs) => txs.slice(1)),
      'one twice in place of another': () => batchOf((txs) => [txs[0], txs[0]]),
      'a stranger beside them': () => batchOf((txs) => [...txs, { ...txs[0], tx_hash: idOf(77) }]),
      'one without in_pool': () => batchOf((txs) => [txs[0], { ...txs[1], in_pool: undefined }]),
      'one without its bytes': () => batchOf((txs) => [txs[0], { ...txs[1], as_hex: '' }]),
      'one without its fee': () => batchOf((txs) => [txs[0], { ...txs[1], as_json: asJson.replace('"txnFee":34160000', '"txnFee":null') }]),
      '101 unknown ids': () => { for (let i = 100; i < 199; i++) put(i); return {}; },
      'two nodes contradict the list': () => ({ 0: { [IDS]: half } }),
      'two nodes contradict it, but not what is left without the mined ones': () => { for (let i = 100; i < 115; i++) mined.add(idOf(i)); return { 0: { [IDS]: (right) => ({ ...right, tx_hashes: [...right.tx_hashes, ...mined] }) } }; },
      'two nodes contradict what is left without them': () => { for (let i = 100; i < 111; i++) mined.add(idOf(i)); return { 0: { [IDS]: (right) => ({ ...right, tx_hashes: [...right.tx_hashes.slice(0, 11), ...mined] }) } }; },
      'a second node cannot settle it': () => ({ 0: { [IDS]: half }, 2: DEAD, 3: DEAD, 4: DEAD, 5: DEAD }),
      'nor can it, and the whole list is short too': () => ({ 0: { [IDS]: half, [LIST]: (right) => ({ ...right, transactions: right.transactions.slice(0, 10) }) }, 2: DEAD, 3: DEAD, 4: DEAD, 5: DEAD }),
      'no address for the ids': () => ({ 0: { [IDS]: 404 } }),
      'no address for a batch': () => ({ 0: { [BATCH]: 404 } }),
      'the ids are refused': () => ({ 0: { [IDS]: 500 } }),
      'a batch is refused': () => ({ 0: { [BATCH]: 500 } }),
      'the ids never come': () => ({ 0: { [IDS]: null } }),
      'a batch never comes': () => ({ 0: { [BATCH]: null } }),
      'its node is silent': () => ({ 0: { any: null } }),
      'its node takes 5 s for an answer, and its batch lacks one; the others take 3 s': () => ({ 0: { ms: 5000, ...batchOf((txs) => txs.slice(1))[0] }, ...Object.fromEntries([1, 2, 3, 4, 5].map((k) => [k, { ms: 3000 }])) }),
      'a second one has tried to spend the same': () => { pool.get(idOf(5)).twice = true; return {}; },
    };
    const failed = {};
    for (const [name, change] of Object.entries(FAILS)) {
      start();
      await get();
      now += 4000;
      put(20);
      put(21);
      says = change();
      const r = await get();
      const size = pool.size;
      failed[name] = { ...r, right: name === 'nor can it, and the whole list is short too' ? r.says === 'pool: a part, null' : r.says === `pool: ${size}` && r.queue.txs_total === size && r.queue.pool_complete === true };
    }
    const all = Object.entries(failed);
    check(`LR-c each of these ends in a whole reading in the same request, inside 12 s, and none is given out for the whole pool that is not (${all.map(([name, r]) => `${name}: ${r.says} in ${(r.ms / 1000).toFixed(1)} s`).join(' · ')})`,
      all.length === 21 && all.every(([, r]) => r.right && r.count(LIST) >= 1 && r.count(IDS) === 1 && r.ms <= 12_000));

    const startsAt = (name) => (failed[name].asked.find((q) => q.what === LIST)?.at ?? NaN) / 1000;
    check(`LR-o that whole reading begins 1.5 s after the light one at the latest where the ids do not come, and 3 s after it where something else does not (${['the ids never come', 'its node is silent', 'a batch never comes'].map((name) => `${name}: ${startsAt(name)} s`).join(', ')}; the latest of all: ${Math.max(...all.map(([name]) => startsAt(name)))} s)`,
      startsAt('the ids never come') === 1.5 && startsAt('its node is silent') === 1.5 && startsAt('a batch never comes') === 3 && all.every(([name]) => startsAt(name) <= 3));

    /* The same moment with held rows and with none. A light reading that ran out of time has used some of the 12 s, so
       in the whole one after it a silent node is given up as much sooner. One that has begun its answer has as long for
       the rest as ever. So where one stalls after that, and the others are not quick, the 12 s can still be too short. */
    const all6 = (what) => Object.fromEntries(REFERENCE_MAINNET.map((_, k) => [k, what]));
    const COSTS = {
      'its node is silent, a block took twelve, and the others take 1.4 s': [0, false, { ...all6({ ms: 1400 }), 0: { any: null } }, () => drop(...Array(12).keys())],
      'all refuse the whole list, its node is silent, and the others take 1.4 s': [0, true, { ...all6({ ms: 1400 }), 0: { any: null } }],
      'the same, but only its batches never come': [0, true, { ...all6({ ms: 1400 }), 0: { [BATCH]: null } }],
      'its batches never come, and the whole list of any takes 7 s to arrive': [3, false, { ...all6({ rest: 7000 }), 0: { [BATCH]: null, [LIST]: (right) => sleep(7000).then(() => right) } }],
      'its batches never come, and its whole list begins and never ends': [3, false, { 0: { [BATCH]: null, [LIST]: () => new Promise(() => {}) } }],
      'its node takes 3 s, and the next one never gives its whole list': [1.5, false, { 0: { ms: 3000 }, 1: { [LIST]: null } }],
    };
    const costs = [];
    for (const [name, [more, refusing, change, also = () => {}]] of Object.entries(COSTS)) {
      const two = [];
      for (const held of [true, false]) {
        start();
        refused = refusing;
        await get();
        put(20);
        also();
        says = change;
        if (!held) xmrHandler._resetHeld();
        two.push(await next());
      }
      costs.push({ name, more, two, want: `${refusing ? 'hashes+txs' : 'pool'}: ${pool.size}` });
    }
    check(`LR-p in each of these a light reading that ran out of time does not cost the list, and no more time than it took itself, none where a node is silent (${costs.map(({ name, two: [held, none] }) => `${name}: ${held.says} in ${held.ms / 1000} s, with nothing held in ${none.ms / 1000} s`).join(' · ')})`,
      costs.length === 6 && costs.every(({ more, two: [held, none], want }) => held.says === want && none.says === want && held.count(IDS) > none.count(IDS) && held.ms - none.ms === 1000 * more && held.ms <= 12_000));

    /* Only a node that is quick to begin its whole list, or its ids where it refuses that, is read on from. */
    const quick = [];
    for (const refusing of [false, true]) {
      for (const ms of [1500, 1501]) {
        start();
        refused = refusing;
        says[0] = { ms };
        await get();
        says = {};
        quick.push(`${ms} ms, then ${(await next()).says}`);
      }
    }
    check(`LR-r rows are held of a node that began to answer within 1.5 s, and of no other (${quick.join(' · ')})`,
      same(quick, ['1500 ms, then hashes+new: 20', '1501 ms, then pool: 20', '1500 ms, then hashes+new: 20', '1501 ms, then hashes+txs: 20']));

    /* Where there is nothing to read on from, the reading is whole from the start: it asks for the whole list, or for the
       ids once and then for every transaction. `before` is there from the first reading on, `since` comes after it. */
    let kept;
    const spoilt = () => { const t = pool.get(idOf(7)); kept = t.json; t.json = '{'; };
    const mended = () => { pool.get(idOf(7)).json = kept; };
    const LATER = {
      'its node is down since': { since: () => markNodeDown(REFERENCE_MAINNET[0]) },
      'its node is known to refuse the ids': { since: async () => { says[0] = { [IDS]: 404 }; await next(); } },
      'its node is known to refuse a batch': { since: async () => { says[0] = { [BATCH]: 404 }; put(22); await next(); } },
      'the nodes say when a transaction came': { before: () => { says[0] = { [LIST]: (right) => ({ ...right, transactions: right.transactions.map((t, i) => ({ ...t, receive_time: i ? 0 : 1_750_000_000 })) }) }; } },
      'the last list was in doubt': { before: () => { says = { 0: { [LIST]: (right) => ({ ...right, transactions: right.transactions.slice(0, 5) }) }, 2: DEAD, 3: DEAD, 4: DEAD, 5: DEAD }; }, since: () => { says = {}; _resetHealth(); } },
      'there was none': { before: () => { says = Object.fromEntries(REFERENCE_MAINNET.map((_, k) => [k, { [LIST]: 503 }])); }, since: () => { says = {}; _resetHealth(); } },
      'the clock was put back': { since: () => { now -= 60_000; } },
      'a reading threw': { since: async () => { broken = true; await next(); broken = false; } },
      'the pool was empty, so nobody knows whether its node says when one came': { before: () => { kept = pool; pool = new Map(); }, since: () => { pool = kept; } },
      'a row of the list could not be read': { before: spoilt, since: mended },
      'a row of the batch could not be read': { refusing: true, before: spoilt, since: mended },
      'the batch was from another node than the ids': { refusing: true, before: () => { says[0] = { [BATCH]: 503 }; }, since: () => { says = {}; _resetHealth(); } },
    };
    const anew = [];
    for (const [name, { refusing = false, before = () => {}, since = () => {} }] of Object.entries(LATER)) {
      start();
      refused = refusing;
      before();
      await get();
      await since();
      put(21);
      const r = await next();
      const read = refusing ? r.count(IDS) === 1 && r.asked.flatMap((q) => q.ids ?? []).length === pool.size : r.count(IDS) === 0 && r.count(LIST) === 1;
      anew.push([name, r, read && pool.size >= 21 && r.queue.txs_total === pool.size && r.says === `${refusing ? 'hashes+txs' : 'pool'}: ${pool.size}`]);
    }
    check(`LR-d nothing is held of a reading that nobody may read on from (${anew.map(([name, r]) => `${name}: ${r.says}`).join(' · ')})`,
      anew.length === 12 && anew.every(([, , whole]) => whole));

    /* An empty list of ids, and what a whole reading makes of the same moment. */
    const none = { [IDS]: () => ({ status: 'OK' }) };
    const OTHERS_DEAD = { 1: DEAD, 2: DEAD, 3: DEAD, 4: DEAD, 5: DEAD };
    const EMPTY = {
      'nobody holds any': [() => pool.clear(), 'hashes+new: 0'],
      'the others hold 20': [() => { says[0] = none; }, 'pool: 20'],
      'no other answers, and its own stats say 20': [() => { says = { 0: none, ...OTHERS_DEAD }; }, 'pool: 20'],
      'no other answers, and it holds none': [() => { pool.clear(); says = OTHERS_DEAD; }, 'pool: null'],
    };
    const believed = [];
    for (const [name, [change, want]] of Object.entries(EMPTY)) {
      start();
      await get();
      now += 4000;
      change();
      const at = now;
      const r = await get();
      now = at;
      _resetHealth();
      xmrHandler._resetHeld();
      believed.push([name, want, r, await get()]);
    }
    check(`LR-e an empty list of ids is believed as a whole reading at that moment believes it, and is no list otherwise (${believed.map(([name, , r]) => `${name}: ${r.says}`).join(' · ')})`,
      believed.length === 4 && believed.every(([, want, r, w]) => r.says === want && same(r.answers.map(bare), w.answers.map(bare))));

    /* Node 0 gives every row with 1000 times the fee, and nobody can see that. Then something comes in the way, and
       from then on it says 2000 times. So a held row can be told from one that it gives anew. */
    const dear = (times) => ({
      [LIST]: (right) => ({ ...right, transactions: right.transactions?.map((t) => ({ ...t, fee: times * t.fee })) }),
      [BATCH]: (right) => ({ ...right, txs: right.txs.map((t) => ({ ...t, as_json: t.as_json.replace(/"txnFee":(\d+)/, (_, fee) => `"txnFee":${times * fee}`) })) }),
    });
    const times = (r, n) => [...rowsOf(r)].filter(([id, row]) => row.fee === n * pool.get(id).fee).length;
    const known = async () => { markNodeDown(REFERENCE_MAINNET[0]); await get(); markNodeUp(REFERENCE_MAINNET[0]); xmrHandler._resetHeld(); now += 4000; };
    const WAYS = {
      'its whole list': [undefined, {}],
      'its own, which all others refuse': [undefined, { [LIST]: 404 }],
      'the same, and that was known': [undefined, { [LIST]: 404 }, known],
      'its ids and batches, as all refuse the list': [404, { [LIST]: 404 }],
      'the same, as it refuses that and the others fail': [404, { [LIST]: 503 }],
    };
    const inTheWay = async (change) => {
      const out = [];
      for (const [way, [own, others, before = () => {}]] of Object.entries(WAYS)) {
        start();
        const node0 = (n) => ({ ...dear(n), ...(own && { [LIST]: own }) });
        says = { 0: node0(1000), 1: others, 2: others, 3: others, 4: others, 5: others };
        await before();
        const four = [await get()];
        put(20);
        put(21);
        says[0] = { ...node0(2000), ...change };
        for (let i = 0; i < 3; i++) four.push(await next());
        out.push({ way, held: four.map((r) => times(r, 1000)), anew: four.map((r) => times(r, 2000)), sizes: four.map((r) => r.queue.pool_complete && r.queue.txs_total), ms: Math.max(...four.map((r) => r.ms)) });
      }
      return out;
    };
    const ASIDE = { 'two nodes contradict its ids': { [IDS]: half }, 'its batch lacks one': batchOf((txs) => txs.slice(1))[0], 'its batch has none that can be read': batchOf((txs) => txs.map((t) => ({ ...t, as_json: '{' })))[0] };
    const aside = [];
    for (const [name, change] of Object.entries(ASIDE)) aside.push(...(await inTheWay(change)).map((r) => ({ name, ...r })));
    check(`LR-f once a node is set aside no row that it gave is in an answer, and the others' whole pool is there within 4 s (its rows before and in the three readings after: ${aside.map((r) => `${r.way}: ${r.name}: ${r.held.map((n, i) => n + r.anew[i]).join(' ')}`).join(' · ')})`,
      aside.length === 15 && aside.every((r) => same(r.held, [20, 0, 0, 0]) && same(r.anew, [0, 0, 0, 0]) && same(r.sizes, [20, 22, 22, 22]) && r.ms < 4000));

    /* Its ids do not come. That is no word against its list: it is asked for that again, and what it gives then is read
       anew. */
    const waited = [];
    for (const [name, change] of Object.entries({ 'not in time': { [IDS]: null }, 'refused': { [IDS]: 503 } })) waited.push(...(await inTheWay(change)).map((r) => ({ name, ...r })));
    const firsts = [];
    for (const [name, others] of Object.entries({ 'the others hold as many': {}, 'nobody else says anything': all6({ any: null }) })) {
      start();
      await get();
      says = { ...others, 0: { [IDS]: null } };
      const r = await next();
      firsts.push({ name, k: r.asked.find((q) => q.what === LIST)?.k, r });
    }
    check(`LR-n where its ids do not come no held row is given either (held rows, before and after: ${waited.map((r) => `${r.way}: ${r.name}: ${r.held.join(' ')}`).join(' · ')}). A node that was only too slow keeps its place (first asked for the whole list: ${firsts.map((f) => `${f.name}: node ${f.k}, ${f.r.says} in ${(f.r.ms / 1000).toFixed(1)} s`).join(' · ')})`,
      waited.length === 10 && waited.every((r) => same(r.held, [20, 0, 0, 0]) && same(r.sizes, [20, 22, 22, 22]) && r.ms <= 12_000) && firsts.length === 2 && firsts.every((f) => f.k === 0 && f.r.says === 'pool: 20' && f.r.ms <= 9000));

    /* Somebody asks every 4 s for 20 minutes. Node 0 refuses its whole list, and that is known for 10 minutes. */
    start();
    says[0] = { [LIST]: 404 };
    const every = [];
    for (let i = 0; i < 300; i++) { const at = now; const r = await get(['/api/xmr/mempool']); every.push({ at, r, ...JSON.parse(r.answers[0]) }); now = at + 4000; }
    const wholes = every.filter((r) => r.pool_source === 'pool');
    const gaps = wholes.slice(1).map((r, i) => (r.at - wholes[i].at) / 1000);
    check(`LR-g the first reading is whole, and so is one at least every 5 minutes: after ${gaps.join(', ')} s, and ${every.length - wholes.length} light ones between them. What is said of the nodes stays the same`,
      every[0] === wholes[0] && gaps.length >= 3 && gaps.every((s) => s <= 300) && gaps.filter((s) => s >= 280).length >= 3 && every.length - wholes.length >= 290 && every.every((r) => r.tx_count === 20 && r.restricted_pool_nodes.length === 1 && (r.r.count(LIST) > 0) === wholes.includes(r)));
    const edge = [];
    for (const age of [284, 285]) { start(); const at = now; await get(); now = at + age * 1000; edge.push((await get()).says); }
    start();
    const ten = Array.from({ length: 10 }, (_, i) => SIX[i % 6]);
    const atOnce = [await get(ten)];
    now += 4000;
    put(20);
    atOnce.push(await get(ten));
    check(`LR-h a light reading that could show a row older than that is not begun (${edge.join(', then ')}), and ten who ask at once cause one reading of either kind (${atOnce.map((r) => `${r.asked.length} questions`).join(', ')})`,
      same(edge, ['hashes+new: 20', 'pool: 20']) && same(atOnce.map((r) => r.whats), [[...EVERY, LIST].sort(), lightly(BATCH)]));

    /* Somebody asks every 7 s. The ids do not come in time in the readings 1 to 18, nor in the 26th. In the second run
       each list in reading 1 is short besides, so that all it gives is a part. */
    const short = (right) => ({ ...right, transactions: right.transactions.slice(0, 5) });
    const runs = [];
    for (const partAt of [null, 1]) {
      start();
      const slow = [];
      for (let i = 0; i < 30; i++) {
        const at = now;
        says = (i >= 1 && i <= 18) || i === 26 ? Object.fromEntries(REFERENCE_MAINNET.map((_, k) => [k, { [IDS]: null, ...(i === partAt && { [LIST]: short }) }])) : {};
        const r = await get(['/api/xmr/mempool']);
        slow.push({ i, asks: r.count(IDS), ms: r.ms, down: REFERENCE_MAINNET.some((node) => isNodeCold(node, now)), part: i === partAt, late: says[0] !== undefined, ...JSON.parse(r.answers[0]) });
        now = at + 7000;
      }
      runs.push(slow);
    }
    const tried = runs.map((slow) => slow.filter((r) => r.asks > 0).map((r) => r.i));
    check(`LR-m after two light readings in a row that ran out of their time none is tried for a minute, also when a part came between them. One alone is no matter, and no node counts as down for it (every 7 s, tried in the readings ${tried.map((list) => list.join(' ')).join(', and with a part in the 1st: ')}; the longest took ${Math.max(...runs.flat().map((r) => r.ms)) / 1000} s)`,
      same(tried, [[1, 2, 11, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29], [1, 3, 12, 21, 22, 23, 24, 25, 26, 27, 28, 29]]) &&
        runs.flat().every((r) => r.tx_count === 20 && !r.down && r.asks <= 1 && (r.pool_complete === false) === r.part && r.pool_source === (r.asks && !r.late ? 'hashes+new' : 'pool')));

    /* Rows out of a batch, with 1, 2, 3, 5 and 16 outputs and with a proof that nobody knows. */
    const weigh = (r) => [r.mempool.recent_txs.map((row) => row.weight), r.queue.txs.map((t) => t.weight).sort((a, b) => a - b), r.queue.model.weight_source];
    start(2);
    const weighed = [weigh(await get())];
    for (const [i, outputs] of [1, 2, 3, 5, 16].entries()) put(10 + i, { outputs, size: 2000 });
    says[0] = batchOf((txs) => txs.map((t) => ({ ...t, weight: 1 })))[0]; // monerod says none here
    weighed.push(weigh(await next()));
    drop(0, 1);
    weighed.push(weigh(await next()));
    pool.clear();
    put(16, { type: 7, size: 2000 });
    weighed.push(weigh(await next()));
    check(`LR-i a row out of a batch has the weight of the network's rule, null where there is none, and the queue says where its weights are from (${weighed.map((w) => `${w[0].map((x) => x ?? 'null').join(' ')}: ${w[2]}`).join(' · ')})`,
      same(weighed, [[[1500, 1510], [1500, 1510], 'node'], [[1500, 1510, 2000, 2000, 2460, 3433, 5430], [1500, 1510, 2000, 2000, 2460, 3433, 5430], 'mixed'], [[2000, 2000, 2460, 3433, 5430], [2000, 2000, 2460, 3433, 5430], 'rule'], [[null], [2000], 'blob_size']]));

    /* Every node refuses its whole list. */
    start(0);
    refused = true;
    for (let i = 0; i < 20; i++) put(i, { outputs: [2, 3, 16, 5, 1][i % 5] });
    const byIds = [await get()];
    now += 4000;
    put(20, { outputs: 16 });
    const then = now;
    byIds.push(await get());
    now = then;
    xmrHandler._resetHeld();
    byIds.push(await get());
    const byRule = [...pool.values()].map((t) => t.weight);
    check(`LR-j where every node refuses its whole list a light reading asks for no more than the ids and what is new either, and the rows of both kinds have the weights of the rule (${byIds.map((r) => `${r.says}, ${r.asked.length} questions, for ${r.asked.flatMap((q) => q.ids ?? []).length} transactions, weights by ${r.queue.model.weight_source}`).join(' · ')})`,
      same(byIds.map((r) => r.says), ['hashes+txs: 20', 'hashes+new: 21', 'hashes+txs: 21']) && same(byIds[1].whats, lightly(BATCH)) && same(byIds[1].asked.flatMap((q) => q.ids ?? []), [idOf(20)]) &&
        byIds.every((r) => r.queue.model.weight_source === 'rule' && same(r.mempool.recent_txs.map((row) => row.weight), byRule.slice(0, r.mempool.tx_count))) && byRule.some((w, i) => w !== [...pool.values()][i].size));

    /* What a transaction says of its lock, and what that is in a row out of a batch, in one of a whole list and in
       /tx/<id>. The last one cannot be decoded, so a light reading gives way to a whole one. */
    const LOCKS = [['a 0', '"unlock_time":0,', 0], ['a height', '"unlock_time":3834260,', 3_834_260], ['one past 2^53', '"unlock_time":18446744073709551615,', 18_446_744_073_709_552_000], ['no such field', '', null], ['null', '"unlock_time":null,', null], ['a text', '"unlock_time":"5",', null], ['not to be decoded', null, null]];
    const lockIn = (r, k) => [r.mempool.pool_source, rowsOf(r).get(idOf(10 + k))?.unlock_time];
    start(2);
    await get();
    const locks = [];
    for (const [k, [, json]] of LOCKS.entries()) {
      put(10 + k);
      const t = pool.get(idOf(10 + k));
      t.json = json === null ? '{' : t.json.replace('"unlock_time":0,', json);
      locks.push([lockIn(await next(), k)]);
    }
    xmrHandler._resetHeld();
    const all7 = await get();
    const { answers: own } = await get(LOCKS.map((_, k) => `/api/xmr/tx/${idOf(10 + k)}`));
    for (const k of LOCKS.keys()) locks[k].push(lockIn(all7, k), JSON.parse(own[k]).unlock_time);
    check(`LR-k unlock_time is null for one that has no such field or cannot be decoded, and 0 for one that says 0, in a row out of a batch, in one of a whole list and in /tx/<id> (${LOCKS.map(([name], k) => `${name}: ${locks[k].flat().filter((x) => typeof x !== 'string').map(String).join(', ')}`).join(' · ')})`,
      same(locks, LOCKS.map(([, json, lock]) => [[json === null ? 'pool' : 'hashes+new', lock], ['pool', lock], lock])));

    check(`LR-l in ${log.length} lines of its log there is no id, no key and no answer of a node`, log.length > 20 && log.every((line) => !/[0-9a-f]{32}/.test(line) && !line.includes('txs')));
  }
  _resetHealth();
  console.log(`   (S-01 took ${Math.round(performance.now() - t0)} ms)`);
}

/* ── X4 · /api/xmr query key strictness & fixed 404 ── */
console.log('\n— X4 /api/xmr query strictness —');
{
  const makeMockRes = () => {
    const headers = {};
    const state = { status: null, body: null, ended: false };
    const res = {
      setHeader(k, v) { headers[k] = v; return res; },
      status(c) { state.status = c; return res; },
      json(b) { state.body = b; state.ended = true; return res; },
      end() { state.ended = true; return res; },
    };
    return { res, headers, state };
  };
  const origFetch = globalThis.fetch;
  let strayFetches = 0;
  globalThis.fetch = async () => { strayFetches++; throw new Error('unexpected network fetch'); };
  try {
    // Unknown global key
    {
      const { res, state } = makeMockRes();
      await xmrHandler(asGiven('/api/xmr/mempool?rogue=1'), res);
      check('xmr unknown global query key → 400 { error: "unknown parameter" } without echoing input',
        state.status === 400 && state.body?.error === 'unknown parameter' && !JSON.stringify(state.body).includes('rogue'));
    }
    // Valid global key used on wrong subroute (e.g. ?page=1 on mempool, ?range=1d on blocks)
    {
      const { res, state } = makeMockRes();
      await xmrHandler(asGiven('/api/xmr/mempool?page=1'), res);
      check('xmr disallowed per-subroute key (?page=1 on mempool) → 400 { error: "unknown parameter" }',
        state.status === 400 && state.body?.error === 'unknown parameter');
    }
    {
      const { res, state } = makeMockRes();
      await xmrHandler(asGiven('/api/xmr/blocks?limit=10&range=1d'), res);
      check('xmr disallowed per-subroute key (?range=1d on blocks) → 400 { error: "unknown parameter" }',
        state.status === 400 && state.body?.error === 'unknown parameter');
    }
    {
      const { res, state } = makeMockRes();
      await xmrHandler(asGiven('/api/xmr/network/difficulty?range=1d&limit=5'), res);
      check('xmr disallowed per-subroute key (?limit=5 on network/difficulty) → 400 { error: "unknown parameter" }',
        state.status === 400 && state.body?.error === 'unknown parameter');
    }
    // _p rewrite param stays allowed and routes into subroute validation
    {
      const { res, state } = makeMockRes();
      await xmrHandler(asGiven('/api/xmr/tx/not-a-txid'), res);
      check('xmr _p rewrite param stays accepted and reaches txid validation (400 Invalid txid)',
        state.status === 400 && state.body?.error === 'Invalid txid' && !JSON.stringify(state.body).includes('not-a-txid'));
    }
    // Unknown subroute → fixed 404 with no echoed sub-path
    {
      const { res, state } = makeMockRes();
      await xmrHandler(asGiven('/api/xmr/secret-probe-path'), res);
      check('xmr unknown subroute → fixed 404 { error: "Unknown endpoint" } echoing no path',
        state.status === 404 && state.body?.error === 'Unknown endpoint' && !JSON.stringify(state.body).includes('secret-probe-path'));
    }
    check('all xmr rejection checks made 0 upstream fetch calls', strayFetches === 0);
  } finally {
    globalThis.fetch = origFetch;
  }

  // -14 fix round 1: Vercel rewrite `/api/xmr/:path*` -> `/api/xmr?_p=:path*` also
  // passes `:path*` as `path` in the query string alongside `_p`.
  {
    const savedFetch = globalThis.fetch;
    let echoFetchCalls = 0;
    const isRefused = (st) => st.status === 400;
    globalThis.fetch = async (url, opts) => {
      echoFetchCalls++;
      if (String(url).endsWith('/get_transaction_pool_stats')) {
        return { ok: true, status: 200, json: async () => ({ pool_stats: { txs_total: 0, bytes_total: 0 } }) };
      }
      if (String(url).endsWith('/get_transaction_pool')) {
        return { ok: true, status: 200, json: async () => ({ status: 'OK', transactions: [] }) };
      }
      const method = opts?.body ? JSON.parse(opts.body).method : '';
      if (method === 'get_info') {
        return { ok: true, status: 200, json: async () => ({ result: { nettype: 'mainnet', synchronized: true, height: 3828632, target: 120, difficulty: 450000000000, block_weight_limit: 600000 } }) };
      }
      if (method === 'get_fee_estimate') {
        return { ok: true, status: 200, json: async () => ({ result: { fees: NODE_TIERS } }) };
      }
      if (method === 'get_block_headers_range') {
        return { ok: true, status: 200, json: async () => ({ result: { headers: [{ height: 3828631, hash: 'a'.repeat(64), timestamp: 1750000000, difficulty: 450000000000, block_weight: 50000, reward: 600000000000, num_txes: 2 }] } }) };
      }
      if (method === 'get_block') {
        return { ok: true, status: 200, json: async () => ({ result: { block_header: { height: 3828631, hash: 'a'.repeat(64), timestamp: 1750000000, difficulty: 450000000000, block_weight: 50000, reward: 600000000000, num_txes: 0 }, miner_tx_hash: 'b'.repeat(64), tx_hashes: [], json: JSON.stringify({ miner_tx: { extra: [1] } }) } }) };
      }
      return { ok: true, status: 200, json: async () => ({ result: {} }) };
    };
    try {
      {
        const { res, state } = makeMockRes();
        await xmrHandler(asGiven('/api/xmr/tip'), res);
        check('xmr rewrite echo {_p:"tip", path:"tip"} passes query-key check (not a 400)',
          !isRefused(state));
      }
      {
        const { res, state } = makeMockRes();
        await xmrHandler(asGiven('/api/xmr/mempool'), res);
        check('xmr rewrite echo {_p:"mempool", path:"mempool"} passes query-key check',
          !isRefused(state));
      }
      {
        const { res, state } = makeMockRes();
        await xmrHandler(asGiven('/api/xmr/blocks?limit=100'), res);
        check('xmr rewrite echo {_p:"blocks", path:"blocks", limit:"100"} passes query-key check',
          !isRefused(state));
      }
      {
        const { res, state } = makeMockRes();
        await xmrHandler(asGiven('/api/xmr/block/3828631/txs?page=1&limit=25'), res);
        check('xmr rewrite echo {_p:"block/3828631/txs", path:"block/3828631/txs", page:"1", limit:"25"} passes query-key check',
          !isRefused(state));
      }
      {
        const beforeCalls = echoFetchCalls;
        const { res, state } = makeMockRes();
        await xmrHandler({ method: 'GET', query: { _p: 'block/3828631/txs', path: ['block', '3828631', 'txs'], page: '1', limit: '25' }, url: '/api/xmr/block/3828631/txs?page=1&limit=25&_p=block%2F3828631%2Ftxs&path=block&path=3828631&path=txs' }, res);
        check('xmr rewrite echo multi-segment array path:["block","3828631","txs"], which the platform does not write → 400 { error: "unknown address" } (0 fetches)',
          state.status === 400 && state.body?.error === 'unknown address' && echoFetchCalls === beforeCalls);
      }
      {
        const { res, state } = makeMockRes();
        await xmrHandler(asGiven('/api/xmr/network/hashrate?range=1d'), res);
        check('xmr rewrite echo {_p:"network/hashrate", path:"network/hashrate", range:"1d"} passes query-key check',
          !isRefused(state));
      }
      {
        const beforeCalls = echoFetchCalls;
        const { res, state } = makeMockRes();
        await xmrHandler(asGiven('/api/xmr/tx/not-a-txid'), res);
        check('xmr rewrite echo {_p:"tx/not-a-txid", path:"tx/not-a-txid"} reaches txid validation (400 Invalid txid)',
          state.status === 400 && state.body?.error === 'Invalid txid' && echoFetchCalls === beforeCalls);
      }
      {
        const beforeCalls = echoFetchCalls;
        const { res, state } = makeMockRes();
        await xmrHandler({ method: 'GET', query: { _p: 'tip', path: 'tip' }, url: '/api/xmr?_p=tip&path=tip' }, res);
        check('xmr rewrite echo raw-URL "/api/xmr?_p=tip&path=tip" → 400 { error: "unknown address" } (0 fetches)',
          state.status === 400 && state.body?.error === 'unknown address' && echoFetchCalls === beforeCalls);
      }
      {
        const beforeCalls = echoFetchCalls;
        const { res, state } = makeMockRes();
        await xmrHandler({ method: 'GET', query: { _p: 'tip', path: 'tip', rogue: '1' }, url: '/api/xmr?_p=tip&path=tip&rogue=1' }, res);
        check('xmr rewrite echo + rogue key → still 400 { error: "unknown parameter" } echoing no "rogue" (0 fetches)',
          state.status === 400 && state.body?.error === 'unknown parameter' &&
          !JSON.stringify(state.body).includes('rogue') && echoFetchCalls === beforeCalls);
      }
      {
        const beforeCalls = echoFetchCalls;
        const { res, state } = makeMockRes();
        await xmrHandler({ method: 'GET', query: { _p: 'mempool', path: 'mempool', page: '1' }, url: '/api/xmr?_p=mempool&path=mempool&page=1' }, res);
        check('xmr rewrite echo + disallowed per-sub-route key (?page=1 on mempool) → still 400 (0 fetches)',
          state.status === 400 && state.body?.error === 'unknown parameter' && echoFetchCalls === beforeCalls);
      }
    } finally {
      globalThis.fetch = savedFetch;
    }
  }
}

/* ── XMRIRISH-20261223-34 · looking one thing up: found, not found, or no answer; and what a coinbase pays ── */
console.log('\n— 34 /api/xmr/block, /tx and /decoys: a node said no, or nobody answered —');
{
  const HEIGHT = 3828631;
  const HASH = 'c1'.repeat(32);
  const ID = 'a7'.repeat(32);
  const OTHER = 'b8'.repeat(32);
  const ZERO = '0'.repeat(64);
  const SILENT = Symbol('no answer');
  const HANGS = Symbol('no answer until it is cut off');
  const TRICKLES = Symbol('an answer that begins and never ends');
  const RING = 4;
  const vin = [0, 1].map((i) => ({ key: { amount: 0, k_image: 'e' + i, key_offsets: [100 + i, 1, 1, 1] } }));
  const entryOf = (id, json = {}) => ({ tx_hash: id, as_hex: 'ab'.repeat(1500), in_pool: false, block_height: HEIGHT, as_json: JSON.stringify({ version: 2, vin, vout: [{ amount: 0, target: {} }, { amount: 0, target: {} }], extra: [], rct_signatures: { type: 6, txnFee: 5 }, ...json }) });
  const blockOf = (header = {}) => ({ result: { block_header: { height: HEIGHT, hash: HASH, num_txes: 1, block_weight: 5000, ...header }, miner_tx_hash: OTHER, tx_hashes: [ID], json: '{"miner_tx":{"extra":[]}}' } });
  const outsOf = (n, over = {}) => ({ status: 'OK', outs: Array.from({ length: n }, (_, k) => ({ height: HEIGHT - 10 * (k + 1), unlocked: true, ...over })) });
  const http = (status) => ({ http: status });

  /* One GET of /api/xmr/<path>. `node(i, what, body)` answers for node i, or leaves it to the usual: a
     node that has everything. `question` is what /get_outs was asked, as it was sent. The clock moves only while a node hangs, by the time it is given (`given`, a
     list; `took`, the whole). Each GET has a day of its own, so that no mark a node got in the one
     before counts, unless it is to go `on` from there. */
  let clock = Date.now();
  const get = async (path, node = () => undefined, { on = false } = {}) => {
    if (!on) {
      _resetHealth();
      clock += 86_400_000;
    }
    const asked = [];
    const given = [];
    const began = clock;
    /* A question that hangs ends when the timer that was set for it cuts it off. If that timer cuts
       nothing off, or there is none any more, nobody does: an hour. */
    let timer = null; // the last one set, until it is cleared
    const hang = async (signal) => {
      given.push(timer?.ms);
      clock += timer?.ms ?? 0;
      timer?.run();
      signal?.throwIfAborted();
      clock += 3_600_000;
      throw new Error('nobody cut it off');
    };
    const saved = { fetch: globalThis.fetch, warn: console.warn, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now };
    const usual = (what, { decode_as_json: decoded }) => ({
      get_info: { result: { nettype: 'mainnet', synchronized: true, height: HEIGHT + 1 } },
      get_block: blockOf(),
      '/get_transactions': { status: 'OK', txs: [decoded === true ? entryOf(ID) : { ...entryOf(ID), as_json: '' }] },
      '/get_outs': outsOf(2 * RING),
    })[what];
    console.warn = () => {};
    Date.now = () => clock;
    globalThis.setTimeout = (run, ms) => { const id = saved.setTimeout(run, ms); timer = { id, run, ms }; return id; };
    globalThis.clearTimeout = (id) => { if (timer?.id === id) timer = null; saved.clearTimeout(id); };
    globalThis.fetch = async (url, init) => {
      const i = REFERENCE_MAINNET.findIndex((n) => String(url).startsWith(n));
      const body = JSON.parse(init.body);
      const what = body.method ?? String(url).slice(REFERENCE_MAINNET[i].length);
      asked.push([i, what]);
      if (what === '/get_outs') out.question = init.body;
      const own = node(i, what, body);
      if (own === SILENT) throw new Error('no answer');
      if (own === HANGS) return hang(init.signal);
      if (own === TRICKLES) return { ok: true, status: 200, json: () => hang(init.signal) };
      if (own?.http) return { ok: false, status: own.http, json: async () => own.says ?? {} };
      return { ok: true, status: 200, json: async () => (own === undefined ? usual(what, body) : own) };
    };
    const out = { status: null, body: null, cache: null, asked, given, question: null };
    const res = {
      setHeader(k, v) { if (k === 'Cache-Control') out.cache = v; return res; },
      status(c) { out.status = c; return res; },
      json(b) { out.body = b; return res; },
    };
    try {
      await xmrHandler(asGiven(`/api/xmr/${path}`), res);
    } finally {
      globalThis.fetch = saved.fetch;
      globalThis.setTimeout = saved.setTimeout;
      globalThis.clearTimeout = saved.clearTimeout;
      Date.now = saved.now;
      console.warn = saved.warn;
    }
    out.took = clock - began;
    return out;
  };
  const is = (r, status, error) => r.status === status && same(r.body, { error }) && r.cache === 'no-store';
  const noNode = (r) => is(r, 503, 'Node unavailable');
  const says = (r) => `${r.status} ${JSON.stringify(r.body)?.slice(0, 80)} ${r.cache}`;

  /* What monerod says of something it does not have, and what is no such word. */
  const noBlock = (code) => ({ error: { code, message: 'no' } });
  const alwaysNo = { 'a method it does not have': noBlock(-32601), 'a busy node': noBlock(-9), 'an HTTP 500': http(500), 'an HTTP 404': http(404), 'a null': null, 'an empty answer': {} };
  const block = {
    what: 'get_block',
    broken: {
      ...alwaysNo, 'an error without a code': { error: { message: 'no' } }, 'a result without a block': { result: { status: 'OK' } },
      'a busy node, that fills in nothing': { result: { status: 'BUSY', blob: '', json: '', miner_tx_hash: '', block_header: { height: 0, hash: '', num_txes: 0, block_weight: 0 } } },
      'a block that is not OK': { result: { ...blockOf().result, status: 'PAYMENT REQUIRED' } },
      'a block without its hash': blockOf({ hash: undefined }), 'a block without its height': blockOf({ height: undefined }), 'a block below zero': blockOf({ height: -1 }),
      'a block whose height is text': blockOf({ height: String(HEIGHT) }),
    },
  };
  const byHeight = { ...block, no: noBlock(-2), notFound: 'Block not found', cache: 'no-store', broken: { ...block.broken, 'the error for a hash': noBlock(-5) } };
  const byHash = { ...block, no: noBlock(-5), notFound: 'Block not found', cache: 'no-store', broken: { ...block.broken, 'the error for a height': noBlock(-2) } };
  const txLookup = {
    what: '/get_transactions',
    no: { status: 'OK', missed_tx: [ID] },
    broken: {
      'an HTTP 500': http(500), 'an HTTP 404': http(404), 'a null': null, 'an empty answer': {}, 'a busy node': { status: 'BUSY' },
      'an OK and nothing else': { status: 'OK' }, 'a list that is no OK': { status: 'Failed', txs: [] }, 'a list without a status': { txs: [] },
      'a list of what cannot be read': { status: 'OK', txs: [{}] }, 'another id that is missed': { status: 'OK', missed_tx: [OTHER] }, 'a list that is none': { status: 'OK', txs: 'none', missed_tx: [ID] },
    },
  };
  const lookups = {
    [`block/${HEIGHT}`]: byHeight,
    [`block/${HASH}`]: byHash,
    [`block/${HEIGHT}/txs`]: byHeight,
    [`tx/${ID}`]: { ...txLookup, notFound: 'Transaction not found', cache: 's-maxage=5, stale-while-revalidate=15' },
    [`decoys/${ID}`]: { ...txLookup, notFound: 'tx not found', cache: 's-maxage=60, stale-while-revalidate=300' },
  };
  for (const [path, { what, no, notFound, cache, broken }] of Object.entries(lookups)) {
    const name = path.replace(ID, '<id>').replace(HASH, '<hash>');
    const on = (answer) => get(path, (i, w) => (w === what ? answer(i) : undefined));
    const one = await on((i) => (i === 3 ? no : SILENT));
    check(`34a ${name}: one node says no, the others are silent → 404 (${says(one)})`, is(one, 404, notFound));
    const silent = await on(() => SILENT);
    check(`34b ${name}: all are silent → 503, not cached (${says(silent)})`, noNode(silent));
    check(`34c ${name}: and each of the six was asked once, in order`, same(silent.asked, [0, 1, 2, 3, 4, 5].map((i) => [i, what])));
    const late = await on((i) => (i < 4 ? no : undefined));
    check(`34d ${name}: a node that has it after four said no → 200, cached as ever (${late.status} ${late.cache})`, late.status === 200 && late.cache === cache && late.asked.filter(([, w]) => w === what).length === 5);
    const afterNo = [];
    for (const [label, sent] of Object.entries(broken)) {
      const answer = sent?.http ? { ...sent, says: no } : sent; // what an HTTP error says beside it does not count
      const r = await on(() => answer);
      check(`34e ${name}: ${label} is no "no" → 503 (${says(r)})`, noNode(r));
      afterNo.push(await on((i) => (i === 0 ? no : answer)));
      const first = await on((i) => (i === 0 ? answer : undefined));
      check(`34e ${name}: and after ${label} the next node is asked → 200 (${first.status})`, first.status === 200 && same(first.asked.filter(([, w]) => w === what).map(([i]) => i), [0, 1]));
    }
    check(`34e ${name}: and none of these takes back the "no" of the node before → 404 (${afterNo.map((r) => r.status)})`, afterNo.every((r) => is(r, 404, notFound)));
    for (const [label, how] of [['that hangs', HANGS], ['whose answer never ends', TRICKLES]]) {
      const r = await on(() => how);
      check(`34t ${name}: a node ${label} is given 6 s, and all of them together 12 → 503 (${r.given}, ${r.took} ms)`, noNode(r) && same(r.given, [6000, 6000]) && r.took === 12_000);
    }
    const noThenHangs = await on((i) => (i === 0 ? no : HANGS));
    check(`34t ${name}: the first says no and the others hang: 404 after 12 s (${says(noThenHangs)}, ${noThenHangs.took} ms)`, is(noThenHangs, 404, notFound) && noThenHangs.took === 12_000);
  }

  /* Another one than the one that was asked for. */
  for (const suffix of ['', '/txs']) {
    const zero = await get(`block/${ZERO}${suffix}`, (_, what) => (what === 'get_block' ? blockOf({ height: 0, hash: 'd2'.repeat(32) }) : undefined));
    check(`34f block/<zero hash>${suffix}: the node sends block 0 → 404 (${says(zero)})`, is(zero, 404, 'Block not found') && zero.asked.length === 1);
    const wrongHeight = await get(`block/${HEIGHT}${suffix}`, () => blockOf({ height: HEIGHT + 1 }));
    const wrongHash = await get(`block/${HASH}${suffix}`, () => blockOf({ hash: OTHER }));
    check(`34g block/<ref>${suffix}: a node that sends another block → 404 (${says(wrongHeight)} · ${says(wrongHash)})`, is(wrongHeight, 404, 'Block not found') && is(wrongHash, 404, 'Block not found'));
    for (const ref of ['nonsense', '', '1e3', '0x10', '-5']) {
      const none = await get(`block/${ref}${suffix}`);
      check(`34h block/${ref || '<nothing>'}${suffix}: 404, and no node is asked`, is(none, 404, 'Block not found') && none.asked.length === 0);
    }
  }
  const capitals = await get(`block/${HASH.toUpperCase()}`);
  check('34i a block hash in capitals is the same hash', capitals.status === 200 && capitals.body.hash === HASH);
  for (const [path, notFound] of [['tx', 'Transaction not found'], ['decoys', 'tx not found']]) {
    const upper = (answer) => get(`${path}/${ID.toUpperCase()}`, (_, what) => (what === '/get_transactions' ? answer : undefined));
    const lower = await upper({ status: 'OK', txs: [entryOf(ID)] });
    const typed = await upper({ status: 'OK', txs: [entryOf(ID.toUpperCase())] });
    check(`34i ${path}/<id in capitals>: the same transaction, whether the node sends its id in small letters or as it was typed`, lower.status === 200 && typed.status === 200);
    const without = await upper({ status: 'OK', missed_tx: [ID] });
    check(`34i ${path}/<id in capitals>: and missed is missed (${says(without)})`, is(without, 404, notFound));
  }
  for (const [path, notFound] of [[`tx/${ID}`, 'Transaction not found'], [`decoys/${ID}`, 'tx not found']]) {
    const stranger = await get(path, (_, what) => (what === '/get_transactions' ? { status: 'OK', txs: [entryOf(OTHER)] } : undefined));
    check(`34j ${path.replace(ID, '<id>')}: a node that sends another transaction → 404 (${says(stranger)})`, is(stranger, 404, notFound));
  }
  const second = await get(`tx/${ID}`, () => ({ status: 'OK', txs: [{ ...entryOf(OTHER), block_height: 1 }, entryOf(ID)] }));
  check('34k tx/<id>: of two transactions the one that was asked for is read', second.status === 200 && second.body.block_height === HEIGHT);

  /* Whom the next one is asked of. */
  const order = (r) => r.asked.map(([i]) => i);
  await get(`tx/${ID}`, (i) => (i === 0 ? http(404) : undefined));
  const other = await get(`block/${HEIGHT}`, undefined, { on: true });
  const without = await get(`tx/${ID}`, () => txLookup.no, { on: true });
  const cleared = await get(`tx/${ID}`, () => txLookup.no, { on: true });
  check(`34u tx/<id>: a node that does not have the method is asked last (${order(without)}), for a block first as ever (${order(other)})`, same(order(without), [1, 2, 3, 4, 5, 0]) && same(order(other), [0]));
  check(`34u tx/<id>: and first again once it has answered (${order(cleared)})`, same(order(cleared), [0, 1, 2, 3, 4, 5]));
  await get(`tx/${ID}`, (i) => (i === 0 ? {} : undefined));
  const misshapen = await get(`tx/${ID}`, () => txLookup.no, { on: true });
  check(`34u tx/<id>: one that sent something else is asked last (${order(misshapen)})`, same(order(misshapen), [1, 2, 3, 4, 5, 0]));
  await get(`tx/${ID}`, (i) => (i === 0 ? SILENT : undefined));
  const down = await get(`tx/${ID}`, () => txLookup.no, { on: true });
  const again = await get(`tx/${ID}`, () => txLookup.no, { on: true });
  check(`34u tx/<id>: so is one that was silent, until it answers, if only with a no (${order(down)} · ${order(again)})`, same(order(down), [1, 2, 3, 4, 5, 0]) && same(order(again), [0, 1, 2, 3, 4, 5]));

  /* Ring ages: all of them, or none. */
  const decoys = (outs, more = () => undefined) => get(`decoys/${ID}`, (i, what) => (what === '/get_outs' ? outs : more(i, what)));
  const whole = await decoys(outsOf(2 * RING));
  check(`34l decoys/<id>: every member has its age (${whole.status} ${whole.cache})`, whole.status === 200 && whole.cache === 's-maxage=60, stale-while-revalidate=300' &&
    same(whole.body.inputs.map((x) => x.ring.map((m) => m.age_blocks)), [[10, 20, 30, 40], [50, 60, 70, 80]]) && same(whole.body.inputs[1].ring[0], { ringIdx: 0, block_height: HEIGHT - 50, age_blocks: 50, unlocked: true }));
  const partOuts = { 'no answer': SILENT, 'an HTTP 500': { ...http(500), says: outsOf(2 * RING) }, 'no outputs': { status: 'OK' }, 'one output too few': outsOf(2 * RING - 1), 'one too many': outsOf(2 * RING + 1), 'outputs without a height': outsOf(2 * RING, { height: null }), 'outputs below zero': outsOf(2 * RING, { height: -1 }), 'an output that is none': { status: 'OK', outs: [...outsOf(2 * RING - 1).outs, null] } };
  for (const [label, outs] of Object.entries(partOuts)) {
    const r = await decoys(outs);
    check(`34m decoys/<id>: ${label} to /get_outs → 503, not cached (${says(r)})`, noNode(r));
  }
  for (const [label, how] of [['that hangs', HANGS], ['whose answer never ends', TRICKLES]]) {
    const r = await decoys(how);
    check(`34m decoys/<id>: for /get_outs a node ${label} is given 8 s, and all of them together 12 → 503 (${r.given}, ${r.took} ms)`, noNode(r) && same(r.given, [8000, 4000]) && r.took === 12_000);
  }
  const noTip = await decoys(outsOf(2 * RING), (_, what) => (what === 'get_info' ? SILENT : undefined));
  check(`34n decoys/<id>: without a height that two nodes give there is no age → 503 (${says(noTip)})`, noNode(noTip));

  /* An output is counted among those of its own amount. `spends`: a transaction with one input for each
     of `amounts`, two members in each. `ring`: its ages, where a node has an output at `height(o)`. */
  const spends = (amounts, more = {}) => entryOf(ID, { vin: amounts.map((amount, i) => ({ key: { amount, k_image: 'e' + i, key_offsets: [100 + i, 1] } })), ...more });
  const ring = (entry, height = () => HEIGHT - 10) => get(`decoys/${ID}`, (_, what, { outputs }) => ({
    '/get_transactions': { status: 'OK', txs: [entry] },
    '/get_outs': { status: 'OK', outs: outputs?.map((o) => ({ height: height(o), unlocked: true })) },
  })[what]);
  const questions = (r) => r.question && JSON.parse(r.question).outputs.map((o) => [o.amount, o.index]);
  const OLD = 20_000_000_000;
  const mixed = await ring(spends([OLD, 0]), (o) => (o.amount === OLD ? 1_000_000 : 2_000_000) + o.index);
  check(`34v decoys/<id>: with an old amount in one input and 0 in the other, each member is asked for within its own input's (${JSON.stringify(questions(mixed))})`,
    same(questions(mixed), [[OLD, 100], [OLD, 101], [0, 101], [0, 102]]) &&
    same(mixed.body.inputs?.map((x) => x.ring.map((m) => m.block_height)), [[1_000_100, 1_000_101], [2_000_101, 2_000_102]]));
  const amountOf = (digits) => { const entry = spends([1]); return { ...entry, as_json: entry.as_json.replace('"amount":1,', `"amount":${digits},`) }; };
  const [huge, changed] = [await ring(amountOf('10000000000000000000')), await ring(amountOf('9007199254740993'))];
  check(`34v decoys/<id>: an amount past 2^53 is asked for as the chain has it (${huge.question?.slice(0, 60)}), one that would come out changed is no answer (${says(changed)})`,
    huge.status === 200 && huge.question.startsWith('{"outputs":[{"amount":10000000000000000000,"index":100},') && noNode(changed) && changed.question === null);
  const parsed = (amount) => { const entry = spends([amount]); return { ...entry, as_json: JSON.parse(entry.as_json) }; };
  const [small, long, power] = [await ring(parsed(OLD)), await ring(parsed(2 ** 53)), await ring(amountOf('1e19'))];
  check(`34v decoys/<id>: of an amount that comes as a number nobody can tell past 2^53 whether it was changed: it is no answer (${JSON.stringify(questions(small))} · ${says(long)} · ${says(power)})`,
    small.status === 200 && same(questions(small), [[OLD, 100], [OLD, 101]]) && [long, power].every((r) => noNode(r) && r.question === null));
  for (const [label, amount] of [['not there', undefined], ['a null', null], ['a word', 'much'], ['below zero', -1], ['not whole', 0.5]]) {
    const [two, one] = [await ring(spends([amount])), await ring(spends([amount], { version: 1 }))];
    check(`34w decoys/<id>: an amount that is ${label} counts as 0 in version 2 and is no answer in version 1 (${JSON.stringify(questions(two))} · ${says(one)})`,
      two.status === 200 && same(questions(two), [[0, 100], [0, 101]]) && noNode(one) && one.question === null);
  }

  /* What a ring is drawn from is older than the transaction. The last member of these is at `at`. */
  const MINED = HEIGHT - 1000;
  const mined = { block_height: MINED };
  const pending = { in_pool: true, block_height: undefined };
  for (const [label, own, at, good] of [
    ['mined, with a member from the block before its own', mined, MINED - 1, true],
    ['mined, with a member from its own block', mined, MINED, false],
    ['mined, with a member from a later block', mined, HEIGHT - 1, false],
    ['pending, with a member from the block before the newest', pending, HEIGHT - 1, true],
    ['pending, with a member from the newest block', pending, HEIGHT, false],
    ['mined above the newest block that is known, with a member from there', { block_height: HEIGHT + 2 }, HEIGHT + 1, false],
    ['mined, nobody says where', { block_height: undefined }, MINED - 1, false],
  ]) {
    const r = await ring({ ...spends([0, 0]), ...own }, (o) => (o.index === 102 ? at : 1000));
    check(`34x decoys/<id>: ${label} → ${good ? 'its age' : '503, not cached'} (${says(r)})`,
      good ? r.status === 200 && r.body.inputs[1].ring[1].age_blocks === HEIGHT - at : noNode(r));
  }

  /* Of a transaction that spends RingCT outputs alone, to the byte what it was before 34v. */
  const outputs = [100, 101, 102, 103, 101, 102, 103, 104].map((i) => `{"amount":0,"index":${i}}`);
  const rings = [0, 4].map((from, i) => `{"inputIdx":${i},"ring":[${[1, 2, 3, 4].map((k) => `{"ringIdx":${k - 1},"block_height":${HEIGHT - 10 * (from + k)},"age_blocks":${10 * (from + k)},"unlocked":true}`)}]}`);
  check('34y decoys/<id>: with RingCT inputs alone the question and the answer are what they were, byte for byte',
    whole.question === `{"outputs":[${outputs}],"get_txid":false}` &&
    JSON.stringify(whole.body) === `{"txid":"${ID}","tip_height":${HEIGHT},"inputs":[${rings}],"truncated_inputs":false}`);

  /* What a coinbase pays. */
  const pays = (amounts, more = {}) => parseTransaction(entryOf(ID, { vin: [{ gen: { height: HEIGHT } }], vout: amounts.map((amount) => ({ amount, target: {} })), rct_signatures: { type: 0 }, ...more }), ID);
  const three = pays([350_000_000_000, 7, 250_000_000_000]);
  check('34o coinbase_outputs: one entry for each output, in their order, and miner_reward is their sum',
    same(three.coinbase_outputs, [350_000_000_000, 7, 250_000_000_000]) && three.miner_reward === 600_000_000_007 && three.outputs.length === 3);
  const p2pool = pays(Array.from({ length: 740 }, (_, i) => 800_000_000 + i));
  check('34p coinbase_outputs: all 740 of a P2Pool block', p2pool.coinbase_outputs?.length === 740 && p2pool.coinbase_outputs.reduce((a, b) => a + b, 0) === p2pool.miner_reward);
  for (const [label, amount] of [['too big to hold exactly', 2 ** 53], ['not whole', 0.5], ['below zero', -1], ['a string', '7'], ['not there', undefined]]) {
    check(`34q coinbase_outputs: one that is ${label} makes it null as a whole`, pays([5, amount, 6]).coinbase_outputs === null);
  }
  const ordinary = parseTransaction(entryOf(ID), ID);
  check('34r coinbase_outputs: null for a transaction that is no coinbase', ordinary.coinbase_outputs === null && ordinary.miner_reward === null && ordinary.is_coinbase === false);
  const overHttp = await get(`tx/${ID}`, () => ({ status: 'OK', txs: [entryOf(ID, { vin: [{ gen: { height: HEIGHT } }], vout: [{ amount: 9, target: {} }, { amount: 0, target: {} }, { amount: 8, target: {} }] })] }));
  check('34s /api/xmr/tx/<id> gives them, one of nothing too, and no key of the answer is named amount', same(overHttp.body?.coinbase_outputs, [9, 0, 8]) && !/"amount"/.test(JSON.stringify(overHttp.body)));
  _resetHealth();
}

if (failed > 0) {
  console.log(`\n${failed} check(s) FAILED`);
  process.exit(1);
}
console.log('\nAll checks passed ✅');
