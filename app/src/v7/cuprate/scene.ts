/**
 * Cuprate: the same blocks go through two engines built apart from each other, and one verdict comes out.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/60-cuprate.js.
 */
import { mix3, mul, noise3, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { COP, EA, EB, EX, STEEL, engines } from "./body";

/** The ring of the verdict. */
const VR: V3 = [452, -14, -40];

const glsl = `
const vec3 EA=vec3(${EA}),EB=vec3(${EB}),VR=vec3(${VR}),AX=vec3(${EX.map((v) => v.toFixed(5))});
vec3 C(float i){return i<.5?EA:EB;}
mat3 B(){vec3 z=AX,x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);return mat3(x,y,z);}
vec3 lane(float i,float f){ vec3 s=vec3(-1000.,-196.,330.),m=vec3(-560.,-104.,250.),e=C(i)+AX*96.,c1=m+vec3(150.,i<.5?46.:-6.,20.),c2=e+AX*170.; if(f<.42)return mix(s,m,f/.42); float u=(f-.42)/.58,v=1.-u; return m*v*v*v+c1*3.*v*v*u+c2*3.*v*u*u+e*u*u*u; }
vec3 outp(float i,float f){ vec3 a=C(i)-AX*250.,b=VR+vec3(-14.,i<.5?30.:-30.,0.); return bez(a,C(i)-AX*470.+vec3(0.,i<.5?-10.:20.,0.),b,f); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo, beat=fract(u_t/2.4), i=step(.5,aux);
  if(kind<1.5){ vec3 n=q; if(kind>.5){ float w=u_t*(i>.5?1.55:1.15); p.xy=rot(w)*p.xy; n.xy=rot(w)*n.xy; } mat3 b=B(); float dep=p.z; p=C(i)+b*p; n=b*n; vec3 E=normalize(u_eye-p); if(dot(n,E)<0.&&kind>.5)n=-n;
    vec3 K=normalize(vec3(-.62,.62,.52)),R=normalize(vec3(.75,.15,.25)),Hf=normalize(K+E); float f=max(0.,dot(n,E)),d=max(0.,dot(n,K)),sp=pow(max(0.,dot(n,Hf)),18.),rim=pow(max(0.,1.-f),3.)*max(0.,.35+dot(n,R));
    float heat=(1.-smoothstep(-200.,40.,dep))*(.6+.4*gs(beat-.62,.22)); c*=(.05+.62*d+2.4*sp+.85*rim)*(kind>.5?1.05:.9); c+=(i>.5?vec3(1.5,.52,.16):vec3(1.35,1.05,.72))*heat*(kind>.5?.10:.045); }
  else if(kind<2.5){ float L=aux,f=fract(seed+u_t/14.4), k=smoothstep(0.,.05,f)*(1.-smoothstep(.955,1.,f)); vec3 d=p; d.xz=rot(u_t*.5+seed*6.)*d.xz; d.xy=rot(.35)*d.xy; p=lane(L,f)+d*(1.-.35*smoothstep(.5,1.,f))*k; c*=k*(f<.44?.5:1.)*1.25; c=mix(c,c*(L>.5?vec3(1.35,.78,.5):vec3(1.05,1.,.9)),smoothstep(.42,.8,f)); }     // the blocks
  else if(kind<3.5){ float f=fract(seed*7.+u_t*(.12+.12*fract(seed*13.1))); vec3 o=vec3(fract(seed*17.3)-.5,fract(seed*37.7)-.5,fract(seed*71.1)-.5); p=outp(i,f)+o*mix(118.,14.,smoothstep(0.,.75,f))*(.35+.65*fract(seed*5.7)); c*=tw*smoothstep(0.,.08,f)*(1.-smoothstep(.95,1.,f))*(.55+1.9*gs(f-(beat-.05)*1.2,.12)); }          // what comes out
  else if(kind<4.5){ float a=aux,g=gs(beat-.86,.10)+gs(beat+.14,.10); vec3 d=p-VR; d.xz=rot(.42)*d.xz; p=VR+d; c=c*(.75+.35*tw)+vec3(.25,1.6,.75)*g*a; }                        // the ring
  else if(kind<5.5){ vec3 d=q; float s=aux+smoothstep(.80,1.,beat); vec3 dir=vec3(66.,7.,-44.); d.xz=rot(.42)*d.xz; p=VR+dir*s+vec3(30.,0.,-20.)+d; c*=exp(-s*.16)*(.7+.35*tw)*smoothstep(0.,.9,s); }   // the chain that grows
  else if(kind<6.5){ float g=gs(beat-.90,.13)+gs(beat+.10,.13); vec3 d=p-VR; d.xz=rot(.42)*d.xz; p=VR+d; c*=.14+1.8*g; }                                                     // the tick
  else if(kind<7.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*22.; c*=tw; }
  else { float a=gs(length(p.xz-EA.xz),340.),b2=gs(length(p.xz-EB.xz),300.),g=gs(length(p.xz-VR.xz),190.); c*=.30+1.0*a+1.1*b2; c+=vec3(.10,.55,.28)*g*(gs(beat-.88,.14)+gs(beat+.12,.14))*.25; }
}`;

const { cos, sin, pow, floor } = Math;

function* build(G: Geo) {
  const r = rng(41), nz = noise3(6);
  yield* engines(G, r, nz);
  /** `n` points on the edges of a cube, and fewer on its faces. */
  const cube = (S: number, n: number, put: (p: V3, edge: boolean) => void) => {
    for (let i = 0; i < n; i++) { const ax = floor(r() * 3), p: V3 = [0, 0, 0]; for (let j = 0; j < 3; j++) p[j] = j === ax ? (r() * 2 - 1) * S : r() < 0.5 ? -S : S; put(p, true); }
    for (let i = 0; i < n * 0.8; i++) { const ax = floor(r() * 3), p: V3 = [(r() * 2 - 1) * S, (r() * 2 - 1) * S, (r() * 2 - 1) * S]; p[ax] = r() < 0.5 ? -S : S; put(p, false); }
  };
  // blocks: six on the way, each twice
  for (let b = 0; b < 6; b++) for (const l of [0, 1]) cube(15, 520, (p, edge) => G.pt(...p, mul([1.6, 0.88, 0.42], edge ? 0.95 : 0.22), edge ? 1.35 : 1.2, 2, b / 6, l));
  yield;
  // the ring of the verdict, and the tick in it
  for (let i = 0; i < 9000; i++) {
    const a = r() * 6.283, b = r() * 6.283, R = 84 + 5 * cos(b);
    G.pt(VR[0] + cos(a) * R, VR[1] + sin(a) * R, VR[2] + 5 * sin(b), mul(sin(a) > 0 ? STEEL : COP, 0.52 + 0.3 * cos(b - 1)), 1.25, 4, r(), 1);
  }
  for (const [R, k] of [[70, 0.35], [98, 0.42], [106, 0.25]]) for (let i = 0; i < 900; i++) {
    const a = (i / 900) * 6.283;
    if (floor(i / 15) % 4 !== 3) G.pt(VR[0] + cos(a) * R, VR[1] + sin(a) * R, VR[2], mul(mix3(COP, STEEL, 0.5 + 0.5 * sin(a)), k), 1.2, 4, r(), 0.6);
  }
  for (let i = 0; i < 3400; i++) {
    const s = r(), w = (r() - 0.5) * 11, down = s < 0.32, t = down ? s / 0.32 : (s - 0.32) / 0.68, x = down ? -34 + 25 * t : -9 + 47 * t, y = down ? 2 - 27 * t : -25 + 55 * t, d = down ? [0.73, 0.68] : [-0.76, 0.65];
    G.pt(VR[0] + x + d[0] * w, VR[1] + y + d[1] * w, VR[2] + (r() - 0.5) * 8, mul([0.42, 1.6, 0.85], 0.8), 1.4, 6, r());
  }
  for (let k = 0; k < 11; k++) cube(15, 300, (p, edge) => G.pt(0, 0, 0, mul([0.42, 1.45, 0.8], edge ? 0.72 : 0.15), edge ? 1.3 : 1.1, 5, r(), k, ...p));
  yield;
  // the floor, and dust
  for (let i = 0; i < 30000; i++) {
    if (i === 15000) yield;
    const x = (r() * 2 - 1) * 1300, z = 700 - pow(r(), 1.3) * 2100;
    G.pt(x, -372 + (nz(x * 0.01, z * 0.01, 2) - 0.5) * 6, z, mul(mix3([0.85, 0.55, 0.36], [0.8, 0.76, 0.7], nz(x * 0.004, z * 0.004, 7)), 0.05 + 0.13 * r()), 1.15, 8, r());
  }
  for (let i = 0; i < 2600; i++) G.pt((r() * 2 - 1) * 1400, (r() * 2 - 1) * 620, r() * 1700 - 1100, mul([1, 0.82, 0.66], 0.07 + 0.36 * pow(r(), 7)), 1.1 + r() * 1.8, 7, r());
}

const cam = { yaw: 0.05, pitch: 0.075, d: 1500, tx: 0, ty: 0, tz: 0, fov: 34 };

export default (): Scene => ({
  cap: 330000, still: 7.05, cam, glsl, build,
  state: ({ t }) => ({
    exp: 1.08, ap: 9, focus: 1470, fog: [2300, 4400], bloom: 0.95,
    cam: { ...cam, yaw: 0.05 + sin(t * 0.08) * 0.05, pitch: 0.075 + sin(t * 0.06) * 0.015 },
    glow: [[0.49, 0.31, 5, 1.2, [0.032, 0.024, 0.015]], [0.37, 0.71, 5, 1.2, [0.044, 0.018, 0.006]], [0.79, 0.52, 16, 1, [0.004, 0.03, 0.016]], [0.5, 0.6, 1.2, 1, [0.01, 0.007, 0.005]]],
    bg: [0.015, 0.0135, 0.013],
  }),
  places: {
    steel: () => [EA[0] + 118, EA[1] + 92, -70],
    copper: () => [EB[0] - 84, EB[1] - 96, 110],
    verdict: () => [VR[0] + 40, VR[1] - 92, VR[2]],
  },
});
