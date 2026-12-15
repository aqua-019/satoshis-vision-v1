/**
 * api/_query.js — shared strict query-key inspection for public /api/* handlers (X3, X4).
 *
 * CommonJS on purpose: Vercel's api/ runtime requires CommonJS for shared
 * underscore helpers so both CommonJS (xmr.js, feeds.js, releases.js, status.js,
 * nodes.js) and ESM (coingecko.js, markets.js) handlers can import it cleanly.
 */

function rawSearchPairs(req) {
  const url = typeof req?.url === 'string' ? req.url : '';
  const qIdx = url.indexOf('?');
  if (qIdx === -1) return [];
  const raw = url.slice(qIdx + 1).split('#', 1)[0];
  if (!raw) return [];
  const out = [];
  for (const [k, v] of new URLSearchParams(raw).entries()) {
    out.push([k, v]);
  }
  return out;
}

/** True if any query key in `req.query` or `req.url` is outside `allowedKeys`. */
function hasUnknownKey(req, allowedKeys) {
  const q = req?.query;
  if (q && typeof q === 'object') {
    for (const k of Object.keys(q)) {
      if (!allowedKeys.has(k)) return true;
    }
  }
  for (const [k] of rawSearchPairs(req)) {
    if (!allowedKeys.has(k)) return true;
  }
  return false;
}

/** True if any query key appears more than once (either as an Array value in
 *  `req.query`, or repeated in `req.url`'s raw query string). */
function hasDuplicateKeys(req, { ignoreKeys = null } = {}) {
  const q = req?.query;
  if (q && typeof q === 'object') {
    for (const [k, v] of Object.entries(q)) {
      if (ignoreKeys && ignoreKeys.has(k)) continue;
      if (Array.isArray(v)) return true;
    }
  }
  const seen = new Set();
  for (const [k] of rawSearchPairs(req)) {
    if (ignoreKeys && ignoreKeys.has(k)) continue;
    if (seen.has(k)) return true;
    seen.add(k);
  }
  return false;
}

/** Collect single-valued string query params from `req.url` + `req.query`.
 *  Returns null if any key is duplicated or array-valued. */
function collectSingleParams(req) {
  if (hasDuplicateKeys(req)) return null;
  const map = new Map();
  for (const [k, v] of rawSearchPairs(req)) {
    map.set(k, v);
  }
  const q = req?.query;
  if (q && typeof q === 'object') {
    for (const [k, v] of Object.entries(q)) {
      if (Array.isArray(v)) return null;
      map.set(k, v == null ? '' : String(v));
    }
  }
  return map;
}

module.exports = {
  hasUnknownKey,
  hasDuplicateKeys,
  collectSingleParams,
};
