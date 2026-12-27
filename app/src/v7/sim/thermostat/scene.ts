/**
 * Thermostat: two needles on one dial. One is the work of all miners, the other is what the network asks of
 * them, and it follows by Monero's own rule. In the glass at the side stands how long a block takes.
 * Ported from docs/v7-mockups/pages/src/sims/75-thermostat.js. From the page come `set.mode`, which says
 * what the miners do, and `set.from`, how often it began again. The hour goes back to it as `places.clock`.
 */
import { Camera } from "@/stage/camera";
import { clamp, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, onb, stars } from "../gx";
import { MINERS, at, run } from "./run";

/** Where a value stands on the dial, from 0 to 1: as at first is in the middle, and each doubling is 0.135 further. */
const dial = (v: number) => clamp(0.5 + Math.log2(Math.max(0.05, v)) * 0.135, 0.04, 0.96);
/** A point over the dial, so far from its middle. */
const over = (f: number, R: number): V3 => { const a = Math.PI * (1 - f); return [Math.cos(a) * R, -70 + Math.sin(a) * R, 20]; };

export default (): Scene => {
  const g = glide();
  /** The hour of the still, and what is shown. */
  let h: number = MINERS[0].still, mode = 0, from = 0, work = 0.5, goal = 0.5;
  const cam = Camera({ yaw: -0.2, pitch: 0.05, d: 960, tx: 0, ty: 44, tz: 0, fov: 42, ox: 0.19, oy: -0.01 });
  return {
    cap: 180000,
    still: 8,
    cam,
    glsl: GX + `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed); vec3 cold=vec3(.40,.74,1.6),warm=vec3(1.7,.84,.32),bad=vec3(1.8,.34,.36); float off=u_a[3];
  if(kind<.5){ float a=q.x; float lo=min(u_a[0],u_a[1]),hi=max(u_a[0],u_a[1]); float in_=ss(lo-.02,lo+.02,a)*(1.-ss(hi-.02,hi+.02,a)); float nearT=q.y; c=c*(.42+.28*tw)*(1.+.9*nearT)+mix(cold,bad,ss(.05,.5,off))*in_*(.10+.35*tw)*q.z; } // the dial, and the light between the needles
  else if(kind<2.5){ float w=kind<1.5?u_a[0]:u_a[1]; float lag=aux; float a=w-lag*.012*u_a[4]; float A=3.14159*(1.-a); vec3 l=rz(p,A); p=l+vec3(0.,-70.,kind<1.5?26.:14.); vec3 K=kind<1.5?warm:cold; c*=K*(.60+.34*tw)*(aux<.5?1.:.16/(1.+aux*.3)); } // two needles
  else if(kind<3.5){ float a=q.x*6.2832-u_t*(.05+.02*q.y); float R=q.y; p=vec3(cos(a)*R,-70.+sin(a)*R,-40.+q.z*30.); float up=ss(-90.,-20.,p.y); c*=mix(cold,warm,ss(-1.,1.,cos(a)))*(.3+.4*tw)*up; }
  else if(kind<4.5){ float y=p.y; float lvl=u_a[5]; float on=step(y,lvl); float s=sin(y*.12-u_t*3.+seed*9.)*2.*on; p.x+=s; p+=vec3(q.x,-150.,40.); vec3 K=mix(vec3(.42,1.5,.86),bad,ss(.10,.7,off)); c*=mix(vec3(.30,.40,.62)*.5,K*(1.2+.5*tw),on*q.y+(1.-q.y)*.0); } // the glass with the time between blocks
  else if(kind<5.5){ float f=fract(seed*7.+u_t*(.12+.2*seed)); float w=u_a[0]; p=vec3(q.x,-250.+f*(150.+90.*w),q.z); p.x+=sin(f*7.+u_t*2.+seed*30.)*16.*f; c*=mix(vec3(1.9,1.0,.36),vec3(1.4,.30,.18),f)*(1.-f)*step(fract(seed*13.7),.12+.88*w)*(.7+.5*tw); } // the fire under it: the miners
  else if(kind<6.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else if(kind<7.5){ c*=(.4+.4*tw)*exp(-length(p.xz*vec2(.7,1.))/560.); }
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(88), M: V3 = [0.6, 0.72, 1.06];
      for (let i = 0; i < 54000; i++) {
        if (i % 5000 === 0) yield;
        const f = r(), a = Math.PI * (1 - f), u = r();
        let R: number, b: number, z: number;
        if (u < 0.44) { R = 292 + (r() - 0.5) * 10; b = 0.9; z = (r() * 2 - 1) * 20; }
        else if (u < 0.62) { R = 314 + r() * 3; b = 1.15; z = (r() * 2 - 1) * 24; }
        else { R = 110 + 176 * Math.sqrt(r()); b = 0.13; z = -6 + r() * 4; }
        G.pt(Math.cos(a) * R, -70 + Math.sin(a) * R, z, mul(M, b), 1.4, 0, r(), 0, f, 0, u < 0.62 ? 0.4 : 1);
      }
      yield;
      // forty marks, and the middle one is two minutes
      for (let k = 0; k <= 40; k++) {
        const f = k / 40, a = Math.PI * (1 - f), big = k % 5 === 0, mid = k === 20, w = big ? 3.4 : 1.6;
        for (let i = 0; i < (big ? 170 : 60); i++) { const R = (big ? 246 : 266) + (big ? 38 : 18) * r(); G.pt(Math.cos(a) * R + (r() - 0.5) * w, -70 + Math.sin(a) * R + (r() - 0.5) * w, 16, mid ? [1, 1.7, 1.2] : mul([1, 0.95, 0.9], 0.75), 1.5, 0, r(), 0, f, mid ? 1 : 0, 0); }
      }
      for (let i = 0; i < 9000; i++) {
        if (i % 5000 === 0) yield;
        const x = (r() * 2 - 1) * 322, e = r() < 0.4;
        G.pt(x, -74 - (e ? (r() < 0.5 ? 0 : 30) : r() * 30), (r() < 0.5 ? -1 : 1) * 24, mul(M, e ? 1 : 0.22), 1.4, 0, r(), 0, -1, 0, 0);
      }
      // the needles with their trails, and the hub
      for (const kd of [1, 2]) for (let k = 0; k < 12; k++) {
        const L = kd === 1 ? 262 : 226;
        for (let i = 0; i < (k ? 300 : 6200); i++) {
          if (i % 3100 === 0) yield;
          const f = Math.pow(r(), 0.9), w = (1 - f) * (kd === 1 ? 9 : 12) + 1.6;
          G.pt(f * L - (r() < 0.12 ? 30 * r() : 0), (r() * 2 - 1) * w, (r() * 2 - 1) * w * 0.5, [0.62, 0.62, 0.62], 1.45, kd, r(), k);
        }
        if (!k) { G.pt(L, 0, 0, [0.7, 0.7, 0.7], 15, kd, 0.5, 0); G.pt(L, 0, 0, [0.15, 0.15, 0.15], 95, kd, 0.5, 0); }
      }
      for (let i = 0; i < 2600; i++) { const p = onb(r, 20); G.pt(p[0], -70 + p[1], 20 + p[2], mul([1, 0.95, 0.9], 0.5 + 0.4 * r()), 1.4, 0, r(), 0, -1, 0, 0); }
      for (let i = 0; i < 9000; i++) {
        if (i % 5000 === 0) yield;
        G.pt(0, 0, 0, mul([1, 1, 1], 0.1 + 0.3 * Math.pow(r(), 3)), 1.4 + r(), 3, r(), 0, r(), 340 + 190 * r(), r() * 2 - 1);
      }
      // a glass at the side: how long a block takes, up to four minutes
      for (let i = 0; i < 15000; i++) {
        if (i % 5000 === 0) yield;
        const y = r() * 330, a = r() * 6.2832, R = 13 * Math.sqrt(r());
        G.pt(Math.cos(a) * R, y, Math.sin(a) * R, [0.62, 0.62, 0.62], 1.5, 4, r(), 0, 404, 1, 0);
      }
      yield;
      for (let i = 0; i < 6500; i++) { const y = -6 + r() * 344, a = r() * 6.2832; G.pt(404 + Math.cos(a) * 18, -150 + y, 40 + Math.sin(a) * 18, mul(M, 0.55), 1.35, 0, r(), 0, -1, 0, 0); }
      for (const y of [0, 165, 330]) for (let i = 0; i < 150; i++) G.pt(404 + 22 + r() * 18, -150 + y + (r() - 0.5) * 1.6, 40, mul([1, 0.95, 0.9], 0.9), 1.5, 0, r(), 0, -1, y === 165 ? 1 : 0, 0);
      for (let i = 0; i < 30000; i++) {
        if (i % 5000 === 0) yield;
        G.pt(0, 0, 0, mul([1, 1, 1], 0.22 + 0.4 * r()), 1.5 + 1.2 * r(), 5, r(), 0, (r() + r() - 1) * 330, 0, (r() * 2 - 1) * 50);
      }
      for (let i = 0; i < 2600; i++) G.pt((r() * 2 - 1) * 1000, (r() * 2 - 1) * 420, (r() * 2 - 1) * 560, mul([0.62, 0.84, 1.1], 0.08 + 0.42 * Math.pow(r(), 4)), 1.4 + r() * 1.6, 6, r(), 0);
      for (let i = 0; i < 22000; i++) {
        if (i % 5000 === 0) yield;
        const x = (r() * 2 - 1) * 1100, z = (r() * 2 - 1) * 760, line = Math.abs((x / 54) % 1) < 0.05 || Math.abs((z / 54) % 1) < 0.05;
        G.pt(x, -262, z, mul([0.3, 0.42, 0.66], line ? 0.6 : 0.12), 1.5, 7, r(), 0);
      }
      stars(G, r, 8, 2400, { z: 3000, y: -200, h: 2400 });
    },
    state(v, a, set) {
      const dt = g.begin(v), to = set.mode ?? 0, again = set.from ?? 0;
      if (to !== mode || again !== from) { mode = to; from = again; h = 0; }
      const m = MINERS[mode];
      // a whole run in 22 seconds, and then once more
      h = v.moving ? (h + (dt * m.hours) / 22) % m.hours : m.still;
      const q = at(run(mode), h), was = work;
      work = g.to("work", dial(q.power), 0.14); goal = g.to("goal", dial(q.asked), 0.14);
      a[0] = work; a[1] = goal;
      const off = (a[3] = g.to("off", clamp(Math.abs(Math.log2(q.power / q.asked)) / 1.6), 0.1));
      // the trail of a needle: how far it went in a sixtieth of a second, three times
      a[4] = dt ? (Math.abs(work - was) / dt) * 3 : 0;
      a[5] = g.to("glass", clamp(q.gap / 240, 0.02, 1) * 330, 0.08);
      return {
        exp: 1.05, ap: 1.6, focus: 940, fog: [2200, 3900], bloom: 0.95,
        cam: { ...cam, yaw: -0.2 + Math.sin(v.t * 0.05) * 0.08 },
        glow: [[0.62, 0.62, 1.6, 1.8, [0.016 + 0.05 * off, 0.028, 0.056]], [0.62, 0.96, 2, 2.4, [0.06, 0.026, 0.01]]], bg: [0.0064, 0.0074, 0.014],
      };
    },
    places: {
      /** The ends of the needles. */
      work: (): V3 => over(work, 322),
      goal: (): V3 => over(goal, 346),
      /** No point of the picture: the hour, what the miners do, and how often it began again. */
      clock: (): V3 => [h, mode, from],
    },
  };
};
