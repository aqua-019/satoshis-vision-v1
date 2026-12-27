/** Days as the pages write them. */
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");
/** "26 Dec 2026", in UTC, so that the static page and every reader's browser say the same. */
export function dayOf(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(+d) ? "—" : `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function dayAndTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(+d) ? "—" : `${dayOf(iso)}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
}
