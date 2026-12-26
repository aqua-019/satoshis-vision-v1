/**
 * Quotes: an empty chair, a screen that is still on, and 28 letters in the dark. One is lit at a time.
 * Ported line by line from docs/v7-mockups/pages/src/learn/30-quotes.js.
 */
import { Camera } from "@/stage/camera";
import { hexl, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

export interface Letters {
  /** The colour that each is written in. */
  readonly hues: readonly string[];
  /** The one that is lit when the picture opens. */
  readonly start: number;
}

/* kind 0: desk, chair, lamp and floor · 1: the screen that is still on · 2: dust in the light of the lamp ·
   3 and 4: the paper of the letters and the writing on it · 5: the dark behind */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.36*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<.5){ c*=.85+.25*tw; }
  else if(kind<1.5){ c*=.75+.35*sin(u_t*1.3+p.y*.5)*sin(u_t*7.+seed*3.)*.35+.2*tw; }
  else if(kind<2.5){ float f=fract(u_t*.03+seed); p.x+=sin(u_t*.3+seed*40.)*9.; p.y-=f*24.; c*=tw*(.5+.6*sin(f*3.1416)); }
  else if(kind<4.5){ float k=q.x; float sel=gs(k-u_a[0],.45); float a=k*2.39996+u_t*.030; float R=250.+mod(k*61.8,210.); float y=-70.+mod(k*137.5,330.)+sin(u_t*.35+k*1.7)*11.; vec3 C=vec3(150.+cos(a)*R*1.25,y,-40.+sin(a)*R*.8); float ry=sin(u_t*.21+k*2.1)*.42+cos(a)*.36, rz=sin(u_t*.27+k)*.16; vec3 F=vec3(u_a[1],u_a[2],u_a[3]); float s=u_a[4]*sel; C=mix(C,F,s); ry=mix(ry,-.16,s); rz=mix(rz,-.045,s); float Z=mix(.60,1.30,s);
    vec2 l=vec2(p.x*cos(rz)-p.y*sin(rz),p.x*sin(rz)+p.y*cos(rz)); float curl=l.y*l.y*.0016+l.x*l.x*.0009; vec3 v=vec3(l.x*cos(ry)+curl*sin(ry),l.y,-l.x*sin(ry)+curl*cos(ry))*Z; p=C+v; float dim=mix(.30,1.,s); if(kind>3.5) c*=mix(.42,1.55,s)*tw; else c*=dim*(.75+.35*tw); size*=mix(1.,1.22,s); }
  else { c*=.45+.75*tw; }
}`;

const TAU = 6.283, DX = 150, DY = -196, WOOD: V3 = [0.40, 0.285, 0.20];

function* build(G: Geo, { hues }: Letters): Generator<undefined, void> {
  const r = rng(28);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, n: number, c: V3) => {
    for (let i = 0; i < n; i++) {
      const f = r() * (w * h + w * d + h * d);
      let a, b, e;
      if (f < w * h) { a = r() * 2 - 1; b = r() * 2 - 1; e = r() < 0.72 ? 1 : -1; }
      else if (f < w * h + w * d) { a = r() * 2 - 1; b = r() < 0.75 ? 1 : -1; e = r() * 2 - 1; }
      else { a = r() < 0.5 ? -1 : 1; b = r() * 2 - 1; e = r() * 2 - 1; }
      G.pt(x + a * w / 2, y + b * h / 2, z + e * d / 2, mul(c, (b === 1 ? 1 : e === 1 ? 0.55 : 0.34) * (0.55 + 0.5 * r())), 1.45, 0, r());
    }
  };
  // a desk
  box(DX, DY + 104, 0, 300, 7, 120, 9000, WOOD);
  for (const [a, b] of [[-140, -52], [140, -52], [-140, 52], [140, 52]]) box(DX + a, DY + 50, b, 9, 100, 9, 700, WOOD);
  box(DX + 92, DY + 82, 0, 96, 36, 108, 2200, mul(WOOD, 0.8));
  yield;
  // an old screen, still on
  box(DX - 46, DY + 152, -26, 106, 84, 64, 5200, [0.50, 0.50, 0.52]);
  box(DX - 46, DY + 111, -26, 52, 7, 46, 700, [0.5, 0.5, 0.52]);
  for (let i = 0; i < 5200; i++) {
    const u = r() * 2 - 1, v = r() * 2 - 1, row = Math.floor((v + 1) * 7), ln = ((row * 37) % 11) / 11 * 1.5 - 0.9, on = ((v + 1) * 7) % 1 < 0.45 && u < ln && row % 5 !== 4;
    G.pt(DX - 46 + u * 44, DY + 152 + v * 32, 8, on ? [0.26, 1.10, 0.46] : [0.012, 0.060, 0.030], on ? 1.7 : 1.5, 1, r());
  }
  G.pt(DX - 46, DY + 152, 12, [0.012, 0.060, 0.026], 210, 1, 0.5);
  yield;
  box(DX - 46, DY + 110, 38, 92, 4, 30, 1500, [0.55, 0.55, 0.56]);
  box(DX + 34, DY + 110, 40, 13, 5, 19, 260, [0.55, 0.55, 0.56]);
  for (let i = 0; i < 700; i++) { const a = r() * TAU, h = r(); G.pt(DX + 72 + Math.cos(a) * 8, DY + 108 + h * 17, 28 + Math.sin(a) * 8, mul([0.85, 0.80, 0.74], 0.3 + 0.3 * r()), 1.4, 0, r()); }
  // the empty chair, pushed back and turned a little
  const ca = 0.62, cx = DX - 10, cz = 150;
  const chair = (x: number, y: number, z: number, w: number, h: number, d: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = x + (r() - 0.5) * w, b = y + (r() - 0.5) * h, e = z + (r() - 0.5) * d;
      G.pt(cx + a * Math.cos(ca) + e * Math.sin(ca), DY + b, cz - a * Math.sin(ca) + e * Math.cos(ca), mul([0.98, 0.72, 0.50], 0.13 + 0.20 * r()), 1.45, 0, r());
    }
  };
  chair(0, 60, 0, 64, 6, 60, 3400);
  for (const [a, b] of [[-28, -26], [28, -26], [-28, 26], [28, 26]]) chair(a, 29, b, 6, 60, 6, 520);
  chair(-29, 104, 29, 6, 92, 6, 900);
  chair(29, 104, 29, 6, 92, 6, 900);
  for (const y of [82, 106, 130, 147]) chair(0, y, 29, 58, y > 140 ? 15 : 6, 5, y > 140 ? 1500 : 760);
  yield;
  // a lamp from above and its light
  for (let i = 0; i < 900; i++) { const a = r() * TAU, h = r(); G.pt(DX + 30 + Math.cos(a) * (6 + h * 30), 290 - h * 24, 30 + Math.sin(a) * (6 + h * 30), mul([0.6, 0.55, 0.5], 0.35 + 0.3 * r()), 1.5, 0, r()); }
  for (let i = 0; i < 120; i++) G.pt(DX + 30, 290 + r() * 260, 30, [0.35, 0.32, 0.30], 1.1, 0, r());
  G.pt(DX + 30, 268, 30, [2.2, 1.6, 0.95], 26, 0, 0.5);
  for (let i = 0; i < 15000; i++) {
    if (!(i % 5000)) yield;
    const h = Math.pow(r(), 0.72), a = r() * TAU, q = Math.sqrt(r()) * (20 + h * 205);
    G.pt(DX + 30 + Math.cos(a) * q, 264 - h * 454, 30 + Math.sin(a) * q * 0.86, mul([1.5, 1.08, 0.66], 0.085 * (1 - h * 0.62)), 2.1 + r() * 2, 2, r());
  }
  for (let i = 0; i < 30000; i++) {
    if (!(i % 5000)) yield;
    const a = r() * TAU, q = Math.sqrt(r()) * 980, x = DX + 30 + Math.cos(a) * q, z = 30 + Math.sin(a) * q, L = Math.exp(-Math.pow(q / 225, 2)), pl = ((x + 4000) % 46) / 46 < 0.05 ? 0.35 : 1;
    G.pt(x, DY - 1, z, mul([0.80, 0.58, 0.40], (0.045 + 0.56 * L) * (0.5 + 0.6 * r()) * pl), 1.5, 0, r());
  }
  // the letters
  for (const [k, hue] of hues.entries()) {
    if (!(k % 4)) yield;
    const ink = hexl(hue, 1.4), paper: V3 = [0.95, 0.88, 0.76];
    for (let i = 0; i < 820; i++) {
      const e = r() < 0.26, x = e && r() < 0.5 ? (r() < 0.5 ? -34 : 34) : (r() * 2 - 1) * 34, y = e && Math.abs(x) < 34 ? (r() < 0.5 ? -46 : 46) : (r() * 2 - 1) * 46;
      G.pt(x, y, 0, mul(paper, e ? 0.62 : 0.20), e ? 1.5 : 2.3, 3, r(), 0, k);
    }
    for (let l = 0; l < 8; l++) {
      const w = l === 7 ? 18 + r() * 16 : 44 + r() * 12;
      for (let i = 0; i < w * 1.7; i++) G.pt(-28 + r() * w, 34 - l * 9.6 + (r() - 0.5) * 1.6, 1, mul(ink, 0.85), 1.75, 4, r(), 1, k);
    }
    G.pt(0, 0, -2, mul([1.0, 0.80, 0.52], 0.030), 150, 4, 0.5, 1, k);
  }
  yield;
  for (let i = 0; i < 2600; i++) G.pt((r() - 0.5) * 3600, (r() - 0.35) * 2000, -1400 - r() * 600, mul([1, 0.92, 0.84], 0.08 + 0.7 * Math.pow(r(), 10)), 1.5 + r() * 2, 5, r());
}

export default (): Scene<Letters> => {
  const cam = Camera({ yaw: -0.12, pitch: 0.09, d: 1080, tx: -150, ty: 34, tz: 0, fov: 38 });
  /** Which one is lit, and how far it has come out of the dark. */
  let lit: number | null = null, out = 1, before = 0;
  return {
    cap: 260000,
    still: 8,
    cam,
    glsl,
    build,
    state(v, a, set, { start }) {
      // it opens with the letter of the still. The one before goes back first, and then the next one comes
      const to = set.i ?? start, by = (k: number) => 1 - Math.pow(1 - k, (v.t - before) * 60);
      if (lit === null) [lit, before] = [start, v.t];
      if (!v.moving) [lit, out] = [to, 1];
      else if (lit === to) out += (1 - out) * by(0.07);
      else if ((out -= out * by(0.16)) < 0.03) lit = to;
      before = v.t;
      a[0] = lit; a[1] = -150; a[2] = 66 + Math.sin(v.t * 0.5) * 4; a[3] = 330; a[4] = out;
      return {
        exp: 1.14, ap: 4, focus: 930, fog: [2400, 4600], bloom: 1.06,
        cam: { ...cam, yaw: -0.12 + Math.sin(v.t * 0.06) * 0.08, pitch: 0.09 + Math.sin(v.t * 0.05) * 0.015 },
        glow: [[0.66, 0.34, 1.9, 1.6, [0.052, 0.036, 0.022]], [0.66, 0.84, 1.5, 3.4, [0.050, 0.034, 0.020]], [0.45, 0.45, 3, 3, [0.018, 0.014, 0.012]]],
        bg: [0.0100, 0.0088, 0.0095],
      };
    },
  };
};
