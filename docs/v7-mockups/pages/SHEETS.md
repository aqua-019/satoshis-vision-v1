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
| `sim` and the 20 of `src/sims/` | (each simulator) | `/learn/sim?p=<id>` | Explore |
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

## The 21 simulators

The name in the mockup, the `p` of its address, and what L2 checked on 26 Dec 2026. Each one says MODEL, but for Skyline, which shows the last 240 blocks. Each draws its chances with a fixed seed, so the numbers named here come out again.

| Mockup id | `p` | Name | Explains |
|---|---|---|---|
| `sim` | `decoy` | Time tide | Decoy selection |
| `dandelion` | `dandelion` | Botanical bloom | Dandelion++ |
| `viewtags` | `viewtags` | Lighthouse in fog | View tags |
| `ringct` | `ringct` | Assembly line | RingCT |
| `stealth` | `stealth` | Two-key chamber | One-time address |
| `fcmpsim` | `fcmp` | Murmuration | FCMP++ |
| `bloodhound` | `bloodhound` | Bloodhound | Privacy attacks |
| `balance` | `balance` | Balance | Hidden amounts |
| `seraphissim` | `seraphis` | The new engine | Seraphis |
| `jamtissim` | `jamtis` | Address loom | Jamtis |
| `carrotsim` | `carrot` | The keyhole | Carrot |
| `cupratesim` | `cuprate` | Twin engines | Cuprate |
| `stressnet` | `stressnet` | Wind tunnel | Stress network |
| `metronome` | `metronome` | Metronome | Block time |
| `thermostat` | `thermostat` | Thermostat | Difficulty |
| `lighthouse` | `lighthouse` | Lighthouse | Hashrate |
| `skyline` | `skyline` | Skyline | Pools |
| `ospead` | `ospead` | Camouflage tailor | OSPEAD |
| `hearth` | `hearth` | Eternal hearth | Tail emission |
| `silo` | `silo` | Grain silo | New coins |
| `auction` | `auction` | Auction | Fees |

- **Botanical bloom.** The sender always passes his own payment on. Each computer after him tells everybody in 20 of 100 cases. The alarm goes off after 39 seconds on average. 231 against 97 of 1,000.
- **Lighthouse in fog.** One byte, so one in 256 fits by chance. A wallet needs 30 to 40% less time. 8 of 2,048.
- **Assembly line.** The payment of block 3,836,454: 80 + 74 + 110 + 640 + 608 + 21 = 1,533 bytes.
- **Two-key chamber.** Toy numbers, real sums: both sides find the same secret.
- **Murmuration.** Its figures come from the daily facts, `more than 150 million` too.
- **Bloodhound.** The smallest rings: 3 since 22 Mar 2016, 5 since 16 Sep 2017, 7 since 6 Apr 2018, 11 since 18 Oct 2018, 16 since 13 Aug 2022. Their cubes: 27, 125, 343, 1,331, 4,096.
- **Balance.** Toy numbers, real sums. An amount lies between 0 and 2 to the power of 64 of the smallest unit, 18,446,744 XMR.
- **The new engine, Address loom, The keyhole.** Names, lengths, levels, states and figures come from the daily facts. CLSAG has been in use since 17 Oct 2020.
- **Twin engines.** 4 Sep 2014, block 202,612, 514 entries of which two were left out.
- **Wind tunnel.** 300 kB free, twice the median of the last 100 blocks at most, a loss of (B / M - 1) squared of the reward, and the four fees.
- **Metronome.** Gaps are drawn as they fall: on average 39 in 100 are under a minute, 14 over four minutes, five a day over ten. Ten blocks take 11 to 31 minutes in nine of ten cases.
- **Thermostat.** The last 720 blocks without the newest 15, without the 60 earliest and the 60 latest times. Half the miners leave: back at two minutes after about 31 hours. Twice as many: 15 hours. Ten times: 6 hours.
- **Lighthouse.** Hashrate 6.77 GH/s that day. 338 of 1,000 at 10 kH/s.
- **Skyline.** Real: who found the last 240 blocks, proven, claimed or not known.
- **Camouflage tailor.** Today's cut is the wallet's rule, the new one is OSPEAD's log-GB2 (4.462, 20.62, 0.5553, 7.957). Measured: the best guess is right in 23.5 of 100 rings since August 2022, and it would be in 7.6 with the new cut.
- **Eternal hearth.** 0.6 XMR a block since 9 Jun 2022, 157,788 a year. The fees of the last 720 blocks came to 0.0088 XMR a block.
- **Grain silo.** Bitcoin: 19,687,500 at the halving on 20 Apr 2024, 450 a day since then, half as much from the spring of 2028. How many coins are lost nobody knows: that is the reader's guess.
- **Auction.** 20, 80, 320 and 4,000 nanonero a byte. A miner takes the highest fee first, and of two equal ones the older. The payments of the last 240 blocks: 66, 14, 19 and 1 of 100 at the four fees, 2,327 bytes on average.
