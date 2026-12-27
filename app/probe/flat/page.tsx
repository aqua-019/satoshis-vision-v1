/** A page without a stage. It has a flat drawing, and the things that old rules for phones would change. */
import "../../src/v7/frame.css";
import "./page.css";
import * as React from "react";
import { useVisual } from "@/design/VisualContext";
import { lin, useDrawing } from "@/stage/draw";

export default function Flat() {
  const [n, setN] = React.useState(3), [, again] = React.useState(0), { setTheme } = useVisual();
  const box = useDrawing(n, (c, w, h, css) => {
    c.fillStyle = css("--tx");
    for (let i = 0; i < n; i++) c.fillRect((w * (i + 0.25)) / n, h * 0.25, (w * 0.5) / n, h * 0.5);
    lin(c, 0, h - 1, w, h - 1, css("--line2"));
  });
  return (
    <div className="wrap">
      <h1 id="page-title" className="t">Flat</h1>
      <div ref={box} className="bars" role="img" aria-label={`${n} bars`} />
      <p>
        <button type="button" className="btn" data-do="more" onClick={() => setN(5)}>Five</button>{" "}
        <button type="button" className="btn" data-do="again" onClick={() => again((k) => k + 1)}>The same</button>{" "}
        <button type="button" className="btn" data-do="theme" onClick={() => setTheme("indigo")}>Indigo</button>{" "}
        <a className="btn" href="/operate/node">Photo</a>
      </p>
      <div className="card"><div className="pad" style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}><span>one</span><span>two</span></div></div>
      <div className="wide"><table><tbody><tr><td>a table keeps</td><td>the width that its page gives it</td></tr></tbody></table></div>
    </div>
  );
}
