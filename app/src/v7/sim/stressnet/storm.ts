/**
 * Three days of blocks in a steady wind of payments that all pay the same fee. The picture, the drawing, the
 * figures and the words of the Wind tunnel come out of one run.
 */
import { penalty, rules } from "./facts";
import { FREE, fees, loss, room } from "./rules";

/** Three days, with 30 blocks in an hour. */
export const BLOCKS = 2160, HOUR = 30;
/** The median counts for 50 times that of the last 100,000 blocks at most, and three days do not move that one from 300 kB. */
const CEILING = 50 * FREE;
/** Minutes from which on it is a wait. What is left over for less than this gets into the next block. */
const WAITS = 1.5;

/** Payments a minute at one of the 101 places of the slider: 10 at the left end, and 3,000 at the right one. */
export const rate = (at: number): number => 10 * 300 ** (at / 100);

/** One block: its bytes, how many minutes the oldest payment waits that it leaves behind, the median before it, and the part of the reward that is lost. */
export interface Block { size: number; wait: number; median: number; lost: number }

/** `kb` is the size of a payment, and `fee` the number of the one that all of them pay, from 0. */
export function storm(perMinute: number, kb: number, fee: number): Block[] {
  const { blocks: n } = rules, each = kb * 1000, last = new Array<number>(n).fill(0), sorted = [...last], out: Block[] = [];
  let queue = 0;
  for (let i = 0; i < BLOCKS; i++) {
    const median = Math.min(Math.max(FREE, (sorted[n / 2 - 1] + sorted[n / 2]) / 2), CEILING);
    queue += perMinute * 2 * each;
    const size = Math.min(queue, room(fees(median)[fee], median));
    queue -= size;
    // it takes the place of the oldest of the hundred
    sorted.splice(sorted.indexOf(last[i % n]), 1);
    last[i % n] = size;
    let k = 0;
    while (k < n - 1 && sorted[k] < size) k++;
    sorted.splice(k, 0, size);
    out.push({ size, wait: queue / (perMinute * each), median, lost: loss(size, median) });
  }
  return out;
}

/** 392 kB, 1.2 MB, 30 MB. */
export const bytes = (b: number): string => (b < 999_500 ? `${Math.round(b / 1000)} kB` : `${(b / 1e6).toFixed(b < 9.95e6 ? 1 : 0)} MB`);
/** A wait, from its minutes. */
export const waits = (m: number): string => (m < WAITS ? "the next block" : m < 89.5 ? `${Math.round(m)} minutes` : m < 2880 ? `${(m / 60).toFixed(m < 597 ? 1 : 0)} hours` : `${(m / 1440).toFixed(1)} days`);
/** Payments a minute, as exact as such a wind can be told: 87, 140, 1,250. */
export const about = (r: number): number => { const step = r < 100 ? 1 : r < 1000 ? 10 : 50; return Math.round(r / step) * step; };
/** The size of a payment in kB out of a figure like "7.6 kB", or null. */
export const kB = (says = ""): number | null => +(/^(?:about )?(\d+(?:\.\d+)?) kB$/.exec(says)?.[1] ?? 0) || null;

/** What the three days come to, in figures and in the words of the card. `gone` is the block from which on nobody waits. `often` is how many payments come in a minute, in words. */
export function sum(blocks: readonly Block[], often: string) {
  let largest = 0, longest = 0, lost = 0, gone = 0, peak = 0, full = 0;
  blocks.forEach((b, i) => {
    largest = Math.max(largest, b.size); lost = Math.max(lost, b.lost);
    if (b.wait > longest) { longest = b.wait; peak = i + 1; }
    if (b.wait >= WAITS) gone = i + 1;
    if (!full && b.size >= penalty.most * CEILING) full = i + 1;
  });
  const hours = (n: number) => (n < 1.5 * HOUR ? "an hour" : `${Math.round(n / HOUR)} hours`);
  const [says, why] = !gone
    ? largest > 1.1 * FREE
      ? ["The blocks grow with it.", `${often} payments a minute are more than ${bytes(FREE)} a block, and the fees pay for the room. Nobody has to wait.`]
      : ["It fits.", `${often} payments a minute go into blocks of the usual size. Nobody has to wait${largest > FREE ? "" : ", or to pay more"}.`]
    : gone < BLOCKS
      ? ["The queue goes away.", `At first it is too much. The fees make it worth while to build larger blocks, and after ${hours(gone)} everybody gets in at once.`]
      : peak < BLOCKS
        ? ["The queue stays.", `It gets longer for ${hours(peak)}. Then more payments go into a block than come, but after three days it is still there.`]
        : ["The queue gets longer.", full
          ? `After ${hours(full)} the blocks have grown to ${bytes(largest)}, and the rules allow no more so soon. The payments wait, whatever they pay.`
          : `At this fee the blocks grow too slowly to catch up. After three days they have ${bytes(largest)}. The payments wait, or they pay more.`];
  return { largest, longest, lost, gone, says, why };
}
/** The blocks, and what they come to. */
export interface Run { blocks: Block[]; all: ReturnType<typeof sum> }
