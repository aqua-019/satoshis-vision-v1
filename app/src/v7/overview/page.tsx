/**
 * Overview: one payment as the world sees it, and as you do. Then what is written down of it, why one
 * coin is like any other, every coin so far, and the way to the other chapters.
 * Ported from docs/v7-mockups/pages/src/monero.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMoneroLive } from "@/data/DataContext";
import { NodeProvenance } from "@/design/provenance";
import { IA } from "@/nav/ia";
import { Pin, Stage, useStage } from "@/stage";
import { dotg, useDrawing } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { HASH_REDIRECTS, R } from "../../../scripts/routes.mjs";
import { ADDRESS } from "../ids";
import { Links } from "./Links";
import { Standstill, useStandstill } from "./Standstill";
import { useCoins } from "./coins";
import { FACTS, TAIL_BLOCK, YEARS } from "./facts";
import { OpenPayment, PAYMENT } from "./payment";

import.meta.glob("./stills/index.ts", { eager: true });
const pictures = import.meta.glob<string>("./chapters/*.webp", { eager: true, query: "?url", import: "default" });

const scene = () => import("./scene");
const YOURS = { mode: 1 };

/** Who is looking, and what the row of buttons says beside it. */
const SEEN = ["What the world sees", "What you see"];
const SAY = ["It is private for everyone, not only for those who ask", "Only your wallet can draw this picture"];
/** The three pins: the place that each points to, what it asks, and the answer for the world and for you. */
const PINS: { at: [string, string]; ask: string; is: [string, string][]; model?: boolean }[] = [
  { at: ["who", "mine"], ask: "Who paid", is: [["One of these sixteen", "Their lights are the same. So is the proof that one of them paid."], ["You did", "Your own lantern, among fifteen that only stand beside you."]] },
  { at: ["much", "much"], ask: "How much", is: [["Sealed", "The network checks that nothing was made or lost, without opening it."], ["2.5 XMR", "You and the receiver can read it. Nobody else can, unless one of you shows them."]], model: true },
  { at: ["whom", "opens"], ask: "To whom", is: [["A door for one payment", "Every payment gets its own. Yours never appears twice."], ["The one that opens", "Only you and the receiver know that it is this one."]] },
];

/** Blocks in a year of 365.25 days, one every two minutes. */
const A_YEAR = 262_980;
/** Coins in one grain of the drawing. */
const GRAIN = 20_000;
const LAST = YEARS[YEARS.length - 1];
const COUNT = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** The colour of a chapter, by the name of its folder. */
const COLOUR: Record<string, string> = { origin: "#6FD8FF", tech: "#FFC46B", legality: "#8CFFB8", bitcoin: "#FF9A4A", attacks: "#FFD25E", thesis7: "#FF7A9E", thesis: "#FF8A47", bottom: "#C4F0FF" };

const chapters = (IA.flatMap((s) => s.cols).find((c) => c.h === "Chapters")?.items ?? []).filter((i) => i.p !== R.MONERO)
  .map((i) => ({ ...i, id: Object.entries(ADDRESS).find(([, at]) => at === i.p)?.[0] ?? "" }));

const whole = (n: number) => Math.round(n).toLocaleString("en-US");
const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)} M` : n >= 1e3 ? `${Math.round(n / 1e3)} k` : whole(n));
/** Both states stand in the page. What is away is shown to a reader without scripts, who cannot switch. */
const away = (yes: boolean) => (yes ? { "data-away": "" } : {});

/** Grains over a line that nobody can read. The word is there for whoever does not see the drawing. */
function Dust({ colour, seed, w }: { colour: string; seed: number; w: number }) {
  const box = useDrawing<HTMLSpanElement>(colour, (c, W, H) => {
    const r = rng(seed);
    for (let j = 0; j < W * 2.2; j++) dotg(c, 2 + r() * (W - 4), H / 2 - 8 + r() * 16, 1.2 + r() * 1.4, colour, 0.25 + 0.75 * r());
  });
  return <span ref={box} className="dust" style={{ maxWidth: w }}><i>covered</i></span>;
}

const PAST = ["#FF9A4A", "#FFD25E", "#FF7A8E", "#6FD8FF", "#8CFFB8", "#C9BFB2"];

/** A hundred coins, twenty to a row: each with a past that hangs on it, or all the same. */
function Hundred({ past, children }: { past: boolean; children: React.ReactNode }) {
  const box = useDrawing(past, (c, w) => {
    const r = rng(77);
    c.scale(w / 628, w / 628);
    for (let i = 0; i < 100; i++) {
      const x = 18 + (i % 20) * 30.6, y = 30 + Math.floor(i / 20) * 44;
      if (!past) { c.shadowColor = "#B99BFF"; c.shadowBlur = 13; dotg(c, x, y, 10.5, "#CDB8FF", 0.95); c.shadowBlur = 0; continue; }
      const k = r() < 0.42 ? 5 : (r() * 5) | 0;
      dotg(c, x, y, 10.5, PAST[k], 0.9);
      for (let j = 0, n = 1 + ((r() * 4) | 0), px = x, py = y; j < n; j++) {
        const a = 2.4 + r() * 1.5, l = 12 + r() * 9, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l * 0.6;
        c.globalAlpha = 0.5; c.strokeStyle = PAST[k]; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
        dotg(c, nx, ny, 2.2, PAST[(k + j) % 6], 0.8);
        px = nx; py = ny;
      }
      if (r() < 0.14) { c.globalAlpha = 1; c.strokeStyle = "#FF7A8E"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6); c.stroke(); }
    }
  });
  return (
    <figure>
      <figcaption>{children}</figcaption>
      <div ref={box} className={"coins" + (past ? " past" : "")} role="img" aria-label={past ? "A hundred coins in six colours. Each drags its past behind it, and some are crossed out." : "A hundred coins that all look the same."} />
    </figure>
  );
}

/** One year of coins, a grain for every 20,000: a stack from the ground up, and a row on a narrow screen. */
function Year({ name, coins, i, children }: { name: string; coins: number | null; i: number; children?: React.ReactNode }) {
  const n = Math.round((coins ?? 0) / GRAIN), f = i / 12, tail = i >= 8;
  const box = useDrawing(n, (c, w, h) => {
    const r = rng(6 + i), flat = w > 110, per = flat ? 40 : 9, s = Math.min(9.6, w / per), v = flat ? s : s * 1.04;
    for (let j = 0; j < n; j++) {
      const row = Math.floor(j / per);
      c.shadowColor = "#B99BFF"; c.shadowBlur = tail ? 8 : 0;
      dotg(c, (0.5 + (j % per)) * s, flat ? (0.5 + row) * v : h - (0.5 + row) * v, s * 0.385, tail ? "#FFC46B" : `rgb(${Math.round(185 - 40 * f)},${Math.round(155 + 40 * f)},255)`, 0.55 + 0.45 * r());
      c.shadowBlur = 0;
    }
  });
  return (
    <li style={{ "--n": n, "--up": Math.ceil(n / 9), "--flat": Math.ceil(n / 40) } as React.CSSProperties}>
      <div ref={box} className="grains" aria-hidden="true" />
      <b>{name}</b>
      <span data-year={name}>{coins === null ? "—" : short(coins)}</span>
      {children}
    </li>
  );
}

export default function Overview() {
  const { hash } = useLocation(), navigate = useNavigate(), set = useStage();
  const [mode, setMode] = React.useState(0), [said, say] = React.useState("");
  const [still, onFrame] = useStandstill();
  const { height: tip, status } = useMoneroLive(), coins = useCoins();

  // an old address with a hash goes on to the page that has its text now
  React.useEffect(() => {
    const entry = HASH_REDIRECTS.find((h) => h.hash === hash.slice(1));
    if (entry) navigate(entry.to, { replace: true });
  }, [hash, navigate]);

  const look = (m: number) => {
    setMode(m);
    set({ mode: m });
    say(`${SEEN[m]}. ${PINS.map((p) => `${p.ask}: ${p.is[m][0]}${m && p.model ? ", a model" : ""}. ${p.is[m][1]}`).join(" ")} ${SAY[m]}.`);
  };

  // the feed's own block, carried on to the tip: each block since has made the same
  const heard = coins.phase === "live", at = Math.max(tip, coins.height);
  const all = heard ? coins.supply + (at - coins.height) * coins.reward : null;
  const since = heard ? Math.max(0, at - LAST[2] - 1) * coins.reward : null;

  return (
    <>
      <Stage id="overview" scene={scene} onFrame={onFrame}>
        <div className="crumb" />
        <h1 id="page-title" className="t">A coin that refuses <em>to know who you are.</em></h1>
        <p className="lede">One payment, as the world sees it. Somebody paid something to someone.</p>
        {PINS.map((p) => (
          <Pin key={p.ask} at={p.at[mode]} className={p.at[0]}>
            <span className="m">{p.ask}</span>
            {p.is.map(([b, t], m) => (
              <div key={m} {...away(m !== mode)}>
                <span className="m seen">{SEEN[m]}</span>
                <b>{b}{m && p.model ? <span className="chip model">Model</span> : null}</b>
                <p>{t}</p>
              </div>
            ))}
          </Pin>
        ))}
        <div className="dock">
          <div className="seg" role="group" aria-label="Who is looking">
            {SEEN.map((s, m) => <button key={s} type="button" aria-pressed={m === mode} onClick={() => look(m)}>{s}</button>)}
          </div>
          {SAY.map((s, m) => <span key={s} className="m low say" {...away(m !== mode)}>{s}</span>)}
        </div>
        <p className="sr-only" role="status">{said}</p>
      </Stage>
      <Standstill stage="overview" on={still && mode === 1} scene={scene} data={YOURS} />
      <noscript dangerouslySetInnerHTML={{ __html: NOSCRIPT }} />

      <div className="wrap">
        <section className="b two2">
          <div>
            <h2 className="t">All that is <em>written down</em></h2>
            <p className="mut lead">This is a real payment that was waiting in the mempool on 26 December 2026. Anyone can read the open lines. The covered ones exist as well, and the network checked that the amounts add up, but the chain does not show them.</p>
            <OpenPayment className="btn open" />
          </div>
          <dl className="rec" data-fact="payment">
            <div><dt>Payment</dt><dd>{PAYMENT.id.slice(0, 32)}…{PAYMENT.id.slice(-10)}</dd></div>
            <div><dt>Block</dt><dd>{whole(PAYMENT.block)}, <time dateTime={PAYMENT.at}>26 Dec 2026, 14:18 UTC</time></dd></div>
            <div><dt>Size</dt><dd>{whole(PAYMENT.size)} bytes</dd></div>
            <div><dt>Fee</dt><dd>{PAYMENT.fee} XMR</dd></div>
            <div><dt>From</dt><dd><span className="ring" aria-hidden="true" /><small>one of {PAYMENT.ring} earlier outputs</small></dd></div>
            <div><dt>Amount</dt><dd><Dust colour="#FFC46B" seed={9} w={277} /></dd></div>
            <div><dt>To</dt><dd><Dust colour="#6FE8C4" seed={10} w={434} /></dd></div>
            <div><dt>Change to</dt><dd><Dust colour="#6FE8C4" seed={11} w={434} /></dd></div>
          </dl>
        </section>

        <section className="b">
          <div className="sh"><div>
            <h2 className="t">One coin is <em>like any other</em></h2>
            <p>A coin with a visible past can be refused for it. Where no coin shows a past, one is worth exactly as much as the next.</p>
          </div></div>
          <div className="fung">
            <Hundred past>Where every coin shows its past <span className="chip model">Model</span></Hundred>
            <Hundred past={false}>Where none does</Hundred>
          </div>
        </section>

        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">Every coin <em>so far</em></h2>
              <p>One grain is {whole(GRAIN)} XMR, stacked in the year it was mined. Since June 2022 each block makes 0.6 new coins, and it always will. That keeps miners paid when fees alone would not.</p>
            </div>
            <p className="src sum">
              <span data-live="coins">{all === null ? "—" : `${(all / 1e6).toFixed(2)} million`}</span> XMR at block <span data-live="height">{at ? whole(at) : "—"}</span><br />
              {heard ? "about " : ""}<span data-live="year">{heard ? whole(coins.reward * A_YEAR) : "—"}</span> XMR more in a year<br />
              <NodeProvenance source="node" bare phase={heard && status.network.phase === "stale" ? "stale" : coins.phase} />
            </p>
          </div>
          <ol className="years" aria-label="New coins of each year, in XMR">
            {YEARS.map(([year, n], i) => (
              <Year key={year} name={String(year)} coins={n} i={i}>{year === 2022 ? <em className="from">0.6 a block from here on</em> : null}</Year>
            ))}
            <Year name={`since ${LAST[0] + 1}`} coins={since} i={YEARS.length} />
          </ol>
          <p className="src">
            <span data-fact="tail">0.6 a block since <time dateTime={FACTS.tail.day}>9 June 2022</time>, block {whole(TAIL_BLOCK)}, and less for a block over the usual size: <Links of={FACTS.tail.links} />.</span>{" "}
            <span data-fact="years">The whole years, <time dateTime={String(YEARS[0][0])}>{YEARS[0][0]}</time> to <time dateTime={FACTS.years.day}>{LAST[0]}</time>, follow <Links of={FACTS.years.links} />.</span>
          </p>
        </section>

        <section className="b">
          <div className="sh"><div>
            <h2 className="t">{COUNT[chapters.length] ?? chapters.length} chapters <em>from here</em></h2>
            <p>Read them in any order.</p>
          </div></div>
          <ul className="chapters">
            {chapters.map((c) => (
              <li key={c.p}>
                <a href={c.p} style={{ "--c": COLOUR[c.id] } as React.CSSProperties}>
                  {pictures[`./chapters/${c.id}.webp`] ? <img src={pictures[`./chapters/${c.id}.webp`]} width={640} height={620} alt="" loading="lazy" /> : null}
                  <div><b>{c.l}</b>{c.note ? <p>{c.note}</p> : null}</div>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

/** Without scripts nothing can be switched. So both states of the picture stand under each other, each with its name. */
const NOSCRIPT = "<style>.p-overview [data-away],.p-overview .seen{display:block}.p-overview .seg{display:none}.p-overview .pin div+div{margin-top:10px}</style>";
