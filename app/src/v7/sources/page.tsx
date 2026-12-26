/**
 * Sources: every number of the site hangs on a thread. Pull one, and see where it ends. Below: the trips of a day,
 * what a broken thread shows, the ends, the addresses, and what changed lately.
 * Ported from #sources in docs/v7-mockups/pages/src/about.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { RootBoundary } from "@/design/RootBoundary";
import { lazyWithRetry } from "@/nav/usePrefetch";
import { Stage, type Place, type View } from "@/stage";
import { RING } from "./facts";

import.meta.glob("./stills/index.ts", { eager: true });

const parts = () => import("./parts");
const Front = lazyWithRetry("sources", parts, "Front"), Below = lazyWithRetry("sources", parts, "Below");

/** Each label follows its place in the scene, between the bounds of the stylesheet. They come with a script of their own, so they are looked up by name. */
function follow(v: View, place: Place) {
  for (const el of document.getElementsByClassName("hang") as HTMLCollectionOf<HTMLElement>) {
    const p = place(el.dataset.at!), s = p && v.project(p);
    if (s) el.style.translate = `clamp(var(--from), calc(${s[0]}px - 50%), var(--to)) ${s[1]}px`;
  }
}

/** What the static file says in this place stays, if the script for it never comes. */
function Rest({ at, children }: { at: string; children: React.ReactNode }) {
  const [here] = React.useState(() => (typeof document === "undefined" ? "" : document.querySelector(`.p-sources .${at}`)?.innerHTML));
  const [lost, setLost] = React.useState(false);
  const kept = () => <div className="kept" dangerouslySetInnerHTML={{ __html: here || "<p>This part did not come. Please load the page again.</p>" }} />;
  // While feeds answer, React can miss that a script is lost. This place would then keep a button that does nothing.
  React.useEffect(() => { parts().catch(() => setTimeout(() => parts().catch(() => setLost(true)), 500)); }, []);
  return (
    <div className={at}>
      {lost ? kept() : <RootBoundary inline={kept}><React.Suspense fallback={<p className="mut">loading sources…</p>}>{children}</React.Suspense></RootBoundary>}
    </div>
  );
}

export default function Sources() {
  return (
    <>
      <Stage id="sources" scene={() => import("./scene")} onFrame={follow}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Every number hangs <em>on a thread.</em></h1>
        <Rest at="front"><Front ring={RING} /></Rest>
      </Stage>
      <Rest at="wrap"><Below ring={RING} /></Rest>
    </>
  );
}
