import type { V3 } from "@/stage";

/** How many screens the wall has: seven in a row, on a curve round the reader. */
export const SCREENS = 21;
/** Murmuration is lit first, and on the still. */
export const FIRST = 5;

/** Half as wide and half as high as a screen is, to its frame. */
export const HALF = [104, 66] as const;

/** The middle of screen k, and the angle it stands at. */
export function screen(k: number): { a: number; at: V3 } {
  const a = ((k % 7) - 3) * 0.262, r = 880;
  return { a, at: [Math.sin(a) * r, (1 - Math.floor(k / 7)) * 158 + 10, -Math.cos(a) * r + 560] };
}

/** Its four corners, a little outside of its frame. */
export function corners(k: number): V3[] {
  const { a, at: [x, y, z] } = screen(k), W = HALF[0] + 6, H = HALF[1] + 6;
  return ([[-W, H], [W, H], [W, -H], [-W, -H]] as const).map(([u, v]) => [x + Math.cos(a) * u, y + v, z + Math.sin(a) * u]);
}
