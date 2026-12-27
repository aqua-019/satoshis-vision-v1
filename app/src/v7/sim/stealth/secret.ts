/**
 * How two people come to one secret and never send it: the method of Diffie and Hellman, with numbers
 * small enough to follow. Each sum keeps only the rest after dividing by REST. Monero does the same with
 * points of a curve. No React and no page here: the gate runs this file in Node.
 */
import { lcg } from "../random";

export const REST = 1_000_003;
const BASE = 2;

/** `b` to the power of `e`, of which only the rest is kept. No product on the way is larger than a number of JavaScript can hold. */
export function power(b: number, e: number): number {
  let x = 1;
  for (b %= REST; e > 0; e = Math.floor(e / 2)) {
    if (e % 2) x = (x * b) % REST;
    b = (b * b) % REST;
  }
  return x;
}

/** The private number of your wallet, and the public one that stands in your address. */
export const YOURS = 48_271;
export const PUBLIC = power(BASE, YOURS);

export interface Throw {
  /** What the dice show, from 1,000 to 90,999. Only the sender knows it. */
  dice: number;
  /** What goes along with the payment, for everybody to see. */
  sent: number;
  /** The secret, as the sender works it out and as your wallet does. */
  sender: number;
  wallet: number;
}
/** The dice of one throw, and those of the next. The first throw is always the same. */
export const next = (q: number): number => (q * 48271 + 11) % 2147483647;
export const FIRST = next(31);
export function roll(q: number): Throw {
  const dice = 1000 + (q % 90000), sent = power(BASE, dice);
  return { dice, sent, sender: power(PUBLIC, dice), wallet: power(sent, YOURS) };
}

/** So many boxes lie on the chain, and these of them were paid to one person. */
export const BOXES = 1000;
export const PAID: ReadonlySet<number> = (() => {
  const r = lcg(2026), at = new Set<number>();
  for (let i = 0; i < 9; i++) r();
  while (at.size < 10) at.add(Math.floor(r() * BOXES));
  return at;
})();
