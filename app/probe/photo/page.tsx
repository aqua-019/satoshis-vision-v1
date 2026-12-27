/** A stage and a small picture in a section, both of the same scene, and buttons that give them other data. */
import "../../src/v7/frame.css";
import "./page.css";
import * as React from "react";
import { Photo, Pin, Stage, useStage } from "@/stage";

import.meta.glob("./stills/index.ts", { eager: true });

export default function PhotoPage() {
  const [stage, setStage] = React.useState(4), [photo, setPhoto] = React.useState(3), [, again] = React.useState(0), set = useStage();
  return (
    <>
      <Stage id="balls" scene={() => import("./balls")} data={{ n: stage }}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Balls <em>in a row</em></h1>
        <Pin at="first"><span className="m">The first</span><b>of {stage}</b></Pin>
        <div className="dock">
          <button type="button" className="btn" data-do="stage" onClick={() => setStage(6)}>Six</button>
          <button type="button" className="btn" data-do="lift" onClick={() => set({ lift: 150 })}>Higher</button>
          <a className="btn" href="/learn">Long</a>
          <a className="btn" href="/about/terms">Flat</a>
        </div>
      </Stage>
      <section className="b"><div className="wrap">
        <div className="sh"><h2 className="t">The same, <em>small</em></h2></div>
        <Photo id="small" scene={() => import("./balls")} data={{ n: photo }} alt={`${photo} balls in a row`} />
        <p>
          <button type="button" className="btn" data-do="more" onClick={() => setPhoto(5)}>Five</button>{" "}
          <button type="button" className="btn" data-do="four" onClick={() => setPhoto(4)}>Four</button>{" "}
          <button type="button" className="btn" data-do="back" onClick={() => setPhoto(3)}>Three</button>{" "}
          {/* the data are a new object then, with the same in it */}
          <button type="button" className="btn" data-do="again" onClick={() => again((n) => n + 1)}>The same</button>
        </p>
      </div></section>
    </>
  );
}
