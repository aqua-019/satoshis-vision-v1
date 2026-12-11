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

export interface RouteShell {
  readonly rail: boolean;
  readonly fluid: boolean;
  readonly bg: { readonly intensity: ShellIntensity };
  readonly scan: boolean;
}

export const DEFAULT_SHELL: RouteShell = {
  rail: false,
  fluid: false,
  bg: { intensity: "calm" },
  scan: false,
};

const BUSY_SHELL: RouteShell = {
  rail: false,
  fluid: false,
  bg: { intensity: "busy" },
  scan: false,
};

const RAIL_SHELL: RouteShell = {
  rail: true,
  fluid: false,
  bg: { intensity: "calm" },
  scan: false,
};

const RAIL_FLUID_SHELL: RouteShell = {
  rail: true,
  fluid: true,
  bg: { intensity: "calm" },
  scan: false,
};

const FLUID_SHELL: RouteShell = {
  rail: false,
  fluid: true,
  bg: { intensity: "calm" },
  scan: false,
};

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
