/**
 * What stands fixed on Tech. Each fact has its day and the links that the page shows beside it; where a
 * thing has no day of its own, it is the one on which its page was read. verify-p-tech counts them.
 */
import type { Fact } from "../overview/facts";

const PROJECT = "https://www.getmonero.org/", PEDIA = `${PROJECT}resources/moneropedia/`, UPGRADE = `${PROJECT}2022/04/20/network-upgrade-july-2022.html`;

export const FACTS = {
  /** 0.3 XMR a minute for good. Moneropedia says end of May 2022, the news of the day names block 2,641,623. */
  rule: { day: "2022-06-09", links: [["the code", "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h"], ["why it is there", `${PEDIA}tail-emission.html`], ["the news of its first day", "https://monero.observer/monero-enters-tail-emission-era/"]] },
  /** From 11 to 16. */
  ring: { day: "2022-08-13", links: [["the upgrade", UPGRADE], ["ring signatures", `${PEDIA}ringsignatures.html`]] },
  address: { day: "2026-12-26", links: [["stealth addresses", `${PEDIA}stealthaddress.html`]] },
  amount: { day: "2017-01", links: [["RingCT", `${PEDIA}ringCT.html`]] },
  /** Bulletproofs. */
  range: { day: "2018-10", links: [["Bulletproofs", `${PEDIA}bulletproofs.html`]] },
  /** The day on which the project said that it is in the code. */
  stem: { day: "2020-04-18", links: [["the announcement", `${PROJECT}2020/04/18/dandelion-implemented.html`]] },
  tag: { day: "2022-08-13", links: [["the upgrade", UPGRADE]] },
} as const satisfies Record<string, Fact>;

/** 0.3 a minute, in a year of 525,960 minutes. */
export const A_YEAR = 157_788;
