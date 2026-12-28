/**
 * Peers: nine galaxies round one clover, one for each project that the site stands beside, and all nine up close.
 * Three levels: all nine, one galaxy with its pages as planets round it, and one planet. The galaxy is part of the address.
 * Ported from docs/v7-mockups/peers-galaxies.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Link } from "react-router-dom";
import { useUrlState } from "@/routes/useUrlState";
import { Stage, useStage, type Place, type View } from "@/stage";
import { dmy } from "@/stage/draw";
import { stillOf, type Pose } from "@/stage/stills";
import { PLANETS_READ, PROJECTS } from "./facts";
import { useHands, type Hands, type Spot } from "./hands";
import { SKY, type PeerId } from "./sky";

import.meta.glob("./stills/index.ts", { eager: true });

const IDS = SKY.map(([id]) => id);
/** From this width on the words stand in the picture. scene.ts and page.css say the same. */
const WIDE = 1200;

/** Where a place of the scene is on a still: how far from its middle, in parts of its width and of its height. */
function onStill(pose: Pose | undefined, name: string): [number, number] | null {
  const p = pose?.places?.[name], m = pose?.M;
  if (!p || !m) return null;
  const row = (i: number) => m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2] + m[i + 12];
  return [row(0) / row(3) / 2, row(1) / row(3) / -2];
}
/** Where the name of `id` stands on a still. `id^` is its place, over the galaxy (1) or under it (0), and the name keeps clear of the galaxy. */
function named(pose: Pose | undefined, id: string, [x, y, up]: [string, string, string]): Record<string, string> {
  const at = onStill(pose, id), name = onStill(pose, `${id}^`) ?? at;
  return at && name ? { [x]: at[0].toFixed(4), [y]: name[1].toFixed(4), [up]: name[1] < at[1] ? "1" : "0" } : {};
}
const WIDE_AT: [string, string, string] = ["--x", "--y", "--o"], TALL_AT: [string, string, string] = ["--u", "--v", "--w"];
const spot = (id: string) => { const { wide, tall } = stillOf("peers") ?? {}; return { ...named(wide, id, WIDE_AT), ...named(tall, id, TALL_AT) }; };
/** The colour of a galaxy, and where its name stands until the scene runs, on either still. Without scripts it stays there. */
const TAGS = SKY.map(([id, hue]) => ({ "--c": hue, ...spot(id) }) as React.CSSProperties), HUB = spot("hub") as React.CSSProperties;

function Out({ href, children, ...rest }: { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return href.startsWith("/") ? <Link to={href} {...rest}>{children}</Link> : <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}{" ↗"}</a>;
}
/** Whether the focus is nowhere. A press on the picture leaves it on the page's main part, which is as good as nowhere. */
const adrift = () => { const at = document.activeElement; return !at || at === document.body || at.id === "main"; };
const host = (href: string) => new URL(href).host.replace(/^www\./, "");

const Day = ({ on }: { on: string }) => <time dateTime={on}>{dmy(Date.parse(on), true)}</time>;

/** The picture says what it is: a capture is as old as its day, and what somebody drew has none. */
function Picture({ id }: { id: PeerId }) {
  const p = PROJECTS[id].picture;
  return p ? <figure className="cap"><img src={p.src} width={p.w} height={p.h} alt={p.alt} loading="lazy" /><figcaption>{p.is}{p.on && <> <Day on={p.on} /></>}</figcaption></figure> : <div className="cap" />;
}

export default function Peers() {
  // the galaxy is part of the address, so that it can be shared and the way back closes it. A planet has none
  const [picked, setPicked] = useUrlState<PeerId | "">({ key: "p", values: IDS, fallback: "", clearAtFallback: true });
  const [planet, setPlanet] = React.useState({ of: picked, n: -1 });
  const k = IDS.findIndex((id) => id === picked), project = picked && PROJECTS[picked], j = planet.of === picked ? planet.n : -1, one = project ? project.planets[j] : undefined, set = useStage();
  const root = React.useRef<HTMLDivElement>(null), names = React.useRef<(HTMLElement | null)[]>([]), moons = React.useRef<(HTMLElement | null)[]>([]), hub = React.useRef<HTMLSpanElement>(null);
  const lede = React.useRef<HTMLParagraphElement>(null), panel = React.useRef<HTMLElement>(null), opener = React.useRef<HTMLElement | null>(null), stepped = React.useRef(false);
  /** Which name gets the focus back as soon as it can be seen again: until the scene is back out, the names are hidden. */
  const back = React.useRef<HTMLElement | null>(null);
  /** How far to the right and down the words reach in the picture. No name of a planet stands there. */
  const words = React.useRef<[number, number]>([0, 0]);
  const [live, setLive] = React.useState(false);

  const hands = React.useRef<Hands>({ spots: [], moving: false, peer: k, planet: j, fly() {}, out() {}, set });
  Object.assign(hands.current, {
    peer: k, planet: j,
    // a click on a galaxy is a pick, as one on its name, and one on a planet leads to its words, too. Who steps on by the buttons stays on them
    fly(peer: number, n: number, by?: "click") {
      stepped.current = !by;
      if (by && peer === k) panel.current!.focus({ preventScroll: true }); else if (by) opener.current = names.current[peer];
      if (peer !== k) setPicked(IDS[peer] ?? "");
      setPlanet({ of: IDS[peer] ?? "", n });
    },
    out() { if (j >= 0) hands.current.fly(k, -1); else if (k >= 0) setPicked(""); },
  });
  const zoom = useHands(React.useCallback(() => root.current!.closest(".stage")!.querySelector<HTMLElement>(".live")!, []), hands);
  /** The one before or after it, on the level that is open. */
  const step = (by: number) => { const n = project ? project.planets.length : 0; if (j >= 0) hands.current.fly(k, (j + by + n) % n); else hands.current.fly(k < 0 ? (by > 0 ? 0 : 8) : (k + by + 9) % 9, -1); };

  // a pick leads to the words, and closing them leads back to where it was picked. Who goes on from one to the next keeps the focus
  React.useEffect(() => {
    const from = opener.current;
    if (k < 0) {
      if (adrift()) { from?.focus({ preventScroll: document.activeElement !== document.body }); if (from !== document.activeElement) back.current = from; }
      opener.current = null; stepped.current = false;
      return;
    }
    back.current = null;
    const show = () => panel.current!.scrollIntoView({ block: "nearest" });
    let frame = 0;
    if (stepped.current) { opener.current ??= names.current[k]; show(); }
    else if (from) { panel.current!.focus({ preventScroll: true }); show(); }
    else {
      opener.current = names.current[k];
      // D0699-EXEMPT: one look, a frame later: then the site has put a page that is opened anew at its top, and one that is come back to where the reader left it
      frame = requestAnimationFrame(() => { if (!window.scrollY && !document.getElementById("main")!.scrollTop) show(); });
    }
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("[role='dialog']")) hands.current.out(); };
    document.addEventListener("keydown", key);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("keydown", key); };
  }, [k, setPicked]);

  // the scene flies there, and stays dark enough behind the words that stand in it
  React.useEffect(() => {
    set({ peer: k, planet: j, zoom: 0 });
    const box = root.current!, shade = () => {
      const o = box.getBoundingClientRect(), r = (k < 0 ? lede : panel).current?.getBoundingClientRect(), in_ = window.innerWidth >= WIDE && r;
      words.current = in_ && k >= 0 ? [r.left - o.left + 406, r.bottom - o.top + 8] : [0, 0];
      set(in_ ? { l: r.left - o.left - 8, t: r.top - o.top - 8, r: k < 0 ? r.right - o.left : r.left - o.left + 390, b: r.bottom - o.top + 8, soft: k < 0 ? 40 : 100 } : { r: 0 });
    };
    shade();
    void document.fonts?.ready.then(shade);
    const watch = new ResizeObserver(shade);
    watch.observe(box);
    return () => watch.disconnect();
  }, [k, j, set]);

  // without a script a name leads to its card, and a card to its name
  const pick = (id: PeerId) => ({
    "aria-current": id === picked || undefined,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opener.current = e.currentTarget; stepped.current = false;
      setPlanet({ of: id, n: -1 });
      if (id === picked) panel.current!.focus(); else setPicked(id);
    },
  });

  const follow = React.useCallback((v: View, place: Place) => {
    const h = hands.current, spots: Spot[] = [];
    /** Puts a name where the scene has its place, and notes how large the thing is. */
    const hang = (el: HTMLElement | null | undefined, name: string, part: number, peer: number, n: number) => {
      const p = place(name), q = place(`${name}^`) ?? p, at = p && v.project(p), to = q && v.project(q);
      el?.toggleAttribute("data-off", !at || !to || (n >= 0 && to[0] - el.offsetWidth / 2 < words.current[0] && to[1] < words.current[1]));
      if (!at || !to) return;
      const up = to[1] < at[1];
      if (peer >= 0) spots.push({ peer, planet: n, x: at[0], y: at[1], r: Math.abs(to[1] - at[1]) / (n >= 0 ? part : up ? 0.8 : 0.68) });
      if (el) el.style.transform = `translate(clamp(50% + 4px, ${at[0].toFixed(1)}px, 100cqw - 50% - 4px), ${to[1].toFixed(1)}px) translate(-50%, ${up ? "-100%" : "0%"})`;
      if (el && n < 0 && el.dataset.over !== String(up)) { el.dataset.over = String(up); el.style.setProperty("--a", up ? "1" : "0"); }
    };
    hang(hub.current, "hub", 1, -1, -1);
    // `~id`: a galaxy while one is open. It has no name then, but a click still flies there
    IDS.forEach((id, i) => { hang(names.current[i], id, 1, i, -1); hang(null, `~${id}`, 1, i, -1); });
    for (let n = 0; n < 7; n++) hang(moons.current[n], `p${n}`, 1.05, h.peer, n);
    h.spots = spots;
    if (back.current && !back.current.hasAttribute("data-off")) {
      if (adrift()) back.current.focus({ preventScroll: true });
      if (!adrift()) back.current = null;
    }
    if (h.moving !== v.moving) { h.moving = v.moving; setLive(v.moving); }
  }, []);

  return (
    <>
      <Stage id="peers" scene={() => import("./scene")} onFrame={follow} className={project ? "is-near" : undefined}>
        <div className="crumb" />
        <h1 id="page-title" className="t">The projects <em>we stand beside.</em></h1>
        <p className="lede" ref={lede}>Nine galaxies round one clover. Each is its own project, and we vouch for all of them. The small planets are their pages.</p>
        <div className="tags" ref={root} role="group" aria-label="The nine galaxies">
          <span className="hub" ref={hub} style={HUB}><b>XMR.IRISH</b> vouches for all nine</span>
          {IDS.map((id, i) => <a key={id} id={`at-${id}`} href={`#${id}`} ref={(el) => { names.current[i] = el; }} className="htag" data-light={id} style={TAGS[i]} {...pick(id)}><b>{PROJECTS[id].name}</b> <span>{PROJECTS[id].kind}</span></a>)}
          {live && project && project.planets.map(([is], n) => <button key={picked + n} type="button" ref={(el) => { moons.current[n] = el; }} className="ptag" data-off="" data-planet={n} aria-pressed={n === j} style={{ "--c": SKY[k][1] } as React.CSSProperties} onClick={() => hands.current.fly(k, n, "click")}>{is}</button>)}
        </div>
        <div className="say" aria-live={stepped.current ? "polite" : "off"}>
          {project && (
            <section ref={panel} className="hpanel" data-panel={picked} tabIndex={-1} aria-labelledby="light" aria-describedby="light-is" style={{ "--c": SKY[k][1] } as React.CSSProperties}>
              <span className="m">{one ? project.name : project.kind}</span><h2 id="light">{one ? one[0] : project.name}</h2>
              <p id="light-is">{one ? one[1] : project.text}</p>
              <p className="shape">{one ? project.unit ?? `A page of ${host(project.links[0][1])}.` : project.shape}</p>
              <div className="pl">
                {one ? <Out className="btn" href={one[2]}>{one[2].startsWith("/") ? "See it on this site" : `Open ${host(one[2])}`}</Out> : project.links[0] ? <Out className="btn" href={project.links[0][1]}>Visit {project.links[0][0]}</Out> : <span className="chip">No site yet</span>}
                <button type="button" className="btn" onClick={() => hands.current.out()}>{one ? `Back to ${project.name}` : "All nine"}</button>
              </div>
            </section>
          )}
        </div>
        <div className="dock">
          <a className="btn" href="#nine">See all nine ↓</a>
          <span className="low">{live ? "Click a galaxy to fly there. Pinch or + and − to zoom, drag to turn." : "Pick a galaxy to read about it."}</span>
          <span className="hands">
            <button type="button" className="btn" aria-label={j >= 0 ? "The planet before it" : "The galaxy before it"} onClick={() => step(-1)}>‹</button>
            <button type="button" className="btn" aria-label={j >= 0 ? "The next planet" : "The next galaxy"} onClick={() => step(1)}>›</button>
            {live && <><button type="button" className="btn" aria-label="Farther" onClick={() => zoom(0.32)}>−</button><button type="button" className="btn" aria-label="Nearer" onClick={() => zoom(-0.32)}>+</button></>}
          </span>
        </div>
      </Stage>
      <div className="wrap">
        <section className="b" id="nine">
          <div className="sh">
            <div><h2 className="t">All nine, <em>up close</em></h2><p>What each one does, in our words. The pictures are copies, so nothing here loads from their sites.</p></div>
            <span className="src">A day beside a link: when we read it there</span>
          </div>
          <ul className="peers9">
            {SKY.map(([id, hue]) => {
              const { name, kind, head, text, links, planets } = PROJECTS[id];
              return (
                <li key={id} id={id} data-peer={id} className={id === picked ? "on" : undefined} style={{ "--c": hue } as React.CSSProperties}>
                  <Picture id={id} />
                  <span className="m">{kind}</span><h3>{name}</h3><b>{head}</b><p>{text}</p>
                  {planets.length > 0 && <p className="pages">{planets.map(([is, , href], n) => <Out key={n} href={href}>{is}<span className="sr-only">, {name}</span></Out>)}<span className="src">read <Day on={PLANETS_READ} /></span></p>}
                  <p className="src">
                    {links.length ? links.map(([says, href, read], i) => (
                      <React.Fragment key={href}>
                        {i > 0 && " · "}
                        <span data-fact={read && id}><Out href={href}>{says}</Out>{read && <>, <Day on={read} /></>}</span>
                      </React.Fragment>
                    )) : "no site yet"}
                  </p>
                  <a className="btn" href={`#at-${id}`} {...pick(id)}>Show this galaxy<span className="sr-only">: {name}</span> ↑</a>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
