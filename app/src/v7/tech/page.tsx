/**
 * Tech: one real payment taken apart. Its 1,533 bytes as towers, in one block and in four layers; then the
 * same bytes flat and in their order, the tool behind each question, and why new coins never end.
 * Ported from docs/v7-mockups/pages/src/monero.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { createPortal } from "react-dom";
import { useMoneroLive } from "@/data/DataContext";
import { NodeProvenance } from "@/design/provenance";
import { Pin, Stage, useStage, type V3, type View } from "@/stage";
import { useDrawing } from "@/stage/draw";
import { Links } from "../overview/shared/Links";
import { Standstill, Told, useStandstill } from "../overview/shared/Standstill";
import { aged, useCoins } from "../overview/shared/coins";
import { OpenPayment, PAYMENT } from "../overview/shared/payment";
import { Flat } from "./Flat";
import { BLOCKS_A_YEAR, Tail } from "./Tail";
import type { Part } from "./bytes";
import { A_YEAR, FACTS } from "./facts";
import { ASK, HUE, PICTURE, bytesOf, whole } from "./parts";

import.meta.glob("./stills/index.ts", { eager: true });

const scene = () => import("./scene");
const SENT = { ...PICTURE, mode: 0 };

const SHOWN = ["As it is sent", "Taken apart"];
const SAY = ["All 1,533 bytes lie in one block, as they travel.", "The bytes lie in four layers, one for each question."];
const tell = (m: number) => `${SHOWN[m]}. ${SAY[m]}`;
/** The four pins: which part, the place that it points to, and what it says. */
const PINS: readonly (readonly [part: Part, at: string, says: string])[] = [
  ["o", "open", "Counters, types, the fee and a few zeros."],
  ["r", "whom", "Two keys, each made for this payment only."],
  ["a", "much", "Two sealed amounts, and the proof that neither is below zero."],
  ["s", "who", "Sixteen possible payers and one signature for all."],
];
/** As the scene counts the parts. */
const ORDER: readonly Part[] = ["s", "a", "r", "o"];

/** Half the size of each layer, and where it lies. */
const LAYER: Record<Part, V3> = { s: [275, -190, 129], a: [275, -40, 136], r: [275, 112, 20], o: [151, 196, 6] };
/** The line round a layer and its towers, on the stage. */
function outline(v: View, part: Part): string {
  const [x, y, z] = LAYER[part], P: [number, number][] = [];
  for (const a of [-x, x]) for (const b of [-z, z]) for (const up of [-6, 46]) { const s = v.project([a, y + up, b]); if (s) P.push(s); }
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (Q: [number, number][]) => {
    const H: [number, number][] = [];
    for (const p of Q) {
      while (H.length > 1) { const [a, b] = H.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; H.pop(); }
      H.push(p);
    }
    return H.slice(0, -1);
  };
  return [...half(P), ...half([...P].reverse())].map((p) => p.map((n) => n.toFixed(0)).join(" ")).join("L");
}

/** Where the picture stands still, all but the part that is lit goes darker. In the moving picture the scene does that. */
function Shade({ round }: { round: string }) {
  const [live, setLive] = React.useState<Element | null>(null);
  React.useEffect(() => setLive(document.querySelector('[data-stage="tech"] > .live')), []);
  return live && round ? createPortal(<svg className="veil" aria-hidden="true"><path fillRule="evenodd" d={`M-200-200H6000V6000H-200ZM${round}Z`} /></svg>, live) : null;
}

/**
 * The daily facts weigh as much as half of this page, so the card that shows them gets them after it. If they never come, the
 * static file's rows stay. The card stands apart from all that changes here, because a change would throw those rows out early.
 */
const Next = React.lazy(() => import("./late/Next").catch(() => new Promise<never>(() => {})));
const Then = React.memo(() => <React.Suspense fallback={<p className="src">{typeof document === "undefined" ? "loading…" : "—"}</p>}><Next /></React.Suspense>);

/** The six drawings as pictures, for whoever gets no script for them. They were saved from the page as it draws them: save them again when one changes. */
const PLAIN = Object.values(import.meta.glob<string>("./tools/*.webp", { eager: true, query: "?url", import: "default" }));

interface ToolProps { i: number; ask: string; name: string; colour: string; words?: readonly (readonly [string, number, number])[]; children: React.ReactNode }
/** One question, a small drawing, and the tool that answers it. The words stand in the drawing, from the left and from the top in percent. */
function Tool({ i, ask, name, colour, words = [], children }: ToolProps) {
  const [drawings, setDrawings] = React.useState<typeof import("./late/drawings") | null>();
  React.useEffect(() => void import("./late/drawings").then(setDrawings, () => setDrawings(null)), []);
  const box = useDrawing(drawings ? i : null, (c, w) => drawings?.draw(i, c, w));
  return (
    <li style={{ "--c": colour } as React.CSSProperties}>
      <div className="draw" aria-hidden="true">
        <div ref={box} />
        {drawings === null ? <img src={PLAIN[i]} alt="" /> : <noscript dangerouslySetInnerHTML={{ __html: `<img src="${PLAIN[i]}" alt="">` }} />}
        {words.map(([word, x, y]) => <span key={word} style={{ left: `${x}%`, top: `${y}%` }}>{word}</span>)}
      </div>
      <p className="m">{ask}</p>
      <h3>{name}</h3>
      {children}
    </li>
  );
}

export default function Tech() {
  const set = useStage();
  const [mode, setMode] = React.useState(1), [said, say] = React.useState("");
  const [kept, keep] = React.useState<Part | null>(null), [over, hover] = React.useState<Part | null>(null);
  const [still, stood] = useStandstill(), [round, setRound] = React.useState<Partial<Record<Part, string>>>({});
  const { height: tip, status } = useMoneroLive(), coins = useCoins();

  const lit = mode ? over ?? kept : null;
  React.useEffect(() => set({ lit: lit ? ORDER.indexOf(lit) : -1 }), [lit]);
  const onFrame = React.useCallback((v: View) => {
    stood(v);
    if (!v.moving) setRound(Object.fromEntries(ORDER.map((p) => [p, outline(v, p)])));
  }, []);

  const look = (m: number) => {
    setMode(m);
    set({ mode: m });
    if (!m) keep(null);
    say(tell(m));
  };
  /** A part can only be lit in a payment that is taken apart. */
  const light = (part: Part) => {
    const off = mode === 1 && kept === part;
    if (!mode) look(1);
    keep(off ? null : part);
    say(off ? "All four parts are equally bright again." : `${ASK[part]}: these ${bytesOf(part)} bytes stand out in the picture.`);
  };

  // the feed's own block, carried on to the tip: each block since has made the same
  const heard = coins.phase === "live", at = Math.max(tip, coins.height);
  const share = heard ? (coins.reward * BLOCKS_A_YEAR) / (coins.supply + (at - coins.height) * coins.reward) : null;

  return (
    <>
      <Stage id="tech" scene={scene} data={PICTURE} onFrame={onFrame}>
        <div className="crumb" />
        <h1 id="page-title" className="t">What a payment <em>is made of.</em></h1>
        <p className="lede">{whole(PAYMENT.size)} bytes. One tower is one byte, and its height is the byte’s value. Nearly all of them keep a secret, or prove it.</p>
        {PINS.map(([part, place, says]) => (
          <Pin
            key={part} at={mode ? place : "nowhere"} className={place} style={{ "--pin": HUE[part] } as React.CSSProperties} data-lit={lit === part ? "" : undefined}
            onPointerEnter={(e) => { if (e.pointerType !== "touch") hover(part); }} onPointerLeave={() => hover(null)}
          >
            <button type="button" aria-pressed={kept === part} onClick={() => light(part)}><span className="m">{ASK[part]}</span><b>{bytesOf(part)} bytes</b></button>
            <p>{says}</p>
          </Pin>
        ))}
        <div className="dock">
          <div className="seg" role="group" aria-label="How the bytes are shown">
            {SHOWN.map((s, m) => <button key={s} type="button" aria-pressed={m === mode} onClick={() => look(m)}>{s}</button>)}
          </div>
          <Told page="tech" shown={SHOWN[1]} other={tell(0)} />
          <p className="m low say">A payment from block {whole(PAYMENT.block)}, <time dateTime={PAYMENT.at}>26 December 2026</time>. <span className="chip model">Model</span> Sealed amounts and proofs are drawn as random bytes, which is nearly how they look.</p>
        </div>
        <p className="sr-only" role="status">{said}</p>
      </Stage>
      <Standstill stage="tech" on={still && !mode} scene={scene} data={SENT} />
      {still && lit ? <Shade round={round[lit] ?? ""} /> : null}

      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">Byte <em>by byte</em></h2>
              <p>The same payment, flat, in the order in which it travels. The brighter a cell, the higher its value. <span className="chip model">Model</span> Sealed amounts and proofs are random bytes here too.</p>
            </div>
            <div className="which" data-fact="payment">
              <p className="src">{PAYMENT.id.slice(0, 8)}…{PAYMENT.id.slice(-8)}<br />Block {whole(PAYMENT.block)}, <time dateTime={PAYMENT.at}>26 Dec 2026, 14:18 UTC</time></p>
              <OpenPayment />
            </div>
          </div>
          <Flat say={say} />
        </section>

        <section className="b">
          <div className="sh"><div>
            <h2 className="t">One tool <em>for each question</em></h2>
            <p>Together they hide who paid, who was paid and how much.</p>
          </div></div>
          <ul className="five">
            <Tool i={0} ask="Who paid?" name="Ring signature" colour="#B99BFF">
              <p>The wallet picks 15 earlier outputs of other people and signs together with yours. Anyone can check that one of the 16 signed. Nobody can tell which.</p>
              <p className="src" data-fact="ring">16 since <time dateTime={FACTS.ring.day}>13 August 2022</time>: <Links of={FACTS.ring.links} />.</p>
            </Tool>
            <Tool i={1} ask="To whom?" name="One-time address" colour="#6FE8C4" words={[["you", 14.8, 65.9]]}>
              <p>Your own address never appears on the chain. From it the sender works out a new one for this payment only, which your wallet recognises. Apart from the sender, nobody can link that one to you, or to your next.</p>
              <p className="src" data-fact="address">How it works: <Links of={FACTS.address.links} />.</p>
            </Tool>
            <Tool i={2} ask="How much?" name="Hidden amounts" colour="#FFC46B" words={[["in", 19.9, 91.6], ["out, and the fee", 80.1, 91.6]]}>
              <p>The amounts are locked away so that they can still be added. What goes in must equal what comes out plus the fee, and a second proof shows that nothing coming out is below zero.</p>
              <p className="src"><span data-fact="amount">Since <time dateTime={FACTS.amount.day}>January 2017</time>: <Links of={FACTS.amount.links} />.</span> <span data-fact="range">The short second proof since <time dateTime={FACTS.range.day}>October 2018</time>: <Links of={FACTS.range.links} />.</span></p>
            </Tool>
            <Tool i={3} ask="From which computer?" name="Dandelion++" colour="#8CFFB8" words={[["start", 7.7, 93.5]]}>
              <p>A payment first travels along a thin stem, from one node to the next. Only after some steps does it spread to all. What an observer sees first is usually not where it began.</p>
              <p className="src" data-fact="stem">In the code since <time dateTime={FACTS.stem.day}>April 2020</time>: <Links of={FACTS.stem.links} />.</p>
            </Tool>
            <Tool i={4} ask="Is it mine?" name="View tags" colour="#6FD8FF">
              <p>One extra byte on every new output. A wallet can throw away about 255 of 256 outputs that are not its own after a first glance. The full check is only for what is left.</p>
              <p className="src" data-fact="tag">Since <time dateTime={FACTS.tag.day}>13 August 2022</time>: <Links of={FACTS.tag.links} />.</p>
            </Tool>
            <Tool i={5} ask="How big is the crowd?" name="FCMP++" colour="#8CFFB8">
              <p>The next step: a payment will hide among every output on the chain, and no longer among 16.</p>
              <Then />
            </Tool>
          </ul>
        </section>

        <section className="b two2">
          <div>
            <h2 className="t">0.6 XMR a block, <em>for good</em></h2>
            <p className="mut lead">Miners guard the chain, and they need to be paid in a hundred years too. So Monero never stops making a few new coins: about {whole(A_YEAR)} a year, the same number every year, of a stock that grows. The share it adds shrinks for ever.</p>
            <p className="src" data-fact="rule">Since <time dateTime={FACTS.rule.day}>June 2022</time>, and worked out from the rule: <Links of={FACTS.rule.links} />.</p>
            <p className="src">
              At block <b data-live="height">{at ? whole(at) : "—"}</b>: <b data-live="reward">{heard ? coins.reward : "—"}</b> XMR a block, and in a year <b data-live="more">{share === null ? "—" : `${(share * 100).toFixed(2)}%`}</b> more coins.<br />
              <NodeProvenance source="node" bare phase={aged(coins, status.network.phase)} />
            </p>
          </div>
          <Tail height={at} share={share} />
        </section>
      </div>
    </>
  );
}
