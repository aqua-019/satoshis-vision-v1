/**
 * layout/Footer.tsx: the foot, the last thing in what scrolls on every page: the time, the state of the feeds, the release,
 * and the pages about the site, to which no word of the header leads.
 */

import * as React from "react";
import { Link } from "react-router-dom";
import { useMoneroLive } from "@/data/DataContext";
import { CHAIN_MARKET_CHROME_KEYS } from "@/data/feed-status";
import { SITE_VERSION } from "@/data/siteVersion";
import { CHROME_LABEL, chromeDetail, useChromeState } from "@/design/useOnline";
import { IA } from "@/nav/ia";
import { R } from "../../scripts/routes.mjs";

const ABOUT = IA.filter((s) => s.nav === "footer").flatMap((s) => s.cols.flatMap((c) => c.items));

/** All pages by word, for who has no script: "All pages" in the header leads here. It is in the static page alone. */
const LIST = (
  <noscript>
    <nav id="pages" className="n-pages" aria-label="All pages">
      {IA.map((s) => (
        <div key={s.key}>
          <b>{s.label}</b>
          {s.cols.flatMap((c) => c.items).map((x) => <a key={x.id} href={x.p}>{x.l}</a>)}
        </div>
      ))}
    </nav>
  </noscript>
);

/** The minute it is in UTC. The static page has a dash there: it does not know when it is read. */
function useMinute(): string {
  const [minute, setMinute] = React.useState("—");
  React.useEffect(() => {
    let timer = 0;
    const tick = () => {
      setMinute(new Date().toISOString().slice(11, 16));
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);
  return minute;
}

export function Footer() {
  const { status } = useMoneroLive();
  const state = useChromeState(status, CHAIN_MARKET_CHROME_KEYS);
  return (
    <footer className="n-foot">
      {LIST}
      <span>UTC {useMinute()}</span>
      <span title={chromeDetail(state, status, CHAIN_MARKET_CHROME_KEYS) ?? undefined}>{state === "live" ? "Feeds live" : CHROME_LABEL[state]}</span>
      <Link to={`${R.ABOUT_SOURCES}#release-notes`} title="Release notes">{SITE_VERSION}</Link>
      {ABOUT.map((x) => (
        <Link key={x.id} to={x.p}>{x.l}</Link>
      ))}
      <span>© 2026 xmr.irish</span>
    </footer>
  );
}
