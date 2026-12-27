/**
 * Figures are words in the facts: "about 14.1 kB", "247 characters". A picture, and a sentence that is built on a figure, need
 * its number. A text gives one only when it is nothing but that number and what it counts. "7 to 8 kB", "an hour and a half" and
 * "since 2014, more than 150 million" give none: their words stand, and what would have been built on them does not.
 */
const LEAD = "(?:(?:now|still|about|around|roughly|nearly|almost|only|some|under|over|up to|more than|less than|fewer than|at least|at most|against|the first)\\s+)*";
const ONE = new RegExp(`^${LEAD}(\\d[\\d,]*(?:\\.\\d+)?)((?:\\s*(?!(?:and|or|to|but|plus)\\b)[a-z]+)*)$`, "i");
const TIME = new RegExp(`^${LEAD}(half an?|an?|one|two|three|\\d+(?:\\.\\d+)?)\\s+(?:(hours?)|min(?:ute)?s?)$`, "i");

/** The number, and the words after it. */
function one(text: string): readonly [n: number, what: string] | null {
  const m = ONE.exec(text.trim());
  return m ? [+m[1].replace(/,/g, ""), m[2].trim()] : null;
}

/** "16 outputs" is 16. */
export const numberIn = (text = ""): number | null => one(text)?.[0] ?? null;

const UNITS = [["M", 1e6], ["k", 1e3], ["", 1]] as const;
/** "7.6 kB" and "7,600 bytes" are both 7600. */
export function bytesIn(text = ""): number | null {
  const [n, what] = one(text) ?? [0, ""], [, u] = /^([kM]?)(?:B|bytes?)\b/.exec(what) ?? [];
  return u === undefined ? null : Math.round(n * UNITS.find(([x]) => x === u)![1]);
}
/** 1533 is "1.5 kB". */
export function bytesOf(n: number): string {
  const [u, by] = UNITS.find(([, by]) => n >= by) ?? UNITS[2];
  return `${by > 1 ? (n / by).toFixed(1) : n} ${u}B`;
}

/** "more than 150 million" is 150,000,000. */
export function manyIn(text = ""): number | null {
  const [n, what] = one(text) ?? [], by = { thousand: 1e3, million: 1e6, billion: 1e9 }[/^[a-z]*/i.exec(what ?? "")![0].toLowerCase()];
  return n === undefined ? null : n * (by ?? 1);
}

/** "about an hour" and "60 minutes" are both 60. */
export function minutesIn(text = ""): number | null {
  const [, many, hours] = TIME.exec(text.trim()) ?? [];
  if (!many) return null;
  const n = { half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3 }[many.toLowerCase().split(" ")[0]] ?? +many;
  return Math.round(n * (hours ? 60 : 1));
}
