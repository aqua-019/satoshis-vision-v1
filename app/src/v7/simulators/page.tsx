/**
 * The wall of the 21 simulators. Ported from #simulators in docs/v7-mockups/pages/src/learn.
 *
 * It also stands where /learn/sim is asked for a simulator that there is none of: then `asked` is what
 * the address said.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { flushSync } from "react-dom";
import { Stage, useStage, type View } from "@/stage";
import { quiet } from "@/stage/host";
import { PROTOCOL_GROUP_ORDER } from "@/views/protocol-meta";
import { HUES, SIMS } from "../sim/list";
import { FIRST, SCREENS, corners, screen } from "./screens";

import.meta.glob("./stills/index.ts", { eager: true });

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export default function Simulators({ asked }: { asked?: string }) {
  const [sel, setSel] = React.useState(FIRST), [near, setNear] = React.useState(false), [read, setRead] = React.useState(true);
  const view = React.useRef<View>(), run = React.useRef<HTMLAnchorElement>(null), ring = React.useRef<SVGPolygonElement>(null), cut = React.useRef(false), set = useStage();
  const sim = SIMS[sel];

  /** Where the picture stands still no other screen can light up, so a line goes round the one that is picked. */
  const mark = () => {
    const v = view.current, el = ring.current;
    if (v && !v.moving && (quiet() || cut.current)) el?.setAttribute("points", corners(sel).map((p) => (v.project(p) ?? [-9, -9]).map(Math.round).join()).join(" "));
    else if (el?.hasAttribute("points")) el.removeAttribute("points");
  };
  useIsoLayoutEffect(mark);
  /** Where the scene or the engine does not come, the still stays as well. */
  const load = () => {
    const both = Promise.all([import("./scene"), import("@/stage/engine")]);
    both.catch(() => { cut.current = true; mark(); });
    return both.then(([made]) => made);
  };

  /** `aloud`: from the picture. A link of the list says by itself what the card says. */
  const pick = (k: number, aloud: boolean) => { set({ sel: k }); setSel(k); setRead(aloud); };
  /** The screen that the pointer is on, or -1. */
  const under = (e: React.MouseEvent): number => {
    const box = e.currentTarget.getBoundingClientRect(), v = view.current;
    let k = -1, far = 70;
    if (v && !(e.target as Element).closest(".pin, .dock, h1, .lede")) for (let i = 0; i < SCREENS; i++) {
      const s = v.project(screen(i).at), d = s ? Math.hypot((s[0] - e.clientX + box.left) * 0.7, s[1] - e.clientY + box.top) : far;
      if (d < far) { far = d; k = i; }
    }
    return k;
  };
  const point = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return;
    const k = under(e);
    // at once, so that a click right after it finds it picked
    flushSync(() => { setNear(k >= 0); if (k >= 0 && k !== sel) pick(k, true); });
  };
  /** A finger picks first. The one that is lit opens, because the way to the button leads over other screens. */
  const press = (e: React.MouseEvent) => {
    const k = under(e);
    if (k === sel) run.current?.click();
    else if (k >= 0) pick(k, true);
  };

  return (
    <>
      <div className="wall" data-near={near || undefined} onPointerMove={point} onClick={press}>
        <Stage id="simulators" scene={load} onFrame={(v) => { view.current = v; mark(); }}>
          <div className="crumb" />
          <svg className="ring" aria-hidden="true"><polygon ref={ring} stroke={HUES[sim.group][0]} /></svg>
          {asked === undefined
            ? <h1 id="page-title" className="t">Twenty-one machines <em>you can touch.</em></h1>
            : <><h1 id="page-title" className="t">There is no machine <em>by that name.</em></h1><p className="lede" role="alert">You asked for “{asked}”. These are the 21 that there are.</p></>}
          <div className="pin" style={{ "--pin": HUES[sim.group][0] } as React.CSSProperties} aria-live={read ? "polite" : "off"}>
            <span className="m">{sim.what}</span><b>{sim.name}</b><p>{sim.line}</p>
            <a ref={run} className="btn" href={sim.href}>Run it →<span className="sr-only"> {sim.name}</span></a>
          </div>
          <div className="dock"><span className="chip model">Models, not live data</span><span className="m mut">Point at a screen</span></div>
        </Stage>
      </div>
      <div className="wrap">
        <section className="b">
          <div className="sh"><div><h2 className="t">All of them, <em>by what they explain</em></h2></div></div>
          <div className="simlist">
            {PROTOCOL_GROUP_ORDER.map((group) => (
              <section key={group} style={{ "--c": HUES[group][0] } as React.CSSProperties}>
                <h3>{group}</h3>
                <div>
                  {SIMS.map((s, i) => s.group === group ? (
                    <a key={s.id} href={s.href} onPointerEnter={() => pick(i, false)} onFocus={() => pick(i, false)}><b>{s.name}</b><span>{s.what}</span><p>{s.line}</p></a>
                  ) : null)}
                </div>
              </section>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
