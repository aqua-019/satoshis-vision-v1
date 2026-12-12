/**
 * routes/shell.ts — single source of truth for per-route chrome settings (D0721).
 *
 * SiteLayout reads `shellFor(useLocation().pathname)` so the persistent chrome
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
 * Resolve chrome settings for any pathname. `matchPath` defaults to `end: true`,
 * so sub-routes such as `/live/mempool/tx/:txid`, `/live/markets/thesis`,
 * `/future/outlook`, `/future/protocol`, `/learn/:tab`, `/monero/:tab`, and
 * unmatched `*` (NotFound) fall through cleanly to `DEFAULT_SHELL`.
 */
export function shellFor(pathname: string): RouteShell {
  for (const entry of SHELL_ROUTES) {
    if (matchPath(entry.path, pathname)) return entry.shell;
  }
  return DEFAULT_SHELL;
}
