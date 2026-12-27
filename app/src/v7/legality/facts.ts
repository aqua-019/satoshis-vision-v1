/**
 * What the Legality page says: thirty-one places by five things to do, and eleven doors that closed.
 *
 * On this page a wrong line does harm, because somebody may act on it. So each row says who says so, since
 * when, and on which day we looked. Whoever checks a row again changes its `checked`, and that row's alone:
 * the page works out from the rows until when they hold. A new place or a new rule needs nothing else here
 * than its line; one without a link or a day does not pass verify-legality.
 */

/** What somebody may want to do, in the order of the five letters of a row. */
export const ACTS = ["Keep it", "Trade on an exchange", "Trade in person", "Mine it", "Pay with it"] as const;

/** Lit, half lit, out, or not known. */
export type Answer = "L" | "R" | "U" | "X";
export const ANSWERS: readonly Answer[] = ["L", "R", "U", "X"];

/** Its word, how it is said of many places, its colour, its number in the shader, how high its name stands over the globe, and what it means. */
export const STATUS: Record<Answer, { word: string; many: string; color: string; n: number; high: number; means: string }> = {
  L: { word: "Allowed", many: "allowed", color: "#5BE39A", n: 0, high: 70, means: "We found no rule against it. That is not the same as a rule that allows it." },
  R: { word: "Allowed, but hard", many: "allowed, but hard", color: "#FFC46B", n: 1, high: 40, means: "Not forbidden, but a licence, a report or a bank stands in the way, so few offer it." },
  U: { word: "No clear rule", many: "with no clear rule", color: "#B9B3C9", n: 3, high: 16, means: "The law does not say it clearly, or nobody applies what it says." },
  X: { word: "Forbidden", many: "forbidden", color: "#FF6B7F", n: 2, high: 16, means: "The law or the regulator says no." },
};

/** Who says it, since when or on which day, and where it can be read. A day may be a month or a year. */
export interface Rule { what: string; day: string; url: string }
export interface Row {
  /** Its number on the globe. */
  id: number;
  name: string;
  lon: number;
  lat: number;
  /** One letter for each of ACTS. */
  answers: string;
  words: string;
  rules: readonly Rule[];
  /** The day on which somebody last read the sources. */
  checked: string;
  /** Its name stands on the globe only while it is picked or pointed at, because a neighbour's is in the way. */
  quiet?: true;
}

/** Two rules that hold in all the Emirates, so in the rows of Dubai and of Abu Dhabi alike. */
const EMIRATES_LAW: Rule = { what: "Decree-Law 10 of 2025, Article 30", day: "2025-10-14", url: "https://rulebook.centralbank.ae/en/rulebook/federal-decree-law-no-10-2025-regarding-anti-money-laundering-and-combating-financing" };
const EMIRATES_SHOPS: Rule = { what: "Central bank, what shops may take", day: "2024-08", url: "https://rulebook.centralbank.ae/en/rulebook/article-2-prohibitions-activities-and-promotions" };

export const PLACES: readonly Row[] = [
  { id: 1, name: "United States", lon: -98, lat: 39, answers: "LRLLL", checked: "2026-12-26",
    words: "No ban. Most of the large exchanges don’t list it. Brokers report the sales of 2025 and later to the tax office.",
    rules: [
      { what: "Tax office, Form 1099-DA", day: "2025-01-01", url: "https://www.irs.gov/form1099da" },
    ] },
  { id: 21, name: "New York State", lon: -75, lat: 43, answers: "LRLLL", checked: "2026-12-26", quiet: true,
    words: "A company with a BitLicense can’t add a coin that hides its users on its own. The regulator has to approve each one.",
    rules: [
      { what: "Department of Financial Services", day: "2023-11-15", url: "https://www.dfs.ny.gov/industry_guidance/industry_letters/il20231115_listing_virtual_currencies" },
    ] },
  { id: 2, name: "Canada", lon: -106, lat: 57, answers: "LRLLL", checked: "2026-12-26",
    words: "We found no ban. Exchanges must report each crypto payment of 10,000 dollars or more that they receive, and the authority counts privacy coins among its warning signs.",
    rules: [
      { what: "FINTRAC, large payments", day: "2021-06-01", url: "https://fintrac-canafe.canada.ca/guidance-directives/transaction-operation/lvctr/lvctr-eng" },
      { what: "FINTRAC, warning signs", day: "2020-12-02", url: "https://fintrac-canafe.canada.ca/guidance-directives/transaction-operation/indicators-indicateurs/vc_mltf-eng" },
    ] },
  { id: 3, name: "European Union", lon: 14, lat: 48, answers: "LXLLL", checked: "2026-12-26",
    words: "Trading platforms may not list it since 30 December 2024. From 10 July 2027 no company may hold it for customers. The ban does not reach a wallet that you keep yourself.",
    rules: [
      { what: "Regulation 2023/1114, Article 76", day: "2024-12-30", url: "https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-76-operation-trading-platform-crypto" },
      { what: "Regulation 2024/1624, Article 79", day: "2027-07-10", url: "https://eur-lex.europa.eu/eli/reg/2024/1624/oj" },
    ] },
  { id: 8, name: "Germany", lon: 10, lat: 51, answers: "LXLLL", checked: "2026-12-26", quiet: true,
    words: "The rules of the European Union.",
    rules: [
      { what: "Regulation 2023/1114, Article 76", day: "2024-12-30", url: "https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-76-operation-trading-platform-crypto" },
    ] },
  { id: 4, name: "United Kingdom", lon: -3, lat: 54, answers: "LRLLL", checked: "2026-12-26",
    words: "No ban. Exchanges have to register. Kraken dropped it in November 2021, and we found no registered one that sells it.",
    rules: [
      { what: "FCA, who has to register", day: "2020-01-10", url: "https://www.fca.org.uk/news/news-stories/fca-becomes-aml-and-ctf-supervisor-uk-cryptoasset-activities" },
      { what: "Kraken’s founder on why it dropped Monero", day: "2021-11-26", url: "https://cryptoslate.com/jesse-powell-addresses-reasons-for-kraken-dropping-monero-in-the-u-k/" },
    ] },
  { id: 7, name: "Switzerland", lon: 8, lat: 47, answers: "LLLLL", checked: "2026-12-26", quiet: true,
    words: "Buying it and paying with it need no permission. Whoever trades it as a business falls under the law on money laundering, as with any other coin.",
    rules: [
      { what: "FINMA, fact sheet", day: "2022-05-01", url: "https://www.finma.ch/en/%7E/media/finma/dokumente/dokumentencenter/myfinma/faktenblaetter/faktenblatt-kryptobasierte-vermoegenswerte.pdf" },
    ] },
  { id: 5, name: "Japan", lon: 142, lat: 40, answers: "LXLLL", checked: "2026-12-26",
    words: "Coincheck dropped it in June 2018, under pressure from the regulator. The exchanges’ own association bars coins that can’t be traced.",
    rules: [
      { what: "Business Insider Japan on Coincheck", day: "2018-06-18", url: "https://www.businessinsider.jp/article/167666/" },
      { what: "JVCEA, rule of the association", day: "2018-07-30", url: "https://jvcea.or.jp/cms/wp-content/themes/jvcea/images/pdf/public/public_20230517-01.pdf" },
    ] },
  { id: 6, name: "South Korea", lon: 128, lat: 36, answers: "LXULL", checked: "2026-12-26",
    words: "Exchanges may not handle it since March 2021.",
    rules: [
      { what: "Financial Services Commission, in Korean", day: "2021-03-25", url: "https://www.fsc.go.kr/no010101/75591" },
    ] },
  { id: 9, name: "Australia", lon: 134, lat: -25, answers: "LRLLL", checked: "2026-12-26",
    words: "We found no ban. Exchanges began to drop it in 2020, and the authority lists privacy coins as a warning sign.",
    rules: [
      { what: "AUSTRAC, warning signs", day: "2024-09-30", url: "https://www.austrac.gov.au/business/how-comply-guidance-and-resources/guidance-resources/indicators-suspicious-activity-digital-currency-cryptocurrency-sector" },
      { what: "CoinCodex on CoinSpot dropping it", day: "2020-08-31", url: "https://coincodex.com/article/9325/australian-exchanges-are-delisting-privacy-coins-as-they-succumb-to-regulatory-pressure/" },
    ] },
  { id: 10, name: "Russia", lon: 95, lat: 61, answers: "LRLRX", checked: "2026-12-26",
    words: "Paying with crypto inside the country is forbidden since 2021, and companies that mine have to register. Since 17 November 2026 licensed dealers may sell ordinary buyers only Bitcoin, Ether and USDT. From 1 July 2027 two people may trade only through such a dealer.",
    rules: [
      { what: "Bank of Russia, what may be sold", day: "2026-11-17", url: "https://www.cbr.ru/eng/press/event/?id=32966" },
      { what: "Bank of Russia, trades between two people", day: "2027-07-01", url: "https://www.cbr.ru/Reception/TopicalMessage/Page/11929" },
      { what: "Law 259-FZ, paying", day: "2021-01-01", url: "https://cryptoslate.com/crypto-laws/russia-federal-law-259-fz-digital-financial-assets-currency/" },
      { what: "Mining", day: "2024-11-01", url: "https://interfax.com/newsroom/top-stories/104968/" },
    ] },
  { id: 11, name: "China", lon: 104, lat: 35, answers: "UXXXX", checked: "2026-12-26",
    words: "All business with crypto is forbidden since September 2021, and so is mining. A notice of February 2026 says so again.",
    rules: [
      { what: "Eight authorities, the notice in force", day: "2026-02-06", url: "https://www.pbc.gov.cn/tiaofasi/144941/3581332/2026020619591971323/index.html" },
      { what: "Ten authorities, the one before it", day: "2021-09-24", url: "https://english.www.gov.cn/statecouncil/ministries/202109/24/content_WS614dc30bc6d0df57f98e0c84.html" },
    ] },
  { id: 12, name: "Dubai", lon: 55, lat: 25, answers: "LXXUX", checked: "2026-12-26",
    words: "Forbidden to licensed companies since 2023. Since October 2025 a federal law punishes whoever trades coins that can’t be traced, and shops may only take tokens that the central bank has approved.",
    rules: [
      { what: "Cointelegraph on licensed companies", day: "2023-02-07", url: "https://cointelegraph.com/news/dubai-difc-dfsa-crypto-token-suitability-rule-change" },
      EMIRATES_LAW,
      EMIRATES_SHOPS,
    ] },
  { id: 16, name: "India", lon: 79, lat: 22, answers: "LXLLU", checked: "2026-12-26",
    words: "In January 2026 the financial intelligence unit told exchanges to stop dealing in it.",
    rules: [
      { what: "FIU-IND, guidelines", day: "2026-01-08", url: "https://www.azbpartners.com/wp-content/uploads/2026/01/Client-Update-FIU-Guidelines-2026-AZB-January-14-2026.pdf" },
    ] },
  { id: 14, name: "Singapore", lon: 104, lat: 1, answers: "LRLLL", checked: "2026-12-26",
    words: "Not forbidden. A licensed company has to weigh the risk before it offers a coin that hides its users.",
    rules: [
      { what: "MAS, guidelines to PSN02", day: "2025-06-30", url: "https://www.mas.gov.sg/regulation/guidelines/guidelines-to-notice-psn02-on-aml-and-cft---dpt" },
    ] },
  { id: 17, name: "Indonesia", lon: 118, lat: -2, answers: "LXLLX", checked: "2026-12-26",
    words: "Exchanges may only list coins that can be traced. Paying with crypto is not allowed.",
    rules: [
      { what: "OJK, Regulation 27 of 2024, Article 8", day: "2025-01-10", url: "https://ojk.go.id/id/regulasi/Pages/POJK-27-2024-AKD-AK.aspx" },
      { what: "DFDL on trading and paying", day: "2025-01-10", url: "https://www.dfdl.com/insights/content-hub/articles/crypto-assets-in-indonesia/" },
    ] },
  { id: 18, name: "Turkey", lon: 35, lat: 39, answers: "LXLLX", checked: "2026-12-26",
    words: "Exchanges may not list coins that hide the addresses of their users. Paying with crypto is forbidden since April 2021.",
    rules: [
      { what: "Capital Markets Board, Communiqué III-35/B.2", day: "2025-03-13", url: "https://www.resmigazete.gov.tr/eskiler/2025/03/20250313-6.htm" },
      { what: "CMS on the regulation of the central bank", day: "2021-04-30", url: "https://cms.law/en/tur/legal-updates/Turkey-introduces-its-first-regulation-on-Crypto-Assets" },
    ] },
  { id: 13, name: "Brazil", lon: -53, lat: -10, answers: "LRLLL", checked: "2026-12-26",
    words: "Since 2 February 2026 licensed companies may not offer coins that are made to help crime by hiding who holds them. Monero is not named.",
    rules: [
      { what: "Central bank, Resolution 520, Article 64", day: "2026-02-02", url: "https://www.normasbrasil.com.br/norma/resolucao-520-2025_486181.html" },
    ] },
  { id: 15, name: "Mexico", lon: -102, lat: 24, answers: "LLLLL", checked: "2026-12-26",
    words: "No rule names it. Banks may not offer crypto to their customers, and since 30 November 2026 platforms have to say who sends and who receives.",
    rules: [
      { what: "Holland & Knight on the new rules", day: "2026-11-30", url: "https://www.hklaw.com/en/insights/publications/2026/08/nuevas-reglas-de-caracter-general-de-la-ley-antilavado-en-mexico" },
      { what: "Bank of Mexico, Circular 4/2019", day: "2019-03-08", url: "https://dof.gob.mx/nota_detalle_popup.php?codigo=5552303" },
    ] },
  { id: 19, name: "Argentina", lon: -64, lat: -35, answers: "LLLLL", checked: "2026-12-26",
    words: "Not singled out.",
    rules: [
      { what: "CNV, General Resolution 1058", day: "2025-03-12", url: "https://www.argentina.gob.ar/normativa/nacional/norma-410635/texto" },
    ] },
  { id: 20, name: "South Africa", lon: 25, lat: -29, answers: "LLLLL", checked: "2026-12-26",
    words: "No rule names it. Exchanges need a licence. Drafts of 2026 would put crypto under the limits on moving money abroad, and they are not law yet.",
    rules: [
      { what: "CMS on licences", day: "2022-10-19", url: "https://cms.law/en/int/expert-guides/cms-expert-guide-to-crypto-regulation/south-africa" },
      { what: "Reserve Bank, draft manual", day: "2026-08-03", url: "https://www.resbank.co.za/content/dam/sarb/publications/media-releases/2026/draft-crypto-manual.pdf" },
    ] },
  { id: 31, name: "Abu Dhabi", lon: 53, lat: 23, answers: "LXXUX", checked: "2026-12-26", quiet: true,
    words: "Companies in the financial centre may not use coins that hide their users. Since October 2025 a federal law punishes whoever trades coins that can’t be traced, and shops may only take tokens that the central bank has approved.",
    rules: [
      { what: "ADGM, the regulator’s rules", day: "2025-06-10", url: "https://www.adgm.com/media/announcements/adgm-fsra-implements-amendments-to-its-digital-asset-regulatory-framework" },
      EMIRATES_LAW,
      EMIRATES_SHOPS,
    ] },
  { id: 23, name: "Philippines", lon: 122, lat: 13, answers: "LXLLL", checked: "2026-12-26",
    words: "Licensed exchanges may not list it. The central bank said so in June 2026.",
    rules: [
      { what: "Decrypt on Memorandum M-2026-023", day: "2026-06", url: "https://decrypt.co/371124/philippines-issues-stricter-crypto-listing-rules-bans-privacy-coins" },
    ] },
  { id: 22, name: "Thailand", lon: 101, lat: 15, answers: "LXLLR", checked: "2026-12-26",
    words: "Since April 2022 licensed companies may not offer coins that hide their users, and may not help to pay with crypto.",
    rules: [
      { what: "Tilleke & Gibbins on both rules", day: "2022-04-01", url: "https://www.tilleke.com/insights/thailands-sec-updates-regulatory-framework-for-digital-asset-business-operators/" },
    ] },
  { id: 27, name: "Kazakhstan", lon: 67, lat: 48, answers: "LXURX", checked: "2026-12-26",
    words: "Only the coins on the central bank’s list may be traded, and Monero is not on it. Mining needs a licence.",
    rules: [
      { what: "National Bank, the list of coins", day: "2026-04-30", url: "https://nationalbank.kz/en/page/authorized-unsecured-assets-list" },
      { what: "Futura on licences", day: "2026-05-01", url: "https://www.futura.law/services/crypto-license-kazakhstan" },
      { what: "Law 193-VII, mining and paying", day: "2023-04-01", url: "https://cryptoslate.com/crypto-laws/kazakhstan-law-digital-assets-193-vii-lrk/" },
    ] },
  { id: 24, name: "Hong Kong", lon: 114, lat: 22, answers: "LRLLL", checked: "2026-12-26", quiet: true,
    words: "We found no ban. Platforms need a licence, and have to weigh the risk of coins that hide their users.",
    rules: [
      { what: "SFC, guideline, 12.1.8 and 12.2.2", day: "2023-06-01", url: "https://www.sfc.hk/-/media/EN/assets/components/codes/files-current/web/guidelines/guideline-on-anti-money-laundering-and-counter-financing-of-terrorism-for-licensed-corporations/AML-Guideline-for-LCs-and-SFC-licensed-VASPs_Eng_1-Jun-2023.pdf" },
    ] },
  { id: 25, name: "Taiwan", lon: 121, lat: 24, answers: "LRLLL", checked: "2026-12-26", quiet: true,
    words: "We found no ban. By the law of June 2026 exchanges will need a licence. A draft adds a list of approved coins.",
    rules: [
      { what: "Focus Taiwan on the law", day: "2026-06-30", url: "https://focustaiwan.tw/business/202606300016" },
      { what: "CryptoCity on the draft", day: "2026-11-06", url: "https://www.cryptocity.tw/news/taiwan-fsc-eight-crypto-regulations-vasp-stablecoin-lending" },
    ] },
  { id: 26, name: "Vietnam", lon: 107, lat: 16, answers: "LRRUX", checked: "2026-12-26", quiet: true,
    words: "Owning crypto is recognised since January 2026, paying with it is forbidden. Six months after the first exchange has its licence, trading anywhere else is punished.",
    rules: [
      { what: "Allen & Gledhill on the law", day: "2026-01-01", url: "https://www.allenandgledhill.com/publication/articles/31333/establishes-digital-technology-framework-and-launches-crypto-asset-market-pilot-program" },
      { what: "Watson Farley & Williams on the pilot", day: "2025-09-09", url: "https://www.wfw.com/articles/landmark-legislation-regulates-digital-assets-in-vietnam/" },
    ] },
  { id: 28, name: "Nigeria", lon: 8, lat: 9, answers: "LRLLL", checked: "2026-12-26",
    words: "Only approved exchanges may trade. A draft of August 2026 would forbid issuing coins that hide their users.",
    rules: [
      { what: "SEC, draft rules", day: "2026-08-20", url: "https://sec.gov.ng/documents/1503/Proposed_Rules_on_Digital_and_Virtual_Asset_Operations_Custody_and_Markets.pdf" },
      { what: "SEC, who may trade", day: "2026-12-10", url: "https://sec.gov.ng/for-investors/keep-track-of-circulars/sec-nigeria-grants-approvals-to-digital-asset-exchanges-and-other-virtual-asset-service-providers/" },
    ] },
  { id: 30, name: "Ukraine", lon: 32, lat: 49, answers: "LULLU", checked: "2026-12-26",
    words: "A law on crypto was passed on 25 November 2026. It takes effect on 1 July 2027.",
    rules: [
      { what: "Interfax-Ukraine on the law", day: "2026-11-25", url: "https://en.interfax.com.ua/news/economic/1242107.html" },
    ] },
  { id: 29, name: "Algeria", lon: 3, lat: 28, answers: "XXXXX", checked: "2026-12-26",
    words: "Everything is forbidden by a law of July 2025, owning it too.",
    rules: [
      { what: "Bitcoin.com on Law 25-10", day: "2025-07-24", url: "https://news.bitcoin.com/algeria-enacts-sweeping-ban-on-crypto-use-exchange-and-mining" },
    ] },
];

/** What the globe shows before anybody asks: exchanges, and Europe a little to the right of the middle. */
export const AT_FIRST = { act: 1, sel: 3, lon: 20, lat: 38 };

/** The doors that closed, and the one that will. */
export const DOORS: readonly { day: string; who: string; what: string; by: string; url: string; ahead?: true }[] = [
  { day: "2018-06-18", who: "Japan", what: "Coincheck drops it, under pressure from the regulator", by: "Business Insider Japan", url: "https://www.businessinsider.jp/article/167666/" },
  { day: "2021-03-25", who: "South Korea", what: "Exchanges may no longer handle it", by: "Financial Services Commission, in Korean", url: "https://www.fsc.go.kr/no010101/75591" },
  { day: "2021-11-26", who: "Kraken", what: "Drops it in the United Kingdom", by: "CryptoSlate", url: "https://cryptoslate.com/jesse-powell-addresses-reasons-for-kraken-dropping-monero-in-the-u-k/" },
  { day: "2022-04-01", who: "Thailand", what: "Licensed companies may not offer it", by: "Tilleke & Gibbins", url: "https://www.tilleke.com/insights/thailands-sec-updates-regulatory-framework-for-digital-asset-business-operators/" },
  { day: "2024-01-05", who: "OKX", what: "Everywhere", by: "Cointelegraph", url: "https://cointelegraph.com/news/monero-drops-multi-month-lows-binance-delisting" },
  { day: "2024-02-20", who: "Binance", what: "Everywhere", by: "Binance", url: "https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5" },
  { day: "2024-10-31", who: "Kraken", what: "Drops it in the European Economic Area", by: "Kraken", url: "https://support.kraken.com/articles/support-for-monero-xmr-in-europe" },
  { day: "2024-11-07", who: "LocalMonero", what: "The market for trades from person to person goes offline", by: "Decrypt", url: "https://decrypt.co/229844/monero-exchange-localmonero-is-winding-down-its-operations" },
  { day: "2024-12-30", who: "European Union", what: "Trading platforms may not list it", by: "ESMA", url: "https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-76-operation-trading-platform-crypto" },
  { day: "2026-06", who: "Philippines", what: "Licensed exchanges may not list it", by: "Decrypt", url: "https://decrypt.co/371124/philippines-issues-stricter-crypto-listing-rules-bans-privacy-coins" },
  { day: "2027-07-10", who: "European Union", what: "No company may hold it for customers", by: "Regulation 2024/1624", url: "https://eur-lex.europa.eu/eli/reg/2024/1624/oj", ahead: true },
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2026-06-30" as 30 June 2026, "2026-06" as June 2026, "2026" as 2026. */
export const day = (iso: string): string => { const [y, m, d] = iso.split("-"); return [d && Number(d), m && MONTHS[Number(m) - 1], y].filter(Boolean).join(" "); };

/** Until when the rows hold: the day on which all were read, or the first and the last of several. */
const looked = PLACES.map((p) => p.checked).sort(), first = looked[0], last = looked[looked.length - 1];
export const CHECKED = first === last ? `on ${day(first)}` : `between ${day(first)} and ${day(last)}`;

/** What a row says to one thing to do, and how many places answer so. */
export const answer = (row: Row, act: number): Answer => row.answers[act] as Answer;
export const count = (act: number, a: Answer): number => PLACES.filter((p) => answer(p, act) === a).length;

/** A place on a globe of size 1. */
export const sphere = (lon: number, lat: number): [number, number, number] => {
  const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180;
  return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
};
