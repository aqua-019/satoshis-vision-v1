/**
 * Five apps in one rack, the node that feeds them, and beside it the test chain in its storm.
 * Ported line by line from docs/v7-mockups/pages/src/operate/40-superstress.js.
 */
import { mix3, mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

/** The rack, one unit in it, and where the storm stands. */
const RX: V3 = [64, -8, 40], UH = 62, UG = 17, UW = 430, UD = 250, UY = (k: number) => RX[1] + 206 - k * (UH + UG), ST0: V3 = [655, -300, -330];
const APPC: V3[] = [[1.65, 0.78, 0.28], [0.38, 1.35, 0.72], [0.42, 1.05, 1.35], [1.3, 0.55, 1.55], [1.5, 1.15, 0.38]], NODEC: V3 = [1.5, 1, 0.62];

/* kind 0: the units · 1: their displays · 2: the cables · 3: the storm · 4: blocks caught in it · 5: lightning
   · 6: the floor · 7: dust · 8: the frame and the node. u_a[0..4]: how far each unit is pulled out. */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5); vec3 E;
  if(kind<.5){ float on=u_a[id]; p.z+=on*74.; E=normalize(u_eye-p); float f=max(0.,dot(q,E)),d=max(0.,dot(q,normalize(vec3(-.55,.62,.56)))),sp=pow(max(0.,dot(q,normalize(E+normalize(vec3(-.55,.62,.56))))),20.); c*=(.08+.50*d+.30*f+1.3*sp)*(.62+1.0*on); }
  else if(kind<1.5){ float on=u_a[id]; p.z+=on*74.; float a=q.x, ph=q.y; float k=.5; if(id==0)k=step(q.z,.35+.6*abs(sin(u_t*(.7+ph)+a*6.))); else if(id==1)k=.25+1.2*step(.86,h1(floor(u_t*1.4)+a*31.)); else if(id==2)k=.35+1.1*gs(fract(a-u_t*.12)-.5,.22); else if(id==3){ p.y+=sin(a*16.+u_t*3.1+ph*3.)*9.*(.5+.5*sin(a*5.+u_t)); k=.95; } else k=.35+1.2*gs(fract(a-u_t*.25*(ph>.5?1.:-1.))-.5,.13); c*=k*(.55+1.0*on)*(.8+.3*tw); }
  else if(kind<2.5){ float on=u_a[int(q.x+.5)]; p.z+=on*74.*smoothstep(.55,1.,aux); float a=fract(u_t*.28+seed); c*=.22+(.7+1.6*on)*gs(aux-a,.05)*2.; }
  else if(kind<3.5){ float h=fract(q.y+u_t*(.05+.05*fract(seed*3.7))), R=(40.+290.*pow(h,1.35))*(.55+.45*q.x)*(1.+.10*sin(u_t*.7+h*9.)), w=u_t*(2.5-1.7*h)*(.8+.4*q.x)+q.z*6.2832+h*7.; vec3 o=vec3(${ST0}); o.x+=sin(h*3.1+u_t*.5)*46.*h; p=o+vec3(cos(w)*R,h*690.,sin(w)*R*.8); E=normalize(u_eye-p); float side=.5+.5*dot(normalize(vec3(cos(w),0.,sin(w))),E); c*=(.25+1.0*side)*sin(h*3.1416)*(.55+.6*tw); }
  else if(kind<4.5){ float h=fract(aux+u_t*.045), R=70.+250.*pow(h,1.3), w=u_t*(1.5-.9*h)+aux*25.; vec3 o=vec3(${ST0}); o.x+=sin(h*3.1+u_t*.5)*46.*h; vec3 d=p*(.65+.9*fract(aux*7.7)); d.xz=rot(u_t*1.3+aux*9.)*d.xz; d.xy=rot(u_t*.9+aux*4.)*d.xy; p=o+vec3(cos(w)*R,h*690.,sin(w)*R*.8)+d; c*=sin(h*3.1416); }
  else if(kind<5.5){ float k=floor(u_t*1.9+seed*7.), on=step(.80,h1(k+seed*91.)), fr=fract(u_t*1.9+seed*7.); p.x+=(h1(k*3.1+floor(aux*14.))-.5)*46.; p.z+=(h1(k*5.7+floor(aux*14.))-.5)*40.; c*=on*exp(-fr*6.)*(.6+.8*step(.5,h1(floor(u_t*31.)))); }
  else if(kind<6.5){ c*=.55+.5*tw; c+=vec3(.9,.35,1.1)*.10*gs(length(p.xz-vec2(${ST0[0]},${ST0[2]})),300.); }
  else if(kind<7.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*18.; c*=tw; }
  else { E=normalize(u_eye-p); c*=.25+.75*max(0.,dot(q,E)); }
}`;

/** The faces of a box: up, front, right, left, down. */
const FACES: V3[] = [[0, 1, 0], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, -1, 0]];

function* build(G: Geo): Generator<void> {
  const r = rng(101), nz = noise3(3), ST: V3 = [0.86, 0.8, 0.86];
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: V3, id: number, n: number, k = 0, e = 0.4) => {
    const A = [w * d, w * h, d * h, d * h, w * d * 0.5], S = A.reduce((a, b) => a + b);
    for (let i = 0; i < n; i++) {
      let t = r() * S, f = 0;
      while (t > A[f]) { t -= A[f]; f++; }
      let u = r() - 0.5, v = r() - 0.5;
      const ed = r() < e;
      if (ed) { if (r() < 0.5) u = u < 0 ? -0.5 : 0.5; else v = v < 0 ? -0.5 : 0.5; }
      const P = f === 0 ? [u * w, h / 2, v * d] : f === 1 ? [u * w, v * h, d / 2] : f < 4 ? [f === 2 ? w / 2 : -w / 2, v * h, u * d] : [u * w, -h / 2, v * d];
      G.pt(x + P[0], y + P[1], z + P[2], mul(c, ed ? 1.15 : 0.3), 1.25, k, r(), id, ...FACES[f]);
    }
  };
  const F = RX[2] + UD / 2 + 1.5;
  // five units and their displays
  for (let k = 0; k < 5; k++) {
    const y = UY(k), C = APPC[k], x = RX[0];
    box(x, y, RX[2], UW, UH, UD, mix3(ST, C, 0.55), k, 12500, 0, 0.34);
    yield;
    for (let i = 0; i < 40; i++) for (let j = 0; j < 5; j++) G.pt(x + UW / 2 - 22 - j * 7, y - 22 + i * 1.15, F, mul(ST, 0.34), 1.2, 0, r(), k, 0, 0.2, 1);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 34; i++) {
      const a = r() * 6.283, q = Math.sqrt(r()) * 3.4;
      G.pt(x - UW / 2 + 16 + Math.cos(a) * q, y - 15 + j * 15 + Math.sin(a) * q, F, mul(j ? C : [0.5, 1.6, 0.8], 1), 1.5, 0, r(), k, 0, 0.2, 1);
    }
    const D = (u: number, v: number, q: V3, s = 1.7, b = 1) => G.pt(x + u, y + v, F, mul(C, b), s, 1, r(), k, ...q);
    if (k === 0) for (let b = 0; b < 40; b++) for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) D(-160 + b * 7.4 + j * 2.4, -21 + i * 3.4, [b / 40, ((b * 37) % 11) / 11, i / 13], 1.9, 0.95);
    if (k === 1) for (let b = 0; b < 14; b++) for (let a = 0; a < 3; a++) for (let i = 0; i < 34; i++) {
      const e = r() < 0.55, u = r() - 0.5, v = r() - 0.5;
      D(-152 + b * 21 + (e ? (r() < 0.5 ? Math.sign(u) * 0.5 : u) : u) * 15, -15 + a * 15 + (e ? (Math.abs(u) < 0.5 && r() < 0.5 ? Math.sign(v) * 0.5 : v) : v) * 10, [((b * 5 + a * 3) % 42) / 42, 0, 0], 1.4, 0.85);
    }
    if (k === 2) for (let b = 0; b < 9; b++) {
      const w = 26, h = 17 + ((b * 7) % 5) * 6;
      for (let i = 0; i < 150; i++) {
        const e = r() < 0.6;
        let u = r() - 0.5, v = r() - 0.5;
        if (e) { if (r() < 0.5) u = Math.sign(u) * 0.5; else v = Math.sign(v) * 0.5; }
        D(-146 + b * 34 + u * w, -22 + (v + 0.5) * h, [b / 9, 0, 0], 1.4, e ? 1 : 0.6);
      }
    }
    if (k === 3) for (let l = 0; l < 3; l++) for (let i = 0; i < 620; i++) D(-162 + (i / 620) * 300, (l - 1) * 8, [i / 620, l / 3, 0], 1.35, l === 1 ? 1.25 : 0.6);
    if (k === 4) for (let l = 0; l < 2; l++) for (let i = 0; i < 760; i++) {
      const a = (i / 760) * 6.283, rr = 21 + (r() - 0.5) * 5;
      D(-118 + l * 28 + Math.cos(a) * rr, Math.sin(a) * rr, [i / 760, l, 0], 1.5, l ? 0.8 : 1.1);
    }
    if (k === 4) for (let b = 0; b < 24; b++) for (let i = 0; i < 4; i++) D(-40 + b * 7, -10 + i * 6, [b / 24, 0.9, 0], 1.8, 0.55);
    yield;
  }
  // the frame
  for (const [x, z] of [[-UW / 2 - 14, -UD / 2], [UW / 2 + 14, -UD / 2], [-UW / 2 - 14, UD / 2], [UW / 2 + 14, UD / 2]]) for (let i = 0; i < 1700; i++) {
    const y = -268 + r() * 538, f = r() < 0.5;
    G.pt(RX[0] + x + (f ? (r() - 0.5) * 12 : r() < 0.5 ? -6 : 6), RX[1] + y, RX[2] + z + (f ? 6 : (r() - 0.5) * 12), mul(ST, 0.34), 1.2, 8, r(), -1, f ? 0 : -1, 0, f ? 1 : 0);
  }
  for (const y of [270, -268]) for (let i = 0; i < 2600; i++) {
    const t = (r() * 4) | 0, s = r() * 2 - 1, w = UW / 2 + 14, d = UD / 2, x = t < 2 ? s * w : t === 2 ? -w : w, z = t < 2 ? (t ? d : -d) : s * d;
    G.pt(RX[0] + x, RX[1] + y + (r() - 0.5) * 8, RX[2] + z, mul(ST, 0.36), 1.2, 8, r(), -1, 0, 0.5, 0.8);
  }
  yield;
  // the node, and beside it the two that one of them needs as well
  const NP: V3 = [RX[0] - 20, -292, RX[2] + 206];
  for (let i = 0; i < 9000; i++) {
    const a = (i / 150) * 6.283, y = -52 + (i / 9000) * 104, k = i / 9000;
    G.pt(NP[0] + Math.cos(a) * 58, NP[1] + y, NP[2] + Math.sin(a) * 58, mul(mix3([1.5, 0.56, 0.2], [1.4, 1.15, 0.9], k), 0.62), 1.7, 8, r(), -1, Math.cos(a), 0.2, Math.sin(a));
  }
  for (const R of [72, 86, 108]) for (let i = 0; i < R * 6; i++) {
    const a = (i / (R * 6)) * 6.283;
    G.pt(NP[0] + Math.cos(a) * R, NP[1] - 54, NP[2] + Math.sin(a) * R, mul(NODEC, (0.5 * 60) / R), 1.2, 8, r(), -1, 0, 1, 0);
  }
  const BP: V3 = [RX[0] + 262, -306, RX[2] + 150];
  for (const [dx, c] of [[0, [1.6, 0.95, 0.3]], [74, [1.1, 0.95, 0.6]]] as [number, V3][]) box(BP[0] + dx, BP[1] + 6, BP[2], 50, 60, 50, c, -1, 1500, 8, 0.6);
  yield;
  const cab = (a: V3, k: number, c: V3, side: number, n = 300) => {
    for (let j = 0; j < 3; j++) {
      const s = r(), b = [RX[0] + side * (UW / 2 - 8), UY(k) - 12 + j * 6, RX[2] + UD / 2 + 2];
      const m = [RX[0] + side * (UW / 2 + 90 + k * 9), (a[1] + b[1]) / 2 + 20 * (k - 2), RX[2] + UD / 2 + 110];
      for (let i = 0; i <= n; i++) {
        const f = i / n, u = 1 - f;
        G.pt(a[0] * u * u + m[0] * 2 * u * f + b[0] * f * f + j * 2, a[1] * u * u + m[1] * 2 * u * f + b[1] * f * f, a[2] * u * u + m[2] * 2 * u * f + b[2] * f * f, mul(mix3(NODEC, c, sm(0.2, 0.8, f)), 0.52), 1.3, 2, s, f, k, 0, 0);
      }
    }
  };
  for (let k = 0; k < 5; k++) cab([NP[0] - 40, NP[1] + 20 - k * 8, NP[2] + 30], k, APPC[k], -1);
  cab([BP[0], BP[1] + 30, BP[2]], 4, APPC[4], 1, 220);
  cab([BP[0] + 74, BP[1] + 30, BP[2]], 4, APPC[4], 1, 220);
  yield;
  // the storm on the test chain
  for (let i = 0; i < 52000; i++) {
    const v = nz(r() * 9, r() * 9, 1);
    G.pt(0, 0, 0, mul(mix3([0.95, 0.38, 1.25], [0.42, 0.52, 1.25], v * r() * 1.6), 0.2 + 0.42 * Math.pow(r(), 3)), 1.2 + r(), 3, r(), 0, Math.pow(r(), 0.6), r(), r());
    if (i % 2000 === 0) yield;
  }
  const cube = (S: number, n: number, f: (p: V3, edge: boolean) => void) => {
    for (let i = 0; i < n; i++) {
      const ax = (r() * 3) | 0, p: V3 = [0, 0, 0];
      for (let j = 0; j < 3; j++) p[j] = j === ax ? (r() * 2 - 1) * S : r() < 0.5 ? -S : S;
      f(p, true);
    }
    for (let i = 0; i < n * 0.6; i++) {
      const ax = (r() * 3) | 0, p: V3 = [(r() * 2 - 1) * S, (r() * 2 - 1) * S, (r() * 2 - 1) * S];
      p[ax] = r() < 0.5 ? -S : S;
      f(p, false);
    }
  };
  for (let k = 0; k < 17; k++) cube(17, 300, (p, e) => { G.pt(...p, mul([1.5, 0.72, 1.7], e ? 0.85 : 0.22), e ? 1.4 : 1.2, 4, r(), (k + 0.5) / 17); });
  yield;
  for (let k = 0; k < 7; k++) {
    const s = (k + 0.5) / 7, x = ST0[0] + (r() - 0.5) * 240, z = ST0[2] + (r() - 0.5) * 160;
    for (let i = 0; i <= 420; i++) { const f = i / 420; G.pt(x + (r() - 0.5) * 2, ST0[1] + 650 * (1 - f), z, mul([1.9, 1.5, 2.4], 0.95), 1.5, 5, s, f); }
  }
  // the floor, the dust
  for (let i = 0; i < 34000; i++) {
    const x = (r() * 2 - 1) * 1500, z = 700 - Math.pow(r(), 1.2) * 2300, l = Math.exp(-Math.hypot(x - RX[0], z - RX[2]) / 330);
    G.pt(x, -350 + (nz(x * 0.008, z * 0.008, 1) - 0.5) * 10, z, mul(mix3([0.55, 0.42, 0.62], [0.9, 0.6, 0.42], l), 0.05 + 0.13 * r() + 0.12 * l), 1.15, 6, r());
    if (i % 2000 === 0) yield;
  }
  for (let i = 0; i < 2400; i++) G.pt((r() * 2 - 1) * 1400, -300 + r() * 900, r() * 1700 - 1200, mul([1, 0.86, 1.1], 0.07 + 0.36 * Math.pow(r(), 7)), 1.1 + r() * 1.7, 7, r());
}

/** `set.app` is the unit that is pulled out. It is there at once in the first picture, and slides from then on. */
export default (): Scene => {
  let first = true;
  return {
    cap: 330000,
    still: 9,
    cam: { yaw: -0.36, pitch: 0.13, d: 1500, tx: 96, ty: 4, tz: 0, fov: 34 },
    glsl,
    build,
    state(v, a, set) {
      const step = first || !v.moving ? 1 : 0.08;
      first = false;
      for (let k = 0; k < 5; k++) a[k] += ((k === (set.app ?? 3) ? 1 : 0) - a[k]) * step;
      return {
        exp: 1.1, ap: 8, focus: 1330, fog: [2300, 4400], bloom: 0.95,
        cam: { ...this.cam, yaw: -0.36 + Math.sin(v.t * 0.07) * 0.07, pitch: 0.13 + Math.sin(v.t * 0.05) * 0.02 },
        glow: [[0.5, 0.5, 3.4, 1.1, [0.026, 0.015, 0.026]], [0.83, 0.45, 4, 0.9, [0.038, 0.012, 0.056]], [0.44, 0.88, 8, 2.4, [0.045, 0.018, 0.006]]],
        bg: [0.0145, 0.012, 0.0165],
      };
    },
    // one place for each app, so that the line of its card finds the right unit under a still, too
    places: {
      ...Object.fromEntries(APPC.map((_, k) => ["app" + k, (): V3 => [RX[0] - UW / 2 + 30, UY(k), RX[2] + UD / 2 + 74]])),
      storm: () => [ST0[0] + 40, 150, ST0[2]],
      node: () => [RX[0] + 36, -292, RX[2] + 206],
    },
  };
};
