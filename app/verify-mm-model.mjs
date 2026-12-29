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

   Sections 15 to 21 (MM-2, XMRIRISH-20261221-31) hold the projected-block cell's
   arithmetic, `src/moneromempool/field.ts`, to this file's own: the drawn set,
   the seats, the labels, the tile columns, what flies, the hash and the words.
   WHAT THEY CANNOT SEE: the painting. `verify-mm` counts its frames and reads
   its labels; how it looks was judged by rendering and looking.

   Sections 22 to 28 (MM-3, XMRIRISH-20261222-32) hold what the fee tiers, the
   pending table, find, the tracked lane, the waiting grains and the marks decide
   (`list.ts`, `track.ts` and `field.ts`) to words and figures written out here.
   WHAT THEY CANNOT SEE: whether the page draws and asks what these decide.
   `verify-mm-list` does that in a browser.

   Sections 29 to 34 (MM-4, XMRIRISH-20261222-36) do the same for who mined a block
   (`who.ts`), the first sightings (`seen.ts`), the wait when two blocks come
   together, and what the inspector says (`insp.ts`, `track.ts`). Its pages, its
   focus and its requests are `verify-mm-insp`'s.

   Sections 35 to 41 (MM-5, XMRIRISH-20261223-37) hold what the six cells round the
   tiers and the table show: the recorder's two series (`past.ts`), and the wait, the
   payouts, the intervals, the new coins and the nodes (`cells.ts`). Their SHAPES are
   held as well: a path is taken apart here, and its areas are measured against the
   figures it was drawn from. `verify-mm-cells` reads the page.

   Sections 42 to 48 (MM-5b, XMRIRISH-20261223-40) hold the six pictures of a transaction
   (`pics.ts`): what each of them lays is taken apart as well, standing and at some moments
   of its run. Then what is read for them and for a block (`track.ts`, `insp.ts`), since
   when each transaction waits (`seen.ts`), and the line in the strata (`past.ts`).
   WHAT THEY CANNOT SEE: that the page asks, draws and stops as it should, which is
   `verify-mm-pics`'s, and how a picture looks.

   Sections 49 to 51 (MM-6a, XMRIRISH-20261224-43) hold the locks that a block's weights
   name (`track.ts`), the node's own record field by field (`given.ts`), and what the
   page's address names and becomes (`address.ts`). The page's requests, its fold-out and
   its history are `verify-mm-list`'s, `verify-mm-pics`'s and `verify-mm-insp`'s.

   Every fixture is a literal. Nothing here is random and nothing reads a clock. */

import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { makeReporter } from './verify-reporter.mjs';
import {
  DASH, QUEUE_STALE_S, QUEUE_MAX_AGE_S, MEAN_MIN_ROWS, RIBBON_MINED, RECORD_MAX_AGE_S,
  BLOCK_FIELDS, FEE_FIELDS,
  parseQueue, parseBlockRecord, parseBlockFees, freshFeed, meanInterval, meanOver,
  projectionOf, auditSession, pickProjection, oldestSeen, pendingWeight, poolNote, queueStatus, buildPage,
  fI, fKB, fXMR, fAge, fClk, heatOf, tierRank,
} from './src/moneromempool/model.ts';
import {
  PAD, TILE_COLS,
  drawnSet, geometryOf, seatOf, strengthOf, txAtSeat, nextEndRows, labelTops, tileParts, flightList, layoutHash,
  restWords, stateWord, figuresOf, faceLabel, pointWords, waitingSet, waitWords, waitOver, waitWord, joinSeat, markTops, placeBeside, placeAt, runBox,
} from './src/moneromempool/field.ts';
import {
  DEFAULT_SHAPE, MORE_ROWS, TX_SHAPES,
  buildTiers, rateIn, costOf, fFee, fUSD, buildGroups, shownOf, openedFor, rateBar, pendingFees, rangeWords, sentenceOf, changedSince, changedWords, seenBy,
} from './src/moneromempool/list.ts';
import {
  FIND_WARNING, FIND_WORDS,
  readEntry, gaugeOf, failedWords, findHere, manyWords, noneHereWords, aheadWords, parseFoundBlock, parseChainTx, blockWords, pendingWords, chainWords, isUnlocked,
  laneAdd, laneSee, lastOf, askDue, laneState, lockDue, measuresOf, seenAt, sightedWords, railOf, laneNews, parseRings, parseWeights, weighedIn,
  blockFacts, confirmationsOf, droppedWords, fUTC, keepRead, lockWords, replaced,
} from './src/moneromempool/track.ts';
import { ATTR_FIELDS, CLAIM_FIELDS, MARK_WORDS, namesDue, parseNames, payoutWords, whoMined, whoWords } from './src/moneromempool/who.ts';
import { NO_SIGHTINGS, parseFirst, sighted } from './src/moneromempool/seen.ts';
import {
  MOSAIC_COLS, blockSeat, curveMarks, curveScale, curveSteps, curveY, dotsOf, fBand, fDur, fExact, feeRowWords, fewWords, fieldTiles, funnelOf, gq, intervalWords, mosaicOf, mosaicShapes, nextFacts,
  coinsOf, filledOf, rctWords, rewardOf, seatWords, slotsOf, tierAt, tileWords, unlockOf, weighedRows,
} from './src/moneromempool/insp.ts';
import {
  DAY_FIELDS, FORKS, HOUR_FIELDS, HOUR_GAP_S, POOL_FIELDS, SEED_FIELDS,
  acrossOf, blocksWithin, clockTicks, fDay, fDifficulty, fHM, fHash, hourAt, hourWords, hoursArt, hoursEnd, lastHours, marksOf, nearest, onLog, ownReading, parseChainRecord, parsePoolRecord, pastGaps,
  readDue, roomFor, stayOf, stayWords, strataArt, strataEnd, strataNote, strataOf, strataTop, stratumAt, stratumId, stratumWords, targetAt, untilOf, yearWords, yearsArt, yearsOf, yearsTop,
} from './src/moneromempool/past.ts';
import {
  LONG_S,
  barsArt, beatsOf, bubbleAt, bubblePath, bySize, cadenceOf, clusterIn, dialOf, fGap, fPay, gapWords, gapsOf, nodeRows, packing, payoutBlock, shadeOf, stairsArt, stairsOf, stepWords, waitOf, widerOf,
} from './src/moneromempool/cells.ts';
import {
  AGE_MARKS, PIC_H,
  agesArt, agesOf, agesWords, binOf, byFeeWords, fBack, feeName, fogArt, grainsOf, onScale, orbitsOf, outsArt, outsName, poolStrip, receiptArt, ringsArt, ringsName, statusArt, stripArt, stripOf,
} from './src/moneromempool/pics.ts';
import { givenOf, textOf } from './src/moneromempool/given.ts';
import { addressOf, isNamed, namedIn, stepsTo } from './src/moneromempool/address.ts';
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
  R.ok(m2.fees === DASH && m2.rate === DASH && m2.band === null && m2.audit === null,
    'H−2 has no fee row and no record row: em-dashes and no band, never a neighbour\'s value');
  R.ok(m3.fees === fXMR(80_000_000), 'H−3 keeps its own fee row');
  R.ok(m4.delta === DASH, 'a Δ that is not positive is an em-dash');
  R.ok(input().record.rows.get(H - 1).payouts === 717 && !JSON.stringify(mined(p)).includes('payout'), "a block's payouts are in its record, for the inspector, and on no slab");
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
  R.ok(mined(off).every((x) => x.fees === DASH && x.rate === DASH && x.audit === null && x.band === null),
    'both record feeds unavailable: every fee, rate, audit and band is absent');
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
  R.ok(!/pool_name|\bsources\b|viewKey/.test(Object.values(code).join('\n')), "and no file of the page reads `pool_name`, the claims' `sources` or a view key");
  R.ok(!/Math\.random/.test(Object.values(code).join('\n')), 'no Math.random()');
  R.ok(files.includes('Field.tsx') && !/(fill|stroke)Text/.test(Object.values(code).join('\n')), 'no text is drawn on a canvas: neither fillText nor strokeText');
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

/* ══ 15-21 · the projected block (field.ts) ═══════════════════════════════ */
const LIMIT = 600_000;
const MEDIAN = 300_000;
/** A label's 16 px line and the 2 px that keep it off the next. */
const LABEL = 18;
const row = (n, block, w, rate, tier = 'normal') => ({ n, block, w, rate, tier, seen: T0 - 60 });
const answerOf = (o = {}) => {
  const q = parseQueue(rawQueue(o));
  if (!q.ok) throw new Error(`fixture does not parse: ${q.why}`);
  return q.answer;
};
/** The vessel at 1440, 1000 and 390 px of window, as the page lays it out. */
const VESSELS = [[455, 520], [932, 400], [334, 300]];
/** The mockup's pitch for each: floor(sqrt(width × 0.86 × height ÷ grains)), at least 4; the phone's narrowed by a half to fit. */
const PITCHES = [5, 6, 3.5];
const plain = answerOf();
const light = (n, block, from, w = 3_000) => Array.from({ length: n }, (_, i) => row(from + i, block, w, 900_000 - i, ['fastest', 'fast', 'normal', 'slow'][i % 4]));
const full = answerOf({ rows: [...light(100, 1, 1), ...light(100, 2, 1001)] });                    // exactly the limit
const heavy = answerOf({ rows: [...light(110, 1, 1), ...light(80, 2, 1001)] });                    // block 1 at 330,000

R.group('15 · the drawn set — block, then arrival order, up to the limit');
{
  // the queue model skips what does not fit block 1, so a row of block 2 can pay more than the last of block 1
  const mixed = answerOf({ rows: [row(1, 1, 200_000, 900_000), row(2, 2, 150_000, 800_000), row(3, 1, 50_000, 700_000), row(4, null, 10_000, 600_000), row(5, 2, 90_000, 500_000)] });
  const d = drawnSet(mixed);
  R.ok(d.txs.map((t) => t.id).join() === [1, 3, 2, 5, 4].map(id).join() && d.txs.map((t) => t.block).join() === '1,1,2,2,',
    'rows are ordered by block, then as they came: a richer row of block 2 stands behind block 1', d.txs.map((t) => t.block).join());
  R.ok(d.txs.map((t) => `${t.start}+${t.n}`).join() === '0+2000,2000+500,2500+1500,4000+900,4900+100' && d.grains === 5000 && d.nextGrains === 2500 && d.weight === 500_000,
    'a grain is 100 weight units, and each transaction starts where the one before it ended', d.txs.map((t) => `${t.start}+${t.n}`).join());
  R.ok(d.rest.txs === 0 && restWords(d) === '', 'a pool under the limit has nothing past the collar');
  const tiny = drawnSet(answerOf({ rows: [row(1, 1, 12, 5), row(2, 1, 1_449, 4), row(3, 1, 1_451, 3)] }));
  R.ok(tiny.txs.map((t) => t.n).join() === '1,14,15', 'at least one grain for each transaction, else the nearest hundred', tiny.txs.map((t) => t.n).join());

  const over = drawnSet(answerOf({ rows: [...light(100, 1, 1), ...light(80, 2, 1001), row(3001, 3, 50_000, 90_000), row(3002, 3, 20_000, 80_000), row(3003, null, 44_000, 70_000), row(3004, null, 170_000, 60_000), row(3005, null, 5_000, 50_000)] }));
  R.ok(over.txs.length === 181 && over.weight === 590_000 && over.txs.every((t) => t.block !== null) && over.rest.txs === 4 && over.rest.weight === 239_000,
    `a pool past the limit is drawn up to it, and a later, lighter one is not moved forward to fill the gap (${over.txs.length} tx, ${fKB(over.weight)} KB)`, JSON.stringify(over.rest));
  R.ok(restWords(over) === '+239.0 KB past the collar · 4 tx', 'the rest is said in words, its weight and its count', restWords(over));
  const exact = drawnSet(full);
  R.ok(exact.txs.length === 200 && exact.weight === LIMIT && exact.rest.txs === 0, 'a pool of exactly the limit is drawn whole');

  const cut = drawnSet(answerOf({ truncated: true }));
  R.ok(cut.rest.unlisted && cut.rest.txs === 4_200 - 12 && restWords(cut) === '+0.0 KB not listed · 4,188 tx', `a cut list says "not listed", not "past the collar" ("${restWords(cut)}")`);
  const deep = drawnSet(answerOf({ rows: [...light(100, 1, 1), ...light(100, 2, 1001), row(3001, 3, 9_000, 90_000)], truncated: true }));
  R.ok(!deep.rest.unlisted && restWords(deep) === '+9.0 KB past the collar · 4,000 tx', 'a cut list that did reach the collar says "past the collar"', restWords(deep));
  const raw = rawQueue();
  raw.blocks[0].tx_count = 9;
  raw.truncated = true;
  raw.txs_total = 15;
  R.ok(drawnSet(parseQueue(raw).answer).nextGrains === null && drawnSet(plain).nextGrains === 2550, 'a list cut inside block 1 gives no end for block 1');
  R.ok(drawnSet(answerOf({ model: false })) === null, 'with no model there is nothing to draw');
  const none = drawnSet(answerOf({ rows: [] }));
  R.ok(none.txs.length === 0 && none.grains === 0 && none.nextGrains === 0, 'an empty pool is an empty set, not a missing one');
  const na = drawnSet(answerOf({ rows: [row(1, 1, 3_000, 9, null), row(2, 1, 3_000, 8, 'slow'), row(3, 1, 3_000, 7, 'fastest')] }));
  R.ok(na.txs.map((t) => t.rank).join() === ',3,0', 'a null tier stays null: never the lowest one', na.txs.map((t) => String(t.rank)).join());
}

R.group('16 · the block face — every seat, at the three vessel sizes');
for (const [k, [w, h]] of VESSELS.entries()) {
  const d = drawnSet(full);
  const g = geometryOf(w, h, MEDIAN, LIMIT, d.grains);
  // this gate's own arithmetic, from the pitch alone
  const cols = Math.floor((w - 22) / g.pitch);
  const at = (i) => { const r = Math.floor(i / cols); const k = i % cols; return [8 + ((r % 2 ? cols - 1 - k : k) + 0.5) * g.pitch, h - 8 - (r + 0.5) * g.pitch]; };
  const seats = Array.from({ length: d.grains }, (_, i) => seatOf(g, i));
  const off = seats.findIndex((s, i) => Math.abs(s.x - at(i)[0]) > 1e-9 || Math.abs(s.y - at(i)[1]) > 1e-9);
  R.ok(g.pitch === PITCHES[k] && g.cols === cols && off === -1 && new Set(seats.map((s) => `${s.x},${s.y}`)).size === 6000, `${w}×${h}: 6,000 grains take 6,000 seats of ${cols} columns, at this gate's own coordinates (pitch ${g.pitch})`, `seat ${off}`);
  const half = g.pitch / 2;
  R.ok(seats.every((s) => s.x - half >= PAD.l && s.x + half <= w - PAD.r && s.y - half >= PAD.t && s.y + half <= h - PAD.b), `${w}×${h}: none of a full vessel's grains leaves it`);
  R.ok(seats.every((s, i) => i === 0 || Math.abs(s.x - seats[i - 1].x) + Math.abs(s.y - seats[i - 1].y) === g.pitch), `${w}×${h}: rows alternate, so each seat touches the one before it`);
  R.ok(Math.abs(h - 8 - g.lipY - Math.ceil(3000 / cols) * g.pitch) < 1e-9 && Math.abs(h - 8 - g.colY - Math.ceil(6000 / cols) * g.pitch) < 1e-9 && g.colY - PAD.t >= LABEL,
    `${w}×${h}: the lip is at the median's row and the collar at the limit's, with a label's height above it`, `${g.lipY} ${g.colY}`);
  // by height in the vessel, from the seat's own y: five steps up to the collar, an odd start one step fainter
  const strength = (i, start) => { const up = (h - 8 - at(i)[1]) / (Math.ceil(6000 / cols) * g.pitch); return 0.96 - 0.11 * Math.min(4, Math.floor((1 - up) * 5) + (start % 2)); };
  const pale = seats.findIndex((_, i) => [0, 1].some((s) => Math.abs(strengthOf(g, s, i) - strength(i, s)) > 1e-9));
  R.ok(pale === -1 && strengthOf(g, 0, 0) < 0.53 && strengthOf(g, 0, 5999) > 0.95, `${w}×${h}: a grain's strength rises from the floor to the collar in five steps, an odd transaction one step fainter`, `seat ${pale}`);
  const wrong = d.txs.filter((t) => [t.start, t.start + t.n - 1].some((i) => { const s = seatOf(g, i); return txAtSeat(g, d, s.x, s.y)?.id !== t.id; }));
  R.ok(wrong.length === 0 && txAtSeat(g, d, 2, h - 20) === null && txAtSeat(g, d, w / 2, h - 2) === null && txAtSeat(g, drawnSet(plain), w / 2, g.colY + 2) === null, `${w}×${h}: the transaction under each first and last grain is found, and none outside them`, `${wrong.length} wrong`);
}
{
  const d = drawnSet(answerOf({ rows: [row(1, 1, 200_000, 900_000), row(2, 2, 150_000, 800_000), row(3, 1, 50_000, 700_000)] }));
  const low = d.txs.filter((t) => t.block === 1).flatMap((t) => [t.start + t.n - 1]);
  const up = d.txs.filter((t) => t.block === 2).map((t) => t.start);
  R.ok(Math.max(...low) < Math.min(...up), 'no row of block 2 is seated below one of block 1, whatever it pays');
  // many light transactions round up to more grains than the limit's own seats
  const dust = drawnSet(answerOf({ rows: Array.from({ length: 3750 }, (_, i) => row(i + 1, 1 + Math.floor(i / 1875), 160, 9_000 - i)) }));
  const g = geometryOf(334, 300, MEDIAN, LIMIT, dust.grains);
  const top = seatOf(g, dust.grains - 1);
  R.ok(dust.grains === 7500 && top.y - g.pitch / 2 >= PAD.t, `rounding up never pushes a grain out: ${dust.grains} grains against 6000 seats under the collar`, `y ${top.y}`);
}

R.group('17 · where block 1 ends, and the labels');
{
  const ends = (a, [w, h]) => { const d = drawnSet(a); const g = geometryOf(w, h, MEDIAN, LIMIT, d.grains); return { d, g, rows: nextEndRows(g, d) }; };
  for (const v of VESSELS) {
    const a = ends(heavy, v);
    const t = labelTops(a.g, a.rows);
    R.ok(a.rows === Math.ceil(3300 / a.g.cols) && t.endY !== null && t.endY < a.g.lipY && Math.abs(v[1] - 8 - t.endY - a.rows * a.g.pitch) < 1e-9, `${v.join('×')}: block 1 at 330.0 KB ends above the lip (row ${a.rows} against ${a.g.lipRows})`, JSON.stringify(t));
    const b = ends(plain, v);
    R.ok(b.rows === Math.ceil(2550 / b.g.cols) && labelTops(b.g, b.rows).endY > b.g.lipY, `${v.join('×')}: at 255.0 KB it ends below the lip`);
  }
  const g = geometryOf(455, 520, MEDIAN, LIMIT);
  const at = (n) => nextEndRows(g, { nextGrains: n });
  R.ok(at(g.cols * (g.lipRows - 1)) === null && at(g.cols * (g.lipRows + 1)) === null && at(g.cols * (g.lipRows - 2)) === g.lipRows - 2 && at(g.cols * (g.lipRows + 2)) === g.lipRows + 2,
    'the line shows from two grain rows away from the lip, not at one');
  R.ok(at(0) === null && at(null) === null, 'an empty block 1, or one the list cut, has no line');
  // every end from an empty block to one at the limit, at every size: no two labels share a line
  const bad = [];
  let n = 0;
  for (const [w, h] of VESSELS) {
    const k = geometryOf(w, h, MEDIAN, LIMIT);
    for (let r = 1; r <= k.colRows; r++) {
      const e = nextEndRows(k, { nextGrains: r * k.cols });
      const t = labelTops(k, e);
      const tops = [t.lip, t.collar, t.rest, ...(t.end === null ? [] : [t.end])].sort((x, y) => x - y);
      n++;
      if (tops[0] < 5 || tops.some((y, i) => i && y - tops[i - 1] < LABEL) || tops[tops.length - 1] + LABEL > h) bad.push(`${w}×${h} row ${r}: ${tops.map(Math.round).join(',')}`);
    }
  }
  R.ok(n > 100 && bad.length === 0, `over ${n} ends of block 1, no two of the four labels share a line and none leaves the vessel`, `${bad.length}: ${bad.slice(0, 4).join(' | ')}`);
}

R.group('18 · the tiles face — 40 columns of 1/20 median');
{
  const d = drawnSet(full);
  const parts = tileParts(d);
  const own = [];
  let cum = 0;
  d.txs.forEach((t, tx) => { let left = t.weight; while (left > 0) { const col = Math.floor(cum / 15_000); const h = Math.min(left, 15_000 * (col + 1) - cum); own.push(`${tx}:${col}:${cum - col * 15_000}:${h}`); cum += h; left -= h; } });
  R.ok(parts.map((p) => `${p.tx}:${p.col}:${p.y}:${p.h}`).join() === own.join() && parts.length >= 200, `the ${parts.length} rectangles are this gate's own, column by column`);
  R.ok(TILE_COLS === 40 && Math.max(...parts.map((p) => p.col)) === 39 && parts.filter((p) => d.txs[p.tx].block === 1).every((p) => p.col < 20) && parts.filter((p) => d.txs[p.tx].block === 2).every((p) => p.col >= 20),
    'a full vessel ends in the last column, and the median falls between the 20th and the 21st');
  const big = tileParts(drawnSet(answerOf({ rows: [row(1, 1, 7_000, 9), row(2, 1, 40_000, 8)] })));
  R.ok(big.map((p) => `${p.tx}:${p.col}:${p.y}+${p.h}`).join(' ') === '0:0:0+7000 1:0:7000+8000 1:1:0+15000 1:2:0+15000 1:3:0+2000', 'a transaction heavier than a column runs on into the next', big.map((p) => `${p.tx}:${p.col}:${p.y}+${p.h}`).join(' '));
}

R.group('19 · what flies — the block\'s own ids, held or remembered, and no others');
{
  const now = 1_000_000;
  const shown = new Set([1, 2, 5].map(id));
  const left = new Map([[id(3), { at: now - 60_000 }], [id(4), { at: now - 60_001 }], [id(6), { at: now }]]);
  const f = flightList([id(1), id(0xabc).toUpperCase(), id(3), id(4), id(9), id(1)], new Set([...shown, id(0xabc)]), left, now);
  R.ok(f.join() === [1, 0xabc, 3].map(id).join(), 'held ids and those that left within 60 s fly once each; one gone for longer, or never seen, does not', f.map((x) => x.slice(0, 8)).join());
  R.ok(!f.includes(id(2)) && !f.includes(id(5)) && !f.includes(id(6)), 'what the block does not list stays, even when it has just left the pool');
  R.ok(flightList([], shown, left, now).length === 0, 'no list, no flight');
}

R.group('20 · the hash — one answer, one picture');
{
  const ownFnv = (s) => { let h = 0x811c9dc5n; for (const c of s) h = ((h ^ BigInt(c.charCodeAt(0))) * 0x01000193n) & 0xffffffffn; return h.toString(16).padStart(8, '0'); };
  const g = (d, v = VESSELS[0]) => geometryOf(v[0], v[1], MEDIAN, LIMIT, d.grains);
  const h = (a, v) => { const d = drawnSet(a); return layoutHash(g(d, v), d); };
  const d = drawnSet(plain);
  const words = `${g(d).pitch}/${g(d).cols}|` + d.txs.map((t) => `${t.id}:${t.rank}:${t.start}:${t.n}`).join('|');
  R.ok(h(plain) === ownFnv(words) && h(answerOf()) === h(plain), `it is FNV-1a over the grid and every seat, and the same for the same answer (${h(plain)})`);
  const base = [row(1, 1, 3_000, 9), row(2, 1, 5_000, 8), row(3, 2, 4_000, 7)];
  const change = { 'another order': [base[1], base[0], base[2]], 'another tier': [{ ...base[0], tier: 'fast' }, base[1], base[2]], 'no tier': [{ ...base[0], tier: null }, base[1], base[2]],
    'another weight': [base[0], { ...base[1], w: 5_200 }, base[2]], 'one gone': base.slice(0, 2), 'another id': [{ ...base[0], n: 77 }, base[1], base[2]] };
  const same = Object.entries(change).filter(([, rows]) => h(answerOf({ rows })) === h(answerOf({ rows: base }))).map(([k]) => k);
  R.ok(same.length === 0 && h(plain, VESSELS[1]) !== h(plain), 'it changes with an order, a tier, a weight, an id, a missing row and another grid', same.join());
}

R.group('21 · the words — the state, the foot, the label, the pointer');
{
  const st = (o) => stateWord({ drawn: true, face: 'block', reduced: false, drawable: true, moving: false, ...o });
  R.ok([st({ moving: true }), st({}), st({ reduced: true, moving: true }), st({ drawable: false, moving: true }), st({ face: 'tiles', moving: true }), st({ drawn: false })].map(String).join('|')
    === 'pouring|still · settled|still · reduced motion|paused · off-screen|tiles · fee order|null', 'the five state words, and none with nothing drawn');
  const f = figuresOf(plain);
  R.ok([f.kb, f.median, f.full, f.pending, f.next].join('|') === '415.0 KB|300.0 KB|138%|12|6 in the next block', 'the foot counts everything pending, and block 1 when that is fewer', [f.kb, f.median, f.full, f.pending, f.next].join('|'));
  R.ok(figuresOf(answerOf({ rows: light(5, 1, 1) })).next === '', 'when block 1 is everything pending, it is not said twice');
  R.ok(f.bar.map((x) => x.toFixed(3)).join() === [81_000 / 6_000, 174_000 / 6_000, 20, 40_000 / 6_000, 0, 0].map((x) => x.toFixed(3)).join(), 'the capacity bar is weight by tier over twice the median', f.bar.map((x) => x.toFixed(2)).join());
  R.ok(Math.abs(f.fullness - 415 / 300) < 1e-9 && f.nextTiers.join() === '81000,174000,0,0,0' && f.nextWeight === 255_000, "the storm's wind is weight over the median, its bar block 1's weight by tier", `${f.fullness} ${f.nextTiers.join()} ${f.nextWeight}`);
  const part = rawQueue({ truncated: true });
  part.beyond.weight += 60_000;
  const pf = figuresOf(parseQueue(part).answer);
  R.ok(pf.kb === '475.0 KB' && Math.abs(pf.bar[5] - 10) < 1e-9, 'what a cut list leaves out has its own share of the capacity bar', pf.bar.map((x) => x.toFixed(2)).join());
  const m = figuresOf(null);
  R.ok([m.kb, m.median, m.full, m.pending].every((x) => x === DASH) && m.bar === null, 'no answer: em-dashes and no bar, never a 0');
  const e = figuresOf(answerOf({ rows: [] }));
  R.ok([e.kb, e.full, e.pending].join('|') === '0.0 KB|0%|0' && e.bar.every((x) => x === 0), 'an empty pool: 0 KB, 0 %, 0 pending');
  const nm = figuresOf(answerOf({ model: false }));
  R.ok(nm.kb === '415.0 KB' && nm.median === DASH && nm.full === DASH && nm.bar === null, 'no model: the weight pending stays, the median and the fullness are em-dashes');
  R.ok(faceLabel('block', '3,800,001', f, '') === 'Projected block as grains, height 3,800,001: 415.0 KB of the 300.0 KB median, 138% full, 12 pending, 6 in the next block. By fee tier: 2 fastest, 81.0 KB; 4 fast, 174.0 KB; 4 normal, 120.0 KB; 2 slow, 40.0 KB.',
    'the canvas label says the figures in words, by tier', faceLabel('block', '3,800,001', f, ''));
  R.ok(/: nothing pending$/.test(faceLabel('tiles', '3,800,001', e, 'nothing pending')) && /of the 12 listed: /.test(faceLabel('block', '1', figuresOf(answerOf({ truncated: true })), '')), 'with no picture it says why, and a cut list says how many it counts');
  const d = drawnSet(answerOf({ rows: [row(1, 1, 3_000, 900_000, 'fastest'), row(2, 3, 4_500, 1_234, null), row(3, null, 2_000, 9, 'slow')] }));
  R.ok(d.txs.map(pointWords).join(' / ') === `${id(1).slice(0, 10)}… · 900,000 pcn/wt · 3,000 wt · fastest · next block / ${id(2).slice(0, 10)}… · 1,234 pcn/wt · 4,500 wt · no tier · block +3 / ${id(3).slice(0, 10)}… · 9 pcn/wt · 2,000 wt · slow · past block +8`,
    'the pointer line: ten characters of the id, the rate, the weight, the tier, the block', d.txs.map(pointWords).join(' / '));
}

/* ══ 22-28 · the tiers, the table, find, the lane and the wait (MM-3) ═════ */

const RATES = [20_000, 80_000, 320_000, 4_000_000];
/** The four estimates as the route sends them, slow to fastest, each with the block it would join. */
const tiersAt = (...blocks) => ['slow', 'normal', 'fast', 'fastest'].map((tier, i) => ({ tier, rate: RATES[i], weight_ahead: 0, block: blocks[i] }));
const rawT = (over = {}) => ({ ...rawQueue(), tiers: tiersAt(1, 1, 1, 1), ...over });
/** The first few of a list that is not what it should be, for the message. */
const say = (x) => JSON.stringify(x)?.slice(0, 260);
const same = (got, want, text) => R.ok(JSON.stringify(got) === JSON.stringify(want), text, `got ${say(got)}`);

R.group('22 · the queue answer\'s inputs, outputs, tiers and tip');
{
  const a = okQ(rawT({ tiers: tiersAt(3, 1, 1, 1), tip_height: H + 1 }));
  R.ok(a.rows.every((r) => r.inputs === 2 && r.outputs === 2) && a.tiers.map((t) => `${t.tier} ${t.rate} ${t.block}`).join() === 'slow 20000 3,normal 80000 1,fast 320000 1,fastest 4000000 1' && a.tip === H + 1,
    'each row carries its inputs and outputs, each tier its rate and its block, and the answer its tip', say(a.tiers));
  same([okQ(rawT({ tiers: tiersAt(null, 8, 2, 1) })).tiers.map((t) => t.block), okQ(rawT()).tip], [[null, 8, 2, 1], null], 'a tier past the eighth block stays null, and an answer that names no tip has none');
  const bad = { none: null, 'bare rates': RATES, three: tiersAt(1, 1, 1, 1).slice(1), 'another order': tiersAt(1, 1, 1, 1).reverse(), 'block 0': tiersAt(0, 1, 1, 1), 'block 9': tiersAt(9, 1, 1, 1), 'no block': tiersAt(undefined, 1, 1, 1), 'a rate in quotes': tiersAt(1, 1, 1, 1).map((t) => ({ ...t, rate: '20000' })) };
  same(Object.entries(bad).filter(([, tiers]) => { const p = parseQueue(rawT({ tiers })); return !(p.ok && p.answer.tiers === null && p.answer.rows.length === 12); }).map(([k]) => k), [], 'tiers that cannot be read cost the page its tiers, and not its pool');
  const io = (v) => { const r = rawT(); r.txs[3] = { ...r.txs[3], inputs: v }; return parseQueue(r); };
  R.ok(io(null).answer.rows[3].inputs === null && !io('2').ok && !io(-1).ok, 'a count the node did not give is null; what is no count makes the answer unusable');
  const r1 = { txid: id(1), blob_size: 2000, weight: 2000, fee: 2000 * 900_000, fee_rate: 0, receive_time: T0, first_seen_here: null, double_spend_seen: false };
  const own = parseQueue(JSON.parse(JSON.stringify(require('../api/xmr.js').shapeQueue({ info: { block_weight_limit: 600_000 }, tiers: RATES, txs: [r1], parts: [{ row: r1, inputs: 1, outputs: 11 }], listAvailable: true, poolSource: 'pool', receiveTimeSource: 'node', poolComplete: true }))));
  same(own.ok && [own.answer.rows[0].inputs, own.answer.rows[0].outputs, own.answer.tiers?.map((t) => `${t.tier} ${t.rate} ${t.block}`)], [1, 11, ['slow 20000 1', 'normal 80000 1', 'fast 320000 1', 'fastest 4000000 1']], "the API's own answer brings all of it");
}

R.group('23 · what waits — those that left keep their seats until a block says who was mined');
{
  // 48 of 3,000 weight, so 30 grains each; all but three leave, and two come
  const was = drawnSet(answerOf({ rows: light(48, 1, 1) }));
  const stay = [6, 21, 41];
  const now = drawnSet(answerOf({ rows: [...light(48, 1, 1).filter((r) => stay.includes(r.n)), row(301, 1, 4_000, 5, 'slow'), row(302, 2, 3_000, 4, 'slow')] }));
  const gone = was.txs.filter((t) => !stay.map(id).includes(t.id));
  const w = waitingSet(now, gone);
  const of = (d, n) => d.txs.find((t) => t.id === id(n)) ?? {};
  const seats = (d) => d.txs.flatMap((t) => Array.from({ length: t.n }, (_, i) => t.start + i));
  R.ok(gone.length === 45 && gone.every((t) => { const x = w.txs.find((y) => y.id === t.id); return x?.waits && x.start === t.start && x.n === t.n && x.off === t.off; }), '45 of 48 leave: each of them keeps its seats, and its place in the tiles');
  same([...stay.map((n) => [of(w, n).start, of(w, n).waits ?? false]), of(w, 301).start, of(w, 302).start], [[150, false], [600, false], [1200, false], 1440, 1480], 'the three that stay stand where they stood and do not wait; what is new goes on top');
  R.ok(new Set(seats(w)).size === seats(w).length && w.grains === 1510, `no two of them share a seat (${w.grains} grains)`);
  R.ok(now.nextGrains === 130 && w.nextGrains === null && nextEndRows(geometryOf(...VESSELS[0], MEDIAN, LIMIT, w.grains), w) === null, '`next block ends here` is not drawn meanwhile');
  R.ok(waitingSet(now, []) === now, "with nothing waiting it is the answer's own set, untouched");
  // a gap of 30 seats between two that wait: 20 grains fit, the 40 after them do not
  const [A, , C] = was.txs;
  const gap = waitingSet(drawnSet(answerOf({ rows: [row(7, 1, 2_000, 9), row(8, 1, 4_000, 8)] })), [C, A]);
  same(gap.txs.map((t) => [parseInt(t.id.slice(0, 8), 16), t.start, t.n]), [[1, 0, 30], [7, 30, 20], [3, 60, 30], [8, 90, 40]], 'the rest is seated around them: in the gap what fits there, above them what does not');
  // the vessel is full to the limit; ten leave, twelve come
  const packed = drawnSet(full);
  const more = drawnSet(answerOf({ rows: [...light(100, 1, 1).slice(10), ...light(12, 1, 501), ...light(100, 2, 1001)] }));
  const p = waitingSet(more, packed.txs.slice(0, 10));
  R.ok(p.grains <= LIMIT / 100 && Math.max(...p.txs.map((t) => t.off + t.weight)) <= LIMIT && p.txs.filter((t) => t.waits).length === 10 && p.rest.txs === 12 && p.rest.weight === 36_000,
    `nothing is pushed past the collar: what no longer fits is counted there (${p.rest.txs} tx, ${p.rest.weight})`, `${p.grains} grains, ${p.txs.filter((t) => t.waits).length} wait`);
  same(waitingSet(now, [{ ...A, start: 15, off: 1500 }, C, { ...was.txs[4], start: 0, off: 0 }]).txs.filter((t) => t.waits).map((t) => [t.id.slice(0, 8), t.start]), [['00000005', 0], ['00000003', 60]], 'when two claim the same seats, the lower one waits');
  same([waitWords(139, false), waitWords(1204, false), waitWords(139, true)], ['139 left · waiting for the block', '1,204 left · waiting for the block', 'a block took 139 · waiting for it'], 'the state word says how many left, and when a block already took them');
}

R.group('24 · the fee tiers — one card or four, by the tiers\' own blocks');
{
  const view = (blocks, ref = SP, over = {}) => buildTiers(okQ(rawT({ tiers: blocks && tiersAt(...blocks), ...over })), ref);
  const one = view([1, 1, 1, 1]);
  R.ok(pendingWeight(okQ(rawT())) > MEDIAN && one.kind === 'one' && one.cards.length === 4 && one.cards[0].rate === 20_000 && one.note === 'Any rate from 20,000 pcn/wt up is in the next block.',
    'all four in block 1 with 415 KB pending: one card, led by the cheapest rate', say(one));
  const four = view([null, 3, 1, 1]);
  same([four.kind, four.cards.map((c) => `${c.tier} ${c.place}`), four.note], ['four', ['slow past block +8', 'normal block +3 · ~6 min', 'fast next block', 'fastest next block'], '160.0 KB of the pending weight is past the next block.'], 'positions null, 3, 1 and 1: four cards, each with its own words');
  same([view([1, 1, 1, 2]).kind, view([3, 1, 1, 1], null).cards[0].place, view([2, 1, 1, 1], 120).cards[0].place], ['four', 'block +3', 'block +2 · ~4 min'], 'one tier behind the next block is enough for four cards; minutes need an interval');
  same(four.cards.map((c) => c.share?.toFixed(4)), [40 / 415, 120 / 415, 174 / 415, 81 / 415].map((x) => x.toFixed(4)), "each bar is its tier's share of the pending weight");
  const calm = answerOf({ rows: light(5, 1, 1) });
  R.ok(buildTiers({ ...calm, tiers: four.cards.map((c, i) => ({ tier: c.tier, rate: c.rate, block: i ? 1 : 2 })) }, SP).note === 'No pending weight is past the next block.', 'with nothing behind the next block the note says that');
  same([view(null), buildTiers(okQ({ ...rawQueue({ model: false }), tiers: tiersAt(1, 1, 1, 1) }), SP)], [{ kind: 'words', words: 'the node gave no fee estimate' }, { kind: 'words', words: 'no model · the node reported no block weight limit' }], 'without an estimate, or without a model, there are words and no cards');

  same([TX_SHAPES.map((s) => `${s.name} · ${s.weight}`), TX_SHAPES[DEFAULT_SHAPE].name], [['1 in · 2 out · 1530', '2 in · 2 out · 2220', '3 in · 2 out · 2910', '6 in · 2 out · 4970'], '2 in · 2 out'], 'the four transactions and what they weigh; two in and two out is the default');
  same(TX_SHAPES.map((s) => [costOf(20_000, s.weight, 321.45), costOf(4_000_000, s.weight, 321.45)]), [
    ['0.00003060 XMR · $0.0098', '0.00612000 XMR · $1.9673'], ['0.00004440 XMR · $0.0143', '0.00888000 XMR · $2.8545'],
    ['0.00005820 XMR · $0.0187', '0.01164000 XMR · $3.7417'], ['0.00009940 XMR · $0.0320', '0.01988000 XMR · $6.3904'],
  ], 'a cost is rate × weight, for all four of them');
  same(['wt', 'xmr', 'usd'].map((u) => rateIn(u, 320_000, 2_220, 321.45)), [{ figure: '320,000', of: 'pcn/wt' }, { figure: '0.00032000', of: 'XMR/1k wt' }, { figure: '$0.2284', of: 'your tx' }], 'the rate in the three units; in USD it is what your transaction pays');
  same([rateIn('usd', 320_000, 2_220, null).figure, costOf(320_000, 2_220, null), fUSD(1, 321.45), fFee(1), fFee(0)], ['—', '0.00071040 XMR · — USD', '<$0.0001', '<0.00000001', '0.00000000'], 'without a price USD is an em-dash; an amount too small to show is not a zero');
}

R.group('25 · the pending table — the groups, what is shown, and the foot');
{
  same(buildGroups(plain, SP).map((g) => [g.key, g.name, g.facts.join(' · '), g.rows.length, g.unlisted]), [['1', 'block +1', '6 tx · 255.0 KB · next', 6, 0], ['2', 'block +2', '4 tx · 120.0 KB · ~4 min', 4, 0], ['past', 'past block +8', '2 tx · 40.0 KB', 2, 0]], 'one group for each block that holds something, with when it is due');
  // number 2 pays more than number 3, and waits: the model found no room for it
  const skip = answerOf({ rows: [row(1, 1, 250_000, 900_000), row(2, 2, 90_000, 800_000), row(3, 1, 40_000, 700_000), row(4, 2, 3_000, 5_000)] });
  same(buildGroups(skip, SP).map((g) => [g.name, g.facts[0], g.facts[1], g.rows.map((r) => parseInt(r.txid.slice(0, 8), 16))]), [['block +1', '2 tx', '290.0 KB', [1, 3]], ['block +2', '2 tx', '93.0 KB', [2, 4]]], 'a row that the model skipped is in the group of its own block, and each group is in seat order');
  const cutRaw = rawQueue({ truncated: true });
  cutRaw.blocks[1] = { ...cutRaw.blocks[1], tx_count: 900, weight: 299_000 };
  cutRaw.blocks[2] = { ...cutRaw.blocks[2], tx_count: 50, weight: 9_000 };
  same(buildGroups(okQ(cutRaw), SP).map((g) => [g.facts.slice(0, 2).join(' · '), g.rows.length, g.unlisted]), [['6 tx · 255.0 KB', 6, 0], ['900 tx · 299.0 KB', 4, 896], ['50 tx · 9.0 KB', 0, 50], ['4,190 tx · 40.0 KB', 2, 4188]], "on a cut list a group's figures are the model's, and what is not listed is counted");
  same([buildGroups(answerOf({ model: false }), SP).map((g) => [g.name, g.facts.join(), g.rows.length]), buildGroups(answerOf({ rows: [] }), SP)], [[['by fee', 'no model', 12]], []], 'without a model there is one group, and with an empty pool none');

  const g = { key: '1', name: '', facts: [], unlisted: 0, rows: answerOf({ rows: light(1500, 1, 1, 400) }).rows };
  const none = new Set();
  same([0, 1, 2, 3, 7].map((i) => shownOf(g, i, 0, none).rows.length), [10, 5, 3, 2, 2], 'a group shows 10, 5, 3, then 2 rows');
  let opened = 0, press = 0;
  const steps = [];
  while (shownOf(g, 0, opened, none).more) { opened += MORE_ROWS; press++; steps.push(shownOf(g, 0, opened, none).rows.length); }
  R.ok(press === 30 && steps[0] === 60 && steps.at(-1) === 1500 && steps.slice(1, -1).every((n, i) => n - steps[i] === 50), `1,500 rows open in ${press} presses, 50 at a time`, say(steps.slice(0, 4)));
  same([shownOf(g, 0, 0, none).folds, shownOf(g, 0, 50, none).folds, shownOf({ ...g, rows: g.rows.slice(0, 8) }, 0, 50, none).folds], [false, true, false], 'only a group that was opened can be folded');
  const t = shownOf(g, 0, 0, new Set([g.rows[700].txid, g.rows[3].txid]));
  R.ok(t.rows.length === 11 && t.rows[10] === g.rows[700] && t.more === 1489, 'a tracked row is always shown, in its place', `${t.rows.length} rows, ${t.more} more`);
  same([[0, 9], [0, 10], [0, 59], [0, 60], [3, 2], [1, 1499]].map(([i, j]) => openedFor(i, j)), [0, 50, 50, 100, 50, 1500], 'a group opens just far enough for the row that find went to');

  const bars = [1, 10_000, 320_000, 5_000_000, 1e9].map(rateBar);
  R.ok(bars[0] === 0 && bars[1] === 0 && Math.abs(bars[2] - 0.5577) < 1e-3 && bars[3] === 1 && bars[4] === 1, 'the bar of a rate is on a log scale from 10,000 to 5,000,000 and never leaves its column', say(bars));
  const sum = rawQueue().txs.reduce((s, x) => s + x.fee, 0);
  R.ok(pendingFees(plain) === sum, 'the pending fees are the sum of every listed fee');
  const hole = rawQueue(); hole.txs[2].fee = null;
  same([answerOf({ truncated: true }), answerOf({ complete: false }), answerOf({ complete: null }), okQ(hole)].map(pendingFees), [null, null, null, null], 'a part of the sum is not given as the sum: not for a cut list, a list read in part, or one with a fee missing');
  same([rangeWords(plain, 12), rangeWords(answerOf({ truncated: true }), 22), rangeWords(answerOf({ rows: [] }), 0)], ['12 of 12 shown · by fee', '22 of 4,200 shown · by fee', '0 of 0 shown · by fee'], 'the foot counts what is shown, of everything pending');
  const xmr = (sum / 1e12).toFixed(4);
  const single = answerOf({ rows: [row(1, 1, 2_000, 500_000)] });
  same([sentenceOf(plain, [{ n: 1, seat: 2 }, { n: 3, seat: 11 }]), sentenceOf(single, []), sentenceOf(answerOf({ rows: light(3, 1, 1) }), [{ n: 2, seat: 3 }]), sentenceOf(answerOf({ truncated: true }), []), sentenceOf(answerOf({ rows: [] }), []), sentenceOf(answerOf({ model: false }), [])], [
    `12 transactions are pending and pay ${xmr} XMR in fees; 6 of them fit the next block; tracked 1 is 2nd in line, tracked 3 is 11th in line.`,
    '1 transaction is pending and pays 0.0010 XMR in fees; it fits the next block.',
    '3 transactions are pending and pay 0.0081 XMR in fees; all of them fit the next block; tracked 2 is 3rd in line.',
    '4,200 transactions are pending; 6 of them fit the next block.',
    'Nothing is pending.',
    `12 transactions are pending and pay ${xmr} XMR in fees.`,
  ], 'one sentence says the same in words, with the seat of each tracked transaction');
  same([1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111, 1001].map((seat) => /is (\S+) in line/.exec(sentenceOf(plain, [{ n: 1, seat }]))[1]), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '103rd', '111th', '1,001st'], 'the seats are counted in English');
  const later = answerOf({ rows: [row(5, 1, 45_000, 650_000), row(900, 1, 3_000, 5), row(901, 1, 3_000, 4)] });
  same([changedSince(plain, later), changedSince(plain, plain)], [{ fresh: 2, gone: 11 }, { fresh: 0, gone: 0 }], 'what is new and what is gone since the rows on show');
  same([{ fresh: 12, gone: 3 }, { fresh: 0, gone: 3 }, { fresh: 1, gone: 0 }, { fresh: 0, gone: 0 }].map(changedWords), ['▲ 12 new · 3 gone · show', '3 gone · show', '▲ 1 new · show', ''], 'and the button says both, or is not there');
  same([seenBy('node'), seenBy('first_seen'), seenBy(null)], ['received', 'seen here', 'seen here'], "the last column names whose clock its times are");
}

R.group('26 · find — what an entry is, and what its answer says');
{
  const zz = 'Zz'.repeat(47);                                       // base58 and no hex; no real address
  const kind = (s) => { const e = readEntry(s); return e.kind + (e.kind === 'height' ? ` ${e.height}` : e.hex ? ` ${e.hex.length}` : ''); };
  const cases = [
    ['', 'empty'], ['  \n ', 'empty'], ['3833609', 'height 3833609'], [' #3,833,609 ', 'height 3833609'], ['3 833 609', 'height 3833609'], ['0', 'height 0'], ['123456789', 'height 123456789'],
    ['1234567890', 'prefix 10'], ['0123', 'prefix 4'], ['abc', 'other'], ['abcd', 'prefix 4'], ['aB'.repeat(31) + 'c', 'prefix 63'], ['aB'.repeat(32), 'id 64'], ['7'.repeat(64), 'id 64'], ['ab'.repeat(32) + 'c', 'other'],
    [`4${zz}`, 'address'], [`8${zz}`, 'address'], [`4${zz}${'Zz'.repeat(5)}Z`, 'address'], [`monero:4${zz}?tx_amount=1`, 'address'], [`4${zz}Z`, 'other'],
    [Array(12).fill('word').join(' '), 'seed'], [Array(25).fill('word').join('\n'), 'seed'], [Array(12).fill('word').join(', '), 'seed'], [`${'word '.repeat(11)}${'ab'.repeat(32)}`, 'seed'], [Array.from({ length: 12 }, (_, i) => i).join(' '), 'seed'], [Array(11).fill('word').join(' '), 'other'],
    ...['-', '|', '.', '/', '_', ':', '+', '\u200b', '\u00ad', ' - '].map((by) => [Array(12).fill('word').join(by), 'seed']), [Array.from({ length: 12 }, (_, i) => `${i + 1}.word`).join(''), 'seed'], [Array(11).fill('word').join('-'), 'other'],
    [`https://example.org/1/2/3/4/5/6/7/8/9/tx/${'ab1'.repeat(21)}c`, 'other'], [`monero:4${zz}?${'recipient_name=made-up&'.repeat(6)}`, 'address'],
    ['hello', 'other'], ['-5', 'other'], ['3.5', 'other'], ['0xabcdef', 'other'], ['3,83,609', 'other'], ['ab cd', 'other'],
  ];
  same(cases.filter(([s, k]) => kind(s) !== k).map(([s, k]) => `${s.slice(0, 20)}: ${kind(s)}, not ${k}`), [], `${cases.length} entries, each read as what it is`);
  R.ok(readEntry('AB'.repeat(32)).hex === 'ab'.repeat(32), 'an id in capitals is the same id');
  same(['a1'.repeat(20) + 'b', 'ab'.repeat(32), 'ab'.repeat(33), '3833609', 'abc', '1234567890', 'hello', ''].map((s) => { const g = gaugeOf(s); return g && `${g.words}${g.full ? ' full' : ''}`; }), ['41 / 64', '64 / 64 full', '66 / 64', null, null, '10 / 64', null, null], 'a hexadecimal entry shows how long it is, a height does not');
  same([FIND_WARNING, FIND_WORDS.address, FIND_WORDS.seed, FIND_WORDS.other, FIND_WORDS.none], ['Ids and heights only. Never paste a key or a seed.', 'addresses never appear on the chain, so there is nothing to look up', 'this looks like a seed phrase. it was not sent. do not paste it anywhere', 'a height, a block hash or a transaction id', 'no transaction or block with this id at the node'], 'the fixed answers, word for word');
  R.ok(/failed/.test(failedWords(0)) && !/no transaction|not found/.test(failedWords(0)) && / try again$/.test(failedWords(0)) && / try again in 12 s$/.test(failedWords(11.2)), 'a read that failed says so, and not that nothing was found', failedWords(11.2));

  const rows = answerOf({ rows: [row(0x12345678, 1, 3_000, 9), row(0x12345999, 1, 3_000, 8), row(0x77, 2, 3_000, 7)] }).rows;
  const blocks = [{ height: H, hash: 'F00D'.repeat(16) }, { height: H - 1, hash: '12345aaa'.repeat(8) }];
  same([findHere('12345', rows, blocks), findHere('f00df', rows, blocks), findHere('beef', rows, blocks)].map((f) => [f.ids.length, f.heights]), [[2, [H - 1]], [0, [H]], [0, []]], 'the start of an id is looked for among the pending rows and the blocks on the page');
  same([manyWords(3, '12345'), noneHereWords('beef'), noneHereWords('beef'.repeat(8))], ['3 start with 12345', 'nothing listed here starts with beef', 'nothing listed here starts with beefbeefbeef…'], 'several matches are counted, none is said to be none here');
  same([aheadWords(H + 1, H), aheadWords(H + 8, H), aheadWords(H + 9, H), aheadWords(H + 1, H, 900)], ['not mined yet · the tip is 3,800,000 · block +1', 'not mined yet · the tip is 3,800,000 · block +8', 'not mined yet · the tip is 3,800,000', 'not mined 15 m ago, when the tip was 3,800,000'], 'a height above the tip is not mined yet; the next eight are named; an old tip speaks only for its own time');

  const B = { height: H - 2, hash: 'AB'.repeat(32), tx_count: 99, block_weight: 214_510, timestamp: T0 - 370 };
  same([blockWords(parseFoundBlock(B, H - 2), H, T0), blockWords(parseFoundBlock({ ...B, height: H, block_weight: 0, tx_count: null, timestamp: null }, H), H, T0), blockWords(parseFoundBlock({ ...B, timestamp: T0 - 9 * 86_400 }, 'ab'.repeat(32)), null, T0)], ['block 3,799,998 · 3 confirmations · 99 tx · 214.5 KB · 6 m ago', 'block 3,800,000 · 1 confirmation · — tx · — KB · — ago', 'block 3,799,998 · — confirmations · 99 tx · 214.5 KB · 9 d ago'], 'a block in one line; what is not known is an em-dash');
  same([parseFoundBlock(B, H), parseFoundBlock(B, 'cd'.repeat(32)), parseFoundBlock(null, H), parseFoundBlock({ ...B, height: 'x' }, H - 2)], [null, null, null, null], 'an answer about another block is no answer');
  const X = { txid: id(9).toUpperCase(), in_pool: false, confirmed: true, block_height: H - 2, blob_size: 1536, fee: 30_779_904, input_count: 2, output_count: 2, receive_time: T0 - 500, is_coinbase: false };
  const tx = (over = {}) => parseChainTx({ ...X, ...over }, id(9));
  const free = (over, newest = H) => isUnlocked(tx(over), { newest, now: T0, unlock: CONF_UNLOCK });
  same([free({ block_height: H - 8 }), free({ block_height: H - 9 }), free({ block_height: H - 9 }, null), free({ in_pool: true, confirmed: false, block_height: null }), free({ block_height: H - 58, unlock_time: H + 2 }), free({ block_height: H - 59, unlock_time: H + 1 }), free({ block_height: H - 400, unlock_time: T0 + 60 }), free({ block_height: H - 400, unlock_time: T0 - 60 })],
    [false, true, false, false, false, true, false, true], 'one that is looked up is followed until it can be spent: ten confirmations, sixty for a miner\'s reward, or its own lock');
  same([chainWords(tx(), H), chainWords(tx({ is_coinbase: true, block_height: H }), H), chainWords(tx({ confirmed: false, in_pool: true, block_height: null, input_count: null, fee: null }), H)], ['mined in 3,799,998 · 3 confirmations · 2 in · 2 out · 1,536 B · 20,039 pcn/B', 'mined in 3,800,000 · 1 confirmation · 2 in · 2 out · 1,536 B · coinbase', "in the node's pool, but not in the list here · — in · 2 out · 1,536 B · — pcn/B"], 'a transaction from the chain in one line, in bytes and pcn/B');
  same([parseChainTx(X, id(8)), tx({ confirmed: false }), tx({ block_height: null }), parseChainTx({}, id(9)), parseChainTx([], id(9))], [null, null, null, null, null], 'an answer about another id, or one that says neither pool nor block, is no answer');
  same([pendingWords(id(102), plain), pendingWords(id(201), answerOf({ model: false })), pendingWords(id(999), plain)], ['pending · seat 8 · block +2 · 190,000 pcn/wt · 30,000 wt', 'pending · seat 11 · no model · 30,000 pcn/wt · 20,000 wt', null], 'a pending one in one line, with its seat, in weight and pcn/wt');
}

/** What the page has read of mined blocks: none, or the one at `height` with the list `ids`. `got`: what came when it was asked what they weigh, which nobody has where it is undefined. */
const READ_NONE = { blocks: new Map(), weights: new Map() }, READ_HASH = '5a'.repeat(32);
const readOf = (height, ids, got) => ({ blocks: new Map([[height, { height, hash: READ_HASH, ids }]]), weights: new Map(got === undefined ? [] : [[READ_HASH, { at: T0, got }]]) });
/** Its weights, with these locks: `[place, until]`, or null where the server does not say. */
const weighed = (ids, locks) => ({ rows: ids.map((_, i) => ({ weight: 2_000 + i, fee: 4e7, inputs: 2, outputs: 2 })), locks: locks && new Map(locks), miner: { size: 90, outputs: 1 } });

R.group('27 · the lane — one transaction from pending to unlocked, and one that nobody here has seen');
{
  const none = new Map();
  const see = (over = {}) => ({ answer: plain, at: T0, newest: H, mined: none, asked: none, read: READ_NONE, ...over });
  const say9 = (over = {}) => ({ newest: H, tip: null, settled: null, now: T0, unlock: CONF_UNLOCK, ref: SP, unlisted: '', listAt: T0, read: READ_NONE, ...over });
  const due = (over = {}) => ({ newest: H, settled: H, now: T0, ...over });
  const A = (over = {}) => ({ at: T0, newest: H, got: 'none', busy: false, ...over });
  const at = (l, i = 0) => l[i];

  /** The next answer, without number 101. */
  const later = () => answerOf({ rows: [row(1, 1, 40_000, 900_000, 'fastest')] });
  let l = laneSee(laneAdd([], id(101)), see());
  const said = [laneState(at(l), undefined, say9()).words];
  const asks = [askDue(at(l), undefined, due())];
  l = laneSee(l, see({ answer: later(), at: T0 + 3 }));
  for (const dt of [3, 63, 64]) { said.push(laneState(at(l), undefined, say9({ now: T0 + dt, listAt: T0 + dt })).words); asks.push(askDue(at(l), undefined, due({ now: T0 + dt }))); }
  // the tip moves; the block's own list comes a moment later, and nobody is asked in between
  asks.push(askDue(at(l), undefined, due({ newest: H + 1, settled: H, now: T0 + 90 })));
  l = laneSee(l, see({ answer: later(), newest: H + 1, mined: new Map([[H + 1, [id(7), id(101).toUpperCase()]]]), read: readOf(H + 1, [id(7), id(101)], weighed([id(7), id(101)], [])) }));
  for (let k = 1; k <= 11; k++) { said.push(laneState(at(l), undefined, say9({ newest: H + k, now: T0 + 90 + k * SP })).words); asks.push(askDue(at(l), undefined, due({ newest: H + k, settled: H + k, now: T0 + 90 + k * SP }))); }
  same(said, ['pending · seat 7 · block +2', 'left the pool · waiting for the block', 'left the pool · waiting for the block', 'left the pool · in no block seen here',
    'in 3,800,001 · 1 of 10 · ~18 min to go', 'in 3,800,001 · 2 of 10 · ~16 min to go', 'in 3,800,001 · 3 of 10 · ~14 min to go', 'in 3,800,001 · 4 of 10 · ~12 min to go', 'in 3,800,001 · 5 of 10 · ~10 min to go',
    'in 3,800,001 · 6 of 10 · ~8 min to go', 'in 3,800,001 · 7 of 10 · ~6 min to go', 'in 3,800,001 · 8 of 10 · ~4 min to go', 'in 3,800,001 · 9 of 10 · ~2 min to go', 'unlocked · in 3,800,001', 'unlocked · in 3,800,001'],
  'pending, left, mined, 1 to 10 of 10, unlocked');
  same(asks.filter(Boolean).length, 0, `and in all ${asks.length} of those states nobody is asked about it`);
  R.ok(laneSee(l, see({ answer: plain, newest: H + 3 })) === l, 'a late answer that still lists a mined one does not bring it back');
  // the list of the block that has it, and an answer from a moment before that still has it, in one look
  const both = at(laneSee(laneSee(laneAdd([], id(101)), see()), see({ newest: H + 1, mined: new Map([[H + 1, [id(101)]]]) })));
  same([both.height, both.here, laneState(both, undefined, say9({ newest: H + 1 })).kind], [H + 1, false, 'mined'], "and where both are there at once, the block's own list counts and not the pool's answer");

  // the first block that comes has only others, the second has it
  const away = (over) => at(laneSee(laneSee(laneAdd([], id(101)), see()), see({ answer: later(), at: T0 + 3, ...over })));
  const lists = new Map([[H + 1, [id(7), id(8)]]]);
  let [m] = laneSee([away()], see({ answer: later(), newest: H + 1, mined: lists }));
  const first = [m.height, laneState(m, undefined, say9({ newest: H + 1, now: T0 + 90 })).words, askDue(m, undefined, due({ newest: H + 1, settled: H + 1, now: T0 + 90 }))];
  lists.set(H + 2, [id(101)]);
  [m] = laneSee([m], see({ answer: later(), newest: H + 2, mined: lists }));
  same([...first, m.height], [null, 'left the pool · in no block seen here', true, H + 2], 'a block that does not have it is not its block, and the node is asked then; the one that has it is');
  // it went while nobody looked, and two blocks came: the list of the one in between is never read
  const two = { newest: H + 2, settled: H + 2, now: T0 + 140 };
  same([askDue(away(two), undefined, due({ ...two, settled: H + 1 })), askDue(away(two), undefined, due(two)), askDue(away(two), A({ at: T0 + 140, newest: H + 2 }), due({ ...two, now: T0 + 400 }))], [false, true, false], 'one that went while nobody looked is asked about once, when the newest block has been read');
  // …unless the reader has opened the block that has it
  const opened = readOf(H + 1, [id(7), id(101)]), [there] = laneSee([away(two)], see({ ...two, answer: later(), read: opened }));
  same([there.height, askDue(there, undefined, due(two)), lockDue(there, undefined, opened, H + 2)?.height], [H + 1, false, H + 1], 'but one that the list of a block names, which was read since, is in that block: that is asked what it weighs, and nobody about the transaction');
  const still = (newest) => laneSee(laneSee(laneAdd([], id(101)), see()), see({ newest, read: opened }))[0].height;
  same([still(H), still(H + 1), still(null)], [H + 1, null, null], "that counts for one that the pool's last list still has as well, but only if the block came after that list");

  const back = laneSee(laneSee(laneSee(laneAdd([], id(101)), see()), see({ answer: later(), at: T0 + 3 })), see({ at: T0 + 9 }));
  R.ok(at(back).here && at(back).left === null && laneState(at(back), undefined, say9()).kind === 'pending', 'one that left and is listed again is pending again');

  // an id that no list here has
  const u = at(laneAdd([], id(0x999)));
  same([
    askDue(u, undefined, due()), askDue(u, A({ got: null, busy: true }), due({ now: T0 + 99, newest: H + 1, settled: H + 1 })),
    askDue(u, A(), due({ now: T0 + 600 })), askDue(u, A(), due({ now: T0 + 14.9, newest: H + 1, settled: H + 1 })), askDue(u, A(), due({ now: T0 + 15, newest: H + 1, settled: H + 1 })),
    askDue(u, A(), due({ now: T0 + 60, newest: H + 1, settled: H })), askDue({ ...u, height: H }, A(), due({ now: T0 + 600, newest: H + 5, settled: H + 5 })),
  ], [true, false, false, false, true, false, false], 'it is asked for when it is added, then once per block that arrived and was read, never within 15 s, and not once it is found');
  // out of a block's own list: that names no lock, and neither does the pool's
  const next = due({ now: T0 + 60, newest: H + 1, settled: H + 1 });
  const asks7 = (height) => {
    const listed = { ...u, height }, own = { height, lock: null };
    return [
      askDue(listed, undefined, due()), askDue(listed, A({ got: null, busy: true }), next), askDue(listed, A({ got: own }), next), askDue(listed, A({ got: 'none' }), next),
      askDue(listed, A({ got: 'failed' }), due({ now: T0 + 60 })), askDue(listed, A({ got: 'failed' }), next), askDue({ ...listed, last: lastOf(plain, 6, H - 4) }, undefined, next),
    ];
  };
  same(asks7(H - 800), [true, false, false, false, false, true, false], "one out of an old block's list that nobody here saw pending is asked for once, for its lock, and again at the next block after a read that failed; one that was seen pending is not");
  same(asks7(H - 3), Array(7).fill(false), 'and out of the list of one of the newest 720 blocks it is never asked for: what that block weighs says the same, and names no transaction');
  const st = (asked, over) => laneState(u, asked, say9(over)).words;
  const inPool = { height: null, bytes: 1536, fee: 30_779_904, inputs: 2, outputs: 2, received: T0 - 200, coinbase: false, lock: 0 };
  same([st(undefined), st(A({ got: null, busy: true })), st(A()), st(A({ got: 'failed' })), st(A({ got: inPool }))], ['asking the node', 'asking the node', "not in this node's pool", 'the read failed · asked again at the next block', 'pending · not in the list here'], 'a 404 is `not in this node\'s pool`, and a read that failed is not');
  const found = laneSee([u], see({ asked: new Map([[u.id, A({ got: { ...inPool, height: H - 2 } })]]) }));
  R.ok(at(found).height === H - 2 && laneState(at(found), undefined, say9()).words === 'in 3,799,998 · 3 of 10 · ~14 min to go', "the height it is told is kept, and counted from the newest one", laneState(at(found), undefined, say9()).words);
  // a word from before it left, or from before the newest list, is out of date
  const gone = { ...away(), left: T0 + 30 };
  same([A(), A({ at: T0 + 200 }), A({ at: T0 + 200, got: 'failed' })].map((a) => laneState(gone, a, say9({ now: a.at + 31 })).words), ['left the pool · waiting for the block', "not in this node's pool", 'the read failed · asked again at the next block'], 'the newer word wins, and after a read that failed nothing is said about the blocks');
  const [held] = laneSee(laneAdd([], id(101)), see());
  R.ok(laneState(held, undefined, say9({ unlisted: 'the pool read failed' })).words === 'last seen pending · the pool read failed' && laneState(held, undefined, say9({ unlisted: 'x' })).now === false, 'without a list it is only last known to be pending');
  // MM-5: a 0 says that somebody looked
  const conf = (t, a, over) => { const s = laneState(t, a, say9(over)); return [s.conf, railOf(t, s, true, CONF_UNLOCK).count]; };
  same([conf(u), conf(u, A({ got: null, busy: true })), conf(u, A({ got: 'failed' })), conf(held, undefined, { unlisted: 'no pool list for over 150 s' })], Array(4).fill([null, '—/10']), 'where nobody has looked yet, where the read failed, and where the pool list has expired, its confirmations are an em-dash');
  same([conf(u, A()), conf(u, A({ got: inPool })), conf(held)], Array(3).fill([0, '0/10']), 'one that a node was asked about, or that is in the pool, has none');
  same([conf(gone, A(), { now: T0 + 31 }), conf(away(), undefined, { now: T0 + 64, listAt: T0 + 64 })], Array(2).fill([null, '—/10']), 'one that has left it has an em-dash until somebody finds its block: while that is waited for, and after');
  same([undefined, A({ at: T0 - 900, newest: H - 3 })].flatMap((a) => [H, H + 1, H + 7].map((k) => askDue(held, a, due({ newest: k, settled: k, now: T0 + 900 })))), Array(6).fill(false), 'and nobody is asked: not while the last list had it, however old that is, and however many blocks came');
  // tracked from the rows on show, while the newest answer no longer had it
  const late = at(laneSee(laneAdd([], id(101), lastOf(plain, 6, H)), see({ answer: later(), at: T0 + 5 })));
  same([laneState(late, undefined, say9({ now: T0 + 6 })).words, askDue(late, undefined, due()), askDue(late, undefined, due({ newest: H + 1, settled: H + 1 }))], ['left the pool · waiting for the block', false, true], 'one tracked from a row that the newest answer lacks has left, and is asked about at the next block');

  // a lock of its own: a miner's reward has one of sixty blocks, and some have a date
  const locked = (lock) => at(laneSee([u], see({ asked: new Map([[u.id, A({ got: parseChainTx({ txid: u.id, confirmed: true, block_height: H - 20, unlock_time: lock }, u.id) })]]) })));
  const reward = locked(H + 40), dated = locked(T0 + 12 * 86_400);
  same([
    laneState(reward, undefined, say9()), laneState(reward, undefined, say9({ newest: H + 38 })), laneState(reward, undefined, say9({ newest: H + 39 })), laneState(dated, undefined, say9()), laneState(dated, undefined, say9({ now: T0 + 13 * 86_400 })), laneState(locked(0), undefined, say9()), laneState(locked(H - 19), undefined, say9({ newest: H - 12 })),
  ].map((s) => s.words), ['in 3,799,980 · 21 of 60 · ~80 min to go', 'in 3,799,980 · 59 of 60 · ~2 min to go', 'unlocked · in 3,799,980', 'in 3,799,980 · 21 confirmations · locked for 12 d', 'unlocked · in 3,799,980', 'unlocked · in 3,799,980', 'in 3,799,980 · 9 of 10 · ~2 min to go'], 'a longer lock that the chain names is kept to; ten is the least');
  same([T0 + 400 * 86_400, 2 ** 64, H + 5000, 499_999_999].map((l) => { const t = locked(l), s = laneState(t, undefined, say9()); return [s.words.split(' · ').slice(1).join(' · '), railOf(t, s, true, CONF_UNLOCK).count]; }), [['21 confirmations · locked for 400 d', '21'], ['21 confirmations · locked for over 100 years', '21'], ['21 of 5,020 · ~7 d to go', '21/5,020'], ['21 of 496,200,019 · over 100 years to go', '21/496,200,019']], 'a lock for good, by a number past the safe integers or by a height, is a lock as well, and a long one is told in days');

  let five = [];
  for (const n of [1, 2, 3, 4, 5]) five = laneAdd(five, id(n));
  same([five.map((t) => t.n), laneAdd(five, id(6)), laneAdd(five, id(3)) === five, laneAdd(five.filter((t) => t.n !== 2), id(6)).map((t) => `${t.n}:${parseInt(t.id.slice(0, 8), 16)}`)], [[1, 2, 3, 4, 5], null, true, ['1:1', '2:6', '3:3', '4:4', '5:5']], 'five at the most, once each; a number that is free is given again, and the others keep theirs');

  const [mem] = laneSee(laneAdd([], id(101)), see());
  const chain = A({ got: { ...inPool, height: H - 2 } });
  same([measuresOf(mem, undefined), measuresOf(u, chain), measuresOf(u, A())], [{ rate: '200,000 pcn/wt', size: '30,000 wt', tier: 'normal' }, { rate: '20,039 pcn/B', size: '1,536 B', tier: null }, { rate: '—', size: '—', tier: null }], 'what was pending here keeps weight and pcn/wt; what only the chain knows has bytes and pcn/B');
  same([{ ...mem, last: { ...mem.last, row: { ...mem.last.row, rate: null } } }, u].map((t) => measuresOf(t, A({ got: { ...inPool, fee: null } })).rate), ['— pcn/wt', '— pcn/B'], 'a rate that nobody gave is an em-dash and not a zero, in either unit');
  const [here] = laneSee(laneAdd([], id(101)), see({ answer: answerOf({ source: 'first_seen' }) }));
  same([sightedWords(mem, undefined, T0), sightedWords(here, undefined, T0), sightedWords(u, chain, T0), sightedWords(u, A(), T0)], ['received 3 m ago', 'seen here 3 m ago', 'received 3 m ago', 'seen here —'], '`received` when the time is the node\'s, `seen here` when it is this site\'s');
  const rail = (t, s, model = true) => { const r = railOf(t, s, model, CONF_UNLOCK); return `${r.mid} ${r.stage} ${r.ticks} ${r.count}`; };
  const inBlock = (n) => { const [t] = laneSee(laneAdd([], id(n)), see()); return rail(t, laneState(t, undefined, say9())); };
  same([inBlock(1), inBlock(101), inBlock(201), rail(at(l), laneState(at(l), undefined, say9({ newest: H + 4 }))), rail(at(l), laneState(at(l), undefined, say9({ newest: H + 400 }))), rail(u, laneState(u, A(), say9())), rail(reward, laneState(reward, undefined, say9())), rail(dated, laneState(dated, undefined, say9()))], ['+2 2 0 0/10', '+2 1 0 0/10', '>8 1 0 0/10', '+2 3 4 4/10', '+2 3 10 unlocked', '+2 null 0 0/10', '+2 3 3 21/60', '+2 3 0 21'], 'the rail: how far it has come, and a tick for each confirmation up to ten, or for each tenth of a longer lock');
  const news = [{ n: 2, id: id(1), state: laneState(at(l), undefined, say9({ newest: H + 1 })) }];
  same([laneNews(new Map([[id(1), 'pending']]), news), laneNews(new Map([[id(1), 'mined']]), news), laneNews(none, [{ n: 1, id: id(3), state: laneState(u, undefined, say9()) }])], ['tracked 2: in 3,800,001 · 1 of 10 · ~18 min to go', '', ''], 'a change of state is announced once');
}

R.group('28 · the marks — where a number, a label and the rate line stand');
{
  same([markTops([100, 300, 200], 0, 500), markTops([100, 100, 100], 0, 500), markTops([497, 496, 495], 0, 500), markTops([], 0, 500)], [[93, 293, 193], [93, 107, 121], [486, 472, 458], []], 'a number stands level with its row; where several want one place they make room, and none leaves the vessel');
  const area = { x: 4, y: 4, w: 300, h: 300 };
  const clear = (a, b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
  same([placeBeside({ x: 100, y: 100 }, 80, 16, [], area), placeBeside({ x: 280, y: 100 }, 80, 16, [], area)?.box.x, placeBeside({ x: 100, y: 100 }, 400, 16, [], area)], [{ box: { x: 121, y: 92, w: 80, h: 16 }, k: 0 }, 179, null], 'a storm label stands right of its ring, left of it at the edge, and not at all where there is no room');
  const taken = [];
  for (const [x, y] of [[100, 100], [110, 104], [95, 98], [104, 101], [100, 103]]) { const p = placeBeside({ x, y }, 80, 16, taken, area); if (p) taken.push(p.box); }
  R.ok(taken.length === 5 && taken.every((a, i) => taken.every((b, j) => i === j || clear(a, b))), 'five rings on one spot: five labels, none over another', say(taken));
  R.ok(placeBeside({ x: 150, y: 100 }, 80, 16, [{ x: 175, y: 118, w: 20, h: 16 }], area, 1)?.k === 1 && placeBeside({ x: 150, y: 100 }, 80, 16, [], area, 1)?.k === 0, 'it goes back to a nearer place only when there is plenty of room, so it does not flutter');

  // the word at a run of grains: every place of the run is in its box, and nothing else than the rows' ends
  const g = { cols: 10, pitch: 4, fh: 200 }, run = (start, n) => { const b = runBox(g, { start, n }), at = Array.from({ length: n }, (_, i) => seatOf(g, start + i)); return [b.x - 8, b.w, b.h, at.every((q) => q.x > b.x && q.x < b.x + b.w && q.y > b.y && q.y < b.y + b.h)]; };
  same([run(2, 3), run(8, 4), run(17, 5), run(5, 30), run(0, 10)], [[8, 12, 4, true], [32, 8, 8, true], [0, 12, 8, true], [0, 40, 16, true], [0, 40, 4, true]], 'what the grains of one cover: a part of a row, the ends of two at the right edge and at the left one, or whole rows');
  const own = { x: 100, y: 100, w: 40, h: 8 }, at = (taken, o = own, w = 60) => { const b = placeAt(o, w, 16, taken, area); return b && [b.x, b.y]; };
  const right = { x: 152, y: 90, w: 60, h: 30 }, left = { x: 26, y: 90, w: 62, h: 30 }, over = { x: 60, y: 60, w: 120, h: 38 };
  same([at([]), at([right]), at([right, left]), at([right, left, over]), at([{ x: 0, y: 0, w: 400, h: 400 }]), at([], { ...own, x: 250 }), at([], own, 400)], [[144, 96], [36, 96], [90, 80], [90, 112], null, [186, 96], null], 'the word stands right of them, else left, over or under them, and nowhere when nothing that close is free');

  const d = drawnSet(answerOf({ rows: [row(1, 1, 3_000, 900), row(2, 1, 3_000, 500), row(3, 2, 3_000, 800), row(4, null, 3_000, 10)] }));
  same([{ rate: 600, block: 1 }, { rate: 500, block: 1 }, { rate: 100, block: 1 }, { rate: 900, block: 2 }, { rate: 5, block: 4 }, { rate: 5, block: null }].map((t) => joinSeat(d, t)), [30, 60, 60, 60, 90, 120], 'a tier joins before the first row that comes after it, by block and then by rate');
  R.ok(joinSeat(drawnSet(answerOf({ rows: [...light(100, 1, 1), ...light(110, 2, 1001)] })), { rate: 1, block: 3 }) === null, 'and nowhere when that is past what is drawn');
}

/* ══ 29-34 · who mined it, first sightings, and the inspector (MM-4) ══════ */

const ADDRESS = `4${'A1b2C3d4E5'.repeat(9)}Fake`;
const HASH = 'ab'.repeat(32);
const REGISTRY = [{ id: 'alder', name: 'Alder', site: 'alder.example', address: ADDRESS, source: null }, { id: 'aspen', name: 'Aspen', site: 'aspen.example', address: 'too short', source: 'https://aspen.example/proof' }];
const LISTS = [{ id: 'birch', name: 'Birch', site: 'birch.example' }, { id: 'p2pool', name: 'P2Pool', site: 'p2pool.io' }];
/** The feed, with something in it that no page may show. */
const rawNames = (rows, claimed = [], over = {}, claims = {}) => ({
  source: 'blockattr', status: 'live', updatedAt: T0, rule: ['r'], fields: [...ATTR_FIELDS], rows, registry: REGISTRY, summary: {}, viewKey: 'PLANTED',
  claims: { status: 'live', updatedAt: T0, rule: ['r'], fields: [...CLAIM_FIELDS], rows: claimed, pools: LISTS, sources: [{ id: 'p2poolMain', kind: 'observer', name: 'P2Pool observer, main', address: 'https://observer.example/PLANTED', lastOk: T0, listed: 20, ok: true }], summary: {}, ...claims }, ...over,
});
const attrRow = (h, evidence, pool = null, outputs = 1) => [h, pool, evidence, null, outputs, null, null, null, null];
const claimRow = (h, how, pool = null, hash = HASH) => [h, hash.slice(0, 16), pool, how, T0];
const held = (raw, at = T0) => ({ feed: parseNames(raw), at });
const BY = { viewkey: 'alder', shape: 'p2pool', list: 'birch', sidechain: 'p2pool' };

R.group('29 · who mined a block — the evidence, its order and its words');
{
  const who = (evidence, how, now = T0) => whoMined(held(rawNames([attrRow(H, evidence, BY[evidence] ?? null, 717)], how === undefined ? [] : [claimRow(H, how, BY[how] ?? null)])), now, H, HASH);
  const said = (w) => `${w.how}${w.pool ? ` ${w.pool.name}` : ''}`;
  // every pair of what the rows and what the claims can say. A claims row with `how` null says that nobody claims it
  const PAIRS = {
    viewkey: ['viewkey Alder', 'viewkey Alder', 'viewkey Alder', 'viewkey Alder', 'viewkey Alder'],
    shape: ['shape P2Pool', 'sidechain P2Pool', 'list Birch', 'disputed', 'shape P2Pool'],
    null: ['nobody', 'sidechain P2Pool', 'list Birch', 'disputed', 'nobody'],
  };
  for (const [evidence, want] of Object.entries(PAIRS)) {
    same([undefined, 'sidechain', 'list', 'disputed', null].map((how) => said(who(evidence === 'null' ? null : evidence, how))), want, `${evidence === 'null' ? 'no evidence' : evidence} in the rows, against no claims row, a side chain, a list, a dispute, and an empty one: ${want.join(' · ')}`);
  }
  R.ok(who('viewkey', 'disputed').pool?.name === 'Alder' && whoWords(who('viewkey', 'disputed')).how === 'proven · view key', 'a block that a view key proves stays proven when its claims row says `disputed`');

  const all = [who('viewkey'), who(null, 'sidechain'), who(null, 'list'), who('shape'), who(null, 'disputed'), who(null), whoMined(null, T0, H, HASH), who('viewkey', undefined, T0 + 481), whoMined(held(rawNames([attrRow(H, null)])), T0, H - 1, HASH)].map(whoWords);
  same(all.map((w) => [w.mark, w.name, w.label, w.how, w.say]), [
    ['proof', 'Alder', 'mined by Alder, proven by view key', 'proven · view key', ''],
    ['proof', 'P2Pool', 'mined by P2Pool, proven by its side chain', 'proven · side chain', 'The key and the root that P2Pool publishes for this block both fit it.'],
    ['claim', 'Birch', 'claimed by Birch', "claimed · the pool's own list", 'Birch lists this block as its own. Nothing on the block proves it.'],
    ['form', 'P2Pool', "P2Pool, inferred from the block's form", 'inferred · its form', 'It has the form P2Pool builds. The proof usually follows within ten minutes.'],
    ['none', 'unattributed', 'unattributed, more than one pool has a claim to it', '', 'More than one pool has a claim to this block, so none is named.'],
    ['none', 'unattributed', 'unattributed', '', 'No pool has a claim to it. A name can come minutes or hours after the block, and some miners publish nothing.'],
    [null, '—', 'miner: not looked at yet', '', 'not looked at yet'],
    [null, '—', 'miner: the recorded names are unavailable', '', 'the recorded names are unavailable'],
    [null, '—', 'miner: the recorded names do not go back that far', '', 'the recorded names do not go back that far'],
  ], 'each kind of evidence has its own mark and words');
  R.ok(all.slice(2).every((w) => w.mark !== 'proof' && !/proven|mined by/.test(w.name + w.label + w.how)) && !/solo/i.test(JSON.stringify([all, MARK_WORDS])), "what is no proof has neither a proof's mark nor its words, and `Solo` stands nowhere");
  same(MARK_WORDS, [['proof', 'proven'], ['claim', "the pool's own claim"], ['form', 'inferred from its form'], ['none', 'no pool named']], "the ribbon's legend names the four marks");

  same([who('viewkey', undefined, T0 + 480).how, who('viewkey', undefined, T0 + 481).how, whoMined(held(rawNames([])), T0, H, HASH).how, whoMined({ feed: null, at: T0 }, T0, H, HASH).how], ['viewkey', 'out', 'unread', 'out'], 'an answer counts for eight minutes; a block without a row is not looked at yet, which is not the same as a feed that is out');
  const gap = held(rawNames([attrRow(H - 1, null), attrRow(H - 3, null)]));
  same([H, H - 1, H - 2, H - 3, H - 4].map((h) => whoMined(gap, T0, h, HASH).how), ['unread', 'nobody', 'unread', 'nobody', 'old'], 'a block above the recorded rows or between them may still be looked at; one below them all will not, and is told apart');
  const half = held(rawNames([attrRow(H, 'viewkey', 'alder'), attrRow(H - 1, 'shape', 'p2pool'), attrRow(H - 2, null)], [], {}, { status: 'unavailable' }));
  same([H, H - 1, H - 2].map((h) => whoMined(half, T0, h, HASH).how), ['viewkey', 'shape', 'out'], 'with the claims half out nobody can say that no pool claims a block');
  same([HASH, 'cd'.repeat(32), HASH.toUpperCase(), null].map((hash) => whoMined(held(rawNames([attrRow(H, null)], [claimRow(H, 'list', 'birch')])), T0, H, hash).how), ['list', 'nobody', 'list', 'list'], 'a claim on another block at that height says nothing about this one');

  // rows that say what they cannot: each is dropped alone
  const odd = parseNames(rawNames(
    [attrRow(H, 'viewkey', 'p2pool'), attrRow(H - 1, 'viewkey', 'birch'), attrRow(H - 2, 'shape', 'alder'), attrRow(H - 3, null, 'alder'), attrRow(H - 4, 'viewkey', 'alder', 0), attrRow(H - 5, 'list', 'birch'), [H - 6], attrRow(H - 7, 'viewkey', 'alder')],
    [claimRow(H, 'list', 'p2pool'), claimRow(H - 1, 'sidechain', 'birch'), claimRow(H - 2, 'disputed', 'birch'), claimRow(H - 3, 'list', 'nobody'), claimRow(H - 4, 'viewkey', 'alder'), claimRow(H - 5, 'list', 'birch', 'XY'), claimRow(H - 7, 'list', 'birch')]));
  same([[...odd.rows.keys()], [...odd.claims.keys()]], [[H - 7], [H - 7]], 'a row with evidence, a pool or a count that cannot be is dropped, and the others stay');
  same([null, {}, rawNames([], [], { status: 'unavailable' }), rawNames([], [], { fields: ATTR_FIELDS.slice(1) })].map(parseNames), [null, null, null, null], 'a feed that is not live, or has other fields, is no answer');
  same(parseNames(rawNames([], [], {}, { fields: ['height'] })).claims, null, 'claims with other fields are out, alone');

  const names = parseNames(rawNames([attrRow(H, 'viewkey', 'alder')], [claimRow(H, 'disputed')]));
  const flat = JSON.stringify(names, (_, v) => (v instanceof Map ? [...v] : v));
  R.ok(flat.includes(ADDRESS) && !/PLANTED|observer/.test(flat), 'nothing of `claims.sources` is taken over, and no field that nobody expected');

  // the server's own answer, with every evidence a row can have against every claim there can be on it
  const claimsCore = require('../api/_claims-core.js');
  const wire = (x) => JSON.parse(JSON.stringify(x));
  const PROOFS = [{ pool: 'alder', evidence: 'viewkey', wallet: 0, outputs: 1, tags: '1.2', nonce: 4, mm: 0 }, { pool: 'p2pool', evidence: 'shape', wallet: null, outputs: 740, tags: '1.2.3', nonce: 9, mm: 1 }, { pool: null, evidence: null, wallet: null, outputs: 1, tags: '1.2', nonce: 8, mm: 0 }];
  const CLAIMS = [['p2pool', 'sidechain', T0], ['kryptex', 'list', T0], [null, 'disputed', T0], [null, null, null]];
  const every = PROOFS.flatMap((proof, i) => CLAIMS.map((claim, j) => ({ h: H - 4 * i - j, proof, claim })));
  const attr = core.attrEnvelope({ ...core.newAttr(), rows: every.map((x) => core.attrRow(x.h, x.proof, 1)) }, core.attrRegistry([{ id: 'alder', name: 'Alder', site: 'alder.example', viewKey: 'PLANTED', wallets: [{ address: ADDRESS }], enabled: true }], 1));
  const said9 = claimsCore.claimsEnvelope({ ...claimsCore.newClaims(), rows: every.map((x) => [x.h, HASH.slice(0, 16), ...x.claim]) }, attr.rows);
  const theirs = parseNames(wire({ ...attr, claims: said9 }));
  // three of the twelve claims rows say that nobody claims the block: there is nothing in them to keep
  const tally = { blocks: 0, viewkey: 0, sidechain: 0, list: 0, shape: 0, disputed: 0, unnamed: 0 };
  for (const x of every) {
    const { how } = whoMined({ feed: theirs, at: T0 }, T0, x.h, HASH);
    tally.blocks++;
    tally[how === 'nobody' ? 'unnamed' : how]++;
  }
  same([tally, theirs?.rows.size, theirs?.claims?.size, theirs?.pools.get('kryptex')?.name], [said9.summary, 12, 9, 'Kryptex'], "the server's own answer parses whole, and the page finds as many blocks named by each kind of evidence as the server's own summary counts");
  R.ok(said9.sources.length > 4 && said9.sources.every((x) => x.address && !JSON.stringify(theirs, (_, v) => (v instanceof Map ? [...v] : v)).includes(x.address)), `none of the ${said9.sources.length} addresses that its claims were read from is taken over`);
  same([parseNames(wire({ ...core.attrDegraded([]), claims: claimsCore.claimsDegraded() })), parseNames(wire({ ...attr, claims: claimsCore.claimsDegraded() })).claims], [null, null], 'and its two degraded forms read as out: the whole feed, and the claims alone');

  const page = (source, site) => parseNames(rawNames([], [], { registry: [{ id: 'x', name: 'X', site, source }] })).pools.get('x').page;
  same([page('https://x.example/key', 'x.example'), page(null, 'x.example'), page('javascript:alert(1)', 'x.example'), page('http://x.example', 'x.example'), page(null, 'x.example/a?b'), page(null, null), parseNames(rawNames([])).pools.get('p2pool').page], ['https://x.example/key', 'https://x.example', 'https://x.example', 'https://x.example', null, null, 'https://p2pool.io'], "a pool's link is its published source, else its site, and never anything but https");
  same([parseNames(rawNames([])).pools.get('alder').address, parseNames(rawNames([])).pools.get('aspen').address], [ADDRESS, null], 'an address is one of 95 characters or none');

  const newest = { height: H, hash: HASH };
  const due = (raw, dt, n = newest, asked = 0) => namesDue(held(raw), n, T0 + dt, asked);
  const [named, bare, claimed] = [rawNames([attrRow(H, 'viewkey', 'alder')]), rawNames([attrRow(H, null)]), rawNames([attrRow(H, null)], [claimRow(H, 'list', 'birch')])];
  same([namesDue(null, newest, T0, 0), due(named, 299), due(named, 300), due(claimed, 60), due(bare, 60), due(named, 60, { height: H + 1, hash: HASH })], [true, false, true, false, true, true], 'the names are due when the newest block has none, or after five minutes');
  same([[null, 59], [null, 60], [bare, 59], [bare, 60], [named, 301]].map(([raw, dt]) => (raw ? due(raw, dt, newest, T0) : namesDue(null, newest, T0 + dt, T0))), [false, true, false, true, true], 'and they are asked for once a minute at most, whether or not an answer came');
  same([1, 740, 1204].map(payoutWords), ['1 payout', '740 payouts', '1,204 payouts'], 'payouts are counted in words');
}

R.group('30 · first sightings — the earliest one stays, and two clocks are never mixed');
{
  const nobody = () => false;
  /** Rows by number, with the time each answer gives them. */
  const ans = (times, source = 'first_seen', over = {}) => answerOf({ source, rows: Object.entries(times).map(([n, seen]) => ({ ...row(Number(n), 1, 3_000, 900 - n), seen })), ...over });
  const run = (steps, tracked = nobody) => {
    let s = NO_SIGHTINGS;
    return steps.map(([at, a]) => { const r = sighted(s, a, at, tracked); s = r.held; return r.answer; });
  };
  const seen = (a) => a.rows.map((r) => r.seen);

  same(run([[T0, ans({ 1: T0 - 60, 2: T0 - 50 })], [T0 + 3, ans({ 1: null, 2: null })], [T0 + 6, ans({ 1: T0 + 5, 2: T0 - 55 })]]).map(seen), [[T0 - 60, T0 - 50], [T0 - 60, T0 - 50], [T0 - 60, T0 - 55]], 'an answer from a fresh server blanks nothing, and a later time never takes the place of an earlier one');
  same(run([[T0, ans({ 1: null })], [T0 + 3, ans({ 1: null, 2: null })]]).map(seen), [[null], [null, T0 + 3]], "what an earlier whole answer did not list is seen by this page, now; what was there at the first one stays unknown");
  same([{ truncated: true }, { complete: false }].map((over) => run([[T0, ans({ 1: T0 - 9 }, 'first_seen', over)], [T0 + 3, ans({ 1: T0 - 9, 2: null })]]).at(-1)).map(seen), [[T0 - 9, null], [T0 - 9, null]], 'after a cut list, or one read in part, the page cannot say that it was not there before');
  same(run([[T0, ans({ 1: T0 - 60 })], [T0 + 3, ans({ 1: null, 2: null })], [T0 + 6, ans({ 1: null, 2: T0 - 2 })]]).map(seen).at(-1), [T0 - 60, T0 - 2], "the site's own earlier time replaces the page's");

  const two = run([[T0, ans({ 1: T0 - 60, 2: T0 - 50 }, 'node')], [T0 + 3, ans({ 1: T0 - 58, 2: T0 - 48, 3: T0 + 2 })], [T0 + 6, ans({ 1: T0 - 60, 2: T0 - 50, 3: T0 + 1 }, 'node')]]);
  same(two.map((a) => [a.seenSource, seen(a)]), [['node', [T0 - 60, T0 - 50]], ['node', [T0 - 60, T0 - 50, null]], ['node', [T0 - 60, T0 - 50, T0 + 1]]], "the node's times stay the node's: a time of the site's does not stand among them");
  const over = run([[T0, ans({ 1: T0 - 60 }, 'node')], [T0 + 3, ans({ 2: T0 + 1 })], [T0 + 70, ans({ 2: T0 + 1 })]]);
  same(over.map((a) => [a.seenSource, seen(a)]), [['node', [T0 - 60]], ['node', [null]], ['first_seen', [T0 + 1]]], 'the clock changes only when nothing in the pool has a time by the old one');
  const kept = run([[T0, ans({ 1: T0 - 60 }, 'node')], [T0 + 3, ans({ 2: T0 + 1 })], [T0 + 63, ans({ 2: T0 + 1 })], [T0 + 64, ans({ 2: T0 + 1 })]], (x) => x === id(1));
  same(kept.map((a) => a.seenSource), ['node', 'node', 'node', 'first_seen'], 'one that is tracked and left over a minute ago holds that clock back for nobody');

  const turn = run([[T0, ans({ 1: T0 - 60, 2: T0 - 50 })], [T0 + 3, ans({ 1: T0 - 65, 2: T0 - 55, 3: T0 - 1 }, 'node')], [T0 + 6, ans({ 1: T0 - 61, 2: T0 - 50, 3: T0 - 2 })]]);
  same(turn.map((a) => [a.seenSource, seen(a)]), [['first_seen', [T0 - 60, T0 - 50]], ['first_seen', [T0 - 60, T0 - 50, T0 + 3]], ['first_seen', [T0 - 61, T0 - 50, T0 - 2]]], "and the site's stay the site's when a node's come after them: an earlier one by the other clock takes nobody's place");

  // it leaves at 3 s, one more answer comes without it `dt` later, and then it is back
  const gone = (dt, tracked) => run([[T0, ans({ 1: T0 - 60, 2: T0 - 50 })], [T0 + 3, ans({ 2: T0 - 50 })], [T0 + 3 + dt, ans({ 2: T0 - 50 })], [T0 + 6 + dt, ans({ 1: null, 2: T0 - 50 })]], tracked).at(-1).rows[0].seen;
  same([gone(60, nobody), gone(61, nobody), gone(6_000, (x) => x === id(1))], [T0 - 60, T0 + 67, T0 - 60], 'one that left is remembered for a minute, and for as long as it is tracked');
  const same1 = ans({ 1: T0 - 60 });
  R.ok(run([[T0, same1]])[0].rows[0] === same1.rows[0], 'a row whose time stands is handed on as it is');
}

R.group('31 · two blocks at once, and whose height counts');
{
  const x = (over = {}) => ({ at: 0, known: H, later: true, ...over });
  const b = (tip, newest, settled) => ({ tip, newest, settled });
  // two blocks came: the page hears of both, then reads their lists, the older first
  const course = [b(H + 2, H, H), b(H + 2, H + 2, H), b(H + 2, H + 2, H + 1), b(H + 2, H + 2, H + 2)];
  same(course.map((c) => waitOver(x(), c, 30_000)), [false, false, false, true], 'one that left waits until the lists of all blocks up to the newest answer\'s tip are in');
  same(course.map((c) => waitWord(42, c)), ['a block took 42 · waiting for it', '42 left · waiting for the block', '42 left · waiting for the block', ''], 'and the state word waits with it, and no longer');
  same([waitOver(x(), course[1], 60_000), waitOver(x(), course[1], 60_001)], [false, true], 'it waits a minute at most');
  same([waitOver(x({ later: false }), course[3], 30_000), waitOver(x({ later: false }), b(H, H, H), 30_000), waitOver(x(), b(H, H, H), 30_000)], [false, false, true], 'the first answer without it decides nothing: its tip can be from a node that is behind');
  same([waitOver(x(), b(H + 1, H + 2, H + 1), 30_000), waitOver(x(), b(H + 1, H + 2, H + 2), 30_000)], [false, true], 'a block that the page has and that answer has not is waited for as well');
  same([b(null, H, H), b(null, H + 1, H), b(null, H + 1, H + 1), b(null, H + 2, H + 1)].map((c) => [waitOver(x(), c, 30_000), waitWord(3, c)]), [[false, '3 left · waiting for the block'], [false, '3 left · waiting for the block'], [true, '3 left · waiting for the block'], [false, '3 left · waiting for the block']], 'where no answer names a tip, the lists of the blocks since it left decide');
  same([waitOver(x({ known: null }), b(null, H, H), 30_000), waitOver(x({ known: null }), b(null, H, H), 60_001), waitOver(x({ known: null }), b(H, H, H), 30_000)], [false, true, true], 'and where the block list was not there yet when it left, the first one that comes is no block since then');
  same([waitWord(0, course[0]), waitWord(0, b(null, null, null))], ['', ''], 'with nothing waiting there is no such word');
  const away = { n: 1, id: id(101), last: lastOf(answerOf(), 6, H), here: false, left: T0, height: null, lock: null };
  const lane = (c, over = {}) => laneState(away, undefined, { ...c, now: T0 + 30, unlock: CONF_UNLOCK, ref: SP, unlisted: '', listAt: T0 + 27, ...over }).words;
  const [WAITS, NONE] = ['left the pool · waiting for the block', 'left the pool · in no block seen here'];
  same([...course.map((c) => lane(c)), lane(course[3], { listAt: T0 }), lane(course[1], { now: T0 + 61 }), lane(b(null, H, H)), lane(b(null, H + 1, H + 1))], [WAITS, WAITS, WAITS, NONE, WAITS, NONE, WAITS, NONE], 'the lane and the inspector wait for one that left by the same rule');

  same([confirmationsOf(H, H), confirmationsOf(H - 9, H), confirmationsOf(H + 1, H), confirmationsOf(H, null)], [1, 10, null, null], 'confirmations count from the block list, and a height it has not reached has none');
  const t = (height) => ({ n: 1, id: id(1), last: null, here: false, left: null, height, lock: 0 });
  const st = (height, newest) => laneState(t(height), undefined, { newest, tip: null, settled: null, now: T0, unlock: CONF_UNLOCK, ref: SP, unlisted: '', listAt: T0, read: READ_NONE });
  same([st(H, H).words, st(H + 3, H).words, st(H + 3, H).kind, railOf(t(H + 3), st(H + 3, H), true, CONF_UNLOCK).count, st(H, null).words], ['in 3,800,000 · 1 of 10 · ~18 min to go', 'in 3,800,003 · — of 10', 'mined', '—/10', 'in 3,800,000 · — of 10'], 'one mined above the block list is mined, with an em-dash for its confirmations');
  const B = { height: H + 3, hash: HASH, tx_count: 1, tx_hashes: [id(1)], block_weight: 9_000, timestamp: T0 - 5 };
  same([blockWords(parseFoundBlock(B, H + 3), H, T0), chainWords(parseChainTx({ txid: id(1), confirmed: true, block_height: H + 3, blob_size: 1500, fee: 30_000_000, input_count: 1, output_count: 2 }, id(1)), H)], ['block 3,800,003 · — confirmations · 1 tx · 9.0 KB · 5 s ago', 'mined in 3,800,003 · — confirmations · 1 in · 2 out · 1,500 B · 20,000 pcn/B'], "find's line says the same of a block or a transaction up there");
}

R.group('32 · the inspector: a transaction — what it still needs, its slots, its rings');
{
  /** The share of tries in which `k` blocks have come by `x` mean intervals: Erlang's own sum. */
  const by = (k, x) => { let term = Math.exp(-x), sum = term; for (let i = 1; i < k; i++) { term *= x / i; sum += term; } return 1 - sum; };
  const off = [1, 2, 3, 5, 10, 11, 17, 60, 100].flatMap((k) => [[-1.2816, 0.1], [1.2816, 0.9]].map(([z, p]) => [k, p, by(k, gq(k, z, SP) / SP)])).filter(([, p, got]) => Math.abs(got - p) > 0.004);
  same(off, [], 'the span really holds eight tries in ten, for 1 to 100 blocks: by Erlang\'s sum, within 0.4 points');

  same([45, 59.6, 65, 1230, 3599.6, 7_199, 11_220, 90_000, 172_800, 259_200].map(fDur), ['45 s', '1 m 00 s', '1 m 05 s', '20 m 30 s', '1 h 00 m', '2 h 00 m', '3 h 07 m', '25 h 00 m', '2 d', '3 d'], 'a wait in words, from seconds to days');
  same([[13, 80], [40, 300], [765, 1748], [95, 300], [11_000, 18_000], [260_000, 350_000]].map(([a, z]) => fBand(a, z)), ['13–80 s', '40 s–5 min', '13–29 min', '2–5 min', '3–5 h', '3–4 d'], 'and a span of two, in one unit where it can be');

  const at = { newest: H, now: T0, ref: SP, modelled: true };
  const say9 = (over = {}) => ({ newest: H, tip: null, settled: null, now: T0, unlock: CONF_UNLOCK, ref: SP, unlisted: '', listAt: T0, read: READ_NONE, ...over });
  const pend = (n) => laneSee(laneAdd([], id(n)), { answer: plain, at: T0, newest: H, mined: new Map(), asked: new Map(), read: READ_NONE })[0];
  const un = (t, over = {}, s = {}) => { const u = unlockOf(t, laneState(t, undefined, say9(over)), { ...at, ...over, ...s }); return [u.needs, u.at, u.when, u.span]; };
  const mined1 = (height, lock = 0) => ({ n: 1, id: id(1), last: null, here: false, left: null, height, lock });
  // 10 blocks of 123 s are 1,230 s; the tenth part of them is by 772 s, nine tenths by 1,748 s
  same([un(pend(1)), un(pend(101)), un(pend(201))], [['10 blocks', '#3,800,010', '~20 m 30 s', '13–29 min'], ['11 blocks', '#3,800,011', '~22 m 33 s', '14–32 min'], ['18 or more', '—', '—', '—']], 'pending: ten blocks counted from the one it is projected into, and no date past the eighth');
  same([un(mined1(H)), un(mined1(H - 8)), un(mined1(H - 9)), un(mined1(H + 3))], [['9 blocks', '#3,800,009', '~18 m 27 s', '11–27 min'], ['1 block', '#3,800,001', '~2 m 03 s', '13 s–5 min'], ['done', '#3,800,000', 'now', '—'], ['—', '#3,800,012', '—', '—']], 'mined: what is left of ten, down to the last one; unlocked; and one above the block list');
  same([un(mined1(H - 20, H + 40)), un(mined1(H - 20, T0 + 12 * 86_400)), un(mined1(H - 20, T0 - 5))], [['39 blocks', '#3,800,039', '~1 h 20 m', '64–97 min'], ['its date', '—', 'in 12 d', '—'], ['done', '#3,799,989', 'now', '—']], 'a lock of its own is kept to: a height, a date, and one that is over');
  same([pend(1), mined1(H - 8, null), mined1(H - 9, null), mined1(H - 99, null), mined1(H + 3, null)].map((t) => un(t)), [['10 blocks', '#3,800,010', '~20 m 30 s', '13–29 min'], ['1 or more', '#3,800,001 or later', '~2 m 03 s or more', '13 s–5 min or more'], ['—', '—', '—', '—'], ['—', '—', '—', '—'], ['—', '#3,800,012 or later', '—', '—']], 'while nobody has read whether it has one, a mined one needs so many or more, its block is that one or a later one, and once ten are there nothing is said');
  same([un(pend(1), { unlisted: 'the pool read failed' }), un(pend(1), {}, { modelled: false }), un(pend(1), { ref: null })], [['—', '—', '—', '—'], ['—', '—', '—', '—'], ['10 blocks', '#3,800,010', '—', '—']], 'without a current list, or without a model, nothing is said; without a time a block, no time');

  const slots = (t, over = {}, modelled = true) => slotsOf(t, laneState(t, undefined, say9(over)), CONF_UNLOCK, modelled).map((s) => `${s.state || '.'}${s.label}`).join(' ');
  same([slots(pend(1)), slots(pend(101)), slots(pend(201)), slots(pend(1), {}, false)], ['cur+1 . . . . . . . . .', 'cur+2 . . . . . . . . .', 'cur>8 . . . . . . . . .', 'cur— . . . . . . . . .'], 'pending: ten empty slots, and in the first, the next one to fill, the block it is projected into');
  same([slots(mined1(H)), slots(mined1(H - 8)), slots(mined1(H - 9)), slots(mined1(H + 3))], [
    'on·000 cur·001 .·002 .·003 .·004 .·005 .·006 .·007 .·008 .·009', 'on·992 on·993 on·994 on·995 on·996 on·997 on·998 on·999 on·000 cur·001',
    'done·991 done·992 done·993 done·994 done·995 done·996 done·997 done·998 done·999 done·000', '.·003 .·004 .·005 .·006 .·007 .·008 .·009 .·010 .·011 .·012',
  ], 'mined: one slot per confirmation, the next one marked, each with the end of its height');
  same([slots(mined1(H - 20, H + 40)), slots(mined1(H - 20, T0 + 9e6))], ['on on on cur . . . . . .', 'cur . . . . . . . . .'], 'a longer lock: a slot per tenth of it, 21 of 60 fill three, and none has a height, for it stands for several; a date fills none');

  same([fExact(6e11), fExact(600_012_300_000), fExact(1e12), fExact(0), fExact(1), fExact(12_345_678_900_000)], ['0.6', '0.6000123', '1', '0', '0.000000000001', '12.3456789'], 'an amount with every decimal it has, and no zero after the last');
  same([lockWords(null), lockWords(0), lockWords(H + 40), lockWords(T0), lockWords(2 ** 64), fUTC(T0)], ['none', 'none', 'until block 3,800,040', 'until 2027-01-15 08:00:00 UTC', 'for good', '2027-01-15 08:00:00 UTC'], 'a lock in words: none, a height, a date, for good');
  same([seatWords(plain, id(101)), seatWords(answerOf({ truncated: true }), id(1)), seatWords(plain, id(999)), rctWords(6), rctWords(5), rctWords(99), rctWords(null)], ['seat 7 of 12', 'seat 1 of 4,200', '', 'CLSAG · Bulletproofs+', 'CLSAG · Bulletproofs', '', ''], 'its seat is among everything pending, and a signature type nobody knows is not named');

  const art = funnelOf([16, 11], 2);
  const kinds = (a) => Object.fromEntries(['member', 'image', 'out', 'fee'].map((k) => [k, a.strands.filter((s) => s.kind === k).length]));
  same([kinds(art), kinds(funnelOf([16, 16, 16, 16, 16, 16], 11)), kinds(funnelOf([16], 1)), kinds(funnelOf([], 0))], [{ member: 27, image: 2, out: 2, fee: 1 }, { member: 64, image: 4, out: 4, fee: 1 }, { member: 16, image: 1, out: 1, fee: 1 }, { member: 0, image: 0, out: 0, fee: 1 }], 'the funnel has a strand for each ring member, image and output it is given, four inputs and four outputs at the most');
  const spread = art.strands.filter((s) => s.kind === 'member');
  R.ok(art.strands.every((s) => Object.keys(s).join() === 'kind,p' && s.p.length === 8) && new Set(spread.slice(0, 16).map((s) => s.p.slice(4).join())).size === 1 && new Set(spread.slice(0, 16).map((s) => s.p[1])).size === 16 && spread.every((s) => s.p[0] === 6),
    'a strand is its kind and its path: by nothing in it could one member of a ring be told from another');
  const rings = [[16], [16, 11], [16, 16, 16], [11, 16, 16, 128]].flatMap((sizes) => { const m = funnelOf(sizes, 2).strands.filter((s) => s.kind === 'member'); return sizes.map((n) => m.splice(0, n).map((s) => s.p[1])); });
  R.ok(rings.every((ys) => { const by = ys.slice(1).map((y, i) => y - ys[i]); return Math.max(...by) - Math.min(...by) < 1e-9 && by[0] > 0; }), `and the strands of each of ${rings.length} rings are equally far apart: none stands off from the others`);
  /** For each dot of a kind, in ms: how long it goes from `a` px to `b` px, and from one passing of `a` to the next. */
  const laps = (list, kind, a, b) => list.flatMap((s, i) => (s.kind !== kind ? [] : [...dotsOf(s, i, 0).keys()].map((q) => {
    // one that never comes by, as when it stands still, is no number, and nothing below holds for it
    const x = (t) => dotsOf(s, i, t / 1000)[q][0], pass = (at, t) => { for (const end = t + 20_000; t < end; t += 2) if (x(t) < at && x(t + 2) >= at) return t; return NaN; };
    const first = pass(a, 0);
    return [pass(b, first) - first, pass(a, first + 10) - first];
  })));
  const moving = funnelOf([16, 16], 2).strands, went = [['member', 40, 90], ['image', 130, 165], ['out', 225, 270]].map((x) => laps(moving, ...x));
  const even = (l) => [0, 1].every((k) => { const v = l.map((x) => x[k]); return Math.max(...v) - Math.min(...v) <= 4 && Math.min(...v) > 300; });
  same([went.map((l) => l.length), went.map(even)], [[32, 6, 6], [true, true, true]], 'one dot goes along each member of a ring, and three along each key image and output: all of a kind at one pace, again and again, so by no dot could a member be told from another either');
  same(moving.map((s, i) => dotsOf(s, i, null).map(String)).map((l) => l.length === 1 && l[0]).filter(Boolean).length, moving.length, 'and where nothing may move, one stands on each');

  // what one read of a transaction brings
  const K = (n) => (0xe0000000 + n).toString(16).repeat(8);
  const tx = parseChainTx({ txid: id(9), confirmed: true, block_height: H, rct_type: 6, unlock_time: 0, inputs: [{ key_image: K(1).toUpperCase(), ring_member_count: 16 }, { key_image: 'zz' }], outputs: [{ stealth_key: K(2), view_tag: 'A7' }, 7], extra_hex: `01${K(3)}` }, id(9));
  same([tx.spends, tx.outs, tx.rct, tx.lock, tx.pub], [[{ ring: 16, image: K(1) }, { ring: null, image: null }], [{ key: K(2), tag: 'a7' }], 6, 0, K(3)], 'its key images, its one-time keys and view tags, its signature type and its public key; what cannot be read is nothing');
  const pub = (extra) => parseChainTx({ txid: id(9), confirmed: true, block_height: H, extra_hex: extra }, id(9)).pub;
  same([pub(`020901${'11'.repeat(8)}01${K(3)}`), pub(`0321${'00'}${'22'.repeat(32)}01${K(3)}`), pub(`0402${K(4)}${K(5)}01${K(3)}`), pub(`01${K(3).slice(2)}`), pub(`ff01${K(3)}`), pub(''), pub(null)], [K(3), K(3), K(3), null, null, null, null], 'the public key is found behind a nonce, a merge mining tag and more keys, and not guessed behind anything else');
  const t0 = { ...mined1(H), lock: null };
  const told = (lock, height = H) => laneSee([t0], { answer: null, at: T0, newest: H, mined: new Map(), read: READ_NONE, asked: new Map([[id(1), { at: T0, newest: H, busy: false, got: parseChainTx({ txid: id(1), confirmed: true, block_height: height, unlock_time: lock }, id(1)) }]]) })[0].lock;
  same([told(H + 60), told(H + 60, H - 1), told(0)], [H + 60, H + 60, 0], "a lock that is read after its block's list named it still counts, whatever block it is told with, and so does that it has none");
}

R.group('33 · the inspector: a mined block — its facts, its reward, its mosaic');
{
  const B = { height: H, hash: HASH.toUpperCase(), tx_count: 2, tx_hashes: [id(1).toUpperCase(), id(2)], block_weight: 117_000, timestamp: T0 - 41, reward: 600_300_000_000, difficulty: 7.7e11, miner_tx_hash: id(77), pool_name: 'Solo/Unknown' };
  const got = parseFoundBlock(B, H);
  same(got, { height: H, hash: HASH, txs: 2, weight: 117_000, timestamp: T0 - 41, reward: 600_300_000_000, difficulty: 7.7e11, coinbase: id(77), ids: [id(1), id(2)], dropped: false }, 'a read brings the hash, the reward, the difficulty, the coinbase and the list, in order; `pool_name` is not taken over');
  same([{ tx_hashes: [] }, { tx_hashes: undefined }, { tx_hashes: [id(1), 'x'] }, { tx_count: 0, tx_hashes: [] }].map((o) => parseFoundBlock({ ...B, ...o }, H).ids), [null, null, null, []], 'a list that is not the whole one is none; an empty block has an empty one');
  const zero = parseFoundBlock({ ...B, block_weight: 0, timestamp: 0, reward: 0, difficulty: 0, miner_tx_hash: '' }, H);
  same([zero.weight, zero.timestamp, zero.reward, zero.difficulty, zero.coinbase], [null, null, null, null, null], 'a weight, a time, a reward or a difficulty of 0 is one the node did not give');

  const feed = [{ height: H, hash: HASH, txs: 2, sizeKB: 117, reward: 0.6003, difficulty: 7.7e11, timestamp: T0 - 41 }];
  same(blockFacts(H, feed, undefined), { ...got, coinbase: null, ids: null }, 'the block list alone gives all but the coinbase and the list');
  same([blockFacts(H, feed, got)?.ids, blockFacts(H, [], got)?.ids, blockFacts(H + 1, feed, undefined)], [got.ids, got.ids, null], 'a read adds them; of a block that neither has, nothing is known');
  const other = [{ ...feed[0], hash: 'cd'.repeat(32) }];
  same([replaced(got, feed[0]), replaced(got, other[0]), replaced(got, undefined), blockFacts(H, other, got).ids], [false, true, false, null], 'when the list shows another block at that height, what was read is not about it');
  const gone = parseFoundBlock({ ...B, orphan: true }, HASH);
  same([gone.dropped, parseFoundBlock({ ...B, orphan: false }, HASH).dropped, replaced(gone, undefined), replaced(gone, feed[0]), blockFacts(H, [], gone), droppedWords(H)], [true, false, true, true, null, 'the node knows this block, but the chain has another one at 3,800,000'], 'a block that the node knows and that is not in its chain says nothing about the one at its height, in the block list or far below it');

  const kept = (hs, stays = () => false) => hs.reduce((m, h) => keepRead(m, { ...got, height: h }, stays), new Map());
  const many = Array.from({ length: 30 }, (_, i) => H - i);
  const [last24, old] = [kept(many), kept([...many.slice(0, 23), H - 900, H + 1, H + 2])];
  same([[...last24.keys()], [...old.keys()].slice(-3), old.size, [...kept([1, 2, 3, 1]).keys()]], [many.slice(6), [H - 900, H + 1, H + 2], 24, [2, 3, 1]], 'what was read of a block is kept for the last 24 that were read, in the order they were read: an old one that a reader opens is not the first to go');
  R.ok(keepRead(last24, last24.get(H - 10), () => false) === last24, 'and the same answer a second time changes nothing');
  same([[...kept(many, (h) => h === H - 2).keys()], [...kept(many.slice(0, 24), () => true).keys()].length], [[H - 2, ...many.slice(7)], 24], 'one that is open, or in what find says, stays however many are read after it, and the next one makes room instead');

  same([rewardOf(600_300_000_000, 300_000_000, false), rewardOf(600_290_000_000, 300_000_000, true), rewardOf(6e11, 0, false), rewardOf(600_300_000_000, null, true), rewardOf(null, 5, true), rewardOf(700_000_000_000, 300_000_000, true), rewardOf(600_290_000_000, 300_000_000, false)], [
    { total: '0.6003', tail: '0.6', fees: '0.0003' }, { total: '0.60029', tail: '0.6', fees: '0.0003', penalty: '0.00001' }, { total: '0.6', tail: '0.6', fees: '0' }, { total: '0.6003' }, { total: '—' }, { total: '0.7' }, { total: '0.60029' },
  ], 'the reward is the tail and the fees, less a penalty where the block weighs more than the median; figures that do not add up are not split');
  same([intervalWords(T0, T0 - 134), intervalWords(T0, T0), intervalWords(T0 - 12, T0), intervalWords(null, T0), intervalWords(T0, null)], ['2:14', '0:00', '−0:12', '—', '—'], "the interval is by two miners' clocks, so it can be negative");

  // three seen pending, and the miner's own transaction with 740 payouts
  const rows = answerOf({ rows: [row(1, 1, 40_000, 9_000, 'slow'), row(2, 1, 30_000, 900_000, 'fastest'), row(3, 1, 18_000, 80_000, 'normal')] }).rows;
  const saw = new Map(rows.map((r) => [r.txid, r]));
  const ids = [3, 1, 2].map(id);
  const m = mosaicOf(ids, saw, 117_000);
  same([m.rows.map((r) => parseInt(r.txid.slice(0, 8), 16)), m.rest, m.enough], [[2, 3, 1], 29_000, true], 'with every transaction seen, a coinbase of 29 KB is still the quarter that is left over; the highest fee comes first');
  same([mosaicOf([id(1), id(8)], saw, 80_000).enough, mosaicOf([id(1), id(8)], saw, 80_001).enough, mosaicOf([id(8)], saw, 9_000).rest, mosaicOf(ids, saw, null), mosaicOf(ids, saw, 0)], [true, false, 9_000, null, null], 'half of the weight is enough for a mosaic, and less is not; without a weight there is none');
  same([mosaicOf(ids, saw, 88_000).rest, mosaicOf(ids, saw, 87_999)], [0, null], 'and none from weights that do not add up: a part cannot weigh more than the block');
  const NODE = ' A node does not say what a mined one weighs, so there is no mosaic.';
  same([fewWords(0, 44), fewWords(0, 1), fewWords(12, 1044), fewWords(5, 5), fewWords(1, 1)], [
    `This page saw none of its 44 transactions pending.${NODE}`, `This page did not see its transaction pending.${NODE}`, `This page saw 12 of its 1,044 transactions pending, less than half of its weight.${NODE}`,
    ...[0, 1].map(() => "This page saw all of its transactions pending, but they are less than half of its weight: the rest is the miner's own. So there is no mosaic."),
  ], 'the sentence that says why there is none: how many were seen, and where all were, that the rest is the miner\'s own');
  same([fewWords(0, 44, true), fewWords(0, 1, true), fewWords(5, 5, true) === fewWords(5, 5)], ['This page saw none of its 44 transactions pending. Without their weights there is no mosaic.', 'This page did not see its transaction pending. Without its weight there is no mosaic.', true], 'where the read of their weights failed, it does not say that nobody knows them');
  const paid = (...hs) => ({ rows: new Map(hs.map((h) => [h, { height: h, txs: h - 9 }])), count: hs.length });
  same([10, 9, 11, 8].map((h) => feeRowWords(paid(12, 10, 9), h)).concat(feeRowWords(paid(), 5), feeRowWords(null, 10)), [
    'The bar is from the recorded fee row.', 'Its recorded fee row has no transaction in it.', 'No fee row is recorded for it.', 'The recorded fee rows do not go back that far.', 'No fee row is recorded for it.', 'There are no recorded fee rows to go by.',
  ], 'and the one about the fee rows: there, one of an empty block, missing, further back than they go, or none to go by, when nobody can say that a block has none');
  /** Its share of the picture, by its corners; and whether a point is in it. */
  const area = ({ at }) => Math.abs(at.reduce((s, [x, y], i) => { const [u, v] = at[(i + 1) % at.length]; return s + x * v - u * y; }, 0)) / 2 / MOSAIC_COLS;
  const holds = ({ at }, x, y) => at.reduce((on, [a, b], i) => { const [c, d] = at[(i + 1) % at.length]; return b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b) ? !on : on; }, false);
  // the middle of each column, at 200 heights
  const spots = Array.from({ length: MOSAIC_COLS * 200 }, (_, i) => [(i % MOSAIC_COLS) + 0.5, (Math.floor(i / MOSAIC_COLS) + 0.5) / 200]);
  /** What is wrong with the shapes of `list` in a block of `weight`. */
  const wrong = (list, weight) => {
    const got = mosaicShapes(list, weight), on = spots.map(([x, y]) => got.filter((s) => holds(s, x, y)).map((s) => s.id));
    const part = (r) => r.weight / weight, out = [];
    let sum = 0;
    list.forEach((r, i) => {
      const s = got[i];
      if (s?.id !== r.txid || Math.abs(area(s) - part(r)) > 1e-9) out.push(`${i}: ${s && area(s)} for ${part(r)}`);
      if (Math.abs(on.filter((ids) => ids.includes(r.txid)).length / spots.length - part(r)) > 1e-3) out.push(`${i} covers another share`);
      if (Math.abs(s.at[0][0] + s.at[0][1] - (sum * MOSAIC_COLS) / weight) > 1e-9) out.push(`${i} does not begin where the one before it ends`);
      if (s.at.some(([, y]) => y < 0 || y > 1)) out.push(`${i} leaves the picture`);
      const xs = s.at.map(([x]) => x), from = Math.floor((sum * MOSAIC_COLS) / weight + 1e-9);
      sum += r.weight;
      if (Math.min(...xs) !== from || Math.max(...xs) !== Math.ceil((sum * MOSAIC_COLS) / weight - 1e-9)) out.push(`${i} reaches into a column that it has nothing in`);
    });
    if (got.length !== list.length || on.some((ids) => ids.length > 1)) out.push('two on one spot');
    return [out, Math.round((on.filter((ids) => !ids.length).length / spots.length) * 1000) / 1000];
  };
  same(wrong(m.rows, 117_000), [[], Math.round((29 / 117) * 1000) / 1000], "each is one shape with the share of the picture that it has of the block, begins where the one before it ends, and lies on no other and in no column that it has nothing in; what stays free is the block's weight less theirs");
  const edge = [1000, 1000, 2000, 36_000].map((weight, i) => ({ ...rows[0], txid: id(50 + i), weight }));
  same([wrong(edge, 40_000), wrong(edge.slice(0, 2), 40_000), wrong([], 40_000)], [[[], 0], [[], 0.95], [[], 1]], 'also where one ends at the foot of a column, and in a block that is full of them or has none');
}

R.group('34 · the inspector: a projected block — the model\'s figures, its curve and its tiles');
{
  const f1 = nextFacts(plain, 1);
  same([f1.block.txCount, f1.block.weight, f1.rows.length, f1.span, f1.behind, f1.queued], [6, 255_000, 6, '650,000–900,000', { txs: 6, weight: 160_000 }, 2], 'block +1: what is in it, its span, and what waits deeper');
  same([nextFacts(plain, 2).behind, nextFacts(plain, 3).block.txCount, nextFacts(plain, 3).span, nextFacts(plain, 8).behind], [{ txs: 2, weight: 40_000 }, 0, '—', { txs: 2, weight: 40_000 }], 'an empty one has no span, and only what is past the eighth waits behind it');
  const raw = rawQueue({ truncated: true });
  raw.blocks[1] = { ...raw.blocks[1], tx_count: 900, weight: 299_000, fees: 77_000_000_000 };
  const cut = nextFacts(okQ(raw), 2);
  same([cut.block.txCount, cut.block.weight, cut.block.fees, cut.rows.length, nextFacts(okQ(raw), 1).behind], [900, 299_000, 77_000_000_000, 4, { txs: 900 + 4_190, weight: 299_000 + 40_000 }], "on a cut list every figure is the model's, and nothing is added up from the rows");
  same([nextFacts(answerOf({ model: false }), 1), blockSeat(cut, id(102)), blockSeat(cut, id(1))], [null, 'seat 2 of 900', ''], 'without a model there is nothing to say; a seat counts among what the model put there');
  same([tileWords(plain.rows[0], 'seat 1 of 6'), tileWords({ ...plain.rows[0], tier: null, weight: null, rate: null, inputs: null })], ['seat 1 of 6 · fastest · 40,000 wt · 900,000 pcn/wt · 2 in → 2 out', 'no tier · — wt · — pcn/wt'], 'a tile in words');

  const crowd = answerOf({ rows: light(120, 1, 1, 2_500) });
  const tiles = fieldTiles(nextFacts(crowd, 1).rows, MEDIAN);
  const cell = 1 / 48;
  const hit = (a, b) => a.x < b.x + b.w - 1e-9 && b.x < a.x + a.w - 1e-9 && a.y < b.y + b.h - 1e-9 && b.y < a.y + a.h - 1e-9;
  R.ok(tiles.length === 120 && tiles.every((t) => t.w === t.h && t.x >= -1e-9 && t.y >= -1e-9 && t.x + t.w <= 1 + 1e-9 && t.y + t.h <= 1 + 1e-9) && !tiles.some((a, i) => tiles.slice(i + 1).some((b) => hit(a, b))), '120 transactions: 120 squares, all inside, and none on another');
  R.ok(Math.abs(tiles[0].x + tiles[0].w - 1) < 1e-9 && tiles[0].y === 0, 'the first in line stands at the right, where a block is mined first');
  const mix = fieldTiles(answerOf({ rows: [row(1, 1, 40_000, 9), row(2, 1, 10_000, 8), row(3, 1, 2_500, 7)] }).rows, MEDIAN);
  const side = (w) => Math.sqrt((w / MEDIAN) * (48 * 48) / 1.175) * cell;
  R.ok(mix.every((t, i) => Math.abs(t.w - side([40_000, 10_000, 2_500][i])) <= cell / 2 + 1e-9) && mix[0].name === '40.0 KB' && !mix[2].name, 'the area is by weight, to the nearest cell, and a big one says its weight', say(mix));
  // six of 40 to 45 KB: at the usual scale the squares leave no place for the last ones
  const few = fieldTiles(f1.rows, MEDIAN), sides = few.map((t) => Math.round(t.w * 48));
  const from = Math.max(...sides.map((s, i) => f1.rows[i].weight / (s + 0.5) ** 2)), to = Math.min(...sides.map((s, i) => f1.rows[i].weight / (s - 0.5) ** 2));
  R.ok(few.length === 6 && from <= to && from > (1.175 * MEDIAN) / 48 ** 2 && !few.some((a, i) => few.slice(i + 1).some((b) => hit(a, b))), 'where they do not fit at that scale, one smaller scale holds for all of them, not for the last ones alone', say([sides, from, to]));
  same([fieldTiles(crowd.rows, 100_000).length, fieldTiles([], MEDIAN)], [120, []], 'and none is left out');

  const tiers = RATES.map((rate, i) => ({ tier: ['slow', 'normal', 'fast', 'fastest'][i], rate, block: 1 }));
  const scale = curveScale(f1.rows, tiers);
  same([curveY(scale.lo, scale), curveY(scale.hi, scale), scale.lo < 20_000, scale.hi > 4_000_000, curveScale([], null)], [0, 1, true, true, null], 'the curve reaches from below the lowest rate to above the highest, on a log scale');
  same(curveMarks(tiers, scale).map((x) => x.words), ['20k', '80k', '320k', '4M'], "its lines are the node's four rates");
  R.ok(curveMarks(tiers.map((t, i) => ({ ...t, rate: 20_000 + i })), scale).length === 1, 'two that would stand on each other are one');
  const steps = curveSteps(f1.rows, MEDIAN, scale);
  R.ok(steps.length === 6 && Math.abs(steps[0].x + steps[0].w - 1) < 1e-9 && steps.slice(1).every((s, i) => Math.abs(s.x + s.w - steps[i].x) < 1e-9) && Math.abs(1 - steps.at(-1).x - 0.85) < 1e-9 && steps.slice(1).every((s, i) => s.y >= steps[i].y), 'one step for each transaction, from the right, as wide as its weight; 255 of 300 KB reach to 85 %');
}

/* ── MM-5: the shapes, taken apart ─────────────────────────────────────── */

/** The outlines in a path of M, L, H, V, h and Z: each a list of corners. */
function outlines(d) {
  const out = [];
  let x = 0, y = 0;
  for (const [, c, rest] of d.matchAll(/([MLHVhZ])([^MLHVhZ]*)/g)) {
    const n = rest.trim().split(/[ ,]+/).filter(Boolean).map(Number);
    if (c === 'Z') continue;
    if (c === 'M' || c === 'L') [x, y] = n;
    else if (c === 'H') [x] = n;
    else if (c === 'V') [y] = n;
    else x += n[0];
    if (c === 'M') out.push([]);
    out.at(-1).push([x, y]);
  }
  return out;
}
/** Whether a point is inside one of them. */
const inside = (lines, x, y) => lines.some((at) => at.reduce((on, [a, b], i) => { const [c, d] = at[(i + 1) % at.length]; return b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b) ? !on : on; }, false));
const near = (a, b, by = 0.006) => Math.abs(a - b) <= by;

R.group('35 · the recorder\'s minutes — what was recorded, what was not, and the strata');
{
  const POOL = ['t', 'height', 'b0', 'b1', 'b2', 'b3', 'n0', 'n1', 'n2', 'n3', 'r0', 'r1', 'r2', 'r3'];
  const row1 = (t, b = [60_000, 30_000, 20_000, 10_000], height = H + 1, n = [6, 3, 2, 1]) => [t, height, ...b, ...n, 20_000, 80_000, 320_000, 4_000_000];
  const raw = (samples, over = {}) => ({ source: 'recorder', status: 'live', res: '1m', updatedAt: T0, rule: 'r', fields: [...POOL], samples, ...over });
  same(POOL_FIELDS, POOL, "the field list is the recorder's own");
  same(parsePoolRecord(raw([row1(T0)])), [{ t: T0, height: H, bytes: [60_000, 30_000, 20_000, 10_000], txs: [6, 3, 2, 1] }], "a sample's height is the node's count of blocks, so the newest block it knew is the one before");
  same([raw([row1(T0)], { status: 'unavailable' }), raw([row1(T0)], { res: '10m' }), raw([row1(T0)], { fields: POOL.slice(1) }), raw(null), null, 'x', []].map(parsePoolRecord), Array(7).fill(null), 'an answer that is not live, is of another step, has other fields or no samples is no record');
  same(parsePoolRecord(raw([row1(T0), row1(T0), row1(T0 - 60), [T0 + 60], row1(T0 + 120, [1, 2, 3, -4]), row1(T0 + 180, [1, 2, 3, 0.5]), row1(T0 + 240, [0, 0, 0, 0], null)])).map((m) => [m.t - T0, m.height]), [[0, H], [240, null]], 'a sample that is short, not a count, or not after the one before it is left out; one without a height has none');
  same(parsePoolRecord(raw([])), [], 'and a record with nothing in it is one');

  // ten minutes up to T0: the first, and two in the middle, are missing
  const all = parsePoolRecord(raw([9, 8, 7, 4, 3, 2, 1].map((k) => row1(T0 - k * 60, [k * 10_000, 3_000, 2_000, 1_000]))));
  const ten = strataOf(all, T0, 600);
  same(ten.map((p) => [(T0 - p.from) / 60, (T0 - p.to) / 60, p.m && p.m.bytes[0]]), [[10, 9, null], [9, 8, 90_000], [8, 7, 80_000], [7, 6, 70_000], [6, 4, null], [4, 3, 40_000], [3, 2, 30_000], [2, 1, 20_000], [1, 0, 10_000]], 'two missing minutes are a gap of two minutes, between the ones on both sides of it');
  same(strataOf(all, T0, 210).map((p) => [T0 - p.from, T0 - p.to, !!p.m]), [[210, 180, true], [180, 120, true], [120, 60, true], [60, 0, true]], 'the one that the window begins in is cut there');
  const loose = [0, 62, 120, 211, 270].map((t) => ({ t: T0 + t, height: H, bytes: [1, 1, 1, 1], txs: [1, 1, 1, 1] }));
  same(strataOf(loose, T0 + 330, 330).map((p) => [p.from - T0, p.to - T0, !!p.m]), [[0, 62, true], [62, 120, true], [120, 180, true], [180, 211, false], [211, 270, true], [270, 330, true]], 'the recorder starts a second or two early or late, and no gap comes of that; past a minute and a half one does');
  const upTo = (dt) => strataOf(all, T0 + dt, 600).at(-1);
  same([upTo(120), upTo(180), upTo(240)].map((p) => [p.from - T0, p.to - T0, !!p.m]), [[-60, 0, true], [-60, 0, true], [0, 240, false]], 'the newest minutes are not missing yet: only past three of them is there a gap at the end');
  same(strataOf([], T0, 600), [{ from: T0 - 600, to: T0, m: null }], 'and with nothing recorded there is nothing but a gap');
  same([strataEnd([], T0 + 1), strataEnd(all, T0 - 60), strataEnd(all, T0 + 60), strataEnd([], T0)], [T0 + 60, T0, T0 + 60, T0], "the right edge is the end of this minute, and a reader's clock that is behind does not cut off what was recorded");

  same([strataTop(ten, 300_000, 200_000), strataTop(ten, 40_000, 20_000), strataTop(ten, 40_000, 120_000), strataTop(ten, null, null)], [600_000, 96_000, 120_000, 96_000], 'the scale goes to twice the median, or as high as the peak or the page\'s own answer when that is higher');
  same([stratumWords(ten[1]), stratumWords(ten[4]), stratumWords(ten[0]).head, stratumWords({ from: T0, to: T0 + 60, m: { ...all[0], height: null } }).head], [
    { head: '07:51 · block 3,800,000 · 96.0 KB · 12 tx', tiers: ['90.0 KB · 6 tx', '3.0 KB · 3 tx', '2.0 KB · 2 tx', '1.0 KB · 1 tx'] },
    { head: '07:54–07:56 · 2 minutes not recorded', tiers: ['—', '—', '—', '—'] }, '07:50–07:51 · 1 minute not recorded', '07:51 · block — · 96.0 KB · 12 tx',
  ], 'a minute in words: its time, the height, its bytes and transactions by tier; and a gap, with no figure in it');
  const full = strataOf(all.slice(-4), T0, 240), late = strataOf(all, T0 + 720, 1_200);
  same([strataNote(full, T0, false), strataNote(ten, T0, false), strataNote(full, T0, true), strataNote(late, T0 + 720, false), strataNote(late, T0 + 720, true), strataNote(strataOf([], T0, 600), T0, false)], ['', '3 minutes not recorded', 'the record does not answer', 'ends 12 m ago', 'the record does not answer · ends 12 m ago', 'nothing recorded in this time'], 'what is said under the heading: nothing, how much is missing, or that nobody reads the record on, and since when');
  same([ten.map((p) => stratumAt(ten, p.from)).every((p, i) => p === ten[i]), stratumAt(ten, T0 - 241).m, stratumAt(ten, T0 + 99).m.bytes[0], stratumId(ten[1]), stratumId(ten[4])], [true, null, 10_000, String(T0 - 540), `-${T0 - 360}`], 'a time leads to its minute or its gap, one past the end to the newest');

  // drawn at 10 px a minute and 1 px a KB
  const f = { x0: 0, x1: 100, y0: 20, y1: 120 };
  const whole = ({ x, w }) => ({ x: Math.round(x * 1e6) / 1e6, w: Math.round(w * 1e6) / 1e6 });
  const art = strataArt(ten, T0, 600, 100_000, f), tier = art.tiers.map(outlines), edge = outlines(art.edge);
  const bad = [];
  ten.forEach((p, i) => {
    let y = 120;
    const x = ((p.from + p.to) / 2 - ten[0].from) / 6;
    if (!p.m && [21, 60, 110, 119.5].some((h) => tier.some((t) => inside(t, x, h)))) bad.push(`something drawn in gap ${i}`);
    // fastest first, from the ground up
    if (p.m) [3, 2, 1, 0].forEach((k) => {
      const high = p.m.bytes[k] / 1000;
      if (tier.some((t, n) => inside(t, x, y - high / 2) !== (n === k))) bad.push(`tier ${k} is not alone at minute ${i}`);
      y -= high;
    });
  });
  const area = (t) => t.reduce((s, at) => s + Math.abs(at.reduce((a, [x, y], i) => { const [u, v] = at[(i + 1) % at.length]; return a + x * v - u * y; }, 0)) / 2, 0);
  same([bad, tier.map((t) => Math.round(area(t)))], [[], [3_400, 210, 140, 70]], 'the areas are the bytes of each minute, tier by tier, the fastest on the ground, and nothing lies on another');
  same([tier.map((t) => t.length), edge.length, edge.map((at) => [at[0][0], at.at(-1)[0]]), art.gaps.map(whole)], [[2, 2, 2, 2], 2, [[10, 40], [60, 100]], [{ x: 0, w: 10 }, { x: 40, w: 20 }]], 'nothing is drawn across a gap: each shape ends before it and begins anew behind it, and the gap is as wide as it was');
  same(edge.flat().map(([, y]) => y).filter((y, i, a) => y !== a[i - 1]), [24, 34, 44, 74, 84, 94, 104], 'and the upper edge is what all four come to');
  same([art.gaps, [], [{ x: 90, w: 10 }], [{ x: 0, w: 100 }]].map((g) => pastGaps(g, 0, 100, 50)), ['M10 50H40M60 50H100', 'M0 50H100', 'M0 50H90', ''], 'the line at the median ends at a gap too, and goes on behind it');

  const nil = strataOf(parsePoolRecord(raw([2, 1].map((k) => row1(T0 - k * 60, [0, 0, 0, 0])))), T0, 120);
  same(strataArt(nil, T0, 120, strataTop(nil, null, 0), f).edge, 'M0 120V120H50V120H100', 'a pool that was empty all the time lies on the ground, also where no median gives the scale');

  // two minutes on, and none of them is here yet: a minute is a twelfth of the window
  const on = strataArt(strataOf(all, T0 + 120, 720), T0 + 120, 720, 100_000, { ...f, x1: 120 });
  same([outlines(on.edge).map((at) => [at[0][0], at.at(-1)[0]]), on.gaps.map(whole), [T0 - 600, T0, T0 + 120].map((t) => Math.round(on.x(t) * 1e6) / 1e6), Math.round(acrossOf(T0, T0 + 120, 720) * 720)], [[[10, 40], [60, 100]], [{ x: 0, w: 10 }, { x: 40, w: 20 }], [0, 100, 120], 600], 'the window gives the scale and not what is in it: the newest minutes that are not here yet leave their place at the right empty, and nothing else moves');
  const from = (s) => strataOf([0, 60].map((k) => ({ ...all[0], t: T0 + s + k })), T0 + s + 120, s + 120);
  same([0, 3, 30, 31].map((s) => [from(s)[0].from - T0, !!from(s)[0].m]), [[0, true], [3, true], [30, true], [0, false]], 'the seconds at which the record itself begins are no gap; past half a minute one was missed');

  const at = (height, timestamp) => ({ height, timestamp });
  same(blocksWithin([at(12, T0 - 50), at(11, T0 - 100), at(10, null)], [at(11, T0 - 999), at(10, T0 - 200), at(9, T0 - 601), at(13, T0 + 5)], T0 - 600, T0), [{ height: 10, t: T0 - 200 }, { height: 11, t: T0 - 100 }, { height: 12, t: T0 - 50 }], "each block of the window at its miner's time: the page's own list counts before the record, which goes back further");
  same(roomFor([5, 30, 45, 84, 86, 126], 40, 100), [true, false, true, false, true, false], 'a height is named where the last named one is 40 px away, and not past the edge');
  same([clockTicks(T0 - 3_600, T0, 900).map(fHM), clockTicks(T0 + 1, T0 + 899, 900)], [['07:00', '07:15', '07:30', '07:45', '08:00'], []], 'the marks stand on the quarters of an hour');
  same([[0, 60], [30, 60], [59.9, 60], [60, 60], [-60, 60], [3_599, 3_600], [3_600, 3_600]].map(([dt, every]) => readDue(T0, every, T0 + dt)), [false, false, false, true, true, false, true], 'it is read again once its time has come, also by a clock that was set back');
}

R.group('36 · the recorder\'s difficulty — the target of its time, the two forks, and the hairs');
{
  same([1, 1_009_826, 1_009_827, H].map(targetAt), [60, 60, 120, 120], 'a block was meant to take one minute below 1,009,827 and two from there on');
  const D = (y, m, d) => Date.UTC(y, m - 1, d) / 1000;
  const seed = [[0, 0, 1], [100_000, D(2014, 6, 25), 1_200_000_000], [1_009_826, D(2016, 3, 22), 1_800_000_000], [1_009_827, D(2016, 3, 22) + 60, 1_800_000_000], [1_545_000, D(2018, 4, 5), 120_000_000_000], [1_560_000, D(2018, 4, 26), 50_000_000_000], [1_965_000, D(2019, 11, 11), 40_000_000_000], [1_980_000, D(2019, 12, 2), 100_000_000_000]];
  const daily = [[D(2019, 12, 1), 1_979_000, 9], [T0 - 2 * 86_400, H - 1_400, 760_000_000_000], [T0 - 86_400, H - 700, 780_000_000_000]];
  const hourly = [[T0 - 7_200, H - 58, 840_000_000_000, 3_600, 31, 26_172_000_000_000], [T0 - 3_600, H - 28, 843_600_000_000, null, null, null], [T0, H + 1, 847_200_000_000, 3_500, 30, 25_416_000_000_000]];
  const raw = (over = {}) => ({
    source: 'chainrecord', status: 'live', updatedAt: T0, target: 120, rule: 'r',
    hourly: { fields: ['t', 'height', 'difficulty', 'dt', 'nb', 'sd'], samples: hourly }, daily: { fields: ['t', 'height', 'difficulty'], samples: daily },
    seed: { step: 15_000, complete: true, fields: ['height', 'timestamp', 'difficulty'], points: seed }, ...over,
  });
  same([HOUR_FIELDS, DAY_FIELDS, SEED_FIELDS], [raw().hourly.fields, raw().daily.fields, raw().seed.fields], "the three field lists are the recorder's own");
  const past = parseChainRecord(raw());
  same(past.years.map((r) => [r.height, r.rate]), [[100_000, 2e7], [1_009_826, 3e7], [1_009_827, 1.5e7], [1_545_000, 1e9], [1_560_000, 50e9 / 120], [1_965_000, 40e9 / 120], [1_980_000, 100e9 / 120], [H - 1_401, 760e9 / 120], [H - 701, 6.5e9]], 'difficulty ÷ target: 60 s below the change and 120 s from it on; then a sample a day, whose height is a count, and none from before the last header');
  same(past.hours.map((h) => [h.t - T0, h.height, h.rate, h.measured]), [[-7_200, H - 59, 7e9, 7.27e9], [-3_600, H - 29, 7.03e9, null], [0, H, 7.06e9, 25_416e9 / 3_500]], 'an hour measured the difficulty of its blocks ÷ its seconds, or nothing');
  const still = parseChainRecord(raw({ hourly: { ...raw().hourly, samples: [[T0 - 3_600, H, 843_600_000_000, 3_600, 0, 0], [T0, H + 1, 847_200_000_000, 0, 0, 0]] } })).hours;
  same([still.map((h) => h.measured), hourWords(still[0]), outlines(hoursArt(still, T0, { x0: 40, x1: 520, y0: 8, y1: 108 }).hairs).map((at) => at.map(([, y]) => y))], [[0, null], '2027-01-15 07:00 UTC · 7.03 GH/s by difficulty · 0.0 MH/s measured · difficulty 843.60 G', [[8.42, 108]]], 'an hour in which no block came measured 0, and that is a figure; one of no length measured nothing');
  const without = (k) => { const r = raw(); delete r[k]; return r; };
  same([raw({ status: 'unavailable' }), without('hourly'), without('daily'), without('seed'), raw({ hourly: { ...raw().hourly, fields: ['t'] } }), raw({ seed: { ...raw().seed, points: 3 } }), null, []].map(parseChainRecord), Array(8).fill(null), 'an answer that is not live, lacks a part or has other fields is no record');
  same([parseChainRecord(raw({ seed: { ...raw().seed, complete: false } })).complete, past.complete, parseChainRecord(raw({ hourly: { ...raw().hourly, samples: [[T0], [T0, 0, 5, 1, 1, 1], hourly[2], hourly[0]] } })).hours.map((h) => h.t - T0)], [false, true, [-7_200, 0]], 'a seed with a header missing says so; rows that are no readings are left out, and the rest is in order');

  const own = ownReading(T0 - 30, H, 847_200_000_000);
  same([own, ownReading(null, H, 1), ownReading(T0, null, 1), ownReading(T0, H, 0)], [{ t: T0 - 30, height: H, difficulty: 847_200_000_000, rate: 7.06e9 }, null, null, null], "the page's own newest is a reading as well, or none");
  const years = yearsOf(past, own);
  same([years.length, years.at(-1) === own, yearsOf(past, null).length, yearsOf({ ...past, years: [{ t: 1, height: 1, difficulty: 6e7 - 1, rate: 999_999 }, ...past.years] }, own).length, yearsOf(past, ownReading(T0 - 86_400, H - 5, 9)).length], [10, true, 9, 10, 8], 'the years go up to it, begin at one megahash a second, and have no sample from after it');
  same([yearsTop(years), yearsTop([{ rate: 1.0001e10 }]), yearsTop([])], [1e10, 1e11, 1e10], 'the scale ends at ten gigahashes, or at the next power of ten that holds them all');
  same([1e6, 1e8, 1e10, 1e5].map((r) => onLog(r, 1e10)), [0, 0.5, 1, 0], 'and it is a log scale');
  same(FORKS.map((k) => [k.name, k.height, fDay(k.t)]), [['ASICs out', 1_546_000, '2018-04-06'], ['RandomX', 1_978_433, '2019-11-30']], 'the two changes of the proof of work, by height and day');
  const box = { x0: 40, x1: 440, y0: 20, y1: 120 };
  const y = yearsArt(years, 1e10, box), line = outlines(y.line);
  same(line.map((at) => at.length), [4, 2, 4], 'the line stops at each of the two and starts anew behind it, so nothing is drawn across them');
  R.ok(line.flat().every(([x, v], i) => near(x, 40 + (400 * (years[i].t - years[0].t)) / (T0 - 30 - years[0].t)) && near(v, 120 - (100 * (Math.log10(years[i].rate) - 6)) / 4)), 'each reading stands at its time and at its height on that scale', say(line));
  same(FORKS.map((k) => Math.round(y.x(k.t))), FORKS.map((k) => Math.round(40 + (400 * (k.t - D(2014, 6, 25))) / (T0 - 30 - D(2014, 6, 25)))), 'and each fork at its own day');
  const later = [years, years.slice(4), years.slice(-1)].map((all) => yearsArt(all, 1e10, box));
  same([later.map((q) => q.forks.map((k) => k.name)), later.map((q) => q.x(own.t)), later[1].x(years[4].t)], [[['ASICs out', 'RandomX'], ['RandomX'], []], [440, 440, 440], 40], 'only the forks after the first reading are in the picture, and the newest reading is at its right end, also alone');

  same([hoursEnd(T0), hoursEnd(T0 + 1), lastHours(past, T0).length, lastHours({ hours: [{ t: T0 - 172_800 }, { t: T0 - 172_799 }, { t: T0 + 1 }] }, T0).length, hourAt(T0, T0), hourAt(T0 - 86_400, T0)], [T0, T0 + 3_600, 3, 1, 1, 0.5], 'the last 48 hours, up to the end of this one');
  const h = hoursArt([...past.hours.slice(0, 2), { ...past.hours[2], t: T0 + 2_000 }], T0 + 3_600, { x0: 40, x1: 520, y0: 8, y1: 108 });
  const hairs = outlines(h.hairs);
  R.ok(h.top === 7.27e9 && hairs.length === 2 && near(hairs[0][0][1], 108 - (100 * 7) / 7.27) && near(hairs[0][1][1], 8) && near(hairs[1][1][1], 108 - (100 * (25_416 / 3_500)) / 7.27), "a hair goes from the line to what that hour's blocks add up to over its seconds; an hour without a measurement has none", say([h.top, hairs]));
  same([outlines(h.line).map((at) => at.length), hairs[0].map(([x]) => x), HOUR_GAP_S], [[2, 1], [490, 490], 5_400], 'where an hour was not recorded the line stops');
  same([yearWords(past.years[1]), hourWords(past.hours[0]), hourWords(past.hours[1])], [
    '2016-03-22 · block 1,009,826 · 30.0 MH/s by difficulty · difficulty 1.80 G', '2027-01-15 06:00 UTC · 7.00 GH/s by difficulty · 7.27 GH/s measured · difficulty 840.00 G', '2027-01-15 07:00 UTC · 7.03 GH/s by difficulty · — measured · difficulty 843.60 G',
  ], 'in words: the day, the block, both figures and the difficulty');
  same([fHash(41_520_000), fHash(1e9), fDifficulty(1.2e8), fDifficulty(847.2e9)], ['41.5 MH/s', '1.00 GH/s', '120.00 M', '847.20 G'], 'hashes and difficulty, as the inspector writes them');
  same([marksOf(7.27e9), marksOf(1.13e10), marksOf(1e9)], [[2e9, 4e9, 6e9], [2e9, 4e9, 6e9, 8e9, 1e10], [2e8, 4e8, 6e8, 8e8, 1e9]], 'the marks of the last two days are round');
  same([nearest([{ t: 1 }, { t: 5 }, { t: 9 }], 6), nearest([{ t: 1 }, { t: 5 }], 3), nearest([], 3)], [{ t: 5 }, { t: 1 }, undefined], 'and a pointer means the reading that is nearest');
}

R.group('37 · the next block — the ring, the span, the dial and the heartbeat');
{
  // a block comes with the same chance at any moment, so by `t` one has come in 1 − e^(−t/mean) of all cases
  const [p10, p90] = [-Math.log(0.9) * 123, -Math.log(0.1) * 123];
  const rings = [0, 123, 124, 360, 4_000].map((age) => waitOf(age, 123));
  same(rings.map((w) => [w.elapsed, w.ring, w.late]), [['0:00', 0, false], ['2:03', 123 / 360, false], ['2:04', 124 / 360, true], ['6:00', 1, true], ['66:40', 1, true]], 'the ring is full at six minutes and stays full; past the mean it is late, at the mean not yet');
  R.ok(rings.every((w) => near(w.span[0], p10 / 360, 1e-5) && near(w.span[1], p90 / 360, 1e-5) && w.most === '0:13–4:43' && w.half === '1:25'), "the span of eight blocks in ten is a single block's 10 to 90 %, and half come within ln 2 of the mean", say(rings[0]));
  same([waitOf(null, 123).elapsed, waitOf(null, 123).ring, waitOf(null, 123).late, waitOf(null, 123).most, waitOf(50, null)], ['—', 0, false, '0:13–4:43', { elapsed: '0:50', ring: 50 / 360, late: false, span: null, half: '—', most: '—' }], 'without a block there is no time since it, and with nothing to go by there is no span');
  same(waitOf(10, 200).span[1], 1, 'a span that is longer than the ring ends with it');

  same([0, 150_000, 300_000, 600_000, 930_000].map((w) => dialOf(w, 61_800, 300_000)).map((d) => [d.needle, d.pending]), [[0, '0%'], [0.25, '50%'], [0.5, '100%'], [1, '200%'], [1, '310%']], 'the dial: 0 at its left end, the median in the middle, twice the median at the right, and what is more stays there; the figure goes on');
  same([dialOf(1, 61_800, 300_000), dialOf(1, 330_000, 300_000), dialOf(1, 300_000, 300_000)].map((d) => [d.mark, d.last]), [[0.103, '20.6%'], [0.55, '110.0%'], [0.5, '100.0%']], "and a mark for the last block's weight");
  same([dialOf(null, 61_800, 300_000), dialOf(5, 5, null), dialOf(null, null, 300_000)], [{ needle: null, mark: 0.103, pending: '—', last: '20.6%' }, { needle: null, mark: null, pending: '—', last: '—' }, { needle: null, mark: null, pending: '—', last: '—' }], 'without a pool list there is no needle, not one at 0; without a median nothing can be placed');

  const b = (height, age, txs) => ({ height, timestamp: age === null ? null : T0 - age, txs, sizeKB: 10, pool: '' });
  same(beatsOf([b(9, 0, 25), b(8, 300, 100), b(7, null, 9), b(6, 1_200, 0), b(5, 1_201, 50)], T0).map((x) => [x.height, x.x, x.h]), [[6, 0, 0], [8, 0.75, 1], [9, 1, 0.5]], 'the heartbeat: the blocks of twenty minutes, oldest first, each at its time and as high as the root of its transactions');
  same([beatsOf([b(9, 0, 400), b(8, 600, 100)], T0).map((x) => x.h), beatsOf([b(9, -40, 25)], T0).map((x) => [x.x, x.h]), beatsOf([], T0)], [[0.5, 1], [[1, 0.5]], []], 'the most there are is the top, once it is more than a hundred; a clock that is ahead is not past the right edge');

  const rows = [...recRows].map((r) => [...r]);
  same([meanOver(parseBlockRecord(rawRecord(rows))), meanInterval(parseBlockRecord(rawRecord(rows))), meanOver(null), buildPage(input()).meanOf, buildPage(input({ record: null })).meanOf], [{ s: SP, of: 40 }, SP, null, 40, null], 'the mean says over how many blocks it is, a row that is missing among them');

  const said = (over, age = 0, outcome = 'ok') => poolNote(queueStatus({ last: { answer: answerOf(over), at: T0 - age }, outcome }, T0));
  same([said({}), said({}, 40), said({ complete: false }), said({ complete: null }), said({ complete: false }, 40, 'failed'), said({ truncated: true })], ['', 'pool list 40 s old', 'pool list: read in part', 'pool list: may be in part', 'pool list 40 s old, read in part', ''], 'beside a sum over the whole pool stands how old its list is, and that it is a part; a cut list has the sum all the same');
  same([null, 'unlisted', 'failed'].map((outcome) => poolNote(queueStatus({ last: null, outcome }, T0))).concat(said({}, 151)), ['reading the pool', 'the node gave no pool list', 'the pool read failed', 'no pool list for over 150 s'], 'and where there is none, why');
}

R.group('38 · the payouts — which block, what each was paid, and the bubbles');
{
  const rec = (rows) => ({ rows: new Map(rows.map(([height, payouts]) => [height, { height, payouts }])), count: rows.length });
  same([[[9, 1], [8, 2], [7, 3], [6, 740]], [[6, 740], [7, 3]], [[9, 2], [8, null]], []].map((r) => payoutBlock(rec(r))).concat(payoutBlock(null)), [{ height: 7, payouts: 3 }, { height: 7, payouts: 3 }, null, null, null], 'the newest recorded block that pays more than two outputs');
  const said = (own) => payoutBlock(rec([[9, 2], [8, 40], [7, 3], [6, 740]]), (h) => own[h] ?? null);
  same([{}, { 8: 5 }, { 8: 1 }, { 8: 2, 7: 0 }, { 9: 30 }, { 8: 1, 7: 1, 6: 1 }].map(said), [{ height: 8, payouts: 40 }, { height: 8, payouts: 5 }, { height: 7, payouts: 3 }, { height: 6, payouts: 740 }, { height: 8, payouts: 40 }, null], 'the record goes by heights: what the block that stands there now was read to pay counts before it, and one that pays two or fewer is passed over');
  same([9_510_000_000, 342_000_000, 600_000_000_000, 1_234_567_890_123, 12_345, 5, 0].map(fPay), ['0.00951', '0.000342', '0.60000', '1.23457', '0.0000000123', '0.000000000005', '0'], 'an amount has five decimals, or as many as three figures take, and never more than Monero has');
  const cb = { txid: id(7), confirmed: true, block_height: H, is_coinbase: true, output_count: 3, coinbase_outputs: [5, 7, 6] };
  const pays = (over) => parseChainTx({ ...cb, ...over }, id(7)).pays;
  same([pays(), pays({ coinbase_outputs: undefined }), pays({ coinbase_outputs: null }), pays({ coinbase_outputs: [5, 7] }), pays({ coinbase_outputs: [5, 7, '6'] }), pays({ coinbase_outputs: [5, 7, -6] }), pays({ coinbase_outputs: [5, 7, 0.5] }), pays({ coinbase_outputs: [0, 0, 0] }), pays({ coinbase_outputs: [], output_count: 0 }), pays({ is_coinbase: false }), pays({ coinbase_outputs: [5, 0, 6] })], [[5, 7, 6], null, null, null, null, null, null, null, null, null, [5, 0, 6]], "the amounts of a miner's own transaction, one for each output, and one of nothing too; a list that is missing, short, not of amounts or of nothing alone is none, and an ordinary transaction has none");
  same([bySize([5, 7, 6, 7]).map((x) => x.i), [1e12, 5.7e11, 5.6e11, 2.6e11, 2.4e11, 1].map((a) => shadeOf(a, 1e12))], [[1, 3, 2, 0], [0, 0, 1, 1, 2, 3]], 'the biggest first; four shades, by the root');

  /** All of them laid, and in how many parts. */
  const packed = (amounts, wider) => { const work = packing(amounts, wider); for (let parts = 1; ; parts++) { const { done, value } = work.next(); if (done) return { ...value, parts }; } };
  // 740 of them, a few big ones and many small, no two alike
  const many = Array.from({ length: 740 }, (_, i) => Math.round(3e10 / (1 + ((i * 389) % 740) / 6) ** 1.6) + 300_000 + i);
  const sets = [[4e11], [4e11, 1e11], [3e11, 2e11, 1e11], [1e11, 1e11, 1e11, 1e11], [4e11, 0, 1e11, 0], many.slice(0, 38), many];
  const wrong = [];
  for (const amounts of sets) for (const wider of [0.5, 1, 1.75, 2.5]) {
    const c = packed(amounts, wider), is = `${amounts.length} at ${wider}`;
    if (c.bubbles.length !== amounts.length || new Set(c.bubbles.map((x) => x.i)).size !== amounts.length || c.bubbles.some((x) => x.amount !== amounts[x.i])) wrong.push(`${is}: not one for each`);
    const share = c.bubbles[0].r ** 2 / c.bubbles[0].amount;
    if (c.bubbles.some((x) => (x.amount ? !near((x.r ** 2 / x.amount) / share, 1, 1e-9) : x.r !== 0))) wrong.push(`${is}: the areas are not as the amounts`);
    if (c.bubbles.some((x) => x.x - x.r < -1e-6 || x.y - x.r < -1e-6 || x.x + x.r > c.w + 1e-6 || x.y + x.r > c.h + 1e-6)) wrong.push(`${is}: one is outside`);
    if (c.bubbles.some((x, i) => c.bubbles.slice(i + 1).some((z) => Math.hypot(x.x - z.x, x.y - z.y) < x.r + z.r))) wrong.push(`${is}: one lies on another`);
    if (JSON.stringify(packed([...amounts], wider)) !== JSON.stringify(c)) wrong.push(`${is}: another picture the second time`);
  }
  same(wrong, [], 'one bubble for each payout: the areas are to each other as the amounts, none lies on another, all are inside, and the same payouts give the same picture');
  const shape = (wider) => { const c = packed(many, wider); return c.w / c.h; };
  R.ok(shape(0.5) < 0.75 && near(shape(1), 1, 0.1) && shape(2) > 1.5, 'they grow as wide as their box is for its height', say([0.5, 1, 2].map(shape)));
  same(packed([], 1), { bubbles: [], w: 0, h: 0, parts: 1 }, 'and nothing gives nothing');
  same([1, 38, 64, 65, 740].map((n) => packed(many.slice(0, n), 1).parts), [1, 1, 2, 2, 12], 'they are laid 64 at a time, and between two parts the page can go on');
  same([[300, 200], [302, 200], [330, 200], [900, 100], [100, 900]].map(([w, h]) => widerOf(w, h)), [1.5, 1.5, 1.75, 2.5, 0.5], 'a box that is a little wider does not have them laid anew, and none is a band');
  const c = packed(many, 1.5), [big] = c.bubbles;
  const boxed = [[300, 200], [200, 300]].map(([w, h]) => {
    const q = packed(many, widerOf(w, h)), to = clusterIn(q, w, h, 8);
    const drawn = q.bubbles.map((x) => bubblePath(x, to).match(/^M(\S+) (\S+)a(\S+) /).slice(1).map(Number));
    // how far what is drawn is from the four sides of the box; the little room round each bubble adds a third of a pixel
    return [Math.min(...drawn.map(([x]) => x)), Math.min(...drawn.map(([, y, r]) => y - r)), w - Math.max(...drawn.map(([x, , r]) => x + 2 * r)), h - Math.max(...drawn.map(([, y, r]) => y + r))];
  });
  R.ok(boxed.every((s) => s.every((x) => x > 7.97) && Math.min(...s) < 8.6 && near(s[0], s[2], 0.05) && near(s[1], s[3], 0.05)), 'in its box they stand 8 px from the sides, in the middle, and as big as they can', say(boxed));
  same([bubbleAt(c, big.x, big.y, 1)?.i, bubbleAt(c, big.x + big.r * 0.99, big.y, 1)?.i, bubbleAt(c, -900, -900, 1), bubbleAt({ bubbles: [{ i: 4, x: 0, y: 0, r: 1 }, { i: 5, x: 10, y: 0, r: 1 }] }, 7, 0, 5)?.i, bubbleAt({ bubbles: [{ i: 4, x: 0, y: 0, r: 1 }] }, 7, 0, 5)], [big.i, big.i, undefined, 5, undefined], 'a pointer means the bubble it is in, or the nearest one close by');
}

R.group('39 · the cadence — each interval, their figures, the band and the bars');
{
  const b = (height, t) => ({ height, timestamp: t, txs: 1, sizeKB: 1, pool: '' });
  same(gapsOf([b(9, T0), b(8, T0 + 12), b(7, T0 - 100), b(6, null), b(5, T0 - 300), b(3, T0 - 500)]), [{ height: 5, s: null }, { height: 6, s: null }, { height: 7, s: null }, { height: 8, s: 112 }, { height: 9, s: -12 }], 'what each block took by the two clocks, oldest first; with a time or a block missing between them nobody knows');
  same([134, -12, null, 0].map(fGap).concat([[9, 134], [9, -12], [9, null]].map(([height, s]) => gapWords({ height: 3_834_270 + height - 1, s }))), ['2:14', '−0:12', '—', '0:00', 'block 3,834,278 · 2:14 after the one before', 'block 3,834,278 · −0:12 · its clock is behind that of the one before', 'block 3,834,278 · — since the one before'], 'a clock that is behind gives a minus');

  // 40 known ones: ten of 1:40, then thirty of one and three minutes by turns; one that nobody knows among them
  const s = [...Array(9).fill(100), 1_708, null, ...Array.from({ length: 30 }, (_, i) => (i % 2 ? 180 : 60))];
  const gaps = s.map((x, i) => ({ height: 100 + i, s: x }));
  const c = cadenceOf(gaps), known = s.filter((x) => x !== null).sort((a, z) => a - z);
  same([c.known, c.top, c.median, c.mean, c.longest, c.over], [40, 1_708, (known[19] + known[20]) / 2, (900 + 1_708 + 15 * 60 + 15 * 180) / 40, 1_708, 1], 'median, mean and longest are those of what is known, and one is over five minutes');
  // by hand: 30 values, 15 at −60 and 15 at +60 from their mean of 120, over 29
  R.ok(c.band.mean === 120 && near(c.band.within, (2 * Math.sqrt((30 * 3_600) / 29)) / Math.sqrt(30), 1e-9), 'the band is the mean of the last thirty, with twice its standard error', say(c.band));
  same([cadenceOf(gaps.slice(0, 29)).band, cadenceOf(gaps.slice(12)).top, cadenceOf([{ height: 1, s: null }]), cadenceOf([{ height: 1, s: LONG_S }, { height: 2, s: LONG_S + 1 }]).over], [null, 360, { known: 0, top: 360, median: null, mean: null, longest: null, over: null, band: null }, 1], 'fewer than thirty have none; the scale goes to six minutes at least; and with nothing known there is no figure');

  const five = [60, -12, null, 301, 300].map((x, i) => ({ height: i, s: x }));
  const art = barsArt(five, 400, { x0: 50, x1: 100, y0: 10, y1: 110 });
  const bars = (d) => outlines(d).map((at) => [at[0][0], at[2][0], at[0][1] - at[1][1]]);
  same([bars(art.short), bars(art.long), art.each], [[[50.75, 59.25, 15], [90.75, 99.25, 75]], [[80.75, 89.25, 75.25]], 10], 'a bar for each, as high as its interval, the longer ones by themselves; a clock that is behind and one that nobody knows leave their place empty');
}

R.group('40 · the new coins — a step for each block, and none where nobody recorded the fees');
{
  const fee = 1_234_567, LESS = 296_592_667;
  same([coinsOf(6e11 - LESS + fee, fee, true), coinsOf(6e11 - LESS + fee, fee, false), coinsOf(6e11 + fee, fee, false), coinsOf(6e11 + fee, fee, true), coinsOf(6e11 + fee, null, true), coinsOf(null, fee, true), coinsOf(6e11 + fee + 1, fee, true)], [{ coins: 599_703_407_333, lost: LESS }, null, { coins: 6e11, lost: 0 }, { coins: 6e11, lost: 0 }, null, null, null], 'the reward less the fees; less than 0.6 XMR only over the median, and figures that do not add up give none');

  // 34 blocks, one, two and three minutes apart by turns: the newest is over the median, and the one three before it has no fee row
  const chain34 = Array.from({ length: 34 }, (_, k) => ({ height: H - k, timestamp: T0 - Math.floor(k / 3) * 360 - [0, 60, 180][k % 3], txs: 1, pool: '', sizeKB: k ? 20 : 301, reward: (6e11 + fee - (k ? 0 : LESS)) / 1e12 }));
  const rows = new Map(chain34.filter((_, k) => k !== 3).map((x) => [x.height, { height: x.height, fees: fee }]));
  const st = stairsOf(chain34, { rows, count: rows.size }, 300_000);
  same([st.steps.length, st.steps[0].height, st.steps.at(-1), st.steps.at(-4).made, st.counted, st.coins, st.lost], [30, H - 29, { height: H, s: 60, made: { coins: 599_703_407_333, lost: LESS } }, null, 29, 29 * 6e11 - LESS, LESS], 'the last thirty: a block over the median has a step under 0.6 XMR, and one without a fee row is in no sum');
  same([stairsOf(chain34, null, 300_000), stairsOf(chain34, { rows, count: 0 }, null)].map((x) => [x.counted, x.coins, x.steps.length]), [[0, 0, 30], [28, 28 * 6e11, 30]], 'without fee rows none is counted; without a median nobody can say what a lighter reward was for');
  same([st.steps.at(-1), st.steps.at(-2), st.steps.at(-4)].map(stepWords), ['block 3,800,000 · +0.599703407333 XMR · forfeited 0.000296592667 XMR · after 1:00', 'block 3,799,999 · +0.6 XMR · after 2:00', 'block 3,799,997 · — XMR, its fees are not recorded · after 1:00'], 'each in words');

  const art = stairsArt(st, { x0: 40, x1: 340, y0: 10, y1: 196 });
  const [line] = outlines(art.line), up = 186 / ((st.coins + 6e11) / 6e11);
  const risers = line.flatMap(([x, y], i) => (i && x === line[i - 1][0] && y !== line[i - 1][1] ? [[x, line[i - 1][1] - y]] : []));
  // 300 px for ten times six minutes: 15, 10 and 5 px by turns
  same([art.at.map((x) => Math.round(x)), risers.length], [Array.from({ length: 30 }, (_, i) => 40 + 30 * Math.floor(i / 3) + [15, 25, 30][i % 3]), 29], 'each tread is as long as the wait, and there is a riser for each block that was counted');
  R.ok(risers.every(([, h]) => near(h, up, 0.011)) && near(196 - art.y, (186 * st.coins) / (st.coins + 6e11), 0.02), 'as high as its coins', say([risers.map(([, h]) => h), up, art.y]));
  const [gap] = art.unknown;
  // the stairs do not rise there. Its tread ends at 310 px and is 5 px long, but nothing is hatched narrower than 6
  R.ok(art.unknown.length === 1 && gap.height === H - 3 && near(gap.x, 304) && near(gap.w, 6) && near(gap.y, 196 - 27 * up, 0.05) && near(gap.y + gap.h, 196), 'and the one that is not has its whole step hatched, from the ground up to where a step usually leads', say([gap, up]));
  const [under] = outlines(art.under);
  same([under.length - line.length, under.at(-1)], [1, [340, 196]], 'the shade under the stairs is closed along the ground');
  const wide = stairsArt({ steps: [30, 60, 10].map((s, i) => ({ height: i, s, made: i === 1 ? null : { coins: 6e11, lost: 0 } })), coins: 12e11, lost: 0, counted: 2 }, { x0: 0, x1: 100, y0: 0, y1: 150 });
  same([wide.at, wide.unknown.map((u) => [u.height, u.x, u.w])], [[30, 90, 100], [[1, 30, 60]]], 'as long as its own wait, and not as the one after it');
  const low = stairsArt({ steps: Array.from({ length: 30 }, (_, i) => ({ height: i, s: 60, made: i % 28 ? { coins: 6e11, lost: 0 } : null })), coins: 28 * 6e11, lost: 0, counted: 28 }, { x0: 40, x1: 340, y0: 10, y1: 196 }).unknown;
  same([low.map((u) => [u.height, u.x, u.w, u.h > 20, Math.round((u.y + u.h) * 100) / 100]), low[0].h], [[[0, 40, 10, false, 196], [28, 320, 10, true, 196]], 20], 'the oldest one, whose step is but a few pixels high, is hatched 20 px high');
  const odd = stairsArt({ steps: [{ height: 1, s: null, made: { coins: 6e11, lost: 0 } }, { height: 2, s: -5, made: null }, { height: 3, s: 9, made: { coins: 3e11, lost: 3e11 } }], coins: 9e11, lost: 3e11, counted: 2 }, { x0: 0, x1: 100, y0: 0, y1: 150 });
  same([odd.at, odd.unknown.map((u) => [u.x, u.w, u.y, u.h]), outlines(odd.line)[0]], [[0, 0, 100], [[0, 6, 30, 120]], [[0, 150], [0, 150], [0, 90], [0, 90], [100, 90], [100, 60]]], 'a wait that nobody knows, or a clock that is behind, is a tread of no length, though a step that is not known is never narrower than 6 px; and a miner that gave up half of them has half a riser');
}

R.group('41 · the nodes — what they say, and what they keep to themselves');
{
  const n = (over = {}) => ({ read: true, synchronized: true, databaseSize: 300_600_000_000, altBlocksCount: 0, version: '', majorVersion: 16, feeTiers: [20_000, 80_000, 320_000, 4_000_000], blockWeightMedian: 300_000, blockWeightLimit: 600_000, pool: { txs: 12, weight: 415_000, part: '' }, unlisted: '', mean: { s: 123.4, of: 719 }, ...over });
  const all = (over) => Object.fromEntries(nodeRows(n(over)).map((r) => [r.key, r.note ? `${r.value} · ${r.note}` : r.value]));
  same(all(), { sync: 'yes', database: '300.6 GB · rounded up', alternative: 'hidden', pool: '12 tx · 415.0 KB', floor: '20,000 pcn/wt', median: '300.0 KB, 600.0 KB', mean: '2:03 · over 719 blocks', protocol: 'v16', software: 'hidden', peers: 'hidden' }, 'what a public node hides reads `hidden`, never 0: the other blocks it knows, its software and its peers; its database is rounded up');
  const open = all({ version: '0.18.4.3', altBlocksCount: 2, synchronized: false });
  same([open.sync, open.database, open.alternative, open.software, open.peers], ['no', '300.6 GB', '2', '0.18.4.3', 'hidden'], 'one that says its version hides none of those');
  const out = all({ read: false, feeTiers: [], pool: null, mean: null });
  same(out, { sync: '—', database: '—', alternative: '—', pool: '—', floor: '—', median: '—', mean: '—', protocol: '—', software: '—', peers: 'hidden' }, 'where the read failed there is an em-dash in every row that it gives');
  const none = all({ databaseSize: 0, majorVersion: 0, blockWeightMedian: 0, pool: { txs: 0, weight: null, part: '' } });
  same([none.database, none.protocol, none.median, none.pool], ['—', '—', '—, 600.0 KB', '0 tx · —'], 'and in each that an answer left out');
  same(all({ pool: { txs: 0, weight: 0, part: '' } }).pool, '0 tx · 0.0 KB', 'an empty pool weighs nothing, and that is known');
  same([all({ pool: { txs: 4_212, weight: 415_000, part: 'read in part' } }).pool, all({ pool: null, unlisted: 'the node gave no pool list' }).pool], ['4,212 tx · 415.0 KB · read in part', '— · the node gave no pool list'], 'a pool that was read in part says so (I-05), and without a pool list the row says why');
}

/* ══ 42-48 · the pictures of a transaction, a block by weight, and since when (MM-5b) ══ */

/** What a picture lays, by ink: each a rectangle with its middle. `t` as `Paint` has it. */
function laid(paint, t = null) {
  const all = [];
  paint((x, y, w, h, ink, fade = 1) => all.push({ x: x + w / 2, y: y + h / 2, w, h, ink, fade }), t);
  return all;
}
const inks = (all) => Object.fromEntries([...new Set(all.map((p) => p.ink))].sort().map((ink) => [ink, all.filter((p) => p.ink === ink).length]));
const of = (all, ...names) => all.filter((p) => names.includes(p.ink));
/** Every moment that a picture is looked at here, s: it stands, it begins, and it runs. */
const WHILE = [null, 0, 0.7, 4.9, 61.3];
/** The seven decades of blocks that both pictures of the ages go over: 0 for one block, 1 for ten million. */
const decades = (blocks) => Math.log10(blocks) / 7;
/** The mockup's own numbers by chance, line 440 of it. */
const byChance = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** The ages, in blocks, of 16 members: the youngest and the oldest that were measured in one pool, and some between. */
const AGES16 = [9, 31, 32, 100, 316, 317, 720, 1_000, 3_163, 10_000, 31_623, 100_000, 262_800, 316_228, 1_000_000, 2_190_221];
const rawRings = (ages, over = {}) => ({ txid: id(1), tip_height: H + 1, truncated_inputs: false, inputs: ages.map((ring, i) => ({ inputIdx: i, ring: ring.map((a, j) => ({ ringIdx: j, block_height: H - a, age_blocks: a + 1, unlocked: true })) })), ...over });

R.group('42 · the ring members — what is read of them, and how old they are');
{
  const two = parseRings(rawRings([AGES16, AGES16.slice().reverse()]), id(1));
  same(two, { heights: [AGES16.map((a) => H - a), AGES16.map((a) => H - a).reverse()], cut: false }, 'a ring is the heights of its members, in their order: `age_blocks`, which counts from another block, and `unlocked` are left where they are');
  same([parseRings(rawRings([AGES16], { txid: id(1).toUpperCase(), truncated_inputs: true }), id(1))?.cut, parseRings(rawRings([AGES16], { truncated_inputs: 'yes' }), id(1))?.cut], [true, false], 'and it says when the transaction has more inputs than were read');
  const member = (m) => { const r = rawRings([AGES16, AGES16]); r.inputs[1].ring[4] = m; return r; };
  const bad = { 'another id': rawRings([AGES16], { txid: id(2) }), 'no inputs': rawRings([], { tip_height: null }), 'inputs left out': rawRings([AGES16], { inputs: null }), 'an empty ring': rawRings([AGES16, []]), 'a member without a height': member({ ringIdx: 4, block_height: null }), 'a height in quotes': member({ block_height: '3799000' }), 'a height below zero': member({ block_height: -1 }), 'no member': member(null), 'nothing': null };
  same(Object.entries(bad).filter(([, raw]) => parseRings(raw, id(1)) !== null).map(([k]) => k), [], 'an answer about another transaction, or with a ring or a height missing, is none: what is there of it is not drawn');

  same(agesOf(two, [16, 16], H, null), [AGES16, AGES16.slice().reverse()], "an age is counted from the page's newest block");
  same([agesOf(two, [16, 16], H + 3, null)[0].slice(0, 3), agesOf(two, [16, 16], H + 3, H - 8)[0].slice(0, 3)], [[12, 34, 35], [12, 34, 35]], 'so it goes on with each block, also for one that is mined');
  const no = { 'no newest block': [two, [16, 16], null, null], 'an input too many': [two, [16], H, null], 'an input too few': [two, [16, 16, 16], H, null], 'a ring of another size': [two, [16, 11], H, null], 'no inputs known': [two, [], H, null], 'one from above the block list, as its transaction is': [{ heights: [[H + 1, H - 5]], cut: false }, [2], H, H + 5], 'one mined in the newest block': [{ heights: [[H, H - 5]], cut: false }, [2], H, null], "one not older than the transaction's own block": [two, [16, 16], H, H - 9], 'one from a block to come': [{ heights: [[H + 2, H - 5]], cut: false }, [2], H, null] };
  same(Object.entries(no).filter(([, a]) => agesOf(...a) !== null).map(([k]) => k), [], 'and where these cannot be its members nobody can say how old they are');
  const lots = { heights: Array(32).fill([H - 5, H - 9]), cut: true };
  same([agesOf(lots, Array(146).fill(2), H, null)?.length, agesOf(lots, Array(33).fill(2), H, null)?.length, agesOf(lots, Array(32).fill(2), H, null)?.length, agesOf({ ...lots, heights: lots.heights.slice(1) }, Array(146).fill(2), H, null)], [32, 32, 32, null], 'of 146 inputs the first 32 are read');

  // block 1,009,827 is the first that came after two minutes, and not after one
  const fork = 1_009_827, then = 3_835_080, over = { heights: [[219_873, fork - 2, fork, fork + 2, 3_000_000, then - 9]], cut: false };
  const long = agesOf(over, [6], then, null)[0];
  same([long, long.map((a) => ((a * 2) / 1440).toFixed(1))], [[3_220_230, 2_825_254, 2_825_253, 2_825_251, 835_080, 9], ['4472.5', '3924.0', '3924.0', '3924.0', '1159.8', '0.0']], 'an age is told in blocks of two minutes: those before block 1,009,827 took one, so two of them count as one, and those since count as before');
  R.ok(near(long[0] / 720, 4_482, 45) && fBack(long[0]) === '12.3 y', "so a member from block 219,873 is within 1 % of the 4,482 days that its block's own time gives on 24 Dec 2026", say([long[0] / 720, fBack(long[0])]));

  // the half-decades by hand: 1, 3.2, 10, 31.6, 100, 316.2 …
  same([1, 3, 4, 9, 10, 31, 32, 99, 100, 316, 317, 999, 1_000, 2_190_221, 9_999_999, 10_000_000, 90_000_000].map(binOf), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 12, 13, 13, 13], 'fourteen half-decades of blocks, and what is past the last one is in it');
  R.ok([...AGES16, 1, 10_000_000].every((a) => near(onScale(a), decades(a), 1e-12)) && onScale(3e8) === 1 && AGE_MARKS.map((m) => m.name).join() === '1 d,1 y' && near(AGE_MARKS[0].at, decades(720), 1e-12) && near(AGE_MARKS[1].at, decades(365 * 720), 1e-12), 'the scale goes over seven decades, with a mark at the 720 blocks of a day and the 262,800 of a year', say(AGE_MARKS));
  same([1, 14, 44, 45, 150, 1_439, 1_440, 8_640, 262_799, 262_800, 735_840, 2_190_221].map(fBack), ['2 min', '28 min', '88 min', '2 h', '5 h', '48 h', '2 d', '12 d', '365 d', '1 y', '2.8 y', '8.3 y'], 'an age in words, at two minutes a block');
  same([agesWords([[14, 735_840, 8_000], [9_280, 8_000, 9_280]], false), agesWords([[14, 720, 735_840]], false), agesWords(agesOf(lots, Array(146).fill(2), H, null), true), agesWords([[720]], false)], ['6 ages, from 28 min to 2.8 y, half of them under 12 d', '3 ages, from 28 min to 2.8 y, half of them under 24 h', '64 ages of the first 32 inputs, from 10 min to 18 min, half of them under 14 min', '1 age, from 24 h to 24 h, half of them under 24 h'], 'and all of them in one line: how many, the youngest, the oldest and the middle, and none by itself');
}

R.group('43 · rings and ring ages — each member is its age, and nothing sets one off');
{
  const [w, h] = [224, PIC_H];
  /** How far each member may stand from the middle of its input: the rim that the drawing leaves free is 7.2 px. */
  const far = (age, n) => 5 + (Math.min(w / n, h) / 2 - 7.2) * decades(age);
  const mix = [AGES16, AGES16.map((a) => a * 2).reverse(), AGES16.slice(3), [720], AGES16, AGES16];
  const bad = [];
  for (const [n, ages] of [[1, [AGES16]], [2, [AGES16, AGES16.slice().reverse()]], [5, mix], [3, mix.slice(0, 3)]]) {
    const drawn = ages.slice(0, 5);
    for (const t of WHILE) {
      const all = laid(ringsArt(ages, w, h), t), hubs = of(all, 'hub'), members = of(all, 'member');
      if (hubs.length !== n || members.length !== drawn.flat().length || all.length !== hubs.length + members.length) bad.push(`${n} at ${t}: ${say(inks(all))}`);
      if (hubs.some((p, i) => !near(p.x, (w * (i + 0.5)) / n) || !near(p.y, h / 2))) bad.push(`${n} at ${t}: a middle out of its place`);
      let k = 0;
      drawn.forEach((ring, i) => ring.forEach((age) => { const m = members[k++], r = Math.hypot(m.x - hubs[i].x, m.y - hubs[i].y); if (!near(r, far(age, n), 1e-6)) bad.push(`${n} at ${t}: ${age} blocks at ${r}`); }));
      if (new Set(members.map((m) => [m.w, m.h, m.ink, m.fade].join())).size !== 1) bad.push(`${n} at ${t}: one can be told from the others`);
      if (members.some((m) => m.x < 1 || m.x > w - 1 || m.y < 1 || m.y > h - 1)) bad.push(`${n} at ${t}: one leaves the picture`);
    }
  }
  same(bad, [], `each input is a middle with its members round it, five inputs at the most, each as far out as it is old by the test's own reckoning, whenever one looks; and all in one size, one ink and one strength`);
  const orbits = orbitsOf([[720, 9, 720], [9, 720]], w, h);
  same([new Set(orbits.map((o) => Object.keys(o).join())).size, orbits.map((o) => [o.r, o.pace].join()).filter((x, i, a) => a.indexOf(x) === i).length], [1, 2], 'two of one age go round at one distance and one pace, in whatever ring and at whatever place');
  // how far each comes along its circle in a tenth of a second, as it is drawn
  const come = (ages, t) => {
    const n = Math.min(5, ages.length), [a, b] = [t, t + 0.1].map((x) => of(laid(ringsArt(ages, w, h), x), 'member'));
    return a.map((m, i) => { const x = (w * (Math.floor((m.x * n) / w) + 0.5)) / n, r = Math.hypot(m.x - x, m.y - h / 2); return 2 * r * Math.asin(Math.hypot(b[i].x - m.x, b[i].y - m.y) / (2 * r)); });
  };
  const fast = [[AGES16], mix].flatMap((ages) => [0, 4.9, 61.3].flatMap((t) => come(ages, t)));
  R.ok(fast.length === 234 && fast.every((x) => near(x, fast[0], 1e-6)) && fast[0] > 0.5 && fast[0] < 3, 'and all of them go as fast to the eye, the youngest like the oldest: none is set off by its speed', say([fast.length, Math.min(...fast), Math.max(...fast)]));

  // the bins by hand from the edges, and not from `binOf`
  const edges = Array.from({ length: 14 }, (_, i) => 10 ** (i / 2));
  const binned = (ages) => { const n = Array(14).fill(0); for (const a of ages.flat()) n[edges.findLastIndex((e) => a >= e)]++; return n; };
  const cell = (w - 12) / 14;
  /** What is wrong with a picture of `ages`, standing or at `t`. */
  const piles = (ages, t) => {
    const all = laid(agesArt(id(1), ages, w, h), t), grains = of(all, 'grain'), out = [], want = binned(ages), each = grains.length / ages.flat().length;
    const got = Array(14).fill(0);
    for (const g of grains) got[Math.floor((g.x - 6) / cell)]++;
    if (String(got) !== String(want.map((n) => n * each))) out.push(`grains ${got} for ${want}`);
    if (new Set(grains.map((g) => [g.w, g.h, g.ink, g.fade].join())).size !== 1) out.push('one can be told from the others');
    if (grains.some((g) => g.y > h - 18)) out.push('one lies under the ground');
    const at = of(all, 'line').filter((l) => l.w === 1).map((l) => l.x - 0.5);
    if (!near(at[0], 6 + (w - 12) * decades(720), 1e-6) || !near(at[1], 6 + (w - 12) * decades(262_800), 1e-6) || at.length !== 2) out.push(`marks at ${at}`);
    if (t === null) {
      // as high as it has members: the highest pile reaches 12 px from the top, whatever is in it
      const top = Math.max(...want), high = want.map((n, i) => { const mine = grains.filter((g) => Math.floor((g.x - 6) / cell) === i).map((g) => g.y); return n ? (h - 18 - 1 - Math.min(...mine)) / (h - 30) : 0; });
      if (high.some((x, i) => Math.abs(x - want[i] / top) > 1.01 / (top * each))) out.push(`heights ${high.map((x) => x.toFixed(2))} for ${want}`);
    }
    return out;
  };
  const sets = [[AGES16], [AGES16, AGES16.map((a) => a + 1)], mix, Array(32).fill(AGES16), [[1, 1, 1, 10_000_000]], [[720]]];
  same(sets.flatMap((ages) => WHILE.flatMap((t) => piles(ages, t))), [], 'the piles are the ages in half-decades of blocks, all of one kind of grain; standing, each is as high as it has members, and the lines of a day and of a year are where the scale has them');
  same([1, 2, 23, 24, 200].map(grainsOf), [140, 70, 7, 6, 6], 'a member is six grains, and more where the piles are low');
  // how many are on their way down, at a hundred moments
  const falling = sets.map((ages) => {
    const lie = of(laid(agesArt(id(1), ages, w, h)), 'grain'), n = Array.from({ length: 100 }, (_, i) => of(laid(agesArt(id(1), ages, w, h), 3 + i * 7.3), 'grain').filter((g, j) => !near(g.y, lie[j].y, 1e-6)).length);
    return [lie.length, n.reduce((a, b) => a + b, 0) / 100, Math.max(...n)];
  });
  R.ok(falling.every(([, mean, most]) => mean > 6 && mean < 10 && most < 22) && falling[3][0] === 3_072 && falling[5][0] === 140, 'some eight grains fall at a time, of 140 as of 3,072, so that the piles are always there to be read', say(falling));
}

R.group('44 · status, the observer and the outputs');
{
  const [w, h] = [224, PIC_H], [cx, cy] = [w / 2, h / 2];
  /** Which tenths of the ring are lit in it, from the top and with the clock. */
  const lit = (all) => {
    const on = new Set(), off = new Set();
    for (const p of all) {
      const [x, y] = [p.x - cx, (p.y - cy) / 0.9];
      if (Math.hypot(x, y) < h * 0.4 - 4.01) continue;
      const part = Math.floor(((Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 5));
      (p.ink === 'unlit' ? off : on).add(part);
    }
    return [[...on].sort((a, z) => a - z).join(''), [...off].sort((a, z) => a - z).join('')];
  };
  const art = (parts, hard = parts / 10, done = false, of = id(1)) => statusArt(of, { parts, hard, done }, w, h);
  // the ring begins 29.6 px from the middle, and no dust comes as far
  same([0, 3, 9, 10].map((n) => WHILE.map((t) => lit(laid(art(n), t)).join('|')).filter((x, i, a) => a.indexOf(x) === i)), [['|0123456789'], ['012|3456789'], ['012345678|9'], ['0123456789|']], 'a ring of ten parts: as many are lit as are filled, from the top on, and they stay where they are while the dust goes round');
  const pend = (n) => laneSee(laneAdd([], id(n)), { answer: plain, at: T0, newest: H, mined: new Map(), asked: new Map(), read: READ_NONE })[0];
  const say9 = (over = {}) => ({ newest: H, tip: null, settled: null, now: T0, unlock: CONF_UNLOCK, ref: SP, unlisted: '', listAt: T0, read: READ_NONE, ...over });
  const mined1 = (height, lock = 0) => ({ n: 1, id: id(1), last: null, here: false, left: null, height, lock });
  const filled = (t, over) => filledOf(laneState(t, undefined, say9(over)), CONF_UNLOCK);
  same([filled(pend(1)), filled(mined1(H - 2)), filled(mined1(H - 9)), filled(mined1(H - 300)), filled(mined1(H - 20, H + 40)), filled(mined1(H - 20, T0 + 9e6))], [0, 3, 10, 10, 3, 0], '0, 3 and 10 of 10 fill as many; of a longer lock a part is a tenth, and 21 of 60 fill three; a date fills none');
  same([filled(pend(1), { unlisted: 'the pool read failed' }), filled(mined1(H + 3)), filled({ ...mined1(null), n: 2 })], [0, 0, 0], 'and where the number is an em-dash, no part is filled');

  const dust = (all) => all.filter((p) => Math.hypot(p.x - cx, (p.y - cy) / 0.9) < h * 0.4 - 4.01);
  const node = (p) => [(p.x - cx) / 3.2 + 6.5, (p.y - cy) / 3.2 + 3.5].every((x) => near(x, Math.round(x), 1e-6));
  const set = (n, done) => { const d = dust(laid(art(n, n / 10, done))); return d.filter(node).length / d.length; };
  same([WHILE.map((t) => dust(laid(art(4), t)).length), set(0) < 0.02, set(9) < 0.02, set(10, true)], [WHILE.map(() => 620), true, true, 1], 'the dust stays inside the ring, and stands on its lattice when the wait is over and not before');
  const last = dust(laid(art(10, 1, true)));
  const way = Array.from({ length: 11 }, (_, n) => dust(laid(art(n))).reduce((s, p, i) => s + Math.hypot(p.x - last[i].x, p.y - last[i].y), 0) / 620);
  R.ok(way.slice(1).every((x, i) => x < way[i] && way[i] - x < way[0] / 5) && way[0] > 15 && way[10] < 1e-9, 'and with every confirmation it has a shorter way to go there, by less than a fifth of it at a time', say(way));
  same([inks(laid(art(10, 1, true))), [0, 3, 9].map((n) => 'white' in inks(laid(art(n))))].map((x) => (Array.isArray(x) ? x : Object.keys(x))), [['white'], [false, false, false]], 'unlocked is all white, and nothing is before');
  same([say(laid(art(3), 4.9)) === say(laid(art(3), 4.9)), JSON.stringify(laid(art(3))) === JSON.stringify(laid(art(3, 0.3, false, id(2))))], [true, false], 'the same transaction gives the same picture, and another one another');

  const fog = WHILE.map((t) => laid(fogArt(id(1), w), t));
  // the rows stand 19 px apart, the fee's at 13 px
  const rowsOf = (all) => [0, 1, 2, 3].map((r) => all.filter((p) => Math.abs(p.y - (13 + 19 * r)) <= 6.51).length);
  same([fog.map(rowsOf).filter((x, i, a) => a.findIndex((y) => String(y) === String(x)) === i), fog.every((all) => all.every((p) => p.x >= 88 - 1e-9 && p.x <= w - 8 + 1e-9 && p.ink === 'fog'))], [[[0, 80, 80, 80]], true], 'fog stands where the amounts, the receivers and the real spend would, and none beside the fee');

  const outs = (n, t) => laid(outsArt(id(1), n, w), t);
  const keys = (n, t) => of(outs(n, t), 'key').map((p) => [Math.round(p.x * 100) / 100, p.y]);
  same([1, 2, 4, 16].map((n) => keys(n, null)), [[[112, 39]], [[56, 39], [168, 39]], [28, 84, 140, 196].map((x) => [x, 39]), [28, 84, 140, 196].map((x) => [x, 39])], 'a key for each output side by side, four at the most');
  same([inks(outs(2, null)), inks(outs(2, 0.5)), inks(outs(2, 1)), inks(outs(2, 3))], [{ key: 2 }, { key: 2, spark: 90 }, { key: 2, spark: 180 }, { key: 2 }], 'at rest there are the keys alone; while they run one after the other sends out sparks');
  same([ringsName([16, 16]), ringsName([16]), ringsName([11, 16, 11]), ringsName([]), outsName(2), outsName(1), outsName(null)], ['rings · 2 inputs × 16', 'rings · 1 input × 16', 'rings · 3 inputs × 11, 16', 'rings', 'outputs · 2 one-time keys', 'outputs · 1 one-time key', 'outputs'], 'the lines under them count what is known');
}

R.group('45 · the barcode — everything listed, by fee, as wide as it weighs');
{
  const a = answerOf({ rows: [row(1, 1, 40_000, 900_000, 'fastest'), row(2, 1, 60_000, 500_000, 'fast'), row(101, 2, 150_000, 400_000, 'fast'), row(3, 1, 20_000, 30_000, 'slow'), row(201, null, 30_000, 20_000, 'slow')] });
  const s = poolStrip(a, id(3));
  const nums = (x) => x.bars.map((b) => Math.round(b.w * 300_000));
  same([nums(s), s.bars.map((b) => b.rank), s.bars.map((b) => b.own), s.end], [[40_000, 60_000, 20_000, 150_000, 30_000], [0, 1, 3, 1, 3], [false, false, true, false, false], 0.4], 'as the model takes them: block after block, each by fee, one that was passed over with the block it goes in; block +1 ends at its 120 of 300 KB');
  R.ok(s.bars.every((b, i) => near(b.x, i ? s.bars[i - 1].x + s.bars[i - 1].w : 0, 1e-12)) && near(s.bars.at(-1).x + s.bars.at(-1).w, 1, 1e-12), 'side by side, and all of it');
  const one = answerOf({ rows: [row(1, 1, 40_000, 900_000), row(2, 1, 60_000, 500_000)] });
  const cut = answerOf({ rows: [...light(100, 1, 1), row(1001, 2, 3_000, 950_000)], truncated: true });
  const short = { ...cut, blocks: cut.blocks.map((b, i) => (i ? b : { ...b, txCount: 140 })) };
  const nomodel = okQ(rawQueue({ model: false }));
  same([poolStrip(one, id(1)).end, poolStrip(cut, id(1)).end, poolStrip(short, id(1)).end, poolStrip(nomodel, id(1)).end, poolStrip(nomodel, id(1)).bars.length], [null, 100 / 101, null, null, 12], 'where all of it goes in, where a cut list does not hold all of that block, and without a model there is no end to mark');
  same([poolStrip(a, id(9)), stripOf(a.rows, id(9))], [null, null], 'and no picture for one that is not in it');
  const bare = [{ ...answerOf({ rows: [row(8, 1, 1, 990_000)] }).rows[0], weight: null }, ...a.rows];
  same([nums(stripOf(bare, id(3))), stripOf(bare, id(8))], [nums(stripOf(a.rows, id(3))), null], 'one whose weight nobody knows has no bar, and takes no room from the others');
  same([byFeeWords(a.rows, id(101), a.total), byFeeWords(a.rows, id(9), 5), byFeeWords(cut.rows, id(3), cut.total)], ['Fee position: 3 of 5 pending', 'Fee position: —', 'Fee position: 3 of 4,200 pending'], 'its place is among everything pending, also where the list is cut');
  same([byFeeWords(a.rows, id(101), null), ...['pool', 'block', null].map(feeName)], ['Fee position: 3 of 5 in its block', 'fee position · pool', 'fee position · block', 'fee position'], 'or among those of its block; and the line under the picture says which of the two it has');

  const [w, h] = [224, PIC_H], art = (x, t) => laid(stripArt(x, w, h), t);
  const bars = (all) => all.filter((p) => p.ink.startsWith('bar'));
  const wrong = [];
  for (const [name, x] of [['a', s], ['one', poolStrip(one, id(2))], ['cut', poolStrip(cut, id(50))]]) for (const t of WHILE) {
    const all = art(x, t), top = x.end === null ? 8 : 22, got = bars(all);
    if (got.length !== x.bars.length || got.some((b, i) => !near(b.w, x.bars[i].w * 212, 1e-6) || !near(b.x - b.w / 2, 6 + x.bars[i].x * 212, 1e-6) || !near(b.y - b.h / 2, top) || !near(b.y + b.h / 2, h - 8))) wrong.push(`${name} at ${t}: a bar out of its place`);
    const dots = all.filter((p) => /^(tier|own)/.test(p.ink)), per = x.bars.map((b) => dots.filter((p) => p.x >= 6 + b.x * 212 - 1e-6 && p.x < 6 + (b.x + b.w) * 212 - 1e-9).length);
    if (per.some((n) => n < 1) || dots.some((p) => p.y < top - 1e-6 || p.y > h - 8 + 1e-6)) wrong.push(`${name} at ${t}: a bar without a dot, or a dot outside`);
    if (got.filter((b) => b.ink === 'barown').length !== 1 || got.findIndex((b) => b.ink === 'barown') !== x.bars.findIndex((b) => b.own)) wrong.push(`${name} at ${t}: not this one lit`);
    const end = of(all, 'end');
    if (x.end === null ? end.length : !end.length || end.some((p) => !near(p.x - 0.5, 6 + x.end * 212, 1e-6))) wrong.push(`${name} at ${t}: the end of the next block`);
  }
  same(wrong, [], 'drawn: each bar as wide as its share of the weight, with a dot or more that stays in it, this one lit alone, and the dashed line where the next block ends');
  // the pool gets one more at the front: all others move over, and their dots go with them
  const more = answerOf({ rows: [row(77, 1, 300, 999_000, 'fastest'), ...[[1, 1, 40_000, 900_000, 'fastest'], [2, 1, 60_000, 500_000, 'fast'], [101, 2, 150_000, 400_000, 'fast'], [3, 1, 20_000, 30_000, 'slow'], [201, null, 30_000, 20_000, 'slow']].map((x) => row(...x))] });
  const high = (x) => of(art(x, 4.9), 'tier0').map((p) => p.y);
  same(high(poolStrip(more, id(3))).slice(-high(s).length), high(s), 'and a list with another one in it moves no dot of the others up or down');
}

R.group('46 · what a block weighs — by whose rows, to the byte, and the square of a receipt');
{
  const ids = [3, 1, 2].map(id);
  const B = { height: H, hash: HASH, tx_count: 3, tx_hashes: ids, block_weight: 117_000 };
  const block = parseFoundBlock(B, H);
  // in the order of the block's own list; the size of one with more than two outputs is not its weight
  const rows = [[1_800, 18_000, 18_000 * 80_000, 1, 2], [40_000, 40_000, 40_000 * 9_000, 2, 2], [28_000, 30_000, 30_000 * 900_000, 9, 16]];
  const raw = (over = {}) => ({ height: H, hash: HASH, block_weight: 117_000, fields: ['size', 'weight', 'fee', 'inputs', 'outputs'], rows, miner: { size: 29_000, outputs: 740 }, ...over });
  const w = parseWeights(raw(), block);
  same(w, { rows: [{ weight: 18_000, fee: 144e7, inputs: 1, outputs: 2 }, { weight: 40_000, fee: 36e7, inputs: 2, outputs: 2 }, { weight: 30_000, fee: 27e9, inputs: 9, outputs: 16 }], locks: null, miner: { size: 29_000, outputs: 740 } }, "a row for each id, in the block's own order, and the miner's own transaction");
  const at = (i, k, v) => raw({ rows: rows.map((r, j) => (j === i ? r.map((x, m) => (m === k ? v : x)) : r)) });
  const bad = {
    'another hash': raw({ hash: 'cd'.repeat(32) }), 'no hash': raw({ hash: null }), 'a row missing': raw({ rows: rows.slice(1) }), 'a row missing, and its weight with it': raw({ rows: rows.slice(1), block_weight: 99_000 }), 'a row too many': raw({ rows: [...rows, rows[0]] }), 'two of them as one, as heavy as both': raw({ rows: [rows[0], [68_000, 70_000, 70_000 * 80_000, 11, 18]] }), 'other fields': raw({ fields: ['weight', 'size', 'fee', 'inputs', 'outputs'] }),
    'a byte too much': at(1, 1, 40_001), 'a byte too few': raw({ miner: { size: 28_999, outputs: 740 } }), 'no miner': raw({ miner: null }), 'a miner without outputs': raw({ miner: { size: 29_000, outputs: 0 } }), 'a weight in quotes': at(0, 1, '18000'), 'a fee below zero': at(0, 2, -1), 'a row that is short': raw({ rows: [rows[0].slice(0, 4), rows[1], rows[2]] }), 'nothing': null,
  };
  same(Object.entries(bad).filter(([, x]) => parseWeights(x, block) !== null).map(([k]) => k), [], 'they count only with the same hash, one for each id, and adding up to what the block weighs, to the byte');
  same([parseWeights(raw(), { ...block, ids: null }), parseWeights(raw(), { ...block, hash: null }), parseWeights(raw(), { ...block, weight: 117_001 }), parseWeights(at(0, 2, null), block)?.rows[0], parseWeights(raw({ rows: [], miner: { size: 117_000, outputs: 1 } }), { ...block, ids: [] })?.rows], [null, null, null, { weight: 18_000, fee: null, inputs: 1, outputs: 2 }, []], 'nor for a block whose list, hash or weight nobody knows; a fee that the node did not give is none, and an empty block has no row');

  const { tiers } = okQ(rawT());
  same([0, 19_999, 20_000, 79_999, 80_000, 319_999, 320_000, 3_999_999, 4_000_000, 9e9, null].map((r) => tierAt(r, tiers)), ['slow', 'slow', 'slow', 'slow', 'normal', 'normal', 'fast', 'fast', 'fastest', 'fastest', null], "a rate has the tier whose floor it reaches: the pool's own rule, by its own four floors");
  const mine = weighedRows(block.ids, w, tiers);
  same(mine.map((r) => [parseInt(r.txid.slice(0, 8), 16), r.weight, r.fee, r.rate, r.tier, r.inputs, r.outputs, r.block, r.seen]), [[2, 30_000, 27e9, 900_000, 'fast', 9, 16, null, null], [3, 18_000, 144e7, 80_000, 'normal', 1, 2, null, null], [1, 40_000, 36e7, 9_000, 'slow', 2, 2, null, null]], 'each id has its own row, fee ÷ weight for a rate, and the highest comes first');
  same([weighedRows(block.ids, w, null).map((r) => [r.rate, r.tier]), weighedRows(block.ids, parseWeights(at(2, 2, null), block), tiers).map((r) => [parseInt(r.txid.slice(0, 8), 16), r.rate, r.tier])], [[[900_000, null], [80_000, null], [9_000, null]], [[3, 80_000, 'normal'], [1, 9_000, 'slow'], [2, null, null]]], "without the pool's floors there is a rate and no tier; without a fee there is neither, and it comes last");
  const m = mosaicOf(ids, new Map(mine.map((r) => [r.txid, r])), block.weight);
  same([m.rows.length, m.rest, m.enough], [3, 29_000, true], "so the mosaic has all of them, and what is left of it is the miner's own transaction to the byte");
  const t = { n: 1, id: id(2), last: { row: { ...plain.rows[0], txid: id(2), rate: 5, weight: 7 }, source: 'node' }, here: false, left: null, height: H, lock: null };
  same([measuresOf(t, undefined, mine[0]), measuresOf(t, undefined)], [{ rate: '900,000 pcn/wt', size: '30,000 wt', tier: 'fast' }, { rate: '5 pcn/wt', size: '7 wt', tier: 'fastest' }], "what its block says of it counts before the pool's last row");

  const squares = ['8f3a11c2', '00000001', '0000002a', 'c0ffee00', 'deadbeef', 'fffffffe'].map((head) => {
    const chance = byChance(parseInt(head, 16)), want = [], square = [];
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (chance() < 0.45) want.push([3 + x * 7, 3 + y * 7, 6, 6, chance() < 0.7 ? 'receipt' : 'paper']);
    receiptArt(head.repeat(8))((...a) => square.push(a), null);
    return [head, JSON.stringify(square) === JSON.stringify(want), want.length > 8 && want.length < 25];
  });
  same(squares.filter((s) => !s[1] || !s[2]), [], "the receipt is the mockup's square: six by six cells, by the first eight characters of the id");
}

R.group("47 · since when it waits — the recorder's word, and which of three is the earliest");
{
  const nobody = () => false;
  const key = (n) => id(n).slice(0, 16);
  const rawFirst = (rows, over = {}) => ({ status: 'live', first: { since: T0 - 9_000, fields: ['id16', 't'], rows, ...over } });
  const first = parseFirst(rawFirst([[key(1), T0 - 9_000], [key(2), T0 - 300]]));
  same([first.since, [...first.times]], [T0 - 9_000, [[key(1), T0 - 9_000], [key(2), T0 - 300]]], 'when it began, and a time for each by the first 16 characters of the id');
  const bad = { 'none kept': { status: 'live', first: null }, 'no such field': { status: 'live' }, 'other fields': rawFirst([], { fields: ['t', 'id16'] }), 'no start': rawFirst([], { since: null }), 'a whole id': rawFirst([[id(1), T0]]), 'a time before the start': rawFirst([[key(1), T0 - 9_001]]), 'a time in quotes': rawFirst([[key(1), String(T0)]]), 'no rows': rawFirst(null), 'nothing': null };
  same(Object.entries(bad).filter(([, raw]) => parseFirst(raw) !== null).map(([k]) => k), [], 'a form that the page does not know is none');
  same([parseFirst(rawFirst([]))?.times.size, parsePoolRecord({ source: 'recorder', status: 'live', res: '1m', fields: POOL_FIELDS, samples: [], first: 'x' })], [0, []], 'an empty one is one; and whatever it is, the minutes beside it are read');

  const ans = (times, source = 'first_seen', over = {}) => answerOf({ source, rows: Object.entries(times).map(([n, seen]) => ({ ...row(Number(n), 1, 3_000, 900 - n), seen })), ...over });
  const run = (steps) => { let s = NO_SIGHTINGS; return steps.map(([at, a, f = null]) => { const r = sighted(s, a, at, nobody, f); s = r.held; return r.answer; }); };
  const seen = (a) => a.rows.map((r) => (r.longer ? `${T0 - r.seen} or longer` : r.seen && T0 - r.seen));
  same(run([[T0, ans({ 1: null, 2: null, 3: null }), first]]).map((a) => [a.seenSource, seen(a)]), [['first_seen', ['9000 or longer', 300, null]]], 'a visitor who has just come sees since when each one waits, where the recorder knows; one that was there when it began waits so long or longer');
  same(run([[T0, ans({ 1: T0 - 9_100, 2: T0 - 100 }), first]]).map(seen), [[9_100, 300]], "the earlier of the two counts, the server's own or the recorder's");
  same(run([[T0, ans({ 1: null, 2: T0 - 100 })], [T0 + 3, ans({ 1: null, 2: T0 - 100 }), first], [T0 + 6, ans({ 1: null, 2: null }), parseFirst(rawFirst([], { since: T0 + 1 }))]]).map(seen), [[null, 100], ['9000 or longer', 300], ['9000 or longer', 300]], 'also where it comes later than the list, and it stays when a later record no longer has it');
  same(run([[T0, ans({ 1: null }), first], [T0 + 3, ans({ 1: T0 - 9_050 }), first]]).map(seen), [['9000 or longer'], [9_050]], 'an earlier time by another server ends the `or longer`');
  same(run([[T0, ans({ 1: T0 - 60, 2: T0 - 50 }, 'node'), first]]).map((a) => [a.seenSource, seen(a)]), [['node', [60, 50]]], "and beside the node's own clock it says nothing: two clocks are not compared");
  same([ans({ 2: T0 - 60, 3: null }, 'node'), ans({ 2: null, 3: null })].map((x) => oldestSeen(run([[T0, x, first]])[0])), [null, { at: T0 - 300, longer: true }], "nor does it stand for a time that the node left out: then the oldest is not known, where with the recorder's own times it is so old, or older");
  same([[1, 2], [2, 1]].map((ns) => oldestSeen({ ...ans({ 1: null, 2: null }), rows: ns.map((n) => ({ ...row(n, 1, 3_000, 900), seen: T0 - 500, longer: n === 1 })) })), Array(2).fill({ at: T0 - 500, longer: true }), 'of two that are as old, the one that may be older decides, in whatever order they come');

  const listed = (n, a) => laneSee(laneAdd([], id(n)), { answer: a, at: T0, newest: H, mined: new Map(), asked: new Map(), read: READ_NONE })[0];
  const [known] = run([[T0, ans({ 1: null, 2: null, 3: null }), first]]);
  const lane = (t, asked, f = first) => sightedWords(t, asked, T0, f);
  same([1, 2, 3].map((n) => lane(listed(n, known))), ['seen here 2 h ago or longer', 'seen here 5 m ago', 'seen here —'], 'the lane says the same');
  const other = laneAdd([], id(2))[0], none = laneAdd([], id(7))[0];
  const read = (received) => ({ at: T0, newest: H, busy: false, got: { height: null, bytes: 1, fee: 1, inputs: 1, outputs: 1, received, coinbase: false, lock: null } });
  same([lane(other), lane(other, undefined, null), lane(other, read(T0 - 60)), lane(none, read(null))], ['seen here 5 m ago', 'seen here —', 'received 1 m ago', 'seen here —'], "and of one that is in no list here the recorder's time, unless the node gave its own");
  same([listed(2, ans({ 2: T0 - 50 }, 'node')), listed(2, ans({ 2: null }, 'node')), listed(1, known)].map((t) => { const s = seenAt(t, null, first); return [s.at && T0 - s.at, s.by, s.longer]; }), [[50, 'node', false], [300, 'first_seen', false], [9_000, 'first_seen', true]], "the node's own time stands; where it gave none the recorder's does");
  // it leaves the pool, and the page keeps its last row
  const left = { ...listed(1, ans({ 1: null })), here: false, left: T0 + 60 };
  same([seenAt(left, null, null).at, seenAt(left, null, first)], [null, { at: T0 - 9_000, by: 'first_seen', longer: true }], 'and one that has just left still has its time there');
  const top = (times, f = first) => { const { sub, rest = '' } = strip(buildPage(input({ queue: { last: { answer: run([[T0, ans(times), f]])[0], at: T0 }, outcome: 'ok' } }))).mempool; return sub.split(' · ')[1] + rest; };
  same([top({ 1: null, 2: null }), top({ 2: null }), top({ 2: null, 3: null })], ['first seen here 2 h+ ago or longer', 'first seen here 5 m ago', 'first seen here 5 m+ ago or longer'], 'the strip says it of the oldest. Where one that has just come has no time yet, the oldest of the rest has waited so long, or longer');
  same([top({ 3: null }), top({ 2: T0 - 60, 3: null }, null), top({ 2: T0 - 60, 3: T0 - 50 }, null)], ['first seen here —', 'first seen here —', 'first seen here 1 m ago'], 'there is none where none has a time, nor without the recorder where one is missing');
}

R.group('48 · the strata: the way of the one that was tracked last');
{
  const base = { n: 2, id: id(1), last: null, here: true, left: null, height: null, lock: null };
  same([untilOf(base, null, null, null), untilOf(base, null, null, T0 - 900), untilOf({ ...base, here: false, left: T0 - 40 }, null, null, null), untilOf({ ...base, here: false, height: H }, null, T0 - 41, null)], [null, { t: T0 - 900, how: 'last list' }, { t: T0 - 40, how: 'left' }, { t: T0 - 41, how: 'mined' }], "until now while it is listed, until the last list where there is no newer one, until it left, or until its block's time");
  same([untilOf({ ...base, here: false, height: H }, null, null, null), untilOf({ ...base, here: false }, null, null, null), untilOf({ ...base, here: false }, 'none', null, null), untilOf({ ...base, here: false }, { height: null }, null, null)].map((x) => (x === undefined ? 'nobody knows' : x)), ['nobody knows', 'nobody knows', 'nobody knows', null], 'where the time of its block, or whether it is there at all, is not known, nobody can say until when');

  // an hour in 600 px: 10 px a minute, and the window ends at T0
  const stay = (seen, until, more = {}) => stayOf(2, { at: seen, longer: false, ...more }, until, T0, 3_600, 600);
  const ends = (s) => s && [s.x0, s.x1, s.from, s.to];
  const min = 60, mined = (m) => ({ t: T0 - m * min, how: 'mined' });
  same([stay(T0 - 30 * min, null), stay(T0 - 30 * min, mined(12)), stay(T0 - 90 * min, mined(12)), stay(T0 - 30 * min, null, { longer: true }), stay(T0 - 30 * min, { t: T0 - 5 * min, how: 'last list' })].map(ends), [[300, 590, true, false], [300, 480, true, true], [0, 480, false, true], [300, 590, false, false], [300, 550, true, false]], 'from first seen to its block, or to the dot that is now; with a mark at each end that is known and in the picture');
  same([stay(null, null), stay(T0 - 90 * min, mined(61))], [null, null], 'no line where nobody knows since when, or where all of it is before the window');
  same([stay(T0 - 5 * min, mined(6)), stay(T0 - 10, null)].map(ends), [[550, 550, true, true], [600 - 10 / 6, 600 - 10 / 6, true, false]], "a miner's clock that is behind makes no line backwards, and one that has just come none past the edge");
  const said = [stay(T0 - 30 * min, null), stay(T0 - 30 * min, mined(12)), stay(T0 - 20 * min, mined(5)), stay(T0 - 60 * min, { t: T0 - 20 * min, how: 'left' })].map((s) => [s.words, s.left === null ? null : Math.round(s.left)]);
  // 24 or 26 characters of 7.2 px and 8 px of its box, in the middle of the line
  same(said, [['tracked 2 · seen → now', Math.round((890 - (22 * 7.2 + 8)) / 2)], ['tracked 2 · seen → mined', Math.round((780 - (24 * 7.2 + 8)) / 2)], ['tracked 2 · seen → mined', null], ['tracked 2 · seen → left', Math.round((400 - (23 * 7.2 + 8)) / 2)]], 'its words stand in the middle of it, and only of one that is longer than 150 px');
  same([stayOf(2, { at: T0 - 3_600, longer: false }, mined(40), T0, 3_600, 600, 190).left, stayOf(2, { at: T0 - 3_600, longer: false }, null, T0, 3_600, 340, 170)?.left], [190, null], "and beside the median's where those stand as low; without room for both they are left out");
  same([stayWords(2, { at: T0 - 57 * min, longer: false }, mined(39)), stayWords(1, { at: T0 - 57 * min, longer: true }, null), stayWords(3, { at: T0 - 57 * min, longer: false }, { t: T0 - 60, how: 'last list' }), stayWords(3, { at: T0 - 57 * min, longer: false }, { t: T0 - 60, how: 'left' })], ['Tracked 2: first seen 07:03, mined 07:21', 'Tracked 1: first seen 07:03 or before, pending now', 'Tracked 3: first seen 07:03, in the last list 07:59', 'Tracked 3: first seen 07:03, left 07:59'], 'and in words, for a reader who does not see it');
}

/* ══ 49-51 · the locks, the record and the address (MM-6a) ════════════════ */

R.group('49 · whether one has a lock of its own — by its record, or by its block and then in the same words');
{
  const none = new Map(), ids = [id(7), id(101), id(8)], M = H - 2, L = 1;
  const block = { height: M, hash: HASH, txs: 3, weight: 90_000, ids };
  const raw = (over) => ({ height: M, hash: HASH, block_weight: 90_000, fields: ['size', 'weight', 'fee', 'inputs', 'outputs'], rows: ids.map(() => [9_970, 10_000, 1e8, 2, 2]), miner: { size: 60_000, outputs: 1 }, ...over });
  const locksOf = (locks) => { const w = parseWeights(raw(locks === undefined ? {} : { locks }), block); return w ? w.locks && [...w.locks] : 'no answer'; };
  same([locksOf([]), locksOf([[1, M + 60]]), locksOf([[2, T0 + 9e6], [0, 7]])], [[], [[1, M + 60]], [[2, T0 + 9e6], [0, 7]]], 'the server names those of a block that have a lock, by their place in it; an empty list says that none has');
  same([locksOf([[0, M + 60], [1, 2 ** 64]]), locksOf([[2, 2 ** 53]])], [[[0, M + 60], [1, 2 ** 64]], [[2, 2 ** 53]]], 'one past 2^53 is taken as the server gives it, and the locks beside it with it');
  const bad = { 'null': null, 'left out': undefined, 'no list': {}, 'a place past the last': [[3, 9]], 'a place below the first': [[-1, 9]], 'half a place': [[0.5, 9]], 'a lock of 0': [[1, 0]], 'a lock in quotes': [[1, '9']], 'a lock that is no whole number': [[1, 9.5]], 'one below zero': [[1, -9]], 'one past every number': [[1, Infinity]], 'no lock': [[1]], 'more than the two': [[1, 9, 9]], 'a row that is none': [[1, 9], null], 'one of them twice': [[1, 9], [1, 12]] };
  same(Object.entries(bad).filter(([, x]) => locksOf(x) !== null).map(([k]) => k), [], 'and with anything else nobody can say of any of them that it has none, while what they weigh still counts');

  const see = (over = {}) => ({ answer: null, at: T0, newest: H, mined: none, asked: none, read: READ_NONE, ...over });
  const say9 = (over = {}) => ({ newest: H, tip: null, settled: null, now: T0, unlock: CONF_UNLOCK, ref: SP, unlisted: '', listAt: T0, read: READ_NONE, ...over });
  const A = (over = {}) => ({ at: T0, newest: H, got: 'none', busy: false, ...over });
  const t = { n: 1, id: ids[L], last: null, here: false, left: null, height: M, lock: null };
  /** With that read of its block: the lock it has, and the words at its third confirmation and at its eleventh. */
  const words = (read, asked) => { const [x] = laneSee([t], see({ read, asked: asked ? new Map([[t.id, asked]]) : none })); return [x.lock, ...[H, H + 8].map((newest) => laneState(x, asked, say9({ newest, read })).words)]; };
  const open = (why) => [null, `in 3,799,998 · 3 of 10 · its lock ${why}`, `in 3,799,998 · 10 of 10 · its lock ${why}`];
  const free = [0, 'in 3,799,998 · 3 of 10 · ~14 min to go', 'unlocked · in 3,799,998'];
  same([words(readOf(M, ids)), words(readOf(M, ids, null)), words(READ_NONE, A({ got: null, busy: true }))], Array(3).fill(open('is being read now')), 'while its block, or its own record, is being read, it has so many of ten and no more, and is not unlocked');
  same([words(readOf(M, ids, 'failed')), words(readOf(M, ids, 'none')), words(readOf(M, ids, weighed(ids, null))), words(READ_NONE, A({ got: 'failed' }))], Array(4).fill(open('could not be read')), 'where nobody could read it, that is said instead, before ten and after');
  same([words(READ_NONE), words(readOf(M, [id(7), id(8)]))], Array(2).fill(open('was not read here')), 'and where nobody has its block, or the block does not name it, it was not read here');
  same([words(readOf(M, ids, weighed(ids, []))), words(readOf(M, ids, weighed(ids, [[0, M + 900], [2, M + 60]]))), words(READ_NONE, A({ got: { height: M, lock: 0 } }))], Array(3).fill(free), 'one that has none is counted to ten and is unlocked then, whoever said so: its block, also where others in it have one, or its own record');
  const own = (over) => A({ got: parseChainTx({ txid: t.id, confirmed: true, block_height: M, ...over }, t.id) });
  same([{}, { unlock_time: null }, { unlock_time: '0' }, { unlock_time: -1 }].map((x) => [words(READ_NONE, own(x)), words(readOf(M, ids, weighed(ids, [])), own(x))]), Array(4).fill([open('could not be read'), free]), 'its own record can also leave out whether it has one: then that is not known by it, and it is unlocked only where its block says that it has none');
  same([words(readOf(M, ids, weighed(ids, [[L, M + 60]]))), words(READ_NONE, A({ got: { height: M, lock: M + 60 } })), words(readOf(M, ids, weighed(ids, [[L, T0 + 12 * 86_400]])))], [...Array(2).fill([M + 60, 'in 3,799,998 · 3 of 60 · ~117 min to go', 'in 3,799,998 · 11 of 60 · ~100 min to go']), [T0 + 12 * 86_400, 'in 3,799,998 · 3 confirmations · locked for 12 d', 'in 3,799,998 · 11 confirmations · locked for 12 d']], 'one that has a lock is counted to it, or held by its date, by its block as by its own record');
  const told = parseWeights(raw({ locks: [[0, M + 60], [1, 2 ** 64]] }), block);
  same(ids.map((x) => { const read = readOf(M, ids, told), [y] = laneSee([{ ...t, id: x }], see({ read })); return laneState(y, undefined, say9({ read })).words; }), ['in 3,799,998 · 3 of 60 · ~117 min to go', 'in 3,799,998 · 3 confirmations · locked for over 100 years', 'in 3,799,998 · 3 of 10 · ~14 min to go'], 'and in a block with a lock of 2^64 each of its three says its own: that one, the one beside it that has another, and the one that has none');
  const rail = (read, newest = H + 8) => { const [x] = laneSee([t], see({ read })), s = laneState(x, undefined, say9({ newest, read })), r = railOf(x, s, true, CONF_UNLOCK); return [s.kind, r.ticks, r.count, slotsOf(x, s, CONF_UNLOCK, true).map((k) => k.state).join(), filledOf(s, CONF_UNLOCK)]; };
  same([rail(readOf(M, ids, 'failed')), rail(readOf(M, ids, weighed(ids, [])))], [['mined', 10, '10/10', Array(10).fill('on').join(), 10], ['unlocked', 10, 'unlocked', Array(10).fill('done').join(), 10]], 'in the pictures as well: ten ticks and ten slots, and `unlocked` on neither');

  const dueOf = (over, read = readOf(M, ids), asked, newest = H) => lockDue({ ...t, ...over }, asked, read, newest)?.height ?? null;
  same([dueOf(), dueOf({ n: 0 }), dueOf({ last: lastOf(plain, 6, H - 4) }), dueOf({}, readOf(M, ids), A({ got: 'failed' }))], Array(4).fill(M), 'the block is asked what its transactions weigh because of one that is tracked, or only open, whether it was seen pending or not');
  same([dueOf({ lock: 0 }), dueOf({ lock: M + 60 }), dueOf({ height: null }), dueOf({}, readOf(M, ids, null)), dueOf({}, readOf(M, ids, 'failed')), dueOf({}, readOf(M, ids, weighed(ids, null))), dueOf({}, READ_NONE), dueOf({}, readOf(M, [id(7)])), dueOf({}, readOf(M, null)), dueOf({}, readOf(M, ids), A({ got: null, busy: true })), dueOf({}, readOf(M, ids), undefined, null)], Array(11).fill(null), 'but once, whatever comes back; and not for a lock that is known, one that is in no block, a block that nobody has or whose list does not name it, nor while its own record is on its way');
  const both = [0, 1, 718, 719, 720, 721, 5_000].map((back) => { const x = { ...t, height: H - back }; return [lockDue(x, undefined, readOf(H - back, ids), H) !== null, askDue(x, undefined, { newest: H, settled: H, now: T0 })]; });
  same(both, [...Array(4).fill([true, false]), ...Array(3).fill([false, true])], 'of the newest 720 blocks the block is asked, and further back, where it cannot say, the transaction: always one of the two, and never both');

  same([weighedIn(t, readOf(M, ids, weighed(ids, null)))?.weight, weighedIn(t, readOf(M, ids, 'failed')), weighedIn(t, readOf(M, ids, null)), weighedIn({ ...t, id: id(9) }, readOf(M, ids, weighed(ids, [])))], [2_001, null, null, null], 'and what it weighs is then said by its own row there');

  // seen while it was pending: its record was read, and has a lock
  const early = (lock) => laneSee(laneAdd([], id(101)), { ...see({ answer: plain }), asked: new Map([[id(101), A({ got: { height: null, bytes: 1536, fee: 1, inputs: 2, outputs: 2, received: null, coinbase: false, lock } })]]) })[0];
  const line = (x) => { const s = laneState(x, undefined, say9()); return [s.words, s.conf, s.need]; };
  same([line(early(H + 102)), line(early(null)), line(laneSee(laneAdd([], id(101)), see({ answer: plain }))[0])], [['pending · seat 7 · block +2', 0, 100], ['pending · seat 7 · block +2', 0, 10], ['pending · seat 7 · block +2', 0, 10]], 'one whose record was read while it is pending already needs what its lock says, counted from the block it is projected into');

  const news = (read) => { const [x] = laneSee([t], see({ read })); return laneNews(new Map([[t.id, 'pending']]), [{ n: 1, id: t.id, state: laneState(x, undefined, say9({ read })) }]); };
  same([news(readOf(M, ids)), news(readOf(M, ids, null)), news(readOf(M, ids, 'failed')), news(readOf(M, ids, weighed(ids, [])))], ['', '', 'tracked 1: in 3,799,998 · 3 of 10 · its lock could not be read', 'tracked 1: in 3,799,998 · 3 of 10 · ~14 min to go'], 'that it is mined is announced once, with what was read of its lock, and not before');
}

R.group("50 · the node's own record — field by field, and as it came");
{
  const K = (n) => (0xe0000000 + n).toString(16).repeat(8);
  const raw = { txid: id(9), version: 2, rct_type: 6, blob_size: 2_348, fee: 46_960_000, unlock_time: 0, inputs: [{ key_image: K(1), ring_member_count: 3, key_offsets: [90_000_000, 0, 12] }, { key_image: K(2), ring_member_count: 16, key_offsets: [] }], outputs: [{ stealth_key: K(3), view_tag: 'a7' }, { stealth_key: K(4), view_tag: null }], extra_hex: `01${K(5)}`, note: 'nobody expects this one' };
  same(givenOf(raw), { version: 2, type: 6, bytes: 2_348, fee: 46_960_000, lock: 0, inputs: [{ image: K(1), size: 3, offsets: [90_000_000, 0, 12] }, { image: K(2), size: 16, offsets: [] }], outputs: [{ key: K(3), tag: 'a7' }, { key: K(4), tag: null }], extra: `01${K(5)}` }, 'each field is what the answer says, and a 0 is a 0');
  const empty = { version: null, type: null, bytes: null, fee: null, lock: null, inputs: [], outputs: [], extra: null };
  same([givenOf({}), givenOf(null), givenOf({ version: '2', fee: null, inputs: 7, outputs: null, extra_hex: '' })], [empty, empty, empty], 'what it does not say is nothing, and no zero');
  same(givenOf({ inputs: [null, { key_image: '', ring_member_count: '16', key_offsets: [1, '2'] }], outputs: [{}] }), { ...empty, inputs: [{ image: null, size: null, offsets: [] }, { image: null, size: null, offsets: [] }], outputs: [{ key: null, tag: null }] }, 'and one input or output of which it says nothing still has its place, so that the count is right');
  same([JSON.parse(textOf(raw)), textOf(raw).split('\n').length > 20], [raw, true], 'the answer itself is all of it, with every field that nobody expects, on lines of its own');
}

R.group('51 · the address — what it names, and what becomes of it');
{
  const X = id(0xabc), at = (pathname, search = '', hash = '') => ({ pathname, search, hash }), M = '/live/mempool', tx = { kind: 'tx', id: X }, block = (height) => ({ kind: 'block', height });
  same([at(M), at(M, '?mm=1'), at(M, `?mm=1&tx=${X}`), at(M, '?mm=1&block=3700120'), at(`${M}/tx/${X}`, '?mm=1'), at(M, `?block=5&tx=${X.toUpperCase()}`), at(`${M}/tx/${X}/`, `?tx=${id(1)}&block=5`)].map(namedIn), [null, null, tx, block(3_700_120), tx, tx, tx], 'it names a transaction, by its key or in its path, or a block; and a transaction goes before a block');
  same([at(M, '?tx=abc&block=5'), at(M, `?tx=${X}0&block=5`), at(`${M}/tx/abc`, `?tx=${X}`), at(`${M}/tx/abc`, '?block=5'), at(M, '?tx=&block=5')].map(namedIn), [block(5), block(5), tx, block(5), block(5)], 'a malformed one counts as not there: the next one that is well-formed is opened');
  same(['', 'x', '-1', '1.5', '1e3', ' 5', '123456789', '0x10'].map((b) => namedIn(at(M, `?block=${encodeURIComponent(b)}`))), Array(8).fill(null), 'and what is no height names nothing');
  same([namedIn(at(M, '?block=0')), namedIn(at('/learn', `?tx=${X}`))], [block(0), tx], 'block 0 is a block; which page the address is of is not for this to say');
  const from = at(`${M}/tx/${X}`, `?v=a%20b&mm=1&block=7&tx=${X}&tier=high&empty=&bare`, '#main');
  same([addressOf(from, 12), addressOf(from, null), addressOf(at(M, '?mm=1'), 0), addressOf(at(M), null), addressOf(at(M, '?block=5'), null)], [`${M}?v=a%20b&mm=1&tier=high&empty=&bare&block=12#main`, `${M}?v=a%20b&mm=1&tier=high&empty=&bare#main`, `${M}?mm=1&block=0`, M, M], 'the new one has the block, or nothing; every other key stays as it was written, in its order, and so does what stands after the `#`');
  R.ok(![addressOf(from, 12), addressOf(from, null)].some((a) => a.includes(X)), 'and no id is in it any more, neither as a key nor in the path');

  const other = { kind: 'tx', id: id(5) }, next = { kind: 'next', n: 1 };
  same([[null, null], [null, tx], [block(5), block(5)], [block(5), block(6)], [tx, tx], [tx, other], [tx, block(5)], [block(5), next]].map(([named, open]) => isNamed(named, open)), [false, false, true, false, true, false, false, false], 'whether what is open is what it names');
  const steps = (marked) => [[null, null], [null, tx], [null, next], [null, block(5)], [block(5), block(5)], [block(5), block(6)], [block(5), null], [block(5), tx], [block(5), next], [tx, tx], [tx, null], [tx, other], [tx, block(5)]].map(([named, open]) => stepsTo(named, marked, open).join(' and '));
  same(steps(false), ['', '', '', 'add', '', 'set', 'clear', 'clear', 'clear', '', 'clear', 'clear', 'clear and add'], 'an entry that came with the page: a block that is opened gets one of its own, unless one is named already; what is open no more is taken out of it');
  same(steps(true), ['', '', '', 'add', '', 'set', 'back', 'back', 'back', '', 'back', 'back', 'clear and add'], 'an entry that the page added for a block: from block to block it changes, and when nothing in it is open any more the page goes back over it');
  same([tx, other].map((named) => stepsTo(named, false, { ...block(5), hash: X }).join(' and ')), ['set', 'clear and add'], 'an id in it that turned out to be the hash of a block is replaced by its height, in the same entry');
}

process.exit(R.finish());
