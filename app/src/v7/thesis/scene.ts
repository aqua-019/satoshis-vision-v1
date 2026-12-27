/**
 * Market: twelve years of price as a wall of fire, ported from docs/v7-mockups/pages/src/live/40-thesis.js.
 * Its height is the price, and each step up is ten times more. The reader scrolls, and it burns as far
 * as that day. The last year of the wall is the feed's; without an answer it is the one of line.ts.
 */
import { clamp, ease, mix3, mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { BINANCE, FALLS, long, priceAt, type At, type Stretch } from "../markets/price/line";

export interface Reading { /** the feed's last 365 days, and now */ year: Stretch; /** highest and lowest ever */ ever: At[]; /** the fourth low, should it have gone further down */ low: At }

const TW = 2160, TH = 650;
const PY = (v: number): number => (Math.log(v / 0.17) / Math.log(900 / 0.17)) * TH;

/** The wall that a reading makes: where each day stands on it, and where the fire is at each point of the way. */
function wall(d?: Reading) {
  const line = d ? long(d.year, d.ever) : long(), from = line.t[0], to = line.t[line.t.length - 1];
  const tx = (t: number) => ((t - from) / (to - from)) * TW - TW / 2, xt = (x: number) => from + ((x + TW / 2) / TW) * (to - from);
  const lows = FALLS.map((f, i) => (i === 3 && d?.low) || f[1]), [low1, low2, low3, low4] = lows, [top1, top2, top3] = FALLS.slice(1).map((f) => f[0]);
  const at = (x: number) => PY(priceAt(line, xt(x)));
  // how far the reader has come, the day that the fire has reached, and whether the camera is close to it
  const key: [number, number, number][] = [
    [0, to, 0], [0.045, to, 0], [0.1, from + 4e9, 1], [0.15, low1[0], 1], [0.205, low1[0], 1], [0.27, top1[0], 1], [0.335, top1[0], 1], [0.395, low2[0], 1], [0.455, low2[0], 1],
    [0.515, top2[0], 1], [0.575, top2[0], 1], [0.63, low3[0], 1], [0.67, BINANCE[0], 1], [0.73, BINANCE[0], 1], [0.785, top3[0], 1], [0.845, top3[0], 1], [0.885, low4[0], 1], [0.915, low4[0], 1],
    [0.94, to, 1], [0.985, to, 0], [1, to, 0],
  ];
  const along = (P: number): [number, number] => {
    let i = 0;
    while (i < key.length - 2 && key[i + 1][0] < P) i++;
    const a = key[i], b = key[i + 1], f = clamp((P - a[0]) / (b[0] - a[0])), e = f * f * (3 - 2 * f);
    return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
  };
  // m0 to m7 of the page: the lows and the summits in turn, and the day after Binance's word
  const marks = [low1, top1, low2, top2, low3, top3, low4, BINANCE].map(([t, p]): V3 => [Math.round(tx(t)), Math.round(PY(p)), 0]);
  const year = (y: number): V3 => [Math.round(tx(Date.UTC(y, 0, 1))), -3, 96];
  return { line, to, tx, at, along, lows, marks, year, fed: !!d };
}
type Wall = ReturnType<typeof wall>;

const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.74+.5*sin(u_t*(1.1+2.6*fract(seed*7.3))+seed*60.)*u_mo; float hd=u_a[0], near=u_a[1]; float lit=1.-near*smoothstep(-6.,10.,p.x-hd)*.985;
  if(kind<.5){ float sp=.20+.22*fract(seed*5.7), f=fract(aux+u_t*sp+seed*13.), fl=.80+.26*sin(u_t*(2.2+2.*fract(seed*3.3))+seed*44.); float y=f*q.x*fl; float sw=sin(y*.018-u_t*2.9+seed*21.)+.55*sin(y*.047-u_t*4.7+seed*33.); float w=q.y*(1.-f)*(1.-f*.4); p.x+=sw*(1.5+17.*f*f+3.*f)+w; p.y=y; p.z+=cos(y*.03-u_t*2.3+seed*17.)*9.*f+q.z*(1.-f*.7); vec3 a=vec3(1.75,1.02,.38), b=vec3(1.35,.34,.05), d=vec3(.80,.07,.02); vec3 k=mix(a,b,smoothstep(.02,.38,f)); k=mix(k,d,smoothstep(.40,1.,f)); float hot=gs(p.x-hd,60.)*near; c=k*c.x*(1.-.80*f)*smoothstep(0.,.03,f)*(.55+.6*tw)*lit*(1.+2.2*hot*smoothstep(.03,.30,f))*(1.+.45*near); size*=1.15-.40*f; }
  else if(kind<1.5){ float hot=gs(p.x-hd,60.)*near; c*=(.85+.35*tw)*lit*(1.+2.2*hot); size*=1.+.7*hot; }
  else if(kind<2.5){ float f=fract(u_t*(.07+.10*fract(seed*3.7))+seed*9.); p.y+=f*f*q.x; p.x+=sin(u_t*.9+seed*40.+f*7.)*(8.+26.*f)+f*22.; p.z+=cos(u_t*.7+seed*23.)*20.*f; c*=pow(1.-f,1.4)*tw*lit*1.3; }
  else if(kind<3.5){ c*=.8; }
  else if(kind<4.5){ float f=fract(u_t*.024+seed*9.); p.y+=f*230.; p.x+=f*90.+sin(u_t*.2+seed*30.)*22.; c*=sin(f*3.1416)*lit; size*=1.+f; }
  else if(kind<5.5){ c*=.4+.8*tw; }
  else if(kind<6.5){ float f=fract(u_t*(.55+.6*fract(seed*3.1))+seed*7.); float a=seed*77.; vec3 v=vec3(cos(a)*.75+.25,sin(a)*.9+.45,sin(a*1.7)*.8); p=vec3(hd,u_a[2],0.)+v*f*(34.+70.*fract(seed*11.))-vec3(0.,58.*f*f,0.); c*=(1.-f)*near*1.5; }
  else { c*=u_a[3]*(.75+.35*sin(u_t*3.-p.x*.02)); }
}`;

function* build(G: Geo, W: Wall): Generator<void, void> {
  const r = rng(2014), nz = noise3(5);
  // the fire: tongues, each one leaning as one
  for (let k = 0; k < 1750; k++) {
    if (k % 10 === 0) yield;
    const x = -TW / 2 + ((k + r()) / 1750) * TW, h = W.at(x), sd = r(), m = Math.round(40 + (104 * Math.min(h, TH)) / TH), wd = 5 + 9 * r(), big = r() < 0.34 ? 1.04 : 0.45 + 0.5 * r();
    for (let i = 0; i < m; i++) G.pt(x, 0, (r() - 0.5) * 4, [0.42 + 0.24 * r(), 0, 0], 2 + 1.7 * r(), 0, sd, (i + r()) / m, h * big, (r() + r() - 1) * wd, (r() - 0.5) * 46);
  }
  // the price
  const N = 5200;
  let was: number | null = null;
  for (let i = 0; i <= N; i++) {
    if (i % 250 === 0) yield;
    const x = -TW / 2 + (i / N) * TW, h = W.at(x), c = mix3([1.35, 0.42, 0.12], [1.9, 1.5, 1], clamp((h / TH) * 1.25 - 0.2));
    for (let j = 0; j < 4; j++) G.pt(x + (r() - 0.5), h + (r() - 0.5) * (was === null ? 1 : Math.max(1.4, Math.abs(h - was))), (r() - 0.5) * 3, mul(c, 0.62), 2, 1, r(), 0);
    if (i % 3 === 0) G.pt(x, h, 0, mul(c, 0.2), 6.5, 1, r(), 0);
    was = h;
  }
  // sparks going up
  for (let i = 0; i < 15000; i++) {
    if (i % 1000 === 0) yield;
    const x = -TW / 2 + r() * TW, h = W.at(x);
    G.pt(x, h, (r() - 0.5) * 24, mul([1.6, 0.62, 0.18], 0.45 + 0.6 * r()), 1.7 + 1.3 * r(), 2, r(), 0, 90 + h * 0.5, 0, 0);
  }
  // years on the ground
  for (let y = 2015; y <= new Date(W.to).getUTCFullYear(); y++) {
    const x = W.tx(Date.UTC(y, 0, 1));
    for (let i = 0; i < 150; i++) G.pt(x, -2, -60 + i * 4, mul([1, 0.72, 0.5], 0.34 * (1 - i / 150)), 1.4, 3, r(), 0);
  }
  for (let i = 0; i < 13000; i++) {
    if (i % 1000 === 0) yield;
    const x = (r() * 2 - 1) * 1900, z = -240 + r() * 820;
    G.pt(x, -3 + nz(x * 0.01, z * 0.01, 1) * 5, z, mul([0.8, 0.42, 0.26], 0.05 + 0.12 * r() * Math.exp(-Math.abs(z) / 300)), 1.5, 3, r(), 0);
  }
  // smoke
  for (let i = 0; i < 4600; i++) {
    if (i % 1000 === 0) yield;
    const x = -TW / 2 + r() * TW, h = W.at(x);
    G.pt(x, h + 20 + r() * 110, -30 + (r() - 0.5) * 90, mul([0.3, 0.17, 0.2], 0.1 + 0.1 * r()), 7 + r() * 9, 4, r(), 0);
  }
  for (let i = 0; i < 5200; i++) {
    if (i % 1000 === 0) yield;
    G.pt((r() - 0.5) * 7000, 60 + Math.pow(r(), 0.8) * 2100, -1700 - r() * 900, mul(mix3([1, 0.84, 0.74], [0.78, 0.85, 1.2], r()), 0.13 + 1.25 * Math.pow(r(), 10)), 1.6 + r() * 2, 5, r(), 0);
  }
  // where it burns now
  for (let i = 0; i < 900; i++) G.pt(0, 0, 0, [1.7, 1, 0.42], 1.7 + r() * 1.6, 6, r(), 0);
  // the line through the four lows
  const L = W.lows.map(([t, p]) => [W.tx(t), PY(p)]);
  for (let k = 0; k < 3; k++) {
    const [a, b] = L[k], [c, d] = L[k + 1], m = Math.round((c - a) / 6);
    for (let i = 0; i < m; i++) { const f = i / m; G.pt(a + (c - a) * f, b + (d - b) * f - 7, 14, [1, 2.1, 2.7], i % 2 ? 2.2 : 3.6, 7, r(), 0); }
  }
  for (const [a, b] of L) for (let i = 0; i < 120; i++) { const t = (i / 120) * 6.283; G.pt(a + Math.cos(t) * 13, b - 7 + Math.sin(t) * 13, 14, [1.2, 2.4, 3], 2.6, 7, r(), 0); }
}

export default (): Scene<Reading | undefined> => {
  const made = new Map<Reading | undefined, Wall>();
  // the old picture is drawn until the new one is built, so each reading keeps its own wall
  const of = (d: Reading | undefined) => { let W = made.get(d); if (!W) made.set(d, (W = wall(d))); return W; };
  const cam = { yaw: 0, pitch: 0.06, d: 2330, tx: 0, ty: 500, tz: 0, fov: 36 };
  let W = of(undefined), P = 0, last = 7, day = W.to, near = 0;
  const mark = (i: number) => () => W.marks[i];
  return {
    cap: 330000,
    still: 7,
    cam,
    glsl,
    build: (G, d) => build(G, of(d)),
    state(v, a, _set, d) {
      W = of(d);
      // the mockup's .10 for each picture, at sixty of them in a second; from one end to the other the camera does not fly
      P += (v.scroll - P) * (v.moving && Math.abs(v.scroll - P) < 0.5 ? 1 - 0.9 ** ((v.t - last) * 60) : 1);
      last = v.t;
      [day, near] = W.along(P);
      const x = W.tx(day), y = PY(priceAt(W.line, day)), n = ease(near), cx = clamp(x + 120, -1000, 1010);
      a[0] = x; a[1] = near; a[2] = y; a[3] = sm(0.955, 0.99, P);
      return {
        exp: 1.08, ap: 5 * (1 - n) + 3 * n, focus: cam.d + (690 - cam.d) * n, fog: [3800, 7600], bloom: 1.1,
        cam: { ...cam, d: cam.d + (720 - cam.d) * n, tx: (cx - 150) * n, ty: cam.ty + (y * 0.72 + 58 - cam.ty) * n, yaw: Math.sin(v.t * 0.07) * 0.03 - 0.3 * n, pitch: cam.pitch + 0.02 * n },
        glow: [[0.6, 0.92, 1.3, 3.2, [0.13, 0.036, 0.01]], [0.75, 0.55, 2.4, 2, [0.06, 0.016, 0.012]], [0.5, 0.05, 1, 2, [0.008, 0.01, 0.024]]],
        bg: [0.0115, 0.0075, 0.0105],
      };
    },
    places: {
      m0: mark(0), m1: mark(1), m2: mark(2), m3: mark(3), m4: mark(4), m5: mark(5), m6: mark(6), m7: mark(7),
      // two years on the ground, and the page finds the others between and behind them
      y0: () => W.year(2015), y1: () => W.year(2026),
      head: () => [W.tx(day), PY(priceAt(W.line, day)), 0],
      // no place: the day and the price where it burns, and whether the camera is close
      read: () => [day, priceAt(W.line, day), near],
      // null in a still: the page asks whether the picture has the feed's year in it
      live: () => (W.fed ? [0, 0, 0] : null),
    },
  };
};
