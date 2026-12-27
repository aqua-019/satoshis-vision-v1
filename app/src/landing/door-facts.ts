/**
 * landing/door-facts.ts — what the door to the Updates page says of the upgrade: how many choices are decided, leaning and open,
 * and what the fork's date is. All of it comes from the file of facts (R-14). The build counts the file that lies in the repo
 * (vite.config.ts, vite.ssr.config.ts), and the page counts what the site's server answers with, by this same function.
 */
import { day } from "./dates.ts";

export interface DoorFacts {
  readonly checkedAt: string;
  /** The date of the fork as the facts put it, or that there is none. */
  readonly fork: string;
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
  return { checkedAt, fork: set === true ? named(label, date) : label, done, lean, open };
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
