/**
 * What the two programs say of a block. Each checks it by itself, by the same rules, so only a mistake in
 * one of them makes them say something else. The lights, the card and the count all come from here.
 */
export const COMES = ["A good block", "A bad block", "A mistake in one program"] as const;

/**
 * What monerod says and what Cuprate says, true for yes. Null: that one does not check. `comes` is the
 * number of what comes in. In the last case the block is bad, and the one with the mistake takes it.
 */
export const verdicts = (comes: number, one: boolean): readonly [boolean, boolean | null] => [comes !== 1, one ? null : comes === 0];

/** "2 yes", or "1 yes, 1 no". */
export function count(says: readonly (boolean | null)[]): string {
  const yes = says.filter((v) => v === true).length, no = says.filter((v) => v === false).length;
  return no ? `${yes} yes, ${no} no` : `${yes} yes`;
}
