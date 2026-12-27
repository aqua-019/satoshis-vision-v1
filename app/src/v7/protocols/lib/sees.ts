/** What a level of access shows of a wallet, by what the facts say that it can do. Null where no picture fits. */
import type { Tier } from "./today";

export type Sees = "makes" | "finds" | "receives" | "sees" | "spends";
/** For each picture the words of a level that can do it, and those of one that says it cannot. No picture shows more than a level can do. */
const SHOWS: readonly (readonly [as: Sees, can: RegExp, cannot: RegExp])[] = [
  ["sees", /everything|balance/, /everything|balance|change|incoming|outgoing|amount|\bsent\b|\bspent\b/],
  ["finds", /likely|pick out/, /likely|pick out/],
  ["receives", /incoming|amounts?/, /incoming|received|\bamounts?\b(?! (?:spent|sent))/],
  ["makes", /address/, /address/],
];

const MOVES = /\b(?:spend(?:ing)?|send(?:ing)?|sign(?:ing)?|mov(?:e|ing))\b/, A_SPEND = /\b(?:every|each|any|all|its|their|the|a|see|watch|view|follow) (?:spend|send)(?:ing)?\b/g;
/** Whether a level can move coins. To "see every spend" is not that. Null where the words can mean both. */
function moves(can: string, cannot: string): boolean | null {
  if (MOVES.test(cannot)) return false;
  if (/\bdo everything\b|\beverything,? and (?:also )?(?:spend|send|sign|move)\b/.test(can)) return SHOWS[0][2].test(cannot) ? null : true;
  return MOVES.test(can.replace(A_SPEND, "")) ? null : false;
}

export function sees(t: Tier): Sees | null {
  // "everything, but not spend": what stands after the "but" it cannot do
  const [, can, but = ""] = /^(.*?)(\b(?:but|except|without|not|never|no)\b.*)?$/s.exec(t.can.toLowerCase())!, cannot = `${but} ${t.cannot.toLowerCase()}`, spends = moves(can, cannot);
  return spends ? "spends" : spends === null ? null : SHOWS.find(([, yes, no]) => yes.test(can) && !no.test(cannot))?.[0] ?? null;
}
