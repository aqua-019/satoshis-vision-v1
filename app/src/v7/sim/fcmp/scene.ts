/**
 * Murmuration: a flock over water and reeds at dusk. Sixteen of its birds have a light and a thread that
 * ties them together, or the whole flock shines and they are lost in it.
 * Ported from docs/v7-mockups/pages/src/sims/30-fcmp.js. From the page come `set.all` (0: the ring of 16,
 * 1: the whole flock), `set.real` (the bird that was shown, or -9 as long as none is), `set.lit` (1: its
 * light is on), `set.guess` and `set.hv` (the birds that were tapped and that are pointed at).
 */
import { Camera } from "@/stage/camera";
import { mix3, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, stars } from "../gx";
import { RING } from "./flock";

/** Where the sixteen fly in the flock, from its middle and in parts of its size. */
const SEATS = Array.from({ length: RING }, (_, k): V3 => {
  const a = (k / 16) * 6.2832, R = 0.72 + 0.16 * Math.sin(k * 2.7);
  return [Math.cos(a) * R, Math.sin(a) * R * 0.86, 0.45 * Math.sin(k * 4.1)];
});

/** Where a bird is at second t: the same sum as flock() in the shader. */
function fly(s: V3, t: number): V3 {
  let x = s[0] * 400, y = s[1] * 150, z = s[2] * 190;
  const a = Math.sin(t * 0.17) * 0.55 + s[0] * 0.9 * Math.sin(t * 0.21 + 0.6), c = Math.cos(a), n = Math.sin(a);
  [x, z] = [x * c + z * n, -x * n + z * c];
  y += Math.sin(x * 0.0085 + t * 0.62) * 62 + Math.sin(z * 0.012 - t * 0.5) * 30;
  z += Math.sin(x * 0.007 - t * 0.43) * 80;
  const k = 1 + 0.26 * Math.sin(t * 0.31 + s[0] * 2.4 + s[1] * 1.7);
  return [x * k + 54 * Math.sin(t * 0.11) + 20, y * k + 150 + 26 * Math.sin(t * 0.19), z * k];
}

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: 0, pitch: 0.02, d: 1080, tx: 0, ty: 60, tz: 0, fov: 42, ox: 0.17, oy: 0 });
  return {
    cap: 264000,
    still: 8,
    cam,
    glsl: GX + `
vec3 flock(vec3 s,float t){ vec3 p=s*vec3(400.,150.,190.); p=ry(p,sin(t*.17)*.55+s.x*.9*sin(t*.21+.6)); p.y+=sin(p.x*.0085+t*.62)*62.+sin(p.z*.012-t*.5)*30.; p.z+=sin(p.x*.007-t*.43)*80.; p*=1.+.26*sin(t*.31+s.x*2.4+s.y*1.7); return p+vec3(54.*sin(t*.11)+20.,150.+26.*sin(t*.19),0.); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),al=u_a[0],t=u_t;
  if(kind<1.5){ vec3 C=flock(q,t),D=flock(q,t+.12)-C; float me=step(.5,kind); vec3 F=normalize(D+vec3(.001)),R=normalize(cross(F,vec3(0.,1.,.02))); float wg=sin(t*(9.+3.*fract(seed*7.1))+seed*60.); float b=.5+.5*sin(dot(q,vec3(5.2,3.,2.2))-t*1.5);
     if(me<.5){ p=C+R*p.x*3.7+vec3(0.,abs(p.x)*wg*2.1,0.)-F*abs(p.x)*1.4+F*p.z; float dk=.16+1.05*b*b; vec3 K=mix(vec3(.46,.40,.86),vec3(1.06,.84,1.5),b); c*=K*mix(.075,.62+.5*tw,al)*mix(1.,dk,al); } // the flock
     else { float real=gs(aux-u_a[1],.3),rv=u_a[2],hv=gs(aux-u_a[3],.3),g=gs(aux-u_a[4],.3); float big=mix(1.,.36,al); p=C+R*p.x*13.*big+vec3(0.,abs(p.x)*wg*6.*big,0.)-F*abs(p.x)*5.*big+F*p.z*big+q*0.; float one=mix(1.,real*rv,al); vec3 K=mix(vec3(.98,.80,1.6),vec3(1.9,.90,.30),real*rv); c*=K*(.8+.3*tw)*mix(1.,mix(.35,1.5,real),rv*(1.-al))*mix(1.,.9,al)*(.10+.90*max(one,1.-al))*(1.+1.2*hv+.6*g); size*=mix(1.,.72,al)*(1.+.25*hv); } } // the 16
  else if(kind<2.5){ int k=int(aux+.5); vec3 a=vec3(u_a[16+3*k],u_a[17+3*k],u_a[18+3*k]); int j=k==15?0:k+1; vec3 b=vec3(u_a[16+3*j],u_a[17+3*j],u_a[18+3*j]); float f=p.x; p=mix(a,b,f); p.y-=sin(f*3.14159)*7.; c*=vec3(.62,.48,1.15)*(1.-al)*(.30+.3*tw+1.4*gs(fract(f*.5+aux*.5-t*.22),.05)); } // the ring that ties them together
  else if(kind<3.5){ float h=q.x; float w=sin(t*.7+p.x*.010+p.z*.013)*9.+sin(t*1.5+p.x*.03)*3.; p.x+=w*h*h; p.y+=h*q.y; c*=(.7+.25*tw)*(1.+.7*al); } // reeds
  else if(kind<4.5){ float s=sin(p.x*.02+t*.6+p.z*.05)*sin(p.z*.07-t*.9); p.y+=s*1.6; float r=exp(-abs(p.x-40.)/420.); c*=(.35+.4*tw)*(.5+.9*max(0.,s))*(1.+r*(.8+1.6*al)); } // water under them
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(66);
      const inn = (): V3 => {
        for (;;) {
          const v: V3 = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1];
          if (Math.hypot(...v) < 1) return v.map((x) => x * (0.55 + 0.6 * r())) as V3;
        }
      };
      for (let i = 0; i < 52000; i++) {
        const s = inn(), sd = r(), b = 0.34 + 0.5 * r();
        for (const [x, z, k] of [[-1, -0.4, 0.7], [0, 1.6, 1], [1, -0.4, 0.7]]) G.pt(x * (0.6 + 0.5 * r()), 0, z, mul([1, 1, 1], b * k), 1.55, 0, sd, 0, ...s);
        if (i % 1500 === 0) yield;
      }
      SEATS.forEach((s, k) => {
        const sd = r();
        for (let i = 0; i < 150; i++) { const x = r() * 2 - 1; G.pt(x, 0, (1 - Math.abs(x)) * 4 * (r() - 0.35), mul([1, 1, 1], 0.42 + 0.3 * r()), 1.7, 1, sd, k, ...s); }
        G.pt(0, 0, 0, [0.55, 0.55, 0.55], 10, 1, sd, k, ...s);
        G.pt(0, 0, 0, [0.085, 0.085, 0.085], 80, 1, sd, k, ...s);
        for (let i = 0; i < 130; i++) G.pt(i / 130, 0, 0, [0.7, 0.7, 0.7], 1.35, 2, r(), k);
      });
      yield;
      for (let i = 0; i < 2600; i++) {
        const z = 560 - 900 * Math.pow(r(), 1.5), x = (r() * 2 - 1) * (420 + (560 - z) * 0.62) + 40, H = 40 + 92 * r(), ln = (r() - 0.5) * 36, c = mix3([0.16, 0.2, 0.42], [0.38, 0.26, 0.58], r()), b = 0.26 + 0.4 * r();
        for (let k = 0; k < 17; k++) { const h = (k + r()) / 17; G.pt(x + ln * h * h, -292 + (560 - z) * 0.02, z, mul(c, b * (0.3 + 0.9 * h)), 1.5 - 0.5 * h, 3, r(), 0, h, H, 0); }
        if (r() < 0.3) for (let j = 0; j < 16; j++) G.pt(x + ln + (r() - 0.5) * 3, -292 + (560 - z) * 0.02 + (r() - 0.5) * 4, z, mul([0.62, 0.42, 0.5], 0.6), 1.5, 3, r(), 0, 0.93 + 0.09 * r(), H, 0);
        if (i % 250 === 0) yield;
      }
      for (let i = 0; i < 42000; i++) {
        const z = 360 - 2300 * Math.pow(r(), 1.2), x = (r() * 2 - 1) * (500 + (360 - z) * 0.62) + 40;
        G.pt(x, -262, z, mul(mix3([0.24, 0.22, 0.5], [0.62, 0.42, 0.72], r()), 0.3 + 0.35 * r()), 1.5 + 0.6 * r(), 4, r(), 0);
        if (i % 5000 === 0) yield;
      }
      stars(G, r, 5, 3600, { z: 3200, y: 300, h: 2100 });
    },
    state(v, a, set) {
      g.begin(v);
      a[0] = g.to("all", set.all ?? 0, 0.05);
      a[2] = g.to("lit", set.lit ?? 0, 0.1);
      // while its light goes out it is still the one that was shown
      if (set.real >= 0) a[1] = set.real;
      else if (a[2] < 0.01) a[1] = -9;
      a[3] = set.hv ?? -9;
      a[4] = set.guess ?? -9;
      SEATS.forEach((s, k) => a.set(fly(s, v.t), 16 + 3 * k));
      return {
        cam: { ...cam, yaw: Math.sin(v.t * 0.05) * 0.06 },
        exp: 1.05, ap: 1.5, focus: 1040, fog: [2200, 4300], bloom: 0.98, bg: [0.0066, 0.0072, 0.017],
        glow: [[0.62, 0.96, 1.5, 2.6, [0.11, 0.052, 0.066]], [0.6, 0.7, 1.6, 2.8, [0.042, 0.026, 0.07]], [0.4, 0.2, 1.3, 1.6, [0.012, 0.014, 0.038]]],
      };
    },
    places: Object.fromEntries(SEATS.map((s, k) => [`b${k}`, (t: number) => fly(s, t)])),
  };
};
