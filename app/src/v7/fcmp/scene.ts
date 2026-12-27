/**
 * FCMP++: the lights of a ring over a sea of outputs, and the tree that stands on all of them.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/10-fcmp.js. How many lights and dots there are comes from the page.
 */
import { mul, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { L, body } from "./body";

const glsl = `
float wave(vec2 q){return sin(q.x*.0062+u_t*.35)*9.+sin(q.y*.0083-u_t*.28+q.x*.002)*7.+sin((q.x+q.y)*.0171+u_t*.6)*2.6;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float full=u_m.x, tw=.72+.5*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<.5){ p.y+=wave(p.xz); float r=length(p.xz-vec2(180.,-140.)); float ring=gs(r-u_n.x,95.)*full;           // the sea
    float sp=pow(fract(seed*91.7),14.); c*=(.30+.70*full)*(.55+.6*tw+4.6*sp*tw)+vec3(1.6,1.25,2.1)*ring*.55; size*=1.+sp*1.3; }
  else if(kind<1.5){ float f=aux, a=fract(u_t*.105+seed), pu=gs(f-a,.035)+.45*gs(f-a+.06,.06); c*=(.16+.84*full)*(.52+.35*f)+vec3(2.6,2.1,3.2)*pu*(.35+.65*full); } // the tree's branches, light climbs
  else if(kind<2.5){ float b=.5+.5*sin(u_t*1.4+seed*20.); c*=(.22+.78*full)*(.7+.5*b); }                              // its knots
  else if(kind<3.5){ vec3 d=p-q; float k=clamp(u_m.y*1.5-fract(seed*3.1)*.5,0.,1.); k=k*k*(3.-2.*k);                  // the lights of the ring, they fall into the sea
    vec3 land=vec3(p.x*3.1+(fract(seed*17.3)-.5)*900.+500.,0.,(fract(seed*37.7)-.5)*1500.-300.); land.y=wave(land.xz)+3.;
    float br=1.+.13*sin(u_t*1.7+floor(aux)*.9); p=q+d*br; p=mix(p,land,k); p.y+=sin(k*3.1416)*110.*fract(seed*5.7);
    c=mix(c*(.75+.5*tw),vec3(.42,.30,.95)*.5,k); }
  else if(kind<4.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*26.; c*=tw; }         // dust
  else { float b=.8+.2*sin(u_t*2.1); c*=(.25+.75*full)*b+1.6*u_m.z; size*=1.+.3*u_m.z; }                              // the root
}`;

/** The ring stands in front of the sea. */
const RC: V3 = [-128, 196, 560], RR = 86;

/** So many outputs a spend hides among today, 0 leaves the ring out. And so many dots the sea has. */
export interface Data { readonly ring: number; readonly dots: number }

function* build(G: Geo, { ring, dots }: Data) {
  const r = rng(7);
  yield* body(G, r, dots);
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * 6.283 - 1.571, cx = RC[0] + Math.cos(a) * RR, cy = RC[1] + Math.sin(a) * RR, cz = RC[2] + Math.cos(a) * 18;
    for (let j = 0; j < 1500; j++) {
      const v = r() * 6.283, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), sp = j % 3 === 0;
      const R = sp ? 3 + Math.pow(r(), 0.6) * 14 : 2.4 + Math.pow(r(), 1.6) * 8, qa = sp ? (Math.round((v / 6.283) * 26) / 26) * 6.283 : v;
      G.pt(cx + Math.cos(qa) * q * R, cy + Math.sin(qa) * q * R, cz + h * R, mul([1.25, 0.66, 0.25], sp ? 0.42 * (1 - (R - 3) / 18) : 0.5), 0.85, 3, r(), i + 0.5, cx, cy, cz);
    }
    G.pt(cx, cy, cz, [2.4, 1.5, 0.8], 9, 3, r(), i + 0.5, cx, cy, cz);
    yield;
  }
  if (ring) for (let i = 0; i < 1500; i++) {
    const a = (i / 1500) * 6.283, x = RC[0] + Math.cos(a) * RR, y = RC[1] + Math.sin(a) * RR, z = RC[2] + Math.cos(a) * 18;
    G.pt(x, y, z, [0.75, 0.34, 0.1], 0.8, 3, r(), 0.5, x, y, z);
  }
  for (let i = 0; i < 2600; i++) G.pt((r() * 2 - 1) * 1500, r() * 820 + 20, r() * 2300 - 1700, mul(L, 0.12 + 0.3 * Math.pow(r(), 6)), 1.1 + r() * 1.6, 4, r());
}

/** `mode`: 0 plays both, 1 shows today, 2 shows FCMP++. */
export default (): Scene<Data> => {
  let fall = 0, there = true;
  const cam = { yaw: 0, pitch: 0.135, d: 1500, tx: 60, ty: 215, tz: -60, fov: 34, ox: 0, oy: 0 };
  return {
    cap: 330000, still: 8, cam, glsl, build,
    state({ t }, a, { mode = 0 }, { ring }) {
      const u = (t % 24) / 24, full = mode ? mode - 1 : sm(0.07, 0.24, u) - sm(0.9, 1, u);
      fall = mode ? mode - 1 : sm(0.44, 0.68, u) - sm(0.93, 1, u); there = ring > 0;
      a[56] = full; a[57] = fall; a[58] = Math.exp(-((((u - 0.76) * 24) / 0.9) ** 2)); a[60] = (t * 150) % 1900;
      return {
        exp: 1.2, ap: 9, focus: 1180, fog: [1900, 4300], bloom: 1.05,
        cam: { ...cam, yaw: Math.sin(t * 0.07) * 0.05, pitch: 0.135 + Math.sin(t * 0.05) * 0.012 },
        glow: [[0.6, 0.56, 3.2, 3.2, [0.018, 0.012, 0.05]], [0.6, 0.14, 8, 1, [0.04, 0.026, 0.075]], [0.22, 0.64, 16, 1, [0.05, 0.022, 0.006]]],
        bg: [0.015, 0.0135, 0.0225],
      };
    },
    places: {
      // for the still: the middle of the ring, and a point of it
      middle: () => RC, edge: () => [RC[0], RC[1] + RR, RC[2]],
      ring: () => (there && fall < 0.4 ? [-128 - 86 * 0.92, 196 - 86 * 0.38, 560 - 16] : null),
      root: () => [212, 566, -140],
      sea: () => [560, 6, 250],
    },
  };
};
