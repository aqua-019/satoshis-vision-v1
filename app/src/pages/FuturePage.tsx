/**
 * pages/FuturePage.tsx — the Updates page (/future): what is known about Monero's next upgrade, how it came to that, what is
 * decided and what would change, each fact with its source. The facts are in the page's static HTML and then as new as the
 * site's own server has them (src/updates). Under them stand the links to the protocol pages, the rail of the hard forks and the
 * Outlook, and what these say of the upgrade is of the same facts.
 */

import * as React from "react";
import { useLocation } from "react-router-dom";

import { PageShell } from "@/layout/PageShell";
import { OutlookTab } from "@/pages/monero/OutlookTab";
import { useIsoLayoutEffect, useLater } from "@/updates/bits";
import { Ahead } from "@/updates/Ahead";
import { Changes } from "@/updates/Changes";
import { Curves } from "@/updates/Curves";
import { Clock } from "@/updates/clock";
import { Decisions } from "@/updates/Decisions";
import { Latest } from "@/updates/Latest";
import { Sources } from "@/updates/Sources";
import { Stands } from "@/updates/Stands";
import { Story } from "@/updates/Story";
import { Strip } from "@/updates/Strip";
import { Top } from "@/updates/Top";
import { Pages, Rail } from "@/updates/Under";
import { StandingFacts } from "@/updates/useFacts";
import { When } from "@/updates/When";
import { Wire } from "@/updates/Wire";
import { Work } from "@/updates/Work";
import "@/updates/updates.css";

export function FuturePage() {
  // The address names a place on this page: a section, a source, the Outlook. The router does not
  // go there by itself. A place in a closed fold is opened first, every part gets its layout, and
  // where the browser has been already, while the page was still static, the reader may have read on.
  // While other scripts are still to come, the reader can be a link further than the router.
  const { hash, key } = useLocation();
  useIsoLayoutEffect(() => {
    const at = hash && hash === window.location.hash ? document.getElementById(hash.slice(1)) : null;
    const page = at?.closest<HTMLElement>(".upd");
    if (!at || !page) return;
    page.dataset.whole = "";
    for (let fold = at.closest("details"); fold; fold = fold.parentElement?.closest("details") ?? null) fold.open = true;
    if (!at.matches(":target")) at.scrollIntoView();
  }, [hash, key]);

  return (
    <PageShell width="wide" className="upd">
      <StandingFacts>
        <Clock>
          <div className="u-page">
            <Strip />
            <div className="u-wrap">
              <Latest />
              <Top />
              <Stands />
              <When />
              <Story />
              <Wire />
              <Decisions />
              <Changes />
              <Curves />
              <Work />
              <Ahead />
              <Sources />
            </div>
          </div>

          <div className="u-under u-wrap">
            <Pages />
            <Rail />
            <section ref={useLater("outlook")} id="outlook" className="u-later">
              <OutlookTab />
            </section>
          </div>
        </Clock>
      </StandingFacts>
    </PageShell>
  );
}
