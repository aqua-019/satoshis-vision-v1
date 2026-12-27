/**
 * Who gets a seat in the next block, who waits outside, and for how long. It counts whole payments, so that
 * those who sit and those who wait are as many as came. The mockup counts parts of them, and rounds.
 */
import { FREE, fees, room } from "../stressnet/rules";

/**
 * The last blocks: the bytes of an ordinary payment, which part of them pays which of the four fees (the lowest
 * first), payments and bytes in a block, and how many blocks. `day` is when that was read, null for today.
 */
export interface Blocks { by: number; mix: readonly number[]; now: number; taken: number; of: number; day: string | null }

/** As it was on 26 Dec 2026. The page opens with it, and what no feed answers stays like that. */
export const THEN: Blocks & { fee: readonly number[]; price: number } = {
  by: 2327, mix: [0.663, 0.138, 0.19, 0.009], now: 34, taken: 34 * 2327, of: 240, day: "2026-12-26", fee: fees(FREE), price: 396.57,
};

/** The last 240 rows of /api/feeds?src=blockfees, summed up. Null when that is no answer, or none that a hall can be made of. */
export function read(raw: unknown, now: number): Blocks | null {
  const { status, updatedAt, fields, rows } = (raw ?? {}) as { status?: unknown; updatedAt?: string; fields?: unknown[]; rows?: unknown[][] };
  const at = Date.parse(updatedAt ?? "");
  if (status !== "live" || !Array.isArray(fields) || !Array.isArray(rows) || !at) return null;
  const is = ["txs", "bytes", "n0", "n1", "n2", "n3"].map((f) => fields.indexOf(f));
  const good = rows.slice(-240).map((r) => is.map((i) => r?.[i] as number)).filter((r) => r.every((x) => Number.isInteger(x) && x >= 0) && r[0] === r[2] + r[3] + r[4] + r[5]);
  const [txs, bytes, ...n] = is.map((_, i) => good.reduce((sum, r) => sum + r[i], 0)), by = bytes / txs;
  if (!(by > 0 && by < FREE / 2)) return null;
  return {
    by, mix: n.map((k) => k / txs), now: Math.max(1, Math.round(txs / good.length)), taken: bytes / good.length, of: good.length,
    day: now - at < 864e5 ? null : new Date(at).toISOString().slice(0, 10),
  };
}

/** So many payments come at a place of the slider: from as many as usual up to 1,200. */
export const come = (at: number, now: number): number => (at ? Math.round(now * (Math.max(1200, 2 * now) / now) ** (at / 100)) : now);

/** `n` payments at the four fees, by the mix. The next one always goes where most is missing, so when more come, no fee gets fewer. */
function crowd(n: number, mix: readonly number[]): number[] {
  const all = [0, 0, 0, 0], lacks = (l: number) => mix[l] / (2 * all[l] + 1);
  for (let i = 0; i < n; i++) all[[1, 2, 3].reduce((k, l) => (lacks(l) > lacks(k) ? l : k), 0)]++;
  return all;
}

/** Who sits: the highest fee first, and each of the four up to the size of a block at which it is no longer worth what the miner loses. */
function seat(all: readonly number[], most: readonly number[]): number[] {
  const sit = [0, 0, 0, 0];
  for (let l = 3, k = 0; l >= 0; l--) k += sit[l] = Math.min(all[l], Math.max(0, most[l] - k));
  return sit;
}

/** A rush lasts 30 blocks, one hour, and you come after ten of them. After it as many come as usual. After five days nobody counts any more. */
export const RUSH = 30, COME = 10, END = 3600;

/** What costs the miner nothing: 300 kB, or what the last blocks took. If that is more, the room has grown already, and as many as usual fit in. */
export const free = ({ by, now, taken }: Blocks): number => Math.max(FREE, taken, now * by);

/** The hall when `n` payments come for each block of a rush, and you are one of them and pay the fee `pay`, 0 to 3. */
export function hall(n: number, pay: number, blocks: Blocks, fee: readonly number[]) {
  const { by, mix, now } = blocks, M = free(blocks), fit = (size: number) => Math.floor(size / by + 1e-6);
  const most = fee.map((f) => fit(room(f, M))), rush = crowd(n, mix), calm = crowd(now, mix), all = [...rush];
  // one of them is yours, also where nobody else pays like you
  if (!all[pay]) { all[all.indexOf(Math.max(...all))]--; all[pay] = 1; }
  const sit = seat(all, most), out = all.map((k, l) => k - sit[l]), queue = [0, 0, 0, 0];

  // block by block, until all who are before you are in: those who came earlier, and half of those who came with you and pay the same
  let wait: number | null = null, before = Infinity;
  for (let b = 0; b < COME + END && wait === null; b++) {
    if (b === COME) before = queue[pay] + Math.ceil(all[pay] / 2);
    (b === COME ? all : b < RUSH ? rush : calm).forEach((k, l) => { queue[l] += k; });
    seat(queue, most).forEach((k, l) => { queue[l] -= k; if (l === pay) before -= k; });
    if (before <= 0) wait = b - COME + 1;
  }

  const seats = fit(M), sum = (list: number[]) => list.reduce((a, b) => a + b, 0), above = (list: number[]) => sum(list.slice(pay + 1));
  const sits = sum(sit);
  return {
    n, seats, sit, out, sits, waits: sum(out), wait, more: Math.max(0, sits - seats),
    /** Would the lowest fee get in as well? */
    easy: n <= most[0],
    /** Does anybody pay more than you? */
    dearer: above(all) > 0,
    /** The room, in kB. */
    kb: Math.round(Math.max(M, sits * by) / 1000),
    /** Your seat, counted from the front, or your place outside, and -9 where you are not. */
    me: wait === 1 ? above(sit) + Math.floor(sit[pay] * 0.45) : -9, mq: wait === 1 ? -9 : above(out) + Math.floor(out[pay] / 2),
  };
}
export type Hall = ReturnType<typeof hall>;

/** What the card says. `nf` writes a number. */
export function card({ n, seats, waits, wait, more, easy, dearer }: Hall, nf: (n: number) => string): readonly [says: string, why: string] {
  const paid = more ? ` The fees have even paid for ${more === 1 ? "one more seat" : `${nf(more)} more seats`}.` : "";
  if (!waits) return ["There is room for all.", `${n === 1 ? "1 payment wants" : `${nf(n)} payments want`} in, and there are ${nf(seats)} seats.${paid}${easy ? " The lowest fee gets one as fast as the highest." : ""}`];
  if (wait === 1) return ["You are in.", `The seats go to those who pay most. ${waits === 1 ? "1 is" : `${nf(waits)} are`} left outside for now.${paid}`];
  return [
    "You wait outside.",
    `Others pay ${dearer ? "more" : "as much and came before you"}, and they are seated first. Your turn ${wait === null ? "does not come in the next five days" : wait > RUSH - COME ? "comes when it gets quieter" : "comes while the crowd is still there"}.`,
  ];
}

/** A fee in XMR: with two digits that count, or with five behind the point where that is shorter. */
export const xmr = (x: number): string => { const e = Math.floor(Math.log10(x)); return x.toFixed(Math.max(0, Math.min(1 - e, 5), -e)); };
export const usd = (x: number): string => (x >= 0.995 ? `$${x.toFixed(2)}` : x < 0.0005 ? "under 0.1 cents" : `${x < 0.0995 ? (x * 100).toFixed(1) : Math.round(x * 100)} cents`);
/** How long so many blocks take, at two minutes each. */
export const time = (blocks: number): string => (blocks < 45 ? `${blocks * 2} min` : blocks < 1440 ? `${(blocks / 30).toFixed(1)} hours` : `${(blocks / 720).toFixed(1)} days`);
/** A part of all in words, before "chose". */
export const part = (x: number): string => (!x ? "nobody" : x === 1 ? "everybody" : x < 0.005 ? "fewer than 1 of 100" : x >= 0.995 ? "more than 99 of 100" : `${Math.round(x * 100)} of 100`);
