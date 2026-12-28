/**
 * landing/feeds.ts — the three feeds that only the lower part of the landing reads, asked together once the reader comes near it
 * and then every quarter of an hour: the facts of the upgrade with the news of two places, the releases and merges of the code,
 * and posts from X. A feed that has nothing to say leaves nothing on the page.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import { useAsked } from "./bits";
import { day, minute } from "./dates";
import type { CodeFeed } from "./Code";
import { newerDoor, type DoorFacts } from "./door-facts";

declare const __DOOR_FACTS__: DoorFacts;

export interface Item {
  readonly kind: string;
  readonly title: string;
  readonly detail: string;
  readonly href: string | null;
}
export interface Milestone {
  readonly name: string;
  readonly closed: number;
  readonly open: number;
  readonly href: string | null;
}
export interface Post {
  readonly id: string;
  readonly name: string;
  readonly handle: string;
  readonly text: string;
  readonly at: string;
  readonly href: string;
}
export interface Newest {
  /** The card of the code and what it shows, or null without either. */
  readonly code: { readonly Card: typeof import("./Code").Code; readonly code: CodeFeed } | null;
  readonly posts: readonly Post[];
  readonly community: readonly Item[];
}
export interface Feeds {
  readonly door: DoorFacts;
  /** null until every one of the three has answered, or has been given up. */
  readonly newest: Newest | null;
}

const EVERY_MS = 15 * 60_000;
const PATIENCE_MS = 12_000;
const POSTS = 3;
/** Of the community: the last posts of the blog and the next meetings. */
const EACH = 3;

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (typeof v === "object" && v !== null ? (v as Json) : {});
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.map(obj) : []);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const https = (v: unknown) => (/^https:\/\//.test(str(v)) ? str(v) : null);
const isLive = (v: unknown) => obj(v).status === "live";
const time = (v: unknown) => Date.parse(str(v));

function postsOf(answer: unknown): Post[] {
  if (!isLive(answer)) return [];
  const names = new Map(list(obj(answer).accounts).map((a) => [str(a.username).toLowerCase(), str(a.name)]));
  return list(obj(answer).items).flatMap((p): Post[] => {
    const [handle, href] = [str(p.username), https(p.url)];
    if (!handle || !href || !str(p.text)) return [];
    return [{ id: str(p.id) || href, name: names.get(handle.toLowerCase()) || handle, handle, text: str(p.text), at: str(p.created_at), href }];
  });
}

/** The address of a public issue, in the words that people use for it: "meta #1508". */
const issue = (href: string) => /^https:\/\/github\.com\/[^/]+\/([^/]+)\/issues\/(\d+)/.exec(href);

function communityOf(answer: unknown): Item[] {
  if (!isLive(answer)) return [];
  const { facts, news } = obj(answer);
  const now = Date.now();
  const posts = list(obj(news).official).filter((n) => str(n.title)).slice(0, EACH);
  const meetings = list(obj(facts).meetings)
    .filter((m) => time(m.at) > now && str(m.name))
    .sort((a, b) => time(a.at) - time(b.at))
    .slice(0, EACH);
  return [
    ...posts.map((n) => ({ kind: "getmonero.org blog", title: str(n.title), detail: day(n.day), href: https(n.link) })),
    ...meetings.map((m) => {
      const agenda = issue(str(m.href));
      return { kind: /meeting/i.test(str(m.name)) ? str(m.name) : `Meeting · ${str(m.name)}`, title: minute(m.at), detail: agenda ? `agenda: ${agenda[1]} #${agenda[2]}` : "", href: https(m.href) };
    }),
  ];
}

/** What was read last stands while the site is open, so a way back to the page begins with it. */
let standing: Feeds = { door: __DOOR_FACTS__, newest: null };

export function useFeeds(when: boolean): Feeds {
  const [now, setNow] = React.useState(standing);
  useAsked(when, EVERY_MS, async (left) => {
    const patience = new AbortController();
    const timer = setTimeout(() => patience.abort(), PATIENCE_MS);
    const stop = () => patience.abort();
    left.addEventListener("abort", stop);
    const { signal } = patience;
    const [upgrade, code, x, card] = await Promise.all([
      getJSON<unknown>("/api/feeds?src=upgrade", { signal }),
      getJSON<unknown>("/api/feeds?src=codebase", { signal }),
      getJSON<unknown>("/api/feeds?src=x", { signal }),
      // the card's script gets no more time than the feeds: if it hangs, the others stand there without it
      Promise.race([import("./Code").catch(() => null), new Promise<null>((none) => signal.addEventListener("abort", () => none(null)))]),
    ]);
    clearTimeout(timer);
    left.removeEventListener("abort", stop);
    if (left.aborted) return;
    const before = standing.newest;
    const [read, posts, community] = [card?.codeOf(code), postsOf(x), communityOf(upgrade)];
    // an answer that failed this time does not take away what the last one said
    standing = {
      door: newerDoor(upgrade, standing.door) ?? standing.door,
      newest: {
        code: isLive(code) || !before ? (card && read ? { Card: card.Code, code: read } : null) : before.code,
        posts: isLive(x) || !before ? posts.slice(0, POSTS) : before.posts,
        community: isLive(upgrade) || !before ? community : before.community,
      },
    };
    React.startTransition(() => setNow(standing));
  });
  return now;
}
