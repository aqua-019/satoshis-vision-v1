/**
 * Mine: a processor seen as a city. Beside it stands the memory RandomX makes it use, one dot for
 * 32 KiB of the 2,080 MiB. Ported line by line from docs/v7-mockups/pages/src/operate/30-mine.js.
 */
import { mix3, mul, noise3, rng } from "@/stage/geo";
import type { Cam, Geo, Scene, V3 } from "@/stage/types";

/** The package on the board, one core on it, and the eight of them. */
const MC: V3 = [-96, -86, 150], CW = 108, CD = 96;
const CORES: V3[] = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) CORES.push([MC[0] + (c ? 1 : -1) * 102, MC[1], MC[2] + (r - 1.5) * 104]);
/** The two sticks of memory, a chip on one of them, and the core that finds a block. */
const DX = [322, 414], CHZ = (k: number) => -196 + k * 56, HITC = 5, HC = CORES[HITC];

/* kind 0: walls and roofs · 1: programs running through the streets · 2: the memory · 3: a read, there and
   back · 4: the wires of the board · 5: the shared cache · 6: the hit · 7: dust · 8: the board
   u_m: light mode, the hit, how far its wave has come */
const glsl = `
vec3 dat(float s){ float d=step(.5,h1(s*3.1)), k=floor(h1(s*7.7)*8.); return vec3(mix(${DX[0]}.,${DX[1]}.,d)+(h1(s*1.9)-.5)*18.,-52.+h1(s*5.3)*92.,-196.+k*56.+(h1(s*9.1)-.5)*42.); }
vec3 core(float s){ float k=floor(h1(s*11.3)*8.), c=mod(k,2.), r=floor(k/2.); return vec3(${MC[0]}.+(c>.5?102.:-102.)+(h1(s*4.4)-.5)*60.,${MC[1]}.+34.,${MC[2]}.+(r-1.5)*104.+(h1(s*6.6)-.5)*50.); }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo, light=u_m.x, H=u_m.y, hr=u_m.z; vec3 HC=vec3(${HC.join(".,")}.); vec3 E=normalize(u_eye-p);
  float wv=gs(length(p.xz-HC.xz)-hr,30.)*H;
  if(kind<.5){ float f=max(0.,dot(q,E)), d=max(0.,dot(q,normalize(vec3(-.45,.75,.48)))), sp=pow(max(0.,dot(q,normalize(E+normalize(vec3(-.45,.75,.48))))),22.); float heat=.5+.5*sin(u_t*1.7+aux*2.1)*u_mo; c*=.10+.62*d+.35*f+1.6*sp+.30*heat*step(-.5,aux)*q.y; c+=vec3(1.9,1.35,.6)*wv*.6; if(abs(aux-${HITC}.)<.4)c+=c*H*1.6; }
  else if(kind<1.5){ float s=fract(seed*3.7+u_t*(.10+.22*fract(seed*13.1))), ax=step(.5,fract(seed*91.)); vec3 lane=vec3((floor(fract(seed*17.)*7.)-3.)*15.,2.+floor(fract(seed*29.)*3.)*11.,(floor(fract(seed*37.)*6.)-2.5)*15.); p=q+(ax>.5?vec3((s-.5)*${CW}.,lane.y,lane.z):vec3(lane.x,lane.y,(s-.5)*${CD}.)); c*=sin(s*3.1416)*1.5; }
  else if(kind<2.5){ float on=mix(1.,step(aux,.1231),light), hot=step(.9982,h1(seed*77.7+floor(u_t*5.+seed*9.))); float f=max(0.,dot(normalize(vec3(-1.,.35,.4)),E)); c*=mix(.10,.45+1.1*tw*pow(fract(seed*91.7),2.),on)*(.6+.6*f); c+=(vec3(.7,1.7,1.9)*hot*1.5+vec3(1.9,1.35,.6)*wv*.3)*on; size*=1.+hot*on*1.2; }
  else if(kind<3.5){ float k=floor(u_t*1.25+seed*17.), fr=fract(u_t*1.25+seed*17.); vec3 a=core(seed*31.+k), b=dat(seed*53.+k); if(light>.5)b=vec3(${DX[0]}.,b.y,-196.+(b.z-floor((b.z+224.)/56.)*56.+224.-28.)); vec3 m=mix(a,b,.5)+vec3(0.,150.+120.*fract(seed*5.7),0.); p=bez(a,m,b,aux); float hd=fr<.5?fr*2.:2.-fr*2.; c*=(.14+2.6*gs(aux-hd,.10))*sin(fr*3.1416); }
  else if(kind<4.5){ float a=fract(u_t*.22+seed); c*=.42+2.2*gs(aux-a,.05); c+=vec3(1.9,1.35,.6)*wv*.25; }
  else if(kind<5.5){ float hot=step(.93,h1(seed*51.+floor(u_t*4.+seed*5.))); c*=.40+.5*tw+1.7*hot; c+=vec3(1.9,1.35,.6)*wv*.5; }
  else if(kind<6.5){ float f=aux; p.y+=fract(seed*3.+u_t*.4)*30.; c*=H*(1.-f)*(1.-f)*1.7*tw; }
  else if(kind<7.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*18.; c*=tw; }
  else { c*=.6+.5*tw; c+=vec3(1.9,1.35,.6)*wv*.22; }
}`;

const ST: V3 = [0.98, 0.86, 0.76], OR: V3 = [1.6, 0.74, 0.28], CY: V3 = [0.34, 1.02, 1.12], CU: V3 = [1.35, 0.66, 0.3];

function* build(G: Geo): Generator<void> {
  const r = rng(81), nz = noise3(8);
  /** The dots on a block's roof and walls, more of them along its edges. */
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: V3, id: number, n: number, e = 0.33) => {
    const A = [w * d, w * h, w * h, d * h, d * h], S = A.reduce((a, b) => a + b);
    for (let i = 0; i < n; i++) {
      let t = r() * S, f = 0;
      while (t > A[f]) { t -= A[f]; f++; }
      let u = r() - 0.5, v = r() - 0.5;
      const ed = r() < e;
      if (ed) { if (r() < 0.5) u = u < 0 ? -0.5 : 0.5; else v = v < 0 ? -0.5 : 0.5; }
      const N = [[0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]][f];
      const P = f === 0 ? [u * w, h, v * d] : f < 3 ? [u * w, (v + 0.5) * h, f === 1 ? d / 2 : -d / 2] : [f === 3 ? w / 2 : -w / 2, (v + 0.5) * h, u * d];
      G.pt(x + P[0], y + P[1], z + P[2], mul(c, ed ? 1.05 : 0.42), 1.25, 0, r(), id, N[0], N[1], N[2]);
    }
  };
  // the package and the die
  box(MC[0], MC[1] - 26, MC[2], 470, 16, 500, [0.6, 0.42, 0.32], -1, 15000, 0.12);
  yield;
  box(MC[0], MC[1] - 10, MC[2], 356, 8, 440, [0.52, 0.5, 0.52], -1, 12000, 0.1);
  yield;
  for (const [id, C] of CORES.entries()) {
    for (let k = 0; k < 30; k++) {
      const gx = Math.floor(r() * 6) - 2.5, gz = Math.floor(r() * 5) - 2, w = 8 + Math.floor(r() * 2) * 7, d = 8 + Math.floor(r() * 2) * 7, h = 8 + Math.pow(r(), 2) * 78;
      box(C[0] + gx * 15, C[1], C[2] + gz * 17, w, h, d, mix3(ST, OR, 0.15 + 0.6 * r()), id, 150 + h * 4.2);
    }
    yield;
    for (let i = 0; i < 900; i++) {
      const t = (i / 900) * 2 * (CW + CD);
      let x: number, z: number;
      if (t < CW) { x = t - CW / 2; z = -CD / 2; } else if (t < CW + CD) { x = CW / 2; z = t - CW - CD / 2; } else if (t < 2 * CW + CD) { x = CW / 2 - (t - CW - CD); z = CD / 2; } else { x = -CW / 2; z = CD / 2 - (t - 2 * CW - CD); }
      G.pt(C[0] + x, C[1] + 1, C[2] + z, mul(OR, 0.8), 1.3, 0, r(), id, 0, 1, 0);
    }
    for (let i = 0; i < 620; i++) G.pt(0, 0, 0, mul(i % 3 ? [1.7, 1, 0.5] : CY, 0.85), 1.7, 1, r(), id, C[0], C[1], C[2]);
    yield;
  }
  // the shared cache between them: 2 MiB for each
  for (let k = 0; k < 8; k++) for (let a = 0; a < 26; a++) for (let b = 0; b < 12; b++) {
    const z = MC[2] - 206 + k * 52 + a * 1.9, x = MC[0] - 39 + b * 6.6 + (b > 5 ? 6 : 0);
    G.pt(x, MC[1] + 3, z, mul(CY, 0.55), 2, 5, r(), k);
  }
  // two sticks of memory: 16 chips of 4,160 dots
  let n = 0;
  const TOT = 66560;
  for (let c = 0; c < 16; c++) {
    const D = DX[c > 7 ? 1 : 0], Z = CHZ(c % 8);
    for (let i = 0; i < 4160; i++, n++) {
      const a = i % 16, b = Math.floor(i / 16) % 20, e = Math.floor(i / 320);
      G.pt(D + (e - 6) * 1.75, -52 + b * 4.6, Z + (a - 7.5) * 2.62, mul(CY, 0.155), 1.7, 2, r(), n / TOT);
    }
    yield;
  }
  for (const D of DX) {
    box(D, -80, 0, 6, 22, 470, [0.3, 0.62, 0.6], -1, 3600, 0.2);
    for (let k = 0; k < 8; k++) box(D, -57, CHZ(k), 25, 97, 46, mul(CY, 0.4), -1, 700, 0.86);
    yield;
    for (let i = 0; i < 2600; i++) {
      const s = r() * 2 * (470 + 128), t = s < 470 ? [s - 235, 46] : s < 598 ? [235, 46 - (s - 470)] : s < 1068 ? [235 - (s - 598), -82] : [-235, -82 + (s - 1068)];
      G.pt(D, t[1], t[0], mul(CY, 0.38), 1.2, 0, r(), -1, 0, 0.6, 0.8);
    }
    for (let k = 0; k < 96; k++) for (let i = 0; i < 9; i++) G.pt(D + 4, -80 + i * 1.5, -230 + k * 4.85, mul([1.5, 1.05, 0.5], 0.55), 1.3, 0, r(), -1, -1, 0, 0);
    yield;
  }
  // reads
  for (let k = 0; k < 46; k++) { const s = (k + 0.5) / 46; for (let i = 0; i <= 120; i++) G.pt(0, 0, 0, mul(CY, 0.72), 1.45, 3, s, i / 120); }
  yield;
  // the board
  const seg = (P: [number, number][], c: V3, s: number) => {
    let L = 0, acc = 0;
    const D: number[] = [];
    for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); D.push(l); L += l; }
    for (let i = 1; i < P.length; i++) {
      const m = Math.max(2, Math.round(D[i - 1] / 3.1));
      for (let j = 0; j < m; j++) { const f = j / m; G.pt(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, -114, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f, c, 1.15, 4, s, (acc + D[i - 1] * f) / L); }
      acc += D[i - 1];
    }
  };
  for (let k = 0; k < 58; k++) {
    const z = MC[2] - 190 + k * 6.6, z2 = -226 + k * 7.9, x1 = MC[0] + 242, x2 = DX[k % 2] - 10, dz = z2 - z, b = Math.abs(dz), x = x1 + 22 + (k % 4) * 4;
    seg([[x1, z], [x, z], [x + Math.min(b, 70), z + Math.sign(dz) * Math.min(b, 70)], [Math.max(x1 + 100, x2 - 24), z2], [x2, z2]], mul(CU, 0.62), r());
  }
  yield;
  for (let k = 0; k < 76; k++) {
    const a = (r() * 4) | 0, s = (r() - 0.5) * 2, L = 160 + r() * 620, o = 10 + r() * 60, sg = r() < 0.5 ? -1 : 1;
    if (a === 0) { const x = MC[0] - 242, z = MC[2] + s * 240; seg([[x, z], [x - o, z], [x - o - 60, z + sg * 60], [x - o - 60 - L, z + sg * 60]], mul(CU, 0.36), r()); }
    else if (a === 1) { const z = MC[2] + 256, x = MC[0] + s * 230; seg([[x, z], [x, z + o], [x + sg * 60, z + o + 60], [x + sg * 60, z + o + 60 + L * 0.5]], mul(CU, 0.36), r()); }
    else { const z = MC[2] - 256, x = MC[0] + s * 230; seg([[x, z], [x, z - o], [x + sg * 80, z - o - 80], [x + sg * 80, z - o - 80 - L * 1.4]], mul(CU, 0.34), r()); }
  }
  yield;
  for (let k = 0; k < 130; k++) {
    const x = -900 + r() * 1900, z = -900 + r() * 1400;
    if (Math.abs(x - MC[0]) < 285 && Math.abs(z - MC[2]) < 300) continue;
    if (x > 270 && x < 470 && Math.abs(z) < 260) continue;
    const R = 5 + r() * 8, h = 8 + r() * 30;
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.283, t = r() < 0.4;
      G.pt(x + Math.cos(a) * R * (t ? Math.sqrt(r()) : 1), -114 + (t ? h : r() * h), z + Math.sin(a) * R * (t ? Math.sqrt(r()) : 1), mul(ST, t ? 0.42 : 0.22), 1.2, 0, r(), -1, t ? 0 : Math.cos(a), t ? 1 : 0, t ? 0 : Math.sin(a));
    }
  }
  yield;
  for (let i = 0; i < 36000; i++) {
    const x = (r() * 2 - 1) * 1500, z = 700 - r() * 2200;
    G.pt(x, -116, z, mul(mix3([0.6, 0.34, 0.22], [0.34, 0.4, 0.44], nz(x * 0.003, z * 0.003, 2)), 0.06 + 0.15 * r() * nz(x * 0.02, z * 0.02, 4) * 1.6), 1.2, 8, r());
    if (i % 4000 === 0) yield;
  }
  // a hit
  for (let i = 0; i < 7000; i++) {
    const f = Math.pow(r(), 1.3), a = r() * 6.283, R = (3 + 16 * (1 - f)) * Math.sqrt(r());
    G.pt(HC[0] + Math.cos(a) * R, HC[1] + f * 520, HC[2] + Math.sin(a) * R, mul([2.1, 1.5, 0.72], 0.42), 1.5, 6, r(), f);
  }
  for (let i = 0; i < 2000; i++) G.pt((r() * 2 - 1) * 1300, -60 + r() * 700, (r() * 2 - 1) * 900, mul([1, 0.9, 0.8], 0.07 + 0.36 * Math.pow(r(), 7)), 1.1 + r() * 1.7, 7, r());
}

export default (): Scene => {
  const cam: Cam = { yaw: 0.46, pitch: 0.33, d: 1390, tx: 66, ty: -10, tz: 20, fov: 34 };
  return {
    cap: 330000,
    still: 10.15,
    cam,
    glsl,
    build,
    state(v, a, set) {
      const u = v.t % 9, H = u < 0.12 ? u / 0.12 : Math.exp(-(u - 0.12) * 0.62), light = set.light ?? 0;
      a[56] = v.moving ? a[56] + (light - a[56]) * 0.07 : light; a[57] = H; a[58] = u * 210;
      return {
        exp: 1.12, ap: 9, focus: 1330, fog: [2100, 3700], bloom: 0.95,
        cam: { ...cam, yaw: 0.46 + Math.sin(v.t * 0.07) * 0.08, pitch: 0.33 + Math.sin(v.t * 0.05) * 0.02 },
        glow: [[0.42, 0.62, 4, 1.6, [0.046 + 0.03 * H, 0.02 + 0.018 * H, 0.007 + 0.004 * H]], [0.8, 0.46, 5, 1.2, [0.004, 0.024, 0.028]], [0.5, 0.7, 1.4, 1.4, [0.012, 0.007, 0.004]]],
        bg: [0.0145, 0.0125, 0.0125],
      };
    },
    places: {
      core: () => [CORES[6][0] - 40, CORES[6][1] + 34, CORES[6][2] + 30],
      mem: () => [DX[1], 44, -150],
      hit: () => [HC[0], HC[1] + 118, HC[2]],
    },
  };
};
