/**
 * Cuprate, at /future/protocol?p=cuprate: a second node that checks the same blocks.
 * Ported from #cuprate in docs/v7-mockups/pages/src/protocols. The release, the figures and the state are the facts of the day.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage } from "@/stage";
import { Below, Dock, Kit, States, simOf } from "../protocols/kit";
import { useFive } from "../protocols/today";
import { SITE } from "./facts";
import { words } from "./words";

import.meta.glob("./stills/index.ts", { eager: true });

const Sections = React.lazy(() => import("./sections"));

export default function Cuprate() {
  const five = useFive(), w = words(five);
  return (
    <Kit>
      <Stage id="cuprate" scene={() => import("./scene")}>
        <div className="crumb" />
        <h1 id="page-title" className="t">{w.title}</h1>
        <p className="lede">{w.lede}</p>
        <States of={five.of.cuprate} when />
        {w.pins.map(([at, card]) => <Pin key={at} at={at}>{card}</Pin>)}
        <Dock says="The blocks here are a picture, not live ones.">
          <a className="btn pri" href={simOf("cuprate")}>Run the simulator →</a>
          <a className="btn" href={SITE} target="_blank" rel="noopener noreferrer">{new URL(SITE).host} ↗</a>
        </Dock>
      </Stage>
      <Below><Sections five={five} /></Below>
    </Kit>
  );
}
