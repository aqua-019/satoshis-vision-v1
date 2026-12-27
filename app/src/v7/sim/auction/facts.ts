/** The fixed facts of the Auction. `day` is the day on which each was read there. */

/** How large your own payment is. */
export { payment } from "../stressnet/facts";

/** The four fees, that a block may have twice the median at most, and that the median follows the last 100 blocks. */
export const rule = {
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_core/blockchain.cpp",
  day: "2026-12-26",
};

/** Which payment is taken first: the one that pays most for a byte, and of two equal ones the older. */
export const order = {
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_core/tx_pool.h",
  day: "2026-12-26",
};
