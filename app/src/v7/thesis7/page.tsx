/**
 * What drives people to Monero: seven pressures on one stone.
 * Ported from #thesis7 in docs/v7-mockups/pages/src/monero.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Stage, useStage } from "@/stage";
import { useDrawing } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { stillOf, type Pose } from "@/stage/stills";
import type { Place, View } from "@/stage/types";
import { R } from "../../../scripts/routes.mjs";
import { DRAWINGS, H, W } from "./drawings";
import { FACTS, RINGS, date, type Fact, type FactId } from "./facts";
import { FORCES } from "./forces";
import { useStanding } from "../standing";

import.meta.glob("./stills/index.ts", { eager: true });

const nf = (n: number) => n.toLocaleString("en-US");
const hue = (c: string) => ({ "--c": c }) as React.CSSProperties;

interface Says {
  text: string;
  /** What a grain of the drawing is, or a word of our own. */
  aside: string;
  /** The facts in it, by the link that says them. */
  from: readonly FactId[][];
  more?: React.ReactNode;
}

const PRESS: readonly Says[] = [
  {
    text: `Every trade gets a form. American brokers send one for each sale, and since ${date(FACTS.collect.day)} companies in the EU collect their customers’ trades for the tax office. The first lists are due in ${FACTS.report.day}. GENIUS, the law on stablecoins, takes hold in ${date(FACTS.inForce.day.slice(0, 7))}. CLARITY, the bill on the crypto market, is no law: the Senate’s vote to take it up failed 49 to 50 on ${date(FACTS.clarity.day)}.`,
    aside: "Our own view: what must be reported is only what can be seen.",
    from: [["form"], ["collect", "report"], ["inForce"], ["accounts"], ["clarity"]],
  },
  {
    text: `In the United States, who issues a stablecoin must be able to freeze it: the law takes hold in ${date(FACTS.inForce.day.slice(0, 7))}. Bitcoin’s privacy was sold as a service, so it had an owner. In ${date(FACTS.four.day.slice(0, 7))} the two founders of Samourai Wallet were sentenced to five and to four years.`,
    aside: "One grain is one day in prison.",
    from: [["signed"], ["four", "five"]],
  },
  {
    text: `${nf(FACTS.cameras.n)} cameras that read number plates have been mapped in the United States. One maker alone has contracts with more than ${nf(FACTS.agencies.n)} police agencies. At least ${FACTS.towns.n} towns turned them off or turned them down in ${FACTS.towns.day.slice(0, 4)}.`,
    aside: "One grain is 100 cameras.",
    from: [["cameras", "agencies"], ["towns"]],
  },
  {
    text: `What leaks is out for good. In ${date(FACTS.papers.day)} Discord said that pictures of the identity papers of about ${nf(FACTS.papers.n)} people may have leaked from a supplier. The e-mail addresses of a million Ledger customers are out since ${FACTS.mail.day}, and ${nf(FACTS.homes.n)} home addresses with them.`,
    aside: "One grain is 100 people.",
    from: [["papers"], ["mail", "homes"]],
  },
  {
    text: `${FACTS.markets.n}% of the darknet markets that opened in 2025 take Monero and nothing else. ${FACTS.dropped.n} exchanges dropped it in the same year, by reports TRM Labs cites, and people kept using it.`,
    aside: "The part we don’t like to print, and it shows who needs it most.",
    from: [["markets", "dropped"]],
  },
  {
    text: `Countries and people under sanctions received ${FACTS.sanctions.n} billion dollars in 2025, on chains that can be read. That was two thirds of all the illegal flows Chainalysis counted.`,
    aside: "One grain is a billion. That they will change to Monero is our guess.",
    from: [["sanctions"], ["illegal"]],
  },
];

/** The seventh is the only one that moves: what comes after the rings, and when, is from the daily check. */
function useSays(): readonly Says[] {
  const fork = useStanding("fork"), fcmp = useStanding("protocols")?.find((p) => p.id === "fcmp");
  const crowd = fcmp?.figures?.find((f) => f.id === "set")?.value, [first, , , , last] = RINGS;
  // "No date set" goes on as a sentence, and a date stands as it is
  const start = fork && (fork.set ? fork.label : fork.label.charAt(0).toLowerCase() + fork.label.slice(1));
  return [...PRESS, {
    text: `The only one that works for you. A ring of ${first[0]} in ${first[1].slice(0, 4)}, of ${last[0]} since ${last[1].slice(0, 4)}, and with FCMP++ ${crowd ?? "—"}. Its start: ${start || "—"}.`,
    aside: "From the daily check.",
    from: [["rings"]],
    more: <a href={R.FUTURE}>Updates</a>,
  }];
}

/** What the picture begins with, as its still has it. */
const FIRST = 1;
/** The names stand beside their streams, so many pixels from a place of the scene. */
const BESIDE = [[-70, -26], [-190, 10], [26, 0], [-104, -34], [-20, -6], [44, 16], [-150, 0]];
/** Where a still has that place: from its middle, in halves of its width and of its height. */
const inStill = (still: Pose | undefined, name: string) => {
  const M = still?.M, p = still?.places?.[name];
  if (!M || !p) return [0, 0];
  const at = (k: number) => M[k] * p[0] + M[k + 4] * p[1] + M[k + 8] * p[2] + M[k + 12];
  return [at(0) / at(3), -at(1) / at(3)].map((v) => +v.toFixed(4));
};
/** So the names stand in the file itself, before there is a script and without one. page.css makes pixels of it. */
const PLACED = FORCES.map((f, i) => {
  const s = stillOf("thesis7"), [x1, y1] = inStill(s?.wide, `f${i}`), [x2, y2] = inStill(s?.tall, `f${i}`);
  return { "--c": f.hue, "--x1": x1, "--y1": y1, "--x2": x2, "--y2": y2, "--dx": `${BESIDE[i][0]}px`, "--dy": `${BESIDE[i][1]}px` } as React.CSSProperties;
});

/** One of the seven is picked by its name in the picture or by its number in the row, and the card says it. */
function Pick({ says, names }: { says: readonly Says[]; names: React.MutableRefObject<(HTMLElement | null)[]> }) {
  const set = useStage(), [sel, setSel] = React.useState(FIRST), one = FORCES[sel];
  const pick = (i: number) => ({ type: "button" as const, "aria-pressed": sel === i, onClick: () => { setSel(i); set({ sel: i }); } });
  return (
    <>
      <div className="names" role="group" aria-label="The seven, in the picture">
        {FORCES.map((f, i) => (
          <button key={f.no} ref={(el) => { names.current[i] = el; }} className="ftag" style={PLACED[i]} {...pick(i)}><i>{f.no}</i> {f.name}</button>
        ))}
      </div>
      <div className="pin" aria-live="polite" style={{ "--pin": one?.hue } as React.CSSProperties}>
        <span className="m">{one ? one.no : "The stone in the middle"}</span>
        <b>{one ? one.name : "Money that nobody can read"}</b>
        <p>{one ? says[sel].text : "Pick a stream to see what it presses with."}</p>
      </div>
      <div className="dock">
        <div className="seg" role="group" aria-label="Which pressure">
          <button {...pick(-1)}>All</button>
          {FORCES.map((f, i) => <button key={f.no} aria-label={`${f.no}, ${f.name}`} {...pick(i)}>{f.no}</button>)}
        </div>
        {/* what the card says behind All, and the list below does not. page.css shows it where no script runs */}
        <span className="src noscript">The stone in the middle: money that nobody can read.</span>
      </div>
    </>
  );
}

/** The link of a fixed fact, or of two that one source says: the day is that of the first. */
function Src({ of }: { of: readonly FactId[] }) {
  const f: Fact = FACTS[of[0]];
  return <a href={f.href} target="_blank" rel="noopener noreferrer" data-fact={of.join(" ")}>{f.name}, {date(f.day, "short")} ↗</a>;
}

function Row({ i, says: { text, aside, from, more } }: { i: number; says: Says }) {
  const { no, name, hue: c } = FORCES[i], { alt, words, draw } = DRAWINGS[i];
  const box = useDrawing(null, (cv, w) => { cv.scale(w / W, w / W); draw(cv, rng(70 + i), Date.now()); });
  return (
    <li style={hue(c)} data-force={no}>
      <span className="ro">{no}</span>
      <div>
        <h3>{name}</h3>
        <p>{text}</p>
        <span className="src">{aside}<br />{from.map((of, n) => <React.Fragment key={of[0]}>{n ? " · " : null}<Src of={of} /></React.Fragment>)}{more ? <> · {more}</> : null}</span>
      </div>
      <div className="draw">
        <div ref={box} className="cv" role="img" aria-label={alt} />
        {words?.map(({ x, y, big, small }) => (
          <span key={x + big} style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}>{big}{small ? <small> {small}</small> : null}</span>
        ))}
      </div>
    </li>
  );
}

export default function Demand() {
  const says = useSays(), names = React.useRef<(HTMLElement | null)[]>([]);
  const follow = React.useCallback((v: View, place: Place) => names.current.forEach((el, i) => {
    const p = place(`f${i}`), at = p && v.project(p);
    if (el && at) el.style.transform = `translate(clamp(12px,${(at[0] + BESIDE[i][0]).toFixed(1)}px,100cqw - 100% - var(--r)),min(${(at[1] + BESIDE[i][1]).toFixed(1)}px,var(--b)))`;
  }), []);
  return (
    <>
      <Stage id="thesis7" scene={() => import("./scene")} data={FORCES} onFrame={follow}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Seven pressures. <em>One is a prison sentence.</em></h1>
        {/* the lines end where they end in Geist: with any other font, which stands there first, nothing below would keep its place */}
        <p className="lede">Six press on money from outside. The <br />seventh pushes back from within.</p>
        <Pick says={says} names={names} />
      </Stage>
      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">Seven, <em>in grains</em></h2>
              <p>Every number names its source. Where a sentence is our own view, it says so.</p>
            </div>
          </div>
          <ul className="sevens">{says.map((s, i) => <Row key={FORCES[i].no} i={i} says={s} />)}</ul>
        </section>
        <section className="b">
          <div className="card endc">
            <p>Stablecoins can be frozen because the law wants a switch. Bitcoin’s privacy can be jailed because a service has an owner. Monero has neither.</p>
            <span className="src">Our own view</span>
          </div>
        </section>
      </div>
    </>
  );
}
