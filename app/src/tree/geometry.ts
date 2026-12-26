/* Where every grain of the tree stands, and from which day on. It runs in the worker.

   This is the geometry of docs/v7-mockups/tree.html, number for number: each random draw is taken in the mockup's
   order, so one record always grows one tree. That is why the parts below cannot change places. Nothing here ever
   moves. Every grain has a birth day, and growth only adds.

   A grain is a place (Ap: x, y, z), a birth and an end (At), and a kind, a seed, a measure along its strand and a
   size (Ak). The shader decides from these and the day shown what it is. The kinds: 0 wood, 1 twig, 2 dotted twig,
   3 commit, 4 leaf stem, 5 leaf tip, 6 root, 7 chat message, 8 knot of a merge, 9 ring, 10 air, 11 room ahead,
   12 commit on the limb itself, 13 wood of the model, 14 ground. */

import { mulberry32 } from "../design/prng.ts";
import { DS, grown, K, pathPoints, trunkHeight, TW, TWMAX, type Facts, type Limb, type Merges } from "./facts.ts";
import { clamp, YEAR, yearOf, yearStart } from "./time.ts";

const EXPN = 0.62, GA = 2.399963, FOREVER = 9999;

type Vec = [number, number, number];
/** Points every DS units: place, direction, and the two directions across it. */
interface Path { P: Float32Array; Tn: Float32Array; N: Float32Array; B: Float32Array; n: number }
interface Spot { x: number; y: number; z: number; i: number }

function mkPath(n: number, p0: Vec, dir: (s: number) => Vec): Path {
  const P = new Float32Array(n * 3), Tn = new Float32Array(n * 3), N = new Float32Array(n * 3), B = new Float32Array(n * 3);
  let [x, y, z] = p0, nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < n; i++) {
    const d = dir(i * DS), l = Math.hypot(d[0], d[1], d[2]) || 1, tx = d[0] / l, ty = d[1] / l, tz = d[2] / l;
    if (!i) {
      if (Math.abs(ty) < 0.9) ny = 1;
      else nx = 1;
    }
    const dp = nx * tx + ny * ty + nz * tz;
    nx -= dp * tx; ny -= dp * ty; nz -= dp * tz;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const a = i * 3;
    P[a] = x; P[a + 1] = y; P[a + 2] = z;
    Tn[a] = tx; Tn[a + 1] = ty; Tn[a + 2] = tz;
    N[a] = nx; N[a + 1] = ny; N[a + 2] = nz;
    B[a] = ty * nz - tz * ny; B[a + 1] = tz * nx - tx * nz; B[a + 2] = tx * ny - ty * nx;
    x += tx * DS; y += ty * DS; z += tz * DS;
  }
  return { P, Tn, N, B, n };
}

const shared: Spot = { x: 0, y: 0, z: 0, i: 0 };
function at(p: Path, s: number, o: Spot = shared): Spot {
  const f = clamp(s / DS, 0, p.n - 1.001), i = f | 0, t = f - i, a = i * 3;
  o.x = p.P[a] + (p.P[a + 3] - p.P[a]) * t;
  o.y = p.P[a + 1] + (p.P[a + 4] - p.P[a + 1]) * t;
  o.z = p.P[a + 2] + (p.P[a + 5] - p.P[a + 2]) * t;
  o.i = a;
  return o;
}
const spot = (): Spot => ({ x: 0, y: 0, z: 0, i: 0 });

/** What can be picked. The letters are the mockup's: root, root group, merge, commit, comment, conversation,
    twig, commit on the limb, tag, upgrade, statement, chat, hoop. */
export const PICKS = "rgncmvbdtuwky";
export type Pick = "r" | "g" | "n" | "c" | "m" | "v" | "b" | "d" | "t" | "u" | "w" | "k" | "y";

export interface Shape {
  /** grains, ends of lines */
  n: number; ni: number;
  Ap: Float32Array; At: Float32Array; Ak: Float32Array; Ix: Uint32Array;
  /** the limbs' and the twigs' own points, one after the other, and where each begins */
  paths: Float32Array; pathAt: Uint32Array; twigs: Float32Array; twigAt: Uint32Array;
  /** when each commit and each comment of a twig stands */
  commits: Float32Array[]; comments: Float32Array[];
  /** where a thing's box points at: three numbers for each */
  spots: Record<Exclude<Pick, "c" | "m" | "v" | "b">, Float32Array>;
  /** kind, which one, which of its events, place, birth, end */
  picks: { ty: Uint8Array; ref: Uint16Array; ev: Uint8Array; p: Float32Array; t: Float64Array; te: Float64Array };
  shells: { y: number; t: number; h: number; r: number }[];
  /** how many grains and how many lines there are up to the end of each of nine parts (./parts.ts) */
  points: number[]; lines: number[];
}

/** @param rho how much there is of what only fills, @param pd how many grains stand on the same fibre */
export function growTree(F: Facts, M: Merges, rho: number, pd: number): Shape {
  const R = mulberry32(20261214), R2 = mulberry32(977);
  let cap = 1 << 20, n = 0, Ap = new Float32Array(cap * 3), At = new Float32Array(cap * 2), Ak = new Float32Array(cap * 4), icap = 1 << 21, ni = 0, Ix = new Uint32Array(icap);
  const wider = <A extends Float32Array | Uint32Array>(a: A, length: number): A => {
    const b = new (a.constructor as new (n: number) => A)(length);
    b.set(a);
    return b;
  };
  const P = (x: number, y: number, z: number, tb: number, te: number, kind: number, seed: number, g: number, size: number): number => {
    if (n >= cap) {
      cap *= 2;
      Ap = wider(Ap, cap * 3); At = wider(At, cap * 2); Ak = wider(Ak, cap * 4);
    }
    let a = n * 3;
    Ap[a] = x; Ap[a + 1] = y; Ap[a + 2] = z;
    a = n * 2;
    At[a] = tb; At[a + 1] = te;
    a = n * 4;
    Ak[a] = kind; Ak[a + 1] = seed; Ak[a + 2] = g; Ak[a + 3] = size;
    return n++;
  };
  const Ln = (i: number, j: number): void => {
    if (ni + 2 > icap) Ix = wider(Ix, (icap *= 2));
    Ix[ni++] = i; Ix[ni++] = j;
  };
  /** A grain beside a path: c along one direction across it, d along the other. */
  const beside = (p: Path, q: Spot, c: number, d: number, tb: number, te: number, kind: number, seed: number, g: number, size: number): number =>
    P(q.x + p.N[q.i] * c + p.B[q.i] * d, q.y + p.N[q.i + 1] * c + p.B[q.i + 1] * d, q.z + p.N[q.i + 2] * c + p.B[q.i + 2] * d, tb, te, kind, seed, g, size);

  const pk = { ty: [] as number[], ref: [] as number[], ev: [] as number[], p: [] as number[], t: [] as number[], te: [] as number[] };
  const pick = (ty: Pick, ref: number, x: number, y: number, z: number, t: number, te = 1e9, ev = 0): void => {
    pk.ty.push(PICKS.indexOf(ty)); pk.ref.push(ref); pk.ev.push(ev); pk.p.push(x, y, z); pk.t.push(t); pk.te.push(te);
  };
  const spots = Object.fromEntries([..."rgndtuwky"].map((k) => [k, [] as number[]])) as Record<keyof Shape["spots"], number[]>;
  /** A thing with one place: its box points there and it is picked there. */
  const stand = (ty: keyof Shape["spots"], ref: number, x: number, y: number, z: number, t: number): void => {
    spots[ty].push(x, y, z);
    pick(ty, ref, x, y, z, t);
  };
  const { now, fut, nowYear } = F;
  /** What the last day still brought after the check stands with the check. */
  const seen = (t: number): number => (t > now && Math.floor(t) === Math.floor(now) ? now : t);

  /* --- skeleton: the trunk, then one limb for each repository, sprouting at the height of its first commit --- */
  const limbs = F.limbs, paths: Path[] = [], trunk = limbs[0], path = (id: string): number => limbs.findIndex((L) => L.id === id);
  paths.push(mkPath(trunk.points, [0, 0, 0], (s) => [0.1 * Math.cos(s / 90 + 1) + 0.05 * Math.cos(s / 37), 1, 0.09 * Math.cos(s / 75 + 2.2) + 0.05 * Math.sin(s / 29)]));
  const stem = paths[0];
  const sprout = (L: Limb, az: number, e0: number, e1: number, Ls: number): void => {
    const b = at(stem, grown(trunk, L.born), spot()), ph = R() * 6, p2 = R() * 6, p3 = R() * 6;
    paths.push(mkPath(L.points, [b.x, b.y, b.z], (s) => {
      const el = e1 - (e1 - e0) * Math.exp(-s / Ls) + 0.1 * Math.sin(s / 45 + p3), a = az + 0.22 * Math.sin(s / 70 + ph) + 0.1 * Math.sin(s / 23 + p2), c = Math.cos(el);
      return [c * Math.cos(a), Math.sin(el), c * Math.sin(a)];
    }));
  };
  limbs.filter((L) => !L.trunk && !L.release && L.sapling === undefined).forEach((L, i) => sprout(L, 0.35 + i * GA, 0.15 + 0.25 * R(), 0.98 + 0.12 * R(), 200));
  limbs.filter((L) => L.release).forEach((L, i) => sprout(L, 2.1 + i * GA, 0.2 + 0.25 * R(), 0.62 + 0.1 * R(), 160));

  /* --- roots: one main root for each group of sources, one rootlet for each source --- */
  const rootPaths: Path[] = [];
  F.groups.forEach((grp, j) => {
    const az = 0.3 + (j * Math.PI * 2) / F.groups.length, ns = grp.kids.length, Lr = 150 + 13 * ns, ph = R() * 6;
    const p = mkPath(pathPoints(Lr), [0, 3, 0], (s) => {
      const el = -(0.06 + 0.5 * (1 - Math.exp(-s / 80))), a = az + 0.3 * Math.sin(s / 60 + ph), c = Math.cos(el);
      return [c * Math.cos(a), Math.sin(el), c * Math.sin(a)];
    });
    rootPaths.push(p);
    for (let k = 0, strands = Math.round((8 + 2 * ns) * Math.max(0.6, rho)); k < strands; k++) {
      const th = R() * 6.283, tw = (R() - 0.5) * 0.05, u = 0.3 + 0.7 * R(), sd = R();
      let prev = -1;
      for (let s = R() * 6; s < Lr; s += 2.5 / pd) {
        const rr = (1.2 + 7 * Math.pow(1 - s / Lr, 1.2) + 9 * Math.exp(-s / 14)) * u;
        const id = beside(p, at(p, s), Math.cos(th + tw * s) * rr, Math.sin(th + tw * s) * rr, -FOREVER, FOREVER, 6, sd, -s, 1);
        if (prev >= 0) Ln(prev, id);
        prev = id;
      }
    }
    grp.kids.forEach((root, k) => {
      const s0 = 46 + ((k + 0.5) / ns) * (Lr - 58), b = at(p, s0, spot()), side = k % 2 ? 1 : -1, a1 = az + side * (0.7 + 0.5 * R()), len = 38 + R() * 34, p1 = R() * 6;
      const rp = mkPath(pathPoints(len), [b.x, b.y, b.z], (s) => {
        const el = -(0.25 + 0.35 * (s / len)) + 0.12 * Math.sin(s / 11 + p1), a = a1 + side * 0.4 * (s / len), c = Math.cos(el);
        return [c * Math.cos(a), Math.sin(el), c * Math.sin(a)];
      });
      for (let f = 0; f < 3; f++) {
        const th = f * 2.1 + R(), sd = R();
        let prev = -1;
        for (let s = 0; s < len; s += 1.6 / pd) {
          const rr = 0.7 * (1 - s / len) + 0.12;
          const id = beside(rp, at(rp, s), Math.cos(th + s * 0.2) * rr, Math.sin(th + s * 0.2) * rr, -FOREVER, FOREVER, 6, sd, -(s0 + s), 1);
          if (prev >= 0) Ln(prev, id);
          prev = id;
        }
      }
      const e = at(rp, len - 1, spot());
      P(e.x, e.y, e.z, -FOREVER, FOREVER, 6, R(), -(s0 + len), 3.2);
      stand("r", root, e.x, e.y, e.z, -FOREVER);
    });
    const m = at(p, Lr * 0.45, spot());
    stand("g", j, m.x, m.y, m.z, -FOREVER);
    for (let h = 0; h < Math.round(46 * rho); h++) {
      const q = at(p, 20 + R() * (Lr - 24), spot());
      let { x, y, z } = q, a = R() * 6.283, el = -0.2 - R() * 0.9, prev = -1;
      const sd = R(), m2 = 5 + ((R() * 7) | 0);
      for (let k = 0; k < m2; k++) {
        const id = P(x, y, z, -FOREVER, FOREVER, 6, sd, -200 - k * 3, 0.8);
        if (prev >= 0) Ln(prev, id);
        prev = id;
        a += (R() - 0.5) * 0.9; el += (R() - 0.5) * 0.5;
        x += Math.cos(el) * Math.cos(a) * 3; y += Math.sin(el) * 3; z += Math.cos(el) * Math.sin(a) * 3;
      }
    }
  });
  /* saplings in the same soil: sources that are no Monero repositories */
  for (const L of limbs) {
    if (L.sapling === undefined) continue;
    const b = at(rootPaths[L.sapling], 112, spot()), lean = R() * 6;
    paths.push(mkPath(L.points, [b.x, 0, b.z], (s) => [0.12 * Math.cos(s / 20 + lean), 1, 0.12 * Math.sin(s / 17 + lean)]));
  }

  /* --- wood: every year lays a sheath over every limb. One fibre for every six commits of that year on the trunk, one for
         each elsewhere. After the last recorded moment the model lays them, at the pace of the year before it. --- */
  limbs.forEach((L, l) => {
    const by = F.years[L.id], pace = by[F.paceYear] ?? 0, p = paths[l], repo = !!F.by[L.id];
    for (let y = yearOf(Math.max(0, L.born)); y < yearOf(fut); y++) {
      const model = y > nowYear, tA = y === nowYear + 1 ? now : Math.max(L.born, yearStart(y));
      if (tA >= L.stop) break;
      const tB = Math.min(y === nowYear ? now : yearStart(y + 1), L.stop);
      if (tB <= tA) continue;
      // A line without a commit in the pace year does not grow on. A limb the checks still read does.
      if (model && ((L.release && !L.release.alive) || (!pace && repo && !F.items.some((it) => it.r === L.id)))) break;
      let ns = model ? Math.max(2, Math.round((pace / (L.trunk ? 14 : 3)) * rho)) : Math.max(L.lead, Math.round(((by[y] ?? 0) / (L.trunk ? 6 : 1)) * rho));
      if (L.release && !L.release.rel) ns = L.lead;
      const sPrev = grown(L, tA), sEnd = grown(L, tB), w = L.w, step = model ? 5 : L.step, fine = !model && y === nowYear; // pd adds grains along each fibre. It never adds or moves a fibre.
      for (let k = 0; k < ns; k++) {
        const th = R() * 6.283, tw = (R() < 0.5 ? -1 : 1) * (0.004 + 0.01 * R()) * (L.trunk ? 1 : 2.2), u = 0.12 + 0.88 * R(), ub = R(), sd = R(), wob = R() * 6;
        let prev = -1;
        for (let s = R() * Math.min(10, sEnd * 0.1); s < sEnd - 0.05;) {
          const q = at(p, s), rc = w * Math.pow(sEnd - s, EXPN), rp = s < sPrev ? w * Math.pow(sPrev - s, EXPN) : 0;
          let rr = rp + (rc - rp) * u;
          if (L.trunk) rr *= 1 + 0.9 * Math.exp(-s / 16);
          rr += 0.04;
          const a = th + tw * s + 0.05 * Math.sin(s / 9 + wob);
          const tb = Math.max(tA + ub * (tB - tA) * (s / sEnd) * 0.9, L.born + (s * YEAR) / L.rate + 0.03 * sd);
          const ds = (fine && sEnd - s < 70 ? (sEnd - s < 16 ? 0.35 : 0.9) : step) / pd;
          const id = beside(p, q, Math.cos(a) * rr, Math.sin(a) * rr, tb, (ds * pd) / step, model ? 13 : 0, sd, L.g0 + s, L.trunk ? 1 : ns <= 14 ? 1.6 : 1.3);
          if (prev >= 0) Ln(prev, id);
          prev = id;
          s += ds;
        }
      }
    }
  });

  /* --- every merge in the history: a twig from its first commit to its merge. Merged, it turns orange, then cools to amber
         wood, and stays. --- */
  let twist = 0;
  /** The direction a twig leaves its limb in. */
  const away = (p: Path, i: number, th: number, el: number): Vec => {
    const ce = Math.cos(el), se = Math.sin(el), c = Math.cos(th), s = Math.sin(th);
    return [ce * (c * p.N[i] + s * p.B[i]) + se * p.Tn[i], ce * (c * p.N[i + 1] + s * p.B[i + 1]) + se * p.Tn[i + 1], ce * (c * p.N[i + 2] + s * p.B[i + 2]) + se * p.Tn[i + 2]];
  };
  for (let m0 = 0; m0 < M.tm.length; m0++) {
    const L = limbs[M.limb[m0]], p = paths[M.limb[m0]], tm = M.tm[m0], tO = Math.max(L.born + 0.5, tm - Math.max(0.6, M.dur[m0])), d2 = tm - tO;
    const b = at(p, grown(L, tO)), bi = b.i;
    let { x, y, z } = b;
    const [dx, dy, dz] = away(p, bi, twist++ * GA + R() * 0.4, 0.3 + 0.6 * R());
    const Lg = clamp(d2 * TW, 2.5, TWMAX), m = clamp(Math.ceil((Lg * pd) / (0.9 / Math.sqrt(rho))), 5, Math.round(110 * pd)), st = Lg / (m - 1), w1 = R() * 6, sd = R(), nb = Math.min(M.nc[m0], 12);
    for (let j = 0, prev = -1, bn = 0; j < m; j++) {
      const f = j / (m - 1), id = P(x, y, z, tO + f * d2, tm, 1, sd, f, 1);
      if (prev >= 0) Ln(prev, id);
      prev = id;
      if (nb && f >= (bn + 1) / (nb + 0.5)) {
        P(x, y, z, tO + f * d2, tm, 3, R(), f, 2.0);
        bn++;
      }
      if (j < m - 1) {
        const ux = dx + 0.22 * Math.sin(f * 5 + w1), uy = dy + 0.5 * f - 0.25 * f * f, uz = dz + 0.22 * Math.cos(f * 4 + w1), l = Math.hypot(ux, uy, uz);
        x += (ux / l) * st; y += (uy / l) * st; z += (uz / l) * st;
      }
    }
    P(x, y, z, tm, FOREVER, 8, R(), 0, 1.9);
    stand("n", m0, x, y, z, tm);
  }

  /* --- twigs: pull requests, issues, gists and funding proposals. A merged twig goes out from tip to base and leaves its knot. --- */
  const twigs: Float32Array[] = [], commits: number[][] = [], comments: number[][] = [];
  const mkTwig = (id: number): void => {
    const it = F.items[id], l = path(it.b ? `rel:${it.b}` : it.r), L = limbs[l], p = paths[l], tEnd = it.tE ?? now, dur = Math.max(0.5, tEnd - it.tO);
    const b = at(p, grown(L, Math.max(it.tO, L.born + 0.2)), spot()), th = twist++ * GA + R() * 0.5;
    let [dx, dy, dz] = away(p, b.i, th, 0.45 + 0.5 * R());
    if (L.sapling !== undefined) {
      const e2 = 0.25 + 0.9 * R();
      dx = Math.cos(e2) * Math.cos(th); dy = Math.sin(e2); dz = Math.cos(e2) * Math.sin(th);
    }
    const Lg = it.L, m = clamp(Math.ceil((Lg * pd) / 0.35), 10, Math.round(130 * pd)), jd = Math.max(2, Math.round(2 * pd)), pts = new Float32Array(m * 3), w1 = R() * 6, w2 = R() * 6, st = Lg / (m - 1);
    let { x, y, z } = b;
    for (let j = 0; j < m; j++) {
      pts[j * 3] = x; pts[j * 3 + 1] = y; pts[j * 3 + 2] = z;
      const f = j / (m - 1), ux = dx + 0.25 * Math.sin(f * 5 + w1), uy = dy + 0.5 * f, uz = dz + 0.25 * Math.cos(f * 4 + w2), len = Math.hypot(ux, uy, uz);
      x += (ux / len) * st; y += (uy / len) * st; z += (uz / len) * st;
    }
    twigs[id] = pts;
    const on = (j: number, tb: number, te: number, kind: number, seed: number, g: number, size: number): number => P(pts[j * 3], pts[j * 3 + 1], pts[j * 3 + 2], tb, te, kind, seed, g, size);
    const tE = it.tE ?? 0, end = it.st === "merged" ? tE : it.st === "closed" ? -tE : FOREVER, gone = it.st === "closed" ? tE + 5.5 : 1e9, sd0 = R();
    if (it.k !== "pr") {
      for (let j = 0; j < m; j += jd) on(j, it.tO + (j / (m - 1)) * dur, end, 2, sd0, j / (m - 1), 1.5);
    } else {
      for (let fb = 0; fb < 3; fb++) {
        const ph = fb * 2.094 + w1;
        for (let j = 0, prev = -1; j < m; j++) {
          const f = j / (m - 1), rr = 0.16 * Math.min(1, f * 6 + 0.2), a = ph + f * Lg * 0.8;
          const g = P(pts[j * 3] + Math.cos(a) * rr, pts[j * 3 + 1] + Math.sin(a * 1.3) * rr * 0.6, pts[j * 3 + 2] + Math.sin(a) * rr, it.tO + f * dur, end, 1, sd0 + fb * 0.01, f, 1);
          if (prev >= 0) Ln(prev, g);
          prev = g;
        }
      }
    }
    const leaf = (f: number, t: number, big: boolean, a: number): Vec => {
      const j = clamp(Math.round(f * (m - 1)), 0, m - 1) * 3, e2 = (R() - 0.3) * 1.2, len = (big ? 2.6 : 1.8) + R() * 1.6, lx = Math.cos(e2) * Math.cos(a), ly = Math.sin(e2) + 0.25, lz = Math.cos(e2) * Math.sin(a), sd = R();
      for (let q = 0, prev = -1; q < 5; q++) {
        const u = (q / 4) * len, g = P(pts[j] + lx * u, pts[j + 1] + ly * u, pts[j + 2] + lz * u, t, end, 4, sd, f, 0.8);
        if (prev >= 0) Ln(prev, g);
        prev = g;
      }
      const tip: Vec = [pts[j] + lx * len, pts[j + 1] + ly * len, pts[j + 2] + lz * len];
      P(...tip, t, end, 5, sd, f, big ? 2.3 : 1.9);
      return tip;
    };
    const cT: number[] = (commits[id] = []), mT: number[] = (comments[id] = []);
    it.days?.forEach((cd, q) => {
      const f = clamp((Math.max(cd, it.tO) - it.tO) / dur - q * 0.012, 0.04, 1), t = Math.max(it.tO + 0.01, Math.min(cd, tEnd));
      on(Math.round(f * (m - 1)), Math.max(t, it.tO + f * dur), end, 3, R(), f, 2.4);
      cT.push(t);
    });
    it.acks?.forEach(() => leaf(0.8 + 0.18 * R(), tE - 0.04, false, R() * 6.283));
    it.ev?.forEach((e, i) => {
      const f = clamp((e[0] + 0.5 - it.tO) / dur, 0.06, 0.98), t = e[0] + 0.05 + R() * 0.35, j = Math.round(f * (m - 1)) * 3;
      if (e[1] === "c") {
        for (let q = 0; q < e[2]; q++) {
          const f2 = clamp(f - q * 0.02, 0.03, 1);
          on(Math.round(f2 * (m - 1)), Math.max(t, it.tO + f2 * dur), end, 3, R(), f2, 2.6);
          cT.push(t);
        }
        pick("c", id, pts[j], pts[j + 1], pts[j + 2], t, gone, i);
      } else {
        const a0 = R() * 6.283;
        let cx = 0, cy = 0, cz = 0;
        for (let q = 0; q < e[2]; q++) {
          const tip = leaf(f, t + q * 0.02, e[1] === "v", a0 + q * GA);
          cx += tip[0]; cy += tip[1]; cz += tip[2];
          mT.push(t);
        }
        pick(e[1], id, cx / e[2], cy / e[2], cz / e[2], t, gone, i);
      }
    });
    cT.sort((a, b2) => a - b2);
    mT.sort((a, b2) => a - b2);
    if (it.st === "merged") on(m - 1, tE, FOREVER, 8, R(), 1, 3.0);
    pick("b", id, 0, 0, 0, it.tO, gone);
  };
  for (const x of F.season) {
    if ("it" in x) {
      mkTwig(x.it);
      continue;
    }
    const o = F.directs[x.direct], l = path(o.r), p = paths[l], q = at(p, grown(limbs[l], o.at)), th = R() * 6.283, rr = 0.5 + R() * 0.5, c = Math.cos(th) * rr, d = Math.sin(th) * rr;
    const v: Vec = [q.x + p.N[q.i] * c + p.B[q.i] * d, q.y + p.N[q.i + 1] * c + p.B[q.i + 1] * d, q.z + p.N[q.i + 2] * c + p.B[q.i + 2] * d];
    P(...v, o.tt, FOREVER, 12, R(), 0, 2.2);
    stand("d", o.id, ...v, o.tt);
  }

  /* --- rings: release tags on their boughs, a hoop for each new year, the network upgrades --- */
  const ring = (l: number, s: number, rad: number, np: number, t: number, g: number, size: number): Spot => {
    const p = paths[l], q = at(p, s, spot()), ph = R() * 6, tot = g < 0 ? np : Math.round(np * pd);
    for (let k = 0; k < tot; k++) {
      const a = ph + (k / tot) * 6.283;
      beside(p, q, Math.cos(a) * rad, Math.sin(a) * rad, t, FOREVER, g < 0 ? 11 : 9, k < np ? R() : R2(), g, size);
    }
    return q;
  };
  for (const t of F.tags) {
    const l = path(t.r ?? `rel:${t.k}`), L = limbs[l], s = grown(L, t.tt), until = grown(L, L.release ? Math.min(now, L.release.last + 20) : now);
    const q = ring(l, s, L.w * Math.pow(Math.max(1, until - s), EXPN) + (t.r ? 1.5 : 1.6), 34, t.tt, 0, 1.5);
    stand("t", t.id, q.x, q.y, q.z, t.tt);
  }
  const hoops: Spot[] = F.hoops.map((h) => {
    const ahead = h.t > now, q = ring(0, trunkHeight(h.t), 36, ahead ? 70 : 150, h.t, ahead ? -2 : 1, ahead ? 1.2 : 1.1);
    spots.y.push(q.x, q.y, q.z);
    return q;
  });
  for (const u of F.upgrades) {
    const q = ring(0, trunkHeight(u.tt), 44, 260, u.tt, 2, 1.4);
    spots.u.push(q.x + 44, q.y, q.z);
    for (let k = 0; k < 4; k++) pick("u", u.id, q.x + Math.cos(k * 1.571 + 0.4) * 44, q.y, q.z + Math.sin(k * 1.571 + 0.4) * 44, u.tt);
  }

  /* --- weather: dated statements from outside the project, as wide pale arcs at the height of their day --- */
  F.out.forEach((w, i) => {
    const q = at(stem, trunkHeight(w.tt), spot()), rad = 96 + i * 5.5, a0 = i * GA, span = 2.3, np = Math.round(260 * Math.max(0.6, rho)), tot = Math.round(np * pd);
    for (let k = 0; k < tot; k++) {
      const f = k / (tot - 1), a = a0 + f * span, X = k < np ? R : R2;
      P(q.x + Math.cos(a) * rad, q.y + (f - 0.5) * 5 + (X() - 0.5) * 0.2, q.z + Math.sin(a) * rad, w.tt, FOREVER, 9, X(), 3, 0.8 + 0.9 * Math.sin(f * 3.1416));
    }
    for (let k = 0; k < 5; k++) pick("w", i, q.x + Math.cos(a0 + (k / 4) * span) * rad, q.y + (k / 4 - 0.5) * 5, q.z + Math.sin(a0 + (k / 4) * span) * rad, w.tt);
    spots.w.push(q.x + Math.cos(a0 + span * 0.5) * rad, q.y, q.z + Math.sin(a0 + span * 0.5) * rad);
  });

  /* --- talk: one mote for every message. Height is the day, angle is the hour (UTC), each channel has a tilted ring of its own. --- */
  const INC = [0.42, -0.5, 0.95, -1.0, 0.12, 1.3, -0.25, 0.7, -0.75];
  for (const k of F.talk) {
    const rad = 40 + k.ci * 6.5, inc = INC[k.ci % INC.length], ax = k.ci * 1.2566, ci = Math.cos(inc), si = Math.sin(inc), cx = Math.cos(ax), sx = Math.sin(ax);
    const orbit = (t: number, fr: number, rr: number): Vec => {
      const q = at(stem, trunkHeight(t)), a = fr * 6.283 - 1.571, u = Math.cos(a) * rr, v = Math.sin(a) * rr, hz = v * ci;
      return [q.x + u * cx - hz * sx, q.y + v * si, q.z + u * sx + hz * cx];
    };
    k.hrs.forEach((count, h) => {
      for (let j = 0; j < count; j++) {
        const fr = (h + R()) / 24, t = k.d + fr, [x, y, z] = orbit(t, fr, rad + (R() - 0.5) * 4.5);
        P(x, y + (R() - 0.5) * 0.3, z, seen(t), FOREVER, 7, R(), k.ci, 1.05);
      }
    });
    const fr = (k.pk + 0.5) / 24;
    stand("k", k.id, ...orbit(k.d + fr, fr, rad), seen(k.d + fr));
  }

  /* --- room: dotted leaders run ahead of every living tip, and a dotted canopy marks each year-end to come --- */
  limbs.forEach((L, l) => {
    if (L.release) return;
    for (let s = 0, end = grown(L, fut); s < end; s += 4) {
      const q = at(paths[l], s);
      P(q.x, q.y, q.z, L.born + (s * YEAR) / L.rate, FOREVER, 11, R(), L.born, 1.25);
    }
    if (L.trunk) return;
    for (let y = yearOf(Math.max(0, L.born)) + 1; y <= yearOf(fut); y++) {
      const t = yearStart(y);
      ring(l, grown(L, t), 2.6, 22, t, -3, 1.2);
      for (let k = n - 22; k < n; k++) Ak[k * 4 + 2] = L.born;
    }
  });
  const shells: Shape["shells"] = [];
  for (let Y = nowYear + 1; Y < yearOf(fut); Y++) {
    const t = yearStart(Y + 1), BIN = 12, env = new Float32Array(90), tips: [number, number][] = [], q = spot();
    const off = (x: number, y: number, z: number): number => {
      const c = at(stem, clamp(y, 0, (stem.n - 1) * DS - 4));
      return Math.hypot(x - c.x, z - c.z);
    };
    let top = 0;
    limbs.forEach((L, l) => {
      if (L.sapling !== undefined || L.born > t) return;
      const sE = grown(L, Math.min(t, L.stop)), tip = at(paths[l], sE, spot());
      if (L.trunk) {
        top = tip.y + 14;
        return;
      }
      for (let s2 = 0; s2 <= sE; s2 += 5) {
        at(paths[l], s2, q);
        const r = off(q.x, q.y, q.z), bi = clamp(Math.floor(q.y / BIN), 0, 89);
        if (r > env[bi]) env[bi] = r;
      }
      tips.push([tip.y, off(tip.x, tip.y, tip.z)]);
    });
    let run = 34, Rm = 0, yc = 0;
    for (let k = 0; k < 90; k++) env[k] = run = Math.max(run, env[k] * 1.05 + 10);
    for (const p of tips) if (p[1] > Rm) [yc, Rm] = p;
    const sm = (y: number): number => {
      const f = clamp(y / BIN - 0.5, 0, 88.999), i = f | 0;
      return env[i] + (env[i + 1] - env[i]) * (f - i);
    };
    const a = top - yc;
    let Re = sm(yc);
    for (const p of tips) if (p[0] > yc) Re = Math.max(Re, (p[1] * 1.03 + 6) / Math.sqrt(Math.max(0.03, 1 - Math.pow((p[0] - yc) / a, 2))));
    const pts: [number, number][] = [];
    for (let y = 6; y < yc; y += 3) {
      const u = clamp((y - (yc - 90)) / 90, 0, 1);
      pts.push([y, sm(y) + (Re - sm(yc)) * u * u]);
    }
    for (let th = 1.5708; th > 0.05; th -= 3 / Math.hypot(a * Math.sin(th), Re * Math.cos(th))) pts.push([yc + a * Math.cos(th), Re * Math.sin(th)]);
    for (let k = 3; k < pts.length; k += 8) {
      const [y, r] = pts[k];
      if (r < 6) continue;
      const c = at(stem, clamp(y, 0, (stem.n - 1) * DS - 4), spot()), np = Math.round((r * 6.283) / 7), ph = R() * 6;
      for (let j = 0; j < np; j++) {
        const an = ph + (j / np) * 6.283;
        P(c.x + Math.cos(an) * r, y, c.z + Math.sin(an) * r, t, FOREVER, 11, R(), -1, 1.15);
      }
    }
    for (let m2 = 0; m2 < 20; m2++) {
      const an = (m2 / 20) * 6.283 + Y;
      for (let k = 0; k < pts.length; k += 2) {
        const [y, r] = pts[k], c = at(stem, clamp(y, 0, (stem.n - 1) * DS - 4));
        P(c.x + Math.cos(an) * r, y, c.z + Math.sin(an) * r, t, FOREVER, 11, R(), -1, 1.0);
      }
    }
    shells.push({ y: Y, t, h: yc, r: Re });
  }

  /* --- ground and air --- */
  for (let r = 60; r <= 780; r += 60) {
    for (let k = 0, np = Math.round((r * 6.283) / 6); k < np; k++) {
      const a = (k / np) * 6.283 + r;
      P(Math.cos(a) * r, 0, Math.sin(a) * r, -FOREVER, FOREVER, 14, R(), r, 1);
    }
  }
  for (let k = 0; k < Math.round(30000 * rho); k++) {
    const r = Math.sqrt(R()) * 1000, a = R() * 6.283;
    P(Math.cos(a) * r, -200 + R() * 1350, Math.sin(a) * r, -FOREVER, FOREVER, 10, R(), 0, 0.9 + R() * 0.9);
  }
  /* the hoops can be picked all the way round */
  F.hoops.forEach((h, i) => {
    if (h.t > now) return;
    for (let k = 0; k < 6; k++) pick("y", i, hoops[i].x + Math.cos(k * 1.047 + 0.3) * 36, hoops[i].y, hoops[i].z + Math.sin(k * 1.047 + 0.3) * 36, h.t);
  });

  const starts = (sizes: number[]): Uint32Array => {
    let sum = 0;
    return Uint32Array.from([0, ...sizes], (s) => (sum += s));
  };
  const join = (parts: Float32Array[]): Float32Array => {
    const all = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
    let a = 0;
    for (const p of parts) {
      all.set(p, a);
      a += p.length;
    }
    return all;
  };
  return {
    n, ni, Ap: Ap.subarray(0, n * 3), At: At.subarray(0, n * 2), Ak: Ak.subarray(0, n * 4), Ix: Ix.subarray(0, ni),
    paths: join(paths.map((p) => p.P)), pathAt: starts(paths.map((p) => p.n)), twigs: join(twigs), twigAt: starts(twigs.map((p) => p.length / 3)),
    commits: commits.map((c) => Float32Array.from(c)), comments: comments.map((c) => Float32Array.from(c)),
    spots: Object.fromEntries(Object.entries(spots).map(([k, v]) => [k, Float32Array.from(v)])) as Shape["spots"],
    picks: { ty: Uint8Array.from(pk.ty), ref: Uint16Array.from(pk.ref), ev: Uint8Array.from(pk.ev), p: Float32Array.from(pk.p), t: Float64Array.from(pk.t), te: Float64Array.from(pk.te) },
    shells, points: [], lines: [],
  };
}
