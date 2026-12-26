/**
 * The labels of the dial, which go with the picture, and the day without the moving picture.
 *
 * With reduced motion, saved data or no WebGL2 only the still stands, and that is a dial without
 * blocks, because a still is taken when no feed answers. So the blocks are drawn on it here, flat and
 * through the camera of the still. The same helps while the moving picture is still on its way.
 */
import * as React from "react";
import { prefersSaveData } from "@/design/deviceTier";
import { useReducedMotion } from "@/design/useReducedMotion";
import { useStage, type Place, type V3, type View } from "@/stage";
import { CORE, LABELS, RD, dialOf, labelAt, lane, lights, nearest, ringP, type Picture } from "./dial";

/** So long the moving picture has to come, once the day is known. */
const WAIT_MS = 2500;

/** Draws into `cv`, and gives back where the marks and the labels stand on it. */
function drawDay(cv: HTMLCanvasElement, v: View, p: Picture, mode: number): Place {
  const q = Math.min(2, devicePixelRatio || 1), c = cv.getContext("2d")!, d = dialOf(p);
  // how many pixels one step of the scene is, in the middle of the dial
  const foot = v.project(CORE), top = v.project([CORE[0], CORE[1] + 100, CORE[2]]), k = foot && top ? Math.abs(foot[1] - top[1]) / 100 : 1;
  cv.width = Math.round(v.w * q); cv.height = Math.round(v.h * q);
  c.setTransform(q, 0, 0, q, 0, 0);
  c.globalCompositeOperation = "lighter";
  const dot = (at: V3, r: number, hue: string, alpha: number) => { const s = v.project(at); if (s) { c.globalAlpha = alpha; c.fillStyle = hue; c.fillRect(s[0] - r, s[1] - r, 2 * r, 2 * r); } };
  p.day.forEach((b, i) => {
    const x = d.angle(b[1]), n = d.grains(b), age = (d.last - b[1]) / 86400, hue = age < 0.03 ? "#FFB070" : age < 0.25 ? "#B9DCFF" : "#5F9BE8";
    for (let j = 0; j < n; j++) dot(ringP(x, lane(b[0]) + ((j % 2) - 0.5) * 5.4, d.rise(b, j, n)[mode] + 2), 1.1 * k, hue, 0.62);
  });
  const all = lights(p.nodes);
  all.forEach((at, i) => { const hue = i < p.nodes[1] ? "#B99BFF" : "#7FC4FF"; dot(at, 3.2 * k, hue, 0.16); dot(at, 1.5 * k, hue, 0.8); });
  c.globalCompositeOperation = "source-over";
  p.day.forEach((b, i) => { if (p.who[i]) for (let j = 0; j < 13; j++) dot(ringP(d.angle(b[1]), 262 + j * 2.6, 1), 0.95 * k, p.who[i], 0.7); });
  c.globalAlpha = 1;

  const one = (h: number | null) => p.day.find((b) => b[0] === h), busiest = one(p.busiest), longest = one(p.longest);
  const at: Record<string, V3 | null> = {
    busiest: busiest ? ringP(d.angle(busiest[1]), RD + 12, d.rise(busiest, d.grains(busiest) - 1, d.grains(busiest))[mode]) : null,
    wait: longest ? ringP(d.angle(longest[1] - longest[4]! / 2), RD + 12, 4) : null,
    nodes: nearest(all, v.w, v.h, v.project), core: CORE,
  };
  for (const n of Object.keys(LABELS) as (keyof typeof LABELS)[]) at[n] = ringP(labelAt(n, d.turn), LABELS[n][1]);
  return (n) => at[n] ?? null;
}

/** The lines from the cards to their places, as host.ts draws them over the moving picture. */
function drawLines(cv: HTMLCanvasElement, v: View, place: Place, pins: Iterable<HTMLElement>): void {
  const c = cv.getContext("2d")!, o = cv.getBoundingClientRect();
  c.fillStyle = "#050506";
  for (const pin of pins) {
    const p = place(pin.dataset.pin!), s = p && v.project(p), b = pin.getBoundingClientRect();
    if (!s) continue;
    const [x, y] = s, l = b.left - o.left, t = b.top - o.top, r = l + b.width, over = x >= l && x <= r;
    const ax = over ? Math.min(Math.max(x, l + 12), r - 12) : x < l ? l : r, ay = over ? (y < t ? t : t + b.height) : t + 24, e = over ? 0 : x - ax;
    c.strokeStyle = "rgba(245, 239, 230, .42)";
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + Math.sign(e) * Math.min(Math.abs(e) * 0.45, 60), ay); c.lineTo(x, y); c.stroke();
    c.strokeStyle = "rgba(245, 239, 230, .85)";
    c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); c.stroke();
  }
}

/** What the stage of this page needs: `onFrame` for it, the box of the labels, and the canvas for the flat day, which is there once it is `due`. */
export function useDial(picture: Picture, mode: number) {
  const flat = React.useRef<HTMLCanvasElement>(null), tags = React.useRef<HTMLDivElement>(null);
  /** The camera and the places of the still. Null while the picture moves. */
  const still = React.useRef<[View, Place] | null>(null);
  const set = useStage(), calm = useReducedMotion(), there = picture.day.length > 0;
  const [due, setDue] = React.useState(false);

  React.useEffect(() => {
    if (!there || due) return;
    const id = setTimeout(() => setDue(true), calm || prefersSaveData() ? 0 : WAIT_MS);
    return () => clearTimeout(id);
  }, [there, due, calm]);

  const put = (v: View, place: Place) => {
    for (const el of tags.current!.children as unknown as HTMLElement[]) {
      const p = place(el.dataset.at!), s = p && v.project(p);
      if (s) el.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px)`;
    }
    tags.current!.classList.add("held");
  };
  const draw = () => {
    const cv = flat.current, s = still.current;
    if (!s) return;
    const place = cv ? drawDay(cv, s[0], picture, mode) : s[1];
    put(s[0], place);
    if (!cv) return;
    cv.classList.add("up");
    // where the cards stand under the picture and not on it, a line would lead nowhere
    if (!matchMedia("(max-width: 900px)").matches) drawLines(cv, s[0], place, cv.parentElement!.querySelectorAll<HTMLElement>("[data-pin]"));
    // the blocks stand already, so they do not grow once more when the moving picture comes
    set({ grown: 1 });
  };
  const now = React.useRef(draw), asked = React.useRef(0);
  now.current = draw;
  // D0699-EXEMPT: a new block and the cards that it makes larger ask one after the other, and get one frame for all
  const soon = () => { asked.current ||= requestAnimationFrame(() => { asked.current = 0; now.current(); }); };
  React.useEffect(() => { set({ mode }); soon(); }, [set, picture, mode, due]);

  const onFrame = (v: View, place: Place) => {
    if (!v.moving) { still.current = [v, place]; return soon(); }
    if (still.current) { still.current = null; flat.current?.classList.remove("up"); }
    put(v, place);
  };
  return { due: there && due, flat, tags, onFrame };
}
