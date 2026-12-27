/**
 * moneromempool/past.ts — what this site's recorder has kept: the pool minute by
 * minute, and the difficulty since 2014 (MM-5, XMRIRISH-20261223-37).
 *
 * Pure, like `model.ts`. `Strata.tsx` and `Hashrate.tsx` draw what it decides.
 *
 * WHAT WAS NOT RECORDED STAYS EMPTY. A minute or an hour that is missing is a gap as
 * wide as it was: nothing is drawn across it, and nothing stands in for it.
 *
 * In both feeds a sample's height is the node's COUNT of blocks. The newest block it
 * knew then is the one before, and that is the height this file gives.
 */

import { DASH, fAge, fI, fKB, isCount, isObj, isPos, sameFields } from "./model.ts";
import type { Asked, Tracked } from "./track.ts";

/** `14:03` */
export const fHM = (t: number): string => new Date(t * 1000).toISOString().slice(11, 16);
/** `2018-04-06` */
export const fDay = (t: number): string => new Date(t * 1000).toISOString().slice(0, 10);

/** Whether `every` seconds have passed since `asked`. A clock that was set back does not stop the reads. */
export const readDue = (asked: number, every: number, now: number): boolean => Math.abs(now - asked) >= every;

/* ══ /api/feeds?src=poolrecord&res=1m ═════════════════════════════════════ */

export const POOL_FIELDS: readonly string[] = Object.freeze(["t", "height", "b0", "b1", "b2", "b3", "n0", "n1", "n2", "n3", "r0", "r1", "r2", "r3"]);

/** The pool as it was read once: its bytes and its transactions by fee tier, slow to fastest. */
export interface Minute {
  t: number;
  height: number | null;
  bytes: readonly number[];
  txs: readonly number[];
}

/** Null for an answer that is not live, or that is not the one this page knows. */
export function parsePoolRecord(raw: unknown): readonly Minute[] | null {
  if (!isObj(raw) || raw.status !== "live" || raw.res !== "1m" || !sameFields(raw.fields, POOL_FIELDS) || !Array.isArray(raw.samples)) return null;
  const out: Minute[] = [];
  for (const s of raw.samples) {
    if (!Array.isArray(s) || s.length !== POOL_FIELDS.length || !isPos(s[0]) || !s.slice(2, 10).every(isCount)) continue;
    if (out.length && s[0] <= out[out.length - 1].t) continue;
    out.push({ t: s[0], height: isPos(s[1]) ? s[1] - 1 : null, bytes: s.slice(2, 6), txs: s.slice(6, 10) });
  }
  return out;
}

/* ── the strata ────────────────────────────────────────────────────────── */

export const SPANS = [
  { name: "1 h", s: 3_600 },
  { name: "6 h", s: 21_600 },
] as const;

/** One recorded minute, or a stretch in which none was (`m` is null). */
export interface Stratum {
  from: number;
  to: number;
  m: Minute | null;
}

const MINUTE_S = 60;
/** The recorder does not start on the second: two samples this close have no minute missing between them. */
const NEXT_S = 90;
/** What was recorded reaches a reader a minute or two later. Until then it is not missing, only not here yet. */
const BEHIND_S = 180;

/**
 * The window of `span` seconds that ends at `end`, cut into its minutes and its gaps.
 * A sample stands for its own minute and for no other. The parts can end before the window does, by
 * what is not here yet, and begin after it does, by the seconds at which the record itself begins.
 */
export function strataOf(all: readonly Minute[], end: number, span: number): readonly Stratum[] {
  const out: Stratum[] = [];
  let at = end - span;
  all.forEach((m, i) => {
    const next = i + 1 < all.length ? all[i + 1].t : Infinity;
    const to = Math.min(end, next - m.t <= NEXT_S ? next : m.t + MINUTE_S);
    const from = Math.max(at, m.t);
    if (to <= from) return;
    if (from > at && (i || from - at > NEXT_S - MINUTE_S)) out.push({ from: at, to: from, m: null });
    out.push({ from, to, m });
    at = to;
  });
  if (end - at > BEHIND_S) out.push({ from: at, to: end, m: null });
  return out;
}

/** The right edge: the end of this minute. A reader's clock that is behind must not cut off what was recorded. */
export const strataEnd = (all: readonly Minute[], now: number): number =>
  Math.max(Math.ceil(now / MINUTE_S) * MINUTE_S, all.length ? all[all.length - 1].t + MINUTE_S : 0);

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/** Up to twice the median, or as far as the highest there is to draw. Never 0: an empty pool lies on the ground also where no median is known. */
export const strataTop = (parts: readonly Stratum[], median: number | null, own: number | null): number =>
  Math.max(1, 2 * (median ?? 0), own ?? 0, ...parts.map((p) => (p.m ? sum(p.m.bytes) : 0)));

export interface StratumWords {
  /** `14:03 · block 3,700,121 · 252.3 KB · 12 tx` */
  head: string;
  /** Slow to fastest: `20.1 KB · 2 tx`. */
  tiers: readonly string[];
}
const minutes = (n: number): string => `${fI(n)} minute${n === 1 ? "" : "s"}`;
const gapOf = (p: Stratum): number => Math.max(1, Math.round((p.to - p.from) / MINUTE_S));
export function stratumWords(p: Stratum): StratumWords {
  const { m } = p;
  if (!m) return { head: `${fHM(p.from)}–${fHM(p.to)} · ${minutes(gapOf(p))} not recorded`, tiers: [DASH, DASH, DASH, DASH] };
  return {
    head: `${fHM(m.t)} · block ${m.height === null ? DASH : fI(m.height)} · ${fKB(sum(m.bytes))} KB · ${fI(sum(m.txs))} tx`,
    tiers: m.bytes.map((b, i) => `${fKB(b)} KB · ${fI(m.txs[i])} tx`),
  };
}

/** What is to be said about the record under its heading: that nobody reads it on, and since when. Or else how much of the window is missing. */
export function strataNote(parts: readonly Stratum[], end: number, silent: boolean): string {
  const last = [...parts].reverse().find((p) => p.m);
  if (!last) return "nothing recorded in this time";
  const gone = sum(parts.map((p) => (p.m ? 0 : gapOf(p))));
  const old = [silent ? "the record does not answer" : "", end - last.to > BEHIND_S ? `ends ${fAge(end - last.to)} ago` : ""].filter(Boolean).join(" · ");
  return old || (gone ? `${minutes(gone)} not recorded` : "");
}

/** Each block of the window at its miner's time: the page's own list first, then the recorded rows, which go back further. */
export function blocksWithin(list: readonly { height: number; timestamp: number | null }[], rows: Iterable<{ height: number; timestamp: number | null }>, from: number, to: number): readonly { height: number; t: number }[] {
  const at = new Map<number, number>();
  for (const b of [...rows, ...list]) if (b.timestamp !== null) at.set(b.height, b.timestamp);
  return [...at].flatMap(([height, t]) => (t >= from && t <= to ? [{ height, t }] : [])).sort((a, b) => a.t - b.t);
}

/** Which of the labels that would stand at `xs`, ascending, have room: `gap` px from the last one, and not past `most`. */
export function roomFor(xs: readonly number[], gap: number, most: number): readonly boolean[] {
  let last = -Infinity;
  return xs.map((x) => {
    if (x - last < gap || x > most) return false;
    last = x;
    return true;
  });
}

/* ── shapes ────────────────────────────────────────────────────────────── */

/** Where a picture is drawn, px: from `x0` to `x1`, and from its top line `y0` to its ground `y1`. */
export interface Frame {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** A coordinate, no finer than anybody can see. */
export const px = (n: number): string => String(Math.round(n * 100) / 100);
/** The whole multiples of `every` seconds between two times. */
export const clockTicks = (from: number, to: number, every: number): readonly number[] =>
  Array.from({ length: Math.max(0, Math.floor(to / every) - Math.ceil(from / every) + 1) }, (_, i) => (Math.ceil(from / every) + i) * every);

/** Where a time stands in a window of `span` seconds that ends at `end`: 0 at its left edge, 1 at its right one. */
export const acrossOf = (t: number, end: number, span: number): number => 1 - (end - t) / span;

export interface StrataArt {
  /** A shape for each tier, slow to fastest. Steps and no slopes: a sample is one minute's. */
  tiers: readonly string[];
  /** The upper edge of the four together. */
  edge: string;
  gaps: readonly { x: number; w: number }[];
  /** The scales they are drawn by, for all else that stands among them. */
  x(t: number): number;
  y(bytes: number): number;
}
/**
 * The fastest tier lies on the ground, because it is mined first, and the others on it in their order. The window
 * gives the scale, and not the parts: while the newest minutes are not here yet, their place at the right is empty.
 */
export function strataArt(parts: readonly Stratum[], end: number, span: number, top: number, f: Frame): StrataArt {
  const x = (t: number) => f.x0 + acrossOf(t, end, span) * (f.x1 - f.x0);
  const y = (bytes: number) => f.y1 - (bytes / top) * (f.y1 - f.y0);
  const high = (p: Stratum, i: number) => px(y(upTo(p.m as Minute, i)));
  /** What lies up to the top of tier `i`: 3 is the fastest. 4 is the ground. */
  const upTo = (m: Minute, i: number) => sum(m.bytes.slice(i));
  const runs: Stratum[][] = [];
  parts.forEach((p, i) => {
    if (!p.m) return;
    if (i && parts[i - 1].m) runs[runs.length - 1].push(p);
    else runs.push([p]);
  });
  /** Along the top of tier `i`, there or back. */
  const along = (run: readonly Stratum[], i: number, back: boolean) =>
    (back ? [...run].reverse() : run).map((p) => `V${high(p, i)}H${px(x(back ? p.from : p.to))}`).join("");
  const draw = (i: number, closed: boolean) =>
    runs
      .map((run) => `M${px(x(run[0].from))} ${high(run[0], i)}${along(run, i, false)}${closed ? `${along(run, i + 1, true)}Z` : ""}`)
      .join("");
  return {
    tiers: [0, 1, 2, 3].map((i) => draw(i, true)),
    edge: draw(0, false),
    gaps: parts.flatMap((p) => (p.m ? [] : [{ x: x(p.from), w: x(p.to) - x(p.from) }])),
    x,
    y,
  };
}
/** A level line from `x0` to `x1` that leaves the gaps out: what was not recorded has nothing drawn across it. */
export function pastGaps(gaps: StrataArt["gaps"], x0: number, x1: number, y: number): string {
  let at = x0;
  let d = "";
  for (const g of [...gaps, { x: x1, w: 0 }]) {
    if (g.x > at) d += `M${px(at)} ${px(y)}H${px(g.x)}`;
    at = g.x + g.w;
  }
  return d;
}
/** The minute, or the gap, at a time: past the newest one that one. */
export const stratumAt = (parts: readonly Stratum[], t: number): Stratum | undefined => parts.find((p) => t < p.to) ?? parts[parts.length - 1];
/** It names a part of the window for as long as that is in it. */
export const stratumId = (p: Stratum): string => (p.m ? String(p.m.t) : `-${p.from}`);

/** The way of a transaction through the pool, on the ground of the strata: from first seen to its end, or to now. */
export interface Stay {
  x0: number;
  x1: number;
  /** Where it begins, and where it ends, is known and in the picture. There the line has a mark. */
  from: boolean;
  to: boolean;
  words: string;
  /** Where the words begin, px. Null where they have no room. */
  left: number | null;
}
/** Until when it was there, and what is known of that time. Null while it is pending. */
export type Until = { t: number; how: "mined" | "left" | "last list" } | null;
/**
 * `got`: what the node said last of it. `mined`: the time of its block. `list`: when the newest list of the pool came, if
 * that is too long ago to speak of now. Undefined where nobody here can say until when it was there.
 */
export function untilOf(t: Tracked, got: Asked["got"], mined: number | null, list: number | null): Until | undefined {
  if (t.height !== null) return mined === null ? undefined : { t: mined, how: "mined" };
  if (t.left !== null) return { t: t.left, how: "left" };
  if (t.here) return list === null ? null : { t: list, how: "last list" };
  return got && typeof got === "object" ? null : undefined;
}
/** A character of the 12 px mono face, and the least that a line is long before it has words, px. */
const [CH, WORTH] = [7.2, 150];
/**
 * `n`: its number in the lane. The window of `span` seconds ends at `end` and is `w` px wide. `clear`: so much of it is
 * taken at the left, where the words would stand. Null where nothing of it is in the window, or nobody knows since when.
 */
export function stayOf(n: number, seen: { at: number | null; longer: boolean }, until: Until, end: number, span: number, w: number, clear = 0): Stay | null {
  if (seen.at === null) return null;
  const x = (t: number) => acrossOf(t, end, span) * w;
  const a = x(seen.at);
  // a miner's clock can be behind the one that saw it. What is there now ends beside the dot that is now
  const b = Math.max(a, until ? x(until.t) : w - 10);
  if (b < 0) return null;
  const [x0, x1] = [Math.min(w, Math.max(0, a)), Math.min(w, b)];
  const words = `tracked ${n} · seen → ${until?.how ?? "now"}`;
  const wide = words.length * CH + 8;
  const most = w - 5 - wide;
  const left = x1 - x0 > WORTH && clear <= most ? Math.min(most, Math.max(clear, (x0 + x1 - wide) / 2)) : null;
  return { x0, x1, from: a >= 0 && !seen.longer, to: until !== null && until.how !== "last list", words, left };
}
/** The same for a reader who does not see it: `Tracked 2: first seen 14:03, mined 14:21` */
export const stayWords = (n: number, seen: { at: number; longer: boolean }, until: Until): string =>
  `Tracked ${n}: first seen ${fHM(seen.at)}${seen.longer ? " or before" : ""}, ${until ? `${until.how === "last list" ? "in the last list" : until.how} ${fHM(until.t)}` : "pending now"}`;

/* ══ /api/feeds?src=chainrecord ═══════════════════════════════════════════ */

export const HOUR_FIELDS: readonly string[] = Object.freeze(["t", "height", "difficulty", "dt", "nb", "sd"]);
export const DAY_FIELDS: readonly string[] = Object.freeze(["t", "height", "difficulty"]);
export const SEED_FIELDS: readonly string[] = Object.freeze(["height", "timestamp", "difficulty"]);

/** The network's difficulty at one time, and the hashrate it stands for. */
export interface Reading {
  t: number;
  height: number;
  difficulty: number;
  /** Hashes a second, by the difficulty. */
  rate: number;
}
/** `measured`: what the blocks of that hour add up to, hashes a second, or null. */
export type Hour = Reading & { measured: number | null };
export interface ChainPast {
  hours: readonly Hour[];
  /** The headers since 2014, then a sample a day. */
  years: readonly Reading[];
  /** Every header of the seed is there. */
  complete: boolean;
}

/** From this height on a block was meant to take two minutes, before it one. */
export const TWO_MINUTES_FROM = 1_009_827;
export const targetAt = (height: number): number => (height < TWO_MINUTES_FROM ? 60 : 120);
const reading = (t: number, height: number, difficulty: number): Reading => ({ t, height, difficulty, rate: difficulty / targetAt(height) });

const rowsOf = (v: unknown, want: readonly string[], key: "samples" | "points"): number[][] | null => {
  if (!isObj(v) || !sameFields(v.fields, want)) return null;
  const rows = v[key];
  return Array.isArray(rows) ? rows.filter((r): r is number[] => Array.isArray(r) && r.length === want.length && r.slice(0, 3).every(isPos)) : null;
};
const byTime = (a: Reading, b: Reading): number => a.t - b.t;

/** Null for an answer that is not live, or that is not the one this page knows. */
export function parseChainRecord(raw: unknown): ChainPast | null {
  if (!isObj(raw) || raw.status !== "live") return null;
  const hourly = rowsOf(raw.hourly, HOUR_FIELDS, "samples");
  const daily = rowsOf(raw.daily, DAY_FIELDS, "samples");
  // the first block has neither a time nor a difficulty of its own, and is left out
  const seed = rowsOf(raw.seed, SEED_FIELDS, "points");
  if (!hourly || !daily || !seed) return null;
  const headers = seed.map(([height, t, difficulty]) => reading(t, height, difficulty)).sort(byTime);
  const from = headers.length ? headers[headers.length - 1].t : 0;
  return {
    hours: hourly
      .map(([t, count, difficulty, dt, , sd]) => ({ ...reading(t, count - 1, difficulty), measured: isPos(dt) && isCount(sd) ? sd / dt : null }))
      .sort(byTime),
    years: [...headers, ...daily.map(([t, count, difficulty]) => reading(t, count - 1, difficulty)).filter((d) => d.t > from).sort(byTime)],
    complete: isObj(raw.seed) && raw.seed.complete === true,
  };
}

/* ── the hashrate ──────────────────────────────────────────────────────── */

/** The two changes of the proof of work. A hash of one is not a hash of the next, so nothing compares across them. */
export const FORKS = [
  { name: "ASICs out", height: 1_546_000, t: Date.UTC(2018, 3, 6) / 1000 },
  { name: "RandomX", height: 1_978_433, t: Date.UTC(2019, 10, 30) / 1000 },
] as const;

/** Where the scale of the years starts: one megahash a second. */
const LEAST = 1e6;
/** The years, up to the page's own newest reading. */
export function yearsOf(past: ChainPast, own: Reading | null): readonly Reading[] {
  const all = own ? [...past.years.filter((r) => r.t < own.t), own] : past.years;
  return all.filter((r) => r.rate >= LEAST);
}
export const ownReading = (t: number | null, height: number | null, difficulty: number): Reading | null =>
  t === null || height === null || !(difficulty > 0) ? null : reading(t, height, difficulty);

/** 0 at one megahash a second, 1 at `top`, which is a power of ten: ten gigahashes, or the next one that holds them all. */
export const yearsTop = (all: readonly Reading[]): number => 10 ** Math.max(10, Math.ceil(Math.log10(Math.max(1, ...all.map((r) => r.rate)))));
export const onLog = (rate: number, top: number): number => Math.max(0, Math.log10(rate / LEAST) / Math.log10(top / LEAST));

const HOURS_S = 48 * 3_600;
export const hoursEnd = (now: number): number => Math.ceil(now / 3_600) * 3_600;
/** The hours of the last two days. */
export const lastHours = (past: ChainPast, end: number): readonly Hour[] => past.hours.filter((h) => h.t > end - HOURS_S && h.t <= end);
export const hourAt = (t: number, end: number): number => 1 - (end - t) / HOURS_S;
/** Two samples further apart than this have an hour missing between them, and no line goes across it. */
export const HOUR_GAP_S = 5_400;

/** `7.06 GH/s`, `41.5 MH/s` */
export const fHash = (rate: number): string => (rate >= 1e9 ? `${(rate / 1e9).toFixed(2)} GH/s` : `${(rate / 1e6).toFixed(1)} MH/s`);
/** `847.20 G`, as the inspector gives it. */
export const fDifficulty = (d: number): string => (d >= 1e9 ? `${(d / 1e9).toFixed(2)} G` : `${(d / 1e6).toFixed(2)} M`);

/** `2018-04-02 · block 1,545,000 · 1.04 GH/s by difficulty · difficulty 124.90 G` */
export const yearWords = (r: Reading): string => `${fDay(r.t)} · block ${fI(r.height)} · ${fHash(r.rate)} by difficulty · difficulty ${fDifficulty(r.difficulty)}`;
/** `2026-12-23 14:00 UTC · 7.06 GH/s by difficulty · 7.27 GH/s measured · difficulty 847.20 G` */
export const hourWords = (h: Hour): string =>
  `${fDay(h.t)} ${fHM(h.t)} UTC · ${fHash(h.rate)} by difficulty · ${h.measured === null ? `${DASH} measured` : `${fHash(h.measured)} measured`} · difficulty ${fDifficulty(h.difficulty)}`;

/** Which of `all` is nearest to `t`. */
export const nearest = <T extends { t: number }>(all: readonly T[], t: number): T | undefined =>
  all.reduce<T | undefined>((a, b) => (a && Math.abs(a.t - t) <= Math.abs(b.t - t) ? a : b), undefined);

export interface YearsArt {
  /** It stops at each change of the proof of work and starts anew behind it. */
  line: string;
  /** Those of the changes that are later than the first reading. */
  forks: readonly (typeof FORKS)[number][];
  x(t: number): number;
  y(rate: number): number;
}
export function yearsArt(all: readonly Reading[], top: number, f: Frame): YearsArt {
  const to = all[all.length - 1].t;
  // one alone is the newest, and stands at the right end
  const from = Math.min(all[0].t, to - 1);
  const x = (t: number) => f.x0 + ((t - from) / (to - from)) * (f.x1 - f.x0);
  const y = (rate: number) => f.y1 - onLog(rate, top) * (f.y1 - f.y0);
  const over = (a: Reading, b: Reading) => FORKS.some((k) => a.height < k.height && b.height >= k.height);
  return { line: all.map((r, i) => `${i && !over(all[i - 1], r) ? "L" : "M"}${px(x(r.t))} ${px(y(r.rate))}`).join(""), forks: FORKS.filter((k) => k.t > from), x, y };
}

export interface HoursArt {
  line: string;
  /** From what the difficulty says to what that hour measured. */
  hairs: string;
  /** The top of the scale, which starts at 0. */
  top: number;
  x(t: number): number;
  y(rate: number): number;
}
export function hoursArt(all: readonly Hour[], end: number, f: Frame): HoursArt {
  const top = Math.max(...all.flatMap((h) => [h.rate, h.measured ?? 0]));
  const x = (t: number) => f.x0 + hourAt(t, end) * (f.x1 - f.x0);
  const y = (rate: number) => f.y1 - (rate / top) * (f.y1 - f.y0);
  return {
    line: all.map((h, i) => `${i && h.t - all[i - 1].t <= HOUR_GAP_S ? "L" : "M"}${px(x(h.t))} ${px(y(h.rate))}`).join(""),
    hairs: all.map((h) => (h.measured === null ? "" : `M${px(x(h.t))} ${px(y(h.rate))}V${px(y(h.measured))}`)).join(""),
    top,
    x,
    y,
  };
}
/** Two to five marks on a scale from 0 to `top`: whole steps of 1, 2 or 5. */
export function marksOf(top: number): readonly number[] {
  const ten = 10 ** Math.floor(Math.log10(top));
  const step = [0.2, 0.5, 1, 2].map((k) => k * ten).find((k) => top / k < 6) ?? ten;
  return Array.from({ length: Math.floor(top / step) }, (_, i) => (i + 1) * step);
}
