/**
 * updates/strength.ts — how strong the curves are, as the page draws it: the line a strength is held against, how long its bar is,
 * and how large the curves are, today and in the plan. The captions say that, and where one names no size there is none here.
 */

import type { Facts } from "./facts";

/** The strength that is asked for, in bits. */
export const LINE = 128;

/** Of a bar that is 200 bits long. */
export const share = (bits: number) => ({ width: `${Math.min(bits / 2, 100)}%` });
export const against = (bits: number) => (bits < LINE ? "under" : bits > LINE ? "over" : "at");

const figure = (caption: { text: string } | undefined, at: RegExp) => Number(at.exec(caption?.text ?? "")?.[1]) || null;
const BITS = /(\d+)-bit curves/;

/** How many outputs a ring has, and the size of the curves in bits. */
export const sizes = ({ brief }: Facts) => ({
  ring: figure(brief[0], /ring of (\d+)/),
  today: figure(brief[0], BITS),
  next: figure(brief[2], BITS),
});
