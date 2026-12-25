/**
 * moneromempool/address.ts — what the page's address names, and what becomes of it when something is opened or closed
 * (MM-6a, XMRIRISH-20261224-43).
 *
 * Pure, like `model.ts`. `Inspector.tsx` reads the address, and is the only place that writes it.
 *
 * A BLOCK THAT IS OPENED STANDS IN THE ADDRESS, AND A TRANSACTION THAT IS OPENED NEVER DOES. An address outlives the
 * page: the browser keeps it, and it is shared without a thought. One that came with a transaction in it keeps that until
 * the transaction is closed or something else is opened, and loses it then. The next block is not named either: tomorrow
 * it is another one.
 *
 * THE BACK BUTTON CLOSES A BLOCK, so opening one adds an entry to the history, which carries the page's own mark. The
 * entry before it is the same page without a block. From block to block that entry changes and none is added. A block
 * that is closed in another way takes the page back over its entry, so none is left that does nothing.
 */

import { R } from "../../scripts/routes.mjs";
import type { Open } from "./bits";

export type Named = { kind: "tx"; id: string } | { kind: "block"; height: number } | null;
/** What of `location` counts. */
export interface Address {
  pathname: string;
  search: string;
  hash: string;
}

const TX_PATH = new RegExp(`^${R.LIVE_MEMPOOL}/tx/([^/]+)/?$`, "i");
const OWN_KEYS = ["tx", "block"];

/** What an address names. A transaction goes before a block, in the path before the key, and what is malformed is not there. */
export function namedIn({ pathname, search }: Address): Named {
  const keys = new URLSearchParams(search);
  const id = [TX_PATH.exec(pathname)?.[1], keys.get("tx")].find((x) => /^[0-9a-f]{64}$/i.test(x ?? ""));
  if (id) return { kind: "tx", id: id.toLowerCase() };
  const block = keys.get("block") ?? "";
  return /^\d{1,8}$/.test(block) ? { kind: "block", height: Number(block) } : null;
}

/** The same address with that block in it, or with nothing. Every other key stays as it was written. */
export function addressOf({ search, hash }: Address, height: number | null): string {
  const keys = search
    .slice(1)
    .split("&")
    .filter((part) => part && !OWN_KEYS.some((k) => new URLSearchParams(part).has(k)));
  if (height !== null) keys.push(`block=${height}`);
  return R.LIVE_MEMPOOL + (keys.length ? `?${keys.join("&")}` : "") + hash;
}

export const isNamed = (named: Named, open: Open | null): boolean =>
  !!named && (named.kind === "tx" ? open?.kind === "tx" && open.id === named.id : open?.kind === "block" && open.height === named.height);

/**
 * `add`: a new entry with the block, marked. `set`: this entry gets the block. `clear`: this entry loses what it names.
 * `back`: one entry back.
 */
export type Step = "add" | "set" | "clear" | "back";
/** What is to be done, in this order, so that an address that names `named` says what is open. `marked`: its entry was added by the page. */
export function stepsTo(named: Named, marked: boolean, open: Open | null): readonly Step[] {
  if (isNamed(named, open)) return [];
  // where the id in the address is this block's own hash, its height takes the place of it
  if (open?.kind === "block") return named?.kind === "block" || (named && named.id === open.hash) ? ["set"] : named ? ["clear", "add"] : ["add"];
  return !named ? [] : marked ? ["back"] : ["clear"];
}
