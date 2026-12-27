/**
 * What stands fixed on this page: dates, figures, and what the two codes say. Each has its day and the
 * source that says so, and the page shows the link. What happened has the day on which it did, and what a
 * code or a site says has the day on which it was read.
 */
import { R } from "../../../scripts/routes.mjs";

export interface Fact { day: string; name: string; href: string }

/** The day on which the sources were read. The static page has its numbers of this day. */
export const READ = "2026-12-26";

const CORE = "https://github.com/bitcoin/bitcoin/blob/master/src/", MONERO = "https://github.com/monero-project/monero";
const btc = "Bitcoin’s code", xmr = "Monero’s code";

export const FACTS = {
  // the first blocks
  btcFirst: { day: "2009-01-03", name: btc, href: CORE + "kernel/chainparams.cpp" },
  xmrFirst: { day: "2014-04-18", name: "Bitcoin Talk", href: "https://bitcointalk.org/index.php?topic=563821.0" },
  // a block every ten minutes, and every two
  btcPace: { day: READ, name: btc, href: CORE + "kernel/chainparams.cpp" },
  xmrPace: { day: READ, name: xmr, href: MONERO + "/blob/master/src/cryptonote_config.h" },
  // the fourth halving: 19,687,500 bitcoins, and 450 a day since then
  btcCoins: { day: "2024-04-20", name: btc, href: CORE + "kernel/chainparams.cpp" },
  // half the reward every 210,000 blocks, which ends at 21 million, and 0.3 a minute for good
  btcEnd: { day: READ, name: btc, href: CORE + "kernel/chainparams.cpp" },
  xmrEnd: { day: READ, name: xmr, href: MONERO + "/blob/master/src/cryptonote_config.h" },
  // room in a block: a limit in the code, and 300 kB that cost the miner nothing, with more on demand
  btcRoom: { day: READ, name: btc, href: CORE + "consensus/consensus.h" },
  xmrFree: { day: READ, name: "the first 300 kB cost the miner nothing", href: MONERO + "/blob/master/src/cryptonote_config.h" },
  xmrRoom: { day: READ, name: "Moneropedia", href: "https://www.getmonero.org/resources/moneropedia/scalability.html" },
  xmrMine: { day: READ, name: "RandomX", href: "https://github.com/tevador/RandomX#readme" },
  // a change that old versions live with, and one that all move to on one day
  taproot: { day: "2021-11-14", name: "The Block", href: "https://www.theblock.co/linked/124276/bitcoin-taproot-activated" },
  xmrMove: { day: "2022-08-13", name: "table of upgrades", href: MONERO + "#scheduled-softwarenetwork-upgrades" },
  // one input and two outputs: the parts that Optech lists are 222 bytes on the disk, with a signature of 71. In Monero it is a payment that anybody can open
  size: { day: READ, name: "Bitcoin Optech", href: "https://bitcoinops.org/en/tools/calc-size/" },
  sizeXmr: { day: READ, name: "payment 08cef678… of block 3,836,454", href: R.LIVE_MEMPOOL + "?block=3836454" },
  // by "some reports", which TRM Labs cites
  dropped: { day: "2025", name: "TRM Labs", href: "https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights" },
} satisfies Record<string, Fact>;

export type FactId = keyof typeof FACTS;

/** 26 December 2026, or 26 Dec 2026. UTC, as every date on the site. */
export const date = (day: string | number, month: "long" | "short" = "long"): string =>
  new Date(day).toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric", timeZone: "UTC" });
