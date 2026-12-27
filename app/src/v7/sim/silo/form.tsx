/** The Grain silo shows what new coins are for: two silos that leak, and one of them is filled up for ever. Ported from docs/v7-mockups/pages/src/sims/94-silo.js. */
import * as React from "react";
import { useStage, type Place, type View } from "@/stage";
import { dotg, glowline, lin, txt, useDrawing } from "@/stage/draw";
import { Frame, Label, useStill } from "../frame";
import { BLOCK } from "../hearth/coins";
import { useCoins } from "../hearth/live";
import { simAddress } from "../list";
import { Part, Slider, Source, WorkedOut, axis, inkOf } from "../parts";
import { rng } from "../random";
import { coins as sum, half, rule } from "./facts";
import { FIRST, YEARS, amount, card, percent, run, settles, type Run } from "./grain";

import.meta.glob("./stills/index.ts", { eager: true });

const BTC = "#BFD6FF", XMR = "#FFB27A", title = (color: string): React.CSSProperties => ({ font: "italic 500 30px/1.12 var(--voice)", color });
/** Up to there the frame has no words in the picture. */
const PHONE = "(max-width: 900px)";
const onPhone = (f: () => void) => { const m = matchMedia(PHONE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };

export default function Silo() {
  const coins = useCoins(), still = useStill(), set = useStage(), phone = React.useSyncExternalStore(onPhone, () => matchMedia(PHONE).matches, () => false);
  const [{ years, lost }, put] = React.useState({ years: 0, lost: 1000 * FIRST }), loss = lost / 1000;
  const r = React.useMemo(() => run(coins.xmr, loss), [coins, loss]), says = card(r, coins, years, loss), past = years > 0 || loss !== FIRST;
  const btc = React.useRef<HTMLSpanElement>(null), xmr = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => set({ years, loss, coins: coins.xmr }));

  /** The coins run along with the picture. Where it stands they are those of the year that was chosen. */
  const count = (v: View, place: Place) => {
    const now = v.moving ? place("now") : null;
    for (const [{ current: el }, n] of [[btc, now ? now[0] : r.btc[years]], [xmr, now ? now[1] : r.xmr[years]]] as const) {
      const says = amount(n);
      if (el && el.textContent !== says) el.textContent = says;
    }
  };
  const plate = (x: number, name: string, color: string | undefined, ref: React.Ref<HTMLSpanElement>, first: number) => (
    <Label at={[x, 304, 0]} x={-0.5} y={-1} style={{ fontSize: 15, textAlign: "center", color }}>{name}<span ref={ref}>{amount(first)}</span></Label>
  );

  return (
    <Frame
      id="silo" scene={() => import("./scene")} title={<>What is left <em>in the end?</em></>} wide={11} card={382} past={past} onFrame={count}
      over={<>{plate(-196, "Bitcoin", undefined, btc, r.btc[0])}{plate(196, "Monero", XMR, xmr, r.xmr[0])}</>}
      say={
        <>
          <b>{says.head}</b>
          <p>{says.text}</p>
          <p className={phone ? undefined : "sr-only"}>{says.left}</p>
          {says.of ? <p>{says.of}</p> : null}
          {still && past ? <p>The picture stands still and shows the silos as they are now, with {percent(FIRST)} lost each year.</p> : null}
        </>
      }
      score={<>{says.fig[0]}<b>{says.fig[1]}</b></>}
      dock={
        <>
          <Slider label="Years from now" min={0} max={YEARS} at={years} says={years ? `${years} ${years === 1 ? "year" : "years"}` : "now"} move={(to) => put({ years: to, lost })} />
          <Slider label="Lost each year" min={0} max={20} at={lost} says={percent(loss)} move={(to) => put({ years, lost: to })} />
          <span style={{ padding: "6px 10px", borderRadius: 7, background: "rgba(8,8,10,.78)", font: "500 13px/1.4 var(--mono)", color: "var(--mut)" }}>Nobody knows how much is lost</span>
        </>
      }
    >
      <Part title={<>Three hundred <em>years</em></>} text="How many coins can still be spent, if this share of them is lost each year. Nobody knows the real share." side={<WorkedOut />}>
        <Left r={r} loss={loss} />
      </Part>
      <Part title={<>Two ways <em>to pay a miner</em></>}>
        <div className="two3">
          <div>
            <b style={title(BTC)}>Bitcoin: half as much every four years</b>
            <p className="mut" style={{ marginTop: 10 }}>No more than 21 million will ever be made. Around the year 2140 the last ones come, and then a miner lives on fees. What is lost is never made up for.</p>
            <p style={{ marginTop: 14 }}><Source of={half}>Bitcoin’s rule in the code</Source></p>
          </div>
          <div>
            <b style={title(XMR)}>Monero: the same few for ever</b>
            <p className="mut" style={{ marginTop: 10 }}>{BLOCK} XMR come with each block. As a share of all coins that is less each year. If one coin in 200 is lost each year, as many are lost as come in once there are {amount(settles(1 / 200))}, and there it stays. <a href={simAddress("hearth")}>Eternal hearth</a></p>
            <p style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", marginTop: 14 }}><Source of={rule}>Monero’s rule in the code</Source><Source of={sum}>Its formula</Source></p>
          </div>
        </div>
      </Part>
    </Frame>
  );
}

/** What is left of both, year by year. */
function Left({ r, loss }: { r: Run; loss: number }) {
  const box = useDrawing([r.xmr[0], loss], (c, W, H, css) => {
    const base = H - 44, most = Math.max(24e6, ...r.btc, ...r.xmr) * 1.08, X = (y: number) => (y / YEARS) * (W - 8) + 4, Y = (n: number) => base - (n / most) * (base - 22), q = rng(12), font = "500 15px Geist";
    for (let n = 1e7; n < most; n += 1e7) { lin(c, 0, Y(n), W, Y(n), inkOf(css, 0.09)); txt(c, `${n / 1e6} million`, W - 2, Y(n) - 7, inkOf(css, 0.55), "right"); }
    for (const [of, color] of [[r.btc, "#8FB4FF"], [r.xmr, "#FF9A4A"]] as const) {
      for (let i = 0; i < 4200; i++) { const y = q() * YEARS; dotg(c, X(y), base - q() * (base - Y(of[Math.floor(y)])), 1.05, color, 0.1 + 0.34 * q()); }
      glowline(c, of.map((n, y) => [X(y), Y(n)]), color, 2.4, 13);
    }
    lin(c, 0, base, W, base, inkOf(css, 0.2));
    axis(c, base + 24, inkOf(css, 0.7), (W < 700 ? [0, 150, 300] : [0, 50, 100, 150, 200, 250, 300]).map((y) => [y ? `in ${y} years` : "now", X(y), y === 0 ? "left" : y === YEARS ? "right" : "center"]));
    // the names, at their lines: Monero's above it, Bitcoin's below it as long as there is room
    const at = 210, low = Y(r.btc[at]);
    txt(c, "Monero", X(at), Y(r.xmr[at]) - 16, XMR, "center", font);
    txt(c, "Bitcoin", X(at), low + (low + 28 < base - 2 ? 28 : -16), BTC, "center", font);
  });
  const then = (of: number[]) => `${amount(of[100])}, ${amount(of[200])} and ${amount(of[300])}`;
  return <div ref={box} className="cv" role="img" style={{ height: 380 }} aria-label={`What can still be spent after 100, 200 and 300 years with ${loss ? `${percent(loss)} lost each year` : "nothing lost"}. Bitcoin: ${then(r.btc)}. Monero: ${then(r.xmr)}.`} />;
}
