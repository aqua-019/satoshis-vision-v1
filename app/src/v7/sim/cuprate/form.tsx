/** Twin engines shows why two programs that were written apart are better than one. Ported from docs/v7-mockups/pages/src/sims/60-cuprate.js. */
import * as React from "react";
import { useStage } from "@/stage";
import { dotg, txt, useDrawing } from "@/stage/draw";
import type { V3 } from "@/stage/types";
import { useStanding } from "../../standing";
import { Frame, Label, useStill } from "../frame";
import { Choice, Part, Source, inkOf, nf } from "../parts";
import { rng } from "../random";
import { COMES, count, verdicts } from "./engines";
import { block, split } from "./facts";

import.meta.glob("./stills/index.ts", { eager: true });

/** What the card says for each thing that comes in, with two programs and with one. */
const SAYS = [
  [
    ["Both say yes.", "Each program reads the block and checks every rule by itself. Both come to the same answer, and the chain grows by one."],
    ["It says yes.", "One program reads the block and checks every rule. It fits, and the chain grows by one."],
  ],
  [
    ["Both say no.", "The block breaks a rule. Neither program takes it, whoever made it."],
    ["It says no.", "The block breaks a rule. It is thrown away, whoever made it."],
  ],
  [
    ["They disagree.", "One of the two has a mistake in it. With a second program that shows at once, and people can look for it."],
    ["Nobody notices.", "The program has a mistake in it and takes a bad block. There is nothing to compare it with, so the mistake becomes the rule."],
  ],
] as const;

export default function Cuprate() {
  const [{ comes, one, turn }, put] = React.useState({ comes: 0, one: false, turn: 0 });
  const set = useStage(), still = useStill(), [says, why] = SAYS[comes][+one], past = comes > 0 || one;
  React.useEffect(() => set({ comes, one: +one, turn }));
  // every choice sends a block in from the start
  const send = (now: { comes?: number; one?: boolean }) => put((s) => ({ ...s, ...now, turn: s.turn + 1 }));

  return (
    <Frame
      id="cuprate" scene={() => import("./scene")} title={<>Two programs, <em>one chain.</em></>} wide={10} card={352} past={past}
      over={<><Name x={-196} by="C++">monerod</Name><Name x={196} by={one ? "switched off" : "Rust"}>Cuprate</Name></>}
      say={
        <>
          <b>{says}</b>
          <p>{why}</p>
          {still && past ? <p>The picture stands still and shows a good block and two programs.</p> : null}
        </>
      }
      score={one ? <><b>1</b> program · 0 to compare it with</> : <><b>2</b> programs · {count(verdicts(comes, one))}</>}
      dock={
        <>
          <Choice label="What comes in" list={COMES} at={comes} pick={(i) => send({ comes: i })} />
          <Choice label="How many check" list={["Two check", "Only one"]} at={+one} pick={(i) => send({ one: i === 1 })} />
        </>
      }
    >
      <Part
        title={<>The day it <em>happened</em></>}
        side={<div style={{ display: "flex", flexWrap: "wrap", gap: "4px 22px" }}><Source of={split}>MRL-0002</Source><Source of={block}>Block {nf(block.height)} in the code</Source></div>}
        text={`On ${split.on} two different blocks with the same fingerprint split the network in two. The program counted wrongly when a block had ${split.entries} entries, and left ${split.lost} of them out. Everybody ran the same program, so everybody had the same flaw.`}
      >
        <Split />
      </Part>
      <Stands />
    </Frame>
  );
}

/** The name of a program, below its engine. */
function Name({ x, by, children }: { x: number; by: string; children: string }) {
  const at = React.useMemo((): V3 => [x, -168, 96], [x]);
  return <Label at={at} x={-0.5} dy={16}><i style={{ display: "block", font: "inherit", textAlign: "center" }}>{children}<span>{by}</span></i></Label>;
}

function Split() {
  const box = useDrawing(null, (c, W, H, css) => {
    const r = rng(3), u = Math.min(58, W / 22), n = Math.floor(W / u), at = Math.floor(n * 0.52), mid = H / 2 - 6;
    /** A block out of grains, and the dots that lead to it from the one before. */
    const cube = (i: number, y: number, col: string) => {
      const S = u * 0.3, x = (i + 0.5) * u;
      for (let j = 0; j < 150; j++) {
        const e = r() < 0.7, k = Math.floor(r() * 4), t = r() * 2 - 1;
        const [X, Y] = e ? (k < 2 ? [t * S, (k ? 1 : -1) * S] : [(k === 2 ? 1 : -1) * S, t * S]) : [(r() * 2 - 1) * S, (r() * 2 - 1) * S];
        dotg(c, x + X, y + Y, 1.15, col, e ? 0.85 : 0.34);
      }
      if (i) for (let k = 0; k < 5; k++) dotg(c, x - u * 0.66 + k * u * 0.08, y, 1, col, 0.6);
    };
    for (let i = 0; i < n; i++) {
      if (i < at) { cube(i, mid, "#7FC4FF"); continue; }
      const d = Math.min(1, (i - at + 1) / 3) * 62;
      cube(i, mid - d, "#7FC4FF"); cube(i, mid + d, "#FF7A8E");
    }
    txt(c, `block ${nf(block.height)}`, at * u, mid - 68, inkOf(css, 1), "right");
  });
  return <div ref={box} className="cv" style={{ height: 250 }} role="img" aria-label={`A chain of blocks that splits into two at block ${nf(block.height)}.`} />;
}

/** What the daily facts say of Cuprate. */
function Stands() {
  const is = useStanding("protocols")?.find((p) => p.id === "cuprate");
  return (
    <Part title={<>Where Cuprate <em>stands</em></>} text={is?.now} side={is ? <span className="chip on">{is.state}</span> : null}>
      <div className="three" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 330px), 1fr))" }}>
        {([["release", "Newest release"], ["sync", "First sync of the chain"]] as const).map(([id, name]) => {
          const f = is?.figures.find((x) => x.id === id);
          return <div key={id}><b className="fig">{f?.value || "—"}</b><p><span style={{ color: "var(--tx)" }}>{f?.name || name}{f?.note ? ":" : "."}</span>{f?.note ? ` ${f.note}.` : null}</p></div>;
        })}
      </div>
    </Part>
  );
}
