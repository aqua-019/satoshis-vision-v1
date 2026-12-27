/**
 * A picture for the page: a field of outputs, and the one that looks like yours by chance.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/31-jamtis-page.js. How many stand on a side comes from the page.
 */
import { mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

const glsl = `void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ if(kind<.5){float w=sin(p.x*.012+1.3)*sin(p.z*.010)*8.; p.y+=w; float d=length(p.xz-q.xz); c*=.30+.55*fract(seed*91.7)*fract(seed*37.1)+1.6*gs(d,46.); } else if(kind<1.5){ c*=.8; } }`;

export interface Field { readonly side: number }

function build(G: Geo, { side: n }: Field) {
  const r = rng(9), M: V3 = [0.3, 1, 0.62], O: V3 = [1.6, 0.8, 0.3], g = 1280 / n, at = (i: number) => (i - (n - 1) / 2) * g;
  const x = at(Math.round((152 / 256) * n)), z = at(Math.round((150 / 256) * n)), y = Math.sin(x * 0.012 + 1.3) * Math.sin(z * 0.01) * 8;
  // the fewer they are, the bigger is each of them
  const size = 1.9 * Math.sqrt(256 / n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (at(a) !== x || at(b) !== z) G.pt(at(a), 0, at(b), mul(M, 0.95), size, 0, r(), 0, x, 0, z);
  G.pt(x, y + 3, z, mul(O, 3), 13, 1, 0.5);
  for (let i = 0; i < 900; i++) { const f = Math.pow(r(), 1.4); G.pt(x + (r() - 0.5) * 2.2, y + f * 230, z + (r() - 0.5) * 2.2, mul(O, 0.55 * (1 - f)), 1.4, 1, r()); }
  for (let k = 0; k < 4; k++) for (let i = 0; i < 260; i++) {
    const a = (i / 260) * 6.283, R = 13 + k * k * 6;
    G.pt(x + Math.cos(a) * R, y + 4, z + Math.sin(a) * R, mul(O, 0.7 / (1 + k * 0.8)), 1.2, 1, r());
  }
}

export default (): Scene<Field> => ({
  cap: 80000, still: 1, glsl, build,
  cam: { yaw: 0.62, pitch: 0.3, d: 1500, tx: 0, ty: 36, tz: 0, fov: 22 },
  state: () => ({ exp: 1.15, ap: 12, focus: 1430, fog: [1750, 2400], bloom: 0.9, vig: 0.5, glow: [[0.5, 0.62, 3, 3, [0.004, 0.024, 0.014]]], bg: [0.03, 0.034, 0.034] }),
});
