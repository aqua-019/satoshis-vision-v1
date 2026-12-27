/**
 * Skyline: a town at a river by night, a house for each pool, and in it a lit window for each of its blocks.
 * Ported from docs/v7-mockups/pages/src/sims/85-skyline.js. The houses are the data of the page. From it come
 * also `set.join` (1: the second house stands on the first), `set.pick` and `set.hv` (the house that is asked
 * about, and the one that is pointed at) and `set.dark` (1: nobody says who found the blocks).
 * Its places are `h0` to `h9`, where the names of the houses hang, and `half`.
 */
import { Camera } from "@/stage/camera";
import { clamp, hexl, mix3, mul } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, stars } from "../gx";
import { rng } from "../random";
import { over, type Picture } from "./town";

const W = 82, D = 54, FLOOR = 19;
/**
 * The mockup draws all its random numbers in one row. Here each house and what stands behind it begins at the
 * place in that row where it does for the blocks of 26 Dec 2026: so a new block changes the house that gets it
 * and the one that loses one, and not the whole town.
 */
const START = [0, 25646, 44351, 62209, 76027, 90507, 100399, 109401, 117296, 125207, 136971, 368569];
const from = (k: number) => rng(240 + Math.imul(START[k], 0x6d2b79f5));

export default (): Scene<Picture> => {
  const g = glide(), cam = Camera({ yaw: -0.3, pitch: 0.085, d: 1080, tx: 18, ty: 150, tz: 0, fov: 43, ox: 0.17, oy: -0.02 });
  let now: Picture = { line: [0, 0], houses: [] }, jk = 0, half = 0, end = 470, cut = false, raised: number[] = [];
  return {
    cap: 120000,
    still: 8,
    cam,
    glsl: GX + `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),jn=u_a[0],lit=1.-u_a[9],far=1.-ss(1500.,3000.,length(p-u_eye));
  if(kind<1.5){ float sec=gs(aux-1.,.3); float up=sec*jn; vec3 mv=vec3((u_a[4]-u_a[5])*up,u_a[6]*up+sin(up*3.14159)*60.,(u_a[7]-u_a[8])*up); p+=mv; float hv=gs(aux-u_a[2],.3); float over=ss(u_a[3]-8.,u_a[3]+8.,p.y)*step(aux,1.5)*jn; if(kind<.5){ c*=(.40+.26*tw)*(1.+1.4*hv)*(.45+.55*lit); } else { float bl=.82+.30*sin(u_t*(.5+seed)+seed*50.)*u_mo; c=mix(c,vec3(1.9,.34,.38)*max(c.r,max(c.g,c.b)),over)*bl*(1.+.7*hv)*(1.-.45*(1.-hv)*step(-.5,u_a[2]))*lit; size*=1.+.15*hv; } } // the houses, and a lit window for each block
  else if(kind<2.5){ float bl=step(.5,fract(seed*37.+floor(u_t*.12+seed*9.)*.37)); c*=(.55+.35*tw)*mix(1.,(.2+.9*bl)*lit,q.x)*far; } // the rest of the town
  else if(kind<3.5){ float w=sin(p.x*.05+u_t*1.1+p.z*.03)*sin(p.z*.09-u_t*.8); float d=p.z-150.; p.x+=w*5.; c*=(.35+.5*tw)*(.55+.8*max(0.,w))*exp(-d/330.)*(.35+.65*lit); } // the river, with the lights in it
  else if(kind<4.5){ c*=vec3(1.8,.40,.44)*(.45+.4*tw)*(.35+.9*jn+.35*gs(fract(p.x*.002-u_t*.12)-.5,.08))*lit; p.y=u_a[3]+p.y; } // half of all blocks
  else if(kind<5.5){ float f=fract(seed+u_t*q.x); p.x=mix(-900.,900.,f)*q.y; c*=(.7+.4*tw)*sin(f*3.14159); }
  else { c*=.4+.6*tw; }
}`,
    *build(G, { houses }) {
      for (const [i, { x, h, z, wall, spire, lights }] of houses.entries()) {
        const r = from(i), c = hexl(wall, 1.5), edge = mul(mix3([0.4, 0.44, 0.66], c, 0.35), 0.62), side = mul(mix3([0.24, 0.28, 0.46], c, 0.16), 0.24), roof = mul(mix3([0.6, 0.64, 0.86], c, 0.5), 0.9);
        for (let j = 0, n = 1200 + ((h - 14) / FLOOR) * 150; j < n; j++) {
          const e = r() < 0.36, y = r() * h;
          if (e) { const s = Math.floor(r() * 4); G.pt(x + ((s % 2 ? 1 : -1) * W) / 2, y, z + ((s < 2 ? 1 : -1) * D) / 2, edge, 1.4, 0, r(), i); }
          else { const f = r(); G.pt(f < 0.62 ? x + (r() - 0.5) * W : x + ((r() < 0.5 ? 1 : -1) * W) / 2, y, f < 0.62 ? z + D / 2 : z + (r() - 0.5) * D, side, 1.4, 0, r(), i); }
        }
        for (let j = 0; j < 420; j++) { const t = r() * 4, u = r() - 0.5; G.pt(x + (t < 2 ? u * W : (t < 3 ? -0.5 : 0.5) * W), h, z + (t < 1 ? -0.5 : t < 2 ? 0.5 : u) * D, roof, 1.4, 0, r(), i); }
        if (spire) {
          for (let j = 0; j < 900; j++) { const f = r(), R = 16 * (1 - f); G.pt(x + (r() - 0.5) * 2 * R, h + f * 78, z + (r() - 0.5) * 2 * R, mul(c, 0.5 + 0.5 * f), 1.45, 0, r(), i); }
          G.pt(x, h + 80, z, mul(c, 1.2), 9, 0, 0.5, i);
        }
        yield;
        let b = 0;
        for (const [color, n] of lights) {
          const l = hexl(color, 1.5), grain = mul(l, 0.74), glow = mul(l, 0.17);
          for (let k = 0; k < n; k++, b++) {
            const cx = x - W / 2 + 7 + ((b % 4) + 0.5) * 17, cy = 9 + Math.floor(b / 4) * FLOOR + FLOOR * 0.45, sd = r();
            for (let j = 0; j < 30; j++) G.pt(cx + (r() - 0.5) * 10, cy + (r() - 0.5) * 11, z + D / 2 + 1.5, grain, 1.55, 1, sd, i);
            G.pt(cx, cy, z + D / 2 + 2, glow, 26, 1, sd, i);
          }
        }
        yield;
      }
      // the town behind and around
      const r = from(10);
      for (let i = 0; i < 150; i++) {
        const far = r() < 0.8, x = (r() * 2 - 1) * (far ? 1500 : 900), z = far ? -220 - r() * 1100 : -140 - r() * 60, w = 34 + 50 * r(), h = (26 + 120 * Math.pow(r(), 2)) * (far ? 1.25 : 0.8), n = Math.floor(60 + h);
        for (let j = 0; j < n; j++) { const e = r() < 0.4; G.pt(x + (e ? (r() < 0.5 ? -0.5 : 0.5) : r() - 0.5) * w, r() * h, z, mul([0.26, 0.32, 0.56], e ? 0.5 : 0.2), 1.5, 2, r(), 0, 0, 0, 0); }
        for (let j = 0; j < h * 0.22; j++) G.pt(x + (r() - 0.5) * w * 0.85, r() * h, z + 1, mul(r() < 0.7 ? [1.2, 0.86, 0.5] : [0.6, 0.8, 1.2], 0.5 + 0.4 * r()), 2.2, 2, r(), 0, 1, 0, 0);
        if (i % 25 === 24) yield;
      }
      const seen = houses.map((d) => mul(hexl(d.wall, 1.5), 0.42));
      for (let i = 0; i < 26000; i++) {
        const x = (r() * 2 - 1) * 1300, z = 110 + Math.pow(r(), 1.3) * 520, k = houses.findIndex((d) => Math.abs(x - d.x) < 36), c: V3 = k >= 0 && r() < 0.75 ? seen[k] : [0.16, 0.22, 0.42];
        G.pt(x, -14, z, mul(c, 0.5 + 0.5 * r()), 1.5 + 0.6 * r(), 3, r(), 0);
        if (i % 5000 === 4999) yield;
      }
      const s = from(11);
      for (let i = 0; i < 5200; i++) { const f = s(); if ((f * 70) % 1 > 0.62) continue; G.pt((f * 2 - 1) * 600, (s() - 0.5) * 1.6, 46, [0.75, 0.75, 0.75], 1.5, 4, s(), 0); }
      for (let k = 0; k < 5; k++) for (let i = 0; i < 26; i++) G.pt(0, 330 + k * 52, -300 - k * 120, mul(i % 2 ? [1.6, 0.5, 0.4] : [1.2, 1.2, 1.4], 0.8), 2, 5, (k * 0.23 + i * 0.0009) % 1, 0, 0.012 + 0.006 * k, k % 2 ? -1 : 1, 0);
      yield;
      stars(G, s, 6, 4200, { z: 3200, y: 200, h: 2300 });
    },
    state(v, a, set, data) {
      g.begin(v);
      now = data;
      const { houses: [one, two], houses, line } = data, join = two ? set.join ?? 0 : 0;
      // so far as the mockup steps back for its own town, and further for a taller one
      const top = Math.max(join && line[1] + 39, ...houses.map((_, i) => over(data, i, i === 1 ? join : 0)[1] - 12)), back = g.to("back", Math.max(0, (top - 375) / 242), 0.05), deep = 330 * Math.max(0, back - 1);
      jk = g.to("jk", join, 0.05);
      half = line[0] + (line[1] - line[0]) * jk;
      a[0] = jk; a[2] = (set.hv ?? -9) >= 0 ? set.hv : set.pick ?? -9; a[3] = half; a[4] = one.x; a[5] = two?.x ?? 0; a[6] = one.h; a[7] = one.z; a[8] = two?.z ?? 0;
      // a picture that stands is the one with the lights on
      a[9] = v.moving ? g.to("dark", set.dark ?? 0, 0.03) : 0;
      // so many units the name of a taller house is raised where it would run into that of a lower one: it is 35 pixels high, and a letter takes up to 7.8
      const there: [x: number, y: number, w: number][] = [];
      raised = [];
      for (const i of [...houses.keys()].sort((a, b) => over(data, a)[1] - over(data, b)[1] || houses[b].z - houses[a].z)) {
        const [x, y, z] = over(data, i, i === 1 ? jk : 0), p = v.project([x, y, z]), q = v.project([x, y + 10, z]), w = houses[i].name.length * 3.9;
        if (!p || !q || (i === 0 && jk > 0.5)) continue;
        let to = p[1];
        for (const [x1, y1, w1] of there.sort((a, b) => b[1] - a[1])) if (Math.abs(to - y1) < 37) to -= (to - y1 + 37) * clamp((w + w1 + 12 - Math.abs(p[0] - x1)) / 8, 0, 1);
        there.push([p[0], to, w]);
        raised[i] = ((p[1] - to) / (p[1] - q[1])) * 10;
      }
      // the words at the line of one half stand where there is room for them, and not where the edge above would cut them
      let p = v.project([end = 470, half, 46]);
      while (p && p[0] > v.w - 190 && end > -600) p = v.project([end -= 10, half, 46]);
      cut = !!p && p[1] < 66;
      return {
        exp: 1.05, ap: 1.6, focus: 1040 + deep, fog: [2400 + deep, 4300 + deep], bloom: 0.98,
        cam: { ...cam, yaw: -0.3 + Math.sin(v.t * 0.05) * 0.09, ty: 150 + 96 * back, d: 1080 + 330 * back },
        glow: [[0.62, 0.76, 1.2, 2.4, [0.042, 0.028, 0.052]], [0.62, 0.92, 1.8, 3, [0.034, 0.02, 0.016]]], bg: [0.0064, 0.0074, 0.016],
      };
    },
    places: {
      ...Object.fromEntries(START.slice(0, 10).map((_, i) => [`h${i}`, (): V3 | null => {
        if (!now.houses[i] || (i === 0 && jk > 0.5)) return null;
        const [x, y, z] = over(now, i, i === 1 ? jk : 0);
        return [x, y + (raised[i] ?? 0), z];
      }])),
      half: () => (cut ? null : [end, half, 46]),
    },
  };
};
