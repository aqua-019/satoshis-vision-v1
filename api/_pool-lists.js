/* api/_pool-lists.js — the pools whose own block list the server reads
   (XMRIRISH-20261222-33). A frozen data module: no logic, no I/O.

   These pools publish no view key, so nothing on a block proves that they mined it. What
   they do publish is a list of the blocks they say they found. A name from here is
   therefore the pool's own CLAIM: never shown, stored or counted as proven (ledger I-10).
   A pool that publishes its view key is in api/_pool-keys.js and NOT here: its proof is
   better, so its list is not read.

   The only reader is api/cron/poolclaims.js, once every five minutes (ledger R-12). A
   visitor's browser never asks any of these addresses.

   `id` is what a stored row carries and `name` what a page shows, so no text of a list
   ever reaches either. `format` names the reader in api/_claims-core.js (LIST_FORMATS) that
   knows where this pool puts a block's height and hash. When a pool changes its address or
   its format, change it here and there; an id stays, because stored rows carry it.

   P2POOL STANDS APART. It is not a pool with a list but a protocol with side chains, and
   its observers publish, for each block, what proves it (see api/cron/poolclaims.js).
   THEIR ANSWERS HOLD PRIVATE KEYS, of single coinbase transactions. Nothing but that job
   may read them, and all it keeps is that a block is proven, how many blocks an answer held
   and when it came.

   Underscore-prefixed so Vercel excludes it from serverless routing. CommonJS.
*/
'use strict';

function deepFreeze(o) {
  if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
}

const POOL_LISTS = deepFreeze([
  {
    id: 'kryptex',
    name: 'Kryptex',
    site: 'pool.kryptex.com',
    address: 'https://pool.kryptex.com/xmr/api/v1/pool/stats',
    format: 'kryptex',
  },
  {
    id: 'nanopool',
    name: 'Nanopool',
    site: 'xmr.nanopool.org',
    address: 'https://api.nanopool.org/v1/xmr/pool/blocks/0/50',
    format: 'nanopool',
  },
  {
    id: 'c3pool',
    name: 'C3Pool',
    site: 'c3pool.com',
    address: 'https://api.c3pool.org/pool/blocks?limit=30',
    format: 'blocks',
  },
  {
    id: 'skypool',
    name: 'SkyPool',
    site: 'skypool.xyz',
    address: 'https://api.skypool.xyz/pool/blocks?limit=30&page=0',
    format: 'blocks',
  },
  {
    id: 'herominers',
    name: 'HeroMiners',
    site: 'monero.herominers.com',
    address: 'https://monero.herominers.com/api/get_blocks?height=99999999',
    format: 'pairs',
  },
]);

/* The name a proven P2Pool block gets. The id is the one the attribution rows use. */
const P2POOL = deepFreeze({ id: 'p2pool', name: 'P2Pool', site: 'p2pool.io' });

/* One observer for each public side chain: main, mini and nano. */
const P2POOL_OBSERVERS = deepFreeze([
  {
    id: 'p2poolMain',
    name: 'P2Pool observer, main',
    address: 'https://p2pool.observer/api/found_blocks?limit=20',
  },
  {
    id: 'p2poolMini',
    name: 'P2Pool observer, mini',
    address: 'https://mini.p2pool.observer/api/found_blocks?limit=20',
  },
  {
    id: 'p2poolNano',
    name: 'P2Pool observer, nano',
    address: 'https://nano.p2pool.observer/api/found_blocks?limit=20',
  },
]);

module.exports = { POOL_LISTS, P2POOL, P2POOL_OBSERVERS };
