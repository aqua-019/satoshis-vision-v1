/* ═══════════════════════════════════════════════════════════════
   api/xmr.js — Vercel serverless relay bridge
   Implements the full /api/xmr/* REST surface that xmr-relay-ws.js
   expects, calling monerod directly via the existing cascade pattern.
   This is the no-VPS fallback — all REST data works, WebSocket push
   requires relay.xmr.irish once it is deployed.

   Looking one thing up (XMRIRISH-20261223-34), and what it asks of a node:
     block/<height or hash>, and its /txs   1 get_block
     block/<height or hash>/weights         what every transaction of one of the
                                            newest 720 blocks weighs (an older one
                                            is 404): 2 get_info, 1 get_block and 1
                                            get_transactions for every 100 of them,
                                            together 9.6 to 9.9 bytes for each byte
                                            they have. `locks` is which of them have an
                                            `unlock_time`, null when one cannot be read
     tx/<id>                                1 get_transactions. `coinbase_outputs`
                                            is what a miner's transaction pays, one
                                            by one. `unlock_time` is null when it
                                            cannot be read, and past 2^53 it is the
                                            nearest number that JavaScript can hold
     decoys/<id>                            1 get_transactions, 1 get_outs, 2 get_info
   Otherwise 404 is a node's word: it does not have it, or it sends another one than the one
   asked for. When none answers it is 503, never cached. A node that gives no answer is followed
   by the next, so what nobody answers reaches all of them. A ring is 503 too when an amount in it
   cannot be told, or when a member would not be older than the transaction.

   Asked again (XMRIRISH-20261224-41): the six addresses that show the pool share one reading of it
   for 3 seconds (sharedPool). What is said of the chain under a fixed address is held for as long
   as its `s-maxage` (HELD, api/_held.js). Both go out with what is left of that time. All else is
   asked for each time.
   And between two whole readings of the pool, at most 5 minutes apart, the shared one asks only for
   the ids and for the transactions it does not have yet (XMRIRISH-20261224-45, readNewOnly).

   One answer has one address (XMRIRISH-20261223-38, api/_query.js): /api/xmr/<path> as it is
   written here, then its parameters, each once, in their order and as they are printed:
     blocks                                 ?limit=1..100
     block/<height or hash>/txs             ?page=0.. &limit=1..100
     network/hashrate, network/difficulty   ?range=1h|6h|12h|1d
   A height is written as it is printed. A hash may have capitals, but not before /weights, which
   is kept for a day. Any other way to write an address is 400 `unknown address`, never cached,
   and no node is asked.
   ═══════════════════════════════════════════════════════════════ */

const { nodesFor, markNodeDown, markNodeUntrusted, markNodeUp, isNodeCold, REFERENCE_MAINNET } = require('./_nodes.js');
const { MAX_UPSTREAM_BYTES, MAX_TX_LIST_BYTES, boundedJson } = require('./_bounded.js');
const { hasUnknownKey, UNKNOWN_ADDRESS, typedAddress, plainValues, whole, oneOf } = require('./_query.js');
const { heldAnswers, onceAtATime, secondsLeft, withLeft } = require('./_held.js');
const queueModel = require('./_queue.js');
const { isCount, decodedTx } = require('./_record-core.js');
const { weightOf, lockOf, txWeightFacts, weightBatch, weighBlock } = require('./_weights.js');

/* What a sub-path takes, in the order of the address, and what it is when it was left out. Most
   take nothing: the queue model has no parameter (D5), and a seat's txid is a path segment. */
function paramsOf(sub) {
  if (sub === 'blocks') return { limit: whole(1, 100, 22) };
  if (sub.startsWith('block/') && sub.endsWith('/txs')) return { page: whole(0, Number.MAX_SAFE_INTEGER, 0), limit: whole(1, 100, 25) };
  if (sub === 'network/hashrate' || sub === 'network/difficulty') return { range: oneOf(Object.keys(HISTORY_RANGES), null) };
  return {};
}

/* Whether the block in `sub` is written in its one form. What is no block at all is left to the
   404, which says more. */
function plainBlock(sub) {
  const [, ref, part] = /^block\/([^/]*)(\/weights|\/txs)?$/.exec(sub) ?? [];
  const query = ref === undefined ? null : blockQuery(ref);
  if (query === null) return true;
  return query.hash === undefined ? ref === String(query.height) : part !== '/weights' || ref === ref.toLowerCase();
}

/* Resolve the cascade PER CALL, never at module scope: _nodes.js sorts
   cold-marked nodes to the back, and a module-scope snapshot would freeze the
   order for the warm Lambda's whole life and defeat that entirely. */
const nodes = () => nodesFor('mainnet');

/* Overall budget for one cascade walk. The per-node timeouts (6s/8s) across a
   6-node list add up to 36s+, which exceeds this function's maxDuration of 30s
   (vercel.json) — the platform would kill us mid-flight and the client would see
   a hang rather than a clean failure. Give up at 12s and let the caller fall
   back to last-good values instead. */
const CASCADE_BUDGET_MS = 12_000;

/* How long a node may take over a small question, and how long it has the floor: after that
   the next node is asked as well, and an answer that still comes counts. */
const NODE_ANSWER_MS = 6000;
const NODE_TURN_MS = 2500;

/* How long a node may take over a list of the pool, or over a batch of its transactions. One that is
   silent leaves the next a third of the budget. */
const NODE_LIST_MS = 8000;

/* The clock of one such question. Its `signal` ends it at `deadline`, after NODE_LIST_MS, or after
   `beginMs` when the answer has not begun by then. `begun()` says that it has, and gives the time
   that this took. */
function listClock(deadline, beginMs) {
  const ctrl = new AbortController();
  const asked = Date.now();
  const stopAfter = (ms) => setTimeout(() => ctrl.abort(), Math.max(1, Math.min(asked + ms, deadline) - Date.now()));
  let timer = stopAfter(beginMs);
  return {
    signal: ctrl.signal,
    begun() { clearTimeout(timer); timer = stopAfter(NODE_LIST_MS); return Date.now() - asked; },
    stop() { clearTimeout(timer); },
  };
}

/* Until one of `events` has happened, or `ms` have passed. Leaves no timer behind. */
async function waitFor(events, ms) {
  let timer;
  await Promise.race([...events, new Promise((r) => { timer = setTimeout(r, Math.max(0, ms)); })]);
  clearTimeout(timer);
}

const POOL_TAGS = [
  { name: 'P2Pool',        tags: ['p2pool'],                  type: 'decentralized', url: 'https://p2pool.io' },
  { name: 'SupportXMR',    tags: ['SupportXMR','supportxmr'], type: 'centralized',   url: 'https://supportxmr.com' },
  { name: 'MoneroOcean',   tags: ['MoneroOcean','moneroocean'],type: 'centralized',   url: 'https://moneroocean.stream' },
  { name: 'Nanopool',      tags: ['nanopool','xmr.nanopool'], type: 'centralized',   url: 'https://xmr.nanopool.org' },
  { name: 'HashVault',     tags: ['hashvault','HashVault'],   type: 'centralized',   url: 'https://monero.hashvault.pro' },
  { name: '2Miners',       tags: ['2miners','2Miners'],       type: 'centralized',   url: 'https://xmr.2miners.com' },
  { name: 'C3Pool',        tags: ['c3pool','C3Pool'],         type: 'centralized',   url: 'https://c3pool.com' },
  { name: 'Solo/Unknown',  tags: [],                          type: 'solo',          url: null },
];

function identifyPool(extraHex) {
  if (!extraHex) return POOL_TAGS[POOL_TAGS.length - 1];
  let text = '';
  try {
    const bytes = Buffer.from(extraHex, 'hex');
    text = bytes.toString('utf8');
  } catch (_) { return POOL_TAGS[POOL_TAGS.length - 1]; }
  for (const pool of POOL_TAGS) {
    if (pool.tags.some(t => text.includes(t))) return pool;
  }
  return POOL_TAGS[POOL_TAGS.length - 1];
}

function classifyFetchError(err) {
  if (err && (err.name === 'AbortError' || err.name === 'TimeoutError')) return 'timeout';
  if (err && err.code === 'BODY_TOO_LARGE') return 'body-too-large';
  if (err instanceof SyntaxError) return 'invalid-json';
  return 'network-error';
}

function warnNode(warnImpl, nodeUrl, path, reason) {
  warnImpl('[node]', safeNodeLabel(nodeUrl), path, reason);
}

/** X2 chain-trust check for monerod `get_info` replies.
 *  Rejects any node reporting a non-mainnet nettype or `synchronized !== true`
 *  so a misconfigured or lagging node is skipped with a short 5-min mark. */
function validateGetInfo(info) {
  if (!info || typeof info !== 'object') {
    return { ok: false, untrusted: false, reason: 'bad-shape' };
  }
  if (info.nettype !== 'mainnet') {
    return { ok: false, untrusted: true, reason: 'wrong-nettype' };
  }
  if (info.synchronized !== true) {
    return { ok: false, untrusted: true, reason: 'unsynced' };
  }
  if (!Number.isInteger(info.height) || info.height <= 0) {
    return { ok: false, untrusted: false, reason: 'bad-shape' };
  }
  return { ok: true, untrusted: false, reason: null };
}

async function fetchOneNodeRpc(node, method, params, timeoutMs, deps = {}) {
  const fetchImpl = deps.fetch || fetch;
  const markDown = deps.markNodeDown || markNodeDown;
  const markUntrusted = deps.markNodeUntrusted || markNodeUntrusted;
  const markUp = deps.markNodeUp || markNodeUp;
  const warnImpl = deps.warn || console.warn;
  const nowMs = deps.now ?? Date.now();
  const maxBytes = deps.maxBytes ?? MAX_UPSTREAM_BYTES;
  const path = `/json_rpc:${method}`;
  const body = JSON.stringify({ jsonrpc: '2.0', id: '0', method, params });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(1, timeoutMs));
  const cut = () => ctrl.abort();
  deps.signal?.addEventListener('abort', cut, { once: true });
  try {
    const res = await fetchImpl(`${node}/json_rpc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: ctrl.signal,
    });
    if (!res.ok) {
      markDown(node, nowMs);
      warnNode(warnImpl, node, path, `http-${res.status}`);
      return { ok: false, result: null };
    }
    const json = await boundedJson(res, { maxBytes, signal: ctrl.signal });
    const hasResult = Boolean(json && typeof json === 'object' && json.result && typeof json.result === 'object');
    const hasError = Boolean(json && typeof json === 'object' && json.error && typeof json.error === 'object');
    if (!hasResult && !hasError) {
      markDown(node, nowMs);
      warnNode(warnImpl, node, path, 'bad-shape');
      return { ok: false, result: null };
    }
    if (method === 'get_info' && hasResult) {
      const trust = validateGetInfo(json.result);
      if (!trust.ok) {
        if (trust.untrusted) markUntrusted(node, nowMs);
        else markDown(node, nowMs);
        warnNode(warnImpl, node, path, trust.reason);
        return { ok: false, result: null };
      }
    }
    /* The node answered with a validly parsed JSON-RPC envelope (and passed
       mainnet + synchronized checks for get_info), so it is HEALTHY — even if
       monerod replied with a JSON-RPC error (e.g. a restricted-RPC "Method not
       found"). Marking it down here would evict good nodes for admin-only
       methods. */
    markUp(node);
    return { ok: true, result: hasResult ? json.result : null, code: hasResult ? null : json.error.code };
  } catch (err) {
    /* `deps.signal` aborted: the caller no longer wants the answer. Nothing against the node. */
    if (deps.signal?.aborted) return { ok: false, result: null };
    /* transport-level: timeout, over-cap body, invalid JSON, refused, DNS, TLS */
    markDown(node, nowMs);
    warnNode(warnImpl, node, path, classifyFetchError(err));
    return { ok: false, result: null };
  } finally {
    clearTimeout(timer);
    deps.signal?.removeEventListener('abort', cut);
  }
}

/* One question, node by node until one gives a result; `node` is who gave it. `saidNo`: a node
   answered with the error `noCode`, its word that it does not have what was asked for. Any other
   error, a method it does not have for one, says as little as silence does, and so does a result
   that is no answer (`isAnswer`). */
async function askNodes(method, params = {}, deps = {}, { noCode = null, isAnswer = () => true } = {}) {
  const nodesImpl = deps.nodes || nodes;
  const deadline = Date.now() + CASCADE_BUDGET_MS;
  let saidNo = false;
  for (const node of nodesImpl()) {
    if (Date.now() >= deadline) break;
    const out = await fetchOneNodeRpc(
      node, method, params, Math.min(NODE_ANSWER_MS, Math.max(1, deadline - Date.now())), deps,
    );
    if (out.result && isAnswer(out.result)) return { result: out.result, node, saidNo };
    if (noCode !== null && out.code === noCode) saidNo = true;
  }
  return { result: null, node: null, saidNo };
}

async function rpc(method, params = {}, deps = {}) {
  return (await askNodes(method, params, deps)).result;
}

/** The tip height (X2, I-08): `get_info` is asked node by node until two answers
 *  lie within two blocks of each other, and the height comes from that pair, so
 *  one node that is wrong cannot move it.
 *
 *  The first two agree: the first one's answer, and no third node is asked.
 *  They do not: the answer that ends it is paired with the one nearest to it, and
 *  the pair's higher height is taken. Nearest, because a node three blocks behind
 *  can come within two of one that has yet to see the newest block.
 *  No two agree: one answer, or the higher of two, stands only when every node has
 *  been asked; else no height.
 *
 *  Once there is an answer, a node that is silent for NODE_TURN_MS is taken to be
 *  down and the next one is asked beside it. With two or three silent nodes there is
 *  time to ask all the others; four or more of six can use it up, and that is no height.
 *
 *  Whenever two heights are more than two blocks apart, one `[node]
 *  height-mismatch` line names every height given. `answers` says how many nodes
 *  gave one. */
async function askTip(deps = {}) {
  const nodesImpl = deps.nodes || nodes;
  const warnImpl = deps.warn || console.warn;
  const markDown = deps.markNodeDown || markNodeDown;
  const deadline = Date.now() + CASCADE_BUDGET_MS;
  const apart = (a, b) => Math.abs(a.info.height - b.info.height);
  const higher = (a, b) => (b.info.height > a.info.height ? b : a);
  const left = [...nodesImpl()];
  const open = new Map(); // node → its question, until it is answered
  const late = new Set(); // had its turn, and is marked for it: not a second time
  const over = new AbortController();
  const got = [];
  let tip = null;

  const ask = (node) => {
    const own = {
      ...deps, signal: over.signal,
      markNodeDown: (...a) => { if (!late.has(node)) markDown(...a); },
      warn: (...a) => { if (!late.has(node)) warnImpl(...a); },
    };
    open.set(node, fetchOneNodeRpc(
      node, 'get_info', {}, Math.min(NODE_ANSWER_MS, Math.max(1, deadline - Date.now())), own,
    ).then(({ result: info }) => {
      open.delete(node);
      if (!info || tip) return;
      const next = { node, info };
      const near = got.filter((g) => apart(g, next) <= 2).sort((a, b) => apart(a, next) - apart(b, next))[0];
      got.push(next);
      if (near) tip = got.length === 2 ? near : higher(near, next);
    }));
  };

  let turnEnds = 0;
  while (!tip && left.length + open.size > 0) {
    const now = Date.now();
    if (now >= deadline) break;
    if (now >= turnEnds || [...open.keys()].every((n) => late.has(n))) {
      for (const node of open.keys()) {
        if (late.has(node)) continue;
        late.add(node);
        markDown(node, deps.now ?? now);
        warnNode(warnImpl, node, '/json_rpc:get_info', 'timeout');
      }
      turnEnds = got.length > 0 && left.length > 0 ? now + NODE_TURN_MS : deadline;
      if (left.length > 0) ask(left.shift());
    }
    await waitFor(open.values(), Math.min(turnEnds, deadline) - now);
  }
  over.abort();

  if (got.length > (tip ? 2 : 1)) {
    warnImpl('[node]', 'height-mismatch', ...got.map((g) => `${safeNodeLabel(g.node)}=${g.info.height}`));
  }
  if (!tip && left.length === 0 && (got.length === 1 || got.length === 2)) tip = got.reduce(higher);
  return { info: tip && tip.info, answers: got.length };
}

async function getVerifiedTipInfo(deps = {}) {
  return (await askTip(deps)).info;
}

/** Asks again when no node answered. When nodes did answer and no two agreed, the
 *  same nodes have nothing new to say a moment later: that is no height, at once. */
async function getVerifiedTipInfoRetry(deps = {}, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      const { info, answers } = await askTip(deps);
      if (info || answers) return info;
    } catch (err) {
      if (i === attempts - 1) throw err;
    }
    await new Promise(r => setTimeout(r, 100 * (1 + i * 2)));
  }
  return null;
}

/* ── per-(node, endpoint) unsupported (HTTP 404) memory ─────────────────────
   Restricted monerod nodes un-mount endpoints such as /get_transaction_pool
   and reply with HTTP 404 while staying completely healthy on /json_rpc,
   /get_transaction_pool_stats, /get_transaction_pool_hashes, and
   /get_transactions. Calling markNodeDown() on a 404 benches a healthy node
   across ALL RPCs. Instead, track HTTP 404 per (node, path) in warm-Lambda
   memory with a bounded cooldown (never dropping a node permanently), keep the
   node transport-healthy, and reserve markNodeDown() for transport failures
   (timeouts, DNS/TLS/socket errors, and 5xx / non-404 HTTP errors). */
const UNSUPPORTED_ENDPOINT_COOLDOWN_MS = 10 * 60_000;
function newUnsupportedEndpointsState() { return new Map(); }
const UNSUPPORTED_ENDPOINTS = newUnsupportedEndpointsState();

function unsupportedKey(url, path) { return `${url}|${path}`; }

function isEndpointUnsupported(state, url, path, now = Date.now()) {
  const key = unsupportedKey(url, path);
  const rec = state.get(key);
  if (!rec) return false;
  if (now >= rec.until) { state.delete(key); return false; }
  return true;
}

function recordUnsupportedEndpoint(state, url, path, now = Date.now(), warnImpl = console.warn) {
  const key = unsupportedKey(url, path);
  const prev = state.get(key);
  const count = (prev?.count || 0) + 1;
  state.set(key, { url, path, count, lastAt: now, until: now + UNSUPPORTED_ENDPOINT_COOLDOWN_MS });
  warnNode(warnImpl, url, path, 'unsupported-404');
}

function clearUnsupportedEndpoint(state, url, path) {
  state.delete(unsupportedKey(url, path));
}

function endpointNodeOrder(list, path, unsupportedState, now = Date.now()) {
  const supported = [];
  const unsupported = [];
  for (const n of list) {
    (isEndpointUnsupported(unsupportedState, n, path, now) ? unsupported : supported).push(n);
  }
  return supported.concat(unsupported);
}

function listUnsupportedNodes(state, path, now = Date.now()) {
  const out = [];
  const seen = new Set();
  for (const [key, rec] of state.entries()) {
    if (now >= rec.until) { state.delete(key); continue; }
    if (rec.path !== path) continue;
    const label = safeNodeLabel(rec.url);
    if (!seen.has(label)) { seen.add(label); out.push(label); }
  }
  return out;
}

async function rpcHttp(path, payload, deps = {}) {
  const body = payload != null ? JSON.stringify(payload) : '{}';
  const nodesImpl = deps.nodes || nodes;
  const fetchImpl = deps.fetch || fetch;
  const markDown = deps.markNodeDown || markNodeDown;
  const markUp = deps.markNodeUp || markNodeUp;
  const unsupportedState = deps.unsupportedState || UNSUPPORTED_ENDPOINTS;
  const warnImpl = deps.warn || console.warn;
  const nowMs = deps.now ?? Date.now();
  const maxBytes = deps.maxBytes ?? MAX_UPSTREAM_BYTES;
  const ordered = endpointNodeOrder(nodesImpl(), path, unsupportedState, nowMs);
  const deadline = Date.now() + CASCADE_BUDGET_MS;
  for (const node of ordered) {
    if (Date.now() >= deadline) break;
    const wasDown = isNodeCold(node);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(8000, Math.max(1, deadline - Date.now())));
    const cut = () => ctrl.abort();
    deps.signal?.addEventListener('abort', cut, { once: true });
    try {
      const res = await fetchImpl(`${node}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: ctrl.signal,
      });
      if (res.status === 404) {
        recordUnsupportedEndpoint(unsupportedState, node, path, deps.now ?? Date.now(), warnImpl);
        markUp(node);
        continue;
      }
      if (!res.ok) {
        markDown(node);
        warnNode(warnImpl, node, path, `http-${res.status}`);
        continue;
      }
      const json = await boundedJson(res, { maxBytes, signal: ctrl.signal });
      if (!json || typeof json !== 'object' || typeof json.status !== 'string') {
        markDown(node);
        warnNode(warnImpl, node, path, 'bad-shape');
        continue;
      }
      clearUnsupportedEndpoint(unsupportedState, node, path);
      if (wasDown || !isNodeCold(node)) markUp(node); // a mark it has got since it was asked stays
      return json;
    } catch (err) {
      if (deps.signal?.aborted) return null; // no longer wanted: nothing against the node
      markDown(node);
      warnNode(warnImpl, node, path, classifyFetchError(err));
    } finally {
      clearTimeout(timer);
      deps.signal?.removeEventListener('abort', cut);
    }
  }
  return null;
}

/* ── fee tiers: the node's own vocabulary ──────────────────────────────────
   p4·M9a. `feeTier()` used to classify a rate against 1/5/20/80 pcn/B —
   thresholds three orders of magnitude UNDER mainnet's ~20,000 pcn/B floor —
   so every pool tx was tagged `priority` and the histogram read [0,0,0,0,N].
   The node publishes its own four tiers (`get_fee_estimate.fees`, the array
   /api/xmr/network and /api/xmr/fees already relay), and the client's table,
   stat strip and classic cards all classify against THAT with the identical
   `<` comparisons (app/src/data/map.ts feeTierIndex). One vocabulary:
   slow · normal · fast · fastest, index 0..3 — or null when no node answered
   the estimate, never a plausible default. api/_tests/verify-tx-parse.mjs
   pins the boundary semantics so the two implementations cannot drift. */
const FEE_TIER_LABELS = ['slow', 'normal', 'fast', 'fastest'];
function feeTierIndex(rate, tiers) {
  if (!Array.isArray(tiers) || tiers.length !== 4 || !Number.isFinite(rate)) return -1;
  if (rate < tiers[1]) return 0;
  if (rate < tiers[2]) return 1;
  if (rate < tiers[3]) return 2;
  return 3;
}
function feeTier(rate, tiers) {
  const k = feeTierIndex(rate, tiers);
  return k < 0 ? null : FEE_TIER_LABELS[k];
}
const FEE_TIER_COLORS = { slow: '#3D8EFF', normal: '#00C97A', fast: '#F26822', fastest: '#FF4455' };

/* ── first-sighting memory ────────────────────────────────────────────────
   p4·M9a. The production node answers `receive_time: 0` on every pool tx, so
   the node's clock says nothing about when a tx arrived (the client renders
   an em-dash for it — app/src/data/map.ts). This function polls the pool
   every few seconds, so it CAN know, honestly, when IT first listed a txid —
   an observation, not a synthesis. It is a LOWER BOUND on the network age,
   which is why the client labels it "seen" and never "age".
     • A txid already in the pool when this instance first polled gets NOTHING:
       the function never watched it arrive and has no honest sighting for it.
       `first_seen_since` is published beside the rows so a reader of the JSON
       can tell "unknown" from "not stamped yet".
     • Warm-Lambda lifetime only, like _nodes.js's health map. A cold start
       forgets everything, correctly; the client carries a sighting forward
       across polls (map.ts) so a recycled instance does not regress an age a
       page already knows. Concurrent instances each keep their own memory —
       the client's carry-forward takes the EARLIEST sighting it has ever been
       handed, so an age never moves backwards on a reader's screen.
     • Bounded by construction: an entry whose txid left the pool is dropped on
       the next answered poll, so the map is never larger than the pool.
     • A pool read in part counts every id that was LISTED, read or not (readPool).
     • NEVER updated from a failed poll. An upstream outage answers no list, and
       pruning against an empty list would forget every sighting the outage did
       not actually end. */
function newFirstSeenState() { return { seen: new Map(), baseline: null, since: null }; }
const FIRST_SEEN = newFirstSeenState();
function noteFirstSightings(state, txids, nowS) {
  const present = new Set(txids);
  if (state.baseline === null) {
    state.baseline = present;
    state.since = nowS;
  } else {
    for (const id of present) {
      if (!state.seen.has(id) && !state.baseline.has(id)) state.seen.set(id, nowS);
    }
  }
  for (const id of [...state.seen.keys()]) if (!present.has(id)) state.seen.delete(id);
  for (const id of [...state.baseline]) if (!present.has(id)) state.baseline.delete(id);
  return state;
}

/* One /get_transaction_pool (or restricted-RPC hydrated) entry → one API row.
   Pure, exported for api/_tests/verify-tx-parse.mjs. `tiers` is the node's
   get_fee_estimate array (or null); `firstSeenHere` is this instance's own
   sighting (or null). `weight` stays null unless the node supplied a finite
   number (never fabricated from blob_size). */
function poolTxRow(t, tiers, firstSeenHere) {
  return poolTxParts(t, tiers, firstSeenHere).row;
}

/* poolTxRow's row, plus the input and output counts AS PARSED — null when
   the entry carried no vin / vout array. The row's own input_count and
   output_count keep their long-standing 1 and 2 fallbacks (handleMempool's
   payload is unchanged by D5); the queue model reads these instead, so it
   never publishes a count the node did not give. One parse serves both. */
function poolTxParts(t, tiers, firstSeenHere) {
  const blobSize = typeof t.blob_size === 'number' && Number.isFinite(t.blob_size) ? t.blob_size : 0;
  const weight = typeof t.weight === 'number' && Number.isFinite(t.weight) ? t.weight : null;
  const rate = blobSize > 0 ? t.fee / blobSize : 0;
  let txJson = {};
  try { txJson = (typeof t.tx_json === 'string' ? JSON.parse(t.tx_json || '{}') : t.tx_json) || {}; } catch (_) { txJson = {}; }
  const vin = Array.isArray(txJson.vin) ? txJson.vin : [];
  const vout = Array.isArray(txJson.vout) ? txJson.vout : [];
  /* ring_size is the RING LENGTH — vin[0].key.key_offsets.length, exactly what
     parseTransaction reads for /api/xmr/tx. Until p4·M9a it was `vin.length`,
     the INPUT COUNT, so a one-input tx reported ring_size 1 on a chain whose
     rings have been 16 by consensus since v15 — for every row, by
     construction. The 16 fallback is that consensus rule, not a guess. */
  const ring = Array.isArray(vin[0]?.key?.key_offsets) ? vin[0].key.key_offsets.length : 16;
  const row = {
    txid: t.id_hash,
    blob_size: blobSize,
    weight,
    fee: t.fee,
    fee_rate: rate,
    /* As the node reported it. 0 means it reported NOTHING (map.ts treats any
       value before the chain's genesis as an absence) — passed through raw so
       a reader of the JSON sees what the upstream said. */
    receive_time: t.receive_time,
    first_seen_here: firstSeenHere ?? null,
    relayed: t.relayed,
    double_spend_seen: t.double_spend_seen,
    do_not_relay: t.do_not_relay,
    kept_by_block: t.kept_by_block,
    ring_size: ring,
    rct_type: txJson.rct_signatures?.type ?? 6,
    has_view_tags: !!(vout[0]?.target?.tagged_key),
    unlock_time: lockOf(txJson),
    output_count: vout.length || 2,
    input_count: vin.length || 1,
    fee_tier: feeTier(rate, tiers),
  };
  return {
    row,
    inputs: Array.isArray(txJson.vin) ? txJson.vin.length : null,
    outputs: Array.isArray(txJson.vout) ? txJson.vout.length : null,
  };
}

/* ── Edge caching ──────────────────────────────────────────────────────────

   The single most important cost control in this file. The client polls in three
   tiers (fast 3s / chain 15s / market 60s); WITHOUT edge caching that is
   3s × N visitors of upstream node load and Vercel invocations. WITH it, the CDN
   collapses all concurrent visitors into ~1 upstream request per s-maxage window,
   so upstream sees a flat ~1 request per tier interval regardless of traffic.

   Each value is matched to how fast the underlying data can actually change:
   mempool moves every few seconds; the block target is 120s; range queries are
   minutes-stale by nature.

   Routes absent from this table keep the handler's default `no-store` — that is
   deliberate for per-user/one-shot lookups (block/* but for its weights, health, stale).

   Given again, an answer has what is left of its time (sharedPool, HELD).

   vercel.json declares no `Cache-Control` header rule for any `/api/*` path, so
   these are not overridden. */
const CACHE_CONTROL = {
  '':                    's-maxage=3, stale-while-revalidate=10',   // fast tier
  'mempool':             's-maxage=3, stale-while-revalidate=10',   // fast tier
  'mempool/recent':      's-maxage=3, stale-while-revalidate=10',
  'mempool/projected':   's-maxage=3, stale-while-revalidate=10',
  'mempool/queue':       's-maxage=3, stale-while-revalidate=10',   // fast tier (D5)
  'mempool/seat':        's-maxage=3, stale-while-revalidate=10',   // fast tier (D5) — every mempool/seat/<txid>
  'fees':                's-maxage=3, stale-while-revalidate=10',   // fast tier
  'mempool/fees':        's-maxage=3, stale-while-revalidate=10',
  'tip':                 's-maxage=10, stale-while-revalidate=30',  // chain tier watch
  'blocks/tip':          's-maxage=10, stale-while-revalidate=30',
  'network':             's-maxage=15, stale-while-revalidate=30',  // chain tier
  'blocks':              's-maxage=15, stale-while-revalidate=30',  // chain tier
  'block_intervals':     's-maxage=60, stale-while-revalidate=120',
  'network/hashrate':    's-maxage=300, stale-while-revalidate=600',
  'network/difficulty':  's-maxage=300, stale-while-revalidate=600',
  'emission':            's-maxage=300, stale-while-revalidate=600',
};

/* D6 (S1-CONTRACT.md): a degraded (ok:false) history response must never
   inherit the long 300s TTL above — the same failure mode api/markets.js's
   DEGRADED_S_MAXAGE guards against, where one transient upstream error got
   cached as "no data" for the full window (see that file's header comment).
   Short enough that an outage self-heals in well under a minute; long enough
   that a burst of concurrent visitors during the outage still collapses to
   ~1 origin request rather than stampeding it. Successful history responses
   deliberately KEEP the long TTL — see the "history is immutable" note at
   handleHashrate/handleDifficulty — so this constant exists only for the
   failure path. */
const DEGRADED_HISTORY_S_MAXAGE = 30;

/** Cache-Control for a resolved sub-path, or null to keep the default no-store.
 *  `data` is the response body about to be sent. A per-PATH table alone
 *  (CACHE_CONTROL above) cannot express "this specific response is
 *  degraded" — only the payload itself carries that (D6) — so the two
 *  history routes get a per-RESPONSE override ahead of the table lookup
 *  whenever their own envelope reports ok:false. */
function cacheControlFor(sub, data) {
  if ((sub === '' || sub === 'mempool') && (!data || data.pool_list === 'unavailable')) {
    return 's-maxage=1';
  }
  if ((sub === 'mempool/recent' || sub === 'mempool/projected') && data === null) {
    return 's-maxage=1';
  }
  /* D5: the queue model shares /mempool's read, so it shares its degraded
     rule — a failed pool list is never cached for the fast tier's window. */
  const isSeat = sub.startsWith('mempool/seat/');
  if ((sub === 'mempool/queue' || isSeat) && (!data || data.pool_list === 'unavailable')) {
    return 's-maxage=1';
  }
  if (isSeat) return CACHE_CONTROL['mempool/seat'];
  if ((sub === 'network/hashrate' || sub === 'network/difficulty') && data && data.ok === false) {
    return `s-maxage=${DEGRADED_HISTORY_S_MAXAGE}, stale-while-revalidate=${DEGRADED_HISTORY_S_MAXAGE}`;
  }
  if (Object.prototype.hasOwnProperty.call(CACHE_CONTROL, sub)) return CACHE_CONTROL[sub];
  if (sub.startsWith('tx/')) return 's-maxage=5, stale-while-revalidate=15';
  if (sub.startsWith('decoys/')) return 's-maxage=60, stale-while-revalidate=300';
  /* What a block weighs stays, but not which block has a height until it is ten deep. */
  if (sub.startsWith('block/') && sub.endsWith('/weights')) return data.confirmations >= 10 ? 's-maxage=86400' : 's-maxage=60';
  return null;
}

/* ── empty-pool cascade memory ──────────────────────────────────────────────
   Some public monerod nodes answer /get_transaction_pool with HTTP 200 and an
   empty/absent `transactions` list while /get_transaction_pool_stats reports a
   non-empty pool (hundreds of KB). Never call markNodeDown() for this — those
   nodes are still healthy for get_info/get_block/get_fee_estimate, and another
   RPC in the same Promise.all would immediately markNodeUp() them. Track them
   separately for /get_transaction_pool only: fail over to the next cascade
   node immediately, demote offending nodes to the back of the pool cascade for
   a cooldown window (never dropping them), warn in server logs, and expose
   public-default offenders in `empty_pool_nodes` without leaking env-supplied
   operator hostnames. */
const EMPTY_POOL_COOLDOWN_MS = 5 * 60_000;
function newEmptyPoolState() { return new Map(); }
const EMPTY_POOL = newEmptyPoolState();

function nodeHostPort(url) {
  try {
    const u = new URL(url);
    return u.port ? `${u.hostname}:${u.port}` : u.hostname;
  } catch (_) {
    return null;
  }
}
const PUBLIC_MAINNET_HOSTS = new Set(REFERENCE_MAINNET.map(nodeHostPort).filter(Boolean));
function safeNodeLabel(url) {
  const hp = nodeHostPort(url);
  return hp && PUBLIC_MAINNET_HOSTS.has(hp) ? hp : 'configured-node';
}

function poolStatsNonEmpty(stats) {
  const ps = stats?.pool_stats;
  if (!ps || typeof ps !== 'object') return false;
  return Number(ps.txs_total) > 0 || Number(ps.bytes_total) > 0;
}

const isTxid = (id) => typeof id === 'string' && /^[0-9a-f]{64}$/i.test(id);

/* What a whole list holds: every row with an id, and each id once. What is counted, what is
   compared with other nodes and what is published are these rows and no others. */
function poolRows(transactions) {
  const rows = new Map();
  for (const t of transactions) if (isTxid(t?.id_hash) && !rows.has(t.id_hash)) rows.set(t.id_hash, t);
  return [...rows.values()];
}

function poolNodeOrder(list, emptyState, now = Date.now()) {
  const fresh = [];
  const demoted = [];
  for (const n of list) {
    const rec = emptyState.get(n);
    if (rec && now < rec.until) demoted.push(n);
    else {
      if (rec && now >= rec.until) emptyState.delete(n);
      fresh.push(n);
    }
  }
  return fresh.concat(demoted);
}

function recordEmptyPoolNode(emptyState, url, stats, now = Date.now(), warnImpl = console.warn) {
  const prev = emptyState.get(url);
  const count = (prev?.count || 0) + 1;
  emptyState.set(url, { count, lastAt: now, until: now + EMPTY_POOL_COOLDOWN_MS });
  warnImpl('[api/xmr] empty mempool list despite non-empty pool_stats:', {
    node: safeNodeLabel(url),
    txs_total: stats?.pool_stats?.txs_total ?? null,
    bytes_total: stats?.pool_stats?.bytes_total ?? null,
    count,
  });
}

function listEmptyPoolNodes(emptyState, now = Date.now()) {
  const out = [];
  const seen = new Set();
  for (const [url, rec] of emptyState.entries()) {
    if (now >= rec.until) { emptyState.delete(url); continue; }
    const label = safeNodeLabel(url);
    if (!seen.has(label)) { seen.add(label); out.push(label); }
  }
  return out;
}

/* Restricted-RPC /get_transactions batch ceiling (monerod caps restricted
   requests at 100 tx hashes per call). MAX_RESTRICTED_HYDRATE_TXS bounds total
   hydration work during a spam flood so we never overrun CASCADE_BUDGET_MS. */
const TX_BATCH_SIZE = 100;
const MAX_RESTRICTED_HYDRATE_TXS = 1000;
/* 100 ids is the most a batch asks for, not always what fits: the answer weighs about
   9.7 bytes for each transaction byte, so once the pool's transactions average more than
   8.6 KB, 100 of them are over the cap and every node's answer would be dropped. A batch
   that would not fit is sized to TX_BATCH_AIM_BYTES, HALF the cap, because transactions
   differ in size and a slow node has seconds left. TX_BATCH_MIN always fits: monerod
   relays no transaction over 149,400 bytes, and five of those answer in 7.3 MB. */
const TX_BATCH_ANSWER_PER_BYTE = 9.7;
const TX_BATCH_AIM_BYTES = 4 * 1024 * 1024;
const TX_BATCH_MIN = 5;
/* The same batch refused as too long by this many nodes is asked for again at half the
   ids (one node may be wrong about its own answer). TX_BATCH_REFUSALS_MAX ends that for
   one node's list of ids: it is what one batch of 100 that no node can answer cost before,
   one try at each of the six nodes, and a node that does not state its size is read up to
   the cap on every try. Per list, not per read: a node can list large transactions that are
   not in the pool, and every honest node then rightly refuses the batch. The next node's
   own list has to start fresh, or one such node empties the whole read. */
const TX_BATCH_TOO_LONG_NODES = 2;
const TX_BATCH_REFUSALS_MAX = 6;
/* Once this many nodes have answered /get_transaction_pool over MAX_TX_LIST_BYTES
   in one readPool call, the pool is taken to be that big everywhere: no further node
   is asked for the whole list (each try pulls 8 MB from a volunteer's node) and the
   hashes + batches path runs instead. Not after one, which may be a wrong node. */
const OVER_CAP_POOL_ANSWERS_MAX = 2;
const MONERO_GENESIS_S = 1_397_818_193;

/* Convert one /get_transactions (decode_as_json:true) entry into the shape
   poolTxRow expects. Pure, exported for api/_tests/verify-tx-parse.mjs.
     • blob_size comes from as_hex length / 2 (via txSizeFromEntry), NEVER 1847.
     • weight stays null unless the node explicitly supplied a finite number.
     • receive_time is 0 (restricted /get_transactions omits arrival times), so
       FIRST_SEEN provides honest site-observed arrival bounds.
     • Never emits an "amount" property key. */
function hydratedTxToPoolEntry(raw, fallbackHash = null) {
  let txJson = {};
  try {
    txJson = typeof raw?.as_json === 'string' ? JSON.parse(raw.as_json || '{}') : (raw?.as_json || {});
  } catch (_) {
    txJson = {};
  }
  const vin = Array.isArray(txJson.vin) ? txJson.vin : [];
  const vout = Array.isArray(txJson.vout) ? txJson.vout : [];
  const isCoinbase = vin.length === 1 && Boolean(vin[0]?.gen);
  const isPreRct = !isCoinbase && txJson.version === 1;
  const sumOutPiconero = isPreRct
    ? vout.reduce((sum, o) => sum + (typeof o?.amount === 'number' ? o.amount : 0), 0)
    : 0;
  const preRctInSum = isPreRct
    ? vin.reduce((sum, v) => sum + (typeof v?.key?.amount === 'number' ? v.key.amount : 0), 0)
    : 0;
  const fee = isCoinbase
    ? 0
    : isPreRct
      ? Math.max(0, preRctInSum - sumOutPiconero)
      : (typeof txJson.rct_signatures?.txnFee === 'number' && Number.isFinite(txJson.rct_signatures.txnFee)
          ? txJson.rct_signatures.txnFee
          : 0);
  const blobSize = txSizeFromEntry(raw);
  const weight = typeof raw?.weight === 'number' && Number.isFinite(raw.weight) ? raw.weight : null;
  return {
    id_hash: raw?.tx_hash || fallbackHash || '',
    blob_size: blobSize ?? 0,
    weight,
    fee,
    receive_time: 0,
    relayed: raw?.relayed ?? true,
    double_spend_seen: Boolean(raw?.double_spend_seen),
    do_not_relay: Boolean(raw?.do_not_relay),
    kept_by_block: Boolean(raw?.kept_by_block),
    tx_json: raw?.as_json ?? txJson,
  };
}

/* One node's whole pool list, read up to MAX_TX_LIST_BYTES. `data` is null when the
   node gave none; `overCap` is then true only when its answer was longer than that. */
async function fetchPoolJson(
  node,
  deadline,
  fetchImpl,
  markDown,
  markUp,
  unsupportedState = UNSUPPORTED_ENDPOINTS,
  nowMs = Date.now(),
  warnImpl = console.warn,
  beginMs = NODE_LIST_MS,
) {
  const clock = listClock(deadline, beginMs);
  try {
    const res = await fetchImpl(`${node}/get_transaction_pool`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: clock.signal,
    });
    const begunMs = clock.begun();
    if (res.status === 404) {
      /* 404 on /get_transaction_pool means restricted RPC — remember per
         (node, '/get_transaction_pool') and NEVER call markNodeDown(). */
      recordUnsupportedEndpoint(unsupportedState, node, '/get_transaction_pool', nowMs, warnImpl);
      markUp(node);
      return { data: null, status: 404 };
    }
    if (!res.ok) {
      markDown(node);
      warnNode(warnImpl, node, '/get_transaction_pool', `http-${res.status}`);
      return { data: null, status: res.status };
    }
    const data = await boundedJson(res, { maxBytes: MAX_TX_LIST_BYTES, signal: clock.signal });
    if (!data || typeof data !== 'object' || typeof data.status !== 'string') {
      markDown(node);
      warnNode(warnImpl, node, '/get_transaction_pool', 'bad-shape');
      return { data: null, status: res.status };
    }
    clearUnsupportedEndpoint(unsupportedState, node, '/get_transaction_pool');
    markUp(node);
    return { data, status: res.status, begunMs };
  } catch (err) {
    markDown(node);
    const why = classifyFetchError(err);
    warnNode(warnImpl, node, '/get_transaction_pool', why);
    return { data: null, status: null, overCap: why === 'body-too-large' };
  } finally {
    clock.stop();
  }
}

async function fetchPoolHashesJson(
  node,
  deadline,
  fetchImpl,
  markDown,
  markUp,
  unsupportedState,
  nowMs,
  warnImpl,
  beginMs = NODE_LIST_MS,
) {
  const clock = listClock(deadline, beginMs);
  try {
    const res = await fetchImpl(`${node}/get_transaction_pool_hashes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
      signal: clock.signal,
    });
    const begunMs = clock.begun();
    if (res.status === 404) {
      recordUnsupportedEndpoint(unsupportedState, node, '/get_transaction_pool_hashes', nowMs, warnImpl);
      markUp(node);
      return { hashes: null, status: 404 };
    }
    if (!res.ok) {
      markDown(node);
      warnNode(warnImpl, node, '/get_transaction_pool_hashes', `http-${res.status}`);
      return { hashes: null, status: res.status };
    }
    const j = await boundedJson(res, { maxBytes: MAX_UPSTREAM_BYTES, signal: clock.signal });
    if (Array.isArray(j?.tx_hashes)) {
      clearUnsupportedEndpoint(unsupportedState, node, '/get_transaction_pool_hashes');
      markUp(node);
      return { hashes: j.tx_hashes.filter(isTxid), status: res.status, begunMs };
    }
    /* monerod omits `tx_hashes` when the pool is genuinely empty and status is OK. */
    if (j && j.status === 'OK') {
      clearUnsupportedEndpoint(unsupportedState, node, '/get_transaction_pool_hashes');
      markUp(node);
      return { hashes: [], status: res.status, begunMs };
    }
    markDown(node);
    warnNode(warnImpl, node, '/get_transaction_pool_hashes', 'bad-shape');
    return { hashes: null, status: res.status };
  } catch (err) {
    markDown(node);
    warnNode(warnImpl, node, '/get_transaction_pool_hashes', classifyFetchError(err));
    return { hashes: null, status: null };
  } finally {
    clock.stop();
  }
}

/* ── what the other nodes make of a list (S-04, I-07) ───────────────────────
   A list is one node's word, and so is every batch. What this file calls the whole pool is what
   a second node counts as well, so the other nodes are asked how many transactions they hold.
   `makers` are the nodes a list was made from: the one that listed it, first, then those whose
   batches changed its size. None of them vouches for it.

   judge(n, makers) is what the others make of a list of n:
     'agreed'    one of them holds as many: the list is the pool
     'outvoted'  two of them agree with each other and not with the list: it is set aside and the
                 next node's is read. `agreedSize()` is what the two hold
     'unsure'    others answered and nobody can tell, or the time is up: the list is a part
     'alone'     no other node answers at all: nothing speaks against the list, so it stands

   The first question goes out with the read itself: the page needs somebody's pool stats, and
   those of a node that is not asked for the list are a second opinion on it as well. An ordinary
   read asks no other. Where that does not settle it the next node is asked, one at a time: its
   pool stats, or `tx_pool_size` from get_info when it answers those with an error, each at most
   once a read.
   A node that says nothing for NODE_TURN_MS is taken to be down and loses its turn, not its word:
   an answer that comes while the list is still being read counts. From then on all that are left
   are asked at once, so that silent nodes do not cost one such wait each.
   Silence is no vote for the list. When nobody is left to ask and no other node has answered, the
   last ones have NODE_ANSWER_MS, or a few slow nodes would make the first one's list the pool. */

/* Honest nodes differ by a few transactions, and by more on a small pool. None at all is not a
   matter of degree: an empty list is confirmed only by a node that holds nothing either. */
function samePoolSize(n, count) {
  return n === 0 ? count === 0 : Math.abs(n - count) <= Math.max(10, 0.2 * Math.max(n, count));
}

const listStands = (verdict) => verdict === 'agreed' || verdict === 'alone';

/* `order`: whom to ask, best first. `lister`: the node whose list is asked for first, so its own
   word is worth the least. */
function newPoolSizes(order, lister, deadline, askStats, askInfo, markDown) {
  const counts = new Map(); // node → how many it holds, in the order they came in
  const stats = new Map(); // node → its pool stats
  const asked = new Set();
  const open = new Map(); // node → its question, until it is answered
  const silent = new Set(); // had their turn and said nothing
  let turnEnds = 0; // until then the nodes asked last have the floor
  let closed = false;
  let agreedSize = null;
  let wake;
  let news = new Promise((r) => { wake = r; });
  const tell = () => { wake(); news = new Promise((r) => { wake = r; }); };
  let firstIsOver;
  const first = new Promise((r) => { firstIsOver = r; });

  async function ask(node) {
    const question = { late: false, cut: new AbortController() };
    asked.add(node);
    open.set(node, question);
    const answer = await askStats(node, question).catch(() => null);
    if (answer) stats.set(node, answer);
    let count = answer?.pool_stats?.txs_total;
    if (count === 0 && poolStatsNonEmpty(answer)) count = null; // none, but they weigh something
    if (!isCount(count) && !question.late && !closed) count = (await askInfo(node, question).catch(() => null))?.tx_pool_size;
    if (isCount(count)) counts.set(node, count);
    open.delete(node);
    if ([...open.values()].every((q) => q.late)) turnEnds = 0;
    tell();
  }

  /* Whom to ask next: nodes that are down only when no other is left, and then all of them. */
  const nextToAsk = (not) => {
    const left = order.filter((n) => !asked.has(n) && !not.has(n));
    const up = left.filter((n) => !isNodeCold(n));
    return silent.size > 0 || up.length === 0 ? left : up.slice(0, 1);
  };

  /* Until `done()` gives something: the next question whenever nobody has the floor. Null when
     there is nobody left to hear from, or the time is up. */
  async function until(done, not) {
    for (;;) {
      const out = done();
      if (out) return out;
      const now = Date.now();
      if (closed || now >= deadline) return null;
      if (now >= turnEnds) {
        if (asked.size > 0) firstIsOver();
        for (const [node, q] of open) {
          if (q.late) continue;
          q.late = true;
          silent.add(node);
          markDown(node);
        }
        const next = nextToAsk(not);
        if (next.length === 0) return null;
        for (const node of next) ask(node);
        const lastTurn = nextToAsk(not).length === 0 && [...counts.keys()].every((n) => not.has(n));
        turnEnds = now + (lastTurn ? NODE_ANSWER_MS : NODE_TURN_MS);
      }
      await waitFor([news], Math.min(turnEnds, deadline) - now);
    }
  }

  function weigh(n, makers) {
    const others = [...counts].filter(([node]) => !makers.has(node)).map(([, c]) => c);
    const against = others.filter((c) => !samePoolSize(n, c));
    const pair = against.findLast((c, i) => against.some((d, k) => k < i && samePoolSize(c, d)));
    if (pair !== undefined) { agreedSize = pair; return 'outvoted'; }
    return against.length < others.length ? 'agreed' : null;
  }

  async function judge(n, makers) {
    const verdict = await until(() => weigh(n, makers), makers);
    if (verdict) return verdict;
    const [own] = makers;
    const saysNothing = (node) => asked.has(node) && !counts.has(node) && open.get(node)?.late !== false; // and has had its turn
    if (!order.every((node) => node === own || saysNothing(node))) return 'unsure';
    if (n > 0) return 'alone';
    await anyStats; // an empty list, and nobody else answers: its own node may say it holds some
    return [...stats.values()].some(poolStatsNonEmpty) ? 'unsure' : 'alone';
  }

  /* The stats of a node that holds as many as `n`. For no list at all (n null) the first that came. */
  function statsFor(n) {
    for (const [node, answer] of stats) if (n === null || (counts.has(node) && samePoolSize(n, counts.get(node)))) return answer;
    return null;
  }

  /* Somebody's stats: the lister's only when no other node gives any. */
  const anyStats = (async () => {
    for (const not of [new Set([lister]), new Set()]) await until(() => stats.size > 0, not);
    firstIsOver();
  })();

  return {
    first, // there are stats, or whoever was asked first gave none or has had its turn
    anyStats, judge, statsFor,
    agreedSize: () => agreedSize,
    isSilent: (node) => silent.has(node) && !counts.has(node),
    /* The read is over: what is still on its way is cut. */
    close() {
      closed = true;
      for (const q of open.values()) q.cut.abort();
      tell();
    },
  };
}

/* What one node's list of ids has taught about its batches: the most ids a batch may still
   ask for, the most the first one may (what a list that ran out of time had come down to), and
   who answered one over the cap or, after that, with nothing. `read` is what the whole read
   knows: what the other nodes hold and their pool stats once they have arrived, the nodes whose
   whole list was over the cap, those that made a list others contradict, and that first size. */
function newBatchPlan(read, listed) {
  return { read, listed, most: TX_BATCH_SIZE, first: read.firstBatch, refusals: 0, refusedBy: new Set() };
}

/* How many ids the next batch asks for. TX_BATCH_SIZE whenever that many transactions of
   average weight fit under the cap, and while no average is known. The average is the
   lower of what the pool stats say and what the transactions already read weigh: stats
   that overstate it cost one small batch, and one that is too low is refused and halved. */
function txBatchSize(plan, entries) {
  const most = Math.min(plan.first, plan.most);
  const { sizes } = plan.read;
  const { txs_total: count, bytes_total: bytes } = (sizes.statsFor(plan.listed) ?? sizes.statsFor(null))?.pool_stats || {};
  const read = entries.reduce((sum, e) => sum + e.blob_size, 0);
  const averages = [bytes / count, read / entries.length].filter((a) => Number.isFinite(a) && a > 0);
  if (averages.length === 0) return most;
  const answerPerTx = Math.min(...averages) * TX_BATCH_ANSWER_PER_BYTE;
  const fits = TX_BATCH_SIZE * answerPerTx <= 2 * TX_BATCH_AIM_BYTES;
  const size = fits ? TX_BATCH_SIZE : Math.max(TX_BATCH_MIN, Math.floor(TX_BATCH_AIM_BYTES / answerPerTx));
  return Math.min(most, size);
}

/* Whom a batch is asked of, best first: the nodes that are up, in the order given (the one
   that listed the ids leads it); then those that are down only because their WHOLE list was
   over the cap, which says nothing against a batch; then those that answered a batch of this
   list over the cap (a node may say so of anything); then the others that are down; last, those
   whose word made a list that was set aside in this read. */
function batchNodeOrder(candidateNodes, plan, unsupportedState, nowMs) {
  const rank = (n) => (plan.read.doubted.has(n) ? 4 : plan.refusedBy.has(n) ? 2 : !isNodeCold(n) ? 0 : plan.read.overCapNodes.includes(n) ? 1 : 3);
  return endpointNodeOrder(candidateNodes, '/get_transactions', unsupportedState, nowMs)
    .map((n) => [rank(n), n]).sort((a, b) => a[0] - b[0]).map(([, n]) => n);
}

/* The answer to a batch of transactions, the pool's or a block's. */
const readTxBatch = (res, signal) => boundedJson(res, { maxBytes: MAX_TX_LIST_BYTES, signal });

async function hydratePoolHashes(
  hashes,
  candidateNodes,
  deadline,
  fetchImpl,
  markDown,
  markUp,
  unsupportedState,
  nowMs,
  warnImpl,
  read,
  giveUpAt,
  list,
) {
  const plan = newBatchPlan(read, hashes.length);
  const capped = hashes.slice(0, MAX_RESTRICTED_HYDRATE_TXS);
  const out = [];
  const seen = new Set();
  let chunksSucceeded = 0;
  /* D5: how many of `hashes` a chunk that answered actually covered. Below
     hashes.length when the id limit, the deadline, a failed later chunk or a short
     answer left part of the pool unread: every reader of the pool then says
     pool_complete: false, and none takes the part for the whole. */
  let covered = 0;
  /* A node says that more than half of a batch is already mined: this list is not the pool.
     A block may just have been found, or the node that gave the list lists mined transactions,
     which every honest node then serves until the budget is gone. The rest of it is not read:
     another node's list comes first. That can ask nodes for more than one list costs, so it
     is for mined ids only, within the same budget (approved by Aqua, 2026-12-22). With no
     rest left there is nothing to save, and no other node is asked. */
  let stale = false;
  /* A list that has given no transaction by `giveUpAt` is left too, whatever its batches cost:
     refusals that state no size take up to 8 MB each, and six of them the whole budget. */
  const late = () => Date.now() >= (out.length === 0 ? giveUpAt : deadline);

  for (let offset = 0; offset < capped.length;) {
    if (out.length === 0 && (late() || list.idsVerdict === 'outvoted')) {
      stale = true;
      read.firstBatch = plan.most; // these may have been the pool's own: the next list starts there
    }
    if (stale || list.idsVerdict === 'outvoted' || late() || plan.refusals >= TX_BATCH_REFUSALS_MAX) break;
    const chunk = capped.slice(offset, offset + txBatchSize(plan, out));
    const ordered = batchNodeOrder(candidateNodes, plan, unsupportedState, nowMs);
    let chunkDone = false;
    let tooLong = 0; // nodes that answered THIS batch over the cap

    for (const node of ordered) {
      if (late() || tooLong >= TX_BATCH_TOO_LONG_NODES || plan.refusals >= TX_BATCH_REFUSALS_MAX) break;
      const clock = listClock(deadline, read.beginMs);
      try {
        const res = await fetchImpl(`${node}/get_transactions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ txs_hashes: chunk, decode_as_json: true }),
          signal: clock.signal,
        });
        clock.begun();
        if (res.status === 404) {
          recordUnsupportedEndpoint(unsupportedState, node, '/get_transactions', nowMs, warnImpl);
          markUp(node);
          continue;
        }
        if (!res.ok) {
          markDown(node);
          warnNode(warnImpl, node, '/get_transactions', `http-${res.status}`);
          continue;
        }
        const j = await readTxBatch(res, clock.signal);
        const txs = Array.isArray(j?.txs) ? j.txs : null;
        if (!txs) {
          markDown(node);
          warnNode(warnImpl, node, '/get_transactions', 'bad-shape');
          continue;
        }
        clearUnsupportedEndpoint(unsupportedState, node, '/get_transactions');
        markUp(node);
        for (let k = 0; k < txs.length; k++) {
          const raw = txs[k];
          if (!raw || typeof raw !== 'object') continue;
          /* Skip transactions confirmed into a block between /get_transaction_pool_hashes
             and /get_transactions so we never publish a mined tx as unconfirmed. */
          if (raw.in_pool === false) continue;
          const fallbackHash = txs.length === chunk.length ? chunk[k] : null;
          const entry = hydratedTxToPoolEntry(raw, fallbackHash);
          if (!entry.id_hash || seen.has(entry.id_hash)) continue;
          seen.add(entry.id_hash);
          out.push(entry);
        }
        chunksSucceeded++;
        list.answeredBy.add(node);
        plan.first = TX_BATCH_SIZE;
        /* An answer covers as many ids as it accounts for: with some left over the list is a
           part. One that covers none leaves the order in which nodes are asked as it was. */
        const accounted = txs.length + (Array.isArray(j.missed_tx) ? j.missed_tx.length : 0);
        covered += Math.min(chunk.length, accounted);
        if (accounted === 0 && plan.refusals > 0) plan.refusedBy.add(node);
        stale = offset + chunk.length < capped.length && 2 * txs.filter((t) => t?.in_pool === false).length > chunk.length;
        chunkDone = true;
        break;
      } catch (err) {
        markDown(node);
        const why = classifyFetchError(err);
        warnNode(warnImpl, node, '/get_transactions', why);
        if (why === 'body-too-large') {
          tooLong++;
          plan.refusals++;
          plan.refusedBy.add(node);
        }
      } finally {
        clock.stop();
      }
    }

    if (!chunkDone && tooLong > 0 && chunk.length > TX_BATCH_MIN) {
      plan.most = Math.max(TX_BATCH_MIN, Math.floor(chunk.length / 2));
      continue; // the same ids again, half as many
    }
    if (!chunkDone && chunksSucceeded === 0) return null;
    offset += chunk.length;
  }

  return chunksSucceeded > 0 ? { entries: out, covered, stale } : null;
}

/* The restricted path: one node's ids, then their transactions in batches. Null when no list can
   stand. Those that others contradict and those a block has overtaken go to `read.asides`. */
async function fetchRestrictedPool(
  candidateNodes,
  deadline,
  fetchImpl,
  markDown,
  markUp,
  unsupportedState,
  nowMs,
  warnImpl,
  read,
) {
  const ordered = endpointNodeOrder(candidateNodes, '/get_transaction_pool_hashes', unsupportedState, nowMs);
  /* A list has half of the time left to give its first transaction, then the next node's is
     asked for (approved by Aqua, 2026-12-22). It may have been the pool's own on slow nodes, so
     it comes back at the end, with all of the time still left. */
  const queue = ordered.map((node) => ({ node, left: null }));
  while (queue.length > 0) {
    if (Date.now() >= deadline) break;
    const { node, left } = takeNext(queue, (q) => read.sizes.isSilent(q.node));
    const { hashes, begunMs } = left ? { hashes: left } : await fetchPoolHashesJson(
      node, deadline, fetchImpl, markDown, markUp, unsupportedState, nowMs, warnImpl, read.beginMs,
    );
    if (hashes === null) continue;
    const list = { idsVerdict: null, answeredBy: new Set() };
    let hydrated = { entries: [], covered: 0, stale: false };
    if (hashes.length > 0) {
      /* What the others make of the list is asked beside its first batch, so that slow nodes lose
         no time to it. Once they contradict it, it is left when the batch that is running is done. */
      read.sizes.judge(hashes.length, new Set([node])).then((verdict) => {
        list.idsVerdict = verdict;
        if (verdict === 'outvoted') read.doubted.add(node);
      });
      const hydrateOrder = [node, ...candidateNodes.filter(n => n !== node)];
      const giveUpAt = left ? deadline : (Date.now() + deadline) / 2;
      hydrated = await hydratePoolHashes(
        hashes, hydrateOrder, deadline, fetchImpl, markDown, markUp, unsupportedState, nowMs, warnImpl, read, giveUpAt, list,
      );
      if (!left && list.idsVerdict !== 'outvoted' && !hydrated?.entries.length && Date.now() >= giveUpAt) queue.push({ node, left: hashes });
      if (hydrated === null) continue;
    }
    const { entries, covered, stale } = hydrated;
    const size = entries.length + hashes.length - covered; // what was read and what was left unread
    const makers = new Set(size === hashes.length ? [node] : [node, ...list.answeredBy]);
    /* Null for a list a block has overtaken: what was made of its ids is all there is. */
    const verdict = list.idsVerdict === 'outvoted' || (size === 0 && read.poolTooBig()) ? 'outvoted' : stale ? null : await read.sizes.judge(size, makers);
    const stands = listStands(verdict);
    /* The batches made it another list than the one the ids gave, and that one does not stand. */
    if (!stands && size !== hashes.length) for (const n of list.answeredBy) read.doubted.add(n);
    if (entries.length === 0 && !(stands && size === 0)) continue; // a part with nothing in it is no list
    const from = [...list.answeredBy].every((n) => n === node) ? node : null; // whose rows they are, when they are one node's
    const answer = { transactions: entries, from, begunMs, source: 'hashes+txs', hashes, hashes_total: hashes.length, hashes_read: covered, size, verdict, list };
    if (stands || verdict === 'unsure') return answer;
    read.asides.push(answer);
  }
  return null;
}

/* Takes the next one out of `queue`: the first that is not `last`, or else the first. */
function takeNext(queue, last) {
  return queue.splice(Math.max(0, queue.findIndex((q) => !last(q))), 1)[0];
}

function dedupeNodes(list) {
  const seen = new Set();
  const out = [];
  for (const n of list) {
    if (n && !seen.has(n)) { seen.add(n); out.push(n); }
  }
  return out;
}

/* ── the light reading (XMRIRISH-20261224-45) ──────────────────────────────

   A whole list costs a node 5.4 bytes for each byte of the pool, every 3 seconds, and nearly all of
   it was there the last time. So sharedPool holds the rows of the last whole list. Until it is
   WHOLE_EVERY_MS old it asks the node that gave them for its ids alone, and for the transactions
   among them that it does not hold.

   Held is `{ node, at, source, nodesSay, parts, late, restUntil }`: whose rows, since when, by which
   way they were read (`pool_source`), what was said of the nodes, and by id each row with its counts.
   After a reading that nothing can be read on from `node` is null, and only the last two are held.
   All of it is one node's word, so where that is set aside every row goes with it. What depends on the
   moment is worked out for each reading (partNow). `relayed`, `do_not_relay` and `kept_by_block` are as
   they were when the row was read.

   It stands only where all is plain (readNewOnly). Everything else is read whole, in what is left of
   the same CASCADE_BUDGET_MS. LIGHT_MS is what a light reading may take of that, a little more than the
   turn of the node that is asked for its stats, so that one that is silent is known by then. The ids
   have LIGHT_IDS_MS of it: they are a short answer, and the first sign that their node is still up.
   What it took is taken off the time in which a node must begin each answer of the whole reading
   (`beginMs`). Where nodes are slower than that, an attempt would only cost time. So the rows of one
   that took longer than LIGHT_IDS_MS to begin its list are not held, and after two attempts in a row
   that ran out of their time (`late`) none is made for LIGHT_REST_MS. */
const WHOLE_EVERY_MS = 5 * 60_000;
const LIGHT_MS = 3000;
const LIGHT_IDS_MS = 1500;
const LIGHT_REST_MS = 60_000;

/* Whether what is held may be read on from. The row that it shows last is not older than
   WHOLE_EVERY_MS: a reading takes up to CASCADE_BUDGET_MS and is good for POOL_GOOD_FOR seconds.
   `nodesSay` changes when a node that refused its list, or gave an empty one, is due to be asked for
   it again: a whole reading does that. */
function mayReadLight(known, allNodes, unsupportedState, nowMs, nodesSay) {
  if (!known?.node) return false;
  const age = nowMs - known.at;
  return age >= 0 && age < WHOLE_EVERY_MS - CASCADE_BUDGET_MS - POOL_GOOD_FOR * 1000 && nowMs >= known.restUntil &&
    allNodes.includes(known.node) && !isNodeCold(known.node) && known.nodesSay === nodesSay &&
    !['/get_transaction_pool_hashes', '/get_transactions'].some((path) => isEndpointUnsupported(unsupportedState, known.node, path, nowMs));
}

/* A part whose row is out of a batch, where monerod says no weight: with the one by the network's rule,
   null where that knows none. The mark is on the part, because the row is given out. */
const withRule = (part, weight) => ({ ...part, row: { ...part.row, weight }, byRule: weight !== null });

/* A whole reading by batches with those weights. sharedPool does that, so that its rows have the same
   ones in a whole reading and in a light one. What readPool gives has none. */
function withRules({ read, leaves }) {
  if (read.poolSource !== 'hashes+txs') return { read, leaves };
  const parts = read.parts.map((part, i) => withRule(part, weightOf(decodedTx({ as_json: read.rawTxs[i].tx_json }), part.row.blob_size)));
  return { read: { ...read, parts, txs: parts.map((p) => p.row) }, leaves: leaves.node ? { ...leaves, parts: byId(parts) } : leaves };
}

const byId = (parts) => new Map(parts.map((part) => [part.row.txid, part]));

/* Whether a part is out of a record that could be read. One that could not has made-up figures in its
   row, such as a fee of 0, and is not held. */
const couldBeRead = ({ row, inputs, outputs }) => inputs !== null && outputs !== null && isCount(row.fee) && row.fee > 0 && row.blob_size > 0;

/* A held part as it is now. */
const partNow = (part, tiers, firstSeenHere) => ({ ...part, row: { ...part.row, first_seen_here: firstSeenHere, fee_tier: feeTier(part.row.fee_rate, tiers) } });

/** The parts of the transactions `ids` out of one node's answer, by id, without those that it says are
 *  mined. Null unless it has each of them, once, and those in the pool can be read. */
function newParts({ txs }, ids) {
  if (!Array.isArray(txs) || txs.length !== ids.length) return null;
  const missing = new Set(ids);
  const parts = new Map();
  for (const raw of txs) {
    const facts = txWeightFacts(raw);
    if (!facts || !missing.delete(facts.hash) || typeof raw.in_pool !== 'boolean') return null;
    if (!raw.in_pool) continue;
    const part = withRule(poolTxParts(hydratedTxToPoolEntry(raw), null, null), facts.weight);
    if (!couldBeRead(part)) return null;
    parts.set(facts.hash, part);
  }
  return parts;
}

/** The pool as the node that gave the held rows lists it now, or null: then it is read whole. It takes
 *  at most TX_BATCH_SIZE ids that are not held, an answer that accounts for each of them, and the other
 *  nodes, who must not contradict it: not the list, and not what is left of it without the mined ones.
 *  An empty one has to be confirmed. `askIds(node)` gives its ids and until when the rest may take.
 *  `sizes` and `doubted` are the whole reading's own, so nobody is asked twice. */
async function readNewOnly({ node, parts: held }, askIds, markDown, { sizes, doubted }) {
  const { hashes, until: deadline } = await askIds(node);
  if (hashes === null) return null;
  const ids = [...new Set(hashes)];
  const unknown = ids.filter((id) => !held.has(id));
  if (unknown.length > TX_BATCH_SIZE) return null;
  let read = new Map();
  if (unknown.length > 0) {
    let answered = false;
    read = null;
    await askForTxs(unknown, { order: [node], nodeMs: NODE_ANSWER_MS, deadline, read: readTxBatch, markDown }, (answer) => {
      answered = true;
      read = newParts(answer, unknown);
      return true;
    });
    if (answered && read === null) doubted.add(node);
    if (read === null) return null;
  }
  const parts = new Map(ids.map((id) => [id, held.get(id) ?? read.get(id)]).filter(([, part]) => part));

  let verdict = null;
  for (const n of new Set([ids.length, parts.size])) {
    verdict = null;
    await waitFor([sizes.judge(n, new Set([node])).then((v) => { verdict = v; })], deadline - Date.now());
    if (verdict === 'outvoted') doubted.add(node);
    if (!listStands(verdict) || (n === 0 && verdict !== 'agreed')) return null;
  }
  /* A row that is held does not say that a second transaction has since tried to spend the same. The
     stats count those that a node knows of. */
  const doubleSpends = sizes.statsFor(parts.size)?.pool_stats?.num_double_spends;
  if (isCount(doubleSpends) && doubleSpends !== [...parts.values()].filter((p) => p.row.double_spend_seen === true).length) return null;
  return { parts, from: node, source: 'hashes+new', hashes_total: parts.size, hashes_read: parts.size, size: parts.size, verdict };
}

// ── Route handlers ────────────────────────────────────────────────────────

/* ONE pool read, several shapes (D5). readPool runs the cascade — get_info, the
   pool list (direct or restricted), pool stats and the fee estimate, all in one
   Promise.all — and builds the rows. shapeMempool turns that into
   /api/xmr/mempool's payload, unchanged; shapeQueue and shapeSeat (below) turn
   the SAME read into the queue model's. The shapes ask nothing. An ordinary read
   asks one node for each of the four. Where a second node does not hold as many
   transactions as the list has, it asks more of them for their size, and
   sometimes the next one for its list (S-04, newPoolSizes).

   readPool always reads whole: the recorder calls it. */
async function readPool(deps = {}) {
  return (await readPoolFrom(null, deps)).read;
}

/** `{ read, leaves }`: a reading, and what the next one may read on from (`known`, see the light reading
 *  above). Only sharedPool hands that in, and then without `deps`. */
async function readPoolFrom(known, deps = {}) {
  const rpcImpl = deps.rpc || rpc;
  const rpcHttpImpl = deps.rpcHttp || rpcHttp;
  const nodesImpl = deps.nodes || nodes;
  const fetchImpl = deps.fetch || fetch;
  const markDown = deps.markNodeDown || markNodeDown;
  const markUp = deps.markNodeUp || markNodeUp;
  const emptyState = deps.emptyPoolState || EMPTY_POOL;
  const unsupportedState = deps.unsupportedState || UNSUPPORTED_ENDPOINTS;
  const firstSeenState = deps.firstSeenState || FIRST_SEEN;
  const warnImpl = deps.warn || console.warn;
  const nowMs = deps.now ?? Date.now();

  const allNodes = nodesImpl();
  const directCandidates = [];
  const knownRestricted = [];
  for (const n of allNodes) {
    (isEndpointUnsupported(unsupportedState, n, '/get_transaction_pool', nowMs)
      ? knownRestricted
      : directCandidates).push(n);
  }
  const directOrdered = poolNodeOrder(directCandidates, emptyState, nowMs);
  const saidOfNodes = () => JSON.stringify([listEmptyPoolNodes(emptyState, nowMs), listUnsupportedNodes(unsupportedState, '/get_transaction_pool', nowMs)]);
  const held = mayReadLight(known, allNodes, unsupportedState, nowMs, saidOfNodes()) ? known : null;
  const deadline = Date.now() + CASCADE_BUDGET_MS;

  /* What the other nodes hold. The first question goes to a node that neither path starts with, as
     long as there is one that is up. A node that gives no stats is marked down only when get_info
     fails as well, and one that has been marked down for its silence is not marked again. */
  const askOne = (node, question, last) => ({
    nodes: () => [node], fetch: fetchImpl, unsupportedState, signal: question.cut.signal,
    markNodeDown: (n) => { if (last && !question.late) markDown(n); },
    markNodeUp: markUp,
    warn: (...args) => { if (!question.late) warnImpl(...args); },
  });
  const [lister, nextLister] = [directOrdered[0], knownRestricted[0]].filter(Boolean);
  const sizes = newPoolSizes(
    [...allNodes].sort((a, b) => (a === nextLister) - (b === nextLister)), held?.node ?? lister, deadline,
    async (node, question) => rpcHttpImpl('/get_transaction_pool_stats', null, askOne(node, question, false)),
    async (node, question) => rpcImpl('get_info', {}, askOne(node, question, true)),
    (node) => { markDown(node); warnNode(warnImpl, node, '/get_transaction_pool_stats', 'timeout'); },
  );

  /* The nodes that answered /get_transaction_pool over the cap in THIS read. */
  const overCapNodes = [];
  const poolTooBig = () => overCapNodes.length >= OVER_CAP_POOL_ANSWERS_MAX;
  /* What the whole read knows. `doubted`: the nodes whose word made a list that was set aside, asked
     last for batches. `asides`: those lists, for when no other works. `poolTooBig`: an empty list of
     ids is not believed after OVER_CAP_POOL_ANSWERS_MAX answers over the cap, whatever anybody holds:
     those nodes have just shown a pool that is anything but empty. `beginMs`: how long a node may take
     to begin its answer. After a light reading it is less by what that took, so that a silent one
     leaves the next as much time as it always did. */
  const forBatches = { overCapNodes, poolTooBig, sizes, firstBatch: TX_BATCH_SIZE, doubted: new Set(), asides: [], beginMs: NODE_LIST_MS };

  /* After a light reading that came to nothing its node is asked last when it is down or in doubt
     since. When it was only too slow it keeps its place, and without one the order is as it was. */
  const setBack = (n) => n === held?.node && (isNodeCold(n) || forBatches.doubted.has(n));
  const inPlace = (list) => [...list].sort((a, b) => setBack(a) - setBack(b));

  let { late, restUntil } = known ?? { late: 0, restUntil: 0 };
  const firstPoolAttempt = (async () => {
    if (held) {
      const begun = Date.now();
      let until = Math.min(deadline, begun + LIGHT_IDS_MS);
      const isLate = () => until - Date.now() < 50; // a timer may be a little early
      const setAside = (node) => { if (!isLate()) markDown(node); }; // cut off here, it is slow and not down
      const askIds = async (node) => {
        const { hashes } = await fetchPoolHashesJson(node, until, fetchImpl, setAside, markUp, unsupportedState, nowMs, warnImpl);
        if (hashes) until = Math.min(deadline, begun + LIGHT_MS);
        return { hashes, until };
      };
      const pool = await readNewOnly(held, askIds, setAside, forBatches);
      if (pool) { late = 0; return { pool, restrictedAlive: [] }; }
      if (isLate() && ++late > 1) restUntil = nowMs + LIGHT_REST_MS;
      forBatches.beginMs -= Date.now() - begun;
    }
    /* Every cascade node is already known to 404 on /get_transaction_pool inside
       its warm cooldown window — skip the guaranteed 404 round trips and run the
       restricted-RPC path directly alongside get_info / pool_stats / fee_estimate. */
    if (directOrdered.length === 0) {
      return {
        pool: await fetchRestrictedPool(inPlace(knownRestricted), deadline, fetchImpl, markDown, markUp, unsupportedState, nowMs, warnImpl, forBatches),
        restrictedAlive: [],
      };
    }
    const restrictedAlive = [];
    const queue = inPlace(directOrdered);
    while (queue.length > 0) {
      if (Date.now() >= deadline || poolTooBig()) break;
      const node = takeNext(queue, sizes.isSilent);
      if (setBack(node) && knownRestricted.length + restrictedAlive.length > 0) continue; // first the ids of those that refuse their list
      const res = await fetchPoolJson(
        node, deadline, fetchImpl, markDown, markUp, unsupportedState, nowMs, warnImpl, forBatches.beginMs,
      );
      if (res.status === 404) { restrictedAlive.push(node); continue; }
      if (res.overCap) overCapNodes.push(node);
      if (res.data === null) continue;
      const transactions = Array.isArray(res.data.transactions) ? poolRows(res.data.transactions) : undefined;
      const size = transactions?.length ?? 0;
      if (size > 0) emptyState.delete(node);
      const verdict = await sizes.judge(size, new Set([node]));
      /* monerod leaves `transactions` out when its pool is empty. Without the field that is
         believed only when another node holds none either. */
      const answer = { transactions: transactions ?? (verdict === 'agreed' ? [] : undefined), from: node, begunMs: res.begunMs, source: 'pool', hashes_total: size, hashes_read: size, size, verdict };
      if (listStands(verdict) || (verdict === 'unsure' && size > 0)) return { pool: answer, restrictedAlive };
      if (size === 0) { recordEmptyPoolNode(emptyState, node, sizes.statsFor(null), nowMs, warnImpl); continue; }
      forBatches.doubted.add(node);
      forBatches.asides.push(answer);
    }
    return { pool: null, restrictedAlive };
  })();

  const [info, { pool: firstPool, restrictedAlive }, feeEst] = await Promise.all([
    rpcImpl('get_info'),
    firstPoolAttempt,
    rpcImpl('get_fee_estimate'),   // p4·M9a: the tier vocabulary is the node's, fetched beside the pool it classifies
    sizes.first,                   // the batches below are sized by the stats, where the first node asked gives some
  ]);

  /* No direct /get_transaction_pool node yielded a usable list — fall back to
     the restricted-RPC hashes + batched /get_transactions path whenever any
     node returned 404 on /get_transaction_pool (this call or within cooldown),
     or OVER_CAP_POOL_ANSWERS_MAX nodes answered it over the cap, unless the
     warm-path attempt already exhausted the restricted cascade. */
  let pool = firstPool;
  if (pool === null && directOrdered.length > 0 && (poolTooBig() || restrictedAlive.length > 0 || knownRestricted.length > 0)) {
    /* After the restricted nodes, the order that holds NOW, not the one this read began with: a
       node that failed on the way here would otherwise be asked first again and could use up the
       budget. So the warm ones, then the over-cap ones (they answer, but may be streaming without
       end), then those that are down. */
    const restrictedCandidates = inPlace(dedupeNodes([
      ...restrictedAlive,
      ...knownRestricted,
      ...allNodes.filter(n => !isNodeCold(n) && !overCapNodes.includes(n)),
      ...overCapNodes,
      ...allNodes,
    ]));
    pool = await fetchRestrictedPool(
      restrictedCandidates, deadline, fetchImpl, markDown, markUp, unsupportedState, nowMs, warnImpl, forBatches,
    );
  }
  await sizes.anyStats; // somebody's, for the figures below
  sizes.close();

  /* No list can stand, so the best of those set aside is a part: the one nearest to the size two
     nodes agree on, or the longest. */
  const agreedSize = sizes.agreedSize();
  if (pool === null && forBatches.asides.length > 0) {
    const gap = (list) => (agreedSize === null ? -list.transactions.length : Math.abs(agreedSize - list.size));
    pool = forBatches.asides.reduce((a, b) => (gap(b) < gap(a) ? b : a));
  }
  const poolSource = pool?.source ?? null;
  /* Nobody can tell whether this list is the pool, or two nodes say it is not. */
  const doubtful = pool !== null && !listStands(pool.verdict ?? pool.list.idsVerdict);

  /* The pool's own aggregate, from a node that holds as many as the pool does: as this read found,
     or as two nodes say. Nobody's when no two do. Without a list it is what the first node that
     gave any says. */
  const holds = doubtful ? agreedSize : pool?.size ?? null;
  const poolStats = (doubtful && holds === null ? null : sizes.statsFor(holds))?.pool_stats || {};
  const reportedTxCount = typeof poolStats.txs_total === 'number' && Number.isFinite(poolStats.txs_total)
    ? poolStats.txs_total
    : null;
  const reportedBytes = typeof poolStats.bytes_total === 'number' && Number.isFinite(poolStats.bytes_total)
    ? poolStats.bytes_total
    : null;
  const reportedFees = typeof poolStats.fee_total === 'number' && Number.isFinite(poolStats.fee_total)
    ? poolStats.fee_total
    : null;
  const tiers = Array.isArray(feeEst?.fees) && feeEst.fees.length === 4 ? feeEst.fees : null;
  const nowS = Math.floor(nowMs / 1000);
  const rawTxs = Array.isArray(pool?.transactions) ? pool.transactions : null;
  const light = pool?.parts ?? null;
  const listAvailable = rawTxs !== null || light !== null;
  /* Never from a failed poll, and never from a part alone: an id that was listed but not read
     is still in the pool, and dropping it would date it anew on the next whole read. Nor from a
     list in doubt: one that is short would do the same to every transaction it leaves out. */
  const readInPart = poolSource === 'hashes+txs' && pool.hashes_read < pool.hashes_total;
  const listed = light ? [...light.keys()] : rawTxs && [...rawTxs.map(t => t.id_hash), ...(readInPart ? pool.hashes : [])];
  if (listed && !doubtful) noteFirstSightings(firstSeenState, listed, nowS);
  const seenHere = (id) => firstSeenState.seen.get(id) ?? null;
  const parts = light
    ? [...light].map(([id, part]) => partNow(part, tiers, seenHere(id)))
    : (rawTxs ?? []).map(t => poolTxParts(t, tiers, seenHere(t.id_hash)));
  const txs = parts.map(p => p.row);

  /* Provenance for arrival times:
     • 'hashes+txs' never receives node receive_time (restricted /get_transactions
       leaves received_timestamp at 0), so ages come from FIRST_SEEN (`first_seen`).
     • Direct 'pool' reports 'node' when at least one tx carried a real post-genesis
       receive_time, else 'first_seen' when txs are present without node clocks.
     • A light reading says what a whole one by the way of the last one would. Rows with a
       node clock are not held: one out of a batch would lack it. */
  let receiveTimeSource = null;
  const way = light ? held.source : poolSource;
  if (way === 'hashes+txs') {
    receiveTimeSource = 'first_seen';
  } else if (way === 'pool') {
    const hasNodeTime = txs.some(t => typeof t.receive_time === 'number' && t.receive_time >= MONERO_GENESIS_S);
    receiveTimeSource = hasNodeTime ? 'node' : (txs.length > 0 ? 'first_seen' : null);
  }

  /* Did the read cover the whole pool? Not when nobody could tell or two nodes hold another
     number (I-07), and not when ids that were listed are unread: the restricted path hydrates at
     most MAX_RESTRICTED_HYDRATE_TXS of them inside CASCADE_BUDGET_MS. Null when no list was read.
     `hashesTotal` is the size of a pool read in part: how many ids the list has where it stands,
     else what two other nodes hold, and null where no two agree. Never one node's word. */
  const poolComplete = pool === null ? null : !doubtful && pool.hashes_read >= pool.hashes_total;
  const hashesTotal = pool === null ? null : doubtful ? agreedSize : pool.hashes_total;

  const read = {
    info, poolStats, tiers, nowMs, nowS,
    rawTxs, listed, parts, txs, listAvailable, poolSource, receiveTimeSource, poolComplete, hashesTotal,
    reportedTxCount, reportedBytes, reportedFees,
    emptyState, unsupportedState, firstSeenState,
  };
  /* What the next reading may read on from: a list that stands, read to its end, all of it one node's
     that is quick, each record of it one that could be read, and none with an arrival time of the
     node's own. Whether a node gives those an empty list does not say. */
  if (light) return { read, leaves: { ...held, parts: light, late } };
  const canBeHeld = listAvailable && poolComplete && pool.from && pool.begunMs <= LIGHT_IDS_MS &&
    receiveTimeSource === 'first_seen' && parts.every(couldBeRead);
  if (!canBeHeld) return { read, leaves: { node: null, late, restUntil } };
  return { read, leaves: { node: pool.from, at: nowMs, source: poolSource, nodesSay: saidOfNodes(), parts: byId(parts), late, restUntil } };
}

/* /api/xmr/mempool's payload from one read. Byte-for-byte the shape
   handleMempool returned before D5 split the read out of it;
   api/_tests/verify-queue.mjs pins it deep-equal on golden fixtures. */
function shapeMempool(read) {
  const {
    info, poolStats, tiers, nowMs, nowS, txs, listAvailable, poolSource, receiveTimeSource,
    reportedTxCount, reportedBytes, reportedFees, emptyState, unsupportedState, firstSeenState,
    poolComplete, hashesTotal,
  } = read;

  /* A PART IS NEVER PASSED OFF AS THE WHOLE (I-05). The ids-and-batches path stops at
     MAX_RESTRICTED_HYDRATE_TXS or when its time is up, and what it has by then is no
     sample of the pool: it is the first ids one node listed. Nor is a list the pool when
     two other nodes contradict its size, or nobody can tell (I-07). So on a partial read
     the count is how many ids were listed, or what those two hold, or null; a total is a
     node's own or null; and whatever could only be worked out from the part (tiers, next
     block, median, p98) is null.
     `recent_txs` still lists what was read. The answer then carries
     `pool_complete: false`; on a whole read the field is absent. */
  const partial = listAvailable && poolComplete === false;
  const whole = listAvailable && !partial;

  // Fee histogram — one bucket per NODE tier, or null when the node gave no
  // tiers or when the tx list failed (never publish all-zero buckets for an
  // unavailable list) or is only a part.
  const buckets = { slow:[], normal:[], fast:[], fastest:[] };
  let untiered = 0;
  txs.forEach(t => { if (t.fee_tier) buckets[t.fee_tier].push(t); else untiered++; });
  const feeHistogram = whole && tiers ? FEE_TIER_LABELS.map((key, k) => ({
    fee_rate_min: k === 0 ? 0 : tiers[k],
    fee_rate_max: k === 3 ? null : tiers[k + 1],
    tx_count: buckets[key].length,
    bytes: buckets[key].reduce((s,t) => s + t.blob_size, 0),
    label: key.toUpperCase(),
    color: FEE_TIER_COLORS[key],
  })) : null;

  // Projected block. `reportedLimit` is null when the node didn't tell us the
  // dynamic block weight limit; the packing loop still needs a bound, so it uses
  // the 600 KB protocol floor, but we never PUBLISH that floor as if the node had
  // reported it — bytes_limit / fill_pct go null instead. When the pool list
  // itself failed or is only a part, projected_block is null (never 0 txs).
  let projectedBlock = null;
  if (whole) {
    const reportedLimit = info?.block_weight_limit ?? null;
    const blockLimit = reportedLimit || 600000;
    const sorted = [...txs].sort((a,b) => b.fee_rate - a.fee_rate);
    const inBlock = []; let projBytes = 0;
    const tierBytes = { slow:0, normal:0, fast:0, fastest:0 };
    for (const t of sorted) {
      if (projBytes + t.blob_size > blockLimit) break;
      inBlock.push(t);
      projBytes += t.blob_size;
      if (t.fee_tier) tierBytes[t.fee_tier] += t.blob_size;
    }
    const projFees = inBlock.reduce((s,t) => s + t.fee, 0);
    const rates = inBlock.map(t => t.fee_rate).sort((a,b) => a-b);
    const medRate = rates[Math.floor(rates.length/2)] || 0;

    projectedBlock = {
      tx_count: inBlock.length,
      bytes: projBytes,
      bytes_limit: reportedLimit,
      fill_pct: reportedLimit ? Math.round((projBytes/reportedLimit)*100) : null,
      total_fees: projFees,
      median_fee_rate: medRate,
      fee_tiers: tiers ? tierBytes : null,
    };
  }

  const allRates = whole ? txs.map(t => t.fee_rate).sort((a,b) => a-b) : [];
  const medianFeeRate = whole ? (allRates[Math.floor(allRates.length/2)] || 0) : null;
  const p98FeeRate = whole ? (allRates[Math.floor(allRates.length*0.98)] || 0) : null;

  return {
    /* Null when the pool list failed (never 0 — 0 means a genuinely empty pool), and on a part
       whose size no two nodes give. */
    tx_count: partial ? hashesTotal : listAvailable ? txs.length : null,
    tx_count_reported: reportedTxCount,
    pool_list: listAvailable ? 'ok' : 'unavailable',
    bytes_total: reportedBytes ?? (whole ? txs.reduce((s,t) => s+t.blob_size, 0) : null),
    fees_total: reportedFees ?? (whole ? txs.reduce((s,t) => s+t.fee, 0) : null),
    fee_histogram: feeHistogram,
    /* the node's own tier floors, pcn/B, slow → fastest — the vocabulary every
       `fee_tier` above and every bucket in `fee_histogram` is keyed on */
    fee_tiers: tiers,
    /* txs no tier could classify because the node gave no estimate */
    untiered_tx_count: whole ? untiered : null,
    recent_txs: listAvailable ? txs.slice(0,100) : null,
    projected_block: projectedBlock,
    median_fee_rate: medianFeeRate,
    p98_fee_rate: p98FeeRate,
    /* the node's aggregate, from /get_transaction_pool_stats: null, never 0,
       when it did not report one — 0 would read as "the oldest tx is brand new" */
    oldest_tx_age_seconds: poolStats.oldest ? nowS - poolStats.oldest : null,
    /* when this instance began watching the pool (unix s); a row whose
       first_seen_here is null was already present then, or the poll that would
       have stamped it has not happened */
    first_seen_since: firstSeenState.since,
    /* provenance: 'pool' (direct /get_transaction_pool), 'hashes+txs'
       (restricted-RPC /get_transaction_pool_hashes + batched /get_transactions)
       or 'hashes+new' (the ids, and only the transactions that were not known yet),
       plus where per-tx arrival times came from ('node' vs 'first_seen') */
    pool_source: poolSource,
    receive_time_source: receiveTimeSource,
    /* public-default cascade nodes currently recorded as returning an empty
       /get_transaction_pool list despite non-empty pool_stats */
    empty_pool_nodes: listEmptyPoolNodes(emptyState, nowMs),
    /* public-default cascade nodes currently recorded as returning HTTP 404
       (restricted RPC) on /get_transaction_pool, under the same redaction rule */
    restricted_pool_nodes: listUnsupportedNodes(unsupportedState, '/get_transaction_pool', nowMs),
    ...(partial ? { pool_complete: false } : {}),
  };
}

async function handleMempool(deps = {}) {
  return shapeMempool(await readPool(deps));
}

/* ── The mempool queue model (D5, XMRIRISH-20261221-21) ────────────────────

   Two routes, read from the SAME pool read as /api/xmr/mempool (readPool):
   they ask the nodes nothing of their own. The model itself is api/_queue.js — pure, and
   a PROJECTION under stated assumptions; nothing below is the node's own
   statement, and the node-reported fields beside it are passed through
   untouched.

   GET /api/xmr/mempool/queue            query keys: the path only
     { pool_list,            'ok' | 'unavailable'
       pool_source,          'pool' | 'hashes+txs' | 'hashes+new' | null   (as /mempool)
       receive_time_source,  'node' | 'first_seen' | null   (as /mempool)
       pool_complete,        true when the read covered the whole pool, as far
                             as the other nodes can tell; false when it is a
                             part: two of them agree on another size, nobody
                             can tell which size is right (I-07), or only some
                             of the ids were read (MAX_RESTRICTED_HYDRATE_TXS,
                             the deadline); null when no list was read
       tip_height,           the newest block when the pool was read, as one
                             node gave it; null when none did. A hint that a
                             block took what has just left, never to be shown
                             as the chain's height: that is /tip's (I-08)
       model: {              null when the node reported no block_weight_limit
         rule, source_ref,   what the projection is, and where the rule is
         median_weight,      the node's block_weight_limit ÷ 2
         max_weight,         2 × median_weight − 600
         base_reward,        piconero; the one constant (tail emission)
         ref_weight,         the phantom transaction `tiers` places, bytes
         weight_source,      'node' | 'rule' | 'blob_size' | 'mixed' — where the
                             seated rows' weights came from: 'rule' is worked out
                             from the transaction (_weights.js), 'mixed' is more
                             than one of these (null: no seated row)
         tiebreak,           'node' | 'first_seen' | 'txid' — the weakest
                             source any seated row's tie-break fell to: 'txid'
                             when at least one row had no receive time at all
         assumptions: [...] },
       txs_total,            every row the read returned, left-out rows included
       txs_listed,           rows in `txs`
       truncated,            more seated rows than QUEUE_LIST_MAX
       excluded_double_spend, rows flagged double_spend_seen: in no block, no seat
       excluded_incomplete,  rows with no usable weight or fee: in no block, no
                             seat (0 on every node measured)
       txs: [                seat order — index + 1 IS the seat; at most
                             QUEUE_LIST_MAX rows. The model always runs over
                             every row, so blocks / beyond / tiers stay exact
                             when `truncated` is true.
         { txid,
           weight,           the node's weight, else the rule's, else its blob_size
           fee,              piconero
           fee_rate,         fee ÷ weight — the ordering key (NOT /mempool's
                             fee ÷ blob_size, which differs where weight does)
           fee_tier,         that rate against the node's four floors, or null
           inputs, outputs,  as parsed; null when the node gave no vin / vout
           seen,             unix s used for the tie-break: the node's
                             receive_time, else this instance's first sighting,
                             else null
           block } ],        1..8, or null past the eighth / when model is null
       blocks: [             always eight; null when model is null
         { index, tx_count, weight,
           fees,             piconero (a JSON number below 2^53)
           fee_rate_floor,   lowest fee ÷ weight in the block; null if empty
           fee_rate_median,  element floor(n/2) of the ascending rates, the
                             convention projected_block already publishes
           fill_pct,         weight ÷ median_weight × 100, one decimal
           over_median,      weight > median_weight
           penalty } ],      base_reward − reward(weight), piconero
       beyond: { tx_count, weight },   seated rows past the eighth block
       tiers: [              null when the node gave no usable fee estimate
         { tier, rate,       slow · normal · fast · fastest, the node's floor
           weight_ahead,     seated weight paying that rate or more
           block } ] }       where a REF_WEIGHT tx at exactly that rate lands
     A failed pool list: pool_list 'unavailable' and every field derived from it
     null — never an empty list. Identity on every answered read:
       Σ blocks.tx_count + beyond.tx_count + excluded_double_spend
         + excluded_incomplete === txs_total.

   GET /api/xmr/mempool/seat/<txid>      64 hex characters, else 400
     { txid, pool_list, pool_complete,
       in_pool,              true · false · null (not found in a read that
                             covered only part of the pool: unknown)
       seat, block,          as in /queue; null when not seated
       weight_ahead,         seated weight ahead of it in the order
       txs_total,
       excluded,             'double_spend_seen' | 'incomplete' | null — why a
                             pending tx holds no seat
       median_weight }       null when the node reported no limit, which is
                             also why `block` is null then

   Both routes cache on the fast tier, as /mempool; a failed read takes the
   same degraded s-maxage=1 (cacheControlFor). */
const QUEUE_LIST_MAX = 1500;
const QUEUE_RULE = 'monerod fill_block_template (block version 5+): order by fee ÷ weight '
  + '(highest first), then receive time (earliest first), then txid; walk the order and accept a '
  + 'transaction only if the block stays within 2 × median − 600 and the coinbase (block reward + '
  + 'fees) does not fall below the best so far; a skipped transaction is tried again in the next block';
const QUEUE_SOURCE_REF = 'monero-project/monero release-v0.18 (v0.18.5.5): '
  + 'src/cryptonote_core/tx_pool.cpp tx_memory_pool::fill_block_template; '
  + 'src/cryptonote_basic/cryptonote_basic_impl.cpp get_block_reward; '
  + 'src/cryptonote_core/blockchain.cpp create_block_template (median = block_weight_limit ÷ 2). '
  + 'base_reward: tail emission, FINAL_SUBSIDY_PER_MINUTE × the 2-minute target (src/cryptonote_config.h)';
const QUEUE_ASSUMPTIONS = Object.freeze([
  'The median block weight does not move across the eight projected blocks.',
  'No transaction arrives in the pool while the eight blocks are built.',
  'Readiness (relay state, unlock time, missing outputs) and key-image conflicts are unknown beyond '
    + 'double_spend_seen; every other pending transaction is projected as ready to mine.',
]);

/* BigInt piconero → JSON. Below 2^53 (every block fee and penalty a real
   pool produces) a plain number; never a rounded one. */
function pcnJson(b) {
  const n = Number(b);
  return Number.isSafeInteger(n) ? n : String(b);
}

function usableTiers(tiers) {
  return Array.isArray(tiers) && tiers.length === 4 && tiers.every(t => Number.isSafeInteger(t) && t >= 0)
    ? tiers
    : null;
}

/* The projection both routes read: the node's limit halved, or null. */
function projectRead(read) {
  const limit = read.info?.block_weight_limit;
  const medianWeight = Number.isSafeInteger(limit) && limit > 0 ? Math.floor(limit / 2) : null;
  const proj = queueModel.projectQueue(read.txs, { median: medianWeight });
  return { medianWeight, ...proj };
}

function shapeQueue(read) {
  const height = read.info?.height; // of the block being worked on, one above the newest
  const tipHeight = Number.isSafeInteger(height) && height > 0 ? height - 1 : null;
  if (!read.listAvailable) {
    return {
      pool_list: 'unavailable',
      pool_source: read.poolSource,
      receive_time_source: read.receiveTimeSource,
      pool_complete: null,
      tip_height: tipHeight,
      model: null,
      txs_total: null,
      txs_listed: null,
      truncated: null,
      excluded_double_spend: null,
      excluded_incomplete: null,
      txs: null,
      blocks: null,
      beyond: null,
      tiers: null,
    };
  }

  const proj = projectRead(read);
  const { medianWeight, ordered } = proj;
  const partsByRow = new Map(read.parts.map(p => [p.row, p]));

  let model = null;
  let tiers = null;
  if (medianWeight !== null) {
    const weightsFrom = new Set();
    let noSeen = 0;
    let firstSeen = 0;
    for (const e of ordered) {
      weightsFrom.add(partsByRow.get(e.row)?.byRule ? 'rule' : e.weightFrom);
      if (e.seen === null) noSeen++;
      else if (e.seenFrom === 'first_seen') firstSeen++;
    }
    const n = ordered.length;
    model = {
      rule: QUEUE_RULE,
      source_ref: QUEUE_SOURCE_REF,
      median_weight: medianWeight,
      max_weight: 2 * medianWeight - queueModel.COINBASE_RESERVED,
      base_reward: pcnJson(queueModel.BASE_REWARD_PCN),
      ref_weight: queueModel.REF_WEIGHT,
      weight_source: n === 0 ? null : weightsFrom.size === 1 ? [...weightsFrom][0] : 'mixed',
      tiebreak: n === 0 ? null : noSeen > 0 ? 'txid' : firstSeen > 0 ? 'first_seen' : 'node',
      assumptions: [...QUEUE_ASSUMPTIONS],
    };
    const t = usableTiers(read.tiers);
    tiers = t
      ? queueModel.tierPositionsOrdered(ordered, t, { median: medianWeight, labels: FEE_TIER_LABELS })
      : null;
  }

  const listed = ordered.slice(0, QUEUE_LIST_MAX).map(e => {
    const p = partsByRow.get(e.row);
    return {
      txid: e.txid,
      weight: e.weight,
      fee: e.fee,
      fee_rate: e.rate,
      fee_tier: feeTier(e.rate, read.tiers),
      inputs: p ? p.inputs : null,
      outputs: p ? p.outputs : null,
      seen: e.seen,
      block: e.block,
    };
  });

  return {
    pool_list: 'ok',
    pool_source: read.poolSource,
    receive_time_source: read.receiveTimeSource,
    pool_complete: read.poolComplete,
    tip_height: tipHeight,
    model,
    txs_total: read.txs.length,
    txs_listed: listed.length,
    truncated: ordered.length > QUEUE_LIST_MAX,
    excluded_double_spend: proj.excluded_double_spend,
    excluded_incomplete: proj.excluded_incomplete,
    txs: listed,
    blocks: proj.blocks === null ? null : proj.blocks.map(b => ({
      index: b.index,
      tx_count: b.tx_count,
      weight: b.weight,
      fees: pcnJson(b.fees),
      fee_rate_floor: b.fee_rate_floor,
      fee_rate_median: b.fee_rate_median,
      fill_pct: Math.round((b.weight / medianWeight) * 1000) / 10,
      over_median: b.over_median,
      penalty: pcnJson(b.penalty),
    })),
    beyond: proj.beyond === null ? null : { tx_count: proj.beyond.tx_count, weight: proj.beyond.weight },
    tiers,
  };
}

/* `txid` arrives validated and lower-cased by the router. */
function shapeSeat(read, txid) {
  const out = {
    txid,
    pool_list: read.listAvailable ? 'ok' : 'unavailable',
    pool_complete: read.listAvailable ? read.poolComplete : null,
    in_pool: null,
    seat: null,
    block: null,
    weight_ahead: null,
    txs_total: null,
    excluded: null,
    median_weight: null,
  };
  if (!read.listAvailable) return out;

  const proj = projectRead(read);
  out.txs_total = read.txs.length;
  out.median_weight = proj.medianWeight;
  const e = proj.ordered.find(x => x.key === txid);
  if (e) {
    out.in_pool = true;
    out.seat = e.seat;
    out.block = e.block;
    out.weight_ahead = e.weightAhead;
    return out;
  }
  const row = read.txs.find(r => typeof r.txid === 'string' && r.txid.toLowerCase() === txid);
  if (row) {
    out.in_pool = true;
    out.excluded = row.double_spend_seen === true ? 'double_spend_seen' : 'incomplete';
    return out;
  }
  /* Not in what was read. Only a read that covered the whole pool can say
     "not pending"; a partial one cannot say either way. */
  out.in_pool = read.poolComplete === true ? false : null;
  return out;
}

async function handleMempoolQueue(deps = {}) {
  return shapeQueue(await readPool(deps));
}

async function handleMempoolSeat(txid, deps = {}) {
  return shapeSeat(await readPool(deps), txid);
}

/* ── One reading for all who ask (XMRIRISH-20261224-41) ────────────────────

   The addresses that show the pool share a reading. Who asks while one is under way waits for it, and
   who asks while it is still good gets it again. It is good for the fast tier's `s-maxage`, counted
   from its end, and an answer made of it has no more than what is left of that. So none gets older
   than one that was read for itself. With less than a whole second left the pool is read anew, and so
   it is after a reading that threw.

   Between two whole readings it is a light one (readNewOnly). `known` is what the last one has left for
   the next, null after one that threw.

   The recorder is not one of them. It calls readPool, which asks the nodes every time, and for the
   whole list. */
const POOL_GOOD_FOR = 3;
const POOL_GOOD_FOR_WITHOUT_LIST = 1;
const readPoolOnce = onceAtATime();
let lastPool = null; // { read, at, life }
let known = null;

/* A reading, to be kept: without the nodes' own rows, which are most of it and which no shape looks
   at, and with what is known of the nodes, and since when the pool is watched, as they are at its
   end. These go on changing. */
function finished({ rawTxs, listed, ...read }) {
  return {
    ...read,
    emptyState: new Map(read.emptyState),
    unsupportedState: new Map(read.unsupportedState),
    firstSeenState: { since: read.firstSeenState.since },
  };
}

/** `{ read, left }`: the shared reading, and a function that says how many seconds it is still good. */
async function sharedPool() {
  let first = false;
  const good = lastPool !== null && secondsLeft(lastPool) >= 1;
  const pool = good ? lastPool : await readPoolOnce('pool', async () => {
    first = true;
    const before = known;
    known = null;
    const { read, leaves } = withRules(await readPoolFrom(before));
    known = leaves;
    lastPool = { read: finished(read), at: Date.now(), life: read.listAvailable ? POOL_GOOD_FOR : POOL_GOOD_FOR_WITHOUT_LIST };
    return lastPool;
  });
  return { read: pool.read, left: () => (first ? pool.life : Math.max(1, secondsLeft(pool))) };
}

async function handleFees() {
  const feeEst = await rpc('get_fee_estimate');
  /* No invented tiers. The old `|| [20000, 80000, 320000, 4000000]` fallback
     published a plausible-looking fee table that no node had reported — the
     client would render fabricated numbers as live node data. Omit instead: the
     client's mappers carry the last-good value forward (map.ts `num(v, prev.x)`)
     and render "—" when nothing has ever landed. */
  const fees = Array.isArray(feeEst?.fees) && feeEst.fees.length ? feeEst.fees : null;
  if (!fees) return { tiers: null, recommended: null, slow: null, normal: null, fast: null, fastest: null };
  return {
    tiers: fees,
    recommended: fees[1] ?? null,
    slow: fees[0] ?? null, normal: fees[1] ?? null, fast: fees[2] ?? null, fastest: fees[3] ?? null,
  };
}

/* Retry an RPC call up to N times when it returns null/throws.
   The cascade itself handles upstream node failover; this layer
   handles transient network errors and brief node desyncs. */
async function rpcRetry(method, params, attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      const result = await rpc(method, params);
      if (result != null) return result;
    } catch (err) {
      if (i === attempts - 1) throw err;
    }
    /* Backoff between attempts: 100ms, 300ms, 600ms */
    await new Promise(r => setTimeout(r, 100 * (1 + i * 2)));
  }
  return null;
}

async function handleBlocks(want) {
  const info = await getVerifiedTipInfoRetry();
  if (!info?.height) return [];
  const tip = info.height - 1;
  const range = await rpcRetry('get_block_headers_range',
    { start_height: Math.max(0, tip - want + 1), end_height: tip });
  let headers = (range?.headers || []).slice();
  // dedupe by height + newest-first
  const seen = new Set(); const unique = [];
  for (const bh of headers) { if (!seen.has(bh.height)) { seen.add(bh.height); unique.push(bh); } }
  unique.sort((a, b) => b.height - a.height);
  return unique.map(bh => ({
    height: bh.height, hash: bh.hash, prev_hash: bh.prev_hash,
    timestamp: bh.timestamp, reward: bh.reward, difficulty: bh.difficulty,
    block_weight: bh.block_weight || bh.block_size,
    tx_count: bh.num_txes, pool_name: 'Unknown', pool_type: 'solo',
    /* the node's boolean, or null when it sent none — never a `false`
       nobody reported (XMRIRISH-20261221-21 §3 item 11) */
    orphan: typeof bh.orphan_status === 'boolean' ? bh.orphan_status : null,
  }));
}

/* How monerod says that there is no such block: one error for a height above its chain, one for a
   hash it does not know. (For a height, -5 is an error inside the node.) */
const NO_SUCH_HEIGHT = -2;
const NO_SUCH_HASH = -5;

/* What get_block is asked with for `ref`: `{ hash }`, `{ height }`, or null when it is neither.
   64 digits are a hash, never a height: the zero hash would be block 0. */
function blockQuery(ref) {
  if (isTxid(ref)) return { hash: ref };
  const height = /^\d+$/.test(ref) ? Number(ref) : NaN;
  return Number.isSafeInteger(height) ? { height } : null;
}

/* Whether a `get_block` result names a block. A node that is busy or wants to be paid sends one too,
   with nothing filled in and a status that is not OK. */
const namesBlock = ({ status, block_header: header }) =>
  (status === undefined || status === 'OK') && isTxid(header?.hash) && Number.isSafeInteger(header.height) && header.height >= 0;

/** The block a height or a hash names: `{ block, node }`, a node's own `get_block` result, or
 *  `{ block: null, missing }`. `missing`: there is no such block, because a node said so, because it
 *  sent another one than the one asked for, or because `ref` is neither a height nor a hash. Else
 *  nobody answered, and nothing is known. */
async function findBlock(ref) {
  const query = blockQuery(ref);
  if (query === null) return { block: null, missing: true };
  const { hash, height } = query;
  const { result, node, saidNo } = await askNodes('get_block', query, {}, { noCode: hash ? NO_SUCH_HASH : NO_SUCH_HEIGHT, isAnswer: namesBlock });
  if (!result) return { block: null, missing: saidNo };
  const header = result.block_header;
  const isIt = hash ? header.hash.toLowerCase() === hash.toLowerCase() : header.height === height;
  return isIt ? { block: result, node } : { block: null, missing: true };
}

/** /api/xmr/block/<ref> from a node's own `get_block` result. */
function shapeBlock(res) {
  const bh = res.block_header;
  // Try to identify pool from miner_tx.extra
  let pool = { name: 'Unknown', type: 'solo', url: null };
  try {
    const minerTxJson = typeof res.json === 'string' ? JSON.parse(res.json) : {};
    const extra = minerTxJson.miner_tx?.extra;
    if (extra) pool = identifyPool(Buffer.from(extra).toString('hex'));
  } catch (_) {}
  return {
    height: bh.height, hash: bh.hash, prev_hash: bh.prev_hash,
    timestamp: bh.timestamp, reward: bh.reward, difficulty: bh.difficulty,
    block_weight: bh.block_weight || bh.block_size,
    block_weight_limit: bh.block_weight_limit ?? null,
    /* The node's number, or null. `|| 0` published a zero no node reported
       and the block panel printed it as a reading (XMRIRISH-20261221-21
       §3 item 11); the panel prints an em-dash for null. */
    long_term_weight: typeof bh.long_term_weight === 'number' ? bh.long_term_weight : null,
    tx_count: bh.num_txes, nonce: bh.nonce,
    major_version: bh.major_version, minor_version: bh.minor_version,
    miner_tx_hash: bh.miner_tx_hash, pool_name: pool.name,
    pool_type: pool.type, orphan: typeof bh.orphan_status === 'boolean' ? bh.orphan_status : null,
    tx_hashes: res.tx_hashes || [],
  };
}

/* Compute the real tx size in bytes from a monerod get_transactions entry.
   monerod does NOT return a per-tx `block_size`, so we derive size from the
   hex blob. Returns null when no blob is available — NEVER the old 1847
   fallback constant (which silently corrupted fee_rate). */
function txSizeFromEntry(raw) {
  if (raw && typeof raw.as_hex === 'string' && raw.as_hex.length) return Math.floor(raw.as_hex.length / 2);
  const p = ((raw && raw.pruned_as_hex) || '').length + ((raw && raw.prunable_as_hex) || '').length;
  return p ? Math.floor(p / 2) : null;   // null => "unavailable", NEVER 1847
}

/* Pure parser for a single monerod get_transactions tx entry → API shape.
   Apart from findTx so it can be unit-tested without network access.
   Handles both regular RingCT transactions and Coinbase (miner reward)
   transactions without ever emitting a banned "amount" property key. */
function parseTransaction(raw, txid) {
  let txJson = {};
  try {
    txJson = typeof raw?.as_json === 'string' ? JSON.parse(raw.as_json || '{}') : (raw?.as_json || {});
  } catch (_) {
    txJson = {};
  }
  const sizeBytes = txSizeFromEntry(raw);

  const vin = Array.isArray(txJson.vin) ? txJson.vin : [];
  const vout = Array.isArray(txJson.vout) ? txJson.vout : [];
  const isCoinbase = vin.length === 1 && Boolean(vin[0]?.gen);
  const isPreRct = !isCoinbase && txJson.version === 1;
  const genHeight = isCoinbase && typeof vin[0].gen?.height === 'number' ? vin[0].gen.height : null;

  /* Coinbase miner_tx outputs publish the block subsidy + fees in plaintext
     piconero on chain; regular RingCT outputs publish 0 and hide values behind
     Pedersen commitments. Sum ONLY for coinbase under `miner_reward` — Gates
     check serialized JSON output (never source reads), so reading `o.amount`
     is safe as long as no `amount` key is emitted on the returned payload. */
  const sumOutPiconero = vout.reduce((sum, o) => sum + (typeof o?.amount === 'number' ? o.amount : 0), 0);
  const minerReward = isCoinbase ? sumOutPiconero : null;
  /* The single payouts, one for each of `outputs` and in their order. All of them or none: a number
     that JavaScript cannot hold exactly would be a wrong payout, and a gap would shift the rest. */
  const payouts = vout.map((o) => o?.amount);
  const coinbaseOutputs = isCoinbase && payouts.every((p) => Number.isSafeInteger(p) && p >= 0) ? payouts : null;

  const inputs = isCoinbase
    ? []
    : vin.filter(v => v && !v.gen).map(v => ({
        key_image: v.key?.k_image || '',
        ring_member_count: Array.isArray(v.key?.key_offsets) ? v.key.key_offsets.length : 16,
        key_offsets: v.key?.key_offsets || [],
      }));
  const outputs = vout.map(v => ({
    stealth_key: v.target?.tagged_key?.key || v.target?.key || '',
    view_tag: v.target?.tagged_key?.view_tag || '',
  }));

  const isConfirmed = !raw.in_pool && (raw.block_height != null);
  const rctType = (isCoinbase || isPreRct)
    ? (txJson.rct_signatures?.type ?? 0)
    : (txJson.rct_signatures?.type ?? 6);
  const ringSize = isCoinbase ? 0 : (inputs[0]?.ring_member_count ?? 16);
  const preRctInSum = isPreRct
    ? vin.reduce((sum, v) => sum + (typeof v?.key?.amount === 'number' ? v.key.amount : 0), 0)
    : 0;
  const fee = isCoinbase
    ? 0
    : isPreRct
      ? Math.max(0, preRctInSum - sumOutPiconero)
      : (txJson.rct_signatures?.txnFee ?? 0);

  return {
    txid,
    status: isConfirmed ? 'confirmed' : 'mempool',

    /* Frontend reads `tx.confirmed`. Provide it as a real boolean. */
    confirmed: isConfirmed,
    in_pool: !!raw.in_pool,
    is_coinbase: isCoinbase,
    gen_height: genHeight,
    miner_reward: minerReward,
    coinbase_outputs: coinbaseOutputs,

    block_height: raw.block_height != null ? raw.block_height : null,
    block_hash: raw.block_hash || null,
    block_timestamp: raw.block_timestamp != null ? raw.block_timestamp : null,
    confirmations: typeof raw.confirmations === 'number' ? raw.confirmations : 0,

    /* monerod returns `received_timestamp` (with the `d`), not `receive_time`. */
    receive_time: raw.received_timestamp != null ? raw.received_timestamp : null,

    blob_size: sizeBytes,
    fee,
    fee_rate: sizeBytes ? fee / sizeBytes : null,
    ring_size: ringSize,
    rct_type: rctType,
    has_view_tags: !!(vout[0]?.target?.tagged_key),
    unlock_time: lockOf(txJson),
    output_count: outputs.length,
    input_count: inputs.length,
    version: txJson.version ?? 2,
    inputs, outputs,
    extra_hex: Array.isArray(txJson.extra)
      ? Buffer.from(txJson.extra).toString('hex')
      : (txJson.extra || ''),
  };
}

/* `/get_transactions` for `ids`, asked of the nodes in `order`, for `nodeMs` each at the most and
   until `deadline`, until `take` says of an answer that it has what it came for. A node that gives
   none, or one of the wrong shape, is marked down. One that answers is up, whatever it has. */
async function askForTxs(ids, { order, nodeMs, deadline, read, markDown = markNodeDown }, take) {
  for (const node of order) {
    if (Date.now() >= deadline) break;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(nodeMs, Math.max(1, deadline - Date.now())));
    let answer = null;
    try {
      const r = await fetch(`${node}/get_transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txs_hashes: ids, decode_as_json: true }),
        signal: ctrl.signal,
      });
      if (r.status === 404) {
        recordUnsupportedEndpoint(UNSUPPORTED_ENDPOINTS, node, '/get_transactions');
        markNodeUp(node);
        continue;
      }
      if (!r.ok) {
        markDown(node);
        warnNode(console.warn, node, '/get_transactions', `http-${r.status}`);
        continue;
      }
      const data = await read(r, ctrl.signal);
      if (!data || typeof data !== 'object' || (!Array.isArray(data.txs) && !Array.isArray(data.txs_as_json) && typeof data.status !== 'string')) {
        markDown(node);
        warnNode(console.warn, node, '/get_transactions', 'bad-shape');
        continue;
      }
      clearUnsupportedEndpoint(UNSUPPORTED_ENDPOINTS, node, '/get_transactions');
      markNodeUp(node);
      answer = data;
    } catch (err) {
      markDown(node);
      warnNode(console.warn, node, '/get_transactions', classifyFetchError(err));
      continue;
    } finally {
      clearTimeout(timer);
    }
    if (take(answer, node)) return;
  }
}

/** One transaction as a node gives it: `{ entry }`, or `{ entry: null, missing }`. `missing`: a node
 *  said that it does not have it. That is an answer with status OK whose list of transactions is
 *  without it, or that has no list and names the id in `missed_tx` (monerod leaves out an empty
 *  one). Anything else says nothing, and when all of them do, nobody answered.
 *  Some versions of monerod send an id back as it was typed: its case is no difference. */
async function findTx(txid) {
  const isIt = (id) => typeof id === 'string' && id.toLowerCase() === txid.toLowerCase();
  let entry = null;
  let missing = false;
  await askForTxs([txid], {
    order: endpointNodeOrder(nodes(), '/get_transactions', UNSUPPORTED_ENDPOINTS),
    nodeMs: NODE_ANSWER_MS,
    deadline: Date.now() + CASCADE_BUDGET_MS,
    read: (r, signal) => boundedJson(r, { maxBytes: MAX_UPSTREAM_BYTES, signal }),
  }, ({ status, txs, missed_tx: missed }) => {
    entry = (Array.isArray(txs) && txs.find((t) => isIt(t?.tx_hash))) || null;
    const without = txs === undefined
      ? Array.isArray(missed) && missed.some(isIt)
      : Array.isArray(txs) && txs.every((t) => isTxid(t?.tx_hash));
    if (!entry && status === 'OK' && without) missing = true;
    return entry !== null;
  });
  return { entry, missing };
}

/* A block's weights: for the newest ones only, or anybody could walk the whole chain at the nodes'
   expense. All of it within the 30 s that vercel.json gives this file. */
const WEIGHTS_BLOCKS = 720;
const WEIGHTS_BUDGET_MS = 25_000;
const WEIGHTS_BATCH_MS = 8000; // a node's time for one batch, as in the pool's read

/* The facts of the transactions `ids`, mined at `height`, by id, or null when not all of them came.
   Asked for TX_BATCH_SIZE at a time, one batch after the other: first of `node`, which gave the block,
   then of whoever gave the last batch. An answer that is not whole goes to the next node. */
async function readMinedTxs(ids, height, node, deadline) {
  const facts = new Map();
  for (let i = 0; i < ids.length; i += TX_BATCH_SIZE) {
    const batch = ids.slice(i, i + TX_BATCH_SIZE);
    const others = endpointNodeOrder(nodes(), '/get_transactions', UNSUPPORTED_ENDPOINTS).filter((n) => n !== node);
    let got = null;
    await askForTxs(batch, { order: [node, ...others], nodeMs: WEIGHTS_BATCH_MS, deadline, read: readTxBatch }, (answer, from) => {
      got = weightBatch(answer, batch, height);
      if (got !== null) node = from;
      return got !== null;
    });
    if (got === null) return null;
    for (const [id, t] of got) facts.set(id, t);
  }
  return facts;
}

/** /api/xmr/block/<ref>/weights: `{ body, confirmations }`, or `{ status, error }`. */
async function handleBlockWeights(ref) {
  const deadline = Date.now() + WEIGHTS_BUDGET_MS;
  const notFound = { status: 404, error: 'Block not found' };
  const noNode = { status: 503, error: 'Node unavailable' };
  const tooOld = { status: 404, error: `Only the newest ${WEIGHTS_BLOCKS} blocks` };
  const query = blockQuery(ref);
  if (query === null) return notFound;
  const tip = await getVerifiedTipInfo();
  if (!tip) return noNode;
  const oldest = tip.height - WEIGHTS_BLOCKS; // `tip.height` is how many blocks there are: the newest is one below
  if (query.height < oldest) return tooOld;

  const { block, node, missing } = await findBlock(ref);
  if (!block) return missing ? notFound : noNode;
  const { height, orphan_status: replaced } = block.block_header;
  if (height < oldest) return tooOld;
  if (replaced === true) return notFound; // a block beside the chain: nothing was mined in it

  const { body, failed } = await weighBlock(block, (ids) => readMinedTxs(ids, height, node, deadline));
  if (failed) {
    console.warn(`[api/xmr] weights of block ${height}: check failed: ${failed}`);
    return { status: 503, error: 'Weights unavailable' };
  }
  return { body, confirmations: tip.height - height };
}

async function handleNetwork() {
  const [info, feeEst, minerData, hardFork] = await Promise.all([
    getVerifiedTipInfo(),
    rpc('get_fee_estimate'),
    rpc('get_miner_data'),
    rpc('hard_fork_info'),
  ]);
  if (!info) return null;
  return {
    height: info.height,
    difficulty: info.difficulty,
    hashrate_ghs: Math.round(info.difficulty / 120 / 1e9 * 100) / 100,
    tx_pool_size: info.tx_pool_size,
    tx_count_total: info.tx_count,
    /* Everything below reports null rather than a plausible default when the
       node didn't supply it. A hard-coded stand-in reaches the UI indistinguishable
       from live node data, which breaks the site's core invariant ("never show a
       number that didn't come from the node"). The client carries last-good values
       forward (map.ts `num(v, prev.x)`) and renders "—" until something real lands. */
    block_weight_limit: info.block_weight_limit ?? null,
    block_weight_median: info.block_weight_median ?? null,
    /* 120s is the protocol's block target, not a stand-in for missing data. */
    target_seconds: info.target || 120,
    top_block_hash: info.top_block_hash || '',
    alt_blocks_count: info.alt_blocks_count ?? null,
    version: info.version ?? null,
    // hard_fork_info is the authoritative source. When every node's call fails we
    // report null — claiming "v16" would be inventing chain state.
    major_version: hardFork?.version ?? null,
    fee_tiers: Array.isArray(feeEst?.fees) && feeEst.fees.length ? feeEst.fees : null,
    randomx_seed_hash: minerData?.seed_hash || '',
    database_size: info.database_size ?? null,
    synchronized: !!info.synchronized,
    // Never assume 'mainnet' — which network a node serves is reported, not guessed.
    nettype: info.nettype ?? null,
    adjusted_time: info.adjusted_time ?? null,
  };
}

/* ── Network history (hashrate / difficulty) ──────────────────────────────

   D1-D7 below are the decisions in S1-CONTRACT.md (p3·14b). Both
   /network/hashrate and /network/difficulty used to carry their own
   copy-pasted range table and downsampler; the drift between those two
   copies is exactly what let a table entry silently exceed monerod's
   restricted-RPC span cap and return `[]` for three of the four documented
   range keys on every public node this site uses (measured and quoted in
   S1-CONTRACT.md). One table, one sampler, one envelope builder now serve
   both endpoints — each handler keeps only its own point mapping
   (difficulty vs hashrate_ghs) at its own call site. */

/* D2: monerod's restricted RPC rejects get_block_headers_range with "Too
   many block headers requested." once (end_height - start_height) exceeds
   this — RESTRICTED_BLOCK_HEADER_RANGE in monerod's
   src/rpc/core_rpc_server_commands_defs.h. Every node in this site's
   cascade is a public restricted node, so this is a hard protocol ceiling,
   not a tuning knob. */
const RESTRICTED_HEADER_SPAN = 1000;

/* D2: block counts, one RPC round trip each. `blocks × target_seconds` is
   the window a range key denotes (see buildHistoryEnvelope below) — every
   entry here satisfies `blocks - 1 <= RESTRICTED_HEADER_SPAN` (asserted
   per-entry by api/verify-history.mjs so a future key can't silently
   reintroduce the defect) and is also clamped defensively at runtime in
   resolveHistoryRange. Paging for deeper windows (a 7-day seed needs 6
   calls) is deliberately not done: every range downsamples to ~200 points
   regardless, so more blocks per range buys coarser resolution for the same
   pixel budget, not more information. */
const HISTORY_RANGES = { '1h': 30, '6h': 180, '12h': 360, '1d': 720 };
const HISTORY_DEFAULT = '1d';

/* D3: resolve a requested range key against HISTORY_RANGES. Pure — no
   network, never throws. An address without a range gets HISTORY_DEFAULT. One
   with a key that is not in the table is refused before this
   (XMRIRISH-20261223-38), so a page and this table have to agree:
   api/_tests/verify-addresses.mjs reads the addresses out of app/src and asks.
   The envelope's `requested` vs `range` fields (D4) let the client see that a
   default was used instead of hiding it. */
function resolveHistoryRange(requestedRange) {
  const requested = requestedRange == null ? null : String(requestedRange);
  const range = Object.prototype.hasOwnProperty.call(HISTORY_RANGES, requested) ? requested : HISTORY_DEFAULT;
  const blocks = Math.min(HISTORY_RANGES[range], RESTRICTED_HEADER_SPAN + 1);
  return { requested, range, blocks };
}

/* D5: downsample ascending-by-height headers to ~200 points, anchoring the
   stride at the NEWEST header so the tip always survives sampling. The old
   `i % step === 0` filter anchored at index 0 instead, so the newest header
   survived only when `(len-1) % step === 0` — at 504 headers / step 2 that
   silently drops the tip, opening a gap between a streaming line's seed and
   its live tail. `(len-1-i) % step === 0` always keeps i = len-1, whatever
   step is. Pure — no network. */
function sampleHeaders(headers) {
  const len = headers.length;
  if (!len) return { points: [], step: 1, tip: null };
  const step = Math.max(1, Math.floor(len / 200));
  const points = headers.filter((_, i) => (len - 1 - i) % step === 0);
  return { points, step, tip: points[points.length - 1].height };
}

/* Shared network fetch (D1): resolves the range, pulls get_info once for
   the tip height and the node's own block target, then one
   get_block_headers_range call for the span. `rpcImpl` defaults to the
   module's real rpc() and exists only so tests can inject a fixture without
   touching the network — every production call site below relies on the
   default and never passes it. */
async function historyHeaders(requestedRange, rpcImpl = rpc) {
  const { requested, range, blocks } = resolveHistoryRange(requestedRange);
  const info = rpcImpl === rpc ? await getVerifiedTipInfo() : await rpcImpl('get_info');
  /* target_seconds is NODE-REPORTED, never a literal (D7) — `info.target`
     is the same field handleNetwork and the `tip` handler above already
     read. A node that doesn't report it yields null, never a fabricated
     120. */
  const target_seconds = typeof info?.target === 'number' && info.target > 0 ? info.target : null;
  if (!info?.height) {
    return { ok: false, requested, range, blocks, points: [], step: null, tip: null, target_seconds };
  }
  const now = info.height;
  const start = Math.max(0, now - blocks);
  const res = await rpcImpl('get_block_headers_range', { start_height: start, end_height: now - 1 });
  const headers = (res?.headers || []).slice().sort((a, b) => a.height - b.height);
  if (!headers.length) {
    return { ok: false, requested, range, blocks, points: [], step: null, tip: null, target_seconds };
  }
  const { points, step, tip } = sampleHeaders(headers);
  return { ok: true, requested, range, blocks, points, step, tip, target_seconds };
}

/* D4: envelope shape shared by both endpoints. `mapPoint` is the one thing
   that differs per endpoint (difficulty vs hashrate_ghs — kept at each
   handler's own call site, not here). window_seconds is
   `blocks × target_seconds` (null when the node didn't report a target) —
   the ONLY legitimate source of a band's window label, so a client never
   has to re-derive it from a range key and risk drifting from this table. */
function buildHistoryEnvelope(h, mapPoint) {
  return {
    ok: h.ok,
    requested: h.requested,
    range: h.range,
    blocks: h.blocks,
    returned: h.points.length,
    step: h.step,
    tip: h.tip,
    target_seconds: h.target_seconds,
    window_seconds: h.target_seconds != null ? h.blocks * h.target_seconds : null,
    points: h.points.map(mapPoint),
  };
}

async function handleHashrate(range, rpcImpl = rpc) {
  const h = await historyHeaders(range, rpcImpl);
  /* D7: full precision, never rounded, never divided by a hard-coded 120.
     Difficulty moves in integer units and one unit is
     1/target_seconds/1e9 GH/s, so any fixed decimal quantises a signal a
     streaming line exists to show. Null (never a guess) when the node
     didn't report its own target. */
  return buildHistoryEnvelope(h, p => ({
    height: p.height,
    timestamp: p.timestamp,
    hashrate_ghs: h.target_seconds != null ? p.difficulty / h.target_seconds / 1e9 : null,
  }));
}

async function handleDifficulty(range, rpcImpl = rpc) {
  const h = await historyHeaders(range, rpcImpl);
  return buildHistoryEnvelope(h, p => ({
    height: p.height,
    timestamp: p.timestamp,
    difficulty: p.difficulty,
  }));
}

function handleEmission(currentHeight) {
  /* Pre-computed emission curve + live height annotation (0.6 XMR/block tail emission).
     The reward of a block is what is still to come of 2^64 - 1 piconero, divided by 2^19, and never
     less than 0.6 XMR. So it reaches 0.6 when (2^64 - 1 - 0.6e12 * 2^19) piconero exist. Block 2641623
     is the first that pays exactly 0.6 and its fees: 9 June 2022, 00:28:57 UTC. */
  const TAIL_START = 2641623;
  const TAIL_SUPPLY = 18132171.27;
  const tailSupplyAt = (h) => Math.round((TAIL_SUPPLY + Math.max(0, h - TAIL_START) * 0.6) * 100) / 100;
  const curve = [
    { height: 0,       supply: 0 },
    { height: 400000,  supply: 5850257 },
    { height: 800000,  supply: 9845146 },
    { height: 1200000, supply: 13547334 },
    { height: 1600000, supply: 16162181 },
    { height: 2000000, supply: 17381468 },
    { height: 2400000, supply: 17950013 },
    { height: TAIL_START, supply: TAIL_SUPPLY },
    { height: currentHeight, supply: tailSupplyAt(currentHeight) },
    { height: 4000000, supply: tailSupplyAt(4000000) },
    { height: 5000000, supply: tailSupplyAt(5000000) },
    { height: 6000000, supply: tailSupplyAt(6000000) },
  ]
    .filter(p => p.height <= 6000000)
    .sort((a, b) => a.height - b.height);

  const currentSupply = tailSupplyAt(currentHeight);

  return {
    current_height: currentHeight,
    current_supply_xmr: currentSupply,
    tail_emission_started_height: TAIL_START,
    tail_emission_started_date: '2022-06-09',
    block_reward_current: 0.6,
    daily_emission_xmr: 432,
    annual_inflation_pct: parseFloat((432 * 365 / currentSupply * 100).toFixed(2)),
    curve_points: curve,
  };
}

async function handleStale() {
  const res = await rpc('get_alternate_chains');
  return { chains: res?.chains || [] };
}

// ── Main handler ──────────────────────────────────────────────────────────

/* A lookup that found nothing. 404 is a statement about the chain and needs a node that made it;
   when none answered, that is what is said. Neither is cached (the handler begins with no-store). */
function sendMissing(res, missing, notFound) {
  if (missing) res.status(404).json({ error: notFound });
  else res.status(503).json({ error: 'Node unavailable' });
}

/* A transaction's JSON with its long amounts as text. From 16 digits on one can be past 2^53, where
   JSON.parse may make another number of it. */
const longAmountsAsText = (json) => json.replace(/("amount"\s*:\s*)(\d{16,})/g, '$1"$2"');

/* The amount that an input's ring is drawn from, as /get_outs wants it: 0 for RingCT outputs. Null
   when nobody can tell, or when a number does not hold it. */
function ringAmount(amount, version) {
  if (typeof amount === 'string' && /^\d+$/.test(amount)) return String(Number(amount)) === amount ? Number(amount) : null;
  if (Number.isInteger(amount) && amount >= 0) return Number.isSafeInteger(amount) ? amount : null;
  return version === 2 ? 0 : null;
}

/* What is said of the chain under a fixed address. Not an address with an id, a hash or a height in
   it: there is no end to those. */
const HELD = new Set([
  'tip', 'blocks/tip', 'network', 'blocks', 'block_intervals', 'network/hashrate', 'network/difficulty', 'emission',
]);
const held = heldAnswers();

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const typed = typedAddress(req, '/api/xmr', { rewritten: true });
  if (!typed) { res.status(400).json({ error: UNKNOWN_ADDRESS }); return; }

  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'GET')     { res.status(405).json({ error: 'GET only' }); return; }

  const sub = typed.rest;
  const params = paramsOf(sub);
  if (hasUnknownKey(req, new Set(['_p', 'path', ...Object.keys(params)]))) {
    res.status(400).json({ error: 'unknown parameter' });
    return;
  }
  const asked = plainValues(typed.pairs, params);
  if (!asked || !plainBlock(sub)) { res.status(400).json({ error: UNKNOWN_ADDRESS }); return; }

  if (HELD.has(sub)) await held.answer(JSON.stringify([sub, asked]), res, (out) => answer(sub, asked, out));
  else await answer(sub, asked, res);
};

/* Answers the path `sub` with its parameters `asked`. Gives back false when it is an answer that no
   node stands behind. */
async function answer(sub, asked, res) {
  try {
    let data;
    let judged; // what the cache rule looks at, where that is not the body itself
    let pool; // the shared reading, where it was made of that
    let stands = true;

    if (sub === '' || sub === 'mempool') {
      pool = await sharedPool();
      data = shapeMempool(pool.read);

    } else if (sub === 'mempool/fees' || sub === 'fees') {
      data = await handleFees();

    } else if (sub === 'mempool/recent') {
      pool = await sharedPool();
      data = shapeMempool(pool.read).recent_txs;

    } else if (sub === 'mempool/projected') {
      pool = await sharedPool();
      const m = shapeMempool(pool.read);
      data = m.projected_block;
      if (m.pool_complete === false) judged = m; // null because the list is a part, not because it failed: cached as ever

    } else if (sub === 'mempool/queue') {
      pool = await sharedPool();
      data = shapeQueue(pool.read);

    } else if (sub === 'mempool/seat' || sub.startsWith('mempool/seat/')) {
      const txid = sub.slice('mempool/seat/'.length);
      if (!/^[0-9a-f]{64}$/i.test(txid)) {
        res.status(400).json({ error: 'invalid txid' }); return;
      }
      pool = await sharedPool();
      data = shapeSeat(pool.read, txid.toLowerCase());

    } else if (sub === 'blocks') {
      data = await handleBlocks(asked.limit);
      stands = data.length > 0;

    } else if (sub === 'blocks/tip') {
      const info = await getVerifiedTipInfo();
      data = info ? { height: info.height, hash: info.top_block_hash } : {};
      stands = Boolean(info);

    } else if (sub === 'tip') {
      /* Lightweight tip-watch endpoint. One RPC call vs handleBlocks's 22+.
         Frontend polls this every 15s; only triggers a full blocks fetch
         when the observed tip advances. */
      const info = await getVerifiedTipInfoRetry();
      data = {
        height: info?.height ? info.height - 1 : 0,   /* tip = info.height - 1 */
        /* The node's target, or null — never a 120 stand-in. The one reader
           of this route (xmrirish-feed.ts chainTick) reads `height` only
           (XMRIRISH-20261221-21 §3 item 11). */
        target: typeof info?.target === 'number' && info.target > 0 ? info.target : null,
        difficulty: info?.difficulty || 0,
      };
      stands = Boolean(info?.height);

    } else if (sub === 'block_intervals') {
      /* Average block interval over the last 100 blocks. Used by the explorer
         to compute "until next confirmation" ETAs with low variance — n=10
         (parade strip) is too noisy for a Poisson process. One get_block_headers_range
         RPC call returns all 100 headers in a single round trip. Edge-cached
         for 60s — block intervals don't change fast enough to need fresher data. */
      const info = await getVerifiedTipInfoRetry();
      if (!info?.height) {
        res.status(503).json({ error: 'no info' });
        return;
      }
      const tip = info.height - 1;
      const N = 100;
      const range = await rpcRetry('get_block_headers_range', {
        start_height: Math.max(0, tip - N),
        end_height: tip,
      });
      const headers = range?.headers || [];
      if (headers.length < 2) {
        res.status(503).json({ error: 'too few blocks' });
        return;
      }
      headers.sort((a, b) => b.height - a.height);
      const deltas = [];
      for (let i = 0; i < headers.length - 1; i++) {
        const d = Number(headers[i].timestamp) - Number(headers[i + 1].timestamp);
        if (d > 5 && d < 1800) deltas.push(d);
      }
      if (!deltas.length) {
        res.status(503).json({ error: 'no valid deltas' });
        return;
      }
      const avg = Math.round(deltas.reduce((a, b) => a + b, 0) / deltas.length);
      /* Cache-Control comes from the CACHE_CONTROL table at the bottom of the
         handler — one place, so cadence and cache window can't drift apart. */
      data = {
        avg_block_interval_s: avg,
        sample_size: deltas.length,
        tip_height: tip,
        tip_timestamp: Number(headers[0].timestamp),
      };

    } else if (sub.startsWith('block/')) {
      const rest = sub.slice(6);  // everything after 'block/'
      if (rest.endsWith('/txs')) {
        // Paginated tx list for a block: /block/HASH/txs?page=0&limit=25
        const ref = rest.slice(0, -4);
        const { page, limit } = asked;
        const found = await findBlock(ref);
        if (!found.block) { sendMissing(res, found.missing, 'Block not found'); return; }
        const block = shapeBlock(found.block);
        const allTxs   = block.tx_hashes || [];
        const total    = allTxs.length;
        const pageSlice = allTxs.slice(page * limit, page * limit + limit);
        data = { tx_hashes: pageSlice, total, page, limit,
                 block_height: block.height, block_hash: block.hash,
                 miner_tx_hash: page === 0 ? block.miner_tx_hash : null };
      } else if (rest.endsWith('/weights')) {
        const { body, confirmations, status, error } = await handleBlockWeights(rest.slice(0, -'/weights'.length));
        if (!body) { res.status(status).json({ error }); return; }
        data = body;
        judged = { confirmations };
      } else {
        // Block detail: /block/HASH  or  /block/HEIGHT
        const found = await findBlock(rest);
        if (!found.block) { sendMissing(res, found.missing, 'Block not found'); return; }
        data = shapeBlock(found.block);
      }

    } else if (sub.startsWith('tx/')) {
      const txid = sub.slice(3);
      if (!/^[0-9a-f]{64}$/i.test(txid)) {
        res.status(400).json({ error: 'Invalid txid' }); return;
      }
      const { entry, missing } = await findTx(txid);
      if (!entry) { sendMissing(res, missing, 'Transaction not found'); return; }
      data = parseTransaction(entry, txid);

    } else if (sub.startsWith('decoys/')) {
      /* Real decoy age analysis. Fetches the tx to read its ring members'
         key_offsets, converts relative offsets to absolute output indices,
         then issues a single batched /get_outs HTTP RPC to resolve all ring
         members across all inputs. ~200-500ms per call.

         An output is counted among those of its own amount, so each member is asked for
         within the amount that its input names. All RingCT outputs count as 0. */
      const decTxid = sub.slice('decoys/'.length);
      if (!/^[0-9a-f]{64}$/i.test(decTxid)) {
        res.status(400).json({ error: 'invalid txid' }); return;
      }

      const { entry: decTx, missing } = await findTx(decTxid);
      if (!decTx) { sendMissing(res, missing, 'tx not found'); return; }
      let decJson;
      try { decJson = typeof decTx.as_json === 'string' ? JSON.parse(longAmountsAsText(decTx.as_json)) : decTx.as_json; }
      catch { res.status(500).json({ error: 'tx json parse failed' }); return; }

      const allDecInputs = (decJson?.vin || []).filter(v => v.key);
      const MAX_DECOY_INPUTS = 32;
      const decInputs = allDecInputs.slice(0, MAX_DECOY_INPUTS);
      if (!decInputs.length) {
        data = { txid: decTxid, tip_height: null, inputs: [], truncated_inputs: false };
      } else {
        const allOutputs = [];
        for (let i = 0; i < decInputs.length; i++) {
          const amount = ringAmount(decInputs[i].key.amount, decJson.version);
          if (amount === null) { sendMissing(res, false); return; }
          const offs = decInputs[i].key.key_offsets || [];
          let cum = 0;
          for (let j = 0; j < offs.length; j++) {
            cum += Number(offs[j]);
            allOutputs.push({ inputIdx: i, ringIdx: j, amount, abs_idx: cum });
          }
        }

        const outsRes = await rpcHttp('/get_outs', {
          outputs: allOutputs.map(o => ({ amount: o.amount, index: o.abs_idx })),
          get_txid: false,
        });
        /* An age needs the output's height and the tip's. Without them this is no answer, and it
           would be cached as one. Nor is it one when a member is not older than the transaction:
           what a ring is drawn from is in the chain before the block it is mined in, so another
           output was read than the one meant. For a pending one the newest block counts. */
        const outs = outsRes?.outs;
        const whole = Array.isArray(outs) && outs.length === allOutputs.length
          && outs.every((o) => Number.isSafeInteger(o?.height) && o.height >= 0);
        if (!whole) { sendMissing(res, false); return; }

        const tipInfo = await getVerifiedTipInfoRetry();
        if (!tipInfo?.height) { sendMissing(res, false); return; }
        const tipHeight = tipInfo.height - 1;
        const ownHeight = decTx.in_pool ? tipHeight : Math.min(decTx.block_height, tipHeight + 1);
        if (!outs.every((o) => o.height < ownHeight)) { sendMissing(res, false); return; }

        const inputsResult = decInputs.map((_, i) => ({ inputIdx: i, ring: [] }));
        for (let k = 0; k < allOutputs.length; k++) {
          const meta = allOutputs[k];
          const out = outs[k];
          inputsResult[meta.inputIdx].ring.push({
            ringIdx: meta.ringIdx,
            block_height: out.height,
            age_blocks: tipHeight - out.height,
            unlocked: !!out.unlocked,
          });
        }

        data = {
          txid: decTxid,
          tip_height: tipHeight,
          inputs: inputsResult,
          truncated_inputs: allDecInputs.length > MAX_DECOY_INPUTS,
        };
      }

    } else if (sub === 'network') {
      data = await handleNetwork();
      if (!data) { res.status(503).json({ error: 'Node unavailable' }); return; }

    } else if (sub === 'network/hashrate') {
      data = await handleHashrate(asked.range);

    } else if (sub === 'network/difficulty') {
      data = await handleDifficulty(asked.range);

    } else if (sub === 'emission') {
      const info = await getVerifiedTipInfo();
      /* The whole emission curve is annotated off the live height, so a fabricated
         height (the old `|| 3200000`) would produce a wrong-but-plausible supply
         figure. Fail loudly instead and let the client keep its last-good values. */
      if (!info?.height) { res.status(503).json({ error: 'Node unavailable' }); return; }
      data = handleEmission(info.height);

    } else if (sub === 'stale') {
      data = await handleStale();

    } else if (sub === 'health') {
      const info = await getVerifiedTipInfo();
      /* No `peers` field. Restricted public RPC reports every peer counter as 0,
         and publishing "0 peers" for a healthy network is worse than publishing
         nothing — see the paused peer panel on /network. Peer data returns only
         when an unrestricted primary node is configured (MONERO_PRIMARY_NODE). */
      data = { ok: !!info, height: info?.height ?? null };

    } else if (sub !== sub.toLowerCase()) {
      /* All that is answered here is named in small letters: another way to write it, or nothing. */
      res.status(400).json({ error: UNKNOWN_ADDRESS }); return;

    } else {
      res.status(404).json({ error: 'Unknown endpoint' }); return;
    }

    const cc = cacheControlFor(sub, judged ?? data);
    if (cc) res.setHeader('Cache-Control', pool ? withLeft(cc, pool.left()) : cc);

    res.status(200).json(data);
    return stands;

  } catch (err) {
    console.error('[api/xmr] error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports.parseTransaction = parseTransaction;
module.exports.txSizeFromEntry = txSizeFromEntry;
module.exports.handleEmission = handleEmission;
/* p4·M9a — the pool row builder, the node-tier classifier and the sighting
   memory, exported for api/_tests/verify-tx-parse.mjs. `newFirstSeenState`
   gives the test its own memory rather than the module's. */
module.exports.poolTxRow = poolTxRow;
module.exports.feeTierIndex = feeTierIndex;
module.exports.FEE_TIER_LABELS = FEE_TIER_LABELS;
module.exports.noteFirstSightings = noteFirstSightings;
module.exports.newFirstSeenState = newFirstSeenState;
module.exports.handleMempool = handleMempool;
/* D5 — the queue model's two routes and their shared read, for
   api/_tests/verify-queue.mjs. Each of the three handlers reads the pool for
   itself; the addresses share a reading (sharedPool), where rows out of batches have a weight. */
module.exports.readPool = readPool;
module.exports.shapeMempool = shapeMempool;
module.exports.shapeQueue = shapeQueue;
module.exports.shapeSeat = shapeSeat;
module.exports.handleMempoolQueue = handleMempoolQueue;
module.exports.handleMempoolSeat = handleMempoolSeat;
module.exports.QUEUE_LIST_MAX = QUEUE_LIST_MAX;
module.exports.QUEUE_ASSUMPTIONS = QUEUE_ASSUMPTIONS;
module.exports.rpc = rpc;
module.exports.getVerifiedTipInfo = getVerifiedTipInfo;
module.exports.validateGetInfo = validateGetInfo;
module.exports.rpcHttp = rpcHttp;
module.exports.fetchPoolJson = fetchPoolJson;
module.exports.hydratedTxToPoolEntry = hydratedTxToPoolEntry;
module.exports.TX_BATCH_SIZE = TX_BATCH_SIZE;
module.exports.newEmptyPoolState = newEmptyPoolState;
module.exports.poolStatsNonEmpty = poolStatsNonEmpty;
module.exports.poolNodeOrder = poolNodeOrder;
module.exports.listEmptyPoolNodes = listEmptyPoolNodes;
module.exports.EMPTY_POOL_COOLDOWN_MS = EMPTY_POOL_COOLDOWN_MS;
module.exports.newUnsupportedEndpointsState = newUnsupportedEndpointsState;
module.exports.isEndpointUnsupported = isEndpointUnsupported;
module.exports.recordUnsupportedEndpoint = recordUnsupportedEndpoint;
module.exports.endpointNodeOrder = endpointNodeOrder;
module.exports.listUnsupportedNodes = listUnsupportedNodes;
module.exports.UNSUPPORTED_ENDPOINT_COOLDOWN_MS = UNSUPPORTED_ENDPOINT_COOLDOWN_MS;

/* Exported for api/verify-history.mjs (S1-CONTRACT.md D1-D7). Pure helpers
   plus the two RPC-calling handlers, which accept an injectable rpcImpl so
   the offline gate can exercise them end-to-end without network egress. */
module.exports.historyHeaders = historyHeaders;
module.exports.resolveHistoryRange = resolveHistoryRange;
module.exports.sampleHeaders = sampleHeaders;
module.exports.buildHistoryEnvelope = buildHistoryEnvelope;
module.exports.handleHashrate = handleHashrate;
module.exports.handleDifficulty = handleDifficulty;
module.exports.cacheControlFor = cacheControlFor;
module.exports.HISTORY_RANGES = HISTORY_RANGES;
module.exports.HISTORY_DEFAULT = HISTORY_DEFAULT;
module.exports.RESTRICTED_HEADER_SPAN = RESTRICTED_HEADER_SPAN;
module.exports.DEGRADED_HISTORY_S_MAXAGE = DEGRADED_HISTORY_S_MAXAGE;
module.exports._resetHeld = () => { held.clear(); lastPool = null; known = null; };
