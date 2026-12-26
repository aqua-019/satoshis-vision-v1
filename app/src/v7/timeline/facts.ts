/**
 * The events on the river that are over, in the order of their days, and where each can be looked up.
 * Today and the next upgrade are the other two of the fifty: see river.ts.
 */
export type Kind = "bitcoin" | "monero" | "rules" | "both";

/** The name of a kind, and the colour of its lanterns. */
export const KINDS: Readonly<Record<Kind, readonly [name: string, hue: string]>> = {
  bitcoin: ["Bitcoin", "#FF9A4A"],
  monero: ["Monero", "#DCCBFF"],
  rules: ["Rules", "#FF6B7F"],
  both: ["Both", "#7FE8D0"],
};

export interface Told {
  readonly kind: Kind;
  readonly title: string;
  readonly text: string;
  /** What each source is called, and its address. */
  readonly links: readonly (readonly [name: string, href: string])[];
  /** What the links of the old page call it: /learn/timeline?e=… */
  readonly was?: readonly string[];
}
export interface Event extends Told {
  /** Its day, or as much of it as the source names. */
  readonly day: string;
  /** Where its lantern hangs, if the source does not name the day. */
  readonly hangs?: string;
}

const POST = "https://satoshi.nakamotoinstitute.org/posts/bitcointalk/", MONERO = "https://www.getmonero.org/", FORUM = "https://bitcointalk.org/index.php?topic=";

export const EVENTS: readonly Event[] = [
  { day: "2008-10-31", kind: "bitcoin", title: "The paper", text: "Satoshi Nakamoto posts nine pages: electronic cash without a bank.", links: [["Nakamoto Institute", "https://satoshi.nakamotoinstitute.org/emails/cryptography/1/"]], was: ["bitcoin-whitepaper-published"] },
  { day: "2009-01-03", kind: "bitcoin", title: "The first block", text: "It holds a newspaper headline about the second rescue of the banks.", links: [["Bitcoin’s source code", "https://github.com/bitcoin/bitcoin/blob/master/src/kernel/chainparams.cpp"]], was: ["genesis-block-mined"] },
  { day: "2009-01-12", kind: "bitcoin", title: "The first payment", text: "Hal Finney receives ten bitcoins in block 170.", links: [["Guinness World Records", "https://guinnessworldrecords.com/world-records/696243-first-bitcoin-transaction"]], was: ["first-bitcoin-transaction"] },
  { day: "2009-10-05", kind: "bitcoin", title: "The first price", text: "One dollar buys 1,309 bitcoins, worked out from the cost of the electricity.", links: [["New Liberty Standard, archived", "https://web.archive.org/web/20091229132610/http://newlibertystandard.wetpaint.com/page/Exchange+Rate"]], was: ["first-btc-price-established"] },
  { day: "2009-11-25", kind: "bitcoin", title: "How anonymous is it?", text: "Satoshi answers on the forum: only as long as nobody knows which addresses are yours.", links: [["Nakamoto Institute", POST + "10/"]], was: ["satoshis-anonymity-thread-82"] },
  { day: "2010-05-22", kind: "bitcoin", title: "Two pizzas", text: "Laszlo Hanyecz pays 10,000 bitcoins for them.", links: [["Bitcoin Forum", FORUM + "137.0"]], was: ["bitcoin-pizza-day"] },
  { day: "2010-08-13", kind: "bitcoin", title: "“Not a suggestion”", text: "In this thread Satoshi thinks aloud about hiding who signs and who receives.", links: [["Nakamoto Institute", POST + "356/"]], was: ["the-not-a-suggestion-thread-174"] },
  { day: "2010-08-15", kind: "bitcoin", title: "184 billion too many", text: "A fault makes coins out of nothing. It is repaired within hours.", links: [["Nakamoto Institute", POST + "362/"]], was: ["value-overflow-bug"] },
  { day: "2010-12-11", kind: "bitcoin", title: "The hornet’s nest", text: "WikiLeaks looks at Bitcoin, and Satoshi is worried about the attention.", links: [["Nakamoto Institute", POST + "542/"]] },
  { day: "2010-12-12", kind: "bitcoin", title: "The last public post", text: "It is about protection against floods of data.", links: [["Nakamoto Institute", POST + "543/"]], was: ["satoshis-last-public-post", "satoshis-last-known-activity"] },
  { day: "2011-04-23", kind: "bitcoin", title: "“Other things”", text: "Satoshi writes to a developer that it is in good hands, and is gone.", links: [["The emails to Mike Hearn", "https://plan99.net/~mike/satoshi-emails/thread5.html"]], was: ["satoshis-final-email"] },
  { day: "2011-06-14", kind: "both", title: "WikiLeaks takes bitcoin", text: "The banks have shut it out. Every donation can be seen by anyone.", links: [["Nonprofit Quarterly", "https://nonprofitquarterly.org/wikileaks-on-a-bitcoin-raising-campaign/"]], was: ["wikileaks-accepts-bitcoin"] },
  { day: "2012-12-12", kind: "monero", title: "CryptoNote, first paper", text: "Nicolas van Saberhagen describes payments that can’t be traced.", links: [["The paper, archived", "https://web.archive.org/web/20170709190317/https://cryptonote.org/whitepaper_v1.pdf"]], was: ["cryptonote-v1-whitepaper"] },
  { day: "2013-10-02", kind: "bitcoin", title: "Silk Road is closed", text: "The open ledger helps to find those behind it.", links: [["ICE, press release", "https://ice.gov/news/releases/hsi-seizes-biggest-anonymous-drug-black-market-website-and-assists-arrest-operator"]], was: ["silk-road-shut-down"] },
  { day: "2013-10-17", kind: "monero", title: "CryptoNote 2.0", text: "Rings of signers and addresses used once: Monero is built on this one.", links: [["The paper, with notes", MONERO + "resources/research-lab/pubs/whitepaper_annotated.pdf"]], was: ["cryptonote-v2-whitepaper"] },
  { day: "2013-11-28", kind: "bitcoin", title: "A thousand dollars", text: "Bitcoin reaches it for the first time.", links: [["CoinGecko", "https://www.coingecko.com/en/coins/bitcoin/historical_data"]], was: ["bitcoin-hits-1-000"] },
  { day: "2014-02-28", kind: "bitcoin", title: "Mt. Gox falls", text: "About 850,000 bitcoins are missing.", links: [["TechCrunch", "https://techcrunch.com/2014/02/28/mt-gox-files-for-bankruptcy"]], was: ["mt-gox-collapse"] },
  { day: "2014-03-12", kind: "monero", title: "Bytecoin appears", text: "It says that it is two years old. 82 of 100 coins are already mined.", links: [["Bitcoin Forum", FORUM + "512747.0"]], was: ["bytecoin-launches"] },
  { day: "2014-04-18", kind: "monero", title: "Monero’s first block", text: "The same idea, started again in the open.", links: [["Bitcoin Forum", FORUM + "563821.0"]], was: ["monero-bitmonero-launched"] },
  { day: "2014-04-23", kind: "monero", title: "The users take over", text: "The founder is outvoted, and the coin gets the name it has today.", links: [["Bitcoin Forum", FORUM + "563821.msg6362485#msg6362485"]], was: ["monero-community-takeover"] },
  { day: "2014-09-04", kind: "monero", title: "A forged block", text: "The first attack splits the chain. It is repaired within days.", links: [["Monero Research Lab", MONERO + "resources/research-lab/pubs/MRL-0002.pdf"]] },
  { day: "2014", hangs: "2014-10-15", kind: "both", title: "Tracing becomes a business", text: "Chainalysis starts. It reads open ledgers for whoever pays.", links: [["Wikipedia", "https://en.wikipedia.org/wiki/Chainalysis"]], was: ["chain-analysis-firms-founded"] },
  { day: "2016-03-22", kind: "monero", title: "No payment without cover", text: "Every payment has to carry decoys, and a block comes every two minutes.", links: [["getmonero.org", MONERO + "2016/03/22/monero-0.9.3-released.html"]] },
  { day: "2017-01-05", kind: "monero", title: "RingCT", text: "Amounts can be hidden. In September it becomes the rule.", links: [["getmonero.org", MONERO + "2016/12/14/monero-0.10.1-released.html"]], was: ["ringct-activated"] },
  { day: "2017-05-12", kind: "both", title: "WannaCry", text: "The blackmailers later change their bitcoins into Monero.", links: [["CyberScoop", "https://cyberscoop.com/wannacry-monero-bitcoin/"]], was: ["wannacry-ransomware"] },
  { day: "2018-06-18", kind: "rules", title: "Japan", text: "Licensed exchanges have to drop coins that hide their users.", links: [["Business Insider Japan", "https://www.businessinsider.jp/article/167666/"]] },
  { day: "2018-10-18", kind: "monero", title: "Bulletproofs", text: "A payment shrinks by about 80%, and so does its fee.", links: [["getmonero.org", MONERO + "2018/10/11/monero-0.13.0-released.html"], ["The 80%", MONERO + "2017/12/07/Monero-Compatible-Bulletproofs.html"]], was: ["bulletproofs-implemented"] },
  { day: "2019-11-30", kind: "monero", title: "RandomX", text: "Mining comes back to ordinary processors.", links: [["getmonero.org", MONERO + "2019/11/12/monero-0.15-released.html"]], was: ["randomx-activated"] },
  { day: "2020-08-31", kind: "both", title: "“We can trace it”", text: "CipherTrace says so. No proof is shown in public.", links: [["BankInfoSecurity", "https://www.bankinfosecurity.com/irs-seeks-fresh-ways-to-trace-cryptocurrency-transactions-a-14992"]], was: ["ciphertrace-claims-partial-tracing"] },
  { day: "2020-09-30", kind: "rules", title: "$625,000 for a trace", text: "The American tax office hires two companies.", links: [["SAM.gov", "https://sam.gov/opp/5ab94eae1a8d422e88945b64181c6018/view"]], was: ["irs-offers-625k-bounty", "chainalysis-wins-irs-contract"] },
  { day: "2020-10-17", kind: "monero", title: "CLSAG", text: "Signatures become smaller and faster to check.", links: [["getmonero.org", MONERO + "2020/08/18/network-upgrade-october-2020.html"]], was: ["clsag-signatures"] },
  { day: "2021-03-25", kind: "rules", title: "South Korea", text: "Exchanges may no longer handle it.", links: [["Financial Services Commission", "https://fsc.go.kr/eng/pr010101/75563"]] },
  { day: "2021-11-14", kind: "bitcoin", title: "Taproot", text: "Bitcoin’s complicated payments look more like simple ones. Sender, receiver and amount stay open.", links: [["The Block", "https://www.theblock.co/linked/124276/bitcoin-taproot-activated"]] },
  { day: "2022-06-09", kind: "monero", title: "0.6 for good", text: "From now on every block makes 0.6 new coins, without an end.", links: [["Moneropedia", MONERO + "resources/moneropedia/tail-emission.html"]], was: ["tail-emission-begins"] },
  { day: "2022-08-13", kind: "monero", title: "A ring of 16", text: "And view tags, which let a wallet skip 255 of 256 outputs.", links: [["getmonero.org", MONERO + "2022/04/20/network-upgrade-july-2022.html"]], was: ["view-tags-implemented"] },
  { day: "2023-06-29", kind: "rules", title: "MiCA is in force", text: "The European Union has a law for the market in crypto.", links: [["European Parliament", "https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1747059"]], was: ["eu-mica-regulation-passed"] },
  { day: "2023-09-01", kind: "monero", title: "The donations are stolen", text: "2,675.73 XMR vanish. The general fund pays.", links: [["getmonero.org", MONERO + "2023/11/04/ccs-wallet-incident.html"]] },
  { day: "2024-02-20", kind: "rules", title: "Binance", text: "The largest exchange stops trading it. The price recovers within a year.", links: [["Binance", "https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5"]], was: ["binance-delists-monero"] },
  { day: "2024-04-27", kind: "monero", title: "FCMP++ is explained", text: "A payment could hide in the whole chain instead of a ring.", links: [["getmonero.org", MONERO + "2024/04/27/fcmps.html"]], was: ["fcmp-proposal-published"] },
  { day: "2024-10-31", kind: "rules", title: "Kraken in Europe", text: "It drops Monero in the European Economic Area.", links: [["Kraken", "https://support.kraken.com/articles/support-for-monero-xmr-in-europe"]] },
  { day: "2024-11-07", kind: "both", title: "LocalMonero closes", text: "The best known market from person to person is gone. Haveno goes on.", links: [["Decrypt", "https://decrypt.co/229844/monero-exchange-localmonero-is-winding-down-its-operations"]] },
  { day: "2025-09-14", kind: "monero", title: "Eighteen blocks rewritten", text: "One pool has enough computers to replace them.", links: [["The Block", "https://www.theblock.co/news/ecosystems/2025-09-15-monero-shaken-by-block-reorg-reviving-tensions-with-qubic-370628"]] },
  { day: "2025-10-03", kind: "monero", title: "The first test network", text: "FCMP++ runs outside a laboratory for the first time.", links: [["GitHub", "https://github.com/seraphis-migration/monero/releases"]], was: ["fcmp-alpha-stressnet-launches"] },
  { day: "2026-01-01", kind: "rules", title: "DAC8", text: "Companies in the EU collect their customers’ trades for the tax office.", links: [["European Commission", "https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en"]], was: ["eu-dac8-directive-activates"] },
  { day: "2026-01-12", kind: "rules", title: "Dubai’s financial centre", text: "Coins that hide their users are forbidden there.", links: [["Simmons & Simmons", "https://www.simmons-simmons.com/en/publications/cmkpciqym00h8u7k8g0i8q6ao/changes-to-the-difc-crypto-token-regulation-from-12-january-2026"]], was: ["dubai-dfsa-bans-privacy-tokens"] },
  { day: "2026-01-14", kind: "monero", title: "$797.73", text: "The highest price so far.", links: [["CoinGecko", "https://www.coingecko.com/en/coins/monero"]], was: ["xmr-hits-800-ath"] },
  { day: "2026-05-06", kind: "monero", title: "The second test network", text: "The beta of FCMP++ starts.", links: [["GitHub", "https://github.com/seraphis-migration/monero/releases"]], was: ["fcmp-beta-stressnet-launches"] },
  { day: "2026-09-15", kind: "rules", title: "CLARITY fails", text: "The American Senate does not take up the law on the crypto market.", links: [["The Block", "https://www.theblock.co/news/regulation/2026-09-15-this-one-stings-clarity-act-fails-senate-is-cryptos-biggest-regulatory-push-dead-415135"]], was: ["clarity-act-and-genius-act"] },
];
