/**
 * Mission: an open field at night. No gate, no ticket. The wind goes through some thousands of clovers,
 * and one of them has four leaves. Ported line by line from docs/v7-mockups/pages/src/about/20-meadow.js.
 */
import { mix3, mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

/* kind 0: a leaf, 1: a stem, aux 1 the lucky one · 2: the far field · 3: seeds in the wind · 4: the moon · 5: light over the lucky one · 6: stars */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.30*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo; float far=1.-smoothstep(1500.,3300.,length(p-u_eye));
  float g=.5+.5*sin(p.x*.0052+p.z*.0034-u_t*.95+sin(p.z*.004+u_t*.23)*1.2); g=g*g*g; float w=(g*1.05+.13*sin(u_t*2.1+p.x*.045+p.z*.03)+.12)*u_mo;
  if(kind<1.5){ vec3 v=q; float h=max(q.y,0.); v.x+=w*h*.62; v.y-=w*w*h*.16; v.z+=w*h*.14; p+=v; float moon=.70+.55*smoothstep(-.4,1.,sin(p.x*.004+.6)); c*=(.62+.22*tw)*(1.+1.5*g*(kind>.5?.25:1.))*moon*far; if(aux>.5){ float f=u_a[0]; float wh=u_a[1]; c=mix(c,vec3(1.9,1.35,.42)*(.55+.5*tw)*dot(c,vec3(1.1)),f); c*=1.+.35*wh; size*=1.+.35*f; } }
  else if(kind<2.5){ c*=(.55+.35*tw)*(1.+1.3*g)*far; }
  else if(kind<3.5){ float f=fract(u_t*(.012+.02*fract(seed*3.))+seed*9.); p+=vec3(sin(u_t*.5+seed*50.)*40.+f*260.*u_mo,f*90.+sin(u_t*.9+seed*20.)*9.,cos(u_t*.4+seed*31.)*30.); c*=(.4+.8*tw)*sin(f*3.14159)*far; }
  else if(kind<4.5){ c*=.92+.10*sin(u_t*.7+seed*20.); }
  else if(kind<5.5){ float f=u_a[0]; p.y+=fract(u_t*.22+seed)*q.y; c*=f*(1.-fract(u_t*.22+seed))*tw*1.4; }
  else { c*=.5+.7*tw; }
}`;

const MN = noise3(31);
const MY = (x: number, z: number) => MN(x * 0.0021 + 4, z * 0.0021, 1) * 96 * sm(520, -900, z) - 54 + MN(x * 0.012, z * 0.012, 3) * 10;
const LX = 296, LZ = 60, LY = MY(LX, LZ);

/** The head of the lucky one, bent by the wind as the shader above bends its points. */
const head = (() => {
  const r = rng(9), H = 36; r(); r();
  const x = LX + (r() - 0.5) * H * 0.34, z = LZ + (r() - 0.5) * H * 0.34;
  return (t: number): V3 => {
    const g = 0.5 + 0.5 * Math.sin(LX * 0.0052 + LZ * 0.0034 - t * 0.95 + Math.sin(LZ * 0.004 + t * 0.23) * 1.2);
    const w = g ** 3 * 1.05 + 0.13 * Math.sin(t * 2.1 + LX * 0.045 + LZ * 0.03) + 0.12;
    return [x + w * H * 0.62, LY + H - w * w * H * 0.16, z + w * H * 0.14];
  };
})();

/** Whether a point lies in a leaf: a heart with its point at the stem. */
const inn = (u: number, v: number) => {
  v = Math.abs(v);
  return u > 0 && ((u < 0.66 && v < 0.585 * Math.pow(u / 0.66, 0.8)) || (u - 0.66) ** 2 + (v - 0.275) ** 2 < 0.107);
};

/** One clover: `n` hearts on a stem, a crease down the middle of each and the pale mark across it. */
function clover(G: Geo, r: () => number, bx: number, by: number, bz: number, H: number, S: number, n: number, luck: number, near: number) {
  const rot = r() * 6.283, tl = 0.3 + r() * 0.26, lean = (r() - 0.5) * H * 0.34, ln2 = (r() - 0.5) * H * 0.34, N = near === 1 ? 210 : 24;
  const g0 = (near === 1 ? 0.13 + 0.23 * sm(-90, 330, bz) : 0.095 + 0.06 * sm(-900, -60, bz)) * (0.62 + 0.75 * r()), gr = mix3([0.16, 0.6, 0.3], [0.4, 0.78, 0.3], r());
  const ph = 0.62 + r() * 0.42, cp = Math.cos(ph), sp = Math.sin(ph), rl = (r() - 0.5) * 0.5, cr = Math.cos(rl), sr = Math.sin(rl);
  for (let l = 0; l < n; l++) {
    const a = rot + (l / n) * 6.283, ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < N; i++) {
      let u: number, v: number, k = 0;
      do { u = r(); v = (r() * 2 - 1) * 0.62; } while (k++ < 14 && !inn(u, v));
      const edge = !inn(u * 1.05 + 0.012, v * 1.13) || !inn(u, v * 1.13 + Math.sign(v) * 0.02), av = Math.abs(v), mk = Math.abs(u - (0.4 + 0.42 * av)) < 0.05 && av < 0.44, cre = av < 0.03;
      const b = g0 * (edge ? 1.55 : cre ? 0.1 : 0.36 + 0.24 * u), wq = mk ? g0 * 0.6 : 0;
      const x = (u * 0.97 + 0.07) * S, z = v * S * 1.02, y = x * tl - u * u * S * 0.18 - (av < 0.3 ? (0.3 - av) * S * 0.22 : 0);
      // turned to the light, so that its face is seen
      const X = ca * x - sa * z, Z = sa * x + ca * z, Y1 = y * cp - Z * sp, Z1 = y * sp + Z * cp, X2 = X * cr - Y1 * sr, Y2 = X * sr + Y1 * cr;
      G.pt(bx, by, bz, [gr[0] * b + wq * 0.85, gr[1] * b + wq, gr[2] * b + wq * 0.85], near === 1 ? 1.5 : 1.4, 0, r(), luck, lean + X2, H + Y2, ln2 + Z1);
    }
  }
  const m = near === 1 ? 20 : 4;
  for (let i = 0; i < m; i++) { const f = r(); G.pt(bx, by, bz, mul([0.12, 0.4, 0.18], near === 1 ? 0.24 + 0.2 * r() : 0.14), 1.2, 1, r(), luck, lean * f * f, H * f, ln2 * f * f); }
}

function* build(G: Geo) {
  const r = rng(3);
  // near ones keep their distance from each other, so that each can be seen
  const cell: Record<string, [number, number][]> = {};
  const ok = (x: number, z: number, d: number) => {
    const i = Math.floor(x / 60), j = Math.floor(z / 60);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of cell[i + a + "," + (j + b)] || []) if (Math.hypot(p[0] - x, p[1] - z) < d) return false;
    (cell[i + "," + j] ||= []).push([x, z]);
    return true;
  };
  ok(LX, LZ, 1);
  for (let i = 0, n = 0; i < 5200 && n < 330; i++) {
    const z = 360 - r() * 430, x = 80 + (r() * 2 - 1) * (250 + (350 - z) * 0.92);
    if (!ok(x, z, 47 + r() * 15)) continue;
    clover(G, r, x, MY(x, z), z, 22 + r() * 28, 19.5 + r() * 7, 3, 0, 1); n++;
    yield;
  }
  for (let i = 0, m = 0; i < 9000 && m < 1750; i++) {
    const z = -70 - Math.pow(r(), 1.05) * 760, x = 80 + (r() * 2 - 1) * (560 + (150 - z) * 0.8);
    if (!ok(x, z, 20 + r() * 8)) continue;
    clover(G, r, x, MY(x, z), z, 15 + r() * 17, 14 + r() * 6, 3, 0, 2);
    if ((m++ & 15) === 15) yield;
  }
  clover(G, rng(9), LX, LY, LZ, 36, 19, 4, 1, 1);
  for (let i = 0; i < 420; i++) { const h = Math.pow(r(), 0.8); G.pt(LX + (r() + r() - 1) * (5 + h * 22), LY + 34, LZ + (r() - 0.5) * 12, mul([1.8, 1.3, 0.45], 0.42 * (1 - h)), 1.9 + h * 2, 5, r(), 1, 0, 330 * h + 20, 0); }
  for (let i = 0; i < 60000; i++) {
    const z = -420 - Math.pow(r(), 1.35) * 2500, x = 70 + (r() * 2 - 1) * (760 + -z * 0.78);
    G.pt(x, MY(x, z) + 8 + r() * 18, z, mul(mix3([0.09, 0.42, 0.2], [0.24, 0.62, 0.26], MN(x * 0.006, z * 0.006, 6)), 0.085 + 0.15 * r()), 1.45, 2, r(), 0);
    if ((i & 2047) === 2047) yield;
  }
  for (let i = 0; i < 520; i++) { const z = 320 - r() * 1300, x = 70 + (r() * 2 - 1) * 900; G.pt(x, MY(x, z) + 34, z, mul([1.05, 1.2, 0.92], 0.5), 1.9, 3, r(), 0); }
  const M: V3 = [640, 352, -2500], R = 92;
  for (let i = 0; i < 6800; i++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * R, x = Math.cos(a) * q, y = Math.sin(a) * q, cr = MN(x * 0.03 + 7, y * 0.03, 2);
    G.pt(M[0] + x, M[1] + y, M[2], mul([1.0, 0.96, 0.86], 0.1 + 0.42 * Math.pow(cr, 1.8)), 3.1, 4, r(), 0);
  }
  G.pt(M[0], M[1], M[2], [0.05, 0.054, 0.052], 560, 4, 0.5, 0);
  G.pt(M[0], M[1], M[2], [0.012, 0.016, 0.016], 1700, 4, 0.5, 0);
  yield;
  for (let i = 0; i < 8200; i++) G.pt((r() - 0.5) * 8200, 60 + Math.pow(r(), 0.85) * 2700, -3900 + r() * 300, mul(mix3([1, 0.94, 0.86], [0.78, 0.88, 1.2], r()), 0.14 + 1.4 * Math.pow(r(), 9)), 2.4 + r() * 3, 6, r(), 0);
}

export default (): Scene => {
  const cam = { yaw: 0.04, pitch: 0.235, d: 640, tx: 80, ty: 26, tz: -96, fov: 43 };
  let found = 0, last = 0;
  return {
    cap: 440000, still: 8, cam, glsl, build,
    state(v, a, set) {
      const t = v.t;
      found += ((set.found ?? 0) - found) * (v.moving ? 1 - 0.95 ** Math.max(0, (t - last) * 60) : 1);
      last = t; a[0] = found; a[1] = set.over ?? 0;
      const n = found * 0.55;
      return {
        exp: 1.14, ap: 1.7, focus: 430 - n * 60, fog: [2300, 4300], bloom: 0.92,
        cam: { ...cam, tx: 80 + (LX - 90 - 80) * n, ty: 26 - 20 * n, tz: -96 + 90 * n, d: 640 - 260 * n, yaw: 0.04 + Math.sin(t * 0.06) * 0.07, pitch: 0.235 + Math.sin(t * 0.05) * 0.016 },
        glow: [[0.77, 0.16, 1.6, 2.2, [0.034, 0.044, 0.044]], [0.5, 0.44, 2.6, 5, [0.014, 0.04, 0.034]], [0.5, 1.0, 1.4, 2.6, [0.006, 0.026, 0.014]]],
        bg: [0.0066, 0.0118, 0.016],
      };
    },
    places: { lucky: head },
  };
};
