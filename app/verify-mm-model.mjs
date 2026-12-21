/* verify-mm-model.mjs — offline gate for the MoneroMempool page's pure model
   (MM-1, XMRIRISH-20261221-24, item 15).
   Run: node verify-mm-model.mjs   (Node >=22.18 strips the type annotations)

   `src/moneromempool/model.ts` takes every value the page shows and decides
   what it says, with no network and `now` as an argument. This gate walks the
   states the handoff's item 6 names (queue unavailable / failed / stale /
   expired, no model, a cut list, a record feed that is not live or carries
   another field list, a height with no row), the ribbon's arithmetic, and the
   session audit — which it proves EQUAL to the recorder's own `auditBlock`
   (api/_record-core.js) on shared fixtures: an ordinary block, a partial
   projection, an empty block and a block nothing matched.

   Every fixture is a literal. Nothing here is random and nothing reads a clock. */

import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { makeReporter } from './verify-reporter.mjs';
import {
  DASH, QUEUE_STALE_S, QUEUE_MAX_AGE_S, MEAN_MIN_ROWS, RIBBON_MINED, RECORD_MAX_AGE_S,
  BLOCK_FIELDS, FEE_FIELDS,
  parseQueue, parseBlockRecord, parseBlockFees, freshFeed, meanInterval,
  projectionOf, auditSession, pickProjection, pendingWeight, queueStatus, buildPage,
  fI, fKB, fXMR, fAge, fClk, heatOf, tierRank,
} from './src/moneromempool/model.ts';
import { CONF_UNLOCK } from './src/mempool/conf.ts';

const require = createRequire(import.meta.url);
const core = require('../api/_record-core.js');
const R = makeReporter('verify-mm-model');

/* ── fixtures ──────────────────────────────────────────────────────────── */

const T0 = 1_800_000_000;
const H = 3_800_000;
const id = (n) => n.toString(16).padStart(8, '0').repeat(8);        // 64 hex
const TIERS = ['fastest', 'fast', 'normal', 'slow'];

/** A queue answer exactly as /api/xmr/mempool/queue shapes it. */
function rawQueue({ truncated = false, complete = true, model = true, source = 'node', rows } = {}) {
  const txs = rows ?? [
    ...Array.from({ length: 6 }, (_, i) => ({ n: i + 1, block: 1, w: 40_000 + i * 1000, rate: 900_000 - i * 50_000, tier: i < 2 ? 'fastest' : 'fast', seen: T0 - 300 + i })),
    ...Array.from({ length: 4 }, (_, i) => ({ n: 101 + i, block: 2, w: 30_000, rate: 200_000 - i * 10_000, tier: 'normal', seen: T0 - 200 })),
    ...Array.from({ length: 2 }, (_, i) => ({ n: 201 + i, block: null, w: 20_000, rate: 30_000, tier: 'slow', seen: null })),
  ];
  const wire = txs.map((t) => ({
    txid: id(t.n), weight: t.w, fee: t.rate * t.w, fee_rate: t.rate, fee_tier: t.tier,
    inputs: 2, outputs: 2, seen: t.seen, block: model ? t.block : null,
  }));
  const blk = (k) => wire.filter((t) => t.block === k);
  const blocks = model ? Array.from({ length: 8 }, (_, i) => {
    const b = blk(i + 1);
    const rates = b.map((t) => t.fee_rate).sort((x, y) => x - y);
    return {
      index: i + 1, tx_count: b.length, weight: b.reduce((s, t) => s + t.weight, 0),
      fees: b.reduce((s, t) => s + t.fee, 0),
      fee_rate_floor: rates.length ? rates[0] : null,
      fee_rate_median: rates.length ? rates[Math.floor(rates.length / 2)] : null,
      fill_pct: 0, over_median: false, penalty: 0,
    };
  }) : null;
  return {
    pool_list: 'ok', receive_time_source: source, pool_complete: complete,
    model: model ? {
      rule: 'fee-rate order under the median', source_ref: 'x', median_weight: 300_000, max_weight: 600_000,
      base_reward: 600_000_000_000, ref_weight: 3_000, weight_source: 'node', tiebreak: 'seen',
      assumptions: ['every listed transaction is relayed', 'no penalty is paid'],
    } : null,
    txs_total: truncated ? 4_200 : wire.length, txs_listed: wire.length, truncated,
    excluded_double_spend: 0, excluded_incomplete: 0,
    txs: wire, blocks,
    beyond: model ? { tx_count: blk(null).length + (truncated ? 4_200 - wire.length : 0), weight: blk(null).reduce((s, t) => s + t.weight, 0) } : null,
    tiers: [20_000, 80_000, 320_000, 4_000_000],
  };
}

const SP = 123;                                                       // spacing: the mean is MEASURED, not the 120 s target
const ts = (h) => T0 - 41 - (H - h) * SP + (h === H - 4 ? -SP : 0);   // block H−4 shares H−5's time: Δ = 0
const chain = Array.from({ length: 12 }, (_, k) => ({
  height: H - k, timestamp: ts(H - k), txs: k === 1 ? 0 : 5 + k, sizeKB: (20_000 + k * 7_000) / 1000, pool: 'PoolNameMustNotAppear',
}));

const blockRow = (h, audit = [null, null, null, null, null, null], payouts = 1) =>
  [h, ts(h), ts(h) + 5, 20_000, 5, 600_000_000_000, 7.7e11, payouts, ...audit];
const rawRecord = (rows, over = {}) => ({ source: 'blockrecord', status: 'live', updatedAt: T0, rule: 'r', fields: [...BLOCK_FIELDS], rows, day: null, days: null, ...over });
const feeRow = (h, txs, fees, bytes, n, med) => [h, txs, fees, bytes, ...n, 0, 0, 0, 0, 1, med, 9, 0, 0, 0, 0];
const rawFees = (rows, over = {}) => ({ source: 'blockfees', status: 'live', updatedAt: T0, rule: 'r', fields: [...FEE_FIELDS], rows, ...over });

const recRows = [
  blockRow(H, [null, null, null, null, null, null], 1),
  blockRow(H - 1, [12, 10, 2, 1, 3, 40], 717),
  // H−2 has NO record row
  blockRow(H - 3, [5, 5, 0, null, null, 33], 1),
  ...Array.from({ length: 37 }, (_, k) => blockRow(H - 4 - k)),
];
const feeRows = [
  feeRow(H, 5, 500_000_000, 10_000, [1, 1, 1, 2], 40_000),
  feeRow(H - 1, 0, 0, 0, [0, 0, 0, 0], null),
  // H−2 has NO fee row: its fees must be an em-dash, never H−1's or H−3's
  feeRow(H - 3, 8, 80_000_000, 16_000, [2, 2, 2, 2], 5_000),
  ...Array.from({ length: 8 }, (_, k) => feeRow(H - 4 - k, 3, 30_000_000, 9_000, [0, 1, 1, 1], 3_333)),
];

const okQ = (raw = rawQueue()) => { const p = parseQueue(raw); if (!p.ok) throw new Error('fixture queue did not parse'); return p.answer; };
const input = (over = {}) => ({
  now: T0, blocks: chain, difficulty: 7.7e11, target: 120, weightLimit: 600_000, weightMedian: 300_000,
  queue: { last: { answer: okQ(), at: T0 - 3 }, outcome: 'ok' },
  record: parseBlockRecord(rawRecord(recRows)), fees: parseBlockFees(rawFees(feeRows)),
  sessionAudits: new Map(), agg: 'median', blocksStaleAt: null, networkStaleAt: null, unlock: CONF_UNLOCK, ...over,
});
const strip = (p) => Object.fromEntries(p.strip.map((c) => [c.key, c]));
const mined = (p) => p.ribbon.filter((x) => x.kind === 'mined');
const byH = (p, h) => mined(p).find((x) => x.height === h);
const kindOf = (p, k) => p.ribbon.find((x) => x.kind === k);

/* ══ 1 · the queue answer ═════════════════════════════════════════════════ */
R.group('1 · parseQueue — the queue route\'s answer, read whole');
{
  const p = parseQueue(rawQueue());
  R.ok(p.ok && p.answer.rows.length === 12 && p.answer.blocks.length === 8 && p.answer.beyond.txCount === 2,
    'a well-formed answer parses: 12 rows, 8 projected blocks, 2 beyond');
  R.ok(p.ok && p.answer.rows[0].txid === id(1) && p.answer.rows[0].tier === 'fastest' && p.answer.rows[0].block === 1,
    'rows keep id, tier and seat as sent');
  const un = parseQueue({ pool_list: 'unavailable', pool_complete: null, model: null, txs: [], txs_total: null });
  R.ok(!un.ok && un.why === 'unlisted', '`pool_list: "unavailable"` reads as unlisted');
  R.ok(!parseQueue(null).ok && parseQueue(null).why === 'failed', 'no answer reads as failed');
  const bad = rawQueue(); bad.txs[3].txid = 'zz';
  R.ok(!parseQueue(bad).ok, 'one malformed row makes the whole answer unusable (never a projection with a hole)');
  const bad2 = rawQueue(); bad2.blocks = bad2.blocks.slice(0, 7);
  R.ok(!parseQueue(bad2).ok, 'a model with seven blocks, not eight, is unusable');
  const nm = parseQueue(rawQueue({ model: false }));
  R.ok(nm.ok && nm.answer.model === null && nm.answer.blocks === null && nm.answer.beyond === null,
    '`model: null` parses, with no projected blocks');
  const big = rawQueue(); big.blocks[0].fees = '90071992547409930';
  R.ok(parseQueue(big).ok && parseQueue(big).answer.blocks[0].fees > 2 ** 53,
    'fees past 2^53 arrive as a digit string and are read');
}

/* ══ 2 · the record feeds ═════════════════════════════════════════════════ */
R.group('2 · the record feeds — live, with §2\'s exact field list, or unavailable');
{
  const rec = parseBlockRecord(rawRecord(recRows));
  R.ok(rec && rec.count === recRows.length, `a live block record with the §2 fields parses (${rec?.count} rows)`);
  R.ok(parseBlockRecord(rawRecord(recRows, { status: 'unavailable' })) === null, 'a block record that is not live is unavailable');
  const reordered = [...BLOCK_FIELDS]; [reordered[1], reordered[2]] = [reordered[2], reordered[1]];
  R.ok(parseBlockRecord(rawRecord(recRows, { fields: reordered })) === null, 'a block record whose field list is reordered is unavailable');
  R.ok(parseBlockRecord(rawRecord(recRows, { fields: [...BLOCK_FIELDS, 'extra'] })) === null, 'a block record with an extra field is unavailable');
  const fees = parseBlockFees(rawFees(feeRows));
  R.ok(fees && fees.count === feeRows.length, `live fee rows with the §2 fields parse (${fees?.count} rows)`);
  R.ok(parseBlockFees(rawFees(feeRows, { fields: FEE_FIELDS.slice(0, -1) })) === null, 'fee rows with a field missing are unavailable');
  R.ok(parseBlockFees(rawFees(feeRows, { status: 'unavailable' })) === null, 'fee rows that are not live are unavailable');
  const sumsWrong = [...feeRows, feeRow(H - 30, 9, 1, 1, [1, 1, 1, 1], 1)];
  R.ok(parseBlockFees(rawFees(sumsWrong)).rows.get(H - 30) === undefined, 'a fee row whose tier counts do not sum to its txs is dropped alone');
  R.ok(rec.rows.get(H - 1).audit?.leftOut === 2 && rec.rows.get(H).audit === null,
    'six null audit columns are "no audit"; counts are an audit');
  const torn = parseBlockRecord(rawRecord([blockRow(H, [5, 4, 0, 0, 0, 10])]));
  R.ok(torn.rows.get(H).audit === null, 'an audit whose matched + left_out ≠ projected is no audit');
  R.ok(JSON.stringify(core.BLOCK_FIELDS) === JSON.stringify(BLOCK_FIELDS) && JSON.stringify(core.FEE_FIELDS) === JSON.stringify(FEE_FIELDS),
    'the field lists the page accepts are the recorder\'s own');
  R.ok(core.SNAP_MAX_AGE_S === QUEUE_MAX_AGE_S, `the session audit's age limit is the recorder's (${core.SNAP_MAX_AGE_S} s)`);
  R.ok(freshFeed({ feed: rec, at: T0 - RECORD_MAX_AGE_S }, T0) === rec && freshFeed({ feed: rec, at: T0 - RECORD_MAX_AGE_S - 1 }, T0) === null,
    `a held feed is used up to ${RECORD_MAX_AGE_S} s after its last answer, and not after`);
}

/* ══ 3 · the queue's state ════════════════════════════════════════════════ */
R.group('3 · item 6 — live, stale with its age, unavailable');
{
  const a = okQ();
  const q = (age, outcome = 'ok') => queueStatus({ last: { answer: a, at: T0 - age }, outcome }, T0);
  R.ok(q(QUEUE_STALE_S).kind === 'live', `an answer ${QUEUE_STALE_S} s old is live`);
  R.ok(q(QUEUE_STALE_S + 1).kind === 'stale' && q(QUEUE_STALE_S + 1).age === QUEUE_STALE_S + 1, `an answer ${QUEUE_STALE_S + 1} s old is stale and carries its age`);
  R.ok(q(QUEUE_MAX_AGE_S, 'failed').kind === 'stale', `a failed read keeps the last good answer up to ${QUEUE_MAX_AGE_S} s`);
  const held = buildPage(input({ queue: { last: { answer: a, at: T0 - 5 }, outcome: 'failed' } }));
  R.ok(q(5, 'failed').kind === 'stale' && q(5, 'unlisted').cause === 'unlisted' && held.note === 'the pool read failed · pool list 5 s old' && strip(held).fill.note === '5 s old',
    `a held answer is never passed off as current: the newest read's failure is named at once ("${held.note}")`);
  R.ok(q(QUEUE_MAX_AGE_S + 1).kind === 'unavailable' && q(QUEUE_MAX_AGE_S + 1).reason === 'expired', `past ${QUEUE_MAX_AGE_S} s it is unavailable`);
  R.ok(queueStatus({ last: null, outcome: 'unlisted' }, T0).reason === 'unlisted'
    && queueStatus({ last: null, outcome: 'failed' }, T0).reason === 'failed'
    && queueStatus({ last: null, outcome: null }, T0).reason === 'loading', 'with no good answer the reason is named');

  const st = buildPage(input({ queue: { last: { answer: a, at: T0 - 45 }, outcome: 'failed' } }));
  const s = strip(st);
  R.ok(s.mempool.note === '45 s old' && s.fee.note === '45 s old' && s.fill.note === '45 s old' && s.height.note === undefined,
    'a stale answer marks the three figures it feeds with "45 s old", and no other');
  const down = buildPage(input({ blocksStaleAt: T0 - 90, networkStaleAt: T0 - 200 }));
  const d = strip(down);
  R.ok(d.height.note === '1 m old' && d.next.note === '1 m old' && d.hashrate.note === '3 m old' && d.weight.note === '3 m old' && d.mempool.note === undefined && down.note === 'block list 1 m old',
    'a failing block list or network read marks the figures it feeds with their age');
  R.ok(st.note.includes('pool list 45 s old'), `the chain cell says how old the pool list is ("${st.note}")`);
}

/* ══ 4 · the unavailable page ═════════════════════════════════════════════ */
R.group('4 · item 6 — an unavailable or failed queue');
for (const reason of ['failed', 'unlisted', 'expired']) {
  const queue = reason === 'expired' ? { last: { answer: okQ(), at: T0 - 151 }, outcome: 'ok' } : { last: null, outcome: reason };
  const p = buildPage(input({ queue }));
  const s = strip(p);
  R.ok(s.mempool.value === DASH && s.fee.value === DASH && s.fill.value === DASH,
    `${reason}: MEMPOOL, FEE and BLOCK FILL are em-dashes`);
  const qd = kindOf(p, 'queued'), pd = kindOf(p, 'projected');
  R.ok(qd.state === 'unavailable' && pd.state === 'unavailable' && qd.words.length > 3 && qd.words === pd.words && !/\d/.test(pd.size + pd.fees + pd.rate),
    `${reason}: the queued and projected slabs carry words ("${pd.words}") and no figures`);
  R.ok(p.forecast.kind === 'words' && p.forecast.words.includes(pd.words), `${reason}: the forecast is words`);
  R.ok(mined(p).length === RIBBON_MINED && byH(p, H).size === fKB(20_000), `${reason}: the ${RIBBON_MINED} mined slabs continue`);
}

/* ══ 5 · no model, a cut list ═════════════════════════════════════════════ */
R.group('5 · `model: null` and `truncated`');
{
  const p = buildPage(input({ queue: { last: { answer: okQ(rawQueue({ model: false })), at: T0 }, outcome: 'ok' } }));
  const s = strip(p);
  R.ok(s.fill.value === DASH && s.fee.sub.startsWith(DASH), 'no model: BLOCK FILL and the fee in XMR are em-dashes');
  R.ok(kindOf(p, 'projected').state === 'nomodel' && kindOf(p, 'queued').state === 'nomodel' && p.forecast.kind === 'words' && p.assumptions === null,
    'no model: no projected figures, no queued figures, no forecast, no assumptions');
  R.ok(s.mempool.value === '12', 'no model: the node\'s own pool count still shows');

  const t = buildPage(input({ queue: { last: { answer: okQ(rawQueue({ truncated: true })), at: T0 }, outcome: 'ok' } }));
  const ts2 = strip(t);
  R.ok(ts2.mempool.sub === 'first 12 of 4,200' && ts2.mempool.value === '4,200', `a cut list says "first n of N" ("${ts2.mempool.sub}")`);
  R.ok(ts2.fee.value === DASH && ts2.fill.value === '138', 'a cut list has no median fee (an em-dash, never a partial one); BLOCK FILL uses the model\'s own sums, which cover the whole pool');
  const partQ = (complete, over = {}) => buildPage(input({ queue: { last: { answer: { ...okQ(rawQueue({ complete })), ...over }, at: T0 }, outcome: 'ok' } }));
  const half = partQ(false);
  R.ok(['mempool', 'fee', 'fill'].every((k) => strip(half)[k].note === 'read in part') && half.note === 'pool list: read in part' && strip(partQ(null)).fill.note === 'may be in part' && strip(partQ(true)).fill.note === undefined,
    '`pool_complete` false marks the count, the fee and the fill as read in part; null says they may be');
  R.ok(partQ(true, { total: 15 }).note === '3 of 15 tx not in the model' && partQ(true).note === '', 'rows the model seats nowhere are counted in the chain cell');
  const bare = okQ(rawQueue({ model: false }));
  R.ok(pendingWeight(bare) === 415_000 && pendingWeight({ ...bare, truncated: true }) === null, 'with no model the pending weight is the listed rows\' own, and a cut list then has none');
  R.ok(t.note.includes('first 12 of 4,200 listed'), 'the chain cell names the cut');
}

/* ══ 6 · the strip ════════════════════════════════════════════════════════ */
R.group('6 · the eight figures, in the mockup\'s order, each with its source');
{
  const p = buildPage(input());
  const order = p.strip.map((c) => `${c.key}:${c.src}`).join(' ');
  R.ok(order === 'height:node mempool:node fee:node next:model hashrate:derived weight:network fill:model peers:network', `order and sources: ${order}`);
  const s = strip(p);
  R.ok(s.height.value === fI(H) && s.height.sub === 'tip · 41 s ago', `HEIGHT ${s.height.value}, "${s.height.sub}"`);
  const pw = 6 * 40_000 + 15_000 + 4 * 30_000 + 2 * 20_000;
  R.ok(s.mempool.value === '12' && s.mempool.sub === `${fKB(pw)} KB · old ${DASH}`, `MEMPOOL 12, "${s.mempool.sub}" (two of the twelve rows have no seen time)`);
  // Amendment 1, item 2: the age is the pool's only when every listed row has one, and says whose clock it is
  const aged = (source, every) => {
    const raw = rawQueue({ source });
    if (every) raw.txs.forEach((t) => { if (t.seen === null) t.seen = T0 - 10; });
    return strip(buildPage(input({ queue: { last: { answer: okQ(raw), at: T0 }, outcome: 'ok' } }))).mempool.sub.split(' KB · ')[1];
  };
  R.ok(aged('node', true) === 'old 5 m' && aged('node', false) === `old ${DASH}`, `every row timed by the node: "${aged('node', true)}"; one missing: "${aged('node', false)}", never the oldest of the rest`);
  R.ok(aged('first_seen', true) === 'first seen here 5 m ago' && aged('first_seen', false) === `first seen here ${DASH}`, `times that are this site's own sighting say so: "${aged('first_seen', true)}", "${aged('first_seen', false)}"`);
  // the twelve rates ascending; element floor(12/2) = 6th from zero
  const rates = [900_000, 850_000, 800_000, 750_000, 700_000, 650_000, 200_000, 190_000, 180_000, 170_000, 30_000, 30_000].sort((x, y) => x - y);
  const med = rates[6];
  R.ok(s.fee.value === fI(med) && s.fee.sub === `${(med * 3000 / 1e12).toFixed(6)} XMR / 3,000 wt`, `FEE ${s.fee.value} pcn/wt, "${s.fee.sub}"`);
  R.ok(s.next.value === '0:41' && s.next.sub === `of a ${fClk(SP)} mean`, `NEXT BLOCK ${s.next.value}, "${s.next.sub}" (the measured mean, ${SP} s)`);
  R.ok(s.hashrate.value === (7.7e11 / 120 / 1e9).toFixed(2) && s.hashrate.unit === 'GH/s', `HASHRATE ${s.hashrate.value} = difficulty ÷ target`);
  R.ok(s.weight.value === '300.0' && s.weight.sub === 'median · max 600.0 KB', `WEIGHT ${s.weight.value}, "${s.weight.sub}"`);
  R.ok(s.fill.value === String(Math.round(pw / 300_000 * 100)), `BLOCK FILL ${s.fill.value} % = pending ÷ median`);
  R.ok(s.peers.value === DASH && s.peers.sub === 'restricted RPC', 'PEERS is an em-dash and says "restricted RPC"');
  const boot = strip(buildPage(input({ blocks: [], difficulty: 0, weightMedian: 0, weightLimit: 0 })));
  R.ok(boot.height.value === DASH && boot.hashrate.value === DASH && boot.weight.value === DASH && boot.next.value === DASH,
    'with no chain data every chain figure is an em-dash, never 0');
}

/* ══ 7 · the ribbon ═══════════════════════════════════════════════════════ */
R.group('7 · the ribbon — queued, projected, now, eleven mined, the unlock line');
{
  const p = buildPage(input());
  const keys = p.ribbon.map((x) => x.key);
  const want = [String(H + 2), String(H + 1), 'now', ...Array.from({ length: 9 }, (_, k) => String(H - k)), 'unlock', String(H - 9), String(H - 10)];
  R.ok(keys.join(',') === want.join(','), `order: ${keys.slice(0, 4).join(',')} … unlock between conf ${CONF_UNLOCK - 1} and ${CONF_UNLOCK}`);
  const p7 = buildPage(input({ unlock: 7 }));
  R.ok(p7.ribbon.findIndex((x) => x.key === 'unlock') === 3 + 6 && p7.ribbon.find((x) => x.key === 'unlock').caption === 'unlock · 7 conf',
    'the unlock line is placed by the unlock depth it is given, not by a literal');
  const pr = kindOf(p, 'projected');
  R.ok(pr.size === fKB(255_000) && pr.txs === '6 tx' && pr.rate === fI(800_000) && pr.height === H + 1 && pr.words === 'projected · model',
    `projected: ${pr.size} KB · ${pr.txs} · ${pr.rate} med · height newest+1`);
  R.ok(pr.fees === fXMR([900, 850, 800, 750, 700, 650].reduce((s, r, i) => s + r * 1000 * (40_000 + i * 1000), 0)), `projected fees ${pr.fees} XMR`);
  R.ok(pr.fill === 255_000 / 600_000, 'projected fill = weight ÷ the limit');
  R.ok(pr.title.includes('every listed transaction is relayed') && pr.title.includes('no penalty is paid'), 'the model\'s assumptions are reachable from the projected slab');
  const mean = meanInterval(input().record);
  R.ok(pr.eta === `~${fClk(mean)} mean`, `the projected slab gives the measured mean (${pr.eta})`);
  // the brief's own number (≥ 30 rows), written here rather than read from the model, so a
  // change to MEAN_MIN_ROWS is a red rather than a fixture that moves with it
  const few = parseBlockRecord(rawRecord(recRows.slice(0, 29)));
  const enough = parseBlockRecord(rawRecord(recRows.slice(0, 30)));
  R.ok(few.count === 29 && meanInterval(few) === null && kindOf(buildPage(input({ record: few })), 'projected').eta === '~2:00 target'
    && meanInterval(enough) !== null && MEAN_MIN_ROWS === 30,
    'with 29 timed rows there is no mean and the target is named; with 30 there is a mean');
  R.ok(kindOf(buildPage(input({ record: null, target: 0 })), 'projected').eta === DASH, 'with neither a mean nor a target the wait is an em-dash, never a default');
  const pm = kindOf(buildPage(input({ agg: 'mean' })), 'projected');
  R.ok(pm.rate === fI(Math.floor(okQ().blocks[0].fees / 255_000)), `MEAN prints fees ÷ weight on the projected slab (${pm.rate})`);
  const q = kindOf(p, 'queued');
  R.ok(q.state === 'ok' && q.size === fKB(120_000 + 40_000) && q.txs === '6 tx waiting' && q.words === 'past the lip' && q.height === H + 2,
    `queued: ${q.size} KB, "${q.txs}", past the lip, height newest+2`);
  const empty = rawQueue({ rows: Array.from({ length: 3 }, (_, i) => ({ n: i + 1, block: 1, w: 1000, rate: 50_000, tier: 'slow', seen: T0 })) });
  R.ok(kindOf(buildPage(input({ queue: { last: { answer: okQ(empty), at: T0 }, outcome: 'ok' } })), 'queued').state === 'empty', 'nothing queued past block 1 is the empty form');
  R.ok(pr.band.ranks.length === 6 && pr.band.ranks.join('') === '001111' && q.band.total === 6,
    'bands: one dot per tx by tier, highest first; the queued band counts every tx it holds');
}

/* ══ 8 · mined slabs ══════════════════════════════════════════════════════ */
R.group('8 · mined slabs — node figures, fee rows, never a neighbour\'s value');
{
  const p = buildPage(input());
  const m0 = byH(p, H), m1 = byH(p, H - 1), m2 = byH(p, H - 2), m3 = byH(p, H - 3), m4 = byH(p, H - 4);
  R.ok(m0.size === '20.0' && m0.txs === '5 tx' && m0.conf === 1 && m0.age === '41 s ago' && m0.delta === fClk(SP),
    `H: ${m0.size} KB · ${m0.txs} · conf ${m0.conf} · ${m0.age} · Δ ${m0.delta}`);
  R.ok(m0.fees === fXMR(500_000_000) && m0.rate === fI(40_000), `H: fees ${m0.fees} XMR, rate ${m0.rate} pcn/B (the fee row's median)`);
  R.ok(byH(buildPage(input({ agg: 'mean' })), H).rate === fI(Math.floor(500_000_000 / 10_000)), 'MEAN prints fees ÷ bytes on a mined slab');
  R.ok(m1.rate === 'empty' && m1.band.total === 0, 'a block with no transactions reads "empty"');
  R.ok(m2.fees === DASH && m2.rate === DASH && m2.band === null && m2.payouts === null && m2.audit === null,
    'H−2 has no fee row and no record row: em-dashes and no band, never a neighbour\'s value');
  R.ok(m3.fees === fXMR(80_000_000), 'H−3 keeps its own fee row');
  R.ok(m4.delta === DASH, 'a Δ that is not positive is an em-dash');
  R.ok(m1.payouts === '717 payouts' && m0.payouts === '1 payout', 'payouts come from the block record');
  R.ok(m0.band.ranks.join('') === '00123' && m0.band.total === 5,
    `mined bands come from n3..n0, highest tier first (${m0.band.ranks.join('')})`);
  R.ok(m0.heat > 0 && m0.heat === heatOf(40_000) && byH(p, H - 2).heat === null, `heat is from the fee row's median rate (${m0.heat.toFixed(3)}), and none with no row`);
  R.ok(m0.label.endsWith('by fee tier 2 fastest, 1 fast, 1 normal, 1 slow') && !m2.label.includes('tier'), 'the band is in the slab\'s label in words, and absent with no fee row');
  const qOff = buildPage(input({ queue: { last: null, outcome: 'failed' } }));
  const fOff = buildPage(input({ fees: null }));
  R.ok(byH(qOff, H).rate === m0.rate && byH(qOff, H).fees === m0.fees && kindOf(fOff, 'projected').rate === kindOf(p, 'projected').rate
    && strip(fOff).fee.value === strip(p).fee.value,
    'two rate bases: mined rates ignore the queue, pending rates ignore the fee rows');
  R.ok(m0.fill === 20_000 / 600_000, 'fill = weight ÷ the limit');
  R.ok(p.medianAt === 0.5 && buildPage(input({ weightMedian: 150_000 })).medianAt === 0.25 && buildPage(input({ weightMedian: 0 })).medianAt === null
    && buildPage(input({ weightLimit: 0 })).medianAt === null, 'the dashed median line sits at median ÷ limit, and is absent when either is unknown');
  const noLimit = byH(buildPage(input({ weightLimit: 0 })), H);
  R.ok(noLimit.fill === null, 'with no limit there is no fill, not a full or an empty one');
  const off = buildPage(input({ record: null, fees: null }));
  R.ok(mined(off).every((x) => x.fees === DASH && x.rate === DASH && x.payouts === null && x.audit === null && x.band === null),
    'both record feeds unavailable: every fee, rate, payout, audit and band is absent');
  R.ok(!JSON.stringify(p).includes('PoolNameMustNotAppear'), 'no pool name reaches the page model');
  R.ok(tierRank('fastest') === 0 && tierRank('slow') === 3, 'tier rank 0 is the highest tier');
}

/* ══ 9 · the audit marks ══════════════════════════════════════════════════ */
R.group('9 · ▲ added ▼ left out — recorded, session, and which one wins');
{
  const p = buildPage(input());
  const r1 = byH(p, H - 1).audit;
  R.ok(r1.src === 'recorded' && r1.up === '4' && r1.down === '2', `recorded: ▲ = pulled + unseen (1 + 3 = ${r1.up}), ▼ = left_out (${r1.down})`);
  R.ok(r1.title.includes('projected 12') && r1.title.includes('matched 10') && r1.title.includes('left out 2') && r1.title.includes('pulled 1') && r1.title.includes('unseen 3') && r1.title.includes('40 s old') && r1.title.includes('recorded'),
    'the title gives all five numbers, the projection\'s age and which audit it is');
  R.ok(byH(p, H).audit === null, 'six null columns: no mark');
  const r3 = byH(p, H - 3).audit;
  R.ok(r3.up === DASH && r3.down === '0', 'pulled and unseen null: ▲ is an em-dash');
  const session = { projected: 9, matched: 6, leftOut: 3, pulled: 2, unseen: 1, age: 12 };
  const ps = byH(buildPage(input({ sessionAudits: new Map([[H - 1, session]]) })), H - 1).audit;
  R.ok(ps.src === 'session' && ps.up === '3' && ps.down === '3' && ps.title.includes('this session'), 'the session audit wins over the recorded one');
}

/* ══ 10 · the session audit IS the recorder's rule ════════════════════════ */
R.group('10 · auditSession ≡ auditBlock (api/_record-core.js) on shared fixtures');
{
  const answer = okQ();
  /** The same projection as the recorder's `projectQueue` would hand `snapshot`. */
  const recProjection = (a) => ({ ordered: a.rows.map((r) => ({ key: r.txid, block: r.block })), blocks: a.blocks });
  const norm = (x) => x && { projected: x.projected, matched: x.matched, left_out: x.left_out ?? x.leftOut, pulled: x.pulled, unseen: x.unseen, age: x.age };
  const same = (label, a, minedIds, { partial = false, t1 = T0 + 20, blockHeight = H + 1 } = {}) => {
    const snap = core.snapshot(recProjection(a), H + 1, T0, []);
    if (partial) snap.partial = true;
    const rec = norm(core.auditBlock(snap, blockHeight, minedIds, t1));
    const ses = norm(auditSession(projectionOf(a, H + 1, T0), blockHeight, minedIds, t1));
    R.ok(JSON.stringify(rec) === JSON.stringify(ses), `${label}: recorder ${JSON.stringify(rec)} = session ${JSON.stringify(ses)}`);
    return ses;
  };
  const normal = same('an ordinary block', answer, [id(1), id(2), id(3), id(101), 'ab'.repeat(32)]);
  R.ok(normal && normal.matched === 3 && normal.left_out === 3 && normal.pulled === 1 && normal.unseen === 1, 'and the counts are the expected 3 / 3 / 1 / 1');
  const part = same('a partial projection', okQ(rawQueue({ truncated: true })), [id(1), id(101), 'cd'.repeat(32)], { partial: true });
  R.ok(part && part.pulled === null && part.unseen === null && part.matched === 1, 'a partial projection leaves pulled and unseen null');
  const incomplete = auditSession(projectionOf(okQ(rawQueue({ complete: false })), H + 1, T0), H + 1, [id(1)], T0 + 20);
  R.ok(incomplete && incomplete.pulled === null, '`pool_complete !== true` makes the session projection partial');
  same('an empty block', answer, []);
  same('a block nothing matched', answer, ['ef'.repeat(32), '01'.repeat(32)]);
  same('a projection for another block', answer, [id(1)], { blockHeight: H + 2 });
  same('a projection 151 s old', answer, [id(1)], { t1: T0 + 151 });
  same('a mined id that cannot be read', answer, [id(1), 42]);
  R.ok(projectionOf(okQ(rawQueue({ model: false })), H + 1, T0) === null, 'an answer with no model projects nothing');
}

/* ══ 11 · which projection a block is audited against ═════════════════════ */
R.group('11 · pickProjection — the block that directly follows the projection');
{
  const before = projectionOf(okQ(), H + 1, T0);                       // listed the block's txs
  const after = projectionOf(okQ(rawQueue({ rows: [{ n: 300, block: 1, w: 1000, rate: 1, tier: 'slow', seen: T0 }] })), H + 1, T0 + 10); // the pool after the block
  const mined = [id(1), id(2)];
  R.ok(pickProjection([before, after], H + 1, mined, T0 + 20) === before, 'the latest projection that still lists a mined id is used');
  R.ok(pickProjection([before, after], H + 1, [], T0 + 20) === after, 'for an empty block, the latest projection');
  R.ok(pickProjection([after], H + 1, mined, T0 + 20) === null, 'when no projection lists any mined id, no session audit');
  R.ok(pickProjection([before], H + 2, mined, T0 + 20) === null, 'a projection for H+1 never audits H+2');
  R.ok(pickProjection([before], H + 1, mined, T0 + 151) === null, 'a projection past 150 s audits nothing');
}

/* ══ 12 · formatting and the forecast ═════════════════════════════════════ */
R.group('12 · formatters and the forecast');
{
  R.ok(fI(1234567) === '1,234,567' && fI(999) === '999' && fKB(287_654) === '287.7' && fXMR(1_234_567_890) === '0.0012' && fXMR(30_000_000) === '<0.0001' && fXMR(50_000_000) === '0.0001' && fXMR(0) === '0.0000'
    && fAge(41) === '41 s' && fAge(240) === '4 m' && fAge(7300) === '2 h' && fClk(122) === '2:02',
    'fI · fKB · fXMR · fAge · fClk port the mockup\'s arithmetic');
  const f = buildPage(input()).forecast;
  R.ok(f.kind === 'cells' && f.cells.length === 8, 'eight forecast cells');
  R.ok(f.cells[0].floor === fI(650_000) && f.cells[0].weight === '255 KB' && f.cells[1].floor === fI(170_000)
    && f.cells[2].floor === DASH && f.cells[2].weight === 'empty',
    `+1 ${f.cells[0].floor} · ${f.cells[0].weight}; +3 ${f.cells[2].floor} · ${f.cells[2].weight}`);
}

/* ══ 13 · the page's source ═══════════════════════════════════════════════ */
R.group('13 · source — no replay data, no network in the model, no pool names');
{
  const dir = new URL('./src/moneromempool/', import.meta.url);
  const files = readdirSync(dir).filter((f) => /\.(ts|tsx|css)$/.test(f));
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  const code = Object.fromEntries(files.map((f) => [f, strip(readFileSync(new URL(f, dir), 'utf8'))]));
  // the mockup's replay data: its price, its mean, its block heights and its M / LIM
  const REPLAY = [/623\.87/, /121\.832/, /\b3798\d{3}\b/, /\b3811479\b/, /\b300_?000\b/, /\b600_?000\b/, /\b320_?000\b/, /\b4_?000_?000\b/, /2:02/];
  const hits = Object.entries(code).flatMap(([f, s]) => REPLAY.filter((rx) => rx.test(s)).map((rx) => `${f} ${rx}`));
  R.ok(hits.length === 0, 'no number from the mockup\'s replay data appears in src/moneromempool/', hits.join(', '));
  R.ok(!/fetch\(|getJSON|XMLHttpRequest|Date\.now|performance\.now/.test(code['model.ts']), 'model.ts makes no request and reads no clock');
  R.ok(!/\.pool\b|pool_name/.test(code['model.ts'] + code['mm.tsx']), 'neither the model nor the page reads a pool name');
  R.ok(!/Math\.random/.test(Object.values(code).join('\n')), 'no Math.random()');
  // walk the sheet: every selector outside @keyframes must start at the root class
  const css = readFileSync(new URL('moneromempool.css', dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = [];
  const sels = [];
  let from = 0;
  for (let k = 0; k < css.length; k++) {
    const ch = css[k];
    if (ch === '{') {
      const pre = css.slice(from, k).trim();
      if (pre.startsWith('@')) stack.push(/^@keyframes/.test(pre) ? 'kf' : 'at');
      else { if (!stack.includes('kf')) sels.push(...pre.split(',').map((x) => x.trim())); stack.push('rule'); }
      from = k + 1;
    } else if (ch === '}') { stack.pop(); from = k + 1; }
    else if (ch === ';' && stack[stack.length - 1] !== 'rule') from = k + 1;
  }
  const loose = sels.filter((x) => !/^\.mm(?![\w-])/.test(x));
  R.ok(sels.length > 40 && loose.length === 0, `every one of ${sels.length} selectors in moneromempool.css starts at .mm`, loose.slice(0, 5).join(' | '));
}

/* ══ 14 · the wire the API really sends ═══════════════════════════════════ */
R.group('14 · contract — the API\'s own shapers, through the page\'s parsers');
{
  const xmr = require('../api/xmr.js');
  const wire = (x) => JSON.parse(JSON.stringify(x));
  const NODE_TIERS = [20_000, 80_000, 320_000, 4_000_000];
  const qrow = (n, over = {}) => ({ txid: id(n), blob_size: 2000, weight: 2000, fee: (900_000 - n * 1000) * 2000, fee_rate: 0, receive_time: T0 - n, first_seen_here: null, double_spend_seen: false, ...over });
  const read = (rows, over = {}) => ({ info: { block_weight_limit: 600_000 }, tiers: NODE_TIERS, txs: rows, parts: rows.map((r) => ({ row: r, inputs: 2, outputs: 2 })),
    listAvailable: true, poolSource: 'pool', receiveTimeSource: 'node', poolComplete: true, ...over });
  const rows = Array.from({ length: 400 }, (_, i) => qrow(i + 1));
  const live = parseQueue(wire(xmr.shapeQueue(read(rows))));
  R.ok(live.ok && live.answer.rows.length === 400 && live.answer.blocks[0].txCount > 0 && live.answer.model.medianWeight === 300_000 && live.answer.model.assumptions.length > 0
    && buildPage(input({ queue: { last: { answer: live.answer, at: T0 }, outcome: 'ok' } })).queue.kind === 'live',
    `shapeQueue's answer parses whole (${live.ok ? `${live.answer.rows.length} rows, block 1 holds ${live.answer.blocks[0].txCount}` : live.why})`);
  const sighted = parseQueue(wire(xmr.shapeQueue(read(rows, { receiveTimeSource: 'first_seen' }))));
  R.ok(live.answer.seenSource === 'node' && sighted.ok && sighted.answer.seenSource === 'first_seen', '`receive_time_source` arrives as the API sends it');
  const cut = parseQueue(wire(xmr.shapeQueue(read(Array.from({ length: 1700 }, (_, i) => qrow(i + 1, { fee: 40_000 * 2000 }))))));
  R.ok(cut.ok && cut.answer.truncated && buildPage(input({ queue: { last: { answer: cut.answer, at: T0 }, outcome: 'ok' } })).strip[1].sub === 'first 1,500 of 1,700',
    'its cut list parses, and the strip says "first 1,500 of 1,700"');
  const gone = parseQueue(wire(xmr.shapeQueue({ ...read([]), listAvailable: false })));
  R.ok(!gone.ok && gone.why === 'unlisted', 'its unavailable answer (every list null) reads as unlisted');
  const nolimit = parseQueue(wire(xmr.shapeQueue(read(rows, { info: {} }))));
  R.ok(nolimit.ok && nolimit.answer.model === null, 'its answer with no weight limit parses with no model');
  const idle = parseQueue(wire(xmr.shapeQueue(read([]))));
  R.ok(idle.ok && buildPage(input({ queue: { last: { answer: idle.answer, at: T0 }, outcome: 'ok' } })).strip[1].value === '0', 'an empty pool is a measured 0, not an em-dash');

  const hdr = (h) => ({ height: h, timestamp: ts(h), block_weight: 20_000, num_txes: 5, reward: 6e11, difficulty: 7e11 });
  const blob = core.newBlocks();
  blob.rows = [core.blockRow(hdr(H - 1), 3, { projected: 6, matched: 5, left_out: 1, pulled: 2, unseen: 0, age: 9 }, T0), core.blockRow(hdr(H), 1, null, T0)];
  const env = core.blockEnvelope(blob, null);
  const rec = env && parseBlockRecord(wire(env));
  R.ok(rec && rec.rows.get(H - 1).audit.pulled === 2 && rec.rows.get(H - 1).payouts === 3 && rec.rows.get(H).audit === null, 'blockEnvelope parses: payouts, an audit, and a block with none');
  R.ok(parseBlockRecord(wire(core.blockDegraded())) === null && parseBlockFees(wire(core.feeDegraded())) === null, 'both degraded envelopes read as unavailable');
  const fb = core.newFees();
  fb.rows = [core.feeRow(H - 1, [], NODE_TIERS), core.feeRow(H, [{ fee: 30_000 * 1500, size: 1500 }, { fee: 40_000 * 1500, size: 1500 }, { fee: 5_000_000 * 1500, size: 1500 }], NODE_TIERS)];
  const fe = parseBlockFees(wire(core.feeEnvelope(fb)));
  R.ok(fe && fe.rows.get(H).n.join() === '2,0,0,1' && fe.rows.get(H).rateMedian === 40_000 && fe.rows.get(H - 1).txs === 0, 'feeEnvelope parses: tier counts slow to fastest, the median, and an empty block');
}

process.exit(R.finish());
