/**
 * updates/facts.ts — the facts of the Updates page: what a file of them holds, and what of an answer is taken.
 *
 * They are `data/updates.json` of the public repository `aqua-019/irishupdates`, which a daily check rewrites; its README says
 * what each key holds. One state of that file lies here as it is, the snapshot: the static page and the first render are made
 * from it, so the page is whole without a script and without an answer. It is a chunk of its own (`vite.config.ts`).
 *
 * What the site's server answers is used whole or not at all. Its text is only ever shown as text, and what counts as a link
 * is decided in `sources.ts`.
 */

import file from "./snapshot/updates.json";

/** The commit of `aqua-019/irishupdates` that `snapshot/updates.json` was taken from. */
export const SNAPSHOT_COMMIT = "b01f35e46792926103f2bb88a18fa5bf8e2dd953";

export type Tone = "done" | "lean" | "open";

/** One thing that is said, and where it was said. */
export interface Fact {
  readonly text: string;
  readonly links: readonly string[];
}

export interface Stage extends Fact {
  readonly id: string;
  readonly name: string;
  readonly state: string;
  readonly tone: Tone;
  /** The section of the page that says more. */
  readonly to: string;
}

export interface Step extends Fact {
  readonly on: string;
  readonly label: string;
  readonly title: string;
}

export interface Decision extends Fact {
  readonly id: string;
  readonly state: Tone;
  readonly title: string;
  readonly by: string;
}

export interface Target extends Fact {
  readonly at: string;
  readonly label: string;
  readonly kind: "meeting" | "due" | "target" | "outside";
  /** Whether somebody only voiced it, so that it is placed roughly. */
  readonly approx: boolean;
}

export interface Poll {
  readonly on: string;
  readonly href: string;
  readonly columns: readonly string[];
  readonly rows: readonly { readonly id: string; readonly text: string; readonly votes: readonly number[] }[];
}

/** A guess at the earliest activation, in months of the year the file counts them in. */
export const GUESSES_FROM = Date.UTC(2027, 0);
export interface Guess {
  readonly who: string;
  readonly month: number;
  readonly text: string;
}

export interface Change {
  readonly id: string;
  readonly name: string;
  readonly state: string;
  readonly tone: Tone;
  readonly text: string;
  readonly who: readonly string[];
  readonly href: string;
  readonly points: readonly Fact[];
}

/** What an attack would leave of the strength of today's and of the next curves, in bits. */
export interface Strength {
  readonly id: string;
  readonly name: string;
  readonly today: number;
  readonly next: number;
  readonly note: string;
  readonly links: readonly string[];
}

export interface Facts {
  readonly checkedAt: string;
  readonly fork: { readonly label: string; readonly text: string; readonly href: string; readonly points: readonly Fact[] };
  /** The headline in parts, every second one emphasised, and what it says in full. */
  readonly head: { readonly title: readonly string[]; readonly lede: string };
  readonly brief: readonly { readonly title: string; readonly text: string }[];
  readonly stages: readonly Stage[];
  readonly story: readonly Step[];
  readonly decisions: readonly Decision[];
  readonly poll: Poll;
  readonly activation: readonly Guess[];
  readonly targets: readonly Target[];
  readonly changes: readonly Change[];
  readonly strength: readonly Strength[];
}

export const SNAPSHOT = file as unknown as Facts;

type Check = (v: unknown) => boolean;

const text: Check = (v) => typeof v === "string";
const number: Check = (v) => typeof v === "number" && v >= 0 && v < Infinity;
const flag: Check = (v) => typeof v === "boolean";
const time: Check = (v) => typeof v === "string" && Number.isFinite(Date.parse(v));
const one =
  (...of: unknown[]): Check =>
  (v) =>
    of.includes(v);
const list =
  (of: Check, least = 0, most = Infinity): Check =>
  (v) =>
    Array.isArray(v) && v.length >= least && v.length <= most && v.every((x) => of(x));
const record =
  (keys: Record<string, Check>): Check =>
  (v) =>
    typeof v === "object" && v !== null && Object.keys(keys).every((k) => Object.hasOwn(v, k) && keys[k]((v as Record<string, unknown>)[k]));

const tone = one("done", "lean", "open");
const links = list(text);
const fact = record({ text, links });

/** What the page reads of a file, and of what kind it has to be. The file holds more than that, for who else reads it. */
const readable = record({
  schema: one(1),
  checkedAt: time,
  fork: record({ label: text, text, href: text, points: list(fact) }),
  head: record({ title: list(text, 1), lede: text }),
  brief: list(record({ title: text, text }), 4, 4),
  stages: list(record({ id: text, name: text, state: text, tone, text, to: text, links }), 1),
  story: list(record({ on: time, label: text, title: text, text, links }), 1),
  decisions: list(record({ id: text, state: tone, title: text, text, by: text, links }), 1),
  poll: record({
    on: time,
    href: text,
    columns: list(text, 4, 4),
    rows: list(record({ id: text, text, votes: list(number, 4, 4) }), 1),
  }),
  activation: list(record({ who: text, month: number, text })),
  targets: list(record({ at: time, label: text, kind: one("meeting", "due", "target", "outside"), approx: flag, text, links }), 1),
  changes: list(record({ id: text, name: text, state: text, tone, text, who: list(text), href: text, points: list(fact, 1) }), 1),
  strength: list(record({ id: text, name: text, today: number, next: number, note: text, links })),
});

/** The facts of an answer of the site's server, if it is live, readable and of a newer check than the ones that stand. */
export function newer(answer: unknown, standing: Facts): Facts | null {
  if (!record({ status: one("live"), facts: readable })(answer)) return null;
  const { facts } = answer as { facts: Facts };
  return Date.parse(facts.checkedAt) > Date.parse(standing.checkedAt) ? facts : null;
}
