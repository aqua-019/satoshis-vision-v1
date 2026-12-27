/**
 * A picture for the page: the first sync as a dial. One grain is 1,000 blocks, one wedge is one minute.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/61-cuprate-page.js. How many of each there are comes from the page.
 */
import { glyph, mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

const glsl = `void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ float on=1.-smoothstep(u_m.x-.004,u_m.x+.004,aux),hot=gs(aux-u_m.x,.030)*step(aux,u_m.x+.004); if(kind<.5){ p.y+=9.*hot+(on>.5?2.:0.); c=mix(vec3(.30,.27,.25)*.55,c*(.62+.62*fract(seed*91.7)),on)+vec3(1.9,1.25,.7)*hot; } else if(kind<1.5){ c*=.9; } else if(kind<2.5){ float w=6.2832*u_m.x; p.xz=rot(w)*p.xz; c*=.6+.6*fract(seed*7.7); } else c*=.5+.6*fract(seed*7.7); }`;

export interface Dial { readonly grains: number; readonly minutes: number }
const COP: V3 = [1.42, 0.74, 0.36], VER: V3 = [0.34, 1.05, 0.86], ROWS = 15, NEAR = 84, FAR = 294;
const { cos, sin, pow, sqrt, exp, max, round, PI } = Math;

/* kind 0: a grain · 1: the rim, its marks and numbers · 2: the hand · 3: the light round it */
function build(G: Geo, { grains, minutes }: Dial) {
  const r = rng(12), radii = Array.from({ length: ROWS }, (_, j) => NEAR + ((FAR - NEAR) * (j + 0.5)) / ROWS), sum = radii.reduce((a, b) => a + b);
  // the wedges: in each as many grains as fall to its minute, as close to each other at the rim as at the hub
  for (let w = 0, done = 0; w < minutes; w++) {
    const n = round(((w + 1) * grains) / minutes) - done;
    done += n;
    let used = 0;
    radii.forEach((R, j) => {
      const m = j === ROWS - 1 ? n - used : round((n * R) / sum);
      used += m;
      for (let i = 0; i < m; i++) { const a = ((w + 0.04 + (0.92 * (i + 0.5)) / m) / minutes) * 6.2832; G.pt(sin(a) * R, 0, -cos(a) * R, mul(mix3(COP, VER, w % 15 === 0 && j > ROWS - 3 ? 0.7 : 0), 1.15), 4.4, 0, r(), (w + 0.5) / minutes); }
    });
  }
  for (const [R, k] of [[304, 0.6], [309, 0.35], [74, 0.5]]) for (let i = 0; i < 1500; i++) { const a = (i / 1500) * 6.283; G.pt(cos(a) * R, 0, sin(a) * R, mul(COP, k), 1.3, 1, r()); }
  for (let w = 0; w < minutes; w++) {
    const a = (w / minutes) * 6.283, long = w % 5 === 0;
    for (let i = 0; i < (long ? 30 : 14); i++) { const R = 312 + i / 2; G.pt(sin(a) * R, 0, -cos(a) * R, mul(COP, long ? 1 : 0.5), 1.3, 1, r()); }
  }
  const every = [5, 10, 15, 30, 60].find((s) => minutes / s <= 4) ?? 60;
  for (let at = every; at <= minutes; at += every) {
    const a = (at / minutes) * 2 * PI, x0 = sin(a) * 352, z0 = -cos(a) * 352, s = [...String(at)];
    s.forEach((ch, i) => { for (const [x, y, al] of glyph(ch, 30)) for (let k = 0; k < 2; k++) G.pt(x0 + (i - (s.length - 1) / 2) * 25 + x * 46 + (r() - 0.5) * 0.7, 0, z0 - y * 46 + (r() - 0.5) * 0.7, mul([1.2, 1.05, 0.9], 0.55 * al), 1.25, 1, r()); });
  }
  for (let i = 0; i < 5200; i++) { const f = pow(r(), 0.8), w = (r() - 0.5) * (1.6 + 3 * (1 - f)); G.pt(w, 6 + r() * 5, -(30 + f * 272), mul([1.9, 1.3, 0.75], 0.42), 1.5, 2, r()); }
  for (let i = 0; i < 2600; i++) { const a = r() * 6.283, q = sqrt(r()) * 30; G.pt(cos(a) * q, 8 + 10 * sqrt(max(0, 1 - (q * q) / 900)), sin(a) * q, mul(COP, 0.55), 1.4, 1, r()); }
  for (let i = 0; i < 5200; i++) { const a = r() * 6.283, R = 320 + pow(r(), 0.6) * 520; G.pt(cos(a) * R, -8, sin(a) * R, mul(COP, 0.16 * exp(-(R - 320) / 190)), 1.5, 3, r()); }
}

export default (): Scene<Dial> => ({
  cap: 60000, still: 1, glsl, build,
  cam: { yaw: -0.16, pitch: 0.74, d: 1500, tx: -190, ty: 0, tz: 4, fov: 23 },
  state(_, a) {
    a[56] = 0.775;
    return { exp: 1.1, ap: 7, focus: 1480, fog: [4000, 9000], bloom: 0.85, vig: 0.3, glow: [[0.62, 0.52, 2.6, 2, [0.034, 0.016, 0.006]]], bg: [0.047, 0.047, 0.055] };
  },
});
