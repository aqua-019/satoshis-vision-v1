/**
 * Can it be traced? One payment followed back, what keeps it hidden, and where the answer is yes.
 * Ported from #bottom in docs/v7-mockups/pages/src/monero.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Stage, useStage } from "@/stage";
import { dmy, dotg, useDrawing } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { R } from "../../../scripts/routes.mjs";
import { ADDRESS } from "../ids";
import { useStanding } from "../thesis7/standing";
import { FACTS, type FactId } from "./facts";

import.meta.glob("./stills/index.ts", { eager: true });

const nf = (n: number) => n.toLocaleString("en-US");
const hue = (c: string) => ({ "--c": c }) as React.CSSProperties;
/** So many outputs are one grain of the crowd. */
const GRAIN = 10_000;

/**
 * What moves on this page: how large a ring is today, what comes after it, and when. All of it is from the daily
 * check, whose figures are short texts. Without a count at its beginning the ring has no number, and the page none of it.
 */
function useRing() {
  const fork = useStanding("fork"), figures = useStanding("protocols")?.find((p) => p.id === "fcmp")?.figures;
  const [, ring] = /^(\d+)(?: outputs?\b.*)?$/.exec(figures?.find((f) => f.id === "ring")?.value ?? "") ?? [];
  return {
    ring: ring ? Number(ring) : null,
    all: figures?.find((f) => f.id === "set")?.note || null,
    // "No date set" goes on as a sentence, and a date stands as it is
    start: (fork && (fork.set ? fork.label : fork.label.charAt(0).toLowerCase() + fork.label.slice(1))) || "—",
  };
}
const inWords = (ring: number | null) => (ring === 16 ? "sixteen" : ring ? String(ring) : "many");

/** How far back the trail is followed. The list says it in numbers, also where only the still stands. */
function Steps({ ring }: { ring: number | null }) {
  const set = useStage(), [step, setStep] = React.useState(4);
  const lights = (s: number) => (s === 0 ? "1" : ring ? nf(ring ** s) : "—"), back = (s: number) => `${s} step${s > 1 ? "s" : ""} back`;
  return (
    <>
      <ol className="steps">
        {[0, 1, 2, 3, 4].map((s) => <li key={s} className={s > step ? "off" : undefined}><b>{lights(s)}</b> <span>{s ? back(s) : "the payment"}</span></li>)}
      </ol>
      <div className="dock">
        <div className="seg" role="group" aria-label="Steps back">
          {[1, 2, 3, 4].map((s) => (
            <button key={s} type="button" aria-pressed={step === s} aria-label={back(s)} onClick={() => { setStep(s); set({ step: s }); }}>{s === 1 || s === 4 ? back(s) : s}</button>
          ))}
        </div>
        <span className="chip model">Model</span>
        <p className="says" aria-live="polite" aria-atomic="true">
          Every grain is a payment that could be the one before<span className="sr-only">: {ring ? `${lights(step)}, ` : null}{back(step)}</span>
        </p>
      </div>
    </>
  );
}

/** The link of a fixed fact. */
function Src({ of }: { of: FactId }) {
  return <a href={FACTS[of].href} target="_blank" rel="noopener noreferrer" data-fact={of}>{FACTS[of].name} ↗</a>;
}
const day = (of: FactId) => dmy(Date.parse(FACTS[of].day), true);

/** The ring of one payment, and all outputs of the chain beside it. What has no figure is not drawn. */
function Crowd({ ring, all }: { ring: number | null; all: string | null }) {
  const [, n, of] = /([\d.,]+) (million|billion)/.exec(all ?? "") ?? [];
  const grains = n ? Math.round((parseFloat(n.replace(/,/g, "")) * (of === "billion" ? 1e9 : 1e6)) / GRAIN) : 0;
  const few = useDrawing(ring, (c, w) => {
    c.scale(w / 250, w / 250);
    c.shadowColor = "#BFE9FF"; c.shadowBlur = 18;
    for (let i = 0; i < ring!; i++) { const a = (i / ring!) * 6.283; dotg(c, 125 + Math.cos(a) * 92, 125 + Math.sin(a) * 92, 8.5, "#EAF8FF"); }
  });
  const many = useDrawing(grains, (c, w, h) => {
    const r = rng(16), k = Math.max(0.45, Math.min(1, w / 960));
    for (let i = 0; i < grains; i++) {
      const a = r() * 6.283, q = Math.sqrt(r());
      dotg(c, w / 2 + Math.cos(a) * q * w * 0.481, h / 2 + Math.sin(a) * q * h * 0.478, k * (0.8 + r() * 0.9), r() < 0.05 ? "#EAF8FF" : "#6FA8E8", 0.25 + 0.7 * r());
    }
  });
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">{ring ? inWords(ring).replace(/^s/, "S") : "A ring"} today, <em>all of them next</em></h2>
          <p>
            {ring && grains ? "Left, the ring of one payment as it is now. Right, the crowd that FCMP++ gives it. " : null}
            {grains ? `Each grain ${ring ? "on the right " : ""}stands for ${nf(GRAIN)} outputs.` : null}
          </p>
        </div>
      </div>
      <div className="crowd">
        {ring ? (
          <figure>
            <div className="few"><div ref={few} role="img" aria-label={`${ring} lights in a ring`} /><b>{ring}</b></div>
            <figcaption>today</figcaption>
          </figure>
        ) : null}
        {grains ? (
          <figure>
            <div ref={many} className="many" role="img" aria-label={`A crowd of ${nf(grains)} grains`} />
            <figcaption>{/output/.test(all!) ? all : `${all} outputs`}</figcaption>
          </figure>
        ) : null}
      </div>
      <p className="src">From the daily check: <a href={R.FUTURE}>Updates</a></p>
    </section>
  );
}

export default function BottomLine() {
  const { ring, all, start } = useRing();
  return (
    <>
      {/* a light for each: more than 20 to the power of four is more than a picture can hold */}
      <Stage id="bottom" scene={() => import("./scene")} data={Math.min(ring ?? FACTS.ring.n, 20)}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Can it <em>be traced?</em></h1>
        {/* the lines end where they end in Geist: with any other font, which stands there first, nothing below would keep its place */}
        <p className="lede">Not by reading the chain. Follow <br />one payment back, and at each step <br />the trail splits into {inWords(ring)} that look <br />the same.</p>
        <Steps ring={ring} />
      </Stage>
      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div><h2 className="t">Three questions, <em>three locks</em></h2></div>
            <a className="btn" href={ADDRESS.tech}>How they work →</a>
          </div>
          <ul className="locks">
            <li style={hue("#B99BFF")}>
              <h3><span className="m">Who paid?</span> One of {inWords(ring)}</h3>
              <p>Each payment is signed by a ring. The chain shows that one of them paid. It can’t show which.</p>
              {ring === FACTS.ring.n ? <span className="src">Sixteen since {day("ring")}, <Src of="ring" /></span> : null}
            </li>
            <li style={hue("#6FE8C4")}>
              <h3><span className="m">To whom?</span> An address used once</h3>
              <p>No two payments go to the same one, not even when the same person receives them.</p>
            </li>
            <li style={hue("#FFC46B")}>
              <h3><span className="m">How much?</span> Only the two of you know</h3>
              <p>The network checks that nothing was made out of nothing, and never sees the number.</p>
            </li>
          </ul>
        </section>
        <section className="b yes">
          <div>
            <h2 className="t">Where the answer <em>is yes</em></h2>
            <p>An honest page has to say this too. These are the ways that work.</p>
          </div>
          <ul>
            <li>
              <h3>Somebody tells</h3>
              <p>The exchange where you bought knows your name, the day and the sum. So does the shop you gave your address to.</p>
            </li>
            <li>
              <h3>Somebody listens</h3>
              <p>A node that you don’t own sees when your wallet speaks, and from where, unless you use Tor or run your own.</p>
              <span className="src"><Src of="node" />, read {day("node")}</span>
            </li>
            <li>
              <h3>A pattern gives you away</h3>
              <p>A ring leaves odds, not certainty. Whoever pays you again and again can sometimes narrow them down. FCMP++ ends that by making the ring as large as the chain. Its start: {start}.</p>
              <span className="src"><Src of="again" />, {day("again")}</span>
            </li>
          </ul>
        </section>
        <Crowd ring={ring} all={all} />
        <section className="b">
          <div className="card endc">
            <p>The chain keeps the secret. People don’t always. Learn how to be one of those who do.</p>
            <a className="btn pri" href={ADDRESS.overview}>Start with the overview →</a>
          </div>
        </section>
      </div>
    </>
  );
}
