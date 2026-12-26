/**
 * The forks as gates on one road of light: those behind us green, the next one orange, and what comes after it fainter.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/70-overview.js. How many there are comes from the facts.
 */
import { mix3, mul, noise3, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { CAM, big, road, type Kind } from "./lib/road";

export interface Gates { readonly gates: readonly Kind[] }

const C: V3[] = [[0.42, 1.45, 0.8], [1.7, 0.8, 0.3], [0.8, 0.64, 1.5], [0.7, 0.68, 0.66]], LIGHT = [0.62, 1, 0.46, 0.3], VEIL = [6500, 5200, 1500, 1500];
const { abs, cos, floor, max, min, pow, sin, sqrt } = Math;

function* build(G: Geo, { gates }: Gates) {
  const r = rng(17), nz = noise3(9), n = gates.length - 1, { feet, at: way } = road(gates);
  for (let i = 0; i <= n; i++) {
    const k = gates[i], [X, , Z] = feet[i], R = 128 * big(k), yaw = 0.72 - (0.3 * i) / n, cs = cos(yaw), sn = sin(yaw);
    const at = (x: number, y: number, z: number, light: number, s: number) => G.pt(X + x * cs + z * sn, y, Z - x * sn + z * cs, mul(C[k], LIGHT[k] * light), s, 0, r());
    for (let j = 0; j < 11000; j++) {
      const a = r() * 6.283, b = r() * 6.283, q = R + 7 * cos(b);
      if (k !== 3 || !(floor(a * 9) % 2)) at(cos(a) * q, sin(a) * q, 7 * sin(b), 0.25 + 0.6 * max(0, cos(b - 1.1)), 1.2);
    }
    yield;
    for (const [d, w] of [[14, 0.45], [22, 0.25]]) for (let j = 0; j < 900; j++) {
      const a = (j / 900) * 6.283;
      if (!k || floor(j / 14) % 4 !== 3) at(cos(a) * (R + d), sin(a) * (R + d), 0, w, 1.15);
    }
    for (let j = 0; j < VEIL[k]; j++) { const a = r() * 6.283, q = (R - 6) * sqrt(r()); at(cos(a) * q, sin(a) * q, (r() - 0.5) * 4, 0.16 * (0.4 + nz(q * 0.03, a * 2, i)), 1.4); }
    yield;
  }
  // the road: whole as far as the next gate, then in dashes, and beyond the gate after it in shorter ones
  const next = max(gates.lastIndexOf(0), gates.indexOf(1)), whole = (next + 0.08) / n, long = (next + 1.04) / n;
  for (let j = 0; j < 9; j++) {
    for (let i = 0; i < 1500; i++) {
      const f = i / 1500, p = way(f), w = (j - 4) * 9, h = min(n - 1, floor(f * n));
      if (f > whole && floor(i / (f > long ? 7 : 11)) % 2) continue;
      G.pt(p[0] + w * 0.7, p[1], p[2] + w, mul(mix3(C[gates[h]], C[gates[h + 1]], f * n - h), (f < 0.02 ? 0.9 : f < whole ? 0.55 : 0.3) * (1 - abs(j - 4) * 0.13)), 1.3, 0, r());
    }
    yield;
  }
  for (let i = 0; i < 26000; i++) {
    if (i === 13000) yield;
    const x = (r() * 2 - 1) * 1000, z = 520 - r() * 1700;
    G.pt(x, -150 - 3 * nz(x * 0.01, z * 0.01, 1), z, mul([0.9, 0.62, 0.46], 0.05 + 0.12 * r()), 1.1, 0, r());
  }
  for (let i = 0; i < 900; i++) G.pt((r() * 2 - 1) * 1000, r() * 420 - 120, r() * 900 - 900, mul([1, 0.9, 0.86], 0.1 + 0.4 * pow(r(), 6)), 1.1 + r() * 1.4, 0, r());
}

export default (): Scene<Gates> => ({
  cap: 130000, still: 1, cam: CAM, build,
  glsl: "void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ c*=.62+.62*fract(seed*91.7); }",
  state: () => ({
    exp: 1.15, ap: 6, focus: 1470, fog: [2000, 3000], bloom: 0.95, vig: 0.4,
    glow: [[0.17, 0.55, 5, 1.4, [0.004, 0.032, 0.016]], [0.41, 0.5, 5, 1.3, [0.046, 0.02, 0.006]], [0.66, 0.42, 6, 1.4, [0.018, 0.012, 0.04]]],
    bg: [0.0165, 0.015, 0.0165],
  }),
});
