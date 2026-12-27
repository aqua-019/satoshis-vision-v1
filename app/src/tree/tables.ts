/* What the page says from the record, as HTML: the four tables under the tree, and the sentences of the rest of the page
   that hold a figure or a date. The prerenderer writes it into the static page. The worker makes the same for a reader who
   comes from another page of the site. The page's script has none of it. */

import type { Facts, Merges } from "./facts.ts";
import { grown } from "./facts.ts";
import { handleOf } from "./record.ts";
import type { Words } from "./slots.ts";
import { dateOf, dateText, isoOf, monthOf, MONTHS, monthStart, YEAR, yearOf, yearOfMonth, yearStart } from "./time.ts";
import {
  capital, chatUrl, commitsBy, commitsUrl, dayHead, dayLines, dots, esc, fmt, hour, inWords, itemName, itemUrl, limbUrl, mergeName, mergesBy, mergeUrl, plural, spanText, type Line,
} from "./words.ts";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Shows the thing on the tree. The stylesheet keeps it out of sight until there is a tree that can move. */
const arrow = (go: string): string => `<button class="go" data-go="${go}" aria-label="Show on the tree"></button>`;
const out = (url: string, text: string): string => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
const RECORD = "/tree/record.json";
const entry = ({ mark, text, url, sub, who, go }: Line): string =>
  `<li class="${mark}">${url ? out(url, text) : `<span>${esc(text)} <i>no public page</i></span>`}${sub || who ? `<small>${esc(dots(sub, who))}</small>` : ""}${go ? arrow(go) : ""}</li>`;
const list = (lines: Line[]): string => (lines.length ? `<ul class="rl">${lines.map(entry).join("")}</ul>` : "");
/** A rail on the left with a name and a count, and what belongs to it on the right. */
const band = (at: string, name: string, count: string, body: string, go = ""): string =>
  `<article class="band"${at}><div class="bl"><h4>${name}</h4><p>${count}</p>${go ? arrow(go) : ""}</div><div class="bd">${body}</div></article>`;
const fold = (at: string, name: string, line: string, body: string, bar = ""): string =>
  `<details class="fold"${at}><summary><b>${name}</b><span>${line}</span>${bar}</summary><div>${body}</div></details>`;
const heading = (name: string, line: string): string => `<h3>${name} <small>${line}</small></h3>`;
const sum = (a: number[]): number => a.reduce((s, v) => s + v, 0);
/** "Twelve years", the whole ones since the genesis block */
const age = (F: Facts): string => `${capital(inWords(Math.floor(F.now / YEAR)))} years`;

function dayBand(F: Facts, day: number): string {
  const d = F.days[day - F.sea0], iso = isoOf(day), note = F.notes[day];
  const talk = d.talk.map((id): Line => {
    const k = F.talk[id];
    return { mark: "talk", text: `#${k.ch}: ${plural(k.n, "message")}, ${plural(k.nk, "person")}`, url: chatUrl(k), sub: `busiest ${hour(k.pk)} UTC`, go: `k:${id}` };
  });
  const lines = [...dayLines(F, day), ...talk];
  return band( // the page comes on the last recorded day: it is marked as ./follow.ts marks each
    ` id="day-${iso}" data-day="${day}"${day === Math.floor(F.now) ? ' aria-current="date"' : ""}`, `<a href="#day-${iso}">${dateText(day)}</a>`,
    dots(WEEKDAYS[dateOf(day).getUTCDay()], d.mg && plural(d.mg, "merge"), day > F.until.logs ? "chat not read" : plural(d.msg, "message")),
    (note ? `<p>${esc(note)}</p>` : "") + (list(lines) || `<p class="note">Nothing recorded for this day. ${out(commitsUrl(F, day, day), "Its commits on GitHub")}</p>`), `D:${day}`,
  );
}

function daysTable(F: Facts): string[] {
  const today = Math.floor(F.now), parts = [heading("Day by day", `${spanText(F.sea0, today)} · the recorded season`)];
  for (let last = today; last >= F.sea0; ) {
    const from = Math.max(F.sea0, monthStart(monthOf(last))), bands: string[] = [];
    for (let day = last; day >= from; day--) bands.push(dayBand(F, day));
    const month = F.days.slice(from - F.sea0, last - F.sea0 + 1);
    if (last === today) parts.push(...bands);
    else {
      parts.push(fold(
        ` data-month="${monthOf(from)}"`, monthName(monthOf(from), true),
        dots(plural(sum(month.map((d) => d.mg)), "merge"), plural(sum(month.map((d) => d.msg)), "message"), plural(month.length, "day")), bands.join(""),
      ));
    }
    last = from - 1;
  }
  return parts;
}

const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthName = (m: number, long = false): string => `${(long ? LONG : MONTHS)[(m + 3) % 12]} ${yearOfMonth(m)}`;

/** How many merges are listed in each month. */
function listedBy(F: Facts, M: Merges): number[] {
  const n = new Array<number>(F.months).fill(0);
  for (const t of M.tm) n[monthOf(t)]++;
  for (const it of F.items) if (it.listed) n[monthOf(it.tE!)]++;
  return n;
}

function yearsTable(F: Facts, M: Merges): string[] {
  const listed = listedBy(F, M), repos = F.limbs.filter((L) => !L.release && L.sapling === undefined), years: number[] = [];
  for (let y = F.nowYear; y >= yearOf(0); y--) years.push(y);
  const commits = (y: number): number => sum(repos.map((L) => F.years[L.id][y] ?? 0)), most = Math.max(...years.map(commits));
  const inYear = <T extends { tt: number }>(all: T[], y: number): T[] => all.filter((x) => yearOf(x.tt) === y);
  return [
    heading(age(F), "every merge in the git history, by year and month"),
    `<noscript><p class="note">A month’s name leads to its commits on GitHub. With scripts on, each merge stands here under its title, and ${out(RECORD, "the record")} holds them all.</p></noscript>`,
    ...years.map((y) => {
      const months: string[] = [], tags = inYear(F.tags, y).length, born = repos.filter((L) => yearOf(L.born) === y).map((L) => L.name);
      for (let m = 11; m >= 0; m--) {
        const i = (y - 2014) * 12 + m - 3;
        if (!F.mC[i] && !listed[i]) continue;
        months.push(band(
          ` data-month="${i}"`, out(commitsUrl(F, monthStart(i), monthStart(i + 1) - 1), monthName(i)), dots(plural(F.mC[i], "commit"), plural(listed[i], "merge")), "",
        ));
      }
      return fold(
        ` data-year="${y}"${y === F.nowYear ? " data-on" : ""}`, String(y),
        dots(
          plural(commits(y), "commit"), plural(F.listed[y] ?? 0, "merge"), F.authors[y] && `${plural(F.authors[y], "author")} on the trunk`, tags && plural(tags, "tag"),
          ...inYear(F.upgrades, y).map((u) => `<i>${esc(u.name)}</i>`), born.length && `new: ${esc(born.join(", "))}`,
        ),
        `<p class="note">${out(commitsUrl(F, yearStart(y), yearStart(y + 1) - 1), `${y} on GitHub`)}</p>${months.join("")}`,
        `<em style="--c:${((commits(y) / most) * 100).toFixed(1)}%"></em>`,
      );
    }),
  ];
}

/** The merges of one year under their titles, by month. */
export function mergesTable(F: Facts, M: Merges, year: number): [month: number, html: string][] {
  const by: Record<number, [t: number, line: Line][]> = {}, n = M.n.split("\n"), title = M.t.split("\n"), who = M.w.split("\n");
  const add = (t: number, text: string, url: string, w: string, limb: string, go: string): void => {
    (by[monthOf(t)] ??= []).push([t, { mark: "merged", text, url, sub: dots(dateText(t, false), handleOf(w), limb !== F.limbs[0].id && F.repos[limb].name), go }]);
  };
  for (const it of F.items) if (it.listed && yearOf(it.tE!) === year) add(it.tE!, itemName(it), itemUrl(F, it), it.w ?? "", it.r, `i:${it.id}:${Math.floor(it.tE!)}`);
  M.tm.forEach((t, i) => {
    const limb = F.limbs[M.limb[i]].id;
    if (yearOf(t) === year) add(t, mergeName(n[i], title[i]), mergeUrl(F, limb, n[i]), who[i], limb, `a:${i}`);
  });
  return Object.entries(by).map(([m, rows]) => [+m, list(rows.sort((a, b) => b[0] - a[0]).map((r) => r[1]))]);
}

function limbsTable(F: Facts): string[] {
  const rows = F.limbs.filter((L) => L.sapling === undefined && (!L.release || L.release.rel)).map((L) => {
    const S = L.release, role = S ? `Release branch, ${S.alive ? "maintained" : `dormant since ${dateText(S.last)}`}` : F.repos[L.id].role;
    return `<tr data-limb="${L.id}"><th scope="row">${out(limbUrl(F, L), L.name)}<small>${esc(role)}</small></th><td>${dateText(L.born)}</td><td>${fmt(sum(Object.values(F.years[L.id])))}</td><td>${S ? "—" : fmt(F.mergesOf[L.id] ?? 0)}</td><td><span>${Math.round(grown(L, Math.min(F.now, L.stop)))}</span> units</td><td>${arrow(`l:${L.id}`)}</td></tr>`;
  });
  return [
    heading("Limbs", "the repositories and release branches the tree is made of"),
    `<div class="tblwrap" tabindex="0" role="group" aria-label="Limbs"><table><thead><tr>${["Limb", "First commit", "Commits", "Merges"].map((h) => `<th scope="col">${h}</th>`).join("")}<th scope="col">Length on <span data-on>${dateText(F.now)}</span></th><th scope="col"><span class="on-tree">Tree</span></th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`,
  ];
}

function rootsTable(F: Facts): string[] {
  return [
    heading("Roots", "every source the daily checks read"),
    ...F.groups.map((g) => {
      const kids = g.kids.map((k): Line => ({ mark: "rt", text: F.roots[k].name, url: F.roots[k].url, sub: F.roots[k].sub, go: `r:${k}` }));
      /* What the checks write down has no page of its own, but this page's record is made from it. */
      const own = kids.some((k) => k.url) ? "" : `<p>${out(RECORD, "The record behind this page")}, drawn from these.</p>`;
      return band(` id="roots-${g.id}"`, esc(g.name), dots(plural(g.kids.length, "source"), esc(g.sub)), own + list(kids), `g:${g.id}`);
    }),
    band("", "Check-ins", `${inWords(F.tasks.length)} scheduled tasks read the roots`, `<ul class="rl">${F.tasks.map(([name, time, what, , on]) =>
      `<li class="${on ? "open" : "closed"}"><span>${esc(dots(time, name))}</span><small>${esc(what)}</small></li>`).join("")}</ul>`),
  ];
}

/** Every slot of the page, see ./slots.ts. A long one is in pieces, so that a script can put them in one after the other. */
export function wordsOf(F: Facts, M: Merges): Record<keyof Words, string[]> {
  const today = dateText(F.now), stats: [string, number][] = [
    ["Days recorded", Math.floor(F.now) - F.sea0 + 1], ["Commits", commitsBy(F, F.now)], ["Merges", mergesBy(F, F.now)], ["Release tags", F.tags.length],
    ["Chat messages", sum(F.days.map((d) => d.msg))], ["Sources", F.roots.length],
  ];
  const repos = F.limbs.filter((L) => !L.release && L.sapling === undefined).length;
  return {
    years: [age(F)], now: [dayHead(F, F.now)], merges: [fmt(mergesBy(F, F.now))],
    real: [
      `<p><b>What is real.</b> Fibres, amber twigs, release boughs, tags and limb ages come from the git history of ${repos} repositories, read on ${today}. Twigs, beads, leaves, weather and roots come from the daily checks. Motes are message counts from the public chat logs, ${spanText(F.sea0, F.until.logs)}.</p>`,
      `<p><b>What is not.</b> Past ${today} nothing is recorded. Growth there is a model at the ${F.paceYear} pace, with no named items. Where a branch’s opening date was not read, it is drawn at a nominal length. Commits before ${dateText(F.sea0)} are known only by month, so their sum on a given day is an estimate. Repositories that squash their merges show beads, not twigs. Some titles are short descriptions, not the exact GitHub titles.</p>`,
    ],
    stats: stats.map(([name, n]) => `<div><dt>${name}</dt><dd>${fmt(n)}</dd></div>`),
    days: daysTable(F), twelve: yearsTable(F, M), limbs: limbsTable(F), roots: rootsTable(F),
    foot: [`Git history read <time datetime="${F.readAt}">${today}</time>. Chat motes are message counts only. Growth after ${today} is a model. ${out(RECORD, "The record as a file")}`],
  };
}
