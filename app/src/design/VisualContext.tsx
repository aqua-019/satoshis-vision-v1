/**
 * design/VisualContext.tsx — the theme the reader chose, and the device's tier.
 *
 *   theme   "classic" | "indigo" | "phosphor". Classic is what everybody gets
 *           who has not chosen. The choice stands at the foot of the map behind
 *           "All pages" (nav/AllPages.tsx) and nowhere else. Written to
 *           `document.documentElement`'s `data-theme` attribute, which is the
 *           whole of styles-theme.css's toggle mechanism.
 *   tier    Derived (design/deviceTier.ts), never persisted, no setter. It rides
 *           here so consumers share one memoized answer instead of each calling
 *           `getDeviceTier()`. It is stamped to `documentElement`'s `data-tier`
 *           for the same reason `theme` is: styles-ambient.css needs to gate on
 *           it, and index.html's pre-paint script stamps it first so a phone
 *           never paints 43 layers before React mounts.
 *
 * Persistence reuses `safeStore()` from data/useMarketHistory.ts (a bare
 * try/catch around `window.localStorage`) under the `xmri.` prefix already
 * established by data/useCachedFeed.ts's `xmri.feed.` keys. It deliberately
 * does NOT reuse that module's `readCache`/`writeCache` — those are TTL-
 * bound (7 days, see LS_MAX_AGE_MS) for market-data staleness, and a user
 * preference must never silently expire.
 */

import * as React from "react";
import { flushSync } from "react-dom";
import { safeStore } from "@/data/useMarketHistory";
import { getDeviceTier, type Tier } from "./deviceTier";
import { startVt } from "./viewTransition";

export type ThemeKey = "indigo" | "classic" | "phosphor";

const THEME_KEY = "xmri.theme";

// Load-bearing, not just a type guard: a `data-theme` value this rejects
// falls back silently (readPref returns null → the "classic" default below),
// which reads as a CSS bug rather than a rejected value. Every member of
// ThemeKey must be listed here or it will never round-trip out of storage.
function isThemeKey(v: string | null): v is ThemeKey {
  return v === "indigo" || v === "classic" || v === "phosphor";
}

/** Read a validated preference; corrupt/missing/foreign values all → null.
 *  `getItem` itself (not just the `window.localStorage` access safeStore
 *  guards) can throw in some hardened/.onion configurations, so this gets
 *  its own try/catch rather than trusting a non-null Storage handle. */
function readPref<T extends string>(key: string, isValid: (v: string | null) => v is T): T | null {
  try {
    const raw = safeStore()?.getItem(key) ?? null;
    return isValid(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Write a preference. Swallows quota / private-mode / storage-disabled
 *  failures — a preference that fails to persist should degrade to
 *  "forgotten on reload", never throw. */
function writePref(key: string, value: string): void {
  try {
    safeStore()?.setItem(key, value);
  } catch {
    /* private mode / quota / storage disabled — best effort only */
  }
}

export interface VisualState {
  theme: ThemeKey;
  /** Derived, read-only. */
  tier: Tier;
  setTheme: (t: ThemeKey) => void;
}

/** Safe default so `import { App } from "@/App"` (host runtimes that skip
 *  main.tsx entirely — see PORTING.md) still render correctly with no
 *  <VisualProvider> mounted: classic as a plain data default (the CSS
 *  attribute itself won't be stamped without the provider's effect, so
 *  chrome falls back to the classic look — the site's default, not a
 *  fallback path). */
const DEFAULT_VISUAL: VisualState = {
  theme: "classic",
  // Not the "low" fallback getDeviceTier() uses for a non-DOM host: a
  // provider-less mount is a host runtime rendering into a real browser, so
  // ask the real heuristic. Cheap — it memoizes on first call.
  get tier() {
    return getDeviceTier();
  },
  setTheme: () => {},
};

const VisualCtx = React.createContext<VisualState>(DEFAULT_VISUAL);

export function useVisual(): VisualState {
  return React.useContext(VisualCtx);
}

export function VisualProvider({ children }: { children: React.ReactNode }) {
  // D1911 — first client render must match SSR defaults ("classic", "low") so AmbientField and ArtBackground hydrate with zero mismatch.
  // At boot the <html data-theme> stamped by index.html's pre-paint script IS
  // the truth: nothing writes data-theme from placeholder React state. The
  // mount effect reads stored prefs and device tier, reconciles attributes
  // only if needed, and syncs React state in a transition (preventing React
  // #421 on dehydrated lazy route boundaries).
  const [theme, setThemeState] = React.useState<ThemeKey>("classic");
  const [tier, setTier] = React.useState<Tier>("low");

  React.useEffect(() => {
    const nextTheme = readPref(THEME_KEY, isThemeKey) ?? "classic";
    const nextTier = getDeviceTier();
    if (document.documentElement.getAttribute("data-theme") !== nextTheme) {
      document.documentElement.setAttribute("data-theme", nextTheme);
    }
    if (document.documentElement.getAttribute("data-tier") !== nextTier) {
      document.documentElement.setAttribute("data-tier", nextTier);
    }
    React.startTransition(() => {
      setThemeState(nextTheme);
      setTier(nextTier);
    });
  }, []);

  // D0737 theme crossfade. `data-theme` is written IMPERATIVELY here, inside
  // the transition's update callback — the browser needs the attribute change
  // to land as part of the same synchronous DOM update whose before/after it
  // is snapshotting. `flushSync` forces React's state catch-up (`setThemeState`)
  // to commit in that same synchronous pass, so anything reading `theme` from
  // context (the map's radio buttons, etc.) is correct in both snapshots too.
  // D1911 removed the separate `[theme]` passive effect so placeholder Render-1
  // state can never clobber the pre-paint `<html data-theme>` stamp.
  const setTheme = React.useCallback((t: ThemeKey) => {
    writePref(THEME_KEY, t);
    startVt("theme", undefined, () => {
      document.documentElement.setAttribute("data-theme", t);
      flushSync(() => setThemeState(t));
    });
  }, []);

  const value = React.useMemo<VisualState>(
    () => ({ theme, tier, setTheme }),
    [theme, tier, setTheme],
  );

  return <VisualCtx.Provider value={value}>{children}</VisualCtx.Provider>;
}
