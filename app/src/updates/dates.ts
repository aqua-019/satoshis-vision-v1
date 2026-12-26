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
export const time = (ms: number) => `${two(new Date(ms).getUTCHours())}:${two(new Date(ms).getUTCMinutes())}`;
export const dayAndTime = (ms: number) => `${dayAndYear(ms)}, ${time(ms)} UTC`;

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

/** How long it is until something begins. For 90 minutes it is "now", and after that it is over: null. */
export function until(ms: number, now: number): string | null {
  const left = ms - now;
  if (left <= 0) return left > -90 * 60_000 ? "now" : null;
  if (left < HOUR) return `in ${Math.max(1, Math.floor(left / 60_000))} min`;
  if (left < DAY) return `in ${Math.floor(left / HOUR)} h ${two(Math.floor((left % HOUR) / 60_000))} min`;
  return `in ${Math.floor(left / DAY)} d ${Math.floor((left % DAY) / HOUR)} h`;
}

export const isLate = (checked: number, now: number) => now - checked > LATE;
