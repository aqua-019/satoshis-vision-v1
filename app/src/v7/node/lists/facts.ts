/**
 * What stands fixed on the Node page: each fact with its day and its source. The day is that of the
 * event, or the one on which the source was read. The page links all of them, and verify-p-node counts.
 */
import { NOTES } from "../chain.ts";

export interface Fact {
  /** What the page says. */
  says: string;
  day: string;
  link: string;
  /** Whose words they are. */
  of: string;
}

const READ = "2026-12-26";
const UPGRADES = "https://github.com/monero-project/monero#scheduled-softwarenetwork-upgrades";
const UMBREL = "https://github.com/getumbrel/umbrel-apps/blob/master/monero/umbrel-app.yml";

export const FACTS = {
  years: { says: "how many blocks each year has", day: READ, link: "/live/mempool?block=3577876", of: "The first block of 2026" },
  twoMinutes: { says: NOTES[2016], day: "2016-03-22", link: UPGRADES, of: "Monero’s upgrades" },
  randomx: { says: NOTES[2019], day: "2019-11-30", link: UPGRADES, of: "Monero’s upgrades" },
  ring16: { says: NOTES[2022], day: "2022-08-13", link: UPGRADES, of: "Monero’s upgrades" },
  image: { says: "kept by Seth For Privacy, built from Monero’s source, not official", day: READ, link: "https://github.com/sethforprivacy/simple-monerod-docker", of: "Image and its notes" },
  key: { says: "81AC 591F E9C4 B65C 5806 AFC3 F0AF 4D46 2A0B DF92", day: READ, link: "https://www.getmonero.org/resources/user-guides/verification-allos-advanced.html", of: "How to check a download" },
  signer: { says: "8777 AB8F 778E E894 87A2 F8E7 F4AC A018 3641 E010", day: READ, link: "https://github.com/monero-project/monero/tree/master/utils/gpg_keys", of: "Monero’s list of keys" },
  umbrel: { says: "Monero Node, by deverickapollo", day: READ, link: "https://github.com/deverickapollo/umbrel-monero", of: "The app" },
  umbrelSpace: { says: "about 300 GB", day: READ, link: UMBREL, of: "What it says of itself" },
  power: { says: "a setting for the power of an external drive", day: READ, link: "https://github.com/monero-project/monero#on-the-raspberry-pi", of: "Notes for the Pi" },
  jobs: { says: "about 2 GB of memory", day: READ, link: "https://github.com/monero-project/monero#compiling-monero-from-source", of: "Build notes" },
  pruned: { says: "how much a full and a pruned chain take", day: READ, link: "https://github.com/monero-project/monero#pruning", of: "Monero’s own notes" },
  memory: { says: "2 GB at least, 4 GB is better", day: READ, link: "https://guides.monero.com/docs/tutorials/monero-node", of: "Monero’s guide" },
  traffic: { says: "100 GB a month at least, on a line of 10 Mbps or more", day: "2026-12-27", link: "https://guides.monero.com/docs/tutorials/monero-node", of: "Monero’s guide" },
  firstSync: { says: "up to several days", day: READ, link: UMBREL, of: "Umbrel’s Monero app" },
  networks: { says: "only your own transactions go over Tor or I2P", day: READ, link: "https://github.com/monero-project/monero/blob/master/docs/ANONYMITY_NETWORKS.md", of: "Monero’s notes on Tor and I2P" },
} satisfies Record<string, Fact>;
