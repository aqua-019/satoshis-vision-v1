/** landing/bits.tsx — the small pieces that several parts of the landing share. */
import * as React from "react";
import { isStale, type FeedKey, type FeedStatusMap } from "@/data/feed-status";
import { NodeProvenance } from "@/design/provenance";
import { isPageActive, onPageActiveChange } from "@/design/usePageActive";

/** Before the browser paints. On the server, where nothing is painted, it does nothing and says nothing of it. */
export const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** A label that says in words where something is read. Where a feed's own state counts, `NodeProvenance` stands instead. */
export const Tag = ({ children }: { children: React.ReactNode }) => <span className="h-tag">{children}</span>;

/**
 * Below the console no label says where a figure is read, as in the mockup. The site's own comes there only while a feed that is read there
 * has stopped answering, because its last figure stands on.
 */
export function Old({ keys, status }: { keys: readonly FeedKey[]; status: FeedStatusMap }) {
  const old = keys.filter((k) => isStale(status[k]));
  return old.length ? <NodeProvenance source="node" keys={old as [FeedKey]} status={status} /> : null;
}

export const Arrow = () => (
  <svg className="h-arrow" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
    <path d="M1 7h11M8 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const Clover = () => (
  <svg className="h-clover" viewBox="0 0 40 40" aria-hidden="true">
    <g fill="none" stroke="#35c477" strokeWidth="2" strokeLinejoin="round">
      <path d="M20 18c-5-9-15-5-11 2 2 3 7 2 11-2z" />
      <path d="M22 20c9-5 5-15-2-11-3 2-2 7 2 11z" />
      <path d="M20 22c5 9 15 5 11-2-2-3-7-2-11 2z" />
      <path d="M18 20c-9 5-5 15 2 11 3-2 2-7-2-11z" />
    </g>
    <path d="M21 23c1 6 3 10 7 13" fill="none" stroke="#35c477" strokeWidth="2" strokeLinecap="round" />
    <circle cx="20" cy="20" r="2.6" fill="#ff6600" />
  </svg>
);

/**
 * True from when an element comes near the part of the page that is on the screen, and it stays true. On a desk the page's
 * `main` scrolls and cuts off what lies below it, so the margin has to be the scroller's; on a phone the document scrolls.
 */
export function useNear(ref: React.RefObject<Element | null>, margin = 900): boolean {
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const come = () => React.startTransition(() => setNear(true));
    if (typeof IntersectionObserver === "undefined") return come();
    const main = el.closest("main");
    const root = main && /auto|scroll/.test(getComputedStyle(main).overflowY) ? main : null;
    const watch = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && come(), { root, rootMargin: `${margin}px 0px` });
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, near, margin]);
  return near;
}

/** Asks at once and then every so often while the page is looked at. What it asked is dropped when the page is left. */
export function useAsked(when: boolean, every: number, ask: (signal: AbortSignal) => Promise<void>): void {
  const run = React.useRef(ask);
  run.current = ask;
  React.useEffect(() => {
    if (!when) return;
    let timer = 0;
    let last = 0;
    const left = new AbortController();
    const plan = () => {
      clearTimeout(timer);
      if (left.signal.aborted || !isPageActive()) return;
      timer = window.setTimeout(go, last ? Math.max(0, last + every - Date.now()) : 0);
    };
    async function go() {
      last = Date.now();
      await run.current(left.signal);
      plan();
    }
    plan();
    const off = onPageActiveChange(plan);
    return () => {
      left.abort();
      off();
      clearTimeout(timer);
    };
  }, [when, every]);
}
