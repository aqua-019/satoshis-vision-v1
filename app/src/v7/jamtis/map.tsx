/** The address letter by letter: its beginning big, as a wallet shows it, and all of it part by part. Any letter behind the checksum can be changed. */
import * as React from "react";
import { useElementActive } from "@/design/usePageActive";
import { useReducedMotion } from "@/design/useReducedMotion";
import { capital, type Part } from "../protocols/lib/today";
import { LETTERS, spoken, start, turning, type At, type Lock } from "./lock";
import type { Play } from "./play";
import { characters } from "./words";

/** The nearest letter in the row above or below. */
function across(all: readonly HTMLElement[], now: HTMLElement, way: 1 | -1): HTMLElement {
  const r = now.getBoundingClientRect();
  const far = (e: HTMLElement) => { const q = e.getBoundingClientRect(), dy = (q.top - r.top) * way; return dy > 2 ? dy * 1e3 + Math.abs(q.left - r.left) : Infinity; };
  return all.reduce((a, b) => (far(b) < far(a) ? b : a), now);
}

/** While things move, the letters of the checksum run as the rings of the picture turn, and stop with them. */
function useRunning(box: React.RefObject<HTMLElement>, l: Lock, at: At | undefined): void {
  const was = React.useRef(at), near = useElementActive(box, "200px 0px"), calm = useReducedMotion();
  React.useLayoutEffect(() => {
    const from = was.current;
    was.current = at;
    if (!at || !from) return;
    const cells = Array.from({ length: l.to - l.from }, (_, k) => [...box.current!.querySelectorAll<HTMLElement>(`[data-c="${l.from + k}"]`)]), t0 = performance.now();
    const write = (u: number) => cells.reduce((busy, both, k) => {
      const i = l.from + k, e = turning(i, u), runs = e > 0 && e < 1, ch = e === 1 ? at.letters[i] : runs ? LETTERS[Math.floor((u * 23 + i * 7.3) % LETTERS.length)] : from.letters[i];
      for (const c of both) { if (c.textContent !== ch) c.textContent = ch; c.classList.toggle("runs", runs); }
      return busy || e < 1;
    }, false);
    let id = 0;
    const draw = (now: number) => { if (write((now - t0) / 1000)) id = requestAnimationFrame(draw); };
    // where nobody sees them run they are at their end at once: a change before this one may have left them on their way
    if (calm || !near || at.n !== from.n + 1) write(99); else draw(t0);
    return () => cancelAnimationFrame(id);
  }, [at]);
}

export function AddressMap({ parts, lock: l, play }: { parts: readonly Part[]; lock: Lock; play?: Play }) {
  const box = React.useRef<HTMLDivElement>(null), at = play?.at ?? start(l), [here, setHere] = React.useState(l.to);
  useRunning(box, l, play?.at);
  const spans = parts.map((p, k) => ({ ...p, from: parts.slice(0, k).reduce((n, q) => n + q.length, 0) }));
  const move = (e: React.KeyboardEvent) => {
    const now = document.activeElement as HTMLElement, all = [...box.current!.querySelectorAll<HTMLElement>("button")], i = all.indexOf(now);
    if (i < 0) return;
    const to = { ArrowRight: () => all[i + 1], ArrowLeft: () => all[i - 1], ArrowDown: () => across(all, now, 1), ArrowUp: () => across(all, now, -1), Home: () => all[0], End: () => all[all.length - 1] }[e.key];
    if (!to) return;
    e.preventDefault();
    to()?.focus();
  };
  const pick = (e: React.SyntheticEvent) => { const b = (e.target as Element).closest<HTMLElement>("button"); return b ? +b.dataset.c! : -1; };
  const kind = (i: number) => (i < l.from ? "c0" : i < l.to ? "c1" : "c2");
  return (
    <div className="card jbox" ref={box}>
      <div className="jbig" aria-hidden="true">
        {Array.from({ length: Math.ceil(l.shown / 5) }, (_, g) => <span key={g}>{at.letters.slice(g * 5, Math.min(g * 5 + 5, l.shown)).map((ch, k) => <b key={k} data-c={g * 5 + k} className={kind(g * 5 + k)}>{ch}</b>)}</span>)}
      </div>
      <div role="group" aria-label="The address, letter by letter. The arrow keys go from one letter to the next." onKeyDown={move}
        onClick={(e) => { const i = pick(e); if (i >= 0) play?.turn(i); }} onFocus={(e) => { const i = pick(e); if (i >= 0) setHere(i); }}>
        {spans.map((p, k) => (
          <div key={p.from} className={`jm c${k % 6}`}>
            <div><b>{capital(p.name)}</b><small>{characters(p.length)}</small></div>
            <div className="chs">{Array.from({ length: p.length }, (_, j) => {
              const i = p.from + j, gap = j && i % 5 === 0 ? " gap" : "", hot = play && i === at.hot ? " hot" : "";
              return i < l.to || !play
                ? <span key={i} data-c={i} className={`ch${gap}`}>{at.letters[i]}</span>
                : <button key={i} type="button" data-c={i} className={`ch${gap}${hot}`} tabIndex={i === here ? 0 : -1} aria-label={`Character ${i + 1}, ${spoken(at.letters[i])}`}>{at.letters[i]}</button>;
            })}</div>
            <p>{p.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
