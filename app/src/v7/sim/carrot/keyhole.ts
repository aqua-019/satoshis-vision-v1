/** The sums of the picture, without React: how wide a key opens the wall, and where its teeth stand. */

const SIZES = [0.17, 0.62, 1, 1.42];
/** How wide the hole is for what a key sees, from 0 (nothing) to 3 (everything, and it can spend). */
export function hole(sees: number): number {
  const i = Math.min(Math.floor(sees), 2);
  return SIZES[i] + (SIZES[i + 1] - SIZES[i]) * (sees - i);
}
/** A key has one tooth more than the one before it. Where tooth `k` of `n` stands on the shaft, half its width, and its length. */
export const tooth = (k: number, n: number): readonly [x: number, half: number, long: number] => [38 + (k * 68) / n, 5.4 * Math.min(1, 4 / n), 20 + [14, 6, 18, 10][(k - 1) % 4]];
