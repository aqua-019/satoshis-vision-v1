/**
 * updates/dates.ts — days and times of the Updates page, all in UTC and written out by hand, so that the static page and the
 * browser say the same whatever the reader's language is.
 */

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** The facts are checked once a day. A check that is older than this is late. */
const LATE = 36 * HOUR;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");

export const month = (ms: number) => MONTHS[new Date(ms).getUTCMonth()];
export const day = (ms: number) => `${new Date(ms).getUTCDate()} ${month(ms)}`;
export const dayAndYear = (ms: number) => `${day(ms)} ${new Date(ms).getUTCFullYear()}`;
export function dayAndTime(ms: number): string {
  const d = new Date(ms);
  return `${dayAndYear(ms)}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
}

/** A place in time in months, so that every month is as long as the next: whole ones since the year 0, and the part that has gone by. */
export function inMonths(ms: number): number {
  const d = new Date(ms);
  const [y, m] = [d.getUTCFullYear(), d.getUTCMonth()];
  const from = Date.UTC(y, m);
  return y * 12 + m + (ms - from) / (Date.UTC(y, m + 1) - from);
}
/** When a month of that count begins. */
export const startOf = (months: number) => Date.UTC(Math.floor(months / 12), months % 12);

export function ago(ms: number, now: number): string {
  const past = Math.max(0, now - ms);
  if (past < 90_000) return "just now";
  if (past < HOUR) return `${Math.round(past / 60_000)} min ago`;
  if (past < 2 * DAY) return `${Math.round(past / HOUR)} h ago`;
  return `${Math.round(past / DAY)} d ago`;
}

export const isLate = (checked: number, now: number) => now - checked > LATE;
