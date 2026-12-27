/**
 * nav/usePrefetch.ts: the loaders of the route table, and what fetches a page's
 * script before the page is asked for.
 *
 * At boot that is the page at the address (`preloadCurrentRoute`, from
 * main.tsx). Later it is a page whose link is pointed at
 * (routes/NavTransitions.tsx), and the next page when the door at the end of a
 * page comes near (nav/Door.tsx). The map comes ahead when its button is
 * pointed at (layout/NavTop.tsx).
 *
 * Where the reader saves data only the first of these happens. A fetch that
 * fails is forgotten, and the press asks again. A browser may keep a failed
 * script as failed for as long as the page stands: then the page is loaded
 * anew, once (`retryImport`, and the map's button with `reloadOnce`).
 */

import * as React from "react";

import { chunkKeyFor, markChunkResolved } from "@/design/useViewTransitionNavigate";
import { FOLDER } from "@/v7/folders";

interface PerfNavigator extends Navigator {
  connection?: { saveData?: boolean };
}

const fetched = new Set<string>();

const LOADERS: Record<string, () => Promise<unknown>> = {};

const RELOAD_KEY = "xmrirish.chunkReload";

/** The route's name out of the table and never its address, because an address can name a transaction. */
const here = (): string => `${chunkKeyFor(location.pathname) ?? "*"}|`;

/** Loads the page anew and notes what for: once per route, so that a failure that lasts and a blocked storage never loop.
 *  False where it has been done already. */
export function reloadOnce(key: string): boolean {
  try {
    if (sessionStorage.getItem(RELOAD_KEY)?.startsWith(here())) return false;
    sessionStorage.setItem(RELOAD_KEY, here() + key);
  } catch {
    return false;
  }
  location.reload();
  return true;
}

/** Stops that, as long as the page that was there still stands. */
export function callOff(): void {
  sessionStorage.removeItem(RELOAD_KEY);
  window.stop();
}

/** Whether the page was loaded anew for this. */
export function cameFor(key: string): boolean {
  try {
    return sessionStorage.getItem(RELOAD_KEY) === here() + key;
  } catch {
    return false;
  }
}

/** Takes that note away. */
export function forget(key: string): void {
  if (cameFor(key)) sessionStorage.removeItem(RELOAD_KEY);
}

/** Retry a failed dynamic import once; if it still fails, reload the page once
 *  (keyed so sibling chunk successes cannot clear the guard before the failing
 *  chunk settles). */
function retryImport<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const win = typeof window !== "undefined";
  const run = (): Promise<T> => fn().then((m) => (forget(key), m));
  return run().catch(() =>
    new Promise<T>((res, rej) => {
      const retry = () =>
        run().then(res, (err) => {
          if (!win || !reloadOnce(key)) rej(err);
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
 *  boot, on saved data too, because the visitor is already on this route. Each
 *  call attaches its own .catch() so lazyWithRetry keeps the real retry/reload
 *  path. What it gives back is over when the page's script is there, or has
 *  failed. */
export function preloadCurrentRoute(address: string): Promise<unknown> | undefined {
  if ((window as { __XMR_NO_PRELOAD__?: boolean }).__XMR_NO_PRELOAD__) return undefined;
  const clean = (address.split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/";
  const key = chunkKeyFor(address);
  const page = kick(key);
  // the nested parts belong to the old page of the address
  if (!key?.startsWith(FOLDER)) kick(clean);
  return page;
}

/** So long a pointer rests on something before it counts as pointed at. One that only crosses changes and fetches nothing. */
export const POINT_MS = 130;

/** Everywhere but where the reader saves data. */
export const mayFetchAhead = (): boolean => !(navigator as PerfNavigator).connection?.saveData;

export function preloadRoutePath(targetPath: string): void {
  if (mayFetchAhead()) void preloadCurrentRoute(targetPath);
}
