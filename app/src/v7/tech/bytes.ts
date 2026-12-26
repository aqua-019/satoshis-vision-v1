/**
 * The payment of ../overview/shared/payment.tsx, byte by byte, in the order in which it travels. The 205 bytes that stand
 * here as they are were read from the chain on 26 Dec 2026. The other 1,328 are the sealed amounts, the range proof
 * and the signature: random numbers take their place, and the page says so.
 *
 * It takes nothing in, so that verify-p-tech can read it as it is.
 */

/** s: who paid · a: how much · r: to whom · o: in the open. */
export type Part = "s" | "a" | "r" | "o";

/** What the bytes are, and to which part they belong. */
export const KINDS: readonly (readonly [name: string, part: Part])[] = [
  ["Counters, types and the fee", "o"],
  ["16 references to earlier outputs", "s"],
  ["Key image, so nothing is spent twice", "s"],
  ["Two one-time keys", "r"],
  ["Two view tags", "r"],
  ["Transaction key and payment ID", "r"],
  ["Two amounts, encrypted", "a"],
  ["Two commitments to the amounts", "a"],
  ["Range proof, Bulletproofs+", "a"],
  ["Ring signature, CLSAG", "s"],
  ["Commitment of the ring", "s"],
];
/** The kinds that are made of random numbers here. */
export const DRAWN: readonly number[] = [6, 7, 8, 9, 10];

/** One kind after the other: its bytes, or how many random ones. */
const WIRE: readonly (readonly [kind: number, bytes: string | number])[] = [
  [0, "020001020010"],                                                      // version, no lock, 1 input: its type, no amount in the open, a ring of 16
  [1, "f8dc9a48d982be07d9e007c2fd6dfac93ce2c21787f01bcd6fdee3029d46c52bba07c224d802cf0b8309"],
  [2, "17488b4f01bb6b57b971e342f4746897e4a71caa3a50b95fe6de700d47bba65b"],
  [0, "02"],                                                                // 2 outputs
  [0, "0003"],                                                              // no amount in the open, and its type
  [3, "55f6c53164c417a5cdf3dd350e16d1bda64d58e0ab49aad0c8f51260bf1d5fb7"],
  [4, "a1"],
  [0, "0003"],
  [3, "58f2c9ea03f0940b6ae90f5006c70f00ea630e4bd30258d7905c71de6c280aa4"],
  [4, "d2"],
  [0, "2c"],                                                                // 44 more bytes
  [5, "017299324d114e2bb1fee399f4e29421086ec7a1c26e7855c1335212a3f5582a50020901769fb4fd07ed61ed"],
  [0, "0680b4f5e901"],                                                      // the kind of proof, and the fee
  [6, 16],
  [7, 64],
  [0, "01"],                                                                // 1 range proof, and twice how long a list in it is
  [8, 192],
  [0, "07"],
  [8, 224],
  [0, "07"],
  [8, 224],
  [9, 576],
  [10, 32],
];

export interface Run { kind: number; values: readonly number[] }

/** `random` gives numbers from 0 to 1. The same seed gives the same picture on the page, in the scene and in the still. */
export const runs = (random: () => number): readonly Run[] => WIRE.map(([kind, bytes]) => ({
  kind,
  values: typeof bytes === "number" ? Array.from({ length: bytes }, () => (random() * 256) | 0) : bytes.match(/../g)!.map((h) => parseInt(h, 16)),
}));

/** What the picture is built from: each run with its part and how bright it is. The two long rows of random numbers are darker, as in the mockup. */
export const towers = (of: readonly Run[]) => of.map(({ kind, values }) => [KINDS[kind][1], kind === 8 || kind === 9 ? 0.8 : 1.35, values] as const);
