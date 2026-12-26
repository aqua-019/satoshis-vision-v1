/**
 * What somebody made or wrote, and what does not change by itself: where it stands, and the day on which it was read there.
 * The page shows both beside the words. What changes comes with the daily facts, see ../standing.ts.
 */
export interface Fixed {
  readonly on: string;
  readonly href: string;
}

const READ = "2026-12-26", STORE = "https://github.com/brainchainz/Monero-Superbrain";

/** What a reader pastes into Umbrel. */
export const STORE_ADDRESS = STORE;

export const FIXED = {
  /** Five apps, and what each needs, by the `dependencies` of their manifests. */
  apps: { on: READ, href: STORE },
  /** Who makes the node app that four of them read. */
  node: { on: READ, href: "https://github.com/deverickapollo/umbrel-monero" },
  /** The licence of SuperAtomic's swap engine. */
  swap: { on: READ, href: "https://github.com/brainchainz/eigenwallet-core" },
  /** Superstress is a stack of its own with its own node of the FCMP++ test network, and all of it goes through Tor. */
  alone: { on: READ, href: STORE + "/blob/b1701aa4da37114cd58102bcc6f9568e169b2ae5/superbrainapps.md#5-monero-superstress-fcmp-stressnet" },
} satisfies Record<string, Fixed>;
