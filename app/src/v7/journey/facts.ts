import { R } from "../../../scripts/routes.mjs";

/**
 * What stands at the ten stones, and where each day, figure and deed in it can be looked up.
 *
 * `day` is the day of what is linked, or as much of it as the source names. What goes on has the day on
 * which it was read. A day that the Timeline has, too, has the same link there. The start of FCMP++ is no
 * fixed fact: it comes from the daily check.
 */
export interface Fact {
  readonly day: string;
  readonly name: string;
  readonly href: string;
}
export interface Stone {
  readonly when: string;
  /** The title, and the part of it that is in the colour of the page. */
  readonly title: readonly [string, string];
  readonly text: string;
  readonly facts: readonly Fact[];
  /** What is true today stands on a page of this site: its name there, and its address. */
  readonly today?: readonly [string, string];
}

const UPGRADES = "https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades";

export const STONES: readonly Stone[] = [
  {
    when: "31 October 2008",
    title: ["A paper ", "nobody noticed"],
    text: "While banks are falling, somebody called Satoshi Nakamoto posts nine pages to a mailing list. They describe cash that needs no bank.",
    facts: [
      { day: "2008-10-31", name: "The letter", href: "https://satoshi.nakamotoinstitute.org/emails/cryptography/1/" },
      { day: "2008-10-31", name: "The nine pages", href: "https://bitcoin.org/bitcoin.pdf" },
    ],
  },
  {
    when: "3 January 2009",
    title: ["The first ", "block"],
    text: "Satoshi puts a headline of that day into it, about the second rescue of the banks. Nine days later Hal Finney receives the first ten bitcoins.",
    facts: [
      { day: "2009-01-03", name: "The headline", href: "https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp" },
      { day: "2009-01-12", name: "The first payment", href: "https://guinnessworldrecords.com/world-records/696243-first-bitcoin-transaction" },
    ],
  },
  {
    when: "August 2010",
    title: ["The part ", "that was missing"],
    text: "On the forum Satoshi thinks aloud: how could a payment be signed without showing by whom? No way is found to build it into Bitcoin.",
    facts: [{ day: "2010-08-13", name: "The forum, 13 August", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/356/" }],
  },
  {
    when: "12 December 2010",
    title: ["", "Silence"],
    text: "One last public post, a few emails, and then nothing. Of the coins that Satoshi is thought to have mined, almost none has ever moved.",
    facts: [
      { day: "2010-12-12", name: "The post", href: "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/543/" },
      { day: "2011-04-23", name: "An email of April 2011", href: "https://plan99.net/~mike/satoshi-emails/thread5.html" },
      { day: "2026-12-26", name: "The coins", href: "https://bitquery.io/investigations/satoshi-nakamoto-net-worth" },
    ],
  },
  {
    when: "17 October 2013",
    title: ["A second ", "stranger"],
    text: "Someone who signs as Nicolas van Saberhagen publishes the missing part: rings of signers, and addresses that are used once.",
    facts: [{ day: "2013-10-17", name: "The paper, with notes", href: "https://www.getmonero.org/resources/research-lab/pubs/whitepaper_annotated.pdf" }],
  },
  {
    when: "18 April 2014",
    title: ["", "Monero"],
    text: "The first block of a coin that is private for everyone and that nobody mined in secret. Within days its users take it over from its founder.",
    facts: [
      { day: "2014-04-18", name: "The start", href: "https://bitcointalk.org/index.php?topic=563821.0" },
      { day: "2014-04-23", name: "The users take over", href: "https://bitcointalk.org/index.php?topic=563821.msg6362485#msg6362485" },
    ],
  },
  {
    when: "2017",
    title: ["The amounts ", "disappear"],
    text: "RingCT hides how much is paid. From September on it is the rule for every payment.",
    facts: [
      { day: "2017-01-05", name: "RingCT", href: "https://www.getmonero.org/2016/12/14/monero-0.10.1-released.html" },
      { day: "2017-09", name: "The rule since September", href: UPGRADES },
    ],
  },
  {
    when: "2018 to 2022",
    title: ["Smaller, ", "and closer to home"],
    text: "Bulletproofs shrink a payment by about 80%. RandomX brings the mining back to ordinary computers.",
    facts: [
      { day: "2018-10-18", name: "The 80%", href: "https://www.getmonero.org/2017/12/07/Monero-Compatible-Bulletproofs.html" },
      { day: "2019-11", name: "The upgrades, one by one", href: UPGRADES },
    ],
  },
  {
    when: "Since 2018",
    title: ["The doors ", "close"],
    text: "One exchange after another stops trading it. People go on using it.",
    facts: [
      { day: "2018-06-18", name: "Japan, 2018", href: "https://www.businessinsider.jp/article/167666/" },
      { day: "2024-02-20", name: "Binance, 2024", href: "https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5" },
    ],
    today: ["The payments of today", R.LIVE_MEMPOOL],
  },
  {
    when: "Next",
    title: ["The whole chain ", "as a crowd"],
    text: "With FCMP++ a payment hides among all outputs there are.",
    facts: [],
    today: ["Where it stands", R.FUTURE],
  },
];

export const WALLETS: Fact = { day: "2026-12-26", name: "The four wallets", href: "https://www.getmonero.org/downloads/" };
