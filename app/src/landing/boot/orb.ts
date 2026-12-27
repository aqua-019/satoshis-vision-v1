/**
 * landing/boot/orb.ts — the points of the orb, as the mockup seats them: a light for every node that the census reached, arcs between
 * neighbours, the grid and the dust, and around it the belt of the pool and the last blocks, one grain for every 100 bytes. Without a
 * census there are no lights, and without a pool or blocks no belt.
 *
 * A point is seven numbers: its seat (three), what it is (0 light, 1 arc, 2 grid, 3 belt, 4 inner dust), a seed, a value of its own, and
 * its size.
 */
import { mulberry32 } from "../../design/prng.ts";
import { clamp } from "./flight.ts";

export const ORB_POINT = [3, 4] as const;
const WIDE = 7;
const TURN = 6.2832;
/** So many points are made between two looks at the clock. */
const BATCH = 127;

export type Vector = readonly [number, number, number];
export interface Nodes {
  readonly reachable: number;
  readonly seen: number;
  readonly tor: number;
}
export interface Cloud {
  readonly data: Float32Array;
  readonly n: number;
}
export interface Orb extends Cloud {
  readonly lights: readonly Vector[];
}

function sheet(room: number) {
  const data = new Float32Array(room * WIDE);
  let at = 0;
  return {
    data,
    put(x: number, y: number, z: number, kind: number, seed: number, value: number, size: number) {
      data[at] = x;
      data[at + 1] = y;
      data[at + 2] = z;
      data[at + 3] = kind;
      data[at + 4] = seed;
      data[at + 5] = value;
      data[at + 6] = size;
      at += WIDE;
    },
  };
}

/** `share` is how many of the points a weak machine gets. The lights are never fewer than the nodes. */
export function* orbOf(share: number, nodes: Nodes | null): Generator<void, Orb> {
  const R = mulberry32(20261216);
  const gauss = () => (R() + R() + R() + R() - 2) / 2;
  const N = nodes ? nodes.reachable : 0;
  const torShare = nodes?.seen ? nodes.tor / nodes.seen : 0;
  // the mockup was made for some hundred nodes. Of thousands each gets a smaller cloud
  const crowd = share * Math.min(1, 600 / Math.max(1, N));

  const lights: { v: Vector; tor: number; s: number }[] = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N;
    const r = Math.sqrt(1 - y * y);
    const ph = i * 2.399963;
    const v = [Math.cos(ph) * r + gauss() * 0.11, y + gauss() * 0.11, Math.sin(ph) * r + gauss() * 0.11];
    const L = Math.hypot(...v);
    lights.push({ v: [v[0] / L, v[1] / L, v[2] / L], tor: R() < torShare ? 1 : 0, s: R() });
  }
  yield;

  // each light is joined to its two nearest neighbours, and each pair only once
  const pairs: [number, number][] = [];
  const joined = new Set<number>();
  for (let i = 0; i < N; i++) {
    const a = lights[i].v;
    let [first, second, near, next] = [-1, -1, 9, 9];
    for (let j = 0; j < N; j++) {
      if (j === i) continue;
      const b = lights[j].v;
      const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      if (d < near) {
        next = near;
        second = first;
        near = d;
        first = j;
      } else if (d < next) {
        next = d;
        second = j;
      }
    }
    for (const j of [first, second]) {
      const key = i < j ? i * N + j : j * N + i;
      if (j < 0 || joined.has(key)) continue;
      joined.add(key);
      pairs.push([i, j]);
    }
    if (!(i & 7)) yield;
  }

  const perLight = Math.round(84 * crowd);
  const perArc = Math.round(120 * crowd);
  const perLine = Math.round(560 * share);
  const shell = Math.round(38000 * share);
  const inner = Math.round(12000 * share);
  const n = N * (1 + perLight) + pairs.length * perArc + (7 + 12) * perLine + shell + inner;
  const { data, put } = sheet(n);

  for (const { v, tor, s } of lights) {
    put(v[0], v[1], v[2], 0, s, tor, 3.4);
    for (let i = 0; i < perLight; i++) {
      const d = 0.007 + Math.abs(gauss()) * 0.022;
      const x = v[0] + gauss() * d;
      const y = v[1] + gauss() * d;
      const z = v[2] + gauss() * d;
      const L = Math.hypot(x, y, z) / (1 + gauss() * 0.006);
      put(x / L, y / L, z / L, 0, s, tor, 1.1 + R() * 1.1);
    }
    yield;
  }
  for (const [i, j] of pairs) {
    const [a, b] = [lights[i].v, lights[j].v];
    const s = R();
    const om = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
    const so = Math.sin(om) || 1;
    for (let k = 0; k < perArc; k++) {
      const u = (k + R()) / perArc;
      const wa = Math.sin((1 - u) * om) / so;
      const wb = Math.sin(u * om) / so;
      const lift = 1 + 0.06 * Math.sin(Math.PI * u);
      put((a[0] * wa + b[0] * wb) * lift, (a[1] * wa + b[1] * wb) * lift, (a[2] * wa + b[2] * wb) * lift, 1, s, u, 1.25);
    }
    yield;
  }
  for (let la = -60; la <= 60; la += 20) {
    const y = Math.sin((la * Math.PI) / 180);
    const r = Math.cos((la * Math.PI) / 180);
    for (let k = 0; k < perLine; k++) {
      const a = ((k + R()) / perLine) * TURN;
      put(Math.cos(a) * r, y, Math.sin(a) * r, 2, R(), 1, 1.05);
    }
    yield;
  }
  for (let me = 0; me < 12; me++) {
    const ph = (me / 12) * TURN;
    for (let k = 0; k < perLine; k++) {
      const a = ((k + R()) / perLine) * Math.PI - Math.PI / 2;
      put(Math.cos(a) * Math.cos(ph), Math.sin(a), Math.cos(a) * Math.sin(ph), 2, R(), 1, 1.05);
    }
    yield;
  }
  for (let i = 0; i < shell; i++) {
    const y = R() * 2 - 1;
    const r = Math.sqrt(1 - y * y);
    const a = R() * TURN;
    put(Math.cos(a) * r, y, Math.sin(a) * r, 2, R(), 0, 1.05);
    if (!(i & BATCH)) yield;
  }
  for (let i = 0; i < inner; i++) {
    const y = R() * 2 - 1;
    const r = Math.sqrt(1 - y * y);
    const a = R() * TURN;
    const q = Math.cbrt(R()) * 0.9;
    put(Math.cos(a) * r * q, y * q, Math.sin(a) * r * q, 4, R(), 0, 1);
    if (!(i & BATCH)) yield;
  }
  return { data, n, lights: lights.map((light) => light.v) };
}

const GRAIN_BYTES = 100;
/** The belt has no more grains of the pool than this. A pool of more than 10 MB is thinned out. */
const MOST = 100_000;

/** The belt. Each tier and each block draws from a stream of its own, so a grain keeps its seat while the pool grows and shrinks. */
export function* beltOf(
  pool: readonly { readonly bytes: number }[] | null,
  blocks: readonly { readonly height: number; readonly bytes: number }[],
): Generator<void, Cloud> {
  const waits = (pool ?? []).map((tier) => Math.round(tier.bytes / GRAIN_BYTES));
  const thin = Math.min(1, MOST / Math.max(1, waits.reduce((a, b) => a + b, 0)));
  const rings = [
    ...waits.map((grains, tier) => ({ grains: Math.round(grains * thin), ring: 0, seed: 7001 + tier, what: tier, size: 1.9 })),
    ...blocks.map(({ height, bytes }, i) => ({
      grains: Math.round(bytes / GRAIN_BYTES),
      ring: 1 + ((5 - (height % 4)) % 4),
      seed: height,
      what: i ? 4 : 6, // the newest block is brighter than those before it
      size: 1.7,
    })),
  ];
  const n = rings.reduce((sum, r) => sum + r.grains, 0);
  const { data, put } = sheet(n);
  for (const { grains, ring, seed, what, size } of rings) {
    const R = mulberry32(seed);
    for (let i = 0; i < grains; i++) {
      put(R() * TURN, 1.3 + 0.085 * ring + R() * 0.05, ring, 3, R(), what, size);
      if (!(i & BATCH)) yield;
    }
  }
  return { data, n };
}
