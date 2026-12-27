/**
 * The keys of a wallet, each of which sees more than the one before it: the rules that Address loom and
 * The keyhole share, without React. Names, number, order and words of the keys are those of the daily facts.
 */
import { within } from "../seraphis/words";

export interface Key { readonly name: string; readonly can: string; readonly cannot: string }

/** What a table says of the keys that it knows. */
export interface Table {
  /** Their names, in their order. */
  readonly keys: readonly string[];
  /** What there is to do, and the first key that can do it. Every key after that one can as well, but for one that is named here. */
  readonly does: readonly (readonly [what: string, from: number, not?: number])[];
  /** Of this the first key can do only a part, and that is what stands there. */
  readonly partly?: { readonly what: string; readonly says: string };
}

/** What stands in the row of a key: "yes", "no", or what it can do in part. */
export const row = (t: Table, key: number): string[] =>
  t.does.map(([what, from, not]) => (key < from || key === not ? "no" : key === from && what === t.partly?.what ? t.partly.says : "yes"));

/** The table holds for the keys that it knows by name, all of them and in their order, and for no others. */
export const knows = (t: Table, keys: readonly Key[]): boolean => keys.length === t.keys.length && keys.every((k, i) => k.name === t.keys[i]);

/**
 * What a key sees in the picture, from 0 for the first one to `top` for the last. The facts say in which order they stand,
 * and the others lie evenly between: where there are as many as in the mockup, each is where the mockup has it.
 */
export const sees = (at: number, n: number, top: number): number => (n > 1 ? (top * at) / (n - 1) : top);

/** What the card says of a key. The last line is in three pieces, because the number in it stands out. */
export function card(keys: readonly Key[], at: number, state?: string): { head: string; text: string; score: readonly [string, string, string] } {
  const { name, can, cannot } = keys[at];
  return {
    head: `${name}.`,
    text: `Whoever has this key can ${can}.${cannot ? ` He can’t ${cannot}.` : ""}`,
    score: ["Key ", String(at + 1), ` of ${keys.length}${state ? ` · ${within(state)}` : ""}`],
  };
}
