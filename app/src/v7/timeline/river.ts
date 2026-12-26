/** The fifty lanterns on the river: what is over, today, and the next upgrade. */
import type { Fork } from "@/updates/snapshot/updates.json?fork";
import { R } from "../../../scripts/routes.mjs";
import { startOf } from "../journey/start";
import { EVENTS, KINDS, type Told } from "./facts";
import type { River } from "./scene";

/** One of them as the page shows it. */
export interface Stop extends Told {
  /** Its day, or as much of it as is known, and what stands there while there is none. */
  readonly day?: string;
  readonly word: string;
  /** The first of the years that its place belongs to, as in ERAS. */
  readonly era: number;
  /** How far down the river its lantern hangs. */
  readonly z: number;
}

/** The lantern that the page opens at: Monero's first block. */
export const START = EVENTS.findIndex((e) => e.day === "2014-04-18");

export const ERAS: readonly (readonly [from: number, years: string, name: string])[] = [
  [2008, "2008 to 2011", "Bitcoin"],
  [2012, "2012 to 2014", "A second source"],
  [2015, "2015 to 2021", "Everything gets covered"],
  [2022, "2022 to 2025", "The doors close"],
  [2026, "2026 and on", "Now"],
];

/** 2014.29 is 18 April 2014. */
const yearOf = (day: string) => { const t = new Date(day), y = t.getUTCFullYear(), a = Date.UTC(y, 0, 1); return y + (+t - a) / (Date.UTC(y + 1, 0, 1) - a); };

/** The river runs 330 to a year from the middle of 2008 on, and this is the year that it has at a place. */
const PACE = 330, SPRING = 2008.6, yearAt = (z: number) => SPRING - z / PACE;
/** A lantern hangs at its day, but never closer than this to the one before. */
const APART = 104;

/** `today` is the first millisecond of the day, or null where nobody knows it: in the static page. */
export function riverOf(today: number | null, fork: Fork | null): Stop[] {
  const now = today === null ? undefined : new Date(today).toISOString().slice(0, 10), start = fork?.set && fork.date ? fork.date : undefined;
  const here = {
    day: now, word: "Today", kind: "both", title: "You are here",
    text: "More than 66 million payments so far, and a block every two minutes.", links: [["The payments of today", R.LIVE_MEMPOOL]],
  } as const;
  const next = {
    day: start, word: "Next", kind: "monero", title: "FCMP++",
    text: `Rings end. A payment hides among every output there is. Its start: ${startOf(fork)}.`, links: [["Where it stands", R.FUTURE]],
  } as const;
  let z = APART;
  return [...EVENTS, ...(now && start && start <= now ? [next, here] : [here, next])].map((e) => {
    const day = ("hangs" in e && e.hangs) || e.day, year = day && yearOf(day);
    z = Math.min(z - APART, year ? (SPRING - year) * PACE : 0);
    return { word: "", ...e, z, era: ERAS.filter(([from]) => !year || from <= year).pop()![0] };
  });
}

/** Where the two counts of days begin. */
export const [PAPER, MONERO] = [0, START].map((i) => Date.parse(EVENTS[i].day));
/** How many days it has been since the paper, and since Monero's first block. */
export const daysOf = (today: number): [number, number] => [(today - PAPER) / 864e5, (today - MONERO) / 864e5];
/** How many years the days stand under: all since the paper, side by side where there is room. */
export const yearsOf = (today: number | null): number => Math.max(19, new Date(today ?? 0).getUTCFullYear() - new Date(PAPER).getUTCFullYear() + 1);

/** What the picture is built from. Monero's current comes in from the side between two of the lanterns. */
export const pictureOf = (river: readonly Stop[]): River => ({
  lanterns: river.map((s) => ({ z: s.z, kind: s.kind, hue: KINDS[s.kind][1] })),
  joins: [yearAt(river.find((s) => s.kind === "monero")!.z) - 0.35, yearAt(river[START].z) - 0.1],
  start: START,
});
