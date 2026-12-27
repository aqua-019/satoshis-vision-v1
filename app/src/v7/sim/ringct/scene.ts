/**
 * Assembly line: boxes on a belt under five gates. What goes in can be read by anybody, what comes out
 * by nobody. Ported from docs/v7-mockups/pages/src/sims/20-ringct.js. From the page come `set.at` (0 the
 * whole line, 1 to 5 a gate) and, as its data, the amount that the boxes carry.
 */
import { Camera } from "@/stage/camera";
import { glyph, hexl, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { GX, glide } from "../gx";

/** Where the camera stands for the whole line and for each gate: yaw, pitch, distance, and the point that it looks at. */
const STAND = [[-.66, .25, 1060, 40, 20], [-.86, .20, 520, -430, 70], [-.80, .17, 540, -215, 72], [-.74, .22, 540, 0, 66], [-.70, .17, 540, 215, 70], [-.62, .19, 560, 430, 78]];
const GATES = ["#FFC46B", "#B99BFF", "#6FE8C4", "#8CFFB8", "#F5EFE6"].map((h) => hexl(h, 1.5));
/** The mist behind the first gate is made of these digits, whatever the amount was. */
const MIST = "12.5";
/** What a grain of an amount is for: both, only the digits before the gate, only the mist behind it. */
const BOTH = 0, DIGITS = 1, BEHIND = 2;

function write(G: Geo, r: () => number, says: string, k: number, side: number, use: number): void {
  const W = says.length;
  [...says].forEach((ch, j) => {
    for (const [x, y, a] of glyph(ch, 30)) for (let q = 0; q < 2; q++) {
      G.pt((j - (W - 1) / 2) * (56 / W) * 1.05 + x * (88 / W) + (r() - .5) * .8, y * (88 / W) * 1.05, (q - .5) * 7, [a * .8, a * .8, a * .8], 1.35, 1, r(), k, side, 1, use);
    }
  });
}

export default (): Scene<string> => {
  const g = glide(), cam = Camera({ yaw: -.62, pitch: .24, d: 1080, tx: 40, ty: 16, tz: 0, fov: 41, ox: .20, oy: -.06 });
  return {
    cap: 160000,
    still: 8,
    cam,
    glsl: GX + `
float gx(float i){ return -430.+i*215.; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=twk(seed),T=u_t*46.+54.; float fo=u_a[0];
  if(kind<.5){ float s=mod(p.x-T+4000.,43.); float edge=q.x; c*=(.34+.34*tw)*(edge>.5?1.6:(.55+1.1*gs(s-21.5,5.))); c*=1.-ss(620.,1000.,abs(p.x)); } // the belt
  else if(kind<1.5){ float X=mod(aux*430.+T,1720.)-860.; float ph=X; float two=ss(-20.,70.,ph); float side=q.x; vec3 l=p; float bs=mix(1.,.74,two); l*=bs; l.z+=side*two*46.; float seal=ss(gx(4.)-20.,gx(4.)+50.,ph);
     float part=q.y; float hid=ss(gx(0.)-34.,gx(0.)+30.,ph); float vis=1.-ss(640.,850.,abs(X));
     if(part<.5){ vec3 K=mix(vec3(1.5,.86,.36),vec3(.78,.62,1.35),hid); K=mix(K,vec3(.62,1.5,.92),seal*.75); c*=K*(.60+.4*tw)*(1.+seal*.4); if(side>0.&&two<.02)c*=.0; } // the edges and faces of a box
     else if(part<1.5){ float d=hid; l+=vec3(h1(seed*7.)-.5,h1(seed*11.)-.5,h1(seed*17.)-.5)*d*vec3(58.,50.,58.)*bs; l.y+=sin(u_t*1.4+seed*30.)*4.*d; c*=mix(vec3(2.0,1.10,.42)*(1.-step(.5,side)),vec3(.62,.46,1.25)*.62*step(two*.5,h1(seed*3.)),d)*(.8+.3*tw); c*=q.z<.5?1.:q.z<1.5?1.-d:d; if(side>0.&&two<.02)c*=0.; } // the amount in it, and the mist that it becomes
     else { float on=ss(gx(1.)-70.,gx(1.)+40.,ph)*(1.-ss(gx(4.)-10.,gx(4.)+60.,ph)); float a=q.z*.4189+u_t*.35; float R=mix(150.,74.,on); l=p*.36*(1.-.2*two)+vec3(cos(a)*R*.62,34.+sin(a)*R*.80,sin(a)*16.); if(side>0.)c*=0.; c*=vec3(.80,.62,1.42)*on*(1.25+.8*tw); } // fifteen strangers around it
     p=l+vec3(X,38.,0.); c*=vis; size*=1.+.2*seal; }
  else if(kind<2.5){ float n=aux; float d=1e3; for(int i=0;i<4;i++){ float X=mod(float(i)*430.+T,1720.)-860.; d=min(d,abs(X-gx(n))); } float w=exp(-d*d/2600.); float f=gs(fo-n-1.,.4); c*=(.50+.32*tw)*(1.+1.5*w+1.0*f); p+=vec3(gx(n),0.,0.); } // the gates
  else if(kind<3.5){ float n=aux; float d=1e3; for(int i=0;i<4;i++){ float X=mod(float(i)*430.+T,1720.)-860.; if(abs(X-gx(n))<abs(d)){d=X-gx(n);} } float w=exp(-d*d/2600.); float f=fract(seed*3.7+u_t*(.8+seed)); vec3 A=vec3(gx(n),158.,q.z*8.),B=vec3(gx(n)+d*.9,40.+q.y*24.,q.z*30.); p=mix(A,B,f)+q*5.*f; c*=w*(1.-f*.5)*1.7*tw; } // light that falls from a gate on the box under it
  else if(kind<4.5){ float d=length(p.xz*vec2(.6,1.)); float w=0.; for(int i=0;i<5;i++){ float e=(p.x-gx(float(i)))/70.; w+=exp(-e*e-p.z*p.z/16000.); } c=c*(.5+.4*tw)*exp(-d/620.)*2.2+c*w*2.6; } // the floor
  else if(kind<5.5){ p+=vec3(sin(u_t*.10+seed*40.),cos(u_t*.08+seed*31.),sin(u_t*.09+seed*17.))*18.; c*=tw; }
  else { c*=(.5+.4*tw); }
}`,
    *build(G, amount) {
      const r = rng(12);
      // a letter takes its while when it is drawn for the first time, so each has a slice of its own
      for (const ch of new Set(MIST + amount)) { glyph(ch, 30); yield; }
      for (let i = 0; i < 34000; i++) {
        const x = (r() * 2 - 1) * 1000, t = r();
        if (t < .80) G.pt(x, 1.5, (r() * 2 - 1) * 66, [.34, .36, .56], 1.35, 0, r(), 0, 0);
        else { const s = r() < .5 ? -1 : 1; G.pt(x, r() * 9 - 3, s * (69 + r() * 3), [.50, .46, .72], 1.4, 0, r(), 0, 1); }
        if (i % 2500 === 0) yield;
      }
      // four boxes, each drawn twice: the second one shows after the third gate
      for (let k = 0; k < 4; k++) for (const side of [-1, 1]) {
        const S = 33;
        const edge = (a: V3, b: V3, n: number, br: number) => { for (let i = 0; i < n; i++) { const f = r(); G.pt(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, [br, br, br], 1.5, 1, r(), k, side, 0, 0); } };
        for (const y of [-1, 1]) for (const z of [-1, 1]) {
          edge([-S, y * S, z * S], [S, y * S, z * S], 150, .85); edge([y * S, -S, z * S], [y * S, S, z * S], 150, .85); edge([y * S, z * S, -S], [y * S, z * S, S], 150, .85);
        }
        yield;
        for (let i = 0; i < 1100; i++) {
          const f = Math.floor(r() * 6), u = (r() * 2 - 1) * S, v = (r() * 2 - 1) * S, s = f % 2 ? S : -S, [x, y, z] = f < 2 ? [u, v, s] : f < 4 ? [s, u, v] : [u, s, v];
          G.pt(x, y, z, [.17, .17, .17], 1.3, 1, r(), k, side, 0, 0);
        }
        // another amount has other digits, and nothing else of the picture moves
        write(G, r, MIST, k, side, amount === MIST ? BOTH : BEHIND);
        if (amount !== MIST && side < 0) write(G, rng(k), amount, k, side, DIGITS);
        for (let i = 0; i < 700; i++) G.pt((r() - .5) * 50, (r() - .5) * 20, (r() - .5) * 50, [.0014, .0014, .0014], 1.3, 1, r(), k, side, 1, 0);
        if (side < 0) for (let o = 0; o < 15; o++) {
          for (let i = 0; i < 64; i++) {
            const a = Math.floor(r() * 3), at = (t: number) => (t === a ? (r() * 2 - 1) * S : r() < .5 ? -S : S);
            G.pt(at(0), at(1), at(2), [.62, .62, .62], 1.4, 1, r(), k, side, 2, o);
          }
          G.pt(0, 0, 0, [.5, .5, .5], 9, 1, .5, k, side, 2, o);
        }
        yield;
      }
      // five gates, each with its own form
      for (const [n, c] of GATES.entries()) {
        const P = (x: number, y: number, z: number, b = .7, s = 1.5) => G.pt(x, y, z, mul(c, b), s, 2, r(), n);
        for (let i = 0; i < 5200; i++) {
          if (i % 2500 === 0) yield;
          const f = r(), j = (r() - .5) * 9;
          if (n === 4 || n === 1) { const a = f * Math.PI * (n === 1 ? 2 : 1), R = n === 1 ? 104 : 112; P(j, (n === 1 ? 62 : 10) + Math.sin(a) * R * (n === 1 ? .98 : 1.36), Math.cos(a) * R, .5 + .4 * r()); }
          else if (f < .32) P(j, f / .32 * 168, -100 + (r() - .5) * 7);
          else if (f < .64) P(j, (f - .32) / .32 * 168, 100 + (r() - .5) * 7);
          else P(j, 168 + (r() - .5) * 7, (f - .64) / .36 * 200 - 100);
        }
        yield;
        for (let i = 0; i < 900; i++) {
          const a = r() * 6.283;
          if (n === 0) P((r() - .5) * 26, 158 + (r() - .5) * 24, (r() - .5) * 34, .55);
          else if (n === 2) P((r() - .5) * 14, 150 - r() * 26, (r() < .5 ? -1 : 1) * (34 + r() * 22), .6);
          else if (n === 3) P((r() - .5) * 2, 20 + r() * 140, (r() * 2 - 1) * 96, .10, 1.2);
          else if (n === 4) P(Math.cos(a) * 24, 164 + Math.sin(a) * 24, (r() - .5) * 12, .7);
          else P(0, 62 + Math.sin(a) * 86, Math.cos(a) * 86, .32, 1.2);
        }
        for (let i = 0; i < 1700; i++) G.pt(0, 0, 0, mul(c, .62), 1.5, 3, r(), n, (r() - .5) * 2, (r() - .5) * 2, (r() - .5) * 2);
        G.pt(0, 166, 0, mul(c, .10), 150, 2, .5, n);
        yield;
      }
      for (let i = 0; i < 30000; i++) {
        if (i % 2500 === 0) yield;
        const x = (r() * 2 - 1) * 1300, z = (r() * 2 - 1) * 820 - 60;
        if (Math.abs(z) < 74) continue;
        G.pt(x, -26 + (r() - .5) * 2, z, mul([.30, .30, .56], .20 + .22 * r()), 1.5, 4, r(), 0);
      }
      for (let k = 0; k < 16; k++) {
        const s = k % 2 ? 1 : -1, x = -1100 + Math.floor(k / 2) * 320;
        for (let i = 0; i < 620; i++) { const a = r() * 6.283; G.pt(x + Math.cos(a) * 13, -26 + r() * 620, s * 430 - 140 + Math.sin(a) * 13, mul([.34, .32, .62], .16 + .22 * r()), 1.5, 6, r(), 0); }
        if (k % 4 === 3) yield;
      }
      for (let i = 0; i < 2600; i++) G.pt((r() * 2 - 1) * 1100, r() * 480, (r() * 2 - 1) * 560, mul([.62, .56, 1], .12 + .5 * Math.pow(r(), 4)), 1.4 + r() * 1.6, 5, r(), 0);
    },
    state(v, a, set) {
      g.begin(v);
      const at = set.at ?? 0, [yaw, pitch, d, tx, ty] = STAND[at].map((x, i) => g.to("cam" + i, x, .05));
      a[0] = g.to("at", at, .10);
      return {
        cam: { ...cam, yaw: yaw + Math.sin(v.t * .07) * .05, pitch, d, tx, ty },
        exp: 1.06, ap: at ? 3.2 : 1.8, focus: d, fog: [2200, 3900], bloom: .96, bg: [.0072, .0074, .0150],
        glow: [[.62, .46, 1.7, 1.8, [.036, .026, .066]], [.30, .60, 2.2, 2, [.040, .022, .010]]],
      };
    },
  };
};
