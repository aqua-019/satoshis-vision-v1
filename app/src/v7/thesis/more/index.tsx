/**
 * Market, after its first script: the feed, the walk along the wall, and below it what was left at the
 * bottom of each fall, what keeps it burning, and what speaks against it.
 * Ported from docs/v7-mockups/pages/src/live/41-thesis-page.js, with the text beside the drawings.
 */
import * as React from "react";
import { Link } from "react-router-dom";
import { useMarketHistory } from "@/data/useMarketHistory";
import { dmy, dotg, lin, txt, useDrawing, type Draw } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { FALLS, type At } from "../../markets/price/line";
import { NONE, monthName, usd } from "../../markets/price/say";
import { useCheckedAt, useStanding } from "../../standing";
import { R } from "../../../../scripts/routes.mjs";
import { AGAINST, COINGECKO, WHY, type Fact, type Source } from "./facts";
import { words } from "./live";
import type { Frames, Top } from "../page";
import { Walk } from "./walk";

export default function More({ frames, tell }: { frames: Frames; tell: React.Dispatch<React.SetStateAction<Top>> }) {
  const h = useMarketHistory(365), now = React.useMemo(() => words(h), [h]), settled = h.peers.attempted && !h.refreshing;
  const [fed, setFed] = React.useState(false);
  // the words follow each answer, and the wall is built once all of them are there
  React.useEffect(() => tell((was) => ({ data: settled ? now.data : was.data, lede: now.lede, from: fed ? now.from : undefined })), [now, settled, fed, tell]);
  return (
    <>
      <Walk now={now} frames={frames} fed={fed} setFed={setFed} />
      <div className="wrap">
        <Left low={now.low} />
        <Burning />
        <Against />
        <section className="b">
          <div className="card endc"><p>None of this says what the price does next. It says why the fire is still lit.</p><span className="src">Not advice to buy or to sell</span></div>
        </section>
      </div>
    </>
  );
}

/** The words, and in them what stands in {braces} as a day. */
const dated = (text: string, iso: string): React.ReactNode => {
  const [a, day, b] = text.split(/[{}]/);
  return day ? <>{a}<time dateTime={iso}>{day}</time>{b}</> : text;
};
const From = ({ src, on, iso }: { src: Source[]; on?: string; iso?: string }) => (
  <span className="src">
    {src.map(([who, href], i) => <React.Fragment key={who}>{i ? " · " : ""}<a href={href} target="_blank" rel="noopener noreferrer">{who} ↗</a></React.Fragment>)}
    {on ? <>, <time dateTime={iso}>{on}</time></> : null}
  </span>
);

/* ── four jars of a hundred grains ───────────────────────────────── */

/** `n` of a hundred grains are lit. The four jars share one row of chances, as in the mockup, where they were one drawing. */
const jar = (k: number, n: number): Draw => (c, w, _, css) => {
  const r = rng(31), z = w / 286, base = 258, per = 12, s = 22.2;
  for (let i = 0; i < k * 200; i++) r();
  c.scale(z, z);
  c.strokeStyle = `rgba(${css("--ink")}, .24)`; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(1, 2); c.lineTo(1, base - 16); c.quadraticCurveTo(1, base + 3, 20, base + 3); c.lineTo(266, base + 3); c.quadraticCurveTo(285, base + 3, 285, base - 16); c.lineTo(285, 2); c.stroke();
  for (let j = 0; j < 100; j++) {
    const row = Math.floor(j / per), x = 14 + s / 2 + (j % per) * s + (row % 2 ? 4 : -4) + (r() - 0.5) * 2, y = base - 12 - row * 20.5 + (r() - 0.5) * 2;
    if (j < n) { c.shadowColor = "#FF7A2E"; c.shadowBlur = 20 * z; dotg(c, x, y, 7.6, j % 3 ? "#FF9A4A" : "#FFD08A"); c.shadowBlur = 0; }
    else { c.globalAlpha = 0.5; c.strokeStyle = "#6b4a3a"; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 6.8, 0, 6.3); c.stroke(); }
  }
};

function Jar({ k, from, low }: { k: number; from: At; low: At }) {
  const n = Math.round((100 * low[1]) / from[1]), box = useDrawing([k, n], jar(k, n));
  const [y0, y1] = [from, low].map(([t]) => new Date(t).getUTCFullYear()), price = ([, p]: At) => (p < 10 ? usd(p) : "$" + p.toFixed(0)), day = ([t]: At, text: string | number) => <time dateTime={new Date(t).toISOString().slice(0, 10)}>{text}</time>;
  return (
    <li data-fact="">
      <span className="num">{y0 === y1 ? <>{day(from, monthName(from[0]).slice(0, 3))} to {day(low, monthName(low[0]).slice(0, 3) + " " + y1)}</> : <>{day(from, y0)} to {day(low, y1)}</>}</span>
      <div ref={box} className="jar" aria-hidden="true" />
      <b>{price(from)} → {price(low)}</b>
      <span className="num left">{n} of 100 left</span>
    </li>
  );
}

function Left({ low }: { low: At }) {
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">What was left <em>at the bottom</em></h2>
          <p>Each jar held 100 grains at the top of the price, and the first one at the first price that is kept. The lit ones are what remained at the low.</p>
        </div>
        <span className="src">Daily prices, <a href={COINGECKO[1]} target="_blank" rel="noopener noreferrer">CoinGecko ↗</a></span>
      </div>
      <ul className="jars">{FALLS.map(([from, end], k) => <Jar key={k} k={k} from={from} low={k === 3 ? low : end} />)}</ul>
    </section>
  );
}

/* ── six reasons ─────────────────────────────────────────────────── */

const LIT = "#FF9A4A", OUT = "#5c4336";
/** Each in a box of 370 by 112. `of`: so many grains, and so many of them lit; without it the month of a law, or one among all. */
const grains = (i: number, of?: [number, number]): Draw => (c, w) => {
  const r = rng(40 + i), W = 370, glow = (x: number, y: number, size: number, blur: number, a: number) => { c.shadowColor = "#FF7A2E"; c.shadowBlur = blur; dotg(c, x, y, size, LIT, a); c.shadowBlur = 0; };
  c.scale(w / W, w / W);
  if (of) {
    // 104 of them stand in rows of 26, so that they are four rows like the others
    const [n, lit] = of, per = n > 100 ? 26 : 25, s = W / per;
    for (let j = 0; j < n; j++) { const x = s / 2 + (j % per) * s, y = 14 + Math.floor(j / per) * 24; if (j < lit) glow(x, y, 4.7, 11, 0.75 + 0.25 * r()); else dotg(c, x, y, 3.4, OUT, 0.85); }
  } else if (i === 3) {
    for (let m = 0; m < 24; m++) for (let j = 0; j < 4; j++) { const x = 8 + m * 15.4, y = 14 + j * 24; if (m >= 12) glow(x, y, 4.4, 9, 0.6 + 0.4 * r()); else dotg(c, x, y, 3.2, OUT, 0.85); }
    lin(c, 8 + 11.5 * 15.4, 2, 8 + 11.5 * 15.4, 98, "#FFD9B8", [3, 4]);
  } else {
    for (let j = 0; j < 16; j++) dotg(c, 12 + (j % 4) * 15, 24 + Math.floor(j / 4) * 15, 4, "#FFD08A");
    for (let j = 0; j < 620; j++) { const x = 112 + r() * 250, y = 6 + r() * 92; dotg(c, x, y, 1.5 + r() * 1.3, r() < 0.12 ? "#FFD08A" : LIT, 0.25 + 0.75 * r()); }
    txt(c, "→", 84, 54, "#FFD9B8", "center", "500 20px Geist");
  }
};

function Reason({ i, of, big, iso, children, from }: { i: number; of?: [number, number]; big: string; iso: string; children: React.ReactNode; from: React.ReactNode }) {
  const box = useDrawing(i, grains(i, of));
  return <li data-fact=""><div ref={box} className="grains" aria-hidden="true" /><b>{dated(big, iso)}</b><p>{children}</p>{from}</li>;
}

function Burning() {
  const fork = useStanding("fork"), checked = Date.parse(useCheckedAt("fork"));
  const start = !fork ? NONE : fork.set ? fork.label : fork.label.replace(/^./, (c) => c.toLowerCase());
  return (
    <section className="b">
      <div className="sh"><div><h2 className="t">What keeps <em>it burning</em></h2><p>Reasons to want money that nobody can read. Each number has its source.</p></div></div>
      <ul className="why">
        {WHY.map((y, i) => <Reason key={i} i={i} of={y.of} big={y.big} iso={y.iso} from={<From src={y.src} on={y.on} iso={y.iso} />}>{dated(y.text, y.iso)}</Reason>)}
        <Reason i={5} big="16 → all" iso="" from={<span className="src">From the <Link to={R.FUTURE}>daily check</Link>, <time dateTime={new Date(checked).toISOString().slice(0, 10)}>{dmy(checked, true)}</time></span>}>
          FCMP++ hides a payment among every coin on the chain and not among 16. Its start: {start}.
        </Reason>
      </ul>
    </section>
  );
}

/* ── what speaks against it ──────────────────────────────────────── */

function Against() {
  const li = ({ big, text, iso, src }: Fact) => <li key={big} data-fact=""><b>{big}</b><p>{dated(text, iso)}</p><From src={src} /></li>;
  return (
    <section className="b two2">
      <div>
        <h2 className="t">What speaks <em>against it</em></h2>
        <p className="mut lead">A thesis that hides its weak side is an advertisement. These are real.</p>
      </div>
      <ul className="agst">
        {AGAINST.map(li)}
        <li><b>The mathematics can age</b><p>Keys that hold today need not hold forever. A proposal moves everything to larger curves. Its state is on the <Link to={R.FUTURE}>Updates page</Link>.</p></li>
      </ul>
    </section>
  );
}
