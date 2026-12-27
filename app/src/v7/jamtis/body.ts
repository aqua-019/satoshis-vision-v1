/**
 * Jamtis: the lock. A ring of letters for each character that people compare, and the frame in which they turn. The page of all
 * five shows it small, so it has a file of its own. Ported line by line from docs/v7-mockups/pages/src/protocols/30-jamtis.js.
 */
import { glyph, mul } from "@/stage/geo";
import type { Geo, V3 } from "@/stage/types";
import type { Lock } from "./lock";

export const M: V3 = [0.3, 1, 0.62], D: V3 = [0.1, 0.42, 0.3];
const T: V3 = [0.62, 1.25, 0.92], PART: V3[] = [[1.55, 1.3, 0.98], [0.34, 1.12, 0.68], [0.62, 0.86, 1.3]];

const wide = (n: number) => (n - 1) * 41 + (Math.ceil(n / 5) - 1) * 30;
/** Where the rings stand, in groups of five, and how big they are: the lock never gets wider than with thirty of them. */
export function lay(n: number): { k: number; R: number; x: (i: number) => number } {
  const k = Math.min(1, wide(30) / wide(n));
  return { k, R: 118 * k, x: (i) => k * ((i - (n - 1) / 2) * 41 + (Math.floor(i / 5) - (Math.ceil(n / 5) - 1) / 2) * 30) };
}

/**
 * kind 0: the letters · 1: the edges and bodies of the rings, both turn with ring `aux` · 9: the frame.
 * `round` letters stand on a ring, and `letter` says which. The page has them from lock.ts, where a reader can change them;
 * the small lock on the page of all five has any, and does not load that file.
 */
export function* body(G: Geo, r: () => number, { from, to, shown }: Lock, round: number, letter: (ring: number, k: number) => string): Generator<undefined, void> {
  const { k: z, R, x } = lay(shown || 30), turn = 6.283;
  for (let i = 0; i < shown; i++) {
    const x0 = x(i), col = PART[i < from ? 0 : i < to ? 1 : 2], S = 33 * z;
    for (let k = 0; k < round; k++) {
      const a0 = (-k / round) * turn;
      for (const [gx, gy, al] of glyph(letter(i, k), 26)) for (let d = 0; d < 2; d++) {
        const y = gy * S + (r() - 0.5) * 0.6, q = R + (d ? -1.6 : 0), a = a0 + y / R;
        G.pt(x0 + gx * S * 1.02, q * Math.sin(a), q * Math.cos(a), mul(col, al * (d ? 0.35 : 0.9)), 1.12, 0, r(), i);
      }
    }
    for (const s of [-1, 1]) for (let k = 0; k < 260; k++) {
      const a = (k / 260) * turn;
      G.pt(x0 + s * 18.2 * z, Math.sin(a) * R * 1.015, Math.cos(a) * R * 1.015, mul(col, 0.34), 0.95, 1, r(), i);
    }
    for (let k = 0; k < 1500; k++) {
      const a = r() * turn, f = r() * 2 - 1;
      G.pt(x0 + f * 17.6 * z, Math.sin(a) * R * 0.985, Math.cos(a) * R * 0.985, mul(col, 0.1 + 0.16 * Math.pow(r(), 3)), 1.35, 1, r(), i);
    }
    for (let k = 0; k < round; k++) for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
      const a = ((k + 0.5) / round) * turn;
      G.pt(x0 + s * (18.2 - j * 1.1) * z, Math.sin(a) * R * 1.02, Math.cos(a) * R * 1.02, mul(col, 0.5), 0.9, 1, r(), i);
    }
    yield;
  }

  // the frame: rails, end caps, the reading window
  const l = x(0) - 46, e = x((shown || 30) - 1) + 46;
  for (const a of [0.62, -0.38, 2.2, -2, 3.1]) for (let i = 0; i < 900; i++) G.pt(l + ((e - l) * i) / 900, Math.sin(a) * R * 1.17, Math.cos(a) * R * 1.17, mul(M, 0.3), 1, 9, r());
  for (const c of [l, e]) for (let k = 0; k < 7; k++) {
    const q = R * (1.17 - k * 0.15);
    for (let i = 0; i < 460; i++) { const a = (i / 460) * turn; G.pt(c + (c < 0 ? -1 : 1) * k * 5, Math.sin(a) * q, Math.cos(a) * q, mul(M, 0.42 - 0.03 * k), 1.05, 9, r()); }
  }
  for (let i = 0; i < 5200; i++) {
    const s = r() < 0.5 ? -1 : 1, a = r() * turn, q = R * 1.12 * Math.sqrt(r());
    G.pt((s < 0 ? l : e) + s * (6 + 22 * (1 - q / R)), Math.sin(a) * q, Math.cos(a) * q, mul(D, 0.5 + r() * 0.6), 1.1, 9, r());
  }
  for (const y of [-23, 23]) for (let i = 0; i < 1500; i++) G.pt(l + ((e - l) * i) / 1100, y * z, R * 1.075, mul(T, 0.62), 1.05, 9, r());
  yield;
}
