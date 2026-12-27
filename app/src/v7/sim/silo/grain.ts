/**
 * The sums of the Grain silo: how many coins of Bitcoin and of Monero can still be spent when a share of them
 * is lost each year. No page and no React, so that check.mjs can run them in Node.
 */
import { BLOCK, COINS, YEAR, million, type Coins } from "../hearth/coins";
import { half } from "./facts";

/** The slider goes so far. */
export const YEARS = 300;
/** The share that is lost each year when the page opens. */
export const FIRST = 0.005;

/**
 * All coins of Bitcoin, so many days after 20 Apr 2024, when block 840,000 brought half as much for the fourth
 * time. There are 144 blocks a day. As in the code, the part that is less than a hundred millionth of a coin falls
 * away, so the last ones come in 2140, and there are never 21 million.
 */
export function bitcoin(days: number): number {
  let all = 0;
  for (let era = 0, left = 840000 + 144 * days; left > 0 && era < 64; era++, left -= half.every) all += Math.min(left, half.every) * (Math.floor((half.start * 1e8) / 2 ** era) / 1e8);
  return all;
}
/** Days from 20 Apr 2024 to 26 Dec 2026. As many more have gone by as Monero has got 432 XMR since then. */
export const daysAt = (xmr: number): number => 980 + Math.max(0, xmr - COINS.xmr) / 432;

/** For each year from now, 0 to 300, all coins that can still be spent, and what is new for Bitcoin until the next. */
export interface Run { btc: number[]; xmr: number[]; fresh: number[] }
export function run(xmr: number, loss: number, from = daysAt(xmr)): Run {
  const made = Array.from({ length: YEARS + 1 }, (_, y) => bitcoin(from + 365.25 * y));
  const r: Run = { btc: [made[0]], xmr: [xmr], fresh: made.slice(1).map((n, y) => n - made[y]) };
  r.fresh.forEach((n, y) => { r.btc.push(r.btc[y] * (1 - loss) + n); r.xmr.push(r.xmr[y] * (1 - loss) + YEAR); });
  return r;
}
/** Where as many are lost in a year as there are new ones. */
export const settles = (loss: number): number => YEAR / loss;

/** 12,345, as nf() in parts.tsx, which brings React along. */
const whole = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
export const amount = (n: number): string => (n >= 1e6 ? million(n) : whole(n >= 1e4 ? Math.round(n / 1000) * 1000 : n));
export const percent = (loss: number): string => (loss ? `${(100 * loss).toFixed(1)}%` : "none");

/** What the card says: `y` years from now, when `loss` is lost each year. */
export function card(r: Run, coins: Coins, y: number, loss: number) {
  const more = r.fresh[Math.min(y, YEARS - 1)] > 0;
  const [head, text] = !loss
    ? more
      ? ["Nothing is lost.", "Then Bitcoin’s silo fills up to 21 million and closes. Monero’s goes on filling, by a smaller share each year."]
      : ["One closed, one open.", `Bitcoin’s last coins came around 2140. Monero still gets ${BLOCK} with each block.`]
    : y < 5
      ? ["Both have a leak.", "Keys are lost, and with them their coins. Move the years to see which silo makes up for it."]
      : !more || r.btc[y] < 0.55 * r.xmr[y]
        ? ["One runs dry.", "Bitcoin gets nothing new any more, or next to nothing, and goes on losing. Monero settles where as much is lost as is new."]
        : ["Which one makes up for it?", "Bitcoin gets less and less, and loses as before. Monero gets the same every year."];
  return {
    head, text,
    left: `${y ? `In ${y} ${y === 1 ? "year" : "years"}` : "Now"}: Bitcoin ${amount(r.btc[y])}, Monero ${amount(r.xmr[y])}.`,
    of: coins.day ? `The coins are counted from those of ${coins.day}.` : "",
    fig: loss ? ["Monero settles at ", amount(settles(loss))] : ["In a year Monero gets ", whole(YEAR)],
  };
}
