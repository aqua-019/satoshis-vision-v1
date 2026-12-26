/**
 * The day on the dial: the newest 720 blocks of the site's own record, and in front of them what its
 * block list has already. Everything on the page that counts blocks counts these, so a new block moves
 * all of it at once. Pure: nothing here asks for anything, and nothing draws.
 */
import type { Block } from "@/data/types";

export const DAY_BLOCKS = 720;

export interface Blk {
  h: number;
  /** Unix seconds, as the miner wrote it into the block. */
  t: number;
  /** Bytes, weighed as the node weighs them for the reward. */
  size: number;
  tx: number;
  /** XMR */
  reward: number;
  difficulty: number;
  hash: string | null;
  /** Seconds since the block before it, below zero when the miners' clocks disagree. Null when that one is not here. */
  wait: number | null;
}
export type Row = Omit<Blk, "wait">;

/** The columns `want` of a feed, in that order. Null when the feed is not live, or one of them is missing. */
export function columns(raw: unknown, want: readonly string[], key: "rows" | "samples" | "points" = "rows"): unknown[][] | null {
  const f = raw as { status?: unknown; fields?: unknown; [k: string]: unknown } | null;
  if (!f || typeof f !== "object" || !Array.isArray(f.fields) || !Array.isArray(f[key])) return null;
  const at = want.map((w) => (f.fields as unknown[]).indexOf(w));
  if (at.includes(-1)) return null;
  return (f[key] as unknown[]).flatMap((r) => (Array.isArray(r) ? [at.map((i) => r[i])] : []));
}
export const live = (raw: unknown): boolean => (raw as { status?: unknown } | null)?.status === "live";
const count = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;

/** `/api/feeds?src=blockrecord`. A row that is not whole is left out alone. */
export function parseRecord(raw: unknown): Row[] | null {
  const rows = live(raw) ? columns(raw, ["height", "timestamp", "weight", "txs", "reward", "difficulty"]) : null;
  if (!rows?.length) return null;
  return rows.filter((r): r is number[] => r.every(count) && !!r[0] && !!r[1]).map(([h, t, size, tx, reward, difficulty]) => ({ h, t, size, tx, reward: reward / 1e12, difficulty, hash: null }));
}

/** The record can have a block some seconds before the list has it. So far ahead it waits for the list. */
const AHEAD = 2;
/**
 * Each answer of the recorder has as many blocks as the one before, so with a new one it lets go of the
 * oldest. While the page still waits for the list, it needs that one: `low` is the lowest height of the new
 * answer, and these stay from the old one. One more than wait, for the time that the oldest took.
 */
export const stays = (low: number) => (h: number): boolean => h < low && h >= low - AHEAD - 1;
/** The rows of a new answer, and in front of them what stays of the one before. */
export function joined<T extends { h: number }>(old: readonly T[] | null, next: readonly T[]): T[] {
  const keep = stays(Math.min(...next.map((r) => r.h)));
  return [...(old ?? []).filter((r) => keep(r.h)), ...next];
}

/**
 * `listed`: the list is alive. Then the page goes by it, and a block that only the record has waits, so
 * that the dial, the marks, the list and the counts move together and once. `shown` is the newest block on
 * the page: one that stands already is not taken away again, and before there is any, none waits.
 */
export function dayOf(record: readonly Row[] | null, list: readonly Block[], listed: boolean, shown = 0): Blk[] {
  const by = new Map((record ?? []).map((r) => [r.h, r]));
  const top = list[0]?.height ?? 0, ahead = Math.max(0, ...by.keys()) - top;
  if (listed && shown && top && ahead <= AHEAD) for (let h = Math.max(top, shown) + 1; h <= top + ahead; h++) by.delete(h);
  for (const b of list) {
    const t = b.timestamp ?? by.get(b.height)?.t;
    if (t) by.set(b.height, { h: b.height, t, size: Math.round(b.sizeKB * 1000), tx: b.txs, reward: b.reward, difficulty: b.difficulty, hash: b.hash });
  }
  const all = [...by.values()].sort((a, b) => a.h - b.h);
  return all.map((b, i) => ({ ...b, wait: i && all[i - 1].h === b.h - 1 ? b.t - all[i - 1].t : null })).slice(-DAY_BLOCKS);
}

/** The same blocks with the same values: then nothing on the page has to move. */
export const sameDay = (a: readonly Blk[], b: readonly Blk[]): boolean =>
  a.length === b.length && a.every((x, i) => (Object.keys(x) as (keyof Blk)[]).every((k) => x[k] === b[i][k]));

export interface Facts {
  first: Blk;
  last: Blk;
  tx: number;
  /** The one with the most payments, and the earliest of them. Null when no block has any. */
  busiest: Blk | null;
  /** The one that took longest to come. */
  longest: Blk | null;
  /** Every wait that is known, in seconds, shortest first. */
  waits: readonly number[];
  mean: number | null;
  middle: number | null;
  /** Heights between the first and the last that are not here. */
  missing: number;
  /** Hours from the first to the last. */
  hours: number;
  /** Much of the day is not here. With all its blocks it is whole, however fast they came. */
  short: boolean;
}
export function read(day: readonly Blk[]): Facts | null {
  if (!day.length) return null;
  const first = day[0], last = day[day.length - 1];
  const most = <T extends Blk>(all: readonly T[], of: (b: T) => number): T | null => all.reduce<T | null>((a, b) => (of(b) > (a ? of(a) : 0) ? b : a), null);
  const waits = day.flatMap((b) => (b.wait === null ? [] : [b.wait])).sort((a, b) => a - b), hours = (last.t - first.t) / 3600;
  return {
    first, last, waits, hours,
    tx: day.reduce((s, b) => s + b.tx, 0),
    busiest: most(day, (b) => b.tx),
    longest: most(day, (b) => b.wait ?? 0),
    mean: waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : null,
    middle: waits.length ? waits[waits.length >> 1] : null,
    missing: last.h - first.h + 1 - day.length,
    short: hours < 20 && day.length < DAY_BLOCKS,
  };
}

/* ── what else the recorder keeps ─────────────────────────────────────── */

/** `/api/feeds?src=blockfees`: how many payments of each block paid which of the four fee levels. */
export interface FeeRow { h: number; tx: number; bytes: number; n: readonly number[]; floor: readonly number[] }
export function parseFees(raw: unknown): FeeRow[] | null {
  const rows = live(raw) ? columns(raw, ["height", "txs", "bytes", "n0", "n1", "n2", "n3", "r0", "r1", "r2", "r3"]) : null;
  if (!rows?.length) return null;
  return rows.filter((r): r is number[] => r.every(count) && !!r[0]).map((r) => ({ h: r[0], tx: r[1], bytes: r[2], n: r.slice(3, 7), floor: r.slice(7) })).sort((a, b) => a.h - b.h);
}

/** `/api/feeds?src=chainrecord`: the difficulty since 2014, a point for every 15,000 blocks and then one a day. */
export type Point = readonly [t: number, difficulty: number];
export function parsePast(raw: unknown): Point[] | null {
  if (!live(raw)) return null;
  const f = raw as { seed?: unknown; daily?: unknown };
  const seed = columns(f.seed, ["timestamp", "difficulty"], "points"), daily = columns(f.daily, ["t", "difficulty"], "samples");
  const all = [...(seed ?? []), ...(daily ?? [])].filter((r): r is [number, number] => r.every(count) && !!r[0] && !!r[1]).sort((a, b) => a[0] - b[0]);
  return all.length > 1 ? all : null;
}
