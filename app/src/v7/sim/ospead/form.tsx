/** Camouflage tailor shows why the decoys of a ring have to be as old as real coins. Ported from docs/v7-mockups/pages/src/sims/90-ospead.js. */
import * as React from "react";
import { cssColor } from "@/design/canvasColor";
import { observeDrawable } from "@/design/usePageActive";
import { useVisual } from "@/design/VisualContext";
import { useStage } from "@/stage";
import { cvs, dmy, dotg, glowline, lin, txt, type Draw } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { simAddress } from "../list";
import { Btn, Part, Slider, Source, WorkedOut, axis, inkOf, nf } from "../parts";
import { rng } from "../random";
import { ospead, upgrade, wallet } from "./facts";
import { FIRST, MARKS, N, RING, age, at, best, cut, real, sixteen, thousand, type Ring } from "./tailor";

import.meta.glob("./stills/index.ts", { eager: true });

const words = (s: number) =>
  s < 0.3 ? <><b>Too short below.</b><p>Many coins are spent in their first hours. The decoys are mostly older, so a young coin stands out in red. Above, the coat is far too wide.</p></>
    : s < 0.85 ? <><b>It gets closer.</b><p>There is less red to see, and the best guess is wrong more often.</p></>
      : <><b>It fits.</b><p>The decoys are as young and as old as real coins. A guess is now hardly better than chance.</p></>;

export default function Ospead() {
  // `s` is the cut that is seen, `goal` where it goes, `said` the one that was read out, `turn` how often it was changed
  const [{ s, goal, said, turn }, put] = React.useState({ s: 0, goal: 0, said: 0, turn: 0 });
  const set = useStage(), still = useStill(), going = s !== goal, back = goal > 0.5, step = Math.round(s * 100);
  const right = React.useMemo(() => best(cut(s)), [s]), ear = React.useMemo(() => best(cut(said)), [said]);
  React.useEffect(() => set({ s }));

  // the button leads there in about two seconds, and the picture, the card and the drawings below go along
  React.useEffect(() => {
    if (!going) return;
    let last = performance.now(), next = requestAnimationFrame(function step(t) {
      const dt = Math.min(Math.max(t - last, 0), 100);
      last = t;
      put((c) => { const s = c.goal + (c.s - c.goal) * 0.955 ** (dt * 0.06); return { ...c, s: Math.abs(c.goal - s) < 0.004 ? c.goal : s }; });
      next = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(next);
  }, [going]);
  // the ear gets where it ends, and not every step on the way
  React.useEffect(() => {
    if (said === goal) return;
    const wait = window.setTimeout(() => put((c) => ({ ...c, said: c.goal })), 400);
    return () => window.clearTimeout(wait);
  }, [said, goal]);

  return (
    <Frame
      id="ospead" scene={() => import("./scene")} title={<>Does the coat <em>fit?</em></>} wide={9} card={372} past={s > 0}
      over={
        <>
          {MARKS.map(([t], i) => <Label key={t} at={`m${i}`} y={-0.5} dx={8}><b style={{ font: "inherit", color: "#FFE9C4" }}>{t}</b></Label>)}
          <Label at="bare" x={-1} y={-0.5} dx={-44}><b style={{ font: "inherit", color: "#FF9AAA" }}>a real coin shows here</b></Label>
        </>
      }
      say={
        <>
          <div className="sr-only">{words(said)}<p>Right in {(ear * 100).toFixed(1)} of 100 rings, as if only {(1 / ear).toFixed(1)} coins stood there.</p></div>
          <div aria-hidden="true">{words(s)}</div>
          {still && said > 0 ? <p>The picture stands still and shows today’s cut.</p> : null}
        </>
      }
      running={<span aria-hidden="true">Right in <b>{(right * 100).toFixed(1)}</b> of 100 · as if only <b>{(1 / right).toFixed(1)}</b> stood there</span>}
      dock={
        <>
          <Slider
            label="The cut" min={0} max={100} at={step} says={step === 0 ? "as today" : step === 100 ? "the new one" : `${step}%`}
            move={(x) => put((c) => ({ ...c, s: x / 100, goal: x / 100, turn: c.turn + 1 }))}
          />
          <Btn pri onClick={() => put((c) => ({ ...c, goal: +!back, s: still ? +!back : c.s, turn: c.turn + 1 }))}>{back ? "Back to today’s" : "Cut it anew"}</Btn>
        </>
      }
    >
      <Sixteen s={step / 100} turn={turn} going={going} />
      <Part title={<>Why nobody wears it <em>yet</em></>} side={<Source of={ospead}>Rucknium, OSPEAD</Source>}>
        <div className="three">
          <div>
            <b className="fig">{ospead.today[0]} → {ospead.anew[0]}</b>
            <p>In so many of 100 rings the best guess is right, with today’s cut and with the new one. Rucknium, who researches for Monero, estimated it from the rings since August 2022. By pure chance it would be {(100 / RING).toFixed(1)}.</p>
          </div>
          <div>
            <b>All at once, or not at all</b>
            <p>If some wallets changed their coat and others didn’t, the coat itself would tell them apart. So it would have to come with <a href={upgrade.href}>an upgrade of the network</a>. <a href={wallet.href}>The wallets still cut the old way</a>, as of {dmy(Date.parse(wallet.day), true)}, and <a href={simAddress("decoy")}>Time tide</a> shows how.</p>
          </div>
          <div>
            <b>Then nobody needs a coat</b>
            <p>With FCMP++ a payment no longer hides among {RING} coins, but among all of them. <a href={simAddress("fcmp")}>Murmuration</a></p>
          </div>
        </div>
      </Part>
    </Frame>
  );
}

const Sixteen = React.memo(function Sixteen({ s, turn, going }: { s: number; turn: number; going: boolean }) {
  // the answer is read out after the button beside it, as a whole and once the cut is at rest, and not when the cut has been changed since
  const [{ seed, asked }, draw] = React.useState({ seed: FIRST, asked: -1 });
  const decoys = React.useMemo(() => cut(s), [s]), on = React.useMemo(() => thousand(decoys), [decoys]), ring = React.useMemo(() => sixteen(seed, decoys), [seed, decoys]);
  const n = on.filter(Boolean).length, own = age(ring.ages[0]), named = age(ring.ages[ring.guess]);
  return (
    <Part
      title={<>Sixteen coins, <em>one is real</em></>}
      text="An observer sees sixteen ages and names the one that the coat covers worst. Blue is how old real coins are, gold how old the decoys are. Nobody can see the real ages: blue is an estimate, shaped so that both published results come out. An age counts from the moment when the coin can be spent."
      side={<div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}><Btn onClick={() => draw({ seed: seed + 1, asked: turn })}>Another sixteen</Btn><WorkedOut /></div>}
    >
      <div className="two3">
        <div>
          <Curves decoys={decoys} ring={ring} seed={seed} />
          <p className="mut" aria-live={asked === turn && !going ? "polite" : "off"} aria-atomic="true" style={{ marginTop: 12, minHeight: "3em" }}>
            <span className="sr-only">{going ? null : `Ring ${seed - FIRST + 1}. `}</span>
            {ring.guess === 0
              ? <><span style={{ color: "#FF9AAA" }}>Right this time.</span> He named a coin that is {named} old, and it was the real one.</>
              : <><span style={{ color: "#BFE2FF" }}>Wrong.</span> He named a coin that is {named} old. The real one is {own === named ? "just as old" : `${own} old`}.</>}
          </p>
        </div>
        <div>
          <div className="big3"><b style={{ minWidth: "2.6ch" }}>{nf(n)}</b><span>of 1,000 guesses are right</span></div>
          <Guesses on={on} />
        </div>
      </div>
    </Part>
  );
});

/**
 * As useDrawing, but the canvas stays: these two change with every picture while the cut moves, and a new
 * canvas each time would flicker. Each is painted for itself, and only while it is seen.
 */
function useKept(data: unknown, draw: Draw) {
  const box = React.useRef<HTMLDivElement>(null), how = React.useRef(draw), ask = React.useRef(() => {});
  how.current = draw;
  const { theme } = useVisual();
  React.useEffect(() => {
    const el = box.current!, cv = document.createElement("canvas");
    let seen = false, late = true, due = 0, w = 0;
    const paint = () => {
      due = 0; late = false; w = el.clientWidth;
      const h = el.clientHeight, c = cvs(cv, w, h);
      cv.style.width = w + "px"; cv.style.height = h + "px";
      how.current(c, w, h, (name) => cssColor(name, el));
      // the first drawing asks for its letters, and they may still be on their way
      if (document.fonts?.status === "loading") void document.fonts.ready.then(ask.current);
    };
    const again = ask.current = () => { if (!seen) late = true; else due ||= window.setTimeout(paint); };
    cv.setAttribute("aria-hidden", "true");
    el.append(cv);
    const off = observeDrawable(el, (is) => { seen = is; if (is && late) again(); }), ro = new ResizeObserver(() => { if (w && el.clientWidth !== w) again(); });
    ro.observe(el);
    return () => { seen = false; window.clearTimeout(due); off(); ro.disconnect(); cv.remove(); };
  }, [theme]);
  React.useEffect(() => ask.current(), [data]);
  return box;
}

/** How old real coins are and how old the decoys are, as two hills of grains, and below them the sixteen. */
function Curves({ decoys, ring, seed }: { decoys: readonly number[]; ring: Ring; seed: number }) {
  const box = useKept(ring, (c, W, _h, css) => {
    const base = 250, r = rng(seed), top = Math.max(...cut(0)) * 1.1, X = (i: number) => ((i + 0.5) / N) * W;
    const hill = (P: readonly number[], color: string, light: number) => {
      const line = P.map((v, i): [number, number] => [X(i), base - ((i ? v : P[1]) / top) * 212]);
      for (let i = 1; i < N; i++) { const h = base - line[i][1]; for (let j = 0; j < h / 15; j++) dotg(c, line[i][0] + ((r() - 0.5) * W) / N, base - r() * h, 1.1, color, light * (0.3 + 0.6 * r())); }
      glowline(c, line.slice(1), color, 2.2, 12);
    };
    hill(decoys, "#FFC46B", 0.5);
    hill(real, "#7FC4FF", 0.42);
    lin(c, 0, base, W, base, inkOf(css, 0.22));
    for (const [, age] of MARKS) lin(c, at(age) * W, base, at(age) * W, base + 6, inkOf(css, 0.4));
    // on a phone the last word has room only at the edge
    axis(c, base + 76, inkOf(css, 0.7), MARKS.map(([says, age], i) => (W < 480 && i === 4 ? [says, W, "right"] : [says, at(age) * W])));
    // where one would touch another, it stands a row lower
    const at16: [x: number, row: number][] = [];
    for (const i of ring.ages) { const x = X(i); let row = 0; while (at16.some((o) => o[1] === row && Math.abs(o[0] - x) < 13)) row++; at16.push([x, row]); }
    const step = Math.min(13, 42 / Math.max(...at16.map((o) => o[1])));
    at16.forEach(([x, row], k) => {
      const y = base + 18 + row * step;
      if (k === 0) { c.shadowBlur = 14; c.shadowColor = "#7FC4FF"; }
      dotg(c, x, y, k === 0 ? 5.6 : 4.8, k === 0 ? "#BFE2FF" : "#FFC46B");
      c.shadowBlur = 0;
      if (k !== ring.guess) return;
      c.strokeStyle = "#FF6B7F"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 10, 0, 6.3); c.stroke();
      lin(c, x, y - 11, x, 30, "rgba(255,107,127,.7)", [3, 4]);
      const left = x > W - 90;
      txt(c, "his guess", x + (left ? -8 : 8), 38, "#FF9AAA", left ? "right" : "left", "500 14px Geist");
    });
  });
  return <div ref={box} className="cv" style={{ height: 330 }} role="img" aria-label="The ages of real coins and of decoys, and sixteen coins with the guess marked." />;
}

/** The grains of `Thousand`, on a canvas that stays. */
function Guesses({ on }: { on: readonly boolean[] }) {
  const box = useKept(on, (c, W) => {
    const g = W / 50;
    on.forEach((v, i) => {
      const x = ((i % 50) + 0.5) * g, y = (Math.floor(i / 50) + 0.5) * g, R = g * 0.95;
      if (!v) return dotg(c, x, y, g * 0.2, "#8F86A8", 0.42);
      const q = c.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, "#FF7A8Caa"); q.addColorStop(1, "#FF7A8C00");
      c.globalAlpha = 1; c.fillStyle = q; c.fillRect(x - R, y - R, 2 * R, 2 * R);
      dotg(c, x, y, g * 0.3, "#FF7A8C");
    });
  });
  return <div ref={box} className="cv" role="img" aria-label={`1,000 grains, ${on.filter(Boolean).length} of them lit.`} style={{ aspectRatio: "50 / 20" }} />;
}
