/**
 * 404: one block of the chain is not there.
 * Ported line by line from docs/v7-mockups/pages/src/about/40-gap.js.
 */
import { mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

/** Eleven blocks, the sixth is missing. */
const GN = 11, GM = 5, S = 50;
const GX = (i: number): V3 => [-560 + i * 176 - (i > 5 ? -26 : 0), -118 + i * 31 + Math.sin(i * 1.7) * 12, -760 + i * 128];
const [cx, cy, cz] = GX(GM);

/** The twelve edges of a cube: two sides, and the axis along which the edge runs. */
const EDGES: V3[] = [-1, 1].flatMap((a) => [-1, 1].flatMap((b): V3[] => [[a, b, 0], [a, b, 1], [a, b, 2]]));
const along = (e: V3, u: number): V3 => (e[2] === 0 ? [u, e[0], e[1]] : e[2] === 1 ? [e[0], u, e[1]] : [e[0], e[1], u]);

/* kind 0 to 2: the blocks, their edges and their grains · 3: the links between them · 4: the two loose
   ends, they swing · 5: the outline of what is missing · 6: sparks where it broke · 7 and 8: dust and stars */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.34*sin(u_t*(.6+1.6*fract(seed*7.3))+seed*60.)*u_mo; vec3 GP=vec3(u_a[0],u_a[1],u_a[2]);
  if(kind<2.5){ float id=aux; float a=.16*sin(u_t*.45+id*1.3), b=.10*sin(u_t*.38+id*2.1); vec3 C=q; vec3 v=p; v=vec3(v.x*cos(a)-v.z*sin(a),v.y,v.x*sin(a)+v.z*cos(a)); v=vec3(v.x,v.y*cos(b)-v.z*sin(b),v.y*sin(b)+v.z*cos(b)); p=C+v; p.y+=sin(u_t*.6+id*1.1)*5.; float pas=gs(fract(u_t*.075)*13.-1.-id,.8); float cut=step(4.5,id); c*=(kind<.5?.9:kind<1.5?.62+.45*tw:1.)*(.72+.28*tw)*(1.+1.7*pas*(1.-cut))*mix(1.,.62,cut); }
  else if(kind<3.5){ float id=aux; p.y+=sin(u_t*.6+id*1.1+.5)*5.; c*=.75+.25*tw; }
  else if(kind<4.5){ float f=aux; float sd=sign(q.x); float sw=sin(u_t*1.15+sd*1.2)*.30*f; p.x+=sw*46.*q.y; p.y+=abs(sw)*6.*f; c*=.8+.3*tw; }
  else if(kind<5.5){ float run=step(.5,fract(q.x*15.-u_t*.35)); c*=(.18+.95*run)*(.75+.3*tw); p.y+=sin(u_t*.6+5.5)*5.; }
  else if(kind<6.5){ float f=fract(u_t*(.5+.5*fract(seed*3.))+seed*11.); float b=step(.42,fract(floor(u_t*1.7+seed*2.)*.618+seed*.1)); p+=vec3(cos(seed*113.),sin(seed*71.)*.8+.35,sin(seed*37.))*f*(30.+44.*fract(seed*19.))+vec3(0.,-46.*f*f,0.); c*=(1.-f)*b*(1.1+.7*tw); }
  else if(kind<7.5){ c*=.28+.5*tw; }
  else { c*=.5+.7*tw; }
  if(kind>6.5&&kind<7.5){ vec2 s=u_a[4]*vec2(1.)+vec2(0.); c*=1.; }
}`;

function build(G: Geo): void {
  const r = rng(404);
  const cube = (C: V3, id: number, edge: V3, face: V3, grain: number, ng: number, gc: V3) => {
    for (let i = 0; i < 2300; i++) {
      const e = EDGES[i % 12], u = r() * 2 - 1, j = () => (r() - 0.5) * 1.7, p = along(e, u);
      G.pt(p[0] * S + j(), p[1] * S + j(), p[2] * S + j(), mul(edge, 0.44 + 0.44 * r()), 1.55, 0, r(), id, ...C);
    }
    for (let i = 0; i < 1900; i++) {
      const f = (r() * 6) | 0, u = r() * 2 - 1, v = r() * 2 - 1, s = f & 1 ? 1 : -1, p = f < 2 ? [s, u, v] : f < 4 ? [u, s, v] : [u, v, s];
      G.pt(p[0] * S, p[1] * S, p[2] * S, mul(face, 0.05 + 0.09 * r()), 1.6, 1, r(), id, ...C);
    }
    for (let i = 0; i < ng; i++) {
      const g = 3, lv = Math.floor(i / 64), x = ((i % 8) - 3.5) * 10.6, z = ((Math.floor(i / 8) % 8) - 3.5) * 10.6, y = -S + 9 + lv * 10.6;
      for (let k = 0; k < 26; k++) {
        const h = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - h * h);
        G.pt(x + Math.cos(a) * q * g, y + h * g, z + Math.sin(a) * q * g, mul(gc, 0.24 + 0.42 * r()), 1.35, 1, r(), id, ...C);
      }
    }
    G.pt(0, 0, 0, mul(edge, 0.036), 250, 2, 0.5, id, ...C);
  };
  const link = (A: number[], B: number[], id: number, n: number, vert0 = 0) => {
    for (let k = 0; k < n; k++) {
      const f0 = (k + 0.5) / n, c = [0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * f0), d = [0, 1, 2].map((i) => B[i] - A[i]), L = Math.hypot(...d), u = d.map((x) => x / L);
      const w = (k + vert0) % 2 ? [0, 1, 0] : [-u[2], 0, u[0]], hl = (L / n) * 0.72, hw = 7.6;
      for (let i = 0; i < 620; i++) {
        const a = r() * 6.283, b = r() * 6.283, x = Math.cos(a) * hl, y = Math.sin(a) * hw, t = 2.1;
        G.pt(c[0] + u[0] * x + w[0] * y + Math.cos(b) * t * w[0] + (r() - 0.5), c[1] + u[1] * x + w[1] * y + Math.sin(b) * t, c[2] + u[2] * x + w[2] * y + Math.cos(b) * t * w[2] + (r() - 0.5),
          mul([0.74, 0.72, 0.72], 0.22 + 0.42 * Math.max(0, Math.sin(b)) + 0.12 * r()), 1.4, 3, r(), id);
      }
    }
  };
  const og: V3 = [1.45, 0.7, 0.26], ogf: V3 = [1.2, 0.52, 0.18], gr: V3 = [0.52, 0.56, 0.66];
  const full = [118, 64, 150, 92, 176, 0, 132, 80, 160, 104, 60];
  for (let i = 0; i < GN; i++) {
    if (i === GM) continue;
    cube(GX(i), i, i < GM ? og : mix3(og, gr, 0.62), i < GM ? ogf : gr, 1, full[i], i < GM ? [1.7, 1.05, 0.5] : [0.72, 0.74, 0.84]);
  }
  for (let i = 0; i < GN - 1; i++) {
    if (i === GM - 1 || i === GM) continue;
    const A = GX(i), B = GX(i + 1), d = [0, 1, 2].map((k) => B[k] - A[k]), L = Math.hypot(...d);
    link(A.map((x, k) => x + (d[k] / L) * 58), B.map((x, k) => x - (d[k] / L) * 58), i, 4);
  }
  // the loose ends: links that hang down on either side of the gap
  for (const sd of [-1, 1]) {
    const N = GX(GM + sd), dx = cx - N[0], dy = cy - N[1], dz = cz - N[2], L = Math.hypot(dx, dy, dz), B = [N[0] + (dx / L) * 56, N[1] + (dy / L) * 56, N[2] + (dz / L) * 56];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 560; i++) {
      const a = r() * 6.283, b = r() * 6.283, y = -8 - k * 17 - Math.cos(a) * 11.5, w = Math.sin(a) * 6.6, t = 2.1, hz = k % 2;
      G.pt(B[0] + (dx / L) * (6 + k * 3) + (hz ? 0 : w) + Math.cos(b) * t, B[1] + y + Math.sin(b) * t * 0.4, B[2] + (dz / L) * (6 + k * 3) + (hz ? w : 0) + Math.sin(b) * t,
        mul([0.86, 0.74, 0.68], 0.24 + 0.42 * Math.max(0, Math.cos(b)) + 0.12 * r()), 1.4, 4, r(), (k + 1) / 4, sd, (k + 1) / 4, 0);
    }
    for (let i = 0; i < 420; i++) G.pt(B[0] + (dx / L) * 8, B[1] - 4, B[2] + (dz / L) * 8, [2.1, 1.05, 0.45], 1.9, 6, r(), 0);
  }
  // the outline of the block that is missing
  EDGES.forEach((e, j) => {
    for (let i = 0; i < 300; i++) {
      const p = along(e, (i / 300) * 2 - 1);
      G.pt(cx + p[0] * S, cy + p[1] * S, cz + p[2] * S, mul([1.5, 0.46, 0.34], 0.62), 1.8, 5, r(), 0, (i / 300) * 0.9 + j * 0.21, 0, 0);
    }
  });
  for (let i = 0; i < 90; i++) {
    const h = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - h * h), R = 22 + r() * 50;
    G.pt(cx + Math.cos(a) * q * R, cy + h * R, cz + Math.sin(a) * q * R, [0.42, 0.17, 0.13], 1.3, 7, r(), 0);
  }
  G.pt(cx, cy, cz, [0.03, 0.0085, 0.006], 330, 5, 0.5, 0, 0.1, 0, 0);
  for (let i = 0; i < 9500; i++) G.pt((r() - 0.5) * 6200, (r() - 0.42) * 3400, -2700 - r() * 700, mul(mix3([1, 0.92, 0.86], [0.76, 0.86, 1.2], r()), 0.1 + 1.2 * Math.pow(r(), 9)), 2 + r() * 2.8, 8, r(), 0);
  for (let i = 0; i < 2600; i++) G.pt((r() - 0.5) * 1900, (r() - 0.5) * 900, (r() - 0.6) * 1500, mul([0.95, 0.62, 0.48], 0.05 + 0.12 * r()), 1.4 + r() * 2, 7, r(), 0);
}

export default (): Scene => ({
  cap: 120000,
  still: 8,
  cam: { yaw: -0.2, pitch: 0.1, d: 880, tx: 176, ty: 34, tz: -110, fov: 41 },
  glsl,
  build,
  state(v, a) {
    a[0] = cx; a[1] = cy; a[2] = cz;
    return {
      exp: 1.14, ap: 3.2, focus: 900, fog: [2100, 4100], bloom: 1.1,
      cam: { ...this.cam, yaw: -0.2 + Math.sin(v.t * 0.08) * 0.1, pitch: 0.1 + Math.sin(v.t * 0.06) * 0.03 },
      glow: [[0.58, 0.46, 1.7, 1.9, [0.056, 0.02, 0.014]], [0.25, 0.3, 1.6, 2.4, [0.034, 0.018, 0.01]]],
      bg: [0.01, 0.0086, 0.011],
    };
  },
  places: { gap: () => [cx + 20, cy - 52, cz + 50] },
});
