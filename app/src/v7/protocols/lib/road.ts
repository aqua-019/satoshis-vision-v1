/**
 * The road of the forks: where each gate stands on it. The picture asks here, and so do the words at the foot of each gate.
 * Ported from docs/v7-mockups/pages/src/protocols/70-overview.js.
 */
import { camMat } from "@/stage/camera";
import type { Cam, V3 } from "@/stage/types";

/** 0 behind us, 1 the next, 2 after it, 3 one that has no number yet. */
export type Kind = 0 | 1 | 2 | 3;
export const CAM: Cam = { yaw: 0.06, pitch: 0.13, d: 1500, tx: 0, ty: -34, tz: 0, fov: 20.6 };
/** How big a gate is. The next one stands out. */
export const big = (k: Kind): number => (k === 1 ? 1.12 : 1);

const START: V3 = [-900, -128, 420], END: V3 = [760, -128, -900];
/** A smooth line through `g`, from 0 to 1. */
const through = (g: readonly V3[]) => (f: number): V3 => {
  const n = g.length - 1, i = Math.min(n - 1, Math.floor(f * n)), u = f * n - i, a = g[i - 1] ?? START, b = g[i], c = g[i + 1], d = g[i + 2] ?? END;
  return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u)) as V3;
};
/** The four places of the mockup. */
const line = through([[-430, 0, 200], [-112, 0, 20], [214, 0, -240], [520, 0, -560]]);
/** With more gates or fewer they stand on the same line, as far from each other as one sees it: so the words at each foot have room. */
function along(share: number): number {
  const { proj } = camMat(CAM, 1328, 520), seen = (f: number) => proj(...line(f))![0], x = seen(0) + (seen(1) - seen(0)) * share;
  let a = 0, b = 1;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (seen(m) < x) a = m; else b = m; }
  return a;
}

/** The foot of each gate, and the road that leads from one to the next. */
export function road(kinds: readonly Kind[]): { feet: V3[]; at: (f: number) => V3 } {
  const n = kinds.length - 1, feet = kinds.map((k, i): V3 => { const [x, , z] = line(n === 3 ? i / n : along(i / n)); return [x, -128 * big(k), z]; });
  return { feet, at: through(feet) };
}
