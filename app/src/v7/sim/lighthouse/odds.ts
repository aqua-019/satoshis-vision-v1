/**
 * Lighthouse, the sums: how long one computer needs to find a block, out of its share of all guesses.
 * Ported from docs/v7-mockups/pages/src/sims/80-lighthouse.js. Here is no React and no page, so that a
 * gate can work it out as well.
 */
import { lcg } from "../random";
import { block } from "./facts";

/** What the site showed as the hashrate of the network on that day. It runs on with it where no answer comes. */
export const READING = { rate: 6.77e9, day: "26 Dec 2026" } as const;
/** The place of the slider at first, and in the still. */
export const START = 40;

/** Guesses a second at a place of the slider: a hundred at 0, ten million at 100. */
export const speed = (at: number): number => 100 * 1e5 ** (at / 100);

/** What a computer with `mine` guesses a second may hope for, where the network makes `rate`. */
export function odds(rate: number, mine: number) {
  // nobody is more than the whole network
  const guess = Math.max(1, rate / mine), days = (guess * block.seconds) / 86400, year = 365.25 / days;
  return {
    /** One guess in so many is his. */
    guess,
    /** The days to a block, and the blocks in a year, both on average. */
    days, year,
    /** The coins in a year on average. */
    xmr: year * block.xmr,
    /** How sure it is that a year brings one at least. */
    sure: 1 - Math.exp(-year),
  };
}

/** The mockup lets the first numbers of a seed go. */
const from = (seed: number) => { const r = lcg(seed); for (let i = 0; i < 9; i++) r(); return r; };

/** A thousand people mine for a year: who of them finds one. */
export const thousand = (sure: number): boolean[] => { const r = from(31); return Array.from({ length: 1000 }, () => r() < sure); };

/** One year alone: when a block comes, from 0 to 1. Each guess is as good as the last, so the gaps are chance. */
export function alone(year: number): number[] {
  const r = from(8), out: number[] = [];
  for (let t = 0; (t -= Math.log(1 - r()) / year) < 1;) out.push(t);
  return out;
}

/**
 * The same year with P2Pool: how many grains show that something comes. P2Pool shares each block that it
 * finds among those who helped, and how many small parts make up a whole block hangs on how large it is.
 * It is no number of the page: it shows "often", between 6 grains and as many as stand side by side.
 */
export const parts = (year: number): number => Math.min(260, Math.max(6, Math.round(year * 343.25)));

/* ── in words ── */

/** Two figures as long as it is a single digit, "2.6", and whole from there on. */
const few = (n: number): string => (n < 9.95 ? n.toFixed(1) : whole(n));
const whole = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");

/** 890 H/s, 1.1 kH/s, 10 kH/s, 6.77 GH/s */
export const power = (h: number): string =>
  h >= 1e9 ? `${(h / 1e9).toFixed(2)} GH/s` : h >= 1e6 ? `${few(h / 1e6)} MH/s` : h >= 1e3 ? `${few(h / 1e3)} kH/s` : `${Math.round(h / 10) * 10} H/s`;

/** What stands behind "every": 23 hours, 1.4 days, 5 months, 2.6 years */
export function long(days: number): string {
  if (days * 24 < 0.95) return `${Math.round(days * 1440)} minutes`;
  const [n, one] = days < 1 ? [few(days * 24), "hour"] : days < 60 ? [few(days), "day"] : days < 730 ? [whole(days / 30.44), "month"] : [few(days / 365.25), "year"];
  return n === "1.0" ? one : `${n} ${one}s`;
}

/** Who guesses so fast, roughly. */
export const like = (h: number): string =>
  h < 700 ? "a phone does" : h < 4000 ? "a laptop does" : h < 3e4 ? "a good desktop computer does" : h < 3e5 ? "a server or two do" : "a room full of servers does";

/** 233, 1.4, 0.23, 0.0023 */
export const coins = (x: number): string => (x >= 100 ? whole(x) : x >= 1 ? x.toFixed(1) : x >= 0.01 ? x.toFixed(2) : x >= 1e-4 ? x.toFixed(4) : "under 0.0001");
