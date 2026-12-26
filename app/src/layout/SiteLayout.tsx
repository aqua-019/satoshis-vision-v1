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
 * `<React.Suspense>` boundary so React commits scroll restoration,
 * post-navigation focus and the tab's title in the same commit as the resolved
 * page — never prematurely while a slow lazy chunk is still in flight. `.route-loading`
 * reserves `100vh`/`100dvh` at `<=768px` so `<Footer>` stays below the fold
 * during client-side navigations and `createRoot` fallback loads (D1911
 * hydrates prerendered pages directly in place).
 */

import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { NavTop } from "./NavTop";
import { BottomTabBar } from "./BottomTabBar";
import { NetRail } from "./NetRail";
import { Footer } from "./Footer";
import { ArtBackground } from "@/design/ArtBackground";
import { useRouteChrome } from "@/routes/useRouteChrome";
import { ChromeStatus } from "@/design/ChromeStatus";
import { DEFAULT_SHELL, pageOf, shellFor } from "@/routes/shell";
import { Folder, useFolder } from "@/v7/pages";

/** The page that the visit began with, as long as the tab has the title of its file. */
let first = typeof window === "undefined" ? "" : pageOf(window.location).pathname;
/** What says the title from then on. It comes with the first move, or at once where `?p=` stands. */
let heads: typeof import("@/routes/heads") | undefined;

function RouteChrome(): null {
  useRouteChrome();
  const { pathname, search } = pageOf(useLocation());
  const p = new URLSearchParams(search).get("p");
  // This runs in the step in which a page stands, and its end in the one in which the reader leaves.
  React.useLayoutEffect(() => {
    const say = () => heads?.follow(pathname, p);
    const load = () => import("@/routes/heads").then((m) => void (heads = m), () => {});
    if (heads) say();
    else if (p || first !== pathname) {
      const heading = document.getElementById("page-title");
      if (first !== pathname && heading) {
        // Until the title has come, the page's own heading, so that the tab never says the page before.
        document.title = `${heading.textContent} · XMR.IRISH`;
        first = "";
      }
      void load().then(say);
    }
    return () => void load();
  }, [pathname, p]);
  return null;
}

export function SiteLayout() {
  const { pathname } = useLocation();
  // A page in a folder of src/v7 has the whole width and its own picture.
  const page = useFolder();
  const { rail, fluid, bg, scan, phoneBar, figures } = page ? DEFAULT_SHELL : shellFor(pathname);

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
        {phoneBar !== "page" ? <BottomTabBar /> : null}
        <div className="shell" style={rail ? undefined : { gridTemplateColumns: "1fr" }}>
          {/* D0888/D0870: absolutely positioned against `.shell`, whose top edge
              IS the topbar's bottom edge by construction — so no offset constant
              and nothing to keep in sync with the topbar's three heights. First
              child so it reads before the rail and the content for a screen
              reader. Out of flow, so zero CLS. */}
          <ChromeStatus />
          {rail ? <NetRail /> : null}
          <main id="main" tabIndex={-1} aria-labelledby="page-title" className={"main" + (page ? " main--page" : fluid ? " main--fluid" : "")}>
            <React.Suspense fallback={<div className="mono dim route-loading">loading…</div>}>
              {page ? <Folder key={page} id={page} /> : <Outlet />}
              <RouteChrome />
            </React.Suspense>
          </main>
        </div>
        <Footer figures={figures === "bar"} />
      </div>
    </div>
  );
}
