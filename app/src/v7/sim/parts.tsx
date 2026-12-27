/**
 * What the simulators share beside their frame: the controls of the dock, the parts below the stage, and
 * the drawings made of grains. Ported from docs/v7-mockups/pages/src/sims/05-frame.js.
 */
import * as React from "react";
import { dotg, lin, txt, useDrawing, type Draw } from "@/stage/draw";
import { rng } from "./random";

/** 12,345. By hand, because the first toLocaleString() holds a phone for 80 ms while the page comes to life. */
export const nf = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");

/* ── the dock ── */

export function Btn({ pri, ...rest }: { pri?: boolean } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className">) {
  return <button type="button" {...rest} className={pri ? "btn pri" : "btn"} />;
}

/** One of a few. `at` is the number of the one that holds, from 0. */
export function Choice({ label, list, at, pick }: { label: string; list: readonly string[]; at: number; pick: (at: number) => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {list.map((t, i) => <button key={t} type="button" aria-pressed={i === at} onClick={() => pick(i)}>{t}</button>)}
    </div>
  );
}

/** `says` is the value in words: it stands beside the slider, and it is what is read out. */
export function Slider({ label, min, max, step = 1, at, says, move }: { label: string; min: number; max: number; step?: number; at: number; says: string; move: (at: number) => void }) {
  return (
    <label className="sld">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={at} aria-valuetext={says} onChange={(e) => move(+e.target.value)} />
      <b className="num" aria-hidden="true">{says}</b>
    </label>
  );
}

/* ── the parts below ── */

export function Part({ title, text, side, children }: { title: React.ReactNode; text?: React.ReactNode; side?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="b">
      <div className="sh"><div><h2 className="t">{title}</h2>{text ? <p>{text}</p> : null}</div>{side}</div>
      {children}
    </section>
  );
}

/** Beside the title of a part whose figures come out of this browser. Without a script page.css adds where they come from then. */
export const WorkedOut = () => <span className="chip model here">Worked out in your browser</span>;

/** The link of a fixed fact. Every export of a facts.ts is one: where it stands, its day or at least its year, and what it says. */
export function Source({ of, children }: { of: { href: string; day: string }; children: React.ReactNode }) {
  return <span className="src"><a href={of.href}>{children} ↗</a></span>;
}

/* ── drawings ── */

type C = Parameters<Draw>[0];
type Css = Parameters<Draw>[3];
/** The ink of the theme. */
export const inkOf = (css: Css, alpha: number): string => `rgba(${css("--ink")}, ${alpha})`;

/** Words along an axis. One that would touch the one before it is left out. */
export function axis(c: C, y: number, color: string, words: readonly (readonly [says: string, x: number, al?: CanvasTextAlign])[]): void {
  const font = '500 12.5px "JetBrains Mono"';
  let end = -Infinity;
  for (const [says, x, al = "center"] of words) {
    c.font = font;
    const w = c.measureText(says).width, from = al === "left" ? x : al === "right" ? x - w : x - w / 2;
    if (!says || from < end + 8) continue;
    txt(c, says, x, y, color, al, font);
    end = from + w;
  }
}

/** A grain for each, and the true ones light up. `label` says in words how many they are. */
export function Thousand({ on, label, color = "#FF9A4A", row = 50 }: { on: readonly boolean[]; label: string; color?: string; row?: number }) {
  const box = useDrawing([on.map(Number).join(""), color, row], (c, W) => {
    const g = W / row, lots = on.filter(Boolean).length > on.length * 0.4;
    on.forEach((v, i) => {
      const x = ((i % row) + 0.5) * g, y = (Math.floor(i / row) + 0.5) * g;
      if (!v) return dotg(c, x, y, g * 0.2, "#8F86A8", 0.42);
      const R = g * 0.95, q = c.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, color + (lots ? "3a" : "aa")); q.addColorStop(1, color + "00");
      c.globalAlpha = 1; c.fillStyle = q; c.fillRect(x - R, y - R, 2 * R, 2 * R);
      dotg(c, x, y, g * 0.3, color, 1);
    });
  });
  return <div ref={box} className="cv" role="img" aria-label={label} style={{ aspectRatio: `${row} / ${Math.ceil(on.length / row)}` }} />;
}

/** A histogram out of grains: `counts` for each column, and its name below it, "" for none. */
export function Grains({ counts, names, label, height = 300, color, top, mark }: {
  counts: readonly number[]; names: readonly string[]; label: string; height?: number;
  /** Of the grains, and of the topmost ones. */
  color: string; top: string;
  /** A line at the middle of a column, and what it says. */
  mark?: readonly [column: number, says: string];
}) {
  const box = useDrawing([counts, names, color, top, mark], (c, W, H, css) => {
    const base = H - 40, r = rng(8), n = counts.length, cw = W / n, most = Math.max(...counts);
    let per = Math.max(1, Math.floor(cw / 9.2)), g = cw / per;
    while ((most / per) * g > base - 24 && per < 40) { per++; g = cw / per; }
    counts.forEach((k, i) => {
      for (let j = 0; j < k; j++) dotg(c, i * cw + ((j % per) + 0.5) * g + (r() - 0.5) * 0.9, base - 4 - (Math.floor(j / per) + 0.5) * g, Math.min(3.3, g * 0.4), j >= k - per ? top : color, 0.45 + 0.45 * r());
    });
    lin(c, 0, base, W, base, inkOf(css, 0.18));
    axis(c, base + 22, inkOf(css, 0.66), names.map((t, i) => [t, (i + 0.5) * cw, i === 0 ? "left" : i === n - 1 ? "right" : "center"]));
    if (mark) {
      const x = (mark[0] + 0.5) * cw;
      lin(c, x, 14, x, base, "rgba(255,154,74,.8)", [3, 4]);
      txt(c, mark[1], x + 9, 24, "#FFB27A");
    }
  });
  return <div ref={box} className="cv" role="img" aria-label={label} style={{ height }} />;
}
