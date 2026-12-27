/**
 * Botanical bloom: a payment climbs a stem over a meadow at night, hop by hop, and then the head of a
 * dandelion opens and its seeds fly to everybody.
 * Ported from docs/v7-mockups/pages/src/sims/10-dandelion.js. From the page come `set.seed` (which payment)
 * and `set.lis` (1: only what a listener sees).
 */
import { Camera } from "@/stage/camera";
import { clamp, mix3, mul, rng, sm } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, inb, onb, stars } from "../gx";
import { FIRST, stem } from "./stem";

/** Where the payment begins. */
const SENDER: V3 = [-96, -268, 30];
/** So many hops have a bead each. On a longer stem the beads would touch, so it shows as many as fit. */
const BEADS = 17;
/** So far to the side, in half heights. It is the mockup's 0.26 of half the width at 1,440 px, and the still lies under the picture at every width. */
const SIDE = (0.26 * 1440) / 846;

export default (): Scene => {
  const g = glide();
  let now = stem(FIRST), seed = FIRST, from = 0, lis = 0, open = 0;
  const cam = Camera({ yaw: 0.02, pitch: 0.03, d: 1020, tx: 0, ty: 18, tz: 0, fov: 38, ox: 0.26, oy: 0.02 });
  return {
    cap: 190000,
    still: 8,
    cam,
    glsl: GX + `
vec3 stem(float f){ vec3 T=vec3(u_a[2],u_a[3],u_a[4]),B=vec3(-96.,-268.,30.); vec3 p=mix(B,T,f); p.x+=sin(f*3.14159)*u_a[6]+sin(u_t*.7+f*2.)*5.*f; p.z+=sin(f*5.)*14.; return p; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),gr=u_a[0],bl=u_a[1],wv=u_a[5],li=u_a[7],n=u_a[8]; vec3 T=stem(1.);
  if(kind<.5){ float on=ss(aux-.004,aux,gr); vec3 s=stem(aux); p=s+q*(1.+.6*(1.-aux)); float tip=gs(aux-gr,.05); c=mix(vec3(1.5,.74,.28),vec3(.60,.44,1.2),ss(0.,.45,aux))*(.10+.10*tw+1.5*tip*(1.-bl)+.55*gs(fract(aux-u_t*.16)-.5,.035))*on*mix(1.,.035,li); } // the stem
  else if(kind<1.5){ float f=min(aux/n,1.); float on=step(aux,n+.1)*ss(f-.02,f,gr); vec3 s=stem(f); p=s+p*(1.+.9*gs(gr-f,.05)); vec3 k=mix(vec3(.92,.74,1.6),vec3(.62,.24,.05),step(aux,.5)); c=k*c*(.62+.5*tw+1.6*gs(gr-f,.06))*on*mix(1.,step(abs(aux-n),.5)*.9+.02,li); } // one bead for each computer on the way
  else if(kind<2.5){ float d=.10+.75*fract(aux*.61803); float op=ss(.0,1.,bl*1.15-.12*seed); float f=max(0.,(wv-d*1.6)); vec3 N=normalize(q+vec3(.0,.06,.0)); vec3 A=normalize(cross(N,vec3(.31,.9,.2))),B=cross(N,A); float g=f*f*(3.-f*.55);
     vec3 C=T+N*g*vec3(470.,250.,420.)+vec3(150.*g+26.*sin(u_t*.9+aux)*f,70.*g+16.*sin(u_t*1.2+aux*2.)*f,60.*g); float sp=mix(1.,.62+.38*sin(u_t*1.7+aux),min(1.,f)); float tu=step(1.,p.x);
     vec3 l=N*(8.+p.x*92.*op)+(A*p.y+B*p.z)*op*sp; p=C+l; float fade=1.-ss(1.5,2.9,f); float face=.42+.58*ss(-.25,1.,N.z); c*=mix(.42,.62,tu)*(.45+.6*tw)*op*fade*mix(face,1.,min(1.,f*2.))*(1.+1.5*step(.02,f)); } // the head, and its seeds
  else if(kind<3.5){ float r=length((p-T)*vec3(1.,1.3,1.)); float hit=ss(r-120.,r,wv*430.); float ed=gs(r-wv*430.,90.)*step(.02,wv); p+=q*(1.+.5*ed); c=mix(c*.42,vec3(.78,.56,1.5)*(.75+.5*tw),hit)*(1.+2.2*ed); } // the network, as the news reaches it
  else if(kind<4.5){ float h=q.x; float w=sin(u_t*.8+p.x*.011+p.z*.017)*10.+sin(u_t*1.7+p.x*.03)*3.; p.x+=w*h*h; p.y+=h*q.y; float lit=exp(-length(p.xz-vec2(-96.,30.))/120.)*(1.-li); float top=exp(-length(p.xz-T.xz)/260.)*bl; c*=.62+.22*tw; c+=vec3(1.5,.72,.24)*lit*.26*(.3+h)+vec3(.42,.28,.85)*top*.13*h; } // the meadow
  else if(kind<5.5){ float r=.5+.5*sin(u_t*1.4); p=stem(0.)+p*(1.+.10*r); c*=(.8+.3*r)*(1.-.97*li); } // where it began
  else if(kind<6.5){ c*=.5+.7*tw; }
  else { float R=90.+46.*fract(aux+u_t*.20); p=T+vec3(cos(p.x)*R,sin(p.x)*R*.94,0.)+q; c*=li*bl*(1.-fract(aux+u_t*.20))*1.5; } // a listener's rings
}`,
    *build(G) {
      const r = rng(31);
      for (let i = 0; i < 17000; i++) {
        const f = r(), a = r() * 6.283, R = 1.1 + 2.1 * Math.sqrt(r());
        G.pt(0, 0, 0, [1, 1, 1], 1.6, 0, r(), f, Math.cos(a) * R, (r() - 0.5) * 2, Math.sin(a) * R);
        if (i % 5000 === 0) yield;
      }
      for (let k = 0; k <= BEADS; k++) {
        for (let i = 0; i < 460; i++) { const p = r() < 0.55 ? onb(r, 8.5) : inb(r, 8); G.pt(...p, mul([1, 1, 1], 0.35 + 0.5 * r()), 1.6, 1, r(), k); }
        G.pt(0, 0, 0, [1, 1, 1], 10, 1, 0.5, k);
        G.pt(0, 0, 1, [0.1, 0.1, 0.1], 70, 1, 0.5, k);
      }
      yield;
      // the head: 210 seeds, each with its beak, its fruit and its parachute
      const N = 210;
      for (let k = 0; k < N; k++) {
        const y = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996, q = Math.sqrt(1 - y * y), d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], c = mix3([0.8, 0.62, 1.35], [1.05, 0.94, 1.35], r());
        for (let i = 0; i < 40; i++) G.pt(r(), 0, 0, mul(c, 0.4), 1.15, 2, r(), k, ...d);
        for (let i = 0; i < 9; i++) G.pt(0.02 + r() * 0.13, (r() - 0.5) * 2.6, (r() - 0.5) * 2.6, [1.7, 0.92, 0.42], 1.6, 2, r(), k, ...d);
        G.pt(1.02, 0, 0, mul(c, 1.5), 3.2, 2, r(), k, ...d);
        for (let h = 0; h < 18; h++) {
          const b = (h / 18) * 6.283 + r() * 0.12, R = 19 + r() * 5;
          for (let i = 0; i < 13; i++) { const f = (i + r()) / 13; G.pt(1 + f * 0.17, Math.cos(b) * R * f, Math.sin(b) * R * f, mul(c, 0.5 * (1.15 - 0.75 * f)), 1.05, 2, r(), k, ...d); }
        }
        if (k % 18 === 17) yield;
      }
      // the network
      for (let i = 0; i < 2300; i++) {
        const a = r() * 6.283, R = 260 + 1150 * Math.pow(r(), 0.8), x = Math.cos(a) * R, z = Math.sin(a) * R * 0.8 - 240, y = -120 + r() * 620 - R * 0.05, c = mix3([0.4, 0.46, 0.72], [0.62, 0.54, 0.95], r());
        for (let j = 0; j < 9; j++) { const p = inb(r, 3.6); G.pt(x, y, z, mul(c, 0.3 + 0.35 * r()), 1.7, 3, r(), i, ...p); }
        G.pt(x, y, z, mul(c, 0.62), 5.5, 3, r(), i);
        if (i % 500 === 0) yield;
      }
      // the meadow
      for (let i = 0; i < 3600; i++) {
        const z = 560 - 1500 * Math.pow(r(), 1.35), x = (r() * 2 - 1) * (430 + (560 - z) * 0.5) - 60, H = (34 + 74 * r()) * (1 + 0.3 * Math.sin(x * 0.01)), ln = (r() - 0.5) * 46, y = -312 + 16 * Math.sin(x * 0.006 + z * 0.004) + (420 - z) * 0.014, c = mix3([0.16, 0.3, 0.4], [0.34, 0.26, 0.62], r()), b = 0.3 + 0.45 * r();
        for (let k = 0; k < 20; k++) { const h = (k + r()) / 20; G.pt(x + ln * h * h, y, z, mul(c, b * (0.35 + 0.9 * h)), 1.5 - 0.6 * h, 4, r(), 0, h, H, 0); }
        if (i % 250 === 0) yield;
      }
      // where it began, and a listener's rings
      for (let i = 0; i < 900; i++) G.pt(...onb(r, 13), [1.25, 0.52, 0.13], 1.6, 5, r(), 0);
      G.pt(0, 0, 0, [1.5, 0.76, 0.28], 22, 5, 0.5, 0);
      G.pt(0, 0, 0, [0.15, 0.07, 0.022], 230, 5, 0.5, 0);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 620; i++) G.pt(r() * 6.283, 0, 0, [1.5, 0.5, 0.42], 1.7, 7, r(), k / 3, (r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2);
      yield;
      stars(G, r, 6, 6500, { z: 3400, y: -200, h: 2700 });
    },
    state(v, a, set) {
      g.begin(v);
      if ((set.seed ?? FIRST) !== seed) { seed = set.seed; now = stem(seed); from = v.t; }
      const { hops: n, sway, top } = now, s = v.t - from, up = 1.1 + n * 0.17;
      a[0] = clamp(s / up) * 1.02; a[1] = open = sm(up, up + 1.5, s); a[5] = Math.max(0, (s - up - 2.6) * 0.36);
      a[2] = top[0]; a[3] = top[1]; a[4] = top[2]; a[6] = sway; a[7] = lis = g.to("lis", set.lis ?? 0, 0.07); a[8] = Math.min(n, BEADS);
      return {
        cam: { ...cam, ox: (SIDE * v.h) / v.w, yaw: 0.02 + Math.sin(v.t * 0.07) * 0.1, pitch: 0.03 + Math.sin(v.t * 0.05) * 0.015 },
        exp: 1.02, ap: 2.4, focus: 1010, fog: [2600, 4600], bloom: 0.92, bg: [0.007, 0.008, 0.0165],
        glow: [[0.62, 0.36, 2.4, 1.1, [0.05, 0.034, 0.096]], [0.56, 0.86, 3, 2.6, [0.05, 0.026, 0.01]]],
      };
    },
    places: {
      sender: () => (lis < 0.5 ? SENDER : null),
      heard: () => (lis * open > 0.5 ? now.top : null),
    },
  };
};
