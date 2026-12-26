/**
 * Where a day stands in the picture of the days. The picture asks here, and so do the words that stand over it.
 * Ported from docs/v7-mockups/pages/src/protocols/41-seraphis-page.js.
 */
import type { Cam } from "@/stage/types";

/** The last day, counted from the first, and the days on which something happened: with the fourth the plan divides, with the last it ends. */
export interface Days { readonly to: number; readonly at: readonly number[] }

export const CAM: Cam = { yaw: 0, pitch: 0.1, d: 1500, tx: 0, ty: -4, tz: 0, fov: 22.8 };
/** How high the stem of each event ends. */
export const STEMS = [178, 46, -112, 152, -158] as const;
/** The first day and the last can have at most so many days between them, or the weeks get too narrow. */
export const MOST = 4200;

export function ribbon({ to, at }: Days) {
  const week = 1236 / Math.ceil(to / 7), x = (d: number) => -636 + Math.floor(d / 7) * week, split = x(at[3]);
  /** The height of a line at `x`: of the plan 0, of FCMP++ 1, of Jamtis 2. */
  const y = (x: number, line: number) => { const f = Math.min(1, Math.max(0, (x - split) / 250)); return Math.sin(x * 0.0062) * 15 + [0, 1, -1][line] * f * f * (3 - 2 * f) * 78; };
  return { x, y };
}
