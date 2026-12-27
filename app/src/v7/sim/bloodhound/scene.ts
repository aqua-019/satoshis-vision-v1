/**
 * Bloodhound: a trail through the snow that splits sixteen ways at each of three payments, and a hound that takes one of them each time.
 * Ported from docs/v7-mockups/pages/src/sims/35-bloodhound.js. From the page come `set.run` (the number of the trail that the hound is
 * on, 0 as long as it waits), `set.open` (1: an open ledger, with the one way) and `set.rev` (1: the way of the coin is marked).
 * That way has more grains than any other, so each trail has points of its own: `data.run` is the one that they were built for.
 *
 * In the mockup those grains shine all the time, and the right way glows to the horizon before the hound has chosen. Here what it has
 * more than another (q.z is 2) is dark until the way is marked.
 */
import { Camera } from "@/stage/camera";
import { clamp, mix3, mul, noise3, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, onb, stars } from "../gx";
import { along, at, height, index, trail, way } from "./trail";

/** Where it waits on the first stretch, and how its legs stand on the still. */
const WAITS = 0.4, STRIDE = 2.2;

export default (): Scene<{ run: number }> => {
  const g = glide(), cam = Camera({ yaw: -0.78, pitch: 0.185, d: 600, tx: 60, ty: 52, tz: 110, fov: 46, ox: 0.1, oy: -0.1 });
  let s = WAITS, n = 0, legs = STRIDE, first = true, mark: V3 | null = null, seen = -1, look = [60, 110];
  return {
    cap: 227000,
    still: 8,
    cam,
    glsl: GX + `
float hh(vec2 x){ return 16.*sin(x.x*.0042+x.y*.0031)+9.*sin(x.y*.0105+1.)+5.*sin(x.x*.017); }
float side(vec2 x){ float a=abs(x.x)-(150.+max(0.,150.-x.y)*1.35); return pow(max(a,0.)*.012,1.35)*30.; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),op=u_a[4]; vec2 H=vec2(u_a[0],u_a[1]); float far=1.-ss(1500.,2900.,length(p-u_eye));
  if(kind<.5){ p.y+=hh(p.xz)+side(p.xz); float d=length(p.xz-H); c=c*(.55+.35*tw)*far+vec3(1.2,.62,.26)*.22*exp(-d/70.); } // snow
  else if(kind<1.5){ float sw=sin(u_t*.7+q.x*.02+seed*3.)*q.y*3.; p.x+=sw; p.y+=hh(q.xz)+side(q.xz); c*=(.6+.3*tw)*far; } // trees
  else if(kind<4.5){ float lv=kind-2.; float on=mix(1.,step(lv,.5)*step(.5,1.-lv)*0.+step(q.z,.5)*1.,op); p.y+=hh(p.xz)+2.5; float front=u_a[1]; float smell=.42+.9*gs(fract(q.x*2.-u_t*.35+q.y*.13),.13); float tr=step(.5,q.z); vec3 K=mix(vec3(.62,.48,1.18),vec3(1.7,.86,.30),tr*u_a[5]); float dim=mix(1.,mix(.30,1.,tr),op); float vis=mix(1.,tr,op); K=mix(K,vec3(1.7,.86,.30),op*tr); c*=K*smell*(.55+.4*tw)*vis*mix(1.,2.6,tr*max(u_a[5],op))*mix(1.,.36,(1.-tr)*u_a[5])*(1.-ss(2300.,3600.,length(p-u_eye))); size*=1.+.7*tr*max(u_a[5],op); c*=mix(1.,max(u_a[5],op),step(1.5,q.z)); } // the ways
  else if(kind<5.5){ float r=.5+.5*sin(u_t*1.2+aux); p.y+=hh(q.xz); c*=(.55+.4*tw)*(1.-.92*op)*(1.+.5*r*gs(aux-u_a[6],.3))*far; } // the rings of stones where it splits
  else if(kind<6.5){ float ph=u_a[3],lg=q.x,h=q.y; vec3 l=p; if(lg>.5&&lg<4.5){ float o=lg<1.5?0.:lg<2.5?3.3:lg<3.5?1.9:5.2; float sw=sin(ph+o)*.75*u_a[7]; float bend=max(0.,cos(ph+o))*u_a[7]; float a=sw*h; l.x+=sin(a)*26.*h; l.y+=(1.-cos(a))*20.*h+bend*h*h*9.; } else if(lg>4.5){ l.z+=sin(u_t*7.+h*2.)*7.*h; l.y+=sin(u_t*3.)*2.*h; }
     l.y+=abs(sin(ph))*2.6*u_a[7]; float hd=step(5.5,lg); if(hd>.5){ l.y+=-6.+4.*sin(u_t*5.)*(.4+.6*(1.-u_a[7])); }
     l*=1.42; l=ry(l,u_a[2]); p=l+vec3(H.x,hh(H)+2.,H.y); c*=(.17+.09*tw)*(lg>6.5?6.:1.); } // the hound
  else if(kind<7.5){ float f=fract(seed+u_t*.55); p=vec3(H.x,hh(H)+62.,H.y)+ry(vec3(86.+f*70.,-f*18.+q.y*14.*f,q.z*26.*f),u_a[2]); c*=(1.-f)*.55; } // its breath
  else if(kind<8.5){ p.y=mod(p.y-u_t*(14.+16.*seed)+800.,520.)-30.; p.x+=sin(u_t*.4+seed*40.)*22.; c*=(.5+.5*tw); } // snow that falls
  else { c*=.4+.6*tw; }
}`,
    *build(G, { run }) {
      const r = rng(21), n3 = noise3(5), T = index(trail(run).real);
      for (let i = 0; i < 66000; i++) {
        const z = 560 - 2700 * Math.pow(r(), 1.35), x = (r() * 2 - 1) * (330 + (560 - z) * 0.86);
        G.pt(x, (n3(x * 0.012, z * 0.012, 0) - 0.5) * 10, z, mul(mix3([0.32, 0.38, 0.66], [0.56, 0.6, 0.86], r()), 0.24 + 0.34 * r()), 1.45 + 0.7 * r(), 0, r(), 0);
        if (i % 4000 === 0) yield;
      }
      for (let i = 0; i < 430; i++) {
        const s = r() < 0.5 ? -1 : 1, z = 360 - 1900 * Math.pow(r(), 0.85), x = s * (210 + Math.max(0, 150 - z) * 1.42 + r() * 420), h = 70 + 90 * r(), sd = r(), c = mix3([0.16, 0.24, 0.44], [0.26, 0.3, 0.52], r()), n = z > -300 ? 170 : 60;
        for (let k = 0; k < n; k++) {
          const u = Math.pow(r(), 0.8), tier = 1 - ((u * 6) % 1) * 0.45, R = h * 0.26 * (1 - u) * tier, a = r() * 6.283, sn = r() < 0.22;
          G.pt(x + Math.cos(a) * R, 8 + u * h, z + Math.sin(a) * R, sn ? mul([0.6, 0.64, 0.9], 0.7) : mul(c, 0.5 + 0.6 * r()), 1.4, 1, sd, 0, x, u, z);
        }
        if (i % 30 === 0) yield;
      }
      // 1, 16, 256 and 4,096 ways. That of the coin has its light only when it is marked, but for as many grains as every other has
      for (const [l, each, more, wide, light, size] of [[0, 1500, 1500, 5, 0.9, 1.7], [1, 520, 1500, 3.4, 0.8, 1.5], [2, 110, 1500, 2, 0.55, 1.45], [3, 12, 1200, 0, 0.34, 1.5]]) for (let k = 0; k < 16 ** l; k++) {
        const t = k === T[l];
        for (let i = 0; i < (t ? more : each); i++) {
          const f = r(), w = way(l, k, f), x = wide ? w[0] + (r() - 0.5) * wide : w[0];
          G.pt(x, 0, w[1], [light, light, light], size, Math.min(2 + l, 4), r(), 0, f, l === 3 ? k * 0.37 : k, t ? 1 + +(i >= each) : 0);
        }
        if (k % 256 === 0 || (l < 3 && k % 32 === 0)) yield;
      }
      // rings of sixteen stones with a light on each
      const ring = (x: number, z: number, R: number, m: number, b: number, a: number) => {
        for (let k = 0; k < 16; k++) {
          const t = (k / 16) * 6.283, X = x + Math.cos(t) * R * 1.25, Z = z + Math.sin(t) * R * 0.8;
          for (let i = 0; i < m; i++) { const u = r(); G.pt(X + (r() - 0.5) * R * 0.1, u * R * 0.42, Z + (r() - 0.5) * R * 0.08, mul([0.66, 0.56, 1.1], b * (0.4 + 0.5 * u)), 1.45, 5, r(), a, x, 0, z); }
          G.pt(X, R * 0.46, Z, mul([1.2, 0.9, 1.6], b * 1.2), R * 0.09, 5, r(), a, x, 0, z);
        }
      };
      ring(...at(0, 0), 62, 80, 1, 0);
      for (let k = 0; k < 16; k++) ring(...at(1, k), 26, 16, 0.85, 1);
      for (let k = 0; k < 256; k++) { const [x, z] = at(2, k); G.pt(x, 7, z, [0.5, 0.4, 0.8], 7, 5, r(), 2, x, 0, z); }
      yield;
      // the hound: capsules, its nose toward +x
      const cap = (a: V3, b: V3, ra: number, rb: number, n: number, lg: number, col: V3, hf?: (f: number) => number) => {
        for (let i = 0; i < n; i++) {
          const f = r(), v = onb(r, 1), R = ra + (rb - ra) * f, [x, y, z] = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * f + v[j] * R);
          const rim = 0.16 + 1.5 * Math.pow(Math.max(0, v[1] * 0.75 + 0.12), 1.6) + 0.9 * Math.pow(1 - Math.abs(v[2] * 0.9), 4);
          G.pt(x, y, z, mul(col, rim), 1.35, 6, r(), 0, lg, hf ? hf(f) : 0, 0);
        }
      };
      const F: V3 = [0.86, 0.6, 0.46], D: V3 = [0.6, 0.42, 0.4];
      cap([-24, 34, 0], [2, 35, 0], 9.5, 11, 2600, 0, F); cap([2, 35, 0], [19, 36, 0], 11, 12.5, 2200, 0, F);
      cap([19, 40, 0], [36, 50, 0], 8.5, 6.4, 1500, 6, F); cap([36, 51, 0], [45, 52, 0], 7.4, 6.4, 1500, 6, F); cap([45, 50, 0], [59, 46, 0], 4.6, 3, 1100, 6, D);
      yield;
      cap([38, 52, 6.5], [36, 38, 9.5], 2.6, 3.4, 620, 6, D); cap([38, 52, -6.5], [36, 38, -9.5], 2.6, 3.4, 620, 6, D);
      for (const [x, l, z] of [[20, 1, 6], [20, 2, -6], [-25, 3, 6], [-25, 4, -6]]) {
        const bk = x < 0;
        cap([x, 33, z], [x + (bk ? -5 : 1), 17, z], bk ? 6.4 : 4.8, 3, 760, l, F, (f) => f * 0.5); cap([x + (bk ? -5 : 1), 17, z], [x + (bk ? -1 : 0), 2, z], 2.7, 2, 620, l, D, (f) => 0.5 + f * 0.5); cap([x + (bk ? -1 : 0), 1.5, z], [x + 5, 1.5, z], 2.4, 1.9, 200, l, D, () => 1);
      }
      cap([-31, 38, 0], [-46, 55, 0], 3, 1.2, 560, 5, F, (f) => f);
      G.pt(60, 47, 0, [1.6, 0.8, 0.3], 3.6, 6, 0.5, 0, 7, 0, 0);
      for (const z of [-4, 4]) G.pt(48, 55, z, [2, 1.2, 0.5], 3.2, 6, 0.5, 0, 7, 0, 0);
      for (let i = 0; i < 420; i++) G.pt(0, 0, 0, [0.5, 0.54, 0.72], 2.2, 7, r(), 0, 0, r() - 0.2, r() - 0.5);
      yield;
      for (let i = 0; i < 4200; i++) { const z = 560 - 1500 * r(); G.pt((r() * 2 - 1) * (300 + (560 - z) * 0.6), r() * 800, z, mul([0.72, 0.78, 1.05], 0.22 + 0.5 * Math.pow(r(), 3)), 1.5 + r() * 1.7, 8, r(), 0); }
      stars(G, r, 9, 4200, { z: 3100, y: 200, h: 2300 });
    },
    state(v, a, set, data) {
      const dt = g.begin(v), want = set.run ?? 0, { pick, real } = trail(data.run);
      // from where it waits it goes on, and after a run it is back at the start
      if (want !== n) { s = want && n ? 0 : WAITS; n = want; }
      // the points of a new trail come in the next moments, and it waits for them
      const here = !n || n === data.run;
      let goes = n > 0 && here && v.moving && s < 4;
      if (goes) { s = Math.min(4, s + dt * (s < 1 ? 0.52 : 0.6)); goes = s < 4; legs += goes ? dt * 13 : 0; }
      const l = Math.min(3, Math.floor(s)), f = clamp(s - l), P = index(set.open ? real : pick), [x, z] = way(l, P[l], f), [X, Z] = f > 0.97 && l < 3 ? way(l + 1, P[l + 1], 0.04) : way(l, P[l], Math.min(1, f + 0.02));
      a[0] = x; a[1] = z;
      if (Math.hypot(X - x, Z - z) > 0.01) a[2] = g.to(`head${n}`, Math.atan2(z - Z, X - x), 0.12);
      a[3] = legs;
      a[4] = g.to("open", set.open ?? 0, 0.07);
      // the light of the last trail does not fall on the next one
      a[5] = g.to(`shown${data.run}`, here ? set.rev ?? 0 : 0, 0.08);
      a[6] = s < 1 ? 0 : s < 2 ? 1 : 2;
      a[7] = g.to("gait", goes || first || !v.moving ? 1 : 0, 0.1);
      first = false;
      const k = s < 1.4 ? 1 : s < 2.4 ? 2 : 3, [mx, mz] = at(k, index(real)[k]), px = v.project([mx, height(mx, mz) + 14, mz])?.[0] ?? 0;
      mark = px > 380 && px < v.w - 150 ? [mx, height(mx, mz) + 14, mz] : null;
      // the camera follows for a moment longer. Is any of the coin's way in the picture when it rests? On a phone
      // the picture fades out at its foot, and the card stands there. Above that, what lies over it never hides the whole of the way
      const dx = clamp(x, -330, 330) * 0.62, dz = Math.min(0, z - 330) * 0.62;
      if (s < 4) seen = -1;
      else if (seen < 0) seen = +along(real).some(([X, Y, Z]) => { const p = v.project([X + look[0] - 60 - dx, Y, Z + look[1] - 110 - dz]); return p && Math.min(p[0], p[1], v.w - p[0], (v.w > 900 ? v.h : v.h * 0.93) - p[1]) > 20; });
      look = [60 + g.to("x", dx, 0.05), 110 + g.to("z", dz, 0.05)];
      return {
        cam: { ...cam, tx: look[0], tz: look[1], yaw: -0.78 + Math.sin(v.t * 0.05) * 0.04 },
        exp: 1.05, ap: 1.4, focus: 620, fog: [2400, 4400], bloom: 0.95, bg: [0.0064, 0.0078, 0.019],
        glow: [[0.62, 0.34, 1.5, 2.6, [0.024, 0.026, 0.07]], [0.62, 0.8, 1.5, 2.4, [0.03, 0.024, 0.06]]],
      };
    },
    places: {
      /** The number of the trail, once the hound has come to its end, and 1 if some of the coin's way is in the picture then. */
      end: () => (n && s === 4 ? [n, seen, 0] : null),
      /** Where the coin went, at the payment that the hound comes to. Null where there is no room for a word. */
      mark: () => mark,
    },
  };
};
