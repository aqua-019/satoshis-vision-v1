/** Thermostat: what is asked of the miners finds its way back to what they do. Ported from #thermostat in docs/v7-mockups/pages/src/sims. */
import * as React from "react";
import { useStage, type Place, type V3, type View } from "@/stage";
import { dotg, glowline, lin, txt, useDrawing } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { Btn, Choice, Part, Slider, Source, WorkedOut, axis, inkOf, nf } from "../parts";
import { made, rule } from "./facts";
import { MINERS, at, ms, run } from "./run";
import "./form.css";

import.meta.glob("./stills/index.ts", { eager: true });

/** Which way the words at the two needles go: away from the middle, and the nearer the ends are in height, the further up from the higher one. */
const beside = (work: V3, goal: V3) => {
  const left = work[0] < 0, up = work[1] - goal[1], more = left === goal[0] < 0 ? 0.23 * Math.max(0, Math.ceil((45 - Math.abs(up)) / 9)) : 0;
  return [left ? -1 : 0, up > 0 ? -0.5 - more : -0.5, goal[0] < 0 ? -1 : 0, up > 0 ? -0.5 : -0.5 - more];
};
const pct = (x: number) => `${nf(100 * x)}%`;

export default function Thermostat() {
  const [{ mode, from, h, side }, put] = React.useState({ mode: 0, from: 0, h: MINERS[0].still as number, side: [-1, -0.5, -1, -0.5] });
  const set = useStage(), still = useStill(), m = MINERS[mode], now = at(run(mode), h), past = mode > 0 || h !== MINERS[0].still;
  React.useEffect(() => set({ mode, from }));

  const look = (_: View, place: Place) => {
    const c = place("clock"), work = place("work"), goal = place("goal");
    if (!c || !work || !goal) return;
    const to = beside(work, goal), on = !still && c[1] === mode && c[2] === from && Math.floor(c[0] * 4) !== Math.floor(h * 4);
    if (on || to.join() !== side.join()) put((s) => ({ ...s, side: to, h: on ? c[0] : s.h }));
  };
  const begin = (k: number, h: number) => put((s) => ({ ...s, mode: k, from: s.from + 1, h }));

  return (
    <Frame
      id="thermostat" scene={() => import("./scene")} title={<>It finds its way <em>back.</em></>} wide={11} card={360} onFrame={look} past={past}
      over={
        <>
          <Label at="work" x={side[0]} y={side[1]}><b style={{ color: "#FFB27A", fontWeight: "inherit" }}>the miners’ work</b></Label>
          <Label at="goal" x={side[2]} y={side[3]}><b style={{ color: "#BFE2FF", fontWeight: "inherit" }}>what is asked of them</b></Label>
        </>
      }
      say={
        <>
          <span className="sr-only">Run {from + 1}. </span>
          <b>{m.title}.</b>
          <p>{m.text}</p>
          {still && past ? <p>The picture stands still. It shows hour {MINERS[0].still} with half of the miners gone.</p> : null}
        </>
      }
      running={
        <>
          Hour <b>{Math.floor(h)}</b> · a block every <b>{ms(now.gap)}</b>
          {still ? <><br />work <b>{pct(now.power)}</b>, asked <b>{pct(now.asked)}</b> of the day before</> : null}
        </>
      }
      dock={
        <>
          <Choice label="What the miners do" list={MINERS.map((x) => x.name)} at={mode} pick={(k) => begin(k, still ? MINERS[k].still : 0)} />
          <Btn onClick={() => begin(mode, 0)}>From the start</Btn>
          {still ? <Slider label="Hour" min={0} max={m.hours} at={Math.floor(h)} says={`${Math.floor(h)}, a block every ${ms(now.gap)}`} move={(h) => put((s) => ({ ...s, h }))} /> : null}
        </>
      }
    >
      <Hours mode={mode} />
      <Why />
    </Frame>
  );
}

const Hours = React.memo(({ mode }: { mode: number }) => (
  <Part title={<>Hour <em>by hour</em></>} text="Orange is the work of the miners, blue what is asked of them. Below stands how long a block takes, a grain for each." side={<WorkedOut />}>
    <Drawn mode={mode} />
  </Part>
));

function Drawn({ mode }: { mode: number }) {
  const box = useDrawing(mode, (c, W, _, css) => {
    const { hours } = MINERS[mode], all = run(mode).filter((b) => b.h > 0 && b.h < hours), top = Math.max(...all.map((b) => b.power)) * 1.12;
    const x = (h: number) => (h / hours) * W, y = (v: number) => 196 - (v / top) * 180, y2 = (s: number) => 252 + (1 - Math.min(1, s / 900)) * 112;
    axis(c, 226, inkOf(css, 0.66), Array.from({ length: 7 }, (_, i) => { const h = (i * hours) / 6; return [i ? `${Math.round(h)} h` : "0", x(h), i === 0 ? "left" : i === 6 ? "right" : "center"]; }));
    lin(c, 0, 204, W, 204, inkOf(css, 0.18));
    const some = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 700)) === 0);
    glowline(c, some.map((b) => [x(b.h), y(b.power)]), "#FF9A4A", 2.2, 12);
    glowline(c, some.map((b) => [x(b.h), y(b.asked)]), "#7FC4FF", 2.2, 12);
    for (const b of all) dotg(c, x(b.h), y2(b.gap), 1.7, b.gap > 480 ? "#FFB070" : "#7FC4FF", 0.6);
    lin(c, 0, y2(rule.seconds), W, y2(rule.seconds), "rgba(140,255,184,.6)", [3, 5]);
    // words over the grains have a dark ground, so that they can be read
    for (const [says, y, color] of [["2 minutes", y2(rule.seconds) - 7, "#8CFFB8"], ["15 minutes or more", 250, inkOf(css, 0.6)]] as const) {
      Object.assign(c, { font: '500 12.5px "JetBrains Mono"', globalAlpha: 0.8, fillStyle: css("--bg") });
      const w = c.measureText(says).width + 8;
      c.fillRect(W - w, y - 13, w, 18);
      txt(c, says, W - 2, y, color, "right");
    }
  });
  return <div ref={box} className="cv" style={{ height: 380 }} role="img" aria-label={MINERS[mode].drawn} />;
}

const Why = React.memo(() => (
  <Part
    title={<>Why it doesn’t <em>jump</em></>} text="A network that reacts at once can be played with. Monero looks back about a day."
    side={<div><Source of={rule}>{rule.blocks}, {rule.newest} and {rule.ends}</Source> <Source of={made}>the rule itself</Source></div>}
  >
    <div className="three">
      <div><b className="fig">{rule.blocks}</b><p>blocks are looked at, a day in all.</p></div>
      <div><b className="fig">{rule.newest}</b><p>of the newest are left out, so that nobody can steer by what he has just done.</p></div>
      <div><b className="fig">{rule.ends} + {rule.ends}</b><p>of the earliest and the latest times don’t count. A clock that is wrong does no harm.</p></div>
    </div>
  </Part>
));
