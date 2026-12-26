/**
 * The walk along the wall: a card for each step, the buttons that lead to them without the wheel, and
 * the labels that follow the picture. A step's card stands beside its day when the picture has come to it.
 */
import * as React from "react";
import { prefersReducedMotion } from "@/design/deviceTier";
import type { Place, V3, View } from "@/stage";
import { short } from "../../markets/price/say";
import { onStill, placeOn } from "../../markets/price/still";
import { STEPS } from "./facts";
import type { Now } from "./live";
import type { Frames } from "../page";

/** Of the way through the stage: where the picture stands at a step, and where its card hangs on a wide window. */
const AT: [stop: number, card: number][] = [[0.178, 0.212], [0.303, 0.321], [0.425, 0.428], [0.545, 0.533], [0.7, 0.669], [0.815, 0.769], [0.94, 0.836], [1, 0.91]];
/** At the marks m0 to m7 of the scene, as the still has them, and which of them a still lights at each step. */
const PRICES = ["$0.22", "$542", "$33", "$456", "$104", "$798", "$241", "$105"], LIT = ["0", "1", "2", "3", "7", "5", "6", "0246"];
/** On the ground: the others lie between the first year and the twelfth, and behind it. */
const year = (a: V3 | null | undefined, b: V3 | null | undefined, y: number): V3 | null => (a && b ? [a[0] + ((b[0] - a[0]) * (y - 2015)) / 11, a[1], a[2]] : null);
const find = (s: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(".p-thesis " + s)];

/** `fed`: the picture has the feed's year in it, so the labels may say it too. */
export function Walk({ now, frames, fed, setFed }: { now: Now; frames: Frames; fed: boolean; setFed: (fed: boolean) => void }) {
  const [step, setStep] = React.useState(-1), [said, say] = React.useState("");

  React.useEffect(() => {
    const [walk, stage] = [".walk", ".stage"].map((s) => find(s)[0]);
    /** The title goes when the first card comes and the camera with it. Once the stage is out of sight it is back, for who returns to the top. */
    const title = (a: number) => { for (const el of find(".intro")) el.style.opacity = `${stage.getBoundingClientRect().bottom < 80 ? 1 : Math.max(0, Math.min(1, a))}`; };
    const draw = (v: View, place: Place) => {
      const gone = (stage.getBoundingClientRect().top - walk.getBoundingClientRect().top) / 7 / v.h, at = AT.filter(([stop]) => gone > stop - 0.05).length - 1;
      const [day, price, near] = place("read") ?? [0, 0, 0], a = place("y0"), b = place("y1");
      title(Math.min(1 - (gone - 0.045) / 0.02, 1 - near * 3));
      setStep(at);
      setFed(!!place("live"));
      // on a phone the last card covers what it speaks of
      const lit = v.moving || (at === 7 && v.w <= 900) ? "" : LIT[at] ?? "";
      for (const el of find("[data-at]")) {
        const m = el.dataset.at!, p = +m ? year(a, b, +m) : place(m), s = p && v.project(p), head = m === "head";
        const mark = m[0] === "m", on = mark && lit.includes(m[1]), out = !s || (head ? near < 0.6 : mark && near > 0.33) || (on && (s[0] < 16 || s[0] > v.w - 16));
        el.hidden = out;
        el.style.left = el.style.top = "0";
        if (mark) el.style.opacity = `${1 - near * 3}`;
        if (!out) el.style.translate = `${Math.min(s[0], head ? v.w - el.offsetWidth - 42 : 1e4).toFixed(1)}px ${s[1].toFixed(1)}px`;
        el.toggleAttribute("data-on", on);
      }
      const [head] = find(".thead");
      head.children[0].textContent = "$" + price.toFixed(price < 100 ? 2 : 0);
      head.children[1].textContent = new Date(day).toUTCString().slice(5, 16).replace(/^0/, "");
    };
    // the stage says each picture, but over a still only the page knows that the reader has scrolled
    const again = () => { if (frames.last && !frames.last[0].moving) draw(...frames.last); else if (stage.getBoundingClientRect().bottom < 80) title(1); };
    frames.draw = draw;
    if (frames.last) draw(...frames.last);
    addEventListener("scroll", again, { capture: true, passive: true });
    return () => { frames.draw = undefined; removeEventListener("scroll", again, true); };
  }, [frames, setFed]);

  const steps = STEPS.map((s, i) => ({ ...s, ...now.steps[i], at: { "--stop": AT[i][0], "--card": AT[i][1] } as React.CSSProperties }));
  return (
    <div className="path">
      <div className="tags" aria-hidden="true">
        {Array.from({ length: (fed ? now.year : 2026) - 2014 }, (_, i) => 2015 + i).map((y) => <span key={y} className="ytag" data-at={y} style={onStill("thesis", year(placeOn("thesis", "y0"), placeOn("thesis", "y1"), y))}>{y}</span>)}
        {PRICES.map((p, i) => <span key={i} className="mtag" data-at={"m" + i} style={onStill("thesis", "m" + i)}>{fed && i === 6 ? short(now.low[1]) : p}</span>)}
        <div className="thead" data-at="head" hidden><b /><span /></div>
      </div>
      <nav className="seg" aria-label="Steps along the wall">
        {steps.map((s, i) => (
          <a
            key={s.go} href={"#step-" + s.go} aria-current={i === step ? "step" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              // to the very edge, which scrollIntoView() would keep free for the site's notice that a feed is down. On a phone the window scrolls
              const main = find(".stop")[i].closest("main")!, [box, edge] = innerWidth > 768 ? [main, main.getBoundingClientRect().top] : [window, 0];
              box.scrollBy({ top: find(".stop")[i].getBoundingClientRect().top - edge, behavior: prefersReducedMotion() ? "auto" : "smooth" });
              say(`${s.when}. ${s.title.join(" ")}. ${s.text}`);
            }}
          >{s.go}</a>
        ))}
      </nav>
      {steps.map((s, i) => (
        <article key={s.go} className="chp" style={s.at} data-fact={s.go} data-on={i === step ? "" : undefined}>
          <i className="stop" id={"step-" + s.go} />
          {s.iso ? <time className="m" dateTime={s.iso}>{s.when}</time> : <span className="m">{s.when}</span>}
          <h2 className="t">{s.title[0]} <em>{s.title[1]}</em></h2>
          <p>{s.text}</p>
          <span className="src">{s.src.map(([who, href]) => <a key={who} href={href} target="_blank" rel="noopener noreferrer">{who} ↗</a>)}</span>
        </article>
      ))}
      <p className="sr-only" role="status">{said}</p>
    </div>
  );
}
