/**
 * Mine: a processor as a city and the memory it needs, what your computer finds, and how to start.
 * Ported from #mine in docs/v7-mockups/pages/src/operate. What stands under the picture is in below.tsx.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { lazyWithRetry } from "@/nav/usePrefetch";
import { Pin, Stage, useStage } from "@/stage";
import { Late } from "../node/late";
import { speed } from "./rig";

import.meta.glob("./stills/index.ts", { eager: true });

/** How much memory RandomX takes: in fast mode, and in light mode. */
const MEMORY = [["2,080 MiB", "Every program reads from it at random. One dot is 32 KiB."], ["256 MiB", "Light mode needs an eighth of it and is much slower. It is meant for checking blocks."]];

/** One element for good: a new one would be a change, and the sections cannot take one before their script is there. */
const Below = lazyWithRetry("mine-below", () => import("./below"));
const BELOW = <Late id="mine"><Below /></Late>;

export default function Mine() {
  const live = useMoneroLive(), network = hasData(live.status.network) && live.hashrate > 0 ? live.hashrate : null;
  const set = useStage(), [light, setLight] = React.useState(false);
  const show = (on: boolean) => { set({ light: on ? 1 : 0 }); setLight(on); };

  return (
    <>
      <Stage id="mine" scene={() => import("./scene")}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Mine Monero. <em>On the computer you already own.</em></h1>
        <p className="lede">RandomX is proof of work made for ordinary processors, so yours stays in the race.</p>
        <Pin at="mem">
          <span className="m">Memory</span>
          <div role="status"><b>{MEMORY[+light][0]}</b><p>{MEMORY[+light][1]}</p></div>
          <div className="unpressed"><b>{MEMORY[1][0]}</b><p>{MEMORY[1][1]}</p></div>
        </Pin>
        <Pin at="hit"><span className="m">A hit</span><b>0.6 XMR and the fees</b><p>A hash under the target is a block. Any core can find one.</p></Pin>
        <Pin at="core"><span className="m">Your cores</span><b>Random programs, all day</b><p>Each thread wants 2 MiB of the shared cache. That is what a processor is good at.</p></Pin>
        <div className="dock">
          <div className="seg" role="group" aria-label="How RandomX runs">
            <button type="button" aria-pressed={!light} onClick={() => show(false)}>Fast mode</button>
            <button type="button" aria-pressed={light} onClick={() => show(true)}>Light mode</button>
          </div>
          <a className="btn" href="#address">Start mining ↓</a>
          <span className={network ? "chip on" : "chip"}>{network ? <i className="dot" /> : null}Network <span data-live="network">{network ? speed(network) : "—"}</span></span>
          <span className="chip model">Model</span>
        </div>
      </Stage>
      {BELOW}
    </>
  );
}
