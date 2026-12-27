/* What the tables, the log and the boxes on the tree have in common: how a thing is called, how it is counted, and
   the address of its source. */

import { isRepo, type Commit, type Facts, type Item, type Limb, type TagMark, type Talk } from "./facts.ts";
import { handleOf } from "./record.ts";
import { dateText, isoOf, yearOf } from "./time.ts";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s: string | number): string => String(s).replace(/[&<>"]/g, (c) => ENTITIES[c]);

/** By hand: the browser's own takes a slow phone 70 ms the first time. */
export const fmt = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
const MANY: Record<string, string> = { leaf: "leaves", person: "people" };
export const plural = (n: number, one: string): string => `${fmt(n)} ${n === 1 ? one : MANY[one] ?? `${one}s`}`;
/** What there is of the parts, with a dot between them. */
export const dots = (...parts: (string | 0 | false | null | undefined)[]): string => parts.filter(Boolean).join(" · ");
export const hour = (h: number): string => `${String(h).padStart(2, "0")}:00`;

/** "1 Sep to 14 Dec 2026" */
export const spanText = (from: number, to: number): string => `${dateText(from, yearOf(from) !== yearOf(to))} to ${dateText(to)}`;
const NUMBERS = "no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
/** "five", and from twenty-one on "21" */
export const inWords = (n: number): string => NUMBERS[n] ?? String(n);
export const capital = (s: string): string => s[0].toUpperCase() + s.slice(1);

export const itemName = (it: Item): string => `${typeof it.n === "number" ? `#${it.n} ` : ""}${it.t || it.n}`;
/** "#1234" is a pull request, and anything else a commit. */
export const mergeName = (n: string, title: string): string => (n[0] === "#" ? `${n} ${title}` : title);

/* Addresses. Every one starts from an address in the record. */
const home = (F: Facts, id: string): string => F.repos[id]?.url ?? "";
const trunk = (F: Facts): string => home(F, F.limbs[0].id);
export const itemUrl = (F: Facts, it: Item): string =>
  it.url ?? (typeof it.n === "number" ? `${home(F, it.r)}/${it.k === "pr" ? "pull" : "issues"}/${it.n}` : it.h ? `${home(F, it.r)}/commit/${it.h}` : home(F, it.r));
export const mergeUrl = (F: Facts, limb: string, n: string): string => home(F, limb) + (n[0] === "#" ? `/pull/${n.slice(1)}` : `/commit/${n}`);
export const commitUrl = (F: Facts, o: Commit): string => `${home(F, o.r)}/commit/${o.h}`;
export const tagUrl = (F: Facts, t: Pick<TagMark, "t" | "r">): string => `${t.r ? home(F, t.r) : trunk(F)}/releases/tag/${encodeURIComponent(t.t)}`;
export const chatUrl = (k: Pick<Talk, "ch" | "d">): string => `https://libera.monerologs.net/${k.ch}/${isoOf(k.d).replaceAll("-", "")}`;
/** The project's own table of the days on which the whole network changed its rules. */
export const upgradesUrl = (F: Facts): string => `${trunk(F)}#scheduled-software-upgrades`;
/** The commits of some days on the trunk, first and last included. */
export const commitsUrl = (F: Facts, from: number, to: number): string => `${trunk(F)}/commits/master?since=${isoOf(from)}&until=${isoOf(to)}`;
/** A release line without a branch of its own leads to its last tag. */
export const limbUrl = (F: Facts, L: Limb): string => {
  const S = L.release;
  return !S ? home(F, L.id) : S.branch ? `${trunk(F)}/tree/${S.branch}` : tagUrl(F, { t: S.tags[S.tags.length - 1][0] });
};

/** One entry as the tables and the log show it: its mark, its text and source, what stands under it, whose it is,
    and its place on the tree. The places: D a day, i a twig, d a commit on a limb, t a tag, w a statement, k a day of
    chat, a an older merge, l a limb, g a root, r a rootlet. */
export interface Line { mark: string; text: string; url: string; sub: string; who?: string; go: string }

const DONE = { open: "Opened", merged: "Merged", closed: "Closed" };
export function dayLines(F: Facts, day: number): Line[] {
  return (F.days[day - F.sea0]?.list ?? []).map((x): Line => {
    if (x.ty === "out") {
      const o = F.out[x.out];
      return { mark: "out", text: o.name, url: o.url, sub: "Outside statement", go: `w:${o.id}` };
    }
    if (x.ty === "tag") {
      const t = F.tags[x.tag];
      return { mark: "tag", text: `Release tag ${t.t}`, url: tagUrl(F, t), sub: F.repos[t.r ?? F.limbs[0].id].name, go: `t:${t.id}` };
    }
    if ("direct" in x) {
      const o = F.directs[x.direct];
      return { mark: "commit", text: o.t, url: commitUrl(F, o), sub: F.repos[o.r].name, who: handleOf(o.w), go: `d:${o.id}` };
    }
    const it = F.items[x.it], repo = F.repos[it.r].name, name = itemName(it), base = { mark: x.ty, url: itemUrl(F, it), go: `i:${it.id}:${day}` };
    return "n" in x
      ? { ...base, text: `${plural(x.n, x.ty)} on ${name}`, sub: dots(repo, x.tx) }
      : { ...base, text: `${DONE[x.ty]}: ${name}`, sub: repo, who: handleOf(it.w ?? "") };
  });
}

/** What kind of day it is: from the git history, recorded by the daily checks, or past the last recorded one. A model's
    day begins after the last recorded day, which counts to its end. */
export const kindOf = (F: Facts, T: number): "git" | "rec" | "model" => (Math.floor(T) > Math.floor(F.now) ? "model" : T >= F.sea0 ? "rec" : "git");

/** The sums stop with the last recorded day. */
const counted = (F: Facts, T: number): number => Math.min(Math.floor(T), Math.floor(F.now));
/** All merges by the end of a day. */
export const mergesBy = (F: Facts, T: number): number => F.merges[counted(F, T)];
/** The commits of one repository by the end of a day, or of all. Before the season they are known only by month, so the words say `about`. */
export const commitsBy = (F: Facts, T: number, limb?: string): number =>
  (limb ? [F.commits[limb]] : Object.values(F.commits)).reduce((n, by) => n + (by?.[counted(F, T)] ?? 0), 0);
export const about = (F: Facts, T: number): string => (kindOf(F, T) === "git" ? "about " : "");

/** What stands under the title on a day: the date, its kind, and the sums by its end. */
export function dayHead(F: Facts, T: number): string {
  const kind = kindOf(F, T), limbs = F.limbs.filter((L) => isRepo(F.repos[L.id] ?? { from: 0 }) && Math.floor(L.born) <= T).length;
  const chip = { git: "Git history", rec: "Recorded day", model: `MODEL · ${F.paceYear} pace` }[kind];
  const b = (n: number, one: string): string => plural(n, one).replace(/^\S+/, "<b>$&</b>");
  return `<p class="t-now"><b>${dateText(T)}</b><span class="t-chip" data-kind="${kind}">${chip}</span></p><p class="t-tally">${dots(
    about(F, T) + b(commitsBy(F, T), "commit"), b(mergesBy(F, T), "merge"), b(limbs, "limb"),
    kind === "rec" && (Math.floor(T) > F.until.logs ? "chat not read" : `${b(F.days[Math.floor(T) - F.sea0].msg, "message")} that day`),
    kind === "model" && `counts stop at ${dateText(F.now)}`,
  )}</p>`;
}
