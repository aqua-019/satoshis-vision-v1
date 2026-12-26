/**
 * Time tide: a night sea on which the age of a coin is its distance. 16 buoys are the coins that one
 * payment shows, and a small boat has a line to each of them.
 * Ported from docs/v7-mockups/pages/src/learn/50-tide.js. From the page come `set.seed` and `set.even`
 * (which cast), `set.told` (1: which one is real) and `set.hv` (the buoy that is pointed at).
 */
import { Camera } from "@/stage/camera";
import { mix3, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { glide } from "../gx";
import { DAY, HOUR, MONTH, WEEK, YEAR, cast, far, sea } from "./tide";

const MARKS = [HOUR, DAY, WEEK, MONTH, YEAR];

export default (): Scene => {
  const g = glide();
  let now = cast(47), seed = 47, even = 0, up = 1, mx = 0;
  const cam = Camera({ yaw: 0.05, pitch: 0.315, d: 960, tx: 70, ty: 10, tz: -420, fov: 41 });
  return {
    cap: 190000,
    still: 8,
    cam,
    glsl: `
float sw(float z){ float L=7.09+(-30.-z)/1980.*12.71; if(L<7.09) return .02; float a=exp(18.28*log(L)-1.61*L-26.133); float b=exp(L-19.80)*1.0; return mix(a,min(1.,b*1.0),u_a[3]); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo; float far=1.-smoothstep(1700.,3300.,length(p-u_eye));
  if(kind<.5){ float s=sw(p.z); float w=sin(p.x*.012+p.z*.021-u_t*1.05)*4.+sin(p.x*.03-p.z*.013+u_t*1.4+seed*2.)*2.4+sin(p.z*.055+u_t*1.9)*1.6; p.y+=w+s*78.; float cr=pow(max(0.,sin(p.x*.012+p.z*.021-u_t*1.05+seed*.8)),7.); c=c*(.42+.45*tw)*(1.+s*2.4+cr*1.2); c+=vec3(.16,.10,.42)*s*s*(.4+.8*tw)*q.x; c+=vec3(1.5,.86,.40)*.30*exp(-length(p.xz-vec2(22.,96.))/86.)*q.x; c*=far; } // the sea, high where wallets pick most
  else if(kind<1.5){ p.y+=sw(p.z)*78.+3.+sin(p.x*.012+p.z*.021-u_t*1.05)*4.; c*=(.5+.4*tw)*far; } // marks of time across the water
  else if(kind<4.5){ int k=int(aux+.5); vec2 B=vec2(u_a[16+2*k],u_a[17+2*k]); float real=gs(aux-u_a[1],.3), g=gs(aux-u_a[4],.3), hv=gs(aux-u_a[2],.3), rv=u_a[0]; float s=1.05+(-B.y)*.00072; float y=sw(B.y)*78.+sin(B.x*.012+B.y*.021-u_t*1.05)*4.+sin(u_t*1.3+aux*2.)*1.6; float up=u_a[5];
     vec3 col=mix(vec3(.78,.60,1.35),vec3(1.7,.86,.30),real*rv); float dim=mix(1.,mix(.34,1.6,real),rv)*(1.+1.1*hv)*(1.-.0*g);
     if(kind<2.5){ float ro=sin(u_t*1.1+aux)*.10; p=vec3(p.x*cos(ro)-p.y*sin(ro),p.x*sin(ro)+p.y*cos(ro),p.z)*s+vec3(B.x,y+(1.-up)*-60.,B.y); c*=col*dim*(.8+.3*tw); size*=1.+.25*hv; } // the buoys
     else if(kind<3.5){ float f=q.x; vec3 A=vec3(34.,96.,78.),E=vec3(B.x,y+30.*s,B.y); vec3 P=mix(A,E,f); P.y+=sin(f*3.14159)*(46.+.055*length(E-A)); p=P; float run=gs(fract(f-u_t*.22-aux*.13),.03); c*=col*dim*(.30+.35*tw+1.5*run)*step(f,up)*far; } // the lines from your boat
     else { p=vec3(p.x*s+B.x,y+p.y*mix(.02,1.,rv*real),B.y+p.z*s); c*=vec3(1.7,.90,.34)*rv*real*tw; } } // a light over the real one, once you ask
  else if(kind<5.5){ float ro=sin(u_t*.9)*.05; p=vec3(p.x*cos(ro)-p.y*sin(ro),p.x*sin(ro)+p.y*cos(ro),p.z); p+=vec3(22.,8.+sin(u_t*1.05)*3.,96.); c*=.85+.2*tw; } // your boat
  else { c*=.5+.7*tw; }
}`,
    *build(G) {
      const r = rng(16);
      for (let i = 0; i < 150000; i++) {
        const u = Math.pow(r(), 1.25), z = 300 - u * 2500, x = (r() * 2 - 1) * (420 + (300 - z) * 0.86) + 60;
        G.pt(x, 0, z, mul(mix3([0.14, 0.24, 0.44], [0.24, 0.42, 0.6], r()), 0.2 + 0.34 * r()), 1.45 + 0.9 * u, 0, r(), 0, 0.5 + r() * 0.5, 0, 0);
        if (i % 5000 === 0) yield;
      }
      for (const L of MARKS) {
        const z = far(L);
        for (let i = 0; i < 900; i++) G.pt((r() * 2 - 1) * (420 + (300 - z) * 0.8) + 60, 0, z, mul([0.8, 0.88, 1.1], 0.3 + 0.3 * r()), 1.7, 1, r(), 0);
      }
      yield;
      for (let k = 0; k < 16; k++) {
        for (let i = 0; i < 560; i++) {
          const f = r(), a = r() * 6.283;
          let x: number, y: number, z: number, b = 0.5 + 0.5 * r();
          if (f < 0.46) { const h = r() * 2 - 1, q = Math.sqrt(1 - h * h); x = Math.cos(a) * q * 11; y = h * 8; z = Math.sin(a) * q * 11; }
          else if (f < 0.74) { const h = r(), w = 6.5 * (1 - h) + 1.6; x = Math.cos(a) * w; y = 6 + h * 19; z = Math.sin(a) * w; b *= 0.8; }
          else { const h = r() * 2 - 1, q = Math.sqrt(1 - h * h), R = 4.2 * Math.cbrt(r()); x = Math.cos(a) * q * R; y = 29 + h * R; z = Math.sin(a) * q * R; b *= 2.1; }
          G.pt(x, y, z, [b * 0.62, b * 0.62, b * 0.62], 1.55, 2, r(), k);
        }
        G.pt(0, 29, 0, [1, 1, 1], 11, 2, 0.5, k);
        G.pt(0, 29, 1, [0.085, 0.085, 0.085], 86, 2, 0.5, k);
        for (let i = 0; i < 240; i++) G.pt(0, 0, 0, [0.62, 0.62, 0.62], 1.3, 3, r(), k, i / 240, 0, 0);
        for (let i = 0; i < 260; i++) { const h = Math.pow(r(), 0.8); G.pt((r() + r() - 1) * (3 + h * 17), 30 + h * 330, (r() - 0.5) * 8, mul([1, 1, 1], 0.46 * (1 - h)), 1.9 + h * 2, 4, r(), k); }
        if (k % 4 === 3) yield;
      }
      // the boat, you in it, a lantern on a pole
      for (let i = 0; i < 5200; i++) {
        const u = r() * 2 - 1, w = 15 * Math.pow(1 - Math.pow(Math.abs(u), 2.3), 0.62), v = r(), y = -4 + v * 15 + Math.pow(Math.abs(u), 2.4) * 13, side = r() < 0.5 ? -1 : 1;
        G.pt(u * 52, y, side * w * (0.35 + 0.65 * Math.sqrt(v)), mul([0.95, 0.66, 0.44], (v > 0.86 ? 0.62 : 0.2) + 0.22 * r()), 1.45, 5, r(), 0);
      }
      for (let i = 0; i < 1500; i++) {
        const t = r(), w = (t < 0.55 ? 7.2 - 1.4 * t : t < 0.8 ? 7.6 - 4 * (t - 0.55) : t < 0.85 ? 2.4 : 4.3 * Math.sqrt(Math.max(0.05, 1 - Math.pow((t - 0.925) / 0.075, 2)))) * Math.sqrt(r()), a = r() * 6.283;
        G.pt(-16 + Math.cos(a) * w, 6 + t * 42, Math.sin(a) * w * 0.75, mul([0.86, 0.72, 0.62], 0.22 + 0.26 * r()), 1.4, 5, r(), 0);
      }
      for (let i = 0; i < 220; i++) { const f = r(); G.pt(10 + f * 2, 10 + f * 78, -18 * f, mul([0.8, 0.6, 0.45], 0.35), 1.3, 5, r(), 0); }
      for (let i = 0; i < 160; i++) { const h = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - h * h); G.pt(12 + Math.cos(a) * q * 4, 88 + h * 5, -18 + Math.sin(a) * q * 4, [2, 1.25, 0.55], 1.8, 5, r(), 0); }
      G.pt(12, 88, -18, [2.2, 1.3, 0.55], 15, 5, 0.5, 0);
      G.pt(12, 88, -18, [0.24, 0.13, 0.05], 150, 5, 0.5, 0);
      yield;
      for (let i = 0; i < 7500; i++) G.pt((r() - 0.5) * 7600, 150 + Math.pow(r(), 0.85) * 2700, -4300 + r() * 300, mul(mix3([1, 0.93, 0.86], [0.76, 0.87, 1.2], r()), 0.16 + 1.5 * Math.pow(r(), 9)), 2.4 + r() * 3, 6, r(), 0);
    },
    state(v, a, set) {
      const dt = g.begin(v), told = set.told ?? 0;
      if ((set.seed ?? 47) !== seed || (set.even ?? 0) !== even) { seed = set.seed ?? 47; even = set.even ?? 0; now = cast(seed, even === 1); up = v.moving ? 0 : 1; }
      up = Math.min(1, up + 1.32 * dt);
      // while its light goes out it is still the one that was real: the next one is told when it is asked for
      if (told) a[1] = now.real;
      a[0] = g.to("told", told, 0.075); a[2] = set.hv ?? -9; a[3] = mx = g.to("even", even, 0.075); a[5] = up;
      now.at.forEach(([x, z], k) => { a[16 + 2 * k] = g.to("x" + k, x, 0.105); a[17 + 2 * k] = g.to("z" + k, z, 0.105); });
      return {
        cam: { ...cam, yaw: 0.05 + Math.sin(v.t * 0.06) * 0.045, pitch: 0.315 + Math.sin(v.t * 0.05) * 0.012 },
        exp: 1.13, ap: 3, focus: 880, fog: [2400, 4200], bloom: 1.08, bg: [0.0072, 0.0098, 0.02],
        glow: [[0.55, 0.4, 2.6, 3.4, [0.03, 0.026, 0.07]], [0.32, 0.8, 1.4, 2.4, [0.034, 0.02, 0.012]]],
      };
    },
    places: Object.fromEntries(MARKS.map((L, i) => [`m${i}`, (): V3 => [330 - far(L) * 0.4, sea(L, mx) * 78 + 10, far(L)]])),
  };
};
