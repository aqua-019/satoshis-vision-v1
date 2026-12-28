/**
 * The moving picture of a page, and the small ones in its sections.
 *
 *   <Stage id="node" scene={() => import("./scene")} data={d}>
 *     <h1 id="page-title">…</h1> … <Pin at="tip">…</Pin>
 *   </Stage>
 *
 * One Stage on a page. Its still stands in the static file; the rest is in host.ts.
 */
import * as React from "react";
import { observeDrawable } from "@/design/usePageActive";
import { useReducedMotion } from "@/design/useReducedMotion";
import { dial, hold, open, photo, quiet, tell, type Open, type Pinned } from "./host";
import { TALL, markOf, stillOf } from "./stills";
import type { Own, Place, Scene, View } from "./types";

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
const Pins = React.createContext<Set<Pinned> | null>(null);

type Load<D> = () => Promise<{ default: () => Scene<D> | Own }>;

export interface StageProps<D> {
  id: string;
  scene: Load<D>;
  /** Built into the picture. When it changes, the scene is built again: give it only what the picture shows. */
  data?: D;
  /** Above 1 the stage stays while so many screens are scrolled, and `scroll` runs from 0 to 1. */
  screens?: number;
  /** After each picture, and once for the still: for labels that follow a place of the scene. */
  onFrame?: (v: View, place: Place) => void;
  className?: string;
  children?: React.ReactNode;
}

export function Stage<D = undefined>({ id, scene, data, screens = 1, onFrame, className, children }: StageProps<D>) {
  const box = React.useRef<HTMLDivElement>(null);
  const rec = React.useRef<Open | null>(null);
  const [pins] = React.useState(() => new Set<Pinned>());
  // read again when the reader changes the setting; host.ts asks for itself what holds now
  const calm = useReducedMotion();
  const { wide, tall } = stillOf(id) ?? {};

  useIsoLayoutEffect(() => {
    const el = box.current!;
    if (rec.current?.id !== id) rec.current = { id, box: el, live: el.children[0] as HTMLElement, leads: el.children[1] as SVGSVGElement, run: screens > 1 ? el.parentElement : null, pins, load: scene, data, onFrame };
    return open(rec.current);
  }, [id, calm]);
  useIsoLayoutEffect(() => {
    const r = rec.current!;
    r.load = scene; r.onFrame = onFrame;
    tell(r, data);
  });

  const stage = (
    <div ref={box} className={"stage" + (className ? " " + className : "")} data-stage={id}>
      <div className="live">
        {wide ? (
          <picture>
            {tall ? <source media={TALL} srcSet={tall.src} width={tall.w} height={tall.h} /> : null}
            <img src={wide.src} width={wide.w} height={wide.h} alt="" {...{ fetchpriority: "high" }} />
          </picture>
        ) : null}
      </div>
      <svg className="leads" aria-hidden="true" />
      <div className="over"><Pins.Provider value={pins}>{children}</Pins.Provider></div>
    </div>
  );
  return screens > 1 ? <div className="run" style={{ "--screens": screens } as React.CSSProperties}>{stage}</div> : stage;
}

/** A card with a line to a place of the scene. The place is a name in the scene's `places`. */
export function Pin({ at, className, children, ...rest }: { at: string } & React.HTMLAttributes<HTMLDivElement>) {
  const pins = React.useContext(Pins);
  const el = React.useRef<HTMLDivElement>(null);
  useIsoLayoutEffect(() => (pins && el.current ? hold(pins, { at, el: el.current }) : undefined), [pins, at]);
  return <div ref={el} {...rest} className={"pin" + (className ? " " + className : "")} data-pin={at}>{children}</div>;
}

/** `const set = useStage(); set({ mode: 2 })`: the scene's `state` has it in the next picture, and nothing renders. */
export const useStage = (): ((set: Record<string, number>) => void) => dial;

/**
 * A small scene in a section. Its still stands in the static file. When its data are others than
 * those of the still, the one engine draws it once more, off the screen and when it is seen.
 */
export function Photo<D = undefined>({ id, scene, data, alt, className }: { id: string; scene: Load<D>; data?: D; alt: string; className?: string }) {
  const img = React.useRef<HTMLImageElement>(null);
  const load = React.useRef(scene);
  load.current = scene;
  const calm = useReducedMotion();
  const [made, setMade] = React.useState<{ mark: string; src: string } | null>(null);
  const still = stillOf(id), mark = React.useMemo(() => markOf(data), [data]);

  React.useEffect(() => {
    const el = img.current, one = window.__still;
    if (!el || quiet() || made?.mark === mark || (!one && still?.data === mark)) return;
    let off = () => {}, wanted = true;
    off = observeDrawable(el, (seen) => {
      if (!seen) return;
      off();
      const pr = one?.pr ?? still?.pr ?? 1, [w, h] = one || !still ? [el.clientWidth, el.clientHeight] : [still.wide.w / pr, still.wide.h / pr];
      photo(load.current as Open["load"], data, w, h, pr).then(
        (src) => {
          if (!src || !wanted) return;
          if (one) (window.__stills ??= {})[id] = { w, h, data: mark };
          setMade({ mark, src });
        },
        (e) => console.error(`photo ${id}: ${e instanceof Error ? e.message : String(e)}`),
      );
    });
    return () => { wanted = false; off(); };
  }, [id, mark, calm]);

  return (
    <img
      ref={img} className={"photo" + (className ? " " + className : "")} data-photo={id} alt={alt} loading="lazy"
      src={made?.mark === mark ? made.src : still?.wide.src} width={still?.wide.w} height={still?.wide.h}
    />
  );
}
