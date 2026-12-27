/**
 * Legality: the earth at night. A light is on where you may.
 * Ported line by line from docs/v7-mockups/pages/src/monero/40-legal.js.
 *
 * The page says what is asked (`act`) and which place is picked (`sel`); both arrive in `state`.
 */
import { mix3, mul, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { AT_FIRST, PLACES, STATUS, answer, sphere } from "./facts";
import { CUT, GLOBE } from "./globe";

/** The angle of a Fibonacci lattice: the points of a sphere lie at even distances with it. */
const GA = Math.PI * (3 - Math.sqrt(5)), TAU = Math.PI * 2, RAD = Math.PI / 180;

/* kind 0: the lights on land, each in the colour of its answer · 1: the air · 2: a mast at each place ·
   3: payments over every border · 4: stars */
const glsl = `
vec3 turn(vec3 v){ float a=-u_a[0],b=u_a[1]; v.xz=vec2(v.x*cos(a)+v.z*sin(a),-v.x*sin(a)+v.z*cos(a)); v.yz=vec2(v.y*cos(b)-v.z*sin(b),v.y*sin(b)+v.z*cos(b)); return v; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.5+1.7*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5); float on=u_a[60]==float(id)&&id>0?1.:0.;
  if(kind<.5){ vec3 n=turn(q); p=n*300.; float f=dot(n,normalize(u_eye-p)); float vis=smoothstep(-.06,.20,f);
    if(id<1){ c=vec3(.30,.36,.48)*.36*tw; size*=.95; }
    else { float s=u_a[16+id]; float lit=1.; vec3 k; if(s<.5){k=vec3(.30,1.45,.62);lit=1.15;} else if(s<1.5){k=vec3(1.55,.92,.30);lit=step(.42,fract(seed*17.3))*.95+.10;} else if(s<2.5){k=vec3(1.30,.16,.22);lit=.42+.20*sin(u_t*1.1+seed*6.)*step(.75,fract(seed*3.7));} else {k=vec3(.62,.58,.80);lit=.45;} c=k*lit*tw*.95; size*=(s<1.5?1.18:.95); }
    c*=vis*(1.+1.1*on)*(.55+.55*f); size*=1.+.25*on; }
  else if(kind<1.5){ vec3 n=turn(q); p=n*300.; float f=dot(n,normalize(u_eye-p)); c*=pow(max(0.,1.-abs(f)),5.)*1.5*step(-.25,f)+.05*smoothstep(0.,.3,f); }
  else if(kind<2.5){ vec3 n=turn(q); float s=u_a[16+id]; float L=(s<.5?64.:s<1.5?34.:s<2.5?9.:16.)*(1.+.8*on); p=n*(302.+seed*L); float f=dot(n,normalize(u_eye-p)); vec3 k=s<.5?vec3(.45,1.6,.80):s<1.5?vec3(1.6,1.0,.40):s<2.5?vec3(1.5,.25,.32):vec3(.8,.75,1.0); c=k*(1.-seed)*smoothstep(-.02,.2,f)*(.55+.4*tw)*(1.+1.4*on); }
  else if(kind<3.5){ vec3 a=turn(q),b=turn(p); float f=aux; float w=acos(clamp(dot(a,b),-1.,1.)); vec3 n=(sin((1.-f)*w)*a+sin(f*w)*b)/max(.001,sin(w)); p=n*(302.+sin(f*3.1416)*w*62.); float d=f-fract(u_t*.12+seed); float pu=gs(d,.025)+.6*exp(-max(0.,-d)*9.)*step(d,0.); float v=dot(normalize(p),normalize(u_eye-p)); c*=(.10+2.2*pu)*smoothstep(-.10,.25,v); size*=1.+.8*gs(d,.025); }
  else { c*=.45+.75*tw; }
}`;

/** The number of a place in its slot of `a`, after the two of the turning globe. */
const slot = (id: number) => 16 + id;

/** The point with the number i of n that lie at even distances on a globe of size 1. */
const at = (i: number, n: number): V3 => { const y = 1 - ((i + 0.5) / n) * 2, q = Math.sqrt(1 - y * y), a = i * GA; return [Math.sin(a) * q, y, Math.cos(a) * q]; };

/** How far from its last light a coast goes on, on a globe of size 1. The lights lie 0.0127 apart. */
const SHORE = 0.016;
/** Whose land lies at a point of the globe: the number of a place, 0 where the land has no row of its own, null at sea. */
export const whose = ([x, y, z]: V3): number | null => {
  const land = regions(), n = land.length, from = ((1 - y - SHORE) / 2) * n;
  let id: number | null = null, best = SHORE;
  for (let i = Math.max(0, from | 0); i < Math.min(n, from + SHORE * n); i++) if (land[i]) {
    const p = at(i, n), far = Math.hypot(p[0] - x, p[1] - y, p[2] - z);
    if (far < best) { best = far; id = land[i] - 1; }
  }
  return id;
};

export default (): Scene => {
  /** The turn of the globe: to the east, and up. */
  let lon = 0, lat = 0, last = -1;
  const turn = ([x, y, z]: V3): V3 => {
    const a = -lon, b = lat;
    [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
    [y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)];
    return [x, y, z];
  };
  return {
    cap: 66000,
    still: 8,
    cam: { yaw: 0, pitch: 0, d: 1120, tx: -88, ty: -6, tz: 0, fov: 34 },
    glsl,
    *build(G: Geo) {
      const r = rng(21), land = regions();
      yield;
      land.forEach((k, i) => { if (k) G.pt(0, 0, 0, [1, 1, 1], 2.35, 0, r(), k - 1, ...at(i, land.length)); });
      yield;
      for (let i = 0; i < 30000; i++) G.pt(0, 0, 0, [0.28, 0.62, 0.95], 1.5, 1, r(), 0, ...at(i, 30000));
      yield;
      PLACES.forEach((p) => { for (let i = 0; i < 70; i++) G.pt(0, 0, 0, [1, 1, 1], i % 9 ? 1.8 : 3.4, 2, i / 70, p.id, ...sphere(p.lon, p.lat)); });
      for (let k = 0; k < 44; k++) {
        const a = PLACES[(r() * PLACES.length) | 0], b = PLACES[(r() * PLACES.length) | 0];
        if (a === b) continue;
        const A = sphere(a.lon + (r() - 0.5) * 8, a.lat + (r() - 0.5) * 6), B = sphere(b.lon + (r() - 0.5) * 8, b.lat + (r() - 0.5) * 6), s = r();
        for (let i = 0; i < 130; i++) G.pt(...B, [1.25, 0.95, 0.7], 1.7, 3, s, i / 129, ...A);
      }
      for (let i = 0; i < 5200; i++) {
        const x = (r() - 0.5) * 4200, y = (r() - 0.5) * 2600;
        G.pt(x, y, -1500 - r() * 700, mul(mix3([1, 0.94, 0.86], [0.75, 0.86, 1.2], r()), 0.12 + 1.2 * Math.pow(r(), 10)), 1.6 + r() * 2, 4, r(), 0);
      }
    },
    state(v, a, set) {
      const act = set.act ?? AT_FIRST.act, sel = set.sel ?? AT_FIRST.sel, to = set.sel ? PLACES.find((p) => p.id === sel)! : AT_FIRST;
      // the mockup goes a twentieth of the way with each picture, sixty times a second
      const k = v.moving && last >= 0 ? 1 - Math.pow(0.95, (v.t - last) * 60) : 1;
      const way = to.lon * RAD + Math.sin(v.t * 0.09) * 0.1 - lon;
      last = v.t;
      lon += ((((way + Math.PI) % TAU) + TAU) % TAU - Math.PI) * k;
      lat += (to.lat * RAD * 0.75 - lat) * k;
      a[0] = lon; a[1] = lat;
      PLACES.forEach((p) => { a[slot(p.id)] = STATUS[answer(p, act)].n; });
      a[60] = sel;
      return {
        exp: 1.1, ap: 2, focus: 860, fog: [3000, 5200], bloom: 1.05,
        glow: [[0.58, 0.5, 1.9, 2.6, [0.01, 0.028, 0.05]], [0.4, 0.34, 2.4, 2, [0.008, 0.022, 0.034]]],
        bg: [0.0075, 0.0095, 0.0155],
      };
    },
    // how the globe is turned, as its three axes: from them the page knows where each of its places is
    places: { x: () => turn([1, 0, 0]), y: () => turn([0, 1, 0]), z: () => turn([0, 0, 1]) },
  };
};

/** Whose land each light is. It is read once, and the picture and `whose` both use it. */
let read: Uint8Array | undefined;
const regions = (): Uint8Array => (read ??= unfold());

/**
 * Whose land each point of the globe is, in the order of the points: 0 is water, 1 is land without a row
 * of its own, and from 2 on it is the number of a place and one more. globe.make.mjs says how it is written.
 */
function unfold(): Uint8Array {
  const n = CUT.points, land = new Uint8Array(n), order = new Float64Array(n), [owners, ...lists] = GLOBE.split("~");
  // band, then from west to east, then the number of the point, all in one number
  for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 2, h = 1 - Math.abs(y), b = Math.floor((((Math.sqrt(h) * (12 + h)) / 13) * CUT.bands) / 2);
    order[i] = Math.floor(((y > 0 ? b : CUT.bands - 1 - b) + (((i * (3 - Math.sqrt(5))) / 2 + CUT.west) % 1)) * 2 ** 28) * 2 ** 17 + i;
  }
  order.sort();
  const [water, long] = lists.map((s) => {
    let i = 0;
    const next = () => s.charCodeAt(i++) - 35;
    return () => { const c = next(); return c < 85 ? c : next() * 85 + next(); };
  });
  let here = 0, band = 0;
  for (const c of owners) {
    if (c === " ") { band++; while (order[here] < band * 2 ** 45) here++; continue; }
    here += water();
    for (let k = long(); k; k--) land[order[here++] % 2 ** 17] = c.charCodeAt(0) - 47;
  }
  return land;
}
