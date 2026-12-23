/**
 * moneromempool/who.ts — who mined a block, and how sure that is (MM-4,
 * XMRIRISH-20261222-36).
 *
 * Pure, like `model.ts`. Everything here comes from `/api/feeds?src=blockattr`:
 * `rows` say what a view key proves and which blocks have the form P2Pool builds,
 * `claims.rows` what the pools' own lists hold and what P2Pool's side chain proves.
 *
 * A POOL'S OWN WORD IS A CLAIM. It never gets the mark of a proof, nor a word of it.
 *
 * ONLY THE FIELDS NAMED HERE ARE TAKEN FROM THE ANSWER. `claims.sources` is not
 * among them, not even for its addresses: what P2Pool's observers answer there holds
 * private keys. The pools' view keys are not in the feed, and a field that nobody
 * expected would not get past the parser either.
 */

import { fI } from "./model.ts";

export const ATTR_FIELDS: readonly string[] = Object.freeze(["height", "pool", "evidence", "wallet", "outputs", "tags", "nonce", "mm", "rv"]);
export const CLAIM_FIELDS: readonly string[] = Object.freeze(["height", "hash16", "pool", "how", "at"]);

/** The names are never read more often than this, not even when a reader comes back to the page again and again. */
export const NAMES_GAP_S = 60;
/** How often the names are read once the newest block has one. */
export const NAMES_EVERY_S = 300;
/** An older answer is no answer: one round, and three missed minutes after it. */
export const NAMES_MAX_AGE_S = NAMES_EVERY_S + 180;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isPos = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const sameFields = (f: unknown, want: readonly string[]): boolean => Array.isArray(f) && f.length === want.length && f.every((x, i) => x === want[i]);

/* ── the feed ──────────────────────────────────────────────────────────── */

export interface Pool {
  name: string;
  /** Its own page: the registry's link to it, else its site. */
  page: string | null;
  address: string | null;
}
const P2POOL = "p2pool";

const HOST_RX = /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;
const ADDRESS_RX = /^[1-9A-HJ-NP-Za-km-z]{95}$/;
function poolOf(p: Record<string, unknown>): Pool | null {
  if (typeof p.name !== "string" || !p.name) return null;
  const source = typeof p.source === "string" && /^https:\/\/[^\s"'<>]+$/.test(p.source) ? p.source : null;
  return {
    name: p.name,
    page: source ?? (typeof p.site === "string" && HOST_RX.test(p.site) ? `https://${p.site}` : null),
    address: typeof p.address === "string" && ADDRESS_RX.test(p.address) ? p.address : null,
  };
}

interface AttrRow {
  pool: string | null;
  evidence: "viewkey" | "shape" | null;
  /** How many outputs the block's own transaction has: its payouts. */
  outputs: number;
}
interface ClaimRow {
  /** The block it is about: the first 16 characters of its hash. */
  hash16: string;
  pool: string | null;
  how: "list" | "sidechain" | "disputed";
}
export interface Names {
  rows: ReadonlyMap<number, AttrRow>;
  /** The lowest height with a row: one below it will not get any. */
  from: number;
  /** Null when this half is out: then nobody can say that no pool claims a block. */
  claims: ReadonlyMap<number, ClaimRow> | null;
  pools: ReadonlyMap<string, Pool>;
}

/** Null when the feed is not `live` or its fields are not the ones above. A malformed row is dropped alone. */
export function parseNames(raw: unknown): Names | null {
  if (!isObj(raw) || raw.status !== "live" || !sameFields(raw.fields, ATTR_FIELDS) || !Array.isArray(raw.rows)) return null;
  const said = isObj(raw.claims) ? raw.claims : null;

  // P2Pool has no wallet, so it is not in the registry, and the half that names it can be out
  const pools = new Map<string, Pool>([[P2POOL, { name: "P2Pool", page: "https://p2pool.io", address: null }]]);
  const add = (list: unknown): string[] => {
    const own: string[] = [];
    for (const p of Array.isArray(list) ? list : []) {
      const pool = isObj(p) && typeof p.id === "string" && !pools.has(p.id) ? poolOf(p) : null;
      if (!pool) continue;
      pools.set(p.id, pool);
      own.push(p.id);
    }
    return own;
  };
  const registry = add(raw.registry);
  add(said?.pools);

  const rows = new Map<number, AttrRow>();
  for (const r of raw.rows) {
    if (!Array.isArray(r) || r.length !== ATTR_FIELDS.length || !isPos(r[0]) || !isPos(r[4])) continue;
    const [height, pool, evidence, , outputs] = r;
    if (evidence === "viewkey" ? registry.includes(pool) : evidence === "shape" ? pool === P2POOL : evidence === null && pool === null) {
      rows.set(height, { pool, evidence, outputs });
    }
  }

  let claims: Map<number, ClaimRow> | null = null;
  if (said?.status === "live" && sameFields(said.fields, CLAIM_FIELDS) && Array.isArray(said.rows)) {
    claims = new Map();
    for (const r of said.rows) {
      if (!Array.isArray(r) || r.length !== CLAIM_FIELDS.length || !isPos(r[0])) continue;
      const [height, hash16, pool, how] = r;
      if (typeof hash16 !== "string" || !/^[0-9a-f]{16}$/.test(hash16)) continue;
      if (how === "list" ? pool !== P2POOL && pools.has(pool) : how === "sidechain" ? pool === P2POOL : how === "disputed" && pool === null) {
        claims.set(height, { hash16, pool, how });
      }
    }
  }
  return { rows, from: rows.size ? Math.min(...rows.keys()) : 0, claims, pools };
}

/** The last answer, and when it came. Null before the first. */
export type HeldNames = { feed: Names | null; at: number } | null;
const fresh = (held: HeldNames, now: number): Names | null => (held && now - held.at <= NAMES_MAX_AGE_S ? held.feed : null);

/* ── the judgement ─────────────────────────────────────────────────────── */

/**
 * Strongest first. The first five say something about the block, and of them only
 * `disputed` names nobody. `unread`: no row yet. `old`: below the first row, so there
 * will be none. `out`: a feed that is needed to say anything did not answer, or not
 * with what it should.
 */
export type Evidence = "viewkey" | "sidechain" | "list" | "disputed" | "shape" | "nobody" | "unread" | "old" | "out";
export interface Who {
  how: Evidence;
  /** Null when no pool is named. */
  pool: Pool | null;
  /** The number of payouts; null without a row. */
  outputs: number | null;
}

/**
 * Who mined `height`, by the strongest thing that is said about it.
 *
 * THE ORDER is the server's own (api/_claims-core.js). A weaker word never takes a
 * stronger one's place, so a block that a view key proves stays proven when a list
 * claims it as well. And a list that claims a block of P2Pool's form makes it
 * `disputed`: a form is no proof, so then no pool is named.
 *
 * `hash` is what the page has for that height. A claim on another block says nothing
 * about this one.
 */
export function whoMined(held: HeldNames, now: number, height: number, hash: string | null): Who {
  const f = fresh(held, now);
  const row = f?.rows.get(height);
  if (!f || !row) return { how: f ? (height < f.from ? "old" : "unread") : held ? "out" : "unread", pool: null, outputs: null };
  const by = (how: Evidence, id: string | null = null): Who => ({ how, pool: (id && f.pools.get(id)) || null, outputs: row.outputs });
  const c = f.claims?.get(height);
  if (row.evidence === "viewkey") return by("viewkey", row.pool);
  if (c && (!hash || hash.toLowerCase().startsWith(c.hash16))) return by(c.how, c.pool);
  if (row.evidence === "shape") return by("shape", row.pool);
  return by(f.claims ? "nobody" : "out");
}

/** Whether to read the names again: the newest block has none, or five minutes have passed. `asked`: when they were last asked for. */
export const namesDue = (held: HeldNames, newest: { height: number; hash: string } | null, now: number, asked: number): boolean =>
  now - asked >= NAMES_GAP_S && (!held || !newest || now - held.at >= NAMES_EVERY_S || !whoMined(held, now, newest.height, newest.hash).pool);

/* ── the words ─────────────────────────────────────────────────────────── */

/** A pip with a tick, one with its left half filled, a hollow one, a dashed grey ring: they differ in shape, not only in colour. */
export type Mark = "proof" | "claim" | "form" | "none";
export interface WhoWords {
  mark: Mark | null;
  /** Under the slab: the pool, `unattributed`, or an em-dash. */
  name: string;
  /** In the slab's label. */
  label: string;
  /** Beside the name: how it is known. */
  how: string;
  /** The sentence under it. */
  say: string;
}

export function whoWords({ how, pool }: Who): WhoWords {
  const name = pool?.name ?? "unattributed";
  const none = (say: string, label = name): WhoWords => ({ mark: "none", name, label, how: "", say });
  const unknown = (say: string): WhoWords => ({ mark: null, name: "—", label: `miner: ${say}`, how: "", say });
  switch (how) {
    case "viewkey":
      return { mark: "proof", name, label: `mined by ${name}, proven by view key`, how: "proven · view key", say: "" };
    case "sidechain":
      return {
        mark: "proof",
        name,
        label: `mined by ${name}, proven by its side chain`,
        how: "proven · side chain",
        say: `The key and the root that ${name} publishes for this block both fit it.`,
      };
    case "list":
      return { mark: "claim", name, label: `claimed by ${name}`, how: "claimed · the pool's own list", say: `${name} lists this block as its own. Nothing on the block proves it.` };
    case "shape":
      return {
        mark: "form",
        name,
        label: `${name}, inferred from the block's form`,
        how: "inferred · its form",
        say: `It has the form ${name} builds. The proof usually follows within ten minutes.`,
      };
    case "disputed":
      return none("More than one pool has a claim to this block, so none is named.", `${name}, more than one pool has a claim to it`);
    case "nobody":
      return none("No pool has a claim to it. A name can come minutes or hours after the block, and some miners publish nothing.");
    case "old":
      return unknown("the recorded names do not go back that far");
    case "out":
      return unknown("the recorded names are unavailable");
    default:
      return unknown("not looked at yet");
  }
}

/** `740 payouts` */
export const payoutWords = (n: number): string => `${fI(n)} payout${n === 1 ? "" : "s"}`;

/** What the marks mean, for the ribbon's legend. */
export const MARK_WORDS: readonly (readonly [Mark, string])[] = [
  ["proof", "proven"],
  ["claim", "the pool's own claim"],
  ["form", "inferred from its form"],
  ["none", "no pool named"],
];
