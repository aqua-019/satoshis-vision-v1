/** landing/dates.ts — a day and a minute as the landing writes them, in UTC and the same on every machine. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const read = (v: unknown): Date | null => {
  const at = typeof v === "string" ? new Date(v) : null;
  return at && Number.isFinite(at.getTime()) ? at : null;
};
/** "7 Dec 2026", or nothing if there is no such time. */
export function day(v: unknown): string {
  const at = read(v);
  return at ? `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${at.getUTCFullYear()}` : "";
}
/** "16 Dec 2026, 17:00 UTC", or nothing. */
export function minute(v: unknown): string {
  const at = read(v);
  return at ? `${day(v)}, ${at.toISOString().slice(11, 16)} UTC` : "";
}
