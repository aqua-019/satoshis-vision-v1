/**
 * How far a block may grow, what that costs the miner, and which fee is worth it: the rules of the program, in
 * bytes and in XMR. The Wind tunnel runs three days by them, and the Auction fills its hall by them.
 */
import { penalty, rules } from "./facts";

export const { free: FREE, reward: REWARD } = rules;

/** The part of his reward that the miner of a block of `size` bytes loses: none up to the median, all of it at twice as much. */
export const loss = (size: number, median: number): number => (size > median ? (size / median - 1) ** 2 : 0);

/**
 * How many bytes a miner builds when enough payments wait that pay `fee` XMR a byte. He adds one as long as its
 * fee is worth what the block then loses more, and that is so up to fee * median / (2 * reward) above the median.
 */
export const room = (fee: number, median: number): number => median * (1 + Math.min(penalty.most - 1, (fee * median) / (2 * REWARD)));

/** The four fees that wallets offer, the lowest first, in XMR a byte: 20, 80, 320 and 4,000 nanonero at 300 kB. */
export function fees(median: number): readonly [number, number, number, number] {
  const low = (REWARD * 3000) / (FREE * FREE);
  return [low, 4 * low, 16 * low, Math.max(64 * low, (64 * low * FREE * FREE) / (96_000 * median))];
}
