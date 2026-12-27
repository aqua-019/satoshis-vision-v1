/**
 * Legality: the earth at night, with a light on where you may.
 * Ported from #legality in docs/v7-mockups/pages/src/monero. What the page says stands in facts.ts.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { prefersReducedMotion } from "@/design/deviceTier";
import { Stage, useStage, type Place, type V3, type View } from "@/stage";
import { stillOf } from "@/stage/stills";
import { ACTS, ANSWERS, AT_FIRST, CHECKED, DOORS, PLACES, STATUS, answer, count, day, sphere, type Answer, type Row } from "./facts";
import type { whose } from "./scene";

import.meta.glob("./stills/index.ts", { eager: true });

/** Where a place stands in the picture: the foot of its mast, the top, and how far in front it is, from 0 to 1. */
interface Spot { id: number; foot: [number, number]; top: [number, number]; front: number }

/** The mast of a place, for one thing to do, on a globe whose own ways point along X, Y and Z. */
const mast = (p: Row, act: number, [X, Y, Z]: readonly V3[], project: (v: V3) => [number, number] | null): Spot => {
  const s = sphere(p.lon, p.lat), n = [0, 1, 2].map((k) => s[0] * X[k] + s[1] * Y[k] + s[2] * Z[k]);
  const at = (r: number) => project([n[0] * r, n[1] * r, n[2] * r] as V3) ?? [0, 0];
  return { id: p.id, foot: at(300), top: at(300 + STATUS[answer(p, act)].high), front: Math.min(1, Math.max(0, (n[2] - 0.3) * 4)) };
};

/** Which names can stand there without lying over one another. The one that counts more keeps its place, and then the
    one that comes first in the list. A letter is about 7 px wide, and a line 17 high. */
const apart = (names: { p: Row; rank: number; x: number; y: number }[]): Set<Row> => {
  const put: typeof names = [], end = (n: typeof names[number]) => n.x + 16 + 7 * n.p.name.length;
  for (const a of names.sort((a, b) => b.rank - a.rank)) if (!put.some((b) => Math.abs(a.y - b.y) < 17 && a.x < end(b) && b.x < end(a))) put.push(a);
  return new Set(put.map((n) => n.p));
};

/** The names on the still, so that they are there without a script, too: how far from the middle of the picture, in
    its own width and height. Those that the card and the buttons leave clear on a stage of 1,440 by 810 px, and that
    lie clear of one another on one of 1,280 by 720. */
const AT_REST = new Map<Row, React.CSSProperties>();
{
  const { M, places } = stillOf("legality")?.wide ?? {}, { x, y, z } = places ?? {};
  const names = !M || !x || !y || !z ? [] : PLACES.map((p) => {
    const { top, front } = mast(p, AT_FIRST.act, [x, y, z], (v) => {
      const [across, up, , deep] = [0, 1, 2, 3].map((k) => M[k] * v[0] + M[k + 4] * v[1] + M[k + 8] * v[2] + M[k + 12]);
      return [across / deep / 2, -up / deep / 2];
    });
    return { p, front, top };
  }).filter(({ p, front, top }) => front && !p.quiet && top[0] * 1440 < 304 && top[1] * 810 < 334);
  const free = apart(names.map(({ p, front, top }) => ({ p, rank: p.id === AT_FIRST.sel ? 2 : front, x: top[0] * 1280, y: top[1] * 720 })));
  for (const { p, front, top } of names) if (free.has(p)) AT_REST.set(p, { "--x": top[0].toFixed(4), "--y": top[1].toFixed(4), "--c": STATUS[answer(p, AT_FIRST.act)].color, opacity: front * (p.id === AT_FIRST.sel ? 1 : 0.82) } as React.CSSProperties);
}

/** How near to the light of a mast a pointer has to be, in px: over land, and at sea or beside the globe. */
const CLOSE = 4, SEA = 20;

/** The point of the globe under a pointer, on a globe of size 1 and by its own ways; null beside it. The camera looks
    straight along Z, so at one depth the picture is flat, and two depths give the line on which the pointer is. */
const under = (x: number, y: number, v: View, place: Place): V3 | null => {
  const at = (z: number) => { const [a, b] = v.project([0, 0, z])!, [c, d] = v.project([100, 100, z])!; return [(100 * (x - a)) / (c - a), (100 * (y - b)) / (d - b)]; };
  const [u, w] = at(0), [p, q] = at(300), across = p - u, up = q - w;
  const A = across * across + up * up + 9e4, B = u * across + w * up, D = B * B - A * (u * u + w * w - 9e4), k = (Math.sqrt(D) - B) / A;
  return D < 0 ? null : (["x", "y", "z"].map((n) => { const e = place(n)!; return ((u + k * across) * e[0] + (w + k * up) * e[1] + k * 300 * e[2]) / 300; }) as V3);
};

const Mark = ({ of }: { of: Answer }) => <i className={"st s" + of} style={{ "--c": STATUS[of].color } as React.CSSProperties} aria-hidden="true" />;

const Day = ({ of, className }: { of: string; className?: string }) => <time className={className} dateTime={of}>{day(of)}</time>;
const Out = ({ to, children }: { to: string; children: string }) => <a href={to} target="_blank" rel="noopener noreferrer">{children}{"\u00A0"}↗</a>;

/** Who says so and since when, and the day on which we looked. */
const Said = ({ row }: { row: Row }) => (
  <p className="src">
    {row.rules.map((r) => <React.Fragment key={r.url + r.day}><span><Out to={r.url}>{r.what}</Out> <Day of={r.day} /></span> </React.Fragment>)}
    <span data-checked="">Checked <Day of={row.checked} /></span>
  </p>
);

/** "6 allowed", "12 allowed, but hard" … for one thing to do. What nobody answers so is left out. */
const sums = (act: number) => ANSWERS.map((k) => [k, count(act, k)] as const).filter(([, n]) => n);

export default function Legality() {
  const [act, setAct] = React.useState<number>(AT_FIRST.act), [sel, setSel] = React.useState<number>(AT_FIRST.sel);
  const [hot, setHot] = React.useState<number | null>(null), [said, say] = React.useState("");
  // the static page has no script, and its picture stands still: it says so, and offers nothing that would not work
  const [ready, setReady] = React.useState(false), [still, setStill] = React.useState(true);
  const top = React.useRef<HTMLDivElement>(null), card = React.useRef<HTMLDivElement>(null), names = React.useRef<HTMLDivElement>(null);
  const shown = React.useRef<[View, Place] | null>(null), spots = React.useRef<Spot[]>([]), owner = React.useRef<typeof whose | null>(null);
  const dial = useStage(), row = PLACES.find((p) => p.id === sel)!;

  const ask = (a: number) => {
    setAct(a); dial({ act: a });
    say(`${ACTS[a]}: ${sums(a).map(([k, n]) => `${n} ${STATUS[k].many}`).join("; ")}. ${row.name}: ${STATUS[answer(row, a)].word}.`);
  };
  const pick = (id: number) => {
    const p = PLACES.find((x) => x.id === id)!;
    setSel(id); dial({ sel: id });
    say(`${p.name}. ${ACTS.map((a, i) => `${a}: ${STATUS[answer(p, i)].word}`).join(". ")}. ${p.words}`);
  };

  /** Each name at its place on the globe. One that is at the back is not there, and none runs under the card, into the buttons
      or over another. A picture that stands still shows one thing to do, whatever is asked, and its names belong to it. */
  const hang = () => {
    const now = shown.current, el = names.current, lid = card.current;
    if (!now || !el || !lid) return;
    const [v, place] = now, X = place("x"), Y = place("y"), Z = place("z"), drawn = v.moving ? act : AT_FIRST.act;
    if (!X || !Y || !Z) return;
    el.toggleAttribute("data-hung", true);
    const from = lid.offsetLeft - 112, above = lid.offsetTop - 14, below = above + lid.offsetHeight + 28;
    const stage = lid.closest(".stage")!, o = stage.getBoundingClientRect(), seg = stage.querySelector(".seg")!.getBoundingClientRect();
    const on = (p: Row) => p.id === sel || p.id === hot;
    spots.current = PLACES.map((p) => mast(p, drawn, [X, Y, Z], v.project));
    const free = apart(PLACES.map((p, i) => { const { top: [x, y], front } = spots.current[i]; return { p, rank: p.id === hot ? 3 : p.id === sel ? 2 : front, front, x, y }; }).filter(({ p, front, x, y }) =>
      front && (!p.quiet || on(p)) && y <= seg.top - o.top + (x > seg.right - o.left ? 2 : -10) && !(x > from && y > above && y < below)));
    PLACES.forEach((p, i) => {
      const name = el.children[i] as HTMLElement, { top: [x, y], front } = spots.current[i], seen = free.has(p) ? front * (on(p) ? 1 : 0.82) : 0;
      name.style.opacity = String(seen);
      name.hidden = !seen;
      name.style.transform = `translate(${(x + 7).toFixed(1)}px,${y.toFixed(1)}px)`;
      name.style.setProperty("--c", STATUS[answer(p, drawn)].color);
    });
  };
  React.useEffect(hang, [act, sel, hot]);
  // the static page marks what is chosen at first with an attribute, which React leaves out when it makes the page by itself
  React.useEffect(() => { card.current!.querySelector(`option[value="${AT_FIRST.sel}"]`)!.setAttribute("selected", ""); setReady(true); }, []);
  const onFrame = (v: View, place: Place) => {
    shown.current = [v, place];
    if (v.moving === still) setStill(!v.moving);
    hang();
  };

  /** Whose land is whose, the scene knows. */
  const scene = () => import("./scene").then((m) => { owner.current = m.whose; return m; });
  const globe = () => top.current!.querySelector(".live")!.getBoundingClientRect();
  /** Which place somebody points at. What is drawn over the globe comes first: the name under the pointer, or the light of a mast.
      Then it is whose land lies there. Land without a row is nobody's, and never its neighbour's. At sea it is the nearest mast. */
  const near = (e: React.MouseEvent, o = globe()): number | null => {
    const at = e.target as Element, name = at.closest<HTMLElement>(".gtag"), now = shown.current;
    if (name && Number(name.style.opacity) > 0.25) return Number(name.dataset.place);
    if (!now || !(name || at.closest(".live"))) return null;
    const x = e.clientX - o.left, y = e.clientY - o.top;
    let id: number | null = null, best = SEA;
    for (const s of spots.current) {
      // the light of the one that is picked is longer
      const dx = s.top[0] - s.foot[0], dy = s.top[1] - s.foot[1], end = s.id === sel ? 1.6 : 1;
      const f = Math.min(end, Math.max(0, ((x - s.foot[0]) * dx + (y - s.foot[1]) * dy) / (dx * dx + dy * dy || 1)));
      const far = Math.hypot(x - s.foot[0] - f * dx, y - s.foot[1] - f * dy);
      if (s.front && far < best) { best = far; id = s.id; }
    }
    if (best < CLOSE) return id;
    const spot = under(x, y, ...now), land = spot && owner.current?.(spot);
    return land === null ? id : land || null;
  };
  const point = (e: React.PointerEvent) => { if (e.pointerType === "mouse") setHot(near(e)); };
  const press = (e: React.MouseEvent) => {
    const o = globe(), go = () => { const id = near(e, o); if (id) pick(id); return id; };
    // where only the still stands, nobody has fetched the scene, and the first press on the globe does
    if (!go() && !owner.current && (e.target as Element).closest(".live")) scene().then(go, () => null);
  };
  const fromList = (e: React.MouseEvent, id: number) => {
    if ((e.target as Element).closest("a")) return;
    pick(id);
    top.current!.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <>
      <div ref={top} onPointerMove={point} onPointerLeave={() => setHot(null)} onClick={press} data-hot={hot ?? undefined}>
        <Stage id="legality" scene={scene} onFrame={onFrame}>
          <div className="crumb" />
          <h1 id="page-title" className="t">Where the light <em>is on.</em></h1>
          <p className="lede">Hardly anyone forbids you to own it. What they close is the shop.</p>
          <div className="lsum">{sums(act).map(([k, n]) => <span key={k}><Mark of={k} />{n} {STATUS[k].many}</span>)}</div>
          <div ref={names} className="names" aria-hidden="true">
            {PLACES.map((p) => <span key={p.id} className="gtag" data-place={p.id} hidden={!AT_REST.has(p)} style={AT_REST.get(p)}>{p.name}</span>)}
          </div>
          <div ref={card} className="pin lcard" data-row={sel}>
            <label className="m">
              <span className="sr-only">Place</span>
              <select value={sel} disabled={!ready} onChange={(e) => pick(Number(e.currentTarget.value))}>
                {PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <ul>{ACTS.map((a, i) => { const k = answer(row, i); return <li key={a} className={i === act ? "on" : undefined}><span>{a}</span><span><Mark of={k} />{STATUS[k].word}</span></li>; })}</ul>
            <p>{row.words}</p>
            <Said row={row} />
            <p className="src">This is no legal advice.</p>
          </div>
          <div className="dock">
            <div className="seg" role="group" aria-label="What you want to do">
              {ACTS.map((a, i) => <button key={a} type="button" aria-pressed={i === act} onClick={() => ask(i)}>{a}</button>)}
            </div>
            <span className="mut note">{!still ? "The moving lights are payments. They know no border" : act === AT_FIRST.act && sel === AT_FIRST.sel ? "The arcs of light are payments. They know no border" : `The picture stands still. It shows Europe and “${ACTS[AT_FIRST.act]}”`}</span>
          </div>
        </Stage>
      </div>
      <p className="sr-only" role="status">{said}</p>
      <div className="wrap">
        <section className="b" aria-labelledby="l-places">
          <div className="sh"><div>
            <h2 className="t" id="l-places">Thirty-one places, <em>five things to do</em></h2>
            <p>This is no legal advice, and rules change. Every row was checked {CHECKED}.{ready ? ` Pick a row and the ${still ? "card shows it" : "globe turns to it"}.` : null}</p>
          </div></div>
          <div className="tw" data-wide="">
            <table className="ltab">
              <thead><tr><th scope="col">Place</th>{ACTS.map((a) => <th key={a} scope="col">{a}</th>)}<th scope="col">In short</th></tr></thead>
              <tbody>
                {PLACES.map((p) => (
                  <tr key={p.id} data-row={p.id} className={p.id === sel ? "on" : undefined} onClick={(e) => fromList(e, p.id)}>
                    <th scope="row"><button type="button" aria-pressed={p.id === sel}>{p.name}</button></th>
                    {ACTS.map((a, i) => { const k = answer(p, i); return <td key={a} title={STATUS[k].word}><Mark of={k} /><span className="sr-only">{STATUS[k].word}</span></td>; })}
                    <td>{p.words}<Said row={p} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="lkey">{(["L", "R", "X", "U"] as const).map((k) => <li key={k}><Mark of={k} /><b>{STATUS[k].word}</b><p>{STATUS[k].means}</p></li>)}</ul>
        </section>
        <section className="b" aria-labelledby="l-doors">
          <div className="sh"><div>
            <h2 className="t" id="l-doors">One shop <em>after another</em></h2>
            <p>When a rule asks an exchange to know where every coin has been, it has two choices with Monero: leave the country, or leave the coin.</p>
          </div></div>
          <ol className="ltl">
            {DOORS.map((d, i) => (
              <li key={d.day + d.who} className={d.ahead ? "nx" : undefined} style={{ "--i": i } as React.CSSProperties}>
                <Day className="num" of={d.day} /><b>{d.who}</b><p>{d.what}</p>
                <p className="src"><Out to={d.url}>{d.by}</Out></p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
