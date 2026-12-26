/**
 * Node: the chain as a tower, five ways to a node of your own, and how to see that it runs.
 * Ported from #node in docs/v7-mockups/pages/src/operate. What stands under the picture is in below.tsx.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { lazyWithRetry } from "@/nav/usePrefetch";
import { Pin, Stage, useStage, type Place, type View } from "@/stage";
import { stillOf, type Pose } from "@/stage/stills";
import { DRAWN, NOTES, dotsOf, n, synced, yearOf, years } from "./chain";
import { Late } from "./late";

import.meta.glob("./stills/index.ts", { eager: true });

/** What the tower shows, and what is said about it. */
const MODES = [["Full node", "One dot is 100 blocks, one floor is a year."], ["Pruned node", "A pruned node keeps one part in eight whole, and the newest blocks."], ["Play the first sync", "A first sync fetches and checks every block, oldest first."]];

/** One element for good: a new one would be a change, and the sections cannot take one before their script is there. */
const Below = lazyWithRetry("node-below", () => import("./below"));
const BELOW = <Late id="node"><Below /></Late>;

/** Where a still shows a place: from its middle, in its own pixels. Nowhere, if that year began after it was taken. */
function onStill(at: string, pose?: Pose): number[] {
  const M = pose?.M, p = pose?.places?.[at];
  if (!M || !p) return [];
  const on = (k: number) => M[k] * p[0] + M[k + 4] * p[1] + M[k + 8] * p[2] + M[k + 12];
  return [Math.round(((on(0) / on(3)) * pose.w) / 2), Math.round(((-on(1) / on(3)) * pose.h) / 2)];
}

export default function Node() {
  const live = useMoneroLive(), chain = hasData(live.status.network);
  const blocks = chain && live.height > 0 ? live.height : null;

  const set = useStage();
  const [mode, setMode] = React.useState(0), [moves, setMoves] = React.useState(false);
  const dots = dotsOf(blocks ?? DRAWN), tower = React.useMemo(() => ({ dots }), [dots]);
  const ys = years(blocks ?? DRAWN), still = stillOf("node");
  const tags = React.useRef<HTMLOListElement>(null), count = React.useRef<HTMLSpanElement>(null), now = React.useRef({ t: 0, from: 0 });
  const show = (m: number) => { now.current.from = now.current.t; set({ mode: m, t1: now.current.t }); setMode(m); };
  const follow = (v: View, place: Place) => {
    now.current.t = v.t;
    if (v.moving !== moves) setMoves(v.moving);
    if (count.current) {
      const have = Math.floor(synced(v.t - now.current.from) * (blocks ?? DRAWN)), year = ys[yearOf(have, ys)].year;
      count.current.textContent = blocks ? `${n(have)} of ${n(blocks)} blocks, ${year}` : String(year);
    }
    if (v.w > 900) for (const li of tags.current?.children ?? []) {
      const p = place((li as HTMLElement).dataset.at!), s = p && v.project(p);
      if (s) (li as HTMLElement).style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px)`;
    }
  };

  return (
    <>
      <Stage id="node" scene={() => import("./scene")} data={tower} onFrame={follow}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Every block, <em>checked by you.</em></h1>
        <p className="lede">A full Monero node keeps the whole chain and checks all of it. Yours, not someone else’s.</p>
        <Pin at="top"><span className="m">Newest block</span><b data-live="newest">{blocks ? n(blocks - 1) : "—"}</b><p>It lands on top, and your node checks it against the whole chain.</p></Pin>
        <Pin at="net"><span className="m">The other nodes</span><b>Each one checks for itself</b><p>No node takes another one’s word for it. That is what keeps the rules in place.</p></Pin>
        <ol className="ytags" aria-label="How many blocks each year has" ref={tags}>
          {ys.map(({ year, from, guess }, k) => {
            const next = ys[k + 1], many = next ? n(next.from - from) : blocks ? n(blocks - from) : "—";
            const [x, y] = onStill(`y${year}`, still?.wide), [tx, ty] = onStill(`y${year}`, still?.tall);
            return (
              <li key={year} className="ytag" data-at={`y${year}`} style={{ "--x": x, "--y": y, "--xt": tx, "--yt": ty } as React.CSSProperties}>
                <b>{year}</b><span data-live={next ? undefined : "year"}>{(guess || next?.guess) && many !== "—" ? "about " : ""}{many}</span>{NOTES[year] ? <i>{NOTES[year]}</i> : null}
              </li>
            );
          })}
        </ol>
        <div className="dock">
          <div className="seg" role="group" aria-label="What the tower shows">
            {MODES.map(([name], m) => <button key={name} type="button" aria-pressed={mode === m} onClick={() => show(m)}>{name}</button>)}
          </div>
          <a className="btn" href="#ways">Pick a way in ↓</a>
          <div className="says">
            {mode === 2 ? <span className="chip model">Model</span> : null}
            <p role="status">{MODES[mode][1]}{!mode ? "" : !moves ? " The picture stands still." : mode === 1 ? " They stay bright." : ""}</p>
            {MODES.slice(1).map(([name, says]) => <p key={name} className="unpressed">{says}</p>)}
            {mode === 2 && moves ? <span className="num" ref={count} /> : null}
          </div>
        </div>
      </Stage>
      {BELOW}
    </>
  );
}
