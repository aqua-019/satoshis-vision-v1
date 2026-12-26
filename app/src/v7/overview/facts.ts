/**
 * What stands fixed on Overview. Each fact has its day and the links that the page shows beside it.
 * verify-p-overview counts them, and works the coins out again with Monero's own formula.
 */
export interface Fact { day: string; links: readonly (readonly [name: string, href: string])[] }

const CODE = "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h";

export const FACTS = {
  /** 0.3 XMR a minute for good. Moneropedia says end of May 2022; by the formula it was this block, of 9 June. */
  tail: { day: "2022-06-09", links: [["Monero's code", CODE], ["why it is there", "https://www.getmonero.org/resources/moneropedia/tail-emission.html"]] },
  /** The whole years below. */
  years: { day: "2025-12-31", links: [["the formula in the code", CODE]] },
} as const satisfies Record<string, Fact>;

export const TAIL_BLOCK = 2_641_623;

/** A whole year, the coins that were made in it, and the number of its last block, give or take twenty. */
export const YEARS: readonly (readonly [year: number, coins: number, last: number])[] = [
  [2014, 5_514_026, 372_410],
  [2015, 5_060_129, 892_941],
  [2016, 3_101_011, 1_213_850],
  [2017, 1_884_071, 1_477_215],
  [2018, 1_134_736, 1_738_943],
  [2019, 690_161, 2_001_324],
  [2020, 419_486, 2_264_551],
  [2021, 253_486, 2_527_310],
  [2022, 165_215, 2_789_734],
  [2023, 157_337, 3_052_021],
  [2024, 158_033, 3_315_363],
  [2025, 157_496, 3_577_866],
];
