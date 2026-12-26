/**
 * pages/monero/MoneroTabs.tsx — the Monero sub-nav tab bar.
 *
 * Rendered under the breadcrumb. Active tab is orange with a glow + a 2px
 * orange underline; inactive tabs are dim. Labels are uppercased via CSS.
 */

import * as React from "react";
import { Link } from "react-router-dom";
import { pageAt } from "@/nav/ia";
import { MONERO_TABS } from "./tabs";

export interface MoneroTabsProps {
  active: string;
  onChange?: (id: string) => void;
}

const TAB_BASE: React.CSSProperties = {
  display: "inline-block",
  textDecoration: "none",
  background: "transparent",
  cursor: "pointer",
  border: 0,
  padding: "10px 16px",
  fontFamily: "var(--f-mono)",
  fontSize: "var(--fs-label)",
  letterSpacing: "0.12em",
  textTransform: "uppercase",
  marginBottom: -1,
};

/** Below 1,280 px the strip scrolls: the tab that is open comes to stand in its middle. */
const inView = (a: HTMLAnchorElement | null) => {
  const strip = a?.parentElement;
  if (!strip) return;
  const at = a.getBoundingClientRect(), box = strip.getBoundingClientRect();
  strip.scrollLeft += at.left + at.width / 2 - (box.left + box.width / 2);
};

export function MoneroTabs({ active }: MoneroTabsProps) {
  return (
    <div className="tabstrip" role="navigation" aria-label="Monero sections">
      {MONERO_TABS.map((t) => {
        const on = t.id === active;
        const to = t.id === "overview" ? "/monero" : `/monero/${t.id}`;
        return (
          <Link
            key={t.id}
            ref={on ? inView : undefined}
            to={to}
            aria-current={on ? "page" : undefined}
            style={{
              ...TAB_BASE,
              borderBottom: "2px solid " + (on ? "var(--tk-accent)" : "transparent"),
              color: on ? "var(--tk-accent)" : "var(--ink-60)",
              textShadow: on ? "var(--glow-1)" : "none",
            }}
          >
            {pageAt(to)?.l}
          </Link>
        );
      })}
    </div>
  );
}
