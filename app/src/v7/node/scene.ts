/**
 * Node: the chain as one thread, wound into a tower. One dot is a hundred blocks, one floor is a year.
 * Ported line by line from docs/v7-mockups/pages/src/operate/10-node.js. Its fixed chain is now the
 * live one, so the height of the tower and the share of the newest blocks come in through `a`.
 */
import { mix3, mul, noise3, rng, strand } from "@/stage/geo";
import type { Cam, Geo, Scene, V3 } from "@/stage/types";
import { CLIMB, DRAWN, FLOOR, TURN, dotsOf, heightOf, synced, yearOf, years, type Year } from "./chain";

export interface Tower { dots: number }

const TR = (TURN * CLIMB) / 6.2832, TX = 196, TZ = 0;
const topOf = (dots: number, ys: Year[]) => heightOf(dots - 1, ys);
/** The camera was set for this height. A higher tower is seen from as much further away. */
const SET = topOf(dotsOf(DRAWN), years(DRAWN));
/** So many random numbers the tower of the mockup drew. All that comes after it starts there, however long the chain is. */
const DREW = 121492;

/* kind 0: the thread · 1: the floors, the base and what they mirror · 2: blocks on their way in · 3: the
   other nodes · 4: what they tell each other · 5: the ground · 6: light over the top · 7: dust
   a[0]: the top · a[1]: where the newest blocks begin, which a pruned node keeps whole */
const glsl = `
const vec3 T=vec3(${TX}.0,0.,${TZ}.0);
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float TOP=u_a[0], tw=.80+.35*sin(u_t*(.5+1.4*fract(seed*7.3))+seed*60.)*u_mo, prune=u_m.y, fill=u_m.x;
  if(kind<.5){ vec3 d=p-T; float y=d.y; d.xz=rot(u_t*.045)*d.xz; p=T+d; vec3 n=normalize(vec3(d.x,0.,d.z)); float f=dot(n,normalize(u_eye-p));
    float on=step(aux,fill), edge=gs(aux-fill,.004)*step(fill,.9995), wave=gs(y-(TOP-fract(u_t/6.)*(TOP+90.)),13.);
    float keep=max(q.x,step(u_a[1],aux)); c*=(.13+.95*smoothstep(-.25,.75,f))*(.45+.85*pow(max(0.,dot(n,normalize(vec3(-.62,.15,.65)))),1.4)+.18); c*=mix(1.,mix(.17,1.35,keep),prune)*mix(.05,1.,on); size*=mix(1.,mix(.78,1.08,keep),prune);
    c+=vec3(1.5,1.05,.7)*wave*.55*on*smoothstep(-.1,.6,f)+vec3(2.2,1.3,.6)*edge; }
  else if(kind<1.5){ vec3 d=p-T; d.xz=rot(u_t*.045)*d.xz; p=T+d; float f=dot(normalize(vec3(d.x,.001,d.z)),normalize(u_eye-p)); c*=(.2+.9*smoothstep(-.3,.6,f))*step(aux,fill+.02); }
  else if(kind<2.5){ float f=fract(aux+u_t/6.), k=smoothstep(0.,.08,f)*(1.-smoothstep(.97,1.,f)); vec3 d=p; d.xz=rot(u_t*.7+aux*6.)*d.xz; d.xy=rot(.4)*d.xy; vec3 e=T+vec3(0.,TOP+10.,0.); vec3 m=mix(q,e,.55)+vec3(0.,240.,60.); p=bez(q,m,e,f)+d*mix(1.25,.55,f)*k; c*=k*1.2; }
  else if(kind<3.5){ c*=.75+.35*tw; }
  else if(kind<4.5){ float a=fract(u_t*.16+seed); c*=.20+2.6*gs(aux-a,.045); }
  else if(kind<5.5){ float r=length(p.xz-T.xz); float w=gs(r-fract(u_t/6.)*900.,46.); c*=.5+.5*tw; c+=vec3(1.4,.62,.22)*w*.12*exp(-r/480.); }
  else if(kind<6.5){ float f=fract(seed+u_t*.09); p.y=TOP+20.+f*300.; c*=(1.-f)*(1.-f)*tw*step(.999,fill); }
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*18.; c*=tw; }
}`;

/** From the old floors to the new ones. */
const A: V3[] = [[1.2, 0.42, 0.14], [1.55, 0.62, 0.2], [1.7, 0.92, 0.44], [1.45, 1.25, 1.02]];
const col = (k: number): V3 => { const f = Math.min(3, (k / 12) * 3), i = Math.min(2, Math.floor(f)); return mix3(A[i], A[i + 1], f - i); };

function* build(G: Geo, ND: number, ys: Year[], TOPY: number): Generator<void> {
  const nz = noise3(2), t = rng(61), r = rng((61 + Math.imul(DREW, 0x6d2b79f5)) | 0), blocks = ND * 100;
  for (let i = 0; i < ND; i++) {
    const a0 = (i / TURN) * 6.2832, y = heightOf(i, ys), x = TX + Math.cos(a0) * TR, z = TZ + Math.sin(a0) * TR, k = yearOf(i * 100, ys), stripe = Math.floor((i * 100) / 4096) % 8 === 3 ? 1 : 0;
    G.pt(x, y, z, mul(col(k), 0.52 + 0.5 * Math.pow(nz(i * 0.013, k, 3), 1.5)), 2.35, 0, t(), i / ND, stripe, k, 0);
    if (i % 2 === 0) { const a = t() * 6.283, q = TR * (0.55 + 0.4 * t()); G.pt(TX + Math.cos(a) * q, y + (t() - 0.5) * 4, TZ + Math.sin(a) * q, mul(col(k), 0.1), 1.5, 0, t(), i / ND, 0, k, 0); }
    if (i < 6400) G.pt(x, -y * 0.62 - 3, z, mul(col(k), 0.17 * (1 - i / 6400)), 2.6, 1, t(), 0);
    if (i % 600 === 0) yield;
  }
  for (const [k, { from }] of ys.entries()) {
    const yy = heightOf(Math.max(0, Math.ceil(from / 100)), ys) - FLOOR * 0.55;
    for (const [R, w] of [[TR + 3, 0.55], [TR + 9, 0.28]]) for (let i = 0; i < 620; i++) {
      const a = (i / 620) * 6.283;
      G.pt(TX + Math.cos(a) * R, yy, TZ + Math.sin(a) * R, mul(col(k), w), 1.15, 1, k < 13 ? r() : t(), from / blocks);
    }
    yield;
  }
  // a base that holds it
  for (const [R, y, w] of [[150, 6, 0.7], [168, 2, 0.5], [196, 0, 0.35], [240, -1, 0.22]]) for (let i = 0; i < R * 7; i++) {
    const a = (i / (R * 7)) * 6.283;
    G.pt(TX + Math.cos(a) * R, y, TZ + Math.sin(a) * R, mul(A[1], w), 1.25, 1, r(), 0);
  }
  yield;
  // the other nodes, small on the horizon, none of them behind the tower
  const N: V3[] = [];
  for (let k = 0; k < 58; k++) {
    const z = -420 - Math.pow(r(), 0.8) * 2300, x = (r() * 2 - 1) * (900 - z * 0.55) + 60, sx = (x * 1500) / (1500 - z);
    if (sx > TX - 190 && sx < TX + 235) continue;
    N.push([x, z, 0.13 + 0.1 * r()]);
  }
  for (const [x, z, s] of N) {
    const pr = r() < 0.45, n = 1500;
    for (let i = 0; i < n; i++) {
      const u = i / n, a = ((u * n) / 38) * 6.283, y = u * TOPY * s * 1.35, yk = Math.floor(u * 13);
      G.pt(x + Math.cos(a) * TR * s, y, z + Math.sin(a) * TR * s, mul(col(yk), pr && Math.floor(i / 9) % 8 ? 0.16 : 0.62), 1.5, 3, r());
    }
    for (let i = 0; i < 120; i++) { const a = r() * 6.283, R = TR * s * (1.3 + 2.6 * r()); G.pt(x + Math.cos(a) * R, 0, z + Math.sin(a) * R, mul(A[1], 0.16), 1.3, 3, r()); }
    yield;
  }
  const top = (n: V3): V3 => [n[0], TOPY * n[2] * 1.35, n[1]];
  /** A line from node to node, thrown as high as `lift` says. */
  const line = (p: V3, q: V3, lift: number, n: number, c: V3) => strand(G, (f) => { const u = 1 - f; return [p[0] * u + q[0] * f, p[1] * u + q[1] * f + lift * u * f, p[2] * u + q[2] * f]; }, n, c, 1.15, 4, r());
  for (let k = 0; k < 44; k++) {
    const a = N[(r() * N.length) | 0];
    let b = a, m = 1e9;
    for (const o of N) { if (o === a) continue; const d = Math.hypot(o[0] - a[0], o[1] - a[1]) * (0.6 + r()); if (d < m) { m = d; b = o; } }
    line(top(a), top(b), 4 * (60 + m * 0.16), 70, mul([0.75, 0.95, 1.2], 0.42));
  }
  for (let k = 0; k < 9; k++) line(top(N[(k * 7) % N.length]), [TX, TOPY + 8, TZ], 520, 150, mul([1.3, 0.8, 0.5], 0.34));
  yield;
  // cubes from the network: first their edges, then their faces
  for (let k = 0; k < 4; k++) {
    const o = top(N[(k * 5 + 2) % N.length]), S = 11, n = 360;
    for (let i = 0; i < n * 1.7; i++) {
      const edge = i < n, ax = (r() * 3) | 0, p = [0, 0, 0];
      if (edge) for (let j = 0; j < 3; j++) p[j] = j === ax ? (r() * 2 - 1) * S : r() < 0.5 ? -S : S;
      else { for (let j = 0; j < 3; j++) p[j] = (r() * 2 - 1) * S; p[ax] = r() < 0.5 ? -S : S; }
      G.pt(p[0], p[1], p[2], mul([1.6, 0.92, 0.48], edge ? 0.95 : 0.2), edge ? 1.35 : 1.15, 2, r(), k / 4, ...o);
    }
  }
  // the ground, and light over the top
  for (let i = 0; i < 46000; i++) {
    const z = 620 - Math.pow(r(), 1.25) * 3300, sp = 820 + (620 - z) * 0.75, x = (r() * 2 - 1) * sp + 60, l = Math.exp(-Math.hypot(x - TX, z) / 300);
    G.pt(x, (nz(x * 0.006, z * 0.006, 1) - 0.5) * 16 - 2, z, mul(mix3([0.7, 0.44, 0.32], [0.62, 0.62, 0.72], nz(x * 0.002, z * 0.002, 5)), 0.05 + 0.14 * r() + 0.26 * l), 1.2, 5, r());
    if (i % 600 === 0) yield;
  }
  for (let i = 0; i < 2600; i++) { const a = r() * 6.283, R = TR * Math.sqrt(r()); G.pt(TX + Math.cos(a) * R, 0, TZ + Math.sin(a) * R, mul([1.6, 1.05, 0.66], 0.2), 1.5, 6, r()); }
  for (let i = 0; i < 3000; i++) G.pt((r() * 2 - 1) * 1900, 60 + r() * 1100, -300 - r() * 2300, mul([1, 0.92, 0.88], 0.1 + 0.42 * Math.pow(r(), 7)), 1.1 + r() * 1.7, 7, r());
}

const cam: Cam = { yaw: 0, pitch: 0.05, d: 1500, tx: 0, ty: 372, tz: 0, fov: 34 };

export default (): Scene<Tower> => {
  let drawn = 0, top = 0, pk = 0;
  const places: NonNullable<Scene["places"]> = { top: () => [TX, top + 10, TZ], net: () => [-420, 70, -760] };
  /** Where the top and the middle of each year are, in the chain that is on the screen. */
  const measure = (dots: number) => {
    const ys = years(dots * 100);
    drawn = dots; top = topOf(dots, ys);
    ys.forEach(({ year, from }, k) => { const y = heightOf(Math.floor((from + (ys[k + 1]?.from ?? dots * 100)) / 200), ys); places[`y${year}`] = () => [TX + TR + 18, y, TZ]; });
  };
  return {
    cap: 330000,
    still: 9,
    cam,
    glsl,
    build(G, { dots }) { const ys = years(dots * 100); return build(G, dots, ys, topOf(dots, ys)); },
    state(v, a, set, { dots }) {
      if (drawn !== dots) measure(dots);
      const mode = set.mode ?? 0, prune = mode === 1 ? 1 : 0, up = Math.max(1, top / SET);
      pk = v.moving ? pk + (prune - pk) * 0.06 : prune;
      a[0] = top; a[1] = 1 - 55 / dots;
      a[56] = mode === 2 ? synced(v.t - set.t1) : 1; a[57] = pk;
      return {
        exp: 1.14, ap: 7, focus: 1390 + 1500 * (up - 1), fog: [2600, 4700], bloom: 0.95,
        cam: { ...cam, d: cam.d * up, ty: cam.ty * up, yaw: Math.sin(v.t * 0.07) * 0.07, pitch: 0.05 + Math.sin(v.t * 0.05) * 0.018 },
        glow: [[0.625, 0.55, 3.4, 0.75, [0.06, 0.024, 0.007]], [0.625, 0.93, 10, 3, [0.05, 0.02, 0.006]], [0.62, 0.12, 12, 1, [0.03, 0.018, 0.01]]],
        bg: [0.015, 0.013, 0.014],
      };
    },
    places,
  };
};
