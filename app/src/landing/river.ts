/**
 * landing/river.ts — the form of Home's river: how the water runs, where the light of each event stands, and where its name does. All of it
 * is the approved mockup's (docs/v7-mockups/home-timeline). A place is a share of the river's length and a number of pixels across it, and
 * neither asks how wide the page is, so CSS alone can put everything where it belongs, without a script too.
 */
import type { Kind } from "../v7/timeline/facts.ts";

/** An event as the build takes it out of the Timeline page's own list, and its title where the river has no name for it. */
export type Event = readonly [day: string, kind: Kind, hangs: string, title: string];
/** The river has a light for every event from this day on. */
export const FIRST = "2014-04-18";

/**
 * The words of a name, the small line under it, and whether it stands over the water or under it. Then its place where the river lies: right or left
 * of its stem, and how many rows away from the water, from 1,440 px on and from 1,200 px on. Found by trying, so that no name meets another
 * and no stem crosses one. The last says whether it has its name where the river runs down the page, too.
 */
type Side = "r" | "l";
type Place = `${Side}${1 | 2 | 3 | 4}` | "";
type Name = readonly [words: string, small: string, over: 0 | 1, wide: Place, laptop: Place, upright: 0 | 1];
export const NAMES: Readonly<Record<string, Name>> = {
  "2014-04-18": ["The first block", "Apr 2014", 1, "r1", "r1", 1],
  "2014-09-04": ["A forged block", "Sep 2014", 0, "r2", "r2", 0],
  "2017-01-05": ["Amounts can be hidden", "Jan 2017 · RingCT", 1, "l2", "l2", 1],
  "2017-05-12": ["WannaCry", "May 2017", 0, "l1", "", 0],
  "2018-06-18": ["Coincheck drops it", "Jun 2018 · Japan", 0, "r1", "l1", 1],
  "2018-10-18": ["Payments shrink by about 80%", "Oct 2018 · Bulletproofs", 1, "l3", "r3", 1],
  "2019-11-30": ["Mining on ordinary computers", "Nov 2019 · RandomX", 1, "r4", "r2", 1],
  "2020-09-30": ["$625,000 for a trace", "Sep 2020", 0, "l2", "l2", 0],
  "2020-10-17": ["Smaller signatures", "Oct 2020", 1, "r3", "", 0],
  "2021-03-25": ["South Korea shuts it out", "Mar 2021", 0, "l3", "r1", 1],
  "2022-06-09": ["0.6 a block, for good", "Jun 2022", 1, "r2", "l1", 0],
  "2022-08-13": ["Hidden among 16", "Aug 2022", 1, "r1", "r1", 1],
  "2023-09-01": ["The donations are stolen", "Sep 2023", 0, "l1", "l2", 0],
  "2024-02-20": ["Binance stops trading it", "Feb 2024", 0, "l2", "l3", 1],
  "2024-04-27": ["FCMP++ is explained", "Apr 2024", 1, "r4", "r4", 0],
  "2024-10-31": ["Kraken drops it in Europe", "Oct 2024", 0, "l3", "l4", 1],
  "2024-11-07": ["LocalMonero closes", "Nov 2024", 0, "l4", "", 0],
  "2025-09-14": ["Eighteen blocks rewritten", "Sep 2025", 0, "r4", "r4", 1],
  "2025-10-03": ["FCMP++ on a test network", "Oct 2025", 1, "r3", "r3", 1],
  "2026-01-12": ["Dubai’s financial centre", "Jan 2026 · the ban widens", 0, "r3", "r3", 0],
  "2026-01-14": ["$797.73, the highest yet", "Jan 2026", 1, "r2", "r2", 1],
};
/** Where the rows of names begin, over the water and under it, from the water away. */
const ROWS = [[374, 416, 458, 500], [136, 94, 52, 10]] as const;

const DAY = 864e5;
const LEAP = 13;
const DEPTH = 0.8;
/** 2014.29 is 18 April 2014. */
export const yearOf = (day: string | number) => {
  const t = new Date(day), y = t.getUTCFullYear(), a = Date.UTC(y, 0, 1);
  return y + (+t - a) / (Date.UTC(y + 1, 0, 1) - a);
};
/** The first millisecond of a day. */
export const dayOf = (t: number) => Math.floor(t / DAY) * DAY;
const step = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** Where the river begins and how long it is up to today. Lying, that is its measure at 1,440 px, and CSS draws it out from there. */
const LYING = [104, 1032] as const, UPRIGHT = [64, 792] as const;

export type Form = ReturnType<typeof formOf>;
/** The way of the water: a year is wider the nearer it is, and so is the river. `down` is the river that runs down the page. */
export function formOf(today: number, down: boolean) {
  const T = yearOf(today), [from, length] = down ? UPRIGHT : LYING;
  const near = (y: number) => 1 / (1 + (DEPTH * (T - y)) / LEAP), far = near(2014);
  /** How far down the river a year is: 0 where 2014 begins, 1 today. */
  const share = (y: number) => (near(y) - far) / (1 - far);
  const yearAt = (s: number) => T - ((1 / (far + s * (1 - far)) - 1) * LEAP) / DEPTH;
  const size = (y: number) => near(y) ** (down ? 1.3 : 1.9);
  const mid = (y: number) => {
    const a = from + length * share(y), s = size(y);
    return down ? 78 + s * (17 * Math.sin(a / 92 + 0.6) + 7 * Math.sin(a / 41)) : 246 + 22 * s + (0.35 + 0.65 * s) * (15 * Math.sin(a / 145 + 0.4) + 6 * Math.sin(a / 61));
  };
  /** Half as wide as each current is. */
  const half = { monero: (y: number) => (down ? 24 : 46) * size(y), bitcoin: (y: number) => (down ? 16 : 31) * size(y) };
  const way = {
    monero: (y: number) => mid(y) + half.monero(y) * 0.62 + (1 - step((y - 2013.1) / 1.7)) * (down ? 40 : 74), // it joins from the side in 2014
    bitcoin: (y: number) => mid(y) - half.bitcoin(y) * 1.05 - half.monero(y) * 0.42,
  };
  /** How far across the river a light stands: a rule on a rock at the bank, all else on its own current. */
  const across = (kind: Kind, over: boolean, y: number) => {
    const w = half.monero(y);
    if (kind === "bitcoin") return way.bitcoin(y);
    if (kind === "both") return mid(y);
    return way.monero(y) + w * (kind === "rules" ? (down ? 1.2 : 1.28) : over ? -0.22 : 0.3);
  };
  return { down, T, from, length, share, yearAt, size, mid, half, way, across };
}

/** A light without a name is never closer to another than this, so that somebody can point at it. */
const APART = 13;
/** How long the river is at 1,200 px, where the lights stand closest. */
const SHORT = 832;
/** So far across the river each light stands. One without a name that would lie on another moves aside. */
export function lightsOf(events: readonly Event[], form: Form): number[] {
  const all = events.map(([day, kind, hangs]) => {
    const year = yearOf(hangs || day);
    return { named: day in NAMES, x: (form.down ? form.length : SHORT) * form.share(year), y: form.across(kind, NAMES[day]?.[2] !== 0, year) };
  });
  const put = all.filter((l) => l.named);
  for (const light of all.filter((l) => !l.named)) {
    const { x, y } = light, aside = form.down ? -APART : APART; // away from the names and their stems
    for (let n = 1; put.some((p) => Math.hypot(p.x - x, p.y - light.y) < APART - 0.01); n++) light.y = y + aside * (n % 2 ? (n + 1) / 2 : -n / 2);
    put.push(light);
  }
  return all.map((l) => l.y);
}

/** Where a name stands beside its light: how far down from it, and on which side. Null where it has none. */
export interface Beside { readonly top: number; readonly left: boolean }
export function besideOf(day: string, y: number, laptop: boolean): Beside | null {
  const name = NAMES[day], place = name?.[laptop ? 4 : 3];
  return place ? { top: ROWS[name[2]][+place[1] - 1] - y, left: place[0] === "l" } : null;
}

/** The names beside the river that runs down the page stand here, and one is never closer than GAP to the next. */
export const NAMES_AT = 152;
const GAP = 60;
/** The middle of each of those names: as near to its light as the others leave room. On a very narrow page the last keeps further from today. */
export function columnOf(events: readonly Event[], form: Form, narrow: boolean): Map<string, number> {
  const days = events.filter(([day]) => NAMES[day]?.[5]), top = (y: number) => form.from + form.length * form.share(y);
  const ys = days.map(([day]) => top(yearOf(day))), last = form.from + form.length - (narrow ? 56 : 38);
  for (let n = 0; n < 400; n++)
    for (let i = 1; i < ys.length; i++) {
      const lacks = GAP - (ys[i] - ys[i - 1]);
      if (lacks > 0) [ys[i], ys[i - 1]] = [ys[i] + lacks / 2, ys[i - 1] - lacks / 2];
      ys[0] = Math.max(26, ys[0]);
      ys[ys.length - 1] = Math.min(last, ys[ys.length - 1]);
    }
  return new Map(days.map(([day], i) => [day, ys[i]]));
}

/** A current as a plain band, for a page without a script and until the picture comes: the way there along one bank, and back along the other. */
export function bandOf(form: Form, which: "monero" | "bitcoin"): string {
  const from = which === "monero" ? 2013 : 2009, years = Array.from({ length: 19 }, (_, i) => from + ((form.T + 1.1 - from) * i) / 18);
  const bank = (y: number, side: number) => {
    const a = Math.round(form.length * form.share(y)), b = Math.round(form.way[which](y) + side * form.half[which](y));
    return form.down ? `${b} ${a}` : `${a} ${b}`;
  };
  return `M${years.map((y) => bank(y, -0.8)).join("L")}L${years.reverse().map((y) => bank(y, 0.8)).join("L")}Z`;
}
