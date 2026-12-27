/**
 * landing/door-facts.ts — what Home says of the upgrade: how many choices are decided, leaning and open, what the fork's date is, and
 * whether Jamtis comes with that fork. All of it comes from the file of facts (R-14). The build counts the file that lies in the repo
 * (vite.config.ts, vite.ssr.config.ts), and the page counts what the site's server answers with, by this same function.
 */
import { tieOf } from "../v7/protocols/lib/ties.ts";
import { day } from "./dates.ts";

/** How the facts tie something to the next fork: 2, it is on its way with it; 1, the developers lean that way; else it is not tied. */
export type Tie = ReturnType<typeof tieOf>;

export interface DoorFacts {
  readonly checkedAt: string;
  /** The date of the fork as the facts put it, or that there is none. */
  readonly fork: string;
  readonly jamtis: Tie;
  readonly done: number;
  readonly lean: number;
  readonly open: number;
}

const STATES = ["done", "lean", "open"] as const;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** What a file says, or null if it cannot be read. */
export function doorOf(facts: unknown): DoorFacts | null {
  if (!isObject(facts) || !isObject(facts.fork) || !Array.isArray(facts.decisions)) return null;
  const { checkedAt, decisions } = facts;
  const { set, date, label } = facts.fork;
  if (typeof checkedAt !== "string" || !Number.isFinite(Date.parse(checkedAt)) || typeof label !== "string" || !label) return null;
  const states = decisions.map((d) => (isObject(d) ? d.state : null));
  if (!states.length || !states.every((s) => (STATES as readonly unknown[]).includes(s))) return null;
  const [done, lean, open] = STATES.map((state) => states.filter((s) => s === state).length);
  return { checkedAt, fork: set === true ? named(label, date) : label, jamtis: jamtisOf(facts.protocols), done, lean, open };
}

/** The Timeline page has a stop for every event, for today and for the next fork, and one for Jamtis while something ties it to that fork. */
export const stopsOf = (events: number, { jamtis }: Pick<DoorFacts, "jamtis">): number => events + 2 + (jamtis ? 1 : 0);

/** The same function decides it here as on the page of the five protocols. */
function jamtisOf(protocols: unknown): Tie {
  if (!Array.isArray(protocols)) return null;
  const of = protocols.filter(isObject).map((p) => [p.id, { when: typeof p.when === "string" ? p.when : "", tone: p.tone === "done" || p.tone === "lean" ? p.tone : "open" }]);
  return tieOf("jamtis", { of: Object.fromEntries(of) });
}

/** A date that is set stands in the label. Where the label does not say it, the date goes before it. */
function named(label: string, date: unknown): string {
  const on = day(date);
  return !on || label.includes(on.slice(-4)) ? label : `${on} · ${label}`;
}

/** The facts of a live answer, if it is of a newer check than the ones that stand. */
export function newerDoor(answer: unknown, standing: DoorFacts): DoorFacts | null {
  const facts = isObject(answer) && answer.status === "live" ? doorOf(answer.facts) : null;
  return facts && Date.parse(facts.checkedAt) > Date.parse(standing.checkedAt) ? facts : null;
}
