/**
 * design/useViewTransitionNavigate.ts — a `navigate`-shaped function that
 * upgrades a route change into a view transition, but ONLY once, per route,
 * per session: the first visit to any lazy route.
 *
 * The trap this exists to dodge: 12 of App.tsx's 13 pages are `React.lazy`
 * under one shared `<Suspense>`. `React.lazy`'s payload cannot be warmed
 * from outside — its initializer sets `_status = Pending` and throws the
 * thenable on first invocation even when the module is already sitting in
 * the registry, because `.then()` resolves on a microtask, not
 * synchronously. So a naive `startViewTransition(() => navigate(to))`
 * captures the shared Suspense fallback ("loading…") as the AFTER snapshot
 * on every first navigation to a route — the view transition would morph
 * INTO a loading spinner, then the real page would pop in underneath once
 * the chunk resolves, with no further transition to smooth that second jump.
 *
 * The fix does not touch `React.lazy` (considered and rejected — see
 * App.tsx's comment: replacing it would sit under all 13 routes,
 * prerender.mjs and verify-nojs.mjs for a Chrome-only enhancement). Instead,
 * `App.tsx`'s lazy imports each call `markChunkResolved(key)` from their
 * own `.then()`, recording "this chunk's real content is actually in memory
 * now" in the module-level `resolved` Set below. This hook consults that Set
 * before ever calling `startVt`:
 *
 *   - route resolved before  → `startVt('route', dir, () => flushSync(...))`
 *   - route never visited yet → plain `navigate(to)`, no transition at all
 *
 * A route's first visit never morphs; every later visit does. That is the
 * same category of degradation as "a browser without View Transition support
 * falls through to `update()` directly" in design/viewTransition.ts — this
 * hook adds a second, orthogonal reason `startVt` might not be reached, and
 * `startVt` itself stays the only place that touches the platform API.
 */

import * as React from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate, matchRoutes, type RouteObject } from "react-router-dom";

import { startVt } from "./viewTransition";
// R is scripts/routes.mjs's single authority for the real route paths —
// see that file's header. ROUTE_TABLE and ROUTE_ORDER below are built from
// it rather than retyping path literals, the same discipline App.tsx and
// nav/ia.ts follow.
import { R, REDIRECTS, ROUTES } from "../../scripts/routes.mjs";
import { FOLDER, folderAt } from "@/v7/folders";

// HomePage is EAGER (App.tsx keeps it off React.lazy — it is the LCP route),
// so its real content is synchronously available on every render; there is
// no "fallback capture" risk to guard against for it. Seeding it here rather
// than special-casing `path === "/"` in navigate() below keeps exactly ONE
// mechanism ("is this chunk's real content in the Set") instead of two.
const resolved = new Set<string>([R.HOME]);

/** Called once from each `React.lazy(() => import(...))`'s own `.then()` in
 *  App.tsx (via `lazyRoute` in `nav/usePrefetch.ts`), at the moment that
 *  route's chunk has actually finished downloading and evaluating — not at
 *  declaration time. */
export function markChunkResolved(chunk: string): void {
  resolved.add(chunk);
}

/** Test/debug seam only — no production caller. Lets verify-motion.mjs (or a
 *  future unit test) exercise the "never visited" branch deterministically
 *  without needing a real chunk load to *not* have happened yet. */
export function resetResolvedChunksForTests(): void {
  resolved.clear();
  resolved.add(R.HOME);
}

// Mirrors App.tsx's <Routes> table. Order does not affect matching —
// `matchRoutes()` ranks by specificity itself (static segments outrank a
// `:param`), so this does not hand-roll that precedence.
//
// `handle` is react-router's own arbitrary-per-route-data extension point;
// a string handle here is that route's key into `resolved` and `LOADERS`
// (see nav/usePrefetch.ts), matching `lazyRoute(key, ...)` in App.tsx.
// `handle: null` on the redirect sources keeps `/monero/future` from falling
// through to `${R.MONERO}/:tab`, and the others from looking like addresses
// that the site does not know.
const ROUTE_TABLE: RouteObject[] = [
  ...ROUTES.map((path) => ({ path, handle: path })),
  { path: `${R.LIVE_MEMPOOL}/tx/:txid`, handle: R.LIVE_MEMPOOL },
  { path: `${R.LEARN}/:tab`, handle: R.LEARN },
  ...REDIRECTS.map(({ from }) => ({ path: from, handle: null })),
  { path: `${R.MONERO}/:tab`, handle: R.MONERO },
  { path: "*", handle: "*" },
];

// Direction for the slide, in the nav order (nav/ia.ts's IA section
// order: Live → Monero → Learn → Future → Operate → About), not R's own
// declaration order in scripts/routes.mjs — Monero sits right after the
// Live surfaces here, ahead of Learn. Purely cosmetic: an unranked pathname
// (a deep link like a mempool txid, or the `/monero/future` redirect) just
// always reads as "forward" rather than picking a direction that means nothing.
const ROUTE_ORDER = [
  ...ROUTES.slice(0, 5),
  R.MONERO,
  R.LEARN,
  R.LEARN_SIM,
  ...ROUTES.slice(8),
];

function directionFor(fromPath: string, toPath: string): "fwd" | "back" {
  const fromIdx = ROUTE_ORDER.indexOf(fromPath);
  const toIdx = ROUTE_ORDER.indexOf(toPath);
  if (fromIdx === -1 || toIdx === -1) return "fwd";
  return toIdx >= fromIdx ? "fwd" : "back";
}

/** Which script an address needs: that of a page in a folder, `v7/<id>`, or that of a route in the table. */
export function chunkKeyFor(address: string): string | null {
  const [pathname, search] = address.split("#")[0].split("?");
  const matches = matchRoutes(ROUTE_TABLE, pathname);
  if (!matches || matches.length === 0) return null;
  const handle = matches[matches.length - 1].route.handle;
  if (typeof handle !== "string") return null;
  const id = folderAt(handle === "*" ? handle : pathname, search);
  return id ? FOLDER + id : handle;
}

export interface VtNavigateOptions {
  replace?: boolean;
}
export type VtNavigate = (to: string, opts?: VtNavigateOptions) => void;

/**
 * A `navigate`-shaped function: call it with a path (optionally carrying a
 * query string / hash) exactly like `useNavigate()`'s return value. Runs a
 * view transition when — and only when — the target route's lazy chunk has
 * already resolved once this session; falls back to a plain `navigate`
 * otherwise. `startVt` handles every other reason a transition might not
 * run (no platform support, low device tier, backgrounded tab) internally,
 * so nothing here needs to know about those cases.
 */
export function useViewTransitionNavigate(): VtNavigate {
  const navigate = useNavigate();
  const location = useLocation();

  return React.useCallback((to: string, opts?: VtNavigateOptions) => {
    const targetPath = to.split("?")[0].split("#")[0];
    const key = chunkKeyFor(to);
    // Between two pages in folders the canvas does the transition: the new text
    // stands at once, and the old picture flies apart behind it.
    const flies = key?.startsWith(FOLDER) && chunkKeyFor(location.pathname + location.search)?.startsWith(FOLDER);

    if (key === null || flies || !resolved.has(key)) {
      navigate(to, opts);
      return;
    }

    const dir = directionFor(location.pathname, targetPath);
    startVt("route", dir, () => {
      flushSync(() => navigate(to, opts));
    });
  }, [navigate, location.pathname, location.search]);
}
