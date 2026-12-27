/** What a level of access shows of a wallet, by what the facts say that it can do. Null where no picture fits. */
import type { Tier } from "./today";

export type Sees = "makes" | "finds" | "receives" | "sees" | "spends";
/** For each picture the words of a level that can do it, and those of one that says it cannot. No picture shows more than a level can do. */
const SHOWS: readonly (readonly [as: Sees, can: RegExp, cannot?: RegExp])[] = [
  ["spends", /\bspend(?:ing)?\b/, /\bspend(?:ing)?\b/],
  ["sees", /everything|balance/, /everything|balance|change|incoming|outgoing|amount|\bsent\b|\bspent\b/],
  ["finds", /likely|pick out/],
  ["receives", /incoming|amounts?/, /incoming|received|\bamounts?\b(?! (?:spent|sent))/],
  ["makes", /address/, /address/],
];

export function sees(t: Tier): Sees | null {
  // "everything, but not spend": what stands after the "but" it cannot do
  const [, can, but = ""] = /^(.*?)(\b(?:but|except|without|not|never|no)\b.*)?$/s.exec(t.can.toLowerCase())!, cannot = `${but} ${t.cannot.toLowerCase()}`;
  return SHOWS.find(([, yes, no]) => yes.test(can) && !no?.test(cannot))?.[0] ?? null;
}
