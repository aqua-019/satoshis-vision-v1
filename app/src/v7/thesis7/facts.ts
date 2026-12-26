/**
 * What stands fixed on this page: dates, figures, and what a law, a company or a court did. Each has its
 * day and the source that says so, and the page shows the link. What happened has the day on which it did,
 * and what somebody counted has the day on which they said so: a month or a year where that is all there is.
 * `n` is the figure in it: the sentence writes it, and the drawing beside it counts it out in grains.
 */
export interface Fact { day: string; name: string; href: string; n?: number }

const DAC8 = "https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en";
const GENIUS = "https://www.govinfo.gov/content/pkg/PLAW-119publ27/html/PLAW-119publ27.htm";
const DOJ = "https://www.justice.gov/usao-sdny/pr/founders-samourai-wallet-cryptocurrency-mixing-service-sentenced-five-and-four-years";
const NPR = "https://www.npr.org/2026/02/17/nx-s1-5612825/flock-contracts-canceled-immigration-surveillance-concerns";
const LEDGER = "https://www.ledger.com/blog/update-efforts-to-protect-your-data-and-prosecute-the-scammers";
const TRM = "https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights";

export const FACTS = {
  // I · a form for each sale, and what the EU asks of companies: to collect, and to report first in 2027
  form: { day: "2026", name: "IRS", href: "https://www.irs.gov/form1099da" },
  collect: { day: "2026-01-01", name: "EU, DAC8", href: DAC8 },
  report: { day: "2027", name: "EU, DAC8", href: DAC8 },
  // on this day at the latest
  inForce: { day: "2027-01-18", name: "GENIUS", href: GENIUS },
  accounts: { day: "2027-07-10", name: "EU, no accounts without a name", href: "https://eur-lex.europa.eu/eli/reg/2024/1624/oj" },
  // the Senate's vote to take CLARITY up: 49 to 50
  clarity: { day: "2026-09-15", name: "The Block", href: "https://www.theblock.co/news/regulation/2026-09-15-this-one-stings-clarity-act-fails-senate-is-cryptos-biggest-regulatory-push-dead-415135" },
  // II · who issues a stablecoin must be able to freeze it, and two sentences in years
  signed: { day: "2025-07-18", name: "GENIUS", href: GENIUS },
  five: { day: "2025-11-06", name: "US Department of Justice", href: DOJ, n: 5 },
  four: { day: "2025-11-19", name: "US Department of Justice", href: DOJ, n: 4 },
  // III · cameras on a map, police agencies with a contract, and towns that said no
  cameras: { day: "2026-02-17", name: "NPR", href: NPR, n: 76_000 },
  agencies: { day: "2026-02-17", name: "NPR", href: NPR, n: 5_000 },
  towns: { day: "2026-08", name: "Newsweek", href: "https://www.newsweek.com/map-shows-cities-canceling-flock-cameras-amid-backlash-12372862", n: 56 },
  // IV · people whose papers may have leaked, and e-mail and home addresses that did
  papers: { day: "2025-10", name: "Discord", href: "https://discord.com/press-releases/update-on-security-incident-involving-third-party-customer-service", n: 70_000 },
  mail: { day: "2020", name: "Ledger", href: LEDGER, n: 1_000_000 },
  homes: { day: "2020", name: "Ledger", href: LEDGER, n: 272_000 },
  // V · of a hundred darknet markets that opened, and exchanges that dropped it, by "some reports"
  markets: { day: "2026-02-13", name: "TRM Labs", href: TRM, n: 48 },
  dropped: { day: "2026-02-13", name: "TRM Labs", href: TRM, n: 73 },
  // VI · what went to people and countries under sanctions, of all that Chainalysis counted, in billions of dollars
  sanctions: { day: "2026-03", name: "Decrypt", href: "https://decrypt.co/360146/iran-regime-crypto-activity-topped-3-billion-illicit-transactions-2025", n: 104 },
  illegal: { day: "2026-01-08", name: "The Block", href: "https://www.theblock.co/news/regulation/2026-01-08-crypto-crime-150-billion-usd-2025-state-actors-scale-onchain-chainalysis-384753", n: 154 },
  // VII · the last of the rings below
  rings: { day: "2022-08-13", name: "Monero’s table of upgrades", href: "https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades", n: 16 },
} satisfies Record<string, Fact>;

export type FactId = keyof typeof FACTS;

/** The smallest ring that the network took, and since when. */
export const RINGS: readonly [ring: number, since: string][] = [[3, "2016-03-22"], [5, "2017-09-16"], [7, "2018-04-06"], [11, "2018-10-18"], [FACTS.rings.n, FACTS.rings.day]];

/** The days of a sentence that began on `day` and lasts `n` years. */
export const days = ({ day, n }: { day: string; n: number }): number => {
  const [y, m, d] = day.split("-").map(Number);
  return (Date.UTC(y + n, m - 1, d) - Date.UTC(y, m - 1, d)) / 86_400_000;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 6 November 2025, November 2025 or 2025, as much as `day` says, and with "short" 6 Nov 2025. */
export const date = (day: string, month: "long" | "short" = "long"): string => {
  const [y, m, d] = day.split("-").map(Number);
  return [d, m && MONTHS[m - 1].slice(0, month === "short" ? 3 : undefined), y].filter(Boolean).join(" ");
};
