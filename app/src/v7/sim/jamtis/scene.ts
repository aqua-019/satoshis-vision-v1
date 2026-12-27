/**
 * Address loom: each address is a row in one cloth, and each part of it is as wide as it is long.
 * Ported from docs/v7-mockups/pages/src/sims/50-jamtis.js. The data are the lengths of the parts, and `mark`, one
 * number for all of them (nothing here comes from loom.ts, or the scene would wait for every file of the page). From the
 * page come `set.lv` (what the key sees: 0 nothing, 1 what is likely his, 2 what came in, 3 all of it, 4 and he
 * can spend it) and `set.weave` (how often another row was asked for).
 */
import { Camera } from "@/stage/camera";
import { mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, onb, stars } from "../gx";
import { lcg } from "../random";

/** The cloth: its left edge, and how wide it is. */
const LEFT = -330, WIDTH = 660;
/** The colours of the parts, as light. */
const LIGHT: readonly V3[] = [[1.25, 0.92, 0.48], [0.82, 0.6, 1.5], [0.4, 1.28, 0.8], [0.5, 0.86, 1.5], [1.45, 0.6, 0.76], [1.2, 1.1, 0.46], [0.42, 1.14, 1.2], [0.95, 0.9, 1.05]];

/** The row that is on the loom in the still, and how far the shuttle has come in it. */
const ROW = 40.62;
/** One thread for each character. Of a very long address each stands for a few, and with no lengths there are as many as fit. */
const MOST = 1000, PLAIN = 240;

/** Where the name of part `i` hangs when the middle of it is at `x`: the first one beside the cloth, the others on it. */
function nameAt(i: number, x: number): V3 {
  if (!i) x -= 14;
  const v = !i ? 5 : i % 2 ? 8.6 : 7, s = v / 30;
  return [Math.round(x * (1 + 0.1 * s)), Math.round(82 - 150 * s * s - 36 * s + 30 * s * Math.sin(x * 0.0115 + v * 0.42)), -150 + v * 22];
}

export default (): Scene<{ parts: readonly number[]; mark?: number }> => {
  const g = glide(), cam = Camera({ yaw: -0.4, pitch: 0.4, d: 860, tx: 34, ty: 6, tz: 40, fov: 44, ox: 0.17, oy: -0.03 });
  /** `of`: the mark of the address that it is. `p0`, `p1` and so on: where the name of each part hangs. */
  const places: Record<string, () => V3 | null> = {};
  let sc = ROW, go = ROW + 1, rest = 0, asked = 0;
  return {
    cap: 330000,
    still: 8,
    cam,
    glsl: GX + `
vec3 cloth(float x,float v){ float s=v/30.; float y=74.-150.*s*s-36.*s; y+=30.*s*sin(x*.0115+v*.42-u_t*.75)+13.*s*sin(x*.027-u_t*1.05+v*.8); return vec3(x*(1.+.10*s)+70.*s*s*sin(u_t*.21+1.),y,-150.+v*22.); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),lv=u_a[0],S=u_a[1],fr=fract(S),par=mod(floor(S),2.);
  if(kind<.5){ float f=p.y; float x=p.x; float up=mod(q.x+floor(S),2.)<.5?1.:-1.; float open=sin(min(1.,fr*1.02)*3.14159); vec3 A=vec3(x,74.,-150.),B=vec3(x*1.34,262.,-700.); p=mix(A,B,f); float e=(f-.17)/.13; p.y+=up*open*34.*exp(-e*e)*ss(0.,.05,f); p.y+=sin(u_t*2.+x*.05)*1.2*f; c*=(.50+.30*tw)*(1.-.45*f); } // the warp, one thread for each character
  else if(kind<1.5){ float v=mod(S-aux+p.y,30.); float w=step(v-p.y,.999)*step(0.,v-p.y); float u=par>.5?1.-q.x:q.x; float on=mix(1.,step(u,fr),w); vec3 P=cloth(p.x,max(0.,v-1.)); p=P+vec3(0.,p.z,0.); float tip=w*gs(u-fr,.03); float fade=(1.-ss(21.,29.,v)); float sheen=.62+.75*pow(max(0.,sin(p.x*.0115+v*.42-u_t*.75+.9)),3.); c*=on*fade*sheen*(.62+.40*tw)*(1.+2.5*tip); } // the cloth: each row is an address
  else if(kind<2.5){ float ty=q.x,need=q.y; float v=mod(S-aux+.5,30.); float on=ss(1.2,2.,v)*(1.-ss(20.,28.,v)); float vis=ss(need-.55,need-.05,lv); float seen=ss(1.4,2.,lv); vec3 P=cloth(p.x,max(0.,v-1.)); P+=vec3(p.y,abs(p.z)*.25+6.,p.z)*mix(9./max(q.z,1.),1.,seen); vec3 K=ty<.5?vec3(.50,1.6,.92):ty<1.5?vec3(1.7,.90,.34):vec3(1.7,.36,.44); K=mix(vec3(.82,.80,1.05),K,seen); float pul=.8+.35*sin(u_t*1.9+aux*1.7+p.x); p=P; c*=K*vis*on*(.62+.4*tw)*pul; } // the knots: what came in, change, and what was spent
  else if(kind<3.5){ float u=par>.5?1.-fr:fr; vec3 P=vec3(mix(-372.,372.,u),78.,-158.); p=P+p*vec3(par>.5?-1.:1.,1.,1.); c*=.8+.35*tw; } // the shuttle
  else if(kind<4.5){ if(q.x>.5){ float e=(fr-.03)/.05; p.z+=exp(-e*e)*38.; } c*=(.44+.30*tw); } // the roller and the comb
  else if(kind<5.5){ float a=.30+.20*sin(u_t*2.2)*u_mo; vec3 l=p; l=rz(l,q.x*a); l=rx(l,-.9); p=l*1.25+cloth(150.,8.)+vec3(0.,64.+8.*sin(u_t*1.3),0.); c*=ss(3.5,4.,lv)*(.85+.4*tw); } // scissors, for the one who may do everything
  else if(kind<6.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else { c*=.4+.6*tw; }
}`,
    *build(G, { parts, mark = 0 }) {
      const r = rng(0x17f); // 383, the seed of the mockup
      const of = parts.flatMap((len, k) => Array<number>(len).fill(k)), long = of.length, n = Math.min(long, MOST) || PLAIN, X = (i: number) => LEFT + ((i + 0.5) / n) * WIDTH;
      const light = (i: number, b: number) => mul(LIGHT[(long ? of[Math.floor(((i + 0.5) / n) * long)] : 1) % LIGHT.length], b);
      // where they are long, a character has fewer grains, so that a row and the warp keep theirs
      const warp = Math.min(190, Math.round(47000 / n)), weft = Math.max(1, Math.round(3211 / n));
      for (let i = 0; i < n; i++) {
        if (i % 25 === 0) yield;
        const c = light(i, 0.34);
        for (let k = 0; k < warp; k++) G.pt(X(i), (k + r()) / warp, 0, c, 1.2, 0, r(), 0, i, 0, 0);
      }
      // thirty rows, each with a pattern of its own
      for (let k = 0; k < 30; k++) {
        yield;
        const R = lcg(k * 911 + 116);
        for (let j = 0; j < 6; j++) R();
        for (let i = 0; i < n; i++) {
          const c = light(i, 0.12 + 1.05 * Math.pow(R(), 2.4));
          for (let j = 0; j < weft; j++) G.pt(X(i) + (((r() - 0.5) * WIDTH) / n) * 1.05, ((j + r()) / weft) * 0.93, (r() - 0.5) * 2, c, 1.25, 1, r(), k, (i + 0.5) / n, i, 0);
        }
        const m = R() < 0.72 ? 1 + Math.floor(R() * 2) : 0;
        for (let j = 0; j < m; j++) {
          const x = LEFT + 100 + R() * (WIDTH - 160), t = R(), ty = t < 0.58 ? 0 : t < 0.78 ? 1 : 2, S = 7 + R() * 17, need = ty === 0 ? 1 : 3;
          for (let i = 0; i < 420; i++) { const p = onb(r, S); if (ty === 2 && Math.abs(p[1]) > S * 0.45) continue; G.pt(x, p[0], p[2], [0.52, 0.52, 0.52], 1.4, 2, r(), k, ty, need, S); }
          G.pt(x, 0, 0, [0.3, 0.3, 0.3], S * 3.2, 2, 0.5, k, ty, need, S);
        }
      }
      yield;
      for (let i = 0; i < 2200; i++) { const u = r() * 2 - 1, w = 9 * Math.pow(1 - u * u, 0.8), a = r() * 6.2832; G.pt(u * 46, Math.cos(a) * w * 0.7, Math.sin(a) * w, [1.5, 0.95, 0.45], 1.5, 3, r(), 0); }
      G.pt(40, 0, 0, [1.7, 1, 0.5], 18, 3, 0.5, 0);
      G.pt(40, 0, 0, [0.17, 0.11, 0.05], 140, 3, 0.5, 0);
      const wood = (x: number, y: number, z: number, b: number, comb = 0) => G.pt(x, y, z, mul([1, 0.7, 0.42], b), 1.45, 4, r(), 0, comb, 0, 0);
      for (let i = 0; i < 13000; i++) {
        if (i % 5000 === 0) yield;
        const a = r() * 6.2832, x = (r() * 2 - 1) * 470, R = 20 + (Math.floor(x / 9) % 2 ? 1.4 : 0);
        wood(x, 262 + Math.cos(a) * R, -712 + Math.sin(a) * R, 0.24 + 0.75 * Math.max(0, Math.cos(a - 0.5)));
      }
      for (const s of [-1, 1]) for (let i = 0; i < 1500; i++) { const a = r() * 6.2832, R = Math.sqrt(r()) * 42; wood(s * (476 + r() * 8), 262 + Math.cos(a) * R, -712 + Math.sin(a) * R, 0.5 + 0.3 * Math.cos(a * 6)); }
      yield;
      for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) wood(X(i) + 0.8, 44 + k * 8 + r() * 8, -206, 0.32, 1);
      for (let i = 0; i < 4200; i++) { const x = (r() * 2 - 1) * 352; wood(x, (r() < 0.5 ? 40 : 120) + (r() - 0.5) * 7, -206 + (r() - 0.5) * 7, 0.62, 1); }
      yield;
      for (const side of [-1, 1]) for (let i = 0; i < 1300; i++) {
        const t = r();
        if (t < 0.55) { const f = r(); G.pt(f * 56, (r() - 0.5) * (1 - f) * 8, 0, [1.1, 1.1, 1.25], 1.5, 5, r(), 0, side, 0, 0); }
        else { const a = r() * 6.2832; G.pt(-28 + Math.cos(a) * 13, -side * 11 + Math.sin(a) * 9, 0, [1.6, 0.9, 0.42], 1.6, 5, r(), 0, side, 0, 0); }
      }
      for (let i = 0; i < 2800; i++) G.pt((r() * 2 - 1) * 1000, (r() * 2 - 1) * 420, (r() * 2 - 1) * 560, mul([1, 0.86, 0.62], 0.08 + 0.42 * Math.pow(r(), 4)), 1.4 + r() * 1.6, 6, r(), 0);
      stars(G, r, 7, 2600, { z: 3000, y: -400, h: 2700 });
      for (const k in places) delete places[k];
      places.of = () => [mark, 0, 0];
      parts.reduce((from, len, i) => { const at = nameAt(i, LEFT + ((from + len / 2) / long) * WIDTH); places[`p${i}`] = () => at; return from + len; }, 0);
    },
    state(v, a, set) {
      const dt = g.begin(v), more = (set.weave ?? 0) - asked, left = go - sc;
      if (more > 0) { asked += more; go += more; rest = v.t; }
      if (!v.moving) sc = ROW;
      else if (left > 0.001) { sc += Math.min(left, dt * 0.48); rest = v.t; }
      else if (v.t - rest > 1.4) go += 1;
      a[0] = g.to("lv", set.lv ?? 0, 0.08);
      a[1] = sc;
      return {
        cam: { ...cam, yaw: -0.4 + Math.sin(v.t * 0.06) * 0.07, pitch: 0.4 + Math.sin(v.t * 0.045) * 0.025 },
        exp: 1.06, ap: 2, focus: 860, fog: [2200, 3900], bloom: 0.95, bg: [0.0066, 0.0078, 0.0114],
        glow: [[0.62, 0.62, 1.6, 1.7, [0.016, 0.042, 0.034]], [0.66, 0.22, 2.2, 3, [0.044, 0.028, 0.014]]],
      };
    },
    places,
  };
};
