/** What a level of access shows of a wallet, by what the facts say that it can do. Null where no picture fits. */
import type { Tier } from "./today";

export type Sees = "makes" | "finds" | "receives" | "sees" | "spends";
export function sees(t: Tier): Sees | null {
  const can = t.can.toLowerCase();
  if (/\bspend(ing)?\b/.test(can)) return "spends";
  if (/everything|balance/.test(can)) return "sees";
  if (/likely|pick out/.test(can)) return "finds";
  if (/incoming|amounts?/.test(can)) return "receives";
  return /address/.test(can) ? "makes" : null;
}
