/**
 * Wind tunnel: payments are blown at the block that is being built. What gets in stops there, what does not
 * streams round it, and the block grows as far as the fees pay for it. Three days go by in 45 seconds.
 * Ported from docs/v7-mockups/pages/src/sims/65-stressnet.js. From the page come `set.at` (the place of the
 * slider), `set.fee` and `set.kb` (what a payment pays and how large it is), and `set.turn`: another number
 * starts the three days again. The place `hour` tells the page how far they are.
 */
import { Camera } from "@/stage/camera";
import { clamp, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, cage, glide, onb, stars } from "../gx";
import { payment } from "./facts";
import { BLOCKS, HOUR, rate, storm } from "./storm";

/** On the still: its second, the hour, and how full the block is. */
const STILL = 8, AT = 20, FULL = 0.7;
/** How strongly it blows at a place of the slider. */
const blow = (at: number) => 0.12 + (0.88 * at) / 100;

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: 0.4, pitch: 0.13, d: 1040, tx: 0, ty: 16, tz: 0, fov: 42, ox: 0.17, oy: -0.02 });
  let turn = 0, each = payment.kb, hour = AT, days = storm(rate(46), payment.kb, 1), blown = STILL * blow(46);
  return {
    cap: 230000,
    still: STILL,
    cam,
    // u_a[5] is the wind that has blown so far. The mockup has u_t * wind there, which makes it race, or blow back, when the wind changes.
    glsl: `${GX}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),S=u_a[0],sto=u_a[1],bk=u_a[2],cap=u_a[3],ph=u_a[4]; vec3 calm=vec3(.44,.80,1.5),hot=vec3(1.75,.74,.28),red=vec3(1.8,.30,.36); vec3 K=mix(calm,hot,ss(.05,.55,bk)); K=mix(K,red,ss(.55,1.,bk));
  if(kind<.5){ float f=fract(seed*9.7+(.16*u_t+.42*u_a[5])*(.75+.5*seed)); float x=-640.+f*1300.; float r0=q.x*212.; float in_=step(q.x,cap); float Rb=S*1.05; float rr=sqrt(r0*r0+Rb*Rb*gs(x,Rb*1.5+30.)); float a=q.y+.12*sin(x*.01+u_t+q.y*3.)*sto; float tb=ss(-60.,200.,x)*sto; vec3 P=vec3(x,cos(a)*rr,sin(a)*rr); P+=vec3(0.,sin(x*.035-u_t*7.+seed*50.),cos(x*.031-u_t*6.+seed*40.))*22.*tb;
     float stop=in_*step(-S*.9+(seed*S*1.6),x); float vis=mix(1.,1.-stop,in_); float jam=gs(x+S+70.,120.)*bk; c*=mix(calm,K,ss(-340.,-40.,x))*(.26+.42*tw)*(1.+1.9*jam)*sin(f*3.14159)*vis*step(q.z,.16+.84*sto); p=P; size*=1.+.5*jam; } // the payments in the wind
  else if(kind<1.5){ float fly=ss(.84,1.,ph); vec3 l=p*S; float full=ss(0.,.80,ph); float in2=q.x; float show=in2>.5?step(q.y,full*mix(.35,1.,min(1.,cap*1.6))):1.; l.x+=fly*fly*760.; p=l; c*=mix(K,vec3(1.25,1.15,1.05),in2*.35)*(.60+.35*tw)*show*(1.-ss(.90,1.,ph)); } // the block as it fills
  else if(kind<2.5){ vec3 l=p*S; c*=K*(.34+.25*tw)*(1.+.6*sin(u_t*18.)*bk*sto); p=l+vec3(sin(u_t*33.),cos(u_t*29.),sin(u_t*37.))*bk*sto*1.6; } // the frame that holds it
  else if(kind<3.5){ float w=.5+.5*sin(p.x*.02-(u_t+4.*u_a[5])); c*=(.30+.25*tw)*(1.+.7*w*sto); } // the tunnel
  else if(kind<4.5){ float a=1.2*u_t+9.*u_a[5]; p=vec3(-640.,0.,0.)+rx(p,a); c*=(.36+.28*tw)*(1.+.8*sto); } // the fan
  else if(kind<5.5){ float d=length(p.xz*vec2(.7,1.)); c*=(.4+.4*tw)*exp(-d/560.); }
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(71), WHITE: V3 = [1, 1, 1];
      for (let i = 0; i < 120000; i++) {
        G.pt(0, 0, 0, mul(WHITE, 0.34 + 0.5 * r()), 1.35 + 0.7 * r(), 0, r(), 0, Math.sqrt(r()), r() * 6.2832, r());
        if (i % 5000 === 4999) yield;
      }
      // the block: its sides, what is in it, and its halo
      for (let i = 0; i < 9000; i++) {
        const ax = Math.floor(r() * 3), v = [0, 1, 2].map((j) => (j === ax ? (r() < 0.5 ? -1 : 1) : r() * 2 - 1)) as V3;
        G.pt(...v, [0.15, 0.15, 0.15], 1.4, 1, r(), 0, 0, 0, 0);
        if (i % 5000 === 4999) yield;
      }
      for (let i = 0; i < 26000; i++) {
        G.pt(r() * 1.9 - 0.95, r() * 1.9 - 0.95, r() * 1.9 - 0.95, mul(WHITE, 0.22 + 0.4 * r()), 1.5, 1, r(), 0, 1, r(), 0);
        if (i % 5000 === 4999) yield;
      }
      G.pt(0, 0, 0, [0.13, 0.13, 0.13], 240, 1, 0.5, 0, 0, 0, 0);
      yield;
      cage(G, r, -1, -1, -1, 2, 2, 2, 900, [1.1, 1.1, 1.1], 1.6, 2);
      yield;
      for (const k of [-1, 1]) for (const y of [-1, 1]) for (let i = 0; i < 300; i++) G.pt((r() - 0.5) * 0.04, y * (1 + r() * 1.6), k * (1 + (r() - 0.5) * 0.03), [0.4, 0.4, 0.5], 1.4, 2, r(), 0);
      yield;
      // the tunnel: 13 rings, the first and the last of them thick, and 20 lines along it
      for (let k = 0; k < 13; k++) {
        const x = -640 + k * 108, end = k === 0 || k === 12;
        for (let i = 0; i < 1500; i++) { const a = r() * 6.2832, R = 232 + (r() - 0.5) * (end ? 16 : 4); G.pt(x + (r() - 0.5) * (end ? 14 : 3), Math.cos(a) * R, Math.sin(a) * R, mul([0.52, 0.66, 0.98], end ? 0.9 : 0.55), 1.45, 3, r(), 0); }
        if (k % 3 === 2) yield;
      }
      for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.2832; for (let i = 0; i < 300; i++) G.pt(-640 + r() * 1296, Math.cos(a) * 232, Math.sin(a) * 232, mul([0.4, 0.52, 0.86], 0.4), 1.3, 3, r(), 0); }
      yield;
      // the fan
      for (let k = 0; k < 7; k++) {
        for (let i = 0; i < 1500; i++) {
          const f = Math.pow(r(), 0.7), R = 22 + 196 * f, w = (r() - 0.5) * (30 + 44 * f), a = (k / 7) * 6.2832 + 0.35 * f + w / R, e = Math.abs(w) > (30 + 44 * f) * 0.42;
          G.pt(w * 0.55 - 24, Math.cos(a) * R, Math.sin(a) * R, mul([0.6, 0.76, 1.15], e ? 0.95 : 0.32), 1.4, 4, r(), 0);
        }
        if (k % 3 === 2) yield;
      }
      for (let i = 0; i < 1600; i++) { const p = onb(r, 30); G.pt(p[0] - 10, p[1], p[2], [0.62, 0.72, 1.0], 1.4, 4, r(), 0); }
      yield;
      for (let i = 0; i < 22000; i++) {
        const x = (r() * 2 - 1) * 1100, z = (r() * 2 - 1) * 760, line = Math.abs((x / 54) % 1) < 0.05 || Math.abs((z / 54) % 1) < 0.05;
        G.pt(x, -262, z, mul([0.3, 0.42, 0.66], line ? 0.6 : 0.12), 1.5, 5, r(), 0);
        if (i % 5000 === 4999) yield;
      }
      stars(G, r, 6, 2600, { z: 3100, y: -200, h: 2500 });
    },
    state(v, a, set) {
      const dt = g.begin(v), at = set.at ?? 46, kb = set.kb ?? payment.kb;
      if ((set.turn ?? 0) !== turn || kb !== each) { turn = set.turn ?? 0; each = kb; days = storm(rate(at), kb, set.fee ?? 1); hour = 0; }
      hour = v.moving ? (hour + dt * 1.6) % (BLOCKS / HOUR) : AT;
      const b = days[Math.floor(hour * HOUR)], wind = g.to("wind", blow(at), 0.08), jam = g.to("jam", clamp(Math.log10(1 + b.wait) / 2.6), 0.06);
      blown += dt * wind;
      a[0] = g.to("size", 32 + Math.cbrt(b.size / 15e6) * 170, 0.1); a[1] = wind; a[2] = jam;
      a[3] = g.to("in", Math.sqrt(clamp(b.size / (rate(at) * 2 * kb * 1000))), 0.08); a[4] = ((v.t - STILL) / 3.2 + FULL) % 1; a[5] = blown;
      return {
        cam: { ...cam, yaw: 0.4 + Math.sin(v.t * 0.05) * 0.09 },
        exp: 1.05, ap: 1.7, focus: 1000, fog: [2300, 4100], bloom: 0.95, bg: [0.0064, 0.0076, 0.0142],
        glow: [[0.62, 0.5, 1.7, 2, [0.016 + 0.05 * jam, 0.028, 0.052 - 0.03 * jam]]],
      };
    },
    places: { hour: () => [hour, 0, 0] },
  };
};
