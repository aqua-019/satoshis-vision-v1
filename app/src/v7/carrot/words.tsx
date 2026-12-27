/** What stands over the picture: how many keys there are, and what the one can do that is shown. */
import { inWords, type Five } from "../protocols/lib/today";
import type { Words } from "../protocols/kit";
import { STILL, levelAt } from "./level";

/** `at` is the level that is shown: at first the one of the still. */
export function words(five: Five, at?: number): Words {
  const tiers = five.of.carrot?.tiers ?? [], n = tiers.length, k = Math.min(at ?? levelAt(STILL, n), n - 1), t = tiers[k];
  return {
    title: <>See some of it, <em>not all of it.</em></>,
    lede: <>Carrot opens a wallet {n > 1 ? `in ${inWords(n)} steps` : "step by step"}. Each key shows a little more of what is inside.</>,
    pins: t ? [["key", <><span className="m">{`Key ${k + 1} of ${n}`}</span><b>{t.name}</b><p>Can {t.can}.</p>{t.cannot ? <p className="no">Can’t {t.cannot}.</p> : null}</>]] : [],
  };
}
