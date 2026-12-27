/**
 * FCMP++, at /future/protocol?p=fcmp: a spend hides among every output on the chain.
 * Ported from #fcmp in docs/v7-mockups/pages/src/protocols. The figures and the state are the facts of the day.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage, useStage } from "@/stage";
import { stillOf, type Pose } from "@/stage/stills";
import { Below, Dock, Kit, Said, Seg, States, css, simOf, spotOf, useStands } from "../protocols/kit";
import { figure, useFive } from "../protocols/lib/today";
import { DOTS, ringOf, words } from "./words";

import.meta.glob("./stills/index.ts", { eager: true });

const Sections = React.lazy(() => import("./sections"));
/** Part of the page and not of the sections: a plain module that comes after its page is taken for a scene. */
export { FACTS } from "./facts";
const SHOWS = ["both", "today", "after"];

/** Where the ring stands in a still, and how far it reaches from its middle. */
function ringIn(s: Pose | undefined, to: string): Record<string, string> {
  const [x, y] = spotOf(s, "middle") ?? [0, 9], [, top] = spotOf(s, "edge") ?? [0, 9];
  return { [`--x${to}`]: x.toFixed(4), [`--y${to}`]: y.toFixed(4), [`--r${to}`]: (y - top).toFixed(4) };
}
/** Where the picture stands still, the side that was not chosen steps back in it: the ring goes dark, or all that is round it. */
const Back = () => <div className="back" aria-hidden="true" style={css({ ...ringIn(stillOf("fcmp")?.wide, "w"), ...ringIn(stillOf("fcmp")?.tall, "t") })} />;

export default function Fcmp() {
  const five = useFive(), w = words(five), still = useStands(), set = useStage(), [mode, setMode] = React.useState(-1), n = ringOf(five) ?? 0;
  // the ring has room for so many lights; with other numbers the words stand alone
  const data = React.useMemo(() => ({ ring: n >= 3 && n <= 48 ? n : 0, dots: DOTS }), [n]);
  const pick = (i: number) => { set({ mode: i }); setMode(i); };
  const among = (id: string, or: string) => figure(five.of.fcmp, id)?.value ?? or;
  const said = [still ? "Both at once: the ring of today, and all that FCMP++ hides a spend among." : "Both in turn: first today, then FCMP++.", `Today a spend hides among ${among("ring", "a few outputs")}.`, `With FCMP++ a spend hides among ${among("set", "every output on the chain")}.`];
  return (
    <Kit data-shows={SHOWS[Math.max(0, mode)]}>
      <Stage id="fcmp" scene={() => import("./scene")} data={data}>
        <div className="crumb" />
        {still && mode > 0 ? <Back /> : null}
        <h1 id="page-title" className="t">{w.title}</h1>
        <p className="lede">{w.lede}</p>
        <States of={five.of.fcmp} when />
        {w.pins.map(([at, card]) => <Pin key={at} at={at}>{card}</Pin>)}
        <Dock says={w.says}>
          <Seg label="What the picture shows" of={[still ? "Both" : "Play both", "Today", "With FCMP++"]} at={Math.max(0, mode)} pick={pick} />
          <a className="btn" href={simOf("fcmp")}>Run the simulator →</a>
          <Said>{said[mode]}</Said>
        </Dock>
      </Stage>
      <Below><Sections five={five} /></Below>
    </Kit>
  );
}
