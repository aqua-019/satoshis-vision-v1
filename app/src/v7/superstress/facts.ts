/**
 * What somebody made or wrote, and what does not change by itself: where it stands, and the day on which it was read there.
 * The page shows both beside the words. What changes comes with the daily facts, see ../standing.ts.
 */
export interface Fixed {
  readonly on: string;
  readonly href: string;
}

const READ = "2026-12-26", STORE = "https://github.com/brainchainz/Monero-Superbrain";
/** What the store writes about its apps, as it stood on that day. */
const PAPERS = STORE + "/blob/b1701aa4da37114cd58102bcc6f9568e169b2ae5/superbrainapps.md";

/** What a reader pastes into Umbrel. */
export const STORE_ADDRESS = STORE;

export const FIXED = {
  /** What each app is for and what it requires, in one table. The front page of the store says that every app needs Monero Node, which Superstress does not. */
  apps: { on: READ, href: PAPERS + "#the-suite-at-a-glance" },
  /** Whom Superbrain mines for before its owner sets a wallet, and what its makers take after that. */
  fee: { on: "2026-12-27", href: STORE + "/blob/b1701aa4da37114cd58102bcc6f9568e169b2ae5/brainchainz-monero-superbrain/umbrel-app.yml#L62-L63" },
  /** Who makes the node app that four of them read. */
  node: { on: READ, href: "https://github.com/deverickapollo/umbrel-monero" },
  /** The licence of SuperAtomic's swap engine. */
  swap: { on: READ, href: "https://github.com/brainchainz/eigenwallet-core" },
  /** Superstress is a stack of its own with its own node of the FCMP++ test network, and all of it goes through Tor. */
  alone: { on: READ, href: PAPERS + "#5-monero-superstress-fcmp-stressnet" },
} satisfies Record<string, Fixed>;
