/**
 * Attacks: a vessel that was cracked ten times. Nine cracks are mended with gold, one is still open.
 * Ported line by line from docs/v7-mockups/pages/src/monero/60-attacks.js.
 *
 * The page says which crack is picked (`sel`), and the vessel turns until that one is in front.
 */
import { clamp, mix3, mul, noise3, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { AT_FIRST, ATTACKS } from "./facts";

/** How wide the vessel is at each height, both from 0 to 1. */
const OUTLINE: [number, number][] = [[0, 0.40], [0.035, 0.43], [0.09, 0.38], [0.20, 0.62], [0.34, 0.90], [0.50, 1.0], [0.64, 0.93], [0.76, 0.66], [0.85, 0.42], [0.91, 0.385], [0.965, 0.45], [1, 0.53]];
const HIGH = 430, FOOT = -232;
const wide = (v: number): number => {
  v = clamp(v);
  let i = 0;
  while (i < OUTLINE.length - 2 && OUTLINE[i + 1][0] < v) i++;
  const a = OUTLINE[Math.max(0, i - 1)], b = OUTLINE[i], c = OUTLINE[i + 1], d = OUTLINE[Math.min(OUTLINE.length - 1, i + 2)], t = (v - b[0]) / (c[0] - b[0]);
  const m0 = ((c[1] - a[1]) / (c[0] - a[0])) * (c[0] - b[0]), m1 = ((d[1] - b[1]) / (d[0] - b[0])) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t;
  return ((2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m1) * 172;
};
/** A point of its wall: once around is 2π, and `out` lifts it off the glaze. */
const wall = (a: number, v: number, out = 0): V3 => { const R = wide(v) + out; return [Math.cos(a) * R, FOOT + v * HIGH, Math.sin(a) * R]; };

/** Where each of the ten broke it. */
const HEIGHT = [0.52, 0.40, 0.62, 0.33, 0.55, 0.44, 0.63, 0.36, 0.58, 0.47];
const CRACKS = ATTACKS.map((_, i): [number, number] => [i * 0.628 + (i % 2) * 0.10, HEIGHT[i]]);

/* kind 0: the glaze · 1 and 2: the seams, gold or still open · 3: what is thrown at it · 4: the flash where it
   lands · 5: dust out of the open one · 6: what floats in the room · 7: the plinth and the stars.
   u_a[0] is the turn of the vessel, and u_a[4..13] say how much each seam is lit up. */
const glsl = `
vec3 spin(vec3 v){ float a=u_a[0]; return vec3(v.x*cos(a)-v.z*sin(a),v.y,v.x*sin(a)+v.z*cos(a)); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.40*sin(u_t*(.5+1.6*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5);
  if(kind<.5){ vec3 n=spin(q); p=spin(p); float f=dot(n,normalize(u_eye-p)); float rim=pow(max(0.,1.-abs(f)),2.4); vec3 L=normalize(vec3(-.45,.75,.55)); float d=max(0.,dot(n,L)); vec3 H=normalize(L+normalize(u_eye-p)); float sp=pow(max(0.,dot(n,H)),46.); float v=smoothstep(-.10,.16,f); c*=(.14+.66*d+1.0*rim)*tw*mix(.04,1.,v); c+=vec3(1.,.98,.92)*sp*.9*v; }
  else if(kind<2.5){ vec3 n=spin(q); p=spin(p); float f=dot(n,normalize(u_eye-p)); float v=smoothstep(-.12,.16,f); float on=u_a[4+id]; float run=.6+.5*sin(seed*38.-u_t*2.3); if(kind<1.5)c*=mix(.10,1.,v)*(.62+.55*run)*(1.+1.9*on); else { float fl=.55+.45*sin(u_t*7.+seed*30.)*sin(u_t*3.1); c*=mix(.10,1.,v)*(.7+.6*fl)*(1.+1.3*on); } size*=1.+.40*on; }
  else if(kind<3.5){ vec3 tg=spin(p),n=spin(q); float f=fract(u_t*.085+seed)-aux*.028; float a=step(0.,f)*step(f,.56), b=step(.56,f); float g=clamp(f/.56,0.,1.); vec3 st=tg+n*560.+vec3(sin(seed*50.)*170.,cos(seed*31.)*150.+90.,sin(seed*77.)*120.); vec3 bo=tg+(reflect(normalize(tg-st),n)*300.)*(f-.56)*1.6-vec3(0.,190.,0.)*(f-.56)*(f-.56); p=mix(mix(st,tg,g*g),bo,b); float fr=smoothstep(-.1,.2,dot(n,normalize(u_eye-tg))); c*=(1.-aux)*mix(.35+.65*g,max(0.,1.-(f-.56)*5.),b)*mix(.25,1.,fr); size*=(1.-.6*aux); }
  else if(kind<4.5){ vec3 tg=spin(p),n=spin(q); float f=fract(u_t*.085+seed)-.56; float a=aux*6.283; vec3 u=normalize(cross(n,vec3(.1,1.,.2))),w=cross(n,u); float g=clamp(f*9.,0.,1.); p=tg+(u*cos(a)+w*sin(a))*g*46.+n*g*14.; c*=step(0.,f)*(1.-g)*1.8*smoothstep(-.1,.2,dot(n,normalize(u_eye-tg))); }
  else if(kind<5.5){ vec3 tg=spin(p); float f=fract(u_t*.13+seed); p=tg+vec3(sin(seed*60.)*9.*f,-f*f*190.,cos(seed*41.)*9.*f)+spin(q)*f*12.; c*=(1.-f)*tw; }
  else if(kind<6.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.045+seed*31.),sin(u_t*.055+seed*17.))*14.; c*=tw; }
  else { c*=.6+.55*tw; }
}`;

/** The first of the ten numbers that light up a seam. */
const LIT = 4;

export default (): Scene => {
  /** The turn of the vessel, and whether this is a single picture. */
  let turn = 0, still = false, last = -1;
  return {
    cap: 190000,
    still: 9,
    cam: { yaw: 0.10, pitch: 0.10, d: 1000, tx: -96, ty: -10, tz: 0, fov: 36 },
    glsl,
    *build(G: Geo) {
      const r = rng(108), nz = noise3(31);
      // a fine net of craquelure in the glaze
      const cells: V3[] = [];
      for (let i = 0; i < 230; i++) { const v = r(), a = r() * 6.283; cells.push(wall(a, v)); }
      for (let i = 0; i < 92000; i++) {
        if (i % 400 === 0) yield;
        let v = r();
        while (r() > wide(v) / 174) v = r();
        const a = r() * 6.283, p = wall(a, v), dr = (wide(Math.min(1, v + 0.01)) - wide(Math.max(0, v - 0.01))) / (0.02 * HIGH), n = [Math.cos(a), -dr, Math.sin(a)], l = Math.hypot(...n);
        let d1 = 1e9, d2 = 1e9;
        for (const s of cells) {
          const d = (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2 + (s[2] - p[2]) ** 2;
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        const cr = Math.exp(-(((Math.sqrt(d2) - Math.sqrt(d1)) / 1.7) ** 2));
        const band = Math.abs(v - 0.215) < 0.006 || Math.abs(v - 0.735) < 0.006 || Math.abs(v - 0.75) < 0.004 ? 1.6 : 1;
        const c = mix3([0.36, 0.70, 0.72], [0.62, 0.84, 0.98], nz(p[0] * 0.012 + 3, p[1] * 0.012, p[2] * 0.012));
        G.pt(...p, mul(c, (0.62 + 0.35 * r() + 0.9 * cr) * band), 1.45 + 0.4 * cr, 0, r(), 0, n[0] / l, n[1] / l, n[2] / l);
      }
      // the inside of the neck
      for (let i = 0; i < 4200; i++) { const v = 0.90 + 0.10 * r(), a = r() * 6.283; G.pt(...wall(a, v, -6), [0.16, 0.28, 0.30], 1.4, 0, r(), 0, -Math.cos(a), 0.2, -Math.sin(a)); }
      for (const [i, [a0, v0]] of CRACKS.entries()) {
        yield;
        const open = !!ATTACKS[i].open, seam = open ? 2 : 1, rr = rng(300 + i * 7), n: V3 = [Math.cos(a0), 0, Math.sin(a0)];
        const walk = (a: number, v: number, th: number, L: number, dp: number): void => {
          for (let k = 0; k < L; k++) {
            th += (rr() - 0.5) * 0.62;
            if (rr() < 0.06) th += (rr() - 0.5) * 1.7;
            const R = wide(v);
            a += (Math.cos(th) * 2.0) / R; v += (Math.sin(th) * 2.0) / HIGH;
            if (v < 0.10 || v > 0.84) break;
            const w = (1 - k / L) * (dp ? 0.8 : 1.5) + 0.35;
            for (let j = 0; j < (dp ? 3 : 6); j++) {
              const A = a + ((rr() - 0.5) * w * 1.9) / R, V = v + ((rr() - 0.5) * w * 1.9) / HIGH;
              G.pt(...wall(A, V, 1.2), open ? mul([1.9, 0.26, 0.16], 0.50 + 0.3 * rr()) : mul([1.75, 1.02, 0.24], 0.30 + 0.26 * rr()), 1.35 + rr() * 0.6, seam, rr(), i, Math.cos(A), 0, Math.sin(A));
            }
            if (k % 5 === 0) G.pt(...wall(a, v, 2), open ? [0.16, 0.022, 0.014] : [0.085, 0.050, 0.012], 8 * (1 - k / L) + 3, seam, rr(), i, Math.cos(a), 0, Math.sin(a));
            if (!dp && rr() < 0.030) walk(a, v, th + (rr() < 0.5 ? -1 : 1) * (0.6 + rr() * 0.6), (L * 0.38) | 0, 1);
          }
        };
        const br = 4 + ((rr() * 2) | 0);
        for (let b = 0; b < br; b++) { const th = (b / br) * 6.283 + rr() * 0.7; walk(a0, v0, th, (46 + rr() * 84) | 0, 0); }
        const p = wall(a0, v0, 2);
        for (let j = 0; j < 60; j++) { const q = wall(a0 + (rr() - 0.5) * 0.05, v0 + (rr() - 0.5) * 0.022, 1.5); G.pt(...q, open ? [1.3, 0.22, 0.14] : [1.2, 0.76, 0.22], 1.6, seam, rr(), i, ...n); }
        for (let s = 0; s < 2; s++) {
          const sd = rr();
          for (let j = 0; j < 34; j++) G.pt(...p, open ? [1.9, 0.4, 0.3] : [0.95, 1.15, 1.6], 3.4, 3, sd, j / 34, ...n);
          for (let j = 0; j < 46; j++) G.pt(...p, [1.6, 1.35, 1.0], 1.9, 4, sd, j / 46, ...n);
        }
        if (open) for (let j = 0; j < 900; j++) { const q = wall(a0 + (rr() - 0.5) * 0.5, v0 + (rr() - 0.5) * 0.20, 2); G.pt(...q, [0.62, 0.34, 0.30], 1.4 + rr(), 5, rr(), 0, ...n); }
      }
      yield;
      // a stone plinth and a ring of light on it
      for (let i = 0; i < 24000; i++) {
        if (i % 4000 === 0) yield;
        const a = r() * 6.283, q = Math.sqrt(r()), top = r() < 0.55, R = top ? 250 * q : 250, y = FOOT - 6 - (top ? 0 : r() * 60), L = top ? Math.exp(-(((R - 96) / 120) ** 2)) : 0.35;
        G.pt(Math.cos(a) * R, y, Math.sin(a) * R, mul([0.46, 0.42, 0.40], (0.10 + 0.32 * L) * (0.5 + 0.7 * nz(Math.cos(a) * R * 0.03, y * 0.05, Math.sin(a) * R * 0.03))), 1.4, 7, r(), 0);
      }
      for (let i = 0; i < 4200; i++) G.pt((r() - 0.5) * 1300, (r() - 0.5) * 800, (r() - 0.5) * 900, mul(mix3([1.0, 0.80, 0.45], [0.5, 0.7, 0.9], r()), 0.05 + 0.10 * r()), 1.4 + r() * 3.4, 6, r(), 0);
      for (let i = 0; i < 3400; i++) G.pt((r() - 0.5) * 4200, (r() - 0.35) * 2300, -1700 - r() * 600, mul(mix3([1, 0.92, 0.8], [0.72, 0.85, 1.15], r()), 0.10 + 1.0 * Math.pow(r(), 10)), 1.5 + r() * 2, 7, r(), 0);
    },
    state(v, a, set) {
      const sel = set.sel ?? AT_FIRST.sel;
      // the mockup goes a part of the way with each picture, sixty times a second
      const part = (k: number) => (v.moving && last >= 0 ? 1 - Math.pow(1 - k, (v.t - last) * 60) : 1), around = part(0.05), light = part(0.10);
      const way = 1.45 - CRACKS[sel][0] + Math.sin(v.t * 0.25) * 0.12 - turn;
      last = v.t; still = !v.moving;
      turn += ((((way + Math.PI) % 6.2832) + 6.2832) % 6.2832 - Math.PI) * around;
      a[0] = turn;
      for (let i = 0; i < CRACKS.length; i++) a[LIT + i] += ((i === sel ? 1 : 0) - a[LIT + i]) * light;
      return {
        exp: 1.10, ap: 4, focus: 880, fog: [2400, 4600], bloom: 1.08,
        cam: { ...this.cam, yaw: 0.10 + Math.sin(v.t * 0.06) * 0.07, pitch: 0.10 + Math.sin(v.t * 0.05) * 0.02 },
        glow: [[0.60, 0.46, 2.2, 2.0, [0.024, 0.034, 0.040]], [0.60, 0.86, 1.6, 3.6, [0.050, 0.034, 0.016]], [0.60, 0.10, 3, 3, [0.018, 0.022, 0.030]]],
        bg: [0.0100, 0.0095, 0.0125],
      };
    },
    // crack0 to crack9. In a picture that stands still, one at the back has no place that could be pointed at
    places: Object.fromEntries(CRACKS.map(([a0, v0], i) => ["crack" + i, (): V3 | null => {
      const [x, y, z] = wall(a0, v0, 3), at: V3 = [x * Math.cos(turn) - z * Math.sin(turn), y, x * Math.sin(turn) + z * Math.cos(turn)];
      return still && at[2] < 20 ? null : at;
    }])),
  };
};
