/**
 * 404: a block of the chain is not there. dist/404.html is this page, so it stands at every address
 * that the site does not know. Ported from #gap in docs/v7-mockups/pages/src/about.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage } from "@/stage";
import { R } from "../../../scripts/routes.mjs";

import.meta.glob("./stills/index.ts", { eager: true });

const never = () => () => {};
/** As it stands in the address bar, not decoded: it is text that anyone can write into a link. */
const asked = () => { const at = window.location.pathname; return at.length > 96 ? at.slice(0, 96) + "…" : at; };

/** ⌘K itself, so that this page does not have to know who opens the list of all pages. */
const allPages = (e: React.MouseEvent) => { e.currentTarget.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })); };

export default function Gap() {
  const address = React.useSyncExternalStore(never, asked, () => "a page that is not here");
  return (
    // verify-palette and verify-redirects know the 404 page by this attribute, and not by its words
    <div data-route-404="">
      <Stage id="gap" scene={() => import("./scene")}>
        <div className="crumb" />
        <p className="sr-only">Error 404</p>
        <h1 id="page-title" className="t">This block <em>is missing.</em></h1>
        <p className="lede">There is no page at this address. The rest of the chain is fine.</p>
        <Pin at="gap"><span className="m">You asked for</span><b>{address}</b></Pin>
        <div className="dock">
          <a className="btn pri" href={R.HOME}>Home</a>
          <a className="btn" href={R.LIVE_MEMPOOL}>Mempool</a>
          <button type="button" className="btn" onClick={allPages}>All pages ⌘K</button>
        </div>
      </Stage>
    </div>
  );
}
