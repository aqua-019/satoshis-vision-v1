/** The fixed facts of Time tide. Every export is one: what it says, where that stands, and the day on which it was read there. */

/** The curve that the wallet picks the ages from: a gamma curve over the logarithm of the age in seconds. */
export const curve = {
  shape: 19.28,
  rate: 1.61,
  href: "https://github.com/monero-project/monero/blob/master/src/wallet/wallet2.cpp",
  day: "2026-12-26",
};
