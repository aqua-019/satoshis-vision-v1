/* The day shown. The title, the log, the tables, both rails and the tree all follow this one clock. */

import type { Facts } from "./facts.ts";
import { clamp } from "./time.ts";

/** Hears of the day shown. `turned`: it is another day than before. */
export type Follower = (T: number, turned: boolean) => void;

export function startClock({ now, fut }: Facts, signal: AbortSignal) {
  const followers = new Set<Follower>(), today = Math.floor(now);
  let T = now;
  const clock = {
    /** Days since the first commit, with the part of the day that has gone by. */
    get T() { return T; },
    get day() { return Math.floor(T); },
    /** The last day one can go to. */
    last: fut - 1,
    set(to: number): void {
      const before = T;
      T = clamp(to, 0, fut - 1);
      // The last recorded day ends with its check: what comes after that is the next day's.
      if (T > now && Math.floor(T) === today) T = now;
      if (T !== before) for (const hear of followers) hear(T, Math.floor(T) !== Math.floor(before));
    },
    /** A day as it is shown when one goes to it: far enough on for what it brought to stand, the last recorded one whole. */
    at: (day: number): number => (day === today ? now : day + 0.48),
    settle(day: number): void {
      clock.set(clock.at(day));
    },
    /** Tells at once, and again whenever the day shown changes. */
    follow(hear: Follower, until: AbortSignal = signal): void {
      followers.add(hear);
      until.addEventListener("abort", () => followers.delete(hear));
      hear(T, true);
    },
  };
  return clock;
}
export type Clock = ReturnType<typeof startClock>;
