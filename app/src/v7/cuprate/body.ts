/**
 * Cuprate: two engines, one of steel and one of copper, built apart from each other. The page of all five shows them small, so
 * they have a file of their own. Ported line by line from docs/v7-mockups/pages/src/protocols/60-cuprate.js.
 */
import { mix3, mul } from "@/stage/geo";
import type { Geo, V3 } from "@/stage/types";

/** Where they stand, and which way they look. */
export const EA: V3 = [6, 176, 0], EB: V3 = [-190, -186, 60];
const l = Math.hypot(0.8, 0.02, 0.6);
export const EX: V3 = [-0.8 / l, 0.02 / l, 0.6 / l];
export const STEEL: V3 = [1.1, 1.03, 0.92], COP: V3 = [1.5, 0.74, 0.36], VER: V3 = [0.3, 1.05, 0.84];
const { cos, sin, sqrt, pow, abs, floor } = Math;
const unit = (a: V3): V3 => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };

/* Round the middle of each engine, with the way they look as z. kind 0: what stands still · 1: what turns · 3: what comes out */
export function* engines(G: Geo, r: () => number, nz: (x: number, y: number, z: number) => number): Generator<undefined, void> {
  for (const e of [0, 1]) {
    const M = e ? COP : STEEL, aux = e ? 1 : 0.1, put = (x: number, y: number, z: number, n: V3, c: V3, s: number, k: number) => G.pt(x, y, z, c, s, k, r(), aux, ...n);
    // the lip and the cowling
    for (let i = 0; i < 17000; i++) {
      const a = r() * 6.283, b = r() * 6.283, R = 138 + 11 * cos(b) * (1 + 0.2 * sin(b));
      put(cos(a) * R, sin(a) * R, 46 + 15 * sin(b), [cos(a) * cos(b), sin(a) * cos(b), sin(b)], mul(M, 0.5), 1.2, 0);
    }
    yield;
    for (let i = 0; i < 20000; i++) {
      const z = 44 - r() * 290, t = (44 - z) / 290, R = 149 + 10 * sin(t * 3.1) - 46 * t * t, a = r() * 6.283, seam = abs(((t * 7) % 1) - 0.5) > 0.475 || abs((((a / 6.283) * 18) % 1) - 0.5) > 0.488;
      put(cos(a) * R, sin(a) * R, z, [cos(a), sin(a), 0.12 - 0.4 * t], mul(e && nz(a * 3, z * 0.02, 1) > 0.62 ? mix3(COP, VER, 0.75) : M, seam ? 0.75 : 0.27 + 0.2 * nz(a * 6, z * 0.03, 4)), 1.2, 0);
    }
    yield;
    for (let k = 0; k < 7; k++) for (let i = 0; i < 620; i++) {
      const t = (k + 0.5) / 7, z = 44 - t * 290, R = 151 + 10 * sin(t * 3.1) - 46 * t * t, a = (i / 620) * 6.283;
      put(cos(a) * R, sin(a) * R, z, [cos(a), sin(a), 0.2], mul(M, 0.55), 1.25, 0);
    }
    // the big fan
    const blades = e ? 22 : 26;
    for (let k = 0; k < blades; k++) {
      if (k === 13) yield;
      const th = (k / blades) * 6.283;
      for (let i = 0; i < 1250; i++) {
        const s = pow(r(), 0.75), u = r() - 0.5, w = 16 + 24 * s, tau = 0.42 + 0.72 * s, R = 32 + s * 99, a = th + 0.16 * s * s, x = -sin(a), y = cos(a), edge = abs(u) > 0.47 || s > 0.985, tg = u * w * cos(tau);
        put(cos(a) * R + x * tg, sin(a) * R + y * tg, 18 + u * w * sin(tau) + 5 * (1 - 4 * u * u), unit([-x * sin(tau) + cos(a) * 0.15, -y * sin(tau) + sin(a) * 0.15, cos(tau)]), mul(M, edge ? 1 : 0.4), 1.2, 1);
      }
    }
    yield;
    // the nose with its spiral
    for (let i = 0; i < 4600; i++) {
      const t = sqrt(r()), a = r() * 6.283, R = 31 * t, turn = a / 6.283 + t * 1.35, mark = abs(turn - floor(turn) - 0.5) < 0.1;
      put(cos(a) * R, sin(a) * R, 62 - 34 * t * t, unit([cos(a) * t, sin(a) * t, 0.75]), mul(mark ? (e ? VER : [1.6, 0.72, 0.26]) : M, mark ? 1 : 0.42), 1.2, 1);
    }
    // the stages behind it
    for (let g = 0; g < 5; g++) {
      const far = 116 - g * 13, z = -34 - g * 38, n = 34 + g * 4;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283;
        for (let i = 0; i < 46; i++) { const R = 26 + (far - 26) * r(), u = (r() - 0.5) * 8 * 0.7; put(cos(a) * R - sin(a) * u, sin(a) * R + cos(a) * u, z + u, unit([sin(a) * 0.7, -cos(a) * 0.7, 0.7]), mul(M, 0.4), 1.15, 1); }
      }
    }
    for (let i = 0; i < 9000; i++) G.pt(0, 0, 0, mul(e ? [1.5, 0.62, 0.22] : [1.35, 1.12, 0.8], 0.3), 1.2 + r() * 1.3, 3, r(), aux);
    yield;
  }
}
