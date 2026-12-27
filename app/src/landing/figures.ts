/**
 * landing/figures.ts — the live figures of the landing, as text. They are read here once for the console, the strip and the
 * doors, so no two of them can disagree. A figure that no feed has given is an em-dash.
 */
import { hasData } from "../data/feed-status.ts";
import { poolBytes, poolCount, type Block, type MoneroLive, type Tx } from "../data/types.ts";

export const DASH = "—";
/** The four rates of the node's fee estimate, slowest first, each with its colour. */
export const TIERS = [
  { name: "Slow", hue: "#9e4a14" },
  { name: "Normal", hue: "#ff6600" },
  { name: "Fast", hue: "#ffbd61" },
  { name: "Fastest", hue: "#fff1dc" },
] as const;
/** What a plain transfer weighs, with one input and two outputs. */
export const TRANSFER_BYTES = 1540;
/** So many blocks have a bar in the console. */
export const BARS = 22;

const PICONERO = 1e12;
/** What a block pays its miner besides the fees, in piconero. It stays the same for good since June 2022. */
const REWARD = 0.6 * PICONERO;
/** What the node keeps free in a block for the miner's own transaction, in bytes. */
const MINERS_OWN = 600;

/** A whole number with all its digits. */
export const full = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export const clamp = (x: number, least: number, most: number) => Math.min(most, Math.max(least, x));
export const kB = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;
export const clock = (seconds: number) => `${new Date(seconds * 1000).toISOString().slice(11, 19)} UTC`;
export const minutes = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;
/** How long ago a moment was. A block's own clock may run ahead of the reader's. */
export function ago(at: number, now: number): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  return s < 90 ? `${s} s` : `${full(s / 60)} min`;
}

/** The tier that a rate reaches, by the rule of the site's own server (`feeTierIndex` in api/xmr.js). */
export const tierOf = (rate: number, tiers: readonly number[]) => (rate < tiers[1] ? 0 : rate < tiers[2] ? 1 : rate < tiers[3] ? 2 : 3);

export interface Waiting {
  readonly txs: number;
  readonly bytes: number;
}
export interface Bar {
  readonly key: string;
  /** Percent of the picture's height. */
  readonly high: number;
  readonly title: string;
}
export interface Figures {
  readonly height: string;
  /** When the newest block says it was made, in milliseconds. */
  readonly tipAt: number | null;
  readonly pool: string;
  readonly poolSize: string;
  /** How much of the most a block may weigh the next one takes. */
  readonly fill: string;
  readonly limit: string;
  /** The same in bytes, for what draws it. */
  readonly limitBytes: number | null;
  readonly fee: string;
  readonly hashrate: string;
  readonly fees: readonly { readonly rate: string; readonly transfer: string; readonly waiting: string }[];
  /** What waits, and of that what the next block takes, by tier. */
  readonly waiting: readonly Waiting[] | null;
  readonly next: readonly Waiting[] | null;
  readonly weights: { readonly bars: readonly Bar[]; readonly median: { readonly at: number; readonly name: string } | null };
  readonly gaps: { readonly bars: readonly Bar[]; readonly average: string };
}

function byTier(txs: readonly Tx[], tiers: readonly number[]): readonly Waiting[] | null {
  if (tiers.length !== TIERS.length) return null;
  const by = TIERS.map(() => ({ txs: 0, bytes: 0 }));
  for (const tx of txs) {
    const tier = by[tierOf(tx.perB, tiers)];
    tier.txs += 1;
    tier.bytes += tx.size;
  }
  return by;
}

/** What waits in each tier. Of a list that is only a part, only the server's own count is taken. */
function waitingByTier(d: MoneroLive): readonly Waiting[] | null {
  if (!hasData(d.status.mempool)) return null;
  if (d.pool) return d.pool.fee_histogram?.length === TIERS.length ? d.pool.fee_histogram.map((h) => ({ txs: h.tx_count, bytes: h.bytes })) : null;
  return byTier(d.mempool, d.feeTiers);
}

/**
 * The payments that the next block takes, chosen as a node chooses them for its miner (`fill_block_template` in tx_pool.cpp): the best
 * paid first, and each one only if the miner does not lose by it. A block that weighs more than the median costs its miner a part of
 * the reward, the more the heavier it is.
 */
function taken(txs: readonly Tx[], limit: number): readonly Tx[] {
  const median = limit / 2;
  let [weight, fees, best] = [0, 0, 0];
  return [...txs]
    .sort((a, b) => b.perB - a.perB)
    .filter((tx) => {
      const heavier = weight + tx.size;
      if (heavier > limit - MINERS_OWN) return false;
      const over = Math.max(0, heavier / median - 1);
      const gain = REWARD * (1 - over * over) + fees + tx.fee * PICONERO;
      if (gain < best) return false;
      [weight, fees, best] = [heavier, fees + tx.fee * PICONERO, gain];
      return true;
    });
}

const bar = (b: Block, share: number, title: string): Bar => ({ key: b.hash, high: clamp(share * 100, 1.5, 100), title: `${full(b.height)} · ${title}` });

/** The time between each block and the one before it, oldest first. A block without a time has no bar, nor has the one after it. */
function gapsOf(blocks: readonly Block[]): Figures["gaps"] {
  const gaps = blocks.slice(0, -1).flatMap((b, i) => {
    const before = blocks[i + 1];
    return b.timestamp === null || before.timestamp === null || b.height !== before.height + 1 ? [] : [{ b, s: b.timestamp - before.timestamp }];
  });
  const longest = Math.max(1, ...gaps.map((g) => g.s));
  const average = gaps.length ? minutes(Math.max(0, gaps.reduce((sum, g) => sum + g.s, 0) / gaps.length)) : DASH;
  return { bars: gaps.reverse().map(({ b, s }) => bar(b, s / longest, `${(s / 60).toFixed(1)} min`)), average };
}

export function figuresOf(d: MoneroLive): Figures {
  const { status } = d;
  const blocks = hasData(status.blocks) ? d.blocks : [];
  const recent = blocks.slice(0, BARS);
  const tip = blocks[0];
  const bytes = hasData(status.mempool) ? poolBytes(d) : null;
  const chain = hasData(status.network);
  const limit = chain && d.blockWeightLimit > 0 ? d.blockWeightLimit : null;
  const median = chain && d.blockWeightMedian > 0 ? d.blockWeightMedian : null;
  const tiers = d.feeTiers.length === TIERS.length ? d.feeTiers : null;
  const waiting = waitingByTier(d);
  // All of a pool goes into the next block while it weighs no more than the median. Of a heavier one the whole list has to be known.
  const picked = bytes === null || limit === null || bytes <= limit / 2 || d.pool ? null : taken(d.mempool, limit);
  const nextBytes = picked ? picked.reduce((sum, tx) => sum + tx.size, 0) : bytes !== null && limit !== null && bytes <= limit / 2 ? bytes : null;
  return {
    height: tip ? full(tip.height) : DASH,
    tipAt: tip?.timestamp ? tip.timestamp * 1000 : null,
    pool: hasData(status.mempool) ? fmtCount(poolCount(d)) : DASH,
    poolSize: bytes === null ? DASH : kB(bytes),
    fill: nextBytes === null || limit === null ? DASH : `${Math.round((nextBytes / limit) * 100)}%`,
    limit: limit === null ? DASH : `${full(limit / 1000)} kB`,
    limitBytes: limit,
    fee: tiers ? full(tiers[1]) : DASH,
    hashrate: chain && d.hashrate > 0 ? (d.hashrate / 1e9).toFixed(2) : DASH,
    fees: TIERS.map((_, i) => ({
      rate: tiers ? full(tiers[i]) : DASH,
      transfer: tiers ? `${((tiers[i] * TRANSFER_BYTES) / PICONERO).toFixed(6)} XMR` : DASH,
      waiting: waiting ? `${full(waiting[i].txs)} tx` : DASH,
    })),
    waiting,
    next: nextBytes === null ? null : picked ? byTier(picked, d.feeTiers) : waiting,
    weights: {
      bars: limit === null ? [] : [...recent].reverse().map((b) => bar(b, (b.sizeKB * 1000) / limit, kB(b.sizeKB * 1000))),
      median: limit === null || median === null ? null : { at: (median / limit) * 100, name: `${full(median / 1000)} kB` },
    },
    gaps: gapsOf(recent),
  };
}

const fmtCount = (n: number | "—") => (n === "—" ? DASH : full(n));
