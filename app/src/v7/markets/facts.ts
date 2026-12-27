/**
 * What stands fixed on this page, each with its day and its source. All were read on 26 December 2026.
 * What is live comes from the feeds (reading.ts), and how something works needs no source here.
 */
export const READ_ON = "2026-12-26";

/** CoinGecko's daily values: the still, and the line before the feed's last 365 days. */
export const HISTORY = "https://www.coingecko.com/en/coins/monero/historical_data";

/** Exchanges that stopped trading it. */
export const DOORS = [
  { who: "OKX", what: "All pairs", day: "2024-01-05", href: "https://cointelegraph.com/news/monero-drops-multi-month-lows-binance-delisting" },
  { who: "Binance", what: "All pairs", day: "2024-02-20", href: "https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5" },
  { who: "Kraken", what: "In the EEA only", day: "2024-10-31", href: "https://support.kraken.com/articles/support-for-monero-xmr-in-europe" },
  { who: "LocalMonero", what: "Closed for good", day: "2024-11-07", href: "https://decrypt.co/229844/monero-exchange-localmonero-is-winding-down-its-operations" },
];
export const CLOSED = { year: "2025", many: 73, href: "https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights" };

/** Without an exchange. `safe`: nobody but the two of them ever holds the coins. */
export const PLACES = [
  { name: "Haveno", what: "An open marketplace from person to person. Independent networks run it.", against: "Bank money, cash, BTC and more", holds: "Both sides lock them together", safe: true, href: "https://github.com/haveno-dex/haveno#readme" },
  { name: "BasicSwap", what: "A decentralized exchange built on atomic swaps", against: "BTC, LTC, BCH and others", holds: "You, until the swap", safe: true, href: "https://github.com/basicswap/basicswap#readme" },
  { name: "Eigenwallet", what: "A wallet with atomic swaps inside", against: "BTC", holds: "You, until the swap", safe: true, href: "https://github.com/eigenwallet/core#readme" },
  { name: "Bisq", what: "A marketplace from person to person, on your own computer", against: "BTC", holds: "Both sides lock them together", safe: true, href: "https://github.com/bisq-network/bisq#readme" },
  { name: "Instant swaps", what: "FixedFloat, SimpleSwap, ChangeNOW", against: "Many coins", holds: "The company, for some minutes", safe: false },
];
