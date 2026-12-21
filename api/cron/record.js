/**
 * api/cron/record.js — `/api/cron/record`, the sole writer of the pool and
 * chain history the V7 visuals read: one pool sample a minute, one chain
 * sample an hour, one long-term chain point a day, and a few seed headers an
 * hour until the chain's whole history is covered at 15,000-block spacing.
 *
 * Scheduled sampler guarded by `CRON_SECRET` (fail-closed). It calls the node
 * cascade that `api/xmr.js` already owns (`handleMempool`, `getVerifiedTipInfo`,
 * `rpc`) and writes three versioned blobs to the store; `api/feeds.js`
 * (`?src=poolrecord`, `?src=chainrecord`) serves them with ZERO node calls and
 * zero GitHub calls. This job makes no GitHub call at all.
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
 *   per minute, pool part: handleMempool = get_info + get_transaction_pool_stats
 *     + get_fee_estimate + the pool list (1 `/get_transaction_pool` on an
 *     unrestricted node; on a restricted node `/get_transaction_pool_hashes` +
 *     ceil(txs/100) batched `/get_transactions`) -> >= 4; getVerifiedTipInfo =
 *     2 get_info (primary + cross-check). ~= 6 per minute plus restricted
 *     hydration batches; cascade fallbacks only on failure.
 *   per hour, chain part: 1 get_block_headers_range (~30 blocks) + <= 8
 *     get_block_header_by_height (seed, until complete; afterwards ~1 per ~21
 *     days as the chain passes the next multiple of 15000).
 *   per hour total ~= 60 x 6 + 1 + 8 = 369 (+ hydration batches).
 *   GitHub: ZERO calls from this job. The GitHub budget stays <= 28 of 60 per
 *   hour (releases <= 24 + codebase <= 4); X is untouched.
 * Store commands (Upstash REST: GET and SET only, no lists, no expiry, no SDK):
 *   per minute 1 GET + 1 SET = 2 -> 2,880/day
 *   10-minute blob: + 1 GET + 1 SET every 10 minutes -> 288/day
 *   chain blob, hourly: + 1 GET + 1 SET -> 48/day
 *   total ~= 3,216/day ~= 96,480 per 30 days.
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
const { handleMempool, getVerifiedTipInfo, rpc } = require('../xmr.js');
const {
  POOL_1M_KEY,
  POOL_10M_KEY,
  CHAIN_KEY,
  POOL_1M_MAX,
  POOL_10M_MAX,
  CHAIN_HOURLY_MAX,
  CHAIN_DAILY_MAX,
  SEED_STEP,
  isFiniteNum,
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
} = require('../_record-core.js');

const CHAIN_START_BUDGET_MS = 40_000; // chain part starts only while elapsed < this
const CHAIN_DEADLINE_MS = 44_000; // every chain node call is raced against this; losing the race = a failure

function sendJson(res, status, payload) {
  res.statusCode = status;
  return res.end(JSON.stringify(payload));
}

/** A store read that gave us something we can build on: a stored value or a clean "absent". */
function readUsable(r) {
  return !!r && (r.state === 'live' || r.state === 'empty');
}

/** `meta` is a hint: keep each time only when it is a finite number. */
function normMeta(meta) {
  const m = meta != null && typeof meta === 'object' ? meta : {};
  return {
    last10m: isFiniteNum(m.last10m) ? m.last10m : null,
    lastChain: isFiniteNum(m.lastChain) ? m.lastChain : null,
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
    mempool = () => handleMempool(),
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
      };
    }
    const meta = normMeta(blob1m.meta);

    let pool = 'recent';
    let coarse = 'notdue';
    let chain = 'notdue';
    let seedAdded = 0;
    let dirty1m = false;
    let writeFailed = false;
    let info = null;
    let infoFetched = false;
    let sample = null;

    /* ── pool part ── */
    if (poolDue(blob1m, nowS)) {
      const [m, i] = await Promise.allSettled([call(mempool), call(tipInfo)]);
      const mv = m.status === 'fulfilled' ? m.value : null;
      info = i.status === 'fulfilled' ? i.value : null;
      infoFetched = true;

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
      `[record] pool=${pool} coarse=${coarse} chain=${chain} seed=${seedAdded} ms=${clock() - startMs}`,
    );

    const failed = writeFailed || coarse === 'failed' || chain === 'failed';
    if (!failed) {
      return sendJson(res, 200, { ok: true, pool, coarse, chain, seed: seedAdded });
    }
    return sendJson(res, 500, {
      ok: false,
      error: writeFailed ? 'store write failed' : 'store read failed',
      pool,
      coarse,
      chain,
      seed: seedAdded,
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
