/**
 * updates/bits.tsx — what every part of the page is made of: a section, the numbers of its sources, a link out, and a fold.
 */

import * as React from "react";
import { address } from "./sources";
import { useSources } from "./useFacts";

export function Section({ id, title, sub, children }: { id: string; title: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      {sub && <p className="u-sub">{sub}</p>}
      {children}
    </section>
  );
}

/** The numbers of the sources of one fact, each a link to its line in the list at the end of the page. */
export function Chips({ at, links }: { at: string; links: readonly string[] }) {
  const sources = useSources();
  return (
    <>
      {[...new Set(links)].map((url, i) => {
        const s = sources.get(url);
        return (
          s && (
            <React.Fragment key={url}>
              {i ? " " : "\u00a0" /* the first one stays with the last word */}
              <a className="u-chip" id={s.first === at ? `c-${s.n}` : undefined} href={`#s-${s.n}`} aria-label={`Source ${s.n}`}>
                {s.n}
              </a>
            </React.Fragment>
          )
        );
      })}
    </>
  );
}

/** A link out of the site, with an arrow unless it is the title of a card. What is no link stays what it is: text. */
export function Out({ to, arrow = true, children }: { to: string | undefined; arrow?: boolean; children: React.ReactNode }) {
  return to && address(to) ? (
    <a href={to} target="_blank" rel="noopener noreferrer">
      {children}
      {arrow && " ↗"}
    </a>
  ) : (
    <>{children}</>
  );
}

/** The rest of a list, out of sight until the reader asks for it. It opens without a script. */
export function Rest({ all, children }: { all: number; children: React.ReactNode }) {
  return (
    <details className="u-rest">
      <summary>
        <span>Show all {all}</span>
        <span>Show fewer</span>
      </summary>
      {children}
    </details>
  );
}
