/**
 * A payment in sealed letters, what three senders make of it, and the locks on its amounts. The numbers
 * are small, so that they can be read. No React and no page here: the gate runs this file in Node.
 *
 * All amounts are whole numbers of hundredths of an XMR.
 */
import { lcg } from "../random";
import { most } from "./facts";

export const HONEST = 0, TOO_MANY = 1, LESS_THAN_NOTHING = 2;
/** So many coins the second sender makes up, and so many the third one takes below zero. */
const MORE = 500, LESS = 300;

export interface Letters { in: [number, number]; pay: number; change: number; fee: number }

/** The payment with this number, as the sender writes it. */
export function letters(n: number, sender: number): Letters {
  const r = lcg(n * 3571 + 9);
  for (let i = 0; i < 9; i++) r();
  const a = Math.round((1 + r() * 18) * 100), b = Math.round((0.4 + r() * 7) * 100), fee = 1, rest = a + b - fee;
  const pay = Math.round(rest * (0.18 + 0.62 * r())), change = rest - pay;
  return sender === TOO_MANY ? { in: [a, b], pay, change: change + MORE, fee }
    : sender === LESS_THAN_NOTHING ? { in: [a, b], pay: rest + LESS, change: -LESS, fee }
    : { in: [a, b], pay, change, fee };
}

/* ── the locks ── */

const REST = 2_147_483_647n, G = 7n, H = 3_914_491n;
/** `b` to the power of `e`, of which only the rest after dividing by REST is kept. A power below zero is the one that makes it 1 again. */
function power(b: bigint, e: bigint): bigint {
  let x = 1n;
  for (e = ((e % (REST - 1n)) + REST - 1n) % (REST - 1n); e > 0n; e >>= 1n) {
    if (e & 1n) x = (x * b) % REST;
    b = (b * b) % REST;
  }
  return x;
}
/** Nobody can tell the amount from its lock, because a random number is in it as well. The fee has none: it is open. */
export const lock = (amount: number, random = 0): number => Number((power(G, BigInt(random)) * power(H, BigInt(amount))) % REST);
const times = (a: number, b: number): number => Number((BigInt(a) * BigInt(b)) % REST);

/** The random numbers of the letters. The sender picks the last one so that they are as much on both sides. */
const IN = [48_211, 90_017], PAY = 61_103, CHANGE = IN[0] + IN[1] - PAY;

export interface Weighed {
  /** The lock on each letter, and those of each side multiplied. */
  in: [number, number]; pay: number; change: number; fee: number;
  left: number; right: number;
  /** Do both sides weigh the same? Everybody can tell, from the locks alone. */
  level: boolean;
  /** Can the sender prove of each box that comes out that it holds no less than nothing, and no more than a box can? */
  proven: boolean;
}
export function weigh(l: Letters): Weighed {
  const a = lock(l.in[0], IN[0]), b = lock(l.in[1], IN[1]), pay = lock(l.pay, PAY), change = lock(l.change, CHANGE), fee = lock(l.fee);
  const left = times(a, b), right = times(times(pay, change), fee);
  return { in: [a, b], pay, change, fee, left, right, level: left === right, proven: [l.pay, l.change].every((x) => x >= 0 && x <= most.xmr * 100) };
}
