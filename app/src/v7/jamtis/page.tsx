/**
 * Jamtis, at /future/protocol?p=jamtis: an address whose beginning tells whether the rest of it is right.
 * Ported from #jamtis in docs/v7-mockups/pages/src/protocols. The parts, the levels and the state are the facts of the day.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage } from "@/stage";
import { Below, Dock, Kit, Said, States, simOf } from "../protocols/kit";
import { dayAndTime, useFive } from "../protocols/today";
import { usePlay } from "./play";
import { lockOf, words } from "./words";

import.meta.glob("./stills/index.ts", { eager: true });

const Sections = React.lazy(() => import("./sections"));

export default function Jamtis() {
  const five = useFive(), w = words(five), { from, to, shown, all } = lockOf(five.of.jamtis);
  const lock = React.useMemo(() => ({ from, to, shown, all }), [from, to, shown, all]);
  const clock = React.useRef(0), play = usePlay(lock, clock), { at, says, turn } = play;
  const check = at.letters.slice(from, to).join("").replace(/.{5}(?=.)/g, "$& ");
  return (
    <Kit data-said={says ? "" : undefined}>
      <Stage id="jamtis" scene={() => import("./scene")} data={lock} onFrame={(v) => { clock.current = v.t; }}>
        <div className="crumb" />
        <h1 id="page-title" className="t">{w.title}</h1>
        <p className="lede">{w.lede}</p>
        <States of={five.of.jamtis} when />
        {w.pins.map(([to, card]) => <Pin key={to} at={to}>{card}{to === "check" && says ? <p className="reads" aria-hidden="true">Now {check}</p> : null}</Pin>)}
        <Dock says={<>Not a real address. The figures are from the daily check of <time dateTime={five.checkedAt}>{dayAndTime(five.checkedAt)}</time>.</>}>
          {shown ? <button type="button" className="btn pri" onClick={() => turn()}>Change one character</button> : null}
          <a className="btn" href={simOf("jamtis")}>Run the simulator →</a>
          <Said>{says}</Said>
        </Dock>
      </Stage>
      <Below><Sections five={five} lock={lock} play={play} /></Below>
    </Kit>
  );
}
