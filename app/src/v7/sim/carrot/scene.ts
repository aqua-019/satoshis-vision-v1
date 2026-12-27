/**
 * The keyhole: a wall with a keyhole in it, and coins on the floor behind you. The key decides how much light
 * comes through. Ported from docs/v7-mockups/pages/src/sims/55-carrot.js. The data say how many keys there are.
 * From the page come `set.lv` (what the key sees: 0 nothing, 1 what came in, 2 everything, 3 and it can spend)
 * and `set.at` (its number, from 0 on: it has one tooth more than that). Where there are more keys than in the
 * mockup, some lie between: each of them opens the wall a little further, and a heap is lit or it is not.
 */
import { Camera } from "@/stage/camera";
import { clamp, mul, noise3, rng } from "@/stage/geo";
import type { Scene, V3 } from "@/stage/types";
import { GX, glide } from "../gx";
import { lcg } from "../random";
import { hole, tooth } from "./keyhole";

export default (): Scene<{ levels: number }> => {
  const g = glide(), cam = Camera({ yaw: 0.36, pitch: 0.115, d: 880, tx: 10, ty: 70, tz: 0, fov: 44, ox: 0.17, oy: -0.02 });
  /** Before each of the three heaps, on the floor: what came in, change, and what was spent. */
  let heaps: V3[] = [], lk = 0;
  /** Its name is there from the middle of the time on in which it fades in in the mockup. */
  const by = (i: number) => () => (lk > (i ? 1.5 : 0.5) ? heaps[i] ?? null : null);
  return {
    cap: 330000,
    still: 8,
    cam,
    glsl: GX + `
float hole(vec2 x,float g){ x/=max(g,.02); float a=length(x-vec2(0.,44.))-50.; float w=mix(20.,40.,ss(10.,-96.,x.y)); float b=max(abs(x.x)-w,max(x.y-24.,-96.-x.y)); return min(a,b)*g; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),lv=u_a[0],g=u_a[1]; const vec3 KH=vec3(0.,150.,-250.); vec3 LC=vec3(.46,1.45,.92);
  if(kind<.5){ float d=hole(p.xy-KH.xy,g); float in_=step(d,0.); float rim=exp(-max(d,0.)/9.)*1.7+exp(-max(d,0.)/70.)*.30; c=(c*(.40+.26*tw)+LC*rim*(.5+.5*tw)*.7)*(1.-in_); } // the wall
  else if(kind<1.5){ vec2 x=p.xy; float a=q.x; vec2 h=vec2(cos(a),sin(a)); vec2 e=q.y<.5?vec2(0.,44.)+h*50.*sqrt(q.z):vec2((q.z*2.-1.)*mix(20.,40.,ss(10.,-96.,q.x*19.1-96.)),q.x*19.1-96.); p=KH+vec3(e*g,-6.+p.z*3.); c*=LC*(.8+.5*tw)*1.3; } // the light in the keyhole
  else if(kind<2.5){ float f=pow(fract(seed*7.3+u_t*.028*(1.+seed)),.8); vec2 e=q.xy; vec3 S=KH+vec3(e*g,0.); vec3 D=normalize(vec3(e.x*.0046+.02,-.235+e.y*.0032,1.)); vec3 P=S+D*f*900.; if(P.y<-126.)P.y=-126.+h1(seed*3.)*2.; p=P+vec3(sin(u_t+seed*30.),cos(u_t*.8+seed*20.),0.)*3.; c*=LC*(.5+.6*tw)*exp(-f*1.5)*(.35+.65*g)*ss(0.,.04,f); } // the beam
  else if(kind<3.5){ float d=length((p.xz-vec2(20.,110.))*vec2(1.,.62)); float lit=exp(-pow(max(0.,abs(p.x-(p.z+250.)*.02)-(40.+(p.z+250.)*.30)*g)/46.,2.))*ss(-250.,-120.,p.z)*(1.-ss(200.,640.,p.z)); float gr=step(.93,fract(p.x/54.))+step(.93,fract(p.z/54.)); c=c*(.30+.3*tw)*exp(-d/560.)*(1.+gr*1.2)+LC*lit*(.05+.18*gr+.10*tw)*(.3+.7*g); } // the floor
  else if(kind<4.5){ float ty=q.x,need=ty<.5?1.:2.; float vis=ss(need-.6,need,lv); float up=ss(2.4,3.,lv); vec3 B=vec3(q.y,-126.,q.z); float R=p.z; float a=u_t*(.3+.5*fract(aux*.37))*up+aux*1.7; float x=p.x,y=p.y; vec3 l=ry(vec3(x,y+R,0.),mix(aux*.9,a,1.)); l.y+=up*(16.+9.*sin(u_t*1.3+aux)); vec3 K=ty<.5?vec3(.52,1.6,.94):ty<1.5?vec3(1.05,.78,1.75):vec3(1.7,.40,.46); p=B+l; c=c*mix(vec3(.20,.24,.36)*.55,K*(.9+.4*tw),vis); } // coins on the floor
  else if(kind<5.5){ float n=q.x,k=u_a[2]; float on=n<.5?1.:step(n,k+1.02); vec3 l=p; if(n>.5)l*=on; l=ry(rz(l,.10*sin(u_t*.7)),.55+.35*sin(u_t*.45)); p=l*1.12+vec3(-246.,96.+7.*sin(u_t*.9),150.); vec3 K=n<.5?vec3(1.45,.98,.52):mix(vec3(1.45,.98,.52),vec3(.6,1.7,1.),gs(n-k-1.,.4)); c*=K*(.40+.26*tw)*on; } // the key
  else if(kind<6.5){ float on=.35+.65*gs(fract(u_t*.16-aux/14.),.10); c*=vec3(1.5,.95,.5)*on*(.6+.4*tw); } // new addresses: any key can make them
  else if(kind<7.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*14.; c*=tw*(1.+1.6*g*exp(-abs(p.x)/150.)); }
  else { c*=.4+.6*tw; }
}`,
    *build(G, { levels }) {
      const r = rng(44), n3 = noise3(8);
      for (let i = 0; i < 92000; i++) {
        if (i % 2000 === 0) yield; // its noise is slow at first
        const x = (r() + r() - 1) * 900, y = -126 + r() * 560, px = ((x % 118) + 118) % 118, py = (y + 126) % 94, seam = px < 3 || py < 3, rivet = Math.hypot(px - 12, py - 12) < 3.2 || Math.hypot(px - 106, py - 82) < 3.2;
        const b = (rivet ? 1.1 : seam ? 0.55 : 0.14 + 0.3 * n3(x * 0.02, y * 0.02, 1)) * Math.exp(-Math.abs(x) / 620);
        G.pt(x, y, -250 + (rivet ? 4 : 0) + (seam ? -3 : 0), mul([0.42, 0.58, 0.62], b), 1.5, 0, r(), 0);
      }
      // the plate round the keyhole
      for (let k = 0; k < 5; k++) {
        yield;
        for (let i = 0; i < 2600; i++) {
          const a = r() * 6.2832, R = k < 3 ? [74, 92, 112][k] : 0;
          if (k < 3) G.pt(Math.cos(a) * R, 194 + Math.sin(a) * R, -245, mul([1, 0.8, 0.5], 0.42 + 0.3 * r()), 1.45, 0, r(), 0);
          else { const s = k === 3 ? -1 : 1, f = r(); G.pt(s * (62 + 14 * f + (r() - 0.5) * 4), 130 - f * 110, -245, mul([1, 0.8, 0.5], 0.4 + 0.3 * r()), 1.45, 0, r(), 0); }
        }
      }
      yield;
      for (let i = 0; i < 7000; i++) { if (i === 5000) yield; const c = r() < 0.45; G.pt(0, 0, r() * 2 - 1, [0.62, 0.62, 0.62], 1.8, 1, r(), 0, c ? r() * 6.2832 : r() * 6.2, c ? 0 : 1, r()); }
      G.pt(0, 0, 0, [0.3, 0.3, 0.3], 150, 1, 0.5, 0, 0, 0, 0);
      for (let i = 0; i < 52000; i++) {
        if (i % 5000 === 0) yield;
        let x: number, y: number;
        if (r() < 0.52) { const a = r() * 6.2832, R = 50 * Math.sqrt(r()); x = Math.cos(a) * R; y = 44 + Math.sin(a) * R; }
        else { y = -96 + r() * 120; const w = 20 + 20 * clamp((10 - y) / 106); x = (r() * 2 - 1) * w; }
        G.pt(0, 0, 0, mul([1, 1, 1], 0.12 + 0.22 * r()), 1.4 + 0.7 * r(), 2, r(), 0, x, y, 0);
      }
      for (let i = 0; i < 52000; i++) {
        if (i % 5000 === 0) yield;
        const z = 560 - 820 * r(), x = (r() * 2 - 1) * (560 + (560 - z) * 0.3);
        G.pt(x, -128, z, mul([0.34, 0.5, 0.52], 0.4 + 0.5 * r()), 1.5, 3, r(), 0);
      }
      // thirty coins: what came in, change, and what was spent
      const R0 = lcg(515);
      for (let i = 0; i < 9; i++) R0();
      const spots: V3[] = [];
      let n = 0;
      for (const [ty, many] of [14, 8, 8].entries()) {
        let mean = 0, front = -Infinity;
        for (let k = 0; k < many; k++) {
          if (k % 7 === 0) yield;
          const line = Math.floor(k / 4), x = [-150, 56, 190][ty] + (k % 4) * (ty ? 36 : 46) + R0() * 16 - 8, z = [10, -30, 20][ty] + line * (ty ? 74 : 62) + R0() * 18, R = 9 + R0() * 11;
          mean += x / many; front = Math.max(front, z);
          for (let i = 0; i < 620; i++) {
            const e = r() < 0.42, a = r() * 6.2832, q = e ? R * (0.93 + 0.07 * r()) : Math.sqrt(r()) * R * 0.9;
            if (ty === 2 && !e && r() < 0.8) continue; // one that was spent is hollow
            G.pt(Math.cos(a) * q, Math.sin(a) * q, R, mul([1, 1, 1], e ? 0.72 : 0.3), 1.4, 4, r(), n, ty, x, z);
          }
          G.pt(0, 0, R, [0.16, 0.16, 0.16], R * 4, 4, 0.5, n, ty, x, z);
          n++;
        }
        spots.push([mean, -150, front + 34]);
      }
      heaps = spots;
      // the key: its bow with three holes, the shaft with three rings, and the teeth
      const part = function* (many: number, k: number, f: () => readonly [number, number, number, number]) { for (let i = 0; i < many; i++) { if (i % 3500 === 0) yield; const v = f(); G.pt(v[0], v[1], v[2], mul([1, 1, 1], v[3]), 1.45, 5, r(), 0, k, 0, 0); } };
      yield* part(7000, 0, () => { const a = r() * 6.2832, b = r() * 6.2832, R = 40 + 8 * Math.cos(b); return [-96 + Math.cos(a) * R, Math.sin(a) * R, 8 * Math.sin(b), 0.35 + 0.7 * Math.max(0, Math.cos(b) * 0.4 + Math.sin(a) * 0.6)]; });
      for (const s of [0, 1, 2]) yield* part(900, 0, () => { const a = r() * 6.2832, b = s * 2.094 + 0.5; return [-96 + Math.cos(b) * 16 + Math.cos(a) * 11, Math.sin(b) * 16 + Math.sin(a) * 11, (r() - 0.5) * 5, 0.55]; });
      yield* part(7000, 0, () => { const a = r() * 6.2832, x = -52 + r() * 172; return [x, Math.cos(a) * 7.5, Math.sin(a) * 7.5, 0.3 + 0.65 * Math.max(0, Math.cos(a - 0.6))]; });
      for (const x of [-46, -36, 112]) yield* part(900, 0, () => { const a = r() * 6.2832; return [x + (r() - 0.5) * 5, Math.cos(a) * 11, Math.sin(a) * 11, 0.6]; });
      // without levels it is the mockup's key
      const teeth = levels || 4;
      for (let k = 1; k <= teeth; k++) { const [at, half, long] = tooth(k, teeth); yield* part(1700, k, () => { const f = Math.floor(r() * 3), x = r() * 2 - 1, y = r(), z = r() * 2 - 1; return [at + x * half, -8 - y * long, z * 4, f === 0 ? 0.85 : 0.45]; }); }
      yield;
      // new addresses, as plates on the wall
      for (let k = 0; k < 14; k++) {
        const s = k % 2 ? 1 : -1, x = s * (196 + (Math.floor(k / 2) % 4) * 70), y = 250 - Math.floor(k / 8) * 74;
        for (let i = 0; i < 260; i++) { const t = r() * 4, u = r() * 2 - 1; G.pt(x + (t < 2 ? u * 22 : t < 3 ? -22 : 22), y + (t < 1 ? -6 : t < 2 ? 6 : u * 6), -244, [0.62, 0.62, 0.62], 1.5, 6, r(), k); }
        G.pt(x, y, -240, [0.1, 0.1, 0.1], 70, 6, 0.5, k);
      }
      for (let i = 0; i < 2600; i++) G.pt((r() * 2 - 1) * 700, -110 + r() * 470, -220 + r() * 760, mul([0.62, 1, 0.84], 0.1 + 0.42 * Math.pow(r(), 4)), 1.4 + r() * 1.6, 7, r(), 0);
    },
    state(v, a, set) {
      const { lv = 1, at = 1 } = set;
      g.begin(v);
      lk = a[0] = g.to("lv", Math.round(lv), 0.07);
      const wide = a[1] = g.to("hole", hole(lv), 0.06), k = 0.4 + 0.6 * wide;
      a[2] = g.to("at", at, 0.07);
      return {
        cam: { ...cam, yaw: 0.36 + Math.sin(v.t * 0.06) * 0.06, pitch: 0.115 + Math.sin(v.t * 0.045) * 0.018 },
        exp: 1.05, ap: 1.9, focus: 800, fog: [2000, 3600], bloom: 1, bg: [0.006, 0.0076, 0.0112],
        glow: [[0.62, 0.42, 2.2, 1.4, [0.012 * k, 0.048 * k, 0.036 * k]], [0.42, 0.62, 2.8, 1.8, [0.04, 0.028, 0.014]]],
      };
    },
    /** Where the names of the heaps hang, once the key sees them. */
    places: { in: by(0), change: by(1), spent: by(2) },
  };
};
