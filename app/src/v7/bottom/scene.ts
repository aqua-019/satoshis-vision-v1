/**
 * One payment, followed back. At each step its trail splits into as many as a ring has, and all of them look alike.
 * Ported line by line from docs/v7-mockups/pages/src/monero/80-bottom.js.
 */
import { mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

/* kind 0: the payments that could be it, `aux` steps back · 1: the trails to them · 3: the payment itself · 4: dust and stars
   u_a[1..4]: which steps are shown · u_a[10]: how far back the light has run */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.74+.5*sin(u_t*(.7+2.*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5); float a=u_t*.05;
  if(kind<2.5){ float on=u_a[id]; float a2=a*(1.+float(id)*.10); p.yz=vec2(p.y*cos(a2)-p.z*sin(a2),p.y*sin(a2)+p.z*cos(a2)); if(kind<.5){ float w=fract(u_t*.16); float s=gs(p.x-u_a[10],34.); c*=on*(.55+.6*tw)*(1.+1.9*s); size*=1.+.35*s; } else { float f=q.x; float pu=gs(p.x-u_a[10],26.); c*=on*(.42+2.2*pu); } }
  else if(kind<3.5){ c*=.85+.3*sin(u_t*2.2); }
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.045+seed*31.),sin(u_t*.055+seed*17.))*12.; c*=.5+.7*tw; }
}`;

/** Where the steps stand, how wide each is, and from where and how far the camera looks when it is the last one shown. */
const X = [-250, -104, 62, 236, 404], WIDE = [0, 60, 142, 248, 384], AT = [0, -262, -214, -168, -78], FAR = [0, 560, 680, 860, 1190];

/** `ring`: how many a payment hides among. After s steps that makes ring to the power of s, and each has its light. */
function* build(G: Geo, ring: number): Generator<void> {
  const r = rng(16), SIZE = [13, 5.6, 3.6, 2.3, 1.5], LIT = [2.6, 1.35, 0.8, 0.5, 0.5];
  const near0: V3 = [1.55, 1.7, 1.8], mid: V3 = [0.46, 0.7, 1.25], last: V3 = [0.6, 0.42, 1.2];
  const L: V3[][] = [[[X[0], 0, 0]]], [pay] = L[0];
  G.pt(...pay, [2.2, 2.2, 2.1], 15, 3, 0, 0);
  G.pt(...pay, [0.3, 0.42, 0.55], 90, 3, 0, 0);
  for (let s = 1; s <= 4; s++) {
    const n = ring ** s;
    L.push(Array.from({ length: n }, (_, i): V3 => {
      const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996, R = WIDE[s] * q, dome = (1 - q * q) * (s * (s > 3 ? 30 : 20));
      return [X[s] + dome + (r() - 0.5) * (s > 2 ? 16 : 3), Math.cos(a) * R, Math.sin(a) * R];
    }));
  }
  yield;
  for (let s = 1; s <= 4; s++) {
    const c = mix3(mix3(near0, mid, Math.min(1, s / 3)), last, s === 4 ? 0.55 : 0);
    for (const [i, p] of L[s].entries()) {
      const k = mul(mix3(c, near0, Math.pow(r(), 6)), LIT[s] * (0.55 + 0.6 * r()));
      G.pt(...p, k, SIZE[s], 0, r(), s);
      if (i % 20000 === 19999) yield;
    }
  }
  yield;

  const trail = (s: number, a: V3, b: V3, n: number, c: V3, k: number) => {
    for (let j = 0; j < n; j++) {
      const f = (j + r()) / n, g = f * f * (3 - 2 * f);
      G.pt(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g, mul(c, k), 1.35, 1, r(), s, f, 0, 0);
    }
  };
  /** The one of step s that lies in the same direction as `b`, a light of the step after it. */
  const before = (A: V3[], b: V3, s: number): V3 => {
    let d = 1e9, m = A[0];
    for (const a of A) {
      const e = (a[1] / WIDE[s] - b[1] / WIDE[s + 1]) ** 2 + (a[2] / WIDE[s] - b[2] / WIDE[s + 1]) ** 2;
      if (e < d) { d = e; m = a; }
    }
    return m;
  };
  for (const b of L[1]) trail(1, pay, b, 150, [0.8, 1, 1.3], 0.62);
  for (const b of L[2]) trail(2, before(L[1], b, 1), b, 64, [0.6, 0.85, 1.3], 0.36);
  yield;
  // the trails of the third step go to every other light, and those of the fourth to 5,200
  for (let i = 0; i < L[3].length; i += 2) trail(3, before(L[2], L[3][i], 2), L[3][i], 18, [0.5, 0.7, 1.25], 0.24);
  yield;
  const some = Array.from({ length: 16 }, (_, m) => L[3].filter((_, k) => k % 16 === m));
  for (let i = 0; i < 5200; i++) {
    const b = L[4][(r() * L[4].length) | 0];
    trail(4, before(some[i % 16], b, 3), b, 10, [0.52, 0.5, 1.15], 0.18);
    if (i % 1300 === 1299) yield;
  }

  for (let i = 0; i < 4200; i++) G.pt((r() - 0.5) * 2000, (r() - 0.5) * 1100, (r() - 0.5) * 1200, mul([0.6, 0.75, 1.1], 0.03 + 0.07 * r()), 1.4 + r() * 3.4, 4, r(), 0);
  for (let i = 0; i < 4000; i++) G.pt((r() - 0.5) * 4400, (r() - 0.5) * 2600, -1700 - r() * 700, mul(mix3([1, 0.95, 0.9], [0.75, 0.86, 1.2], r()), 0.11 + 1.1 * Math.pow(r(), 10)), 1.5 + r() * 2, 4, r(), 0);
}

/** `step` 1 to 4: how far back the trail is followed, all four at first. */
export default (): Scene<number> => {
  let d = 0, tx = 0, begun = false;
  return {
    cap: 330000,
    still: 9,
    cam: { yaw: 0.3, pitch: 0.13, d: 1190, tx: -78, ty: 0, tz: -60, fov: 38 },
    glsl,
    build,
    state(v, a, set) {
      // the first picture stands where the still stands
      const s = set.step ?? 4, k = v.moving && begun ? 0.05 : 1;
      begun = true;
      a[1] = 1;
      for (let i = 2; i <= 4; i++) a[i] += ((i <= s ? 1 : 0) - a[i]) * k;
      a[10] = -260 + ((v.t * 0.22) % 1) * (X[s] + 390);
      d += (FAR[s] - d) * k;
      tx += (AT[s] - tx) * k;
      return {
        exp: 1.1, ap: 3, focus: d, fog: [2600, 5000], bloom: 1.08,
        cam: { ...this.cam, d, tx, yaw: 0.3 + Math.sin(v.t * 0.06) * 0.13, pitch: 0.13 + Math.sin(v.t * 0.05) * 0.05 },
        glow: [[0.42, 0.5, 3, 3, [0.018, 0.03, 0.044]], [0.8, 0.5, 1.8, 2, [0.018, 0.018, 0.052]]],
        bg: [0.0085, 0.01, 0.016],
      };
    },
  };
};
