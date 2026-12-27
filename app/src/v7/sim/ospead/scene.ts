/**
 * Camouflage tailor: a figure whose girth at each height is how often a real coin of that age is spent,
 * and a coat whose girth is how often a decoy of that age is taken. The figure is red where the coat does
 * not cover it.
 * Ported from docs/v7-mockups/pages/src/sims/90-ospead.js. From the page comes `set.s`: the cut, from 0
 * for today's to 1 for the new one.
 */
import { Camera } from "@/stage/camera";
import { clamp, mix3, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, onb, stars } from "../gx";
import { MARKS, N, at, cut, real } from "./tailor";

/** So far to the side, in half heights. It is the mockup's 0.17 of half the width at 1,440 px, and the still lies under the picture at every width. */
const SIDE = (0.17 * 1440) / 846;

/** How high an age stands, from the hem to the neck. */
const Y = (f: number) => -214 + 448 * f;
/** The girth at each step of age: its share, and a little of those beside it. */
const girth = (P: readonly number[]): number[] => Array.from({ length: N + 1 }, (_, i) => {
  let s = 0, w = 0;
  for (let k = -5; k <= 5; k++) { const g = Math.exp((-k * k) / 7); s += P[clamp(i + k, 1, N - 1)] * g; w += g; }
  return 17 + (s / w) * 9.4e3;
});
const figure = girth(real), old = girth(cut(0)), fresh = girth(cut(1));
/** Seven minutes: there today's coat covers least. */
const BARE = at(420), SHOWS = Math.round(BARE * N);

export default (): Scene => {
  const g = glide();
  let s = 0;
  const cam = Camera({ yaw: 0.1, pitch: 0.085, d: 1010, tx: 0, ty: 10, tz: 0, fov: 43 });
  return {
    cap: 340000,
    still: 8,
    cam,
    glsl: GX + `
vec3 way(float t){ float a=t*.85; return vec3(cos(a)*188.,-52.+128.*sin(t*.21),sin(a)*188.); }
float edge(float f,float n){ return pow(max(0.,1.-abs(f)),n); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),s=u_a[0];
  if(kind<.5){ float Rc=mix(q.y,q.z,s),bare=ss(.10,.34,1.-Rc/p.x); float a=q.x+u_t*.10*u_mo; vec3 n=vec3(cos(a),0.,sin(a)); p=vec3(n.x*p.x,p.y,n.z*p.x); vec3 v=normalize(u_eye-p); float f=dot(n,v),rim=edge(f,2.2),front=ss(-.25,.35,f); vec3 cool=vec3(.42,.62,1.30),hot=vec3(1.95,.34,.38); float pl=.86+.22*sin(u_t*2.1-p.y*.05); c*=mix(cool*(.16+.5*rim),hot*(.62+.95*rim)*pl,bare)*(.30+.70*front)*(.72+.42*tw); size*=1.+.18*bare; } // the figure: blue under the coat, red where it is bare
  else if(kind<1.5){ float Rc=mix(q.y,q.z,s),thin=clamp(Rc/p.x,0.,1.),more=max(0.,Rc-p.x); float a=q.x+u_t*.10*u_mo; float w=a*11.+sin(p.y*.021+1.3)*1.7+p.y*.006; float fold=.5+.5*cos(w); float sway=sin(u_t*.8+p.y*.018+a*2.)*more*.05; float R=max(p.x+3.,mix(p.x+4.,Rc,.40+.60*fold)+sway); vec3 n=normalize(vec3(cos(a),0.,sin(a))+vec3(-sin(a),0.,cos(a))*sin(w)*clamp(more*.022,0.,.95)); p=vec3(cos(a)*R,p.y,sin(a)*R); vec3 v=normalize(u_eye-p); float f=dot(n,v),rim=edge(f,1.6),front=ss(-.30,.45,f); float key=max(0.,dot(n,normalize(vec3(-.55,.35,.75)))); float holds=step(seed,.10+.90*pow(thin,1.35)); vec3 G=mix(vec3(.86,.46,.16),vec3(1.7,1.12,.52),key*key+.35*rim); c*=G*holds*front*(.26+1.05*key*(.45+.55*fold)+.62*rim)*(.76+.34*tw)*mix(1.,.55,1.-thin); } // the coat: threads that spread where there is too little of it
  else if(kind<2.5){ c*=.60+.26*tw; } // the stand
  else if(kind<3.5){ float t=u_t*u_mo+4.; if(aux<.5){ vec3 A=way(t),B=way(t-.10); vec3 d=normalize(A-B); p=A+d*q.x*30.+p; c*=vec3(1.5,1.55,1.8)*(.8+.4*tw); } else { float l=q.x*3.4; vec3 A=way(t-.12-l); float loose=q.x*q.x; p=A+vec3(sin(l*3.+u_t)*5.,-34.*loose*loose+sin(l*5.)*3.,cos(l*4.)*5.)*loose+p; c*=vec3(1.9,1.02,.36)*(1.-q.x)*(.7+.4*tw); } } // needle and thread
  else if(kind<4.5){ float w=sin(p.y*.012+u_t*.7)*5.; p.x+=w; p.z+=cos(p.y*.014+u_t*.6)*7.; c*=.72+.34*tw; } // the measuring tape
  else if(kind<5.5){ float Rc=mix(q.y,q.z,s)*.86+3.; float fold=.5+.5*cos(q.x*9.+aux*2.); Rc*=.90+.12*fold; vec3 b=vec3(aux<2.5?-430.-150.*(aux-1.)+(aux<.5?60.:0.):320.+150.*(aux-3.),0.,-300.-120.*mod(aux,3.)); p=vec3(b.x+cos(q.x)*Rc,p.y,b.z+sin(q.x)*Rc); float f=dot(vec3(cos(q.x),0.,sin(q.x)),normalize(u_eye-p)); c*=vec3(1.0,.60,.26)*(.10+.62*edge(f,1.7))*ss(-.4,.4,f)*(.6+.4*tw)*.50; } // others in the workshop
  else if(kind<6.5){ float d=length(p.xz*vec2(.75,1.)); c*=(.30+.40*tw)*(exp(-d*d/60000.)*1.9+.16); } // the floor
  else if(kind<7.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; } // dust
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(171), sums: number[] = [];
      let all = 0;
      for (let i = 0; i < N; i++) sums.push((all += figure[i]));
      /** A height, more often where the figure is wide. */
      const high = () => { const u = r() * all; let a = 0, b = N - 1; while (a < b) { const m = (a + b) >> 1; sums[m] < u ? (a = m + 1) : (b = m); } return a + r(); };
      const put = (h: number, y: number, x: number, c: V3, size: number, kind: number, seed: number, aux: number, a: number) => { const k = Math.round(h); G.pt(x, y, 0, c, size, kind, seed, aux, a, old[k], fresh[k]); };
      for (let i = 0; i < 72000; i++) {
        const h = high();
        put(h, Y(h / N), figure[Math.round(h)], mul([1, 1, 1], 0.3 + 0.5 * r()), 1.45, 0, r(), 0, r() * 6.2832);
        if (i % 5000 === 0) yield;
      }
      // the coat is woven: threads down and threads around
      const V = 132, H = 112;
      for (let i = 0; i < 150000; i++) {
        const warp = r() < 0.5;
        let h = high(), a = r() * 6.2832;
        if (warp) a = ((Math.floor((a / 6.2832) * V) + 0.5) / V) * 6.2832 + (r() - 0.5) * 0.006;
        else h = clamp(((Math.floor((h / N) * H) + 0.5) / H) * N + (r() - 0.5) * 0.1, 0, N - 0.01);
        put(h, Y(h / N), figure[Math.round(h)], mul([1, 1, 1], 0.2 + 0.34 * r()), 1.35, 1, r(), 0, a);
        if (i % 5000 === 0) yield;
      }
      // stand, neck and foot
      const W: V3 = [1.15, 0.72, 0.4];
      for (let i = 0; i < 2600; i++) { const a = r() * 6.2832; G.pt(Math.cos(a) * 4, -300 + r() * 92, Math.sin(a) * 4, mul(W, 0.55 * (0.5 + 0.6 * Math.max(0, Math.cos(a + 2.2)))), 1.4, 2, r(), 0); }
      for (let k = 0; k < 3; k++) {
        const a = k * 2.0944 + 0.5;
        for (let i = 0; i < 1700; i++) { const f = r(), b = r() * 6.2832; G.pt(Math.cos(a) * f * 96 + Math.cos(b) * 3, -262 - 40 * Math.pow(f, 1.4) + Math.sin(b) * 3, Math.sin(a) * f * 96, mul(W, 0.55), 1.4, 2, r(), 0); }
      }
      for (let i = 0; i < 3200; i++) { const p = onb(r, 15); G.pt(p[0], 252 + p[1] * 1.25, p[2], mul(W, 0.5 + 0.5 * Math.max(0, (-p[0] + p[2] + p[1]) / 24)), 1.4, 2, r(), 0); }
      for (let i = 0; i < 900; i++) { const a = r() * 6.2832; G.pt(Math.cos(a) * 18, 233 + r() * 4, Math.sin(a) * 18, mul(W, 1), 1.4, 2, r(), 0); }
      yield;
      for (let i = 0; i < 900; i++) { const f = r() * 2 - 1; G.pt((r() - 0.5) * 2.6 * (1 - Math.abs(f) * 0.6), (r() - 0.5) * 2.6, (r() - 0.5) * 2.6, [0.62, 0.62, 0.62], 1.6, 3, r(), 0, f); }
      G.pt(0, 0, 0, [0.1, 0.1, 0.1], 64, 3, 0.5, 0, 0);
      for (let i = 0; i < 5200; i++) G.pt((r() - 0.5) * 0.8, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8, [0.66, 0.66, 0.66], 1.5, 3, r(), 1, r());
      yield;
      // the tape: young below, old above
      const tx = 252;
      for (let i = 0; i < 9000; i++) { const y = -232 + r() * 484, e = r() < 0.34; G.pt(tx + (e ? (r() < 0.5 ? -9 : 9) : (r() * 2 - 1) * 9), y, 40, mul([1.25, 0.86, 0.34], e ? 0.62 : 0.2), 1.4, 4, r(), 0); }
      for (let k = 0; k <= 56; k++) for (let i = 0; i < (k % 7 ? 16 : 0); i++) G.pt(tx - 9 + r() * (k % 7 === 3 ? 9 : 5), -228 + k * 8.5, 41, mul([1, 0.94, 0.84], 0.7), 1.3, 4, r(), 0);
      for (const [, age] of MARKS) { const y = Y(at(age)); for (let i = 0; i < 150; i++) G.pt(tx - 9 + r() * 26, y + (r() - 0.5) * 1.4, 42, [1.3, 1.2, 1.05], 1.6, 4, r(), 0); }
      yield;
      for (let k = 0; k < 6; k++) {
        for (let i = 0; i < 6500; i++) { const h = high(); put(h, Y(h / N) - 34, 0, mul([1, 1, 1], 0.26 + 0.3 * r()), 1.5, 5, r(), k, r() * 6.2832); }
        yield;
      }
      for (let i = 0; i < 30000; i++) {
        const a = r() * 6.2832, R = Math.pow(r(), 0.6) * 1150, x = Math.cos(a) * R, z = Math.sin(a) * R * 0.9, line = Math.abs((z / 46) % 1) < 0.045;
        G.pt(x, -303, z, mul(mix3([0.46, 0.32, 0.2], [0.3, 0.3, 0.44], r()), line ? 0.95 : 0.42), 1.4 + 0.5 * r(), 6, r(), 0);
        if (i % 5000 === 0) yield;
      }
      for (let i = 0; i < 2000; i++) G.pt((r() * 2 - 1) * 900, -280 + r() * 640, (r() * 2 - 1) * 460, mul([1.1, 0.86, 0.6], 0.07 + 0.4 * Math.pow(r(), 4)), 1.3 + r() * 1.5, 7, r(), 0);
      stars(G, r, 8, 1500, { z: 3200, y: 0, h: 2000 });
    },
    state(v, a, set) {
      g.begin(v);
      const goal = set.s ?? 0;
      a[0] = s = g.to("s", goal, 0.16);
      return {
        cam: { ...cam, ox: (SIDE * v.h) / v.w, oy: -0.005, yaw: 0.1 + Math.sin(v.t * 0.06) * 0.1 },
        exp: 1.05, ap: 1.5, focus: 1010, fog: [1900, 3600], bloom: 0.95, bg: [0.0072, 0.0066, 0.011],
        glow: [[0.66, 0.3, 0.9, 1.6, [0.05, 0.034, 0.016]], [0.66, 0.8, 1.6, 2, [0.03 + 0.018 * (1 - goal), 0.014, 0.016]], [0.4, 0.5, 2.4, 2.4, [0.01, 0.01, 0.02]]],
      };
    },
    places: {
      ...Object.fromEntries(MARKS.map(([, age], i) => [`m${i}`, (): V3 => [276, Y(at(age)), 40]])),
      bare: () => (figure[SHOWS] - old[SHOWS] * (1 - s) - fresh[SHOWS] * s > 14 ? [-figure[SHOWS] * 0.9, Y(BARE), 30] : null),
    },
  };
};
