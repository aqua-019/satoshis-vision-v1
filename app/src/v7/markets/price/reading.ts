/**
 * What the four answers of /api/markets make of the five stretches. The longest one is the year of the
 * feed over the fixed points in line.ts, so it needs that answer, too.
 */
import type { GroupMember, MarketHistory, SeriesResult, SeriesStatus, XmrMeta } from "@/data/useMarketHistory";
import { FALLS, long, type At as Point, type Stretch } from "./line";
import type { Reading } from "../scene";

export const STRETCHES = [
  { key: "7D", name: "7 days" }, { key: "30D", name: "30 days" }, { key: "90D", name: "90 days" }, { key: "1Y", name: "1 year" }, { key: "2014", name: "Since 2014" },
] as const;

/** One price and when it was. */
export interface At { t: number; p: number }
export interface Range { first: At; lo: At; hi: At; last: At; /** a share: .07 */ chg: number; /** of how many prices */ n: number; status: SeriesStatus }

export interface Answers {
  /** Null: no answer. */
  ranges: (Range | null)[];
  /** For the picture, once each of the four was asked for. */
  picture: Reading | undefined;
  /** True once a stretch without an answer is known to have none. */
  asked: boolean[];
  meta: SeriesResult<XmrMeta | null>;
  /** The highest and the lowest price of all answers. CoinGecko's own two records can be a day old, so a price beyond them counts. */
  ever: { hi: At; lo: At };
  /** Monero in the list of all coins. When an older list was read is not known. */
  coin: { is: GroupMember; status: SeriesStatus } | null;
}

const better = <T extends { status: SeriesStatus }>(all: T[]): T | undefined => all.find((a) => a.status === "live") ?? all[0];

type Answer = Stretch & Pick<Range, "status">;
/** One answer's line of Monero, or null. */
export function stretch(h: MarketHistory): Answer | null {
  const s = better([...h.peers.data, ...h.top.data].filter((a) => a.label === "XMR" && a.data.length > 1 && a.t?.length === a.data.length));
  if (!s) return null;
  const real = s.data.map((_, i) => i).filter((i) => s.data[i] > 0);
  return real.length > 1 ? { t: real.map((i) => s.t![i]), p: real.map((i) => s.data[i]), status: s.status } : null;
}

function range(s: Answer): Range {
  const at = (i: number): At => ({ t: s.t[i], p: s.p[i] }), n = s.p.length - 1;
  return { first: at(0), last: at(n), lo: at(s.p.indexOf(Math.min(...s.p))), hi: at(s.p.indexOf(Math.max(...s.p))), chg: s.p[n] / s.p[0] - 1, n: n + 1, status: s.status };
}

export function answers(h: MarketHistory[]): Answers {
  const four = h.map(stretch), year = four[3];
  const meta = better(h.map((a) => a.meta).filter((m) => m.data)) ?? h[0].meta, m = meta.data;
  // a day's value misses the hour of a summit: without CoinGecko's records, the last one that is kept stands in the year
  const ever: Point[] = m ? [[Date.parse(m.athDate), m.ath], [Date.parse(m.atlDate), m.atl]] : [FALLS[3][0]];
  const all = year && { ...year, ...long(year, ever) };
  const five = [...four, all], asked = h.map((a) => a.peers.attempted);
  const ranges = five.map((s) => s && range(s));
  // a candle is stamped with its end, and the one that ends at midnight belongs to the day before
  const seen: At[] = [...ever.map(([t, p]) => ({ t, p })), ...ranges.flatMap((r) => (r ? [r.hi, r.lo] : [])), ...h[3].fine.data.flatMap((c) => [{ t: c.t - 1, p: c.h }, { t: c.t - 1, p: c.l }])];
  const top = all && all.t[all.p.indexOf(Math.max(...all.p))];
  const is = h.flatMap((a) => [a.peers, a.top]).flatMap((g) => {
    const one = g.members.find((c) => c.id === "monero");
    return one ? [{ is: one, status: g.rankStatus }] : [];
  });
  return {
    ranges,
    picture: asked.every(Boolean) && five.some(Boolean) ? { r: five.map((s) => s && { t: s.t, p: s.p }), ath: top ?? (m ? Date.parse(m.athDate) : 0) } : undefined,
    asked: [...asked, asked[3]],
    meta,
    ever: { hi: seen.reduce((x, y) => (y.p > x.p ? y : x)), lo: seen.reduce((x, y) => (y.p < x.p ? y : x)) },
    coin: better(is) ?? null,
  };
}
