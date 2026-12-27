/**
 * landing/boot/state.ts — what the page needs to know of its stage: whether the boot runs, whether the storm for it is being made,
 * whether the orb and the doors are drawn by the stage, and whether there will be no stage at all. Kept outside of React's tree, so that the end of the boot does not draw the whole
 * page anew.
 */
import * as React from "react";
import { useIsoLayoutEffect } from "../bits";

export interface StageState {
  readonly boots: boolean;
  readonly made: boolean;
  readonly drawn: boolean;
  readonly none: boolean;
}
const REST: StageState = { boots: false, made: true, drawn: false, none: false };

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

/**
 * What the page shows of a feed. An answer waits for a free moment and redraws only what shows it. While the storm is made the page holds
 * still, so that nothing of it blocks for long, and what has come meanwhile shows after that.
 */
export function useCalm<T>(come: T): T {
  const made = React.useSyncExternalStore(hear, () => now.made, () => true);
  const last = React.useRef({ come, shown: come });
  const taken = made ? come : last.current.come;
  const soon = React.useDeferredValue(taken);
  const shown = made ? soon : last.current.shown;
  useIsoLayoutEffect(() => void (last.current = { come: taken, shown }));
  return shown;
}
