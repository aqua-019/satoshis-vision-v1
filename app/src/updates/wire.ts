/**
 * updates/wire.ts — everything that has a day, as one list, the newest first: what the developers wrote, what happened in the
 * repositories, the news of two places, and what others said. The news are what the site's server has read since, so the static
 * page has none of them.
 */

import * as React from "react";
import { day, time } from "./dates";
import type { Facts, Hourly } from "./facts";
import { GITHUB, issuesIn, repoAt } from "./Named";
import { useFacts, useHourly } from "./useFacts";

/** The kinds, by where an item comes from: the name of the tab, and what stands beside the item. */
export const KINDS = [
  ["github", "GitHub", "GitHub"],
  ["chat", "Dev chat", "Chat"],
  ["news", "News", "News"],
  ["official", "Official", "Official"],
  ["outside", "Outside", "Outside"],
] as const;
export type Kind = (typeof KINDS)[number][0];

export interface Item {
  /** The same for the same item in a later state of the facts. */
  readonly key: string;
  readonly kind: Kind;
  readonly at: number;
  /** Whether the time of the day is known, and not only the day. */
  readonly timed: boolean;
  readonly who: string;
  readonly where?: string;
  readonly text: string;
  readonly links: readonly string[];
  /** The repository in which the numbers in the text are. */
  readonly repo?: string;
}

export const dayOf = ({ at, timed }: Item) => day(at) + (timed ? ` ${time(at)}` : "");

export interface Items {
  readonly items: readonly Item[];
  /** The kinds nobody has asked for yet. That is not the same as none. */
  readonly unread: readonly Kind[];
  /** When the facts among them were checked. */
  readonly checked: number;
}

function wireOf({ checkedAt, messages, channels, repos, outside }: Facts, read: Hourly): Items {
  const items: (Item & { key: string })[] = [];
  const add = (kind: Kind, on: string, item: Pick<Item, "who" | "where" | "text" | "links" | "repo">) => {
    const key = [kind, on, item.who, item.links[0]].join(" "); // and not its words, which can be put right later
    items.push({ ...item, kind, key, at: Date.parse(on), timed: on.length > 10 });
  };
  // The facts have the oldest first and the news the newest. On one day an item with a time stands above one without.
  for (const m of [...messages].reverse()) {
    add("chat", m.at, { who: m.who, where: Object.hasOwn(channels, m.channel) ? channels[m.channel] : undefined, text: m.text, links: [m.href] });
  }
  for (const r of repos) {
    const repo = repoAt(r.href);
    for (const e of [...r.events].reverse()) {
      const [number] = repo ? issuesIn(e.text) : [];
      add("github", e.on, { who: r.name, text: e.text, links: [number ? `${GITHUB}${repo}/issues/${number}` : r.href], repo });
    }
  }
  for (const n of read.observer?.of ?? []) add("news", n.day, { who: "Monero Observer", text: n.title, links: [n.link] });
  for (const n of read.official?.of ?? []) add("official", n.day, { who: "getmonero.org", text: n.title, links: [n.link] });
  for (const o of [...outside].reverse()) add("outside", o.on, { who: o.who, text: o.text, links: o.links });
  // Where some have the same key they are counted from the oldest, so that each keeps its own when a newer one comes.
  const seen = new Map<string, number>();
  for (const item of [...items].reverse()) {
    const again = seen.get(item.key) ?? 0;
    seen.set(item.key, again + 1);
    if (again) item.key += ` ${again}`;
  }
  const unread: Kind[] = [];
  if (!read.observer) unread.push("news");
  if (!read.official) unread.push("official");
  return { items: items.sort((a, b) => b.at - a.at), unread, checked: Date.parse(checkedAt) };
}

/** The items of what stands on the page now. */
export function useWire(): Items {
  const facts = useFacts();
  const read = useHourly();
  return React.useMemo(() => wireOf(facts, read), [facts, read]);
}
