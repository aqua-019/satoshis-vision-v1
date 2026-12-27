/**
 * The payment that the Assembly line takes apart, and which gate made each of its bytes. The payment is
 * a real one, the one that docs/v7-mockups has for /monero/tech. No React and no page here: the gate
 * runs this file in Node.
 */

/** As the chain has it: one coin in, two boxes out. */
export const PAYMENT = {
  id: "08cef678e63e81960cd7569314bf268792411fc3bf429af7a2c786ea50207a3e",
  block: 3_836_454,
  day: "2026-12-26",
  size: 1_533,
};

/** So many coins could have been spent, and one was. */
export const RING = 16;
/** One box for the receiver, one for the change. */
const BOXES = 2;
/** Bytes of a point on the curve, and of a number that belongs to it. */
const KEY = 32;

/** By gate, in their order. What no gate makes comes last. */
export const PARTS: readonly { name: string; bytes: number }[] = [
  // for each box a lock, and the amount for the one who gets it
  { name: "Amount", bytes: BOXES * (KEY + 8) },
  // where the coins of the ring lie, in as few bytes as their distances need: 42 in this payment. And the key image
  { name: "Ring", bytes: 42 + KEY },
  // for each box an address and a view tag, then the key of the payment with its tag, and an encrypted payment ID
  { name: "Two boxes", bytes: BOXES * (KEY + 1) + (1 + KEY) + (3 + 8) },
  // Bulletproofs+: six keys, and two more each time that the number of bits doubles. An amount has 64 of them
  { name: "Range", bytes: (6 + 2 * Math.log2(64 * BOXES)) * KEY },
  // CLSAG: a number for each coin of the ring and two more, then the lock on what goes in
  { name: "Seal", bytes: (RING + 2 + 1) * KEY },
  { name: "In the open", bytes: 21 },
];
