/**
 * moneromempool/list.ts — what the fee tiers and the pending table say (MM-3,
 * XMRIRISH-20261222-32).
 *
 * Pure, like `model.ts`: no DOM, no clock, no network, so `verify-mm-model.mjs`
 * loads it in bare Node. `Tiers.tsx` and `Table.tsx` lay out what it decides.
 *
 * A ROW'S PLACE IS ITS OWN `block`, and a tier's place is the tier's. Neither is
 * worked out from weight here. The queue model may put more than the median into
 * the next block, and it skips a transaction that does not fit and tries it again
 * in the block after, so a row can pay more than others and still wait longer.
 */

import {
  DASH,
  NO_MODEL_WORDS,
  blockName,
  fI,
  fKB,
  fXMR,
  pastNext,
  pendingWeight,
  type QueueAnswer,
  type QueueRow,
  type TierLabel,
} from "./model.ts";

/** One fee or cost in XMR. Eight decimals, because that is the step wallets round a fee to. */
export const fFee = (p: number): string => (p > 0 && p < 5e3 ? "<0.00000001" : (p / 1e12).toFixed(8));

/** `n` blocks in minutes, at `ref` seconds a block (the page's mean, or the target). "" without one. */
export const inMinutes = (n: number, ref: number | null): string => (ref === null ? "" : `~${Math.max(1, Math.round((n * ref) / 60))} min`);

/* ── the fee tiers ─────────────────────────────────────────────────────── */

export type Unit = "wt" | "xmr" | "usd";
export const UNITS: Record<Unit, string> = { wt: "pcn/wt", xmr: "XMR/1k wt", usd: "USD" };

/** `your tx`: four common shapes and what each weighs, measured on pending transactions. */
export const TX_SHAPES: readonly { name: string; weight: number }[] = [
  { name: "1 in · 2 out", weight: 1_530 },
  { name: "2 in · 2 out", weight: 2_220 },
  { name: "3 in · 2 out", weight: 2_910 },
  { name: "6 in · 2 out", weight: 4_970 },
];
export const DEFAULT_SHAPE = 1;

/** `pcn` piconero in dollars, or an em-dash without a price. */
export function fUSD(pcn: number, price: number | null): string {
  if (price === null) return DASH;
  const v = (pcn / 1e12) * price;
  return v > 0 && v < 5e-5 ? "<$0.0001" : `$${v.toFixed(4)}`;
}

/** A tier's rate in the chosen unit. In dollars it is what a transaction of `weight` pays. */
export function rateIn(unit: Unit, rate: number, weight: number, price: number | null): { figure: string; of: string } {
  if (unit === "wt") return { figure: fI(rate), of: UNITS.wt };
  if (unit === "xmr") return { figure: fFee(rate * 1000), of: UNITS.xmr };
  return { figure: fUSD(rate * weight, price), of: "your tx" };
}

/** What a transaction of `weight` pays at `rate`: rate × weight, in both currencies whatever unit is chosen. */
export const costOf = (rate: number, weight: number, price: number | null): string =>
  `${fFee(rate * weight)} XMR · ${price === null ? `${DASH} USD` : fUSD(rate * weight, price)}`;

export interface TierCard {
  tier: TierLabel;
  rate: number;
  block: number | null;
  /** `next block`, `block +3 · ~6 min` or `past block +8`. */
  place: string;
  /** Its listed weight ÷ the pending weight, 0..1; null when there is no such weight. */
  share: number | null;
}
export type TierView =
  | { kind: "words"; words: string }
  /** `one`: every tier is in the next block, so there is one card for all of them. Cheapest first. */
  | { kind: "one" | "four"; cards: TierCard[]; note: string };

export function buildTiers(a: QueueAnswer, ref: number | null): TierView {
  const past = pastNext(a);
  if (!past) return { kind: "words", words: NO_MODEL_WORDS };
  if (!a.tiers) return { kind: "words", words: "the node gave no fee estimate" };
  const all = pendingWeight(a);
  const cards = a.tiers.map((t): TierCard => {
    const own = a.rows.reduce((s, r) => s + (r.tier === t.tier ? (r.weight ?? 0) : 0), 0);
    return {
      tier: t.tier,
      rate: t.rate,
      block: t.block,
      place: t.block === 1 ? "next block" : [blockName(t.block), t.block === null ? "" : inMinutes(t.block, ref)].filter(Boolean).join(" · "),
      share: all ? Math.min(1, own / all) : null,
    };
  });
  if (a.tiers.every((t) => t.block === 1)) {
    return { kind: "one", cards, note: `Any rate from ${fI(cards[0].rate)} pcn/wt up is in the next block.` };
  }
  return { kind: "four", cards, note: past.weight > 0 ? `${fKB(past.weight)} KB of the pending weight is past the next block.` : "No pending weight is past the next block." };
}

/* ── the pending table ─────────────────────────────────────────────────── */

/** Whose clock the `seen` times are: the node's, or this site's own first sighting. */
export const seenBy = (source: QueueAnswer["seenSource"]): string => (source === "node" ? "received" : "seen here");

export interface Group {
  key: string;
  /** `block +1`, `past block +8`, or `by fee` when there is no model. */
  name: string;
  /** `130 tx`, `302.1 KB`, then `next` or `~4 min`. The model's figures, not the sum of the rows. */
  facts: string[];
  /** Every listed row of the group, in seat order. */
  rows: QueueRow[];
  /** How many more the model counts than the list holds, which is only when the list is cut. */
  unlisted: number;
}

export function buildGroups(a: QueueAnswer, ref: number | null): Group[] {
  if (!a.blocks || !a.beyond) {
    return a.rows.length ? [{ key: "all", name: "by fee", facts: ["no model"], rows: a.rows, unlisted: a.truncated ? a.total - a.rows.length : 0 }] : [];
  }
  const by = new Map<number | null, QueueRow[]>();
  for (const r of a.rows) {
    const g = by.get(r.block);
    if (g) g.push(r);
    else by.set(r.block, [r]);
  }
  const all = [...a.blocks.map((b) => ({ block: b.index as number | null, txs: b.txCount, weight: b.weight })), { block: null, txs: a.beyond.txCount, weight: a.beyond.weight }];
  return all
    .filter((g) => g.txs > 0)
    .map((g) => {
      const rows = by.get(g.block) ?? [];
      const when = g.block === null ? "" : g.block === 1 ? "next" : inMinutes(g.block, ref);
      return {
        key: String(g.block ?? "past"),
        name: blockName(g.block),
        facts: [`${fI(g.txs)} tx`, `${fKB(g.weight)} KB`, when].filter(Boolean),
        rows,
        unlisted: Math.max(0, g.txs - rows.length),
      };
    });
}

/** Rows a group shows before it is opened, by its place in the table. */
const FIRST_ROWS = [10, 5, 3, 2];
/** Rows one press of a group's button adds. */
export const MORE_ROWS = 50;
const firstRows = (i: number): number => FIRST_ROWS[Math.min(i, FIRST_ROWS.length - 1)];

/** What group `i` shows when `opened` more rows were asked for. A tracked row is always among them. */
export function shownOf(g: Group, i: number, opened: number, tracked: { has(id: string): boolean }): { rows: QueueRow[]; more: number; folds: boolean } {
  const n = firstRows(i) + opened;
  const rows = g.rows.filter((r, j) => j < n || tracked.has(r.txid));
  return { rows, more: g.rows.length - rows.length, folds: opened > 0 && g.rows.length > firstRows(i) };
}

/** How far group `i` has to be opened for its row `j` to show. */
export const openedFor = (i: number, j: number): number => Math.max(0, Math.ceil((j + 1 - firstRows(i)) / MORE_ROWS)) * MORE_ROWS;

/** A rate's bar, 0..1: a log scale from 10,000 to 5,000,000 pcn/wt, as in the mockup. */
export const rateBar = (rate: number): number => Math.max(0, Math.min(1, (Math.log10(Math.max(1, rate)) - 4) / (Math.log10(5e6) - 4)));

/** Every pending fee, added up. Null unless the list is the whole pool, because a part of the sum is not the sum. */
export function pendingFees(a: QueueAnswer): number | null {
  if (a.truncated || a.complete !== true || a.rows.length !== a.total) return null;
  let s = 0;
  for (const r of a.rows) {
    if (r.fee === null) return null;
    s += r.fee;
  }
  return s;
}

/** `22 of 137 shown · by fee`: the rows on show are not the first 22, because each group shows its own first ones. */
export const rangeWords = (a: QueueAnswer, shown: number): string => `${fI(shown)} of ${fI(a.total)} shown · by fee`;

const ordinal = (n: number): string => fI(n) + (n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

/** The foot in one sentence, with the seat of each tracked transaction that is in the list. */
export function sentenceOf(a: QueueAnswer, seats: readonly { n: number; seat: number }[]): string {
  if (!a.total) return "Nothing is pending.";
  const one = a.total === 1;
  const fees = pendingFees(a);
  const parts = [`${fI(a.total)} transaction${one ? " is" : "s are"} pending${fees === null ? "" : ` and pay${one ? "s" : ""} ${fXMR(fees)} XMR in fees`}`];
  const next = a.blocks?.[0].txCount;
  if (next === a.total) parts.push(one ? "it fits the next block" : "all of them fit the next block");
  else if (next !== undefined) parts.push(`${next ? fI(next) : "none"} of them fit${next === 1 ? "s" : ""} the next block`);
  if (seats.length) parts.push(seats.map((s) => `tracked ${s.n} is ${ordinal(s.seat)} in line`).join(", "));
  return `${parts.join("; ")}.`;
}

/** What `newest` lists that `drawn` does not, and the other way round. */
export function changedSince(drawn: QueueAnswer, newest: QueueAnswer): { fresh: number; gone: number } {
  const had = new Set(drawn.rows.map((r) => r.txid));
  let fresh = 0;
  for (const r of newest.rows) if (!had.delete(r.txid)) fresh++;
  return { fresh, gone: had.size };
}

/** `▲ 12 new · 3 gone · show`, or "" when nothing changed. */
export const changedWords = (c: { fresh: number; gone: number }): string =>
  c.fresh || c.gone ? [c.fresh ? `▲ ${fI(c.fresh)} new` : "", c.gone ? `${fI(c.gone)} gone` : "", "show"].filter(Boolean).join(" · ") : "";
