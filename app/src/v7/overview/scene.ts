/**
 * Overview: one payment as the world sees it, and as you do. Sixteen lanterns that could each have
 * paid, a sealed amount, and a hillside of doors.
 * Ported line by line from docs/v7-mockups/pages/src/monero/10-overview.js.
 */
import { glyph, mix3, mul, noise3, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import type { Shown } from "./shared/Standstill";

/* mode 0: what the world sees, 1: what you see. a[0]: how far the picture is yours.
   kind 0: the sixteen lanterns, q.x is which · 1: what each of them might have sent · 2: the sealed amount ·
   3: the figure inside, only for you · 4: doors · 5: where it might have gone · 6: haze · 7: ground and stars */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.7+1.8*fract(seed*7.3))+seed*60.)*u_mo; float you=u_a[0];
  if(kind<.5){ float real=step(5.5,q.x)*step(q.x,6.5); float fl=.8+.25*sin(u_t*(2.1+q.x*.17)+q.x*2.3); c*=mix(1.,mix(.20,2.4,real),you)*(q.y>.5?fl:.85*tw); if(real>.5)c=mix(c,vec3(dot(c,vec3(.5)))*vec3(1.75,.82,.34),you); }
  else if(kind<1.5){ float real=step(5.5,q.x)*step(q.x,6.5); float w=fract(u_t*.16+q.y); float d=aux-w; float pu=gs(d,.022)+.55*exp(-max(0.,-d)*9.)*step(d,0.); c*=(.24+2.6*pu)*mix(1.,mix(.12,2.1,real),you); if(real>.5)c=mix(c,vec3(dot(c,vec3(.45)))*vec3(1.9,.82,.30),you); size*=1.+.9*gs(d,.022); p+=vec3(0.,sin(aux*9.+u_t*1.1+q.x)*2.4,cos(aux*7.-u_t+q.x)*2.4)*sin(aux*3.1416); }
  else if(kind<2.5){ float a=u_t*.16; float n=sin(q.x*7.+u_t*.7)*sin(q.y*8.-u_t*.6)*sin(q.z*6.+u_t*.5); vec3 v=normalize(q); v.xz=rot(a)*v.xz; float R=aux*(1.+.055*n); p=p+v*R; float f=abs(dot(v,normalize(u_eye-p))); float rim=pow(max(0.,1.-f),1.8); c*=(.22+1.5*rim)*(.6+.55*tw)*mix(1.,.45,you); }
  else if(kind<3.5){ c*=mix(.0,1.,you)*(.8+.3*tw); }
  else if(kind<4.5){ float mine=step(.5,q.x); float o=.55+.45*sin(u_t*.35+seed*90.); c*=mix(o*tw*step(q.y,.5),mix(.30,3.2,mine),you); }
  else if(kind<5.5){ float w=fract(u_t*.13+q.y+.35); float d=aux-w; float pu=gs(d,.03)+.5*exp(-max(0.,-d)*7.)*step(d,0.); float mine=step(.5,q.x); c*=(.16+2.2*pu)*mix(1.-.35*mine,mix(.05,2.4,mine),you); }
  else if(kind<6.5){ p.xz+=vec2(sin(u_t*.05+seed*40.),cos(u_t*.06+seed*20.))*14.; c*=tw; }
  else { c*=.45+.8*tw; }
}`;

const V: V3 = [0.92, 0.66, 1.55], GO: V3 = [1.45, 0.98, 0.42], GR: V3 = [0.42, 1.25, 0.95], SK: V3 = [0.62, 0.52, 0.92];
/** Where the sealed amount hangs. */
const S: V3 = [70, 40, 0];
const above = ([x, y, z]: V3): V3 => [x, y + 42, z];

export default (): Scene<Shown | undefined> => {
  const lanterns: V3[] = [];
  let door: V3 = S, any: V3 = S, was = -1;

  function* build(G: Geo): Generator<void> {
    const r = rng(616), nz = noise3(12);
    lanterns.length = 0;
    // a direction on a ball: height first, then the angle
    const ball = (): V3 => { const h = r() * 2 - 1, b = r() * 6.283, q = Math.sqrt(1 - h * h); return [Math.cos(b) * q, h, Math.sin(b) * q]; };
    const curve = (A: number[], m1: number[], m2: number[], B: number[], f: number): V3 => {
      const g = 1 - f;
      return [0, 1, 2].map((n) => g * g * g * A[n] + 3 * g * g * f * m1[n] + 3 * g * f * f * m2[n] + f * f * f * B[n]) as V3;
    };

    // sixteen lanterns on a slope, each with somebody holding it
    for (let i = 0; i < 16; i++) {
      const a = i / 15, x = -560 + a * 232 + (i % 2) * 50, y = -172 + Math.sin(a * 3.1) * 16 + a * 74 - (i % 2) * 34, z = 236 - a * 400 + (i % 3) * 22;
      for (let k = 0; k < 760; k++) {
        const h = r(), w = (h < 0.6 ? 12.5 - h * 8 : h < 0.72 ? 3.4 : 7 * Math.sqrt(Math.max(0.05, 1 - ((h - 0.86) / 0.14) ** 2))) * (r() < 0.6 ? 1 : Math.sqrt(r())), b = r() * 6.283;
        G.pt(x + Math.cos(b) * w, y - 46 + h * 62, z + Math.sin(b) * w * 0.7, mul(SK, 0.34 + 0.34 * r()), 1.45, 0, r(), 0, i, 0, 0);
      }
      const l: V3 = [x + 19, y - 2, z + 6];
      lanterns.push(l);
      for (let k = 0; k < 150; k++) {
        const b = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), R = 6.4 * Math.cbrt(r());
        G.pt(l[0] + Math.cos(b) * q * R, l[1] + h * R * 1.25, l[2] + Math.sin(b) * q * R, mul(V, 0.6), 1.7, 0, r(), 0, i, 1, 0);
      }
      G.pt(...l, mul(V, 2.4), 15, 0, r(), 0, i, 1, 0);
      const w = (i / 16) * 6.283, m1 = [l[0] + 150, l[1] + 58 + i * 3.2, l[2] * 0.72], m2 = [-150, 40 + Math.cos(w) * 62, Math.sin(w) * 62], B = [-52, 40 + Math.cos(w) * 30, Math.sin(w) * 30];
      for (let k = 0; k < 430; k++) { const f = k / 429; G.pt(...curve(l, m1, m2, B, f), mul(V, 0.62), 1.9, 1, r(), f, i, (((i * 7) % 16) / 16) * 0.9, 0); }
      yield;
    }

    // the sealed amount
    for (let i = 0; i < 30000; i++) { const v = ball(); G.pt(...S, mul(mix3(GO, V, r() * 0.35), 0.42 + 0.4 * r()), 1.6, 2, r(), 118, ...v); if (i % 2000 === 0) yield; }
    for (let i = 0; i < 9000; i++) { const v = ball(); G.pt(...S, mul(GO, 0.16), 1.4, 2, r(), 40 + Math.pow(r(), 0.5) * 76, ...v); if (i % 2000 === 0) yield; }
    // the figure inside
    for (const [ch, ox] of [["2", -34], [".", 0], ["5", 34]] as const) {
      const g = glyph(ch, 26), xs = g.map((p) => p[0]), five = glyph("5", 26).map((p) => p[1]);
      const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...five) + Math.max(...five)) / 2, k = 74 / (Math.max(...five) - Math.min(...five));
      for (const [x, y] of g) for (let q = 0; q < 4; q++) G.pt(S[0] + ox + (x - mx) * k + (r() - 0.5) * 2.4, S[1] + (y - my) * k + (r() - 0.5) * 2.4, S[2] + 30 + (r() - 0.5) * 8, mul([1.9, 1.5, 1.0], 0.62), 2.4, 3, r(), 0);
    }
    yield;

    // a hillside of doors, each made for one payment
    const D: V3[] = [];
    for (let v = 0; v < 15; v++) for (let u = 0; u < 30; u++) {
      const a = -0.52 + (u / 29) * 1.62, R = 640 + v * 26, x = 20 + Math.sin(a + 0.72) * R, z = 70 - Math.cos(a + 0.72) * R * 0.86 + 120, y = -190 + v * 27 + nz(u * 0.3, v * 0.3, 1) * 18;
      D.push([x + (r() - 0.5) * 9, y, z]);
    }
    door = D[8 * 30 + 12]; any = D[11 * 30 + 7];
    for (const [i, d] of D.entries()) {
      const me = d === door ? 1 : 0, s = r(), lit = r() < 0.62;
      for (let k = 0; k < 52; k++) {
        const t = r() * 4;
        let x: number, y: number;
        if (t < 1) { x = -8; y = t * 26; } else if (t < 2) { x = 8; y = (t - 1) * 26; } else if (t < 3) { const b = (t - 2) * 3.1416; x = Math.cos(b) * 8; y = 26 + Math.sin(b) * 8; } else { x = (t - 3.5) * 16; y = 0; }
        G.pt(d[0] + x * Math.cos(0.35), d[1] + y, d[2] + x * Math.sin(0.35), mul(GR, lit || me ? 0.55 : 0.22), 1.5, 4, s, 0, me, 0, 0);
      }
      if (lit || me) for (let k = 0; k < (me ? 260 : 24); k++) G.pt(d[0] + (r() - 0.5) * 14, d[1] + r() * 28, d[2], mul(GR, me ? 0.9 : 0.5), me ? 2.2 : 1.8, 4, s, 0, me, me && k > 24 ? 1 : 0, 0);
      if (me) G.pt(d[0], d[1] + 16, d[2] + 4, mul(GR, 0.95), 44, 4, s, 0, 1, 1, 0);
      if (i % 40 === 0) yield;
    }
    for (let j = 0; j < 46; j++) {
      const d = j === 0 ? door : D[(r() * D.length) | 0], a = r() * 6.283, A = [190, 40 + Math.cos(a) * 34, Math.sin(a) * 34], B = [d[0], d[1] + 10, d[2]];
      const m1 = [330, 60 + Math.cos(a) * 90, Math.sin(a) * 90], m2 = [B[0] - 140, B[1] + 44, B[2] + 40], o = r();
      for (let k = 0; k < 170; k++) { const f = k / 169; G.pt(...curve(A, m1, m2, B, f), mul(GR, j ? 0.26 : 0.75), j ? 1.5 : 2.1, 5, r(), f, j ? 0 : 1, j ? o : 0.12, 0); }
    }
    yield;

    // ground, haze, stars
    for (let i = 0; i < 26000; i++) {
      const x = (r() * 2 - 1) * 1500, z = 520 - Math.pow(r(), 0.9) * 1500, y = -250 + nz(x * 0.0035, z * 0.0035, 3) * 96 + (x > 260 ? (x - 260) * 0.1 : 0);
      G.pt(x, y, z, mul(mix3([0.34, 0.28, 0.56], [0.24, 0.4, 0.44], nz(x * 0.002, z * 0.002, 8)), 0.12 + 0.2 * r()), 1.35, 7, r(), 0);
      if (i % 2000 === 0) yield;
    }
    for (let i = 0; i < 4200; i++) G.pt((r() - 0.5) * 1700, -190 + r() * 230, (r() - 0.5) * 900, mul(mix3(V, GR, r()), 0.045), 3 + r() * 7, 6, r(), 0);
    for (let i = 0; i < 5200; i++) G.pt((r() - 0.5) * 4200, 60 + Math.pow(r(), 0.8) * 1300, -1500 - r() * 600, mul(mix3([0.9, 0.84, 1.15], [0.75, 0.95, 1.15], r()), 0.12 + 1.2 * Math.pow(r(), 10)), 1.6 + r() * 2, 7, r(), 0);
  }

  return {
    cap: 260000,
    still: 8,
    cam: { yaw: -0.1, pitch: 0.15, d: 1180, tx: -70, ty: 44, tz: 0, fov: 36 },
    glsl,
    build,
    state(v, a, set, data) {
      const mode = data?.mode ?? set.mode ?? 0;
      // the first picture is the one that the still showed, and from there it goes .07 of the way in each sixtieth of a second
      a[0] = v.moving && was >= 0 ? a[0] + (mode - a[0]) * (1 - 0.93 ** (Math.max(0, v.t - was) * 60)) : mode;
      was = v.t;
      const back = data?.back ?? 1;
      return {
        exp: 1.1, ap: 5, focus: 1130 * back, fog: [2300 * back, 4600 * back], bloom: 1.08,
        cam: { ...this.cam, d: this.cam.d * back, oy: back > 1 ? 0.16 : 0, yaw: -0.1 + Math.sin(v.t * 0.06) * 0.09, pitch: 0.15 + Math.sin(v.t * 0.047) * 0.015 },
        glow: [[0.55, 0.5, 3.2, 3.2, [0.06, 0.036, 0.022]], [0.18, 0.72, 2.6, 2.6, [0.034, 0.018, 0.07]], [0.88, 0.55, 2.4, 2.2, [0.01, 0.052, 0.044]]],
        bg: [0.011, 0.0095, 0.0195],
      };
    },
    // the still knows its places by name, so what a pin points to in the other state has a name of its own
    places: {
      who: () => lanterns[12], mine: () => lanterns[6],
      much: () => [70, 158, 0],
      whom: () => above(any), opens: () => above(door),
    },
  };
};
