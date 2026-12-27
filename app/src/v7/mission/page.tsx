/**
 * Mission: a meadow at night with one clover of four leaves, and below it what the site asks your
 * browser for, six promises, its generations, and the ways to keep it open.
 * Ported from #mission in docs/v7-mockups/pages/src/about.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { RootBoundary } from "@/design/RootBoundary";
import { lazyWithRetry } from "@/nav/usePrefetch";
import { Stage, useStage, type Place, type View } from "@/stage";
import * as facts from "./facts";

import.meta.glob("./stills/index.ts", { eager: true });

/** So many the scene draws. */
const CLOVERS = "1,602";

/**
 * The static file has all of it. A script of its own, so that the picture does not wait for it. The facts come from
 * here, because verify-stage takes every other script that holds a .ts file of this folder for the scene.
 */
const Below = lazyWithRetry("mission", () => import("./below"));

/** The meadow. The lucky clover answers as far as its leaves reach, and no other one does. */
function Meadow() {
  const [found, setFound] = React.useState(false);
  const set = useStage(), ring = React.useRef<HTMLElement>(null), spot = React.useRef([0, 0, 0]), over = React.useRef(false);

  const follow = (v: View, place: Place) => {
    const p = place("lucky"), a = p && v.project(p), b = p && v.project([p[0] + 21, p[1], p[2]]);
    const [x, y, r] = (spot.current = a && b ? [a[0], a[1], Math.abs(b[0] - a[0])] : [0, 0, 0]);
    ring.current!.style.cssText = `transform: translate(${x}px, ${y}px); --r: ${r}px`;
    // the moving picture lights the clover up; a still cannot, and has a ring instead
    ring.current!.toggleAttribute("data-still", !v.moving);
  };
  const hit = (e: React.MouseEvent) => {
    const o = e.currentTarget.getBoundingClientRect(), [x, y, r] = spot.current;
    return !(e.target as Element).closest("a, button") && Math.hypot(e.clientX - o.left - x, e.clientY - o.top - y) < r;
  };
  const show = (yes: boolean) => { setFound(yes); set({ found: +yes }); };

  return (
    <div
      onPointerMove={(e) => { const now = hit(e); if (now === over.current) return; over.current = now; set({ over: +now }); e.currentTarget.style.cursor = now ? "pointer" : ""; }}
      onClick={(e) => { if (hit(e)) show(true); }}
    >
      <Stage id="mission" scene={() => import("./scene")} onFrame={follow}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Nothing here <em>is for sale.</em></h1>
        <p className="lede">An open field: no gate, no ticket, and nobody counts who walks through.</p>
        <i ref={ring} className="lucky" hidden={!found} />
        <div className="dcard">
          <div role="status">
            <b>{found ? "You found it." : "One of them has four leaves."}</b>
            <p>{found ? "Lucky you. It stays here for the next one." : `There are ${CLOVERS} in front of you.`}</p>
          </div>
          <button type="button" className="btn" onClick={() => show(!found)}>{found ? "Hide it again" : "Show me"}</button>
        </div>
      </Stage>
    </div>
  );
}

/** What the static file says below the meadow stays, if the script for it never comes. */
function Rest() {
  const [here] = React.useState(() => (typeof document === "undefined" ? "" : document.querySelector(".p-mission .wrap")?.innerHTML));
  return (
    <RootBoundary inline={() => <div dangerouslySetInnerHTML={{ __html: here || "<p>The rest of this page did not come. Please load it again.</p>" }} />}>
      <React.Suspense fallback={<p className="mut">loading mission…</p>}><Below {...facts} /></React.Suspense>
    </RootBoundary>
  );
}

export default function Mission() {
  return <><Meadow /><div className="wrap"><Rest /></div></>;
}
