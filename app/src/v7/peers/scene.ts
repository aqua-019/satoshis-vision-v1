/**
 * A harbour at night with nine lighthouses, one for each project the site stands beside.
 * Ported line by line from docs/v7-mockups/pages/src/operate/50-peers.js.
 */
import { clamp, hexl, mix3, mul, noise3, rng } from "@/stage/geo";
import type { Cam, Geo, Scene, V3 } from "@/stage/types";
import { LIGHTS } from "./lights";

/* kind 0: towers, rocks, houses, the shore, the pier · 1: lamps · 2: their beams · 3: the water, with every light on it
   · 4: windows, the moon, stars · 5: boats. u_a[0..8]: how far each light is picked · u_a[16+4i..18+4i]: where it stands, and its colour. */
const glsl = `
float sea(vec2 q){return sin(q.x*.021+u_t*.8)*3.2+sin(q.y*.034-u_t*.95+q.x*.008)*2.6+sin((q.x+q.y)*.061+u_t*1.5)*1.1;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5);
  if(kind<.5){ vec3 E=normalize(u_eye-p); float f=max(0.,dot(q,E)),d=max(0.,dot(q,normalize(vec3(-.6,.5,.6)))); float on=u_a[id]; c*=.10+.55*d+.35*f+.5*on; }
  else if(kind<1.5){ float on=u_a[id]; c*=(.75+.35*sin(u_t*2.+aux*1.7))*(1.+1.2*on); size*=1.+.5*on; }
  else if(kind<2.5){ float w=u_t*(.34+.05*mod(aux,3.))+aux*1.93, on=u_a[id]; vec3 L=q, d=p; float R=d.x, sp=d.z; vec3 dir=vec3(cos(w),0.,sin(w)), sd=vec3(-dir.z,0.,dir.x); if(d.y>.5&&d.y<1.5){dir=-dir;sd=-sd;} p=L+dir*R+sd*sp*(4.+R*.062)+vec3(0.,(fract(seed*51.)-.5)*(4.+R*.075)-R*.020,0.);
    vec3 E=normalize(u_eye-L); float face=pow(max(0.,dot(dir,normalize(vec3(E.x,0.,E.z)))),18.); float dust=.55+.6*pow(max(0.,.5+.5*sin(p.x*.03+p.z*.023+u_t*.3+seed*3.)),2.); c*=dust*exp(-R/300.)*(1.-abs(sp)*.6)*(.8+2.2*face)*(1.+1.3*on); }
  else if(kind<3.5){ float y=sea(p.xz); vec2 g=vec2(cos(p.x*.021+u_t*.8)*.067+cos((p.x+p.z)*.061+u_t*1.5)*.067,-sin(p.z*.034-u_t*.95+p.x*.008)*.0+cos(p.z*.034-u_t*.95+p.x*.008)*.088+cos((p.x+p.z)*.061+u_t*1.5)*.067); p.y+=y; vec3 n=normalize(vec3(-g.x,1.,-g.y)),E=normalize(u_eye-p); vec3 M=normalize(vec3(.02,.30,-1.)); float gl=pow(max(0.,dot(reflect(-M,n),E)),240.);
    c=c*(.40+.75*tw)+vec3(1.0,.92,.84)*gl*1.7; vec3 add=vec3(0.); for(int i=0;i<9;i++){ vec4 l=vec4(u_a[16+i*4],u_a[17+i*4],u_a[18+i*4],0.); vec2 to=l.xy-p.xz; vec2 v=normalize(u_eye.xz-l.xy), o=p.xz-l.xy; float al=dot(o,v), ac=abs(dot(o,vec2(-v.y,v.x))); float w=u_t*(.34+.05*mod(float(i),3.))+float(i)*1.93; vec2 dr=vec2(cos(w),sin(w)); float bm=max(gs(abs(dot(o,vec2(-dr.y,dr.x))),9.+abs(dot(o,dr))*.085),0.)*exp(-length(o)/260.);
      vec3 lc=vec3(floor(l.z/65536.),floor(mod(l.z,65536.)/256.),mod(l.z,256.))/200.; add+=lc*(step(0.,al)*gs(ac,7.+al*.05)*exp(-al/360.)*(.75+1.7*step(.55,fract(seed*13.7+y*.3)))+bm*.42+.65*exp(-length(o)/30.))*(1.+1.4*u_a[i]); } c+=add*(.55+1.5*fract(seed*7.9)); }
  else if(kind<4.5){ c*=.55+.55*tw; }
  else if(kind<5.5){ p.x+=mod(u_t*q.x+seed*2000.,2000.)-1000.; p.y+=sea(p.xz)*.8; c*=.9; }
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*20.; c*=tw; }
}`;

const W: V3 = [0.95, 0.9, 0.86], STONE: V3 = [0.62, 0.52, 0.5], BOAT: V3 = [0.95, 0.8, 0.7], TURN = 6.283;
/** The colour of a light as one number, for the water. */
const packed = LIGHTS.map(([, , , , hue]) => { const [r, g, b] = hexl(hue).map((v) => Math.round(clamp(v) * 200)); return r * 65536 + g * 256 + b; });

function* build(G: Geo): Generator<void> {
  const r = rng(111), nz = noise3(7);
  const shore = (a: number) => 438 + nz(a * 2 + 5, 1, 2) * 70, hill = (x: number, z: number) => 26 + nz(x * 0.006, z * 0.006, 4) * 92;
  const land = (x: number, z: number) => Math.hypot((x - 80) / 1.42, z + 60) - shore(Math.atan2(z + 60, x - 80));
  for (const [i, [, x, z, H, hue]] of LIGHTS.entries()) {
    const c = hexl(hue), L: V3 = [x, H - 6, z];
    // a rock, a tower with bands, a gallery, a lamp and its beam
    for (let k = 0; k < 2300; k++) {
      const a = r() * TURN, q = Math.sqrt(r()), R = (34 + nz(Math.cos(a) * 2 + i, Math.sin(a) * 2, 3) * 26) * q;
      const y = (1 - q * q) * 13 + nz(x + Math.cos(a) * R * 0.2, z + Math.sin(a) * R * 0.2, 1) * 9 - 3;
      G.pt(x + Math.cos(a) * R * 1.25, y, z + Math.sin(a) * R, mul(STONE, 0.26 + 0.3 * r()), 1.35, 0, r(), i, Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6);
    }
    for (let k = 0; k < 3600; k++) {
      const a = r() * TURN, t = r(), R = 12.5 - 5.4 * t, y = 8 + t * (H - 34), b = Math.floor(t * 5.2) % 2;
      G.pt(x + Math.cos(a) * R, y, z + Math.sin(a) * R, mul(b ? mix3(W, c, 0.8) : W, b ? 0.72 : 0.62), 1.25, 0, r(), i, Math.cos(a), 0.05, Math.sin(a));
    }
    for (const [y, R] of [[H - 25, 12], [H - 22, 12.5], [H - 14, 12.5]]) for (let k = 0; k < 150; k++) {
      const a = (k / 150) * TURN;
      G.pt(x + Math.cos(a) * R, y, z + Math.sin(a) * R, mul(W, 0.62), 1.2, 0, r(), i, Math.cos(a), 0.3, Math.sin(a));
    }
    for (let k = 0; k < 420; k++) {
      const a = r() * TURN, t = r();
      G.pt(x + Math.cos(a) * 7.4 * (1 - t), H + 5 + t * 11, z + Math.sin(a) * 7.4 * (1 - t), mul(c, 0.65), 1.25, 0, r(), i, Math.cos(a), 0.5, Math.sin(a));
    }
    for (let k = 0; k < 560; k++) {
      const a = r() * TURN, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), R = 5.6 * Math.cbrt(r());
      G.pt(L[0] + Math.cos(a) * q * R, L[1] + h * R * 1.2, L[2] + Math.sin(a) * q * R, mul(c, 0.62), 1.5, 1, r(), i);
    }
    G.pt(...L, mul(c, 3.2), 17, 1, r(), i);
    yield;
    for (let k = 0; k < 7200; k++) {
      const g = (r() + r() + r()) / 1.5 - 1;
      G.pt(6 + Math.pow(r(), 0.8) * 800, k % 2, g, mul(c, 0.5), 1.5 + r() * 1.3, 2, r(), i, ...L);
    }
    yield;
  }
  // the shore and the town
  for (let i = 0; i < 34000; i++) {
    const a = -3.45 + r() * 3.8, R0 = shore(a), R = R0 + Math.pow(r(), 1.4) * 560, x = 80 + Math.cos(a) * R * 1.42, z = -60 + Math.sin(a) * R, h = Math.min(1, (R - R0) / 120);
    G.pt(x, h * hill(x, z), z, mul(mix3([0.58, 0.44, 0.4], [0.34, 0.38, 0.5], nz(x * 0.004, z * 0.004, 6)), 0.13 + 0.24 * r()), 1.25, 0, r(), 62, 0, 0.9, 0.3);
    if (i % 8000 === 7999) yield;
  }
  for (let k = 0; k < 190; k++) {
    const a = -3.1 + r() * 3.25, R0 = shore(a), R = R0 + 18 + Math.pow(r(), 1.8) * 250, x = 80 + Math.cos(a) * R * 1.42, z = -60 + Math.sin(a) * R, h = Math.min(1, (R - R0) / 120) * hill(x, z);
    const w = 12 + r() * 16, d = 12 + r() * 12, t = 11 + r() * 18;
    for (let i = 0; i < 54; i++) {
      const f = (r() * 3) | 0, u = r() - 0.5, v = r();
      G.pt(x + (f === 2 ? (r() < 0.5 ? -0.5 : 0.5) * w : u * w), h + (f === 0 ? t + (0.5 - Math.abs(u)) * 9 : v * t), z + (f === 2 ? u * d : f === 1 ? d / 2 : (r() - 0.5) * d), mul(STONE, 0.2), 1.2, 0, r(), 62, f === 2 ? -0.8 : 0, f === 0 ? 0.8 : 0.1, f === 1 ? 1 : 0.2);
    }
    // how many windows is asked anew before each one
    for (let i = 0; i < 3 + r() * 3; i++) {
      const s: V3 = r() < 0.22 ? [0.55, 1.1, 1.5] : [1.9, 1.15, 0.48];
      for (let j = 0; j < 5; j++) G.pt(x + (r() - 0.5) * w * 0.7, h + 3 + r() * (t - 5), z + d / 2 + 1, mul(s, 0.75), 1.8, 4, r());
    }
  }
  yield;
  // the sea
  for (let i = 0; i < 128000; i++) {
    if (i % 12000 === 11999) yield;
    const z = 720 - r() * 1600, x = (r() * 2 - 1) * (760 + (720 - z) * 0.42) + 40;
    if (land(x, z) > 6 && z < 240) continue;
    G.pt(x, 0, z, mul(mix3([0.14, 0.27, 0.5], [0.36, 0.34, 0.56], r()), 0.22), 1.12, 3, r());
  }
  yield;
  // a pier, boats, the moon, stars
  for (let i = 0; i < 3200; i++) {
    const t = r(), x = -560 + t * 210, z = 60 + t * 96;
    G.pt(x + (r() - 0.5) * 16, 7 + (r() < 0.12 ? -6 * r() : 0), z + (r() - 0.5) * 16, mul([0.8, 0.6, 0.48], 0.34), 1.3, 0, r(), 62, 0, 1, 0.2);
  }
  for (const [z, v] of [[-250, 9], [-120, -6], [30, 7], [260, -10], [390, 6]]) {
    const s = r();
    for (let i = 0; i < 420; i++) {
      const t = r() * 2 - 1, y = r() * 7;
      G.pt(70 + t * 20 * (1 - ((0.25 * y) / 7) * Math.abs(t)), y, z + (r() - 0.5) * 9 * (1 - t * t), mul(BOAT, 0.42), 1.25, 5, s, 62, v, 0, 0);
    }
    for (let i = 0; i < 150; i++) G.pt(70 + (r() - 0.5) * 1.2, 7 + r() * 30, z, mul(BOAT, 0.45), 1.2, 5, s, 62, v, 0, 0);
    G.pt(70, 38, z, [2.2, 1.5, 0.8], 5.5, 5, s, 62, v, 0, 0);
    G.pt(87, 8, z, [0.6, 1.8, 0.9], 4, 5, s, 62, v, 0, 0);
  }
  for (let i = 0; i < 4200; i++) {
    const a = r() * TURN, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), v = [Math.cos(a) * q, h, Math.sin(a) * q];
    if (v[2] < -0.1) continue;
    const cr = nz(v[0] * 3 + 4, v[1] * 3, v[2] * 3);
    G.pt(90 + v[0] * 62, 476 + v[1] * 62, -1700 + v[2] * 62, mul([1.15, 1.08, 1], (0.16 + 0.8 * Math.max(0, v[0] * 0.55 + v[1] * 0.3 + v[2] * 0.6)) * (0.35 + 0.9 * cr)), 1.8, 4, r());
  }
  for (let i = 0; i < 3600; i++) {
    const x = (r() * 2 - 1) * 2600, y = 130 + Math.pow(r(), 0.8) * 1500;
    G.pt(x, y, -1900 - r() * 500, mul(mix3([1, 0.92, 0.84], [0.75, 0.88, 1.2], r()), 0.16 + 1.3 * Math.pow(r(), 9)), 1.8 + r() * 2.2, 4, r());
  }
}

const cam: Cam = { yaw: 0.02, pitch: 0.235, d: 1440, tx: 30, ty: 34, tz: -70, fov: 34 };

const peers = (): Scene => ({
  cap: 330000, still: 7, cam, glsl, build,
  state({ t, moving }, a, set) {
    LIGHTS.forEach(([, x, z], i) => {
      a[i] += ((i === set.light ? 1 : 0) - a[i]) * (moving ? 0.09 : 1);
      a.set([x, z, packed[i]], 16 + i * 4);
    });
    return {
      exp: 1.34, ap: 6, focus: 1430, fog: [3600, 6200], bloom: 1, bg: [0.014, 0.014, 0.0215],
      cam: { ...cam, yaw: 0.02 + Math.sin(t * 0.06) * 0.07, pitch: 0.235 + Math.sin(t * 0.05) * 0.015 },
      glow: [[0.53, 0.115, 14, 1, [0.06, 0.055, 0.052]], [0.55, 0.36, 2.2, 2.6, [0.026, 0.018, 0.03]], [0.5, 0.95, 2, 2, [0.006, 0.01, 0.018]]],
    };
  },
  /** Over each lamp: there its name stands. */
  places: Object.fromEntries(LIGHTS.map(([id, x, z, H]) => [id, () => [x, H + 22, z] as V3])),
});

export default peers;
