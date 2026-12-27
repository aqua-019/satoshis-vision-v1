/**
 * scripts/door-facts.ts — what Home and the Timeline page take from files that are far larger than what they show of them, when the site is
 * built. Both Vite configs put it into the code:
 *
 * `__DOOR_FACTS__`  what the file of facts says of the upgrade
 * `__RIVER__`       the days and kinds of the events on the river, from the Timeline page's own list
 * `__RIVER_KEY__`   how many events that list has, and the hue of each kind
 * `__RIVER_TOLD__`  the title and the sentence of each of them, which come only once somebody points at a light
 * `__JAMTIS__`      what the file of facts says of Jamtis, for its lantern on the Timeline page
 */
import { readFileSync } from "node:fs";
import { doorOf } from "../src/landing/door-facts.ts";
import { FIRST, NAMES, type Event } from "../src/landing/river.ts";
import { EVENTS, KINDS } from "../src/v7/timeline/facts.ts";
import { jamtisOf } from "../src/v7/timeline/shared/jamtis.ts";

const file = JSON.parse(readFileSync(new URL("../src/updates/snapshot/updates.json", import.meta.url), "utf8")), facts = doorOf(file);
if (!facts) throw new Error("door-facts: the file of facts has no fork, or a decision that is neither done, leaning nor open");

const since = EVENTS.slice(EVENTS.findIndex((e) => e.day === FIRST));
const lost = Object.keys(NAMES).filter((day) => !since.some((e) => e.day === day));
if (lost.length) throw new Error(`door-facts: the river on Home has a name for ${lost.join(", ")}, and the Timeline page has no event on that day`);
const events: Event[] = since.map((e) => [e.day, e.kind, e.hangs ?? "", e.day in NAMES ? "" : e.title]);
const hues = Object.fromEntries(Object.entries(KINDS).map(([kind, [, hue]]) => [kind, hue]));
export const doorFacts = {
  __DOOR_FACTS__: JSON.stringify(facts),
  __RIVER__: JSON.stringify(events),
  __RIVER_KEY__: JSON.stringify({ count: EVENTS.length, hues }),
  __RIVER_TOLD__: JSON.stringify(since.map((e) => [e.title, e.text])),
  __JAMTIS__: JSON.stringify(jamtisOf(file.protocols)),
};
