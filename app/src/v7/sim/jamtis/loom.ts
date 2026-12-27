/**
 * The sums of Address loom, without React: to which part of an address a character belongs, how the characters
 * stand in the drawing below, and what each key can do. The lengths are those of the daily facts.
 */
import type { Table } from "./keys";

/** The colour of each part. The first three are the mockup's, and today there are three. In the cloth they are the light of scene.ts. */
export const COLOURS = ["#FFC98A", "#B99BFF", "#8CFFB8", "#7FC4FF", "#FF9DB0", "#F1E38A", "#7FE3E6", "#DDD6E8"];

/** For each character of an address the number of the part that it belongs to. */
export const characters = (lengths: readonly number[]): number[] => lengths.flatMap((n, k) => Array<number>(n).fill(k));
/** One number for all the lengths. The scene hands it back, and so the page knows whether the picture shows this address. */
export const mark = (lengths: readonly number[]): number => lengths.reduce((a, n) => (a * 1009 + n) % 999983, 7);

/** The drawing: so many characters in a line, from 700 px on and below that. */
export const LINE = { wide: 124, slim: 50 };
/** How wide its box is for its height. */
export const shape = (n: number, line: number): string => `${line} / ${1.5 * Math.ceil(n / line)}`;

/**
 * What each of the five keys of today can do, as section 5.6 of tevador's draft has it. `Find received` knows the wallet's
 * addresses when it sees them, but it can't make one: the public keys for that belong to the other levels. The mockup has a yes there.
 */
export const TABLE: Table = {
  keys: ["Address generator", "Find received", "View received", "View all", "Master"],
  does: [["Make addresses", 0, 1], ["Find what came in", 1], ["See the amounts", 2], ["See the balance", 3], ["Spend", 4]],
  partly: { what: "Find what came in", says: "likely ones" },
};
