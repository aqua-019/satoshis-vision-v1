/**
 * Carrot: the door of a vault with its wheel, its keyhole and its slot, and the ring in the wall round it. The page of all five
 * shows it small, so it has a file of its own. Ported line by line from docs/v7-mockups/pages/src/protocols/50-carrot.js.
 */
import { mul, noise3 } from "@/stage/geo";
import type { Geo, V3 } from "@/stage/types";

/** The middle of the door, and the floor. */
export const VC: V3 = [215, 10, 0], VY = -262;
const VR = 236, ST: V3 = [0.62, 0.72, 0.8];
export const SH: V3 = [1, 1.12, 1.2];
const { cos, sin, sqrt } = Math;
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A place in the keyhole, by chance. */
export function inHole(r: () => number): [number, number] {
  for (;;) {
    const x = (r() * 2 - 1) * 13, y = -24 + r() * 43;
    if (Math.hypot(x, y - 7) < 10.5 || (y < 4 && y > -23 && Math.abs(x) < 3.6 + (4 - y) * 0.2)) return [x, y];
  }
}

/* kind 0: the door · 1: its wheel · 3: the keyhole · 10: the slot */
export function* door(G: Geo, r: () => number): Generator<undefined, void> {
  const nz = noise3(4);
  const D = (x: number, y: number, z: number, n: V3, c: V3, s: number, k = 0, b = 0, sd = r()) => G.pt(VC[0] + x, VC[1] + y, z, c, s, k, sd, b, ...n);
  /** `n` points on a ring of radius `R` and thickness `w`, on as much of its round as `turn` says. */
  const ring = (n: number, R: number, w: number, z: number, turn: number, from: number, light: number, k = 0) => {
    for (let i = 0; i < n; i++) { const a = r() * 6.283, b = r() * turn + from, q = R + w * cos(b); D(cos(a) * q, sin(a) * q, z + w * sin(b), [cos(a) * cos(b), sin(a) * cos(b), sin(b)], mul(SH, light), 1.2, k); }
  };
  // the plate, brushed in circles
  for (let i = 0; i < 62000; i++) {
    if (!(i % 9000)) yield;
    const q = VR * sqrt(0.012 + 0.988 * r()), R = Math.round(q / 1.55) * 1.55 + (r() - 0.5) * 0.5, a = r() * 6.283;
    D(cos(a) * R, sin(a) * R, R > 205 ? 20 : R > 150 ? 13 : R > 88 ? 7 : 1, [0, 0, 1], mul(ST, (0.22 + 0.34 * nz(R * 0.35, a * 1.4, 2)) * (R > 205 ? 1.15 : 1)), 1.15, 0, 1);
  }
  // the steps between its plates
  for (const [R, w, z] of [[236, 9, 18], [205, 5, 17], [150, 5, 11], [88, 5, 5]]) { yield; ring(R * 42, R, w, z, 3.4, -0.2, 0.62); }
  // bolts
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * 6.283, x = cos(a) * 221, y = sin(a) * 221;
    for (let i = 0; i < 230; i++) { const b = r() * 6.283, h = r(), q = sqrt(1 - h * h); D(x + cos(b) * q * 8, y + sin(b) * q * 8, 20 + h * 7, [cos(b) * q, sin(b) * q, h], mul(SH, 0.62), 1.15); }
  }
  // teeth
  for (let k = 0; k < 40; k++) for (let i = 0; i < 170; i++) {
    const u = (r() - 0.5) * 0.085, R = 247 + r() * 17, t = (k / 40) * 6.283 + u, f = r() < 0.5;
    D(cos(t) * R, sin(t) * R, f ? 16 : 16 - r() * 26, f ? [0, 0, 1] : [cos(t), sin(t), 0], mul(SH, f ? 0.36 : 0.5), 1.15);
  }
  yield;
  // the wheel
  ring(9500, 116, 7.5, 62, 6.283, 0, 0.66, 1);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * 6.283 + 0.314;
    for (let i = 0; i < 2300; i++) {
      const s = 34 + r() * 112, b = r() * 6.283, w = s > 124 ? 6.8 : 5.2, n = unit([-sin(a) * cos(b), cos(a) * cos(b), sin(b)]);
      D(cos(a) * s + n[0] * w, sin(a) * s + n[1] * w, 60 + n[2] * w - (s < 60 ? (60 - s) * 0.6 : 0), n, mul(SH, 0.66), 1.2, 1);
    }
    for (let i = 0; i < 620; i++) { const v = unit([r() - 0.5, r() - 0.5, r() - 0.5]); D(cos(a) * 150 + v[0] * 11, sin(a) * 150 + v[1] * 11, 60 + v[2] * 11, v, mul(SH, 0.72), 1.2, 1); }
  }
  yield;
  // the lock and its keyhole
  ring(5200, 33, 6, 38, 1.57, 0, 0.7);
  for (let i = 0; i < 4200; i++) { const [x, y] = inHole(r); D(x, y, 34 + (r() - 0.5) * 2, [0, 0, 1], mul([1, 1.75, 2.1], 0.62), 1.5, 3); }
  // the slot for new addresses
  for (let i = 0; i < 1700; i++) D((r() * 2 - 1) * 42, -118 + (r() - 0.5) * 5, 16, [0, 0, 1], mul([1.35, 1.5, 1.55], 0.55), 1.3, 10);
  for (let i = 0; i < 900; i++) { const s = r() * 4, x = s < 2 ? -46 + 92 * r() : s < 3 ? -46 : 46, y = s < 1 ? -111 : s < 2 ? -125 : -125 + 14 * r(); D(x, y, 17, [0, 0.5, 0.8], mul(SH, 0.55), 1.2); }
}

/** Kind 8: the ring in the wall, and its rivets. */
export function frame(G: Geo, r: () => number): void {
  for (const [R, n] of [[272, 1900], [281, 1900], [306, 2100]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, y = VC[1] + sin(a) * R;
    if (y > VY) G.pt(VC[0] + cos(a) * R, y, 4, mul(SH, R > 300 ? 0.26 : 0.44), 1.2, 8, r());
  }
  for (let k = 0; k < 44; k++) {
    const a = (k / 44) * 6.283, x = VC[0] + cos(a) * 294, y = VC[1] + sin(a) * 294;
    if (y >= VY + 6) for (let i = 0; i < 46; i++) { const b = r() * 6.283, q = sqrt(r()) * 4.6; G.pt(x + cos(b) * q, y + sin(b) * q, 6, mul(SH, 0.34), 1.15, 8, r()); }
  }
}
