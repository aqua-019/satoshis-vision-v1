/**
 * The nine projects in our words, with where each can be found and what its picture is.
 * What somebody else does can change. So one link of each has the day on which the words were read there, and the page
 * shows the two together. The ninth is ours, and there is nothing of it to read yet.
 * No planet has a number in its words: how many shops or services there are changes every week.
 */
import cakewallet from "./img/peer-cakewallet.webp";
import kathie from "./img/peer-kathie.webp";
import kycrip from "./img/peer-kycrip.webp";
import monerica from "./img/peer-monerica.webp";
import privacygateway from "./img/peer-privacygateway.webp";
import superbrain from "./img/peer-superbrain.webp";
import xmrclub from "./img/peer-xmrclub.webp";
import xmrhub from "./img/peer-xmrhub.webp";
import type { PeerId } from "./sky";

export interface Project {
  readonly name: string;
  readonly kind: string;
  readonly head: string;
  readonly text: string;
  /** What a link says, where it leads, and the day if the words were read there. The first is the project's own address. */
  readonly links: readonly (readonly [says: string, href: string, read?: string])[];
  /** What its galaxy looks like, and why. */
  readonly shape: string;
  /** Its planets: pages and things of the project, in the order in which they stand round it. What each is for, and where it is. */
  readonly planets: readonly (readonly [name: string, is: string, href: string])[];
  /** What a planet of it is, where it is not a page of the project's own site. */
  readonly unit?: string;
  /** `is` stands on the picture, and before the day if it is a capture. */
  readonly picture?: { readonly src: string; readonly w: number; readonly h: number; readonly alt: string; readonly is: string; readonly on?: string };
}

const SUPERSTRESS = "/operate/superstress";
const capture = (src: string, alt: string, on = "2026-08-18") => ({ src, w: 1000, h: 625, alt, is: "Captured", on });

/** The day on which every planet's address was opened and its words were read there. */
export const PLANETS_READ = "2026-12-28";

export const PROJECTS: Record<PeerId, Project> = {
  xmrhub: {
    name: "XMRHUB", kind: "Directory and swap", head: "The ecosystem, in one directory.",
    text: "A directory of wallets, nodes, explorers, merchants and swap rails, with a swap page that works when you are in a hurry.",
    links: [["xmrhub.io", "https://xmrhub.io/", "2026-12-26"], ["@XMRHub_org on X", "https://x.com/XMRHub_org"]],
    picture: capture(xmrhub, "The XMR Hub home page: “The home of the world’s next global currency”, with buttons to buy XMR, to swap and to browse the directory, beside a chart of XMR in dollars.", "2026-12-26"),
    shape: "Two arms: a directory and a swap.",
    planets: [
      ["Directory", "Wallets, nodes, shops and services, by kind.", "https://xmrhub.io/directory"],
      ["Swap", "Crypto to Monero, without an account.", "https://xmrhub.io/swap"],
      ["Market", "Goods for XMR, with escrow or direct.", "https://xmrhub.io/shop"],
      ["Jobs", "Find work or hire, paid in XMR.", "https://xmrhub.io/jobs"],
      ["Learn", "Guides, a course and videos.", "https://xmrhub.io/learn"],
      ["Explorer", "Search blocks and transactions.", "https://xmrhub.io/explorer"],
      ["Sticker map", "Monero stickers, spotted around the world.", "https://xmrhub.io/sticker-map"],
    ],
  },
  kycrip: {
    name: "kyc.rip", kind: "No-KYC resources", head: "Exit the panopticon.",
    text: "The swaps of many services, side by side and without an account. Each is graded by what it asks of you and what it keeps, before you send anything. The site’s own privacy tools stand beside them.",
    links: [["kyc.rip", "https://kyc.rip/", "2026-12-26"], ["@kyc_rip on X", "https://x.com/kyc_rip"]],
    picture: capture(kycrip, "The kyc.rip home page: a FINANCIAL PRIVACY banner beside a no-KYC exchange panel, above two operator-built tools."),
    shape: "One arm leaves the ring. The bridge leads to xmr.club: one developer runs both.",
    planets: [
      ["Swap", "The rates of many services, side by side.", "https://kyc.rip/swap"],
      ["Ghost Protocol", "A swap in two legs, with Monero between the two ends.", "https://kyc.rip/ghost"],
      ["DEX", "Swaps across chains, signed by your own wallet.", "https://kyc.rip/dex"],
      ["Ripley wallet", "A Monero wallet with a swap inside.", "https://kyc.rip/wallet"],
      ["Mail", "Burner email, encrypted, without a sign-up.", "https://kyc.rip/mail"],
      ["Radar", "Privacy coins, ranked live.", "https://kyc.rip/radar"],
      ["Graveyard", "Frozen USDT and USDC, counted live.", "https://kyc.rip/graveyard"],
    ],
  },
  xmrclub: {
    name: "xmr.club", kind: "Audited directory", head: "The directory that shows its marking.",
    text: "No-KYC services, checked by hand and graded by rules that the site publishes. Each entry says when it was last checked.",
    links: [["xmr.club", "https://xmr.club/", "2026-12-26"], ["@xmr_club on X", "https://x.com/xmr_club"]],
    picture: capture(xmrclub, "The xmr.club front page: “No-KYC services for the Monero economy” beside a directory index, over a row of headline sponsors marked as paid placement."),
    shape: "Wound tight, like its checks. The bridge leads to kyc.rip: one developer runs both.",
    planets: [
      ["Directory", "No-KYC services by category, each with its grade.", "https://xmr.club/directory"],
      ["Picks", "What the curator actually uses.", "https://xmr.club/picks"],
      ["Reviews", "What people report, moderated.", "https://xmr.club/reviews"],
      ["Guides", "From buying Monero to picking a wallet.", "https://xmr.club/guides"],
      ["Methodology", "The rules behind every grade, in public.", "https://xmr.club/methodology"],
      ["Incidents", "Hacks, exploits and pauses, the day they hit.", "https://xmr.club/incidents"],
    ],
  },
  superbrain: {
    name: "Superbrain", kind: "Self-hosting", head: "Run the whole stack yourself.",
    text: "An app store for Umbrel with five Monero apps. Not a site you visit but tools you run on your own hardware.",
    links: [["github.com", "https://github.com/brainchainz/Monero-Superbrain", "2026-12-26"], ["the five apps, on this site", SUPERSTRESS]],
    picture: { ...capture(superbrain, "The Superstress app from the Superbrain store, running on a Tor-only testnet node: a monitor tab with network, difficulty, transaction-count and chain-info panels."), is: "Its app Superstress, captured" },
    shape: "Five arms, for its five apps.",
    unit: "One of the five apps in its store.",
    planets: [
      ["Superbrain", "P2Pool mining with a dashboard.", SUPERSTRESS],
      ["SuperPay", "A till for your shop, on your own hardware.", SUPERSTRESS],
      ["MoneroSpace", "Your own block explorer and mempool view.", SUPERSTRESS],
      ["Superstress", "A node for the FCMP++ stressnet, through Tor.", SUPERSTRESS],
      ["SuperAtomic", "The Monero side of atomic swaps with Bitcoin.", SUPERSTRESS],
    ],
  },
  monerica: {
    name: "Monerica", kind: "Circular economy", head: "The original directory.",
    text: "Where Monero is already spent and earned: shops, jobs, freelancers, hosting, non-profits. It says openly that some of its links may pay it.",
    links: [["monerica.com", "https://monerica.com/", "2026-12-26"], ["@MonericaProject on X", "https://x.com/MonericaProject"]],
    picture: capture(monerica, "The Monerica home page: a category sidebar beside sponsor listings, a mission statement about transacting freely and privately, and a legend of per-listing statuses."),
    shape: "A closed ring: what is earned here is spent here.",
    planets: [
      ["Businesses", "The shops, by category.", "https://monerica.com/businesses"],
      ["Jobs", "Jobs and freelancers.", "https://monerica.com/jobs"],
      ["Web hosting", "Hosts that take Monero.", "https://monerica.com/web-hosting"],
      ["VPNs", "VPNs and proxies that take Monero.", "https://monerica.com/vpns"],
      ["Exchanges", "Where to swap into Monero.", "https://monerica.com/exchanges"],
      ["Non-profits", "Causes that take Monero.", "https://monerica.com/non-profits"],
      ["Wallets", "Wallets for Monero.", "https://monerica.com/wallets"],
    ],
  },
  privacygateway: {
    name: "Privacy Gateway", kind: "Swap, pool and cards", head: "Swap, mine, spend.",
    text: "One operator with several rails: a swap desk, a mining pool, prepaid cards and a public node. Swapping and mining need no account. The card asks for a name and an email address.",
    links: [["privacygateway.io", "https://privacygateway.io/", "2026-12-26"], ["@Privacygateway_ on X", "https://x.com/Privacygateway_"]],
    picture: capture(privacygateway, "Privacy Gateway’s mining pool page: a Cards / Swap / RPC node / Mining pool tab row above the pool address, a wallet-address field, a strip of pool statistics and a 24-hour hashrate chart."),
    shape: "Three arms: swap, mine, spend.",
    planets: [
      ["Swap", "Bitcoin and Monero, without a sign-up.", "https://privacygateway.io/"],
      ["Mining pool", "Its own pool for Monero.", "https://privacygateway.io/mining-pool"],
      ["Cards", "A prepaid Visa. It asks for a name and an email address.", "https://privacygateway.io/prepaid-cards"],
      ["RPC node", "A public node for your wallet.", "https://privacygateway.io/rpc-node"],
    ],
  },
  kathie: {
    name: "Kathie", kind: "Artist", head: "Stickers, on XMR Bazaar.",
    text: "She makes stickers, and sells them as kafi. The shop is on a break right now.",
    links: [["xmrbazaar.com", "https://xmrbazaar.com/user/kafi", "2026-12-28"], ["xmrchat.com, for tips", "https://xmrchat.com/kath"], ["@kathiful on X", "https://x.com/kathiful"]],
    picture: { src: kathie, w: 1133, h: 879, alt: "Kathie’s own promotional artwork: three cartoon animals on a pink striped ground under the hand-lettered word KATHIE. Two cats and a rabbit, the middle cat holding a Monero logo and the outer two each holding a heart.", is: "Her own artwork" },
    shape: "Small, and full of colour.",
    unit: "Her shop is on a break, her tip jar is not.",
    planets: [
      ["Lucky Cats", "Stickers of lucky cats.", "https://xmrbazaar.com/user/kafi"],
      ["XMR Bear", "A bear on a sticker.", "https://xmrbazaar.com/user/kafi"],
      ["Piggy bank", "A pink piggy bank on a sticker.", "https://xmrbazaar.com/user/kafi"],
      ["Monerochan", "Stickers of Monerochan.", "https://xmrbazaar.com/user/kafi"],
      ["Tips", "Send her a tip, on XMRChat.", "https://xmrchat.com/kath"],
    ],
  },
  cakewallet: {
    name: "Cake Wallet", kind: "Wallet", head: "Keys on one phone, the internet on the other.",
    text: "An open-source wallet that leaves the keys with you. A second app turns another phone into the one that holds them.",
    links: [["cakewallet.com", "https://cakewallet.com/"], ["its source", "https://github.com/cake-tech/cake_wallet", "2026-12-26"], ["the second app", "https://cupcakewallet.com/"], ["how to pair them", "https://docs.cakewallet.com/cupcake"], ["monero.com, the build for Monero alone", "https://monero.com/"]],
    picture: { src: cakewallet, w: 660, h: 915, alt: "The second app’s own diagram, with two phones. The front one shows Cake Wallet’s Restore Wallet screen, where “Cupcake app” is picked. The one behind it shows a large QR code, for Cake Wallet to scan.", is: "Its own diagram" },
    shape: "Two on one thread, like its two phones.",
    unit: "One of its apps and pages.",
    planets: [
      ["Cupcake", "Turns an old phone into an offline signer.", "https://cupcakewallet.com/"],
      ["Monero.com", "The build for Monero alone.", "https://monero.com/"],
      ["Cake Pay", "Gift cards, paid with crypto.", "https://cakepay.com/"],
      ["Swap", "Swaps inside the wallet.", "https://docs.cakewallet.com/features/basic/swap"],
      ["Docs", "Guides and answers.", "https://docs.cakewallet.com/"],
    ],
  },
  mac: {
    name: "Monero Arts Culture", kind: "Our own, an art collective", head: "Physical and digital, in Monero’s own iconography.",
    text: "A collective for fine art, both things and files. It is named here before it exists.",
    links: [],
    shape: "Still a cloud, without a planet. It is named here before it exists.",
    planets: [],
  },
};
