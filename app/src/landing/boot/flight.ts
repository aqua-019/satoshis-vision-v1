/** landing/boot/flight.ts — the boot's one curve, its length and its camera, as the mockup has them. T runs from 0 to 1 over the boot. */

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (x: number) => {
  const c = clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};
/** Every glide is 1 - exp(-K dt). */
export const K = 5.2;
export const SECONDS = 7.5;

type Key = readonly [T: number, pitch: number, zoom: number, perspective: number, yaw: number];
const KEYS: readonly Key[] = [
  [0, 0, 0.9, 0.05, 0],
  [0.33, 0.1, 1.04, 0.07, 0.02],
  [0.42, 0.3, 1.2, 0.1, 0.05],
  [0.5, 0.34, 1.16, 0.1, 0.08],
  [0.64, 0.98, 0.8, 0.16, 0.22],
  [0.82, 0.9, 0.88, 0.15, 0.5],
  [0.92, 0.26, 1, 0.05, 0.58],
  [1, 0, 1, 0, 0.6],
];

/** Where the camera stands: pitch, zoom, perspective and yaw. */
export function camera(T: number): readonly [number, number, number, number] {
  let i = 0;
  while (i < KEYS.length - 2 && T > KEYS[i + 1][0]) i++;
  const [a, b] = [KEYS[i], KEYS[i + 1]];
  const k = ease((T - a[0]) / (b[0] - a[0]));
  return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), lerp(a[4], b[4], k)];
}

/** How far the vortex has wound itself up. */
export function wound(T: number): number {
  const x = T / 0.33;
  return x < 1 ? 5.6 * x * x : 5.6 + 11.2 * (x - 1);
}
