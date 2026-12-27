/** What the page of all five says over its picture. */
import type { Words } from "./kit";
import { tiesOf, wayOf } from "./lib/ties";
import type { Five } from "./lib/today";

export function words(five: Five): Words {
  const way = wayOf(five), [fcmp, jamtis, carrot] = tiesOf(five), they = way && fcmp && jamtis && !carrot;
  return {
    title: <>Five names. <em>How they fit.</em></>,
    lede: <>{way ? `${way} ` : ""}One was the plan {they ? "they" : "that FCMP++ and Jamtis"} came from.</>,
    pins: [],
  };
}
