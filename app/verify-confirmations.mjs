// verify-confirmations.mjs — every count of confirmations is the same count, and it is
// taken from the block list.
//
// It runs the code that ships:
//   · data/map.ts              mapBlocks → Block.conf, BLOCKS_CAP
//   · moneromempool/track.ts   confirmationsOf: the lane, a transaction, a block
//   · moneromempool/model.ts   buildPage → the slabs of the chain
// and lets the chain grow block by block, past the end of the list. The heights asked
// about are of blocks that the first list holds and of blocks that are still to come.
//
// monerod's get_info.height is the LENGTH of the chain: the newest block's height + 1.
// The bug this gate was written for (v5.0.6) counted from that and was one too high, so
// the feed's `height` here is one more than the newest block, as it is in production.
//
// Until MM-6b it ran the old mempool view's own function on heights pinned to made-up ids.
//
// Run: node verify-confirmations.mjs   (Node ≥22.18 strips the types)

import { mapBlocks, BLOCKS_CAP } from './src/data/map.ts';
import { CONF_UNLOCK } from './src/mempool/conf.ts';
import { confirmationsOf } from './src/moneromempool/track.ts';
import { buildPage, RIBBON_MINED } from './src/moneromempool/model.ts';

const H0 = 3_676_070;
const TICKS = BLOCKS_CAP + 6;   // enough new blocks to push the first ones off the list
const COUNTS = [4, 17, 22, 39, 103, 7, 9, 47, 6, 140, 12, 18, 24, 11];

let hashCounter = 1;
const hex = () => (hashCounter++ * 0x9e3779b1 >>> 0).toString(16).padStart(8, '0').repeat(8).slice(0, 64);

// Raw block list (newest first), shaped like the /api/xmr/blocks JSON map.ts consumes.
let raw = Array.from({ length: 14 }, (_, i) => ({
  height: H0 - i, hash: hex(), tx_count: COUNTS[i % COUNTS.length],
  block_weight: 9000 + i * 1400, reward: 0.6e12, difficulty: 7.7e11, timestamp: 0, pool_name: 'P2Pool',
}));

const deriveData = (rawArr) => {
  const { blocks } = mapBlocks(rawArr, { height: rawArr[0].height, blocks: [] });
  return { height: blocks[0].height + 1, blocks };
};

/** The page's own chain for this block list: height → its slab. */
const slabsOf = (d) => new Map(buildPage({
  now: 1_800_000_000, blocks: d.blocks, difficulty: 7.7e11, target: 120, weightLimit: 600_000, weightMedian: 300_000,
  queue: { last: null, outcome: null }, record: null, fees: null, sessionAudits: new Map(), agg: 'median',
  blocksStaleAt: null, networkStaleAt: null, unlock: CONF_UNLOCK,
}).ribbon.filter((x) => x.kind === 'mined').map((x) => [x.height, x]));

let data = deriveData(raw);

// Fourteen heights of the first list, and ten of blocks that come later.
const heights = Array.from({ length: 24 }, (_, i) => (i < 14 ? H0 - i : H0 + (i - 13) * 3));
const seen = new Map();

let fail = false;
const ok = (cond, msg) => { console.log((cond ? '✅ PASS' : '❌ FAIL') + ' — ' + msg); if (!cond) fail = true; };

console.log(`\nNewest block #${data.blocks[0].height}. ${heights.filter((h) => h <= H0).length}/${heights.length} heights are mined, the rest come later.\n`);

for (let tick = 0; tick <= TICKS; tick++) {
  const newest = data.blocks[0].height;
  const slabs = slabsOf(data);
  ok(slabs.size === Math.min(RIBBON_MINED, data.blocks.length), `the chain shows ${slabs.size} mined blocks @#${newest}`);
  for (const h of heights) {
    const conf = confirmationsOf(h, newest);
    if (h > newest) {
      ok(conf === null && !slabs.has(h), `#${h} is not mined yet → no count @#${newest}`);
      continue;
    }
    // (a) the lane and the inspector against the slab of the chain.
    const slab = slabs.get(h);
    if (slab) ok(slab.conf === conf && slab.unlocked === conf >= CONF_UNLOCK, `#${h} inspector===chain (${conf}, ${slab.unlocked ? 'unlocked' : 'locked'}) @#${newest}`);

    // (b) the count itself.
    ok(conf === newest - h + 1, `#${h} confirmationsOf===newest − height + 1 (${conf}) @#${newest}`);

    // (c) the block's OWN label in the site's feed (map.ts).
    const blk = data.blocks.find((b) => b.height === h);
    if (blk) ok(blk.conf === conf, `#${h} feed label(${blk.conf})===conf(${conf}) @#${newest}`);

    // (d) one more with each new block, from 1 when its own comes.
    const before = seen.has(h) ? seen.get(h) : tick === 0 ? conf - 1 : 0;
    ok(conf - before === 1, `#${h} conf +1 per block (${before}→${conf})`);
    seen.set(h, conf);

    // (e) counted from the newest block, NOT from get_info.height, which gives one more.
    ok(confirmationsOf(h, data.height) === conf + 1, `#${h} conf(${conf}) counts from newest block, not get_info (${confirmationsOf(h, data.height)})`);
  }

  // One more block; map.ts derives every label anew.
  raw = [{ height: newest + 1, hash: hex(), tx_count: 1 + (tick % 30), block_weight: 9000, reward: 0.6e12, difficulty: 7.7e11, timestamp: 0, pool_name: 'P2Pool' }, ...raw];
  data = deriveData(raw);
}

// The window itself: data/map.ts keeps the newest BLOCKS_CAP headers, which the
// scrolled-off case below, the /live/network bands (whose ±1σ sentence names
// "100") and the network diff buffer all read.
ok(BLOCKS_CAP === 100, `data/map.ts keeps the newest BLOCKS_CAP = 100 block headers (found ${BLOCKS_CAP})`);

// A block that has left the list still has its count.
const newest = data.blocks[0].height, off = heights.find((h) => newest - h >= BLOCKS_CAP);
ok(off !== undefined && confirmationsOf(off, newest) >= CONF_UNLOCK && !data.blocks.some((b) => b.height === off),
  `scrolled-off #${off} → live ${confirmationsOf(off, newest)} conf, gone from the list`);

console.log('\n' + (fail ? '❌ CONFIRMATION INVARIANT FAILED' : '✅ ALL CONFIRMATION ASSERTIONS PASSED'));
process.exit(fail ? 1 : 0);
