/**
 * landing/boot/doors.ts — what the three doors show, as points in space, and from where they are looked at. The geometry and the cameras are
 * the mockup's. What the mempool's door holds comes from the feeds, and the arch has a stone for every choice of the facts file.
 *
 * A point is ten numbers: its seat (three), what it is, a seed, a value and its size (four), and three more that its own shader reads.
 */
import { mulberry32 } from "../../design/prng.ts";
import type { DoorFacts } from "../door-facts.ts";
import { LIMBS, TREE_FROM, TREE_UNTIL, TRUNK } from "../tree-data.ts";
import { clamp, ease, lerp } from "./flight.ts";
import type { Cloud, Vector } from "./orb.ts";
import { AA, BB } from "./shaders.ts";

export const DOOR_POINT = [3, 4, 3] as const;
const WIDE = 10;
const TURN = 6.2832;
const BATCH = 127;

type Put = (x: number, y: number, z: number, kind: number, seed: number, value: number, size: number, a?: number, b?: number, c?: number) => void;

/** A sheet that grows as points are put on it. */
function sheet(): { readonly put: Put; readonly cut: () => Cloud } {
  let data = new Float32Array(WIDE * 4096);
  let at = 0;
  return {
    put(x, y, z, kind, seed, value, size, a = 0, b = 0, c = 0) {
      if (at + WIDE > data.length) {
        const more = new Float32Array(data.length * 2);
        more.set(data);
        data = more;
      }
      data[at] = x;
      data[at + 1] = y;
      data[at + 2] = z;
      data[at + 3] = kind;
      data[at + 4] = seed;
      data[at + 5] = value;
      data[at + 6] = size;
      data[at + 7] = a;
      data[at + 8] = b;
      data[at + 9] = c;
      at += WIDE;
    },
    cut: () => ({ data: data.subarray(0, at), n: at / WIDE }),
  };
}

/* ---------- the mempool: the next block, and six that are mined ---------- */

const MINED = 6;
/** One grain is so many bytes, and so many grains make a side of a block. */
const GRAIN_BYTES = 100;
const SIDE = 18;
const CELL = 1 / SIDE;
/** Eighteen layers of grains fill a frame when a block may weigh this much. */
const FRAME_BYTES = 600_000;
const behind = (k: number) => 1.5 + k * 1.12;

/** The seat of a grain in its block, from the bottom up, and whether it lies on a side that is seen: 2 on top, 1 at a side, 0 inside. */
function seat(R: () => number, i: number, left: number, n: number, high: number) {
  const layer = SIDE * SIDE;
  const q = i % layer;
  const ix = q % SIDE;
  const iz = Math.floor(q / SIDE);
  return [
    left + (ix + 0.5) * CELL - 0.5 + (R() - 0.5) * CELL * 0.16,
    ((Math.floor(i / layer) + 0.5) * CELL + (R() - 0.5) * CELL * 0.12) * high,
    (iz + 0.5) * CELL - 0.5 + (R() - 0.5) * CELL * 0.16,
    i + layer >= n ? 2 : ix === 0 || iz === SIDE - 1 ? 1 : 0,
  ] as const;
}

/** The frames, the line of the median, the floor, the links from each block to the one before it, and the dust. */
export function* mempoolRoom(): Generator<void, Cloud> {
  const R = mulberry32(41);
  const { put, cut } = sheet();
  const edge = (a: Vector, b: Vector, n: number, dashed: number) => {
    for (let i = 0; i < n; i++) {
      const u = (i + R()) / n;
      put(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), 2, R(), dashed, 0.013, u);
    }
  };
  for (let k = -1; k < MINED; k++) {
    // the frame of the next block is dashed: it is not a block yet
    const next = k < 0;
    const [a, b] = [(next ? 0 : behind(k)) - 0.5, (next ? 0 : behind(k)) + 0.5];
    const n = next ? 130 : 90;
    for (const y of [0, 1])
      for (const [from, to] of [
        [[a, y, -0.5], [b, y, -0.5]],
        [[a, y, 0.5], [b, y, 0.5]],
        [[a, y, -0.5], [a, y, 0.5]],
        [[b, y, -0.5], [b, y, 0.5]],
      ] as const)
        edge(from, to, n, +next);
    for (const x of [a, b]) for (const z of [-0.5, 0.5]) edge([x, 0, z], [x, 1, z], n, +next);
    yield;
    for (const [x0, z0, x1, z1] of [
      [a, -0.5, b, -0.5],
      [a, 0.5, b, 0.5],
      [a, -0.5, a, 0.5],
      [b, -0.5, b, 0.5],
    ])
      for (let i = 0; i < 70; i++) {
        const u = (i + R()) / 70;
        put(lerp(x0, x1, u), 0.5, lerp(z0, z1, u), 3, R(), 0, 0.012, u);
      }
    yield;
  }
  for (let i = 0; i < 900; i++) {
    const u = i / 900;
    put(lerp(-0.9, behind(MINED - 1) + 0.9, u), 0.5, 0.5, 3, R(), 0, 0.01, u * 9);
  }
  yield;
  for (let x = -4; x <= 12.01; x += 0.5) {
    for (let i = 0; i < 150; i++) put(x, 0, lerp(-4, 4, (i + R()) / 150), 4, R(), x % 1 === 0 ? 1 : 0, 0.014);
    yield;
  }
  for (let z = -4; z <= 4.01; z += 0.5) {
    for (let i = 0; i < 340; i++) put(lerp(-4, 12, (i + R()) / 340), 0, z, 4, R(), z % 1 === 0 ? 1 : 0, 0.014);
    yield;
  }
  for (let k = -1; k < MINED - 1; k++)
    for (let i = 0; i < 46; i++) {
      const u = (i + R()) / 46;
      put(lerp((k < 0 ? 0 : behind(k)) + 0.5, behind(k + 1) - 0.5, u), 0.25, 0, 5, R(), 0, 0.016, k + 1 + u);
    }
  for (let i = 0; i < 4200; i++) {
    put(lerp(-3, 11, R()), R() * 2.4, lerp(-3.5, 3.5, R()), 6, R(), 0, 0.016 + R() * 0.02);
    if (!(i & BATCH)) yield;
  }
  return cut();
}

/** A payment, or as many bytes of one tier as the feed tells apart: when its grains begin to fall, on the door's own clock. */
export interface Piece {
  readonly tier: number;
  readonly bytes: number;
  readonly from: number;
}

/** What is in the frames: the pieces of the next block, the first at the bottom, and the last mined blocks. */
export function* mempoolGrains(pieces: readonly Piece[], blocks: readonly { readonly height: number; readonly bytes: number }[], limit: number): Generator<void, Cloud> {
  const { put, cut } = sheet();
  const high = FRAME_BYTES / limit;
  const grains = (bytes: number) => Math.max(1, Math.round(bytes / GRAIN_BYTES));
  const n = pieces.reduce((sum, p) => sum + grains(p.bytes), 0);
  const R = mulberry32(41);
  let i = 0;
  for (const { tier, bytes, from } of pieces) {
    const late = R();
    for (const end = i + grains(bytes); i < end; i++) {
      const [x, y, z, side] = seat(R, i, 0, n, high);
      put(x, y, z, 0, R(), side, 0.04, tier, from, late);
      if (!(i & BATCH)) yield;
    }
  }
  for (const [k, { height, bytes }] of blocks.slice(0, MINED).entries()) {
    const own = mulberry32(height);
    const all = Math.max(2, Math.round(bytes / GRAIN_BYTES));
    for (let j = 0; j < all; j++) {
      const [x, y, z, side] = seat(own, j, behind(k), all, high);
      put(x, y, z, 1, own(), side, 0.04, k);
      if (!(j & BATCH)) yield;
    }
  }
  return cut();
}

/* ---------- the tree: twelve years of commits ---------- */

const DAY = 864e5;
const PLANTED = Date.parse(TREE_FROM);
const DAYS = (Date.parse(TREE_UNTIL) - PLANTED) / DAY;
const HIGH = 2.25;
const MONTHS = TRUNK.length;
/** The days on which the whole network changed its rules together: RingCT, Bulletproofs, RandomX, CLSAG, and the ring of 16. */
const HOOPS = ["2017-01-10", "2018-10-18", "2019-11-30", "2020-10-17", "2022-08-13"].map((day) => (Date.parse(day) - PLANTED) / DAY / DAYS);

const counted = (() => {
  const by = new Float64Array(MONTHS + 1);
  TRUNK.forEach((n, month) => (by[month + 1] = n));
  for (const [, , , months] of LIMBS) for (const [month, n] of months) by[month + 1] += n;
  for (let i = 1; i <= MONTHS; i++) by[i] += by[i - 1];
  return by;
})();
/** What the tree shows of its history: the year, and how many commits there were by then. */
export function grown(play: number): { readonly year: string; readonly commits: number } {
  const p = Math.min(1, Math.max(0, play));
  const m = p * MONTHS;
  const i = Math.min(MONTHS - 1, Math.floor(m));
  return { year: String(new Date(PLANTED + p * DAYS * DAY).getUTCFullYear()), commits: Math.round(lerp(counted[i], counted[i + 1], m - i)) };
}

export function* treeOf(): Generator<void, Cloud> {
  const R = mulberry32(20140418);
  const { put, cut } = sheet();
  const axis = (y: number) => {
    const t = y / HIGH;
    return [0.09 * Math.sin(t * 2.6 + 0.5) * t, 0.07 * Math.sin(t * 2.1 + 2) * t] as const;
  };
  const thick = (y: number) => lerp(0.058, 0.009, Math.pow(clamp(y / HIGH, 0, 1), 0.8)) * (1 + Math.pow(Math.max(0, 1 - y / 0.16), 2) * 1.5);

  // the trunk: fourteen fibres that twist as they climb, laid down in order of time
  for (let i = 0; i < 20000; i++) {
    const b = Math.pow(R(), 0.92);
    const y = b * HIGH;
    const a0 = axis(y);
    const an = (Math.floor(R() * 14) / 14) * TURN + y * 1.25 + (R() - 0.5) * 0.3;
    const rr = thick(y) * (0.55 + 0.45 * Math.sqrt(R()));
    put(a0[0] + Math.cos(an) * rr, y, a0[1] + Math.sin(an) * rr, 0, R(), b, 0.012 + R() * 0.01, b);
    if (!(i & BATCH)) yield;
  }
  // every commit to it is a dot on a twig, at the height of its month
  let twig = 0;
  for (const [month, n] of TRUNK.entries()) {
    if (!n) continue;
    const act = Math.sqrt(Math.min(1, n / 170));
    const twigs = Array.from({ length: Math.max(1, Math.ceil(n / 8)) }, () => ({
      az: twig++ * 2.399963,
      el: 0.35 + R() * 0.6,
      len: (0.16 + 0.52 * R()) * (0.45 + 0.75 * act) * (1 - (0.3 * month) / MONTHS),
      b: (month + R()) / MONTHS,
    }));
    for (let i = 0; i < n; i++) {
      const t = twigs[Math.floor(R() * twigs.length)];
      const b = clamp(t.b + (R() - 0.5) * 0.004, 0, 1);
      const y = b * HIGH;
      const a0 = axis(y);
      const s = Math.pow(R(), 0.5) * t.len;
      const r0 = thick(y) + Math.cos(t.el) * s;
      const x = a0[0] + Math.cos(t.az) * r0 + (R() - 0.5) * 0.016;
      const up = y + Math.sin(t.el) * s + s * s * 0.5 + (R() - 0.5) * 0.012;
      put(x, up, a0[1] + Math.sin(t.az) * r0 + (R() - 0.5) * 0.016, 1, R(), b, 0.02 + R() * 0.014, b);
    }
    yield;
  }
  // the other repositories: each leaves the trunk at the height of its first commit and reaches today
  for (const [li, [, day, , months]] of LIMBS.entries()) {
    const b0 = day / DAYS;
    const y0 = b0 * HIGH;
    const a0 = axis(y0);
    const az = li * 2.399963 + 0.9;
    const reach = (0.55 + 0.55 * R()) * (0.55 + 0.8 * Math.sqrt(1 - b0)) + 0.15;
    const bend = 0.8 + R() * 0.5;
    const at = (u: number) => {
      const o = (reach * Math.sin(u * 1.45)) / Math.sin(1.45);
      const y = y0 + (HIGH - y0) * Math.pow(u, bend + 0.7) * 0.985 + 0.02 * u;
      const a1 = axis(Math.min(y, HIGH));
      const k = 1 - u * 0.5;
      return [a0[0] * k + a1[0] * (1 - k) + Math.cos(az) * o, y, a0[1] * k + a1[1] * (1 - k) + Math.sin(az) * o] as const;
    };
    for (let i = Math.round(1500 + 2600 * (1 - b0)); i > 0; i--) {
      const u = R();
      const q = at(u);
      const rr = lerp(0.022, 0.006, u) * Math.sqrt(R());
      const an = R() * TURN;
      const b = b0 + u * (1 - b0);
      put(q[0] + Math.cos(an) * rr, q[1] + (R() - 0.5) * rr, q[2] + Math.sin(an) * rr, 2, R(), b, 0.013 + R() * 0.009, b);
      if (!(i & BATCH)) yield;
    }
    for (const [month, n] of months)
      for (let i = 0; i < n; i++) {
        const b = clamp((month + R()) / MONTHS, b0, 1);
        const q = at((b - b0) / Math.max(1e-4, 1 - b0));
        const d = 0.015 + Math.abs(R() + R() - 1) * 0.13;
        const an = R() * TURN;
        const el = (R() - 0.3) * 1.4;
        put(q[0] + Math.cos(an) * Math.cos(el) * d, q[1] + Math.sin(el) * d, q[2] + Math.sin(an) * Math.cos(el) * d, 3, R(), b, 0.019 + R() * 0.013, b);
        if (!(i & BATCH)) yield;
      }
  }
  // ten roots: the sources that are read at each daily check
  for (let r = 0; r < 10; r++) {
    const az = (r / 10) * TURN + 0.3 + (R() - 0.5) * 0.3;
    const len = 0.62 + R() * 0.42;
    const dip = 0.1 + R() * 0.14;
    const wob = R() * TURN;
    for (let i = 0; i < 620; i++) {
      const s = R();
      const w = Math.sin(s * 5 + wob) * 0.05 * s;
      const rr = 0.02 * (1 - s) + 0.004;
      const x = Math.cos(az) * s * len - Math.sin(az) * w + (R() - 0.5) * rr;
      const y = -0.01 - dip * Math.pow(s, 1.25) + (R() - 0.5) * rr;
      put(x, y, Math.sin(az) * s * len + Math.cos(az) * w + (R() - 0.5) * rr, 4, R(), 0, 0.011 + R() * 0.008, s);
    }
    yield;
    for (let k = 0; k < 3; k++) {
      const s0 = 0.3 + R() * 0.5;
      const az2 = az + (R() < 0.5 ? -1 : 1) * (0.4 + R() * 0.5);
      const l2 = 0.18 + R() * 0.22;
      for (let i = 0; i < 130; i++) {
        const s = R();
        const y = -0.01 - dip * Math.pow(s0, 1.25) - s * 0.06;
        put(Math.cos(az) * s0 * len + Math.cos(az2) * s * l2, y, Math.sin(az) * s0 * len + Math.sin(az2) * s * l2, 4, R(), 0, 0.009, s0 + s * 0.3);
      }
    }
    yield;
  }
  for (const b of HOOPS) {
    const y = b * HIGH;
    const a0 = axis(y);
    const r0 = thick(y) + 0.045;
    for (let i = 0; i < 300; i++) {
      const an = (i / 300) * TURN;
      put(a0[0] + Math.cos(an) * r0, y + Math.sin(an + 1) * 0.012, a0[1] + Math.sin(an) * r0, 5, R(), b, 0.013, b);
    }
    yield;
  }
  for (let k = 1; k <= 4; k++) {
    for (let i = 0; i < 420 * k; i++) {
      const an = ((i + R()) / (420 * k)) * TURN;
      put(Math.cos(an) * k * 0.34, 0, Math.sin(an) * k * 0.34, 6, R(), 0, 0.01);
    }
    yield;
  }
  for (let i = 0; i < 3200; i++) {
    const an = R() * TURN;
    const r0 = Math.sqrt(R()) * 1.7;
    put(Math.cos(an) * r0, R() * HIGH * 1.1 - 0.1, Math.sin(an) * r0, 7, R(), 0, 0.012 + R() * 0.014);
    if (!(i & BATCH)) yield;
  }
  return cut();
}

/* ---------- the updates: an arch with a stone for every choice ---------- */

const SET = 0;
const LEANS = 1;
const LOOSE = 2;
const KEY = 3;

/** The lowest stones are the decided ones, then come those that lean, then the open ones. The keystone, in the middle, is the fork's date. */
export function* archOf({ done, lean, open }: DoorFacts): Generator<void, Cloud> {
  const R = mulberry32(383);
  const { put, cut } = sheet();
  const choices = done + lean + open;
  const [left, right] = [choices >> 1, choices - (choices >> 1)];
  const THICK = 0.24;
  const DEEP = 0.32;

  // the ellipse, measured, so that every stone of a side is as wide as the others
  const STEPS = 800;
  const run = [0];
  for (let i = 1, [px, py] = [AA, 0]; i <= STEPS; i++) {
    const [x, y] = [AA * Math.cos((i / STEPS) * Math.PI), BB * Math.sin((i / STEPS) * Math.PI)];
    run.push(run[i - 1] + Math.hypot(x - px, y - py));
    [px, py] = [x, y];
  }
  const angle = (part: number) => {
    const to = part * run[STEPS];
    let i = 1;
    while (i < STEPS && run[i] < to) i++;
    return ((i - 1 + (to - run[i - 1]) / (run[i] - run[i - 1] || 1)) / STEPS) * Math.PI;
  };
  const corner = (th: number, k: number) => {
    const [x, y] = [AA * Math.cos(th), BB * Math.sin(th)];
    const [nx, ny] = [x / (AA * AA), y / (BB * BB)];
    const l = Math.hypot(nx, ny) || 1;
    return [x + ((nx / l) * k * THICK) / 2, y + ((ny / l) * k * THICK) / 2] as const;
  };

  const key = 1 / (choices + 1);
  const side = (1 - key) / 2;
  interface Stone {
    readonly at: number;
    readonly wide: number;
    readonly low: number;
    readonly state: number;
  }
  const stones: Omit<Stone, "state">[] = [];
  for (let i = 0; i < left; i++) stones.push({ at: (i * side) / left, wide: side / left, low: i / Math.max(1, left) });
  for (let i = 0; i < right; i++) stones.push({ at: 1 - ((i + 1) * side) / right, wide: side / right, low: i / Math.max(1, right) + 0.017 });
  const all: Stone[] = stones
    .sort((a, b) => a.low - b.low)
    .map((stone, i) => ({ ...stone, state: i < done ? SET : i < done + lean ? LEANS : LOOSE }));
  all.push({ at: side, wide: key, low: 1, state: KEY });

  for (const { at, wide, low, state } of all) {
    const [t0, t1] = [angle(at + wide * 0.05), angle(at + wide * 0.95)];
    const Q = [corner(t0, -1), corner(t0, 1), corner(t1, 1), corner(t1, -1)];
    const cx = Q.reduce((sum, q) => sum + q[0], 0) / 4;
    const cy = Q.reduce((sum, q) => sum + q[1], 0) / 4;
    const L = Q.map((q) => [q[0] - cx, q[1] - cy] as const);
    const edges = state === LOOSE ? 22 : 30;
    const faces = [170, 54, 10, 70][state];
    const sides = [46, 14, 0, 20][state];
    for (let e = 0; e < 4; e++) {
      const [a, b] = [L[e], L[(e + 1) % 4]];
      for (let i = 0; i < edges; i++) {
        const u = (i + R()) / edges;
        put(lerp(a[0], b[0], u), lerp(a[1], b[1], u), DEEP / 2, state, R(), low, 0.017, cx, cy, 1);
        put(lerp(a[0], b[0], u), lerp(a[1], b[1], u), -DEEP / 2, state, R(), low, 0.015, cx, cy, 1);
      }
      for (let i = 0; i < edges * 0.6; i++) put(a[0], a[1], lerp(-DEEP / 2, DEEP / 2, (i + R()) / (edges * 0.6)), state, R(), low, 0.016, cx, cy, 1);
      for (let i = 0; i < sides; i++) {
        const u = R();
        put(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(-DEEP / 2, DEEP / 2, R()), state, R(), low, 0.02, cx, cy, 0);
      }
    }
    for (let i = 0; i < faces; i++) {
      const [u, v] = [R(), R()];
      const x = lerp(lerp(L[0][0], L[1][0], u), lerp(L[3][0], L[2][0], u), v);
      const y = lerp(lerp(L[0][1], L[1][1], u), lerp(L[3][1], L[2][1], u), v);
      put(x, y, ((i % 4 ? 1 : -1) * DEEP) / 2, state, R(), low, 0.021, cx, cy, 0);
    }
    // where a stone is not set, its seat is drawn
    if (state !== SET)
      for (let e = 0; e < 4; e++)
        for (let i = 0; i < 16; i++) {
          const u = (i + R()) / 16;
          put(lerp(Q[e][0], Q[(e + 1) % 4][0], u), lerp(Q[e][1], Q[(e + 1) % 4][1], u), DEEP / 2, 6, R(), u, 0.011);
        }
    yield;
  }
  for (let x = -5; x <= 5.01; x += 0.5) {
    for (let i = 0; i < 140; i++) put(x, 0, lerp(-4, 4, (i + R()) / 140), 4, R(), x % 1 === 0 ? 1 : 0, 0.014);
    yield;
  }
  for (let z = -4; z <= 4.01; z += 0.5) {
    for (let i = 0; i < 200; i++) put(lerp(-5, 5, (i + R()) / 200), 0, z, 4, R(), z % 1 === 0 ? 1 : 0, 0.014);
    yield;
  }
  const [wideIn, highIn] = [AA - THICK * 0.7, BB - THICK * 0.7];
  for (let i = 0; i < 3400; ) {
    const x = (R() * 2 - 1) * wideIn;
    const y = 0.02 + R() * highIn;
    if ((x / wideIn) ** 2 + (y / highIn) ** 2 > 0.92) continue;
    i++;
    put(x, y, R() * 8, 5, R(), 0, 0.013 + R() * 0.014);
    if (!(i & BATCH)) yield;
  }
  for (let i = 0; i < 2600; i++) {
    put(lerp(-4, 4, R()), R() * 2.6, lerp(-3.5, 3.5, R()), 7, R(), 0, 0.014 + R() * 0.016);
    if (!(i & BATCH)) yield;
  }
  return cut();
}

/* ---------- from where they are looked at ---------- */

const minus = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Vector): Vector => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function look(from: Vector, to: Vector) {
  const f = unit(minus(to, from));
  const r = unit(cross(f, [0, 1, 0]));
  return { u_cam: from, u_r: r, u_u: cross(r, f), u_f: f };
}

export const mempoolView = (t: number, wide: number, hot: number) => {
  const at: Vector = [2.95, 0.36, 0];
  const phi = ((52 + 3.5 * Math.sin(t * 0.16)) * Math.PI) / 180;
  const el = ((24 + 1.6 * Math.sin(t * 0.11 + 1)) * Math.PI) / 180;
  const D = 8.2 * (1 - 0.07 * hot);
  return {
    ...look([at[0] - Math.cos(el) * Math.cos(phi) * D, at[1] + Math.sin(el) * D, at[2] + Math.cos(el) * Math.sin(phi) * D], at),
    u_foc: 3.5 * clamp(wide / 1.74, 0.55, 1),
    u_sweep: -2 + ((t * 1.3) % 13),
  };
};

/** The tree grows for eleven seconds, stands for seven and begins again. */
export const treePlay = (t: number) => {
  const ph = t % 19.5;
  const q = clamp(ph / 11, 0, 1);
  return { play: (q * q * (3 - 2 * q) * 0.3 + q * 0.7) * 1.02, fade: 1 - ease((ph - 18.5) / 0.8) };
};
export const treeView = (t: number, hot: number) => {
  const th = 0.6 + t * 0.15;
  const D = 5.7 - 0.4 * hot;
  return { ...look([Math.sin(th) * D, 1.5, Math.cos(th) * D], [0, 1.12, 0]), u_foc: 3.15 };
};

export const archView = (t: number, hot: number) => {
  const yaw = 0.1 + 0.4 * Math.sin(t * 0.21);
  const el = 0.15 + 0.03 * Math.sin(t * 0.13);
  const D = 6.1 * (1 - 0.07 * hot);
  return { ...look([Math.sin(yaw) * Math.cos(el) * D, 1 + Math.sin(el) * D, Math.cos(yaw) * Math.cos(el) * D], [0, 1, 0]), u_foc: 3 };
};
