/** What the daily facts say of Jamtis, for the river on Home and for its lantern on the Timeline page. */
import { tieOf } from "../../protocols/lib/ties.ts";

/** 1: the developers lean to it for the next fork. 2: it comes with it. 0: nothing ties the two. Null: the facts do not settle that. */
export type Tie = 0 | 1 | 2 | null;
export interface Jamtis {
  readonly tie: Tie;
  /** What it is, and how far it has come. */
  readonly line: string;
  readonly state: string;
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
/** `protocols` is that part of the facts as it came. */
export function jamtisOf(protocols: unknown): Jamtis {
  const rows = (Array.isArray(protocols) ? protocols : []).filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null);
  const of = rows.map((p) => [p.id, { when: text(p.when), tone: p.tone === "done" || p.tone === "lean" ? p.tone : "open" }]), own = rows.find((p) => p.id === "jamtis");
  return { tie: tieOf("jamtis", { of: Object.fromEntries(of) }), line: text(own?.line), state: text(own?.state) };
}
