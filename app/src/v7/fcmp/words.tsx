/** What stands over the picture, with the figures of the day. */
import { daily, type Words } from "../protocols/kit";
import { manyIn, numberIn } from "../protocols/lib/read";
import { capital, figure, withCommas, type Five } from "../protocols/lib/today";

/** How many outputs a spend hides among today. */
export const ringOf = (five: Five): number | null => numberIn(figure(five.of.fcmp, "ring")?.value);

/** The dots of the sea. The scene draws as many. */
export const DOTS = 150_000;
/** "a thousand", or a round number: so many outputs one of them stands for. */
const perDot = (all: number) => { const n = all / DOTS; return Math.abs(n - 1000) < 20 ? "a thousand" : `about ${withCommas(+n.toPrecision(2))}`; };

export function words(five: Five): Words {
  const p = five.of.fcmp, ring = figure(p, "ring"), set = figure(p, "set"), n = ringOf(five), all = manyIn(set?.note) ?? 0;
  const among = set?.value ?? "every output on the chain";
  return {
    title: <>From a {n ? `ring of ${n}` : "small ring"} <em>to the whole chain.</em></>,
    lede: <>Today a spend hides in a ring of {ring?.value ?? "a few outputs"}. With FCMP++ it hides among {among}.</>,
    says: daily("The picture is a model.", five.checkedAt),
    pins: [
      ...(ring ? [["ring", <><span className="m">Today</span><b>{ring.value}</b>{ring.note ? <p>{capital(ring.note)}.</p> : null}</>] as const] : []),
      ["root", <><span className="m">The root</span><b>One point for all of them</b><p>A spend proves that its output is under this root. Which one it is stays hidden.</p></>],
      ["sea", <><span className="m">With FCMP++</span><b>{capital(among)}</b>{set?.note ? <p>{capital(set.note)}.{all >= DOTS ? ` One dot here stands for ${perDot(all)}.` : null}</p> : null}</>],
    ],
  };
}
