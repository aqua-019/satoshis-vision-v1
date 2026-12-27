/**
 * Lighthouse in fog: 1,024 boats on the water at night, one of them yours. The beam goes round, and only
 * a boat with the right byte lights up in it.
 * Ported from docs/v7-mockups/pages/src/sims/15-viewtags.js. From the page come `data.seed` (which night)
 * and `set.no` (1: without the byte, so every boat has to be opened).
 */
import { Camera } from "@/stage/camera";
import { mix3, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, dsc, glide, inb, stars } from "../gx";
import { night } from "./night";

/** So far to the side, in half heights. It is the mockup's 0.10 of half the width at 1,440 px, and the still lies under the picture at every width. */
const SIDE = (0.1 * 1440) / 846;

/** The stage's noise3(4) where z is a whole number. Taken from there, it would be in the first load of every simulator. */
function rough(): (x: number, y: number, z: number) => number {
  const r = rng(4), p = new Uint8Array(512), v = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
  p.copyWithin(256, 0);
  const f = (t: number) => t * t * (3 - 2 * t), l = (m: number, n: number, t: number) => m + (n - m) * t;
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), u = f(x - X), h = (i: number, j: number) => v[p[p[p[(X + i) & 255] + ((Y + j) & 255)] + z]];
    return l(l(h(0, 0), h(1, 0), u), l(h(0, 1), h(1, 1), u), f(y - Y));
  };
}

export default (): Scene<{ seed: number }> => {
  const g = glide();
  let shown = NaN, mine: V3 = [0, 0, 0], th = NaN, no = 0;
  const cam = Camera({ yaw: 0, pitch: 0.255, d: 900, tx: 40, ty: 74, tz: -190, fov: 42 });
  return {
    cap: 280000,
    still: 8,
    cam,
    glsl: GX + `
const vec2 LH=vec2(196.,150.);
float wav(vec2 x){ return sin(x.x*.012+x.y*.021-u_t*.95)*3.6+sin(x.x*.031-x.y*.014+u_t*1.3)*2.2+sin(x.y*.055+u_t*1.7)*1.4; }
float dif(float a){ return abs(mod(u_a[0]-a+1.5708,3.14159)-1.5708); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),no=u_a[1]; float far=1.-ss(1500.,3000.,length(p-u_eye));
  if(kind<.5){ vec2 v=p.xz-LH; float r=length(v),d=dif(atan(v.x,v.y)); p.y+=wav(p.xz); float cr=pow(max(0.,sin(p.x*.012+p.z*.021-u_t*.95+seed*.7)),7.); float b=gs(d,.13+20./r)*ss(60.,240.,r)*exp(-r/900.); c=c*(.40+.42*tw)*(1.+cr*1.1)*far+vec3(.62,.54,1.05)*b*(.45+.9*tw)*q.x; } // the sea, bright where the beam is
  else if(kind<1.5){ float fl=q.x; float ph=mod(u_a[0]-q.y,3.14159)/u_a[2]; float hit=gs(dif(q.y),.075); float since=exp(-ph*.55);
     float mt=step(.5,fl),me=step(1.5,fl); float open=mix(mt,1.,no); p.y+=wav(vec2(q.z,seed*900.))*1.1; float lamp=step(1.5,aux),col=step(2.5,aux);
     vec3 base=c*(.42+.3*tw+1.5*hit); vec3 lk=mix(vec3(.72,.52,1.35),vec3(1.7,.84,.28),mt*(1.-no)); vec3 L=c*lk*(.62+.40*tw+2.4*hit+open*2.4*since); L=mix(L,c*vec3(.66,1.75,.98)*(1.7+.7*tw),me*(1.-no)*ss(.0,.2,u_a[5]));
     vec3 K=mix(vec3(1.0,.62,1.5)*.30*no*since,vec3(1.6,.80,.26)*since,mt*(1.-no)); K=mix(K,vec3(.55,1.7,.92)*(.9+.3*tw),me*(1.-no)*ss(.0,.2,u_a[5])); c=mix(mix(base,L,lamp),c*K,col)*far; size*=1.+.7*hit*lamp; } // boats, their lamps, and the light over each that has to be opened
  else if(kind<2.5){ float side=ss(-.6,1.,q.x); c*=(.42+.3*tw)*(.45+.8*side); c+=vec3(.8,.62,1.3)*.30*aux*(.7+.3*tw); } // the rock and the tower
  else if(kind<3.5){ float a=u_a[0]+aux*3.14159+p.y; float r=p.x; vec3 D=vec3(sin(a),0.,cos(a)); vec3 P=vec3(LH.x,214.,LH.y)+D*r; P.y+=-r*.125+p.z*(6.+r*.045); P+=q*2.; float dust=.55+.75*tw; c*=dust*exp(-r/760.)*(1.-.62*ss(.02,.12,abs(p.y)))*mix(1.,.85,no); p=P; c*=1.-ss(1800.,3200.,length(P-u_eye)); } // the beam
  else if(kind<4.5){ c*=.8+.25*sin(u_t*2.)*u_mo; } // the lamp in the tower
  else if(kind<5.5){ vec2 v=p.xz-LH; p.x+=mod(u_t*q.x+seed*2600.,2600.)-1300.; v=p.xz-LH; float d=dif(atan(v.x,v.y)); c*=(.5+1.8*gs(d,.22)*exp(-length(v)/900.))*ss(0.,300.,1300.-abs(p.x)); } // fog
  else { c*=.4+.6*tw; }
}`,
    *build(G, { seed }) {
      const r = rng(9), { boats, mine } = night(seed);
      for (let i = 0; i < 120000; i++) {
        const z = 470 - 2300 * Math.pow(r(), 1.5), x = (r() * 2 - 1) * (460 + (470 - z) * 0.72) + 60;
        G.pt(x, 0, z, mul(mix3([0.12, 0.2, 0.42], [0.24, 0.34, 0.62], r()), 0.22 + 0.36 * r()), 1.4 + 0.8 * r(), 0, r(), 0, 0.4 + 0.6 * r(), 0, 0);
        if (i % 5000 === 0) yield;
      }
      for (let b = 0; b < boats.length; b++) {
        const { x, z, fits } = boats[b], f = b === mine ? 2 : fits ? 1 : 0, s = r(), a = Math.atan2(x - 196, z - 150);
        for (let i = 0; i < 22; i++) { const u = r() * 2 - 1, h = r(); G.pt(x + u * 9 * (1 - 0.35 * (1 - h)), 1 + h * 5 + u * u * 3, z + (r() - 0.5) * 4 * (1 - u * u), [0.62, 0.52, 0.72], 1.2, 1, s, 1, f, a, x); }
        G.pt(x, 17, z, [1, 1, 1], 3.1, 1, s, 2, f, a, x);
        if (f) G.pt(x, 17, z + 0.5, [0.2, 0.2, 0.2], 30, 1, s, 2, f, a, x);
        for (let i = 0; i < (f ? 150 : 16); i++) { const h = r(); G.pt(x + (r() - 0.5) * (f ? 3 : 1.2), 18 + h * (f ? 150 : 34), z, mul([1, 1, 1], (1 - h) * (f ? 1 : 0.8)), f ? 1.7 : 1.2, 1, s, 3, f, a, x); }
        if (b % 128 === 0) yield;
      }
      // a rock, a tower with a band, a gallery, a lantern
      const n3 = rough();
      for (let i = 0; i < 9000; i++) {
        const [a, b] = dsc(r, 1), R = 74 * (0.75 + 0.5 * n3(a * 2 + 5, b * 2 + 5, 1)), h = Math.max(0, 1 - Math.hypot(a, b)), x = 196 + a * R * 1.25, z = 150 + b * R;
        G.pt(x, -4 + Math.pow(h, 0.6) * 34 * (0.7 + 0.6 * n3(a * 5, b * 5, 3)), z, mul([0.4, 0.36, 0.5], 0.25 + 0.35 * r()), 1.5, 2, r(), 0.25 * h, a, 0, 0);
      }
      yield;
      for (let i = 0; i < 17000; i++) {
        const h = r(), a = r() * 6.283, R = 22 - 9 * h, band = (h * 4.2 + a / 6.283) % 1 < 0.42;
        G.pt(196 + Math.cos(a) * R, 26 + h * 164, 150 + Math.sin(a) * R, mul(band ? [0.95, 0.45, 0.5] : [0.84, 0.8, 0.95], 0.3 + 0.35 * r()), 1.35, 2, r(), 0.35 * Math.pow(h, 3), Math.cos(a) * 0.7 + Math.sin(a) * 0.4, 0, 0);
        if (i % 5000 === 0) yield;
      }
      for (let i = 0; i < 2200; i++) { const a = r() * 6.283, t = r(); G.pt(196 + Math.cos(a) * (t < 0.5 ? 20 : 17), 190 + (t < 0.5 ? r() * 2 : r() * 9), 150 + Math.sin(a) * (t < 0.5 ? 20 : 17), mul([0.8, 0.76, 0.95], 0.5), 1.3, 2, r(), 0.6, Math.cos(a), 0, 0); }
      for (let i = 0; i < 1600; i++) { const a = r() * 6.283, h = r(); G.pt(196 + Math.cos(a) * 13 * (1 - h), 228 + h * 17, 150 + Math.sin(a) * 13 * (1 - h), mul([0.95, 0.45, 0.5], 0.5), 1.3, 2, r(), 0.4, Math.cos(a), 0, 0); }
      for (let i = 0; i < 700; i++) { const p = inb(r, 9); G.pt(196 + p[0], 213 + p[1], 150 + p[2], [1.8, 1.6, 1.9], 1.8, 4, r(), 0); }
      G.pt(196, 213, 150, [1.6, 1.4, 1.9], 24, 4, 0.5, 0);
      G.pt(196, 213, 150, [0.17, 0.14, 0.24], 240, 4, 0.5, 0);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 38000; i++) {
        const R = 12 + 1800 * Math.pow(r(), 1.25), o = (r() + r() + r() + r() - 2) * 0.062;
        G.pt(R, o, r() + r() - 1, [0.36, 0.33, 0.6], 1.15 + R * 0.0006, 3, r(), k, (r() - 0.5) * 4, (r() - 0.5) * 4, (r() - 0.5) * 4);
        if (i % 5000 === 0) yield;
      }
      for (let i = 0; i < 70; i++) G.pt(0, 10 + r() * 70, 60 - 1500 * Math.pow(r(), 0.7), mul([0.42, 0.4, 0.64], 0.011 + 0.01 * r()), 420 + 300 * r(), 5, r(), 0, 6 + 10 * r(), 0, 0);
      stars(G, r, 6, 4200, { z: 3300, y: 120, h: 2300 });
    },
    state(v, a, set, { seed }) {
      const dt = g.begin(v);
      if (seed !== shown) { const n = night((shown = seed)), b = n.boats[n.mine]; mine = [b.x, 172, b.z]; }
      no = g.to("no", set.no ?? 0, 0.05);
      // without the byte there is more to do for each boat, so the beam takes longer
      const w = 0.4 / (1 + 0.54 * no);
      th = v.moving && th === th ? th + Math.min(dt, 0.1) * w : 2.62 + v.t * 0.4;
      a[0] = th; a[1] = no; a[2] = w; a[5] = Math.min(1, v.t * 0.12);
      return {
        cam: { ...cam, ox: (SIDE * v.h) / v.w, yaw: Math.sin(v.t * 0.05) * 0.05 },
        exp: 1.06, ap: 1.6, focus: 900, fog: [2300, 4200], bloom: 1, bg: [0.0068, 0.008, 0.018],
        glow: [[0.62, 0.34, 1.5, 2.6, [0.034, 0.028, 0.07]], [0.3, 0.62, 1.6, 3, [0.012, 0.016, 0.04]]],
      };
    },
    places: { mine: () => (no < 0.5 ? mine : null) },
  };
};
