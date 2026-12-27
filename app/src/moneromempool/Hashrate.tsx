/**
 * moneromempool/Hashrate.tsx — the network's difficulty since 2014, and what the last two days
 * measured (MM-5, XMRIRISH-20261223-37). `past.ts` decides every shape and every word.
 *
 * NOBODY COUNTS THE HASHES. The line is what the difficulty says there must be: difficulty ÷
 * target. An hour's own blocks say it a second time, more roughly, and that is its hair.
 */

import * as React from "react";
import { DASH, fAge } from "./model";
import { FORKS, clockTicks, fDifficulty, fHash, fHM, hourWords, hoursArt, hoursEnd, lastHours, marksOf, nearest, ownReading, px, yearWords, yearsArt, yearsOf, yearsTop, type Hour, type Reading } from "./past";
import { useChainPast } from "./reads";
import { Head, Plot, Word, useSeen, type Draw } from "./Plot";
import type { Facts } from "./Sheet";

/** Room for the scale on the left, under it for the times, and over the years for the names of the two changes, px. On a narrow phone the first name reaches over the scale. */
const LEFT = 66;
const UNDER = 22;
const Y0 = 28;
const DOT = 4;
const years = (w: number, h: number) => ({ x0: LEFT, x1: w - DOT, y0: Y0, y1: h - UNDER });
const hours = (w: number, h: number) => ({ x0: LEFT, x1: w - DOT, y0: 8, y1: h - UNDER });
/** The hours come once an hour and are read once an hour. Only later than that they are old. */
const OLD_S = 3 * 3_600;
const NO_YEARS: readonly Reading[] = [];
const NO_HOURS: readonly Hour[] = [];
/** `100 MH/s`, `10 GH/s`: whole figures on the scale. */
const whole = (rate: number): string => (rate >= 1e9 ? `${rate / 1e9} GH/s` : `${rate / 1e6} MH/s`);

/** `old`: what this page last read itself is not of now any more. */
export function Hashrate({ f, difficulty, old }: { f: Facts; difficulty: number; old: boolean }) {
  const id = React.useId();
  const [near, isNear] = useSeen<HTMLElement>();
  const { last, ok } = useChainPast(isNear);
  const [year, setYear] = React.useState<string | null>(null);
  const [hour, setHour] = React.useState<string | null>(null);
  const { now, blocks } = f;
  const at = blocks[0]?.timestamp ?? null;
  const height = blocks[0]?.height ?? null;
  const own = React.useMemo(() => ownReading(at, height, difficulty), [at, height, difficulty]);
  const all = React.useMemo(() => (last ? yearsOf(last, own) : NO_YEARS), [last, own]);
  const top = yearsTop(all);
  const end = hoursEnd(now);
  const two = React.useMemo(() => (last ? lastHours(last, end) : NO_HOURS), [last, end]);

  const drawYears = React.useCallback<Draw>(
    (w, h) => {
      const box = years(w, h);
      const { line, forks, x, y } = yearsArt(all, top, box);
      const marks = [1e7, 1e8, 1e9, 1e10, 1e11, 1e12].filter((r) => r <= top);
      const newest = all[all.length - 1];
      const every = w < 420 ? 4 : 2;
      return (
        <>
          <svg width={w} height={h} aria-hidden="true">
            <path className="mm-hair" d={`${marks.map((r) => `M${box.x0} ${px(y(r))}H${w}`).join("")}M${box.x0} ${box.y1}H${w}`} />
            {forks.map((k) => (
              <path key={k.name} className="mm-fork" data-mm-fork={k.height} d={`M${px(x(k.t))} ${Y0 - 6}V${box.y1}`} />
            ))}
            <path className="mm-line" d={line} />
            <circle className="mm-own" cx={px(x(newest.t))} cy={px(y(newest.rate))} r={DOT - 0.5} />
          </svg>
          {[1e6, ...marks].map((r) => <Word key={r} right={w - LEFT + 6} top={y(r) - 8}>{whole(r)}</Word>)}
          {forks.map((k) => {
            const c = x(k.t);
            // the first one's name stands before its line, because the second line is close behind it
            return k === FORKS[0] ? <Word key={k.name} right={w - c + 5} top={2}>{k.name}</Word> : <Word key={k.name} left={c + 5} top={2}>{k.name}</Word>;
          })}
          {[2016, 2018, 2020, 2022, 2024, 2026, 2028, 2030].map((n) => {
            const c = x(Date.UTC(n, 0, 1) / 1000);
            return (n - 2014) % every || c < LEFT + 16 || c > w - 16 ? null : <Word key={n} left={c} bottom={3} mid>{n}</Word>;
          })}
        </>
      );
    },
    [all, top],
  );
  const drawHours = React.useCallback<Draw>(
    (w, h) => {
      const box = hours(w, h);
      const art = hoursArt(two, end, box);
      return (
        <>
          <svg width={w} height={h} aria-hidden="true">
            <path className="mm-hair" d={`${marksOf(art.top).map((r) => `M${box.x0} ${px(art.y(r))}H${w}`).join("")}M${box.x0} ${box.y1}H${w}`} />
            <path className="mm-hairs" d={art.hairs} />
            <path className="mm-line" d={art.line} />
          </svg>
          {marksOf(art.top).map((r, i, m) => (m.length > 3 && i % 2 === 0 ? null : <Word key={r} right={w - LEFT + 6} top={art.y(r) - 8}>{whole(r)}</Word>))}
          <Word right={w - LEFT + 6} top={box.y1 - 8}>0</Word>
          {clockTicks(end - 172_800, end, 43_200).map((t) => {
            const c = art.x(t);
            return c < LEFT + 18 || c > w - 60 ? null : <Word key={t} left={c} bottom={3} mid>{fHM(t)}</Word>;
          })}
          <Word right={5} bottom={3}>now</Word>
        </>
      );
    },
    [two, end],
  );
  const y0 = all.find((r) => String(r.t) === year);
  const markYear = React.useCallback<Draw>((w, h) => {
    if (!y0) return null;
    const { x, y } = yearsArt(all, top, years(w, h));
    return <i className="mm-spot" style={{ left: x(y0.t), top: y(y0.rate) }} />;
  }, [y0, all, top]);
  const h0 = two.find((h) => String(h.t) === hour);
  const markHour = React.useCallback<Draw>((w, h) => {
    if (!h0) return null;
    const { x, y } = hoursArt(two, end, hours(w, h));
    return <i className="mm-spot" style={{ left: x(h0.t), top: y(h0.measured ?? h0.rate) }} />;
  }, [h0, two, end]);

  /** Why there is no picture. While the record is silent nobody can say that it has nothing. */
  const out = (empty: string) => (ok ? empty : ok === null ? "reading the record" : "the record does not answer");
  const newest = all[all.length - 1];
  /** `now` is for this page's own reading, while it is one. Without it the newest is this morning's, or older. */
  const said = newest && (newest === own && !old ? `now ${fHash(newest.rate)} by difficulty · difficulty ${fDifficulty(newest.difficulty)}` : yearWords(newest));
  const late = two.length ? now - two[two.length - 1].t : 0;
  const ended = late > OLD_S ? fAge(late) : "";
  const note = !last ? "" : ok === false ? `the record does not answer${ended && ` · ends ${ended} ago`}` : ended && `the hours end ${ended} ago`;
  return (
    <section className="mm-cell mm-c mm-hash-c" aria-labelledby={id} data-mm-hashrate={last ? "ok" : "none"}>
      <i className="mm-near" ref={near} aria-hidden="true" />
      <Head id={id} title="hashrate · difficulty" src={["derived"]} gloss="difficulty ÷ target, since 2014" note={note} />
      <Plot
        name="years"
        label={said ? `Hashrate since 2014, by difficulty, on a log scale. Newest: ${said}` : "Hashrate since 2014"}
        ids={all.map((r) => String(r.t))}
        latest
        words={(key) => {
          const r = all.find((q) => String(q.t) === key);
          return r ? yearWords(r) : "";
        }}
        part={(x, _, w) => {
          if (!all.length) return undefined;
          const { x0, x1 } = years(w, 0);
          const [a, b] = [all[0].t, all[all.length - 1].t];
          return nearest(all, a + ((x - x0) / (x1 - x0)) * (b - a))?.t.toString();
        }}
        on={year}
        setOn={setYear}
        hint={said ? `${said}${last && !last.complete ? " · some headers are missing" : ""}` : DASH}
        none={all.length ? undefined : out("nothing recorded")}
        draw={drawYears}
        mark={markYear}
      />
      <p className="mm-gl">Hashes do not compare across the dashed lines, where the proof of work changed.</p>
      <h3 className="mm-t3">the last 48 hours · UTC</h3>
      <Plot
        name="hours"
        label={two.length ? `Hashrate of the last 48 hours: ${hourWords(two[two.length - 1])}` : "Hashrate of the last 48 hours"}
        ids={two.map((h) => String(h.t))}
        latest
        words={(key) => {
          const h = two.find((q) => String(q.t) === key);
          return h ? hourWords(h) : "";
        }}
        part={(x, _, w) => {
          const { x0, x1 } = hours(w, 0);
          return nearest(two, end - (1 - (x - x0) / (x1 - x0)) * 172_800)?.t.toString();
        }}
        on={hour}
        setOn={setHour}
        hint="line: by difficulty · hair: what that hour's blocks measured"
        none={two.length ? undefined : out("nothing recorded in this time")}
        draw={drawHours}
        mark={markHour}
      />
    </section>
  );
}
