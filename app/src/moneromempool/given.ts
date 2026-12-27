/**
 * moneromempool/given.ts — the node's record of a transaction, field by field and as it
 * came (MM-6a, XMRIRISH-20261224-43).
 *
 * Pure, like `model.ts`. `parseChainTx` in `track.ts` takes from the same answer what the page
 * works with, and leaves out what it cannot use. Here nothing is left out that a field holds,
 * and nothing is worked out: what the answer does not say is null.
 */

import { isObj } from "./model.ts";

export interface Given {
  version: number | null;
  /** `rct_type` */
  type: number | null;
  bytes: number | null;
  /** Piconero. */
  fee: number | null;
  /** `unlock_time`: 0 for none. */
  lock: number | null;
  inputs: readonly { image: string | null; size: number | null; offsets: readonly number[] }[];
  outputs: readonly { key: string | null; tag: string | null }[];
  /** In hex. */
  extra: string | null;
}

const num = (v: unknown): number | null => (typeof v === "number" ? v : null);
/** The server says `""` where the node named none. */
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const all = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.map((x) => (isObj(x) ? x : {})) : []);

/** The fields of `/api/xmr/tx/<id>`. */
export function givenOf(raw: unknown): Given {
  const r = isObj(raw) ? raw : {};
  return {
    version: num(r.version),
    type: num(r.rct_type),
    bytes: num(r.blob_size),
    fee: num(r.fee),
    lock: num(r.unlock_time),
    inputs: all(r.inputs).map((x) => ({ image: str(x.key_image), size: num(x.ring_member_count), offsets: Array.isArray(x.key_offsets) && x.key_offsets.every((o) => num(o) !== null) ? x.key_offsets : [] })),
    outputs: all(r.outputs).map((x) => ({ key: str(x.stealth_key), tag: str(x.view_tag) })),
    extra: str(r.extra_hex),
  };
}
/** The answer itself. */
export const textOf = (raw: unknown): string => JSON.stringify(raw, null, 2);
