/* api/_pool-keys.js — the registry of pools that publish a private VIEW key
   (XMRIRISH-20261221-25, Part A). A frozen data module: no logic, no I/O.

   A pool that publishes its view key lets anyone recognise the outputs paid to
   its address, which is exactly what `api/_viewkey.js` does: it re-derives a
   block's coinbase output from the address and this key and compares it with the
   key on chain. A view key cannot spend. These pairs are therefore public
   constants.

   AQUA'S RULING (21 Dec): a pool's published view key may sit in the repo as a
   public constant, each with a link to the page where the pool publishes it. The
   ruling does not touch the site's own secrets, which never appear in this file.
   No feed, log line or response prints a key's value; surfaces link to the pool.

   `source` and `checked` are `null` until that link is supplied: `source` is the
   page on the pool's own site (or its own public repository) that shows the
   address and the key, `checked` the date it was read. The feed shows `null`, never
   a guessed link. All five entries ship `enabled: true` by the same ruling, and
   the links are added afterwards in a later registry version.

   A DISABLED entry is still checked by the `a·G == A` gate and by the fixtures, but
   it names no block.

   `from` / `until` (optional, on a wallet, never on the entry) bound a rotating
   wallet to the block timestamps it may judge: unix seconds, `from` inclusive,
   `until` exclusive. None of the five has them; the format carries them for a pool
   that rotates wallets.

   ANY CHANGE TO AN ENTRY BUMPS `POOL_KEYS_VERSION`. Each attribution row records
   the version that judged it (`rv`), rows are never re-judged, and a row's meaning
   is only recoverable if the version names the registry that produced it.

   `coinbasePayouts: true` marks a pool that pays its miners inside the coinbase
   itself, so its output may sit beside others in a coinbase that is not
   P2Pool-shaped. Only `ownblock` is marked.

   Underscore-prefixed so Vercel excludes it from serverless routing. CommonJS.
*/
'use strict';

const POOL_KEYS_VERSION = 1;

function deepFreeze(o) {
  if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
}

const POOL_KEYS = deepFreeze([
  {
    id: 'supportxmr',
    name: 'SupportXMR',
    site: 'supportxmr.com',
    coinbasePayouts: false,
    enabled: true,
    source: null,
    checked: null,
    wallets: [
      {
        address: '467Z6kX12fcVDh3SxW32jF9f144Mh5pKE8ccedhTFSSXDHxWR7HxBnxaVzMbPwwv5fNF5LzWNmoSRVVdij4qukNFPyWbxbR',
        viewKey: 'a07967443dd18cdf991cafd8d6dfb0d5f35cd7da7d31d577f778ed3b2b2e9d08',
      },
    ],
  },
  {
    id: 'hashvault',
    name: 'HashVault',
    site: 'hashvault.pro',
    coinbasePayouts: false,
    enabled: true,
    source: null,
    checked: null,
    wallets: [
      {
        address: '43MadZ2x3FNiaCAMMrWkHLcSjC5v2QGcs5oZJDqXwyA6VQ454AASYihRbAtznDXS9C1eDhvmAu6u6WCdjxXKY4QUL8H5tYD',
        viewKey: '9fefce4d3f4a91b90f78aadb608fec20b01ca6f303cdc44f837c86ec60ff220e',
      },
    ],
  },
  {
    id: 'moneroocean',
    name: 'MoneroOcean',
    site: 'moneroocean.stream',
    coinbasePayouts: false,
    enabled: true,
    source: null,
    checked: null,
    wallets: [
      {
        address: '48VGGDaFWeedcSGkJ1Ww3eUnMxzGCgoMwV6ZS5enen9u1PjoWduKxszcy81zLCvoDEUmeBoGXu2adEqWV1Z6aGGHECnymR6',
        viewKey: '2f7c00584635ec0b51f0b40b92f1f4bdbc35c88ac5cfe8a4de86b40a56949f08',
      },
    ],
  },
  {
    id: 'xmrpoolEu',
    name: 'xmrpool.eu',
    site: 'xmrpool.eu',
    coinbasePayouts: false,
    enabled: true,
    source: null,
    checked: null,
    wallets: [
      {
        address: '42j5RuCKprvdFuttzfoowP39GnVud3rAY8K5n1F4rzpwNugfuMqbi6VgFMmpCgsuX7EZ3NVKDPPXwWidiqNJDVs6J7TuA3g',
        viewKey: 'b92a108ec4c62027a41d0a1a134465f174aec5edb96ddcfce1d2ba149b1ecf0f',
      },
    ],
  },
  {
    id: 'ownblock',
    name: 'OwnBlock',
    site: 'ownblock.xyz',
    coinbasePayouts: true,
    enabled: true,
    source: null,
    checked: null,
    wallets: [
      {
        address: '42n8gMGBrgc5UzcDTvtXBtYFfxkUfBGzKN5cMLCPzNJPgLdtbXhDBr3NJCxK9NMHF3BwHfJERS6NsStdyPypxMms2SCPGqo',
        viewKey: '940d3bbd1f111924209a7e7ce85b37b4b66bf40afa86e8940e19b25a87aaa709',
      },
    ],
  },
]);

module.exports = { POOL_KEYS_VERSION, POOL_KEYS };
