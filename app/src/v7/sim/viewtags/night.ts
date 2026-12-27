/**
 * The sums of Lighthouse in fog: a night of 1,024 payments, which of them have the right byte, and what
 * the card says of it. Ported from docs/v7-mockups/pages/src/sims/15-viewtags.js. The order in which the
 * random numbers are drawn makes a night, so it is the mockup's.
 */
import { lcg } from "../random";

/** So many values has a byte. One payment in 256 has the right one by chance. */
export const BYTE = 256;
export const BOATS = 1024;

/** The night that the page opens with. */
export const FIRST = 3;

/** Where each boat lies, and whether its byte is the one that yours would have. `mine` is the number of yours, `open` how many have to be opened. */
export interface Night { boats: { x: number; z: number; fits: boolean }[]; mine: number; open: number }

export function night(seed: number): Night {
  const r = lcg(seed * 7717 + 5);
  for (let i = 0; i < 7; i++) r();
  const boats: Night["boats"] = [];
  for (let i = 0; i < BOATS; i++) {
    const row = Math.floor(i / 32), k = i % 32, f = (row + r() * 0.8) / 32, z = 330 - f * f * 1500 - f * 260, w = 300 + (330 - z) * 0.62;
    let x = (((k + 0.12 + r() * 0.76) / 32) * 2 - 1) * w + 70;
    if (Math.hypot(x - 196, z - 150) < 92) x += 170; // not on the rock
    boats.push({ x, z, fits: r() < 1 / BYTE });
  }
  const mine = Math.floor(330 + r() * 300);
  boats[mine].fits = true;
  return { boats, mine, open: boats.filter((b) => b.fits).length };
}

const WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const word = (n: number): string => WORDS[n] ?? String(n);
/** Of the payments that have to be opened, one is yours and the others fit by chance. */
export const chance = (open: number): string =>
  open === 1 ? "None has it by chance, so this one is yours." : `${word(open - 1)} ${open === 2 ? "has" : "have"} it by chance, and one is yours.`;

/** 2,048 payments, and which of them have the right byte. One of them is yours. */
export const MANY = 2048;
export function payments(): boolean[] {
  const r = lcg(98764);
  for (let i = 0; i < 9; i++) r();
  const on = Array.from({ length: MANY }, () => Math.floor(r() * BYTE) === 7);
  on[1311] = true;
  return on;
}
