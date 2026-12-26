/**
 * landing/LandingPage.tsx — Home. The first screen is the console; below it stand the network right now, the three doors, the
 * way in for a new reader, and what is new. The mockup is docs/v7-mockups/boot-home.html. The page has a chunk and a stylesheet
 * of its own, which its static file links (scripts/prerender.mjs).
 */
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { useNodePopulation } from "@/data/useNodePopulation";
import { PageShell } from "@/layout/PageShell";
import { useNear } from "./bits";
import { censusOf } from "./census";
import { Console } from "./Console";
import type { DoorFacts } from "./door-facts";
import { Doors, type Canvases } from "./Doors";
import { useFeeds } from "./feeds";
import { figuresOf, type Figures } from "./figures";
import { Learn } from "./Learn";
import { Newest } from "./Newest";
import { mempoolPicture, paint, treePicture, updatesPicture } from "./still";
import { Strip } from "./Strip";
import "./landing.css";

/** Draws the doors as still pictures, each again when what it shows or its box has changed. */
function useStill(canvases: React.MutableRefObject<Canvases>, f: Figures, door: DoorFacts): void {
  const [width, setWidth] = React.useState(0);
  React.useEffect(() => {
    const el = canvases.current.tree;
    if (!el || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, [canvases]);
  const { limitBytes, waiting, weights } = f;
  React.useEffect(() => paint(canvases.current.mempool, mempoolPicture(f)), [canvases, width, limitBytes, waiting, weights]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => paint(canvases.current.updates, updatesPicture(door)), [canvases, width, door]);
  React.useEffect(() => paint(canvases.current.tree, treePicture), [canvases, width]);
}

export function LandingPage() {
  const data = useMoneroLive();
  const f = React.useMemo(() => figuresOf(data), [data]);
  const census = censusOf(useNodePopulation().data);
  const orb = React.useRef<HTMLDivElement>(null);
  const canvases = React.useRef<Canvases>({ mempool: null, updates: null, tree: null });
  const doors = React.useRef<HTMLElement>(null);
  const { door, newest } = useFeeds(useNear(doors, 200));
  useStill(canvases, f, door);
  return (
    <PageShell width="wide" className="hm">
      <Console data={data} f={f} census={census} orb={orb} />
      <div className="h-home">
        <div className="h-wrap">
          <Strip f={f} census={census} />
          <Doors ref={doors} f={f} door={door} canvases={canvases} />
          <Learn door={door} />
          <Newest news={newest} />
        </div>
      </div>
    </PageShell>
  );
}
