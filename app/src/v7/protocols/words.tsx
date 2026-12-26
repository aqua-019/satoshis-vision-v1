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
  const on = BRINGS.filter((id) => tie(five.of[id])), n = on.length;
  const way = n ? `${capital(inWords(n))} of them ${n > 1 ? "are on their" : "is on its"} way to the next fork. ` : BRINGS.some((id) => five.of[id]) ? "None of them is on its way to a fork now. " : "";
  return {
    title: <>Five names. <em>How they fit.</em></>,
    lede: <>{way}One was the plan {n === 2 && !on.includes("carrot") ? "they" : "that FCMP++ and Jamtis"} came from.</>,
    pins: [],
  };
}
