/* ═══════════════════════════════════════════════════════════════
   CoinGecko Proxy — Vercel Serverless Function
   Privacy-preserving proxy so the browser never connects to
   api.coingecko.com directly. Browser hits /api/coingecko?path=...
   and this function relays to the upstream CoinGecko v3 API.

   X3 (V7-00b): answers ONLY the five exact queries the site makes,
   with zero pass-through. One answer has one address (XMRIRISH-20261223-38,
   api/_query.js): the parameters in this order, each once. In another order
   it is 400 `unknown address`; any other query is `unsupported query`. No
   refusal is cached, and CoinGecko is not asked:
     1. simple/price · ids=monero,bitcoin · vs_currencies=usd · include_24hr_change=true
     2. coins/monero/ohlc · vs_currency=usd · days=30
     3. coins/monero/market_chart · vs_currency=usd · days=90|365
     4. coins/monero/market_chart · vs_currency=btc · days=90|365
     5. coins/monero/tickers (no other params)

   A good answer is held as long as its s-maxage says (GOOD_FOR): 1 for
   300 s, 5 for 900 s, the others for 3600 s. Asked for again, it is the same
   bytes with what is left of that time, and CoinGecko is not asked.

   ENV: COINGECKO_API_KEY (optional) — a free CoinGecko *demo* key, sent
   as 'x-cg-demo-api-key'. Shared with api/markets.js: both hit the same
   upstream quota from the same egress IP, so set it once and both
   benefit. Unset = anonymous public tier (current behaviour, no crash).
   ═══════════════════════════════════════════════════════════════ */

import bounded from './_bounded.js';
import queryUtils from './_query.js';
import heldUtils from './_held.js';
const { boundedJson, MAX_UPSTREAM_BYTES } = bounded;
const { hasUnknownKey, collectSingleParams, UNKNOWN_ADDRESS, typedAddress } = queryUtils;
const { onceAtATime, secondsLeft } = heldUtils;

export const NAMED_QUERIES = Object.freeze([
    Object.freeze({
        name: 'spot',
        tier: 'spot',
        path: 'simple/price',
        params: Object.freeze({
            ids: Object.freeze(['monero,bitcoin']),
            vs_currencies: Object.freeze(['usd']),
            include_24hr_change: Object.freeze(['true']),
        }),
    }),
    Object.freeze({
        name: 'ohlc',
        tier: 'history',
        path: 'coins/monero/ohlc',
        params: Object.freeze({
            vs_currency: Object.freeze(['usd']),
            days: Object.freeze(['30']),
        }),
    }),
    Object.freeze({
        name: 'usd-chart',
        tier: 'history',
        path: 'coins/monero/market_chart',
        params: Object.freeze({
            vs_currency: Object.freeze(['usd']),
            days: Object.freeze(['90', '365']),
        }),
    }),
    Object.freeze({
        name: 'btc-chart',
        tier: 'history',
        path: 'coins/monero/market_chart',
        params: Object.freeze({
            vs_currency: Object.freeze(['btc']),
            days: Object.freeze(['90', '365']),
        }),
    }),
    Object.freeze({
        name: 'tickers',
        tier: 'tickers',
        path: 'coins/monero/tickers',
        params: Object.freeze({}),
    }),
]);

const ALLOWED_KEYS = new Set([
    'path',
    'ids',
    'vs_currencies',
    'include_24hr_change',
    'vs_currency',
    'days',
]);

/* ── the upstream's own budget, written down where the TTLs are chosen ──
   A free CoinGecko *demo* key allows 10,000 calls/month at 100 calls/minute
   from one key; the anonymous public tier is lower and shared with every other
   tenant on the egress IP. Both numbers are here rather than in a comment three
   files away because they are the only reason the cache tiers below are sized
   aggressively: 10,000 a month is ~13 an hour for the WHOLE SITE, and this
   proxy and /api/markets spend from the same pocket.

   Not enforced in code, deliberately — a client-side counter on a serverless
   function with no shared state would be a number that looks like a limit and
   isn't. It is a budget the CACHE TIERS are sized against. */
const CG_TIER = Object.freeze({
    name: 'demo',
    callsPerMinute: 100,
    callsPerMonth: 10_000,
    keyHeader: 'x-cg-demo-api-key',
    host: 'api.coingecko.com',
});

// Last-known-good cache. CoinGecko's free tier 429s on shared IPs under load; when
// that happens we serve the most recent good response (within a per-class TTL) as a
// 200 so the UI never blanks — the client renders it with a STALE badge. Module
// scope survives within a warm serverless instance; keyed by the full canonical
// upstream URL. One that is still good (GOOD_FOR) is given without asking.
const staleTtlMs = (tier) =>
    tier === 'spot' ? 5 * 60 * 1000
    : tier === 'tickers' ? 15 * 60 * 1000
    : 30 * 60 * 1000; // market_chart / ohlc
const MAX_CACHE_ENTRIES = 64;
const lastGoodCache = new Map();

// For how many seconds an answer is good: at the edge and in lastGoodCache (`edge`), in a browser
// (`browser`), and at the edge while a new one is asked for (`again`). CoinGecko free-tier rate
// limits are tight. History is slow-moving so it caches harder; tickers sit in between; spot stays
// fresh.
const GOOD_FOR = Object.freeze({
    /* p3·12: 300 -> 3600 at the edge. A CLOSED candle never changes —
       the only part of a market_chart/ohlc response that moves is its
       final, still-open bucket, and the client draws that bucket from
       the same partial data whether it is five minutes old or fifty.
       So a five-minute edge TTL was re-buying an unchanging body every
       five minutes out of a 10,000-call month (CG_TIER).

       The client TTL stays SHORT (max-age=120): a browser that keeps
       its own copy for an hour cannot be told the market moved, while
       the shared edge copy can be revalidated for everyone at once.
       `stale-while-revalidate` is what makes the raise safe rather than
       merely cheap — the hour is how long a response may be SERVED, not
       how long it may be BELIEVED, and the refresh happens off the
       critical path. */
    history: { edge: 3600, again: 86400, browser: 120 },
    tickers: { edge: 900, again: 1800, browser: 120 },
    spot: { edge: 300, again: 600, browser: 60 },
});

const once = onceAtATime();

export function _resetCache() {
    lastGoodCache.clear();
}

export function resolveNamedQuery(paramMap) {
    if (!paramMap || typeof paramMap.get !== 'function') return null;
    const path = paramMap.get('path');
    if (typeof path !== 'string' || !path) return null;

    for (const q of NAMED_QUERIES) {
        if (q.path !== path) continue;
        const expectedKeys = Object.keys(q.params);
        if (paramMap.size !== expectedKeys.length + 1) continue;

        let ok = true;
        for (const k of expectedKeys) {
            if (!paramMap.has(k) || !q.params[k].includes(paramMap.get(k))) {
                ok = false;
                break;
            }
        }
        if (!ok) continue;

        const url = new URL(`https://${CG_TIER.host}/api/v3/` + q.path);
        for (const k of expectedKeys.slice().sort()) {
            url.searchParams.set(k, paramMap.get(k));
        }
        const pairs = [['path', q.path], ...expectedKeys.map((k) => [k, paramMap.get(k)])];
        return { name: q.name, tier: q.tier, path: q.path, url: url.toString(), pairs };
    }
    return null;
}

function degradedEnvelope(path) {
    if (path === 'coins/monero/tickers') return { status: 'unavailable', tickers: [] };
    if (path === 'coins/monero/market_chart') return { status: 'unavailable', prices: [], total_volumes: [] };
    return { status: 'unavailable' };
}

/** Asks CoinGecko: `{ data, at }`, which is held from then on, or `{ failed }`, the reason why not. */
async function askUpstream({ path, url }) {
    // A single upstream attempt. CoinGecko's free tier 429s on shared IPs under load.
    // v6.0.6: send the demo API key when configured. This proxy and /api/markets
    // share one upstream quota and one egress IP, and this one carries the far
    // more frequent traffic (the spot poll, tickers, OHLC) — so keying only the
    // aggregator would leave it starved by its own sibling.
    // A PRO key instead uses pro-api.coingecko.com with 'x-cg-pro-api-key'.
    const cgHeaders = () => {
        const headers = { 'Accept': 'application/json' };
        if (process.env.COINGECKO_API_KEY) headers[CG_TIER.keyHeader] = process.env.COINGECKO_API_KEY;
        return headers;
    };
    const startAttempt = async (timeoutMs) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
            const upstream = await fetch(url, {
                headers: cgHeaders(),
                signal: ctrl.signal,
            });
            return { upstream, ctrl, timer };
        } catch (err) {
            clearTimeout(timer);
            throw err;
        }
    };

    try {
        let active = await startAttempt(12000);
        let data;
        try {
            if (active.upstream.status === 429 || active.upstream.status >= 500) {
                console.warn('[coingecko] upstream', active.upstream.status, path);
            }
            // One jittered backoff-retry, only on 429: a transient throttle usually clears
            // within a second, so a single retry turns it into real fresh data instead of a
            // degraded render — most valuable on a cold cache with no last-good to serve.
            if (active.upstream.status === 429) {
                clearTimeout(active.timer);
                active = null;
                await new Promise((r) => setTimeout(r, 300 + Math.floor(Math.random() * 400)));
                active = await startAttempt(8000);
                if (active.upstream.status === 429 || active.upstream.status >= 500) {
                    console.warn('[coingecko] upstream', active.upstream.status, path);
                }
            }
            if (!active.upstream.ok) return { failed: 'upstream-' + active.upstream.status };
            data = await boundedJson(active.upstream, { maxBytes: MAX_UPSTREAM_BYTES, signal: active.ctrl.signal });
        } finally {
            if (active) clearTimeout(active.timer);
        }
        if (!lastGoodCache.has(url) && lastGoodCache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = lastGoodCache.keys().next().value;
            if (oldestKey !== undefined) lastGoodCache.delete(oldestKey);
        }
        const good = { data, at: Date.now() };
        lastGoodCache.set(url, good);
        return good;
    } catch (_) {
        return { failed: 'fetch-error' };
    }
}

export default async function handler(req, res) {
    const refuse = (error) => {
        res.setHeader('Cache-Control', 'no-store');
        res.status(400).json({ error });
    };
    const typed = typedAddress(req, '/api/coingecko');
    if (!typed) { refuse(UNKNOWN_ADDRESS); return; }

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }
    if (req.method !== 'GET') {
        res.status(405).json({ error: 'GET only' });
        return;
    }

    if (hasUnknownKey(req, ALLOWED_KEYS)) { refuse('unknown parameter'); return; }
    const matched = resolveNamedQuery(collectSingleParams(req));
    if (!matched) { refuse('unsupported query'); return; }
    if (JSON.stringify(typed.pairs) !== JSON.stringify(matched.pairs)) { refuse(UNKNOWN_ADDRESS); return; }

    const { path, tier, url } = matched;
    const { edge, again, browser } = GOOD_FOR[tier];

    // The first time it goes out it is good for its whole time, after that for what is left of it.
    const serveGood = ({ data, at }, first) => {
        const left = (life) => (first ? life : Math.max(0, secondsLeft({ at, life })));
        res.setHeader('Cache-Control', `public, s-maxage=${left(edge)}, stale-while-revalidate=${again}, max-age=${left(browser)}`);
        res.status(200).json(data);
    };

    // Serve the last-known-good response (within the path-class TTL) with a 200
    // instead of an error, so a throttle/outage never blanks any series. Returns
    // true if it responded.
    const serveStale = (reason) => {
        const hit = lastGoodCache.get(url);
        if (hit && Date.now() - hit.at < staleTtlMs(tier)) {
            res.setHeader('X-Cache', 'stale');
            res.setHeader('X-Cache-Reason', reason);
            res.setHeader('Cache-Control', 'public, max-age=15');
            res.status(200).json(hit.data);
            return true;
        }
        return false;
    };

    const serveUnavailable = () => {
        res.setHeader('Cache-Control', 's-maxage=30');
        res.status(200).json(degradedEnvelope(path));
    };

    const held = lastGoodCache.get(url);
    if (held && secondsLeft({ at: held.at, life: edge }) >= 1) { serveGood(held); return; }

    let first = false;
    const got = await once(url, () => { first = true; return askUpstream(matched); });
    if (!got.failed) serveGood(got, first);
    // Still throttled/erroring → fall back to the last-known-good body, else degraded 200.
    else if (!serveStale(got.failed)) serveUnavailable();
}
