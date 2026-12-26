/**
 * routes/useRouteChrome.ts — D0726 + the focus half of D0744. Everything that
 * has to happen to the page CHROME on a navigation: where the scroll goes, and
 * where the keyboard goes.
 *
 * Called once from layout/SiteLayout.tsx's `<RouteChrome />` sibling inside
 * the layout `<Suspense>` boundary, so its effects commit together with the
 * resolved page rather than prematurely while a slow lazy chunk is in flight.
 *
 * ─── WHY THE OLD `window.scrollTo(0, 0)` NEVER WORKED ───────────────────────
 * EducationPage and MoneroPage each ran `window.scrollTo(0, 0)` on tab change.
 * Above 768px that is a NO-OP on every desktop: `.art { height: 100vh;
 * overflow: hidden }` (styles.css:386) means the DOCUMENT never scrolls at
 * all — `main.main` (styles.css:522) is the scroller. Those calls only did
 * anything below 768px, where styles.css's phone layer flips `.main` to
 * `overflow: visible` and hands scrolling back to the document. Both are
 * deleted; this hook subsumes them and handles BOTH scrollers.
 *
 * ─── THE THREE TARGETS ──────────────────────────────────────────────────────
 * In order: `document.scrollingElement` (the phone layer's scroller),
 * `main.main` (the desktop scroller), `[data-mm-root]` (the mempool page, which
 * scrolls by itself above 768px). All three are read and written on every
 * save/restore; a target that is absent on the current route is skipped, not
 * treated as zero.
 *
 * ─── WHY THE SAVED POSITIONS ARE IN MEMORY ──────────────────────────────────
 * A module-level Map keyed on `useLocation().key` — NOT sessionStorage. Two
 * reasons:
 *   1. Privacy. Writing a per-history-entry record of which URLs a visitor
 *      opened, and how far down each one they read, to disk is not something
 *      a Monero site should do for a convenience feature. This site is used
 *      over Tor.
 *   2. It would not even work. `main.main` and `[data-mm-root]` are
 *      recreated from scratch on reload, so a persisted offset could not be
 *      restored into the element it was measured on; only the document
 *      scroller survives, and the browser already restores that one itself.
 * The trade is explicit: positions live for the session, and a reload starts
 * clean. `history.scrollRestoration = "manual"` is set (guarded) so the
 * browser does not race this hook for the document scroller.
 *
 * ─── PRECEDENCE, IN ORDER ───────────────────────────────────────────────────
 *   0. The page is taken over from its static file    → nothing moves.
 *      The reader has it already, and may have read on. See `staticPage`.
 *   1. A saved position exists for this location.key  → restore it.
 *      (This is Back/Forward. The key is per history ENTRY, so returning to
 *      an entry restores that entry's own offset.)
 *   2. Otherwise, location.hash is present            → do nothing.
 *      SourcesPage.tsx owns that case with its own scrollIntoView; scrolling
 *      to top first would fight it, visibly.
 *   3. Otherwise, the page changed (`pageKey`)        → every target to 0.
 *      This is the new-page case, and the replacement for the two dead
 *      window.scrollTo calls.
 *   4. Otherwise (search-only change)                 → leave the scroll alone.
 *      A Markets range change rewrites `?range`; yanking the page back to the
 *      top would be jarring and destroys the user's place. A block that is
 *      opened on the mempool page does not even get here: see `pageOf`.
 *
 * ─── WHY RESTORE IS A LAYOUT EFFECT ─────────────────────────────────────────
 * `useLayoutEffect`, not `useEffect`, keyed on `location.key`. Navigation runs
 * through design/useViewTransitionNavigate.ts, which calls
 * `startVt(..., () => flushSync(() => navigate(to)))`. `flushSync` drains
 * layout effects synchronously, INSIDE the view-transition callback, so the
 * browser captures its "after" snapshot with the scroll already corrected. A
 * passive effect would land after the snapshot and the transition would
 * animate to the wrong offset and then jump.
 *
 * ─── WHY SAVING IS ONE CAPTURING DOCUMENT LISTENER ──────────────────────────
 * `scroll` does not bubble, but it does CAPTURE: a capture-phase listener on
 * `document` sees scroll events from `main.main` and `[data-mm-root]` as
 * they propagate down. One listener therefore covers all three targets and
 * survives any future fourth scroller without being edited. It is `passive`
 * (it never preventDefaults) and rAF-coalesced: the handler does the cheap
 * synchronous reads immediately — reading scrollTop during a scroll event
 * forces no layout — and only the Map write is deferred to the next frame.
 * Reading synchronously is what makes the cleanup flush correct: React runs a
 * passive cleanup AFTER the next page's DOM is already in place, so a cleanup
 * that read the DOM would read the NEW page's zeros and store them under the
 * OLD key.
 */

import * as React from "react";
import { useLocation } from "react-router-dom";
import { pageAt } from "@/nav/ia";
import { pageOf } from "./shell";

/** [document.scrollingElement, main.main, the mempool page] */
type Snap = [number, number, number];

/** location.key → the offsets of all three scrollers at that history entry.
 *  Capped: a `replace` navigation mints a fresh key while retiring the entry
 *  the old key described, so a long session on /markets (whose `?range=`
 *  writes are REPLACE — see routes/useUrlState.ts) would otherwise accumulate
 *  dead keys forever. Map preserves insertion order, so the oldest goes. */
const positions = new Map<string, Snap>();
const MAX_POSITIONS = 200;

/** The page of the last location this hook processed. Module scope so it
 *  survives any layout remount across sessions/error boundaries. */
let lastPage: string | null = null;

/** `null` until the first navigation completes — the initial page load must
 *  not steal focus, and must not be mistaken for a route change. */
let focusedPage: string | null = null;

/** What tells one page from another: the pathname, and for the protocols, which
 *  share one, the query with which the list of pages names them. */
function pageKey({ pathname, search }: { pathname: string; search: string }): string {
  const page = pageAt(pathname, search);
  return page?.p.startsWith(`${pathname}?`) ? page.p : pathname;
}

/** Suppression window for the save listener, in `performance.now()` ms. A
 *  programmatic `scrollTop =` fires a real scroll event; without this, the
 *  restore would immediately overwrite the very position it just restored
 *  (and the reset-to-0 case would overwrite the OUTGOING entry's saved
 *  offset with 0, which is the bug that makes Back feel broken). */
let saveBlockedUntil = 0;

/** True while the page that is being left is hidden and the script of the next
 *  one is still loading. Its scroller falls to 0 then, which is not where the
 *  reader left it. */
let putAway = false;

/** Frames the restore keeps re-applying. A route whose content is still
 *  arriving (a lazy view chunk, a first data payload) may not yet be tall
 *  enough for the saved offset, in which case the browser clamps it. ~200ms. */
const RESTORE_FRAMES = 12;

/** Grace after the last programmatic write, so its own scroll event — which
 *  is dispatched on the next frame — is still swallowed. */
const SAVE_GRACE_MS = 48;

let scrollRestorationPinned = false;

/** The history entry that stands, and the offsets it began with. */
let standing: { key: string; start: Snap } | null = null;

/** The visit's first page as its static file shows it, or null once React has
 *  the page and the router knows its address. Until then a link within the page
 *  is the browser's alone: if the router heard of it, React would take the
 *  static page away and show "loading…" until the page's script is there. */
let staticPage = typeof document === "undefined" ? null : document.querySelector("#main > *");

/** The path of that page. What leads to another one is for the router, which shows that at once. */
const staticPath = typeof window === "undefined" ? "" : pageOf(window.location).pathname;

/** What the router calls the history entry that stands. */
const entryKey = (): string => (window.history.state as { key?: string } | null)?.key ?? "default";

/** A link within the page is the browser's own (routes/NavTransitions.tsx
 *  leaves it alone), and the entry it makes has no state. The router calls
 *  every such entry "default", like the first one of the visit, so rule 1 would
 *  put the page back to where that one was left instead of leaving it at the
 *  link's target. Here it gets a key of its own before the router reads it. */
function keyOwnEntry(): void {
  if (window.history.state !== null) return;
  if (standing && !positions.has(standing.key)) positions.set(standing.key, standing.start);
  try {
    window.history.replaceState({ usr: null, key: Date.now().toString(36), idx: null }, "");
  } catch {
    /* As for scrollRestoration below: a worse experience, not a broken one. */
  }
}
// At module scope, because listeners on the window are called in the order they
// were added, and the router adds its own when it mounts.
if (typeof window !== "undefined") {
  // Where the reader is when they follow a link in the static page, for the way back.
  window.addEventListener("click", () => void (staticPage && positions.set(entryKey(), readSnap())), true);
  window.addEventListener("popstate", (e) => {
    keyOwnEntry();
    if (!staticPage?.isConnected || !e.isTrusted || pageOf(window.location).pathname !== staticPath) return;
    e.stopImmediatePropagation();
    const saved = positions.get(entryKey());
    if (saved) restoreSnap(saved);
  });
}

/** `useLayoutEffect` warns under renderToString (scripts/prerender.mjs runs
 *  the app on the server to emit the no-JS HTML). There is no layout to
 *  measure there and nothing to scroll, so the server takes the passive
 *  variant — which React also never runs — purely to keep the prerender log
 *  clean. The browser always gets the layout effect. */
const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

function scrollTargets(): (Element | null)[] {
  if (typeof document === "undefined") return [null, null, null];
  return [
    document.scrollingElement,
    document.querySelector("main.main"),
    document.querySelector("[data-mm-root]"),
  ];
}

function readSnap(): Snap {
  const t = scrollTargets();
  return [t[0] ? t[0].scrollTop : 0, t[1] ? t[1].scrollTop : 0, t[2] ? t[2].scrollTop : 0];
}

function applySnap(snap: Snap): void {
  const t = scrollTargets();
  for (let i = 0; i < t.length; i++) {
    const el = t[i];
    if (!el) continue;
    if (el.scrollTop !== snap[i]) el.scrollTop = snap[i];
  }
}

/** Every present target within 1px of its target offset. A missing target is
 *  vacuously satisfied — it cannot be scrolled and is not evidence of failure. */
function snapReached(snap: Snap): boolean {
  const t = scrollTargets();
  for (let i = 0; i < t.length; i++) {
    const el = t[i];
    if (!el) continue;
    if (Math.abs(el.scrollTop - snap[i]) > 1) return false;
  }
  return true;
}

/** Apply `snap`, then keep re-applying for up to RESTORE_FRAMES frames or
 *  until it sticks. Returns a canceller for the effect cleanup. */
function restoreSnap(snap: Snap): () => void {
  saveBlockedUntil = performance.now() + 1000;
  applySnap(snap);

  let cancelled = false;
  let raf = 0;
  let frames = 0;

  const release = (): void => {
    saveBlockedUntil = performance.now() + SAVE_GRACE_MS;
  };

  const tick = (): void => {
    if (cancelled) return;
    if (snapReached(snap) || ++frames >= RESTORE_FRAMES) {
      release();
      return;
    }
    applySnap(snap);
    // D0699-EXEMPT: bounded restore loop, stops at snapReached or RESTORE_FRAMES
    raf = requestAnimationFrame(tick);
  };
  // D0699-EXEMPT: kicks off the bounded restore loop above; cancelled on cleanup
  raf = requestAnimationFrame(tick);

  return () => {
    cancelled = true;
    if (raf) cancelAnimationFrame(raf);
    release();
  };
}

/**
 * Per-navigation chrome. Call once, from SiteLayout's `<RouteChrome />`.
 *
 * Test seam: `window.__XMR_NAV_DEBUG__` is populated with the last decision
 * this hook made ("restore" | "hash" | "top" | "keep") so verify-nav.mjs can
 * assert the PRECEDENCE, not just its visible side effect.
 */
export function useRouteChrome(): void {
  const at = useLocation();
  const location = pageOf(at);
  const key = location.key;
  const page = pageKey(location);

  // ── history.scrollRestoration, once per document ────────────────────────
  React.useEffect(() => {
    if (scrollRestorationPinned) return;
    if (typeof window === "undefined" || !window.history) return;
    if (!("scrollRestoration" in window.history)) return;
    try {
      window.history.scrollRestoration = "manual";
      scrollRestorationPinned = true;
    } catch {
      /* Some privacy modes throw on this setter. Browser-managed restoration
         is a worse experience, not a broken one — degrade and carry on. */
    }
  }, []);

  // ── restore / reset, synchronously, before the VT snapshot ──────────────
  useIsoLayoutEffect(() => {
    putAway = false;
    const taken = staticPage?.isConnected; // (0)
    const saved = taken ? undefined : positions.get(key);
    let decision: string;
    let cancel: (() => void) | undefined;

    if (saved) {
      decision = "restore";
      cancel = restoreSnap(saved);
    } else if (location.hash) {
      // (2) SourcesPage.tsx:57-62 owns the anchor scroll. Stay out of its way.
      decision = "hash";
    } else if (!taken && lastPage !== page) {
      decision = "top";
      cancel = restoreSnap([0, 0, 0]);
    } else {
      // (4) search-only change on the same page, or (0).
      decision = "keep";
    }

    lastPage = page;
    if (typeof window !== "undefined") {
      (window as unknown as { __XMR_NAV_DEBUG__?: unknown }).__XMR_NAV_DEBUG__ = {
        decision,
        key,
        pathname: location.pathname,
        search: location.search,
      };
    }

    // React calls this when it hides the page too, and the effect again when it shows one.
    return () => {
      putAway = true;
      cancel?.();
    };
  }, [key, location.hash, location.pathname, location.search]);

  // ── React has the page: the router hears which link was followed before ──
  // As a transition, because the cold boot may still wait for its script. The
  // effect runs again when the router has the address.
  React.useEffect(() => {
    if (!staticPage) return;
    if (at.key === entryKey()) {
      staticPage = null;
      positions.set(at.key, readSnap());
    } else React.startTransition(() => void window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state })));
  }, [at]);

  // ── save, one capturing document listener, rAF-coalesced ────────────────
  React.useEffect(() => {
    let raf = 0;
    let pending: Snap | null = null;
    standing = { key, start: readSnap() };

    const commit = (): void => {
      raf = 0;
      if (pending) {
        positions.set(key, pending);
        pending = null;
        while (positions.size > MAX_POSITIONS) {
          const oldest = positions.keys().next();
          if (oldest.done) break;
          positions.delete(oldest.value);
        }
      }
    };
    const onScroll = (): void => {
      if (putAway || staticPage || performance.now() < saveBlockedUntil) return;
      pending = readSnap();
      // D0699-EXEMPT: rAF-coalesced scroll save, one frame per burst
      if (!raf) raf = requestAnimationFrame(commit);
    };

    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener("scroll", onScroll, true);
      // Flush whatever the last scroll event read, under the key it belongs
      // to. `pending` was read synchronously at scroll time, so this is
      // correct even though the DOM has already moved on.
      if (raf) cancelAnimationFrame(raf);
      commit();
    };
  }, [key]);

  // ── focus, after paint ──────────────────────────────────────────────────
  // Only on a change of PAGE. A `?range=` or a simulator's `?p=` is driven by a
  // control inside the page — pulling focus out of the control you just
  // clicked and dumping it on <main> would be hostile, and the content it
  // labels has not changed identity. The first page load is skipped too: the
  // browser announces that one itself, and a page that steals focus on load
  // breaks "start reading from the top".
  React.useEffect(() => {
    if (focusedPage === null) {
      focusedPage = page;
      return;
    }
    if (focusedPage === page) return;
    focusedPage = page;

    const main = document.getElementById("main");
    if (!main) return;
    // The mempool page opens what its address names, and the focus is there already.
    if (location !== at && main.contains(document.activeElement)) return;
    // preventScroll: the scroll position was already decided above, and
    // focus() would otherwise scroll <main> back into view and undo a restore.
    main.focus({ preventScroll: true });
  }, [page]);
}
