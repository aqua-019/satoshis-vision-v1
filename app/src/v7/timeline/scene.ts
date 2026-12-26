/**
 * Timeline: a river from 2008 to now. Bitcoin is one current, Monero joins it from the side. Each
 * lantern on it is an event. Ported line by line from docs/v7-mockups/pages/src/learn/21-timeline.js.
 */
import { Camera } from "@/stage/camera";
import { clamp, hexl, mix3, mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

export interface River {
  /** Down the river: how far, of which kind and in which colour. */
  readonly lanterns: readonly { readonly z: number; readonly kind: "bitcoin" | "monero" | "rules" | "both"; readonly hue: string }[];
  /** Between which years of the river Monero's current comes in from the side. */
  readonly joins: readonly [number, number];
  /** The lantern at which the picture opens. */
  readonly start: number;
}

const RX = (z: number) => Math.sin(z * 0.0017 + 0.4) * 200 + Math.sin(z * 0.0043) * 62;

/* kind 0: the land · 1 and 2: the two currents · 3: lanterns, and the rocks and bridges that some stand
   on · 5: spray at the rocks · 6: the sky */
const glsl = `
float rx(float z){return sin(z*.0017+.4)*200.+sin(z*.0043)*62.;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo; float hz=u_a[0]; float far=1.-smoothstep(2100.,3900.,length(p-u_eye));
  if(kind<.5){ c*=(.70+.4*tw)*far; }
  else if(kind<2.5){ float v=q.y*(26.+26.*fract(seed*5.1)); float z=mod(p.z-u_t*v+7600.,7600.)-7400.; float t=2008.6-z/330.; float w=q.x; float X=rx(z);
     if(kind<1.5) X+=-46.+w; else { float k=clamp((t-u_a[1])/(u_a[2]-u_a[1]),0.,1.); k=k*k*(3.-2.*k); X+=46.+474.*pow(max(0.,1.-k),1.5)+w; if(t<u_a[1]-.05)c*=0.; }
     p=vec3(X+sin(z*.03+u_t*1.1+seed*7.)*3.,sin(z*.021+u_t*1.3+seed*4.)*2.2+sin(X*.06-u_t*1.7)*1.4,z); float gl=pow(max(0.,sin(z*.046+X*.03-u_t*1.9+seed*2.)),9.); float past=smoothstep(hz-30.,hz+30.,z); c*=(.46+.4*tw+1.3*gl)*mix(.42,1.,past)*(1.-smoothstep(2100.,3900.,length(p-u_eye))); }
  else if(kind<4.5){ float past=smoothstep(hz-24.,hz+8.,p.z); float cur=gs(p.z-hz,26.)*q.z; p.y+=sin(u_t*1.4+aux*2.1)*2.4; p.x+=sin(u_t*.7+aux*1.3)*1.6; c*=mix(.16,1.,past)*(.8+.3*sin(u_t*(2.1+fract(aux*.37))+aux))*(1.+.55*cur)*far; size*=1.+.35*cur; }
  else if(kind<5.5){ float f=fract(u_t*.3+seed); p.y+=f*16.; p.x+=(fract(seed*7.)-.5)*f*36.; c*=(1.-f)*tw*far; }
  else { c*=.5+.7*tw; }
}`;

const TAU = 6.283;

export default (): Scene<River> => {
  /** How far down the river the picture is. */
  let eye: number | null = null, before = 0;
  const cam = Camera({ yaw: 0, pitch: 0.4, d: 700, tx: 0, ty: 0, tz: 0, fov: 42 });
  const places: Record<string, () => V3 | null> = { eye: () => (eye === null ? null : [0, 0, eye]) };

  function* build(G: Geo, { lanterns, joins: [W0, W1] }: River): Generator<undefined, void> {
    const r = rng(50), nz = noise3(14);
    /** How far to the side Monero's current is in a year of the river. */
    const off = (t: number) => (t < W0 ? 520 : 46 + 474 * Math.pow(Math.max(0, 1 - sm(W0, W1, t)), 1.5));
    for (let i = 0; i < 120000; i++) {
      if (!(i % 4000)) yield;
      const z = 520 - r() * 8000, sd = r() < 0.5 ? -1 : 1, t = 2008.6 - z / 330, m = off(t), w0 = sd < 0 ? 96 : (t < W0 - 0.1 ? 64 : 100), d = Math.pow(r(), 1.35) * 1250, x = RX(z) + sd * (w0 + d);
      if (sd > 0 && t > W0 - 0.2 && t < W1 + 0.1 && Math.abs(x - RX(z) - m) < 62) continue;
      const h = sm(0, 300, d) * (nz(x * 0.0034 + 3, z * 0.0034, 1) * 250 + nz(x * 0.011, z * 0.011, 4) * 42) - 6 + d * 0.05;
      G.pt(x, h, z, mul(mix3([0.18, 0.30, 0.40], [0.34, 0.38, 0.32], nz(x * 0.005, z * 0.005, 7)), (0.30 + 0.46 * r()) * (d < 18 ? 1.7 : 1)), 1.5, 0, r(), 0);
    }
    for (let i = 0; i < 62000; i++) {
      if (!(i % 6000)) yield;
      G.pt(0, 0, 200 - r() * 7600, mul(mix3([1.5, 0.72, 0.26], [1.6, 1.0, 0.5], r()), 0.30 + 0.36 * r()), 1.55 + 0.5 * r(), 1, r(), 0, (r() + r() - 1) * 44, 1, 0);
    }
    for (let i = 0; i < 62000; i++) {
      if (!(i % 6000)) yield;
      G.pt(0, 0, 200 - r() * 7600, mul(mix3([0.92, 0.76, 1.45], [1.25, 1.15, 1.5], r()), 0.30 + 0.36 * r()), 1.55 + 0.5 * r(), 2, r(), 0, (r() + r() - 1) * 44, 1.15, 0);
    }
    yield;
    lanterns.forEach(({ z, kind, hue }, i) => {
      const w = 2008.6 - z / 330, x = RX(z) + (kind === "bitcoin" ? -46 : kind === "monero" ? off(w) : kind === "rules" ? -112 : 0), c = hexl(hue, 1.5);
      if (kind === "rules") {
        for (let k = 0; k < 620; k++) {
          const h = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - h * h), n = nz(Math.cos(a) * 2 + i, h * 2, Math.sin(a) * 2);
          G.pt(x + Math.cos(a) * q * (17 + 14 * n), h * (13 + 12 * n) + 2, z + Math.sin(a) * q * (15 + 12 * n), mul([0.80, 0.46, 0.48], 0.20 + 0.36 * n), 1.4, 3, r(), i);
        }
        for (let k = 0; k < 60; k++) G.pt(x + (r() - 0.5) * 30, 2, z + (r() - 0.5) * 22, [0.9, 0.95, 1.1], 1.6, 5, r(), i);
      }
      if (kind === "both") for (let k = 0; k < 420; k++) {
        const f = r();
        G.pt(RX(z) - 46 + (off(w) + 46) * f * (w < W0 ? 0.18 : 1), 4 + Math.sin(f * 3.1416) * 26, z + (r() - 0.5) * 3, mul(c, 0.45), 1.5, 3, r(), i);
      }
      const y = kind === "rules" ? 30 : kind === "both" ? 34 : 10;
      for (let k = 0; k < 230; k++) {
        const h = r(), a = r() * TAU, R = (7 + 2.6 * Math.sin(h * 3.1416)) * (r() < 0.75 ? 1 : Math.sqrt(r()));
        G.pt(x + Math.cos(a) * R, y + h * 19, z + Math.sin(a) * R, mul(c, 0.40 + 0.5 * r()), 1.6, 3, r(), i, 0, 0, 1);
      }
      G.pt(x, y + 10, z, mul(c, 1.5), 13, 3, r(), i, 0, 0, 1);
      G.pt(x, y + 10, z + 2, mul(c, 0.14), 92, 3, r(), i, 0, 0, 1);
      places["e" + i] = () => [x, y + 22, z];
    });
    for (let i = 0; i < 6500; i++) G.pt((r() - 0.5) * 9000, 300 + Math.pow(r(), 0.85) * 3000, -9000 + r() * 400, mul(mix3([1, 0.93, 0.86], [0.76, 0.87, 1.2], r()), 0.16 + 1.5 * Math.pow(r(), 9)), 2.4 + r() * 3, 6, r(), 0);
  }

  return {
    cap: 460000,
    still: 7,
    cam,
    glsl,
    places,
    build,
    state(v, a, set, { lanterns, joins, start }) {
      // it opens at the lantern of the still. From there the mockup goes six hundredths of the way in each picture
      const to = lanterns[set.i ?? start].z;
      if (eye === null) [eye, before] = [lanterns[start].z, v.t];
      const z = eye = v.moving ? eye + (to - eye) * (1 - Math.pow(0.94, (v.t - before) * 60)) : to;
      before = v.t;
      a[0] = z; a[1] = joins[0]; a[2] = joins[1];
      const dx = RX(z - 420) - RX(z + 140);
      return {
        exp: 1.12, ap: 3, focus: 720, fog: [2200, 4300], bloom: 1.08,
        cam: { ...cam, tx: RX(z - 140) - 130, ty: 20, tz: z - 190, yaw: -clamp(dx / 560, -0.5, 0.5) * 0.55 + Math.sin(v.t * 0.07) * 0.03, pitch: 0.40 + Math.sin(v.t * 0.05) * 0.012 },
        glow: [[0.55, 0.62, 2.2, 2.4, [0.020, 0.028, 0.040]], [0.5, 0.05, 1, 2, [0.010, 0.018, 0.036]]],
        bg: [0.0085, 0.0125, 0.0205],
      };
    },
  };
};
