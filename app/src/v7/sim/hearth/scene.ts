/**
 * Eternal hearth: a fire in a fireplace of stone. Every 3.2 seconds a log falls into it, one for each block,
 * and below it lies the heap of embers, all coins so far. Ported from docs/v7-mockups/pages/src/sims/92-hearth.js.
 * From the page come `set.fed` (0: never again), `set.heap` (how wide the heap lies, 0 to 1) and `set.years`,
 * by which the clock on the chimney goes on.
 */
import { Camera } from "@/stage/camera";
import { mix3, mul, noise3, sm } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, dsc, glide, stars } from "../gx";
import { rng } from "../random";

export default (): Scene => {
  const g = glide(), cam = Camera({ yaw: -0.16, pitch: 0.1, d: 1030, tx: 46, ty: -8, tz: 0, fov: 43, ox: 0.16, oy: 0 });
  return {
    cap: 300000,
    still: 8,
    cam,
    glsl: GX + `
vec3 way(float u){ float a=max(0.,u-1.35); vec3 A=vec3(4.,-176.,-52.),B=vec3(96.,-212.,122.); if(u<1.35){ float f=clamp(u/1.35,0.,1.); vec3 P=mix(A,B,f); P.y+=sin(f*3.14159)*58.; return P; } return vec3(96.+a*86.,-212.,122.+34.*sin(min(a,4.)*.55)-pow(a,1.32)*20.); }
float fl(){ return .90+.10*sin(u_t*9.)*sin(u_t*5.3+1.)+.05*sin(u_t*17.); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),F=u_a[0],hp=u_a[1],lt=F*fl();
  if(kind<.5){ vec3 L=vec3(0.,-120.,20.); float d=length(p-L); float warm=exp(-d/190.)*1.9*lt; float cool=.105; c=c*(cool+warm)*(.74+.34*tw); c=mix(c*vec3(.72,.80,1.25),c,clamp(warm*2.2,0.,1.)); } // stones, lit by the fire
  else if(kind<1.5){ float lf=fract(seed+u_t*(.42+.34*q.z)*(.55+.45*F)); float id=aux; float cx=(id-3.)*32.+sin(id*5.1)*9.; float H=(136.+92.*sin(id*2.3+1.)*.5+76.*(1.-abs(id-3.)/3.4))*(.16+.84*F)*(.86+.20*sin(u_t*(1.7+id*.23)+id*2.)); float w=(1.-lf)*(.40+.9*sin(min(1.,lf*2.6+.25)*1.9)); float sw=sin(lf*5.2-u_t*(3.1+id*.17)+id*1.7)*13.*lf+sin(lf*11.-u_t*5.2+id*3.)*5.*lf; p=vec3(cx*(1.-.42*lf)+q.x*25.*w+sw,mix(-218.,-203.,F)+lf*H,-52.+q.y*25.*w+cos(lf*4.-u_t*2.3+id)*7.*lf); float core=1.-clamp(length(q.xy),0.,1.); float lick=.5+.5*sin(lf*13.-u_t*7.1+id*2.6+q.x*4.); vec3 K=mix(vec3(1.9,1.20,.42),vec3(1.75,.62,.12),ss(.06,.62,lf+.45*(1.-core))); K=mix(K,vec3(.86,.10,.04),ss(.50,.98,lf)); c*=K*(1.-ss(.58,1.,lf))*(.14+1.05*core*core)*(.42+.80*lick)*(.7+.4*tw)*(.10+.95*F)*.92; size*=1.+.5*(1.-lf); } // the fire
  else if(kind<2.5){ float R=182.*hp,h=64.*hp; float r=length(q.xy); p=vec3(q.x*R*1.12,-228.+h*pow(max(0.,1.-r*r),.8)*q.z,-42.+q.y*R*.62*(1.+.5*step(0.,q.y))); float g=.5+.5*sin(seed*80.+u_t*(.5+seed)+p.x*.03); float br=g*g; c*=mix(vec3(.95,.16,.05),vec3(1.9,.86,.24),br*br)*(.12+.62*br)*(.22+.78*F)*(.5+.7*tw)*.62; } // the embers: all coins so far
  else if(kind<3.5){ float u=aux-u_a[2]; float on=F*ss(-.2,.25,u); vec3 P=way(max(u,0.)); float yaw=.34+.9*(1.-ss(0.,1.35,u)); vec3 l=ry(q,yaw); float burn=1.-ss(.0,.75,u); p=P+l*(1.-.45*burn); float near=exp(-length(P-vec3(0.,-150.,-20.))/250.); c*=mix(vec3(1.),vec3(1.9,.62,.2),burn*.8)*(.20+1.5*near*lt+.26)*on*(.75+.35*tw); } // the logs, one for each block
  else if(kind<4.5){ float lf=fract(seed+u_t*(.10+.16*q.z)); float hit=1.+2.6*u_a[3]; p=vec3(q.x*70.+sin(lf*9.+seed*40.)*26.*lf,-170.+lf*(300.+260.*q.z),-40.+q.y*40.+lf*50.*q.y); c*=vec3(1.9,.90,.26)*(1.-lf)*step(fract(seed*17.),.42*hit)*F*(.6+.8*step(.5,fract(seed*5.+u_t*2.))); } // sparks
  else if(kind<5.5){ float d=length((p.xz-vec2(10.,70.))*vec2(.72,1.)); float sh=.72+.28*sin(p.x*.02+u_t*3.)*sin(p.z*.03-u_t*2.2); c*=mix(vec3(.28,.34,.60),vec3(1.65,.74,.26),ss(.0,.7,exp(-d/230.)*2.*lt))*(.10+1.5*exp(-d/190.)*lt*sh)*(.55+.6*tw); } // the floor
  else if(kind<6.5){ float a=-(aux<1.5?u_a[4]:u_a[5]); if(aux>.5&&aux<2.5){ vec3 l=rz(vec3(p.x,p.y,0.),a); p=vec3(l.x,l.y+252.,p.z); } c*=(.34+.60*lt*exp(-max(0.,p.y-60.)/300.))*(.8+.3*tw); } // the clock
  else if(kind<7.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*16.; c*=tw*(.3+.7*F); }
  else { c*=.4+.6*tw; }
}`,
    *build(G) {
      const r = rng(606), n3 = noise3(31), side = () => (r() < 0.5 ? -1 : 1), wide = (w: number) => (r() * 2 - 1) * w;
      const arch = (x: number) => -42 + 30 * Math.sqrt(Math.max(0, 1 - (x / 152) ** 2)), row = (y: number) => Math.floor((y + 230) / 31);
      const put = (x: number, y: number, z: number, k: number) => { const n = n3(x * 0.02, y * 0.02, z * 0.02); G.pt(x, y, z, mul(mix3([0.92, 0.8, 0.72], [0.7, 0.72, 0.86], r() * 0.6), k * (0.55 + 0.8 * n)), 1.5, 0, r(), 0); };
      /** On a joint between two stones: `b` is how many stones to the side, `q` the row. */
      const joint = (b: number, y: number, q: number) => { const fx = b - Math.floor(b), fy = (y + 230) / 31 - q; return Math.min(fx, 1 - fx) < 0.045 || Math.min(fy, 1 - fy) < 0.075; };

      // the breast of stones: joints bright, faces dim
      for (let i = 0; i < 62000; i++) {
        if (i % 2000 === 0) yield;
        const x = wide(252), y = -230 + r() * 316;
        if (Math.abs(x) < 152 && y < arch(x)) continue;
        const q = row(y), b = x / (56 + 9 * Math.sin(q * 1.7)) + ((q % 2) * 0.5 + 0.17 * Math.sin(q * 3.1)), edge = joint(b, y, q);
        if (!edge && r() < 0.45) continue;
        put(x, y, edge ? 1 : 4 + 3 * n3(b, q, 2), edge ? 0.95 : 0.42);
      }
      for (let i = 0; i < 9000; i++) { if (i % 2000 === 0) yield; const s = side(); put(s * 252, -230 + r() * 316, -r() * 60, 0.4); }
      // the opening: its arch, its sides and its back
      for (let i = 0; i < 9000; i++) { if (i % 2000 === 0) yield; const x = wide(152); put(x, arch(x) + r() * 22, 2 + r() * 6, 1.1); }
      for (let i = 0; i < 9000; i++) { if (i % 2000 === 0) yield; const s = side(), z = -r() * 112; put(s * (152 - -z * 0.16), -230 + r() * 190, z, 0.8); }
      for (let i = 0; i < 13000; i++) { if (i % 2000 === 0) yield; const x = wide(132), y = -230 + r() * 230; put(x, y, -112, 0.55); }
      // the shelf, and the chimney going up
      for (let i = 0; i < 15000; i++) {
        if (i % 2000 === 0) yield;
        const x = wide(286), e = r();
        if (e < 0.42) put(x, 86 + r() * 24, 60, r() < 0.3 ? 1.2 : 0.55);
        else if (e < 0.7) put(x, 110, -14 + r() * 74, 0.6);
        else put(x, r() < 0.5 ? 86 : 110, 60 + (r() - 0.5) * 2, 1.7);
      }
      for (let i = 0; i < 26000; i++) {
        if (i % 2000 === 0) yield;
        const x = wide(186), y = 112 + Math.pow(r(), 1.2) * 330, q = row(y), edge = joint(x / 54 + (q % 2) * 0.5, y, q);
        if (!edge && r() < 0.6) continue;
        put(x, y, -16, (edge ? 0.95 : 0.34) * (1 - (y - 112) / 360));
      }
      // the fire in seven tongues, and the embers under it
      for (let i = 0; i < 78000; i++) { if (i % 5000 === 0) yield; const [a, b] = dsc(r, 1); G.pt(a, b, 0, mul([1, 1, 1], 0.13 + 0.2 * r()), 1.7 + 1.1 * r(), 1, r(), Math.floor(r() * 7), a, b, r()); }
      for (let i = 0; i < 24000; i++) { if (i % 5000 === 0) yield; const [a, b] = dsc(r, 1); G.pt(0, 0, 0, mul([1, 1, 1], 0.34 + 0.5 * r()), 1.6 + 1.1 * r(), 2, r(), 0, a, b, 0.35 + 0.65 * Math.pow(r(), 0.4)); }
      // the logs: bark, and the rings at both ends
      for (let k = 0; k < 30; k++) {
        if (k % 4 === 0) yield;
        const R = 15.5 + 2.6 * Math.sin(k * 2.2), L = 48 + 5 * Math.sin(k * 1.3), far = k > 14 ? 0.5 : 1;
        for (let i = 0; i < 620 * far; i++) { const a = r() * 6.2832, st = 0.5 + 0.5 * Math.sin(a * 9 + k); G.pt(0, 0, 0, mul([0.86, 0.5, 0.26], (0.24 + 0.62 * st * st) * (0.7 + 0.5 * Math.max(0, Math.sin(a)))), 1.45, 3, r(), k, Math.cos(a) * R, Math.sin(a) * R, wide(L)); }
        for (let i = 0; i < 460 * far; i++) {
          const m = Math.floor(r() * 4) + 1, edge = r() < 0.4, a = r() * 6.2832, q = edge ? R : R * (m / 4.6) + (r() - 0.5) * 0.9, c: V3 = edge ? [1.5, 0.92, 0.46] : [1.35, 0.92, 0.52];
          G.pt(0, 0, 0, mul(c, 0.72), 1.4, 3, r(), k, Math.cos(a) * q, Math.sin(a) * q, r() < 0.82 ? L : -L);
        }
      }
      yield;
      for (let i = 0; i < 2600; i++) { const [a, b] = dsc(r, 1); G.pt(0, 0, 0, mul([1, 1, 1], 0.6 + 0.6 * r()), 1.5 + 1.2 * r(), 4, r(), 0, a, b, r()); }
      // the boards of the floor
      for (let i = 0; i < 46000; i++) {
        if (i % 5000 === 0) yield;
        const x = wide(1100), z = 20 + Math.pow(r(), 1.25) * 560 - (Math.abs(x) > 262 ? r() * 520 : 0), b = (z + 900) / 44;
        G.pt(x, -232, z, mul([1, 0.92, 0.84], Math.abs(b - Math.round(b)) < 0.05 ? 0.95 : 0.42), 1.45 + 0.5 * r(), 5, r(), 0);
      }
      yield;
      // the clock: two rings, twelve strokes, two hands and what holds them
      for (let i = 0; i < 2600; i++) { const a = r() * 6.2832, out = r() < 0.6, R = out ? 50 : 46; G.pt(Math.cos(a) * R, 252 + Math.sin(a) * R, 2 + r() * 4, mul([1, 0.8, 0.52], out ? 1 : 0.5), 1.5, 6, r(), 0); }
      for (let k = 0; k < 12; k++) for (let i = 0; i < 46; i++) { const a = (k / 12) * 6.2832, R = 37 + r() * (k % 3 ? 5 : 9); G.pt(Math.cos(a) * R, 252 + Math.sin(a) * R, 5, [1.2, 1, 0.72], 1.5, 6, r(), 0); }
      for (let i = 0; i < 360; i++) G.pt((r() - 0.5) * 2.6, r() * 24, 6, [1.3, 1.1, 0.8], 1.6, 6, r(), 1);
      for (let i = 0; i < 460; i++) G.pt((r() - 0.5) * 1.9, r() * 37, 7, [1.3, 1.1, 0.8], 1.5, 6, r(), 2);
      G.pt(0, 252, 7, [0.9, 0.75, 0.5], 8, 6, 0.5, 3);
      // dust in the air, and stars
      for (let i = 0; i < 1700; i++) G.pt(wide(900), -220 + r() * 620, wide(420), mul([1.2, 0.8, 0.46], 0.06 + 0.36 * Math.pow(r(), 4)), 1.3 + r() * 1.4, 7, r(), 0);
      stars(G, r, 8, 1300, { z: 3200, y: 0, h: 2000 });
    },
    state(v, a, set) {
      g.begin(v);
      const { t } = v, f = (t / 3.2) % 1, years = set.years ?? 0;
      a[0] = g.to("fire", (set.fed ?? 1) ? 1 : 0.035, 0.022);
      a[1] = g.to("heap", set.heap ?? 0.6, 0.06);
      a[2] = sm(0.45, 1, f); // how far the logs have come on
      a[3] = Math.exp(-7 * f); // the sparks where one has fallen
      a[4] = g.to("hours", t * 0.02 + years * 0.12, 0.05);
      a[5] = g.to("minutes", t * 0.24 + years * 1.44, 0.05);
      return {
        exp: 1.05, ap: 1.5, focus: 1030, fog: [1900, 3600], bloom: 1,
        cam: { ...cam, yaw: -0.16 + Math.sin(t * 0.05) * 0.08 },
        glow: [[0.62, 0.68, 1.1, 1.7, [0.115 * a[0] + 0.004, 0.044 * a[0] + 0.004, 0.012]], [0.62, 0.94, 2, 2.6, [0.05 * a[0] + 0.004, 0.022 * a[0] + 0.004, 0.01]], [0.62, 0.24, 1.4, 1.4, [0.012, 0.012, 0.026]]],
        bg: [0.0072, 0.0062, 0.0096],
      };
    },
  };
};
