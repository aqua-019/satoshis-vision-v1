/**
 * Journey: ten standing stones by lantern light, a gate and the morning. Ported from #journey in
 * docs/v7-mockups/pages/src/learn.
 *
 * The stage stays while the words go by. They are not in it but beside it, each at the place of the way
 * where its stone stands, and so the static page reads from the first stone to the morning. The title and
 * the last word are held by boxes that reach over the first and the last bit of the way. Scripts only
 * fade them, as the mockup does.
 */
import "../frame.css";
import "./page.css";
import * as React from "react";
import { readReducedMotion } from "@/design/useReducedMotion";
import { Stage } from "@/stage";
import { R } from "../../../scripts/routes.mjs";
import { folders } from "../folders";
import { ADDRESS } from "../ids";
import { useStanding } from "../standing";
import { startOf, useToday } from "../timeline/shared/when";
import { STONES, WALLETS } from "./facts";
import letters from "./img/quotes.webp";
import machines from "./img/simulators.webp";
import river from "./img/timeline.webp";

import.meta.glob("./stills/index.ts", { eager: true });

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

const NEXT = [
  { at: ADDRESS.timeline, name: "The river", line: "Every event since 2008", hue: "#7FD9FF", img: river },
  { at: ADDRESS.quotes, name: "The letters", line: "What Satoshi wrote", hue: "#FFD59A", img: letters },
  { at: "simulators" in folders ? ADDRESS.simulators : R.LEARN_SIM, name: "The machines", line: "Try it with your own hands", hue: "#B7D7FF", img: machines },
];

/** One link that leads to a source, or to a page of this site. */
function To({ href, children }: { href: string; children: React.ReactNode }) {
  if (href.startsWith("/")) return <a href={href}>{children}</a>;
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}<span aria-hidden="true"> ↗</span></a>;
}

/** What a page's own scroller shows of it: `main` on a wide screen, the window on a phone. */
function scroller(el: Element): Element {
  const main = el.closest("main");
  return main && getComputedStyle(main).overflowY !== "visible" ? main : document.scrollingElement!;
}

/**
 * The title goes when you set out, and the last word comes with the morning. An arrow key leads to the
 * next stone or to the one before, and the focus goes along, so that it is read out and Tab goes on from
 * there. Escape leaves the path at any stone. Nothing else is held: every other key, the wheel and a
 * finger scroll as on any page.
 */
function useWalk(walk: React.RefObject<HTMLDivElement>, turn: React.RefObject<HTMLHeadingElement>): void {
  useIsoLayoutEffect(() => {
    const box = walk.current!, run = box.querySelector(".run")!, stage = run.firstElementChild!;
    const title = box.querySelector<HTMLElement>(".first > div")!, last = box.querySelector<HTMLElement>(".outro")!;
    const stones = [...box.querySelectorAll<HTMLElement>("article")];

    /** Faded out, it is cut away, and not only clear: so it is still there for who has it read out. */
    const show = (el: HTMLElement, by: number) => { el.style.opacity = by > 0 ? String(by) : ""; el.style.clipPath = by > 0 ? "" : "inset(50%)"; };
    const fade = () => {
      const a = run.getBoundingClientRect(), b = stage.getBoundingClientRect(), P = (b.top - a.top) / Math.max(1, a.height - b.height);
      const f = Math.min(1, Math.max(0, (P - 0.972) / 0.023));
      show(title, Math.min(1, 1 - P * 22));
      show(last, f * f * (3 - 2 * f));
    };

    let goal = 0, pressed = -1e9;
    const key = (e: KeyboardEvent) => {
      const way = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Escape: 0 }[e.key], at = e.target as Element;
      if (way === undefined || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (at !== document.body && !box.closest("main")!.contains(at)) return;
      const view = scroller(box), top = (view === document.scrollingElement ? 0 : view.getBoundingClientRect().top) + parseFloat(getComputedStyle(stage).top);
      const a = run.getBoundingClientRect(), high = stage.clientHeight;
      if (a.top - top > high / 2 || a.bottom - top < high * 0.9) return;

      /** How far the page has to scroll to each stop: the start, the ten stones, the morning. */
      const far = [a.top, ...stones.map((s) => s.getBoundingClientRect().top - parseFloat(getComputedStyle(s).scrollMarginTop)), a.bottom - high].map((y) => y - top);
      const now = performance.now(), walking = now - pressed < 800;
      const to = !way ? 0 : walking ? goal + way : way > 0 ? Math.max(1, far.filter((y) => y <= 4).length) : far.filter((y) => y < -4).length - 1;
      if (way && !(to in far)) return;
      e.preventDefault();
      if (way && e.repeat && now - pressed < 450) return;
      goal = to; pressed = way ? now : -1e9;
      const el = way ? [title.querySelector("h1")!, ...stones, last][to] : turn.current!;
      el.focus({ preventScroll: true });
      const behavior = readReducedMotion() ? "instant" : "smooth";
      if (way) view.scrollBy({ top: far[to], behavior });
      else el.closest("section")!.scrollIntoView({ block: "start", behavior });
    };

    fade();
    document.addEventListener("scroll", fade, { capture: true, passive: true });
    window.addEventListener("resize", fade);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("scroll", fade, true);
      window.removeEventListener("resize", fade);
      document.removeEventListener("keydown", key);
    };
  }, []);
}

export default function Journey() {
  const walk = React.useRef<HTMLDivElement>(null), turn = React.useRef<HTMLHeadingElement>(null);
  const fork = useStanding("fork"), today = useToday(), start = startOf(fork);
  const begun = !!fork?.set && !!fork.date && today !== null && Date.parse(fork.date) <= today;
  useWalk(walk, turn);
  return (
    <>
      <div className="walk" ref={walk}>
        <a className="btn skip" href="#turn">Leave the path</a>
        <Stage id="journey" scene={() => import("./scene")} screens={11}>
          <div className="dock"><span className="sp" /><span className="chip keys" aria-hidden="true">Esc leaves the path</span></div>
        </Stage>
        <div className="first">
          <div>
            <div className="crumb" />
            <h1 id="page-title" className="t" tabIndex={-1}>Take the lantern. <em>Ten stones.</em></h1>
            <p className="lede">From a paper that nobody noticed to a coin that refuses to know who you are. It takes about five minutes on foot.</p>
            <p className="sr-only">The arrow keys lead from stone to stone, and Escape leaves the path.</p>
            <span className="chip on">Scroll to walk <span aria-hidden="true">↓</span></span>
          </div>
        </div>
        {STONES.map((s, i) => (
          <article key={i} id={`stone-${i + 1}`} tabIndex={-1} aria-labelledby={`stone-${i + 1}-when stone-${i + 1}-name`} aria-describedby={`stone-${i + 1}-text`} style={{ "--k": i } as React.CSSProperties}>
            <span className="m" id={`stone-${i + 1}-when`}>{i === 9 && begun ? start : s.when}</span>
            <h2 className="t" id={`stone-${i + 1}-name`}>{s.title[0]}<em>{s.title[1]}</em></h2>
            <p id={`stone-${i + 1}-text`}>{s.text}{i === 9 && <> Its start: <span data-start="">{start}</span>.</>}</p>
            <p className="src">
              {s.facts.map((f) => <To key={f.name} href={f.href}>{f.name}</To>)}
              {s.today && <To href={s.today[1]}>{s.today[0]}</To>}
            </p>
          </article>
        ))}
        <div className="last"><h2 className="t outro" tabIndex={-1}>Morning.</h2></div>
      </div>
      <div className="wrap">
        <section className="b turn" id="turn">
          <div>
            <h2 className="t" tabIndex={-1} ref={turn}>Behind the gate <em>it is your turn</em></h2>
            <p className="mut">Three small steps. None of them asks for your name.</p>
          </div>
          <ol>
            <li>
              <b>Get a wallet</b>
              <p>Feather or the official Monero GUI on a computer, Cake Wallet or Monerujo on a phone. Write its secret words on paper and tell nobody.</p>
              <p className="src"><To href={WALLETS.href}>{WALLETS.name}</To></p>
            </li>
            <li>
              <b>Get a little</b>
              <p>Earn some, swap some, or buy from a person. The Markets page lists the ways.</p>
              <p className="src"><To href={R.LIVE_MARKETS}>Markets</To></p>
            </li>
            <li>
              <b>Ask your own node</b>
              <p>Then nobody sees what you look up. The first sync can take several days, and it runs by itself.</p>
              <p className="src"><To href={R.OPERATE_NODE}>Run a node</To></p>
            </li>
          </ol>
        </section>
        <section className="b">
          <ul className="next">
            {NEXT.map((n) => (
              <li key={n.name}>
                <a href={n.at} style={{ "--c": n.hue } as React.CSSProperties}>
                  <img src={n.img} width={640} height={620} alt="" loading="lazy" />
                  <span><b>{n.name}</b><span>{n.line}</span></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
