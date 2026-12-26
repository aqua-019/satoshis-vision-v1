/**
 * One simulator, the one that `?p=` names. Each has a folder here with its form.tsx, and one that has
 * none yet still runs as it did, in the new frame. How to add one: decoy/ is the example, and
 *
 *   form.tsx      the default export is a <Frame> with what the simulator says and does
 *   scene.ts      the picture; what a control changes arrives in `set`
 *   <sums>.ts     what is worked out, without React, so that a gate can work it out as well
 *   facts.ts      the fixed facts: every export has `href` and `day`, and a <Source of={…}> shows it
 *   limits.json   firstLoadGz, scriptsRaw, cssGz, sceneGz, as `npm run verify:bundle` prints them
 *   stills/       written by `node scripts/take-stills.mjs sim/<id>`
 *
 * Nothing outside the folder names it.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { RootBoundary } from "@/design/RootBoundary";
import { lazyWithRetry } from "@/nav/usePrefetch";
import { R } from "../../../scripts/routes.mjs";
import { SIMS } from "./list";
import { isSim, opens, toTop, type Opened } from "./open";

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/** Without a name it is Time tide. A name that there is no simulator of opens no other one. */
const named = (search: string): string => new URLSearchParams(search).get("p") || "decoy";

// a Map, because an object knows names of its own, "constructor" among them
const forms = new Map<string, React.ComponentType<Opened>>();
const form = (id: string) => {
  const Form = forms.get(id) ?? lazyWithRetry(`v7/sim/${id}`, opens(id));
  forms.set(id, Form);
  return Form;
};

// it is asked for at once, and not when React has come to it
if (typeof window !== "undefined" && window.location.pathname === R.LEARN_SIM) opens(named(window.location.search))().catch(() => {});

/** Over a connection that drops a request, one simulator may stay away. The rest of the site does not go with it. */
const missing = (id: string) => () => (
  <div className="wrap"><div className="sh"><div>
    <h1 id="page-title" className="t">{SIMS.find((s) => s.id === id)?.name ?? "This page"} <em>did not come.</em></h1>
    <p>One of its scripts was blocked, or the connection was cut off.</p>
    <div className="chips">
      <button type="button" className="btn pri" onClick={() => window.location.reload()}>Load it again</button>
      <a className="btn" href="/learn/simulators">All simulators</a>
    </div>
  </div></div></div>
);

export default function Simulator() {
  const how = useNavigationType(), id = named(useLocation().search);
  // the one before stays until the next has come
  const shown = React.useDeferredValue(id), was = React.useRef(shown), Form = form(shown);
  useIsoLayoutEffect(() => {
    if (was.current !== shown && how === "PUSH") toTop();
    was.current = shown;
  });
  return (
    <div className={isSim(shown) ? undefined : "p-simulators"} aria-busy={id !== shown || undefined}>
      <React.Suspense fallback={<div className="mono dim route-loading">loading simulator…</div>}>
        {/* not decoded: anyone can write a name into a link */}
        <RootBoundary key={shown} inline={missing(shown)}><Form id={shown} asked={encodeURIComponent(shown).slice(0, 40)} /></RootBoundary>
      </React.Suspense>
    </div>
  );
}
