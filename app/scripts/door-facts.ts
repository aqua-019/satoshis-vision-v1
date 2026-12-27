/**
 * scripts/door-facts.ts — what Home's door to the Updates page says of the upgrade when the site is built. Both Vite configs put it
 * into the code as `__DOOR_FACTS__`, so Home does not load the file of facts, which is 200 times as large.
 */
import { readFileSync } from "node:fs";
import { doorOf } from "../src/landing/door-facts";

const facts = doorOf(JSON.parse(readFileSync(new URL("../src/updates/snapshot/updates.json", import.meta.url), "utf8")));
if (!facts) throw new Error("door-facts: the file of facts has no fork, or a decision that is neither done, leaning nor open");
export const doorFacts = { __DOOR_FACTS__: JSON.stringify(facts) };
