/**
 * api/cron/poolclaims.js — `/api/cron/poolclaims`: who says they mined a block, and is a block
 * that looks like P2Pool's really P2Pool's (XMRIRISH-20261222-33).
 *
 * The recorder (`api/cron/record.js`) names a pool where the block itself proves it. This job
 * adds a name for the rest: from the block lists that five pools publish, as a CLAIM, and for
 * P2Pool as a PROOF. It is the only reader of those lists and of P2Pool's observers, and the
 * only writer of one blob, `xmri:record:blockclaims:v1`. It reads the recorder's attribution
 * rows, whose heights are its window (240 blocks, about 8 hours), and changes nothing of the
 * recorder's. What a row says and which evidence wins is decided in `api/_claims-core.js`, the
 * addresses are in `api/_pool-lists.js`, and `api/feeds.js?src=blockattr` serves the result
 * under `claims`.
 *
 * ── ONE RUN ───────────────────────────────────────────────────────────────
 *  1. Two store reads: the attribution rows and its own blob. If one cannot be read, or has
 *     the wrong shape, the run ends there with a 500: nothing is asked, nothing overwritten.
 *  2. One `get_block_headers_range`: every block since the first one whose hash it does not
 *     have, and the ten below that again; with nothing missing, the newest ten. A height whose
 *     hash changed starts over.
 *  3. The five lists, beside step 2.
 *  4. Only while a block of P2Pool's form has no proof: the three observers, also beside step
 *     2, and then one `get_block` for each such block that an observer lists, ten a run at
 *     most. Each run starts ten blocks further on, whatever the observers list. Entries that
 *     never fit can then delay one that does, but not keep it out, as long as the node
 *     answers ten questions in a run.
 *  5. One store write, and only when a row or a source changed.
 *
 * ── WHAT PROVES A P2POOL BLOCK ────────────────────────────────────────────
 * An observer publishes, for each block of its side chain, the block's hash, the private key
 * of its coinbase transaction and the root of the side chain's state. All three must fit the
 * block the node has at that height: the hash is its hash, the key times G is the public key
 * in its coinbase, and its merge-mining tag ends in the root. The key cannot be worked out from
 * the block, so an observer cannot make one up: it comes from the side chain that built the
 * block. Hash and root are on the block for all to read; it is the key that proves. The form
 * alone proves nothing.
 *
 * ── THE KEYS ARE PRIVATE KEYS (ledger I-01) ───────────────────────────────
 * They are held in memory for the length of one run. `_bounded.js` reads the answer they come
 * in and `_viewkey.js` does the arithmetic; neither keeps or logs any of it. They reach no
 * store, answer, log line or error text. That is why no failure below is ever described: a
 * JSON parse error quotes the text it failed on.
 *
 * ── WHEN SOMETHING FAILS ──────────────────────────────────────────────────
 * A list that is slow, too long, broken, moved or gone costs its own new names and nothing
 * else: names it gave before stay, and the feed shows it with `ok: false`. The job answers 200
 * when at least one source answered and names those that did not, 500 when none did. Without
 * a node there are no hashes for new blocks; they get their rows on a later run. When the
 * chain replaces more than ten blocks at once, those further down keep their old rows.
 *
 * ── WHAT IT COSTS ─────────────────────────────────────────────────────────
 * At `3,8,13,…,58 * * * *`, the minutes on which no other job but the recorder starts: 8,928
 * runs in a 31-day month, each with two store reads and at most one write (26,784 commands)
 * and about 40 KB of store traffic (under 0.4 GB). One node call, and one more for each block
 * to prove. One request to each list; one to each observer while there is something to prove.
 * An answer may take 8 s and hold 256 KB. After 19 s no question is started and none is waited
 * for, which leaves a slow store its 8 s for the write inside the function's 30. (The shared
 * node caller may still try another node then, within its own 12 s; that answer is dropped.)
 *
 * Guarded by `CRON_SECRET` (fail-closed) before any read. CommonJS, like the other jobs.
 */
'use strict';

const { storeRead, storeWrite } = require('../_releases-core.js');
const { boundedJson } = require('../_bounded.js');
const { rpc } = require('../xmr.js');
const {
  BLOCKATTR_KEY,
  RESTRICTED_HEADER_SPAN,
  isCount,
  attrRowValid,
  validAttr,
  newAttr,
} = require('../_record-core.js');
const { L, parseExtra, isP2PoolShape, scalarFromBytesLE, scalarMultBase, encodePoint } = require('../_viewkey.js');
const { POOL_LISTS, P2POOL_OBSERVERS } = require('../_pool-lists.js');
const {
  BLOCKCLAIMS_KEY,
  isHex64,
  isListHeight,
  hash16Of,
  listedBlocks,
  validClaims,
  newClaims,
  byHeight,
  claimRows,
  needsProof,
  provenRow,
  nextSources,
  claimsChanged,
} = require('../_claims-core.js');

const SOURCE_ANSWER_MS = 8000; // a list's or an observer's time, body included
const POOL_LIST_MAX_BYTES = 256 * 1024; // the longest answer measured was 14 KB
const WORK_END_MS = 19_000; // no question is started or waited for after this
const RECHECK_BLOCKS = 10; // the newest known blocks, whose hash is asked again on every run
const PROOFS_PER_RUN = 10;
const RUN_EVERY_S = 300; // the schedule in vercel.json

function sendJson(res, status, payload) {
  res.statusCode = status;
  return res.end(JSON.stringify(payload));
}

/** What `ask(signal)` gives, or null when it fails or takes longer than `ms`. The reason is dropped (see THE KEYS). */
async function within(ms, ask) {
  const ac = new AbortController();
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => {
      resolve(null);
      ac.abort();
    }, Math.max(0, ms));
  });
  try {
    return await Promise.race([ask(ac.signal), late]);
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** What `parse` makes of the JSON at `address`, or null. */
function readSource(address, parse) {
  return within(SOURCE_ANSWER_MS, async (signal) => {
    const r = await fetch(address, { headers: { 'User-Agent': 'xmr.irish' }, redirect: 'error', signal });
    if (!r.ok) {
      await r.body?.cancel();
      return null;
    }
    return parse(await boundedJson(r, { maxBytes: POOL_LIST_MAX_BYTES, signal }));
  });
}

/** `hash16 → { id, key, root }`: what an observer publishes for each block. HOLDS PRIVATE KEYS. */
function publishedProofs(json) {
  const out = new Map();
  for (const e of Array.isArray(json) ? json : []) {
    const b = e?.main_block;
    if (!isListHeight(b?.height) || ![b.id, b.coinbase_private_key, b.root_hash].every(isHex64)) continue;
    out.set(hash16Of(b.id), {
      id: b.id.toLowerCase(),
      key: b.coinbase_private_key.toLowerCase(),
      root: b.root_hash.toLowerCase(),
    });
  }
  return out;
}

/** True when `published` is the hash, the key and the root of exactly this block (`get_block`'s answer). */
function provesP2Pool(block, published) {
  try {
    if (block.block_header.hash !== published.id) return false;
    const minerTx = JSON.parse(block.json).miner_tx;
    if (!isP2PoolShape(minerTx)) return false;

    /* The form is exactly `01 R(32) · 02 n nonce(n) · 03 len … root(32)`. */
    const extra = Buffer.from(minerTx.extra);
    const { txPub, nonce } = parseExtra(extra);
    if (extra[36 + nonce] < 32 || extra.subarray(-32).toString('hex') !== published.root) return false;

    /* A Monero key is a number below the group's order, and never zero. */
    const bytes = Buffer.from(published.key, 'hex');
    const key = scalarFromBytesLE(bytes);
    if (key === 0n || BigInt(`0x${Buffer.from(bytes).reverse().toString('hex')}`) >= L) return false;
    return Buffer.from(encodePoint(scalarMultBase(key))).equals(Buffer.from(txPub));
  } catch (_) {
    return false;
  }
}

async function runCronPoolClaims(req, res, { nowMs = Date.now(), clock = Date.now, rpc: askNode = rpc } = {}) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const secret = process.env.CRON_SECRET;
  const auth = req?.headers?.authorization || '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return sendJson(res, 401, {
      ok: false,
      error: secret ? 'unauthorized' : 'CRON_SECRET is not set on this deployment',
    });
  }

  const startMs = clock();
  const left = () => WORK_END_MS - (clock() - startMs);
  try {
    const nowS = Math.floor(nowMs / 1000);

    /* 1 · the window and what is known */
    const [readA, readC] = await Promise.all([storeRead(BLOCKATTR_KEY), storeRead(BLOCKCLAIMS_KEY)]);
    if (![readA, readC].every((r) => r.state === 'live' || r.state === 'empty')) {
      return sendJson(res, 500, { ok: false, error: 'store read failed' });
    }
    const attrBlob = readA.state === 'live' ? readA.value : newAttr();
    const blob = readC.state === 'live' ? readC.value : newClaims();
    if (!validAttr(attrBlob) || !validClaims(blob)) {
      return sendJson(res, 500, { ok: false, error: 'store shape invalid' });
    }
    const attr = attrBlob.rows.filter(attrRowValid);
    if (attr.length === 0) return sendJson(res, 200, { ok: true, skipped: 'no attribution rows' });
    const known = byHeight(blob.rows);

    /* 2, 3 and 4 · the hashes, the lists and, while there is something to prove, the observers */
    const heights = attr.map((a) => a[0]); // ascending: the recorder only appends
    const newest = heights[heights.length - 1];
    const missing = heights.findIndex((h) => !known.has(h));
    const from = Math.max(0, (missing < 0 ? heights.length : missing) - RECHECK_BLOCKS);
    const range = { start_height: Math.max(heights[from], newest - RESTRICTED_HEADER_SPAN + 1), end_height: newest };
    const observers = attr.some((a) => needsProof(a, known.get(a[0]))) ? P2POOL_OBSERVERS : [];
    const [headers, lists, published] = await Promise.all([
      within(left(), (signal) => askNode('get_block_headers_range', range, { signal })),
      Promise.all(
        POOL_LISTS.map(async (l) => ({
          id: l.id,
          blocks: (await readSource(l.address, (json) => listedBlocks(l.format, json))) ?? new Set(),
        })),
      ),
      Promise.all(
        observers.map(async (o) => ({
          id: o.id,
          blocks: (await readSource(o.address, publishedProofs)) ?? new Map(),
        })),
      ),
    ]);

    /* A node can change only what it was asked about: one wrong answer must not cost every claim. */
    const hashes = new Map();
    for (const h of Array.isArray(headers?.headers) ? headers.headers : []) {
      if (isCount(h?.height) && h.height >= range.start_height && isHex64(h.hash)) hashes.set(h.height, hash16Of(h.hash));
    }
    const rows = claimRows(attr, known, hashes, lists, nowS);

    /* 4 · the proofs. `first` moves on by ten each run and does not depend on any answer. */
    const attrAt = new Map(attr.map((a) => [a[0], a]));
    const waiting = rows.flatMap((row, i) => (needsProof(attrAt.get(row[0]), row) ? [i] : []));
    const first = Math.floor(nowS / RUN_EVERY_S) * PROOFS_PER_RUN;
    let toProve = PROOFS_PER_RUN;
    for (let n = 0; n < waiting.length && toProve > 0 && left() > 0; n++) {
      const i = waiting[(first + n) % waiting.length];
      const [height, hash16] = rows[i];
      const offered = published.map((o) => o.blocks.get(hash16)).filter(Boolean);
      if (offered.length === 0) continue;
      toProve -= 1;
      const block = await within(left(), (signal) => askNode('get_block', { height }, { signal }));
      if (offered.some((p) => provesP2Pool(block, p))) rows[i] = provenRow(rows[i], nowS);
    }

    /* 5 · the write */
    const listed = new Map([...lists, ...published].map((s) => [s.id, s.blocks.size]));
    const sources = nextSources(blob.sources, listed, nowS);
    const written = claimsChanged(blob, rows, sources);
    const stored =
      !written ||
      (await storeWrite({ v: 1, updatedAt: new Date(nowMs).toISOString(), rows, sources }, BLOCKCLAIMS_KEY)).ok;

    const failed = [...listed].filter(([, n]) => n === 0).map(([id]) => id);
    const report = {
      blocks: rows.length,
      named: rows.filter((r) => r[2] !== null).length,
      hashes: hashes.size,
      asked: listed.size,
      failed,
      written: written && stored,
    };
    console.log(
      `[poolclaims] blocks=${report.blocks} named=${report.named} hashes=${report.hashes} asked=${report.asked} failed=${failed.join(',') || 'none'} written=${report.written} ms=${clock() - startMs}`,
    );
    if (!stored) return sendJson(res, 500, { ok: false, error: 'store write failed', ...report });
    if (failed.length === listed.size) return sendJson(res, 500, { ok: false, error: 'no source answered', ...report });
    return sendJson(res, 200, { ok: true, ...report });
  } catch (_) {
    return sendJson(res, 500, { ok: false, error: 'poolclaims failed' });
  }
}

const handler = (req, res) => runCronPoolClaims(req, res);
handler.runCronPoolClaims = runCronPoolClaims;

module.exports = handler;
