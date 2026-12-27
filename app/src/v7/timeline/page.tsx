/**
 * Timeline: a river from 2008 to now, and a lantern on it for each event, for today and for what comes next. Ported from
 * #timeline in docs/v7-mockups/pages/src/learn.
 *
 * The slider, the arrows, a name on the water and the list below all choose the same thing: the event
 * that the river is taken to, and that the card tells.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { useLocation } from "react-router-dom";
import { readReducedMotion } from "@/design/useReducedMotion";
import { Pin, Stage, useStage } from "@/stage";
import type { Place, View } from "@/stage/types";
import { fork as built } from "@/updates/snapshot/updates.json?fork";
import { EVENTS, KINDS, type Kind } from "./facts";
import { ERAS, START, daysOf, pictureOf, riverOf, yearsOf, type Stop } from "./river";
import type { Jamtis } from "./shared/jamtis";
import { useToday, written, yearsSince } from "./shared/when";

import.meta.glob("./stills/index.ts", { eager: true });

/** What the build knows of Jamtis, and its line alone: scripts/door-facts.ts. */
declare const __JAMTIS__: Jamtis;

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
const nf = (n: number) => n.toLocaleString("en-US");
const whenOf = (s: Stop) => (s.day ? written(s.day) : s.word);
/** The years since the paper as a word, for the title. */
const AGE = ["Eighteen", "Nineteen", "Twenty", "Twenty-one", "Twenty-two", "Twenty-three", "Twenty-four", "Twenty-five"];
/** How many there are, as a word. */
const inWords = (n: number) => { const ten = ["forty", "fifty", "sixty", "seventy", "eighty", "ninety"][Math.floor(n / 10) - 4], one = ["", "-one", "-two", "-three", "-four", "-five", "-six", "-seven", "-eight", "-nine"][n % 10]; return ten ? ten + one : `${n}`; };
const ageNow = () => { const n = yearsSince(EVENTS[0].day, Date.now()); return AGE[n - 18] ?? `${n}`; };
/** The static page has the word of the day on which it was built. The browser takes its first word from there, so that the two agree. */
const ageThen = () => (typeof document === "undefined" ? undefined : document.querySelector(".p-timeline h1")?.firstChild?.textContent) ?? ageNow();
const never = () => () => {};
const hueOf = (kind: Kind, name = "--c") => ({ [name]: KINDS[kind][1] }) as React.CSSProperties;

function Links({ of }: { of: Stop }) {
  return (
    <p className="src">
      {of.links.map(([name, href]) => (href.startsWith("/") ? <a key={href} href={href}>{name}</a>
        : <a key={href} href={href} target="_blank" rel="noopener noreferrer">{name}<span aria-hidden="true"> ↗</span></a>))}
    </p>
  );
}

export default function Timeline() {
  const today = useToday(), age = React.useSyncExternalStore(never, ageNow, ageThen), [{ fork, jamtis }, tell] = React.useState<{ fork: typeof built; jamtis: Jamtis }>({ fork: built, jamtis: __JAMTIS__ });
  const river = React.useMemo(() => riverOf(today, fork, jamtis), [today, fork, jamtis]);
  const picture = React.useMemo(() => pictureOf(river), [river]);
  // the last lantern goes when the facts say so, and then the one before it is the last
  const [at, setI] = React.useState(START), i = Math.min(at, river.length - 1), [off, setOff] = React.useState<readonly Kind[]>([]);
  const take = useStage(), go = (k: number) => setI(Math.min(river.length - 1, Math.max(0, k)));
  useIsoLayoutEffect(() => take({ i }), [i]);
  const [after, setAfter] = React.useState<typeof import("./after/after")>();
  React.useEffect(() => { import("./after/after").then(setAfter, () => {}); }, []);

  // an address can name a stop by its day, by its word or by its title: `next`, `jamtis`. The links of the old page have names of their own
  const { search } = useLocation(), named = new URLSearchParams(search).get("e") ?? "", asked = (after && Object.hasOwn(after.OLD, named) ? after.OLD[named] : named).toLowerCase();
  const there = asked ? river.findIndex((s) => [s.day, s.word.toLowerCase(), s.title.toLowerCase()].includes(asked)) : -1;
  React.useEffect(() => { if (there >= 0) setI(there); }, [asked, there]);

  const tags = React.useRef<HTMLDivElement>(null), slider = React.useRef<HTMLInputElement>(null);
  const wide = React.useRef(new Map<Element, number>()), seen = React.useRef<[View, Place]>();
  const names = () => { if (tags.current && seen.current) after?.name(tags.current, wide.current, river, i, off, ...seen.current); };
  React.useEffect(() => { void document.fonts?.ready.then(() => wide.current.clear()); }, []);
  // a still draws no next picture that would do it
  React.useEffect(names, [river, off, after]);

  /** From a name or the list. The slider has the focus then, so the arrow keys go on from there. */
  const pick = (k: number) => { go(k); slider.current!.focus({ preventScroll: true }); };
  const fromList = (k: number) => {
    pick(k);
    // where the card stands below the picture, the end of the stage is what tells
    slider.current!.closest(".stage")!.scrollIntoView({ block: innerWidth > 900 ? "start" : "end", behavior: readReducedMotion() ? "instant" : "smooth" });
  };

  const chosen = river[i], [paper, monero] = today === null ? ["—", "—"] : daysOf(today).map(nf), years = yearsOf(today);
  const shown = river.filter((s) => !off.includes(s.kind)).length;
  return (
    <>
      <Stage id="timeline" scene={() => import("./scene")} data={picture} onFrame={(v, place) => { seen.current = [v, place]; names(); }}>
        <div className="crumb" />
        <h1 id="page-title" className="t">{age} years, <em>one river.</em></h1>
        <p className="lede">Bitcoin is the first current. Monero joins it from the side in 2014. Every lantern on the water is an event, every rock a rule.</p>
        {today !== null && (
          // the slider and the list say the same to who does not see the river
          <div className="tags" aria-hidden="true" ref={tags} onMouseDown={(e) => e.preventDefault()}>
            {river.map((s, k) => <button key={s.title} type="button" className="rtag" hidden tabIndex={-1} data-name={s.title} data-when={whenOf(s)} style={hueOf(s.kind)} onClick={() => pick(k)} />)}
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
      {after && <after.Upgrade tell={tell} />}
      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">One grain <em>is one day</em></h2>
              <p>{paper} days since the paper. Monero has been there for {monero} of them, the violet ones. A bright grain is the day of an event. Each year reads from top to bottom.</p>
            </div>
          </div>
          <div className="grains" role="img" aria-label="One grain for every day since the Bitcoin paper. The days since Monero’s first block are violet, and the days of the events glow." style={{ "--wide": years, "--rows": Math.ceil(years / 7) } as React.CSSProperties}>
            {after ? <after.Days today={today} river={river} /> : <div />}
          </div>
        </section>
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">All {inWords(river.length)}, <em>on the bank</em></h2>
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
