/**
 * updates/facts.ts — the facts of the Updates page: what a file of them holds, and what of an answer is taken.
 *
 * They are `data/updates.json` of the public repository `aqua-019/irishupdates`, which a daily check rewrites; its README says
 * what each key holds. One state of that file lies here as it is, the snapshot: the static page and the first render are made
 * from it, so the page is whole without a script and without an answer. It is a chunk of its own (`vite.config.ts`).
 *
 * What the site's server answers is used whole or not at all. Its text is only ever shown as text, and what counts as a link
 * is decided in `sources.ts`. Beside the facts it answers what it reads by itself every hour, and of that each part is taken alone.
 */

import file from "./snapshot/updates.json";

/** The commit of `aqua-019/irishupdates` that `snapshot/updates.json` was taken from. */
export const SNAPSHOT_COMMIT = "1a90aaf4d6e9bc36b6962198faee1d32474e4f5f";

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

/** A figure of today beside the one of the next curves, in words and as two numbers. */
export interface Cost {
  readonly name: string;
  readonly today: string;
  readonly next: string;
  readonly values: readonly number[];
  readonly links: readonly string[];
}

/** One figure of the next curves, and what it is for. */
export interface Parameter extends Fact {
  readonly name: string;
  readonly value: string;
}

export interface CurveText {
  readonly lede: string;
  readonly cost: string;
  readonly pair: string;
  readonly note: string;
  /** The two that form a pair, and the one beside them. */
  readonly names: readonly string[];
  readonly links: readonly string[];
}

/** A word in one of the two drawings whose state changes. */
export interface Word {
  readonly text: string;
  readonly tone: Tone;
}

export type PullState = "open" | "draft" | "merged" | "closed";
export interface Pull {
  readonly repo: string;
  readonly number: number;
  readonly title: string;
  readonly state: PullState;
  readonly last: string;
}

export interface Release extends Fact {
  readonly id: string;
  readonly name: string;
  readonly value: string;
}

export interface Happening {
  readonly on: string;
  readonly text: string;
  readonly kind: "opened" | "merged" | "tagged" | "closed" | "comment";
}

/** Where code is written, or a note, and what happened there. */
export interface Repo {
  readonly name: string;
  readonly role: string;
  readonly state: string;
  readonly href: string;
  readonly events: readonly Happening[];
}

/** What somebody said in a channel of the developers, in other words than theirs. */
export interface Message {
  readonly at: string;
  readonly channel: string;
  readonly who: string;
  readonly text: string;
  readonly href: string;
}

export interface Person extends Fact {
  readonly name: string;
  /** The name at GitHub, or nothing where that was not checked. */
  readonly github: string;
  readonly role: string;
  readonly lead: boolean;
}

export interface Outside extends Fact {
  readonly on: string;
  readonly who: string;
}

/** Who has to be ready for the fork. */
export interface Ready extends Fact {
  readonly name: string;
  readonly state: string;
  readonly tone: Tone;
}

/** What is raised for somebody's work, in XMR. */
export interface Fund {
  readonly who: string;
  readonly what: string;
  readonly raised: number;
  readonly goal: number;
  readonly on: string;
  readonly links: readonly string[];
}

/** One hard fork: the ones that were, the next one, and what is thought of after it. */
export interface Phase {
  readonly fork: string;
  readonly brings: string;
  readonly state: string;
  readonly next: boolean;
}

/** Where a protocol stands. The file has more on each, for the pages about them. */
export interface Protocol {
  readonly id: string;
  readonly when: string;
  readonly line: string;
  readonly now: string;
}

export interface Facts {
  readonly checkedAt: string;
  readonly fork: { readonly set: boolean; readonly label: string; readonly text: string; readonly href: string; readonly points: readonly Fact[] };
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
  readonly compare: readonly Cost[];
  readonly curves: readonly Parameter[];
  readonly curveText: CurveText;
  readonly drawings: { readonly addresses: readonly Word[]; readonly audits: readonly Word[] };
  readonly releases: readonly Release[];
  readonly repos: readonly Repo[];
  readonly prs: readonly Pull[];
  readonly milestone: { readonly closed: number; readonly open: number; readonly href: string };
  readonly people: readonly Person[];
  readonly ready: readonly Ready[];
  readonly funding: readonly Fund[];
  readonly channels: Readonly<Record<string, string>>;
  readonly messages: readonly Message[];
  readonly outside: readonly Outside[];
  readonly sources: readonly { readonly name: string; readonly text: string; readonly href: string }[];
  readonly meetings: readonly { readonly at: string; readonly name: string; readonly href: string }[];
  readonly phases: readonly Phase[];
  readonly protocols: readonly Protocol[];
}

export const SNAPSHOT = file as unknown as Facts;

type Check = (v: unknown) => boolean;

const text: Check = (v) => typeof v === "string";
const number: Check = (v) => typeof v === "number" && v >= 0 && v < Infinity;
const some: Check = (v) => number(v) && v !== 0;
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
const each =
  (of: Check): Check =>
  (v) =>
    typeof v === "object" && v !== null && Object.values(v).every((x) => of(x));

const tone = one("done", "lean", "open");
const links = list(text);
const fact = record({ text, links });
const word = record({ text, tone });
const pull = one("open", "draft", "merged", "closed");

/** What the page reads of a file, and of what kind it has to be. The file holds more than that, for who else reads it. */
const readable = record({
  schema: one(1),
  checkedAt: time,
  fork: record({ set: flag, label: text, text, href: text, points: list(fact) }),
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
  compare: list(record({ name: text, today: text, next: text, values: list(number, 2, 2), links })),
  curves: list(record({ name: text, value: text, text, links })),
  curveText: record({ lede: text, cost: text, pair: text, note: text, names: list(text, 3, 3), links }),
  drawings: record({ addresses: list(word, 2, 3), audits: list(word, 3, 6) }),
  releases: list(record({ id: text, name: text, value: text, text, links }), 1),
  repos: list(
    record({ name: text, role: text, state: text, href: text, events: list(record({ on: time, text, kind: one("opened", "merged", "tagged", "closed", "comment") })) }),
    1,
  ),
  prs: list(record({ repo: text, number, title: text, state: pull, last: text }), 1),
  milestone: record({ closed: number, open: number, href: text }),
  people: list(record({ name: text, github: text, role: text, lead: flag, text, links }), 1),
  ready: list(record({ name: text, state: text, tone, text, links }), 1),
  funding: list(record({ who: text, what: text, raised: number, goal: some, on: time, links })),
  channels: each(text),
  messages: list(record({ at: time, channel: text, who: text, text, href: text }), 1),
  outside: list(record({ on: time, who: text, text, links })),
  sources: list(record({ name: text, text, href: text }), 1),
  meetings: list(record({ at: time, name: text, href: text })),
  phases: list(record({ fork: text, brings: text, state: text, next: flag }), 1, 6),
  protocols: list(record({ id: text, when: text, line: text, now: text }), 1),
});

const live = one("live");

/** The facts of an answer of the site's server, if it is live, readable and of a newer check than the ones that stand. */
export function newer(answer: unknown, standing: Facts): Facts | null {
  if (!record({ status: live, facts: readable })(answer)) return null;
  const { facts } = answer as { facts: Facts };
  return Date.parse(facts.checkedAt) > Date.parse(standing.checkedAt) ? facts : null;
}

export interface Headline {
  readonly day: string;
  readonly title: string;
  readonly link: string;
}

/** What the server read, and when it did. */
interface Reading<T> {
  readonly of: T;
  readonly at: string;
}

/**
 * What the site's server reads by itself every hour: the state of each pull request (`owner/name#1`), the last push to each
 * repository (`owner/name`), and the headlines of two places. What it has not read yet is not there.
 */
export interface Hourly {
  readonly states?: Reading<Readonly<Record<string, { readonly state: PullState }>>>;
  readonly pushes?: Reading<Readonly<Record<string, string>>>;
  readonly official?: Reading<readonly Headline[]>;
  readonly observer?: Reading<readonly Headline[]>;
}

const headlines = list(record({ day: time, title: text, link: text }));
const READ: readonly (readonly [keyof Hourly, "github" | "news", Check])[] = [
  ["states", "github", each(record({ state: pull }))],
  ["pushes", "github", each(time)],
  ["official", "news", headlines],
  ["observer", "news", headlines],
];

/** What stands of that after an answer: each part that is readable and was read later than the one that stands takes its place. */
export function hourly(answer: unknown, standing: Hourly): Hourly {
  if (!record({ status: live })(answer)) return standing;
  const later = READ.flatMap(([part, group, of]) => {
    const from = (answer as Record<string, unknown>)[group];
    if (!record({ [part]: of, [`${part}ReadAt`]: time })(from)) return [];
    const { [part]: read, [`${part}ReadAt`]: at } = from as Record<string, unknown>;
    return Date.parse(at as string) > Date.parse(standing[part]?.at ?? "2000") ? [[part, { of: read, at }] as const] : [];
  });
  return later.length ? { ...standing, ...Object.fromEntries(later) } : standing;
}
