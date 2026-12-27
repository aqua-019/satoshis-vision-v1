/**
 * Journey: a path at night with ten standing stones. You carry the lantern, and each stone lights up
 * as you reach it. Ported line by line from docs/v7-mockups/pages/src/learn/10-journey.js.
 */
import { Camera } from "@/stage/camera";
import { clamp, glyph, mix3, mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

const JN = noise3(77);
/** Where the stones stand along the way, the way itself, and the ground. */
export const JZ = (i: number): number => -i * 470 - 330;
const PX = (z: number) => Math.sin(z * 0.0027 + 0.6) * 150 + Math.sin(z * 0.0061) * 52;
const JH = (x: number, z: number) => {
  const d = Math.abs(x - PX(z)), w = sm(34, 420, d);
  return JN(x * 0.0032 + 9, z * 0.0032, 2) * 150 * w + JN(x * 0.012, z * 0.012, 5) * 26 * w - 34 * (1 - w) + Math.max(0, d - 420) * 0.16;
};

/** Where you are at a part of the way. The first and the last bit are for the title and the gate; at each stone you stop for a moment. */
export function zAt(P: number): number {
  const a = 0.055, b = 0.965;
  if (P <= a) return 300 - (P / a) * 60;
  const u = clamp((P - a) / (b - a)) * 10.4, i = Math.min(10, Math.floor(u)), e = sm(0, 0.62, u - i);
  const z0 = i ? JZ(i - 1) + 74 : 240, z1 = i < 10 ? JZ(i) + 74 : JZ(10) + 60;
  return z0 + (z1 - z0) * e;
}

/* kind 0: hills and grass · 1: the path, lit where you have been · 2 and 3: standing stones and what is
   cut into them · 4: you, and the lantern · 5: glow-worms · 6: the sky · 7: the gate at the end */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo; vec3 L=vec3(u_a[0],u_a[1],u_a[2]); float d=length(p-L); float lamp=exp(-d/118.)*2.4+exp(-d/420.)*.42;
  float far=1.-smoothstep(1500.,3100.,length(p-u_eye));
  if(kind<.5){ float w=sin(u_t*.9+p.x*.02+p.z*.015)*q.x; p.x+=w*3.; c=c*(.55+.45*tw)*.62+vec3(1.45,.80,.36)*lamp*dot(c,vec3(.75))*1.25; c*=far; }
  else if(kind<1.5){ float s=smoothstep(L.z-26.,L.z+10.,p.z); c*=mix(.16,1.,s)*(.7+.45*tw)*(1.+2.2*exp(-d/70.))*far; size*=1.+.5*exp(-d/60.); }
  else if(kind<3.5){ float lit=u_a[4+int(aux+.5)]; if(kind<2.5){ c=c*(.42+.30*tw)+vec3(1.45,.80,.36)*lamp*dot(c,vec3(.8))*.40+vec3(1.3,.72,.34)*lit*.055*tw; } else c*=(.02+lit*(1.05+.35*tw)); c*=far; }
  else if(kind<4.5){ p+=L; p.y+=sin(u_t*4.2)*.8; c*=.85+.3*sin(u_t*7.+seed*8.); }
  else if(kind<5.5){ float f=fract(u_t*(.05+.06*fract(seed*3.))+seed*9.); p+=vec3(sin(u_t*.7+seed*50.)*26.,f*46.,cos(u_t*.6+seed*31.)*26.); c*=pow(max(0.,sin(u_t*1.7+seed*70.)),3.)*far*(1.-f*.6); }
  else if(kind<6.5){ c*=.5+.7*tw; }
  else { float g=u_a[3]; p.y+=sin(u_t*.3+seed*9.)*3.; c*=(.05+1.35*g*g)*(.8+.25*tw); }
}`;

const TAU = 6.283;

export default (): Scene => {
  let gate: V3 = [0, 0, 0], P = -1, before = 0;
  const cam = Camera({ yaw: 0, pitch: 0.13, d: 430, tx: 0, ty: 40, tz: 0, fov: 44 });

  function* build(G: Geo): Generator<undefined, void> {
    const r = rng(2008);
    for (let i = 0; i < 150000; i++) {
      if (!(i % 4000)) yield;
      const z = 620 - Math.pow(r(), 0.92) * 6400, b = r() < 0.55 ? 120 + r() * 220 : 1100, x = PX(z) + (r() * 2 - 1) * b, y = JH(x, z), g = r() < 0.42, h = g ? r() * 9 : 0;
      if (Math.abs(x - PX(z)) < 30 && g) continue;
      G.pt(x, y + h, z, mul(mix3([0.20, 0.36, 0.42], [0.36, 0.40, 0.30], JN(x * 0.006, z * 0.006, 8)), (g ? 0.26 : 0.20) + 0.24 * r()), g ? 1.3 : 1.5, 0, r(), 0, g ? h / 9 : 0, 0, 0);
    }
    for (let i = 0; i < 30000; i++) {
      if (!(i % 4000)) yield;
      const z = 430 - r() * 5900, w = (r() + r() - 1) * 24, x = PX(z) + w;
      G.pt(x, JH(x, z) + 1.5, z, mul([1.45, 0.86, 0.42], (0.16 + 0.40 * r()) * (1 - Math.abs(w) / 30)), 1.7, 1, r(), 0);
    }
    /* ten stones, a number cut into each */
    for (let k = 0; k < 10; k++) {
      yield;
      const z = JZ(k), sd = k % 2 ? 1 : -1, x = PX(z) + sd * 74, y0 = JH(x, z) - 6, H = 112 + r() * 22, W = 27 + r() * 5, D = 11, ln = (r() - 0.5) * 0.10;
      const X = (v: number) => 1 - 0.16 * Math.pow(v, 2.2) - (v > 0.86 ? (v - 0.86) * 1.7 : 0);
      for (let i = 0; i < 6800; i++) {
        const v = r(), f = r(), w = W * X(v);
        let px, pz;
        if (f < 0.42) { px = (r() * 2 - 1) * w; pz = D; } else if (f < 0.58) { px = (r() * 2 - 1) * w; pz = -D; } else { px = (r() < 0.5 ? -1 : 1) * w; pz = (r() * 2 - 1) * D; }
        const n = JN(px * 0.09, v * H * 0.09, pz * 0.09 + k);
        G.pt(x + px + ln * v * H + (n - 0.5) * 3, y0 + v * H, z + pz + (n - 0.5) * 3, mul([0.66, 0.66, 0.70], 0.16 + 0.46 * n * n + (f < 0.42 ? 0.05 : 0)), 1.4, 2, r(), k);
      }
      const s = String(k + 1);
      [...s].forEach((ch, ci) => {
        for (const [gx, gy] of glyph(ch, 34)) for (let j = 0; j < 3; j++)
          G.pt(x + gx * 66 + (s.length > 1 ? (ci - 0.5) * 28 : 0) + ln * H * 0.6 + (r() - 0.5), y0 + H * 0.60 + gy * 66 + (r() - 0.5), z + D + 2, mul([2.1, 1.42, 0.72], 0.62), 1.75, 3, r(), k);
      });
      G.pt(x + ln * H * 0.6, y0 + H * 0.6, z + D + 4, [0.10, 0.05, 0.018], 70, 3, r(), k);
    }
    /* you, and the lantern */
    for (let i = 0; i < 1500; i++) {
      const t = r(), w = (t < 0.50 ? 6.4 - 1.6 * t : t < 0.78 ? 7.4 - 3 * (t - 0.5) : t < 0.84 ? 2.2 : 3.9 * Math.sqrt(Math.max(0.05, 1 - Math.pow((t - 0.92) / 0.08, 2)))) * Math.sqrt(r()), a = r() * TAU;
      G.pt(-13 + Math.cos(a) * w, -21 + t * 44, 2 + Math.sin(a) * w * 0.7, mul([0.95, 0.74, 0.56], 0.22 + 0.26 * r()), 1.35, 4, r(), 0);
    }
    for (let i = 0; i < 240; i++) {
      const h = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - h * h), R = 3.1 * Math.cbrt(r());
      G.pt(Math.cos(a) * q * R, h * R * 1.3, Math.sin(a) * q * R, [2.0, 1.25, 0.55], 1.7, 4, r(), 0);
    }
    G.pt(0, 0, 0, [2.6, 1.5, 0.62], 14, 4, 0.5, 0);
    G.pt(0, 0, 0, [0.32, 0.17, 0.06], 120, 4, 0.5, 0);
    for (let i = 0; i < 900; i++) {
      const z = 400 - r() * 5600, x = PX(z) + (r() * 2 - 1) * 330;
      G.pt(x, JH(x, z) + 6, z, [1.1, 1.35, 0.45], 2.6, 5, r(), 0);
    }
    yield;
    /* the gate: two stones, a lintel, and the morning behind it */
    const z = JZ(10) - 120, x = PX(z), y = JH(x, z) - 6;
    for (let i = 0; i < 15000; i++) {
      const f = r(), pz = (r() * 2 - 1) * 20;
      let px, py;
      if (f < 0.36) { px = -86 + (r() * 2 - 1) * 22; py = r() * 196; } else if (f < 0.72) { px = 86 + (r() * 2 - 1) * 22; py = r() * 196; } else { px = (r() * 2 - 1) * 128; py = 196 + r() * 36; }
      const n = JN(px * 0.06, py * 0.06, pz * 0.06);
      G.pt(x + px + (n - 0.5) * 5, y + py, z + pz, mul([0.72, 0.62, 0.58], 0.14 + 0.5 * n * n), 1.5, 2, r(), 9);
    }
    gate = [x, y, z];
    for (let i = 0; i < 190; i++) {
      const a = -0.35 + r() * 3.84, R = Math.pow(r(), 0.8) * 980;
      G.pt(x + Math.cos(a) * R * 1.5, y - 40 + Math.max(-60, Math.sin(a) * R * 0.55), z - 460 - r() * 60, mul(mix3([1.6, 0.78, 0.34], [0.62, 0.24, 0.46], R / 900), 0.030 * Math.pow(1 - R / 1000, 1.4) + 0.002), 210 + r() * 150, 7, r(), 0);
    }
    for (let i = 0; i < 5200; i++) {
      const a = r() * 3.1416, R = 60 * Math.sqrt(r());
      G.pt(x + Math.cos(a) * R, y + Math.sin(a) * R + 6, z - 430, mul([2.2, 1.45, 0.72], 0.34 + 0.3 * r()), 2.6, 7, r(), 0);
    }
    G.pt(x, y + 34, z - 430, [0.62, 0.34, 0.14], 330, 7, 0.5, 0);
    yield;
    for (let i = 0; i < 9000; i++) {
      const u = Math.pow(r(), 1.25), w = r() * 2 - 1, zz = z + 14 + u * 520, xx = x + w * (60 + u * 150);
      G.pt(xx, JH(xx, zz) + 2, zz, mul([1.9, 1.12, 0.52], (0.10 + 0.42 * r()) * (1 - u) * (1 - Math.abs(w) * 0.55)), 1.8, 7, r(), 0);
    }
    for (let k = 0; k < 17; k++) {
      const an = (k / 16) * 3.1416, l = 300 + r() * 420;
      for (let i = 0; i < 150; i++) {
        const f = Math.pow(r(), 0.8);
        G.pt(x + Math.cos(an) * (70 + l * f) * 1.12, y + 22 + Math.sin(an) * (70 + l * f) * 0.8, z - 440, mul([1.7, 0.92, 0.44], 0.13 * Math.pow(1 - f, 1.5)), 2.4 + f * 5, 7, r(), 0);
      }
    }
    for (let i = 0; i < 2600; i++) G.pt(x + (r() * 2 - 1) * 62, y + r() * 190, z - 6, mul([1.9, 1.2, 0.62], 0.05 + 0.10 * r()), 2.0, 7, r(), 0);
    for (let i = 0; i < 7000; i++) G.pt((r() - 0.5) * 7000, 240 + Math.pow(r(), 0.85) * 2600, -6900 + r() * 400, mul(mix3([1, 0.92, 0.84], [0.76, 0.86, 1.2], r()), 0.16 + 1.5 * Math.pow(r(), 9)), 2.2 + r() * 3, 6, r(), 0);
  }

  return {
    cap: 420000,
    still: 7,
    cam,
    glsl,
    build,
    state(v, a) {
      // the mockup goes a tenth of the way in each picture; that is this much at any rate of pictures
      P = P < 0 || !v.moving ? v.scroll : P + (v.scroll - P) * (1 - Math.pow(0.9, (v.t - before) * 60));
      before = v.t;
      const t = v.t, z = zAt(P), x = PX(z) + 4, y = JH(x, z) + 24;
      a[0] = x; a[1] = y + 2; a[2] = z;
      for (let i = 0; i < 10; i++) a[4 + i] = sm(JZ(i) + 230, JZ(i) + 84, z);
      const en = (a[3] = sm(JZ(9), JZ(10) + 60, z)), o = sm(0.05, 0, P), dx = PX(z - 320) - PX(z + 60);
      const yaw = clamp(-dx / 420, -0.45, 0.45) * 0.75 * (1 - en), [X, Y, Z] = gate, s = v.project([X, Y + 44, Z - 430]);
      const gx = s ? s[0] / v.w : 0.5, gy = s ? s[1] / v.h : 0.45;
      return {
        exp: 1.14, ap: 3, focus: 470, fog: [1700, 3600], bloom: 1.10,
        cam: {
          ...cam,
          tx: (x - 78 * (1 - o * 0.35) + dx * 0.20) * (1 - en) + (X - 70) * en, ty: y + 34 + 34 * o + 38 * en, tz: z - 120 - 110 * o - 90 * en,
          d: 430 + 230 * o + 150 * en, yaw: -yaw + Math.sin(t * 0.08) * 0.02, pitch: 0.13 + 0.03 * o,
        },
        glow: [
          [0.56, 0.62, 2.6, 2.6, [0.034, 0.022, 0.014]], [0.5, 0.05, 1, 2, [0.010, 0.016, 0.034]],
          [gx, gy, 1.25, 1.9, [0.34 * en * en, 0.165 * en * en, 0.070 * en * en]], [gx, gy + 0.03, 0.40, 4.6, [0.16 * en, 0.050 * en, 0.066 * en]],
        ],
        bg: [0.0090, 0.0120, 0.0205],
      };
    },
  };
};
