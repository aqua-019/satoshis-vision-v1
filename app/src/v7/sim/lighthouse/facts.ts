/** The fixed facts of the Lighthouse. Every export is one: what it says, where that stands, and the day on which it was read there. */

const day = "2026-12-26";

/** The coins that a block brings at least, and the seconds that Monero aims at for one. */
export const block = {
  xmr: 0.6, seconds: 120,
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h", day,
};

/** Guesses a second that were measured with RandomX: an Intel Core i7-8550U in a laptop of 2017, and an i9-9900K in a desktop computer of 2018. */
export const speeds = { laptop: 1700, desktop: 5770, href: "https://github.com/tevador/RandomX#cpu-performance", day };
