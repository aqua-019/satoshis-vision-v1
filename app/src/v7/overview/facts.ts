/**
 * What stands fixed on Overview. Each fact has its day and the links that the page shows beside it.
 * verify-p-overview counts them, and works the coins out again with Monero's own formula.
 */
export interface Fact { day: string; links: readonly (readonly [name: string, href: string])[] }

const CODE = "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h";

export const FACTS = {
  /** 0.3 XMR a minute for good. Moneropedia says end of May 2022; by the formula it was this block, of 9 June. */
  tail: { day: "2022-06-09", links: [["Monero's code", CODE], ["why it is there", "https://www.getmonero.org/resources/moneropedia/tail-emission.html"]] },
  /** The whole years, in shared/years.ts. */
  years: { day: "2025-12-31", links: [["the formula in the code", CODE]] },
} as const satisfies Record<string, Fact>;

export const TAIL_BLOCK = 2_641_623;
