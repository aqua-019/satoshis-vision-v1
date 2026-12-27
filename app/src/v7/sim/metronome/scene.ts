/**
 * Metronome: the arm keeps a beat of two minutes, and with each beat an even line runs over the ground.
 * The blocks come when they are found.
 * Ported from docs/v7-mockups/pages/src/sims/70-metronome.js. From the page comes `set.fast` (1: fast).
 * What it hears goes back to the page as `places.heard`.
 */
import { Camera } from "@/stage/camera";
import { mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, onb, stars } from "../gx";
import { listen } from "./beat";

export default (): Scene => {
  const g = glide(), b = listen();
  /** In beats. The still is this moment. */
  let now = 0.82;
  const cam = Camera({ yaw: -0.62, pitch: 0.25, d: 980, tx: 74, ty: -14, tz: 70, fov: 43, ox: 0.15, oy: -0.02 });
  return {
    cap: 135000,
    still: 8,
    cam,
    glsl: GX + `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed);
  if(kind<.5){ c*=(.36+.26*tw)*(1.+.9*u_a[1]*q.x); } // the case
  else if(kind<1.5){ float lag=aux*.030*(1.+u_a[3]); float a=.50*sin((u_a[0]-lag)*3.14159); vec3 l=rz(p,-a); p=l+vec3(0.,-118.,64.); float g=exp(-aux*.20); c*=mix(vec3(1.0,.95,1.1),vec3(.45,.82,1.6),min(1.,aux*.3))*g*(.62+.35*tw)*(aux<.5?1.25:.30); } // the arm, and where it has just been
  else if(kind<2.5){ float z=q.z+fract(u_a[2])*116.; p=vec3(p.x,-196.,z-220.); float f=ss(-900.,-300.,p.z)*(1.-ss(360.,640.,p.z)); float near=exp(-(p.z/40.)*(p.z/40.)); c*=vec3(.42,.70,1.35)*(.5+.4*tw)*f*(1.+near); } // an even line for each beat
  else if(kind<3.5){ int k=int(aux+.5); float z=u_a[16+k]; float on=step(-9000.,z); float br=u_a[40+k]; vec3 l=ry(p*(1.+1.4*br),.35+aux); p=l+vec3(176.,-158.+br*30.,z); float f=(1.-ss(400.,660.,z)); vec3 K=mix(vec3(1.5,.80,.32),vec3(1.9,1.4,.9),br); c*=K*on*f*(.62+.4*tw)*(1.+2.2*br); } // the blocks, when they are found
  else if(kind<4.5){ c*=vec3(1.,1.,1.)*(.3+.4*tw)*exp(-length(p.xz-vec2(0.,40.))/470.); }
  else if(kind<5.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(120), M: V3 = [0.62, 0.74, 1.1], yb = -196, yt = 206, hw = (y: number) => 112 - (66 * (y - yb)) / (yt - yb);
      for (let i = 0; i < 46000; i++) {
        if (i % 5000 === 0) yield;
        const y = yb + (yt - yb) * r(), w = hw(y), f = Math.floor(r() * 4), u = r() * 2 - 1, e = Math.abs(u) > 0.955;
        const p = f < 2 ? [u * w, y, (f ? 1 : -1) * w * 0.72] : [(f === 2 ? 1 : -1) * w, y, u * w * 0.72];
        if (f === 1 && Math.abs(u) < 0.42 && y > -150 && y < 176) continue;
        const grain = 0.5 + 0.5 * Math.sin(y * 0.3 + Math.sin(p[0] * 0.05 + f * 2) * 3);
        G.pt(p[0], p[1], p[2], mul(M, e ? 1 : 0.13 + 0.17 * grain), 1.35, 0, r(), 0, e ? 0.4 : 0, 0, 0);
      }
      for (const y of [yb, yt]) for (let i = 0; i < 5200; i++) {
        const w = hw(y), x = (r() * 2 - 1) * w, z = (r() * 2 - 1) * w * 0.72, e = Math.max(Math.abs(x) / w, Math.abs(z) / (w * 0.72)) > 0.95;
        G.pt(x, y, z, mul(M, e ? 1.1 : 0.24), 1.35, 0, r(), 0, 0, 0, 0);
      }
      yield;
      // the slot that the arm swings before, its marks, and four feet
      for (let i = 0; i < 4200; i++) { r(); const y = -150 + 326 * r(), s = r() < 0.5 ? -1 : 1; G.pt(s * hw(y) * 0.42, y, hw(y) * 0.72, mul(M, 0.95), 1.4, 0, r(), 0, 0.5, 0, 0); }
      for (let k = 0; k < 26; k++) for (let i = 0; i < 60; i++) { const y = -120 + k * 11.4; G.pt((r() * 2 - 1) * (k % 5 ? 7 : 16), y, hw(y) * 0.72 - 7, mul([1, 0.86, 0.6], 0.8), 1.4, 0, r(), 0, 0.6, 0, 0); }
      for (const s of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 600; i++) { const p = onb(r, 11); G.pt(s * 98 + p[0], yb - 6 + p[1], z * 70 + p[2], mul(M, 0.5), 1.4, 0, r(), 0); }
      // the arm with its weight, and its trail
      for (let k = 0; k < 24; k++) {
        yield;
        for (let i = 0; i < (k ? 320 : 3000); i++) { const y = r() * 336; G.pt((r() - 0.5) * 4.4, y, (r() - 0.5) * 4.4, [0.62, 0.62, 0.62], 1.4, 1, r(), k); }
        for (let i = 0; i < (k ? 230 : 2600); i++) { const f = r() * 2 - 1, w = 20 - 6 * f, x = (r() * 2 - 1) * w; G.pt(x, 214 + f * 21, (r() < 0.5 ? -1 : 1) * 8, [0.62, 0.62, 0.62], 1.45, 1, r(), k); }
        if (!k) { G.pt(0, 214, 12, [0.36, 0.36, 0.36], 70, 1, 0.5, 0); G.pt(0, 336, 0, [0.9, 0.9, 0.9], 9, 1, 0.5, 0); }
      }
      for (let k = 0; k < 11; k++) for (let i = 0; i < 620; i++) G.pt((r() * 2 - 1) * 470, 0, 0, mul([1, 1, 1], 0.42 + 0.3 * r()), 1.6, 2, r(), 0, 0, 0, -700 + k * 116);
      for (let k = 0; k < 20; k++) {
        if (k % 5 === 0) yield;
        const S = 21;
        for (let i = 0; i < 780; i++) {
          const ed = r() < 0.6, ax = Math.floor(r() * 3), v = [0, 1, 2].map((j) => ((ed ? j === ax : j !== ax) ? (r() * 2 - 1) * S : r() < 0.5 ? -S : S));
          G.pt(v[0], v[1], v[2], mul([1, 1, 1], ed ? 0.66 : 0.2), 1.5, 3, r(), k);
        }
        G.pt(0, 0, 0, [0.2, 0.2, 0.2], 90, 3, 0.5, k);
      }
      for (let i = 0; i < 34000; i++) {
        if (i % 5000 === 0) yield;
        const x = (r() * 2 - 1) * 900, z = (r() * 2 - 1) * 760;
        G.pt(x, -200, z, mul([0.24, 0.36, 0.62], 0.3 + 0.5 * r()), 1.4, 4, r(), 0);
      }
      for (let i = 0; i < 2600; i++) G.pt((r() * 2 - 1) * 900, (r() * 2 - 1) * 420, (r() * 2 - 1) * 560, mul([0.62, 0.84, 1.1], 0.08 + 0.42 * Math.pow(r(), 4)), 1.4 + r() * 1.6, 5, r(), 0);
      stars(G, r, 6, 3200, { z: 3100, y: -200, h: 2500 });
    },
    state(v, a, set) {
      const beats = (set.fast ? 3.2 : 1) / 2.6; // in a second
      now += g.begin(v) * beats;
      for (let i = 0; i < 20 && now >= b.next; i++) b.found();
      // the arm is back after two beats and the lines after one, and a small number stays exact in the shader
      a[0] = now % 2; a[2] = now % 1; a[3] = set.fast ? 1 : 0; a[1] = 0;
      // each block keeps the place that it was given, until the twentieth after it takes it
      a.fill(-9999, 16, 36); a.fill(0, 40, 60);
      b.at.forEach((at, i) => {
        const k = (b.n - b.at.length + i) % 20, age = now - at, lit = Math.exp((-age / beats) * 2.2);
        a[16 + k] = age * 116; a[40 + k] = lit; a[1] = Math.max(a[1], lit);
      });
      return {
        exp: 1.05, ap: 1.9, focus: 960, fog: [2200, 3900], bloom: 0.98,
        cam: { ...cam, yaw: -0.62 + Math.sin(v.t * 0.05) * 0.07 },
        glow: [[0.62, 0.46, 1.7, 1.5, [0.014, 0.026, 0.058]], [0.62, 0.86, 2, 3, [0.038, 0.02, 0.01]]], bg: [0.0064, 0.0076, 0.015],
      };
    },
    places: {
      /** The end of a line, and the block that came last, until it has faded. */
      line: (): V3 => [486, -196, (now % 1) * 116 - 104],
      block: (): V3 | null => { const z = (now - b.at[b.at.length - 1]) * 116; return z < 640 ? [210, -140, z] : null; },
      /** No point of the picture: how many blocks have come, how long the last one took, and all of them together. */
      heard: (): V3 => [b.n, b.last, b.sum],
    },
  };
};
