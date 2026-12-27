/**
 * Six streams press on a stone from outside, the seventh comes out of it. Under pressure it turns into a diamond.
 * Ported line by line from docs/v7-mockups/pages/src/monero/70-seven.js.
 */
import { hexl, mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import type { Force } from "./forces";

/* kind 0: the six that press · 1: the one that pushes back · 2: the edges of the stone · 3: its faces
   4: the pulse it gives off · 5: dust and stars
   u_a[0..6]: which of the seven is picked · u_a[8]: whether any is */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5);
  if(kind<.5){ float on=u_a[id]; float any=u_a[8]; float f=fract(seed+u_t*(.050+.055*fract(seed*7.7))); f=id==6?f:f; float g=f*f*(1.4-.4*f); vec3 S=p; vec3 ax=normalize(-S); vec3 u=normalize(cross(ax,vec3(.13,1.,.21))),w=cross(ax,u); float R=length(S)-86.; float a=q.x+f*(2.6+fract(seed*3.)*1.2)+u_t*.12; float rad=(1.-g)*(1.-g)*q.y+9.*q.z; vec3 P=S+ax*R*g+(u*cos(a)+w*sin(a))*rad; p=P; float hit=smoothstep(.86,1.,f); c*=(.20+1.05*f)*(1.-hit*.7)*tw*mix(1.,.20,any*(1.-on))*(1.+1.0*on); size*=(1.15-.35*f)*(1.+.25*on); }
  else if(kind<1.5){ float f=fract(seed+u_t*(.045+.06*fract(seed*7.7))); float on=u_a[6],any=u_a[8]; vec3 d=normalize(q); float R=72.+f*(330.+90.*fract(seed*5.)); p=d*R+vec3(sin(f*7.+seed*30.),cos(f*6.+seed*20.),sin(f*5.+seed*11.))*(6.+18.*f); c*=pow(1.-f,1.15)*2.1*tw*mix(1.,.22,any*(1.-on))*(1.+1.5*on); }
  else if(kind<3.5){ float a=u_t*.22; p=vec3(p.x*cos(a)-p.z*sin(a),p.y,p.x*sin(a)+p.z*cos(a)); vec3 n=vec3(q.x*cos(a)-q.z*sin(a),q.y,q.x*sin(a)+q.z*cos(a)); vec3 E=normalize(u_eye-p); float f=dot(n,E); if(kind<2.5){ c*=(.70+.5*tw)*(.55+.45*step(0.,f)+.25); } else { vec3 L1=normalize(vec3(-.5,.8,.6)),L2=normalize(vec3(.8,.1,.5)),L3=normalize(vec3(.1,-.6,.8)); vec3 H1=normalize(L1+E),H2=normalize(L2+E),H3=normalize(L3+E); float s1=pow(max(0.,dot(n,H1)),22.),s2=pow(max(0.,dot(n,H2)),20.),s3=pow(max(0.,dot(n,H3)),18.); float fire=pow(max(0.,sin(dot(p,vec3(.09,.13,.07))+u_t*.9+seed*2.)),12.); vec3 rb=.5+.5*cos(6.283*(vec3(0.,.33,.67)+p.x*.006+p.y*.008+f)); c=c*(.10+.42*abs(f))+vec3(1.,.97,.9)*s1*1.1+vec3(.6,.85,1.)*s2*.9+vec3(1.,.75,.9)*s3*.7+rb*fire*.38; c*=.35+.65*smoothstep(-.3,.2,f); } }
  else if(kind<4.5){ float f=fract(u_t*.35+aux*.333); float R=80.+f*90.; p=normalize(q)*R; c*=(1.-f)*.55; }
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.045+seed*31.),sin(u_t*.055+seed*17.))*12.; c*=.5+.7*tw; }
}`;

const TAU = 6.283;

/** The faces of a brilliant: table, crown, girdle and pavilion, as triangles. */
function faces(): [V3, V3, V3][] {
  const N = 16, ring = (R: number, y: number, turn: number) => Array.from({ length: N }, (_, k): V3 => { const a = ((k + turn) / N) * TAU; return [Math.cos(a) * R, y, Math.sin(a) * R]; });
  const T = ring(41, 40, 0), C = ring(60, 27, 0.5), G = ring(76, 8, 0), J = ring(76, 2, 0), P = ring(36, -42, 0.5), B: V3 = [0, -88, 0];
  return T.flatMap((_, k): [V3, V3, V3][] => {
    const m = (k + 1) % N;
    return [
      [[0, 40, 0], T[k], T[m]], [T[k], C[k], T[m]], [T[m], C[k], C[m]], [C[k], G[k], G[m]], [C[k], G[m], C[m]],
      [G[k], J[k], J[m]], [G[k], J[m], G[m]], [J[k], P[k], J[m]], [J[m], P[k], P[m]], [P[k], B, P[m]],
    ];
  });
}

function* build(G: Geo, forces: readonly Force[]): Generator<void> {
  const r = rng(707);
  /** Any direction, evenly. */
  const way = (): V3 => { const h = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - h * h); return [Math.cos(a) * q, h, Math.sin(a) * q]; };

  for (let i = 0; i < 6; i++) {
    const c = hexl(forces[i].hue, 1.5), [x, y, z] = forces[i].from;
    for (let k = 0; k < 19000; k++) {
      const a = r() * TAU, sp = Math.sqrt(r()) * (86 + 40 * r()), j = r();
      G.pt(x, y, z, mul(c, 0.3 + 0.42 * r()), 1.35 + 1.0 * r(), 0, r(), i, a, sp, j);
    }
    for (let k = 0; k < 260; k++) G.pt(x, y, z, mul(c, 1.1), 3, 0, r(), i, r() * TAU, 26 + r() * 70, r());
    yield;
  }
  const own = hexl(forces[6].hue, 1.5);
  for (let k = 0; k < 15000; k++) { const d = way(); G.pt(0, 0, 0, mul(own, 0.34 + 0.4 * r()), 1.4 + r(), 1, r(), 6, ...d); }
  yield;

  for (const [a, b, c] of faces()) {
    const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
    // each face looks outwards
    const out = [0, 1, 2].reduce((s, i) => s + (n[i] * (a[i] + b[i] + c[i])) / 3, 0) < 0 ? -l : l, [nx, ny, nz] = n.map((x) => x / out);
    const q = Math.round((l / 2) * 0.62);
    for (let k = 0; k < q; k++) {
      let s = r(), w = r();
      if (s + w > 1) { s = 1 - s; w = 1 - w; }
      r(); // the mockup asks for a number here and does not use it: without it all that comes later would lie elsewhere
      G.pt((a[0] + u[0] * s + v[0] * w) * 1.12, (a[1] + u[1] * s + v[1] * w) * 1.12, (a[2] + u[2] * s + v[2] * w) * 1.12, [0.34, 0.52, 0.66], 1.5, 3, nx * 0.5 + 0.5, 0, nx, ny, nz);
    }
    for (const [e, f] of [[a, b], [b, c], [c, a]]) {
      const L = Math.hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2]);
      for (let k = 0; k < L * 0.8; k++) {
        const s = r();
        G.pt((e[0] + (f[0] - e[0]) * s) * 1.12, (e[1] + (f[1] - e[1]) * s) * 1.12, (e[2] + (f[2] - e[2]) * s) * 1.12, [0.75, 0.95, 1.12], 1.35, 2, r(), 0, nx, ny, nz);
      }
    }
  }
  yield;

  for (let k = 0; k < 3; k++) for (let i = 0; i < 1500; i++) { const d = way(); G.pt(0, 0, 0, [0.42, 0.62, 0.78], 1.4, 4, r(), k, ...d); }
  for (let i = 0; i < 5000; i++) G.pt((r() - 0.5) * 1700, (r() - 0.5) * 1000, (r() - 0.5) * 1100, mul(mix3([0.6, 0.8, 1.1], [1, 0.8, 0.7], r()), 0.04 + 0.08 * r()), 1.4 + r() * 3.4, 5, r(), 0);
  for (let i = 0; i < 4400; i++) G.pt((r() - 0.5) * 4400, (r() - 0.45) * 2600, -1700 - r() * 700, mul(mix3([1, 0.94, 0.86], [0.75, 0.86, 1.2], r()), 0.11 + 1.1 * Math.pow(r(), 10)), 1.5 + r() * 2, 5, r(), 0);
}

/** How far along its stream the name of each stands. The fourth stood at 0.74 in the mockup, and there the card lay over it. */
const ALONG = [0.8, 0.92, 0.72, 0.36, 0.66, 0.8];

/** `sel` 0 to 6: the one that is picked, the second one at first · -1: none. */
export default (): Scene<readonly Force[]> => {
  let begun = false, seven: readonly Force[] = [];
  return {
    cap: 320000,
    still: 9,
    cam: { yaw: 0.08, pitch: 0.1, d: 1120, tx: -70, ty: 8, tz: 0, fov: 36 },
    glsl,
    // the page hands them in: were they imported here too, the page's own file would have to serve this one
    build(G, forces) { seven = forces; return build(G, forces); },
    state(v, a, set) {
      // the first picture has the one that is picked already, as the still has it
      const sel = set.sel ?? 1, k = v.moving && begun ? 0.07 : 1;
      begun = true;
      for (let i = 0; i < 7; i++) a[i] += ((i === sel ? 1 : 0) - a[i]) * k;
      a[8] += ((sel < 0 ? 0 : 1) - a[8]) * k;
      return {
        exp: 1.1, ap: 4, focus: 1060, fog: [2600, 5000], bloom: 1.1,
        cam: { ...this.cam, yaw: 0.08 + Math.sin(v.t * 0.06) * 0.12, pitch: 0.1 + Math.sin(v.t * 0.05) * 0.03 },
        glow: [[0.56, 0.5, 3.2, 3.2, [0.03, 0.046, 0.06]], [0.3, 0.4, 2.4, 2.4, [0.034, 0.02, 0.01]], [0.85, 0.62, 2.4, 2.4, [0.018, 0.012, 0.034]]],
        bg: [0.0095, 0.01, 0.015],
      };
    },
    places: {
      ...Object.fromEntries(ALONG.map((f, i) => [`f${i}`, (): V3 | null => (seven[i] ? mul(seven[i].from, f) : null)])),
      f6: () => [-30, 150, 40],
    },
  };
};
