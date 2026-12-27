/** The five apps, from the top of the rack down, in our words. Their versions come with the daily facts, under the same ids. */
import superbrain from "./img/ap0.webp";
import superpay from "./img/ap1.webp";
import monerospace from "./img/ap2.webp";
import superstress from "./img/ap3.webp";
import superatomic from "./img/ap4.webp";

export interface App {
  readonly id: string;
  readonly name: string;
  readonly head: string;
  readonly text: string;
  readonly why: string;
  /** By the `dependencies` of its manifest. */
  readonly needs: string;
  readonly colour: string;
  /** Its unit in the picture, seen from close by. */
  readonly img: string;
}

export const APPS: readonly App[] = [
  {
    id: "superbrain", name: "Superbrain", colour: "#FF9A4A", img: superbrain, needs: "Needs Monero",
    head: "A pool and a miner of your own",
    text: "P2Pool and XMRig in one app. Other machines at home or over Tailscale can mine to it.",
    why: "A few pool operators choosing what gets mined is proof of work’s oldest weak spot. A pool you host takes you out of that count.",
  },
  {
    id: "superpay", name: "SuperPay", colour: "#6EE7A8", img: superpay, needs: "Needs Monero",
    head: "A till that can’t spend",
    text: "It sees that a payment came in, and how much. The key that moves coins never leaves your device.",
    why: "A payment company can be made to hand over who paid you and when. A till with only a view key keeps no such record for anyone else.",
  },
  {
    id: "monerospace", name: "MoneroSpace", colour: "#7FD6FF", img: monerospace, needs: "Needs Monero",
    head: "A block explorer at home",
    text: "Blocks, transactions, fees and the mempool, read from your own node.",
    why: "Looking up your own payment on someone else’s site tells them that it is yours. At home it tells no one.",
  },
  {
    id: "superstress", name: "Superstress", colour: "#E29BFF", img: superstress, needs: "Needs no other app",
    head: "A node on the test chain",
    text: "It joins the FCMP++ test network through Tor only, with a wallet to send test coins and a tool to flood it.",
    why: "A test chain is worth as much as the number of independent nodes on it. Yours adds a view that nobody had.",
  },
  {
    id: "superatomic", name: "SuperAtomic", colour: "#FFDD6E", img: superatomic, needs: "Needs Monero, Bitcoin and Electrs",
    head: "XMR for BTC, with no one between",
    text: "It offers your Monero for swaps on the Eigen network. Both halves of a swap happen, or neither.",
    why: "The identity check sits at the exchange, not on the chain. A swap without one never makes a file with your name and an amount.",
  },
];
