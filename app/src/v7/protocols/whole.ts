/**
 * The keys of the facts that no part of the feed has: `phases`, `stages`, `decisions`, `changes`. First they come from the
 * build's own copy, each as a module of its own. Once the section that shows one comes near the window, the whole feed is
 * asked, once for a visit, and only that key is taken from it, checked by its form. If nothing comes, the copy stays.
 */
import * as React from "react";
import { getJSON } from "@/data/http";
import { checkedAt as built } from "@/updates/snapshot/updates.json?protocols";
import { isRow, linksOf, rows, str, toneOf, type Row, type Tone } from "./today";

export interface Phase { readonly fork: string; readonly brings: string; readonly state: string; readonly next: boolean; readonly links: readonly string[] }
export interface Step { readonly id: string; readonly name: string; readonly state: string; readonly tone: Tone; readonly text: string; readonly links: readonly string[] }
export interface Said { readonly text: string; readonly links: readonly string[] }
export interface Change { readonly name: string; readonly state: string; readonly tone: Tone; readonly points: readonly Said[] }
export interface Decision extends Said { readonly id: string; readonly state: Tone; readonly title: string; readonly by: string }

/** The gates of the road: three to six, and at most one of them is the next. */
export function phasesOf(v: unknown): Phase[] | null {
  const all = rows(v, (r) => (str(r.fork) && str(r.brings) && str(r.state) && typeof r.next === "boolean" ? { fork: str(r.fork), brings: str(r.brings), state: str(r.state), next: r.next, links: linksOf(r.links) } : null));
  return Array.isArray(v) && all.length === v.length && all.length >= 3 && all.length <= 6 && all.filter((p) => p.next).length < 2 ? all : null;
}
/** The five steps to the fork. */
export function stagesOf(v: unknown): Step[] | null {
  const all = rows(v, (r) => (str(r.name) && str(r.state) && str(r.text) ? { id: str(r.id), name: str(r.name), state: str(r.state), tone: toneOf(r.tone), text: str(r.text), links: linksOf(r.links) } : null));
  return Array.isArray(v) && all.length === v.length && all.length > 1 && all.length < 9 ? all : null;
}
/** What the change with this id has to say, point by point. */
export const changeOf = (id: string) => (v: unknown): Change | null => {
  const one = Array.isArray(v) ? v.find((c): c is Row => isRow(c) && c.id === id) : null;
  const points = rows(one?.points, (p) => (str(p.text) ? { text: str(p.text), links: linksOf(p.links) } : null));
  return one && str(one.name) && points.length ? { name: str(one.name), state: str(one.state), tone: toneOf(one.tone), points } : null;
};
/** The decisions with these ids, in this order. One that is gone is left out. */
export const decisionsOf = (ids: readonly string[]) => (v: unknown): Decision[] | null => {
  const all = rows(v, (d) => (str(d.id) && str(d.title) && str(d.text) ? { id: str(d.id), state: toneOf(d.state), title: str(d.title), text: str(d.text), by: str(d.by), links: linksOf(d.links) } : null));
  const some = ids.flatMap((id) => all.filter((d) => d.id === id));
  return some.length ? some : null;
};

type Answer = Row & { checkedAt: string };
let came: Answer | null = null, asked: Promise<Answer | null> | null = null;
/** One request for a visit. One that failed is made again by the next page that needs it. */
const ask = () => (asked ??= getJSON<{ status?: string; facts?: Row | null }>("/api/feeds?src=upgrade").then((a) => {
  const f = a?.status === "live" && isRow(a.facts) ? a.facts : null;
  if (!f || typeof f.checkedAt !== "string" || !(Date.parse(f.checkedAt) >= Date.parse(built))) { if (!a) asked = null; return null; }
  return (came = f as Answer);
}));

/** Above 768 px the page scrolls inside `main`, and a window that is only the document's knows of nothing near. */
const scroller = (el: Element): Element | null => {
  const main = el.closest("main");
  return main && getComputedStyle(main).overflowY !== "visible" && main.scrollHeight > main.clientHeight ? main : null;
};

export interface Whole<T> { readonly value: T | null; readonly checkedAt: string }

/**
 * `form` has to be the same function at every render. The ref goes on the section: it says when the section comes near.
 */
export function useWhole<T>(key: string, copy: unknown, form: (v: unknown) => T | null): [React.RefObject<HTMLElement>, Whole<T>] {
  const ref = React.useRef<HTMLElement>(null);
  const [answer, setAnswer] = React.useState(came);
  React.useEffect(() => {
    if (came) { setAnswer(came); return; }
    const el = ref.current;
    let here = true;
    const go = () => void ask().then((a) => { if (here && a) setAnswer(a); });
    if (!el || typeof IntersectionObserver === "undefined") { go(); return () => { here = false; }; }
    const io = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { root: scroller(el), rootMargin: "100% 0px" });
    io.observe(el);
    return () => { here = false; io.disconnect(); };
  }, []);
  const value = React.useMemo<Whole<T>>(() => {
    const mine = form(copy ?? null), theirs = answer ? form(answer[key]) : null;
    // a file that lacks the key says so itself; one whose key has another form says nothing
    if (answer && (theirs || answer[key] == null)) return { value: theirs, checkedAt: answer.checkedAt };
    return { value: mine, checkedAt: built };
  }, [answer, key, copy, form]);
  return [ref, value];
}
