/**
 * FCMP++: the sea of outputs, and the tree that stands on all of them. The page of all five shows it small, so it has a file
 * of its own. Ported line by line from docs/v7-mockups/pages/src/protocols/10-fcmp.js.
 */
import { clamp, mix3, mul, noise3, strand } from "@/stage/geo";
import type { Geo, V3 } from "@/stage/types";

export const L: V3 = [0.8, 0.66, 1.15];
const W: V3 = [0.47, 0.31, 1], H: V3 = [1.15, 0.92, 1.2], WARM: V3 = [1.5, 0.72, 0.62], BLUE: V3 = [0.2, 0.22, 1];

/* kind 0: the sea, so many dots · 1: the branches of the tree · 2: its knots · 9: the root */
export function* body(G: Geo, r: () => number, dots: number): Generator<undefined, void> {
  const nz = noise3(3);
  const rd = (x: number, z: number, k: number, o: number) => 1 - Math.abs(2 * nz(x * k + o, o * 1.7, z * k) - 1);
  const web = (x: number, z: number) => {
    const wx = x + 90 * (nz(x * 0.004, 2, z * 0.004) - 0.5), wz = z + 90 * (nz(x * 0.004, 8, z * 0.004) - 0.5);
    const a = rd(wx, wz, 0.005, 9), b = rd(wx, wz, 0.0125, 3), c = rd(x, z, 0.029, 6);
    return Math.pow(a, 9) * 0.62 + Math.pow(a, 2.5) * Math.pow(b, 8) * 0.75 + b * Math.pow(c, 9) * 0.2;
  };
  for (let n = 0; n < dots;) {
    const z = 660 - Math.pow(r(), 1.5) * 3500, sp = 700 + (660 - z) * 0.92, x = (r() * 2 - 1) * sp + 60, v = web(x, z);
    if (r() > v * 1.55 + 0.055) continue;
    const s = r(), k = clamp(v * 1.25);
    G.pt(x, (r() - 0.5) * (4 + 12 * k), z, mul(s > 0.985 ? WARM : mix3(mix3(BLUE, W, r()), s > 0.8 ? H : L, k * 0.8), 0.3 + 0.34 * k), 1 + r() * 0.8 + k * 0.35, 0, s);
    if (!(++n % 400)) yield;
  }

  // the tree: 1, 6, 36, 216, and the leaves
  const root: V3 = [180, 560, -140];
  const ring = (k: number, R: number, y: number, j: number) => Array.from({ length: k }, (_, i): V3 => {
    const a = i * 2.39996 + 0.4, q = R * Math.sqrt((i + 0.5) / k);
    return [180 + Math.cos(a) * q * 1.18 + (r() - 0.5) * j, y + (r() - 0.5) * j * 0.4, -140 + Math.sin(a) * q + (r() - 0.5) * j];
  });
  const lv = [[root], ring(6, 105, 452, 4), ring(36, 300, 322, 8), ring(216, 640, 172, 14), ring(2600, 1180, 0, 22)];
  const near = (p: V3, all: V3[]) => {
    let b = 0, m = 1e9;
    for (let i = 0; i < all.length; i++) { const d = (all[i][0] - p[0]) ** 2 + (all[i][2] - p[2]) ** 2; if (d < m) { m = d; b = i; } }
    return all[b];
  };
  const cnt = [0, 70, 54, 36, 21], si = [0, 2.5, 1.8, 1.35, 1.1], br = [0, 1.5, 1, 0.78, 0.62];
  for (let l = 1; l < 5; l++) for (const c of lv[l]) {
    const p = near(c, lv[l - 1]), s = r(), m: V3 = [c[0] * 0.72 + p[0] * 0.28, c[1] + (p[1] - c[1]) * 0.72, c[2] * 0.72 + p[2] * 0.28];
    strand(G, (f) => {
      const u = 1 - f;
      return [c[0] * u * u + m[0] * 2 * u * f + p[0] * f * f, c[1] * u * u + m[1] * 2 * u * f + p[1] * f * f, c[2] * u * u + m[2] * 2 * u * f + p[2] * f * f];
    }, cnt[l], (f) => mul(mix3(W, H, 0.25 + (0.6 * (4 - l + f)) / 4), br[l]), si[l], 1, s, { line: l < 4 });
    yield;
  }
  for (let l = 1; l < 4; l++) for (const c of lv[l]) {
    const k = [0, 420, 120, 30][l], R = [0, 15, 8, 4.6][l], s = r();
    for (let i = 0; i < k; i++) {
      const a = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h);
      G.pt(c[0] + Math.cos(a) * q * R, c[1] + h * R * 0.7, c[2] + Math.sin(a) * q * R, mul(H, 0.5), 1.2, 2, s);
    }
    G.pt(...c, mul(H, [0, 2.6, 1.7, 1][l]), [0, 13, 8, 5][l], 2, s);
    yield;
  }
  for (let i = 0; i < 5200; i++) {
    const a = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), R = 30 * Math.pow(r(), 0.42);
    G.pt(root[0] + Math.cos(a) * q * R, root[1] + h * R, root[2] + Math.sin(a) * q * R, mul(H, 0.55), 1.35, 9, r());
  }
  G.pt(...root, [3, 2.6, 3.6], 34, 9, 0.5);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 420; i++) {
    const a = (i / 420) * 6.283, R = 52 + k * 22;
    G.pt(root[0] + Math.cos(a) * R, root[1] + Math.sin(a * 2 + k) * 4 + (k - 1) * 3, root[2] + Math.sin(a) * R, mul(L, 0.42 - 0.1 * k), 1.3, 9, r());
  }
}
