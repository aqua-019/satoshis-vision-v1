/**
 * layout/SiteLayout.tsx — D0721 persistent layout route.
 *
 * Renders the site chrome (ArtBackground, skip link, NavTop, ChromeStatus,
 * NetRail, `<main id="main">`, Footer) ONCE at the layout-route level so client
 * navigations keep the chrome mounted and swap only the content inside `#main`.
 * Per-route chrome settings come from `routes/shell.ts` (`shellFor(pathname)`).
 *
 * ─── NAVIGATION SEMANTICS (D0744) ───────────────────────────────────────────
 *   • `<main id="main" tabIndex={-1} aria-labelledby="page-title">` stays mounted
 *     across routes. `tabIndex={-1}` makes it a legal focus target for
 *     `useRouteChrome()` without entering the Tab order.
 *   • `aria-labelledby="page-title"` names the landmark with the active page's
 *     single `<h1>` (`PageHeader` or page-level inline/sr-only heading).
 *   • The skip link is the first focusable element in `.art-stage`.
 *
 * ─── ROUTE CHROME INSIDE SUSPENSE ───────────────────────────────────────────
 * `<RouteChrome />` is a sibling of `<Outlet />` INSIDE the single
 * `<React.Suspense>` boundary so React commits scroll restoration and
 * post-navigation focus in the same commit as the resolved page — never
 * prematurely while a slow lazy chunk is still in flight. `.route-loading`
 * reserves `100vh`/`100dvh` at `<=768px` so `<Footer>` stays below the fold
 * during client-side navigations and `createRoot` fallback loads (D1911
 * hydrates exact-match prerendered routes directly in place).
 */

import * as React from "react";
import { matchPath, Outlet, useLocation } from "react-router-dom";
import { NavTop } from "./NavTop";
import { BottomTabBar } from "./BottomTabBar";
import { NetRail } from "./NetRail";
import { Footer } from "./Footer";
import { ArtBackground } from "@/design/ArtBackground";
import { useRouteChrome } from "@/routes/useRouteChrome";
import { ChromeStatus } from "@/design/ChromeStatus";
import { shellFor } from "@/routes/shell";
import { R } from "../../scripts/routes.mjs";

function RouteChrome(): null {
  useRouteChrome();
  return null;
}

export function SiteLayout() {
  const { pathname, search } = useLocation();
  const shell = shellFor(pathname);
  const { fluid, bg, scan, phoneBar } = shell;
  // MM-2: the V7 mempool page (`?mm=1`, pages/MempoolPage.tsx) has no left rail,
  // but it shares its route with Classic, which keeps one. This line goes at the
  // swap (MM-6), when the route table can say so.
  const rail = shell.rail && !(matchPath(R.LIVE_MEMPOOL, pathname) && new URLSearchParams(search).get("mm") === "1");

  return (
    <div
      className={"art " + (scan ? "scan-on" : "")}
      data-intensity={bg.intensity}
      style={{ position: "relative" }}
    >
      <ArtBackground intensity={bg.intensity} scan={scan} />
      <div className="art-stage" style={{ height: "100%" }}>
        {/* First focusable element on the page, ahead of NavTop's links. */}
        <a className="skip-link" href="#main">Skip to content</a>
        <NavTop />
        {phoneBar !== "page" ? <BottomTabBar /> : null}
        <div className="shell" style={rail ? undefined : { gridTemplateColumns: "1fr" }}>
          {/* D0888/D0870: absolutely positioned against `.shell`, whose top edge
              IS the topbar's bottom edge by construction — so no offset constant
              and nothing to keep in sync with the topbar's three heights. First
              child so it reads before the rail and the content for a screen
              reader. Out of flow, so zero CLS. */}
          <ChromeStatus />
          {rail ? <NetRail /> : null}
          <main id="main" tabIndex={-1} aria-labelledby="page-title" className={"main" + (fluid ? " main--fluid" : "")}>
            <React.Suspense fallback={<div className="mono dim route-loading">loading…</div>}>
              <Outlet />
              <RouteChrome />
            </React.Suspense>
          </main>
        </div>
        <Footer />
      </div>
    </div>
  );
}
