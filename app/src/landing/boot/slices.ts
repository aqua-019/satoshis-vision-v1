/** landing/boot/slices.ts — does long work in slices of a few milliseconds, one piece after the other, so that the page answers in between. */

/** So long a slice may be, in milliseconds. A piece of work yields far more often than that and is asked for the time each time. */
const SLICE_MS = 6;

export interface Slices {
  /** Resolves with what the work returns, and never if the slices are stopped before. */
  readonly run: <T>(work: Generator<void, T>) => Promise<T>;
  readonly stop: () => void;
}

export function slices(): Slices {
  const queue: { work: Generator<void, unknown>; done: (value: never) => void; failed: (why: unknown) => void }[] = [];
  const wire = new MessageChannel();
  let asked = false;
  const ask = () => {
    if (asked || !queue.length) return;
    asked = true;
    wire.port2.postMessage(0);
  };
  wire.port1.onmessage = () => {
    asked = false;
    const until = performance.now() + SLICE_MS;
    while (queue.length && performance.now() < until) {
      const { work, done, failed } = queue[0];
      try {
        const step = work.next();
        if (!step.done) continue;
        done(step.value as never);
      } catch (why) {
        failed(why);
      }
      queue.shift();
    }
    ask();
  };
  return {
    run: (work) =>
      new Promise((done, failed) => {
        queue.push({ work, done, failed });
        ask();
      }),
    stop: () => {
      queue.length = 0;
      wire.port1.close();
    },
  };
}
