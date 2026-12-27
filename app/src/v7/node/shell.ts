/**
 * The picture beside `Behind Tor and I2P`: the node inside three shells of light, and what it sends
 * going out through them. Ported line by line from `nshell` in
 * docs/v7-mockups/pages/src/operate/20-node-page.js.
 */
import { mix3, mul, noise3, rng, strand } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";

/* kind 0: the shells · 1: the node, a small tower · 2: what it sends, the holes it leaves, dust */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  vec3 E=normalize(u_eye-p);
  if(kind<.5){ float f=abs(dot(normalize(p),E)); c*=.16+1.5*pow(max(0.,1.-f),2.6); }
  else if(kind<1.5){ float f=dot(normalize(vec3(p.x,.001,p.z)),E); c*=.25+.9*smoothstep(-.2,.7,f); }
  else c*=.6+.6*fract(seed*7.7);
}`;

const SH: V3[] = [[0.8, 0.62, 1.5], [0.4, 1.15, 0.95], [0.62, 0.75, 0.95]];

export default (): Scene => ({
  cap: 120000,
  still: 1,
  cam: { yaw: 0.18, pitch: 0.16, d: 1500, tx: -190, ty: 0, tz: 0, fov: 21.6 },
  glsl,
  build(G) {
    const r = rng(71), nz = noise3(4);
    const un = (): V3 => { const a = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h); return [Math.cos(a) * q, h, Math.sin(a) * q]; };
    for (const [R, n, k] of [[128, 15000, 0], [186, 17000, 1], [238, 9000, 2]]) {
      for (let i = 0; i < n; i++) {
        const y = 1 - (2 * (i + 0.5)) / n, w = Math.sqrt(1 - y * y), a = i * 2.399963, v = [Math.cos(a) * w, y, Math.sin(a) * w], g = nz(v[0] * 3 + k * 5, v[1] * 3, v[2] * 3);
        G.pt(v[0] * R, v[1] * R, v[2] * R, mul(SH[k], (0.25 + 1.0 * Math.pow(g, 2.5)) * (k === 2 ? 0.5 : 1)), k === 2 ? 1.5 : 1.9, 0, r());
      }
      for (let l = -3; l <= 3; l++) for (let i = 0; i < 380; i++) {
        const a = (i / 380) * 6.283, lat = l * 0.38, q = R * Math.cos(lat);
        G.pt(Math.cos(a) * q, Math.sin(lat) * R, Math.sin(a) * q, mul(SH[k], 0.34), 1.1, 0, r());
      }
    }
    for (let i = 0; i < 5200; i++) {
      const a = (i / 98) * 6.283, y = -52 + (i / 5200) * 104, k = i / 5200;
      G.pt(Math.cos(a) * 24, y, Math.sin(a) * 24, mul(mix3([1.6, 0.62, 0.2], [1.5, 1.2, 0.95], k), 1.15), 2.2, 1, r());
    }
    for (let k = 0; k < 15; k++) {
      const v = un();
      v[1] *= 0.55;
      const l = Math.hypot(...v), d = v.map((x) => x / l), s = [r() - 0.5, r() - 0.5, r() - 0.5];
      strand(
        G, (f) => { const R = 30 + f * 620, b = Math.sin(f * 7 + k) * 18 * f; return [d[0] * R + s[0] * b * 3, d[1] * R + s[1] * b * 3, d[2] * R + s[2] * b * 3]; },
        420, (f) => mul(f < 0.17 ? [1.6, 0.9, 0.45] : f < 0.26 ? SH[0] : f < 0.35 ? SH[1] : [0.7, 0.8, 1.0], (f < 0.36 ? 0.75 : 0.42) * (1 - f * 0.8)), 1.5, 2, r(),
      );
      for (const R of [128, 186]) for (let i = 0; i < 70; i++) {
        const a = r() * 6.283, q = 3 + r() * 6, u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        const x = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]];
        const at = (j: number) => d[j] * R + (x[j] * Math.cos(a) + y[j] * Math.sin(a)) * q;
        G.pt(at(0), at(1), at(2), mul(SH[R < 150 ? 0 : 1], 1.3), 1.5, 2, r());
      }
    }
    for (let i = 0; i < 2200; i++) G.pt((r() * 2 - 1) * 900, (r() * 2 - 1) * 330, (r() * 2 - 1) * 600, mul([0.9, 0.9, 1.1], 0.08 + 0.4 * Math.pow(r(), 7)), 1.1 + r() * 1.5, 2, r());
  },
  state: () => ({
    exp: 1.05, ap: 6, focus: 1400, fog: [4000, 9000], bloom: 0.95, vig: 0.35,
    glow: [[0.63, 0.5, 4, 1, [0.03, 0.022, 0.06]], [0.63, 0.5, 30, 1, [0.05, 0.02, 0.006]]],
    bg: [0.038, 0.036, 0.046],
  }),
});
