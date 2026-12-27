/**
 * Two-key chamber: two lights set the water in waves, and where they meet a crystal grows, a new one for
 * each payment. Ported from docs/v7-mockups/pages/src/sims/25-stealth.js. From the page come `set.n` (how
 * many payments there are, 1 to 12) and `set.wal` (1 when your wallet is looking).
 */
import { Camera } from "@/stage/camera";
import { clamp, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { GX, glide, inb, onb, stars } from "../gx";

const MOST = 12;
/** When the first four came. The last of them is still growing at the second of the still. */
const FIRST = [-30, -22, -14, 8 - .88 * 2.6];

/** A crystal: `n` corners around, S wide, H[0] high and H[1] deep, and its place in q. With `seed` all of it glimmers together. */
function gem(G: Geo, r: () => number, kind: number, k: number, q: V3, S: number, n: number, H: [number, number], b: number, many: boolean, seed?: number): void {
  const V = Array.from({ length: n }, (_, i): V3 => { const a = i / n * 6.2832; return [Math.cos(a) * S, (i % 2 ? .10 : -.10) * S, Math.sin(a) * S]; });
  const T: V3 = [0, H[0], 0], B: V3 = [0, -H[1], 0], sd = () => { const s = r(); return seed ?? s; };
  const e = (a: V3, c: V3, m: number) => { for (let i = 0; i < m; i++) { const f = r(); G.pt(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f, [b, b, b], many ? 1.5 : 1.35, kind, sd(), k, ...q); } };
  r(); // one that the mockup draws and does not use: what comes after it hangs on it
  const m = many ? 52 : 5;
  V.forEach((v, i) => {
    const w = V[(i + 1) % n];
    e(v, w, m); e(v, T, Math.floor(m * 1.5)); e(v, B, Math.floor(m * 1.3));
    if (many) for (let j = 0; j < 80; j++) {
      let u = r(), t = r();
      if (u + t > 1) { u = 1 - u; t = 1 - t; }
      const D = r() < .55 ? T : B, s = b * .24 * (.5 + i % 3 * .4);
      G.pt(v[0] + (w[0] - v[0]) * u + (D[0] - v[0]) * t, v[1] + (w[1] - v[1]) * u + (D[1] - v[1]) * t, v[2] + (w[2] - v[2]) * u + (D[2] - v[2]) * t, [s, s, s], 1.3, kind, sd(), k, ...q);
    }
  });
}

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: 0, pitch: .215, d: 1010, tx: 0, ty: 112, tz: 0, fov: 40, ox: .20, oy: 0 }), born = [...FIRST];
  return {
    cap: 200000,
    still: 8,
    cam,
    glsl: GX + `
const vec3 S1=vec3(-268.,26.,40.),S2=vec3(268.,26.,40.);
float wv(vec2 x,vec2 s,float k,float w,float ph){ float r=length(x-s); return sin(r*k-u_t*w+ph)*exp(-r/330.)*(1.-exp(-r/22.)); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),pu=u_a[2],wa=u_a[1];
  if(kind<.5){ float a=wv(p.xz,S1.xz,.105,2.6,0.),b=wv(p.xz,S2.xz,.105,2.6,1.2); float y=(a+b)*13.*(1.+.8*pu); float r1=length(p.xz-S1.xz),r2=length(p.xz-S2.xz),dr=(r1-r2)/150.,m=exp(-dr*dr); p.y+=y; float cr=pow(max(0.,(a+b)*.62+.28),2.2); vec3 K=mix(vec3(1.5,.72,.26),vec3(.72,.48,1.45),ss(-190.,190.,r1-r2)); K=mix(K,vec3(1.25,1.12,1.4),m*.7); float f=exp(-length(p.xz-vec2(0.,20.))/390.); c*=K*(.20+.20*tw+2.5*cr)*(.10+1.25*f); } // the water, in waves from both ends
  else if(kind<1.5){ vec3 S=aux<.5?S1:S2; float b=1.+.05*sin(u_t*1.9+aux*2.)+.10*pu; float n=sin(p.x*.14+u_t)*sin(p.y*.16-u_t*.7)*sin(p.z*.13+u_t*.9); p=S+ry(p,u_t*(aux<.5?.5:.12))*b*(1.+n*(aux<.5?.10:.02)); c*=mix(vec3(1.6,.80,.28),vec3(.82,.58,1.55),aux)*(.42+.4*tw)*(1.+.5*pu); } // the two lights
  else if(kind<2.5){ float a=u_t*(.16+.2*fract(seed*5.1))+seed*6.283; vec3 l=ry(p,a); p=q+l; p.y+=sin(u_t*.5+seed*20.)*5.; c*=vec3(.58,.56,1.05)*(.42+.4*tw)*mix(1.,.34,wa); } // crystals of other people
  else if(kind<4.5){ int k=int(aux+.5); float g=u_a[16+k],gr=ss(0.,1.,g),fl=ss(1.,2.,g); vec3 C=mix(vec3(0.,86.,40.),q,fl); C.y+=sin(fl*3.14159)*36.+sin(u_t*.5+aux*3.)*5.*fl; float s=mix(1.,.36,fl)*gr;
     if(kind<3.5){ vec3 l=ry(p,u_t*.55+aux*1.7)*s; float gl=(1.-gr)*(1.-gr*.55); l+=vec3(h1(seed*7.)-.5,h1(seed*13.)-.7,h1(seed*19.)-.5)*gl*vec3(300.,150.,220.); p=C+l; vec3 K=mix(vec3(1.4,1.18,1.3),mix(vec3(.58,.56,1.05)*.75,vec3(1.7,.92,.34),wa),fl); c*=K*(.46+.4*tw)*step(.001,g)*(1.+.8*wa*fl); size*=1.+.3*wa*fl; } // yours: it grows in the middle and goes up to the others
     else { vec3 A=S2+vec3(0.,20.,0.),B=C; float f=p.x; vec3 P=mix(A,B,f); P.x+=sin(f*3.14159)*34.*(fract(aux*.618)-.3); P.y+=sin(f*3.14159)*22.; p=P; float run=gs(fract(f-u_t*.35-aux*.17),.05); c*=vec3(1.6,.86,.32)*wa*fl*(.20+.3*tw+1.8*run); } } // what your wallet can tie together
  else if(kind<5.5){ float f=fract(seed+u_t*(.10+.06*fract(seed*9.))); vec3 S=p.x<.5?S1:S2; vec3 P=mix(S,vec3(0.,86.,40.),f); P+=q*(6.+26.*sin(f*3.14159)); p=P; c*=mix(vec3(1.5,.74,.28),vec3(.78,.55,1.5),aux)*(.22+1.6*pu)*sin(f*3.14159)*tw; } // what runs to the middle
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(77);
      for (let i = 0; i < 118000; i++) {
        const a = r() * 6.2832, R = Math.pow(r(), .62) * 820;
        G.pt(Math.cos(a) * R * 1.25, -8, Math.sin(a) * R * .92 + 10, [1, 1, 1], 1.35 + .5 * r(), 0, r(), 0);
        if (i % 2500 === 0) yield;
      }
      for (const s of [0, 1]) {
        for (let i = 0; i < 5200; i++) { if (i % 2500 === 0) yield; const p = r() < .62 ? onb(r, s ? 33 : 30) : inb(r, s ? 32 : 29); G.pt(...p, mul([1, 1, 1], .36 + .3 * r()), 1.45, 1, r(), s); }
        G.pt(0, 0, 0, [1, 1, 1], 24, 1, .5, s);
        G.pt(0, 0, 0, [.10, .10, .10], 210, 1, .5, s);
        yield;
      }
      for (let i = 0; i < 260; i++) {
        const a = r() * 6.2832, R = 130 + 430 * Math.sqrt(r()), q: V3 = [Math.cos(a) * R * 1.18, 190 + r() * 210 + R * .06, Math.sin(a) * R * .7 - 120], seed = r();
        gem(G, r, 2, 0, q, 6 + 5 * r(), 5 + Math.floor(r() * 4), [9 + 10 * r(), 7 + 8 * r()], .62, false, seed);
        if (i % 40 === 0) yield;
      }
      for (let k = 0; k < MOST; k++) {
        const a = k * 2.4 + .6, R = 150 + 30 * (k % 5) + k * 13, q: V3 = [Math.cos(a) * R * 1.1, 215 + (k * 67 % 150), Math.sin(a) * R * .55 - 60];
        gem(G, r, 3, k, q, 30 + r() * 8, 5 + k % 4, [46 + r() * 26, 34 + r() * 18], .72, true);
        for (let i = 0; i < 150; i++) G.pt(i / 150, 0, 0, [.62, .62, .62], 1.35, 4, r(), k, ...q);
        if (k % 3 === 2) yield;
      }
      for (const s of [0, 1]) for (let i = 0; i < 2600; i++) { const p = inb(r, 1); G.pt(s, 0, 0, [.8, .8, .8], 1.4, 5, r(), s, ...p); }
      yield;
      stars(G, r, 6, 4200, { z: 2900, y: -100, h: 2500 });
    },
    state(v, a, set) {
      g.begin(v);
      const n = set.n ?? FIRST.length;
      // the thirteenth begins anew
      if (n < born.length) born.length = 0;
      while (born.length < n) born.push(v.t);
      a[1] = g.to("wal", set.wal ?? 0, .07);
      for (let k = 0; k < MOST; k++) { const s = v.t - born[k]; a[16 + k] = k >= n ? 0 : s < 2.6 ? clamp(s / 2.6) : 1 + clamp((s - 4.6) / 2.2); }
      const now = a[16 + n - 1];
      a[2] = g.to("pulse", now < 1 ? Math.sin(now * 3.1416) : 0, .12);
      return {
        cam: { ...cam, yaw: Math.sin(v.t * .06) * .10, pitch: .215 + Math.sin(v.t * .045) * .018 },
        exp: 1.04, ap: 2.0, focus: 960, fog: [2000, 3700], bloom: 1.0, bg: [.0066, .0070, .0148],
        glow: [[.42, .74, 2.6, 2.2, [.050, .026, .010]], [.80, .72, 2.6, 2.2, [.030, .020, .062]], [.61, .30, 1.8, 1.8, [.020, .018, .044]]],
      };
    },
  };
};
