/**
 * What stands fixed on this page: the walk along the wall, and the sections below it. The prices are
 * CoinGecko's daily values, and all of it was read on 26 December 2026. Each has its source and its day
 * or year: `iso` for a machine, and for a reader in the words, where {braces} mark it, or as `on`.
 */
export type Source = [who: string, href: string];

export interface Step { /** the button that leads to it */ go: string; when: string; iso?: string; title: [string, string]; text: string; src: Source[] }

export const COINGECKO: Source = ["CoinGecko", "https://www.coingecko.com/en/coins/monero/historical_data"];

/** Seven steps, and the four lows at the end of the wall. */
export const STEPS: Step[] = [
  {
    go: "2014", when: "April 2014", iso: "2014-04", title: ["It starts", "with nothing sold"],
    text: "No early sale and no coins set aside. The first price that CoinGecko keeps is $2.47. Eight months later one coin costs 22 cents. It has never been cheaper.",
    src: [["getmonero.org", "https://www.getmonero.org/resources/about/"], COINGECKO],
  },
  {
    go: "2018", when: "January 2018", iso: "2018-01", title: ["The first", "blaze"],
    text: "RingCT hides the amounts, the whole market runs hot, and one coin reaches $542 on 9 January.", src: [COINGECKO],
  },
  {
    go: "2020", when: "March 2020", iso: "2020-03", title: ["Down", "to $33"],
    text: "Two years and two months later 94% of that is gone. The network never stops: a block about every two minutes, all the way down.", src: [COINGECKO],
  },
  {
    go: "2021", when: "May 2021", iso: "2021-05", title: ["Back", "to $456"],
    text: "A second blaze. The crowd leaves again, and by June 2022 the price is $104.", src: [COINGECKO],
  },
  {
    go: "2024", when: "February 2024", iso: "2024-02", title: ["The largest", "exchange leaves"],
    text: "On 6 February Binance says that it will stop trading Monero. A day later one coin costs $104.71. Within a year the price has doubled.",
    src: [["Binance", "https://www.binance.com/en/support/articles/f73b083ba6834771b07dbe5319917ae5"], COINGECKO],
  },
  {
    go: "2026", when: "January 2026", iso: "2026-01", title: ["The highest", "it has been"],
    text: "It gains 124% in 2025 and reaches $797.73 on 14 January. Three weeks later it is $293.", src: [COINGECKO],
  },
  // the feed's: live.ts has the words
  { go: "Now", when: "—", title: ["And", "this month"], text: "No answer from CoinGecko yet.", src: [COINGECKO] },
  { go: "Lows", when: "Four lows, 2015 to 2026", title: ["Each one", "higher"], text: "22 cents, $33, $104, $241. A line through all four goes up.", src: [COINGECKO] },
];

const TRM = "https://www.trmlabs.com/resources/blog/monero-in-2025-persistent-use-and-emerging-network-layer-insights";

export interface Fact { big: string; text: string; iso: string; on?: string; src: Source[] }

/** `of`: so many grains, and so many of them lit. */
export const WHY: (Fact & { of?: [all: number, lit: number] })[] = [
  { big: "48%", text: "of the darknet markets that opened in 2025 take nothing but Monero. The people with the most to lose chose first.", of: [100, 48], iso: "2026-02", on: "Feb 2026", src: [["TRM Labs", TRM]] },
  {
    big: "79%", text: "of 104 central banks asked in {2025} are working on digital money of their own. More and more of it is meant for banks among themselves.", of: [104, 82], iso: "2025",
    src: [["BIS survey", "https://www.bis.org/publications/cpmi-brief-14-setting-foundation-results-2025-bis-survey-tokenisation-retail-central-bank-digital.pdf"]],
  },
  {
    big: "43%", text: "of the answers to the European Central Bank put privacy first when it asked what a digital euro needs.", of: [100, 43], iso: "2021-04-14", on: "14 Apr 2021",
    src: [["ECB", "https://www.ecb.europa.eu/press/pr/date/2021/html/ecb.pr210414~ca3013c852.en.html"]],
  },
  {
    big: "{1 Jan 2026}", text: "Since this day companies in the EU collect their customers’ trades for the tax office. In the United States brokers send them on a form.", iso: "2026-01-01",
    src: [["DAC8", "https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en"], ["Form 1099-DA", "https://www.irs.gov/form1099da"]],
  },
  {
    big: "49 to 50", text: "The Senate would not take up the American market law, CLARITY, on {15 September 2026}. The rules there stay open.", of: [99, 49], iso: "2026-09-15",
    src: [["The Block", "https://www.theblock.co/news/regulation/2026-09-15-this-one-stings-clarity-act-fails-senate-is-cryptos-biggest-regulatory-push-dead-415135"]],
  },
];

/** What speaks against it. The fourth is no fact with a day: how mathematics ages, and where the plan against it stands. */
export const AGAINST: Fact[] = [
  { big: "Fewer doors", text: "Every exchange that leaves makes it harder to buy and easier to move the price. 73 left in {2025}, by reports that TRM Labs cites.", iso: "2025", src: [["TRM Labs", TRM]] },
  { big: "Rules can tighten", text: "From {10 July 2027} companies in the EU may not offer accounts for coins that hide their users. Others may follow.", iso: "2027-07-10", src: [["EU regulation 2024/1624, Article 79", "https://eur-lex.europa.eu/eli/reg/2024/1624/oj"]] },
  { big: "Deep falls", text: "From each summit up to {2026} it lost 63% or more. In January of that year it took three weeks.", iso: "2026", src: [["CoinGecko", "https://www.coingecko.com/en/coins/monero/historical_data"]] },
];
