/** Below the picture: what the plan was for and where each part of it is now, its days one by one, and where it stands. */
import * as React from "react";
import { camMat } from "@/stage/camera";
import { markOf, stillOf } from "@/stage/stills";
import { Day, Figures, Head, Others, Picture, Source, Swipe } from "../protocols/below";
import { HUE, NAME, css, pageOf, useDraws } from "../protocols/kit";
import { Now } from "../protocols/now";
import { numberIn } from "../protocols/lib/read";
import { dayOf, figure, withCommas, type Five } from "../protocols/lib/today";
import { FACTS } from "./facts";
import { CAM, MOST, STEMS, ribbon, type Days } from "./lib/ribbon";
import { goesOn } from "./words";

function Parts({ five }: { five: Five }) {
  const { fcmp, jamtis, seraphis: p } = five.of, tiers = figure(jamtis, "tiers"), { plan } = FACTS;
  const rows = [
    ["A spend that hides among many more outputs", "fcmp", figure(fcmp, "set")?.value ?? "every output on the chain"],
    ["Wallets with levels of access", "jamtis", tiers ? `${tiers.value} level${numberIn(tiers.value) === 1 ? "" : "s"}${tiers.note ? `, ${tiers.note}` : ""}` : "one key for each level"],
    ["Addresses made anew", "jamtis", figure(jamtis, "length")?.value ?? "a scheme of its own"],
    ["Proofs that can be swapped one by one", null, p ? p.state.charAt(0).toLowerCase() + p.state.slice(1) : "—"],
  ] as const;
  return (
    <section className="b">
      <Head title="What it set out to do," em="and where that is now" side={<span className="src" data-fact="plan">As koe laid it out: <Source of={plan} />, <Day of={plan} /></span>} />
      <ul className="smap">
        {rows.map(([what, id, now], i) => {
          const hue = id ? HUE[id] : "rgba(245, 239, 230, .5)", to = <><i className="m">{id ? NAME[id] : "The rest"}</i><strong>{now}</strong></>;
          return (
            <li key={what} style={css({ "--c": hue })}>
              <b>{what}</b>
              <svg viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true">
                <defs><linearGradient id={`smap${i}`}><stop offset="0" stopColor={HUE.seraphis} /><stop offset=".75" stopColor={hue} /></linearGradient></defs>
                <path d={`M0 20 C140 ${i % 2 ? 36 : 4} 260 ${i % 2 ? 4 : 36} 400 20`} fill="none" stroke={`url(#smap${i})`} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeDasharray={id ? undefined : "4 6"} />
              </svg>
              {id ? <a className="to" href={pageOf(id)}>{to}</a> : <span className="to">{to}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const DAY = 86_400_000, FIRST = Date.parse(FACTS.start.day), since = (iso: string) => Math.floor((Date.parse(iso) - FIRST) / DAY);
const { start, draft, plan, split, rest } = FACTS;
const EVENTS = [
  ["start", start, <>koe asks for funding to build a first version. Done by <time dateTime={start.done}>{dayOf(start.done)}</time>.</>],
  ["draft", draft, "tevador’s draft of Jamtis is out, an address scheme made for it."],
  ["plan", plan, "koe explains the plan on getmonero.org."],
  ["split", split, "getmonero.org explains how FCMP++ leaves the plan, to come sooner on its own."],
  ["rest", rest, "jeffro256 notes that Seraphis itself is no longer planned."],
] as const;
const AT = EVENTS.map(([, f]) => since(f.day));

/** The last day of the still: the one with which the picture has the still's mark. */
function stillTo(to: number): number | null {
  const mark = stillOf("sdays")?.data;
  if (mark) for (let d = to; d > AT[4]; d--) if (markOf({ to: d, at: AT }) === mark) return d;
  return null;
}

/**
 * Every day one dot. A day later there is one more, so the picture is drawn up to the day of the check. Where nothing is
 * drawn, the still goes up to the day on which it was taken, and so do the words.
 */
function DayByDay({ five }: { five: Five }) {
  const to = since(five.checkedAt), older = React.useMemo(() => stillTo(to), [to]), draws = useDraws(older === to ? null : `${to}`), end = goesOn(five) && to > AT[4] && to <= MOST ? (draws ? to : older) : null;
  const days = React.useMemo<Days | null>(() => (end ? { to: end, at: AT } : null), [end]);
  const upTo = end ?? to, last = new Date(FIRST + upTo * DAY).toISOString().slice(0, 10), n = withCommas(upTo + 1);
  /** Where a place of the picture stands in it: from its left or its right, and from above. */
  const at = (x: number, y: number, side: "--l" | "--r" = "--l") => {
    const [l, t] = camMat(CAM, 1328, 580).proj(x, y, 0)!;
    return { [side]: `${((side === "--l" ? l : 1328 - l) / 13.28).toFixed(2)}%`, "--t": `${(t / 5.8).toFixed(2)}%` };
  };
  const line = days && ribbon(days);
  return (
    <section className="b">
      <Head title={`${n} days,`} em="day by day" side={<span className="src">Up to <time dateTime={last}>{dayOf(last)}</time></span>}
        text={days ? "One dot is one day, one column is one week. The plan is orange until FCMP++ leaves it." : "What happened to the plan, from its first days on."} />
      <div className="card sdays">
        <Swipe label="The days of the plan" className="days">
          <Picture id="sdays" scene={() => import("./days")} data={days} alt={`A ribbon of ${n} dots, one for each day since ${dayOf(start.day)}. After ${dayOf(split.day)} it parts into a violet and a green one, and the orange one ends on ${dayOf(rest.day)}.`} />
        </Swipe>
        <ul>
          {EVENTS.map(([key, f, text], i) => (
            <li key={key} data-fact={key} className={STEMS[i] < 0 ? "down" : undefined} style={line ? css(at(line.x(AT[i]), STEMS[i])) : undefined}>
              <b><Day of={f} /></b><p>{text}</p><span className="src"><Source of={f} /></span>
            </li>
          ))}
          {(["fcmp", "jamtis"] as const).map((id, i) => (
            <li key={id} className={i ? "end down" : "end"} style={css({ "--c": i ? HUE.jamtis : "#C9B2FF", ...(line ? at(line.x(days.to) - 6, line.y(line.x(days.to), i + 1) + (i ? -44 : 44), "--r") : null) })}>
              <b><a href={pageOf(id)}>{NAME[id]} →</a></b>{five.of[id] ? <p>{five.of[id].state}</p> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** `alone`: without the way to the others. */
export default function Sections({ five, alone }: { five: Five; alone?: boolean }) {
  const figures = five.of.seraphis?.figures ?? [];
  return <><Parts five={five} /><DayByDay five={five} /><section className="b two"><Now id="seraphis" five={five} /><Figures of={figures} /></section>{alone ? null : <Others five={five} but="seraphis" />}</>;
}
