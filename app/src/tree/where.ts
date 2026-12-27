/* Where the limbs and the twigs are on a day: read off their own points, which the worker sent with the grains. */

import type { Point } from "./camera.ts";
import { DS, grown, type Facts } from "./facts.ts";
import type { Shape } from "./geometry.ts";
import { clamp } from "./time.ts";

export function placesOf(F: Facts, S: Shape) {
  const point = (from: Float32Array, i: number): Point => ({ x: from[i * 3], y: from[i * 3 + 1], z: from[i * 3 + 2] });
  const where = {
    /** The point so many units along a limb. */
    along(limb: number, s: number): Point {
      const first = S.pathAt[limb], f = clamp(s / DS, 0, S.pathAt[limb + 1] - first - 1.001), i = f | 0, t = f - i;
      const a = point(S.paths, first + i), b = point(S.paths, first + i + 1);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
    },
    /** How long a limb is on a day. A line without new tags has stopped. */
    length: (limb: number, T: number): number => grown(F.limbs[limb], Math.min(T, F.limbs[limb].stop)),
    tip: (limb: number, T: number): Point => where.along(limb, where.length(limb, T)),
    /** Where a twig has got to. Null before it opens, and once it has closed and faded. */
    twig(id: number, T: number): Point | null {
      const it = F.items[id], end = it.tE ?? F.now, first = S.twigAt[id];
      if (T < it.tO || (it.st === "closed" && T >= end + 5.5)) return null;
      return point(S.twigs, first + Math.round(Math.min(1, (T - it.tO) / Math.max(0.5, end - it.tO)) * (S.twigAt[id + 1] - first - 1)));
    },
  };
  return where;
}
export type Places = ReturnType<typeof placesOf>;
