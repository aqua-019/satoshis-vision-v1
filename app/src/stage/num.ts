import type { V3 } from "./types";

/**
 * The small functions of geo.ts, in a file of their own, so that a page that needs one of them at once
 * does not load what only a scene builds with. geo.ts passes them on: import them from there.
 */
export const rng = (s: number) => (): number => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** "#FF8A6B" as light. */
export const hexl = (h: string, g = 1.6): V3 => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** g) as V3;
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const sm = (a: number, b: number, x: number): number => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
