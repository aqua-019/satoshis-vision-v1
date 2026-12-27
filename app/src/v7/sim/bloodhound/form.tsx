/** Bloodhound follows a coin three payments back: over sixteen ways at each ring, or over the one way of an open ledger. Ported from #bloodhound in docs/v7-mockups/pages/src/sims. */
import * as React from "react";
import { useStage, type V3 } from "@/stage";
import { dmy, dotg, useDrawing } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { SIMS } from "../list";
import { Btn, Choice, Part, Source, nf } from "../parts";
import { rng } from "../random";
import { ring3, ring5, ring7, ring11, ring16 } from "./facts";
import { RING, at, band, height, same, trail, ways, type Path } from "./trail";

import.meta.glob("./stills/index.ts", { eager: true });

/** `n` is the number of the trail, `on` says that the hound has set out on it, and `seen` that the way of the coin is in the last picture. */
interface Now { n: number; open: boolean; on: boolean; end: boolean; seen: boolean; rev: boolean; tries: number; hits: number }

/** It has come to its end. On an open ledger there was nothing to guess, so that is no try. */
const stop = (s: Now, seen = false): Now => (!s.on || s.end ? s : s.open ? { ...s, end: true, seen } : { ...s, end: true, seen, rev: true, tries: s.tries + 1, hits: s.hits + +right(s.n) });
const right = (n: number) => { const { pick, real } = trail(n); return same(pick, real); };
const turns = (p: Path) => `way ${p[0] + 1}, then ${p[1] + 1}, then ${p[2] + 1}`;
/** On the still no way can light up, so that of the coin lies over it: behind the words, and in the shade that the stage has on its left. */
const BAND: React.CSSProperties = { position: "absolute", inset: 0, zIndex: -1, width: "100%", height: "100%", fill: "#FF9A4A", stroke: "#FF9A4A", filter: "drop-shadow(0 0 5px #FF7A1F) drop-shadow(0 0 26px #E8661A)", maskImage: "linear-gradient(90deg, rgba(0,0,0,.34), rgba(0,0,0,.7) 26%, #000 44%)" };

export default function Bloodhound() {
  const [now, put] = React.useState<Now>({ n: 1, open: false, on: false, end: false, seen: false, rev: false, tries: 0, hits: 0 }), lies = React.useRef<SVGPathElement>(null);
  const { n, open, on, end, seen, rev, tries, hits } = now, set = useStage(), still = useStill(), { pick, real } = trail(n), all = nf(ways(RING)), luck = `1\u00a0in\u00a0${all}`;
  React.useEffect(() => set({ run: on ? n : 0, open: +open, rev: +rev }));
  // where the picture comes to a stand on the way, the run is over
  React.useEffect(() => { if (still) put(stop); }, [still]);

  const lay = (open: boolean) => put((s) => ({ ...s, n: s.n + 1, open, on: false, end: false, rev: false }));
  const go = () => put((s) => { const next = { ...s, n: s.n + +s.on, on: true, end: false, rev: false }; return still ? stop(next) : next; });
  // on the still the ends of the first seven ways are outside the picture or behind the card
  const [x, z] = at(1, real[0]), mark: V3 | string | null = !still ? "mark" : real[0] > 6 ? [x, height(x, z) + 14, z] : null;
  // the camera does not follow the hound all the way, so at the end of a run what is orange may be outside the picture
  const lit = still || !on || (end && seen);
  const went = open ? "" : [end && `the hound took ${turns(pick)}`, rev && `the coin took ${turns(real)}`].filter(Boolean).join(", and ");

  return (
    <Frame
      id="bloodhound" scene={() => import("./scene")} data={{ run: n }} title={<>Where did the <em>scent go?</em></>} wide={10} past={open || end}
      onFrame={(v, place) => {
        lies.current?.setAttribute("d", band(real, v.project));
        const at = place("end");
        if (on && !end && at?.[0] === n) put((s) => stop(s, at[1] > 0));
      }}
      over={open || rev ? <>
        {still ? <svg aria-hidden="true" style={BAND}><path ref={lies} /></svg> : null}
        {mark ? <Label at={mark} dx={12} dy={-34}><b style={{ font: "inherit", color: "#FFB27A" }}>where the coin went</b></Label> : null}
      </> : null}
      say={
        <>
          <span className="sr-only">Trail {n}. </span>
          {open ? end ? <><b>There it is.</b><p>Three payments, and it never had to guess. That is how a payment with Bitcoin can be followed.</p></>
            : on ? <><b>It has the scent.</b><p>On an open ledger each payment points to the one before it. There is one way, and nothing to choose.</p></>
            : <><b>One trail.</b><p>On an open ledger each payment points to the one before it, for everybody to see and for all time.</p></>
          : end ? right(n) ? <><b>Right, for once.</b><p>One in {all} runs ends like this. The hound doesn’t know that it is the one.</p></>
              : <><b>It stands in the snow.</b><p>After three payments there were {all} ways. {rev && lit ? "The orange one" : "One of them"} was right, and nothing tells the hound that it isn’t on it.</p></>
            : on ? <><b>It has the scent.</b><p>At each payment sixteen coins could have been spent. The hound has to pick one, and then again, and again.</p></>
            : <><b>Sixteen ways, three times.</b><p>Somebody paid, was paid from it, and paid again. A hound that wants to know where the coin went has to choose at every ring.</p></>}
          {open && rev ? <p>There is only the one{lit ? ", and it is marked" : ""}.</p> : null}
          {still && (open || end) ? <p>The picture stands still and shows {open ? "a trail with rings" : "the start"}.</p> : null}
          {went ? <p className={still ? undefined : "sr-only"}>Counted from the left, {went}.</p> : null}
        </>
      }
      score={
        open ? end ? <>1 way · <b>1 in 1</b></> : on ? null : "1 way"
        : tries ? <><b>{nf(hits)}</b> right of <b>{nf(tries)}</b> · luck alone: {luck}</> : <>Luck alone: <b>{luck}</b></>
      }
      dock={
        <>
          <Btn pri onClick={go}>Let it run</Btn>
          <Choice label="What kind of trail" list={["A ring at each payment", "An open ledger"]} at={+open} pick={(i) => lay(i === 1)} />
          <Btn aria-pressed={rev} onClick={() => put((s) => ({ ...s, rev: !s.rev }))}>Show the way</Btn>
        </>
      }
    >
      <Part
        title={<>Three payments <em>later</em></>} side={<Source of={ring16}>Every upgrade and its ring</Source>}
        text="A grain for each coin that it could have come from, three payments back, if a guesser has nothing but luck. The smallest ring grew from upgrade to upgrade."
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", rowGap: 26, textAlign: "center" }}>
          <Cluster ring={1} when={`until ${day(ring3)}`} />
          {[ring3, ring5, ring7, ring11, ring16].map((f) => <Cluster key={f.ring} ring={f.ring} when={`from ${day(f)}`} />)}
        </div>
      </Part>
      <Part title={<>What a real tracker <em>has</em></>} text="More than luck, and less than a trail.">
        <div className="three">
          <div><b>The age of a coin</b><p>People spend coins soon after they get them. Wallets pick the fifteen others to look the same, and how well they do it is a question of its own. <To sim="ospead" /></p></div>
          <div><b>What you tell an exchange</b><p>It knows your name, the day and the amount. What you do after that, it can only guess.</p></div>
          <div><b>Who runs your node</b><p>Whoever owns it sees your internet address, and that you sent something. <To sim="dandelion" /></p></div>
        </div>
      </Part>
    </Frame>
  );
}

const day = (f: { day: string }) => dmy(Date.parse(f.day), true);

/** The way to another simulator, by its name. */
function To({ sim }: { sim: string }) {
  const { href, name } = SIMS.find((s) => s.id === sim)!;
  return <a href={href} style={{ textUnderlineOffset: 3 }}>{name}</a>;
}

/** A grain for each way. The mockup's six stood in one drawing, and each has the size that it had there. */
function Cluster({ ring, when }: { ring: number; when: string }) {
  const n = ways(ring);
  // each in a piece of its own: the six at once would hold up a slow computer
  const box = useDrawing(ring, (c, w) => void window.setTimeout(() => {
    const m = w / 2, R = w * 0.45, size = ring / RING, r = rng(3), it = Math.floor(n * 0.37), glow = c.createRadialGradient(m, m, 0, m, m, R * size * 1.2);
    glow.addColorStop(0, `rgba(120,90,220,${0.1 + 0.25 * size})`); glow.addColorStop(1, "rgba(120,90,220,0)");
    c.clearRect(0, 0, w, w); c.globalAlpha = 1; c.fillStyle = glow; c.fillRect(0, 0, w, w);
    for (let k = 0; k < n; k++) {
      const a = k * 2.39996, q = Math.sqrt((k + 0.5) / ways(RING)) * R;
      dotg(c, m + Math.cos(a) * q, m + Math.sin(a) * q, Math.min(1.25, R / 76), k === it ? "#FF9A4A" : "#B99BFF", k === it ? 1 : 0.35 + 0.6 * r());
    }
  }));
  return (
    <div>
      <div ref={box} className="cv" style={{ aspectRatio: "1" }} role="img" aria-label={n === 1 ? "One dot, and it is orange." : `${nf(n)} dots, and one of them is orange.`} />
      <b style={{ display: "block", font: "500 24px/1 var(--sans)" }}>{nf(n)}</b>
      <span style={{ display: "block", marginTop: 8, font: "500 13px/1.5 var(--mono)", color: "var(--mut)" }}>ring of {ring}<br />{when}</span>
    </div>
  );
}
