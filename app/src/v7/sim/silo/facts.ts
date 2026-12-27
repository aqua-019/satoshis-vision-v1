/** The fixed facts of the Grain silo. Every export is one: what it says, where that stands, and the day on which it was read there. */
export { coins, rule } from "../hearth/facts";

/** What a block of Bitcoin brought at the start, and after how many blocks that is halved each time. */
export const half = {
  start: 50,
  every: 210000,
  href: "https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp",
  day: "2026-12-26",
};
