/**
 * Market: twelve years of price as a wall of fire, and seven steps along it. Ported from #p-thesis in
 * docs/v7-mockups/pages/src/live.
 *
 * The first script of a page may weigh only so much, so this one has the stage and its title. The walk
 * along the wall, the feed and the sections below follow in the folder more. Their words stand in the static
 * file from the start.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Stage, type Place, type View } from "@/stage";
import type { Reading } from "./scene";

import.meta.glob("./stills/index.ts", { eager: true });
const More = React.lazy(() => import("./more"));
const scene = () => import("./scene");

/** What the second script says to the stage. */
export interface Top { /** the feed's year, for the wall */ data?: Reading; lede?: string; from?: string }
/** What the stage says to it: its newest picture, and who wants to hear of the next. */
export interface Frames { last?: [View, Place]; draw?: (v: View, place: Place) => void }

export default function Market() {
  const [top, tell] = React.useState<Top>({}), frames = React.useRef<Frames>({}).current;
  const onFrame = React.useCallback((...now: [View, Place]) => { frames.last = now; frames.draw?.(...now); }, [frames]);
  // made once: while its script is on the way, nothing may hand this part of the static file anything new
  const [more] = React.useState(() => <React.Suspense fallback={<p className="wrap src">loading…</p>}><More frames={frames} tell={tell} /></React.Suspense>);
  return (
    <div className="walk">
      <Stage id="thesis" screens={7} scene={scene} data={top.data} onFrame={onFrame}>
        <div className="crumb" />
        <h1 id="page-title" className="t intro"><span className="sr-only">Market: </span>The chart that <em>refuses to die.</em></h1>
        <p className="lede intro">{top.lede ?? "Twelve years of price as a wall of fire. Four times it nearly went out. Each time it stopped higher than the time before."}</p>
        <div className="dock">
          <span className="m low">Height is the price, and each step up is ten times more. {top.from ?? "CoinGecko, 26 Dec 2026"}</span>
          <span className="chip on intro">Scroll to walk through it ↓</span>
        </div>
      </Stage>
      {more}
    </div>
  );
}
