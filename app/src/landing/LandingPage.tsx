/**
 * landing/LandingPage.tsx — Home. The first screen is the console; below it stand the network right now, the three doors, the
 * way in for a new reader, and what is new. The mockup is docs/v7-mockups/boot-home.html. The page has a chunk and a stylesheet
 * of its own, which its static file links (scripts/prerender.mjs).
 */
import * as React from "react";
import { useLocation } from "react-router-dom";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { useNodePopulation } from "@/data/useNodePopulation";
import { PageShell } from "@/layout/PageShell";
import { useIsoLayoutEffect, useNear } from "./bits";
import type { Live } from "./boot/engine";
import { Stage } from "./boot/Stage";
import { useStage } from "./boot/state";
import { censusOf, nodesOf } from "./census";
import { Console } from "./Console";
import type { DoorFacts } from "./door-facts";
import { Doors, type Canvases } from "./Doors";
import { useFeeds } from "./feeds";
import { BARS, figuresOf, type Figures } from "./figures";
import { Learn } from "./Learn";
import { Newest } from "./Newest";
import { mempoolPicture, paint, treePicture, updatesPicture } from "./still";
import { Strip } from "./Strip";
import "./landing.css";

/**
 * The doors as still pictures, once they come near, each drawn again when what it shows or its box has changed. The stage puts its own in
 * their place.
 */
function Stills({ canvases, near, f, door }: { canvases: React.MutableRefObject<Canvases>; near: boolean; f: Figures; door: DoorFacts }) {
  const drawn = useStage().drawn || !near;
  const [width, setWidth] = React.useState(0);
  React.useEffect(() => {
    const el = canvases.current.tree;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, [canvases]);
  const { limitBytes, next, weights } = f;
  React.useEffect(() => void (drawn || paint(canvases.current.mempool, mempoolPicture(f))), [canvases, drawn, width, limitBytes, next, weights]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => void (drawn || paint(canvases.current.updates, updatesPicture(door))), [canvases, drawn, width, door]);
  React.useEffect(() => void (drawn || paint(canvases.current.tree, treePicture)), [canvases, drawn, width]);
  return null;
}

/** The address may name a place on Home. The router does not go there by itself, and the browser only where it found the static page. */
function useNamedPlace(): void {
  const { hash, key } = useLocation();
  useIsoLayoutEffect(() => {
    const at = hash && hash === window.location.hash ? document.getElementById(hash.slice(1)) : null;
    if (at?.closest(".hm") && !at.matches(":target")) at.scrollIntoView();
  }, [hash, key]);
}

export function LandingPage() {
  useNamedPlace();
  // An answer waits for a free moment and redraws only what shows it. Otherwise it would hold up the page while the boot is made.
  const data = React.useDeferredValue(useMoneroLive());
  const f = React.useMemo(() => figuresOf(data), [data]);
  const nodes = useNodePopulation();
  const answer = React.useDeferredValue(nodes.data);
  const phase = React.useDeferredValue(nodes.status);
  const census = React.useMemo(() => censusOf(answer, phase), [answer, phase]);
  const orb = React.useRef<HTMLDivElement>(null);
  const glow = React.useRef<HTMLSpanElement>(null);
  const canvases = React.useRef<Canvases>({ mempool: null, updates: null, tree: null });
  const doors = React.useRef<HTMLElement>(null);
  const near = useNear(doors, 200);
  const { door, newest } = useFeeds(near);
  const live = React.useMemo<Live>(
    () => ({
      nodes: nodesOf(answer),
      waiting: f.waiting,
      next: f.next,
      limit: f.limitBytes,
      blocks: hasData(data.status.blocks) ? data.blocks.slice(0, BARS).map((b) => ({ height: b.height, bytes: b.sizeKB * 1000 })) : [],
      door,
    }),
    [answer, f, data, door],
  );
  return (
    <PageShell width="wide" className="hm">
      <Console data={data} f={f} census={census} orb={orb} glow={glow} />
      <div className="h-home">
        <div className="h-wrap">
          <Strip status={data.status} f={f} census={census} />
          <Doors ref={doors} status={data.status} f={f} door={door} canvases={canvases} />
          <Learn door={door} />
          <Newest news={newest} />
        </div>
      </div>
      <Stills canvases={canvases} near={near} f={f} door={door} />
      {/* last, because it needs the elements of all the others */}
      <Stage slot={orb} doors={canvases} glow={glow} live={live} />
    </PageShell>
  );
}
