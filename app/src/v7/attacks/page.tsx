/**
 * Attacks: a vessel that broke ten times and was mended with gold, so that everybody sees where.
 * Ported from #attacks in docs/v7-mockups/pages/src/monero. What the page says stands in facts.ts.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Pin, Stage, useStage, type View } from "@/stage";
import { dotg, useDrawing } from "@/stage/draw";
import { rng } from "@/stage/geo";
import { ATTACKS, AT_FIRST, CHECKED, DRAWN, GUESS, PAID, PERSON, day, days, span, type Attack, type Link, type Mark, type Note } from "./facts";

import.meta.glob("./stills/index.ts", { eager: true });

const Day = ({ of, short, className }: { of: string; short?: boolean; className?: string }) => <time className={className} dateTime={of}>{day(of, short)}</time>;
const Out = ({ to, children }: { to: string; children: string }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}{"\u00A0"}↗</a>;

/** What happened on a day, and who said so on which. The card is small: there the days of those who said so are left to the rows below. */
const On = ({ of }: { of: Mark }) => <><span data-on="">{of[0]} <Day of={of[1]} /></span> </>;
const Said = ({ by, bare }: { by: readonly Link[]; bare?: boolean }) => <>{by.map((l) => <React.Fragment key={l.url}><span data-by=""><Out to={l.url}>{l.what}</Out>{l.day && !bare ? <> <Day of={l.day} /></> : null}</span> </React.Fragment>)}</>;
const End = ({ of }: { of: Attack }) => <p className={"fx" + (of.open ? " op" : "")}>{of.end}</p>;

const Notes = ({ of }: { of: readonly Note[] }) => (
  <ul className="agst">
    {of.map((n) => <li key={n.name}><b>{n.name}</b><p>{n.words}</p>{n.by.length ? <p className="src"><Said by={n.by} /></p> : null}</li>)}
  </ul>
);

/** One grain is one day. Those on which a flaw was simply there are small and grey, and the last of them is gold: the day of its repair. */
function Held({ of, there }: { of: Attack; there?: boolean }) {
  const from = of.found[1], to = of.over[1], n = days(from, to);
  const box = useDrawing(n, (c, w, h) => {
    const r = rng(3), edge = 16, tall = there ? 5.6 / 4.98 : 1;
    let step = there ? 4.98 : 13, across = 0;
    for (; ; step *= 0.98) {
      across = Math.floor((w - 2 * edge) / step) + 1;
      if (2 * edge + (Math.ceil(n / across) - 1) * step * tall <= h || step < 1) break;
    }
    for (let j = 0; j < n; j++) {
      const x = edge + (j % across) * step, y = edge + Math.floor(j / across) * step * tall, grey = there && j < n - 1;
      c.shadowColor = "#FFD06A"; c.shadowBlur = grey ? 0 : 11;
      if (grey) dotg(c, x, y, 1.75, "#7C8F94", 0.30 + 0.55 * r());
      else dotg(c, x, y, there ? 4.2 : 4.6, "#FFD06A", there ? 1 : 0.65 + 0.35 * r());
    }
    c.shadowBlur = 0;
  });
  const many = n.toLocaleString("en-US");
  return (
    <li>
      <div><b>{of.name}</b><p>{span(from, to)}, {there ? "there for" : "mended in"} {many} days</p></div>
      <div ref={box} className={"grains" + (there ? " fine" : "")} role="img" aria-label={`${many} grains, one for each day`} />
    </li>
  );
}

export default function Attacks() {
  const [sel, setSel] = React.useState<number>(AT_FIRST.sel), [still, setStill] = React.useState(false), [said, say] = React.useState("");
  const dial = useStage(), one = ATTACKS[sel];

  const pick = (i: number) => {
    const a = ATTACKS[i];
    setSel(i); dial({ sel: i });
    say(`${a.name}, ${day(a.day)}. ${a.words} ${a.end}.`);
  };
  const onFrame = (v: View) => { if (v.moving === still) setStill(!v.moving); };

  return (
    <>
      <Stage id="attacks" scene={() => import("./scene")} onFrame={onFrame}>
        <div className="crumb" />
        <h1 id="page-title" className="t">Mended <em>with gold.</em></h1>
        <p className="lede">In Japan a broken vessel can be mended with gold, so that everybody sees where it broke. These are ten of Monero’s cracks. Nine are closed.</p>
        <Pin at={"crack" + sel} className={one.open ? "op" : undefined}>
          <Day of={one.day} short className="m" />
          <b>{one.name}</b>
          <p>{one.words}</p>
          <End of={one} />
          <p className="src"><On of={one.found} /><On of={one.over} /><Said by={one.by} bare /></p>
        </Pin>
        <div className="alist" role="group" aria-label="Ten cracks">
          {ATTACKS.map((a, i) => (
            <button key={a.name} type="button" className={a.open ? "op" : undefined} aria-pressed={i === sel} onClick={() => pick(i)}>
              <Day of={a.day} short className="num" /><span>{a.name}</span>
            </button>
          ))}
        </div>
        <div className="dock">
          <span className="low note">{still && sel !== AT_FIRST.sel ? `The picture stands still and shows “${ATTACKS[AT_FIRST.sel].name}”` : "The red one is still open"}</span>
        </div>
      </Stage>
      <p className="sr-only" role="status">{said}</p>
      <div className="wrap">
        <section className="b" aria-labelledby="a-held">
          <div className="sh">
            <div>
              <h2 className="t" id="a-held">How long <em>until it held</em></h2>
              <p>One grain is one day. Gold are the days from the report of a flaw to its repair, and often they are few. Grey are the days on which a flaw was simply there. That is the dangerous time.</p>
            </div>
            <span className="src"><Out to="https://www.getmonero.org/blog/">Monero’s own reports</Out></span>
          </div>
          <ul className="held">{DRAWN.map(({ at, there }) => <Held key={at} of={ATTACKS[at]} there={there} />)}</ul>
          <ol className="ten" aria-label="The ten cracks, one by one">
            {ATTACKS.map((a) => (
              <li key={a.name}>
                <Day of={a.day} className="num" />
                <div><b>{a.name}</b><p>{a.words}</p><End of={a} /></div>
                <p className="src"><On of={a.found} /><On of={a.over} /><Said by={a.by} /></p>
              </li>
            ))}
          </ol>
          <p className="src checked">Every row was checked on <Day of={CHECKED} /></p>
        </section>
        <section className="b two2" aria-labelledby="a-paid">
          <div>
            <h2 className="t" id="a-paid">Those who are <em>paid to look</em></h2>
            <p className="mut lead">No one has shown in public a sure way to read a payment of today from the chain alone. But a guess does better than it should: a first estimate of 2025 says that it is right about one time in four, where chance would be one in sixteen. These try to come closer.</p>
            <p className="src guess"><Said by={GUESS} /></p>
          </div>
          <Notes of={PAID} />
        </section>
        <section className="b two2" aria-labelledby="a-person">
          <div>
            <h2 className="t" id="a-person">What breaks first <em>is the person</em></h2>
            <p className="mut lead">A vessel can be sound and still be handed to the wrong one.</p>
          </div>
          <Notes of={PERSON} />
        </section>
      </div>
    </>
  );
}
