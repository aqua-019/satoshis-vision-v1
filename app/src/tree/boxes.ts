/* What each part of the picture stands for: the box that opens beside it. The same box is read out when a thing is picked. */

import { isRepo, K, KL, type Facts, type Item, type Limb, type Merges } from "./facts.ts";
import type { Shape } from "./geometry.ts";
import type { Thing } from "./pick.ts";
import { handleOf } from "./record.ts";
import { dateOf, dateText, YEAR, yearOf, yearStart } from "./time.ts";
import {
  about, chatUrl, commitsBy, commitsUrl, commitUrl, dots, esc, fmt, hour, itemName, itemUrl, kindOf, limbUrl, mergeUrl, plural, tagUrl, upgradesUrl,
} from "./words.ts";

/** Everything in it is plain text but `means`, which has words in bold. */
export interface Box {
  /** a class, for the colour at its side */
  look: string;
  kind: string; state?: [look: string, word: string];
  title: string; lines: string[]; hours?: number[];
  told?: [when: string, words: string];
  means: string;
  link?: [url: string, name: string];
}
/** How much it says: as an example beside the whole tree, under the pointer, or picked. */
export type Detail = 0 | 1 | 2;

/** How many of these moments have come by a day. */
export const count = (when: Float32Array, T: number): number => {
  let from = 0, to = when.length;
  while (from < to) {
    const mid = (from + to) >> 1;
    if (when[mid] <= T) from = mid + 1;
    else to = mid;
  }
  return from;
};
export const stateOf = (it: Item, T: number): "open" | "merged" | "closed" => (it.st && T >= it.tE! ? it.st : "open");

export function openBoxes(F: Facts, M: Merges, S: Shape) {
  const check = `At the ${dateText(F.now, false)} check`, trunk = F.limbs[0], nameOf = (id: string): string => F.repos[id].name;
  let merges: Record<"n" | "t" | "w", string[]> | undefined;

  function item(it: Item, T: number, detail: Detail): Box {
    const state = stateOf(it, T), pr = it.k === "pr", merged = state === "merged", noun = { pr: "pull request", issue: "issue", gist: "gist", mr: "funding proposal" }[it.k];
    const commits = count(S.commits[it.id], T), comments = count(S.comments[it.id], T), acks = merged ? it.acks ?? [] : [];
    const parts = [
      commits && `<b>${plural(commits, "bead")}</b> = ${plural(commits, "commit")}`, comments && `<b>${plural(comments, "leaf")}</b> = ${plural(comments, "comment")}`,
      acks.length && `<b>${plural(acks.length, "leaf")}</b> = ${plural(acks.length, "reviewer")}`,
    ].filter(Boolean).join(", ");
    const lines = [dots(nameOf(it.r), handleOf(it.w))], story = F.story[`${it.r}:${it.n}`], known = acks.map(handleOf).filter(Boolean);
    if (detail) lines.push(it.git ? it.ot : `Opened ${it.ot}`, state !== "open" && it.en ? it.en : "", it.git && known.length ? `Reviewed by ${known.join(", ")}` : "");
    return {
      look: pr ? state : state === "open" ? "issue" : "closed", kind: `${pr ? "Twig" : "Dotted twig"} · ${noun}`, state: [state, state === "open" && it.draft ? "draft" : state],
      title: itemName(it), lines, told: detail === 2 && story ? [check, story] : undefined,
      means: (parts ? parts + (it.git ? ", from git." : ", as the checks recorded.") : `<b>${pr ? "Solid twig" : "Dotted twig"}</b> = ${noun}.${it.named ? " Its commits and comments were not read, so none are drawn." : ""}`)
        + { open: "", merged: " The orange bead at its tip is the merge. From here it cools to amber and stays.", closed: " Closed twigs fade and leave nothing." }[state]
        + (it.o === null && it.named ? " Its opening date was not read, so its length is nominal." : ""),
      link: [itemUrl(F, it), it.k === "gist" ? "Gist" : it.k === "mr" ? "Proposal" : "GitHub"],
    };
  }

  function limb(L: Limb, T: number, detail: Detail): Box {
    const line = L.release;
    if (line) {
      const alive = T < line.last + 400;
      return {
        look: "tag", kind: "Bough · release line", state: alive ? ["open", "maintained"] : ["closed", "dormant"], title: L.name,
        lines: [dots(`${plural(line.tags.filter((t) => t[1] <= T).length, "tag")} so far`, `first ${dateText(line.first)}`, T > line.last && `latest ${dateText(line.last)}`)],
        means: "<b>A bough</b> grows from the first tag of a release line to its latest, and each tag is a pale ring. A line that gets no more tags stops growing.",
        link: [limbUrl(F, L), "GitHub"],
      };
    }
    const own = F.repos[L.id], repo = isRepo(own), days = Math.floor(T) - Math.floor(L.born), commits = commitsBy(F, T, L.id);
    const told: Box["told"] = own.note ? ["Note", own.note] : L.trunk ? ["How it grows", "Each year lays a new sheath of fibres over the whole trunk, one fibre for every six commits. So the base holds every year at once, and the tip holds only this one. Nothing already drawn ever moves."] : undefined;
    return {
      look: "limb", kind: L.trunk ? "Trunk · repository" : repo ? "Limb · repository" : "Sapling · not a repository", title: own.name,
      lines: [own.role, dots(`${repo ? "First commit" : "First read"} ${dateText(L.born)}`, days >= YEAR ? `${(days / YEAR).toFixed(1)} years` : plural(Math.max(1, days), "day"), commits && `${about(F, T)}${plural(commits, "commit")} by ${kindOf(F, T) === "model" ? dateText(F.now) : "the day shown"}`)],
      told: detail === 2 ? told : undefined,
      means: `<b>Length</b> = time, ${L.trunk ? K : KL} units a year. ${
        L.trunk ? "A limb leaves the trunk at the height of its first commit." : repo ? `It left the trunk at the height of ${dateText(L.born)}.` : "It stands in the soil beside the tree because the checks read it, but it is not part of Monero’s code."}`,
      link: own.url ? [own.url, new URL(own.url).hostname === "github.com" ? "GitHub" : "GitLab"] : undefined,
    };
  }

  const kinds: Record<Thing["ty"], (x: Thing, T: number, detail: Detail) => Box> = {
    b: (x, T, detail) => item(F.items[x.id], T, detail),
    l: (x, T, detail) => limb(F.limbs[x.id], T, detail),
    n({ id }, _T, detail) {
      merges ??= { n: M.n.split("\n"), t: M.t.split("\n"), w: M.w.split("\n") };
      const limb = F.limbs[M.limb[id]], n = merges.n[id], days = M.dur[id], [end, commits] = [M.tm[id], M.nc[id]], start = end - Math.max(0.6, days);
      return {
        look: "merged", kind: "Twig · pull request", state: ["merged", "merged"], title: `${n[0] === "#" ? `${n} ` : ""}${merges.t[id] || "A merge"}`,
        lines: [dots(limb.name, handleOf(merges.w[id])), ...(detail ? [`First commit ${days < 1 ? "the same day" : dateText(start)}`, `Merged ${dateText(end)}`] : [])],
        means: `<b>${plural(Math.min(commits, 12), "bead")}</b> = ${plural(commits, "commit")}, from git. Its length is the ${days < 1 ? "day" : plural(Math.round(days), "day")} from first commit to merge. The orange bead at its tip is the merge.`,
        link: [mergeUrl(F, limb.id, n), "GitHub"],
      };
    },
    k({ id }, _T, detail) {
      const talk = F.talk[id], meeting = F.meet.find(([weekday, ch, h]) => weekday === dateOf(talk.d).getUTCDay() && ch === talk.ch && talk.hrs[h] > 20), note = F.notes[talk.d];
      return {
        look: "talk", kind: "Motes · chat messages", title: `${plural(talk.n, "message")} from ${plural(talk.nk, "person")}`,
        lines: [dots(`#${talk.ch}`, dateText(talk.d)), detail ? dots(`Busiest hour ${hour(talk.pk)} UTC`, meeting?.[3]) : ""], hours: detail ? talk.hrs : undefined, told: detail === 2 && note ? ["That day", note] : undefined,
        means: "<b>One mote</b> = one message. Height is the day, angle is the hour, and the ring it sits in is the channel. Only counts are read here, never the words.",
        link: [chatUrl(talk), "Chat log"],
      };
    },
    y({ id }, _T, detail) {
      const { y } = F.hoops[id], within = (t: number): boolean => yearOf(Math.max(0, t)) === y, tags = F.tags.filter((t) => within(t.tt)).length, authors = F.authors[y];
      const upgrades = F.upgrades.filter((u) => within(u.tt)).map((u) => u.name), born = F.limbs.filter((L) => isRepo(F.repos[L.id] ?? { from: 0 }) && within(L.born)).map((L) => L.name);
      return {
        look: "year", kind: `Hoop · 1 January ${y}`, title: `${y}${y === F.nowYear ? ", so far" : ""}`,
        lines: [
          `${trunk.name}: ${plural(F.years[trunk.id][y] ?? 0, "commit")}, ${fmt(F.trunkMerges[y] ?? 0)} of them merges${authors ? `, by ${plural(authors, "author")}` : ""}`,
          ...(detail ? [dots(tags ? plural(tags, "release tag") : "No release tags", ...upgrades), born.length ? `New: ${born.join(", ")}` : ""] : []),
        ],
        means: `<b>A hoop</b> marks each new year. The wood between this hoop and the next grew in ${y}, and that year’s sheath also runs all the way down to the roots.`,
        link: [commitsUrl(F, yearStart(y), yearStart(y + 1) - 1), "GitHub"],
      };
    },
    r({ id }) {
      const root = F.roots[id];
      return {
        look: "root", kind: "Rootlet · source", title: root.name, lines: [dots(F.groups[root.g].name, root.sub)],
        means: "<b>One rootlet</b> = one source the daily checks read. A pulse runs up from the roots each time a day is added.", link: root.url ? [root.url, "Source"] : undefined,
      };
    },
    g({ id }, _T, detail) {
      const group = F.groups[id];
      return {
        look: "root", kind: `Root · ${plural(group.kids.length, "source")}`, title: group.name, lines: [group.sub, detail ? group.kids.map((k) => F.roots[k].name).join(" · ") : ""],
        means: "<b>Roots</b> = what is read at each daily check-in. Nothing reaches the tree that did not come up through one of them.",
      };
    },
    t({ id }, _T, detail) {
      const tag = F.tags[id], note = F.tagNotes[tag.t];
      return {
        look: "tag", kind: "Ring · release tag", title: tag.t, lines: [dots(`Tagged ${dateText(tag.tt)}`, tag.r ? nameOf(tag.r) : `release-${tag.k}`)], told: detail === 2 && note ? [check, note] : undefined,
        means: "<b>Pale ring</b> = a tagged release at that point in time.", link: [tagUrl(F, tag), "GitHub"],
      };
    },
    d({ id }) {
      const commit = F.directs[id];
      return {
        look: "commit", kind: "Bead · commit", title: commit.t, lines: [dots(nameOf(commit.r), handleOf(commit.w)), `${dateText(commit.tt)} · straight to the main line`],
        means: "<b>A bead on the limb itself</b> = a commit made without a pull request.", link: [commitUrl(F, commit), "GitHub"],
      };
    },
    u({ id }) {
      const upgrade = F.upgrades[id];
      return {
        look: "upg", kind: "Gold hoop · network upgrade", title: upgrade.name, lines: [dateText(upgrade.tt), upgrade.sub],
        means: "<b>Gold hoop</b> = a day the whole network changed its rules together.", link: [upgradesUrl(F), "GitHub"],
      };
    },
    w({ id }, _T, detail) {
      const said = F.out[id];
      return {
        look: "out", kind: "Arc · weather", title: said.name, lines: [dateText(said.tt)], told: detail ? ["What it says", said.sub] : undefined,
        means: "<b>Pale arc</b> = a dated statement from outside the project. It hangs beside the tree at the height of its day, because the tree grew through it.", link: [said.url, "Source"],
      };
    },
    c: (x) => event(x, "commit", (n, told) => ["Bead · commit", told || plural(n, "commit"), "", "<b>Each bead</b> = one commit, where the twig had got to that day."]),
    v: (x) => event(x, "comment", (n, told) => ["Leaf cluster · conversation", `${plural(n, "comment")} in one day`, told, "<b>Leaves that share a node</b> = comments answering each other."]),
    m: (x) => event(x, "comment", (_n, told) => ["Leaf · comment", told || "A comment", "", "<b>Each leaf</b> = one comment, lit at its tip."]),
  };
  function event({ id, ev }: Thing, look: string, say: (n: number, told: string) => [kind: string, title: string, line: string, means: string]): Box {
    const it = F.items[id], [day, , n, told] = it.ev![ev!], [kind, title, line, means] = say(n, told ?? "");
    return { look, kind, title, lines: [line, `on ${itemName(it)} · ${nameOf(it.r)}`, dateText(day)], means, link: [itemUrl(F, it), "Source"] };
  }

  return {
    /** Past the last recorded day a box says so: what it shows stands as it was then, or grows by the model. */
    of(x: Thing, T: number, detail: Detail): Box & { model: boolean } {
      return { ...kinds[x.ty](x, T, detail), model: kindOf(F, T) === "model" };
    },
    html({ kind, state, title, lines, hours, told, means, link, model }: Box & { model: boolean }, detail: Detail): string {
      const [, no, name] = /^(#\d+) (.*)$/s.exec(title) ?? [, "", title], most = Math.max(1, ...(hours ?? []));
      return `<p class="k"><span>${esc(kind)}</span>${state ? `<i class="${state[0]}">${state[1]}</i>` : ""}${model ? '<i class="model">MODEL</i>' : ""}</p>`
        + `<p class="t">${no && `<code>${no}</code> `}${esc(name)}</p>${lines.filter(Boolean).map((line) => `<p>${esc(line)}</p>`).join("")}`
        + (hours ? `<div class="hrs" aria-hidden="true">${hours.map((n) => `<i style="height:${Math.max(4, Math.round((n / most) * 100))}%"${n ? "" : ' class="none"'}></i>`).join("")}</div><p class="hx" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>24 UTC</span></p>` : "")
        + (told ? `<p class="s"><b>${told[0]}</b>${esc(told[1])}</p>` : "")
        + `<p class="v">${means}</p>${link && detail === 2 ? `<a href="${esc(link[0])}" target="_blank" rel="noopener noreferrer">${link[1]}</a>` : ""}`;
    },
    words: ({ kind, state, title, lines, told, means, model }: Box & { model: boolean }): string =>
      [`${kind}${state ? `, ${state[1]}` : ""}${model ? ", MODEL" : ""}`, title, ...lines, ...(told ?? []), means.replace(/<[^>]+>/g, "")].filter(Boolean).join(". ").replace(/\.\./g, "."),
  };
}
export type Boxes = ReturnType<typeof openBoxes>;
