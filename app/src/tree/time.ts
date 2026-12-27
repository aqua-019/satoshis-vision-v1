/* Time on the tree is one number: days since Monero's genesis block, 18 April 2014, 00:00 UTC.
   The record files its entries under it, the scene grows by it, and the words turn it back into a date. */

const GENESIS = Date.UTC(2014, 3, 18);
const DAY_MS = 864e5;

export const YEAR = 365.25;
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

export const dayOf = (y: number, m: number, d: number): number => (Date.UTC(y, m - 1, d) - GENESIS) / DAY_MS;
export const dateOf = (t: number): Date => new Date(GENESIS + Math.floor(t) * DAY_MS);
export const yearOf = (t: number): number => dateOf(t).getUTCFullYear();
export const yearStart = (y: number): number => dayOf(y, 1, 1);

/** Months are counted from April 2014, the month of the genesis block. */
export const monthOf = (t: number): number => {
  const d = dateOf(t);
  return (d.getUTCFullYear() - 2014) * 12 + d.getUTCMonth() - 3;
};
export const monthStart = (i: number): number => dayOf(2014, i + 4, 1);
export const yearOfMonth = (i: number): number => 2014 + Math.floor((i + 3) / 12);

/** "2026-12-14", or "2026-12-14T11:33:00Z" with the time of day as a fraction. NaN for anything else. */
export function parseTime(s: unknown): number {
  if (typeof s !== "string" || !/^\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\dZ)?$/.test(s)) return NaN;
  const ms = Date.parse(s);
  return Number.isNaN(ms) || !new Date(ms).toISOString().startsWith(s.replace("Z", "")) ? NaN : (ms - GENESIS) / DAY_MS;
}

export const isoOf = (t: number): string => dateOf(t).toISOString().slice(0, 10);

/** "14 Dec 2026", or "14 Dec" */
export const dateText = (t: number, withYear = true): string => {
  const d = dateOf(t);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ""}`;
};
