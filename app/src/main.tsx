/**
 * main.tsx — browser entry. Mounts <App /> under a BrowserRouter.
 *
 * If you embed this app inside another runtime that already has a router,
 * import { App } from "./App" directly and skip this file. The real xmr.irish
 * feed is the unconditional default (see DataContext) — pass `useFeed` to App
 * only when a host runtime supplies its own MoneroLive source.
 */

import * as React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { App } from "./App";
import { RootBoundary } from "./design/RootBoundary";
import { preloadCurrentRoute } from "./nav/usePrefetch";
import { pageOf } from "./routes/shell";

// v6.0.2 visual system — import order is load-bearing:
//   base      · the v5 terminal-dense identity, unchanged
//   L3 ambient· aurora/dust/grain; owns the html+body background
//   L2 theme  · [data-theme="indigo"] chrome palette (+ classic identity)
//   motion    · view-transition pseudo-element policy (route slide, theme
//               crossfade); between theme and legibility so legibility still
//               loads LAST, unconditionally
//   L1 legibility · unconditional; loads LAST so no palette rule can
//                   override a readability rule
import "./styles.css";
import "./styles-ambient.css";
import "./styles-theme.css";
import "./styles-motion.css";
import "./styles-legibility.css";

// v6.0.7 — boot defensively. Every failure path here used to end in a blank
// white page on Brave mobile / Tor:
//   · a missing #root threw uncaught (nothing rendered, nothing explained)
//   · a throw inside render() unwound with no boundary to catch it
// index.html ships a static #boot-fallback beside #root, hidden, revealed by a
// watchdog if nothing mounts. Mounting successfully is what cancels it.
const bootFallback = () => document.getElementById("boot-fallback");

/** THIRD remover of index.html's `cb-pending` floor — the two failure paths
 *  below reveal #boot-fallback, and that panel is useless behind an opaque
 *  floor covering #root. ColdBoot's layout effect is the ordinary remover and
 *  the boot watchdog is the backstop; neither runs when the mount itself throws
 *  or #root is missing, which is exactly when a visitor most needs to see
 *  something. Deliberately NOT called on the success path: doing so would
 *  un-hide #root before ColdBoot's chunk arrives and re-introduce the very
 *  flash the floor exists to prevent. */
const releaseColdBootFloor = () => document.documentElement.classList.remove("cb-pending");

interface BootRecoverableError {
  message: string;
  digest?: string;
  componentStack?: string;
}

interface XmrBootState {
  mode: "hydrate" | "render";
  at: number;
  recoverable: BootRecoverableError[];
}

const normPath = (p: string): string => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);

const root = document.getElementById("root");

if (!root) {
  // No container at all. Nothing to render into, so surface the static
  // fallback immediately rather than throwing into a blank page.
  console.error("[xmr.irish] Missing #root element in index.html");
  releaseColdBootFloor();
  bootFallback()?.removeAttribute("hidden");
} else {
  try {
    const tree = (
      <React.StrictMode>
        <RootBoundary>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </RootBoundary>
      </React.StrictMode>
    );

    // D1911 — hydrate exact-match prerendered HTML instead of discarding it.
    // The mempool page has one such file for all of its addresses, and opens
    // what they name once it is taken over. Every other URL (404s, or any other
    // page with a query) clears #root and takes createRoot unchanged.
    const { pathname, search } = pageOf({
      pathname: normPath(window.location.pathname),
      search: window.location.search,
    });
    const canHydrate =
      root.childElementCount > 0 &&
      root.getAttribute("data-prerender") === pathname &&
      search === "";

    const boot: XmrBootState = {
      mode: canHydrate ? "hydrate" : "render",
      at: performance.now(),
      recoverable: [],
    };
    (window as unknown as { __XMR_BOOT__: XmrBootState }).__XMR_BOOT__ = boot;

    // D1911: start fetching the current route's lazy page (+ nested tab) chunks
    // immediately on BOTH boot paths before hydrateRoot/createRoot so React 18
    // selective hydration of eager chrome never delays chunk fetch on Slow-4G.
    const page = preloadCurrentRoute(pathname + search);

    if (canHydrate) {
      hydrateRoot(root, tree, {
        onRecoverableError(error, errorInfo) {
          const e = error as { message?: unknown; digest?: unknown } | null | undefined;
          const entry: BootRecoverableError = {
            message: e && typeof e.message === "string" ? e.message : String(error),
          };
          if (e && typeof e.digest === "string") entry.digest = e.digest;
          if (errorInfo && typeof errorInfo.componentStack === "string") entry.componentStack = errorInfo.componentStack;
          boot.recoverable.push(entry);
          console.error(error, errorInfo);
        },
      });
    } else {
      const show = () => createRoot(root).render(tree);
      // The static page of a folder stands until the script of the address has come:
      // the 404 page, and a page at its other address or with a query. React takes it
      // away in the same step in which it puts its own there, so nothing flashes.
      if (page && root.querySelector("[data-v7-page]")) void page.then(show);
      else {
        root.textContent = "";
        show();
      }
    }

    // Proof that the MODULE bundle executed, which is a different claim from
    // "scripting is enabled". styles.css hides `.nav-noscript` on this flag:
    // NavTop's six section triggers are <button>s and the dropdown holding the
    // real links is absent while closed, so without that always-rendered list
    // 6 of the 13 prerendered routes have no anchor at all when the bundle is
    // blocked (Shields, a 404'd chunk over Tor) or scripting is off.
    // index.html's inline pre-paint script cannot serve as this signal — it
    // runs even when the module is blocked, which is exactly the case covered.
    document.documentElement.dataset.boot = "ok";

    // D1911 — React 18 concurrent roots (`hydrateRoot` and `createRoot`)
    // schedule their initial commit asynchronously rather than committing
    // synchronously inside this call. Reaching this line proves the entry
    // bundle executed and handed off to React (with RootBoundary active), so
    // cancel the static boot watchdog here. (On a very slow boot the watchdog
    // may have already shown the fallback — hiding it here keeps that
    // self-healing rather than sticky.)
    bootFallback()?.setAttribute("hidden", "");
  } catch (err) {
    // A synchronous throw out of render() — the boundary above never got to
    // mount, so it cannot help here. Reveal the fallback NOW rather than
    // leaving the user on a blank page for the rest of the 10s watchdog.
    console.error("[xmr.irish] mount failed, revealing boot fallback:", err);
    releaseColdBootFloor();
    bootFallback()?.removeAttribute("hidden");
  }
}
