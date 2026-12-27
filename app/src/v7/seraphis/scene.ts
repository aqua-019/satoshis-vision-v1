/**
 * Seraphis: one plan as a planet that broke up. Its plates drift off on two ways: one body becomes FCMP++, the other Jamtis.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/40-seraphis.js.
 */
import { mul, noise3, rng, strand } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { LEAVE, any, body, unit } from "./body";

const PLAN: V3 = [70, -6, 0], F: V3 = [492, 196, -60], J: V3 = [-352, -214, 120];

const glsl = `
const vec3 SC=vec3(${PLAN}),SF=vec3(${F}),SJ=vec3(${J});
mat3 ax(vec3 a,float g){a=normalize(a);float c=cos(g),s=sin(g),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}
vec3 path(vec3 a,float side,float f){vec3 T=side>1.5?SJ:SF,m=side>1.5?vec3(-190.,-330.,260.):vec3(330.,330.,120.);return bez(a,m,T,f);}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.75+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo; vec3 E=normalize(u_eye-p);
  if(kind<2.5){ vec3 d=p-q, n=normalize(q); float h=fract(seed*13.7);                                              // the plates of the planet
    if(kind<.5){ float ex=(.045+.11*h)*(1.+.35*sin(u_t*.23+seed*30.)); mat3 S=ax(vec3(.12,1.,.05),u_t*.035); d=ax(vec3(h-.5,fract(seed*3.3)-.5,fract(seed*5.1)-.5),(.10+.16*h)*sin(u_t*.11+seed*20.))*d; vec3 w=q*(1.+ex)+d; w=S*w; n=S*n; p=SC+w; }
    else { float f=fract(aux+u_t*.016), k=(1.-.72*f)*smoothstep(0.,.07,f)*(1.-smoothstep(.90,1.,f)); vec3 a=SC+q*1.10; d=ax(vec3(h-.5,fract(seed*3.3)-.5,fract(seed*5.1)-.5),f*7.+seed*6.)*d*k; p=path(a,kind,f)+d+vec3(h-.5,fract(seed*3.3)-.5,fract(seed*5.1)-.5)*90.*sin(f*3.14)*vec3(1.); n=normalize(d+E*.6);
      vec3 to=kind>1.5?vec3(.36,1.25,.70):vec3(.95,.70,1.55); float L=dot(c,vec3(.33)); c=mix(c,to*L*1.7,smoothstep(.12,.75,f)); c*=smoothstep(0.,.05,f)*(1.-smoothstep(.94,1.,f)); size*=mix(1.,.8,f); }
    float f=dot(n,normalize(u_eye-p)); float key=pow(max(0.,dot(n,normalize(vec3(-.55,.62,.55)))),1.3); c*=(.10+.95*smoothstep(-.15,.55,f))*(.42+1.25*key); }
  else if(kind<3.5){ vec3 n=normalize(q); mat3 S=ax(vec3(.12,1.,.05),u_t*.035); p=SC+S*p; float f=dot(S*n,normalize(u_eye-SC)); c*=(.18+.95*smoothstep(-.35,.7,f))*(.55+.75*tw)*(1.-aux)*(1.-aux); }   // light through the cracks
  else if(kind<4.5){ float R=length(p), b=.85+.15*sin(u_t*1.1+R*.05); p=SC+ax(vec3(0.,1.,.2),u_t*.12*(1.6-R/160.))*p; c*=b*tw; }                                     // the molten middle
  else if(kind<6.5){ float f=fract(aux+u_t*(.03+.03*fract(seed*9.1))); vec3 a=SC+normalize(q)*210.; vec3 o=vec3(fract(seed*17.3)-.5,fract(seed*37.7)-.5,fract(seed*71.1)-.5); p=path(a,kind-4.,f)+o*(26.+130.*sin(f*3.14159)*fract(seed*5.7)); vec3 to=kind>5.5?vec3(.30,1.2,.62):vec3(.85,.62,1.5); c=mix(vec3(1.4,.62,.22),to,smoothstep(.08,.6,f))*c.r*tw*sin(f*3.14159); }  // the streams
  else if(kind<8.5){ vec3 T=kind>7.5?SJ:SF, d=p-T; float s=kind>7.5?-1.:1.; if(aux<.5)d.xz=rot(u_t*.10*s)*d.xz; else {d.xy=rot(.42*s)*d.xy; d.yz=rot(u_t*.25*s*(aux-.5+.6))*d.yz;} p=T+d; vec3 n=normalize(d); float f=dot(n,normalize(u_eye-p)); c*=(.16+.9*smoothstep(-.4,.6,f))*(.7+.45*tw); }   // the two new bodies
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*22.; c*=tw; }
}`;

function* build(G: Geo) {
  const r = rng(21), nz = noise3(5);
  yield* body(G, r);
  LEAVE.forEach((d, i) => {
    for (let n = i ? 8000 : 11000; n--;) { const v = any(r), q = unit([d[0] + v[0] * 0.42, d[1] + v[1] * 0.42, d[2] + v[2] * 0.42]); G.pt(0, 0, 0, [0.75, 0.75, 0.75], 1 + r() * 1.2, 5 + i, r(), r(), ...q); }
  });
  yield;
  // FCMP++: a crown of branches inside a shell
  const V: V3 = [0.8, 0.62, 1.5], VH: V3 = [1.25, 1, 1.6], tip: V3 = [F[0], F[1] + 50, F[2]];
  for (let i = 0; i < 9000; i++) { const v = any(r), h = nz(v[0] * 4 + 3, v[1] * 4, v[2] * 4), R = 78 + (h - 0.5) * 8; G.pt(F[0] + v[0] * R, F[1] + v[1] * R, F[2] + v[2] * R, mul(V, 0.12 + 0.75 * Math.pow(h, 3)), 1.2, 7, r()); }
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4, q = 62 * Math.sqrt((i + 0.5) / 46), e: V3 = [F[0] + Math.cos(a) * q, F[1] - 34, F[2] + Math.sin(a) * q];
    strand(G, (f) => { const u = 1 - f; return [tip[0] * u * u + e[0] * 2 * u * f + e[0] * f * f, tip[1] * u * u + (tip[1] - 6) * 2 * u * f + e[1] * f * f, tip[2] * u * u + e[2] * 2 * u * f + e[2] * f * f]; }, 46, mul(VH, 0.55), 1.1, 7, r());
    G.pt(...e, mul(VH, 1.6), 3.4, 7, r());
  }
  G.pt(...tip, [2.6, 2.1, 3.2], 15, 7, 0.5);
  yield;
  // Jamtis: its rings, five by five
  const JG: V3 = [0.3, 1.1, 0.6], JH: V3 = [0.72, 1.35, 0.95];
  for (let i = 0; i < 30; i++) {
    const x = (i - 14.5) * 4.5 + (Math.floor(i / 5) - 2.5) * 3.2, R = Math.sqrt(Math.max(200, 72 * 72 - x * x * 0.86));
    for (let k = 0; k < 330; k++) { const a = (k / 330) * 6.283, on = Math.floor(a * 3.5 + i * 1.7) % 3 > 0; G.pt(J[0] + x, J[1] + Math.sin(a) * R, J[2] + Math.cos(a) * R, mul(on ? JH : JG, on ? 0.62 : 0.22), 1.2, 8, r(), 0.55 + 0.9 * (((i * 37) % 11) / 11)); }
  }
  for (let i = 0; i < 4200; i++) { const v = any(r), R = 30 * Math.pow(r(), 0.4); G.pt(J[0] + v[0] * R, J[1] + v[1] * R, J[2] + v[2] * R, mul(JH, 0.5), 1.3, 8, r()); }
  for (let i = 0; i < 3400; i++) G.pt((r() * 2 - 1) * 1500, (r() * 2 - 1) * 760, r() * 1900 - 1500, mul([1, 0.8, 0.66], 0.1 + 0.42 * Math.pow(r(), 7)), 1.1 + r() * 1.8, 9, r());
}

export default (): Scene => {
  const cam = { yaw: 0, pitch: 0.06, d: 1500, tx: 0, ty: 0, tz: 0, fov: 34, ox: 0, oy: 0 };
  return {
    cap: 330000, still: 9, cam, glsl, build,
    state: ({ t }) => ({
      exp: 1.12, ap: 9, focus: 1290, fog: [2100, 4200], bloom: 1,
      cam: { ...cam, yaw: Math.sin(t * 0.08) * 0.07, pitch: 0.06 + Math.sin(t * 0.06) * 0.03 },
      glow: [[0.545, 0.51, 5, 1, [0.075, 0.026, 0.006]], [0.815, 0.27, 14, 1, [0.03, 0.02, 0.065]], [0.255, 0.76, 16, 1, [0.005, 0.036, 0.018]], [0.6, 0.5, 1.3, 1, [0.014, 0.006, 0.004]]],
      bg: [0.015, 0.012, 0.013],
    }),
    places: {
      fcmp: () => [F[0] + 66, F[1] + 40, F[2]],
      jamtis: () => [J[0] - 52, J[1] - 44, J[2]],
      rest: () => [PLAN[0] + 150, PLAN[1] - 160, 60],
    },
  };
};
