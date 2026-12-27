/**
 * Monero and Bitcoin, side by side: two houses at night.
 * Ported from #bitcoin in docs/v7-mockups/pages/src/monero. The small print is new: it holds the links of
 * facts.ts, and what the chain says today.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useMoneroLive } from "@/data/DataContext";
import { hasData, type FeedKey } from "@/data/feed-status";
import { NodeProvenance, Provenance } from "@/design/provenance";
import { Pin, Stage, useStage } from "@/stage";
import { dotg, lin, useDrawing, type Draw } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { TALL } from "@/stage/stills";
import tall from "./before/tall.webp";
import wide from "./before/wide.webp";
import { MONERO_A_DAY, bitcoins, pace, payouts, type Pay } from "./coins";
import { FACTS, READ, date, type Fact, type FactId } from "./facts";
import { useSupply } from "./supply";

import.meta.glob("./stills/index.ts", { eager: true });

const DAY = 86_400_000;
const never = () => () => {};
/** The day on which the page is read. The static page, and a clock that is behind, have the day of the sources. */
const useToday = () => React.useSyncExternalStore(never, () => Math.max(Date.parse(READ), Math.floor(Date.now() / DAY) * DAY), () => Date.parse(READ));

const nf = (n: number) => Math.round(n).toLocaleString("en-US");
const million = (n: number, digits: number) => (n / 1e6).toFixed(digits) + " million";
const rate = (h: number) => (h >= 1e9 ? `${(h / 1e9).toFixed(2)} GH/s` : `${(h / 1e6).toFixed(1)} MH/s`);

/** The link of a fixed fact. One of them stands on this site. */
function Src({ of, children }: { of: FactId; children?: React.ReactNode }) {
  const { href, name }: Fact = FACTS[of];
  if (href.startsWith("/")) return <a href={href} data-fact={of}>{children ?? name}</a>;
  return <a href={href} target="_blank" rel="noopener noreferrer" data-fact={of}>{children ?? name} ↗</a>;
}

/** What the picture shows, in words, which are read out. */
const SHOWN = [
  { name: "Tonight", says: "One house shows all it has. Of the other you see that somebody is home." },
  { name: "Where the coins were before", says: "Every house that these coins were in before, and the way from each to the next." },
];

function Dock() {
  const set = useStage(), [mode, setMode] = React.useState(0);
  return (
    <>
      {/* where nothing moves, the second one has a still as well. Where the canvas is, page.css does not show it, and so nobody fetches it */}
      {mode ? <picture className="before"><source media={TALL} srcSet={tall} /><img loading="lazy" src={wide} alt="" /></picture> : null}
      <div className="dock">
        <div className="seg" role="group" aria-label="What is shown">
          {SHOWN.map((s, i) => <button key={s.name} type="button" aria-pressed={mode === i} onClick={() => { setMode(i); set({ mode: i }); }}>{s.name}</button>)}
        </div>
        <span className="src" aria-live="polite">{SHOWN[mode].says}</span>
        {/* page.css shows this where no script runs, because nobody can press the second button there */}
        <span className="src noscript">{`${SHOWN[1].name}: ${SHOWN[1].says}`}</span>
      </div>
    </>
  );
}

interface RowProps { name: string; btc: string; xmr: React.ReactNode; btcSrc?: React.ReactNode; xmrSrc?: React.ReactNode }

function Row({ name, btc, xmr, btcSrc, xmrSrc }: RowProps) {
  return (
    <tr role="row">
      <th role="rowheader" scope="row">{name}</th>
      <td role="cell" className="a">{btc}{btcSrc ? <span className="src">{btcSrc}</span> : null}</td>
      <td role="cell" className="c">{xmr}{xmrSrc ? <span className="src">{xmrSrc}</span> : null}</td>
    </tr>
  );
}

function SideBySide({ today }: { today: number }) {
  const { status, blocks, hashrate } = useMoneroLive(), supply = useSupply(), btc = bitcoins(today);
  const last = hasData(status.blocks) ? blocks[0] : undefined, each = hasData(status.blocks) ? pace(blocks) : null;
  /** A figure of the chain and where it is from, or a dash. */
  const live = (id: string, key: FeedKey, says: string, value?: string | null) => (
    <> · {says} <span data-live={id}>{value ?? "—"}</span> <NodeProvenance source="node" bare keys={[key]} status={status} /></>
  );
  return (
    <section className="b">
      <div className="sh">
        <h2 className="t">Side <em>by side</em></h2>
        <span className="src">Numbers of {date(today)}</span>
      </div>
      <table className="vs" role="table" aria-label="Bitcoin and Monero, side by side">
        <thead role="rowgroup">
          <tr role="row">
            <td role="cell" className="sr-only" />
            <th role="columnheader" scope="col" className="a">Bitcoin</th>
            <th role="columnheader" scope="col" className="c">Monero</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <Row name="First block" btc={date(FACTS.btcFirst.day)} btcSrc={<Src of="btcFirst" />} xmr={date(FACTS.xmrFirst.day)} xmrSrc={<Src of="xmrFirst" />} />
          <Row
            name="A new block" btc="every 10 minutes" btcSrc={<Src of="btcPace" />}
            xmr="every 2 minutes" xmrSrc={<><Src of="xmrPace" />{live("pace", "blocks", each ? `the last ${each.n} took` : "the last ones took", each && `${each.each} min each`)}</>}
          />
          <Row
            name="Coins today" btc={million(btc.there, 1)}
            btcSrc={<>worked out from <Src of="btcCoins">its rule</Src> since {date(FACTS.btcCoins.day, "short")}, now {nf(btc.aDay)} a day <Provenance source="model" bare /></>}
            xmr={<span data-live="coins">{supply.coins === null ? "—" : million(supply.coins, 2)}</span>} xmrSrc={<NodeProvenance source="node" bare phase={supply.phase} />}
          />
          <Row
            name="Coins in the end" btc="21 million" btcSrc={<Src of="btcEnd">half as many every 210,000 blocks</Src>}
            xmr="no end, 0.6 a block" xmrSrc={<><Src of="xmrEnd" />{live("reward", "blocks", "the last one paid", last && `${last.reward.toFixed(4)} with its fees`)}</>}
          />
          <Row name="Room in a block" btc="a fixed limit" btcSrc={<Src of="btcRoom" />} xmr="grows with demand" xmrSrc={<><Src of="xmrFree" /> · <Src of="xmrRoom" /></>} />
          <Row name="Mining" btc="special machines" xmr="any processor" xmrSrc={<><Src of="xmrMine" />{live("hashrate", "network", "at work now", hasData(status.network) && hashrate > 0 ? rate(hashrate) : null)}</>} />
          <Row name="Who can read a payment" btc="everyone, for good" xmr="you and the receiver" />
          <Row
            name="Changes" btc="old versions keep working" btcSrc={<Src of="taproot">as with Taproot, {date(FACTS.taproot.day, "short")}</Src>}
            xmr="all move on one day" xmrSrc={<Src of="xmrMove">as on {date(FACTS.xmrMove.day, "short")}</Src>}
          />
          <Row name="Proof that no coin is false" btc="add them all up" xmr="a proof in every payment" />
          <Row name="Small, fast payments" btc="Lightning, beside the chain" xmr="on the chain itself" />
        </tbody>
      </table>
    </section>
  );
}

const GRAIN = 5000;

/** Four grains to a row, and the last one as large as what is left of it. */
const heap = (c: CanvasRenderingContext2D, coins: number, x0: number, base: number, col: string, r: () => number) => {
  const n = coins / GRAIN;
  c.shadowColor = col; c.shadowBlur = 9;
  for (let j = 0; j < Math.ceil(n - 0.02); j++) dotg(c, x0 + (j % 4) * 11.6, base - 7 - Math.floor(j / 4) * 11.6, 4.4 * (j + 1 > n ? Math.sqrt(Math.max(0.05, n - j)) : 1), col, 0.6 + 0.4 * r());
  c.shadowBlur = 0;
};

function Year({ year, btc, xmr }: Pay) {
  const box = useDrawing([btc, xmr], (c, w, h) => {
    const r = rng(year), base = h - 6;
    heap(c, btc, 6, base, "#FF9A4A", r);
    heap(c, xmr, 64, base, "#FFE3C4", r);
    lin(c, 0, base + 3, w - 6, base + 3, "rgba(245,239,230,.25)");
  });
  return (
    <li data-year={year}>
      <div ref={box} className="gr" aria-hidden="true" />
      <b>{year}</b><span className="sr-only">Bitcoin </span>{nf(btc)}<span className="sr-only">, Monero {nf(xmr)}</span>
    </li>
  );
}

function Guards({ today }: { today: number }) {
  const pay = payouts(today), even = Math.abs(bitcoins(today).aDay / MONERO_A_DAY - 1) < 0.1;
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">Who pays the guards <em>in 2060?</em></h2>
          <p>
            One grain is {nf(GRAIN)} new coins in a year. {even ? "Today both make nearly the same number." : "Today Monero makes more of them."} Bitcoin’s
            half goes every four years, until fees alone have to pay the miners. Monero’s stays as it is.
          </p>
        </div>
        <span className="chip model">Model</span>
      </div>
      <p className="key"><span>Bitcoin</span><span>Monero, {nf(pay[0].xmr)} every year</span></p>
      <ol className="yrs" aria-label="New coins in a year">{pay.map((p) => <Year key={p.year} {...p} />)}</ol>
      <p className="src">
        Worked out from the two rules, <Src of="btcEnd">Bitcoin’s</Src> and <Src of="xmrEnd">Monero’s</Src>, for a year of 365 days. Where Bitcoin’s number is halved, the year shows
        what is paid after that.
      </p>
    </section>
  );
}

/** Ten steps back, and each step doubles what was there before. */
const drawTree: Draw = (c, w, h) => {
  const x0 = 14, step = (w - x0 - 8) / 10, X = (k: number) => x0 + k * step, mid = h / 2;
  const pos = Array.from({ length: 11 }, (_, k) => {
    const n = 2 ** k, tall = k ? Math.min(h - 10, 30 * 1.62 ** k) : 0;
    return Array.from({ length: n }, (_, i) => mid + ((i + 0.5) / n - 0.5) * tall);
  });
  c.lineWidth = 1; c.strokeStyle = "#FF9A4A";
  for (let k = 1; k <= 10; k++) pos[k].forEach((y, i) => {
    const from = pos[k - 1][i >> 1], bend = step * 0.42;
    c.globalAlpha = Math.max(0.06, 0.55 - k * 0.05);
    c.beginPath(); c.moveTo(X(k - 1), from); c.bezierCurveTo(X(k - 1) + bend, from, X(k) - bend, y, X(k), y); c.stroke();
  });
  c.shadowColor = "#FF9A4A";
  pos.forEach((ys, k) => ys.forEach((y) => { c.shadowBlur = k < 6 ? 10 : 3; dotg(c, X(k), y, k ? Math.max(1.1, 6.4 - k * 0.62) : 9, k ? "#FFB878" : "#fff"); }));
  c.shadowBlur = 0;
};

/** One payment, and behind it a cloud. */
const drawFog: Draw = (c, w, h) => {
  const r = rng(10), x0 = 14, mid = h / 2, far = Math.min(150, w - x0 - 20);
  c.shadowColor = "#fff"; c.shadowBlur = 14; dotg(c, x0, mid, 9, "#fff"); c.shadowBlur = 0;
  for (let i = 0; i < 2600; i++) {
    const f = r() ** 0.7, a = (r() - 0.5) * 1.9;
    dotg(c, x0 + 16 + f * far, mid + Math.sin(a) * f * far, 1 + r() * 1.5, "#DCCBFF", (1 - f) * 0.75 * r() + 0.04);
  }
};

function Glass() {
  const tree = useDrawing(null, drawTree), fog = useDrawing(null, drawFog);
  return (
    <section className="b">
      <div className="sh">
        <div>
          <h2 className="t">What the glass <em>gives away</em></h2>
          <p>One grain is one earlier payment that anybody can walk back to, if each coin came from two others. After ten steps it is a thousand.</p>
        </div>
        <span className="chip model">Model</span>
      </div>
      <div className="ways">
        <figure>
          <div ref={tree} className="tree" role="img" aria-label="Ten steps back from one bitcoin payment. Each step has twice as many payments as the one after it." />
          <figcaption><span>one bitcoin payment</span><b>1,024 before it</b></figcaption>
        </figure>
        <figure>
          <div ref={fog} className="fog" role="img" aria-label="One step back from one Monero payment: a cloud, and no way through it." />
          <figcaption>one Monero payment<b>and then nothing to follow</b></figcaption>
        </figure>
      </div>
    </section>
  );
}

export default function Bitcoin() {
  const today = useToday();
  return (
    <>
      <Stage id="bitcoin" scene={() => import("./scene")}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Two answers to <em>the same question.</em></h1>
        {/* the lines end where they end in Geist: with any other font, which stands there first, nothing below would keep its place */}
        <p className="lede">How can strangers agree on money <br />without a bank? One shows <br />everything. The other proves <br />everything and shows nothing.</p>
        <Pin at="btc"><span className="m">Bitcoin</span><b>A house of glass</b><p>Every coin on the table and every coin before it, for anyone who walks by, for good.</p></Pin>
        <Pin at="xmr"><span className="m">Monero</span><b>The same house, with curtains</b><p>You can tell that somebody is at home. That is all you can tell.</p></Pin>
        <Dock />
      </Stage>
      <div className="wrap">
        <SideBySide today={today} />
        <Guards today={today} />
        <Glass />
        <section className="b even">
          <div data-side="btc">
            <h2 className="t">Where Bitcoin <em>is stronger</em></h2>
            <ul className="agst">
              <li><b>It is everywhere</b><p>Almost every exchange has it, and buying a large amount moves the price less. Monero is on fewer of them: by some reports, 73 dropped it in {FACTS.dropped.day}.</p><span className="src"><Src of="dropped">TRM Labs, on the 73</Src></span></li>
              <li><b>Anyone can add it up</b><p>All coins lie in the open, so counting them is a sum. Monero needs a proof for that.</p></li>
              <li><b>It is lighter</b><p>A payment takes about a seventh of the space.</p><span className="src">222 bytes by the parts that <Src of="size" /> lists, against 1,533 in <Src of="sizeXmr" />. Each has one input and two outputs.</span></li>
            </ul>
          </div>
          <div data-side="xmr">
            <h2 className="t">Where Monero <em>is stronger</em></h2>
            <ul className="agst">
              <li><b>Nobody has to ask for privacy</b><p>It is the same for all, so using it says nothing about you.</p></li>
              <li><b>No coin has a past</b><p>One can’t be turned away for where it has been.</p></li>
              <li><b>Any computer can mine</b><p>The work suits the processor you already own.</p></li>
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
