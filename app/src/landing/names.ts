/**
 * landing/names.ts — what the pages are called and where they are. The navigation says both (nav/ia.ts), so a page that gets
 * another name or another address there gets it here too. A page is asked for by its id and a word of the header by its key, and one
 * that is not in the navigation stops the build, because the static page cannot be made.
 */
import { IA, PAGES } from "@/nav/ia";
import { SIMULATORS } from "@/nav/simulators";

export interface Place {
  readonly name: string;
  readonly to: string;
}

function place(what: string, found: { name: string; to: string } | undefined): Place {
  if (!found) throw new Error(`landing: the navigation has no ${what}`);
  return found;
}
const page = (id: string) => place(`page "${id}"`, PAGES.filter((p) => p.id === id).map((p) => ({ name: p.l, to: p.p }))[0]);
const word = (key: string) => place(`word "${key}"`, IA.filter((s) => s.key === key).map((s) => ({ name: s.label, to: s.path }))[0]);

export const live = word("live");
export const learn = word("learn");
export const updates = word("updates");
export const mempool = page("mempool");
export const journey = page("journey");
export const timeline = page("timeline");
export const origin = page("origin");
export const tech = page("tech");
export const legality = page("legality");
export const attacks = page("attacks");
export const simulate = page("simulators");
export const tree = page("tree");
export const node = page("node");
export const mine = page("mine");

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const chaptersIn = IA.find((s) => s.key === "learn")?.cols[0]?.items.length ?? 0;
export const chapters = WORDS[chaptersIn] ?? String(chaptersIn);
export const simulators = SIMULATORS.length;
