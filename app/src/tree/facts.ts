/* What the record says, put in the order the tree grows in. The worker, the static page and the words read it from here.
   Plain data only: it crosses from the worker to the page as it is. Where things stand in space is ./geometry.ts's.

   Nothing here is typed in for one day of one record. The last recorded moment, the season, the months, the year whose
   pace the model keeps and the end of the room ahead all follow from `readAt` and `since`. */

import { isMerge, type Event, type Repo, type Sapling, type TreeRecord } from "./record.ts";
import { clamp, dateText, dayOf, dateOf, monthOf, monthStart, parseTime, YEAR, yearOf, yearOfMonth, yearStart } from "./time.ts";

/** Units a year: the trunk, the limbs, and the boughs of release lines that left only tags. */
export const K = 46, KL = 52, KB = 30;
/** Units a day for a twig, the longest one, the step along a path, and the days of room drawn ahead. */
export const TW = 0.9, TWMAX = 110, DS = 2, AHEAD = 1170;
/** A limb is as thick as its commits, measured against the trunk's on 14 Dec 2026. A scale, so it stays. */
const TRUNK_COMMITS = 14175;

/** `branch` is the branch's name in the trunk's repository, for a line that has one. */
export interface Series { k: string; branch?: string; tags: [string, number][]; rel?: TreeRecord["rel"][string]; first: number; last: number; alive: boolean; n: number; limb: string }
export interface Limb {
  id: string; name: string; born: number; rate: number; stop: number; w: number;
  /** the height it leaves the trunk at, the step between its grains, and its fewest fibres */
  g0: number; step: number; lead: number;
  /** the length asked of its path, and the points that takes */
  len: number; points: number;
  trunk?: true; sapling?: number; release?: Series;
}
export interface Item {
  id: number; r: string; k: "pr" | "issue" | "gist" | "mr"; n: number | string; t?: string; w?: string;
  /** opened, ended, how it ended, its length */
  tO: number; tE: number | null; st: "merged" | "closed" | null; L: number;
  ot: string; en?: string; o?: number | null; h?: string; url?: string; b?: string;
  days?: number[]; acks?: string[]; ev?: Event[];
  /** from git, or followed by name in the checks. `listed`: one of the merges that the git history counts */
  git?: true; named?: true; listed?: true; hot?: true; draft?: true;
}
export interface Commit { id: number; r: string; n: number | null; t: string; w: string; h: string; at: number; tt: number }
export interface TagMark { id: number; t: string; tt: number; r?: string; k?: string }
export interface Upgrade { id: number; name: string; sub: string; tt: number }
export interface Statement { id: number; name: string; sub: string; url: string; tt: number }
export interface Talk { id: number; ch: string; ci: number; d: number; n: number; nk: number; hrs: number[]; pk: number }
export interface Root { id: number; g: number; name: string; sub: string; url: string }
export interface RootGroup { id: number; name: string; sub: string; kids: number[] }
export type DayRow =
  | { ty: "open" | "merged" | "closed"; it: number }
  | { ty: "commit" | "comment"; it: number; n: number; tx: string }
  | { ty: "commit"; direct: number }
  | { ty: "tag"; tag: number }
  | { ty: "out"; out: number };
export interface DayFacts { mg: number; dc: number; op: number; msg: number; list: DayRow[]; talk: number[] }
/** The merges before the season, one after the other. Texts are joined, because five thousand of them cross at once.
    In `n` a pull request is "#1234", and a merge without one is the hash of its commit. */
export interface Merges { limb: Uint8Array; tm: Float64Array; dur: Float64Array; nc: Uint16Array; n: string; t: string; w: string }

export interface Facts {
  readAt: string; now: number; sea0: number; seaDays: number; fut: number;
  nowYear: number; paceYear: number; months: number;
  until: Record<string, number>;
  repos: Record<string, Repo | Sapling>;
  limbs: Limb[];
  /** the season as the geometry walks it: a twig, or a commit straight to the main line */
  season: ({ it: number } | { direct: number })[];
  items: Item[]; directs: Commit[]; tags: TagMark[]; upgrades: Upgrade[]; out: Statement[]; talk: Talk[]; roots: Root[]; groups: RootGroup[];
  hoops: { y: number; t: number }[];
  days: DayFacts[];
  /** all commits and merges of each month, and each repository's own */
  mC: number[]; mM: number[]; by: Record<string, Record<number, [number, number]>>;
  /** the commits of each repository, and all merges, by the end of each recorded day */
  commits: Record<string, Uint32Array>; merges: Uint32Array;
  /** commits of each limb by year, and the trunk's authors and merges by year */
  years: Record<string, Record<number, number>>; authors: Record<string, number>; trunkMerges: Record<number, number>;
  /** merges listed one by one, by year and by limb */
  listed: Record<number, number>; mergesOf: Record<string, number>;
  story: Record<string, string>; notes: Record<string, string>; tagNotes: Record<string, string>;
  meet: TreeRecord["meet"]; tasks: TreeRecord["tasks"]; show: string[];
}

/** The rings of chat round the trunk, inside out. A channel that is not named here joins outside. */
export const CHANNELS = ["monero-research-lab", "monero-research-lounge", "monero-dev", "no-wallet-left-behind", "monero-community", "monero", "monero-site", "monero-gui", "monero-pow"];

export const pathPoints = (len: number): number => Math.ceil(len / DS) + 2;
/** How far along its path a limb has grown on day T. */
export const grown = (L: Limb, T: number): number => clamp(((T - L.born) * L.rate) / YEAR, 0, (L.points - 1) * DS - DS);
export const trunkHeight = (T: number): number => (K * T) / YEAR;
export const isRepo = (x: Repo | Sapling): boolean => !("from" in x);
export const itemKey = (it: { r: string; n: number | string }): string => `${it.r}:${it.n}`;

const PRI = { out: 0, tag: 1, merged: 2, open: 3, closed: 4, commit: 5, comment: 6 };

export function factsOf(r: TreeRecord): { facts: Facts; merges: Merges } {
  const now = parseTime(r.readAt), sea0 = parseTime(r.since), nowYear = yearOf(now), today = dateOf(now);
  const fut = yearStart(nowYear + 4), nextMonth = dayOf(nowYear, today.getUTCMonth() + 2, 1);
  const paceYear = yearOf(now - 90), months = monthOf(fut - 1) + 1, seaDays = nextMonth - sea0;
  /** What the last day still brought after the check that gave `readAt` stands with that check: it is recorded, not modelled. */
  const seen = (t: number): number => (t > now && Math.floor(t) === Math.floor(now) ? now : t);

  /* The limbs, in the order they are drawn: trunk, repositories, release boughs, saplings. */
  const limbs: Limb[] = [], byId: Record<string, Limb> = {};
  const limb = (L: Omit<Limb, "points" | "step" | "stop"> & { step?: number; stop?: number }): void => {
    limbs.push((byId[L.id] = { step: 2.6, stop: 1e9, ...L, points: pathPoints(L.len) }));
  };
  const [trunk, ...others] = r.repos;
  limb({ id: trunk.id, name: trunk.name, born: 0, rate: K, w: 0.58, g0: 0, step: 3, lead: 6, len: trunkHeight(fut) + 6, trunk: true });
  for (const o of others) {
    const h = r.hist[o.id];
    limb({
      id: o.id, name: o.name, born: h.first, rate: KL, w: Math.max(0.09, 0.58 * Math.pow(h.n / TRUNK_COMMITS, 0.4)),
      g0: trunkHeight(h.first), lead: 6, len: (KL * (fut - h.first)) / YEAR + 6,
    });
  }
  const series: Series[] = [], line = (k: string): Series => {
    let S = series.find((s) => s.k === k);
    if (!S) series.push((S = { k, tags: [], first: 0, last: 0, alive: false, n: 0, limb: `rel:${k}` }));
    return S;
  };
  for (const t of r.tags) {
    const m = /^v0\.\d+/.exec(t[0]);
    if (m) line(m[0]).tags.push(t);
  }
  for (const k in r.rel) Object.assign(line(/^v0\.\d+/.exec(k)![0]), { rel: r.rel[k], branch: `release-${k}` });
  for (const S of series) {
    const days = S.tags.map((t) => t[1]);
    S.first = Math.min(...days, ...(S.rel ? [S.rel.fork] : []));
    S.last = Math.max(...days, ...(S.rel ? [S.rel.last] : []));
    S.alive = S.last > now - 150;
    S.n = S.rel ? S.rel.n : 0;
    const rate = S.rel ? KL : KB, born = S.first - (S.rel ? 0 : 4);
    limb({
      id: S.limb, name: `release-${S.k}`, born, rate, stop: S.alive ? 1e9 : S.last + 20,
      w: S.rel ? Math.max(0.12, 0.58 * Math.pow(S.rel.n / TRUNK_COMMITS, 0.4)) : 0.07,
      g0: trunkHeight(born), lead: S.rel ? 2 : 3 + Math.min(9, S.tags.length),
      len: (rate * ((S.alive ? fut : S.last + 30) - born)) / YEAR + 8, release: S,
    });
  }
  for (const s of r.saplings) limb({ id: s.id, name: s.name, born: s.from, rate: KL, w: 0.05, g0: 0, lead: 4, len: (KL * (fut - s.from)) / YEAR + 8, sapling: s.root });

  /* The roots. */
  const roots: Root[] = [];
  const groups = r.roots.map(([name, sub, kids], g): RootGroup => ({
    id: g, name, sub, kids: kids.map((k) => roots.push({ id: roots.length, g, name: k[0], sub: k[1], url: k[2] }) - 1),
  }));

  /* Merges before the season. */
  const from = limbs.flatMap((L, i) => (r.mgx[L.id] ?? []).map((x, j) => ({ i, x, v: r.mg[L.id].slice(j * 3, j * 3 + 3) })));
  const merges: Merges = {
    limb: Uint8Array.from(from, (m) => m.i), tm: Float64Array.from(from, (m) => m.v[0]), dur: Float64Array.from(from, (m) => m.v[1]),
    nc: Uint16Array.from(from, (m) => m.v[2]), n: from.map((m) => (typeof m.x[0] === "number" ? `#${m.x[0]}` : m.x[0])).join("\n"), t: from.map((m) => m.x[1]).join("\n"), w: from.map((m) => m.x[2]).join("\n"),
  };

  /* The season: twigs from git, commits straight to the main line, then what the checks follow by name. */
  const items: Item[] = [], directs: Commit[] = [], season: Facts["season"] = [], named = new Set(r.named.map(itemKey));
  const twig = (it: Omit<Item, "id">): void => {
    season.push({ it: items.push({ ...it, id: items.length }) - 1 });
  };
  for (const id in r.season) {
    for (const x of r.season[id]) {
      if (!isMerge(x)) {
        season.push({ direct: directs.push({ id: directs.length, r: id, n: x[0], t: x[2], w: x[3], h: x[4], at: x[1], tt: seen(x[1]) }) - 1 });
      } else if (!named.has(`${id}:${x[0]}`)) {
        const tm = x[1], days = x[5], tO = clamp(days.length ? days[0] : tm - 3, byId[id].born + 1, tm - 0.6);
        const branch = /^Merge pull request #\d+ from \S+?\/(.+)$/.exec(x[2]);
        twig({
          r: id, k: "pr", n: x[0], t: branch ? `Branch ${branch[1]}` : x[2], w: x[3], tO, tE: seen(tm), st: "merged", L: clamp((tm - tO) * TW, 3, TWMAX),
          days, acks: x[6], h: x[7], ot: `First commit dated ${dateText(tO)}`, en: `Merged ${dateText(tm)}`, git: true, listed: true,
        });
      }
    }
  }
  for (const { e, draft, hot, len = 0, ...d } of r.named) {
    const tE = e ? seen(e[0] + 0.5) : null, end = tE ?? now;
    const L = d.o === null ? Math.min(TWMAX, len * 1.9) : clamp((end - (d.o + 0.3)) * TW, 4, TWMAX) + (hot ? 4 : 0);
    const inGit = r.season[d.r]?.some((x) => isMerge(x) && x[0] === d.n);
    twig({ ...d, tE, st: e ? e[1] : null, tO: d.o === null ? end - L / TW : d.o + 0.3, L, named: true, ...(inGit && { listed: true }), ...(draft && { draft: true }), ...(hot && { hot: true }) });
  }

  /* Rings, hoops, statements and talk. */
  const tags: TagMark[] = [];
  for (const S of series) for (const t of S.tags) tags.push({ id: tags.length, t: t[0], tt: seen(t[1]), k: S.k });
  for (const id in r.otags) for (const t of r.otags[id]) if (t[1] >= byId[id].born) tags.push({ id: tags.length, t: t[0], tt: seen(t[1]), r: id });
  const hoops: Facts["hoops"] = [];
  for (let y = 2015; y <= nowYear + 4; y++) hoops.push({ y, t: yearStart(y) });
  const upgrades = r.upgrades.map((u, id): Upgrade => ({ id, tt: u[0], name: u[1], sub: u[2] }));
  const out = r.out.map((o, id): Statement => ({ id, tt: seen(o[0]), name: o[1], sub: o[2], url: o[3] }));
  const talk: Talk[] = [], messages: Record<number, number> = {};
  [...CHANNELS, ...Object.keys(r.logs).filter((c) => !CHANNELS.includes(c))].forEach((ch, ci) => {
    for (const [k, [n, nk, hrs]] of Object.entries(r.logs[ch] ?? {})) {
      const d = +k;
      talk.push({ id: talk.length, ch, ci, d, n, nk, hrs, pk: hrs.indexOf(Math.max(...hrs)) });
      messages[d] = (messages[d] ?? 0) + n;
    }
  });

  /* Sums. */
  const mC = new Array<number>(months).fill(0), mM = [...mC], by: Facts["by"] = {}, years: Facts["years"] = {}, trunkMerges: Record<number, number> = {};
  const add = <K extends PropertyKey>(o: Record<K, number>, k: K, n: number): void => {
    o[k] = (o[k] ?? 0) + n;
  };
  for (const L of limbs) {
    const y: Record<number, number> = (years[L.id] = {}), h = r.hist[L.id];
    if (L.release?.rel) Object.assign(y, L.release.rel.by);
    if (!h) continue;
    by[L.id] = {};
    for (const [m, c, g] of h.m) {
      mC[m] += c + g;
      mM[m] += g;
      by[L.id][m] = [c + g, g];
      add(y, yearOfMonth(m), c + g);
      if (L.trunk) add(trunkMerges, yearOfMonth(m), g);
    }
  }
  const listed: Record<number, number> = {}, mergesOf: Record<string, number> = {};

  /* The sums by the end of each recorded day. A merge is listed with its day, and so is a commit of the season. The commits before it
     are known by month, and within one they are spread evenly. */
  const last = Math.floor(now), eachDay = (): Float64Array => new Float64Array(last + 1), commits: Facts["commits"] = {};
  const count = (on: Float64Array, t: number): number => on[Math.min(Math.floor(t), last)]++;
  const sums = (on: Float64Array): Uint32Array => {
    let n = 0;
    return Uint32Array.from(on, (x) => Math.round((n += x)));
  };
  const mergedOn = eachDay(), merged = (limb: string, t: number): void => {
    count(mergedOn, t);
    add(listed, yearOf(t), 1);
    add(mergesOf, limb, 1);
  };
  for (const m of from) merged(limbs[m.i].id, m.v[0]);
  for (const it of items) if (it.listed) merged(it.r, it.tE!);
  for (const id in by) {
    const { first, m } = r.hist[id], on = eachDay();
    for (const [i, c, g] of m) {
      const start = Math.max(monthStart(i), Math.floor(first)), end = monthStart(i + 1);
      if (end <= sea0) on.fill((c + g) / (end - start), start, end);
    }
    for (const x of r.season[id]) for (const t of isMerge(x) ? [...x[5], x[1]] : [x[1]]) if (t >= sea0) count(on, t);
    commits[id] = sums(on);
  }

  /* The season day by day. */
  const days = Array.from({ length: seaDays }, (_, i): DayFacts => ({ mg: 0, dc: 0, op: 0, msg: messages[sea0 + i] ?? 0, list: [], talk: [] }));
  const on = (t: number): DayFacts | undefined => days[Math.floor(t) - sea0];
  for (const it of items) {
    let d = it.named && it.o != null ? on(it.o) : undefined;
    if (d) {
      d.op++;
      d.list.push({ ty: "open", it: it.id });
    }
    if (it.st && (d = on(it.tE!))) {
      if (it.st === "merged") d.mg++;
      d.list.push({ ty: it.st, it: it.id });
    }
    for (const e of it.ev ?? []) on(e[0])?.list.push({ ty: e[1] === "c" ? "commit" : "comment", it: it.id, n: e[2], tx: e[3] });
  }
  for (const o of directs) {
    const d = on(o.tt);
    if (!d) continue;
    d.dc++;
    d.list.push({ ty: "commit", direct: o.id });
  }
  for (const t of tags) on(t.tt)?.list.push({ ty: "tag", tag: t.id });
  for (const o of out) on(o.tt)?.list.push({ ty: "out", out: o.id });
  for (const k of talk) on(k.d)?.talk.push(k.id);
  const rank = (x: DayRow): number => ("it" in x && items[x.it].named ? 0 : 10) + PRI[x.ty];
  for (const d of days) {
    d.list.sort((a, b) => rank(a) - rank(b));
    d.talk.sort((a, b) => talk[b].n - talk[a].n);
  }

  return {
    merges,
    facts: {
      readAt: r.readAt, now, sea0, seaDays, fut, nowYear, paceYear, months,
      until: Object.fromEntries(Object.entries(r.until).map(([k, v]) => [k, parseTime(v)])),
      repos: Object.fromEntries([...r.repos, ...r.saplings].map((x) => [x.id, x])),
      limbs, season, items, directs, tags, upgrades, out, talk, roots, groups, hoops, days,
      mC, mM, by, commits, merges: sums(mergedOn), years, authors: r.hist[trunk.id].au, trunkMerges, listed, mergesOf,
      story: r.story, notes: r.notes, tagNotes: r.tagNotes, meet: r.meet, tasks: r.tasks, show: r.show,
    },
  };
}
