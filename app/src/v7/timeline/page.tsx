/**
 * Timeline: a river from 2008 to now, and a lantern on it for each of fifty events. Ported from
 * #timeline in docs/v7-mockups/pages/src/learn.
 *
 * The slider, the arrows, a name on the water and the list below all choose the same thing: the event
 * that the river is taken to, and that the card tells.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useLocation } from "react-router-dom";
import { Pin, Stage, useStage } from "@/stage";
import { dmy, useDrawing } from "@/stage/draw";
import type { Place, View } from "@/stage/types";
import { useStanding } from "../journey/standing";
import { daysOf, drawDays, yearsOf } from "./days";
import { EVENTS, KINDS, type Kind } from "./facts";
import { ERAS, START, pictureOf, riverOf, type Stop } from "./river";
import { useToday, yearsSince } from "./today";

import.meta.glob("./stills/index.ts", { eager: true });

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
const nf = (n: number) => n.toLocaleString("en-US");
const whenOf = (s: Stop) => (!s.day ? s.word : s.day.length < 10 ? s.day : dmy(Date.parse(s.day), true));
/** The years since the paper, for the title. The static page has them as they were on the day it was written. */
const AGE = ["Eighteen", "Nineteen", "Twenty", "Twenty-one", "Twenty-two", "Twenty-three", "Twenty-four", "Twenty-five"];
const ageOf = (today: number | null) => { const n = today === null ? 18 : yearsSince(EVENTS[0].day, today); return AGE[n - 18] ?? n; };
const hueOf = (kind: Kind, name = "--c") => ({ [name]: KINDS[kind][1] }) as React.CSSProperties;

function Links({ of }: { of: Stop }) {
  return (
    <p className="src">
      {of.links.map(([name, href]) => (href.startsWith("/") ? <a key={href} href={href}>{name}</a>
        : <a key={href} href={href} target="_blank" rel="noopener noreferrer">{name}<span aria-hidden="true"> ↗</span></a>))}
    </p>
  );
}

/** Puts the names beside their lanterns: the nearest first, and none over another or over the card's own. */
function name(tags: HTMLElement, wide: Map<Element, number>, river: readonly Stop[], chosen: number, off: readonly Kind[], v: View, place: Place): void {
  const eye = place("eye")?.[2];
  if (window.innerWidth < 900 || eye === undefined) return;
  const put: [number, number, number, number][] = [], own = place("e" + chosen), s = own && v.project(own);
  if (s) put.push([s[0] - 26, s[1] - 30, s[0] + 26, s[1] + 30]);
  const near = (i: number) => Math.abs(eye - river[i].z - 40);
  for (const i of river.map((_, i) => i).sort((a, b) => near(a) - near(b))) {
    const el = tags.children[i] as HTMLElement, at = place("e" + i), d = eye - river[i].z, k = Math.min(1, Math.max(0.66, 1.05 - d / 2300));
    const p = at && i !== chosen && d > -150 && d < 1180 && !off.includes(river[i].kind) ? v.project(at) : null;
    let box: [number, number, number, number] | null = null;
    if (p && p[0] > 440 && p[0] < v.w - 230 && p[1] > 74 && p[1] < v.h - 120) {
      if (!wide.has(el)) wide.set(el, el.offsetWidth);
      const r = box = [p[0] + 8, p[1] - 14, p[0] + 20 + wide.get(el)! * k, p[1] + 36 * k];
      if (put.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) box = null; else put.push(r);
    }
    el.style.opacity = box ? String(Math.min(1, Math.max(0, 1.08 - d / 1350)) * 0.95) : "0";
    el.style.pointerEvents = box ? "auto" : "none";
    if (box) el.style.transform = `translate(${(p![0] + 14).toFixed(1)}px,${(p![1] - 9).toFixed(1)}px) scale(${k.toFixed(3)})`;
  }
}

export default function Timeline() {
  const today = useToday(), fork = useStanding("fork"), river = React.useMemo(() => riverOf(today, fork), [today, fork]);
  const picture = React.useMemo(() => pictureOf(river), [river]);
  const [i, setI] = React.useState(START), [off, setOff] = React.useState<readonly Kind[]>([]);
  const take = useStage(), go = (k: number) => setI(Math.min(river.length - 1, Math.max(0, k)));
  useIsoLayoutEffect(() => take({ i }), [i]);

  // the links of the old page name an event
  const { search } = useLocation();
  React.useEffect(() => {
    const k = river.findIndex((s) => s.was?.includes(new URLSearchParams(search).get("e") ?? ""));
    if (k >= 0) setI(k);
  }, [search, today === null]);

  const tags = React.useRef<HTMLDivElement>(null), slider = React.useRef<HTMLInputElement>(null);
  const wide = React.useRef(new Map<Element, number>()), seen = React.useRef<[View, Place]>();
  const names = () => { if (tags.current && seen.current) name(tags.current, wide.current, river, i, off, ...seen.current); };
  React.useEffect(() => { void document.fonts?.ready.then(() => wide.current.clear()); }, []);
  // a still draws no next picture that would do it
  React.useEffect(names, [river, off]);

  /** From a name or the list. The slider has the focus then, so the arrow keys go on from there. */
  const pick = (k: number) => { go(k); slider.current!.focus({ preventScroll: true }); };
  const fromList = (k: number) => {
    pick(k);
    // where the card stands below the picture, the end of the stage is what tells
    slider.current!.closest(".stage")!.scrollIntoView({ block: innerWidth > 900 ? "start" : "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  const chosen = river[i], [paper, monero] = today === null ? ["—", "—"] : daysOf(today).map(nf), years = yearsOf(today);
  const days = useDrawing([today, fork?.date], drawDays(today, river)), shown = river.filter((s) => !off.includes(s.kind)).length;
  return (
    <>
      <Stage id="timeline" scene={() => import("./scene")} data={picture} onFrame={(v, place) => { seen.current = [v, place]; names(); }}>
        <div className="crumb" />
        <h1 id="page-title" className="t">{ageOf(today)} years, <em>one river.</em></h1>
        <p className="lede">Bitcoin is the first current. Monero joins it from the side in 2014. Every lantern on the water is an event, every rock a rule.</p>
        {today !== null && (
          // the slider and the list say the same to who does not see the river
          <div className="tags" aria-hidden="true" ref={tags} onMouseDown={(e) => e.preventDefault()}>
            {river.map((s, k) => <button key={s.title} type="button" className="rtag" tabIndex={-1} style={hueOf(s.kind)} onClick={() => pick(k)}><b>{s.title}</b><span>{whenOf(s)}</span></button>)}
          </div>
        )}
        <Pin at={"e" + i} style={hueOf(chosen.kind, "--pin")} aria-live="polite" aria-atomic="true">
          <span className="m">{whenOf(chosen)} · {KINDS[chosen.kind][0]}</span>
          <b>{chosen.title}</b>
          <p>{chosen.text}</p>
          <Links of={chosen} />
        </Pin>
        <div className="dock">
          <div className="scrub">
            <button type="button" aria-label="Earlier" onClick={() => go(i - 1)}>←</button>
            <input ref={slider} type="range" min={0} max={river.length - 1} value={i} aria-label="Event" aria-valuetext={`${i + 1} of ${river.length}`} onChange={(e) => go(+e.target.value)} />
            <button type="button" aria-label="Later" onClick={() => go(i + 1)}>→</button>
            <span className="num" aria-hidden="true">{i + 1} of {river.length}</span>
          </div>
        </div>
      </Stage>
      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">One grain <em>is one day</em></h2>
              <p>{paper} days since the paper. Monero has been there for {monero} of them, the violet ones. A bright grain is the day of an event. Each year reads from top to bottom.</p>
            </div>
          </div>
          <div className="grains" style={{ "--wide": years, "--rows": Math.ceil(years / 7) } as React.CSSProperties}>
            <div ref={days} role="img" aria-label="One grain for every day since the Bitcoin paper. The days since Monero’s first block are violet, and the days of the events glow." />
          </div>
        </section>
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">All fifty, <em>on the bank</em></h2>
              <p>Pick one and the river takes you there.</p>
            </div>
            <div className="fil" role="group" aria-label="Show">
              {(Object.keys(KINDS) as Kind[]).map((k) => (
                <button key={k} type="button" aria-pressed={!off.includes(k)} style={hueOf(k)} onClick={() => setOff(off.includes(k) ? off.filter((o) => o !== k) : [...off, k])}>
                  <i />{KINDS[k][0]} <span>{river.filter((s) => s.kind === k).length}</span>
                </button>
              ))}
              <span className="sr-only" role="status">{shown} of {river.length} events in the list</span>
            </div>
          </div>
          <div className="eras">
            {ERAS.map(([from, span, title]) => (
              <section key={from}>
                <h3><em>{span}</em> {title}</h3>
                <ol>
                  {river.map((s, k) => s.era === from && (
                    <li key={s.title} hidden={off.includes(s.kind)} style={hueOf(s.kind)}>
                      <button type="button" onClick={() => fromList(k)}><span className="num">{whenOf(s)}</span><b>{s.title}</b><span className="say">{s.text}</span></button>
                      <Links of={s} />
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
