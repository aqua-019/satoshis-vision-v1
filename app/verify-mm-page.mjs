/* verify-mm-page.mjs — the world and the page helpers that the browser gates of the
   MoneroMempool page share: verify-mm, verify-mm-list, verify-mm-insp, verify-mm-cells and
   verify-mm-pics.
   Not a gate: it asserts nothing, and nothing runs it.

   Every /api/* answer is a fixture built here, and every figure a gate expects
   is worked out from the same numbers. All ids, hashes, keys, addresses and pools are
   made up. */

import { AsyncLocalStorage } from 'node:async_hooks';
import { availableParallelism } from 'node:os';
import { BASE, launchChromium, makeReporter } from './verify-lib.mjs';

export const ORIGIN = new URL(BASE).origin;

/* ── the fixture world ─────────────────────────────────────────────────── */

export const H = 3_700_123;          // the newest height at load
export const SP = 123;               // block spacing in the fixture: the mean is 2:03, not the 2:00 target
export const T0 = 1_800_000_000;     // the pinned clock at load, unix s
export const id = (n) => n.toString(16).padStart(8, '0').repeat(8);
export const hex = (c) => c.repeat(64);
export const tsOf = (h) => T0 - 41 - (H - h) * SP;                     // the tip is 41 s old at T0
export const txsOf = (h) => (h > H ? 5 : 3 + (H - h));
export const wOf = (h) => (h > H ? 30_000 : 9_000 + (H - h) * 800);
export const MISSING = H - 2;                                           // no fee row, no record row
export const MINED_IDS = [id(1), id(2), id(3), id(101), 'ab'.repeat(32)]; // what block H+1 mines: 3 projected, 1 pulled, 1 unseen

export const QROWS = [
  ...Array.from({ length: 6 }, (_, i) => ({ n: i + 1, block: 1, w: 40_000 + i * 1000, rate: 900_000 - i * 50_000, tier: i < 2 ? 'fastest' : 'fast', seen: -300 + i })),
  ...Array.from({ length: 4 }, (_, i) => ({ n: 101 + i, block: 2, w: 30_000, rate: 200_000 - i * 10_000, tier: 'normal', seen: -200 })),
  ...Array.from({ length: 2 }, (_, i) => ({ n: 201 + i, block: null, w: 20_000, rate: 30_000, tier: 'slow', seen: -100 })),
];
export const TIERS = [20_000, 80_000, 320_000, 4_000_000];
/** The queue's own tiers: each rate and the block it lands in. All four in the next block is the ordinary case. */
export const tiersAt = (...blocks) => ['slow', 'normal', 'fast', 'fastest'].map((tier, i) => ({ tier, rate: TIERS[i], weight_ahead: 0, block: blocks[i] }));

export function mkQueue(w) {
  if (w.queue === 'unlisted') return { pool_list: 'unavailable', pool_complete: null, model: null, txs_total: null, txs_listed: 0, truncated: false, excluded_double_spend: 0, excluded_incomplete: 0, txs: [], blocks: null, beyond: null, tiers: null };
  if (w.queue === 'malformed') return { pool_list: 'ok' };
  const txs = (w.rows ?? QROWS).map((t) => ({ txid: id(t.n), weight: t.w, fee: t.rate * t.w, fee_rate: t.rate, fee_tier: t.tier, inputs: t.io?.[0] ?? 2, outputs: t.io?.[1] ?? 2, seen: t.seen === null ? null : T0 + t.seen, block: t.block, ...t.wire }));
  const at = (k) => txs.filter((t) => t.block === k);
  const sum = (a, f) => a.reduce((s, t) => s + t[f], 0);
  const blocks = Array.from({ length: 8 }, (_, i) => {
    const b = at(i + 1);
    const r = b.map((t) => t.fee_rate).sort((x, y) => x - y);
    return { index: i + 1, tx_count: b.length, weight: sum(b, 'weight'), fees: sum(b, 'fee'), fee_rate_floor: r.length ? r[0] : null, fee_rate_median: r.length ? r[Math.floor(r.length / 2)] : null, fill_pct: Math.round(sum(b, 'weight') / 3000), over_median: false, penalty: 0 };
  });
  return {
    pool_list: 'ok', receive_time_source: 'node', pool_complete: w.complete === undefined ? true : w.complete,
    model: w.queue === 'nomodel' ? null : { rule: 'fee-rate order, each block filled to the median weight', source_ref: 'tx_pool.cpp', median_weight: w.median ?? 300_000, max_weight: (w.median ?? 300_000) * 2, base_reward: 600_000_000_000, ref_weight: 3_000, weight_source: 'get_info', tiebreak: 'receive_time', assumptions: ['every listed transaction is relayed to the miner', 'no miner pays the penalty to exceed the median'] },
    txs_total: txs.length + (w.unlisted ?? 0), txs_listed: txs.length, truncated: Boolean(w.unlisted), excluded_double_spend: 0, excluded_incomplete: 0,
    txs, ...(w.queue === 'nomodel' ? { blocks: null, beyond: null } : { blocks }), ...(w.queue === 'nomodel' ? {} : { beyond: { tx_count: at(null).length + (w.unlisted ?? 0), weight: sum(at(null), 'weight') } }),
    tiers: w.queue === 'nomodel' ? null : w.tiers === undefined ? tiersAt(1, 1, 1, 1) : w.tiers,
    ...(w.tip ? { tip_height: w.tip } : {}), ...w.answer,
  };
}
/** Each block's own hash. */
export const hashOf = (h) => `b10c${h.toString(16).padStart(12, '0')}`.repeat(4);
/** `long`: how many. The page asks for a hundred, and most gates need no more than the ribbon's. */
export const mkBlocks = (w) => Array.from({ length: w.long ?? 12 }, (_, i) => {
  const h = w.head - i;
  return { height: h, hash: hashOf(h), tx_count: txsOf(h), block_weight: wOf(h), reward: 0.6e12, difficulty: 7.7e11, timestamp: tsOf(h), pool_name: 'P2Pool', ...w.over?.[h] };
});
export const mkNetwork = (w) => ({
  height: w.head + 1, difficulty: 7.7e11, hashrate_ghs: 6.42, tx_pool_size: 12, tx_count_total: 61_236_904,
  block_weight_limit: 600_000, block_weight_median: 300_000, target_seconds: 120, top_block_hash: hex('b'),
  alt_blocks_count: 0, version: '0.18.3.4', major_version: 16, fee_tiers: TIERS, randomx_seed_hash: hex('c'),
  database_size: 284_500_000_000, synchronized: true, nettype: 'mainnet', adjusted_time: T0, ...w.network,
});
export const mkMempool = () => ({
  recent_txs: QROWS.map((t) => ({ txid: id(t.n), blob_size: 1500, fee: t.rate * t.w, fee_rate: t.rate, receive_time: T0 - 60, ring_size: 16, input_count: 2, output_count: 2 })),
  fee_histogram: [{ tx_count: QROWS.length, bytes: 18_000 }],
});
export const BLOCK_FIELDS = ['height', 'timestamp', 'seen', 'weight', 'txs', 'reward', 'difficulty', 'payouts', 'projected', 'matched', 'left_out', 'pulled', 'unseen', 'age'];
export const FEE_FIELDS = ['height', 'txs', 'fees', 'bytes', 'n0', 'n1', 'n2', 'n3', 'b0', 'b1', 'b2', 'b3', 'rate_min', 'rate_median', 'rate_max', 'r0', 'r1', 'r2', 'r3'];
export const heights = (w, n) => Array.from({ length: n }, (_, i) => w.head - i).filter((h) => h !== MISSING);
export const NULL6 = [null, null, null, null, null, null];
/** A block's payouts: as many as `attr` says of it, so that the two feeds agree, or as `paid` does. A block that pays more than two has the page read what it paid. */
const paidOut = (w, h) => (Array.isArray(w.attr) ? w.attr.find((x) => x[0] === h)?.[2] : undefined) ?? w.paid?.[h] ?? 1;
export const mkRecord = (w) => ({
  source: 'blockrecord', status: w.record === 'out' ? 'unavailable' : 'live', updatedAt: w.t, rule: 'r', fields: BLOCK_FIELDS, day: null, days: null,
  // `sp`: another spacing than the ribbon's, for the mean that is taken from here
  rows: w.record === 'out' ? [] : w.record ?? heights(w, 45).map((h) => [h, T0 - 41 - (H - h) * (w.sp ?? SP), T0 - 36 - (H - h) * (w.sp ?? SP), wOf(h), txsOf(h), 6e11, 7.7e11, paidOut(w, h),
    ...(h === H - 1 ? [12, 10, 2, 1, 3, 40] : h === H + 1 ? [6, 1, 5, 0, 0, 30] : NULL6)]),
});
export const feeRowOf = (h) => {
  const t = txsOf(h);
  return [h, t, t * 300_000_000, t * 1500, t - 3, 1, 1, 1, 0, 0, 0, 0, 1, 20_000 + (H - h) * 1000, 9e9, 0, 0, 0, 0];
};
/** `out`: an answer that is not live, so the page has no fee rows at all. */
export const mkFees = (w) => ({ source: 'blockfees', status: w.fees === 'out' ? 'unavailable' : 'live', updatedAt: w.t, rule: 'r', fields: FEE_FIELDS, rows: w.fees === 'out' ? [] : (w.fees ?? heights(w, 40).map(feeRowOf)) });

/* the two feeds of MM-5. A sample's height is the number of blocks, one more than the newest one's */
export const POOL_FIELDS = ['t', 'height', 'b0', 'b1', 'b2', 'b3', 'n0', 'n1', 'n2', 'n3', 'r0', 'r1', 'r2', 'r3'];
/** The pool in the minute from `t` on, slow to fastest: bytes and transactions, worked out from the time. */
export const minuteOf = (t) => {
  const k = Math.round(t / 60), c = (a, m) => (k * a) % m;
  const bytes = [40_000 + 1500 * c(7, 23), 30_000 + 1300 * c(11, 31), 25_000 + 1100 * c(5, 17), 5_000 + 700 * c(3, 11)];
  return { bytes, txs: bytes.map((b) => Math.round(b / 2_100)) };
};
export const newestAt = (t) => H - Math.ceil((T0 - 41 - t) / SP);
export const poolRow = (t, { bytes, txs } = minuteOf(t)) => [t, newestAt(t) + 1, ...bytes, ...txs, 0, 0, 0, 0];
/** Six hours of minutes. The newest is 20 s old at load. */
export const MINUTES = Array.from({ length: 360 }, (_, i) => T0 - 20 - (359 - i) * 60);
/** Since when the recorder has listed what is pending: `{ since, rows: [[id, t], …] }`, as the feed says it. */
export const firstOf = ({ since, rows }) => ({ since, fields: ['id16', 't'], rows: rows.map(([x, t]) => [x.slice(0, 16), t]).sort((a, b) => a[1] - b[1]) });
/** `minutes`: other rows, or `out` for an answer that is not live. `first`: what `firstOf` gives, or anything else that is to stand in its place. */
export const mkPool = (w) => ({ source: 'poolrecord', status: w.minutes === 'out' ? 'unavailable' : 'live', res: '1m', updatedAt: null, rule: 'r', fields: POOL_FIELDS, samples: w.minutes === 'out' ? [] : (w.minutes ?? MINUTES.map((t) => poolRow(t))), first: w.first ?? null });

const along = (points, x) => {
  const i = Math.max(1, points.findIndex((q) => q[0] >= x)), [a, b] = [points[i - 1], points[i]];
  return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
};
/** When a block came, and what the network hashed then, by its height: the known days, and rates made up between them. */
const DAYS = [[0, 1_397_818_193], [1_009_827, 1_458_748_658], [1_546_000, 1_522_972_800], [1_978_433, 1_575_072_000], [H, T0 - 41], [H + 1e6, T0 + 1.2e8]];
const RATES = [[0, 5.2], [60_000, 7.2], [1_009_827, 7.4], [1_545_999, 9], [1_546_000, 8.6], [1_978_432, 8.5], [1_978_433, 8.9], [H + 1e6, 9.9]];
export const targetOf = (h) => (h < 1_009_827 ? 60 : 120);
export const seedRow = (h) => [h, Math.round(along(DAYS, h)), Math.round(10 ** along(RATES, h) * targetOf(h))];
export const SEED = Array.from({ length: Math.floor(H / 15_000) + 1 }, (_, i) => seedRow(i * 15_000));
/** 48 hours, the newest 600 s old at load: what the difficulty says is 6.42 GH/s and a little more or less, and each hour measured some of its own. */
export const HOURS = Array.from({ length: 48 }, (_, i) => {
  const t = T0 - 600 - (47 - i) * 3_600, difficulty = 7.7e11 + ((i * 7) % 11) * 4e9, nb = 24 + ((i * 5) % 13);
  return [t, newestAt(t) + 1, difficulty, 3_600, nb, nb * difficulty];
});
export const DAILY = [3, 2, 1].map((n) => [T0 - 600 - n * 86_400, newestAt(T0 - 600 - n * 86_400) + 1, 7.6e11]);
/** `past`: what is otherwise in it, or `out` for an answer that is not live. */
export const mkChain = (w) => ({
  source: 'chainrecord', status: w.past === 'out' ? 'unavailable' : 'live', updatedAt: null, target: 120, rule: 'r',
  hourly: { fields: ['t', 'height', 'difficulty', 'dt', 'nb', 'sd'], samples: w.past?.hours ?? HOURS },
  daily: { fields: ['t', 'height', 'difficulty'], samples: w.past?.days ?? DAILY },
  seed: { step: 15_000, complete: w.past?.complete ?? true, fields: ['height', 'timestamp', 'difficulty'], points: w.past?.seed ?? SEED },
});
export const PRICE = { monero: { usd: 321.45, usd_24h_change: 1.23 }, bitcoin: { usd: 97_000, usd_24h_change: -0.4 } };

/** A block and a mined transaction, as their routes answer: a node does not name a mined one's block by hash. The block's own transaction has the id `cb…`, by height. */
export const coinbaseOf = (h) => `cb${h.toString(16).padStart(14, '0')}`.repeat(4);
export const blockOf = (h, ids = MINED_IDS, list = true) => ({
  height: h, hash: hashOf(h), prev_hash: hashOf(h - 1), tx_count: ids.length, block_weight: wOf(h), timestamp: tsOf(h), reward: 6e11 + ids.length * 300_000_000, difficulty: 7.7e11,
  miner_tx_hash: coinbaseOf(h), pool_name: 'Solo/Unknown', pool_type: 'solo', ...(list ? { tx_hashes: ids } : {}),
});
/** A made-up key: `n` picks it. */
export const keyOf = (n) => (0xe0000000 + n).toString(16).repeat(8);
export const insOf = (n) => Array.from({ length: n }, (_, i) => ({ key_image: keyOf(16 + i), ring_member_count: 16, key_offsets: Array.from({ length: 16 }, (_, k) => 90_000_000 + k) }));
export const outsOf = (n) => Array.from({ length: n }, (_, i) => ({ stealth_key: keyOf(256 + i), view_tag: (0xa0 + i).toString(16) }));
export const txIn = (txid, h, over = {}) => ({
  txid, status: 'confirmed', confirmed: true, in_pool: false, is_coinbase: false, block_height: h, block_hash: null, block_timestamp: tsOf(h), confirmations: null, receive_time: null,
  blob_size: 2_348, fee: 46_960_000, fee_rate: 20_000, rct_type: 6, unlock_time: 0, input_count: 2, output_count: 2, inputs: insOf(2), outputs: outsOf(2), extra_hex: `01${keyOf(1)}`, ...over,
});
/** One that the node has in its pool. */
export const poolTx = (n, over = {}) => txIn(id(n), H, { status: 'pending', confirmed: false, in_pool: true, block_height: null, block_hash: null, block_timestamp: null, receive_time: T0 - 280, ...over });
/** What a pool paid out: `n` amounts, piconero, no two alike, a few big ones and many small. */
export const amountsOf = (n) => Array.from({ length: n }, (_, i) => Math.round(3e10 / (1 + ((i * 389) % n) / 6) ** 1.6) + 300_000 + i);
/** A block's own transaction with `n` payouts. As a pool's do, its extra begins with a merge mining tag, and the public key comes after it. */
export const coinbaseIn = (h, n = 1) => txIn(coinbaseOf(h), h, { is_coinbase: true, gen_height: h, fee: 0, fee_rate: 0, rct_type: 0, unlock_time: h + 60, input_count: 0, inputs: [], output_count: n, outputs: outsOf(n), blob_size: 60 + n * 38, extra_hex: `032100${keyOf(2)}01${keyOf(1)}020400000000` });

/** Where the members of a transaction's rings come from: `rings` holds their heights, by input. */
export const decoysOf = (txid, rings, cut = false) => ({ txid, tip_height: H + 1, inputs: rings.map((ring, inputIdx) => ({ inputIdx, ring: ring.map((block_height, ringIdx) => ({ ringIdx, block_height, age_blocks: H + 1 - block_height, unlocked: true })) })), truncated_inputs: cut });
/** Sixteen heights, no two alike, from a thousand blocks back on. */
export const ringOf = (i = 0) => Array.from({ length: 16 }, (_, k) => H - 1_000 - i * 37 - k ** 3 * 311);
/** What the transactions of a block weigh, `rows` by the block's own list: `[weight, rate, inputs, outputs]`. The miner's own has what is left. `locks`: `[index in rows, unlock_time]` for each that has one, null where one could not be read. */
export const weightsOf = (h, rows, outputs = 1, whole = wOf(h), locks = []) => ({ height: h, hash: hashOf(h), block_weight: whole, fields: ['size', 'weight', 'fee', 'inputs', 'outputs'], rows: rows.map(([w, rate, ins = 2, outs = 2]) => [w - 30, w, w * rate, ins, outs]), miner: { size: whole - rows.reduce((s, r) => s + r[0], 0), outputs }, locks });
/** The same of `n` that weigh the same, for a test that is about something else. */
export const alike = (h, n, locks = []) => weightsOf(h, Array(n).fill([Math.floor(wOf(h) / (n + 1)), 20_000]), 1, wOf(h), locks);

/* who mined what: a pool whose view key proves its blocks, two that only list theirs, and one block that two of them list */
export const ADDRESS = `4${'A1b2C3d4E5'.repeat(9)}Fake`;
export const ATTR_FIELDS = ['height', 'pool', 'evidence', 'wallet', 'outputs', 'tags', 'nonce', 'mm', 'rv'];
export const CLAIM_FIELDS = ['height', 'hash16', 'pool', 'how', 'at'];
export const attrRow = (h, evidence = null, outputs = 1) => [h, evidence === 'viewkey' ? 'alder' : evidence === 'shape' ? 'p2pool' : null, evidence, evidence === 'viewkey' ? 0 : null, outputs, ...(evidence === 'viewkey' ? ['3.1.2', 60, 1] : evidence === 'shape' ? ['1.2.3', 4, 1] : ['1.2', 8, 0]), 1];
/** Without `how`: a block that was looked for on every list and stands on none. */
export const claimRow = (h, how = null, pool = null, hash = hashOf(h)) => [h, hash.slice(0, 16), how === 'sidechain' ? 'p2pool' : pool, how, how && T0];
/** One of the lists and observers that the claims come from. Its address is never to be shown, linked or read. */
export const sourceOf = (address) => ({ id: 'p2poolMain', kind: 'observer', name: 'P2Pool observer, main', address, lastOk: T0 - 300, listed: 20, ok: true });
/** What the feed says of each of the ribbon's blocks where a world does not say otherwise. The last but one has no row. */
const SAID = [[null], ['viewkey', 1], [null], ['viewkey', 1, 'disputed'], [null, 1, 'list', 'birch'], [null, 1, 'disputed'], [null, 1, 'list', 'cedar'], ['viewkey', 1], [null], [], ['viewkey', 1]];
export const mkAttr = (w) => {
  if (w.attr === 'out') return { source: 'blockattr', status: 'unavailable', updatedAt: w.t, rule: [], fields: ATTR_FIELDS, rows: [], registry: [], summary: null, claims: { status: 'unavailable' } };
  const said = w.attr ?? SAID.map((x, i) => [H - i, ...x]);
  return {
    source: 'blockattr', status: 'live', updatedAt: w.t, rule: ['r'], fields: ATTR_FIELDS,
    rows: said.filter((x) => x.length > 1).map(([h, evidence, outputs]) => attrRow(h, evidence, outputs)),
    registry: [{ id: 'alder', name: 'Alder', site: 'alder.example', address: ADDRESS, coinbasePayouts: false, enabled: true, source: null, checked: null, version: 1 }],
    summary: {},
    claims: {
      status: 'live', updatedAt: w.t, rule: ['r'], fields: CLAIM_FIELDS,
      rows: said.filter((x) => x.length > 1).map(([h, , , how, pool]) => claimRow(h, how, pool)),
      pools: [{ id: 'birch', name: 'Birch', site: 'birch.example' }, { id: 'cedar', name: 'Cedar', site: 'cedar.example' }, { id: 'p2pool', name: 'P2Pool', site: 'p2pool.io' }],
      sources: [sourceOf('https://observer.example/api/found_blocks?limit=20')], summary: {}, ...w.claims,
    },
    ...w.names,
  };
};

/** The evidence, the mark and the name of each of the eleven, newest first, as that default says them. */
export const WHO = [
  ['nobody', 'none', 'unattributed'], ['viewkey', 'proof', 'Alder'], ['nobody', 'none', 'unattributed'], ['viewkey', 'proof', 'Alder'], ['list', 'claim', 'Birch'], ['disputed', 'none', 'unattributed'],
  ['list', 'claim', 'Cedar'], ['viewkey', 'proof', 'Alder'], ['nobody', 'none', 'unattributed'], ['unread', null, '—'], ['viewkey', 'proof', 'Alder'],
];

export const world = (over = {}) => ({ head: H, t: T0, queue: 'ok', chain: 'ok', blockDelay: 0, blockReads: [], api: [], known: {}, asked: [], ...over });

export function handler(w) {
  const answer = async (route) => {
    const u = new URL(route.request().url());
    const p = u.pathname;
    w.api.push(p === '/api/feeds' ? `${p}?src=${u.searchParams.get('src')}` : p.replace(/\/\d+(?=\/weights$|$)/, '/<h>'));
    const json = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (p === '/api/xmr/mempool/queue') return w.queue === 'silent' ? undefined : json(mkQueue(w));
    if (p === '/api/xmr/mempool') return json(mkMempool());
    if (p === '/api/xmr/fees') return json({ tiers: TIERS });
    // a failing chain read: `null` is what the feed sees, without the console noise of a 5xx
    if (w.chain === 'down' && ['/api/xmr/tip', '/api/xmr/network', '/api/xmr/blocks'].includes(p)) return json(null);
    // `wait.chain`: a promise. Until it is kept nobody knows how far the chain is
    if (w.wait?.chain && ['/api/xmr/tip', '/api/xmr/network', '/api/xmr/blocks'].includes(p)) await w.wait.chain;
    if (p === '/api/xmr/tip') return json({ height: w.head });
    if (p === '/api/xmr/network') return json(mkNetwork(w));
    if (p === '/api/xmr/blocks') return json(mkBlocks(w));
    // one thing by its id or height. `known` says what the node has: a body, or 500; a height it does not name is a block, `cb…` that block's own transaction, any id it does not name has rings, and anything
    // else it does not name, also what a block's transactions weigh, is a 404. `asked` holds whatever was sent here, also what is neither an id nor a height
    const one = /^\/api\/xmr\/(tx|block|decoys)\/(.*)$/.exec(p);
    if (one) {
      const [, what, ref] = one, h = what === 'block' && /^\d{1,10}$/.test(ref) ? Number(ref) : null;
      w.asked.push(`${what}/${ref}`);
      if (h !== null) w.blockReads.push(h);
      const ids = w.mined?.[h] ?? MINED_IDS;
      const own = what === 'tx' ? /^cb([0-9a-f]{14})/.exec(ref) : null, by = own && parseInt(own[1], 16);
      const spent = w.known[`tx/${ref}`]?.inputs?.length ?? 2;
      const body = w.known[`${what}/${ref}`] ?? (what === 'decoys' ? decoysOf(ref, Array.from({ length: Math.min(32, spent) }, (_, i) => ringOf(i)), spent > 32) : own ? coinbaseIn(by, paidOut(w, by)) : h === null ? 404 : { ...blockOf(h, ids, !w.noList), ...w.over?.[h] });
      const send = () => (typeof body === 'number' ? route.fulfill({ status: body, contentType: 'application/json', body: '{"error":"no"}' }) : json(body)).catch(() => {});
      // `wait`: a promise for one of them, or for the pool's record. Until it is kept that one is not answered
      const until = w.wait?.[`${what}/${ref}`];
      if (until) return void until.then(send);
      return w.blockDelay ? void setTimeout(send, w.blockDelay) : send();
    }
    if (p === '/api/feeds' && u.searchParams.get('src') === 'blockrecord') return json(mkRecord(w));
    if (p === '/api/feeds' && u.searchParams.get('src') === 'blockfees') return json(mkFees(w));
    // `never`: the request stays open, as over a line that has died
    if (p === '/api/feeds' && u.searchParams.get('src') === 'blockattr') return w.attr === 'never' ? undefined : json(w.attr === 'silent' ? null : mkAttr(w));
    if (p === '/api/feeds' && u.searchParams.get('src') === 'poolrecord') {
      if (w.wait?.poolrecord) await w.wait.poolrecord;
      return w.minutes === 'never' ? undefined : json(w.minutes === 'silent' ? null : mkPool(w));
    }
    if (p === '/api/feeds' && u.searchParams.get('src') === 'chainrecord') return w.past === 'never' ? undefined : json(w.past === 'silent' ? null : mkChain(w));
    if (p === '/api/coingecko') return json(w.price === undefined ? PRICE : w.price);
    return json({});
  };
  // `hold`: a promise. Until it is kept nothing is answered, as while a page is loading
  return (route) => (w.hold ? w.hold.then(() => answer(route)) : answer(route));
}

/* ── the arithmetic the page is expected to print, from the same numbers ── */

export const fI = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const fKB = (b) => (b / 1000).toFixed(1);
export const fAge = (s) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} m` : `${Math.floor(s / 3600)} h`);
export const fClk = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/* ── the page ──────────────────────────────────────────────────────────── */

export let R, browser;
/** Where the part of a section that runs now keeps what it says, until all of them are done (`section`). */
const SAYS = new AsyncLocalStorage();
/** Once per gate, before anything else. */
export async function boot(name) {
  R = makeReporter(name);
  const { ok } = R;
  R.ok = (good, ...words) => { const said = SAYS.getStore(); if (said) said.push([good, ...words]); else ok(good, ...words); return good; };
  let engine;
  // Without 3D the ribbon has the streaks of the fee weather, as the tiers and the next block do. The storm is drawn where a page is opened with `gl`
  ({ browser, engine } = await launchChromium({ flat: true }));
  R.info(`engine: ${engine} · base ${BASE}`);
}
let drawing;
/** Another browser beside it, which has WebGL. */
const withGl = () => (drawing ??= launchChromium({ gl: true }).then((x) => x.browser));
export const LOGS = [];   // every load of the page, for §11

/** Until the page runs by its own script, which asks for the pool's list at once. The static file has every box and button before that, and a press on one is lost. */
export const running = (page) => page.waitForFunction(() => window.__rq.some(([u]) => u === '/api/xmr/mempool/queue'), null, { timeout: 15_000 });
/** `before`: what is done with the page before it is asked for. `mm: false`: another page of the site. `gl`: in a browser with WebGL. */
export async function open(w, { qs = '', width = 1440, height = 900, reduce = false, dpr = 1, mm = true, init = null, path = '/live/mempool', touch = false, before = null, gl = false } = {}) {
  const ctx = await (gl ? (await withGl()) : browser).newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const log = { qs, reqs: [], console: [], errors: [] };
  page.on('request', (r) => log.reqs.push(r.url()));
  page.on('console', (m) => log.console.push({ type: m.type(), text: m.text(), url: m.location().url }));
  page.on('pageerror', (e) => log.errors.push(String(e.message).split('\n')[0]));
  await page.addInitScript(() => {
    window.__XMR_TIER_MS__ = { fast: 500, chain: 500, record: 1000 };
    // the browser's own clock and frames, and every request of the page with its time and its cache mode
    const now = performance.now.bind(performance), f = window.fetch;
    window.__now = now;
    window.__nextFrame = window.requestAnimationFrame.bind(window);
    // what the site leaves of the window, from here to there: its header stands over the page, with its row until that has rolled up, and so does the phone's bar
    window.__clear = () => {
      const show = [...document.querySelectorAll('.n-top, .n-row')].filter((e) => e.checkVisibility({ visibilityProperty: true })), bar = document.querySelector('.n-bar').getBoundingClientRect();
      return [Math.max(...show.map((e) => e.getBoundingClientRect().bottom)), bar.height ? bar.top : innerHeight];
    };
    window.__rq = [];
    window.fetch = (...a) => { const u = new URL(a[0]?.url ?? a[0], location.href); window.__rq.push([u.pathname + u.search, now(), a[1]?.cache ?? null]); return f(...a); };
    // who takes the frames of the clock that the site shares, and how many a second each asks for
    const { add, delete: drop } = Set.prototype, seats = (window.__seats = new Map());
    Set.prototype.add = function (x) { if (x !== null && typeof x === 'object' && 'fps' in x && 'cb' in x) seats.set(x, x.fps); return add.call(this, x); };
    Set.prototype.delete = function (x) { seats.delete(x); return drop.call(this, x); };
  });
  if (init) await page.addInitScript(init);
  await page.clock.setFixedTime(w.t * 1000);
  await page.route('**/api/**', handler(w));
  if (before) await before(page);
  await page.goto(`${BASE}${path}${qs}`, { waitUntil: 'load' });
  if (mm) {
    LOGS.push(log);
    const close = ctx.close.bind(ctx);
    ctx.close = async () => { log.boot ??= await page.evaluate(() => window.__XMR_BOOT__).catch(() => null); await close(); };
    await running(page);
  }
  return { ctx, page, log };
}
export const ready = (page) => page.waitForFunction((H) => {
  const v = document.querySelector('[data-mm-fig="mempool"] [data-mm-value]');
  const f = document.querySelector(`.mm-rib [data-key="${H}"] [data-mm-k="fees"]`);
  const e = document.querySelector('[data-kind="projected"] [data-mm-k="eta"]');
  return v && v.textContent !== '—' && f && f.textContent !== '—' && e && /mean/.test(e.textContent);
}, H, { timeout: 15_000 });
export const readStrip = (page) => page.$$eval('[data-mm-fig]', (els) => els.map((e) => ({
  key: e.dataset.mmFig, src: e.dataset.src,
  value: e.querySelector('[data-mm-value]')?.textContent, sub: e.querySelector('[data-mm-sub]')?.textContent,
  note: e.querySelector('[data-mm-note]')?.textContent ?? null, chip: e.querySelector('.mm-pv')?.textContent,
})));
export const readRibbon = (page) => page.$$eval('.mm-rib > .mm-it', (els) => els.map((e) => {
  const over = e.querySelector('button');
  const o = { key: e.dataset.key, kind: e.dataset.kind, label: over?.getAttribute('aria-label') ?? null, title: e.getAttribute('title'),
    describedby: over?.getAttribute('aria-describedby') ?? null, how: e.querySelector('[data-mm-who]')?.dataset.mmWho ?? null, mark: e.querySelector('.mm-pip')?.dataset.mark ?? null, state: e.querySelector('.mm-slab')?.dataset.state ?? null,
    band: e.querySelector('[data-band]')?.dataset.band ?? null, dots: e.querySelector('canvas')?.dataset.dots ?? null,
    audit: e.querySelector('[data-mm-audit]')?.dataset.mmAudit ?? null, caption: e.querySelector('.mm-cap')?.textContent ?? null };
  for (const k of e.querySelectorAll('[data-mm-k]')) o[k.dataset.mmK] = k.textContent.trim();
  return o;
}));
export const readForecast = (page) => page.$$eval('[data-mm-fc]', (els) => els.map((e) => ({
  n: e.dataset.mmFc, floor: e.querySelector('[data-mm-k="floor"]')?.textContent, weight: e.querySelector('[data-mm-k="weight"]')?.textContent,
})));
export const chunkReqs = (log) => log.reqs.filter((u) => /\/assets\/mm-[A-Za-z0-9_-]+\.(js|css)(\?|$)/.test(u));
export const MM_TEXT = (page) => page.evaluate(() => document.querySelector('[data-mm-root]')?.innerText ?? '');

/* what verify-mm-list and verify-mm-insp both ask of a page */
export const same = (got, want, text) => R.ok(JSON.stringify(got) === JSON.stringify(want), text, `got ${JSON.stringify(got)?.slice(0, 420)}`);
/** A promise, and what keeps it. */
export const promise = () => { let keep; return [new Promise((r) => { keep = r; }), () => keep()]; };
export const text = (page, sel) => page.evaluate((s) => document.querySelector(s)?.textContent.trim().replace(/\s+/g, ' ') ?? null, sel);
/** What the element says once it says `words`, or what it says instead. */
export const told = async (page, sel, words, ms = 4000) => {
  await page.waitForFunction(([s, w]) => document.querySelector(s)?.textContent.trim().replace(/\s+/g, ' ') === w, [sel, words], { timeout: ms }).catch(() => {});
  return text(page, sel);
};
/** Until the page has worked off what it was asked for, on a slow machine too. */
export const done = (page) => page.evaluate(() => new Promise((r) => { setTimeout(() => setTimeout(r, 10), 10); }));
/** At least so long, and until it was drawn once more: by then every part has its place and its size, and what depends on them has been told. */
export const pause = async (page, ms = 0) => { await page.waitForTimeout(ms); await page.evaluate(() => new Promise((r) => { window.__nextFrame(() => window.__nextFrame(() => r())); })); };
export const reads = (w) => w.api.filter((p) => p === '/api/xmr/mempool/queue').length;
/** Until `n` whole answers have come from now on, and are drawn. */
export const answers = async (page, w, n = 2) => {
  const from = reads(w);
  for (let i = 0; i < 160 && reads(w) < from + n + 1; i++) await page.waitForTimeout(50);
  await page.waitForTimeout(120);
};
/**
 * Until the page asks for `path` again. Then every answer from before has arrived, and none is still on its way.
 * Call it when a feed was turned off and before the clock moves: a slow runner can otherwise hand the page a good
 * answer at the new time, and then nothing is old.
 */
export const again = (page, path = '/api/xmr/mempool/queue') => page.waitForRequest((r) => r.url().includes(path), { timeout: 8000 }).catch(() => {});
export const at = (page, s) => page.clock.setFixedTime((T0 + s) * 1000);
export const row = (n) => `[data-mm-row="${id(n)}"]`;
export const laneSays = (page, n, words) => told(page, `[data-mm-tracked="${n}"] [data-mm-k="state"]`, words);
export const press = (page, sel) => page.$eval(sel, (e) => e.click());
/** Pauses the fee weather by its own button: what else is on the page can only then be seen to rest. Under reduced motion it stands anyway. */
export const calm = async (page) => { if (await page.$('[data-mm-wx="on"]')) await press(page, '[data-mm-sky-stop]'); await page.waitForSelector('[data-mm-wx="stopped"], [data-mm-wx="still"]'); };
/** What is wrong with `parts` of the page: a text under 12 px or 4.5:1 or cut off, anything past the edge. And a control under 24 px, anywhere on the page. `skip`: what is not meant to be read. `streaks`: colours that are laid on the ground of the cells with the fee weather, as where two streaks cross. */
export const faults = (page, parts, skip = '.sr-only', streaks = []) => page.evaluate(([PARTS, SKIP, STREAKS]) => {
  const root = document.querySelector('[data-mm-root]'), cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = (layers) => { cv.clearRect(0, 0, 1, 1); for (const l of layers) { cv.fillStyle = l; cv.fillRect(0, 0, 1, 1); } return [...cv.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const bad = [];
  let n = 0, min = 99;
  const name = (e) => `${e.className || e.tagName}"${(e.textContent || e.placeholder || '').trim().slice(0, 18)}"`;
  const read = (e, color, size = getComputedStyle(e).fontSize) => {
    const ground = [];
    // the bar behind a rate is a gradient: counted as if it filled the cell
    for (let p = e; p; p = p === root ? null : p.parentElement) { const s = getComputedStyle(p), bar = /rgba?\([^)]*\)/.exec(s.backgroundImage)?.[0]; if (p.querySelector(':scope > .mm-sky')) ground.unshift(...STREAKS); if (bar) ground.unshift(bar); ground.unshift(s.backgroundColor); if (Number(s.opacity) < 1) bad.push(`${name(p)} see-through`); }
    const a = lum(paint([...ground, color])), b = lum(paint(ground)), c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    n++; min = Math.min(min, c);
    if (c < 4.5) bad.push(`${name(e)} ${c.toFixed(2)}:1`);
    if (parseFloat(size) < 12) bad.push(`${name(e)} ${size}`);
  };
  for (const part of document.querySelectorAll(PARTS)) for (const e of [part, ...part.querySelectorAll('*')]) {
    const r = e.getBoundingClientRect();
    if (!r.width || e.closest(SKIP)) continue;
    if (r.left < -0.5 || r.right > innerWidth + 0.5) bad.push(`${name(e)} past the edge`);
    if (e.tagName === 'INPUT') {
      const s = getComputedStyle(e, e.value ? null : '::placeholder');
      read(e, s.color, s.fontSize);
      cv.font = s.font;
      if (!e.value && cv.measureText(e.placeholder).width > e.clientWidth) bad.push(`${name(e)} cut off`);
    }
    if (e.tagName === 'OPTION' || ![...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim())) continue;
    read(e, getComputedStyle(e).color);
    const g = document.createRange();
    g.selectNodeContents(e);
    const t = g.getBoundingClientRect();
    for (let p = e; p !== part.parentElement; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible' && t.right > p.getBoundingClientRect().right + 0.5) { bad.push(`${name(e)} cut off`); break; }
  }
  for (const e of root.querySelectorAll('button, select, input, summary, [tabindex]')) {
    const { width, height } = (e.tagName === 'INPUT' ? e.parentElement : e).getBoundingClientRect();
    if (width && height < 24) bad.push(`${name(e)} ${height} px high`);
  }
  for (const e of [document.documentElement, document.querySelector('.main')]) if (e && e.scrollWidth > e.clientWidth) bad.push(`${e.className || e.tagName} scrolls sideways by ${e.scrollWidth - e.clientWidth}`);
  return { n, min, bad: [...new Set(bad)] };
}, [parts, skip, streaks]);
/** Closes the inspector where one is open, with Escape or, as on a phone, with a tap on its ×. */
export const shut = async (page, tap = false) => { if (await page.$('[data-mm-close]')) { await (tap ? page.tap('[data-mm-close]') : page.keyboard.press('Escape')); await page.waitForSelector('[data-mm-close]', { state: 'detached', timeout: 3000 }); } };

/* what is in the inspector, and what opens it */
export const slab = (h) => `.mm-rib [data-stop="${h}"]`;
export const BOX = '.mm-in input', FOUND = '[data-mm-find-open]';
/** Its rows by their key: the words of each. */
export const facts = (page) => page.$$eval('[data-mm-insp] [data-mm-i]', (es) => Object.fromEntries(es.map((e) => [e.dataset.mmI, e.textContent.trim().replace(/\s+/g, ' ')])));
export const gone = (page) => page.waitForSelector('[data-mm-close]', { state: 'detached', timeout: 3000 });
export const escape = async (page) => { await page.keyboard.press('Escape'); await gone(page); };
/** Opens block `h`, and then number `n` of its list. */
export const pick = async (page, h, n) => { await press(page, slab(h)); await page.waitForFunction((x) => document.querySelector('[data-mm-heading]').textContent.includes(x) && document.querySelector('[data-mm-i-tx]'), fI(h)); await page.$$eval('[data-mm-i-tx]', (es, n) => es[n].click(), n); };
/** Asks find for `x`, until its line has an `open`; whether it has one is for the assertion to say. */
export const find = async (page, x) => { await page.fill(BOX, x); await page.press(BOX, 'Enter'); await page.waitForSelector(FOUND, { timeout: 5000 }).catch(() => {}); };
/** Who asks for animation frames in the next `ms`: how often, by the place in the scripts. The site's own background asks all the time. */
export const asking = async (page, ms) => {
  await page.evaluate(() => {
    if (!window.__raf) {
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = function (cb) { const s = /\/assets\/([^)\s]+)/.exec(new Error().stack)?.[1] ?? 'the browser'; window.__raf[s] = (window.__raf[s] ?? 0) + 1; return raf.call(window, cb); };
    }
    window.__raf = {};
  });
  await page.waitForTimeout(ms);
  return page.evaluate(() => window.__raf);
};

/** A section that throws (a wait that timed out) is one named red, not a crash that hides the rest. */
export async function sect(fn) {
  try { await fn(); } catch (e) { R.ok(false, 'section did not finish', String(e?.message ?? e).split('\n')[0]); }
}

/* what these gates but verify-mm are made of: sections whose parts run side by side, and are told in their order */
const JOBS = [];
export const section = (title, ...parts) => parts.forEach((run, i) => JOBS.push({ title: i ? null : title, run, said: [] }));
export const say = (x) => JSON.stringify(x)?.slice(0, 460);
/** What a part is given: `ok`, and `same` for two things that must be equal. */
const teller = (said) => ({
  ok: (good, words, detail = '') => said.push([good, words, detail]),
  same: (got, want, words) => said.push([JSON.stringify(got) === JSON.stringify(want), words, `got ${say(got)} · want ${say(want)}`]),
});
/** A part that measures time, and has the machine to itself. */
export const alone = (run) => Object.assign(run, { abreast: 1 });
/** How many run at once, and how many of those with a large page that moves all the time: six and three on four processor cores, four and two on two. To draw such a page takes a core and a fifth of another. */
const CORES = availableParallelism(), ABREAST = Math.min(6, CORES + 2), MOVING = Math.min(ABREAST, Math.max(1, Math.round(CORES * 0.75)));
/** A part with such a page. */
export const moving = (run) => Object.assign(run, { abreast: MOVING });
/** The first `n` of them run one by one, with the machine to themselves, and so do those marked `alone`; then those marked `moving`, and then the others. */
export async function runAll(n) {
  for (const abreast of new Set([1, MOVING, ABREAST])) {
    const left = JOBS.filter((j, i) => (i < n ? 1 : j.run.abreast ?? ABREAST) === abreast).values();
    await Promise.all(Array.from({ length: abreast }, async () => {
      for (const j of left) await SAYS.run(j.said, () => j.run(teller(j.said))).catch((e) => j.said.push([false, 'did not finish', String(e?.message ?? e).split('\n')[0]]));
    }));
  }
  // what a part says after it has ended is told at once from here on, so that a late red is not lost
  for (const j of JOBS) { if (j.title) R.group(j.title); for (const s of j.said) R.ok(...s); j.said.push = (s) => SAYS.run(undefined, () => R.ok(...s)); }
}

export const FACES = ['block', 'storm', 'tiles'];
export const rowsOf = (n, block, from, w, rate, tier) => Array.from({ length: n }, (_, i) => ({ n: from + i, block, w, rate: rate - i * 100, tier: typeof tier === 'function' ? tier(i) : tier, seen: -60 }));
/** Everything the cell says and where, in vessel coordinates. */
export const readField = (page) => page.evaluate(() => {
  const c = document.querySelector('.mm-proj');
  const v = c.querySelector('.mm-ves');
  const V = v.getBoundingClientRect();
  const cv = v.querySelector('canvas');
  const o = { face: c.dataset.mmField, held: c.dataset.held ?? null, label: cv.getAttribute('aria-label'), role: cv.getAttribute('role'), ds: { ...cv.dataset }, w: v.clientWidth, h: v.clientHeight, t: {}, y: {} };
  for (const e of c.querySelectorAll('[data-mm-f]')) { o.t[e.dataset.mmF] = e.textContent.trim(); const r = e.getBoundingClientRect(); o.y[e.dataset.mmF] = [r.top - V.top, r.bottom - V.top]; }
  o.endY = c.querySelector('[data-mm-f="end"]')?.dataset.y ?? null;
  o.bar = [...c.querySelectorAll('.mm-bar i')].map((i) => [Number(i.dataset.tier), Math.round(i.getBoundingClientRect().width / i.parentElement.getBoundingClientRect().width * 1000) / 1000]);
  o.tick = c.querySelector('.mm-bar span') ? (c.querySelector('.mm-bar span').getBoundingClientRect().left - c.querySelector('.mm-bar').getBoundingClientRect().left) / c.querySelector('.mm-bar').getBoundingClientRect().width : null;
  return o;
});
export const pickFace = async (page, f) => { await page.click(`[data-mm-face="${f}"]`); await page.waitForFunction((f) => document.querySelector('.mm-ves canvas').dataset.face === f, f, { timeout: 3000 }); };
export const cellReady = async (page) => {
  await page.waitForFunction(() => document.querySelector('.mm-ves canvas')?.dataset.hash, null, { timeout: 15_000 });
  // the canvas says it first; the cell's own words and labels are React's, a moment later
  await page.waitForFunction(() => document.querySelector('[data-mm-f="hash"]')?.textContent.endsWith(document.querySelector('.mm-ves canvas').dataset.hash), null, { timeout: 3000 }).catch(() => {});
};
/** Until the state word is this one; what it is after that is for the assertion to say. */
export const says = async (page, word) => { await page.waitForFunction((w) => document.querySelector('[data-mm-f="state"]')?.textContent === w, word, { timeout: 3000 }).catch(() => {}); return page.evaluate(() => document.querySelector('[data-mm-f="state"]')?.textContent ?? null); };
/** Until nothing moves. A field that never settles is for the assertion after it to say. */
export const settled = (page) => page.waitForFunction(() => document.querySelector('.mm-ves canvas').dataset.moving === 'false', null, { timeout: 6000 }).catch(() => {});
/** The transactions of the queue answer by number: all, those the new block takes, those it leaves. */
export const ALL = QROWS.map((r) => r.n).join();
export const GO = [1, 2, 3, 101];                       // MINED_IDS less the one the pool never had
export const LEFT = QROWS.map((r) => r.n).filter((n) => !GO.includes(n)).join();
/** Block 1 at 330 KB, 280 KB more behind it, then what no vessel holds. */
export const HEAVY = [...rowsOf(110, 1, 1, 3000, 900_000, (i) => ['fastest', 'fast', 'normal'][i % 3]), ...rowsOf(90, 2, 1001, 3000, 400_000, 'normal'), ...rowsOf(10, 3, 2001, 9000, 100_000, 'slow')];
/** This gate's own drawn set, grid and hash, from the fixture rows and the vessel's size. */
export const RANK = { fastest: 0, fast: 1, normal: 2, slow: 3 };
export function expectField(rows, w, h, limit = 600_000) {
  const order = [1, 2, 3, 4, 5, 6, 7, 8, null].flatMap((b) => rows.filter((r) => r.block === b));
  const txs = [];
  let at = 0, weight = 0;
  for (const r of order) { if (weight + r.w > limit) break; const n = Math.max(1, Math.round(r.w / 100)); txs.push({ id: id(r.n), rank: r.tier === null ? '-' : RANK[r.tier], start: at, n, block: r.block, r }); at += n; weight += r.w; }
  const fw = w - 22, fh = h - 34, cells = limit / 100;
  let pitch = Math.min(9, Math.max(4, Math.floor(Math.sqrt(fw * 0.86 * fh / cells))));
  while (Math.ceil(cells / Math.floor(fw / pitch)) * pitch > fh - 20) pitch -= 0.5;
  const cols = Math.floor(fw / pitch);
  let x = 0x811c9dc5;
  for (const c of `${pitch}/${cols}|` + txs.map((t) => `${t.id}:${t.rank}:${t.start}:${t.n}`).join('|')) x = Math.imul(x ^ c.charCodeAt(0), 0x01000193) >>> 0;
  const seat = (i) => { const r = Math.floor(i / cols), k = i % cols; return [8 + ((r % 2 ? cols - 1 - k : k) + 0.5) * pitch, h - 8 - (r + 0.5) * pitch]; };
  return { txs, weight, grains: at, pitch, cols, seat, hash: x.toString(16).padStart(8, '0'), lipY: h - 8 - Math.ceil(3000 / cols) * pitch, rowY: (n) => h - 8 - Math.ceil(n / cols) * pitch };
}
/** The canvas's pixel at each point (css px, dpr 1), its alpha counted in: [r, g, b]. */
export const pixels = (page, pts) => page.evaluate((pts) => { const cv = document.querySelector('.mm-ves canvas'), k = cv.width / cv.clientWidth, c = cv.getContext('2d'); return pts.map(([x, y]) => { const [r, g, b, a] = c.getImageData(Math.round(x * k - 0.5), Math.round(y * k - 0.5), 1, 1).data; return [r, g, b].map((v) => Math.round(v * a / 255)); }); }, pts);
export const lit = ([r, g, b]) => Math.max(r, g, b) > 60;
export const warm = ([r, , b]) => r > b + 30;
/** The tiers' own colours in the page's stylesheet, highest first. */
export const RGB = [[255, 102, 0], [255, 168, 102], [201, 106, 31], [138, 90, 43]];
/** How many of a line's pixels are painted, at a height in the vessel. */
export const across = async (page, f, y, is) => { const p = await pixels(page, Array.from({ length: f.w - 26 }, (_, i) => [9.5 + i, Math.round(y) + 0.5])); return p.filter(is).length / p.length; };
/** The share of a patch that stands out from its own ground: a hatch is some of it, never none and never all. */
export const hatched = (page, x, y, w, h) => page.evaluate(([x, y, w, h]) => { const cv = document.querySelector('.mm-ves canvas'), k = cv.width / cv.clientWidth, d = cv.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k)).data; const v = []; for (let i = 0; i < d.length; i += 4) v.push(Math.max(d[i], d[i + 1], d[i + 2]) * d[i + 3] / 255); const lo = Math.min(...v); return v.filter((q) => q > lo + 5).length / v.length; }, [x, y, w, h]);
export const some = (v) => v > 0.05 && v < 0.6;
export const pale = ([r, g, b]) => Math.min(r, g, b) > 120;

/* What the page says of its own picture is no evidence of the picture. From
   `rec` on, every square the vessel's canvas is given is written down, drawing
   by drawing, with the browser's time; `tape` hands it over: `ts` the time of
   every drawing, `f` every second one as [x, y, colour, strength] by square,
   `end` when the ribbon's stroke ended. */
export const rec = (page) => page.evaluate(() => {
  window.__tape = [];
  window.__strokeEnd = null;
  if (window.__own) return;
  const own = window.__own = document.querySelector('.mm-ves canvas').getContext('2d');
  const P = CanvasRenderingContext2D.prototype, set = P.setTransform, fill = P.fillRect;
  P.setTransform = function (...a) { if (this === own) window.__tape.push({ t: window.__now(), q: [] }); return set.apply(this, a); };
  P.fillRect = function (x, y, w, h) {
    const f = window.__tape[window.__tape.length - 1];
    if (this === own && f && w < 9 && h < 9) f.q.push([Math.round((x + w / 2) * 10) / 10, Math.round((y + h / 2) * 10) / 10, this.fillStyle, this.globalAlpha]);
    return fill.call(this, x, y, w, h);
  };
  let was = false;
  new MutationObserver(() => {
    const on = Boolean(document.querySelector('.mm-rib .mm-sh'));
    if (was && !on) window.__strokeEnd = window.__now();
    was = on;
  }).observe(document.querySelector('.mm-rib'), { subtree: true, attributes: true, childList: true });
});
export const HUES = ['#ff6600', '#ffa866', '#c96a1f', '#8a5a2b'];
export const tape = async (page) => {
  // As one string: unpacked number by number, a long recording holds this process up for seconds, and a wait of another part runs out that is long over in its page.
  const t = JSON.parse(await page.evaluate((H) => { const n = window.__tape.length; return JSON.stringify({ end: window.__strokeEnd, ts: window.__tape.map((f) => f.t), f: window.__tape.filter((_, i) => i < 2 || i % 2 === 0 || i > n - 3).map((f) => ({ t: f.t, q: f.q.map(([x, y, c, a]) => [x, y, H.indexOf(c), Math.round(a * 1000) / 1000]) })) }); }, HUES));
  return t;
};
/** One drawing against a layout: the squares on each transaction's own seats, by its number, and all others. */
export const sortOut = (f, x) => {
  if (!x.at) { x.at = new Map(); for (const t of x.txs) for (let i = 0; i < t.n; i++) x.at.set(x.seat(t.start + i).join(), t.r.n); }
  const on = new Map(), taken = new Set(), loose = [];
  for (const q of f.q) { const k = `${q[0]},${q[1]}`, n = x.at.get(k); if (n === undefined || taken.has(k)) loose.push(q); else { taken.add(k); on.set(n, (on.get(n) ?? 0) + 1); } }
  return { t: f.t, on, loose };
};
/** The longest run of drawings that follow each other, in ms: how long the picture moved. */
export const ranFor = (ts) => { let best = 0, from = 0; for (let i = 1; i < ts.length; i++) { if (ts[i] - ts[i - 1] > 200) from = i; best = Math.max(best, ts[i] - ts[from]); } return best; };

/** Which seats of the resting block face are painted, by transaction number. */
export const painted = async (page, x) => { const px = await pixels(page, x.txs.map((t) => x.seat(t.start + (t.n >> 1)))); return x.txs.filter((t, i) => lit(px[i])).map((t) => t.r.n).join(); };
export const tick = async (page, w) => {
  // two answers under the new clock first: a jump of 123 s ages the held one past "live", and a held field stands still
  const reads = () => w.api.filter((p) => p === '/api/xmr/mempool/queue').length;
  await page.clock.setFixedTime((T0 + SP) * 1000);
  const n = reads();
  for (let i = 0; i < 80 && reads() < n + 3; i++) await page.waitForTimeout(50);
};
export const land = async (page, w) => {
  await tick(page, w);
  w.head = H + 1;
  await page.waitForFunction(() => document.querySelector('.mm-rib')?.dataset.strokes === '1', null, { timeout: 8000 });
};
export const strokeOver = (page) => page.waitForFunction(() => !document.querySelector('.mm-rib .mm-sh'), null, { timeout: 4000 });
/** The middle of the new slab, in the vessel's own coordinates. */
export const slabAt = (page) => page.evaluate((h) => { const v = document.querySelector('.mm-ves').getBoundingClientRect(), r = document.querySelector(`.mm-rib > [data-key="${h}"] .mm-face`).getBoundingClientRect(); return [r.left + r.width / 2 - v.left, r.top + r.height / 2 - v.top]; }, H + 1);
export const grainsOf = (x, ns) => x.txs.filter((t) => ns.includes(t.r.n)).reduce((a, t) => a + t.n, 0);
/** In flight: every loose square in the drawings that have one, and how it went. */
export const flight = (tp, x, slab) => {
  const fr = tp.f.map((f) => sortOut(f, x));
  const air = fr.filter((f) => f.loose.length);
  const off = (f) => f.loose.reduce((a, q) => a + Math.hypot(q[0] - slab[0], q[1] - slab[1]), 0) / f.loose.length;
  return { fr, air, from: air.length ? off(air[0]) : null, to: air.length ? off(air.at(-1)) : null, ms: air.length ? air.at(-1).t - air[0].t : 0, late: air.length ? air.at(-1).t - tp.end : null, after: air.length ? fr.slice(fr.indexOf(air.at(-1)) + 1) : [] };
};
export const said = (o) => `${o.air.length} drawings, ${o.ms.toFixed(0)} ms, ${o.from?.toFixed(0)} → ${o.to?.toFixed(0)} px from the slab, ended ${o.late?.toFixed(0)} ms after the stroke`;
/** Over by the stroke's end, give or take a slow runner, and never a jump. */
export const inTime = (o) => o.ms > 900 && o.late > -400 && o.late < 200;

/** Counts from here on. Installed after the load: Playwright's pinned clock puts its own requestAnimationFrame in at boot. */
/** Counts the page's own frames from now on: those that its script asks for, and any while something on it takes those of the site's clock, for which another script asks. */
export const count = (page) => page.evaluate(() => {
  window.__fr = { raf: 0, draw: 0 };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => { if (window.__seats.size || /\/assets\/mm-/.test(new Error().stack)) window.__fr.raf++; return raf(cb); };
  const st = CanvasRenderingContext2D.prototype.setTransform;
  CanvasRenderingContext2D.prototype.setTransform = function (...a) { if (this.canvas.closest?.('.mm-ves')) window.__fr.draw++; return st.apply(this, a); };
});
/** What the page has counted so far, once the two frames are over that it asks for after each click (`useSteady`): they come before these two. */
export const counted = (page) => page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => r({ ...window.__fr }))); }));
// a settled face still draws once for each answer (one every 500 ms here), outside any animation frame
export const frames = async (page, ms) => { const a = await counted(page); await page.waitForTimeout(ms); const b = await page.evaluate(() => ({ ...window.__fr })); return { raf: b.raf - a.raf, draw: b.draw - a.draw }; };
export const setHidden = (page, on) => page.evaluate((on) => {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => on });
  document.dispatchEvent(new Event('visibilitychange'));
}, on);

export const labelCheck = (page) => page.evaluate(() => {
  const cell = document.querySelector('.mm-proj');
  const root = document.querySelector('[data-mm-root]');
  const V = cell.querySelector('.mm-ves').getBoundingClientRect();
  const own = (e) => [...e.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim());
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = (layers) => { cv.clearRect(0, 0, 1, 1); for (const l of layers) { cv.fillStyle = l; cv.fillRect(0, 0, 1, 1); } return [...cv.getImageData(0, 0, 1, 1).data]; };
  const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const small = [], low = [], out = [], clash = [];
  let n = 0, min = 99;
  for (const e of cell.querySelectorAll('*')) {
    const r = e.getBoundingClientRect();
    if (!own(e) || !r.width) continue;
    n++;
    const cs = getComputedStyle(e);
    if (parseFloat(cs.fontSize) < 12) small.push(`${e.textContent.trim()}:${cs.fontSize}`);
    const ground = [];
    for (let p = e; p; p = p === root ? null : p.parentElement) ground.unshift(getComputedStyle(p).backgroundColor);
    const a = lum(paint([...ground, cs.color])), b = lum(paint(ground));
    const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    min = Math.min(min, c);
    if (c < 4.5) low.push(`${e.textContent.trim()} ${c.toFixed(2)}`);
  }
  const labels = [...cell.querySelectorAll('.mm-vl, .mm-vw')].map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect(), words: e.matches('.mm-vw'), cut: e.scrollWidth > e.clientWidth + 1 }));
  const tip = cell.querySelector('.mm-tip:not([hidden])');
  for (const { t, r, cut } of [...labels, ...(tip ? [{ t: tip.textContent, r: tip.getBoundingClientRect(), cut: tip.scrollWidth > tip.clientWidth + 1 }] : [])]) if (cut || r.left < V.left || r.right > V.right || r.top < V.top || r.bottom > V.bottom) out.push(t);
  labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => { if (a.r.left < b.r.right - 0.5 && b.r.left < a.r.right - 0.5 && a.r.top < b.r.bottom - 0.5 && b.r.top < a.r.bottom - 0.5) clash.push(`"${a.t}" × "${b.t}"`); }));
  // the tiles' median line may not run on behind the words, or behind a label at its top: it would read as that label's
  const mid = Math.round(V.width / 2), dpr = cell.querySelector('canvas').width / V.width, g = cell.querySelector('canvas').getContext('2d');
  if (cell.dataset.mmField === 'tiles') for (const { t, r, words } of labels) {
    if ((r.top - V.top > 40 && !words) || r.left - V.left > mid || r.right - V.left < mid + 1) continue;
    const px = g.getImageData(Math.round((mid + 0.5) * dpr), Math.round((r.top - V.top) * dpr), 1, Math.round(r.height * dpr)).data;
    if (px.some((v, i) => i % 4 === 3 && v > 40)) out.push(`the median line behind "${t}"`);
  }
  // the storm's bar: 58 px wide, 14 from the right, 28 from the top and the floor
  if (cell.dataset.mmField === 'storm') for (const { t, r, words } of labels) if (!words && r.right - V.left > V.width - 72 && r.left - V.left < V.width - 14 && r.bottom - V.top > 28 && r.top - V.top < V.height - 28) out.push(`"${t}" on the bar`);
  const heads = [...cell.querySelectorAll('.mm-hd > *, .mm-foot > *')].map((e) => e.getBoundingClientRect()).filter((r) => r.right > innerWidth || r.left < 0).length;
  return { tip: Boolean(tip), n, min, small, low, out, clash, labels: labels.map((l) => l.t), heads, page: document.documentElement.scrollWidth - innerWidth };
});
