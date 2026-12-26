/**
 * The flat drawings of this page, ported from docs/v7-mockups/pages/src/live/20-net-page.js. There each
 * was drawn at one size and shrunk; here it is drawn at the size it has, so that its letters stay as
 * large as they are. `k` is how much smaller than in the mockup the box is.
 *
 * A drawing without data stays empty, and its box keeps the room and says why.
 */
import * as React from "react";
import { cssColor } from "@/design/canvasColor";
import { dmy, dotg, glowline, hm, lin, txt, useDrawing } from "@/stage/draw";
import { rng, sm } from "@/stage/geo";
import type { Blk, Point } from "./day";
import { FACTS, TARGET_S } from "./facts";
import { DASH, limit, si } from "./words";

const FAINT = (css: (n: string) => string) => css("--line2");
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

/** The box of a drawing: its name says in words what it shows, and what stands in it is read there. */
function Box({ of, className, label, none, children }: { of: React.RefObject<HTMLDivElement>; className: string; label: string; none: string | null; children?: React.ReactNode }) {
  return (
    <div ref={of} className={"cv " + className} role="img" aria-label={none ? `${label.replace(/\.$/, "")}: ${none}` : label}>
      {children}
      {none ? <p className="nil"><b>{DASH}</b> {none}</p> : null}
    </div>
  );
}

/* ── how long each block took ─────────────────────────────────────────── */

const BINS = 32, STEP_S = 30, WAIT_BASE = 452 / 500;

export function Waits({ waits, none }: { waits: readonly number[]; none: string | null }) {
  const box = useDrawing(waits, (c, w, h, css) => {
    const k = w / 860, bw = (w - 10 * k) / BINS, base = h * WAIT_BASE, cols = 4, n = Array<number>(BINS).fill(0), r = rng(4), x0 = 6 * k;
    lin(c, 0, base + 4, w, base + 4, FAINT(css));
    const every = bw * 4 > 52 ? 2 : 4;
    for (let m = 0; m < 16; m += every) txt(c, m ? `${m} min` : "0", x0 + m * 2 * bw, base + 22, css("--mut"));
    lin(c, x0 + 4 * bw, h * 0.08, x0 + 4 * bw, base, "rgba(255,176,112,.55)", [4, 6]);
    if (!waits.length) return;
    for (const s of waits) n[Math.min(BINS - 1, Math.max(0, Math.floor(s / STEP_S)))]++;
    const g = Math.min(7.5 * k, (base - 46 * k) / Math.ceil(Math.max(...n) / cols)), y = (m: number) => base - (m / cols) * g;
    n.forEach((m, i) => {
      const t = i / BINS, col = `rgb(${Math.round(127 + 128 * sm(0, 0.5, t))},${Math.round(196 - 20 * t)},${Math.round(255 - 150 * sm(0.05, 0.6, t))})`;
      for (let j = 0; j < m; j++) dotg(c, x0 + i * bw + (3.4 + (j % cols) * 6.3) * k, base - (Math.floor(j / cols) + 0.5) * g, Math.min(2.75 * k, g * 0.42), col, 0.55 + 0.45 * r());
    });
    // what pure chance would give: as many waits, with the target for their average
    const by = STEP_S / TARGET_S, P: [number, number][] = [];
    for (let i = 0; i <= BINS * 4; i++) P.push([x0 + (i / 4) * bw + bw / 2 - 2 * k, y(waits.length * (1 - Math.exp(-by)) * Math.exp((-i / 4) * by))]);
    glowline(c, P.filter((p) => p[1] < base), "#FFF3E2", 1.6, 10);
  });
  return (
    <Box of={box} className="cv-wait" none={none} label="How long the blocks took to come, stacked in steps of thirty seconds, with the line of pure chance">
      <span className="on" style={{ left: pct((6 + (4 * 850) / BINS + 9) / 860), top: "8%" }}>the target, 2 min</span>
    </Box>
  );
}

/* ── how large each block is ──────────────────────────────────────────── */

const ROOM_BASE = 392 / 430, ROOM_TOP = 53 / 430;

/** `free` and `most` in bytes: up to where a block costs its miner nothing, and what the next one can have at most. */
export function Room({ day, free, most, none }: { day: readonly Blk[]; free: number | null; most: number | null; none: string | null }) {
  const cells = React.useMemo(() => day.map((b) => [b.t, b.size, b.tx] as const), [day]);
  const top = Math.max(most ?? 0, ...cells.map((b) => b[1])) || 1, at = (v: number) => ROOM_BASE - (v / top) * (ROOM_BASE - ROOM_TOP);
  // a label whose figure is not there keeps the place that it mostly has
  const stands = (v: number | null, share: number) => pct(at(v ?? top * share));
  const box = useDrawing([cells, free, most], (c, w, h, css) => {
    if (!cells.length) return;
    const base = h * ROOM_BASE, k = Math.min(1, w / 900), t0 = cells[0][0], t1 = cells[cells.length - 1][0], X = (t: number) => 4 + ((t - t0) / Math.max(1, t1 - t0)) * (w - 8), Y = (v: number) => h * at(v);
    if (free !== null && most !== null && most > free) {
      const g = c.createLinearGradient(0, Y(most), 0, Y(free));
      g.addColorStop(0, "rgba(255,122,142,.13)"); g.addColorStop(1, "rgba(255,122,142,.02)");
      c.fillStyle = g; c.fillRect(0, Y(most), w, Y(free) - Y(most));
    }
    if (most !== null) lin(c, 0, Y(most), w, Y(most), "rgba(255,122,142,.8)", [5, 6]);
    if (free !== null) lin(c, 0, Y(free), w, Y(free), "rgba(255,210,94,.8)", [5, 6]);
    for (const [t, size, tx] of cells) {
      const x = X(t), y = Y(size), over = free !== null && size > free;
      c.globalAlpha = 0.2; c.strokeStyle = "#7FC4FF"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, base); c.lineTo(x, y); c.stroke();
      dotg(c, x, y, (2 + Math.sqrt(tx) * 0.42) * k, over ? "#FFB070" : "#9CD2FF", 0.9);
      if (over) dotg(c, x, y, 9 * k, "#FF9A4A", 0.16);
    }
    lin(c, 0, base + 3, w, base + 3, FAINT(css));
    hours(c, t0, t1, X, w, base + 22, css("--mut"));
  });
  return (
    <Box of={box} className="cv-room" none={none} label={`The size of each block. Free up to ${free === null ? DASH : limit(free)}, and ${most === null ? DASH : limit(most)} at most.`}>
      <span className="on hi" style={{ top: stands(most, 1) }}>the most a block could be today, {most === null ? DASH : limit(most)}</span>
      <span className="on lo" style={{ top: stands(free, 0.5) }}>free up to here, {free === null ? DASH : limit(free)}</span>
    </Box>
  );
}

/** Every third hour of the clock under a day, or every sixth where it is narrow. */
function hours(c: CanvasRenderingContext2D, t0: number, t1: number, X: (t: number) => number, w: number, y: number, col: string) {
  const by = (t1 - t0) / 10800 > w / 52 ? 21600 : 10800;
  for (let t = Math.ceil(t0 / by) * by; t <= t1; t += by) if (X(t) > 20 && X(t) < w - 20) txt(c, hm(t * 1e3), X(t), y, col, "center");
}

/* ── how much work a block takes ──────────────────────────────────────── */

const WORK_BASE = 392 / 440;
/** Two to five round steps between two values. */
function steps(a: number, b: number): number[] {
  const raw = (b - a) / 4, p = 10 ** Math.floor(Math.log10(raw)), by = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  return Array.from({ length: Math.floor(b / by) - Math.ceil(a / by) + 1 }, (_, i) => (Math.ceil(a / by) + i) * by);
}

/** `years`: since 2014, where each line is ten times the one below. Otherwise the blocks of the day. */
export function Work({ points, years, none, label }: { points: readonly Point[]; years: boolean; none: string | null; label: string }) {
  const box = useDrawing([points, years], (c, w, h, css) => {
    if (points.length < 2) return;
    const base = h * WORK_BASE, L = 58, t0 = points[0][0], t1 = points[points.length - 1][0], X = (t: number) => L + ((t - t0) / Math.max(1, t1 - t0)) * (w - L - 6), r = rng(5);
    const least = Math.min(...points.map((p) => p[1])), most = Math.max(...points.map((p) => p[1])), pad = (most - least || most * 0.1) * 0.35;
    const lo = years ? Math.log10(Math.min(3e5, least * 0.6)) : least - pad, hi = years ? Math.max(12.55, Math.log10(most) + 0.4) : most + pad;
    const Y = (v: number) => base - (((years ? Math.log10(v) : v) - lo) / (hi - lo)) * (base - 30);
    for (const v of years ? Array.from({ length: Math.floor(hi) - Math.ceil(lo) + 1 }, (_, i) => 10 ** (Math.ceil(lo) + i)) : steps(lo, hi)) {
      lin(c, L, Y(v), w, Y(v), css("--line"));
      txt(c, si(v).replace(/\.0+(?= )/, ""), L - 8, Y(v) + 4, css("--low"), "right");
    }
    const col = (f: number) => `rgb(${Math.round(80 + 175 * sm(0.2, 1, f))},${Math.round(150 + 40 * (1 - f))},${Math.round(255 - 150 * sm(0.35, 1, f))})`;
    // a column of dots under a point, and none where the one before is nearer than a dot
    let last = -9;
    points.forEach(([t, v], i) => {
      const x = X(t), y = Y(v), st = years ? 7 : 9;
      if (x - last < (years ? 4 : 0.7)) return;
      last = x;
      for (let q = base - 3; q > y + 3; q -= st) dotg(c, x + (years ? 0 : (r() - 0.5) * 0.8), q, years ? 1.75 : 1.1, col(i / points.length), (0.13 + 0.5 * Math.pow(Math.max(0, 1 - (q - y) / (base - y + 1)), 2.2)) * (0.6 + 0.4 * r()));
    });
    glowline(c, points.map(([t, v]) => [X(t), Y(v)]), "#FFF3E2", 1.8, 14);
    lin(c, 0, base + 3, w, base + 3, FAINT(css));
    if (!years) return hours(c, t0, t1, X, w, base + 22, css("--mut"));
    const from = new Date(t0 * 1e3).getUTCFullYear() + 1, to = new Date(t1 * 1e3).getUTCFullYear(), every = Math.ceil(((to - from + 1) * 46) / (w - L));
    for (let y = from; y <= to; y += every) { const x = X(Date.UTC(y, 0, 1) / 1e3); if (x > L + 16 && x < w - 18) txt(c, String(y), x, base + 22, css("--mut"), "center"); }
    const { asics, randomx } = FACTS;
    for (const [f, right, y] of [[asics, false, 52], [randomx, true, 34]] as const) {
      const x = X(f.day / 1e3), said = `${dmy(f.day, true)}, ${f.text}`, after = right || x - L < said.length * 8 + 10;
      if (x < L || x > w) continue;
      lin(c, x, 24, x, base, "rgba(255,176,112,.55)", [4, 6]);
      if (w > 700) txt(c, said, x + (after ? 10 : -10), y, "#FFB070", after ? "left" : "right");
    }
  });
  return <Box of={box} className="cv-work" none={none} label={label} />;
}

/* ── who paid how much ────────────────────────────────────────────────── */

export const LEVELS = [["Slow", "#7FC4FF"], ["Normal", "#8CFFB8"], ["Fast", "#FFD25E"], ["Fastest", "#FF9A4A"]] as const;
const ACROSS = 16, HIGH = 35;
/** How many payments one grain stands for, so that the highest stack has room: 1, 2, 5, 10, 20 … */
export function grainOf(n: readonly number[]): number {
  for (let p = 1; ; p *= 10) for (const m of [1, 2, 5]) if (Math.max(...n) / (m * p) <= ACROSS * HIGH) return m * p;
}

export function Fees({ n, none, label }: { n: readonly number[]; none: string | null; label: string }) {
  const box = useDrawing(n, (c, w, h, css) => {
    if (!n.length) return;
    const k = w / 860, base = h - 6 * k, r = rng(6), by = grainOf(n);
    n.forEach((m, i) => {
      const x0 = (8 + i * 212) * k, grains = m ? Math.max(1, Math.round(m / by)) : 0;
      for (let j = 0; j < grains; j++) dotg(c, x0 + ((j % ACROSS) * 11.4 + 5) * k, base - Math.floor(j / ACROSS) * 10 * k - 6 * k, 3.9 * k, LEVELS[i][1], 0.55 + 0.45 * r());
      lin(c, x0, base + 4 * k, x0 + 184 * k, base + 4 * k, FAINT(css));
    });
  });
  return <Box of={box} className="cv-fees" none={none} label={label} />;
}

/* ── the nodes that anyone can use ────────────────────────────────────── */

/** How much wider than its lights a disc is, for the glow round them. page.css pulls it back by as much. */
const GLOW = 1.24;
/** A light for each node, laid out as the seeds of a sunflower are. */
export function Disc({ n, hue }: { n: number; hue: string }) {
  const box = useDrawing([n, hue], (c, w, h) => {
    const all = Math.min(w, h) / 2, m = all / GLOW, k = m / Math.sqrt(n + 0.6) / 12.4, r = rng(464 + n), col = cssColor(hue);
    const g = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, all);
    g.addColorStop(0, col + "30"); g.addColorStop(1, col + "00");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.shadowColor = col; c.shadowBlur = 8;
    for (let i = 0; i < n; i++) { const R = 12.1 * k * Math.sqrt(i + 0.6), a = i * 2.39996; dotg(c, w / 2 + Math.cos(a) * R, h / 2 + Math.sin(a) * R, Math.min(4.1 * k, m * 0.2), col, 0.6 + 0.4 * r()); }
    c.shadowBlur = 0;
  });
  return <div ref={box} className="sun" aria-hidden="true" />;
}
