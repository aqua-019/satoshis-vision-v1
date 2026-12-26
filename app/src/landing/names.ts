/**
 * landing/names.ts — what the pages are called and where they are. The navigation says both (nav/ia.ts), so a page that gets
 * another name or another address there gets it here too. A page is asked for by the end of its address, and one that is not in
 * the navigation stops the build, because the static page cannot be made.
 */
import { IA, sectionLandingPath } from "@/nav/ia";
import { R } from "../../scripts/routes.mjs";

export interface Place {
  readonly name: string;
  readonly to: string;
}

const endOf = (address: string) => address.replace(/[?#].*$/, "").split("/").pop() ?? "";
const columns = IA.flatMap((s) => s.cols);
/** The sections stand first: the address of one is also the first page's in it. */
const places = [
  ...IA.map((s) => ({ name: s.label, to: sectionLandingPath(s), end: endOf(s.path) })),
  ...columns.flatMap((c) => c.items.map((i) => ({ name: i.l, to: i.p, end: endOf(i.p) }))),
];
const find = (end: string): Place | undefined => places.find((p) => p.end === end);
function place(end: string): Place {
  const found = find(end);
  if (!found) throw new Error(`landing: the navigation has no page whose address ends in "${end}"`);
  return found;
}

export const mempool = place("mempool");
export const live = place("live");
export const learn = place("learn");
export const updates = place("future");
export const journey = place("journey");
export const timeline = place("timeline");
export const origin = place("origin");
export const tech = place("tech");
export const legality = place("legality");
export const attacks = place("attacks");
export const simulate = place("sim");
export const node = place("node");
export const mine = place("mine");

/** The page of the Tree is built after this one. Until the navigation has it, its door leads to the section it will stand in. */
export const TREE = "tree";
export const tree: Place = find(TREE) ?? { name: `The ${TREE[0].toUpperCase()}${TREE.slice(1)}`, to: updates.to };

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const chaptersIn = columns.find((c) => c.items.some((i) => endOf(i.p) === "origin"))?.items.length ?? 0;
export const chapters = WORDS[chaptersIn] ?? String(chaptersIn);
export const simulators = columns.flatMap((c) => c.items).filter((i) => i.p.startsWith(`${R.LEARN_SIM}?`)).length;
