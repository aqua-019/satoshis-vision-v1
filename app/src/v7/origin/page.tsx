/**
 * Origin: Bytecoin as an iceberg, as it was announced and as it was, and the seven who left it in one
 * small boat. Then the first six days, the seven, the paper, every upgrade, and who owns it.
 * Ported from docs/v7-mockups/pages/src/monero.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage, useStage } from "@/stage";
import { dmy, dotg, useDrawing } from "@/stage/draw";
import { mulberry32 as rng } from "@/design/prng";
import { Links } from "../overview/shared/Links";
import { Standstill, Told, useStandstill } from "../overview/shared/Standstill";
import { FACTS, UPGRADES } from "./facts";

import.meta.glob("./stills/index.ts", { eager: true });

const scene = () => import("./scene");
const ANNOUNCED = { mode: 0 };

const SHOWN = ["As it was announced", "As it was"];
const SAY = ["Only the ice above the water can be seen: 18 of every 100 coins, all that the public was shown.", "The ice below the water can be seen too: 82 of every 100 coins, mined before anyone knew."];
const tell = (m: number) => `${SHOWN[m]}. ${SAY[m]}`;

const SEVEN: readonly (readonly [handle: string, name?: string])[] = [["tacotime"], ["eizh"], ["smooth"], ["fluffypony", "Riccardo Spagni"], ["othe"], ["davidlatapie", "David Latapie"], ["NoodleDoodle"]];

/** Six days of 1,440 blocks, one a minute, and what happened on two of them. */
const DAYS: readonly string[] = ["The first block, and one a minute from then on, as thankful_for_today planned it.", "", "", "", "", "BitMonero becomes Monero. By the end of the month the community has rejected the founder’s changes, and seven others have taken over."];
/** So far into the six days the coin gets its new name. */
const TURN = 0.86;

/** One day in 360 grains, 24 to a row. */
function Day({ d, children }: { d: number; children: string }) {
  const box = useDrawing(d, (c, w) => {
    const r = rng(5), s = w / 24;
    for (let j = 0; j < d * 360; j++) r();
    for (let j = 0; j < 360; j++) {
      const late = (d * 360 + j) / 2160 > TURN;
      dotg(c, (0.5 + (j % 24)) * s, (0.5 + Math.floor(j / 24)) * s * 1.2326, s * 0.349, late ? "#FFB45E" : "#7FE3D0", (late ? 0.7 : 0.28) + 0.3 * r());
    }
  });
  return (
    <li>
      <time dateTime={`2014-04-${18 + d}`}>{18 + d} April</time>
      <div ref={box} className="day" aria-hidden="true" />
      {children ? <p>{children}</p> : null}
    </li>
  );
}

export default function Origin() {
  const set = useStage();
  const [mode, setMode] = React.useState(1), [said, say] = React.useState("");
  const [still, onFrame] = useStandstill();
  const look = (m: number) => {
    setMode(m);
    set({ mode: m });
    say(tell(m));
  };

  return (
    <>
      <Stage id="origin" scene={scene} onFrame={onFrame}>
        <div className="crumb" />
        <h1 id="page-title" className="t">The unlikely <em>fork.</em></h1>
        <p className="lede">In 2014 a coin called Bytecoin appeared, almost two years old, it said, and open to all. Under the surface, 82 of every 100 coins were gone.</p>
        <Pin at="up" className="above"><span className="m">Above water, 18%</span><b>What was left to mine</b><p>All that the public was shown.</p></Pin>
        <Pin at={mode ? "down" : "unseen"} className="below"><span className="m">Below, 82%</span><b>Mined before anyone knew</b><p>Every grain stands for as many coins as the next, on both sides of the water.</p></Pin>
        <Pin at="boat" className="boat"><span className="m">April 2014</span><b>Seven lanterns leave</b><p>They take the open code with them, on a chain that has just begun, with nothing mined in advance.</p></Pin>
        <div className="dock">
          <div className="seg" role="group" aria-label="What is shown">
            {SHOWN.map((s, m) => <button key={s} type="button" aria-pressed={m === mode} onClick={() => look(m)}>{s}</button>)}
          </div>
          <Told page="origin" shown={SHOWN[1]} other={tell(0)} />
          <p className="src">
            <span data-fact="shown">Bytecoin, <time dateTime={FACTS.shown.day}>12 March 2014</time>: <Links of={FACTS.shown.links} />.</span>{" "}
            <span data-fact="gone">The 82%, <time dateTime={FACTS.gone.day}>August 2014</time>: <Links of={FACTS.gone.links} />.</span>
          </p>
        </div>
        <p className="sr-only" role="status">{said}</p>
      </Stage>
      <Standstill stage="origin" on={still && mode === 0} scene={scene} data={ANNOUNCED} />

      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">Six days <em>in April</em></h2>
              <p>thankful_for_today took Bytecoin’s open code and started a new coin with it, BitMonero. It was announced on 9 April 2014, and its first block was made on the 18th. One grain is four blocks, at the planned one a minute <span className="chip model">Model</span>, and amber since the coin has its new name.</p>
            </div>
            <p className="src">
              <span data-fact="announced"><time dateTime={FACTS.announced.day}>9 April 2014</time>: <Links of={FACTS.announced.links} /></span><br />
              <span data-fact="name"><time dateTime={FACTS.name.day}>23 April 2014</time>: <Links of={FACTS.name.links} /></span><br />
              <span data-fact="split">The falling-out, <time dateTime={FACTS.split.day}>April 2014</time>: <Links of={FACTS.split.links} /></span>
            </p>
          </div>
          <ol className="days">{DAYS.map((s, d) => <Day key={d} d={d}>{s}</Day>)}</ol>
        </section>

        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">The seven <em>who took over</em></h2>
              <p>Two of them used their own name. The others never had to give one.</p>
            </div>
            <p className="src">
              <span data-fact="seven"><time dateTime={FACTS.seven.day}>5 January 2015</time>: <Links of={FACTS.seven.links} /></span><br />
              <span data-fact="left"><time dateTime={FACTS.left.day}>10 February 2016</time>: <Links of={FACTS.left.links} /></span>
            </p>
          </div>
          <ul className="seven">{SEVEN.map(([handle, name]) => <li key={handle}><i aria-hidden="true" /><b>{handle}</b><p>{name ?? "only a name on a screen"}</p></li>)}</ul>
        </section>

        <section className="b two2">
          <div>
            <h2 className="t">The paper <em>came first</em></h2>
            <p className="mut lead">The idea is older than the coin. Its author signed as Nicolas van Saberhagen.</p>
          </div>
          <ul className="agst">
            <li data-fact="first"><b><time dateTime={FACTS.first.day}>12 December 2012</time></b><p>The date on the first CryptoNote paper: payments that can’t be linked to each other or traced back.</p><p className="src"><Links of={FACTS.first.links} /></p></li>
            <li data-fact="second"><b><time dateTime={FACTS.second.day}>17 October 2013</time></b><p>The date on version 2.0, the one Monero was built on. The idea was sound. Bytecoin’s start was not.</p><p className="src"><Links of={FACTS.second.links} /></p></li>
          </ul>
        </section>

        <section className="b" data-fact="upgrades">
          <div className="sh">
            <div>
              <h2 className="t">Everything it <em>changed since</em></h2>
              <p>Each upgrade was built in the open and took effect at a block that was set beforehand. The dots are the smallest ring it allowed: how many could have sent a payment.</p>
            </div>
            <p className="src"><Links of={FACTS.upgrades.links} /></p>
          </div>
          <ol className="ups">
            {UPGRADES.map(([day, name, what, ring]) => (
              <li key={day}>
                <time className="num" dateTime={day}>{dmy(Date.parse(day), true)}</time>
                <div className="ringd" role="img" aria-label={`a ring of ${ring}`}>
                  {Array.from({ length: ring }, (_, i) => { const a = (i / ring) * 6.283 - 1.57; return <i key={i} style={{ left: `${(50 + Math.cos(a) * 40).toFixed(1)}%`, top: `${(50 + Math.sin(a) * 40).toFixed(1)}%` }} />; })}
                  <b>{ring}</b>
                </div>
                <b className="v">{name}</b>
                <p>{what}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="b two2">
          <div>
            <h2 className="t">Nobody <em>owns it</em></h2>
            <p className="mut lead">There is no company, nothing was mined in advance, and no share of the blocks goes to the makers.</p>
            <p className="src" data-fact="company"><Links of={FACTS.company.links} /></p>
          </div>
          <ul className="agst">
            <li data-fact="pay"><b>Who pays for the work</b><p>Anyone may propose a piece of work and its price in the Community Crowdfunding System. If people like it, they donate, and the money is paid out when each part is done.</p><p className="src"><Links of={FACTS.pay.links} /></p></li>
            <li data-fact="talk"><b>Who decides</b><p>Changes are argued out in public, in weekly meetings whose logs stay online. Then each node operator chooses to run the new version, or not.</p><p className="src"><Links of={FACTS.talk.links} /></p></li>
            <li data-fact="core"><b>What the core team does</b><p>It looks after what has to belong to someone: the website, the domains, the code’s home. By its own account it has never been paid for that.</p><p className="src"><Links of={FACTS.core.links} /></p></li>
          </ul>
        </section>
      </div>
    </>
  );
}
