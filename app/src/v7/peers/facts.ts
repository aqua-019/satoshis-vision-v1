/**
 * The nine projects in our words, with where each can be found and what its picture is.
 * What somebody else does can change. So one link of each has the day on which the words were read there, and the page
 * shows the two together. The ninth is ours, and there is nothing of it to read yet.
 */
import cakewallet from "./img/peer-cakewallet.webp";
import kathie from "./img/peer-kathie.webp";
import kycrip from "./img/peer-kycrip.webp";
import monerica from "./img/peer-monerica.webp";
import privacygateway from "./img/peer-privacygateway.webp";
import superbrain from "./img/peer-superbrain.webp";
import xmrclub from "./img/peer-xmrclub.webp";
import xmrhub from "./img/peer-xmrhub.webp";
import type { PeerId } from "./lights";

export interface Project {
  readonly name: string;
  readonly kind: string;
  readonly head: string;
  readonly text: string;
  /** What a link says, where it leads, and the day if the words were read there. The first is the project's own address. */
  readonly links: readonly (readonly [says: string, href: string, read?: string])[];
  /** `is` stands on the picture, and before the day if it is a capture. */
  readonly picture?: { readonly src: string; readonly w: number; readonly h: number; readonly alt: string; readonly is: string; readonly on?: string };
}

const capture = (src: string, alt: string, on = "2026-08-18") => ({ src, w: 1000, h: 625, alt, is: "Captured", on });

export const PROJECTS: Record<PeerId, Project> = {
  xmrhub: {
    name: "XMRHUB", kind: "Directory and swap", head: "The ecosystem, in one directory.",
    text: "A directory of wallets, nodes, explorers, merchants and swap rails, with a swap page that works when you are in a hurry.",
    links: [["xmrhub.io", "https://xmrhub.io/", "2026-12-26"], ["@XMRHub_org on X", "https://x.com/XMRHub_org"]],
    picture: capture(xmrhub, "The XMR Hub home page: “The home of the world’s next global currency”, with buttons to buy XMR, to swap and to browse the directory, beside a chart of XMR in dollars.", "2026-12-26"),
  },
  kycrip: {
    name: "kyc.rip", kind: "No-KYC resources", head: "Exit the panopticon.",
    text: "The swaps of many services, side by side and without an account. Each is graded by what it asks of you and what it keeps, before you send anything. The site’s own privacy tools stand beside them.",
    links: [["kyc.rip", "https://kyc.rip/", "2026-12-26"], ["@kyc_rip on X", "https://x.com/kyc_rip"]],
    picture: capture(kycrip, "The kyc.rip home page: a FINANCIAL PRIVACY banner beside a no-KYC exchange panel, above two operator-built tools."),
  },
  xmrclub: {
    name: "xmr.club", kind: "Audited directory", head: "The directory that shows its marking.",
    text: "No-KYC services, checked by hand and graded by rules that the site publishes. Each entry says when it was last checked.",
    links: [["xmr.club", "https://xmr.club/", "2026-12-26"], ["@xmr_club on X", "https://x.com/xmr_club"]],
    picture: capture(xmrclub, "The xmr.club front page: “No-KYC services for the Monero economy” beside a directory index, over a row of headline sponsors marked as paid placement."),
  },
  superbrain: {
    name: "Superbrain", kind: "Self-hosting", head: "Run the whole stack yourself.",
    text: "An app store for Umbrel with five Monero apps. Not a site you visit but tools you run on your own hardware.",
    links: [["github.com", "https://github.com/brainchainz/Monero-Superbrain", "2026-12-26"], ["the five apps, on this site", "/operate/superstress"]],
    picture: { ...capture(superbrain, "The Superstress app from the Superbrain store, running on a Tor-only testnet node: a monitor tab with network, difficulty, transaction-count and chain-info panels."), is: "Its app Superstress, captured" },
  },
  monerica: {
    name: "Monerica", kind: "Circular economy", head: "The original directory.",
    text: "Where Monero is already spent and earned: shops, jobs, freelancers, hosting, non-profits. It says openly that some of its links may pay it.",
    links: [["monerica.com", "https://monerica.com/", "2026-12-26"], ["@MonericaProject on X", "https://x.com/MonericaProject"]],
    picture: capture(monerica, "The Monerica home page: a category sidebar beside sponsor listings, a mission statement about transacting freely and privately, and a legend of per-listing statuses."),
  },
  privacygateway: {
    name: "Privacy Gateway", kind: "Swap, pool and cards", head: "Swap, mine, spend.",
    text: "One operator with several rails: a swap desk, a mining pool, prepaid cards and a public node. Swapping and mining need no account. The card asks for a name and an email address.",
    links: [["privacygateway.io", "https://privacygateway.io/", "2026-12-26"], ["@Privacygateway_ on X", "https://x.com/Privacygateway_"]],
    picture: capture(privacygateway, "Privacy Gateway’s mining pool page: a Cards / Swap / RPC node / Mining pool tab row above the pool address, a wallet-address field, a strip of pool statistics and a 24-hour hashrate chart."),
  },
  kathie: {
    name: "Kathie", kind: "Artist", head: "Stickers, on XMR Bazaar.",
    text: "She makes stickers, and sells them as kafi. The shop is on a break right now.",
    links: [["xmrbazaar.com", "https://xmrbazaar.com/user/kafi", "2026-12-28"], ["xmrchat.com, for tips", "https://xmrchat.com/kath"], ["@kathiful on X", "https://x.com/kathiful"]],
    picture: { src: kathie, w: 1133, h: 879, alt: "Kathie’s own promotional artwork: three cartoon animals on a pink striped ground under the hand-lettered word KATHIE. Two cats and a rabbit, the middle cat holding a Monero logo and the outer two each holding a heart.", is: "Her own artwork" },
  },
  cakewallet: {
    name: "Cake Wallet", kind: "Wallet", head: "Keys on one phone, the internet on the other.",
    text: "An open-source wallet that leaves the keys with you. A second app turns another phone into the one that holds them.",
    links: [["cakewallet.com", "https://cakewallet.com/"], ["its source", "https://github.com/cake-tech/cake_wallet", "2026-12-26"], ["the second app", "https://cupcakewallet.com/"], ["how to pair them", "https://docs.cakewallet.com/cupcake"], ["monero.com, the build for Monero alone", "https://monero.com/"]],
    picture: { src: cakewallet, w: 660, h: 915, alt: "The second app’s own diagram, with two phones. The front one shows Cake Wallet’s Restore Wallet screen, where “Cupcake app” is picked. The one behind it shows a large QR code, for Cake Wallet to scan.", is: "Its own diagram" },
  },
  mac: {
    name: "Monero Arts Culture", kind: "Our own, an art collective", head: "Physical and digital, in Monero’s own iconography.",
    text: "A collective for fine art, both things and files. It is named here before it exists.",
    links: [],
  },
};
