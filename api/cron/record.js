/**
 * api/cron/record.js — `/api/cron/record`, the sole writer of the pool,
 * chain and block history the V7 visuals read: one pool sample a minute, one
 * chain sample an hour, one long-term chain point a day, a few seed headers an
 * hour until the chain's whole history is covered at 15,000-block spacing, and
 * one row per mined block with one row per UTC day built from those rows.
 *
 * Scheduled sampler guarded by `CRON_SECRET` (fail-closed). It calls the node
 * cascade that `api/xmr.js` already owns (`readPool` + `shapeMempool`,
 * `getVerifiedTipInfo`, `rpc`) and writes five versioned blobs to the store;
 * `api/feeds.js` (`?src=poolrecord`, `?src=chainrecord`, `?src=blockrecord`)
 * serves them with ZERO node calls and zero GitHub calls. This job makes no
 * GitHub call at all.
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
 * authoritative and `meta` is corrected from it.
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
 * recorded, the NEWEST `BLOCKS_PER_RUN` of them, oldest first; an older part of
 * a longer gap is absent — never invented, never back-filled. `last` is the
 * newest row in the blocks blob (authoritative) and falls back to
 * `meta.lastBlock` (a hint) only when the blob's newest row is unusable. A
 * minute with no new block reads nothing and writes nothing extra. Each height
 * is one `get_block` by height raced against the run's deadline; the first one
 * that fails ends the part and later heights wait for the next run. Write
 * order: days blob (only when a UTC date has finished), blocks blob, then the
 * 10-minute and chain blobs as before, then the 1-minute blob. `meta.lastBlock`
 * advances only to the last height whose row was written, and only in the
 * 1-minute blob that is written last. An unreadable or wrong-shape blocks or
 * days blob is never overwritten: that part reports `failed` and the run
 * answers 500, while the pool minute is still written.
 *
 * The two guards. The verified tip comes from a node, so the record does not
 * follow it blindly. A stored record more than `BLOCK_AHEAD_MAX` (30) blocks
 * ABOVE the tip (judged on the blob's newest valid row ONLY: a `meta.lastBlock`
 * ahead of the tip with no usable row is a first run, which is the reset
 * below), or a tip more than `BLOCK_AHEAD_MAX` plus one block per
 * `BLOCK_RATE_S` (30 s) elapsed since the newest stored row was seen ABOVE
 * that row, answers `failed`: 500 with `error: "block tip refused"` (unless a
 * coarse or chain part also failed, which keeps `store read failed`), so the
 * alarm is loud; no `get_block`; nothing written for blocks or days. A
 * `meta.lastBlock` ahead of the tip is never trusted for a skip: the blob
 * decides. Operator reset: delete `xmri:record:blocks:v1`; the next run records
 * only the newest block. Reset only once the verified tip is honest again: a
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
 *     hydration batches; cascade fallbacks only on failure.
 *   per hour, chain part: 1 get_block_headers_range (~30 blocks) + <= 8
 *     get_block_header_by_height (seed, until complete; afterwards ~1 per ~21
 *     days as the chain passes the next multiple of 15000).
 *   per hour total ~= 60 x 6 + 1 + 8 = 369 (+ hydration batches).
 *   block part: 1 `get_block` per recorded block, and none on a minute with no
 *     new block -> ~720 a day at the 2-minute target (<= BLOCKS_PER_RUN = 3 a
 *     run). The pool read is the SAME read as before (`readPool` once, then
 *     `shapeMempool`): the block record adds no pool call.
 *   GitHub: ZERO calls from this job. The GitHub budget stays <= 28 of 60 per
 *   hour (releases <= 24 + codebase <= 4); X is untouched.
 * Store commands (Upstash REST: GET and SET only, no lists, no expiry, no SDK):
 *   per minute 1 GET + 1 SET = 2 -> 2,880/day
 *   10-minute blob: + 1 GET + 1 SET every 10 minutes -> 288/day
 *   chain blob, hourly: + 1 GET + 1 SET -> 48/day
 *   blocks blob: a run with >= 1 new block adds 1 GET + 1 SET of the blocks
 *     blob (~720 runs a day) -> ~1,440/day = ~43,200 per 30 days; a minute
 *     with no new block adds none
 *   days blob: a UTC date change adds 1 GET + 1 SET -> 2/day
 *   total ~= 3,216 + 1,442 = ~4,658/day ~= 139,700 per 30 days.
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
 * the platform limit.
 *
 * Nothing in a response or a log line carries a hostname, a transaction id, an
 * upstream body, a store `detail` string or an exception message: status words
 * are fixed vocabularies and the one log line is counts and milliseconds.
 *
 * CommonJS, matching `api/cron/releases.js`, `api/cron/x.js` and
 * `api/cron/codebase.js`.
 */

const { storeRead, storeWrite } = require('../_releases-core.js');
const { readPool, shapeMempool, getVerifiedTipInfo, rpc } = require('../xmr.js');
const { projectQueue } = require('../_queue.js');
const {
  POOL_1M_KEY,
  POOL_10M_KEY,
  CHAIN_KEY,
  BLOCKS_KEY,
  BLOCKDAYS_KEY,
  POOL_1M_MAX,
  POOL_10M_MAX,
  CHAIN_HOURLY_MAX,
  CHAIN_DAILY_MAX,
  BLOCKS_MAX,
  BLOCKDAYS_MAX,
  BLOCKS_PER_RUN,
  SEED_STEP,
  isFiniteNum,
  isCount,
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
  appendDays,
} = require('../_record-core.js');

const CHAIN_START_BUDGET_MS = 40_000; // chain part starts only while elapsed < this
const CHAIN_DEADLINE_MS = 44_000; // every chain node call is raced against this; losing the race = a failure
const BLOCK_AHEAD_MAX = 30; // blocks the stored record may sit above the verified tip (reorg, lagging node)
const BLOCK_RATE_S = 30; // the fastest plausible sustained block rate: one per 30 s (4x the 120 s target)

function sendJson(res, status, payload) {
  res.statusCode = status;
  return res.end(JSON.stringify(payload));
}

/** A store read that gave us something we can build on: a stored value or a clean "absent". */
function readUsable(r) {
  return !!r && (r.state === 'live' || r.state === 'empty');
}

/** `meta` is a hint: keep each time only when it is a finite number, and
 *  `lastBlock` only when it is a block height (a non-negative integer). A blob
 *  written before the block record has no `lastBlock`: that reads as null. */
function normMeta(meta) {
  const m = meta != null && typeof meta === 'object' ? meta : {};
  return {
    last10m: isFiniteNum(m.last10m) ? m.last10m : null,
    lastChain: isFiniteNum(m.lastChain) ? m.lastChain : null,
    lastBlock: isCount(m.lastBlock) ? m.lastBlock : null,
  };
}

/** Run `fn` so a synchronous throw and a rejection both become one rejected promise. */
async function call(fn) {
  return fn();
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
    async function race(thunk) {
      let timer = null;
      const deadline = new Promise((resolve) => {
        const left = Math.max(0, CHAIN_DEADLINE_MS - (clock() - startMs));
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
    let auditCount = 0;
    let tipRefused = false; // a block-part guard tripped: the verified tip and the stored record disagree
    let seedAdded = 0;
    let dirty1m = false;
    let writeFailed = false;
    let info = null;
    let infoFetched = false;
    let sample = null;
    let poolRan = false;
    let read = null;

    /* ── pool part ── */
    if (poolDue(blob1m, nowS)) {
      const [m, i] = await Promise.allSettled([call(readPoolFn), call(tipInfo)]);
      read = m.status === 'fulfilled' ? m.value : null;
      info = i.status === 'fulfilled' ? i.value : null;
      infoFetched = true;
      poolRan = true;

      /* ONE pool read, two shapes: the histogram sample here, the queue
         snapshot below. A shaping failure is a minute the node could not list. */
      let mv = null;
      if (read) {
        try {
          mv = shapeFn(read);
        } catch (_) {
          mv = null;
        }
      }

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
              if (last !== null && last - top > BLOCK_AHEAD_MAX) {
                blocks = 'failed'; // the stored record is above the verified chain: no get_block, nothing written
                tipRefused = true;
              } else if (
                lastRow !== null &&
                top - last > BLOCK_AHEAD_MAX + Math.ceil(Math.max(0, nowS - lastRow[2]) / BLOCK_RATE_S)
              ) {
                blocks = 'failed'; // more new blocks than could exist since the newest stored row was seen: no get_block, nothing written
                tipRefused = true;
              } else {
                const heights = [];
                if (last === null) {
                  heights.push(top);
                } else {
                  for (let h = Math.max(last + 1, top - BLOCKS_PER_RUN + 1); h <= top; h++) heights.push(h);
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
                    const f = blockFacts(await race(() => rpcFn('get_block', { height: h })), h);
                    if (f === null) break;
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
      `[record] pool=${pool} coarse=${coarse} chain=${chain} seed=${seedAdded} ms=${clock() - startMs} blocks=${blocks} audit=${auditCount}`,
    );

    const failed = writeFailed || coarse === 'failed' || chain === 'failed' || blocks === 'failed';
    if (!failed) {
      return sendJson(res, 200, {
        ok: true,
        pool,
        coarse,
        chain,
        seed: seedAdded,
        blocks,
        audit: auditCount,
      });
    }
    return sendJson(res, 500, {
      ok: false,
      error: writeFailed
        ? 'store write failed'
        : tipRefused && coarse !== 'failed' && chain !== 'failed'
          ? 'block tip refused'
          : 'store read failed',
      pool,
      coarse,
      chain,
      seed: seedAdded,
      blocks,
      audit: auditCount,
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
