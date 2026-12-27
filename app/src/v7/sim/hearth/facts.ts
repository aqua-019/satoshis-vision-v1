/** The fixed facts of the Eternal hearth. Every export is one: what it says, where that stands, and the day on which it was read there. */

/** What a minute brings for good, in XMR. */
export const rule = {
  minute: 0.3,
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h",
  day: "2026-12-26",
};

/**
 * The new coins of 2014 to 2025, in XMR. They are what the formula in the code gives from the first block of a
 * year to its last, and where a year ends was read from the chain: check.mjs has the twelve blocks.
 */
export const years = {
  xmr: [5514026, 5060129, 3101011, 1884071, 1134736, 690161, 419486, 253486, 165215, 157337, 158033, 157496],
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_basic/cryptonote_basic_impl.cpp",
  day: "2026-12-27",
};

/**
 * All coins on 26 Dec 2026, in XMR, after block 3,836,451. By the formula in the code a block brings 0.6 XMR and not
 * more once there are 18,132,171, and since then there were 1,194,829 blocks.
 */
export const coins = { xmr: 18849069, href: years.href, day: "2026-12-26" };
