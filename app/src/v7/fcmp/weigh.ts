/**
 * What a spend weighs: one grain is one byte, and all three balls are packed equally tight.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/21-fcmp-weigh.js. The bytes come from the page.
 */
import { mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  vec3 d=p-q; if(kind<.5&&u_n.x>.5){d.xz=rot(u_t*.12)*d.xz;} p=q+d; float R=length(d), l=.35+.9*pow(max(0.,dot(normalize(d+1e-3),normalize(vec3(-.45,.75,.55)))),1.5), f=smoothstep(-1.,1.,d.z/max(aux,1.));
  if(kind<.5)c*=(.16+1.15*l)*(.16+1.0*f*f); else c*=.8; }`;

/** Bytes of a payment today, on the test network, of the proof in it, and by the estimate for the new curves. */
export interface Bytes { readonly today: number; readonly test: number; readonly proof: number; readonly next: number }

const V: V3 = [0.8, 0.58, 1.35], O: V3 = [1.35, 0.74, 0.3], C: V3 = [1.15, 1.05, 0.92];
/** The part that is the proof stands a little apart, in this direction. */
const D: V3 = [-0.5, 0.78, 0.38];

function build(G: Geo, { today, test, proof, next }: Bytes) {
  const r = rng(5), g = 11.2;
  const ball = (n: number, part: number, cx: number, now: boolean, est: boolean) => {
    const m = Math.round(Math.cbrt(n / 4.8) * 10) / 10, M = Math.ceil(m), R = m * g, cy = -176 + R, pts: [number, number, number, number][] = [];
    // shells of evenly spaced grains, the same spacing in every ball
    let sq = 0, left = n;
    for (let k = 1; k <= M; k++) sq += k * k;
    for (let k = M; k >= 1; k--) {
      const c = k === 1 ? left : Math.min(left, Math.round((n * k * k) / sq)), q = (k / M) * R;
      left -= c;
      for (let i = 0; i < c; i++) {
        const y = 1 - (2 * (i + 0.5)) / c, w = Math.sqrt(1 - y * y), a = i * 2.399963 + k * 1.7;
        pts.push([Math.cos(a) * w * q, y * q, Math.sin(a) * w * q, k / M]);
      }
    }
    pts.sort((a, b) => b[0] * D[0] + b[1] * D[1] + b[2] * D[2] - (a[0] * D[0] + a[1] * D[1] + a[2] * D[2]));
    pts.forEach((p, i) => {
      const cut = part > 0 && i < n - part, col = now ? O : cut ? C : est ? mix3(V, C, 0.35) : V, o = cut ? 13 : 0;
      G.pt(cx + p[0] + D[0] * o, cy + p[1] + D[1] * o, p[2] + D[2] * o, mul(col, (est ? 0.95 : 1.55) * (0.3 + 0.7 * Math.pow(p[3], 3))), est ? 2.5 : 3, 0, r(), R, cx, cy, 0);
    });
    // an estimate has a dashed line round it
    if (est) for (let k = 0; k < 3; k++) for (let i = 0; i < 260; i++) {
      if (i % 10 > 5) continue;
      const a = (i / 260) * 6.283, q = R + 15 + k * 8;
      G.pt(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0, mul(V, 0.62 - 0.2 * k), 1.5, 1, r(), 0, cx, cy, 0);
    }
    for (let i = 0; i < 1500; i++) {
      const a = r() * 6.283, q = Math.sqrt(r()) * R * 1.7;
      G.pt(cx + Math.cos(a) * q, -186, Math.sin(a) * q * 0.9, mul(now ? O : V, 0.26 * (1 - q / (R * 1.75))), 1.7, 1, r(), 0, cx, -186, 0);
    }
  };
  ball(today, 0, -446, true, false);
  ball(test, proof, 0, false, false);
  ball(next, 0, 446, false, true);
}

export default (): Scene<Bytes> => ({
  cap: 60000, still: 1, glsl, build,
  cam: { yaw: 0, pitch: 0, d: 1500, tx: 0, ty: 0, tz: 0, fov: 17 },
  state: () => ({
    exp: 1, ap: 0, focus: 1500, fog: [4000, 9000], bloom: 0.8, vig: 0.2, bg: [0.047, 0.047, 0.055],
    glow: [[0.17, 0.8, 10, 3, [0.03, 0.014, 0.004]], [0.5, 0.72, 6, 2.4, [0.02, 0.012, 0.045]], [0.83, 0.68, 5, 2.2, [0.016, 0.01, 0.038]]],
  }),
});
