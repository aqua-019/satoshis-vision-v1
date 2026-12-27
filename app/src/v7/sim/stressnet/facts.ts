/** The fixed facts of the Wind tunnel. `day` is the day on which each was read there. */

/** What the program sets: so many bytes are always free, so many blocks make the median, and so many XMR a block brings. */
export const rules = {
  free: 300_000,
  blocks: 100,
  reward: 0.6,
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h",
  day: "2026-12-26",
};

/** How much of the reward a block loses above the median, and that it may have twice the median at most. */
export const penalty = {
  most: 2,
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_basic/cryptonote_basic_impl.cpp",
  day: "2026-12-26",
};

/** A payment with one input and two outputs: so many bytes come out of `estimate_rct_tx_size` of the wallet. */
export const payment = {
  bytes: 1536,
  kb: 1.5,
  href: "https://github.com/monero-project/monero/blob/master/src/wallet/wallet2.cpp",
  day: "2026-12-27",
};
