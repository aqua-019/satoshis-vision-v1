/**
 * The picture over `Three ways to point it`: everyone feeding one large light, you beside your own tower,
 * and a ball of equals. Ported line by line from `mways` in docs/v7-mockups/pages/src/operate/31-mine-page.js.
 */
import { mix3, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";

/* kind 0: balls and the tower · 1: lines and the ground */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ if(kind<.5){ vec3 n=normalize(p-q),E=normalize(u_eye-p); float f=max(0.,dot(n,E)),d=max(0.,dot(n,normalize(vec3(-.5,.7,.5)))); c*=.12+.45*f+1.0*d+1.2*pow(d,14.); } else c*=.6+.6*fract(seed*7.7); }`;

const RED: V3 = [1.6, 0.46, 0.5], GR: V3 = [0.38, 1.4, 0.78], CR: V3 = [1.3, 1.12, 0.92], OR: V3 = [1.6, 0.8, 0.34];

export default (): Scene => ({
  cap: 120000,
  still: 1,
  cam: { yaw: 0, pitch: 0.17, d: 1500, tx: 0, ty: 0, tz: 0, fov: 16 },
  glsl,
  build(G) {
    const r = rng(91);
    const ball = (x: number, y: number, z: number, R: number, n: number, c: V3) => {
      for (let i = 0; i < n; i++) { const h = 1 - (2 * (i + 0.5)) / n, w = Math.sqrt(1 - h * h), a = i * 2.399963; G.pt(x + Math.cos(a) * w * R, y + h * R, z + Math.sin(a) * w * R, c, 1.7, 0, r(), 0, x, y, z); }
    };
    const line = (a: V3, b: V3, c: V3, k: number, lift = 0) => {
      const n = Math.max(8, (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 3.4) | 0);
      for (let i = 0; i <= n; i++) { const f = i / n; G.pt(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + lift * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f, mul(c, k * (0.4 + 0.6 * Math.sin(f * 3.14))), 1.15, 1, r()); }
    };
    // everyone into one
    {
      const X = -446;
      ball(X, 34, 0, 44, 5200, mul(RED, 0.95));
      for (const [R, k] of [[58, 0.5], [66, 0.28]]) for (let i = 0; i < 500; i++) { const a = (i / 500) * 6.283; G.pt(X + Math.cos(a) * R, 34, Math.sin(a) * R, mul(RED, k), 1.2, 1, r()); }
      for (let i = 0; i < 64; i++) {
        const a = i * 2.4, q = 78 + 110 * Math.sqrt((i + 0.5) / 64), p: V3 = [X + Math.cos(a) * q, -66 + r() * 8, Math.sin(a) * q * 1.1];
        ball(p[0], p[1], p[2], 5.4, 120, mul(CR, 0.62));
        line(p, [X + Math.cos(a) * 30, 16, Math.sin(a) * 30], RED, 0.42, 14);
      }
    }
    // you alone, with your node
    {
      const P: V3 = [-34, -46, 20];
      ball(P[0], P[1], P[2], 17, 1500, mul(OR, 1.1));
      for (let i = 0; i < 4200; i++) { const a = (i / 80) * 6.283, y = -66 + (i / 4200) * 132, k = i / 4200; G.pt(46 + Math.cos(a) * 27, y, Math.sin(a) * 27, mul(mix3([1.5, 0.56, 0.2], [1.4, 1.15, 0.9], k), 0.85), 2, 0, r(), 0, 46, y, 0); }
      line(P, [26, -30, 0], OR, 0.9, 18);
      for (let i = 0; i < 70; i++) { const a = r() * 6.283, q = 120 + r() * 96; ball(Math.cos(a) * q, -66 + r() * 120, Math.sin(a) * q - 60, 2.2, 16, mul(CR, 0.16)); }
    }
    // equals
    {
      const X = 446, N: V3[] = [];
      for (let i = 0; i < 44; i++) { const y = 1 - (2 * (i + 0.5)) / 44, w = Math.sqrt(1 - y * y), a = i * 2.399963, R = 132 + (r() - 0.5) * 24; N.push([X + Math.cos(a) * w * R * 1.12, 4 + y * R * 0.62, Math.sin(a) * w * R]); }
      for (const p of N) ball(p[0], p[1], p[2], 8.4, 300, mul(GR, 0.8));
      for (let i = 0; i < 44; i++) {
        const d = N.map((o, j) => [Math.hypot(o[0] - N[i][0], o[1] - N[i][1], o[2] - N[i][2]), j]).sort((a, b) => a[0] - b[0]).slice(1, 5);
        for (const [, j] of d) if (j > i) line(N[i], N[j], GR, 0.62);
      }
    }
    for (const [x, c] of [[-446, RED], [0, OR], [446, GR]] as [number, V3][]) for (let i = 0; i < 2600; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 230; G.pt(x + Math.cos(a) * q, -78, Math.sin(a) * q, mul(c, 0.22 * (1 - q / 236)), 1.5, 1, r()); }
  },
  state: () => ({
    exp: 1.05, ap: 4, focus: 1500, fog: [4000, 9000], bloom: 0.75, vig: 0.25,
    glow: [[0.17, 0.5, 7, 1.6, [0.04, 0.01, 0.012]], [0.5, 0.6, 7, 1.6, [0.034, 0.015, 0.004]], [0.83, 0.5, 7, 1.6, [0.004, 0.034, 0.016]]],
    bg: [0.047, 0.047, 0.055],
  }),
});
