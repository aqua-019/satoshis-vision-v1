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
 * is as high as the window, so that the foot does not come into it and go
 * again (D1911 hydrates prerendered pages directly in place).
 * The door and the foot stand in there too: they are the end of the page.
 */

import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { NavTop } from "./NavTop";
import { NetRail } from "./NetRail";
import { Footer } from "./Footer";
import { ArtBackground } from "@/design/ArtBackground";
import { useRouteChrome } from "@/routes/useRouteChrome";
import { ChromeStatus } from "@/design/ChromeStatus";
import { Door } from "@/nav/Door";
import { DEFAULT_SHELL, isMempool, shellFor } from "@/routes/shell";
import { Folder, useFolder } from "@/v7/pages";

function RouteChrome(): null {
  useRouteChrome();
  return null;
}

export function SiteLayout() {
  const { pathname } = useLocation();
  // A page in a folder of src/v7 has the whole width and its own picture.
  const page = useFolder();
  const { rail, fluid, bg, scan } = page ? DEFAULT_SHELL : shellFor(pathname);

  return (
    <div
      className={"art " + (scan ? "scan-on" : "")}
      data-intensity={bg.intensity}
      style={{ position: "relative" }}
    >
      {page ? null : <ArtBackground intensity={bg.intensity} scan={scan} />}
      <div className="art-stage" style={{ height: "100%" }}>
        {/* First focusable element on the page, ahead of NavTop's links. */}
        <a className="skip-link" href="#main">Skip to content</a>
        <NavTop />
        <div className="shell" style={rail ? undefined : { gridTemplateColumns: "1fr" }}>
          {/* D0888/D0870: absolutely positioned against `.shell`. First child so
              it reads before the rail and the content for a screen reader. Out of
              flow, so zero CLS. */}
          <ChromeStatus />
          {rail ? <NetRail /> : null}
          <main id="main" tabIndex={-1} aria-labelledby="page-title" className={"main" + (page ? " main--page" : fluid ? " main--fluid" : "")}>
            <React.Suspense fallback={<div className="mono dim route-loading">loading…</div>}>
              {page ? <Folder key={page} id={page} /> : <Outlet />}
              {/* the old Mempool scrolls by itself, and has these two in there */}
              {isMempool(pathname) && !page ? null : <><Door /><Footer /></>}
              <RouteChrome />
            </React.Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}
