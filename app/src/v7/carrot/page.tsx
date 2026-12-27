/**
 * Carrot, at /future/protocol?p=carrot: keys that show some of a wallet and not all of it.
 * Ported from #carrot in docs/v7-mockups/pages/src/protocols. The levels, the figures and the state are the facts of the day.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage, useStage } from "@/stage";
import { Below, Dock, Kit, Said, Seg, States, simOf } from "../protocols/kit";
import { useFive } from "../protocols/lib/today";
import { STILL, levelAt, looksOf } from "./level";
import { words } from "./words";

import.meta.glob("./stills/index.ts", { eager: true });

const Sections = React.lazy(() => import("./sections"));
/** Part of the page and not of the sections: a plain module that comes after its page is taken for a scene. */
export { FACTS } from "./facts";

export default function Carrot() {
  const five = useFive(), tiers = five.of.carrot?.tiers ?? [], n = tiers.length, set = useStage();
  const looks = looksOf(tiers).join(), data = React.useMemo(() => ({ looks: looks.split(",").map(Number) }), [looks]);
  // the reader's choice, -1 for all in turn, and whose turn it is then
  const [mine, setMine] = React.useState<number>(), at = mine !== undefined && mine < n ? mine : -1;
  const first = levelAt(STILL, n), [turn, setTurn] = React.useState(first), shown = at < 0 ? turn : at, t = tiers[at], w = words(five, shown);
  const pick = (i: number) => { set({ level: i }); setMine(i); };
  return (
    <Kit data-away={at >= 0 && at !== first ? "" : undefined}>
      <Stage id="carrot" scene={() => import("./scene")} data={data} onFrame={(v) => { if (n) setTurn(levelAt(v.t, n)); }}>
        <div className="crumb" />
        <h1 id="page-title" className="t">{w.title}</h1>
        <p className="lede">{w.lede}</p>
        <States of={five.of.carrot} />
        {w.pins.map(([to, card]) => <Pin key={to} at={to}>{card}</Pin>)}
        <Dock>
          {n > 1 ? <Seg label="Which key" of={["All in turn", ...tiers.map((x) => x.name)]} at={at + 1} pick={(i) => pick(i - 1)} /> : null}
          <a className="btn" href={simOf("carrot")}>Run the simulator →</a>
          <Said>{mine === undefined ? "" : t ? `${t.name}: can ${t.can}.${t.cannot ? ` Can’t ${t.cannot}.` : ""}` : "All of them in turn."}</Said>
        </Dock>
      </Stage>
      <Below><Sections five={five} /></Below>
    </Kit>
  );
}
