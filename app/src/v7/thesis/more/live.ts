/**
 * What the feed changes on this page: the last year of the wall, "And this month", the fourth low, and
 * each sentence that a new price could make wrong. Without an answer nothing of it is there, and the
 * words of facts.ts stand as they were read on 26 December 2026.
 */
import type { MarketHistory } from "@/data/useMarketHistory";
import { dmy, hm } from "@/stage/draw";
import { FALLS, type At } from "../../markets/price/line";
import { stretch } from "../../markets/price/reading";
import { isToday, month, monthName, short, yearsSince } from "../../markets/price/say";
import { STEPS, type Step } from "./facts";
import type { Reading } from "../scene";

export interface Now {
  /** For the wall. Undefined: the one of the still. */
  data?: Reading;
  lede?: string;
  /** The last year on the ground. */
  year: number;
  /** By their place in STEPS. */
  steps: Record<number, Partial<Step>>;
  /** Whose prices the wall has, and until when. */
  from?: string;
  /** The lowest since the summit of January 2026, and before a higher one. */
  low: At;
}

const DAY = 864e5, LOW = FALLS[3][1], TOP = FALLS[3][0];
const points = (s: { t: number[]; p: number[] } | null): At[] => (s ? s.t.map((t, i): At => [t, s.p[i]]).filter((a) => a[1] > 0) : []);
const least = (a: At, b: At): At => (b[1] < a[1] ? b : a), most = (a: At, b: At): At => (b[1] > a[1] ? b : a);

/** Highest, lowest and last of ninety days, in the order of their days: a list, so that it is true whichever comes first, and also when the last one is the highest or none ever changed. */
function ninety(all: At[], stale: boolean, now: number): Partial<Step> {
  const end = all[all.length - 1], date = new Date(end[0]), today = isToday(end[0], now), thisMonth = month(end[0]) === month(now);
  const on = ([t]: At): string => {
    const d = new Date(t), year = d.getUTCFullYear();
    return today && end[0] - t < DAY && d.getUTCDate() === date.getUTCDate() ? "earlier today" : `on ${d.getUTCDate()} ${monthName(t)}${year === date.getUTCFullYear() ? "" : " " + year}`;
  };
  const hi = all.reduce(most), lo = all.reduce(least);
  const list = hi[1] === lo[1] ? [] : [hi, lo].filter((a) => a !== end).sort((a, b) => a[0] - b[0]).map((a) => `${short(a[1])} ${on(a)}`);
  list.push(`${short(end[1])} ${!today ? on(end) : list.some((s) => /today/.test(s)) ? "now" : "today"}`);
  return {
    when: month(end[0]), iso: date.toISOString().slice(0, 7), title: thisMonth ? ["And", "this month"] : ["And in", monthName(end[0])],
    text: list.join(", ") + "." + (stale ? " Kept from an older answer, there is no new one." : ""),
  };
}

export function words(h: MarketHistory, now = Date.now()): Now {
  const year = stretch(h), hours = h.usd.mid, m = h.meta.data, days = points(year), fine = points(hours.data);
  const steps: Now["steps"] = {}, none: Now = { year: 2026, steps, low: LOW };
  if (!days.length && !fine.length) {
    if (h.peers.attempted && !h.refreshing) steps[6] = { text: "CoinGecko gives no answer. The site keeps asking." };
    return none;
  }
  // the wall and the card end with the same price: the newest that either answer has
  const all = [...days, ...fine].sort((a, b) => a[0] - b[0]), end = all[all.length - 1], stale = (fine.length ? hours : year!).status !== "live";
  steps[6] = ninety([...(fine.length ? fine : days).filter((a) => a[0] >= end[0] - 90 * DAY && a[0] < end[0]), end], stale, now);

  // a summit above the one of January 2026 ends the fall that came after that one
  const ath: At | null = m ? [Date.parse(m.athDate), m.ath] : null, atl: At | null = m ? [Date.parse(m.atlDate), m.atl] : null;
  const above = [...all, ...(ath ? [ath] : [])].filter((a) => a[0] > TOP[0] + DAY && a[1] > TOP[1]).map((a) => a[0]), higher = Math.min(...above);
  const low = all.filter((a) => a[0] > LOW[0] && a[0] < higher).reduce(least, LOW), up = low[1] > FALLS[2][1][1], first = FALLS[0][1];
  // a day's value is not the price of the hour that the cards name, so the wall gets these two as they are
  const wall = [...days, ...[TOP, low].filter((a) => a[0] > (days[0]?.[0] ?? Infinity))].filter((a) => a[0] < end[0]).sort((a, b) => a[0] - b[0]).concat([end]);
  if (above.length) steps[5] = { title: ["The highest", "it had been"] };
  if ([...all, ...(atl ? [atl] : [])].some((a) => a[1] < first[1] && Math.abs(a[0] - first[0]) > 3 * DAY)) steps[0] = { text: STEPS[0].text.replace(/ [^.]+\.$/, "") };
  steps[7] = { when: `Four lows, 2015 to ${new Date(low[0]).getUTCFullYear()}`, text: `22 cents, $33, $104, ${short(low[1])}.${up ? " A line through all four goes up." : ""}`, ...(up ? {} : { title: ["The last one", "is lower"] }) };
  return {
    data: days.length ? { year: { t: wall.map((a) => a[0]), p: wall.map((a) => a[1]) }, ever: ath && atl ? [ath, atl] : [], low } : undefined,
    lede: `${yearsSince(end[0]).replace(/^./, (c) => c.toUpperCase())} years of price as a wall of fire. Four times it nearly went out. ${up ? "Each time" : "The first three times"} it stopped higher than the time before.`,
    year: new Date(end[0]).getUTCFullYear(),
    steps,
    from: stale ? `CoinGecko · stale · reconnecting, last ${dmy(end[0])}, ${hm(end[0])} UTC` : `CoinGecko, ${dmy(end[0], true)}`,
    low,
  };
}
