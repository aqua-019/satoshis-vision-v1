/** What ties FCMP++, Jamtis and Carrot to the next fork, by the line that the facts have for the time of each, and the sentence on it. */
import type { V3 } from "@/stage/types";
import type { Five, Id } from "./today";

/** Those that a fork can bring. Seraphis was a plan, and Cuprate is a node. */
const BRINGS = ["fcmp", "jamtis", "carrot"] as const;
/** 2: it is on its way. 1: the developers lean that way. 0: nothing ties it. Null: its line does not settle that, so nothing is drawn and nothing is said. */
type Tie = 0 | 1 | 2 | null;

/** The parts of such a line stand between dots: that there is no date, or one, that it is live, or one of these about the fork. Other words settle nothing. */
const NONE = /^no date set$/, DATE = /(?:\d{1,2} )?[a-z]+ 2\d{3}\b/, LIVE = /^live$|^(?:live )?since\b/, NUMBER = /\bv\d+\b/;
const fork = (before: string) => new RegExp(`^${before}(?:the (?:next )?fork|next fork|(?:the )?fork v\\d+|v\\d+|fcmp\\+\\+)$`);
const FORMS: readonly (readonly [0 | 1 | 2, RegExp])[] = [
  [0, fork("(?:not (?:in|for|with)|leaning against|after|off the path to) ")], [0, /^(?:(?:in|for|with) )?a later fork$/],
  [1, fork("leaning (?:for|to|towards?) ")], [2, fork("(?:(?:in|for|with) )?")],
];

export function tieOf(id: string, { of }: Pick<Five, "of">): Tie {
  const p = of[id as Id], first = of.fcmp?.when.toLowerCase() ?? "", next = NUMBER.exec(first)?.[0];
  if (!p?.when) return null;
  const parts = p.when.toLowerCase().split(/\s*·\s*/), open = p.tone === "open";
  if (parts.some((s) => LIVE.test(s))) return 0;
  const [says, by] = FORMS.flatMap(([as, form]) => parts.filter((s) => form.test(s)).map((s) => [as, s] as const))[0] ?? [null, ""];
  const named = NUMBER.exec(by)?.[0], date = DATE.exec(p.when.toLowerCase())?.[0];
  const tie = id === "fcmp" ? says ?? 2 // the next fork is the one that brings it
    : named && named !== next ? (says && next ? 0 : null) // it is another fork
    : parts.every((s) => NONE.test(s) || DATE.test(s)) ? (date ? (first.includes(date) ? 2 : null) : open ? 0 : null)
    : says;
  return tie && open ? null : tie;
}
/** For the picture and its key: a line for each one that is tied. */
export const tiesOf = (five: Pick<Five, "of">): V3 => BRINGS.map((id) => tieOf(id, five) ?? 0) as V3;

const N = ["None", "One", "Two", "Three"];
/** How many of them the next fork brings, and how many it may bring: two things, as in the key below the picture. Nothing where one of the three is not settled. */
export function wayOf(five: Pick<Five, "of">): string {
  const ties = BRINGS.map((id) => tieOf(id, five)), sure = ties.filter((t) => t === 2).length, may = ties.filter((t) => t === 1).length, more = N[may].toLowerCase();
  if (ties.includes(null)) return "";
  if (!sure) return `None of them is on its way to a fork now${may ? `, but ${more} may join the next` : ""}.`;
  const join = may ? `, ${may > 1 ? `${more} more` : sure > 1 ? "a third" : "a second"} may join ${sure > 1 ? "them" : "it"}` : "";
  return `${N[sure]} of them ${sure > 1 ? "are on their" : "is on its"} way to the next fork${join}.`;
}
