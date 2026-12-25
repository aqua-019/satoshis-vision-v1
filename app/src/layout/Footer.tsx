/**
 * layout/Footer.tsx — bottom telemetry strip.
 */

import * as React from "react";
import { Link } from "react-router-dom";
import { useMoneroLive } from "@/data/DataContext";
import { fmtN, poolCount } from "@/data/types";
import { assertNever, CHAIN_CHROME_KEYS, hasData } from "@/data/feed-status";
import { CHROME_LABEL, chromeDetail, useChromeState, type ChromeState } from "@/design/useOnline";
import { useHydrated } from "@/design/useHydrated";
import { R } from "../../scripts/routes.mjs";

const F_LINK: React.CSSProperties = { color: "inherit", textDecoration: "none" };

/** Exhaustive over ChromeState. The degraded words come from the shared map so
 *  this strip stops being a fourth dialect of the same three facts; only the
 *  healthy word stays local, because nothing is at stake in that one. */
function statusWord(state: ChromeState): string {
  switch (state) {
    case "live":
      return "NETWORK NOMINAL";
    case "offline":
    case "loading":
    case "error":
    case "stale":
      return CHROME_LABEL[state];
    default:
      return assertNever(state, "Footer status", CHROME_LABEL.loading);
  }
}

/** `figures`: HEIGHT, HASH and MEMPOOL, which the page may have in a strip of its own (`routes/shell.ts`). */
export function Footer({ figures }: { figures: boolean }) {
  const data = useMoneroLive();
  const chromeState = useChromeState(data.status, CHAIN_CHROME_KEYS);
  /* PRE-EXISTING defect, fixed here because it is the cardinal rule and
   * because it is the only thing making `npm run build` non-reproducible.
   *
   * `new Date()` unguarded meant prerender baked the BUILD MACHINE's wall
   * clock into all thirteen shipped HTML files. A JS-off visitor — Tor at
   * Safest, which is this site's most privacy-conscious segment — read a
   * timestamp frozen at deploy time as if it were now, and a clock looks
   * self-evidently live in a way a block height does not.
   *
   * Look at what it sits beside: HEIGHT, HASH, TXS, MEMPOOL and FORK all
   * degrade to an em-dash via hasData(), because this app never invents a
   * figure it did not receive. The clock was the single element in that row
   * inventing one, and the only one no gate looked at — verify-nojs proves
   * the live figures render as em-dashes and never checked this.
   *
   * D1911: `main.tsx` hydrates exact-match prerendered routes with
   * `hydrateRoot`, so the first client render must match SSR's em-dash and
   * reveal the live UTC clock only after hydration settles (`useHydrated`).
   *
   * Side effect worth having: dist/ stays byte-reproducible — two builds of
   * one tree emit identical Footer markup across all 29 routes. */
  const hydrated = useHydrated();
  const t = hydrated ? new Date() : null;
  return (
    <div className="footer-tele" data-short={figures ? undefined : ""}>
      <span title={chromeDetail(chromeState, data.status, CHAIN_CHROME_KEYS) ?? undefined}><span className="blink">●</span> {statusWord(chromeState)}</span>
      {figures ? (
        <>
          <span>HEIGHT <b className="acc" style={{ color: "var(--tk-accent)" }}>{hasData(data.status.network) ? data.height.toLocaleString() : "—"}</b></span>
          <span>HASH {hasData(data.status.network) ? `${(data.hashrate / 1e9).toFixed(2)} GH/s` : "—"}</span>
        </>
      ) : null}
      <span>TXS {hasData(data.status.network) ? fmtN(data.txCountTotal) : "—"}</span>
      {figures ? <span>MEMPOOL {hasData(data.status.mempool) ? poolCount(data) : "—"}</span> : null}
      <span>RING 16</span>
      <span>FORK {data.majorVersion ? "v" + data.majorVersion : "—"} · FCMP++ no date set</span>
      <span style={{ marginLeft: "auto" }}>UTC {t ? t.toISOString().slice(11, 19) : "—"}</span>
      <span><Link to={R.ABOUT_SITE} style={F_LINK}>ABOUT</Link></span>
      <span><Link to={R.ABOUT_SOURCES} style={F_LINK}>SOURCES</Link></span>
      <span><Link to={R.ABOUT_TERMS} style={F_LINK}>TERMS</Link></span>
      <span>©2026 XMR.IRISH</span>
    </div>
  );
}
