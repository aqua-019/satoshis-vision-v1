/* verify-markets.mjs — offline unit test for api/markets.js.
   Run: node api/_tests/verify-markets.mjs
   This sandbox cannot reach api.coingecko.com, so we verify the pure
   isPegged / isDerivative / selectMembers / parseDays / cacheSeconds /
   downsample / pool helpers against committed fixtures that mirror
   real coins/markets rows (api/_fixtures/cg-markets-privacy.json,
   api/_fixtures/cg-markets-majors.json). Same style as verify-feeds.mjs.
   Live-network verification is deferred to a post-deploy curl pass. */

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import marketsHandler, {
  isPegged,
  isDerivative,
  selectMembers,
  parseDays,
  cacheSeconds,
  downsample,
  pool,
  payloadQuality,
  cacheHeadersFor,
  backoffDelays,
  cgHeaders,
  DEGRADED_S_MAXAGE,
  _resetCache as resetMarketsCache,
} from '../markets.js';
import coingeckoHandler, { _resetCache as resetCgCache } from '../coingecko.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

let failed = 0;
function ok(cond, msg) {
  if (cond) {
    console.log(`✅ ${msg}`);
  } else {
    console.log(`❌ ${msg}`);
    failed++;
  }
}

const privacyFixture = JSON.parse(readFileSync(join(__dirname, '..', '_fixtures', 'cg-markets-privacy.json'), 'utf8'));
const majorsFixture = JSON.parse(readFileSync(join(__dirname, '..', '_fixtures', 'cg-markets-majors.json'), 'utf8'));
const privacyRows = privacyFixture.rows;
const majorsRows = majorsFixture.rows;

function byId(rows, id) {
  return rows.find((r) => r.id === id);
}
const majorsById = {};
for (const r of majorsRows) majorsById[r.id] = r;

/* ── isPegged ──────────────────────────────────────────────────────── */

ok(isPegged(byId(majorsRows, 'tether')) === true, 'isPegged: USDT (ath 1.32, atl 0.5725) -> true');
ok(isPegged(byId(majorsRows, 'usd-coin')) === true, 'isPegged: USDC -> true');
ok(isPegged(byId(majorsRows, 'dai')) === true, 'isPegged: DAI (ath 3.67, price 1.00) -> true via the |p-1| disjunct');
ok(isPegged(byId(majorsRows, 'euro-coin')) === true, 'isPegged: EURC -> true');
ok(isPegged(byId(majorsRows, 'bitcoin')) === false, 'isPegged: BTC -> false');
ok(isPegged(byId(majorsRows, 'legit-dollar-coin')) === false,
  'isPegged: legit $1.00 coin (ath $47, atl $0.02) -> FALSE (over-filter guard)');

/* Defensive: missing/garbage fields never throw and never look pegged. */
ok(isPegged({}) === false, 'isPegged({}) -> false, no throw');
ok(isPegged({ current_price: 'n/a', ath: 10, atl: 1 }) === false, 'isPegged: non-finite price -> false, no throw');

/* ── isDerivative ──────────────────────────────────────────────────── */

ok(isDerivative(byId(majorsRows, 'wrapped-bitcoin'), majorsById) === true, 'isDerivative: WBTC -> true (descriptor)');
ok(isDerivative(byId(majorsRows, 'staked-ether'), majorsById) === true, 'isDerivative: stETH -> true (descriptor)');
ok(isDerivative(byId(majorsRows, 'wrapped-steth'), majorsById) === true, 'isDerivative: wstETH -> true (descriptor)');
ok(isDerivative(byId(majorsRows, 'coinbase-wrapped-btc'), majorsById) === true, 'isDerivative: cbBTC -> true (descriptor)');
ok(isDerivative(byId(majorsRows, 'innocuous-btc-fund'), majorsById) === true,
  'isDerivative: BTC-priced coin with an innocuous name -> true (price-shadow backstop)');
ok(isDerivative(byId(majorsRows, 'bitcoin'), majorsById) === false, 'isDerivative: BTC itself -> false');
ok(isDerivative(byId(majorsRows, 'ethereum'), majorsById) === false, 'isDerivative: ETH itself -> false');

/* ── selectMembers: peers ─────────────────────────────────────────── */

const peers = selectMembers(privacyRows, { pinId: 'monero', chartN: 6, listN: 10 });

ok(peers.members[0]?.id === 'monero' && peers.members[0]?.pinned === true && peers.members[0]?.charted === true,
  'selectMembers(peers): XMR pinned at index 0, pinned:true, charted:true');
ok(peers.members.slice(1).every((m) => m.id !== 'monero'),
  'selectMembers(peers): monero never duplicated among the others');
ok(peers.members.length === 10, 'selectMembers(peers): exactly listN=10 members');
ok(peers.members.filter((m) => m.charted).length === 6, 'selectMembers(peers): exactly chartN=6 charted');

for (const [id, reason] of [
  ['tether', 'pegged'],
  ['shadow-coin', 'no-rank'],
  ['wrapped-monero', 'derivative'],
  ['void-cap-coin', 'no-marketcap'],
  ['glitch-price-coin', 'invalid-price'],
  ['monero', 'pinned'],
]) {
  const hit = peers.excluded.find((e) => e.id === id);
  ok(!!hit && hit.reason === reason, `selectMembers(peers): excluded[] has {id:"${id}", reason:"${reason}"}`);
}
ok(peers.excluded.length === 6, 'selectMembers(peers): excluded[] has exactly the 6 logged drops (no rank-cutoff noise)');

/* ── selectMembers: majors ────────────────────────────────────────── */

const majors = selectMembers(majorsRows, { pinId: 'monero', chartN: 9, listN: 9 });

ok(majors.members[0]?.id === 'monero' && majors.members[0]?.pinned === true && majors.members[0]?.charted === true,
  'selectMembers(majors): XMR pinned at index 0, pinned:true, charted:true');
ok(majors.members.slice(1).every((m) => m.id !== 'monero'),
  'selectMembers(majors): monero never duplicated among the others');
ok(majors.members.length === 9, 'selectMembers(majors): exactly listN=9 members');
ok(majors.members.filter((m) => m.charted).length === 9, 'selectMembers(majors): exactly chartN=9 charted (listN==chartN)');
ok(majors.members.every((m) => m.id !== 'legit-dollar-coin'),
  'selectMembers(majors): legit-dollar-coin loses the rank cutoff (8 majors outrank it), not selected');
ok(!majors.excluded.some((e) => e.id === 'legit-dollar-coin'),
  'selectMembers(majors): legit-dollar-coin is NOT in excluded[] (valid candidate, just rank-cut, not a heuristic drop)');

for (const [id, reason] of [
  ['tether', 'pegged'],
  ['usd-coin', 'pegged'],
  ['dai', 'pegged'],
  ['euro-coin', 'pegged'],
  ['wrapped-bitcoin', 'derivative'],
  ['staked-ether', 'derivative'],
  ['wrapped-steth', 'derivative'],
  ['coinbase-wrapped-btc', 'derivative'],
  ['innocuous-btc-fund', 'derivative'],
  ['no-rank-major', 'no-rank'],
  ['monero', 'pinned'],
]) {
  const hit = majors.excluded.find((e) => e.id === id);
  ok(!!hit && hit.reason === reason, `selectMembers(majors): excluded[] has {id:"${id}", reason:"${reason}"}`);
}

/* ── parseDays ─────────────────────────────────────────────────────── */

ok(parseDays('30') === 30, 'parseDays("30") -> 30');
ok(parseDays('31') === undefined, 'parseDays("31") -> undefined (not one of the four, refused)');
ok(parseDays('') === undefined, 'parseDays("") -> undefined (refused)');
ok(parseDays('abc') === undefined, 'parseDays("abc") -> undefined (refused)');
ok(parseDays('365') === 365, 'parseDays("365") -> 365');
ok(parseDays('7') === 7, 'parseDays("7") -> 7');
ok(parseDays(undefined) === 30, 'parseDays(undefined) -> 30');
ok(parseDays('90') === 90, 'parseDays("90") -> 90');
ok(parseDays('1000') === undefined, 'parseDays("1000") -> undefined (refused, not clamped)');

/* ── cacheSeconds ──────────────────────────────────────────────────── */

ok(JSON.stringify(cacheSeconds(7)) === JSON.stringify({ sMaxAge: 900, swr: 86400 }), 'cacheSeconds(7) -> 900/86400');
ok(JSON.stringify(cacheSeconds(30)) === JSON.stringify({ sMaxAge: 1800, swr: 86400 }), 'cacheSeconds(30) -> 1800/86400');
ok(JSON.stringify(cacheSeconds(90)) === JSON.stringify({ sMaxAge: 3600, swr: 86400 }), 'cacheSeconds(90) -> 3600/86400');
ok(JSON.stringify(cacheSeconds(365)) === JSON.stringify({ sMaxAge: 3600, swr: 86400 }), 'cacheSeconds(365) -> 3600/86400');

/* ── downsample ────────────────────────────────────────────────────── */

const bigSeries = [];
const startT = 1_700_000_000_000;
for (let i = 0; i < 720; i++) {
  bigSeries.push([startT + i * 3_600_000, 100 + Math.sin(i / 11) * 10]);
}

const sampled = downsample(bigSeries, 400);

ok(sampled.length === 400, 'downsample(720 points, 400) -> exactly 400 points');
ok(sampled[0] === bigSeries[0], 'downsample: first point is byte-identical (same reference) to input[0]');
ok(sampled[sampled.length - 1] === bigSeries[bigSeries.length - 1],
  'downsample: last point is byte-identical (same reference) to input[last]');

let monotonic = true;
for (let i = 1; i < sampled.length; i++) {
  if (sampled[i][0] < sampled[i - 1][0]) monotonic = false;
}
ok(monotonic, 'downsample: output is monotonic (non-decreasing) in t');

const inputSet = new Set(bigSeries);
ok(sampled.every((pt) => inputSet.has(pt)), 'downsample: every output point exists in the input (nothing synthesised)');

/* n <= max: pass-through, no truncation. */
const small = [[1, 1], [2, 2], [3, 3]];
const smallOut = downsample(small, 400);
ok(smallOut.length === 3 && smallOut.every((pt, i) => pt === small[i]), 'downsample: n <= max returns all input points, same references');
ok(downsample([], 400).length === 0, 'downsample([], 400) -> [] (no throw)');

/* ── downsample keeps the lowest and the highest (XMRIRISH-20261227-82) ── */

const HOUR = 3_600_000;
/* One point an hour, as CoinGecko gives them for up to 90 days. */
const hourly = (prices) => prices.map((price, i) => [startT + i * HOUR, price]);
/* What each shortened list has to be: `max` points of the list itself, each once, in its order, with its two ends. */
function isShortened(list, out, max) {
  const at = new Map(list.map((pt, i) => [pt, i]));
  return out.length === max && out[0] === list[0] && out[max - 1] === list[list.length - 1]
    && out.every((pt, i) => at.has(pt) && (i === 0 || at.get(pt) > at.get(out[i - 1])));
}

{
  const n = 2160;
  const prices = Array.from({ length: n }, (_, i) => 300 + Math.sin(i / 40) * 20);
  const wrong = [];
  for (let low = 0; low < n; low++) {
    for (const high of [low - 1, low + 1, n - 1 - low, (low * 7 + 1000) % n]) {
      if (high < 0 || high >= n || high === low) continue;
      const list = hourly(prices);
      list[low][1] = 100;
      list[high][1] = 900;
      const out = downsample(list, 400);
      if (!isShortened(list, out, 400) || !out.includes(list[low]) || !out.includes(list[high])) wrong.push([low, high]);
    }
  }
  ok(wrong.length === 0, `downsample: of 2,160 prices the lowest and the highest are among the 400, at every place, with the first and the last, in order, each a real one (${wrong.length} wrong, first at ${JSON.stringify(wrong[0] ?? null)})`);
}
{
  /* Groups of 11 or 12 hours. Each whole group between the ends gives its own lowest and highest, not only the list's. */
  const list = hourly(Array.from({ length: 2160 }, (_, i) => 300 + ((i * 7919) % 2161) / 10));
  const kept = new Set(downsample(list, 400));
  const groups = 179;
  const lost = [];
  for (let g = 0; g < groups; g++) {
    const group = list.slice(1 + Math.floor((g * 2158) / groups), 1 + Math.floor(((g + 1) * 2158) / groups));
    const byPrice = [...group].sort((a, b) => a[1] - b[1]);
    if (!kept.has(byPrice[0]) || !kept.has(byPrice[byPrice.length - 1])) lost.push(g);
  }
  ok(lost.length === 0, `downsample: each of the ${groups} groups between the ends gives its lowest and its highest price (${lost.length} did not)`);
}
{
  const equal = hourly(Array(2160).fill(1));
  ok(isShortened(equal, downsample(equal, 400), 400), 'downsample: 2,160 equal prices -> 400 points, each once, in order');

  /* Two of three prices are missing, a whole day too, and one is a text. None of them is taken for a price of 0. */
  const gaps = hourly(Array.from({ length: 2160 }, (_, i) => (i % 3 || (i > 999 && i < 1024) ? [null, undefined, NaN, '0'][i % 4] : 300 + (i % 50))));
  gaps[1501][1] = 200;
  gaps[1502][1] = 800;
  const out = downsample(gaps, 400);
  ok(isShortened(gaps, out, 400) && out.includes(gaps[1501]) && out.includes(gaps[1502]),
    'downsample: a list with gaps -> 400 points with its lowest and its highest price, and a missing one is neither');

  const walk = (n) => hourly(Array.from({ length: n }, (_, i) => 300 + ((i * 37) % 101)));
  const [exact, one] = [walk(400), walk(401)];
  const same = downsample(exact, 400);
  ok(same.length === 400 && same.every((pt, i) => pt === exact[i]), 'downsample: exactly 400 points come back as they are');
  const shorter = downsample(one, 400);
  ok(isShortened(one, shorter, 400) && [300, 400].every((price) => shorter.some((pt) => pt[1] === price)),
    'downsample: of 401 points 400 come back, the lowest and the highest price among them');

  const wrong = [];
  for (let max = 2; max <= 60; max++) {
    for (const n of [max + 1, max + 2, 3 * max, 300]) {
      const list = walk(n);
      if (!isShortened(list, downsample(list, max), max)) wrong.push([n, max]);
    }
  }
  ok(wrong.length === 0, `downsample: a longer list gives exactly as many as asked for, 2 to 60 (wrong: ${JSON.stringify(wrong)})`);
}
{
  /* The page breaks a line at a step of more than three usual ones. Between two hours that both have a price there is no gap to show. */
  const { splitSegments } = await import('../../app/src/pages/markets/geometry.ts');
  let seed = 1;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const SHAPES = {
    'a walk': (p) => p * (1 + (random() - 0.5) / 50),
    'noise': () => 300 + random(),
    'rare jumps': (p) => (random() < 0.1 ? p * (1 + (random() - 0.5) / 10) : p),
  };
  const broken = [];
  for (const [name, next] of Object.entries(SHAPES)) {
    for (const n of [721, 2161]) for (let k = 0; k < 40; k++) {
      let price = 300;
      const list = hourly(Array.from({ length: n }, () => (price = next(price))));
      if (splitSegments(downsample(list, 400).map(([t, v]) => ({ t, v }))).length !== 1) broken.push([name, n]);
    }
  }
  ok(broken.length === 0, `downsample: the page draws a shortened list without a gap as one line, 240 made-up lists (${broken.length} broken, first ${JSON.stringify(broken[0] ?? null)})`);
}

/* ── pool ──────────────────────────────────────────────────────────── */

const poolResults = await pool([1, 2, 3, 4, 5, 6, 7], 4, async (n) => {
  await new Promise((r) => setTimeout(r, (7 - n) % 3));
  return n * 10;
});
ok(JSON.stringify(poolResults) === JSON.stringify([10, 20, 30, 40, 50, 60, 70]),
  'pool: output order matches input order regardless of completion timing');

let maxConcurrent = 0;
let concurrent = 0;
await pool(Array.from({ length: 10 }, (_, i) => i), 4, async () => {
  concurrent++;
  maxConcurrent = Math.max(maxConcurrent, concurrent);
  await new Promise((r) => setTimeout(r, 5));
  concurrent--;
  return null;
});
ok(maxConcurrent <= 4, `pool: never exceeds the requested concurrency (saw max ${maxConcurrent})`);
ok(maxConcurrent > 1, 'pool: actually runs concurrently, not serially');

ok((await pool([], 4, async () => 1)).length === 0, 'pool([], 4, fn) -> [] (no throw)');

/* ── v6.0.6 regression guard: payload quality gates cache TTL ──────────
   The v6.0.5 bug was NOT that CoinGecko 429'd — that is expected on a free
   tier. It was that a payload full of failed series got the same 30-minute
   s-maxage as a good one, so a single unlucky cold fan-out was pinned in the
   CDN and served to everyone. These are the assertions that catch that. */
console.log('\n-- payload quality / cache TTL --');

const liveSeries = (id) => ({ id, symbol: id.toUpperCase(), status: 'live', at: 1, t: [1, 2], p: [3, 4] });
const goodBody = {
  partial: false,
  rankings: { peers: { status: 'live', members: [] }, majors: { status: 'live', members: [] } },
  series: { peers: [liveSeries('monero')], majors: [liveSeries('bitcoin')] },
};
const withSeriesStatus = (status) => ({
  ...goodBody,
  series: { peers: [{ ...liveSeries('monero'), status }], majors: [liveSeries('bitcoin')] },
});

ok(payloadQuality(goodBody) === 'full', 'quality: all-live payload -> full');
ok(payloadQuality({ ...goodBody, partial: true }) === 'degraded', 'quality: partial:true -> degraded');
ok(payloadQuality(withSeriesStatus('unavailable')) === 'degraded', 'quality: any unavailable series -> degraded');
ok(payloadQuality(withSeriesStatus('stale')) === 'degraded', 'quality: any stale series -> degraded');
ok(
  payloadQuality({ ...goodBody, rankings: { peers: { status: 'stale', members: [] }, majors: { status: 'live', members: [] } } }) === 'degraded',
  'quality: a non-live RANKING alone -> degraded',
);
ok(payloadQuality({ ...goodBody, series: { peers: [], majors: [] } }) === 'degraded', 'quality: empty series -> degraded');
ok(payloadQuality(null) === 'degraded' && payloadQuality(undefined) === 'degraded', 'quality: null/undefined -> degraded (no throw)');

// The core guard. A degraded payload must never inherit the long TTL.
for (const days of [7, 30, 90, 365]) {
  const full = cacheHeadersFor(days, 'full');
  const degraded = cacheHeadersFor(days, 'degraded');
  ok(full.sMaxAge === cacheSeconds(days).sMaxAge, `cacheHeadersFor(${days},full) keeps the long s-maxage (${full.sMaxAge}s)`);
  ok(degraded.sMaxAge === DEGRADED_S_MAXAGE, `cacheHeadersFor(${days},degraded) drops to ${DEGRADED_S_MAXAGE}s`);
  ok(degraded.sMaxAge < full.sMaxAge, `cacheHeadersFor(${days}): degraded is strictly shorter than full`);
  ok(degraded.swr <= DEGRADED_S_MAXAGE, `cacheHeadersFor(${days},degraded) does not serve a failure for 24h via SWR`);
}
ok(cacheHeadersFor(30, 'full').swr === 86400, 'cacheHeadersFor(30,full) keeps the 24h stale-while-revalidate');

console.log('\n-- backoff --');
const delays = backoffDelays();
ok(Array.isArray(delays) && delays.length === 1 && delays[0] === 2000,
  `backoffDelays: single 2000ms retry so 429s do not multiply against the minute window (got ${JSON.stringify(delays)})`);

console.log('\n-- api key --');
ok(cgHeaders({}).Accept === 'application/json', 'cgHeaders: Accept always set');
ok(cgHeaders({})['x-cg-demo-api-key'] === undefined, 'cgHeaders: no key env -> no key header (anonymous tier still works)');
ok(cgHeaders({ COINGECKO_API_KEY: 'CG-test' })['x-cg-demo-api-key'] === 'CG-test', 'cgHeaders: key env -> x-cg-demo-api-key header');

console.log('\n-- coingecko X3 named queries, cache TTLs, failure logging & degraded 200 --');
{
  const realFetch = globalThis.fetch;
  const realWarn = console.warn;
  const warns = [];
  console.warn = (...args) => warns.push(args);

  function mkRes() {
    const headers = {};
    const state = { statusCode: 200, body: null };
    const res = {
      setHeader(k, v) { headers[k] = v; return res; },
      status(code) { state.statusCode = code; return res; },
      json(obj) { state.body = obj; return res; },
      end(chunk) { if (chunk !== undefined) state.body = chunk; return res; },
    };
    return { res, headers, state };
  }

  /* A stubbed request without an address has the one that its query makes, in the query's order. */
  const withUrl = (path, req) => {
    const pairs = Object.entries(req.query).flatMap(([k, v]) => [v].flat().map((one) => [k, one]));
    return { url: `${path}?${new URLSearchParams(pairs)}`, ...req };
  };
  const askCoingecko = (req, res) => coingeckoHandler(withUrl('/api/coingecko', req), res);
  const askMarkets = (req, res) => marketsHandler(withUrl('/api/markets', req), res);

  try {
    resetCgCache();
    let fetchCount = 0;
    const fetchedUrls = [];
    globalThis.fetch = async (u) => {
      fetchCount++;
      fetchedUrls.push(String(u));
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ monero: { usd: 210, usd_24h_change: 1.2 }, bitcoin: { usd: 90000, usd_24h_change: 0.4 } }),
      };
    };

    // 1) All 5 named queries pass with their exact TTLs
    const spot = mkRes();
    await askCoingecko({
      method: 'GET',
      query: { path: 'simple/price', ids: 'monero,bitcoin', vs_currencies: 'usd', include_24hr_change: 'true' },
    }, spot.res);
    ok(spot.state.statusCode === 200 &&
      spot.headers['Cache-Control'] === 'public, s-maxage=300, stale-while-revalidate=600, max-age=60',
      `coingecko spot named query passes with s-maxage=300/swr=600/max-age=60 (got ${spot.headers['Cache-Control']})`);

    const tickers = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/tickers' } }, tickers.res);
    ok(tickers.state.statusCode === 200 &&
      tickers.headers['Cache-Control'] === 'public, s-maxage=900, stale-while-revalidate=1800, max-age=120',
      `coingecko tickers named query passes with s-maxage=900/swr=1800/max-age=120 (got ${tickers.headers['Cache-Control']})`);

    const histUsd90 = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/market_chart', vs_currency: 'usd', days: '90' } }, histUsd90.res);
    ok(histUsd90.state.statusCode === 200 &&
      histUsd90.headers['Cache-Control'] === 'public, s-maxage=3600, stale-while-revalidate=86400, max-age=120',
      `coingecko USD 90d chart named query passes with s-maxage=3600/swr=86400/max-age=120`);

    const histUsd365 = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/market_chart', vs_currency: 'usd', days: '365' } }, histUsd365.res);
    ok(histUsd365.state.statusCode === 200, 'coingecko USD 365d chart named query passes');

    const histBtc90 = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/market_chart', vs_currency: 'btc', days: '90' } }, histBtc90.res);
    ok(histBtc90.state.statusCode === 200, 'coingecko BTC 90d chart named query passes');

    const histBtc365 = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/market_chart', vs_currency: 'btc', days: '365' } }, histBtc365.res);
    ok(histBtc365.state.statusCode === 200, 'coingecko BTC 365d chart named query passes');

    // The pages' key order is the one address; another order is refused, and nobody is asked
    const beforeReordered = fetchedUrls.length;
    const ohlcA = mkRes();
    await askCoingecko({ method: 'GET', query: { days: '30', vs_currency: 'usd', path: 'coins/monero/ohlc' } }, ohlcA.res);
    const ohlcB = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/ohlc', vs_currency: 'usd', days: '30' } }, ohlcB.res);
    ok(ohlcA.state.statusCode === 400 && ohlcA.state.body?.error === 'unknown address' && ohlcB.state.statusCode === 200 &&
      fetchedUrls.length === beforeReordered + 1,
      `coingecko OHLC named query passes in the pages' key order, and in another it is refused (${fetchedUrls[beforeReordered]})`);

    ok(warns.length === 0, `coingecko logs nothing on 200 OK (saw ${warns.length})`);

    // 2) Rejections: extra key, wrong value, duplicate key, non-monero coin -> 400 with 0 fetches and no input echo
    const beforeBad = fetchCount;
    const badCases = [
      ['spot + extra unknown key', { method: 'GET', query: { path: 'simple/price', ids: 'monero,bitcoin', vs_currencies: 'usd', include_24hr_change: 'true', foo: '1' } }, 'unknown parameter', 'foo'],
      ['spot + precision (dropped param)', { method: 'GET', query: { path: 'simple/price', ids: 'monero,bitcoin', vs_currencies: 'usd', include_24hr_change: 'true', precision: '2' } }, 'unknown parameter', 'precision'],
      ['spot + extra known key (days)', { method: 'GET', query: { path: 'simple/price', ids: 'monero,bitcoin', vs_currencies: 'usd', include_24hr_change: 'true', days: '30' } }, 'unsupported query', 'days'],
      ['spot + wrong ids', { method: 'GET', query: { path: 'simple/price', ids: 'bitcoin', vs_currencies: 'usd', include_24hr_change: 'true' } }, 'unsupported query', 'bitcoin'],
      ['ohlc + wrong days (7)', { method: 'GET', query: { path: 'coins/monero/ohlc', vs_currency: 'usd', days: '7' } }, 'unsupported query', 'ohlc'],
      ['ohlc + extra key', { method: 'GET', query: { path: 'coins/monero/ohlc', vs_currency: 'usd', days: '30', ids: 'monero' } }, 'unsupported query', 'ids'],
      ['non-monero coin (bitcoin ohlc)', { method: 'GET', query: { path: 'coins/bitcoin/ohlc', vs_currency: 'usd', days: '30' } }, 'unsupported query', 'bitcoin'],
      ['usd chart + wrong days (30)', { method: 'GET', query: { path: 'coins/monero/market_chart', vs_currency: 'usd', days: '30' } }, 'unsupported query', 'market_chart'],
      ['btc chart + wrong currency (eur)', { method: 'GET', query: { path: 'coins/monero/market_chart', vs_currency: 'eur', days: '90' } }, 'unsupported query', 'eur'],
      ['tickers + extra key', { method: 'GET', query: { path: 'coins/monero/tickers', days: '30' } }, 'unsupported query', 'tickers'],
      ['duplicate key in req.query', { method: 'GET', query: { path: 'coins/monero/ohlc', vs_currency: 'usd', days: ['30', '30'] } }, 'unsupported query', 'ohlc'],
      ['duplicate key in req.url', { method: 'GET', url: '/api/coingecko?path=coins/monero/ohlc&vs_currency=usd&days=30&days=30', query: { path: 'coins/monero/ohlc', vs_currency: 'usd', days: '30' } }, 'unsupported query', 'ohlc'],
    ];
    for (const [label, reqObj, expectedErr, sentinel] of badCases) {
      const out = mkRes();
      await askCoingecko(reqObj, out.res);
      const serialized = JSON.stringify(out.state.body);
      ok(out.state.statusCode === 400 && out.state.body?.error === expectedErr && !serialized.includes(sentinel),
        `coingecko rejects ${label} -> 400 {"error":"${expectedErr}"} echoing no input (got ${out.state.statusCode} ${serialized})`);
    }
    ok(fetchCount === beforeBad, `coingecko made 0 upstream fetches across all ${badCases.length} rejected 400 queries (saw ${fetchCount - beforeBad})`);

    // 3) Cold upstream 503 -> degraded 200 { status: "unavailable" } + s-maxage=30 + compact [coingecko] upstream log
    resetCgCache();
    globalThis.fetch = async () => ({ ok: false, status: 503, text: async () => '' });
    const errRes = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/ohlc', vs_currency: 'usd', days: '30' } }, errRes.res);
    ok(errRes.state.statusCode === 200 &&
      errRes.state.body?.status === 'unavailable' &&
      errRes.headers['Cache-Control'] === 's-maxage=30' &&
      warns.length === 1 &&
      warns[0][0] === '[coingecko] upstream' &&
      warns[0][1] === 503 &&
      warns[0][2] === 'coins/monero/ohlc' &&
      !JSON.stringify(warns[0]).includes('?'),
      `coingecko cold 503 -> degraded 200 status:"unavailable", s-maxage=30, compact log (got ${errRes.state.statusCode} ${JSON.stringify(errRes.state.body)})`);

    // 4) Thrown error message never reaches coingecko response body
    globalThis.fetch = async () => { throw new Error('SENSITIVE_CG_SECRET_DETAIL'); };
    const throwRes = mkRes();
    await askCoingecko({ method: 'GET', query: { path: 'coins/monero/tickers' } }, throwRes.res);
    ok(throwRes.state.statusCode === 200 &&
      throwRes.state.body?.status === 'unavailable' &&
      Array.isArray(throwRes.state.body?.tickers) &&
      throwRes.headers['Cache-Control'] === 's-maxage=30' &&
      !JSON.stringify(throwRes.state.body).includes('SENSITIVE_CG_SECRET_DETAIL'),
      'coingecko thrown error -> degraded 200 status:"unavailable" with zero exception message leaked');

    // 5) api/markets.js: unknown query key -> 400 (0 fetches); total upstream outage -> degraded 200 (s-maxage=30, no err.message)
    resetMarketsCache();
    const beforeMkt = fetchCount;
    const badMkt = mkRes();
    await askMarkets({ method: 'GET', query: { days: '30', bogus: '1' } }, badMkt.res);
    ok(badMkt.state.statusCode === 400 && badMkt.state.body?.error === 'unknown parameter' && fetchCount === beforeMkt,
      `markets rejects unknown query key -> 400 {"error":"unknown parameter"} with 0 fetches`);

    globalThis.fetch = async () => { throw new Error('SENSITIVE_MARKETS_ERR_MSG'); };
    const downMkt = mkRes();
    await askMarkets({ method: 'GET', query: { days: '30' } }, downMkt.res);
    const downMktStr = JSON.stringify(downMkt.state.body);
    ok(downMkt.state.statusCode === 200 &&
      downMkt.state.body?.status === 'unavailable' &&
      downMkt.headers['Cache-Control'] === 's-maxage=30' &&
      !downMktStr.includes('SENSITIVE_MARKETS_ERR_MSG') &&
      !('detail' in (downMkt.state.body || {})),
      `markets total outage -> degraded 200 status:"unavailable", s-maxage=30, no detail/err.message leaked`);

    // 6) api/markets.js: a 90-day answer holds the lowest and the highest price, and null where a day has none (XMRIRISH-20261227-82)
    resetMarketsCache();
    const prices = Array.from({ length: 2160 }, (_, i) => [startT + i * HOUR, i >= 1000 && i < 1024 ? null : 300 + (i % 50)]);
    prices[501][1] = 100;
    prices[1502][1] = 900;
    globalThis.fetch = async (url) => {
      const path = String(url);
      const json = path.includes('market_chart') ? { prices }
        : path.includes('category=privacy-coins') ? privacyRows
          : path.includes('coins/markets') ? majorsRows
            : { market_data: { ath: { usd: 517.62 }, ath_date: { usd: '2018-01-09T00:00:00.000Z' }, atl: { usd: 0.216177 }, atl_date: { usd: '2015-01-14T00:00:00.000Z' } } };
      return { ok: true, status: 200, text: async () => JSON.stringify(json) };
    };
    const chartMkt = mkRes();
    await askMarkets({ method: 'GET', query: { days: '90' } }, chartMkt.res);
    const { series } = chartMkt.state.body;
    const lines = [...series.peers, ...series.majors];
    const known = lines.map(({ p }) => p.filter((price) => price !== null));
    ok(chartMkt.headers['X-Markets-Quality'] === 'full' && series.peers.length === 6 && series.majors.length === 9
      && lines.every(({ t, p }, i) => t.length === 400 && p.length === 400 && known[i].length < 400
        && Math.min(...known[i]) === 100 && Math.max(...known[i]) === 900),
      'markets: each of the 15 lines of a 90-day answer has 400 prices with the lowest and the highest, and a missing one is null, not 0');
    ok(lines.every((line) => Object.keys(line).join() === 'id,symbol,status,at,t,p' && line.status === 'live' && line.t.every((t) => typeof t === 'number') && known[lines.indexOf(line)].every((price) => typeof price === 'number'))
      && Object.keys(chartMkt.state.body).join() === 'v,days,fetchedAt,partial,meta,rankings,series',
      'markets: the answer and each of its lines have the keys and types that they had');
  } finally {
    globalThis.fetch = realFetch;
    console.warn = realWarn;
    resetCgCache();
    resetMarketsCache();
  }
}

if (failed > 0) {
  console.log(`\n${failed} check(s) FAILED`);
  process.exit(1);
}
console.log('\nAll checks passed ✅');
