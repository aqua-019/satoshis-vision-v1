/**
 * A picture for the page: a carrot of lines. One grain is one line of the pull request, the root its core, the leaves its tests.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/51-carrot-page.js. How many there are comes from the page.
 */
import { mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

const glsl = `void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ vec3 E=normalize(u_eye-p); if(kind<.5){float f=dot(q,E),L=pow(max(0.,dot(q,normalize(vec3(-.45,.75,.5)))),1.4);c*=(.10+1.0*smoothstep(-.25,.7,f))*(.35+1.25*L)*(.8+.35*fract(seed*91.));} else if(kind<1.5){c*=.55+.75*fract(seed*37.);} else c*=.5+.6*fract(seed*7.7); }`;

export interface Lines { readonly core: number; readonly tests: number }
const { cos, sin, pow, sqrt, exp, hypot } = Math, UP: V3 = [0, 0, 1];

/* kind 0: a line of the core · 1: a line of the tests · 2: the light on the ground */
function build(G: Geo, { core, tests }: Lines) {
  // one line more would shift every number after it. So each stem begins where it does in the mockup, and keeps its shape
  const from = (n: number) => rng(8 + Math.imul(n, 0x6d2b79f5)), A = -0.46, ca = cos(A), sa = sin(A);
  let r = from(0);
  const put = (u: number, v: number, w: number, n: V3, c: V3, s: number, k: number) => G.pt(118 + u * ca - v * sa, 38 + u * sa + v * ca, w, c, s, k, r(), 0, n[0] * ca - n[1] * sa, n[0] * sa + n[1] * ca, n[2]);
  // the root: the grains lie as close at its thin end as at its thick one
  const N = 600, thick = (t: number) => 84 * pow(1 - t, 0.58) * (1 - 0.05 * sin(t * 31) - 0.03 * sin(t * 67 + 1)) * (t < 0.09 ? 0.12 + 0.88 * sqrt(1 - pow(1 - t / 0.09, 2)) : 1), sum = [0];
  for (let i = 0; i < N; i++) sum.push(sum[i] + thick((i + 0.5) / N));
  for (let i = 0, j = 0; i < core; i++) {
    const g = ((i + 0.5) / core) * sum[N];
    while (sum[j + 1] < g) j++;
    const t = (j + (g - sum[j]) / (sum[j + 1] - sum[j])) / N, a = i * 2.399963, q = thick(t), n: V3 = [0.16, cos(a), sin(a)];
    put(t * 545, cos(a) * q, sin(a) * q, mul(n, 1 / hypot(...n)), mul(mix3([1.55, 0.62, 0.16], [1.7, 0.92, 0.36], 0.5 + 0.5 * sin(t * 31)), 0.92), 3.5, 0);
  }
  // the leaves: eleven stems, each with pairs of leaflets
  const S = 11;
  for (let s = 0, left = tests; s < S; s++) {
    const n = s === S - 1 ? left : Math.round(tests / S);
    left -= n; r = from(5685 + 1950 * s);
    const a = (s - (S - 1) / 2) * 0.135 + (r() - 0.5) * 0.05, len = 205 + r() * 80, cv = (r() - 0.5) * 1.1, zz = (r() - 0.5) * 1.3;
    const at = (f: number): V3 => { const b = a + cv * f * 0.55; return [-6 - cos(b) * len * f, sin(b) * len * f + cv * 34 * f * f, zz * 90 * f]; };
    for (let i = 0; i < n; i++) {
      const stem = i < n * 0.24, f = stem ? i / (n * 0.24) : 0.16 + 0.84 * pow(r(), 0.8);
      if (stem) { put(...at(f), UP, mul([0.55, 1.25, 0.42], 0.95), 2.6, 1); continue; }
      const k = Math.round(f * 13) / 13, q = at(k), w = (20 + 46 * sin(pow(k, 0.8) * 3.1416)) * (1 - 0.3 * k), side = r() < 0.5 ? -1 : 1, e = pow(r(), 0.75), g = (r() - 0.5) * (1 - e * 0.6) * 5, d = a + cv * k * 0.55 - side * 1.05;
      put(q[0] - cos(d) * w * e + g * 0.6, q[1] + sin(d) * w * e + g, q[2] + (r() - 0.5) * 16 + zz * 8 * e, UP, mul(mix3([0.34, 1.12, 0.4], [0.75, 1.5, 0.45], e), 0.8), 2.5, 1);
    }
  }
  for (let i = 0; i < 2600; i++) {
    const x = (r() * 2 - 1) * 560 + 60;
    G.pt(x, -262 + r() * 3, (r() - 0.5) * 420, mul([1.2, 0.55, 0.2], 0.24 * exp(-(((x - 90) / 330) ** 2)) * r()), 1.6, 2, r());
  }
}

export default (): Scene<Lines> => ({
  cap: 30000, still: 1, glsl, build,
  cam: { yaw: 0, pitch: 0.04, d: 1500, tx: 0, ty: 0, tz: 0, fov: 23 },
  state: () => ({ exp: 1.05, ap: 0, focus: 1500, fog: [4000, 9000], bloom: 0.75, vig: 0.3, glow: [[0.62, 0.58, 4, 1.6, [0.045, 0.018, 0.004]], [0.36, 0.24, 6, 1.6, [0.008, 0.034, 0.012]]], bg: [0.047, 0.047, 0.055] }),
});
