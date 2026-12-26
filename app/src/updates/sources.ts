/**
 * updates/sources.ts — where the facts come from: every address gets one number, a name made from the address itself, and a
 * way back to the place that names it first.
 *
 * An address out of the facts is a link only when it begins with `https://`. Anything else is no source, has no number and is
 * nowhere on the page.
 */

import { dayAndYear } from "./dates";
import type { Facts, Tone } from "./facts";

/** The columns of the decisions, in their order. */
export const TONES: readonly Tone[] = ["done", "lean", "open"];
/** The strengths the bar at the top shows: what the known attacks leave, and what the rumoured one would. The file has more. */
const BARS = ["known", "rumoured"];

export interface Source {
  readonly n: number;
  readonly url: string;
  readonly name: string;
  readonly kind: string;
  /** How many facts name it, and where on the page the first of them stands. */
  readonly used: number;
  readonly section: string;
  readonly first: string;
}

/** By address, in the order of their numbers. */
export type Sources = ReadonlyMap<string, Source>;

export function address(url: string): URL | null {
  try {
    return url.startsWith("https://") ? new URL(url) : null;
  } catch {
    return null;
  }
}

/** What a source is called. Only its address says that, so nothing here can be out of date. */
function named({ hostname, pathname, hash }: URL): [name: string, kind: string] {
  const host = hostname.replace(/^www\./, "");
  const parts = pathname.split("/").filter(Boolean);
  const [a = "", b = "", c = "", d = "", e = ""] = parts;
  const comment = hash.includes("comment") ? ", a comment" : "";
  if (host === "libera.monerologs.net" && /^\d{8}$/.test(b)) {
    const on = dayAndYear(Date.UTC(+b.slice(0, 4), +b.slice(4, 6) - 1, +b.slice(6)));
    const said = hash.match(/\d+/g) ?? [];
    return [`#${a} log, ${on}${said.length ? `, message${said.length > 1 ? "s" : ""} ${said.join(" to ")}` : ""}`, "Developer log"];
  }
  if (host === "github.com" && b) {
    let what = c && ` ${c}`;
    if (c === "pull") what = ` pull request #${d}${comment}`;
    if (c === "issues") what = ` #${d}${comment}`;
    if (c === "commit") what = ` commit ${d.slice(0, 7)}`;
    if (c === "blob") what = `: ${parts.at(-1)}`;
    return [`${a}/${b}${what}`, "GitHub"];
  }
  if (host === "gist.github.com" && b) return [`Note by ${a} (gist ${b.slice(0, 7)})${comment}`, "GitHub"];
  if (host === "repo.getmonero.org" && d === "merge_requests") return [`${a}/${b} merge request !${e}`, "Project GitLab"];
  if (host === "mrelay.p2pool.observer" && b) return [`Matrix ${a === "e" ? "message" : "file"} ${parts.at(-1)?.slice(0, 7)}`, "Developer log"];
  const last = parts.at(-1)?.replace(/\.(html|pdf)$/, "").replace(/-/g, " ");
  return [last ? `${host}: ${last}` : host, host === "getmonero.org" ? "Official" : "Statement or report"];
}

type Place = readonly [at: string, links: readonly string[]];

/**
 * Every place of the page that names a source, from the top down, by the section it stands in (`sections.ts`). Whatever names
 * one with `Chips` has its line here.
 */
function places(f: Facts): Record<string, Place[]> {
  return {
    status: [
      ["fork", [f.fork.href]],
      ...f.strength.filter((s) => BARS.includes(s.id)).map((s): Place => [`strength-${s.id}`, s.links]),
      ...f.stages.map((s): Place => [`stage-${s.id}`, s.links]),
    ],
    when: [
      ...f.fork.points.map((p, i): Place => [`plan-${i}`, p.links]),
      ...f.targets.map((t, i): Place => [`target-${i}`, t.links]),
      ["poll", [f.poll.href]],
    ],
    story: f.story.map((s, i): Place => [`step-${i}`, s.links]),
    decisions: TONES.flatMap((tone) => f.decisions.filter((d) => d.state === tone)).map((d): Place => [`decision-${d.id}`, d.links]),
    changes: f.changes.flatMap((c): Place[] => [
      ...c.points.map((p, i): Place => [`change-${c.id}-${i}`, p.links]),
      [`change-${c.id}`, [c.href]],
    ]),
    curves: [
      ["curves", f.curveText.links],
      ...f.strength.map((s): Place => [`strength-of-${s.id}`, s.links]),
      ...f.compare.map((c, i): Place => [`cost-${i}`, c.links]),
      ["curves-pair", f.curveText.links],
      ...f.curves.map((c, i): Place => [`curve-${i}`, c.links]),
      ["curves-note", f.curveText.links],
    ],
    work: [
      ...f.releases.map((r): Place => [`release-${r.id}`, r.links]),
      ...[true, false].flatMap((lead) => f.people.filter((p) => p.lead === lead)).map((p): Place => [`person-${p.name}`, p.links]),
      ...f.ready.map((r, i): Place => [`ready-${i}`, r.links]),
      ...f.funding.map((x, i): Place => [`fund-${i}`, x.links]),
    ],
  };
}

export function numbered(facts: Facts): Sources {
  const sources = new Map<string, Source>();
  for (const [section, all] of Object.entries(places(facts))) {
    for (const [at, links] of all) {
      for (const url of new Set(links)) {
        const known = sources.get(url);
        const to = known ? null : address(url);
        if (known) sources.set(url, { ...known, used: known.used + 1 });
        if (!to) continue;
        const [name, kind] = named(to);
        sources.set(url, { n: sources.size + 1, url, name, kind, used: 1, section, first: at });
      }
    }
  }
  return sources;
}
