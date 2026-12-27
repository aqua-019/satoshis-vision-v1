/* The record behind /future/tree, `public/tree/record.json`, and the check that every reader of it runs first.

   The page types no figure of its own. A newer record is a newer file, and nothing here changes with it.
   The check knows the file's shape and its order in time. It holds the lists against each other as well:
   a repository's monthly history counts as many merges as are listed one by one, and as many commits from
   `since` on as the season dates, and a day's hours add up to its messages. The build stops on a file that
   fails, and a page that meets one keeps its still and its words.

   Times are days since the genesis block, see ./time.ts. Lists that stand in time run forward. */

import { monthOf, parseTime, yearOfMonth } from "./time.ts";

/** The parts of the record. `until` names the last day each of them covers. */
export const PARTS = [
  "hist", "tags", "otags", "rel", "mg", "mgx", "season", "logs", "upgrades",
  "named", "story", "notes", "out", "roots", "tasks",
] as const;
export type Part = (typeof PARTS)[number];

export interface Repo { id: string; name: string; role: string; url: string; note?: string }
/** A source that is no repository. It stands in the soil beside the tree, on root group `root`. */
export interface Sapling { id: string; name: string; role: string; url?: string; note: string; from: number; root: number }
/** `m`: [month, commits, merges]. `au`: authors in each year. `n`: all commits, merges with them. */
export interface History { first: number; m: [number, number, number][]; au: Record<string, number>; n: number }
export type Tag = [name: string, day: number];
export interface ReleaseLine { fork: number; first: number; last: number; by: Record<string, number>; n: number }
/** A pull request that was merged, with the days of its commits and who reviewed it. */
export type Merge = [n: number, day: number, title: string, who: string, commits: number, days: number[], reviewers: string[], hash: string];
/** A commit made straight to the main line. */
export type Direct = [n: number | null, day: number, title: string, who: string, hash: string];
/** One channel on one day: messages, people, and the messages of each hour, UTC. */
export type ChatDay = [messages: number, people: number, hours: number[]];
/** c commit, m comment, v conversation */
export type Event = [day: number, kind: "c" | "m" | "v", count: number, text: string];
export interface Named {
  r: string; k: "pr" | "issue" | "gist" | "mr"; n: number | string; t?: string; w?: string;
  /** the day it was opened, or null when that was not read; then `len` is its nominal length */
  o: number | null; ot: string; len?: number;
  e?: [day: number, state: "merged" | "closed"]; en?: string;
  ev?: Event[]; b?: string; draft?: 1; hot?: 1; url?: string;
}
/** `url` is empty where a source has no public page. */
export type Source = [name: string, what: string, url: string];

export interface TreeRecord {
  schema: 1;
  readAt: string;
  since: string;
  until: Record<Part, string>;
  repos: Repo[];
  saplings: Sapling[];
  hist: Record<string, History>;
  tags: Tag[];
  otags: Record<string, Tag[]>;
  rel: Record<string, ReleaseLine>;
  season: Record<string, (Merge | Direct)[]>;
  logs: Record<string, Record<string, ChatDay>>;
  /** three numbers for each merge before `since`: the day, how long it was open, its commits */
  mg: Record<string, number[]>;
  mgx: Record<string, [n: number | string, title: string, who: string][]>;
  upgrades: [day: number, name: string, text: string][];
  named: Named[];
  story: Record<string, string>;
  notes: Record<string, string>;
  out: [day: number, name: string, text: string, url: string][];
  tagNotes: Record<string, string>;
  meet: [weekday: number, channel: string, hour: number, name: string][];
  roots: [name: string, what: string, sources: Source[]][];
  tasks: [name: string, time: string, what: string, at: number, on: 0 | 1][];
  /** what the picture points out by itself: "l:" a limb, "b:" a twig, "g:" a root, "u:" an upgrade, "w:" a statement, "t:" a tag */
  show: string[];
}

export const isMerge = (x: Merge | Direct): x is Merge => x.length === 8;

const KEYS: (keyof TreeRecord)[] = [
  "schema", "readAt", "since", "until", "repos", "saplings", "hist", "tags", "otags", "rel", "season", "logs",
  "mg", "mgx", "upgrades", "named", "story", "notes", "out", "tagNotes", "meet", "roots", "tasks", "show",
];

type Row = Record<string, any>;
const fail = (where: string, what: string): never => {
  throw new Error(`record.json, ${where}: ${what}`);
};
const isObj = (x: unknown): x is Row => typeof x === "object" && x !== null && !Array.isArray(x);
const isText = (x: unknown): x is string => typeof x === "string" && x.trim() !== "" && x.length <= 600;
const isCount = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const isLink = (x: unknown): boolean => typeof x === "string" && x.length <= 300 && /^https:\/\/[a-z0-9.-]+(\/[^\s"'<>\\^`{|}]*)?$/.test(x);

/** Gives back the record, or throws with the place and the reason. */
export function readRecord(input: unknown): TreeRecord {
  const need = (ok: unknown, where: string, what: string): void => {
    if (!ok) fail(where, what);
  };
  const obj = (x: unknown, where: string, keys?: readonly string[]): Row => {
    need(isObj(x), where, "is no object");
    if (keys) {
      const own = Object.keys(x as Row);
      const odd = own.find((k) => !keys.includes(k)) ?? keys.find((k) => !own.includes(k));
      need(odd === undefined, where, `"${odd}" is missing or unknown`);
    }
    return x as Row;
  };
  const list = (x: unknown, where: string, length?: number): any[] => {
    need(Array.isArray(x) && (length === undefined || x.length === length), where, `is no list${length === undefined ? "" : ` of ${length}`}`);
    return x as any[];
  };
  const texts = (where: string, ...xs: unknown[]): void => need(xs.every(isText), where, "a text is missing");
  const day = (s: unknown, where: string): number => {
    const t = parseTime(s);
    need(!Number.isNaN(t), where, "is no date");
    return t;
  };

  const r = obj(input, "top level", KEYS) as TreeRecord;
  need(r.schema === 1, "schema", "is not 1");
  const now = day(r.readAt, "readAt"), since = day(r.since, "since");
  need(r.readAt.length > 10, "readAt", "has no time of day");
  need(/^.{8}01$/.test(r.since) && since <= now, "since", "is not the first day of a month before readAt");
  obj(r.until, "until", PARTS);
  // A part is recorded until the end of its day. The last one may have been read later than the check that gave `readAt`.
  const until = {} as Record<Part, number>;
  for (const p of PARTS) {
    until[p] = day(r.until[p], `until.${p}`) + 1;
    need(r.until[p].length === 10 && until[p] - 1 <= now, `until.${p}`, "is not a day before readAt");
  }

  /** Every list that stands in time comes through here: inside its bounds and never backwards. */
  const inOrder = (days: unknown[], from: number, to: number, where: string): void => {
    let last = from;
    days.forEach((t, i) => {
      need(typeof t === "number" && Number.isFinite(t), `${where}[${i}]`, "has no day");
      need((t as number) >= last, `${where}[${i}]`, i ? "is out of order in time" : "lies before its part begins");
      need((t as number) <= to, `${where}[${i}]`, "lies after the day its part is recorded until");
      last = t as number;
    });
  };

  // The limbs: the first repository is the trunk.
  const limbs = new Set<string>();
  const limb = (x: Row, where: string): void => {
    texts(where, x.name, x.role);
    need(/^[a-z0-9]+$/.test(x.id) && !limbs.has(x.id), where, "its id is no short name of its own");
    need(x.note === undefined || isText(x.note), where, "its note is empty");
    limbs.add(x.id);
  };
  list(r.repos, "repos").forEach((x, i) => {
    limb(obj(x, `repos[${i}]`), `repos[${i}]`);
    need(isLink(x.url), `repos[${i}]`, "has no address");
  });
  need(r.repos.length > 0, "repos", "is empty");
  const repos = r.repos.map((x) => x.id);
  list(r.saplings, "saplings").forEach((x, i) => {
    limb(obj(x, `saplings[${i}]`), `saplings[${i}]`);
    need(x.url === undefined || isLink(x.url), `saplings[${i}]`, "its address is none");
    need(isCount(x.root) && x.root < r.roots.length, `saplings[${i}]`, "stands on no root");
    inOrder([x.from], 0, now, `saplings[${i}].from`);
  });

  // History, release lines and tags.
  const years = (by: unknown, where: string): [number, number][] =>
    Object.entries(obj(by, where)).map(([y, n]) => {
      need(/^20\d\d$/.test(y) && isCount(n) && n > 0, where, `year ${y} has no count`);
      return [+y, n as number];
    });
  obj(r.hist, "hist", repos);
  const merges: Record<string, number> = {}, dated: Record<string, number> = {};
  for (const id of repos) {
    const w = `hist.${id}`, h = obj(r.hist[id], w, ["first", "m", "au", "n"]) as History;
    inOrder([h.first], 0, until.hist, `${w}.first`);
    let n = 0, mm = 0, late = 0, last = monthOf(h.first) - 1;
    const inYears = new Set<number>();
    list(h.m, `${w}.m`).forEach((m, i) => {
      list(m, `${w}.m[${i}]`, 3);
      need(m.every(isCount) && m[1] + m[2] > 0, `${w}.m[${i}]`, "is no count");
      need(m[0] > last && m[0] <= monthOf(now), `${w}.m[${i}]`, "is out of order in time");
      last = m[0];
      n += m[1] + m[2];
      mm += m[2];
      if (m[0] >= monthOf(since)) late += m[1] + m[2];
      inYears.add(yearOfMonth(m[0]));
    });
    need(h.m.length > 0 && h.m[0][0] === monthOf(h.first), w, "does not begin in the month of its first commit");
    need(n === h.n, w, `its months add up to ${n} commits, not ${h.n}`);
    need(years(h.au, `${w}.au`).map(([y]) => y).join() === [...inYears].join(), w, "its authors are not of the years of its commits");
    [merges[id], dated[id]] = [mm, late];
  }
  const tagList = (x: unknown, to: number, where: string): void => {
    list(x, where).forEach((t, i) => texts(`${where}[${i}]`, list(t, `${where}[${i}]`, 2)[0]));
    inOrder((x as Tag[]).map((t) => t[1]), 0, to, where);
  };
  tagList(r.tags, until.tags, "tags");
  for (const id in obj(r.otags, "otags")) {
    need(repos.includes(id), "otags", `${id} is no repository`);
    tagList(r.otags[id], until.otags, `otags.${id}`);
  }
  for (const k in obj(r.rel, "rel")) {
    const w = `rel.${k}`, v = obj(r.rel[k], w, ["fork", "first", "last", "by", "n"]) as ReleaseLine;
    need(/^v0\.\d+/.test(k), w, "is no release line");
    inOrder([v.fork, v.last], 0, until.rel, w);
    inOrder([v.first, v.last], 0, until.rel, w);
    need(years(v.by, `${w}.by`).reduce((a, [, n]) => a + n, 0) === v.n, w, "its years do not add up");
  }

  // Merges before the season in bulk, and the season entry by entry.
  obj(r.season, "season", repos);
  obj(r.mgx, "mgx", Object.keys(obj(r.mg, "mg")));
  for (const id in r.mg) {
    const w = `mg.${id}`, rows = list(r.mgx[id], `mgx.${id}`), v = list(r.mg[id], w, rows.length * 3) as number[];
    need(repos.includes(id), w, "is no repository");
    inOrder(rows.map((_, i) => v[i * 3]), r.hist[id].first, Math.min(until.mg, since), w);
    rows.forEach((x, i) => {
      list(x, `mgx.${id}[${i}]`, 3);
      need((isCount(x[0]) && x[0] > 0) || /^[0-9a-f]{7,40}$/.test(x[0]), `mgx.${id}[${i}]`, "has neither a number nor a hash");
      texts(`mgx.${id}[${i}]`, x[1], x[2]);
      need(v[i * 3 + 1] >= 0 && isCount(v[i * 3 + 2]) && v[i * 3 + 2] > 0, `${w}[${i}]`, "has no length or no commits");
    });
    merges[id] -= rows.length;
  }
  const merged = new Set<string>();
  for (const id of repos) {
    const w = `season.${id}`;
    list(r.season[id], w).forEach((x: Merge | Direct, i) => {
      const at = `${w}[${i}]`;
      need(Array.isArray(x) && (x.length === 8 || x.length === 5), at, "is neither a merge nor a commit");
      texts(at, x[2], x[3]);
      need(/^[0-9a-f]{7,40}$/.test(String(x[x.length - 1])), at, "has no hash");
      need(x[0] === null ? !isMerge(x) : isCount(x[0]) && x[0] > 0, at, "has no number");
      dated[id]--;
      if (!isMerge(x)) return;
      need(list(x[5], at).length === x[4], at, "its commits are not as many as it says");
      inOrder(x[5], r.hist[id].first, x[1], `${at} commits`);
      need(list(x[6], at).every(isText), at, "a reviewer is missing");
      merges[id]--;
      dated[id] -= x[5].filter((t) => t >= since).length;
      merged.add(`${id}:${x[0]}`);
    });
    inOrder(r.season[id].map((x) => x[1]), since, until.season, w);
    for (const [n, what] of [[merges[id], "merges"], [dated[id], "commits"]] as const) need(n === 0, w, `its history counts ${Math.abs(n)} ${what} ${n > 0 ? "more" : "fewer"} than are listed`);
  }
  for (const ch in obj(r.logs, "logs")) {
    const w = `logs.${ch}`, days = Object.keys(obj(r.logs[ch], w));
    inOrder(days.map(Number), since, until.logs, w);
    for (const d of days) {
      const v = list(r.logs[ch][d], `${w}.${d}`, 3) as ChatDay;
      need(list(v[2], `${w}.${d}`, 24).every(isCount) && v[2].reduce((a, b) => a + b, 0) === v[0], `${w}.${d}`, "its hours do not add up");
      need(isCount(v[1]) && v[1] > 0 && v[1] <= v[0], `${w}.${d}`, "has no people");
    }
  }

  // What the checks wrote down themselves.
  inOrder(list(r.upgrades, "upgrades").map((u) => u[0]), 0, until.upgrades, "upgrades");
  r.upgrades.forEach((u, i) => texts(`upgrades[${i}]`, u[1], u[2]));
  const names = new Set<string>();
  list(r.named, "named").forEach((x: Named, i) => {
    const w = `named[${i}]`;
    obj(x, w);
    need(limbs.has(x.r) && ["pr", "issue", "gist", "mr"].includes(x.k), w, "grows on no limb");
    need(isCount(x.n) || isText(x.n), w, "has no name");
    need(!names.has(`${x.r}:${x.n}`), w, "is there twice");
    names.add(`${x.r}:${x.n}`);
    texts(w, x.ot, x.t ?? "-", x.w ?? "-");
    need(x.url === undefined || isLink(x.url), w, "its address is none");
    need(x.b === undefined || Object.keys(r.rel).concat(r.tags.map((t) => t[0])).some((k) => k.startsWith(`${x.b}.`) || k === x.b), w, "its release line is unknown");
    need(x.o === null ? (x.len ?? 0) > 0 : true, w, "has neither a day nor a length");
    const end = x.e ? x.e[0] : until.named;
    if (x.e) {
      need(["merged", "closed"].includes(list(x.e, w, 2)[1]), w, "ended in no known way");
      texts(w, x.en);
      inOrder([x.e[0]], x.o ?? 0, until.named, `${w}.e`);
    }
    need(x.e?.[1] === "merged" || !merged.has(`${x.r}:${x.n}`), w, "is merged in the season's list, and not here");
    if (x.o !== null) inOrder([x.o], 0, until.named, `${w}.o`);
    inOrder((x.ev ?? []).map((e) => e[0]), x.o ?? 0, end, `${w}.ev`);
    (x.ev ?? []).forEach((e, j) => {
      need("cmv".includes(e[1]) && isCount(e[2]) && e[2] > 0, `${w}.ev[${j}]`, "is no event");
      texts(`${w}.ev[${j}]`, e[3]);
    });
  });
  for (const k in obj(r.story, "story")) {
    texts(`story.${k}`, r.story[k]);
    need(limbs.has(k.split(":")[0]), `story.${k}`, "belongs to no limb");
  }
  inOrder(Object.keys(obj(r.notes, "notes")).map(Number), since, until.notes, "notes");
  texts("notes", ...Object.values(r.notes));
  inOrder(list(r.out, "out").map((o) => o[0]), 0, until.out, "out");
  r.out.forEach((o, i) => {
    texts(`out[${i}]`, o[1], o[2]);
    need(isLink(o[3]), `out[${i}]`, "has no address");
  });
  for (const k in obj(r.tagNotes, "tagNotes")) {
    texts(`tagNotes.${k}`, r.tagNotes[k]);
    need(r.tags.some((t) => t[0] === k), `tagNotes.${k}`, "belongs to no tag");
  }
  list(r.meet, "meet").forEach((m, i) => {
    texts(`meet[${i}]`, m[1], m[3]);
    need(isCount(m[0]) && m[0] < 7 && isCount(m[2]) && m[2] < 24, `meet[${i}]`, "has no weekday or no hour");
  });
  need(list(r.roots, "roots").length > 0, "roots", "is empty");
  r.roots.forEach((g, i) => {
    texts(`roots[${i}]`, g[0], g[1]);
    need(list(g[2], `roots[${i}]`).length > 0, `roots[${i}]`, "has no sources");
    g[2].forEach((s, j) => {
      texts(`roots[${i}][${j}]`, s[0]);
      need(typeof s[1] === "string" && (s[2] === "" || isLink(s[2])), `roots[${i}][${j}]`, "its address is none");
    });
  });
  list(r.tasks, "tasks").forEach((t, i) => {
    texts(`tasks[${i}]`, t[0], t[1], t[2]);
    need(t[3] >= 0 && t[3] < 1 && (t[4] === 0 || t[4] === 1), `tasks[${i}]`, "has no hour or no state");
  });
  const known: Record<string, (id: string) => boolean> = {
    l: (id) => limbs.has(id), b: (id) => names.has(id), g: (id) => +id < r.roots.length, u: (id) => +id < r.upgrades.length,
    w: (id) => +id < r.out.length, t: (id) => r.tags.some((t) => t[0] === id),
  };
  list(r.show, "show").forEach((s, i) => {
    texts(`show[${i}]`, s);
    need(known[s[0]]?.(s.slice(2)), `show[${i}]`, "points at nothing");
  });
  return r;
}

/** The part of a signature that may be shown: a public handle. A written-out name stays in the record and off the page. */
export const handleOf = (who: string | undefined): string => {
  const w = (who ?? "").replace(/\*$/, "");
  return /^[A-Za-z0-9][\w./-]*$/.test(w) ? w : "";
};
