/* Puts the grains in an order that lets fewer of them be drawn. Where frames come too slowly, the scene draws the first so many
   and leaves the rest. First comes what stands for something in the record and never goes: beads, leaves, knots, motes, rings,
   the room ahead and the twigs' lines. After it comes what fills, in eight even parts: every eighth grain of a fibre, and every
   eighth fibre of the lines. It runs in the worker. */

import type { Shape } from "./geometry.ts";

/** Any first few of these eighths lie evenly. */
const EVEN = [0, 4, 2, 6, 1, 5, 3, 7];

/** How many there are up to the end of each part: of what always shows, then with one eighth of the filling, two, up to all. */
const ends = (part: Uint8Array): number[] => {
  const sizes = new Array<number>(9).fill(0);
  for (const p of part) sizes[p]++;
  return sizes.map((_, p) => sizes.slice(0, p + 1).reduce((a, b) => a + b));
};

export function inParts(G: Shape): Shape {
  const { n, ni, Ap, At, Ak, Ix } = G, grain = new Uint8Array(n), line = new Uint8Array(ni / 2);
  for (let i = 0; i < n; i++) {
    const kind = Ak[i * 4];
    if (kind < 2 || kind === 10 || kind > 12 || (kind === 6 && Ak[i * 4 + 3] <= 2)) grain[i] = 1 + EVEN[i & 7];
  }
  for (let i = 0, fibre = 0; i < ni; i += 2) {
    const kind = Ak[Ix[i] * 4];
    if (i && Ix[i] !== Ix[i - 1]) fibre++;
    if (kind !== 1 && kind !== 4) line[i / 2] = 1 + EVEN[fibre & 7];
  }
  const points = ends(grain), lines = ends(line), to = new Uint32Array(n);
  const p = new Float32Array(n * 3), t = new Float32Array(n * 2), k = new Float32Array(n * 4), x = new Uint32Array(ni);
  for (let i = 0, next = [0, ...points]; i < n; i++) {
    const j = (to[i] = next[grain[i]]++);
    p[j * 3] = Ap[i * 3]; p[j * 3 + 1] = Ap[i * 3 + 1]; p[j * 3 + 2] = Ap[i * 3 + 2];
    t[j * 2] = At[i * 2]; t[j * 2 + 1] = At[i * 2 + 1];
    k[j * 4] = Ak[i * 4]; k[j * 4 + 1] = Ak[i * 4 + 1]; k[j * 4 + 2] = Ak[i * 4 + 2]; k[j * 4 + 3] = Ak[i * 4 + 3];
  }
  for (let i = 0, next = [0, ...lines]; i < ni / 2; i++) {
    const j = next[line[i]]++;
    x[j * 2] = to[Ix[i * 2]]; x[j * 2 + 1] = to[Ix[i * 2 + 1]];
  }
  return { ...G, Ap: p, At: t, Ak: k, Ix: x, points, lines };
}
