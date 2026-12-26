/**
 * Jamtis: the characters that people compare, as the rings of a lock. The others run past behind them and drive the rings.
 * Ported line by line from docs/v7-mockups/pages/src/protocols/30-jamtis.js. How many there are of each comes from the page.
 */
import { ease, glyph, mix3, mul, rng, sm, strand } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";
import { D, M, body, lay } from "./body";
import { ROUND, any, first, onRing, turned, turning, type Lock } from "./lock";

const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.8+.35*sin(u_t*(.7+1.6*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<1.5){ int i=int(aux+.5); float a=u_a[i]; vec3 n=normalize(vec3(0.,p.y,p.z)+1e-4); p.yz=rot(a)*p.yz; n.yz=rot(a)*n.yz;                    // rings that turn
    vec3 e=normalize(u_eye-p); float f=dot(n,e), front=smoothstep(.02,.55,f), hit=smoothstep(.972,.996,n.z);
    if(kind<.5){ c*=(.03+.26*front+3.1*hit*u_n.x)*mix(tw,1.,hit); size*=1.+.30*hit; }                      // letters
    else { float rim=pow(max(0.,1.-abs(f)),3.), L=pow(max(0.,dot(n,normalize(vec3(-.1,.92,.38)))),5.); c*=.05+.34*front+rim+1.5*L; } }                   // edges and bodies
  else if(kind<2.5){ float w=q.x, x=mod(p.x+u_t*q.y+w*.5,w)-w*.5; p.x=x; p.y+=sin(x*.0021+q.z+u_t*.2)*46.; p.z+=cos(x*.0026+q.z)*70.; float ed=1.-smoothstep(w*.36,w*.5,abs(x)); float hot=gs(aux-u_m.x,.5)*u_m.y; c=c*(.55+.6*tw)*ed+vec3(3.2,1.2,.25)*hot*ed; size*=1.+hot*1.4; }   // the others
  else if(kind<3.5){ float f=aux,a=fract(u_t*.22+seed),pu=gs(f-a,.05); c*=.20+3.4*pu+1.4*u_m.y; }  // threads that drive the rings
  else if(kind<4.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*24.; c*=tw; }
  else c*=.85+.15*sin(u_t*1.3+seed*9.);
}`;

function* build(G: Geo, lock: Lock) {
  const r = rng(11), { from, to, shown, all } = lock, { R, x: at } = lay(shown || 30);
  yield* body(G, r, lock, ROUND, onRing);
  // the characters that nobody has to read, in three rows behind
  for (let row = 0, k = shown; row < 3; row++) {
    const rest = all - shown, n = Math.floor(rest / 3) + (row > 2 - (rest % 3) ? 1 : 0), w = n * 62;
    for (let j = 0; j < n; j++, k++) for (const [gx, gy, al] of glyph(first(k), 20))
      G.pt((j - n / 2) * 62 + gx * 56, 190 + row * 118 + gy * 56, -330 - row * 150, mul(M, al * (0.62 - 0.13 * row)), 1.6, 2, r(), k, w, -(26 + row * 11), row * 2.1);
    yield;
  }
  // the threads from there to the rings of the checksum
  for (let i = from; i < to; i++) for (let j = 0; j < 3; j++) {
    const x0 = at(i) + (r() - 0.5) * 20, a: V3 = [(r() - 0.5) * 2300, 190 + 118 * j, -330 - 150 * j], s = r();
    strand(G, (f) => { const u = 1 - f; return [a[0] * u * u + x0 * 2.4 * u * f + x0 * f * f, a[1] * u * u + (a[1] * 0.9 + 60) * 2 * u * f + R * 1.02 * f * f, a[2] * u * u - 420 * u * f]; }, 120, mul(M, 0.55), 1, 3, s);
  }
  for (let i = 0; i < 2600; i++) G.pt((r() * 2 - 1) * 1500, (r() * 2 - 1) * 620 + 60, r() * 1700 - 1100, mul(M, 0.1 + 0.35 * Math.pow(r(), 5)), 1.1 + r() * 1.9, 4, r());
  yield;
  // a floor that catches the light
  for (let i = 0; i < 30000; i++) {
    const x = (r() * 2 - 1) * 1500, z = r() * 1500 - 900, d = Math.max(0, 1 - Math.hypot(x / 1050, (z - 20) / 420));
    G.pt(x, -250 + Math.sin(x * 0.01 + z * 0.013) * 3, z, mul(mix3(D, M, d), 0.07 + 0.55 * d * d * r()), 1.15, 9, r());
  }
}

/** `n` characters were changed, the last of them was `hot`, and that was at second `since`. */
export default (): Scene<Lock> => {
  let l: Lock = { from: 0, to: 0, shown: 0, all: 0 };
  const cam = { yaw: -0.36, pitch: 0.17, d: 1500, tx: 0, ty: 0, tz: 0, fov: 32, ox: 0.085, oy: 0.045 };
  /** The middle one of the characters from `a` up to `b`. */
  const mid = (a: number, b: number, y: number): V3 => { const { k, R, x } = lay(l.shown || 30); return [l.shown ? x((a + b - 1) >> 1) : 0, y * k, R * 1.06]; };
  return {
    cap: 330000, still: 3, cam, glsl, build,
    state({ t }, a, { n = 0, hot, since = 0 }, lock) {
      l = lock;
      const u = t >= since ? t - since : 99, step = 6.2832 / ROUND;
      for (let i = 0; i < l.shown; i++) {
        const turns = i >= l.from && i < l.to && n > 0, was = turns ? turned(i, n - 1) : 0;
        a[i] = turns ? ((was % ROUND) + (turned(i, n) - was) * ease(turning(i, u))) * step : 0;
      }
      a[56] = hot ?? any(0, l); a[57] = l.shown ? sm(0, 0.25, u) - sm(2.6, 3.6, u) : 0; a[60] = 1 - 0.45 * (sm(0.4, 0.7, u) - sm(1.9, 2.4, u));
      return {
        exp: 1.05, ap: 13, focus: 1390, fog: [2300, 4600], bloom: 0.95,
        cam: { ...cam, yaw: -0.36 + Math.sin(t * 0.09) * 0.06, pitch: 0.17 + Math.sin(t * 0.07) * 0.02 },
        glow: [[0.56, 0.6, 5, 3.2, [0.006, 0.04, 0.024]], [0.6, 0.86, 5, 4, [0.004, 0.022, 0.014]], [0.62, 0.25, 3, 2, [0.006, 0.02, 0.022]]],
        bg: [0.0145, 0.0175, 0.018],
      };
    },
    places: {
      head: () => mid(0, l.from, -34),
      check: () => mid(l.from, l.to, -30),
      first: () => mid(l.to, l.shown, -30),
      rest: () => [560, 305, -480],
    },
  };
};
