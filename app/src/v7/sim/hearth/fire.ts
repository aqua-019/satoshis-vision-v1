/** The sums and the words of the Eternal hearth. No page and no React, so that check.mjs can run them in Node. */
import { BEFORE, BLOCK, YEAR, million, type Coins } from "./coins";
import { years } from "./facts";

/** The first block that brought 0.6 XMR and not more. */
export const FLOOR = { height: 2641623, day: "9 June 2022" };

/* ── the coins and the fire ── */

/** So many years from now, for as long as the fire is fed. */
export const all = (now: number, after: number): number => now + YEAR * after;
/** Which part of all coins of that year is new. */
export const share = (now: number, after: number): number => YEAR / all(now, after);
/** How wide the heap of embers lies, and after 200 years it is 1: it grows on all sides. */
export const heap = (now: number, after: number): number => Math.sqrt(all(now, after) / all(now, 200));

/**
 * The new coins of each year from 2014 to 2060. Those of a past year are fixed, a later one follows the rule,
 * and this year's are what the chain has above them. Which year it is follows from the coins, too.
 */
export function columns(now: number): { of: number[]; year: number } {
  const since = now - BEFORE, year = 2026 + Math.floor(since / YEAR);
  return { year, of: Array.from({ length: 47 }, (_, i) => years.xmr[i] ?? (2014 + i === year ? since % YEAR : YEAR)) };
}

/* ── the fees ── */

/** What a block paid above the 0.6 XMR, on average over so many. `day`: the last one is of that day, and null is now. */
export interface Fees { xmr: number; blocks: number; day: string | null }
export const FEES: Fees = { xmr: 0.0088, blocks: 720, day: "26 Dec 2026" };

/** What /api/feeds?src=blockrecord says. A list that has stood still for an hour and a half says up to when it goes. */
export function readFees(raw: unknown, now = Date.now()): Fees | null {
  const { fields, rows, updatedAt } = (raw ?? {}) as { fields?: unknown; rows?: unknown; updatedAt?: unknown };
  const at = Array.isArray(fields) ? fields.indexOf("reward") : -1, upTo = Date.parse(String(updatedAt));
  if (at < 0 || !Array.isArray(rows) || !upTo) return null;
  const paid = rows.map((row) => (Array.isArray(row) ? row[at] : null)).filter((x): x is number => typeof x === "number" && x > 0);
  if (!paid.length) return null;
  return {
    xmr: Math.max(0, paid.reduce((a, b) => a + b, 0) / paid.length / 1e12 - BLOCK), blocks: paid.length,
    day: now - upTo < 5_400_000 ? null : new Date(upTo).toUTCString().slice(5, 16).replace(/^0/, ""),
  };
}

/** To a thousandth of an XMR. What is less than half of one is not told as none. */
const thousandths = (fee: number): number => Math.round(fee * 1000) / 1000;
export const amount = (fee: number): string => (fee > 0 && !thousandths(fee) ? "under 0.001" : thousandths(fee) ? thousandths(fee).toFixed(3) : "0");
/** "the last 720 blocks" */
export const which = ({ blocks, day }: Fees): string => (day ? `the ${blocks === 1 ? "block" : `${blocks} blocks`} up to ${day}` : blocks === 1 ? "the last block" : `the last ${blocks} blocks`);

/* ── the card ── */

export interface Say { head: string; text: string; of: string | null; fig: [string, string, string, string, string] }

/** What the card says, so many years from now. `of` names the day of its figures where they are not of now. */
export function card(coins: Coins, fees: Fees, after: number, fed: boolean): Say {
  if (!fed) {
    const none = fees.xmr <= 0;
    return {
      head: "The fire goes out.",
      text: `Only the fees would be left for the miners${none ? `, and in ${which(fees)} there were none` : ""}. They guard the chain, and ${fees.xmr < BLOCK / 2 ? "few would do it for that" : "fewer would do it for less"}.`,
      of: fees.day && `The fees are those of ${fees.day}.`,
      fig: ["A block would pay ", none ? "nothing" : amount(fees.xmr), none ? " instead of " : " XMR instead of ", (BLOCK + thousandths(fees.xmr)).toFixed(3), none ? " XMR" : ""],
    };
  }
  return {
    head: after ? `In ${after} ${after === 1 ? "year" : "years"}.` : "One log for each block.",
    text: after
      ? "The heap is larger and the fire is not. So what is new counts for less and less."
      : "Every two minutes 0.6 XMR are new, and it never stops. The fire stays the same size. Only the heap of embers grows, all the coins so far.",
    of: coins.day && `The coins are counted from those of ${coins.day}.`,
    fig: ["", million(all(coins.xmr, after)), " XMR · ", `${(share(coins.xmr, after) * 100).toFixed(2)}%`, " new a year"],
  };
}
