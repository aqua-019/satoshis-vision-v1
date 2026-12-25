/**
 * routes/shell.ts — single source of truth for per-route chrome settings (D0721).
 *
 * SiteLayout reads `shellFor(pathname, search)` so the persistent chrome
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
const RAIL_FLUID_SHELL: RouteShell = { ...DEFAULT_SHELL, rail: true, fluid: true };
const FLUID_SHELL: RouteShell = { ...DEFAULT_SHELL, fluid: true };

const SHELL_ROUTES: readonly { readonly path: string; readonly shell: RouteShell }[] = [
  { path: R.HOME, shell: BUSY_SHELL },
  { path: R.FUTURE, shell: BUSY_SHELL },
  { path: R.LIVE_MEMPOOL, shell: RAIL_FLUID_SHELL },
  { path: R.LIVE_MARKETS, shell: RAIL_SHELL },
  { path: R.LIVE_NETWORK, shell: RAIL_SHELL },
  { path: R.LEARN_SIM, shell: FLUID_SHELL },
];

/**
 * Whether the V7 mempool page (`src/moneromempool/`) stands at an address: at either of the two paths, while the key is
 * there. THE ONE PLACE THAT ASKS FOR THE KEY. The swap (MM-6b) takes its line out, and nothing else names it.
 */
export const isV7 = (pathname: string, search: string): boolean =>
  new URLSearchParams(search).get("mm") === "1" &&
  [R.LIVE_MEMPOOL, `${R.LIVE_MEMPOOL}/tx/:txid`].some((path) => matchPath(path, pathname));

/**
 * An address as the scroll, the focus and the announcer see it. The V7 mempool page writes what is open in it into its
 * address, so all of its addresses are one page here: a step between two of them is no navigation. Any other address is
 * handed back as it is, the same object.
 */
export const pageOf = <T extends { pathname: string; search: string }>(at: T): T =>
  isV7(at.pathname, at.search) ? { ...at, pathname: R.LIVE_MEMPOOL, search: "?" } : at;

/**
 * Resolve chrome settings for any address. `matchPath` defaults to `end: true`,
 * so sub-routes such as `/live/mempool/tx/:txid`, `/live/markets/thesis`,
 * `/future/outlook`, `/future/protocol`, `/learn/:tab`, `/monero/:tab`, and
 * unmatched `*` (NotFound) fall through cleanly to `DEFAULT_SHELL`.
 */
export function shellFor(pathname: string, search = ""): RouteShell {
  // it has no left rail, and its path is Classic's, which has one
  if (isV7(pathname, search)) return FLUID_SHELL;
  for (const entry of SHELL_ROUTES) {
    if (matchPath(entry.path, pathname)) return entry.shell;
  }
  return DEFAULT_SHELL;
}
