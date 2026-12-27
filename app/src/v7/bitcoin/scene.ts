/**
 * Two houses at night. One is made of glass, the other has curtains.
 * Ported line by line from docs/v7-mockups/pages/src/monero/50-bitcoin.js.
 */
import { mix3, mul, noise3, rng } from "@/stage/geo";
import type { Geo, Scene, V3 } from "@/stage/types";

/** Where the two houses stand, and half their width, half their depth, the height of a wall and of the roof. */
const HX = [-78, 356], W = 118, D = 84, H = 128, R = 86;

/* kind 0: glass and frames · 1: people, table, coins · 2: curtains, lit from behind · 3: smoke
   4: the way from one house of the coins to the next · 5: those houses · 6: falling snow · 7: all that lies still */
const glsl = `
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.6+1.6*fract(seed*7.3))+seed*60.)*u_mo; float past=u_a[0];
  if(kind<.5){ float gl=pow(max(0.,sin(p.x*.02+p.y*.026-u_t*.6)),26.); c*=(.75+.35*tw+1.6*gl); }
  else if(kind<1.5){ c*=.80+.35*tw; }
  else if(kind<2.5){ float w=sin(q.x*30.+sin(u_t*.35+q.y*4.)*.8+seed*.3); p.z+=w*3.2+sin(u_t*.5+q.y*5.+q.x*9.)*1.6; c*=(.42+.58*w)*(.8+.3*tw)*(.86+.16*sin(u_t*.7+aux*2.)); }
  else if(kind<3.5){ float f=fract(u_t*.055+seed); p.y+=f*190.; p.x+=sin(f*5.+u_t*.3+seed*8.)*(6.+34.*f)+f*46.; p.z+=cos(f*4.+seed*11.)*22.*f; c*=sin(f*3.1416)*tw; size*=1.+2.2*f; }
  else if(kind<4.5){ float w=fract(u_t*.10+q.x); float d=aux-w; float pu=gs(d,.03)+.5*exp(-max(0.,-d)*8.)*step(d,0.); c*=(.25+2.0*pu)*past; size*=1.+.7*gs(d,.03)*past; }
  else if(kind<5.5){ c*=mix(.10,1.,past)*tw; }
  else if(kind<6.5){ float f=fract(u_t*(.05+.04*fract(seed*3.))+seed*9.); p.y=mix(620.,-40.,f); p.x+=sin(u_t*.5+seed*50.)*16.+f*40.; p.z+=cos(u_t*.4+seed*31.)*12.; c*=(.5+.6*tw)*smoothstep(0.,.08,f)*smoothstep(1.,.94,f); }
  else { c*=.55+.6*tw; }
}`;

const OR: V3 = [1.5, 0.7, 0.24], WA: V3 = [1.6, 0.98, 0.46];
const TAU = 6.283;

function* build(G: Geo): Generator<void> {
  const r = rng(2009), nz = noise3(4);
  const ln = (a: V3, b: V3, n: number, c: V3, s: number, k: number) => {
    for (let i = 0; i < n; i++) {
      const f = r();
      G.pt(a[0] + (b[0] - a[0]) * f + (r() - 0.5) * 1.1, a[1] + (b[1] - a[1]) * f + (r() - 0.5) * 1.1, a[2] + (b[2] - a[2]) * f + (r() - 0.5) * 1.1, mul(c, 0.55 + 0.5 * r()), s, k, r());
    }
  };
  /** A small standing figure. */
  const man = (x: number, y: number, z: number, h: number, c: V3, k: number) => {
    for (let i = 0; i < 620; i++) {
      const t = r();
      const w = (t < 0.48 ? 0.13 - 0.03 * t : t < 0.78 ? 0.165 - 0.05 * (t - 0.48) : t < 0.84 ? 0.05 : 0.088 * Math.sqrt(Math.max(0.05, 1 - Math.pow((t - 0.92) / 0.08, 2)))) * h * Math.sqrt(r()), a = r() * TAU;
      G.pt(x + Math.cos(a) * w, y + t * h, z + Math.sin(a) * w * 0.62, mul(c, 0.4 + 0.35 * r()), 1.35, k, r());
    }
  };

  for (let k = 0; k < 2; k++) {
    const X = HX[k], fr = k ? mul([0.78, 0.66, 0.58], 0.62) : OR, P = (x: number, y: number, z: number): V3 => [X + x, y, z];
    const E: [V3, V3][] = [
      [P(-W, 0, D), P(W, 0, D)], [P(-W, 0, -D), P(W, 0, -D)], [P(-W, 0, -D), P(-W, 0, D)], [P(W, 0, -D), P(W, 0, D)],
      [P(-W, H, D), P(W, H, D)], [P(-W, H, -D), P(W, H, -D)], [P(-W, H, -D), P(-W, H, D)], [P(W, H, -D), P(W, H, D)],
      [P(-W, 0, D), P(-W, H, D)], [P(W, 0, D), P(W, H, D)], [P(-W, 0, -D), P(-W, H, -D)], [P(W, 0, -D), P(W, H, -D)],
      [P(-W - 10, H, D + 8), P(0, H + R, D + 8)], [P(W + 10, H, D + 8), P(0, H + R, D + 8)], [P(-W - 10, H, -D - 8), P(0, H + R, -D - 8)], [P(W + 10, H, -D - 8), P(0, H + R, -D - 8)],
      [P(0, H + R, -D - 8), P(0, H + R, D + 8)], [P(-W - 10, H, -D - 8), P(-W - 10, H, D + 8)], [P(W + 10, H, -D - 8), P(W + 10, H, D + 8)],
    ];
    E.forEach((e, i) => {
      // of the house with curtains only the edges that a wall does not hide
      if (k && [1, 2, 3, 5, 6, 7, 10, 11, 14, 15].includes(i)) return;
      const l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1], e[1][2] - e[0][2]);
      ln(e[0], e[1], Math.round(l * (k ? 2.4 : 4.6)), fr, k ? 1.4 : 1.7, 0);
    });
    // the tiles of the roof
    for (let i = 0; i < (k ? 15000 : 3600); i++) {
      const u = r(), v = r(), sd = r() < 0.5 ? -1 : 1;
      G.pt(X + sd * (W + 10) * (1 - v), H + R * v + (k ? ((v * 11) % 1) * 2.4 : 0), (-1 + 2 * u) * (D + 8), mul(k ? [0.4, 0.34, 0.44] : OR, k ? (0.3 + 0.42 * ((v * 11) % 1) + (r() < 0.05 ? 0.4 : 0)) * 0.72 : 0.17), 1.4, k ? 7 : 0, r());
    }
    yield;
    if (!k) {
      // everything inside can be seen: the panes, the floor, two people, a table with coins, three shelves, a lamp
      for (let g = -2; g <= 2; g++) {
        ln(P((g * W) / 2.5, 0, D), P((g * W) / 2.5, H, D), 150, OR, 1.2, 0);
        ln(P((g * W) / 2.5, 0, -D), P((g * W) / 2.5, H, -D), 90, mul(OR, 0.6), 1.1, 0);
      }
      ln(P(-W, H * 0.5, D), P(W, H * 0.5, D), 300, OR, 1.2, 0);
      for (let i = 0; i < 4200; i++) G.pt(X + (r() * 2 - 1) * W, 0.5, (r() * 2 - 1) * D, mul(WA, 0.12 + 0.12 * r()), 1.3, 1, r());
      for (let q = 0; q < 2; q++) { man(X - 52, 1, 14, 80, [1.9, 1.35, 0.8], 1); man(X + 52, 1, 8, 76, [1.9, 1.35, 0.8], 1); }
      for (let i = 0; i < 1500; i++) {
        const a = r() * TAU, q = Math.sqrt(r()) * 27;
        G.pt(X + Math.cos(a) * q, 31 + (r() - 0.5) * 1.4, 3 + Math.sin(a) * q * 0.8, mul(WA, 0.55), 1.4, 1, r());
      }
      ln(P(0, 0, 3), P(0, 31, 3), 160, WA, 1.4, 1);
      for (const [dx, n] of [[-13, 5], [-3, 8], [7, 3], [15, 6]]) for (let c = 0; c < n; c++) for (let i = 0; i < 34; i++) {
        const a = r() * TAU;
        G.pt(X + dx + Math.cos(a) * 4.4, 33 + c * 2.5, 3 + Math.sin(a) * 3.6, [1.9, 1.3, 0.42], 1.5, 1, r());
      }
      for (let sh = 0; sh < 3; sh++) {
        ln(P(-W + 8, 36 + sh * 26, -D + 10), P(-W + 92, 36 + sh * 26, -D + 10), 160, WA, 1.3, 1);
        for (let j = 0; j < 9; j++) {
          const n = 2 + ((r() * 7) | 0);
          for (let c = 0; c < n; c++) for (let i = 0; i < 9; i++) {
            const a = r() * TAU;
            G.pt(X - W + 14 + j * 9 + Math.cos(a) * 3.2, 39 + sh * 26 + c * 2.2, -D + 10 + Math.sin(a) * 2.4, [1.7, 1.1, 0.36], 1.3, 1, r());
          }
        }
      }
      for (let i = 0; i < 260; i++) {
        const a = r() * TAU, h = r() * 2 - 1, q = Math.sqrt(1 - h * h);
        G.pt(X + Math.cos(a) * q * 5, 104 + h * 5, 3 + Math.sin(a) * q * 5, [2.1, 1.6, 0.9], 1.8, 1, r());
      }
      G.pt(X, 104, 3, [1.6, 1.15, 0.62], 30, 1, r());
      ln(P(0, 109, 3), P(0, H, 3), 50, WA, 1.1, 1);
    } else {
      // walls, windows with curtains, a door, a chimney and its smoke
      const wall: V3 = [0.46, 0.4, 0.46], frame: V3 = [0.9, 0.7, 0.5];
      for (let i = 0; i < 4200; i++) {
        const v = 1 - Math.sqrt(1 - r()), u = r() * 2 - 1, y = H + v * R;
        G.pt(X + u * W * (1 - v), y, D + 1, mul(wall, (0.26 + 0.24 * nz(u * 7, y * 0.08, 1)) * (((y % 9) / 9) * 0.35 + 0.65)), 1.45, 7, r());
      }
      for (let i = 0; i < 17000; i++) {
        const f = r() < 0.62, u = r() * 2 - 1, y = r() * H;
        const win = f && y > 38 && y < 100 && (Math.abs(u * W + 62) < 30 || Math.abs(u * W - 62) < 30), door = f && Math.abs(u * W) < 17 && y < 72;
        if (win || door) continue;
        const br = ((y % 9) / 9) * 0.35 + 0.65;
        G.pt(f ? X + u * W : X + (u < 0 ? -W : W), y, f ? D : (r() * 2 - 1) * D, mul(wall, (0.22 + 0.22 * nz(u * 7, y * 0.08, 1)) * br), 1.45, 7, r());
      }
      yield;
      for (const wx of [-62, 62]) {
        for (let i = 0; i < 9000; i++) {
          const u = r(), v = r();
          G.pt(X + wx - 30 + u * 60, 38 + v * 62, D + 1, mul(WA, (0.62 + 0.3 * Math.sin(v * 3.1)) * (0.55 + 0.25 * r())), 1.75, 2, r(), wx > 0 ? 1 : 0, u, v, 0);
        }
        ln(P(wx - 31, 37, D + 2), P(wx + 31, 37, D + 2), 130, frame, 1.4, 0);
        ln(P(wx - 31, 101, D + 2), P(wx + 31, 101, D + 2), 130, frame, 1.4, 0);
        ln(P(wx - 31, 37, D + 2), P(wx - 31, 101, D + 2), 130, frame, 1.4, 0);
        ln(P(wx + 31, 37, D + 2), P(wx + 31, 101, D + 2), 130, frame, 1.4, 0);
        G.pt(X + wx, 69, D + 4, mul(WA, 0.32), 92, 2, r(), 0, 0.5, 0.5, 0);
      }
      for (let i = 0; i < 2600; i++) G.pt(X - 17 + r() * 34, r() * 72, D + 1.5, mul([0.7, 0.4, 0.26], 0.24 + 0.12 * r()), 1.4, 7, r());
      ln(P(-18, 0, D + 2), P(-18, 73, D + 2), 110, frame, 1.3, 0);
      ln(P(18, 0, D + 2), P(18, 73, D + 2), 110, frame, 1.3, 0);
      ln(P(-18, 73, D + 2), P(18, 73, D + 2), 70, frame, 1.3, 0);
      for (let i = 0; i < 70; i++) G.pt(X + 11 + (r() - 0.5) * 2.4, 35 + (r() - 0.5) * 2.4, D + 4, [1.9, 1.4, 0.7], 1.5, 0, r());
      for (let i = 0; i < 2400; i++) {
        const a = (r() * 4) | 0, u = r() * 2 - 1;
        G.pt(X + 64 + (a < 2 ? u * 11 : (a - 2.5) * 22), H + 22 + r() * 74, -10 + (a < 2 ? (a - 0.5) * 22 : u * 11), mul([0.52, 0.42, 0.46], 0.3 + 0.25 * r()), 1.4, 7, r());
      }
      for (let i = 0; i < 2600; i++) G.pt(X + 64 + (r() - 0.5) * 10, H + 96, -10 + (r() - 0.5) * 10, mul([0.62, 0.62, 0.74], 0.11), 4.5, 3, r());
    }
    // a pool of light on the snow
    for (let i = 0; i < (k ? 5200 : 8200); i++) {
      const a = r() * TAU, q = Math.sqrt(r());
      G.pt(X + Math.cos(a) * q * (k ? 170 : 260), -1, D * 0.6 + Math.sin(a) * q * (k ? 150 : 210), mul(k ? WA : OR, (k ? 0.13 : 0.2) * (1 - q) * (0.5 + r())), 1.6, 7, r());
    }
    yield;
  }

  // passers-by
  for (const [x, z, h] of [[-268, 176, 56], [-236, 196, 60], [88, 214, 58], [122, 196, 54], [186, 226, 56], [226, 182, 57], [520, 190, 58]]) man(x, -1, z, h, [0.34, 0.36, 0.48], 7);

  // the houses that the coins were in before, five rows of them, and the way from each to one in the row before
  const OLD: [x: number, z: number, row: number][] = [];
  for (let i = 0; i < 34; i++) {
    const g = 1 + ((i / 7) | 0), x = HX[0] - 250 + (i % 7) * (104 + g * 16) - g * 46 + (r() - 0.5) * 56, z = -190 - g * 190 + (r() - 0.5) * 70, s = 0.4 - 0.022 * g;
    OLD.push([x, z, g]);
    for (const [a, b, c, d] of [[-W, 0, W, 0], [-W, H, W, H], [-W, 0, -W, H], [W, 0, W, H], [-W, H, 0, H + R], [W, H, 0, H + R]]) for (let j = 0; j < 34; j++) {
      const f = r();
      G.pt(x + (a + (c - a) * f) * s, (b + (d - b) * f) * s, z, mul(OR, 1.25), 1.7, 5, r());
    }
    for (let j = 0; j < 16; j++) G.pt(x + (r() - 0.5) * W * s, r() * H * s * 0.7, z, mul(WA, 1.2), 2, 5, r());
    G.pt(x, H * s * 0.45, z, mul(WA, 0.42), 26, 5, r());
  }
  for (const [x, z, g] of OLD) {
    let to: V3 = [0, 20, -D];
    if (g === 1) to[0] = HX[0] + (r() - 0.5) * 70;
    else { const c = OLD.filter((o) => o[2] === g - 1), o = c[(r() * c.length) | 0]; to = [o[0], 10, o[1]]; }
    const n = 120, s = r();
    for (let j = 0; j < n; j++) {
      const f = j / (n - 1);
      G.pt(x + (to[0] - x) * f, 10 + (to[1] - 10) * f + Math.sin(f * 3.1416) * 34, z + (to[2] - z) * f, mul(OR, 1.15), 1.8, 4, r(), f, s, 0, 0);
    }
  }
  yield;

  // snow on the ground, trees, snow in the air, stars
  for (let i = 0; i < 42000; i++) {
    const z = 560 - Math.pow(r(), 1) * 1700, x = (r() * 2 - 1) * (900 + (560 - z) * 0.4) + 80;
    G.pt(x, -3 + nz(x * 0.006, z * 0.006, 2) * 9, z, mul(mix3([0.44, 0.52, 0.76], [0.7, 0.72, 0.92], nz(x * 0.02, z * 0.02, 5)), 0.085 + 0.15 * r()), 1.35, 7, r());
    if (i % 8000 === 0) yield;
  }
  for (let t = 0; t < 46; t++) {
    const x = (r() * 2 - 1) * 1150 + 80, z = -240 - r() * 640;
    if (Math.abs(x - HX[0]) < 160 && z > -300) continue;
    const h = 90 + r() * 130;
    for (let i = 0; i < 360; i++) {
      const v = Math.pow(r(), 0.8), w = (1 - v) * h * 0.27 * (0.65 + 0.35 * ((v * 7) % 1)), a = r() * TAU;
      G.pt(x + Math.cos(a) * w, 6 + v * h, z + Math.sin(a) * w, mul([0.26, 0.36, 0.44], 0.17 + 0.16 * r()), 1.4, 7, r());
    }
  }
  yield;
  for (let i = 0; i < 5200; i++) G.pt((r() - 0.5) * 1900, 0, (r() - 0.5) * 1300, mul([0.86, 0.9, 1.1], 0.22 + 0.22 * r()), 1.6 + r() * 1.6, 6, r());
  for (let i = 0; i < 4200; i++) G.pt((r() - 0.5) * 4600, 120 + Math.pow(r(), 0.8) * 1500, -1800 - r() * 500, mul(mix3([1, 0.94, 0.88], [0.78, 0.86, 1.2], r()), 0.11 + 1.15 * Math.pow(r(), 10)), 1.6 + r() * 2, 7, r());
}

/** `mode` 0: tonight · 1: where the coins were before. */
export default (): Scene => ({
  cap: 330000,
  still: 8,
  cam: { yaw: -0.02, pitch: 0.115, d: 930, tx: 22, ty: 88, tz: 0, fov: 36 },
  glsl,
  build,
  state(v, a, set) {
    // the first picture has at once what was picked before it came
    a[0] += ((set.mode ?? 0) - a[0]) * (v.moving && a[1] ? 0.06 : 1); a[1] = 1;
    const m = a[0];
    return {
      exp: 1.12, ap: 4, focus: 880, fog: [2300, 4600], bloom: 1.08,
      cam: { ...this.cam, yaw: -0.02 + Math.sin(v.t * 0.06) * 0.1 - 0.1 * m, pitch: 0.115 + 0.2 * m + Math.sin(v.t * 0.05) * 0.008, d: 930 + 250 * m, ty: 88 + 52 * m },
      glow: [[0.44, 0.55, 2.6, 2.6, [0.075, 0.034, 0.012]], [0.8, 0.58, 3.2, 3, [0.046, 0.026, 0.014]], [0.5, 0.05, 1, 2, [0.01, 0.014, 0.032]]],
      bg: [0.0095, 0.0115, 0.0195],
    };
  },
  places: { btc: () => [HX[0] + 6, 214, 92], xmr: () => [HX[1] + 62, 101, 90] },
});
