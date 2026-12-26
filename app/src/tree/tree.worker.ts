/* The Tree's worker. It fetches the record, checks it, keeps it and answers questions about it: what the page shows of it, and
   the tree's own shape, which takes a second or more to make. So the page answers its reader all the while. */

import { factsOf } from "./facts.ts";
import { readRecord } from "./record.ts";
import { mergesTable, wordsOf } from "./tables.ts";

const record = fetch("/tree/record.json").then(async (r) => {
  if (!r.ok) throw new Error(`record.json: the server answered ${r.status}`);
  return factsOf(readRecord(await r.json()));
});
record.catch(() => {}); // every answer below says so itself

const answers = {
  facts: async () => (await record).facts,
  merges: async () => (await record).merges,
  words: async () => {
    const { facts, merges } = await record;
    return wordsOf(facts, merges);
  },
  year: async (year: number) => {
    const { facts, merges } = await record;
    return mergesTable(facts, merges, year);
  },
};
export type Answers = { [K in keyof typeof answers]: Awaited<ReturnType<(typeof answers)[K]>> };
export type Question = [id: number, want: keyof Answers, ...details: number[]];
export type Answer = [id: number, answer: unknown, failed?: string];

const page = self as unknown as { onmessage: ((e: MessageEvent<Question>) => void) | null; postMessage(answer: Answer, transfer?: Transferable[]): void };
page.onmessage = ({ data: [id, want, ...details] }) => {
  (answers[want] as (...details: number[]) => Promise<unknown>)(...details).then(
    (answer) => page.postMessage([id, answer]),
    (e: unknown) => page.postMessage([id, null, e instanceof Error ? e.message : String(e)]),
  );
};
