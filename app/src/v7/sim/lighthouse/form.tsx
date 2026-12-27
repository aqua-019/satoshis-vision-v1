/** Lighthouse: all the miners as one light, and when yours finds a block. Ported from #lighthouse in docs/v7-mockups/pages/src/sims. */
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData } from "@/data/feed-status";
import { useStage } from "@/stage";
import { dotg, lin, txt, useDrawing } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { simAddress } from "../list";
import { Part, Slider, Source, Thousand, WorkedOut, inkOf, nf } from "../parts";
import { rng } from "../random";
import { block, speeds } from "./facts";
import { READING, START, alone, coins, like, long, odds, parts, power, speed, thousand } from "./odds";

import.meta.glob("./stills/index.ts", { eager: true });

type Odds = ReturnType<typeof odds>;

/**
 * The hashrate of the network as the site has it today. While the first answer is on its way there is
 * none, and where no answer comes it is the reading of a day, which is named.
 */
function useRate(): { rate: number | null; day?: string } {
  const { hashrate, status: { network } } = useMoneroLive(), [late, setLate] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setLate(true), 3000); return () => clearTimeout(t); }, []);
  if (hasData(network) && hashrate > 0 && Date.now() - network.at < 864e5) return { rate: hashrate };
  return network.phase === "loading" && !network.fails && !late ? { rate: null } : READING;
}

/** Two lines at a light, one below the other. Behind yours it is darker than behind other labels, because its beam sweeps over them. */
const two = { display: "block", textAlign: "center", fontWeight: "inherit" } as const;
const YOU: React.CSSProperties = { ...two, margin: -5, padding: 5, borderRadius: 3, background: "rgba(5, 5, 6, .6)", color: "#FFB27A" };

export default function Lighthouse() {
  const [at, move] = React.useState(START), { rate, day } = useRate(), set = useStage(), still = useStill(), mine = speed(at);
  const o = React.useMemo(() => (rate ? odds(rate, speed(at)) : null), [rate, at]);
  React.useEffect(() => set({ at }));

  return (
    <Frame
      id="lighthouse" scene={() => import("./scene")} title={<>When will <em>you find one?</em></>} wide={10} card={360} aloud={false} past={at !== START}
      chips={<span className="chip model">Model, with {day ? `the hashrate of ${day}` : "today’s hashrate"}</span>}
      over={
        <>
          <Label className="lab high" at={[-20, 300, -120]} x={-0.5} y={-1}><b style={two}>all miners<span>{rate ? power(rate) : "—"}</span></b></Label>
          <Label at={[236, -16, 214]} x={-0.5}><b style={YOU}>you<span>{power(mine)}</span></b></Label>
        </>
      }
      say={
        <>
          <b>Every {o ? long(o.days) : "—"}.</b>
          <p>
            About what {like(mine)}. That is how long it takes on average to find a block alone. It can be tonight, and it
            can {o && o.days < 730 ? "take three times as long" : "be never"}.
          </p>
          {still && at !== START ? <p>The picture stands still. It shows your light at {power(speed(START))}.</p> : null}
        </>
      }
      score={<>1 guess in <b>{o ? nf(o.guess) : "—"}</b> is yours</>}
      dock={<Slider label="Your computer" min={0} max={100} at={at} says={power(mine)} move={move} />}
    >
      <People o={o} />
      <Hash />
    </Frame>
  );
}

/** Of a drawing that has nothing to show yet. */
const YET = "Nothing yet. The hashrate is on its way.";

const People = React.memo(({ o }: { o: Odds | null }) => {
  const on = React.useMemo(() => thousand(o?.sure ?? 0), [o]), n = on.filter(Boolean).length;
  return (
    <Part
      title={<>A thousand people <em>with your computer</em></>}
      text={`Each of them mines alone for a year. A grain lights up when that year brings a block, and ${block.xmr} XMR with it.`}
      side={<div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px" }}><Source of={block}>{block.xmr} XMR a block</Source><WorkedOut /></div>}
    >
      <div className="two3">
        <div>
          <div className="big3"><b style={{ minWidth: "2.6ch" }}>{o ? nf(n) : "—"}</b><span>of 1,000 find{n === 1 ? "s" : ""} at least one</span></div>
          <Thousand on={on} label={o ? `1,000 dots, one for each. ${nf(n)} of them ${n === 1 ? "is" : "are"} lit.` : YET} />
        </div>
        <div>
          {/* where both do not fit side by side, the words go below */}
          <div className="big3" style={{ flexWrap: "wrap", rowGap: 6 }}>
            <b style={{ minWidth: 0, fontSize: 46 }}>{o ? coins(o.xmr) : "—"} XMR</b>
            <span>a year on average, alone as well as together. Together it comes in small parts, and often</span>
          </div>
          <Year year={o?.year ?? 0} />
        </div>
      </div>
    </Part>
  );
});

function Year({ year }: { year: number }) {
  const times = React.useMemo(() => (year ? alone(year) : []), [year]), n = times.length;
  const box = useDrawing(year, (c, W, _, css) => {
    const r = rng(9), some = year ? parts(year) : 0;
    txt(c, "alone", 0, 16, inkOf(css, 0.8), "left", "500 15px Geist");
    txt(c, "with P2Pool", 0, 124, inkOf(css, 0.8), "left", "500 15px Geist");
    lin(c, 0, 88, W, 88, inkOf(css, 0.2));
    lin(c, 0, 186, W, 186, inkOf(css, 0.2));
    let last = -1;
    for (const t of times) {
      const x = t * W;
      // of blocks that stand on one another one is enough
      if (x - last < 0.5) continue;
      last = x;
      const glow = c.createRadialGradient(x, 80, 0, x, 80, 22);
      glow.addColorStop(0, "#FF9A4Acc"); glow.addColorStop(1, "#FF9A4A00");
      c.globalAlpha = year > 30 ? 0.3 : 1; c.fillStyle = glow; c.fillRect(x - 22, 58, 44, 44);
      dotg(c, x, 80, 5, "#FFC38E", 1);
    }
    if (year && !n) txt(c, "nothing this year", W / 2, 70, inkOf(css, 0.66), "center");
    for (let i = 0; i < some; i++) dotg(c, ((i + 0.2 + 0.6 * r()) / some) * W, 180, 1.8 + 1.1 * r(), "#7FC4FF", 0.85);
    txt(c, "January", 0, 206, inkOf(css, 0.66));
    txt(c, "December", W, 206, inkOf(css, 0.66), "right");
  });
  const says = `One year alone: ${n ? nf(n) : "no"} block${n === 1 ? "" : "s"}. The same year with P2Pool: small parts from January to December.`;
  return <div ref={box} className="cv" style={{ height: 210 }} role="img" aria-label={year ? says : YET} />;
}

const Hash = React.memo(() => (
  <Part title={<>What a hash <em>is</em></>}>
    <div className="three">
      <div><b>A guess</b><p>A miner mixes the block with a number and looks at the result. It is good or it isn’t, and there is no way to get closer.</p></div>
      <div>
        <b>Made for computers like yours</b>
        <p>RandomX, Monero’s way of guessing, runs small random programs. An ordinary processor is good at that, so everybody can take part.</p>
        <p><Source of={speeds}>{nf(speeds.laptop)} H/s in a laptop of 2017, {nf(speeds.desktop)} in a desktop of 2018</Source></p>
      </div>
      <div><b>More light, same beat</b><p>When more miners come, the task gets harder, and a block still takes two minutes. <a href={simAddress("thermostat")}>Thermostat</a></p></div>
    </div>
  </Part>
));
