# Sheets: what each page needs when it is built

Checked on 26 Dec 2026. "Was wrong" means the text of the site before V7. A fact without a source named here needs one before it ships. FCMP++ has "no date set", and that comes from the facts file, as does everything else about the upgrade.

## Names and addresses

| Mockup id | Name | Address | Group |
|---|---|---|---|
| (own mockup) | Mempool | `/live/mempool` | Live |
| `network` | Network | `/live/network` | Live |
| `markets` | Markets | `/live/markets` | Live |
| `overview` | Overview | `/monero` | Learn |
| `origin` | Origin | `/monero/origin` | Learn |
| `tech` | Tech | `/monero/tech` | Learn |
| `legality` | Legality | `/monero/legality` | Learn |
| `bitcoin` | Bitcoin | `/monero/comparison` | Learn |
| `attacks` | Attacks | `/monero/attacks` | Learn |
| `thesis7` | Demand | `/monero/thesis` | Learn |
| `thesis` | Market | `/live/markets/thesis` | Learn |
| `bottom` | Bottom line | `/monero/bottomline` | Learn |
| `journey` | Journey | `/learn` | Explore |
| `timeline` | Timeline | `/learn/timeline` | Explore |
| `quotes` | Quotes | `/learn/quotes` | Explore |
| `simulators` | Simulators | `/learn/simulators` | Explore |
| `sim` | (each simulator) | `/learn/sim?p=<id>` | Explore |
| (own mockup) | The upgrade | `/future` | Updates |
| (own mockup) | The tree | `/future/tree` | Updates |
| `protocols` | Protocols | `/future/protocol` | Updates |
| `fcmp`, `jamtis`, `seraphis`, `carrot`, `cuprate` | FCMP++, Jamtis, Seraphis, Carrot, Cuprate | `/future/protocol?p=<id>` | Updates |
| `node`, `mine`, `superstress`, `peers` | Node, Mine, Superstress, Peers | `/operate/<id>` | Take part |
| `sources` | Sources | `/about/sources` | About |
| `mission` | Mission | `/about/site` | About |
| `terms` | Terms | `/about/terms` | About |
| `gap` | (404) | `404.html` | none |

## Live

- **Network.** Live: blocks, waits, fees, hashrate, public nodes, the shares of the pools with their marks (proven, claimed, not known).
- **Markets.** Live: price, volume, value, rank, venues, ranges of 7, 30, 90 and 365 days. Was wrong: Bisq trades XMR against BTC, not against ordinary money. The free plan of CoinGecko gives 365 days, so the long line needs a stored history: the checked points since 2014, then one more a day.

## Learn

- **Overview.** Live: supply, the emission of the year. Tail emission began in June 2022, near block 2,641,623. Was wrong: "May 2022 (block 1,978,433)", which is the RandomX block of 30 Nov 2019.
- **Origin.** CryptoNote v1 is dated 12 Dec 2012, v2.0 17 Oct 2013. The first core team: tacotime, eizh, smooth, fluffypony, othe, davidlatapie, NoodleDoodle. Was wrong: BinaryFate as one of them and as a cryptographer. "Sample funded proposals" and "25,000 XMR across 150 proposals" have no source and are out.
- **Tech.** The payment is real: `08cef678…`, block 3,836,454, 1,533 bytes: 682 for who, 720 for how much, 110 for whom, 21 in the open. Block time went from one minute to two on 22 Mar 2016.
- **Legality.** Every row needs a primary source, linked in the row. EU: Regulation 2023/1114, Art. 76(3), for trading platforms, since 30 Dec 2024, and Regulation 2024/1624, Art. 79, from 10 Jul 2027. India: guidelines of FIU-IND, 8 Jan 2026. Dubai: VARA since Feb 2023, DFSA since 12 Jan 2026. Russia: paying with crypto forbidden since 1 Jan 2021. China: keeping it is not clearly forbidden. Kraken UK 26 Nov 2021. Binance 20 Feb 2024. Kraken in the EEA 31 Oct 2024. LocalMonero closed 7 Nov 2024. Australia: Coinbase never listed it.
- **Bitcoin.** Taproot: 14 Nov 2021.
- **Attacks.** Bounties of Europol, the UK's NCA, the IRS in 2022 and the FBI have no source and are out, as are "DDoS 2019" and "Supply-chain attempts 2022". The IRS contracts of Sep 2020, 625,000 dollars, stay.
- **Demand.** CLARITY is no law: the Senate's vote to take it up failed 49 to 50 on 15 Sep 2026. GENIUS was signed on 18 Jul 2025 and takes effect in Jan 2027. The 73 delistings of 2025 are "some reports", cited by TRM Labs.
- **Market.** From CoinGecko's daily values: 542.33 on 9 Jan 2018, 38.62 on 15 Dec 2018, 456.46 on 8 May 2021, 104.21 on 19 Jun 2022, high 797.73 on 14 Jan 2026, 293.36 on 6 Feb 2026, 650.19 on 22 Oct 2026, 241.47 on 5 Dec 2026. The year 2025 was +124%, not +195%. Was wrong: "487 dollars in Mar 2025", which was 217.91.
- **Bottom line.** 1, 16, 256, 4,096 and 65,536: rings of 16, four steps back.

## Explore

- **Journey.** Ten stones with dates as in the mockup.
- **Timeline.** Fifty events, `src/learn/20-events.js`. More than a dozen dates changed against the site. Each needs its link.
- **Quotes.** Every line was compared with the archive of the Nakamoto Institute. Out: "If we have to hide transaction amounts", "For privacy, it's best to use new addresses", "The possibility of a pseudo-anonymous currency". The wording and the dates in `src/learn/30-quotes.js` are the archive's. 581 messages until 13 Dec 2010, and one line of the old account in March 2014.
- **Simulators.** Seraphis is the design that FCMP++ grew out of. It is not planned any more.
- **Time tide.** The ages come from the wallet's own curve: gamma over the logarithm of the age in seconds, shape 19.28, rate 1.61.

## Updates

- **All six protocol pages.** Every figure and date comes from `protocols` in the facts file. None is typed into the code.

## Take part

- **Node.** Live: the size of the chain (`database_size`). Pruned: about 95 GB (Monero's README, June 2026). The image `ghcr.io/sethforprivacy/simple-monerod` is a community image. Publish 18089 to 127.0.0.1 only. Tor listens on 9050, i2pd on 4447, both locally. With `tx-proxy` only your own payments go over Tor or I2P, and blocks still come over the open network. Without a source, to be checked or cut: 4 and 8 GB of memory, about 5 GB a day, 8 to 24 hours, 12 minutes.
- **Mine.** XMRig's option can only raise its donation, and turning it off takes a change in the source. For P2Pool leave out `--no-zmq`. The expected time comes from RandomX's own table of processors.
- **Superstress.** Versions on 26 Dec 2026: Superbrain 1.6.1, SuperPay 1.3.1, MoneroSpace 1.0.15, Superstress 1.8.7, SuperAtomic 0.5.3, Umbrel's Monero Node 0.18.5.5. MoneroSpace needs only Monero, by its manifest. On the test network an input of the old curves takes 7.6 kB and 37 ms.
- **Peers.** Nine projects, each with its link.

## About

- **Sources.** The day of fetching counts the jobs in `vercel.json`: 1,440 + 288 + 144 + 96 + 24 + 24 = 2,016. The answer times are measured when the page is open.
- **Mission.** 27 pages, 624 requests to the site, none to anyone else: counted on the V7 build of #282.
- **Terms.** The full clauses stay word for word. The plain sentences in front of them are new.

## Facts that irishupdates does not have yet

The newest Monero version and its date, the size of the chain full and pruned with the month of the source, the versions of the six Umbrel apps, the lowest P2Pool version. They need an entry there and a rule in the server first.
