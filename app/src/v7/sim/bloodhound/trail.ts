/** The sums of Bloodhound: the way that a coin went, the way that a hound picks, and where all of them lie in the snow. */
import { rng } from "@/stage/geo";
import type { V3 } from "@/stage/types";
import { lcg } from "../random";

/** So many coins could be the one that was spent, in each payment. */
export const RING = 16;
/** Three payments back, a guesser has so many ways. */
export const ways = (ring: number): number => ring ** 3;

/** One way at each of the three rings, from 0. */
export type Path = readonly [number, number, number];
export interface Run { pick: Path; real: Path }

/** What the hound picks and where the coin went. The seeds of the mockup give its numbers. */
export function cast(seed: number): Run {
  const r = lcg(seed * 6151 + 3), one = () => Math.floor(r() * RING);
  for (let i = 0; i < 9; i++) r();
  return { pick: [one(), one(), one()], real: [one(), one(), one()] };
}
/** The trail of that number, from 1. With seeds that count on by one, one run would give the next one away. So they come in no order. */
export const trail = (n: number): Run => (n > 1 ? cast(Math.floor(rng(n - 1)() * 1e6)) : { pick: [5, 9, 3], real: [11, 4, 8] });
export const same = (a: Path, b: Path): boolean => a.every((k, i) => k === b[i]);

/** The numbers of a path among the 1, 16, 256 and 4,096 ways that lead to, and away from, the three rings. */
export const index = (p: Path) => [0, p[0], p[0] * 16 + p[1], (p[0] * 16 + p[1]) * 16 + p[2]] as const;
/** Where way i of those ends, on the ground: x and z. Way 0 of the first stretch ends at the first ring. */
export const at = (l: number, i: number): [number, number] =>
  l === 0 ? [0, 150] : l === 1 ? [(i - 7.5) * 76, -230 - 26 * Math.cos((i - 7.5) * 0.3)] : l === 2 ? [(i - 127.5) * 9.4, -760] : [(i - 2047.5) * 1.12, -1640];
/** A point of that way, f from 0 to 1. */
export function way(l: number, i: number, f: number): [number, number] {
  const a = l === 0 ? [0, 470] : at(l - 1, l === 1 ? 0 : Math.floor(i / 16)), b = at(l, i), e = f * f * (3 - 2 * f);
  return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * f];
}
/** How high the snow lies there: the same sum as hh() in the shader. */
export const height = (x: number, z: number): number => 16 * Math.sin(x * 0.0042 + z * 0.0031) + 9 * Math.sin(z * 0.0105 + 1) + 5 * Math.sin(x * 0.017);
/** Points along a path, 25 on each of its four stretches, as high above the snow as its grains are. */
export const along = (p: Path): V3[] => index(p).flatMap((i, l) => Array.from({ length: 25 }, (_, k): V3 => { const [x, z] = way(l, i, k / 24); return [x, height(x, z) + 2.5, z]; }));
/** The same path as a band on the snow, as wide as its grains lie: the outline of it, for an SVG over the still. */
export function band(p: Path, project: (at: V3) => [number, number] | null): string {
  const side = (to: number) => along(p).flatMap(([x, y, z], k) => { const s = project([x + to * [2.5, 1.7, 1, 0.5][Math.floor(k / 25)], y, z]); return s ? [`${s[0].toFixed(1)} ${s[1].toFixed(1)}`] : []; });
  const all = [...side(-1), ...side(1).reverse()];
  return all.length ? `M${all.join("L")}Z` : "";
}
