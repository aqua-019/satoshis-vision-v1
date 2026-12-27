/**
 * Lighthouse: all the miners as one light that sweeps the sea, and yours beside it. Now and then somebody
 * finds a block. Ported from docs/v7-mockups/pages/src/sims/80-lighthouse.js. From the page comes `set.at`,
 * the place of the slider: the more your computer guesses, the larger and the faster your light.
 */
import { Camera } from "@/stage/camera";
import { mix3, mul, rng } from "@/stage/geo";
import type { Scene } from "@/stage/types";
import { GX, dsc, glide, inb, stars } from "../gx";
import { lcg } from "../random";
import { START } from "./odds";

/** The seconds from one block that is found to the next. */
const PACE = 5.5;
/** How fast your light goes round, in radians a second. */
const pace = (k: number) => 0.16 + k * 1.1;
/** Rough edges for the rocks: `noise3` of @/stage/geo, number for number. All simulators share that file, and from there each of them would load it before its words. */
const noise = (seed: number) => {
  const r = rng(seed), p = new Uint8Array(512), v = new Float32Array(256), f = (t: number) => t * t * (3 - 2 * t), l = (m: number, n: number, t: number) => m + (n - m) * t;
  for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  return (x: number, y: number, z: number): number => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), w = f(y - Y), h = (i: number, j: number, k: number) => v[p[p[p[(X + i) & 255] + ((Y + j) & 255)] + ((Z + k) & 255)]];
    const at = (k: number) => l(l(h(0, 0, k), h(1, 0, k), u), l(h(0, 1, k), h(1, 1, k), u), w);
    return l(at(0), at(1), f(z - Z));
  };
};

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: 0.1, pitch: 0.44, d: 1080, tx: 30, ty: 0, tz: -40, fov: 43, ox: 0.17, oy: -0.06 });
  /** Where your light looks. It is added up from picture to picture: the mockup has time by pace, and there it jumps with every step of the slider. */
  let turn = 8 * pace(START / 100);
  return {
    cap: 330000,
    still: 8,
    cam,
    glsl: GX + `
const vec3 L=vec3(-20.,0.,-120.),Y=vec3(236.,0.,196.);
float wv(vec2 x){ return sin(x.x*.012+x.y*.021-u_t*.95)*3.6+sin(x.x*.031-x.y*.014+u_t*1.3)*2.2; }
float lag(float a,float w,float n){ float k=6.28318/n; return mod(w-a,k); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),w=u_t*1.7,wy=u_a[1]; float far=1.-ss(1500.,2700.,length(p-u_eye));
  if(kind<.5){ vec2 v=p.xz-L.xz; float r=length(v),a=atan(v.x,v.y); p.y+=wv(p.xz); float la=lag(a,w,3.); float arm=exp(-la*3.1)*exp(-r/640.)*ss(20.,90.,r); vec2 y=p.xz-Y.xz; float ry_=length(y),ay=atan(y.x,y.y); float am=exp(-lag(ay,wy,1.)*2.4)*exp(-ry_/(46.+150.*u_a[0]))*ss(6.,20.,ry_)*(.4+.9*u_a[0]); c=c*(.34+.36*tw)*far+vec3(.52,.86,1.7)*arm*(.10+1.0*tw)*q.x+vec3(1.8,.86,.30)*am*(.2+1.1*tw)*q.x; } // the sea under both lights
  else if(kind<1.5){ float a=w+aux*2.0944-q.y; float r=q.x; vec3 D=vec3(sin(a),0.,cos(a)); vec3 P=vec3(L.x,238.,L.z)+D*r; P.y-=r*.22-p.y*(6.+r*.05); p=P; c*=vec3(.62,.92,1.6)*exp(-r/560.)*exp(-q.y*5.)*(.45+.7*tw)*(1.-ss(1500.,2700.,length(P-u_eye))); } // its three beams
  else if(kind<2.5){ float a=wy-q.y; float s=u_a[0]; float r=q.x*(.24+1.0*s); vec3 D=vec3(sin(a),0.,cos(a)); vec3 P=vec3(Y.x,30.+44.*s,Y.z)+D*r; P.y-=r*.30-p.y*(3.+r*.05); p=P; c*=vec3(1.9,.95,.36)*exp(-r/(60.+200.*s))*exp(-q.y*5.)*(.5+.7*tw)*(.35+.9*s); } // yours
  else if(kind<3.5){ vec3 l=p; if(aux>.5){ l*=mix(.22,.42,u_a[0]); l+=Y; } else l+=L; p=l; float side=ss(-.6,1.,q.x); c*=(.40+.26*tw)*(.42+.8*side); } // two towers on their rocks
  else if(kind<4.5){ p=p*(aux>.5?mix(.3,.62,u_a[0]):1.)+(aux>.5?vec3(Y.x,30.+44.*u_a[0],Y.z):vec3(L.x,238.,L.z)); c*=(aux>.5?vec3(1.9,.95,.36)*(.3+.8*u_a[0]):vec3(1.1,1.4,2.0))*(.85+.2*sin(u_t*3.)); } // their lamps
  else if(kind<5.5){ float age=u_a[5]; vec3 B=vec3(u_a[6],0.,u_a[7]); float col=q.x; float al=ss(0.,.1,age)*exp(-age*.55); if(col<.5){ float R=age*150.*(.5+.5*seed); p=B+vec3(cos(p.x)*R,wv(B.xz)+3.,sin(p.x)*R*.9); c*=al*(1.-seed*.5); } else { p=B+vec3(p.x*(1.+2.*q.y),q.y*230.*ss(0.,.5,age),p.z*(1.+2.*q.y)); c*=al*(1.-q.y); } c*=vec3(1.9,1.3,.55)*(.7+.4*tw); } // a block is found
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(204), n3 = noise(14);
      for (let i = 0; i < 150000; i++) {
        if (i % 5000 === 0) yield;
        const a = r() * 6.2832, R = Math.pow(r(), 0.66) * 1350, x = Math.cos(a) * R * 1.15, z = Math.sin(a) * R - 160;
        G.pt(x, 0, z, mul(mix3([0.10, 0.18, 0.40], [0.20, 0.34, 0.62], r()), 0.26 + 0.4 * r()), 1.35 + 0.8 * r(), 0, r(), 0, 0.3 + 0.7 * Math.pow(r(), 2), 0, 0);
      }
      for (let k = 0; k < 3; k++) for (let i = 0; i < 17000; i++) {
        if (i % 5000 === 0) yield;
        G.pt(0, r() + r() - 1, 0, [0.40, 0.40, 0.40], 1.2 + 0.6 * r(), 1, r(), k, 14 + 1250 * Math.pow(r(), 1.3), Math.pow(r(), 2.2) * 0.9, 0);
      }
      for (let i = 0; i < 9000; i++) {
        if (i % 5000 === 0) yield;
        G.pt(0, r() + r() - 1, 0, [0.42, 0.42, 0.42], 1.2 + 0.5 * r(), 2, r(), 0, 4 + 430 * Math.pow(r(), 1.3), Math.pow(r(), 2) * 0.8, 0);
      }
      // the large tower and the small one, each with its rock, its lantern and its lamp
      for (const s of [0, 1]) {
        for (let i = 0; i < 9000; i++) {
          if (i % 5000 === 0) yield;
          const [a, b] = dsc(r, 1), h = Math.max(0, 1 - Math.hypot(a, b)), R = 88 * (0.7 + 0.6 * n3(a * 2 + 5, b * 2 + 5, s));
          G.pt(a * R * 1.2, -6 + Math.pow(h, 0.6) * 32 * (0.6 + 0.8 * n3(a * 5, b * 5, 3)), b * R, mul(s ? [0.52, 0.40, 0.32] : [0.34, 0.40, 0.56], 0.3 + 0.4 * r()), 1.45, 3, r(), s, a, 0, 0);
        }
        for (let i = 0; i < (s ? 9000 : 17000); i++) {
          if (i % 5000 === 0) yield;
          const h = r(), a = r() * 6.2832, R = 27 - 11 * h, band = ((h * 4.4 + a / 6.2832) % 1) < 0.42;
          G.pt(Math.cos(a) * R, 20 + h * 190, Math.sin(a) * R, mul(band ? (s ? [1.1, 0.55, 0.30] : [0.40, 0.62, 1.1]) : [0.86, 0.88, 1.0], 0.34 + 0.36 * r()), 1.35, 3, r(), s, Math.cos(a) * 0.7 + Math.sin(a) * 0.5, 0, 0);
        }
        for (let i = 0; i < 2600; i++) {
          const a = r() * 6.2832, t = r();
          G.pt(Math.cos(a) * (t < 0.6 ? 25 : 15 * (1 - r())), t < 0.6 ? 212 + r() * 4 : 246 + r() * 16, Math.sin(a) * (t < 0.6 ? 25 : 15 * (1 - r())), mul([0.8, 0.84, 1.0], 0.5), 1.35, 3, r(), s, Math.cos(a), 0, 0);
        }
        for (let i = 0; i < 900; i++) G.pt(...inb(r, 11), [0.9, 0.9, 0.9], 1.8, 4, r(), s);
        G.pt(0, 0, 0, [0.8, 0.8, 0.8], 28, 4, 0.5, s); G.pt(0, 0, 0, [0.085, 0.085, 0.085], 270, 4, 0.5, s);
      }
      yield;
      for (let i = 0; i < 2600; i++) G.pt(r() * 6.2832, 0, 0, [0.7, 0.7, 0.7], 1.7, 5, r(), 0, 0, 0, 0);
      for (let i = 0; i < 2200; i++) { const [a, b] = dsc(r, 3); G.pt(a, 0, b, [0.8, 0.8, 0.8], 1.7, 5, r(), 0, 1, r(), 0); }
      stars(G, r, 6, 2600, { z: 2900, y: 200, h: 1800 });
    },
    state(v, a, set) {
      const dt = g.begin(v), k = (set.at ?? START) / 100;
      a[0] = g.to("size", k, 0.12);
      a[1] = turn = v.moving ? (turn + dt * pace(k)) % (2 * Math.PI) : v.t * pace(k);
      // now and then somebody finds one
      const n = Math.floor(v.t / PACE), r = lcg(n * 7919 + 3);
      for (let i = 0; i < 6; i++) r();
      const w = r() * 6.2832, q = 150 + r() * 330;
      a[5] = v.moving ? v.t - n * PACE : 0.9;
      a[6] = v.moving ? -20 + Math.cos(w) * q * 1.1 : 286;
      a[7] = v.moving ? -60 + Math.sin(w) * q * 0.8 : -190;
      return {
        exp: 1.05, ap: 1.5, focus: 1040, fog: [2300, 3900], bloom: 1.0,
        cam: { ...cam, yaw: 0.1 + Math.sin(v.t * 0.045) * 0.08 },
        glow: [[0.60, 0.42, 1.6, 2.2, [0.014, 0.028, 0.066]], [0.74, 0.74, 2.6, 2.4, [0.040, 0.020, 0.008]]], bg: [0.0060, 0.0076, 0.0170],
      };
    },
  };
};
