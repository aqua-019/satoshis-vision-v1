/**
 * What stands fixed on the Mine page: each fact with its day and its source. The day is that of the
 * event, or the one on which the source was read. The page links all of them, and verify-mine counts.
 */
import type { Fact } from "../../node/lists/facts.ts";

const READ = "2026-12-26";
const RANDOMX = { link: "https://github.com/tevador/RandomX#readme", of: "RandomX’s own notes" };
const WAYS = { link: "https://github.com/SChernykh/p2pool#pool-mining-vs-solo-mining-vs-p2pool-mining", of: "P2Pool’s comparison" };
const STEPS = { link: "https://github.com/SChernykh/p2pool#mining-on-gnulinux", of: "P2Pool’s own steps" };

export const FACTS = {
  memory: { says: "2,080 MiB", day: READ, ...RANDOMX },
  light: { says: "256 MiB", day: READ, ...RANDOMX },
  cache: { says: "2 MiB", day: READ, ...RANDOMX },
  speeds: { says: "how fast four processors are", day: READ, link: "https://github.com/tevador/RandomX#cpu-performance", of: "RandomX’s own table" },
  pool: { says: "0 to 3%, from 0.001 to 0.01 XMR", day: READ, ...WAYS },
  alone: { says: "no fee, from 0.6 XMR", day: READ, ...WAYS },
  p2pool: { says: "no fee, from about 0.00027 XMR", day: READ, ...WAYS },
  sixHours: { says: "shares go unpaid if P2Pool needs more than six hours for a block", day: READ, ...WAYS },
  sync: { says: "several days", day: READ, link: "https://github.com/getumbrel/umbrel-apps/blob/master/monero/umbrel-app.yml", of: "Umbrel’s Monero app" },
  tips: { says: "a new wallet, and a user account with few rights", day: READ, link: "https://github.com/SChernykh/p2pool#general-considerations", of: "Its authors’ advice" },
  firstSync: { says: "no more than ten minutes", day: READ, ...STEPS },
  upload: { says: "10 Mbit", day: READ, ...STEPS },
  mac: { says: "macos-aarch64 for an Apple chip, macos-x64 for an Intel one", day: "2026-12-27", link: "https://github.com/SChernykh/p2pool/releases/latest", of: "P2Pool" },
  termux: { says: "from F-Droid or its own GitHub page, not from Google Play", day: READ, link: "https://github.com/termux/termux-app#installation", of: "Termux’s own notes" },
  key: { says: "9AC4 CEA8 E66E 35A5 C7CD DC1B 446A 5363 8BE9 4409", day: READ, link: "https://github.com/xmrig/xmrig/blob/master/doc/gpg_keys/xmrig.asc", of: "XMRig’s key" },
  superbrain: { says: "P2Pool and XMRig in one app", day: READ, link: "/operate/superstress", of: "Superbrain" },
  tail: { says: "0.6 XMR", day: READ, link: "https://www.getmonero.org/resources/moneropedia/tail-emission.html", of: "Tail emission" },
  since: { says: "30 November 2019", day: "2019-11-30", link: "https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades", of: "Monero’s upgrades" },
  reviews: { says: "four outside reviews", day: "2019-08", link: "https://github.com/tevador/RandomX#audits", of: "The four reviews" },
  donation: { says: "1%", day: READ, link: "https://github.com/xmrig/xmrig#donations", of: "XMRig’s notes" },
} satisfies Record<string, Fact>;
