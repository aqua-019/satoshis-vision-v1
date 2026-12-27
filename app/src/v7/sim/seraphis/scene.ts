/**
 * The new engine: three wheels on one shaft, one for each question. Today they are one block in a case.
 * Ported from docs/v7-mockups/pages/src/sims/45-seraphis.js. From the page come `set.apart` (1: three parts),
 * `set.big` (1: another first wheel) and `set.jam` (1: it stands still).
 */
import { Camera } from "@/stage/camera";
import { clamp, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { GX, cage, glide, inb, stars } from "../gx";

const grey = (b: number): V3 => [b, b, b];

/** `n` teeth, `sp` spokes, `R` wide and `T` thick. A `fine` one has more of everything. */
function* wheel(G: Geo, r: () => number, kind: number, aux: number, R: number, n: number, T: number, b: number, sp: number, fine: boolean) {
  const rad = (a: number) => R * (1 + (fine ? 0.022 : 0.075) * clamp(Math.sin(a * n) * 4, -1, 1));
  for (let i = 0; i < (fine ? 40000 : 24000); i++) {
    if (i % 5000 === 0) yield;
    const a = r() * 6.2832, u = r();
    let x: number, Rr: number, br: number;
    if (u < 0.3) { x = (r() * 2 - 1) * T; Rr = rad(a); br = 0.55 + 0.5 * Math.max(0, Math.cos(a - 1)); }
    else if (u < 0.7) { const f = Math.sqrt(r()); Rr = R * (0.8 + 0.2 * f); if (Rr > rad(a)) continue; x = (r() < 0.6 ? 1 : -1) * T; br = 0.42 + 0.28 * Math.cos(a - 1); }
    else if (u < 0.88) {
      const k = Math.floor(r() * sp), t = ((k + 0.5) / sp) * 6.2832, f = r(), w = (r() - 0.5) * (fine ? 7 : 16) * (1.25 - 0.5 * f), q = R * (0.24 + 0.58 * f);
      G.pt((r() < 0.6 ? 1 : -1) * T * 0.62, Math.cos(t) * q - Math.sin(t) * w, Math.sin(t) * q + Math.cos(t) * w, grey(b * (0.4 + 0.3 * Math.cos(t - 1))), 1.35, kind, r(), aux);
      continue;
    }
    else { Rr = R * (0.13 + 0.13 * r()); x = (r() < 0.6 ? 1 : -1) * T * 1.25; br = 0.7; }
    G.pt(x, Math.cos(a) * Rr, Math.sin(a) * Rr, grey(b * br), 1.35, kind, r(), aux);
  }
  for (let i = 0; i < (fine ? 9000 : 6400); i++) { if (i % 5000 === 0) yield; const a = r() * 6.2832, q = rad(a); G.pt((i % 2 ? 1 : -1) * T, Math.cos(a) * q, Math.sin(a) * q, grey(b * (1.15 + 0.5 * Math.cos(a - 1))), 1.45, kind, r(), aux); }
  yield;
  for (let k = 0; k < n * 2 && !fine; k++) {
    const a = (k * Math.PI) / n, lo = R * 0.925, hi = R * 1.075;
    for (let i = 0; i < 34; i++) { const q = lo + (hi - lo) * r(); for (const x of [-T, T]) G.pt(x, Math.cos(a) * q, Math.sin(a) * q, grey(b * 1.2), 1.4, kind, r(), aux); }
    for (let i = 0; i < 30; i++) G.pt((r() * 2 - 1) * T, Math.cos(a) * hi, Math.sin(a) * hi, grey(b * 1.2), 1.4, kind, r(), aux);
  }
  yield;
  for (let i = 0; i < 2600; i++) { const a = r() * 6.2832; for (const f of [0.8, 0.26]) G.pt(T * 1.02, Math.cos(a) * R * f, Math.sin(a) * R * f, grey(b * 1.3), 1.4, kind, r(), aux); }
}

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: 0.5, pitch: 0.2, d: 1080, tx: 0, ty: 14, tz: 0, fov: 40, ox: 0.18, oy: -0.02 }), still = 8;
  let turn = still * 0.1, hold = 0, red = 0, apart = 1;
  /** Over a wheel, once it stands by itself. In the mockup the words fade in from 0.5 to 0.92. */
  const over = (x: number, y: number) => (): V3 | null => (apart > 0.7 ? [x, y, 0] : null);
  return {
    cap: 330000,
    still,
    cam,
    glsl: GX + `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),se=u_a[0],sw=u_a[1],jm=u_a[2],an=u_a[3]; vec3 CC[3]; CC[0]=vec3(.80,.56,1.55); CC[1]=vec3(1.7,.84,.30); CC[2]=vec3(.42,1.42,.80);
  vec3 one=vec3(1.05,.92,1.10);
  if(kind<3.5){ int g=int(aux+.5); float X=aux<.5?-1.:aux<1.5?0.:1.; float x0=X*mix(66.,252.,se); float sp=mix(1.,aux<.5?1.:aux<1.5?-1.35:.8,se); float a=an*sp+(aux-1.)*.12*se;
     float alt=step(.5,kind); vec3 l=rx(p,a);
     if(aux<.5){ float me=alt>.5?sw:1.-sw; float fly=1.-me; l*=mix(.55,1.,me); l.y+=fly*fly*330.*(alt>.5?1.:-1.); l.z+=fly*(1.-fly)*260.; l.x-=fly*120.; c*=ss(0.,.22,me); }
     l.x+=x0; l+=vec3(0.,sin(u_t*31.+aux*2.)*1.5,cos(u_t*27.)*1.2)*jm; p=l; vec3 K=mix(mix(one,vec3(1.7,.30,.34),jm),CC[g],se); c*=K*(.40+.26*tw)*(1.+.7*jm*sin(u_t*9.)*sin(u_t*9.)); } // three wheels, and another one for the first
  else if(kind<4.5){ p.x*=mix(.62,1.,se); p=rx(p,an*.7); c*=(.42+.3*tw); } // the shaft
  else if(kind<5.5){ float on=1.-se; p*=1.+.5*se; c*=on*mix(vec3(.62,.60,.92),vec3(1.6,.32,.36),jm)*(.42+.3*tw); } // the case round today's engine
  else if(kind<6.5){ float f=fract(seed*5.+u_t*(.16+.14*seed)); float X0=mix(-560.,560.,f); float r=mix(150.,26.,1.-abs(f*2.-1.)); float a=q.x*6.283+u_t*.4+f*7.; float pass=1.-step(.36,f)*jm; p=vec3(X0,cos(a)*r*q.y,sin(a)*r*q.y); vec3 K=mix(vec3(1.5,.86,.40),vec3(.60,1.5,.95),ss(.40,.62,f)); c*=K*sin(f*3.14159)*tw*pass; } // a payment goes through it
  else if(kind<7.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else if(kind<8.5){ float d=length(p.xz); c*=(.42+.4*tw)*exp(-d/520.); }
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(17);
      // the wheel of today with 16 lamps, and the other one with a crowd of them
      yield* wheel(G, r, 0, 0, 132, 16, 20, 0.72, 8, false);
      for (let k = 0; k < 16; k++) {
        const a = ((k + 0.25) / 16) * 6.2832;
        for (let i = 0; i < 46; i++) { const p = inb(r, 6.5); G.pt(22 + p[0], Math.cos(a) * 118 + p[1], Math.sin(a) * 118 + p[2], [1.3, 1.3, 1.3], 1.5, 0, r(), 0); }
        G.pt(24, Math.cos(a) * 118, Math.sin(a) * 118, [0.5, 0.5, 0.5], 15, 0, 0.5, 0);
      }
      yield* wheel(G, r, 1, 0, 168, 120, 20, 0.62, 20, true);
      yield;
      for (let i = 0; i < 5200; i++) { const a = r() * 6.2832, R = 138 + 27 * r(); G.pt(22 + r() * 3, Math.cos(a) * R, Math.sin(a) * R, [1.2, 1.2, 1.2], 1.6, 1, r(), 0); }
      yield* wheel(G, r, 0, 1, 118, 14, 24, 0.72, 6, false);
      yield* wheel(G, r, 0, 2, 146, 22, 20, 0.72, 10, false);
      for (let i = 0; i < 9000; i++) {
        if (i % 5000 === 0) yield;
        const x = (r() * 2 - 1) * 420, a = r() * 6.2832, R = (Math.abs(x) > 330 ? 18 : 12) + (Math.floor((a / 6.2832) * 8) % 2 ? 1.6 : 0);
        G.pt(x, Math.cos(a) * R, Math.sin(a) * R, mul([0.92, 0.9, 1.15], 0.24 + 0.4 * Math.max(0, Math.cos(a - 1))), 1.35, 4, r(), 0);
      }
      yield;
      cage(G, r, -136, -196, -196, 272, 392, 392, 900, [0.9, 0.9, 0.9], 1.5, 5);
      yield;
      for (let i = 0; i < 7000; i++) { if (i === 5000) yield; const f = Math.floor(r() * 4), u = (r() * 2 - 1) * 136, v = (r() * 2 - 1) * 196, s = f % 2 ? 196 : -196; G.pt(u, f < 2 ? v : s, f < 2 ? s : v, [0.12, 0.12, 0.12], 1.4, 5, r(), 0); }
      for (let k = 0; k < 4; k++) for (let i = 0; i < 260; i++) { const p = inb(r, 7); G.pt((k % 2 ? 1 : -1) * 122 + p[0], (k < 2 ? 1 : -1) * 182 + p[1], 196 + p[2], [0.9, 0.9, 0.9], 1.4, 5, r(), 0); }
      yield;
      for (let i = 0; i < 6500; i++) { if (i === 5000) yield; G.pt(0, 0, 0, mul([1, 1, 1], 0.26 + 0.4 * r()), 1.4 + 0.8 * r(), 6, r(), 0, r(), 0.15 + 0.85 * Math.sqrt(r()), 0); }
      for (let i = 0; i < 3000; i++) G.pt((r() * 2 - 1) * 1000, (r() * 2 - 1) * 420, (r() * 2 - 1) * 560, mul([0.62, 0.9, 0.78], 0.08 + 0.42 * Math.pow(r(), 4)), 1.4 + r() * 1.6, 7, r(), 0);
      for (let i = 0; i < 26000; i++) {
        if (i % 5000 === 0) yield;
        const x = (r() * 2 - 1) * 1100, z = (r() * 2 - 1) * 800, line = Math.abs((x / 46) % 1) < 0.06 || Math.abs((z / 46) % 1) < 0.06;
        G.pt(x, -236, z, mul([0.3, 0.62, 0.48], line ? 0.62 : 0.12), 1.5, 8, r(), 0);
      }
      stars(G, r, 9, 2600, { z: 3000, y: -300, h: 2600 });
    },
    state(v, a, set) {
      const dt = g.begin(v), jam = set.jam === 1;
      a[0] = apart = g.to("apart", set.apart ?? 1, 0.06);
      a[1] = g.to("big", set.big ?? 0, 0.045);
      // once it is let go, it gets under way in 0.8 seconds, and the red goes out in 1.2
      hold = jam ? 1 : Math.max(0, hold - dt * 1.26);
      a[2] = red = jam ? 1 : Math.max(0, red - dt * 0.84);
      a[3] = turn = v.moving ? turn + dt * 0.42 * (1 - hold) : v.t * 0.1;
      return {
        cam: { ...cam, yaw: 0.5 + Math.sin(v.t * 0.06) * 0.12, pitch: 0.2 + Math.sin(v.t * 0.045) * 0.03 },
        exp: 1.05, ap: 2, focus: 960, fog: [2300, 4000], bloom: 0.95, bg: [0.0064, 0.0078, 0.0118],
        glow: [[0.62, 0.5, 1.6, 1.7, [0.018, 0.044, 0.034]], [0.44, 0.44, 2.6, 2, [0.03, 0.018, 0.058]], [0.82, 0.52, 2.6, 2, [0.012, 0.036, 0.022]]],
      };
    },
    places: { chain: over(-252, 208), yours: over(0, 174), sum: over(252, 202) },
  };
};
