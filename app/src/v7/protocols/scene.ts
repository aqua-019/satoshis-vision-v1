/**
 * The page of all five: the body of each page's own scene, small, in one dark space, and the light that runs between them.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/70-overview.js. Which lines there are comes from the facts.
 */
import { mix3, mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { VC, door, frame } from "../carrot/body";
import { EX, engines } from "../cuprate/body";
import { body as tree } from "../fcmp/body";
import { body as lock } from "../jamtis/body";
import type { Lock } from "../jamtis/lock";
import { body as planet } from "../seraphis/body";

/** What ties a protocol to the next fork: 0 nothing, 1 the developers lean that way, 2 it is on its way. And the lock of Jamtis. */
export interface Drawn { readonly ties: V3 /* FCMP++, Jamtis, Carrot */; readonly lock: Lock }

const SER: V3 = [-440, -196, 150], TREE: V3 = [-62, 92, -90], JAM: V3 = [30, -226, 130], CAR: V3 = [446, -262, 60], CUP: V3 = [640, -24, -160], GATE: V3 = [330, 158, -60];

const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<.5){ vec3 d=p-q; d.xz=rot(sin(u_t*.17+q.x*.01)*.30)*d.xz; p=q+d+vec3(0.,sin(u_t*.5+q.x*.013)*4.,0.); c*=.8+.25*tw; }                                  // the bodies
  else if(kind<1.5){ vec3 d=p-q; d.xz=rot(sin(u_t*.17+q.x*.01)*.30)*d.xz; p=q+d+vec3(0.,sin(u_t*.5+q.x*.013)*4.,0.); float a=fract(u_t*.12+seed); c*=.7+3.2*gs(aux-a,.05); }   // branches with their pulses
  else if(kind<2.5){ float a=fract(u_t*.075+seed), pu=gs(aux-a,.03)+.5*gs(aux-a+.05,.05); float dash=q.x>.5?step(.42,fract(aux*q.x+u_t*.12)):1.; vec3 o=vec3(fract(seed*17.3)-.5,fract(seed*37.7)-.5,fract(seed*71.1)-.5); p+=o*q.y; c*=(.42+2.6*pu*q.z)*dash; }   // the paths
  else if(kind<3.5){ float b=.85+.15*sin(u_t*1.2+aux*12.); c*=b*(.7+.45*tw); }                                                                                      // the gate
  else if(kind<4.5){ float f=fract(aux+u_t*.05); p=mix(p,q,f); c*=sin(f*3.1416)*tw; }                                                                                // the light inside it
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*24.; c*=tw; }
}`;

/** The lock stands also when the facts do not say how an address is divided: then all of it has one colour. */
const PLAIN: Lock = { from: 0, to: 30, shown: 30, all: 30 };

const { abs, cos, floor, hypot, max, min, pow, sin, sqrt } = Math;
const unit = (a: V3): V3 => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const K = unit([-0.5, 0.62, 0.6]);

/** One point of a body, on its way into this picture: its kind, places, colour, seed, aux and size, and the how manieth it is. */
type Take = (k: number, p: V3, q: V3, c: V3, seed: number, aux: number, size: number, i: number) => void;
/** What a body is built into: each point is handed on, and nothing is kept. */
function sieve(take: Take): Geo {
  let n = 0;
  const pt: Geo["pt"] = (x, y, z, c, size = 1, kind = 0, seed = (n * 0.618034) % 1, aux = 0, qx = 0, qy = 0, qz = 0) => { take(kind, [x, y, z], [qx, qy, qz], c, seed, aux, size, n); return n++; };
  return { pt, ln() {}, tri() {} } as unknown as Geo;
}

function* build(G: Geo, { ties, lock: letters }: Drawn) {
  const r = rng(51), V: V3 = [0.8, 0.62, 1.5], GN: V3 = [0.36, 1.2, 0.7], OR: V3 = [1.6, 0.72, 0.26], CY: V3 = [0.45, 1.05, 1.35];
  /** A point of a body: made small by `s`, turned by `ry`, and set down at `at`, round which the shader sways it. */
  const put = (at: V3, s: number, ry: number, p: V3, c: V3, size: number, seed: number, kind = 0, aux = 0) => {
    const cs = cos(ry), sn = sin(ry), x = p[0] * s, z = p[2] * s;
    G.pt(at[0] + x * cs + z * sn, at[1] + p[1] * s, at[2] - x * sn + z * cs, c, size, kind, seed, aux, ...at);
  };

  // FCMP++: the tree on its sea
  yield* tree(sieve((k, p, _, c, sd, ax, sz, i) => {
    const d: V3 = [p[0] - 180, p[1] - 250, p[2] + 140], R = hypot(d[0], d[2]);
    if (k === 0) { if (R < 760 && i % 4 === 0) put(TREE, 0.265, 0, d, mul(c, 0.95 * (1 - R / 760)), 1.15, sd); }
    else if (k === 1) { if (i % 2 === 0) put(TREE, 0.265, 0, d, mul(c, 0.85), 1, sd, 1, ax); }
    else put(TREE, 0.265, 0, d, mul(c, k === 2 ? 0.8 : 0.75), k === 2 ? (sz > 3 ? sz * 0.42 : 1) : sz > 10 ? 11 : 1.05, sd);
  }), rng(7), 150_000);

  // Jamtis: the lock
  yield* lock(sieve((k, p, _, c, sd, _a, _s, i) => {
    const n = unit([0, p[1], p[2]]), f = max(0, n[2]), h = sm(0.965, 0.995, n[2]);
    if (k === 0) { if (f >= 0.05) put(JAM, 0.232, -0.42, p, mul(c, 0.2 + 0.45 * f + 2.6 * h), h > 0.5 ? 1.25 : 1, sd); }
    else if (i % 2 === 0 && (k === 1 || abs(p[0]) < 668)) put(JAM, 0.232, -0.42, p, mul(c, k === 1 ? 0.12 + 0.55 * f + 0.9 * pow(1 - abs(n[2]), 3) : 0.7), 1, sd);
  }), rng(11), letters.shown ? letters : PLAIN, 22, (i, k) => "Kx7mW2pQ9sT4vYb8"[(i * 7 + k * 5) % 16]);

  // Seraphis: the broken planet
  yield* planet(sieve((k, p, q, c, sd, ax, _s, i) => {
    if (k < 3) {
      if (i % 3) return;
      const e = k > 0 ? 1.26 + 0.35 * ax : 1.05 + 0.11 * ((sd * 13.7) % 1), w = p.map((v, j) => q[j] * e + (v - q[j]) * (k > 0 ? 0.8 : 1)) as V3, n = unit(q);
      put(SER, 0.36, 0, w, mul(c, (0.12 + 0.9 * sm(-0.15, 0.55, n[2])) * (0.45 + 1.2 * pow(max(0, dot(n, K)), 1.3))), 1.05, sd);
    } else if (k === 4 && i % 2 === 0) put(SER, 0.36, 0, p, mul(c, 0.8), 1.05, sd);
  }), rng(21));

  // Carrot: the door of the vault
  const shine = unit([K[0], K[1], K[2] + 1]), r31 = rng(31);
  const vault = sieve((k, p, n, c, sd, ax, _s, i) => {
    const d: V3 = [p[0] - VC[0], p[1] - VC[1], p[2]];
    if (k < 2) {
      if (k === 0 && i % (ax > 0.5 ? 4 : 2)) return;
      const f = max(0, n[2]), sp = pow(max(0, dot(n, shine)), 22), br = ax * pow(abs(cos(Math.atan2(d[1], d[0]) - 1.05)), 14);
      put(CAR, 0.315, -0.3, d, mul(c, 0.14 + 0.6 * f * max(0, dot(n, K)) + 1.8 * sp * (1 - ax) + 0.9 * br + 0.5 * pow(1 - f, 3) * (1 - ax)), 1.05, sd);
    } else if (k === 3) put(CAR, 0.315, -0.3, d, mul(c, 1.25), 1.2, sd);
    else if (k === 8 && hypot(d[0], d[1]) < 312) put(CAR, 0.315, -0.3, d, mul(c, 1.2), 1, sd);
  });
  yield* door(vault, r31);
  frame(vault, r31);
  yield;

  // Cuprate: the two engines
  const z = unit(EX), x = unit([z[2], 0, -z[0]]), y: V3 = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const turn = (v: V3): V3 => [0, 1, 2].map((j) => x[j] * v[0] + y[j] * v[1] + z[j] * v[2]) as V3, E: V3 = [0, 0.04, 1], gleam = unit([K[0], K[1] + 0.04, K[2] + 1]);
  yield* engines(sieve((k, p, q, c, sd, ax, _s, i) => {
    if (k > 1 || i % 3) return;
    const w = turn(p), at = ax > 0.5 ? [-60, -150, 60] : [60, 150, 0];
    let n = turn(q);
    if (dot(n, E) < 0 && k === 1) n = mul(n, -1);
    put(CUP, 0.34, 0, w.map((v, j) => v + at[j]) as V3, mul(c, 0.1 + 0.7 * max(0, dot(n, K)) + 2.2 * pow(max(0, dot(n, gleam)), 16) + 0.4 * pow(1 - max(0, dot(n, E)), 3)), 1, sd);
  }), rng(41), noise3(6));

  // the paths. With `d` dashes, `p` is how bright what runs along them is
  const path = (a: V3, m: V3, b: V3, ca: V3, cb: V3, n: number, { k = 3, d = 0, b: light = 0.62, p = 1 } = {}) => {
    for (let j = 0; j < k; j++) {
      const s = r();
      for (let i = 0; i <= n; i++) {
        const f = i / n, u = 1 - f, at = a.map((v, h) => v * u * u + m[h] * 2 * u * f + b[h] * f * f) as V3;
        G.pt(...at, mul(mix3(ca, cb, sm(0.1, 0.8, f)), light * sin(min(1, f * 9 + 0.05) * 1.57) * sin(min(1, u * 9 + 0.05) * 1.57)), 1.35, 2, s, f, d, j ? 6 : 0, p);
      }
    }
  };
  const from = (at: V3, dx: number, dy: number, dz = 0): V3 => [at[0] + dx, at[1] + dy, at[2] + dz], way = (tie: number) => (tie > 1 ? { b: 0.8 } : { d: 17, b: 0.8 });
  path(from(SER, 50, 86), [-350, 60, 40], from(TREE, -150, -40, 40), OR, V, 420);
  path(from(SER, 96, -14), [-250, -330, 190], from(JAM, -172, -14, 40), OR, GN, 360);
  if (ties[0]) path(from(TREE, 44, 74), [160, 240, -60], from(GATE, -14, 10), V, [1.4, 1.1, 1.4], 380, { ...way(ties[0]), k: 5, b: 0.72 });
  if (ties[1]) path(from(JAM, 130, 42, -30), [250, -150, 40], from(GATE, -6, -40), GN, GN, 360, way(ties[1]));
  if (ties[2]) path(from(CAR, -40, 92, -20), [430, 20, -20], from(GATE, 8, -56), CY, CY, 360, way(ties[2]));
  else if (ties[1]) path(from(CAR, -92, 16, 30), [300, -330, 130], from(JAM, 166, -30, 30), CY, CY, 200, { d: 9, b: 0.42, p: 0.25, k: 2 });

  // the gate: the next fork
  const cs = cos(0.95), sn = sin(0.95), GOLD: V3 = [1.55, 0.86, 0.42];
  for (let i = 0; i < 13000; i++) {
    const a = r() * 6.283, b = r() * 6.283, R = 104 + 6 * cos(b), x = cos(a) * R, z = 6 * sin(b);
    G.pt(GATE[0] + x * cs + z * sn, GATE[1] + sin(a) * R, GATE[2] - x * sn + z * cs, mul(GOLD, 0.3 + 0.42 * max(0, cos(b - 1.2))), 1.2, 3, r(), a / 6.283);
  }
  for (const [R, k] of [[118, 0.5], [126, 0.3], [92, 0.35]]) for (let i = 0; i < 760; i++) {
    const a = (i / 760) * 6.283, x = cos(a) * R;
    if (floor(i / 12) % 5 !== 4) G.pt(GATE[0] + x * cs, GATE[1] + sin(a) * R, GATE[2] - x * sn, mul(GOLD, k), 1.15, 3, r(), i / 760);
  }
  for (let i = 0; i < 5200; i++) {
    const a = r() * 6.283, R = 98 * sqrt(r()), x = cos(a) * R, e: V3 = [GATE[0] + x * cs, GATE[1] + sin(a) * R, GATE[2] - x * sn];
    G.pt(...e, mul([1.5, 0.95, 0.62], 0.2), 1.3, 4, r(), r(), e[0] + 46 * sn, e[1], e[2] + 46 * cs);
  }
  for (let i = 0; i < 4200; i++) G.pt((r() * 2 - 1) * 1500, (r() * 2 - 1) * 700, r() * 1700 - 1300, mul([1, 0.9, 0.86], 0.09 + 0.42 * pow(r(), 7)), 1.1 + r() * 1.8, 9, r());
}

const cam = { yaw: 0, pitch: 0.045, d: 1500, tx: 0, ty: 0, tz: 0, fov: 34 };

export default (): Scene<Drawn> => {
  let ties: V3 = [0, 0, 0];
  const at = (v: V3, x: number, y: number) => (): V3 => [v[0] + x, v[1] + y, v[2]];
  return {
    cap: 380000, still: 7, cam, glsl, build,
    state({ t }, _a, _set, data) {
      ties = data.ties;
      return {
        exp: 1.1, ap: 8, focus: 1450, fog: [2300, 4400], bloom: 0.95,
        cam: { ...cam, yaw: sin(t * 0.08) * 0.055, pitch: 0.045 + sin(t * 0.06) * 0.018 },
        glow: [[0.44, 0.4, 6, 1.4, [0.03, 0.021, 0.066]], [0.53, 0.78, 8, 2, [0.004, 0.034, 0.018]], [0.21, 0.77, 8, 1, [0.052, 0.02, 0.005]], [0.8, 0.5, 4, 1, [0.022, 0.013, 0.007]]],
        bg: [0.0145, 0.013, 0.016],
      };
    },
    /** Where the name of each stands. And `ties`, which is no place: the still tells the page with it which lines it has. */
    places: { fcmp: at(TREE, -62, -104), jamtis: at(JAM, -96, -44), seraphis: at(SER, -196, 158), carrot: at(CAR, -20, 158), cuprate: at(CUP, -30, 190), gate: at(GATE, -62, 204), ties: () => ties },
  };
};
