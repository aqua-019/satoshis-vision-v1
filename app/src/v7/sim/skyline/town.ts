/**
 * The sums of Skyline, without React and without a page: who found the last 240 blocks, the house of each
 * pool, and what the card says of them, whatever their number is.
 * Ported from docs/v7-mockups/pages/src/sims/85-skyline.js.
 */
import type { V3 } from "@/stage/types";

/**
 * A block: its height, the pool that found it, and how that is known. Proven: by the key that the pool gives
 * out, or by P2Pool's side chain. Claimed: the pool lists it as its own. Of the others no pool is named, as on
 * the Network page: nobody claims it, more than one pool does, or it only has the form that P2Pool builds.
 */
export type Block = readonly [height: number, pool: string | null, how: "proven" | "claimed" | "nobody" | "disputed" | "form"];

/** The one pool that has no owner. */
const SHARED = "P2Pool";

/* ── the feed ── */

const FIELDS = "height,pool,evidence,wallet,outputs,tags,nonce,mm,rv", CLAIMS = "height,hash16,pool,how,at", P2POOL = "p2pool";
const obj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const has = (a: unknown, fields: string): boolean => Array.isArray(a) && a.join() === fields;
const pos = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const rows = (v: unknown, n: number): unknown[][] => (Array.isArray(v) ? v.filter((r) => Array.isArray(r) && r.length === n && pos(r[0])) : []);

/**
 * The town of the last 240 blocks that /api/feeds?src=blockattr names. It says of each what moneromempool/who.ts
 * says, and check.mjs compares the two: that file itself would bring the whole model of the mempool page.
 * Null when the feed is silent, or when the half that holds the pools' own lists is, or stands still while the
 * blocks have gone on for half an hour: then nobody can tell whose a block is not. Where none was written down for
 * an hour and a half they are not the last ones, and it says up to which day they are.
 */
export function read(raw: unknown, now: number): Town | null {
  const said = obj(raw) ? raw.claims : null;
  if (!obj(raw) || raw.status !== "live" || !has(raw.fields, FIELDS) || !obj(said) || said.status !== "live" || !has(said.fields, CLAIMS)) return null;
  const at = Date.parse(String(raw.updatedAt));
  if (!(at - Date.parse(String(said.updatedAt)) < 1_800_000)) return null;
  const pools = new Map<unknown, string>([[P2POOL, SHARED]]);
  const add = (list: unknown) => { for (const p of Array.isArray(list) ? list : []) if (obj(p) && typeof p.id === "string" && typeof p.name === "string" && p.name && !pools.has(p.id)) pools.set(p.id, p.name); };
  add(raw.registry);
  const keys = new Set(pools.keys());
  add(said.pools);
  const claims = new Map(rows(said.rows, 5).flatMap(([height, hash, pool, how]): [unknown, [unknown, unknown]][] =>
    (typeof hash === "string" && /^[0-9a-f]{16}$/.test(hash) && (how === "list" ? pool !== P2POOL && pools.has(pool) : how === "sidechain" ? pool === P2POOL : how === "disputed" && pool === null) ? [[height, [pool, how]]] : [])));
  const blocks = new Map<number, Block>();
  for (const [height, pool, evidence, , outputs] of rows(raw.rows, 9) as [number, ...unknown[]][]) {
    if (!pos(outputs) || !(evidence === "viewkey" ? pool !== P2POOL && keys.has(pool) : evidence === "shape" ? pool === P2POOL : evidence === null && pool === null)) continue;
    const [by, how] = claims.get(height) ?? [];
    blocks.set(height, evidence === "viewkey" ? [height, pools.get(pool)!, "proven"] : how === "sidechain" || how === "list" ? [height, pools.get(by)!, how === "list" ? "claimed" : "proven"]
      : [height, null, how ? "disputed" : evidence ? "form" : "nobody"]);
  }
  const last = [...blocks.values()].sort((a, b) => a[0] - b[0]).slice(-240);
  return last.length ? build(last, now - at < 5_400_000 ? null : `up to ${new Date(at).toUTCString().slice(5, 16).replace(/^0/, "")}`) : null;
}

/* ── the houses ── */

export interface Pool { name: string; n: number; proven: number }
/** Who lives in it, and how many blocks that makes. With no pool in it, it is that of the blocks that no pool is named for. */
export interface House { pools: readonly Pool[]; n: number; x: number; h: number; z: number }
export interface Town {
  blocks: readonly Block[];
  /** Where they are not the last ones: of which day they are. */
  when: string | null;
  /** The largest first. */
  pools: readonly Pool[];
  /** The pools' by their size, then the one that the smallest share, then that of the blocks that no pool is named for. */
  houses: readonly House[];
  /** How high the line of one half stands: beside the houses, and beside the two largest in one. */
  line: readonly [number, number];
}

/** The tallest stand in the middle, and at the right end the one of the blocks that no pool is named for. */
const SLOT = [0, -1, 1, 2, -2, 3, -3, 4, -4, 5];
/** Four windows on a floor of 19. */
const high = (n: number): number => Math.ceil(n / 4) * 19 + 14;

export function build(blocks: readonly Block[], when: string | null = null): Town {
  const by = new Map<string, Pool>();
  for (const [, name, how] of blocks) if (name) {
    const p = by.get(name) ?? { name, n: 0, proven: 0 };
    by.set(name, { name, n: p.n + 1, proven: p.proven + +(how === "proven") });
  }
  const pools = [...by.values()].sort((a, b) => b.n - a.n), sum = (of: readonly Pool[]) => of.reduce((n, p) => n + p.n, 0), free = blocks.length - sum(pools);
  // where there are more pools than places, the last place for a pool is one house for all that are left
  const places = SLOT.length - +(free > 0), alone = pools.length > places ? places - 1 : pools.length, rest = pools.slice(alone);
  const all: [readonly Pool[], number][] = pools.slice(0, alone).map((p) => [[p], p.n]);
  if (rest.length) all.push([rest, sum(rest)]);
  const tall = [...all].sort((a, b) => b[1] - a[1]), end = Math.max(-1, ...SLOT.slice(0, all.length)) + 1;
  if (free) all.push([[], free]);
  const houses = all.map((d) => { const [of, n] = d, s = SLOT[tall.indexOf(d)] ?? end; return { pools: of, n, x: s * 104 - 20, h: high(n), z: s % 2 ? -54 : 16 }; }), [one, two, ...others] = houses, half = blocks.length / 2;
  /**
   * As high as in the mockup. But a floor that is not full is as high as a full one, and two houses have two roofs. So
   * what has no more than half can be higher, and then the line stands just above it. `it` is what the card speaks of.
   */
  const line = ([it, ...of]: Pick<House, "n" | "h">[]) => {
    const least = Math.max((half / 4) * 19 + 8, ...[it, ...of].map((d) => (d.n > half ? 0 : d.h + 8)));
    return it.n > half ? Math.min(least, it.h - 8) : least;
  };
  return { blocks, when, pools, houses, line: [line([...houses].sort((a, b) => b.n - a.n)), line(two ? [{ n: one.n + two.n, h: one.h + two.h }, ...others] : houses)] };
}

/** Where house i has its foot and its roof when the second one has gone `up` of the way onto the first. */
export function stand({ houses }: { houses: readonly Pick<House, "x" | "h" | "z">[] }, i: number, up: number): { x: number; foot: number; roof: number; z: number } {
  const { x, h, z } = houses[i], to = houses[0], k = i === 1 ? up : 0;
  return { x: x + (to.x - x) * k, foot: to.h * k, roof: h + to.h * k, z: z + (to.z - z) * k };
}

/** Where the name of house i stands: over its roof, and over a spire. */
export function over(p: Picture, i: number, up = 0): V3 {
  const s = stand(p, i, up);
  return [s.x, s.roof + (p.houses[i].spire ? 100 : 12), s.z];
}

const COLORS = new Map([
  ["SupportXMR", "#FF9A4A"], ["HashVault", "#FFD25E"], ["MoneroOcean", "#6FD8FF"], ["xmrpool.eu", "#C4F0FF"], [SHARED, "#2BD673"],
  ["Kryptex", "#B99BFF"], ["Nanopool", "#FF7A9E"], ["C3Pool", "#8CFFB8"], ["SkyPool", "#DCCBFF"],
]);
/** For the pools that are still to come. Each keeps the one that it got first, until the page is closed. */
const SPARE = ["#FF8B6B", "#4FD6C4", "#F0A6FF", "#E3C08A", "#9CC4FF", "#FFB3C6", "#B8D98B", "#FFE9A8", "#C9A6E8", "#D8F26A", "#8FA2FF", "#7FE3F2"];
/** Of a pool, and without one of the blocks that no pool is named for. */
export function colorOf(name: string | null): string {
  if (!name) return "#A9A3B8";
  if (!COLORS.has(name)) COLORS.set(name, SPARE[COLORS.size % SPARE.length]);
  return COLORS.get(name)!;
}
/** The one that many share is of no colour, and its windows have those of the pools. */
export const wallOf = ({ pools }: House): string => (pools.length > 1 ? "#E9DFCC" : colorOf(pools[0]?.name ?? null));

/** What the scene has to know of it. */
export interface Picture { line: Town["line"]; houses: { x: number; h: number; z: number; name: string; wall: string; spire: boolean; lights: [color: string, n: number][] }[] }
export const picture = ({ line, houses }: Town): Picture => ({
  line,
  houses: houses.map((d) => ({
    x: d.x, h: d.h, z: d.z, name: plate(d), wall: wallOf(d), spire: d.pools.length === 1 && d.pools[0].name === SHARED,
    lights: d.pools.length ? d.pools.map((p) => [colorOf(p.name), p.n]) : [[colorOf(null), d.n]],
  })),
});

/* ── the words ── */

/** What the card says: in large letters, below them, and the line of figures with the bold one in its middle. */
export interface Say { head: string; text: string; fig: readonly [string, string, string] }

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number): string => WORDS[n] ?? String(n);
const up = (s: string): string => s[0].toUpperCase() + s.slice(1);
const list = (a: readonly string[]): string => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}` : a[0] ?? "");
const blocksOf = (n: number): string => `${n} block${n === 1 ? "" : "s"}`;

/** In parts of 100. Near one half it has a decimal, and so has a part that is neither nothing nor all and would be rounded to it. */
export function part(n: number, of: number): string {
  const v = (n / of) * 100;
  return `${(Math.abs(v - 50) < 2 && v !== 50) || (v > 0 && v < 1) || (v > 99 && v < 100) ? v.toFixed(1) : Math.round(v)}%`;
}
/** What they are: the last ones, or of which day. */
export const which = ({ blocks: { length }, when }: Town): string => (when ? `${length === 1 ? "One block" : `${length} blocks`} ${when}` : length === 1 ? "The last block" : `The last ${length} blocks`);
/** `12 of the last 240 blocks`, or of these where they are of a day that has gone. */
const among = (n: number, { blocks: { length }, when }: Town): string => (length === 1 ? (when ? "The only block here" : "The last block") : `${n === length ? "All" : n} of ${when ? "these" : "the last"} ${length} blocks`);

/** One comes every two minutes. */
function about(minutes: number): string {
  const h = Math.round(minutes / 60);
  return minutes < 45 ? `${minutes} minutes` : h < 2 ? "an hour" : `${word(h)} hours`;
}
function opening(T: Town, short: boolean): Say {
  const { blocks, when, pools, houses } = T, n = blocks.length, long = short ? "" : `, about ${about(2 * (blocks[n - 1][0] - blocks[0][0] + 1))}`, top = pools[0];
  return {
    head: "A window for each block.",
    text: `The more blocks a pool finds, the taller its house. ${n === 1 ? (when ? `This is one block ${when}.` : "This is the last one.") : `These are ${when ? `${n} blocks ${when}` : `the last ${n}`}${long}.`}`,
    fig: !top ? ["", "No", " pool is known · tap the house"] : [
      houses.length === 1 ? "The only pool has " : houses.some((h) => h.n > top.n) ? "The largest pool has " : "The tallest has ", part(top.n, n), houses.length === 1 ? " · tap its house" : " · tap a house",
    ],
  };
}
function asked(T: Town, i: number): Say {
  const { pools, n } = T.houses[i], all = T.blocks.length, proven = pools.reduce((s, p) => s + p.proven, 0), named = n - proven, one = pools.length === 1;
  const fig = ["", part(n, all), T.houses.length > 1 ? " · tap another house" : " of them all"] as const;
  if (one) return {
    head: `${pools[0].name}.`, fig,
    text: `${among(n, T)}. ${!named ? "The pool gives out a key that proves it." : !proven ? `The pool names ${n === 1 ? "it" : "them"} on its website.` : `The key that the pool gives out proves ${word(proven)} of them, and the ${named === 1 ? "other one is" : "others are"} only named on its website.`}${pools[0].name === SHARED ? " It has no owner: the miners share without one." : ""}`,
  };
  if (pools.length) return {
    head: `${up(word(pools.length))} pools in one house.`, fig,
    text: `There are more pools than places, so the smallest live together: ${list(pools.map((p) => `${p.name} ${p.n}`))}. ${among(n, T)}, ${!named ? "all proven by a key" : !proven ? "all only named on a website" : `${proven} proven by a key and ${named} only named on a website`}.`,
  };
  const count = (how: Block[2]) => T.blocks.filter((b) => b[2] === how).length, nobody = count("nobody"), more = count("disputed"), form = count("form");
  return {
    head: "Not known.", fig,
    text: [
      nobody ? `Nobody has said that ${nobody < n ? `${word(nobody)} of these ${nobody === 1 ? "is" : "are"}` : n === 1 ? "this one is" : "these are"} his. That is as it should be: a block doesn’t have to name its finder.` : "",
      more ? `${up(word(more))} ${more === 1 ? "is" : "are"} claimed by more than one pool.` : "",
      form ? `${up(word(form))} ${form === 1 ? "has" : "have"} the form that P2Pool builds, but the proof isn’t there yet.` : "",
    ].filter(Boolean).join(" "),
  };
}
/** Those that could join: it takes an owner to agree to it. */
const owned = ({ pools }: Town): Pool[] => pools.filter((p) => p.name !== SHARED);
/** How many of the largest of them have more than half together, or 0 when all of them have not. */
export function need(T: Town): number {
  let sum = 0;
  return owned(T).findIndex((p) => (sum += p.n) > T.blocks.length / 2) + 1;
}
function joined(T: Town): Say {
  const [a, b] = T.pools, all = T.blocks.length, half = all / 2, own = [a, b].every((p) => p?.name !== SHARED);
  if (!a) return { head: "No two are known.", text: "No pool is known here, so there are none that could join.", fig: ["", "—", " in one hand"] };
  if (!b) return { head: "There is only one.", text: `${a.name} is the only pool that is known here, so there are no two that could join.`, fig: ["", part(a.n, all), own ? " in one hand" : " without an owner"] };
  const two = a.n + b.n, m = need(T), alone = a.n > half;
  return {
    head: two > half ? "More than half." : two === half ? "Exactly half." : "Not half yet.",
    text: `${a.name} and ${b.name} together found ${two} of ${T.when ? "these" : "the last"} ${all} blocks. ${alone ? `${a.name} alone has more than half. ` : ""}${
      !own ? `But ${SHARED} has no owner who could agree to it.` : alone ? "" : two > half ? "One owner would have the say over which payments go in." : m === 3 ? "It would take a third." : m ? `It would take ${word(m)} of them.` : `All the pools ${owned(T).length < T.pools.length ? "with an owner" : "that are known"} have no more than half together.`}`.trim(),
    fig: ["", part(two, all), own ? " in one hand" : " together"],
  };
}

/**
 * The card: at first, with house `pick` picked, and with the two largest in one hand. Without a town it is dark, and that
 * is one sentence. `short`: something else follows, and the card has to stay below the name of the first house.
 */
export const card = (T: Town | null, pick: number, join: boolean, short = false): Say =>
  !T ? { head: join ? "In the dark nobody can say what the two largest have together." : "The town is dark, because the list of who found the blocks doesn’t answer.", text: "", fig: join ? ["", "—", " in one hand"] : ["The tallest has ", "—", ""] }
    : join ? joined(T) : pick >= 0 ? asked(T, pick) : opening(T, short);

/** How many have half: the number in large, and what it is the number of. */
export function halves(T: Town | null): [string, string] {
  if (!T) return ["—", "the list of who found the blocks doesn’t answer"];
  const m = need(T), n = T.blocks.length, these = n === 1 ? "this one block" : `these ${n} blocks`, own = owned(T).length, all = own === T.pools.length;
  return m ? [String(m), m === 1 ? `pool has more than half of ${these} by itself` : `pools would have to join to have more than half of ${these}`]
    : ["—", own > 1 ? `all the pools ${all ? "that are known" : "with an owner"} have no more than half of ${these} together` : own ? `the only pool ${all ? "that is known" : "with an owner"} has no more than half of ${these}` : `no pool ${all ? "" : "with an owner "}is known to have found any of ${these}`];
}

/** Over a house, for the ear, and to know it again when the blocks are others. */
export const plate = ({ pools }: House): string => (pools.length > 1 ? `${pools.length} small pools` : pools[0]?.name ?? "Not known");
export const spoken = (h: House): string => `${h.pools.length > 1 ? `${list(h.pools.map((p) => p.name))} in one house` : plate(h)}, ${blocksOf(h.n)}`;
export const same = (a: House, b: House): boolean => (a.pools.length > 1 ? b.pools.length > 1 : b.pools.length < 2 && a.pools[0]?.name === b.pools[0]?.name);

/* ── before the first answer ── */

/**
 * The blocks 3,836,212 to 3,836,451 of 26 Dec 2026, a letter for each: the town of the mockup and of the stills.
 * The letters stand for the first nine of COLORS, and of those the first five are proven.
 */
export const FIRST = build([..."ks-sskpsknspnsssscnpnhsk-kshsnpnknpksknmshpkhpnkpshsskss-ssmknsscssnspknnspkknshnkshknkhphsknsk-skhsshm-n-sss-s-snhhpshk-ksxcnshksknhhssskcsn-skkcpksknknhhskhmhknshmknskknsncspkksnynsc-csssnh-k-snnnsnmkknksnshss-kskcnsssnmhsnsskn-nnksns-sh-"].map((c, i): Block => {
  const k = "shmxpkncy".indexOf(c);
  return [3836212 + i, [...COLORS.keys()][k] ?? null, k < 0 ? "nobody" : k < 5 ? "proven" : "claimed"];
}), "of 26 Dec 2026");
