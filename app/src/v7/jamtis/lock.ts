/**
 * The example address: how it is divided, its letters, and what changing one of them does to the checksum. The picture, the
 * letters in the page and what is read out all come from here. No engine in it, because the page needs it without one too.
 */
/** The checksum stands from `from` up to `to`, a wallet shows the first `shown` characters, and there are `all`. */
export interface Lock { readonly from: number; readonly to: number; readonly shown: number; readonly all: number }

export const LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
/** So many letters stand round a ring of the lock. */
export const ROUND = 22;
/** Seconds from one change to the next, and when a ring turns in them. */
export const BEAT = 6.4;
export const turning = (i: number, u: number): number => Math.min(1, Math.max(0, (u - 0.55 - i * 0.028) / 1.55));

const hash = (x: number) => { const s = Math.sin(x) * 43758.5; return s - Math.floor(s); };
const letter = (x: number) => LETTERS[Math.floor(hash(x) * LETTERS.length)];

/** How the mockup's address begins. What follows is made up as it goes, like this. */
const LIKE = "xmr1mfxWZmrVofpbpfgizMqFqDtbaR";
export const first = (i: number): string => LIKE[i] ?? letter(i * 12.9898 + 4.1);
/** The letters round ring `i`, from its first one backwards. */
export const onRing = (i: number, k: number): string => (k ? letter(i * 7.31 + k * 61.7) : first(i));
/** By so many letters ring `i` has turned once `n` characters were changed: 2 to 14 for each. */
export function turned(i: number, n: number): number {
  let sum = 0;
  for (let k = 1; k <= n; k++) sum += 2 + Math.floor(hash(i * 127.1 + k * 311.7) * 13);
  return sum;
}
/** The character that changes when nobody picks one: any of those that nobody has to read. */
export const any = (n: number, l: Lock): number => l.shown + Math.floor(hash(889.7 + n * 311.7) * (l.all - l.shown));

/** The address after `n` changes, and the character that was changed last. */
export interface At { readonly n: number; readonly hot: number; readonly letters: readonly string[] }
export const start = (l: Lock): At => ({ n: 0, hot: any(0, l), letters: Array.from({ length: l.all }, (_, i) => first(i)) });
export function change(l: Lock, at: At, pick?: number): At {
  const n = at.n + 1, hot = pick ?? any(n, l), letters = [...at.letters];
  // always another letter
  letters[hot] = LETTERS[(LETTERS.indexOf(letters[hot]) + 1 + Math.floor(hash(n * 91.7 + hot) * (LETTERS.length - 1))) % LETTERS.length];
  for (let i = l.from; i < l.to; i++) letters[i] = onRing(i, (ROUND - (turned(i, n) % ROUND)) % ROUND);
  return { n, hot, letters };
}

/** A letter as it is said aloud. */
export const spoken = (ch: string): string => (/[A-Z]/.test(ch) ? `capital ${ch}` : ch);
/** What a reader hears of a change that they made. */
export function told(l: Lock, was: At, is: At): string {
  let n = 0;
  for (let i = l.from; i < l.to; i++) if (was.letters[i] !== is.letters[i]) n++;
  const all = l.to - l.from;
  return `Character ${is.hot + 1} is ${spoken(is.letters[is.hot])} now. ${n === all ? `All ${all}` : `${n} of the ${all}`} characters of the checksum changed with it.`;
}
