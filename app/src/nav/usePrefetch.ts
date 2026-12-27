/**
 * nav/usePrefetch.ts — D0724 hover prefetch: warms the browser's HTTP cache
 * for a nav section's first destination the moment its dropdown ACTUALLY
 * OPENS.
 *
 * ── WHY THIS EXISTS ALONGSIDE index.html's <script type="speculationrules"> ──
 * Speculation Rules is Chromium-only. Tor Browser is Firefox ESR, and Firefox
 * has never shipped the API — so the site's primary audience gets zero
 * benefit from the inline block, the same asymmetry CLAUDE.md already records
 * for View Transitions ("the fallback is the MAIN path"). This hook is that
 * fallback: a same-origin fetch() reaches every engine, including the one
 * speculation rules cannot.
 *
 * ── WHY fetch() OVER `<link rel="prefetch">` ──────────────────────────────
 *   - WebKit/Safari has never implemented rel=prefetch, and Firefox's support
 *     is inconsistent across versions — fetch() works everywhere connect-src
 *     'self' already reaches, which is exactly the audience this hook exists
 *     to cover.
 *   - No DOM node to insert, track and clean up — nothing for
 *     verify-degraded.mjs's <head>/<body> ordering assertions to trip over,
 *     and nothing left behind if a hover cascade opens six sections in a row.
 *   - A rejected fetch (offline, a dropped Tor circuit, a node cascade
 *     hiccup) is silently swallowed; the eventual real request from an actual
 *     click just retries normally. One failure mode, not an engine-dependent
 *     one.
 *
 * ── WHAT IT FETCHES, AND WHEN ──────────────────────────────────────────────
 * `prefetchSection(key)` resolves `IA` section `key`'s `cols[0].items[0].p` —
 * the exact URL `NavTop.tsx`'s `onItemClick` already navigates to on a plain
 * section click — so hovering a section warms precisely the document its own
 * first link (or the section click itself) will need. Every one of those six
 * URLs is one of the 13 canonical routes in scripts/routes.mjs, so it is
 * always a real prerendered document, never a `?v=`/`?p=`/`?range=` variant
 * only the SPA shell can answer.
 *
 * The call site is NavTop.tsx's `openKey` transition, not a new timer: D1542
 * hover-intent already gates "is this a real hover or a fast crossing" behind
 * HOVER_OPEN_MS, and `openKey` only becomes non-null once that timer (or an
 * ArrowDown open) has actually fired. Piggy-backing on that state change is
 * what "reuse that mechanism, don't add a second timing system" means in
 * practice — this file owns no setTimeout of its own.
 *
 * ── DEDUPE ──────────────────────────────────────────────────────────────
 * A module-level Set, the same pattern
 * design/useViewTransitionNavigate.ts's `resolved` uses — one fetch per URL
 * per session, not per hover.
 *
 * ── GUARDS ──────────────────────────────────────────────────────────────
 *   - `navigator.connection?.saveData` — the visitor asked for less data; a
 *     speculative fetch is exactly the request that should not happen.
 *   - `getDeviceTier() === "low" && !prefersReducedMotion()` — NOT a bare
 *     tier check. deviceTier.ts folds `prefers-reduced-motion` into `"low"`,
 *     so a bare `tier === "low"` veto would also silently cancel prefetching
 *     for every reduced-motion visitor — the exact `vtSupported()` bug
 *     CLAUDE.md records as having shipped once already. Reduced motion is a
 *     statement about animation, not about data budget, so it must not gate
 *     a network fetch on its own.
 */

import * as React from "react";

import { getDeviceTier, prefersReducedMotion } from "@/design/deviceTier";
import { chunkKeyFor, markChunkResolved } from "@/design/useViewTransitionNavigate";
import { FOLDER } from "@/v7/folders";

interface PerfNavigator extends Navigator {
  connection?: { saveData?: boolean };
}

const fetched = new Set<string>();

const LOADERS: Record<string, () => Promise<unknown>> = {};

const RELOAD_KEY = "xmrirish.chunkReload";

/** Retry a failed dynamic import once; if it still fails, reload the page once
 *  per route (guarded by sessionStorage so persistent failures or blocked
 *  storage can never loop, and keyed so sibling chunk successes cannot clear
 *  the guard before the failing chunk settles). The guard is written under the
 *  route's name out of the table and never under the address, because an
 *  address can name a transaction. */
function retryImport<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const win = typeof window !== "undefined";
  const here = (): string => `${chunkKeyFor(location.pathname) ?? "*"}|`;
  const run = (): Promise<T> =>
    fn().then((m) => {
      if (win) try {
        const s = sessionStorage;
        if (s.getItem(RELOAD_KEY) === here() + key) s.removeItem(RELOAD_KEY);
      } catch { /* ignore */ }
      return m;
    });
  return run().catch(() =>
    new Promise<T>((res, rej) => {
      const retry = () =>
        run().then(res, (err) => {
          if (win) {
            let done = true;
            try {
              const s = sessionStorage;
              done = !!s.getItem(RELOAD_KEY)?.startsWith(here());
              if (!done) s.setItem(RELOAD_KEY, here() + key);
            } catch { /* storage blocked: never loop */ }
            if (!done) { location.reload(); return; }
          }
          rej(err);
        });
      if (win) setTimeout(retry, 150);
      else retry();
    }),
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<M extends Record<string, any>>(
  key: string,
  fn: () => Promise<M>,
  pick?: keyof M,
): React.LazyExoticComponent<React.ComponentType<any>> {
  return React.lazy(() =>
    retryImport(key, fn).then((m) => ({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      default: (pick ? m[pick] : (m.default ?? Object.values(m).find((v) => typeof v === "function"))) as React.ComponentType<any>,
    })),
  );
}

/**
 * A page of the route table. Until the next page's script has come, React keeps
 * the page that is being left, hidden, and runs its layout effects again when
 * the reader comes back to it before that. An effect that asks or writes
 * something looks first whether its page still stands at the address, or whether
 * it has run already: `ours` and `came` in moneromempool/Inspector.tsx.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyRoute(
  key: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fn: () => Promise<Record<string, any>>,
): React.LazyExoticComponent<React.ComponentType<any>> {
  LOADERS[key] = fn;
  return lazyWithRetry(key, () => fn().then((m) => (markChunkResolved(key), m)));
}

function kick(key: string | null): Promise<unknown> | undefined {
  const fn = key ? LOADERS[key] : undefined;
  if (!key || !fn || fetched.has(key)) return undefined;
  fetched.add(key);
  return fn().catch(() => fetched.delete(key));
}

export function registerLoader(key: string, fn: () => Promise<unknown>): void {
  const prev = LOADERS[key];
  LOADERS[key] = prev ? () => Promise.all([prev(), fn()]) : fn;
}

/** D1911: start fetching the current route's lazy page (+ nested tab) chunks on
 *  boot, skipping saveData and low-tier guards because the visitor is already
 *  on this route. Each call attaches its own .catch() so lazyWithRetry keeps
 *  the real retry/reload path. What it gives back is over when the page's script
 *  is there, or has failed. */
export function preloadCurrentRoute(address: string): Promise<unknown> | undefined {
  if ((window as { __XMR_NO_PRELOAD__?: boolean }).__XMR_NO_PRELOAD__) return undefined;
  const clean = (address.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  const key = chunkKeyFor(address);
  const page = kick(key);
  // the nested parts belong to the old page of the address
  if (!key?.startsWith(FOLDER)) kick(clean);
  return page;
}

export function preloadRoutePath(targetPath: string): void {
  try {
    if ((navigator as PerfNavigator).connection?.saveData === true) return;
  } catch { /* ignore */ }
  if (getDeviceTier() === "low" && !prefersReducedMotion()) return;
  kick(chunkKeyFor(targetPath));
}
