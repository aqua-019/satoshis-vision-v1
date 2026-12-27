/**
 * What hangs on the threads of the Sources page, where they end, and what a broken one says. No React and no
 * request in here, so that verify-p-sources.mjs reads it in Node.
 */

const HOUR = 3_600_000, DAY = 24 * HOUR;
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
/** Written out by hand and in UTC, so that the static file and every browser say the same. */
export const day = (at: number): string => { const d = new Date(at); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
export const time = (at: number): string => new Date(at).toISOString().slice(11, 16);
/** The title of a change without what only its makers need: the step before it and the number of its order after it, as in "U-2 · the Updates page (XMRIRISH-20261225-48)". */
export const titleOf = (t: string): string =>
  t.replace(/(?: ·)? \(?XMRIRISH-[\d-]+\)?$/, "").replace(/^[A-Z]+-\d+[a-z]? · (.)/, (_, first: string) => first.toUpperCase());

/* ── the ends ───────────────────────────────────────────────────────────── */

interface End {
  c: string;
  name: string;
  /** As a sentence names it: "No good answer from CoinGecko". */
  who?: string;
  text: string;
  pace: string;
}
/** In the order of the scene, which has their places. The last two are made in the reader's own browser. */
export const ENDS = {
  node: { c: "#8CFFB8", name: "Monero nodes", who: "the Monero nodes", text: "Height, hashrate, difficulty, fees, waiting payments and every block. Public nodes are asked in turn, so one that is down is no trouble.", pace: "Every 3 to 15 seconds while somebody reads. The record of blocks grows every minute, always." },
  market: { c: "#FFC46B", name: "CoinGecko", who: "CoinGecko", text: "Price, volume, market value and the price history.", pace: "At most every 5 minutes, the history every 15 minutes to an hour." },
  census: { c: "#7FC4FF", name: "monero.fail", who: "monero.fail", text: "How many public nodes it lists, answering or not, and how many of them are on Tor. A count, never a map of people.", pace: "Every 5 to 30 minutes while somebody reads." },
  pools: { c: "#FF9A4A", name: "The pools themselves", who: "the pools", text: "The blocks that a pool says it found. Where a pool shows its view key, we check the claim against the chain, and then the mark is filled.", pace: "Every 5 minutes." },
  facts: { c: "#B99BFF", name: "Our daily checks", who: "our daily checks", text: "Everything about the next upgrade: dates, reviews, people, papers. Nearly every entry has its own link. A start date without a link to Monero’s own site or release is refused.", pace: "Checked once a day, read every hour." },
  code: { c: "#6FE8C4", name: "GitHub", who: "GitHub", text: "Releases and open work of Monero, and the changes of this site.", pace: "Every 10 minutes to an hour." },
  you: { c: "#F5EFE6", name: "Your own browser", text: "Some numbers are worked out here from the others: a fee in cents is the fee times the price.", pace: "At once. It leaves your machine for nobody." },
  model: { c: "#FF9CC2", name: "A model", text: "Only in the simulators and where a page says so. It shows how something works and is no measurement.", pace: "When you press the button." },
} satisfies Record<string, End>;
export type EndId = keyof typeof ENDS;
export const END_IDS = Object.keys(ENDS) as EndId[];
export const isOwn = (id: EndId): boolean => id === "you" || id === "model";

const COUNT = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** "Six Monero nodes", or without the number as long as nobody has said it. */
export const nodesName = (n: number): string => (n ? `${COUNT[n] ?? n} Monero ${n === 1 ? "node" : "nodes"}` : ENDS.node.name);

/* ── the numbers, and the feeds that each of them needs ─────────────────── */

/** `bitcoin` is the half of the price answer that its other number needs. */
export type FeedId = "mempool" | "fees" | "network" | "blocks" | "market" | "bitcoin" | "nodes" | "pools" | "facts" | "code";
const END_OF: Record<FeedId, EndId> = { mempool: "node", fees: "node", network: "node", blocks: "node", market: "market", bitcoin: "market", nodes: "census", pools: "pools", facts: "facts", code: "code" };

/** In the order of the scene, which has their places, and of `Pull the next one`. Two labels: the first is for exactly one. */
export const NUMBERS: readonly { label: string | [string, string]; end: EndId; needs: readonly FeedId[] }[] = [
  { label: "price of one XMR", end: "market", needs: ["market"] },
  { label: "the same in bitcoin", end: "market", needs: ["bitcoin"] },
  { label: "blocks so far", end: "node", needs: ["blocks"] },
  { label: ["payment waiting", "payments waiting"], end: "node", needs: ["mempool"] },
  { label: "of mining", end: "node", needs: ["network"] },
  { label: ["public node listed", "public nodes listed"], end: "census", needs: ["nodes"] },
  { label: "of them on Tor", end: "census", needs: ["nodes"] },
  { label: "blocks by SupportXMR", end: "pools", needs: ["pools"] },
  { label: "start of FCMP++", end: "facts", needs: ["facts"] },
  { label: "newest Monero", end: "code", needs: ["code"] },
  { label: "an ordinary fee", end: "you", needs: ["fees", "market"] },
  { label: "a lucky guess", end: "model", needs: [] },
];
export const DASH = "—";
export const labelOf = (k: number, value: string): string => { const l = NUMBERS[k].label; return typeof l === "string" ? l : l[value === "1" ? 0 : 1]; };

const whole = (n: number) => n.toLocaleString("en-US");
/** The numbers as the page writes them. Each takes what a feed gave, and is asked only when it gave something. */
export const write = {
  price: (usd: number) => usd.toLocaleString("en-US", { style: "currency", currency: "USD" }),
  bitcoin: (ratio: number) => `${ratio.toFixed(5)} BTC`,
  whole,
  mining: (perSecond: number) => `${(perSecond / 1e9).toFixed(2)} GH/s`,
  /** What a payment of ordinary size costs: the lowest rate, in piconero for a byte, and the price of one XMR. */
  fee: (rate: number, usd: number) => {
    const cents = ((rate * PAYMENT) / 1e12) * usd * 100;
    return cents >= 99.5 ? `$${(cents / 100).toFixed(2)}` : cents >= 9.95 ? `${cents.toFixed(0)} cents` : cents >= 0.05 ? `${cents.toFixed(1)} cents` : "under 0.1 cents";
  },
};
/** One payment with a single input and its change weighs so much: TX_SHAPES[0] of the mempool page. */
export const PAYMENT = 1530;

/* ── how a thread stands ────────────────────────────────────────────────── */

/** `wait`: nothing has come yet, and nothing has failed. `old`: its last good answer stands. `none`: there never was one in this visit. */
export type State = "wait" | "good" | "old" | "none";
/** A feed or a thread, and when its last good answer is from; 0 without one. */
export interface Heard { state: State; at: number }
export interface Thread extends Heard { who: string }
export const WAIT: Heard = { state: "wait", at: 0 };

/** `wait` stands behind `old`, because a number that still waits for one of its feeds is a dash and not an old one. */
const WORSE: readonly State[] = ["good", "old", "wait", "none"];
/** A thread is as good as the worst feed that its number needs. A model needs none, so it cannot break. */
export function threadOf(k: number, feeds: Record<FeedId, Heard>): Thread {
  const all = NUMBERS[k].needs.map((id) => ({ ...feeds[id], who: (ENDS[END_OF[id]] as End).who! }));
  const state = WORSE[Math.max(0, ...all.map((f) => WORSE.indexOf(f.state)))], worst = all.filter((f) => f.state === state);
  return { state, at: worst.length ? Math.min(...worst.map((f) => f.at)) : 0, who: [...new Set(worst.map((f) => f.who))].join(" and ") };
}
export const isBroken = (t: Heard): boolean => t.state === "old" || t.state === "none";

/** How old an answer may be before its source counts as silent: some runs of the job behind it. */
export const LATE = { pools: HOUR / 2, code: 3 * HOUR, census: DAY, facts: 36 * HOUR };

/** What a feed that no hook of the site reads gave: the number, and when it was good. Null for an answer that cannot be used. */
export interface Given { value: string; at: number }
const given = (value: string, ...times: unknown[]): Given | null => { const at = Math.min(...times.map((t) => Date.parse(String(t)))); return at > 0 ? { value, at } : null; };

interface CensusAnswer { status: string; sampledAt?: string | null; partial?: boolean; split?: { clear: number; tor: number; total: number } }
/**
 * How many public nodes monero.fail lists, how many of them are on Tor, when it last looked at one, and whether it is
 * silent now. A whole list that is `stale` says so: our server asked and got no answer. On a list that it calls a
 * part, `stale` can also mean its own copy, handed out for half an hour without asking: that is as good as its time.
 * Before XMRIRISH-20261226-80 it called every list without I2P a part, and that is each one so far.
 */
export function readCensus(b: CensusAnswer | null): { nodes: number; tor: number; at: number; silent: boolean } | null {
  const { clear = 0, tor = 0, total = 0 } = b?.split ?? {}, at = Date.parse(b?.sampledAt ?? "");
  // without its open nodes or without those on Tor it is a part, and no count
  return b?.status !== "unavailable" && total && at > 0 && !(b!.partial && !(clear && tor)) ? { nodes: total, tor, at, silent: b!.status === "stale" && !b!.partial } : null;
}
interface PoolsAnswer { source: string; status: string; updatedAt: string; rows: [height: number, pool: string | null][]; claims: { status: string; updatedAt: string; rows: [height: number, hash: string, pool: string | null][] } }
/** How many of the last blocks SupportXMR found: those that its view key proves, and those on its own list where nothing else names a pool. */
export function readPools(b: Partial<PoolsAnswer> | null): Given | null {
  if (b?.source !== "blockattr" || b.status !== "live" || b.claims?.status !== "live" || !b.rows?.length || !Array.isArray(b.claims.rows)) return null;
  const listed = new Map(b.claims.rows.map(([height, , pool]) => [height, pool]));
  return given(`${b.rows.filter(([height, pool]) => (pool ?? listed.get(height)) === "supportxmr").length} of ${b.rows.length}`, b.updatedAt, b.claims.updatedAt);
}
interface CodeAnswer { source: string; status: string; polledAt: string; releases: { mainnet: { tag: string }[] } }
/** The newest release of Monero. */
export function readCode(b: Partial<CodeAnswer> | null): Given | null {
  const tag = b?.source === "codebase" && b.status === "live" ? b.releases?.mainnet?.[0]?.tag : undefined;
  return tag ? given(tag, b!.polledAt) : null;
}

export function age(at: number, now: number): string {
  const min = Math.max(0, Math.floor((now - at) / 60_000)), h = Math.floor(min / 60), d = Math.floor(h / 24);
  return min < 1 ? "under a minute old" : h < 1 ? `${min} min old` : h < 48 ? `${h} h old` : `${d} days old`;
}
/** The mark under an old number. It has no more room than its label. */
export const stale = (at: number, now: number): string => (now - at < 60_000 ? "STALE" : `STALE, ${age(at, now)}`);
/** 14:05 UTC, or with its day when that is not today. */
export const when = (at: number, now: number): string => (Math.floor(at / DAY) === Math.floor(now / DAY) ? "" : `${day(at)} ${new Date(at).getUTCFullYear()}, `) + `${time(at)} UTC`;

/** What broke, since when, and what the page shows meanwhile. "" for a thread that holds. Under the name of an end it need not say that name again. */
export function broke(t: Thread, now: number, under?: EndId): string {
  const what = `No good answer ${under && (ENDS[under] as End).who === t.who ? "" : `from ${t.who} `}since`;
  return t.state === "old" ? `${what} ${when(t.at, now)}. You see the last good one, ${age(t.at, now)}.`
    : t.state === "none" ? `${what} you opened this page. A dash until one comes.` : "";
}

/* ── the trips of a day ─────────────────────────────────────────────────── */

/** The jobs of vercel.json by the last word of their address, which no page asks. One that is not here has its address for a name. */
const JOBS: Record<string, [name: string, c: string]> = {
  record: ["Blocks of the chain", "#8CFFB8"],
  poolclaims: ["Claims of the pools", "#FF9A4A"],
  releases: ["Changes to this site", "#6FE8C4"],
  x: ["Posts of the developers", "#F5EFE6"],
  codebase: ["Monero’s own code", "#7FE8D0"],
  upgrade: ["Facts on the upgrade", "#B99BFF"],
};
const word = (path: string) => path.slice(path.lastIndexOf("/") + 1);
export interface Job { path: string; name: string; c: string; hours: number[]; minutes: number[]; trips: number; pace: string }

/** Which of the n minutes or hours a field of a schedule names: all, a step, a range, or a list of these. */
const named = (field: string, n: number): number[] => Array.from({ length: n }, (_, i) => i).filter((i) => field.split(",").some((one) => {
  const [range, step] = one.split("/"), [from, to = step ? n - 1 : from] = range === "*" ? [0, n - 1] : range.split("-").map(Number);
  return i >= from && i <= to && (i - from) % Number(step ?? 1) === 0;
}));

/** The jobs that run every day, the busiest first. */
export function jobsOf(crons: readonly { path: string; schedule: string }[]): Job[] {
  const known = Object.keys(JOBS), place = (path: string) => (known.indexOf(word(path)) + 1 || known.length + 1);
  return crons.flatMap(({ path, schedule }) => {
    const [m, h, ...day] = schedule.trim().split(/\s+/), minutes = named(m, 60), hours = named(h, 24), n = minutes.length, trips = n * hours.length;
    if (day.some((x) => x !== "*") || !trips) return [];
    const [name, c] = JOBS[word(path)] ?? [path, "#9FE8FF"], even = minutes.every((x, i) => !i || x - minutes[i - 1] === 60 / n);
    const pace = hours.length < 24 ? (trips === 1 ? "once a day" : `${trips} times a day`) : n === 60 ? "every minute" : n === 1 ? "every hour" : even ? `every ${60 / n} minutes` : `${n} times an hour`;
    return [{ path, name, c, hours, minutes, trips, pace }];
  }).sort((a, b) => b.trips - a.trips || place(a.path) - place(b.path));
}

/* ── the addresses that this page asks ──────────────────────────────────── */

/** What each one brings, where that comes from, and how long the server keeps an answer. */
export const LOOK: readonly [address: string, brings: string, from: string, kept: string][] = [
  ["/api/xmr/mempool", "Payments that wait", "Monero nodes", "3 s"],
  ["/api/xmr/fees", "What a payment pays", "Monero nodes", "3 s"],
  ["/api/xmr/tip", "The newest block", "Monero nodes", "10 s"],
  ["/api/xmr/network", "Hashrate, difficulty, size", "Monero nodes", "15 s"],
  ["/api/xmr/blocks?limit=100", "The last blocks", "Monero nodes", "15 s"],
  ["/api/coingecko?path=simple/price&ids=monero,bitcoin&vs_currencies=usd&include_24hr_change=true", "The price", "CoinGecko", "5 min"],
  ["/api/nodes", "Public nodes, counted", "monero.fail", "up to 30 min"],
  ["/api/feeds?src=blockattr", "Who found the last 240 blocks", "The pools themselves", "1 min"],
  ["/api/feeds?src=upgrade&part=fork", "Facts on the next upgrade", "Our daily checks", "15 min"],
  ["/api/feeds?src=codebase", "Releases of Monero", "GitHub", "5 min"],
  ["/api/releases?src=ledger", "Changes of this site", "GitHub", "5 min"],
  ["/api/status", "How many nodes are asked in turn", "This site", "not kept"],
];
/** An address up to its first &. The rest only says it more closely. */
export const short = (address: string): string => address.split("&")[0];
