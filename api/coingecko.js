/* ═══════════════════════════════════════════════════════════════
   CoinGecko Proxy — Vercel Serverless Function
   Privacy-preserving proxy so the browser never connects to
   api.coingecko.com directly. Browser hits /api/coingecko?path=...
   and this function relays to the upstream CoinGecko v3 API.

   X3 (V7-00b): answers ONLY the five exact queries the site makes,
   with canonical sorted parameter order and zero pass-through:
     1. simple/price · ids=monero,bitcoin · vs_currencies=usd · include_24hr_change=true
     2. coins/monero/ohlc · vs_currency=usd · days=30
     3. coins/monero/market_chart · vs_currency=usd · days=90|365
     4. coins/monero/market_chart · vs_currency=btc · days=90|365
     5. coins/monero/tickers (no other params)

   ENV: COINGECKO_API_KEY (optional) — a free CoinGecko *demo* key, sent
   as 'x-cg-demo-api-key'. Shared with api/markets.js: both hit the same
   upstream quota from the same egress IP, so set it once and both
   benefit. Unset = anonymous public tier (current behaviour, no crash).
   ═══════════════════════════════════════════════════════════════ */

import bounded from './_bounded.js';
import queryUtils from './_query.js';
const { boundedJson, MAX_UPSTREAM_BYTES } = bounded;
const { hasUnknownKey, collectSingleParams } = queryUtils;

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
// upstream URL so key-order variants share one cache entry.
const staleTtlMs = (tier) =>
    tier === 'spot' ? 5 * 60 * 1000
    : tier === 'tickers' ? 15 * 60 * 1000
    : 30 * 60 * 1000; // market_chart / ohlc
const MAX_CACHE_ENTRIES = 64;
const lastGoodCache = new Map();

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
        return { name: q.name, tier: q.tier, path: q.path, url: url.toString() };
    }
    return null;
}

function degradedEnvelope(path) {
    if (path === 'coins/monero/tickers') return { status: 'unavailable', tickers: [] };
    if (path === 'coins/monero/market_chart') return { status: 'unavailable', prices: [], total_volumes: [] };
    return { status: 'unavailable' };
}

export default async function handler(req, res) {
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }
    if (req.method !== 'GET') {
        res.status(405).json({ error: 'GET only' });
        return;
    }

    if (hasUnknownKey(req, ALLOWED_KEYS)) {
        return res.status(400).json({ error: 'unknown parameter' });
    }

    const params = collectSingleParams(req);
    const matched = resolveNamedQuery(params);
    if (!matched) {
        return res.status(400).json({ error: 'unsupported query' });
    }

    const { path, tier, url: upstreamUrl } = matched;
    const cacheKey = upstreamUrl;

    // Serve the last-known-good response (within the path-class TTL) with a 200
    // instead of an error, so a throttle/outage never blanks any series. Returns
    // true if it responded.
    const serveStale = (reason) => {
        const hit = lastGoodCache.get(cacheKey);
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
        return res.status(200).json(degradedEnvelope(path));
    };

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
            const upstream = await fetch(upstreamUrl, {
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
            if (!active.upstream.ok) {
                // Still throttled/erroring → fall back to the last-known-good body, else degraded 200.
                if (serveStale('upstream-' + active.upstream.status)) return;
                return serveUnavailable();
            }
            data = await boundedJson(active.upstream, { maxBytes: MAX_UPSTREAM_BYTES, signal: active.ctrl.signal });
        } finally {
            if (active) clearTimeout(active.timer);
        }
        if (!lastGoodCache.has(cacheKey) && lastGoodCache.size >= MAX_CACHE_ENTRIES) {
            const oldestKey = lastGoodCache.keys().next().value;
            if (oldestKey !== undefined) lastGoodCache.delete(oldestKey);
        }
        lastGoodCache.set(cacheKey, { data, at: Date.now() });
        // Edge cache — CoinGecko free-tier rate limits are tight. History is
        // slow-moving so it caches harder; tickers sit in between; spot stays fresh.
        if (tier === 'history') {
            /* p3·12: 300 -> 3600 at the edge. A CLOSED candle never changes —
               the only part of a market_chart/ohlc response that moves is its
               final, still-open bucket, and the client draws that bucket from
               the same partial data whether it is five minutes old or fifty.
               So a five-minute edge TTL was re-buying an unchanging body every
               five minutes out of a ${CG_TIER.callsPerMonth}-call month.

               The client TTL stays SHORT (max-age=120): a browser that keeps
               its own copy for an hour cannot be told the market moved, while
               the shared edge copy can be revalidated for everyone at once.
               `stale-while-revalidate` is what makes the raise safe rather than
               merely cheap — the hour is how long a response may be SERVED, not
               how long it may be BELIEVED, and the refresh happens off the
               critical path. */
            res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400, max-age=120');
        } else if (tier === 'tickers') {
            res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800, max-age=120');
        } else {
            res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600, max-age=60');
        }
        return res.status(200).json(data);
    } catch (_) {
        if (serveStale('fetch-error')) return;
        return serveUnavailable();
    }
}
