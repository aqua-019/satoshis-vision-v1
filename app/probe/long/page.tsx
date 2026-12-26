/** A stage of eleven screens: the lantern walks as far as the page is scrolled, and the chapters go by beside it. */
import "../../src/v7/frame.css";
import "./page.css";
import * as React from "react";
import { Stage, type View } from "@/stage";

export default function Long() {
  const root = React.useRef<HTMLDivElement>(null);
  // what follows the scroll is written by hand, so that nothing renders
  const onFrame = (v: View) => {
    const el = root.current!;
    el.dataset.scroll = v.scroll.toFixed(4);
    el.style.setProperty("--intro", String(Math.max(0, 1 - v.scroll * 22)));
    el.style.setProperty("--outro", String(Math.max(0, Math.min(1, (v.scroll - 0.972) / 0.023))));
  };
  return (
    <div ref={root}>
      <div className="way">
        <Stage id="long" scene={() => import("./scene")} screens={11} onFrame={onFrame}>
          <div className="intro">
            <div className="crumb" />
            <h1 id="page-title" className="t">Take the lantern. <em>Ten stones.</em></h1>
          </div>
          <p className="outro t">Morning.</p>
        </Stage>
        {/* beside the stage and not in it: they scroll, and the stage stands */}
        <article className="chapter" style={{ top: "14.61%" }}><span className="m">31 October 2008</span><h2 className="t">A paper <em>nobody noticed</em></h2></article>
        <article className="chapter" style={{ top: "86.80%" }}><span className="m">Next</span><h2 className="t">The whole chain <em>as a crowd</em></h2></article>
      </div>
      <section className="b"><div className="wrap"><a className="btn" href="/operate/node">Photo</a> <a className="btn" href="/about/terms">Flat</a></div></section>
    </div>
  );
}
