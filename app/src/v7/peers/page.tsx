/**
 * Peers: a harbour with nine lights, one for each project that the site stands beside, and all nine up close.
 * Ported from #peers in docs/v7-mockups/pages/src/operate.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { Link } from "react-router-dom";
import { useUrlState } from "@/routes/useUrlState";
import { Stage, useStage, type Place, type View } from "@/stage";
import { dmy } from "@/stage/draw";
import { stillOf, type Pose } from "@/stage/stills";
import { PROJECTS } from "./facts";
import { LIGHTS, type PeerId } from "./lights";

import.meta.glob("./stills/index.ts", { eager: true });

const IDS = LIGHTS.map(([id]) => id);

/** Where a light stands on a still: how far from its middle, in parts of its width and of its height. */
function onStill(pose: Pose | undefined, id: PeerId): [string, string] | [] {
  const p = pose?.places?.[id], m = pose?.M;
  if (!p || !m) return [];
  const row = (i: number) => m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2] + m[i + 12];
  return [(row(0) / row(3) / 2).toFixed(4), (row(1) / row(3) / -2).toFixed(4)];
}

/** The colour of a light, and where its name stands until the scene runs, on either still. Without scripts it stays there. */
const TAGS = LIGHTS.map(([id, , , , hue]) => {
  const { wide, tall } = stillOf("peers") ?? {}, [x, y] = onStill(wide, id), [u, v] = onStill(tall, id);
  return { "--c": hue, "--x": x, "--y": y, "--u": u, "--v": v } as React.CSSProperties;
});

function Out({ href, children, ...rest }: { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}{"\u00A0↗"}</a>;
}

const Day = ({ on }: { on: string }) => <time dateTime={on}>{dmy(Date.parse(on), true)}</time>;

/** The picture says what it is: a capture is as old as its day, and what somebody drew has none. */
function Picture({ id, lazy }: { id: PeerId; lazy?: boolean }) {
  const p = PROJECTS[id].picture;
  return p ? <figure className="cap"><img src={p.src} width={p.w} height={p.h} alt={p.alt} loading={lazy ? "lazy" : undefined} /><figcaption>{p.is}{p.on && <> <Day on={p.on} /></>}</figcaption></figure> : null;
}

export default function Peers() {
  // the pick is part of the address, so that it can be shared and the way back closes it
  const [picked, setPicked] = useUrlState<PeerId | "">({ key: "p", values: IDS, fallback: "", clearAtFallback: true });
  const k = IDS.findIndex((id) => id === picked), project = picked && PROJECTS[picked], set = useStage();
  const tags = React.useRef<(HTMLAnchorElement | null)[]>([]), panel = React.useRef<HTMLElement>(null), opener = React.useRef<HTMLElement | null>(null);

  // a pick leads to the panel, and closing it leads back to where the light was picked
  React.useEffect(() => {
    set({ light: k });
    const from = opener.current;
    if (k < 0) {
      if (document.activeElement === document.body) from?.focus();
      opener.current = null;
      return;
    }
    const show = () => panel.current!.scrollIntoView({ block: "nearest" });
    let frame = 0;
    if (from) { panel.current!.focus({ preventScroll: true }); show(); }
    else {
      opener.current = tags.current[k];
      // D0699-EXEMPT: one look, a frame later: then the site has put a page that is opened anew at its top, and one that is come back to where the reader left it
      frame = requestAnimationFrame(() => { if (!window.scrollY && !document.getElementById("main")!.scrollTop) show(); });
    }
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("[role='dialog']")) setPicked(""); };
    document.addEventListener("keydown", key);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("keydown", key); };
  }, [k, set, setPicked]);

  // without a script a name leads to its card, and a card to its name
  const pick = (id: PeerId) => ({
    "aria-current": id === picked || undefined,
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opener.current = e.currentTarget;
      if (id === picked) panel.current!.focus(); else setPicked(id);
    },
  });

  const follow = React.useCallback((v: View, place: Place) => {
    // on a narrow screen the names stand in rows under the picture
    if (window.innerWidth <= 900) return;
    IDS.forEach((id, i) => {
      const p = place(id), at = p && v.project(p), el = tags.current[i];
      if (at && el) el.style.transform = `translate(min(${at[0].toFixed(1)}px, 100cqw - var(--room)), ${at[1].toFixed(1)}px)`;
    });
  }, []);

  return (
    <>
      <Stage id="peers" scene={() => import("./scene")} onFrame={follow}>
        <div className="crumb" />
        <h1 id="page-title" className="t">The projects <em>we stand beside.</em></h1>
        <p className="lede">Nine lights round one harbour. Each is its own project, and we vouch for all of them.</p>
        <div className="tags" role="group" aria-label="The nine lights">
          {IDS.map((id, i) => <a key={id} id={`at-${id}`} href={`#${id}`} ref={(el) => { tags.current[i] = el; }} className="htag" data-light={id} style={TAGS[i]} {...pick(id)}><b>{PROJECTS[id].name}</b> <span>{PROJECTS[id].kind}</span></a>)}
        </div>
        {project && (
          <section ref={panel} className="hpanel" data-panel={picked} tabIndex={-1} aria-labelledby="light" aria-describedby="light-is" style={{ "--c": LIGHTS[k][4] } as React.CSSProperties}>
            <Picture key={picked} id={picked} />
            <div>
              <span className="m">{project.kind}</span><b id="light">{project.name}</b><p id="light-is">{project.text}</p>
              <div className="pl">
                {project.links[0] ? <Out className="btn" href={project.links[0][1]}>Visit {project.links[0][0]}</Out> : <span className="chip">No site yet</span>}
                <button type="button" className="btn" onClick={() => setPicked("")}>Close</button>
              </div>
            </div>
          </section>
        )}
        <div className="dock"><a className="btn" href="#nine">See all nine ↓</a><span className="low">Pick a light to read about it.</span></div>
      </Stage>
      <div className="wrap">
        <section className="b" id="nine">
          <div className="sh">
            <div><h2 className="t">All nine, <em>up close</em></h2><p>What each one does, in our words. The pictures are copies, so nothing here loads from their sites.</p></div>
            <span className="src">A day beside a link: when we read it there</span>
          </div>
          <ul className="peers9">
            {LIGHTS.map(([id, , , , hue]) => {
              const { name, kind, head, text, links, picture } = PROJECTS[id];
              return (
                <li key={id} id={id} data-peer={id} className={id === picked ? "on" : undefined} style={{ "--c": hue } as React.CSSProperties}>
                  {picture ? <Picture id={id} lazy /> : <div className="cap" />}
                  <span className="m">{kind}</span><h3>{name}</h3><b>{head}</b><p>{text}</p>
                  <p className="src">
                    {links.length ? links.map(([says, href, read], i) => (
                      <React.Fragment key={href}>
                        {i > 0 && " · "}
                        <span data-fact={read && id}>{href.startsWith("/") ? <Link to={href}>{says}</Link> : <Out href={href}>{says}</Out>}{read && <>, <Day on={read} /></>}</span>
                      </React.Fragment>
                    )) : "no site yet"}
                  </p>
                  <a className="btn" href={`#at-${id}`} {...pick(id)}>Show this light<span className="sr-only">: {name}</span> ↑</a>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
