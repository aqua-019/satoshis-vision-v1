/**
 * Terms: a safe that stands open, and there is nothing in it. A moth lives there.
 * Ported line by line from docs/v7-mockups/pages/src/about/30-safe.js. There the door opens when the
 * page is entered. Here a stage begins on its still, and in that one it stands open already.
 */
import { mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

/* kind 0: the wall and the room · 1: the door on its hinge, aux 1 its wheel · 2: dust in the light · 3: the moth */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.82+.28*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<.5){ c*=.80+.25*tw; }
  else if(kind<1.5){ float a=u_a[0]; vec3 h=vec3(-172.,0.,8.); if(aux>.5){ float w=u_a[1]; vec2 v=p.xy; p.xy=vec2(v.x*cos(w)-v.y*sin(w),v.x*sin(w)+v.y*cos(w)); } vec3 v=p-h; v=vec3(v.x*cos(a)-v.z*sin(a),v.y,v.x*sin(a)+v.z*cos(a)); p=h+v; vec3 nn=vec3(q.x*cos(a)-q.z*sin(a),q.y,q.x*sin(a)+q.z*cos(a)); float l=.34+.90*max(0.,dot(nn,normalize(vec3(.62,.35,.70))))+1.15*pow(max(0.,dot(nn,normalize(vec3(.96,0.,-.28)))),2.); c*=l*(.86+.2*tw); }
  else if(kind<2.5){ float f=fract(u_t*.018+seed); p.x+=sin(u_t*.27+seed*40.)*13.; p.y+=(f-.5)*60.; c*=tw*(.4+.8*sin(f*3.14159)); }
  else if(kind<3.5){ float T=u_t*.55; vec3 C=vec3(60.+sin(T*1.3)*92.+sin(T*2.9)*20.,34.+sin(T*1.9+1.)*46.,70.+cos(T)*96.); float fl=sin(u_t*17.)*.95*u_mo+.15; vec3 v=p; if(q.x!=0.){ float s=sign(q.x); v=vec3(p.x*cos(fl),p.y+abs(p.x)*sin(fl)*.95,p.z); } float hd=cos(T*1.3)*1.; v=vec3(v.x*cos(hd)-v.z*sin(hd),v.y,v.x*sin(hd)+v.z*cos(hd)); p=C+v*1.25; c*=.9+.3*tw; }
  else { c*=.5+.6*tw; }
}`;

/** `n` times, with a pause after every 2,048 so that the page can answer in between. */
function* times(n: number, f: (i: number) => void) {
  for (let i = 0; i < n; i++) { f(i); if ((i & 2047) === 2047) yield; }
  yield;
}

function* build(G: Geo) {
  const r = rng(1914), R = 150, D = 430, warm: V3 = [1.35, 0.92, 0.52], steel: V3 = [0.62, 0.66, 0.74], cold: V3 = [0.34, 0.38, 0.48];
  // the wall around the opening
  const wl = (x: number, y: number, g: number, sz: number) => {
    const d = Math.hypot(x, y);
    if (d < R + 22) return;
    const L = Math.exp(-(d - R) / 150);
    G.pt(x, y, (r() - 0.5) * 2.4, mul(mix3(cold, [1.05, 0.72, 0.42], Math.min(1, L * 0.9)), g * (0.55 + 0.6 * r()) * (1 + 1.7 * L)), sz, 0, r(), 0);
  };
  yield* times(9000, () => wl((r() * 2 - 1) * 1050 - 20, (r() * 2 - 1) * 430, 0.045, 2));
  for (let row = -7; row <= 7; row++) {
    const y = row * 62;
    yield* times(1300, () => wl((r() * 2 - 1) * 1050 - 20, y + (r() - 0.5) * 2.6, 0.3, 1.45));
    for (let c = -9; c <= 9; c++) {
      const x = c * 124 + (row & 1 ? 62 : 0);
      for (let i = 0; i < 62; i++) wl(x + (r() - 0.5) * 2.6, y + r() * 62, 0.27, 1.45);
    }
  }
  yield* times(11000, () => {
    const a = r() * 6.283, q = R + Math.pow(r(), 1.1) * 30, st = Math.sin(a * 36) > 0.86;
    G.pt(Math.cos(a) * q, Math.sin(a) * q, 4 + (1 - (q - R) / 30) * -9, mul(mix3(steel, warm, 0.55), (0.26 + 0.34 * r()) * (st ? 1.6 : 1) * (1.5 - (q - R) / 40)), 1.55, 0, r(), 0);
  });
  // the room behind it: a round tunnel with ribs, shelves, and nothing on them
  yield* times(34000, () => {
    const a = r() * 6.283, z = -r() * D, rib = -z % 70 < 5, f = 1 + (z / D) * 0.05;
    G.pt(Math.cos(a) * R * f, Math.sin(a) * R * f, z, mul(warm, (rib ? 0.62 : 0.05) * (0.6 + 0.6 * r()) * (0.55 + 0.9 * Math.pow(-z / D, 1.2))), 1.5, 0, r(), 0);
  });
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) {
    const y = -74 + k * 47, w = Math.sqrt(R * R - y * y);
    yield* times(1900, () => {
      const z = -20 - r() * (D - 40), e = r() < 0.4, x = sd * (w - (e ? 44 : r() * 44));
      G.pt(x, y, z, mul(warm, (e ? 0.72 : 0.16) * (0.6 + 0.6 * r()) * (0.65 + 0.7 * (-z / D))), 1.5, 0, r(), 0);
    });
    for (let j = 0; j < 6; j++) for (let i = 0; i < 70; i++) G.pt(sd * (w - 44), y - r() * 9, -40 - j * 68, mul(warm, 0.34), 1.3, 0, r(), 0);
  }
  yield* times(9000, () => {
    const a = r() * 6.283, q = R * 0.95 * Math.sqrt(r());
    G.pt(Math.cos(a) * q, Math.sin(a) * q, -D, mul([1.7, 1.22, 0.72], 0.17 + 0.22 * r()), 2, 0, r(), 0);
  });
  G.pt(0, 0, -D + 4, [0.15, 0.098, 0.052], 360, 0, 0.5, 0);
  G.pt(0, -20, -150, [0.05, 0.032, 0.016], 520, 0, 0.5, 0);
  G.pt(10, -10, 30, [0.03, 0.019, 0.01], 640, 0, 0.5, 0);
  yield* times(9000, () => {
    const z = -r() * D, x = (r() * 2 - 1) * 118;
    G.pt(x, -Math.sqrt(Math.max(0, R * R * 0.985 - x * x)), z, mul([1.6, 1.1, 0.62], 0.12 + 0.2 * r()), 1.5, 0, r(), 0);
  });
  // the light that falls out on the floor
  yield* times(15000, () => {
    const z = 10 + Math.pow(r(), 1.15) * 560, w = r() * 2 - 1, x = w * (130 + z * 0.62) + z * 0.1;
    G.pt(x, -186, z, mul([1.5, 0.98, 0.52], (0.05 + 0.5 * r()) * Math.exp(-z / 250) * (1 - Math.pow(Math.abs(w), 3))), 1.6, 0, r(), 0);
  });
  yield* times(16000, () => {
    const z = 6 + r() * 900, x = (r() * 2 - 1) * 1000 + 40;
    G.pt(x, -187, z, mul(cold, 0.05 + 0.09 * r()), 1.5, 0, r(), 0);
  });
  // the door: a thick disc, steps on its edge, bolts, a wheel with five spokes
  const T = 54, H = (x: number, y: number, z: number, nx: number, ny: number, nz: number, g: number, w = 0) => { G.pt(x, y, z, mul(steel, g * (0.62 + 0.55 * r())), 1.5, 1, r(), w, nx, ny, nz); };
  yield* times(21000, () => {
    const a = r() * 6.283, q = Math.sqrt(r()) * (R + 6), ring = [52, 96, 132, R + 3].some((k) => Math.abs(q - k) < 1.9);
    H(Math.cos(a) * q, Math.sin(a) * q, 8 + T / 2, 0, 0, 1, ring ? 0.95 : 0.24);
  });
  yield* times(15000, () => {
    const a = r() * 6.283, q = Math.sqrt(r()) * (R - 10), ring = [40, 88, R - 12].some((k) => Math.abs(q - k) < 1.8);
    H(Math.cos(a) * q, Math.sin(a) * q, 8 - T / 2, 0, 0, -1, ring ? 1 : 0.26);
  });
  yield* times(15000, () => {
    const a = r() * 6.283, f = r(), st = Math.floor(f * 4), q = R + 6 - st * 4.4, z = 8 + T / 2 - f * T, e = (f * 4) % 1 < 0.12;
    H(Math.cos(a) * q, Math.sin(a) * q, z, Math.cos(a), Math.sin(a), 0, e ? 1.05 : 0.34);
  });
  for (let b = 0; b < 20; b++) {
    const a = (b / 20) * 6.283 + 0.08, ux = Math.cos(a), uy = Math.sin(a), rr = 6.6;
    yield* times(330, () => {
      const u = r(), t = r() * 6.283, q = R - 16 + u * 30;
      H(ux * q - uy * Math.cos(t) * rr, uy * q + ux * Math.cos(t) * rr, 8 - T / 2 - 9 + Math.sin(t) * rr, -uy * Math.cos(t), ux * Math.cos(t), Math.sin(t), u > 0.94 ? 1.3 : 0.62);
    });
  }
  const wz = 8 + T / 2 + 26;
  yield* times(4200, () => {
    const a = r() * 6.283, b = r() * 6.283, q = 60 + Math.cos(b) * 4.6;
    H(Math.cos(a) * q, Math.sin(a) * q, wz + Math.sin(b) * 4.6, Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b), 0.92, 1);
  });
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * 6.283, ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < 620; i++) {
      const q = 8 + r() * 52, t = r() * 6.283;
      H(ca * q - sa * Math.cos(t) * 3.4, sa * q + ca * Math.cos(t) * 3.4, wz + Math.sin(t) * 3.4, -sa * Math.cos(t), ca * Math.cos(t), Math.sin(t), 0.86, 1);
    }
    for (let i = 0; i < 190; i++) {
      const h = r() * 2 - 1, t = r() * 6.283, q = Math.sqrt(1 - h * h);
      H(ca * 68 + Math.cos(t) * q * 7, sa * 68 + Math.sin(t) * q * 7, wz + h * 7, Math.cos(t) * q, Math.sin(t) * q, h, 1, 1);
    }
  }
  for (let i = 0; i < 1500; i++) {
    const a = r() * 6.283, q = 11 * Math.sqrt(r());
    H(Math.cos(a) * q, Math.sin(a) * q, wz + (r() < 0.6 ? 5 : -r() * 28), 0, 0, 1, 0.9, 1);
  }
  for (const y of [-74, 74]) for (let i = 0; i < 900; i++) {
    const a = r() * 6.283, h = (r() - 0.5) * 56;
    G.pt(-172 + Math.cos(a) * 13, y + h, 8 + Math.sin(a) * 13, mul(steel, 0.34 + 0.4 * r()), 1.5, 0, r(), 0);
  }
  // dust, and a moth
  for (let i = 0; i < 1500; i++) {
    const z = -380 + r() * 820, q = Math.sqrt(r()) * (z < 0 ? 130 : 130 + z * 0.45), a = r() * 6.283;
    G.pt(Math.cos(a) * q, Math.sin(a) * q * 0.9, z, mul([1.5, 1.08, 0.66], 0.1 + 0.4 * Math.pow(r(), 4)), 1.4 + r() * 1.3, 2, r(), 0);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 520; i++) {
    const u = Math.sqrt(r()), v = r() * 2 - 1, x = u * (v > 0 ? 17 : 13), z = v * (3 + u * 10) - (v < 0 ? 1 : 3) * u * 2;
    G.pt(s * (1 + x), 0, z, mul([1.35, 1.12, 0.84], (u > 0.9 || Math.abs(v) > 0.9 ? 0.95 : 0.42) * (0.7 + 0.5 * r()) + (Math.hypot(u - 0.6, v - 0.3) < 0.13 ? 0.5 : 0)), 1.45, 3, r(), 0, s, 0, 0);
  }
  for (let i = 0; i < 150; i++) {
    const f = r() * 2 - 1, a = r() * 6.283, w = 2.1 * (1 - f * f * 0.7);
    G.pt(Math.cos(a) * w, Math.sin(a) * w, f * 9, [0.95, 0.78, 0.58], 1.5, 3, r(), 0);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) {
    const f = i / 40;
    G.pt(s * f * 6, f * 2, 9 + f * 7, [1.1, 0.92, 0.7], 1.2, 3, r(), 0);
  }
}

export default (): Scene => ({
  cap: 300000,
  still: 8,
  cam: { yaw: -0.3, pitch: 0.07, d: 960, tx: -76, ty: 2, tz: -40, fov: 40 },
  glsl,
  build,
  state({ t }, a) {
    a[0] = -(1.95 + Math.sin(t * 0.23) * 0.07);
    a[1] = -4.4 + Math.sin(t * 0.19) * 0.5;
    return {
      exp: 1.12, ap: 2.4, focus: 930, fog: [2200, 4200], bloom: 1.06,
      cam: { ...this.cam, yaw: -0.3 + Math.sin(t * 0.07) * 0.09, pitch: 0.07 + Math.sin(t * 0.05) * 0.016 },
      glow: [[0.6, 0.48, 1.8, 1.6, [0.07, 0.044, 0.022]], [0.6, 0.95, 1.2, 3.4, [0.05, 0.03, 0.015]]],
      bg: [0.0085, 0.0085, 0.01],
    };
  },
});
