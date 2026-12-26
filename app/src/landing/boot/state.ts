/**
 * landing/boot/state.ts — what the small parts of Home need to know of its stage: whether the boot runs, and whether the orb and the doors
 * are drawn by the stage. Kept outside of React's tree, so that the end of the boot does not draw the whole page anew.
 */
import * as React from "react";

export interface StageState {
  readonly boots: boolean;
  readonly drawn: boolean;
}
const REST: StageState = { boots: false, drawn: false };

let now = REST;
const heard = new Set<() => void>();
export function setStage(change: Partial<StageState>): void {
  now = { ...now, ...change };
  for (const tell of heard) tell();
}
const hear = (tell: () => void) => {
  heard.add(tell);
  return () => void heard.delete(tell);
};
export const useStage = (): StageState => React.useSyncExternalStore(hear, () => now, () => REST);
