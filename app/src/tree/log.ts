/* The log: what the record holds for the day shown. A recorded day has its own entries, an earlier one those of its month, and
   past the last recorded day there are none. */

import { isRepo, type Facts, type Merges } from "./facts.ts";
import { handleOf } from "./record.ts";
import { dateText, monthOf, MONTHS, yearOfMonth } from "./time.ts";
import {
  chatUrl, dayLines, dots, esc, kindOf, limbUrl, mergeName, mergeUrl, plural, tagUrl, upgradesUrl, type Line,
} from "./words.ts";

/** More of them stand in the tables under the tree. */
const ENTRIES = 40, CHANNELS = 5, MERGES = 60;
type Row = Partial<Line> & { mark: string; text: string };

export interface Log { head: string; note: string; rows: Row[] }

export function logOf(F: Facts, M: Merges, T: number): Log {
  const kind = kindOf(F, T), day = Math.floor(T), today = dateText(F.now);
  if (kind === "model") {
    return {
      head: `MODEL · <b>${dateText(day)}</b>`, rows: [],
      note: `Nothing is recorded after ${today}. What grows here is a model: every limb keeps its ${F.paceYear} pace, and no pull request, issue or message is invented. The next reading adds the next real days.`,
    };
  }
  if (kind === "rec") {
    const all = dayLines(F, day), talk = F.days[day - F.sea0].talk.slice(0, CHANNELS).map((id): Row => {
      const k = F.talk[id];
      return { mark: "talk", text: `${plural(k.n, "message")}, ${plural(k.nk, "person")}`, sub: `#${k.ch}`, url: chatUrl(k), go: `k:${id}` };
    });
    const rows: Row[] = all.slice(0, ENTRIES);
    if (all.length > ENTRIES) rows.push({ mark: "knot", text: `and ${all.length - ENTRIES} more that day, in the record below` });
    rows.push(...talk);
    if (!rows.length) rows.push({ mark: "year", text: "Nothing recorded for this day." });
    return { head: `Check-in · <b>${dateText(day)}</b>`, note: F.notes[day] ?? "", rows };
  }
  return { head: `Git history · <b>${MONTHS[(monthOf(day) + 3) % 12]} ${yearOfMonth(monthOf(day))}</b>`, note: "", rows: monthRows(F, M, monthOf(day)) };
}

function monthRows(F: Facts, M: Merges, m: number): Row[] {
  const rows: Row[] = [], within = (t: number): boolean => monthOf(Math.max(0, t)) === m, trunk = F.limbs[0].id;
  for (const u of F.upgrades) if (within(u.tt)) rows.push({ mark: "tag", text: `Network upgrade: ${u.name}`, sub: `${dateText(u.tt)} · ${u.sub}`, url: upgradesUrl(F), go: `u:${u.id}` });
  for (const L of F.limbs) {
    if (L.release || !isRepo(F.repos[L.id]) || !within(L.born)) continue;
    rows.push({ mark: "open", text: `${L.trunk ? "Genesis" : "A new limb"}: ${L.name}`, sub: `first commit ${dateText(L.born)}`, url: limbUrl(F, L), go: `l:${L.id}` });
  }
  for (const t of F.tags) if (within(t.tt)) rows.push({ mark: "tag", text: `Release tag ${t.t}`, sub: dots(dateText(t.tt), t.r && F.repos[t.r].name), url: tagUrl(F, t), go: `t:${t.id}` });
  const by = Object.entries(F.by).filter(([, months]) => months[m]).sort((a, b) => b[1][m][0] - a[1][m][0]);
  for (const [id, { [m]: [commits, merges] }] of by) {
    const L = F.limbs.find((x) => x.id === id)!;
    rows.push({ mark: "knot", text: plural(commits, "commit") + (merges ? `, ${plural(merges, "merge")} among them` : ""), sub: L.name, url: limbUrl(F, L), go: `l:${id}` });
  }
  const at: number[] = [];
  M.tm.forEach((t, i) => { if (within(t)) at.push(i); });
  const [n, title, who] = at.length ? [M.n, M.t, M.w].map((s) => s.split("\n")) : [];
  for (const i of at.slice(0, MERGES)) {
    const limb = F.limbs[M.limb[i]];
    rows.push({ mark: "merged", text: mergeName(n[i], title[i]), sub: dots(dateText(M.tm[i], false), handleOf(who[i]), limb.id !== trunk && limb.name), url: mergeUrl(F, limb.id, n[i]), go: `a:${i}` });
  }
  if (at.length > MERGES) rows.push({ mark: "year", text: `and ${at.length - MERGES} more merges that month, in the record below` });
  if (!rows.length) rows.push({ mark: "year", text: "No commits dated in this month." });
  return rows;
}

/** A row shows its thing on the tree, or, where there is none that can move, leads to its source. */
export const logRows = (rows: Row[], living: boolean): string => rows.map(({ mark, text, sub, who, url, go }) => {
  const words = `<span>${esc(text)}</span>${sub || who ? `<small>${esc(dots(sub, who))}</small>` : ""}`;
  return `<li class="${mark}">${
    go && living ? `<button data-go="${go}">${words}</button>` : url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${words}</a>` : `<p>${words}</p>`
  }</li>`;
}).join("");
