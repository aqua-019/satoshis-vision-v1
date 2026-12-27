/** Words that The new engine, Address loom and The keyhole share. Without React, so that the gate can run them. */

const NAMES = /^(Monero|Seraphis|Jamtis|Carrot|Cuprate)\b/;
/** What the facts say, within a line: its first letter is small, unless it begins with a name. */
export const within = (says: string): string => (/^\p{Lu}(\p{Ll}|\s)/u.test(says) && !NAMES.test(says) ? says[0].toLowerCase() + says.slice(1) : says);
