/**
 * Carrot: the door of a vault. Each key shows a little more of what is inside: the slot, the keyhole, the glass, the open door.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/50-carrot.js. How many keys there are comes from the page.
 */
import { mul, noise3, rng, sm } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { VC, VY, door, frame, inHole } from "./body";
import { STILL, TURN, levelAt, type Levels } from "./level";

const glsl = `
const vec3 VC=vec3(${VC});
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  // u_m: slot, keyhole, glass, open   u_n.x: turn of the wheel
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo, slot=u_m.x,key=u_m.y,glass=u_m.z,open=u_m.w; float ang=open*1.12;
  vec3 H=vec3(VC.x+262.,VC.y,14.);                                                         // the hinge
  if(kind<2.5){ vec3 d=p-VC, n=q; if(kind>.5&&kind<1.5){ d.xy=rot(u_n.x)*d.xy; n.xy=rot(u_n.x)*n.xy; }           // the door and its wheel
    vec3 h=VC+d-H; h.xz=rot(ang)*h.xz; n.xz=rot(ang)*n.xz; p=H+h; vec3 E=normalize(u_eye-p), L=normalize(vec3(-.55,.70,.62)), Hf=normalize(L+E);
    float a=atan(d.y,d.x), f=max(0.,dot(n,E)), br=pow(abs(cos(a-1.05-u_t*.02)),14.)+.55*pow(abs(cos(a+.45)),22.), sp=pow(max(0.,dot(n,Hf)),26.), rim=pow(max(0.,1.-f),3.);
    float leak=gs(length(d.xy),70.)*key; c*=(.10+.55*f*max(0.,dot(n,L))+.95*br*aux+2.3*sp*(1.-aux)+.6*rim*(1.-aux))*(1.-.62*glass)+vec3(.30,.85,1.15)*(leak*.55+.16*glass*(1.-f*.6)); }
  else if(kind<3.5){ float e=max(key*.95,max(glass*.7,open)); c*=(.05+1.45*e)*tw; vec3 h=p-H; h.xz=rot(ang)*h.xz; p=H+h; }              // the keyhole itself
  else if(kind<4.5){ float dust=.35+.9*pow(max(0.,.5+.5*sin(p.x*.021+p.y*.017+u_t*.5+seed*8.)),2.); c*=key*(1.-open)*dust*tw*pow(max(0.,1.-aux*.72),1.2)*2.5; }            // the beam
  else if(kind<5.5){ float vis=aux>.5?max(key*.75,max(glass,open)):max(glass,open); p.y+=sin(u_t*.7+seed*30.)*3.; vec3 d=p-q; d.xz=rot(u_t*(.35+.5*fract(seed*3.7))+seed*20.)*d.xz; p=q+d; vec3 n=normalize(vec3(sin(u_t*.35+seed*20.),.2,cos(u_t*.35+seed*20.))); c*=vis*(.55+1.5*pow(abs(n.z),6.))*(.75+.35*tw); }   // the coins
  else if(kind<6.5){ float vis=max(glass,open)*.9+key*.13; c*=vis*(.4+.6*fract(seed*7.7)); }                                                                // the room behind
  else if(kind<7.5){ c*=(key*(1.-open)*2.2+open*2.4+glass*.45)*(1.-smoothstep(0.,1.,aux))*tw; }             // light on the floor
  else if(kind<8.5){ float g=gs(length(p.xy-VC.xy)-262.,120.); c*=.55+vec3(.4,1.,1.35)*g*(key*.35+glass*.7+open*1.5); }                // the wall
  else if(kind<9.5){ float f=fract(u_t*.10+seed); vec3 b=VC+vec3(0.,0.,40.), m=mix(q,b,.5)+vec3(0.,120.*(fract(seed*5.3)-.3),120.), o=p-q; p=bez(q,m,b,f)+o*(1.-.75*f); c*=key*(1.-open)*sin(f*3.1416)*1.6; }                                       // payments going in
  else if(kind<10.5){ c*=.10+3.0*slot+.15*key; vec3 h=p-H; h.xz=rot(ang)*h.xz; p=H+h; }                                                                       // the slot
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*22.; c*=tw; }
}`;

const CY: V3 = [0.42, 1, 1.3], KEY: V3 = [VC[0], VC[1] - 2, 30], { cos, sin, sqrt, pow, exp, floor, hypot } = Math;

function* build(G: Geo) {
  const r = rng(31), nz = noise3(4), T: V3 = [-190, VY, 640];
  yield* door(G, r);
  yield;
  // the beam, from the keyhole down to the floor in front, and its light there
  for (let i = 0; i < 30000; i++) {
    const f = pow(r(), 0.8), [x, y] = inHole(r), s = 1 + f * 9.5;
    G.pt(KEY[0] + (T[0] - KEY[0]) * f + x * s, KEY[1] + (T[1] - KEY[1]) * f + y * s * (1 - 0.25 * f), KEY[2] + (T[2] - KEY[2]) * f, mul(CY, 0.17), 1.3 + f * 1.4, 4, r(), f);
  }
  yield;
  for (let i = 0; i < 13000; i++) {
    const [x, y] = inHole(r), e = pow(r(), 2) * 0.9;
    G.pt(T[0] + x * 9.5 + (r() - 0.5) * 70 * e, VY + 1.5, T[2] - y * 8.4 + (r() - 0.5) * 70 * e - 20, mul(CY, 0.44), 1.55, 7, r(), e, ...T);
  }
  yield;
  // the room, and the coins in it
  const room = (a: number, z: number, wide: number, light: number, size: number) => { const R = wide + (z + 40) / 15.5; G.pt(VC[0] + cos(a) * R, VC[1] + sin(a) * R, z, mul(CY, light), size, 6, r()); };
  for (let k = 0; k < 15; k++) for (let i = 0; i < 620; i++) room((i / 620) * 6.283, -40 - k * 62, 228, 0.42 * exp(-k * 0.11), 1.3);
  for (let i = 0; i < 7000; i++) room(r() * 6.283, -40 - r() * 860, 226, 0.2, 1.2);
  for (let k = 0; k < 74; k++) {
    const a = r() * 6.283, q = sqrt(r()) * 178, x = VC[0] + cos(a) * q, y = VC[1] + sin(a) * q * 0.92, z = -70 - r() * 420, own = k < 30, R = 13 + r() * 8, s = r();
    for (let i = 0; i < 260; i++) {
      const b = r() * 6.283, f = i < 150 ? 1 : sqrt(r()) * 0.86;
      G.pt(x + cos(b) * R * f, y + sin(b) * R * f, z + (r() - 0.5) * 3, mul(own ? [0.55, 1.35, 0.85] : [1.35, 1.15, 0.8], i < 150 ? 0.62 : 0.3), 1.3, 5, s, +own, x, y, z);
    }
  }
  yield;
  // the wall and the floor
  const inDoor = (x: number, y: number) => hypot(x - VC[0], y - VC[1]) < 271;
  for (let i = 0; i < 26000; i++) {
    const h = i % 2, x = h ? -1100 + 2300 * r() : -1080 + floor(r() * 17) * 140, y = h ? VY + floor(r() * 6) * 132 : VY + r() * 700;
    if (!inDoor(x, y)) G.pt(x + (r() - 0.5) * 1.4, y + (r() - 0.5) * 1.4, -6, mul([0.42, 0.52, 0.6], 0.19), 1.15, 8, r());
  }
  yield;
  for (let i = 0; i < 15000; i++) {
    const x = -1100 + 2300 * r(), y = VY + r() * 700;
    if (!inDoor(x, y)) G.pt(x, y, -8, mul([0.4, 0.5, 0.58], 0.05 + 0.14 * pow(nz(x * 0.02, y * 0.004, 3), 3)), 1.2, 8, r());
  }
  frame(G, r);
  yield;
  for (let i = 0; i < 34000; i++) {
    if (i === 17000) yield;
    const x = (r() * 2 - 1) * 1250, z = -4 + pow(r(), 0.9) * 1000, l = exp(-(((x - VC[0]) / 360) ** 2)) * exp(-z / 520);
    G.pt(x, VY + (nz(x * 0.02, z * 0.02, 1) - 0.5) * 2, z, mul([0.4, 0.62, 0.78], 0.05 + 0.24 * l), 1.15, 8, r());
  }
  // payments on their way in, and dust
  for (let k = 0; k < 26; k++) {
    const x = VC[0] - 330 - r() * 330, y = 250 + r() * 150, z = 150 + r() * 330;
    for (let i = 0; i < 150; i++) { const b = r() * 6.283, f = i < 90 ? 1 : sqrt(r()); G.pt(x + cos(b) * 11 * f, y + sin(b) * 11 * f, z, mul([0.55, 1.35, 0.85], 0.62), 1.3, 9, (k + 0.5) / 26, 0, x, y, z); }
  }
  for (let i = 0; i < 2400; i++) G.pt((r() * 2 - 1) * 1300, (r() * 2 - 1) * 560 + 120, r() * 900 - 100, mul(CY, 0.06 + 0.3 * pow(r(), 7)), 1.1 + r() * 1.8, 11, r());
}

const INSIDE: V3 = [VC[0] - 150, VC[1] - 70, -60], AT: V3[] = [[VC[0] - 46, VC[1] - 118, 17], [KEY[0] - 178, KEY[1] - 118, KEY[2] + 268], INSIDE, INSIDE];

/** `level` is the one that the reader chose. Without it they take turns. */
export default (): Scene<Levels> => {
  const cam = { yaw: -0.3, pitch: 0.055, d: 1500, tx: 40, ty: -10, tz: 0, fov: 34 };
  let look = 1;
  return {
    cap: 330000, still: STILL, cam, glsl, build,
    state({ t }, a, { level = -1 }, { looks }) {
      const n = looks.length, m = [0, 0, 0, 0], show = (k: number, w: number) => { if (k >= 0) m[k] += w; };
      if (level >= 0 && level < n) show((look = looks[level]), 1);
      else {
        const k = levelAt(t, n), w = sm(0, 1.1, t % TURN);
        show((look = looks[k]), w); show(looks[(k + n - 1) % n], 1 - w);
      }
      a.set(m, 56); a[60] = -0.35 * t * 0.16 - m[3] * 2.4;
      return {
        exp: 1.08, ap: 9, focus: 1430, fog: [2300, 4300], bloom: 0.95 + 0.15 * m[3],
        cam: { ...cam, yaw: -0.3 + sin(t * 0.09) * 0.05, pitch: 0.055 + sin(t * 0.07) * 0.015 },
        glow: [
          [0.62, 0.52, 3.2, 1.2, [0.006 + 0.02 * m[2] + 0.03 * m[3], 0.022 + 0.05 * m[2] + 0.08 * m[3], 0.034 + 0.07 * m[2] + 0.1 * m[3]]],
          [0.42, 0.88, 3, 3, [0.004, 0.018 + 0.03 * m[1], 0.026 + 0.04 * m[1]]],
          [0.62, 0.5, 30, 1, [0.03 * m[1], 0.11 * m[1], 0.15 * m[1]]],
        ],
        bg: [0.014, 0.0165, 0.019],
      };
    },
    places: { key: () => AT[look] ?? INSIDE },
  };
};
