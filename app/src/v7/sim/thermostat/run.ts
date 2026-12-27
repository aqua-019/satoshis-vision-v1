/**
 * The sums of the Thermostat: Monero's rule for the difficulty, what the miners do in four runs of it, and
 * what the page says of them.
 * Ported from docs/v7-mockups/pages/src/sims/75-thermostat.js. The random numbers are drawn with its seeds
 * and in its order, so its numbers come out. The rule itself is worked out in whole numbers, as in Monero.
 */
import { lcg } from "../random";
import { rule } from "./facts";

/** So many blocks are needed to know what is asked for the next one. */
const LOOK = rule.blocks + rule.newest;

/**
 * What the network asks of the miners for the next block: Monero's next_difficulty, to the last digit.
 * `times` are the seconds that the blocks so far say they were found at, and `work` is all that was done
 * up to each of them, the oldest first.
 */
export function asked(times: readonly number[], work: readonly bigint[]): bigint {
  const from = Math.max(0, times.length - LOOK), n = Math.min(times.length, rule.blocks);
  if (n < 2) return 1n;
  // clocks differ, so the times are sorted. The work stays as it is
  let t = times, o = from;
  for (let i = from + 1; i < from + n; i++) if (times[i] < times[i - 1]) { t = times.slice(from, from + n).sort((a, b) => a - b); o = 0; break; }
  const keep = rule.blocks - 2 * rule.ends, cut = n > keep ? (n - keep + 1) >> 1 : 0, last = Math.min(n, cut + keep) - 1;
  const span = BigInt(Math.max(1, t[o + last] - t[o + cut]));
  return ((work[from + last] - work[from + cut]) * BigInt(rule.seconds) + span - 1n) / span;
}

/** A block: the hour at which it was found, below 0 on the day before, the work of all miners and what was asked of them (1: as at first), and the seconds that it took. */
export interface Block { h: number; power: number; asked: number; gap: number }

/** At first all miners together do 1,000 million hashes a second. */
const FIRST = BigInt(rule.seconds) * 1_000_000_000n;

/** So many a reading of the time between blocks goes back. */
const LAST = 31;

/** So many hours of blocks, after a day in which nothing changes and of which the last few are in it as well. `power`: the work of all miners at an hour, 1 as at first. */
export function mine(power: (h: number) => number, seed: number, hours: number): Block[] {
  const r = lcg(seed), times: number[] = [], work: bigint[] = [], out: Block[] = [];
  for (let i = 0; i < 9; i++) r();
  const luck = () => -Math.log(1 - r());
  let t = 0, done = 0n;
  const found = (gap: number, by: bigint, power: number, asked: number) => { times.push(Math.floor((t += gap))); work.push((done += by)); out.push({ h: t, power, asked, gap }); };
  for (let i = 0; i < LOOK; i++) found(luck() * rule.seconds, FIRST, 1, 1);
  const start = t, hour = (s: number) => (s - start) / 3600;
  while (hour(t) < hours) {
    const by = asked(times, work), p = power(hour(t)), is = Number(by) / Number(FIRST);
    found((luck() * is * rule.seconds) / p, by, p, is);
  }
  return out.slice(LOOK - LAST).map((b) => ({ ...b, h: hour(b.h) }));
}

/** The hour at which something changes. */
export const CHANGE = 4;
const then = (p: number) => (h: number) => (h < CHANGE ? 1 : p);

/** What the miners do. `name` is on the button, `hours` is how long the run is, `still` the hour at which a picture that stands shows it, and `drawn` says what the curves do. */
export const MINERS = [
  { name: "Half of them leave", title: "Half of the miners leave", text: "Blocks take four minutes at first. After about 31 hours they are back at two.", power: then(0.5), hours: 60, still: 16, drawn: "Half of the work goes away. What is asked follows with a delay, and the time between blocks comes back to two minutes." },
  { name: "Twice as many come", title: "Twice as many miners come", text: "Blocks come every minute at first. After about 15 hours they are back at two.", power: then(2), hours: 40, still: 12, drawn: "The work doubles. What is asked follows with a delay, and the time between blocks comes back to two minutes." },
  { name: "Ten times as many", title: "Ten times as many miners come", text: "Blocks come every twelve seconds at first. After about six hours they are back at two minutes.", power: then(10), hours: 24, still: 8, drawn: "The work grows tenfold. What is asked follows with a delay, and the time between blocks comes back to two minutes." },
  { name: "One comes and goes", title: "A large miner comes and goes", text: "He takes the easy hours and leaves the hard ones to the others. The rule looks back a day, so his coming and going hardly moves it.", power: (h: number) => (h < CHANGE || Math.floor((h - CHANGE) / 6) % 2 ? 1 : 2.2), hours: 72, still: 14, drawn: "The work more than doubles every other six hours. What is asked settles between the two, and blocks come fast while he is there and slowly while he is not." },
] as const;

const runs: Block[][] = [];
/** The run of a choice. The needles, the glass, the curves and the grains are all this one. */
export const run = (k: number): Block[] => (runs[k] ??= mine(MINERS[k].power, k * 13 + 11, MINERS[k].hours));

/** An hour of a run: the block that is being looked for then, and how long the last 31 took on average, this one with them. */
export function at(blocks: readonly Block[], h: number): Block {
  let a = 0, b = blocks.length - 1;
  while (a < b) { const m = (a + b) >> 1; if (blocks[m].h <= h) a = m + 1; else b = m; }
  const near = blocks.slice(Math.max(0, a + 1 - LAST), a + 1);
  return { ...blocks[a], h, gap: near.reduce((s, x) => s + x.gap, 0) / near.length };
}

/** 252 → 4:12 */
export const ms = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
