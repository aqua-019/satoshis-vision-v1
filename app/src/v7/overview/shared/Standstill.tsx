/**
 * A stage's second state, for every reader whose stage stands still: reduced motion, saved data, no
 * WebGL2. The stage's own still shows the first state alone, so this lies over it, under the lines of the
 * pins, once the state is asked for. take-stills.mjs takes it as it takes the still of a Photo, once for
 * wide and once for tall screens.
 */
import * as React from "react";
import { createPortal } from "react-dom";
import { Photo, type Scene, type View } from "@/stage";
import { TALL } from "@/stage/stills";

/** Which state of the picture is shown. A Photo is told by its data, the stage by useStage(). `back`: the camera stands so many times as far. */
export interface Shown { mode: number; back?: number }

/** As far as the camera steps back on the narrowest stage. */
const BACK = 2.1;

export function Standstill<D extends object>({ stage, on, scene, data }: { stage: string; on: boolean; scene: () => Promise<{ default: () => Scene<D | undefined> }>; data: D }) {
  const [live, setLive] = React.useState<Element | null>(null);
  React.useEffect(() => setLive(document.querySelector(`[data-stage="${stage}"] > .live`)), [stage]);
  if (!live || !(on || window.__still)) return null;
  const both = !!window.__still, tall = matchMedia(TALL).matches;
  return createPortal(
    <>
      {both || !tall ? <Photo id={`${stage}-2`} scene={scene} data={data} alt="" /> : null}
      {both || tall ? <div style={both ? { position: "absolute", width: 534, height: 668 } : undefined}><Photo id={`${stage}-2-narrow`} scene={scene} data={{ ...data, back: BACK }} alt="" /></div> : null}
    </>,
    live,
  );
}

/**
 * Without scripts nothing can be switched. So in the place of the buttons stands which state the picture shows, and under it the
 * other one, in the words that are read out when it is asked for.
 */
export const Told = ({ page, shown, other }: { page: string; shown: string; other: string }) =>
  <noscript dangerouslySetInnerHTML={{ __html: `<style>.p-${page} .seg{display:none}</style><p class="m">Shown: ${shown}</p><p class="told">${other}</p>` }} />;

/** Whether the stage stands still, as its `onFrame` says it. The page renders only when that changes. */
export function useStandstill(): [still: boolean, onFrame: (v: View) => void] {
  const [still, set] = React.useState(false), was = React.useRef(false);
  const onFrame = React.useCallback((v: View) => {
    if (was.current === !v.moving) return;
    was.current = !v.moving;
    set(was.current);
  }, []);
  return [still, onFrame];
}
