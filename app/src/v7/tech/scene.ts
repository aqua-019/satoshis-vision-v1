/**
 * Tech: one payment of 1,533 bytes. One tower is one byte, and its height is the byte's value: packed as
 * it is sent, or taken apart into four layers, one for each question.
 * Ported line by line from docs/v7-mockups/pages/src/monero/30-tech.js.
 */
import { hexl, mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import type { Shown } from "../overview/shared/Standstill";
import type { Part } from "./bytes";

/** What the page gives to the picture: the bytes in the order in which they travel, each run with its part and how bright it is. */
export interface Payment extends Partial<Shown> {
  runs: readonly (readonly [part: Part, shade: number, values: readonly number[]])[];
}

/** From one byte to the next, and how many stand in a row of a layer. */
const P = 14.6, W: Record<Part, number> = { s: 38, a: 38, r: 38, o: 21 };
const ID: Record<Part, number> = { s: 0, a: 1, r: 2, o: 3 }, ROWS: Record<Part, number> = { s: 18, a: 19, r: 3, o: 1 };
const HEIGHT: Record<Part, number> = { s: -190, a: -40, r: 112, o: 196 };
const LIGHT: Record<Part, V3> = { s: hexl("#B99BFF", 1.5), a: hexl("#FFC46B", 1.5), r: hexl("#6FE8C4", 1.5), o: hexl("#F5EFE6", 1.5) };

/* a[0]: together or apart · a[4..7]: how much one part is lit · a[8]: how much any is.
   kind 0: the towers, their place in the block in q, aux is the part · 1: the light on the floor under them ·
   2: threads from layer to layer · 3: dust · 4: the ground, and stars */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.40*sin(u_t*(.5+1.5*fract(seed*7.3))+seed*60.)*u_mo; float m=u_a[0];
  if(kind<1.5){ float k=clamp(m*1.7-.7*fract(seed*13.7),0.,1.); k=k*k*(3.-2.*k); vec3 A=q; vec3 mid=mix(A,p,k); mid.y+=sin(k*3.1416)*34.*(fract(seed*5.3)-.3); p=mid;
    float sc=mod(u_t*70.,900.)-260.; float s=gs(p.y-sc,11.); float s2=gs(mod(p.x+p.z*.6+u_t*90.+aux*170.,760.)-380.,16.)*.7; float v=.62+.55*fract(seed*31.7);
    float lit=u_a[4+int(aux+.5)]; c*=(kind<.5?1.:.30)*v*(.75+.4*tw)*(1.+3.*s*m+1.8*s2)*(1.+lit*1.5)*mix(1.,.30,u_a[8]*(1.-lit)); }
  else if(kind<2.5){ float f=fract(u_t*.22+seed); p.y=mix(p.y,q.y,f); c*=sin(f*3.1416)*m*tw; }
  else if(kind<3.5){ p+=vec3(sin(u_t*.07+seed*40.),cos(u_t*.05+seed*31.),sin(u_t*.06+seed*17.))*14.; c*=tw; }
  else { c*=.4+.8*tw; }
}`;

export default (): Scene<Payment | undefined> => {
  let was = -1;

  function* build(G: Geo, data?: Payment): Generator<void> {
    const r = rng(1533), foot: [x: number, y: number, z: number, part: Part][] = [], so = { s: 0, a: 0, r: 0, o: 0 };
    let n = 0;
    for (const [part, shade, values] of data?.runs ?? []) for (const value of values) {
      const i = so[part]++, w = W[part], x = ((i % w) - (w - 1) / 2) * P, z = (Math.floor(i / w) - (ROWS[part] - 1) / 2) * P, y = HEIGHT[part];
      // together: one block of four layers
      const k = n++, L = Math.floor(k / 384), q = k % 384, X = ((q % 24) - 11.5) * P, Z = (Math.floor(q / 24) - 7.5) * P, Y = (L - 1.5) * P * 1.9;
      const h = 4 + (value / 255) * 40, seed = r(), col = mul(LIGHT[part], shade * 0.6), hw = P * 0.33;
      foot.push([x, y, z, part]);
      const put = (a: number, up: number, b: number, bright: number, size: number, kind: number) =>
        G.pt(x + a * hw, y + up, z + b * hw, mul(col, bright), size, kind, seed, ID[part], X + a * hw, Y + up * 0.5, Z + b * hw);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const m = Math.max(2, Math.round(h / 3.2));
        for (let e = 0; e < m; e++) put(a, (e / m) * h, b, 0.35 + (0.55 * e) / m, 1.3, 0);
      }
      for (let e = 0; e < 30; e++) {
        const s = r() * 4, t = r() * 2 - 1;
        put(s < 1 ? t : s < 2 ? t : s < 3 ? -1 : 1, h, s < 1 ? -1 : s < 2 ? 1 : t, 1.25, 1.5, 0);
      }
      for (let e = 0; e < 12; e++) put(r() * 2 - 1, h, r() * 2 - 1, 0.95, 1.9, 0);
      for (let e = 0; e < 9; e++) put(r() * 2 - 1, 0, r() * 2 - 1, 1.1, 2.6, 1);
      if (k % 24 === 0) yield;
    }

    // threads from one layer to another
    for (let i = 0; foot.length && i < 2600; i++) {
      const a = foot[Math.floor(r() * foot.length)], b = foot[Math.floor(r() * foot.length)];
      if (a[3] === b[3] || Math.hypot(a[0] - b[0], a[2] - b[2]) > 120) continue;
      G.pt(a[0], a[1], a[2], mul(LIGHT[a[3]], 0.55), 1.6, 2, r(), 0, 0, b[1], 0);
    }
    yield;
    // the ground, the dust and the stars
    for (let i = 0; i < 20000; i++) {
      const a = r() * 6.283, R = 120 + Math.pow(r(), 0.6) * 900;
      G.pt(Math.cos(a) * R, -262 + (r() - 0.5) * 4, Math.sin(a) * R, mul([0.5, 0.42, 0.34], 0.14 * Math.exp(-R / 520) + 0.02), 1.3, 4, r(), 0);
      if (i % 4000 === 0) yield;
    }
    for (let i = 0; i < 3200; i++) G.pt((r() - 0.5) * 1500, (r() - 0.5) * 760, (r() - 0.5) * 1100, mul(mix3([0.9, 0.72, 0.45], [0.55, 0.5, 0.9], r()), 0.05 + 0.1 * r()), 1.4 + r() * 3, 3, r(), 0);
    yield;
    for (let i = 0; i < 3600; i++) G.pt((r() - 0.5) * 4400, (r() - 0.35) * 2400, -1700 - r() * 700, mul(mix3([1, 0.92, 0.82], [0.75, 0.85, 1.2], r()), 0.11 + 1.1 * Math.pow(r(), 10)), 1.5 + r() * 2, 4, r(), 0);
  }

  return {
    cap: 220000,
    still: 9,
    cam: { yaw: -0.62, pitch: 0.46, d: 1190, tx: -112, ty: 16, tz: 0, fov: 34 },
    glsl,
    build,
    state(v, a, set, data) {
      const mode = data?.mode ?? set.mode ?? 1, lit = set.lit ?? -1;
      // the first picture is the one that the still showed. From there it goes .05 of the way in each sixtieth of a second, and a light .12
      const n = v.moving && was >= 0 ? Math.max(0, v.t - was) * 60 : Infinity;
      const to = (i: number, goal: number, part: number) => { a[i] = n === Infinity ? goal : a[i] + (goal - a[i]) * (1 - (1 - part) ** n); };
      was = v.t;
      to(0, mode ? 1 : 0, 0.05);
      for (let i = 0; i < 4; i++) to(4 + i, i === lit ? 1 : 0, 0.12);
      to(8, lit < 0 ? 0 : 1, 0.12);
      const back = data?.back ?? 1;
      return {
        exp: 1.08, ap: 5, focus: 1130 * back, fog: [2200 * back, 4400 * back], bloom: 1.06,
        cam: { ...this.cam, d: this.cam.d * back, oy: back > 1 ? 0.16 : 0, yaw: -0.62 + Math.sin(v.t * 0.11) * 0.34, pitch: 0.46 + Math.sin(v.t * 0.07) * 0.06 },
        glow: [[0.62, 0.5, 2.6, 2.6, [0.05, 0.032, 0.016]], [0.62, 0.74, 2.8, 2.6, [0.026, 0.014, 0.052]], [0.62, 0.22, 3, 3, [0.006, 0.028, 0.022]]],
        bg: [0.0105, 0.009, 0.013],
      };
    },
    places: {
      who: () => [-268, -172, 70],
      much: () => [276, -16, 20],
      whom: () => [270, 132, 0],
      open: () => [-60, 206, 0],
    },
  };
};
