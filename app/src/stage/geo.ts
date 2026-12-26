import type { Geo as Points, V3 } from "./types";

/**
 * What a scene builds with, taken over from docs/v7-mockups/pages/kit/gl.js. The names are the same,
 * so that a scene can be ported line by line. The order in which a scene draws its random numbers IS
 * its picture: one call more or less moves every point after it.
 */
export function Geo(cap = 60000): Points {
  let P = new Float32Array(cap * 3), Q = new Float32Array(cap * 3), C = new Float32Array(cap * 3), K = new Float32Array(cap * 4), n = 0;
  const L: number[] = [], T: number[] = [];
  const grow = () => {
    const g = (a: Float32Array, k: number) => { const b = new Float32Array(cap * 2 * k); b.set(a); return b; };
    P = g(P, 3); Q = g(Q, 3); C = g(C, 3); K = g(K, 4); cap *= 2;
  };
  return {
    L, T,
    get n() { return n; },
    get P() { return P; },
    get Q() { return Q; },
    get C() { return C; },
    get K() { return K; },
    pt(x, y, z, c, size = 1, kind = 0, seed = (n * 0.618034) % 1, aux = 0, qx = 0, qy = 0, qz = 0) {
      if (n >= cap) grow();
      P.set([x, y, z], n * 3); Q.set([qx, qy, qz], n * 3); C.set(c, n * 3); K.set([kind, seed, aux, size], n * 4);
      return n++;
    },
    ln(a, b) { L.push(a, b); },
    tri(a, b, c) { T.push(a, b, c); },
  };
}

export const rng = (s: number) => (): number => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const mul = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** "#FF8A6B" as light. */
export const hexl = (h: string, g = 1.6): V3 => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** g) as V3;
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const sm = (a: number, b: number, x: number): number => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** Value noise, for clusters and rough edges. */
export function noise3(seed = 1): (x: number, y: number, z: number) => number {
  const r = rng(seed), p = new Uint8Array(512), v = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const f = (t: number) => t * t * (3 - 2 * t);
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), w = f(y - Y), q = f(z - Z), a = X & 255, b = Y & 255, c = Z & 255;
    const h = (i: number, j: number, k: number) => v[p[p[p[(a + i) & 255] + ((b + j) & 255)] + ((c + k) & 255)]];
    const l = (m: number, n: number, t: number) => m + (n - m) * t;
    return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), w), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), w), q);
  };
}

/** A curve as a string of dots: aux runs 0 to 1 along it. */
export function strand(
  G: Points, fn: (f: number) => V3, n: number, c: V3 | ((f: number) => V3), size: number | ((f: number) => number),
  kind: number, seed: number, opt: { line?: boolean; q?: V3 } = {},
): void {
  let prev = -1;
  for (let i = 0; i <= n; i++) {
    const f = i / n, p = fn(f), col = typeof c === "function" ? c(f) : c, q = opt.q ?? [0, 0, 0];
    const k = G.pt(p[0], p[1], p[2], col, typeof size === "function" ? size(f) : size, kind, seed, f, q[0], q[1], q[2]);
    if (opt.line && prev >= 0) G.ln(prev, k);
    prev = k;
  }
}

/** A letter as dots, sampled from the mono face. The engine has that face before it calls `build`. */
const letters: Record<string, V3[]> = {};
let sheet: HTMLCanvasElement | undefined;
export function glyph(ch: string, rows = 22, font = '500 60px "JetBrains Mono"'): V3[] {
  const key = ch + rows + font;
  if (letters[key]) return letters[key];
  sheet ??= document.createElement("canvas");
  sheet.width = 64; sheet.height = 80;
  const x = sheet.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#000"; x.fillRect(0, 0, 64, 80); x.fillStyle = "#fff";
  x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, 32, 42);
  const d = x.getImageData(0, 0, 64, 80).data, step = 80 / rows, out: V3[] = [];
  for (let r = 0; r < rows; r++) for (let q = 0; q < 64 / step; q++) {
    const px = Math.floor((q + 0.5) * step), py = Math.floor((r + 0.5) * step), a = d[(py * 64 + px) * 4] / 255;
    if (a > 0.35) out.push([(px - 32) / 80, (40 - py) / 80, a]);
  }
  return (letters[key] = out);
}
