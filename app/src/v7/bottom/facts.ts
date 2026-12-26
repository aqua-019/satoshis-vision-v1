/**
 * What stands fixed on this page. Each has its source, and the day: the one on which it happened or was
 * written, and of a page that has no day the one on which it was read. The page shows both.
 */
export interface Fact { day: string; name: string; href: string }

export const FACTS = {
  // since then the network takes a payment with a ring of 16, and no other
  ring: { day: "2022-08-13", name: "table of upgrades", href: "https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades", n: 16 },
  // whoever sees the network address of a wallet, and whoever pays the same person again and again (the EAE attack)
  node: { day: "2026-12-26", name: "Moneropedia", href: "https://www.getmonero.org/resources/moneropedia/remote-node.html" },
  again: { day: "2024-04-27", name: "Monero’s blog", href: "https://www.getmonero.org/2024/04/27/fcmps.html" },
} satisfies Record<string, Fact & { n?: number }>;

export type FactId = keyof typeof FACTS;
