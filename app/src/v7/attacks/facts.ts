/**
 * What the Attacks page says as a fact: ten attacks, each with the day it was found, the day it was over,
 * and who said so.
 *
 * On this page a wrong line does harm, because an attack that never was damages the word of the whole site.
 * So a row says no more than its links do. Where none of them names the day on which something was found, the
 * word before the day says what day it is instead: the one on which it was told, or since when it was possible.
 * Whoever goes through the links again changes CHECKED, and the last row is open until something closes it.
 */

/** The day on which somebody last read what stands behind the links. */
export const CHECKED = "2026-12-26";

/** Who said it, on which day, and where it can be read. A day may be a month. A page that is rewritten again and again has the
    day on which it was read, and an entry of Moneropedia, which says how something works, has none. */
export interface Link { what: string; day?: string; url: string }
/** What happened on a day, in a word or two. */
export type Mark = readonly [what: string, day: string];

export interface Attack {
  /** The day in the list on the stage: when it happened or was found, or when a report on it came out. */
  day: string;
  name: string;
  words: string;
  /** What has become of it. */
  end: string;
  found: Mark;
  over: Mark;
  /** The first is the report itself. */
  by: readonly Link[];
  open?: true;
}

export const ATTACKS: readonly Attack[] = [
  { day: "2014-09-04", name: "A forged block", end: "Fixed in 2 days",
    words: "Somebody makes a block that splits the chain in two. The flaw behind it came with the original CryptoNote code.",
    found: ["Attacked", "2014-09-04"], over: ["Fixed", "2014-09-06"],
    by: [
      { what: "Monero Research Lab", day: "2014-09-12", url: "https://www.getmonero.org/resources/research-lab/pubs/MRL-0002.pdf" },
    ] },
  { day: "2017-02-19", name: "Coins from nothing", end: "Fixed in 3 days",
    words: "A researcher finds a way to make coins that nobody would notice. The whole chain is searched, and nobody had used it.",
    found: ["Found", "2017-02-19"], over: ["Fixed", "2017-02-22"],
    by: [
      { what: "Monero’s report", day: "2017-05-17", url: "https://www.getmonero.org/2017/05/17/disclosure-of-a-major-bug-in-cryptonote-based-currencies.html" },
    ] },
  { day: "2017-04", name: "Payments without cover", end: "Closed since February 2017",
    words: "A study shows that early payments, sent without decoys, can be followed, and many others through them. Decoys are a must since March 2016, and RingCT closes the rest.",
    found: ["Described", "2014-09-12"], over: ["Closed", "2017-02"],
    by: [
      { what: "Monero’s answer", day: "2018-03-29", url: "https://www.getmonero.org/2018/03/29/response-to-an-empirical-analysis-of-traceability.html" },
      { what: "Its first answer", day: "2017-04-19", url: "https://www.getmonero.org/2017/04/19/an-unofficial-response-to-an-empirical-analysis-of-linkability.html" },
      { what: "Monero Research Lab", day: "2014-09-12", url: "https://www.getmonero.org/resources/research-lab/pubs/MRL-0001.pdf" },
    ] },
  { day: "2018-09-05", name: "One deposit, counted twice", end: "Fixed in 0.12.3.0",
    words: "A wallet fault lets a thief make an exchange believe that it received more than it did.",
    found: ["Found", "2018-06"], over: ["Fixed", "2018-07"],
    by: [
      { what: "Monero’s report", day: "2018-09-05", url: "https://www.getmonero.org/2018/09/05/a-post-mortum-of-the-multiple-counting-bug-2018-09-05.html" },
      { what: "The first repair", day: "2018-06", url: "https://github.com/monero-project/monero/pull/3985" },
      { what: "Release 0.12.3.0", day: "2018-07", url: "https://www.getmonero.org/resources/roadmap/" },
    ] },
  { day: "2018-09-25", name: "Coins that burn", end: "Fixed before it was announced",
    words: "Paid in a certain way, an exchange’s coins could become impossible to spend. The exchanges are warned first.",
    found: ["Found", "2018-09"], over: ["Fixed by", "2018-09-25"],
    by: [
      { what: "Monero’s report", day: "2018-09-25", url: "https://www.getmonero.org/2018/09/25/a-post-mortum-of-the-burning-bug.html" },
      { what: "Cointelegraph", day: "2018-09", url: "https://cointelegraph.com/news/open-source-club-monero-dodges-yet-another-attack-with-communitys-help" },
    ] },
  { day: "2021-09-20", name: "Decoys badly chosen", end: "Fixed in 0.17.2.3",
    words: "A fault makes a payment easier to follow when its coins are spent soon after they came. Another of the same kind turns up in 2023 and is fixed in 0.18.2.2.",
    found: ["Reported", "2021-07-27"], over: ["Fixed", "2021-08-31"],
    by: [
      { what: "Monero’s report", day: "2021-09-20", url: "https://www.getmonero.org/2021/09/20/post-mortem-of-decoy-selection-bugs.html" },
      { what: "CoinDesk", day: "2021-07-27", url: "https://www.coindesk.com/markets/2021/07/27/bug-found-in-decoy-algorithm-for-privacy-coin-monero" },
      { what: "Release 0.17.2.3", day: "2021-08-31", url: "https://www.getmonero.org/2021/08/31/monero-0.17.2.3-released.html" },
      { what: "The report of 2023", day: "2023-06-08", url: "https://www.getmonero.org/2023/06/08/10block-old-decoy-selection-bug.html" },
    ] },
  { day: "2021-12-06", name: "Shared wallets", end: "Fixed in 0.18.0.0",
    words: "In a wallet with several owners, one could steal. The known faults are repaired, but it is still an experiment and off by default. Share one only with people you trust.",
    found: ["Told", "2021-12-06"], over: ["Fixed", "2022-07-19"],
    by: [
      { what: "Monero’s warning", day: "2021-12-06", url: "https://www.getmonero.org/2021/12/06/vulnerability-multisig.html" },
      { what: "Release 0.18.0.0", day: "2022-07-19", url: "https://www.getmonero.org/2022/07/19/monero-0.18.0.0-released.html" },
      { what: "Monero’s manual, as it stands", day: CHECKED, url: "https://docs.getmonero.org/multisignature/" },
    ] },
  { day: "2023-09-01", name: "A stolen purse", end: "Made good",
    words: "2,675.73 XMR vanish from the wallet that holds donations. The report can’t say how, and the general fund pays.",
    found: ["Stolen", "2023-09-01"], over: ["Covered", "2023-11-04"],
    by: [
      { what: "Monero’s report", day: "2023-11-04", url: "https://www.getmonero.org/2023/11/04/ccs-wallet-incident.html" },
    ] },
  { day: "2025-08-26", name: "A wallet that told too much", end: "Fixed in 0.18.4.2",
    words: "For seven years a wallet could tell a stranger’s node which payments were its own.",
    found: ["Possible since", "2018-03-29"], over: ["Fixed", "2025-08-26"],
    by: [
      { what: "Monero’s report", day: "2025-08-26", url: "https://www.getmonero.org/2025/08/26/post-mortem-of-find-and-save-rings-bug.html" },
      { what: "Release 0.12.0.0", day: "2018-03-29", url: "https://www.getmonero.org/2018/03/29/monero-0.12.0.0-released.html" },
      { what: "Release 0.18.4.2", day: "2025-08-26", url: "https://www.getmonero.org/2025/08/26/monero-0.18.4.2-released.html" },
    ] },
  { day: "2025-09-14", name: "Eighteen blocks rewritten", end: "Still open", open: true,
    words: "A pool with enough computers replaces the last 18 blocks. A rule against it is still being worked out.",
    found: ["Attacked", "2025-09-14"], over: ["Still open on", CHECKED],
    by: [
      { what: "The Block", day: "2025-09-15", url: "https://www.theblock.co/news/ecosystems/2025-09-15-monero-shaken-by-block-reorg-reviving-tensions-with-qubic-370628" },
      { what: "Research Lab, agenda", day: "2026-12-23", url: "https://monero.observer/monero-research-lab-meeting-23-december-2026/" },
    ] },
];

/** The crack that is turned to the front when the page opens, and in its stills. */
export const AT_FIRST = { sel: 1 };

/** Those whose days are drawn one by one: how long the repair took once the flaw was known, or how long the flaw was there. */
export const DRAWN: readonly { at: number; there?: true }[] = [{ at: 1 }, { at: 5 }, { at: 8, there: true }];

/** A heading, what it says, and who said so. What only says how something works needs nobody for it. */
export interface Note { name: string; words: string; by: readonly Link[] }

/** How well a payment of today can be guessed: 23.5 % of the guesses are right, and one of sixteen would be 6.25 %. */
export const GUESS: readonly Link[] = [
  { what: "Monero Observer on the estimate", day: "2025-02-22", url: "https://monero.observer/rucknium-publicly-releases-ospead-documents-code/" },
];

export const PAID: readonly Note[] = [
  { name: "The tax office, 2020",
    words: "The American IRS offers up to $625,000 for a tool that traces Monero. Two companies get a contract, Chainalysis and Integra FEC.",
    by: [
      { what: "Notice of the award", day: "2020-09-30", url: "https://sam.gov/opp/5ab94eae1a8d422e88945b64181c6018/view" },
      { what: "Decrypt", day: "2020-09", url: "https://decrypt.co/43451/irs-1-million-contracts-data-firms-crack-monero" },
    ] },
  { name: "Chainalysis, 2024",
    words: "A training video leaks. It shows them running nodes of their own, to match payments with internet addresses. It does not show broken mathematics.",
    by: [
      { what: "Cointelegraph", day: "2024-09-09", url: "https://cointelegraph.com/news/chainalysis-leak-monero-traceability" },
      { what: "Protos, on what it does not show", day: "2024-09-10", url: "https://protos.com/news/no-moneros-privacy-didnt-suddenly-break-in-this-viral-video/" },
    ] },
  { name: "Listeners in the network, 2026",
    words: "TRM Labs finds that 14 to 15% of the nodes it can reach behave oddly. Some of them may be there to listen.",
    by: [
      { what: "TRM Labs", day: "2026-02", url: "https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights" },
    ] },
];

export const PERSON: readonly Note[] = [
  { name: "The shop knows your name", words: "What you buy on an exchange, it can tell. What you do afterwards, it can’t, unless the coins come back to it.", by: [] },
  { name: "A node that isn’t yours", words: "It learns when you pay, and from where. Run your own, or go through Tor.",
    by: [{ what: "Moneropedia", url: "https://www.getmonero.org/resources/moneropedia/remote-node.html" }] },
  { name: "Words given away", words: "Whoever has the 25 words has the coins. No upgrade helps against that.",
    by: [{ what: "Moneropedia", url: "https://www.getmonero.org/resources/moneropedia/mnemonicseed.html" }] },
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 26 December 2026, or April 2017, or for the narrow list on the stage 26 Dec 2026. */
export const day = (iso: string, short = false): string => {
  const [y, m, d] = iso.split("-"), month = MONTHS[Number(m) - 1];
  return [d && Number(d), short ? month.slice(0, 3) : month, y].filter(Boolean).join(" ");
};
/** How many days lie between two days. */
export const days = (from: string, to: string): number => (Date.parse(to) - Date.parse(from)) / 864e5;
/** 19 to 22 February 2017: what both days have in common stands once. */
export const span = (from: string, to: string): string => {
  const a = day(from).split(" "), b = day(to).split(" ");
  while (a.length > 1 && a[a.length - 1] === b[a.length - 1]) a.pop();
  return `${a.join(" ")} to ${b.join(" ")}`;
};
