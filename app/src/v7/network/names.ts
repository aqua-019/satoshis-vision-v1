/**
 * Who found a block, and how sure that is. The rules are those of the Mempool page
 * (moneromempool/who.ts): the strongest thing that is said about a block counts, and a pool's own word
 * is a claim and never a proof. This page has three marks for it, and no fourth.
 */
import { columns, live, stays } from "./day";

export type Mark = "proven" | "claimed" | "none";
export interface Pool { id: string; name: string; page: string | null }
export interface Found { mark: Mark; pool: Pool | null }

export interface Names {
  rows: ReadonlyMap<number, { pool: string | null; evidence: string | null }>;
  claims: ReadonlyMap<number, { hash16: string; pool: string | null; how: string }>;
  pools: ReadonlyMap<string, Pool>;
  /** The lowest height that was looked at. */
  from: number;
}

const P2POOL: Pool = { id: "p2pool", name: "P2Pool", page: "https://p2pool.io" };
const https = (v: unknown): string | null => (typeof v === "string" && /^https:\/\/[^\s"'<>]+$/.test(v) ? v : null);
const text = (v: unknown): v is string => typeof v === "string" && v !== "";

/** `/api/feeds?src=blockattr`. Null when it is not live, or not the answer that this page knows. */
export function parseNames(raw: unknown): Names | null {
  const got = live(raw) ? columns(raw, ["height", "pool", "evidence"]) : null;
  if (!got?.length) return null;
  const said = raw as { registry?: unknown; claims?: { pools?: unknown } };
  const pools = new Map([[P2POOL.id, P2POOL]]);
  for (const list of [said.registry, said.claims?.pools]) for (const p of Array.isArray(list) ? list : []) {
    if (text(p?.id) && text(p.name) && !pools.has(p.id)) pools.set(p.id, { id: p.id, name: p.name, page: https(p.source) ?? (text(p.site) ? https(`https://${p.site}`) : null) });
  }
  const rows = new Map(got.flatMap(([h, pool, evidence]) => (Number.isSafeInteger(h) ? [[h as number, { pool: text(pool) ? pool : null, evidence: text(evidence) ? evidence : null }] as const] : [])));
  const claimed = live(said.claims) ? columns(said.claims, ["height", "hash16", "pool", "how"]) : null;
  const claims = new Map((claimed ?? []).flatMap(([h, hash16, pool, how]) => (Number.isSafeInteger(h) && text(hash16) && text(how) ? [[h as number, { hash16, pool: text(pool) ? pool : null, how }] as const] : [])));
  return rows.size ? { rows, claims, pools, from: Math.min(...rows.keys()) } : null;
}

/** As `joined` in day.ts does it for rows. */
export function joinedNames(old: Names | null, next: Names): Names {
  const keep = stays(next.from), both = <T,>(a: ReadonlyMap<number, T>, b: ReadonlyMap<number, T>) => new Map([...[...a].filter(([h]) => keep(h)), ...b]);
  return old ? { ...next, rows: both(old.rows, next.rows), claims: both(old.claims, next.claims), from: Math.min(next.from, ...[...old.rows.keys()].filter(keep)) } : next;
}

const NOBODY: Found = { mark: "none", pool: null };

/**
 * A block that nobody has looked at yet, one that has only the form of P2Pool's, one that two pools
 * claim and one that nobody does: none of them gets a name here. A claim is about one block, so when
 * the hash is known the two have to agree.
 */
export function foundBy(n: Names | null, h: number, hash: string | null): Found {
  const row = n?.rows.get(h), claim = n?.claims.get(h);
  if (!n || !row) return NOBODY;
  const by = (mark: Mark, id: string | null): Found => { const pool = id ? n.pools.get(id) : undefined; return pool ? { mark, pool } : NOBODY; };
  if (row.evidence === "viewkey") return by("proven", row.pool);
  if (!claim || (hash && !hash.toLowerCase().startsWith(claim.hash16))) return NOBODY;
  // a list that names P2Pool says nothing: P2Pool has no list of its own, only its side chain
  return claim.how === "sidechain" ? by("proven", claim.pool) : claim.how === "list" && claim.pool !== P2POOL.id ? by("claimed", claim.pool) : NOBODY;
}

/** The colours that the page was approved with. The colour goes with the pool and not with its place in the row. */
const HUES: Record<string, string> = {
  supportxmr: "#FF9A4A", hashvault: "#FFD25E", moneroocean: "#6FD8FF", xmrpoolEu: "#C4F0FF", p2pool: "#2BD673",
  kryptex: "#B99BFF", nanopool: "#FF7A9E", c3pool: "#8CFFB8", skypool: "#DCCBFF",
};
export const UNKNOWN_HUE = "#6B665F";
/** A pool that came later has the colour of the text, and its name beside it as every other. */
export const hueOf = (p: Pool | null): string => (p ? HUES[p.id] ?? "#F5EFE6" : UNKNOWN_HUE);

export interface Share { pool: Pool | null; marks: Mark[] }
/** The blocks by who found them, most first, and those that nobody is known for at the end. The marks add up to the blocks. */
export function shares(found: readonly Found[]): Share[] {
  const by = new Map<string, Share>();
  for (const f of found) {
    const id = f.pool?.id ?? "", s = by.get(id);
    if (s) s.marks.push(f.mark); else by.set(id, { pool: f.pool, marks: [f.mark] });
  }
  return [...by.values()].map((s) => ({ ...s, marks: s.marks.sort((a, b) => +(b === "proven") - +(a === "proven")) }))
    .sort((a, b) => +!a.pool - +!b.pool || b.marks.length - a.marks.length || (a.pool?.name ?? "").localeCompare(b.pool?.name ?? "", "en"));
}
