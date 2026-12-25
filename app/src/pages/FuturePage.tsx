/**
 * pages/FuturePage.tsx — the Updates page (/future): what is known about Monero's next upgrade, how it came to that, what is
 * decided and what would change, each fact with its source. The facts are in the page's static HTML and then as new as the
 * site's own server has them (src/updates). Under them stand the links to the protocol pages, the rail of the hard forks and the
 * Outlook.
 */

import * as React from "react";
import { useLocation } from "react-router-dom";

import { PageShell } from "@/layout/PageShell";
import { lazyWithRetry } from "@/nav/usePrefetch";
import { useIsoLayoutEffect, useLater } from "@/updates/bits";
import { Changes } from "@/updates/Changes";
import { Clock } from "@/updates/clock";
import { Decisions } from "@/updates/Decisions";
import { Sources } from "@/updates/Sources";
import { Stands } from "@/updates/Stands";
import { Story } from "@/updates/Story";
import { Strip } from "@/updates/Strip";
import { Top } from "@/updates/Top";
import { Pages, Rail } from "@/updates/Under";
import { StandingFacts } from "@/updates/useFacts";
import { When } from "@/updates/When";
import "@/updates/updates.css";

const OutlookTab = lazyWithRetry(
  "OutlookTab",
  () => import("@/pages/monero/OutlookTab"),
  "OutlookTab",
);

export function FuturePage() {
  // The address names a place on this page: a section, a source, the Outlook. The router does not
  // go there by itself. A place in a closed fold is opened first, every part gets its layout, and
  // where the browser has been already, while the page was still static, the reader may have read on.
  const { hash, key } = useLocation();
  useIsoLayoutEffect(() => {
    const at = hash ? document.getElementById(hash.slice(1)) : null;
    const page = at?.closest<HTMLElement>(".upd");
    if (!at || !page) return;
    page.dataset.whole = "";
    for (let fold = at.closest("details"); fold; fold = fold.parentElement?.closest("details") ?? null) fold.open = true;
    if (!at.matches(":target")) at.scrollIntoView();
  }, [hash, key]);

  return (
    <PageShell width="wide" className="upd">
      <div className="u-page">
        <StandingFacts>
          <Clock>
            <Strip />
            <div className="u-wrap">
              <Top />
              <Stands />
              <When />
              <Story />
              <Decisions />
              <Changes />
              <Sources />
            </div>
          </Clock>
        </StandingFacts>
      </div>

      <div className="u-under u-wrap">
        <Pages />
        <Rail />
        <section ref={useLater("outlook")} id="outlook" className="u-later">
          <React.Suspense fallback={<div className="mono dim" style={{ padding: 24, minHeight: 960 }}>loading outlook…</div>}>
            <OutlookTab />
          </React.Suspense>
        </section>
      </div>
    </PageShell>
  );
}
