/**
 * Quotes: an empty chair, and 28 letters in the dark. Ported from #quotes in docs/v7-mockups/pages/src/learn.
 *
 * The two buttons and the drawers below choose the same thing: the letter that is lit, and that the card has in words.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { readReducedMotion } from "@/design/useReducedMotion";
import { Stage, useStage } from "@/stage";
import { useDrawing } from "@/stage/draw";
import { useToday, written, yearsSince } from "../timeline/shared/when";
import { DRAWERS, LAST, MESSAGES, QUOTES, START, type Drawer, type Quote } from "./facts";
import { drawMonths, monthsOf } from "./months";

import.meta.glob("./stills/index.ts", { eager: true });

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
const LETTERS = { hues: QUOTES.map((q) => DRAWERS[q.drawer][1]), start: START };
const hueOf = (drawer: Drawer) => ({ "--c": DRAWERS[drawer][1] }) as React.CSSProperties;
const whenOf = (q: Quote) => written(q.day);
/** The drawing of the months in words, for who hears the page and for a page without scripts. */
const DRAWN = "By month from October 2008 to December 2010: 542 posts on a forum and 39 emails. The most are 146 in July 2010 and 129 in August. After that there is one line, in March 2014.";

const Out = ({ to, children }: { to: string; children: string }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}<span aria-hidden="true"> ↗</span></a>;

export default function Quotes() {
  const [i, setI] = React.useState(START), today = useToday();
  const take = useStage(), step = (by: number) => setI((k) => (k + by + QUOTES.length) % QUOTES.length);
  useIsoLayoutEffect(() => take({ i }), [i]);

  const later = React.useRef<HTMLButtonElement>(null);
  const fromDrawer = (k: number) => {
    setI(k);
    // from there it goes on to the next one
    later.current!.focus({ preventScroll: true });
    // where the card stands below the picture, the end of the stage is what tells
    later.current!.closest(".stage")!.scrollIntoView({ block: innerWidth > 900 ? "start" : "end", behavior: readReducedMotion() ? "instant" : "smooth" });
  };

  const q = QUOTES[i], months = useDrawing(today, drawMonths(today));
  return (
    <>
      <Stage id="quotes" scene={() => import("./scene")} data={LETTERS}>
        <div className="crumb" />
        <h1 id="page-title" className="t">The chair is empty. <em>The letters stayed.</em></h1>
        <div className="qcard" aria-live="polite" aria-atomic="true" style={hueOf(q.drawer)}>
          {/* the archive has the whole letter, and here are a few words of it */}
          <blockquote>{/^[A-Z]/.test(q.words) ? "" : "… "}{q.words}{/[.?]$/.test(q.words) ? "" : " …"}</blockquote>
          <p className="by"><b>{whenOf(q)}</b> <Out to={q.href}>{q.where}</Out></p>
          {q.note && <p className="nt">{q.note}</p>}
          <span className="sr-only">{i + 1} of {QUOTES.length}</span>
        </div>
        <div className="dock">
          <button type="button" className="btn" onClick={() => step(-1)}>← Earlier</button>
          <button ref={later} type="button" className="btn" onClick={() => step(1)}>Later →</button>
          <span className="num low" aria-hidden="true">{i + 1} of {QUOTES.length}</span>
        </div>
      </Stage>
      <div className="wrap">
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">{MESSAGES} messages, <em>and then silence</em></h2>
              <p>One grain is one post or email that the archive has from Satoshi. A single line from the old account came in 2014, and nobody knows who wrote it.</p>
            </div>
            <span className="src"><Out to="https://satoshi.nakamotoinstitute.org/">Counted in the archive</Out></span>
          </div>
          <div className="months" style={{ "--months": monthsOf(today) } as React.CSSProperties}>
            <div ref={months} role="img" aria-label={DRAWN} />
            <noscript><p>{DRAWN}</p></noscript>
            <p>{today === null ? "—" : yearsSince(LAST, today)} years without a public word</p>
          </div>
        </section>
        <section className="b">
          <div className="sh">
            <div>
              <h2 className="t">Twenty-eight letters, <em>four drawers</em></h2>
              <p>Each was compared with the archive of Satoshi’s posts. Three that could not be found there are gone.</p>
            </div>
            <span className="src"><Out to="https://satoshi.nakamotoinstitute.org/posts/">The archive</Out></span>
          </div>
          <div className="drawers">
            {(Object.keys(DRAWERS) as Drawer[]).map((d) => (
              <section key={d} style={hueOf(d)}>
                <h3>{DRAWERS[d][0]} <span>{QUOTES.filter((o) => o.drawer === d).length}</span></h3>
                <ul>
                  {QUOTES.map((o, k) => o.drawer === d && (
                    <li key={o.words}>
                      <button type="button" onClick={() => fromDrawer(k)}><q>{o.words}</q></button>
                      <p className="by">{whenOf(o)} · <Out to={o.href}>{o.where}</Out></p>
                      {o.note && <p className="nt">{o.note}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
