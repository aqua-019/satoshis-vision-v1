/**
 * The fixed facts of this page: each with its day and with the place that says so. The page shows the
 * link, and verify-p-network counts them. Read at their sources on 26 Dec 2026.
 *
 * What moves (a size, a price, a count) is no fact and does not stand here: it comes from its feed.
 */
export interface Fact {
  /** The day from which it holds, or on which it happened. Unix ms, UTC. */
  readonly day: number;
  readonly text: string;
  readonly href: string;
  /** What the link is called. */
  readonly at: string;
}

const UPGRADES = "https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades";

export const FACTS = {
  /** `DIFFICULTY_TARGET_V2`, "blocktime = 120 seconds" in the table of the upgrades. */
  target: { day: Date.UTC(2016, 2, 22), text: "The target is two minutes", href: UPGRADES, at: "Monero’s list of upgrades" },
  /** `CRYPTONOTE_BLOCK_GRANTED_FULL_REWARD_ZONE_V5`, "second change, from v5". */
  free: { day: Date.UTC(2017, 3, 15), text: "The first 300 kB are free", href: "https://github.com/monero-project/monero/blob/master/src/cryptonote_config.h", at: "Monero’s code" },
  asics: { day: Date.UTC(2018, 3, 6), text: "first new rules against ASICs", href: UPGRADES, at: "Monero’s list of upgrades" },
  randomx: { day: Date.UTC(2019, 10, 30), text: "RandomX", href: UPGRADES, at: "Monero’s list of upgrades" },
} as const satisfies Record<string, Fact>;

/** `FACTS.target` in seconds. */
export const TARGET_S = 120;

/** How the size of a block grows with demand. An explanation, so it has no day. */
export const GROWS = "https://www.getmonero.org/resources/moneropedia/scalability.html";
/** Who keeps the list of public nodes that the census counts. */
export const LIST = "https://monero.fail";
