/**
 * The sums of Camouflage tailor: how old the coins are that people spend, how old the decoys are that
 * wallets take, and how often the best guess tells them apart. Ported from docs/v7-mockups/pages/src/sims/90-ospead.js.
 *
 * Today's cut is the wallets' own rule: a gamma curve, ten blocks of waiting, and the first half hour
 * spread evenly. The new one is the curve that OSPEAD proposes. The real ages are that curve, lifted where
 * its paper says that it falls short, and set so that both published results come out.
 */
import { lcg } from "../random";
import { ospead, wallet } from "./facts";

/** So many coins stand in a ring. */
export const RING = 16;

/** So many steps of age, from ten seconds to 8.3 years, and each is as many times longer than the one before. An age counts from the moment when a coin can be spent. */
export const N = 170;
const lo = Math.log(10), hi = Math.log(8.3 * 365.25 * 86400);
/** The age at which a step begins, in seconds. */
const begins = (i: number) => Math.exp(lo + ((hi - lo) * i) / N);
/** Where an age stands between the first step and the last, from 0 to 1. */
export const at = (sec: number): number => (Math.log(sec) - lo) / (hi - lo);

export const MARKS = [["a minute", 60], ["an hour", 3600], ["a day", 86400], ["a month", 2629800], ["a year", 31557600]] as const;

/** The logarithm of the gamma function. */
const lg = (x: number) => {
  let y = x, s = 1.000000000190015;
  for (const c of [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]) s += c / ++y;
  return Math.log((2.5066282746310005 * s) / x) - (x + 5.5 - (x + 0.5) * Math.log(x + 5.5));
};

/* how likely a logarithm of the age is, by the one curve and by the other */
const [a, b, p, q] = ospead.curve, B = lg(p) + lg(q) - lg(p + q), { shape, rate } = wallet, L = lg(shape);
const proposed = (y: number) => (y <= 0 ? 0 : Math.exp(Math.log(a) + (a * p - 1) * Math.log(y) - a * p * Math.log(b) - B - (p + q) * Math.log(1 + Math.pow(y / b, a))));
const gamma = (y: number) => (y <= 0 ? 0 : Math.exp(shape * Math.log(rate) + (shape - 1) * Math.log(y) - rate * y - L));

const area = (f: (y: number) => number, u: number, v: number, n = 40) => { let s = 0; for (let i = 0; i < n; i++) s += f(u + ((v - u) * (i + 0.5)) / n); return (s * (v - u)) / n; };
const shares = (P: number[]) => { const all = P.reduce((u, v) => u + v, 0); return P.map((v) => v / all); };
const each = (f: (from: number, to: number) => number) => shares(Array.from({ length: N }, (_, i) => f(i ? begins(i) : 0, begins(i + 1))));

/** What the curve gives for the ten blocks before a coin can be spent, the wallet spreads over the first half hour after them. */
const WAIT = 1200, SOON = 1800, early = area(gamma, 0, Math.log(WAIT), 1500);
/** Of 1 decoy, so much falls on each step of age: with the new cut, and with today's. */
const anew = each((u, v) => area(proposed, Math.log1p(u), Math.log1p(v)));
const today = each((u, v) => area(gamma, Math.log(u + WAIT), Math.log(v + WAIT)) + ((Math.min(v, SOON) - Math.min(u, SOON)) / SOON) * early);

const near = (x: number, age: number, wide: number) => Math.exp(-(((x - Math.log(age)) / wide) ** 2));
/** Of 1 real coin, so much falls on each step. */
export const real: readonly number[] = shares(anew.map((v, i) => {
  const x = (Math.log(begins(i)) + Math.log(begins(i + 1))) / 2;
  return (0.856 * v + 0.144 * today[i]) * (1 + 0.27 * (1.1 * near(x, 2700, 0.45) + 0.55 * near(x, 5 * 86400, 0.9) + near(x, 700 * 86400, 0.8) - 0.35 * near(x, 4 * 3600, 0.7)));
}));

/** The decoys of a cut between today's, 0, and the new one, 1. */
export const cut = (s: number): number[] => today.map((v, i) => v + (anew[i] - v) * s);

/** How often the best guess is right. It names the coin whose age is the most too rare among the decoys, and this is worked out for every ring that there can be, not drawn. */
export function best(decoys: readonly number[]): number {
  const share = decoys.map((d, i) => real[i] / d), order = [...share.keys()].sort((x, y) => share[x] - share[y]);
  let below = 0, right = 0;
  for (let i = 0; i < N;) {
    // ages that look the same to the one who guesses
    const r = share[order[i]];
    let same = 0, spent = 0;
    for (; i < N && Math.abs(share[order[i]] - r) < 1e-9 * r; i++) { same += decoys[order[i]]; spent += real[order[i]]; }
    // the real one is among them, k decoys are as well, and the others are below
    let won = 0, ways = 1;
    for (let k = 0; k < RING; k++) { won += (ways * Math.pow(same, k) * Math.pow(below, RING - 1 - k)) / (k + 1); ways = (ways * (RING - 1 - k)) / (k + 1); }
    right += spent * won;
    below += same;
  }
  return right;
}

/* ── rings that are drawn ── */

const upTo = (P: readonly number[]) => { let s = 0; return P.map((v) => (s += v)); };
const pick = (sums: number[], u: number) => { let from = 0, to = N - 1; while (from < to) { const m = (from + to) >> 1; sums[m] < u ? (from = m + 1) : (to = m); } return from; };
const REAL = upTo(real);

/** The ages of 16 coins, as steps, and the one that the guess names. The first one is real. */
export interface Ring { ages: number[]; guess: number }

function ring(r: () => number, decoys: readonly number[], sums: number[]): Ring {
  const ages = [pick(REAL, r())];
  while (ages.length < RING) ages.push(pick(sums, r()));
  let most = -1, guess = 0;
  // of two that are as old, the later one
  ages.forEach((x, k) => { const share = (real[x] / decoys[x]) * (1 + k * 1e-9); if (share > most) { most = share; guess = k; } });
  return { ages, guess };
}
const seeded = (seed: number) => { const r = lcg(seed); for (let i = 0; i < 9; i++) r(); return r; };

/** The ring that the page opens with. */
export const FIRST = 3;
export const sixteen = (seed: number, decoys: readonly number[]): Ring => ring(seeded(seed * 7919 + 5), decoys, upTo(decoys));

/** A thousand rings, the same draws for every cut, and in which of them the guess is right. */
export function thousand(decoys: readonly number[]): boolean[] {
  const r = seeded(77), sums = upTo(decoys);
  return Array.from({ length: 1000 }, () => ring(r, decoys, sums).guess === 0);
}

/** The age in the middle of a step, in words. */
export function age(i: number): string {
  const s = (begins(i) + begins(i + 1)) / 2;
  const [n, unit] = s < 90 ? [s, "second"] : s < 5400 ? [s / 60, "minute"] : s < 129600 ? [s / 3600, "hour"] : s < 5184000 ? [s / 86400, "day"] : s < 47304000 ? [s / 2629800, "month"] : [s / 31557600, "year"];
  const says = unit === "year" ? n.toFixed(1) : String(Math.round(n));
  return `${says} ${unit}${says === "1" ? "" : "s"}`;
}
