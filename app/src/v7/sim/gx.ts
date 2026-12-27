/**
 * What the scenes of the simulators share, taken over from docs/v7-mockups/pages/src/sims/05-frame.js
 * with the same names, so that a scene can be ported line by line. The order of the random numbers is
 * the mockup's.
 */
import { hexl, mix3, mul } from "@/stage/geo";
import type { Geo, V3, View } from "@/stage/types";

type Rnd = () => number;

/** For the shader: `glsl: GX + "void scene(…"`. Also there is what the engine gives: u_t, u_a, u_eye, h1, rot, bez, gs. */
export const GX = `
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float twk(float s){return .74+.46*sin(u_t*(.6+1.7*fract(s*7.3))+s*60.)*u_mo;}
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
`;

/** Violet, orange, white, blue, green, amber, red, cyan: as light. */
export const VI = hexl("#B99BFF", 1.5), GO: V3 = [1.7, 0.88, 0.32], WH: V3 = [1, 0.96, 0.9], BL = hexl("#7FC4FF", 1.5),
  GN = hexl("#8CFFB8", 1.5), AM = hexl("#FFC46B", 1.5), RD = hexl("#FF5B72", 1.4), CY = hexl("#6FD8FF", 1.5);

/** On a ball, in a ball, on a disc. */
export const onb = (r: Rnd, R: number): V3 => { const h = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - h * h); return [Math.cos(a) * q * R, h * R, Math.sin(a) * q * R]; };
export const inb = (r: Rnd, R: number): V3 => onb(r, R * Math.cbrt(r()));
export const dsc = (r: Rnd, R: number): [number, number] => { const a = r() * 6.2832, q = Math.sqrt(r()) * R; return [Math.cos(a) * q, Math.sin(a) * q]; };
export const nrm = (v: V3): V3 => mul(v, 1 / (Math.hypot(...v) || 1));

/** Stars far behind. `kind` is the scene's own number for what only glimmers. */
export function stars(G: Geo, r: Rnd, kind: number, n = 6000, o: { z?: number; w?: number; y?: number; h?: number } = {}): void {
  for (let i = 0; i < n; i++) {
    const z = -(o.z || 3600) - r() * 500;
    G.pt((r() - 0.5) * (o.w || 7600), (o.y || -900) + r() * (o.h || 3400), z, mul(mix3([1, 0.93, 0.86], [0.76, 0.87, 1.2], r()), 0.14 + 1.5 * Math.pow(r(), 9)), 2.4 + r() * 3, kind, r(), 0);
  }
}

/** A line of grains from a to b. */
export function seg(G: Geo, r: Rnd, a: V3, b: V3, n: number, c: V3 | ((f: number) => V3), size: number, kind: number, aux = 0, jit = 0): void {
  for (let i = 0; i < n; i++) {
    const f = i / n;
    G.pt(
      a[0] + (b[0] - a[0]) * f + (r() - 0.5) * jit, a[1] + (b[1] - a[1]) * f + (r() - 0.5) * jit, a[2] + (b[2] - a[2]) * f + (r() - 0.5) * jit,
      typeof c === "function" ? c(f) : c, size, kind, r(), aux, f, 0, 0,
    );
  }
}

/** The edges of a box, its corner at x, y, z. */
export function cage(G: Geo, r: Rnd, x: number, y: number, z: number, w: number, h: number, d: number, n: number, c: V3 | ((f: number) => V3), size: number, kind: number, aux = 0): void {
  for (const i of [0, 1]) for (const j of [0, 1]) for (const [a, b] of [
    [[x, y + i * h, z + j * d], [x + w, y + i * h, z + j * d]],
    [[x + i * w, y, z + j * d], [x + i * w, y + h, z + j * d]],
    [[x + i * w, y + j * h, z], [x + i * w, y + j * h, z + d]],
  ] as [V3, V3][]) seg(G, r, a, b, n, c, size, kind, aux);
}

/**
 * Toward a goal, a little in each picture (the mockup's `to`). `s` is the part of the way for one picture
 * of 60 in a second, and it takes as long on a screen with 30 or 120. A value that is new, and every value
 * of a single picture, is at its goal at once.
 *
 *   const g = glide();
 *   state(v, a, set) { const dt = g.begin(v); a[0] = g.to("open", set.open ?? 0, 0.05); … }
 */
export function glide() {
  const now: Record<string, number> = {};
  let last = NaN, dt = 0, jump = true;
  return {
    /** First in `state`. It gives the seconds since the last picture. */
    begin(v: View): number { jump = !v.moving; dt = v.t >= last ? Math.min(v.t - last, 0.4) : 0; last = v.t; return dt; },
    to: (key: string, goal: number, s = 0.08): number => (now[key] = jump || !(key in now) ? goal : now[key] + (goal - now[key]) * (1 - (1 - s) ** (dt * 60))),
  };
}
