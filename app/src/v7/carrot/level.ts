/** The levels of access as the door shows them. The picture and the card beside it both count from here. */
import { sees, type Sees } from "../protocols/lib/sees";
import type { Tier } from "../protocols/lib/today";

/** Seconds for each level while all of them take turns, and the second of the still. */
export const TURN = 6, STILL = 8;
/** The slot, the keyhole, the glass, the open door. */
const LOOK: Record<Sees, number> = { makes: 0, finds: 1, receives: 1, sees: 2, spends: 3 };

/** For each level what the door does. -1: it stays shut. */
export interface Levels { readonly looks: readonly number[] }
export const looksOf = (tiers: readonly Tier[]): number[] => (tiers.length ? tiers.map((t) => { const s = sees(t); return s ? LOOK[s] : -1; }) : [0, 1, 2, 3]);
/** The level whose turn it is. */
export const levelAt = (t: number, n: number): number => Math.floor((t % (TURN * n)) / TURN);
