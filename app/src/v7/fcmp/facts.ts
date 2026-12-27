/** What the page says and no day changes: each with its day and where it can be read. */
export const FACTS = {
  /** Read from the chain. */
  payment: { day: "2026-12-26", href: "/live/mempool/tx/08cef678e63e81960cd7569314bf268792411fc3bf429af7a2c786ea50207a3e", name: "a payment", bytes: 1533, block: 3836454, shape: "1 input and 2 outputs" },
  /** Two bugs in how the wallet picked decoys. */
  decoys: { day: "2021-09-20", href: "https://www.getmonero.org/2021/09/20/post-mortem-of-decoy-selection-bugs.html" },
  proof: { day: "2024-04-27", href: "https://www.getmonero.org/2024/04/27/fcmps.html", name: "getmonero.org post on full-chain membership proofs" },
  /** The day on which it was merged there, and the old repository closed. */
  moved: { day: "2025-08-26", href: "https://github.com/monero-oxide/monero-oxide/pull/29", name: "moved to monero-oxide" },
  /** The dates and the findings stand on its pages 2, 3 and in appendix B. */
  review: { day: "2026-07-15", href: "https://github.com/trailofbits/publications/blob/master/reviews/2026-07-magicgrants-monerofcmp++crypto-securityreview.pdf", name: "Read the report", from: "2026-05-11", to: "2026-05-22", findings: 6, resolved: 5 },
} as const;
