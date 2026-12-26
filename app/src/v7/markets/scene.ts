/**
 * Markets: the same price as five mountain ranges, this week in front and twelve years at the back.
 * Ported line by line from docs/v7-mockups/pages/src/live/30-mkt.js.
 *
 * The page gives it the answers of the feed. Until they are there, and for the still, it draws the
 * reading of 26 December 2026 that stands below and in line.ts.
 */
import { clamp, mix3, mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { READ, lastYear, long, priceAt, steps, type Stretch } from "./price/line";

/** The five stretches, the nearest first (null: no answer), and the time of the highest price ever. */
export interface Reading { r: (Stretch | null)[]; ath: number }

/** 26 December 2026, 14:15 UTC: an hour, two hours and five hours from one point to the next. */
const evenly = (hours: number, p: number[]): Stretch => ({ t: p.map((_, i) => READ - (p.length - 1 - i) * hours * 36e5), p });
const still = (): Reading => ({
  r: [
    evenly(1, steps("3707 57 -7 16 -12 -45 -10 63 35 13 -8 -9 -22 -4 -5 11 22 -35 -25 16 -33 14 2 -23 79 -49 9 35 2 37 9 35 15 -78 -14 -80 8 10 9 -5 -25 -17 11 -10 -51 -23 44 -26 -7 21 -2 -1 8 51 10 3 56 11 7 -32 -23 3 -14 -21 -60 25 -3 8 -34 35 40 28 -47 40 -9 -24 -3 -6 14 62 54 35 -73 -39 -28 -7 -34 41 -13 -13 -2 -75 -78 -6 -16 13 -1 28 1 2 -31 71 95 31 23 -34 67 -22 -14 1 -24 -39 55 -10 10 2 -15 22 -6 -17 26 28 -15 29 96 -61 -6 -7 54 -15 -11 7 9 40 -7 -8 36 -59 64 -61 0 33 25 -3 -54 -45 44 107 -1 18 62 -34 103 45 -24 -18 31 -50 -60 -2 44 -39 -40 -1 10 -2 -34 17 -38").map((v) => v / 10)),
    evenly(2, steps("961 -54 -20 -17 34 11 8 7 -5 4 -24 -23 -2 -59 -18 -5 14 3 5 23 -9 14 30 -13 7 -20 -9 3 4 15 -8 -21 8 -3 -9 14 13 -8 -17 -18 -13 14 7 -11 -2 12 -62 11 -21 17 -4 2 12 10 -7 1 5 -7 -4 3 -10 1 12 8 -13 -1 5 10 6 -15 -12 7 -3 -4 -1 3 19 -14 5 4 -29 -41 -32 -8 -4 28 2 -3 22 -4 -6 -9 -2 -1 -13 -13 2 -39 9 -5 -23 -51 -18 18 -6 -19 -14 4 -43 3 30 -10 -12 -5 12 7 5 25 27 2 17 8 -10 8 -7 6 2 14 -7 14 24 -15 1 12 -10 6 -2 -1 20 3 8 19 13 -13 -10 7 -3 1 12 4 -5 -5 12 1 2 6 5 4 -7 -9 7 9 -7 17 -5 -16 -17 8 -16 -5 9 2 -1 2 13 -3 2 -7 0 -27 -12 4 -6 2 5 17 7 -4 -6 -1 1 0 -7 11 4 -3 -2 7 21 -17 3 6 -6 6 -11 5 -10 21 5 23 -22 -8 1 -10 8 -1 -4 -7 8 37 -23 3 -19 25 -9 -1 12 -8 -1 -4 -8 18 -8 -4 0 13 8 -1 -12 0 -9 -2 -8 13 -15 1 14 15 -6 -12 21 3 1 -16 11 11 11 -23 5 -11 6 10 -11 -2 -8 12 9 3 1 -13 21 -4 -11 6 -11 19 2 10 1 -11 20 1 -6 -2 6 -12 -3 3 11 -8 8 9 10 -18 -15 4 -6 -1 -12 4 -7 4 1 13 11 4 -11 -2 -16 4 -5 15 -4 6 -5 1 24 -8 -13 -9 6 -3 -31 -4 2 6 -6 34 10 7 -7 -5 3 0 -2 3 2 2 25 -13 9 -5 3 7 6 1 -13 12 -11 -1 22 16 13 5 2 -22 9 -16 2 -8 -4").map((v) => v / 2)),
    evenly(5, steps("548 -1 0 -9 -10 -1 13 -1 1 1 -1 1 2 -5 4 4 -5 4 0 -6 7 -1 1 1 -3 -9 5 6 3 3 5 -5 1 -3 -3 0 -1 -7 10 5 5 2 -3 1 -2 1 3 2 -10 -1 2 3 1 -12 -20 19 -10 1 0 -11 -7 0 7 -2 3 -3 6 3 6 0 -3 -2 2 -4 -4 4 11 -12 7 14 2 -1 -6 6 -2 -14 5 2 4 15 6 -11 -5 7 -3 3 -5 6 10 27 -13 5 -14 26 -8 -4 4 5 4 6 0 14 -1 -45 9 11 11 17 -12 34 -19 -18 -9 14 -5 -1 -11 -26 10 10 4 15 5 -13 1 0 -7 -3 -8 7 2 4 3 -3 -6 6 9 -4 4 -14 8 -4 -6 9 3 19 -7 -24 -4 8 -4 0 4 -1 2 2 6 0 -1 -8 4 7 1 -3 1 0 3 17 -5 11 -3 15 -3 -4 5 -4 -2 2 -25 6 4 -5 4 2 -12 0 2 1 -3 -10 -3 3 7 -1 -7 -7 3 1 -4 -22 -6 -10 -3 8 5 3 16 4 -6 -12 -13 -11 -4 6 -30 17 -2 2 -5 0 5 -25 -37 12 0 21 -9 -2 -3 -5 17 -6 -4 7 11 -5 2 2 -4 -1 -7 1 2 3 -3 -15 1 8 -14 -19 -18 10 -23 17 25 12 5 -8 0 7 3 0 8 2 9 -15 -12 13 1 -5 11 0 1 -3 10 8 -2 2 -41 -42 19 9 -13 -33 -21 8 10 19 -10 -2 5 -1 -5 -1 -20 10 -1 -30 1 12 -3 -1 -6 3 1 10 -13 0 1 3 -11 -31 3 12 -6 -5 -14 -15 -13 -33 -6 -22 12 -19 16 23 14 7 -4 5 18 -10 8 1 13 14 -6 1 3 2 6 2 -2 4 -5 -7 -4 1 6 -5 -17 1 10 -6 5 -2 4 11 -5 3 -3 4 4 -5 0 -6 12 -3 2 7 -11 6 3 0 -6 -2 -4 12 4 -3 8 -5 -1 -3 4 5 5 -7 6 8 3 -3 -3 -2 7 2 -6 -5 -6 7 9 -9 -6 9 -2 4 -5 -17 3 16 2 -1 1 5 8 3 2 0 5 19 -12 -4 -4")),
    lastYear(), long(),
  ],
  ath: Date.UTC(2026, 0, 14, 11, 34),
});

/** A range: where it begins and ends, its depth, height and foot, its near and its far colour, and its grains. */
const RG: { x0: number; x1: number; z: number; h: number; y: number; dz: number; a: V3; b: V3; n: number }[] = [
  { x0: -640, x1: 318, z: 300, h: 92, y: -118, dz: 150, a: [1.65, 0.74, 0.3], b: [0.58, 0.16, 0.2], n: 17000 },
  { x0: -640, x1: 405, z: 90, h: 150, y: -84, dz: 170, a: [1.55, 0.62, 0.44], b: [0.46, 0.14, 0.28], n: 24000 },
  { x0: -450, x1: 482, z: -150, h: 205, y: -46, dz: 190, a: [1.3, 0.52, 0.7], b: [0.34, 0.13, 0.36], n: 30000 },
  { x0: -385, x1: 545, z: -430, h: 268, y: 0, dz: 220, a: [1.02, 0.52, 1.02], b: [0.22, 0.14, 0.42], n: 38000 },
  { x0: -372, x1: 566, z: -800, h: 350, y: 52, dz: 260, a: [0.72, 0.62, 1.28], b: [0.14, 0.15, 0.42], n: 46000 },
];
type Ridge = (typeof RG)[number] & { top(x: number): number; end: V3; summit: V3 | null };

/** What the prices make of the ranges. The last one is so long that its height is a rate: each doubling is the same climb. */
function ridges(d: Reading): (Ridge | null)[] {
  return RG.map((R, k) => {
    const s = d.r[k];
    if (!s) return null;
    const n = s.t.length - 1, from = s.t[0], way = s.t[n] - from || 1, all = k === 4;
    const p = all ? Array.from({ length: 2400 }, (_, i) => priceAt(s, from + (way * i) / 2399)) : s.p;
    // 2,400 samples step over a single day, so its highest and its lowest price are put in by hand
    if (all) for (const v of [Math.min(...s.p), Math.max(...s.p)]) p[Math.round(((s.t[s.p.indexOf(v)] - from) / way) * 2399)] = v;
    const lo = Math.min(...p), hi = Math.max(...p), f = all ? (v: number) => Math.log(v / lo) / (Math.log(hi / lo) || 1) : (v: number) => (v - lo) / (hi - lo || 1);
    const at = (x: number) => { const q = clamp((x - R.x0) / (R.x1 - R.x0)) * (p.length - 1), i = Math.floor(q), b = p[Math.min(i + 1, p.length - 1)]; return p[i] + (b - p[i]) * (q - i); };
    const top = (x: number) => R.y + R.h * (0.16 + 0.84 * f(at(x)));
    // the highest summit, where this range is long enough to have it
    const q = (d.ath - from) / way, mid = R.x0 + q * (R.x1 - R.x0), wide = all ? 12 : 20;
    let summit: V3 | null = null;
    if (k > 2 && q >= 0 && q <= 1) for (let x = mid - wide; x < mid + wide; x++) if (!summit || top(x) > summit[1]) summit = [x, top(x), R.z];
    return { ...R, top, end: [R.x1, top(R.x1), R.z], summit };
  });
}

/* kind 0: the rock · 1: the crest, the price itself · 2: mist · 3: stars · 4: light over a summit, and today · 5: the lake */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.5+1.5*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5);
  float on=id<5?u_a[id]:1.; float dim=id<5?mix(1.,.34,u_a[8]*(1.-on)):1.;
  if(kind<.5){ float gl=pow(max(0.,sin(p.x*.0065-u_t*.35+p.z*.004)),24.); c*=dim*(.72+.36*tw+.55*gl*q.x)*(1.+.35*on); }
  else if(kind<1.5){ float r=gs(abs(mod(u_t*.17+float(id)*.13,1.35)-q.x),.022); c*=dim*(.9+.3*tw)*(1.+3.2*r+.8*on); size*=1.+.9*r+.25*on; }
  else if(kind<2.5){ p.x+=mod(u_t*q.x*7.+seed*2200.,2200.)-1100.; p.y+=sin(u_t*.2+seed*40.)*7.; c*=.55+.5*tw; }
  else if(kind<3.5){ c*=.45+.75*tw; }
  else if(kind<4.5){ float f=fract(u_t*.10+seed); p.y+=f*q.y; c*=(1.-f)*(.5+.6*tw); }
  else { float w=sin(p.x*.05+u_t*1.2+seed*9.)*.5+.5; p.x+=sin(p.y*.09+u_t*1.3)*2.2; c*=(.45+.7*w)*tw*.9; }
}`;

function* build(G: Geo, RD: (Ridge | null)[]): Generator<void, void> {
  const r = rng(397), nz = noise3(21), wh: V3 = [1.5, 1.3, 1.1];
  for (const [k, R] of RD.entries()) {
    if (!R) continue;
    for (let i = 0; i < R.n; i++) {
      if (i % 1000 === 0) yield;
      const x = R.x0 + r() * (R.x1 - R.x0), s = Math.pow(r(), 1.45), top = R.top(x) - R.y;
      const rg = 1 - Math.abs(nz(x * 0.018 + k * 9, s * 2.6, k * 3.1) * 2 - 1), rg2 = 1 - Math.abs(nz(x * 0.055, s * 7, k * 5.3) * 2 - 1);
      const y = R.y + top * Math.pow(1 - s, 1.12) + (rg * 30 + rg2 * 11 - 20) * Math.sin(Math.min(1, s * 2.4) * 1.5708) * (1 - s * 0.6) * (top / R.h + 0.25);
      const z = R.z + s * R.dz * (0.55 + (top / R.h) * 0.7) + (rg - 0.5) * 46 * s;
      const lit = clamp(0.18 + 0.95 * rg * rg + 0.35 * rg2 - 0.55 * s), fade = Math.pow(1 - s, 1.25) * (k > 1 ? sm(R.x0 - 10, R.x0 + 250, x) : 1);
      G.pt(x, y, z, mul(mix3(R.b, R.a, clamp(1.15 - s * 1.9) * 0.8 + 0.2 * lit), (0.1 + 0.78 * lit) * (0.1 + 0.9 * fade)), 1.35 + 0.35 * (1 - k / 5), 0, r(), k, rg);
    }
    const st = k === 4 ? 1500 : 900;
    for (let i = 0; i <= st; i++) {
      const x = R.x0 + (i / st) * (R.x1 - R.x0), y = R.top(x), fd = k > 1 ? sm(R.x0 - 10, R.x0 + 220, x) : 1;
      for (let j = 0; j < 2; j++) G.pt(x + (r() - 0.5) * 1.2, y + (r() - 0.5) * 1.6, R.z + (r() - 0.5) * 2, mul(mix3(R.a, wh, 0.55), (j ? 0.42 : 0.95) * fd), j ? 3.2 : 1.9, 1, r(), k, i / st);
    }
    // a small light where the ridge ends: today
    const e = R.end;
    G.pt(...e, mul(mix3(R.a, wh, 0.7), 2.2), 12, 1, r(), k, 9);
    for (let i = 0; i < 60; i++) G.pt(e[0] + (r() - 0.5) * 2, e[1], e[2], mul(R.a, 0.5), 1.5, 4, r(), k, 0, 34 + k * 12);
  }
  yield;
  const peak = RD[4]?.summit;
  if (peak) for (let i = 0; i < 420; i++) G.pt(peak[0] + (r() - 0.5) * 2.4, peak[1], peak[2], [1.5, 1.2, 0.9], 2, 4, r(), 9, 0, 230);
  const mist: V3[] = [[0.62, 0.3, 0.3], [0.5, 0.26, 0.36], [0.36, 0.24, 0.46], [0.26, 0.24, 0.52], [0.2, 0.24, 0.52]];
  for (let i = 0; i < 9000; i++) {
    if (i % 1000 === 0) yield;
    const b = (r() * 5) | 0, z = [210, -20, -290, -620, -900][b];
    G.pt(0, [-112, -78, -34, 20, 70][b] + Math.pow(r(), 2) * 46, z + (r() - 0.5) * 150, mul(mist[b], 0.1 + 0.13 * r()), 3.4 + r() * 5, 2, r(), 9, 0.5 + r());
  }
  for (let i = 0; i < 5200; i++) {
    if (i % 1000 === 0) yield;
    const y = 190 + Math.pow(r(), 0.75) * 980;
    G.pt((r() - 0.5) * 3600, y, -1800 - r() * 500, mul(mix3([1, 0.86, 0.8], [0.8, 0.85, 1.25], r()), 0.12 + 1.25 * Math.pow(r(), 10)), 1.6 + r() * 2, 3, r(), 9);
  }
  // the lake in front, and in it the nearest range
  const F = RD[0];
  if (F) for (let i = 0; i < 15000; i++) {
    if (i % 1000 === 0) yield;
    const x = F.x0 + r() * (F.x1 - F.x0), d = Math.pow(r(), 0.8), top = F.top(x) - F.y;
    G.pt(x, F.y - 6 - d * top * 0.9, F.z + F.dz * 0.85 + d * 150, mul(mix3(F.a, F.b, d * 0.8), 0.15 * (1 - d) + 0.025), 1.7, 5, r(), 0);
  }
  for (let i = 0; i < 9000; i++) {
    if (i % 1000 === 0) yield;
    G.pt((r() - 0.5) * 2100, -126 - Math.pow(r(), 0.7) * 70, 470 + r() * 330, mul([0.5, 0.32, 0.34], 0.06 + 0.1 * r()), 1.7, 5, r(), 9);
  }
}

export default (): Scene<Reading | undefined> => {
  const own = still(), made = new Map<Reading, (Ridge | null)[]>();
  // the old picture is drawn until the new one is built, so each reading keeps its own ranges
  const of = (d: Reading = own) => { let R = made.get(d); if (!R) made.set(d, (R = ridges(d))); return R; };
  const cam = { yaw: -0.05, pitch: 0.135, d: 1180, tx: -6, ty: 74, tz: -60, fov: 36 }, at = { ...cam };
  let now = of(), live = false, sel = -1, last = 8;
  const end = (k: number) => () => now[k]?.end ?? null;
  return {
    cap: 206000,
    still: 8,
    cam,
    // on a phone the words stand over the sky, so the ridges stand a little lower
    phone: { oy: 0.27 },
    glsl,
    build: (G, d) => build(G, of(d)),
    state(v, a, set, d) {
      now = of(d); live = !!d; sel = now[set.sel] ? set.sel : -1;
      // the mockup's .08 for each picture, at sixty of them in a second
      const k = v.moving ? 1 - 0.92 ** ((v.t - last) * 60) : 1, R = now[sel];
      last = v.t;
      for (let i = 0; i < 5; i++) a[i] += ((R && i === sel ? 1 : 0) - a[i]) * k;
      a[8] += ((R ? 1 : 0) - a[8]) * k;
      const go = R ? { d: [560, 700, 830, 1000, 1230][sel], ty: R.y + R.h * 0.52, tz: R.z + R.dz * 0.3, tx: -40, pitch: [0.1, 0.13, 0.13, 0.12, 0.1][sel] } : cam;
      for (const q of ["d", "ty", "tz", "tx", "pitch"] as const) at[q] += (go[q] - at[q]) * k;
      return {
        exp: 1.1, ap: 4, focus: at.d + 60, fog: [2300, 4600], bloom: 1.05,
        cam: { ...at, yaw: -0.05 + Math.sin(v.t * 0.06) * 0.07 },
        glow: [[0.72, 0.36, 3.2, 2, [0.1, 0.036, 0.03]], [0.5, 0.62, 1.2, 3.2, [0.05, 0.018, 0.04]], [0.5, 0.1, 1, 2, [0.012, 0.01, 0.03]]],
        bg: [0.0125, 0.009, 0.017],
      };
    },
    places: {
      ath: () => (sel === 3 ? now[3] : sel < 0 || sel > 3 ? now[4] : null)?.summit ?? null,
      t0: end(0), t1: end(1), t2: end(2), t3: end(3), t4: end(4),
      // there only while the picture shows the feed's own values
      live: () => (live ? [0, 0, 0] : null),
    },
  };
};
