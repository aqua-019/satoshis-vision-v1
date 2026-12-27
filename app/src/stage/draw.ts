/**
 * Small flat drawings in a section: the helpers of docs/v7-mockups/pages/src/live/02-draw.js, and a
 * hook that draws with them.
 *
 *   const box = useDrawing(days, (c, w, h, css) => lin(c, 0, h, w, h, css("--line2")));
 *   <div ref={box} className="days" role="img" aria-label="…" />
 *
 * The canvas is made in the browser, inside the box. The stylesheet gives the box its height, and the
 * label says in words what the drawing shows. Drawn once it is seen, and again only when the data, the
 * width or the theme are others.
 */
import * as React from "react";
import { cssColor } from "@/design/canvasColor";
import { observeDrawable } from "@/design/usePageActive";
import { useVisual } from "@/design/VisualContext";
import { markOf } from "./stills";

type C = CanvasRenderingContext2D;
/** `css("--ink")` is what the stylesheet says at the box, because a canvas cannot read var(). */
export type Draw = (c: C, w: number, h: number, css: (name: string) => string) => void;

export function useDrawing<T extends HTMLElement = HTMLDivElement>(data: unknown, draw: Draw): React.RefObject<T> {
  const box = React.useRef<T>(null), how = React.useRef(draw);
  how.current = draw;
  const { theme } = useVisual(), mark = React.useMemo(() => markOf(data), [data]);
  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    let w = 0, h = 0, gone = false;
    const paint = () => {
      w = el.clientWidth; h = el.clientHeight;
      if (gone || !w || !h) return;
      const c = cvs(cv, w, h);
      cv.style.width = w + "px"; cv.style.height = h + "px";
      how.current(c, w, h, (name) => cssColor(name, el));
    };
    const ro = new ResizeObserver(() => { if (w && (el.clientWidth !== w || el.clientHeight !== h)) paint(); });
    let off = () => {};
    off = observeDrawable(el, (seen) => {
      if (!seen) return;
      off();
      el.append(cv); paint(); ro.observe(el);
      // the first drawing asks for its letters, and they may still be on their way
      if (document.fonts?.status === "loading") void document.fonts.ready.then(paint);
    });
    return () => { gone = true; off(); ro.disconnect(); cv.remove(); };
  }, [mark, theme]);
  return box;
}

/** A canvas of w by h CSS pixels, sharp and empty. */
export const cvs = (cv: HTMLCanvasElement, w: number, h: number): C => {
  const q = Math.min(2.5, devicePixelRatio || 1), c = cv.getContext("2d")!;
  cv.width = w * q; cv.height = h * q; c.scale(q, q); c.clearRect(0, 0, w, h);
  return c;
};
export const dotg = (c: C, x: number, y: number, r: number, col: string, a = 1): void => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
export const txt = (c: C, s: string, x: number, y: number, col: string, al: CanvasTextAlign = "left", f = '500 12.5px "JetBrains Mono"'): void => { c.globalAlpha = 1; c.fillStyle = col; c.font = f; c.textAlign = al; c.fillText(s, x, y); };
export const lin = (c: C, x0: number, y0: number, x1: number, y1: number, col: string, dash: number[] = []): void => { c.globalAlpha = 1; c.strokeStyle = col; c.lineWidth = 1; c.setLineDash(dash); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); };
export const glowline = (c: C, P: [number, number][], col: string, w = 2, b = 14): void => {
  c.globalAlpha = 1; c.lineJoin = "round"; c.lineCap = "round"; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = b; c.lineWidth = w;
  c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.shadowBlur = 0;
};

export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** 26 Dec, or 26 Dec 2026. UTC, as every date on the site. */
export const dmy = (ms: number, y = false): string => { const d = new Date(ms); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}${y ? ` ${d.getUTCFullYear()}` : ""}`; };
export const hm = (ms: number): string => new Date(ms).toISOString().slice(11, 16);
