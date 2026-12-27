/**
 * The price since 2014: what stands fixed, and over it what the feed has.
 *
 * CoinGecko gives 365 days on the free plan, so everything before stands here, as its daily values had
 * it on 26 December 2026: 120 points, one every 39 days, the single days that the story of the price
 * names, and the last year day by day. Because of that last year the two meet on the same day's value,
 * and the line has no seam, until December 2027.
 *
 * It imports nothing, so that a gate can load it as it is.
 */

/** Some readings one after the other: when (ms) and how much (dollars). */
export interface Stretch { t: number[]; p: number[] }

/** Whole numbers, each written as its step from the one before. */
export const steps = (s: string): number[] => { let at = 0; return s.split(" ").map((d) => (at += +d)); };

const DAY = 864e5, on = Date.UTC;
/** The minute of 26 December 2026 at which what stands here was read. */
export const READ = on(2026, 11, 26, 14, 15);

/** The first and the last of the 120 points, and what they are in between. */
const FROM = 1400630400000, TO = 1798274460000;
const POINTS = [2.474, 2.528, 2.185, 1.808, 0.847, 0.563, 0.435, 0.252, 0.796, 0.463, 0.49, 0.582, 0.475, 0.394, 0.426, 0.48, 0.478, 1.228, 1.031, 0.859, 1.722, 1.991, 10.62, 6.252, 7.815, 11.198, 12.3, 20.589, 28.174, 48.408, 40.907, 123.155, 87.295, 131.235, 393.15, 248.913, 249.081, 256.849, 154.48, 134.047, 89.302, 122.599, 104.123, 47.197, 45.077, 47.014, 63.55, 79.058, 106.025, 78.248, 75.255, 53.042, 51.26, 44.495, 79.467, 36.388, 60.451, 66.526, 68.706, 91.564, 94.548, 115.791, 151.937, 153.22, 217.872, 269.816, 391.516, 225.76, 232.478, 261.828, 256.485, 226.237, 231.852, 168.809, 193.783, 220.666, 188.529, 139.126, 154.694, 140.938, 119.496, 143.409, 173.368, 149.565, 162.236, 150.141, 163.988, 159.629, 146.521, 161.146, 171.662, 148.017, 122.705, 135.196, 125.081, 174.359, 163.182, 155.875, 153.003, 150.453, 183.82, 221.604, 211.643, 218.711, 417.695, 320.22, 268.488, 299.288, 341.38, 402.726, 631.748, 331.621, 321.064, 399.737, 345.419, 363.621, 504.857, 519.731, 509.137, 400.022];
/** A moment and its price. */
export type At = [t: number, p: number];
/** The four falls of the story, each from where it began to its low. The first one begins with the first price that is kept. */
export const FALLS: [from: At, low: At][] = [
  [[FROM, 2.474], [on(2015, 0, 13, 16), 0.216]],
  [[on(2018, 0, 9), 542.33], [on(2020, 2, 13), 33.38]],
  [[on(2021, 4, 8), 456.46], [on(2022, 5, 19), 104.21]],
  [[on(2026, 0, 14, 11, 34), 797.73], [on(2026, 11, 5, 23), 241.47]],
];
/** The day after Binance had said that it would stop. */
export const BINANCE: At = [on(2024, 1, 7), 104.71];
/** The days that the story names, and those beside them that the 39 days between two points would lose. */
const DAYS: At[] = [
  ...FALLS.flat().slice(1), BINANCE,
  [on(2017, 11, 21), 434.52], [on(2018, 0, 8), 420.89], [on(2018, 0, 10), 455.13], [on(2018, 11, 15), 38.62], [on(2021, 4, 7), 422.66], [on(2025, 0, 1), 193.24],
];
/** Each day from 27 December 2025, in whole dollars. The last one is the reading itself. */
const YEAR_FROM = on(2025, 11, 27);
const YEAR = steps("445 8 0 -15 1 -6 -12 4 9 -15 17 6 -6 16 -1 20 89 72 49 30 -35 -56 -31 -24 58 -120 20 -7 -3 -11 -52 9 11 -1 -7 -1 4 -60 -19 -8 4 -89 28 7 -9 15 12 0 -10 16 5 -26 -5 7 -3 9 -7 -6 -14 -4 13 23 -2 -4 -1 4 6 -6 15 5 -9 -8 -9 6 12 0 -2 6 -2 2 14 -3 -22 -5 7 -8 22 -11 -12 1 -12 -1 4 -4 -6 13 3 -11 -10 9 7 -6 18 -17 20 -3 -5 -4 12 -2 0 -2 5 2 -3 6 33 -19 12 -11 5 18 -11 -2 -2 4 -1 4 9 14 6 3 -15 0 10 -1 7 -5 -14 -1 -14 6 2 -7 15 6 -12 -11 5 7 -7 -6 13 -39 43 -27 -3 -23 -18 38 9 -65 -12 7 12 -3 23 52 -33 -16 3 7 -3 -8 -18 -4 6 -1 -2 0 -3 -7 13 -8 -3 5 -11 5 8 7 4 -1 -4 12 -15 -6 8 1 1 -3 10 -1 5 -5 6 0 1 20 -5 3 9 0 -10 -9 -3 11 7 -2 6 0 -2 -11 15 4 8 -1 17 3 -20 16 0 7 11 -1 5 -3 10 -12 3 20 -11 20 -3 -1 17 17 -1 16 34 -16 -11 26 1 35 -17 -20 -19 13 -5 14 17 -21 -3 -8 -8 18 48 -18 16 28 -17 -21 13 -9 2 -12 -6 1 3 -1 -4 15 -8 15 -3 -5 -14 -21 1 17 -10 22 1 -1 9 12 28 7 -6 22 -21 -16 32 -23 5 9 -9 5 -16 12 0 6 25 10 -23 -6 -10 -2 -15 -21 19 -30 -22 -60 29 -5 15 -4 -8 -40 34 3 -8 24 7 -60 -49 24 -23 -15 -6 0 -30 -75 -36 50 19 31 9 -14 -6 4 23 -10 -3 -6 15 0 22 -1 0 0 -1 6 30 -18");

/** The last year of what stands here. */
export const lastYear = (): Stretch => ({ t: YEAR.map((_, i) => Math.min(YEAR_FROM + i * DAY, READ)), p: YEAR });

/** The long line. `ever` are the highest and the lowest price ever, each with its time. */
export function long(feed?: Stretch, ever: At[] = []): Stretch {
  const y = lastYear(), from = feed ? feed.t[0] : Infinity;
  const all = [
    ...POINTS.map((p, i): At => [FROM + (i * (TO - FROM)) / 119, p]).filter(([t]) => t < YEAR_FROM - 1e8),
    ...DAYS, ...y.t.map((t, i): At => [t, y.p[i]]),
  ].filter(([t]) => t < from).concat(ever, feed ? feed.t.map((t, i): At => [t, feed.p[i]]) : []).sort((a, b) => a[0] - b[0]);
  return { t: all.map((a) => a[0]), p: all.map((a) => a[1]) };
}

/** The price at any moment: between two points it climbs or falls evenly, as a rate. */
export function priceAt({ t, p }: Stretch, at: number): number {
  let a = 0, b = t.length - 1;
  if (at <= t[0]) return p[0];
  if (at >= t[b]) return p[b];
  while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= at) a = m; else b = m; }
  const f = (at - t[a]) / (t[b] - t[a]);
  return Math.exp(Math.log(p[a]) * (1 - f) + Math.log(p[b]) * f);
}
