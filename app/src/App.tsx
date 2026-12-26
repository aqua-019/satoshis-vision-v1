/**
 * App.tsx — react-router routes + DataProvider wrap.
 *
 * Want to plug your own live data? Pass `useFeed` to <DataProvider>.
 * See PORTING.md.
 */

import * as React from "react";
import { Routes, Route } from "react-router-dom";

import { DataProvider } from "@/data/DataContext";
import { VisualProvider } from "@/design/VisualContext";
import { AmbientField } from "@/design/AmbientField";
import { RootBoundary } from "@/design/RootBoundary";
import { lazyRoute, lazyWithRetry, registerLoader } from "@/nav/usePrefetch";
import { NavTransitions } from "@/routes/NavTransitions";
import { RouteAnnouncer } from "@/routes/RouteAnnouncer";
import { RedirectTo } from "@/routes/RedirectTo";
import { SiteLayout } from "@/layout/SiteLayout";
import { CONF_UNLOCK } from "@/mempool/conf";
// R (named route constants) + REDIRECTS (the 13 old->new pairs) are the
// single authority scripts/routes.mjs declares — see that file's header.
// Every <Route path> below reads through R rather than restating a path
// literal, and the 13 <RedirectTo> routes are GENERATED from REDIRECTS
// (below the real route table) rather than hand-typed one at a time.
import { R, REDIRECTS } from "../scripts/routes.mjs";

// Every page is route-split (v6.0.8), Home too: its static file is painted
// whole before any script has come, so its chunk costs the first paint
// nothing, and no other page pays for it. Before this, every visitor
// downloaded every page: the ten Monero tab modules, the whole /future
// page, the education chapters, the markets chart primitives — regardless of
// where they landed. `/simulate` had been the lone exception since v5.0.14;
// this extends that pattern to the rest of the router.
//
// Named exports need the `.then` unwrap; SimulatePage is a default export.
// Each `.then()` also calls `markChunkResolved(key)` — a side effect, not
// part of the unwrap — recording in useViewTransitionNavigate.ts's
// module-level Set that this chunk's real content has actually finished
// downloading and evaluating. That Set is what lets a route navigation know
// whether it is safe to view-transition into (chunk already resolved) or
// must fall back to a plain navigate (first visit — see that hook's header
// for why a naive transition here would morph into the Suspense fallback).
const LandingPage           = lazyRoute(R.HOME, () => import("@/landing/LandingPage"));
const MoneroMempool         = lazyRoute(R.LIVE_MEMPOOL, () => import("@/moneromempool/mm"));
const MarketsPage           = lazyRoute(R.LIVE_MARKETS, () => import("@/pages/MarketsPage"));
const MarketsThesisPage     = lazyRoute(R.MARKETS_THESIS, () => import("@/pages/markets/MarketsThesisPage"));
const NetworkPage           = lazyRoute(R.LIVE_NETWORK, () => import("@/pages/NetworkPage"));
const EducationPage         = lazyRoute(R.LEARN, () => import("@/pages/EducationPage"));
const MoneroPage            = lazyRoute(R.MONERO, () => import("@/pages/MoneroPage"));
const FuturePage            = lazyRoute(R.FUTURE, () => import("@/pages/FuturePage"));
const TrustedPeersPage      = lazyRoute(R.OPERATE_PEERS, () => import("@/pages/TrustedPeersPage"));
const ProtocolPage          = lazyRoute(R.FUTURE_PROTOCOL, () => import("@/pages/future/ProtocolPage"));
const NodePage              = lazyRoute(R.OPERATE_NODE, () => import("@/pages/NodePage"));
const MinePage              = lazyRoute(R.OPERATE_MINE, () => import("@/pages/MinePage"));
const SuperstressPage       = lazyRoute(R.OPERATE_SUPERSTRESS, () => import("@/pages/SuperstressPage"));
const SourcesPage           = lazyRoute(R.ABOUT_SOURCES, () => import("@/pages/SourcesPage"));
const SitePage              = lazyRoute(R.ABOUT_SITE, () => import("@/pages/SitePage"));
const TermsPage             = lazyRoute(R.ABOUT_TERMS, () => import("@/pages/TermsPage"));
const NotFoundPage          = lazyRoute("*", () => import("@/pages/NotFoundPage"));
const SimulatePage          = lazyRoute(R.LEARN_SIM, () => import("@/pages/SimulatePage"));

// The mempool page has two paths: its own, and that of a link which names a transaction. The same
// element stands in both, so React keeps the page and all that it knows when its address goes from
// the one to the other.
const MEMPOOL = <MoneroMempool unlock={CONF_UNLOCK} />;

// D1911: preload nested lazy chunks alongside their parent page chunk on cold boot.
// (/learn/sim is already in LOADERS above; all /learn/:tab tabs are static in
// EducationPage and the other 7 /monero/:tab tabs are static in MoneroPage.)
registerLoader(`${R.MONERO}/thesis`, () => import("@/pages/monero/ThesisTab"));
registerLoader(R.OPERATE_SUPERSTRESS, () => import("@/pages/operate/StressnetExplorerSection"));

// v6.1.8 cold boot (app/src/coldboot/ColdBoot.tsx) — lazy so the splash costs
// the entry chunk nothing; `fallback={null}` is also what makes
// prerendering (renderToString, which never awaits a lazy import) resolve to
// "nothing here" for this boundary rather than a "loading…"-shaped string
// that would trip the prerenderer's own SUSPENDED_RE resolution loop.
const ColdBoot = lazyWithRetry("ColdBoot", () => import("@/coldboot/ColdBoot"), "ColdBoot");

const PAD40: React.CSSProperties = { padding: 40 };

export interface AppProps {
  /** Swap in your own MoneroLive hook from the host runtime. */
  useFeed?: Parameters<typeof DataProvider>[0]["useFeed"];
}

export function App({ useFeed }: AppProps = {}) {
  return (
    // AmbientField (design/AmbientField.tsx) is a sibling of <Routes>, not a
    // descendant of any page's `.art` (isolation: isolate) — see that
    // file's header for why. DataProvider renders no DOM element of its own,
    // so this nesting still puts AmbientField's actual DOM output directly
    // beside whatever the active route renders.
    <VisualProvider>
      <AmbientField />
      <NavTransitions />
      <DataProvider useFeed={useFeed}>
        {/* v6.1.8 cold boot — INSIDE DataProvider: ColdBoot renders
            <ColdBootConsole>, which reads useMoneroLive() and therefore
            throws outside this provider (caught the hard way — see the
            return notes). Sibling of <AmbientField/> is about z-order/DOM
            position, not about which provider wraps it. */}
        <React.Suspense fallback={null}>
          <ColdBoot />
        </React.Suspense>
        {/* D0745 — the route announcer is a SIBLING of <Routes>, not a
            descendant of any page. A live region has to be in the DOM BEFORE
            the text it announces changes; one that is created in the same
            commit as its content is not reliably read out. Keeping it mounted
            here above <Routes> ensures it is always present before any
            navigation (even across redirects). */}
        <RouteAnnouncer />
        {/* D0721 / D1911 — SiteLayout owns the single persistent `<React.Suspense>`
            boundary inside `#main` so lazy page chunks load inside the
            mounted chrome. On exact-match prerendered routes `main.tsx` boots
            with `hydrateRoot` (D1911), so React adopts `#root` and leaves the
            prerendered HTML visible inside a dehydrated boundary until the
            lazy page chunk arrives (provider updates above it use
            `startTransition` so they never force a #421 client-render bailout).
            On client-side navigations and `createRoot` fallback paths (query
            strings, 404s), both `<Suspense>` fallbacks (SiteLayout and
            `/learn/sim` below) carry `.route-loading`
            (`min-height: 100vh`/`100dvh` at `<=768px`) to keep `<Footer>` below
            the fold with zero CLS. This outer boundary stays as an unreachable
            safety net (SiteLayout and RedirectTo are both eager) and
            never emits fallback text into SSR prerenders. */}
        <React.Suspense fallback={null}>
        <Routes>
          <Route element={<SiteLayout />}>
            {/* ── Live ─────────────────────────────────────────────── */}
            <Route path={R.HOME}                            element={<LandingPage />} />
            <Route path={R.LIVE_MEMPOOL}                     element={MEMPOOL} />
            <Route path={`${R.LIVE_MEMPOOL}/tx/:txid`}       element={MEMPOOL} />
            <Route path={R.LIVE_MARKETS}                     element={<MarketsPage />} />
            <Route path={R.MARKETS_THESIS}                   element={<MarketsThesisPage />} />
            <Route path={R.LIVE_NETWORK}                     element={<NetworkPage />} />

            {/* ── Learn ────────────────────────────────────────────── */}
            <Route path={R.LEARN}                            element={<EducationPage />} />
            <Route path={`${R.LEARN}/:tab`}                  element={<EducationPage />} />
            {/* v6.0.7: the lazy chunk needs an error boundary, not just Suspense.
                Suspense handles "still loading"; it does NOT handle "the fetch
                failed" — that throw propagated uncaught and blanked the whole app.
                A dropped chunk is a routine Tor outcome, so this degrades to an
                inline message inside #main (with persistent chrome intact) and
                leaves every other route working. */}
            <Route path={R.LEARN_SIM}  element={
              <RootBoundary inline={() => (
                <div className="mono dim" style={PAD40}>
                  the simulators failed to load — this is usually a blocked or dropped
                  request. <a href={R.LEARN_SIM}>Retry</a>, or carry on with the rest of the site.
                </div>
              )}>
                <React.Suspense fallback={<div className="mono dim route-loading">loading simulators…</div>}><SimulatePage /></React.Suspense>
              </RootBoundary>
            } />

            {/* ── Monero ───────────────────────────────────────────── */}
            <Route path={R.MONERO}                           element={<MoneroPage />} />
            <Route path={`${R.MONERO}/:tab`}                 element={<MoneroPage />} />

            {/* ── Future ───────────────────────────────────────────── */}
            <Route path={R.FUTURE}                           element={<FuturePage />} />
            {/* ONE route for five destinations. `?p=` is read inside the
                component (useUrlState), exactly as {R.LEARN_SIM} does above —
                a query is not a path segment, so there is nothing here to
                enumerate and nothing extra to prerender. */}
            <Route path={R.FUTURE_PROTOCOL}                  element={<ProtocolPage />} />

            {/* ── Operate ──────────────────────────────────────────── */}
            <Route path={R.OPERATE_NODE}                     element={<NodePage />} />
            <Route path={R.OPERATE_MINE}                     element={<MinePage />} />
            <Route path={R.OPERATE_SUPERSTRESS}              element={<SuperstressPage />} />
            <Route path={R.OPERATE_PEERS}                    element={<TrustedPeersPage />} />

            {/* ── About ────────────────────────────────────────────── */}
            <Route path={R.ABOUT_SOURCES}                    element={<SourcesPage />} />
            <Route path={R.ABOUT_SITE}                       element={<SitePage />} />
            <Route path={R.ABOUT_TERMS}                      element={<TermsPage />} />

            <Route path="*"          element={<NotFoundPage />} />
          </Route>

          {/* ── Redirects · the 13 old paths, generated from REDIRECTS ──
              Siblings OUTSIDE `<Route element={<SiteLayout />}>` so a redirect
              never briefly paints site chrome before navigating to its target.
              Static segments outrank `:param` and `*` in react-router v6 by
              specificity, not declaration order, so e.g. /monero/future wins
              over /monero/:tab regardless of nesting. RedirectTo owns :param
              substitution and search/hash preservation — see that file's header. */}
          {REDIRECTS.map(({ from, to }) => (
            <Route key={from} path={from} element={<RedirectTo to={to} />} />
          ))}
        </Routes>
        </React.Suspense>
      </DataProvider>
    </VisualProvider>
  );
}
