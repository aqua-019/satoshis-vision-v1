/**
 * One day of blocks round a dial. One grain is one payment, and each block stands at its own minute.
 * Ported from docs/v7-mockups/pages/src/live/10-net.js: shader, geometry and camera are the same.
 *
 * What is added is how it goes on. With each new block the points are built again, and the dial is
 * turned back to where it stood and runs on from there: the new one grows, the oldest one sinks. When
 * the highest of the day is another one, all of them find their new heights on the way.
 */
import { camMat } from "@/stage/camera";
import { ease, hexl, mix3, mul, rng, sm } from "@/stage/geo";
import type { Cam, Geo, Scene, V3 } from "@/stage";
import { CORE, LABELS, RD, TAU, dialOf, labelAt, lane, light, nearest, ringP, type Cell, type Picture } from "./dial";
import { UNKNOWN_HUE } from "./names";

const BLUE: V3 = [0.4, 0.68, 1.05], ICE: V3 = [0.8, 0.95, 1.12], HOT: V3 = [1.6, 0.8, 0.3], VIOLET: V3 = [0.86, 0.56, 1.35], OPEN: V3 = [0.55, 0.92, 1.25];
/** Where the mockup's one stream of random numbers had come to at each of these parts. Here each goes on from there by itself, so that another day moves none of them. */
const FROM = { dial: -855502822, hand: 39017882, dust: -904102142, words: 680379166, stars: -322695204 };
const CAM: Cam = { yaw: -0.3, pitch: 0.5, d: 1290, tx: -120, ty: 36, tz: 26, fov: 34 };
/** Seconds in which the dial turns on by one block. */
const TURN_ON = 1.6;

/* kind 0 and 1: the grains of the blocks, and their light on the floor · 2: rings, hours and who found
   them · 3: the hand · 4: nodes far around · 5: a word that goes from one to another · 6: dust and stars.
   seed: below 1 it stands, from 1 its block has just come, from 2 it goes.
   q of kind 2: x is 1 for a mark that belongs to a block, and 2 for one that belongs to an hour.
   a[55]: the first of the blocks that came · 56, 57: how much the dial is turned back, as a share and as
   an angle · 58, 59: seconds since the day stood up, and since the last block · 60 to 62: how much of
   each of the three heights is shown. */
const glsl = `
const float TAU=6.2832;
float ease2(float t){return t*t*(3.-2.*t);}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float grow=clamp(seed<1.?(u_a[58]-.2)*1.6-(aux+6.283)*.9:seed<2.?u_a[59]*1.6-(aux-u_a[55])*.9:1.-u_a[59]*1.6,0.,1.); seed=fract(seed);
  bool grain=kind<1.5; if(grain||(kind<2.5&&q.x>.5)){ float on=aux*u_a[56]+(grain||q.x<1.5?u_a[57]:0.), s=sin(on), k=cos(on); p.xz=vec2(p.x*k-p.z*s,p.z*k+p.x*s); aux+=on; }
  float tw=.78+.42*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo;
  float sw=mod(-u_t*.42,TAU); float da=abs(mod(aux-sw+3.14159+TAU*4.,TAU)-3.14159); float beam=gs(da,.10);
  float trail=exp(-mod(aux-sw+TAU*4.,TAU)*1.7);
  if(grain){ float y=q.x*u_a[60]+q.y*u_a[61]+q.z*u_a[62]; float up=kind<.5?1.:-1.; y*=ease2(grow); c*=smoothstep(0.,.25,grow); p.y=up*(y+2.)+(up<0.?-3.:0.); c*=(kind<.5?1.:.20*exp(-y*.012))*(.50+.55*tw)*(1.+2.6*beam+.75*trail); size*=1.+.45*beam; }
  else if(kind<2.5){ c*=.8+1.7*beam+.6*trail; if(q.x>.5&&q.x<1.5)c*=grow; }
  else if(kind<3.5){ float a=sw, R=q.x; vec3 d=vec3(sin(a+q.y*.012),0.,-cos(a+q.y*.012)); p=d*R+vec3(0.,q.z,0.); c*=exp(-abs(q.y)*1.2)*(.35+.65*R/420.); }
  else if(kind<4.5){ p+=vec3(sin(u_t*.07+seed*50.),cos(u_t*.05+seed*31.),0.)*7.; c*=.35+1.1*pow(tw,3.); }
  else if(kind<5.5){ float f=fract(u_t*.11*(.7+.6*fract(seed*5.1))+seed*7.7); p=mix(p,q,ease2(f)); p.y+=sin(f*3.1416)*70.; c*=sin(f*3.1416); }
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*16.; c*=tw; }
}`;

/** The dial, the hand that goes round it, and the dust in its middle. */
function dial(G: Geo, turn: number): void {
  let r = rng(FROM.dial);
  for (const [R, k, n] of [[246, 0.3, 900], [312, 0.2, 1000], [372, 0.42, 1500], [430, 0.16, 1300]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, q = ringP(a, R);
    G.pt(q[0], 0, q[2], mul(ICE, k * (0.6 + 0.4 * r())), 1.25, 2, r(), a - TAU);
  }
  // a line for every quarter of an hour, a longer one for the hour, the longest every six
  for (let h = 0; h * 900 < turn && h < 96; h++) {
    const a = ((-h * 900) / turn) * TAU, big = h % 4 === 0, L = big ? (h % 24 === 0 ? 46 : 26) : 10;
    for (let j = 0; j < L / 2; j++) { const q = ringP(a, 378 + j * 2); G.pt(q[0], 0, q[2], mul(h ? ICE : HOT, big ? 0.62 : 0.3), big ? 1.6 : 1.2, 2, r(), a, 2); }
  }
  r = rng(FROM.hand);
  for (let i = 0; i < 2600; i++) { const R = 430 * Math.sqrt(r()), y = (r() - 0.5) * 4; G.pt(0, 0, 0, mul(ICE, 0.17), 1.5, 3, r(), 0, R, (r() + r() - 1) * 3.2, y * (1 - R / 520) + 1); }
  r = rng(FROM.dust);
  for (let i = 0; i < 700; i++) { const a = r() * 6.283, R = 60 * Math.sqrt(r()), q = ringP(a, R); G.pt(q[0], Math.pow(r(), 2.5) * 24, q[2], mul(mix3(ICE, BLUE, r()), 0.22), 1.4, 6, r(), -9); }
}

/** The nodes far around, and the words that go between them. Gives back where the nodes stand. */
function nodes(G: Geo, [open, hidden]: Picture["nodes"]): V3[] {
  const all: V3[] = [], n = Math.min(4000, open + hidden);
  for (let i = 0; i < n; i++) {
    const { p, r } = light(i), c = i < hidden ? VIOLET : OPEN;
    all.push(p);
    G.pt(...p, mul(c, 1.5), 5.4, 4, r());
    for (let j = 0; j < 9; j++) G.pt(p[0] + (r() - 0.5) * 13, p[1] + (r() - 0.5) * 13, p[2] + (r() - 0.5) * 13, mul(c, 0.22), 1.4, 4, r());
  }
  const r = rng(FROM.words);
  if (n) for (let i = 0; i < 1500; i++) {
    const a = all[(r() * n) | 0], b = all[(r() * n) | 0];
    if (Math.hypot(a[0] - b[0], a[2] - b[2]) <= 720) G.pt(...a, [0.5, 0.72, 1], 1.7, 5, r(), 0, ...b);
  }
  return all;
}

const heights = (p: Picture | null) => new Set(p?.day.map((b) => b[0]));
const sameBlocks = (a: Set<number>, b: Set<number>) => a.size === b.size && [...a].every((h) => b.has(h));

export default (): Scene<Picture> => {
  /** What the points on the screen show. */
  let shown: Picture | null = null, at = dialOf({ day: [] }), lights: V3[] = [];
  /** The blocks that came with them, and those that they let go; and the same for the points that are being built. */
  let come = new Set<number>(), left: readonly Cell[] = [], next = { moved: false, come, left, lights };
  /** Seconds: when the day stood up, when the last block came, when the last picture was. */
  let since = 0, came = -99, was = -1, back = [0, 0];
  /** Of the three heights: how much each is wanted, how much higher they were before the last block, and how much of that is left. */
  const want = [0, 0, 0];
  let from = [1, 1, 1], tall = from;
  let u: Float32Array = new Float32Array(64), size = "", near: V3 | null = null, busiest = 0, high: V3 = [0, 0, 0], longest = 0;

  /** Where an angle of the dial is while the dial turns on: the hours only move when a turn becomes longer. */
  const hour = (x: number) => x + x * u[56], block = (x: number) => hour(x) + u[57];
  const label = (n: keyof typeof LABELS) => () => ringP(LABELS[n][2] ? hour(labelAt(n, at.turn)) : LABELS[n][0], LABELS[n][1]);

  /** The new points are on the screen now. */
  function swapped(data: Picture, t: number): void {
    const d = dialOf(data), k = 1 + u[56];
    if (next.moved && shown?.day.length) {
      // where a block stood, said in the angles of now: x · (new turn / old turn), and the time that has passed
      back = [(d.turn / at.turn) * k - 1, ((d.last - at.last) / at.turn) * TAU * k + u[57]];
      from = d.k.map((v, i) => (at.k[i] / v) * tall[i]);
      came = t;
    } else if (next.moved) { since = t; back = [0, 0]; from = [1, 1, 1]; }
    if (next.lights.length !== lights.length) size = "";
    ({ come, left, lights } = next);
    at = d; shown = data;
    const one = (h: number | null) => data.day.find((b) => b[0] === h), b = one(data.busiest), w = one(data.longest);
    if (b) { busiest = d.angle(b[1]); high = d.mark(b); }
    if (w) longest = d.angle(w[1] - w[4]! / 2);
    u[55] = Math.min(0, ...data.day.filter((x) => come.has(x[0])).map((x) => d.angle(x[1])));
  }

  return {
    cap: 190000,
    still: 9,
    cam: CAM,
    glsl,
    *build(G: Geo, data: Picture) {
      const d = dialOf(data), now = heights(data), then = heights(shown), moved = !sameBlocks(now, then);
      const go = moved ? shown?.day.filter((b) => !now.has(b[0])) ?? [] : left, fresh = moved ? new Set(then.size ? [...now].filter((h) => !then.has(h)) : []) : come;
      const stand = (b: Cell, who: string, state: number) => {
        const [h, t] = b, x = d.angle(t), R = lane(h), n = d.grains(b), age = (d.last - t) / 86400, r = rng(h), s = Math.sin(x), c = Math.cos(x);
        const col = mix3(mix3(HOT, ICE, sm(0, 0.045, age)), BLUE, sm(0.02, 0.55, age));
        for (let j = 0; j < n; j++) {
          const o = R + ((j % 2) - 0.5) * 5.4, px = s * o + c * (r() - 0.5) * 1.3, pz = -c * o + s * (r() - 0.5) * 1.3, tint = mul(mix3(col, ICE, ((j + 0.5) / n) * 0.5), 0.52 + 0.5 * r()), y = d.rise(b, j, n);
          G.pt(px, 0, pz, tint, 2.25, 0, r() + state, x, ...y);
          if (j < 70) G.pt(px, 0, pz, mul(tint, 0.8), 2.1, 1, r() + state, x, ...y);
        }
        for (let j = 0; j < (who ? 13 : 3); j++) {
          const q = ringP(x + (r() - 0.5) * 0.006, who ? 262 + j * 2.6 : 270 + j * 6);
          G.pt(q[0], 1, q[2], who ? mul(hexl(who), who === UNKNOWN_HUE ? 0.35 : 0.95) : mul(BLUE, 0.16), who ? 1.7 : 1.3, 2, r() + state, x, 1);
        }
      };
      for (const b of go) { stand(b, "", 2); yield; }
      for (let i = 0; i < data.day.length; i++) { stand(data.day[i], data.who[i], fresh.has(data.day[i][0]) ? 1 : 0); yield; }
      dial(G, d.turn);
      yield;
      const lit = nodes(G, data.nodes), r = rng(FROM.stars);
      for (let i = 0; i < 5200; i++) G.pt((r() - 0.5) * 3400, -60 + Math.pow(r(), 1.3) * 900, (r() - 0.5) * 3000 - 300, mul(mix3([0.7, 0.85, 1.2], [1, 0.8, 0.7], r()), 0.1 + 0.42 * Math.pow(r(), 7)), 1.3 + r(), 6, r(), -9);
      next = { moved, come: fresh, left: go, lights: lit };
    },
    state(v, a, set, data) {
      u = a;
      if (data !== shown) swapped(data, v.t);
      const e = v.moving ? 1 - ease(Math.min(1, (v.t - came) / TURN_ON)) : 0, k = v.moving && was >= 0 ? 1 - 0.92 ** ((v.t - was) * 60) : 1;
      u[56] = back[0] * e; u[57] = back[1] * e;
      u[58] = v.moving && !set.grown ? v.t - since : 99; u[59] = v.moving ? v.t - came : 99;
      tall = from.map((v) => 1 + (v - 1) * e);
      for (let i = 0; i < 3; i++) { want[i] += (+(i === (set.mode ?? 0)) - want[i]) * k; u[60 + i] = want[i] * tall[i]; }
      was = v.t;
      const cam = { ...CAM, yaw: -0.3 + Math.sin(v.t * 0.05) * 0.16, pitch: 0.5 + Math.sin(v.t * 0.043) * 0.03 };
      if (size !== v.w + "x" + v.h) {
        // before the first picture there is no camera to ask but the scene's own
        const L = camMat(cam, v.w, v.h), drawn = v.project(CORE);
        near = nearest(lights, v.w, v.h, drawn ? v.project : (p) => L.proj(...p));
        if (drawn) size = v.w + "x" + v.h;
      }
      // in the light of the mockup a dial without a day is almost black. It gets more, and that goes as the blocks stand up
      const waits = data.day.length ? 1 - ease(Math.min(1, u[58] / 2.2)) : 1, lit = (day: number, none: number) => day + (none - day) * waits;
      return {
        exp: lit(1.06, 4.8), ap: 5, focus: 1240, fog: [2600, 5200], bloom: lit(1.05, 2.2), cam, bg: [0.0085, 0.01, 0.0175],
        glow: [[0.62, 0.56, 1.5, 1.5, [0.012, 0.026, 0.052]], [0.62, 0.6, 5, 3, [lit(0.02, 0.03), lit(0.034, 0.055), lit(0.06, 0.1)]], [0.1, 0.2, 2, 2, [0.01, 0.008, 0.022]]],
      };
    },
    places: {
      busiest: () => (shown?.busiest ? ringP(block(busiest), RD + 12, high[0] * u[60] + high[1] * u[61] + high[2] * u[62]) : null),
      wait: () => (shown?.longest ? ringP(block(longest), RD + 12, 4) : null),
      nodes: () => near,
      now: label("now"), h6: label("h6"), h12: label("h12"), h18: label("h18"), who: label("who"), core: () => CORE,
    },
  };
};
