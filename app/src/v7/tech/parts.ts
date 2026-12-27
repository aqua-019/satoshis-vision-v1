/**
 * The bytes of the payment as the page counts, colours and names them. Its random numbers are those of the stage's
 * rng, from the site's own generator: every page has that one already, and the stage's helpers can come with the scene.
 */
import { mulberry32 as rng } from "@/design/prng";
import { KINDS, runs, towers, type Part } from "./bytes";
import type { Payment } from "./scene";

const RUNS = runs(rng(153));
/** Of each byte what it is, as a place in KINDS, and its value. */
export const KIND = RUNS.flatMap((r) => r.values.map(() => r.kind)), VALUE = RUNS.flatMap((r) => r.values);
export const PICTURE: Payment = { runs: towers(RUNS) };

export const HUE: Record<Part, string> = { s: "#B99BFF", a: "#FFC46B", r: "#6FE8C4", o: "#F5EFE6" };
export const ASK: Record<Part, string> = { s: "Who paid", a: "How much", r: "To whom", o: "In the open" };
export const bytesOf = (part: Part): number => KIND.filter((k) => KINDS[k][1] === part).length;

export const whole = (n: number): string => Math.round(n).toLocaleString("en-US");
