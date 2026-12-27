/** landing/river-built.ts — what the build has taken out of the Timeline page's list of events (scripts/door-facts.ts). */
import type { Kind } from "../v7/timeline/facts";
import type { Event } from "./river";

declare const __RIVER__: readonly Event[];
declare const __RIVER_KEY__: { readonly count: number; readonly hues: Readonly<Record<Kind, string>> };
/** Those since Monero's first block, which have a light on the river. */
export const events = __RIVER__;
/** How many there are in all, and the hue of each kind. */
export const { count, hues } = __RIVER_KEY__;
