/** What stands over the picture: the plan, and what the facts say of its parts. */
import { figure, type Five } from "../protocols/lib/today";
import type { Words } from "../protocols/kit";

/** The facts name what goes on from the plan. Whether Jamtis does is theirs to say, not the page's. */
export const goesOn = (five: Five): boolean => /jamtis/i.test(figure(five.of.seraphis, "lives-on")?.value ?? "");

export function words(five: Five): Words {
  const p = five.of.seraphis, split = figure(p, "split")?.value, on = goesOn(five), note = figure(p, "lives-on")?.note;
  return {
    title: <>One plan. <em>{on ? "Two parts live on." : "Two parts came out of it."}</em></>,
    lede: <>Seraphis was to be Monero’s next kind of transaction. FCMP++ and Jamtis both came out of it.</>,
    says: "A picture of the plan, not of data.",
    pins: [
      ["fcmp", <><span className="m">FCMP++</span><b>{split ? `Split off in ${split}` : "Split off"}</b><p>It was planned as a part of Seraphis first. On its own it can come sooner.</p></>],
      ["rest", <><span className="m">The rest</span><b>{p?.state ?? "What stayed behind"}</b><p>New key images and proofs that could be swapped one by one.</p></>],
      ["jamtis", <><span className="m">Jamtis</span><b>Its address scheme</b><p>{on ? `It goes on by itself${note ? `, ${note}` : ""}.` : "It began as the addresses of Seraphis."}</p></>],
    ],
  };
}
