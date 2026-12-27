/** The fixed facts of the Thermostat. Every export is one: what it says, where that stands, and the day on which it was read there. */

const day = "2026-12-26";

/** The seconds that Monero aims at for a block, the blocks that it looks at, the newest that it leaves out, and how many times it drops at either end. */
export const rule = {
  seconds: 120, blocks: 720, newest: 15, ends: 60,
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h", day,
};

/** What is made of them: the function next_difficulty. `asked()` in run.ts is a copy of it. */
export const made = { href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_basic/difficulty.cpp", day };
