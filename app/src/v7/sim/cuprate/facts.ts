/** The fixed facts of Twin engines. `day` is the day on which it happened. */

/** Two different blocks with one fingerprint, as the Monero Research Lab wrote it down on 12 September 2014. */
export const split = {
  on: "4 September 2014",
  /** So many entries the block had, and so many of them the count left out. */
  entries: 514,
  lost: "two",
  href: "https://www.getmonero.org/resources/research-lab/pubs/MRL-0002.pdf",
  day: "2014-09-04",
};

/** The block at which the chain split. The code still has an exception for it. */
export const block = {
  height: 202612,
  href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_basic/cryptonote_format_utils.cpp",
  day: "2014-09-04",
};
