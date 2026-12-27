/**
 * Twin engines: the same block goes into two programs that were written apart, monerod on the left and
 * Cuprate on the right. The lip of each lights up with what it says of the block, and what monerod takes
 * joins the chain behind them.
 * Ported from docs/v7-mockups/pages/src/sims/60-cuprate.js. From the page come `set.comes` and `set.one`
 * (what comes in, and 1 when only one of them checks it), and `set.turn`: another number, another block.
 */
import { Camera } from "@/stage/camera";
import { clamp, mul, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide, inb, stars } from "../gx";
import { verdicts } from "./engines";

/** Seconds: from one block to the next, how long one takes, and how far it has come on the still, where both are just saying yes. */
const CYCLE = 7.2, PASS = 5.2, FIRST = 0.545 * PASS;
const STILL = 8;

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: -0.5, pitch: 0.15, d: 1010, tx: 0, ty: 18, tz: -40, fov: 42, ox: 0.19, oy: -0.01 });
  let turn = 0, from = STILL - FIRST;
  return {
    cap: 180000,
    still: STILL,
    cam,
    glsl: `${GX}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),f=u_a[0],one=u_a[1],bad=u_a[2]; float vl=u_a[3],vr=u_a[4]; float s=aux<.5?-1.:1.; float v=aux<.5?vl:vr; float off=aux<.5?0.:one; vec3 BC=aux<.5?vec3(1.55,.80,.34):vec3(.42,.92,1.55); vec3 OK=vec3(.42,1.6,.86),NO=vec3(1.8,.30,.36); vec3 V=v>0.?OK:NO; float va=abs(v);
  if(kind<.5){ p.x+=s*196.; float ring=q.x; c*=mix(BC,V,ring*va)*(.36+.24*tw)*(1.+ring*va*1.2)*(1.-.86*off); } // the cowling, its lip shows the verdict
  else if(kind<1.5){ float a=u_t*(aux<.5?5.2:-5.6)*(1.-off); vec3 l=rz(p,a); p=l+vec3(s*196.,0.,0.); c*=BC*(.36+.26*tw)*(1.-.84*off)*(1.+.8*gs(f-.50,.08)); } // the blades
  else if(kind<2.5){ float g=clamp(f,0.,1.); float sp=ss(.14,.42,g),th=ss(.42,.60,g),me=ss(.62,.92,g); float acc=step(0.,v+.01); float X=s*196.*sp*(1.-me); float Y=mix(214.,0.,ss(.0,.40,g))+me*-34.; float Z=mix(420.,130.,ss(0.,.42,g))+mix(0.,-330.,th)+me*-250.; vec3 l=ry(rx(p*mix(1.,.62,ss(.2,.42,g)),g*3.+u_t*.4),g*4.);
     float gone=(1.-acc)*ss(.56,.60,g); vec3 ex=vec3(h1(seed*7.)-.5,h1(seed*11.)-.5,h1(seed*17.)-.2)*gone*ss(.56,1.,g)*vec3(420.,360.,-300.); p=l+vec3(X,Y,Z)+ex; vec3 K=mix(mix(vec3(1.25,1.1,1.4),vec3(1.7,.42,.42),bad),OK,acc*ss(.56,.62,g)); K=mix(K,NO,gone); c*=K*(.72+.4*tw)*step(.005,f)*(1.-ss(.90,.99,g))*(1.-ss(.62,.98,g)*gone)*(1.-off); if(aux>.5)c*=step(.12,g); } // the block, once for each program
  else if(kind<3.5){ float z=q.z-u_a[5]*78.; p=p+vec3(0.,-34.,z); float far=ss(-3000.,-700.,z)*(1.-ss(-500.,-452.,z)); float fr=gs(q.x-u_a[7],.4); c*=mix(vec3(.56,.72,1.25),OK,fr*u_a[8])*(.42+.36*tw)*far*(1.+1.5*fr*u_a[8]); } // the chain behind them
  else if(kind<4.5){ float g=fract(seed*3.3+u_t*(.34+.3*fract(seed*9.))); float R=q.x,a=q.y; float pull=ss(0.,.55,g); float r=mix(R*2.2,R*.86,pull); a+=g*2.4*(aux<.5?1.:-1.); p=vec3(s*196.+cos(a)*r,sin(a)*r,mix(420.,-420.,g)); c*=BC*(.35+.5*tw)*sin(g*3.14159)*(1.-.9*off)*(.55+.9*gs(f-.5,.12)); } // air
  else if(kind<5.5){ c*=vec3(1.8,.8,.3)*u_a[10]*(.5+.5*sin(u_t*7.))*tw; } // what flashes between them when they differ
  else if(kind<6.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw; }
  else if(kind<7.5){ float d=length(p.xz*vec2(.8,1.)); c*=(.4+.4*tw)*exp(-d/560.); }
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(61), WHITE: V3 = [1, 1, 1];
      for (const s of [0, 1]) {
        const P = (R: number, a: number, z: number, b: number, ring = 0) => G.pt(Math.cos(a) * R, Math.sin(a) * R, z, mul(WHITE, b), 1.4, 0, r(), s, ring, 0, 0);
        for (let i = 0; i < 30000; i++) {
          const a = r() * 6.2832, u = r(), lit = 0.35 + 0.75 * Math.pow(Math.max(0, 0.5 + 0.5 * Math.cos(a - 1.9)), 2);
          if (u < 0.34) { const t = r() * 6.2832, R = 150 + 13 * Math.cos(t); P(R, a, 96 + 13 * Math.sin(t), lit * (0.6 + 0.5 * Math.max(0, Math.sin(t))), 1); }
          else if (u < 0.8) { const f = r(), R = 161 - 34 * f * f + 6 * Math.sin(f * 3.14), panel = (Math.floor((a / 6.2832) * 20) + Math.floor(f * 5)) % 2; P(R, a, 92 - 330 * f, lit * (panel ? 0.52 : 0.34)); }
          else { const f = r(); P(138 - 8 * f, a, 92 - 120 * f, 0.2 + 0.2 * lit); }
          if (i % 5000 === 4999) yield;
        }
        for (let i = 0; i < 2600; i++) { const a = r() * 6.2832; P(163.5, a, 96, 1.25, 1); if (i % 2) P(127, a, -238, 0.9); }
        yield;
        for (let k = 0; k < 16; k++) {
          const a0 = (k / 16) * 6.2832;
          for (let i = 0; i < 900; i++) {
            const f = Math.pow(r(), 0.75), R = 26 + 110 * f, tw = 1 - 0.7 * f, W = 14 + 17 * f, ed = r() < 0.34, w = ed ? (r() < 0.5 ? -0.5 : 0.5) * W : (r() - 0.5) * W, x = w * Math.cos(tw), z = w * Math.sin(tw), a = a0 + 0.62 * f * f + x / R;
            G.pt(Math.cos(a) * R, Math.sin(a) * R, 26 + z, mul(WHITE, ed ? 1.25 : 0.2 + 0.55 * Math.max(0, w / W + 0.1)), 1.35, 1, r(), s);
          }
          if (k % 5 === 4) yield;
        }
        for (let i = 0; i < 3600; i++) { const f = Math.sqrt(r()), a = r() * 6.2832, R = 27 * f, sw = ((a / 6.2832) * 1 + f * 1.6) % 1 < 0.16; G.pt(Math.cos(a) * R, Math.sin(a) * R, 34 + 44 * (1 - f * f), mul(sw ? [1.3, 1.3, 1.3] : [0.55, 0.55, 0.55], 0.8), 1.4, 1, r(), s); }
        yield;
        // the block: its edges and sides, some dust in it, and its halo
        const S = 30;
        for (let i = 0; i < 5200; i++) {
          const ed = r() < 0.5, ax = Math.floor(r() * 3), at = (j: number) => ((j === ax) === ed ? (r() * 2 - 1) * S : r() < 0.5 ? -S : S);
          G.pt(at(0), at(1), at(2), mul(WHITE, ed ? 0.62 : 0.22), 1.45, 2, r(), s);
        }
        for (let i = 0; i < 500; i++) G.pt(...inb(r, 16), [0.5, 0.5, 0.5], 1.5, 2, r(), s);
        G.pt(0, 0, 0, [0.2, 0.2, 0.2], 110, 2, 0.5, s);
        yield;
        for (let i = 0; i < 9000; i++) { G.pt(0, 0, 0, mul(WHITE, 0.14 + 0.34 * Math.pow(r(), 2)), 1.3 + 0.6 * r(), 4, r(), s, 24 + 118 * Math.sqrt(r()), r() * 6.2832, 0); if (i % 5000 === 4999) yield; }
        yield;
      }
      for (let k = 0; k < 34; k++) {
        const S = 26, z = -470 - k * 78;
        for (let i = 0; i < (k < 10 ? 560 : 210); i++) {
          const ed = r() < 0.66, ax = Math.floor(r() * 3), at = (j: number) => ((j === ax) === ed ? (r() * 2 - 1) * S : r() < 0.5 ? -S : S);
          G.pt(at(0), at(1), at(2), mul(WHITE, ed ? 0.6 : 0.18), 1.5, 3, r(), 0, k, 0, z);
        }
        G.pt(0, 0, 0, [0.12, 0.12, 0.12], 90, 3, 0.5, 0, k, 0, z);
        for (let i = 0; i < 40; i++) G.pt((r() - 0.5) * 4, (r() - 0.5) * 4, 26 + r() * 26, [0.5, 0.5, 0.5], 1.5, 3, r(), 0, k, 0, z);
        if (k % 8 === 7) yield;
      }
      for (let i = 0; i < 1500; i++) { const t = r(), j = Math.sin(t * 37) * 12 + Math.sin(t * 91) * 7; G.pt(-52 + 104 * t, j, 110 + (r() - 0.5) * 4, [0.9, 0.9, 0.9], 1.6, 5, r(), 0); }
      for (let i = 0; i < 3000; i++) G.pt((r() * 2 - 1) * 1000, (r() * 2 - 1) * 420, (r() * 2 - 1) * 560, mul([0.62, 0.84, 1.1], 0.08 + 0.42 * Math.pow(r(), 4)), 1.4 + r() * 1.6, 6, r(), 0);
      yield;
      for (let i = 0; i < 24000; i++) {
        const x = (r() * 2 - 1) * 1000, z = (r() * 2 - 1) * 700, line = Math.abs((x / 52) % 1) < 0.05 || Math.abs((z / 52) % 1) < 0.05;
        G.pt(x, -206, z, mul([0.3, 0.44, 0.66], line ? 0.6 : 0.12), 1.5, 7, r(), 0);
        if (i % 5000 === 4999) yield;
      }
      stars(G, r, 8, 3000, { z: 3200, y: -200, h: 2500 });
    },
    state(v, a, set) {
      g.begin(v);
      const comes = set.comes ?? 0, one = set.one ?? 0, [left, right] = verdicts(comes, one === 1);
      if ((set.turn ?? 0) !== turn || v.t - from > CYCLE) { turn = set.turn ?? 0; from = v.t; }
      const past = v.moving ? v.t - from : FIRST, f = clamp(past / PASS), lit = clamp((f - 0.5) / 0.06), fade = 1 - clamp((past - PASS) / 1.4), light = (says: boolean | null) => (says === null ? 0 : says ? lit * fade : -lit * fade);
      // what monerod takes joins the chain: that moves on by one block, and its first one lights up
      const joins = left ? clamp((f - 0.9) / 0.1) : 0;
      a[0] = f; a[1] = g.to("one", one); a[2] = +(comes === 1); a[3] = light(left); a[4] = light(right);
      a[5] = joins < 1 ? joins : 0; a[7] = joins < 1 ? -9 : 0; a[8] = +left; a[10] = left !== (right ?? left) ? lit : 0;
      return {
        cam: { ...cam, yaw: -0.5 + Math.sin(v.t * 0.06) * 0.1, pitch: 0.15 + Math.sin(v.t * 0.045) * 0.02 },
        exp: 1.05, ap: 1.8, focus: 930, fog: [2700, 4600], bloom: 0.98, bg: [0.0068, 0.0078, 0.014],
        glow: [[0.46, 0.52, 2.4, 2, [0.046, 0.024, 0.012]], [0.8, 0.52, 2.4, 2, [0.012, 0.026, 0.052]]],
      };
    },
  };
};
