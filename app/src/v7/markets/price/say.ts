/**
 * How a live figure is written. Each of these holds for every value, up or down, large or small, and
 * where there is none it is an em-dash. It imports nothing, so that a gate can load it as it is.
 */
export const NONE = "—";
type Num = number | null | undefined;

const real = (v: Num): v is number => typeof v === "number" && Number.isFinite(v);
const grouped = (v: number): string => v.toFixed(0).replace(/\B(?=(\d{3})+$)/g, ",");
/** Below one the first `digits` figures that count, and never as 1e-7. */
const small = (v: number, digits: number): string => v.toFixed(Math.min(12, digits - 1 - Math.floor(Math.log10(v))));

/** $396.57, $0.22, $87,412. A price of nothing is no reading. */
export const usd = (v: Num, digits = 2): string => (real(v) && v > 0 ? "$" + (v >= 999.995 ? grouped(v) : v >= 1 ? v.toFixed(2) : small(v, digits)) : NONE);

/** $397, and only below a hundred dollars as above. */
export const short = (v: Num): string => (real(v) && v >= 100 ? "$" + grouped(v) : usd(v));

/** The same without the sign: 0.00795 of a bitcoin. */
export const plain = (v: Num): string => (usd(v, 3) === NONE ? NONE : usd(v, 3).slice(1));

/** $7.49 B, $55.9 M, $0.16 M. */
export const big = (v: Num): string =>
  !real(v) || v <= 0 ? NONE : v >= 1e12 ? `$${(v / 1e12).toFixed(2)} T` : v >= 1e9 ? `$${(v / 1e9).toFixed(2)} B` : v >= 1e6 ? `$${(v / 1e6).toFixed(1)} M` : v >= 1e4 ? `$${(v / 1e6).toFixed(2)} M` : "$" + grouped(v);

/** +2.7%, −0.4%, and 0.0% without a sign. `v` is a share: .027. */
export function pct(v: Num): string {
  if (!real(v)) return NONE;
  const s = Math.abs(v * 100).toFixed(1);
  return (+s === 0 ? "" : v > 0 ? "+" : "−") + s + "%";
}
/** The class that goes with it. */
export const way = (v: Num): string => (!real(v) || +Math.abs(v * 100).toFixed(1) === 0 ? "" : v > 0 ? "up" : "dn");

/** 1st, 2nd, 3rd, 11th, 21st. */
export const nth = (n: number): string => n + (n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** 14 January 2026. UTC, as every date on the site. */
export const day = (ms: number): string => `${new Date(ms).getUTCDate()} ${month(ms)}`;
/** January 2015. */
export const month = (ms: number): string => `${MONTHS[new Date(ms).getUTCMonth()]} ${new Date(ms).getUTCFullYear()}`;
export const monthName = (ms: number): string => MONTHS[new Date(ms).getUTCMonth()];

/** The same day in UTC, or so short a time ago that nobody would call it yesterday. */
export const isToday = (ms: number, now = Date.now()): boolean => now - ms < 3 * 36e5 || new Date(ms).toISOString().slice(0, 10) === new Date(now).toISOString().slice(0, 10);

/** How many years of price there are at that moment, in a word. The first price is of 21 May 2014. */
export const yearsSince = (ms: number): string => ["twelve", "thirteen", "fourteen"][Math.floor((ms - Date.UTC(2014, 4, 21)) / 31556952e3) - 12] ?? "many";

/** Even steps for an axis from `lo` to `hi`, about `n` of them. */
export function ticks(lo: number, hi: number, n: number): number[] {
  const raw = (hi - lo) / n, ten = 10 ** Math.floor(Math.log10(raw)), step = ten * ([1, 2, 2.5, 5].find((k) => k * ten >= raw) ?? 10);
  const out: number[] = [];
  if (!(raw > 0)) return [lo];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-9; k++) out.push(+(k * step).toPrecision(12));
  return out;
}
