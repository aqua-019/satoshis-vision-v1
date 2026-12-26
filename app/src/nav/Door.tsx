/**
 * nav/Door.tsx: the door at the end of a page, which leads to the next one of
 * the list (nav/ia.ts). The last one leads Home. Under it stand the way back,
 * a grain for each page with this one's lit, and the page's number.
 *
 * It is the last thing in what scrolls: in `main` (layout/SiteLayout.tsx), and
 * on the Mempool in the page's own box (moneromempool/mm.tsx). Home and an
 * address that nobody serves have none.
 */

import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { HOME, IA, PAGES, pageAt, wordOf } from "./ia";

const colour = (c: string) => ({ "--c": c }) as React.CSSProperties;

export function Door() {
  const { pathname, search } = useLocation();
  const here = pageAt(pathname, search);
  if (!here) return null;
  const n = PAGES.indexOf(here);
  const before = PAGES[n - 1] ?? HOME;
  const next = PAGES[n + 1];
  const { l, p, hue, line } = next ?? HOME;
  const word = wordOf(next);

  return (
    <nav className="n-door" aria-label="Go on">
      <Link to={p} className="n-next" style={colour(hue)}>
        {/* `loading` stands first: React sets `src` in this order, and a browser asks for the picture then */}
        {next ? <img loading="lazy" src={`/nav/nx-${next.id}.webp`} width={1384} height={300} alt="" /> : null}
        <span>Next{word && word !== wordOf(here) ? ` · ${word.label}` : null}</span>
        <b>{l}</b>
        <span>{line}</span>
      </Link>
      <div className="n-along">
        <Link to={before.p} className="n-btn" style={colour(before.hue)}>← {before.l}</Link>
        {/* for the pointer alone: everybody else has the row and the map */}
        <ol aria-hidden="true">
          {IA.map((s) => s.cols.flatMap((c) => c.items).map((x, i) => (
            <li key={x.id} className={i ? undefined : "is-first"}>
              <Link to={x.p} title={x.l} tabIndex={-1} style={colour(x.hue)} className={x === here ? "is-here" : undefined} />
            </li>
          )))}
        </ol>
        <span>Page {n + 1} of {PAGES.length}</span>
      </div>
    </nav>
  );
}
