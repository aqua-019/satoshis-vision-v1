/** So many balls in a row: whoever looks at the picture sees with which data it was drawn. */
import { rng } from "@/stage/geo";
import type { Scene } from "@/stage/types";

export interface Balls { n: number }

export default (): Scene<Balls> => {
  let n = 0, up = 0;
  const x = (i: number) => (i - (n - 1) / 2) * 120;
  return {
    cap: 30000,
    still: 3,
    cam: { yaw: 0, pitch: 0, d: 900, tx: 0, ty: 0, tz: 0, fov: 40 },
    glsl: `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  p.y+=sin(u_t*1.7+aux*.9)*26.*u_mo+u_a[0]; c*=.8+.2*sin(u_t*3.+seed*60.);
}`,
    build(g, data) {
      const r = rng(8);
      n = data.n;
      for (let i = 0; i < n; i++) for (let j = 0; j < 4000; j++) {
        const h = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - h * h) * 36;
        g.pt(x(i) + Math.cos(a) * s, h * 36, Math.sin(a) * s, [1.5, 0.75, 0.3], 1.6, 0, r(), i);
      }
    },
    state(_v, a, set) {
      a[0] = up = set.lift ?? 0;
      return { bloom: 0.4, bg: [0.01, 0.01, 0.012] };
    },
    places: { first: () => [x(0), up, 0] },
  };
};
