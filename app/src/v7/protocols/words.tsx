/** What the page of all five says over its picture, and what ties each of them to the next fork. */
import type { V3 } from "@/stage/types";
import type { Words } from "./kit";
import { capital, inWords, type Five, type Protocol } from "./lib/today";

/** Those that a fork can bring. Seraphis was a plan, and Cuprate is a node. */
const BRINGS = ["fcmp", "jamtis", "carrot"] as const;

/** By the line that the facts have for it: 0 nothing ties it to the next fork, 1 the developers lean that way, 2 it is on its way. */
const tie = (p?: Protocol) => (!p || p.tone === "open" || !/\bfork\b/i.test(p.when) || /\b(live|since)\b/i.test(p.when) ? 0 : /\blean/i.test(p.when) ? 1 : 2);
export const tiesOf = (five: Five): V3 => BRINGS.map((id) => tie(five.of[id])) as V3;

export function words(five: Five): Words {
  const ties = tiesOf(five), on = BRINGS.filter((_, i) => ties[i]), sure = ties.filter((t) => t === 2).length, may = ties.filter((t) => t === 1).length;
  // what is on its way and what may come along are two things, as in the key below the picture
  const join = !may ? "" : !sure ? `, but ${inWords(may)} may join the next` : `, ${may > 1 ? `${inWords(may)} more` : sure > 1 ? "a third" : "a second"} may join ${sure > 1 ? "them" : "it"}`;
  const way = !BRINGS.some((id) => five.of[id]) ? "" : `${sure ? `${capital(inWords(sure))} of them ${sure > 1 ? "are on their" : "is on its"} way to the next fork` : "None of them is on its way to a fork now"}${join}. `;
  return {
    title: <>Five names. <em>How they fit.</em></>,
    lede: <>{way}One was the plan {on.length === 2 && !on.includes("carrot") ? "they" : "that FCMP++ and Jamtis"} came from.</>,
    pins: [],
  };
}
