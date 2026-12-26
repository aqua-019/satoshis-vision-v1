import type { Place, View } from "@/stage/types";
import type { Kind } from "../facts";
import type { Stop } from "../river";

/**
 * Puts the names beside their lanterns: the nearest first, and none over another or over the card's own.
 * The further off, the smaller and the dimmer, as far as it can still be read: page.css says where that ends.
 */
export function name(tags: HTMLElement, wide: Map<Element, number>, river: readonly Stop[], chosen: number, off: readonly Kind[], v: View, place: Place): void {
  const eye = place("eye")?.[2], all = [...tags.children] as HTMLElement[];
  if (window.innerWidth < 900 || eye === undefined) return;
  if (all.some((el) => !wide.has(el))) {
    for (const el of all) { el.hidden = false; el.style.setProperty("--k", "1"); }
    for (const el of all) wide.set(el, el.offsetWidth);
  }
  const put: [number, number, number, number][] = [], own = place("e" + chosen), s = own && v.project(own);
  if (s) put.push([s[0] - 26, s[1] - 30, s[0] + 26, s[1] + 30]);
  const near = (i: number) => Math.abs(eye - river[i].z - 40);
  for (const i of river.map((_, i) => i).sort((a, b) => near(a) - near(b))) {
    const el = all[i], at = place("e" + i), d = eye - river[i].z, k = Math.min(1, Math.max(0.66, 1.05 - d / 2300));
    const p = at && i !== chosen && d > -150 && d < 1180 && !off.includes(river[i].kind) ? v.project(at) : null;
    let shown = false;
    if (p && p[0] > 440 && p[0] < v.w - 230 && p[1] > 74 && p[1] < v.h - 120) {
      // the middle of a name stands 11 px under its lantern
      const y = p[1] + 11, high = 12 + 11 * k, r: typeof put[number] = [p[0] + 8, y - high, p[0] + 20 + Math.max(wide.get(el)! * k, 84), y + high];
      shown = !put.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
      if (shown) {
        put.push(r);
        el.style.setProperty("--k", k.toFixed(2));
        el.style.setProperty("--o", Math.min(1, Math.max(0, 1.08 - d / 1350)).toFixed(2));
        el.style.transform = `translate(${(p[0] + 14).toFixed(1)}px, calc(${y.toFixed(1)}px - 50%))`;
      }
    }
    el.hidden = !shown;
  }
}
