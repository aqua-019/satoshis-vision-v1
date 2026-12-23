/**
 * api/_query.js — shared strict query-key inspection for public /api/* handlers (X3, X4),
 * and the one form an address of theirs has (XMRIRISH-20261223-38).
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

/* ── one answer has one address ────────────────────────────────────────────
   Each of the seven public functions takes an address in one form only, and looks at it before it
   asks anybody: the path as it is written in the docs, then its parameters in the order the pages
   send them, each there once and written one way. Everything else is 400 `unknown address`, never
   cached, unless the function has a word of its own that says more (`unknown src`, `invalid repo`).

   What was typed is read from `req.url` alone. */

const UNKNOWN_ADDRESS = 'unknown address';

/** What was typed behind `path`, and the pairs of its query in their order: `{ rest, pairs }`.
 *  null when the path is written another way, when the request has an `Authorization` header, or
 *  when it does not say where it went.
 *
 *  `rewritten` is for the function that vercel.json sends `<path>/<rest>` to. The rewrite puts the
 *  decoded rest into `_p`, behind what the caller typed, and the platform adds it once more as
 *  `path`, behind that. So they are taken off the end, and `_p` has to say what the path says. An
 *  address is the same without the platform's `path`, which nobody has promised. */
function typedAddress(req, path, { rewritten = false } = {}) {
  if (typeof req?.url !== 'string') return null;
  if (Object.keys(req.headers ?? {}).some((name) => name.toLowerCase() === 'authorization')) return null;

  const at = req.url.indexOf('?');
  const typed = at === -1 ? req.url : req.url.slice(0, at);
  const pairs = at === -1 ? [] : [...new URLSearchParams(req.url.slice(at + 1))];
  if (typed === path) return { rest: '', pairs };

  if (!rewritten || !typed.startsWith(`${path}/`)) return null;
  const rest = typed.slice(path.length + 1);
  const endsWith = (name) => pairs.at(-1)?.[0] === name && pairs.at(-1)[1] === rest;
  if (endsWith('path')) pairs.pop();
  if (!rest || !endsWith('_p')) return null;
  pairs.pop();
  return { rest, pairs };
}

/** The value of each parameter in `rules`, or null when the address is not in its plain form.
 *  `rules` names them in the order the pages send them. A rule gets the text, or undefined when the
 *  parameter was left out, and gives the value, or undefined when it does not take that. */
function plainValues(pairs, rules) {
  const names = Object.keys(rules);
  const texts = {};
  let turn = -1;
  for (const [name, text] of pairs) {
    const at = names.indexOf(name);
    if (at <= turn) return null; // unknown, there twice, or out of its turn
    turn = at;
    texts[name] = text;
  }
  const values = {};
  for (const name of names) {
    values[name] = rules[name](texts[name]);
    if (values[name] === undefined) return null;
  }
  return values;
}

/** A rule: a whole number from `min` to `max`, the way a number is printed. `left` is its value
 *  when it was left out; without one it has to be there. */
const whole = (min, max, left) => (text) => {
  if (text === undefined) return left;
  const n = Number(text);
  return String(n) === text && Number.isSafeInteger(n) && n >= min && n <= max ? n : undefined;
};

/** A rule: one of `list`, letter for letter. `left` as in `whole`. */
const oneOf = (list, left) => (text) => (text === undefined ? left : list.find((item) => item === text));

module.exports = {
  hasUnknownKey,
  hasDuplicateKeys,
  collectSingleParams,
  UNKNOWN_ADDRESS,
  typedAddress,
  plainValues,
  whole,
  oneOf,
};
