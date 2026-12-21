/**
 * pages/MempoolPage.tsx — the mempool explorer. One view: Classic.
 *
 * SiteLayout owns the persistent chrome (NavTop, left NetRail, Footer) via
 * routes/shell.ts; we render the breadcrumb + the heartbeat over the content.
 * The view renders ONLY its content (a single scroll container), so no
 * ancestor overflow clips the view's overlays.
 *
 * `width="fluid"` renders no centred container and makes <main> full-bleed
 * (padding:0, non-scrolling); the view supplies its own scroll region.
 * `rail` is one of only three pages that keep the NetRail (with /markets and
 * /network) — mempool is the telemetry surface the rail exists for.
 *
 * V7-02 (XMRIRISH-20261220-19) cut the nine other views, the view switcher and
 * the Fit / 100% zoom control. `?v=` is no longer READ or WRITTEN: an old link
 * such as `/live/mempool?v=reactor` renders Classic, and keeps whatever other
 * keys it carries (`?block=`, `?tx=`), which is what keeps those links alive.
 */

import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { PageShell } from "@/layout/PageShell";
import { Crumbs, DataLegend } from "@/design/primitives";
import { useMoneroLive } from "@/data/DataContext";
import { MEMPOOL_VIEWS } from "@/views";
import { R } from "../../scripts/routes.mjs";
import { MempoolHeartbeat, readTxParam } from "@/mempool/mempool-shared";
import { useDragPan } from "@/mempool/useDragPan";
import { CONF_UNLOCK } from "@/mempool/conf";

/** The registry holds exactly one view since V7-02 (views/mempool-meta.ts). */
const [meta] = MEMPOOL_VIEWS;
const View = meta.Component;

/**
 * MM-1 (XMRIRISH-20261221-24) — the V7 MoneroMempool page, behind a door.
 *
 * `?mm=1` and ONLY that value renders it, from its own lazy chunk; no key, or
 * any other value, renders Classic exactly as before. Nothing links to the
 * key: not the nav, not ⌘K, not the no-JS list, not the sitemap, not the route
 * table. Behind the door `?block=` and `?tx=` are not read.
 *
 * Hydration: main.tsx hydrates only a URL with an empty query string, so any
 * `?mm=` URL boots with createRoot and the prerendered Classic markup is
 * replaced, never hydrated against; and the prerender has no query, so the
 * markup it emits for this route is Classic's, unchanged.
 */
const MoneroMempool = React.lazy(() => import("@/moneromempool/mm"));

export function MempoolPage() {
  const data = useMoneroLive();
  const [params, setParams] = useSearchParams();

  // Deep-link: /live/mempool?block=<height> opens that block's detail in the
  // view. clearFocus drops ?block when the panel closes, and leaves every other
  // key alone (an old `?v=` included — it is simply not read any more).
  //
  // p4·M10 — `?tx=<64-hex>` is the OTHER deep link into the same slot, read
  // and written inside useMempoolTracking (every view calls it). The two are
  // mutually exclusive, and PRECEDENCE IS THIS ONE EXPRESSION: a well-formed
  // `?tx=` silences `?block=`, so a URL carrying both opens the transaction —
  // the more specific claim, and the one this page mints itself. Decided here
  // rather than by whichever effect runs last: the views' focusBlock effects
  // and the hook's URL effect both write the slot, and an ordering argument
  // between them would be a fact about React's effect schedule, not about
  // the URL. A malformed `?tx=` is ABSENT (readTxParam), so it silences nothing.
  const focusTx = readTxParam(params);
  const blockRaw = params.get("block");
  const focusBlock = focusTx == null && blockRaw != null && /^\d{1,8}$/.test(blockRaw) ? parseInt(blockRaw, 10) : null;
  const clearFocus = React.useCallback(() => {
    // Deletes BOTH keys, and so does the hook's clearTracking — see "WHY EVERY
    // CLEAR WRITE DELETES BOTH KEYS" in useMempoolTracking: the views call the
    // two back to back, react-router composes both on the same render-time
    // params, and only a pair that agree on the result converge on it. The
    // guard keeps a page with neither key from issuing a navigation.
    if (!params.has("block") && !params.has("tx")) return;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("block");
        next.delete("tx");
        return next;
      },
      { replace: true },
    );
  }, [params, setParams]);

  // Drag-to-pan the canvas (P4); scrollbar is hidden in CSS, wheel still scrolls.
  const panRef = useDragPan<HTMLDivElement>();

  // The door. The page brings its own PageShell and sr-only <h1>, and
  // suspends to the route's own boundary while its chunk loads: every byte
  // here is paid by Classic's chunk, and `lazyJsRaw` had 351 B of room at MM-1's
  // base.
  if (params.get("mm") === "1") return <MoneroMempool unlock={CONF_UNLOCK} />;

  return (
    <PageShell width="fluid">
      <div className="mp-shell">
        {/* D0744 — /mempool renders no visible <h1>: the surface IS the
            visualisation, and promoting a breadcrumb or a view label to a
            heading would be inventing chrome to satisfy a checkbox. The
            <main> landmark still needs an accessible name, so it is stated
            once here, screen-reader-only. `.sr-only` is out of flow with a
            1px box — zero layout space, zero pixels changed. */}
        <h1 id="page-title" className="sr-only">Mempool · {meta.label} view</h1>
        {/* header row — breadcrumb on the LEFT, heartbeat on the RIGHT.
            `.mp-chrome` (styles.css) rather than an inline style for the same
            reason PageShell.tsx's own header gives for never emitting
            geometry inline: an inline declaration beats every class rule, and
            the mobile band needs to reshape this row's right group. The view
            switcher and the Fit / 100% control that used to share this row
            were removed with the other nine views in V7-02. */}
        <div className="mp-chrome">
          <div className="mp-chrome__left">
            <Crumbs path={R.LIVE_MEMPOOL} />
          </div>
          <div className="mp-chrome__right">
            <MempoolHeartbeat data={data} />
          </div>
        </div>

        {/* source vocabulary legend — mempool mixes live node subjects with
            session-computed positions/confirmations. */}
        <div style={{ padding: "2px 20px 0" }}>
          <DataLegend sources={["node", "session"]} />
        </div>

        {/* the view fills the remaining height and scrolls internally. */}
        <div className={"mp-canvas-scroll" + (meta.reflow ? " mp-canvas-scroll--reflow" : "")} ref={panRef}>
          {/* v6.0.8: the view engine is React.lazy (views/index.tsx), so its
              chunk is fetched only on this route. */}
          <React.Suspense
            fallback={
              // `minHeight` is load-bearing, not cosmetic. A bare padded <div>
              // is far shorter than the view that replaces it, so the swap
              // pushed everything below it down and cost ~0.085 CLS — measured,
              // not theoretical. Both recorded runs of that experiment, and the
              // harness each was measured under, are in app/PERF-BASELINE.md;
              // do not restate a number here. Reserving roughly the view's
              // height keeps the shift inside the noise.
              <div className="mono dim" style={{ padding: 40, minHeight: "70vh" }}>
                loading {meta.label.toLowerCase()}…
              </div>
            }
          >
            <div className={"mp-view" + (meta.reflow ? " mp-view--reflow" : "")}>
              <View data={data} bg={{ intensity: "calm" }} focusBlock={focusBlock} onClearFocus={clearFocus} />
            </div>
          </React.Suspense>
        </div>
      </div>
    </PageShell>
  );
}
