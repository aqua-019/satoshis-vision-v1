import type { Place, View } from "@/stage/types";
import type { Kind } from "./facts";
import type { Stop } from "./river";

/** Puts the names beside their lanterns: the nearest first, and none over another or over the card's own. */
export function name(tags: HTMLElement, wide: Map<Element, number>, river: readonly Stop[], chosen: number, off: readonly Kind[], v: View, place: Place): void {
  const eye = place("eye")?.[2];
  if (window.innerWidth < 900 || eye === undefined) return;
  const put: [number, number, number, number][] = [], own = place("e" + chosen), s = own && v.project(own);
  if (s) put.push([s[0] - 26, s[1] - 30, s[0] + 26, s[1] + 30]);
  const near = (i: number) => Math.abs(eye - river[i].z - 40);
  for (const i of river.map((_, i) => i).sort((a, b) => near(a) - near(b))) {
    const el = tags.children[i] as HTMLElement, at = place("e" + i), d = eye - river[i].z, k = Math.min(1, Math.max(0.66, 1.05 - d / 2300));
    const p = at && i !== chosen && d > -150 && d < 1180 && !off.includes(river[i].kind) ? v.project(at) : null;
    let box: [number, number, number, number] | null = null;
    if (p && p[0] > 440 && p[0] < v.w - 230 && p[1] > 74 && p[1] < v.h - 120) {
      if (!wide.has(el)) wide.set(el, el.offsetWidth);
      const r = box = [p[0] + 8, p[1] - 14, p[0] + 20 + wide.get(el)! * k, p[1] + 36 * k];
      if (put.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) box = null; else put.push(r);
    }
    el.style.opacity = box ? String(Math.min(1, Math.max(0, 1.08 - d / 1350)) * 0.95) : "0";
    el.style.pointerEvents = box ? "auto" : "none";
    if (box) el.style.transform = `translate(${(p![0] + 14).toFixed(1)}px,${(p![1] - 9).toFixed(1)}px) scale(${k.toFixed(3)})`;
  }
}
