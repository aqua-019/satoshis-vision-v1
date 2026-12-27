/**
 * The rule of The new engine, without React: which proof answers which question, and what stands still when
 * the one behind the first question is to be changed. The words of the card follow from it.
 */
import { clsag } from "./facts";
import { within } from "./words";

/** What every payment has to answer. */
export const QUESTIONS = ["Is the coin on the chain?", "Is it yours, and unspent?", "Does it add up?"] as const;
/** So many coins a ring shows, and one of them is the real one. */
export const RING = 16;
/** So many seconds the one piece stands still when somebody wants to change a part of it. */
export const STILL_S = 4;

/** The questions that each proof answers. */
export const PROOFS = { one: [[0, 1, 2]], three: [[0], [1], [2]] };
export type Kind = keyof typeof PROOFS;

/** The questions without an answer while the proof behind question `q` is being changed. */
export const stopped = (kind: Kind, q = 0): readonly number[] => PROOFS[kind].find((p) => p.includes(q))!;

export interface Engine {
  kind: Kind;
  /** A proof about the whole chain has taken the place of the ring. */
  changed: boolean;
  /** How often somebody wanted to change the one piece since it last ran. While this is not 0, it stands still. */
  tries: number;
}
export const FIRST: Engine = { kind: "three", changed: false, tries: 0 };

export const choose = (e: Engine, kind: Kind): Engine => (kind === e.kind ? { ...e, tries: 0 } : { ...FIRST, kind });
/** The first part is to be changed: that works where nothing else hangs on its proof. A second time, the old one comes back. */
export const change = (e: Engine): Engine => (stopped(e.kind).length > 1 ? { ...e, tries: e.tries + 1 } : { ...e, changed: !e.changed });

/** What the card says. `state` is that of Seraphis in the daily facts. */
export function card(e: Engine, state?: string): { head: string; text: string; score: string } {
  if (e.kind === "one") {
    const score = `${clsag.name}, in use since ${clsag.day.slice(0, 4)}`;
    return e.tries
      ? { head: "It stands still.", text: "All three jobs hang on one signature. Whoever wants to change one of them has to build a new engine.", score }
      : { head: "One piece.", text: "Today’s ring signature answers three questions at once: is the coin on the chain, is it yours, does it add up.", score };
  }
  const now = state ? ` · ${within(state)}` : "";
  return e.changed
    ? { head: "One part changed, two still run.", text: `The ring of ${RING} is gone, and a proof about the whole chain stands in its place. The other two never noticed.`, score: `every coin on the chain${now}` }
    : { head: "Three parts on one shaft.", text: "Seraphis answers each question with a proof of its own. A better one can take the place of the old one.", score: `1 of ${RING}${now}` };
}

/** What the scene is told: 1 for three parts, for another first one, and for standing still. */
export const picture = (e: Engine) => ({ sep: +(e.kind === "three"), big: +e.changed, jam: +(e.tries > 0) });
