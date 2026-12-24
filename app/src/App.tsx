/**
 * App.tsx — react-router routes + DataProvider wrap.
 *
 * Want to plug your own live data? Pass `useFeed` to <DataProvider>.
 * See PORTING.md.
 */

import * as React from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import { DataProvider } from "@/data/DataContext";
import { VisualProvider } from "@/design/VisualContext";
import { AmbientField } from "@/design/AmbientField";
import { RootBoundary } from "@/design/RootBoundary";
import { lazyRoute, lazyWithRetry, registerLoader } from "@/nav/usePrefetch";
import { NavTransitions } from "@/routes/NavTransitions";
import { RouteAnnouncer } from "@/routes/RouteAnnouncer";
import { RedirectTo } from "@/routes/RedirectTo";
import { SiteLayout } from "@/layout/SiteLayout";
import { isV7 } from "@/routes/shell";
import { CONF_UNLOCK } from "@/mempool/conf";
// R (named route constants) + REDIRECTS (the 13 old->new pairs) are the
// single authority scripts/routes.mjs declares — see that file's header.
// Every <Route path> below reads through R rather than restating a path
// literal, and the 13 <RedirectTo> routes are GENERATED from REDIRECTS
// (below the real route table) rather than hand-typed one at a time.
import { R, REDIRECTS } from "../scripts/routes.mjs";
// HomePage stays EAGER. It is the LCP route — lazy-loading it would add a
// round trip to the exact metric this pass exists to improve.
import { HomePage } from "@/pages/HomePage";

// Everything else is route-split (v6.0.8). Before this, every visitor
// downloaded every page: the ten Monero tab modules, the whole /future card
// deck, the education chapters, the markets chart primitives — regardless of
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
const MempoolPage           = lazyRoute(R.LIVE_MEMPOOL, () => import("@/pages/MempoolPage"));
const MempoolTxPage         = lazyRoute(`${R.LIVE_MEMPOOL}/tx/:txid`, () => import("@/pages/MempoolTxPage"));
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

// The V7 mempool page (MM-1), from its own lazy chunk, behind its key (routes/shell.ts).
// Nothing links to it: not the nav, not ⌘K, not the no-JS list, not the sitemap, not the
// route table. main.tsx hydrates only an address without a query, and the prerender has
// none, so neither ever meets it.
//
// ONE DOOR STANDS IN BOTH OF ITS ROUTES, so React keeps the page and all that it knows
// when its address goes from the one path to the other. And it is plain `React.lazy`:
// lazyRoute writes the path into sessionStorage when a chunk fails twice, and the path
// can name a transaction.
const MoneroMempool = React.lazy(() => import("@/moneromempool/mm"));
function Mempool({ classic }: { classic: React.ReactElement }) {
  const { pathname, search } = useLocation();
  return isV7(pathname, search) ? <MoneroMempool unlock={CONF_UNLOCK} /> : classic;
}

// D1911: preload nested lazy chunks alongside their parent page chunk on cold boot.
// (/learn/sim is already in LOADERS above; all /learn/:tab tabs are static in
// EducationPage and the other 7 /monero/:tab tabs are static in MoneroPage.)
registerLoader(`${R.MONERO}/thesis`, () => import("@/pages/monero/ThesisTab"));
registerLoader(R.OPERATE_SUPERSTRESS, () => import("@/pages/operate/StressnetExplorerSection"));
registerLoader(R.FUTURE, () => import("@/pages/monero/OutlookTab"));

// v6.1.8 cold boot (app/src/coldboot/ColdBoot.tsx) — lazy so the splash costs
// HomePage's eager entry chunk nothing; `fallback={null}` is also what makes
// prerendering (renderToString, which never awaits a lazy import) resolve to
// "nothing here" for this boundary rather than a "loading…"-shaped string
// that would trip the prerenderer's own SUSPENDED_RE resolution loop.
const ColdBoot = lazyWithRetry("ColdBoot", () => import("@/coldboot/ColdBoot"), "ColdBoot");

// The orb is mounted as its OWN sibling, deliberately NOT inside <ColdBoot>.
// A ColdBoot-owned orb would unmount the instant ColdBoot reaches phase
// "done" — which is exactly when the Enter handoff completes — and
// verify-coldboot §4 requires [data-orb] to be the SAME node before and
// after Enter, persisting and moving. Mounting it here makes "the orb
// survives the collapse" true by construction: nothing has to remember not
// to unmount it, because nothing is in a position to. The rect flows the
// other way, via ColdBoot's exported useColdBootOrbState().
const Orb = lazyWithRetry("Orb", () => import("@/coldboot/Orb.tsx"), "Orb");

const PAD40: React.CSSProperties = { padding: 40 };

/**
 * Renders children only on `/`. A wrapper rather than an early return inside
 * Orb itself, because a guard inside the component runs AFTER its hooks —
 * React requires a stable hook order, so `useOrbData()` and its `/api/nodes`
 * subscription would still execute on every route before the component could
 * decline to render. Gating at the mount point is what actually skips the
 * work, and it also stops the orb's lazy chunk being fetched at all off-Home,
 * which is the half that matters on Slow-4G.
 */
function HomeOnly({ children }: { children: React.ReactNode }) {
  return useLocation().pathname === R.HOME ? <>{children}</> : null;
}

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
        {/* Sibling of <ColdBoot/>, not a child — see the Orb declaration above.
            Its own boundary too, so a slow orb chunk can never delay the
            splash root appearing, and vice versa.

            HOME-ONLY, and this is a measured fix rather than tidiness. The orb
            previously mounted on EVERY route and merely hid itself with
            display:none — so on /live/mempool it still fetched its lazy chunk,
            subscribed useNodePopulation (an /api/nodes request) and
            useFeedEvents, and ran its hooks, all to render nothing. Under
            verify-vitals' 6x CPU + Slow-4G profile that cost /live/mempool
            about a second of LCP: 3010ms historically, 4036ms measured against
            a 4000ms budget, on a run whose CPU probe (247ms) was inside the
            contention threshold, so it was a real regression and not noise.

            Unmounting on a route change is safe for verify-coldboot §4, which
            requires [data-orb] to be the same node before and after ENTER —
            that handoff happens entirely within `/`, and the route never
            changes during it. */}
        <HomeOnly>
          <React.Suspense fallback={null}>
            <Orb />
          </React.Suspense>
        </HomeOnly>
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
            strings, `/live/mempool/tx/:txid`, 404s), both `<Suspense>`
            fallbacks (SiteLayout and `/learn/sim` below) carry `.route-loading`
            (`min-height: 100vh`/`100dvh` at `<=768px`) to keep `<Footer>` below
            the fold with zero CLS. This outer boundary stays as an unreachable
            safety net (SiteLayout, RedirectTo, and HomePage are all eager) and
            never emits fallback text into SSR prerenders. */}
        <React.Suspense fallback={null}>
        <Routes>
          <Route element={<SiteLayout />}>
            {/* ── Live ─────────────────────────────────────────────── */}
            <Route path={R.HOME}                            element={<HomePage />} />
            <Route path={R.LIVE_MEMPOOL}                     element={<Mempool classic={<MempoolPage />} />} />
            <Route path={`${R.LIVE_MEMPOOL}/tx/:txid`}       element={<Mempool classic={<MempoolTxPage />} />} />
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
