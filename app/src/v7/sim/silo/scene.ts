/**
 * Grain silo: two silos side by side, Bitcoin's and Monero's. What is new falls in at the top, what is lost runs
 * out at the bottom, and a ring shows where Monero's settles. Ported from docs/v7-mockups/pages/src/sims/94-silo.js.
 * From the page come `set.years`, `set.loss` and `set.coins`, all that Monero has now. The place `now` is no point:
 * it has the coins of both at the year that the picture has come to.
 */
import { Camera } from "@/stage/camera";
import { clamp, mix3, mul } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { COINS, YEAR } from "../hearth/coins";
import { GX, dsc, glide, stars } from "../gx";
import { rng } from "../random";
import { FIRST, YEARS, run, settles } from "./grain";

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: 0, pitch: 0.1, d: 1090, tx: 0, ty: 34, tz: 0, fov: 43, ox: 0.17, oy: -0.01 });
  let all = run(COINS.xmr, FIRST), of = "", now: V3 = [0, 0, 0];
  /** How many grains fall, for so many coins a year. */
  const stream = (n: number) => clamp(Math.pow(n / YEAR, 0.55) * 0.62);
  return {
    cap: 412000,
    still: 8,
    cam,
    glsl: GX + `
float lvl(float k){ return -196.+400.*u_a[k<.5?0:1]; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),X=aux<.5?-196.:196.; vec3 K=aux<.5?vec3(.62,.80,1.30):vec3(1.75,.86,.30);
  if(kind<.5){ float top=lvl(aux); float r=length(p.xz)/104.; float heap=top+(1.-r)*26.-9.; float in_=step(p.y,heap); float skin=exp(-abs(heap-p.y)/9.)*step(p.y,heap); vec3 P=vec3(p.x+X,p.y,p.z); vec3 n=normalize(vec3(p.x,0.,p.z)); float f=dot(n,normalize(u_eye-P)); float rim=ss(.86,1.,r)*(.25+.75*ss(-.2,.6,f)); float key=.45+.75*max(0.,dot(n,normalize(vec3(-.5,.3,.8)))); p=P; c*=K*in_*(.10+.85*rim*key+1.25*skin)*(.60+.5*tw); } // the grain, up to its level
  else if(kind<1.5){ float a=q.x; vec3 n=vec3(cos(a),0.,sin(a)); vec3 P=vec3(n.x*p.x+X,p.y,n.z*p.x); float f=dot(n,normalize(u_eye-P)); float rim=1.-abs(f); rim*=rim; p=P; c*=mix(vec3(.62,.68,.92),K,.25)*(.14+.95*rim+.35*q.y)*(.40+.60*ss(-.5,.4,f)); } // steel
  else if(kind<2.5){ float n_=u_a[aux<.5?2:3]; float lf=fract(seed+u_t*.62); float top=lvl(aux)+14.; float y0=276.; float y=y0-(y0-top)*lf*lf-6.*lf; float w=2.+13.*lf; p=vec3(X+q.x*w,y,q.y*w); c*=K*step(q.z,n_)*(.5+.9*tw)*(.34+.30*lf); } // what is new
  else if(kind<3.5){ float n_=u_a[aux<.5?4:5]; float lf=fract(seed+u_t*.40); float side=aux<.5?-1.:1.; float vx=(30.+44.*seed)*lf; p=vec3(X+side*(106.+vx),-150.-(150.*lf*lf)+q.y*5.,34.+q.x*(5.+30.*lf)); p.y=max(p.y,-268.+q.y*3.); c*=mix(K,vec3(.62,.60,.70),ss(.45,1.,lf))*step(q.z,n_)*(1.-.75*ss(.7,1.,lf))*(.5+.7*tw)*.42; } // what is lost
  else if(kind<4.5){ float d=length((p.xz-vec2(X,0.))*vec2(1.,1.3)); c*=(.55+.5*tw)*K*exp(-d/150.)*(.30+.9*u_a[aux<.5?0:1]); } // light on the ground
  else if(kind<5.5){ float w=sin(p.x*.012+p.z*.02+u_t*.9)*.5+.5; float h=q.x; p.x+=(w*9.+sin(u_t*1.8+p.x*.05)*2.)*h*h; p.y+=h*q.y; c*=(.42+.75*w)*(.35+.8*h)*(.7+.35*tw); } // the field
  else if(kind<6.5){ c*=vec3(.62,1.7,1.0)*(.35+.4*tw)*u_a[6]; p.y=-196.+400.*u_a[7]; } // where it settles
  else if(kind<7.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(2121), white = (b: number): V3 => mul([1, 1, 1], b), turn = () => r() * 6.2832;
      for (const k of [0, 1]) {
        for (let i = 0; i < 66000; i++) {
          if (i % 5000 === 0) yield;
          const shell = r() < 0.62, a = turn(), R = shell ? 96 + r() * 7 : 103 * Math.sqrt(r());
          G.pt(Math.cos(a) * R, -200 + r() * 432, Math.sin(a) * R, white(shell ? 0.3 + 0.4 * r() : 0.16 + 0.2 * r()), 1.5 + 0.5 * r(), 0, r(), k);
        }
        // the silo: hoops, seams, wall, roof, legs, a ladder and the hole
        const pt = (R: number, y: number, a: number, b: number, bright = 0) => G.pt(R, y, 0, white(b), 1.4, 1, r(), k, a, bright, 0);
        for (let h = 0; h <= 12; h++) for (let i = 0; i < 620; i++) pt(108, -200 + h * 36, turn(), 0.62, h === 0 || h === 12 ? 1 : 0);
        yield;
        for (let s = 0; s < 18; s++) for (let i = 0; i < 150; i++) pt(108, -200 + r() * 432, (s / 18) * 6.2832, 0.36);
        for (let i = 0; i < 9000; i++) { if (i % 5000 === 0) yield; pt(108, -200 + r() * 432, turn(), 0.15); }
        yield;
        for (let i = 0; i < 5200; i++) { const f = Math.sqrt(r()); pt(112 * f, 232 + (1 - f) * 46, turn(), 0.3); }
        for (let s = 0; s < 18; s++) for (let i = 0; i < 70; i++) { const f = r(); pt(112 * f, 232 + (1 - f) * 46, (s / 18) * 6.2832, 0.55); }
        for (let i = 0; i < 420; i++) pt(11, 278 + r() * 16, turn(), 0.7, 0.6);
        for (let s = 0; s < 6; s++) for (let i = 0; i < 220; i++) pt(100 + r() * 3, -270 + r() * 70, (s / 6) * 6.2832 + 0.26, 0.8, 0.6);
        for (let s = 0; s < 2; s++) for (let i = 0; i < 420; i++) pt(114, -262 + r() * 494, 1.25 + s * 0.13, 0.75, 0.4);
        for (let q = 0; q < 42; q++) for (let i = 0; i < 12; i++) pt(114, -256 + q * 11.6, 1.25 + r() * 0.13, 0.75, 0.4);
        for (let i = 0; i < 360; i++) { const a = turn(); pt(108 + Math.cos(a), -150 + Math.sin(a) * 9, (k ? 0.32 : 2.82) + Math.cos(a) * 0.09, 1, 1); }
        // what is new, what is lost, and the light on the ground
        for (let i = 0; i < 9000; i++) { if (i % 5000 === 0) yield; const [a, b] = dsc(r, 2.6); G.pt(0, 0, 0, white(0.6 + 0.6 * r()), 1.6 + r(), 2, r(), k, a * 0.38, b * 0.38, Math.pow(r(), 1.15)); }
        for (let i = 0; i < 7000; i++) { if (i % 5000 === 0) yield; G.pt(0, 0, 0, white(0.5 + 0.5 * r()), 1.6 + 0.9 * r(), 3, r(), k, r() * 2 - 1, r() * 2 - 1, Math.pow(r(), 1.1)); }
        for (let i = 0; i < 13000; i++) { if (i % 5000 === 0) yield; const x = (r() * 2 - 1) * 420, z = (r() * 2 - 1) * 360; G.pt(x + (k ? 196 : -196), -270, z, white(0.5 + 0.5 * r()), 1.6, 4, r(), k); }
      }
      // ripe grain all around: thirteen points to a stalk
      for (let i = 0; i < 12800; i++) {
        if (i % 400 === 0) yield;
        const z = 430 - 1750 * Math.pow(r(), 1.35), x = (r() * 2 - 1) * (760 + (430 - z) * 0.98);
        if (Math.abs(Math.abs(x) - 196) < 150 && z > -190 && z < 215) continue;
        const H = 26 + 26 * r(), b = 0.2 + 0.34 * r(), K = mix3([0.92, 0.6, 0.24], [0.5, 0.42, 0.62], clamp((430 - z) / 1900 + 0.25 * r()));
        for (let k = 0; k < 9; k++) { const h = (k + r()) / 9; G.pt(x, -270, z, mul(K, b), 1.45, 5, r(), 0, h, H, 0); }
        for (let k = 0; k < 4; k++) G.pt(x + (r() - 0.5) * 4, -270, z, mul(K, b * 1.9), 1.6, 5, r(), 0, 0.86 + 0.2 * r(), H, 0);
      }
      yield;
      // the ring where Monero's settles, in dashes
      for (let i = 0; i < 1500; i++) { const a = turn(); if ((a * 9) % 1 > 0.6) continue; G.pt(196 + Math.cos(a) * 112, 0, Math.sin(a) * 112, [0.8, 0.8, 0.8], 1.7, 6, r(), 0); }
      for (let i = 0; i < 1600; i++) G.pt((r() * 2 - 1) * 1000, -250 + r() * 620, (r() * 2 - 1) * 460, mul([1.2, 0.84, 0.5], 0.06 + 0.34 * Math.pow(r(), 4)), 1.3 + r() * 1.4, 7, r(), 0);
      stars(G, r, 8, 3800, { z: 3300, y: 120, h: 2100 });
    },
    state(v, a, set) {
      g.begin(v);
      const { t } = v, xmr = set.coins ?? COINS.xmr, loss = set.loss ?? FIRST, key = `${xmr} ${loss}`;
      if (key !== of) { all = run(xmr, loss); of = key; }
      const y = g.to("year", set.years ?? 0, 0.1), i = Math.min(YEARS - 1, Math.floor(y)), at = (n: number[]) => n[i] + (n[i + 1] - n[i]) * (y - i);
      const b = at(all.btc), m = at(all.xmr), top = g.to("top", Math.max(26e6, ...all.xmr) * 1.03, 0.08), end = loss ? settles(loss) : 1e12;
      a[0] = g.to("btc", b / top, 0.2); a[1] = g.to("xmr", m / top, 0.2); // how full they are
      a[2] = stream(all.fresh[i]); a[3] = 0.62; // what is new
      a[4] = stream(b * loss); a[5] = stream(m * loss); // what is lost
      a[6] = g.to("ring", end < top ? 1 : 0, 0.08); a[7] = Math.min(1, end / top);
      now = [b, m, 0];
      return {
        exp: 1.05, ap: 1.5, focus: 1090, fog: [2000, 3900], bloom: 0.98,
        cam: { ...cam, yaw: Math.sin(t * 0.05) * 0.09 },
        glow: [[0.72, 0.94, 1.5, 2.4, [0.07, 0.036, 0.014]], [0.42, 0.9, 1.4, 2.2, [0.018, 0.022, 0.042]], [0.6, 0.18, 1.8, 2, [0.016, 0.014, 0.036]]],
        bg: [0.007, 0.0068, 0.0128],
      };
    },
    places: { now: () => now },
  };
};
