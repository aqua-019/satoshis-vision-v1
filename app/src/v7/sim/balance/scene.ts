/**
 * Balance: sealed letters on a scale. It shows whether they weigh the same, and never how much. Ported
 * from docs/v7-mockups/pages/src/sims/40-balance.js. From the page come `set.sender` (0 honest, 1 five
 * coins too many, 2 a letter with less than nothing), `set.open` (1 when the letters are open), `set.cast`
 * (how many payments came before this one) and, as its data, the five amounts, with a | between them.
 */
import { Camera } from "@/stage/camera";
import { clamp, glyph, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, dsc, glide, inb, nrm, onb, seg, stars } from "../gx";

const BRASS: V3 = [.92, .70, .40];
/** The amounts of the still. What is drawn after them hangs on how many grains they have. */
const SHOWN = ["16.87", "6.92", "11.24", "12.54"];
/** Where the letters lie in their pans, and how large: two on the left, the payment, the change, and the fee as a coin. */
const LIE = [[-34, 24, 16, 1], [36, 24, -10, .92], [0, 0, 0, 0], [-34, 24, 14, 1], [34, 24, -12, .95], [2, 16, 48, 1]].flat();
/** So far to the side each amount hangs, or the two over a pan would read as one, and the minus of the third sender would stand in the 8 beside it. */
const APART = [-8, 8, 0, -12, 12];

export default (): Scene<string> => {
  const g = glide(), cam = Camera({ yaw: -.16, pitch: .075, d: 980, tx: 0, ty: 84, tz: 0, fov: 40, ox: .20, oy: .02 });
  let tilt = 0, was = 0, since = -Infinity;
  const under = (s: number): V3 => [s * Math.cos(tilt) * 236, 262 + s * Math.sin(tilt) * 236 - 250, 60];
  return {
    cap: 176000,
    still: 8,
    cam,
    glsl: GX + `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),a=u_a[0],op=u_a[1],bad=u_a[2]; float al=a+sin(u_t*.9)*.010*u_mo; vec3 PV=vec3(0.,262.,0.);
  vec2 E=vec2(cos(al),sin(al))*236.;
  if(kind<.5){ c*=(.40+.26*tw); } // foot and column
  else if(kind<1.5){ vec3 l=p-PV; l=rz(l,al); p=l+PV; c*=(.46+.30*tw); } // the beam
  else if(kind<2.5){ float s=aux<.5?-1.:1.; vec3 A=PV+vec3(s*E.x,s*E.y,0.); float sw=sin(u_t*.8+aux)*.02*u_mo; p=A+rz(p,sw); c*=(.42+.30*tw); } // chains and pans
  else if(kind<4.5){ float s=q.x<0.?-1.:1.; vec3 A=PV+vec3(s*E.x,s*E.y,0.); int k=int(aux+.5); vec3 B=vec3(u_a[16+4*k],u_a[17+4*k],u_a[18+4*k]); float sc=u_a[19+4*k]; float flap=q.y; vec3 l=p;
     if(kind<3.5){ if(flap>.5&&flap<1.5){ float g=op*2.3; l.y-=17.; l=rx(l,-g); l.y+=17.; } vec3 K=vec3(.92,.82,1.25); if(q.y>1.5) K=vec3(1.7,.42,.30)*(1.-op); if(q.x>0.&&aux>4.5) K=vec3(1.2,1.0,.62); float ne=u_a[15]*step(3.5,aux)*(1.-step(4.5,aux)); K=mix(K,vec3(1.5,.32,.40),ne*step(q.y,1.5)); c*=K*(.46+.34*tw); } // the letters
     else { l=p+vec3(0.,4.+op*46.,0.); float d=(1.-op); l+=vec3(h1(seed*7.)-.5,h1(seed*11.)-.8,h1(seed*17.)-.5)*d*70.; c*=vec3(1.75,.98,.40)*op*(.8+.3*tw); if(aux>3.5&&aux<4.5)c=mix(c,c*vec3(1.,.42,.6),u_a[15]); } // the figures in them, once they are open
     p=A+vec3(0.,-208.,0.)+B+l*sc; c*=step(.01,sc); }
  else if(kind<5.5){ float w=.5+.5*sin(u_t*1.3+seed*40.); float wave=ss(0.,1.,u_a[3]*1.6-q.x*.6); vec3 ok=vec3(.42,1.5,.80),no=vec3(1.7,.36,.40); vec3 K=mix(vec3(.46,.46,.85)*.5,mix(ok,no,bad),wave); c*=K*(.55+.5*tw)*(.7+.4*w); p.y+=sin(u_t*.6+seed*30.)*1.5; } // everybody who looks on
  else if(kind<6.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else if(kind<7.5){ c*=mix(vec3(.4,1.5,.8),vec3(1.7,.36,.4),bad)*(.30+.4*tw)*u_a[4]; p=vec3(cos(p.y)*(150.+p.x),-118.+p.z,sin(p.y)*(150.+p.x)); } // the ring round the foot
  else { c*=.4+.6*tw; }
}`,
    *build(G, data) {
      const r = rng(33), says = data.split("|"), fee = says.pop()!;
      const tube = function* (a: V3, b: V3, ra: number, rb: number, n: number, br: number, col = BRASS) {
        const d = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = nrm(Math.abs(d[1]) > .9 ? [1, 0, 0] : [-d[2], 0, d[0]]), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
        for (let i = 0; i < n; i++) {
          const f = r(), t = r() * 6.2832, R = ra + (rb - ra) * f, w = Math.cos(t), s = Math.sin(t);
          const sh = .35 + .85 * Math.max(0, .5 + .5 * (w * u[0] + s * v[0]) * .4 + .5 * (w * u[1] + s * v[1]) * .5 + .25 * (w * u[2] + s * v[2])) ** 2;
          G.pt(a[0] + (b[0] - a[0]) * f + (u[0] * w + v[0] * s) * R, a[1] + (b[1] - a[1]) * f + (u[1] * w + v[1] * s) * R, a[2] + (b[2] - a[2]) * f + (u[2] * w + v[2] * s) * R, mul(col, br * sh), 1.35, 1, r(), 0);
          if (i % 2500 === 0) yield;
        }
      };
      /** What a lathe makes of an outline: [how far from the middle, how high]. */
      const lathe = function* (P: [number, number][], n: number, kind: number, aux: number, y0: number, br: number) {
        const L: number[] = [];
        let T = 0;
        for (let i = 1; i < P.length; i++) L.push(T += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) * (P[i][0] + P[i - 1][0] + 1));
        for (let i = 0; i < n; i++) {
          const z = r() * T, j = L.findIndex((x) => x >= z), f = r(), a = P[j], b = P[j + 1], R = a[0] + (b[0] - a[0]) * f, t = r() * 6.2832;
          G.pt(Math.cos(t) * R, y0 + a[1] + (b[1] - a[1]) * f, Math.sin(t) * R, mul(BRASS, br * (.35 + .85 * (.5 + .5 * Math.cos(t - 1.1)) ** 2)), 1.35, kind, r(), aux);
          if (i % 2500 === 0) yield;
        }
      };
      // a letter takes its while when it is drawn for the first time, so each has a slice of its own
      for (const ch of new Set([...SHOWN, ...says].join(""))) { glyph(ch, 24); yield; }
      yield* lathe([[0, 0], [112, 0], [116, 8], [96, 16], [58, 24], [30, 40], [17, 66], [12, 120], [15, 150], [11, 170], [10, 300], [14, 318], [9, 330], [9, 372], [0, 392]], 34000, 0, 0, -122, .62);
      yield* tube([-240, 262, 0], [240, 262, 0], 4.4, 4.4, 13000, .7);
      for (const s of [-1, 1]) {
        yield* tube([s * 22, 262, 0], [s * 236, 262, 0], 10, 3, 5200, .6);
        for (let i = 0; i < 2600; i++) { const f = r(), a = f * Math.PI * 3.2, R = 26 * (1 - f * .72); G.pt(s * (62 + R * Math.cos(a)), 262 + 13 + R * Math.sin(a) * .8, (r() - .5) * 3, mul(BRASS, .5 + .4 * r()), 1.4, 1, r(), 0); }
        yield;
      }
      for (let i = 0; i < 1500; i++) { const p = onb(r, 15); G.pt(p[0], 262 + p[1], p[2], mul(BRASS, .35 + .4 * r()), 1.4, 1, r(), 0); }
      yield* tube([0, 262, 0], [0, 150, 0], 1.6, .7, 900, .9, [1.2, .9, .5]);
      for (const s of [0, 1]) {
        for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832 + .5; seg(G, r, [0, 0, 0], [Math.cos(a) * 98, -206, Math.sin(a) * 98], 420, mul(BRASS, .55), 1.3, 2, s, .8); }
        yield* lathe([[0, -13], [60, -11], [92, -5], [104, 2], [108, 3]], 17000, 2, s, -208, .58);
      }
      for (const [i, k] of [0, 1, 3, 4].entries()) {
        const w = 31, h = 21, side = k < 2 ? -1 : 1;
        const P = (x: number, y: number, z: number, b: number, flap: number) => G.pt(x, y, z, [b, b, b], 1.35, 3, r(), k, side, flap, 0);
        for (let i = 0; i < 3600; i++) {
          const x = (r() * 2 - 1) * w, y = r() * 2 * h - h;
          if (r() < .34) { const t = r() * 4, u = r() * 2 - 1; P(t < 2 ? u * w : t < 3 ? -w : w, t < 1 ? -h : t < 2 ? h : u * h, (r() < .5 ? -1 : 1) * 2.2, .95, 0); }
          else P(x, y, (r() < .5 ? -1 : 1) * 2.2, .20 + .10 * r(), 0);
        }
        yield;
        for (let i = 0; i < 900; i++) { const f = r(), s = r() < .5 ? -1 : 1; P(s * w * (1 - f), h - f * h * 1.02, 2.8, .95, 1); }
        for (let i = 0; i < 700; i++) { const f = r(), u = (r() * 2 - 1) * (1 - f); P(u * w, h - f * h * 1.02, 2.6, .16, 1); }
        for (let i = 0; i < 520; i++) { const [a, b] = dsc(r, 5.4); P(a, -1 + b, 3.6, .9, 2); }
        // another amount has other digits, and nothing else of the picture moves
        const own = says[i] === SHOWN[i] ? r : rng(k + 1);
        if (own !== r) for (const ch of SHOWN[i]) glyph(ch, 24).forEach(r);
        // all of them at one depth, or the camera would push the one behind onto the one before it
        const z = (6 - LIE[4 * k + 2]) / LIE[4 * k + 3];
        [...says[i]].forEach((ch, j, all) => { for (const [x, y, a] of glyph(ch, 24)) G.pt((j - (all.length - 1) / 2) * 15.5 + x * 25 + APART[k], y * 25, z, [a, a, a], 1.5, 4, own(), k, side, 0, 0); });
        yield;
      }
      for (let i = 0; i < 1500; i++) { const t = r() * 6.2832, e = r() < .5, R = e ? 11 : Math.sqrt(r()) * 11; G.pt(Math.cos(t) * R, -14 + (r() - .5) * 4, Math.sin(t) * R, mul([1, 1, 1], e ? .8 : .4), 1.35, 3, r(), 5, 1, 0, 0); }
      [...fee].forEach((ch, j) => { for (const [x, y, a] of glyph(ch, 18)) G.pt((j - 1.5) * 10 + x * 16, y * 16 - 10, 5, [a * .9, a * .9, a * .9], 1.35, 4, r(), 5, 1, 0, 0); });
      // the network: lamps in rows, all round
      for (let row = 0; row < 9; row++) {
        const R = 520 + row * 78, n = 70 + row * 12;
        for (let i = 0; i < n; i++) {
          const a = -3.05 + i / n * 3.0 + (row % 2) * .02, x = Math.cos(a) * R * 1.12, z = Math.sin(a) * R * .80 + 140, y = -96 + row * 31, seed = r(), d = Math.hypot(x, z) / 1200;
          for (let j = 0; j < 12; j++) { const b = inb(r, 3.1); G.pt(x + b[0], y + b[1], z + b[2], [.62, .62, .62], 1.6, 5, seed, 0, d, 0, 0); }
          G.pt(x, y, z, [.24, .24, .24], 15, 5, seed, 0, d, 0, 0);
        }
        yield;
      }
      for (let i = 0; i < 3800; i++) { if (i === 1900) yield; G.pt((r() * 2 - 1) * 1000, -120 + r() * 620, (r() * 2 - 1) * 560, mul([1, .84, .6], .08 + .42 * r() ** 4), 1.4 + r() * 1.5, 6, r(), 0); }
      yield;
      for (let i = 0; i < 7000; i++) G.pt(r() ** 1.6 * 150, r() * 6.2832, (r() - .5) * 3, mul([1, 1, 1], .5 * (1 - r() * .7)), 1.4, 7, r(), 0);
      for (let i = 0; i < 16000; i++) {
        if (i % 2500 === 0) yield;
        const a = r() * 6.2832, R = 170 + r() ** .7 * 900;
        G.pt(Math.cos(a) * R * 1.1, -124, Math.sin(a) * R * .8, mul([.40, .34, .44], .16 + .2 * r()), 1.5, 8, r(), 0);
      }
      stars(G, r, 8, 2600, { z: 3000, y: 200, h: 2000 });
    },
    state(v, a, set) {
      g.begin(v);
      const sender = set.sender ?? 0, now = (set.cast ?? 0) * 3 + sender;
      // those who look on see each payment anew
      if (now !== was) { was = now; since = v.t; }
      const s = v.moving ? v.t - since : Infinity;
      a.set(LIE, 16);
      a[0] = tilt = g.to("tilt", sender === 1 ? -.20 : 0, .05);
      a[1] = g.to("open", set.open ?? 0, .08);
      a[2] = g.to("bad", sender ? 1 : 0, .10);
      a[3] = clamp((s - .5) / 1.7);
      a[4] = clamp((s - .4) / 1.2);
      a[15] = g.to("less", sender === 2 ? 1 : 0, .1);
      return {
        cam: { ...cam, yaw: -.16 + Math.sin(v.t * .06) * .07 },
        exp: 1.05, ap: 1.7, focus: 960, fog: [2200, 3900], bloom: .95, bg: [.0076, .0072, .0125],
        glow: [[.62, .52, 1.7, 1.6, [.046, .034, .020]], [.62, .92, 2.0, 2.2, sender ? [.050, .014, .018] : [.014, .044, .026]]],
      };
    },
    places: { in: () => under(-1), out: () => under(1) },
  };
};
