/**
 * nav/Door.tsx: the door at the end of a page, which leads to the next one of
 * the list (nav/ia.ts). The last one leads Home. Under it stand the way back,
 * a grain for each page with this one's lit, and the page's number.
 *
 * It is the last thing in what scrolls: in `main` (layout/SiteLayout.tsx), and
 * on the Mempool in the page's own box (moneromempool/mm.tsx). Home and an
 * address that nobody serves have none.
 *
 * When it is less than a window away, the next page's script is fetched.
 */

import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { HOME, IA, PAGES, pageAt, wordOf } from "./ia";
import { preloadRoutePath } from "./usePrefetch";

const colour = (c: string) => ({ "--c": c }) as React.CSSProperties;

export function Door() {
  const { pathname, search } = useLocation();
  const here = pageAt(pathname, search);
  const n = here ? PAGES.indexOf(here) : PAGES.length;
  const next = PAGES[n + 1];

  const door = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (!door.current || !next) return;
    const box = door.current.parentElement!;
    const eye = new IntersectionObserver(
      (seen) => {
        if (!seen.some((x) => x.isIntersecting)) return;
        eye.disconnect();
        preloadRoutePath(next.p);
      },
      // on a phone the document scrolls, and not the box
      { root: getComputedStyle(box).overflowY === "auto" ? box : null, rootMargin: "100% 0px" },
    );
    eye.observe(door.current);
    return () => eye.disconnect();
  }, [next]);

  if (!here) return null;
  const before = PAGES[n - 1] ?? HOME;
  const { l, p, hue, line } = next ?? HOME;
  const word = wordOf(next);

  return (
    <nav ref={door} className="n-door" aria-label="Go on">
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
