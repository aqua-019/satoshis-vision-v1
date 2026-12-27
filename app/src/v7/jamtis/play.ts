/**
 * The example at work. A character changes when the reader picks one, or when the button is pressed, and by itself every few
 * seconds while things move. The rings of the picture and the letters in the page both start from the same change.
 */
import * as React from "react";
import { usePageActive } from "@/design/usePageActive";
import { useReducedMotion } from "@/design/useReducedMotion";
import { useStage } from "@/stage";
import { BEAT, change, start, told, type At, type Lock } from "./lock";

export interface Play {
  readonly at: At;
  /** The reader changes the character at `i`, or any. */
  readonly turn: (i?: number) => void;
  /** What the reader's last change did, to be read out. */
  readonly says: string;
}

/** `clock` is the time of the picture. */
export function usePlay(lock: Lock, clock: React.RefObject<number>): Play {
  const set = useStage(), calm = useReducedMotion(), here = usePageActive();
  const [now, setNow] = React.useState(() => ({ lock, at: start(lock), says: "" }));
  // with other facts it is another address
  const { at, says } = React.useMemo(() => (now.lock === lock ? now : { at: start(lock), says: "" }), [now, lock]);
  const next = (i?: number, mine?: boolean) => { const to = change(lock, at, i); setNow({ lock, at: to, says: mine ? told(lock, at, to) : says }); };

  React.useLayoutEffect(() => { set({ n: at.n, hot: at.hot, since: at.n ? clock.current ?? 0 : 0 }); }, [at]);
  React.useEffect(() => {
    if (calm || !here || !lock.shown || window.__still) return;
    const id = setTimeout(next, BEAT * 1000);
    return () => clearTimeout(id);
  }, [calm, here, at]);
  return { at, says, turn: (i) => { if (lock.shown) next(i, true); } };
}
