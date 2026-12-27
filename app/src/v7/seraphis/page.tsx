/**
 * Seraphis, at /future/protocol?p=seraphis: the plan that FCMP++ and Jamtis came out of.
 * Ported from #seraphis in docs/v7-mockups/pages/src/protocols. The states and the figures are the facts of the day.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage } from "@/stage";
import { Below, Dock, Kit, States, pageOf, simOf } from "../protocols/kit";
import { useFive } from "../protocols/lib/today";
import { words } from "./words";

import.meta.glob("./stills/index.ts", { eager: true });

const Sections = React.lazy(() => import("./sections"));
/** Part of the page and not of the sections: a plain module that comes after its page is taken for a scene. */
export { FACTS } from "./facts";

export default function Seraphis() {
  const five = useFive(), w = words(five);
  return (
    <Kit>
      <Stage id="seraphis" scene={() => import("./scene")}>
        <div className="crumb" />
        <h1 id="page-title" className="t">{w.title}</h1>
        <p className="lede">{w.lede}</p>
        <States of={five.of.seraphis} />
        {w.pins.map(([at, card]) => <Pin key={at} at={at}>{card}</Pin>)}
        <Dock says={w.says}>
          <a className="btn pri" href={pageOf("fcmp")}>Go to FCMP++</a>
          <a className="btn" href={pageOf("jamtis")}>Go to Jamtis</a>
          <a className="btn" href={simOf("seraphis")}>Run the simulator →</a>
        </Dock>
      </Stage>
      <Below><Sections five={five} /></Below>
    </Kit>
  );
}
