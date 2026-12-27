/**
 * Auction: the next block as a hall. Who pays most sits in front, who finds no seat waits outside, and every
 * 6.4 seconds the miner lets his hammer fall and the hall goes into the block.
 * Ported from docs/v7-mockups/pages/src/sims/96-auction.js. From the page come the numbers of hall.ts:
 * `set.s0` to `s3`, how many sit, counted from the highest fee down; `set.w0` to `w3`, the same for those who
 * wait; `set.room`, the seats; `set.me` and `set.mq`, your seat and your place outside, -9 where you are not.
 */
import { Camera } from "@/stage/camera";
import { mix3, mul, rng, sm } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, dsc, glide, onb, seg, stars } from "../gx";

/** The still: its second, and where in a round it is, when all are seated and hold their paddles up. A round, in seconds. */
const STILL = 8, UP = 0.72, ROUND = 6.4;
/** So many seats and places outside are built. */
const SEATS = 256, PLACES = 300;
/** How high above the head a paddle is held, for each fee. */
const HIGH = [7, 15, 27, 46];
/** Where a seat is, and a place outside. */
const SX = (k: number) => ((k % 16) - 7.5) * 33 + (Math.floor(k / 16) % 2 ? 5 : -5), SZ = (k: number) => 132 - Math.floor(k / 16) * 37;
const QX = (k: number) => ((k % 20) - 9.5) * 36, QZ = (k: number) => Math.floor(k / 20) * 40;

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: 0.17, pitch: 0.3, d: 850, tx: 14, ty: -72, tz: 0, fov: 43, ox: 0.125, oy: 0 });
  let ph = UP, back = 0, me = -9, mq = -9, high = HIGH[0];
  return {
    cap: 200000,
    still: STILL,
    cam,
    glsl: `${GX}
vec3 KL(float l){ return l<1.5?vec3(.42,.62,1.25):l<2.5?vec3(.36,1.30,.86):l<3.5?vec3(1.70,1.05,.36):vec3(1.95,.40,.46); }
float LV(float k,float a,float b,float c,float d){ return k<a?4.:k<b?3.:k<c?2.:k<d?1.:0.; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),ph=u_a[4],hit=u_a[14];
  if(kind<.5){ float on=step(aux,u_a[8]-.5); float taken=step(aux,u_a[3]-.5)*ss(.10,.40,ph)*(1.-ss(.86,.94,ph)); c*=(.85+.40*tw)*on*(1.-.72*taken)*(1.+1.6*hit); } // the seats
  else if(kind<2.5){ float l=LV(aux,u_a[0],u_a[1],u_a[2],u_a[3]); float me=gs(aux-u_a[15],.25); float dl=.16*fract(sin(aux*3.7)*91.7),go=ss(dl,dl+.24,ph),up=ss(.46,.62,ph)*(1.-ss(.84,.90,ph)),out_=ss(.86,1.,ph); vec3 door=vec3(0.,-170.,u_a[7]-20.); vec3 S=vec3(q.x,-170.,q.y); vec3 P=mix(door,S,go); P.y+=abs(sin(go*28.+aux))*3.*(1.-go); float lift=l<1.5?7.:l<2.5?15.:l<3.5?27.:46.; vec3 o=p; if(kind>1.5){ float wave=sin(u_t*3.1+aux*2.3)*2.2*up; if(p.z<1.5) o=vec3(12.+wave*p.z,34.+(20.+lift*up)*p.z,5.); else o=vec3(12.+wave+p.x,34.+20.+lift*up+8.+p.y,6.); }
    vec3 K=KL(l); P+=o*(kind<1.5?1.18:1.)*(1.+.18*me); vec3 B=vec3(236.,34.,196.)+o*.30+vec3(sin(aux*4.1),cos(aux*2.7),sin(aux*1.9))*13.; P=mix(P,B,out_*out_); P.y+=sin(out_*3.14159)*60.; p=P; float vis=step(.5,l)*ss(0.,.05,ph-dl)*(1.-.75*out_); c*=mix(K,vec3(1.9,1.8,1.7),me*.8)*(kind<1.5?.98:1.05)*vis*(.74+.28*tw)*(1.+1.1*me+1.2*hit); size*=1.+.25*me; } // those who sit, with their paddles
  else if(kind<3.5){ float w=aux; float l=LV(w,u_a[10],u_a[11],u_a[12],u_a[13]); float me=gs(w-u_a[16],.25); vec3 P=vec3(q.x,-170.,u_a[7]-46.-q.y); P.y+=abs(sin(u_t*2.+w))*1.4; if(p.z>50.){ P+=vec3(11.+p.x*1.25,62.+4.*sin(u_t*2.6+w*1.7)+p.y*1.25,0.); } else P+=p*1.18; p=P; float fg=exp((u_a[7]-46.-P.z)/-560.); c*=mix(KL(l),vec3(1.9,1.8,1.7),me*.8)*step(.5,l)*(.80+.3*tw)*(.35+.65*fg)*(1.+1.6*me); size*=1.+.35*me; } // those who wait outside
  else if(kind<4.5){ p.z=170.+(u_a[7]-170.)*q.x; float run=gs(fract(p.x*.002+q.x-u_t*.08)-.5,.05); c*=vec3(.78,.66,1.25)*(.62+.3*tw+.9*run*(1.-q.y))*(1.+1.4*hit); } // the walls
  else if(kind<5.5){ if(aux>.5){ vec3 v=vec3(262.,-92.,214.); p-=v; p=rz(p,u_a[9]); p+=v; } c*=(.70+.26*tw)*(1.+.7*hit); } // the miner behind his desk, and his hammer
  else if(kind<6.5){ vec3 v=vec3(236.,34.,196.); vec3 l=ry(p*(.75+.35*u_a[5]),u_t*.35); p=v+l+vec3(0.,sin(u_t*1.1)*4.,0.); c*=vec3(1.9,.92,.34)*(.10+1.1*u_a[5]+.9*hit)*(.7+.4*tw); } // the block
  else if(kind<7.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else if(kind<8.5){ float d=length((p.xz-vec2(0.,20.))*vec2(.8,1.)); c*=(.4+.5*tw)*(.18+1.0*exp(-d*d/90000.))*(1.+1.5*hit); }
  else if(kind<9.5){ c*=.4+.6*tw; }
  else { c*=(.80+.24*tw)*(1.+1.2*hit); }
}`,
    *build(G) {
      const r = rng(128), grey = (v: number): V3 => [v, v, v];
      /** One who came: a head, and a body below it. */
      const prof = (y: number) => (y > 0.86 ? 0.3 : y > 0.62 ? 0.3 + 0.7 * Math.pow((0.86 - y) / 0.24, 0.6) : 1 - 0.22 * (1 - y / 0.62));
      const lit = (x: number, y: number, z: number) => 0.2 + 0.95 * Math.pow(Math.max(0, x * 0.48 + y * 0.5 + z * 0.72), 1.3);
      const man = (kind: number, k: number, x: number, z: number, b: number, dim: number) => {
        for (let i = 0; i < Math.round(80 * dim); i++) { const p = onb(r, 1); G.pt(p[0] * 5.6, 48 + p[1] * 7, p[2] * 6, grey(b * lit(...p)), 1.4, kind, r(), k, x, z, 0); }
        for (let i = 0; i < Math.round(130 * dim); i++) {
          const y = Math.pow(r(), 0.8), a = r() * 6.2832, R = prof(y);
          G.pt(Math.cos(a) * R * 12.5, 8 + y * 34, Math.sin(a) * R * 7, grey(b * lit(Math.cos(a) * 0.9, y > 0.6 ? 0.45 : 0.05, Math.sin(a) * 0.9) * (0.45 + 0.6 * y)), 1.4, kind, r(), k, x, z, 0);
        }
      };
      for (let k = 0; k < SEATS; k++) {
        const x = SX(k), z = SZ(k), d = k < 128 ? 1 : 0.6;
        for (let i = 0; i < 58; i++) {
          const e = r(), b = r() < 0.5, flat = e < 0.55;
          G.pt(x + (flat ? (r() * 2 - 1) * 12 : r() < 0.5 ? -12 : 12), -170 + (flat ? (b ? 17 : 38) : b ? 17 * r() : 17 + 21 * r()), z + (flat && !b ? -9 : b ? (r() * 2 - 1) * 9 : -9), [0.5, 0.44, 0.78], 1.35, 0, r(), k);
        }
        man(1, k, x, z, 0.86, d);
        for (let i = 0; i < 18 * d; i++) G.pt(0, 0, r(), grey(0.6), 1.3, 2, r(), k, x, z, 0);
        for (let i = 0; i < 84 * d; i++) { const rim = r() < 0.5, a = r() * 6.2832, R = rim ? 8.6 : 7.6 * Math.sqrt(r()); G.pt(Math.cos(a) * R, Math.sin(a) * R, 2, grey(rim ? 0.95 : 0.3), 1.4, 2, r(), k, x, z, 0); }
        G.pt(0, 0, 2, grey(0.055), 34, 2, 0.5, k, x, z, 0);
        if (k % 8 === 7) yield;
      }
      // outside they stand in no order
      for (let k = 0; k < PLACES; k++) {
        const x = QX(k) + (r() - 0.5) * 22, z = QZ(k) + (r() - 0.5) * 24;
        man(3, k, x, z, 0.7, 0.5);
        for (let i = 0; i < 30; i++) { const a = r() * 6.2832, R = r() < 0.6 ? 7 : 6 * Math.sqrt(r()); G.pt(Math.cos(a) * R, Math.sin(a) * R, 60, grey(0.6), 1.4, 3, r(), k, x, z, 0); }
        if (k % 20 === 19) yield;
      }
      // the hall: its edges, its sides, and its back wall with the door
      const W = 286, top = -34;
      for (const x of [-W, W]) for (const y of [-172, top]) for (let i = 0; i < 900; i++) G.pt(x, y, 0, grey(0.6), 1.5, 4, r(), 0, r(), 0, 0);
      yield;
      for (const x of [-W, W]) for (let i = 0; i < 2600; i++) G.pt(x, -172 + r() * (top + 172), 0, grey(0.13), 1.4, 4, r(), 0, r(), 1, 0);
      yield;
      for (const f of [0, 1]) {
        for (const y of [-172, top]) for (let i = 0; i < 620; i++) G.pt((r() * 2 - 1) * W, y, 0, grey(0.6), 1.5, 4, r(), 0, f, 0, 0);
        for (const x of [-W, W]) for (let i = 0; i < 300; i++) G.pt(x, -172 + r() * (top + 172), 0, grey(0.6), 1.5, 4, r(), 0, f, 0, 0);
      }
      yield;
      for (let i = 0; i < 4200; i++) {
        const x = (r() * 2 - 1) * W, y = -172 + r() * (top + 172);
        if (Math.abs(x) < 34 && y < -84) continue;
        G.pt(x, y, 0, grey(0.16), 1.4, 4, r(), 0, 1, 1, 0);
      }
      for (let i = 0; i < 520; i++) { const t = r() * 3; G.pt(t < 1 ? -34 : t < 2 ? 34 : (r() * 2 - 1) * 34, t < 2 ? -172 + r() * 88 : -84, 0, [1.1, 1, 0.8], 1.6, 4, r(), 0, 1, 0, 0); }
      yield;
      // the miner's desk
      const wood: V3 = [1.1, 0.66, 0.36], coat: V3 = [0.66, 0.54, 0.98];
      const box = (x: number, y: number, z: number, w: number, h: number, d: number, n: number, b: number) => {
        for (let i = 0; i < n; i++) {
          const a = Math.floor(r() * 6), u = r(), v = r(), e = Math.min(u, 1 - u, v, 1 - v) < 0.05;
          const q: V3 = a < 2 ? [x + u * w, y + v * h, z + a * d] : a < 4 ? [x + (a - 2) * w, y + u * h, z + v * d] : [x + u * w, y + (a - 4) * h, z + v * d];
          G.pt(...q, mul(wood, b * (e ? 1.3 : 0.34)), 1.45, 5, r(), 0);
        }
      };
      box(222, -172, 196, 104, 74, 44, 5200, 0.62);
      yield;
      box(214, -98, 188, 120, 8, 60, 3000, 0.78);
      yield;
      // himself: his head, his body and his arm
      const pr = (y: number) => (y > 0.9 ? 0.26 : y > 0.7 ? 0.26 + 0.74 * Math.pow((0.9 - y) / 0.2, 0.55) : 1 - 0.2 * (1 - y / 0.7));
      const lm = (x: number, y: number, z: number) => 0.16 + 0.95 * Math.pow(Math.max(0, -x * 0.62 + y * 0.42 - z * 0.4), 1.2);
      for (let i = 0; i < 1700; i++) { const p = onb(r, 1); G.pt(296 + p[0] * 12.5, -4 + p[1] * 16, 250 + p[2] * 13.5, mul([1, 0.8, 0.62], 0.9 * lm(...p)), 1.4, 5, r(), 0); }
      yield;
      for (let i = 0; i < 5200; i++) {
        const y = r(), a = r() * 6.2832, R = pr(y);
        G.pt(296 + Math.cos(a) * R * 29, -112 + y * 98, 250 + Math.sin(a) * R * 16, mul(coat, 1.05 * lm(Math.cos(a) * 0.9, y > 0.7 ? 0.4 : 0.05, Math.sin(a) * 0.9) * (0.5 + 0.6 * y)), 1.4, 5, r(), 0);
        if (i === 2600) yield;
      }
      yield;
      for (let i = 0; i < 1100; i++) {
        const f = r(), a = r() * 6.2832, R = 6.5 - 2 * f, A = f < 0.5 ? [272 - f * 2 * 8, -46 - f * 2 * 30, 242 - f * 2 * 14] : [264 - (f - 0.5) * 2 * 2, -76 - (f - 0.5) * 2 * 14, 228 - (f - 0.5) * 2 * 12];
        G.pt(A[0] + Math.cos(a) * R, A[1] + Math.sin(a) * R, A[2] + Math.sin(a * 2) * 3, mul(coat, 0.34 + 0.4 * Math.max(0, -Math.cos(a))), 1.4, 5, r(), 0);
      }
      // his hammer
      for (let i = 0; i < 700; i++) { const f = r(); G.pt(262 - f * 44 + (r() - 0.5) * 2.5, -92 + f * 3 + (r() - 0.5) * 2.5, 214 + (r() - 0.5) * 2.5, mul(wood, 1.1), 1.5, 5, r(), 1); }
      for (let i = 0; i < 1500; i++) {
        const a = r() * 6.2832, e = r() < 0.4, y = e ? (r() < 0.5 ? -14 : 14) : (r() * 2 - 1) * 14, R = e ? 9 * Math.sqrt(r()) : 9;
        G.pt(218 + Math.cos(a) * R, -89 + y, 214 + Math.sin(a) * R, mul(wood, 0.34 + 0.55 * Math.max(0, Math.cos(a + 2.4))), 1.45, 5, r(), 1);
      }
      yield;
      // three lamps, and their light
      for (const x of [-150, 0, 150]) {
        for (let i = 0; i < 13; i++) {
          const a = (i / 13) * 6.2832;
          for (let j = 0; j < 16; j++) { const p = onb(r, 2.6); G.pt(x + Math.cos(a) * 36 + p[0], 66 + p[1] * 1.4, -60 + Math.sin(a) * 36 + p[2], [1.8, 1.35, 0.8], 1.5, 10, r(), 0); }
          G.pt(x + Math.cos(a) * 36, 66, -60 + Math.sin(a) * 36, [0.16, 0.11, 0.06], 30, 10, 0.5, 0);
        }
        for (let i = 0; i < 420; i++) { const a = r() * 6.2832; G.pt(x + Math.cos(a) * 36, 60, -60 + Math.sin(a) * 36, [0.8, 0.62, 0.42], 1.4, 10, r(), 0); }
        for (let i = 0; i < 240; i++) { const f = r(), a = (Math.floor(r() * 4) / 4) * 6.2832; G.pt(x + Math.cos(a) * 36 * (1 - f), 62 + f * 70, -60 + Math.sin(a) * 36 * (1 - f), [0.5, 0.42, 0.34], 1.3, 10, r(), 0); }
        for (let i = 0; i < 200; i++) G.pt(x, 130 + r() * 260, -60, [0.36, 0.32, 0.3], 1.3, 10, r(), 0);
        for (let i = 0; i < 2600; i++) { const f = r(), [a, b] = dsc(r, 1); G.pt(x + a * (36 + 96 * f), 60 - 226 * f, -60 + b * (36 + 110 * f), mul([1.2, 0.9, 0.56], 0.11 * (1 - f * 0.6)), 1.5, 10, r(), 0); }
        yield;
      }
      // the block that the hall goes into
      const edges: [V3, V3][] = [];
      for (const a of [-1, 1]) for (const b of [-1, 1]) edges.push([[-1, a, b], [1, a, b]], [[a, -1, b], [a, 1, b]], [[a, b, -1], [a, b, 1]]);
      for (const [a, b] of edges) seg(G, r, mul(a, 25), mul(b, 25), 150, grey(0.9), 1.7, 6);
      for (let i = 0; i < 1500; i++) G.pt((r() * 2 - 1) * 24, (r() * 2 - 1) * 24, (r() * 2 - 1) * 24, grey(0.34), 1.6, 6, r(), 0);
      G.pt(0, 0, 0, grey(0.1), 190, 6, 0.5, 0);
      yield;
      // the floor, dust and stars
      for (let i = 0; i < 24000; i++) {
        const x = (r() * 2 - 1) * 900, z = 330 - 1300 * Math.pow(r(), 1.15), line = Math.abs((x / 44) % 1) < 0.05 || Math.abs((z / 44) % 1) < 0.05;
        G.pt(x, -173, z, mul(mix3([0.42, 0.32, 0.66], [0.24, 0.26, 0.44], r()), line ? 0.72 : 0.26), 1.4 + 0.5 * r(), 8, r(), 0);
        if (i % 4000 === 3999) yield;
      }
      for (let i = 0; i < 1300; i++) G.pt((r() * 2 - 1) * 800, -160 + r() * 480, (r() * 2 - 1) * 500, mul([0.9, 0.78, 1.2], 0.06 + 0.34 * Math.pow(r(), 4)), 1.3 + r() * 1.4, 7, r(), 0);
      stars(G, r, 9, 1500, { z: 3200, y: 200, h: 1700 });
    },
    state(v, a, set) {
      g.begin(v);
      ph = (UP + (v.t - STILL) / ROUND) % 1;
      const seats = Math.min(SEATS, set.room ?? 0), hit = ph > 0.86 ? Math.exp(-(ph - 0.86) * 34) : 0;
      const pay = set.pay ?? 0;
      me = Math.min(SEATS - 1, set.me ?? -9); mq = Math.min(PLACES - 1, set.mq ?? -9); high = HIGH[pay];
      for (let i = 0; i < 4; i++) { a[i] = set[`s${i}`] ?? 0; a[10 + i] = Math.min(PLACES, set[`w${i}`] ?? 0); }
      // outside you stand in the middle of your row, among those who pay the same: at its left hang the words of the room, and at its right a phone ends
      if (mq >= 0) { const row = mq - (mq % 20); mq = Math.max(pay < 3 ? Math.min(PLACES - 5, a[12 - pay]) : 0, Math.min(a[13 - pay] - 1, Math.max(row + 7, Math.min(row + 15, mq)))); }
      a[4] = ph; a[5] = ph > 0.86 ? sm(0.88, 0.99, ph) : Math.max(0, 1 - ph * 7);
      a[7] = back = g.to("back", 132 - Math.ceil(seats / 16) * 37 - 22, 0.08); a[8] = g.to("room", seats, 0.1);
      // the hammer goes up, falls, and jumps a little
      a[9] = -(ph < 0.78 ? 0 : ph < 0.84 ? -Math.sin(((ph - 0.78) / 0.06) * 1.5708) * 0.95 : ph < 0.862 ? -0.95 + ((ph - 0.84) / 0.022) * 1.13 : Math.max(0, 0.18 * (1 - (ph - 0.862) / 0.05)));
      a[14] = hit; a[15] = me; a[16] = mq;
      return {
        cam: { ...cam, yaw: 0.16 + Math.sin(v.t * 0.05) * 0.07 },
        exp: 1.05, ap: 1.5, focus: 905, fog: [1500, 3000], bloom: 0.95, bg: [0.0066, 0.0064, 0.0136],
        glow: [[0.62, 0.62, 1.5, 2, [0.036 + 0.05 * hit, 0.026 + 0.03 * hit, 0.058]], [0.86, 0.72, 1, 1.6, [0.05, 0.026, 0.012]], [0.6, 0.2, 2, 1.6, [0.012, 0.014, 0.034]]],
      };
    },
    places: {
      wall: () => [-286, -32, back],
      // above your paddle while you hold it up, or above your place outside
      you: () => (me < 0 ? (mq < 0 ? null : [QX(mq) + 11, -88, back - 46 - QZ(mq)]) : ph < 0.56 || ph > 0.86 ? null : [SX(me) + 12, -170 + (34 + 20 + high + 8 + 12) * 1.18, SZ(me) + 6]),
    },
  };
};
