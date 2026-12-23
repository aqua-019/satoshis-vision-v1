/* api/_claims-core.js — the rules of the block claims (XMRIRISH-20261222-33).

   Which pool says it mined a block, how sure that is, and what the feed shows of it.
   `api/cron/poolclaims.js` writes the rows and `api/feeds.js?src=blockattr` serves them under
   the key `claims`; both take every rule from here.

   Pure: no network, no store, no clock, no environment, no logging. It never sees a private
   key either: the proof of a P2Pool block is made in the job, and only its outcome gets here.

   ONE ROW PER BLOCK: `[height, hash16, pool, how, at]`. `hash16` is the first 16 characters
   of the hash the chain has at that height, `at` the unix second the job first knew, and `how`
     list       the pool's own block list holds the block. A CLAIM, never a proof (I-10).
     sidechain  P2Pool, proven by the key and the root its observers publish for the block.
     disputed   more than one pool has a claim to it. No pool is named.
     null       nobody claims it.

   THE ORDER OF EVIDENCE: view key, side chain, list, shape. A weaker one never replaces a
   stronger one. View key and shape are in the attribution rows (api/_record-core.js), which
   nothing here can change; the other two are in these rows. So a list that claims a block a
   view key proves makes the row here say `disputed`, the proof stays where it is, and the
   block counts as proven by view key.

   A list is matched BY HASH, NEVER BY HEIGHT: a pool also lists blocks it lost, at heights
   where the chain has another one.

   Underscore-prefixed so Vercel excludes it from serverless routing. CommonJS.
*/
'use strict';

const { isCount } = require('./_record-core.js');
const { POOL_LISTS, P2POOL, P2POOL_OBSERVERS } = require('./_pool-lists.js');

const BLOCKCLAIMS_KEY = 'xmri:record:blockclaims:v1';

const CLAIM_FIELDS = Object.freeze(['height', 'hash16', 'pool', 'how', 'at']);

/* What the feed says about the rows, in sentences a reader can use as they are. */
const CLAIM_RULE = Object.freeze([
  "list: the block is on the block list that the pool itself publishes. That is the pool's own word, not a proof.",
  "sidechain: proven. P2Pool's observers publish the private key of the block's coinbase transaction and the root of the side chain, and both fit this block. That key cannot be worked out from the block: it comes from whoever built it.",
  "disputed: two lists claim the block, or a list claims one that a view key proves for another pool or that has P2Pool's form and no proof. No pool is named.",
  'null: no list holds the block. A name can come minutes or hours after the block, and some miners publish nothing.',
  'The order of evidence is view key, side chain, list, shape. A weaker one never replaces a stronger one, so a block proven by view key stays proven, in the attribution rows and in this summary, when its row here says disputed.',
  'Blocks are matched by hash. hash16 is the first 16 characters of the block hash, and at is when this site first knew, in unix seconds. A claim stays when the block drops off the list. When the chain puts another block in its place, the row starts over, unless more than ten blocks are replaced at once.',
  'sources shows each list and observer as of updatedAt: the last good answer that was written down, how many blocks were in it, and whether it answered when it was last asked. Lists are asked every five minutes, observers only while a block of P2Pool\'s form is not proven. A run that finds nothing new writes nothing. With a new block every two minutes or so, an updatedAt older than half an hour almost always means that something has stopped.',
]);

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const isHex64 = (x) => typeof x === 'string' && /^[0-9a-f]{64}$/i.test(x);
const hash16Of = (hash) => hash.slice(0, 16).toLowerCase();

/* ── the lists ────────────────────────────────────────────────────────── */

const each = (list, pick) => (Array.isArray(list) ? list.filter(isObj).map(pick) : []);

/* Where each format keeps a block's height and hash. An answer of another form gives no
   entry, so a pool that changes its format shows as failing and names nothing. */
const LIST_FORMATS = Object.freeze({
  kryptex: (j) => each(j?.last_blocks_found, (b) => [b.height, b.hash]), // a fresh block has an empty hash
  nanopool: (j) => each(j?.data, (b) => [b.block_number, b.hash]),
  blocks: (j) => each(j, (b) => [b.height, b.hash]),
  /* "hash:time:…", "height", "hash:time:…", "height", … */
  pairs: (j) => {
    const out = [];
    for (let i = 0; Array.isArray(j) && i + 1 < j.length; i += 2) {
      if (typeof j[i] === 'string') out.push([j[i + 1], j[i].split(':', 1)[0]]);
    }
    return out;
  },
});

/** A block height as a list writes it: a whole number, or a string of its digits. */
function isListHeight(x) {
  return isCount(x) || (typeof x === 'string' && /^\d{1,15}$/.test(x));
}

/** The hash16 of each block an answer lists. An entry counts only with a whole-number height and a 64-hex hash. */
function listedBlocks(format, json) {
  const out = new Set();
  for (const [height, hash] of LIST_FORMATS[format](json)) {
    if (isListHeight(height) && isHex64(hash)) out.add(hash16Of(hash));
  }
  return out;
}

/* ── the rows ─────────────────────────────────────────────────────────── */

const LIST_IDS = new Set(POOL_LISTS.map((l) => l.id));

/** A stored row is used only if it is exactly what this module writes; its pool is one of ours, never a text. */
function claimRowValid(x) {
  if (!Array.isArray(x) || x.length !== CLAIM_FIELDS.length) return false;
  const [height, hash16, pool, how, at] = x;
  if (!isCount(height) || typeof hash16 !== 'string' || !/^[0-9a-f]{16}$/.test(hash16)) return false;
  if (how === null) return pool === null && at === null;
  if (!isCount(at)) return false;
  if (how === 'list') return LIST_IDS.has(pool);
  if (how === 'sidechain') return pool === P2POOL.id;
  return how === 'disputed' && pool === null;
}

function validClaims(v) {
  return isObj(v) && v.v === 1 && Array.isArray(v.rows) && isObj(v.sources);
}

function newClaims() {
  return { v: 1, updatedAt: null, rows: [], sources: {} };
}

/** `height → row` over the valid rows. */
function byHeight(rows) {
  return new Map(rows.filter(claimRowValid).map((r) => [r[0], r]));
}

/**
 * The row of one block after the lists were read. `attr` is its attribution row, `prev` its
 * row so far (or undefined), `hash16` what the chain has there now and `claimants` the ids of
 * the pools whose list holds that hash.
 */
function judge(attr, prev, hash16, claimants, nowS) {
  const row = prev !== undefined && prev[1] === hash16 ? prev : [attr[0], hash16, null, null, null];
  const [height, , pool, how] = row;
  if (how === 'sidechain' || how === 'disputed') return row; // a list changes neither
  const claims = new Set(claimants);
  if (how === 'list') claims.add(pool);
  if (claims.size === 0) return row;
  /* `attr[1]` is the pool a view key proves or P2Pool's form suggests: never one of the lists' own. */
  if (claims.size > 1 || attr[1] !== null) return [height, hash16, null, 'disputed', nowS];
  return how === 'list' ? row : [height, hash16, [...claims][0], 'list', nowS];
}

/**
 * The rows of the window, one for each attribution row whose block hash is known. `prev` is
 * `byHeight` of the stored rows, `hashes` a `height → hash16` of what a node said this run and
 * `lists` one `{ id, blocks }` for each list that answered. A height without a hash gets no row.
 */
function claimRows(attrRows, prev, hashes, lists, nowS) {
  const rows = [];
  for (const attr of attrRows) {
    const height = attr[0];
    const hash16 = hashes.get(height) ?? prev.get(height)?.[1];
    if (hash16 === undefined) continue;
    const claimants = lists.filter((l) => l.blocks.has(hash16)).map((l) => l.id);
    rows.push(judge(attr, prev.get(height), hash16, claimants, nowS));
  }
  return rows;
}

/** True for a block that has P2Pool's form and no proof yet. */
function needsProof(attr, row) {
  return attr[2] === 'shape' && row?.[3] !== 'sidechain';
}

/** The row of a P2Pool block whose proof fits. The strongest evidence these rows can hold. */
function provenRow(row, nowS) {
  return [row[0], row[1], P2POOL.id, 'sidechain', nowS];
}

/* ── the sources ──────────────────────────────────────────────────────── */

const SOURCES = Object.freeze([
  ...POOL_LISTS.map((l) => ({ id: l.id, kind: 'list', name: l.name, address: l.address })),
  ...P2POOL_OBSERVERS.map((o) => ({ id: o.id, kind: 'observer', name: o.name, address: o.address })),
]);

/** One stored state, read defensively. `ok` is null for a source that was never asked. */
function sourceState(stored, id) {
  const s = isObj(stored[id]) ? stored[id] : {};
  return {
    lastOk: isCount(s.lastOk) ? s.lastOk : null,
    listed: isCount(s.listed) ? s.listed : null,
    ok: typeof s.ok === 'boolean' ? s.ok : null,
  };
}

/**
 * Every source's state after a run. `listed` maps the id of each source asked to the number of
 * blocks it gave; 0 is a source that failed, and keeps the time and the count of its last good
 * answer. A source that was not asked keeps its state.
 */
function nextSources(stored, listed, nowS) {
  const out = {};
  for (const { id } of SOURCES) {
    const was = sourceState(stored, id);
    if (!listed.has(id)) out[id] = was;
    else if (listed.get(id) > 0) out[id] = { lastOk: nowS, listed: listed.get(id), ok: true };
    else out[id] = { ...was, ok: false };
  }
  return out;
}

/** False when a run found nothing new. That a source answered once more, the same way, is not news. */
function claimsChanged(blob, rows, sources) {
  if (JSON.stringify(blob.rows) !== JSON.stringify(rows)) return true;
  return SOURCES.some(({ id }) => {
    const was = sourceState(blob.sources, id);
    return was.ok !== sources[id].ok || was.listed !== sources[id].listed;
  });
}

/* ── the feed ─────────────────────────────────────────────────────────── */

/**
 * How many blocks each kind of evidence names, over the attribution rows. A block counts once,
 * under the strongest evidence there is for it, so the six numbers add up to `blocks`.
 */
function claimSummary(attrRows, claims) {
  const out = { blocks: 0, viewkey: 0, sidechain: 0, list: 0, shape: 0, disputed: 0, unnamed: 0 };
  for (const [height, , evidence] of attrRows) {
    const how = claims.get(height)?.[3];
    out.blocks += 1;
    out[evidence === 'viewkey' ? 'viewkey' : (how ?? evidence ?? 'unnamed')] += 1;
  }
  return out;
}

const PUBLIC_POOLS = Object.freeze([...POOL_LISTS, P2POOL].map(({ id, name, site }) => ({ id, name, site })));

function envelope(status, updatedAt, rows, sources, summary) {
  return {
    status,
    updatedAt,
    rule: [...CLAIM_RULE],
    fields: [...CLAIM_FIELDS],
    rows,
    pools: PUBLIC_POOLS,
    sources: SOURCES.map((s) => ({ ...s, ...sourceState(sources, s.id) })),
    summary,
  };
}

/**
 * The feed's `claims`, or null when the blob is not the right shape. `attrRows` are the valid
 * attribution rows the same answer serves: only their blocks are shown and counted here.
 */
function claimsEnvelope(blob, attrRows) {
  if (!validClaims(blob)) return null;
  const stored = byHeight(blob.rows);
  const shown = new Map(attrRows.filter((a) => stored.has(a[0])).map((a) => [a[0], stored.get(a[0])]));
  const updatedAt = typeof blob.updatedAt === 'string' ? blob.updatedAt : null;
  return envelope('live', updatedAt, [...shown.values()], blob.sources, claimSummary(attrRows, shown));
}

function claimsDegraded() {
  return envelope('unavailable', null, [], {}, claimSummary([], new Map()));
}

module.exports = {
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
  claimsEnvelope,
  claimsDegraded,
};
