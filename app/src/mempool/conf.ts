// mempool/conf.ts — Monero's coinbase/received-output unlock depth.
//
// App.tsx hands it to the mempool page (src/moneromempool/), which counts the
// confirmations itself, from its block list: `confirmationsOf` in track.ts.

/** Monero's coinbase/received-output unlock depth: 10 confirmations. */
export const CONF_UNLOCK = 10;
