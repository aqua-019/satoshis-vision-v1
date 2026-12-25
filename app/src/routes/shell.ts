/**
 * routes/shell.ts — single source of truth for per-route chrome settings (D0721).
 *
 * SiteLayout reads `shellFor(pathname)` so the persistent chrome
 * (rail, fluid main, ArtBackground intensity, scan) is right on first paint,
 * during SSR prerender, and across client navigations before any lazy page
 * chunk resolves. Width tier (`wide` / `standard` / `reading` / `fluid`) stays
 * on each page's `<PageShell>` because pages like MoneroPage vary it per tab.
 */

import { matchPath } from "react-router-dom";
import { R } from "../../scripts/routes.mjs";

export type ShellIntensity = "calm" | "busy" | "chaotic";
export type PhoneBarKind = "site" | "page";

export interface RouteShell {
  readonly rail: boolean;
  readonly fluid: boolean;
  readonly bg: { readonly intensity: ShellIntensity };
  readonly scan: boolean;
  /** Which bottom bar owns <=720px on this route. Defaults to `"site"`
   *  (BottomTabBar). Contract: a `"page"` route hides the site bottom bar
   *  and must render its own bottom bar with a visible Home control. */
  readonly phoneBar: PhoneBarKind;
}

export const DEFAULT_SHELL: RouteShell = {
  rail: false,
  fluid: false,
  bg: { intensity: "calm" },
  scan: false,
  phoneBar: "site",
};

const BUSY_SHELL: RouteShell = { ...DEFAULT_SHELL, bg: { intensity: "busy" } };
const RAIL_SHELL: RouteShell = { ...DEFAULT_SHELL, rail: true };
const FLUID_SHELL: RouteShell = { ...DEFAULT_SHELL, fluid: true };

/** Both paths of the mempool page (`src/moneromempool/`): its own, and that of a link which names a transaction. */
const MEMPOOL_PATHS = [R.LIVE_MEMPOOL, `${R.LIVE_MEMPOOL}/tx/:txid`];

const SHELL_ROUTES: readonly { readonly path: string; readonly shell: RouteShell }[] = [
  { path: R.HOME, shell: BUSY_SHELL },
  { path: R.FUTURE, shell: BUSY_SHELL },
  ...MEMPOOL_PATHS.map((path) => ({ path, shell: FLUID_SHELL })),
  { path: R.LIVE_MARKETS, shell: RAIL_SHELL },
  { path: R.LIVE_NETWORK, shell: RAIL_SHELL },
  { path: R.LEARN_SIM, shell: FLUID_SHELL },
];

/** Whether the mempool page stands at a path. */
export const isMempool = (pathname: string): boolean => MEMPOOL_PATHS.some((path) => matchPath(path, pathname));

/**
 * An address as the boot, the scroll, the focus and the announcer see it. The mempool page has what is open in it in its
 * address, and it opens that by itself, so all of its addresses are one page here: a step between two of them is no
 * navigation. Any other address is handed back as it is, the same object.
 */
export const pageOf = <T extends { pathname: string; search: string }>(at: T): T =>
  isMempool(at.pathname) ? { ...at, pathname: R.LIVE_MEMPOOL, search: "" } : at;

/**
 * Resolve chrome settings for any path. `matchPath` defaults to `end: true`,
 * so sub-routes such as `/live/markets/thesis`, `/future/outlook`,
 * `/future/protocol`, `/learn/:tab`, `/monero/:tab`, and unmatched `*`
 * (NotFound) fall through cleanly to `DEFAULT_SHELL`.
 */
export function shellFor(pathname: string): RouteShell {
  for (const entry of SHELL_ROUTES) {
    if (matchPath(entry.path, pathname)) return entry.shell;
  }
  return DEFAULT_SHELL;
}
