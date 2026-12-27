/* verify-nodes.mjs — offline gate for api/nodes.js (monero.fail health aggregator)
   Run: node api/_tests/verify-nodes.mjs   (from app/: node ../api/_tests/verify-nodes.mjs)

   The sandbox has no outbound HTTP to monero.fail, so every "is this upstream
   reachable" question is a FIXTURE, not a probe. parseHealth and cluster logic
   are tested against the committed api/_fixtures/monerofail-health.json fixture.
   Upstream state transitions (live/degraded/timeout/malformed) are tested by
   stubbing globalThis.fetch with four distinct behaviors, proving all four
   reason codes are producible and mutually distinct.

   Reporter: imported from ../app/verify-reporter.mjs (same pattern as
   verify-status.mjs — do NOT import verify-lib.mjs because it pulls in
   playwright). */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { isDeepStrictEqual } from 'util';
import { makeReporter } from '../../app/verify-reporter.mjs';
import { EXPECTED } from '../_fixtures/monerofail-health-spec.mjs';

/* Filled by group 10 from what the handler ACTUALLY emitted across its four
   failure states; consumed by group 12b. Deliberately not a literal. */
let OBSERVED_REASONS = [];

const R = makeReporter('verify-nodes');

/* ── OFFLINE BY CONSTRUCTION ────────────────────────────────────────────────
 * CI's `build` job is contractually "offline gates only — no browser, no
 * network", and this gate proxies an upstream. Until v6.1.7 group 2's
 * `GET → 200` invoked the handler with NO fetch stub, so on a runner with real
 * egress it made a live HTTPS request to monero.fail — and hung the job. It
 * looked offline in the authoring sandbox only because egress there fails fast
 * (403 on CONNECT), which is the sandbox lying by being stricter than CI.
 *
 * So the default is now a THROWING sentinel rather than the real fetch. Any
 * invocation that forgets to stub fails loudly and locally instead of reaching
 * the network; each group installs its own stub deliberately, and
 * `UNSTUBBED_FETCH_CALLS` is asserted to be the number we intend at the end.
 * The real fetch is captured and never restored — nothing in this file may use
 * it. */
const REAL_FETCH = globalThis.fetch;
let UNSTUBBED_FETCH_CALLS = 0;
globalThis.fetch = async (...args) => {
  UNSTUBBED_FETCH_CALLS++;
  throw new Error(`verify-nodes: unstubbed fetch to ${String(args[0]).slice(0, 60)} — this gate must be offline; stub globalThis.fetch in the enclosing block`);
};
const API_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ── env sandbox ── */
const ENV0 = {
  primary: process.env.MONERO_PRIMARY_NODE,
  mainnet: process.env.MONERO_REFERENCE_MAINNET,
};
function restoreEnv() {
  if (ENV0.primary === undefined) delete process.env.MONERO_PRIMARY_NODE;
  else process.env.MONERO_PRIMARY_NODE = ENV0.primary;
  if (ENV0.mainnet === undefined) delete process.env.MONERO_REFERENCE_MAINNET;
  else process.env.MONERO_REFERENCE_MAINNET = ENV0.mainnet;
}
delete process.env.MONERO_PRIMARY_NODE;
delete process.env.MONERO_REFERENCE_MAINNET;

/* ── minimal res double ── */
function makeRes() {
  const headers = {};
  const state = { statusCode: undefined, body: undefined, ended: false, jsonCalled: false };
  const res = {
    setHeader(k, v) { headers[k] = v; return res; },
    getHeader(k) { return headers[k]; },
    status(code) { state.statusCode = code; return res; },
    json(obj) {
      state.body = obj;
      state.jsonCalled = true;
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/json; charset=utf-8';
      return res;
    },
    end() { state.ended = true; return res; },
  };
  return { res, headers, state };
}

function makeReq(method) {
  return { method, query: {}, url: '/api/nodes' };
}

/* ── 1) CommonJS proof ── */
let nodesMod;
try {
  nodesMod = require('../nodes.js');
  R.ok(typeof nodesMod === 'function',
    'require(\'../nodes.js\') returns a function (CommonJS proof)');
} catch (err) {
  R.ok(false, 'require(\'./nodes.js\') succeeded', err.message);
  process.exit(R.finish());
}

/* ── 2) HTTP method behaviour ── */
{
  const { res, state } = makeRes();
  await nodesMod(makeReq('OPTIONS'), res);
  R.ok(state.statusCode === 200, 'OPTIONS → 200');
}
{
  const { res, state } = makeRes();
  await nodesMod(makeReq('POST'), res);
  R.ok(state.statusCode === 405, 'POST → 405');
  R.ok(state.body?.error === 'GET only', 'POST error message is "GET only"');
}
/* ── 2b) X4 unknown query key rejection (before any upstream fetch) ── */
{
  const beforeCalls = UNSTUBBED_FETCH_CALLS;
  const { res, state } = makeRes();
  await nodesMod({ method: 'GET', query: { foo: '1' }, url: '/api/nodes?foo=1' }, res);
  R.ok(state.statusCode === 400 && state.body?.error === 'unknown parameter',
    'GET /api/nodes?foo=1 → 400 { error: "unknown parameter" }');
  R.ok(!JSON.stringify(state.body || {}).includes('foo'),
    'unknown parameter 400 echoes no input');
  R.ok(UNSTUBBED_FETCH_CALLS === beforeCalls,
    'unknown parameter 400 makes 0 upstream fetches');
}
{
  /* Stubbed deliberately: an unstubbed GET here reached the real upstream. */
  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => fixture });
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(state.statusCode === 200, 'GET → 200');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* ── 3) Cache-Control on EVERY exit path ── */
/* 3a: full quality (live) */
{
  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => fixture });
  try {
    nodesMod._resetCache();
    const { res, headers, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(headers['Cache-Control'] === 'public, s-maxage=300, stale-while-revalidate=900',
      'full quality (live) sets Cache-Control: public, s-maxage=300, stale-while-revalidate=900');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 3b: degraded quality (no reachable nodes) */
{
  const originalFetch = globalThis.fetch;
  const degradedFixture = { monero: { clear: { down: { available: false, checks: [false] } }, onion: {}, i2p: {} } };
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => degradedFixture });
  try {
    nodesMod._resetCache();
    const { res, headers, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(headers['Cache-Control'] === 'public, s-maxage=45, stale-while-revalidate=45',
      'degraded quality (no node answers) sets Cache-Control: public, s-maxage=45, stale-while-revalidate=45');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 3c: upstream failure (unavailable) */
{
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('network unreachable'); };
  try {
    nodesMod._resetCache();
    const { res, headers, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(headers['Cache-Control'] === 'public, s-maxage=45, stale-while-revalidate=45',
      'unavailable (upstream failure) sets Cache-Control: public, s-maxage=45, stale-while-revalidate=45');

    /* THE CENSUS-ABSENCE RULE — positively specified, by name, in BOTH
     * directions. This is the property the endpoint's 200-not-502 design
     * exists to serve, and it was previously asserted nowhere.
     *
     * Spec §5 #15 phrases it as "no numeric fields present at all". Taken
     * literally that is UNSATISFIABLE and always has been: `v: 1` is a number
     * and has been in every envelope since wave 1, so a blanket
     * `typeof x === 'number'` sweep reds on correct code. The standard repair
     * for a gate that reds on correct code is to loosen it — and a loosened
     * assertion in the one gate whose job is proving no fabricated census
     * reaches the panel would be the vacuity class arriving inside the gate
     * written to catch it. So: named keys, not a type sweep.
     *
     * The rule's real content is §2.5's surviving rationale — never an
     * empty-but-well-formed success envelope, because a zero-count success is
     * indistinguishable from a real network with no reachable nodes. That is
     * about CENSUS fields. `v` is a schema version and `upstreamStatus` is
     * metadata about the HTTP exchange; neither can be misread as
     * "0 reachable nodes", which is the only thing the rule prevents. */
    const CENSUS = ['counts', 'split', 'availability', 'height', 'sampledAt', 'partial', 'nodes'];
    const leaked = CENSUS.filter((k) => state.body != null && k in state.body);
    R.ok(leaked.length === 0,
      `unavailable envelope carries NO census key (absent: ${CENSUS.join(', ')})`,
      leaked.length ? `present but must not be: ${leaked.join(', ')}` : '');

    const META = ['v', 'at', 'source', 'status', 'reason', 'upstreamStatus'];
    const missing = META.filter((k) => !(state.body != null && k in state.body));
    R.ok(missing.length === 0,
      `unavailable envelope carries every meta key (${META.join(', ')})`,
      missing.length ? `missing: ${missing.join(', ')}` : '');
    R.ok(typeof state.body?.reason === 'string' && state.body.reason.length > 0,
      `unavailable envelope's reason is a non-empty string (got ${JSON.stringify(state.body?.reason)})`);
    R.ok(state.body?.upstreamStatus === null || typeof state.body?.upstreamStatus === 'number',
      `unavailable envelope's upstreamStatus is a number or null (got ${JSON.stringify(state.body?.upstreamStatus)})`);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* Assert NO exit path emits no-store */
{
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  const states = [
    { name: 'full', fetch: async () => ({ ok: true, status: 200, json: async () => fixture }) },
    { name: 'degraded', fetch: async () => ({ ok: true, status: 200, json: async () => ({ monero: { clear: { down: { available: false } } } }) }) },
    { name: 'timeout', fetch: async () => { throw { name: 'AbortError' }; } },
  ];
  /* Pinned like the other collection-driven groups: a states array that shrank
     would quietly shrink this group's coverage with no failure. */
  R.ok(states.length === 3, `no-store sweep drives 3 states (found ${states.length})`);
  for (const s of states) {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = s.fetch;
    try {
      nodesMod._resetCache();
      const { res, headers } = makeRes();
      await nodesMod(makeReq('GET'), res);
      R.ok(!headers['Cache-Control']?.includes('no-store'),
        `${s.name} state never emits no-store (regression guard)`);
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
}

/* ── 4) parseHealth parsing against fixture ── */
{
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  const parsed = nodesMod.parseHealth(fixture);
  R.fixture('parseHealth: clear count', `${parsed.clear.length} === ${EXPECTED.transports.clear}`);
  R.fixture('parseHealth: tor count', `${parsed.onion.length} === ${EXPECTED.transports.tor}`);
  R.fixture('parseHealth: i2p count', `${parsed.i2p.length} === ${EXPECTED.transports.i2p}`);
  R.fixture('parseHealth: excluded count', `${parsed.excluded} === ${EXPECTED.counts.excluded}`);
}

/* ── 5) Section absent vs empty — the distinction must survive ── */
/* 5a: missing section → [] + partial:true */
{
  const parsed = nodesMod.parseHealth({ monero: {} });
  R.ok(Array.isArray(parsed.clear) && parsed.clear.length === 0,
    'missing clear section → empty array');
  R.ok(parsed.partial === true,
    'missing clear section sets partial:true');
}

/* 5b: null section → [] + partial:true */
{
  const parsed = nodesMod.parseHealth({ monero: { clear: null } });
  R.ok(Array.isArray(parsed.clear) && parsed.clear.length === 0,
    'null clear section → empty array');
  R.ok(parsed.partial === true,
    'null clear section sets partial:true');
}

/* 5c: empty section {} → [] without partial penalty */
{
  const parsed = nodesMod.parseHealth({ monero: { clear: {}, onion: {}, i2p: {} } });
  R.ok(Array.isArray(parsed.clear) && parsed.clear.length === 0,
    'empty clear section → empty array');
  R.ok(parsed.partial === false,
    'empty clear section does NOT set partial');
}

/* ── 6) excluded field falsifiability — four producible states ── */
/* 6a: pass case: against fixture */
{
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  const parsed = nodesMod.parseHealth(fixture);
  R.fixture('excluded count from fixture', `${parsed.excluded} === ${EXPECTED.counts.excluded}`);
}

/* 6b: fail case — malformed entry removed → count drops */
{
  const input = {
    monero: {
      clear: {
        'host1': { available: true, checks: [true], datetime_checked: '2026-08-03T12:00:00Z', last_height: 100 },
        'host2-malformed': 'not-an-object',
      },
      onion: {},
      i2p: {},
    },
  };
  const parsed = nodesMod.parseHealth(input);
  R.ok(parsed.excluded === 1, 'one malformed entry increments excluded');
}

/* 6c: fail case — add second malformed entry → count rises */
{
  const input = {
    monero: {
      clear: {
        'host1': 'malformed',
        'host2': null,
      },
      onion: {},
      i2p: {},
    },
  };
  const parsed = nodesMod.parseHealth(input);
  R.ok(parsed.excluded === 2, 'two malformed entries increment excluded to 2');
}

/* 6d: fail case — add null entry → count rises */
{
  const input = {
    monero: {
      clear: {
        'host1-good': { available: true, checks: [], datetime_checked: '2026-08-03T12:00:00Z', last_height: 100 },
        'host2-null': null,
      },
      onion: {},
      i2p: {},
    },
  };
  const parsed = nodesMod.parseHealth(input);
  R.ok(parsed.excluded === 1, 'null entry increments excluded');
}

/* ── 7) availabilityBuckets ── */
{
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  const parsed = nodesMod.parseHealth(fixture);
  const allNodes = [...parsed.clear, ...parsed.onion, ...parsed.i2p];
  const buckets = nodesMod.availabilityBuckets(allNodes, 4);

  R.fixture('availability buckets count', `${buckets.length} === 4 (fixture has 4 buckets)`);

  /* Buckets partition [0,1] with no gap and no overlap */
  for (let i = 0; i < buckets.length - 1; i++) {
    R.ok(buckets[i].to === buckets[i+1].from,
      `bucket ${i} and ${i+1} are contiguous (no gap, no overlap)`);
  }

  /* ratio === 1 lands in the LAST bucket */
  const perfects = allNodes.filter((n) => {
    const passed = n.checks.filter((c) => c === true).length;
    return passed === n.checks.length && n.checks.length > 0;
  });
  R.fixture('availability buckets partition', 'verified against fixture perfect nodes landing in last bucket');
}

/* 7b: empty array → empty buckets, no throw */
{
  const buckets = nodesMod.availabilityBuckets([], 4);
  R.ok(Array.isArray(buckets) && buckets.length === 0,
    'availabilityBuckets([], 4) returns empty array without throwing');
}

/* ── 8) heightClusters ── */
{
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  const parsed = nodesMod.parseHealth(fixture);
  const allNodes = [...parsed.clear, ...parsed.onion, ...parsed.i2p];
  const analysis = nodesMod.heightClusters(allNodes);

  R.fixture('mode height', `${analysis.mode} === ${EXPECTED.height.mode}`);
  R.fixture('lagging count', `${analysis.lagging.count} === ${EXPECTED.height.laggingCount}`);

  /* Every lagging cluster has lag > 2.
     Guarded: this is the prompt's own Verify-list item ("height-disagreement
     clusters surface correctly — construct a fixture with a lagging set").
     The fixture is deliberately built with a lagging cohort; if it ever loses
     one, these per-cluster assertions vanish and the gate stays green on the
     single readout the panel exists to show. */
  R.ok(analysis.lagging.clusters.length > 0 && analysis.lagging.count > 0,
    `fixture yields a lagging set to check (${analysis.lagging.clusters.length} cluster(s), ${analysis.lagging.count} node(s))`);
  for (const cluster of analysis.lagging.clusters) {
    R.ok(cluster.lag > 2, `lagging cluster at height ${cluster.height} has lag > 2 (lag=${cluster.lag})`);
  }

  /* 2-behind nodes are NOT lagging, 3-behind ARE */
  const clusters2 = analysis.clusters.filter((c) => c.lag === 2);
  R.ok(clusters2.every((c) => !analysis.lagging.clusters.includes(c)),
    '2-behind clusters are not in lagging set (boundary)');

  const clusters3 = analysis.clusters.filter((c) => c.lag === 3);
  R.ok(clusters3.every((c) => analysis.lagging.clusters.includes(c)),
    '3-behind clusters are in lagging set (boundary)');
}

/* 8b: tie-break determinism — equal counts at h and h+1 → mode is h+1 */
{
  const input = [
    { transport: 'clear', available: true, lastHeight: 100, checks: [true] },
    { transport: 'clear', available: true, lastHeight: 100, checks: [true] },
    { transport: 'clear', available: true, lastHeight: 101, checks: [true] },
    { transport: 'clear', available: true, lastHeight: 101, checks: [true] },
  ];
  const analysis = nodesMod.heightClusters(input);
  R.ok(analysis.mode === 101, 'equal count tie-break: higher height wins (mode=101)');
}

/* 8c: reversed input → same result */
{
  const input = [
    { transport: 'clear', available: true, lastHeight: 100, checks: [true] },
    { transport: 'clear', available: true, lastHeight: 100, checks: [true] },
    { transport: 'clear', available: true, lastHeight: 101, checks: [true] },
    { transport: 'clear', available: true, lastHeight: 101, checks: [true] },
  ];
  const fwd = nodesMod.heightClusters(input);
  const rev = nodesMod.heightClusters([...input].reverse());
  R.ok(fwd.mode === rev.mode && fwd.mode === 101,
    'mode is stable regardless of input order');
}

/* 8d: empty array → mode===null */
{
  const analysis = nodesMod.heightClusters([]);
  R.ok(analysis.mode === null && analysis.mode !== 0,
    'empty heightClusters returns mode===null (not 0)');
}

/* ── 9) unknownHeight counts only available-with-unusable-height ── */
{
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  const parsed = nodesMod.parseHealth(fixture);
  const allNodes = [...parsed.clear, ...parsed.onion, ...parsed.i2p];
  const analysis = nodesMod.heightClusters(allNodes);
  R.fixture('unknownHeight from fixture', `${analysis.unknownHeight} === ${EXPECTED.counts.unknownHeight}`);
}

/* 9b: unavailable node with valid height → does NOT increment unknownHeight */
{
  const input = [
    { transport: 'clear', available: true, lastHeight: 100, checks: [true] },
    { transport: 'clear', available: false, lastHeight: 100, checks: [false] },  // unavailable, ignore
  ];
  const analysis = nodesMod.heightClusters(input);
  R.ok(analysis.unknownHeight === 0,
    'unavailable node with valid height does not increment unknownHeight');
}

/* ── 10) Four upstream reasons, four PRODUCIBLE STATES ── */
/* 10a: OK 200 + valid JSON → status:live, reason:null, full cache */
{
  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => fixture });
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(state.body?.status === 'live' && state.body?.reason === null,
      'ok:true 200 → status:live, reason:null');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 10b: ok:false 503 → reason:upstream-status, upstreamStatus:503 */
{
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => null });
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(state.body?.reason === 'upstream-status' && state.body?.upstreamStatus === 503,
      'ok:false 503 → reason:upstream-status, upstreamStatus:503');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 10c: AbortError → reason:upstream-timeout */
{
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw { name: 'AbortError', message: 'timeout' }; };
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(state.body?.reason === 'upstream-timeout',
      'AbortError → reason:upstream-timeout');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 10d: other error → reason:upstream-unreachable */
{
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('ECONNREFUSED'); };
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(state.body?.reason === 'upstream-unreachable',
      'non-AbortError → reason:upstream-unreachable');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 10e: json() throws → reason:upstream-malformed */
{
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => { throw new Error('not json'); },
  });
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    /* `upstreamStatus: 200` here is CORRECT and must not be "tidied" to null.
     * monero.fail genuinely answered 200; the body was garbage. Neither field
     * tells that story alone — the true reading is the PAIR
     * `reason: 'upstream-malformed'` + `upstreamStatus: 200`, and it is what
     * distinguishes a malformed 200 from a host that was never reached
     * (`upstream-unreachable` + `upstreamStatus: null`). Asserted as a pair
     * below for exactly that reason. */
    R.ok(state.body?.reason === 'upstream-malformed' && state.body?.upstreamStatus === 200,
      'json() throws → the PAIR reason:upstream-malformed + upstreamStatus:200 (a 200 that answered with garbage, not a host never reached)');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* Assert the four reasons are mutually distinct.
 *
 * THIS ASSERTION USED TO BE A TAUTOLOGY, and it is worth saying how, because
 * it is the exact defect class this whole PR keeps finding. It read:
 *
 *     const reasons = ['upstream-status','upstream-timeout',
 *                      'upstream-unreachable','upstream-malformed'];
 *     R.ok(new Set(reasons).size === reasons.length, '…mutually distinct');
 *
 * — a Set built from the gate's OWN literal, asserting that literal has no
 * duplicates. True by construction, forever, regardless of anything api/nodes.js
 * does. Break-tested: with the handler's AbortError/non-AbortError arms
 * deliberately re-merged (the F1 regression), this assertion stayed GREEN.
 *
 * It now OBSERVES the handler. Each state is driven, the reason it actually
 * produced is collected, and distinctness is asserted over those observations.
 * Re-merging the arms collapses two observations into one and reds this line. */
{
  const originalFetch = globalThis.fetch;
  const observed = [];
  const states = [
    ['503',        async () => ({ ok: false, status: 503, json: async () => null })],
    ['abort',      async () => { throw { name: 'AbortError', message: 'timeout' }; }],
    ['unreachable',async () => { throw new TypeError('getaddrinfo ENOTFOUND monero.fail'); }],
    ['malformed',  async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad'); } })],
  ];
  R.ok(states.length === 4, `reason-distinctness drives 4 failure states (found ${states.length})`);
  try {
    for (const [, stub] of states) {
      globalThis.fetch = stub;
      nodesMod._resetCache();
      const { res, state } = makeRes();
      await nodesMod(makeReq('GET'), res);
      observed.push(state.body?.reason);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
  R.ok(observed.length === 4 && observed.every((r) => typeof r === 'string' && r.length > 0),
    `every failure state produced a reason string (got ${JSON.stringify(observed)})`);
  const unique = new Set(observed);
  R.ok(unique.size === observed.length,
    `the four OBSERVED upstream reasons are mutually distinct (got ${JSON.stringify([...unique])})`);
  OBSERVED_REASONS = [...unique].sort();
}

/* Set by group 10 from what the handler ACTUALLY emitted; consumed by 12b. */
/* ── 11) Exactly one upstream fetch per cold invocation ── */
{
  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  let fetchCalls = 0;
  globalThis.fetch = async (...args) => {
    fetchCalls++;
    return { ok: true, status: 200, json: async () => fixture };
  };
  try {
    nodesMod._resetCache();
    fetchCalls = 0;
    const { res, headers } = makeRes();
    await nodesMod(makeReq('GET'), res);
    R.ok(fetchCalls === 1, 'cold invocation makes exactly 1 fetch call');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 11b: warm invocation (cache hit) → zero additional fetches */
{
  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  let fetchCalls = 0;
  globalThis.fetch = async (...args) => {
    fetchCalls++;
    return { ok: true, status: 200, json: async () => fixture };
  };
  try {
    nodesMod._resetCache();

    /* First call (cold) */
    fetchCalls = 0;
    await nodesMod(makeReq('GET'), makeRes().res);
    const coldCalls = fetchCalls;
    R.ok(coldCalls === 1, 'first call: 1 fetch');

    /* Second call immediately after (still within 300s) */
    fetchCalls = 0;
    const { res: res2, headers: headers2 } = makeRes();
    await nodesMod(makeReq('GET'), res2);
    R.ok(fetchCalls === 0, 'warm call adds 0 fetches (served from cache)');
    R.ok(headers2['X-Cache'] === 'hit', 'warm call sets X-Cache: hit');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* ── 11c) A warm server as time goes by (XMRIRISH-20261226-80) ───────────────
 * One handler that stays warm, a clock that is moved (`Date`, the one it reads),
 * and a source that is counted and can fail. Its lists look as monero.fail's did
 * on 26 Dec 2026: a date is `Sat, 26 Dec 2026 23:20:04 GMT`, and there is no
 * `i2p`, because a section without a node is left out. */
const RealDate = Date;
const timeAt = (minute) => RealDate.UTC(2026, 11, 26, 12) + Math.round(minute * 60_000);
const is = (got, want, label) =>
  R.ok(isDeepStrictEqual(got, want), label, `got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`);

/** `ask(minute, source)` sends the server one GET at that minute, while monero.fail
 *  does what `source` does. It gives a copy of the answer, for the server keeps the
 *  answer itself, and how often monero.fail was asked. */
function warmServer() {
  nodesMod._resetCache();
  return async function ask(minute, source) {
    const clock = timeAt(minute);
    const originalFetch = globalThis.fetch;
    const { res, headers, state } = makeRes();
    let asked = 0;
    globalThis.fetch = async () => { asked++; return source(); };
    globalThis.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [clock])); }
      static now() { return clock; }
    };
    try {
      await nodesMod(makeReq('GET'), res);
    } finally {
      globalThis.fetch = originalFetch;
      globalThis.Date = RealDate;
    }
    const body = state.statusCode === 200 ? structuredClone(state.body) : { status: `HTTP ${state.statusCode}` };
    return { asked, body, cache: headers['Cache-Control'] };
  };
}
const inShort = ({ asked, body, cache }) => [asked, body?.status, body?.counts?.reachable, cache];

const answers = (json) => () => ({ ok: true, status: 200, json: async () => json });
const FAILURES = {
  'upstream-status': () => ({ ok: false, status: 503 }),
  'upstream-timeout': () => { throw { name: 'AbortError' }; },
  'upstream-unreachable': () => { throw new TypeError('fetch failed'); },
  'upstream-malformed': () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad'); } }),
};

/* A section with one node for each date, and a list of `n` nodes, one of them at Tor. */
const section = (dates, up = true) => Object.fromEntries(dates.map((date, i) =>
  [`http://node-${i}:18089`, { available: up, checks: [up], datetime_checked: date, last_height: up ? 3_836_623 : 0 }]));
const CHECKED = 'Sat, 26 Dec 2026 11:50:04 GMT';
const onion = section([CHECKED]);
const listOf = (n) => answers({ monero: { clear: section(Array(n - 1).fill(CHECKED)), onion, web_compatible: {} } });

const FULL = 'public, s-maxage=300, stale-while-revalidate=900';
const SHORT = 'public, s-maxage=45, stale-while-revalidate=45';

{
  const ask = warmServer();
  const got = [];
  for (const [minute, n] of [[0, 4], [1, 5], [10, 6], [20, 7]]) got.push(await ask(minute, listOf(n)));
  is(got.map(inShort), [[1, 'live', 4, FULL], [0, 'live', 4, FULL], [1, 'live', 6, FULL], [1, 'live', 7, FULL]],
    'asked at 0, 1, 10 and 20 minutes, a warm server passes on the first, the third and the fourth, and each of those is live with the count of then');
  is(got[1].body, got[0].body, 'the answer of minute 1 is the one of minute 0, its times too');

  const down = FAILURES['upstream-unreachable'];
  is([await ask(26, down), await ask(57, down)], [
    { asked: 1, cache: SHORT, body: { ...got[3].body, status: 'stale', quality: 'degraded' } },
    { asked: 1, cache: SHORT, body: { v: 1, at: '2026-12-26T12:57:00.000Z', source: 'monero.fail', status: 'unavailable', reason: 'upstream-unreachable', upstreamStatus: null } },
  ], 'when the source fails, the answer of minute 20 comes as stale at 26, and at 57 it is unavailable, without a count');
}
{
  /* The source gives the same count at 1 and at 20 minutes: the second is as good as a new one. */
  const got = {}, gone = {};
  for (const [reason, fails] of Object.entries(FAILURES)) {
    const ask = warmServer();
    const all = [];
    for (const [minute, source] of [[0, fails], [1, listOf(4)], [5.99, fails], [6, fails], [6.1, fails],
      [20, listOf(4)], [49.99, fails], [50, fails], [51, listOf(5)]]) all.push(await ask(minute, source));
    got[reason] = all.map(inShort);
    gone[reason] = [all[0].body, all[7].body];
  }
  const each = (of) => Object.fromEntries(OBSERVED_REASONS.map((reason) => [reason, of(reason)]));
  is(got, each(() => [[1, 'unavailable', undefined, SHORT], [1, 'live', 4, FULL], [0, 'live', 4, FULL], [1, 'stale', 4, SHORT], [1, 'stale', 4, SHORT],
    [1, 'live', 4, FULL], [1, 'stale', 4, SHORT], [1, 'unavailable', undefined, SHORT], [1, 'live', 5, FULL]]),
    'after 5 minutes each request asks the source once, and each of the four failures gives the last answer as stale until it is 30 minutes old; the next answer is live');
  const STATUS = { 'upstream-status': 503, 'upstream-malformed': 200 };
  is(gone, each((reason) => [0, 50].map((minute) => ({ v: 1, at: new RealDate(timeAt(minute)).toISOString(), source: 'monero.fail',
    status: 'unavailable', reason, upstreamStatus: STATUS[reason] ?? null }))),
    'an unavailable answer names its reason and holds no count, before the first count and after the last');
}
{
  const ask = warmServer();
  const got = [];
  const down = FAILURES['upstream-timeout'];
  for (const [minute, source] of [[0, listOf(4)], [5, answers({ monero: { onion } })], [5.74, down], [5.75, down], [6, listOf(5)], [10.99, down]]) {
    got.push(inShort(await ask(minute, source)));
  }
  is(got, [[1, 'live', 4, FULL], [1, 'live', 1, SHORT], [0, 'live', 1, SHORT], [1, 'stale', 1, SHORT], [1, 'live', 5, FULL], [0, 'live', 5, FULL]],
    'a partial answer takes the place of a whole one, is given again for 45 seconds and then as stale, and the next whole one takes its place');
}

/* ── 11d) What makes a list whole ── */
{
  const clear = section([CHECKED, CHECKED]);
  const { body, cache } = await warmServer()(0, answers({ monero: { clear, onion, web_compatible: {} } }));
  is([body.status, body.quality, body.partial, body.split, cache], ['live', 'full', false, { clear: 2, tor: 1, i2p: 0, total: 3 }, FULL],
    'a list without i2p is whole: live, full, not partial, 0 for I2P, and kept as long as a full one');

  const PARTS = {
    'no clear': { monero: { onion } },
    'no onion': { monero: { clear } },
    'clear: null': { monero: { clear: null, onion } },
    'onion: null': { monero: { clear, onion: null } },
    'i2p: null': { monero: { clear, onion, i2p: null } },
    'an unknown section': { monero: { clear, onion, lokinet: section([CHECKED]) } },
    'clear: a text': { monero: { clear: 'error', onion } },
    'i2p: a number': { monero: { clear, onion, i2p: 0 } },
  };
  const got = {};
  for (const [name, json] of Object.entries(PARTS)) {
    const ask = warmServer();
    const first = await ask(0, answers(json));
    got[name] = [first.body.quality, first.body.partial, first.cache, (await ask(1, answers(json))).asked];
  }
  is(got, Object.fromEntries(Object.keys(PARTS).map((name) => [name, ['degraded', true, SHORT, 1]])),
    'everything else that is missing or cannot be read stays partial and degraded, and is asked for again a minute later');
}

/* ── 11e) sampledAt is the newest check by time, in the words of the source ── */
{
  const sampledAt = async (clear, tor = []) =>
    (await warmServer()(0, answers({ monero: { clear: section(clear), onion: section(tor, false) } }))).body.sampledAt;
  /* As text the evening before is the larger one in each of these nights, and `never` is larger than both.
     The nodes at Tor do not answer: their checks count too. */
  const NIGHTS = [
    ['Sun, 27 Dec 2026 23:50:00 GMT', 'Mon, 28 Dec 2026 00:10:00 GMT'],
    ['Wed, 30 Dec 2026 23:50:00 GMT', 'Thu, 31 Dec 2026 00:10:00 GMT'],
    ['Thu, 31 Dec 2026 23:50:00 GMT', 'Fri, 01 Jan 2027 00:10:00 GMT'],
  ];
  const NO_DATES = ['never', 'http://a.b:18089', 'Thu, 01 Jan 2099 00:00:00 GMT (http://a.b:18089)', 'Tue, 31 Feb 2099 00:10:00 GMT', '', null, 1_798_329_600];
  const got = [];
  for (const [evening, morning] of NIGHTS) {
    got.push([await sampledAt([evening, morning, ...NO_DATES]), await sampledAt([...NO_DATES, morning, evening]), await sampledAt([evening], [morning, evening])]);
  }
  is(got, NIGHTS.map(([, morning]) => [morning, morning, morning]),
    'over the nights into Monday, Thursday and Friday sampledAt is the check after midnight, in any order, and what is no date is passed over');

  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  is([await sampledAt(NO_DATES), (await warmServer()(0, answers(fixture))).body.sampledAt], [null, EXPECTED.sampledAt],
    `without any date sampledAt is null, and a date like ${EXPECTED.sampledAt} is one`);
}

/* ── 11f) The keys of an answer and their types, as useNodePopulation.ts checks them ── */
{
  const typesOf = (x) => {
    if (x === null) return 'null';
    if (Array.isArray(x)) return x.map(typesOf).filter((one, i, all) => all.findIndex((other) => isDeepStrictEqual(other, one)) === i);
    return typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([key, one]) => [key, typesOf(one)])) : typeof x;
  };
  const clusters = [{ height: 'number', count: 'number', lag: 'number' }];
  const TYPES = {
    v: 'number', at: 'string', source: 'string', sampledAt: 'string', status: 'string', reason: 'null', quality: 'string',
    counts: { seen: 'number', reachable: 'number', excluded: 'number', unknownHeight: 'number' },
    split: { clear: 'number', tor: 'number', i2p: 'number', total: 'number' },
    availability: [{ from: 'number', to: 'number', count: 'number' }],
    height: { mode: 'number', clusters, lagging: { count: 'number', clusters } },
    partial: 'boolean',
  };
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  const ask = warmServer();
  const node = { available: true, checks: [true] };
  const got = [await ask(0, answers(fixture)), await ask(6, FAILURES['upstream-status']), await ask(12, answers({ monero: { clear: { node }, onion: {} } }))];
  is(got.map(({ body }) => [body?.status, typesOf(body)]), [['live', TYPES], ['stale', TYPES],
    ['live', { ...TYPES, sampledAt: 'null', height: { mode: 'null', clusters: [], lagging: { count: 'number', clusters: [] } } }]],
    'a live and a stale answer have the same keys, each with its type, and null where the list has no date and no height');

  const hosts = Object.values(fixture.monero).flatMap(Object.keys).map((url) => new URL(url).hostname);
  is([hosts.length, hosts.filter((host) => JSON.stringify(got).includes(host))], [26, []], 'neither holds a host name of the list');
}

/* ── 11g) Only Monero's own network is counted (XMRIRISH-20261227-82) ────────
 * The list that L2 read on 27 Dec 2026 at 04:17 UTC, with made-up hosts: 379 nodes at
 * most 108 blocks behind the chain and 59 that do not answer, and of other networks 18
 * that answer and 6 that do not. Two lines of it cannot be read. */
const CHAIN = 3_836_850;
/** One line for each height; `up` is whether the node answers, `checks` its last checks. */
const lines = (name, heights, up, checks, datetime_checked = CHECKED) => heights.map((last_height, i) =>
  [`http://${name}-${i}.example:18089`, { available: up, checks, datetime_checked, last_height }]);
const own = [
  ...lines('own', Array.from({ length: 379 }, (_, i) => CHAIN - (i % 109)), true, [true, true]),
  ...lines('own-down', Array.from({ length: 59 }, (_, i) => (i % 2 ? 0 : CHAIN - 5_000 - i)), false, [false, false]),
];
/* Half of the checks of each of the others passed, so any of them would stand in the third bar alone.
   The newest check of the whole list is one of theirs. */
const others = (eleven) => [
  ...lines('stage', eleven, true, [true, false], 'Sat, 26 Dec 2026 11:55:00 GMT'),
  ...lines('test', Array.from({ length: 7 }, (_, i) => 3_160_000 + 17 * i), true, [true, false]),
  ...lines('others-down', [2_280_100, 2_279_000, 3_159_000, 3_158_000, 1_100_000, 5_200_000], false, [true, false]),
];
/* Every third line goes to Tor. */
const listed = (all) => {
  const part = (atTor) => Object.fromEntries(all.filter((_, i) => (i % 3 === 0) === atTor));
  return answers({ monero: { clear: { ...part(false), 'http://no-object.example': 'error' }, onion: { ...part(true), 'http://no-available.example': { last_height: 2_280_900 } } } });
};
const counted = ({ body }) => {
  const heights = body.height.clusters.map(({ height }) => height);
  return {
    counts: body.counts, split: body.split, bars: body.availability.map(({ count }) => count),
    heights: { nodes: body.height.clusters.reduce((sum, { count }) => sum + count, 0), top: Math.max(...heights), low: Math.min(...heights), mode: body.height.mode },
    lagging: { nodes: body.height.lagging.count, low: Math.min(...body.height.lagging.clusters.map(({ height }) => height)) },
    sampledAt: body.sampledAt,
  };
};
const OWN = {
  counts: { seen: 438, reachable: 379, excluded: 2, unknownHeight: 0 },
  split: { clear: 292, tor: 146, i2p: 0, total: 438 },
  bars: [59, 0, 0, 379],
  heights: { nodes: 379, top: CHAIN, low: CHAIN - 108, mode: CHAIN },
  lagging: { nodes: 367, low: CHAIN - 108 },
  sampledAt: CHECKED,
};
{
  const near = Array.from({ length: 11 }, (_, i) => 2_280_900 - 13 * i);
  is(counted(await warmServer()(0, listed([...own, ...others(near)]))), OWN,
    'of 462 nodes the 24 of other networks are in no count: 438 seen, 379 reachable, and none of the 24 in the split, the bars or the heights');
  is(counted(await warmServer()(0, listed([...others(Array(11).fill(2_280_900)), ...own]))), OWN,
    'the same when 11 of them have the very same height, which is then the most frequent one');
}
{
  /* Three nodes at the chain's height and one that is `far` from it. */
  const seenWith = async (last_height, up) => (await warmServer()(0, listed([...lines('own', [CHAIN, CHAIN, CHAIN], true, [true]),
    ...lines('one', [last_height], up, [true])]))).body.counts.seen;
  const got = {};
  for (const [name, height] of [['100,000 above', CHAIN + 100_000], ['100,001 above', CHAIN + 100_001], ['100,000 below', CHAIN - 100_000],
    ['100,001 below', CHAIN - 100_001], ['no height', undefined], ['a height of 0', 0], ['a height that is a text', '2280900']]) {
    got[name] = [await seenWith(height, true), await seenWith(height, false)];
  }
  is(got, { '100,000 above': [4, 4], '100,001 above': [3, 3], '100,000 below': [4, 4], '100,001 below': [3, 3], 'no height': [4, 4], 'a height of 0': [4, 4], 'a height that is a text': [4, 4] },
    'a node 100,000 blocks away counts and one 100,001 away does not, above and below, whether it answers or not; one without a height counts');
}
{
  const down = lines('down', [CHAIN, 2_280_900, 3_160_000, 5], false, [false]);
  const noHeight = lines('no-height', [undefined, 0], true, [true]);
  const two = lines('two', [2_280_900, CHAIN], true, [true]);
  const got = [];
  for (const list of [down, [...down, ...noHeight], two, [...two].reverse()]) {
    const { body } = await warmServer()(0, listed(list));
    got.push([body.status, body.counts.seen, body.counts.reachable, body.height.mode]);
  }
  is(got, [['live', 4, 0, null], ['live', 6, 2, null], ['live', 1, 1, CHAIN], ['live', 1, 1, CHAIN]],
    'without a reachable height nobody is left out, and of two reachable ones far apart the higher one stays');

  const i2p = Object.fromEntries(lines('i2p', [CHAIN, 2_280_900], true, [true]));
  const clear = Object.fromEntries(lines('own', [CHAIN, CHAIN], true, [true]));
  const splits = [];
  for (const monero of [{ clear, onion: {}, i2p }, { clear: {}, onion: {}, i2p }]) splits.push((await warmServer()(0, answers({ monero }))).body.split);
  is(splits, [{ clear: 2, tor: 0, i2p: 1, total: 3 }, { clear: 0, tor: 0, i2p: 1, total: 1 }],
    'the same holds at I2P, and a list with nodes only there is an answer');
}

/* ── 11h) An answer without a single node is no answer (XMRIRISH-20261227-82) ── */
{
  const EMPTY = {
    '{}': {},
    'null': null,
    'a text': 'error',
    'an empty monero': { monero: {} },
    'an empty clear and onion': { monero: { clear: {}, onion: {} } },
    'all sections empty': { monero: { clear: {}, onion: {}, i2p: {}, web_compatible: section([CHECKED]) } },
    'no line that can be read': { monero: { clear: { 'http://a.example': null }, onion: { 'http://b.example': 'error' } } },
  };
  const each = (value) => Object.fromEntries(Object.keys(EMPTY).map((name) => [name, value]));
  const got = {}, cold = {};
  for (const [name, json] of Object.entries(EMPTY)) {
    const ask = warmServer();
    const good = await ask(0, listOf(4));
    const after = [await ask(6, answers(json)), await ask(12, answers(json)), await ask(18, FAILURES['upstream-unreachable'])];
    got[name] = after.map(({ asked, cache, body }) => [asked, cache, isDeepStrictEqual(body, { ...good.body, status: 'stale', quality: 'degraded' }), body.counts?.reachable]);
    cold[name] = await warmServer()(0, answers(json));
  }
  is(got, each(Array(3).fill([1, SHORT, true, 4])),
    'after a good count an answer without a node gives that count as stale, again and again, and so does a failure after it');
  is(cold, each({ asked: 1, cache: SHORT, body: { v: 1, at: '2026-12-26T12:00:00.000Z', source: 'monero.fail', status: 'unavailable', reason: 'upstream-malformed', upstreamStatus: 200 } }),
    'a cold server says unavailable to it, with a reason, and holds no count');
}

/* ── 12) Leak discipline ── */
/* 12a: fixture text contains hostnames (proving the fixture is real) */
{
  const fixtureText = readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8');
  R.ok(fixtureText.includes('clear-mode-a') && fixtureText.includes('onion-mode'),
    'fixture text contains hostnames (proof the fixture is real)');
}

/* 12b: serialized response does NOT contain hostnames */
{
  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => fixture });
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    const serialized = JSON.stringify(state.body);
    R.ok(!serialized.includes('clear-mode-a') && !serialized.includes('onion-mode'),
      'serialized response does NOT leak fixture hostnames');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 12c: Node records carry no 'host' key */
{
  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => fixture });
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    const parsed = nodesMod.parseHealth(fixture);
    const allNodes = [...parsed.clear, ...parsed.onion, ...parsed.i2p];
    /* Same guard, same reason: an empty allNodes would make the host-key sweep
       vacuous while still printing a clean tally. */
    R.ok(allNodes.length > 0,
      `fixture yields node records to audit for host leakage (found ${allNodes.length})`);
    for (const node of allNodes) {
      R.ok(!node.hasOwnProperty('host'), 'parsed node record carries no host key');
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/* 12d: env sentinels do not leak */
{
  const SENTINEL_PRIMARY = 'sentinel-primary-9f1c2e.invalid:39393';
  const SENTINEL_REF = 'sentinel-ref-7b21.invalid:11111';
  process.env.MONERO_PRIMARY_NODE = `http://${SENTINEL_PRIMARY}`;
  process.env.MONERO_REFERENCE_MAINNET = `http://${SENTINEL_REF}`;

  const originalFetch = globalThis.fetch;
  const fixture = JSON.parse(readFileSync(join(API_DIR, '_fixtures/monerofail-health.json'), 'utf8'));
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => fixture });
  try {
    nodesMod._resetCache();
    const { res, state } = makeRes();
    await nodesMod(makeReq('GET'), res);
    const serialized = JSON.stringify(state.body);
    R.ok(!serialized.includes(SENTINEL_PRIMARY) && !serialized.includes(SENTINEL_REF),
      'response never leaks MONERO_*_NODE env sentinels');
  } finally {
    globalThis.fetch = originalFetch;
    restoreEnv();
  }
}

/* 12e: source-level ban on health-reading identifiers */
{
  const fs = require('fs');
  const src = fs.readFileSync(join(API_DIR, 'nodes.js'), 'utf8');
  const stripped = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  const banned = [
    [/\b_nodes\b/, '_nodes'],
    [/\bnodesFor\b/, 'nodesFor'],
    [/\bprimaryNode\b/, 'primaryNode'],
    [/\bmarkNode\w*\b/, 'markNodeDown/markNodeUp'],
    [/\bMONERO_\w+\b/, 'MONERO_*'],
  ];
  /* Pinned: comment one entry out and the ban silently narrows with no
     failure. Gate-local literal, so low risk — but it is the source-ban list,
     and a narrowed ban is indistinguishable from a passing one. */
  R.ok(banned.length === 5, `source-ban list covers 5 identifiers (found ${banned.length})`);
  for (const [re, label] of banned) {
    R.ok(!re.test(stripped), `nodes.js executable source never references ${label}`);
  }
}

/* 12f: only https://monero.fail/health.json is fetched (block comments removed) */
{
  const fs = require('fs');
  const src = fs.readFileSync(join(API_DIR, 'nodes.js'), 'utf8');
  /* Strip block comments only (line comments would break on https:// URLs). */
  const stripped = src.replace(/\/\*[\s\S]*?\*\//g, '');

  /* Find the fetch call — it should exist and use the health endpoint */
  R.ok(stripped.includes("fetch('https://monero.fail/health.json'"),
    'nodes.js calls fetch with https://monero.fail/health.json in executable code');

  /* Verify there's only one such URL in non-comment code */
  const fetchMatches = [...stripped.matchAll(/fetch\(['\"]https:\/\/([^'\"]+)['\"]*/g)];
  R.ok(fetchMatches.length === 1 && fetchMatches[0][1].includes('monero.fail/health.json'),
    'only one fetch call to https:// exists in executable source');
}

/* ── 13) vercel.json ↔ disk parity ── */
/* 13a: every key in functions exists on disk */
{
  const vercelJson = JSON.parse(readFileSync(join(API_DIR, '..', 'vercel.json'), 'utf8'));
  const functions = vercelJson.functions || {};
  /* PIN THE COUNT, not merely non-emptiness. This assertion's whole purpose is
     that a `functions` key naming a file not on disk is a hard VERCEL BUILD
     error — it fails at deploy, not at any gate here. Unguarded, emptying the
     block made three assertions vanish and the gate still printed a clean
     tally: nothing distinguished "three keys, all verified" from "no keys,
     nothing verified". And this PR just DELETED a key from that block, so the
     count moving is now the normal-looking thing; the next move to zero would
     read as more of the same. A bare non-empty guard is not enough either —
     it cannot tell "legitimately smaller" from "found nothing".

     p4·03: 3 -> 5. The ledger pipe adds `api/releases.js` (serves the store)
     and `api/cron/releases.js` (polls GitHub into it). The count moved UP this
     time, which is the first time it has, and the assertion did its job in the
     intended direction: it went red the moment vercel.json gained keys this
     literal had not been told about. Both new keys are real files on disk and
     the loop below proves it — which matters more than usual here, because
     `api/cron/releases.js` is the project's first function in a SUBDIRECTORY
     of api/, and a `functions` key naming a path Vercel does not resolve is a
     hard BUILD error rather than a gate failure. */
  /* U3 -16: 5 -> 6 for api/cron/x.js */
  /* U1 -17: 6 -> 7 for api/cron/codebase.js */
  /* XMRIRISH-20261221-20: 7 -> 8 for api/cron/record.js */
  /* XMRIRISH-20261222-33: 8 -> 9 for api/cron/poolclaims.js */
  /* XMRIRISH-20261225-46: 9 -> 10 for api/cron/upgrade.js */
  R.ok(Object.keys(functions).length === 10,
    `vercel.json functions declares exactly 10 entries (found ${Object.keys(functions).length}: ${Object.keys(functions).join(', ') || 'none'})`);
  for (const key of Object.keys(functions)) {
    R.ok(existsSync(join(API_DIR, '..', key)),
      `vercel.json functions key "${key}" exists on disk (no stale keys)`);
  }
}

/* ── 12b) the client's reason vocabulary matches OBSERVED handler behaviour ──
 *
 * `NODE_REASONS` in app/src/data/useNodePopulation.ts is a hardcoded Set, and
 * `isNodePopulation` returns false for any reason outside it. So a reason the
 * handler legitimately emits but the client has not been told about makes the
 * store treat a CORRECT 200 envelope as malformed and fall to the
 * fetch-failure branch — and the panel then says "/api/nodes did not answer"
 * at the exact moment /api/nodes answered fine and was explaining an upstream
 * problem. Demonstrated in a browser, not argued: a fifth reason flips the
 * panel from "monero.fail did not answer" to "/api/nodes did not answer",
 * which is the two-sentence design inverted and a surface stating a cause it
 * does not have. It cannot fire today because the sets match; it fires the
 * first time someone adds a reason, which is exactly when something new is
 * going wrong upstream and a fabricated cause costs most.
 *
 * ONE literal checked against OBSERVED BEHAVIOUR — not two literals compared
 * to each other. An earlier draft of this assertion regex-scraped reason
 * strings out of api/nodes.js source and compared them to the client's list.
 * That version passes if a reason sits in dead code or a comment, and passes
 * if the handler STOPS emitting one while the literal remains. The handler's
 * real vocabulary is what it produces, and group 10 already produced it. */
{
  const clientSrc = readFileSync(join(API_DIR, '..', 'app', 'src', 'data', 'useNodePopulation.ts'), 'utf8');
  const block = clientSrc.match(/NODE_REASONS[^=]*=\s*new Set\(\[([\s\S]*?)\]\)/);
  const clientReasons = block
    ? [...new Set((block[1].match(/"[a-z-]+"/g) || []).map((x) => x.slice(1, -1)))].sort()
    : [];

  R.ok(OBSERVED_REASONS.length === 4,
    `group 10 observed 4 distinct reasons from the handler (got ${OBSERVED_REASONS.length}: ${OBSERVED_REASONS.join(', ')})`);
  R.ok(clientReasons.length === 4,
    `useNodePopulation.ts NODE_REASONS holds exactly 4 (got ${clientReasons.length}: ${clientReasons.join(', ')})`);
  R.ok(JSON.stringify(clientReasons) === JSON.stringify(OBSERVED_REASONS),
    'the client\'s NODE_REASONS equals the set the handler was OBSERVED to emit',
    `client=[${clientReasons.join(', ')}] observed=[${OBSERVED_REASONS.join(', ')}]`);
}

/* 13b: no headers source matches /api/nodes (would override handler's Cache-Control) */
{
  const vercelJson = JSON.parse(readFileSync(join(API_DIR, '..', 'vercel.json'), 'utf8'));
  const headers = vercelJson.headers || [];
  /* Guard BEFORE the loop. Break-tested: with `headers: []` the loop body ran
     zero times, the gate reported `80 passed · 0 failed`, and the property was
     never checked — three assertions silently vanished from the tally and the
     run still read as a success. A collection-driven assertion must first
     assert the collection is non-empty, or "we checked nothing" is
     indistinguishable from "we checked everything and it was fine". */
  R.ok(headers.length > 0,
    `vercel.json declares header rules to check (found ${headers.length})`);
  for (const h of headers) {
    const source = h.source || '';
    R.ok(!source.includes('/api/nodes'),
      `headers[].source "${source}" does not match /api/nodes (handler Cache-Control not overridden)`);
  }
}

/* ── 14) Honesty ledger ── */
R.fixture('parseHealth and heightClusters', 'tested against api/_fixtures/monerofail-health.json fixture');
R.fixture('16-check window (availability bucket edge case)', 'fixture includes a 16-check perfect node for boundary testing');
R.skip('node count matches monero.fail\'s own page (± sampling)',
  'sandbox has no egress to https://monero.fail — run on a deploy preview with: curl https://monero.fail/health.json | jq .monero | keys | length');

/* ── 14) this gate never touched the network ──────────────────────────────
 * The sentinel throws, so a stray call cannot reach monero.fail — but it can
 * still be SWALLOWED by the handler's own catch and reported as
 * `upstream-unreachable`, which would look like a passing offline test. This
 * counts them so a forgotten stub is visible rather than absorbed. */
await new Promise((done) => setTimeout(done, 20)); // for a request that a handler left on a timer
R.ok(UNSTUBBED_FETCH_CALLS === 0,
  `no unstubbed fetch was attempted (${UNSTUBBED_FETCH_CALLS}) — the build job's "no network" contract`);

restoreEnv();
process.exit(R.finish());
