/** All coins so far, for the Eternal hearth and the Grain silo. No page and no React, so that their check.mjs can run it in Node. */
import { coins, rule, years } from "./facts";

/** New in XMR: every two minutes, and in a year of 365.25 days. */
export const BLOCK = 2 * rule.minute, YEAR = Math.round(rule.minute * 525960);
/** All that there were at the end of 2025. */
export const BEFORE = years.xmr.reduce((a, b) => a + b);

/** So many, and of which day: null is now. */
export interface Coins { xmr: number; day: string | null }
/** Until the chain answers, and for good where it does not. */
export const COINS: Coins = { xmr: coins.xmr, day: "26 Dec 2026" };

/** What /api/xmr/emission says. A node that has fewer than there were at the end of 2025 is a year behind. */
export function readCoins(raw: unknown): Coins | null {
  const n = (raw as { current_supply_xmr?: unknown } | null)?.current_supply_xmr;
  return typeof n === "number" && n > BEFORE && n < 1e9 ? { xmr: n, day: null } : null;
}

export const million = (n: number): string => `${(n / 1e6).toFixed(1)} million`;
