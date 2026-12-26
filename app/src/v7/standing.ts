/**
 * One part of the daily facts for a page: `fork`, `protocols`, `versions` or `sizes`.
 *
 * It begins with the copy that is built into the site, so the static file of a page has the facts in it. Once the page stands,
 * the site's own server is asked for that part, and its answer takes the place of the copy if it was checked later. Any other
 * answer, and none at all, changes nothing. What neither of them has is null.
 *
 * Its text is only ever shown as text. Two parts can come from two states of the facts for a while, so a page that sets one
 * against the other compares `useCheckedAt` of both.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import type { Fact, Tone } from "@/updates/facts";
// the query keeps the rest of the file out of the page: see files.d.ts
import * as built from "@/updates/snapshot/updates.json?standing";

type Links = readonly string[];

/** As api/_updates-core.js checks them before it answers. */
export interface Facts {
  readonly fork: {
    readonly set: boolean; readonly date: string | null; readonly height: number | null; readonly label: string; readonly text: string;
    readonly points: readonly Fact[]; readonly href: string;
  };
  readonly protocols: readonly {
    readonly id: "fcmp" | "seraphis" | "jamtis" | "carrot" | "cuprate"; readonly state: string; readonly tone: Tone; readonly when: string;
    readonly line: string; readonly now: string; readonly links: Links;
    readonly figures: readonly { readonly id: string; readonly name: string; readonly value: string; readonly note: string; readonly links: Links }[];
    readonly parts: readonly { readonly name: string; readonly length: number; readonly text: string }[];
    readonly tiers: readonly { readonly name: string; readonly can: string; readonly cannot: string }[];
  }[];
  readonly versions: readonly {
    readonly id: "monero" | "p2pool" | "xmrig" | "monero-node" | "superbrain" | "superpay" | "monerospace" | "superstress" | "superatomic";
    readonly name: string; readonly value: string; readonly on: string; readonly note: string; readonly links: Links;
  }[];
  /** In GB. */
  readonly sizes: { readonly full: number; readonly pruned: number; readonly on: string; readonly note: string; readonly links: Links };
}
type Part = keyof Facts;
type Standing = { readonly [P in Part]: { readonly of: Facts[P] | null; readonly checkedAt: string } };

/** Taken apart, because the build warns of `built.versions` as long as the file has no such key. */
const { checkedAt, fork, protocols, versions, sizes } = built;
const copy = <T,>(of?: T) => ({ of: of ?? null, checkedAt });
const COPY: Standing = { fork: copy(fork), protocols: copy(protocols), versions: copy(versions), sizes: copy(sizes) };
/** Written out, because `api/_tests/verify-addresses.mjs` asks the server for each address that it can read here. */
const ADDRESS: Readonly<Record<Part, string>> = {
  fork: "/api/feeds?src=upgrade&part=fork",
  protocols: "/api/feeds?src=upgrade&part=protocols",
  versions: "/api/feeds?src=upgrade&part=versions",
  sizes: "/api/feeds?src=upgrade&part=sizes",
};
const LISTS: readonly Part[] = ["protocols", "versions"];
const AGAIN_MS = 15 * 60_000;

/** Kept while the site is open, so the next page begins with the newest that was seen. */
let standing = COPY;
const asked: { [P in Part]?: number } = {};
const listeners = new Set<() => void>();
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

async function ask(part: Part) {
  if (Date.now() - (asked[part] ?? -Infinity) < AGAIN_MS) return;
  asked[part] = Date.now();
  const answer = await getJSON<{ status: string; facts: ({ schema: number; checkedAt: string } & Partial<Facts>) | null }>(ADDRESS[part]);
  const facts = answer?.status === "live" ? answer.facts : null, of = facts?.[part], was = standing[part];
  if (facts?.schema !== 1 || typeof of !== "object" || of === null || Array.isArray(of) !== LISTS.includes(part)) return;
  if (!(Date.parse(facts.checkedAt) > (was.of === null ? 0 : Date.parse(was.checkedAt)))) return;
  standing = { ...standing, [part]: { of, checkedAt: facts.checkedAt } };
  listeners.forEach((f) => f());
}

function usePart<P extends Part>(part: P): Standing[P] {
  const now = React.useSyncExternalStore(listen, () => standing[part], () => COPY[part]);
  React.useEffect(() => { void ask(part); }, [part]);
  return now;
}

/** The part as it stands, or null. */
export const useStanding = <P extends Part>(part: P): Facts[P] | null => usePart(part).of;
/** When it was checked last. */
export const useCheckedAt = (part: Part): string => usePart(part).checkedAt;
