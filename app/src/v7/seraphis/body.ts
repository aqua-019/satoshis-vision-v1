/**
 * Seraphis: a planet of plates with a molten middle, and plates that leave it on two ways. The page of all five shows it small,
 * so it has a file of its own. Ported line by line from docs/v7-mockups/pages/src/protocols/40-seraphis.js.
 */
import { clamp, mix3, mul, noise3 } from "@/stage/geo";
import type { Geo, V3 } from "@/stage/types";

const ROCK: V3 = [0.5, 0.37, 0.3], HOT: V3 = [1.7, 0.66, 0.2], WHITE: V3 = [1.25, 1.05, 0.88];
const R0 = 225;

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
/** Any direction. */
export const any = (r: () => number): V3 => { const a = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h); return [Math.cos(a) * q, h, Math.sin(a) * q]; };
/** Where the plates leave: for FCMP++, and for Jamtis. */
export const LEAVE = [unit([0.8, 0.55, 0.3]), unit([-0.66, -0.52, 0.55])] as const;

/* kind 0: the plates that stay · 1, 2: those that leave, for FCMP++ and for Jamtis · 3: light through the cracks · 4: the molten middle */
export function* body(G: Geo, r: () => number): Generator<undefined, void> {
  const nz = noise3(5), N = 96, seeds: V3[] = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, w = Math.sqrt(1 - y * y), a = i * 2.399963;
    seeds.push(unit([Math.cos(a) * w + (r() - 0.5) * 0.24, y + (r() - 0.5) * 0.24, Math.sin(a) * w + (r() - 0.5) * 0.24]));
  }
  // what each plate does, how it turns, and how far on its way it is
  const kind = seeds.map((s) => (dot(s, LEAVE[0]) > 0.7 ? 1 : dot(s, LEAVE[1]) > 0.74 ? 2 : 0)), turn = seeds.map(() => r()), way = seeds.map(() => r()), out = [0, 0, 0];
  kind.forEach((k, i) => { if (k) way[i] = out[k]++; });
  kind.forEach((k, i) => { if (k) way[i] = (way[i] + (k > 1 ? 0.55 : 0.3)) / out[k]; });
  /** The plate in a direction, and how far away its edge is. */
  const plate = (v: V3): [number, number] => {
    let a = -2, b = -2, at = 0;
    for (let i = 0; i < N; i++) { const d = dot(v, seeds[i]); if (d > a) { b = a; a = d; at = i; } else if (d > b) b = d; }
    return [at, Math.acos(clamp(b, -1, 1)) - Math.acos(clamp(a, -1, 1))];
  };

  for (let i = 0; i < 150000; i++) {
    if (!(i % 1500)) yield;
    const v = any(r), [x, y, z] = v;
    const [id, e] = plate(unit([x + (nz(x * 5, y * 5, z * 5) - 0.5) * 0.1, y + (nz(y * 5 + 9, z * 5, x * 5) - 0.5) * 0.1, z + (nz(z * 5, x * 5 + 4, y * 5) - 0.5) * 0.1]));
    if (e < 0.03) continue;
    const s = seeds[id], h = nz(x * 3.2 + 2, y * 3.2, z * 3.2) * 0.6 + nz(x * 9, y * 9 + 3, z * 9) * 0.4, thick = r() < 0.24 ? r() * 30 : 0, R = R0 + (h - 0.5) * 24 - thick;
    const edge = Math.exp(-(((e - 0.03) / 0.024) ** 2)), vein = Math.pow(1 - Math.abs(2 * nz(x * 6 + 8, y * 6, z * 6) - 1), 14);
    const c = mix3(mul(mix3(ROCK, WHITE, Math.pow(h, 3) * 1.3), 0.4 + 0.8 * h), HOT, clamp(edge * (thick ? 0.95 : 0.55) + vein * 0.35));
    G.pt(x * R, y * R, z * R, c, 1.25 + r() * 0.75, kind[id], turn[id], way[id], s[0] * R0, s[1] * R0, s[2] * R0);
  }
  for (let m = 0, tries = 0; m < 5200;) {
    if (!(++tries % 1500)) yield;
    const v = any(r), [id, e] = plate(v);
    if (e > 0.034 || (kind[id] && r() < 0.5)) continue;
    m++;
    const s = r(), len = 0.35 + 0.75 * Math.pow(r(), 2.2);
    for (let i = 0; i < 11; i++) { const f = i / 11, R = R0 * (0.7 + len * f); G.pt(v[0] * R, v[1] * R, v[2] * R, mul(mix3([2, 1.15, 0.5], [1.4, 0.36, 0.08], f), 0.24), 1.25 + f * 0.5, 3, s, f, ...v); }
  }
  for (let i = 0; i < 15000; i++) {
    const v = any(r), R = 150 * Math.pow(r(), 0.45), h = nz(v[0] * 4, v[1] * 4, v[2] * 4);
    G.pt(v[0] * R, v[1] * R, v[2] * R, mul([1.7, 0.66 + 0.3 * h, 0.2], 0.1 + 0.24 * h), 1.5, 4, r());
  }
  yield;
}
