/**
 * What the sections of the six protocol pages share: how a source, a figure and a heading are written, a picture that follows
 * its figures, a table of two, and the cards of the others.
 */
import * as React from "react";
import { useReducedMotion } from "@/design/useReducedMotion";
import { Photo } from "@/stage";
import { quiet } from "@/stage/host";
import { markOf, stillOf } from "@/stage/stills";
import { HUE, IDS, NAME, css, pageOf } from "./kit";
import { dayAndTime, dayOf, type Figure, type Five, type Id, type Tone } from "./today";
import type { Decision } from "./whole";
import carrot from "./cards/carrot.webp";
import cuprate from "./cards/cuprate.webp";
import fcmp from "./cards/fcmp.webp";
import jamtis from "./cards/jamtis.webp";
import seraphis from "./cards/seraphis.webp";

/** A source is called by its site. The logs of the channels stand on a server of their own. */
const host = (url: string) => {
  const h = new URL(url).hostname.replace(/^www\./, "");
  return h === "libera.monerologs.net" ? "channel log" : h;
};
export function Links({ of, name }: { of: readonly string[]; name?: string }) {
  return <>{of.map((url, i) => <React.Fragment key={url}>{i ? " · " : ""}<a href={url} target="_blank" rel="noopener noreferrer">{(!i && name) || host(url)} ↗</a></React.Fragment>)}</>;
}

/** A fixed fact: a date, a figure, or what somebody did. It has a day and a link, and the page shows both beside `data-fact`. */
export interface Fixed { readonly day: string; readonly href: string; readonly name?: string }
/** "2014-04" is only a month, and "2021" only a year. */
export const Day = ({ of: { day } }: { of: Fixed }) => <time dateTime={day}>{day.length < 5 ? day : day.length < 8 ? dayOf(day).slice(2) : dayOf(day)}</time>;
/** Its source. One of the site's own pages opens here. */
export const Source = ({ of: f }: { of: Fixed }) => (f.href.startsWith("/") ? <a href={f.href}>{f.name}</a> : <Links of={[f.href]} name={f.name} />);

export const Checked = ({ at }: { at: string }) => <span className="chip on">Checked <time dateTime={at}>{dayAndTime(at)}</time></span>;

export function Head({ title, em, text, side }: { title: React.ReactNode; em: React.ReactNode; text?: React.ReactNode; side?: React.ReactNode }) {
  return <div className="sh"><div><h2 className="t">{title} <em>{em}</em></h2>{text ? <p>{text}</p> : null}</div>{side}</div>;
}

export function Figures({ of: list }: { of: readonly Figure[] }) {
  if (!list.length) return null;
  return <ul className="figs">{list.map((f) => <li key={f.id}><span className="mut">{f.name}</span><b>{f.value}</b>{f.note ? <p>{f.note}</p> : null}<span className="src"><Links of={f.links} /></span></li>)}</ul>;
}

const TONE: Record<Tone, string> = { done: "Decided", lean: "Leaning", open: "Open" };
/** Decisions of the developers, each with who said it and where. */
export function Decided({ of: list }: { of: readonly Decision[] }) {
  return <ul className="aud">{list.map((d) => <li key={d.id} className={d.state}><i /><p><span className="sr-only">{TONE[d.state]}: </span><b>{d.title}</b> {d.text}</p><span className="src">{d.by ? `${d.by} · ` : ""}<Links of={d.links} /></span></li>)}</ul>;
}

export interface Cell { readonly b: React.ReactNode; readonly small?: React.ReactNode }
/** Two things side by side. The roles keep it a table, because the stylesheet lays its rows out as a grid. */
export function Versus({ label, left, right, rows }: { label: string; left: React.ReactNode; right: React.ReactNode; rows: readonly (readonly [what: string, a: Cell, b: Cell])[] }) {
  const cell = (c: Cell, k: string) => <td role="cell" key={k}><b>{c.b}</b>{c.small ? <small>{c.small}</small> : null}</td>;
  return (
    <div className="card ba">
      <table role="table" aria-label={label}>
        <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col"><span className="sr-only">What</span></th><th role="columnheader" scope="col" className="m">{left}</th><th role="columnheader" scope="col" className="m">{right}</th></tr></thead>
        <tbody role="rowgroup">{rows.map(([what, a, b]) => <tr role="row" key={what}><th role="rowheader" scope="row" className="mut">{what}</th>{cell(a, "a")}{cell(b, "b")}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Whether the engine draws here. It does not before the page stands, so that the static page and its first view agree. */
export function useDraws(mark?: string): boolean {
  const calm = useReducedMotion(), [draws, setDraws] = React.useState(false);
  React.useEffect(() => setDraws(!quiet() && typeof WebGL2RenderingContext !== "undefined"), [calm, mark]);
  return draws;
}
/**
 * A picture of figures. It stands only while it can show them: `data` is null when one of them has no number, or a number
 * beyond what it can draw. With other figures than its still it is drawn anew, and where nothing is drawn it steps back.
 */
export function Picture<D>({ data, ...of }: Omit<Parameters<typeof Photo<D>>[0], "data"> & { data: D | null }) {
  const mark = data === null ? "" : markOf(data), draws = useDraws(mark);
  return data !== null && (draws || stillOf(of.id)?.data === mark) ? <Photo {...of} data={data} /> : null;
}

/** What is wider than a phone moves sideways there: by touch, and with the arrow keys once it can move at all. */
export function Swipe({ label, className, children }: { label: string; className: string; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null), [moves, setMoves] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current!, eye = new ResizeObserver(() => setMoves(el.scrollWidth > el.clientWidth + 1));
    eye.observe(el);
    return () => eye.disconnect();
  }, []);
  return <div ref={ref} className={`swipe ${className}`} {...(moves ? { tabIndex: 0, role: "region", "aria-label": label } : null)}>{children}</div>;
}

const CARD: Record<Id, string> = { fcmp, seraphis, jamtis, carrot, cuprate };
/** What each of them is. No day changes that, so it stands where the facts say nothing. */
const WHAT: Record<Id, string> = {
  fcmp: "Hides a spend among all the outputs of the chain.",
  seraphis: "A plan for a new kind of transaction.",
  jamtis: "An address scheme with levels of access.",
  carrot: "An address scheme that keeps the addresses of today.",
  cuprate: "A second Monero node, written in Rust.",
};
/** The others, or all five: a picture, the state, the name, and the line of the day. */
export function Cards({ five, but }: { five: Five; but?: Id }) {
  return (
    <div className={but ? "oth" : "oth five"}>
      {IDS.filter((id) => id !== but).map((id) => (
        <a key={id} className="ocard" href={pageOf(id)} style={css({ "--hue": HUE[id] })} data-card={id}>
          <img src={CARD[id]} alt="" width={672} height={420} loading="lazy" decoding="async" />
          <span className="m">{five.of[id]?.state ?? "—"}</span><b>{NAME[id]}</b><p>{five.of[id]?.line || WHAT[id]}</p>
        </a>
      ))}
    </div>
  );
}
export const Others = ({ five, but }: { five: Five; but: Id }) => <section className="b"><Head title="The other" em="four" /><Cards five={five} but={but} /></section>;
