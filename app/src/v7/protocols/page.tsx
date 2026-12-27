/**
 * Protocols, at /future/protocol: five names, and how they fit. An address with `?p=` that names none of the five leads here, too.
 * Ported from #protocols in docs/v7-mockups/pages/src/protocols. The states, the lines and the fork are the facts of the day.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { Stage } from "@/stage";
import { stillOf } from "@/stage/stills";
import type { Place, View } from "@/stage/types";
import { R } from "../../../scripts/routes.mjs";
import { Below, Checked, HUE, IDS, Kit, NAME, css, pageOf, spotOf, useDraws } from "./kit";
import { tiesOf } from "./lib/ties";
import { lockOf, useFive, useFork, type Id } from "./lib/today";
import { words } from "./words";

import.meta.glob("./stills/index.ts", { eager: true });

const Sections = React.lazy(() => import("./sections"));
/**
 * One and the same element each time, so that facts which come early do not reach into the static page from above: React would
 * throw away what it has not taken over yet, and draw it anew (its error 421). The sections ask for the facts themselves.
 */
const BELOW = <Below><Sections /></Below>;

/** Where a place of the still stands, from the middle of the stage, in widths and heights of the picture. The static page has the names there. */
function spot(id: string, under = ""): React.CSSProperties | undefined {
  const at = spotOf(stillOf("protocols")?.wide, id);
  return at ? css({ "--x": at[0].toFixed(4), "--y": at[1].toFixed(4), "--n": under.length }) : undefined;
}

export default function Protocols() {
  const five = useFive(), { fork } = useFork(), w = words(five), names = React.useRef<HTMLDivElement>(null);
  const [query] = useSearchParams(), asked = query.get("p");
  const data = React.useMemo(() => ({ ties: tiesOf(five), lock: lockOf(five.of.jamtis) }), [five]), { ties } = data;
  // where nothing is drawn the still stays, and its lines are those of the day on which it was taken
  const other = String(stillOf("protocols")?.wide.places?.ties ?? ties) !== String(ties), draws = useDraws(other ? String(ties) : null), older = other && !draws;

  /** Each name goes with what it names, stays in the picture, and over the dock. If that takes it up onto the picture, it gets a plate. On the still they stand by the stylesheet. */
  const follow = (v: View, place: Place) => {
    const all = names.current!, foot = (all.nextElementSibling as HTMLElement).offsetTop - 8;
    for (const el of all.children as HTMLCollectionOf<HTMLElement>) {
      const p = v.moving ? place(el.dataset.name!) : null, at = p && v.project(p);
      el.toggleAttribute("data-low", !!at && at[1] + el.offsetHeight - foot > 24);
      el.style.transform = at ? `translate(${(Math.max(28, Math.min(at[0], v.w - el.offsetWidth - 16)) - el.offsetLeft).toFixed(1)}px, ${(Math.min(at[1], foot - el.offsetHeight) - el.offsetTop).toFixed(1)}px)` : "";
    }
  };
  return (
    <Kit>
      <Stage id="protocols" scene={() => import("./scene")} data={data} onFrame={follow}>
        <div className="crumb" />
        <h1 id="page-title" className="t">{w.title}</h1>
        {asked && !IDS.includes(asked as Id)
          ? <p className="lede unknown" role="alert">Nothing here is called <bdi>{asked.length > 40 ? `${asked.slice(0, 40)}…` : asked}</bdi>. These are the five.</p>
          : <p className="lede">{w.lede}</p>}
        <div className="names" ref={names}>
          {IDS.map((id) => <a key={id} className="name" href={pageOf(id)} data-name={id} style={{ ...css({ "--c": HUE[id] }), ...spot(id, five.of[id]?.state) }}><b>{NAME[id]}</b>{five.of[id] ? <span className="m">{five.of[id].state}</span> : null}</a>)}
          <span className="name fork" data-name="gate" style={spot("gate", fork?.label)}><b>The next fork</b>{fork ? <span className="m">{fork.label}</span> : null}</span>
        </div>
        <div className="dock">
          <a className="btn pri" href={pageOf("fcmp")}>Start with FCMP++</a>
          <a className="btn" href={R.FUTURE}>Back to Updates</a>
          <Checked at={five.checkedAt} />
          {older ? <span className="m low">The lines are those of an earlier day.</span> : <>
            {ties.includes(2) ? <span className="key"><i />on its way</span> : null}
            {ties.includes(1) ? <span className="key dash"><i />leaning that way</span> : null}
          </>}
        </div>
      </Stage>
      {BELOW}
    </Kit>
  );
}
