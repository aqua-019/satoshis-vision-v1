/**
 * Sources: every number hangs on a thread. The threads come from outside, pass through one ring, which is our
 * server, and end at the numbers. Ported line by line from docs/v7-mockups/pages/src/about/10-threads.js.
 */
import { hexl, mix3, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";

/*
 * kind 1: the threads, with what runs along them · 2: the weights at their ends · 3: the ring · 4: what fills it ·
 * 5: what stands at the far ends · 6: stars
 *
 * One thing is not in the mockup: u_a[32 + k] is 0 while the thread of number k is whole, 1 when its source is
 * silent and the last good number is shown, 2 when there is none. The thread then looks as the page draws it below:
 * with gaps and nothing running, and at 2 it falls down after .4 of its way.
 */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.40*sin(u_t*(.6+1.6*fract(seed*7.3))+seed*60.)*u_mo; float any=step(-.5,u_a[0]);
  if(kind<2.5){ float off=u_a[32+int(aux+.5)]; float old=min(off,1.); float gone=max(off-1.,0.);
    if(kind<1.5){ float f=q.x; float on=gs(aux-u_a[0],.3); float same=gs(q.z-u_a[1],.3); p.x+=sin(u_t*.75+aux*1.9)*7.*f*f; p.z+=cos(u_t*.6+aux*1.3)*5.*f*f; p.y+=sin(f*3.14159*2.+u_t*1.6+aux)*1.6; p.y-=on*u_a[2]*16.*f*f; float run=gs(fract(f-u_t*.20-aux*.137),.022)+.7*gs(fract(f-u_t*.20-aux*.137-.5),.018); run*=1.-old; float b=mix(1.,mix(.30,1.55,on)+.22*same,any);
      float gap=mod(floor(f*13.),3.); float fall=clamp((f-.40)/.22,0.,1.); b*=mix(1.,mix(abs(gap-1.)<.5?.10:.5,f<.40?.5:f<.62?.6:0.,gone),old); p.y-=gone*fall*fall*52.; p.x-=gone*(min(f,.62)-.40)*120.*step(.40,f);
      c*=b*(.62+.30*tw+(2.6+2.*on)*run); size*=1.+.9*run+.35*on; }
    else { float on=gs(aux-u_a[0],.3); p.x+=sin(u_t*.75+aux*1.9)*7.; p.z+=cos(u_t*.6+aux*1.3)*5.; p.y-=on*u_a[2]*16.; c*=mix(.62,1.8,on)*(.8+.3*tw); c*=mix(1.,mix(.5,.16,gone),old); size*=1.+.25*on; } }
  else if(kind<3.5){ float fl=pow(max(0.,sin(q.x*3.+u_t*1.4)),5.); c*=.62+.35*tw+1.3*fl; }
  else if(kind<4.5){ float r=length(q.xy); float a=atan(q.y,q.x)+u_t*(.35-.22*r); vec3 ax=vec3(.994,0.,.105),ay=vec3(-.031,.953,.300); p=vec3(176.,64.,-160.)+(ax*cos(a)+ay*sin(a))*r*78.; c*=(.35+.6*tw)*(.5+.5*sin(r*22.-u_t*2.)); }
  else if(kind<5.5){ float on=gs(aux-u_a[1],.3); float an=q.y<0.?sin(u_t*-q.y)*.75:q.y*u_t; vec3 C=vec3(u_a[8+3*int(aux+.5)],u_a[9+3*int(aux+.5)],u_a[10+3*int(aux+.5)]); vec3 v=p; v=vec3(v.x*cos(an)-v.z*sin(an),v.y,v.x*sin(an)+v.z*cos(an)); p=C+v; p.y+=sin(u_t*.5+aux*2.)*3.; float bl=q.z>.5?step(.35,fract(u_t*(.4+fract(seed*5.)*.7)+seed*9.)):1.; c*=(.66+.34*tw)*(.35+.65*bl)*mix(.92,1.75,on*any); }
  else { c*=.5+.65*tw; }
}`;

type End = "node" | "market" | "census" | "pools" | "facts" | "code" | "you" | "model";
/** Where a thread can end: the place, the colour, and whether it is made here. In the order of the page. */
const SRC: Record<End, { p: V3; c: string; own?: 1 }> = {
  node: { p: [-262, 150, -470], c: "#8CFFB8" },
  market: { p: [-24, 232, -520], c: "#FFC46B" },
  census: { p: [212, 246, -520], c: "#7FC4FF" },
  pools: { p: [436, 196, -470], c: "#FF9A4A" },
  facts: { p: [590, 150, -400], c: "#B99BFF" },
  code: { p: [700, 34, -330], c: "#6FE8C4" },
  you: { p: [262, -214, 30], c: "#F5EFE6", own: 1 },
  model: { p: [618, -196, 60], c: "#FF9CC2", own: 1 },
};
const ENDS = Object.keys(SRC) as End[], at = (k: End) => ENDS.indexOf(k);
/** The twelve numbers: where each hangs, and from what. In the order of the page. */
const NUM: [End, V3][] = [
  ["market", [34, -62, 120]], ["market", [-112, 2, 40]], ["node", [-92, -104, 100]], ["node", [-66, -172, 140]],
  ["node", [118, -142, 90]], ["census", [190, -46, 110]], ["census", [312, -84, 60]], ["pools", [372, -24, 90]],
  ["facts", [462, -100, 110]], ["code", [566, -62, 70]], ["you", [86, -204, 150]], ["model", [420, -190, 120]],
];
const RING: V3 = [176, 64, -160];

const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
const bez = (a: V3, b: V3, c: V3, d: V3, f: number) =>
  [0, 1, 2].map((i) => { const g = 1 - f; return g * g * g * a[i] + 3 * g * g * f * b[i] + 3 * g * f * f * c[i] + f * f * f * d[i]; }) as V3;

/** The way of thread k, from its source (0) through the ring (.5) to its number (1). What is made here goes past the ring. */
function way(k: number): (f: number) => V3 {
  const [end, N] = NUM[k], { p: S, own } = SRC[end], a = (k / 12) * 6.283;
  if (own) return (f) => bez(S, [S[0] + (N[0] - S[0]) * 0.2, S[1] + 116, S[2]], [N[0], N[1] + 104, N[2] - 20], [N[0], N[1] + 13, N[2]], f);
  const P: V3 = [RING[0] + Math.cos(a) * 40, RING[1] + Math.sin(a) * 38, RING[2] - Math.sin(a) * 12];
  const far = (u: V3, v: V3) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
  const to = [0, 1, 2].map((i) => N[i] - S[i]), T = to.map((x) => x / Math.hypot(...to)), l1 = far(S, P) * 0.4, l2 = far(P, N) * 0.42;
  return (f) => f < 0.5
    ? bez(S, [lerp(S[0], P[0], 0.3), S[1] - 10, S[2] + 110], [P[0] - T[0] * l1, P[1] - T[1] * l1, P[2] - T[2] * l1], P, f * 2)
    : bez(P, [P[0] + T[0] * l2, P[1] + T[1] * l2, P[2] + T[2] * l2], [N[0], N[1] + 120, N[2] - 14], [N[0], N[1] + 13, N[2]], f * 2 - 1);
}

const cam = { yaw: 0.1, pitch: 0.075, d: 1120, tx: 120, ty: 4, tz: -150, fov: 40 };

export default (): Scene => {
  let picked = 0, pull = 1, turn = 0;
  /** Where number k hangs at the second t: the wind moves it, and the picked one is pulled down. */
  const hangs = (k: number) => (t: number): V3 => {
    const N = NUM[k][1];
    return [N[0] + Math.sin(t * 0.75 + k * 1.9) * 7, N[1] - (k === picked ? pull * 16 : 0), N[2] + Math.cos(t * 0.6 + k * 1.3) * 5];
  };

  return {
    cap: 80_000,
    still: 8,
    cam,
    glsl,

    build(G) {
      const r = rng(77), h = ENDS.map((k) => hexl(SRC[k].c, 1.45));
      // the threads, each with a haze round it and a weight at its end
      NUM.forEach(([end, N], k) => {
        const s = at(end), fn = way(k);
        for (let i = 0; i < 1300; i++) {
          const f = i / 1300, p = fn(f);
          G.pt(p[0] + (r() - 0.5) * 1.1, p[1] + (r() - 0.5) * 1.1, p[2] + (r() - 0.5) * 1.1, mul(h[s], 0.44), 1.45, 1, r(), k, f, 0, s);
        }
        for (let i = 0; i < 120; i++) { const f = i / 120, p = fn(f); G.pt(p[0], p[1], p[2], mul(h[s], 0.026), 22, 1, r(), k, f, 0, s); }
        for (let i = 0; i < 420; i++) {
          const v = r(), w = v < 0.72 ? 7.4 * Math.sin(Math.pow(v / 0.72, 1.25) * 1.75) : 7.4 * Math.sqrt(Math.max(0, 1 - ((v - 0.72) / 0.28) ** 2)), A = r() * 6.283, y = 13 - v * 25;
          G.pt(N[0] + Math.cos(A) * w, N[1] + y, N[2] + Math.sin(A) * w, mul(h[s], 0.34 + 0.4 * r()), 1.5, 2, r(), k);
        }
        G.pt(N[0], N[1] - 2, N[2], mul(h[s], 0.13), 66, 2, 0.5, k);
      });
      // the ring, and what fills it
      const ax = [0.994, 0, 0.105], ay = [-0.031, 0.953, 0.3], nn = [-0.1, -0.3, 0.95];
      const on = (x: number, y: number, z: number, j: number) => RING[j] + ax[j] * x + ay[j] * y + nn[j] * z;
      for (let i = 0; i < 9000; i++) {
        const a = r() * 6.283, b = r() * 6.283, q = 5.4 * Math.sqrt(0.55 + 0.45 * r()), R = 80 + Math.cos(b) * q, x = Math.cos(a) * R, y = Math.sin(a) * R, z = Math.sin(b) * q;
        G.pt(on(x, y, z, 0), on(x, y, z, 1), on(x, y, z, 2), mul([0.8, 0.93, 1], 0.3 + 0.4 * r()), 1.5, 3, r(), 0, a, 1, 0);
      }
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * 6.283, x = Math.cos(a) * 80, y = Math.sin(a) * 80;
        G.pt(on(x, y, 0, 0), on(x, y, 0, 1), on(x, y, 0, 2), [0.03, 0.046, 0.054], 48, 3, r(), 0, a, 1, 0);
      }
      for (let i = 0; i < 3600; i++) { const a = r() * 6.283, q = Math.sqrt(r()); G.pt(0, 0, 0, mul([0.55, 0.8, 1], 0.13 + 0.12 * r()), 1.5, 4, r(), 0, Math.cos(a) * q, Math.sin(a) * q, 0); }

      // what stands at the far ends
      const O = (k: End, x: number, y: number, z: number, g: number, size = 1.5, spin = 0, blink = 0) => G.pt(x, y, z, mul(h[at(k)], g), size, 5, r(), at(k), 0, spin, blink);
      // six towers
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * 6.283, cx = Math.cos(a) * 44, cz = Math.sin(a) * 30, high = 54 + 18 * (((t * 37) % 7) / 7);
        for (let i = 0; i < 620; i++) {
          const f = (r() * 4) | 0, u = (r() - 0.5) * 17, w = (r() - 0.5) * 17, y = r() * high - 34, ln = ((y + 40) % 8) / 8 < 0.16;
          const X = f === 0 ? -8.5 : f === 1 ? 8.5 : u, Z = f < 2 ? w : f === 2 ? -8.5 : 8.5;
          O("node", cx + X, y, cz + Z, ln ? 0.62 : 0.18 + 0.12 * r());
        }
        for (let i = 0; i < 26; i++) O("node", cx + (r() - 0.5) * 13, r() * high - 32, cz + 9, 1.5, 2.6, 0, 1);
      }
      // a coin
      for (let i = 0; i < 4200; i++) {
        const a = r() * 6.283, rim = r() < 0.44, q = rim ? 44 + r() * 4 : Math.sqrt(r()) * 44, z = (r() - 0.5) * (rim ? 11 : 2) + (rim ? 0 : r() < 0.5 ? -4 : 4);
        O("market", Math.cos(a) * q, Math.sin(a) * q, z, (rim ? 0.46 : 0.13) * (0.7 + 0.6 * r()), 1.5, -0.55);
      }
      for (let i = 0; i < 900; i++) { const f = r(), y = -22 + f * 44, x = Math.sin(f * 6.283) * -13; O("market", x + (r() - 0.5) * 3, y, r() < 0.5 ? -6 : 6, 0.95, 1.7, -0.55); }
      // a globe with lights on it
      for (let i = 0; i < 2600; i++) { const v = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - v * v); O("census", Math.cos(a) * q * 47, v * 47, Math.sin(a) * q * 47, 0.17 + 0.12 * r(), 1.4, 0.22); }
      for (let i = 0; i < 464; i++) { const v = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - v * v); O("census", Math.cos(a) * q * 48, v * 48, Math.sin(a) * q * 48, 1.25, 2.3, 0.22, i % 4 ? 0 : 1); }
      for (let l = 0; l < 5; l++) for (let i = 0; i < 260; i++) { const a = (i / 260) * 6.283, v = (l - 2) * 0.36, q = Math.sqrt(1 - v * v); O("census", Math.cos(a) * q * 47, v * 47, Math.sin(a) * q * 47, 0.3, 1.2, 0.22); }
      // three toothed wheels
      for (let k = 0; k < 3; k++) for (let i = 0; i < 1100; i++) {
        const a = r() * 6.283, q = 20 + k * 13 + (r() - 0.5) * 2.4, tooth = Math.sin(a * (9 + k * 4)) > 0.2 ? 3.6 : 0;
        O("pools", Math.cos(a) * (q + tooth), Math.sin(a) * (q + tooth), (r() - 0.5) * 9 - k * 5, 0.24 + 0.34 * r());
      }
      for (let j = 0; j < 8; j++) for (let i = 0; i < 120; i++) { const f = r(); O("pools", Math.cos(j * 0.785) * f * 46, Math.sin(j * 0.785) * f * 46, -4, 0.5, 1.4); }
      for (let i = 0; i < 260; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 7; O("pools", Math.cos(a) * q, Math.sin(a) * q, 2, 1.2, 1.8); }
      // an open book
      for (const sd of [-1, 1]) for (let i = 0; i < 2100; i++) {
        const u = r(), v = r() * 2 - 1, x = sd * (2 + u * 50), z = v * 34, y = Math.sin(u * 3) * 9 - 6, line = Math.abs((((v + 1) * 6) % 1) - 0.5) < 0.13 && u > 0.12 && u < 0.86;
        O("facts", x, y + z * 0.55, z * 0.84, line ? 0.95 : 0.2 + 0.12 * r(), line ? 1.6 : 1.4);
      }
      for (let i = 0; i < 500; i++) { const sd = r() < 0.5 ? -1 : 1; O("facts", sd * (2 + r() * 50), -12 + (r() * 2 - 1) * 34 * 0.55, (r() * 2 - 1) * 34 * 0.84, 0.16); }
      // branches that part and meet
      [[0, -46, 0, 0, 46, 0], [0, -20, 0, -30, 18, 6], [0, -6, 0, 32, 30, -8], [-30, 18, 6, -30, 44, 6], [32, 30, -8, 32, 50, -8], [0, 14, 0, 18, 46, 14]].forEach((b) => {
        for (let i = 0; i < 260; i++) { const f = r(), e = f * f * (3 - 2 * f); O("code", lerp(b[0], b[3], e) + (r() - 0.5) * 1.6, lerp(b[1], b[4], f) + (r() - 0.5) * 1.6, lerp(b[2], b[5], e) + (r() - 0.5) * 1.6, 0.52, 1.5, 0.18); }
      });
      [[0, -46, 0], [0, -20, 0], [0, -6, 0], [0, 14, 0], [0, 46, 0], [-30, 18, 6], [-30, 44, 6], [32, 30, -8], [32, 50, -8], [18, 46, 14]].forEach((p) => {
        for (let i = 0; i < 210; i++) { const v = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - v * v); O("code", p[0] + Math.cos(a) * q * 5.4, p[1] + v * 5.4, p[2] + Math.sin(a) * q * 5.4, 0.85, 1.6, 0.18); }
      });
      // an abacus in its frame
      for (let k = 0; k < 2; k++) for (let i = 0; i < 900; i++) {
        const e = (r() * 4) | 0, u = r() * 2 - 1, x = e < 2 ? u * 34 : e === 2 ? -34 : 34, y = e < 2 ? (e ? -20 : 20) : u * 20;
        O("you", x, y + 8, k * 3, 0.5 + 0.3 * r());
      }
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 120; i++) O("you", (r() * 2 - 1) * 34, -6 + row * 9.4, 1, 0.26, 1.1);
        for (let b = 0; b < 6; b++) {
          const x = -27 + b * 7 + (b < (row * 5) % 6 ? 0 : 18);
          for (let i = 0; i < 46; i++) { const v = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - v * v); O("you", x + Math.cos(a) * q * 3, -6 + row * 9.4 + v * 3.6, 1 + Math.sin(a) * q * 3, 0.95); }
        }
      }
      // a spinning top
      for (let i = 0; i < 2600; i++) {
        const v = r(), w = v < 0.16 ? 2.4 : v < 0.56 ? 26 * Math.sin(((v - 0.16) / 0.4) * 1.57) : 26 * (1 - (v - 0.56) / 0.44), a = r() * 6.283;
        O("model", Math.cos(a) * w, 26 - v * 58, Math.sin(a) * w, (Math.floor(a * 2.2) % 2 ? 0.62 : 0.24) * (0.7 + 0.5 * r()), 1.5, 2.6);
      }
      ENDS.forEach((_, s) => G.pt(0, 0, 0, mul(h[s], 0.055), 190, 5, 0.5, s, 0, 0, 0));
      for (let i = 0; i < 5200; i++) G.pt((r() - 0.5) * 4600 + 100, (r() - 0.4) * 2400, -1500 - r() * 900, mul(mix3([0.8, 0.92, 1.1], [1, 0.95, 0.88], r()), 0.07 + 0.8 * Math.pow(r(), 10)), 1.4 + r() * 2.2, 6, r(), 0);
    },

    state(v, a, set) {
      const { t, moving } = v;
      picked = set.pick ?? 0;
      if (turn !== (set.turn ?? 0)) { turn = set.turn; pull = 0; }
      pull += (1 - pull) * (moving ? 0.08 : 1);
      a[0] = picked; a[1] = at(NUM[picked][0]); a[2] = pull;
      ENDS.forEach((k, s) => a.set(SRC[k].p, 8 + 3 * s));
      // a still shows every thread whole: it is taken while no feed answers
      NUM.forEach((_, k) => { a[32 + k] += ((moving ? (set["off" + k] ?? 0) : 0) - a[32 + k]) * (moving ? 0.08 : 1); });
      return {
        cam: { ...cam, yaw: 0.1 + Math.sin(t * 0.07) * 0.075, pitch: 0.075 + Math.sin(t * 0.05) * 0.018 },
        exp: 1.14, ap: 2.4, focus: 1010, fog: [2400, 4400], bloom: 1.08, bg: [0.008, 0.0105, 0.0155],
        glow: [[0.6, 0.4, 1.9, 2.2, [0.016, 0.03, 0.04]], [0.55, 0.95, 1.4, 3, [0.012, 0.016, 0.03]]],
      };
    },

    /** n0 to n11: the numbers. s0 to s7: over a source, or under one that is made here. */
    places: Object.fromEntries([
      ...NUM.map((_, k) => ["n" + k, hangs(k)] as const),
      ...ENDS.map((k, s) => ["s" + s, (): V3 => [SRC[k].p[0], SRC[k].p[1] + (SRC[k].own ? -46 : 70), SRC[k].p[2]]] as const),
      ["ring", (): V3 => [RING[0] + 4, RING[1] + 100, RING[2] - 30]] as const,
    ]),
  };
};
